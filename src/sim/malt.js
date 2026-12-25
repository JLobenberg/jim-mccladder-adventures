import { resolveWorld, rayHitsBox } from "./collision.js";
import { activeColliders } from "./gates.js";
import { hurtPlayer } from "./damage.js";
import { insideRect } from "./freight.js";
import { slowFactor } from "./loadout.js";

import { moves, commit, recover } from "./maltMoves.js";

function moveTo(s,e,x,y,walls){
  const [l,t,r,b]=e.zone;
  e.x=Math.max(l+e.radius,Math.min(r-e.radius,x));
  e.y=Math.max(t+e.radius,Math.min(b-e.radius,y));
  resolveWorld(e,s.room.bounds,walls);
  return Math.hypot(e.x-x,e.y-y)<.0001;
}

export function stepTrial(s,e,dt){
  const p=s.player;
  if(p.defeated) return;
  if(!insideRect(p,e.zone)){
    if(e.mode!=="idle") Object.assign(e,{mode:"idle",move:null,mark:null,open:false,push:null});
    return;
  }
  const dx=p.x-e.x, dy=p.y-e.y, d=Math.hypot(dx,dy);
  const walls=activeColliders(s);
  const clear=()=>!d || !walls.some(w=>rayHitsBox(e.x,e.y,dx/d,dy/d,w,0,0,d));
  const witch=e.trialRole==="witch", golem=e.trialRole==="golem";
  if(e.mode!=="attack"){
    if(d) e.facing={x:dx/d,y:dy/d};
    const key="spent_"+e.id, story=s.progression.story;
    if(witch && !story.get(key)){
      const ally=s.enemies.find(a=>a!==e && a.hp>0 && a.hp<a.maxHp &&
        insideRect(a,e.zone) && Math.hypot(a.x-e.x,a.y-e.y)<=7);
      if(ally){
        // Spend on commitment, so interrupting, retreating or reloading
        // during the tell cannot grant another serving.
        story.apply({[key]:true});
        commit(e,"brew",{id:ally.id});
        return;
      }
    }
    if(d<=(witch?6:golem?6.6:1.6) && clear()){
      if(witch) commit(e,"boil",{x:p.x,y:p.y,r:moves.boil.radius});
      else if(golem){
        // Trace the same fixed steps used by the rush. End at the first
        // fixture, wall or arena edge. No steering after the tell.
        const probe={...e}, a=moves.charge;
        let ticks=0;
        for(;ticks<a.active;ticks++){
          const x=probe.x+e.facing.x*a.speed*dt,y=probe.y+e.facing.y*a.speed*dt;
          if(!moveTo(s,probe,x,y,walls)) break;
        }
        commit(e,"charge",{x:probe.x,y:probe.y,ticks});
      } else commit(e,"bash",{x:e.x+e.facing.x*moves.bash.reach,y:e.y+e.facing.y*moves.bash.reach,r:moves.bash.radius});
      return;
    }
    e.mode="chase";
    let x=e.facing.x,y=e.facing.y;
    for(const a of s.enemies) if(a!==e && a.hp>0){
      const gap=Math.hypot(a.x-e.x,a.y-e.y);
      if(gap && gap<1.25){x+=(e.x-a.x)/gap; y+=(e.y-a.y)/gap;}
    }
    const speed=dt*(witch?1.65:golem?1.8:2.35)*slowFactor(s,e.x,e.y);
    moveTo(s,e,e.x+x*speed,e.y+y*speed,walls);
    return;
  }
  const a=moves[e.move], age=e.t++-a.windup;
  if(e.push?.left>0){
    moveTo(s,e,e.x-e.push.x*.1,e.y-e.push.y*.1,walls);
    e.push.left--;
  }
  if(age<0) return;
  if(age>=a.active){
    e.open=true;
    if(age>=a.active+a.recovery-1) Object.assign(e,{mode:"idle",move:null,mark:null,open:false});
    return;
  }
  if(e.move==="brew"){
    const ally=s.enemies.find(a=>a.id===e.mark.id);
    if(ally?.hp>0 && Math.hypot(ally.x-e.x,ally.y-e.y)<=7){
      ally.hp=Math.min(ally.maxHp,ally.hp+3);
      s.events.push({type:"mechanism",message:"Brew served · No refills!"});
    }
    return;
  }
  if(golem){
    const fx=e.facing.x,fy=e.facing.y;
    const ahead=dx*fx+dy*fy>=0;
    const contact=ahead && d<=e.radius+p.radius;
    if(!contact && age<e.mark.ticks) moveTo(s,e,e.x+fx*a.speed*dt,e.y+fy*a.speed*dt,walls);
    if(contact || (ahead && Math.hypot(p.x-e.x,p.y-e.y)<=e.radius+p.radius)){
      hurtPlayer(s,2,e.prevX,e.prevY,{sourceId:e.id,guardCost:2});
      recover(e,"charge");
    } else if(age+1>=e.mark.ticks) recover(e,"charge");
  } else if(!e.hitPlayer && Math.hypot(e.mark.x-p.x,e.mark.y-p.y)<=a.radius+p.radius && (witch || clear())){
    e.hitPlayer=true;
    hurtPlayer(s,1,e.x,e.y,{sourceId:e.id,blockable:!witch});
  }
}
