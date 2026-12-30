// Le format 1 conserve les valeurs aléatoires réellement consommées. Un
// chargement ne touche jamais au générateur du monde ou au compteur de butin.
import { BASE_BY_ID, RARITY_ORDER, SLOT_IDS, VESPER_RELICS, makeItem } from '../game/Items.js';

const recipes = new WeakMap();
const relics = new Set(VESPER_RELICS.map(r => r.id));

function check(ok) {
  if (!ok) throw new Error('Tirage absent ou incompatible');
}

// Ces quatre sources couvrent le départ, les éliminations, les reliques et
// les récompenses de scénario. Les objets de démonstration ne sont pas suivis.
export function makeTrackedItem(rand, options) {
  const draws = [];
  const item = makeItem(() => {
    const value = rand();
    draws.push(value);
    return value;
  }, options);
  recipes.set(item, { options: { ...options }, draws });
  return item;
}

// Si une évolution des tables modifie le résultat d’un tirage, ne jamais
// échanger silencieusement un objet existant contre un autre.
function identity(item) {
  return JSON.stringify([
    item.baseId, item.name, item.rarity, item.slot, item.ilvl, item.hands, item.set,
    item.armour, item.damage, item.attackSpeed, item.implicit?.value,
    item.affixes.map(a => [a.id, a.tier, a.value, a.range]),
    item.powers.map(p => [p.id, p.value]),
    item.sockets.map(s => s.gem ? [s.gem.id, s.gem.grade] : null), item.stats,
  ]);
}

export function packItem(item) {
  if (item === null) return null;
  const recipe = recipes.get(item);
  check(recipe && item.kind === 'gear' && item.uid === recipe.options.uid);
  return { ...recipe, reqLevel: item.reqLevel, identity: identity(item) };
}

export function unpackItem(record, usedIds, nextOrdinal) {
  const { options, draws, reqLevel } = record;
  check(options && typeof options === 'object' && !Array.isArray(options));
  const { uid, ilvl, slot, base, rarity, luck, magicFind, relicId } = options;
  check(typeof uid === 'string' && !usedIds.has(uid) && uid.length <= 48);
  const origin = /^(?:drop:(\d+):\d+|(?:req|vesper):(\d+))$/.exec(uid);
  const crafted = (slot === 'gloves' || slot === 'boots') && uid === 'forge:' + slot;
  check(crafted ? options.forceSet === 'ashenVigil' && rarity === 'legendary' && base === undefined
    : options.forceSet === undefined);
  check(crafted || (origin ? Number(origin[1] ?? origin[2]) < nextOrdinal :
    SLOT_IDS.includes(slot) && uid === 'start:' + slot));
  check(Number.isInteger(ilvl) && ilvl > 0 && ilvl <= 100);
  check(slot === undefined || SLOT_IDS.includes(slot));
  check(rarity === undefined || RARITY_ORDER.includes(rarity));
  if (base !== undefined) {
    const target = slot === 'ring1' || slot === 'ring2' ? 'ring' : slot;
    check(BASE_BY_ID.has(base) && BASE_BY_ID.get(base).slot === target);
  }
  check((relicId === undefined && !uid.startsWith('vesper:')) ||
    (relics.has(relicId) && uid.startsWith('vesper:')));
  for (const n of [luck, magicFind]) check(n === undefined || (Number.isFinite(n) && n >= 0 && n < 100000));
  check(Array.isArray(draws) && draws.length > 0 && draws.length <= 256);
  check(draws.every(n => Number.isFinite(n) && n >= 0 && n < 1));
  // Seuls les champs de ce format entrent dans la fabrique. Aucun effet,
  // attribut dérivé, texte ou objet de rendu n'est accepté depuis le stockage.
  let cursor = 0;
  const item = makeTrackedItem(() => {
    check(cursor < draws.length);
    return draws[cursor++];
  }, { uid, ilvl, slot, base, rarity, luck, magicFind, relicId, forceSet:options.forceSet });
  check(cursor === draws.length && identity(item) === record.identity);
  check(Number.isInteger(reqLevel) && reqLevel >= 1 && reqLevel <= item.reqLevel);
  check(item.relicId || reqLevel === item.reqLevel);
  item.reqLevel = reqLevel;
  usedIds.add(uid);
  return item;
}
