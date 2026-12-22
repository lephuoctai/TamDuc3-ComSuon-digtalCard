const assert=require('node:assert/strict')
const {chromium}=require(process.env.PLAYWRIGHT_ROOT||process.env.USERPROFILE+'/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright')
;(async()=>{
 const b=await chromium.launch({channel:'chrome',headless:true})
 try{
 for(const [reduced,failDecode] of [[false,false],[true,false],[false,true]]){
  const p=await b.newPage({viewport:{width:390,height:844},offline:true,isMobile:true,hasTouch:true,reducedMotion:reduced?'reduce':'no-preference'})
  p.setDefaultTimeout(11000)
  const log=[],errors=[]
  p.on('pageerror',e=>errors.push(e.message))
  p.on('console',m=>{if(m.text().startsWith('sequence:'))log.push(m.text().slice(9))})
  await p.addInitScript(()=>{
   const original=Element.prototype.animate
   Element.prototype.animate=function(...args){
    const a=original.apply(this,args)
    if(/^(chef|serverArm|carrier|curtain)/.test(this.id)){
     console.log('sequence:'+this.id+' start')
     a.finished.then(()=>console.log('sequence:'+this.id+' end'),()=>{})
    }
    return a
   }
  })
  await p.goto(require('node:url').pathToFileURL(require('node:path').resolve('index.html')).href)
  await p.evaluate(()=>scrollTo(0,document.body.scrollHeight))
  await p.waitForFunction(()=>current===1)
  assert.equal(await p.locator('#world,.food,#catalog').count(),0)
  if(failDecode)await p.evaluate(()=>{HTMLImageElement.prototype.decode=()=>Promise.reject(new Error('decode'))})
  await p.tap('#more')
  if(!reduced){
   await p.waitForTimeout(250)
   assert(p.url().endsWith('/index.html'))
   await p.evaluate(()=>document.querySelector('#more').click())
  }
  if(!reduced){
   if(!failDecode){
    await p.waitForFunction(()=>!document.querySelector('#carrier').hidden)
    const sizes=await p.evaluate(()=>['#dish','#carrier','#loadPlate','.mealArt','#serverArm','#thumb'].map(sel=>{
     const el=document.querySelector(sel)
     const r=el.getBoundingClientRect()
     const style=getComputedStyle(el)
     return el instanceof SVGElement?[parseFloat(style.width),parseFloat(style.height)]:[r.width,r.height]
    }))
    for(const [w,h] of sizes)assert(Math.abs(w-sizes[0][0])<2&&Math.abs(h-sizes[0][1])<2,JSON.stringify(sizes))
    if(process.env.SHOTS){
     await p.waitForTimeout(950)
     await p.screenshot({path:process.env.SHOTS+'/lift11.png'})
    }
   }
   await p.waitForFunction(()=>!document.querySelector('#curtain').hidden)
   assert(await p.evaluate(()=>{
    const el=document.querySelector('#curtain'),r=el.getBoundingClientRect()
    return r.width>=innerWidth&&r.height>=innerHeight&&getComputedStyle(el).backgroundColor==='rgb(20, 62, 48)'
   }))
  }
  await p.waitForURL('**/menu.html')
  await p.waitForSelector('.tray')
  console.log(reduced,log,errors)
  assert.deepEqual(errors,[])
  if(failDecode){
   assert.equal(log.at(-1),'curtain end')
   assert(!log.includes('serverArm start'))
  }else if(!reduced){
   assert.equal(log.filter(x=>x==='serverArm start').length,1)
   for(const joint of ['Spine','Neck','Shoulder','Elbow','Wrist','Rays']){
    const end=log.indexOf('chef'+joint+' end')
    assert(end>=0&&end<log.indexOf('serverArm start'))
   }
   assert(log.lastIndexOf('carrier end')<log.indexOf('curtain start'))
   assert.equal(log.at(-1),'curtain end')
  }else assert.equal(log.length,0)
  const back=p.locator('#back')
  const homeIcon=await back.innerHTML()
  assert.equal(await back.getAttribute('aria-label'),'Về trang chủ')
  await p.tap('nav [data-group=every]')
  assert.notEqual(await back.innerHTML(),homeIcon)
  await p.tap('#back')
  assert.equal(await back.innerHTML(),homeIcon)
  await p.tap('#back')
  await p.waitForURL('**/index.html')
  await p.waitForSelector('#go')
  await p.close()
 }
 }finally{await b.close()}
})()
