// Run from v4 with node tools/check-performance.cjs. Times are diagnostics, not pass/fail gates.
const assert=require('node:assert/strict')
const {pathToFileURL}=require('node:url')
const {resolve}=require('node:path')
const {chromium}=require(process.env.PLAYWRIGHT_ROOT||process.env.USERPROFILE+'/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright')

function instrument(){
 // First frame callback with a visible state change. This excludes monitor/compositor latency.
 const world=()=>document.querySelector('#world')?.style.transform
 window.samples=[]
 function observe(kind,event,changed){
  const start=event.timeStamp
  const sample={kind,ms:null}
  samples.push(sample)
  const frame=()=>{
   if(changed())sample.ms=Math.round(performance.now()-start)
   else if(performance.now()-start<2500)requestAnimationFrame(frame)
  }
  requestAnimationFrame(frame)
 }
 addEventListener('pointerup',e=>{
  const button=e.target.closest('nav button,#more')
  if(!button)return
  if(button.id==='more'){
   const spine=document.querySelector('#chefSpine')
   const before=getComputedStyle(spine).transform
   observe('explore',e,()=>getComputedStyle(spine).transform!==before)
  }else{
   const before=world()
   observe('category',e,()=>button.matches('[aria-pressed=true]')&&world()!==before)
  }
 },true)
 addEventListener('pointermove',e=>{
  if(!window.gesture||!e.isPrimary)return
  const before=world()
  observe(window.gesture,e,()=>world()!==before)
 },true)
}
function report(samples,kind){
 const times=samples.filter(s=>s.kind===kind).map(s=>s.ms)
 assert(times.length>0&&times.every(t=>Number.isFinite(t)),kind+' missing visual feedback: '+JSON.stringify(times))
 times.sort((a,b)=>a-b)
 const pct=f=>times[Math.ceil(times.length*f)-1]
 console.log(kind,{n:times.length,p50:pct(.5),p95:pct(.95),max:pct(1),atLeast100ms:times.filter(t=>t>=100).length})
}
;(async()=>{
 const b=await chromium.launch({channel:'chrome',headless:true})
 try{
  const viewport={width:390,height:844}
  console.log('local file, offline, headless Chrome',b.version(),process.platform,viewport,'unthrottled, ms')
  const p=await b.newPage({viewport,offline:true,isMobile:true,hasTouch:true,reducedMotion:'no-preference'})
  p.setDefaultTimeout(15000)
  const errors=[]
  p.on('pageerror',e=>errors.push(e.message))
  p.on('request',r=>{if(/^https?:/.test(r.url()))errors.push(r.url().slice(0,100))})
  p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,150))})
  await p.addInitScript(instrument)
  const load=async name=>{
   await p.waitForLoadState('load')
   console.log(name,await p.evaluate(()=>{
    const n=performance.getEntriesByType('navigation')[0]
    return {domReady:Math.round(n.domContentLoadedEventEnd),load:Math.round(n.loadEventEnd)}
   }))
  }
  await p.goto(pathToFileURL(resolve('index.html')).href)
  await load('landing')
  await p.evaluate(()=>scrollTo(0,document.body.scrollHeight))
  await p.waitForFunction(()=>current===1)
  await p.tap('#more')
  await p.waitForFunction(()=>window.samples?.[0]?.ms!=null)
  report(await p.evaluate(()=>samples),'explore')
  await p.waitForURL('**/menu.html')
  await load('menu')
  await p.tap('#dismiss')
  for(const id of ['every','daily','extra','pot','cold','every','pot','daily','cold','extra']){
   await p.tap('nav [data-group='+id+']')
   await p.waitForTimeout(550)
  }
  await p.tap('#home')
  await p.waitForTimeout(600)
  report(await p.evaluate(()=>samples),'category')
  const c=await p.context().newCDPSession(p)
  const touch=(type,...pts)=>c.send('Input.dispatchTouchEvent',{type:'touch'+type,touchPoints:pts.map(([x,y],id)=>({x,y,id}))})
  for(let cycle=0;cycle<3;cycle++){
   await p.evaluate(()=>window.gesture='pinch')
   const radius=cycle===0?[50,70,90,110,130]:[130,110,90,110,130]
   const pair=r=>[[195-r,400],[195+r,400]]
   await touch('Start',...pair(radius[0]))
   for(const r of radius.slice(1))await touch('Move',...pair(r))
   await touch('End')
   await p.evaluate(()=>window.gesture='pan')
   await touch('Start',[190,400])
   for(const d of [-24,-48,-72,-48,-24,0])await touch('Move',[190+d,400+d])
   await touch('End')
  }
  await p.waitForTimeout(250)
  const data=await p.evaluate(()=>samples)
  for(const kind of ['pinch','pan'])report(data,kind)
  assert.equal(await p.locator('.chosen,.tray.active').count(),0)
  assert.deepEqual(errors,[])
  console.log('No HTTP(S) requests, script errors, console errors or accidental selections')
 }finally{await b.close()}
})()
