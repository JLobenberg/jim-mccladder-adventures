// The Long Way Down (Claude Dungeon 2). Simulation for an inn that keeps moving:
//   bells      swap day and night everywhere; sun doors and moon doors trade places
//   turntable  a bridge that points north-south or east-west over the drop
//   fights     doors bar themselves until a room is cleared
//   veils      walls that were never really there
//   walk       a corridor that repeats until Jim notices what is different
//   checkpoints, silver spoons, and lamps in the dark
// Each floor describes its own pieces in room.inn. Progress is ordinary story
// flags, so it follows Jim between floors, retries and reloads.
import { ATTACKS, hitboxAt } from "./attacks.js";
import { insideRect } from "./freight.js";
import { buildEnemy } from "./enemies.js";
import { addFx } from "./fx.js";

export const TURN_TICKS = 54, WALK_STEPS = 4, SPOONS = 6;
const say = (state, message) => state.events.push({ type: "mechanism", message });
const cue = (state, sound) => state.events.push({ type: "inn", sound });

// A door's rule: plain story conditions. Kept pure so the solver in the tests asks the same question.
export const doorOpen = (door, matches) => matches(door.when);
export const isNight = story => !!story.get("inn_night");
export const spoonCount = story => Number(story.get("inn_spoons")) || 0;

// Which way the bridge lies: cells of the drop it covers.
export function bridgeCells(turn, across) {
  const out = [];
  for (let n = -turn.outer; n < turn.outer; n++) for (let s = -1; s <= 1; s++) {
    const x = turn.x + (across ? n : s), y = turn.y + (across ? s : n);
    out.push(x + "," + y);
  }
  return new Set(out);
}

export function installInn(state, story) {
  const inn = state.room.inn;
  if (!inn) return;
  const flags = story.toJSON().flags;
  if (!("inn_night" in flags)) story.apply({ inn_night: false });
  story.apply({ inn_busy: false }); // a reload mid-fight starts that fight over
  for (const f of inn.fights || []) if (!story.get(f.flag) && story.get(f.flag + "_on")) story.apply({ [f.flag + "_on"]: false, ...(f.trigger && { [f.trigger]: false }) });
  state.inn = { base: state.colliders, turning: 0, angle: story.get("inn_turn") ? 1 : 0, struck: 0, fight: null, moved: 0, walk: 0, wrong: 0, night: isNight(story) };
  const p = inn.checkpoints?.[Number(story.get("cp_" + state.room.id)) - 1];
  if (p) state.retryPoint = { x: p.at[0], y: p.at[1] };
  drops(state, story);
  doors(state, story);
}

// The drop blocks Jim, never a shot. One box per run of cells keeps it cheap.
function drops(state, story) {
  const { inn } = state.room, turn = inn.turn, open = new Set();
  if (turn && !state.inn.turning) for (const c of bridgeCells(turn, !!story.get("inn_turn"))) open.add(c);
  for (const plank of inn.planks || []) if (story.get(plank.flag)) for (const [x, y] of plank.cells) open.add(x + "," + y);
  const rows = new Map();
  for (const [x, y] of inn.chasm || []) if (!open.has(x + "," + y)) rows.set(y, [...(rows.get(y) || []), x]);
  const boxes = [];
  for (const [y, xs] of rows) {
    xs.sort((a, b) => a - b);
    for (let i = 0, from = 0; i < xs.length; i++) if (xs[i + 1] !== xs[i] + 1) { const w = i - from + 1; boxes.push({ kind: "channel", x: xs[from] + w / 2, y: y + .5, w, h: 1 }); from = i + 1; }
  }
  state.colliders = [...state.inn.base, ...boxes];
}

const beyond = (p, [l, t, r, b], m) => p.x < l - m || p.x > r + m || p.y < t - m || p.y > b + m;
const inGate = (o, g, r) => Math.abs(o.x - g.x) < g.w / 2 + r && Math.abs(o.y - g.y) < g.h / 2 + r;
// Doors follow their rule, but never close on anybody.
function doors(state, story) {
  const set = {};
  for (const d of state.room.inn.doors) {
    const g = state.gates.find(o => o.id === d.id);
    let open = doorOpen(d, when => story.matches(when));
    if (!open && g.open) open = [state.player, ...state.enemies.filter(e => e.hp > 0)].some(o => inGate(o, g, o.radius));
    if (!!story.get(g.openWhen) !== open) set[g.openWhen] = open;
    g.open = open;
  }
  if (Object.keys(set).length) story.apply(set);
}

