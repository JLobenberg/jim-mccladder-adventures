// The Hooded Stranger: the man from the pub, at the Road Gate (cultistStory.js).
//
// One rule, the same for everybody: LIGHTNING GOES TO THE PINT. He slides a glowing pint
// down the road the way he slid one down the bar, then calls the lightning to it, and whoever
// is standing by it gets it. So give him his pint back. The later hoods obey the same rule.
//   round one    one pint
//   round two    two pints, the lightning runs through both, and he won't stand still
//   round three  he opens the gate, and everything on the road slides toward it
// Pure simulation; the floor marks are drawn in render/midgame.js. All his timing is in TIMING.
import { ATTACKS, hitboxAt } from "./attacks.js";
import { hurtPlayer } from "./damage.js";
import { resolveWorld } from "./collision.js";
import { activeColliders } from "./gates.js";
import { addFx, splashAt } from "./fx.js";

export const STRANGER = { hp: 50, ward: .1, winded: .55, open: 1.3, shock: 4, stun: 150, burst: 1.75, near: 1.5, pull: 2.4, drift: 1.7 };
export const TIMING = {
  arc:   { windup: 54 },
  fork:  { windup: 56, second: 22 },
  round: { pour: 34, call: [88, 110, 102], first: 45, away: 24 },
  drag:  { pour: 46, call: 190, away: 24 },
  blink: { away: 24 },
  lock: 20, strike: 6, turn: 80, wait: [34, 28, 24]
};
export const PLAN = [["round", "arc", "fork"], ["round", "fork", "blink", "arc", "fork"], ["drag", "fork", "round", "arc", "fork"]];
const LEGACY_PLAN = [["round","arc"],["round","fork","blink","arc"],["drag","fork","round","arc"]];
export const ARENA = [7, 11.2, 25, 20.2];
const SPOTS = [[16, 12], [10, 12.6], [22, 12.6], [12.5, 15], [19.5, 15]];
const GATE = [16, 11.9];
const DRAG = 14; // how fast a sliding pint slows, units/s²
const LINES = [null, "That tankard won't save you.", "Then I shall send you back."]; // both already recorded

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const gap = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const say = (s, message, ms = 2200) => s.events.push({ type: "mechanism", message, ms });
const cue = (s, sound) => s.events.push({ type: "brawl", sound });
export const floorOf = e => e.duelPhase < 2 ? e.maxHp * (2 - e.duelPhase) / 3 : 1;

/* ---- pints: shared by him and by the hoods who come after him ---- */
export function slidePint(s, from, to) {
  const m = s.midgame, dx = to.x - from.x, dy = to.y - from.y, d = Math.hypot(dx, dy) || 1, v = Math.sqrt(2 * DRAG * d);
  m.pints.push({ id: m.pintSeq = (m.pintSeq || 0) + 1, x: from.x, y: from.y, vx: dx / d * v, vy: dy / d * v, by: "stranger" });
}

// Shoved roughly at a hood, it goes to him. Shoved anywhere else, it goes where it's shoved.
function shove(s, pint, dx, dy, foes, speed = 14) {
  const mark = foes.map(e => ({ e, d: gap(e, pint) })).filter(({ e, d }) => d > .01 && ((e.x - pint.x) * dx + (e.y - pint.y) * dy) / d > .7).sort((a, b) => a.d - b.d)[0];
  if (mark) { dx = (mark.e.x - pint.x) / mark.d; dy = (mark.e.y - pint.y) / mark.d; }
  Object.assign(pint, { vx: dx * speed, vy: dy * speed, by: "jim" });
  addFx(s, "impact", pint.x, pint.y);
  cue(s, "return");
}

export function stepPints(s, dt, foes) {
  const m = s.midgame, p = s.player, a = p.attack;
  const box = a && ["tankard", "splash"].includes(a.kind) ? hitboxAt(a.timing || ATTACKS[a.kind], a.t, p, a.facing, a) : null;
  for (const k of m.pints) {
    if (box && k.swing !== a && gap(box, k) < box.r + .4) {
      k.swing = a;
      const away = a.kind === "splash" && gap(p, k) > .01;
      shove(s, k, away ? (k.x - p.x) / gap(p, k) : a.facing.x, away ? (k.y - p.y) / gap(p, k) : a.facing.y, foes);
    }
    const shot = s.projectiles.find(q => gap(q, k) < q.radius + .4);
    if (shot) { s.projectiles = s.projectiles.filter(q => q !== shot); splashAt(s, k.x, k.y, 4); shove(s, k, shot.dx, shot.dy, foes); }
    const v = Math.hypot(k.vx, k.vy);
    if (v) {
      const slow = Math.max(0, v - DRAG * dt) / v;
      k.x = clamp(k.x + k.vx * dt, ARENA[0], ARENA[2]); k.y = clamp(k.y + k.vy * dt, ARENA[1], ARENA[3]);
      k.vx *= slow; k.vy *= slow;
      if (k.by === "jim" && foes.some(e => gap(e, k) < .95)) k.vx = k.vy = 0; // stops at his feet
    }
  }
  offer(s);
}

