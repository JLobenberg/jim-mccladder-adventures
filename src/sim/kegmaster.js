// Claude Boss 1: Bartley McCask, the Kegmaster. Simulation only.
//
// He shrugs off most of an ordinary hit. The fight is about making him stumble,
// then using the opening. Five things do that:
//   return   smack (or foam) his rolling keg back at him
//   crash    let his rush run into a barrel stack
//   slip     let his rush cross beer he has spilled
//   scald    pull a steam valve while he is over the grates
//   clash    raise the mug late enough to catch a slam or a rush
//
// Every attack is windup -> active -> recovery, like the rest of the game. A
// target or lane is fixed before the windup ends, so what is drawn is what hits.
// Layout lives in room.brawl (src/data/world/claudeBoss1.js). A retry builds a
// new enemy, and a new enemy gets a new fight.
import { hurtPlayer, guardUp, guardFacing } from "./damage.js";
import { ATTACKS, hitboxAt } from "./attacks.js";
import { addHazard } from "./hazards.js";
import { addFx, splashAt } from "./fx.js";
import { rayHitsBox, resolveWorld } from "./collision.js";
import { activeColliders } from "./gates.js";

// All times are ticks (60 a second), all distances tiles.
export const TUNING = {
  armor: 0.25,             // share of a hit that lands while he is steady
  phases: [1, 2 / 3, 1 / 3],
  clash: 16,               // a guard raised this recently catches a heavy blow
  open: { return: 135, crash: 160, slip: 140, scald: 130, clash: 95, winded: 48 },
  bonus: { return: 4, crash: 3, slip: 2, scald: 4, clash: 1 },
  keg: { r: 0.45, back: 13 },
  slick: { r: 1.15, life: 660, most: 6 },
  steam: { r: 1.25, delay: 26, life: 44, recharge: 780 },
  roar: 96
};
// Per phase: how long he waits between moves, and what he does, in order.
const PLAN = [null,
  { stalk: 54, walk: 2.0, moves: ["roll", "rush", "lob", "roll", "rush", "lob"] },
  { stalk: 44, walk: 2.3, moves: ["stoke", "roll2", "rush2", "lob", "rally", "rush2"] },
  { stalk: 34, walk: 2.6, moves: ["leap", "rally", "round", "rush2", "stoke", "roll2"] }];
// windup, then what the active part does; numbers indexed by phase.
const MOVES = {
  roll: { windup: [0, 40, 36, 32], kegs: 1, speed: [0, 8, 9, 10] },
  roll2: { windup: [0, 40, 36, 32], kegs: 2, speed: [0, 8, 9, 10] },
  rally: { windup: [0, 40, 40, 36], kegs: 1, speed: [0, 8, 8.5, 9.5], swats: [0, 0, 1, 2] },
  lob: { windup: [0, 32, 32, 30] }, round: { windup: [0, 40, 40, 40] },
  rush: { windup: [0, 50, 42, 38], speed: [0, 13, 14, 15], again: 0 },
  rush2: { windup: [0, 50, 42, 38], speed: [0, 13, 14, 15], again: 1 },
  slam: { windup: [0, 40, 36, 34], r: 2.3 },
  leap: { windup: [0, 44, 44, 44], air: 38, r: 1.7 },
  stoke: { windup: [0, 26, 26, 22] }
};
const FLIGHT = 36, LOCK = 22; // ticks between "this is where" and "now"

const len = (x, y) => Math.hypot(x, y) || 1;
const toward = (a, b) => { const d = len(b.x - a.x, b.y - a.y); return { x: (b.x - a.x) / d, y: (b.y - a.y) / d }; };
const say = (state, message) => state.events.push({ type: "mechanism", message });
const cue = (state, sound) => state.events.push({ type: "brawl", sound });

const phaseFor = e => e.hp <= e.maxHp * TUNING.phases[2] + 1e-6 ? 3 : e.hp <= e.maxHp * TUNING.phases[1] + 1e-6 ? 2 : 1;

