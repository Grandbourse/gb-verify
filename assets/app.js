'use strict'
const $=s=>document.querySelector(s)
const esc=s=>String(s??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const aLevels=[
  ['A1','registered','Basic registration','The applicable bottle details are recorded and a unique digital ID is assigned.'],
  ['A2','photos','Visual documentation','Images and identifying marks are linked to that ID.'],
  ['A3','transfer','On-chain traceability','A transfer, holder change or custody record can be independently checked against the ID. Minting alone does not count.'],
  ['A4','history','Documented history','A receipt, auction result, transfer record or bottling document matches the available bottle details.'],
  ['A5','attest','Third-party attestation','A recognised merchant, auctioneer or warehouse independently confirms identity, possession or custody against the ID.']
]
const summary=[
  ...aLevels.map(([code,,,description])=>[code,description]),
  ['S','At least one source record is independently verified and linked to this bottle. Issuer, method, date, scope and gaps are recorded.'],
  ['SS','The complete trail from the original cask through custody, title and bottling is independently reviewed and bound to one physical bottle. Multi-cask SS is outside this pilot.']
]
$('#scale').innerHTML=summary.map(([k,v])=>'<div><b>'+k+'</b><span>'+v+'</span></div>').join('')
$('#guide').onclick=()=>$('#dialog').showModal()

let sample='SS',page='proof',historyLog=[],imageURL=''
const samples=Object.fromEntries(['SS','S','A3','A5'].map(k=>[k,GB.example(k)]))
let data=samples[sample]
const check=(key,title,detail='',tag='')=>`<label class="item"><input type="checkbox" data-field="${key}" ${data[key]?'checked':''}>${tag?'<span class="key">'+tag+'</span>':''}<span><b>${title}</b>${detail?'<small>'+detail+'</small>':''}</span></label>`
const field=(key,label,type='text',limits='')=>`<label class="field">${label}<input type="${type}" data-field="${key}" value="${esc(data[key])}" ${limits}></label>`
const section=(title,html,open=false)=>`<details ${open?'open':''}><summary>${title}</summary>${html}</details>`
const list=items=>'<ul>'+items.map(v=>'<li>'+esc(v)+'</li>').join('')+'</ul>'
const row=(k,v)=>'<div class="pair"><span>'+k+'</span><b>'+esc(v)+'</b></div>'
function provenance(){
  return `<h2>Trace the source</h2><p class="lead">Select only evidence a reviewer has confirmed. ${sample==='SS'?'Untick the original cask to see where the trail ends.':'Open each section to check what supports this record.'}</p>`+
    section('Source trail · SS',check('received','Physical intake','The individual bottle has been received and logged for inspection.')+
      check('original','Original cask','Distillery, vintage, cask number and applicable type match warehouse and bottling records.')+
      check('custody','Custody and ownership','Bonded storage, transfers and title are verified through bottling.')+
      check('bottling','Bottling and yield','The certificate, date, batch, bottle count, ABV and size match the source.')+
      check('binding','Physical bottle binding','A unique bottle serial links this physical bottle to reliable records and its digital ID.')+
      check('reviewed','Independent review','Key records were independently reviewed. No material break remains in the chain.')+
      check('multi','Multi-cask release','Separate component checks are required. This pilot cannot support SS for a blend.'),sample==='SS')+
    section('Source evidence · S',check('source','Independent source check','Issuer or authorised record holder confirmed a bottling certificate, batch or release record.')+
      check('link','Linked to this bottle','Applicable bottler, batch, age, ABV, size and identifiers match the bottle or reliable third-party records.')+
      '<div class="grid">'+field('issuer','Issuer')+field('method','Verification method')+field('date','Date verified','date','max="'+new Date().toISOString().slice(0,10)+'"')+field('scope','Verified scope')+'</div>'+field('gaps','Unverified links · specify none if complete'),sample==='S')+
    section('Registration and history · A1–A5',field('id','Digital ID','text','maxlength="48"')+
      '<p class="hint">The highest supported level applies. A transfer is optional. Third-party custody alone cannot establish the source.</p>'+
      aLevels.map(([tag,k,title,v])=>check(k,title,v,tag)).join(''),sample.startsWith('A'))+
    section('Alcohol balance',check('useYield','Compare one complete single-cask run','No additional spirit. Water may reduce strength without adding alcohol.')+
      '<div id="quantities"><div class="grid numeric">'+[['litres','Measured bulk litres'],['measured','Measured ABV (%)'],['ml','Bottle size (mL)'],['abv','Bottled ABV (%)'],['count','Bottle count']].map(([k,n])=>field(k,n,'number','min="0.001" step="'+(k==='count'?'1':'any')+'"')).join('')+'</div></div><div class="balance" id="balance"></div><p class="hint">Try 360 bottles instead of 330. An excess calls for reconciliation. A plausible yield alone proves no source claim.</p>')+
    section('Exceptions and changes',check('conflict','Unresolved material source or identity conflict')+check('duplicate','The same digital ID appears on multiple bottles')+check('changed','Custody has changed after release and requires review'))+
    '<button class="outline" data-next="vision">Review physical condition →</button>'
}
function select(key,i,min,max,description){
  let opts='<option value="">—</option>'
  for(let n=min;n<=max;n++)opts+='<option '+(data[key][i]===n?'selected':'')+'>'+n+'</option>'
  return '<select aria-label="'+description+'" data-field="'+key+'" data-index="'+i+'">'+opts+'</select>'
}
function vision(){
  return '<h2>Examine the bottle</h2><p class="lead">Photos help plan the inspection. Only recorded physical assessments contribute to the score.</p>'+
    section('Photo pre-check','<div class="vision"><figure><img id="photo" src="'+(imageURL||'assets/inspection.webp')+'" alt="Bottle reference"><figcaption class="caption" id="caption">'+(imageURL?'Local reference only':'House photograph · illustration')+'</figcaption></figure><div>'+
      GB.views.map((v,i)=>'<label class="row">'+v+'<select data-field="views" data-index="'+i+'">'+['Clear','Concern','Missing','Obscured'].map(o=>'<option '+(o===data.views[i]?'selected':'')+'>'+o+'</option>').join('')+'</select></label>').join('')+
      '</div></div><p class="hint">These sample observations are fictional. Select your own photo for manual comparison. It stays in this tab and is excluded from exports.</p><input type="file" aria-label="Choose a reference image" id="upload" accept="image/jpeg,image/webp,image/png"><div class="callout" id="requests"></div>',true)+
    section('Physical assessment',check('exam','Physical examination completed')+
      '<div id="physical">'+check('reference','Fill compared with the same batch')+
      check('house','GrandBourse has an interest in this bottle')+
      '<div id="external">'+check('independent','External appraiser involved and interested parties recused')+'</div>'+
      check('blind','Two reviewers submitted independent blind reports')+
      '<p class="hint">Transcribe the completed reports below. Different marks on any criterion require a third decision, even if the totals match.</p>'+
      '<table><thead><tr><th>Criterion</th><th>First</th><th>Second</th><th class="third">Final</th></tr></thead><tbody>'+
      GB.criteria.map(([name,min,max],i)=>'<tr><td>'+name+'<br><small>'+min+'–'+max+'</small></td>'+['first','second','third'].map(k=>'<td class="'+k+'">'+select(k,i,min,max,k+' assessment, '+name)+'</td>').join('')+'</tr>').join('')+
      '</tbody></table><div class="third">'+check('resolved','Third reviewer issued the final marks')+'</div></div><div class="callout" id="scoring"></div>',true)+
      '<button class="outline" data-next="proof">← Back to provenance</button>'
}
function log(){
  return '<h2>Review log</h2><p class="lead">Previous results are saved when a rating changes. Save a version manually to preserve other edits. Export the log before closing or reloading this tab. Edits to the four samples stay separate.</p>'+
    '<label class="field">Note on evidence or review<textarea data-field="notes" rows="3" maxlength="1200" placeholder="Record references, reviewer IDs or reasons for a change">'+esc(data.notes)+'</textarea></label>'+
    '<button class="outline" id="add">Save current version</button>'+
    (historyLog.length?[...historyLog].reverse().map(v=>'<div class="entry"><div class="mini">Version '+v.version+' · '+esc(v.fields.id)+' · '+v.savedAt.slice(0,19).replace('T',' ')+' UTC</div><h3>'+esc(v.result.preview)+'</h3><p>'+esc(v.fields.notes||v.result.condition.reason)+'</p>'+section('Evidence snapshot','<pre>'+esc(JSON.stringify(v.fields,null,2))+'</pre>')+'</div>').join(''):'<p class="hint">No versions saved in this tab.</p>')
}
function update(){
  const r=GB.review(data), c=r.condition
  $('#digital').textContent=data.id.trim()||'ID missing'
  $('#outcome').innerHTML=(r.holds.length?'<div class="grade hold">On hold</div>':'<div class="grade">'+r.tier+' <span>/</span> '+c.score+'</div>')+
    row('Provenance',GB.names[r.tier]||'Review required')+
    row('Condition',c.score==='—'?(data.exam?'Review pending':'Not assessed'):c.score+' / 10')+
    '<p class="note">'+(c.marks?c.marks.join(' + ')+' · ':'')+esc(c.reason)+'</p>'+
    '<span class="mini">'+(r.holds.length?'Resolve before use':r.next.length?'Next evidence':'Source trail complete')+'</span><div class="note">'+
    (r.next.length?list(r.next):'The reviewed records link the original cask to this bottle. No further source gap is flagged in this sample.')+'</div>'
  $('#miniResult').textContent=r.preview
  if(page==='proof'){
    const y=r.yieldCheck
    $('#quantities').hidden=!y
    $('#balance').innerHTML=!y?(data.multi?'Multi-cask releases need separate calculations.':'Comparison off. No quantity check applied.'):y.invalid?'Supply positive quantities, whole bottles and ABV up to 100%.':
      row('Measured pure alcohol',y.input.toFixed(2)+' L')+row('Bottled pure alcohol',y.output.toFixed(2)+' L')+
      '<p>'+(y.excess?'Excess of '+(y.output-y.input).toFixed(3)+' L. Check the measurement and batch.':'No excess detected.')+'</p>'
  }
  if(page==='vision'){
    $('#physical').hidden=!data.exam
    $('#external').hidden=!data.house
    const disputed=GB.criteria.every((_,i)=>data.first[i]!=null&&data.second[i]!=null)&&data.first.some((n,i)=>n!==data.second[i])
    document.querySelectorAll('.third').forEach(el=>el.hidden=!disputed)
    $('#scoring').textContent=(c.marks?c.marks.join(' + ')+' = '+c.score+'/10. ':'— ')+c.reason
    $('#requests').innerHTML=r.photoNotes.length?list(r.photoNotes):'All views recorded as clear. Physical inspection remains separate.'
  }
}
function draw(){
  document.querySelectorAll('[data-case]').forEach(el=>el.setAttribute('aria-pressed',el.dataset.case===sample))
  document.querySelectorAll('[data-page]').forEach(el=>el.setAttribute('aria-pressed',el.dataset.page===page))
  $('#panel').innerHTML=({proof:provenance,vision,log})[page]()
  $('#note').textContent=''
  update()
}
function clearImage(){
  if(imageURL) URL.revokeObjectURL(imageURL)
  imageURL=''
}
$('#panel').addEventListener('input',e=>{
  const el=e.target,{field,index}=el.dataset
  if(!field)return
  const prior=snapshot()
  if(index!==undefined){
    data[field][+index]=field==='views'?el.value:el.value===''?null:Number(el.value)
    if(field==='first'||field==='second'){
      data.resolved=false;data.third=[]
      document.querySelectorAll('select[data-field="third"]').forEach(s=>s.value='')
      $('[data-field="resolved"]').checked=false
    }
  }else data[field]=el.type==='checkbox'?el.checked:el.type==='number'?(el.value===''?null:Number(el.value)):el.value
  if(field==='id' && data.id!==GB.example(sample).id){
    data.conflict=true
    $('[data-field="conflict"]').checked=true
  }
  $('#note').textContent=''
  if(prior.result.preview!==GB.review(data).preview){
    historyLog.push(prior)
    $('#note').textContent='Previous result saved in the review log.'
  }
  update()
})
$('#panel').addEventListener('change',e=>{
  if(e.target.id!=='upload')return
  const file=e.target.files[0]
  if(!file)return
  if(!['image/jpeg','image/png','image/webp'].includes(file.type)){
    $('#caption').textContent='Select a JPEG, PNG or WebP image.';return
  }
  clearImage()
  imageURL=URL.createObjectURL(file)
  $('#photo').src=imageURL
  $('#caption').textContent='Local reference only'
  historyLog.push(snapshot())
  data.views=GB.views.map(()=>'Missing')
  document.querySelectorAll('[data-field="views"]').forEach(s=>s.value='Missing')
  update()
})
function snapshot(){
  return {version:historyLog.length+1,savedAt:new Date().toISOString(),sample,fields:structuredClone(data),result:structuredClone(GB.review(data))}
}
function save(){
  historyLog.push(snapshot())
  if(page==='log')draw()
  $('#note').textContent='Version '+historyLog.length+' saved in this tab.'
}
document.addEventListener('click',e=>{
  const b=e.target.closest('button')
  if(!b)return
  if(b.dataset.case||b.id==='reset'){
    clearImage()
    sample=b.dataset.case||sample
    if(b.id==='reset'){historyLog.push(snapshot());samples[sample]=GB.example(sample)}
    data=samples[sample]
    draw()
  }else if(b.dataset.page||b.dataset.next){
    page=b.dataset.page||b.dataset.next
    draw()
    if(b.dataset.next)$('#tabs').scrollIntoView({block:'start'})
  }else if(b.id==='save'||b.id==='add')save()
  else if(b.id==='export'){
    const file={format:'GB Verify · pilot 2',status:'Simulation only',draft:{...snapshot(),version:null},versions:historyLog}
    const a=document.createElement('a')
    a.href=URL.createObjectURL(new Blob([JSON.stringify(file,null,2)],{type:'application/json'}))
    a.download='gb-review.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),2000)
    $('#note').textContent='Export includes the draft and all saved versions.'
  }
})
draw()
