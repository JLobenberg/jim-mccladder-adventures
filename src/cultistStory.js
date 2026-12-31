// Standalone, walkable storyboard. No story flags, save slots, drops or campaign links.
import { rooms as old } from "./firstCultist.js";
import { startDuel, stepStranger, stepPints, clearPints, chain, burst, onLine, offer, STRANGER } from "./sim/stranger.js";
import { initMidgame, retryWave, spawn } from "./sim/midgame.js";
import { hurtPlayer } from "./sim/damage.js";
import { playlists } from "./data/music.js";
export { strangerCall } from "./sim/stranger.js";
export {cultistVoices as voices} from "./audio/cultistVoices.js";
import { setGateOpen } from "./sim/gates.js";

const base=old.first_cultist;
const w=32,h=34;
const rows=Array.from({length:h},(_,y)=>Array.from({length:w},(_,x)=>
  Math.abs(x-15.5)<2.5 ? "p":"g").join(""));
const standing=[],barriers=[];
function art(path,x,y,size,solid){
  standing.push({id:path+"-"+x+"-"+y,url:"./assets/"+path+".png",x,y,size});
  if(solid)barriers.push({x,y:y-.3,w:solid,h:.7});
}
for(let y=3;y<34;y+=2){
  for(const x of [1,3.5,5.2,27,29,31]){
    art("props/"+((x+y)%3<1?"tree-birch-a":"tree-oak-a"),x,y,[48,64],1.2);
  }
}
for(const y of [24,28,32])for(const x of [10,21.5])art("props/rock-moss-large-a",x,y,[32,24],1);
// The courier encounter faces the same major Road Gate that the approved
// Last Stand film closes. Keep the existing collision/road anchor.
const majorGate={id:"last-stand-major-gate-open",x:16,y:10.05,size:[512,159],roadGate:"open"};
standing.push(majorGate);
art("old-wayroad/props/wayroad-milestone",12.4,24,[24,32],.85);
// Retain every original barrier; only visual wall art is superseded.
for(const x of [5.5,7.5,24.5,26.5])barriers.push({x,y:8.7,w:1.8,h:.7});
for(let y=22;y<34;y+=2)for(const x of [11,20.5])art("props/bush-woodland-a",x,y,[16,16],.65);
barriers.push({x:3,y:17,w:6,h:34},{x:29,y:17,w:6,h:34},{x:16,y:5,w:32,h:10});
export const rooms={first_cultist_story:{
  ...base,id:"first_cultist_story",name:"Old Wayroad · The Stranger",musicPlaylist:playlists.woods,
  terrain:{legend:{g:"grass",p:"path",s:"stone"},rows},standing,barriers,
  bounds:{minX:0,minY:0,maxX:w,maxY:h},playerStart:{x:16,y:30},
  cast:[{...base.cast[0],x:14.5,y:31}],gates:[{id:"duel-exit",x:16,y:21.3,w:20,h:1,customSurface:true}],
  midgame:{...base.midgame,hearts:5,mugTier:2,maintain,unlocks:{},originalStorm:true,rescueOnDepletion},
  conversations:{
    cultist_road_clear:{lines:[{speaker:"Jim",text:"Well that's the last of those miserable bastards. What a pain in the ass that was."}]},
    cultist_meet:{lines:[
      {speaker:"Jim",text:"Hey! Aren't you the fella who put me in this place?"},
      {speaker:"The Hooded Stranger",text:"You should have stayed where you were sent."},
      {speaker:"Jim",text:"I've a few questions for you, lad. Starting with that pint."},
      {speaker:"Melvin",text:"Jim, I don't think he's in a conversational mood."},
      {speaker:"The Hooded Stranger",text:"Then I shall send you back."}
    ]},
    cultist_escape:{lines:[
      {speaker:"Jim",text:"Ah, would you look at the state of me tankard."},
      {speaker:"The Hooded Stranger",text:"All that trouble for me? I'm only an initiate. You've no idea what's coming."},
      {speaker:"Melvin",text:"An initiate? Oh. That is particularly worrying."},
      {speaker:"Jim",text:"Come back here, you miserable coward!"}
    ]}
  }
}};
export async function prepare(){
  const hood=new Image(),depth=new Image(),bridge=new Image(),cliff=new Image(),torches=new Image();
  hood.src="./assets/sprites/opening-stranger.png";
  depth.src="./assets/plot/expanse-void.webp";
  bridge.src="./assets/old-wayroad/tiles/wayroad-bridge-deck.png";
  cliff.src="./assets/plot/power/last-stand/cliffside-source.jpg";
  torches.src="./assets/plot/power/last-stand/torch-reference.jpg";
  await Promise.all([hood.decode(),depth.decode(),bridge.decode(),cliff.decode(),torches.decode()]);
  // Exact approved Last Stand cliff frame and lit pillar cells from the open
  // frame. The open doorway is a separate view into the established Expanse.
  // No character pixels enter the rendered background.
  const gate=majorGate.canvas=document.createElement("canvas");
  gate.width=512;gate.height=159;
  const ctx=gate.getContext("2d");
  ctx.imageSmoothingEnabled=false;
  ctx.scale(512/792,159/246);
  ctx.drawImage(cliff,0,0,792,246);
  ctx.save();
  ctx.beginPath();ctx.moveTo(281,232);
  for(let x=281;x<=511;x++)ctx.lineTo(x,Math.round(137-49*Math.sqrt(Math.max(0,1-((x-396)/115)**2))));
  ctx.lineTo(511,232);ctx.closePath();ctx.clip();
  ctx.drawImage(depth,281,86,230,146);
  for(let row=0;row<8;row++){
    const y=87+row*19,w=48+row*8;
    ctx.drawImage(bridge,396-w/2,y,w/2,19);
    ctx.drawImage(bridge,396,y,w/2,19);
  }
  ctx.restore();
  // Use narrow pillar interiors, never nearby actor pixels.
  ctx.drawImage(torches,366,141,23,50,250,141,23,50);
  ctx.drawImage(torches,635,141,23,50,519,141,23,50);
  return {hood,expanse:true,cultistSelective:true};
}
function position(s,x,y){
  const p=s.player;Object.assign(p,{x,y,prevX:x,prevY:y,vx:0,vy:0,attack:null,dodge:null,queuedAction:null,knockTicks:0});
  s.party.forEach(c=>Object.assign(c,{x:x-1.5,y:y+1,trail:[{x,y}],swing:0,cooldown:0}));
}
export function start(s){
  setGateOpen(s,"duel-exit",true);
  Object.assign(s.midgame,{phase:"road",next:Infinity,slack:0,turn:0});
  const e=spawn(s,"swarmer",16,12);
  Object.assign(e,{id:"road-courier",brain:"cultist",mg:{move:null},hp:12,maxHp:12,armor:.08,lessonFloor:1,poise:true,disabled:true,practiceTarget:true,targetZones:[]});
  for(const [i,kind,x,y] of [[0,"shambler",14,25],[1,"swarmer",18,23.5]]){
    const o=spawn(s,kind,x,y);Object.assign(o,{id:"road-vermin-"+i,hp:3,maxHp:3,sight:8,relentless:false,provoked:false});
  }
  s.player.facing={x:0,y:-1};
  s.fx.length=0;
}
export function beginFight(s,slack=0){
  const entering=s.midgame.phase==="meeting",hp=s.player.hp,fill=s.player.loadout.fill;
  s.enemies=[];s.projectiles=[];s.hazards=[];s.fx=[];
  initMidgame(s);position(s,16,17);clearPints(s);
  const e=spawn(s,"swarmer",16,12);Object.assign(e,{brain:"cultist",mg:{move:null},id:"road-courier"});startDuel(s,e,slack);
  if(entering){s.player.hp=hp;s.player.loadout.fill=fill;}
  s.midgame.phase="fight";
  setGateOpen(s,"duel-exit",false);
}
// Disposable narrative review: seed the same actual escape state as a
// won duel, without simulating or recording a kill, then play the real sequence.
function enterEscape(s){
  const m=s.midgame,e=s.enemies[0],p=s.player;
  if(e){e.hp=1;e.disabled=true;e.practiceTarget=true;e.mode="idle";if(e.mg)e.mg.move=null;}
  m.route=null;m.phase="escape";clearPints(s);m.until=0;if(m.duel)Object.assign(m.duel,{mark:null,pull:false});m.bursts=[];s.projectiles=[];s.hazards=[];p.attack=null;
  s.events.push({type:"cultistEscape"});
}
export function startAfterFight(s){
  beginFight(s);
  s.player.hp=Math.min(2,s.player.maxHp);
  s.player.loadout.fill=Math.floor(s.player.loadout.fill/2);
  enterEscape(s);
}
export function retry(s){
  const slack=Math.min(24,s.midgame.slack+6),road=["road","approach"].includes(s.midgame.phase);
  retryWave(s);if(road){initMidgame(s);start(s);}else beginFight(s,slack);
}
function maintain(s,firstHit){
  const m=s.midgame,e=s.enemies[0],p=s.player;
  if(m.phase==="road"){
    for(const a of s.enemies.filter(a=>a.id.startsWith("road-vermin")&&a.hp>0)){a.x=Math.max(8,Math.min(24,a.x));a.y=Math.max(22,Math.min(30,a.y));}
    if(s.enemies.filter(a=>a.id.startsWith("road-vermin")).every(a=>a.hp<=0)){
      m.phase="road_clear";
    }
    return;
  }
  if(m.phase==="road_clear")return;
  if(m.phase==="approach"){
    if(Math.hypot(p.x-e.x,p.y-e.y)<=4.7){
      m.phase="meeting";
      s.events.push({type:"cultistMeet"});
    }
    return;
  }
  if(m.phase==="quiet"){
    if(m.ticks>=m.quietUntil)(s.room.midgame.originalStorm&&!s.room.rescue?arrive:arriveLegacy)(s);
    return;
  }
  if(m.phase==="escape"||m.phase==="handoff")return;
  if(m.phase==="escalation"){(s.room.midgame.originalStorm&&!s.room.rescue?escalation:legacyEscalation)(s,firstHit);return;}
  if(m.phase==="won"||m.phase==="meeting")return;
  // Cap injury at a genuine survival threshold; damage system never records a kill.
  if((!e || (e.duelPhase===2 && e.hp<=1+1e-6)) && !p.defeated){
    enterEscape(s);return;
  }
  p.y=Math.min(20.65,p.y);
  stepStranger(s,e,firstHit);
}
// The presentation is a durable phase, not a one-frame event. The browser
// can pause, drain cues, or finish multiple simulation ticks in a frame.
export function pendingPresentation(s){
  return ({road_clear:"cultist_road_clear",meeting:"cultist_meet",escape:"cultist_escape",handoff:"last_stand"})[s.midgame?.phase]??null;
}
export function finishRoad(s){
  if(s.midgame.phase!=="road_clear")return false;
  s.midgame.phase="approach";
  s.events.push({type:"mechanism",message:"Road clear · Investigate the gate",ms:3000});
  return true;
}
export function finishEscape(s){
  if(s.midgame.phase!=="escape")return false;
  s.enemies=[];s.hazards=[];s.projectiles=[];
  const m=s.midgame;
  Object.assign(m,{phase:"quiet",quietUntil:m.ticks+125,route:null});
  s.events.push({type:"mechanism",message:"Melvin: ... I think he's gone.",ms:2100});
  return true;
}
function arrive(s){
  const m=s.midgame;
  Object.assign(m,{phase:"escalation",arrival:m.ticks,waveIndex:0,route:null,until:0,duel:null,pints:[],bursts:[],cultistDuels:[]});
  s.player.invuln=Math.max(s.player.invuln,125);
  for(const [i,x,y] of [[0,11,10.7],[1,16,10.7],[2,21,10.7]])addHood(s,x,y,i);
  // Two of the original pints remain. The first clone can call them down.
  const first=m.cultistDuels[0].context;
  for(const x of [12.6,19.4])first.pints.push({id:"left-"+x,x,y:15.4,vx:0,vy:0});
  collectCastEffects(s);
  s.events.push({type:"mechanism",message:"Hooded stranger driven off · Three more approach!",ms:3200});
}

