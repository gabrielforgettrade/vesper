export const zones=[
  {name:'Pont des Cendres', lo:8.5, hi:26, w:4.8},
  {name:'Cour des Veilleurs', lo:-9.5, hi:8.5, w:12},
  {name:'Degrés de l’exil', lo:-15.5, hi:-9.5, w:4.8},
  {name:'Parvis de Vesper', lo:-34, hi:-15.5, w:11}
]
// L'annexe prolonge le sol horizontal de la cour à l'est. Les deux
// demi-largeurs se mesurent de part et d'autre du même axe z.
export const crypt={entry:zones[1].w,start:16,end:27,z:-.5,passage:2,half:6}
const cryptZone={...crypt,name:'Crypte des Veilleurs'}
export function floorY(z) { return Math.min(2.1,Math.max(0,(-9.5-z)*.35)) }
export function zoneAt(z,x=0) {
  if(x>=crypt.entry && x<=crypt.end && Math.abs(z-crypt.z)<=(x<crypt.start?crypt.passage:crypt.half))return cryptZone
  return zones.find(q=>z>=q.lo) ?? zones[3]
}
export const pillars = []
for (const sign of [-1,1]) {
  for(const [x,z] of [[4.12,18.7],[4.35,10.2],[8.3,4.6],[8.3,-5.4],[4.22,-10.6],[4.22,-15.2],[7.8,-21],[7.8,-30]]) pillars.push({x:x*sign,z,r:.78})
}
export const braziers=[]
for (const sign of [-1,1]){
  for(const [x,z,low=false] of [[3.78,20.37],[3.98,11.28,true],[7.6,4],[8,-4.32],[3.6,-9.8],[3.6,-16.2],[7.65,-22.14,true],[3.23,-31.6]]) {
    braziers.push({x:x*sign,z,low,r:.45})
  }
}
for (const sign of [-1,1]) {
  for(const x of [crypt.start+2.4,crypt.end-2.6]) pillars.push({x,z:crypt.z+sign*3.9,r:.78,crypt:true})
  braziers.push({x:crypt.entry-.8,z:crypt.z+sign*(crypt.passage+.85),low:false,r:.45,crypt:true})
  braziers.push({x:crypt.end-1.35,z:crypt.z+sign*2.55,low:true,r:.45,crypt:true})
}
export const obstacles=[...pillars,...braziers]
const cryptObstacles=obstacles.filter(p=>p.crypt)

const clamp=(x,lo,hi)=>Math.max(lo,Math.min(hi,x))
function walls(v,open,r) {
  v.z=clamp(v.z,open?-32.3:-10,24.7)
  const limit=Math.min(zoneAt(v.z-r).w,zoneAt(v.z+r).w)-r
  if(limit!==crypt.entry-r || v.x<=limit) {
    v.x=clamp(v.x,-limit,limit)
    return
  }
  // Au niveau d'un angle, retenir le point praticable le plus proche.
  // Ainsi, longer le couloir ne renvoie pas le joueur dans la cour.
  const {z,passage,half,start,end}=crypt
  const corridorZ=clamp(v.z,z-passage+r,z+passage-r)
  const roomZ=clamp(v.z,z-half+r,z+half-r)
  const roomX=clamp(v.x,start+r,end-r)
  const courtyardDistance=v.x-limit
  const roomDistance=Math.hypot(roomX-v.x,roomZ-v.z)
  if(v.x<=start+r && Math.abs(corridorZ-v.z)<=Math.min(courtyardDistance,roomDistance)) {
    v.z=corridorZ
  } else if(courtyardDistance<roomDistance) {
    v.x=limit
  } else {
    v.x=roomX
    v.z=roomZ
  }
}

function pushOut(v,p,r,open) {
  const dx=v.x-p.x,dz=v.z-p.z,d=Math.hypot(dx,dz),radius=p.r+r
  if(d>=radius-1e-9)return
  const x=p.x+(d?dx/d:1)*radius,z=p.z+(d?dz/d:0)*radius
  v.x=x
  v.z=z
  if(!p.crypt)return
  walls(v,open,r)
  // Le long d'un mur, glisser jusqu'à l'intersection du mur et du cercle.
  if(v.x!==x) v.z=p.z+(Math.sign(dz)||1)*Math.sqrt(Math.max(0,radius**2-(v.x-p.x)**2))
  else if(v.z!==z) v.x=p.x+(Math.sign(dx)||1)*Math.sqrt(Math.max(0,radius**2-(v.z-p.z)**2))

  // Entre un pilier et un brasier, rejoindre l'intersection la plus proche
  // des deux cercles de collision pour ne pas osciller de l'un à l'autre.
  for(const q of cryptObstacles) {
    if(q===p || Math.hypot(v.x-q.x,v.z-q.z)>=q.r+r-1e-9)continue
    const ax=q.x-p.x,az=q.z-p.z,length=Math.hypot(ax,az)
    const along=(length**2+radius**2-(q.r+r)**2)/(2*length)
    const side=Math.sign(ax*dz-az*dx)||1
    const across=side*Math.sqrt(Math.max(0,radius**2-along**2))
    v.x=p.x+(ax*along-az*across)/length
    v.z=p.z+(az*along+ax*across)/length
    break
  }
}

export function constrain(v,open=true,r=.4) {
  walls(v,open,r)
  for(const p of obstacles)pushOut(v,p,r,open)
  walls(v,open,r)
  v.y=floorY(v.z)
  return v
}
