// The midgame prototype's rules. Pure sim: no DOM, no Three.js. It only runs when the room has
// `midgame`, and it builds on the ordinary engine (attacks, hurtEnemy, hazards, projectiles, party).
import { snapStranger } from "./stranger.js";
import { WAVES } from "../data/midgame.js";
import { attackTotal } from "./attacks.js";
import { buildEnemy, hurtEnemy } from "./enemies.js";
import { addHazard } from "./hazards.js";
import { hurtPlayer } from "./damage.js";
import { resolveWorld, rayHitsBox } from "./collision.js";
import { activeColliders } from "./gates.js";
import { capacity, setMugTier } from "./loadout.js";
import { addFx, splashAt } from "./fx.js";
import { awardXP } from "./progression.js";

export const SKILLS = ["gust", "shield", "slam"];
const BUFFER = 9;
const wavesOf = (state) => state.room.midgame.waves ?? WAVES;
// An ability's numbers, with any level perk applied.
export const abilityDef = (state, id) => ({ ...state.room.midgame.abilities[id], ...state.progression?.current.perks?.[id] });

// XP is a one-off receipt per source (sim/progression.js), so retries never pay twice.
// Rooms without a curve ignore this.
export function earn(state, source) {
  if (!state.progression) return;
  awardXP(state, source);
  syncLevel(state);
}
function syncLevel(state) {
  const m = state.midgame, now = state.progression.current;
  for (const id of [...(now.unlocked ?? []), ...Object.keys(now.perks ?? {}).map(id => "perk:" + id)]) {
    if (m.unlocked.includes(id)) continue;
    m.unlocked.push(id);
    state.events.push({ type: "mgUnlock", id, level: now.level });
  }
}
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const unit = (dx, dy) => { const d = Math.hypot(dx, dy) || 1; return { x: dx / d, y: dy / d }; };

export function initMidgame(state) {
  const cfg = state.room.midgame, p = state.player;
  setMugTier(p.loadout, cfg.mugTier);
  p.loadout.fill = capacity(p.loadout);
  p.hp = p.maxHp = cfg.hearts;
  state.party = state.room.cast.map(n => ({ id: n.id, x: n.x, y: n.y, facing: { x: 0, y: -1 }, walk: 0, cooldown: 0, swing: 0, trail: [{ x: p.x, y: p.y }] }));
  state.midgame = {
    wave: 0, group: 0, wait: 240, phase: "break", // break | fight | won
    unlocked: [], cooldowns: {}, queued: null, shield: null, combo: 0, comboUntil: 0, landed: 0,
    melvin: cfg.melvin.every, seq: 0, rings: [], gusts: [], ticks: 0
  };
  return state.midgame;
}

export const unlocked = (state, id) => !!state.midgame?.unlocked.includes(id);

// Input asks for a skill; it fires on the next tick it can (short buffer, like the normal attacks).
export function requestSkill(state, id) {
  const m = state.midgame;
  if (!m || !SKILLS.includes(id) || !unlocked(state, id)) return false;
  m.queued = { id, expires: state.tick + BUFFER };
  return true;
}

// Called by step() right after the ordinary actions have started.
export function midgameAct(state) {
  const m = state.midgame, p = state.player, cfg = state.room.midgame;
  if (!m) return;
  comboSwing(state);
  const q = m.queued;
  if (!q) return;
  if (state.tick > q.expires) { m.queued = null; return; }
  if (m.cooldowns[q.id] > 0 || p.knockTicks > 0 || p.dodge) return;
  const def = abilityDef(state, q.id);
  if (q.id === "slam") {
    if (p.attack) return;
    if (p.loadout.fill < def.cost) { m.queued = null; state.events.push({ type: "dry", what: "splash" }); return; }
    p.loadout.fill -= def.cost;
    // An ordinary swing with its own timing and size, so walls, hit-once, art and movement lock all come free.
    p.attack = { kind: "tankard", slam: true, t: 0, facing: { ...p.facing }, hit: [], damage: def.damage, reach: def.reach, radius: def.radius, drink: null, vs: null, timing: def.timing };
    p.blocking = false; p.guardT = 0;
    state.events.push({ type: "swing", splash: true });
  } else if (q.id === "gust") gust(state, def);
  else {
    m.shield = { ticks: def.ticks, hits: def.hits };
    state.events.push({ type: "mechanism", message: "Mr. Farty Pants: Wind Shield!" }, { type: "splash" });
  }
  m.queued = null;
  m.cooldowns[q.id] = def.cooldown;
}

