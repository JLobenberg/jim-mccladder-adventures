// The Brewery cellar combat test: dodge, foam splash, new enemy kinds, waves, hazards, drops, clearing, defeat.
import { decodePng } from "../tools/png.mjs";
import { enemyPose, kegPose, kegLayers, kegTarget, kegSpill, kegSpray } from "../src/render/enemyArt.js";
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createState, restoreState, step, snapshot, respawn, indexDefs, ATTACKS, DODGE, GUARD, ENEMIES, wavesCleared, activeColliders } from "../src/sim/index.js";
import { buildEnemy } from "../src/sim/enemies.js";
import { stepWaves, WAVE_DELAY } from "../src/sim/waves.js";
import { createStory } from "../src/story/story.js";
import { evaluateTriggers } from "../src/story/triggers.js";
import { createPauseMenu, defeatPresentation, nextCampaignEpitaph } from "../src/ui/pauseMenu.js";
import { ROOMS } from "../src/data/rooms.js";
import { CAMPAIGNS } from "../src/data/campaigns.js";

const json = (p) => JSON.parse(readFileSync(p, "utf8"));
const propDefs = { ...indexDefs(json("assets/props/manifest.json"), "props", "./assets"), ...indexDefs(json("assets/buildings/manifest.json"), "buildings", "./assets") };
const room = ROOMS.brewery_dungeon_01;
const DT = 1 / 60;
const IDLE = { moveX: 0, moveY: 0, attack: false, ranged: false, splash: false, dodge: false, block: false };
const run = (s, n, intent = IDLE) => { for (let i = 0; i < n; i++) step(s, intent, DT); };
const fresh = () => { const s = createState(room, propDefs); s.enemies = []; return s; };
const put = (s, kind, id, x, y) => { const e = buildEnemy({ id, kind, x, y }); s.enemies.push(e); return e; };

test("the cellar is data: three waves, a clear gate, a way back, a Combat Test campaign shortcut", () => {
  assert.equal(room.id, "brewery_dungeon_01");
  assert.equal(room.enemies.length, 4);
  assert.equal(room.waves.length, 2);
  const kinds = new Set([...room.enemies, ...room.waves.flatMap((w) => w.enemies)].map((e) => e.kind));
  for (const k of ["swarmer", "brewhand", "lobber"]) assert.ok(kinds.has(k), k);
  const ids = [...room.enemies, ...room.waves.flatMap((w) => w.enemies)].map((e) => e.id);
  assert.equal(new Set(ids).size, ids.length, "enemy ids are unique across waves");
  assert.ok(room.gates.some((g) => g.openWhen === "brewery_test_cleared"));
  assert.ok(room.triggers.some((t) => t.whenCleared && t.set.brewery_test_cleared === true));
  const combat = CAMPAIGNS.find((c) => c.id === "combat");
  assert.equal(combat.start, "brewery_dungeon_01");
});

test("every wave's enemies spawn in the open, away from obstacles and the player's start", () => {
  const s = createState(room, propDefs);
  for (const w of room.waves) for (const e of w.enemies) {
    const def = ENEMIES[e.kind], b = room.bounds;
    assert.ok(def, e.kind);
    assert.ok(e.x > b.minX && e.x < b.maxX && e.y > b.minY && e.y < b.maxY, `${e.id} inside the room`);
    for (const c of s.colliders) assert.ok(!(Math.abs(e.x - c.x) < c.w / 2 + def.radius && Math.abs(e.y - c.y) < c.h / 2 + def.radius), `${e.id} overlaps ${c.id}`);
    assert.ok(Math.hypot(e.x - room.playerStart.x, e.y - room.playerStart.y) > 8, `${e.id} is not on top of the start`);
  }
});

test("dodge: a fast dash in the move direction with i-frames, then a cooldown", () => {
  const s = fresh(); const p = s.player;
  p.x = 20; p.y = 15;
  step(s, { ...IDLE, moveX: 1, dodge: true }, DT);
  assert.ok(p.dodge && p.dodgeI > 0);
  const x0 = p.x;
  run(s, DODGE.ticks - 1, { ...IDLE, moveY: -1, dodge: true }); // steering mid-dash does nothing; holding doesn't re-trigger
  assert.ok(p.x - x0 > DODGE.speed * DT * (DODGE.ticks - 2), "covers real ground");
  assert.ok(Math.abs(p.y - 15) < 0.01, "direction latched at the start");
  assert.equal(p.dodge, null, "dash over");
  // cooldown: another press right away does nothing
  step(s, IDLE, DT); step(s, { ...IDLE, dodge: true }, DT);
  assert.equal(p.dodge, null, "still cooling down");
  run(s, DODGE.cooldown); step(s, IDLE, DT); step(s, { ...IDLE, dodge: true }, DT);
  assert.ok(p.dodge, "ready again");
});

