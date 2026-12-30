// Vesper R6 — deux sanctuaires après la Vigile. Géométrie et motifs originaux.
// Les profils Économie et Ultra partagent les maillages, la grille et les repères.
import * as THREE from 'three';

const TAU = 2 * Math.PI;
const { cos, sin, abs, min, max, hypot } = Math;
const vec = (x, y, z) => new THREE.Vector3(x, y, z);
const BASE = 18;
const HALF = 22;
const CELL = 0.5;

// Le contour est à la fois la ligne de construction du parapet et la limite
// physique. L'octogone laisse de longues diagonales, le cloître quatre absides.
function plan(ice) {
  const corners = [];
  const side = ice
    ? [[-BASE * Math.tan(Math.PI / 8), -BASE], [BASE * Math.tan(Math.PI / 8), -BASE]]
    : [[-6, -BASE], [6, -BASE], [6, -13], [13, -13], [13, -6]];
  for (let i = 0; i < 4; i++) {
    const a = TAU * i / 4;
    for (const [x, z] of side) corners.push([x*cos(a)-z*sin(a), x*sin(a)+z*cos(a)]);
  }
  const islands = [];
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    islands.push(ice ? [sx*11, sz*7] : [sx*9, sz*9]);
  }
  function margin(x, z) {
    const u = max(abs(x), abs(z)), v = min(abs(x), abs(z));
    let dist = ice ? BASE - max(u, (u+v)*Math.SQRT1_2)
      : min(BASE-u, max(13-u, 6-v));
    for (const [px, pz] of islands) dist = min(dist, hypot(x-px, z-pz)-1.25);
    // Les fûts débordent du parapet, en particulier aux angles rentrants.
    for (const [px, pz] of corners) dist = min(dist, hypot(x-px, z-pz)-0.74);
    return dist;
  }
  return { corners, islands, margin };
}

function navigation(margin, heightAt) {
  const W = HALF * 2 / CELL;
  const data = new Uint8Array(W * W), clearance = new Float32Array(W * W);
  for (let i = 0; i < data.length; i++) {
    const x = ((i % W)+0.5) * CELL - HALF, z = (Math.floor(i/W)+0.5) * CELL - HALF;
    const d = margin(x, z) - 0.38;
    data[i] = d > 0 ? 1 : 0;
    clearance[i] = max(0, d);
  }
  const idx = (x, z) => abs(x) < HALF && abs(z) < HALF
    ? Math.floor((z+HALF)/CELL)*W + Math.floor((x+HALF)/CELL) : -1;
  const spawns = { player: [], boss: [], enemy: [], loot: [], prop: [], light: [] };
  const add = (kind, x, z) => spawns[kind].push({ x, z, y: heightAt(x, z) });
  add('player', 1.2, 13.8);
  add('boss', 0, -2.6);
  for (let i=0; i<20; i++) {
    const a = TAU*i/20, r = 7.5 + (i%3);
    add('enemy', r*cos(a), r*sin(a));
    if (!(i%2)) add('loot', 6*cos(a), 6*sin(a));
  }
  return {
    rooms: [{ id:0, kind:'arena', grand:true, cx:0, cz:0, w:36, d:36,
      minX:-BASE, maxX:BASE, minZ:-BASE, maxZ:BASE, doors:[], bays:null }],
    bounds: { minX:-HALF, maxX:HALF, minZ:-HALF, maxZ:HALF, minY:-5, maxY:19 },
    navMask: { data, clearance, W, cell:CELL, originX:-HALF, originZ:-HALF },
    nav: (x, z) => data[idx(x,z)] === 1,
    clearanceAt: (x, z) => clearance[idx(x,z)] ?? 0,
    heightAt, spawns, limit:16.3,
  };
}

