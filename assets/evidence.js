/* Bottle-side values and document-side values always remain separate.
   S is a proposed photo-to-record match, not an issuer verification. */
'use strict'
const Evidence=(()=>{
  const keys=['cask','batch','bottle','vintage','age','abv','ml']
  const unique=values=>[...new Set(values.filter(v=>v!==null&&v!==''))]
  const sourceTypes=['bottling','release','warehouse','regauge','transfer','analysis']
  function classify(t){
    if(/regaug|re-gauge|bulk litres|regauged|酒液测量|测量报告/i.test(t))return 'regauge'
    if(/bottling (?:certificate|report|record|confirmation)|certificate of bottling|装瓶(?:证明|记录|报告|证书)/i.test(t))return 'bottling'
    if(/release record|batch confirmation|发行记录|批次确认/i.test(t))return 'release'
    if(/warehouse (?:confirmation|receipt|record)|仓储确认|仓单/i.test(t))return 'warehouse'
    if(/delivery order|转让指令/i.test(t))return 'transfer'
    if(/certificate of analysis|检测报告/i.test(t))return 'analysis'
    if(/auction|invoice|receipt|发票|拍卖/i.test(t))return 'sale'
    return 'other'
  }
  const idRx=name=>new RegExp('(?:'+name+')\\s*(?:(?:no\\.?|number|id|ref)\\b\\.?|号|编号)?[ #：:.=-]*([a-z0-9][a-z0-9/-]{0,27})','gi')
  const numeric=(value,max)=>{const n=Number(value.replace(',','.'));return n>0&&n<=max?String(n):null}
  function extract(text,photo=false){
    const t=String(text).normalize('NFKC').toUpperCase().replace(/[–—]/g,'-').replace(/[ \t]+/g,' ')
    const type=photo?'photo':classify(t),fields={}
    const read=(k,rx,parse=m=>m[1])=>{
      const arr=unique(Array.from(t.matchAll(rx),parse))
      if(arr.length)fields[k]=arr
    }
    for(const [key,desc] of [['cask','\\bCASK|原桶|桶号'],['batch','\\bBATCH|\\bLOT|批次'],['bottle','\\bBOTTLE(?!S)|瓶号']]){
      read(key,idRx(desc),m=>{const id=key==='bottle'?m[1].split('/')[0]:m[1];return /\d/.test(id)&&!/^\d+(?:ML|CL|L)$/.test(id)?id:null})
    }
    read('vintage',/(?:DISTILLED(?: IN)?|DISTILLATION(?: YEAR)?|VINTAGE|蒸馏年份|蒸馏年份?)[ :.-]*((?:19|20)\d\d)\b/g)
    read('age',/\b(\d{1,2})\s*(?:YEARS? OLD|Y\.?O\.?\b|年陈)/g,m=>numeric(m[1],99))
    read('ml',/\b(\d{1,4}(?:[.,]\d+)?)\s*(ML|CL|毫升|L\b)/g,m=>{
      const n=+m[1].replace(',','.')*({CL:10,L:1000}[m[2]]||1)
      return n>=20&&n<=5000?String(Math.round(n)):null
    })
    if(type!=='regauge'&&type!=='warehouse'&&type!=='transfer'&&type!=='analysis'){
      read('abv',/\b(\d{1,2}(?:[.,]\d+)?)\s*%/g,m=>numeric(m[1],100))
      if(!fields.abv)read('abv',/(?:ABV|酒精度)\s*[:=]?\s*(\d{1,2}(?:[.,]\d+)?)/g,m=>numeric(m[1],100))
    }
    if(type==='regauge'){
      read('bulk',/(?:BULK LITRES|BULK LITERS|酒液体积)[ :=]*(\d+(?:[.,]\d+)?)/g,m=>numeric(m[1],10000))
      read('strength',/(\d{1,2}(?:[.,]\d+)?)\s*%/g,m=>numeric(m[1],100))
    }
    if(type==='bottling')read('count',/(?:BOTTLE COUNT|BOTTLES FILLED|OUTTURN|出瓶数)[ :=]*(\d+)\b/g,m=>numeric(m[1],100000))
    return {type,fields}
  }
  function evaluate(photos,documents,visual){
    const label={},conflicts=new Set(),matches=new Set()
    const docs=documents.filter(d=>sourceTypes.includes(d.type))
    for(const k of keys){
      const values=unique(photos.flatMap(p=>p.fields[k]||[]))
      if(values.length>1)conflicts.add(k)
      if(values.length===1)label[k]=values[0]
      const seen=unique(docs.flatMap(p=>p.fields[k]||[]))
      if(seen.length>1||label[k]&&seen.length&&seen[0]!==label[k])conflicts.add(k)
      if(label[k]&&seen.includes(label[k]))matches.add(k)
    }
    const whisky=photos.some(p=>p.whisky)
    const bottle=!!(visual.box&&(visual.labelBox||visual.line||whisky))||whisky&&Object.keys(label).length>=2
    let linked=false,balance=null
    for(const doc of docs){
      const match=k=>label[k]&&doc.fields[k]?.includes(label[k])
      const strong=match('cask')||match('batch')
      if(strong&&(match('bottle')||match('vintage')||(match('cask')&&match('batch'))||
          (match('abv')&&match('ml'))))linked=true
    }
    for(const reg of docs.filter(x=>x.type==='regauge'))for(const cert of docs.filter(x=>x.type==='bottling')){
      const r=reg.fields,b=cert.fields
      if(!r.cask||r.cask[0]!==b.cask?.[0]||!r.bulk||!r.strength||!b.abv||!b.ml||!b.count)continue
      balance={input:+r.bulk[0]*r.strength[0]/100,output:+b.count[0]*b.ml[0]*b.abv[0]/100000}
      if(balance.output>balance.input+1e-8)conflicts.add('balance')
    }
    const hold=conflicts.size>0, incomplete=documents.some(x=>x.unreadable||x.partial)
    const grade=!bottle||hold?'—':linked&&!incomplete?'S':'A'
    const score=grade==='—'?null:visual.score
    return {grade,score,hold,incomplete,label,conflicts:[...conflicts],matches:[...matches],balance,
      reason:!bottle?'retake':hold?'conflict':incomplete?'incomplete':linked?'matched':!documents.length?'only':!docs.length?'unsupported':'insufficient'}
  }
  return {keys,sourceTypes,extract,evaluate}
})()
if(typeof module!=='undefined')module.exports=Evidence