function begin(state, e) {
  const spec = state.room.brawl;
  state.brawlBase ??= state.colliders;
  const phase = phaseFor(e);
  const b = state.brawl = {
    owner: e, spec, phase, awake: false, over: e.hp <= 0, move: null, part: null, t: 0, n: 0, wait: 40,
    kegs: [], rings: [], slicks: [], spills: [], open: 0, why: null, crowd: 0, slamRest: 0, dir: { x: 0, y: 1 },
    height: 0, told: {}, valves: spec.valves.map(v => ({ ...v, charge: TUNING.steam.recharge, live: 0 })),
    stacks: spec.stacks.map(([x, y]) => ({ x, y, up: true, fell: -999 })),
    stats: { ticks: 0, hurt: 0, return: 0, crash: 0, slip: 0, scald: 0, clash: 0, winded: 0 }, seq: 0
  };
  floorPhase(e, phase);
  walls(state);
  return b;
}
// A phase can't be skipped: the last hit stops at its line and he takes stock.
const floorPhase = (e, phase) => { e.lessonFloor = phase < 3 ? e.maxHp * TUNING.phases[phase] : 0; };
const stackBox = s => ({ id: "stack", kind: "stack", x: s.x, y: s.y, w: 2.3, h: 1 });
function walls(state) {
  state.colliders = [...state.brawlBase, ...state.brawl.stacks.filter(s => s.up).map(stackBox)];
}

function open(state, e, why, x = e.x, y = e.y) {
  const b = state.brawl;
  Object.assign(b, { open: TUNING.open[why], why, move: null, part: null, t: 0, height: 0 });
  b.stats[why] += 1;
  const bonus = TUNING.bonus[why] || 0;
  if (bonus) { e.hp = Math.max(e.lessonFloor, e.hp - bonus); e.hitTick = state.tick; }
  addFx(state, "impact", x, y);
  if (why === "winded") return;
  splashAt(state, x, y, 10);
  cue(state, "stumble");
  const line = { return: "Right back at him! He’s reeling.", crash: "Straight into the stack! Get in there.", slip: "Slipped on his own beer!", scald: "Scalded! He’s wide open.", clash: "CLASH! Counter now." }[why];
  say(state, line);
}

// ---- What Jim can do to the room ---------------------------------------
export function pullValve(state, side) {
  const b = state.brawl, v = b?.valves.find(o => o.side === side);
  if (!v) return "";
  if (!b.awake || b.over) return "The pipes are cold.";
  if (v.charge < TUNING.steam.recharge) return "Still building pressure.";
  v.charge = 0;
  v.live = TUNING.steam.delay + TUNING.steam.life;
  vent(state, side, TUNING.steam.delay);
  cue(state, "valve");
  return "";
}
function vent(state, side, delay) {
  for (const [x, y] of state.brawl.spec.vents[side]) {
    addHazard(state, x, y, { r: TUNING.steam.r, delay, life: TUNING.steam.life, damage: 1 });
    state.hazards.at(-1).source = { kind: "steam", side };
  }
}
function spill(state, x, y) {
  const b = state.brawl, [l, t, r, d] = b.spec.arena, m = 1;
  b.slicks.push({ x: Math.min(r - m, Math.max(l + m, x)), y: Math.min(d - m, Math.max(t + m, y)), r: TUNING.slick.r, life: TUNING.slick.life });
  while (b.slicks.length > TUNING.slick.most) b.slicks.shift();
}

// Did anything of Jim's touch this circle on the tick just simulated?
function struck(state, o, pad) {
  const p = state.player, a = p.attack;
  if (!a || a.kind === "spill") return false;
  const def = a.timing || ATTACKS[a.kind], box = hitboxAt(def, Math.max(0, a.t - 1), p, a.facing, a);
  return !!box && Math.hypot(o.x - box.x, o.y - box.y) <= box.r + pad;
}

// A swing that has begun counts if the keg arrives before the mug does.
function justInTime(state, k) {
  const p = state.player, a = p.attack;
  if (a?.kind !== "tankard" || a.t > ATTACKS.tankard.windup) return false;
  const dx = k.x - p.x, dy = k.y - p.y, d = len(dx, dy);
  return d < TUNING.keg.r + p.radius + .15 && (dx * a.facing.x + dy * a.facing.y) / d > .4;
}

