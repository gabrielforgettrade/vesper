import * as T from 'three'
import {floorY} from './terrain.js'

const {abs, cos, exp, max, min, PI, sin} = Math
const {smoothstep} = T.MathUtils

// Dans le repère du buste, +Z pointe vers le dos et v descend du col à l'ourlet.
export function createCape(chest, texture) {
  const nx=54, ny=24
  const g = new T.PlaneGeometry(1,1,nx,ny)
  const mat = new T.MeshPhongMaterial({
    map:texture, side:T.DoubleSide, alphaTest:.48, vertexColors:true,
    emissive:0x260000, specular:0x241312, shininess:9
  })
  const cloth = new T.Mesh(g,mat)
  chest.add(cloth)
  cloth.castShadow = cloth.receiveShadow = true
  cloth.frustumCulled = false
  const p = g.attributes.position
  p.setUsage(T.DynamicDrawUsage)
  g.attributes.normal.setUsage(T.DynamicDrawUsage)

  // Même coupe à chaque création. Les déchirures déforment seulement le bas
  // du tissu, en laissant le disque solaire intact au milieu des plis.
  let seed=361
  const rnd=()=>(seed=seed*16807%2147483647)/2147483647
  const colors=[], columns=[]
  for (let i=0;i<=nx;i++) {
    const u=2*i/nx-1, r=abs(u)
    const pleat=cos(14*u)*.055+sin(23*u)*.025+sin(31*u)*.011
    const tear=rnd()*.046+(i%9===0 ? rnd()*.16 : 0)
    // Décomposer sin(onde + 5u) pour éviter un sinus par sommet et par image.
    columns.push({u,r,pleat,tear,ca:cos(5*u),sa:sin(5*u)})
  }
  for (let j=0;j<=ny;j++) {
    for (const {pleat} of columns) {
      const lum=(1.09+pleat*5.3)*(j<2 ? .58+j*.21 : 1)
      colors.push(lum,lum,lum)
    }
  }
  g.setAttribute('color',new T.Float32BufferAttribute(colors,3))

  let phase=0, wind=0, trail=0, twist=0
  return function updateCape(dt, {speed=0, roll=0, cut=0, dead=0}) {
    // L'ourlet répond après les épaules et retombe plus lentement au freinage.
    const draft=max(speed,sin(PI*roll))*(1-dead)
    wind+=(draft-wind)*(1-exp(-dt*17))
    trail+=(wind-trail)*(1-exp(-dt*(wind>trail ? 11 : 6)))
    twist+=(cut-twist)*(1-exp(-dt*10))
    phase+=dt*(2.7+wind*6)
    const tuck=smoothstep(roll,.07,.42)*(1-smoothstep(roll,.66,1))
    const fall=smoothstep(dead,0,1)
    const free=(1-tuck)*(1-fall)

    // Le buste tourne sur X. On projette les points de contact suivant la
    // verticale du monde, exprimée dans le repère local, même à l'envers.
    chest.updateWorldMatrix(true,false)
    const m=chest.matrixWorld.elements
    for (let j=0;j<=ny;j++) {
      const v=j/ny, v2=v*v, air=wind+(trail-wind)*v
      const wave=phase-v*(5.6+air*2.2)
      const flutter=sin(wave), cross=cos(wave)
      const lift=(.13+.1*v+air*(.34+.16*v)+.084*v*flutter)*free
      const down=cos(lift), back=sin(lift)
      const width=.254+.342*v+.022*sin(v*PI)-.155*tuck*v
      const drift=(-.37-.075*flutter+.24*twist)*free-.16*tuck
      const fold=tuck*.05*sin(14*v-4*roll)
      const collar=1-min(1,v*8)
      for (let i=0;i<=nx;i++) {
        const {u,r,pleat,tear,ca,sa}=columns[i]
        const curl=(flutter*ca+cross*sa)*free
        const length=v*(1.4-.18*r*r-.28*tuck)-tear*v2*v2
        const ripple=v2*(.042+.039*air)*curl
        let x=u*width+drift*v2+.025*v2*curl
        let y=.7-.025*r-length*down+ripple*back+v2*(.05-u*.078)*free
        let z=.313+.02*r*r-collar*(.058+.032*r*r)+length*back+ripple*down+
          (.22*(1-collar)+.67*v)*pleat+v*(fold-.047*tuck-.092*fall)
        // Un giron vers l'amont couvre le nez des marches sans discontinuité.
        const worldZ=m[14]+m[2]*x+m[6]*y+m[10]*z
        const ground=floorY(worldZ-.45)+.02
        const gap=ground-(m[13]+m[1]*x+m[5]*y+m[9]*z)
        if (gap>0 && j>0) {
          x+=m[1]*gap
          y+=m[5]*gap
          z+=m[9]*gap
        }
        p.setXYZ(j*(nx+1)+i,x,y,z)
      }
    }
    p.needsUpdate=true
    g.computeVertexNormals()
  }
}
