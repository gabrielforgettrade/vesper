import {altars,medallion} from './ritual.js'
import { zones, pillars, crypt } from './terrain.js'

const { PI, cos, sin, hypot, min, max } = Math
const tau = PI*2
const radius = 18
const scale = 160/radius
const parchmentScale = 12
let plan

function stroke(c,color,width) {
  c.strokeStyle=color
  c.lineWidth=width
  c.stroke()
}

function polygon(c,points,color) {
  c.beginPath()
  for (const [x,y] of points) c.lineTo(x,y)
  c.closePath()
  c.fillStyle=color
  c.fill()
}

function disk(c,x,y,r,color) {
  c.beginPath()
  c.arc(x,y,r,0,tau)
  c.fillStyle=color
  c.fill()
}

// La carte fixe est gravée une fois. Les limites suivent celles des collisions.
function parchment() {
  const sheet=document.createElement('canvas')
  const {entry,start,end,z:center,passage,half}=crypt
  const width=2*(end+radius)
  sheet.width=width*parchmentScale
  sheet.height=104*parchmentScale
  const c=sheet.getContext('2d')
  let seed=341
  const rand=()=>(seed=seed*16807%2147483647)/2147483647
  c.translate(sheet.width/2,sheet.height/2)
  c.scale(parchmentScale,parchmentScale)
  c.fillStyle='#191b1bf1'
  c.fillRect(-width/2,-52,width,104)

  // Terrain extérieur et hachures des pentes.
  for (const side of [-1,1]) {
    for (let i=0;11+i*.91<width/2+2;i++) {
      c.beginPath()
      for (let z=-50;z<=50;z+=.5) {
        const w=11+i*.91+cos(.43*z+i*.12)*1.46+sin(.78*z-i*.17)*.73
        c.lineTo((w+rand()*.54)*side,z)
      }
      stroke(c,'#9a90742e',.10)
    }
    for (const {lo,hi,w} of zones) {
      for (let z=lo;z<hi;z+=.43) {
        c.beginPath()
        c.moveTo(w*side,z)
        const length=.5+rand()*2.3
        c.lineTo((w+length)*side,z+.46*length)
        stroke(c,'#b5a17b4a',.13)
      }
    }
  }
  // Un tracé continu laisse les deux extrémités du passage ouvertes.
  const east=[],west=[]
  for (const {w,hi,lo} of zones) {
    west.push([-w,hi],[-w,lo])
    east.push([w,hi])
    if (lo<=center && center<hi) {
      east.push(
        [entry,center+passage],[start,center+passage],
        [start,center+half],[end,center+half],
        [end,center-half],[start,center-half],
        [start,center-passage],[entry,center-passage]
      )
    }
    east.push([w,lo])
  }
  const perimeter=[...east,...west.reverse()]
  polygon(c,perimeter,'#514c3ff0')
  c.save()
  c.clip()
  // Refends des cours pavées et tracé central du pont.
  c.fillStyle='#91846937'
  c.fillRect(-3,-34,6,60)
  c.fillStyle='#344952b0'
  c.fillRect(start,center-half,end-start,2*half)
  c.fillStyle='#c1a67345'
  c.fillRect(entry,center-passage,start-entry,2*passage)
  for (let z=-34;z<26;z+=1.55) {
    c.beginPath()
    for (let x=-12;x<=end+1.3;x+=1.3) c.lineTo(x,z+.13*rand())
    for (let x=-12+2*rand();x<end;x+=2+rand()) {
      c.moveTo(x,z)
      c.lineTo(x+rand()*.37,z+1.55)
    }
    stroke(c,'#1c1a1682',.09)
  }
  for (const side of [-1,1]) {
    const z=center+side*(passage-.82)
    c.beginPath(); c.moveTo(entry,z); c.lineTo(start,z)
    stroke(c,'#e8d4aca0',.2)
  }
  for (const x of [-3,3]) {
    c.beginPath(); c.moveTo(x,26); c.lineTo(x,-34)
    stroke(c,'#e8d4ac69',.16)
  }
  const stairs=zones[2]
  for (let i=0;i<=14;i++) {
    const z=stairs.lo+i*(stairs.hi-stairs.lo)/14
    c.beginPath(); c.moveTo(-stairs.w,z); c.lineTo(stairs.w,z)
    stroke(c,'#ece1bd7f',.135)
  }
  // Médaillon du dallage, en retrait des marqueurs de combat.
  c.translate((start+end)/2,center)
  disk(c,0,0,2.12,'#283536')
  stroke(c,'#b49b70',.22)
  polygon(c,[[0,-1.8],[.42,-.42],[1.8,0],[.42,.42],[0,1.8],[-.42,.42],[-1.8,0],[-.42,-.42]],'#b49b70')
  c.restore()
  polygon(c,perimeter,'transparent')
  stroke(c,'#110e0ddd',1.31)
  stroke(c,'#af9f83',.86)
  stroke(c,'#3a3732',.49)
  c.setLineDash([.95,1.05])
  stroke(c,'#e8d6af',.68)
  c.setLineDash([])
  for (const {x,z,r} of pillars) {
    c.fillStyle='#292826'
    c.fillRect(x-r,z-r,r*2,r*2)
    c.strokeStyle='#efe3c4'
    c.lineWidth=.22
    c.strokeRect(x-r,z-r,r*2,r*2)
    disk(c,x,z,r*.46,'#baab91')
  }
  for (let i=0;i<375*width;i++) {
    c.fillStyle=i%3 ? '#e4c89814':'#100b0a52'
    c.fillRect(width*(rand()-.5),104*rand()-52,.1+.35*rand(),.08+.16*rand())
  }
  return sheet
}

