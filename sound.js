// Original 8-bar loop and interaction sounds. All synthesis stays on device.
const feedback=(()=>{
 const panel=document.querySelector('#mix'),toggle=document.querySelector('#sound')
 const music=panel.querySelector('#music'),fx=panel.querySelector('#fx'),buzz=panel.querySelector('#buzz')
 const Audio=window.AudioContext||window.webkitAudioContext
 let ctx,band,effects,noise,started=false,step=0,next=0,timer
 let lastHit=-Infinity,lastPulse=-Infinity,lastRush=-Infinity,lastDrag=-Infinity
 const hz=n=>440*2**((n-69)/12)
 const roots=[48,45,41,43,48,45,41,43]
 const chords=[[64,67,72],[60,64,69],[60,65,69],[62,67,71]]
 const tune=[
  76,0,79,81,0,79,76,0, 72,0,76,0,69,72,0,0,
  69,72,77,0,76,0,72,0, 71,0,74,76,0,74,0,0,
  79,0,76,0,72,76,79,0, 81,0,84,0,81,79,76,0,
  77,76,72,0,69,0,72,74, 79,0,74,71,72,0,0,0
 ]
 function note(bus,time,f,length,level,type='sine',end=f){
  const osc=ctx.createOscillator(),amp=ctx.createGain()
  osc.type=type
  osc.frequency.setValueAtTime(f,time)
  osc.frequency.exponentialRampToValueAtTime(end,time+length*.75)
  amp.gain.setValueAtTime(0,time)
  amp.gain.linearRampToValueAtTime(level,time+.007)
  amp.gain.exponentialRampToValueAtTime(.0001,time+length)
  osc.connect(amp).connect(bus)
  osc.start(time);osc.stop(time+length+.01)
 }
 function brush(bus,time,length,volume,from,to){
  const src=ctx.createBufferSource(),filter=ctx.createBiquadFilter(),g=ctx.createGain()
  src.buffer=noise;filter.type='bandpass';filter.Q.value=.8
  filter.frequency.setValueAtTime(from,time)
  filter.frequency.exponentialRampToValueAtTime(to,time+length)
  g.gain.setValueAtTime(0,time)
  g.gain.linearRampToValueAtTime(volume,time+length*.24)
  g.gain.exponentialRampToValueAtTime(.0001,time+length)
  src.connect(filter).connect(g).connect(bus);src.start(time);src.stop(time+length)
 }
 function schedule(){
  if(!ctx||ctx.state!=='running'||document.hidden||!started||!music.checked)return
  if(next<ctx.currentTime)next=ctx.currentTime+.025
  while(next<ctx.currentTime+.15){
   const bar=Math.floor(step/8),beat=step%8,n=tune[step]
   if(n){
    note(band,next,hz(n),.36,.115)
    note(band,next,hz(n+12),.12,.022,'triangle')
   }
   if(beat===0||beat===4)note(band,next,hz(roots[bar]+(beat?7:0)),.46,.16,'triangle')
   if(beat===2||beat===6)chords[bar%4].forEach((k,i)=>note(band,next+i*.014,hz(k),.19,.05,'triangle'))
   if(beat%2)brush(band,next,.09,.043,6500,3700)
   next+=(beat%2 ? .88 : 1.12)*30/108
   step=(step+1)%64
  }
 }
 const welcome=document.querySelector('#welcomeAudio')
 let cuePending=!!Audio,ready=false
 function chime(){
  if(!ready||!cuePending||ctx?.state!=='running'||!fx.checked||document.hidden)return
  cuePending=false
  const t=ctx.currentTime+.012
  ;[72,76,79].forEach((n,i)=>note(effects,t+i*.14,hz(n),.32,.054+i*.023))
 }
 function dismiss(){
  if(welcome.hidden||welcome.classList.contains('dismiss'))return
  welcome.classList.add('dismiss')
  setTimeout(()=>{welcome.hidden=true},200)
 }
 function welcomeGesture(e){
  if(e.target.closest?.('#mix,#sound,#skip'))return
  if(cuePending){ready=true;unlock();chime()}
 }
 addEventListener('pointerup',welcomeGesture,{passive:true,once:true})
 addEventListener('keydown',welcomeGesture,{once:true})
 addEventListener('click',e=>{
  if(e.target.closest('#skip'))cuePending=false
  if(e.target.closest('#go,#info'))welcomeGesture(e)
  dismiss()
 },true)
 addEventListener('scroll',()=>{if(scrollY>5)dismiss()},{passive:true})
 if(scrollY>5||!Audio){welcome.hidden=true;cuePending=false}
 else{
  setTimeout(()=>{
   if(!cuePending||document.hidden)return
   ready=true;unlock();chime()
  },780)
  setTimeout(dismiss,4700)
  addEventListener('keydown',e=>{if(e.key==='Escape')dismiss()})
 }

 function sync(){
  chime()
  toggle.classList.toggle('silent',!music.checked&&!fx.checked)
  if(!ctx)return
  band.gain.setTargetAtTime(music.checked ? .90 : 0,ctx.currentTime,.02)
  effects.gain.setTargetAtTime(fx.checked ? 1.50 : 0,ctx.currentTime,.012)
  clearInterval(timer)
  if(started&&music.checked&&!document.hidden){schedule();timer=setInterval(schedule,55)}
 }
 function unlock(play=false){
  if(play)started=true
  if(!Audio||(!music.checked&&!fx.checked))return
  if(!ctx){
   try{ctx=new Audio()}catch{return}
   ctx.addEventListener('statechange',chime);band=ctx.createGain();effects=ctx.createGain()
   band.gain.value=0;effects.gain.value=0
   band.connect(ctx.destination);effects.connect(ctx.destination)
   noise=ctx.createBuffer(1,Math.ceil(ctx.sampleRate*.45),ctx.sampleRate)
   const data=noise.getChannelData(0)
   for(let i=0;i<data.length;i++)data[i]=Math.random()*2-1
  }
  if(ctx.state!=='running')ctx.resume().then(sync).catch(()=>{})
  sync()
 }
 const audible=()=>ctx&&fx.checked&&!document.hidden
 function pulse(ms){
  const now=performance.now()
  if(!buzz.checked||document.hidden||now-lastPulse<145)return
  lastPulse=now
  try{navigator.vibrate?.(ms)}catch{}
 }
 function tap(kind=0){
  if(!audible())return
  const f=hz([72,67,74,69,76,79][kind])
  note(effects,ctx.currentTime,f,.145,.15,'sine',f*1.42)
  note(effects,ctx.currentTime+.052,f*1.5,.12,.075)
 }
 function land(kind,back=false){
  if(document.hidden)return
  const now=performance.now()
  if(!back&&now-lastHit<82)return
  lastHit=now
  pulse(back?26:[23,15,11,18,10,8][kind])
  if(!audible())return
  const f=[240,320,405,285,490,690][kind],t=ctx.currentTime
  note(effects,t,f,.12,kind===5 ? .075 : .17,'sine',f*.48)
  note(effects,t+.008,back?1046:784,.18,kind===5 ? .018 : .036)
  if(back)note(effects,t+.075,1318,.14,.036)
 }
 function drag(y){
  const now=performance.now()
  if(!audible()||now-lastDrag<130)return
  lastDrag=now
  const f=400-Math.max(-150,Math.min(150,y))
  note(effects,ctx.currentTime,f,.105,.055,'sine',f*1.3)
 }
 function rush(up){
  const now=performance.now()
  if(!audible()||now-lastRush<460)return
  lastRush=now
  brush(effects,ctx.currentTime,.3,.22,up?520:3100,up?3100:520)
 }
 let prevY=scrollY,prevTime=performance.now()
 addEventListener('scroll',()=>{
  const now=performance.now(),dy=scrollY-prevY
  if(Math.abs(dy)>Math.max(19,Math.min(65,now-prevTime)*1.22))rush(dy<0)
  prevY=scrollY;prevTime=now
 },{passive:true})
 addEventListener('visibilitychange',()=>{
  if(document.hidden)ctx?.suspend().catch(()=>{})
  else if(ctx&&(music.checked||fx.checked))ctx.resume().catch(()=>{})
  sync()
 })
 toggle.onclick=()=>{panel.hidden=!panel.hidden;toggle.setAttribute('aria-expanded',String(!panel.hidden))}
 addEventListener('pointerdown',e=>{
  if(!panel.contains(e.target)&&!toggle.contains(e.target)&&!panel.hidden)toggle.click()
  if(!e.target.closest('#skip')&&!panel.contains(e.target)&&!toggle.contains(e.target))unlock()
 },true)
 addEventListener('pointerup',e=>{if(!e.target.closest('#skip')&&ctx?.state==='suspended')unlock()},{passive:true})
 addEventListener('keydown',e=>{if(e.key==='Escape'&&!panel.hidden){toggle.click();toggle.focus()}})
 addEventListener('click',e=>{
  if(e.target.closest('#go,#info,#pause,dialog button')){unlock(e.target.closest('#go')!==null);tap(2)}
 },true)
 for(const input of [music,fx,buzz])input.onchange=()=>{
  try{sessionStorage.setItem('td3-'+input.id,input.checked?'1':'0')}catch{}
  if(input===fx){
   if(!fx.checked)cuePending=false
  }
  if(input===buzz){if(buzz.checked)pulse(18);else navigator.vibrate?.(0)}
  else{unlock(input===music&&music.checked);sync();if(input===fx)tap()}
 }
 function restoreEffects(){
  if(!Audio)return
  try{
   for(const input of [music,fx,buzz]){
    const saved=sessionStorage.getItem('td3-'+input.id)
    if(saved!==null&&!input.disabled)input.checked=saved==='1'
   }
  }catch{}
  sync()
 }
 restoreEffects()
 addEventListener('pageshow',event=>{if(event.persisted)restoreEffects()})
 if(!Audio){music.checked=fx.checked=false;music.disabled=fx.disabled=true}
 if(typeof navigator.vibrate!=='function'){buzz.checked=false;buzz.disabled=true;buzz.parentElement.title='Thiết bị chưa hỗ trợ rung'}
 sync()
 function table(event){
  unlock(true)
  if(!audible())return
  const t=ctx.currentTime
  if(event==='reach'){brush(effects,t,.31,.12,550,2200);return}
  if(event==='sweep'){brush(effects,t,.43,.25,320,3500);return}
  if(event==='lift'){note(effects,t,228,.24,.12,'sine',435);note(effects,t+.05,980,.32,.04);return}
  const keys={menu:[67,72,76,79],pick:[76,79,84],serve:[79,76,72]}[event]
  keys.forEach((n,i)=>note(effects,t+i*.095,hz(n),.31,.088))
  if(event==='menu'){land(0);pulse(16)}
 }
 return {tap,land,drag,rush,table}
})()
