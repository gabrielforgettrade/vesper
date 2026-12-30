import { Vector3 } from 'three'
import { constrain } from './terrain.js'

const key = 'vesper-checkpoint-v1'

function browserStorage() {
  // Le stockage peut être interdit, y compris lors de l'accès à localStorage.
  try { return globalThis.localStorage } catch { return null }
}

function integer(value, min, max) {
  return Number.isSafeInteger(value) && value >= min && value <= max
}

function record(value, keys) {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
    && Object.keys(value).length === keys.length && keys.every(k => Object.hasOwn(value, k))
}

export function createCheckpoint(game, storage = browserStorage()) {
  const { rules } = game
  const ids = Array.from({length:6}, (_, i) => rules.rollWeapon(1, 0, i).id)

  // Une arme conservée peut être plus ancienne que le niveau actuel. Ses dégâts
  // augmentent strictement avec le niveau de découverte, que l'on retrouve ici.
  function reference(weapon, level) {
    const index = ids.indexOf(weapon.id)
    if (index < 0 || !integer(weapon.rarity, 0, 3)) return null
    let low = 1, high = level
    while (low <= high) {
      const rank = low + Math.floor((high - low) / 2)
      const { damage } = rules.rollWeapon(rank, weapon.rarity, index)
      if (damage === weapon.damage) return {id:weapon.id, rarity:weapon.rarity, rank}
      if (damage < weapon.damage) low = rank + 1
      else high = rank - 1
    }
    return null
  }

  // La sauvegarde ne fait jamais autorité pour les noms, dégâts, effets,
  // durées ou maxima. Ils proviennent tous des règles du jeu installé.
  function decode(data) {
    if (!record(data, ['version','round','level','xp','potions','equipped','bag','loot','ritual'])
      || data.version !== 1) return null
    const {round, level, xp, potions, equipped, bag, loot, ritual} = data
    if (!integer(round, 1, Number.MAX_SAFE_INTEGER) || !integer(level, 1, Number.MAX_SAFE_INTEGER)
      || !integer(xp, 0, rules.stats(level).need - 1) || !integer(potions, 1, 4)
      || !Array.isArray(bag) || !Array.isArray(loot) || bag.length + loot.length !== 7
      || !integer(equipped, 0, bag.length - 1)
      || !record(ritual, ['lit','blessing']) || !integer(ritual.lit, 0, 7)) return null
    if (ritual.blessing !== null &&
        (ritual.lit !== 7 || !rules.blessings.some(b => b.id === ritual.blessing))) return null

    // Seuls les six gardes et mages de chaque cour et les seigneurs des
    // cycles terminés donnent de l'XP. Les paliers sont une suite arithmétique.
    const {guard,mage,lord} = rules.monsters
    const total = round * (4 * guard.xp + 2 * mage.xp) + (round - 1) * lord.xp
    const spent = (level - 1) * (rules.stats(1).need + rules.stats(level - 1).need) / 2
    if (!Number.isSafeInteger(total) || spent + xp !== total) return null

    function weapon(item, legacy = false) {
      if (!record(item, ['id','rarity','rank']) || !integer(item.rank, 1, level)
        || !integer(item.rarity, legacy ? 0 : 1, legacy && round > 1 ? 3 : 2)) return null
      const index = ids.indexOf(item.id)
      if (index === -1) return null
      if (item.rarity === 0 && (index !== 0 || item.rank !== 1)) return null
      if (legacy && round === 1 && item.rarity !== 0) return null
      return rules.rollWeapon(item.rank, item.rarity, index)
    }
    const arsenal = bag.map((item, i) => weapon(item, i === 0))
    if (arsenal.includes(null)) return null
    const ground = []
    for (const entry of loot) {
      if (!record(entry, ['x','z','weapon'])) return null
      const {x,z} = entry
      const item = weapon(entry.weapon)
      if (!item || !Number.isFinite(x) || !Number.isFinite(z)) return null
      const pos = constrain(new Vector3(x, 0, z), false, .01)
      if (Math.hypot(pos.x - x, pos.z - z) > .001) return null
      ground.push({pos, weapon:item})
    }
    return {round, level, xp, potions, equipped, bag:arsenal, loot:ground, ritual}
  }

  function stored() {
    try {
      const raw = storage.getItem(key)
      if (typeof raw !== 'string' || raw.length > 4096) return null
      return decode(JSON.parse(raw))
    } catch { return null }
  }

  function read() {
    const data = stored()
    return data && {level:data.level, round:data.round, blessing:data.ritual.blessing}
  }

  function save() {
    if (game.open !== true || game.result !== null || game.kills !== 6 || game.enemies.length !== 7
      || game.enemies.filter(e => e.kind !== 'lord' && e.hp <= 0).length !== 6
      || !game.enemies.some(e => e.kind === 'lord' && e.hp > 0)) return false
    const {level, xp, potions, equipped, bag} = game.player
    if (!integer(level, 1, Number.MAX_SAFE_INTEGER) || !integer(potions, 0, 4)) return false
    const data = {
      version:1, round:game.round, level, xp, potions:Math.max(1,potions), equipped,
      bag:bag.map(item => reference(item,level)),
      loot:game.loot.map(({pos,weapon}) => ({x:pos.x, z:pos.z, weapon:reference(weapon,level)})),
      ritual:{lit:game.ritual?.lit ?? 0, blessing:game.ritual?.blessing ?? null},
    }
    if (!decode(data)) return false
    try {
      storage.setItem(key, JSON.stringify(data))
      return true
    } catch { return false }
  }

  function load() {
    const data = stored()
    if (!data) return false
    // La validation est terminée avant toute modification de la partie en cours.
    game.reset()
    const {round, level, xp, potions, equipped, bag, loot, ritual} = data
    Object.assign(game, {round, ritual, loot, kills:6, open:true})
    game.scaleEnemies(round)
    for (const enemy of game.enemies) {
      if (enemy.kind !== 'lord') {
        game.damageDealt += enemy.maxHp
        enemy.hp = 0
        enemy.dead = 1
      }
    }
    const p = game.player
    Object.assign(p, {level, xp, potions, bag})
    p.pos.set(0,0,-7.4)
    game.equip(equipped, true)
    p.hp = p.stats.maxHp
    p.mp = p.stats.maxMp
    return true
  }

  function forget() {
    try {
      storage.removeItem(key)
      return true
    } catch { return false }
  }

  return {save,load,forget,read}
}
