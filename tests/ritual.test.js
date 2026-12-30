import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { createGame } from '../src/game.js'
import { altars, medallion, lightVotive, litCount, canBless, takeBlessing } from '../src/ritual.js'
import { crypt, zoneAt } from '../src/terrain.js'

const data = JSON.parse(readFileSync(new URL('../public/catalogue.json', import.meta.url)))
const idle = {x:0, z:0, yaw:0, attack:false}

function session(catalogue=data, notify) {
  return createGame(catalogue, {emit(){}, clear(){}}, {play(){}}, notify)
}

function prepare(game) {
  for (const {x,z} of altars) {
    game.player.pos.set(x,0,z)
    assert.equal(lightVotive(game),true)
  }
  game.player.pos.set(medallion.x,0,medallion.z)
  assert.equal(canBless(game),true)
}

test('les trois autels s’allument dans un ordre libre, une seule fois chacun', () => {
  const game=session()
  assert.equal(altars.length,3)
  assert.equal(lightVotive(game),false)
  for (const [i,index] of [2,0,1].entries()) {
    const {x,z}=altars[index]
    game.player.pos.set(x,0,z)
    assert.equal(lightVotive(game),true)
    assert.equal(lightVotive(game),false)
    assert.equal(litCount(game.ritual.lit),i+1)
    assert.equal(takeBlessing(game,'aid'),false)
    game.player.pos.set(medallion.x,0,medallion.z)
    assert.equal(canBless(game),i===2)
  }
  assert.equal(game.ritual.lit,7)
})

test('le médaillon refuse une bénédiction inconnue ou une seconde activation', () => {
  const game=session()
  prepare(game)
  assert.equal(takeBlessing(game,'inconnue'),false)
  assert.equal(canBless(game),true)
  assert.equal(takeBlessing(game,'aid'),true)
  const before=game.player.hp
  for (const {id} of game.rules.blessings) assert.equal(takeBlessing(game,id),false)
  assert.equal(game.player.hp,before)
  assert.deepEqual(game.ritual,{lit:7,blessing:'aid'})
  assert.equal(canBless(game),false)
})

test('les trois effets dépendent du niveau de la fiche SRD, même si le catalogue change', () => {
  for (const id of ['aid','haste','magic-weapon']) for (const extra of [0,1]) {
    const catalogue=structuredClone(data)
    const spell=catalogue.spells.find(s=>s.id===id)
    spell.level+=extra
    const game=session(catalogue)
    const p=game.player
    game.hurt(30)
    const expected={...p.stats}
    if (id==='aid') expected.maxHp+=20*spell.level
    if (id==='haste') expected.cooldown*=1-8*spell.level/100
    if (id==='magic-weapon') expected.damage+=5*spell.level
    prepare(game)
    assert.equal(takeBlessing(game,id),true)
    assert.deepEqual(p.stats,expected)
    assert.equal(p.duration[0],expected.cooldown)
    assert.equal(p.hp,expected.maxHp-30)
  }
})

test('le bonus suit le héros quand il change d’arme et gagne un niveau sans se cumuler', () => {
  const neutral=session().rules
  for (const {id} of neutral.blessings) {
    const game=session()
    const p=game.player
    prepare(game)
    assert.equal(takeBlessing(game,id),true)
    const check=()=>{
      const expected=neutral.stats(p.level,p.bag[p.equipped])
      if (id==='aid') expected.maxHp+=40
      if (id==='haste') expected.cooldown*=.76
      if (id==='magic-weapon') expected.damage+=10
      assert.deepEqual(p.stats,expected)
      assert.equal(p.duration[0],expected.cooldown)
      assert.equal(p.hp,expected.maxHp)
    }
    p.bag.push(game.rules.rollWeapon(1,3,4))
    game.equip(1)
    check()
    // Les trois gardes vaincus par la nova rapportent 105 points d’expérience.
    const guards=game.enemies.filter(e=>e.kind==='guard').slice(0,3)
    for (const guard of guards) {
      guard.pos.copy(p.pos)
      guard.hp=1
    }
    game.action(2,idle)
    assert.equal(p.level,2)
    check()
    game.equip(0)
    check()
  }
})

test('la fin de partie bloque le rituel et le cycle suivant repart sans bénédiction', () => {
  const game=session()
  prepare(game)
  game.hurt(500)
  assert.equal(canBless(game),false)
  assert.equal(takeBlessing(game,'aid'),false)
  game.reset()
  assert.deepEqual(game.ritual,{lit:0,blessing:null})
  prepare(game)
  assert.equal(takeBlessing(game,'aid'),true)
  const lord=game.enemies.find(e=>e.kind==='lord')
  game.open=true
  lord.pos.copy(game.player.pos)
  lord.hp=1
  game.action(2,idle)
  assert.equal(game.result,'victory')
  game.reset(true)
  assert.equal(game.round,2)
  assert.deepEqual(game.ritual,{lit:0,blessing:null})
  assert.deepEqual(game.player.stats,session().rules.stats(game.player.level,game.player.bag[0]))
})

test('depuis la cour, rejoindre les trois feux à pied puis revenir avec le bonus sans ouvrir le sceau', () => {
  const events=[]
  const game=session(data,(kind,count)=>{if(kind==='votive') events.push(count)})
  // Isoler le déplacement réel et ses collisions des attaques des sentinelles.
  game.enemies=[]
  const pos=game.player.pos
  const court={x:0,z:crypt.z}
  pos.set(court.x,0,court.z)
  function walkTo({x,z}) {
    for (let i=0;i<360;i++) {
      const dx=x-pos.x,dz=z-pos.z,d=Math.hypot(dx,dz)
      if (d<.1)return
      game.step(1/60,{...idle,x:dx/d,z:dz/d})
    }
    assert.fail(`Passage bloqué vers (${x}, ${z})`)
  }
  walkTo(medallion)
  assert.equal(zoneAt(pos.z,pos.x).name,'Crypte des Veilleurs')
  assert.equal(canBless(game),false)
  for (const altar of altars) walkTo(altar)
  assert.deepEqual(events,[1,2,3])
  assert.equal(canBless(game),false)
  walkTo(medallion)
  assert.equal(takeBlessing(game,'magic-weapon'),true)
  walkTo(court)
  assert.equal(zoneAt(pos.z,pos.x).name,'Cour des Veilleurs')
  assert.equal(pos.y,0)
  assert.equal(game.player.stats.damage,34)
  assert.equal(game.open,false)
})