// Une seule texture au sol. Les fêlures et joints s'arrêtent sous les
// incrustations, le centre reste discret pour la lecture des attaques.
function pavement(ice, rand, islands) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 1024;
  const ctx = canvas.getContext('2d');
  ctx.translate(512,512);
  ctx.scale(512/HALF,512/HALF);
  ctx.fillStyle = ice ? '#203753' : '#111c24';
  ctx.fillRect(-HALF,-HALF,HALF*2,HALF*2);
  function pool(x,z,r,tone) {
    const g = ctx.createRadialGradient(x,z,0,x,z,r);
    g.addColorStop(0,tone);
    g.addColorStop(1,'transparent');
    ctx.fillStyle = g;
    ctx.fillRect(x-r,z-r,2*r,2*r);
  }
  if (ice) {
    for (let i=0; i<110; i++) {
      let x = rand()*44-22, z = rand()*44-22;
      pool(x,z,1+rand()*5, i%2 ? '#488fc839' : '#26306064');
      ctx.beginPath();
      ctx.moveTo(x,z);
      let angle = rand()*TAU;
      for (let j=0; j<10; j++) {
        angle += rand()-0.5;
        x += cos(angle)*rand();
        z += sin(angle)*rand();
        ctx.lineTo(x,z);
        if (j%3===1) {
          ctx.lineTo(x+cos(angle+1.8)*0.5,z+sin(angle+1.8)*0.5);
          ctx.moveTo(x,z);
        }
      }
      ctx.strokeStyle = '#9de5fe46';
      ctx.lineWidth = 0.018+rand()*0.043;
      ctx.stroke();
    }
  } else {
    for (let i=-16;i<16;i++) for (let j=-12;j<12;j++) {
      const x = (j+(i%2)*0.5)*2, z = i*1.5;
      ctx.fillStyle = 'hsl('+(160+rand()*32)+',19%,'+(19+rand()*9)+'%)';
      ctx.fillRect(x,z,1.93,1.44);
      ctx.fillStyle = '#94b9a342';
      ctx.fillRect(x,z,1.93,0.055);
      if (rand()<0.38) pool(x,z,1+rand()*2,'#366a3291');
    }
  }
  for (let i=0;i<5600;i++) {
    ctx.fillStyle = ice ? '#b5e6fc42' : i%9 ? '#07100d53' : '#bd36509c';
    ctx.fillRect(rand()*44-22,rand()*44-22,0.04+rand()*0.12,0.04+rand()*0.06);
  }
  const arms = ice ? 8 : 12;
  ctx.strokeStyle = ice ? '#a1eeff67' : '#d0af6a81';
  for (const r of [3.95,4.15,6.8,7.22,10.6]) {
    ctx.beginPath();
    ctx.arc(0,0,r,0,TAU);
    ctx.lineWidth = r===6.8 ? 0.12 : 0.046;
    ctx.stroke();
  }
  for (let i=0;i<arms;i++) {
    ctx.rotate(TAU/arms);
    ctx.beginPath();
    ctx.moveTo(0,4.15);
    if (ice) {
      ctx.lineTo(-1.35,6.8);
      ctx.lineTo(0,10.6);
      ctx.lineTo(1.35,6.8);
    } else {
      ctx.bezierCurveTo(-3,7,-1,9,0,10.6);
      ctx.bezierCurveTo(1,9,3,7,0,4.15);
    }
    ctx.closePath();
    ctx.stroke();
  }
  const edges = ctx.createRadialGradient(0,0,8,0,0,20);
  edges.addColorStop(0,'transparent');
  edges.addColorStop(1,'#050d17bf');
  ctx.fillStyle = edges;
  ctx.fillRect(-HALF*2,-HALF*2,HALF*4,HALF*4);
  for (const [x,z] of islands) {
    pool(x,z,4,ice ? '#64efffb4' : '#91db6d95');
    pool(x,z,2.1,'#090f23f2');
  }
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 4;
  return map;
}

// Un lot opaque à couleurs de sommet. On calcule l'éclairage des facettes
// à la construction, sans ombres dynamiques ni lumière par cristal.
function sculpture() {
  const xyz = [], rgb = [];
  function tri(a,b,c,lo,hi,scale) {
    xyz.push(a.x,a.y,a.z,b.x,b.y,b.z,c.x,c.y,c.z);
    for (const color of [lo,hi,hi]) rgb.push(color.r*scale,color.g*scale,color.b*scale);
  }
  function spire(a,b,w,t,base,tip=base,n=6) {
    const axis = b.clone().sub(a).normalize();
    const u = vec(0,0,0).crossVectors(axis,abs(axis.y)>0.9 ? vec(1,0,0) : vec(0,1,0)).normalize();
    const v = vec(0,0,0).crossVectors(axis,u);
    const lo = new THREE.Color(base), hi = new THREE.Color(tip);
    let p = a.clone().addScaledVector(u,w), q = b.clone().addScaledVector(u,t);
    for (let i=1;i<=n;i++) {
      const angle = TAU*i/n;
      const dir = u.clone().multiplyScalar(cos(angle)).addScaledVector(v,sin(angle));
      const next = a.clone().addScaledVector(dir,w), top = b.clone().addScaledVector(dir,t);
      const brightness = 0.65+0.3*dir.y-0.22*dir.x+0.14*dir.z;
      tri(q,p,next,hi,lo,brightness);
      if (t) {
        tri(next,q,top,lo,hi,brightness);
        tri(b,q,top,hi,hi,1);
      }
      p = next;
      q = top;
    }
  }
  function geometry() {
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position',new THREE.Float32BufferAttribute(xyz,3));
    geo.setAttribute('color',new THREE.Float32BufferAttribute(rgb,3));
    return geo;
  }
  return { spire, geometry };
}

