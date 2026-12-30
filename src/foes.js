import * as T from 'three'

const { PI, sin, cos } = Math
const sides = [-1, 1]
const voidBlack = 0x110f17, mail = 0x302b30, steel = 0x636570, rim = 0xbbbab2
const brass = 0xb27e45, gilt = 0xe6ab62, bone = 0xd0b997, rust = 0x6e3928
const leather = 0x422a26, night = 0x202638, blood = 0x671d20
const templates = new Map()
const polished = new Set([rim,brass,gilt,steel,0xae9181,0x493d3a,0x645f61])

// Une géométrie par articulation. Les couleurs de sommet permettent de réunir
// cuir, os, acier et broderies sans multiplier les appels de dessin.
function sculpt(parent, name, x = 0, y = 0, z = 0, luminous = false) {
  const positions = [], colors = [], surfaces = []
  const geometry = new T.BufferGeometry()
  const mesh = new T.Mesh(geometry, luminous ? lightMaterial : bodyMaterial)
  mesh.castShadow = mesh.receiveShadow = !luminous
  mesh.name = name
  mesh.position.set(x, y, z)
  parent.add(mesh)
  const palette = new T.Color()
  let seed = 41
  function triangle(a, b, c, color, diagonal = 0) {
    positions.push(...a, ...b, ...c)
    seed = (seed * 16807) % 2147483647
    palette.set(color).multiplyScalar(luminous ? 2.8 : .87 + seed / 2147483647 * .24)
    for (let i = 0; i < 3; i++) colors.push(palette.r, palette.g, palette.b)
    if(!luminous) {
      const k=polished.has(color) ? 1 : color===mail ? .54 : 0
      // Coordonnées barycentriques pour l'usure des bords du métal forgé.
      // On neutralise les diagonales internes des faces quadrangulaires.
      const b1=diagonal===1 ? 1 : 0, b2=diagonal===2 ? 1 : 0
      surfaces.push(1,b1,b2,k, 0,1,b2,k, 0,b1,1,k)
    }
  }
  function quad(a, b, c, d, color) {
    triangle(a, b, c, color, 1)
    triangle(a, c, d, color, 2)
  }
  // Profil elliptique du bas vers le haut. Déport du centre, pointe frontale et plis.
  function plate(color, profile, n = 10) {
    let last
    for (const [py, rx, rz = rx, px = 0, pz = 0, drop = 0, fold = 0] of profile) {
      const ring = []
      for (let i = 0; i < n; i++) {
        const a = i * 2 * PI / n
        const k = 1 + fold * (i % 2)
        ring.push([px + rx * k * sin(a), py - drop * Math.max(cos(a), 0) ** 3, pz - rz * k * cos(a)])
      }
      if (last) for (let i = 0; i < n; i++) {
        const j = (i + 1) % n
        quad(last[i], ring[i], ring[j], last[j], color)
      }
      last = ring
    }
  }
  function band(color, y, r, d, h = .025, px = 0, z = 0, drop = 0) {
    plate(color, [[y-h/2, r, d, px, z, drop], [y+h/2, r, d, px, z, drop]])
  }
  function bead(color, x, y, z, rx, ry = rx, rz = rx, n = 7) {
    plate(color, [[y-ry, 0, 0, x, z], [y-.55*ry, rx*.86, rz*.86, x, z],
      [y+.22*ry, rx, rz, x, z], [y+.75*ry, rx*.7, rz*.7, x, z], [y+ry, 0, 0, x, z]], n)
  }
  // Pointe à facettes ou arête d'une moulure.
  function point(color, a, b, ra, rb = .001, n = 6) {
    const axis = new T.Vector3(...b).sub(new T.Vector3(...a)).normalize()
    const u = new T.Vector3(Math.abs(axis.z) > .9 ? 1 : 0, 0, Math.abs(axis.z) > .9 ? 0 : 1)
    u.cross(axis).normalize()
    const v = new T.Vector3().crossVectors(axis, u)
    function ring(origin, r) {
      return Array.from({length:n}, (_,i) => {
        const t = i * 2 * PI/n
        return new T.Vector3(...origin).addScaledVector(u, r*cos(t)).addScaledVector(v, r*sin(t)).toArray()
      })
    }
    const lo = ring(a, ra), hi = ring(b, rb)
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n
      quad(lo[i], lo[j], hi[j], hi[i], color)
    }
  }
  function finish() {
    geometry.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
    geometry.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
    geometry.computeVertexNormals()
    if (!luminous) {
      // Projection suivant le plan dominant de chaque face, sans étirer les rayures.
      const uv = []
      const normal = geometry.attributes.normal.array
      for (let i=0; i<positions.length; i+=3) {
        const x = Math.abs(normal[i]), y = Math.abs(normal[i+1]), z = Math.abs(normal[i+2])
        uv.push(positions[i + (x > y && x > z ? 2 : 0)] * 1.65, positions[i + (y > z && y > x ? 2 : 1)] * 1.65)
      }
      geometry.setAttribute('uv', new T.Float32BufferAttribute(uv,2))
      geometry.setAttribute('forge',new T.Uint8BufferAttribute(surfaces.map(x=>Math.round(x*255)),4,true))
    }
    return mesh
  }
  return {mesh, triangle, quad, plate, band, bead, point, finish}
}

