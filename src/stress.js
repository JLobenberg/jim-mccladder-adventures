import { midgameRooms } from "./data/midgame.js";
import { spawn, SKILLS } from "./sim/midgame.js";

const sizes = [10,20,40,80];
const kinds = ["swarmer","brewhand","warder","swarmer","lobber","brewhand","swarmer","caller","brewhand","swarmer"];
export function stressRoom(count) {
  const base = midgameRooms.midgame_arena;
  // Leave room for both wider views without changing the formation.
  const shift=o=>({...o,x:o.x+6,y:o.y+3});
  return {...base,
    bounds:{minX:0,minY:1,maxX:40,maxY:25},
    terrain:{...base.terrain,rows:Array(26).fill("s".repeat(40))},
    props:[1,26].flatMap(y=>Array.from({length:40},(_,i)=>({id:"wall-stone-a",x:i+.5,y}))),
    playerStart:shift(base.playerStart),cast:base.cast.map(shift),obstacles:base.obstacles.map(shift),
    id:"stress_arena",name:"Engine Stress Test",midgame:{...base.midgame,
    count:sizes.includes(count)?count:20, maintain:maintainRoster}};
}

// Fixed shuffled grid. Every larger test includes the previous starting posts.
function posts(room) {
  const cells=[];
  for(let y=5.5;y<21;y+=1.5)for(let x=8;x<33;x+=1.5){
    if(Math.hypot(x-20,y-16)<5 || room.obstacles.some(o=>Math.hypot(x-o.x,y-o.y)<1.6))continue;
    cells.push({x,y});
  }
  let seed=457;
  for(let i=cells.length-1;i>0;i--){
    seed=(Math.imul(seed,1664525)+1013904223)>>>0;
    const j=seed%(i+1);
    [cells[i],cells[j]]=[cells[j],cells[i]];
  }
  return cells;
}
export function startStress(s) {
  Object.assign(s.midgame,{phase:"fight",unlocked:[...SKILLS,"finisher"],posts:posts(s.room),cursor:0});
  maintainRoster(s);
}
function maintainRoster(s) {
  const m=s.midgame,p=s.player;
  // Endurance mode keeps hit reactions but restores Jim between hits.
  p.hp=p.maxHp;
  if(s.enemies.length===s.room.midgame.count && s.enemies.every(e=>e.hp>0))return;
  s.enemies=s.enemies.filter(e=>e.hp>0);
  for(let n=0;n<m.posts.length && s.enemies.length<s.room.midgame.count;n++){
    const {x,y}=m.posts[m.cursor++%m.posts.length];
    if(Math.hypot(x-p.x,y-p.y)<4 || s.enemies.some(e=>Math.hypot(x-e.x,y-e.y)<1))continue;
    spawn(s,kinds[m.seq%kinds.length],x,y);
  }
}

export function meter(stage,s,restart,zoom) {
  const box=document.createElement("div"), stats=document.createElement("div");
  box.id="stress-meter";
  box.style.cssText="position:absolute;top:2%;left:50%;transform:translateX(-50%);background:#111e19ea;color:#ffe8ba;font: bold clamp(10px,1.25vw,15px)/1.35 monospace;text-align:center;white-space:nowrap;padding:4px 8px;border:1px solid #bc9954;z-index:8";
  box.append("Crowd ");
  for(const n of sizes){
    const b=document.createElement("button");
    b.textContent=n;
    b.style.cssText="font:inherit;padding:4px 10px;margin:0 2px;border:1px solid #d8ba78;color:"+(n===s.room.midgame.count?"#15211c;background:#ffd982":"#fff0ce;background:#34483d");
    b.onclick=()=>restart(n);
    box.append(b);
  }
  const view=document.createElement("button");
  const views=[["1×",1],["+40% area",Math.sqrt(1.4)],["+40% width",1.4]];
  let mode=0;
  view.style.cssText="font:inherit;padding:4px;color:#ffe8ba;background:#34483d;border:1px solid #d8ba78";
  view.textContent="View 1×";
  view.onclick=()=>{
    mode=(mode+1)%views.length;
    view.textContent="View "+views[mode][0];
    zoom(views[mode][1]);
    samples.length=0;
    stats.textContent="";
    last=0;
  };
  box.append(view,stats);
  stage.append(box);
  let last=0,shown=0;
  const samples=[];
  return (now,paused,sim,draw)=>{
    box.hidden=paused;
    if(paused){last=0;return;}
    if(last && now>last)samples.push([now-last,sim,draw]);
    last=now;
    if(samples.length>180)samples.shift();
    if(!samples.length||now-shown<350)return;
    shown=now;
    const quant=(i,q)=>samples.map(r=>r[i]).sort((a,b)=>a-b)[Math.ceil(q*samples.length)-1].toFixed(1);
    const fps=1000*samples.length/samples.reduce((v,r)=>v+r[0],0);
    const fx=s.fx.length+s.midgame.rings.length+s.midgame.gusts.length;
    stats.style.whiteSpace="pre";
    stats.textContent=`${s.enemies.filter(e=>e.hp>0).length} live · ${s.projectiles.length} shots · ${s.hazards.length} hazards · ${fx} FX\n${fps.toFixed(1)} fps · p50 ${quant(0,.5)} / p95 ${quant(0,.95)} ms\nHP refills · CPU p50 sim ${quant(1,.5)} · draw ${quant(2,.5)} ms`;
  };
}
