// Current Adventure and Development Test 5. Score an itinerary at each landing, but expose
// only a point on Jim's current floor to the existing compass.
import { chamberAt, destination } from "../../story/adventureCompass.js";
import { objectiveCue, passages, target } from "../../story/ledgerCompass.js";
import { waypointField } from "../../story/questWaypoint.js";
import { createStory } from "../../story/story.js";
import { activeColliders } from "../../sim/gates.js";
import { createState } from "../../sim/state.js";
import { installMechanisms } from "../../sim/mechanisms.js";
import { releaseRecruits } from "../../sim/npcs.js";
import { findInteractable, inZone, objectBox } from "../../sim/interact.js";
import { rayHitsBox, resolveCircleAabb } from "../../sim/collision.js";
import { stationScene } from "./index.js";

// Only the open-air Valley maps use a destination bearing. Interiors
// and dungeon floors still guide Jim around walls.
const outdoors = new Set(["dry_arrival","dry_crossing","dry_village","dry_fields","dry_forest","ie_village"]);

const indoorStations = {
  dry_tap: {
    co_publican:["round_guild","Show the seal"],
    co_supper:["round_guild","Bring the jug"],
    delivery_followup:["round_guild","Publican"],
    tc4_rts_shelf:["tc4_rts_shelf","Collection shelf"]
  },
  dry_office: {
    co_route:["search","Ask the mayor"],
    tc4_rts_mayor:["tc4_rts_mayor","Ask the mayor"],
    tc4_rts_records:["tc4_rts_records","Check the records"]
  }
};

function connections(room, story) {
  const list = passages(room, story);
  // Test 5 replaces the walk-in freight exit with an explicit ride option.
  const socket = room.freightRide && room.interactables.find(i=>i.id==="uw_complete");
  if (socket && stationScene(socket,story)==="ride") list.push({...socket,to:room.freightRide});
  return list;
}

// Build only simple routes to the selected goal. Unrelated branches are
// discarded before any grids are allocated. The graph has twelve rooms.
function itineraries(rooms, start, end, story) {
  const routes = [], seen = new Set(), path = [];
  function visit(room) {
    if (room.id===end) { routes.push(path.slice()); return; }
    seen.add(room.id);
    for (const via of connections(room,story)) {
      const next = rooms[target(via).room];
      if (!next || seen.has(next.id)) continue;
      if (next.dungeon && next.dungeon.id!==start.dungeon?.id &&
          next.dungeon.id!==rooms[end]?.dungeon?.id) continue;
      path.push({room,via});
      visit(next);
      path.pop();
    }
    seen.delete(room.id);
  }
  visit(start);
  return routes;
}

function landingState(room,story,defs) {
  const s = createState(room,defs);
  // Initialization may migrate a puzzle. Never let a preview write flags.
  if (room.dungeon || room.mechanisms) installMechanisms(s,createStory(story.snapshot()));
  for (const gate of s.gates) gate.open = !!gate.openWhen && !!story.get(gate.openWhen);
  releaseRecruits(s,story.get);
  return s;
}