// Nobody in his right mind would drink it. You can still ask.
const REPLIES = ["Fool me once.", "No. Look where the last one got me.", "It does smell lovely, mind."];
export function offer(s) {
  const p = s.player, k = s.midgame.pints.filter(k => !k.vx && !k.vy).sort((a, b) => gap(a, p) - gap(b, p))[0];
  let item = s.interactables.find(i => i.id === "strangers_pint");
  if (s.midgame.independent) return; // shared prompt is updated from all clone pints once per tick
  if (!k) { if (item) s.interactables = s.interactables.filter(i => i !== item); return; }
  if (!item) s.interactables.push(item = { id: "strangers_pint", w: .6, d: .6, prompt: "drink it", device: { thought: REPLIES } });
  item.x = k.x; item.y = k.y;
}
export function clearPints(s) { if (s.midgame) s.midgame.pints = []; if (s.midgame?.independent) return; s.interactables = s.interactables.filter(i => i.id !== "strangers_pint"); }

// From the caster to the nearest pint, and on from pint to pint.
export function chain(e, pints) {
  const left = [...pints], lines = [];
  let at = e;
  while (left.length) {
    left.sort((a, b) => gap(a, at) - gap(b, at));
    const k = left.shift(), d = gap(at, k);
    if (d > .05) lines.push({ x: at.x, y: at.y, dx: (k.x - at.x) / d, dy: (k.y - at.y) / d, len: d, delay: 0 });
    at = k;
  }
  return lines;
}
export function onLine(p, l, r = .53) {
  const x = p.x - l.x, y = p.y - l.y, k = clamp(x * l.dx + y * l.dy, 0, l.len);
  return Math.hypot(x - k * l.dx, y - k * l.dy) < r;
}
// The strike lands. Every pint goes up, whoever is beside it. Returns the hoods who were.
export function burst(s, foes) {
  const m = s.midgame, p = s.player, caught = foes.filter(e => m.pints.some(k => gap(e, k) <= STRANGER.near));
  for (const k of m.pints) {
    m.bursts.push({ x: k.x, y: k.y, t: 0 });
    splashAt(s, k.x, k.y, 10); addFx(s, "decal", k.x, k.y);
    if (gap(p, k) <= STRANGER.burst) hurtPlayer(s, 1, k.x, k.y, { blockable: false });
  }
  clearPints(s);
  return caught;
}

/* ---- the fight ---- */
export function startDuel(s, e, slack = 0) {
  const storm=!!s.room.midgame.originalStorm&&!s.room.rescue;
  const tries=Math.min(4,slack/6), hp=storm?STRANGER.hp:Math.round(42*(1-.08*tries)); // original storm encounter keeps full HP on retries
  Object.assign(e, { hp, maxHp: hp, armor: STRANGER.ward, poise: true, duelPhase: 0 });
  e.lessonFloor = floorOf(e);
  clearPints(s);
  Object.assign(s.midgame, { storm, slack, pints: [], bursts: [], route: null, until: 0, duel: { move: null, t: 0, wait: 50, next: 0, last: null, mark: null, pull: false, rounds: 0, shocked: false } });
}

