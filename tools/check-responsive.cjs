// Run from v4 with node tools/check-responsive.cjs.
const assert=require('node:assert/strict')
const {chromium}=require(process.env.PLAYWRIGHT_ROOT||process.env.USERPROFILE+'/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright')
const href=require('node:url').pathToFileURL(require('node:path').resolve('menu.html')).href
;(async()=>{
 const browser=await chromium.launch({channel:'chrome'})
 try{
  const p=await browser.newPage({viewport:{width:320,height:480},offline:true,hasTouch:true,isMobile:true,reducedMotion:'reduce'})
  p.setDefaultTimeout(5000)
  await p.goto(href)
  await p.evaluate(()=>document.fonts.ready)
  async function resize(width,height){
   await p.setViewportSize({width,height})
   await p.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve()))))
  }
  for(const group of ['daily','pot']){
   await p.tap('nav [data-group='+group+']')
   for(const [w,h] of [[280,480],[320,480],[390,510],[478,360],[479,360],[568,320],[320,568]]){
    await resize(w,h)
    const widths=await p.locator('#week button').evaluateAll(items=>items.map(item=>item.getBoundingClientRect().width))
    assert.equal(widths.length,7)
    assert(Math.min(...widths)>=32,w+'px: '+widths)
    assert(await p.locator('h1').evaluate(el=>getComputedStyle(el).visibility==='hidden'||el.scrollWidth<=el.clientWidth),group+' heading at '+w)
    if(w===320&&h===480)for(let d=2;d<=8;d++){
     const day=p.locator('#week [data-day="'+d+'"]')
     await day.tap()
     assert.equal(await day.getAttribute('aria-pressed'),'true')
    }
   }
   assert.equal(await p.locator('#week [aria-pressed=true]').getAttribute('data-day'),'8')
  }
  await p.tap('nav [data-group=every]')
  await p.locator('.every .food').first().tap()
  const name=await p.textContent('#dishName')
  for(const [w,h] of [[568,320],[320,568],[1920,1080],[2560,1440],[3840,2160]]){
   await resize(w,h)
   assert.equal(await p.textContent('#dishName'),name)
   assert(await p.locator('#dishCopy').evaluate(el=>el.clientWidth>=250&&el.scrollWidth<=el.clientWidth),'dish copy at '+w)
  }
  console.log('PASS weekday targets, headings, rotation and dish copy up to 3840px')
 }finally{await browser.close()}
})()
