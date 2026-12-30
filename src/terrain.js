export const zones=[
  {name:'Pont des Cendres', lo:8.5, hi:26, w:4.8},
  {name:'Cour des Veilleurs', lo:-9.5, hi:8.5, w:12},
  {name:'Degrés de l’exil', lo:-15.5, hi:-9.5, w:4.8},
  {name:'Parvis de Vesper', lo:-34, hi:-15.5, w:11}
]
export function floorY(z) { return Math.min(2.1,Math.max(0,(-9.5-z)*.35)) }
export function zoneAt(z) { return zones.find(q=>z>=q.lo) ?? zones[3] }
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
export const obstacles=[...pillars,...braziers]
export function constrain(v,open=true,r=.4) {
  v.z=Math.max(open?-32.3:-10,Math.min(24.7,v.z))
  const limit=Math.min(zoneAt(v.z-r).w,zoneAt(v.z+r).w)-r
  v.x=Math.max(-limit,Math.min(limit,v.x))
  for(const p of obstacles){
    const dx=v.x-p.x,dz=v.z-p.z,d=Math.hypot(dx,dz)
    if (d>=p.r+r) continue
    v.x=p.x+(d?dx/d:1)*(p.r+r)
    v.z=p.z+(d?dz/d:0)*(p.r+r)
  }
  v.z=Math.max(open?-32.3:-10,Math.min(24.7,v.z))
  const width=Math.min(zoneAt(v.z-r).w,zoneAt(v.z+r).w)-r
  v.x=Math.max(-width,Math.min(width,v.x))
  v.y=floorY(v.z)
  return v
}
