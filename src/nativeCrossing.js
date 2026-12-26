// Session-only encounter. Midgame owns all movement, companion AI, weapons,
// damage and cooldowns until the cinematic takes over.
import {midgameRooms} from './data/midgame.js';
import {spawn} from './sim/midgame.js';
import {setGateOpen} from "./sim/gates.js";
import {powerReveal,revealAudio,attacker} from './render/powerReveal.js';

const base=midgameRooms.midgame_arena;
export const rooms={lost_crossing:{
  ...base,id:'lost_crossing',name:'The Lost Road',terrain:null,
  bounds:{minX:0,minY:0,maxX:32,maxY:31},
  props:[],obstacles:[],playerStart:{x:15,y:26},
  cast:[{...base.cast[0],x:17,y:27}],
  gates:[{id:"north",x:16,y:9.5,w:9.6,h:1}],
  barriers:[{x:5.6,y:5,w:11.2,h:10},{x:26.4,y:5,w:11.2,h:10},
    {x:3,y:20,w:6,h:22},{x:29,y:20,w:6,h:22}],
  midgame:{...base.midgame,melvin:{...base.midgame.melvin,every:150},maintain}
}};

export function start(s){
  setGateOpen(s,"north",true);
  Object.assign(s.midgame,{phase:'fight',contact:false,next:1});
}
function maintain(s){
  const m=s.midgame,p=s.player;
  // Non-lethal holding action. Only the horde can enter the ward from beyond.
  p.hp=Math.max(3,p.hp);
  p.y=Math.max(22.5,p.y);
  if(!m.contact&&s.events.some(e=>e.type==='hit'&&!e.mg&&(e.ranged||e.dummy===false)))m.contact=true;
  // One scout, a pair, then four and eight. The road gives the later
  // ranks several seconds of travel before they reach the party.
  const arrivals=[1,90,125,235,260,285,310,410,429,448,467,486,505,524,543];
  const i=m.seq;
  if(i<arrivals.length&&m.ticks>=arrivals[i]){
    const e=spawn(s,'swarmer',i===0?15:13+(i*5%7),i===0?19:i<3?15:9);
    e.maxHp=e.hp=4;
  }
  const living=s.enemies.filter(e=>e.hp>0);
  const close=living.filter(e=>Math.hypot(e.x-p.x,e.y-p.y)<5).length;
  // A strong player can clear the first ranks. Refill only empty places.
  if(i>=arrivals.length&&living.length<9&&m.ticks>=m.next){
    spawn(s,'swarmer',13+i*5%7,9);m.next=m.ticks+18;
  }
  m.reveal=m.contact&&m.ticks>=735&&close>=5;
}

export async function prepare(){
  const art={};
  await Promise.all(Object.entries(powerReveal.sources).map(async ([key,path])=>{
    const img=new Image();img.src=new URL(path,new URL('./render/',import.meta.url));
    await img.decode();art[key]=img;
  }));
  return {floor:landscape(art),hood:art.hood};
}

