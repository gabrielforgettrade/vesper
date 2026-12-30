import * as T from 'three'
import {asset} from './assets.js'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {floorY, zones, pillars, braziers, crypt} from './terrain.js'
import {createCryptLighting} from './lighting.js'

const {PI, sin, cos, abs, max, min}=Math, tau=2*PI, vec=(...a)=>new T.Vector3(...a)
function canvasTexture(w,h,draw) {
  const canvas=document.createElement('canvas')
  canvas.width=w;canvas.height=h
  draw(canvas.getContext('2d'),w,h)
  const t=new T.CanvasTexture(canvas)
  t.colorSpace=T.SRGBColorSpace
  return t
}
export function haloTexture(){
  return canvasTexture(128,128,ctx=>{
    const g=ctx.createRadialGradient(64,64,0,64,64,64)
    for(const [p,a] of [[0,1],[.1,.68],[.23,.34],[.45,.12],[.7,.04],[1,0]])g.addColorStop(p,'rgba(255,255,255,'+a+')')
    ctx.fillStyle=g;ctx.fillRect(0,0,128,128)
  })
}

// La caméra libre connaît déjà les piliers. Raccourcir aussi sa perche
// quand un mur de la crypte s'interpose entre elle et les épaules du héros.
function cryptCamera(){
  const {entry,start,end,z,passage,half}=crypt
  const walls=[],ray=new T.Ray(),hit=vec()
  function wall(x1,x2,z1,z2){
    walls.push(new T.Box3(vec(x1,-1,z+z1),vec(x2,12,z+z2)))
  }
  wall(end,end+1,-half,half)
  wall(entry,start,passage,half)
  wall(entry,start,-half,-passage)
  wall(start,end+1,half,half+1)
  wall(start,end+1,-half-1,-half)
  return (camera,p)=>{
    const eye=camera.position
    if(max(eye.x,p.x)<entry-.4)return
    ray.origin.set(p.x,p.y+1.17,p.z)
    ray.direction.subVectors(eye,ray.origin).normalize()
    let distance=ray.origin.distanceTo(eye)
    for(const box of walls){
      if(ray.intersectBox(box,hit))distance=min(distance,ray.origin.distanceTo(hit)-.28)
    }
    const height=eye.y
    ray.at(distance,eye)
    const d=Math.hypot(eye.x-p.x,eye.z-p.z)
    // Les nervures de la voûte descendent vers les piédroits.
    const ceiling=eye.x<entry-.4 || eye.x>start+.4 ? 7.1 : 5.1-abs(eye.z-z)
    eye.y=min(max(3,ceiling),max(height,p.y+4.1-d))
    camera.rotation.x=-Math.atan2(eye.y-ray.origin.y,d)+.113
    camera.updateMatrixWorld()
  }
}

// Rose des Veilleurs, reprise dans le dallage et le vitrail du mur oriental.
function roseWindow(){
  return canvasTexture(512,512,c=>{
    c.translate(256,256)
    const glass=c.createRadialGradient(0,0,8,0,0,247)
    glass.addColorStop(0,'#eeffff');glass.addColorStop(.36,'#63d6ff')
    glass.addColorStop(.76,'#2363a9');glass.addColorStop(1,'#142244')
    c.fillStyle=glass;c.fillRect(-256,-256,512,512)
    function ring(r,w,color){
      c.lineWidth=w;c.strokeStyle=color
      c.beginPath();c.arc(0,0,r,0,tau);c.stroke()
    }
    for(let i=0;i<16;i++){
      c.rotate(PI/8)
      c.strokeStyle='#10162c';c.lineWidth=7
      c.beginPath();c.moveTo(0,55)
      c.quadraticCurveTo(-73,151,0,206)
      c.quadraticCurveTo(73,151,0,55);c.stroke()
      c.fillStyle=i%2?'#8de9ff':'#ffe197'
      c.beginPath();c.arc(0,222,10,0,tau);c.fill()
      c.beginPath();c.moveTo(0,116);c.lineTo(-14,151);c.lineTo(0,179);c.lineTo(14,151);c.closePath();c.fill()
    }
    for(const r of [54,98,205,241]){
      ring(r,13,'#121a2e');ring(r,3,'#ffd794')
    }
    c.beginPath()
    for(let i=0;i<8;i++){
      const r=i%2?32:189
      c.lineTo(r*cos(i*PI/4),r*sin(i*PI/4))
    }
    c.closePath();c.strokeStyle='#15213d';c.lineWidth=12;c.stroke()
    c.fillStyle='#fff5ca';c.fill()
  })
}

