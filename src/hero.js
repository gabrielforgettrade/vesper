// Chevalier du soleil brisé. Les dimensions sont exprimées en mètres.
// Les pièces rigides sont regroupées par articulation à la fin de la construction.
import * as T from 'three'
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

function cloak(chest) {
  const nx=54, ny=24
  const g = new T.PlaneGeometry(1,1,nx,ny)
  const mat = new T.MeshPhongMaterial({
    map:fabric(), side:T.DoubleSide, alphaTest:.48, vertexColors:true,
    emissive:0x260000, specular:0x241312, shininess:9
  })
  const cloth = new T.Mesh(g, mat)
  chest.add(cloth)
  cloth.castShadow = cloth.receiveShadow = true
  cloth.frustumCulled = false
  const p = g.attributes.position
  p.setUsage(T.DynamicDrawUsage)
  const colors = [], params = [], rnd = randomStream(361)
  for (let i=0;i<=nx;i++) {
    const u=2*i/nx-1, r=abs(u)
    const pleat=cos(14*u)*.055+sin(23*u)*.025+sin(31*u)*.011
    params.push({u, r, pleat, length:1.45-r*r*.24-rnd()*.046-(i%9===0 ? rnd()*.16 : 0)})
  }
  for (let j=0;j<=ny;j++) {
    for (const {pleat} of params) {
      const lum = (1.09+pleat*5.3)*(j<2 ? .58+j*.21:1)
      colors.push(lum,lum,lum)
    }
  }
  g.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  return (t, run, crouch, swing) => {
    for (let j=0;j<=ny;j++) {
      const v=j/ny, wave=t*2.7-v*6, flutter=sin(wave)
      const wind=.405+run*.12+flutter*.082
      for (let i=0;i<=nx;i++) {
        const {u,r,pleat,length}=params[i]
        const curl=sin(wave+u*5)
        const x=u*(.254+.342*v+.022*sin(v*PI)) - wind*v*v - swing*v*v*.19 + .021*v*curl
        const y=.7 - length*v + v*v*(.11-u*.095+.065*curl+run*.29+crouch*.59) - .025*r
        const attachment=min(1,v*8)
        const z=.19+.024*(1-r*r)+attachment*(.101+.046*r) + (.16+.65*run+.19*crouch)*v +
          (.4+.62*v)*pleat + v*(.074*curl+.11*flutter) + .121*v*v - .078*v*r*r
        p.setXYZ(j*(nx+1)+i,x,y,z)
      }
    }
    p.needsUpdate = true
    g.computeVertexNormals()
  }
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
  const animateCape = cloak(chest)
  const q = new T.Quaternion(), orientation = new T.Euler()
  const smooth=T.MathUtils.smoothstep
  const settle=u=>.28*u+.72*smooth(u,0,1)
  let time=0, step=0, run=0, wind=0, drag=0
  function update(dt, state={}) {
    const {speed=0,attack=0,combo=0,roll=0,cast=0,hit=0,dead=0,weapon='sword'} = state
    time+=dt
    const tumble=sin(PI*roll), spell=sin(PI*settle(cast)), dying=smooth(dead,0,1)
    const pace=speed*(1-dying)*(1-tumble)
    run+=(pace-run)*(1-Math.exp(-dt*(pace>run?16:20)))
    wind+=(run-wind)*(1-Math.exp(-dt*7))
    step+=dt*(8.2+run*3.94)
    const stride=sin(step)*run, breath=sin(time*2.35)
    const swing=sin(PI*settle(attack)), chop=combo===2, side=combo===1?-1:1
    const contact=smooth(attack,.135,.633)
    const cut=side*swing*(1-2*contact)
    const brace=swing*swing
    const bend=tumble*1.14+brace*.15
    const bounce=run*(-.043*cos(step*2)-.087)
    hips.position.y=.971+bounce-.247*tumble-dying*.734-brace*.079
    hips.rotation.set(-TAU*settle(roll)+dying*1.49, stride*.109,dying*.141)
    hips.position.x=.024*cos(step)*run-.028*cut+.006*sin(time*1.2)
    chest.position.y=breath*.006+.013*run*sin(2*step-.62)
    chest.rotation.set(-.025-.112*run-.87*tumble-.09*spell+hit*.23+.098*cut-(chop?.15*brace:0),
       -.22*stride-(chop?.3:.71)*cut+.29*spell, -.035-.043*stride-.068*cut-.17*hit)
    head.rotation.set(-.02-.24*tumble+.13*run-.17*dying+.014*run*sin(2*step-.87),
      -.084*sin(time*1.11)-.027*sin(time*1.96)+.39*cut+stride*.086,.032*breath+.013*run*sin(step-.24))
    for (const {s,hip,knee,ankle} of legs) {
      // Cinématique inverse de la jambe. Le pied d'appui recule à la vitesse
      // de la course, puis remonte sous le bassin avant la prochaine foulée.
      const lift=pow(max(0,(s*cos(step)+.43)/1.43),2)
      const split=s*(.127+.22*brace)
      const forward=.488*s*sin(step)-.117*lift
      const height=.75-.043*cos(2*step)-(.283-.049*s*sin(step))*lift
      const flex=Math.acos(min(.999,Math.hypot(forward,height)/.854))
      const running=Math.atan2(forward,height)+flex
      const thigh=(.08+split)*(1-run)+running*run+1.25*bend
      hip.rotation.set(thigh,.087*s,s*(.102+.142*brace-.064*run))
      knee.rotation.x=-.143*(1-run)-2*flex*run-1.7*bend
      const footPitch=-(thigh+knee.rotation.x)-(.68*lift+.012)*run
      ankle.rotation.set(footPitch,.14*s,-hip.rotation.z)
    }
    for (const {s,arm,elbow,fist,shoulder} of arms) {
      const left=s<0
      const raise=left?spell*1.33-.25*cut:swing*(chop ? 2.6-contact*1.63:1.43)
      const reach=left ? .34*spell-.25*cut : chop ? -.151*swing : cut*.72+.146*swing
      const a=-.21-s*sin(step-.19)*run*.49*(1-swing)+.72*tumble+raise-.78*dying+.017*breath
      arm.rotation.set(a,left?0:max(0,-cut)*.74,s*(.227+reach+.146*run+.02*breath+.23*dying),'YZX')
      elbow.rotation.x=.431+(.35-.078*s*sin(step-.57))*run+.68*tumble+(left?.23*spell:.19*cut)-.25*dying
      fist.rotation.z=.065*s
      shoulder.rotation.set(a*.22,0,arm.rotation.z*.55)
    }
    // Orientation de la lame dans le repère du buste. Le poignet compense le coude.
    const slashY= chop ? 0 : swing*1.71-cut*.78
    orientation.set(.068+.21*run-.65*tumble+(chop ? -1.73*swing+cut*.59 : 0),
      slashY+.047*run*sin(step-.51), -2.083+.49*run+.024*breath+.072*run*sin(step-.66) + (chop?2.12*swing:.564*swing-.07*cut), 'YXZ')
    q.copy(arms[1].arm.quaternion).multiply(arms[1].elbow.quaternion).multiply(arms[1].fist.quaternion).invert()
    hand.quaternion.setFromEuler(orientation).premultiply(q)
    for (const key of Object.keys(weapons)) weapons[key].visible=key===(Object.hasOwn(weapons,weapon)?weapon:'sword')
    glowMat.uniforms.pulse.value=.84+.11*sin(11*time)+.05*sin(23*time)+.51*swing
    drag+=(cut-drag)*(1-Math.exp(-dt*9))
    animateCape(time,wind,tumble+dying,drag)
  }
  update(0)
  return { root, update }
}