export function ringBell(state, story) {
  if (state.inn.struck > 0) return "";
  state.inn.struck = 45;
  const night = !isNight(story);
  story.apply({ inn_night: night, inn_rung: true });
  cue(state, "bell");
  const first = !story.get(night ? "told_night" : "told_day");
  if (first) story.apply({ [night ? "told_night" : "told_day"]: true });
  say(state, night ? (first ? "Night falls all through the inn. Moon doors open. The guests get up." : "Night.") :
    (first ? "Morning, at the pull of a rope. Sun doors open. The guests lie down." : "Morning."));
  return "";
}
export function turnBridge(state, story) {
  if (state.inn.turning > 0) return "";
  const turn = state.room.inn.turn;
  if (Math.hypot(state.player.x - turn.x, state.player.y - turn.y) > 3.4 && Math.max(Math.abs(state.player.x - turn.x), Math.abs(state.player.y - turn.y)) < turn.outer - 2.4)
    return "Stand off the bridge first.";
  state.inn.turning = TURN_TICKS;
  story.apply({ inn_turn: !story.get("inn_turn") });
  drops(state, story);
  cue(state, "turn");
  return "";
}
export function takeSpoon(state, story, a) {
  if (story.get(a.spoon)) return "Just the shape of a spoon, in dust.";
  story.apply({ [a.spoon]: true, inn_spoons: { add: 1 } });
  cue(state, "secret");
  const n = spoonCount(story);
  return `Silver spoon ${n} of ${SPOONS}.` + (n === SPOONS ? " That’s the full set. The Snug has a cupboard for these." : "");
}
export function pullRope(state, story, a) {
  const rope = state.room.inn.ropes;
  if (story.get(rope.flag)) return "The ropes hang still. Somebody’s been answered.";
  const n = Number(story.get("rope_step")) || 0;
  cue(state, "bell");
  if (rope.order[n] !== a.rope) { story.apply({ rope_step: 0, rope_misses: { add: 1 } }); return Number(story.get("rope_misses")) >= 2 ? "Silence. They’d want answering in the order they complained." : "Silence. Not that one. Not yet."; }
  story.apply({ rope_step: n + 1, ...(n + 1 === rope.order.length && { [rope.flag]: true }) });
  return n + 1 === rope.order.length ? "Four bells answer, far off. Then a door unlocks where there’s no room for a room." : ["A bell answers.", "A second bell.", "A third."][n];
}
export function lightLamp(state, story, a) {
  if (story.get(a.lamp)) return "It’s burning grand.";
  story.apply({ [a.lamp]: true, lamps_lit: { add: 1 } });
  cue(state, "lamp");
  const n = Number(story.get("lamps_lit"));
  return n < 3 ? `The lamp catches. ${n} of 3.` : "Three lamps burning. Something heavy lifts at the Pit Head.";
}

// ---- Rooms that lock ------------------------------------------------------
function fights(state, story) {
  const s = state.inn, p = state.player;
  if (s.fight) {
    const f = s.fight, crew = state.enemies.filter(e => f.crew.includes(e.id));
    // Beaten, or carried back to a checkpoint: open up and let him try again.
    if (p.defeated || beyond(p, f.spec.room, 2)) { endFight(state, story, false); return; }
    if (crew.some(e => e.hp > 0)) return;
    const wave = f.spec.waves[f.wave];
    if (wave) {
      if (f.pause-- > 0) return;
      f.wave += 1; f.pause = 40;
      story.apply({ [f.spec.flag + "_wave"]: f.wave });
      for (const spec of wave) {
        const e = buildEnemy({ ...spec, zone: f.spec.rect, sight: 30 });
        e.provoked = true;
        state.enemies.push(e); f.crew.push(e.id);
        addFx(state, "impact", e.x, e.y);
      }
      cue(state, "wave");
      say(state, f.spec.lines?.[f.wave - 1] || "More of them.");
      return;
    }
    story.apply({ [f.spec.flag]: true });
    say(state, f.spec.done || "Quiet again. The doors unbar.");
    cue(state, "secret");
    endFight(state, story, true);
    return;
  }
  for (const spec of state.room.inn.fights || []) {
    if (story.get(spec.flag) || p.defeated) continue;
    if (spec.trigger ? !story.get(spec.trigger) : !insideRect(p, spec.rect)) continue;
    if (!insideRect(p, spec.rect)) continue;
    // A second try picks up at the wave that beat him.
    s.fight = { spec, wave: Math.max(0, (Number(story.get(spec.flag + "_wave")) || 0) - 1), pause: 25, crew: state.enemies.filter(e => spec.asleep?.includes(e.id)).map(e => e.id) };
    story.apply({ [spec.flag + "_on"]: true, inn_busy: true });
    if (spec.start) say(state, spec.start);
    cue(state, "bar");
    return;
  }
}
function endFight(state, story, won) {
  const f = state.inn.fight;
  state.inn.fight = null;
  story.apply({ inn_busy: false, ...(!won && { [f.spec.flag + "_on"]: false, ...(f.spec.trigger && { [f.spec.trigger]: false }) }) });
}

