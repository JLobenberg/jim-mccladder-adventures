import test from "node:test";
import assert from "node:assert/strict";
import { setup, play, ROOM } from "./brawlBot.js";
import { TUNING, MOVES, PLAN } from "../src/sim/kegmaster.js";
import { ENEMIES } from "../src/sim/enemies.js";
import { createState, restoreState } from "../src/sim/index.js";
import { installMechanisms, useDevice } from "../src/sim/mechanisms.js";
import { snapshot } from "../src/sim/snapshot.js";
import { makeSave, sanitizeSave } from "../src/save/save.js";
import { createStory } from "../src/story/story.js";
import { kegmasterPose } from "../src/render/kegmasterPose.js";
import { actionSheets } from "../src/render/enemyArt.js";

const KEG = ENEMIES.kegmaster;
// Wake him, skip the roar and hand him one move with Jim at a chosen spot.
function fight(move, px, py, bx = 17, by = 10, phase = 1) {
  const g = setup(), { state, boss } = g;
  g.place(17, 16.4); g.tick();
  if (phase > 1) { boss.hp = boss.maxHp * TUNING.phases[phase - 1]; for (let i = 0; i < 5; i++) g.tick(); state.brawl.phase = phase; boss.lessonFloor = 0; }
  Object.assign(state.brawl, { roar: 0, wait: 1, n: 0, crowd: 0, slamRest: 9999, backed: true });
  Object.assign(boss, { x: bx, y: by }); g.place(px, py);
  const moves = PLAN[phase].moves, was = [...moves];
  moves.splice(0, moves.length, move); g.tick(); g.tick(); moves.splice(0, moves.length, ...was);
  assert.equal(state.brawl.move, move);
  g.until = (fn, max = 600, intent = {}) => { for (let i = 0; i < max; i++) { if (fn()) return i; g.tick(typeof intent === "function" ? intent(i) : intent); } assert.fail("never happened: " + move); };
  return g;
}

test("Boss Design holds Claude Boss 1 as its own temporary fight", async () => {
  const { campaignById } = await import("../src/data/campaigns.js");
  const c = campaignById("claude-boss-1");
  assert.equal(c.label, "Claude Boss 1");
  assert.ok(c.development && c.sessionOnly && c.template);
});

test("a steady Kegmaster shrugs off most of a hit, a stumbling one takes all of it", () => {
  const g = fight("roll", 17, 11.4), { state, boss } = g;
  const swing = () => { const hp = boss.hp; g.place(17, boss.y + 1.4); state.player.facing = { x: 0, y: -1 }; state.player.aim = { x: 0, y: -1 }; g.tick({ attack: true }); for (let i = 0; i < 26; i++) g.tick(); return hp - boss.hp; };
  assert.equal(swing(), 2 * TUNING.armor);
  Object.assign(state.brawl, { open: 200, why: "return" }); g.tick();
  assert.equal(swing(), 2);
});

test("smacking his keg sends it home and opens him up", () => {
  const g = fight("roll", 17, 15.5), { state, boss } = g, p = state.player;
  p.facing = { x: 0, y: -1 }; p.aim = { x: 0, y: -1 };
  g.until(() => state.brawl.kegs.some(k => p.y - k.y < 2.3));
  g.tick({ attack: true });
  g.until(() => state.brawl.open > 0, 120);
  assert.equal(state.brawl.why, "return");
  assert.equal(p.hp, 5);
  assert.equal(boss.hp, KEG.hp - TUNING.bonus.return);
});

test("a rush ends in a barrel stack, in spilled beer, or against the wall", () => {
  const crash = fight("rush", 13.6, 10.6, 18, 10.6);
  // Jim stands in front of the west stack and steps aside once the lane locks.
  crash.until(() => crash.state.brawl.part === "active", 200, () => crash.state.brawl.t > MOVES.rush.windup[1] - 18 ? { moveY: 1 } : {});
  crash.until(() => crash.state.brawl.open > 0);
  assert.equal(crash.state.brawl.why, "crash");
  assert.equal(crash.state.brawl.stacks.filter(s => s.up).length, 3);
  assert.equal(crash.state.colliders.filter(c => c.kind === "stack").length, 3, "a broken stack no longer blocks");

  const slip = fight("rush", 17, 17, 17, 9);
  slip.state.brawl.slicks.push({ x: 17, y: 13.5, r: TUNING.slick.r, life: 600 });
  slip.until(() => slip.state.brawl.open > 0);
  assert.equal(slip.state.brawl.why, "slip");
  assert.equal(slip.state.brawl.slicks.length, 0, "one slip each");

  const wall = fight("rush", 17, 16.5, 17, 9);
  wall.until(() => wall.state.brawl.open > 0, 600, () => wall.state.brawl.part === "windup" && wall.state.brawl.t > 32 ? { moveX: 1 } : {});
  assert.equal(wall.state.brawl.why, "winded");
});

test("his grates scald him only when Jim opens the valve, then need time to recharge", () => {
  const g = fight("roll", 24, 9, 11.7, 13), { state, boss } = g;
  const west = state.interactables.find(i => i.id === "cb1_valve_west");
  useDevice(state, g.story, west);
  g.until(() => { boss.x = 11.7; boss.y = 13; return state.brawl.open > 0; }, 80);
  assert.equal(state.brawl.why, "scald");
  assert.equal(useDevice(state, g.story, west), "Still building pressure.");
  const own = fight("stoke", 12, 14.9, 11.7, 13, 2);
  own.until(() => own.state.hazards.some(h => h.t > h.delay), 200, () => { own.boss.x = 11.7; own.boss.y = 13; return {}; });
  assert.notEqual(own.state.brawl.why, "scald");
});