const south=160;
const W=512,H=336+south,{sin,cos,round,PI}=Math;
const sat=n=>Math.max(0,Math.min(1,n));
const ease=n=>sat(n)**2*(3-2*sat(n));
const mix=(x,y,k)=>x+(y-x)*k;
function box(c,x,y,w,h,color){
  c.fillStyle=color;c.fillRect(round(x),round(y),round(w),round(h));
}
function glow(c,x,y,r,color){
  const g=c.createRadialGradient(x,y,0,x,y,r);
  g.addColorStop(0,color);g.addColorStop(1,'#996aff00');
  c.fillStyle=g;c.fillRect(x-r,y-r,r*2,r*2);
}
// Everything stationary (including the long drop and torchlight) is one
// texture. Combat and cutscene sample the very same painted pixels.
function landscape(a){
  const el=document.createElement('canvas');el.width=W;el.height=H;
  const c=el.getContext('2d');c.imageSmoothingEnabled=false;
  box(c,0,0,W,H,'#100c20');
  for(let i=0;i<42;i++)glow(c,i*73%W,i*29%145,44,'#aa80f537');
  for(let i=0;i<500;i++)box(c,i*31%W,i*43%149,1,1,'#c09bf37a');
  for(const side of [-1,1]){
    for(let i=0;i<10;i++){
      const x=256+side*(121+i*15),y=round(48+sin(i*.62)*12+side*19);
      if(i===3||i===7)continue;
      for(let j=4;j>=0;j--)box(c,x,y+j*5,14-j*2,8,['#7c6b95','#514165','#423959','#302344','#201834'][j]);
      if(i%4===1)box(c,x,y-27,7,28,'#635675');
    }
  }
  for(let y=0;y<160;y+=16)for(let x=176;x<336;x+=16){
    c.drawImage(a.tiles,96+(x+y)%32,0,16,16,x,y,16,16);
    box(c,x,y,16,16,'#5d3c8a66');
  }
  for(let y=0;y<150;y+=12)for(const x of [168,333]){
    box(c,x,y,11,12,'#36263f');box(c,x+1,y,9,10,'#827184');box(c,x,y,11,2,'#ccb99e');
    if(y%36===0)box(c,x-1,y,13,6,'#e1c9b0');
  }
  glow(c,256,0,91,'#d198ffdd');
  for(let i=0;i<160;i++)box(c,176+i,17+3*sin(i*.15)+sin(i),1,2,'#f4caff');
  for(let y=144;y<H;y+=16)for(let x=0;x<W;x+=16){
    const tile=((x*5+y*7)/16)%4;
    c.drawImage(a.tiles,(Math.abs(x-248)<32?4+tile%2:tile)*16,0,16,16,x,y,16,16);
  }
  for(let i=0;i<146;i++){
    const x=i%2?429+(i*19)%85:(i*19)%84,y=143+(i*31)%(209+south);
    c.drawImage(a.oak,x-24,y-59);
    c.drawImage(a.fern,x-5,y-8);
  }
  for(const x of [180,326]){
    box(c,x,96,6,55,'#201c2b');
    for(const y of [103,137])box(c,x,y,6,4,'#916a44');
  }
  for(let i=0;i<240;i++)box(c,95+i*47%319,168+i*29%(156+south),2,1,'#ffda8866');
  for(const side of [-1,1]){
    for(let j=0;j<6;j++){
      const x=256+side*(93+j*17)-9;
      for(let i=0;i<6;i++){
        box(c,x,108+i*8,18,8,'#392e40');
        box(c,x+1,108+i*8,16,7,i%2?'#806e72':'#695d6d');
        box(c,x+1,108+i*8,16,1,'#bfa88d');
      }
      if(j%2===0)box(c,x,101,18,9,'#ac988a');
    }
    const x=256+side*87;
    for(let j=0;j<10;j++){
      box(c,x-12,78+j*8,24,8,'#3e3045');box(c,x-11,78+j*8,22,7,j%2?'#98857e':'#867375');
    }
    for(const y of [74,145])box(c,x-15,y,30,9,'#c6b39b');
    glow(c,x,109,29,'#ff9900ec');box(c,x-6,115,12,5,'#3d2524');
    box(c,x-4,103,8,12,'#ff862a');box(c,x-2,100,4,13,'#fff494');
  }
  const shade=c.createRadialGradient(256,260,168,256,260,370);
  shade.addColorStop(0,'#13112b00');shade.addColorStop(1,'#130e28a9');
  box(c,0,0,W,H,shade);
  return el;
}