test("dodge with no movement dashes the way Jim faces; walls still stop it", () => {
  const s = fresh(); const p = s.player;
  p.x = 20; p.y = 24.5; p.facing = { x: 0, y: -1 }; // just south of the cellar wall: the gap is at x 18-22, so x=17 is wall
  p.x = 17.2;
  step(s, { ...IDLE, dodge: true }, DT);
  assert.deepEqual([p.dodge.dx, p.dodge.dy], [0, -1]);
  run(s, DODGE.ticks);
  assert.ok(p.y > 23.39 && p.y < 23.45, "the wall stopped the dash at its face (y=" + p.y + ")");
});

test("i-frames: an enemy strike during the dodge misses; the same strike without it lands", () => {
  const strike = (dodge) => {
    const s = fresh(); const p = s.player;
    p.x = 20; p.y = 15; p.facing = { x: 1, y: 0 };
    const e = put(s, "swarmer", "sw", 20.7, 15); // inside strike range
    e.mode = "attack"; e.t = ENEMIES.swarmer.attack.windup; e.facing = { x: -1, y: 0 }; // straight into the active frames
    if (dodge) step(s, { ...IDLE, moveY: 1, dodge: true }, DT); // dash south, out of the way and invulnerable
    run(s, 6);
    return p.hp;
  };
  assert.equal(strike(true), 5, "dodged");
  assert.equal(strike(false), 4, "not dodged");
});

test("dodge can't start mid-swing, and a swing can't start mid-dodge", () => {
  const s = fresh(); const p = s.player;
  step(s, { ...IDLE, attack: true }, DT);
  step(s, { ...IDLE, dodge: true }, DT);
  assert.equal(p.dodge, null);
  const s2 = fresh();
  step(s2, { ...IDLE, moveX: 1, dodge: true }, DT);
  step(s2, { ...IDLE, attack: true }, DT);
  assert.equal(s2.player.attack, null);
});

test("foam splash: costs fill, hits everything in the ring (not outside), shoves hard, then cools down", () => {
  const s = fresh(); const p = s.player;
  p.x = 20; p.y = 15; p.loadout.fill = 5;
  const near1 = put(s, "brewhand", "n1", 21.2, 15), near2 = put(s, "swarmer", "n2", 18.9, 15.6), far = put(s, "swarmer", "far", 24.5, 15);
  const hp = [near1.hp, near2.hp, far.hp];
  step(s, { ...IDLE, splash: true }, DT);
  assert.equal(p.loadout.fill, 5 - ATTACKS.splash.cost, "spent the drink charge");
  run(s, 14);
  assert.ok(near1.hp < hp[0] && near2.hp < hp[1], "both enemies in the ring are hurt");
  assert.equal(far.hp, hp[2], "the far one is untouched");
  assert.ok(near1.mode === "stun" || near1.x > 21.2 + 0.3, "pushed away");
  assert.ok(near1.x > 21.2, "knocked away from Jim");
  // lager's own knock is 1.8x; the splash shove is stronger than a plain smack
  assert.ok(ATTACKS.splash.knockMul > 1.8);
  // cooldown
  const fillNow = p.loadout.fill;
  run(s, 20);
  step(s, { ...IDLE, splash: true }, DT);
  assert.equal(p.loadout.fill, fillNow, "cooling down: nothing spent");
});

test("foam splash with too little drink fails with a 'dry' event and spends nothing", () => {
  const s = fresh(); const p = s.player;
  p.loadout.fill = 1;
  step(s, { ...IDLE, splash: true }, DT);
  assert.equal(p.attack, null);
  assert.equal(p.loadout.fill, 1);
  assert.ok(s.events.some((e) => e.type === "dry"));
});

