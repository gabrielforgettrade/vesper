import {Vector3} from 'three'
import {lightVotive,litCount} from './ritual.js'
import {createRules} from './rules.js'
import {createEnemies,updateEnemies} from './ai.js'
import {constrain,floorY} from './terrain.js'

const {sin,cos,hypot,max,min,atan2,round}=Math
const up=(v,n)=>v.clone().add(new Vector3(0,n,0))
const front=yaw=>new Vector3(-sin(yaw),0,-cos(yaw))
const dist=(a,b)=>hypot(a.x-b.x,a.z-b.z)
const toward=(a,b)=>atan2(a.x-b.x,a.z-b.z)
const mixYaw=(a,b,t)=>a+atan2(sin(b-a),cos(b-a))*t
const colors=[0xe0d7c0,0x75ceff,0xf5bf55,0xff884d]
export {colors}

export function createGame(data,fx,sound,notify=()=>{}) {
  const rules=createRules(data,()=>g.ritual.blessing)
  const g={rules,fx,sound,player:null,step,action,reset,scaleEnemies,equip,hurt,shootMage,pickup}
  let p, swing, recover, targetYaw, rollDir, endTime
  function reset(nextCycle=false) {
    const inherit=nextCycle && g.result==='victory'
    const last=p
    const round=inherit?g.round+1:1
    p={
      pos:new Vector3(0,0,22.2),yaw:0,level:inherit?last.level:1,xp:inherit?last.xp:0,
      bag:inherit?[last.bag[last.equipped]]:[rules.rollWeapon()],equipped:0,potions:3,
      speed:0,hit:0,attack:0,combo:0,roll:0,cast:0,dead:0,immune:0,
      cds:[0,0,0,0,0,0],duration:[.48,...rules.spells.map(s=>s.cooldown),1.16,2],
    }
    Object.assign(g,{round,player:p,enemies:createEnemies(rules),loot:[],shots:[],ritual:{lit:0,blessing:null},kills:0,open:false,
      result:null,finished:false,shake:0,time:0,damageDealt:0})
    equip(0,true)
    p.hp=p.stats.maxHp;p.mp=p.stats.maxMp
    scaleEnemies(round)
    targetYaw=0;swing=null;recover=0;endTime=0
    fx.clear()
  }
  function scaleEnemies(round){
    if(round>1)for(const e of g.enemies){
      e.hp=e.maxHp=Math.round(e.maxHp*(1+.45*(round-1)))
      e.damage=Math.round(e.damage*(1+.32*(round-1)))
    }
  }
  function equip(index,silent=false) {
    if(!p.bag[index])return
    p.equipped=index;p.weapon=p.bag[index].kind
    p.stats=rules.stats(p.level,p.bag[index])
    p.duration[0]=p.stats.cooldown
    if(!silent){sound.play('equip');notify('equipped')}
  }
  function pickup(range=2.9) {
    // La récompense du seigneur doit rester le dernier objet du sac.
    if(g.result)return false
    let best=null
    for(const l of g.loot){
      const d=dist(l.pos,p.pos)
      if(d<range){range=d;best=l}
    }
    if(!best)return false
    p.bag.push(best.weapon);g.loot.splice(g.loot.indexOf(best),1)
    sound.play('loot')
    notify('item',best.weapon)
    return true
  }
  function hurt(damage) {
    if(p.immune>0||g.result)return
    p.hp=max(0,p.hp-damage);p.hit=1;p.immune=.32
    g.shake=.105
    fx.emit('impact',up(p.pos,1),{color:0xff4020})
    sound.play('hurt');notify('hurt',damage)
    if(!p.hp){
      g.result='defeat';p.speed=p.cast=p.roll=p.attack=0
      sound.play('defeat')
    }
  }
  function hit(e,damage,kind,color) {
    if(e.hp<=0||g.result||(!g.open&&e.kind==='lord'))return
    const crit=Math.random()<p.stats.crit
    const amount=round(damage*(crit?1.75:1))
    e.aggro=true;e.hit=1;g.damageDealt+=min(e.hp,amount);e.hp=max(0,e.hp-amount)
    if(kind==='ice')e.slow=3.5
    if(kind==='slash'){
      p.hp=min(p.stats.maxHp,p.hp+p.stats.leech)
      p.mp=min(p.stats.maxMp,p.mp+4);sound.play('hit')
    }
    g.shake=max(g.shake,crit?.051:.028)
    const center=up(e.pos,e.kind==='lord'?1.85:1.1)
    fx.emit('impact',center,{color:color??(crit?0xffef8b:0xff965f)})
    notify('damage',{pos:center,amount,crit})
    if(e.hp)return
    g.kills++
    fx.emit('death',e.pos);sound.play('kill')
    p.xp+=e.xp
    while(p.xp>=p.stats.need){
      p.xp-=p.stats.need;p.level++
      equip(p.equipped,true)
      p.hp=p.stats.maxHp;p.mp=p.stats.maxMp
      fx.emit('level',p.pos);sound.play('level');notify('level',p.level)
    }
    const boss=e.kind==='lord'
    const rarity=boss?3:g.kills>=4||Math.random()>.75?2:1
    const index=g.kills===1?1:g.kills===2?2:Math.floor(Math.random()*6)
    const weapon=rules.rollWeapon(p.level,rarity,index)
    if(boss){
      p.bag.push(weapon);g.result='victory';sound.play('victory')
    }else{
      g.loot.push({pos:e.pos.clone(),weapon})
      if(g.kills===6){
        g.open=true;p.potions++
        notify('open');sound.play('boss')
      }
    }
  }
  function available(e) {return e.hp>0 && (g.open||e.kind!=='lord')}
  function slash() {
    const finisher=p.combo===2
    const radius=finisher?3.19:2.85
    const {effect}=p.bag[p.equipped]
    let connected=false
    fx.emit('slash',p.pos,{yaw:p.yaw,combo:p.combo,radius})
    for(const e of g.enemies){
      if(g.result)break
      if(!available(e)||dist(e.pos,p.pos)>radius+(e.kind==='lord'?.56:0))continue
      if(cos(toward(p.pos,e.pos)-p.yaw)<=-.19)continue
      connected=true
      const damage=p.stats.damage*(finisher?1.62:1)
      if(effect?.id==='execute' && e.hp<=e.maxHp*effect.threshold){
        hit(e,damage*(1+effect.bonus),'slash',0xff4932)
      }else if(effect?.id==='slow'){
        e.slow=max(e.slow,effect.duration)
        hit(e,damage,'slash',0x79daff)
      }else{
        hit(e,damage,'slash')
      }
    }
    // Un même geste peut toucher plusieurs cibles et ne rend le bonus qu’une fois.
    if(connected && finisher && effect?.id==='mana'){
      p.mp=min(p.stats.maxMp,p.mp+effect.mana)
      fx.emit('impact',up(p.pos,1),{color:0x729aff})
    }
  }
  function nearest(radius,view,limit=-1) {
    let best=null,score=Infinity
    for(const e of g.enemies){
      if(!available(e))continue
      const d=dist(e.pos,p.pos),dot=cos(toward(p.pos,e.pos)-view)
      if(d>radius||dot<limit)continue
      const s=d*(1.4-.38*dot)
      if(s<score){score=s;best=e}
    }
    return best
  }
  function area(pos,radius,damage,kind){
    fx.emit(kind,pos,{radius})
    for(const e of g.enemies)if(available(e)&&dist(e.pos,pos)<=radius+.36)hit(e,damage,kind)
  }
  function shootMage(e) {
    const pos=up(e.pos,1.52)
    const velocity=up(p.pos,1).sub(pos).normalize().multiplyScalar(7.3)
    g.shots.push({pos,velocity,enemy:true,color:0x51ecff,life:2.2,damage:e.damage})
  }
  function projectiles(dt) {
    for(let i=g.shots.length-1;i>=0;i--){
      const a=g.shots[i]
      a.pos.addScaledVector(a.velocity,dt);a.life-=dt
      fx.emit('orb',a.pos,{color:a.color,scale:a.enemy?1:1.4})
      if(a.enemy) {
        if(dist(p.pos,a.pos)<.71&&Math.abs(a.pos.y-p.pos.y-1)<1.2) {
          hurt(a.damage);a.life=0
        }
      }else {
        if(g.enemies.some(e=>available(e)&&dist(e.pos,a.pos)<.89))a.life=0
        if(a.life<=0) {
          a.pos.y=floorY(a.pos.z)
          area(a.pos,a.radius,a.damage,'fire');sound.play('fire')
        }
      }
      if(a.life<=0)g.shots.splice(i,1)
    }
  }
  function action(n,input) {
    if(g.result||p.cds[n]>0)return
    if(n===5){
      if(p.hp>=p.stats.maxHp)return notify('hint','Votre vie est au maximum')
      if(!p.potions)return notify('hint','Aucune potion en réserve')
      p.potions--;p.hp=min(p.stats.maxHp,p.hp+70)
      fx.emit('potion',p.pos);sound.play('potion')
    }else if(p.roll>0)return
    else if(n===4) {
      swing=null;p.attack=p.cast=0
      const {x,z}=input
      targetYaw=p.yaw=hypot(x,z)>.1?atan2(-x,-z):input.yaw
      rollDir=front(targetYaw)
      p.roll=.001;p.immune=.43
      sound.play('dodge')
    }else if(n===0) {
      if(p.cast>0||swing)return
      const e=nearest(3.65,input.yaw)
      targetYaw=e?toward(p.pos,e.pos):p.speed>.1?p.yaw:input.yaw
      p.yaw=targetYaw
      p.combo=recover>0?(p.combo+1)%3:0
      swing={duration:p.stats.cooldown,done:false}
      p.attack=.001;recover=1.08
      sound.play('swing')
    }else{
      const spell=rules.spells[n-1]
      if(!spell||p.cast>0)return
      if(p.mp<spell.cost)return notify('hint','Mana insuffisant')
      const e=nearest(19,input.yaw,.16)??nearest(6,input.yaw)
      const dest=e?e.pos.clone():p.pos.clone().addScaledVector(front(input.yaw),7)
      dest.y=floorY(dest.z)
      p.mp-=spell.cost;p.cast=.001;p.attack=0;swing=null
      targetYaw=p.yaw=toward(p.pos,dest)
      const damage=spell.damage+(p.level-1)*5
      if(n===1){
        const pos=up(p.pos,1.24)
        const velocity=up(dest,1).sub(pos).normalize().multiplyScalar(21)
        g.shots.push({pos,velocity,life:e?.95:.48,damage,color:0xff7826,radius:spell.radius})
        sound.play('fire')
      }else if(n===2){
        area(p.pos,spell.radius,damage,'ice');sound.play('ice')
      }else{
        area(dest,spell.radius,damage,'thunder');sound.play('thunder');g.shake=.082
      }
    }
    p.cds[n]=p.duration[n]
  }
  function step(dt,input) {
    g.time+=dt;g.shake=max(0,g.shake-dt*.45)
    p.hit=max(0,p.hit-dt*4);p.immune=max(0,p.immune-dt)
    if(g.result) {
      endTime+=dt
      if(!p.hp)p.dead=min(1,endTime*1.4)
      for(const e of g.enemies)if(!e.hp)e.dead=min(1,e.dead+dt/.8)
      if(endTime>1.18)g.finished=true
      return
    }
    p.cds.forEach((v,i)=>p.cds[i]=max(0,v-dt))
    recover-=dt;p.mp=min(p.stats.maxMp,p.mp+dt*5.4)
    const {x,z}=input
    const m=min(1,hypot(x,z))
    p.speed=m
    if(input.attack)action(0,input)
    if(p.roll>0){
      p.roll+=dt/.46
      p.pos.addScaledVector(rollDir,dt*9.65)
      if(p.roll>=1)p.roll=0
    }else{
      if(p.cast>0){p.cast+=dt/.4;if(p.cast>=1)p.cast=0}
      if(swing){
        p.attack+=dt/swing.duration
        if(!swing.done&&p.attack>=.38) {
          swing.done=true
          slash()
        }
        if(p.attack>=1){swing=null;p.attack=0}
      }
      const pace=(swing||p.cast?2.64:5.52)*dt
      if(!swing&&!p.cast&&m>.03)targetYaw=atan2(-x,-z)
      p.yaw=mixYaw(p.yaw,targetYaw,1-Math.exp(-dt*19))
      p.pos.x+=x*pace;p.pos.z+=z*pace
      for(const e of g.enemies){
        if(!available(e))continue
        const d=dist(e.pos,p.pos),r=e.kind==='lord'?1.27:.89
        if(d<r&&d>.001){
          p.pos.x+=(p.pos.x-e.pos.x)*(r-d)/d
          p.pos.z+=(p.pos.z-e.pos.z)*(r-d)/d
        }
      }
    }
    constrain(p.pos,g.open,.48)
    if(p.pos.z<=-9.99&&!g.open&&z<0)notify('gate')
    if(lightVotive(g))notify('votive',litCount(g.ritual.lit))
    pickup(1.38)
    projectiles(dt)
    updateEnemies(dt,g)
  }
  reset()
  return g
}
