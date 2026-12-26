'use strict'
const $=s=>document.querySelector(s)
const escapeHTML=s=>String(s??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
let zh=false,step=0,photos=[],files=[],busy=false,recordID='',created='',title='',note='',timer
const t=(en,cn)=>zh?cn:en
const newID=()=> 'GB-'+Array.from(crypto.getRandomValues(new Uint8Array(6)),n=>n.toString(16).padStart(2,'0')).join('').toUpperCase()
const key='gb.verify.records.3'
const icons={
  photo:'<rect x="3" y="4" width="18" height="16" rx="3"/><circle cx="9" cy="10" r="2"/><path d="m4 18 5-4 3 2 4-5 5 6"/>',
  upload:'<path d="M12 16V3m-5 5 5-5 5 5M4 14v4a3 3 0 0 0 3 3h10a3 3 0 0 0 3-3v-4"/>',
  arrow:'<path d="M4 12h16m-6-6 6 6-6 6"/>',
  lock:'<rect x="5" y="10" width="14" height="11" rx="3"/><path d="M8 10V7a4 4 0 0 1 8 0v3m-4 4v3"/>',
  file:'<path d="M6 3h8l5 5v13H6zM14 3v6h5M9 13h7m-7 4h5"/>',
  check:'<path d="m5 12 5 5L20 7"/>',
  plus:'<path d="M12 5v14M5 12h14"/>'
}
const icon=k=>'<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.6" aria-hidden="true">'+icons[k]+'</svg>'
const button=(action,label,style='text')=>'<button type="button" class="'+style+'" data-do="'+action+'">'+label+'</button>'
const formats='JPG · PNG · WebP'
const label=k=>({
  cask:t('Cask','桶号'),batch:t('Batch','批次'),bottle:t('Bottle','瓶号'),vintage:t('Vintage','蒸馏年份'),age:t('Age','酒龄'),abv:t('ABV','酒精度'),ml:t('Volume','容量'),
  balance:t('Alcohol balance','纯酒精量'),bottling:t('Bottling certificate','装瓶证明'),release:t('Release record','发行记录'),warehouse:t('Warehouse confirmation','仓储确认'),regauge:t('Regauge report','酒液测量报告'),analysis:t('Certificate of analysis','检测报告'),transfer:t('Delivery order','转让指令'),sale:t('Sales record','交易记录'),other:t('Unclassified','未识别类型'),bulk:t('Bulk litres','酒液体积'),strength:t('Cask ABV','原桶酒精度'),count:t('Bottle count','出瓶数')
})[k]
const unit=(k,v)=>v==null?'—':escapeHTML(v)+({age:t(' yr',' 年'),ml:' mL',abv:'%',strength:'%',bulk:' L'}[k]||'')
const breakdown=()=>[t('Capsule outline','瓶封外形'),t('Fill position','液位位置'),t('Label edges','酒标边缘'),t('Body outline','瓶身轮廓')]
const status=why=>({
 small:t('Use a larger image, at least 420 px tall.','请使用高度至少 420 像素的照片。'),
 exposure:t('Use diffuse daylight without a flash.','请用柔和自然光重拍，关闭闪光灯。'),
 blur:t('Refocus on the label and bottle edges.','请对焦酒标与瓶身边缘后再拍。'),
 outline:t('Centre the full bottle upright on a plain background. Leave space around the cap and base.','请在纯色背景前竖直拍摄整瓶，瓶盖和瓶底都要留边。'),
 partial:t('Some features are hidden. Retake the full bottle with a clear view of the fill line and label.','部分位置看不清，请补拍液位与酒标清晰的整瓶正面。'),
 retake:t('We could not isolate a bottle. Use a straight-on photo showing the cap, label and base.','未能定位酒瓶。请正面拍摄，包含瓶封、酒标和瓶底。'),
 conflict:t('The records disagree. Check the highlighted fields and replace the conflicting photo or document.','资料之间存在矛盾。请核对标出的字段，更换有冲突的照片或文件。'),
 incomplete:t('A page could not be fully read. Try a text PDF or a clear scan of up to five pages.','部分页面未能完整读取。请上传含文字的 PDF 或五页以内的清晰扫描件。'),
 matched:t('Source details match the label. Issuer confirmation and a physical inspection remain outstanding.','酒源文件与酒标信息相符，尚待出具方确认与实物送检。'),
 only:t('The photo supports an A record. Add a source document that identifies the same cask or batch for an S preview.','照片可建立 A 级档案。补充同桶或同批次的酒源文件，可申请 S 预评。'),
 unsupported:t('We need an identifiable source record. A receipt or a file name alone cannot support S.','尚缺可识别的酒源文件。收据或文件名本身不足以支持 S。'),
 insufficient:t('Match the printed cask or batch plus a bottle number, vintage, another primary identifier, or both ABV and size.','需匹配桶号或批次，再匹配瓶号、蒸馏年份、另一主标识，或同时匹配酒精度和容量。')
})[why]||''
function toast(message){
  clearTimeout(timer);$('#toast').textContent=message;$('#toast').hidden=false
  timer=setTimeout(()=>$('#toast').hidden=true,4500)
}
function modal(heading,body){
  $('#body').innerHTML='<h2 id="dialogTitle">'+heading+'</h2>'+body
  if(!$('#dialog').open)$('#dialog').showModal()
  $('#dialog').scrollTop=0
}
function guide(){
  modal(t('How GB Verify works','评级说明'),`
    <p>${t('The letter describes the evidence. The number estimates visible condition from the front photo. Neither is an authentication.','字母表示证据范围，数字是正面照片的外观预估。两者均不构成真伪鉴定。')}</p>
    ${[['A',t('Photo record. One recognisable bottle is enough to start.','图片档案。清楚拍到一瓶酒即可开始。')],['S',t('Provisional source match. A cask or batch must match alongside corroborating label details in a recognised record. Formal S requires independent issuer verification.','酒源预匹配。文件与酒标的桶号或批次及辅助字段必须吻合。正式 S 仍需向出具方独立核验。')],['SS',t('Physical intake required. Only a complete, independently verified cask, custody, ownership and bottling trail bound to the bottle is eligible. Unavailable online.','须实物送检，原桶、仓储、权属和装瓶全链条须经独立核实并绑定单瓶。线上不签发。')]].map(([key,s])=>'<div class="tier"><strong>'+key+'</strong><span>'+s+'</span></div>').join('')}
    <h3>${t('Photo estimate · 1–10','照片外观预估 · 1–10')}</h3>
    <p>${t('Designed for upright, clear bottles with amber liquid and a light rectangular label on a plain background. A dash means the photo does not support a complete estimate.','适用于纯色背景、透明瓶身、琥珀色酒液、浅色矩形酒标的直立单瓶。无法完整判断时显示「—」。')}</p>
    ${[t('1–4 · Left and right edges align in at least 62%, 81% or 94% of observed rows for 2, 3 or 4 points.','1–4 分 · 瓶封两侧对齐行占比达 62%、81%、94% 时，依次为 2、3、4 分。'),t('0–3 · Amber line over 2% of bottle height above the shoulder, at or just above it, up to 6% below, or lower earns 3, 2, 1 or 0.','0–3 分 · 液位高于瓶肩超过瓶高 2% 为 3 分，瓶肩附近且不低于瓶肩为 2 分，低于瓶肩不足瓶高 6% 为 1 分，再低为 0 分。'),t('0–2 · Label edge consistency above 93% earns 2, above 75% earns 1, otherwise 0.','0–2 分 · 酒标边缘一致率超过 93% 得 2 分，超过 75% 得 1 分，其余 0 分。'),t('0–1 · More than 90% of body rows must follow the expected width and centre.','0–1 分 · 瓶身宽度与中心线一致的采样行超过 90% 得 1 分。')].map((s,i)=>'<h4>'+breakdown()[i]+'</h4><p>'+s+'</p>').join('')}
    <p>${t('Pilot thresholds only. Reflections and bottle shapes may affect measurements. This cannot check resealing, hidden damage or same-batch fill loss. A formal condition score requires independent physical reports.','试点阈值尚未校准。反光、瓶型会影响测量。无法判断二次封装、隐蔽损坏或同批液位损失。正式分数需要独立实物报告。')}</p>`)
}
function intro(){
 return `<section class="welcome">
    <div class="pitch">
      <div class="eyebrow"><i></i>GB VERIFY</div>
      <h1>${t('What’s your<br>bottle’s <em>rating?</em>','这瓶酒的<br><em>评级是多少？</em>')}</h1>
      <p class="lead">${t('Start with a photo. Add a bottling certificate or cask record to trace your whisky back to its source.','从一张照片开始。补充装瓶证明或酒桶资料，核对这瓶威士忌的来源。')}</p>
      <div class="drop" data-drop="photos" tabindex="-1">
        ${button('photos',icon('upload')+t('Choose bottle photos','上传酒瓶照片'),'primary')}
        <small>${t('or drop up to 4 photos','最多 4 张，支持拖放')} &nbsp;·&nbsp; ${formats}</small>
      </div>
      ${button('demo',t('Try a sample bottle','试用示例酒瓶')+icon('arrow'),'sample')}
    </div>
    <button class="hero" data-do="demo" aria-label="${t('Try the sample','试用示例')}">
      <img src="assets/glenmere.webp" alt="Glenmere 18 · fictional sample">
      <span class="frame"></span><span class="tag">${t('Sample bottle','示例酒瓶')}</span>
      <span class="target dot1"><i></i><span>${t('Fill level','液位')}</span></span>
      <span class="target dot2"><i></i><span>${t('Cask 0417','桶号 0417')}</span></span>
    </button>
 </section>`
}
function stages(){
 return '<div class="steps">'+[t('Bottle','酒瓶'),t('Evidence','资料'),t('Rating','评级')].map((s,i)=>'<span class="'+(i===step?'active':i<step?'done':'')+'"><b>'+(i<step?'✓':i+1)+'</b>'+s+'</span>').join('<i></i>')+'</div>'
}
function result(){return Evidence.evaluate(photos,files.flatMap(f=>f.pages),photos[0].visual)}
function fieldsTable(r){
 const docs=files.flatMap(f=>f.pages)
 const rows=Evidence.keys.filter(k=>r.label[k]||docs.some(d=>d.fields[k])||r.conflicts.includes(k))
 if(!rows.length)return '<p class="sub">'+t('No printed identifiers detected. Add a close-up of the label.','未能识别酒标字段。请补充清晰的酒标特写。')+'</p>'
 return '<table><thead><tr><th>'+t('Field','字段')+'</th><th>'+t('Label','酒标')+'</th><th>'+t('Documents','文件')+'</th></tr></thead><tbody>'+rows.map(k=>{
   const values=[...new Set(docs.flatMap(d=>d.fields[k]||[]))]
   const state=r.conflicts.includes(k)?'bad':r.matches.includes(k)?'ok':''
   return '<tr class="'+state+'"><td>'+label(k)+'</td><td>'+[...new Set(photos.flatMap(p=>p.fields[k]||[]))].map(v=>unit(k,v)).join(' / ').replace(/^$/,'—')+'</td><td>'+(values.map(v=>unit(k,v)).join(' / ')||'—')+(state==='ok'?' ✓':state==='bad'?' !':'')+'</td></tr>'
 }).join('')+'</tbody></table>'
}
function figure(edit){
 const f=photos[0],v=f.visual
 const box=v.labelBox
 return `<div class="photoGroup">
   <div class="front"><img alt="${t('Front view','正面照')}" src="${f.url}">
     ${box?'<span class="scan" style="left:'+box[0]*100+'%;top:'+box[1]*100+'%;width:'+box[2]*100+'%;height:'+box[3]*100+'%"></span>':''}
     ${v.line?'<i class="level" style="top:'+v.line*100+'%;left:'+(v.box[0]+v.box[2]*.5)*100+'%"></i>':''}
   </div>
   ${edit?'<div class="thumbs">'+photos.map((p,i)=>'<div><img alt="" src="'+p.url+'">'+button('removeP'+i,'×','remove')+'</div>').join('')+(photos.length<4?button('photos',icon('plus'),'more'):'')+'</div>':''}
   <p class="sub">${f.demo?t('Fictional bottle · sample label transcript','虚构酒瓶 · 示例酒标转录'):t('The first image is used for the photo estimate.','第一张照片用于外观预估。')}</p>
 </div>`
}
function cardDetails(r){
 return '<div class="lineTitle">'+t('Bottle details','酒瓶信息')+'</div><label>'+t('Name or release · optional','酒款名称 · 选填')+'<input id="titleInput" maxlength="90" placeholder="'+t('e.g. Glenmere 18','例如 Glenmere 18')+'" value="'+escapeHTML(title)+'"></label>'+
 '<div class="fields">'+Object.entries(r.label).map(([k,v])=>'<span>'+label(k)+' <b>'+unit(k,v)+'</b></span>').join('')+'</div>'+
 (photos.some(p=>p.failed)?'<p class="warn">'+t('Text recognition was unavailable. Retry online or add a sharper label photo.','文字识别未完成。请联网重试或补拍清晰的酒标。')+'</p>':'')
}
function records(edit){
 return files.map((f,i)=>'<div class="file"><div>'+icon('file')+'<span>'+escapeHTML(f.name)+'</span>'+(edit?button('removeF'+i,'×','remove'):'')+'</div>'+f.pages.map(d=>'<p class="sub">'+(f.pages.length>1?'P'+d.page+' · ':'')+label(d.type)+(d.unreadable?' · '+t('Unreadable','未读出'):d.partial?' · '+t('Partial','不完整'):'')+'</p>').join('')+'</div>').join('')
}
function evidence(){
 const r=result()
 return `<section class="work">${figure(true)}<div class="form">
   <div class="eyebrow">GB VERIFY</div>
   <h2>${t('Check the details','核对酒瓶信息')}</h2>
   <p class="muted">${t('Add a close-up for hard-to-read numbers. We compare the printed details, never your typed name.','若编号难以辨认，请补拍特写。手填酒款名称不参与交叉核对。')}</p>
   ${photos[0].visual.why?'<p class="warn">'+status(photos[0].visual.why)+'</p>':''}
   ${cardDetails(r)}
   <div class="lineTitle">${t('Source documents','酒源文件')}<small>${t('Optional','选填')}</small></div>
   <p class="sub">${t('Bottling certificates, warehouse records, transfer orders, regauges or lab reports. Up to 5 pages per PDF.','支持装瓶证明、仓单、转让指令、酒液测量报告或检测报告。每份 PDF 最多 5 页。')}</p>
   ${records(true)}
   <div data-drop="files" class="drop compact">${button('files',icon('plus')+t('Add documents','添加酒源文件'),'add')}<small>PDF · JPG · PNG · WebP · TXT · CSV</small></div>
   ${photos[0].demo?'<div class="test">'+button('match',t('Use matching record','加入匹配文件'))+button('mismatch',t('Try conflicting record','试试冲突文件'))+'</div>':''}
   ${files.length?'<details open><summary>'+t('Cross-check','交叉核对')+'</summary>'+fieldsTable(r)+'</details>':''}
   ${r.hold?'<p class="warn">'+status('conflict')+' '+r.conflicts.map(label).join(', ')+'</p>':''}
   <div class="controls">${button('reset',t('Start over','重新开始'))}${button('result',t('View my result','查看结果')+icon('arrow'),'primary')}</div>
 </div></section>`
}
function report(){
 const r=result(),v=photos[0].visual
 const why=status(r.reason)
 const m=v.measured,metrics=m?[m.capConsistency+'%',m.fillOffset===null?'—':(m.fillOffset>0?'+':'')+m.fillOffset+'%',m.labelConsistency===null?'—':m.labelConsistency+'%',m.bodyConsistency+'%']:[]
 return `<section class="report"><div class="resultCard">
  <div class="resultTop"><div class="eyebrow">${photos[0].demo?t('Sample · provisional','示例 · 预评'):t('Provisional GB Rating','GB 预评级')}</div><img src="assets/gb.svg" alt=""></div>
  <h2>${escapeHTML(title||t('Whisky bottle','威士忌单瓶'))}</h2>
  <div class="score">${r.grade==='—'?'<em>'+t('Review needed','待复核')+'</em>':r.grade+' <i>/</i> '+(r.score??'—')}</div>
  <p>${why}</p>
  ${r.grade!=='—'?'<div class="formal">'+t('Physical condition · ungraded','实物品相 · 未送评')+'</div>':''}
  <div class="ref">${recordID}<span>${created.slice(0,10)}</span></div>
 </div><div class="analysis">
  <div class="eyebrow">GB PROVENANCE</div><h2>${t('Evidence match','来源比对')}</h2>
  ${r.hold?'<p class="warn">'+t('Reconcile','待核对')+' · '+r.conflicts.map(label).join(', ')+'</p>':''}
  ${fieldsTable(r)}
  ${r.balance?'<p class="sub">'+t('Alcohol balance · measured vs bottled','纯酒精量 · 测量与装瓶')+' · '+r.balance.input.toFixed(2)+' L / '+r.balance.output.toFixed(2)+' L</p>':''}
  ${files.length?'<details><summary>'+t('Source records','来源文件')+' ('+files.length+')</summary>'+records(false)+'</details>':''}
  <div class="eyebrow">GB VISION</div><h2>${t('Photo estimate','外观预估')}</h2>
  <p class="sub">${t('Visible features only. Sharp reflections and bottle shape can affect the estimate.','仅基于可见外观。反光与瓶型会影响估算。')}</p>
  ${v.why?'<p class="warn">'+status(v.why)+'</p>':''}
  <div class="scores">${breakdown().map((s,i)=>'<div><span>'+s+' <small>'+(metrics[i]||'')+'</small></span><b>'+(v.marks[i]??'—')+' <small>/ '+[4,3,2,1][i]+'</small></b></div>').join('')}</div>
  <details><summary>${t('How the image was read','查看照片分析')}</summary>${figure(false)}<p class="sub">${t('The percentages show contour consistency. Fill uses the detected liquid line relative to the shoulder, as a percentage of bottle height.','百分比表示轮廓一致率。液位为液面相对瓶肩的高度差，占瓶高的百分比。')}</p></details>
  <h3>${t('For a formal rating','申请正式评级')}</h3>
  <p class="sub">${t('SS requires the physical bottle, verified custody and a complete link to the original cask. This record is a preview only.','SS 须实物送检，并核验原桶、仓储权属、装瓶和单瓶绑定。线上记录仅作预评。')}</p>
  ${button('guide',t('Read the rating guide','查看评分细则'),'link')}
 </div></section>
 <div class="tools">${button('back',t('Edit evidence','补充资料'))}${button('save',t('Save on device','保存到本机'))}${button('print',t('Print / PDF','打印 / PDF'))}${button('download',t('Download record','下载档案'),'primary')}${button('reset',t('New bottle','下一瓶'))}</div>`
}
function render(){
 document.documentElement.lang=zh?'zh-CN':'en'
 $('#language').textContent=t('中文','EN')
 $('#guideBtn').textContent=t('Rating guide','评级标准')
 $('#historyBtn').textContent=t('My records','我的档案')
 $('#privacy').innerHTML=icon('lock')+t('Files stay on this device. English OCR · Pilot preview only.','原始文件仅在本机处理。支持英文识别，仅供试点评估。')
 $('#app').innerHTML=step?stages()+(step===1?evidence():report()):intro()
}
function reset(){
 photos.forEach(p=>{if(!p.demo)URL.revokeObjectURL(p.url)})
 photos=[];files=[];title='';step=0;recordID='';created=''
}
function sampleDoc(conflict){
 const name='Glenmere · '+t('Sample record','模拟记录')
 const text='Bottling certificate\nCask '+(conflict?'0418':'0417')+'\nBottle 027\nBatch GM18\n46% vol 700 ml\nBottle count 330'
 files=files.filter(f=>!f.demo)
 files.push({name,demo:true,pages:[{...Evidence.extract(text),name}]})
}
function snapshot(){
 return {format:'gb-verify/3.0',id:recordID,created,reviewed:new Date().toISOString(),name:title,
   sample:photos.some(p=>p.demo),scope:'Local preliminary assessment only. No issuer, ownership or physical verification.',
   result:result(),views:photos.map(({fields,visual,failed})=>({fields,visual,failed})),
   documents:files.map(f=>f.pages.map(({name,...p})=>p))}
}
function saved(){
 try{return JSON.parse(localStorage.getItem(key)||'[]')}catch{return []}
}
function save(){
 try{const items=saved();items.unshift(snapshot());localStorage.setItem(key,JSON.stringify(items.slice(0,50)));toast(t('Saved on this device.','已保存在本机。'))}
 catch{toast(t('Storage unavailable. Download your record instead.','本机存储不可用，请下载档案。'))}
}
function download(doc){
 const a=document.createElement('a')
 a.href=URL.createObjectURL(new Blob([JSON.stringify(doc,null,2)],{type:'application/json'}))
 a.download=doc.id+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1500)
}
function historyView(){
 const entries=saved()
 modal(t('My records','我的档案'),'<p>'+t('The last 50 saved versions on this browser. No photos or original files are stored.','本浏览器最近保存的 50 个版本，不保存原图和文件。')+'</p>'+
 entries.map((r,i)=>'<div class="saved"><span>'+escapeHTML(r.name||r.id)+' · '+escapeHTML(r.result.grade)+' / '+escapeHTML(r.result.score??'—')+'<small>'+escapeHTML(r.id)+' · '+escapeHTML(r.reviewed.slice(0,16).replace('T',' '))+' UTC</small></span>'+button('get'+i,'JSON ↓')+button('forget'+i,t('Delete','删除'))+'</div>').join(''))
}
async function upload(kind,list,demo=false){
 if(busy||!list.length)return
 if(demo)reset()
 const front=kind==='photos',free=front?4-photos.length:6-files.length
 if(free<=0)return toast(t('Remove an item first.','请先移除一个文件。'))
 const batch=Array.from(list).slice(0,free)
 let skipped=list.length-batch.length
 busy=true;$('#progress').hidden=false;$('#app').inert=true;$('header').inert=true
 $('#wait').textContent=t('Processing on your device. The first scan can take a moment.','正在本机分析，首次加载识别模型可能需要一点时间。')
 try{
  for(const [i,f] of batch.entries()){
   $('#stage').textContent=(front?t('Reading your bottle','正在识别酒瓶'):t('Checking records','正在核对文件'))+' · '+(i+1)+' / '+batch.length
   try{
    if(!demo){
      const accept=front?/\.(png|jpe?g|webp)$/i:/\.(png|jpe?g|webp|txt|csv|pdf)$/i
      if(!accept.test(f.name)||!f.size||f.size>15*1024*1024)throw Error('Unsupported')
    }
    if(front){
      const p=await Reader.photo(f,demo)
      if(!photos.length){
        recordID=newID()
        created=new Date().toISOString()
        if(demo)title='Glenmere 18'
      }
      photos.push(p)
    }else files.push({name:f.name,pages:await Reader.documentFile(f)})
   }catch{skipped++}
  }
  if(photos.length)step=1
 }finally{
  busy=false;$('#progress').hidden=true;$('#app').inert=false;$('header').inert=false;render()
  if(skipped)toast(t('Some files could not be added. Check the format, 15 MB limit and file count.','有文件未能添加。请检查格式、15 MB 大小限制与文件数量。'))
  if(demo||photos.length===1&&front)window.scrollTo(0,0)
 }
}
$('#language').onclick=()=>{zh=!zh;render()}
$('#guideBtn').onclick=guide;$('#historyBtn').onclick=historyView
for(const kind of ['photos','files'])$('#'+kind).onchange=e=>{upload(kind,e.target.files);e.target.value=''}
document.addEventListener('input',e=>{if(e.target.id==='titleInput')title=e.target.value})
document.addEventListener('click',e=>{
 const el=e.target.closest('[data-do]')
 if(!el||busy){
    if(!busy&&e.target.closest('.drop'))$('#'+e.target.closest('.drop').dataset.drop).click()
    return
  }
 const act=el.dataset.do
 if(act==='photos'||act==='files')return $('#'+act).click()
 if(act==='demo')return upload('photos',[null],true)
 if(act==='guide')return guide()
 if(act==='print')return window.print()
 if(act==='download')return download(snapshot())
 if(act==='save')return save()
 if(act.startsWith('get'))return download(saved()[+act.slice(3)])
 if(act.startsWith('forget')){
   const items=saved()
   if(confirm(t('Delete this saved version from this device?','从本机删除这个版本？'))){
    items.splice(+act.slice(6),1);localStorage.setItem(key,JSON.stringify(items));historyView()
   }
   return
 }
 if(act==='reset')reset()
 if(act==='result')step=2
 if(act==='back')step=1
 if(act==='match'||act==='mismatch'){sampleDoc(act==='mismatch');toast(act==='match'?t('Matching record added','已加入匹配文件'):t('Conflicting record added','已加入冲突文件'))}
 if(act.startsWith('removeP')){
  const [p]=photos.splice(+act.slice(7),1)
  if(!p.demo)URL.revokeObjectURL(p.url)
  if(p.demo){files=files.filter(f=>!f.demo);title=''}
  if(!photos.length)reset()
  else if(act==='removeP0'){recordID=newID();created=new Date().toISOString()}
 }
 if(act.startsWith('removeF'))files.splice(+act.slice(7),1)
 render()
 if(['result','back','reset'].includes(act))window.scrollTo(0,0)
})
for(const event of ['dragover','dragleave','drop'])window.addEventListener(event,e=>{
 e.preventDefault()
 const zone=e.target.closest?.('[data-drop]')
 if(!zone)return
 zone.classList.toggle('drag',event==='dragover')
 if(event==='drop')upload(zone.dataset.drop,e.dataTransfer.files)
})
render()
