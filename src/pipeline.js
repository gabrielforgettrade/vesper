import * as T from 'three'
import {FullScreenQuad} from 'three/addons/postprocessing/Pass.js'

// La lumière des torches est diffusée à résolution réduite avant le rendu final.
export function createPipeline(renderer) {
  // Three initialise les tampons au premier rendu. Garder un nombre d'échantillons
  // fixe par cible, même quand les deux qualités ont la même résolution.
  const standard=new T.WebGLRenderTarget(1,1)
  // Le flou et la composition ne lisent que la couleur après le rendu MSAA.
  const msaa=new T.WebGLRenderTarget(1,1,{samples:4,resolveDepthBuffer:false})
  let target=standard
  const a=new T.WebGLRenderTarget(1,1,{depthBuffer:false})
  const b=a.clone()
  function pass(fragmentShader,uniforms) {
    return new FullScreenQuad(new T.ShaderMaterial({
      uniforms,vertexShader:`varying vec2 v;void main(){v=uv;gl_Position=vec4(position,1.);}`,
      fragmentShader:`varying vec2 v;uniform sampler2D src;\n`+fragmentShader,
      depthWrite:false,depthTest:false
    }))
  }
  const blur=pass(`
    uniform vec2 stepUV;
    vec3 sampleLight(vec2 uv){
      vec3 c=texture2D(src,uv).rgb;
      // La passe verticale relit la lumière déjà filtrée.
      if(stepUV.x==0.)return c;
      float f=max(c.r,max(c.g,c.b));
      return c*smoothstep(.41,.93,f);
    }
    void main(){
      vec3 l=sampleLight(v)*.23;
      l+=.31*(sampleLight(v+stepUV*1.38)+sampleLight(v-stepUV*1.38));
      l+=.075*(sampleLight(v+stepUV*3.22)+sampleLight(v-stepUV*3.22));
      gl_FragColor=vec4(l,1.);
    }`,{src:{value:null},stepUV:{value:new T.Vector2()}})
  const tone=pass(`
    uniform sampler2D glow;
    void main(){
      vec3 c=texture2D(src,v).rgb;
      vec3 light=texture2D(glow,v).rgb;
      c+=.39*light;
      c=pow(c,vec3(1.05,1.037,1.015))*vec3(1.03,1.065,1.078);
      c=c/(1.+.23*c)*1.07;
      c+=.0013*fract(sin(dot(v,vec2(62.9898,78.233)))*43758.5453);
      gl_FragColor=vec4(c,1.);
      #include <colorspace_fragment>
    }`,{src:{value:null},glow:{value:b.texture}})
  const u=blur.material.uniforms
  const horizontal=new T.Vector2(),vertical=new T.Vector2()
  return {
    resize(q){
      if(q===0){
        for(const buffer of [standard,msaa,a,b])buffer.dispose()
        return
      }
      const {width,height}=renderer.domElement
      const w=Math.max(1,width),h=Math.max(1,height)
      // setSize libère aussi la cible inactive si sa taille est devenue obsolète.
      standard.setSize(w,h)
      msaa.setSize(w,h)
      target=q===2?msaa:standard
      tone.material.uniforms.src.value=target.texture
      a.setSize(Math.ceil(w/4),Math.ceil(h/4))
      b.setSize(a.width,a.height)
      horizontal.set(1/a.width,0)
      vertical.set(0,1/a.height)
    },
    render(scene,cam,q){
      if(q===0){renderer.render(scene,cam);return}
      renderer.setRenderTarget(target);renderer.render(scene,cam)
      u.src.value=target.texture;u.stepUV.value=horizontal
      renderer.setRenderTarget(a);blur.render(renderer)
      u.src.value=a.texture;u.stepUV.value=vertical
      renderer.setRenderTarget(b);blur.render(renderer)
      renderer.setRenderTarget(null);tone.render(renderer)
    }
  }
}