// Voûte panoramique périodique. Le déplacement lent autour de l'axe vertical
// ne modifie ni les sommets ni la texture après la construction.
function firmament(ice,rand) {
  const sky = document.createElement('canvas');
  sky.width = 1024;
  sky.height = 512;
  const c = sky.getContext('2d');
  const gradient = c.createLinearGradient(0,0,0,300);
  gradient.addColorStop(0,ice ? '#080f29' : '#170f20');
  gradient.addColorStop(0.5,ice ? '#182856' : '#142a32');
  gradient.addColorStop(0.84,ice ? '#579acc' : '#498a75');
  gradient.addColorStop(1,ice ? '#112244' : '#1a292a');
  c.fillStyle = gradient;
  c.fillRect(0,0,1024,512);
  for (let i=0; i<720; i++) {
    c.fillStyle = i%4 ? '#ffffff72' : '#ffffffc2';
    c.fillRect(1024*rand(),220*rand(),1,1);
  }
  if (ice) {
    for (let i=0;i<1024;i++) {
      const a = TAU*i/1024, y = 215+12*cos(7*a)+11*sin(4*a)+5*sin(14*a);
      const ray = c.createLinearGradient(0,y-80-30*rand(),0,y+8);
      ray.addColorStop(0,'transparent');
      ray.addColorStop(0.34,'#b994ff45');
      ray.addColorStop(0.76,'#23f7dc86');
      ray.addColorStop(0.91,'#5afeecca');
      ray.addColorStop(1,'transparent');
      c.fillStyle = ray;
      c.fillRect(i,y-110,1,118);
    }
  }
  const map = new THREE.CanvasTexture(sky);
  map.colorSpace = THREE.SRGBColorSpace;
  return map;
}

