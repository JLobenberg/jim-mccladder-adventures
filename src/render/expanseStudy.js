// A title-screen exhibit, not a campaign room. All exploration state dies on Back.
import {roadGate} from "./roadMedallion.js";
const W=840,H=610,VW=384,VH=216;
const path=new Set(), pi=Math.PI, clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
function fill(x,y,w,h){for(let j=y;j<y+h;j++)for(let i=x;i<x+w;i++)path.add(i+','+j);}
fill(6,14,8,6);fill(8,13,4,1);fill(13,16,10,3);fill(22,14,7,8);
fill(24,7,3,8);fill(22,5,7,3);fill(28,16,12,3);fill(39,14,7,7);
fill(40,13,5,1);fill(24,21,3,7);fill(21,28,9,4);fill(29,29,4,2);
const tiles=[...path].map(k=>k.split(',').map(Number)), has=(x,y)=>path.has(x+','+y);
const hash=(x,y,k=0)=>{let a=Math.imul(x+131,374761393)^Math.imul(y+67,668265263)^Math.imul(k+3,14426951);a=Math.imul(a^(a>>>13),1274126177);return (a>>>0)/4294967296;};
const rect=(c,x,y,w,h,col)=>{c.fillStyle=col;c.fillRect(Math.round(x),Math.round(y),w,h);};
function poly(c,pts,col){c.fillStyle=col;c.beginPath();for(const [x,y] of pts)c.lineTo(Math.round(x),Math.round(y));c.closePath();c.fill();}
function light(c,x,y,r,col,to){const g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,col);g.addColorStop(1,to);c.fillStyle=g;c.fillRect(x-r,y-r,2*r,2*r);}
const obstacles=[[101,201,112,45],[634,209,69,46],[374,81,25,14],[344,445,20,18]];
export function canWalk(x,y){return [-4,4].every(dx=>[-2,2].every(dy=>has(Math.floor((x+dx)/16),Math.floor((y+dy)/16))))&&!obstacles.some(([a,b,w,h])=>x>a-3&&x<a+w+3&&y>b-1&&y<b+h+1);}
function distant(c,x,y,w,d){
  poly(c,[[x-w,y],[x,y-6],[x+w,y-2],[x+w*.8,y+6],[x+3,y+d],[x-w*.5,y+d*.55]],'#211b30');
  poly(c,[[x-w,y],[x,y-6],[x+w,y-2],[x+4,y+7]],'#362b45');
  poly(c,[[x+4,y+7],[x+w,y-2],[x+w*.8,y+6],[x+3,y+d]],'#2a2239');
  rect(c,x-3,y-24,5,23,'#332a42');rect(c,x-5,y-25,9,2,'#4c405b');
}
function lamp(c,x,y){
  rect(c,x-3,y-1,7,3,'#302837');rect(c,x,y-16,2,16,'#544251');
  rect(c,x-4,y-21,9,2,'#423542');rect(c,x-3,y-19,7,7,'#504252');
  rect(c,x-1,y-18,3,5,'#fac68b');rect(c,x,y-18,1,3,'#fff3cd');
  light(c,x,y-16,13,'#ffc18d39','#ffc18d00');
}
function bake(a){
 const cv=document.createElement('canvas');cv.width=W;cv.height=H;const c=cv.getContext('2d');c.imageSmoothingEnabled=false;
 rect(c,0,0,W,H,'#100d1b');
 for(const [x,y,r] of [[55,170,162],[270,340,165],[545,70,215],[710,345,150],[310,560,175]])light(c,x,y,r,'#43304f','#23152800');
 // Broken lower strata and masonry get smaller and lower-contrast into the depth.
 for(let i=0;i<54;i++){const x=hash(i,0)*W,y=hash(i,1)*H;distant(c,x,y,5+hash(i,2)*18,10+hash(i,3)*55);}
 for(let i=0;i<550;i++){const x=hash(i,6)*W,y=hash(i,7)*H;rect(c,x,y,1,1,i%6===0?'#685672':'#392d48');}
 // A broken aqueduct crosses the void on another level: shadowed arches, no playable exits.
 for(const [x,y,n] of [[205,138,5],[486,384,6],[49,400,4],[534,119,4]]){
  for(let i=0;i<n;i++){if(i===2)continue;const xx=x+i*17;
   rect(c,xx,y,17,4,'#51435c');rect(c,xx,y+4,17,3,'#302738');
   rect(c,xx,y+7,4,19+i%2*7,'#342a3d');rect(c,xx+4,y+7,2,4,'#3e3147');rect(c,xx+14,y+7,3,4,'#3e3147');
   rect(c,xx+1,y-4,2,4,'#4a3b54');}}
 for(const [i,j] of tiles){let x=i*16,y=(j+1)*16;if(has(i,j+1))continue;
  const bridge=(j===18&&(i>=14&&i<=21||i>=29&&i<=38));
  if(bridge){rect(c,x,y,16,3,'#453b4c');rect(c,x,y+3,16,2,'#786b7b');rect(c,x,y+5,16,4,'#403643');
   rect(c,x,y+9,3,6,'#4b3c4f');rect(c,x+13,y+9,3,6,'#4b3c4f');
   if(i%3===0){rect(c,x+4,y+7,8,27,'#493d4e');rect(c,x+5,y+7,2,28,'#615265');rect(c,x+3,y+32,10,3,'#5c4b5f');poly(c,[[x+4,y+35],[x+11,y+35],[x+8,y+54]],'#33293d');}
  }else{const d=23+hash(i,j)*34;
   poly(c,[[x,y-2],[x+16,y-3],[x+16,y+d*.5],[x+7,y+d],[x,y+d*.65]],'#493c51');
   poly(c,[[x+8,y],[x+16,y-1],[x+16,y+d*.5],[x+7,y+d]],'#312738');
   for(let f=0;f<3;f++){const xx=x+1+f*5,dd=d*(.35+.4*hash(i,j,f));poly(c,[[xx,y+3],[xx+3,y+2],[xx+1,y+dd]],'#69566a');}
  }}
 const palette=['#766c78','#706875','#7c737e','#837986','#726a79','#8b8188'];
 for(const [i,j] of tiles){const x=i*16,y=j*16;
  rect(c,x,y,16,16,'#4a424e');
  for(let r=0;r<3;r++){const yy=y+[0,5,11][r],h=[5,6,5][r],cut=4+Math.floor(hash(i,j,r)*8);
   for(const [dx,w] of [[0,cut],[cut,16-cut]]){
    const tone=palette[Math.floor(hash(i*3+dx,j,r+9)*palette.length)];
    rect(c,x+dx,yy,w-1,h-1,tone);rect(c,x+dx,yy,w-1,1,'#a1969a');if(w>5)rect(c,x+dx+w-3,yy+h-2,2,1,'#625966');}}
  for(const [dx,dy] of [[0,-1],[1,0],[0,1],[-1,0]])if(!has(i+dx,j+dy)){
   const xx=x+(dx===1?13:0),yy=y+(dy===1?13:0);
   rect(c,xx,yy,dx?3:16,dy?3:16,'#514756');rect(c,xx,yy,dx?1:15,dy?1:15,'#baacaa');}
  if(hash(i,j,18)<.15){rect(c,x+6,y+4,1,3,'#514856');rect(c,x+7,y+6,2,1,'#514856');}
 }
 for(const [x,y] of [[214,263],[214,299],[315,263],[315,299],[480,263],[480,299],[598,263],[598,299],[375,164],[427,394],[348,494],[725,295]])lamp(c,x,y);
 c.drawImage(roadGate({width:112,height:96},'closed'),85,127,144,122);
 c.drawImage(a.inn,623,174,90,90);c.drawImage(a.board,699,237,24,18);c.drawImage(a.marker,369,70,24,32);c.drawImage(a.marker,340,436,20,28);
 return cv;
}
const sources={jim:'assets/sprites/jack.png',melvin:'assets/sprites/melvin.png',inn:'assets/old-wayroad/props/wayroad-ruined-coaching-inn.png',board:'assets/old-wayroad/props/wayroad-passenger-timetable.png',marker:'assets/old-wayroad/props/wayroad-milestone.png'};
export function openStudy(close,pad){
 const dialog=document.createElement('dialog');dialog.setAttribute('aria-label','The Expanse — Realm Study');
 dialog.style.cssText='background:#100d1b;border:0;width:100%;height:100%;max-width:none;max-height:none;padding:0;color:#eee2c7;overflow:hidden';
 dialog.innerHTML='<canvas width="384" height="216" tabindex="-1" aria-label="Explore the suspended roads" style="position:absolute;inset:0;margin:auto;width:min(100%,177.77vh);height:auto;image-rendering:pixelated;touch-action:none;"></canvas><div style="position:absolute;left:2%;top:2%;font:600 clamp(12px,2vh,20px) Georgia;text-shadow:1px 2px #110d18;pointer-events:none">The Expanse <small> / Realm Study</small></div><small style="position:absolute;bottom:2%;left:2%;background:#191321c9;color:#e7d5b7;padding:.3em .6em;pointer-events:none">Move: arrows, WASD, stick or drag</small><button style="position:absolute;bottom:2%;right:2%;background:#282334;border:1px solid #b8a081;color:#f5ead4;padding:.45em .9em;cursor:pointer">Back</button>';
 const cv=dialog.querySelector('canvas'),ctx=cv.getContext('2d'),keys=new Set(),a={},button=dialog.querySelector('button');
 const jim={x:163,y:271,dir:3,phase:0},mel={x:150,y:273,dir:3,phase:0},trail=[{...mel}];let frame=0,last=0,field,stick=null,elapsed=0;
 const clear=()=>{keys.clear();stick=null;};
 function exit(){if(!dialog.open)return;cancelAnimationFrame(frame);clear();window.removeEventListener('keydown',key,true);window.removeEventListener('keyup',up,true);window.removeEventListener('blur',clear);dialog.close();dialog.remove();close();}
 function input(code){if(['Escape','b','back'].includes(code))exit();}
 const codes=['KeyW','KeyA','KeyS','KeyD','ArrowLeft','ArrowRight','ArrowDown','ArrowUp','Escape'];
 function key(e){if(codes.includes(e.code)){e.preventDefault();e.stopImmediatePropagation();keys.add(e.code);input(e.code);}}
 function up(e){keys.delete(e.code);}
 function setDir(p,dx,dy){if(dx||dy)p.dir=Math.abs(dx)>Math.abs(dy)?(dx>0?3:2):(dy>0?0:1);}
 function sprite(p,img){ctx.fillStyle='#27212b90';ctx.beginPath();ctx.ellipse(p.x,p.y-1,7,2.5,0,0,2*pi);ctx.fill();
  ctx.drawImage(img,(p.phase?1+Math.floor(p.phase)%4:0)*24,p.dir*32,24,32,Math.round(p.x)-12,Math.round(p.y)-31,24,32);}
 function tick(now){const dt=Math.min(.045,(now-last)/1000);last=now;elapsed+=dt;
  let p=pad?.()||{},dx=Number(keys.has('ArrowRight')||keys.has('KeyD'))-Number(keys.has('ArrowLeft')||keys.has('KeyA'))||(stick?.dx||p.moveX||0),dy=Number(keys.has('ArrowDown')||keys.has('KeyS'))-Number(keys.has('ArrowUp')||keys.has('KeyW'))||(stick?.dy||p.moveY||0);
  if(Math.abs(dx)<.15)dx=0;if(Math.abs(dy)<.15)dy=0;
  const n=Math.max(1,Math.hypot(dx,dy)),old={x:jim.x,y:jim.y};dx*=dt*70/n;dy*=dt*70/n;
  if(canWalk(jim.x+dx,jim.y))jim.x+=dx;if(canWalk(jim.x,jim.y+dy))jim.y+=dy;
  if(Math.hypot(jim.x-old.x,jim.y-old.y)>.01){jim.phase+=dt*8;setDir(jim,dx,dy);if(Math.hypot(jim.x-trail.at(-1).x,jim.y-trail.at(-1).y)>2)trail.push({...jim});}
  else jim.phase=0;
  if(trail.length>8){const dest=trail.shift();setDir(mel,dest.x-mel.x,dest.y-mel.y);Object.assign(mel,{x:dest.x,y:dest.y,phase:mel.phase+dt*8});}else mel.phase=0;
  const cx=Math.round(clamp(jim.x-VW*.47,0,W-VW)),cy=Math.round(clamp(jim.y-VH*.56,0,H-VH));
  ctx.imageSmoothingEnabled=false;ctx.setTransform(1,0,0,1,-cx,-cy);ctx.drawImage(field,cx,cy,VW,VH,cx,cy,VW,VH);
  for(let i=0;i<55;i++){const x=(i*61+7*Math.sin(elapsed*.3+i))%W,y=(i*43+H-(elapsed*(2+i%3))%H)%H;
   if(has(Math.floor(x/16),Math.floor(y/16)))continue;
   rect(ctx,x,y,1,1,i%3?'#8e719e':'#cfb4dc');if(i%5===0)rect(ctx,x,y+2,1,3,'#635174');}
  [jim,mel].sort((a,b)=>a.y-b.y).forEach(s=>sprite(s,s===jim?a.jim:a.melvin));
  cv.dataset.position=Math.round(jim.x)+','+Math.round(jim.y);frame=requestAnimationFrame(tick);
 }
 button.onclick=exit;dialog.oncancel=e=>{e.preventDefault();exit();};document.body.append(dialog);dialog.showModal();cv.focus();
 cv.onpointerdown=e=>{cv.setPointerCapture(e.pointerId);stick={x:e.clientX,y:e.clientY,dx:0,dy:0};};cv.onpointermove=e=>{if(stick){stick.dx=clamp((e.clientX-stick.x)/35,-1,1);stick.dy=clamp((e.clientY-stick.y)/35,-1,1);}};cv.onpointerup=cv.onpointercancel=()=>{stick=null;};
 window.addEventListener('keydown',key,true);window.addEventListener('keyup',up,true);window.addEventListener('blur',clear);
 Promise.all(Object.entries(sources).map(async([k,path])=>{const img=new Image();img.src=new URL('../../'+path,import.meta.url);await img.decode();a[k]=img;})).then(()=>{if(dialog.open){field=bake(a);last=performance.now();frame=requestAnimationFrame(tick);}}).catch(()=>dialog.querySelector('small').textContent='Art unavailable. Use Back to return.');
 return {input,stopSounds:clear,mix:.45};
}
