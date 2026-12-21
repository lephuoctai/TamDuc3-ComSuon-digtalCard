// Run from v4: node tools/check-catalog.cjs (Playwright and Chrome).
const assert=require('node:assert/strict')
const fs=require('node:fs'),path=require('node:path')
const {chromium}=require(process.env.PLAYWRIGHT_ROOT||process.env.USERPROFILE+'/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright')
const href=require('node:url').pathToFileURL(path.resolve('menu.html')).href
const expected={
 daily:[
 'Hủ tiếu Nam Vang|Nui|Bánh canh|Bún mọc|Đậu hũ chiên sả|Bánh ướt|Canh rau nấm',
 'Bún Thái|Hủ tiếu Thái|Phở chay|Đậu hũ sốt cà|Canh rong biển',
 'Hủ tiếu Nam Vang|Mì tiềm|Bún mọc|Bún gạo lứt|Đậu hũ chiên sả|Bánh ướt|Canh rau nấm',
 'Bún riêu|Canh bún|Bún thịt nướng chả giò|Đậu hũ sốt cà|Canh rong biển',
 'Bún mắm|Bò kho bánh mì|Hủ tiếu dai|Hủ tiếu mềm|Đậu hũ chiên sả|Bánh ướt|Canh rau nấm',
 'Bún Huế|Mì Quảng|Đậu hũ sốt cà|Canh rong biển|Gỏi sen chay miền Tây',
 'Mì hoành thánh|Bún măng|Miến măng|Bún mọc|Hủ tiếu|Đậu hũ chiên sả|Bánh ướt|Canh rau nấm|Gỏi sen chay miền Tây'],
 pot:['nấm|Thái|tiêu xanh|cải chua','Thái|Tâm Đức|nấm','sâm tươi|măng chua|nấm|Thái|tiềm ớt hiểm','chao|nấm|Thái|lá giang','mắm|mùi (dê)|Thái','nấm|Thái|lá giang|cù lao miền Tây','nấm|cải chua|Thái|tiêu xanh|tiềm ớt hiểm']
}
;(async()=>{
 const b=await chromium.launch({channel:'chrome',headless:true})
 const errors=[]
 try{
 for(const [width,height] of [[390,844],[320,568],[844,390],[1366,768]]){
  const p=await b.newPage({viewport:{width,height},offline:true,hasTouch:true,isMobile:true,reducedMotion:'reduce'})
  p.setDefaultTimeout(2500)
  p.on('pageerror',e=>errors.push(e.message))
  await p.goto(href)
  assert.equal(await p.locator('.tray').count(),5)
  assert.equal(await p.locator('.day').count(),14)
  assert.equal(await p.evaluate(()=>new Set([...document.querySelectorAll('.food span')].map(el=>el.textContent)).size),65)
  for(const key of ['daily','pot'])for(let i=0;i<7;i++){
   const names=await p.locator('.'+key+' .day[data-day="'+(i+2)+'"] .food span').allTextContents()
   assert.deepEqual(names.sort(),expected[key][i].split('|').map(n=>key==='pot'?'Lẩu '+n:n).sort())
  }
  assert(await p.evaluate(()=>[...document.querySelectorAll('.food img')].every(i=>i.naturalWidth>0)))
  await p.tap('#search')
  await p.fill('#finder input','lau sam')
  await p.tap('#matches button')
  assert(await p.isHidden('#focusCard'))
  assert.match(await p.textContent('.found span'),/sâm tươi/)
  await p.tap('.found')
  assert.match(await p.textContent('.chosen span'),/sâm tươi/)
  assert.match(await p.textContent('.chosen b'),/230.*280/)
  assert(await p.isVisible('#detail'))
  await p.tap('#exitItem')
  assert(await p.isHidden('#focusCard'))
  assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
  console.log(width,height,'OK')
  await p.close()
 }
 assert.deepEqual(errors,[])
 }finally{await b.close()}
})()
