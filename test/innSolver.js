// Searches every order a player could do things in, on the real collision boxes.
// Fights count as winnable. Everything else has to be reached, pressed or blasted.
import { createState } from "../src/sim/index.js";
import { createStory } from "../src/story/story.js";
import { bridgeCells } from "../src/sim/inn.js";

const G = 2, BLAST = 6;
const hits = (x, y, r, b) => { const dx = x - Math.max(b.x - b.w / 2, Math.min(x, b.x + b.w / 2)), dy = y - Math.max(b.y - b.h / 2, Math.min(y, b.y + b.h / 2)); return dx * dx + dy * dy < r * r - 1e-6; };

function survey(room) {
  const W = room.plan.rows[0].length * G, H = room.plan.rows.length * G, solid = new Uint8Array(W * H), at = i => [(i % W) / G, Math.floor(i / W) / G];
  const state = createState(room), statics = state.colliders;
  const stamp = (map, b, v = 1) => {
    for (let j = Math.max(0, Math.floor((b.y - b.h / 2 - .5) * G)); j <= Math.min(H - 1, Math.ceil((b.y + b.h / 2 + .5) * G)); j++)
      for (let i = Math.max(0, Math.floor((b.x - b.w / 2 - .5) * G)); i <= Math.min(W - 1, Math.ceil((b.x + b.w / 2 + .5) * G)); i++)
        if (hits(i / G, j / G, .39, b)) map[j * W + i] = v;
  };
  for (const b of statics) stamp(solid, b);
  const cache = new Map(), planks = room.inn?.planks || [], turn = room.inn?.turn;
  // Connected floor for one arrangement of doors, bridge and planks.
  function lay(open, flags) {
    const key = room.gates.map(g => +!!open(g)).join("") + (turn ? +!!flags.inn_turn : "") + planks.map(p => +!!flags[p.flag]).join("");
    if (cache.has(key)) return cache.get(key);
    const map = Uint8Array.from(solid), over = new Set([...(turn ? bridgeCells(turn, !!flags.inn_turn) : []), ...planks.filter(p => flags[p.flag]).flatMap(p => p.cells.map(c => c.join()))]);
    for (const [x, y] of room.inn?.chasm || []) if (!over.has(x + "," + y)) stamp(map, { x: x + .5, y: y + .5, w: 1, h: 1 });
    for (const g of room.gates) if (!open(g)) stamp(map, g);
    const area = new Int32Array(W * H).fill(-1);
    let n = 0;
    for (let s = 0; s < W * H; s++) if (!map[s] && area[s] < 0) {
      const queue = [s]; area[s] = n;
      while (queue.length) { const i = queue.pop(); for (const j of [i + 1, i - 1, i + W, i - W]) if (j >= 0 && j < W * H && !map[j] && area[j] < 0) { area[j] = n; queue.push(j); } }
      n++;
    }
    const shut = room.gates.filter(g => !open(g));
    const clear = (x, y, X, Y) => { const d = Math.hypot(X - x, Y - y), k = Math.ceil(d * 5); for (let i = 0; i <= k; i++) { const px = x + (X - x) * i / k, py = y + (Y - y) * i / k; if (room.plan.rows[Math.floor(py)]?.[Math.floor(px)] === "#" || shut.some(g => hits(px, py, .05, g))) return false; } return true; };
    const near = (x, y, reach, inside) => { const out = new Set(); for (let j = Math.floor((y - reach) * G); j <= (y + reach) * G; j++) for (let i = Math.floor((x - reach) * G); i <= (x + reach) * G; i++) { const a = area[j * W + i]; if (a >= 0 && Math.hypot(i / G - x, j / G - y) <= reach && (!inside || inside(i / G, j / G)) && !out.has(a) && clear(i / G, j / G, x, y)) out.add(a); } return out; };
    const result = { area, key, memo: new Map(),
      find(x, y) { let best = -1, d = 9; for (let j = Math.floor((y - 1.5) * G); j <= (y + 1.5) * G; j++) for (let i = Math.floor((x - 1.5) * G); i <= (x + 1.5) * G; i++) { const e = Math.hypot(i / G - x, j / G - y); if (area[j * W + i] >= 0 && e < d) { d = e; best = area[j * W + i]; } } return best; },
      touch(id, make) { if (!this.memo.has(id)) this.memo.set(id, make()); return this.memo.get(id); },
      near, inRect(rect) { const out = new Set(); for (let j = Math.ceil(rect[1] * G); j < rect[3] * G; j++) for (let i = Math.ceil(rect[0] * G); i < rect[2] * G; i++) if (area[j * W + i] >= 0) out.add(area[j * W + i]); return out; },
      anchor(a) { const i = area.indexOf(a); return at(i); } };
    cache.set(key, result);
    return result;
  }
  return { lay };
}

