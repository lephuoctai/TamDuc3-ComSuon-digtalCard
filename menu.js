table=(()=>{
 const stage=$('section'),root=document.documentElement
 const carrier=$('#carrier'),load=$('#loadPlate'),curtain=$('#curtain')
 const art=document.createElement('canvas')
 art.className='mealArt'
 art.width=1152;art.height=768
 let cache,busy=false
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
  const sweep=motion(carrier,[{transform:center},{transform:'translateY('+delta+'px) scale(3.35) rotate(4deg)'}],800,{easing:'cubic-bezier(.48,.04,.78,.6)'})
  await sweep.finished
 }
 function cleanup(){
  carrier.hidden=true
  carrier.getAnimations({subtree:true}).forEach(a=>a.cancel())
  stage.classList.remove('carrying')
 }

 function restore(){
  cleanup()
  curtain.getAnimations().forEach(a=>a.cancel())
  curtain.hidden=true
  stage.classList.remove('departing')
  stage.inert=false
  root.classList.remove('lockTable')
  busy=false
  last=performance.now()
  update()
 }
 more.onclick=async()=>{
  if(busy||more.disabled||dialog.open)return
  busy=true
  stop();hideSign();releaseFood()
  stage.inert=true
  root.classList.add('lockTable')
  stage.classList.add('departing')
  try{
   feedback.tap(4)
   if(!reduce.matches){
    const ready=prepare().then(()=>true,()=>false)
    await Promise.all(chefWave().map(a=>a.finished))
    // A failed image decode must not block navigation.
    if(await ready)await carry()
    await fade(true)
   }
   try{sessionStorage.setItem('td3-fx',$('#fx').checked?'1':'0')}catch{}
   location.assign('menu.html')
  }catch(error){
   restore()
   console.error(error)
  }
 }
 // A back/forward cache snapshot may contain the final transition frame.
 addEventListener('pageshow',e=>{if(e.persisted&&busy)restore()})
 return {locked:()=>busy}
})()
update()
