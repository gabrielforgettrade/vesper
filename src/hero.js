// Chevalier du soleil brisé. Les dimensions sont exprimées en mètres.
// Les pièces rigides sont regroupées par articulation à la fin de la construction.
import * as T from 'three'
import { createCape } from './cape.js'
import { floorY } from './terrain.js'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

const { PI, sin, cos, abs, max, min, pow } = Math
const TAU = PI * 2
function randomStream(seed) {
  return () => (seed = seed * 16807 % 2147483647) / 2147483647
}

function fabric() {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 768
  const c = canvas.getContext('2d'), rnd = randomStream(104)
  const red = c.createLinearGradient(0, 0, 0, 768)
  ;['#670718','#c71a22','#aa0d18','#860a12','#56070e','#280810'].forEach((s,i) => red.addColorStop(i/5, s))
  c.fillStyle = red
  c.fillRect(0,0,768,768)
  // Bordure, fil d'or et disque solaire traversé par une épée.
  c.save()
  c.strokeStyle = '#b3793c'
  for (const x of [18,28,740,750]) {
    c.lineWidth = x%10 === 8 ? 4 : 2
    c.beginPath(); c.moveTo(x,0); c.lineTo(x,723); c.stroke()
  }
  for (const x of [23,745]) {
    c.fillStyle='#d4a564'
    for(let y=49;y<658;y+=42){
      c.beginPath()
      c.moveTo(x-6,y); c.lineTo(x,y-10); c.lineTo(x+6,y); c.lineTo(x,y+10)
      c.closePath(); c.fill()
    }
  }
  c.translate(384,274)
  c.scale(1.45,1)
  c.strokeStyle = c.fillStyle = '#f0b864'
  const poly = (...pts) => {
    c.beginPath()
    for (let i=0;i<pts.length;i+=2) c.lineTo(pts[i], pts[i+1])
    c.closePath(); c.fill()
  }
  for (let i=0;i<16;i++) {
    if (i%8 !== 0) poly(-6,65, 0,i%4 === 0?122:i%2?82:102, 6,65, 0,70)
    c.rotate(PI/8)
  }
  for (const r of [42, 57, 63]) {
    c.lineWidth = r===42 ? 7 : 2
    c.beginPath(); c.arc(0,0,r,0,TAU); c.stroke()
  }
  poly(0,-124, 8,-101, 4,-84, 5,-20, 16,-9, 13,5, 7,15, 8,93, 0,173,-8,93,-7,15,-13,5,-16,-9,-5,-20,-4,-84,-8,-101)
  poly(-41,-87, 0,-77, 41,-87, 27,-74, 0,-69,-27,-74)
  poly(0,187, 5,201, 0,211, -5,201)
  c.fillStyle = '#8c1b10'
  poly(0,-11, 7,-3, 0,10,-7,-3)
  c.restore()
  for (let i=0;i<3100;i++) {
    c.fillStyle = i%3===0 ? '#370b0e90' : '#82061050'
    c.fillRect(rnd()*768, rnd()*767, rnd()*5, rnd()*7)
  }
  // Lisière en lambeaux et petites déchirures suivant le droit-fil.
  c.globalCompositeOperation = 'destination-out'
  for (let i=0; i<90; i++) {
    const x = rnd()*768, w = 2+12*rnd(), h = 12+pow(rnd(),4)*160
    c.beginPath()
    c.moveTo(x-w,768); c.lineTo(x+w/3,768-h*.65)
    c.lineTo(x+3,768-h); c.lineTo(x+w,768); c.fill()
  }
  for (let i=0;i<180;i++) c.fillRect(768*rnd(),768-pow(rnd(),2)*182,1+4*rnd(), 3+rnd()*17)
  const data = c.getImageData(0,0,768,768)
  for (let i=0; i<data.data.length; i+=4) {
    const n = .8+.4*rnd()+(i%8?0:.035)
    for (let k=0;k<3;k++) data.data[i+k] *= n
  }
  c.putImageData(data,0,0)
  const map = new T.CanvasTexture(canvas)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 4
  return map
}

// Patine brossée, piqûres et rayures. Les coordonnées restent attachées à la pièce.
function patina() {
  const c = document.createElement('canvas')
  c.width = c.height = 512
  const ctx = c.getContext('2d'), rnd=randomStream(334)
  // Plusieurs échelles de grain donnent des plages d'oxydation irrégulières,
  // puis des marques de martelage et des éclats au bord des entailles.
  const size=c.width, grain=new Float32Array(size*size)
  for (const [n,scale] of [[5,32],[13,28],[31,26],[84,21],[171,16]]) {
    const field=Float32Array.from({length:n*n},()=>rnd()-.5)
    for (let y=0;y<size;y++) {
      const iy=y*n/size, j=Math.floor(iy), v=iy-j, k=(j+1)%n
      for (let x=0;x<size;x++) {
        const ix=x*n/size, i=Math.floor(ix), u=ix-i, a=(i+1)%n
        const t=field[j*n+i]*(1-u)+field[j*n+a]*u
        const b=field[k*n+i]*(1-u)+field[k*n+a]*u
        grain[y*size+x]+=((1-v)*t+v*b)*scale
      }
    }
  }
  const px=ctx.createImageData(size,size)
  for (let i=0;i<grain.length;i++) {
    const value=211+grain[i]+(rnd()-.5)*28, oxide=max(0,198-value)
    px.data[i*4]=value+oxide*.25
    px.data[i*4+1]=value-oxide*.63
    px.data[i*4+2]=value-oxide
    px.data[i*4+3]=255
  }
  ctx.putImageData(px,0,0)
  for (let i=0;i<2300;i++) {
    const x=512*rnd(), y=512*rnd(), l=pow(rnd(),4)*61, a=rnd()*TAU
    ctx.lineWidth=.33+rnd()*.68
    for (let k=0;k<2;k++) {
      ctx.strokeStyle=k?'#fff6e595':'#35251c89'
      const inset=k*.92
      ctx.beginPath(); ctx.moveTo(x,y+inset); ctx.lineTo(x+l*sin(a),y+l*cos(a)+inset); ctx.stroke()
    }
  }
  const map=new T.CanvasTexture(c)
  map.wrapS=map.wrapT=T.RepeatWrapping
  map.colorSpace=T.SRGBColorSpace
  return map
}

