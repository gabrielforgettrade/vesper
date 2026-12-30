// Après npm ci, avec Chromium et FFmpeg (libx264) dans le système
// node scripts/animations.mjs ../gestes.mp4
// node scripts/animations.mjs ../essai.mp4 --plan=epee --hauteur=360 --fps=6
import { spawn } from 'node:child_process'
import { once } from 'node:events'
import { existsSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { parseArgs } from 'node:util'
import { chromium } from 'playwright'

// Chaque pas de jeu à 90 Hz donne une image à 30 i/s. Les aperçus sautent
// uniquement le dessin, pour conserver la même simulation et le même tissu.
const plans = [
  { id:'course', titre:'La course', duree:135,
    texte:'Les appuis alternent sur les repères du sol. La cape retombe au freinage.' },
  { id:'epee', titre:'Épée longue', duree:165, arme:'sword',
    texte:'Deux tailles croisées précèdent la frappe verticale.' },
  { id:'hache', titre:'Hache de guerre', duree:165, arme:'axe',
    texte:'La rotation du buste entraîne le tranchant en diagonale.' },
  { id:'marteau', titre:'Marteau de guerre', duree:165, arme:'mace',
    texte:'Le marteau monte haut. Les genoux fléchissent à la retombée.' },
  { id:'roulade', titre:'La roulade', duree:105,
    texte:'La cape se replie pendant la rotation et se déploie à la reprise de la course.' },
  { id:'adversaires', titre:'Les préparations d’attaque', duree:135,
    texte:'Le seigneur écarte sa hache, le garde lève son épée et le mage ouvre les bras en V.' },
]
const { values, positionals } = parseArgs({ allowPositionals:true, options:{
  plan:{type:'string'}, hauteur:{type:'string',default:'720'}, fps:{type:'string',default:'30'},
}})
const montage = plans.filter(p => !values.plan || values.plan===p.id)
const sortie = positionals[0] ?? '../gestes.mp4'
const hauteur = Number(values.hauteur), fps = Number(values.fps)
if (!montage.length || ![360,540,720,900,1080].includes(hauteur) ||
    !Number.isInteger(fps) || fps<=0 || 30%fps || positionals.length>1 || !sortie.endsWith('.mp4')) {
  throw new Error(`Usage : node scripts/animations.mjs [fichier.mp4] [--plan=${plans.map(p=>p.id).join('|')}] [--hauteur=360|540|720|900|1080] [--fps=diviseur de 30]`)
}
if (existsSync(sortie)) throw new Error(`Le fichier existe déjà : ${sortie}`)

const navigateur = await chromium.launch({
  executablePath:process.env.CHROMIUM_PATH || (existsSync('/usr/bin/chromium')?'/usr/bin/chromium':undefined),
  args:['--enable-unsafe-swiftshader','--disable-dev-shm-usage'],
})
try {
  const page = await navigateur.newPage()
  page.on('console', m => { if (m.type()==='log' || m.type()==='error') console.log(m.text()) })
  // La page et ses imports sont servis en mémoire par Playwright, sans ouvrir de port.
  await page.route('**/*', route => {
    const { origin, pathname } = new URL(route.request().url())
    if (origin!=='http://vesper.test') return route.abort()
    if (pathname==='/') return route.fulfill({contentType:'text/html',body:`
      <!doctype html><meta charset="utf-8"><link rel="icon" href="data:,">
      <script type="importmap">{"imports":{
        "three":"/node_modules/three/build/three.module.js",
        "three/addons/":"/node_modules/three/examples/jsm/"
      }}</script>`})
    if (!/^\/(node_modules|src|public)\//.test(pathname)) return route.abort()
    return route.fulfill({path:fileURLToPath(new URL('..'+pathname,import.meta.url))})
  })
  await page.goto('http://vesper.test/')
  await page.evaluate(preparer, { hauteur, fps })
  const ffmpeg = spawn('ffmpeg', ['-n','-hide_banner','-loglevel','error',
    '-f','image2pipe','-framerate',String(fps),'-vcodec','mjpeg','-i','pipe:0',
    '-c:v','libx264','-preset','fast','-crf','16','-pix_fmt','yuv420p','-movflags','+faststart',sortie],
    {stdio:['pipe','inherit','inherit']})
  const fin = once(ffmpeg,'close')
  let erreur
  ffmpeg.stdin.on('error', e => { erreur=e })
  try {
    let images=0
    for (const plan of montage) {
      console.log(`${plan.titre} · ${(images/fps).toFixed(2)} s`)
      await page.evaluate(p=>window.plan(p), plan)
      for (let i=0;i<plan.duree;i+=30/fps) {
        const jpeg = await page.evaluate(i=>window.image(i), i)
        if (erreur) throw erreur
        if (!ffmpeg.stdin.write(Buffer.from(jpeg,'base64'))) await once(ffmpeg.stdin,'drain')
        images++
      }
    }
    console.log(`${images} images · ${fps} i/s · ${hauteur*16/9} × ${hauteur} · ${(images/fps).toFixed(2)} s`)
  } finally {
    ffmpeg.stdin.end()
    const [code] = await fin
    if (code!==0) throw new Error(`Échec de l’encodage FFmpeg (${code})`)
  }
} finally {
  await navigateur.close()
}

async function preparer({ hauteur, fps }) {
  const [T,{createHero},{createFoe},{createGame},catalogue] = await Promise.all([
    import('three'),import('/src/hero.js'),import('/src/foes.js'),import('/src/game.js'),
    fetch('/public/catalogue.json').then(r=>r.json()),
  ])
  for (const [police,graisse] of [['cinzel',600],['alegreya-sans',500]]) {
    const url = `/node_modules/@fontsource/${police}/files/${police}-latin-${graisse}-normal.woff2`
    document.fonts.add(await new FontFace(police,`url(${url})`).load())
  }
  const scene = new T.Scene(), camera = new T.PerspectiveCamera(28,16/9,.1,60)
  const rendu = new T.WebGLRenderer({antialias:false})
  rendu.setSize(hauteur*16/9,hauteur)
  const gl = rendu.getContext(), info = gl.getExtension('WEBGL_debug_renderer_info')
  console.log(gl.getParameter(info?.UNMASKED_RENDERER_WEBGL ?? gl.RENDERER))
  scene.background=new T.Color(0x38495d)
  scene.fog=new T.Fog(0x38495d,11,19)
  const soleil = new T.DirectionalLight(0xffe3bf,2.6)
  const contour = new T.DirectionalLight(0xabcfff,3.8)
  contour.position.set(-4,3,2)
  scene.add(soleil,soleil.target,contour,new T.HemisphereLight(0xe5efff,0xc48a6b,1.8))

  // Des marques fixes tous les 50 cm permettent de suivre les appuis en travelling.
  const dalle = document.createElement('canvas')
  dalle.width=dalle.height=512
  const sol=dalle.getContext('2d')
  sol.fillStyle='#313b46'
  sol.fillRect(0,0,512,512)
  sol.strokeStyle='#475463'
  sol.lineWidth=2
  for (let x=0;x<512;x+=128) for (let y=0;y<512;y+=128) {
    sol.strokeRect(x,y,128,128)
    sol.fillStyle='#937e61'
    sol.fillRect(x+60,y+63,8,2)
    sol.fillRect(x+63,y+60,2,8)
  }
  const carte = new T.CanvasTexture(dalle)
  carte.wrapS=carte.wrapT=T.RepeatWrapping
  carte.colorSpace=T.SRGBColorSpace
  carte.repeat.set(40,40)
  const piste = new T.Mesh(new T.PlaneGeometry(80,80),new T.MeshLambertMaterial({map:carte}))
  piste.rotation.x=-Math.PI/2
  scene.add(piste)

  // Comme dans le jeu, l’ombre de contact reste attachée au sol.
  const disque=document.createElement('canvas')
  disque.width=disque.height=128
  const pinceau=disque.getContext('2d')
  const noir=pinceau.createRadialGradient(64,64,0,64,64,64)
  noir.addColorStop(0,'#00020aff')
  noir.addColorStop(.46,'#00020a90')
  noir.addColorStop(1,'#00020a00')
  pinceau.fillStyle=noir
  pinceau.fillRect(0,0,128,128)
  const matiere=new T.MeshBasicMaterial({map:new T.CanvasTexture(disque),transparent:true,depthWrite:false})
  function installer(modele) {
    const contact=new T.Mesh(new T.PlaneGeometry(1.68,1.97),matiere)
    contact.rotation.x=-Math.PI/2
    contact.position.y=.004
    modele.root.add(contact)
    scene.add(modele.root)
  }

  const film=document.createElement('canvas')
  film.width=rendu.domElement.width
  film.height=hauteur
  const c=film.getContext('2d',{alpha:false})
  c.scale(hauteur/720,hauteur/720)
  const or='#f3c47d', ivoire='#fff4df'
  const voile=c.createLinearGradient(0,0,0,720)
  for (const [y,a] of [[0,.62],[.17,0],[.77,0],[.875,.8],[1,.98]])
    voile.addColorStop(y,`rgba(6,10,18,${a})`)
  const ombre=c.createRadialGradient(640,328,130,640,328,735)
  ombre.addColorStop(0,'#050b1200')
  ombre.addColorStop(1,'#050b12b0')
  function legende(str,x,y,taille,couleur,police='alegreya-sans',align='left') {
    c.fillStyle=couleur
    c.font=`${taille}px ${police}`
    c.textAlign=align
    c.fillText(str,x,y)
  }
  function incruster(plan,p,impacts,i) {
    c.drawImage(rendu.domElement,0,0,1280,720)
    for (const fond of [ombre,voile]) {
      c.fillStyle=fond
      c.fillRect(0,0,1280,720)
    }
    legende('V E S P E R',48,52,24,or,'cinzel')
    legende('RALENTI   ×   1/3',1232,50,20,ivoire,'alegreya-sans','right')
    legende(plan.titre,48,638,38,ivoire,'cinzel')
    legende(plan.texte,49,678,26,'#e3e7ef')
    if (!plan.arme) return
    const coup=p.combo+1, touche=impacts[coup-1]
    const phase=p.attack || (touche ? 1 : 0)
    const eclair=touche && i-touche.image<9
    legende(`Coup ${coup} / 3`,925,637,24,ivoire)
    legende('Impact à 38 %',1232,637,24,eclair?ivoire:or,'alegreya-sans','right')
    c.fillStyle='#5a6372'
    c.fillRect(925,662,307,4)
    c.fillStyle=eclair?ivoire:or
    c.fillRect(925,662,307*phase,4)
    c.save()
    c.translate(925+.38*307,664)
    c.rotate(Math.PI/4)
    c.fillStyle=touche?or:'#0c1422'
    c.strokeStyle=or
    c.lineWidth=2
    const r=eclair?10:6
    c.fillRect(-r,-r,2*r,2*r)
    c.strokeRect(-r,-r,2*r,2*r)
    c.restore()
  }

  const dt=1/90
  const muet={play(){}}, silence={clear(){},emit(){}}
  // Trois duels indépendants maintiennent les distances et les durées de l’IA.
  function adversaire(kind,x) {
    const jeu=createGame(catalogue,silence,muet)
    const ennemi=jeu.enemies.find(e=>e.kind===kind)
    jeu.enemies=[ennemi]
    jeu.open=true
    ennemi.pos.copy(jeu.player.pos)
    ennemi.pos.z+=1.5
    ennemi.cooldown=.15
    ennemi.strikes=1 // Coup de hache du seigneur, hors onde de choc.
    const modele=createFoe(kind)
    modele.root.position.x=x
    installer(modele)
    return ()=>{
      jeu.step(dt,{x:0,z:0,yaw:0})
      modele.root.rotation.y=ennemi.yaw
      modele.update(dt,ennemi)
    }
  }
  window.plan = plan => {
    const duel=plan.id==='adversaires'
    const ennemis=duel ? [adversaire('lord',1.68),adversaire('guard',-1.35),adversaire('mage',-3.72)] : []
    const heros=duel?null:createHero()
    if (heros) installer(heros)
    const impacts=[]
    let image, avant, roule=false
    const jeu=createGame(catalogue,{
      clear(){},
      emit(type) {
        if (type!=='slash') return
        if (!(avant<.38 && p.attack>=.38 && p.combo===impacts.length))
          throw new Error('Impact décalé ou coup manquant')
        impacts.push({image})
        console.log(`  Coup ${p.combo+1} · image ${image*fps/30+1} · ${avant.toFixed(3)} → ${p.attack.toFixed(3)}`)
      },
    },muet)
    jeu.enemies=[]
    const p=jeu.player
    if (plan.arme) {
      p.bag=[0,1,2].map(n=>jeu.rules.rollWeapon(1,0,n))
      jeu.equip(p.bag.findIndex(w=>w.kind===plan.arme),true)
      if (p.weapon!==plan.arme) throw new Error(`Arme introuvable : ${plan.arme}`)
    }
    function avancer(i) {
      if (duel) return ennemis.forEach(jouer=>jouer())
      const course=plan.id==='course' && i<111 || plan.id==='roulade' && i<89
      const input={x:0,z:course?-1:0,yaw:0,attack:!!plan.arme && i>=12 && impacts.length<3}
      if (plan.id==='roulade' && i===25) jeu.action(4,input)
      avant=p.attack
      jeu.step(dt,input)
      roule ||= p.roll>0
      heros.root.position.copy(p.pos)
      heros.root.rotation.y=p.yaw
      heros.update(dt,p)
    }
    window.image = i => {
      image=i
      const fin=Math.min(i+30/fps,plan.duree)
      for (let j=i;j<fin;j++) avancer(j)
      if (fin===plan.duree) {
        if (plan.arme && (impacts.length!==3 || p.attack)) throw new Error('Enchaînement incomplet')
        if (plan.id==='roulade' && (!roule || p.roll)) throw new Error('Roulade incomplète')
      }
      const z=duel?0:p.pos.z
      const angle=(duel?180:plan.id==='course'?54+58*i/plan.duree:plan.id==='roulade'?90:
        plan.id==='epee'?123:plan.id==='hache'?111:95)*Math.PI/180
      // L’armé vertical monte à plus de 3,40 m. Recul progressif après le revers.
      const recul=T.MathUtils.smoothstep(i,71,108)*(1-T.MathUtils.smoothstep(i,121,162))
      const distance=duel?12.8:plan.arme?6.9+2.25*recul:5.95
      const centre=duel?1.7:plan.arme?1+.48*recul:.78
      camera.position.set(Math.sin(angle)*distance,centre+distance*.13,z+Math.cos(angle)*distance)
      camera.lookAt(0,centre,z)
      soleil.position.set(4,7,z-5)
      soleil.target.position.z=z
      rendu.render(scene,camera)
      if (gl.isContextLost()) throw new Error('Contexte WebGL perdu')
      incruster(plan,p,impacts,i)
      if (fin===plan.duree && heros) scene.remove(heros.root)
      return film.toDataURL('image/jpeg',.97).split(',')[1]
    }
  }
}
