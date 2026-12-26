/* Local media processing. No photo or document ever leaves this tab. */
'use strict'
const Reader = (()=>{
  const asset=name=>new URL('assets/vendor/'+name,document.baseURI).href
  let engine
  function deadline(job,ms){
    let id
    return Promise.race([job,new Promise((_,fail)=>{id=setTimeout(()=>fail(Error('Timeout')),ms)})]).finally(()=>clearTimeout(id))
  }
  async function recognise(canvas){
    if(!engine){
      engine=(async()=>{
        if(!window.Tesseract) await new Promise((ok,fail)=>{
          const script=document.createElement('script')
          script.src=asset('tesseract.min.js');script.onload=ok;script.onerror=fail;document.head.append(script)
        })
        const worker=await Tesseract.createWorker('eng',1,{
          workerPath:asset('worker.min.js'),corePath:asset('tesseract-core-lstm.wasm.js'),
          langPath:asset(''),workerBlobURL:false,cacheMethod:'none',errorHandler:()=>{}
        })
        await worker.setParameters({tessedit_pageseg_mode:'6',user_defined_dpi:'300'})
        return worker
      })()
    }
    try{
      const w=await deadline(engine,40000)
      const {data}=await deadline(w.recognize(canvas),35000)
      return data.text
    }catch(e){
      engine?.then(worker=>worker.terminate()).catch(()=>{})
      engine=null;throw e
    }
  }
  function canvasFor(img,h,box){
    const W=img.naturalWidth||img.width,H=img.naturalHeight||img.height
    const [x,y,a,b]=box||[0,0,1,1]
    const scale=Math.min(h/(H*b),1850/(W*a))
    const c=document.createElement('canvas')
    c.width=Math.round(W*a*scale);c.height=Math.round(H*b*scale)
    const ctx=c.getContext('2d',{willReadFrequently:true})
    ctx.fillStyle='#fff';ctx.fillRect(0,0,c.width,c.height)
    ctx.drawImage(img,W*x,H*y,W*a,H*b,0,0,c.width,c.height)
    return c
  }
  function inspect(img){
    if(img.naturalHeight<420||img.naturalWidth<160)return {why:'small',score:null,marks:[null,null,null,null]}
    const c=canvasFor(img,620)
    return Vision.scan(c.getContext('2d').getImageData(0,0,c.width,c.height))
  }
  async function image(url){
    const img=new Image(); img.src=url;await img.decode()
    if(img.naturalWidth*img.naturalHeight>45000000)throw Error('Image dimensions')
    return img
  }
  async function photo(file,demo=false){
    const url=demo?'assets/glenmere.webp':URL.createObjectURL(file)
    try{
      const img=await image(url)
      const visual=inspect(img)
      let text='',failed=false
      if(demo)text='Glenmere\nSingle Malt Whisky\n18 Years Old\nCask 0417\nBottle 027\n46% Vol 700 ml'
      else try{
        const label=visual.labelBox
        if(label){
          const [x,y,w,h]=label
          const crop=[x+.027*w,y+.026*h,.946*w,.951*h]
          text=await recognise(canvasFor(img,1270,crop))
        }
        if(!label||Object.keys(Evidence.extract(text,true).fields).length<2)
          text+='\n'+await recognise(canvasFor(img,1480))
      }catch{failed=true}
      return {...Evidence.extract(text,true),name:demo?'Glenmere · 18':file.name,visual,url,demo,failed,
        whisky:/WHISK[YI]|WHISKEY|SINGLE MALT|BOURBON|威士忌/i.test(text)}
    }catch(e){if(!demo)URL.revokeObjectURL(url);throw e}
  }
  async function pdf(file){
    const api=await import(asset('pdf.min.mjs'))
    api.GlobalWorkerOptions.workerSrc=asset('pdf.worker.min.mjs')
    const task=api.getDocument({data:new Uint8Array(await file.arrayBuffer()),isEvalSupported:false,maxImageSize:16000000,disableFontFace:true})
    task.onPassword=()=>{task.destroy()}
    const lines=[]
    try{
      const doc=await deadline(task.promise,18000)
      let partial=doc.numPages>5
      for(let i=1;i<=Math.min(5,doc.numPages);i++){
        const page=await doc.getPage(i)
        const text=(await page.getTextContent()).items.map(s=>(s.str||'')+(s.hasEOL?'\n':' ')).join('').trim()
        if(text.length>=35)lines.push(text)
        else {
          const c=document.createElement('canvas'),v=page.getViewport({scale:1})
          const viewport=page.getViewport({scale:1700/Math.max(v.width,v.height)})
          c.width=viewport.width;c.height=viewport.height
          await deadline(page.render({canvasContext:c.getContext('2d'),viewport}).promise,20000)
          const scan=await recognise(c)
          if(scan.trim().length<12)partial=true
          lines.push(scan)
        }
        page.cleanup()
      }
      return {lines,partial}
    }finally{await task.destroy()}
  }
  async function documentFile(file){
    let lines=[],partial=false
    try{
      if(/\.pdf$/i.test(file.name))({lines,partial}=await pdf(file))
      else if(/\.(txt|csv)$/i.test(file.name)){const txt=await file.text();partial=txt.length>150000;lines=[txt.slice(0,150000)]}
      else{
        const url=URL.createObjectURL(file)
        try{lines=[await recognise(canvasFor(await image(url),1750))]}finally{URL.revokeObjectURL(url)}
      }
    }catch{return [{name:file.name,fields:{},type:'other',unreadable:true}]}
    return lines.map((text,i)=>{
      const d=Evidence.extract(text)
      return {...d,name:file.name,page:i+1,partial,unreadable:text.trim().length<8||!Object.keys(d.fields).length}
    })
  }
  return {photo,documentFile}
})()
