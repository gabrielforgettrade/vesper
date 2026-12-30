import * as THREE from 'three';

// Mode de secours pour les machines sans accélération WebGL matérielle.
// Le sol, les murs et les obstacles reprennent les volumes de la physique.
// Les personnages, armes, dépôts et marquages restent ceux du jeu.
const ACTORS = new Set(['hero', 'bestiary', 'loot', 'combat:ground', 'combat:fx',
  'combat:numbers', 'decals:telegraphs', 'decals:contact', 'vfx', 'director.shrines']);

const BOSS_TINTS = {
  ysilde: { char:0x365d82, basalt:0xb9e0ef, metal:0x76bbd5, plate:0x4082ad, core:0x9dffff, cloth:0x253965 },
  orven: { char:0x357350, basalt:0xc29770, metal:0xce9651, plate:0x9d6439, core:0xff3156, cloth:0x6a1637 },
};

// Matériau d’éclairage précalculé pour les armures sans éclairage PBR.
// Une seule lecture de texture donne le liseré froid et le reflet chaud.
function armure() {
  const cv = document.createElement('canvas');
  cv.width = cv.height = 128;
  const ctx = cv.getContext('2d');
  const pixels = ctx.createImageData(128,128);
  for (let i = 0; i < 128*128; i++) {
    const x = ((i % 128) - 63.5)/64, y = (63.5-Math.floor(i/128))/64;
    const z = Math.sqrt(Math.max(0,1-x*x-y*y));
    const edge = Math.pow(1-z,2);
    const sun = Math.max(0,-.54*x+.75*y+.38*z);
    const gleam = Math.pow(Math.max(0,-.39*x+.65*y+.65*z),15);
    const sky = Math.max(0,.83*x+.52*y+.2*z);
    const diffuse = .26 + .53*sun + .18*sky + .35*gleam;
    pixels.data.set([255*diffuse+100*edge,248*diffuse+60*sky+172*edge,
      226*diffuse+117*sky+220*edge+19,255],i*4);
  }
  ctx.putImageData(pixels,0,0);
  const texture = new THREE.CanvasTexture(cv);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

function stone(floor) {
  const cv = document.createElement('canvas');
  cv.width = cv.height = 256;
  const ctx = cv.getContext('2d');
  let seed = floor ? 119 : 1197;
  const rand = () => (seed = Math.imul(1664525, seed) + 1013904223 >>> 0) / 4294967296;
  const h = floor ? 64 : 32;
  ctx.fillStyle = '#161621';
  ctx.fillRect(0,0,256,256);
  for (let row = 0; row < 256/h; row++) {
    const y = row*h;
    for (let col = 0; col < 4; col++) {
      const x = col*64-(row % 2)*32;
      const hue = 222 + rand()*16;
      const lum = (floor ? 41 : 32) + rand()*11;
      for (const left of [x, x+256]) {
        ctx.fillStyle = 'hsl('+hue+' 10% '+lum+'%)';
        ctx.fillRect(left+1,y+1,62,h-2);
        ctx.fillStyle = '#ece7ce45';
        ctx.fillRect(left+2,y+1,60,1);
        ctx.fillStyle = '#08081680';
        ctx.fillRect(left+1,y+h-3,62,2);
      }
    }
  }
  for (let i=0; i<10500; i++) {
    ctx.fillStyle = rand() < 0.5 ? '#16122125' : '#ffefcf18';
    ctx.fillRect(rand()*256,rand()*256,rand()*4+1,rand()*2+1);
  }
  const tex = new THREE.CanvasTexture(cv);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function masonry(floor) {
  const material = new THREE.ShaderMaterial({
    uniforms: {
      tiles: {value:stone(floor)},
      fires: {value:Array.from({length:4}, () => new THREE.Vector3(500,-500,500))},
      player: {value:new THREE.Vector3()},
      ember: {value:0},
    },
    vertexShader: `
      varying vec3 vPos;
      varying vec3 vNormalW;
      void main() {
        vec4 p = modelMatrix * instanceMatrix * vec4(position,1.);
        vPos = p.xyz;
        vNormalW = normal;
        gl_Position = projectionMatrix * viewMatrix * p;
      }`,
    fragmentShader: `
      uniform sampler2D tiles;
      uniform vec3 fires[4], player;
      uniform float ember;
      varying vec3 vPos;
      varying vec3 vNormalW;
      void main() {
        vec3 n = vNormalW;
        vec2 t = abs(n.y) > 0.5 ? vPos.xz : vec2(abs(n.x) > 0.5 ? vPos.z : vPos.x, vPos.y);
        vec3 albedo = texture2D(tiles, t * 0.34).rgb;
        vec3 light = mix(vec3(.16,.22,.39), vec3(.46,.18,.16),ember) * (.70 + .30 * n.y + .12 * n.x);
        vec3 d = player - vPos;
        light += vec3(.70,.84,1.) * (3.5 / (1. + dot(d,d)));
        for (int i=0; i<4; ++i) {
          vec3 v = fires[i] - vPos;
          light += vec3(1.,.49,.18) * (8.2 / (1. + dot(v,v))) * (.68 + .32 * dot(normalize(v),n));
        }
        vec3 mist = mix(vec3(.018,.021,.044), vec3(.075,.017,.012),ember);
        gl_FragColor = vec4(mix(light * albedo, mist, smoothstep(10.,37.,distance(vPos,cameraPosition))), 1.);
        #include <colorspace_fragment>
      }`,
  });
  return material;
}

export class EcoRenderer {
  constructor(engine) {
    this.engine = engine;
    this.world = new THREE.Scene();
    this.actorMaterials = new WeakMap();
    this.reflets = armure();
    this.geometry = new THREE.BoxGeometry();
    this.floor = masonry(true);
    this.wall = masonry(false);
    this.iron = new THREE.MeshMatcapMaterial({color:0xb48554});
    this.flame = new THREE.MeshBasicMaterial({color:0xffbc51});
    this.light = new THREE.OctahedronGeometry();
    this.sky = new THREE.Color(0x202239);
    this.fog = new THREE.Fog(0x202239, 14, 38);
    this.mask = null;
  }

  _layout(dungeon, physics) {
    for (const mesh of this.world.children) mesh.dispose();
    this.world.clear();
    this.mask = dungeon.navMask;
    this.arena = dungeon.mode === 'arena';
    // Les royaumes ont déjà un décor fusionné et éclairé par sommet.
    if (dungeon.chapter) {
      this.torches = [];
      this.sky.set(dungeon.chapter === 1 ? 0x173551 : 0x16362f);
      this.fog.color.copy(this.sky);
      return;
    }
    this.sky.set(this.arena ? 0x461e19 : 0x202239);
    this.fog.color.copy(this.sky);
    const floor = [], walls = [], trim = [], flames = [];
    const box = (arr,x,y,z,w,h,d) => {
      arr.push(new THREE.Matrix4().makeScale(w,h,d).setPosition(x,y,z));
    };
    const y = dungeon.floorY;
    box(floor,0,y-0.18,0,140,0.30,140);
    // Sur la grille, marches et autel sont des obstacles de pleine hauteur.
    // Conserver leur emprise au sol, avec une silhouette basse côté caméra.
    const altar = this.arena ? null : dungeon._altar;
    for (const b of physics.world.boxes) {
      const x = (b.minX+b.maxX)*0.5, z = (b.minZ+b.maxZ)*0.5;
      const w = b.maxX-b.minX, d = b.maxZ-b.minZ;
      const dais = altar && b.kind === 0 && Math.abs(x-altar.x) < 3.6 &&
        z >= altar.z-1.5 && z <= altar.z+2.8 && w <= 5 && d <= 5;
      if (dais) {
        box(walls,x,y+0.05,z,w,0.26,d);
        continue;
      }
      const h = b.maxY-b.minY;
      box(walls,x,b.minY+h/2,z,w,h,d);
      if (b.kind === 0 && (w>1 || d>1)) {
        box(trim,x,y+0.28,z,w+0.032,0.075,d+0.032);
        box(trim,x,y+3.72,z,w+0.032,0.12,d+0.032);
      }
    }
    if (altar) {
      const {x,z} = altar;
      for (let i=0; i<3; i++) {
        box(walls,x,y+0.23+i*0.14,z+0.60-i*0.16,4.7-i*0.28,0.16,3.5-i*0.32);
      }
      box(walls,x,y+1.04,z,2.8,0.84,1.15);
      box(walls,x,y+1.53,z,3.15,0.18,1.42);
      box(trim,x,y+1.42,z,3.05,0.07,1.36);
      for (let i=-4; i<=4; i++) {
        const h=0.12+(4-Math.abs(i))*0.09;
        box(trim,x+i*0.26,y+1.0,z+0.59,0.06,h,0.05);
        box(flames,x+i*0.26,y+1.78+h,z,0.055,0.11,0.055);
        box(trim,x+i*0.26,y+1.67+h/2,z,0.065,h+0.1,0.065);
      }
    }
    this.torches = dungeon._torches.map(t=>t.position.clone());
    if (!this.torches.length) {
      for (let i=0; i<8; i++) {
        const a = i * Math.PI / 4;
        this.torches.push(new THREE.Vector3(10*Math.cos(a), y+1.35, 10*Math.sin(a)));
      }
    }
    for (const p of this.torches) {
      if (altar && Math.abs(p.z-altar.z-2.1) < 0.2 && Math.abs(Math.abs(p.x-altar.x)-2.9) < 0.2) {
        box(walls,p.x,y+0.60,p.z,0.56,1.24,0.56);
        box(trim,p.x,y+1.22,p.z,0.68,0.1,0.68);
        box(walls,p.x,y+1.34,p.z,0.77,0.18,0.77);
        box(flames,p.x,y+1.63,p.z,0.32,0.58,0.32);
      }
      box(trim,p.x,p.y-0.34,p.z,0.11,0.65,0.11);
      box(trim,p.x,p.y-0.10,p.z,0.24,0.09,0.24);
      box(flames,p.x,p.y+0.10,p.z,0.12,0.28,0.12);
    }
    for (const [list,mat] of [[walls,this.wall],[floor,this.floor],[trim,this.iron],[flames,this.flame]]) {
      if (!list.length) continue;
      const batch = new THREE.InstancedMesh(mat === this.flame ? this.light : this.geometry,mat,list.length);
      list.forEach((m,i)=>batch.setMatrixAt(i,m));
      this.world.add(batch);
    }
  }

  // Réduire les surfaces d’armure et de peau uniquement lors du dessin
  // logiciel. Chaque cellule conserve un sommet du maillage d’origine,
  // ses coordonnées UV et ses poids d’animation. Les zones de collision,
  // la pose, les contacts des armes et les autres profils restent intacts.
  _silhouette(src) {
    const pos = src.attributes.position, bone = src.attributes.skinIndex;
    if (!bone || !src.index || pos.count < 1500 || !src.boundingSphere) return src;
    this.silhouettes ??= new WeakMap();
    if (this.silhouettes.has(src)) return this.silhouettes.get(src);
    const scale = 46 / Math.max(0.1, src.boundingSphere.radius);
    const remap = new Uint32Array(pos.count);
    const cells = new Map();
    for (let i = 0; i < pos.count; i++) {
      const x = Math.round(pos.getX(i)*scale);
      const y = Math.round(pos.getY(i)*scale);
      const z = Math.round(pos.getZ(i)*scale);
      const key = ((bone.getX(i)*256+x)*256+y)*256+z;
      if (!cells.has(key)) cells.set(key,i);
      remap[i] = cells.get(key);
    }
    const geometry = new THREE.BufferGeometry();

    const index = src.index.array, simple = [];
    const groups = src.groups.length ? src.groups : [{start:0,count:index.length,materialIndex:0}];
    for (const g of groups) {
      const start = simple.length;
      for (let i = g.start; i < g.start + g.count; i += 3) {
        const a = remap[index[i]], b = remap[index[i+1]], c = remap[index[i+2]];
        if (a !== b && b !== c && a !== c) simple.push(a,b,c);
      }
      geometry.addGroup(start, simple.length - start, g.materialIndex);
    }
    // Ranger les sommets réellement référencés côte à côte. Le tampon
    // compact a sa propre durée de vie et laisse intact le maillage HD.
    if (!simple.length || simple.length >= index.length || Object.values(src.attributes)
        .some(a => a.isInterleavedBufferAttribute || a.isFloat16BufferAttribute)) {
      this.silhouettes.set(src,src);
      return src;
    }
    const compact = new Map();
    for (let i = 0; i < simple.length; i++) {
      const id = simple[i];
      if (!compact.has(id)) compact.set(id, compact.size);
      simple[i] = compact.get(id);
    }
    for (const [name,attr] of Object.entries(src.attributes)) {
      const n = attr.itemSize;
      const values = new attr.array.constructor(compact.size * n);
      for (const [oldId,newId] of compact) {
        for (let k = 0; k < n; k++) values[newId*n+k] = attr.array[oldId*n+k];
      }
      geometry.setAttribute(name,new THREE.BufferAttribute(values,n,attr.normalized));
    }
    geometry.setIndex(simple);
    geometry.boundingSphere = src.boundingSphere.clone();
    const result = geometry;
    this.silhouettes.set(src,result);
    const release = () => {
      src.removeEventListener('dispose',release);
      this.silhouettes.delete(src);
      geometry.dispose();
    };
    src.addEventListener('dispose',release);
    return result;
  }

  _material(src) {
    if (!src.isMeshStandardMaterial) return src;
    let fast = this.actorMaterials.get(src);
    if (!fast) {
      const enemy = src.name.includes(':');
      const [species, slot] = src.name.split(':');
      fast = new THREE.MeshMatcapMaterial({
        matcap:this.reflets,
        vertexColors:!BOSS_TINTS[species] && src.vertexColors, map:enemy ? null : src.map, side:src.side,
        transparent:src.transparent, depthWrite:src.depthWrite, alphaTest:src.alphaTest,
      });
      fast.userData.bossTint = BOSS_TINTS[species]?.[slot];
      const release = () => {
        fast.dispose();
        src.removeEventListener('dispose',release);
        this.actorMaterials.delete(src);
      };
      src.addEventListener('dispose',release);
      this.actorMaterials.set(src,fast);
    }
    fast.opacity = src.opacity;
    if (fast.userData.bossTint != null) {
      fast.color.set(fast.userData.bossTint).multiplyScalar(1.35);
      return fast;
    }
    fast.color.copy(src.color).multiplyScalar(src.name.includes(':') ? 1.27 : 2.25);
    if (src.name.endsWith(':core')) fast.color.set(0xff6c32);
    if (src.name.endsWith(':plate')) fast.color.set(0xb9915b);
    if (src.name.endsWith(':char')) fast.color.set(0x73504c);
    return fast;
  }

  render() {
    const e=this.engine, r=e.renderer, scene=e.scene, d=e.get('dungeon');
    if (this.mask !== d.navMask || (!d.chapter && !this.world.children.length)) this._layout(d,e.get('physics'));
    if (!d.chapter) {
      const player = e.get('hero').position;
      this.torches.sort((a,b)=>a.distanceToSquared(player)-b.distanceToSquared(player));
      for (const mat of [this.floor,this.wall]) {
        const u=mat.uniforms;
        u.ember.value = this.arena ? 1 : 0;
        u.player.value.copy(player).y += 1.6;
        u.fires.value.forEach((v,i)=>this.torches[i] ? v.copy(this.torches[i]) : v.set(500,-500,500));
      }
    }
    const bg=scene.background, fog=scene.fog, clear=r.autoClear, shadows=r.shadowMap.enabled;
    const hidden=[], replaced=[];
    const color=r.getClearColor(new THREE.Color()), alpha=r.getClearAlpha();
    try {
      r.setRenderTarget(null);
      r.autoClear=false;
      r.shadowMap.enabled=false;
      r.setClearColor(this.sky,1);
      r.clear();
      if (!d.chapter) r.render(this.world,e.camera);
      scene.background=null;
      scene.fog=this.fog;
      for (const o of scene.children) {
        if (!o.visible || (d.chapter && o === d.group)) continue;
        if (!ACTORS.has(o.name)) {
          hidden.push(o);
          o.visible=false;
          continue;
        }
        o.traverseVisible(m=>{
          if (!m.isMesh) return;
          const old=m.material;
          const mat=Array.isArray(old) ? old.map(x=>this._material(x)) : this._material(old);
          const original = m.geometry;
          const shape = m.isSkinnedMesh && !e.photoHD ? this._silhouette(original) : original;
          if (old !== mat || shape !== original) {
            replaced.push([m,old,original]);
            m.material=mat;
            m.geometry=shape;
          }
        });
      }
      r.render(scene,e.camera);
    } finally {
      for (const o of hidden) o.visible=true;
      for (const [o,material,geometry] of replaced) {
        o.material=material;
        o.geometry=geometry;
      }
      scene.background=bg;
      scene.fog=fog;
      r.setClearColor(color,alpha);
      r.autoClear=clear;
      r.shadowMap.enabled=shadows;
    }
  }
}
