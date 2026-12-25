// Players of different skill for the Kegmaster fight. A bot sees the fight as
// it was `lag` ticks ago and fumbles a share of its timed answers, so the test
// can tell a hard fight from an unfair one.
import { createState, step, createLoadout, activeColliders, respawn } from "../src/sim/index.js";
import { roomForCombatProfile } from "../src/sim/combatProfile.js";
import { installMechanisms, tickMechanisms } from "../src/sim/mechanisms.js";
import { snapBrawl } from "../src/sim/kegmaster.js";
import { createStory } from "../src/story/story.js";
import { claudeBoss1 } from "../src/data/world/claudeBoss1.js";

export const ROOM = claudeBoss1.rooms[0];
const [left, top, right, bottom] = ROOM.brawl.arena;
export function setup(flags = {}, room = ROOM) {
  const state = createState(roomForCombatProfile(room)), story = createStory({ ...claudeBoss1.initial, ...flags });
  state.player.loadout = createLoadout(3);
  installMechanisms(state, story);
  const log = [];
  const tick = (intent = {}) => {
    tickMechanisms(state, story);
    step(state, { moveX: 0, moveY: 0, ...intent }, 1 / 60);
    for (const g of state.gates) if (g.openWhen) g.open = !!story.get(g.openWhen);
    log.push(...state.events.splice(0));
  };
  const place = (x, y) => Object.assign(state.player, { x, y, prevX: x, prevY: y, vx: 0, vy: 0 });
  return { state, story, tick, place, log, boss: state.enemies[0], respawn: () => respawn(state) };
}

