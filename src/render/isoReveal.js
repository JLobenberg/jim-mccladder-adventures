import {OrthographicCamera,Vector3} from '../../vendor/three.core.js';
import {crossing,update,sat,smooth} from './crossingSim.js';
import {powerReveal,revealAudio} from './powerReveal.js';
import {createSfx,fx} from '../audio/sfx.js';

const W=640,H=360,{sin,cos,PI,round}=Math;
// Orthographic world projection. Cache the static masonry and cliffs once,
// then composite camera-facing pixel cels with a painter's depth queue.
const camera=new OrthographicCamera(-320,320,180,-180,1,3000);
camera.position.set(-800,800,800);
camera.lookAt(0,0,0);camera.updateMatrixWorld();
const point=new Vector3();
function project(x,z,h=0){
  point.set(x,h,z).project(camera);
  return [round(320+point.x*320),round(197-point.y*180)];
}
function line(c,color,w,pts,fill=false){
  c.beginPath();for(const p of pts)c.lineTo(...p);
  if(fill){c.fillStyle=color;c.fill();}else{c.strokeStyle=color;c.lineWidth=w;c.stroke();}
}
function plane(c,color,...vertices){line(c,color,1,vertices.map(p=>project(...p)),true);}
function block(c,x,z,y,w,d,h,top,left='#504254',front='#332940'){
  plane(c,left,[x,z,y],[x,z+d,y],[x,z+d,y+h],[x,z,y+h]);
  plane(c,front,[x,z+d,y],[x+w,z+d,y],[x+w,z+d,y+h],[x,z+d,y+h]);
  plane(c,top,[x,z,y+h],[x+w,z,y+h],[x+w,z+d,y+h],[x,z+d,y+h]);
}
function glow(c,x,y,r,color){
  const g=c.createRadialGradient(x,y,0,x,y,r);
  g.addColorStop(0,color);g.addColorStop(1,'#a682ff00');
  c.fillStyle=g;c.fillRect(x-r,y-r,r*2,r*2);
}
function landscape(a){
  const canvas=document.createElement('canvas');canvas.width=W;canvas.height=H;
  const c=canvas.getContext('2d');c.imageSmoothingEnabled=false;
  let seed=3857;
  const rnd=()=>((seed=seed*16807%2147483647)/2147483647);
  c.fillStyle='#110d20';c.fillRect(0,0,W,H);
  for(let i=0;i<80;i++)glow(c,rnd()*W,rnd()*H,12+rnd()*79,'#9469c331');
  for(let i=0;i<520;i++){
    c.fillStyle=i%3?'#ead5ff5a':'#cf92ff99';c.fillRect(rnd()*W,rnd()*H,1,1);
  }
  for(const [x,z,n] of [[65,-258,9],[252,-211,5],[240,145,9],[153,252,4],[350,48,4],[56,-150,3]]){
    for(let j=0;j<n;j++){
      const u=x+j*16;
      block(c,u,z,-22-rnd()*45,15,28,18,'#5a4673');
      block(c,u,z,-10,16,28,9,'#80658c','#584169','#382a4c');
      if(j%3===0)block(c,u,z,0,7,8,13+rnd()*32,'#b798bc');
    }
  }
  // Arch spandrels deepen toward the piers, leaving open space below.
  for(let x=0;x<330;x+=5){
    const v=(x%60-30)/30,h=15+42*(1-Math.sqrt(1-v*v));
    block(c,x,54,-h,5,11,h,'#827483','#5d4c63','#43354e');
    block(c,x,55,-h,5,12,6,'#b29b9c','#796071','#977f8a');
    if(x%60===0)block(c,x-6,50,-240,14,17,240,'#a18981');
  }
  for(let i=0;i<5;i++){
    const x=60*i;
    for(let y=-24;y>-212;y-=9)block(c,x-7,51,y,15,17,8,'#736078','#504154','#42394c');
    block(c,x-9,49,-23,19,21,6,'#ac918f','#685368','#624f65');
  }
  for(let z=-65;z<65;z+=10)for(let x=0;x<340;x+=16){
    const u=x+(z%20===5?0:-8);
    plane(c,['#a79992','#847982','#99898a','#b1a198'][Math.floor(rnd()*4)],
      [u,z],[u+15,z],[u+15,z+9],[u,z+9]);
  }
  for(const z of [-68,63])for(let x=0;x<340;x+=10){
    block(c,x,z,0,10,6,6,'#bcaaa3','#7b676c','#645668');
    if(x%40===0)block(c,x,z,6,9,7,7,'#e2c59a');
  }
  for(let z=-480;z<480;z+=12){
    const x=Math.floor(rnd()*11);
    block(c,x-22,z,-180,22,12,179,'#526638','#413a40','#34283b');
    for(let i=0;i<6;i++)block(c,x-10,z,-10-i*10,10,12,10,'#776b61','#403343',['#605360','#423543','#231d2c'][Math.floor(i/2)]);
  }
  c.save();c.translate(...project(0,0));c.transform(.7072,-.40825,.7072,.40825,0,0);
  for(let x=-512;x<0;x+=16)for(let z=-480;z<480;z+=16){
    const road=Math.abs(z+8)<32;
    c.drawImage(a.tiles,16*((road?6:0)+Math.floor(rnd()*(road?2:4))),0,16,16,x,z,17,17);
    c.fillStyle=road?'#c597593d':'#8daf203f';c.fillRect(x,z,17,17);
  }
  c.restore();
  for(let i=0;i<460;i++){
    const x=-rnd()*400,z=(i%2?1:-1)*(39+rnd()*240);
    const [u,v]=project(x,z);
    c.fillStyle=['#ffd284','#b1d955','#fad1e4','#39562c'][i%4];c.fillRect(u,v,2,2);
    if(Math.abs(z)>125&&i%5===0)c.drawImage(a.fern,u-7,v-12);
  }
  for(let i=0;i<60;i++){
    const [u,v]=project(-rnd()*330,-135-rnd()*165);
    c.drawImage(a.oak,u-24,v-58);
  }
  for(let i=0;i<34;i++){
    const x=-rnd()*365,z=155+rnd()*125;
    const [u,v]=project(x,z);
    c.drawImage(a.oak,u-24,v-58);
  }
  for(let i=0;i<100;i++){
    const [u,v]=project(-rnd()*380,(i%2?1:-1)*(96+rnd()*39));
    if(i%7===0)c.drawImage(a.rock,u-8,v-10,19,14);
    else c.drawImage(a.fern,u-5,v-5,11,9);
  }
  const shade=c.createRadialGradient(306,177,60,306,177,364);
  shade.addColorStop(0,'#17112800');shade.addColorStop(1,'#150d296e');
  c.fillStyle=shade;c.fillRect(0,0,W,H);
  return canvas;
}
function gate(c,t){
  // John's Tragedy (ward.webp and gale.webp): round masonry portal,
  // ironbound dark doors, paired fires and the historical gold seal.
  const k=smooth((t-13.53)/1.82),q=k*PI/2;
  for(const side of [-1,1]){
    const door=(u,h)=>project(u*cos(q),side*(65-u*sin(q)),h);
    for(let i=0;i<13;i++){
      const u=i*5,h=39+51*Math.sqrt(1-((62.5-u)/65)**2);
      line(c,['#292437','#30293a','#211d2a'][i%3],1,
        [door(u,0),door(u+5,0),door(u+5,h),door(u,h)],true);
      line(c,'#171427',1,[door(u,0),door(u,h)]);
    }
    for(const h of [8,36]){
      line(c,'#100f1c',5,[door(0,h),door(56,h)]);
      line(c,'#65586a',1,[door(0,h+2),door(56,h+2)]);
      for(let u=6;u<56;u+=12){c.fillStyle='#c69858';c.fillRect(...door(u,h),2,2);}
    }
  }
  // Each voussoir spans the full thickness of the vault.
  const ring=(x,r,theta)=>[x,r*cos(theta),39+r*.79*sin(theta)];
  for(let i=0;i<21;i++){
    const lo=i*PI/21,hi=(i+1)*PI/21;
    const r=i===10?91:85;
    for(const radius of [65,r]){
      plane(c,radius===65?'#483746':'#a7948a',ring(-14,radius,lo),ring(13,radius,lo),ring(13,radius,hi),ring(-14,radius,hi));
    }
  }
  for(let i=0;i<21;i++){
    const lo=i*PI/21,hi=(i+1)*PI/21,r=i===10?91:85;
    const face=[ring(-14,65,lo),ring(-14,65,hi),ring(-14,r,hi),ring(-14,r,lo)];
    plane(c,['#736075','#93818a','#897374','#ae9888'][i%4],...face);
    line(c,'#362938',1,[...face,face[0]].map(p=>project(...p)));
    line(c,'#e5c899',1,face.slice(2).map(p=>project(...p)));
  }
  for(const side of [-1,1]){
    const z=side*75;
    for(let j=0;j<5;j++){
      block(c,-14,z-10,j*8,27,20,8,'#b8a393',j%2?'#806971':'#927e73','#554458');
    }
    for(const h of [0,38])block(c,-17,z-12,h,33,24,5,'#d6af86','#b38c66','#715352');
    const [x,y]=project(-21,z,36);
    line(c,'#251b24',4,[[x,y+14],[x,y-4]]);
    line(c,'#493442',4,[[x-6,y],[x+6,y]]);
    glow(c,x,y-6,27,'#ff9314e0');
    for(let i=-4;i<=4;i+=2){
      line(c,'#fe7512',3,[[x+i,y-1],[x+i-1,y-12+Math.abs(i)+2*sin(i+t*25)]]);
      line(c,'#fff4a6',2,[[x+i,y-2],[x+i,y-7+Math.abs(i)]]);
    }
  }
  if(k>.97){
    c.save();c.globalAlpha=sat((k-.97)/.03);
    c.translate(...project(-4,0));c.transform(.707,.408,0,.816,0,0);
    for(const side of [-1,1]){
      for(let i=-9;i<=9;i++){
        c.beginPath();c.ellipse(i*5,-36+side*i*2.1,4.4,i%2?1.4:2.5,side*.45,0,7);
        c.strokeStyle='#0c0b16';c.lineWidth=3;c.stroke();
        c.strokeStyle='#c1bacc';c.lineWidth=1.3;c.stroke();
      }
    }
    c.beginPath();c.arc(0,-65,19,0,7);c.fillStyle='#211e30';c.fill();
    c.strokeStyle='#a67c47';c.lineWidth=2;c.stroke();
    const gold=[];
    for(let i=0;i<74;i++)gold.push([i*.21*cos(i*.2),-65+i*.21*sin(i*.2)]);
    line(c,'#ffca76',3,gold);c.restore();
  }
}
function paint(c,a,s){
  const t=s.film||0, clock=s.time;
  c.drawImage(a.land,0,0);
  for(let i=0;i<13;i++)glow(c,365+22*i+18*sin(clock+i),275+35*sin(i*5+clock*.3),55,'#bea6ed26');
  if(t<15.35){
    const [x,y]=project(218,0);
    glow(c,x,y,84,'#ca62ffbb');
    for(let i=0;i<3;i++){
      const pts=[];
      for(let z=-65;z<=65;z+=4)pts.push(project(218+4*sin(z*.2+i+clock*4),z,5+44*cos(z/42)));
      line(c,i?'#e7acff':'#ab4cff',i?1:4,pts);
    }
  }
  const queue=[];
  function draw(p,fn){
    queue.push([p.z-p.x+(p.x<0?120:-120),()=>{
      c.save();c.translate(...project(p.x,p.z));
      c.fillStyle='#1a0a2780';c.beginPath();c.ellipse(0,0,p.fall?16:10,5,0,0,7);c.fill();
      if(p.hit>0)c.filter='brightness(2)';
      fn();c.restore();
    }]);
  }
  queue.push([0,()=>gate(c,t)]);
  for(const e of s.foes){
    if(clock<e.delay)continue;
    draw(e,()=>{
      c.translate(0,-14-e.lift);c.rotate(e.angle);
      if(e.fall)c.scale(1-.24*e.fall,1);
      c.drawImage(a.hood,e.attack>.86||t>5&&t<12?40:0,0,40,40,-18,-20+(e.walk!==e.old?round(2*sin(e.walk)):0),36,36);
    });
  }
  function hero(p,img){
    const face=Math.abs(p.dx+p.dz)>.57*Math.abs(p.dz-p.dx)?p.dx+p.dz>0?3:2:p.dz>p.dx?0:1;
    c.drawImage(img,p.walk!==p.old?(1+Math.floor(p.walk)%4)*24:0,face*32,24,32,-12,-31,24,32);
  }
  draw(s.jim,()=>{
    hero(s.jim,a.jim);
    if(s.cool>.08){
      const j=s.jim,q=Math.atan2((j.dz-j.dx)*.577,j.dx+j.dz);
      const end=q+(.23-s.cool)*9;
      c.strokeStyle='#ffed9a';c.lineWidth=2;c.beginPath();c.arc(0,-12,24,end-1,end);c.stroke();
      c.drawImage(a.mug,round(21*cos(end))-6,round(21*sin(end))-18,14,14);
    }
  });
  draw(s.mel,()=>hero(s.mel,a.melvin));
  if(s.assist>.93){
    line(c,'#dbff99',2,[project(s.mel.x,s.mel.z,17),project(s.target.x,s.target.z,15)]);
  }
  const f={x:-335+249*sat((t-5.1)/2.08),z:-23,dx:1,dz:0,walk:t*12};
  const hand=project(f.x+14,f.z,19);
  if(t>5.1)draw(f,()=>{
    if(t<7.18)hero(f,a.pants);
    else{
      c.rotate(t>16?-.52*smooth(t-16):t>13&&t<15.35?-.15+.06*sin(25*t):0);
      c.drawImage(a.brace,(t>16?0:t>10&&t<12?40:80),0,40,40,-17,-37,40,40);
    }
  });
  queue.sort((a,b)=>a[0]-b[0]).forEach(item=>item[1]());
  const [cx,cy]=project(-124,0,14);
  if(t>6.4&&t<12.4){
    const k=smooth((t-6.4)*2)*(1-smooth((t-12)*2.5)),frame=Math.floor(t*12)%12;
    c.drawImage(a.dome,frame%4*160,Math.floor(frame/4)*144,160,144,cx-79*k,cy-83*k,158*k,142*k);
  }
  for(const [i,time] of [5.2,5.59,7.25,7.8,9,9.8].entries()){
    if(t<time||t>time+.27)continue;
    const e=s.foes[8+i],p=i%2?s.jim:s.mel,[x,y]=project(e.x,e.z,22);
    const [u,v]=time<6?project(p.x,p.z,19):[cx+47+i*3,cy-48+i*4];
    const pts=Array.from({length:17},(_,j)=>[x+(u-x)*j/16,y+(v-y)*j/16+(j%16?6*sin(j*13+clock*45):0)]);
    line(c,'#8438df',5,pts);line(c,'#faf6ff',2,pts);glow(c,u,v,27,'#fbf4ff');
  }
  if(t>10&&t<15.5)glow(c,...hand,12+22*smooth(t-10),'#ceffed');
  if(t>=12&&t<13.16){
    const [x,y]=project(-90+(t-12)*540,0,18);
    c.save();c.translate(x,y);c.rotate(-PI/6);c.globalAlpha=sat((13.16-t)*3);
    c.drawImage(a.breaker,Math.floor(t*12)%4*112,0,112,212,-99,-89,112,178);c.restore();
  }
  if(t>13.45&&t<15.55)for(const side of [-1,1]){
    const q=smooth((t-13.53)/1.82)*PI/2;
    const [x,y]=project(60*cos(q),side*(65-60*sin(q)),27);
    for(let k=0;k<3;k++){
      const pts=[];
      for(let j=0;j<=80;j++){
        const u=j/80;
        pts.push([hand[0]+(x-hand[0])*u,hand[1]+(y-hand[1])*u+sin(u*PI)*(side*20+8*cos(16*u-t*21+k*2.1))]);
      }
      line(c,['#6ffbc8','#fffcd7','#8feafc'][k],1.5,pts);
    }
  }
  if(t>=15.35){
    const [x,y]=project(-5,0,26);
    glow(c,x,y,38+60*(1-smooth((t-15.35)*2)),'#70ffe9');
    c.save();c.translate(x,y);c.transform(.68,.39,0,.75,0,0);
    c.strokeStyle='#ffe78f';c.lineWidth=2;c.beginPath();c.arc(0,0,20,0,7);c.stroke();
    for(let i=0;i<2;i++){
      c.rotate(PI);line(c,'#fff8c4',2,[[-15,-2],[-4,-6],[7,-3],[13,-7],[8,-12],[4,-10]]);
    }
    c.restore();
  }
}

