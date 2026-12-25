// The Night Porter. He carries the door of his own old room in front of him and
// nothing gets through it, so he has to be got round, or hit with a wall.
//
// Two lengths of temporary wall stand on rails in his lodge. The rule is the same for
// everybody: whoever is in the way of a rolling wall gets hit by it. Jim shoves them
// at him. He rings his bell and they come at Jim, who can smack them straight back.
// All of his timing is in MOVES. Pure simulation; drawing is in render/house.js.
import { ATTACKS, hitboxAt } from "./attacks.js";
import { insideRect } from "./freight.js";
import { resolveWorld, rayHitsBox } from "./collision.js";
import { activeColliders } from "./gates.js";
import { hurtPlayer, guardUp, guardFacing } from "./damage.js";
import { addFx } from "./fx.js";

export const PORTER = { speed: [2.1, 2.5, 2.8], turn: [2.1, 2.5, 2.9], door: .15, open: 1.3, wall: 10, roll: 13, back: 16, parry: 18, rest: 170 };
export const MOVES = {
  bash:   { windup: 38, active: 8, recovery: 50 },
  keys:   { windup: 36, active: 96, recovery: 30 },
  ring:   { windup: 54, active: 1, recovery: 46 },
  charge: { windup: 50, active: 70, recovery: 40 },
  wait:   { windup: 0, active: PORTER.rest, recovery: 0 }
};
// Every defeat makes his next go a little slower to start, and a little shorter. He's tired as well.
export const moveOf = e => { const spec = MOVES[e?.move]; return spec && spec.windup ? { ...spec, windup: spec.windup + (e.slack || 0) } : spec; };
export const partOf = e => { const spec = moveOf(e), t = e?.t ?? 0; return !spec ? null : t < spec.windup ? "windup" : t < spec.windup + spec.active ? "active" : "recovery"; };
// What he does when Jim keeps his distance, by phase.
const PLAN = [["ring", "keys"], ["ring", "keys", "charge", "keys"], ["charge", "ring", "keys", "charge"]];
const cue = (state, sound) => state.events.push({ type: "brawl", sound });
const say = (state, message) => state.events.push({ type: "mechanism", message });
const over = (box, x, y, r) => { const dx = Math.max(0, Math.abs(x - box.x) - box.w / 2), dy = Math.max(0, Math.abs(y - box.y) - box.h / 2); return dx * dx + dy * dy < r * r; };

export function installPorter(state, story) {
  const spec = state.room.porter;
  if (!spec) return;
  const slabs = spec.slabs.map(([x, y], i) => ({ id: "tully_wall_" + i, kind: "partition", slab: true, spec: {}, x, y, w: 1, h: 3, v: 0, by: null, mark: 0, t: 0 }));
  state.colliders.push(...slabs);
  const handles = slabs.map(wall => ({ id: wall.id, x: wall.x, y: wall.y + 1.5, w: 1, d: 3, prompt: "shove the wall", device: { control: "shove", wall } }));
  state.interactables.push(...handles);
  state.porter = { slabs, handles, keys: null, awake: false, swing: null, post: null, tries: 0 };
  if (story.get(spec.flag)) for (const e of state.enemies) if (e.boss === "porter") { e.hp = 0; e.dropped = true; }
}

export function shoveSlab(state, slab, from, speed = PORTER.roll) {
  if (Math.abs(from.y - slab.y) > slab.h / 2 + .1) return "It only rolls the long way of the room.";
  const dir = Math.sign(slab.x - from.x) || 1, returned = slab.v && slab.by === "porter";
  Object.assign(slab, { v: dir * (returned ? PORTER.back : speed), by: "jack", mark: 0 });
  cue(state, returned ? "return" : "roll");
  return "";
}

// One share of the health bar per phase. The last floor is a man sitting down, not a man dead.
const floorOf = e => e.phase < 2 ? e.maxHp * (2 - e.phase) / 3 : 1;
function begin(e, move) { Object.assign(e, { move, t: 0, struck: false, locked: false }); }
function stumble(state, e, ticks) {
  Object.assign(e, { move: null, t: 0, open: ticks, wait: ticks + 14 });
  state.porter.keys = null; // whatever he had in the air comes down
  cue(state, "stumble");
}