test("a last-second guard rebounds a slam; holding the mug up all day only blocks it", () => {
  for (const [lead, expected] of [[8, "clash"], [60, "winded"]]) {
    const g = fight("slam", 17, 11.6), { state } = g, p = state.player, wind = MOVES.slam.windup[1];
    p.facing = { x: 0, y: -1 }; p.aim = { x: 0, y: -1 };
    g.until(() => state.brawl.open > 0, 200, () => ({ block: state.brawl.part === "active" || state.brawl.t >= wind - lead }));
    assert.equal(state.brawl.why, expected);
    assert.equal(p.hp, 5);
  }
});

test("the shock ring passes over a dodge and stops behind a stack", () => {
  const ring = (px, py, intent) => {
    const g = setup(), { state } = g, p = state.player;
    g.place(17, 16.4); g.tick();
    Object.assign(state.brawl, { roar: 400 }); g.boss.x = 17; g.boss.y = 10.6; g.place(px, py);
    state.brawl.rings.push({ x: 17, y: 10.6, r: 1.7, speed: 5.5, max: 9 });
    for (let i = 0; i < 100; i++) g.tick(intent(state, p));
    return p.hp;
  };
  const gap = (s, p) => s.brawl.rings.length ? Math.hypot(p.x - 17, p.y - 10.6) - s.brawl.rings[0].r : 99;
  assert.equal(ring(17, 15.5, () => ({})), 4);
  assert.equal(ring(17, 15.5, (s, p) => gap(s, p) < 1.2 && gap(s, p) > 0 ? { dodge: true, moveY: -1 } : {}), 5);
  assert.equal(ring(9.2, 10.6, () => ({})), 5, "behind the west stack");
});

test("no phase can be skipped, and each one restocks the room", () => {
  const g = setup(), { state, boss } = g;
  g.place(17, 16.4); g.tick();
  state.brawl.roar = 0; state.brawl.stacks[0].up = false;
  boss.hp = Math.max(boss.lessonFloor, boss.hp - 999);
  g.tick();
  assert.equal(state.brawl.phase, 2);
  assert.equal(boss.armor, 0, "untouchable while he roars");
  assert.ok(state.brawl.stacks.every(s => s.up) && !state.brawl.kegs.length && !state.hazards.length);
  boss.hp = boss.lessonFloor; state.brawl.roar = 0; g.tick();
  assert.equal(state.brawl.phase, 3);
  assert.equal(boss.lessonFloor, 0);
});

test("the door shuts for the fight and opens for a win, a retry or a reload", () => {
  const g = setup(), { state, story, boss } = g, door = () => state.gates.find(x => x.id === "cb1_door").open;
  g.tick(); assert.ok(door());
  g.place(17, 16.4); g.tick(); g.tick(); g.tick();
  assert.equal(door(), false);
  state.player.hp = 0; state.player.defeated = true; g.tick();
  g.respawn(); g.tick(); g.tick(); g.tick();
  assert.ok(door() && !state.brawl.awake && state.brawl.phase === 1 && state.enemies[0].hp === KEG.hp);

  const h = setup(); h.place(17, 16.4); h.tick();
  h.boss.hp = KEG.hp * .5; h.state.brawl.roar = 0; h.tick();
  const save = JSON.parse(JSON.stringify(makeSave(h.state, h.story))), story2 = createStory();
  story2.load(save.story);
  const again = createState(ROOM); installMechanisms(again, story2); restoreState(again, sanitizeSave(save, ROOM, 5));
  assert.equal(again.enemies[0].hp, KEG.hp * .5);

  const w = setup(); w.place(17, 16.4); w.tick(); w.tick();
  w.boss.hp = 0; w.tick(); w.tick(); w.tick();
  assert.ok(w.story.get("cb1_done") && w.state.gates.find(x => x.id === "cb1_door").open);
  assert.ok(boss);
});

test("every pose he strikes exists on the keg lobber's own sheets", () => {
  const g = setup(), { state } = g, seen = new Set();
  g.place(17, 16.4);
  for (let i = 0; i < 9000; i++) {
    state.player.hp = 5; state.player.invuln = 5;
    if (i === 2800 || i === 5800) state.enemies[0].hp = state.enemies[0].lessonFloor;
    g.tick();
    const pose = kegmasterPose(snapshot(state).brawl, i % 4, i % 5, i), sheet = actionSheets[pose.sheet] || { cols: 5, rows: 4 };
    assert.ok(pose.col >= 0 && pose.col < sheet.cols && pose.row >= 0 && pose.row < sheet.rows, JSON.stringify(pose));
    seen.add(state.brawl.move);
  }
  for (const move of ["roll", "rush", "lob", "stoke", "roll2", "rush2", "rally", "leap", "round"]) assert.ok(seen.has(move), move);
});

test("skill decides it: standing still and mashing lose, good answers win", () => {
  const wins = options => [1, 2, 3, 4, 5, 6].filter(seed => play({ ...options, seed }).won).length;
  assert.equal(wins({ style: "still" }), 0);
  assert.equal(wins({ style: "mash" }), 0);
  assert.ok(wins({ lag: 13, fumble: .15 }) >= 4, "a quarter-second player with a few slips");
  assert.ok(wins({ lag: 20, fumble: .5 }) <= 1, "missing half the answers");
});
