// Run from v4 with node tools/check-dish.cjs (Playwright and Chrome).
const assert=require('node:assert/strict')
const {chromium}=require(process.env.PLAYWRIGHT_ROOT||process.env.USERPROFILE+'/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright')
const href=require('node:url').pathToFileURL(require('node:path').resolve('menu.html')).href
;(async()=>{
 const browser=await chromium.launch({channel:'chrome',headless:true})
 try{
  for(const [width,height,reducedMotion] of [[320,568,'reduce'],[390,844,'no-preference'],[844,390,'no-preference'],[568,320,'reduce']]){
   const p=await browser.newPage({viewport:{width,height},offline:true,hasTouch:true,isMobile:true,reducedMotion})
   const errors=[]
   p.on('pageerror',e=>errors.push(e.message))
   p.setDefaultTimeout(4000)
   await p.goto(href)
   const board=()=>p.locator('#world').boundingBox()
   const first=p.locator('.every .food').first()
   const motion=reducedMotion==='no-preference'
   const settle=async()=>{if(motion)await p.waitForTimeout(650)}
   async function restored(before){
    await p.waitForSelector('#dishView',{state:'hidden'})
    await settle()
    assert.equal(await p.locator('.food.chosen').count(),0)
    assert(await p.isVisible('.every.active'))
    const after=await board()
    for(const k of ['x','y','width','height']){
     assert(Math.abs(before[k]-after[k])<0.5,'Board drift on '+k+' at '+width)
    }
   }
   assert.equal(await p.locator('#focusCard,#rail,[data-lesson="swipe"]').count(),0)
   await p.tap('nav [data-group=every]')
   await settle()
   const baseline=await board()
   await first.tap()
   await p.waitForSelector('#dishView')
   await settle()
   assert.equal((await p.textContent('#dishName')).trim(),await first.locator('span').textContent())
   assert.match(await p.textContent('#dishPrice'),/30[. ]?000/)
   assert.match(await p.textContent('#dishDescription'),/sườn chay/i)
   await p.waitForFunction(()=>document.querySelector('#dishPhoto').naturalWidth>0)
   assert(await p.isVisible('#back'))
   assert(await p.isVisible('#categories'))
   const nav=await p.locator('#categories').boundingBox()
   const header=await p.locator('header').boundingBox()
   for(const selector of ['#dishPhoto','#dishName','#dishPrice','#dishDescription']){
    const box=await p.locator(selector).boundingBox()
    assert(box&&box.width>0&&box.height>0,selector+' absent')
    assert(box.x>0&&box.x+box.width<width,selector+' touches edge at '+width)
    assert(box.y>=header.y+header.height-1&&box.y+box.height<=nav.y+1,selector+' overlaps toolbar at '+width)
   }
   if(process.env.SHOTS)await p.screenshot({path:process.env.SHOTS+'/dish-'+width+'.png'})
   await p.tap('#back')
   await restored(baseline)

   // Reverse mid-flight, then ensure a stale completion cannot reopen the detail.
   await first.tap()
   await p.waitForSelector('#dishView',{state:'attached'})
   await p.tap('#back')
   await restored(baseline)

   // A custom zoom must survive a round trip, even when the tray is not fitted.
   await p.keyboard.press('=')
   await settle()
   const zoomed=await board()
   assert(zoomed.width>baseline.width)
   const middle=p.locator('.every .food').nth(3)
   await middle.tap()
   await p.waitForSelector('#dishView')
   await settle()
   assert.equal((await p.textContent('#dishName')).trim(),await middle.locator('span').textContent())
   await p.keyboard.press('Escape')
   await restored(zoomed)

   await middle.tap()
   await p.waitForSelector('#dishView')
   await settle()
   if(width===844){
    for(const w of [320,412,430]){
     await p.setViewportSize({width:w,height:844})
     await p.waitForFunction(()=>{const h=document.querySelector('h1');return h.scrollWidth<=h.clientWidth})
     assert(await p.isVisible('#dishView'))
    }
   }
   await p.tap('nav [data-group=cold]')
   await p.waitForSelector('#dishView',{state:'hidden'})
   await p.waitForSelector('.cold.active')
   assert(await p.locator('h1').evaluate(h=>h.scrollWidth<=h.clientWidth))
   assert.deepEqual(errors,[])
   console.log(width,height,reducedMotion,'PASS dish layout, reversal, camera restoration, categories')
   await p.close()
  }
 }finally{await browser.close()}
})()
