import {chromium} from 'playwright'
import assert from 'node:assert/strict'
import {existsSync} from 'node:fs'
import {pathToFileURL} from 'node:url'

export async function smoke(url,{offline=false,prepare}={}){
  const browser=await chromium.launch({
    executablePath:process.env.CHROMIUM_PATH||(existsSync('/usr/bin/chromium')?'/usr/bin/chromium':undefined),
    args:['--enable-unsafe-swiftshader','--disable-dev-shm-usage']
  })
  try{
    const page=await browser.newPage({viewport:{width:940,height:600},offline,serviceWorkers:'block'})
    await prepare?.(page)
    await page.addInitScript(()=>{
      try{localStorage.setItem('vesper-graphics-v1',JSON.stringify({sound:true,quality:0}))}catch{}
    })
    const failure=new Promise((_,reject)=>{
      page.on('pageerror',reject)
      page.on('console',m=>{if(m.type()==='error')reject(new Error(m.text().slice(0,400)))})
      page.on('requestfailed',r=>{
        if(!r.isNavigationRequest())reject(new Error(r.failure()?.errorText+' '+r.url().slice(0,180)))
      })
      page.on('response',r=>{if(r.status()>=400)reject(new Error(r.status()+' '+r.url().slice(0,180)))})
    })
    await Promise.race([failure,scenario(page,url,offline)])
    console.log('Chromium',browser.version(),'· menus, qualités, combat, relance et inventaire mobile validés.')
  }finally{await browser.close()}
}

// Lire la scène seule après reprise, avant que le navigateur n'efface le tampon WebGL.
async function frame(page,quality){
  const result=await page.waitForFunction(()=>{
    const world=document.querySelector('#world')
    const gl=world.getContext('webgl2')
    if(!gl||gl.isContextLost()||!world.width||!world.height)return false
    const sample=document.createElement('canvas')
    sample.width=24
    sample.height=16
    const ctx=sample.getContext('2d')
    ctx.drawImage(world,0,0,24,16)
    const {data}=ctx.getImageData(0,0,24,16)
    for(let i=4;i<data.length;i+=4){
      if(Math.abs(data[i+1]-data[1])>10)return world.width+' × '+world.height
    }
    return false
  })
  console.log(quality,'· image non uniforme',await result.jsonValue())
  await result.dispose()
}

async function scenario(page,url,offline){
  await page.goto(url,{timeout:90000})
  if(offline)assert.equal(await page.evaluate(()=>navigator.onLine),false)
  await page.locator('#boot').waitFor({state:'detached',timeout:90000})
  const text=id=>page.locator(id).textContent()
  assert.equal(await text('#hpt'),'120 / 120')
  assert.equal(await text('#mpt'),'80 / 80')
  assert.match(await text('#goal'),/0 \/ 6/)
  await page.keyboard.press('h')
  await page.waitForSelector('.guide')
  await page.keyboard.press('Escape')
  await page.keyboard.press('i')
  assert.match(await text('#panel'),/Épée longue/)
  await page.keyboard.press('Escape')
  await page.keyboard.press('j')
  await page.getByRole('tab',{name:/Sorts/}).click()
  await page.locator('.va-search input').fill('foudre')
  assert.match(await text('#panel'),/Lightning Bolt/)
  await page.keyboard.press('Escape')
  await page.keyboard.press('Escape')
  assert.equal(await text('#play'),'Reprendre')
  await page.locator('#snd').click()
  assert.match(await text('#snd'),/coupé/)
  await page.keyboard.press('3')
  assert.equal(await text('#quality'),'Qualité réduite')
  for(const label of ['Qualité normale','Qualité élevée','Qualité réduite']){
    await page.locator('#quality').click()
    assert.equal(await text('#quality'),label)
    await page.locator('#play').click()
    await frame(page,label)
    assert.equal(await text('#mpt'),'80 / 80','Le sort lancé pendant la pause doit être ignoré')
    if(label!=='Qualité réduite')await page.keyboard.press('Escape')
  }
  await page.keyboard.press('3')
  await page.waitForFunction(()=>document.querySelector('#goal')?.textContent.includes('1 / 6'))
  assert.match(await text('#mpt'),/^[1-7]?\d \/ 80$/)
  assert.ok(Number(await text('#skill-3 .watch'))>0)
  await page.keyboard.press('Escape')
  await page.locator('#new').click()
  await page.locator('#cancel').click()
  assert.match(await text('#goal'),/1 \/ 6/)
  await page.locator('#new').click()
  await page.locator('#yes').click()
  await page.waitForFunction(()=>document.querySelector('#goal')?.textContent.includes('0 / 6'))
  assert.equal(await text('#hpt'),'120 / 120')
  assert.equal(await text('#mpt'),'80 / 80')
  assert.equal(await text('#skill-3 .watch'),'')
  await page.setViewportSize({width:390,height:844})
  await page.waitForFunction(()=>{
    const rect=document.querySelector('#radar')?.getBoundingClientRect()
    return rect?.width>0&&rect.left>=0&&rect.right<=innerWidth&&rect.bottom<=innerHeight
  })
  await frame(page,'Fenêtre 390 × 844')
  await page.locator('#u-bag').click()
  assert.match(await text('#panel'),/Épée longue/)
}

if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  await smoke(process.env.GAME_URL||'http://localhost:3000/')
}