// Third smack in a row. Timing is unchanged; only its size and weight grow.
function comboSwing(state) {
  const m = state.midgame, p = state.player, a = p.attack;
  if (!a || a.kind !== "tankard" || a.slam || a.counted) return;
  a.counted = true;
  const def = state.room.midgame.abilities.finisher;
  m.combo = state.tick <= m.comboUntil ? m.combo + 1 : 1;
  m.comboUntil = state.tick + attackTotal({ windup: 6, active: 6, recovery: 14 }) + def.grace;
  if (unlocked(state, "finisher") && m.combo >= 3) {
    a.finisher = true;
    a.damage *= def.damageMul;
    a.radius = def.radius;
    a.reach = def.reach;
    m.combo = 0;
  }
}

const inCone = (p, e, def) => {
  const d = dist(p, e);
  if (d > def.range + e.radius) return false;
  return d < 1 || ((e.x - p.x) * p.facing.x + (e.y - p.y) * p.facing.y) / d >= def.arc;
};
const walled = (state, a, b) => {
  const d = dist(a, b);
  return !!d && activeColliders(state).some(w => rayHitsBox(a.x, a.y, (b.x - a.x) / d, (b.y - a.y) / d, w, 0, 0, d));
};

function damage(state, e, amount, heavy = false) {
  if (e.hp <= 0) return;
  e.hp = Math.max(0, e.hp - amount);
  e.hitTick = state.tick;
  addFx(state, "impact", e.x, e.y);
  state.events.push({ type: "hit", id: e.id, x: e.x, y: e.y, kill: e.hp <= 0, heavy, mg: true });
}

// Break whatever the enemy was doing and shove it. The boss only staggers when `boss` says so.
function shove(state, e, from, knockMul, stun) {
  if (e.hp <= 0) return;
  if (e.brain === "boss") return;
  if (e.mg) { e.mg.open = Math.max(e.mg.open || 0, stun + 60); e.mg.move = null; }
  hurtEnemy(e, from.x, from.y, { knockMul, stunBonus: stun });
}

function gust(state, def) {
  const p = state.player, m = state.midgame;
  m.gusts.push({ x: p.x, y: p.y, dx: p.facing.x, dy: p.facing.y, t: 0 });
  state.events.push({ type: "mechanism", message: "Mr. Farty Pants: Gale Gust!" }, { type: "splash" });
  let froth = false;
  for (const e of state.enemies) {
    if (e.hp <= 0 || !inCone(p, e, def) || walled(state, p, e)) continue;
    const soaked = e.soak > 0;
    damage(state, e, def.damage + (soaked ? def.froth.damage : 0), soaked);
    if (soaked) { froth = true; e.soak = 0; splashAt(state, e.x, e.y, 8); }
    if (e.brain === "boss") { if (soaked) staggerBoss(state, e, 100); else if (e.mg.move === "barrage") e.mg.move = null; continue; }
    // Wall slam: would the shove run into stone?
    const dir = unit(e.x - p.x, e.y - p.y);
    const probe = { x: e.x + dir.x * 1.6, y: e.y + dir.y * 1.6, radius: e.radius };
    const want = { x: probe.x, y: probe.y };
    resolveWorld(probe, state.room.bounds, activeColliders(state));
    const slammed = Math.hypot(probe.x - want.x, probe.y - want.y) > 0.2;
    if (slammed) damage(state, e, def.wallDamage, true);
    shove(state, e, p, def.knock, def.stun + (soaked ? def.froth.stun : 0));
  }
  if (froth) { state.events.push({ type: "mechanism", message: "FROTH BURST!" }); earn(state, "feat_froth"); }
  // Kegs still in the air are blown off course.
  state.hazards = state.hazards.filter(h => h.t > h.delay || !inCone(p, { x: h.x, y: h.y, radius: h.r }, def));
}