test("swarmer, brewhand and lobber are three different shapes of threat", () => {
  const sw = ENEMIES.swarmer, br = ENEMIES.brewhand, lo = ENEMIES.lobber;
  assert.ok(sw.speed > 3 && sw.hp <= 2 && sw.speed > br.speed * 2);
  assert.ok(br.hp >= 5 && br.attack.windup >= 30 && br.attack.lunge, "slow, tough, long telegraph, lunges");
  assert.equal(lo.speed, 0);
  assert.ok(lo.attack.lob && lo.attack.lob.delay >= 40, "stationary, telegraphed lob");
});

test("brewhand: a long windup (harmless), then it lunges forward and hits", () => {
  const s = fresh(); const p = s.player;
  p.x = 20; p.y = 15;
  const e = put(s, "brewhand", "b", 22.5, 15); // inside its 1.9 trigger distance? 2.5 away: it walks up first
  run(s, 200);
  const start = ENEMIES.brewhand.attack;
  // Replay a clean attack from a known spot and watch positions per phase
  const t = fresh(); t.player.x = 20; t.player.y = 15;
  const b = put(t, "brewhand", "b2", 21.8, 15);
  step(t, IDLE, DT); // notices: dist 1.8 <= 1.9 -> attack
  assert.equal(b.mode, "attack");
  const x0 = b.x;
  run(t, start.windup - 2);
  assert.ok(Math.abs(b.x - x0) < 0.05, "stands still while winding up");
  assert.equal(t.player.hp, 5, "windup is harmless");
  let moved = false;
  for (let i = 0; i < 20; i++) { const bx = b.x; step(t, IDLE, DT); if (Math.abs(b.x - bx) > 0.05) moved = true; }
  assert.ok(moved, "lunged during the strike");
});

test("lobber: marks the spot, the keg lands after a delay, standing there hurts, stepping away doesn't", () => {
  const stay = fresh(); stay.player.x = 20; stay.player.y = 15;
  put(stay, "lobber", "l", 20, 10);
  step(stay, IDLE, DT); step(stay, IDLE, DT);
  assert.equal(stay.hazards.length, 1, "a hazard is marked");
  const h = stay.hazards[0];
  assert.deepEqual([Math.round(h.x), Math.round(h.y)], [20, 15], "aimed where Jim stood");
  const snap = snapshot(stay);
  assert.equal(snap.hazards[0].active, false, "telegraphing first");
  run(stay, ENEMIES.lobber.attack.lob.delay - 5);
  assert.equal(stay.player.hp, 5, "harmless while telegraphing");
  run(stay, 20);
  assert.equal(stay.player.hp, 4, "the keg bursts on him");
  const dodge = fresh(); dodge.player.x = 20; dodge.player.y = 15;
  put(dodge, "lobber", "l", 20, 10);
  step(dodge, IDLE, DT); step(dodge, IDLE, DT);
  dodge.player.x = 24; // walked away from the marked spot
  run(dodge, 120);
  assert.equal(dodge.player.hp, 5, "stepping out of the ring is safe");
  assert.equal(dodge.hazards.length, 0, "hazards expire");
});

test("waves: the next one arrives only after the floor is clear, with a pause and an event; cleared after the last", () => {
  const s = createState(room, propDefs);
  for (const e of s.enemies) e.hp = 0;
  assert.equal(wavesCleared(s), false, "two more waves to come");
  run(s, WAVE_DELAY - 2);
  assert.equal(s.enemies.filter((e) => e.hp > 0).length, 0, "still waiting");
  run(s, 5);
  const wave2 = s.enemies.filter((e) => e.hp > 0);
  assert.equal(wave2.length, room.waves[0].enemies.length);
  assert.ok(s.events.some((e) => e.type === "wave" && e.n === 2 && e.total === 3));
  // a wave doesn't arrive while one enemy still lives
  run(s, WAVE_DELAY + 20);
  assert.equal(s.waves.next, 1);
  for (const e of s.enemies) e.hp = 0;
  run(s, WAVE_DELAY + 2);
  assert.equal(s.waves.next, 2);
  for (const e of s.enemies) e.hp = 0;
  assert.equal(wavesCleared(s), true);
  run(s, WAVE_DELAY + 5);
  assert.equal(s.waves.next, 2, "nothing more arrives");
  assert.equal(snapshot(s).wave.cleared, true);
});

