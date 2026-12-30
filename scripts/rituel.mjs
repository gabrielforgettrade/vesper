// Vérifie la nouvelle séquence sur Vite en contrôlant la simulation entre deux images.
// Aucune interface de débogage n'est ajoutée à la version de production.
import {chromium} from 'playwright'
import {existsSync} from 'node:fs'
import {resolve} from 'node:path'
import assert from 'node:assert/strict'
const browser=await chromium.launch({
  executablePath:process.env.CHROMIUM_PATH||(existsSync('/usr/bin/chromium')?'/usr/bin/chromium':undefined),
  args:['--enable-unsafe-swiftshader','--disable-dev-shm-usage']
})
try{
  const page=await browser.newPage({viewport:{width:1280,height:720}})
  page.setDefaultTimeout(90000)
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,400))})
  await page.route('**/src/main.js*',async route=>{
    const response=await route.fetch()
    const body=(await response.text())
      .replace('requestAnimationFrame(frame)','window.tick=dt=>frame(last+dt*1000)')
      .replace('  frame(last)','  Object.assign(window,{game,input,votives});frame(last)')
    await route.fulfill({response,body})
  })
  await page.goto(process.env.GAME_URL||'http://localhost:3000/')
  await page.waitForFunction(()=>window.tick&&window.game)
  await page.evaluate(()=>document.fonts.ready)
  const capture=async name=>{
    if(process.env.VESPER_CAPTURES)await page.screenshot({path:resolve(process.env.VESPER_CAPTURES,name+'.png')})
  }
  await page.evaluate(async()=>{
    const {game:g,input,tick,votives}=window
    const {altars}=await import('/src/ritual.js')
    for(const e of g.enemies.filter(e=>e.kind!=='lord')){
      e.pos.set(0,0,g.player.pos.z-1.65);e.hp=1
    }
    g.action(3,input)
    for(const altar of altars){
      g.player.pos.set(altar.x,0,altar.z)
      g.step(1/60,input)
    }
    g.player.pos.set(18.5,0,-.5)
    input.yaw=g.player.yaw=-Math.PI/2
    input.pitch=.32
    for(let i=0;i<50;i++){votives(g,1/60);g.fx.update(1/60)}
    g.time+=3
    tick(0)
  })
  assert.equal(await page.textContent('#location'),'Crypte des Veilleurs')
  await capture('Vesper-Crypte')
  await page.evaluate(()=>{window.game.player.pos.set(21.5,0,-.5);window.tick(0)})
  assert.ok(await page.isVisible('#invoke'))
  await page.keyboard.press('e')
  assert.equal(await page.locator('[data-gift]').count(),3)
  await capture('Vesper-Benedictions')
  await page.locator('[data-gift="aid"]').click()
  await page.evaluate(()=>{window.tick(.01);window.game.hurt(99999);for(let i=0;i<76;i++)window.game.step(1/60,window.input);window.tick(0)})
  await page.locator('#resume').click()
  await page.evaluate(()=>window.tick(0))
  assert.deepEqual(await page.evaluate(()=>[game.ritual.blessing,game.player.hp,game.player.pos.z,game.kills]),['aid',180,-7.4,6])
  assert.equal(await page.textContent('#hpt'),'180 / 180')
  await page.reload()
  await page.waitForFunction(()=>window.tick&&window.game)
  await page.keyboard.press('Escape')
  await page.locator('#resume').click()
  await page.evaluate(()=>window.tick(0))
  assert.equal(await page.textContent('#hpt'),'180 / 180')
  assert.deepEqual(errors,[])
  console.log('Crypte, invocation, bénédiction, défaite, reprise puis rechargement validés.')
}finally{await browser.close()}