// ---- Kegs ----------------------------------------------------------------
function throwKeg(state, e, dir, speed, swats = 0) {
  const b = state.brawl;
  b.kegs.push({ id: ++b.seq, x: e.x + dir.x * 1.2, y: e.y + dir.y * 1.2, prevX: e.x, prevY: e.y, dx: dir.x, dy: dir.y, speed, swats, mine: false, far: 0 });
  cue(state, "roll");
}
function burst(state, k, wet = true) {
  k.gone = true;
  splashAt(state, k.x, k.y, 9);
  addFx(state, "impact", k.x, k.y);
  cue(state, "burst");
  if (wet) spill(state, k.x, k.y);
}
function stepKegs(state, e, dt) {
  const b = state.brawl, p = state.player, r = TUNING.keg.r, solid = activeColliders(state);
  for (const k of b.kegs) {
    k.prevX = k.x; k.prevY = k.y;
    // Beer Blast bursts a keg early: safe, but no opening.
    const shot = state.projectiles.find(q => Math.hypot(q.x - k.x, q.y - k.y) < q.radius + r);
    if (shot && !k.mine) { state.projectiles = state.projectiles.filter(q => q !== shot); burst(state, k); continue; }
    if (!k.mine && (struck(state, k, r + .22) || justInTime(state, k)) && (p.x - k.x) * k.dx + (p.y - k.y) * k.dy > -.3) {
      const d = toward(k, e);
      Object.assign(k, { mine: true, dx: d.x, dy: d.y, speed: Math.max(TUNING.keg.back, k.speed * 1.25) });
      p.invuln = Math.max(p.invuln, 6);
      p.attack = null; // a clean return leaves Jim ready for the next one
      addFx(state, "impact", k.x, k.y);
      cue(state, "return");
    }
    if (k.mine) { const d = toward(k, e); k.dx = d.x; k.dy = d.y; }
    if (k.hold > 0) { k.hold -= 1; continue; } // caught, and shown, before it comes back
    // Off the hands it starts slow and gathers pace, so point blank is still readable.
    k.age = (k.age ?? 0) + 1;
    const pace = k.speed * (k.mine ? 1 : Math.min(1, (k.volley ? .45 : .3) + k.age / 34));
    k.x += k.dx * pace * dt; k.y += k.dy * pace * dt; k.far += pace * dt;
    if (k.mine && Math.hypot(e.x - k.x, e.y - k.y) < e.radius + r + .15) {
      if (k.swats > 0 && !b.open) {
        const d = toward(k, p);
        Object.assign(k, { mine: false, volley: true, age: 0, hold: 14, swats: k.swats - 1, speed: 9.5 + (k.trips = (k.trips ?? 0) + 1), dx: d.x, dy: d.y });
        e.facing = d; b.swat = state.tick;
        cue(state, "return");
        if (!b.told.swat) { b.told.swat = true; say(state, "He’s knocked it back! Again!"); }
        continue;
      }
      burst(state, k, false);
      open(state, e, "return");
      continue;
    }
    if (!k.mine && !p.defeated && Math.hypot(p.x - k.x, p.y - k.y) < r + p.radius - .05) {
      if (p.dodgeI > 0) continue;
      hurtPlayer(state, 1, k.x - k.dx, k.y - k.dy, { guardCost: 2 });
      burst(state, k, false);
      continue;
    }
    // His own stacks don't stop a keg on its way back to him.
    const hit = !k.mine && solid.some(w => w.kind !== "channel" && Math.abs(w.x - k.x) < w.w / 2 + r * .7 && Math.abs(w.y - k.y) < w.h / 2 + r * .7);
    if (hit || k.far > 60) burst(state, k);
  }
  b.kegs = b.kegs.filter(k => !k.gone);
}

// ---- The shock ring: dodge through it, block it, or stand behind a stack ---
function stepRings(state, dt) {
  const b = state.brawl, p = state.player;
  for (const g of b.rings) {
    g.r += g.speed * dt;
    const dx = p.x - g.x, dy = p.y - g.y, d = len(dx, dy);
    if (!g.done && !p.defeated && Math.abs(d - g.r) < .22 + p.radius * .5) {
      const cover = b.stacks.some(s => s.up && rayHitsBox(g.x, g.y, dx / d, dy / d, stackBox(s), 0, 0, d));
      if (cover) g.done = true;
      else if (p.dodgeI <= 0 && p.invuln <= 0) { hurtPlayer(state, 1, g.x, g.y, { guardCost: 3 }); g.done = true; }
    }
  }
  b.rings = b.rings.filter(g => g.r < g.max);
}

