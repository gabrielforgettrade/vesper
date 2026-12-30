import {PointLight, MathUtils} from 'three'
import {crypt, floorY} from './terrain.js'

export function createCryptLighting(scene) {
  const {entry,start,end,z}=crypt, y=floorY(z)
  // Les brasiers éclairent les côtés. Au-dessus des combattants, une lumière
  // plus neutre détache les armes de la voûte sans halo devant la caméra.
  const passage=new PointLight(0xc5dcff,15,6.5,1.7)
  passage.position.set((entry+start)/2,y+3.5,z)
  const oculus=new PointLight(0x7ecbff,22,9.5,1.7)
  oculus.position.set(end-2.3,y+3.4,z)
  scene.add(passage,oculus)

  return (t,p)=>{
    // La salle reste lisible depuis la cour, même avant de franchir le seuil.
    const inside=MathUtils.smoothstep(p.x,entry,start)
    passage.intensity=15+3*inside
    oculus.intensity=22+4*inside+Math.sin(t*1.4)
  }
}
