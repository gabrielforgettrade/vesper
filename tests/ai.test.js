import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { Vector3 } from 'three'
import { createEnemies, updateEnemies } from '../src/ai.js'
import { createGame } from '../src/game.js'
import { createRules } from '../src/rules.js'
import { crypt, floorY } from '../src/terrain.js'

const data = JSON.parse(readFileSync(new URL('../public/catalogue.json', import.meta.url)))
const rules = createRules(data)
function arena(kind) {
  const damage=[], shots=[], effects=[]
  const enemies=createEnemies(rules)
  const game={
    player:{pos:new Vector3(0,0,22.2),hp:120},
    open:false,
    enemies:kind ? [enemies.find(e=>e.kind===kind)] : enemies,
    hurt(value){ damage.push(value) },
    shootMage(enemy){ shots.push(enemy) },
    fx:{emit(type,origin,options){ effects.push({type,origin:origin.clone(),options}) }},
    sound:{play(){}},
  }
  const advance = n => { for(let i=0;i<n;i++) updateEnemies(1/60,game) }
  return {game, enemy:game.enemies[0], player:game.player.pos, advance, damage, shots, effects}
}

test('la partie démarre au calme, chaque ennemi se trouve sur son sol', () => {
  const {game,advance,shots,damage}=arena()
  const before=game.enemies.map(e=>e.pos.clone())
  advance(600)
  assert.deepEqual(game.enemies.map(e=>e.pos),before)
  assert.deepEqual(game.enemies.map(e=>e.kind).sort(),['guard','guard','guard','guard','lord','mage','mage'])
  assert.equal(shots.length+damage.length,0)
  for (const e of game.enemies) {
    assert.equal(e.aggro,false)
    assert.equal(e.pos.y,floorY(e.pos.z))
    assert.equal(e.hp,rules.monsters[e.kind].hp)
    assert.equal(e.hp,e.maxHp)
  }
})

test('la détection commence à huit mètres et un coup à distance attire les gardes', () => {
  const {game,enemy,player,advance}=arena('guard')
  player.copy(enemy.pos)
  player.z+=8.01
  advance(5)
  assert.equal(enemy.aggro,false)
  player.z-=.02
  advance(5)
  assert.equal(enemy.aggro,true)
  assert.ok(enemy.speed>0)
  const remote=createEnemies(rules)[0]
  game.enemies=[remote]
  remote.aggro=true
  player.z=23
  advance(10)
  assert.ok(remote.pos.z>11)
})

test('le ralentissement prend fin et les gardes ne se superposent pas', () => {
  const {game,enemy,player,advance}=arena()
  const second=game.enemies[1]
  game.enemies=[enemy,second]
  player.set(0,0,15)
  second.pos.copy(enemy.pos)
  enemy.slow=.7
  enemy.hit=1
  advance(25)
  assert.ok(enemy.speed<second.speed)
  assert.equal(enemy.hit,0)
  advance(110)
  assert.equal(enemy.slow,0)
  assert.ok(enemy.pos.distanceTo(second.pos)>.88)
})

for (const [action,label,windup] of [
  ['guard','Frappe du garde',.75],
  ['mage','Tir du mage',.91],
  ['lord','Lame du seigneur',.81],
  ['shock','Choc du seigneur',1.12],
]) {
  const kind=action==='shock'?'lord':action
  test(`${label} après ${windup*1000} ms de préparation, à 65 % du geste`, () => {
    for (const hz of [60,120]) {
      const {game,enemy,player,damage,shots}=arena(kind)
      game.open=true
      if (action==='lord') enemy.strikes=1 // Alterner après le premier choc.
      player.copy(enemy.pos)
      player.z+=1.5
      const frames=Math.ceil(windup*hz)
      for (let i=1;i<frames;i++) updateEnemies(1/hz,game)
      assert.equal(enemy.action,action)
      assert.ok(enemy.attack<.65)
      assert.equal(damage.length+shots.length,0)
      updateEnemies(1/hz,game)
      assert.ok(enemy.attack>=.65)
      assert.equal(action==='mage'?shots.length:damage.length,1)
    }
  })

  test(`${label} évitable par une roulade latérale`, () => {
    const idle={x:0,z:0,yaw:0,attack:false}
    function lostHp(hz,dodge) {
      const game=createGame(data,{clear(){},emit(){}},{play(){}})
      const enemy=game.enemies.find(e=>e.kind===kind)
      game.enemies=[enemy]
      game.open=true
      if (action==='lord') enemy.strikes=1
      enemy.pos.set(0,0,action==='mage'?-3:-1.5)
      game.player.pos.set(0,0,0)
      for (let i=0;i<1.5*hz;i++) {
        // Attendre que le mage ait visé. En mêlée, réagir en fin de préparation.
        if (dodge && (action==='mage'?game.shots.length:enemy.attack>=.56)) {
          game.action(4,{...idle,x:1})
          dodge=false
        }
        game.step(1/hz,idle)
      }
      return game.player.stats.maxHp-game.player.hp
    }
    for (const hz of [60,120]) {
      assert.ok(lostHp(hz,false)>0)
      assert.equal(lostHp(hz,true),0)
    }
  })
}

