// Players of different skill for the Night Porter. A bot sees the fight `lag` ticks late
// and gets a share of its answers wrong, so the test can tell a hard fight from an unfair one.
import { begin } from "./houseRoute.js";
import { snapPorter, MOVES } from "../src/sim/porter.js";

const KNOWN = { tr_met: true, said_porter: true, tr_form: true, cw_lodge: true, cw_lodge_free: true };
export function lodge(flags = {}, at = [48, 38]) {
  const game = begin(null, { flags: { ...KNOWN, ...flags }, at });
  game.boss = () => game.state.enemies.find(e => e.boss === "porter");
  return game;
}
// What he would press this tick. Only the last look at the fight, never a rule he couldn't see.
export function brain(game, { lag = 14, fumble = .2, seed = 1, style = "learn" } = {}) {
  const { state } = game, p = state.player, [l, t, r, b] = game.room.porter.arena, mid = (t + b) / 2;
  let s = seed * 2654435761 >>> 0;
  const rnd = () => { s = Math.imul(s ^ s >>> 15, 2246822519) + 0x9e3779b9 >>> 0; return ((s ^ s >>> 13) >>> 0) / 4294967296; };
  const past = [], mood = new Map(), steady = key => { if (!mood.has(key)) mood.set(key, rnd() >= fumble); return mood.get(key); };
  let n = 0, id = 0, was = null;
  return () => {
    past.push(snapPorter(state)); if (past.length > lag + 1) past.shift();
    const e = past[0], now = { moveX: 0, moveY: 0 };
    if (e.move !== was) { was = e.move; id++; }
    const steer = (x, y, slack = .15) => { now.moveX = Math.abs(x - p.x) > slack ? Math.sign(x - p.x) : 0; now.moveY = Math.abs(y - p.y) > slack ? Math.sign(y - p.y) : 0; };
    // Half-tile steps round the walls: enough sense of a room to walk about in it.
    const W = (r - l) * 2 + 1, H = (b - t) * 2 + 1, cell = (x, y) => Math.max(0, Math.min(W - 1, Math.round((x - l) * 2))) + W * Math.max(0, Math.min(H - 1, Math.round((y - t) * 2)));
    const at = i => [l + (i % W) / 2, t + Math.floor(i / W) / 2], open = i => { const [x, y] = at(i); return x > l + .4 && x < r - .4 && y > t + .8 && y < b - .4 && !state.porter.slabs.some(w => Math.abs(w.x - x) < .95 && Math.abs(w.y - y) < 1.95) && Math.hypot(x - e.x, y - e.y) > .9; };
    const flood = () => { const from = cell(p.x, p.y), prev = new Map([[from, -1]]), queue = [from]; for (let k = 0; k < queue.length; k++) for (const d of [1, -1, W, -W]) { const j = queue[k] + d; if (j < 0 || j >= W * H || prev.has(j) || !open(j)) continue; prev.set(j, queue[k]); queue.push(j); } return { prev, queue, from }; };
    const go = (f, goal) => { let j = goal; while (f.prev.get(j) !== f.from && f.prev.get(j) !== -1) j = f.prev.get(j); const [x, y] = at(j); steer(x, y, .08); };
    const head = (x, y, slack = .15) => { if (Math.hypot(x - p.x, y - p.y) < 1) return steer(x, y, slack); const f = flood(); let best = f.from, d = 1e9; for (const i of f.queue) { const [X, Y] = at(i), q = Math.hypot(X - x, Y - y); if (q < d) { d = q; best = i; } } best === f.from ? steer(x, y, slack) : go(f, best); };
    const away = (x, y, score = (X, Y) => Math.min(4.5, Math.hypot(X - x, Y - y))) => { const f = flood(); let best = f.from, d = -1e9; f.queue.forEach((i, k) => { const [X, Y] = at(i), q = score(X, Y) - k * .004; if (q > d) { d = q; best = i; } }); if (best !== f.from) go(f, best); };
    const dx = e.x - p.x, dy = e.y - p.y, d = Math.hypot(dx, dy) || 1;
    const hit = () => { if (d > 1.75) head(e.x, e.y); else { now.moveX = Math.abs(dx) > Math.abs(dy) * .5 ? Math.sign(dx) : 0; now.moveY = Math.abs(dy) > Math.abs(dx) * .5 ? Math.sign(dy) : 0; now.attack = n % 2 === 0; } };
    if (style === "mash") hit();
    else if (style !== "still") {
      const coming = e.slabs.find(w => w.by === "porter" && w.v && Math.abs(w.y - p.y) < 1.95 && Math.sign(p.x - w.x) === Math.sign(w.v));
      const marked = e.slabs.find(w => w.mark > 0 && Math.abs(w.y - p.y) < 2.1);
      const behind = (p.x - e.x) * e.dir.x + (p.y - e.y) * e.dir.y < 0;
      if (coming) { // smack it back, or get out of its way
        const live = state.porter.slabs.find(w => w.y === coming.y);
        if (steady("c" + id)) { now.moveX = Math.sign(live.x - p.x) * .01; if (Math.abs(live.x - p.x) < 2.7 && !p.attack) now.attack = n % 2 === 0; } else head(p.x, mid);
      } else if (e.open) hit();
      else if (marked && (Math.abs(marked.x - p.x) < 5 || !steady("m" + id))) head(p.x, mid);
      else if (e.keys && e.keys.t > 26 && Math.hypot(e.keys.x - p.x, e.keys.y - p.y) < 3.2) { if (steady("k" + id)) { now.moveX = Math.sign(e.keys.x - p.x) * .01; if (Math.hypot(state.porter.keys?.x - p.x, state.porter.keys?.y - p.y) < 2 && !p.attack) now.attack = n % 2 === 0; } else away(e.keys.x, e.keys.y); }
      else if ((e.move === "charge" || (e.move === "keys" && (e.part === "windup" || e.keys?.t <= 26))) && e.part !== "recovery") { if (steady("l" + id)) away(0, 0, (X, Y) => Math.min(2, Math.abs((X - e.x) * -e.dir.y + (Y - e.y) * e.dir.x))); }
      else if (e.move === "bash" && e.part !== "recovery" && d < 4.4) { if (steady("b" + id)) away(e.x, e.y); }
      else if ((e.part === "recovery" && d < 2.6) || (behind && d < 2.2)) hit();
      else {
        // Put a wall between the two of them while he is in line with it, then shove.
        const w = state.porter.slabs.filter(o => !o.v).toSorted((a, c) => Math.abs(a.y - e.y) - Math.abs(c.y - e.y) || Math.abs(a.x - e.x) - Math.abs(c.x - e.x))[0];
        if (!w) away(e.x, e.y);
        else {
          const lined = Math.abs(w.y - e.y) < 1.8, side = e.x < w.x ? 1 : -1, x = Math.max(l + .5, Math.min(r - .5, w.x + side * 1.05)), here = (p.x - w.x) * side > .8, inLane = Math.abs(p.y - w.y) < 1.2;
          if (lined && here && inLane) { now.moveX = -side; now.attack = n % 2 === 0; }
          else if (lined && here) head(x, w.y, .3);
          else if (lined) head(x, w.y);
          else if (d < 2.8) away(e.x, e.y);
          else head(w.x - side * 1.6, w.y, .4); // draw him into the lane
        }
      }
    }
    n++;
    return now;
  };
}
export function play({ limit = 60 * 300, flags, spy, tries = 0, game = lodge(flags), ...player } = {}) {
  game.boss ??= () => game.state.enemies.find(e => e.boss === "porter");
  const { state, tick, story } = game, p = state.player, think = brain(game, player), hits = { walls: 0 };
  if (tries) { state.porter.tries = tries; delete game.boss().phase; }
  let n = 0, hp = game.boss().hp;
  for (; n < limit && !p.defeated && !story.get("tr_porter"); n++) {
    const before = { hp: p.hp, boss: hp };
    tick(think());
    const boss = game.boss();
    spy?.(game, before);
    if (boss.hp < hp) hits.walls += boss.hp <= hp - 9;
    hp = boss.hp;
  }
  return { won: !!story.get("tr_porter"), hearts: p.hp, seconds: n / 60, hits, game };
}
export const moves = MOVES;
