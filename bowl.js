// Shared ingredient layout from mi-cay.html, scaled to the requested canvas.
const drawBowl=(()=>{
const crops={
 bowl:[10,100,880,800],enoki:[901,17,614,210],corn:[891,254,267,254],
 cabbage:[1198,255,290,237],onion:[870,522,286,228],cake:[1158,500,367,256],
 carrot:[886,755,249,249],shiitake:[1209,760,251,242]
};
// Coordinates refer to the original sheet, with the pot centered at (450,500).
const layers=[
 ['bowl',450,500,880,0],
 ['enoki',252,393,309,-24],
 ['enoki',255,403,334,-16],
 ['enoki',260,411,317,-8],
 ['cabbage',531,650,207,-8],
 ['shiitake',391,436,119,14],
 ['cake',589,439,269,17],
 ['carrot',268,456,160,12],
 ['corn',389,643,222,13],
 ['onion',477,525,198,9]
];
function drawBowl(sheet,canvas,t=Infinity){
 const ctx=canvas.getContext("2d"),scale=canvas.width/900;
 ctx.setTransform(scale,0,0,scale,0,-85*scale);
 ctx.clearRect(0,85,900,830);
 ctx.imageSmoothingQuality='high';
 layers.forEach(([key,x,y,w,angle],i)=>{
  const progress=i===0?1:Math.min(1,Math.max(0,(t-i*90)/430));
  if(!progress)return;
  const lift=(1-progress)**3;
  const [sx,sy,sw,sh]=crops[key],s=w/sw;
  ctx.save();
  ctx.globalAlpha=Math.min(1,progress*4);
  ctx.translate(x,y-130*lift);
  ctx.rotate((angle+lift*12)*Math.PI/180);
  ctx.scale(s,s);
  ctx.translate(key==='enoki'?-20:-sw/2,key==='enoki'?-171:-sh/2);
  // The handle and scallions share two x coordinates at different heights.
  if(key==='bowl'||key==='onion'){
   const path=new Path2D(key==='bowl'?'M0 0H880V503H860V800H0Z':'M22 0H286V228H0V80H22Z');
   ctx.clip(path);
  }
  if(i){ctx.shadowColor='#4a140960';ctx.shadowOffsetY=7;ctx.shadowBlur=8}
  ctx.drawImage(sheet,sx,sy,sw,sh,0,0,sw,sh);
  ctx.restore();
 });
}
return drawBowl
})()
