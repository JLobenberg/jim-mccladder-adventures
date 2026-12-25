import test from "node:test";
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { longWayDown } from "../src/data/world/longWayDown.js";
import { DUNGEON_TEMPLATES } from "../src/data/world/dungeonTemplates.js";
import { createState, restoreState, step, createLoadout, activeColliders, findInteractable, respawn } from "../src/sim/index.js";
import { resolveCircleAabb } from "../src/sim/collision.js";
import { roomForCombatProfile } from "../src/sim/combatProfile.js";
import { inZone } from "../src/sim/interact.js";
import { installMechanisms, tickMechanisms, useDevice } from "../src/sim/mechanisms.js";
import { snapshot } from "../src/sim/snapshot.js";
import { walkAnswer, SPOONS } from "../src/sim/inn.js";
import { createStory } from "../src/story/story.js";
import { gateArt } from "../src/render/gateArt.js";
import { closedRows } from "../src/render/inn.js";
import { explore } from "./innSolver.js";

const rooms = Object.fromEntries(longWayDown.rooms.map(r => [r.id, r]));

// One visit to one floor, driven the way main.js drives it.
export function visit(id, flags = {}, at) {
  const room = rooms[id], state = createState(roomForCombatProfile(room)), story = createStory({ ...longWayDown.initial, ...flags });
  state.player.loadout = createLoadout(3);
  installMechanisms(state, story);
  if (at) Object.assign(state.player, { x: at[0], y: at[1], prevX: at[0], prevY: at[1] });
  const heard = [];
  const tick = (intent = {}) => {
    tickMechanisms(state, story);
    step(state, { moveX: 0, moveY: 0, ...intent }, 1 / 60);
    for (const g of state.gates) if (g.openWhen) g.open = !!story.get(g.openWhen);
    for (const e of state.events) if (e.message) heard.push(e.message);
    state.events.length = 0;
  };
  tick(); tick();
  const exit = () => room.exits.find(z => z.to && inZone(state.player, z) && story.matches(z.when));
  return { state, story, tick, heard, exit, room };
}
// Held arrow keys only, around whatever is standing there right now.
export function walk(game, x, y, { fight = false } = {}) {
  const { state, tick } = game, p = state.player, G = 4, key = (i, j) => i + "," + j;
  const solid = activeColliders(state), free = (i, j) => !solid.some(b => resolveCircleAabb({ x: i / G, y: j / G }, .41, b));
  const from = [Math.round(p.x * G), Math.round(p.y * G)], to = [Math.round(x * G), Math.round(y * G)];
  const prev = new Map([[key(...from), null]]), queue = [from];
  for (let n = 0; n < queue.length && !prev.has(key(...to)); n++) for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
    const at = [queue[n][0] + dx, queue[n][1] + dy];
    if (prev.has(key(...at)) || !free(...at)) continue;
    prev.set(key(...at), queue[n]); queue.push(at);
  }
  assert.ok(prev.has(key(...to)), `${game.room.id}: no way from ${[p.x.toFixed(1), p.y.toFixed(1)]} to ${[x, y]}`);
  const path = [];
  for (let at = to; at; at = prev.get(key(...at))) path.unshift(at);
  for (const [i, j] of path) for (let n = 0; n < 90; n++) {
    const dx = i / G - p.x, dy = j / G - p.y;
    if (Math.hypot(dx, dy) < .09) break;
    tick({ moveX: Math.abs(dx) > .05 ? Math.sign(dx) : 0, moveY: Math.abs(dy) > .05 ? Math.sign(dy) : 0 });
    if (!fight) p.hp = p.maxHp;
  }
  assert.ok(Math.hypot(p.x - x, p.y - y) < .3, `stopped at ${[p.x, p.y]} short of ${[x, y]}`);
}
function face(game, dx, dy) { Object.assign(game.state.player, { facing: { x: dx, y: dy }, aim: { x: dx, y: dy }, knockTicks: 0, attack: null, queuedAction: null, cooldowns: {}, invuln: 90 }); }
// Walk up from below, press the button.
function press(game, id, dx = 0, dy = -1, gap = 1.15) {
  const o = game.state.interactables.find(i => i.id === id);
  assert.ok(o, id + " is there");
  walk(game, o.x - dx * gap, o.y - .5 - dy * gap);
  face(game, dx, dy);
  const hit = findInteractable(game.state);
  assert.equal(hit?.target.id, id);
  const said = useDevice(game.state, game.story, hit.target);
  game.tick();
  return said;
}
// Clear a barred room without testing sword arms: that is what the combat bot is for.
function clear(game, flag) {
  const { state, story, tick } = game;
  for (let n = 0; n < 60 && !state.inn.fight; n++) tick();
  assert.ok(state.inn.fight, flag + " starts");
  for (let n = 0; n < 60; n++) tick();
  const shut = state.gates.filter(g => !g.open).length;
  for (let n = 0; n < 2000 && !story.get(flag); n++) { state.player.hp = state.player.maxHp; for (const e of state.enemies) if (state.inn.fight?.crew.includes(e.id)) { e.hp = 0; e.mode = "dead"; } tick(); }
  assert.ok(story.get(flag), flag + " ends");
  for (let n = 0; n < 5; n++) tick();
  assert.ok(state.gates.filter(g => !g.open).length < shut, flag + " unbars its doors");
}
const kinder = game => { for (const e of game.state.enemies) if (!e.requires || !/regular|hen/.test(e.id)) { e.hp = 0; e.mode = "dead"; e.dropped = true; } };

