import assert from 'node:assert/strict'
import {copyFile,mkdtemp,rm} from 'node:fs/promises'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {pathToFileURL} from 'node:url'
import {smoke} from './smoke.mjs'

// N'emporter ni les textures ni les modules de dist/ avec le fichier à tester.
const dir=await mkdtemp(join(tmpdir(),'vesper-'))
const html=join(dir,'Vesper.html')
const file=pathToFileURL(html).href

async function verify(url){
  const blocked=[]
  await smoke(url,{offline:true,async prepare(page){
    const context=page.context()
    await context.route('**/*',route=>{
      const request=route.request()
      const target=request.url()
      if(request.isNavigationRequest()&&target===url){
        return url===file?route.continue():route.fulfill({path:html,contentType:'text/html; charset=utf-8'})
      }
      if(/^(data|blob):/.test(target))return route.continue()
      blocked.push(target.slice(0,180))
      return route.abort()
    })
    await context.routeWebSocket('**/*',socket=>{
      blocked.push(socket.url())
      return socket.close()
    })
  }})
  assert.deepEqual(blocked,[],'Le HTML autonome tente de charger une ressource externe')
  console.log('HTML isolé validé hors ligne, aucune requête annexe ·',url===file?'file://':'réponse en mémoire')
}

try{
  await copyFile(process.argv[2]||'dist/Vesper.html',html)
  try{
    await verify(file)
  }catch(error){
    if(!error.message.includes('page.goto: net::ERR_BLOCKED_BY_ADMINISTRATOR at file:'))throw error
    console.warn('Chromium interdit file://. Ouverture directe non vérifiée. Test des mêmes octets en mémoire, réseau coupé.')
    await verify('https://vesper.invalid/Vesper.html')
  }
}finally{
  await rm(dir,{recursive:true,force:true})
}