function burstShield(state) {
  const m = state.midgame, p = state.player, def = state.room.midgame.abilities.shield.burst;
  m.shield = null;
  m.rings.push({ x: p.x, y: p.y, r: def.radius, t: 0, life: 18, kind: "wind" });
  state.events.push({ type: "splash" });
  for (const e of state.enemies) if (e.hp > 0 && dist(p, e) <= def.radius + e.radius) {
    damage(state, e, def.damage);
    shove(state, e, p, def.knock, 20);
  }
}

// What the ordinary hits did this tick: soak, refills, finisher and blast bursts.
function afterHits(state, firstHit) {
  const m = state.midgame, p = state.player, cfg = state.room.midgame;
  const hits = state.events.slice(firstHit).filter(h => h.type === "hit" && !h.mg);
  const swing = p.attack || m.lastSwing;
  for (const h of hits) {
    const e = state.enemies.find(a => a.id === h.id);
    if (!e) continue;
    if (h.ranged) {
      e.soak = cfg.soak;
      if (unlocked(state, "finisher")) {
        const b = cfg.abilities.finisher.blast;
        m.rings.push({ x: e.x, y: e.y, r: b.radius, t: 0, life: 16, kind: "beer" });
        splashAt(state, e.x, e.y, 10);
        for (const o of state.enemies) if (o !== e && o.hp > 0 && dist(o, e) <= b.radius + o.radius) { o.soak = cfg.soak; damage(state, o, b.damage); }
      }
    } else if (h.splash) e.soak = cfg.soak;
    else if (swing?.slam) {
      e.soak = cfg.soak;
      if (e.brain !== "boss") shove(state, e, p, 1.6, cfg.abilities.slam.stun);
    } else if (swing?.finisher) shove(state, e, p, 2.2, cfg.abilities.finisher.stun);
  }
  // Smacks pour drink back: one per swing that lands, every `refillEvery` swings.
  if (swing && swing.kind === "tankard" && !swing.slam && !swing.poured && hits.some(h => !h.ranged && !h.splash)) {
    swing.poured = true;
    if (++m.landed % cfg.refillEvery === 0) p.loadout.fill = Math.min(capacity(p.loadout), p.loadout.fill + 1);
  }
  m.lastSwing = p.attack;
}

const spawnable = (state, x, y, radius) => {
  const probe = { x, y, radius };
  resolveWorld(probe, state.room.bounds, activeColliders(state));
  return probe;
};

export function spawn(state, kind, x, y, elite) {
  const at = spawnable(state, x, y, 0.45);
  const e = buildEnemy({ id: `mg-${++state.midgame.seq}`, kind, x: at.x, y: at.y, noDrops: true });
  e.relentless = true;
  e.provoked = true;
  e.sight = 60;
  e.soak = 0;
  if (kind === "warder") e.mg = { art: "shield", open: 0, guard: true };
  if (kind === "caller") { e.brain = "caller"; e.mg = { art: "witch", t: 150, move: null }; }
  if (kind === "headbrewer") { e.brain = "boss"; e.poise = true; e.mg = { art: "golem", t: 90, move: null, cycle: 0, open: 0, scale: 1.9 }; }
  if (elite) { // a fixed, named tougher version; nothing scales with Jim's level
    e.hp = e.maxHp = elite.hp;
    e.mg = { open: 0, ...e.mg, scale: elite.scale };
  }
  state.enemies.push(e);
  addFx(state, "splash", e.x, e.y);
  return e;
}

function spawnGroup(state) {
  const m = state.midgame, p = state.player;
  for (const [kind, x, y, elite] of wavesOf(state)[m.wave].groups[m.group]) {
    // Never on top of Jim: take the mirrored post instead.
    const near = Math.hypot(x - p.x, y - p.y) < 4;
    spawn(state, kind, near ? state.room.bounds.maxX - x : x, near ? state.room.bounds.maxY - y + 1 : y, elite);
  }
  m.group += 1;
}

