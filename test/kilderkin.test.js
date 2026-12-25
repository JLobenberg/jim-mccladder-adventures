import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { buildTown, dressTown, arrivalShot, goal, SQUARE, ROADS } from "../src/data/world/kilderkin.js";
import { villageAction, tickVillage, TAPER_TICKS, JOBS } from "../src/sim/village.js";
import { createState, findInteractable, addItem, countOf, step, createLoadout, activeColliders } from "../src/sim/index.js";
import { installMechanisms, tickMechanisms, useDevice } from "../src/sim/mechanisms.js";
import { resolveCircleAabb } from "../src/sim/collision.js";
import { indexDefs } from "../src/sim/props.js";
import { counters } from "../src/sim/market.js";
import { createStory } from "../src/story/story.js";
import { campaignById } from "../src/data/campaigns.js";

const defs = indexDefs(JSON.parse(readFileSync("assets/props/manifest.json")), "props");
const start = { ...campaignById("claude-town-1").initial };
const raise = flags => { const characters = {}, world = dressTown(buildTown(characters), { ...start, ...flags }); return { characters, world }; };
const done = Object.fromEntries(JOBS.map(j => [j, true]));
const SEASONS = { first: {}, evening: { k_eve: true, k_met: true }, half: { k_bridge: true, k_mill: true, k_umbrella: true, k_arch: true, k_met: true }, traded: { k_umbrella: true, k_tongue: true, k_mill: true }, mended: { ...done, k_met: true, k_umbrella: true, k_tongue: true }, fair: { ...done, k_fair: true, k_eve: true, k_umbrella: true, k_tongue: true, k_arch: true } };

const ready = (world, id, flags) => {
  const state = createState(world[id], defs), story = createStory({ ...start, ...flags });
  state.player.loadout = createLoadout(2);
  installMechanisms(state, story);
  return { state, story };
};
// Everywhere Jim can stand from a point, and everything he can reach from there.
function roam(state, x, y) {
  const solid = activeColliders(state), G = 2, p = state.player, seen = new Set(), queue = [[Math.round(x * G), Math.round(y * G)]], met = new Set();
  const free = (i, j) => i >= 1 && j >= 1 && i / G <= state.room.bounds.maxX - .4 && j / G <= state.room.bounds.maxY - .4 && !solid.some(b => resolveCircleAabb({ x: i / G, y: j / G }, .39, b));
  for (const [i, j] of queue) {
    const k = i + "," + j;
    if (seen.has(k) || !free(i, j)) continue;
    seen.add(k); Object.assign(p, { x: i / G, y: j / G });
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { p.facing = { x: dx, y: dy }; const hit = findInteractable(state); if (hit) met.add(hit.target.id); queue.push([i + dx, j + dy]); }
  }
  return { met, at: (a, b) => seen.has(Math.round(a * G) + "," + Math.round(b * G)), size: seen.size };
}

test("Claude Town 1 sits in its own Town Design tab with its own save", async () => {
  const { createTitleMenu } = await import("../src/ui/titleMenu.js");
  const { CAMPAIGNS } = await import("../src/data/campaigns.js");
  const menu = createTitleMenu({ campaigns: CAMPAIGNS.map(c => ({ ...c, hasSave: false })) });
  const open = label => menu.pick(menu.view().items.indexOf(label));
  open("Development"); open("Town Design");
  assert.deepEqual(menu.view().items, ["Claude Town 1", "Back"]);
  assert.equal(open("Claude Town 1"), "new:claude-town-1");
});

for (const [name, flags] of Object.entries(SEASONS)) test("everyone, every door and every counter can be reached: " + name, () => {
  const { characters, world } = raise(flags);
  for (const url of Object.values(characters)) assert.ok(existsSync(url), url);
  for (const room of Object.values(world)) {
    const ids = [...room.interactables, ...room.npcs].filter(o => !o.hideWhen || !flags[o.hideWhen]).map(o => o.id);
    assert.equal(new Set(ids).size, ids.length, room.id + " ids are unique: " + ids.filter((x, i) => ids.indexOf(x) !== i));
    for (const o of [...(room.standing || []), ...(room.cottage?.standing || [])]) for (const url of [o.url, o.alternate].filter(Boolean)) assert.ok(existsSync(url), url);
    for (const o of [...room.interactables, ...room.npcs]) {
      if (o.dialogue && !o.door) assert.ok(room.conversations[o.dialogue], o.id);
      if (o.device?.market) assert.ok(counters[o.device.market], o.id);
      const to = o.door || o.device?.to;
      if (!to) continue;
      const there = createState(world[to.room], defs);
      assert.ok(!there.colliders.some(b => resolveCircleAabb({ x: to.x, y: to.y }, .39, b)), `${room.id} ${o.id} -> ${to.room} ${[to.x, to.y]}`);
    }
    const { state } = ready(world, room.id, flags), walk = roam(state, state.player.x, state.player.y);
    assert.deepEqual(ids.filter(id => !walk.met.has(id)), [], room.id);
  }
});