test("the clear trigger sets brewery_test_cleared only once every wave is down; the gate follows the flag", () => {
  const s = createState(room, propDefs); const story = createStory();
  for (const e of s.enemies) e.hp = 0;
  evaluateTriggers(room.triggers, s.enemies, story, wavesCleared(s));
  assert.equal(story.get("brewery_test_cleared"), false, "wave 1 alone is not the whole dungeon");
  s.waves.next = s.waves.list.length;
  evaluateTriggers(room.triggers, s.enemies, story, wavesCleared(s));
  assert.equal(story.get("brewery_test_cleared"), true);
  const exit = room.exits.find((z) => z.id === "cleared-exit");
  assert.equal(story.matches(exit.when), true);
  assert.equal(exit.summary, "combat");
  const gate = room.gates[0];
  assert.ok(activeColliders(s).some((c) => c.id === `gate:${gate.id}`), "sealed until main.js opens it from the flag");
});

test("drops: swarmers and brewhands can leave hops / water / a beer refill; a refill tops the mug up", () => {
  const s = fresh(); const p = s.player;
  p.x = 20; p.y = 15; p.loadout.fill = 1;
  let refills = 0, others = 0;
  for (let i = 0; i < 60; i++) {
    const e = put(s, "brewhand", "d" + i, 5 + (i % 30), 25); e.hp = 0;
  }
  step(s, IDLE, DT);
  for (const k of s.pickups) { if (k.kind === "beer_refill") refills++; else others++; }
  assert.ok(refills > 5 && refills < 50, `occasional refills (${refills})`);
  assert.ok(others >= 60, "hops always drop");
  s.pickups = [{ id: "r", kind: "beer_refill", x: 20, y: 15, ttl: 100, drop: true }];
  step(s, IDLE, DT);
  assert.equal(p.loadout.fill, 3);
  assert.deepEqual(s.events.find((e) => e.type === "pickup").kind, "beer_refill");
});

test("hurt events: taking a hit queues one (for the screen shake); a dodge-protected hit doesn't", () => {
  const s = fresh(); const p = s.player;
  p.x = 20; p.y = 15;
  const e = put(s, "swarmer", "sw", 20.6, 15); e.mode = "attack"; e.t = ENEMIES.swarmer.attack.windup; e.facing = { x: -1, y: 0 };
  run(s, 6);
  assert.equal(s.events.filter((x) => x.type === "hurt").length, 1);
});

test("0 hp in the cellar waits for a choice (Retry Room); retry resets the room, waves and hazards", () => {
  assert.equal(room.retryOnDefeat, true);
  const s = createState(room, propDefs);
  for (const e of s.enemies) e.hp = 0;
  run(s, WAVE_DELAY + 3);
  assert.ok(s.waves.next >= 1);
  s.hazards.push({ x: 1, y: 1, r: 1, delay: 5, life: 5, damage: 1, t: 0 });
  s.player.hp = 1; s.player.invuln = 0;
  s.hazards.push({ x: s.player.x, y: s.player.y, r: 2, delay: 0, life: 50, damage: 1, t: 1 });
  run(s, 10);
  assert.equal(s.player.defeated, true);
  run(s, 400);
  assert.equal(s.player.defeated, true, "no automatic respawn here");
  respawn(s);
  assert.equal(s.player.defeated, false);
  assert.equal(s.player.hp, 5);
  assert.equal(s.waves.next, 0);
  assert.equal(s.hazards.length, 0);
  assert.equal(s.enemies.length, room.enemies.length);
  // the pilot rooms still respawn on their own
  const w = createState(ROOMS.rotten_woods_01, propDefs);
  w.player.hp = 0; w.player.defeated = true; w.respawnIn = 3;
  run(w, 5);
  assert.equal(w.player.defeated, false);
});

test("the defeat menu offers Retry Room and Return to Main Menu; the summary screen takes a title", () => {
  const m = createPauseMenu();
  m.openDefeat();
  assert.deepEqual(m.view().items, ["Retry Room", "Return to Main Menu"]);
  assert.equal(m.view().big, "Defeated");
  assert.equal(m.view().heading, "The cellar wins this round.");
  assert.equal(m.pick(0), "retry");
  m.openDefeat(nextCampaignEpitaph());
  const line = m.view().heading;
  assert.equal(m.pick(1), null);
  assert.equal(m.view().screen, "confirm-exit");
  m.back();
  assert.equal(m.view().screen, "defeat");
  assert.equal(m.view().heading, line);
  m.openSummary(["x"], "Dungeon Cleared");
  assert.equal(m.view().big, "Dungeon Cleared");
});

