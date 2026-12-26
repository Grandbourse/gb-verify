const {test}=require('node:test')
const assert=require('node:assert/strict')
const {extract,evaluate}=require('../assets/evidence')
const {scan}=require('../assets/vision')
const image={line:.25,box:[0,0,1,1],marks:[4,3,1,1],score:9}
const front=extract('GLENMERE 18 YEARS OLD\nCASK 0417\nBOTTLE 027\n46% VOL 700 ML',true)
const source=extract('Bottling certificate\nCask No. 0417\nBottle 027\n46% 70 cl')
const get=(docs=[],view=image,photos=[front])=>evaluate(photos,docs,view)
test('photo letter and condition number are independent',()=>{
 assert.equal(get().grade,'A')
 assert.equal(get([source]).grade,'S')
 assert.equal(get().score,get([source]).score)
 assert.equal(get([],{line:.25,box:[0,0,1,1],score:null}).score,null)
 assert.equal(get([source],{score:null}).grade,'—')
})
test('source requires a primary ID and corroboration within a record',()=>{
 for(const body of ['46% 70cl','Cask 0417','Bottle 027','Batch GM18','Cask 0417 46%'])
  assert.equal(get([extract('Bottling certificate\n'+body)]).grade,'A',body)
 assert.equal(get([extract('Receipt Cask 0417 Bottle 027')]).grade,'A')
 assert.equal(get([source,{type:'other',fields:{},unreadable:true}]).grade,'A')
 assert.equal(get([source,{...source,partial:true}]).grade,'A')
 assert.equal(get([extract('Batch confirmation\nBatch GM18 Cask 0417 46% 700ml')]).grade,'S')
})
test('normalise units, preserve zeros and reject a material discrepancy',()=>{
 assert.deepEqual(source.fields.ml,['700'])
 assert.deepEqual(front.fields.bottle,['027'])
 for(const v of ['Cask 417','Bottle 028','40%','750ml'])
  assert.equal(get([source,extract('Bottling certificate\n'+v)]).hold,true)
 assert.equal(get([source],image,[front,extract('Cask 655',true)]).hold,true)
 assert.equal(get([source,extract('Warehouse confirmation Cask 0417 55%')]).hold,false)
})
test('reconcile alcohol at the appropriate strengths even after dilution',()=>{
 const gauge=extract('Regauge report\nCask 0417\nBulk litres 200\n55%')
 const run=n=>extract('Bottling certificate Cask 0417\n46% 700ml\nBottle count '+n)
 assert.equal(get([gauge,run(360)]).hold,true)
 assert.equal(get([gauge,run(330)]).grade,'S')
 assert.equal(get([gauge,run(330)]).balance.input,110)
})
test('blank, dark or tiny photos produce no score',()=>{
 for(const val of [0,128,255]) assert.equal(scan({data:new Uint8ClampedArray(250*400*4).fill(val),width:250,height:400}).score,null)
 assert.equal(scan({data:[],width:90,height:200}).score,null)
})
test('image-level response varies with observed fill position',()=>{
 const synthetic=y0=>{
  const width=320,height=500,data=new Uint8ClampedArray(width*height*4).fill(255)
  for(let y=20;y<475;y++)for(let x=0;x<width;x++){
   const dx=Math.abs(x-160)
   if(dx>(y<154?20:67))continue
   let rgb=y<76?[88,21,24]:y<y0?[210,209,205]:[185,91,24]
   if(y>222&&y<357&&dx<59)rgb=y%10<5&&dx<43&&dx%6<3?[16,30,15]:[245,222,184]
   data.set(rgb,(y*width+x)*4)
  }
  return scan({width,height,data})
 }
 assert.equal(synthetic(119).marks[1],3)
 assert.equal(synthetic(171).marks[1],1)
 assert.equal(synthetic(119).score-synthetic(171).score,2)
})