export function createWorld(scene,loader) {
  let seed=239441
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
  const range=(a,b)=>a+(b-a)*rand()
  const glow=haloTexture()
  const adjustCamera=cryptCamera()
  const lightCrypt=createCryptLighting(scene)
  const skyTex=loader.load(asset('/vallee.png'))
  skyTex.colorSpace=T.SRGBColorSpace
  // Projection cylindrique au centre, prolongée par les montagnes latérales.
  const sky=new T.Mesh(new T.SphereGeometry(85,64,32),new T.ShaderMaterial({
    side:T.BackSide,depthWrite:false,uniforms:{sky:{value:skyTex}},
    vertexShader:`varying vec3 d; void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`varying vec3 d; uniform sampler2D sky;
    void main(){
      vec3 dir=normalize(d);
      float angle=atan(dir.x,-dir.z);
      float a=abs(angle);
      float u=a<.65 ? a*.766 : .498 - abs(sin((a-.65)*1.26091))*.14;
      float h=asin(dir.y);
      float v=.404 + h*1.75;
      vec3 c=texture2D(sky,vec2(.5+sign(angle)*u,clamp(v,.001,.999))).rgb;
      c=mix(c,vec3(.009,.022,.041),smoothstep(.832,.999,v));
      c=mix(c,vec3(.088,.165,.22),1.-smoothstep(-.05,.17,v));
      gl_FragColor=vec4(c,1.);
      #include <colorspace_fragment>
    }`
  }))
  sky.renderOrder=10
  scene.add(sky)
  scene.fog=new T.FogExp2(0x395773,.029)
  const moon=new T.DirectionalLight(0xc3edff,2.4)
  moon.position.set(-16,22,-16);scene.add(moon,moon.target)
  moon.castShadow=true
  Object.assign(moon.shadow.camera,{left:-20,right:20,top:20,bottom:-20,near:1,far:75})
  moon.shadow.mapSize.set(1536,1536);moon.shadow.bias=-.00032;moon.shadow.normalBias=.026
  scene.add(new T.HemisphereLight(0xbad8ff,0x605a62,1.45))
  const rim=new T.DirectionalLight(0xffb680,.56)
  rim.position.set(8,5,3);scene.add(rim)
  function surface(name,color,roughness,ns) {
    const tex=s=>{
      const t=loader.load(asset('/pierre/'+name+s+'.jpg'))
      t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=4
      if(!s)t.colorSpace=T.SRGBColorSpace
      return t
    }
    return new T.MeshStandardMaterial({color,map:tex(''),normalMap:tex('_nor_gl'),normalScale:new T.Vector2(ns,ns),roughnessMap:tex('_rough'),roughness,vertexColors:true})
  }
  const floor=surface('cobblestone_floor_03',0x95a1ad,.57,.98)
  const stone=surface('castle_brick_01',0x727984,.95,1)
  const slate=surface('dark_rock_02',0xbfc5cb,.82,.7)
  const plain=new T.MeshStandardMaterial({vertexColors:true,roughness:.78})
  const iron=new T.MeshStandardMaterial({vertexColors:true,roughness:.38,metalness:.55})
  const batches=new Map()
  const box=new T.BoxGeometry(), yAxis=vec(0,1,0)
  function add(g,mat,x,y,z,w,h,d,color=0xffffff,rot=null,uv=0){
    g=g.index?g.toNonIndexed():g.clone()
    g.scale(w,h,d)
    const p=g.attributes.position, n=g.attributes.normal, u=g.attributes.uv
    const colors=new Float32Array(3*p.count), col=new T.Color(color).multiplyScalar(range(.72,1.04))
    const du=rand(),dv=rand()
    for(let i=0;i<p.count;i++){
      col.toArray(colors,i*3)
      if(uv){
        const side=abs(n.getX(i))>.7,top=abs(n.getY(i))>.7
        u.setXY(i,(side?p.getZ(i):p.getX(i))/uv+du,(top?-p.getZ(i):p.getY(i))/uv+dv)
      }
    }
    if(rot)g.applyQuaternion(rot.isQuaternion?rot:new T.Quaternion().setFromEuler(new T.Euler(...rot)))
    g.translate(x,y,z)
    g.setAttribute('color',new T.BufferAttribute(colors,3))
    if(!batches.has(mat))batches.set(mat,[])
    batches.get(mat).push(g)
  }
  function block(x,y,z,w,h,d,mat=slate,rot=null,c=0xffffff){
    add(box,mat,x,y,z,w,h,d,c,rot,mat===stone?3.4:mat===floor?3.55:1.95)
  }
  function shaft(x,y,z,rt,rb,h,mat=slate,c=0xffffff,sides=8){
    add(new T.CylinderGeometry(rt,rb,h,sides),mat,x,y+h/2,z,1,1,1,c,[0,PI/sides,0],mat===slate?2:0)
  }
  function twig(a,b,r1,r2,mat=plain,c=0x302527,n=6){
    const dir=b.clone().sub(a), q=new T.Quaternion().setFromUnitVectors(yAxis,dir.clone().normalize())
    add(new T.CylinderGeometry(r2,r1,dir.length(),n),mat,(a.x+b.x)/2,(a.y+b.y)/2,(a.z+b.z)/2,1,1,1,c,q)
  }
  function spire(x,y,z,s){
    shaft(x,y,z,.52*s,.66*s,2.7*s,stone)
    shaft(x,y+2.6*s,z,.68*s,.58*s,.5*s)
    shaft(x,y+3.1*s,z,.015,.59*s,2.8*s)
    for(let i=0;i<5;i++)shaft(x+.57*s*cos(i*tau/5),y+3*s,z+.57*s*sin(i*tau/5),0,.12*s,1*s)
  }
  for(const z of zones){
    if(z===zones[2])continue
    const c=(z.lo+z.hi)/2
    block(0,floorY(c)-.35,c,z.w*2+.35,.7,z.hi-z.lo,floor)
    block(0,floorY(c)-5,c,z.w*2,9.4,z.hi-z.lo,stone)
  }
  for(let i=0;i<14;i++){
    const z=-9.5-(i+.5)*6/14
    block(0,floorY(z)-.14,z,9.9,.42,.44,slate,null,0xe0e6ee)
    block(0,floorY(z)+.055,z+.2,9.92,.05,.065,plain,null,0x787779)
  }
  const rockGeo=new T.DodecahedronGeometry(1,0)
  function rock(x,y,z,w,h=w,d=w,c=0x3f4246){
    add(rockGeo,plain,x,y,z,w,h,d,c,[range(-.45,.45),range(-2,2),range(-.3,.3)])
  }
  function parapet(x,z,count,dx,dz){
    for(let i=0;i<count;i++){
      const X=x+dx*i,Z=z+dz*i,w=dx?.95:.72,d=dz?.95:.72
      // Conserver la graine du reste du décor en abaissant ces assises sous le seuil.
      const f=X>crypt.entry-.1 && abs(Z-crypt.z)<crypt.half ? -3 : floorY(Z)
      const h=rand()<.11?range(.27,.65):.92
      block(X,f+h/2-.25,Z,w+.06,h+.35,d+.06,stone)
      block(X,f+h-.02,Z,w+.17,.19,d+.17,slate,[range(-.05,.05),0,0])
      if(i%2===0&&h>.8) {
        block(X,f+h+.36,Z,w-.06,.57,d-.06,stone)
        block(X,f+h+.68,Z,w+.04,.1,d+.04)
      }
    }
  }
  function tree(x,y,z,size){
    function grow(start,turn,tilt,l,r,depth){
      const dir=vec(sin(tilt)*cos(turn),cos(tilt),sin(tilt)*sin(turn))
      const end=start.clone().addScaledVector(dir,l)
      twig(start,end,r,r*.65,plain,0x1b191c)
      if(depth<=0)return
      grow(end,turn+range(-1.1,1.1),tilt+range(-.47,.4),l*range(.66,.9),r*.65,depth-1)
      if(depth>1||rand()>.3)grow(end,turn+range(.55,2.6),tilt+range(.21,.82),l*.71,r*.49,depth-1)
    }
    grow(vec(x,y-.4,z),rand()*tau,.15,size*.34,size*.047,6)
  }
  function arch(x,y,z,r,height,dir=1,broken=false) {
    for(const s of [-1,1]){
      const count=broken?Math.floor(range(2,8)):10
      for(let j=0;j<count;j++){
        const f=(j+.5)/10,a=f*1.15,rr=r/(1-cos(1.15))
        const off=s*(r-rr*(1-cos(a)))
        const b=y+height+rr*sin(a)*(dir?1:.52)
        block(x+off*dir,b,z+off*(1-dir),dir?.64:1.02,rr*(dir?.118:.089),dir?1.02:.64,stone,[s*(1-dir)*-a,0,s*dir*a])
        block(x+(off-s*cos(a)*.33)*dir,b-sin(a)*.33,z+(off-s*cos(a)*.33)*(1-dir),dir?.22:1.16,rr*(dir?.118:.089),dir?1.16:.22,slate,[s*(1-dir)*-a,0,s*dir*a])
      }
    }
  }
  function buildCrypt(){
    const {entry,start,end,z,half,passage}=crypt
    const middle=(start+end)/2, span=end-start, bronze=0xdba957
    const light=new T.MeshBasicMaterial({vertexColors:true})
    const sides=[-1,1]
    // Sol d'un seul tenant avec la cour. Sa dalle dépasse déjà de 17,5 cm.
    const join=entry+.175
    block((start+join)/2,-.35,z,start-join,.7,2*passage,floor,null,0xa0b3cb)
    block(middle,-.35,z,span,.7,2*half,floor,null,0xa6b7c8)
    block((end+entry)/2,-5,z,end-entry,9.4,2*half,stone)
    for(const s of sides){
      const track=z+s*(passage-.82)
      block(entry+.5,.003,track,9,.012,.28,slate)
      block(entry+.5,.011,track,9,.012,.052,iron,null,bronze)
      for(let i=-3;i<=4;i++)
        block(entry+i,.012,track,.15,.012,.15,iron,[0,PI/4,0],bronze)
    }
    shaft(middle,0,z,2.22,2.22,.011,slate,0x526277,48)
    for(const r of [2.12,1.96,1.07])
      add(new T.RingGeometry(r-.046,r,64),iron,middle,.015,z,1,1,1,bronze,[-PI/2,0,0])
    for(let i=0;i<8;i++){
      const a=i*PI/4, l=i%2?1:1.85
      add(new T.ConeGeometry(.31,l,4),iron,middle+l/2*cos(a),.016,z+l/2*sin(a),1,1,.032,bronze,[-PI/2,0,-a-PI/2])
    }

    // Profil de l'ogive dans le plan (z,y). Les claveaux suivent exactement
    // l'intrados du passage, du premier piédroit à la clef.
    function masonry(x,depth,points,mat,color){
      const shape=new T.Shape(points.map(([u,v])=>new T.Vector2(u,v)))
      const g=new T.ExtrudeGeometry(shape,{depth,bevelEnabled:false})
      add(g,mat,x+depth/2,0,z,1,1,1,color,[0,-PI/2,0],3)
    }
    function curve(s,t,pad=0){
      return [s*(passage+pad)*(1-t*t),2.7+t*(2.64+pad)]
    }
    const vault=[[-passage,6.45],[passage,6.45]]
    for(let i=0;i<=20;i++)vault.push(curve(i<10?1:-1,1-abs(i-10)/10))
    masonry((entry+start)/2,start-entry,vault,stone,0xb6bfcd)
    for(const s of sides){
      const jamb=z+s*(passage+.38)
      block((entry+start)/2,3,z+s*(half+passage)/2,start-entry,6.9,half-passage,stone)
      for(const x of [entry,start]){
        block(x,1.43,jamb,.46,2.86,.75,slate)
        for(const y of [.22,.48,2.5,2.72])block(x,y,jamb,.68,.17,.92,slate)
        shaft(x,0,jamb,.29,.31,2.65,slate)
        for(const y of [.6,2.39,2.8])shaft(x,y,jamb,.35,.35,.065,iron,bronze)
        for(let i=0;i<10;i++){
          const a=i/10,b=a+.099
          for(const [inner,outer,d,mat,col] of [
            [0,.48,.47,slate,0xe9dbbf],[.48,.55,.56,iron,bronze],[.55,.76,.36,slate,0x909aa5]
          ])masonry(x,d,[curve(s,a,inner),curve(s,b,inner),curve(s,b,outer),curve(s,a,outer)],mat,col)
        }
      }
      // Contreforts à l'extérieur et niches funéraires dans les murs latéraux.
      const corner=z+s*(half-.6)
      block(entry+.23,3.32,corner,.94,6.7,1.22,stone)
      for(const h of [.24,3.12,5.8,6.56])block(entry+.2,h,corner,1.14,.23,1.44)
      spire(entry+.22,6.6,corner,.86)
      const wall=z+s*half
      block(middle,4,wall+s*.76,span,8.6,.65,stone)
      for(let i=0;i<4;i++){
        const x=start+span*(i+.5)/4
        block(x-span/8,3.6,wall+s*.2,.24,7.6,.5,slate)
        for(const y of [.25,1.56,2.87,4.18]){
          block(x,y,wall+s*.2,span/4,.17,.54,slate)
          // Sarcophages encastrés, couvercles biseautés et ferrures.
          block(x,y+.38,wall+s*.25,2.13,.52,.46,stone,null,0xd4c9b4)
          block(x,y+.69,wall+s*.25,2.24,.15,.55,slate)
          for(const k of sides)block(x+k*.78,y+.41,wall,.085,.61,.09,iron,null,bronze)
          block(x,y+.4,wall,.36,.36,.09,iron,[0,0,PI/4],bronze)
        }
      }
      block(middle,6.3,wall+s*.2,span,2.67,.5,stone)
    }
    block(entry+.14,6.43,z,.77,.23,half*2+.25,slate)
    for(const {x,z:side} of pillars)if(x>start && side>z){
      const r=side-z
      for(let i=0;i<18;i++){
        const a=PI*(i+.5)/18
        block(x,5.56+2.14*sin(a),z+r*cos(a),.9,.52,.7,slate,[Math.atan2(2.14*cos(a),r*sin(a)),0,0])
      }
    }
    block(middle,8.05,z,span+1,.6,2*half+1,stone)
    block(start-.4,7.18,z,.8,1.48,2*half,stone)
    block(end+.5,4,z,1,8.6,2*half+2,stone)
    for(const [r,w,mat,col] of [[1.91,.15,slate,0xa5b6c4],[1.74,.047,iron,bronze],[2.1,.045,iron,bronze]])
      add(new T.TorusGeometry(r,w,8,48),mat,end-.05,3.2,z,1,1,1,col,[0,-PI/2,0])
    const window=new T.Mesh(new T.CircleGeometry(1.73,64),new T.MeshBasicMaterial({map:roseWindow()}))
    window.rotation.y=-PI/2;window.position.set(end-.04,3.2,z);scene.add(window)
    for(const s of sides){
      for(let i=0;i<7;i++){
        const x=end-.15,h=range(.1,.33),Z=z+s*(.54+.21*i)
        shaft(x,1,Z,.052,.057,h,plain,0xffde99)
        shaft(x,1+h,Z,0,.038,.12,light,0xffcf76)
      }
    }
    block(end-.1,.48,z,.31,1,4,slate)
  }
  for(const s of [-1,1]){
    parapet(s*4.82,8.9,18,0,1);parapet(s*11.94,-9,18,0,1)
    parapet(s*5.2,8.65,7,s,0);parapet(s*5.2,-9.58,7,s,0)
    parapet(s*4.82,-15,6,0,1);parapet(s*10.94,-33.5,18,0,1)
    parapet(s*.5,-34.1,11,s,0)
    for(const z of [-31,-25,-18,-8,0,7,13,22]){
      let x=s*(zoneWidth(z)+range(.6,3))
      if(s>0 && abs(z-crypt.z)<crypt.half+3)x+=crypt.end-crypt.entry+4
      const h=range(3,7)
      tree(x+s*(z>14?3.2:1),floorY(z)-1,z,h)
      for(let i=0;i<4;i++)rock(x+range(-1,1),floorY(z)-1,z+range(-2,2),range(.5,2),range(.7,3),range(.4,2))
    }
    for(let i=0;i<25;i++){
      const z=range(-51,42)
      let x=s*range(18,39)
      if(s>0 && abs(z-crypt.z)<crypt.half+11)x=max(x,crypt.end+11)
      rock(x,-7,z,range(5,10),range(5,18),range(6,9),0x292d33)
      if(i%3===0)spire(x,-1,z,range(1,4))
    }
    for(const z of [23,17.2,11.4,5.6,-.2,-6,-11.8,-17.6,-23.4,-29.2]){
      const x=s>0 && abs(z-crypt.z)<crypt.half+1 ? crypt.end+2 : s*(zoneWidth(z)+3)
      block(x,floorY(z)-4,z,1.8,11,1.8,stone)
      if(rand()<.55&&z<10)spire(x,floorY(z)+1.4,z,range(.65,1.85))
    }
    arch(s*8.3,0,-.4,5,4.2,0,true)
    arch(s*7.8,2.1,-25.5,4.5,4.9,0,false)
  }
  parapet(-4.5,29.5,10,1,0)
  function zoneWidth(z){return z>8.5||z< -9.5&&z> -15.5?4.8:11}
  for(const p of pillars){
    const {x,z}=p,y=floorY(z),high=z===18.7||z===-15.2
    const h=z===18.7?7:z===10.2?2.35:z===-10.6?3.35:z===-15.2?5.2:4.73
    block(x,y+.24,z,1.55,.69,1.55)
    block(x,y+.68,z,1.32,.2,1.32)
    block(x,y+.79+h*.5,z,1.06,h,1.06,stone)
    for(const a of [-1,1])for(const b of [-1,1]){
      shaft(x+a*.49,y+.65,z+b*.49,.155,.175,h+.13)
      shaft(x+a*.49,y+1.02,z+b*.49,.2,.21,.2)
      shaft(x+a*.49,y+h+.25,z+b*.49,.23,.19,.35)
    }
    for(const [yy,w,t] of [[1,1.4,.31],[1.28,1.27,.12],[h+.68,1.46,.22],[h+.95,1.63,.31]])block(x,y+yy,z,w,t,w)
    if(!high&&z!==10.2&&x<crypt.entry)spire(x,y+h+1.08,z,z>0?.33:.49)
  }
  arch(0,0,18.7,4.12,7.7)
  arch(0,2.1,-33.8,3.6,4.3)
  for(const s of [-1,1]){
    for(let i=0;i<6;i++){
      const x=(3.6+i*1.37)*s,z=-33.8
      block(x,4.63,z,1.37,7,2,stone)
      if(i%2===0)spire(x,7.6,z,range(.33,.94))
    }
  }
  const torches=[]
  const banner=canvasTexture(256,512,(c,w,h)=>{
    c.fillStyle='#8f0d16';c.fillRect(0,0,w,h)
    c.strokeStyle='#d6a556';c.lineWidth=5;c.strokeRect(10,0,236,464)
    c.fillStyle='#daaf64';c.translate(128,203);c.beginPath();c.arc(0,0,55,0,tau);c.stroke()
    c.beginPath();c.arc(0,0,42,0,tau);c.stroke()
    for(let i=0;i<8;i++){
      c.rotate(PI/4);c.beginPath();c.moveTo(0,92);c.lineTo(-6,59);c.lineTo(6,59);c.fill()
    }
    c.beginPath();c.moveTo(0,-147);c.lineTo(13,-22);c.lineTo(65,-5);c.lineTo(10,0);c.lineTo(0,167);c.lineTo(-10,0);c.lineTo(-65,-5);c.lineTo(-13,-22);c.fill()
    for(let i=0;i<9000;i++){
      c.fillStyle=rand()<.5?'#ffecbe20':'#0a051440'
      c.fillRect(range(-128,128),range(-203,310),2,3)
    }
    for(let i=0;i<w;i++)c.clearRect(i-128,237+69*(1-abs(i-128)/128)-rand()*24,1,111)
    for(let i=0;i<45;i++)c.clearRect(range(-120,120),range(154,296),range(.5,3),94)
  })
  const flagMat=new T.MeshStandardMaterial({map:banner,side:T.DoubleSide,alphaTest:.42,roughness:.89})
  const flags=[]
  for(const {x,z} of pillars) {
    if(z===10.2||z===-10.6||x>crypt.entry)continue
    const y=floorY(z)
    const length=z===18.7?3.4:3.9
    const top=y+(z===18.7?5.83:5.13)
    const cloth=new T.Mesh(new T.PlaneGeometry(1.28,length,14,20),flagMat)
    cloth.position.set(x,top-length/2,z+.78)
    scene.add(cloth);flags.push(cloth)
    twig(vec(x-.86,top,z+.78),vec(x+.86,top,z+.78),.046,.046,iron,0x957446)
  }
  const flameMat=new T.ShaderMaterial({
    uniforms:{t:{value:0}},transparent:true,blending:T.AdditiveBlending,depthWrite:false,side:T.DoubleSide,
    vertexShader:`varying vec2 v; varying float k;
    void main(){v=uv;k=modelMatrix[3].x*7.;
      vec4 p=modelViewMatrix*vec4(0.,0.,0.,1.);
      p.xy+=position.xy;gl_Position=projectionMatrix*p;}`,
    fragmentShader:`varying vec2 v;varying float k;uniform float t;
      float hash(vec2 p){return fract(sin(dot(p,vec2(38.22,77.91)))*5735.984);}
      float noise(vec2 p){vec2 i=floor(p), f=fract(p);f=f*f*(3.-2.*f);
        return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),mix(hash(i+vec2(0.,1.)),hash(i+1.),f.x),f.y);}
      void main(){
        vec2 p=vec2(v.x*2.-1.,v.y);
        float l=t+k;
        float n=noise(vec2(p.x*4.+k,p.y*5.-l*4.))*.59+noise(vec2(p.x*10.+sin(p.y*8.-l*4.),p.y*9.-l*8.))*.28+noise(vec2(p.x*20.,p.y*12.-l*11.))*.13;
        float x=p.x+.26*p.y*sin(p.y*9.-l*6.)+(n-.5)*.58;
        float f=1.13-length(vec2(x*1.66,1.32*p.y))+(n-.55)*1.09;
        float a=smoothstep(.05,.38,f)*smoothstep(0.,.16,p.y)*(1.-smoothstep(.74,1.,p.y));
        gl_FragColor=vec4(1.,.17+smoothstep(.12,.74,f)*.68,.026+smoothstep(.46,.95,f)*.49,a*clamp(1.1-.026/gl_FragCoord.w,.1,1.));
      }`
  })
  const fireGeo=new T.PlaneGeometry(1.47,1.63)
  function brazier(x,z,low=false){
    const y=floorY(z),h=low?.35:1.24
    shaft(x,y-.13,z,.44,.49,.32)
    if(!low){
      shaft(x,y+.12,z,.23,.39,h-.16,iron,0x655751)
      for(const t of [.28,.36,.92,1.03])shaft(x,y+t,z,.33,.35,.065,iron,0xba8445)
    }
    shaft(x,y+h-.22,z,.51,.2,.31,iron,0x4a3425)
    shaft(x,y+h+.065,z,.55,.55,.07,iron,0x956d3e)
    for(let i=0;i<10;i++){
      const a=tau*i/10
      twig(vec(x+.39*cos(a),y+h-.09,z+.39*sin(a)),vec(x+.56*cos(a),y+h+.44,z+.56*sin(a)),.063,0,iron,0x453222)
    }
    const flame=new T.Mesh(fireGeo,flameMat);flame.position.set(x,y+h+.74,z)
    const halo=new T.Sprite(new T.SpriteMaterial({map:glow,color:0xff6615,transparent:true,blending:T.AdditiveBlending,depthWrite:false}))
    halo.scale.set(4.5,4.5,1);halo.position.set(x,y+h+.46,z)
    scene.add(flame,halo)
    torches.push({x,y:y+h+.42,z,halo})
  }
  for(const {x,z,low} of braziers)brazier(x,z,low)
  const fireLights=Array.from({length:4},()=>{
    const l=new T.PointLight(0xff7020,24,9.6,1.6);scene.add(l);return l
  })
  // Fer battu, clous de laiton et bois carbonisé dans les vasques.
  for(const f of torches) {
    const {x,z}=f,y=f.y-.42
    const h=y-floorY(z)
    for(let i=0;i<12;i++) {
      const a=tau*i/12,dx=cos(a),dz=sin(a)
      if(h>1) {
        twig(vec(x+dx*.337,y-.89,z+dz*.337),vec(x+dx*.271,y-.18,z+dz*.271),.042,.029,iron,0x8a6a49)
        twig(vec(x+dx*.35,y-.77,z+dz*.35),vec(x+dx*.36,y-.5,z+dz*.36),.052,.012,iron,0xb89b68)
      }
      add(rockGeo,iron,x+dx*.54,y+.1,z+dz*.54,.038,.038,.038,0xc29252)
      twig(vec(x+dx*.42,y+.078,z+dz*.42),vec(x-dz*.25,y+.14+rand()*.18,z+dx*.25),.086,.06,plain,0x3a211b)
    }
  }
  const scatter=new T.BufferGeometry(),grass=[]
  for(let i=0;i<1420;i++) {
    const z=range(-33,25),s=rand()<.5?1:-1
    const x=s*zoneWidth(z)*(1-rand()**2*.73),y=floorY(z)
    const size=range(.025,.16)*(abs(x)>zoneWidth(z)*.84?1.9:.6)
    if(i%3===0)rock(x,y-.012,z,size,size*range(.34,.95),size*1.1)
    if(abs(x)<zoneWidth(z)*.65)continue
    for(let blade=0;blade<9;blade++){
      const h=range(.036,.37),b=range(-.22,.22),d=range(-.22,.22)
      grass.push(x+b-.014,y-.055,z+d,x+b+.014,y-.055,z+d,x+b*1.8,y+h,z+d*1.8)
    }
  }
  scatter.setAttribute('position',new T.Float32BufferAttribute(grass,3));scatter.computeVertexNormals()
  scene.add(new T.Mesh(scatter,new T.MeshLambertMaterial({color:0x3c3629,side:T.DoubleSide})))
  buildCrypt()
  for (const [mat,geos] of batches){
    const mesh=new T.Mesh(mergeGeometries(geos),mat)
    mesh.receiveShadow=true
    mesh.castShadow=mat!==floor
    scene.add(mesh)
    geos.forEach(g=>g.dispose())
  }
  batches.clear()

  const motes=[],positions=[],colors=[]
  for(const f of torches){
    for(let i=0;i<28;i++){
      motes.push({x:f.x+range(-.41,.41),y:f.y,z:f.z+range(-.42,.42),seed:rand(),speed:range(.22,.65)})
      colors.push(1,range(.2,.68),.028)
      positions.push(0,0,0)
    }
  }
  for(let i=0;i<740;i++){
    motes.push({x:range(-12,12),y:0,z:range(-35,26),seed:rand(),speed:range(.032,.09),ash:true})
    colors.push(...(rand()<.72?[1,.28,.025]:[.39,.54,.65]))
    positions.push(0,0,0)
  }
  const embers=new T.BufferGeometry()
  embers.setAttribute('position',new T.Float32BufferAttribute(positions,3))
  embers.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  const pts=new T.Points(embers,new T.PointsMaterial({size:.162,vertexColors:true,transparent:true,depthWrite:false,blending:T.AdditiveBlending,map:glow}))
  pts.frustumCulled=false;scene.add(pts)
  const seal=new T.Group();scene.add(seal)
  const sealMat=new T.MeshBasicMaterial({color:0xff6a39,fog:false,transparent:true,blending:T.AdditiveBlending,depthWrite:false})
  for(let i=-15;i<=15;i++){
    const m=new T.Mesh(new T.CylinderGeometry(.002,.022,3.96,5),sealMat)
    m.position.set(i*.25,2.25,-10.74);seal.add(m)
  }
  for(const r of [.64,.78]){
    const m=new T.Mesh(new T.TorusGeometry(r,.021,5,54),sealMat)
    m.position.set(0,1.63,-10.72);seal.add(m)
  }
  const portal=new T.Mesh(new T.PlaneGeometry(7.24,8.7),new T.ShaderMaterial({
    uniforms:{t:flameMat.uniforms.t},
    vertexShader:`varying vec2 v; void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`varying vec2 v; uniform float t;void main(){
      vec2 q=v*2.-1.;q.y+=.31;float d=length(q),a=atan(q.y,q.x);
      float f=sin(33.*d+sin(a*6.+t*2.)*2.-t*5.+sin(a*13.-t*4.));
      float g=pow(max(0.,1.-abs(d-.57+.05*f)*3.),2.);
      gl_FragColor=vec4(mix(vec3(.028+g,.013+.13*g,.026+.035*g),vec3(.04,.095,.176),smoothstep(4.,71.,cameraPosition.z+33.8)),1.);
    }`
  }))
  portal.position.set(0,6.15,-33.86);scene.add(portal)
  // Bancs de brume bas. Leur alpha suit le relief et la distance à la caméra.
  const mistTex=canvasTexture(512,128,(c,w,h)=>{
    const buffer=c.createImageData(w,h)
    const grids=[3,7,15,31,63].map(n=>({n,k:Array.from({length:(n+1)*(n+1)},()=>rand())}))
    const lerp=(a,b,u)=>a+(b-a)*u
    function value(o,x,y) {
      const {n,k}=o,s=x*n,t=y*n,a=Math.floor(s),b=Math.floor(t),i=a+b*(n+1)
      return lerp(lerp(k[i],k[i+1],s-a),lerp(k[i+n+1],k[i+n+2],s-a),t-b)
    }
    for(let j=0;j<h;j++)for(let i=0;i<w;i++){
      const x=i/w,y=j/h
      let f=0
      grids.forEach((o,k)=>f+=value(o,x,y*.48)/Math.pow(1.57,k))
      const a=max(0,(f-.52)*sin(x*PI)*sin(y*PI)**2)
      buffer.data.set([218,233,248,min(255,230*a)],(i+j*w)*4)
    }
    c.putImageData(buffer,0,0)
  })
  const mists=[]
  const mistGeo=new T.PlaneGeometry(1,1)
  for(const z of [-32,-26,-20,-14,-8,-3,3,7,13,18,23]){
    for(const sign of [-1,1]){
      const mat=new T.MeshBasicMaterial({map:mistTex,transparent:true,depthWrite:false,side:T.DoubleSide,opacity:.2,color:0x8db9cf})
      const cloud=new T.Mesh(mistGeo,mat)
      cloud.scale.set(range(8,18),range(1.2,3.3),1)
      cloud.position.set(sign*6,floorY(z)+.48,z+sign*.6)
      mists.push({cloud,sign,phase:rand()*tau})
      scene.add(cloud)
    }
  }
  const follow=new T.PointLight(0xff6327,2.5,3.6,1.6)
  scene.add(follow)
  let t=0
  return {update(dt,camera,p,open,player){
    t+=dt
    adjustCamera(camera,p)
    lightCrypt(t,p)
    for(const {cloud,sign,phase} of mists) {
      const d=camera.position.distanceTo(cloud.position)
      cloud.position.x=sign*6+sin(.23*t+phase)*3.3
      cloud.material.opacity=.24*min(1,max(0,(d-3)/8))
      cloud.rotation.y=camera.rotation.y
    }
    const yaw=player?.yaw??0
    const power=player?.cast??0
    follow.position.set(p.x+cos(yaw),p.y+1.14,p.z-sin(yaw)+.56)
    follow.intensity=2.5+(power?22*sin(power*PI):0)
    if(power&&player.cds[2]>5.56)follow.color.setHex(0x50b8ff)
    else if(power&&player.cds[3]>7.56)follow.color.setHex(0xb075ff)
    else follow.color.setHex(0xff6327)
    sky.position.copy(camera.position)
    seal.visible=!open
    sealMat.opacity=.36+.09*sin(t*3)
    const focusX=max(0,p.x-crypt.entry)
    moon.position.set(focusX-16,22,p.z-16)
    moon.target.position.set(focusX,0,p.z)
    flameMat.uniforms.t.value=t
    for (const f of torches){
      f.dist=(f.x-p.x)**2+(f.z-p.z)**2
      f.halo.material.opacity=(.84+.12*sin(t*11+f.x)+.11*sin(t*17+f.z))*min(1,200/f.dist)
    }
    torches.sort((a,b)=>a.dist-b.dist)
    fireLights.forEach((l,i)=>{
      const f=torches[i]
      l.position.set(f.x,f.y,f.z);l.intensity=f.halo.material.opacity*21
    })
    for(const f of flags){
      const a=f.geometry.attributes
      for(let i=0;i<a.position.count;i++){
        const u=a.uv.getX(i),v=1-a.uv.getY(i)
        a.position.setZ(i,.036*cos(u*22)+v*(.17+.14*sin(t*3+v*10+u*7)+.04*sin(u*18-t*4)))
        a.position.setX(i,1.28*(u-.5)+v*v*(.13*sin(t*3+v*5)-.38))
      }
      a.position.needsUpdate=true;f.geometry.computeVertexNormals()
    }
    const a=embers.attributes.position
    motes.forEach((f,i)=>{
      const u=(f.seed+t*f.speed)%1
      a.setXYZ(i,f.x+u*(f.ash?-3:-.88)+u*.46*sin(t*3+i),f.y+u*(f.ash?7:2.64),f.z+u*cos(i+t))
    })
    a.needsUpdate=true
  }}
}