function begin(s, e, move) { Object.assign(s.midgame.duel, { move, t: 0, mark: null, pull: false }); e.mg.move = move; e.mode = "attack"; e.t = 0; }
function finish(s, e) {
  const d = s.midgame.duel;
  Object.assign(d, { last: d.move, move: null, t: 0, wait: TIMING.wait[e.duelPhase], mark: null, pull: false });
  s.midgame.route = null; e.mg.move = null; e.mode = "idle";
}
function openUp(s, e, ticks, shocked) {
  finish(s, e);
  clearPints(s);
  s.midgame.until = s.midgame.ticks + ticks; s.midgame.duel.shocked = shocked;
  e.armor = shocked ? STRANGER.open : STRANGER.winded;
}
// Where he'll be next: a good throw from Jim, and not where he is now.
function elsewhere(s, e) {
  const p = s.player, far = ([x, y]) => Math.abs(Math.hypot(x - p.x, y - p.y) - 6.5) + (Math.hypot(x - e.x, y - e.y) < 3 ? 9 : 0);
  const [x, y] = [...SPOTS].sort((a, b) => far(a) - far(b))[0];
  return { x, y };
}
function vanish(s, e) {
  let to = s.midgame.duel.mark;
  if(to && s.midgame.independent){
    const positions=[to,...SPOTS.map(([x,y])=>({x,y}))];
    to=positions.find(q=>s.enemies.every(other=>other===e||other.hp<=0||gap(q,other)>1.25))||to;
  }
  if (!to) return;
  addFx(s, "impact", e.x, e.y); addFx(s, "splash", e.x, e.y);
  Object.assign(e, { x: to.x, y: to.y, prevX: to.x, prevY: to.y });
  addFx(s, "impact", e.x, e.y); s.midgame.duel.mark = null;
  cue(s, "rush");
}
function pour(s, e) {
  const p = s.player, d = gap(e, p) || 1, ux = (p.x - e.x) / d, uy = (p.y - e.y) / d, hand = { x: e.x + ux * .7, y: e.y + uy * .7 };
  const short = Math.max(1.6, d - 1.4), row = s.midgame.duel.move === "drag" ? Math.max(p.y, 17) : e.y + uy * short;
  for (const side of e.duelPhase ? [-2.3, 2.3] : [0]) {
    const to = s.midgame.duel.move === "drag" ? { x: p.x + side, y: row } : { x: e.x + ux * short - uy * side, y: row + ux * side };
    slidePint(s, hand, { x: clamp(to.x, ARENA[0] + .4, ARENA[2] - .4), y: clamp(to.y, ARENA[1] + .8, ARENA[3] - .4) });
  }
  s.events.push({ type: "pour" });
}
function aim(e, p, fork) {
  const angle = Math.atan2(p.y - e.y, p.x - e.x), length = Math.max(6, gap(e, p) + 1);
  return (fork ? [0, -.62, .62] : [0]).map((offset, i) => {
    const dx = Math.cos(angle + offset), dy = Math.sin(angle + offset), from = i ? 1.55 : 0;
    const end = Math.min(length, (dx > 0 ? 25.8 - e.x : e.x - 6.2) / (Math.abs(dx) || 1e-9), (dy > 0 ? 20.8 - e.y : e.y - 10.3) / (Math.abs(dy) || 1e-9));
    return { x: e.x + dx * from, y: e.y + dy * from, dx, dy, len: Math.max(0, end - from), delay: i ? TIMING.fork.second : 0 };
  }).filter(l => l.len > 0);
}
function zap(s, e, lines, age) {
  if (s.midgame.route.hit) return;
  for (const l of lines) if (age >= l.delay && age < l.delay + TIMING.strike && onLine(s.player, l))
    return void (s.midgame.route.hit = hurtPlayer(s, 1, e.x, e.y, { guardCost: 2, sourceId: e.id }));
}

function roundOf(s, e) { // "round" and "drag": pour, wait, call it down
  const m = s.midgame, d = m.duel, p = s.player, spec = TIMING[d.move], drag = d.move === "drag";
  const strike = spec.pour + (drag ? spec.call : spec.call[e.duelPhase] + (d.rounds ? 0 : spec.first)) + m.slack;
  if (drag && d.t === 0) { d.mark = { x: GATE[0], y: GATE[1] }; cue(s, "warn"); }
  if (drag && d.t === spec.away) vanish(s, e);
  if (d.t === spec.pour) {
    pour(s, e);
    if (!m.independent && !d.rounds && !m.slack) say(s, "Jim: That’s the pint. That’s the very same pint!", 2600);
    if (!drag && e.duelPhase) d.mark = elsewhere(s, e);
    if (drag) { d.pull = true; if (!m.independent) say(s, "The gate is pulling! Keep off the threshold.", 2000); }
  }
  if (!drag && e.duelPhase && d.t === spec.pour + spec.away) vanish(s, e);
  if (d.pull && d.t < strike) {
    if (!p.dodge && (!m.independent || !m.root.pullApplied)) { p.y -= STRANGER.pull / 60; if(m.independent)m.root.pullApplied=true; }
    for (const k of m.pints) { if (gap(k, e) > .95) k.y -= STRANGER.drift / 60; }
    m.pints = m.pints.filter(k => k.y > ARENA[1] - .3);
    if (p.y < 10.95 && !p.invuln) hurtPlayer(s, 1, p.x, p.y - 1, { blockable: false }); // it spits him back out
    resolveWorld(p, s.room.bounds, activeColliders(s));
  }
  if (d.t > spec.pour && !d.mark) {
    const age = d.t - strike;
    m.route ??= { caster: e.id, lines: [] };
    m.route.age = age; m.route.fire = m.ticks - age; m.route.pint = true; m.route.storm = m.storm; m.route.of = strike - spec.pour;
    if (age <= 0) m.route.lines = chain(e, m.pints);
    if (age === 0) {
      d.rounds += 1; d.pull = false;
      s.events.push({ type: "arcStrike" });
      const had = m.pints.length;
      if (burst(s, [e]).length) {
        e.hp = Math.max(e.lessonFloor, e.hp - STRANGER.shock); e.hitTick = s.tick;
        cue(s, "stumble"); addFx(s, "impact", e.x, e.y); addFx(s, "impact", e.x, e.y - .6);
        if (!m.independent) say(s, d.shocks ? "Shocked! Hit him!" : "Jim: Your round.", 1700);
        d.shocks = (d.shocks || 0) + 1;
        openUp(s, e, STRANGER.stun, true); return;
      }
      if (had && !d.shocks && !m.independent) say(s, "The lightning goes to the pint. Knock it back to him!", 2800);
    }
    if (age >= 0) zap(s, e, m.route.lines, age);
    if (age >= TIMING.strike) return finish(s, e);
  }
  d.t += 1;
}

