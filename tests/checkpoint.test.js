import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { Vector3 } from 'three'
import { createGame } from '../src/game.js'
import { createCheckpoint } from '../src/checkpoint.js'

const data = JSON.parse(readFileSync(new URL('../public/catalogue.json', import.meta.url)))
const idle = {x:0, z:0, yaw:0, attack:false}

function memory() {
  const store = new Map()
  return {
    setItem(key,value) { store.set(key,value) },
    getItem(key) { return store.get(key) ?? null },
    removeItem(key) { store.delete(key) },
    get entry() { return [...store][0] },
  }
}

function session(storage = memory()) {
  const game = createGame(data, {emit(){}, clear(){}}, {play(){}})
  return {game, storage, point:createCheckpoint(game,storage)}
}

// Déclencher les six éliminations par la simulation pour conserver l'XP,
// les armes tirées et le bonus de potion produits par les règles du jeu.
function clearCourt(game) {
  for (const e of game.enemies) {
    if (e.kind === 'lord') continue
    e.pos.set(0,0,game.player.pos.z-1.65)
    e.hp=1
  }
  game.action(3,idle)
  assert.equal(game.kills,6)
  assert.equal(game.open,true)
}

test('la reprise devient disponible après les six sentinelles et disparaît sur demande', () => {
  const {game,point}=session()
  assert.equal(point.read(),null)
  assert.equal(point.load(),false)
  assert.equal(point.save(),false)
  game.open=true
  game.kills=6
  assert.equal(point.save(),false)
  game.reset()
  clearCourt(game)
  game.open=false
  assert.equal(point.save(),false)
  game.open=true
  assert.equal(point.save(),true)
  const header={round:1,level:game.player.level,blessing:null}
  assert.deepEqual(point.read(),header)
  game.enemies.at(-1).hp=0
  assert.equal(point.save(),false)
  game.hurt(10000)
  assert.equal(game.result,'defeat')
  assert.equal(point.save(),false)
  assert.deepEqual(point.read(),header)
  assert.equal(point.forget(),true)
  assert.equal(point.read(),null)
  assert.equal(point.load(),false)
})

test('un nouveau chargement rend tout le butin et place le héros en sécurité devant les marches', () => {
  const {game,storage,point}=session()
  clearCourt(game)
  game.pickup()
  game.pickup()
  game.equip(2)
  const previous=game.player
  previous.hp=1
  previous.mp=0
  previous.potions=0
  game.ritual={lit:5,blessing:null}
  const lord=game.enemies.find(e=>e.kind==='lord')
  lord.hp=1
  lord.aggro=true
  assert.equal(point.save(),true)
  assert.equal(previous.potions,0)
  const {game:next,point:reload}=session(storage)
  next.action(1,idle)
  assert.equal(next.shots.length,1)
  assert.equal(reload.load(),true)
  const p=next.player
  assert.equal(p.level,previous.level)
  assert.equal(p.xp,previous.xp)
  assert.equal(p.potions,1)
  assert.deepEqual(p.bag,previous.bag)
  assert.equal(p.equipped,2)
  assert.equal(p.weapon,'mace')
  assert.deepEqual(p.stats,previous.stats)
  assert.equal(p.hp,p.stats.maxHp)
  assert.equal(p.mp,p.stats.maxMp)
  assert.ok(p.cds.every(n=>n===0))
  assert.equal(p.roll+p.cast+p.hit+p.attack+p.dead+p.immune,0)
  assert.deepEqual(p.pos,new Vector3(0,0,-7.4))
  assert.equal(next.shots.length,0)
  assert.equal(next.result,null)
  assert.equal(next.finished,false)
  assert.equal(next.open,true)
  assert.equal(next.kills,6)
  assert.deepEqual(next.ritual,game.ritual)
  assert.deepEqual(next.loot,game.loot)
  assert.ok(next.loot.every(drop=>drop.pos instanceof Vector3))
  assert.equal(next.enemies.filter(e=>e.hp===0&&e.dead===1).length,6)
  const boss=next.enemies.find(e=>e.kind==='lord')
  assert.equal(boss.hp,lord.maxHp)
  assert.equal(boss.aggro,false)
  assert.equal(next.damageDealt,next.enemies.filter(e=>e!==boss).reduce((n,e)=>n+e.maxHp,0))
  for(let i=0;i<120;i++) next.step(1/60,idle)
  assert.equal(boss.aggro,false)
  assert.equal(p.hp,p.stats.maxHp)
  assert.equal(next.pickup(100),true)
  assert.equal(reload.load(),true)
  assert.deepEqual(next.loot,game.loot)
  assert.deepEqual(next.player.bag,previous.bag)
})

