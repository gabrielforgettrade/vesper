// GAME_URL=http://localhost:4173/ node scripts/profil.mjs > avant.json
// GAME_URL=http://localhost:4174/ AVANT=avant.json CAPTURES=apres node scripts/profil.mjs > apres.json
import {chromium} from 'playwright'
import assert from 'node:assert/strict'
import {existsSync, readFileSync} from 'node:fs'
import {cpus, platform, arch} from 'node:os'
import {join} from 'node:path'

function entier(nom, defaut, minimum=1){
  const n=Number(process.env[nom]??defaut)
  assert(Number.isSafeInteger(n)&&n>=minimum, `${nom} doit être un entier ≥ ${minimum}`)
  return n
}
const url=process.env.GAME_URL||'http://localhost:4173/'
const avant=process.env.AVANT&&JSON.parse(readFileSync(process.env.AVANT,'utf8'))
const images=entier('FRAMES',60,20)
const protocole={
  viewport:{width:entier('WIDTH',960),height:entier('HEIGHT',540)},
  dpr:Number(process.env.DPR??1), echauffement:entier('WARMUP',40),
  images, pasMs:50, graine:2307,
  // Les bornes, en indices d’image, incluent l’appui et excluent le relâchement.
  touches:[['Digit3',0,1],['KeyW',Math.floor(images*.2),Math.floor(images*.75)],
    ['KeyF',Math.floor(images*.6),images-1]]
}
assert(Number.isFinite(protocole.dpr)&&protocole.dpr>0,'DPR doit être strictement positif')
if(avant)assert.deepEqual(avant.protocole,protocole,'Paramètres différents du relevé de référence')

// Installé avant le jeu. Un seul rappel par image native, sans accélérer le navigateur.
// Seul le timestamp fourni au jeu est virtuel. Le chronomètre reste performance.now().
function rejouer({qualite,echauffement,images,pasMs,graine,touches}){
  localStorage.setItem('vesper-graphics-v1',JSON.stringify({quality:qualite,sound:false}))
  let hasard=graine
  Math.random=()=>((hasard=(Math.imul(1664525,hasard)+1013904223)>>>0)/4294967296)
  const raf=window.requestAnimationFrame.bind(window)
  const origine=Math.floor(performance.now())
  let image=-echauffement, temps=origine, fini=false
  window.requestAnimationFrame=fn=>raf(()=>{if(!fini)fn(temps)})
  const etat=()=>['hpt','mpt','goal'].map(id=>document.getElementById(id).textContent)
  const taille=canvas=>`${canvas.width}×${canvas.height}`
  const dureesMs=[], resolutions=[], etats=[]
  let precedent, moteur, depart, sortLance=false
  window.profilVesper=new Promise((resolve,reject)=>{
    function relever(){
      const maintenant=performance.now()
      const canvas=document.getElementById('world')
      if(!canvas||document.getElementById('boot'))return raf(relever)
      // Le premier delta, borné à zéro par main.js, est indépendant du chargement.
      temps=origine+(image+echauffement)*pasMs
      if(image===-echauffement){
        // Les allocations de Three.js à l’initialisation dépendent de la qualité.
        hasard=graine
        const gl=canvas.getContext('webgl2')
        canvas.addEventListener('webglcontextlost',()=>reject(new Error('Contexte WebGL perdu')))
        const extension=gl.getExtension('WEBGL_debug_renderer_info')
        moteur=gl.getParameter(extension?.UNMASKED_RENDERER_WEBGL??gl.RENDERER)
        depart=taille(canvas)
      }
      if(image>0){
        dureesMs.push(maintenant-precedent)
        sortLance ||= document.getElementById('mpt').textContent!==etats[0][1]
        // La taille observée ici est celle de l’image qui vient d’être rendue.
        const pixels=taille(canvas)
        if(pixels!==resolutions.at(-1)?.pixels)resolutions.push({depuis:image-1,pixels})
      }
      if(image===0||image===Math.floor(images/2)||image===images)etats.push(etat())
      if(image===images){
        fini=true
        resolve({qualite,moteur,depart,resolutions,etats,sortLance,dureesMs})
        return
      }
      for(const [code,debut,fin] of touches){
        if(image===debut||image===fin)document.body.dispatchEvent(new KeyboardEvent(
          image===debut?'keydown':'keyup',{code,bubbles:true,cancelable:true}))
      }
      precedent=maintenant
      image++
      raf(relever)
    }
    raf(relever)
    setTimeout(()=>reject(new Error('Délai dépassé pendant le profilage de Vesper')),300000)
  })
}

function statistiques(ms){
  const triees=[...ms].sort((a,b)=>a-b), n=ms.length
  return {
    medianeMs:(triees[Math.floor((n-1)/2)]+triees[Math.floor(n/2)])/2,
    p95Ms:triees[Math.ceil(n*.95)-1]
  }
}

const navigateur=await chromium.launch({
  executablePath:process.env.CHROMIUM_PATH||(existsSync('/usr/bin/chromium')?'/usr/bin/chromium':undefined),
  args:['--enable-unsafe-swiftshader','--disable-dev-shm-usage']
})
try{
  const machine={os:platform(),architecture:arch(),cpu:cpus()[0]?.model,chromium:navigateur.version()}
  const resultats=[]
  for(const qualite of [0,1,2]){
    const page=await navigateur.newPage({viewport:protocole.viewport,deviceScaleFactor:protocole.dpr})
    await page.addInitScript(rejouer,{...protocole,qualite})
    const erreur=new Promise((_,reject)=>{
      page.on('pageerror',reject)
      page.on('console',m=>{if(m.type()==='error')reject(new Error(m.text().slice(0,400)))})
    })
    const mesure=page.goto(url,{waitUntil:'domcontentloaded'}).then(()=>page.evaluate(()=>window.profilVesper))
    const resultat=await Promise.race([mesure,erreur])
    Object.assign(resultat,statistiques(resultat.dureesMs))
    if(process.env.CAPTURES){
      await page.screenshot({path:join(process.env.CAPTURES,`qualite-${qualite}.png`)})
    }
    await page.close()
    resultats.push(resultat)
    console.error(`Qualité ${qualite} · médiane ${resultat.medianeMs.toFixed(2)} ms · p95 ${resultat.p95Ms.toFixed(2)} ms`)
  }
  const limites='Intervalles réels entre rappels rAF, incluant le navigateur et la synchronisation. '+
    'Horloge de rejeu fixe, son coupé, captures hors mesure. Aucun chronométrage GPU isolé. '+
    'p95 au rang entier supérieur. États [vie, mana, objectif] au début, à mi-parcours et à la fin.'
  console.log(JSON.stringify({url,machine,protocole,limites,resultats},null,2))
  for(const r of resultats){
    assert(r.sortLance,'Le sort n’a pas consommé de mana')
    assert.deepEqual(r.etats,resultats[0].etats,'Les états du jeu divergent entre qualités')
    if(avant){
      const ref=avant.resultats[r.qualite]
      assert.deepEqual(avant.machine,machine,'Machine ou navigateur différent')
      assert.equal(ref.moteur,r.moteur,'Moteur de rendu différent')
      assert.deepEqual(ref.etats,r.etats,'Les états du jeu divergent entre versions')
    }
  }
}finally{await navigateur.close()}