function stepRoster(state) {
  const m = state.midgame, p = state.player, cfg = state.room.midgame;
  if (p.defeated || m.phase === "won") return;
  if (m.phase === "break") {
    if (--m.wait > 0) return;
    m.phase = "fight"; m.group = 0; state.enemies = [];
    spawnGroup(state);
    state.events.push({ type: "mgWave", n: m.wave + 1, total: wavesOf(state).length, name: wavesOf(state)[m.wave].name, hint: wavesOf(state)[m.wave].hint });
    return;
  }
  const left = state.enemies.filter(e => e.hp > 0).length;
  if (m.group < wavesOf(state)[m.wave].groups.length && left <= cfg.reinforceAt) { spawnGroup(state); return; }
  if (left) return;
  state.hazards = [];
  const cleared = m.wave + 1;
  earn(state, "wave_" + cleared);
  if (cleared >= wavesOf(state).length) { m.phase = "won"; state.events.push({ type: "mgWon", ticks: m.ticks }); return; }
  m.wave = cleared; m.phase = "break"; m.wait = cfg.breather;
  p.hp = Math.min(p.maxHp, p.hp + cfg.rest.hearts);
  p.loadout.fill = capacity(p.loadout);
  const id = cfg.unlocks[cleared];
  if (id && !m.unlocked.includes(id)) { m.unlocked.push(id); state.events.push({ type: "mgUnlock", id }); }
}

// Called by step() before the enemies move.
export function stepMidgame(state, dt, firstHit) {
  const m = state.midgame, p = state.player, cfg = state.room.midgame;
  if (!m) return;
  if (m.phase !== "won") m.ticks += 1;
  for (const k in m.cooldowns) if (m.cooldowns[k] > 0) m.cooldowns[k] -= 1;
  afterHits(state, firstHit);
  if (m.shield && (--m.shield.ticks <= 0 || m.shield.hits <= 0)) burstShield(state);
  for (const g of m.gusts) g.t += 1;
  for (const r of m.rings) r.t += 1;
  m.gusts = m.gusts.filter(g => g.t < 24);
  m.rings = m.rings.filter(r => r.t < r.life);
  for (const e of state.enemies) {
    if (e.soak > 0) e.soak -= 1;
    if (e.kind === "warder") {
      if (e.mg.open > 0) e.mg.open -= 1;
      const to = unit(p.x - e.x, p.y - e.y);
      // Open after its own swing, while staggered, or to anyone at its side or back.
      const spent = e.mode === "stun" || e.mg.open > 0 || (e.mode === "attack" && e.t >= 36);
      e.mg.guard = !spent && e.facing.x * to.x + e.facing.y * to.y > 0.5;
      e.armor = e.mg.guard ? 0.2 : 1;
    }
  }
  // Melvin's shoulder check.
  const melvin = state.party.find(c => c.id === "melvin");
  if (m.melvin > 0) m.melvin -= 1;
  else if (melvin && !p.defeated) {
    const e = state.enemies.find(a => a.hp > 1 && a.brain !== "boss" && dist(a, melvin) <= cfg.melvin.range && (a.mode === "attack" || a.mg?.move));
    if (e) {
      damage(state, e, cfg.melvin.damage);
      shove(state, e, melvin, 1.4, 24);
      melvin.swing = 18;
      m.melvin = cfg.melvin.every;
      state.events.push({ type: "mechanism", message: "Melvin: Shoulder check!" });
    }
  }
  if (cfg.maintain) cfg.maintain(state,firstHit);
  else stepRoster(state);
}

function walk(state, e, dx, dy, speed, dt) {
  e.facing = unit(dx, dy);
  e.x += e.facing.x * speed * dt;
  e.y += e.facing.y * speed * dt;
  e.mode = "chase";
}