test('le deuxième cycle retrouve le seigneur à sa force réelle et la légendaire du cycle précédent', () => {
  const {game,point}=session()
  clearCourt(game)
  for(let i=0;i<490;i++) game.step(1/60,idle)
  const boss=game.enemies.find(e=>e.kind==='lord')
  boss.pos.set(0,0,game.player.pos.z-1.5)
  boss.hp=1
  game.action(3,idle)
  assert.equal(game.result,'victory')
  assert.equal(point.save(),false)
  game.equip(game.player.bag.length-1)
  game.reset(true)
  const reward=game.player.bag[0]
  const originalBoss=game.enemies.find(e=>e.kind==='lord')
  clearCourt(game)
  for (const blessing of ['aid','haste','magic-weapon']) {
    game.ritual={lit:7,blessing}
    game.equip(0,true)
    const before=game.player.stats
    assert.equal(point.save(),true)
    assert.deepEqual(point.read(),{round:2,level:game.player.level,blessing})
    game.reset()
    assert.equal(point.load(),true)
    assert.equal(game.round,2)
    assert.equal(game.player.potions,4)
    assert.deepEqual(game.ritual,{lit:7,blessing})
    assert.deepEqual(game.player.stats,before)
    assert.equal(game.player.hp,before.maxHp)
    assert.equal(game.player.duration[0],before.cooldown)
    assert.deepEqual(game.player.bag[0],reward)
    assert.equal(game.player.bag[0].effect,reward.effect)
    assert.deepEqual(game.enemies.find(e=>e.kind==='lord'),originalBoss)
  }
})

test('les données absentes ou modifiées ne changent jamais la partie active', () => {
  const {game,point,storage}=session()
  clearCourt(game)
  assert.equal(point.save(),true)
  const [key,original]=storage.entry
  assert.ok(!original.includes('damage') && !original.includes('name'))
  game.reset()
  const player=game.player
  for(const alter of [
    d=>{d.version++}, d=>{d.round=0}, d=>{d.level=500000}, d=>{d.xp=-1}, d=>{d.xp++},
    d=>{d.potions=500}, d=>{d.equipped=1.5}, d=>{d.bag=[]},
    d=>{d.bag[0].id='<img src=x>'}, d=>{d.bag[0].rarity=3}, d=>{d.bag[0].rank=300},
    d=>{d.bag[0].damage=999}, d=>{d.bag[0].name='<script>'},
    d=>{d.loot[0].x=1e20}, d=>{d.loot[0].weapon.id='constructor'}, d=>{d.loot.push(d.loot[0])}, d=>{d.loot.pop()},
    d=>{d.ritual.lit=8}, d=>{d.ritual.blessing='aid'}, d=>{d.ritual={lit:7,blessing:'<img>'}},
  ]) {
    const d=JSON.parse(original)
    alter(d)
    storage.setItem(key,JSON.stringify(d))
    assert.equal(point.read(),null,String(alter))
    assert.equal(point.load(),false)
    assert.equal(game.player,player)
    assert.equal(game.open,false)
  }
  for (const raw of ['','null','[1,2]','{','x'.repeat(5000)]) {
    storage.setItem(key,raw)
    assert.equal(point.read(),null)
    assert.equal(point.load(),false)
  }
})

test('interdire le stockage ne bloque pas le combat', () => {
  function fail(){throw new Error('Stockage indisponible')}
  const {game,point}=session({setItem:fail,getItem:fail,removeItem:fail})
  clearCourt(game)
  assert.equal(point.save(),false)
  assert.equal(point.load(),false)
  assert.equal(point.read(),null)
  assert.equal(point.forget(),false)
  assert.equal(game.open,true)
})
