import * as T from 'three'
import {floorY} from './terrain.js'

const {sin, cos, PI, max, min, pow} = Math
const tau = 2 * PI
const clamp = n => min(1, max(0,n))
const ease = n => 1-(1-clamp(n))**3
const offset = (o,x,y,z) => [o[0]+x, o[1]+y, o[2]+z]
const polar = (o,a,r,h) => offset(o,-sin(a)*r,h,-cos(a)*r)
const gold = 0xffb144, white = 0xfff3cb, orange = 0xff5609
const frost = 0x5ed9ff, violet = 0x9b62ff, red = 0xff180a

// Trois primitives partagent le même tampon : facettes, halos et rubans.
// Le décalage des rubans est calculé dans le plan de la caméra.
function stream() {
  const geometry = new T.BufferGeometry()
  const stride = 12
  const data = new Float32Array(32766 * stride)
  const buffer = new T.InterleavedBuffer(data,stride).setUsage(T.DynamicDrawUsage)
  for(const [key,size,at] of [['position',3,0],['tint',4,3],['shape',4,7],['mode',1,11]]) {
    geometry.setAttribute(key,new T.InterleavedBufferAttribute(buffer,size,at))
  }
  const material = new T.ShaderMaterial({
    transparent:true, depthWrite:false, side:T.DoubleSide, forceSinglePass:true,
    blending:T.AdditiveBlending, toneMapped:false,
    vertexShader: `
      attribute vec4 tint;
      attribute vec4 shape;
      attribute float mode;
      varying vec4 shade;
      varying vec2 disc;
      varying float lift;
      void main() {
        shade = tint;
        disc = vec2(0.);
        lift = 1.;
        vec4 view = modelViewMatrix * vec4(position,1.);
        if (mode > 9.) {
          vec3 other = (modelViewMatrix * vec4(shape.xyz,1.)).xyz;
          vec2 v = view.xy * other.z - other.xy * view.z;
          view.xy += vec2(v.y,-v.x) * shape.w / max(length(v),.0001);
        } else if (mode > .5) {
          disc = shape.xy;
          view.xy += disc * shape.zw;
          lift = 3.1*(mode - 1. + modelViewMatrix[1].y*disc.y);
        }
        gl_Position = projectionMatrix * view;
      }
    `,
    fragmentShader: `
      varying vec4 shade;
      varying vec2 disc;
      varying float lift;
      void main() {
        float f = max(0., 1. - dot(disc,disc));
        gl_FragColor = vec4(shade.rgb,shade.a*f*f*f*f*smoothstep(0.,1.,lift));
        #include <colorspace_fragment>
      }
    `,
  })
  const mesh = new T.Mesh(geometry,material)
  mesh.frustumCulled = false
  mesh.name = 'Combat'
  mesh.renderOrder = 6
  geometry.setDrawRange(0,0)
  const palette = new Map()
  let i=0
  function vertex(p,c,a,x=0,y=0,z=0,w=0,m=0) {
    if(i>=data.length) return
    if(!palette.has(c)) palette.set(c,new T.Color(c))
    const tint=palette.get(c)
    data[i++]=p[0]
    data[i++]=p[1]
    data[i++]=p[2]
    data[i++]=tint.r
    data[i++]=tint.g
    data[i++]=tint.b
    data[i++]=a
    data[i++]=x
    data[i++]=y
    data[i++]=z
    data[i++]=w
    data[i++]=m
  }
  function flush() {
    geometry.setDrawRange(0,i/stride)
    if(i>0) {
      buffer.clearUpdateRanges()
      buffer.addUpdateRange(0,i)
      buffer.needsUpdate=true
    }
    i=0
  }
  function glow(p,c,a,w,h=w) {
    const lift = 1+max(0,min(3,(p[1]-floorY(p[2]))/max(.001,h)))
    vertex(p,c,a,-1,-1,w,h,lift)
    vertex(p,c,a, 1,-1,w,h,lift)
    vertex(p,c,a, 1, 1,w,h,lift)
    vertex(p,c,a,-1,-1,w,h,lift)
    vertex(p,c,a, 1, 1,w,h,lift)
    vertex(p,c,a,-1, 1,w,h,lift)
  }
  function beam(p,q,c,a,w,b=a,d=w) {
    vertex(p,c,a,q[0],q[1],q[2], w,10)
    vertex(p,c,a,q[0],q[1],q[2],-w,10)
    vertex(q,c,b,p[0],p[1],p[2], d,10)
    vertex(q,c,b,p[0],p[1],p[2], d,10)
    vertex(q,c,b,p[0],p[1],p[2],-d,10)
    vertex(p,c,a,q[0],q[1],q[2], w,10)
  }
  function tri(p,q,r,c,a,b=a,d=a) {
    vertex(p,c,a)
    vertex(q,c,b)
    vertex(r,c,d)
  }
  function strip(p,q,r,s,c,a,b) {
    tri(p,q,r,c,a,b,b)
    tri(p,r,s,c,a,b,a)
  }
  function ring(o,r,h,w,c,a,b=0,segments=56) {
    function ground(theta,radius) {
      const p=polar(o,theta,radius,h)
      p[1]=floorY(p[2])+h
      return p
    }
    let p=ground(0,r),q=ground(0,r-w)
    for(let k=1;k<=segments;k++) {
      const theta=tau*k/segments
      const s=ground(theta,r),t=ground(theta,r-w)
      strip(p,q,t,s,c,a,b)
      p=s
      q=t
    }
  }
  return {mesh,flush,glow,beam,tri,strip,ring}
}