// ---- The corridor that never ends -------------------------------------------
// The floor is the same crossing laid out three by three. Jim only ever stands
// in the middle one: leaving it puts him back where he would have come in.
export const walkAnswer = step => ["west", "north", "north", "east"][step % 4];
function walking(state, story) {
  const w = state.room.inn.walk, s = state.inn, p = state.player;
  if (!w || !insideRect(p, w.all)) return;
  const [l, t, r, b] = w.cell, W = r - l, H = b - t;
  const out = p.x < l ? "west" : p.x >= r ? "east" : p.y < t ? "north" : p.y >= b ? "south" : null;
  if (!out) return;
  const shift = (dx, dy) => { for (const k of ["x", "prevX"]) p[k] += dx; for (const k of ["y", "prevY"]) p[k] += dy; s.moved = { dx, dy, tick: state.tick }; };
  if (out === "south") { s.leave = w.lobby; return; }
  if (out === walkAnswer(s.walk)) {
    s.walk += 1; s.wrong = 0;
    cue(state, "lamp");
    if (s.walk === WALK_STEPS) { story.apply({ walk_done: true }); s.leave = w.room; return; }
  } else {
    s.walk = 0; s.wrong += 1;
    cue(state, "lost");
    say(state, s.wrong === 1 ? "The table’s been cleared. Didn’t he just leave this room?" : s.wrong === 2 ? "Same table. Same chair. Something about the lamps, though." : "Three lamps lit and one gone out. Follow the one that’s gone out.");
  }
  shift(out === "west" ? W : out === "east" ? -W : 0, out === "north" ? H : 0);
}

function struck(state, o) {
  const p = state.player, a = p.attack;
  const shot = state.projectiles.find(q => Math.hypot(q.x - o.x, q.y - o.y) < q.radius + .75);
  if (shot) { state.projectiles = state.projectiles.filter(q => q !== shot); return true; }
  if (a?.kind !== "tankard") return false;
  const box = hitboxAt(a.timing || ATTACKS.tankard, a.t, p, a.facing, a);
  return !!box && Math.hypot(o.x - box.x, o.y - box.y) < box.r + .5;
}

export function tickInn(state, story) {
  const inn = state.room.inn, s = state.inn, p = state.player;
  if (!inn || !s) return;
  if (s.struck > 0) s.struck -= 1;
  else if (inn.bells.some(b => struck(state, b))) ringBell(state, story);
  const across = story.get("inn_turn") ? 1 : 0;
  if (s.turning > 0) { s.turning -= 1; if (!s.turning) { drops(state, story); cue(state, "clunk"); } }
  s.angle = across ? 1 - s.turning / TURN_TICKS : s.turning / TURN_TICKS;
  const laid = (inn.planks || []).filter(o => story.get(o.flag)).length;
  if (laid !== s.laid) { s.laid = laid; if (!s.turning) drops(state, story); }
  fights(state, story);
  for (const v of inn.veils || []) if (!story.get(v.flag) && v.cells.some(c => insideRect(p, c))) {
    story.apply({ [v.flag]: true, inn_secrets: { add: 1 } });
    cue(state, "secret");
    say(state, v.line || "The wall was never there.");
  }
  (inn.checkpoints || []).forEach((c, i) => {
    if (insideRect(p, c.rect) && Number(story.get("cp_" + state.room.id)) !== i + 1) { story.apply({ ["cp_" + state.room.id]: i + 1 }); state.retryPoint = { x: c.at[0], y: c.at[1] }; }
  });
  walking(state, story);
  if (inn.knock && !story.get("inn_end") && state.tick % 1500 === 800) cue(state, "knock");
  s.night = isNight(story);
  doors(state, story);
}

export function snapInn(state) {
  const s = state.inn;
  if (!s) return null;
  return { angle: s.angle, night: s.night, struck: s.struck, walk: s.walk, wrong: s.wrong, leave: s.leave || null, moved: s.moved, fighting: !!s.fight };
}