const distance = (a,b) => Math.hypot(a.x-b.x,a.y-b.y);
function field(state,point,via) {
  const walls = activeColliders(state), radius = state.player.radius;
  const zone = via?.h ? via : null;
  const box = via?.d ? objectBox(via) : null;
  const closed = via && state.gates.some(g=>g.id===via.id && !g.open);
  // Walk into a zone. For a solid fitting, stop on a usable edge, never
  // inside the art. A chamber objective can use the nearest free cell.
  const approach = {
    reach: Math.ceil(Math.max(via?.w||0,via?.d||0,via?.h||0))+3,
    accept(x,y) {
      if (closed) return false;
      if (zone) return inZone({x,y},zone);
      if (!box) return Math.hypot(x-point.x,y-point.y)<=1;
      const dx = Math.max(0,Math.abs(x-box.x)-box.w/2);
      const dy = Math.max(0,Math.abs(y-box.y)-box.h/2);
      if (Math.hypot(dx,dy)>radius+.6) return false;
      // Reject inaccessible sides of a fitting, including adjacent walls.
      const len = Math.hypot(dx,dy) || 1;
      const facing = {x:Math.sign(box.x-x)*dx/len,y:Math.sign(box.y-y)*dy/len};
      const player = {x,y,radius,facing};
      return findInteractable({...state,player})?.target.id===via.id;
    }
  };
  const {w,next,cost} = waypointField(state,point,approach);
  const pos = i => ({x:(i%w)/2,y:Math.floor(i/w)/2});
  function clear(p,q) {
    const d = distance(p,q);
    if (!d) return true;
    const dx = (q.x-p.x)/d, dy = (q.y-p.y)/d;
    const left = Math.min(p.x,q.x)-radius, right = Math.max(p.x,q.x)+radius;
    const top = Math.min(p.y,q.y)-radius, bottom = Math.max(p.y,q.y)+radius;
    for (const b of walls) {
      if (b.x+b.w/2<left || b.x-b.w/2>right || b.y+b.h/2<top || b.y-b.h/2>bottom) continue;
      // The expanded box is conservative at corners. Test the actual
      // swept circle there so a legal half-tile turn stays reachable.
      const r = radius-1e-6;
      if (!rayHitsBox(p.x,p.y,dx,dy,b,r,0,d)) continue;
      if (rayHitsBox(p.x,p.y,dx,dy,b,0,0,d) ||
          resolveCircleAabb({x:p.x,y:p.y},r,b) || resolveCircleAabb({x:q.x,y:q.y},r,b)) return false;
      for (const x of [b.x-b.w/2,b.x+b.w/2]) for (const y of [b.y-b.h/2,b.y+b.h/2]) {
        const t = (x-p.x)*dx+(y-p.y)*dy;
        if (t>0 && t<d && Math.abs((x-p.x)*dy-(y-p.y)*dx)<r) return false;
      }
    }
    return true;
  }
  function cell(p) {
    const i = Math.round(p.y*2)*w+Math.round(p.x*2);
    if (next[i]>0 && clear(p,pos(i))) return i;
    let best, shortest=Infinity;
    for (let y=-1;y<=1;y++) for (let x=-1;x<=1;x++) {
      const n=i+y*w+x;
      if (!(next[n]>0)) continue;
      const q=pos(n), d=distance(p,q);
      if (d<shortest && clear(p,q)) { best=n; shortest=d; }
    }
    return best;
  }
  function steer(p,i) {
    if (zone && inZone(p,zone)) return null;
    if (box && distance(p,point)<3) {
      const live = p===state.player ? state : {...state,player:{...state.player,...p}};
      if (findInteractable(live)?.target.id===via.id) return null;
    }
    // The field has already confirmed reachability and selected the usable
    // local exit (point), which may differ from the first graph passage.
    if (outdoors.has(state.room.id)) return !zone && distance(p,point)<1.5 ? null : point;
    if (!box && clear(p,point)) return !zone && distance(p,point)<1.5 ? null : point;
    // Skip every grid corner visible from the actual position. A cached
    // reverse field also works if Jim leaves the original corridor.
    let bend=pos(i);
    while (next[i]!==i) {
      const delta=next[i]-i;
      do { i=next[i]; } while (next[i]-i===delta);
      const q=pos(i);
      if (!clear(p,q)) break;
      bend=q;
    }
    // On an approach tile facing away, keep pointing at the fitting until E works.
    if (distance(p,bend)<.01) return box ? {x:box.x,y:box.y} : null;
    return bend;
  }
  const costAt = i => i==null ? Infinity : cost[i]/2;
  return {cell,steer,cost:costAt,steps:p=>costAt(cell(p))};
}

function localDevice(room,nav,point) {
  const id = indoorStations[room.id]?.[nav.id]?.[0] || ({jug:"uw_complete",lift:"uw_complete",altar:"wl_bound"})[point.stage] ||
    ({round_water:"forest-shrine",round_offering:"forest-shrine",round_hops:"forest-load"})[nav.id] || nav.target;
  // A room-level search (for instance, surveying a vault) must never
  // pin the hidden quest object inside it.
  return room.interactables.find(i=>i.id===id && i.x===point.x &&
    (i.y===point.y || objectBox(i).y===point.y));
}

