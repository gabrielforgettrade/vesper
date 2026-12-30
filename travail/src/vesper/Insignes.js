import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

// Le même emblème en tissu et en bronze. Tous les objets restent dans
// l’emprise des colonnes ou de la table déjà réservée sur le plan.
function tissu(ossuaire) {
  const c = document.createElement('canvas');
  c.width = 256; c.height = 512;
  const ctx = c.getContext('2d');
  ctx.fillStyle = ossuaire ? '#0e4a52' : '#921934';
  ctx.fillRect(0,0,256,512);
  ctx.strokeStyle = ctx.fillStyle = '#eeb963';
  function filet(points,width) {
    ctx.beginPath();
    for (const [x,y] of points) ctx.lineTo(x,y);
    ctx.lineWidth = width;
    ctx.stroke();
  }
  for (const k of [10,22]) filet([[k,0],[k,390-k],[128,480-k],[256-k,390-k],[256-k,0]],k===10?6:2);
  ctx.beginPath();
  ctx.arc(128,156,73,0,2*Math.PI);
  ctx.lineWidth = 5;
  ctx.stroke();
  for (let i=0; i<12; i++) {
    const a = i*Math.PI/6;
    ctx.fillRect(125+87*Math.cos(a),153+87*Math.sin(a),6,6);
  }
  filet([[58,115],[128,291],[198,115]],12);
  filet([[128,43],[128,370]],5);
  filet([[128,90],[153,156],[128,222],[103,156],[128,90]],7);
  ctx.fill();
  ctx.fillStyle = '#07102036';
  for (let i=0; i<512; i+=4) ctx.fillRect(0,i,256,1);
  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace;
  return map;
}

export function ornerCrypte(dungeon, supports) {
  const group = new THREE.Group();
  group.name = 'vesper.insignes';
  const map = tissu(dungeon.seed === 20261231);
  const cloth = new THREE.MeshStandardMaterial({
    map, emissiveMap:map, emissive:0xffffff, emissiveIntensity:0.115,
    roughness:0.96, side:THREE.DoubleSide,
  });
  const bronze = new THREE.MeshStandardMaterial({
    color:0xeeb266, metalness:0.65, roughness:0.42, emissive:0xb9570e, emissiveIntensity:0.26,
  });
  const drapes = [], metal = [];
  for (const {x,y,z,side} of supports) {
    const flag = new THREE.PlaneGeometry(1.26,2.72,36,22);
    const p = flag.attributes.position;
    for (let i=0; i<p.count; i++) {
      const u = flag.attributes.uv.getX(i), v = flag.attributes.uv.getY(i);
      const phase = u*16 + v*0.72 + x;
      const fold = Math.sin(phase)*0.054 + Math.sin(phase*2.4)*0.015;
      const tail = (1-v)**5 * (0.82*Math.abs(u-0.5) + 0.05*Math.sin(101*u+x));
      p.setXYZ(i, p.getX(i), p.getY(i)+tail, (fold + 0.115*(1-v))*side);
    }
    flag.computeVertexNormals();
    flag.translate(x,y-1.36,z);
    drapes.push(flag);
    metal.push(new THREE.CylinderGeometry(0.034,0.034,1.61,10).rotateZ(Math.PI/2).translate(x,y,z));
    for (const sign of [-1,1]) metal.push(new THREE.OctahedronGeometry(0.075).translate(x+0.8*sign,y,z));
  }
  const a = dungeon._altar;
  const cy = a.y + 2.36, cz = a.z - 0.38;
  for (const radius of [0.58,0.72]) metal.push(new THREE.TorusGeometry(radius,0.025,7,60).translate(a.x,cy,cz));
  metal.push(new THREE.CylinderGeometry(0.023,0.051,2.18,8).translate(a.x,cy,cz));
  for (let i=0; i<12; i++) {
    const length = i%3 === 0 ? 0.41 : 0.18;
    metal.push(new THREE.ConeGeometry(0.086,length,5).translate(0,0.685+length/2,0)
      .rotateZ(i*Math.PI/6).translate(a.x,cy,cz));
  }
  function ajouter(parts, material) {
    if (!parts.length) return;
    const geo = mergeGeometries(parts.map(g=>g.index ? g.toNonIndexed() : g));
    for (const g of parts) g.dispose();
    group.add(new THREE.Mesh(geo,material));
  }
  ajouter(drapes,cloth);
  ajouter(metal,bronze);
  const crystal = new THREE.Mesh(new THREE.OctahedronGeometry(0.23),
    new THREE.MeshStandardMaterial({color:0x8b1405,roughness:0.16,emissive:0xff420c,emissiveIntensity:0.55}));
  crystal.position.set(a.x,cy,cz+0.015);
  crystal.scale.y = 2;
  group.add(crystal);
  dungeon.group.add(group);
  return () => {
    group.removeFromParent();
    for (const mesh of group.children) mesh.geometry.dispose();
    map.dispose();
    cloth.dispose();
    bronze.dispose();
    crystal.material.dispose();
  };
}
