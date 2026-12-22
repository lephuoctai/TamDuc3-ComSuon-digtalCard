const assert=require('node:assert/strict')
const {chromium}=require(process.env.PLAYWRIGHT_ROOT||process.env.USERPROFILE+'/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright')
const url=name=>require('node:url').pathToFileURL(require('node:path').resolve(name+'.html')).href
;(async()=>{
 const browser=await chromium.launch({channel:'chrome',headless:true})
 try{
  const p=await browser.newPage({offline:true,viewport:{width:568,height:320},timezoneId:'America/Los_Angeles',hasTouch:true})
  p.setDefaultTimeout(3500)
  const errors=[]
  p.on('pageerror',e=>errors.push(e.message))
  await p.goto(url('index'))
  await p.tap('#info')
  if(process.env.SHOTS)await p.screenshot({path:process.env.SHOTS+'/audit-568fixed.png'})
  await p.tap('#replay')
  await p.waitForFunction(()=>playing&&current>0)
  // Sunday in California, Monday in Viet Nam.
  await p.clock.setFixedTime(new Date('2026-12-20T17:01:00Z'))
  await p.goto(url('menu'))
  assert.deepEqual(await p.locator('.day.today').evaluateAll(ds=>ds.map(d=>d.dataset.day)),['2','2'])
  await p.tap('#search')
  assert.equal(await p.locator('#matches button').count(),65)
  const discrepancies=await p.evaluate(()=>{
   const prices=new Map([...document.querySelectorAll('.food')].map(el=>[el.querySelector('span').textContent,el.querySelector('b').textContent]))
   return [...document.querySelectorAll('#matches button')].filter(el=>{
    const name=el.querySelector('b').textContent
    return !prices.has(name)||!el.textContent.includes(prices.get(name))
   }).map(el=>el.textContent)
  })
  assert.deepEqual(discrepancies,[])
  const input='#finder input'
  await p.fill(input,'  DAU HU  ')
  assert.equal(await p.locator('#matches button').count(),2)
  await p.fill(input,'zzz')
  assert.match(await p.innerText('#matches'),/Chưa tìm thấy/)
  await p.fill(input,'bi cuon')
  assert.match(await p.innerText('#matches'),/8\.000đ \/ cuốn/)
  await p.fill(input,'com suon')
  assert.match(await p.innerText('#matches'),/30\.000đ/)
  assert.deepEqual(errors,[])
  console.log('PASS replay, Viet Nam weekday, 65 prices, empty search, units and rice price')
 }finally{await browser.close()}
})()