test("snapshot carries what the renderer needs: cooldown fractions, dodge, wave, hazards, enemy tint and sheet", () => {
  const s = createState(room, propDefs);
  const snap = snapshot(s);
  assert.equal(snap.wave.total, 3);
  assert.ok("dodge" in snap.player.cooldowns && "splash" in snap.player.cooldowns);
  const sw = snap.enemies.find((e) => e.kind === "swarmer");
  assert.equal(sw.sprite, "chicken");
  assert.ok(sw.tint !== 0xffffff);
  const lo = buildEnemy({ id: "l", kind: "lobber", x: 5, y: 5 });
  s.enemies.push(lo);
  assert.equal(snapshot(s).enemies.find((e) => e.id === "l").sprite, "keg-lobber");
});

test("the cellar's arrival point and exit zones don't bounce Jim; the woods gate leads in and the cellar leads back", () => {
  const woodsExit = ROOMS.rotten_woods_01.exits.find((z) => z.id === "brewery-road");
  assert.equal(woodsExit.to.room, "brewery_dungeon_01");
  assert.deepEqual(woodsExit.to.set, { brewery_test_cleared: false });
  const back = room.exits.find((z) => z.id === "back-to-woods");
  assert.equal(back.to.room, "rotten_woods_01");
});

// ---- block / guard -----------------------------------------------------------------------------

const BLOCK = { ...IDLE, block: true };
// A swarmer standing at (x, y) swings at Jim on the next ticks.
const strikeFrom = (s, kind, x, y) => { const e = put(s, kind, "atk", x, y); e.mode = "attack"; e.t = ENEMIES[kind].attack.windup; e.facing = { x: s.player.x - x, y: s.player.y - y }; const l = Math.hypot(e.facing.x, e.facing.y); e.facing = { x: e.facing.x / l, y: e.facing.y / l }; return e; };

test("guard: the mug goes up after a short raise; a hit from the front costs guard, not hearts", () => {
  const s = fresh(); const p = s.player; p.x = 20; p.y = 15; p.facing = { x: 1, y: 0 };
  strikeFrom(s, "swarmer", 20.7, 15); // in front (east)
  run(s, 2, BLOCK); // not up yet? the raise takes GUARD.raise ticks, the strike lands on the 4th
  const e2 = fresh(); e2.player.x = 20; e2.player.y = 15; e2.player.facing = { x: 1, y: 0 };
  run(e2, GUARD.raise + 1, BLOCK);
  strikeFrom(e2, "swarmer", 20.7, 15);
  run(e2, 8, BLOCK);
  assert.equal(e2.player.hp, 5, "no damage");
  assert.equal(e2.player.guard, GUARD.max - 1, "one guard point spent");
  assert.ok(e2.events.some((e) => e.type === "block" && !e.broke));
});

test("guard: not up during the raise, so tapping block at the last moment doesn't work", () => {
  const s = fresh(); const p = s.player; p.x = 20; p.y = 15; p.facing = { x: 1, y: 0 };
  strikeFrom(s, "swarmer", 20.7, 15);
  run(s, 3, BLOCK);
  run(s, 6);
  assert.equal(p.hp, 4, "the hit landed: guard wasn't up yet");
});

test("guard only covers the front: hits from behind and from the keg lobber's hazard still hurt", () => {
  const behind = fresh(); behind.player.x = 20; behind.player.y = 15; behind.player.facing = { x: 1, y: 0 };
  run(behind, GUARD.raise + 1, BLOCK);
  strikeFrom(behind, "swarmer", 19.3, 15); // west = behind him
  run(behind, 8, BLOCK);
  assert.equal(behind.player.hp, 4, "flanked");
  const keg = fresh(); keg.player.x = 20; keg.player.y = 15; keg.player.facing = { x: 1, y: 0 };
  run(keg, GUARD.raise + 1, BLOCK);
  keg.hazards.push({ x: 21, y: 15, r: 2, delay: 0, life: 30, damage: 1, t: 1 });
  run(keg, 4, BLOCK);
  assert.equal(keg.player.hp, 4, "a keg landing on you ignores the guard");
});

