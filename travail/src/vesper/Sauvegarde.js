import { MATERIALS, POTIONS, SLOT_IDS, VESPER_RELICS } from '../game/Items.js';
import {
  Progression, ATTRIBUTE_IDS, PARAGON_GLYPHS, LEVEL_CAP, PARAGON_CAP, xpForLevel, xpForParagon,
} from '../game/Progression.js';
import { giftById } from './Dons.js';
import { lireRefuge } from './Talents.js';
import { packItem, unpackItem } from './Tirages.js';

import { CHAPITRES } from './Chapitres.js';

// Nouvelle clé à chaque migration. Ne jamais remplacer une partie R1 à R5.
const LEGACY = 'vesper-vigile:serment:v1';
const PRIOR = 'vesper-vigile:serment:v2';
const KEY = 'vesper-vigile:serment:v3';
const VERSION = 3;
const LIMIT = 512 * 1024;
const relicIds = new Set(VESPER_RELICS.map(item => item.id));
const doses = new Set(POTIONS.map(potion => potion.heal));

function requireValue(valid) {
  if (!valid) throw new Error('Sauvegarde incompatible ou incomplète');
}

function integer(value, max = 1_000_000_000, min = 0) {
  requireValue(Number.isSafeInteger(value) && value >= min && value <= max);
  return value;
}

function record(value) {
  requireValue(value && typeof value === 'object' && !Array.isArray(value));
  return value;
}

function equipmentOf(p) {
  return Object.fromEntries(SLOT_IDS.map(slot => [slot, packItem(p.equipped[slot])]));
}

function encode(loot, route) {
  const p = loot.progression;
  const state = {
    version: VERSION, savedAt: Date.now(),
    zone: route.zone, chapter: route.chapter, kills: route.kills, won: route.won, blessing: route.blessing,
    hero: {
      level: p.level, xp: p.xp, paragon: p.paragon, paragonXp: p.paragonXp,
      attributePoints: p.attributePoints, skillPoints: p.skillPoints, paragonPoints: p.paragonPoints,
      spent: p.spent, glyphs: p.glyphs, gold: p.gold, materials: p.materials,
      refuge: p.refuge, doses: p.potions.doses, bag: p.inventory.items.map(packItem), equipped: equipmentOf(p),
    },
    drops: {
      ...loot.checkpointCounters(),
      pending: loot.pendingRewards.map(drop => ({ id:drop.id, item:packItem(drop.item) })),
    },
  };
  return JSON.stringify(state);
}

