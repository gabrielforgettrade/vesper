import * as T from 'three'
import {FullScreenQuad} from 'three/addons/postprocessing/Pass.js'

// La lumière des torches est diffusée à résolution réduite avant le rendu final.
export function createPipeline(renderer) {
  const target=new T.WebGLRenderTarget(2,2)
  const a=new T.WebGLRenderTarget(2,2,{depthBuffer:false})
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
    uniform float threshold;
    vec3 sampleLight(vec2 uv){
      vec3 c=texture2D(src,uv).rgb;
      float f=max(c.r,max(c.g,c.b));
      return c*mix(1.,smoothstep(.41,.93,f),threshold);
    }
    void main(){
      vec3 l=sampleLight(v)*.23;
      l+=.31*(sampleLight(v+stepUV*1.38)+sampleLight(v-stepUV*1.38));
      l+=.075*(sampleLight(v+stepUV*3.22)+sampleLight(v-stepUV*3.22));
      gl_FragColor=vec4(l,1.);
    }`,{src:{value:null},stepUV:{value:new T.Vector2()},threshold:{value:1}})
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
    }`,{src:{value:target.texture},glow:{value:b.texture}})
  return {
    resize(q){
      const {width:w,height:h}=renderer.domElement
      target.samples=q===2?4:0
      target.setSize(w,h);a.setSize(Math.ceil(w/4),Math.ceil(h/4));b.setSize(a.width,a.height)
    },
    render(scene,cam,q){
      if(q===0){renderer.render(scene,cam);return}
      renderer.setRenderTarget(target);renderer.render(scene,cam)
      const u=blur.material.uniforms
      u.src.value=target.texture;u.threshold.value=1;u.stepUV.value.set(1/a.width,0)
      renderer.setRenderTarget(a);blur.render(renderer)
      u.src.value=a.texture;u.threshold.value=0;u.stepUV.value.set(0,1/a.height)
      renderer.setRenderTarget(b);blur.render(renderer)
      renderer.setRenderTarget(null);tone.render(renderer)
    }
  }
}
