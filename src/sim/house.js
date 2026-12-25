// The Temporary House (Claude Dungeon 3). Simulation for a building made of walls that roll:
//   walls    partitions on castors. A shove sends one to the other end of its rail
//   road     the walls standing across the old road. Clear them all and it runs straight
//   bells    supper goes to the rooms with somebody in them
//   press    three drums make a statement. A true one opens the drawer it was filed in
//   scale    a gate that lets goods through and turns passengers back
//   post     one undelivered letter
// Every room describes its own pieces in room.house. Progress is ordinary story flags,
// so it survives travel, defeat and reloading. The Night Porter is in sim/porter.js.
import { ATTACKS, hitboxAt } from "./attacks.js";
import { insideRect } from "./freight.js";
import { installPorter, tickPorter, shoveSlab } from "./porter.js";

export const SLIDE_TICKS = 24;
const say = (state, message) => message && state.events.push({ type: "mechanism", message });
const cue = (state, sound) => state.events.push({ type: "inn", sound });
const home = (spec, stop) => ({ x: spec.x + (stop ? spec.dx : 0), y: spec.y + (stop ? spec.dy : 0) });
export const touches = (box, x, y, r) => {
  const dx = Math.max(0, Math.abs(x - box.x) - box.w / 2), dy = Math.max(0, Math.abs(y - box.y) - box.h / 2);
  return dx * dx + dy * dy < r * r;
};

// Which face of a wall somebody is standing at. A wall across a corridor is shoved from its long side.
export const sideOf = (spec, wall, from) => spec.w > spec.h ? (from.y < wall.y ? "north" : "south") : (from.x < wall.x ? "west" : "east");
// Kept pure so the solver in the tests asks the same question as the game.
export const canShove = (spec, side, get) => !(spec.brake && !get(spec.brake)) && (!spec.only || spec.only === side || !!get(spec.id + "_free"));

export function installHouse(state, story) {
  const house = state.room.house;
  if (!house) return;
  const walls = (house.walls || []).map(spec => ({ id: spec.id, kind: "partition", ...home(spec, story.get(spec.id)), w: spec.w, h: spec.h, spec, t: 0 }));
  state.colliders.push(...walls);
  const handles = walls.map(wall => ({ id: wall.id, x: wall.x, y: wall.y + wall.h / 2, w: wall.w, d: wall.h, prompt: wall.spec.prompt || "shove the wall", device: { control: "shove", wall } }));
  state.interactables = [...state.interactables, ...handles];
  state.house = { walls, handles, swing: null, load: 0, stood: 0, told: "" };
  installPorter(state, story);
}

const place = (state, wall, x, y) => {
  wall.x = x; wall.y = y;
  const handle = state.house.handles.find(h => h.device.wall === wall);
  handle.x = x; handle.y = y + wall.h / 2;
};

export function shoveWall(state, story, wall, from = state.player) {
  const { spec } = wall;
  if (wall.slab) return shoveSlab(state, wall, from);
  if (wall.t > 0) return "";
  if (!canShove(spec, sideOf(spec, wall, from), story.get)) return spec.held || "There’s a brake on it. On the far side, naturally.";
  const to = home(spec, !story.get(spec.id));
  // The whole run of the rail has to be clear. Jim is behind the wall, so he is only ever in the way of a shot.
  const path = { x: (wall.x + to.x) / 2, y: (wall.y + to.y) / 2, w: wall.w + Math.abs(to.x - wall.x), h: wall.h + Math.abs(to.y - wall.y) };
  if (state.enemies.some(e => e.hp > 0 && !e.disabled && touches(path, e.x, e.y, e.radius - .05))) return "Somebody’s standing in the way of it.";
  if (touches(path, state.player.x, state.player.y, state.player.radius - .06)) return "Stand clear of the rail first.";
  const first = !story.get(spec.id + "_free");
  story.apply({ [spec.id]: !story.get(spec.id), [spec.id + "_free"]: true, [state.room.house.counter || "tr_shoves"]: { add: 1 }, ...(first && spec.set), ...(spec.group && { [spec.group]: { add: 1 } }) });
  Object.assign(wall, { t: SLIDE_TICKS, from: { x: wall.x, y: wall.y }, to });
  cue(state, "turn");
  if (first && spec.secret) cue(state, "secret");
  const { road } = state.room.house;
  if (road && !story.get(road.flag) && road.walls.every(id => story.get(id))) {
    story.apply({ [road.flag]: true });
    cue(state, "secret");
    return road.message;
  }
  return first ? spec.say || "" : "";
}