// A heavy blow against a freshly raised guard rebounds on him.
function heavy(state, e, fromX, fromY, guardCost, blockable = true) {
  const p = state.player;
  if (p.dodgeI > 0 || p.invuln > 0 || p.defeated) return "missed";
  const caught = blockable && guardUp(p) && guardFacing(p, fromX, fromY);
  const clash = caught && p.guardT <= TUNING.clash;
  const hurt = hurtPlayer(state, 1, fromX, fromY, { blockable, guardCost: clash ? 0 : guardCost });
  if (clash) { open(state, e, "clash", (p.x + e.x) / 2, (p.y + e.y) / 2); return "clash"; }
  return hurt ? "hurt" : "blocked";
}

// ---- Moves ----------------------------------------------------------------
function start(state, e, move) {
  const b = state.brawl, p = state.player;
  Object.assign(b, { move, part: "windup", t: 0, dir: toward(e, p), hit: false, left: MOVES[move].again ?? 0, shots: 0, side: null, mark: null });
  e.facing = b.dir;
  if (move === "lob" || move === "round") {
    const at = [{ x: p.x, y: p.y }];
    if (move === "round") for (const [dx, dy] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) at.push({ x: p.x + dx * 2.5, y: p.y + dy * 2.5 });
    else {
      // One where Jim is, one where he is heading, and later one on his other side.
      const v = Math.hypot(p.vx, p.vy) > 1 ? toward({ x: 0, y: 0 }, { x: p.vx, y: p.vy }) : { x: -b.dir.y, y: b.dir.x };
      at.push({ x: p.x + v.x * 3, y: p.y + v.y * 3 });
      if (b.phase > 1) at.push({ x: p.x - v.x * 3, y: p.y - v.y * 3 });
    }
    const [l, t, r, d] = b.spec.arena, wind = MOVES[move].windup[b.phase];
    for (const a of at) {
      if (a.x < l + .6 || a.x > r - .6 || a.y < t + .6 || a.y > d - .6) continue;
      if (b.stacks.some(s => s.up && Math.abs(a.x - s.x) < 1.6 && Math.abs(a.y - s.y) < 1)) continue;
      addHazard(state, a.x, a.y, { delay: wind + FLIGHT, r: 1.2, life: 40, damage: 1 }, { x: e.x, y: e.y, release: wind + 1 });
      b.spills.push({ ...a, at: state.tick + wind + FLIGHT + 41 });
    }
  }
  if (move === "stoke") b.side = p.x < (b.spec.arena[0] + b.spec.arena[2]) / 2 ? "west" : "east";
  if (move === "leap") b.mark = { x: p.x, y: p.y };
  cue(state, move === "stoke" ? "valve" : "warn");
}
const next = (b, part) => { b.part = part; b.t = 0; };
function rest(b, ticks) { Object.assign(b, { move: null, part: null, t: 0, height: 0, wait: ticks }); }

