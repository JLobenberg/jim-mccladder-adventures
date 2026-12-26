// Disposable crossing rehearsal. The second hood is a non-combatant.
import {rooms as crossing} from './nativeCrossing.js';
import {spawn, retryWave, initMidgame} from './sim/midgame.js';
import {hurtPlayer} from "./sim/damage.js";
export {prepare} from './nativeCrossing.js';

const base=crossing.lost_crossing;
export const rooms={first_cultist:{...base,id:'first_cultist',name:'First Cultist Encounter',
  gates:[],playerStart:{x:16,y:17},midgame:{...base.midgame,hearts:4,melvin:{...base.midgame.melvin,every:900},maintain,unlocks:{}}}};

export function start(s){
  Object.assign(s.midgame,{phase:'fight',next:145,slack:0,turn:0});
  const e=spawn(s,'swarmer',16,12);
  Object.assign(e,{brain:'cultist',armor:.08,poise:true,hp:12,maxHp:12,mg:{move:null}});
}

export function retry(s){
  const slack=Math.min(24,s.midgame.slack+6);
  retryWave(s);
  initMidgame(s);
  start(s);
  s.midgame.slack=slack;
}

// The floor marks and damage use exactly the same finite line segments.
function aim(e,p,fork){
  const angle=Math.atan2(p.y-e.y,p.x-e.x);
  const length=Math.max(6,Math.hypot(p.x-e.x,p.y-e.y)+1);
  return (fork?[0,-.62,.62]:[0]).map((offset,i)=>{
    const dx=Math.cos(angle+offset),dy=Math.sin(angle+offset);
    const from=i?1.55:0;
    const end=Math.min(length,(dx>0?25.8-e.x:e.x-6.2)/(Math.abs(dx)||1e-9),
      (dy>0?20.8-e.y:e.y-10.3)/(Math.abs(dy)||1e-9));
    return {x:e.x+dx*from,y:e.y+dy*from,dx,dy,len:Math.max(0,end-from),delay:i?22:0};
  }).filter(l=>l.len>0);
}

function recover(s,e,broken){
  const m=s.midgame;
  m.route=null;
  m.until=m.ticks+(broken?85:65);
  m.next=m.until+110;
  m.dest=e.x>=16?12.5:19.5;
  e.mg.move=null;e.mode='idle';e.armor=.5;
  s.events.push({type:'mechanism',message:broken?'Cast broken!':'Winded! Strike now!',ms:900});
}

export function maintain(s,firstHit){
  const m=s.midgame,p=s.player,e=s.enemies[0],t=m.ticks;
  // Melvin assists on openings rather than draining the courier during tells.
  if(!m.until || t>=m.until || m.turn%2) s.party[0].cooldown=Math.max(2,s.party[0].cooldown);
  p.y=Math.max(10.6,p.y);
  if(m.phase==='won'||p.defeated)return;
  if(t===8)s.events.push({type:'mechanism',ms:2300,message:m.slack?
    'Sidestep the line. Smack him before the fork fires.':'Jim: HEY! Aren’t you the fella who put me in this place?'});
  if(!e.hp){
    m.route=null;
    m.fell??=t;
    const age=t-m.fell-75;
    if(age<0)return;
    if(!age){
      Object.assign(spawn(s,'swarmer',16,7),{practiceTarget:true,disabled:true});
      s.events.push({type:'mechanism',message:'Melvin: Jim. There’s another one.'});
    }
    s.enemies[1].y=7+Math.min(age,72)/24;
    if(age>=105){m.phase='won';s.events.push({type:'cultistWon'});}
    return;
  }
  if(t===m.next){
    m.turn++;
    m.route={fork:e.hp<=6,fire:t+48+m.slack};
    e.mg.move='arc';e.mode='attack';e.armor=.08;
  }
  const r=m.route;
  if(!r){
    if(m.until && t>=m.until){
      e.armor=.08;
      e.x+=Math.max(-.115,Math.min(.115,m.dest-e.x));
      e.y+=(12-e.y)*.12;
    }
    return;
  }
  r.age=t-r.fire;
  e.t=r.age+48+m.slack;
  if(r.age<=-20)r.lines=aim(e,p,r.fork);
  if(r.fork && r.age>0 && r.age<22 && s.events.slice(firstHit).some(h=>
    h.type==='hit'&&h.id===e.id&&h.dummy===false&&!h.splash&&!h.ranged&&!h.mg)){
    return recover(s,e,true);
  }
  if(r.age===0 || (r.fork&&r.age===22))s.events.push({type:'arcStrike'});
  for(const l of r.lines){
    if(r.hit||r.age<l.delay||r.age>=l.delay+6)continue;
    const x=p.x-l.x,y=p.y-l.y,k=Math.max(0,Math.min(l.len,x*l.dx+y*l.dy));
    if(Math.hypot(x-k*l.dx,y-k*l.dy)<.53)r.hit=hurtPlayer(s,1,e.x,e.y,{blockable:false});
  }
  if(r.age===(r.fork?28:6))recover(s,e,false);
}