function rollSlabs(state, e, dt) {
  const [l, , r] = state.room.porter.arena, p = state.player;
  for (const slab of state.porter.slabs) {
    if (slab.mark > 0) slab.mark -= 1;
    if (!slab.v) continue;
    const next = { ...slab, x: slab.x + slab.v * dt };
    const stop = () => { slab.v = 0; slab.by = null; };
    if (slab.by === "porter" && !p.defeated && over(next, p.x, p.y, p.radius)) {
      hurtPlayer(state, 1, slab.x - Math.sign(slab.v), p.y, { blockable: false });
      cue(state, "thud"); stop(); continue;
    }
    if (slab.by === "jack" && e.hp > 0 && !e.finished && over(next, e.x, e.y, e.radius)) {
      e.hp = Math.max(e.lessonFloor ?? 1, e.hp - PORTER.wall); e.hitTick = state.tick;
      e.x = Math.max(l + e.radius, Math.min(r - e.radius, e.x + Math.sign(slab.v) * .9));
      addFx(state, "impact", e.x, e.y); addFx(state, "impact", e.x, e.y - .6);
      cue(state, "smash"); stumble(state, e, 140); stop(); continue;
    }
    slab.x = Math.max(l + 2.2, Math.min(r - 2.2, next.x)); // never so close to the end that Jim can’t get behind it
    if (slab.x !== next.x) { cue(state, "thud"); stop(); }
  }
  state.porter.slabs.forEach((slab, i) => { state.porter.handles[i].x = slab.x; });
}

// His keys go out on their ring and come back. A tankard ends the argument.
function throwKeys(state, e, dt) {
  const s = state.porter, p = state.player, k = s.keys;
  if (!k) return;
  k.t += 1;
  k.prevX = k.x; k.prevY = k.y;
  if (k.t < 36) { const v = 15 * (1 - k.t / 44) * dt; k.x += k.dx * v; k.y += k.dy * v; }
  else { const dx = e.x - k.x, dy = e.y - k.y, d = Math.hypot(dx, dy) || 1, v = Math.min(d, (3 + (k.t - 36) * .3) * dt); k.x += dx / d * v; k.y += dy / d * v; if (d < .7) { s.keys = null; if (e.move === "keys") e.t = moveOf(e).windup + MOVES.keys.active; return; } }
  const wall = s.slabs.some(b => over(b, k.x, k.y, .2));
  if (wall && k.t < 36) k.t = 36;
  const a = p.attack, box = a?.kind === "tankard" ? hitboxAt(a.timing || ATTACKS.tankard, a.t, p, a.facing, a) : null;
  if ((box && Math.hypot(box.x - k.x, box.y - k.y) < box.r + .35) || state.projectiles.some(q => Math.hypot(q.x - k.x, q.y - k.y) < .6)) {
    s.keys = null;
    addFx(state, "impact", k.x, k.y);
    say(state, "Keys on the floor. He can’t find the end of the ring.");
    return stumble(state, e, 120);
  }
  if (!k.hit && !p.defeated && Math.hypot(p.x - k.x, p.y - k.y) < p.radius + .35) k.hit = hurtPlayer(state, 1, k.x - k.dx, k.y - k.dy) || k.hit;
}