function stunned(state, e, dt) {
  if (e.mode !== "stun") return false;
  const k = e.stun / (e.stunMax || 12);
  e.x += e.kx * 4 * e.knockMul * k * dt;
  e.y += e.ky * 4 * e.knockMul * k * dt;
  if (--e.stun <= 0) e.mode = "chase";
  resolveWorld(e, state.room.bounds, activeColliders(state));
  return true;
}

const CALL = { heal: 100, hex: 62, amount: 3, rest: 260 };
function stepCaller(state, e, dt) {
  const p = state.player, m = e.mg;
  if (stunned(state, e, dt)) { m.move = null; return; }
  const to = { x: p.x - e.x, y: p.y - e.y }, d = Math.hypot(to.x, to.y);
  // Any hit breaks a chant.
  if (m.move && e.hitTick > m.began) { m.move = null; m.t = CALL.rest / 2; }
  if (m.move) {
    e.mode = "attack"; e.t += 1; e.facing = unit(to.x, to.y);
    const ally = state.enemies.find(a => a.id === m.target && a.hp > 0);
    if (m.move === "heal" && !ally) { m.move = null; return; }
    if (e.t >= CALL[m.move]) {
      if (m.move === "heal") {
        ally.hp = Math.min(ally.maxHp, ally.hp + CALL.amount);
        addFx(state, "splash", ally.x, ally.y);
        state.events.push({ type: "mechanism", message: "Refill served! Hit the Caller to stop the next one." });
      }
      m.move = null; m.t = CALL.rest; e.mode = "chase"; e.t = 0;
    }
    return;
  }
  if (m.t > 0) m.t -= 1;
  else if (!p.defeated) {
    const ally = state.enemies.filter(a => a !== e && a.hp > 0 && a.hp < a.maxHp && a.brain !== "boss" && dist(a, e) <= 12)
      .sort((a, b) => (b.maxHp - b.hp) - (a.maxHp - a.hp))[0];
    m.began = state.tick; e.t = 0;
    if (ally) { m.move = "heal"; m.target = ally.id; }
    else if (d < 10) { m.move = "hex"; addHazard(state, p.x, p.y, { delay: CALL.hex, life: 24, r: 1.3, damage: 1 }); }
    return;
  }
  // Keep a distance.
  if (d < 4.5) walk(state, e, -to.x, -to.y, 2, dt);
  else if (d > 7.5) walk(state, e, to.x, to.y, 1.7, dt);
  else { e.mode = "idle"; e.facing = unit(to.x, to.y); }
  resolveWorld(e, state.room.bounds, activeColliders(state));
}

