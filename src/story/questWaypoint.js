import { activeColliders } from "../sim/gates.js";
import { resolveCircleAabb } from "../sim/collision.js";

// A room exit can be open even when the straight line to it crosses a
// locked shortcut. Trace back from the cue once, using Jim's collision
// radius on a half-tile grid. The needle follows the next turn as he walks.
export function waypointField(state, cue, approach = null) {
  const {maxX, maxY} = state.room.bounds;
  const w = maxX * 2 + 1, h = maxY * 2 + 1;
  const next = new Int32Array(w*h), queue = new Int32Array(w*h);
  const radius = state.player.radius;
  for (const b of activeColliders(state)) {
    const right = Math.min(w-1, Math.ceil(2*b.x+b.w)+1);
    const bottom = Math.min(h-1, Math.ceil(2*b.y+b.h)+1);
    for (let y=Math.max(0, Math.floor(2*b.y-b.h)-1); y<=bottom; y++)
      for (let x=Math.max(0, Math.floor(2*b.x-b.w)-1); x<=right; x++)
        if (resolveCircleAabb({x:x/2,y:y/2}, radius, b)) next[y*w+x] = -1;
  }
  // Fixtures and NPCs may be solid. Start at their walkable edge.
  let count = 0, closest = Infinity;
  const cx = Math.round(cue.x*2), cy = Math.round(cue.y*2);
  // A transition can have several usable edges. Only the route planner
  // requests cost samples and a custom arrival footprint.
  const reach = approach ? approach.reach : 2;
  for (let y=cy-reach; y<=cy+reach; y++) for (let x=cx-reach; x<=cx+reach; x++) {
    if (x<=0 || y<=0 || x>=w-1 || y>=h-1) continue;
    const i = y*w+x;
    if (next[i]) continue;
    if (approach) {
      if (approach.accept(x/2,y/2)) queue[count++] = i;
      continue;
    }
    const d = (x/2-cue.x)**2 + (y/2-cue.y)**2;
    if (d > 1 || d > closest) continue;
    if (d < closest) count = 0;
    closest = d;
    queue[count++] = i;
  }
  for (let i=0; i<count; i++) next[queue[i]] = queue[i];
  const offsets = [-1,1,-w,w];
  const cost = approach && new Uint16Array(w*h);
  for (let i=0; i<count; i++) {
    const here = queue[i];
    for (const delta of offsets) {
      const n = here+delta;
      if (next[n] || n<w || n>=w*(h-1) || n%w===0 || n%w===w-1) continue;
      next[n] = here;
      if (cost) cost[n] = cost[here]+1;
      queue[count++] = n;
    }
  }
  return {w, next, offsets, cost};
}

export function questWaypoint(state, cue) {
  const {w,next,offsets} = waypointField(state,cue);
  return player => {
    let i = Math.round(player.y*2)*w + Math.round(player.x*2);
    if (!(next[i]>0)) i = offsets.map(d => i+d).find(n => next[n]>0);
    if (i === undefined) return null;
    if (next[i] === i) return cue;
    const step = next[i]-i;
    while (next[i]-i === step) i = next[i];
    return {x:(i%w)/2, y:Math.floor(i/w)/2};
  };
}