export function stepPorter(state, e, dt) {
  const { arena, slabs: posts } = state.room.porter, s = state.porter, p = state.player;
  e.prevX = e.x; e.prevY = e.y;
  if (e.phase === undefined) { // a fresh fight, or another go at it
    Object.assign(e, { phase: 0, move: null, wait: 50, open: 0, next: 0, t: 0, facing: { x: 0, y: 1 }, slack: Math.min(24, 6 * s.tries) });
    e.maxHp = Math.round(e.maxHp * (1 - .11 * Math.min(4, s.tries++))); e.hp = Math.min(e.hp, e.maxHp);
    s.slabs.forEach((slab, i) => Object.assign(slab, { x: posts[i][0], y: posts[i][1], v: 0, by: null, mark: 0 }));
    s.keys = null;
  }
  e.lessonFloor = floorOf(e);
  s.awake = !e.disabled && e.hp > 0 && !e.finished && !p.defeated && insideRect(p, [arena[0] - .6, arena[1] - .6, arena[2] + .6, arena[3] + .8]);
  if (e.hp <= 0) { e.mode = "dead"; return; }
  if (!s.awake) { e.mode = "idle"; e.armor = PORTER.door; s.keys = null; for (const slab of s.slabs) slab.v = 0; return; }
  rollSlabs(state, e, dt);
  throwKeys(state, e, dt);

  if (e.hp <= e.lessonFloor && e.move !== "wait") {
    if (e.phase === 2) { e.finished = true; s.awake = false; cue(state, "stumble"); return; }
    e.phase += 1; e.lessonFloor = floorOf(e); e.open = 0; s.keys = null;
    begin(e, "wait");
    cue(state, "roar"); state.events.push({ type: "inn", sound: "bell" });
    say(state, e.phase === 1 ? "He rings for the staff. Nobody comes." : "He rings again, longer. Nobody comes. ‘…Is there any post?’");
  }
  if (e.open > 0) e.open -= 1;
  const toX = p.x - e.x, toY = p.y - e.y, dist = Math.hypot(toX, toY) || 1;
  const spec = moveOf(e), part = partOf(e);
  e.mode = "chase";
  // He turns like a man carrying a door.
  if (!e.open && e.move !== "wait" && (!spec || (part === "windup" && !e.locked))) {
    const want = Math.atan2(toY, toX), now = Math.atan2(e.facing.y, e.facing.x);
    const turn = Math.atan2(Math.sin(want - now), Math.cos(want - now)), most = PORTER.turn[e.phase] * dt * (e.move === "charge" ? 1.6 : 1);
    const a = now + Math.max(-most, Math.min(most, turn));
    e.facing = { x: Math.cos(a), y: Math.sin(a) };
  }
  const front = (toX * e.facing.x + toY * e.facing.y) / dist >= .3;
  e.armor = e.open > 0 || e.move === "wait" ? PORTER.open : part === "recovery" ? 1 : front ? PORTER.door : 1;

  if (e.open > 0) { /* seeing stars */ }
  else if (!spec) {
    if (--e.wait <= 0) {
      if (dist < 2) begin(e, "bash");
      else if (dist > 3.2 || e.wait < -80) { begin(e, PLAN[e.phase][e.next++ % PLAN[e.phase].length]); cue(state, "warn"); }
    }
    if (!e.move && dist > 1.5) {
      // Round the end of a wall by the open middle of the room.
      const blocked = s.slabs.find(b => rayHitsBox(e.x, e.y, toX / dist, toY / dist, b, e.radius, 0, dist));
      const mid = (arena[1] + arena[3]) / 2, goal = blocked ? { x: Math.abs(e.y - mid) < .7 ? p.x : e.x, y: mid } : p;
      const gx = goal.x - e.x, gy = goal.y - e.y, g = Math.hypot(gx, gy) || 1, v = Math.min(g, PORTER.speed[e.phase] * dt);
      e.x += gx / g * v; e.y += gy / g * v;
    }
  } else {
    if (e.move === "bash") {
      if (e.t === spec.windup) cue(state, "rush");
      if (part === "active") {
        e.x += e.facing.x * 8 * dt; e.y += e.facing.y * 8 * dt;
        if (!e.struck && Math.hypot(p.x - e.x - e.facing.x, p.y - e.y - e.facing.y) < 1.2) {
          e.struck = true;
          if (guardUp(p) && guardFacing(p, e.x, e.y) && p.guardT <= PORTER.parry) { hurtPlayer(state, 1, e.x, e.y, { guardCost: 0 }); say(state, "Caught it! The door swings wide."); stumble(state, e, 110); return; }
          hurtPlayer(state, 1, e.x, e.y, { guardCost: 2 });
        }
      }
    } else if (e.move === "keys") {
      if (e.t === spec.windup - 13) e.locked = true; // the aim is set before the arm goes back
      if (e.t === spec.windup) { s.keys = { x: e.x + e.facing.x * .8, y: e.y + e.facing.y * .8, prevX: e.x, prevY: e.y, dx: e.facing.x, dy: e.facing.y, t: 0 }; cue(state, "rush"); }
      if (part === "active" && !s.keys && e.t > spec.windup + 4) e.t = spec.windup + spec.active;
    } else if (e.move === "ring") {
      // The wall on Jim's rail, or both of them if he is standing in the middle.
      if (e.t === 0) {
        state.events.push({ type: "inn", sound: "bell" });
        const near = s.slabs.filter(b => Math.abs(b.y - p.y) < 2.1);
        for (const b of near.length ? near : s.slabs) { b.mark = spec.windup; b.dir = Math.sign(p.x - b.x) || 1; }
      }
      if (e.t === spec.windup) for (const b of s.slabs) if (b.mark > 0 || b.dir) { if (b.dir) Object.assign(b, { v: b.dir * PORTER.roll, by: "porter", mark: 0 }); b.dir = 0; cue(state, "roll"); }
    } else if (e.move === "charge") {
      if (e.t === spec.windup - 14) e.locked = true;
      if (e.t === spec.windup) cue(state, "rush");
      if (part === "active") {
        const ox = e.x, oy = e.y;
        e.x += e.facing.x * 13 * dt; e.y += e.facing.y * 13 * dt;
        const slab = s.slabs.find(b => over(b, e.x, e.y, e.radius + .05));
        if (Math.hypot(p.x - e.x, p.y - e.y) < e.radius + p.radius + .3 && !e.struck) { e.struck = true; hurtPlayer(state, 1, ox, oy, { guardCost: 3 }); e.t = spec.windup + spec.active; }
        else if (slab) { slab.v = Math.sign(e.facing.x || 1) * 5; slab.by = "jack"; e.x = ox - e.facing.x * .5; e.y = oy - e.facing.y * .5; say(state, "Straight into it. He never could see over that door."); cue(state, "smash"); stumble(state, e, 130); slab.by = null; return; }
        else if (!insideRect({ x: e.x, y: e.y }, [arena[0] + e.radius, arena[1] + e.radius, arena[2] - e.radius, arena[3] - e.radius])) { cue(state, "thud"); stumble(state, e, 70); }
      }
    }
    if (e.move) {
      e.t += 1;
      const total = spec.windup + spec.active + spec.recovery;
      if (e.t >= total) { e.move = null; e.t = 0; e.wait = e.phase === 2 ? 46 : 58; }
    }
  }
  e.x = Math.max(arena[0] + e.radius, Math.min(arena[2] - e.radius, e.x)); e.y = Math.max(arena[1] + e.radius, Math.min(arena[3] - e.radius, e.y));
  resolveWorld(e, state.room.bounds, activeColliders(state));
  const gap = Math.hypot(e.x - p.x, e.y - p.y), least = e.radius + p.radius;
  if (gap < least && gap > 1e-6) { e.x = p.x + (e.x - p.x) / gap * least; e.y = p.y + (e.y - p.y) / gap * least; resolveWorld(e, state.room.bounds, activeColliders(state)); }
}