function path(c,color,width,points){
  c.beginPath();for(const p of points)c.lineTo(...p);
  c.strokeStyle=color;c.lineWidth=width;c.stroke();
}
// Project the doors toward the viewer as the wind pulls them out of
// their recesses. The dark planks and chains remain behind the ward.
function doors(c,t){
  const k=ease((t-13.95)/1.4);
  for(const side of [-1,1]){
    const edge=256+side*76;
    const width=6+70*k;
    const x=edge-side*width;
    for(let j=0;j<10;j++){
      const u=edge-side*width*j/10;
      const h=54+41*Math.sqrt(1-(1-j/10)**2);
      box(c,side<0?u:u-width/10,151-h,width/10+1,h,j%2?'#32293a':'#282333');
      box(c,u,151-h,1,h,'#171421');
      box(c,u,151-h,2,4,'#c69b60');
    }
    for(const y of [109,137]){
      box(c,Math.min(x,edge),y,width,5,'#100f17');
      box(c,Math.min(x,edge),y,width,1,'#907359');
    }
    if(t>=13.42&&t<15.65){
      for(let j=0;j<3;j++){
        const pts=[];
        for(let n=0;n<=64;n++){
          const u=n/64*sat((t-13.42)/.53);
          pts.push([mix(256,x,u)+sin(u*PI)*(side*41+9*sin(u*18-t*18+j*2)),mix(234+south,110,u)]);
        }
        path(c,['#65e4ce','#edfff1','#92deff'][j],1.5,pts);
      }
      glow(c,x,110,19,'#cbfff2');
    }
  }
  if(k>0){
    // Twinned half-arches and raised keystone on the face of the vault.
    for(let j=-15;j<=15;j++){
      const x=256+j*5*k,y=round(99-47*Math.sqrt(1-(j/15)**2));
      box(c,x-3,y-2,6,10,'#352938');
      box(c,x-2,y-2,5,8,j%2?'#927875':'#b19884');
      box(c,x-2,y-2,5,2,'#edd2a7');
    }
    box(c,251,45,10,16,'#c3a683');box(c,252,46,8,3,'#ffdfa4');
  }
  if(k===1){
    for(const side of [-1,1])for(let j=-16;j<=16;j++){
      c.beginPath();c.ellipse(256+j*4,117+side*j*1.7,3,j%2?1:2,.4*side,0,7);
      c.lineWidth=2;c.strokeStyle='#b6a8ae';c.stroke();
    }
    const seal=ease((t-15.35)/.58);
    glow(c,256,108,90-44*seal,'#85fff9');
    c.save();c.translate(256,108);c.scale(seal,seal);
    c.beginPath();c.arc(0,0,30,0,PI*2);c.fillStyle='#153e50';c.fill();
    c.strokeStyle='#ffdb89';c.lineWidth=3;c.stroke();
    for(let i=0;i<2;i++){
      c.rotate(PI);path(c,'#c1fff6',3,[[-22,-4],[-9,-10],[11,-4],[18,-11],[10,-18],[4,-14]]);
    }
    c.restore();
  }
}

// Match the last rendered camera, including follow lag and stage margins.
// Then widen the frame on the same ground plane as the ward forms.
export function framing(view,width,height,t){
  const k=ease((t-5.7)/3.8);
  const scale=mix(view.scale,Math.min(width/W,height/H),k);
  return {scale,x:mix(view.x,(width-W*scale)/2,k),y:mix(view.y,(height-H*scale)/2,k)};
}

