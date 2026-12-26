/* GB Verify · Pilot decision support. The inputs represent reviewer attestations.
   No network, issuer lookup, image inference or certificate issuance. */
'use strict'
const GB = (() => {
  const names = {
    A1: 'Basic registration', A2: 'Visual documentation', A3: 'On-chain traceability',
    A4: 'Documented history', A5: 'Third-party attestation', S: 'Evidence verified',
    SS: 'Source verified'
  }
  const criteria = [
    ['Seal integrity',1,4], ['Fill level',0,3], ['Label condition',0,2], ['Bottle condition',0,1]
  ]
  const checks = [
    ['received','Arrange and record physical receipt of the bottle before an SS review.'],
    ['original','Match the distillery, vintage, cask number and applicable cask type to the records.'],
    ['custody','Verify bonded storage, title, transfers and custody through bottling.'],
    ['bottling','Check the bottling date, lot, yield, ABV and bottle size against the source.'],
    ['binding','Bind one physical bottle to one unique ID using a serial and reliable records.'],
    ['reviewed','Obtain independent review of the complete chain and resolve material gaps.']
  ]
  const views = ['Front label','Back label','Capsule seam','Cap top','Fill line','Glass and base']
  const requests = ['a flat, well-lit label close-up','a straight-on rear view','an oblique view around the neck',
    'an overhead cap photo','an eye-level shot of the upright bottle','side and base views in diffuse light']
  const text = v => typeof v==='string' && v.trim().length>0
  // Single closed run, with no additional spirit. Blank quantities never mean zero.
  function balance(d){
    if(d.multi || d.useYield!==true) return null
    const {litres,measured,ml,abv,count}=d
    if(![litres,measured,ml,abv,count].every(n=>Number.isFinite(n)&&n>0&&n<=1000000)
      || measured>100 || abv>100 || !Number.isInteger(count)) return {invalid:true}
    const input=litres*measured/100, output=count*ml*abv/100000
    return {input,output,excess:output-input>1e-9}
  }
  function condition(d) {
    const valid=a=>Array.isArray(a)&&a.length===4&&criteria.every(([,min,max],i)=>
      Number.isInteger(a[i])&&a[i]>=min&&a[i]<=max)
    const pending=reason=>({score:'—',reason})
    if(d.exam!==true) return pending('No physical inspection recorded.')
    if(d.house && d.independent!==true) return pending('Confirm external review and recusal of interested parties.')
    if(d.reference!==true) return pending('A same-batch fill comparison is missing.')
    if(d.blind!==true || !valid(d.first)||!valid(d.second)) return pending('Two complete, independent blind reports are required.')
    const disputed=d.first.some((v,i)=>v!==d.second[i])
    if(disputed && (d.resolved!==true||!valid(d.third))) return pending('The reports differ. A third reviewer must resolve each disputed item.')
    const marks=disputed?d.third:d.first
    return {score:marks.reduce((a,b)=>a+b,0),marks,reason:disputed?'Third reviewer’s recorded decision.':'Both physical reports agree.'}
  }
  function review(d){
    const result=condition(d), yieldCheck=balance(d), holds=[], photoNotes=[]
    const partial=[], chain=[]
    if(d.conflict) holds.push('Resolve the identity or source conflict before relying on this record.')
    if(d.duplicate) holds.push('Reconcile the duplicate digital ID with the physical bottles.')
    if(d.changed) holds.push('Reconfirm custody after release or redemption.')
    if(yieldCheck?.excess) holds.push('Recorded output exceeds measured alcohol. Recheck quantities and lot identity.')
    if(yieldCheck?.invalid) holds.push('Complete the yield inputs or exclude this optional comparison.')
    if(d.source!==true) partial.push('Verify a source record directly with the issuer or authorised record holder.')
    if(d.link!==true) partial.push('Match that record to this bottle using identifiers or reliable records.')
    if(![d.issuer,d.method,d.date,d.scope,d.gaps].every(text) ||
        !/^\d{4}-\d{2}-\d{2}$/.test(d.date)||!Number.isFinite(Date.parse(d.date))||
        new Date(d.date).toISOString().slice(0,10)!==d.date || d.date>new Date().toISOString().slice(0,10))
      partial.push('Complete the dated verification note, including scope and remaining gaps.')
    if(d.multi) chain.push('Multi-cask release. Component rules are outside this pilot. SS is withheld.')
    for(const [key,instruction] of checks) if(d[key]!==true) chain.push(instruction)
    const registered=d.registered===true && text(d.id)
    let tier='—'
    if(registered){
      tier=d.attest===true?'A5':d.history===true?'A4':d.transfer===true?'A3':d.photos===true?'A2':'A1'
      if(!partial.length && !holds.length) tier=chain.length?'S':'SS'
    }
    if(!registered) holds.unshift('Complete registration and supply a unique digital ID.')
    views.forEach((name,i)=>{
      const state=d.views?.[i]
      if(state==='Concern') photoNotes.push('Inspect '+name.toLowerCase()+' in person.')
      else if(state!=='Clear') photoNotes.push('Request '+requests[i]+'.')
    })
    // Keep a separate recorded physical result. Suppress the combined preview on a material hold.
    const next=holds.length?holds:partial.length?partial:chain
    return {tier:holds.length?'—':tier,condition:result,holds,next,photoNotes,yieldCheck,
      preview:holds.length?'On hold':tier+' / '+result.score}
  }
  function example(kind='SS'){
    const ss=kind==='SS', verified=ss||kind==='S'
    const marks=ss?[4,3,1,1]:[4,2,1,1]
    return {id:({SS:'GB-0417-027',S:'GB-0417-042',A3:'GB-0417-061',A5:'GB-0417-088'})[kind],
      registered:true,photos:true,transfer:kind==='A3',history:kind!=='A3',attest:kind==='A5',
      source:verified,link:verified,issuer:verified?'Sample Bottling Co.':'',method:verified?'Issuer register · lot B417':'',
      date:verified?'2026-05-14':'',scope:verified?(ss?'Cask 0417 through individual seal':'Lot B417 and bottle number'):'',
      gaps:verified?(ss?'None identified in the reviewed scope':'Cask and custody history'):'',
      received:ss,original:ss,custody:ss,bottling:ss,binding:ss,reviewed:ss,conflict:false,duplicate:false,changed:false,multi:false,
      useYield:ss,litres:200,measured:55,ml:700,abv:46,count:330,
      views:['Concern','Clear','Obscured','Clear','Clear','Clear'],
      exam:verified,reference:verified,blind:verified,house:false,independent:false,resolved:false,
      first:verified?[...marks]:[],second:verified?[...marks]:[],third:[],notes:''}
  }
  return {review,condition,balance,example,criteria,names,checks,views}
})()
if(typeof module!=='undefined') module.exports=GB
