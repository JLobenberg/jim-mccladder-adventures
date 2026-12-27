// Rolling barrels. One rule: a shoved barrel rolls until something stops it.
// Walls, stones, shut gates, other barrels and Jim all stop one. A channel swallows the
// first barrel to reach it and becomes a crossing. Shutters stay open only while
// their plate carries weight, so the same shutter can be a route or a buffer.
//
// Data lives in room.casks (see src/data/world/claudeDungeon.js):
//   zones    { id, homes:[[x,y]], keep?, refill?, tally? }  one bell resets one zone
//   plates   { flag, x, y, heavy? }         held by a resting barrel or by Jim (heavy: barrels only)
//   channels [[x,y]]   lips [[x,y]]         lips stop barrels, never Jim
//   posts    { x, y, flag }                 stones that rise once their flag is set
//   cracks   { gate, flag, message }        gates a rolling barrel smashes open
//   A zone may also give each barrel a tone. Smacking it then knocks on it first (src/sim/knocks.js).
// Cells are whole tiles. Everything is saved as ordinary story numbers when it comes to rest.
import { activeColliders } from "./gates.js";
import { hitboxAt, phaseAt, ATTACKS } from "./attacks.js";
import { hurtEnemy } from "./enemies.js";
import { addFx, splashAt } from "./fx.js";
import { knockCask, prizeTaken } from "./knocks.js";

export const CASK = { ticksPerTile: 6, reach: 0.95, damage: 3, bossDamage: 5, refill: 210, idle: 540 };
const SUNK = 50000, GONE = 99999, ROW = 200;

export const caskFlag = (zone, i) => "cask_" + zone + "_" + i;
const encode = c => c.gone ? GONE : 1 + c.cx + c.cy * ROW + (c.sunk ? SUNK : 0);
const note = (state, story, c) => {
  const atHome = !c.gone && !c.sunk && c.cx === c.home[0] && c.cy === c.home[1];
  story.apply({ [c.id]: atHome ? false : encode(c) });
};
const sound = (state, name) => state.events.push({ type: "cask", sound: name });
const say = (state, message) => state.events.push({ type: "mechanism", message });

export function installCasks(state, story) {
  const spec = state.room.casks;
  if (!spec) return;
  state.caskBase = state.colliders;
  state.casks = spec.zones.flatMap(zone => zone.homes.map((home, i) => {
    const c = { id: caskFlag(zone.id, i), i, zone, home, dir: null, t: 0, hit: [], idle: 0, kind: "cask", w: 1, h: 1, cx: home[0], cy: home[1], sunk: false, gone: false };
    const n = Number(story.get(c.id)) || 0;
    if (n === GONE) c.gone = true;
    else if (n > 0) {
      const at = (n - 1) % SUNK;
      c.sunk = n > SUNK; c.cx = at % ROW; c.cy = Math.floor(at / ROW);
    }
    if (prizeTaken(story, c)) c.gone = true;
    settle(c);
    return c;
  }));
  state.interactables = [...state.interactables, ...state.casks.map(c => c.use = {
    id: c.id, x: c.x, y: c.y + .5, w: 1, d: 1, prompt: c.zone.tones ? "knock on the cask" : "shove the barrel", device: { cask: c }
  })];
  refresh(state, story);
  holdPlates(state, story);
}

function settle(c) {
  c.x = c.prevX = c.cx + .5;
  c.y = c.prevY = c.cy + .5;
  if (c.use) { c.use.x = c.x; c.use.y = c.y + .5; }
}

const sunkAt = (state, x, y) => state.casks.some(c => c.sunk && c.cx === x && c.cy === y);
const channelAt = (state, x, y) => state.room.casks.channels.some(([a, b]) => a === x && b === y);

// Static walls first, then whatever the barrels have changed.
function refresh(state, story) {
  const { channels, posts } = state.room.casks;
  const tile = (kind, x, y) => ({ kind, x: x + .5, y: y + .5, w: 1, h: 1 });
  // Somebody who has since joined the party no longer stands at their old post.
  const base = state.caskBase.filter(b => !b.until || !story.get(b.until));
  state.colliders = [...base,
    ...channels.filter(([x, y]) => !sunkAt(state, x, y)).map(([x, y]) => tile("channel", x, y)),
    ...posts.filter(p => story.get(p.flag)).map(p => tile("post", p.x, p.y)),
    ...state.casks.filter(c => !c.sunk && !c.gone)];
  state.caskPosts = posts.filter(p => story.get(p.flag)).length;
  const live = new Set(state.casks.filter(c => !c.sunk && !c.gone).map(c => c.use));
  const others = state.interactables.filter(i => !i.device?.cask);
  state.interactables = [...others, ...live];
}

const touches = (o, box, r) => Math.abs(o.x - box.x) < box.w / 2 + r && Math.abs(o.y - box.y) < box.h / 2 + r;