export function rescue(state,music,volume,restart,view){
  const sound=revealAudio(music,volume),offset=3.6;
  const marks=[state.player,state.party[0],...state.enemies.filter(e=>e.hp>0).sort((a,b)=>b.y-a.y)]
    .map(p=>[p.x*16,p.y*16]);
  const buffer=document.createElement('canvas');buffer.width=W;buffer.height=H;
  const c=buffer.getContext('2d');c.imageSmoothingEnabled=false;
  function render(out,a,elapsed){
    const t=elapsed+offset,k=ease(elapsed/1.53);
    a.land??=landscape(a);
    c.drawImage(a.land,0,0);
    const pos=(i,x,y)=>[round(mix(marks[i]?.[0]??x,x,k)),round(mix(marks[i]?.[1]??-20,y,k))];
    // Reuse the authored launch times, varied flight and permanent prone poses.
    const wave=Array.from({length:24},(_,i)=>{
      const e=attacker(i,t);
      const targetY=151+(315-e.x)*.78+south*(1-e.flight)**1.35;
      // The rest of the column feeds down the road behind the live ranks.
      const [x,y]=marks[i+2]?pos(i+2,256+e.y-153,targetY):
        [round(256+e.y-153),round(mix(152-(i+2-marks.length)*17,targetY,ease(elapsed/3.7)))];
      return {...e,x,y,i};
    });
    for(const e of [...wave].sort((a,b)=>a.y-b.y)){
      const {x,y,lift,angle,flight,i}=e;
      c.fillStyle='#130f2866';c.beginPath();c.ellipse(x,y,10,3,0,0,7);c.fill();
      c.save();c.translate(x,y-lift-16+12*ease((flight-.68)/.32));c.rotate(angle);
      c.scale(1-.46*ease((flight-.68)/.32),1);
      c.drawImage(a.hood,i<6&&t>5&&t<12?40:0,0,40,40,-16,-16,32,32);c.restore();
    }
    if(t>14)box(c,175,0,162,114,'rgba(12,6,30,'+.6*ease((t-14)/1.35)+')');
    doors(c,t);
    for(let i=0;i<2;i++){
      const [x,y]=pos(i,222+i*68+(i?-1:1)*6*ease((t-16.7)/1.4),south+287-11*ease((t-16.7)/1.4));
      c.drawImage(i?a.melvin:a.jim,k<1?(1+Math.floor(t*10)%4)*24:0,32,24,32,x-12,y-31,24,32);
      if(t>16&&t<18){box(c,x,y-45,3,7,'#fff8a1');box(c,x,y-36,3,2,'#fff8a1');}
    }
    const run=sat((t-4)/2.6);
    const y=round(mix(H+34,258+south,run)+10*ease((t-12)/.2));
    c.save();c.translate(256,y);
    if(t<6.6)c.drawImage(a.pants,(1+Math.floor(t*10)%4)*24,32,24,32,-12,-31,24,32);
    else if(t<16){
      c.rotate(t>13.4&&t<15.4?.07*sin(t*18):0);
      c.drawImage(a.pants,0,32,24,32,-12,-31,24,32);
      for(const side of [-1,1]){
        const reach=side*(10+round(3*sin(7*t)));
        path(c,'#75452b',4,[[side*7,-14],[reach,-20]]);
        glow(c,reach,-21,9,'#afffeb');
      }
    }else{
      c.rotate(.82*ease((t-16)/.7));
      c.drawImage(a.brace,0,0,40,40,-18,-37,40,40);
    }
    c.restore();
    if(t>6.34&&t<12.3){
      const f=Math.floor(t*12)%12,r=ease((t-6.34)/.6)*(1-ease((t-12)/.3));
      c.drawImage(a.dome,f%4*160,Math.floor(f/4)*144,160,144,256-80*r,270+south-72*r,160*r,144*r);
    }
    for(const [i,start] of [5.2,5.59,7.25,7.8,9,9.8].entries()){
      if(t<start||t>start+.32)continue;
      const e=wave[i],x=i%2?284:228,end=south+(i<2?278:220);
      const pts=Array.from({length:17},(_,j)=>[mix(e.x,x,j/16)+(j%16?6*sin(j*18+Math.floor(t*17)):0),mix(e.y-18,end,j/16)]);
      path(c,'#8932df',6,pts);path(c,'#fffaff',2,pts);glow(c,x,end,20,'#eee0ff');
    }
    if(t>10&&t<12.3)glow(c,256,y-28,10+32*ease(t-10),'#c8fff7');
    if(t>=12&&t<12.8){
      c.save();c.translate(256,276+south-(t-12)*1050);c.rotate(-PI/2);
      c.drawImage(a.breaker,Math.floor(t*12)%4*112,0,112,212,-99,-106,112,212);c.restore();
    }
    const {width,height}=out.canvas;
    const camera=framing(view,width,height,t);
    const scale=camera.scale;
    out.imageSmoothingEnabled=false;box(out,0,0,width,height,'#100d19');
    out.drawImage(buffer,camera.x,camera.y,W*scale,H*scale);
  }
  return {scene:{...powerReveal,duration:20-offset,restart,render},
    audio:{...sound,tick(t){if(t+offset>=15.35)setGateOpen(state,"north",false);sound.tick(t+offset);},skip(){setGateOpen(state,"north",false);sound.skip();}}};
}