const durations = {slash:.36, ice:1.09, fire:.84, thunder:.65, potion:1, level:1.36,
  death:.92, impact:.34, warning:1, orb:.22}

export function createFx(scene) {
  const {mesh,flush,glow,beam,tri,strip,ring} = stream()
  scene.add(mesh)
  const live = []
  function emit(type, origin, options={}) {
    if (!(type in durations)) return
    const duration = options.duration ?? durations[type]
    if (duration <= 0) return
    // Les coefficients restent constants pendant la vie d'un effet.
    const random = new Float32Array(type==='orb' ? 3 : 192)
    for(let i=0;i<random.length;i++) random[i]=Math.random()
    live.push({type, o:[origin.x,origin.y,origin.z], duration, age:0, options, random})
  }

  function sparks(o,t,random,n,c,r,h,lift=0) {
    for(let i=0;i<n;i++) {
      const k=i*3, a=random[k]*tau
      const u=clamp(t*(1+.55*random[k+1]))
      if (u>=1) continue
      const end = r*(.31+.69*random[k+2])
      const at = v => polar(o,a,end*v*(2-v),lift*v + h*v*(1.8*random[k+1]+.35-1.24*v))
      const p=at(u),q=at(max(0,u-.056))
      const opacity=(1-u)**.66, size=.011+random[k+2]*.014
      beam(p,q,c,opacity,size,opacity*.13,.001)
      glow(p,c,.72*opacity,size*4)
      if(i%4===0) glow(p,white,opacity,size*1.62)
    }
  }

  function slash(o,t,{radius:r=2.8, yaw=0, combo=0},rnd) {
    const dir=combo===1 ? -1 : 1
    const opacity=1-clamp((t-.33)*1.5)
    const head=clamp(t*1.71+.081),tail=clamp((t-.19)*1.24)
    const arc=(v,d) => {
      if (combo===2) {
        const angle=1.34-v*1.9
        return polar(o,yaw-.066,.37+r*.79*cos(angle)*d,1.19+r*.77*sin(angle)*d)
      }
      const a=(v-.5)*dir*3.34
      const y=.98+(.54-v)*dir*.84
      return polar(o,yaw+a,(.92+.08*cos(a))*r*d,y)
    }
    for(let i=0;i<38;i++) {
      const v=tail+(head-tail)*i/38, next=tail+(head-tail)*(i+1)/38
      const width=.28*sin(PI*(i+.5)/38)
      const p=arc(v,1),q=arc(next,1)
      const a=opacity*min(1,(i+1)/14)
      strip(p,arc(v,1-width),arc(next,1-width),q,orange,a*.88,0)
      strip(p,arc(v,1+width*.3),arc(next,1+width*.3),q,gold,a*.52,0)
      beam(p,q,white,a,.025*min(1,.1+width*6))
      beam(arc(v,1.042),arc(next,1.042),gold,a*.72,.008)
      if(i%3===0) glow(p,orange,.36*a,.42)
      if(i%2===0) {
        const k=rnd[i]
        beam(arc(v,1+.16*k),arc(next,1+.172*k),gold,a*.93,.012,0,.003)
      }
    }
    const tip=arc(head,1)
    glow(tip,gold,.98*opacity,.72)
    glow(tip,white,opacity,.55,.062)
    if(combo===2 && t>.34) {
      const center=polar(o,yaw,r*.63,.06)
      const u=(t-.34)/.66
      ring(center,r*.48*ease(u),.068,.32,gold,1-u)
      sparks(center,u,rnd,16,gold,1.32,1.46)
    }
  }

  function ice(o,t,{radius:r=6},rnd) {
    const a=(1-t)**.72,front=r*ease(t*2)
    ring(o,front,.07,front*.17,frost,.8*a)
    ring(o,front,.074,.05,0xcafaff,a,a)
    ring(o,front*.88,.11,.028,frost,.55*a,.29*a)
    for (let i=0;i<34;i++) {
      const u=clamp((t-rnd[i]*.19)*1.28),theta=tau*i/34
      const d=r*(i%2===0 ? .91 : .36+.42*rnd[i+32])
      const rise=min(1,ease(u*4))*min(1,(1-u)*2)
      const base=polar(o,theta,d,.025),h=(.4+rnd[i+74]*1.12)*rise
      const w=.165*rise
      const peak=polar(base,theta,h*.42,h)
      const crest=polar(base,theta,h*.08,h*.28)
      const l=polar(crest,theta+PI/2,w,0), rt=polar(crest,theta-PI/2,w,0)
      const c=polar(crest,theta+PI,w*.84,0)
      tri(base,l,c,frost,a*.33,a*.78,a*.6)
      tri(base,rt,c,frost,a*.33,a*.51,a*.32)
      tri(peak,l,c,0xa5f6ff,a,.33*a,.89*a)
      tri(peak,rt,c,frost,a,.67*a,.15*a)
      beam(l,peak,0xdafaff,a,.019,a,.002)
      beam(c,peak,frost,a,.017,a,.002)
      glow(crest,frost,.57*a,h)
      if(i%2===0) beam(polar(o,theta,.51,.034),polar(o,theta,front,.05),frost,.07*a,.012,a,.063)
    }
    sparks(o,t,rnd,45,0xaff5ff,r,2.5,.36)
  }

  function fire(o,t,{radius:r=3},rnd) {
    const front=r*ease(t*1.97),a=1-t
    ring(o,front,.05,front*.44,orange,.65*a)
    ring(o,front,.064,.088,gold,.92*a)
    glow(offset(o,0,.46,0),orange,a*.75,r*1.28,r*.89)
    for (let i=0;i<26;i++) {
      const theta=tau*i/26
      const u=clamp((t-rnd[i]*.14)*1.16)
      const intensity=sin(PI*pow(u,.71))
      const d=front*(i%2===0 ? .88 : rnd[50+i]*.62)
      const base=polar(o,theta,d,.13+u*.27)
      const h=(.69+rnd[i+93]*1.86)*intensity
      const w=h*(.23+.17*rnd[i+48])
      const crest=polar(base,theta+.49,h*.19,h*.44)
      const tip=polar(crest,theta+.46+sin(u*10+i),h*.184,h*.56)
      const l=polar(base,theta+1.57,w,0), rt=polar(base,theta-1.57,w,0)
      tri(l,rt,crest,orange,.34*a,.39*a,.64*a)
      tri(l,crest,tip,orange,.28*a,.48*a,.04*a)
      tri(rt,crest,tip,orange,.19*a,.74*a,.04*a)
      glow(crest,orange,a*.55,w*1.89,h)
      glow(base,gold,a*.63,w*1.56,h*.68)
    }
    sparks(o,t,rnd,58,gold,r*1.17,3,.41)
  }

  function thunder(o,t,{radius:r=2},rnd) {
    const kick=(1-t)**1.6
    const pulse=kick*(.61+.51*Math.abs(sin(t*19+1.2)))
    const frame=Math.floor(t*13)
    let p=offset(o,0,.038,0)
    for(let i=1;i<=17;i++) {
      const j=(i+frame*11)%112
      const q=offset(o,(rnd[j]-.5)*1.14,i*.68,(rnd[j+36]-.5)*.96)
      beam(p,q,violet,pulse*.43,.153)
      beam(p,q,0xb5a6ff,pulse,.062)
      beam(p,q,0xffffff,pulse,.027)
      glow(p,violet,.82*pulse,.85)
      if(i%4===1) {
        let b=q
        for(let k=0;k<4;k++) {
          const v=offset(b,(i%8===1 ? 1 : -1)*rnd[j+k]*.72,.48,rnd[j+k+6]-.5)
          beam(b,v,violet,pulse,.028-k*.006,pulse,.016-k*.004)
          b=v
        }
      }
      p=q
    }
    glow(offset(o,0,.19,0),violet,pulse,3)
    glow(offset(o,0,.21,0),0xffeeff,pulse,2,.18)
    ring(o,r*ease(t*2.7),.047,.34,violet,kick)
    sparks(o,t,rnd,30,0xc9adff,r,2)
  }

  function blessing(o,t,rnd,level) {
    const c=level ? gold : 0x41ff8d
    const a=sin(PI*t)
    ring(o,.91+.22*ease(t),.07,.094,c,a)
    glow(offset(o,0,.86,0),c,a*.47,1.76,2.46)
    for(let i=0;i<32;i++) {
      const u=(rnd[i]+t)%1
      const radius=.35+.54*rnd[i+54]
      const theta=tau*i/32+t*(level ? 1 : 3.5)
      const p=polar(o,theta,radius,u*2.91)
      const alpha=a*sin(u*PI)
      glow(p,c,alpha,.134,.184)
      beam(p,offset(p,0,level ? -1.46 : -.4,0),c,alpha*.83,.018,0,.04)
      if (i%4===0) glow(p,white,alpha,.23,.043)
    }
    if(level) ring(o,ease(t)*3,.14,.45,c,(1-t)*.84)
  }

  function warning(o,t,{radius:r=3}) {
    const a=.6+.21*sin(t*tau*3)+.17*t
    ring(o,r,.052,r,red,.24+t*.11,.025)
    ring(o,r,.06,.078,red,1,.71)
    ring(o,r*.92,.063,.022,red,a,.82)
    ring(o,r*t,.065,r*.12,0xff6120,a)
    for(let i=0;i<16;i++) {
      const angle=tau*i/16+t*.65
      const p=polar(o,angle-.067,r*.89,.06)
      const q=polar(o,angle+.067,r*.89,.06)
      const tip=polar(o,angle,r*(i%4===0 ? .63 : .76),.07)
      tri(p,q,tip,red,.7*a,.7*a,a)
      glow(polar(o,angle,r,.089),red,a*.46,.55)
    }
  }

  function update(dt) {
    for (let i=live.length-1;i>=0;i--) {
      const fx=live[i]
      const {o,options,random:rnd} = fx
      const t=clamp(fx.age/fx.duration)
      fx.age+=dt
      if(t>=1) {
        live[i]=live[live.length-1]
        live.pop()
        continue
      }
      switch(fx.type) {
        case 'slash': slash(o,t,options,rnd); break
        case 'ice': ice(o,t,options,rnd); break
        case 'fire': fire(o,t,options,rnd); break
        case 'thunder': thunder(o,t,options,rnd); break
        case 'potion': case 'level': blessing(o,t,rnd,fx.type==='level'); break
        case 'warning': warning(o,t,options); break
        case 'death':
          sparks(offset(o,0,.44,0),t,rnd,43,0xe23b12,.94,1.53,1.19)
          glow(offset(o,0,.81+t*.38,0),red,(1-t)*.61,.71,1.56)
          break
        case 'impact': {
          const c=options.color ?? 0xffaa66
          sparks(o,t,rnd,23,c,1.21,.86)
          glow(o,c,(1-t)**2,.97)
          glow(o,white,(1-t)**3,1.27,.12)
          break
        }
        case 'orb': {
          const c=options.color ?? frost
          const r=(options.scale ?? 1)*(1-t)
          glow(o,c,(1-t)*.37,.412*r)
          glow(offset(o,(rnd[0]-.5)*t*.41,t*rnd[1]*.42,(rnd[2]-.5)*t*.41),c,1-t,.094*r)
          break
        }
      }
    }
    flush()
  }
  function clear() {
    live.length=0
    flush()
  }
  return {update,emit,clear}
}
