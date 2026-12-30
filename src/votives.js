import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {altars,medallion} from './ritual.js'
import {zones} from './terrain.js'

const tau=2*Math.PI
const {cos,sin}=Math
const at=(o,r,a,y)=>[o.x+r*cos(a),y,o.z+r*sin(a)]
const gold=0xe7bb6e, bronze=0xa16a35, iron=0x41302b

// Les trois coupes affleurent le dallage. Une seule géométrie pour le métal,
// l'ardoise et les clous, sans collision ni lumière supplémentaire.
function basins() {
  const parts=[]
  function add(g,color) {
    const data=new Float32Array(g.attributes.position.count*3)
    const tint=new T.Color(color)
    for(let i=0;i<data.length;i+=3)tint.toArray(data,i)
    g.setAttribute('color',new T.BufferAttribute(data,3))
    parts.push(g.index?g.toNonIndexed():g)
  }
  for(const p of altars) {
    function disk(y,r1,r2,h,color,n=8) {
      add(new T.CylinderGeometry(r2,r1,h,n).rotateY(Math.PI/n).translate(p.x,y+h*.5,p.z),color)
    }
    disk(0,.83,.79,.07,0x313744)
    disk(.069,.79,.76,.033,bronze)
    disk(.1,.75,.72,.055,0x29303b)
    disk(.154,.625,.61,.018,gold,24)
    disk(.171,.6,.59,.025,iron,24)
    disk(.193,.38,.49,.1,bronze,16)
    disk(.292,.5,.51,.033,gold,16)
    disk(.324,.475,.445,.008,0x170f13,16)
    for(let j=0;j<8;j++) {
      const a=j*tau/8
      add(new T.OctahedronGeometry(.075).scale(1,1.6,1).rotateY(a)
        .translate(...at(p,.657,a+tau/16,.166)),gold)
      add(new T.ConeGeometry(.081,.29,5).rotateZ(-.42).rotateY(-a)
        .translate(...at(p,.482,a,.343)),bronze)
    }
  }
  const geometry=mergeGeometries(parts)
  parts.forEach(g=>g.dispose())
  return new T.Mesh(geometry,new T.MeshStandardMaterial({
    vertexColors:true,metalness:.47,roughness:.39
  }))
}

const luminous={
  transparent:true,blending:T.AdditiveBlending,depthWrite:false,
  side:T.DoubleSide,forceSinglePass:true,toneMapped:false
}

