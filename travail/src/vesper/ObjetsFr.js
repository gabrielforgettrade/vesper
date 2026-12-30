// Présentation uniquement. La relecture des tirages v1 dépend des noms internes.
import { STATS } from '../game/Affixes.js';

export const RANK = {
  common:'Commun', magic:'Magique', rare:'Rare', legendary:'Légendaire', unique:'Unique', mythic:'Mythique',
};
export const SLOT = {
  helm:'Heaume', chest:'Plastron', boots:'Bottes', gloves:'Gants', belt:'Ceinture',
  ring1:'Anneau I', ring2:'Anneau II', weapon:'Arme', offhand:'Main gauche', amulet:'Amulette',
};
const bases = {
  coif:'Coiffe matelassée', cap:'Casque riveté', sallet:'Salade de fer', barbute:'Barbute',
  greathelm:'Grand heaume', reliqhood:'Capuche du reliquaire',
  jerkin:'Pourpoint de cuir', robe:'Robe de cendre', brigandine:'Brigandine', cuirass:'Cuirasse de plates',
  harness:'Harnois de l’ossuaire', shroud:'Linceul de la Vigile',
  wraps:'Bandes de lin', grasps:'Gants de peau', gauntlets:'Gantelets de fer',
  vambraces:'Brassards', reliqgloves:'Gants du reliquaire',
  treads:'Bottines lacées', boots:'Bottes de peau', greaves:'Grèves de fer', sabatons:'Solerets',
  fenwalkers:'Grèves des marais', cord:'Corde nouée', girdle:'Ceinturon de cuir',
  warbelt:'Ceinturon de guerre', cincture:'Ceinture dorée', tithecord:'Cordon de dîme',
  pendant:'Pendentif en os', talisman:'Talisman de fer', torc:'Torque d’argent', reliquary:'Médaillon',
  band:'Anneau de fer', loop:'Bague en os', signet:'Chevalière', seal:'Sceau d’Ossuar',
  falchion:'Fauchon', dagger:'Kris d’Ossuar', longsword:'Épée longue', warmace:'Masse de guerre',
  greataxe:'Grande hache', runestaff:'Bâton runique', scythe:'Faux de moissonneur', huntbow:'Arc de chasse',
  buckler:'Bocle de fer', kite:'Écu', tower:'Pavois', grimoire:'Grimoire', focus:'Orbe', quiver:'Carquois d’os',
};
const themes = {
  blood:['du tribut','des veines rouges','de la saignée'],
  holy:['de l’encens','des neuf cierges','du sanctuaire'],
  shadow:['du silence','du voile noir','de la lune morte'],
  cold:['du givre','du long hiver','des gelées blanches'],
  fire:['des braises','du bûcher','de la fournaise'],
  lightning:['de l’orage','du tonnerre','de la foudre'],
  decay:['du marais','des vers','de la fièvre'],
  physical:['du guet','des remparts','du bourreau'],
};
const uniques = {
  Thornmaw:'Gueule d’épines', Vaulderhaunt:'Huitième des neuf', Sablecry:'Cri de la veuve',
  Emberquill:'Dernier sermon', Grieftooth:'Croc du deuil', Palewatch:'L’Œil sans sommeil',
  Cindercreed:'Flamme gardée', Hollowbell:'Glas de la neuvième heure',
  'Crown of Quiet Hours':'Couronne des heures calmes', 'Sallet of the Drowned Choir':'Salade du chœur noyé',
  'Vaultmask of Ossuar':'Masque du caveau d’Ossuar', 'Harness of the Unmade Saint':'Harnois du saint déchu',
  'Ossuary Cuirass':'Cuirasse de l’ossuaire', 'Shroud of the Ninth Vigil':'Linceul de la neuvième vigile',
  'Grasp of the Ashen Verdict':'Poigne du verdict de cendre', 'Reliquary Gauntlets':'Gantelets du reliquaire',
  'Gravebinder Wraps':'Liens du fossoyeur', 'Stride of the Silent Pilgrim':'Pas du pèlerin muet',
  'Sabatons of Long Penance':'Solerets de longue pénitence', 'Fenwalker Greaves':'Grèves du passeur',
  'Girdle of Cold Iron Faith':'Ceinture de foi de fer', 'Cincture of the Kept Oath':'Ceinturon du serment tenu',
  'Tithe-Cord of Ossuar':'Dîme d’Ossuar', 'Cinderheart Reliquary':'Reliquaire du cœur de braise',
  'Pendant of the Nameless Warden':'Pendentif du gardien sans nom', 'Sablestone Talisman':'Talisman de pierre noire',
  'Signet of the Low Door':'Chevalière de la porte basse', 'Bandreave':'Second verdict', 'Ossuar Seal':'Sceau d’Ossuar',
};
const flavour = new Map([
  ['Recovered from the ossuary beneath the Sanctum, still warm.', 'On l’a retrouvé encore chaud dans l’ossuaire du sanctuaire.'],
  ['The smith left no mark. The buyer left no name.', 'Ni marque de forgeron, ni nom d’acheteur.'],
  ['Nine were made. Eight are accounted for.', 'Neuf exemplaires forgés. Huit retrouvés.'],
  ['It has been sharpened more often than it has been washed.', 'Plus souvent affûté que lavé.'],
  ['The prayer etched inside was never finished.', 'La prière gravée à l’intérieur s’interrompt au milieu d’un mot.'],
  ['Taken from a hand that would not open.', 'Il a fallu desserrer les doigts du mort un à un.'],
  ['Older than the crypt it was buried in.', 'Son histoire précède celle de la crypte.'],
  ['Every dent in it is somebody.', 'Chaque entaille porte un visage.'],
  ['The Vigil issued these. The Vigil is gone.', 'La Vigile en distribuait jadis. La Vigile n’est plus.'],
  ['It rings, faintly, when the dead are near.', 'Un tintement à peine audible annonce la présence des morts.'],
]);
export const sets = {
  ashenVigil:'Vigile des cendres', lowDoor:'Gardiens de la porte basse', ninthHour:'Atours de la neuvième heure',
};
export const materials = {
  ironShard:'Éclat de fer', boneDust:'Poussière d’os', emberGlass:'Verre de braise',
  gravesilk:'Soie funéraire', veiledSigil:'Sceau voilé', wardenAsh:'Cendres du gardien',
};
const potions = {minor:'Petite potion', greater:'Grande potion', vigil:'Élixir de la Vigile'};
const gems = {ruby:'Rubis', sapphire:'Saphir', topaz:'Topaze', emerald:'Émeraude', amethyst:'Améthyste', skull:'Éclat d’os'};

