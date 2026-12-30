import {Vector3} from 'three'
import {constrain, crypt, floorY, obstacles} from './terrain.js'

const spawns = [
  ['guard', -1.6, 11], ['guard', 1.6, 8.8],
  ['guard', -2.9, 1.3], ['mage', 4.8, 1.1],
  ['guard', 3.1, -3.4], ['mage', -4.1, -5.8],
  ['lord', 0, -24],
]

const impact = .65
const shockRadius = 4.25
const {sin,cos,min,max,hypot,atan2} = Math
// Délais en secondes. La préparation va jusqu’au contact ou au départ du
// projectile. La récupération commence à la fin du geste.
const attacks = {
  guard: { windup:.75, recovery:.78, reach:2.17 },
  mage:  { windup:.91, recovery:1.42, reach:8.7 },
  lord:  { windup:.81, recovery:.46, reach:3.08 },
  shock: { windup:1.12, recovery:.53, reach:shockRadius },
}

export function createEnemies(rules) {
  return spawns.map(([kind,x,z], index) => {
    const monster = rules.monsters[kind]
    return {
      kind, ...monster, maxHp:monster.hp,
      pos:new Vector3(x,floorY(z),z), yaw:Math.PI,
      speed:0, attack:0, hit:0, dead:0, slow:0, aggro:false,
      cooldown:0, action:null, strikes:0, side:index%2===0 ? -1 : 1,
    }
  })
}

// Le segment de visée doit traverser les deux ouvertures. Pour la marche,
// réserver en plus la largeur du personnage le long des murs du passage.
function clearPath(a,b,r=0) {
  const {entry,start,z,passage}=crypt
  if((a.x<=entry-r && b.x<=entry) || (a.x>=start+r && b.x>=start) || a.x===b.x)return true
  const left=a.x<b.x?a:b, right=left===a?b:a
  const slope=(right.z-left.z)/(right.x-left.x)
  const entrance=left.z+slope*max(0,entry-r-left.x)
  const exit=right.z-slope*max(0,right.x-start-r)
  return max(Math.abs(entrance-z),Math.abs(exit-z))<=passage-r
}

function walk(e, dt, player, distance) {
  const mage = e.kind==='mage', boss = e.kind==='lord'
  const radius=boss ? .73 : .39
  const p=e.pos
  const detour=!clearPath(p,player,radius)
  if(detour) {
    const {entry,start,z}=crypt
    // S'aligner à l'abri des brasiers avant de viser le débouché opposé.
    const courtX=entry-2.25, roomX=start+1.8
    const east=player.x>=start || (player.x>entry && player.x>p.x)
    const align=Math.abs(p.z-z)>.8
    const x=east ? (p.x<entry && align ? courtX : roomX)
                 : (p.x>start && align ? roomX : courtX)
    player={x,z}
    distance=hypot(x-p.x,z-p.z)
  }
  const near = detour ? 0 : mage ? 5.8 : boss ? 2 : 1.32
  const retreat = mage && !detour && distance<2.82
  if (distance<=near && !retreat) return

  // Rejoindre l'axe du pont ou des marches avant de changer de cour.
  let dx=player.x-p.x, dz=player.z-p.z
  if (p.z<8.5 && player.z>=8.5) dx=-p.x
  if (p.z>8.5 && player.z<8.5) dx=-p.x
  if (p.z<-15.5 && player.z>=-15.5) dx=-p.x
  if (p.z>-9.5 && player.z<=-9.5) dx=-p.x
  // Un joueur au ras de la sortie peut contourner un angle avec un rayon
  // plus petit que celui du seigneur. Celui-ci doit d'abord sortir en entier.
  if (boss && player.z>=-9.5) {
    if(p.z< -8.76) dx=-p.x
    dz=max(player.z,-8.63)-p.z
  } else if (boss && player.z<=-15.5) {
    if(p.z> -16.24) dx=-p.x
    dz=min(player.z,-16.37)-p.z
  }
  const d=hypot(dx,dz) || 1
  const direction=retreat ? -1 : 1
  dx=direction*dx/d
  dz=direction*dz/d
  for (const pillar of obstacles) {
    const x=pillar.x-p.x,z=pillar.z-p.z
    const ahead=x*dx+z*dz
    if(ahead<=0 || ahead>2.1) continue
    const side=x*dz-z*dx
    if(Math.abs(side)>pillar.r+radius) continue
    // Décalage tangent en amont du pilier pour éviter de rester face à la pierre.
    // Les deux brasiers du seuil sont adossés au mur. Les contourner
    // par l'ouest lorsque l'on longe la façade, jamais côté maçonnerie.
    const jamb=pillar.crypt && pillar.x<crypt.entry && Math.abs(dz)>.35
    const steer=(jamb ? -Math.sign(dz) : side===0 ? e.side : -Math.sign(side))*1.25
    const lateral=dz
    dz-=dx*steer
    dx+=lateral*steer
    break
  }
  if(detour)e.yaw=atan2(-dx,-dz)
  const pace = mage ? (retreat ? 1.25 : 1.87) : boss ? (distance>5 ? 4.62 : 3.27) : 2.41
  const speed=pace*(e.slow>0 ? .39 : 1)
  const step=min(dt*speed,retreat ? 2.82-distance : distance-near)/(hypot(dx,dz)||1)
  p.x+=step*dx
  p.z+=step*dz
  e.speed=min(1,speed/(boss ? 3.7 : 2.41))
}