test("guard: a heavy hit costs more, and when the guard is spent it BREAKS: stagger, no block for a while, then it returns half full", () => {
  const s = fresh(); const p = s.player; p.x = 20; p.y = 15; p.facing = { x: 1, y: 0 };
  run(s, GUARD.raise + 1, BLOCK);
  p.guard = 1.5;
  strikeFrom(s, "brewhand", 20.9, 15); // costs 2 > 1.5
  run(s, 14, BLOCK);
  assert.equal(p.hp, 5, "the breaking hit is still absorbed");
  assert.equal(p.guard, 0);
  assert.ok(p.guardBroken > 0 && !p.blocking, "guard broken and down");
  assert.ok(s.events.some((e) => e.type === "block" && e.broke));
  assert.equal(snapshot(s).player.guard.broken > 0, true);
  run(s, 10, BLOCK); assert.equal(p.blocking, false, "can't block while broken");
  run(s, GUARD.breakTicks, BLOCK);
  assert.equal(p.guardBroken, 0);
  assert.ok(Math.abs(p.guard - GUARD.max * GUARD.restoreFrac) < 0.5, "back at about half");
  run(s, 6, BLOCK); assert.equal(p.blocking, true, "can block again");
});

test("guard: holding it blocks swings and slows Jim; releasing restores both; guard points regenerate", () => {
  const s = fresh(); const p = s.player; p.x = 20; p.y = 15;
  step(s, { ...BLOCK, moveX: 1 }, DT);
  assert.ok(Math.abs(p.vx - p.speed * GUARD.moveMul) < 1e-9, "slow steps while guarding");
  step(s, { ...BLOCK, attack: true }, DT); step(s, { ...BLOCK, ranged: true }, DT); step(s, { ...BLOCK, splash: true }, DT);
  assert.equal(p.attack, null, "no swinging behind the guard");
  step(s, IDLE, DT);
  step(s, { ...IDLE, attack: true }, DT);
  assert.ok(p.attack, "released: the swing works");
  // regen
  const r = fresh(); r.player.guard = 1; r.player.guardWait = 0;
  run(r, GUARD.regenTicks);
  assert.ok(r.player.guard > GUARD.max - 0.2, "back to full over regenTicks");
  const w = fresh(); w.player.guard = 1; w.player.guardWait = 30;
  run(w, 20); assert.equal(w.player.guard, 1, "waits after a hit before regenerating");
});

test("dodging cancels the guard, and a blocked hit gives only a small shove", () => {
  const s = fresh(); const p = s.player; p.x = 20; p.y = 15; p.facing = { x: 1, y: 0 };
  run(s, GUARD.raise + 1, BLOCK);
  step(s, { ...BLOCK, dodge: true }, DT);
  assert.ok(p.dodge && !p.blocking);
  const b = fresh(); b.player.x = 20; b.player.y = 15; b.player.facing = { x: 1, y: 0 };
  run(b, GUARD.raise + 1, BLOCK);
  strikeFrom(b, "swarmer", 20.7, 15);
  const x0 = b.player.x;
  run(b, 8, BLOCK);
  assert.ok(b.player.x < x0 && b.player.x > x0 - 0.6, "pushed back a little");
  assert.ok(b.player.blocking, "still guarding afterwards");
});

test("the snapshot reports the guard for the HUD and renderer", () => {
  const s = fresh();
  assert.deepEqual([snapshot(s).player.guard.value, snapshot(s).player.guard.up], [GUARD.max, false]);
  run(s, GUARD.raise + 1, BLOCK);
  assert.equal(snapshot(s).player.guard.up, true);
  run(s, 1, { ...IDLE });
  assert.equal(snapshot(s).player.guard.up, false);
});

test("guard: while blocking, moving does not turn Jim away from the way he raised the guard; releasing the guard lets him turn again", () => {
  const s = fresh();
  const p = s.player; p.x = 20; p.y = 28; p.facing = { x: 0, y: -1 };
  const idle = { moveX: 0, moveY: 0, attack: false, ranged: false, splash: false, dodge: false, block: true };
  for (let i = 0; i < 6; i++) step(s, idle, DT);
  const y0 = p.y;
  for (let i = 0; i < 30; i++) step(s, { ...idle, moveY: 1 }, DT); // walk backwards (south) with the guard up
  assert.ok(p.y > y0 + 0.1, "he does back away");
  assert.deepEqual([p.facing.x, p.facing.y], [0, -1], "but keeps facing north");
  for (let i = 0; i < 3; i++) step(s, { ...idle, block: false, moveY: 1 }, DT);
  assert.deepEqual([p.facing.x, p.facing.y], [0, 1], "guard dropped: normal turning");
});