// Les trois armes partagent la fenêtre de dégâts de game.js. Le poids se
// lit dans l'armé, l'inclinaison du fil et le transfert sur le pied avant.
const styles = {
  sword: { guard:-.39, arc:.27, twist:.54, load:.042, span:.14 },
  axe:   { guard: .42, arc:.63, twist:.76, load:.075, span:.17 },
  mace:  { guard: .81, arc:.46, twist:.66, load:.112, span:.19 }
}
const {smoothstep:smooth, lerp} = T.MathUtils
const settle=u=>.28*u+.72*smooth(u,0,1)

function createStroke() {
  const pose={swing:0,cut:0,chop:0,high:0,reach:0}
  const from={...pose}
  let previous=0, lastCombo=0, rest=1
  return function stroke(dt, attack, combo, style, interrupted) {
    // La simulation peut livrer une image sans attaque entre deux frappes,
    // ou directement le début de la suivante. Garder la sortie précédente.
    if (combo!==lastCombo || attack<previous || (!previous && attack)) {
      Object.assign(from,pose)
      rest=0
    }
    previous=attack
    lastCombo=combo
    if (!attack) {
      rest+=dt
      const fade=1-smooth(rest,0,interrupted?.085:.19)
      for (const key in pose) pose[key]=from[key]*fade
      return pose
    }
    const overhead=combo===2
    const load=smooth(attack,0,.38-style.span)
    const pass=smooth(attack,.38-style.span,.38+style.span)
    const strength=1-.5*smooth(attack,.58,1)
    const side=combo===1?-1:1
    const sweep=(1-2*pass)*strength
    pose.swing=lerp(from.swing,strength,load)
    pose.cut=lerp(from.cut,overhead?0:side*sweep,load)
    pose.chop=lerp(from.chop,overhead?strength:0,load)
    pose.high=lerp(from.high,overhead?sweep:0,load)
    pose.reach=lerp(from.reach,4*pass*(1-pass),load)
    return pose
  }
}

// Une foulée complète par tour. Le cycle est piloté par la distance parcourue,
// y compris en diagonale, pendant une attaque ou contre un obstacle.
function createGait(hips,legs) {
  const last=new T.Vector3(), offset=new T.Vector3(), crossSlope=new T.Vector3()
  const target=new T.Quaternion(), angles=new T.Euler()
  const stance=.31, sole=.109
  let phase=0, run=0, dx=0, dz=-1, tracked=false
  function advance(dt,{pos,yaw=0,attack,cast,roll,dead,speed=0}) {
    let dist=dt*speed*(attack||cast?2.64:5.52)
    if (pos && tracked && dt>0) {
      const x=pos.x-last.x, z=pos.z-last.z
      dist=Math.min(Math.hypot(x,z),dt*5.52)
      if (dist>.0001) {
        const a=Math.atan2(x,z)-yaw
        dx=sin(a)
        dz=cos(a)
      }
    }
    if (pos) last.copy(pos)
    tracked=!!pos
    const pace=roll||dead?0:dt?min(1,dist/(dt*5.52)):run
    run+=(pace-run)*(1-Math.exp(-dt*22))
    if (pace) phase=(phase+dist/(1.35+1.17*run))%1
    return run
  }
  function plant(yaw,z,tuck,dying) {
    const stride=1.35+1.17*run
    const width=smooth(run,0,.47)
    const cy=cos(yaw), sy=sin(yaw)
    const hipYaw=hips.rotation.y
    crossSlope.set(cy,0,sy)
    let level=hips.position.y
    for (const leg of legs) {
      const {s,hip}=leg
      const u=(phase+(s<0?.5:0))%1
      const v=max(0,(u-stance)/(1-stance))
      const lift=sin(PI*v)**2
      // Appui linéaire, puis retour du talon derrière la cuisse.
      const travel=stride*(stance*.5-u+smooth(v,0,1))*width
      leg.x=s*(.215-.055*run)+travel*dx
      leg.z=.116*s*(1-width)+travel*dz
      const worldZ=z+leg.z*cy-leg.x*sy
      const slope=(floorY(worldZ-.1)-floorY(worldZ+.1))*5
      leg.pitch=-(.45+.25*sin(TAU*v))*lift*width
      leg.y=sole*Math.hypot(1,slope)+floorY(worldZ)-floorY(z)+(.16+.14*run)*lift*width
      leg.slope=slope
      // Les deux pieds doivent rester accessibles avec des tibias de 42,7 cm.
      const x=leg.x-hips.position.x-hip.position.x*cos(hipYaw)
      const back=leg.z-hips.position.z+hip.position.x*sin(hipYaw)
      level=min(level,leg.y-hip.position.y+Math.sqrt(max(0,.85**2-x*x-back*back)))
    }
    const fold=max(tuck,dying)
    hips.position.y=lerp(level,hips.position.y,fold)
    let clearance=0
    for (const {s,hip,knee,ankle,x,y,z:back,pitch,slope} of legs) {
      offset.set(x,y,back).sub(hips.position)
      offset.applyAxisAngle(T.Object3D.DEFAULT_UP,-hipYaw).sub(hip.position)
      const flex=Math.acos(min(1,offset.length()/.854))
      const depth=Math.hypot(offset.x,offset.y)
      const thigh=Math.atan2(-offset.z,depth)+flex
      hip.rotation.set(lerp(thigh,1.82+s*.15,tuck)*(1-dying),
        0,Math.atan2(offset.x,-offset.y)*(1-fold)+s*.13*fold,'ZXY')
      knee.rotation.x=lerp(-2*flex,-2.22,tuck)*(1-dying)
      // Contre-rotation à la cheville pour poser la semelle à plat.
      target.setFromAxisAngle(crossSlope,Math.atan(slope))
      angles.set(pitch,s*.13,0,'YXZ')
      ankle.quaternion.setFromEuler(angles).premultiply(target)
      target.setFromAxisAngle(T.Object3D.DEFAULT_UP,hipYaw).multiply(hip.quaternion).multiply(knee.quaternion)
      ankle.quaternion.premultiply(target.invert())
      angles.set(-.4*tuck,.14*s,0)
      ankle.quaternion.slerp(target.setFromEuler(angles),fold)
      if (fold || hips.rotation.x) {
        // Le bassin pivote pendant l'esquive ou la chute. Prendre le point
        // bas de la semelle elliptique, y compris à la réception sur le talon.
        ankle.updateWorldMatrix(true,false)
        const m=ankle.matrixWorld.elements
        const ground=floorY(m[14])
        const slope=(floorY(m[14]-.1)-floorY(m[14]+.1))*5
        const low=m[13]-sole*(m[5]+slope*m[6])-.062*(m[9]+slope*m[10])-
          Math.hypot(.093*(m[1]+slope*m[2]),.181*(m[9]+slope*m[10]))
        clearance=max(clearance,ground-low)
      }
    }
    hips.position.y+=clearance
  }
  return {advance,plant,get phase(){return phase}}
}