export function stepStranger(s, e, firstHit, dt = 1 / 60) {
  const m = s.midgame, d = m.duel, p = s.player, open = m.until > m.ticks;
  m.bursts = m.bursts.filter(b => ++b.t < 16);
  if (!m.independent && (!open || p.defeated) && s.party[0]) s.party[0].cooldown = Math.max(2, s.party[0].cooldown); // Melvin only steps in on an opening
  if (p.defeated) { m.route = null; e.mg.move = null; e.mode = "idle"; d.pull = false; return; }
  p.y = Math.max(10.6, p.y);
  stepPints(s, dt, [e]);
  e.lessonFloor = floorOf(e);
  e.hp = Math.max(e.lessonFloor, e.hp);
  if (e.duelPhase < 2 && e.hp <= e.lessonFloor + 1e-6 && d.move !== "turn") {
    e.duelPhase += 1; d.stage = e.duelPhase; e.lessonFloor = floorOf(e); m.until = 0;
    clearPints(s); m.route = null;
    begin(s, e, "turn"); d.next = 0; e.armor = 0;
    d.mark = { x: SPOTS[0][0], y: SPOTS[0][1] };
    cue(s, "roar"); if (!m.independent) s.events.push({ type: "strangerLine", text: LINES[e.duelPhase] });
    return;
  }
  if (open) return;
  if (d.move !== "turn") e.armor = STRANGER.ward;
  if (!d.move) {
    if (--d.wait > 0) return;
    // Crowd him and he's gone. He needs room to slide a pint.
    if (gap(e, p) < 2.8 && d.last !== "blink") return begin(s, e, "blink");
    return begin(s, e, (m.storm?PLAN:LEGACY_PLAN)[e.duelPhase][d.next++ % (m.storm?PLAN:LEGACY_PLAN)[e.duelPhase].length]);
  }
  e.t = Math.min(48, d.t);
  if (d.move === "turn") { if (d.t === 40) vanish(s, e); if (++d.t >= TIMING.turn) finish(s, e); return; }
  if (d.move === "blink") {
    if (d.t === 0) d.mark = elsewhere(s, e);
    if (d.t === TIMING.blink.away) { vanish(s, e); finish(s, e); d.wait = 14; return; }
    d.t += 1; return;
  }
  if (d.move === "round" || d.move === "drag") return roundOf(s, e);

  const fork = d.move === "fork", age = d.t - TIMING[d.move].windup - m.slack;
  m.route ??= { caster: e.id, lines: [] };
  m.route.age = age; m.route.fire = m.ticks - age; m.route.fork = fork; m.route.storm = m.storm;
  if (age <= -TIMING.lock) m.route.lines = aim(e, p, fork);
  // Between the first bolt and the fork he's wide open to a smack.
  if (fork && age > 0 && age < TIMING.fork.second && s.events.slice(firstHit).some(h => h.type === "hit" && h.id === e.id && h.dummy === false && !h.splash && !h.ranged)) {
    if (!m.independent) say(s, "Cast broken!", 900); cue(s, "stumble");
    return openUp(s, e, 95, false);
  }
  if (age === 0 || (fork && age === TIMING.fork.second)) s.events.push({ type: "arcStrike" });
  zap(s, e, m.route.lines, age);
  if (age >= (fork ? TIMING.fork.second : 0) + TIMING.strike) return openUp(s, e, 62, false);
  d.t += 1;
}

export const strangerCall = m => m.until > m.ticks ? (m.duel?.shocked ? "Shocked! Hit him!" : "Winded · Strike now!")
  : m.duel?.pull ? "The gate is open" : m.pints?.length ? "Give him his pint back" : ["The first round", "Two pints", "The last round"][m.duel?.stage ?? 0];
export const snapStranger = m => ({ pints: m.pints.map(k => ({ id: k.id, x: k.x, y: k.y, moving: !!(k.vx || k.vy) })), bursts: m.bursts.map(b => ({ ...b })), mark: m.duel?.mark ? { ...m.duel.mark } : null, pull: !!m.duel?.pull });