test("Claude Dungeon 2 is in Development with its own temporary session", async () => {
  const { campaignById } = await import("../src/data/campaigns.js");
  const c = campaignById("claude-dungeon-2");
  assert.equal(c.label, "Claude Dungeon 2");
  assert.ok(c.development && c.sessionOnly && c.template && DUNGEON_TEMPLATES.includes(longWayDown));
});

test("everything placed on a floor is on that floor, has one name, and leads somewhere", () => {
  const spoons = new Set();
  for (const r of longWayDown.rooms) {
    const tile = (x, y) => r.plan.rows[Math.floor(y)]?.[Math.floor(x)];
    for (const list of [r.enemies.concat((r.inn?.fights || []).flatMap(f => f.waves.flat())), r.interactables, r.gates, r.exits]) assert.equal(new Set(list.map(o => o.id)).size, list.length, r.id + " ids are unique");
    for (const e of [...r.enemies, ...(r.inn?.fights || []).flatMap(f => f.waves.flat())]) assert.equal(tile(e.x, e.y), ".", r.id + " " + e.id);
    for (const i of r.interactables) if (i.dialogue) assert.ok(r.conversations[i.dialogue], i.dialogue);
    for (const to of [...r.exits.map(e => e.to), ...r.interactables.map(i => i.device?.to), r.inn?.walk?.lobby, r.inn?.walk?.room].filter(Boolean)) {
      const there = createState(rooms[to.room]);
      assert.ok(!there.colliders.some(b => resolveCircleAabb({ x: to.x, y: to.y }, .39, b)), `${r.id} -> ${to.room} ${[to.x, to.y]}`);
    }
    for (const [i, c] of (r.inn?.checkpoints || []).entries()) assert.ok(!createState(r).colliders.some(b => resolveCircleAabb({ x: c.at[0], y: c.at[1] }, .39, b)), `${r.id} checkpoint ${i}`);
    for (const d of r.inn?.doors || []) { const g = r.gates.find(o => o.id === d.id); assert.ok(gateArt(r, g) || r.plan.doors[g.id], r.id + " " + d.id + " has door art"); }
    for (const i of r.interactables) if (i.device?.spoon) spoons.add(i.device.spoon);
  }
  assert.equal(spoons.size, SPOONS);
  for (const f of ["inn-bell.wav", "inn-knock.wav"]) assert.ok(existsSync(new URL("../assets/audio/sfx/" + f, import.meta.url)));
});

test("a false wall is drawn shut until somebody leans on it", () => {
  for (const r of longWayDown.rooms) for (const v of r.inn?.veils || []) {
    const shut = closedRows(r.plan, r.inn), [l, t] = v.cells[0];
    assert.equal(shut[t][l], "#"); assert.equal(r.plan.rows[t][l], ".");
    assert.equal(closedRows(r.plan, r.inn, { [v.flag]: true })[t][l], ".");
    assert.equal(r.plan.rows[Math.floor(v.from[1])][Math.floor(v.from[0])], ".", v.flag + " footprints start on open floor");
  }
});

test("the great door can be reached whatever order the two upper floors are played in", () => {
  const upper = explore(longWayDown, { floors: ["inn_1", "inn_2", "inn_walk"], goal: "inn_3" });
  assert.ok(upper.goal.length > 0 && upper.nodes.size > 1000);
  assert.deepEqual(upper.stranded.map(s => upper.trail(s).join(" > ")).slice(0, 3), []);
  for (const id of ["inn_1", "inn_2"]) for (const c of rooms[id].plan.chambers) assert.ok(upper.rooms[id].has(c.id), c.label + " can be visited");
  for (const id of ["inn_1", "inn_2"]) for (const i of rooms[id].interactables) if (i.id !== "scullery_bell") assert.ok(upper.used.has(id + ":" + i.id), i.id + " can be reached");
  assert.ok(upper.used.has("inn_1:bell73.5"), "the bell over the drain can be blasted");
});

