/* GB Vision / v3. Image-space observations for upright, light-labelled bottles.
   No identity or authenticity inference from geometry. Coordinates are fractions. */
'use strict'
const Vision=(()=>{
 const median=a=>a.length?[...a].sort((x,y)=>x-y)[Math.floor(a.length/2)]:0
 const frac=(a,fn)=>a.filter(fn).length/Math.max(1,a.length)
 function scan({width:w,height:h,data}){
   const stop=(why,more={})=>({why,score:null,marks:[null,null,null,null],...more})
   if(h<220||w<110)return stop('small')
   const at=(x,y)=>4*(Math.min(h-1,Math.max(0,Math.round(y)))*w+Math.min(w-1,Math.max(0,Math.round(x))))
   const lum=(x,y)=>{let i=at(x,y);return (3*data[i]+6*data[i+1]+data[i+2])/10}
   const stripes=[], grays=[]
   // Estimate foreground against both margins on each row. A large block of
   // background or the table's shadow should not count as bottle glass.
   for(let y=0;y<h;y++){
     const bg=[.04,.96].map(a=>[0,1,2].map(c=>median([-2,-1,0,1,2].map(n=>data[at(w*(a+n*.012),y)+c]))))
     let left=w,right=-1,n=0,run=0
     for(let x=0;x<w;x++){
       const k=at(x,y)
       if(!(y%7||x%7))grays.push(lum(x,y))
       const foreground=bg.every(rgb=>Math.abs(data[k]-rgb[0])+Math.abs(data[k+1]-rgb[1])+Math.abs(data[k+2]-rgb[2])>78)
       if(foreground&&data[k+3]>120){
         run++;n++
         if(run>2){left=Math.min(left,x-run+1);right=x}
       }else run=0
     }
     const width=right-left+1
     stripes.push({left,right,y,width,cx:(left+right)/2,ok:width>w*.035&&width<w*.93&&n>width*.12})
   }
   if(frac(grays,g=>g<25)>.9||frac(grays,g=>g>243)>.95)return stop('exposure')
   const good=stripes.filter(r=>r.ok)
   if(good.length<h*.48)return stop('outline')
   const top=good[0].y, bottom=good.at(-1).y, H=bottom-top
   const rows=(a,b)=>good.filter(r=>r.y>=top+a*H&&r.y<top+b*H)
   const body=rows(.41,.87), W=median(body.map(r=>r.width)), X=median(body.map(r=>r.cx))
   const near=r=>Math.abs(r.cx-X)<W*.18
   const neck=rows(.016,.20).filter(near)
   const capW=median(neck.map(r=>r.width))
   if(!capW||H<1.38*W||W<H*.11||neck.length<.088*H||capW>W*.81||capW<W*.12||
      Math.abs(X-w/2)>w*.23||frac(body,r=>near(r)&&Math.abs(r.width-W)<W*.2)<.68)return stop('outline')
   const shoulder=rows(.11,.56).find(r=>near(r)&&r.width>capW+(W-capW)*.32)
   if(!shoulder)return stop('outline')
   const shoulderY=shoulder.y
   let contrast=[]
   for(let y=top+H*.05;y<top+H*.85;y+=3){
     for(let x=X-W*.48;x<X+W*.48;x+=2)contrast.push(Math.abs(lum(x,y)-lum(x+2,y)))
   }
   if(frac(contrast,v=>v>18)<.026)return stop('blur')
   const box=[(X-W/2)/w,top/h,W/w,H/h]
   const cap=rows(.012,Math.min(.125,(shoulderY-top)/H*.56))
   const left=median(cap.map(r=>r.left)),right=median(cap.map(r=>r.right))
   const uniform=frac(cap,r=>Math.max(Math.abs(r.left-left),Math.abs(r.right-right))<=Math.max(2,.061*capW))
   // Centre strip above shoulder. Locate the first sustained amber band,
   // avoiding the foil and avoiding grey glass reflections.
   const amber=y=>{
     const a=[]
     for(let x=X-capW*.31;x<=X+capW*.31;x++){
       let k=at(x,y);const [r,g,b]=[data[k],data[k+1],data[k+2]]
       a.push(r>67&&r-b>49&&r-g>14&&g-b>11)
     }
     return frac(a,Boolean)>.44
   }
   let line=null
   for(let y=Math.round(top+(shoulderY-top)*.41);y<shoulderY+H*.12;y++){
     if(amber(y)&&amber(y+2)&&amber(y+4)&&!amber(y-3)&&!amber(y-6)){line=y;break}
   }
   // Select continuous light paper separated from amber glass.
   let longest=[],streak=[]
   for(let y=Math.round(shoulderY+.02*H);y<top+.92*H;y++){
     const xs=[]
     for(let x=Math.round(X-W*.47);x<=X+W*.47;x++){
       let k=at(x,y)
       if(lum(x,y)>138 && data[k+2]>92 && data[k]-data[k+2]<99)xs.push(x)
     }
     if(xs.length>W*.35)streak.push({y,left:xs[0],right:xs.at(-1)})
     else if(streak.length&&y-streak.at(-1).y>H*.018)streak=[]
     if(streak.length>longest.length)longest=streak.slice()
   }
   const label=longest.length>H*.098?longest:null
   const labelBox=label?[(X-W*.47)/w,label[0].y/h,W*.94/w,(label.at(-1).y-label[0].y)/h]:null
   const medianL=median(longest.map(r=>r.left)),medianR=median(longest.map(r=>r.right))
   const regular=label?frac(label,r=>Math.abs(r.left-medianL)+Math.abs(r.right-medianR)<W*.10):0
   const marks=[top<2?null:uniform>=.94?4:uniform>=.81?3:uniform>=.62?2:1,
     line===null?null:line<shoulderY-H*.02?3:line<=shoulderY?2:line<shoulderY+H*.06?1:0,
     !label?null:regular>.93?2:regular>.75?1:0,
     bottom>=h-1?null:frac(body,r=>near(r)&&Math.abs(r.width-W)<.095*W)>.90?1:0]
   const score=marks.includes(null)?null:marks.reduce((s,n)=>s+n,0)
   return {score,marks,why:score===null?'partial':'',box,labelBox,shoulder:shoulderY/h,line:line&&line/h,
     measured:{capConsistency:Math.round(uniform*100),labelConsistency:label?Math.round(regular*100):null,
       fillOffset:line===null?null:Math.round(100*(shoulderY-line)/H),bodyConsistency:Math.round(frac(body,r=>near(r)&&Math.abs(r.width-W)<.095*W)*100)}}
 }
 return {scan}
})()
if(typeof module!=='undefined')module.exports=Vision
