// A stamp keeps the position it was aimed at. Its red warning, damage and
// seal contact all use the same hazard, including during the abbey lesson.
import { addHazard } from "./hazards.js";
import { insideRect } from "./freight.js";

const tell=(state,message)=>state.events.push({type:"mechanism",message});
const distance=(p,[x,y])=>Math.hypot(p.x-x,p.y-y);
const signal=(state,type)=>state.events.push({type,attack:"seal"});
function mark(state,x,y,delay,boss,damage=1) {
  addHazard(state,x,y,{r:1.15,delay,life:14,damage});
  const h=state.hazards.at(-1);
  h.source={kind:"stamp",...(boss && {guardian:boss.id})};
  return h;
}

function stamp(state,timer,disc,boss) {
  if(timer.mark) {
    if(!state.hazards.includes(timer.mark)) timer.mark=null;
    else if(timer.mark.t===timer.mark.delay) {
      const hit=distance(timer.mark,disc)<=1.7;
      timer.mark=null;
      signal(state,"wardenImpact");
      if(hit) return true;
      timer.misses++;
      tell(state,timer.misses>=3 ? "Stamp jammed! Step on the bright ring to break it." :
        "Stand in the bright ring until the red mark appears. Then step clear.");
    }
  }
  if(timer.misses>=3) return distance(state.player,disc)<=1.7;
  if(--timer.wait<=0) {
    timer.mark=mark(state,state.player.x,state.player.y,65,boss);
    timer.wait=145;
    signal(state,"wardenWarning");
  }
  return false;
}

export function trialStamp(state,story) {
  const trial=state.room.plan.trial;
  if(story.get(trial.flag)) return;
  if(!insideRect(state.player,trial.rect) || state.player.defeated) {
    state.trial=null;
    return;
  }
  if(!state.trial) {
    state.trial={wait:115,misses:0};
    tell(state,"Bait the red stamp onto the gold ring. Move once it locks on.");
  }
  if(stamp(state,state.trial,trial.disc,null)) story.apply({[trial.flag]:true});
}

function volley(state,e,arena) {
  const {x,y}=state.player;
  const [l,t,r,b]=arena;
  // A single impression, then alternating lanes, then a cross. Even the
  // fastest pattern leaves enough time to walk diagonally out of the mark.
  const horizontal=e.volley++%2===0;
  const delay=58-e.broken*4;
  mark(state,x,y,delay,e);
  for(const d of [-4.6,-2.3,2.3,4.6]) {
    if((e.broken===2 || (e.broken && horizontal)) && x+d>l && x+d<r) mark(state,x+d,y,delay,e);
    if((e.broken===2 || (e.broken && !horizontal)) && y+d>t && y+d<b) mark(state,x,y+d,delay,e);
  }
  signal(state,"wardenWarning");
  e.cast=delay;
  e.next=144-17*e.broken;
}

export function stepBlackthorn(state,e,dt) {
  const {arena,discs}=state.room.blackthorn, p=state.player;
  e.prevX=e.x;e.prevY=e.y;
  if(e.broken===undefined) {
    // A restored exact threshold replays its seal. A value below proves it broke.
    e.broken=Number(e.hp<e.maxHp*2/3)+Number(e.hp<e.maxHp/3);
    e.volley=0;
  }
  e.awake=!e.disabled && e.hp>0 && !p.defeated && insideRect(p,arena);
  if(!e.awake) {
    e.mode=e.hp<=0?"dead":"idle";
    e.next=75;e.cast=0;e.seal=null;
    state.hazards=state.hazards.filter(h=>h.source?.guardian!==e.id);
    return;
  }
  e.mode="chase";
  e.facing={x:p.x>=e.x?1:-1,y:0};
  e.lessonFloor=e.maxHp*(2-e.broken)/3;
  if(e.broken<2 && e.hp<=e.lessonFloor) {
    if(!e.seal) {
      e.armor=0;e.cast=0;
      e.seal={wait:115,misses:0};
      state.hazards=state.hazards.filter(h=>h.source?.guardian!==e.id);
      tell(state,"Shielded! Draw his stamp onto the "+(e.broken?"east":"west")+" ring.");
    }
    if(stamp(state,e.seal,discs[e.broken],e)) {
      e.broken++;
      e.seal=null;e.armor=1;e.lessonFloor=e.maxHp*(2-e.broken)/3;
      e.next=138;
      tell(state,"Seal broken! Strike Blackthorn.");
    }
    return;
  }
  e.armor=1;
  if(e.cast>0) {
    if(--e.cast===0) signal(state,"wardenImpact");
  } else {
    // Drift between lecterns during recovery, leaving the landing telegraph fixed.
    const target=[20,24,16,20][e.volley%4];
    const dx=target-e.x,dy=20-e.y;
    const step=Math.min(1,dt*2.4/Math.max(.01,Math.hypot(dx,dy)));
    e.x+=dx*step;e.y+=dy*step;
  }
  e.next ??= 75;
  if(--e.next<=0) volley(state,e,arena);
}