test("the bottom can be reached whatever order the Dig is played in", () => {
  const lower = explore(longWayDown, { floors: ["inn_3", "inn_boss"], goal: "inn_1", from: "inn_3" });
  assert.ok(lower.goal.length > 0);
  assert.equal(lower.stranded.length, 0);
  for (const id of ["inn_3", "inn_boss"]) for (const c of rooms[id].plan.chambers) assert.ok(lower.rooms[id].has(c.id), c.label);
});

test("bells swap the doors, wake the guests, and never shut a door on Jim", () => {
  const g = visit("inn_1", { tap_done: true, inn_rung: true }, [54, 5 + 44]), door = id => g.state.gates.find(o => o.id === id).open;
  assert.ok(door("tap_w") && !door("tap_n"));
  assert.match((press(g, "tap_bell"), g.heard.join()), /Night/);
  for (let n = 0; n < 50; n++) g.tick();
  assert.ok(!door("tap_w") && door("tap_n"));
  assert.equal(g.state.enemies.find(e => e.id.includes("scullery")).disabled, false);
  walk(g, 48, 44.5);
  g.story.apply({ inn_night: false });
  for (let n = 0; n < 20; n++) g.tick();
  assert.ok(door("tap_n"), "held open while he stands in it");
  g.tick({ moveY: 1 }); walk(g, 48, 47);
  for (let n = 0; n < 5; n++) g.tick();
  assert.ok(!door("tap_n"));
});

test("a thrown drink rings the bell across the drain", () => {
  const g = visit("inn_1", { tap_done: true, inn_night: true }, [69, 25.6]);
  kinder(g); face(g, 1, 0);
  g.tick({ ranged: true });
  for (let n = 0; n < 60; n++) g.tick();
  assert.equal(g.story.get("inn_night"), false);
});

test("losing a barred room opens it again and leaves the beaten where they fell", () => {
  const g = visit("inn_1", { tap_done: true }, [22, 30]), { state, story } = g;
  for (let n = 0; n < 60; n++) g.tick();
  assert.ok(state.inn.fight && story.get("inn_busy") && !state.gates.find(o => o.id === "gal_e").open);
  state.player.hp = 0; state.player.defeated = true; // main.js pauses here, then:
  respawn(state);
  for (let n = 0; n < 5; n++) g.tick();
  assert.ok(!story.get("inn_busy") && !state.inn.fight && !story.get("gallery_done"));
  assert.ok(state.gates.find(o => o.id === "gal_e").open);
  const wave2 = visit("inn_1", { tap_done: true, gallery_done_wave: 2 }, [22, 30]);
  for (let n = 0; n < 40; n++) wave2.tick();
  assert.ok(wave2.state.enemies.some(e => e.id.includes("_w1_")) && !wave2.state.enemies.some(e => e.id.includes("_w0_")), "a second try starts at the wave that beat him");
  // The taproom asks for the bell again.
  const t = visit("inn_1", {}, [48, 53]);
  press(t, "tap_bell");
  for (let n = 0; n < 40; n++) t.tick();
  assert.ok(t.state.inn.fight);
  respawn(t.state);
  for (let n = 0; n < 5; n++) t.tick();
  assert.ok(!t.story.get("inn_rung") && t.state.enemies.filter(e => e.id.includes("regular")).every(e => e.disabled));
  // Reloading the page mid-fight does the same.
  const again = visit("inn_1", { tap_done: true, gallery_done_on: true, inn_busy: true });
  assert.ok(!again.story.get("inn_busy") && again.state.gates.find(o => o.id === "tap_s").open);
});

test("the corridor to Room 7: follow the dark lamp four times, south always leads out", () => {
  const go = { west: [-1, 0], east: [1, 0], north: [0, -1], south: [0, 1] };
  const stroll = (g, side) => {
    const before = [g.state.inn.walk, g.state.inn.wrong].join();
    walk(g, { west: 32, east: 46 }[side] ?? 39, { west: 27, east: 27 }[side] ?? (side === "north" ? 24 : 31), {});
    if (side === "north" || side === "south") walk(g, 39 + 0, side === "north" ? 23 : 32);
    for (let n = 0; n < 200 && !g.state.inn.leave && [g.state.inn.walk, g.state.inn.wrong].join() === before; n++) g.tick({ moveX: go[side][0], moveY: go[side][1] });
  };
  const g = visit("inn_walk", {}, [39, 31]);
  stroll(g, "east");
  assert.equal(g.state.inn.wrong, 1);
  for (let i = 0; i < 4; i++) {
    const p = g.state.player;
    stroll(g, walkAnswer(i));
    if (i < 3) assert.ok(p.x > 25.9 && p.x < 52.1 && p.y > 17.9 && p.y < 36.1);
    assert.equal(g.state.inn.walk, i + 1);
    assert.ok(!activeColliders(g.state).some(b => resolveCircleAabb({ x: p.x, y: p.y }, .39, b)), "lands on open floor");
  }
  assert.equal(snapshot(g.state).inn.leave.room, "inn_2");
  assert.equal(snapshot(g.state).inn.leave.x, 55);
  const back = visit("inn_walk", {}, [39, 31]);
  stroll(back, "south");
  assert.equal(back.state.inn.leave.x, 79.4);
  const lost = visit("inn_walk", {}, [39, 31]);
  for (let i = 0; i < 3; i++) stroll(lost, "east");
  assert.match(lost.heard.at(-1), /gone out/, "a plain hint after three wrong turns");
});

