;(()=>{
 /* PICTURES */
 const $=s=>document.querySelector(s)
 const reduced=matchMedia('(prefers-reduced-motion: reduce)')
 const view=$('#viewport'),world=$('#world'),week=$('#week'),nav=$('nav'),finder=$('#finder')
 const today=()=>2+['Mon','Tue','Wed','Thu','Fri','Sat','Sun'].indexOf(new Intl.DateTimeFormat('en-US',{weekday:'short',timeZone:'Asia/Ho_Chi_Minh'}).format(new Date()))
 const weekday=n=>n===8?'Chủ nhật':'Thứ '+n
 const fold=s=>s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replaceAll('đ','d').trim()
 const cost=m=>Array.isArray(m.price)?'Nhỏ '+m.price[0]+'k · Lớn '+m.price[1]+'k':m.price+'.000đ'+(m.unit?' / '+m.unit:'')
 const availability=m=>!m.days?(m.group==='extra'?'Ăn kèm lẩu':'Mỗi ngày'):m.days==='2345678'?'Cả tuần':Array.from(m.days,n=>weekday(+n)).join(' · ')
 const paths={
  landing:'M3 10.5 12 3l9 7.5M5 9v11h5v-7h4v7h5V9',
  home:'M3 9V3h6m6 0h6v6m0 6v6h-6m-6 0H3v-6M9 9h6v6H9z',
  on:'M3 9h4l5-5v16l-5-5H3zm13-2q5 5 0 10m3-13q8 8 0 16',
  off:'M3 9h4l5-5v16l-5-5H3zm13 0 6 6m0-6-6 6',
  back:'M20 12H4m7-7-7 7 7 7',
  search:'M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0M15 15l6 6',
  close:'M5 5l14 14M5 19 19 5',
  every:'M2 12h20q-1 8-10 8T2 12M4 12a4 4 0 0 1 4-5q4-6 8 0a4 4 0 0 1 4 5M8 21h8',
  daily:'M5 5h14q2 0 2 2v12q0 2-2 2H5q-2 0-2-2V7q0-2 2-2M7 3v4m10-4v4M3 10h18M8 15l3 3 5-5',
  pot:'M4 10h16v5q0 5-5 5H9q-5 0-5-5zM1 12h3m16 0h3M7 7C4 5 9 4 7 2m5 5c-3-2 2-3 0-5m5 5c-3-2 2-3 0-5',
  extra:'M12 21v-6Q3 16 3 7q9 0 9 8M12 12Q11 3 21 3q0 9-9 9M6 21h12',
  cold:'M6 2h12q2 0 2 2v16q0 2-2 2H6q-2 0-2-2V4q0-2 2-2M4 10h16M8 5v2m0 6v3'
 }
 const icon=k=>'<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round"><path d="'+paths[k]+'"/></svg>'

 function backButton(atHome){
  $('#back').innerHTML=icon(atHome?'landing':'back')
  $('#back').setAttribute('aria-label',atHome?'Về trang chủ':'Quay lại')
 }
 backButton(true)
 $('#search').innerHTML=icon('search')
 $('#home').insertAdjacentHTML('afterbegin',icon('home'))
 $('#closeSearch').innerHTML=icon('close')
 let audio,sound=true
 try{sound=sessionStorage.getItem('td3-fx')!=='0'}catch{}
 function soundIcon(){
  $('#audio').innerHTML=icon(sound?'on':'off')
  $('#audio').setAttribute('aria-pressed',sound)
 }
 function tone(freq=440){
  if(!sound||document.hidden||!window.AudioContext)return
  try{
   audio??=new AudioContext()
   if(audio.state==='suspended')audio.resume().catch(()=>{})
   const t=audio.currentTime,osc=audio.createOscillator(),gain=audio.createGain()
   osc.frequency.value=freq
   osc.frequency.exponentialRampToValueAtTime(freq*1.36,t+.09)
   gain.gain.setValueAtTime(.0001,t)
   gain.gain.exponentialRampToValueAtTime(.042,t+.014)
   gain.gain.exponentialRampToValueAtTime(.0001,t+.16)
   osc.connect(gain).connect(audio.destination)
   osc.start(t);osc.stop(t+.18)
  }catch{}
 }
 soundIcon()
 $('#audio').onclick=()=>{
  sound=!sound;soundIcon();tone()
  try{sessionStorage.setItem('td3-fx',sound?'1':'0')}catch{}
 }
 const make=(tag,cls,parent,label)=>{
  const el=document.createElement(tag)
  el.className=cls
  if(label)el.textContent=label
  parent.append(el)
  return el
 }
 function photo(id){
  const img=new Image()
  img.decoding='async';img.draggable=false;img.alt=''
  img.onerror=()=>{img.onerror=null;img.src=pictures.missing}
  img.src=pictures[id]||pictures.missing
  return img
 }
 // Show the board first. Each batch covers at most four distinct pictures.
 const pending=new Map(),ready=new Set()
 function loadBatch(){
  // Keep the active tray moving; defer off-screen work until the camera rests.
  if((animation||touches.size)&&!pending.has(activeTray)){
   setTimeout(()=>requestAnimationFrame(loadBatch),100)
   return
  }
  const tray=pending.has(activeTray)?activeTray:pending.keys().next().value
  if(!tray)return
  const ids=pending.get(tray)
  for(const id of ids.splice(0,4)){
   if(ready.has(id))continue
   ready.add(id)
   for(const btn of byPicture.get(id)){
    if(!detailed.has(btn))btn.firstElementChild.src=pictures[id]
   }
  }
  if(!ids.length)pending.delete(tray)
  if(pending.size)requestAnimationFrame(loadBatch)
 }
 const byPicture=new Map()
 function startPhotos(){
  for(const tray of trays.values()){
   const ids=new Set()
   for(const btn of tray.querySelectorAll('.food')){
    const id=btn.item.pic
    if(id==null)continue
    ids.add(id)
    if(!byPicture.has(id))byPicture.set(id,[])
    byPicture.get(id).push(btn)
   }
   pending.set(tray,[...ids])
  }
  requestAnimationFrame(()=>setTimeout(()=>requestAnimationFrame(loadBatch),100))
 }

 // Decode off-screen and only replace a thumbnail if its dish is still wanted.
 const detailed=new Set(),failed=new Set(),loading=new Map()
 let wanted=[],detailTimer
 function pumpDetails(){
  for(const btn of wanted){
   if(loading.size>=2)break
   const id=btn.item.pic
   if(detailed.has(btn)||failed.has(id)||loading.has(id))continue
   const img=new Image()
   img.alt='';img.draggable=false;img.decoding='async'
   loading.set(id,img)
   img.src='detail/'+id+'.webp'
   img.decode().then(()=>{
    for(const target of wanted){
     if(target.item.pic!==id||detailed.has(target))continue
     target.firstElementChild.replaceWith(target===btn?img:img.cloneNode())
     detailed.add(target)
     if(target===chosen)dishPhoto.src=img.src
    }
   }).catch(()=>failed.add(id)).finally(()=>{
    loading.delete(id)
    pumpDetails()
   })
  }
 }
 function refreshDetails(){
  const candidates=[]
  if(chosen&&chosen.item.pic!=null)candidates.push({btn:chosen,distance:-1})
  if(!chosen&&camera.z>minimum()*1.04){
   for(const tray of trays.values()){
    const box=tray.getBoundingClientRect()
    if(box.right<=0||box.left>=viewportWidth||box.bottom<=topEdge||box.top>=topEdge+space)continue
    for(const btn of tray.querySelectorAll('.food')){
     if(btn.item.pic==null||failed.has(btn.item.pic))continue
     const r=btn.firstElementChild.getBoundingClientRect()
     if(r.right<=0||r.left>=viewportWidth||r.bottom<=topEdge||r.top>=topEdge+space)continue
     if(Math.min(r.width,r.height)*devicePixelRatio<=112)continue
     const distance=Math.hypot(r.x+r.width/2-viewportWidth/2,r.y+r.height/2-topEdge-space/2)
     candidates.push({btn,distance})
    }
   }
  }
  // While reading, only the selected dish needs a full-size image.
  candidates.sort((a,b)=>a.distance-b.distance)
  const limit=chosen?1:6
  wanted=candidates.slice(0,limit).map(c=>c.btn)
  for(const btn of detailed){
   if(wanted.includes(btn))continue
   btn.firstElementChild.replaceWith(photo(btn.item.pic))
   detailed.delete(btn)
  }
  pumpDetails()
 }
 // World-space rectangles never move when the camera changes.
 const layout={every:[54,54,464,1030,2],extra:[548,54,464,1030,2],cold:[1042,54,464,1030,2],daily:[54,1132,703,1594],pot:[803,1132,703,1594]}
 const trays=new Map(),targets=new Map()
 function plates(parent,items,cols){
  const grid=make('div','plates',parent)
  grid.style.setProperty('--cols',cols)
  grid.style.setProperty('--rows',Math.ceil(items.length/cols))
  for(const item of items){
   const btn=make('button','food',grid)
   btn.item=item
   btn.append(photo())
   make('span','',btn,item.name)
   make('b','',btn,cost(item))
   btn.setAttribute('aria-label',[item.name,cost(item),item.note].filter(Boolean).join(', '))
   btn.tabIndex=-1
   if(!targets.has(item))targets.set(item,[])
   targets.get(item).push(btn)
  }
 }
 for(const [key,label,title] of menuGroups){
  const [x,y,w,h,cols]=layout[key]
  const tray=make('section','tray '+key,world)
  trays.set(key,tray)
  tray.dataset.group=key
  tray.style.cssText='left:'+x+'px;top:'+y+'px;width:'+w+'px;height:'+h+'px'
  const heading=make('button','trayTitle',tray,key==='pot'?'Lẩu theo ngày':label)
  heading.tabIndex=-1
  const items=menuItems.filter(m=>m.group===key)
  if(cols)plates(tray,items,cols)
  else{
   const days=make('div','days',tray)
   for(let n=2;n<=8;n++){
    const day=make('div','day',days)
    day.dataset.day=n
    make('button','dayTitle',day,weekday(n)).tabIndex=-1
    const dishes=items.filter(m=>m.days.includes(n))
    plates(day,dishes,dishes.length>4?3:2)
   }
  }
  const btn=make('button','',nav)
  btn.innerHTML=icon(key)+label
  btn.dataset.group=key
  btn.onclick=()=>{focusNode(tray);complete('tray')}
 }
 for(let n=2;n<=8;n++){
  const btn=make('button','',week,n===8?'CN':'T'+n)
  btn.dataset.day=n
  btn.setAttribute('aria-label',weekday(n))
  btn.onclick=()=>focusNode(activeTray.querySelector('[data-day="'+n+'"]'))
 }
 function markToday(){
  const n=today()
  for(const d of document.querySelectorAll('[data-day]')){
   const match=Number(d.dataset.day)===n
   d.classList.toggle('today',match)
   const title=d.querySelector('.dayTitle')
   if(title){
    title.textContent=weekday(+d.dataset.day)
    if(match)make('i','',title,' · Hôm nay')
   }
  }
 }
 markToday()
 setInterval(markToday,60000)
 document.addEventListener('visibilitychange',()=>{if(!document.hidden)markToday()})
 let activeTray=null,activeDay=null,chosen=null,current=world
 let camera={x:0,y:0,z:1},animation=0,panFrame=0
 const clamp=(x,a,b)=>Math.max(a,Math.min(x,b))
 let topEdge,space,usableWidth,viewportWidth,boardWidth,boardHeight,found=null
 function measure(){
  viewportWidth=view.clientWidth
  usableWidth=Math.min(viewportWidth-24,nav.getBoundingClientRect().width)
  boardWidth=world.offsetWidth
  boardHeight=world.offsetHeight
  topEdge=$('header').getBoundingClientRect().bottom+10
  space=Math.max(1,nav.getBoundingClientRect().top-10-topEdge)
 }
 measure()
 const minimum=()=>Math.min(usableWidth/boardWidth,space/boardHeight)
 function bounds(next){
  const z=clamp(next.z,minimum(),5)
  const limit=(v,d)=>d>=0?d/2:clamp(v,d,0)
  return {z,x:limit(next.x,viewportWidth-boardWidth*z),y:topEdge+limit(next.y-topEdge,space-boardHeight*z)}
 }
 function paint(next){
  camera=bounds(next)
  const {x,y,z}=camera
  world.style.transform='translate('+x+'px,'+y+'px) scale('+z+')'
  // Only the outlined dish needs a constant-width stroke during zoom.
  const marked=found
  if(marked)marked.style.setProperty('--scale',z)
  world.classList.toggle('far',z<.34&&!chosen&&!activeDay)
  world.classList.toggle('mid',z<.83&&!chosen&&!activeDay)
  world.classList.toggle('distant',z<.75)
  clearTimeout(detailTimer)
  detailTimer=setTimeout(refreshDetails,200)

 }
 function stop(){cancelAnimationFrame(animation);animation=0}
 function fly(goal,ms=460){
  stop()
  if(reduced.matches||!ms)return paint(goal)
  clearTimeout(detailTimer)
  const start=performance.now(),from=camera,to=bounds(goal)
  function step(t){
   const s=clamp((t-start)/ms,0,1)
   const k=s*s*(3-2*s)
   const at=key=>from[key]+(to[key]-from[key])*k
   paint({x:at('x'),y:at('y'),z:at('z')})
   animation=s<1?requestAnimationFrame(step):0
  }
  animation=requestAnimationFrame(step)
 }
 function frame(node){
  const r=node.getBoundingClientRect(),wr=world.getBoundingClientRect()
  const w=r.width/camera.z,h=r.height/camera.z
  const x=(r.left-wr.left)/camera.z+w/2,y=(r.top-wr.top)/camera.z+h/2
  if(node===world)return {z:minimum(),x:0,y:topEdge}
  const z=Math.min(5,Math.min(usableWidth/w,space/h)*.98)
  return {z,x:viewportWidth/2-x*z,y:topEdge+space/2-y*z}
 }
 function renderHeading(){
  const heading=$('h1'),group=menuGroups.find(g=>g[0]===activeTray?.dataset.group)
  heading.textContent=group?group[2]:'Thực đơn'
  if(group&&heading.scrollWidth>heading.clientWidth)heading.textContent=group[1]
 }
 document.fonts.ready.then(renderHeading)
 function highlight(node){
  const previous=current
  activeTray=node.closest('.tray')
  activeDay=node.closest('.day')
  chosen=node.classList.contains('food')?node:null
  current=node
  const group=activeTray?.dataset.group
  for(const btn of nav.children)btn.setAttribute('aria-pressed',btn.dataset.group===group)
  week.hidden=!!chosen||(group!=='daily'&&group!=='pot')
  for(const btn of week.children)btn.setAttribute('aria-pressed',btn.dataset.day===activeDay?.dataset.day)
  for(const el of world.querySelectorAll('.active,.chosen'))el.classList.remove('active','chosen')
  activeTray?.classList.add('active')
  activeDay?.classList.add('active')
  chosen?.classList.add('chosen')
  if(chosen)refreshDetails()
  else wanted=[]
  renderHeading()
  backButton(node===world)
  if(previous!==node){
   for(const el of previous.querySelectorAll(':scope > .plates > .food'))el.tabIndex=-1
   for(const el of node.querySelectorAll(':scope > .plates > .food'))el.tabIndex=0
  }
  measure()
 }
 const dishView=$('#dishView'),dishPhoto=$('#dishPhoto'),paper=$('#dishPaper')
 let beforeDish=null,closing=false,motions=[]
 function layoutDish(){
  dishView.style.setProperty('--dish-top',topEdge+'px')
  dishView.style.setProperty('--dish-bottom',(innerHeight-topEdge-space)+'px')
 }
 function cancelMotion(){
  for(const a of motions){a.onfinish=null;a.cancel()}
  motions=[]
 }
 function showDish(source){
  const item=chosen.item
  pauseLesson()
  view.inert=true
  dishView.hidden=paper.hidden=false
  layoutDish()
  dishView.scrollTop=0
  dishPhoto.src=detailed.has(chosen)?chosen.firstElementChild.src:pictures[item.pic]||pictures.missing
  $('#dishSchedule').textContent=availability(item)
  $('#dishName').textContent=item.name
  $('#dishPrice').textContent=Array.isArray(item.price)
   ?'Nhỏ '+item.price[0]+'.000đ · Lớn '+item.price[1]+'.000đ'
   :cost(item)
  $('#dishDescription').textContent=item.description
  $('#dishNote').hidden=item.pic!=null
  $('#dishNote').textContent=item.pic==null?'Chưa có hình món này':''
  dishView.focus({preventScroll:true})
  if(reduced.matches)return
  const dest=dishPhoto.getBoundingClientRect()
  const dx=source.left+source.width/2-dest.left-dest.width/2
  const dy=source.top+source.height/2-dest.top-dest.height/2
  const ratio=Math.min(source.width,source.height)/dest.width
  const move=(el,frames)=>el.animate(frames,{duration:490,fill:'both',easing:'cubic-bezier(.3,.04,.16,1)'})
  motions=[
   move(dishPhoto,[{transform:'translate('+dx+'px,'+dy+'px) scale('+ratio+')'},{transform:'none'}]),
   move(world,[{scale:1},{scale:1.055}]),
   move(paper,[{transform:'translateY(100%)',opacity:0},{transform:'translateY(0)',opacity:1}]),
   move($('.dishHalo'),[{opacity:0,transform:'scale(.55)'},{opacity:1,transform:'none'}]),
   move($('#dishCopy'),[{transform:'translateY(38vh)',opacity:0},{opacity:0,offset:.28},{transform:'none',opacity:1}])
  ]
 }
 function hideDish(){
  cancelMotion()
  dishView.hidden=paper.hidden=true
  dishPhoto.removeAttribute('src')
  view.inert=false
  closing=false
  beforeDish=null
 }
 function returnToTray(){
  if(closing)return
  closing=true
  const target=chosen,previous=beforeDish
  const finish=()=>{
   hideDish()
   highlight(previous.node)
   paint(previous.camera||frame(previous.node))
   target.focus({preventScroll:true})
   refreshLesson(400)
  }
  tone(380)
  if(reduced.matches||!motions.length||dishView.scrollTop||!motions[0].currentTime)return finish()
  motions[0].onfinish=finish
  for(const a of motions){a.playbackRate=-1.35;a.play()}
 }
 function focusNode(node,ms=460){
  if(!node)return
  // Every entry point, including search and keyboard shortcuts, respects the tray level.
  if(node===world&&chosen)return up()
  const dish=node.classList.contains('food')
  if(dish){
   const parent=node.closest('.day,.tray')
   if(parent!==(activeDay||activeTray))node=parent
  }
  found?.classList.remove('found')
  found=null
  if(chosen){
   if(node===chosen)return
   hideDish()
   highlight(activeDay||activeTray)
  }
  if(node.classList.contains('food')){
   // A search result can be selected before the tray finishes zooming.
   if(animation){stop();paint(frame(current))}
   const source=node.firstElementChild.getBoundingClientRect()
   beforeDish={node:current,camera}
   highlight(node)
   showDish(source)
   tone(630)
   return
  }
  highlight(node)
  tone(activeDay?510:380)
  fly(frame(node),ms)
  refreshLesson(ms+60)
 }
 const curtain=$('#curtain')
 function restorePage(){
  curtain.getAnimations().forEach(a=>a.cancel())
  curtain.hidden=true
  document.body.inert=false
  try{sound=sessionStorage.getItem('td3-fx')!=='0'}catch{}
  soundIcon()
 }
 addEventListener('pageshow',e=>{if(e.persisted)restorePage()})
 async function up(){
  if(document.body.inert)return
  if(chosen)return returnToTray()
  if(activeDay)return focusNode(activeTray)
  if(activeTray)return focusNode(world)
  document.body.inert=true
  try{
   if(!reduced.matches){
    curtain.hidden=false
    await curtain.animate([{opacity:0},{opacity:1}],{duration:220,easing:'ease-in'}).finished
   }
   location.assign('index.html')
  }catch(error){
   restorePage()
   console.error(error)
  }
 }
 $('#back').onclick=up
 $('#home').onclick=()=>focusNode(world)
 function zoomAt(x,y,factor,smooth){
  stop()
  const z=clamp(camera.z*factor,minimum(),5)
  const goal={z,x:x-(x-camera.x)*z/camera.z,y:y-(y-camera.y)*z/camera.z}
  const changed=z!==camera.z
  if(smooth)fly(goal,240)
  else paint(goal)
  if(changed)complete('zoom')
 }
 function zoom(f){tone(320);zoomAt(viewportWidth/2,topEdge+space/2,f,true)}

 view.addEventListener('wheel',e=>{
  e.preventDefault()
  const r=view.getBoundingClientRect()
  zoomAt(e.clientX-r.left,e.clientY-r.top,Math.exp(-clamp(e.deltaY,-150,150)*.003),false)
 },{passive:false})
 function activate(target){
  const food=target.closest('.food'),day=target.closest('.day'),tray=target.closest('.tray')
  if(!tray)return
  if(tray!==activeTray)focusNode(tray)
  else focusNode(food||day||tray)
  complete(chosen?'food':'tray')
 }
 const touches=new Map()
 let origin,gestureBox,lastTrayTap,moved=false,multi=false
 function sample(){
  const [a,b]=touches.values()
  if(!b)return {...a,d:0}
  return {x:(a.x+b.x)/2,y:(a.y+b.y)/2,d:Math.max(1,Math.hypot(a.x-b.x,a.y-b.y))}
 }
 function reset(){origin={...sample(),camera,target:origin?.target}}
 view.onpointerdown=e=>{
  if(e.button!==0||touches.size>=2)return
  // A resize or delayed frame may end the animation between taps.
  const repeat=lastTrayTap&&current===lastTrayTap.node&&e.timeStamp-lastTrayTap.time<400&&
   Math.hypot(e.clientX-lastTrayTap.x,e.clientY-lastTrayTap.y)<18
  const inFlight=!!animation||repeat
  lastTrayTap=null
  stop()
  gestureBox=view.getBoundingClientRect()
  touches.set(e.pointerId,{x:e.clientX-gestureBox.left,y:e.clientY-gestureBox.top})
  view.setPointerCapture(e.pointerId)
  moved=touches.size>1
  reset()
  multi=moved
  if(!moved){
   origin.target=e.target
   origin.inFlight=inFlight
  }
 }
 function flush(){
  panFrame=0
  if(!touches.size||!moved)return
  const p=sample(),c=origin.camera
  // A fitted board has no pan range. Ease into detail under the first drag.
  const distance=Math.hypot(p.x-origin.x,p.y-origin.y)
  const pull=c.z<=minimum()+.001?1+Math.min(1.5,distance/125):1
  const z=clamp(c.z*(origin.d?p.d/origin.d:pull),minimum(),5)
  paint({z,x:p.x-(origin.x-c.x)*z/c.z,y:p.y-(origin.y-c.y)*z/c.z})
 }
 view.onpointermove=e=>{
  if(!touches.has(e.pointerId))return
  const p={x:e.clientX-gestureBox.left,y:e.clientY-gestureBox.top}
  touches.set(e.pointerId,p)
  if(!moved&&Math.hypot(p.x-origin.x,p.y-origin.y)<7)return
  moved=true
  if(!panFrame)panFrame=requestAnimationFrame(flush)
 }
 function release(e){
  if(!touches.has(e.pointerId))return
  if(panFrame){cancelAnimationFrame(panFrame);flush()}
  if(e.type==='pointerup'&&moved){
   const c=origin.camera
   if(origin.d&&Math.abs(camera.z/c.z-1)>.08)complete('zoom')
   if(!multi&&Math.hypot(e.clientX-origin.x,e.clientY-origin.y)>24&&Math.hypot(camera.x-c.x,camera.y-c.y)>8)complete('pan')
  }
  touches.delete(e.pointerId)
  if(touches.size){moved=true;reset();return}
  // A second tap on a moving tray must not select a dish underneath it.
  if(!moved&&origin.inFlight){
   fly(frame(current),180)
   return
  }
  if(!moved&&e.type==='pointerup'&&Math.hypot(e.clientX-gestureBox.left-origin.x,e.clientY-gestureBox.top-origin.y)<7){
   const previous=current
   activate(origin.target)
   if(!chosen&&current!==previous)lastTrayTap={node:current,time:e.timeStamp,x:e.clientX,y:e.clientY}
  }
 }
 view.onpointerup=view.onpointercancel=view.onlostpointercapture=release
 view.onclick=e=>{if(e.detail===0)activate(e.target)}
 document.addEventListener('keydown',e=>{
  if(finder.open||lessons.open)return
  if(e.key==='Escape')return up()
  if(chosen&&e.key!=='Home')return
  if(e.key==='+'||e.key==='=')return zoom(1.5)
  if(e.key==='-')return zoom(1/1.5)
  if(e.key==='Home')return focusNode(world)
  const dir={ArrowRight:[-80,0],ArrowLeft:[80,0],ArrowDown:[0,-80],ArrowUp:[0,80]}[e.key]
  if(dir){e.preventDefault();stop();paint({...camera,x:camera.x+dir[0],y:camera.y+dir[1]})}
 })

 const input=$('#finder input'),results=$('#matches')
 function filter(){
  const query=fold(input.value)
  const rows=menuItems.filter(m=>fold(m.name).includes(query))
  results.replaceChildren(...rows.map(m=>{
   const button=document.createElement('button')
   button.append(photo(m.pic))
   const caption=make('span','',button)
   make('b','',caption,m.name)
   caption.append([cost(m),availability(m),m.note,m.pic==null?'Chưa có hình món này':''].filter(Boolean).join(' · '))
   button.onclick=()=>{
    finder.close()
    const options=targets.get(m)
    const pick=n=>options.find(el=>el.closest('.day')?.dataset.day===String(n))
    const result=pick(activeDay?.dataset.day)||pick(today())||options[0]
    focusNode(result)
    if(!chosen){
     found=result
     found.style.setProperty('--scale',camera.z)
     found.classList.add('found')
    }
   }
   return button
  }))
  if(!rows.length)results.textContent='Chưa tìm thấy món. Thử tên ngắn hơn nhé.'
  results.scrollTop=0
 }
 $('#search').onclick=()=>{
  pauseLesson()
  input.value='';filter();finder.showModal();input.focus()
 }
 input.oninput=filter
 $('#closeSearch').onclick=()=>finder.close()
 finder.onclick=e=>{if(e.target===finder)finder.close()}
 const demo=$('#demo'),coach=$('#coach'),lessons=$('#lessons')
 const [hand,other]=demo.querySelectorAll('i')
 const copy={
  pan:'Kéo bàn rồi thả tay',
  food:'Chạm vào ảnh món bạn thích',
  tray:'Chạm vào mâm bạn muốn xem',
  zoom:'Chụm hoặc tách hai ngón để thu phóng',
 }
 const introSteps=['tray','zoom']
 const done=new Set(),key=id=>'td3-practice-v3-'+id
 for(const id of Object.keys(copy)){
  try{if(localStorage.getItem(key(id)))done.add(id)}catch{}
 }
 const sampleMs=2200,restMs=900
 let lesson,automatic=true,timer,gestures=[],rounds=0
 function finishSample(){
  endDemo()
  if(!automatic&&++rounds>=3){
   lesson=null
   coach.hidden=true
   return
  }
  timer=setTimeout(showSample,restMs)
 }
 function endDemo(){
  clearTimeout(timer)
  gestures.forEach(a=>a.cancel())
  gestures=[]
  demo.hidden=true
 }
 function pauseLesson(){
  endDemo()
  coach.hidden=true
 }
 function gesture(mode,point,dy=0,dx=0){
  endDemo()
  demo.hidden=false
  demo.className=mode
  for(const el of mode==='pinch'?[hand,other]:[hand]){
   const sign=el===hand?1:-1
   el.style.left=point.x+'px'
   el.style.top=point.y+'px'
   const offset=k=>'translate('+dx*k*sign+'px,'+dy*k*sign+'px)'
   const tap=mode==='tap'
   gestures.push(el.animate([
    {opacity:0,transform:offset(0)+' scale(1.3)'},
    {opacity:1,transform:offset(mode==='pinch'?.25:0)+' scale(.92)',offset:.22},
    {opacity:1,transform:offset(1)+(tap?' scale(.74)':''),offset:.72},
    {opacity:0,transform:offset(1)+' scale(1.12)'}
   ],{duration:sampleMs,easing:'ease-in-out',fill:'both'}))
  }
 }

 function showSample(){
  if(chosen||!lesson||finder.open||lessons.open||document.hidden)return
  if(touches.size){
   timer=setTimeout(showSample,350)
   return
  }
  const mid={x:viewportWidth/2,y:topEdge+space/2}
  let point=mid
  const step=lesson==='food'&&(!activeTray||(activeTray.querySelector('.day')&&!activeDay))?'tray':lesson
  if(step==='food'||step==='tray'){
   const selector=step==='food'?'.tray.active .food img':activeTray&&!activeDay&&activeTray.querySelector('.day')?'.tray.active .dayTitle':'.trayTitle'
   const scope=step==='food'&&activeDay?activeDay:world
   const visible=[...scope.querySelectorAll(selector)].map(el=>el.getBoundingClientRect())
    .map(r=>({x:r.left+r.width/2,y:r.top+r.height/2,w:r.width}))
    .filter(p=>p.x>16&&p.x<viewportWidth-16&&p.y>topEdge&&p.y<topEdge+space)
   const large=visible.filter(p=>p.w>=Math.max(...visible.map(v=>v.w))*.78)
   point=large.sort((a,b)=>Math.hypot(a.x-mid.x,a.y-mid.y)-Math.hypot(b.x-mid.x,b.y-mid.y))[0]
  }
  coach.hidden=false
  coach.querySelector('span').textContent=point?(step==='tray'&&lesson==='food'?'Chạm vào mâm trước khi chọn món':copy[step]):'Kéo bàn để tìm '+(step==='food'?'ảnh món':'tên mâm')
  coach.style.top=(point&&point.y>topEdge+space*.65?topEdge+6:topEdge+space-coach.offsetHeight-6)+'px'
  if(reduced.matches){
   if(!automatic)timer=setTimeout(finishSample,sampleMs)
   return
  }
  if(!point||lesson==='pan')gesture('pan',{x:mid.x-38,y:mid.y+24},-60,85)
  else if(lesson==='zoom')gesture('pinch',mid,-38,58)
  else gesture('tap',point)
  timer=setTimeout(finishSample,sampleMs)
 }
 function refreshLesson(delay=0){
  if(!lesson)return
  pauseLesson()
  timer=setTimeout(showSample,delay)
 }
 function next(delay=0){
  lesson=introSteps.find(id=>!done.has(id))
  refreshLesson(delay)
 }
 function complete(id){
  // An early pinch must not skip the second step.
  if(!done.has(id)&&(id!=='zoom'||done.has('tray'))){
   done.add(id)
   try{localStorage.setItem(key(id),'1')}catch{}
  }
  if(lesson!==id)return
  lesson=null
  pauseLesson()
  if(automatic)next(900)
 }
 $('#dismiss').onclick=()=>{lesson=null;automatic=false;pauseLesson()}
 $('#replay').onclick=()=>{rounds=0;refreshLesson()}
 $('#help').onclick=()=>{
  pauseLesson()
  lessons.showModal()
 }
 $('#resetGuide').onclick=()=>{
  pauseLesson()
  done.clear()
  for(const id of Object.keys(copy)){
   try{localStorage.removeItem(key(id))}catch{}
  }
  automatic=true
  lesson=introSteps[0]
  lessons.close()
  // Reset starts a new tour rather than navigating back one level.
  if(chosen){hideDish();highlight(activeDay||activeTray)}
  focusNode(world)
 }
 $('#closeHelp').onclick=()=>lessons.close()
 lessons.onclick=e=>{
  if(e.target===lessons)return lessons.close()
  const id=e.target.dataset.lesson
  if(!id)return
  automatic=false
  rounds=0
  lesson=id
  if(id==='food'){
   if(!activeTray)focusNode($('.every'))
   else if(chosen)up()
  }else focusNode(world)
  lessons.close()
 }
 lessons.onclose=()=>refreshLesson(530)
 finder.onclose=()=>refreshLesson(530)
 for(const event of ['pointerdown','wheel','keydown'])addEventListener(event,()=>{
  if(!lesson||coach.hidden||lessons.open||finder.open)return
  endDemo()
  timer=setTimeout(showSample,900)
 },{capture:true,passive:true})
 addEventListener('resize',()=>{
  stop();renderHeading();measure()
  if(chosen){
   cancelMotion()
   beforeDish.camera=null
   layoutDish()
   if(closing){closing=false;returnToTray()}
   return
  }
  paint(frame(current));refreshLesson(250)
 })
 document.addEventListener('visibilitychange',()=>{
  if(document.hidden)pauseLesson()
  else if(lesson)refreshLesson()
  else if(automatic)next()
 })
 paint(frame(world))
 startPhotos()
 next()
})()