function patina() {
  const pixels = new Uint8Array(256*256*4)
  let seed = 318
  const random = () => (seed = seed * 16807 % 2147483647) / 2147483647
  const grids = [8, 16, 32, 64].map(n => {
    const grid = Array.from({length:n*n},random)
    const at = (x,y) => grid[(y%n)*n+(x%n)]
    return (x,y) => {
      x *= n/256
      y *= n/256
      const u = Math.floor(x), v = Math.floor(y)
      const a = T.MathUtils.lerp(at(u,v),at(u+1,v),x-u)
      const b = T.MathUtils.lerp(at(u,v+1),at(u+1,v+1),x-u)
      return T.MathUtils.lerp(a,b,y-v)
    }
  })
  for(let i=0;i<65536;i++) {
    const x = i % 256, y = i >> 8
    let grain = random()*.49
    for(const sample of grids) grain += sample(x,y)*.25
    const k = Math.min(255,grain * 270)
    pixels.set([k, k*(.89 + .11*grain/1.5), k*(.78 + .22*grain/1.5), 255],i*4)
  }
  for(let i=0;i<380;i++) {
    const x = random()*256, y = random()*256, dx = random()*2-1, n = random()*24
    for(let j=0; j<n; j++) {
      const p = (256*(Math.floor(y+j)&255)+(Math.floor(x+j*dx)&255))*4
      pixels.set(i%3 ? [249,242,232,255] : [73,58,52,255],p)
    }
  }
  const normals = new Uint8Array(pixels.length)
  const sample=(x,y)=>pixels[4*((x&255)+(y&255)*256)]
  for(let i=0;i<65536;i++) {
    const x=i%256,y=i>>8
    const u=sample(x-1,y)-sample(x+1,y)
    const v=sample(x,y-1)-sample(x,y+1)
    const amp=127/Math.hypot(u,v,115)
    normals.set([128+amp*u,128+amp*v,128+amp*115,255],4*i)
  }
  function texture(data) {
    const tex = new T.DataTexture(data,256,256)
    tex.wrapS = tex.wrapT = T.RepeatWrapping
    tex.magFilter = T.LinearFilter
    tex.minFilter = T.LinearMipmapLinearFilter
    tex.generateMipmaps = true
    tex.needsUpdate = true
    return tex
  }
  return {map:texture(pixels),normalMap:texture(normals)}
}
const bodyMaterial = new T.MeshStandardMaterial({
  ...patina(), normalScale:new T.Vector2(.52,.52),
  vertexColors: true, roughness: .9, metalness: .04, side: T.DoubleSide,
})

// Une seule passe d'éclairage pour les tissus mats et les plaques d'acier.
function forgedSteel(shader) {
  shader.vertexShader='attribute vec4 forge; varying vec4 vForge;\n'+shader.vertexShader
    .replace('#include <begin_vertex>','#include <begin_vertex>\n vForge = forge;')
  shader.fragmentShader='varying vec4 vForge;\n'+shader.fragmentShader
    .replace('#include <metalnessmap_fragment>',`
      #include <metalnessmap_fragment>
      vec3 edges = vForge.xyz / max(fwidth(vForge.xyz),vec3(.0001));
      float edge = 1.-smoothstep(.0,.83,min(min(edges.x,edges.y),edges.z));
      float wear = edge*vForge.w*smoothstep(.05,.6,1.-length(fwidth(vForge.xyz)));
      roughnessFactor -= vForge.w*.41+wear*.17;
      metalnessFactor += vForge.w*.32;
      diffuseColor.rgb += wear * (.087+diffuseColor.rgb*.84);
    `)
    .replace('#include <opaque_fragment>',`
      float rim = pow(1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.),3.);
      outgoingLight += vec3(.046,.069,.097)*rim*(.26+vForge.w);
      #include <opaque_fragment>
    `)
}
const lightMaterial = new T.MeshBasicMaterial({
  vertexColors: true, side: T.DoubleSide, toneMapped: false,
})
function halo(parent, name, x, y, z, width, color) {
  const data = new Uint8Array(32 * 32 * 4)
  for (let i=0; i<1024; i++) {
    const r = Math.hypot(i%32 - 15.5, (i>>5) - 15.5) / 16
    data.set([255,255,255, Math.round(255 * Math.max(0, 1-r) ** 3)], i * 4)
  }
  const texture = new T.DataTexture(data,32,32)
  texture.needsUpdate = true
  texture.magFilter = T.LinearFilter
  const sprite = new T.Sprite(new T.SpriteMaterial({
    color, map: texture, transparent: true, blending: T.AdditiveBlending, depthWrite: false, toneMapped: false,
  }))
  sprite.name = name
  sprite.scale.setScalar(width)
  sprite.position.set(x,y,z)
  parent.add(sprite)
}

// Cornes striées dont chaque anneau suit la tangente de la courbe.
function horn(head,s) {
  const spine=new T.CatmullRomCurve3([
    [s*.081,.077,.02],[s*.189,.019,.045],[s*.307,.082,.09],
    [s*.32,.228,.067],[s*.268,.31,-.019],[s*.193,.368,-.097],
  ].map(v=>new T.Vector3(...v)))
  let last
  for(let i=0;i<=24;i++) {
    const t=i/24
    const center=spine.getPoint(t)
    const tangent=spine.getTangent(t)
    const u=tangent.clone().cross(new T.Vector3(0,0,1)).normalize()
    const v=tangent.clone().cross(u).normalize()
    const band=i===5||i===10||i===18
    const r=.092*(1-t)**.77*(band ? 1.21 : i%2 ? .9 : 1)
    const ring=[]
    for(let j=0;j<9;j++) {
      const a=j*PI*2/9
      ring.push(center.clone().addScaledVector(u,r*cos(a)).addScaledVector(v,r*sin(a)).toArray())
    }
    if(last) for(let j=0;j<9;j++) {
      const k=(j+1)%9
      const tint=band ? gilt : i%2 ? 0x5c4942 : t>.67 ? bone : 0x8b7967
      head.quad(last[j],last[k],ring[k],ring[j],tint)
    }
    last=ring
  }
}

