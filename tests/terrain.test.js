import test from 'node:test'
import assert from 'node:assert/strict'
import {Vector3} from 'three'
import {braziers, crypt, floorY, constrain, obstacles, pillars, zoneAt} from '../src/terrain.js'
import {createEnemies, updateEnemies} from '../src/ai.js'
import {createRules} from '../src/rules.js'
import {readFileSync} from 'node:fs'
const data=JSON.parse(readFileSync(new URL('../public/catalogue.json',import.meta.url)))

test('le nom de la zone distingue la cour de la crypte à la même latitude',()=>{
  const {entry,start,end,z,half,passage}=crypt
  assert.equal(zoneAt(z).name,'Cour des Veilleurs')
  assert.equal(zoneAt(z,entry-.1).name,'Cour des Veilleurs')
  assert.equal(zoneAt(z,entry).name,'Crypte des Veilleurs')
  assert.equal(zoneAt(z+passage+.1,entry+1).name,'Cour des Veilleurs')
  assert.equal(zoneAt(z-half+.1,(start+end)/2).name,'Crypte des Veilleurs')
})

test('aller-retour à niveau entre cour et crypte, puis accès au seigneur par le sceau',()=>{
  const step=.125
  for(const open of [false,true]) {
    const v=new Vector3(0,0,crypt.z)
    for(const direction of [1,-1]) {
      for(let x=0;x<crypt.end-1;x+=step) {
        v.x+=direction*step
        const expected=v.clone()
        constrain(v,open,.48)
        assert.deepEqual(v,expected)
      }
    }
    assert.equal(v.x,0)
    for(let z=crypt.z;z>-24;z-=step) {
      v.z-=step
      constrain(v,open,.48)
    }
    assert.equal(v.z,open?-24:-10)
    assert.equal(v.y,open?2.1:floorY(-10))
  }
})

test('les murs de la crypte bloquent chaque gabarit sans le renvoyer dans la cour',()=>{
  const {entry,start,end,z,passage,half}=crypt
  for(const r of [.39,.48,.73]) {
    const at=(x,dz)=>constrain(new Vector3(x,0,z+dz),false,r)
    assert.equal(at(-entry,0).x,-entry+r)
    assert.equal(at(end,0).x,end-r)
    for(const s of [-1,1]) {
      assert.equal(at(entry-r+.1,s*5).x,entry-r)
      const corridor=at((entry+start)/2,s*passage)
      assert.equal(corridor.x,(entry+start)/2)
      assert.equal(corridor.z,z+s*(passage-r))
      assert.equal(at(start+r-.1,s*4).x,start+r)
      assert.equal(at(21,s*half).z,z+s*(half-r))
    }
  }
})

test('longer les deux bords du couloir et tourner à chaque débouché sans saut',()=>{
  const {entry,start,z,passage}=crypt,r=.48
  for(const side of [-1,1])for(const direction of [-1,1]) {
    const edge=z+side*(passage-r)
    const v=new Vector3((entry+start)/2,0,edge)
    const exit=direction<0?entry-r:start+r
    while(direction*(exit-v.x)>0) {
      const x=v.x+direction*.1
      v.set(x,0,edge+side*.02)
      constrain(v,false,r)
      assert.equal(v.x,x)
      assert.equal(v.z,direction*(exit-x)>0?edge:edge+side*.02)
    }
    v.z=edge+side*.2
    constrain(v,false,r)
    assert.equal(v.z,edge+side*.2)
  }
})

test('les quatre piliers et les quatre brasiers de la crypte restent solides près des murs et entre eux',()=>{
  const nearCrypt=p=>p.crypt
  const props=obstacles.filter(nearCrypt)
  assert.equal(pillars.filter(nearCrypt).length,4)
  assert.equal(braziers.filter(nearCrypt).length,4)
  for(const r of [.39,.48,.73])for(const p of props) {
    for(let i=0;i<16;i++) {
      const a=i*Math.PI/8
      const v=new Vector3(p.x+.3*Math.cos(a),0,p.z+.3*Math.sin(a))
      constrain(v,true,r)
      for(const q of props) assert.ok(Math.hypot(v.x-q.x,v.z-q.z)>=q.r+r-1e-6)
      assert.equal(v.y,0)
      assert.deepEqual(constrain(v.clone(),true,r),v)
    }
  }
})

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
