// Use the approved renderer and exact sigil statements, without the actors.
const {chromium}=require('playwright'),fs=require('fs');
(async()=>{
 const b=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--no-sandbox']});
 try{
 const p=await b.newPage();
 await require('./storm.cjs')({route:(url,handle)=>p.route(url,route=>handle({fulfill:r=>{
   const mark=r.body.match(/c\.save\(\);c\.translate\(256,108\);c\.scale\(seal,seal\);[^]*?c\.restore\(\);/)[0];
   const body=r.body.replace('const seal=ease((t-15.35)/.58);','if(t===15.36)return;const seal=ease((t-15.35)/.58);')
     +'\nexport {powerReveal,landscape,doors}; export function emblem(c,seal=1){'+mark+'}';
   return route.fulfill({...r,body});
 }}))});
 await p.goto('http://localhost:50639/README.md');
 const files=await p.evaluate(async()=>{
   const {powerReveal,landscape,doors,emblem}=await import('/src/nativeCrossing.js');
   const a={};
   await Promise.all(Object.entries(powerReveal.sources).map(async([key,url])=>{
     const img=a[key]=new Image();img.src=new URL(url,location.origin+'/src/render/');await img.decode();
   }));
   function canvas(w,h){
     const el=document.createElement('canvas');el.width=w;el.height=h;
     const c=el.getContext('2d');c.imageSmoothingEnabled=false;return c;
   }
   const mark=canvas(1024,1024);mark.scale(16,16);mark.translate(-224,-76);emblem(mark);
   const native=canvas(64,64);native.translate(-224,-76);emblem(native);
   const sheet=canvas(2000,1340);
   sheet.fillStyle='#100d19';sheet.fillRect(0,0,2000,1340);
   function label(x,y,s,size=25,color='#ffdb89'){
     sheet.font='bold '+size+'px sans-serif';sheet.fillStyle=color;sheet.fillText(s,x,y);
   }
   label(40,55,'LOST ROADS    /    STONE GATE     +     WIND WARD',34);
   for(const [i,t] of [0,15.36,18].entries()){
     const c=landscape(a).getContext('2d');doors(c,t);
     const x=40+i*648;
     sheet.drawImage(c.canvas,152,0,208,176,x,98,624,528);
     label(x,82,['01   OPEN','02   SLABS SHUT','03   WARD ACTIVE'][i],18,'#c1fff6');
   }
   sheet.drawImage(native.canvas,44,700,576,576);
   sheet.drawImage(mark.canvas,700,700,576,576);
   label(44,677,'NATIVE   /   64 × 64',20);label(700,677,'DIRECT RENDER   /   16×',20);
   label(1340,770,'TWIN CURRENTS',30);
   ['Center   (256, 108)','Radius   30 px   /   stroke   3 px','Opening   152 px   /   two stone leaves','Field   #153E50','Rim   #FFDB89','Currents   #C1FFF6','Halo   #85FFF9','Source   7497d33   /   doors()'].forEach((s,i)=>label(1340,832+53*i,s,23,'#c1fff6'));
   return [mark,sheet].map(c=>c.canvas.toDataURL().split(',')[1]);
 });
 files.forEach((f,i)=>fs.writeFileSync(__dirname+'/'+['Lost-Roads-Seal.png','Lost-Roads-Gate-Reference.png'][i],Buffer.from(f,'base64')));
 }finally{await b.close()}
})();