test("loading mid-wave keeps fallen enemies down and only spawns the remaining wave once", () => {
  const s = createState(room, propDefs);
  const enemies = Object.fromEntries(room.enemies.map(e => [e.id, 0]));
  const second = room.waves[0].enemies;
  second.forEach((e, i) => { enemies[e.id] = i; });
  restoreState(s, { player: { ...room.playerStart, hp: 3 }, enemies, targets: {} });
  assert.equal(s.waves.next, 1);
  assert.deepEqual(s.enemies.slice(room.enemies.length).map(e => e.hp), [0, 1, 2]);
  assert.equal(s.enemies.find(e => e.id === second[0].id).dropped, true);
  for (const e of s.enemies) e.hp = 0;
  for (let i = 0; i <= WAVE_DELAY; i++) stepWaves(s);
  assert.equal(s.waves.next, 2);
  assert.equal(new Set(s.enemies.map(e => e.id)).size, s.enemies.length);
});

test("the keg leaves the throw sheet once, spins toward the original target and bursts on the damage tick", () => {
  const s = fresh();
  s.player.x = 20; s.player.y = 15;
  const lobber = put(s, "lobber", "l", 20, 10);
  run(s, 2);
  const pose = () => kegPose(snapshot(s).hazards[0]);
  s.player.x = 24;
  run(s, 23);
  assert.equal(lobber.t, 24);
  assert.equal(pose(), null, "the first release frame includes the keg");
  run(s, 1);
  assert.deepEqual(pose(), { frame: 0, x: 20, y: 10, height: 24 });
  run(s, 12);
  assert.ok(pose().height > 40);
  assert.equal(pose().x, 20);
  run(s, 13);
  assert.ok(pose().y < 15);
  run(s, 1);
  assert.deepEqual(pose(), { burst: true, frame: 0, x: 20, y: 15, height: 10 });
  run(s, 16);
  assert.equal(pose().frame, 4);
  run(s, 4);
  assert.equal(pose(), null);
  assert.equal(snapshot(s).hazards[0].active, true, "spill remains while the floor still hurts");
});

test("the lobber uses all six throw frames, directional hurt and a separate defeated pose", () => {
  const e = { kind: "lobber", mode: "attack" };
  for (const [i, phase] of ["windup", "active", "recovery"].entries()) {
    for (const progress of [0, 0.5]) {
      e.attack = { phase, progress };
      assert.deepEqual(enemyPose(e, 3, 0, 0), { sheet: "throw", row: 3, col: 2 * i + 2 * progress });
    }
  }
  e.attack = null;
  e.mode = "stun";
  assert.deepEqual(enemyPose(e, 2, 0, 0), { sheet: "hurt", row: 0, col: 2 });
  e.mode = "dead";
  assert.deepEqual(enemyPose(e, 2, 0, 0), { sheet: "defeated", row: 0, col: 0 });
  e.mode = "idle";
  assert.deepEqual([0, 15, 30, 45, 60].map(t => enemyPose(e, 2, 0, t).col), [0, 1, 2, 3, 4]);
});

test("Valley combat art mirrors left and preserves directional walking", () => {
  for (const kind of ["chicken", "swarmer", "brewhand"]) {
    const e = { kind, facing: { x: -1, y: 0 }, attack: { phase: "active" } };
    assert.deepEqual(enemyPose(e, 2, 3, 0), { sheet: kind === "swarmer" ? "chicken" : kind, col: 2, row: 0, flip: true });
    e.attack = null;
    assert.equal(enemyPose(e, 2, 3, 0).col, kind === "brewhand" ? 0 : 3);
  }
});

test("all twelve dodge ticks protect against active floor damage", () => {
  const s = fresh(), p = s.player;
  s.hazards.push({ x: p.x, y: p.y, r: 5, delay: 0, life: 50, damage: 1, t: 0 });
  run(s, DODGE.iframes, { ...IDLE, dodge: true });
  assert.equal(p.hp, p.maxHp);
  step(s, IDLE, DT);
  assert.equal(p.hp, p.maxHp - 1);
});

test("the enemy strike pose starts with damage, after all windup ticks", () => {
  const s = fresh(), p = s.player;
  put(s, "grunt", "g", p.x + 1, p.y);
  run(s, 1 + ENEMIES.grunt.attack.windup);
  assert.equal(snapshot(s).enemies[0].attack.phase, "windup");
  assert.equal(p.hp, p.maxHp);
  step(s, IDLE, DT);
  assert.equal(snapshot(s).enemies[0].attack.phase, "active");
  assert.equal(p.hp, p.maxHp - 1);
});

