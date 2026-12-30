import test from 'node:test'
import assert from 'node:assert/strict'
import {Vector3} from 'three'
import {braziers, floorY, constrain} from '../src/terrain.js'
import {createEnemies, updateEnemies} from '../src/ai.js'
import {createRules} from '../src/rules.js'
import {readFileSync} from 'node:fs'
const data=JSON.parse(readFileSync(new URL('../public/catalogue.json',import.meta.url)))

test('les brasiers bloquent le héros et les marches restent praticables',()=>{
  for(const b of braziers) {
    const v=new Vector3(b.x-Math.sign(b.x)*.3,0,b.z)
    constrain(v,true,.48)
    assert.ok(Math.hypot(v.x-b.x,v.z-b.z)>=b.r+.48-1e-6)
    assert.equal(v.y,floorY(v.z))
  }
  assert.ok(constrain(new Vector3(0,0,-15),false).z>=-10)
  assert.equal(constrain(new Vector3(0,0,-16),true).y,2.1)
})
test('le seigneur atteint les côtés du parvis derrière les deux brasiers',()=>{
  for(const x of [-10,10]) {
    const boss=createEnemies(createRules(data)).at(-1)
    boss.aggro=true
    let reached=false
    const game={
      open:true, enemies:[boss], player:{hp:100, pos:new Vector3(x,2.1,-22)},
      fx:{emit(){}},sound:{play(){}},hurt(){reached=true},
    }
    for(let i=0;i<600&&!reached;i++)updateEnemies(1/60,game)
    assert.ok(reached)
  }
})