export function openCrossing(close,pad,music,volume){
  const dialog=document.createElement('dialog');
  dialog.setAttribute('aria-label','Lost Roads · Isometric Reveal Test');
  dialog.style.cssText='background:#100b19;border:none;width:100%;height:100%;max-width:none;max-height:none;padding:0;color:#fff6ce';
  dialog.innerHTML='<canvas width="640" height="360" style="position:absolute;inset:0;margin:auto;width:min(100vw,177.77vh);height:auto;image-rendering:pixelated"></canvas><div style="position:absolute;top:2%;left:2%;background:#150e20db;padding:.5em;font:bold clamp(12px,2vh,20px) Georgia">Loading the crossing…</div><footer style="position:absolute;bottom:2%;right:2%"><button>Replay</button> <button>Back</button></footer>';
  const canvas=dialog.querySelector('canvas'),c=canvas.getContext('2d'),label=dialog.querySelector('div');
  c.imageSmoothingEnabled=false;
  const [reset,back]=dialog.querySelectorAll('button');
  for(const b of [reset,back])b.style.cssText='background:#211727dc;border:1px solid #dfbd80;color:#ffedc6;padding:.45em 1em;font:bold 16px Georgia;cursor:pointer';
  const sound=revealAudio(music,volume);
  const combat=createSfx({volume,isMuted:()=>music.muted,isHidden:()=>document.hidden,
    sounds:{swing:fx('tankard-swing'),hit:fx('tankard-light-hit','impact')}});
  const keys=new Set(),a={};
  let frame,s=crossing(),last=0;
  function stopSounds(){sound.stop();combat.stop();keys.clear();}
  function exit(){
    if(!dialog.open)return;
    cancelAnimationFrame(frame);stopSounds();
    window.removeEventListener('keydown',down,true);window.removeEventListener('keyup',up,true);
    window.removeEventListener('blur',stopSounds);dialog.close();dialog.remove();close();
  }
  function replay(){stopSounds();sound.play();s=crossing();canvas.focus();}
  function input(code){
    if(['Escape','b','back'].includes(code))exit();
    else if(['KeyR','start'].includes(code)||s.film===20&&['a','Enter'].includes(code))replay();
    else if(code==='KeyO'){sound.mute();combat.stop();}
  }
  function down(e){
    if(!['KeyW','KeyS','KeyA','KeyD','KeyZ','Space','ArrowLeft','ArrowRight','ArrowUp','ArrowDown','KeyR','Escape','KeyO'].includes(e.code))return;
    e.stopImmediatePropagation();e.preventDefault();keys.add(e.code);if(!e.repeat)input(e.code);
  }
  function up(e){keys.delete(e.code);}
  function tick(now){
    let dt=Math.min(.08,(now-last)/1000);last=now;
    if(!document.hidden){
      const p=pad()||{},held=(a,b)=>Number(keys.has(a)||keys.has(b));
      const intent={moveX:held('KeyD','ArrowRight')-held('KeyA','ArrowLeft')||p.moveX,
        moveY:held('KeyS','ArrowDown')-held('KeyW','ArrowUp')||p.moveY,attack:held('KeyZ','Space')||p.attack};
      while(dt>0){update(s,Math.min(dt,1/60),intent,name=>combat.play(name));dt-=1/60;}
      if(s.film!==null)sound.tick(s.film);
      paint(c,a,s);
      canvas.dataset.phase=s.film===20?'end':s.film===null?'fight':'reveal';
      canvas.dataset.position=[round(s.jim.x),round(s.jim.z)];canvas.dataset.hits=s.hits;
      label.textContent=s.film===null?'Move · WASD / stick     Smack · Z / west button     '+(s.hits?'Hold the crossing':'Land a hit'):s.film===20?'Sealed for now · R / confirm to replay':'';
      label.hidden=!label.textContent;
    }
    frame=requestAnimationFrame(tick);
  }
  reset.onclick=replay;back.onclick=exit;dialog.oncancel=exit;
  document.body.append(dialog);dialog.showModal();canvas.tabIndex=-1;canvas.focus();
  window.addEventListener('keydown',down,true);window.addEventListener('keyup',up,true);window.addEventListener('blur',stopSounds);
  Promise.all(Object.entries(powerReveal.sources).map(async ([key,path])=>{
    const img=a[key]=new Image();img.src=new URL(path,import.meta.url);await img.decode();
  })).then(()=>{
    if(!dialog.open)return;
    a.land=landscape(a);last=performance.now();frame=requestAnimationFrame(tick);
  }).catch(()=>{label.textContent='Crossing unavailable · return with Back';});
  return {input,stopSounds};
}
