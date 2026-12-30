import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { createGame } from '../src/game.js'

const data = JSON.parse(readFileSync(new URL('../public/catalogue.json', import.meta.url)))
const idle = {x:0, z:0, yaw:0, attack:false}
const forward = {...idle, z:-1}
const dt = 1/60

// Même simulation que le jeu. Seuls l'affichage et les sons sont remplacés.
function session() {
  const effects=[], events=[], sounds=[]
  const fx = {
    emit(type, pos, options) { effects.push({type, pos:pos.clone(), options}) },
    clear() { effects.length=0 },
  }
  const game = createGame(data,fx,{play(id){ sounds.push(id) }},(name,value)=>events.push({name,value}))
  function advance(frames, input=idle) {
    for(let i=0;i<frames;i++) game.step(dt,input)
  }
  function until(condition,input=idle) {
    for(let i=0;i<1800&&!condition();i++) game.step(dt,input)
    assert.ok(condition(), 'Condition non atteinte après 30 secondes simulées')
  }
  return {game,p:game.player,effects,events,sounds,advance,until}
}

test('la lame touche après l’armé et l’attaque maintenue enchaîne trois gestes', () => {
  const {game,p,effects,advance,until}=session()
  const guard=game.enemies[0]
  until(()=>p.pos.z<14.6,forward)
  game.action(0,idle)
  advance(10)
  assert.equal(guard.hp,guard.maxHp)
  advance(1)
  assert.ok(guard.maxHp-guard.hp>=p.stats.damage)
  advance(70,{...idle,attack:true})
  const slashes=effects.filter(f=>f.type==='slash')
  assert.deepEqual(slashes.map(f=>f.options.combo),[0,1,2])
  assert.ok(slashes[2].options.radius>slashes[0].options.radius)
  assert.ok(game.kills>=1)
})

test('le feu parcourt la distance jusqu’au garde, coûte du mana et ne peut pas être relancé immédiatement', () => {
  const {game,p,effects,advance}=session()
  const guard=game.enemies[0]
  const fire=game.rules.spells[0]
  game.action(1,idle)
  game.action(1,idle)
  assert.equal(p.mp,p.stats.maxMp-fire.cost)
  assert.equal(game.shots.length,1)
  advance(10)
  assert.equal(guard.hp,guard.maxHp)
  advance(30)
  assert.ok(guard.maxHp-guard.hp>=fire.damage)
  assert.ok(effects.some(e=>e.type==='fire'))
  assert.equal(game.shots.length,0)
  game.action(1,idle)
  assert.equal(game.shots.length,0)
  assert.ok(p.cds[1]>0 && p.cds[1]<fire.cooldown)
})

test('garder l’attaque appuyée ne superpose aucune frappe à la première image d’un sort', () => {
  const {game,p,advance}=session()
  game.action(1,idle)
  const held={...idle,attack:true}
  advance(1,held)
  assert.ok(p.cast>0)
  assert.equal(p.attack,0)
  assert.equal(p.cds[0],0)
  advance(25,held)
  assert.equal(p.cast,0)
  assert.ok(p.attack>0)
})

test('la nova de givre ralentit les deux gardes du pont et épargne les autres ennemis', () => {
  const {game,p,until,advance}=session()
  until(()=>p.pos.z<14.6,forward)
  game.action(2,idle)
  assert.deepEqual(game.enemies.map(e=>e.slow>0),[true,true,false,false,false,false,false])
  assert.equal(game.damageDealt,game.enemies.reduce((total,e)=>total+e.maxHp-e.hp,0))
  advance(220)
  assert.ok(game.enemies.every(e=>e.slow===0))
})

test('le manque de mana bloque le sort sans déclencher son délai de récupération', () => {
  const {game,p,advance,events}=session()
  const away={...idle,yaw:Math.PI}
  // Viser le vide évite de regagner du mana par un changement de niveau.
  game.action(1,away)
  advance(25)
  game.action(2,away)
  advance(25)
  game.action(3,away)
  advance(105)
  game.action(1,away)
  advance(240)
  const before=p.mp
  assert.ok(before<game.rules.spells[1].cost)
  game.action(2,away)
  assert.equal(p.mp,before)
  assert.equal(p.cds[2],0)
  assert.deepEqual(events.at(-1),{name:'hint',value:'Mana insuffisant'})
})

test('la foudre abat un garde, son arme peut être ramassée à proximité et équipée', () => {
  const {game,p,until,sounds}=session()
  game.action(3,idle)
  assert.equal(game.kills,1)
  assert.equal(game.loot.length,1)
  assert.equal(game.pickup(),false)
  const item=game.loot[0]
  until(()=>p.pos.distanceTo(item.pos)<2.8,forward)
  assert.equal(game.pickup(),true)
  assert.equal(game.loot.length,0)
  assert.equal(p.bag[1],item.weapon)
  const start=p.stats
  game.equip(1)
  assert.equal(p.weapon,'axe')
  assert.ok(p.stats.damage>start.damage)
  assert.equal(p.duration[0],p.stats.cooldown)
  assert.equal(sounds.at(-1),'equip')
  game.equip(0)
  assert.deepEqual(p.stats,start)
})

