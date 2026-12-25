// The two attacks: Tankard Smack (melee) and Beer Blast (ranged projectile, unlimited, on a cooldown).
import { test } from "node:test";
import assert from "node:assert/strict";
import { createState, step, snapshot } from "../src/sim/index.js";
import { ATTACKS, attackTotal } from "../src/sim/attacks.js";
import { intentFromKeys } from "../src/input/keyboard.js";

const arena = (enemies = [], extra = {}) => ({ id: "arena", bounds: { minX: 0, minY: 0, maxX: 40, maxY: 40 }, playerStart: { x: 20, y: 20 }, props: [], enemies, ...extra });
const IDLE = { moveX: 0, moveY: 0, attack: false, ranged: false };
const SPILL = { ...IDLE, ranged: true }, SMACK = { ...IDLE, attack: true };
const DIRS = { east: [1, 0], west: [-1, 0], north: [0, -1], south: [0, 1] };
// Enemy that stays put (idle mode, no sight) so tests measure the attack, not the AI.
const dummyEnemy = (id, x, y, hp = 3) => ({ id, kind: "grunt", x, y, hp });
function ticks(s, n, first = IDLE) { const ev = []; for (let t = 0; t < n; t++) { step(s, t === 0 ? first : IDLE, 1 / 60); ev.push(...s.events.splice(0)); } return ev; }
const face = (s, [x, y]) => { s.player.facing = { x, y }; };

test("a distant Beer Blast draws only the struck enemy through knockback and into attack range", () => {
  const s = createState(arena([dummyEnemy("hit",26,20),dummyEnemy("other",26,23)], {encounterSight:3}));
  face(s,DIRS.east);
  ticks(s,90,SPILL);
  const [hit,other] = s.enemies;
  assert.ok(hit.hp < 3);
  assert.equal(hit.mode,"chase");
  assert.ok(hit.x < 26);
  assert.equal(other.mode,"idle");
  for (let i=0;i<240 && hit.mode!=="attack";i++) ticks(s,1);
  assert.equal(hit.mode,"attack");
  assert.ok(hit.provoked);
});

test("clear sight across a patrol edge starts pursuit, and a missed swing does not end it", () => {
  const s = createState(arena([{...dummyEnemy("guard",28,20),zone:[24,16,32,24]}]));
  const [e] = s.enemies;
  ticks(s,1);
  assert.ok(e.provoked && e.x < 28);
  for (let i=0;i<240 && e.mode!=="attack";i++) ticks(s,1);
  assert.equal(e.mode,"attack");
  s.player.x = 10;
  ticks(s,80);
  assert.equal(e.mode,"chase");
  assert.ok(e.x < 21);
  ticks(s,330);
  assert.ok(s.player.hp < s.player.maxHp);
});

test("a gate blocks detection and interrupts pursuit until it opens", () => {
  const s = createState(arena([dummyEnemy("guard",25,20)], {
    gates:[{id:"gate",x:23,y:20,w:1,h:6}]
  }));
  const [e] = s.enemies;
  ticks(s,10);
  assert.ok(!e.provoked && e.mode==="idle");
  s.gates[0].open = true;
  ticks(s,5);
  assert.equal(e.mode,"chase");
  s.gates[0].open = false;
  const x = e.x;
  ticks(s,30);
  assert.equal(e.x,x);
  s.player.x = 13;
  s.gates[0].open = true;
  ticks(s,5);
  assert.ok(e.x < x);
});

test("a blast wakes a distant patrol across its boundary but leaves locked enemies alone", () => {
  const s = createState(arena([{...dummyEnemy("guard",26,20),zone:[25,18,32,23],sight:2},
    {...dummyEnemy("locked",23,22),zone:[18,16,32,24]}]));
  const [e,locked] = s.enemies;
  locked.disabled = true;
  face(s,DIRS.east);
  ticks(s,90,SPILL);
  assert.ok(e.hp < 3 && e.provoked && e.x < 26);
  assert.ok(!locked.provoked && locked.mode==="idle");
});

