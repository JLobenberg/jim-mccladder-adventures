// Tankard swing: timing lives in the sim, in ticks.
import { test } from "node:test";
import assert from "node:assert/strict";
import { createState, step, snapshot, ATTACKS, phaseAt, attackTotal } from "../src/sim/index.js";
import { intentFromKeys } from "../src/input/keyboard.js";
import room from "../src/data/room01.js";
import { readFileSync } from "node:fs";
import { indexDefs } from "../src/sim/index.js";
const json = (p) => JSON.parse(readFileSync(p, "utf8"));
const propDefs = { ...indexDefs(json("assets/props/manifest.json"), "props", "./assets"), ...indexDefs(json("assets/buildings/manifest.json"), "buildings", "./assets") };

const DT = 1 / 60;
const D = ATTACKS.tankard;
const mkRoom = (targets = []) => ({ id: "t", bounds: { minX: 0, minY: 0, maxX: 40, maxY: 30 }, playerStart: { x: 10, y: 10 }, obstacles: [], targets });
const IDLE = { moveX: 0, moveY: 0, attack: false };
const PRESS = { moveX: 0, moveY: 0, attack: true };
const run = (s, intent, n) => { for (let i = 0; i < n; i++) step(s, intent, DT); };

test("phases are windup -> active -> recovery -> over, measured in ticks", () => {
  const seq = [];
  for (let t = 0; t <= attackTotal(D); t++) seq.push(phaseAt(D, t));
  assert.equal(seq.filter((p) => p === "windup").length, D.windup);
  assert.equal(seq.filter((p) => p === "active").length, D.active);
  assert.equal(seq.filter((p) => p === "recovery").length, D.recovery);
  assert.equal(seq.at(-1), null);
  assert.deepEqual([seq[0], seq[D.windup], seq[D.windup + D.active]], ["windup", "active", "recovery"]);
});

test("a press starts a swing that runs its full length then ends", () => {
  const s = createState(mkRoom());
  step(s, PRESS, DT);
  assert.equal(snapshot(s).player.attack.phase, "windup");
  run(s, IDLE, attackTotal(D) - 1);
  assert.equal(s.player.attack, null);
});

test("holding the button does not chain swings; a new press after it ends does", () => {
  const s = createState(mkRoom());
  run(s, PRESS, attackTotal(D) + 30); // held the whole time
  assert.equal(s.player.attack, null, "no second swing while still held");
  run(s, IDLE, 1);
  step(s, PRESS, DT);
  assert.ok(s.player.attack, "released and pressed again starts a new swing");
});

test("pressing during a swing is ignored (no restart, no cancel)", () => {
  const s = createState(mkRoom());
  step(s, PRESS, DT); run(s, IDLE, 3);
  const t = s.player.attack.t;
  step(s, PRESS, DT);
  assert.equal(s.player.attack.t, t + 1);
});

test("turn and swing uses the new direction, then locks position and facing", () => {
  const s = createState(mkRoom());
  run(s, { moveX: 1, moveY: 0, attack: false }, 5); // face east
  const x0 = s.player.x;
  step(s, { moveX: 0, moveY: -1, attack: true }, DT);
  assert.deepEqual(s.player.attack.facing, { x: 0, y: -1 });
  run(s, { moveX: -1, moveY: 0, attack: false }, attackTotal(D) - 2);
  assert.equal(s.player.x, x0);
  assert.equal(s.player.y, 10);
  assert.deepEqual(s.player.facing, { x: 0, y: -1 });
  run(s, { moveX: 0, moveY: -1, attack: false }, 3);
  assert.ok(s.player.y < 10, "free to move again after recovery");
});

test("damage happens only on active ticks, once per target per swing, only in front", () => {
  const s = createState(mkRoom([
    { id: "front", x: 10.0 + D.reach, y: 10, hp: 3 },
    { id: "behind", x: 10.0 - D.reach, y: 10, hp: 3 },
    { id: "far", x: 10 + 3, y: 10, hp: 3 }
  ]));
  run(s, { moveX: 1, moveY: 0, attack: false }, 1); // face east (moves a hair, fine)
  s.player.x = 10; s.player.prevX = 10;
  const hpFront = [];
  step(s, PRESS, DT);
  for (let i = 0; i < attackTotal(D); i++) { hpFront.push(s.targets[0].hp); step(s, IDLE, DT); }
  // hp drops exactly when the active phase starts (tick index = windup), by exactly one hit's damage
  assert.deepEqual(hpFront.slice(0, D.windup), Array(D.windup).fill(3), "no damage during windup");
  assert.equal(s.targets[0].hp, 3 - D.damage, "one hit only, despite several active ticks");
  assert.equal(s.targets[1].hp, 3, "target behind is not hit");
  assert.equal(s.targets[2].hp, 3, "target out of reach is not hit");
});