export function guide(s){
  const m=s.midgame;
  if(m.phase==="road")return {stage:"road",key:"road",room:s.room.id,x:16,y:24,label:"Clear the road"};
  if(m.phase==="approach")return {stage:"gate",key:"gate",room:s.room.id,x:16,y:12,label:"Investigate the gate"};
  return null;
}
export const shots={cultist_road_clear:["road-clear"],cultist_meet:["recognition","warning","questions","melvin-wary","sparks"],cultist_escape:["battered","initiate","vanish","aftermath"]};

// Every hood starts with the same HP, ward, three rounds, pint, blink,
// fork and gate-pull rules as the original stranger. Each owns a clock,
// route and pints; only the common player, arena and feedback are shared.
function addHood(s,x,y,i){
  const root=s.midgame,e=spawn(s,"swarmer",x,y);
  const context={ticks:root.ticks,phase:"escalation",independent:true};
  Object.assign(e,{brain:"cultist",mg:{move:null},cultistBoss:true});
  s.midgame=context;
  try {startDuel(s,e,0);} finally{s.midgame=root;}
  context.duel.wait=50+i*23;
  e.cultistContext=context;
  root.cultistDuels.push({enemyId:e.id,context});
  return e;
}
function collectCastEffects(s){
  const m=s.midgame,contexts=m.cultistDuels.map(d=>d.context);
  m.routes=contexts.map(c=>c.route).filter(Boolean);
  m.pints=contexts.flatMap(c=>c.pints);
  m.bursts=contexts.flatMap(c=>c.bursts);
  offer(s);
  m.route=null;
}
function reinforce(s){
  const m=s.midgame;
  if(m.waveIndex)return;
  addHood(s,8,11.4,3);addHood(s,24,11.4,4);
  m.waveIndex=1;m.reinforcedAt=m.ticks;
  s.events.push({type:"mechanism",message:"Two more hooded strangers!",ms:2700});
}
function handoff(s){
  const m=s.midgame,p=s.player;
  if(m.phase!=="escalation"||p.hp!==0)return;
  m.phase="handoff";m.route=null;m.routes=[];m.cultistDuels=[];
  s.hazards=[];s.projectiles=[];clearPints(s);m.bursts=[];
  Object.assign(p,{attack:null,dodge:null,blocking:false,queuedAction:null,defeated:false,invuln:120});
  s.respawnIn=0;
  for(const e of s.enemies){e.disabled=true;e.mg.move=null;e.mode="idle";delete e.cultistContext;}
  s.events.push({type:"cultistHandoff"});
}
// Called at the exact HP-depleting hit. Do not enter the normal death,
// respawn or retry state here. No timeout or one-heart shortcut.
function rescueOnDepletion(s){
  const current=s.midgame,root=current?.root||current;
  if(root?.phase!=="escalation"||s.room.rescue)return false;
  return true;
}
function escalation(s,firstHit){
  const m=s.midgame,p=s.player,age=m.ticks-m.arrival;
  // At one heart bring in the last two before the next vulnerable hit.
  // Otherwise preserve the existing delayed reinforcement beat.
  if(!m.waveIndex&&(age>=270||(p.hp<=1&&age>=125)))reinforce(s);
  if(p.hp===0){reinforce(s);handoff(s);return;}
  m.pullApplied=false;
  if(age<125)return;
  for(const entry of m.cultistDuels){
    if(p.hp===0)break;
    const e=s.enemies.find(a=>a.id===entry.enemyId);
    if(!e||e.hp<=0)continue;
    const c=entry.context;c.ticks=m.ticks;c.root=m;
    s.midgame=c;
    try {stepStranger(s,e,firstHit);} finally{s.midgame=m;delete c.root;}
  }
  if(p.hp===0){reinforce(s);handoff(s);return;}
  collectCastEffects(s);
}