export function play({ room = ROOM, lag = 12, fumble = 0.2, seed = 1, style = "learn", limit = 60 * 420 } = {}) {
  const game = setup({}, room), { state, tick } = game, p = state.player;
  let s = seed * 2654435761 >>> 0;
  const rnd = () => { s = Math.imul(s ^ s >>> 15, 2246822519) + 0x9e3779b9 >>> 0; return (s ^ s >>> 13) >>> 0; };
  const chance = q => rnd() / 4294967296 < q;
  game.place(14 + seed % 7, 16.4); tick();
  const causes = [], past = [], mood = new Map(); // one roll of the dice per thing answered
  const steady = key => { if (!mood.has(key)) mood.set(key, !chance(fumble)); return mood.get(key); };
  let n = 0, moveId = 0, was = "";
  for (; n < limit && !p.defeated && state.enemies[0].hp > 0; n++) {
    past.push(snapBrawl(state)); if (past.length > lag + 1) past.shift();
    const b = past[0], e = b, intent = { moveX: 0, moveY: 0 };
    if (b.move + b.part !== was) { was = b.move + b.part; moveId += 1; }
    const head = (x, y, slack = .12) => {
      const dx = x - p.x, dy = y - p.y;
      intent.moveX = Math.abs(dx) > slack ? Math.sign(dx) : 0; intent.moveY = Math.abs(dy) > slack ? Math.sign(dy) : 0;
    };
    const flee = (x, y) => { // the way out that stays inside the arena
      let best = null;
      for (let a = 0; a < 8; a++) {
        const dx = Math.round(Math.cos(a * Math.PI / 4)), dy = Math.round(Math.sin(a * Math.PI / 4)), l = Math.hypot(dx, dy);
        const qx = p.x + dx / l * 1.6, qy = p.y + dy / l * 1.6;
        if (qx < left + .5 || qx > right - .5 || qy < top + .5 || qy > bottom - .5) continue;
        if (activeColliders(state).some(w => Math.abs(w.x - qx) < w.w / 2 + .4 && Math.abs(w.y - qy) < w.h / 2 + .4)) continue;
        const other = state.hazards.some(h => Math.hypot(h.x - qx, h.y - qy) < h.r + .5) ? 3 : 0;
        const score = Math.hypot(qx - x, (qy - y) * 1.3) - other;
        if (!best || score > best.score) best = { score, dx, dy };
      }
      if (best) { intent.moveX = best.dx; intent.moveY = best.dy; }
    };
    const dx = e.x - p.x, dy = e.y - p.y, d = Math.hypot(dx, dy);
    const hit = () => { if (d > 1.65) head(e.x, e.y); else { intent.moveX = Math.abs(dx) > Math.abs(dy) * .5 ? Math.sign(dx) : 0; intent.moveY = Math.abs(dy) > Math.abs(dx) * .5 ? Math.sign(dy) : 0; intent.attack = n % 2 === 0; } };
    if (style === "still") { /* stands there */ }
    else if (style === "mash") hit();
    else {
      const mark = state.hazards.find(h => h.t < h.delay + h.life && Math.hypot(h.x - p.x, h.y - p.y) < h.r + .45);
      const keg = b.kegs.filter(k => !k.mine).sort((a, c) => Math.hypot(a.x - p.x, a.y - p.y) - Math.hypot(c.x - p.x, c.y - p.y))[0];
      const live = keg && state.brawl.kegs.find(k => k.id === keg.id), ring = b.rings[0] && state.brawl.rings[0];
      const live0 = state.brawl.rings.some(g => Math.hypot(g.x - p.x, g.y - p.y) > g.r);
      if (b.open > 0 && !(ring && live0)) hit();
      else if (mark && mark.t > lag) flee(mark.x, mark.y);
      else if (live && !live.mine) {
        const kx = live.x - p.x, ky = live.y - p.y, kd = Math.hypot(kx, ky), closing = (kx * live.dx + ky * live.dy) < 0;
        intent.moveX = Math.abs(kx) > Math.abs(ky) * .45 ? Math.sign(kx) * .01 : 0; intent.moveY = Math.abs(ky) > Math.abs(kx) * .45 ? Math.sign(ky) * .01 : 0;
        const when = 1.55 + live.speed * 7 / 60 + (steady("k" + live.id + live.swats) ? 0 : 1.7);
        if (closing && kd < when && !p.attack) intent.attack = n % 2 === 0;
      } else if (ring) {
        const gap = Math.hypot(ring.x - p.x, ring.y - p.y) - ring.r;
        if (gap > 0 && gap < (steady("r" + moveId) ? 1.3 : 2.6)) { head(ring.x, ring.y); intent.dodge = n % 2 === 0; }
      } else if (b.move?.startsWith("rush")) {
        const across = { x: -b.dir.y, y: b.dir.x }, side = (p.x - e.x) * across.x + (p.y - e.y) * across.y >= 0 ? 1 : -1;
        if ((b.locked || b.part === "active") && Math.abs((p.x - e.x) * across.x + (p.y - e.y) * across.y) < 1.7) { if (steady("c" + moveId)) flee(p.x - across.x * side, p.y - across.y * side); }
        else if (b.part === "windup" && !b.locked) { // stand between him and a stack
          const s = b.stacks.filter(o => o.up).sort((q, w) => Math.hypot(q.x - p.x, q.y - p.y) - Math.hypot(w.x - p.x, w.y - p.y))[0];
          if (s) { const u = Math.hypot(e.x - s.x, e.y - s.y) || 1; head(s.x + (e.x - s.x) / u * 2, s.y + (e.y - s.y) / u * 1.5, .3); }
        }
      } else if (b.move === "slam" && d < 3.2) flee(e.x, e.y);
      else if (b.move === "leap" && b.mark && Math.hypot(b.mark.x - p.x, b.mark.y - p.y) < 2.6 && (b.locked || b.part === "active")) flee(b.mark.x, b.mark.y);
      else if (d < 4) flee(e.x, e.y);
      else if (d > 7.5) head(e.x, e.y);
    }
    const hp = p.hp;
    tick(intent);
    if (p.hp < hp) causes.push(`${n} ${state.brawl.phase}:${state.brawl.move}/${state.brawl.part} kegs${state.brawl.kegs.length} rings${state.brawl.rings.length} haz${state.hazards.filter(h => h.t > h.delay && Math.hypot(h.x - p.x, h.y - p.y) < h.r + 1).map(h => h.source?.kind || "keg")} d${Math.hypot(p.x - state.enemies[0].x, p.y - state.enemies[0].y).toFixed(1)} at ${p.x.toFixed(1)},${p.y.toFixed(1)}`);
  }
  const { stats } = state.brawl;
  return { won: state.enemies[0].hp <= 0, dead: p.defeated, hp: p.hp, bossHp: state.enemies[0].hp, phase: state.brawl.phase, seconds: Math.round(n / 60), ...stats, causes };
}