// A plate is held by a barrel at rest, or by Jim standing on it. A shutter
// can't close through anything standing in its way.
export function holdPlates(state, story) {
  const p = state.player, set = {};
  for (const plate of state.room.casks.plates) {
    let held = state.casks.some(c => !c.gone && !c.sunk && !c.dir && c.cx === plate.x && c.cy === plate.y) ||
      (!plate.heavy && !p.defeated && Math.hypot(p.x - plate.x - .5, p.y - plate.y - .5) < .62);
    const gates = state.gates.filter(g => g.openWhen === plate.flag);
    if (!held && story.get(plate.flag)) held = gates.some(g => touches(p, g, p.radius) ||
      state.casks.some(c => !c.gone && !c.sunk && touches(c, g, .45)) ||
      state.enemies.some(e => e.hp > 0 && touches(e, g, e.radius)));
    if (!!story.get(plate.flag) !== held) {
      set[plate.flag] = held;
      sound(state, held ? "plate" : "shut");
    }
    for (const g of gates) g.open = held;
  }
  if (Object.keys(set).length) story.apply(set);
}

function obstacle(state, c, x, y) {
  if (state.room.casks.lips.some(([a, b]) => a === x && b === y)) return true;
  const at = { x: x + .5, y: y + .5 };
  if (touches(state.player, { ...at, w: 1, h: 1 }, state.player.radius - .08)) return true;
  return activeColliders(state).find(w => w !== c && w.kind !== "channel" && touches(at, w, .3));
}

const DIRS = { east: [1, 0], west: [-1, 0], south: [0, 1], north: [0, -1] };
export function shoveCask(state, story, c, [dx, dy]) {
  if (c.gone || c.sunk || c.dir) return "";
  if (c.zone.tones) {
    const answer = knockCask(state, story, c);
    if (answer.open) { smash(state, story, c); return ""; }
    if (!answer.rolls) return "";
  }
  if (state.casks.some(o => o.dir && o.zone === c.zone)) return "Let the other one settle first.";
  c.dir = [dx, dy];
  // The barrel's own weight leaves its plate before it moves off.
  holdPlates(state, story);
  const wall = obstacle(state, c, c.cx + dx, c.cy + dy);
  if (wall && !crackOf(state, wall)) {
    c.dir = null;
    holdPlates(state, story);
    sound(state, "knock");
    return "";
  }
  Object.assign(c, { t: 0, hit: [], idle: 0, felled: 0 });
  if (c.zone.wake) story.apply({ [c.zone.wake]: true });
  sound(state, "roll");
  return "";
}

// Shove away from Jim, along whichever axis he is standing on.
export function shoveFrom(state, story, c) {
  const p = state.player, dx = c.x - p.x, dy = c.y - p.y;
  const across = Math.abs(dx) > Math.abs(dy);
  if (Math.min(Math.abs(dx), Math.abs(dy)) > .72) return "Stand square behind the barrel.";
  return shoveCask(state, story, c, across ? [Math.sign(dx), 0] : [0, Math.sign(dy)]);
}

const crackOf = (state, wall) => typeof wall === "object" &&
  state.room.casks.cracks.find(k => wall.id === "gate:" + k.gate);

function smash(state, story, c) {
  c.gone = true; c.dir = null; c.idle = 0;
  for (let i = 0; i < 3; i++) addFx(state, "impact", c.x + (i - 1) * .4, c.y);
  splashAt(state, c.x, c.y, 12);
  sound(state, "smash");
  note(state, story, c);
  refresh(state, story);
}

function rest(state, story, c) {
  c.dir = null;
  settle(c);
  note(state, story, c);
  sound(state, "thump");
  if (c.zone.tally && c.felled !== undefined) {
    const n = c.felled, total = c.zone.tally.length;
    if (n) say(state, n === total ? "STRIKE! All " + total + " hens, one barrel." : n + (n === 1 ? " hen" : " hens") + " down. " + (n > total / 2 ? "Respectable." : "The rest have noticed."));
    if (n === total) story.apply({ cask_strike: true });
  }
}

function roll(state, story, c) {
  const [dx, dy] = c.dir;
  c.prevX = c.x; c.prevY = c.y;
  if (c.t === 0) {
    const wall = obstacle(state, c, c.cx + dx, c.cy + dy);
    const crack = wall && crackOf(state, wall);
    if (crack) {
      story.apply({ [crack.flag]: true });
      const gate = state.gates.find(g => g.id === crack.gate);
      gate.open = true;
      say(state, crack.message);
      return smash(state, story, c);
    }
    if (wall) return rest(state, story, c);
  }
  c.t += 1;
  c.x += dx / CASK.ticksPerTile;
  c.y += dy / CASK.ticksPerTile;
  for (const e of state.enemies) {
    if (e.hp <= 0 || c.hit.includes(e.id) || Math.hypot(e.x - c.x, e.y - c.y) > CASK.reach + e.radius * .5) continue;
    c.hit.push(e.id);
    const boss = e.kind === "guardian";
    e.hp = Math.max(0, e.hp - (boss ? state.room.casks?.bossDamage ?? CASK.bossDamage : CASK.damage));
    e.hitTick = state.tick;
    if (e.hp > 0) e.provoked = true; else c.felled += 1;
    hurtEnemy(e, c.x - dx, c.y - dy, { knockMul: boss ? 1.5 : 2.4, stunBonus: 24 });
    addFx(state, "impact", e.x, e.y);
    state.events.push({ type: "hit", id: e.id, x: e.x, y: e.y, kill: e.hp <= 0, heavy: true });
    if (boss) return smash(state, story, c);
  }
  if (c.t < CASK.ticksPerTile) return;
  c.t = 0; c.cx += dx; c.cy += dy;
  c.x = c.cx + .5; c.y = c.cy + .5;
  if (channelAt(state, c.cx, c.cy) && !sunkAt(state, c.cx, c.cy)) {
    c.sunk = true; c.dir = null;
    settle(c);
    note(state, story, c);
    refresh(state, story);
    splashAt(state, c.x, c.y, 14);
    sound(state, "splash");
    if (!story.get("cask_sank")) { story.apply({ cask_sank: true }); say(state, "It wedges in the channel. That’ll take Jim’s weight. Or another barrel’s."); }
  }
}