test("played from the doorstep to the bottom with nothing but walking and pressing", () => {
  let flags = {};
  const carry = g => { flags = Object.fromEntries(Object.entries(g.story.toJSON().flags)); return g.exit()?.to; };
  // Taproom, then the Snug, then the bridge.
  let g = visit("inn_1", flags, [48, 69]);
  press(g, "tap_bell");
  clear(g, "tap_done"); kinder(g);
  walk(g, 48, 40.4); press(g, "crank_s");
  // North-south to east-west, so the south landing has to turn it back to cross.
  for (let n = 0; n < 70; n++) g.tick();
  press(g, "crank_s"); for (let n = 0; n < 70; n++) g.tick();
  walk(g, 48, 32); press(g, "crank_mid"); for (let n = 0; n < 70; n++) g.tick();
  // East: scullery at night, blast the bell for morning, larder bell for night, pantries, hens.
  walk(g, 69, 25.6); face(g, 1, 0); g.tick({ ranged: true }); for (let n = 0; n < 60; n++) g.tick();
  walk(g, 69, 18); press(g, "larder_bell"); for (let n = 0; n < 50; n++) g.tick();
  walk(g, 78, 17); walk(g, 87, 21); walk(g, 87, 29);
  clear(g, "coop_done");
  assert.match(press(g, "key_day"), /Day Half/);
  // Back along the short way, then over the bridge to the west.
  walk(g, 69, 32); walk(g, 40, 30); walk(g, 28, 30);
  clear(g, "gallery_done");
  walk(g, 5.5, 31); walk(g, 5.5, 29);
  let to = carry(g);
  assert.equal(to.room, "inn_2");

  g = visit("inn_2", flags, [to.x, to.y]); kinder(g);
  walk(g, 18, 42); walk(g, 26, 40);
  clear(g, "ball_done");
  walk(g, 18, 54); walk(g, 26.5, 61); walk(g, 67.5, 61.5);
  walk(g, 76, 25); walk(g, 68, 25);
  for (const n of ["5", "1", "8", "3"]) press(g, "rope_" + n);
  assert.ok(g.story.get("ropes_done"));
  walk(g, 76, 34); walk(g, 83.6, 34);
  assert.equal(carry(g).room, "inn_walk");
  g = visit("inn_2", flags, [55, 64.5]); kinder(g);
  assert.match(press(g, "key_night"), /Night Half/);
  g.tick(); assert.ok(g.story.get("key_both"));
  walk(g, 52.5, 57); walk(g, 48, 53);
  walk(g, 18.4, 54); walk(g, 5.5, 32); walk(g, 5.5, 29);
  to = carry(g);
  assert.equal(to.room, "inn_1");

  g = visit("inn_1", flags, [to.x, to.y]); kinder(g);
  walk(g, 40, 30); walk(g, 47, 31); press(g, "crank_mid"); for (let n = 0; n < 70; n++) g.tick();
  walk(g, 48, 12); walk(g, 48, 7.5);
  to = carry(g);
  assert.equal(to.room, "inn_3");

  g = visit("inn_3", flags, [to.x, to.y]); kinder(g);
  const smack = (x, y, dx, dy) => { walk(g, x, y); face(g, dx, dy); g.tick({ attack: true }); for (let n = 0; n < 200; n++) g.tick(); };
  smack(30.5, 12.45, 0, -1);
  smack(31.6, 8.5, -1, 0);
  assert.ok(g.story.get("powder_wall"), "two shoves open the way to the north lamp");
  press(g, "lamp_n"); press(g, "lamp_w"); press(g, "lamp_e");
  walk(g, 48, 36); walk(g, 48, 44);
  clear(g, "shift_done");
  walk(g, 48, 66); walk(g, 48, 72.6);
  to = carry(g);
  assert.equal(to.room, "inn_boss");

  g = visit("inn_boss", flags, [to.x, to.y]);
  walk(g, 17, 24);
  g.state.enemies[0].hp = 0; g.story.apply({ cb1_done: true, cb1_free: true });
  for (let n = 0; n < 10; n++) g.tick();
  walk(g, 17, 9); walk(g, 17, 2.6);
  assert.deepEqual([carry(g).room, carry(g).set.inn_end], ["inn_1", true]);
});