function monument(ice, rand, layout, heightAt) {
  const { spire, geometry } = sculpture();
  const stone = ice ? 0x25365b : 0x35313d;
  const rim = ice ? 0x658bbb : 0x817044;
  const light = ice ? 0x98ffff : 0xffc668;
  const accent = ice ? 0x338ed4 : 0xbe174b;
  function crystal(x,y,z,h,w,dx,dz) {
    const mid = vec(x+dx*0.72,y+h*0.72,z+dz*0.72);
    spire(vec(x,y,z),mid,w*0.64,w,0x253669,0x379bd4);
    spire(mid,vec(x+dx,y+h,z+dz),w,0,0x379bd4,0xc6ffff);
  }
  function rose(p,size) {
    // Deux couronnes de pétales carmin, un pistil ambré.
    for (let i=0; i<8; i++) {
      const a = TAU*i/8;
      const tip = vec(p.x+size*cos(a),p.y+size*(0.55+0.32*(i%2)),p.z+size*sin(a));
      spire(p,tip,size*0.44,0,0x830b32,i%2 ? 0xff3154 : 0xff8893,4);
    }
    spire(p,vec(p.x,p.y+size,p.z),size*0.24,0,0xff6e3b,light,4);
  }
  function thorn(x,y,z,h,angle) {
    let p = vec(x,y,z);
    for (let i=1;i<=9;i++) {
      const a = angle+i*0.76;
      const q = vec(x+0.72*cos(a),y+i*h/9,z+0.72*sin(a));
      spire(p,q,0.14,0.105,0x212432,0x49613d,4);
      spire(p,vec(q.x+0.45*cos(a),q.y-0.12,q.z+0.45*sin(a)),0.15,0,0x235648,0x97d47a,4);
      if (i%4===1) rose(q,0.32);
      p = q;
    }
  }
  function column(x,y,z,h) {
    const at = d => vec(x,y+d,z);
    spire(at(-0.75),at(0.52),0.96,0.84,stone,rim,8);
    spire(at(0.52),at(h),0.68,0.52,stone,ice ? 0x45639e : 0x525262,8);
    for (const d of [0.85,h-0.32,h]) spire(at(d),at(d+0.16),0.78,0.77,stone,rim,8);
    spire(at(h),at(h+1.6),0.6,0,rim,light,8);
    if (!ice) thorn(x,y,z,h,rand()*TAU);
  }

  // Parapet sur le relief. Chaque tronçon court suit les mêmes hauteurs
  // que la grille et laisse les passages des absides entièrement libres.
  const { corners, islands } = layout;
  for (let i=0;i<corners.length;i++) {
    const [x,z] = corners[i], [endX,endZ] = corners[(i+1)%corners.length];
    const dx = endX-x, dz = endZ-z;
    const count = Math.ceil(hypot(dx,dz)/1.5);
    for (let k=0;k<count;k++) {
      const px = x+dx*k/count, pz = z+dz*k/count;
      const qx = x+dx*(k+1)/count, qz = z+dz*(k+1)/count;
      const from = vec(px,heightAt(px,pz)+0.19,pz), to = vec(qx,heightAt(qx,qz)+0.19,qz);
      spire(from,to,0.55,0.55,stone,stone,4);
      from.y += 0.55;
      to.y += 0.55;
      spire(from,to,0.09,0.09,rim,ice ? light : rim,5);
      if (ice) crystal(px,from.y-0.52,pz,0.5+rand()*1.7,0.24,px*0.024,pz*0.024);
      else if (!(k%2)) rose(from,0.45);
    }
    const y = heightAt(x,z);
    column(x,y,z,2.7+rand()*3);
  }
  for (const [x,z] of islands) {
    const y = heightAt(x,z);
    if (ice) {
      for (let i=0;i<7;i++) {
        const a = TAU*i/7;
        crystal(x+0.4*cos(a),y-0.24,z+0.4*sin(a),1.5+rand(),0.27,0.7*cos(a),0.7*sin(a));
      }
      crystal(x,y-0.35,z,4.1,0.62,0.1,-0.16);
    } else {
      column(x,y,z,2.35);
      rose(vec(x,y+3.1,z),1.03);
    }
  }
  // Sanctuaire au nord, terrasses secondaires aux autres points cardinaux.
  for (let side=0;side<4;side++) {
    const a = side*TAU/4;
    const y = heightAt(BASE*sin(a),-BASE*cos(a));
    const local = (u,h,d=19.2) => vec(u*cos(a)+d*sin(a),y+h,u*sin(a)-d*cos(a));
    const H = side===0 ? 6.8 : 4.4;
    for (const sign of [-1,1]) {
      const p = local(sign*4.8,0);
      column(p.x,y,p.z,H);
      if (ice) {
        for (let i=0;i<4;i++) {
          const b = local(sign*(3.7-i*0.66),-1,21);
          crystal(b.x,b.y,b.z,H+3.4-i*1.28,0.46,sign*(i+1)*0.48*cos(a),sign*(i+1)*0.48*sin(a));
        }
      } else {
        let prev = local(sign*4.8,H);
        for (let i=1;i<=8;i++) {
          const t = i/8;
          const next = local(sign*4.8*(1-t*t),H+5.5*t);
          spire(prev,next,0.48,0.49,stone,rim,5);
          const vine = prev.clone();
          vine.y -= 1+rand()*2.5;
          spire(prev,vine,0.12,0,0x477a40,0x98ce79,4);
          if (!(i%2)) rose(vine,0.33);
          prev = next;
        }
      }
    }
    // Oculus : une étoile de givre ou une rosace à douze lobes.
    const mid = H-1.1, r = side===0 ? 2.8 : 2;
    const point = (angle,radius) => local(radius*cos(angle),mid+radius*sin(angle),18.6);
    const n = ice ? 8 : 12;
    for (let i=0;i<n;i++) {
      const angle = i*TAU/n, step = TAU/n;
      const tip = point(angle,r), next = point(angle+step,r);
      const inner = point(angle+step*0.5,r*0.51);
      spire(tip,next,0.085,0.085,rim,light,4);
      spire(tip,inner,0.072,0.062,light,accent,4);
      spire(next,inner,0.072,0.062,light,accent,4);
      spire(point(angle,r*0.14),tip,ice ? 0.2 : 0.25,0,accent,light,4);
    }
    if (!ice) rose(point(0,0),r*0.41);
  }
  // Crêtes et ramures sur deux plans derrière le mur d'enceinte.
  for (let i=0;i<68;i++) {
    const a = TAU*(i+rand()*0.8)/68;
    const d = 26+rand()*9, x = d*cos(a), z = d*sin(a), h = 5+rand()*13;
    if (ice) {
      const mid = vec(x,h*0.6,z);
      spire(vec(x,-5,z),mid,7,2.25,0x10132d,0x2a4981);
      spire(mid,vec(x+rand()*4,h,z),2.25,0,0x2a4981,0x86bce2);
    } else {
      const crown = vec(x+rand()*5-2,h,z);
      spire(vec(x,-6,z),crown,1.65,0.45,0x0a1220,0x1c3633);
      for (let k=0;k<4;k++) {
        const branch = vec(x+rand()*9-4.5,h-1+rand()*4,z+rand()*7-3.5);
        spire(vec(x,h*0.55,z),branch,0.55,0.2,0x101923,0x2d4332,4);
        spire(branch,vec(branch.x,branch.y+2.1,branch.z),2.8,0,0x11312d,0x44805b,6);
      }
    }
  }
  return geometry();
}

