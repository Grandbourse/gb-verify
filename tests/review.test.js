const {test}=require('node:test')
const assert=require('node:assert/strict')
const GB=require('../assets/review.js')
const check=(fields={},kind='SS')=>GB.review({...GB.example(kind),...fields})
const empty={id:'GB-001',registered:true}
for(const [name,expected] of Object.entries({A3:'A3 / —',A5:'A5 / —',S:'S / 8',SS:'SS / 9'}))
  test(name,()=>assert.equal(check({},name).preview,expected))
test('levels can skip, minting alone is not traceability',()=>{
  for(const [field,expected] of Object.entries({mint:'A1',photos:'A2',transfer:'A3',history:'A4',attest:'A5'}))
    assert.equal(GB.review({...empty,[field]:true}).tier,expected)
  assert.equal(check({photos:false,transfer:false,history:false,attest:false}).tier,'SS')
  assert.equal(check({transfer:true}).tier,'SS')
})
test('record or digital ID missing',()=>{
  for(const val of [{registered:false},{id:' '},{}]) assert.equal(GB.review({...val}).preview,'On hold')
})
test('S requires issuer check, linkage and check notes',()=>{
  for(const k of ['source','link','issuer','method','date','scope','gaps'])
    assert.equal(check({[k]:null,attest:true}).tier,'A5',k)
  assert.equal(check({date:'2026-02-30'}).tier,'A4')
})
test('SS requires every link, condition is independent',()=>{
  for(const [k] of GB.checks)assert.equal(check({[k]:false}).preview,'S / 9',k)
  assert.equal(check({multi:true}).preview,'S / 9')
  assert.equal(check({exam:false}).preview,'SS / —')
})
test('conflicts, ID reuse and custody changes put the preview on hold',()=>{
  for(const k of ['conflict','duplicate','changed'])assert.equal(check({[k]:true}).preview,'On hold')
})
test('single-cask balance',()=>{
  assert.equal(check().yieldCheck.output,106.26)
  assert.equal(check({count:360}).yieldCheck.output,115.92)
  assert.equal(check({count:360}).preview,'On hold')
  for(const change of [{count:1.5},{ml:0},{measured:102},{abv:null}])assert.equal(check(change).yieldCheck.invalid,true)
  assert.equal(check({multi:true}).yieldCheck,null)
})
test('all 96 possible item combinations and invalid marks',()=>{
  for(let a=1;a<=4;a++)for(let b=0;b<=3;b++)for(let c=0;c<=2;c++)for(let d=0;d<=1;d++){
    let first=[a,b,c,d]
    assert.equal(check({first,second:[...first]}).condition.score,a+b+c+d)
  }
  for(const first of [[0,3,1,1],[4,4,1,1],[4,2,3,1],[4,2,2,2],[4,3,1.5,1],[4,3,null,1],[]])
    assert.equal(check({first,second:first}).condition.score,'—')
})
test('same total with different marks needs adjudication',()=>{
  const second=[4,2,2,1],third=[4,2,1,1]
  assert.equal(check({second}).condition.score,'—')
  assert.equal(check({second,third}).condition.score,'—')
  assert.equal(check({second,third,resolved:true}).condition.score,8)
})
test('no scoring on photos alone or incomplete review',()=>{
  for (const field of ['exam','reference','blind'])assert.equal(check({[field]:false,views:Array(6).fill('Clear')}).condition.score,'—')
  assert.equal(check({house:true}).condition.score,'—')
  assert.equal(check({house:true,independent:true}).condition.score,9)
  assert.equal(check().photoNotes.length,2)
})