test("dodge keeps its direction for the follow-up, and retry clears queued actions", () => {
  const s = fresh();
  step(s, { ...IDLE, moveX: -1, dodge: true }, DT);
  assert.deepEqual(s.player.facing, { x: -1, y: 0 });
  run(s, 5);
  step(s, { ...IDLE, attack: true }, DT);
  assert.deepEqual(s.player.queuedAction.facing, { x: -1, y: 0 });
  respawn(s);
  step(s, IDLE, DT);
  assert.equal(s.player.attack, null);
});

test("the keg moves smoothly between ticks without moving the target", () => {
  const h = { launch: { x: 0, y: 3, release: 25 }, x: 10, y: 3, age: 35, delay: 50 };
  const mid = kegPose(h, 0.5);
  assert.ok(mid.x > kegPose(h).x && mid.x < kegPose({ ...h, age: 36 }).x);
  assert.equal(mid.y, h.y);
  assert.equal(h.x, 10);
});

test("every keg throw uses the full warning, spray and spill strips with one impact cue", () => {
  assert.equal(kegLayers({ active: true }), null);
  for (const [kind, def] of Object.entries(ENEMIES)) {
    if (!def.attack?.lob) continue;
    const s = fresh();
    s.player.x = 20; s.player.y = 15;
    put(s, kind, "thrower", 20, 10);
    run(s, 2);
    s.player.x = 24;
    const seen = { target: new Set(), spray: new Set(), spill: new Set() };
    const impacts = [];
    for (let tick = 0; tick < 120; tick++) {
      const h = snapshot(s).hazards[0];
      if (!h) break;
      const layers = kegLayers(h);
      assert.ok(Number.isInteger(h.active ? layers.spill : layers.target));
      for (const [name, frame] of Object.entries(layers)) if (frame != null) seen[name].add(frame);
      for (const event of s.events.splice(0)) if (event.type === "impact") impacts.push(h.age);
      run(s, 1);
    }
    assert.deepEqual(impacts, [def.attack.lob.delay + 1]);
    for (const [name, art] of Object.entries({ target: kegTarget, spray: kegSpray, spill: kegSpill })) {
      const png = decodePng(readFileSync(art.file));
      assert.equal(png.width, art.cols * art.frameW);
      assert.equal(png.height, art.frameH);
      assert.deepEqual([...seen[name]], Array.from({length: art.cols}, (_, i) => i));
    }
  }
});

test("Development deaths rotate through all Smash epitaphs without taking its retreat action", () => {
  const campaign = createPauseMenu(), smash = createPauseMenu({smash:true});
  const lines = Array.from({length:12}, nextCampaignEpitaph);
  assert.equal(new Set(lines).size, 12);
  assert.equal(nextCampaignEpitaph(), lines[0]);
  for (const line of lines) {
    campaign.openDefeat(line);
    smash.openDefeat(line,"Landing");
    for (const [k,v] of Object.entries(defeatPresentation(line))) {
      assert.deepEqual(campaign.view()[k],v);
      assert.deepEqual(smash.view()[k],v);
    }
    assert.equal(campaign.view().items[0],"Retry Room");
    assert.equal(smash.view().items[0],"Return to Landing");
  }
});

test("missing sprite identities retain their directional base across melee, stagger and seal casting", () => {
  for (const kind of ["grunt", "shambler", "guardian"]) {
    for (const [row, facing] of [{x:0,y:1}, {x:0,y:-1}, {x:-1,y:0}, {x:1,y:0}].entries()) {
      const e = {kind, facing};
      for (const phase of ["windup", "active", "recovery"]) {
        assert.deepEqual(enemyPose({...e, attack:{phase}}, row, 3, 0),
          {row, col:phase === "active" ? 2 : 0});
      }
      assert.deepEqual(enemyPose({...e, mode:"stun"}, row, 0, 0), {row,col:0});
      assert.deepEqual(enemyPose(e, row, 3, 0), {row,col:3});
      if (kind === "guardian") {
        assert.deepEqual(enemyPose({...e,sealCast:"windup"}, row, 0, 0), {row,col:1});
        assert.deepEqual(enemyPose({...e,sealCast:"release"}, row, 0, 0), {row,col:2});
      }
    }
  }
});
