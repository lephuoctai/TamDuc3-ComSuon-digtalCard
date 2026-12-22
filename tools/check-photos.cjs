const assert=require('node:assert/strict')
const {chromium}=require(process.env.PLAYWRIGHT_ROOT||process.env.USERPROFILE+'/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright')
const url=require('node:url').pathToFileURL(require('node:path').resolve('menu.html')).href
;(async()=>{
 const browser=await chromium.launch({channel:'chrome',headless:true})
 try{
 for(const fail of [false,true]){
  const p=await browser.newPage({viewport:{width:390,height:844},deviceScaleFactor:2,isMobile:true,hasTouch:true,offline:true,reducedMotion:'reduce'})
  p.setDefaultTimeout(4000)
  const requests=[],errors=[]
  p.on('request',r=>{if(r.url().includes('/detail/'))requests.push(r.url())})
  p.on('pageerror',e=>errors.push(e.message))
  await p.addInitScript(fail=>{
   if(fail){
    const decode=Image.prototype.decode
    Image.prototype.decode=function(){
     return this.src.includes('/detail/')?Promise.reject(new Error('missing')):decode.call(this)
    }
   }
   document.addEventListener('DOMContentLoaded',()=>{
    const imgs=[...document.querySelectorAll('.food img')]
    window.initial=new Set(imgs.map(i=>i.src)).size
    window.steps=[]
    const positions=imgs.map(i=>i.parentNode.getBoundingClientRect())
    function frame(){
     const n=new Set(imgs.map(i=>i.src)).size
     if(n!==steps.at(-1)?.n)steps.push({n,t:Math.round(performance.now())})
     if(n<59)return requestAnimationFrame(frame)
     window.stable=imgs.every((i,j)=>{
      const r=i.parentNode.getBoundingClientRect()
      return r.x===positions[j].x&&r.y===positions[j].y&&r.height===positions[j].height
     })
    }
    requestAnimationFrame(frame)
   })
  },fail)
  await p.goto(url)
  await p.waitForFunction(()=>window.stable!==undefined&&[...document.querySelectorAll('.food img')].every(i=>i.complete&&i.naturalWidth))
  const data=await p.evaluate(()=>({initial,stable,count:steps.length,first:steps[0],last:steps.at(-1)}))
  console.log(data)
  assert(data.initial===1&&data.stable&&data.count>5)
  assert.equal(requests.length,0)
  await p.tap('nav [data-group=every]')
  await p.locator('.every .food').first().tap()
  await p.waitForTimeout(400)
  const sizes=await p.evaluate(()=>{
   const el=document.querySelector('#dishPhoto')
   return {width:el.naturalWidth,rendered:Math.round(el.getBoundingClientRect().width),details:document.querySelectorAll('.food img[src^="detail/"]').length}
  })
  console.log('decode failure',fail,sizes,requests.length)
  assert.equal(sizes.width,fail?112:352)
  assert.equal(sizes.details,fail?0:1)
  assert(requests.length>0)
  if(process.env.SHOTS&&!fail)await p.screenshot({path:process.env.SHOTS+'/audit-detail.png',scale:'css'})
  await p.tap('#back')
  assert.equal(await p.getAttribute('#dishPhoto','src'),null)
  await p.tap('#home')
  await p.waitForFunction(()=>!document.querySelector('.food img[src^="detail/"]'))
  if(!fail){
   for(let i=0;i<4;i++)await p.keyboard.press('=')
   await p.waitForSelector('.food img[src^="detail/"]')
   assert(await p.locator('.food img[src^="detail/"]').count()<=6)
   console.log('Manual zoom loads visible details')
  }
  assert.deepEqual(errors,[])
  await p.close()
 }
 }finally{await browser.close()}
})()
