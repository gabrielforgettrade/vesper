import * as T from 'three'
import {createVotives} from './votives.js'
import {createWorld,haloTexture} from './world.js'
import {pillars,floorY} from './terrain.js'
import {asset} from './assets.js'
import {createHero} from './hero.js'
import {createFoe} from './foes.js'
import {createFx} from './fx.js'
import {createSound} from './sounds.js'
import {createGame,colors} from './game.js'
import {createHud} from './hud.js'
import {createPipeline} from './pipeline.js'

const {sin,cos,hypot,max,min}=Math
const canvas=document.querySelector('#world')
const keys=new Set()
const settingKey='vesper-graphics-v1'
const settings={sound:true,quality:matchMedia('(pointer: coarse)').matches?1:2}
try {
  const saved=JSON.parse(localStorage.getItem(settingKey))
  if(saved&&[0,1,2].includes(saved.quality))Object.assign(settings,saved)
}catch{}
const input={x:0,z:0,yaw:0,pitch:0,attack:false}
let stick=null,drag=null,zoom=5.45
function clear(){
  keys.clear();stick=drag=null
  input.attack=false;input.x=input.z=0
  const pad=document.querySelector('#joystick i')
  if(pad)pad.style.transform=''
}
function bind(game,hud){
  const keyMap={Digit1:1,Digit2:2,Digit3:3,Numpad1:1,Numpad2:2,Numpad3:3,Space:4,KeyR:5}
  const menus={KeyH:'help',KeyI:'bag',KeyJ:'book',Escape:'menu',KeyP:'menu'}
  window.addEventListener('keydown',e=>{
    if(e.altKey||e.ctrlKey||e.metaKey)return
    if(e.target.matches('input')&&e.code!=='Escape')return
    const c=e.code
    game.sound.unlock()
    if(menus[c]&&!e.repeat){
      e.preventDefault();hud.toggle(menus[c]);return
    }
    if(hud.paused)return
    if(![...Object.keys(keyMap),'KeyW','KeyZ','KeyA','KeyQ','KeyS','KeyD','KeyF','KeyE','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(c))return
    e.preventDefault()
    keys.add(c)
    if(!e.repeat){
      if(c in keyMap)game.action(keyMap[c],input)
      if(c==='KeyF')game.action(0,input)
      if(c==='KeyE'&&!hud.interact()&&!game.pickup())hud.notify('hint','Aucun butin à portée')
    }
  })
  window.addEventListener('keyup',e=>keys.delete(e.code))
  window.addEventListener('blur',clear)
  document.addEventListener('visibilitychange',()=>{
    if(document.hidden&&!hud.paused&&!game.result&&game.enemies.some(e=>e.aggro))hud.toggle('menu')
    clear()
  })
  window.addEventListener('pointerdown',()=>game.sound.unlock(),true)
  canvas.oncontextmenu=e=>e.preventDefault()
  canvas.onpointerdown=e=>{
    if(hud.paused)return
    canvas.setPointerCapture(e.pointerId)
    if(e.button===2||e.pointerType==='touch'){
      drag={id:e.pointerId,x:e.clientX,y:e.clientY}
    }else if(e.button===0){
      input.attack=true;game.action(0,input)
    }
  }
  canvas.onpointermove=e=>{
    if(!drag||drag.id!==e.pointerId)return
    input.yaw-=(e.clientX-drag.x)*.0053
    input.pitch=T.MathUtils.clamp(input.pitch+(e.clientY-drag.y)*.003,-.18,.68)
    drag.x=e.clientX;drag.y=e.clientY
  }
  canvas.onwheel=e=>{if(!hud.paused)zoom=T.MathUtils.clamp(zoom+e.deltaY*.003,3.5,8.8)}
  const pad=document.getElementById('joystick')
  pad.onpointerdown=e=>{
    if(stick)return
    const r=pad.getBoundingClientRect()
    stick={id:e.pointerId,cx:r.left+r.width/2,cy:r.top+r.height/2,r:r.width*.36}
    pad.setPointerCapture(e.pointerId)
    pad.onpointermove(e)
  }
  pad.onpointermove=e=>{
    if(!stick||e.pointerId!==stick.id)return
    const x=e.clientX-stick.cx,z=e.clientY-stick.cy,l=max(stick.r,hypot(x,z))
    stick.x=x/l;stick.z=z/l
    pad.firstChild.style.transform='translate('+stick.x*stick.r+'px,'+stick.z*stick.r+'px)'
  }
  function release(e) {
    if(e.pointerId===stick?.id){stick=null;pad.firstChild.style.transform='';return}
    if(e.pointerId===drag?.id)drag=null
    if(e.button!==2&&(!e.target.closest?.(".skill")||e.target.closest(".skill").id==="skill-0"))input.attack=false
  }
  window.addEventListener('pointerup',release)
  window.addEventListener('pointercancel',release)
}
function updateKeys(dt){
  const key=(...a)=>a.some(c=>keys.has(c))?1:0
  input.yaw+=dt*2.1*(key('ArrowLeft')-key('ArrowRight'))
  const x=key('KeyD')-key('KeyA','KeyQ')+(stick?.x??0)
  const z=key('KeyS','ArrowDown')-key('KeyW','KeyZ','ArrowUp')+(stick?.z??0)
  const norm=max(1,hypot(x,z)),c=cos(input.yaw),s=sin(input.yaw)
  input.x=(x*c+z*s)/norm;input.z=(z*c-x*s)/norm
}
let lift=0,lastRange=5.45
function cameraRig(cam,p,shake,dt,enemies){
  // Dégager les ennemis masqués par les épaules, puis retrouver le cadrage initial.
  const near=enemies.some(e=>e.hp>0&&e.pos.distanceToSquared(p)<25)
  lift+=((near?.17:0)-lift)*(1-Math.exp(-dt*4))
  const yaw=input.yaw,pitch=Math.min(.72,input.pitch+lift)
  const sx=sin(yaw),sz=cos(yaw)
  let range=zoom*cos(pitch)
  for(const b of pillars){
    const dx=b.x-p.x,dz=b.z-p.z
    const d=dx*sx+dz*sz,l=dx*sz-dz*sx
    if(d>0&&d<range+1&&Math.abs(l)<1.03)range=min(range,max(1.12,d-Math.sqrt(1.07-l*l)-.2))
  }
  if(sz<0)range=min(range,max(1.45,(-33-p.z)/sz))
  range=Math.min(range,lastRange+dt*8)
  lastRange=range
  const targetH=1.17
  const heightOffset=1.41+(zoom-5.45)*.3+zoom*sin(pitch)+Math.max(0,3.7-range)*.87
  const y=max(floorY(p.z+sz*range)+.89,p.y+targetH+heightOffset)
  cam.position.set(p.x+sx*range,y,p.z+sz*range)
  cam.position.y+=(Math.random()-.5)*shake
  cam.position.x+=(Math.random()-.5)*shake
  cam.rotation.set(-Math.atan2(y-p.y-targetH,range)+.113,yaw,0,'YXZ')
  cam.updateMatrixWorld()
}
function visuals(scene){
  const hero=createHero(),foes={},shades=[],drops=new Map(),shots=new Map()
  const shadow=new T.MeshBasicMaterial({map:haloTexture(),transparent:true,color:0x000000,opacity:.96,depthWrite:false})
  const disc=new T.PlaneGeometry(3.3,2.2)
  const orb=new T.SphereGeometry(.14,10,8)
  const ray=new T.CylinderGeometry(.015,.061,1.28,6)
  const gem=new T.OctahedronGeometry(.17)
  const materials=new Map()
  function material(color,opacity=1){
    if(!materials.has(color+opacity/2))materials.set(color+opacity/2,new T.MeshBasicMaterial({color,transparent:true,opacity,depthWrite:false,blending:T.AdditiveBlending}))
    return materials.get(color+opacity/2)
  }
  scene.add(hero.root)
  function humanoid(model,obj,dt,idx){
    const p=obj.pos
    model.root.position.copy(p);model.root.rotation.y=obj.yaw
    if(idx>0&&obj.dead===1)model.root.visible=false
    else model.update(dt,obj)
    if(!shades[idx]){
      shades[idx]=new T.Mesh(disc,shadow)
      scene.add(shades[idx])
    }
    const s=shades[idx]
    s.visible=obj.dead<1
    s.position.copy(p);s.position.y+=.027
    s.rotation.x=-Math.PI/2+(p.z< -9.5&&p.z> -15.5?.34:0)
    s.scale.setScalar(obj.kind==='lord'?1.48:1)
  }
  return function draw(game,dt) {
    humanoid(hero,game.player,dt,0)
    game.enemies.forEach((e,i)=>{
      if(!foes[i]){foes[i]=createFoe(e.kind);scene.add(foes[i].root)}
      humanoid(foes[i],e,dt,i+1)
    })
    for(const [map,items] of [[drops,game.loot],[shots,game.shots]]){
      for(const [e,mesh] of map)if(!items.includes(e)){scene.remove(mesh);map.delete(e)}
      for(const item of items){
        let mesh=map.get(item)
        if(!mesh){
          if(item.weapon){
            const color=colors[item.weapon.rarity]
            mesh=new T.Group()
            const beam=new T.Mesh(ray,material(color,.44))
            beam.position.y=.66
            const crystal=new T.Mesh(gem,material(color))
            crystal.scale.y=1.6;mesh.add(beam,crystal)
          }else mesh=new T.Mesh(orb,material(item.color))
          map.set(item,mesh);scene.add(mesh)
        }
        mesh.position.copy(item.pos)
        if(item.weapon){mesh.rotation.y=game.time*2;mesh.children[1].position.y=.4+sin(game.time*4)*.07}
      }
    }
  }
}
// Observer les intervalles réels du rendu, indépendamment du pas de simulation.
// Un pic isolé (compilation de shader, reprise) ne doit pas réduire la définition.
function adaptiveResolution(){
  let level=0, previous, count=0, slow=0, fast=0
  return {
    reset(){
      level=count=slow=fast=0
      previous=undefined
    },
    sample(active){
      const now=performance.now(),elapsed=now-previous
      previous=active?now:undefined
      if(!active||!Number.isFinite(elapsed)){
        count=slow=fast=0
        return false
      }
      if(elapsed>25)slow++
      // Baisser si 12 images sur 16 dépassent 25 ms, remonter plus prudemment.
      fast=elapsed<=19?fast+1:0
      if(++count<16)return false
      const before=level
      if(slow>=12)level=min(2,level+1)
      else if(fast>=64){level=max(0,level-1);fast=0}
      count=slow=0
      return before!==level
    },
    ratio(width,height,quality){
      const base=min([.68,1,1.5][quality],devicePixelRatio,
        Math.sqrt([580000,1430000,3600000][quality]/width/height))
      // Deux paliers de 10 %, sans dégrader les petits écrans déjà sous 320 px.
      const floor=min(base,320/min(width,height))
      return max(floor,base*(1-level*.1))
    }
  }
}
async function start(){
  const renderer=new T.WebGLRenderer({canvas,antialias:false,powerPreference:'high-performance'})
  renderer.shadowMap.type=T.PCFShadowMap
  const scene=new T.Scene(),cam=new T.PerspectiveCamera(52,1,.06,110)
  const pipeline=createPipeline(renderer)
  let ready
  const loaded=new Promise(resolve=>ready=resolve)
  const manager=new T.LoadingManager(ready)
  const catalogPromise=fetch(asset('/catalogue.json')).then(r=>r.json())
  const world=createWorld(scene,new T.TextureLoader(manager))
  const fx=createFx(scene),sound=createSound()
  sound.enable(settings.sound)
  const renderModels=visuals(scene),votives=createVotives(scene)
  const data=await catalogPromise
  let hud
  const game=createGame(data,fx,sound,(...a)=>hud?.notify(...a))
  const resolution=adaptiveResolution()
  let dirty=true,quality=settings.quality
  function resize(){
    const w=max(1,innerWidth),h=max(1,innerHeight)
    const scale=resolution.ratio(w,h,quality)
    if(canvas.width!==Math.floor(w*scale)||canvas.height!==Math.floor(h*scale)){
      renderer.setDrawingBufferSize(w,h,scale)
    }
    renderer.shadowMap.enabled=quality!==0
    pipeline.resize(quality)
    cam.aspect=w/h
    cam.fov=cam.aspect<1?Math.min(76,52+(1-cam.aspect)*43):52
    cam.updateProjectionMatrix()
    dirty=true
  }
  function applySettings(){
    try{localStorage.setItem(settingKey,JSON.stringify(settings))}catch{}
    if(quality===settings.quality)return
    quality=settings.quality
    resolution.reset()
    resize()
  }
  resize()
  await loaded
  hud=createHud(game,data,input,settings,applySettings,clear)
  bind(game,hud)
  let last=performance.now()
  window.addEventListener('resize',()=>{resolution.reset();resize()})
  function frame(now) {
    requestAnimationFrame(frame)
    const dt=min(.1,max(0,(now-last)*.001));last=now
    if(resolution.sample(!hud.paused&&!document.hidden&&!dirty))resize()
    if(hud.paused&&!dirty)return
    if(!game.time) {lift=0;lastRange=zoom}
    dirty=false
    if(!hud.paused){
      updateKeys(dt)
      for(let t=dt;t>0;t-=1/60){
        if(keys.has('KeyF'))game.action(0,input)
        game.step(min(1/60,t),input)
      }
    }
    cameraRig(cam,game.player.pos,game.shake,dt,game.enemies)
    renderModels(game,dt)
    votives(game,dt)
    world.update(dt,cam,game.player.pos,game.open,game.player)
    fx.update(dt)
    pipeline.render(scene,cam,quality)
    hud.draw(cam)
    if(document.getElementById('boot'))document.getElementById('boot').remove()
  }
  frame(last)
}
start().catch(e=>{
  console.error(e)
  document.getElementById('boot').textContent='Chargement impossible. Vérifiez que WebGL 2 est activé, puis rechargez la page.'
})