// ---- Supper ----------------------------------------------------------------
export function pullBell(state, story, room) {
  const { bells } = state.room.house;
  if (story.get(bells.flag)) return "Supper’s gone up.";
  story.apply({ ["ring_" + room]: !story.get("ring_" + room) });
  cue(state, "bell");
  return "Room " + room + (story.get("ring_" + room) ? " · Flag up." : " · Flag down.");
}
export function serveSupper(state, story) {
  const { bells } = state.room.house;
  if (story.get(bells.flag)) return "Supper’s gone up.";
  const up = bells.rooms.filter(n => story.get("ring_" + n));
  if (!up.length) return "No flags up. The hatch waits for somebody to be hungry.";
  const wasted = up.find(n => !bells.answer.includes(n)), missed = bells.answer.find(n => !up.includes(n));
  if (!wasted && !missed) { story.apply({ [bells.flag]: true }); cue(state, "secret"); return bells.done; }
  story.apply({ [bells.flag + "_misses"]: { add: 1 } });
  cue(state, "clunk");
  return wasted ? `The tray for Room ${wasted} comes back untouched. Dust on the spoon.` :
    missed === bells.self ? bells.selfHint : `A thump on the pipes. Somebody in Room ${missed} hasn’t been fed.`;
}

// ---- The statement press -----------------------------------------------------
export const drumWord = (press, story, n) => press.drums[n][Number(story.get("drum_" + n)) || 0];
export function turnDrum(state, story, n) {
  const { press } = state.room.house;
  story.apply({ ["drum_" + n]: ((Number(story.get("drum_" + n)) || 0) + 1) % press.drums[n].length });
  cue(state, "clunk");
  return ["What I saw: ", "Who had it: ", "Where: "][n] + drumWord(press, story, n) + ".";
}
export function fileStatement(state, story) {
  const { press } = state.room.house, words = press.drums.map((_, n) => drumWord(press, story, n));
  const file = press.files.find(f => f.words.every((w, n) => w === words[n]));
  if (!file) {
    story.apply({ press_misses: { add: 1 } });
    cue(state, "clunk");
    return "No such statement on file.";
  }
  if (story.get(file.flag)) return "Already filed.";
  story.apply({ [file.flag]: true, ...file.set });
  cue(state, file.quiet ? "bar" : "secret");
  return file.message;
}

// ---- Form 3 ------------------------------------------------------------------
export function signForm(state, story, form) {
  if (story.get(form.flag)) return "Released. By himself, to himself.";
  const missing = form.stamps.filter(([flag]) => !story.get(flag)).map(([, name]) => name);
  if (missing.length) { story.apply({ [form.flag + "_read"]: true }); return "Form 3, Release of a Guest. Still needs: " + missing.join(", ") + "."; }
  story.apply({ [form.flag]: true });
  cue(state, "bar");
  return form.done;
}

// ---- Please wait -------------------------------------------------------------
export function ringForAssistance(state, story) {
  const { queue } = state.room.house, group = state.house.walls.filter(w => w.spec.group === queue.group);
  const n = Number(story.get("queue_rang")) || 0;
  for (const wall of group) {
    const to = home(wall.spec, false), path = { ...wall, x: (wall.x + to.x) / 2, y: (wall.y + to.y) / 2, w: wall.w + Math.abs(to.x - wall.x), h: wall.h + Math.abs(to.y - wall.y) };
    if ([state.player, ...state.enemies.filter(e => e.hp > 0)].some(o => touches(path, o.x, o.y, o.radius - .05))) return "‘Kindly stand clear of the walls.’";
  }
  for (const wall of group) if (story.get(wall.id)) Object.assign(wall, { t: SLIDE_TICKS, from: { x: wall.x, y: wall.y }, to: home(wall.spec, false) });
  story.apply({ queue_rang: n + 1, ...Object.fromEntries(group.map(w => [w.id, false])) });
  cue(state, "bell");
  return queue.lines[Math.min(n, queue.lines.length - 1)];
}