// Le cercle existant de la crypte devient une rose à huit branches.
// Chaque filet s'allume de la coupelle au médaillon selon le masque du rituel.
function engraving(uniforms) {
  const pos=[], data=[]
  function face(a,b,c,i,light=1,phase=0){
    pos.push(...a,...b,...c)
    for(let j=0;j<3;j++)data.push(i,light,phase)
  }
  function band(p,r,y,w,i,l,start=0,end=tau,n=64) {
    for(let j=0;j<n;j++){
      const a=start+(end-start)*j/n,b=start+(end-start)*(j+1)/n
      const a0=at(p,r,a,y),a1=at(p,r+w,a,y),b0=at(p,r,b,y),b1=at(p,r+w,b,y)
      face(a0,b0,a1,i,l)
      face(a1,b0,b1,i,l)
    }
  }
  function star(p,y,r1,r2,w,n,i,l) {
    for(let j=0;j<n;j++){
      const a=j*tau/n
      const out=at(p,r2,a,y),inside=at(p,r1,a,y)
      for(const sign of [-1,1])face(inside,out,at(p,r1+(r2-r1)*.35,a+w*sign,y),i,sign<0?l:l*.48)
    }
  }
  const m=medallion
  for(const [i,p] of altars.entries()) {
    band(p,.385,.335,.023,i,.88)
    band(p,.545,.2,.021,i,.53)
    star(p,.338,.05,.34,.28,8,i,.86)
    const dx=p.x-m.x,dz=p.z-m.z,d=Math.hypot(dx,dz),a=Math.atan2(dz,dx)
    // Le médaillon conserve trois arcs de progression distincts.
    band(m,1.83,.037,.046,i,.93,a-.9,a+.9,30)
    for(let j=0;j<17;j++) {
      const r=d-.77-(d-2.04)*(j/17), angle=.023/r
      const left=at(m,r,a-angle,.036),right=at(m,r,a+angle,.036)
      const inner=at(m,r-(d-2.04)/17,a,.036),outer=at(m,r+.007,a,.036)
      face(inner,left,right,i,.93,j/17)
      face(outer,right,left,i,.93,j/17)
    }
  }
  for(const [r,w,l] of [[.55,.023,.83],[1.02,.027,.92],[1.97,.031,.64],[2.08,.02,.93]]) {
    band(m,r,.036,w,3,l)
  }
  star(m,.04,.17,1.64,.093,8,3,.65)
  star(m,.04,.08,.55,.28,8,3,1)
  star(m,.04,1.55,1.72,.024,32,3,.83)
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  geo.setAttribute('engraving',new T.Float32BufferAttribute(data,3))
  const mat=new T.ShaderMaterial({...luminous,uniforms,
    vertexShader:`
      uniform float time;
      uniform vec4 heat;
      attribute vec3 engraving;
      varying vec3 tint;
      void main() {
        int i=int(engraving.x);
        float h=heat[i], progress=engraving.z;
        float wave=1.-smoothstep(.0,.21,abs(fract(time*.57)-progress));
        float pulse=1.+.12*sin(3.*time+float(i));
        float strength=engraving.y*pulse;
        if(i==3) {
          tint=vec3(1.,.48,.092)*strength*h;
        } else {
          vec3 glow=vec3(.064,.94,1.);
          float trace=progress>0. ? .34+wave*1.5 : 1.;
          float lit=smoothstep(progress*.78,progress*.78+.22,h);
          tint=glow*strength*(.14+trace*lit);
        }
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader:`
      varying vec3 tint;
      void main() {
        gl_FragColor=vec4(tint,1.);
        #include <colorspace_fragment>
      }`
  })
  return new T.Mesh(geo,mat)
}

// Flammes, reflets au sol et étincelles sont animés par le même programme.
// Les particules parcourent des spirales en 3D et restent masquées par les piliers.
function flames(uniforms) {
  const vertices=[], quads=[], index=[]
  function quad(p,i,mode,seed=0) {
    const start=vertices.length/3
    for(const [u,v] of [[-1,0],[1,0],[1,1],[-1,1]]) {
      vertices.push(p.x,seed,p.z)
      quads.push(u,v,i,mode)
    }
    index.push(start,start+1,start+2,start,start+2,start+3)
  }
  for (const [i,p] of [...altars,medallion].entries()) {
    quad(p,i,0)
    quad(p,i,1)
    quad(p,i,2)
    for(let j=0;j<(i===3?36:18);j++)quad(p,i,3,(j*.618034+.203*i)%1)
  }
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
  geo.setAttribute('quad',new T.Float32BufferAttribute(quads,4))
  geo.setIndex(index)
  geo.boundingSphere=new T.Sphere(new T.Vector3(medallion.x,1.5,medallion.z),6)
  const mat=new T.ShaderMaterial({...luminous,uniforms,
    vertexShader:`
      uniform float time,chosen;
      uniform vec4 heat;
      attribute vec4 quad;
      varying vec2 uvp;
      varying float strength,h,mode,phase,core;
      void main(){
        uvp=quad.xy;
        mode=quad.w;
        core=step(2.5,quad.z);
        h=heat[int(quad.z)];
        phase=time+quad.z*4.273;
        float seed=position.y;
        vec3 p=vec3(position.x,.332*(1.-core),position.z);
        vec2 offset=vec2(0.);
        float pulse=.94+.06*sin(phase*4.);
        float burst=4.*h*(1.-h);
        float awake=(core>.5?h*(1.-chosen*.79):.19+.81*h);
        strength=awake*pulse;
        if(mode<.5) {
          // Reflet sur les dalles.
          p.y=.043;
          p.xz+=vec2(uvp.x,uvp.y*2.-1.)*(core>.5?2.46:2.03);
          strength=(core>.5?h:.28+.72*h)+burst;
        } else if(mode<1.5) {
          // Diffusion autour de la source.
          p.y+=core>.5?1.22:.38+.25*h;
          offset=vec2(uvp.x,uvp.y*2.-1.)*(1.09+.75*h+.3*burst);
        } else if(mode<2.5) {
          if(core>.5){
            offset=vec2(.76*uvp.x,3.86*uvp.y);
          } else {
            float height=.64+h*1.07+burst*.58+.04*sin(phase*7.);
            offset=vec2((.39+h*.27)*uvp.x,height*uvp.y);
            strength=.49+.51*h;
          }
        } else {
          float t=fract(time*(.34+seed*.38)+seed*17.);
          float a=phase*1.86+seed*117.+t*2.;
          float radius=(.13+seed*.43)*(1.-.48*t)*(.51+.49*h);
          if(core>.5)radius*=2.3;
          p+=vec3(cos(a)*radius,t*(.84+1.21*h+core+burst*.71),sin(a)*radius);
          strength*=sin(t*3.14159)*1.86;
          offset=vec2(uvp.x,uvp.y*2.-1.)*(.016+seed*.026)*vec2(1.,1.7);
        }
        vec4 v=modelViewMatrix*vec4(p,1.);
        v.xy+=offset;
        strength*=smoothstep(.27,1.1,-v.z);
        gl_Position=projectionMatrix*v;
      }`,
    fragmentShader:`
      varying vec2 uvp;
      varying float strength,h,mode,phase,core;
      float hash(vec2 p){
        vec3 q=fract(p.xyx*vec3(.1031,.103,.0973));
        q+=dot(q,q.yzx+33.33);
        return fract((q.x+q.y)*q.z);
      }
      float noise(vec2 p){
        vec2 f=fract(p),i=floor(p);
        f=f*f*(3.-2.*f);
        return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),
          mix(hash(i+vec2(0.,1.)),hash(i+1.),f.x),f.y);
      }
      void main() {
        if(strength<.001)discard;
        vec2 v=vec2(uvp.x,uvp.y*2.-1.);
        float r=length(v);
        vec3 cold=mix(vec3(.045,.35,.81),vec3(.01,.94,.85),h);
        vec3 light=mix(cold,vec3(1.,.52,.09),core);
        vec3 c;
        if(mode<1.5) {
          c=light*pow(max(0.,1.-r),mode<.5?2.5:3.7)*(mode<.5?.58:.38);
        }else if (mode>2.5) {
          c=mix(light,vec3(1.),.54)*pow(max(0.,1.-r*r),2.);
        }else if(core>.5){
          float k=uvp.x+.03*sin(uvp.y*6.-phase);
          float shafts=pow(.5+.5*cos(k*22.+sin(phase*1.5)),4.);
          c=light*(1.-uvp.y)*pow(max(0.,1.-abs(k)),2.)*(.19+.3*shafts);
        }else{
          // Courant ascendant et flammèches plus rapides à la surface.
          float y=uvp.y;
          vec2 p=vec2(uvp.x*2.+sin(phase*2.3-y*7.)*y*.43,y*4.-phase*2.67);
          float n=noise(p)*.63+noise(p*2.64)*.27+noise(p*6.)*.1;
          float x=uvp.x+(n-.5)*.42+.18*y*sin(phase*4.-y*9.);
          float f=1.-length(vec2(x*1.74,y*1.12))+(n-.56)*1.26;
          float fade=smoothstep(0.,.07,y)*(1.-smoothstep(.68,1.,y))*(1.-smoothstep(.78,1.,abs(x)));
          c=(light*smoothstep(.05,.42,f)+vec3(.88,1.,.96)*smoothstep(.46,.84,f))*fade;
        }
        gl_FragColor=vec4(c*strength,1.);
        #include <colorspace_fragment>
      }`
  })
  return new T.Mesh(geo,mat)
}

function reliquary() {
  const cradle=new T.Group(),parts=[]
  for(let i=0;i<3;i++){
    const ring=new T.TorusGeometry(.43+i*.049,.014,5,48)
    ring.rotateX(Math.PI*.38).rotateY(i*tau/3)
    parts.push(ring)
  }
  cradle.add(new T.Mesh(mergeGeometries(parts),
    new T.MeshBasicMaterial({color:0xffd586})))
  parts.forEach(g=>g.dispose())
  const jewel=new T.OctahedronGeometry(1).scale(.185,.51,.185)
  const gem=new T.Mesh(jewel,new T.MeshStandardMaterial({
    flatShading:true,color:0xffe3a6,emissive:0xff8409,emissiveIntensity:.83,metalness:.43,roughness:.22
  }))
  cradle.add(gem)
  return cradle
}

export function createVotives(scene) {
  const group=new T.Group()
  group.name='Feux votifs'
  group.visible=false
  scene.add(group)
  const uniforms={heat:{value:new Float32Array(4)},time:{value:0},chosen:{value:0}}
  let relic
  return (game,dt)=>{
    const {pos}=game.player
    const {lit,blessing}=game.ritual
    const heat=uniforms.heat.value
    // Le pont et le parvis ne dessinent aucune partie de la crypte votive.
    group.visible=pos.z<=zones[1].hi && pos.z>=zones[1].lo
    if(!group.visible) {
      if(!lit) {
        heat.fill(0)
        uniforms.chosen.value=0
      }
      return
    }
    if(!relic) {
      relic=reliquary()
      group.add(basins(),engraving(uniforms),flames(uniforms),relic)
    }
    const time=uniforms.time.value+=dt
    for(let i=0;i<3;i++)heat[i]=(lit&(1<<i))?Math.min(1,heat[i]+dt*2.55):0
    heat[3]=lit===7?Math.min(1,heat[3]+dt*1.76):0
    const taken=uniforms.chosen.value=blessing?Math.min(1,uniforms.chosen.value+dt*1.75):0
    const size=T.MathUtils.smoothstep(heat[3],.04,.92)*(1-taken*taken)
    relic.visible=size>.001
    relic.scale.setScalar(size)
    relic.rotation.set(.16*sin(time*1.05),time*1.45,.12*cos(time*1.42))
    relic.position.set(medallion.x,1.24+.1*sin(time*2.6)+taken*taken*1.35,medallion.z)
  }
}