// La préparation est isolée. Aucune mutation du héros, de la scène ou du stockage
// avant validation des objets, de leurs emplacements et des ressources associées.
function decode(raw, expected = VERSION) {
  requireValue(typeof raw === 'string' && raw.length <= LIMIT);
  const data = record(JSON.parse(raw));
  if (expected === null) expected = data.version;
  requireValue([1,2,VERSION].includes(expected) && data.version === expected);
  const chapter = expected === VERSION ? integer(data.chapter, CHAPITRES.length - 1) : 0;
  const { savedAt, zone, kills, won, blessing } = data;
  integer(savedAt, 8_640_000_000_000_000, 1);
  integer(kills, 6);
  requireValue(typeof won === 'boolean');
  if (zone === 'dungeon') requireValue(chapter === 0 && !won && blessing === null);
  else requireValue(zone === 'boss' && kills === 6 && !!giftById(blessing));

  const counters = record(data.drops);
  const nextOrdinal = integer(counters.nextOrdinal);
  const deaths = integer(counters.deaths);
  const champion = counters.champion;
  requireValue(typeof champion === 'boolean');
  const relics = counters.relics;
  requireValue(Array.isArray(relics) && relics.length <= CHAPITRES.length + 1 && relics.every(id => relicIds.has(id)));
  requireValue(new Set(relics).size === relics.length);
  requireValue(relics.length === Number(champion) + chapter + Number(won));
  // La garde et le premier seigneur partagent la table des cendres.
  relics.forEach((id,i) => {
    const item = VESPER_RELICS.find(r => r.id === id);
    requireValue((item.chapter ?? 0) === Math.max(0, i - Number(champion)));
  });
  requireValue(!champion || kills > 0);

  const saved = record(data.hero);
  const p = new Progression({ vesperLive:true, vesperBlessing:blessing });
  p.level = integer(saved.level, LEVEL_CAP, 1);
  if (expected >= 2) requireValue(saved.refuge !== undefined);
  p.refuge = lireRefuge(expected === 1 ? undefined : saved.refuge,kills);
  p.xpNext = xpForLevel(p.level);
  p.paragon = integer(saved.paragon, PARAGON_CAP);
  p.xp = integer(saved.xp, p.xpNext - Number(p.paragon < PARAGON_CAP));
  p.paragonNext = xpForParagon(p.paragon);
  p.paragonXp = integer(saved.paragonXp, p.paragonNext - 1);
  requireValue(p.level === LEVEL_CAP || (!p.paragon && !p.paragonXp));
  p.attributePoints = integer(saved.attributePoints, 5 * LEVEL_CAP);
  p.skillPoints = integer(saved.skillPoints, LEVEL_CAP);
  p.paragonPoints = integer(saved.paragonPoints, PARAGON_CAP);
  for (const id of ATTRIBUTE_IDS) p.spent[id] = integer(saved.spent[id], 5 * LEVEL_CAP);
  for (const glyph of PARAGON_GLYPHS) p.glyphs[glyph.id] = integer(saved.glyphs[glyph.id], glyph.max);
  const spent = Object.values(p.spent).reduce((sum, n) => sum + n, 0);
  const invested = Object.values(p.glyphs).reduce((sum, n) => sum + n, 0);
  requireValue(spent + p.attributePoints <= (p.level - 1) * 5);
  requireValue(invested + p.paragonPoints <= p.paragon);
  p.gold = integer(saved.gold, Number.MAX_SAFE_INTEGER);
  for (const [id, count] of Object.entries(record(saved.materials))) {
    requireValue(Object.hasOwn(MATERIALS, id));
    p.materials[id] = integer(count);
  }

  const usedIds = new Set(), seenRelics = new Set();
  const unpack = value => {
    const item = unpackItem(record(value), usedIds, nextOrdinal);
    if (item.uid.startsWith('forge:')) {
      requireValue((p.refuge.forge & (item.slot === 'gloves' ? 1 : 2)) !== 0 && item.ilvl <= p.level);
    }
    if (item.relicId) {
      requireValue(relics.includes(item.relicId) && !seenRelics.has(item.relicId));
      seenRelics.add(item.relicId);
    }
    return item;
  };
  requireValue(Array.isArray(saved.bag) && saved.bag.length === p.inventory.capacity);
  saved.bag.forEach((entry, index) => {
    if (entry === null) return;
    const item = unpack(entry);
    item.bagIndex = index;
    p.inventory.items[index] = item;
  });
  requireValue(Object.keys(record(saved.equipped)).length === SLOT_IDS.length);
  for (const slot of SLOT_IDS) {
    const entry = saved.equipped[slot];
    if (entry === null) continue;
    const item = unpack(entry);
    const ring = name => name === 'ring1' || name === 'ring2';
    requireValue(item.slot === slot || (ring(slot) && ring(item.slot)));
    item.equippedSlot = slot;
    item.bagIndex = -1;
    p.equipped[slot] = item;
  }
  requireValue(p.equipped.weapon?.hands !== 2 || !p.equipped.offhand);
  p.recompute();
  requireValue(Array.isArray(saved.doses) && saved.doses.length <= p.potions.max);
  requireValue(saved.doses.every(n => doses.has(n)));
  p.potions.doses = saved.doses.slice().sort((a, b) => b - a);
  p.potions.count = p.potions.doses.length;

  requireValue(Array.isArray(counters.pending) && counters.pending.length <= relics.length);
  const pending = counters.pending.map(({id, item}) => {
    const gear = unpack(item);
    requireValue(gear.relicId);
    return { id:integer(id, nextOrdinal - 1), item:gear };
  });
  requireValue(new Set(pending.map(r => r.id)).size === pending.length);
  return { savedAt, zone, chapter, kills, won, blessing, character:p,
    counters:{ nextOrdinal, deaths, champion, relics, pending } };
}

// L’export contient exclusivement l’état du personnage et de la campagne.
// La même validation s’applique aux fichiers et aux points de reprise.
export function campaignFile(loot, route) {
  const raw = encode(loot, route);
  decode(raw);
  return new Blob([raw], {type:'application/json'});
}
export async function readCampaign(file) {
  requireValue(file && file.size > 0 && file.size <= LIMIT * 4);
  return decode(await file.text(), null);
}

// Un seul emplacement pour le serment. Une version illisible ou une écriture
// plus récente d’un autre onglet suspend toute écriture dans cet onglet.
export function openSave() {
  let storage, original, previous = null, legacy = null, saved = null, blocked = '';
  try {
    storage = window.localStorage;
    original = storage.getItem(KEY);
    if (original === null) previous = storage.getItem(PRIOR);
    if (original === null && previous === null) legacy = storage.getItem(LEGACY);
  } catch {
    blocked = 'Stockage local indisponible. Cette partie restera en mémoire.';
  }
  if (!blocked && (original !== null || previous !== null || legacy !== null)) {
    try { saved = original !== null ? decode(original) : previous !== null ? decode(previous,2) : decode(legacy,1); }
    catch { blocked = 'Sauvegarde incompatible ou endommagée. Elle est conservée sans modification.'; }
  }
  let savedAt = saved?.savedAt ?? null;
  let writeError = '';
  return {
    get saved() { return saved; },
    get savedAt() { return savedAt; },
    get blocked() { return !!blocked; },
    get message() { return blocked || writeError; },
    write(loot, route) {
      if (blocked) return false;
      let raw, validated;
      try {
        raw = encode(loot, route);
        // Relire avant de remplacer la dernière copie utilisable.
        validated = decode(raw);
      } catch {
        writeError = 'État incomplet. La dernière sauvegarde reste intacte.';
        return false;
      }
      try {
        if (storage.getItem(KEY) !== original ||
            (original === null && (storage.getItem(PRIOR) !== previous ||
              (previous === null && storage.getItem(LEGACY) !== legacy)))) {
          blocked = 'Sauvegarde modifiée dans un autre onglet. Recharge avant de continuer.';
          return false;
        }
        storage.setItem(KEY, raw);
      } catch {
        writeError = 'Écriture impossible. Vérifie l’espace disponible avant de quitter.';
        return false;
      }
      original = raw;
      savedAt = validated.savedAt;
      writeError = '';
      saved = null;
      return true;
    },
  };
}