test("the broken bridge costs a detour, never a dead end, and mending it takes one stave", () => {
  for (const flags of [{}, { k_bridge: true }]) {
    const { state } = ready(raise(flags).world, SQUARE, flags);
    const walk = roam(state, 33, 62);
    for (const [x, y] of [[40, 30], [50, 30], [24, 12], [58, 11], [4, 52], [62, 52]]) assert.ok(walk.at(x, y), [x, y] + "");
    assert.equal(walk.at(45.5, 30), !!flags.k_bridge);
  }
  const { state, story } = ready(raise({}).world, SQUARE, {}), mend = state.interactables.find(i => i.id === "k_bridge_w").device;
  assert.match(villageAction(state, story, mend).say, /Tadhg/);
  assert.ok(!villageAction(state, story, mend).to);
  addItem(state.player.inventory, "oak_stave", 2);
  assert.equal(villageAction(state, story, mend).to.set.k_bridge, true);
  assert.equal(countOf(state.player.inventory, "oak_stave"), 1);
});

test("a taper lasts from the beacon to the harbour on foot, even without the bridge", () => {
  for (const flags of [{}, { k_bridge: true }]) {
    const { state, story } = ready(raise(flags).world, SQUARE, flags), p = state.player, G = 2, solid = activeColliders(state);
    const free = (i, j) => !solid.some(b => resolveCircleAabb({ x: i / G, y: j / G }, .41, b)), key = (i, j) => i + "," + j;
    const from = [114, 20], goalAt = [66, 126], prev = new Map([[key(...from), null]]), queue = [from];
    for (const at of queue) for (const d of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const n = [at[0] + d[0], at[1] + d[1]]; if (!prev.has(key(...n)) && n[0] > 0 && n[0] < 131 && n[1] > 0 && n[1] < 132 && free(...n)) { prev.set(key(...n), at); queue.push(n); } }
    const path = []; for (let at = goalAt; at; at = prev.get(key(...at))) path.unshift(at);
    Object.assign(p, { x: 57, y: 10, prevX: 57, prevY: 10 });
    villageAction(state, story, { town: "taper" });
    for (const [i, j] of path) for (let n = 0; n < 60; n++) {
      const dx = i / G - p.x, dy = j / G - p.y;
      if (Math.hypot(dx, dy) < .12) break;
      tickMechanisms(state, story); step(state, { moveX: Math.abs(dx) > .06 ? Math.sign(dx) : 0, moveY: Math.abs(dy) > .06 ? Math.sign(dy) : 0 }, 1 / 60);
    }
    assert.ok(Math.hypot(p.x - 33, p.y - 63) < .5, "arrives");
    assert.ok(state.village.taper > 60 * 3, "with time to spare: " + (state.village.taper / 60).toFixed(1) + "s of " + TAPER_TICKS / 60);
    villageAction(state, story, { town: "light" });
    assert.ok(story.get("k_light") && !state.village.taper);
  }
  const { state, story } = ready(raise({}).world, SQUARE, {});
  assert.match(villageAction(state, story, { town: "light" }).say, /beacon/i);
  villageAction(state, story, { town: "taper" });
  for (let n = 0; n < TAPER_TICKS; n++) tickVillage(state, story);
  assert.ok(!state.village.taper && !story.get("k_light") && state.events.some(e => /gutters/.test(e.message)));
});