test('une roulade au moment du coup protège le héros, puis impose une récupération', () => {
  const {game,p,until,advance}=session()
  until(()=>p.pos.z<14.6,forward)
  until(()=>game.enemies[0].attack>.59)
  const z=p.pos.z
  game.action(4,forward)
  advance(8)
  assert.ok(p.roll>0 && p.immune>0 && p.pos.z<z)
  assert.equal(p.hp,p.stats.maxHp)
  advance(22)
  assert.equal(p.roll,0)
  game.action(4,forward)
  assert.equal(p.roll,0)
})

test('la potion soigne uniquement un héros blessé, la défaite puis le redémarrage réinitialisent la partie', () => {
  const {game,p,advance,until,effects}=session()
  game.action(5,idle)
  assert.equal(p.potions,3)
  until(()=>p.pos.z<15,forward)
  until(()=>p.hp<=48)
  const hp=p.hp
  game.action(5,idle)
  game.action(5,idle)
  assert.equal(p.potions,2)
  assert.equal(p.hp,hp+70)
  until(()=>game.result==='defeat')
  assert.equal(p.hp,0)
  game.action(5,idle)
  advance(75,forward)
  assert.equal(p.hp,0)
  assert.equal(p.dead,1)
  assert.ok(game.finished)
  game.reset()
  assert.equal(game.result,null)
  assert.equal(game.finished,false)
  assert.equal(game.player.hp,game.player.stats.maxHp)
  assert.equal(game.player.potions,3)
  assert.equal(game.player.pos.z,22.2)
  assert.equal(game.player.level,1)
  assert.equal(effects.length+game.loot.length+game.shots.length+game.kills,0)
})

test('courir tout droit ne permet ni de franchir la grille fermée ni de blesser le seigneur', () => {
  const {game,p,advance,events}=session()
  advance(400,forward)
  assert.equal(p.pos.z,-10)
  assert.equal(game.open,false)
  assert.ok(events.some(e=>e.name==='gate'))
  game.action(3,idle)
  const boss=game.enemies.find(e=>e.kind==='lord')
  assert.equal(boss.hp,boss.maxHp)
  assert.equal(boss.aggro,false)
})

// Le pilote n'écrit jamais dans l'état de jeu. Il avance vers le monstre
// accessible le plus proche et utilise les mêmes commandes que le joueur.
function play(game) {
  const p=game.player
  const distance=e=>Math.hypot(e.pos.x-p.pos.x,e.pos.z-p.pos.z)
  for(let i=0;i<60*90&&!game.result;i++) {
    const target=game.enemies
      .filter(e=>e.hp>0 && (game.open||e.kind!=='lord'))
      .sort((a,b)=>distance(a)-distance(b))[0]
    const d=distance(target)
    const x=target.pos.x-p.pos.x, z=target.pos.z-p.pos.z
    const move=d>1.08 ? 1/d : 0
    const input={x:x*move,z:z*move,yaw:Math.atan2(-x,-z),attack:d<2.62}
    if(!p.attack&&!p.cast) {
      for(const [id,range] of [[3,14],[2,5.7],[1,10]]) {
        if(d<range&&!p.cds[id]&&p.mp>=game.rules.spells[id-1].cost) {
          game.action(id,input)
          break
        }
      }
    }
    if(p.hp<p.stats.maxHp/2&&p.potions&&!p.cds[5]) game.action(5,input)
    game.step(dt,input)
    assert.equal(game.open,game.kills>=6)
  }
}

test('du pont au seigneur, la victoire donne une arme légendaire utilisable dans la manche suivante', () => {
  const {game,p,events,advance}=session()
  play(game)
  assert.equal(game.result,'victory')
  assert.equal(game.kills,7)
  assert.equal(game.damageDealt,game.enemies.reduce((sum,e)=>sum+e.maxHp,0))
  assert.deepEqual(events.filter(e=>e.name==='level').map(e=>e.value),[2,3])
  assert.equal(events.filter(e=>e.name==='open').length,1)
  assert.ok(p.bag.length>2)
  assert.equal(p.bag.at(-1).rarity,3)
  advance(75)
  assert.equal(game.finished,true)
  const oldBoss=game.enemies.find(e=>e.kind==='lord')
  game.equip(p.bag.length-1)
  game.reset(true)
  assert.equal(game.round,2)
  assert.equal(game.player.level,p.level)
  assert.equal(game.player.xp,p.xp)
  assert.deepEqual(game.player.bag,[p.bag.at(-1)])
  assert.equal(game.open,false)
  assert.equal(game.kills,0)
  const boss=game.enemies.find(e=>e.kind==='lord')
  assert.ok(boss.hp>oldBoss.hp && boss.damage>oldBoss.damage)
})