export function createHero() {
  const root = new T.Group()
  const rnd = randomStream(405)

  function joint(parent,x=0,y=0,z=0) {
    const g = new T.Group()
    g.position.set(x,y,z)
    parent.add(g)
    return g
  }
  const scuffs=patina()
  const armor = new T.MeshPhongMaterial({
    vertexColors:true, specular:0xb6aa9e, shininess:78, side:T.DoubleSide,
    map:scuffs, specularMap:scuffs, bumpMap:scuffs, bumpScale:.00078
  })
  // Reflets de ciel froid et soleil rasant sur les biseaux, même sans carte HDR.
  armor.onBeforeCompile = shader => {
    shader.fragmentShader = shader.fragmentShader.replace('#include <opaque_fragment>', `
      vec3 v = normalize(vViewPosition);
      vec3 r = inverseTransformDirection(reflect(-v, normal),viewMatrix);
      vec3 body = diffuseColor.rgb;
      float bronze = smoothstep(-.015,.09,body.r-body.b);
      float bare = smoothstep(.006,.14,body.r+body.b) *
         (.1+.9*smoothstep(.04,.28,body.g/max(.001,body.r)));
      float fresnel = pow(1.0 - clamp(dot(normal,v),0.,1.), 3.5);
      float sky = smoothstep(-.02,.46,r.y);
      float horizon = pow(1.-abs(r.y),12.);
      float white = pow(max(0.,dot(r,normalize(vec3(-.73,.44,-.51)))),12.);
      float ember = pow(max(0.,dot(r,normalize(vec3(.89,.13,-.42)))),8.);
      vec3 reflected = vec3(.66,.78,1.)*(.057*sky+.083*horizon+.43*white)
                      + vec3(.92,.37,.14)*(.014+.48*ember)
                      + vec3(.43,.55,.68)*fresnel*(.18+.5*sky);
      vec3 glint = mix(vec3(.86,.9,1.), vec3(1.4,.8,.33), bronze);
      outgoingLight += bare*(.53+.92*specularStrength)*glint*reflected + .14*body;
      #include <opaque_fragment>`)
  }
  const fire = new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide,toneMapped:false})
  const gun=0x35383f, steel=0x565c66, silver=0xa6a9b1, dark=0x1b1d25
  const leather=0x2c1c19, gold=0xcc934c, brass=0x845224, gilt=0xf3c77b
  const pieces = new Map()
  function piece(parent,g,color,mat=armor) {
    if (!pieces.has(parent)) pieces.set(parent,new Map())
    const batch = pieces.get(parent)
    if (!batch.has(mat)) batch.set(mat,[])
    const geo = g.index ? g.toNonIndexed() : g
    const c = new T.Color(color), colors=[]
    for (let i=0; i<geo.attributes.position.count; i+=3) {
      const f=.955+rnd()*.088
      for (let j=0;j<3;j++) colors.push(c.r*f,c.g*f,c.b*f)
    }
    geo.setAttribute('color',new T.Float32BufferAttribute(colors,3))
    const {position,normal}=geo.attributes
    const uv = new Float32Array(position.count*2)
    for (let i=0;i<position.count;i+=3) {
      const a=abs(normal.getX(i)), b=abs(normal.getY(i)), c=abs(normal.getZ(i))
      for (let j=i;j<i+3;j++) {
        uv[j*2]=(a>c && a>b ? position.getZ(j) : position.getX(j))*2.4
        uv[j*2+1]=(b>c && b>a ? position.getZ(j) : position.getY(j))*2.4
      }
    }
    geo.setAttribute('uv',new T.BufferAttribute(uv,2))
    batch.get(mat).push(geo)
  }
  // Profil de plaque, par sections elliptiques. Le relief plisse ou cannele chaque section.
  function plate(parent,color,rows,n=16,flute=0) {
    const v=[], ix=[]
    for (const [j,[y,w,d=w,x=0,z=0,tilt=0]] of rows.entries()) {
      for (let i=0;i<n;i++) {
        const a=TAU*i/n, k=j*n+i, next=j*n+(i+1)%n, depth=cos(a)
        const f=1+(i%2)*flute
        v.push(x+sin(a)*w*f,y+tilt*depth,z+depth*d*f)
        if (j) ix.push(k-n,next-n,k, next-n,next,k)
      }
    }
    // Les chants des plaques restent nets au lieu de partager les normales des faces.
    const last=v.length/3-n, end=last+n
    v.push(...v.slice(0,3*n),...v.slice(last*3))
    for (let i=1;i<n-1;i++) ix.push(end,end+i+1,end+i,end+n,end+n+i,end+n+i+1)
    const g = new T.BufferGeometry()
    g.setAttribute('position',new T.Float32BufferAttribute(v,3))
    g.setIndex(ix)
    g.computeVertexNormals()
    piece(parent,g,color)
  }
  function orb(parent,color,x,y,z,w,d=w,h=w,mat=armor) {
    piece(parent,new T.SphereGeometry(1,w<.02?7:14,w<.02?5:9).scale(w,h,d).translate(x,y,z),color,mat)
  }
  function pin(parent,color,a,b,w,end=.001,mat=armor,n=8) {
    const base=new T.Vector3(...a), dir=new T.Vector3(...b).sub(base)
    const g=new T.CylinderGeometry(end,w,dir.length(),n).translate(0,dir.length()*.5,0)
    g.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),dir.normalize()))
    piece(parent,g.translate(...a),color,mat)
  }
  function ring(parent,color,y,w,d,h,x=0,z=0,n=20) {
    plate(parent,color,[[y-h,w-.008,d-.008,x,z],[y-h*.58,w,d,x,z],[y+h*.58,w,d,x,z],[y+h,w-.008,d-.008,x,z]],n)
  }
  // Filet en relief suivant une ligne de crête. Les biseaux renvoient les éclats du feu.
  function ridge(parent,color,points,axis) {
    const vertices=[], indices=[]
    points.forEach(([x,y,z,w],i)=>{
      const p=new T.Vector3(x,y,z)
      const a=new T.Vector3(...points[max(0,i-1)])
      const b=new T.Vector3(...points[min(points.length-1,i+1)])
      const across=new T.Vector3(...axis).normalize()
      const depth=b.sub(a).cross(across).normalize().multiplyScalar(w*.72)
      across.multiplyScalar(w)
      vertices.push(...p.clone().sub(across).toArray(),...p.clone().add(depth).toArray(),
        ...p.clone().add(across).toArray(),...p.clone().sub(depth).toArray())
      if(i>0) for (let j=0;j<4;j++) {
        const k=i*4+j, next=i*4+(j+1)%4
        indices.push(k,next,k-4,next,next-4,k-4)
      }
    })
    const g=new T.BufferGeometry()
    g.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
    g.setIndex(indices)
    const faces=g.toNonIndexed()
    faces.computeVertexNormals()
    piece(parent,faces,color)
  }
  // Frise de losanges et pointes gravées dans l'ourlet des spalières.
  function frieze(parent,color,x,y,w,d,count,h) {
    const verts=[], idx=[]
    for(let i=0;i<count;i++) {
      const p=i*4
      for(const [u,v,e] of [[-.46,0,0],[0,1,.002],[.46,0,0],[0,-1,.002]]) {
        const a=TAU*(i+u)/count
        verts.push(x+(w+e)*sin(a),y+v*h,(d+e)*cos(a))
      }
      idx.push(p,p+3,p+2,p+2,p+1,p)
    }
    const g=new T.BufferGeometry()
    g.setAttribute('position',new T.Float32BufferAttribute(verts,3))
    g.setIndex(idx)
    g.computeVertexNormals()
    piece(parent,g,color)
  }
  const hips=joint(root,0,.971,0), chest=joint(hips), head=joint(chest,0,.785,0)
  plate(chest,leather,[[-.15,.19,.13],[.18,.18,.15],[.44,.25,.15],[.57,.225,.135]])
  // Cuirasse, braconnière, ceinture et gorgerin.
  for (let i=0;i<6;i++) {
    const y=-.15+i*.078, w=.223+abs(i-2)*.015
    plate(chest,i===2?dark:gun,[[y,w,.159,0,0,.038],[y+.024,w,.171,0,0,.038],[y+.124,w-.034,.154]],20,.025)
    ring(chest,i===0?gold:steel,y+.03,w+.002,.17,.009)
  }
  ring(chest,leather,.047,.246,.192,.055)
  ring(chest,brass,.089,.249,.195,.008)
  ring(chest,brass,.004,.249,.195,.008)
  plate(chest,gun,[[.279,.219,.172,0,0,.048],[.477,.304,.209],[.598,.317,.171],[.716,.175,.133]],24,.055)
  plate(chest,steel,[[.58,.187,.205,0,0,.038],[.682,.239,.193],[.741,.151,.144]])
  ring(chest,gold,.714,.207,.171,.013)
  ring(chest,dark,.764,.195,.166,.049)
  ring(chest,brass,.797,.205,.17,.013)
  orb(chest,gold,0,.054,-.19,.062,.022,.056)
  // Heaume à vue fermée et couvre-nuque articulé.
  plate(head,gun,[[0,.125,.139],[.106,.156,.166],[.156,.154,.165],[.192,.146,.154],[.222,.132,.143],[.26,.092,.103],[.278,.051,.056],[.282,.019,.02]],32,.021)
  plate(head,dark,[[.006,.082,.128,0,-.043],[.144,.16,.19,0,-.022]],16)
  for (let i=0;i<3;i++) {
    const y=i*.044-.052, d=.176-.009*i
    plate(head,gun,[[y,.174,d,0,.039],[y+.009,.171,d+.005,0,.039],[y+.066,.145,d-.019,0,.031]],24)
    ring(head,i===0?gold:steel,y+.006,.176,d+.007,.007,0,.039,24)
  }
  plate(head,gun,[[-.046,.05,.071,0,-.097],[.094,.143,.155,0,-.064],[.107,.143,.163,0,-.058]],16)
  plate(head,steel,[[.144,.157,.161,0,-.062,.007],[.184,.152,.144,0,-.041],[.222,.128,.108,0,-.04]],28)
  ring(head,gold,.146,.161,.165,.009,0,-.057,28)
  ridge(head,gold,[[0,.114,-.222,.003],[0,.158,-.226,.022],[0,.206,-.17,.02],[0,.254,-.113,.019],
    [0,.285,-.061,.015],[0,.291,.021,.016],[0,.267,.116,.016],[0,.212,.159,.014],
    [0,.147,.172,.017],[0,.09,.176,.001]], [1,0,0])
  ridge(head,brass,[[0,.107,-.221,.014],[0,.058,-.209,.011],[0,-.047,-.17,.002]],[1,0,0])
  ring(head,brass,.134,.157,.171,.005,0,.003,32)
  for (let j=-4;j<=4;j++) orb(head,gold,.157*sin(j*.302),.135,.175*cos(j*.302),.006)
  plate(chest,0x52060a,[[.672,.226,.182,0,.034],[.703,.248,.21,0,.032],[.752,.205,.193,0,.022]],20,.038)
  ring(chest,brass,.75,.22,.197,.012,0,.028,28)
  // Le sceau du plastron reprend les rayons de la cape.
  orb(chest,brass,0,.543,-.209,.073,.039,.073)
  orb(chest,gun,0,.543,-.236,.053,.021,.053)
  orb(chest,gold,0,.543,-.252,.026,.014,.026)
  for(let i=0;i<12;i++) {
    const a=i*PI/6
    const r=i%3===0?.083:.046
    pin(chest,gold,[.012*cos(a),.543+.012*sin(a),-.259],[r*cos(a),.543+r*sin(a),-.238],.009)
  }
  ridge(chest,gold,[[0,.643,-.212,.001],[0,.59,-.231,.014],[0,.447,-.223,.014],[0,.283,-.177,.003]], [1,0,0])
  for (let i=-6;i<=6;i++) {
    const a=i*.192
    orb(head,brass,.161*sin(a),.075,.04+.153*cos(a),.005)
  }
  const legs=[], arms=[]
  for (const s of [-1,1]) {
    pin(head,0xff6b1d,[s*.022,.125,-.213],[s*.113,.132,-.164],.007,.002,fire)
    for (let k=0;k<2;k++) {
      const a=.46+k*.49
      ridge(head,k===0?steel:brass,[[s*.155*sin(a),.137,.167*cos(a),.001],
      [s*.149*sin(a),.19,.158*cos(a),.006],[s*.133*sin(a),.223,.144*cos(a),.004],
      [s*.094*sin(a),.261,.105*cos(a),.005],[s*.039*sin(a),.281,.047*cos(a),.001]],
      [cos(a),0,-s*sin(a)])
    }
    // Ailettes du casque, rivetées au pivot de la visière.
    for (let i=0;i<3;i++) {
      const x=s*(.163-i*.008), z=.018+i*.023
      ridge(head,i%2?brass:gold,[[x,.105,z,.019],[x,.178,z+.038,.033],
        [x+s*.011,.22+i*.01,z+.07,.018],[x+s*.031,.263+i*.033,z+.085,.001]], [0,-.34,1])
    }
    orb(head,brass,s*.157,.122,.018,.023,.049,.048)
    orb(head,gold,s*.173,.122,.018,.014,.032,.033)
    orb(head,dark,s*.186,.122,.018,.007,.017,.017)
    for (let i=0;i<4;i++) {
      pin(head,0x070609,[s*(.029+i*.019),.084,-.22+i*.009],[s*(.026+i*.01),.026,-.191+i*.006],.006,.004,fire)
    }
    for (let i=0;i<4;i++) {
      const y=.571-i*.037
      ridge(chest,i===0?gold:brass,[[s*.024,y,-.216,.014],[s*.124,y+.012,-.201,.011],
        [s*(.203-i*.013),y+.055,-.161,.014],[s*(.267-i*.017),y+.103,-.106,.001]],[0,1,0])
    }
    pin(chest,brass,[s*.249,.612,.096],[s*.26,.652,-.106],.026,.03)
    const hip=joint(hips,s*.137,-.02,0), knee=joint(hip,0,-.427,0), ankle=joint(knee,0,-.427,0)
    legs.push({s,hip,knee,ankle})
    plate(hip,dark,[[-.432,.094,.097],[-.24,.125,.13],[-.032,.132,.145]],16,.042)
    for (let i=0;i<4;i++) {
      const y=-.35+i*.072, x=s*(.048-i*.009)
      plate(hip,i===0?steel:gun,[[y,.139,.161,x],[y+.022,.144,.159,x],[y+.116,.126,.149,x-s*.018]],16,.047)
      ring(hip,i%3===0?brass:steel,y+.013,.145,.167,.01,x)
      orb(hip,gold,x+s*.11,y+.047,.109,.012)
    }
    orb(knee,gun,0,.008,0,.109,.105,.112)
    plate(knee,steel,[[-.088,.054,.071,0,-.077],[-.001,.123,.078,0,-.079],[.108,.034,.044,0,-.107]],10,.05)
    pin(knee,brass,[s*.087,-.036,-.057],[s*.143,.071,.06],.053)
    plate(knee,gun,[[-.431,.072,.085],[-.304,.076,.079],[-.138,.105,.116,0,.017],[-.053,.092,.103]],16,.061)
    ring(knee,brass,-.103,.113,.123,.014,0,.019)
    ring(knee,leather,-.245,.098,.107,.022,0,.014)
    ring(knee,brass,-.358,.089,.092,.011)
    pin(knee,steel,[0,-.403,.084],[0,-.107,.137],.011,.023)
    plate(ankle,dark,[[-.109,.093,.181,0,-.062],[-.074,.094,.191,0,-.07],[.014,.082,.105]])
    for (let i=0;i<4;i++) {
      const z=-.194+i*.049
      orb(ankle,i===0?steel:gun,0,-.063+i*.014,z,.084,.081,.034+i*.014)
    }
    ring(ankle,steel,.012,.093,.104,.022)
    // Les spalières ont leur propre articulation pour glisser sur le bras.
    const shoulder=joint(chest,s*.325,.623,0)
    const arm=joint(chest,s*.336,.568,0), elbow=joint(arm,0,-.344,0), fist=joint(elbow,0,-.31,0)
    arms.push({s,arm,elbow,fist,shoulder})
    for (let i=0;i<3;i++) {
      const y=-.208+i*.063, w=.15+i*.016, d=.182+i*.019, x=s*(.078-.017*i)
      plate(shoulder,gun,[[y,w,d,x],[y+.019,w+.004,d+.005,x],[y+.093,w-.023,d-.01,x-s*.019]],24,.015)
      ring(shoulder,i===0?gold:steel,y+.011,w+.007,d+.009,.011,x,0,24)
      for (const a of [.34,1.05,1.57,2.09,2.8]) {
        orb(shoulder,brass,x+s*(w-.003)*sin(a),y+.04,d*cos(a),.011)
      }
    }
    plate(shoulder,gun,[[-.035,.213,.249,s*.023],[.03,.207,.243,s*.023],
      [.083,.184,.209,s*.011],[.137,.139,.161,-s*.015],[.167,.095,.11,-s*.025],
      [.184,.043,.056,-s*.034],[.187,.022,.028,-s*.035]],32,.02)
    ring(shoulder,brass,-.011,.221,.257,.028,s*.023,0,32)
    ring(shoulder,gold,-.034,.225,.261,.006,s*.023,0,32)
    ring(shoulder,gold,.014,.221,.256,.006,s*.023,0,32)
    frieze(shoulder,gold,s*.023,-.011,.222,.258,32,.015)
    for (let i=-1; i<=1; i++) {
      const a=[s*.176,.058,i*.103], b=[s*.251,.17-abs(i)*.051,i*.139]
      pin(shoulder,steel,a,b,.062,.001,armor,6)
      pin(shoulder,gold,[s*.109,.103,i*.088],b,.032,.001,armor,6)
    }
    // Nervures convergentes ciselées dans le dôme.
    for (let i=0;i<10;i++) {
      const a=TAU*(i+.15)/10, dx=sin(a), dz=cos(a)
      ridge(shoulder,i%2?steel:brass,[[s*.023+dx*.207,.022,dz*.245,.004],
        [s*.011+dx*.186,.083,dz*.213,.009],[-s*.015+dx*.141,.137,dz*.163,.008],
        [-s*.025+dx*.097,.167,dz*.112,.009],[-s*.035+dx*.028,.187,dz*.039,.002]],[dz,0,-dx])
    }
    for (let i=0;i<6;i++) {
      const a=i*PI/5
      orb(shoulder,gold,s*(.023+.205*sin(a)),.042,.239*cos(a),.008)
    }
    // Fermoir de cape en grenat et or patiné.
    orb(shoulder,brass,-s*.066,.022,.231,.055,.031,.055)
    orb(shoulder,gold,-s*.066,.022,.248,.049,.021,.049)
    orb(shoulder,0xaa1812,-s*.066,.022,.263,.032,.017,.035)
    for(let i=0;i<8;i++) {
      const a=i*PI/4
      orb(shoulder,gilt,-s*.066+.038*cos(a),.022+.038*sin(a),.262,.006)
    }
    plate(arm,dark,[[-.36,.088,.09],[-.206,.121,.119],[0,.127,.127]])
    for (let i=0;i<4;i++) ring(arm,i===2?brass:gun,-.3+i*.04,.107,.119,.014)
    orb(elbow,gun,0,0,.032,.112,.135,.115)
    for (const t of [-1,1]) {
      ridge(elbow,brass,[[.095*t,.045,.078,.012],[.071*t,.017,.145,.009],[0,-.048,.152,.008]],[0,1,0])
    }
    ridge(elbow,steel,[[0,.123,.083,.002],[0,.045,.157,.023],[0,-.051,.155,.019],[0,-.112,.081,.002]],[1,0,0])
    pin(elbow,gun,[s*.064,0,0],[s*.139,.036,.153],.068)
    plate(elbow,gun,[[-.298,.07,.074],[-.204,.081,.089],[-.078,.108,.114],[-.015,.096,.085]],16,.083)
    for (let i=0;i<3;i++) ring(elbow,i===1?steel:gold,-.246+i*.088,.086+i*.016,.094+i*.014,.013)
    for (let i=-1;i<=1;i++) {
      ridge(elbow,i===0?brass:steel,[[i*.052,-.056,.105-abs(i)*.017,.013],
        [i*.044,-.157,.102-abs(i)*.011,.016],[i*.035,-.244,.083-abs(i)*.012,.004]],[1,0,0])
    }
    orb(fist,dark,0,-.039,-.018,.081,.085,.099)
    for (let i=0;i<4;i++) {
      const y=-.099+i*.03
      orb(fist,gun,s*.016,y,-.05,.074,.067,.025)
    }
    orb(fist,steel,-s*.053,-.034,-.079,.041,.043,.062)
  }
  // Armes forgées autour de l'axe Y, origine au creux du gantelet.
  const hand=joint(arms[1].fist,0,-.054,-.03)
  const weapons={}
  const ember=0xff4b09, molten=0xffc658
  function relief(parent,color,shape,d,mat=armor) {
    const g = new T.ExtrudeGeometry(new T.Shape(shape.map(([x,y])=>new T.Vector2(x,y))),{
      depth:d,bevelSize:.006,bevelThickness:.007,bevelSegments:1
    })
    piece(parent,g.translate(0,0,-d/2),color,mat)
  }
  for (const type of ['sword','axe','mace']) {
    const w=weapons[type]=joint(hand)
    const top=type==='sword'?.24:1.02
    pin(w,leather,[0,-.229,0],[0,top,0],.031,.033)
    for (let i=0;i<(type==='sword'?11:25);i++) {
      const y=-.213+i*.04
      ring(w,i%5===0 ? gold:gun,y,.037,.037,.008)
    }
    pin(w,gold,[0,-.18,0],[0,-.256,0],.026,.061)
    pin(w,brass,[0,-.256,0],[0,-.331,0],.061)
    orb(w,ember,0,-.257,.048,.018,.013,.018,fire)
    if (type==='sword') {
      const blade=[[0,.18],[.107,.299],[.097,.395],[.071,.463],[.048,1.194],[0,1.37],[-.048,1.194],[-.071,.463],[-.097,.395],[-.107,.299]]
      relief(w,silver,blade,.018)
      relief(w,gun,blade.map(([x,y])=>[x*.78,y*.976]),.034)
      for (const s of [-1,1]) {
        relief(w,gold,[[0,.171],[.182*s,.202],[.265*s,.321],[.173*s,.269],[.125*s,.277],[.069*s,.345],[0,.312]],.061)
        pin(w,steel,[0,.205,.041],[.242*s,.305,.033],.027)
        pin(w,brass,[.041*s,.2,.038],[.059*s,.514,.025],.038)
        for (const face of [-1,1]) {
          pin(w,ember,[.047*s,.447,.027*face],[0,1.344,.014*face],.008,.001,fire,5)
          for (let i=0;i<8;i++) {
            const y=i*.087+.48
            pin(w,molten,[0,y,.025*face],[s*(.033-i*.002),y+.041,.026*face],.007,.003,fire,4)
          }
        }
      }
      orb(w,gun,0,.253,0,.084,.069,.099)
      for (const s of [-1,1]) {
        pin(w,ember,[0,.309,.029*s],[0,1.346,.017*s],.024,.001,fire)
        pin(w,molten,[0,.334,.048*s],[0,1.332,.018*s],.011,.001,fire)
        for (const sign of [-1,1]) {
          ridge(w,gilt,[[0,.178,s*.065,.009],[sign*.059,.254,s*.064,.012],
            [0,.36,s*.047,.004]],[0,0,1])
          ridge(w,steel,[[sign*.052,.27,s*.038,.017],[sign*.118,.246,s*.04,.021],
            [sign*.188,.244,s*.041,.012],[sign*.257,.317,s*.006,.001]],[0,1,0])
          pin(w,gilt,[sign*.1,.247,s*.048],[sign*.243,.298,s*.014],.007,.001)
        }
        orb(w,ember,0,.259,s*.062,.037,.017,.048,fire)
        orb(w,molten,0,.259,s*.077,.017,.006,.028,fire)
      }
    } else if (type==='axe') {
      ring(w,gold,.752,.056,.056,.054)
      for (const s of [-1,1]) {
        const shape=[[0,.85],[.105,.822],[.194,.626],[.301,.838],[.291,1.037],[.157,1.154],[.157,1.088],[0,.973]]
        relief(w,silver,shape.map(([x,y])=>[s*x,y]),.04)
        relief(w,gun,shape.map(([x,y])=>[s*x*.87,y*.84+.142]),.065)
        pin(w,ember,[s*.227,.823,.043],[s*.217,1.022,.043],.012,.013,fire)
        for(const face of [-1,1]) {
          ridge(w,brass,[[0,.9,face*.049,.035],[s*.136,.918,face*.048,.021],
            [s*.203,.95,face*.045,.005]],[0,1,0])
          ridge(w,gold,[[.05*s,.985,face*.04,.009],[.134*s,1.04,face*.04,.008],
            [.194*s,1.094,face*.04,.001]],[0,1,0])
          orb(w,gold,s*.113,.921,face*.063,.015)
        }
      }
      pin(w,gold,[0,.87,0],[0,1.219,0],.09)
    } else {
      pin(w,gold,[0,.713,0],[0,.995,0],.064,.081)
      // Marteau de guerre à doubles tables d'impact.
      ring(w,brass,.71,.071,.071,.018)
      pin(w,gun,[-.259,.956,0],[.259,.956,0],.149,.149,armor,8)
      for (const s of [-1,1]) {
        for (const [x,r,width,color] of [[.191,.154,.015,brass],[.204,.155,.008,ember],
          [.224,.168,.032,steel],[.247,.169,.009,gold],[.269,.163,.042,gun]]) {
          pin(w,color,[(x-width/2)*s,.956,0],[(x+width/2)*s,.956,0],r,r,color===ember?fire:armor)
        }
        for (const sign of [-1,1]) {
          ridge(w,brass,[[0,.805,.129*s,.018],[sign*.157,.956,.149*s,.026],
            [0,1.104,.129*s,.016]],[0,0,1])
          ridge(w,gold,[[0,.883,.153*s,.006],[sign*.073,.956,.153*s,.009],
            [0,1.032,.153*s,.006]],[0,0,1])
        }
        orb(w,ember,0,.956,.15*s,.042,.021,.054,fire)
      }
      pin(w,gold,[0,1.067,0],[0,1.193,0],.081)
    }
  }
  // Halo additif sur la lame, sans passe de post-traitement.
  const glowMat = new T.ShaderMaterial({
    transparent:true, depthWrite:false, side:T.DoubleSide, blending:T.AdditiveBlending,
    uniforms:{pulse:{value:1}},
    vertexShader:`varying vec2 p; void main(){
      p = uv*2.0-1.0;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.);
    }`,
    fragmentShader:`varying vec2 p;
      uniform float pulse;
      void main(){
        float d=clamp(abs(p.x)+.5*pow(abs(p.y),3.),0.,1.);
        float f=pow(1.-d,3.)*smoothstep(0.,.4,1.-abs(p.y));
        gl_FragColor=vec4(1.,.245,.025,pulse*f);
      }`
  })
  const glow = new T.Mesh(new T.PlaneGeometry(.64,1.5),glowMat)
  glow.position.set(0,.765,.035)
  weapons.sword.add(glow)
  for (const [bone, batches] of pieces) {
    for (const [material, geos] of batches) {
      const merged=mergeGeometries(geos)
      const mesh = new T.Mesh(merged,material)
      mesh.castShadow = mesh.receiveShadow = material===armor
      bone.add(mesh)
      for (const g of geos) g.dispose()
    }
  }
  const updateCape=createCape(chest,fabric())
  const gait=createGait(hips,legs), stroke=createStroke()
  const orientation=new T.Euler(), q=new T.Quaternion()
  const grip=new T.Quaternion(), axis=new T.Vector3(0,1,0)
  const capeState={speed:0,roll:0,cut:0,dead:0}
  let time=0
  function update(dt, state={}) {
    const {attack=0,combo=0,roll=0,cast=0,hit=0,dead=0,weapon='sword',yaw=0}=state
    const kind=Object.hasOwn(weapons,weapon)?weapon:'sword'
    const style=styles[kind]
    time+=dt
    const run=gait.advance(dt,state)
    const step=TAU*(gait.phase-.155)
    const stride=sin(step)*run, breath=sin(time*2.35)
    const tumble=sin(PI*roll), tuck=smooth(tumble,.04,.88)
    const spell=sin(PI*settle(cast)), dying=smooth(dead,0,1)
    const {swing,cut,chop,high,reach}=stroke(dt,attack,combo,style,roll||cast||dead)
    const weight=reach+.66*max(0,-high)
    const twist=.21*swing-style.twist*cut
    const bounce=run*(-.037*cos(2*step)-.111)
    const turn=-TAU*settle(roll)
    // Le casque passe sous le bassin au premier tiers de la roulade.
    const arch=max(0,-cos(turn-1.04*tuck))
    const level=.944+bounce-.034*swing-style.load*weight
    const z=state.pos?.z??0
    const slope=Math.atan(floorY(z-.5)-floorY(z+.5))
    const incline=min(1,(floorY(z-1)-floorY(z+1))/.25)
    hips.position.set(.029*cos(step)*run+.047*cut,
      lerp(lerp(level,.726+.435*arch+.035*incline,tuck),.33+.125*incline,dying),-.062*weight)
    hips.rotation.set(turn+dying*(1.49+slope*cos(yaw)),.09*stride+.19*twist,.055*dying)
    gait.plant(yaw,z,tuck,dying)
    chest.position.y=breath*.006+.013*run*sin(2*step-.62)
    chest.rotation.set(-.035-.12*run-.91*tuck-.09*spell+hit*.23+.09*cut-.14*weight+.17*high,
      -.21*stride+.81*twist+.29*spell, -.035-.043*stride-.085*cut-.17*hit)
    head.rotation.set(-.02-.55*tuck+.13*run-.17*dying+.1*weight,
      -.084*sin(time*1.11)-.027*sin(time*1.96)-.76*twist+stride*.086,.032*breath+.013*run*sin(step-.24))

    for (const {s,arm,elbow,fist,shoulder} of arms) {
      const left=s<0
      const walk=-.19-s*sin(step+.26)*run*.53+.017*breath
      // Le bras libre équilibre la taille et se dégage sur le revers.
      const raise=left?walk+spell*1.33-.36*cut+.17*chop:
        lerp(walk,1.04,swing)+.31*cut+.19*reach+.22*chop+.35*high+.51*max(0,high)
      const across=left?-.32*spell:.23*swing-.85*cut-.17*chop
      const spread=.23+.14*run+.02*breath+.23*dying
      const side=left?spread+.29*swing+.23*spell:spread-.16*swing+.085*cut
      const a=lerp(lerp(raise,.65,tuck),-.04,dying)
      arm.rotation.set(a,across,s*side,'YXZ')
      elbow.rotation.x=.43+(.32-.08*s*sin(step-.57))*run+1.05*tuck-.25*dying+
        (left?.32*spell+.33*swing:.22*swing+.39*high-.27*reach)
      fist.rotation.z=.065*s
      shoulder.rotation.set(a*.25,across*.33,s*side*.56)
    }
    // Le manche reste centré dans le gantelet. Ordonner la direction du coup
    // dans le repère du héros puis compenser toute la chaîne jusqu'au poignet.
    const bank=style.arc*(swing-chop)+PI*.5*chop
    const azimuth=lerp(-1.16+.08*stride,.07,swing)-1.25*cut
    const uphill=slope*max(0,cos(yaw+azimuth))
    const elevation=lerp(style.guard+.13*run+.033*breath,-.06,swing)+
      style.arc*cut+.42*high+1.16*max(0,high)+uphill
    const flat=max(tuck,dying)
    orientation.set(lerp(elevation,0,flat)-PI*.5,lerp(azimuth,-PI*.5,flat),0,'YXZ')
    grip.setFromEuler(orientation).multiply(q.setFromAxisAngle(axis,bank))
    const right=arms[1]
    q.copy(hips.quaternion).multiply(chest.quaternion).multiply(right.arm.quaternion)
      .multiply(right.elbow.quaternion).multiply(right.fist.quaternion)
    hand.quaternion.copy(q.invert()).multiply(grip)
    for (const key in weapons) weapons[key].visible=key===kind
    glowMat.uniforms.pulse.value=.84+.11*sin(11*time)+.05*sin(23*time)+.51*swing
    capeState.speed=run
    capeState.roll=roll
    capeState.cut=cut
    capeState.dead=dead
    updateCape(dt,capeState)
  }
  update(0)
  return {root,update}
}