test("a target is hit again by the next swing, and hp never goes below 0", () => {
  const s = createState(mkRoom([{ id: "d", x: 11, y: 10, hp: 1 }]));
  s.player.facing = { x: 1, y: 0 };
  step(s, PRESS, DT); run(s, IDLE, attackTotal(D));
  assert.equal(s.targets[0].hp, 0);
  step(s, PRESS, DT); run(s, IDLE, attackTotal(D));
  assert.equal(s.targets[0].hp, 0);
});

test("snapshot exposes phase, progress and a hitbox only while active", () => {
  const s = createState(mkRoom());
  step(s, PRESS, DT);
  assert.equal(snapshot(s).player.attack.hitbox, null);
  run(s, IDLE, D.windup);
  const a = snapshot(s).player.attack;
  assert.equal(a.phase, "active");
  assert.ok(a.hitbox && a.hitbox.r === D.radius);
  assert.ok(a.progress >= 0 && a.progress <= 1);
  assert.equal(snapshot(createState(mkRoom())).player.attack, null);
});

test("keyboard: Z is the tankard smack, X the beer blast, C the foam splash, Space dodges, Shift blocks; the arrow keys are movement only", () => {
  const none = { moveX: 0, moveY: 0, attack: false, ranged: false, splash: false, dodge: false, block: false };
  assert.deepEqual(intentFromKeys(new Set(["KeyZ"])), { ...none, attack: true });
  assert.deepEqual(intentFromKeys(new Set(["KeyX"])), { ...none, ranged: true });
  assert.deepEqual(intentFromKeys(new Set(["KeyC"])), { ...none, splash: true });
  assert.deepEqual(intentFromKeys(new Set(["Space"])), { ...none, dodge: true });
  assert.deepEqual(intentFromKeys(new Set(["ShiftLeft"])), { ...none, block: true });
  assert.deepEqual(intentFromKeys(new Set(["ShiftRight"])), { ...none, block: true });
  assert.deepEqual(intentFromKeys(new Set(["ArrowLeft", "ArrowUp"])), { ...none, moveX: -1, moveY: -1 });
  // WASD and the old action keys do nothing in play (E, R, Q and 1-4 are handled by main.js: talk, brew, next drink, pick drink)
  for (const old of ["KeyW", "KeyA", "KeyS", "KeyD", "KeyQ", "KeyE", "KeyR", "KeyJ"]) assert.deepEqual(intentFromKeys(new Set([old])), none, old + " does nothing in play");
});

test("the starter room has a training dummy that blocks movement and can be defeated", () => {
  const s = createState(room, propDefs);
  assert.ok(s.targets.length >= 1);
  const t = s.targets[0];
  s.player.x = s.player.prevX = t.x - 1.5; s.player.y = s.player.prevY = t.y;
  s.player.facing = { x: 1, y: 0 };
  run(s, { moveX: 1, moveY: 0, attack: false }, 120); // walk into it
  assert.ok(s.player.x < t.x - 0.4, "solid: Jim can't walk through");
  const hp0 = t.hp;
  for (let i = 0; i < hp0; i++) { step(s, PRESS, DT); run(s, IDLE, attackTotal(D) + 1); }
  assert.equal(t.hp, 0);
});

test("the active pose and hitbox begin on the actual damage tick", () => {
  const s = createState(mkRoom([{ id: "front", x: 10, y: 11, hp: 3 }]));
  run(s, PRESS, D.windup);
  assert.equal(snapshot(s).player.attack.phase, "windup");
  assert.equal(s.targets[0].hp, 3);
  step(s, IDLE, DT);
  assert.equal(snapshot(s).player.attack.progress, 0);
  assert.ok(snapshot(s).player.attack.hitbox);
  assert.equal(s.targets[0].hp, 2);
});

test("one press within six ticks of recovery chains once, earlier presses expire", () => {
  for (const remaining of [1, 6, 7]) {
    const s = createState(mkRoom());
    step(s, PRESS, DT);
    run(s, IDLE, attackTotal(D) - remaining - 1);
    step(s, PRESS, DT);
    run(s, IDLE, remaining - 1);
    assert.equal(s.player.attack, null);
    run(s, IDLE, 1);
    assert.equal(!!s.player.attack, remaining <= 6);
    run(s, IDLE, 60);
    assert.equal(s.events.filter(e => e.type === "swing").length, remaining <= 6 ? 2 : 1);
  }
});

