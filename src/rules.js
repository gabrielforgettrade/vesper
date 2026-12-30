// La moyenne des dés du SRD donne la puissance de base. La cadence et les
// affixes sont propres à Vesper. Un indice identique produit le même butin.
const arsenal = [
  { id: 'longsword',  kind: 'sword', name: 'Épée longue',       speed: 1,    crit: .08, title: 'Aube funèbre' },
  { id: 'battleaxe',  kind: 'axe',   name: 'Hache de guerre',   speed: .95,  crit: .14, title: 'Brise-Serment' },
  { id: 'warhammer',  kind: 'mace',  name: 'Marteau de guerre', speed: .97,  crit: .06, title: 'Le Glas' },
  { id: 'greatsword', kind: 'sword', name: 'Espadon',           speed: .85,  crit: .07, title: 'Dernière Vigile' },
  { id: 'greataxe',   kind: 'axe',   name: 'Grande hache',      speed: .84,  crit: .15, title: 'La Décollation' },
  { id: 'maul',       kind: 'mace',  name: 'Maillet',           speed: .83,  crit: .05, title: 'Jugement du roi' },
]

const qualities = [
  { affix: '',               damage: 0,  crit: 0,   leech: 0 },
  { affix: ' des braises',   damage: 4,  crit: .02, leech: 0 },
  { affix: ' du sang noir',  damage: 9,  crit: .05, leech: 1 },
  { affix: '',               damage: 15, crit: .10, leech: 2 },
]

const mana = 10, threshold = .4, bonus = .3, duration = 1.5
const legendaryEffects = {
  sword: Object.freeze({
    id: 'mana', name: 'Flux', mana,
    description: `Si le 3ᵉ coup du combo touche, +${mana} mana une seule fois, même sur plusieurs cibles.`,
  }),
  axe: Object.freeze({
    id: 'execute', name: 'Exécution', threshold, bonus,
    description: `+${bonus * 100} % de dégâts de mêlée si la cible a ${threshold * 100} % de ses PV ou moins.`,
  }),
  mace: Object.freeze({
    id: 'slow', name: 'Entrave', duration,
    description: `Ralentit les déplacements pendant ${duration.toLocaleString('fr-FR')} s. Seule la durée la plus longue compte.`,
  }),
}

// Une arme lente frappe moins souvent. Pour un même gain par seconde,
// chaque point de progression doit donc lui rapporter davantage par coup.
function damageBonus(points, speed) {
  return Math.round(points / speed)
}

function entry(list, id) {
  const row = list.find(item => item.id === id)
  if (!row) throw new Error(`Fiche SRD manquante pour « ${id} »`)
  return row
}

export function createRules(catalogue) {
  const weapons = arsenal.map(base => ({ ...base, mean: entry(catalogue.weapons, base.id).mean }))

  function rollWeapon(level = 1, rarity = 0, index = 0) {
    const base = weapons[index % weapons.length]
    const quality = qualities[rarity]
    const legendary = rarity === 3
    return {
      id: base.id,
      name: legendary ? base.title : base.name + quality.affix,
      kind: base.kind,
      rarity,
      effect: legendary ? legendaryEffects[base.kind] : null,
      damage: 15 + 2 * base.mean + damageBonus(quality.damage + level - 1, base.speed),
      speed: base.speed,
      crit: base.crit + quality.crit,
      leech: quality.leech + (base.kind === 'mace' ? 1 : 0),
    }
  }

  function stats(level = 1, weapon = rollWeapon()) {
    const ranks = level - 1
    return {
      maxHp: 120 + ranks * 20,
      maxMp: 80 + ranks * 10,
      damage: weapon.damage + damageBonus(ranks * 2, weapon.speed),
      cooldown: .48 / weapon.speed,
      crit: weapon.crit,
      leech: weapon.leech,
      need: 100 + ranks * 50,
    }
  }

  // Un sort de zone touche plus de cibles et inflige moins de dégâts par cible.
  function spell(id, name, cost, cooldown, radius, damagePerTier) {
    const { level } = entry(catalogue.spells, id)
    return { id, name, cost, cooldown, radius, damage: level * damagePerTier }
  }

  const spells = [
    spell('fireball', 'Boule de feu', 18, 2.5, 3, 18),
    spell('ice-storm', 'Nova de givre', 25, 6, 6, 9),
    spell('lightning-bolt', 'Foudre', 32, 8, 2, 30),
  ]

  function monster(id, name, healthScale, xp) {
    const { hp, cr } = entry(catalogue.monsters, id)
    return { id, name, hp: Math.round(hp * healthScale), damage: Math.min(28, 9 + cr), xp }
  }

  const monsters = {
    guard: monster('wight', 'Garde déchu', 1.75, 35),
    mage: monster('mage', 'Mage de l’exil', 1.7, 40),
    lord: monster('lich', 'Seigneur des cendres', 5, 140),
  }

  return { rollWeapon, spells, stats, monsters }
}
