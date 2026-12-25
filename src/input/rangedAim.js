import { canTargetEnemy } from "../sim/enemies.js";
import { rayHitsBox } from "../sim/collision.js";

// Beer Blast tap/hold controller. A cancelled press never becomes a shot.
export const AIM_HOLD_MS = 200;
const ALIGNMENT_TOLERANCE = 7 * Math.PI / 180;
export function createRangedAim() {
  let press = null;
  return {
    begin(source, now) {
      if (!press) press = { source, now, selected: null };
    },
    isAiming(now) { return !!press && now - press.now >= AIM_HOLD_MS; },
    get active() { return !!press; },
    select(id) { if (press) press.selected = id; },
    get selected() { return press?.selected; },
    finish(source, now) {
      if (source !== press?.source) return null;
      const result = { aimed: this.isAiming(now), selected: press.selected };
      press = null;
      return result;
    },
    cancel(source) { if (!source || source === press?.source) press = null; }
  };
}

export function aimCandidates(player, facing, targets, walls, range, radius, {muzzle = 0} = {}) {
  const options = [];
  for (const target of targets) {
    if (target.hp <= 0 || !canTargetEnemy(target,player)) continue;
    const x = target.x-player.x, y = target.y-player.y, distance = Math.hypot(x,y);
    if (distance <= muzzle || distance > range+muzzle) continue;
    const dx = x/distance, dy = y/distance;
    const dot = dx*facing.x + dy*facing.y;
    if (dot < 0.5 - 1e-8 || walls.some(w => w.kind !== "target" &&
        rayHitsBox(player.x,player.y,dx,dy,w,radius,muzzle,distance))) continue;
    options.push({ target, direction:{x:dx,y:dy}, distance,
      angle:Math.atan2(facing.x*dy - facing.y*dx,dot) });
  }
  // Favor where Jim is facing. Use distance only within 7° of the best
  // alignment; a single fixed band keeps sorting transitive.
  const error = o => Math.abs(o.angle);
  const band = options.reduce((best,o) => Math.min(best,error(o)),Infinity) + ALIGNMENT_TOLERANCE;
  const rank = o => error(o) <= band ? 0 : 1;
  const byAngle = (a,b) => error(a)-error(b);
  const byDistance = (a,b) => a.distance-b.distance;
  return options.sort((a,b) => rank(a)-rank(b) ||
    (rank(a) ? byAngle(a,b) || byDistance(a,b) : byDistance(a,b) || byAngle(a,b)) ||
    a.target.id.localeCompare(b.target.id));
}
export function cycleAim(options, selected, direction) {
  // Order horizontally on screen, then by offset from facing when x ties.
  const ordered = [...options].sort((a,b) => a.target.x-b.target.x || a.angle-b.angle);
  const i = ordered.findIndex(o => o.target.id === selected);
  return i < 0 ? null : ordered[(i+direction+ordered.length)%ordered.length]?.target.id;
}

// Up/down is a local search from the selected enemy, not a wrapping list.
// In this fixed camera world Y increases down the screen.
export function stepVerticalAim(options, selected, direction) {
  const current = options.find(o => o.target.id === selected)?.target;
  if (!current) return null;
  const candidates = [];
  for (const {target} of options) {
    const dx = Math.abs(target.x-current.x);
    const dy = direction*(target.y-current.y);
    if (dy <= 1e-6 || dx > dy*.75) continue;
    candidates.push({target, angle:dx/dy, distance:Math.hypot(dx,dy)});
  }
  candidates.sort((a,b) => a.angle-b.angle || a.distance-b.distance || a.target.id.localeCompare(b.target.id));
  return candidates[0]?.target.id || selected;
}