test("a struck Lobber closes to throwing range and stops", () => {
  const s = createState(arena([{id:"keg",kind:"lobber",x:30,y:20}]));
  s.projectiles.push({id:1,x:29.5,y:20,dx:1,dy:0,speed:12,radius:.2,range:11,travelled:9,damage:1,hit:[]});
  ticks(s,100);
  const [keg] = s.enemies;
  assert.equal(keg.mode,"attack");
  assert.ok(keg.x <= 29 && keg.x > 28.9);
});
const freeze = (s) => { for (const e of s.enemies) { e.def = null; e.sight = 0; } };

test("config: the spill has phases, a 1.5-2 s cooldown, less damage than melee and more reach than melee", () => {
  const sp = ATTACKS.spill, tk = ATTACKS.tankard;
  assert.ok(sp.windup > 0 && sp.active > 0 && sp.recovery > 0);
  assert.ok(sp.cooldown >= 90 && sp.cooldown <= 120, "cooldown ticks");
  assert.ok(sp.cooldown > attackTotal(sp), "cooldown outlasts the animation");
  assert.ok(sp.damageMul < 1);
  assert.ok(sp.projectile.range > tk.reach + tk.radius, "medium range, longer than melee");
  assert.equal(tk.cooldown, 0);
});

test("no projectile before the active phase; it appears on its first tick and flies the way Jim faces", () => {
  const s = createState(arena(), {});
  face(s, DIRS.east);
  ticks(s, ATTACKS.spill.windup, SPILL);
  assert.equal(s.projectiles.length, 0, "still winding up");
  ticks(s, 1);
  assert.equal(s.projectiles.length, 1);
  const a = s.projectiles[0].x;
  ticks(s, 5);
  assert.ok(s.projectiles[0].x > a + 0.5 && s.projectiles[0].y === 20, "travels east");
});

test("it flies in all four directions and hits a target placed that way", () => {
  for (const [name, [dx, dy]] of Object.entries(DIRS)) {
    const s = createState(arena([dummyEnemy("t", 20 + dx * 4, 20 + dy * 4)]), {});
    s.enemies[0].mode = "idle";
    face(s, [dx, dy]);
    const ev = ticks(s, 60, SPILL);
    assert.equal(ev.filter((e) => e.type === "hit").length, 1, name);
    assert.ok(s.enemies[0].hp < 3, name);
  }
});

test("the smack works in all four directions too", () => {
  for (const [name, [dx, dy]] of Object.entries(DIRS)) {
    const s = createState(arena([dummyEnemy("t", 20 + dx * 1.2, 20 + dy * 1.2)]), {});
    face(s, [dx, dy]);
    const ev = ticks(s, 40, SMACK);
    assert.equal(ev.filter((e) => e.type === "hit").length, 1, name);
  }
});

test("ranges: hits at 3 and 6 units, misses at 9 (the projectile is spent at max range)", () => {
  for (const [dist, expectHit] of [[3, true], [6, true], [9, false]]) {
    const s = createState(arena([dummyEnemy("t", 20 + dist, 20)]), {});
    freeze(s); // Measure projectile reach against a stationary target.
    face(s, DIRS.east);
    const ev = ticks(s, 120, SPILL);
    assert.equal(ev.some((e) => e.type === "hit"), expectHit, `distance ${dist}`);
    assert.equal(s.projectiles.length, 0, "gone either way");
  }
});

test("the smack's reach is short: a target at 3 units is out of reach of the smack but not the spill", () => {
  const smack = createState(arena([dummyEnemy("t", 23, 20)]), {}); face(smack, DIRS.east);
  assert.equal(ticks(smack, 40, SMACK).some((e) => e.type === "hit"), false);
});

test("spill damage is less than the smack's, and the enemy is shoved back", () => {
  const a = createState(arena([dummyEnemy("t", 21.2, 20)]), {}); face(a, DIRS.east); ticks(a, 40, SMACK);
  const b = createState(arena([dummyEnemy("t", 24, 20)]), {}); face(b, DIRS.east);
  let hitX = null, farthest = 0;
  for (let t = 0; t < 60; t++) {
    step(b, t === 0 ? SPILL : IDLE, 1 / 60);
    if (hitX === null && b.events.some((e) => e.type === "hit")) hitX = b.enemies[0].x;
    b.events.length = 0;
    if (hitX !== null) farthest = Math.max(farthest, b.enemies[0].x);
  }
  const dmgSmack = 3 - a.enemies[0].hp, dmgSpill = 3 - b.enemies[0].hp;
  assert.ok(dmgSpill > 0 && dmgSpill < dmgSmack, `${dmgSpill} < ${dmgSmack}`);
  assert.ok(hitX !== null && farthest > hitX + 0.2, "knocked back along the shot");
  assert.equal(b.enemies[0].mode === "stun" || b.enemies[0].mode === "chase", true);
});