const stats = {
  strength:'Force', dexterity:'Dextérité', intelligence:'Intelligence', willpower:'Volonté',
  vitality:'Vitalité', allStats:'Tous les attributs', armour:'Armure', armourPct:'Bonus d’armure',
  life:'Vie maximale', lifePct:'Bonus de vie', lifeOnHit:'Vie par coup', lifeRegen:'Vie par seconde',
  barrier:'Création de barrière', healing:'Soins reçus', damagePct:'Bonus aux dégâts',
  physical:'Dégâts physiques', fire:'Dégâts de feu', cold:'Dégâts de froid', lightning:'Dégâts de foudre',
  shadow:'Dégâts d’ombre', critChance:'Chance de critique', critDamage:'Dégâts critiques',
  attackSpeed:'Vitesse d’attaque', areaDamage:'Dégâts de zone', overpower:'Dégâts d’accablement',
  vsElites:'Dégâts contre les élites', vsInjured:'Dégâts contre les blessés', dotPotency:'Dégâts sur la durée',
  thorns:'Épines', resFire:'Résistance au feu', resCold:'Résistance au froid', resLightning:'Résistance à la foudre',
  resPoison:'Résistance au poison', resShadow:'Résistance à l’ombre', resAll:'Toutes les résistances',
  blockChance:'Chance de blocage', blockAmount:'Dégâts bloqués', dodge:'Esquive', cdr:'Réduction des délais',
  resource:'Ressource maximale', resourceRegen:'Récupération de ressource', moveSpeed:'Vitesse de déplacement',
  magicFind:'Découverte magique', goldFind:'Or supplémentaire', potionCharge:'Capacité de potions',
};
// Les événements d’impact de plusieurs aspects ne produisent pas encore leurs effets de combat.
const aspects = {
  ashenReprisal:['Représailles de cendre','À chaque victime, nova de feu de # % dans un rayon de 4 m.'],
  gravebindings:['Liens de la tombe','Une victime donne +# % de vitesse pendant 3 s, cumulable 3 fois.'],
  splinteringStar:['Étoile brisée','Les critiques infligent # % du coup à deux ennemis proches par la foudre.'],
  hollowKing:['Roi creux','Sous 35 % de vie, barrière de # % de vie maximale toutes les 20 s.'],
  'iron Tithe':['Dîme de fer','La ressource absorbe # % des dégâts reçus.'],
  vesselOfCinders:['Vase de braises','Brûlure de # % du coup en 3 s. Une cible en feu subit 10 % de dégâts en plus.'],
  wintersMandate:['Décret d’hiver','Gel de # %. Le bris retire 25 % de la vie restante.'],
  unbrokenVigil:['Veille sans fin','Après 1 s immobile, dégâts réduits de # % et épines égales à l’armure.'],
  ravenousMaw:['Gueule vorace','Une victime rend # % de la vie maximale.'],
  sunderedCovenant:['Pacte rompu','Les critiques réduisent l’armure adverse de # % pendant 4 s.'],
  stormcallersPact:['Pacte de l’orage','Une ruée laisse un nuage qui inflige # % de dégâts en 2 s.'],
  gildedRefusal:['Refus d’or','Après un blocage ou une esquive, +# % de vitesse d’attaque pendant 2 s.'],
  boneharvest:['Moisson d’os','Après une victime, éclats d’os pour la prochaine frappe × #.'],
  emberboundOath:['Serment de braise','Aura de feu de # % de dégâts par seconde dans un rayon de 3 m.'],
  pallidChoir:['Chœur pâle','Réduction des dégâts égale à # % des résistances.'],
  quietedBlade:['Lame muette','Contre une cible à pleine vie, premier coup accablant à +# % de dégâts.'],
  threefoldWound:['Triple plaie','Chaque troisième frappe sur la même cible ajoute # % de dégâts physiques.'],
  wanderersToll:['Péage du vagabond','En mouvement, dégâts réduits de # % par seconde, cumulable 4 fois.'],
  moltenCrown:['Couronne en fusion','Sous 50 % de vie, un coup reçu libère une onde de feu de # % toutes les 8 s.'],
  exhumedHunger:['Faim exhumée','Par coup, # % de chances de propager du poison autour de la cible.'],
};

