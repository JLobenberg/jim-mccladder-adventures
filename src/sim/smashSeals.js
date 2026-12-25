// Smash guardians share the seal art and sound events. Boilers and pools
// remain independent room emitters, never a substitute for a boss attack.
import { activeColliders } from "./gates.js";
import { rayHitsBox } from "./collision.js";
import { insideRect } from "./freight.js";
import { addHazard } from "./hazards.js";

function visible(e, point, walls) {
  if (!insideRect(point, e.zone)) return false;
  const dx = point.x-e.x, dy = point.y-e.y, d = Math.hypot(dx,dy);
  return !d || !walls.some(b=>rayHitsBox(e.x,e.y,dx/d,dy/d,b,0,0,d));
}

// Check the escape lane against the whole machinery footprint, including
// cold outlets. Pulling a shutoff must never unlock another targeted volley.
function escape(state, e, p, walls, dx, dy) {
  const range = 2.05, r = state.player.radius;
  const x = p.x + dx*range, y = p.y + dy*range;
  // A tangent wall permits walking alongside or away from it. The echo
  // can be offset from the player, so check the endpoint against it too.
  if (!insideRect({x,y},e.zone) || walls.some(b=>rayHitsBox(p.x,p.y,dx,dy,b,r-1e-6,0,range))) return false;
  if (e.echo && Math.hypot(x-e.echo.x,y-e.echo.y)<=1.15+r*.5) return false;
  const blocks = (o,radius) => {
    const along = Math.max(0,Math.min(range,(o.x-p.x)*dx+(o.y-p.y)*dy));
    // Walking out of an existing contact is a valid escape.
    if(along===0)return Math.hypot(o.x-x,o.y-y)<radius;
    return Math.hypot(o.x-p.x-dx*along,o.y-p.y-dy*along)<radius;
  };
  if (blocks(e,e.radius+r-1e-6)) return false;
  return !(state.room.emitters||[]).some(h=>(h.guardian===e.id || h.kind==="pool") &&
    blocks(h,h.r+r*.5));
}

function launch(state,e,points,echo,followUp) {
  const delay=echo?54:45, life=echo?22:36;
  for(const {x,y} of points){
    addHazard(state,x,y,{delay,life,r:echo?1.15:1.35,damage:1});
    const h=state.hazards.at(-1);
    h.source={kind:"seal",guardian:e.id};
    h.bolt={x:e.x,y:e.y};
  }
  state.events.push({type:"wardenWarning",attack:"seal"});
  e.rest=delay+life+(followUp?0:echo?40:30);
  e.rootTimer=e.hp<=e.maxHp/2?86:118;
}

export function smashSeals(state,e) {
  if(e.rest>0)return;
  e.rootTimer=Math.max(0,(e.rootTimer??60)-1);
  if((!e.echo && e.rootTimer>0) || e.mode==="attack" || e.mode==="stun" ||
     state.hazards.some(h=>h.bolt && h.source?.guardian===e.id))return;
  const walls=activeColliders(state);
  const p={x:state.player.x,y:state.player.y};
  const vertical=escape(state,e,p,walls,0,1)||escape(state,e,p,walls,0,-1);
  const horizontal=escape(state,e,p,walls,1,0)||escape(state,e,p,walls,-1);
  if(e.echo){
    // This target was frozen before the first warning. Never retarget a
    // missing/blocked echo. Leave the recovery window in its place.
    const point=e.echo;
    e.echo=null;
    if((vertical||horizontal)&&visible(e,point,walls))launch(state,e,[point],true,false);
    else e.rest=40;
    return;
  }
  if((!vertical&&!horizontal)||!visible(e,p,walls)){
    // Retry after a short interval while normal pursuit remains available.
    e.rootTimer=10;
    return;
  }
  const spore=state.room.id==="smash_cap";
  if(spore && e.hp<e.maxHp/2 && e.previousSeal && visible(e,e.previousSeal,walls)){
    e.echo=e.previousSeal;
    e.previousSeal=null;
    launch(state,e,[p],true,true);
    return;
  }
  e.horizontal=vertical&&(!horizontal||!e.horizontal);
  const points=[p];
  for(const d of e.hp<=e.maxHp/2?[-2.6,2.6]:[e.horizontal?2.6:-2.6]){
    const point={x:p.x+(e.horizontal?d:0),y:p.y+(e.horizontal?0:d)};
    if(visible(e,point,walls))points.push(point);
  }
  if(spore)e.previousSeal=p;
  launch(state,e,points,false,false);
}
