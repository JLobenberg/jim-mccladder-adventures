// Offline still. Run with Node and Playwright from any directory.
const fs=require('fs'),{chromium}=require('playwright');
(async()=>{
const b=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--no-sandbox']});
try{
const p=await b.newPage(),u='art-staging/forgotten-underworks/';
const files=['tiles/terrain','sprites/jack','sprites/melvin','sprites/mr-farty-pants',u+'A-entrances/png/under-monumental-gateway-activated','old-wayroad/props/wayroad-ruined-coaching-inn',u+'B-architecture/png/under-square-column','old-wayroad/props/wayroad-milestone'];
const png=await p.evaluate(async urls=>{
const [tile,jim,mel,fan,gate,inn,col,sign]=await Promise.all(urls.map(async src=>{let a=new Image();a.src=src;await a.decode();return a}));
const canvas=(w,h)=>{const a=document.createElement('canvas');a.width=w;a.height=h;const c=a.getContext('2d');c.imageSmoothingEnabled=false;return c};
const c=canvas(384,216),{sin,cos,floor}=Math;
let seed=73;const r=n=>floor((seed=seed*16807%2147483647)*n/2147483647);
function rect(x,y,w,h,color){c.fillStyle=color;c.fillRect(floor(x),floor(y),w,h)}
function glow(x,y,s,color){let g=c.createRadialGradient(x,y,0,x,y,s);g.addColorStop(0,color);g.addColorStop(1,'#36175400');rect(x-s,y-s,s*2,s*2,g)}
rect(0,0,384,216,'#090719');
for(let i=0;i<80;i++)glow(r(384),r(216),20+r(50),'#64379b44');
for(let i=0;i<240;i++){
 const x=r(384),y=r(216);rect(x,y,1,1,'#d4a7ff68');
 if(i%4===0)for(let j=0;j<36;j++)rect(x+j,y-j*.34+sin(j*.14)*2,1,2+r(3),'#a978ea12');
}
function distant(x,y,w){
 rect(x,y,w,3,'#53336c');rect(x,y+3,w,2,'#352250');
 for(let i=0;i<w;i+=4)rect(x+i,y+5,4,r(18)+2,'#1e1534');
 for(let j=0;j<2;j++){const X=x+6+j*16;rect(X,y-14,3,14,'#422854');rect(X-1,y-16,5,3,'#684477')}
 for(let j=0;j<26;j++)rect(x+15+9*cos(3.14+j*.12),y-13+9*sin(3.14+j*.12),2,2,'#523565');
}
distant(5,31,55);distant(98,52,31);distant(240,22,51);distant(275,187,49);distant(10,200,51);
for(let i=0;i<66;i++){
 const x=r(384),y=r(216),w=2+r(7);
 rect(x,y,w,2,'#694585');rect(x+1,y+2,w-1,2+r(6),'#281937');rect(x+1,y,w-2,1,'#a579b7')
}
// Reusable exposed masonry edges and tapering fractured rock.
function ledge(x,y,w){
 glow(x+w/2,y,w*.68,'#6331a58a');
 for(let i=0;i<w;i+=8){
  let d=22+r(47);rect(x+i,y,8,d,'#150f25');rect(x+i,y,5,d-6,'#241932');
  for(let j=0;j<d-6;j+=6)rect(x+i,y+j,7,5,j<18?'#44334f':j<30?'#342243':'#201831');
  rect(x+i,y,1,17+r(10),'#70517f');rect(x+i,y,7,2,'#8c7090');
  if(r(3)===0)rect(x+i+4,y+7,1,17,'#a65af790')
 }
}
function pave(x,y,w,h){
 for(let j=0;j<h;j+=16)for(let i=0;i<w;i+=16){
  let X=x+i,Y=y+j;
  c.drawImage(tile,96+r(2)*16,0,16,16,X,Y,16,16);
  rect(X,Y,16,16,['#482b54a8','#65416da1','#67445d88','#412c51a8'][r(4)]);
  for(let k=0;k<2;k++){
   const a=X+8*((j/16+k)%2),b=Y+k*8;
   rect(X,b,16,1,'#45364f');rect(a,b,1,8,'#524058');rect(a+1,b+1,7,1,'#bea2a2');
   rect(X+r(12),b+2+r(5),2,1,'#684e6b')
  }
 }
}
function rail(x,y,w,h){
 rect(x-2,y+3,w+4,h+6,'#20172e88');
 for(let i=0;i<w;i+=8)for(let j=0;j<h;j+=8){
  let X=x+i,Y=y+j;rect(X,Y,8,12,'#302437');rect(X,Y,7,10,'#59445b');
  rect(X,Y,7,6,'#9b7980');rect(X,Y,7,1,'#e0b899');rect(X,Y+6,7,1,'#765969')
 }
}
function post(x,y){rect(x-2,y+2,16,15,'#24192d');rect(x,y,12,15,'#6e5666');rect(x+2,y,3,14,'#a98178');rect(x-2,y-4,16,8,'#614859');rect(x-2,y-5,16,6,'#bc9b91');rect(x,y-5,11,1,'#ffdab0')}
function island(x,y,w,h){ledge(x,y+h,w);pave(x,y,w,h);rail(x,y,w,8)}
island(0,82,80,48);island(80,98,16,16);
island(288,88,96,48);island(272,104,16,16);
island(128,48,128,64);island(112,96,16,16);
pave(144,96,96,128);
for(const x of [144,232]){rail(x,102,8,120);for(const y of [104,151,201])post(x-2,y)}
for(const x of [128,240])rail(x,55,16,32);
for(const x of [152,224])for(let j=0;j<120;j+=8)rect(x,100+j,8,7,'#3e234b40');
for(const x of [139,246])glow(x,78,41,'#ab58e78e');
c.drawImage(gate,136,-1);glow(192,63,20,'#ffb73663');
c.drawImage(inn,288,13);c.drawImage(sign,356,107);
c.drawImage(col,10,54);c.drawImage(col,58,69);
for(let j=0;j<13;j++){
 let a=3.14+j*.15,X=46+26*cos(a),Y=63+27*sin(a);
 rect(X-5,Y-5,10,12,'#39293d');rect(X-4,Y-5,9,9,'#84697b');rect(X-4,Y-5,8,2,'#d0a794')
}
for(const [x,y] of [[77,116],[277,115],[117,110],[56,126],[291,131],[127,94],[247,98]]){
 for(let i=0;i<9;i++){const X=x+r(14)-7,Y=y-r(9),w=r(5)+2;rect(X,Y,w,4,'#342438');rect(X,Y,w,2,'#ad8d8a')}
}
for(let i=0;i<45;i++){
 let x=r(2)?96+r(45):244+r(33),y=115+r(100);
 glow(x,y,6,'#a856cd80');rect(x,y,1,2,'#e5b6ff')
}
for(const [a,x,y] of [[mel,172,140],[fan,212,143],[jim,192,161]]){
 rect(x-8,y-4,16,5,'#27152c8c');c.drawImage(a,0,0,24,32,x-12,y-31,24,32)
}
const out=canvas(1536,864);out.drawImage(c.canvas,0,0,1536,864);return out.canvas.toDataURL().split(',')[1]
},files.map(f=>'data:image/png;base64,'+fs.readFileSync(__dirname+'/../../assets/'+f+'.png').toString('base64')));
fs.writeFileSync(__dirname+'/Lost-Roads-Native.png',Buffer.from(png,'base64'))
}finally{await b.close()}
})();
