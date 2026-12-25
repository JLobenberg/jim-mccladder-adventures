import { releaseRecruits } from "./npcs.js";
import { activeColliders } from "./gates.js";
import { resolveCircleAabb } from "./collision.js";
import { hurtEnemy, canTargetEnemy } from "./enemies.js";
import { addFx } from "./fx.js";

const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const point = (a) => ({ x: a.x, y: a.y });
function safe(p, q, state, boxes) {
  const { maxX, maxY } = state.room.bounds;
  return q.x > 0.25 && q.x < maxX - 0.25 && q.y > 0.25 && q.y < maxY - 0.25 && clear(q, boxes) && visible(p, q, boxes);
}
const clear = (p, boxes) => !boxes.some((b) => resolveCircleAabb(point(p), 0.24, b));
function visible(a, b, boxes) {
  const steps = Math.ceil(distance(a, b) * 5);
  for (let i = 1; i <= steps; i++) {
    if (!clear({ x: a.x + ((b.x - a.x) * i) / steps, y: a.y + ((b.y - a.y) * i) / steps }, boxes)) return false;
  }
  return true;
}

// Recruited members yield to Jim instead of pinning him in a doorway.
// The party follows Jim’s trail and only leaves it to fight with a clear approach.
export function syncParty(state, story, scene) {
  if (!state.room.cast) return;
  state.party ||= [];
  releaseRecruits(state, key => story.get(key));
  const boxes = activeColliders(state);
  for (const [i, n] of state.room.cast.entries()) {
    if (!story.get(n.joinedWhen) || state.party.some((c) => c.id === n.id)) continue;
    const p = state.player;
    const spots = [1, -1, 0].map((k) => ({ x: p.x + (i ? 1 : -1) * k, y: p.y + 0.7 }));
    if (scene === (i ? "friends" : "affliction")) spots.unshift(point(n));
    const spawn = spots.find((q) => safe(p, q, state, boxes)) || point(p);
    state.party.push({
      id: n.id,
      ...spawn,
      facing: { x: 0, y: -1 },
      walk: 0,
      cooldown: 0,
      swing: 0,
      trail: [point(p)]
    });
  }
}

export function stepParty(state, dt) {
  if (!state.party?.length) return;
  const p = state.player,
    boxes = activeColliders(state);
  for (const [index, c] of state.party.entries()) {
    const trail = c.trail;
    if (distance(p, trail.at(-1)) > 0.26) trail.push(point(p));
    if (trail.length > 42) trail.shift();
    c.cooldown = Math.max(0, c.cooldown - 1);
    c.swing = Math.max(0, c.swing - 1);
    let target,
      best = 5;
    for (const e of state.enemies) {
      if (state.room.test5 && e.duelOpening) continue;
      const d = distance(c, e);
      if (e.hp > 1 && canTargetEnemy(e, p) && d < best && distance(e, p) < 5 && visible(c, e, boxes)) {
        target = e;
        best = d;
      }
    }
    if (target && best < 1.12) {
      c.facing = { x: target.x - c.x, y: target.y - c.y };
      c.moving = false;
      if (!c.cooldown) {
        c.cooldown = index ? 166 : 132;
        c.swing = 18;
        // Leave the finishing blow to Jim.
        target.hp--;
        target.hitTick = state.tick;
        hurtEnemy(target, c.x, c.y, { knockMul: index ? 1.4 : 0.65 });
        addFx(state, "impact", target.x, target.y);
        state.events.push({ type: "hit", id: target.id, x: target.x, y: target.y, kill: false });
      }
      continue;
    }
    if (!target) {
      const gap = 1.3 + index * 1.15;
      const dest = Math.max(0, trail.length - 1 - Math.round(gap / 0.31));
      // Cut corners only when the segment is clear. A respawn, closed gate or
      // long detour can invalidate the old trail. Regroup at a verified point.
      let k = dest;
      while (k >= 0 && !visible(c, trail[k], boxes)) k--;
      if (k < 0 || distance(c, p) > 10) {
        const flank = { x: p.x + (index ? 1 : -1), y: p.y + 0.5 };
        Object.assign(c, safe(p, flank, state, boxes) ? flank : point(p));
        trail.splice(0, trail.length, point(p));
        c.moving = false;
        continue;
      }
      if (k) trail.splice(0, k);
      target = trail[0];
      const near = distance(c, p);
      if (near < gap && visible(c, p, boxes)) {
        if (!p.vx && !p.vy && (near < 0.82 || (index && distance(c, state.party[0]) < 0.7))) {
          const flank = { x: p.x + (index ? 1 : -1) * 1.1, y: p.y + 0.55 };
          if (safe(c, flank, state, boxes)) {
            target = flank;
          } else {
            c.moving = false;
            continue;
          }
        } else {
          c.moving = false;
          c.facing = { x: p.x - c.x, y: p.y - c.y };
          continue;
        }
      }
    }
    const d = distance(c, target);
    c.moving = d > 0.045;
    if (!c.moving) continue;
    const amount = Math.min(d, dt * (distance(c, p) > 3 ? 8 : 6.2));
    c.facing = { x: (target.x - c.x) / d, y: (target.y - c.y) / d };
    c.x += amount * c.facing.x;
    c.y += amount * c.facing.y;
    c.walk += amount;
  }
  // Separate feet after both Jim and his companions have moved. Bias a
  // head-on contact to the side so we don't push a follower down the road.
  const gap = p.radius + 0.4;
  for (const [i, c] of state.party.entries()) {
    const d = distance(c, p);
    if (d >= gap) continue;
    const angle = d ? Math.atan2(c.y - p.y, c.x - p.x) : Math.PI / 2;
    const ahead = (c.x - p.x) * p.vx + (c.y - p.y) * p.vy > 0;
    const side = (c.y - p.y) * p.vx - (c.x - p.x) * p.vy || (i ? 1 : -1);
    const turn = Math.sign(side) * 0.22;
    for (const offset of [ahead ? turn : 0, 0, -turn, 0.6, -0.6, 1.2, -1.2, Math.PI]) {
      const q = { x: p.x + gap * Math.cos(angle + offset), y: p.y + gap * Math.sin(angle + offset) };
      if (!safe(c, q, state, boxes)) continue;
      Object.assign(c, q);
      break;
    }
  }
}