test("Beer Blast waits for a dodge to finish, retaining the tapped aim", () => {
  const s = createState(mkRoom());
  step(s, { ...IDLE, dodge: true }, DT);
  step(s, { ...IDLE, ranged: true }, DT);
  assert.equal(s.player.attack, null);
  run(s, IDLE, 5);
  step(s, { ...IDLE, moveX: -1, ranged: true }, DT);
  run(s, IDLE, 2);
  assert.equal(s.player.attack, null);
  step(s, IDLE, DT);
  assert.equal(s.player.attack.kind, "spill");
  assert.deepEqual(s.player.attack.facing, { x: -1, y: 0 });
});

test("newest buffered command wins and no fill is spent for a cancelled splash", () => {
  const s = createState(mkRoom());
  s.player.cooldowns.splash = 4;
  const fill = s.player.loadout.fill;
  step(s, { ...IDLE, splash: true }, DT);
  step(s, { ...IDLE, dodge: true }, DT);
  run(s, IDLE, 14);
  assert.equal(s.player.loadout.fill, fill);
  assert.deepEqual(s.events.map(e => e.type), ["dodge"]);
});

test("the guard rejects buffered swings and cooldowns still run in full", () => {
  const s = createState(mkRoom());
  step(s, { ...PRESS, block: true }, DT);
  step(s, IDLE, DT);
  assert.equal(s.player.attack, null);
  s.player.cooldowns.spill = 4;
  step(s, { ...IDLE, ranged: true }, DT);
  run(s, IDLE, 3);
  assert.equal(s.player.attack, null);
  step(s, IDLE, DT);
  assert.equal(s.player.attack.kind, "spill");
});

test("Pilot receiver accepts flank grazes without extending tankard reach forward or behind", async () => {
  const {buildEnemy,ENEMIES}=await import("../src/sim/enemies.js");
  const {brewhandPilotRooms,BREWHAND_PILOT}=await import("../src/data/world/brewhandPilot.js");
  const {brewhandForkRooms}=await import("../src/data/world/brewhandFork.js");
  const {tryStartAttack,tickAttack,ATTACKS}=await import("../src/sim/attacks.js");
  const spec=brewhandPilotRooms[BREWHAND_PILOT].enemies[0];
  const plain={...spec,duel:false}, dot=Math.SQRT1_2;
  const check=(dx,dy,enemy=spec,f={x:0,y:-1},kind="tankard",mug="wooden_tankard",swapAfterStart)=>{
    const p={x:3,y:4,facing:f,loadout:{mug}};
    const t=buildEnemy({...enemy,x:p.x+f.x*dx-f.y*dy,y:p.y+f.y*dx+f.x*dy});
    assert.equal(t.radius,ENEMIES.brewhand.radius);
    assert.ok(tryStartAttack(p,kind));
    if (swapAfterStart) p.loadout.mug=swapAfterStart;
    p.attack.t=ATTACKS[kind].windup;
    const hit=tickAttack(p,[t]).length;
    assert.equal(tickAttack(p,[t]).length,0);
    return hit;
  };
  assert.equal(check(.9,1.03,plain),1);
  assert.equal(check(.9,1.12,plain),0);
  for (const dy of [-1.12,1.12]) assert.equal(check(.9,dy),1);
  assert.equal(check(.9,1.19),0);
  for (const mug of ["pewter_stein","chipped_pub_glass","hopglass_decanter"])
    assert.equal(check(.9,1.12,spec,{x:0,y:-1},"tankard",mug),0);
  assert.equal(check(.9,1.12,spec,{x:0,y:-1},"tankard","wooden_tankard","pewter_stein"),1);
  assert.equal(check(.9,1.12,spec,{x:0,y:-1},"tankard","pewter_stein","wooden_tankard"),0);
  assert.equal(check(1.94,0),1);
  assert.equal(check(1.96,.08),0);
  assert.equal(check(1.96,0),0);
  assert.equal(check(-.03,.1),0);
  assert.equal(check(.9,1.12,spec,{x:dot,y:-dot}),1);
  assert.equal(check(0,2.5,spec,{x:0,y:-1},"splash"),0);
  assert.ok(!Object.values(brewhandForkRooms).some(r=>r.enemies.some(e=>e.tankardReceiverPad)));
});
