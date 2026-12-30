import {chromium} from 'playwright'
import assert from 'node:assert/strict'
import {existsSync} from 'node:fs'
const browser=await chromium.launch({
  executablePath:process.env.CHROMIUM_PATH||(existsSync('/usr/bin/chromium')?'/usr/bin/chromium':undefined),
  args:['--enable-unsafe-swiftshader','--disable-dev-shm-usage']
})
try{
  const page=await browser.newPage({viewport:{width:940,height:600}})
  const errors=[]
  page.on('pageerror',e=>{console.error(e);errors.push(e.message)})
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,400))})
  await page.addInitScript(()=>localStorage.setItem('vesper-graphics-v1',JSON.stringify({sound:true,quality:0})))
  await page.goto(process.env.GAME_URL||'http://localhost:3000/')
  await page.locator('#boot').waitFor({state:'detached',timeout:90000})
  const text=id=>page.locator(id).textContent()
  assert.equal(await text('#hpt'),'120 / 120')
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
  await page.locator('#play').click()
  await page.keyboard.press('3')
  await page.waitForFunction(()=>document.querySelector('#goal')?.textContent.includes('1 / 6'))
  assert.notEqual(await text('#mpt'),'80 / 80')
  await page.keyboard.press('Escape')
  await page.locator('#new').click()
  await page.locator('#yes').click()
  await page.waitForFunction(()=>document.querySelector('#goal')?.textContent.includes('0 / 6'))
  await page.setViewportSize({width:390,height:844})
  await page.waitForFunction(()=>document.querySelector('#radar')?.getBoundingClientRect().right<390)
  await page.locator('#u-bag').click()
  assert.match(await text('#panel'),/Épée longue/)
  assert.deepEqual(errors,[])
  console.log('Tests dans Chromium réussis, du chargement à la relance et à l’inventaire mobile.')
}finally{await browser.close()}