// Claude shares the approach, but deliberately retains the prior encounter balance and timing.
function arriveLegacy(s){
  const m=s.midgame;
  Object.assign(m,{phase:"escalation",arrival:m.ticks,waveIndex:0,nextCast:m.ticks+135,route:null,castCursor:0,until:0,duel:null,pints:[],bursts:[]});
  // Two of his are still standing on the road. The same rule holds for this lot.
  for(const x of [12.6,19.4])m.pints.push({id:"left-"+x,x,y:15.4,vx:0,vy:0});
  s.player.invuln=Math.max(s.player.invuln,125);
  for(const [x,y,hp] of [[11,10.7,8],[16,10.7,10],[21,10.7,8]]) addLegacyHood(s,x,y,hp);
  s.events.push({type:"mechanism",message:"Hooded stranger driven off · Three more approach!",ms:3200});
}
function addLegacyHood(s,x,y,hp){
  const e=spawn(s,"swarmer",x,y);
  Object.assign(e,{hp,maxHp:hp,brain:"cultist",mg:{move:null},armor:.85,poise:true});
  return e;
}
function legacyEscalation(s,firstHit){
  const m=s.midgame,p=s.player,t=m.ticks,age=t-m.arrival;
  const alive=s.enemies.filter(e=>e.hp>0);
  m.bursts=m.bursts.filter(b=>++b.t<16);
  stepPints(s,1/60,alive);
  // All casters move independently, but casts are staggered to preserve dodging lanes.
  if(!m.waveIndex&&(age>=270||(p.hp<=1&&age>=125))){
    addLegacyHood(s,8,11.4,7);addLegacyHood(s,24,11.4,7);
    m.waveIndex=1;m.reinforcedAt=t;
    s.events.push({type:"mechanism",message:"Two more hooded strangers!",ms:2700});
  }
  if(m.waveIndex && ((p.hp<=1&&t-m.reinforcedAt>=45)||age>=960)){
    m.phase="handoff";m.route=null;
    s.hazards=[];s.projectiles=[];clearPints(s);
    p.attack=null;p.invuln=Math.max(p.invuln,120);
    for(const e of alive){e.disabled=true;e.mg.move=null;e.mode="idle";}
    s.events.push({type:"cultistHandoff"});return;
  }
  if(age<125 || p.hp<=1)return;
  for(const e of alive){
    if(m.route?.caster===e.id||e.dazed>t)continue;
    const dx=p.x-e.x,dy=p.y-e.y,d=Math.hypot(dx,dy)||1;
    if(d>3.6){e.x=Math.max(6.5,Math.min(25.5,e.x+.025*dx/d));e.y=Math.max(10.5,Math.min(20.2,e.y+.025*dy/d));}
  }
  const r=m.route;
  if(r){
    const e=alive.find(e=>e.id===r.caster);
    if(!e||!(e.hp>0)||s.events.slice(firstHit).some(h=>h.type==="hit"&&h.id===e.id&&!h.ranged&&!h.splash)){
      if(e){e.mg.move=null;e.mode="idle";}m.route=null;m.nextCast=t+44;return;
    }
    r.age=t-r.fire;e.mg.move="arc";e.mode="attack";e.t=r.age+54;
    r.pint=r.pint&&m.pints.length>0;
    if(r.pint&&r.age<=0)r.lines=chain(e,m.pints);
    else if(r.age<=-22)r.lines=[arcLine(e,p)];
    if(r.age===0){
      s.events.push({type:"arcStrike"});
      if(r.pint)for(const c of burst(s,alive)){
        c.hp=Math.max(0,c.hp-STRANGER.shock);c.hitTick=s.tick;c.dazed=t+120;
        s.events.push({type:"brawl",sound:"stumble"});
      }
    }
    if(r.age>=0&&r.age<6&&!r.hit){
      if(r.lines.some(l=>onLine(p,l)))r.hit=hurtPlayer(s,1,e.x,e.y,{blockable:true,sourceId:e.id});
    }
    if(r.age>=6){e.mg.move=null;e.mode="idle";m.route=null;m.nextCast=t+Math.max(26,70-15*m.waveIndex);}
  }else if(t>=m.nextCast&&alive.length){
    const elig=alive.filter(e=>Math.hypot(e.x-p.x,e.y-p.y)<10&&!(e.dazed>t));
    const e=elig[m.castCursor++%elig.length];
    if(e){
      const pint=m.pints.length>0,wait=pint?84:54;
      m.route={caster:e.id,fire:t+wait,age:-wait,pint,of:wait,lines:pint?chain(e,m.pints):[arcLine(e,p)]};
    }
  }
}
function arcLine(e,p){
  const a=Math.atan2(p.y-e.y,p.x-e.x),dx=Math.cos(a),dy=Math.sin(a);
  return {x:e.x,y:e.y,dx,dy,len:Math.min(10,Math.hypot(p.x-e.x,p.y-e.y)+1.2),delay:0};
}