// The half that can see the story: smacked walls, a letter, and the end of it.
export function tickPorter(state, story) {
  const s = state.porter, spec = state.room.porter, p = state.player, e = state.enemies.find(o => o.boss === "porter");
  if (!!story.get(spec.busy) !== s.awake) story.apply({ [spec.busy]: s.awake });
  if (!e || story.get(spec.flag)) { if (e) { e.hp = 0; e.dropped = true; } return; }
  const a = p.attack?.kind === "tankard" ? p.attack : null;
  if (!a) s.swing = null;
  const box = a && s.swing !== a ? hitboxAt(a.timing || ATTACKS.tankard, a.t, p, a.facing, a) : null;
  for (const slab of s.slabs) {
    const shot = state.projectiles.find(q => over(slab, q.x + q.dx * .3, q.y + q.dy * .3, q.radius));
    if (shot) { state.projectiles = state.projectiles.filter(q => q !== shot); shoveSlab(state, slab, { x: shot.x - shot.dx * 2, y: slab.y + (shot.dx ? 0 : 9) }); }
    else if (box && over(slab, box.x, box.y, box.r - .1) && Math.abs(p.y - slab.y) < 1.6) { s.swing = a; shoveSlab(state, slab, p); }
  }
  // Between rounds he asks after his post. Somebody may have it.
  const asking = e.move === "wait" && story.get(spec.letter) && !story.get(spec.posted);
  if (asking && !s.post) state.interactables.push(s.post = { id: "tully_post", x: e.x, y: e.y + .5, w: 1.6, d: 1.2, prompt: "hand him his post", device: { flag: spec.posted, message: "‘…For me?’" } });
  else if (s.post && !asking) { state.interactables = state.interactables.filter(i => i !== s.post); s.post = null; }
  if (s.post) Object.assign(s.post, { x: e.x, y: e.y + .6 });
  if (e.finished || story.get(spec.posted)) {
    e.hp = 0; e.dropped = true; s.awake = false; s.keys = null;
    for (const slab of s.slabs) slab.v = 0;
    state.hazards = [];
    story.apply({ [spec.flag]: true, [spec.busy]: false });
  }
}

export function snapPorter(state) {
  const s = state.porter, e = state.enemies.find(o => o.boss === "porter");
  if (!s) return null;
  const spec = moveOf(e), t = e?.t ?? 0, part = partOf(e);
  return {
    awake: s.awake, x: e?.x, y: e?.y, hp: e?.hp ?? 0, maxHp: e?.maxHp ?? 1, phase: e?.phase ?? 0, open: (e?.open ?? 0) > 0 || e?.move === "wait", move: e?.move ?? null, part, locked: !!e?.locked,
    progress: part === "windup" ? t / spec.windup : 0, dir: e ? { ...e.facing } : null, call: e?.move === "wait" ? "Nobody comes" : "",
    slabs: s.slabs.map(b => ({ x: b.x, y: b.y, v: b.v, by: b.by, mark: b.mark, dir: b.dir || 0 })), keys: s.keys && { ...s.keys }, asking: !!s.post
  };
}