export function buildRealm(dungeon, chapter, rand) {
  const ice = chapter===1, layout = plan(ice);
  const heightAt = (x,z) => dungeon._g(x,z);
  const result = navigation(layout.margin,heightAt);
  const objects = [];
  let dome, motes;
  dungeon._realm = {
    update(t) {
      dome.rotation.y = t*0.009;
      motes.rotation.y = t*0.025;
      motes.position.y = 0.48*sin(t*0.58);
    },
    dispose() {
      for (const obj of objects) {
        obj.removeFromParent();
        obj.geometry.dispose();
        obj.material.map?.dispose();
        obj.material.dispose();
      }
      objects.length = 0;
    },
  };
  function attach(obj, name) {
    obj.name = 'vesper:' + chapter + ':' + name;
    obj.userData.skyNoFog = true;
    // Les lots fusionnés incluent le sol entier ou tous les monuments.
    // Un seul rayon près des pieds ne doit pas effacer toute l’arène.
    obj.userData.noOcclude = true;
    objects.push(obj);
    dungeon.group.add(obj);
    dungeon._stats.batches++;
    if (obj.isMesh) {
      dungeon._stats.tris += (obj.geometry.index ?? obj.geometry.attributes.position).count / 3;
    }
    return obj;
  }
  function mesh(name, geometry, options) {
    return attach(new THREE.Mesh(geometry,new THREE.MeshBasicMaterial({ ...options, fog:false })),name);
  }
  // Un sommet par coin de case physique, au même niveau que les pieds.
  const W = result.navMask.W;
  const floor = new THREE.PlaneGeometry(HALF*2,HALF*2,W,W).rotateX(-Math.PI/2);
  const v = floor.attributes.position;
  for (let i=0;i<v.count;i++) v.setY(i,heightAt(v.getX(i),v.getZ(i)));
  const map = pavement(ice,rand,layout.islands);
  if (dungeon.engine.quality.eco) {
    mesh('sol',floor,{ map });
  } else {
    // La glace polie et la pierre humide reflètent les sources du combat.
    // Pas d'inscription aux cascades globales pour ce matériau temporaire.
    floor.computeVertexNormals();
    const surface = new THREE.MeshStandardMaterial({
      fog:false, map, color:0x8e9fb0, roughness:ice ? 0.37 : 0.71, metalness:ice ? 0.16 : 0.03,
      emissive:0xffffff, emissiveMap:map, emissiveIntensity:0.58,
    });
    surface.userData.noCSM = true;
    attach(new THREE.Mesh(floor,surface),'sol');
  }
  mesh('sanctuaire',monument(ice,rand,layout,heightAt),{ vertexColors:true, side:THREE.DoubleSide });
  dome = mesh('ciel',new THREE.SphereGeometry(48,48,24),{ side:THREE.BackSide, map:firmament(ice,rand) });
  dome.renderOrder = 2;

  const dust = [];
  for (let i=0;i<196;i++) {
    const a = TAU*rand(), radius = 4+16*rand();
    dust.push(radius*cos(a),0.7+rand()*7,radius*sin(a));
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position',new THREE.Float32BufferAttribute(dust,3));
  motes = attach(new THREE.Points(geo,new THREE.PointsMaterial({
    size:0.085, color:ice ? 0xa4f4ff : 0xffd291, fog:false,
    opacity:0.75, transparent:true, depthWrite:false, blending:THREE.AdditiveBlending,
  })),'pollen');

  if (!dungeon.engine.quality.eco) {
    for (const [x,z] of layout.islands) {
      dungeon.addTorch({
        kind:'point', type:'torch', position:[x,heightAt(x,z)+2.8,z],
        color:ice ? 0x56cfff : 0x71ffab, intensity:28, radius:16,
        flicker:0.09, priority:1.1, shadow:false,
      });
    }
  }
  return result;
}