export const BOSS = {
  cleave:  { windup: 48, active: 8, recovery: 50, reach: 1.5, radius: 2.1, damage: 2, guardCost: 3 },
  charge:  { windup: 56, active: 46, recovery: 50, speed: 11, damage: 2, guardCost: 3, winded: 190 },
  barrage: { windup: 55, active: 1, recovery: 60, kegs: 5 }
};
const CALLS = [
  { at: 0.66, message: "The Head Brewer calls the rats!", foes: [["swarmer", 4, 4], ["swarmer", 24, 4], ["swarmer", 4, 15], ["swarmer", 24, 15]] },
  { at: 0.33, message: "Last orders! The staff pile in.", foes: [["warder", 4, 9], ["warder", 24, 9], ["caller", 14, 16]] }
];
export function staggerBoss(state, e, ticks) {
  e.mg.open = Math.max(e.mg.open, ticks);
  e.mg.move = null; e.mode = "stun"; e.t = 0;
  state.events.push({ type: "mechanism", message: "The Head Brewer is winded. Hit him!" });
  earn(state, "feat_stagger");
}
function stepBoss(state, e, dt) {
  const p = state.player, m = e.mg;
  e.armor = m.open > 0 ? 1.25 : 0.75; // thick apron: the openings are where the damage is
  if (m.open > 0) { if (--m.open === 0) { e.mode = "chase"; m.t = 40; } else e.mode = "stun"; return; }
  const call = CALLS[m.called || 0];
  if (call && e.hp <= e.maxHp * call.at) {
    m.called = (m.called || 0) + 1;
    for (const [kind, x, y] of call.foes) spawn(state, kind, x, y);
    state.events.push({ type: "mechanism", message: call.message });
  }
  const to = { x: p.x - e.x, y: p.y - e.y }, d = Math.hypot(to.x, to.y);
  if (!m.move) {
    if (p.defeated) { e.mode = "idle"; return; }
    if (m.t > 0) { m.t -= 1; if (d > 2.2) walk(state, e, to.x, to.y, e.hp <= e.maxHp / 2 ? 2.4 : 1.9, dt); else e.mode = "idle"; }
    else {
      m.move = d < 3 && m.cycle % 3 !== 2 ? "cleave" : ["charge", "barrage", "charge"][m.cycle % 3];
      m.cycle += 1; e.t = 0; e.hitPlayer = false; e.mode = "attack"; e.facing = unit(to.x, to.y);
      state.events.push({ type: "mgTell", move: m.move });
      if (m.move === "barrage") for (let i = 0; i < BOSS.barrage.kegs; i++) {
        const a = (i / (BOSS.barrage.kegs - 1)) * Math.PI * 2;
        const x = p.x + (i ? Math.cos(a) * 2.6 : 0), y = p.y + (i ? Math.sin(a) * 2.6 : 0);
        addHazard(state, x, y, { delay: BOSS.barrage.windup + i * 9, life: 26, r: 1.25, damage: 1 }, { x: e.x, y: e.y, release: 1 });
      }
    }
  } else {
    const a = BOSS[m.move], age = e.t - a.windup;
    e.mode = "attack"; e.t += 1;
    if (age >= 0 && age < a.active) {
      if (m.move === "cleave") {
        const c = { x: e.x + e.facing.x * a.reach, y: e.y + e.facing.y * a.reach };
        if (!e.hitPlayer && dist(c, p) <= a.radius + p.radius * 0.5) { e.hitPlayer = true; hurtPlayer(state, a.damage, e.x, e.y, { guardCost: a.guardCost }); }
      } else if (m.move === "charge") {
        const want = { x: e.x + e.facing.x * a.speed * dt, y: e.y + e.facing.y * a.speed * dt };
        e.x = want.x; e.y = want.y;
        resolveWorld(e, state.room.bounds, activeColliders(state));
        if (!e.hitPlayer && dist(e, p) <= e.radius + p.radius + 0.1) { e.hitPlayer = true; hurtPlayer(state, a.damage, e.prevX, e.prevY, { guardCost: a.guardCost }); }
        if (Math.hypot(e.x - want.x, e.y - want.y) > 0.06) { addFx(state, "splash", e.x, e.y); staggerBoss(state, e, a.winded); return; }
      }
    }
    if (age >= a.active + a.recovery) { m.move = null; m.t = e.hp <= e.maxHp / 2 ? 35 : 60; e.t = 0; e.mode = "chase"; }
  }
  resolveWorld(e, state.room.bounds, activeColliders(state));
}

export function stepBrain(state, e, dt) {
  if (e.brain === "cultist") {
    const p=state.player, d= Math.hypot(p.x-e.x,p.y-e.y);
    const route=e.cultistContext?.route??state.midgame.route;
    if (!route || route.age<=-20) e.facing=unit(p.x-e.x,p.y-e.y);
    if (d < p.radius+e.radius) {
      const dir=d ? unit(p.x-e.x,p.y-e.y) : {x:0,y:1};
      p.x=e.x+dir.x*(p.radius+e.radius);p.y=e.y+dir.y*(p.radius+e.radius);
      resolveWorld(p,state.room.bounds,activeColliders(state));
    }
    return;
  }
  else if (e.brain === "boss") stepBoss(state, e, dt);
  else stepCaller(state, e, dt);
  // Jim is never stood inside.
  const p = state.player, dx = e.x - p.x, dy = e.y - p.y, d = Math.hypot(dx, dy), min = e.radius + p.radius;
  if (d < min && d > 1e-6) { e.x = p.x + dx / d * min; e.y = p.y + dy / d * min; resolveWorld(e, state.room.bounds, activeColliders(state)); }
}