test("umbrella, duck, bell, fair: the whole slate can be worked through in one go", () => {
  let flags = { ...start };
  const visit = room => ready(raise(flags).world, room, flags), take = story => { flags = { ...story.toJSON().flags }; };
  let v = visit("k_undercroft");
  assert.match(useDevice(v.state, v.story, v.state.interactables.find(i => i.id === "umbrella")), /umbrella/);
  assert.match(useDevice(v.state, v.story, v.state.interactables.find(i => i.id === "k_store")), /Oak/i);
  take(v.story);
  assert.ok(flags.k_mill && countOf(v.state.player.inventory, "oak_stave") === 1);
  const talk = (room, id) => { const c = room.conversations[id], story = createStory(flags), hit = c.variants.find(o => story.matches(o.when || {})); story.apply(hit.set || {}); take(story); return hit.lines.map(l => l.text).join(" "); };
  let town = raise(flags).world[SQUARE];
  assert.match(villageAction({ village: {} }, createStory({ ...flags, k_tongue: false }), { town: "bell" }).say, /no tongue/);
  assert.match(talk(town, "k_doug"), /tongue of a bell/);
  v = visit(SQUARE); villageAction(v.state, v.story, { town: "bell" }); take(v.story);
  Object.assign(flags, { k_bridge: true, k_light: true, k_met: true });
  const rope = raise(flags).world[SQUARE].interactables.find(i => i.id === "k_tower");
  assert.equal(rope.prompt, "ring them all out");
  Object.assign(flags, rope.device.to.set);
  town = raise(flags).world[SQUARE];
  assert.equal(town.name, "Fair Night");
  const coins = flags.schnitzel_coin;
  talk(town, "k_publican"); talk(town, "k_publican");
  assert.equal(flags.schnitzel_coin, coins + 40, "paid once");
  // Morning comes, and the village goes back to work with everything still mended.
  Object.assign(flags, town.interactables.find(i => i.id === "k_bench_square").device.to.set);
  town = raise(flags).world[SQUARE];
  assert.ok(town.name === "Kilderkin" && town.hill.mill && town.npcs.some(n => n.id === "k_miller"));
});

test("shopkeepers can be spoken to from the customer's side", () => {
  const { world } = raise({ k_mill: true });
  for (const [room, x, id] of [["k_pub", 7.4, "k_bar"], ["k_pub", 11.4, "k_trade_pub11.4"], ["k_provisions", 11.2, "k_padraig"], ["k_fittings", 11.2, "k_tadhg"], ["k_bakery", 11.2, "k_baker"], ["k_bakery", 8, "k_trade_bakery8"]]) {
    const { state } = ready(world, room, {}), p = state.player, solid = activeColliders(state);
    let y = 12.5; while (y > 6 && !solid.some(b => resolveCircleAabb({ x, y: y - .1 }, .4, b))) y -= .1;
    Object.assign(p, { x, y, facing: { x: 0, y: -1 } });
    assert.equal(findInteractable(state)?.target.id, id, room);
  }
});

test("the journal always names the next job, and the arrival shot gives the camera back", () => {
  const room = raise({}).world[SQUARE], says = flags => { const g = goal(room, createStory({ ...start, ...flags })); return g.text + " " + g.task; };
  assert.match(says({}), /Dympna/);
  for (const job of JOBS) assert.match(says({ k_met: true, ...done, [job]: false }), { k_bridge: /stave/, k_mill: /sluice/, k_light: /taper/, k_bell: /tongue/ }[job]);
  assert.match(says({ k_met: true, ...done }), /Ring the bell/);
  assert.match(says(SEASONS.fair), /Great Cask/);
  for (const still of [false, true]) {
    const shot = arrivalShot(), opened = [], dialogue = { open(id) { opened.push(id); this.isOpen = true; } };
    for (let i = 0; i < 400; i++) shot.update(1 / 60, room.playerStart, dialogue, still);
    assert.deepEqual(opened, ["k_arrival"]); assert.ok(room.conversations.k_arrival);
    assert.ok(shot.active && !shot.moving && shot.focus.y < 20);
    dialogue.isOpen = false;
    for (let i = 0; i < 200; i++) shot.update(1 / 60, room.playerStart, dialogue, still);
    assert.equal(shot.active, false); assert.equal(shot.focus, undefined);
  }
});

test("roads out are shut until somebody gives them somewhere to go", () => {
  assert.equal(raise({}).world[SQUARE].exits.length, 0);
  const road = ROADS[1];
  road.to = { room: "k_pub", x: 12, y: 12 };
  try { const town = raise({}).world[SQUARE]; assert.deepEqual(town.exits.map(e => e.id), ["bog_road"]); const { state } = ready({ [SQUARE]: town }, SQUARE, {}); assert.ok(roam(state, 33, 62).at(1, 30)); }
  finally { delete road.to; }
});