const format = new Intl.NumberFormat('fr-CA', {maximumFractionDigits:1});
export const number = value => format.format(value);
const signed = value => (value > 0 ? '+' : '') + number(value);
export const baseName = item => item.relicId ? item.baseLabel : bases[item.baseId] ?? 'Équipement';

export function itemName(item) {
  if (item.kind === 'gold') return number(item.stack) + ' or';
  if (item.kind === 'potion') return (potions[item.potionId] ?? 'Potion') + ' · ' + number(item.heal * 100) + ' %';
  if (item.kind === 'material') return (materials[item.materialId] ?? 'Matériau') + (item.stack > 1 ? ' × ' + number(item.stack) : '');
  if (item.kind !== 'gear') return item.name ?? 'Objet';
  if (item.relicId) return item.name;
  const base = baseName(item);
  if (item.rarity === 'common') return base;
  if (item.set) return base + ' · ' + sets[item.set];
  if (item.rarity === 'unique' || item.rarity === 'mythic') {
    const name = uniques[item.name.split(',')[0]];
    if (name) return name;
  }
  // Variante stable, sans consommer le générateur ni dépendre de la case du sac.
  const words = themes[item.theme] ?? themes.physical;
  let choice = 0;
  for (const letter of item.name) choice = (choice * 31 + letter.codePointAt(0)) % words.length;
  return base + ' ' + words[choice];
}

export const statLabel = stat => stats[stat] ?? 'Bonus';

export function bonusText({stat, value, range}) {
  const amount = range ? '+' + number(range.min) + ' à ' + number(range.max)
    : signed(value) + (STATS[stat]?.kind === 'pct' ? ' %' : '');
  return statLabel(stat) + ' ' + amount;
}

const statByLabel = new Map(Object.entries(STATS).map(([key, def]) => [def.label, key]));
const metrics = {'Damage per Second':'Dégâts/s de l’arme', 'Item Power':'Puissance'};
export function deltaText(row) {
  const id = statByLabel.get(row.label);
  const kind = STATS[id]?.kind;
  const label = stats[id] ?? metrics[row.label] ?? 'Autre bonus';
  return label + (kind === 'range' ? ' (moy.)' : '') + ' ' + signed(row.delta) +
    (kind === 'pct' ? ' pt' + (Math.abs(row.delta) > 1 ? 's' : '') : '');
}

export function describe(item) {
  const lines = [];
  if (item.damage) {
    lines.push(number(item.damage.min) + ' à ' + number(item.damage.max) + ' dégâts · ' +
      number(item.attackSpeed) + ' att./s · ' + number(item.dps) + ' dégâts/s');
  }
  if (item.armour) lines.push(number(item.armour) + ' d’armure de base');
  if (item.implicit) lines.push(bonusText(item.implicit) + ' · inné');
  for (const affix of item.affixes) lines.push(bonusText(affix) + ' · rang ' + affix.tier);
  for (const {gem} of item.sockets) {
    lines.push(gem ? gems[gem.id] + ' · grade ' + (gem.grade + 1) + ' · ' + bonusText(gem.affix) : 'Châsse vide');
  }
  const powers = item.powers.map(power => {
    if (power.effect?.kind === 'stat') return {name:power.name, text:bonusText(power), dormant:false};
    const [name, text] = aspects[power.id] ?? ['Aspect inconnu', 'Effet indisponible.'];
    return {name, text:text.replace('#', number(power.value)), dormant:power.id !== 'ravenousMaw'};
  });
  return {lines, powers, note:item.relicId ? item.flavour : flavour.get(item.flavour)};
}