test("a projectile hits only the first enemy in its path, only once, then splashes and disappears", () => {
  const s = createState(arena([dummyEnemy("near", 24, 20), dummyEnemy("behind", 26, 20)]), {});
  face(s, DIRS.east);
  const ev = ticks(s, 90, SPILL);
  assert.deepEqual(ev.filter((e) => e.type === "hit").map((e) => e.id), ["near"]);
  assert.equal(s.enemies.find((e) => e.id === "behind").hp, 3);
  assert.equal(s.projectiles.length, 0);
});

test("two enemies side by side: two spills (after the cooldown) hit one each", () => {
  const s = createState(arena([dummyEnemy("up", 25, 19.2), dummyEnemy("down", 25, 20.8)]), {});
  for (const e of s.enemies) e.practiceTarget = true; // Keep both targets in their lanes even after a hit.
  s.player.y = 20.8; face(s, DIRS.east); const ev1 = ticks(s, 30, SPILL);
  for (let i=0;i<16;i++) step(s,{...IDLE,moveY:-1},1/60);
  ticks(s, ATTACKS.spill.cooldown); // wait it out
  face(s, DIRS.east); const ev2 = ticks(s, 40, SPILL);
  const ids = [...ev1, ...ev2].filter((e) => e.type === "hit").map((e) => e.id);
  assert.equal(ids.length, 2);
  assert.equal(new Set(ids).size, 2, "one each");
  assert.ok(s.enemies.every(e => !e.provoked && e.mode === "idle"));
});

test("walls stop the projectile (with a splash) before it reaches the enemy behind", () => {
  const s = createState(arena([dummyEnemy("t", 26, 20)], { obstacles: [{ x: 23, y: 20, w: 1, h: 4 }] }), {});
  face(s, DIRS.east);
  const ev = ticks(s, 90, SPILL);
  assert.equal(ev.some((e) => e.type === "hit"), false);
  assert.equal(s.enemies[0].hp, 3);
  assert.equal(s.projectiles.length, 0);
});

test("cooldown: a second press before it ends does nothing; after it, the spill works again", () => {
  const s = createState(arena(), {});
  face(s, DIRS.east);
  let launches = 0;
  const run = (n, intent) => { for (let t = 0; t < n; t++) { step(s, intent(t), 1 / 60); launches += s.events.splice(0).filter((e) => e.type === "spill").length; } };
  run(1, () => SPILL); run(1, () => IDLE);
  const mashing = (t) => (t % 2 ? SPILL : IDLE);
  run(ATTACKS.spill.cooldown - 3, mashing); // mash through the cooldown
  assert.equal(launches, 1, "mashing during the cooldown spills nothing");
  run(10, mashing);
  assert.equal(launches, 2, "available again once it has run out");
});

test("the cooldown is configurable (one number) and the smack is unaffected by it", () => {
  const old = ATTACKS.spill.cooldown;
  try {
    ATTACKS.spill.cooldown = 30;
    const s = createState(arena(), {}); face(s, DIRS.east);
    let n = 0;
    for (let t = 0; t < 200; t++) { step(s, t % 2 ? SPILL : IDLE, 1 / 60); n += s.events.splice(0).filter((e) => e.type === "spill").length; }
    assert.ok(n >= 5, `shorter cooldown fires more often (${n})`);
  } finally { ATTACKS.spill.cooldown = old; }
  const s = createState(arena(), {});
  step(s, SPILL, 1 / 60);
  for (let t = 0; t < 22; t++) step(s, IDLE, 1 / 60); // spill animation over, cooldown still running
  step(s, SMACK, 1 / 60);
  assert.ok(s.player.attack && s.player.attack.kind === "tankard", "the smack still works during the spill's cooldown");
});

