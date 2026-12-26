const {chromium}=require('playwright'),fs=require('fs');
(async()=>{
const b=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--no-sandbox']});
try{
 const p=await b.newPage()
 await require('./lastStand.cjs')(p);await p.goto('http://localhost:50639/README.md')
 await p.evaluate(async()=>{
  const {rescue}=await import('/src/nativeCrossing.js')
  const xy=(x,y)=>({x:x/16,y:y/16,hp:1})
  const state={player:xy(228,427),party:[xy(286,441)],enemies:[[211,411],[254,409],[303,415],[245,381],[191,393],[280,379],[332,396],[317,361],[216,352],[266,346],[249,319],[291,305]].map(q=>xy(...q))}
  const {scene}=rescue(state,{muted:true},0,null,{x:-128,y:-472,scale:2.5})
  const a={}
  await Promise.all(Object.entries(scene.sources).map(async([key,url])=>{let img=a[key]=new Image;img.src=new URL(url,location.origin+'/src/render/');await img.decode()}))
  const cv=document.createElement('canvas');cv.width=1024;cv.height=768;const ctx=cv.getContext('2d')
  window.draw=t=>{scene.render(ctx,a,t);return cv.toDataURL().split(',')[1]}
 })
 for(let i=0;i<151;i++)fs.writeFileSync(__dirname+'/framesStand/'+String(i).padStart(3,'0')+'.png',Buffer.from(await p.evaluate(t=>draw(t),i/30),'base64'))
 for(let i=103;i<673;i++)fs.copyFileSync(__dirname+"/framesWinds/"+String(i).padStart(3,"0")+".png",__dirname+"/framesStand/"+String(i+48).padStart(3,"0")+".png")
}finally{await b.close()}
})()
// Reuse approved frames verbatim from the entrance through the final gate.