// ---- Goods only ----------------------------------------------------------------
export const sacksOn = (scale, get) => scale.sacks.reduce((n, s) => n + (get(s.flag) ? s.stone : 0), 0);
export function liftSack(state, story, a) {
  const { scale } = state.room.house;
  if (story.get(scale.flag)) return "The gate’s up. Leave it be.";
  story.apply({ [a.sack]: !story.get(a.sack) });
  cue(state, "clunk");
  return (story.get(a.sack) ? "Hung on the beam: " : "Taken off: ") + a.stone + " stone.";
}
export function takeLabel(state, story) {
  const { scale } = state.room.house;
  if (story.get(scale.flag)) return "He’s keeping the label. It suits him.";
  const n = (Number(story.get("tr_label")) || 0) % scale.labels.length + 1;
  story.apply({ tr_label: n });
  cue(state, "clunk");
  return scale.labels[n - 1].take;
}
function weighing(state, story) {
  const { scale } = state.room.house, s = state.house;
  const on = insideRect(state.player, scale.rect), load = sacksOn(scale, story.get) + (on ? scale.jack : 0);
  s.load = load; s.onPlate = on;
  if (story.get(scale.flag)) return;
  if (!on) { s.stood = 0; s.told = ""; return; }
  const n = Number(story.get("tr_label")) || 0, label = scale.labels[n - 1], key = n + ":" + load;
  if (key !== s.key) { s.key = key; s.stood = 0; }
  if (++s.stood !== 50 || s.told === key) return;
  s.told = key;
  if (label && label.stone === load) {
    story.apply({ [scale.flag]: true });
    cue(state, "secret"); cue(state, "bar");
    return say(state, scale.done);
  }
  cue(state, "clunk");
  say(state, !label ? "The gate stays down. NO LABEL. It thinks he’s a passenger." : label.stone ?
    `The needle says ${load} stone. The label says ${label.stone}. ${load > label.stone ? "Too heavy." : "Too light."}` : label.refused);
}

// A shot or a smack is as good as a shoulder. One wall per swing.
function knocked(state, story) {
  const s = state.house, p = state.player, a = p.attack?.kind === "tankard" ? p.attack : null;
  const box = a && s.swing !== a ? hitboxAt(a.timing || ATTACKS.tankard, a.t, p, a.facing, a) : null;
  if (!a) s.swing = null;
  for (const wall of s.walls) {
    const shot = state.projectiles.find(q => touches(wall, q.x + q.dx * .3, q.y + q.dy * .3, q.radius));
    if (!shot && !(box && touches(wall, box.x, box.y, box.r - .1))) continue;
    if (shot) state.projectiles = state.projectiles.filter(q => q !== shot);
    else s.swing = a;
    say(state, shoveWall(state, story, wall, shot ? { x: shot.x - shot.dx, y: shot.y - shot.dy } : p));
    return;
  }
}

export function tickHouse(state, story) {
  const s = state.house, { house } = state.room;
  if (!s) return;
  knocked(state, story);
  for (const wall of s.walls) if (wall.t > 0) {
    wall.t -= 1;
    const k = 1 - wall.t / SLIDE_TICKS, ease = k * k * (3 - 2 * k);
    place(state, wall, wall.from.x + (wall.to.x - wall.from.x) * ease, wall.from.y + (wall.to.y - wall.from.y) * ease);
    if (!wall.t) cue(state, "clunk");
  }
  if (house.scale) weighing(state, story);
  if (state.porter) tickPorter(state, story);
}

export function useHouse(state, story, a) {
  if (a.control === "shove") return shoveWall(state, story, a.wall);
  if (a.control === "bellpull") return pullBell(state, story, a.room);
  if (a.control === "serve") return serveSupper(state, story);
  if (a.control === "drum") return turnDrum(state, story, a.drum);
  if (a.control === "file") return fileStatement(state, story);
  if (a.control === "form") return signForm(state, story, a);
  if (a.control === "assist") return ringForAssistance(state, story);
  if (a.control === "sack") return liftSack(state, story, a);
  if (a.control === "label") return takeLabel(state, story);
}
export const HOUSE_CONTROLS = new Set(["shove", "bellpull", "serve", "drum", "file", "form", "assist", "sack", "label"]);

export function snapHouse(state) {
  const s = state.house;
  if (!s) return null;
  return { load: s.load, onPlate: !!s.onPlate, walls: s.walls.map(w => ({ id: w.id, x: w.x, y: w.y, moving: w.t > 0 || !!w.v })) };
}
