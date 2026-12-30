// Règles de campagne. Les références du SRD restent immuables, seuls les
// identifiants sont sauvegardés. Les bonus sont toujours recalculés.
import catalogue from './data/catalogue.json';
import objets from './data/objets.json';

export const voies = [
  { id:'guard', name:'Sentinelle', bonus:{life:24}, schools:['abjuration','transmutation'], skill:'warcry', text:'Cri de guerre' },
  { id:'hunt', name:'Traqueur', bonus:{critChance:4}, schools:['illusion','divination','enchantment'], skill:'glaive', text:'Glaive de foudre' },
  { id:'ember', name:'Arcaniste', bonus:{resource:18}, schools:['evocation','necromancy','conjuration'], skill:'shockwave', text:'Fissure' },
];
export const collections = {
  voie:voies, sort:catalogue.spells, cible:catalogue.monsters,
  gravure:catalogue.weapons, sceau:objets.items,
};
const index = Object.fromEntries(Object.entries(collections).map(([type, rows]) =>
  [type, new Map(rows.map(row=>[row.id,row]))]));
export const fiche = (type,id) => index[type].get(id);
export const refugeInitial = () => ({
  voie:null, sort:null, maitrise:null, cible:null, vaincu:false,
  gravure:null, sceau:null, forge:0,
});

export function lireRefuge(data, kills) {
  const r = refugeInitial();
  if (data === undefined) return r; // Partie R1 ou R2.
  const check = condition => { if (!condition) throw new Error('Refuge incompatible'); };
  check(data && typeof data === 'object' && !Array.isArray(data));
  for (const key of Object.keys(collections)) {
    check(data[key] === null || index[key].has(data[key]));
    r[key] = data[key];
  }
  if (r.sort) check(kills >= 2 && fiche('voie',r.voie)?.schools.includes(fiche('sort',r.sort).school));
  check(data.maitrise === null || (kills >= 5 && r.sort && ['zeal','steel'].includes(data.maitrise)));
  check(typeof data.vaincu === 'boolean' && (!data.vaincu || (r.cible && kills >= 2)));
  check(!r.cible || kills >= 1);
  check(!r.sceau || data.vaincu);
  check(Number.isInteger(data.forge) && data.forge >= 0 && data.forge <= 3);
  check(!data.forge || data.vaincu);
  r.vaincu = data.vaincu;
  r.maitrise = data.maitrise;
  r.forge = data.forge;
  return r;
}

// Un sort scellé devient un talent passif. L’école détermine la
// caractéristique et le niveau la puissance du bonus.
const ecoles = {
  abjuration:['armour',12], transmutation:['life',5], illusion:['dodge',1],
  divination:['critChance',1], enchantment:['critDamage',3], evocation:['damagePct',1],
  necromancy:['lifeOnHit',1], conjuration:['resource',4],
};
const sceaux = {
  armor:{armour:46}, potion:{healing:14}, ring:{critChance:3}, rod:{life:18},
  scroll:{damagePct:5}, staff:{resource:14}, wand:{critDamage:12},
  weapon:{damagePct:4}, wondrous:{moveSpeed:6},
};
export function effet(type, row) {
  if (!row) return {};
  if (type === 'voie') return row.bonus;
  if (type === 'sort') {
    const [stat,unit] = ecoles[row.school];
    return {[stat]:unit*(2+Math.floor(row.level/3))};
  }
  if (type === 'sceau') return sceaux[row.category];
  if (type === 'gravure') {
    const n = Math.max(1,Math.round(row.mean));
    if (row.damageType === 'slashing') return {damagePct:n};
    if (row.damageType === 'piercing') return {critDamage:n*2};
    if (row.damageType === 'bludgeoning') return {armour:n*9};
    return {dodge:3}; // Filet
  }
  return {};
}
export function apports(r, worn) {
  const list = [effet('voie',fiche('voie',r.voie)),effet('sort',fiche('sort',r.sort))];
  if (worn.weapon && r.gravure) list.push(effet('gravure',fiche('gravure',r.gravure)));
  if (worn.chest && r.sceau) list.push(effet('sceau',fiche('sceau',r.sceau)));
  if (r.maitrise === 'steel') list.push({damagePct:7});
  if (r.maitrise === 'zeal') list.push({life:32,resource:12});
  return list;
}
export function recharge(gear, id) {
  const signature = gear?.signature && gear.signature === id;
  return (1 - (gear?.cdr ?? 0) / 100) * (signature ? 0.80 : 1);
}
// Un écho emprunte un corps et son comportement à l’une des six
// familles de la crypte. Les budgets de vie et de prime restent propres à la fiche.
export function forme(row) {
  if (row.hp >= 150) return 'brute';
  if (row.cr >= 8) return 'wraith';
  if (row.cr >= 4) return 'cultist';
  if (row.hp >= 38) return 'ghoul';
  return row.cr >= 0.5 ? 'hellhound' : 'skeleton';
}
export const familles = {
  brute:'Brute', wraith:'Spectre', cultist:'Cultiste',
  ghoul:'Goule', hellhound:'Molosse', skeleton:'Squelette',
};
export function prime(row) {
  return {hp:90+Math.min(300,Math.ceil(row.hp*0.65+row.cr*5)), or:45+Math.ceil(row.cr*3)};
}