// Les monstres qui ont amorcé un coup restent sur place. Une esquive peut
// sortir le joueur du cône de la lame ou du cercle rouge pendant l'armé.
function resolve(e, game, d, dx, dz) {
  const {fx,sound}=game
  if(e.action==='mage') {
    game.shootMage(e)
    return
  }
  const reach=attacks[e.action].reach
  if (e.action==='shock') {
    fx.emit('fire',e.pos,{radius:reach})
    sound.play('fire')
    if(d<=reach) game.hurt(Math.round(e.damage*1.42))
    return
  }
  sound.play('swing')
  if(e.kind==='lord') fx.emit('slash',e.pos,{yaw:e.yaw,radius:reach,combo:1})
  const facing=-(dx*sin(e.yaw)+dz*cos(e.yaw))
  if(d<=reach && facing>=.25*d) game.hurt(e.damage)
}

function separate(e, {enemies, open}) {
  const p=e.pos
  for (const other of enemies) {
    if (other===e || other.hp<=0) continue
    const dx=p.x-other.pos.x,dz=p.z-other.pos.z
    const d=hypot(dx,dz)
    const space=(e.kind==='lord'||other.kind==='lord') ? 1.36 : .96
    if(d>=space) continue
    const push=(space-d)*(other.action || !other.aggro ? 1 : .55)
    p.x+=push*(d>0 ? dx/d : e.side)
    p.z+=push*(d>0 ? dz/d : 0)
  }
  if (!open) p.z=max(-9.9,p.z)
  constrain(p,true,e.kind==='lord' ? .73 : .39)
}

export function updateEnemies(dt,game) {
  const {player,enemies,fx,sound}=game
  for(const e of enemies) {
    e.hit=max(0,e.hit-dt*4.7)
    e.slow=max(0,e.slow-dt)
    e.speed=0
    if(e.hp<=0) {
      e.dead=min(1,e.dead+dt/.8)
      e.action=null
      e.attack=0
      e.aggro=false
      continue
    }
    const boss=e.kind==='lord'
    if(player.hp<=0 || (boss && !game.open)) continue
    const dx=player.pos.x-e.pos.x,dz=player.pos.z-e.pos.z
    const d=hypot(dx,dz)
    if(!e.aggro && d>8) continue
    e.aggro=true
    e.cooldown=max(0,e.cooldown-dt)
    if(!e.action) {
      if (d>.001) e.yaw=atan2(-dx,-dz)
      const shock=boss && e.strikes%2===0
      const range=shock ? 3.66 : boss ? 2.58 : e.kind==='mage' ? 7.65 : 1.71
      if(e.cooldown===0 && d<=range && clearPath(e.pos,player.pos)) {
        e.action=shock ? 'shock' : e.kind
        e.strikes++
        if(shock) {
          fx.emit('warning',e.pos,{radius:shockRadius,duration:attacks.shock.windup})
          sound.play('boss')
        } else if(e.kind==='mage') sound.play('cast')
      } else {
        walk(e,dt,player.pos,d)
        separate(e,game)
        continue
      }
    }
    const move=attacks[e.action]
    const prev=e.attack
    e.attack=min(1,prev+dt*impact/move.windup)
    if(prev<impact && e.attack>=impact && clearPath(e.pos,player.pos)) resolve(e,game,d,dx,dz)
    if(e.attack===1) {
      e.cooldown=move.recovery
      e.action=null
      e.attack=0
    }
  }
}