function act(state, e, dt) {
  const b = state.brawl, p = state.player, m = MOVES[b.move], wind = m.windup[b.phase];
  b.t += 1;
  if (b.part === "windup") {
    // He keeps turning until the lane locks, then commits.
    const again = b.again ? 30 : wind;
    if (b.t < again - LOCK) {
      b.dir = toward(e, p); e.facing = b.dir;
      if (b.move === "leap") b.mark = { x: p.x, y: p.y };
    }
    if (b.t < again) return;
    next(b, "active");
    if (["roll", "roll2", "rally"].includes(b.move)) { throwKeg(state, e, b.dir, m.speed[b.phase], m.swats?.[b.phase]); b.shots = 1; }
    if (b.move === "rush" || b.move === "rush2") cue(state, "rush");
    if (b.move === "stoke") {
      vent(state, b.side, 72);
      if (b.phase === 3) vent(state, b.side === "west" ? "east" : "west", 140);
    }
    if (b.move === "leap") { b.from = { x: e.x, y: e.y }; cue(state, "rush"); }
    return;
  }
  if (b.part === "recovery") { if (b.t >= b.hold) rest(b, PLAN[b.phase].stalk); return; }
  // Active.
  if (["roll", "roll2", "rally"].includes(b.move)) {
    if (b.shots < m.kegs) {
      if (b.t < 30) b.dir = toward(e, p);
      e.facing = b.dir;
      if (b.t >= 42) { throwKeg(state, e, b.dir, m.speed[b.phase] * 1.1); b.shots += 1; b.t = 0; }
    } else if (!b.kegs.length || (!m.swats && b.t > 30)) { b.hold = 26; next(b, "recovery"); }
  } else if (b.move === "lob" || b.move === "round") { b.hold = b.move === "round" ? 50 : 30; next(b, "recovery"); }
  else if (b.move === "stoke") { b.hold = 8; next(b, "recovery"); }
  else if (b.move === "slam") {
    if (b.t === 1) {
      cue(state, "slam");
      if (Math.hypot(p.x - e.x, p.y - e.y) < m.r + p.radius * .5) { if (heavy(state, e, e.x, e.y, 4) === "clash") return; }
      if (b.phase > 2) b.rings.push({ x: e.x, y: e.y, r: m.r, speed: 5, max: 6 });
    }
    if (b.t > 6) open(state, e, "winded");
  } else if (b.move === "leap") {
    const k = Math.min(1, b.t / m.air);
    e.x = b.from.x + (b.mark.x - b.from.x) * k; e.y = b.from.y + (b.mark.y - b.from.y) * k;
    b.height = 4 * k * (1 - k) * 4;
    if (k < 1) return;
    b.height = 0;
    cue(state, "slam");
    if (Math.hypot(p.x - e.x, p.y - e.y) < m.r + p.radius * .5) heavy(state, e, e.x, e.y, 4, false);
    b.rings.push({ x: e.x, y: e.y, r: m.r, speed: 5.5, max: 9 });
    open(state, e, "winded");
    b.open += 24; // the biggest leap leaves the longest breath
  } else rush(state, e, m, dt);
}

function rush(state, e, m, dt) {
  const b = state.brawl, p = state.player, stride = m.speed[b.phase] * dt, [l, t, r, d] = b.spec.arena;
  const x = e.x + b.dir.x * stride, y = e.y + b.dir.y * stride;
  const stack = b.stacks.find(s => s.up && Math.abs(x - s.x) < 1.15 + e.radius * .75 && Math.abs(y - s.y) < .5 + e.radius * .75);
  if (stack) {
    stack.up = false; stack.fell = state.tick;
    walls(state);
    for (const dx of [-.7, 0, .7]) addFx(state, "impact", stack.x + dx, stack.y);
    spill(state, stack.x, stack.y);
    cue(state, "smash");
    return open(state, e, "crash", stack.x, stack.y);
  }
  const slick = b.t > 5 && b.slicks.find(s => Math.hypot(x - s.x, y - s.y) < s.r * .85);
  if (slick) {
    b.slicks = b.slicks.filter(s => s !== slick);
    e.x = x; e.y = y;
    b.slide = { x: b.dir.x * 6, y: b.dir.y * 6 };
    return open(state, e, "slip");
  }
  if (x < l + e.radius || x > r - e.radius || y < t + e.radius || y > d - e.radius) {
    cue(state, "thud");
    if (b.left > 0) { b.left -= 1; b.again = true; b.hit = false; b.dir = toward(e, p); next(b, "windup"); cue(state, "warn"); return; }
    b.again = false;
    return open(state, e, "winded");
  }
  e.x = x; e.y = y;
  if (!b.hit && Math.hypot(p.x - x, p.y - y) < e.radius + p.radius + .05) {
    const result = heavy(state, e, x - b.dir.x, y - b.dir.y, 4);
    b.hit = true;
    if (result === "missed") return; // a dodge goes clean through him
    b.again = false;
    if (result === "clash") return;
    // Contact ends the charge. He gives ground rather than carry Jim to the wall.
    b.hold = 20; b.back = 26;
    next(b, "recovery");
  }
}

function choose(b, dist) {
  if (b.crowd > 50 && b.slamRest <= 0) { b.slamRest = 260; return "slam"; }
  const moves = PLAN[b.phase].moves, move = moves[b.n % moves.length];
  // No room for a run-up: give ground first, which also frees anyone he has pinned.
  if (move.startsWith("rush") && dist < 3 && !b.backed) { b.backed = true; b.back = 34; b.wait = 34; return null; }
  b.backed = false;
  b.n += 1;
  return move;
}