// `floors` limits the search; stepping onto a room outside it that is `goal` ends it.
export function explore(dungeon, { deaths = true, floors, goal: end, from: begin, flags: extra = {} } = {}) {
  const plan = dungeon.rooms.filter(r => floors.includes(r.id)), rooms = Object.fromEntries(plan.map(r => [r.id, r])), maps = Object.fromEntries(plan.map(r => [r.id, survey(r)]));
  // Only what a door, device or exit asks about matters to the search.
  const asked = new Set(["inn_turn"]);
  const ask = when => Object.keys(when || {}).forEach(k => asked.add(k));
  for (const r of plan) {
    r.inn?.doors.forEach(d => ask(d.when)); r.inn?.planks.forEach(p => asked.add(p.flag)); r.inn?.fights.forEach(f => { asked.add(f.flag); });
    r.gates.forEach(g => { if (!r.inn?.doors.some(d => d.id === g.id)) asked.add(g.openWhen); }); r.exits.forEach(e => ask(e.when)); r.interactables.forEach(i => ask(i.device?.when));
  }
  asked.delete("inn_busy"); asked.delete("inn_spoons");
  const nodes = new Map(), edges = [], seenAt = {}, visited = {}, used = new Set(), stops = {};
  const clean = f => Object.fromEntries([...asked].filter(k => f[k]).sort().map(k => [k, f[k]]));
  const queue = [], goal = new Set();
  function enter(room, x, y, flags, from, why) {
    if (!rooms[room]) { if (room === end && nodes.get(from).room !== "inn_3") goal.add(from); return null; }
    flags = clean(flags);
    const story = createStory({ ...flags, inn_busy: false }), r = rooms[room];
    const open = g => { const d = r.inn?.doors.find(o => o.id === g.id); return d ? story.matches(d.when) : !!story.get(g.openWhen); };
    const floor = maps[room].lay(open, flags), a = floor.find(x, y);
    if (a < 0) throw new Error(`nowhere to stand in ${room} at ${[x, y]} (${why})`);
    const id = room + "|" + a + "|" + floor.key + "|" + JSON.stringify(flags);
    if (!nodes.has(id)) { nodes.set(id, { id, room, a, flags, floor, story, at: [x, y], from, why, out: [] }); queue.push(id); }
    if (from) nodes.get(from).out.push(id);
    return id;
  }
  const start = rooms[begin || dungeon.start];
  enter(start.id, start.playerStart.x, start.playerStart.y, { ...dungeon.initial, ...extra }, null, "start");
  for (let n = 0; n < queue.length; n++) {
    if (n > 400000) throw new Error("search too large");
    const node = nodes.get(queue[n]), { room, a, flags, floor, story } = node, r = rooms[room];
    const [ax, ay] = floor.touch("anchor" + a, () => floor.anchor(a));
    const go = (set, why, to) => to ? enter(to.room, to.x, to.y, { ...flags, ...set, ...to.set }, node.id, why) : enter(room, ax, ay, { ...flags, ...set }, node.id, why);
    // Wherever Jim stands when a door moves, he keeps standing on open floor.
    const area = (seenAt[room] ??= new Set());
    for (const c of r.plan.chambers) if (floor.touch("c" + c.id, () => floor.inRect(c.rect)).has(a)) area.add(c.id);
    for (const i of r.interactables) {
      const d = i.device;
      if (!floor.touch("i" + i.id, () => floor.near(i.x, i.y - .5, 1.6)).has(a)) continue;
      used.add(room + ":" + i.id);
      if (!d || !story.matches(d.when)) continue;
      if (d.control === "turn") go({ inn_turn: !flags.inn_turn }, i.id);
      else if (d.control === "rope") { if (!flags[r.inn.ropes.flag]) go({ [r.inn.ropes.flag]: true }, "ropes"); }
      else if (d.control === "lamp") { if (!flags[d.lamp]) go({ [d.lamp]: true }, i.id); }
      else if (d.to) go({}, i.id, d.to);
      else if (d.flag && asked.has(d.flag) && !flags[d.flag]) go({ [d.flag]: true, ...d.set }, i.id);
    }
    for (const b of r.inn?.bells || []) if (floor.touch("b" + b.x + b.y, () => new Set([...floor.near(b.x, b.y, 1.6), ...floor.near(b.x, b.y, BLAST, (x, y) => Math.abs(x - b.x) < .6 || Math.abs(y - b.y) < .6)])).has(a)) {
      used.add(room + ":bell" + b.x); go({ inn_night: !flags.inn_night, inn_rung: true }, "bell");
      if (r.id === "inn_1" && !flags.tap_done && b.y > 47) go({ inn_night: !flags.inn_night, inn_rung: true, tap_done: true }, "taproom fight");
    }
    for (const f of r.inn?.fights || []) if (!f.trigger && !flags[f.flag] && floor.touch("f" + f.flag, () => floor.inRect(f.rect)).has(a)) go({ [f.flag]: true }, f.flag);
    if (r.brawl && !flags.cb1_done && floor.touch("boss", () => floor.inRect(r.brawl.arena)).has(a)) go({ cb1_done: true }, "Bartley");
    for (const c of r.casks?.cracks || []) if (!flags[c.flag] && floor.touch("powder", () => floor.inRect([28, 10, 33, 12])).has(a)) go({ [c.flag]: true }, c.flag);
    if (r.inn?.walk) { go({}, "Room 7", r.inn.walk.room); go({}, "lobby", r.inn.walk.lobby); }
    for (const e of r.exits) if (e.to && story.matches(e.when) && floor.touch("x" + e.id, () => floor.inRect([e.x - e.w / 2, e.y - e.h / 2, e.x + e.w / 2, e.y + e.h / 2])).has(a)) go({}, "exit " + e.id, e.to);
    if (deaths) {
      const known = (stops[room] ??= new Set());
      (r.inn?.checkpoints || []).forEach((c, i) => { if (floor.touch("p" + i, () => floor.inRect(c.rect)).has(a)) known.add(i); if (known.has(i)) enter(room, c.at[0], c.at[1], flags, node.id, "retry"); });
    }
  }
  const back = new Map();
  for (const x of nodes.values()) for (const o of x.out) { if (!back.has(o)) back.set(o, []); back.get(o).push(x.id); }
  const good = new Set(goal), work = [...good];
  while (work.length) for (const p of back.get(work.pop()) || []) if (!good.has(p)) { good.add(p); work.push(p); }
  const trail = node => { const out = []; for (let x = node; x; x = nodes.get(x.from)) out.unshift(x.why + "@" + x.room); return out; };
  return { nodes, goal: [...goal].map(id => nodes.get(id)), stranded: [...nodes.values()].filter(x => !good.has(x.id)), rooms: seenAt, used, trail };
}
