const assert=require('node:assert/strict')
const {chromium}=require(process.env.PLAYWRIGHT_ROOT||process.env.USERPROFILE+'/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright')
;(async()=>{
 const browser=await chromium.launch({channel:'chrome',headless:true})
 try{
  for(const [width,height,reducedMotion] of [[320,568,'reduce'],[320,568,'no-preference'],[390,844,'no-preference'],[844,390,'no-preference'],[568,320,'no-preference']]){
   const p=await browser.newPage({offline:true,viewport:{width,height},reducedMotion})
   p.setDefaultTimeout(4500)
   const errors=[]
   p.on('pageerror',e=>errors.push(e.message))
   p.on('request',r=>{if(/^https?:/.test(r.url()))errors.push(r.url())})
   async function check(label){
    assert.equal(await p.title(),label==='Cơm sườn'?'Nhà hàng chay: Tâm Đức 3':'Quán Chay Tâm Đức 3 · Thực đơn')
    assert.equal(await p.getAttribute('meta[name=theme-color]','content'),'#143e30')
    await p.waitForFunction(()=>!document.body.inert&&document.querySelector('#curtain').hidden&&!document.querySelector('section[inert]'))
    return p.locator('link[rel=icon]').evaluate(async el=>{
     const img=new Image()
     img.src=el.href
     await img.decode()
     return [img.width,img.height,el.href]
    })
   }
   await p.goto(require('node:url').pathToFileURL(require('node:path').resolve('menu.html')).href)
   const mark=await check('Thực đơn')
   assert.deepEqual(mark.slice(0,2),[64,64])
   assert.equal(await p.locator('#world').evaluate(el=>{
    const s=getComputedStyle(el,'::before')
    return s.width==='780px'&&s.height==='780px'&&s.opacity==='0.5'&&s.pointerEvents==='none'
   }),true)
   await p.focus('#back')
   await p.keyboard.press('Enter')
   await p.waitForURL('**/index.html')
   assert.deepEqual(await check('Cơm sườn'),mark)
   await p.goBack()
   assert.deepEqual(await check('Thực đơn'),mark)
   await p.goForward()
   await check('Cơm sườn')
   await p.goBack()
   await check('Thực đơn')
   await p.goto(require('node:url').pathToFileURL(require('node:path').resolve('index.html')).href)
   await check('Cơm sườn')
   if(reducedMotion==='no-preference'){
    if(width===390){
     await p.click('#go')
     await p.waitForFunction(()=>playing&&current>0)
    }
    await p.evaluate(()=>{
     document.querySelector('#skip').addEventListener('click',()=>{
      window.samples=[]
      const start=performance.now()
      function sample(){
       samples.push([performance.now()-start,scrollY])
       if(fastScroll)requestAnimationFrame(sample)
      }
      requestAnimationFrame(sample)
     })
    })
    if(width===320)await p.press('#skip','Enter')
    else await p.click('#skip')
   }
   await p.waitForFunction(()=>!fastScroll&&current===1&&!playing&&!seek&&Math.abs(scrollY+innerHeight-document.documentElement.scrollHeight)<=1)
   assert(await p.isHidden('#skip'))
   assert(await p.isEnabled('#more'))
   assert(p.url().endsWith('/index.html'))
   await p.click('#info')
   assert.match(await p.innerText('dialog'),/30.000 VNĐ/)
   assert.match(new URL(await p.getAttribute('dialog a','href')).searchParams.get('query'),/57\/43 Lê Đức Thọ/)
   assert(await p.locator('dialog').evaluate(el=>el.scrollHeight<=el.clientHeight&&el.scrollWidth<=el.clientWidth),'Card content overflows')
   await p.press('dialog button:first-child','Escape')
   await p.waitForSelector('dialog',{state:'hidden'})
   if(reducedMotion==='no-preference'){
    await p.waitForFunction(()=>samples.at(-1)?.[1]===scrollY)
    const frames=await p.evaluate(()=>samples)
    const [ms,end]=frames.at(-1)
    assert(frames.some(([,y])=>y>0&&y<end))
    assert(frames.every(([,y],i)=>!i||y>=frames[i-1][1]))
    console.log(width,frames.length,'frames',Math.round(ms),'ms',end,'px')
    await p.evaluate(()=>scrollTo(0,0))
    await p.waitForSelector('#skip')
   }
   assert.deepEqual(errors,[])
   console.log(width,reducedMotion,'PASS titles, favicon, watermark, keyboard, history and skip')
   await p.close()
  }
 }finally{await browser.close()}
})()