function roar(state, e) {
  const b = state.brawl;
  b.phase += 1;
  floorPhase(e, b.phase);
  Object.assign(b, { move: null, part: null, open: 0, roar: TUNING.roar, n: 0, kegs: [], rings: [], spills: [], crowd: 0, again: false, height: 0, slide: null });
  state.hazards = [];
  for (const s of b.stacks) if (!s.up) { s.up = true; s.fell = -999; }
  // Never rebuild a stack on top of anybody.
  for (const s of b.stacks) for (const o of [state.player, e])
    if (Math.abs(o.x - s.x) < 1.2 + o.radius && Math.abs(o.y - s.y) < .6 + o.radius) s.up = false;
  walls(state);
  for (const v of b.valves) v.charge = TUNING.steam.recharge;
  // He drops his lunch.
  state.pickups.push({ id: "cb1_lunch_" + b.phase, kind: "pub_pretzel", x: (b.spec.arena[0] + b.spec.arena[2]) / 2, y: b.spec.arena[3] - 1.5 });
  cue(state, "roar");
  say(state, b.phase === 2 ? "‘That was GOOD BEER!’ He kicks the boiler open." : "‘LAST ORDERS!’ Now he’s properly annoyed.");
}

export function stepKegmaster(state, e, dt) {
  const p = state.player;
  const b = state.brawl?.owner === e ? state.brawl : begin(state, e);
  e.prevX = e.x; e.prevY = e.y;
  if (e.hp <= 0) {
    if (!b.over) {
      Object.assign(b, { over: true, awake: false, move: null, open: 0, height: 0, kegs: [], rings: [], spills: [] });
      state.hazards = [];
      cue(state, "roar");
    }
    e.mode = "dead";
    return;
  }
  const [l, t, r, d] = b.spec.arena;
  if (!b.awake) {
    e.mode = "idle"; e.armor = 0;
    if (p.defeated || p.x < l || p.x > r || p.y < t || p.y > d - 1.2) return;
    b.awake = true; b.roar = TUNING.roar;
    cue(state, "roar");
    say(state, "BARTLEY McCASK\nKegmaster. Do not touch the kegs.");
  }
  if (p.hp < (b.lastHp ?? p.hp)) b.stats.hurt += b.lastHp - p.hp;
  b.lastHp = p.hp;
  if (p.defeated) { rest(b, 60); b.kegs = []; b.rings = []; e.mode = "idle"; return; }
  b.stats.ticks += 1;
  for (const s of b.slicks) s.life -= 1;
  b.slicks = b.slicks.filter(s => s.life > 0);
  for (const s of b.spills) if (state.tick >= s.at) { spill(state, s.x, s.y); s.done = true; }
  b.spills = b.spills.filter(s => !s.done);
  for (const v of b.valves) {
    v.charge = Math.min(TUNING.steam.recharge, v.charge + 1);
    if (v.live > 0) v.live -= 1;
    // Pressure on his grates only counts if Jim let it out.
    if (v.live > 0 && v.live <= TUNING.steam.life && b.height < .5 && !b.roar && b.why !== "scald" &&
        b.spec.vents[v.side].some(([x, y]) => Math.hypot(e.x - x, e.y - y) < TUNING.steam.r + .45)) { v.live = 0; open(state, e, "scald"); }
    if (struck(state, v, .55)) { if (!v.touched) pullValve(state, v.side); v.touched = true; } else v.touched = false;
    const shot = state.projectiles.find(q => Math.hypot(q.x - v.x, q.y - v.y) < q.radius + .6);
    if (shot) { state.projectiles = state.projectiles.filter(q => q !== shot); pullValve(state, v.side); }
  }
  stepKegs(state, e, dt);
  stepRings(state, dt);

  const dist = Math.hypot(p.x - e.x, p.y - e.y);
  if (b.slamRest > 0) b.slamRest -= 1;
  b.crowd = dist < 2.4 && !b.open ? b.crowd + 1 : Math.max(0, b.crowd - 2);

  if (b.phase < 3 && e.hp <= e.lessonFloor + 1e-6 && !b.roar) roar(state, e);
  if (b.roar > 0) {
    b.roar -= 1; e.mode = "idle"; e.facing = toward(e, p); b.wait = 14;
  } else if (b.open > 0) {
    b.open -= 1; e.mode = "stun";
    if (b.slide) { e.x += b.slide.x * dt; e.y += b.slide.y * dt; b.slide.x *= .9; b.slide.y *= .9; }
    if (!b.open) { b.why = null; b.slide = null; b.again = false; b.crowd = 0; rest(b, 24); }
  } else if (b.move) {
    e.mode = "attack";
    act(state, e, dt);
  } else {
    e.mode = "chase"; e.facing = toward(e, p);
    if (b.back > 0) { b.back -= 1; e.x -= e.facing.x * 5 * dt; e.y -= e.facing.y * 5 * dt; }
    else if (dist > 3.4) { e.x += e.facing.x * PLAN[b.phase].walk * dt; e.y += e.facing.y * PLAN[b.phase].walk * dt; }
    b.wait -= 1;
    if (b.wait <= 0 || (b.crowd > 50 && b.slamRest <= 0)) { const move = choose(b, dist); if (move) start(state, e, move); }
  }
  e.armor = b.roar > 0 ? 0 : b.open > 0 ? 1 : TUNING.armor;
  if (b.height > .5) return;
  if (!(b.move?.startsWith("rush") && b.part === "active")) resolveWorld(e, state.room.bounds, activeColliders(state));
  e.x = Math.min(r - e.radius, Math.max(l + e.radius, e.x)); e.y = Math.min(d - e.radius, Math.max(t + e.radius, e.y));
  // He is a wall. Jim is the one who moves.
  const ox = p.x - e.x, oy = p.y - e.y, gap = len(ox, oy), min = e.radius + p.radius;
  if (gap < min && !p.dodge) {
    p.x = e.x + ox / gap * min; p.y = e.y + oy / gap * min;
    resolveWorld(p, state.room.bounds, activeColliders(state));
  }
}