function compass(c,yaw) {
  const shade=c.createRadialGradient(0,0,91,0,0,160)
  shade.addColorStop(0,'#0e101000')
  shade.addColorStop(.67,'#07080680')
  shade.addColorStop(1,'#060708de')
  disk(c,0,0,160,shade)
  disk(c,0,0,143,'transparent')
  stroke(c,'#c6af7959',1)
  c.save()
  c.rotate(yaw)
  for (let i=0;i<48;i++) {
    if (i%12===0) {
      if (i!==0) polygon(c,[[-5,-149],[0,-133],[5,-149],[0,-146]],'#c6b28d')
    } else {
      c.fillStyle=i%6===0?'#e9d09e':'#c2b59488'
      c.fillRect(-1,-154,2,i%6===0?17:7)
    }
    c.rotate(tau/48)
  }
  c.restore()
  const x=sin(yaw)*138,y=-cos(yaw)*138
  c.font='bold 27px Georgia, serif'
  c.textAlign='center'
  c.textBaseline='middle'
  c.strokeStyle='#15100a'
  c.lineWidth=5
  c.strokeText('N',x,y+2)
  c.fillStyle='#ffdf95'
  c.fillText('N',x,y+2)
}

function diamond(c,x,y,r,fill,outline) {
  polygon(c,[[x,y-r],[x+r,y],[x,y+r],[x-r,y]],fill)
  stroke(c,outline,2.5)
}

export function drawMap(canvas,player,enemies,loot,yaw,open,ritual) {
  plan ??= parchment()
  const c=canvas.getContext('2d')
  c.save()
  c.clearRect(0,0,canvas.width,canvas.height)
  c.scale(canvas.width/320,canvas.height/320)
  c.translate(160,160)
  c.beginPath()
  c.arc(0,0,160,0,tau)
  c.clip()
  c.save()
  c.rotate(yaw)
  c.scale(scale/parchmentScale,scale/parchmentScale)
  c.drawImage(plan,-plan.width/2-player.pos.x*parchmentScale,-plan.height/2-player.pos.z*parchmentScale)
  c.restore()
  compass(c,yaw)

  const dirX=cos(yaw), dirZ=sin(yaw)
  function project({x,z},clearance=0) {
    const a=(x-player.pos.x)*scale, b=(z-player.pos.z)*scale
    const d=hypot(a,b)
    // Les marqueurs très proches restent lisibles à côté de la flèche du joueur.
    const f=d>0 ? max(clearance/d,1) : 1
    return d ? [(dirX*a-dirZ*b)*f,(dirZ*a+dirX*b)*f,d] : [0,-clearance,0]
  }
  for (const item of loot) {
    const [x,y,d]=project(item.pos,24)
    if (d>127) continue
    diamond(c,x,y,7,'#ffcd47','#211409')
    disk(c,x,y,2.3,'#fff5ab')
  }
  if(ritual&&!ritual.blessing&&player.pos.z<8.5&&player.pos.z>-10){
    const inside=player.pos.x>12
    const markers=inside?(ritual.lit===7?[medallion]:altars.filter((_,i)=>!(ritual.lit&(1<<i)))):[{x:12,z:-.5}]
    for(const point of markers){
      const [x,y,d]=project(point,26), f=min(1,120/max(d,1))
      diamond(c,x*f,y*f,10,'#123338','#89ffea')
      disk(c,x*f,y*f,3,'#defff4')
    }
  }
  let goal=open ? null : {x:0,z:-11}
  for (const foe of enemies) {
    if (foe.hp<=0) continue
    const [x,y,d]=project(foe.pos,24)
    if (foe.kind==='lord') {
      if (open) goal=foe.pos
      if (!open && d<128) diamond(c,x,y,11,'#d02018','#ff9c76')
    } else if (d<129) {
      disk(c,x,y,8,'#290a02')
      disk(c,x,y,5.3,'#f33226')
      stroke(c,'#ff9980',1.5)
    }
  }
  if (goal) {
    const [a,b,d]=project(goal,36)
    // L'objectif reste visible sur le cercle intérieur s'il est hors champ.
    const f=min(1,110/max(d,1)), x=a*f, y=b*f
    diamond(c,x,y,17,'#25190c','#211300')
    diamond(c,x,y,14,'transparent','#ffcd58')
    if (open) diamond(c,x,y,10,'#d02018','#ff9c76')
    else diamond(c,x,y,5,'#fff2a9','#ffe291')
  }
  polygon(c,[[0,-20],[14,14],[0,8],[-14,14]],'#ffe29c')
  c.lineJoin='round'
  stroke(c,'#201608',3)
  polygon(c,[[0,-15],[0,6],[-10,10]],'#fffcea')
  c.restore()
}