function goHome(state, story, c) {
  Object.assign(c, { cx: c.home[0], cy: c.home[1], sunk: false, gone: false, dir: null, t: 0, idle: 0, hit: [] });
  settle(c);
  note(state, story, c);
}

// The bell. A crossing the player has already used for good stays put.
export function recallCasks(state, story, a) {
  const zone = state.room.casks.zones.find(z => z.id === a.zone);
  const mine = state.casks.filter(c => c.zone === zone && !(c.sunk && zone.keep && story.get(zone.keep)));
  const p = state.player;
  if (mine.some(c => Math.abs(p.x - c.home[0] - .5) < .9 && Math.abs(p.y - c.home[1] - .5) < .9)) return "Stand clear of the chalk marks.";
  for (const c of mine) goHome(state, story, c);
  if (a.to) Object.assign(p, { x: a.to[0], y: a.to[1], prevX: a.to[0], prevY: a.to[1], vx: 0, vy: 0 });
  refresh(state, story);
  holdPlates(state, story);
  sound(state, "bell");
  return a.to ? "The hoist swings Jim back round. The barrels roll home." : "The bell clangs. The barrels roll home.";
}

export function tickCasks(state, story) {
  if (!state.casks) return;
  const p = state.player, atk = p.attack;
  // Smack: one barrel per swing, the nearest one in front.
  if (atk?.kind === "tankard" && !atk.casked) {
    const def = atk.timing || ATTACKS.tankard;
    const box = phaseAt(def, atk.t) === "active" && hitboxAt(def, atk.t, p, atk.facing, atk);
    const c = box && state.casks.filter(o => !o.gone && !o.sunk && !o.dir && touches(box, o, box.r * .8) &&
      (o.x - p.x) * atk.facing.x + (o.y - p.y) * atk.facing.y > .3)
      .sort((a, b) => Math.hypot(a.x - p.x, a.y - p.y) - Math.hypot(b.x - p.x, b.y - p.y))[0];
    if (c) { atk.casked = true; const text = shoveFrom(state, story, c); if (text) say(state, text); }
  }
  for (const c of state.casks) {
    // Beer Blast (projectiles.js marks the barrel it burst against).
    if (c.struck) {
      const { dx, dy } = c.struck;
      c.struck = null;
      shoveCask(state, story, c, Math.abs(dx) > Math.abs(dy) ? [Math.sign(dx), 0] : [0, Math.sign(dy)]);
    }
  }
  if (state.caskPosts !== state.room.casks.posts.filter(o => story.get(o.flag)).length) {
    for (const o of state.room.casks.posts) if (story.get(o.flag))
      for (const c of state.casks) if (!c.gone && c.cx === o.x && c.cy === o.y) goHome(state, story, c);
    refresh(state, story);
  }
  holdPlates(state, story);
  for (const c of state.casks) {
    if (c.dir) { roll(state, story, c); continue; }
    c.prevX = c.x; c.prevY = c.y;
    if (!c.zone.refill) continue;
    // Arena barrels come back up the hoist: soon after breaking, later if stranded.
    const away = c.gone || c.cx !== c.home[0] || c.cy !== c.home[1];
    c.idle = away ? c.idle + 1 : 0;
    const spot = { x: c.home[0] + .5, y: c.home[1] + .5 };
    const busy = [p, ...state.enemies.filter(e => e.hp > 0), ...state.casks.filter(o => o !== c && !o.gone)]
      .some(o => Math.hypot(o.x - spot.x, o.y - spot.y) < 1.5);
    if (c.idle > (c.gone ? CASK.refill : CASK.idle) && !busy) {
      goHome(state, story, c);
      refresh(state, story);
      sound(state, "thump");
    }
  }
}

export const snapCasks = state => state.casks?.map(({ id, x, y, prevX, prevY, dir, t, sunk, gone, cx, cy }) =>
  ({ id, x, y, prevX, prevY, dir, t, sunk, gone, cx, cy }));
export { DIRS };