function skull(part,x,y,z,r) {
  // Masque en os riveté sur la pièce d'armure.
  const at=(a,b,c)=>[x+r*a,y+r*b,z-r*c]
  part.bead(bone,x,y,z,r,.96*r,.6*r,8)
  for(const s of sides) {
    part.bead(voidBlack,...at(s*.4,-.11,.5),r*.33,r*.26,r*.1,5)
    part.point(bone,at(s*.83,.39,.32),at(s*.06,.016,.62),r*.16,r*.12,5)
    part.point(bone,at(s*.68,-.35,.33),at(s*.45,-1.04,.51),r*.21,.002,5)
    part.point(brass,at(s*.6,.42,.18),at(s*1.23,1.09,.37),r*.21,.002,5)
  }
  part.triangle(at(0,-.26,.63),at(-.17,-.55,.55),at(.17,-.55,.55),voidBlack)
  for(let i=-1;i<=1;i++) part.point(bone,at(i*.22,-.6,.44),at(i*.22,-1.09,.5),r*.12,r*.069,4)
}

function kiteShield(arm) {
  const shield=sculpt(arm,'shield',-.034,-.302,-.099)
  const outline = [[0,.371],[.168,.283],[.245,.352],[.266,.112],[.235,-.111],[.159,-.288],[0,-.521]]
  for(const s of sides) {
    for(let i=0;i<outline.length-1;i++) {
      const [x,y]=outline[i], [u,v]=outline[i+1]
      const contour=(x,y,scale,z)=>[s*x*scale,y*scale,z+.21*x]
      const a=contour(x,y,1,0), b=contour(u,v,1,0)
      const c=contour(x,y,.878,-.042), d=contour(u,v,.878,-.042)
      shield.quad(a,b,contour(u,v,1,.059),contour(x,y,1,.059),mail)
      shield.quad(a,c,d,b,steel)
      shield.point(brass,c,d,.009,.009)
      shield.point(rim,a,b,.006,.006)
      shield.triangle(c,d,[0,0,-.13],i%2===0 ? 0x41242a : mail)
      shield.triangle(a,b,[0,0,.084],leather)
      shield.bead(gilt,...c,.012,.012,.013,4)
    }
    for(let i=0;i<3;i++) {
      const y=.064-.074*i
      shield.point(steel,[0,y-.07,-.132],[s*(.208-.01*i),y+.102,-.047],.018,.005)
      shield.point(brass,[0,y-.075,-.144],[s*(.18-.01*i),y+.075,-.062],.008,.005)
    }
    shield.point(brass,[0,.24,-.09],[s*.117,.041,-.106],.014,.008)
    shield.point(brass,[s*.117,.041,-.106],[0,-.276,-.101],.008,.009)
  }
  shield.point(steel,[0,-.466,-.048],[0,.34,-.076],.016,.042)
  shield.bead(mail,0,.034,-.118,.122,.13,.049,8)
  skull(shield,0,.043,-.164,.078)
  shield.finish()
}

function mantle(chest, mage, lord) {
  const trim=mage ? rim : lord ? gilt : brass
  for(const s of sides) {
    if(mage) {
      // Longs pans superposés qui recouvrent les plaques du buste.
      for(let i=0;i<3;i++) {
        const x=.068+.043*i
        const p=[s*x,.534,-.142+.013*i]
        const q=[s*(x+.021),.39,-.181+.012*i]
        const r=[s*(x-.014),-.104,-.16+.009*i]
        const tip=[s*(.128+.052*i),-.731+.137*i,-.261+.018*i]
        const move=([x,y,z])=>[x+s*.054,y,z+.017]
        const tone=i===1 ? 0x303555 : night
        chest.quad(p,q,move(q),move(p),tone)
        chest.quad(q,r,move(r),move(q),tone)
        chest.triangle(r,tip,move(r),tone)
        chest.point(i===0 ? trim : steel,q,r,.004,.007,4)
        chest.point(i===0 ? trim : steel,r,tip,.007,.002,4)
      }
    } else {
      // Gorgerin de peau et de longues mèches de fourrure effilochées.
      const n=lord ? 41 : 20
      for(let i=0;i<n;i++) {
        const a=(i/n-.24)*PI, width=(lord ? .255 : .184)
        const x=s*(.18+width*.64*sin(a)),z=-.104+.105*sin(a*1.44)
        const y=.556+.038*cos(a*1.22)
        const h=(lord ? .185 : .107)*(.8+.31*cos(i*32.9))
        const peak=[x+s*h*.71,y+h*.53,z+h*.59]
        const tone=i%3===0 ? 0x72625a : i%3===1 ? 0x40332d : 0x534a44
        chest.triangle([x-.049,y,z],[x+.044,y-.01,z+.044],peak,tone)
        chest.triangle([x-.026,y+.014,z-.022],[x+.024,y+.025,z-.028],
          [x+s*h*.42,y-h*.59,z-.081],tone)
      }
    }
    // Chaîne en feston, attachée aux deux spalières.
    const point=t=>[s*(.063+t*.167),.351+t*.123-.053*sin(PI*t),-.194+t*.035]
    for(let i=0;i<11;i++) {
      const p=point(i/11),q=point((i+1)/11)
      chest.point(i%2 ? brass : trim,p,q,.008,.008,4)
      if(i%2===0) chest.bead(trim,...p,.01,.011,.012,4)
    }
  }
}