test('la frappe de mêlée est unique et son orientation reste verrouillée pendant l’armé', () => {
  const {enemy,advance,player,damage}=arena('guard')
  player.copy(enemy.pos)
  player.z+=1.5
  advance(35)
  assert.deepEqual(damage,[])
  advance(30)
  assert.deepEqual(damage,[enemy.damage])
  advance(65)
  assert.equal(enemy.strikes,2)
  assert.ok(enemy.attack>0 && enemy.attack<.65)
  player.z-=3
  advance(50)
  assert.ok(enemy.attack>=.65)
  assert.deepEqual(damage,[enemy.damage])
})

test('le mage lance un projectile à distance et sa mort interrompt le suivant', () => {
  const {enemy,advance,player,shots,damage}=arena('mage')
  player.copy(enemy.pos)
  player.z+=7
  advance(60)
  assert.deepEqual(shots,[enemy])
  assert.deepEqual(damage,[])
  advance(120)
  assert.equal(enemy.strikes,2)
  assert.ok(enemy.attack>0)
  enemy.hp=0
  advance(26)
  assert.ok(enemy.dead>.5 && enemy.dead<.6)
  advance(30)
  assert.equal(enemy.dead,1)
  assert.equal(enemy.attack,0)
  assert.equal(shots.length,1)
})

test('le portail retient le seigneur, l’avertissement laisse le temps de sortir du cercle', () => {
  const {game,enemy,advance,player,effects,damage}=arena('lord')
  player.copy(enemy.pos)
  player.z+=2
  enemy.aggro=true
  advance(120)
  assert.equal(effects.length,0)
  assert.equal(enemy.attack,0)
  assert.equal(enemy.pos.z,-24)
  game.open=true
  advance(15)
  assert.equal(effects[0].type,'warning')
  const {radius,duration}=effects[0].options
  assert.ok(duration>.8)
  player.z=enemy.pos.z+radius+.05
  advance(Math.ceil(duration*60)-15)
  assert.equal(effects[1].type,'fire')
  assert.equal(effects[1].options.radius,radius)
  assert.deepEqual(effects[0].origin,effects[1].origin)
  assert.deepEqual(damage,[])
  player.z=enemy.pos.z+1.9
  advance(120)
  assert.deepEqual(damage,[enemy.damage])
})

test('le choc du seigneur frappe au moment indiqué, une seule fois', () => {
  const {game,enemy,advance,player,effects,damage}=arena('lord')
  game.open=true
  player.copy(enemy.pos)
  player.x+=2.1
  advance(1)
  const hitFrame=Math.ceil(effects[0].options.duration*60)
  advance(hitFrame-2)
  assert.equal(damage.length,0)
  advance(1)
  assert.ok(damage[0]>enemy.damage)
  advance(40)
  assert.equal(damage.length,1)
})

test('le seigneur quitte les marches pour contourner le coin de la cour', () => {
  const {game,enemy,player,advance,damage}=arena('lord')
  game.open=true
  enemy.aggro=true
  player.set(-10,0,-9)
  advance(480)
  assert.ok(damage.length>0)
  assert.ok(enemy.pos.x< -6)
  assert.equal(enemy.pos.y,0)
})

test('un mage ne peut pas se retirer derrière la grille fermée', () => {
  const {enemy,player,advance}=arena('mage')
  enemy.pos.set(0,0,-9.4)
  player.set(0,0,-9)
  advance(140)
  assert.ok(enemy.pos.z>=-10)
  assert.equal(enemy.pos.y,floorY(enemy.pos.z))
})

test('les trois adversaires poursuivent le héros dans les deux ailes de la crypte puis reviennent dans la cour', () => {
  for (const kind of ['guard','mage','lord']) for (const side of [-1,1]) {
    const {game,enemy,player,advance,damage,shots}=arena(kind)
    game.open=kind==='lord'
    enemy.aggro=true
    const strikes=()=>damage.length+shots.length
    player.set((crypt.start+crypt.end)/2,0,crypt.z+side*5)
    advance(20*60)
    assert.ok(strikes()>0,kind+' atteint la crypte')
    assert.ok(enemy.pos.x>crypt.entry)
    const before=strikes()
    player.set(crypt.entry-1.2,0,crypt.z-side*5)
    advance(20*60)
    assert.ok(strikes()>before,kind+' rejoint la cour')
    assert.ok(enemy.pos.x<crypt.start)
  }
})

test('le mage ne tire pas à travers la façade, même si la cible se cache pendant sa préparation', () => {
  const {enemy,player,advance,shots}=arena('mage')
  enemy.pos.set(crypt.entry-2,0,crypt.z)
  player.set(crypt.start+1,0,crypt.z)
  advance(15)
  assert.equal(enemy.action,'mage')
  player.z+=5
  advance(50)
  assert.equal(shots.length,0)
  enemy.action=null
  enemy.attack=0
  enemy.pos.set(crypt.entry-1,0,player.z)
  advance(1)
  assert.equal(enemy.action,null)
  assert.ok(enemy.speed>0)
})