// A hit that lands on a steady Kegmaster says so, once.
export function shrugOff(state, e) {
  const b = state.brawl;
  if (!b || b.open || b.roar || b.told.armor) return;
  b.told.armor = true;
  say(state, "Barely a scratch. Make him stumble first.");
}

// Called with the room's other machinery, before the tick.
export function tickBrawl(state, story) {
  const b = state.brawl;
  if (!state.room.brawl || !b) return;
  const shut = b.awake && !b.over;
  if (!!story.get("cb1_shut") !== shut || story.get("cb1_free") !== !shut) story.apply({ cb1_shut: shut, cb1_free: !shut });
  if (b.over && !b.told.score && b.stats.ticks) {
    b.told.score = true;
    const { ticks, hurt, ...how } = b.stats, s = Math.round(ticks / 60);
    const count = how.return + how.crash + how.slip + how.scald + how.clash;
    story.apply({ cb1_done: true, cb1_seconds: s, cb1_hurt: hurt, cb1_stumbles: count });
    say(state, `The Kegmaster is down!\n${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")} · ${hurt} heart${hurt === 1 ? "" : "s"} lost · ${count} stumbles`);
  }
}

export function snapBrawl(state) {
  const b = state.brawl;
  if (!b) return null;
  const m = b.move && MOVES[b.move], wind = m && (b.again ? 30 : m.windup[b.phase]);
  return {
    x: b.owner.x, y: b.owner.y, hp: b.owner.hp, maxHp: b.owner.maxHp, phase: b.phase, awake: b.awake, over: b.over,
    move: b.move, part: b.part, t: b.t, progress: b.part === "windup" ? Math.min(1, b.t / wind) : 0,
    locked: b.part === "windup" && b.t >= wind - LOCK, dir: { ...b.dir }, mark: b.mark && { ...b.mark },
    reach: m?.r, open: b.open, why: b.why, roar: b.roar || 0, height: b.height, swat: state.tick - (b.swat ?? -99) < 12,
    kegs: b.kegs.map(({ id, x, y, prevX, prevY, dx, dy, mine, far }) => ({ id, x, y, prevX, prevY, dx, dy, mine, far })),
    rings: b.rings.map(g => ({ ...g })), slicks: b.slicks.map(s => ({ ...s })), stacks: b.stacks.map(s => ({ ...s, age: state.tick - s.fell })),
    valves: b.valves.map(v => ({ side: v.side, x: v.x, y: v.y, ready: v.charge >= TUNING.steam.recharge, charge: v.charge / TUNING.steam.recharge }))
  };
}
export { MOVES, PLAN };