// Restart the wave Jim fell in. Abilities already earned are kept.
export function retryWave(state) {
  const m = state.midgame, p = state.player;
  Object.assign(p, { x: state.room.playerStart.x, y: state.room.playerStart.y, vx: 0, vy: 0, hp: p.maxHp, defeated: false, invuln: 90, knockTicks: 0,
    attack: null, dodge: null, dodgeI: 0, cooldowns: {}, queuedAction: null, blocking: false, guardT: 0, guardBroken: 0, guard: 5, pushTicks: 0 });
  p.prevX = p.x; p.prevY = p.y;
  p.loadout.fill = capacity(p.loadout);
  state.enemies = []; state.hazards = []; state.projectiles = []; state.fx = []; state.puddles = [];
  state.party.forEach((c, i) => Object.assign(c, { x: p.x + (i ? 1.5 : -1.5), y: p.y + 1, trail: [{ x: p.x, y: p.y }] }));
  Object.assign(m, { phase: "break", wait: 90, group: 0, cooldowns: {}, queued: null, shield: null, combo: 0, rings: [], gusts: [] });
}

// Read-only view for the renderer and HUD.
export function snapMidgame(state) {
  const m = state.midgame, cfg = state.room.midgame;
  return {
    wave: m.wave + 1, total: wavesOf(state).length, phase: m.phase, wait: m.wait,
    ...(m.route && {route:{...m.route}}), ...(m.pints && {stranger:snapStranger(m)}),
    ...(m.cultistDuels?.length && {cultistCasts:m.cultistDuels.map(({context:c})=>({...snapStranger(c),route:c.route?{...c.route}:null}))}),
    unlocked: [...m.unlocked],
    cooldowns: Object.fromEntries(SKILLS.map(id => [id, (m.cooldowns[id] || 0) / abilityDef(state, id).cooldown])),
    shield: m.shield && { ...m.shield }, combo: m.combo,
    ...(state.progression && { rank: { ...state.progression.current } }),
    gusts: m.gusts.map(g => ({ ...g })), rings: m.rings.map(r => ({ ...r })),
    marks: state.enemies.filter(e => e.hp > 0).map(e => ({
      id: e.id, x: e.x, y: e.y, r: e.radius, soaked: e.soak > 0, guard: !!e.mg?.guard, facing: { ...e.facing },
      open: e.brain === "boss" && e.mg.open > 0, move: e.mg?.move || null, t: e.t, hp: e.hp, maxHp: e.maxHp, boss: e.brain === "boss",
      target: e.mg?.move === "heal" ? state.enemies.find(a => a.id === e.mg.target && a.hp > 0) : null
    })),
    slam: state.player.attack?.slam ? { x: state.player.x + state.player.attack.facing.x * cfg.abilities.slam.reach,
      y: state.player.y + state.player.attack.facing.y * cfg.abilities.slam.reach, r: cfg.abilities.slam.radius,
      k: Math.min(1, state.player.attack.t / cfg.abilities.slam.timing.windup) } : null
  };
}

// Extra fields that let the existing enemy renderer pose these foes with the existing sheets.
export function snapFoe(e) {
  const m = e.mg;
  if (!m) return null;
  const out = { trialRole: m.art, open: (m.open || 0) > 0 };
  if (e.brain === "cultist") out.cultist=true;
  if (e.brain === "cultist") out.attack = m.move ? {phase:"windup",progress:Math.min(1,e.t/48)} : null;
  if (e.brain === "caller") out.attack = m.move ? { phase: "windup", progress: Math.min(1, e.t / CALL[m.move]) } : null;
  if (e.brain === "boss") {
    const a = m.move && BOSS[m.move];
    out.attack = a ? { phase: e.t < a.windup ? "windup" : e.t < a.windup + a.active ? "active" : "recovery", progress: Math.min(1, e.t / a.windup) } : null;
  }
  if(e.expanseRole)out.expanseRole=e.expanseRole;
  if (m.scale) out.scale = m.scale; // the boss and the elites are drawn bigger
  return out;
}