export function createTest5Route(rooms,state,story,objective,defs,stats={}) {
  const {room} = state;
  let version, here, gates, blocks, candidates, base, last, fields = new Map();
  stats.plans=stats.fields=0;
  function plan(at) {
    stats.plans++;
    version=story.version;
    here=at;
    gates=state.gates.map(g=>g.open);
    blocks=state.blocks?.map(b=>[b.x,b.y]);
    const goal=objective(false), nav=goal?.navigation;
    const current=objectiveCue(rooms,room,story,goal);
    base=destination(room,story,goal,current,here);
    // Older journal entries name a room or a point behind a solid counter.
    // On arrival use the actual interaction footprint, retaining the quest key.
    const fitting=base && nav?.room===room.id && indoorStations[room.id]?.[nav.id];
    if(fitting){
      const [id,label]=fitting;
      const station=state.interactables.find(t=>t.id===id);
      if(station)base={stage:current.key,label,x:station.x,y:station.y};
    }
    // Before the offer the exit is locked. Aim just inside the meeting
    // trigger on the road, then let normal passage selection take over.
    if (room.id==="dry_forest" && nav?.id==="t5_freight_road" && base?.search) {
      const east=room.exits.find(e=>e.id==="east");
      if (east) base={stage:base.stage,label:base.label,x:Math.floor(east.x)-4,y:east.y};
    }
    candidates=[];
    const keep=new Map(), floors=new Map([[room.id,state]]);
    function route(r,point,via) {
      const local=r.id===room.id;
      const locks=local ? gates : (r.gates||[]).map(g=>!!story.get(g.openWhen));
      const cargo=local ? blocks : r.blocks?.map(b=>story.get(b.id));
      const key=[r.id,point.x,point.y,via?.id,locks,cargo,story.get("co_friends"),story.get("co_affliction")].join("/");
      let result=fields.get(key) || keep.get(key);
      if (!result) {
        if (!floors.has(r.id)) floors.set(r.id,landingState(r,story,defs));
        result=field(floors.get(r.id),point,via);
        stats.fields++;
      }
      keep.set(key,result);
      return result;
    }
    if (base && !base.search && !current.room) {
      candidates.push({cue:base,path:route(room,base,localDevice(room,nav,base)),remaining:0});
    } else if (base && current.room) {
      for (const path of itineraries(rooms,room,nav.room,story)) {
        const first=path[0].via, nextRoom=target(first).room;
        // Count each crossing once. Score all subsequent legs from their
        // own spawn, including the walk from the last landing to a known goal.
        let remaining=path.length;
        for (let i=1;i<path.length;i++) {
          const {room:r,via}=path[i];
          remaining+=route(r,via,via).steps(target(path[i-1].via));
        }
        const final=rooms[nav.room], arrival=target(path.at(-1).via);
        const end=destination(final,story,goal,objectiveCue(rooms,final,story,goal),chamberAt(final,arrival));
        if (end && !end.search) remaining+=route(final,end,localDevice(final,nav,end)).steps(arrival);
        if (!Number.isFinite(remaining)) continue;
        let label=base.label;
        if (!goal.questPicker?.active) {
          if (room.id==="dry_forest" && nextRoom==="uw_1") label="Twin Gate · Receiving Halls";
          else if (first.id==="uw_hoist") label="Emergency hoist";
          else if (first.id==="uw_complete") label="Ride the freight lift";
          else if (first.id==="Up" && room.id==="uw_3") label="Stairs to Pressure Works";
          else if (room.id==="uw_2" && nextRoom==="uw_3" && story.get("uw_seal")) label="To the emergency hoist";
          else if (room.id==="wild_depths") label=first.id==="Up"?"Stairs to the halls":"Echo passage";
        }
        candidates.push({id:first.id,cue:{...base,label,room:nextRoom},path:route(room,first,first),remaining});
      }
    }
    fields=keep;
    if (!candidates.some(c=>c.id===last)) last=null;
  }
  let x,y,fx,fy,result;
  return player=>{
    const at=chamberAt(room,player);
    if (version!==story.version || here!==at || state.gates.some((g,i)=>g.open!==gates[i]) ||
        state.blocks?.some((b,i)=>b.x!==blocks[i][0] || b.y!==blocks[i][1])) plan(at);
    else if (player.x===x && player.y===y && player.facing?.x===fx && player.facing?.y===fy) return result;
    x=player.x; y=player.y; fx=player.facing?.x; fy=player.facing?.y;
    result=bearing(player);
    return result;
  };
  function bearing(player) {
    if (!base || base.search) return base;
    let best, index, score=Infinity;
    for (const c of candidates) {
      const i=c.path.cell(player), total=c.remaining+c.path.cost(i);
      // Avoid alternating stairs on either side of an equal-cost cell.
      const adjusted=total-(last===c.id ? .75 : 0);
      if (adjusted<score) { best=c; index=i; score=adjusted; }
    }
    if (!best) return room.rw ? base : null; // something is in the way: still point past it
    last=best.id;
    const next=best.path.steer(player,index);
    return next ? {...best.cue,x:next.x,y:next.y} : {stage:best.cue.stage,label:best.cue.label,search:true};
  }
}
