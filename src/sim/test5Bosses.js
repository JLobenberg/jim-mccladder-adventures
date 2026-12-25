import { addHazard } from "./hazards.js";
import { activeColliders } from "./gates.js";
import { rayHitsBox } from "./collision.js";

// Freeze the aim point before the warning. The echo reuses an old point
// only after the first strike has left the floor.
function mark(state,boss,point,delay,life,r,kind="seal"){
  addHazard(state,point.x,point.y,{delay,life,r,damage:1});
  const h=state.hazards.at(-1);
  h.source={kind,guardian:boss.id};
  if(kind==="seal")h.bolt={x:boss.x,y:boss.y};
}
function free(state,p,dx,dy){
  return !activeColliders(state).some(b=>rayHitsBox(p.x,p.y,dx,dy,b,0,0,2.35));
}
function threshold(state,e,p){
  // If the preferred perpendicular exit is against masonry, rotate the sweep.
  const vertical=free(state,p,0,1)||free(state,p,0,-1);
  const horizontal=free(state,p,1,0)||free(state,p,-1,0);
  if(!vertical&&!horizontal)return false;
  e.horizontal=vertical&&(!horizontal||!e.horizontal);
  for(const offset of e.hp<e.maxHp/2?[0,-2.6,2.6]:[0,e.horizontal?2.6:-2.6]){
    const dx=e.horizontal?offset:0,dy=e.horizontal?0:offset;
    if(!offset||free(state,p,Math.sign(dx),Math.sign(dy)))
      mark(state,e,{x:p.x+dx,y:p.y+dy},45,36,1.35);
  }
  e.rest=45+36+30;
  return true;
}
function command(state,e,p){
  const fraction=e.hp/e.maxHp, phase=fraction>.65?1:fraction>.35?2:3;
  const turn=e.orders=(e.orders??0)+1;
  const live=(state.room.emitters||[]).filter(s=>s.guardian===e.id&&!s.isolated&&(!s.half||fraction<=.5));
  // West, seal, east, seal. Isolating a bank leaves its turn quiet
  // without accelerating melee or replacing steam with a targeted strike.
  const bank=live.filter(s=>s.off===(turn%4===1?"uw_west":"uw_east"));
  // Nozzles stay out on the walls. A travelling front only claims
  // its own half, leaving the middle of the vault open on every order.
  const strike=phase===3 || !(turn%2);
  // Avoid trapping a player against a wall between three adjacent rows.
  // A seal on the outer lanes gets the row nearest Jim to itself.
  const gap=phase===3 && (p.x<36.5||p.x>43.5);
  if(live.length&&(phase===3||!strike)){
    for(const s of phase===3?live:bank){
      if(gap && Math.abs(p.y-s.y)<1.8 && (s.x<40)===(p.x<40))continue;
      addHazard(state,s.x,s.y,{delay:54,life:24,r:s.r,damage:1});
      state.hazards.at(-1).source=s;
      for(const x of s.off==="uw_west"?[31,35]:[45,49]){
        addHazard(state,x,s.y,{delay:54,life:24,r:1.15,damage:1});
        state.hazards.at(-1).source={kind:"steam",guardian:e.id,off:s.off};
      }
    }
  }
  if(strike){
    mark(state,e,p,54,24,1.22);
    if(phase===2){
      const side=p.x<40?-1:1;
      if(free(state,p,side,0))mark(state,e,{x:p.x+side*2.6,y:p.y},54,24,1.22);
    }
  }
  if(strike||bank.length)state.events.push({type:"wardenWarning",attack:strike?"seal":"banks"});
  e.rest=54+24+40;
}

// Run before ordinary melee selection. Neither a stun nor a missed line
// of sight can start a second pattern over an existing active mark.
export function test5Pattern(state,e){
  if(e.mode==="attack"||e.rest>0)return;
  if(state.hazards.some(h=>h.source?.guardian===e.id))return;
  if(!e.repeat && (e.rootTimer=(e.rootTimer??60)-1)>0)return;
  const p={x:state.player.x,y:state.player.y};
  if(e.id==="wl_custodian"){
    const echo=e.repeat;
    mark(state,e,echo||p,54,22,1.15);
    if(!echo){
      if(e.hp<e.maxHp/2)e.repeat=e.previous||p;
      e.previous=p;
    }else e.repeat=null;
    e.rest=54+22+(e.repeat?0:40);
  }else if(e.boss==="warden")command(state,e,p);
  else if(!threshold(state,e,p))return;
  e.rootTimer=e.boss==="warden"?80:60;
}
