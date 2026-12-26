// Disposable crossing rehearsal. The second hood is a non-combatant.
import {rooms as crossing} from './nativeCrossing.js';
import {spawn} from './sim/midgame.js';
import {addHazard} from './sim/hazards.js';
export {prepare} from './nativeCrossing.js';

const base=crossing.lost_crossing;
export const rooms={first_cultist:{...base,id:'first_cultist',name:'First Cultist Encounter',
  gates:[],playerStart:{x:16,y:17},midgame:{...base.midgame,hearts:4,maintain,unlocks:{}}}};

export function start(s){
  Object.assign(s.midgame,{phase:'fight',next:125,turn:0});
  const e=spawn(s,'swarmer',16,12);
  Object.assign(e,{brain:'cultist',poise:true,hp:12,maxHp:12,mg:{move:null}});
}

function mark(s,x,y,delay,r){
  addHazard(s,x,y,{delay,r,life:10,damage:1});
  s.hazards.at(-1).source={kind:'arc'};
}

function maintain(s){
  const m=s.midgame,p=s.player,e=s.enemies[0];
  p.y=Math.max(10.6,p.y);
  if(m.phase==='won'||p.defeated)return;
  if(m.ticks===8)s.events.push({type:'mechanism',ms:2350,message:'Jim: HEY! Aren’t you the fella who put me in this place?'});
  if(!e.hp){
    if(!m.arrival){
      s.hazards.length=0;
      m.arrival=m.ticks;
      const next=spawn(s,'swarmer',16,7);
      Object.assign(next,{practiceTarget:true,disabled:true});
      s.events.push({type:'mechanism',message:'Melvin: Jim. There’s another one.'});
    }
    const age=m.ticks-m.arrival;
    s.enemies[1].y=7+Math.min(age,72)/24;
    if(age>=105){m.phase='won';s.events.push({type:'cultistWon'});}
    return;
  }
  // Lock the targets at the tell. Alternate a lane and three timed bursts.
  if(m.ticks===m.next){
    const burst=m.turn++%2;
    const dx=p.x-e.x,dy=p.y-e.y,d=Math.hypot(dx,dy)||1;
    if(burst){
      for(const i of [0,-1,1])mark(s,p.x+i*dy/d*2,p.y-i*dx/d*2,44+(i+1)*9,1.22);
    }else{
      for(let i=0;i<=Math.ceil(d);i++){
        const k=i/Math.ceil(d);
        mark(s,e.x+dx*k,e.y+dy*k,48,.86);
      }
    }
    m.rest=m.ticks+(burst?72:58);
    m.next=m.rest+82;
  }
  const casting=s.hazards.length>0;
  e.mg.move=casting?'arc':null;
  e.mode=casting?'attack':'idle';
  e.t=casting?s.hazards[0].t:0;
  const counter=m.rest && m.ticks<m.rest+60;
  e.armor=casting ? .35 : counter ? 1.75 : .75;
  if(m.ticks===m.rest)s.events.push({type:'mechanism',message:'Winded! Strike now!',ms:950});
  if(s.hazards.some(h=>h.t===h.delay))s.events.push({type:'arcStrike'});
}