function build(kind) {
  const lord = kind === 'lord', mage = kind === 'mage'
  const armor = mage ? night : lord ? 0x493d3a : 0x645f61
  const trim = mage ? 0xae9181 : lord ? gilt : brass
  const fabric = mage ? 0x333d65 : lord ? 0x942424 : blood
  const ember = mage ? 0x65efff : 0xff4b14
  const root = new T.Group()
  const waist = sculpt(root, 'hips', 0,.89,0)
  waist.plate(mail,[[-.105,.155,.112],[.06,.146,.1],[.165,.121,.1]])
  waist.band(leather,.048,.174,.129,.087)
  for (const y of [.007,.086]) waist.band(trim,y,.178,.132,.012)
  waist.bead(trim,0,.04,-.135,.055,.055,.022,4)
  waist.bead(voidBlack,0,.04,-.153,.03,.03,.01,4)
  // Lames indépendantes de la braconnière. Ourlet irrégulier.
  for (let i=0; i<16; i++) {
    const a=i*PI/8, b=a+PI/8
    const length = (mage ? .76 : .195) + .064*sin(i*16) + .106*cos(a)**4
    const at = (t,h,r) => [r*sin(t),-h,-.8*r*cos(t)+h*.16]
    const r = mage ? .36 : .264
    const edge = at(a, length, r)
    const tip = at(b, length+.045, r)
    waist.quad(at(a,0,.164),at(b,0,.164),tip,edge,i%2 ? fabric : mage ? night : leather)
    waist.quad(edge,tip,at(b,length+.024,r+.002),at(a,length-.021,r+.002),i%3 ? trim : rust)
  }
  for (const s of sides) {
    // Étoffe brodée couvrant le devant de la cotte de mailles.
    const l = mage ? .83 : .42
    const a = [s*.076,.017,-.127], b = [s*.092,-l*.82,-.241]
    waist.quad([0,.018,-.136],a,b,[0,-l,-.247],fabric)
    waist.point(trim,a,b,.006,.008)
    waist.point(trim,b,[0,-l,-.25],.008,.007)
    waist.triangle([0,-l*.51,-.215],[s*.026,-l*.65,-.235],[0,-l*.815,-.26],trim)
  }
  waist.finish()
  const chest = sculpt(waist.mesh,'torso',0,.105,0)
  chest.plate(mage ? night : mail,[[0,.126,.102],[.27,.192,.122],[.49,.249,.129],[.575,.081,.089]])
  for (let i=0; i<3; i++) {
    const y = .088*i+.047, w=.165+i*.015
    chest.plate(armor, [[y,w,.132+i*.01,0,0,.035],[y+.088,w-.012,.121+i*.01,0,0,.028]])
    chest.band(trim,y,w+.002,.135+i*.01,.011,0,0,.035)
    for (const s of sides) {
      chest.point(mage ? trim : rim,[s*.137,y+.044,-.098],[s*.033,y+.001,-.134-i*.011],.008,.004)
      chest.bead(brass,s*.112,y+.031,-.112,.009,.009,.009,4)
    }
  }
  chest.plate(armor,[[.276,.186,.16,0,0,.058],[.404,.264,.179,0,0,.012],[.492,.232,.15],[.552,.118,.109]])
  chest.band(trim,.28,.191,.164,.024,0,0,.058)
  chest.plate(fabric,[[.46,.18,.129],[.537,.225,.149,0,0,.074],[.591,.13,.109]])
  chest.band(trim,.53,.228,.153,.017,0,0,.075)
  mantle(chest,mage,lord)
  for (const s of sides) {
    chest.point(trim,[0,.315,-.179],[.236*s,.493,-.08],.015,.005)
    chest.point(trim,[0,.31,-.179],[.065*s,.412,-.178],.008,.012)
    chest.point(trim,[.065*s,.412,-.178],[0,.478,-.162],.012,.007)
    for(let i=0; i<3; i++) {
      const a = [s*.079,.419-.026*i,-.177]
      const b = [s*(.21-.012*i),.47-.041*i,-.112]
      chest.point(rim,a,b,.011,.006)
      chest.bead(trim,...b,.012,.011,.012,4)
    }
  }
  chest.bead(trim,0,.4,-.178,.04,.068,.021,4)
  const coals = sculpt(chest.mesh,'sigil',0,.4,-.198,true)
  coals.bead(ember,0,0,0,.02,.042,.009,4)
  coals.bead(mage ? 0xb9ffff : 0xffb649,0,.003,-.008,.009,.028,.004,4)
  for(const s of sides) {
    if(lord) for(let i=0;i<3;i++) coals.triangle(
      [0,-.279+i*.089,.057-i*.011],[s*.132,-.234+i*.089,.096],[s*.012,-.268+i*.089,.052-i*.011],0x9f260e)
    if(mage) for(let i=0;i<4;i++) {
      const x=s*(.093+i*.013), y=-.16-i*.19
      coals.triangle([x,y,.012+i*-.023],[x+.012,y-.049,.012+i*-.023],[x-.009,y-.082,.012+i*-.023],0x3aa5cc)
    }
  }
  coals.finish()
  chest.finish()
  // Lambeaux de la cape attachés aux épaules.
  const cloak = sculpt(chest.mesh,'cloak',0,.512,.083)
  for (let i=0; i<12; i++) {
    const a=(i-6)/6,b=(i-5)/6
    const edge = (t,d) => [t*(.22+.18*d), -d, .03+.38*d-.08*t*t+.04*sin(t*31)]
    const h = (mage ? 1.26 : lord ? 1.08 : .74) + .19 * cos(i*28.5)
    cloak.quad(edge(a,0),edge(b,0),edge(b,.48),edge(a,.48),i%2 ? fabric : mage ? night : 0x46161d)
    cloak.quad(edge(a,.48),edge(b,.48),edge(b,h-.227),edge(a,h),i%2 ? fabric : mage ? night : 0x46161d)
  }
  cloak.finish()
  const head = sculpt(chest.mesh,'head',0,.698,-.051)
  // Mâchoire et orbites en creux sous le bord du heaume.
  head.bead(voidBlack,0,-.02,0,.125,.151,.119)
  if (!mage) {
    head.bead(lord ? mail : bone,0,-.01,-.045,.105,.114,.093)
    head.bead(voidBlack,0,-.07,-.101,.074,.044,.043)
    head.bead(lord ? steel : bone,0,-.131,-.079,.075,.037,.061)
    for(let i=-3; i<=3; i++) {
      const z = -.149+.002*i*i
      head.point(bone,[i*.016,-.057,z],[i*.016,-.087+.005*sin(i*8),z-.002],.01,.003,4)
      head.point(bone,[i*.015,-.12,z+.003],[i*.015,-.095+.009*cos(i*7),z],.011,.004,4)
    }
    head.bead(voidBlack,0,-.04,-.135,.018,.024,.008,4)
  }
  for (const s of sides) {
    head.bead(voidBlack,s*.057,.004,-.125,.052,.042,.025)
    head.point(mage ? night : armor,[s*.092,-.114,-.074],[s*.134,.062,-.034],.024,.042)
    head.point(trim,[s*.019,.019,-.159],[s*.135,.065,-.08],.014,.026)
    if (!mage) {
      head.point(bone,[s*.069,-.033,-.119],[s*.029,-.065,-.115],.025,.014)
      head.point(steel,[s*.104,.025,-.114],[s*.088,-.162,-.117],.026,.008)
      head.point(trim,[s*.095,.023,-.141],[s*.079,-.158,-.12],.009)
      head.point(bone,[s*.053,-.062,-.139],[s*.052,-.115,-.144],.011)
    }
  }
  if(mage) {
    head.plate(night,[[.002,.184,.213,0,.014,-.097],[.117,.154,.154,0,.023,-.054],[.185,.075,.075,0,.067],[.112,0,0,0,.225]])
    for(const s of sides) {
      head.point(trim,[0,.101,-.202],[s*.123,.034,-.137],.012,.013)
      head.point(night,[s*.137,.043,-.06],[s*.151,-.17,-.04],.074,.102)
      head.point(trim,[s*.11,.045,-.14],[s*.083,-.19,-.13],.014,.012)
      head.point(rim,[s*.142,.011,-.116],[s*.166,-.176,-.14],.008,.005)
      head.point(trim,[s*.126,.016,-.094],[s*.262,.22,.016],.042)
      head.point(armor,[s*.146,.015,-.071],[s*.239,.116,.069],.037)
    }
    head.bead(trim,0,.121,-.187,.026,.054,.01,4)
  } else {
    head.plate(armor,[[.024,.151,.16,0,0,.018],[.104,.135,.132],[.154,.067,.075],[.162,0,0]],12)
    head.band(trim,.034,.155,.167,.019,0,0,.018)
    head.point(trim,[0,.014,-.161],[0,.167,-.038],.014,.019)
    head.point(trim,[0,.017,-.172],[0,-.052,-.171],.016)
    for(let i=-3;i<=3;i++) {
      const x=.038*i
      const z=-.165+.0075*i*i
      head.bead(brass,x,.047,z,.009,.009,.008,4)
    }
    for(const s of sides) {
      if(lord) horn(head,s)
      head.point(armor,[s*.091,.079,-.089],[s*.154,lord ? .26 : .18,-.038],.041)
    }
    if(lord) {
      head.point(trim,[0,.08,-.13],[0,.315,-.063],.045)
      head.point(steel,[0,.063,-.164],[0,.26,-.088],.027)
      for(const s of sides) {
        head.point(trim,[s*.061,.092,-.11],[s*.073,.214,-.082],.027)
        head.point(steel,[s*.059,-.127,-.128],[s*.033,-.203,-.122],.028)
      }
    }
  }
  head.finish()
  const eyes = sculpt(head.mesh,'eyes',0,0,0,true)
  for (const s of sides) {
    eyes.triangle([s*.019,.005,-.154],[s*.098,.019,-.146],[s*.055,-.016,-.155],ember)
    eyes.bead(mage ? 0xeeffff : 0xffb368,s*.056,.001,-.156,.016,.008,.006,4)
    halo(head.mesh,'eye'+s,s*.056,.005,-.164,.31,ember)
  }
  eyes.finish()

  for (const s of sides) {
    const thigh = sculpt(waist.mesh,'leg'+s,s*.114,0,0)
    thigh.plate(leather,[[-.435,.072,.079],[-.182,.096,.103],[0,.082,.081]])
    thigh.band(trim,-.321,.09,.099,.025)
    thigh.finish()
    const shin = sculpt(thigh.mesh,'shin'+s,0,-.413,0)
    shin.plate(armor,[[-.372,.062,.069],[-.137,.087,.094],[-.03,.069,.082]])
    for(const y of [-.112,-.301]) shin.band(trim,y,.086,.091,.022)
    shin.bead(steel,0,0,-.05,.093,.109,.067,6)
    shin.point(trim,[0,-.097,-.087],[0,.076,-.105],.01,.012)
    shin.point(rim,[0,-.098,-.092],[0,-.37,-.079],.012,.009)
    shin.point(trim,[s*.061,0,-.068],[s*.15,.052,-.102],.027)
    if(lord) skull(shin,0,.014,-.114,.054)
    shin.plate(mail,[[-.462,.012,.01,0,-.042],[-.46,.088,.156,0,-.05],[-.391,.086,.145,0,-.052],[-.341,.067,.076]])
    shin.band(rim,-.441,.089,.157,.015,0,-.05)
    for(let i=0; i<3; i++) shin.band(steel,-.411+i*.017,.087,.143-i*.018,.012,0,-.051)
    shin.finish()

    const shoulder=sculpt(chest.mesh,'arm'+s,s*.258,.465,.008)
    shoulder.plate(mage ? night : mail,[[-.324,.068,.067],[-.033,.097,.09],[.046,.062,.062]])
    const p = lord ? .233 : mage ? .126 : .179
    for (let i=0; i<2; i++) {
      const r=p*(i ? 1 : .84), y=i*.079-.12
      shoulder.plate(armor,[[y,r,r*.95],[y+.059,r*.96,r*.96],[y+.146,r*.58,r*.59],[y+.177,.001,.001]],8)
      shoulder.band(trim,y+.004,r+.003,r*.97,.021)
      shoulder.band(rim,y+.024,r+.002,r*.963,.006)
    }
    for(let i=-1; i<=1; i++) {
      const end = (lord ? .357 : .221)-.049*Math.abs(i)
      shoulder.point(i===0 ? trim : steel,[s*p*.49,.044,i*p*.52],[s*end,end*.8,i*end*.74],p*.223)
      shoulder.bead(trim, i*.078, .013, -p*(i===0 ? .97 : .77),.017)
    }
    if(lord) {
      shoulder.point(steel,[s*.036,.091,.015],[s*.114,.314,.14],.059)
      shoulder.point(trim,[s*.062,.087,.081],[s*.226,.192,.244],.053)
      skull(shoulder,s*.041,.041,-p*.952,.067)
    }
    if(mage) {
      shoulder.point(steel,[s*.059,.034,.04],[s*.231,.33,.148],.056)
      shoulder.point(trim,[s*.082,.011,-.026],[s*.303,.19,.024],.029)
    }
    shoulder.finish()
    const arm = sculpt(shoulder.mesh,'fore'+s,0,-.318,0)
    arm.bead(armor,0,0,0,.078,.089,.08)
    arm.plate(mage ? fabric : steel,[[-.282,.056,.062],[-.064,.093,.095],[.024,.078,.079]])
    arm.band(trim,-.059,.099,.103)
    arm.band(trim,-.249,.065,.069)
    arm.point(rim,[s*.083,-.03,-.018],[s*.053,-.233,-.026],.021,.014)
    arm.point(steel,[s*.071,-.085,-.018],[s*.144,.014,-.026],.029)
    arm.point(steel,[s*.066,-.135,-.018],[s*.126,-.047,-.024],.022)
    if(mage) arm.triangle([0,-.24,.043],[0,.02,.01],[0,-.47,.45],night)
    const casting=mage&&s<0
    arm.bead(mage ? bone : mail,0,-.309,-.005,.063,.073,.063)
    for(let i=0; i<4; i++) {
      const y = -.263-i*.031
      const x = s*(.054+.012*sin(i))
      if(casting) {
        const a=i*1.31-.24
        const knuckle=[cos(a)*.057,-.333,sin(a)*.064]
        const finger=[cos(a)*.092,-.395,sin(a)*.092]
        arm.point(bone,knuckle,finger,.014,.011)
        arm.point(bone,finger,[cos(a)*.071,-.462,sin(a)*.074],.011)
      } else {
        const knuckle=[x,y,-.053]
        const finger=[s*.022,y-.008,-.086]
        arm.point(mage ? bone : steel,[s*.047,y,.021],knuckle,.017,.019,5)
        arm.point(mage ? bone : rim,knuckle,finger,.019,.014,5)
        arm.point(mage ? bone : steel,finger,[-s*.037,y,-.066],.014,.012,5)
        if(lord) arm.point(gilt,knuckle,[s*.124,y+.017,-.089],.016,.002,5)
      }
    }
    arm.point(mage ? bone : armor,[-s*.049,-.284,.014],[-s*.067,-.318,-.058],.028,.022,5)
    arm.point(mage ? bone : rim,[-s*.067,-.318,-.058],[-s*.028,-.325,-.085],.022,.009,5)
    arm.finish()
    if(!lord&&!mage&&s===-1) kiteShield(arm.mesh)
  }

  const weapon = sculpt(root.getObjectByName('fore1'),'weapon',0,-.31,-.02)
  const gem = sculpt(weapon.mesh,'gem',0,0,0,true)
  const bottom = mage ? -1.04 : lord ? -.455 : -.232
  const top = mage ? .851 : lord ? .883 : .173
  weapon.band(leather,(top+bottom)*.5,.031,.031,top-bottom)
  weapon.bead(trim,0,bottom,0,.053,.076,.053)
  for(const y of [bottom+.065, -.12,.103,top-.1,top]) weapon.band(trim,y,.039,.039,.027)
  if(mage) {
    for(const s of sides) {
      weapon.plate(trim,[[top-.08,.028,.036],[top+.03,.033,.032,s*.113],
        [top+.13,.027,.029,s*.151],[top+.30,0,0,s*.117]],6)
      weapon.point(steel,[0,.74,0],[s*.21,.92,0],.035)
      for(let i=0; i<9; i++) {
        const a=PI*i/4
        weapon.point(brass,[.038*cos(a),.189+i*.057,s*.038*sin(a)],
          [.038*cos(a+.785),.246+i*.057,s*.038*sin(a+.785)],.006,.007,4)
      }
      weapon.point(trim,[s*.109,.918,-.012],[s*.215,1.13,.013],.024)
      gem.triangle([s*.026,1.124,-.008],[s*.086,1.163,-.014],[s*.094,1.328,0],0x2695bf)
    }
    gem.plate(0x7afaff,[[.881,0],[1,.066],[1.203,0]],6)
    gem.plate(0x2bb3ca,[[.97,.035,.056,.041,0],[1.122,.023,.018,.063,0],[1.283,0,0,-.03,0]],5)
    halo(weapon.mesh,'flame',0,1.032,0,.71,0x27efff)
    const spell=sculpt(root.getObjectByName('fore-1'),'spell',0,-.474,0,true)
    spell.bead(0x9dfaff,0,0,0,.041,.083,.044,6)
    for(let i=0;i<12;i++) {
      const a=i*PI/6
      const point=(theta,r,y)=>[cos(theta)*r,y,sin(theta)*r]
      spell.quad(point(a,.15,0),point(a+.46,.15,0),point(a+.46,.158,0),point(a,.158,0),0x359abc)
      spell.triangle(point(a,.146,.022),point(a+.16,.126,-.012),point(a+.05,.15,-.073),0x39ceef)
    }
    spell.finish()
    halo(spell.mesh,'grip',0,0,0,.46,0x37d7ff)
  } else if (lord) {
    weapon.point(trim,[0,.84,0],[0,1.216,0],.089)
    for(const s of sides) {
      const outline = [[.026,.739],[.234,.593],[.341,.46],[.469,.69],[.509,.921],[.385,1.15],[.266,1.006],[.023,.923]]
      for(let i=0; i<outline.length-1; i++) {
        const [x,y] = outline[i], [u,v] = outline[i+1]
        const a=[s*x,y,0], b=[s*u,v,0]
        for(const face of sides) {
          const c=[s*x*.933,.851+(y-.851)*.935,face*.017]
          const d=[s*u*.933,.851+(v-.851)*.935,face*.017]
          if(i>=2 && i<=4) gem.quad(a,b,d,c,0xd4480c)
          else weapon.quad(a,b,d,c,trim)
          weapon.triangle(c,d,[s*.184,.833,face*.077],i>=2 && i<=4 ? steel : mail)
          if(i>=2 && i<=4) {
            weapon.point(trim,[s*x*.76,.851+(y-.851)*.76,face*.057],[s*u*.76,.851+(v-.851)*.76,face*.057],.008,.008)
            weapon.point(trim,[s*.184,.833,face*.077],c,.012,.002)
            // Gravure inscrite dans le plan de chaque biseau de la hache.
            const center=[s*.184,.833,face*.077]
            const mark=(t,k)=>c.map((v,j)=>center[j]*(1-k)+k*(v*(1-t)+d[j]*t)+(j===2 ? face*.002 : 0))
            for(const t of [.31,.69]) {
              gem.triangle(mark(t-.113,.54),mark(t,.343),mark(t+.113,.54),ember)
              gem.triangle(mark(t-.089,.562),mark(t,.656),mark(t+.089,.562),0xcf3708)
            }
          }
        }
      }
    }
    weapon.bead(trim,0,.843,0,.112,.143,.114,4)
    for (const f of sides) {
      weapon.point(trim,[0,.652,f*.03],[0,1.121,f*.03],.019,.035)
      for(const s of sides) {
        weapon.point(trim,[0,.648,f*.044],[s*.154,.841,f*.079],.009,.014)
        weapon.point(trim,[0,1.041,f*.044],[s*.154,.841,f*.079],.009,.014)
      }
    }
    gem.bead(ember,0,.843,0,.062,.09,.13,4)
    for (const s of sides) {
      weapon.point(steel,[s*.057,.667,0],[s*.179,.45,0],.043)
      gem.bead(0xff961b,0,.843,s*.129,.026,.047,.011,4)
    }
    halo(weapon.mesh,'brand',0,.854,-.134,.44,0xe7430d)
  } else {
    for (const s of sides) {
      weapon.point(brass,[0,.163,0],[s*.17,.13,0],.047,.022)
      weapon.point(rim,[s*.17,.13,0],[s*.217,.24,0],.027)
      for (const f of sides) {
        weapon.quad([0,.182,f*.029],[s*.068,.182,0],[s*.046,.891,0],[0,.904,f*.014],f*s > 0 ? rim : 0x6c727b)
        weapon.triangle([0,.904,f*.014],[s*.046,.891,0],[0,1.091,0],rim)
        gem.triangle([0,.21,f*.033],[s*.008,.21,f*.03],[0,.692,f*.025],0xc93511)
        for(let i=0;i<6;i++) {
          const y=.246+i*.078
          gem.triangle([0,y,f*.034],[s*.031,y+.037,f*.021],[.004*s,y+.018,f*.033],0xda4013)
        }
      }
      weapon.point(steel,[s*.041,.195,0],[s*.107,.338,0],.029)
    }
    weapon.bead(trim,0,.168,0,.06,.058,.051,4)
    gem.bead(ember,0,.168,-.043,.024,.028,.017,4)
  }
  weapon.finish()
  gem.finish()
  return root
}

