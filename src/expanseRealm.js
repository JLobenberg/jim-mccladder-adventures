// Disposable native-engine realm exploration. No connections to campaign geography.
import {midgameRooms} from "./data/midgame.js";
import {spawn,retryWave,initMidgame} from "./sim/midgame.js";
import {rayHitsBox} from "./sim/collision.js";
import {activeColliders} from "./sim/gates.js";
import {hurtPlayer} from "./sim/damage.js";
import {capacity} from "./sim/loadout.js";
import {roadGate} from "./render/roadMedallion.js";
export const W=80,H=58;
const network=[
 [5,42,20,54,"platform"],[19,46,35,51,"road"],[34,39,47,54,"platform"],[38,27,44,40,"road"],
 [31,16,51,28,"platform"],[38,9,44,17,"road"],[31,3,52,10,"platform"],
 [50,20,65,25,"road"],[64,15,76,30,"site"],
 [17,20,32,25,"spur"],[15,20,18,24,"spur"],[39,53,43,56,"spur"]
];
export const surface=(x,y)=>network.find(([a,b,c,d])=>x>=a&&x<c&&y>=b&&y<d)?.[4];
export function voidBarriers(){
 const blocks=[], active=new Map();
 for(let y=0;y<H;y++){
  const keys=new Set();let x=0;
  while(x<W){if(surface(x,y)){x++;continue;}const start=x;while(x<W&&!surface(x,y))x++;
   const key=start+":"+x;keys.add(key);
   if(active.has(key)){const b=active.get(key);b.h++;b.y+=.5;}
   else{const b={id:"void-"+start+"-"+y,kind:"void",x:(start+x)/2,y:y+.5,w:x-start,h:1};blocks.push(b);active.set(key,b);}
  }
  for(const key of active.keys())if(!keys.has(key))active.delete(key);
 }
 return blocks;
}
const signs=[
 {id:"arrive",x:10.8,y:49.3,name:"Silent Arch",lines:["The twin currents mark the stone. The arch is silent now.", "Every waystation that looks like home is another place entirely. This one is where we came in."]},
 {id:"ledger",x:45,y:44.1,name:"Freight marker",lines:["Deep grooves in the paving run towards the next causeway.", "A stone marker bears marks for loads and travellers. The names are chipped away."]},
 {id:"break",x:18.5,y:23.4,name:"Broken road",lines:["The old road ends abruptly in the dark.", "Across the gap, a fragment of the milestone still points onwards. There was once a connection here."]},
 {id:"junction",x:48.6,y:17.8,name:"Milestone",lines:["A cluster of worn direction marks. Not one of them agrees on how far away the next road is."]},
 {id:"wayhouse",x:70.2,y:25.8,name:"Old wayhouse",lines:["Rain cannot reach this place, yet the shutters have rotted.", "Someone left a fresh purple thread on the old freight shelf. The silence does not mean the way is abandoned."]},
 {id:"end",x:41,y:8.7,name:"Sealed road gate",lines:["An imposing stone arch with the same twin currents. The seal is cold and solid.", "No passage yet. The far side is a mystery. We can retrace the causeways to the arch we entered through."]}
];
const inspect=signs.map(s=>({id:s.id,x:s.x,y:s.y,w:1,d:.7,dialogue:"ex-"+s.id,prompt:"inspect "+s.name.toLowerCase(),name:s.name}));
const conversations=Object.fromEntries(signs.map(s=>["ex-"+s.id,{lines:s.lines}]));
const placements=[
 {name:"Freight landing",at:[40,48],foes:[["swarmer",39,45,4],["swarmer",43,45,4]]},
 {name:"The old junction",at:[41,24],foes:[["swarmer",35,23,4],["caster",46,21,6]]},
 {name:"The silent gate",at:[41,8],foes:[["swarmer",36,8,5],["swarmer",46,8,5],["caster",41,8.1,8]]}
];
const base=midgameRooms.midgame_arena;
export const rooms={expanse_region:{
 ...base,id:"expanse_region",name:"The Expanse · Old Causeways",terrain:null,
 bounds:{minX:0,minY:0,maxX:W,maxY:H},props:[],obstacles:[],barriers:[...voidBarriers(),{id:"arrival-arch",x:10.8,y:47.45,w:5.1,h:1},{id:"far-arch",x:41,y:6.8,w:7,h:1},{id:"wayhouse-wall",x:69.25,y:22,w:6.2,h:2.5}],gates:[],npcs:[],targets:[],enemies:[],exits:[],
 playerStart:{x:12,y:50},cast:[{...base.cast[0],x:10.6,y:51}],interactables:inspect,conversations,
 musicPlaylist:undefined,midgame:{...base.midgame,hearts:7,mugTier:2,melvin:{...base.midgame.melvin,every:240},unlocks:{},maintain}
}};
export function start(s){
 Object.assign(s.midgame,{phase:"fight",expanseGroups:placements.map(()=>({started:false,cleared:false,ids:[]})),nextCast:95,route:null});
}
export function retry(s){retryWave(s);initMidgame(s);start(s);}
const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
function lineOfSight(s,a,b){
 const d=dist(a,b);return d<.001||!activeColliders(s).some(w=>rayHitsBox(a.x,a.y,(b.x-a.x)/d,(b.y-a.y)/d,w,0,.2,d-.03));
}
function castLine(s,e){
 const p=s.player,d=dist(e,p)||.001,dx=(p.x-e.x)/d,dy=(p.y-e.y)/d;
 let len=Math.min(8.5,d+1);
 for(let k=.3;k<len;k+=.25) if(!surface(e.x+dx*k,e.y+dy*k)){len=k;break;}
 return {x:e.x,y:e.y,dx,dy,len,delay:0};
}
function maintain(s,firstHit){
 const m=s.midgame,p=s.player,t=m.ticks;
 if(p.defeated)return;
 for(let i=0;i<placements.length;i++){
  const site=placements[i],g=m.expanseGroups[i];
  const [x,y]=site.at;
  if(!g.started&&Math.hypot(p.x-x,p.y-y)<7.5&&lineOfSight(s,p,{x,y})){
   g.started=true;
   for(const [kind,ex,ey,hp] of site.foes){
    const e=spawn(s,"swarmer",ex,ey);e.hp=e.maxHp=hp;e.relentless=false;e.provoked=false;e.sight=8;e.speed=2.3;e.expanseRole=kind;
    if(kind==="caster"){e.brain="cultist";e.mg={move:null,scale:1.2};e.armor=1;}
    g.ids.push(e.id);
   }
   s.events.push({type:"mechanism",message:site.name+" · Cultists!",ms:2000});
  }
  if(g.started&&!g.cleared&&g.ids.every(id=>!s.enemies.some(e=>e.id===id&&e.hp>0))){
   g.cleared=true;p.hp=Math.min(p.maxHp,p.hp+2);p.loadout.fill=capacity(p.loadout);s.events.push({type:"mechanism",message:"Road clear · Catch your breath",ms:2200});
  }
 }
 if(m.expanseGroups.every(g=>g.cleared)&&!m.expanseWon){m.expanseWon=true;s.events.push({type:"mechanism",message:"All three crossings are clear. Inspect the sealed gate or return to the entrance.",ms:4000});}
 let r=m.route, caster=r&&s.enemies.find(e=>e.id===r.caster);
 if(r){
  const hit=s.events.slice(firstHit).some(h=>h.type==="hit"&&h.id===r.caster&&!h.ranged);
  if(!caster?.hp||hit||dist(caster,p)>11){if(caster)caster.mg.move=null;m.route=null;m.nextCast=t+105;return;}
  r.age=t-r.fire;
  caster.mg.move="arc";caster.mode="attack";caster.t=48+r.age;
  if(r.age<=-24)r.lines=[castLine(s,caster)];
  if(r.age===0)s.events.push({type:"arcStrike"});
  if(r.age>=0&&r.age<6&&!r.hit){
   const l=r.lines[0],x=p.x-l.x,y=p.y-l.y,k=Math.max(0,Math.min(l.len,x*l.dx+y*l.dy));
   if(Math.hypot(x-k*l.dx,y-k*l.dy)<.55&&lineOfSight(s,caster,p))r.hit=hurtPlayer(s,1,caster.x,caster.y,{blockable:true});
  }
  if(r.age>=6){caster.mg.move=null;caster.mode="idle";m.route=null;m.nextCast=t+120;}
 }else if(t>=m.nextCast){
  caster=s.enemies.find(e=>e.hp>0&&e.brain==="cultist"&&dist(e,p)<8.5&&lineOfSight(s,e,p));
  if(caster)m.route={caster:caster.id,fire:t+48,age:-48,lines:[castLine(s,caster)]};
 }
}
const hash=(x,y,k=0)=>{let a=Math.imul(x+131,374761393)^Math.imul(y+67,668265263)^Math.imul(k+3,14426951);a=Math.imul(a^(a>>>13),1274126177);return(a>>>0)/4294967296;};
const box=(c,x,y,w,h,col)=>{c.fillStyle=col;c.fillRect(Math.round(x),Math.round(y),w,h);};
function poly(c,pts,col){c.fillStyle=col;c.beginPath();for(const [x,y] of pts)c.lineTo(Math.round(x),Math.round(y));c.closePath();c.fill();}
function lamp(c,x,y){box(c,x-3,y-1,7,3,"#423446");box(c,x,y-18,2,18,"#776373");box(c,x-4,y-22,9,2,"#4b3b4c");box(c,x-3,y-20,7,8,"#6f5867");box(c,x-1,y-19,3,6,"#f1c388");box(c,x,y-19,1,4,"#ffecd1");}
function brokenColumn(c,x,y){box(c,x-4,y-3,9,3,"#544853");box(c,x-3,y-17,7,14,"#776974");box(c,x-3,y-17,2,14,"#a39799");box(c,x-4,y-18,9,2,"#a89a9e");}
function bake(a){
 const cv=document.createElement("canvas");cv.width=W*16;cv.height=H*16;const c=cv.getContext("2d");c.imageSmoothingEnabled=false;
 box(c,0,0,cv.width,cv.height,"#100b1c");if(a.bg)c.drawImage(a.bg,0,0,cv.width,cv.height);
 // The giant network extends beneath the raised near layer; each road's visible edge exactly matches its collision bounds.
 for(let y=0;y<H;y++)for(let x=0;x<W;x++)if(surface(x,y)&&!surface(x,y+1)){
  const xx=x*16,yy=(y+1)*16,deep=21+hash(x,y)*31;
  if(surface(x,y)==="road"){box(c,xx,yy,16,4,"#594759");box(c,xx,yy+3,16,2,"#95828e");box(c,xx,yy+5,16,4,"#3c2d47");
   if(x%3===0){box(c,xx+5,yy+9,6,23,"#4d3e56");box(c,xx+5,yy+9,2,26,"#786377");poly(c,[[xx+5,yy+32],[xx+11,yy+32],[xx+9,yy+deep+13]],"#35283f");}}
  else {poly(c,[[xx,yy-1],[xx+16,yy-1],[xx+16,yy+deep*.4],[xx+6,yy+deep],[xx,yy+deep*.52]],"#524059");
    poly(c,[[xx+9,yy],[xx+16,yy],[xx+16,yy+deep*.4],[xx+6,yy+deep]],"#302538");
    box(c,xx+2,yy,2,deep*.45|0,"#786675");}
 }
 // Weathered stone setts vary in size, colour and alignment. Side sites use older large slabs and scattered pale dust.
 const roadColors=["#84757e","#99898c","#9b8c91","#776c7a","#8d7d86","#736270"],siteColors=["#61566a","#766570","#82707a","#685b6b"];
 for(let y=0;y<H;y++)for(let x=0;x<W;x++){const typ=surface(x,y);if(!typ)continue;
  const xx=x*16,yy=y*16,tones=typ==="road"?roadColors:siteColors;
  box(c,xx,yy,16,16,"#493e50");
  const n=typ==="road"?2:1;
  for(let j=0;j<n;j++){
   const h=16/n,cut=5+Math.floor(hash(x,y,j)*7);
   for(const [dx,w] of [[0,cut],[cut,16-cut]]){
    const col=tones[Math.floor(hash(x*3+dx,y,j+8)*tones.length)];box(c,xx+dx+1,yy+j*h+1,w-1,h-1,col);
    box(c,xx+dx+1,yy+j*h+1,w-2,1,typ==="road"?"#b5a4a4":"#95828c");
    if(hash(x,y,j+18)<.24){box(c,xx+dx+3,yy+j*h+3,1,Math.min(3,h-3),"#554854");}
   }
  }
  // Thin raised edging, intermittent chips and blocks; the gap/void is never part of the playable floor.
  for(const [dx,dy] of [[0,-1],[1,0],[0,1],[-1,0]])if(!surface(x+dx,y+dy)){
   const lx=xx+(dx===1?13:0),ly=yy+(dy===1?13:0),w=dx?3:16,h=dy?3:16;
   box(c,lx,ly,w,h,"#574656");box(c,lx,ly,dx?1:15,dy?1:15,"#ae9a9d");if(hash(x,y,22)>.62)box(c,lx+1,ly+1,dx?2:4,dy?2:4,"#716172");
  }
  if(typ==="road"&&hash(x,y,25)<.13){box(c,xx+4,yy+6,1,4,"#4c4250");box(c,xx+5,yy+9,3,1,"#4c4250");}
 }
 for(const [x,y] of [[19,46],[19,50],[26,46],[26,50],[32,46],[32,50],[38,39],[43,39],[38,33],[43,33],[32,26],[50,26],[38,15],[43,15],[38,10],[43,10],[53,20],[53,24],[59,20],[59,24]])lamp(c,x*16+7,y*16+10);
 for(const [x,y] of [[16,22],[17,24],[39,55],[42,55],[45,44],[48,17],[67,17],[74,17],[66,28],[74,28]])brokenColumn(c,x*16+8,y*16+11);
 c.drawImage(roadGate({width:112,height:96},"closed"),(10.8*16)-56,(48*16)-96);
 c.drawImage(roadGate({width:112,height:96},"closed"),(41*16)-74,(7.3*16)-124,148,124);
 c.drawImage(a.inn,66*16,17*16,105,105);c.drawImage(a.marker,44*16+5,43*16-16,24,32);
 c.drawImage(a.marker,48*16,16*16-7,24,32);c.drawImage(a.marker,17*16,21*16-6,24,32);
 // broken fragments continue into the abyss just beyond two dead ends
 for(let j=0;j<3;j++){box(c,(14-j*1.2)*16,22*16+3,8-j,7-j,"#57445b");box(c,(40+j*.4)*16,56*16+j*6,9-j,5,"#4c3b54");}
 return cv;
}
export async function prepare(){
 const assets={};
 await Promise.all(Object.entries({bg:"assets/plot/expanse-void.webp",hood:"assets/sprites/opening-stranger.png",inn:"assets/old-wayroad/props/wayroad-ruined-coaching-inn.png",marker:"assets/old-wayroad/props/wayroad-milestone.png"}).map(async([k,path])=>{
  const img=new Image();img.src=new URL("../"+path,import.meta.url);try{await img.decode();assets[k]=img;}catch(e){if(k!=="bg")throw e;}
 }));
 return {floor:bake(assets),hood:assets.hood,expanse:true};
}
