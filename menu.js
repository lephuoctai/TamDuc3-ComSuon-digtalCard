// One cached canvas shared by the carry pose and the menu. The full dish
// remains interactive only in the original scene.
const table=(()=>{
 const stage=$('section'),root=document.documentElement,scene=$('#tableScene')
 const carrier=$('#carrier'),load=$('#loadPlate'),curtain=$('#curtain'),meal=$('#meal')
 const art=document.createElement('canvas')
 art.className='mealArt'
 art.width=1152;art.height=768
 let cache,busy=false,hold=null
 const background=[$('footer'),dish,title,brand,intro]
 async function flatten(){
  const plate=new Image(),food=new Image()
  const svg=dish.querySelector('svg').cloneNode(true)
  svg.setAttribute('xmlns','http://www.w3.org/2000/svg')
  svg.setAttribute('width','1536');svg.setAttribute('height','1024')
  plate.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(new XMLSerializer().serializeToString(svg))
  food.src=getComputedStyle(pieces[0]).backgroundImage.slice(5,-2)
  await Promise.all([plate.decode(),food.decode()])
  const c=art.getContext('2d')
  c.setTransform(.75,0,0,.75,0,0)
  c.drawImage(plate,0,0,1536,1024)
  for(const {el,x,y,w,h,angle} of parts){
   c.save()
   c.translate(x,y);c.rotate(angle*Math.PI/180)
   c.filter=el.style.filter
   c.drawImage(food,...crops[el.dataset.kind],-w/2,-h/2,w,h)
   c.restore()
  }
 }
 function prepare(){
  if(!cache)cache=flatten().catch(err=>{cache=null;throw err})
  return cache
 }
 const motion=(el,frames,duration,extra={})=>el.animate(frames,{duration,easing:'ease-in-out',fill:'both',...extra})
 const fade=async dark=>{
  curtain.hidden=false
  const f=motion(curtain,[{opacity:dark?0:1},{opacity:dark?1:0}],reduce.matches?1:dark?390:480)
  await f.finished
  curtain.hidden=!dark
  f.cancel()
 }
 function lock(yes){
  stage.inert=yes
  root.classList.toggle('lockTable',yes||!scene.hidden)
 }
 const serve=$('#serve')
 const prev=$('#previousMeal'),next=$('#nextMeal')
 const bowl=document.createElement('canvas')
 bowl.className='mealArt bowlArt';bowl.width=900;bowl.height=830
 const dishes=[
  {name:'Cơm sườn',price:'30.000 VNĐ',image:art},
  {name:'Mì cay',price:'35.000 VNĐ',image:bowl}
 ]
 let index=0,notice,loading
 const sheet=new Image()
 function loadBowl(){
  if(!loading){
   sheet.src='mi-cay.png'
   loading=sheet.decode().then(()=>drawBowl(sheet,bowl)).catch(err=>{loading=null;throw err})
  }
  return loading
 }
 function display(i){
  index=i
  const item=dishes[i]
  meal.replaceChildren(item.image)
  serve.querySelector('span').hidden=item.image===bowl
  if(item.image===bowl)serve.setAttribute('aria-haspopup','dialog')
  else serve.removeAttribute('aria-haspopup')
  meal.setAttribute('aria-label',item.name)
  serve.querySelector('strong').textContent=item.name
  serve.querySelector('b').textContent=item.price
  prev.classList.toggle('edge',i===0)
  next.classList.toggle('edge',i===dishes.length-1)
 }
 function announce(message){
  notice?.remove()
  const sign=document.createElement('div')
  notice=sign
  sign.className='edgeNotice'
  sign.setAttribute('role','status')
  sign.textContent=message
  scene.append(sign)
  feedback.tap(3)
  const frames=reduce.matches?[{opacity:1},{opacity:1,offset:.86},{opacity:0}]:[
   {transform:'translateY(-35dvh) rotate(-6deg)'},
   {transform:'translateY(8px) rotate(3deg)',offset:.19},
   {transform:'translateY(-3px) rotate(-2deg)',offset:.28},
   {transform:'translateY(0) rotate(0)',offset:.4},
   {opacity:1,offset:.78},{opacity:0}
  ]
  sign.animate(frames,{duration:2300,easing:'linear',fill:'forwards'}).onfinish=()=>sign.remove()
 }
 async function change(dir,x=0,y=0){
  if(busy||hold||scene.hidden||kitchen.open||dialog.open)return
  const to=index+dir
  if(!dishes[to]){
   announce(dishes.length===1?'Thực đơn chỉ có một món':dir<0?'Đây là món đầu tiên':'Đây là món cuối cùng')
   if(x||y)rebound(x,y)
   return
  }
  busy=true
  pauseGuide()
  notice?.remove()
  const start='translate('+x+'px,'+y+'px)'
  meal.getAnimations().forEach(a=>a.cancel())
  meal.style.transform=start
  try{
   if(dishes[to].image===bowl)await loadBowl()
   feedback.rush(dir<0)
   const offset=Math.min(innerWidth*.75,meal.offsetWidth)
   if(!reduce.matches)await meal.animate([{transform:start},{transform:'translateX('+(-dir*offset)+'px) rotate('+(-dir*12)+'deg)',opacity:0}],{duration:225,easing:'ease-in'}).finished
   if(x!==0)learned=true
   display(to)
   meal.style.transform=''
   feedback.table('pick')
   if(!reduce.matches)await meal.animate([{transform:'translateX('+(dir*offset)+'px) rotate('+(dir*12)+'deg)',opacity:0},{transform:'translateX('+(-dir*9)+'px)',offset:.76,opacity:1},{transform:'none'}],{duration:355,easing:'ease-out'}).finished
   feedback.land(0)
  }catch(err){announce('Chưa tải được món');console.error(err)}
  finally{meal.style.transform='';busy=false;guideLater()}
 }
 function plateThreshold(){return Math.max(44,Math.min(meal.offsetWidth*.24,innerWidth*.24,145))}
 const hand=$('#swipeHand'),kitchen=$('#kitchen')
 hand.append(document.querySelector('#ribGuide .tip svg').cloneNode(true))
 let learned=false,guideTimer
 function pauseGuide(){
  clearTimeout(guideTimer)
  hand.hidden=true
 }
 function guideLater(){
  pauseGuide()
  if(!learned&&dishes.length>1)guideTimer=setTimeout(()=>{
   if(!hold&&!busy&&!scene.hidden&&!kitchen.open&&!dialog.open){
    hand.classList.toggle('reverse',index===dishes.length-1)
    hand.hidden=false
   }
  },750)
 }
 dialog.addEventListener('close',guideLater)
 const chef=more.querySelector('svg')
 let sways=[]
 function cooking(){
  if(kitchen.open||busy||hold||scene.hidden||dialog.open)return
  pauseGuide()
  notice?.remove()
  kitchen.querySelector('.chefSlot').append(chef)
  kitchen.showModal()
  alignGlove()
  feedback.table('pick')
  if(!reduce.matches){
   kitchen.animate([{scale:'.90',opacity:0},{scale:'1.035',offset:.65},{scale:'1',opacity:1}],{duration:340})
   sways=chefWave({iterations:Infinity,endDelay:0,duration:1500})
  }
 }
 kitchen.querySelector('button').onclick=()=>kitchen.close()
 kitchen.addEventListener('click',e=>{if(e.target===kitchen)kitchen.close()})
 kitchen.onclose=()=>{
  sways.forEach(a=>a.cancel())
  sways=[]
  more.prepend(chef)
  alignGlove()
  guideLater()
 }
 prev.onclick=()=>change(-1)
 next.onclick=()=>change(1)
 async function carry(){
  const box=dish.getBoundingClientRect(),screen=stage.getBoundingClientRect()
  const delta=screen.height/2-(box.top-screen.top+box.height/2)
  Object.assign(carrier.style,{left:box.left-screen.left+'px',top:box.top-screen.top+'px',width:box.width+'px',height:box.height+'px'})
  load.append(art)
  carrier.hidden=false
  stage.classList.add('carrying')
  const arm=$('#serverArm'),thumb=$('#thumb')
  const joint=(id,values)=>motion($(id),values.map(a=>({transform:'rotate('+a+'deg)'})),990)
  feedback.table('reach')
  const reach=motion(arm,[
   {transform:'translate(-110vw,18%) rotate(-13deg)'},
   {transform:'translate(-23%,13%) rotate(3deg)',offset:.62},
   {transform:'translate(1%,1%)',offset:.91},
   {transform:'none'}
  ],990)
  joint('#elbow',[-12,4,-2,0])
  joint('#forearm',[22,-7,3,0])
  joint('#palm',[-26,8,-3,0])
  motion(thumb,[{opacity:0,transform:'translate(-12%,10%) rotate(-18deg)'},{opacity:1,transform:'translate(-4%,4%) rotate(-8deg)'},{opacity:1,transform:'none'}],320,{delay:670})
  await reach.finished
  feedback.table('lift')
  const center='translateY('+delta+'px) scale(.87)'
  const lift=motion(carrier,[{transform:'none'},{transform:'translateY('+(delta-8)+'px) scale(.89) rotate(-3deg)',offset:.8},{transform:center}],630)
  await lift.finished
  feedback.table('sweep')
  motion(carrier,[{transform:center},{transform:'translateY('+delta+'px) scale(3.35) rotate(4deg)'}],800,{easing:'cubic-bezier(.48,.04,.78,.6)'})
  await new Promise(resolve=>setTimeout(resolve,380))
 }
 function cleanup(){
  carrier.hidden=true
  carrier.getAnimations({subtree:true}).forEach(a=>a.cancel())
  stage.classList.remove('carrying')
 }
 async function open(){
  if(busy||!scene.hidden)return
  busy=true
  stop();hideSign();releaseFood();lock(true)
  try{
   await prepare()
   if(!reduce.matches)await carry()
   await fade(true)
   cleanup()
   display(0);loadBowl().catch(()=>{})
   scene.hidden=false
   stage.classList.add('menuOpen')
   background.forEach(el=>el.inert=true)
   feedback.table('menu')
   if(!reduce.matches)meal.animate([{transform:'translateY(-16%) scale(1.13)'},{transform:'translateY(1.5%) scale(.98)',offset:.65},{transform:'none'}],620)
   await fade(false)
  }catch(err){
   cleanup();curtain.hidden=true
   console.error(err)
  }finally{
   busy=false;lock(false)
   guideLater()
   if(!scene.hidden)serve.focus({preventScroll:true})
  }
 }
 async function enter(){
  if(busy||hold||scene.hidden||kitchen.open)return
  notice?.remove()
  if(dishes[index].image===bowl)return cooking()
  busy=true;lock(true)
  pauseGuide()
  feedback.table('serve')
  if(!reduce.matches)meal.animate([{transform:'none'},{transform:'scale(1.55) rotate(-4deg)'}],410)
  await fade(true)
  scene.hidden=true
  stage.classList.remove('menuOpen')
  background.forEach(el=>el.inert=false)
  root.classList.remove('lockTable')
  current=reduce.matches?1:0
  writtenY=0;scrollTo(0,0);paint(current)
  await fade(false)
  busy=false;lock(false)
  if(!reduce.matches){
   playing=true;last=performance.now();controls(current);update()
   go.focus({preventScroll:true})
  }else more.focus({preventScroll:true})
 }
 meal.onpointerdown=e=>{
  if(busy||hold||!e.isPrimary||e.button!==0)return
  pauseGuide()
  const transform=getComputedStyle(meal).transform
  const mat=transform==='none'?new DOMMatrix():new DOMMatrix(transform)
  meal.getAnimations().forEach(a=>a.cancel())
  hold={id:e.pointerId,sx:e.clientX,sy:e.clientY,ox:mat.m41,oy:mat.m42,x:mat.m41,y:mat.m42,moved:false}
  meal.setPointerCapture(e.pointerId)
  meal.style.transform='translate('+hold.x+'px,'+hold.y+'px)'
 }
 function move(e){
  if(!hold||hold.id!==e.pointerId)return
  const dx=e.clientX-hold.sx,dy=e.clientY-hold.sy
  if(!hold.moved&&Math.hypot(dx,dy)<7)return
  if(!hold.moved){hold.moved=true;feedback.table('reach');meal.classList.add('moving')}
  const bound=(d,size)=>Math.max(-size*.45,Math.min(size*.45,d))
  hold.x=bound(dx+hold.ox,innerWidth);hold.y=bound(dy+hold.oy,innerHeight)
  feedback.drag(hold.y)
  meal.style.transform='translate3d('+hold.x+'px,'+hold.y+'px,0) scale(1.045)'
 }
 function drop(e){
  if(!hold||e&&hold.id!==e.pointerId)return
  if(e?.type==='pointerup')move(e)
  const {x,y,moved}=hold
  hold=null
  meal.classList.remove('moving');meal.style.transform=''
  guideLater()
  if(!moved){
   if(e?.type==='pointerup'&&dishes[index].image===bowl)cooking()
   return
  }
  if(e?.type==='pointerup'&&Math.abs(x)>=plateThreshold()&&Math.abs(x)>Math.abs(y)*1.1){change(x<0?1:-1,x,y);return}
  rebound(x,y)
 }
 function rebound(x,y){
  feedback.rush(false)
  if(reduce.matches){feedback.land(0,true);return}
  const spring=meal.animate([1,-.065,.027,-.008,0].map((n,i)=>({
   transform:'translate3d('+x*n+'px,'+y*n+'px,0) scale('+(i===0?1.045:1)+')',
   offset:[0,.52,.74,.9,1][i],easing:i?'ease-in-out':'cubic-bezier(.19,.63,.44,1)'
  })),600)
  setTimeout(()=>{if(spring.playState==='running'&&!busy&&!scene.hidden)feedback.land(0,true)},270)
 }
 meal.onpointermove=move
 meal.onpointerup=meal.onpointercancel=meal.onlostpointercapture=drop

 $('#serve').onclick=enter
 addEventListener('blur',()=>drop())
 addEventListener('keydown',e=>{
  if(dialog.open||kitchen.open||scene.hidden||busy)return
  if(e.key==='Escape'){
   if(hold)drop()
   else notice?.remove()
  }
  if(e.key==='ArrowLeft'||e.key==='ArrowRight'){
   e.preventDefault()
   change(e.key==='ArrowLeft'?-1:1)
  }
 })
 return {prepare,open,locked:()=>busy||!scene.hidden}
})()
update()