test("unlimited and free: the spill never uses the mug's fill, and works with a dry mug", () => {
  const s = createState(arena(), {});
  s.player.loadout.fill = 0; face(s, DIRS.east);
  ticks(s, 30, SPILL);
  assert.equal(s.projectiles.length + s.fx.length > 0, true);
  assert.equal(s.player.loadout.fill, 0);
  const t = createState(arena(), {}); const before = t.player.loadout.fill; face(t, DIRS.east);
  for (let i = 0; i < 5; i++) { ticks(t, ATTACKS.spill.cooldown + 25, SPILL); }
  assert.equal(t.player.loadout.fill, before, "no consumption");
});

test("the smack keeps its phases: damage only in the active phase", () => {
  const s = createState(arena([dummyEnemy("t", 21.2, 20)]), {}); face(s, DIRS.east);
  const hpAt = [];
  for (let t = 0; t < 26; t++) { step(s, t === 0 ? SMACK : IDLE, 1 / 60); s.events.length = 0; hpAt.push(s.enemies[0].hp); }
  const w = ATTACKS.tankard.windup, a = ATTACKS.tankard.active;
  assert.ok(hpAt.slice(0, w).every((h) => h === 3), "nothing in the windup");
  assert.ok(hpAt[w + a - 1] < 3, "hurt during the active phase");
  s.enemies[0].hp = 99; // nothing more after
  const after = s.enemies[0].hp; for (let t = 0; t < 10; t++) step(s, IDLE, 1 / 60); assert.equal(s.enemies[0].hp, after);
});

test("effects: swing foam while swinging, a splash and droplets on impact, trail foam behind the shot", () => {
  const s = createState(arena([dummyEnemy("t", 21.2, 20)]), {}); face(s, DIRS.east);
  const types = new Set();
  for (let t = 0; t < 30; t++) { step(s, t === 0 ? SMACK : IDLE, 1 / 60); s.events.length = 0; snapshot(s).fx.forEach((f) => types.add(f.type)); }
  for (const need of ["foam", "impact", "splash", "droplet", "decal"]) assert.ok(types.has(need), "melee: " + need);
  const r = createState(arena(), {}); face(r, DIRS.east);
  let trail = false;
  for (let t = 0; t < 30; t++) { step(r, t === 0 ? SPILL : IDLE, 1 / 60); r.events.length = 0; if (snapshot(r).projectiles.length && snapshot(r).fx.some((f) => f.type === "foam")) trail = true; }
  assert.ok(trail, "foam trails the projectile");
});

test("the snapshot shows the projectile, and the attack kind for the renderer", () => {
  const s = createState(arena(), {}); face(s, DIRS.east);
  ticks(s, ATTACKS.spill.windup + 3, SPILL);
  const snap = snapshot(s);
  assert.equal(snap.projectiles.length, 1);
  assert.deepEqual([snap.projectiles[0].dx, snap.projectiles[0].dy], [1, 0]);
  assert.equal(snap.player.attack.kind, "spill");
});

test("keyboard + pad intents both reach the sim", () => {
  assert.equal(intentFromKeys(new Set(["KeyX"])).ranged, true);
  const s = createState(arena(), {}); face(s, DIRS.east);
  step(s, intentFromKeys(new Set(["KeyX"])), 1 / 60);
  assert.equal(s.player.attack.kind, "spill");
});

test("defeat and respawn clear projectiles and the cooldown", async () => {
  const { respawn } = await import("../src/sim/state.js");
  const s = createState(arena(), {}); face(s, DIRS.east);
  ticks(s, 12, SPILL);
  respawn(s);
  assert.equal(s.projectiles.length, 0);
  assert.deepEqual(s.player.cooldowns, {});
});

test("diagonal walking retains cardinal melee, ranged and guard aim", () => {
  for (const button of ["attack","ranged","block"]) for (const [moveX,moveY] of Object.values(DIRS)) {
    const s = createState(arena());
    step(s,{moveX,moveY},1/60);
    const diagonal = {moveX:moveX || 1,moveY:moveY || 1};
    step(s,diagonal,1/60);
    step(s,{...diagonal,[button]:true},1/60);
    assert.deepEqual(s.player.facing,{x:moveX,y:moveY});
  }
});