const smooth = (a,b,v) => T.MathUtils.smoothstep(v,a,b)

/** Le contrôleur applique sa position et son orientation au groupe racine. */
export function createFoe(kind) {
  if (!templates.has(kind)) templates.set(kind,build(kind))
  const root = templates.get(kind).clone()
  const lord = kind === 'lord', mage = kind === 'mage'
  const surface = bodyMaterial.clone()
  surface.onBeforeCompile = forgedSteel
  const bones = {}
  root.traverse(obj => {
    if (obj.material === bodyMaterial) obj.material = surface
    bones[obj.name] = obj
  })
  const {hips, torso, head, cloak, weapon, gem, flame} = bones
  const gripQ = new T.Quaternion(), gripEuler = new T.Euler()
  // Maintenir l'écu ou le bâton dans le repère du buste quand le coude se plie.
  function orient(item,arm,fore,x,y,z) {
    gripQ.copy(arm.quaternion).multiply(fore.quaternion).invert()
    item.quaternion.setFromEuler(gripEuler.set(x,y,z)).premultiply(gripQ)
  }
  const limbs = sides.map(s => ({
    s, leg:bones['leg'+s], shin:bones['shin'+s], arm:bones['arm'+s], fore:bones['fore'+s],
  }))
  if (lord) {
    hips.scale.set(1.24,1,1.14)
    for (const {s,leg} of limbs) {
      leg.position.x=s*.128
      leg.scale.set(1.17,1,1.12)
    }
  }
  root.scale.setScalar(lord ? 1.57 : mage ? .99 : 1.03)
  let time = Math.random() * 30, stride = time, gait = 0
  function update(dt, {speed=0,attack=0,hit=0,dead=0,action} = {}) {
    time += dt
    stride += dt*(lord ? 7.7 : 8.7)*(.53+.47*speed)
    if (gait!==speed) gait = Math.abs(gait-speed)<.001 ? speed : T.MathUtils.damp(gait,speed,24,dt)
    const walk = gait * (1-dead)
    const swing = sin(stride)*walk
    // La lame traverse l'axe à 65 %. Le sort et le choc y terminent leur course.
    const shock = lord && action==='shock'
    const slash = lord && !shock
    const direct = mage || shock
    const ready = smooth(0,.34,attack)
    const release = smooth(.49,direct ? .65 : .70,attack)
    const hold = 1-smooth(direct ? .71 : .76,1,attack)
    const wind = ready*(1-release)
    const strike = (direct ? release : smooth(.525,.737,attack))*hold
    const sweep = wind - strike
    const focus = ready*hold
    const breath = sin(time*2.5)*(1-focus)
    const fall = smooth(.08,.9,dead)
    const flash = hit*(1-dead)
    const flinch = flash*(1-.8*focus)
    const pulse=1+.081*sin(time*6.1)+.051*cos(time*13.7)+wind*.62
    for(const s of sides) bones['eye'+s].scale.set(.38,.269,.3).multiplyScalar(pulse*(1-fall))
    // Reculer le bassin en pliant les deux genoux pour garder les pointes au sol.
    const bend = mage ? 0 : shock ? .12*wind+.56*strike : (lord ? .47 : .31)*wind+.28*strike
    hips.position.z=(lord ? .17 : .24)*bend
    hips.rotation.set(1.49*fall,.07*swing+.315*fall,.026*swing+.19*fall)
    const lean = (slash ? -.13 : .19)*wind - (shock ? .6 : mage ? .15 : .41)*strike
    const twist = mage ? .1*wind-.32*strike : shock ? -.12*sweep : lord ? -.98*wind+.9*strike : -.55*sweep
    torso.rotation.set((mage ? -.042 : -.164)-.133*walk+.31*flinch+lean,
      twist+.108*swing, .026*breath+.16*flinch+(slash ? -.16 : .08)*wind)
    head.rotation.set(-torso.rotation.x*.63+.04*breath+.37*flinch,
      -torso.rotation.y*.74+.049*sin(time*1.03),-.1*flinch+.032*breath)
    cloak.rotation.set(-.05-.28*walk+.052*sin(time*3.2),.124*sin(time*2.7),.035*sin(time*4.4))
    let stanceHeight=0
    const spread=.292+.084*breath+.63*flinch+.29*fall
    for (const {s, leg, shin, arm, fore} of limbs) {
      const step = s * swing
      const lift = mage ? 0 : Math.max(0,s*cos(stride))*walk
      leg.rotation.set(mage ? -.15+.084*step-.135*wind : .13+.51*step+bend+.49*lift,
        0,s*(lord ? .176+.028*bend : .126+.018*bend))
      shin.rotation.x = -.248 - 1.034*lift - 1.32*bend
      if (!mage) {
        // La semelle s'appuie alternativement sur la pointe et le talon.
        const pitch=leg.rotation.x+shin.rotation.x
        const contact=.413*cos(leg.rotation.x)+.46*cos(pitch)+Math.max(-.2*sin(pitch),.092*sin(pitch))
        stanceHeight=Math.max(stanceHeight,contact*cos(leg.rotation.z))
      }
      const reach=.23-.246*step+.27*flinch
      const elbow=.402+.12*step
      if (mage) {
        // Ouverture en V puis projection de la paume dans l'axe du tir.
        if (s>0) {
          arm.rotation.set(reach+.89*wind+.12*strike,-.152-.27*wind,spread+.14+.58*wind+.28*strike)
          fore.rotation.set(elbow+.78+.13*wind,0,-.08)
          orient(weapon,arm,fore,-torso.rotation.x-.109-.34*strike,0,-.08-.19*wind)
        } else {
          arm.rotation.set(reach+.18+.84*wind+1.13*strike,.065,-spread-.249-.54*wind+.45*strike)
          fore.rotation.set(elbow+1.03+.48*wind-1.02*strike,0,.08)
        }
      } else if (s<0) {
        if (lord) {
          arm.rotation.set(reach+.26+.082*breath+(shock ? 1.67 : .46)*wind-.62*strike,.065,-spread-.53*wind)
          fore.rotation.set(elbow+.36+.25*wind-.189*strike,0,.08)
        } else {
          arm.rotation.set(reach+.33+.24*wind-.62*strike,.065,-spread+.17+.08*wind)
          fore.rotation.set(elbow+.58+.36*wind+.18*strike,0,.08)
          orient(bones.shield,arm,fore,.142+.14*flinch,.24+.21*sweep,-.061+.196*wind-.21*fall)
        }
      } else if (shock) {
        // Le seigneur brandit la hache au-dessus des cornes avant de la rabattre.
        arm.rotation.set(reach+2.04*wind+1.03*strike,-.152+.19*strike,spread+.12*wind)
        fore.rotation.set(elbow+.46*wind-.16*strike,0,-.08)
        weapon.rotation.set(-2.49-.32*wind-.46*strike,.44-.32*wind,-.32+.39*wind+.32*strike+.07*breath)
      } else {
        // Épée haute derrière l'écu, ou hache déportée pour un large balayage.
        arm.rotation.set(reach+(lord ? .62 : 1.81)*wind+(lord ? 1.37 : 1.01)*strike,
          -.152+.39*strike,spread+(lord ? .89 : .11)*wind)
        fore.rotation.set(elbow+(lord ? .15 : .52)*wind-.181*strike,0,-.08)
        weapon.rotation.set(-2.49+(lord ? -.46 : .196)*wind-.423*strike-1.46*fall,
          .44+(lord ? -.97 : .27)*wind,-.32+.53*strike+.07*breath)
      }
    }
    if (lord) stanceHeight+=.005+.035*bend // Bottes plus longues sous les grèves du seigneur.
    hips.position.y = (mage ? .972+.032*breath+.15*wind : stanceHeight+.005+.003*breath)-.68*fall
    surface.emissive.setRGB(.49*flash,.096*flash,.021*flash)
    if (mage) {
      gem.rotation.y = time * 2.8
      gem.scale.y = 1+.021*sin(time*8)
      flame.scale.setScalar(.77+.09*sin(time*7)+.55*wind)
      bones.spell.rotation.y=time*2.35
      bones.spell.rotation.x=.42+.21*sin(time*2.7)
      bones.spell.scale.setScalar((.86+.1*breath+wind*.93)*(1-fall))
    } else if(lord) {
      bones.brand.scale.setScalar(.53*pulse)
    }
    root.visible = dead < 1
  }
  update(0)
  return {root, update}
}
