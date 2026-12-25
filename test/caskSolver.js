// Exhaustive solver for the tile plans in claudeDungeon.js. It models the rules
// separately from src/sim/casks.js; the dungeon test replays its answers in the
// real simulation, so a change to either side shows up as a disagreement.
const DIRS = [[1, 0], [-1, 0], [0, 1], [0, -1]];
const SUNK = 10000;

export function parse(rows, { range = 6, raised = "", goal = null, both = false } = {}) {
  const w = rows[0].length, h = rows.length;
  const L = { w, h, range, both, solid: new Set(), water: new Set(), lip: new Set(), plate: new Map(), gate: new Map(), barrels: [], goal: [], bells: [], entry: -1 };
  rows.forEach((row, y) => [...row].forEach((c, x) => {
    const i = y * w + x;
    if ("#oRH".includes(c) || ("PQ".includes(c) && raised.includes(c))) L.solid.add(i);
    if ("RH".includes(c)) L.bells.push(i - 1, i + 1, i - w, i + w);
    if (c === "~") L.water.add(i);
    if ("@D".includes(c)) L.lip.add(i);
    if ("ac".includes(c)) L.plate.set(i, c);
    if ("AC".includes(c)) L.gate.set(i, c.toLowerCase());
    if (c === "b") L.barrels.push(i);
    if (c === (goal ?? "!")) L.goal.push(i);
    if ("@s".includes(c)) L.entry = i;
  }));
  return L;
}
const held = (L, bs, jack = -1) => new Set([...bs, jack].map(i => L.plate.get(i)).filter(Boolean));
const shut = (L, i, on) => L.gate.has(i) && !on.has(L.gate.get(i));

function reach(L, bs, from) {
  const occ = new Set(bs), on = held(L, bs), seen = new Set([from]), queue = [from];
  while (queue.length) {
    const i = queue.pop();
    for (const [dx, dy] of DIRS) {
      const j = i + dx + dy * L.w;
      if (j < 0 || j >= L.w * L.h || seen.has(j) || L.solid.has(j) || occ.has(j) || (L.water.has(j) && !occ.has(j + SUNK)) || shut(L, j, on)) continue;
      seen.add(j); queue.push(j);
    }
  }
  return seen;
}
function roll(L, bs, k, dir, jack) {
  const rest = bs.filter((_, i) => i !== k), occ = new Set(rest), on = held(L, rest, jack);
  const step = DIRS[dir][0] + DIRS[dir][1] * L.w;
  for (let at = bs[k]; ;) {
    const next = at + step;
    if (L.solid.has(next) || L.lip.has(next) || occ.has(next) || shut(L, next, on)) return at;
    at = next;
    if (L.water.has(at) && !occ.has(at + SUNK)) return at + SUNK;
  }
}

// Breadth-first over every arrangement. Returns the shortest answer and the full graph.
export function solve(L) {
  const start = [...L.barrels].sort((a, b) => a - b), first = reach(L, start, L.entry);
  const key = (bs, seen) => bs.join() + "|" + Math.min(...seen);
  const nodes = [{ bs: start, seen: first, prev: -1 }], index = new Map([[key(start, first), 0]]);
  let answer = -1;
  for (let n = 0; n < nodes.length; n++) {
    const { bs, seen } = nodes[n], on = held(L, bs), occ = new Set(bs);
    nodes[n].next = [];
    if (L.both ? on.has("a") && on.has("c") : L.goal.some(g => seen.has(g))) { nodes[n].won = true; if (answer < 0) answer = n; continue; }
    bs.forEach((b, k) => {
      if (b >= SUNK) return;
      DIRS.forEach(([dx, dy], dir) => {
        const tried = new Set(), step = dx + dy * L.w;
        for (let far = 1; far <= L.range; far++) {
          const jack = b - step * far;
          if (L.solid.has(jack) || occ.has(jack) || shut(L, jack, on)) break;
          const standing = L.plate.get(jack);
          if (!seen.has(jack) || tried.has(standing)) continue;
          tried.add(standing);
          const to = roll(L, bs, k, dir, jack);
          if (to === b) continue;
          const after = bs.map((v, i) => i === k ? to : v).sort((p, q) => p - q), zone = reach(L, after, jack), id = key(after, zone);
          if (!index.has(id)) { index.set(id, nodes.length); nodes.push({ bs: after, seen: zone, prev: n, move: { from: b, jack, dir: DIRS[dir], far, to: to % SUNK, sunk: to >= SUNK } }); }
          nodes[n].next.push(index.get(id));
        }
      });
    });
  }
  const path = [];
  for (let n = answer; n > 0; n = nodes[n].prev) path.unshift(nodes[n].move);
  return { solved: answer >= 0, path, nodes };
}

// Arrangements from which Jim can never again reach a bell or the way in.
export function stranded(L, { nodes }) {
  const safe = nodes.map(n => n.won || n.seen.has(L.entry) || L.bells.some(i => n.seen.has(i)));
  for (let moved = true; moved;) {
    moved = false;
    nodes.forEach((n, i) => { if (!safe[i] && n.next.some(j => safe[j])) safe[i] = moved = true; });
  }
  return nodes.filter((_, i) => !safe[i]);
}
