import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { createRules } from '../src/rules.js'

const catalogue = JSON.parse(readFileSync(new URL('../public/catalogue.json', import.meta.url), 'utf8'))
const { rollWeapon, stats, spells, monsters } = createRules(catalogue)

test('les 673 fiches du SRD sont identifiables et renvoient à la source', () => {
  assert.match(catalogue.attribution, /Creative Commons Attribution 4.0/)
  for (const [key, count] of Object.entries({ weapons: 37, spells: 319, monsters: 317 })) {
    const rows = catalogue[key]
    assert.equal(rows.length, count)
    assert.equal(new Set(rows.map(o => o.id)).size, count)
    for (const row of rows) {
      assert.match(row.id, /^[a-z0-9]+(-[a-z0-9]+)*$/)
      assert.ok(row.name.trim() && Number.isInteger(row.page) && row.page > 0)
    }
  }
})

test('la progression augmente les ressources et les dégâts de la même arme', () => {
  const weapon = rollWeapon()
  assert.equal(weapon.id, 'longsword')
  assert.deepEqual(stats(1, weapon), {
    maxHp: 120, maxMp: 80, damage: 24, cooldown: .48, crit: .08, leech: 0, need: 100,
  })
  const levelTwo = stats(2, weapon)
  for (const key of ['maxHp', 'maxMp', 'damage', 'need']) {
    assert.ok(levelTwo[key] > stats(1, weapon)[key])
  }
  assert.equal(Math.ceil(monsters.guard.hp / weapon.damage), 4)
  assert.ok(3 * monsters.guard.xp >= stats(1, weapon).need)
})

test('les six armes ont quatre raretés et des dégâts par seconde comparables au départ', () => {
  const names = new Set()
  const ids = ['longsword', 'battleaxe', 'warhammer', 'greatsword', 'greataxe', 'maul']
  for (const [index, id] of ids.entries()) {
    let previousDamage = 0
    for (let rarity = 0; rarity < 4; rarity++) {
      const weapon = rollWeapon(1, rarity, index)
      assert.equal(weapon.id, id)
      assert.equal(weapon.rarity, rarity)
      assert.ok(weapon.damage > previousDamage)
      assert.ok(weapon.crit >= 0 && weapon.crit <= 1 && weapon.leech >= 0)
      assert.deepEqual(rollWeapon(1, rarity, index + 6), weapon)
      const dps = stats(1, weapon).damage / stats(1, weapon).cooldown
      if (rarity === 0) assert.ok(dps >= 45 && dps <= 55)
      names.add(weapon.name)
      previousDamage = weapon.damage
    }
  }
  assert.equal(names.size, 24)
})

test('les trois pouvoirs sont utilisables dès le premier niveau', () => {
  assert.deepEqual(spells.map(s => s.damage), [54, 36, 90])
  assert.ok(spells.reduce((sum, s) => sum + s.cost, 0) <= stats().maxMp)
  assert.ok(spells.every(s => s.cost > 0 && s.cooldown > 0 && s.radius > 0))
  assert.ok(monsters.lord.hp > 5 * monsters.guard.hp)
  assert.ok(monsters.lord.damage < stats().maxHp / 4)
})

test('les caractéristiques du combat proviennent réellement du catalogue', () => {
  const other = structuredClone(catalogue)
  other.weapons.find(w => w.id === 'longsword').mean++
  other.spells.find(s => s.id === 'fireball').level++
  other.monsters.find(m => m.id === 'lich').hp++
  const rules = createRules(other)
  assert.ok(rules.rollWeapon().damage > rollWeapon().damage)
  assert.ok(rules.spells[0].damage > spells[0].damage)
  assert.ok(rules.monsters.lord.hp > monsters.lord.hp)
  assert.throws(() => createRules({ ...catalogue, spells: [] }), /fireball/)
})
