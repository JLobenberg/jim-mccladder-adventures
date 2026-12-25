// The real campaign ("adventure"): registered, starts in Jim's valley room, and that room is playable data.
import test from "node:test";
import assert from "node:assert/strict";
import { CAMPAIGNS, campaignById } from "../src/data/campaigns.js";
import { ROOMS } from "../src/data/rooms.js";
import { createState, step, snapshot, indexDefs, activeColliders } from "../src/sim/index.js";
import { resolveCircleAabb } from "../src/sim/collision.js";
import { readFileSync } from "node:fs";

const json = (f) => JSON.parse(readFileSync(new URL(`../${f}`, import.meta.url), "utf8"));
const propDefs = { ...indexDefs(json("assets/props/manifest.json"), "props", "./assets"), ...indexDefs(json("assets/buildings/manifest.json"), "buildings", "./assets") };

test("the real campaign is first on the title screen and has its own save slot and start room", () => {
  const c = campaignById("adventure");
  assert.ok(c); assert.equal(CAMPAIGNS[0].id, "adventure");
  assert.ok(ROOMS[c.start], "start room exists");
  assert.equal(new Set(CAMPAIGNS.map((x) => x.id)).size, CAMPAIGNS.length, "unique campaign ids");
});

test("Jim's valley room: right size, terrain map matches its bounds, Jim starts in the open and can walk", () => {
  const room = ROOMS.schnitzelfritz_01;
  const rows = room.terrain.rows;
  assert.equal(rows.length, room.bounds.maxY); assert.ok(rows.every((r) => r.length === room.bounds.maxX));
  assert.ok(room.bounds.maxX >= 24 && room.bounds.maxY >= 13.5);
  const s = createState(room, propDefs);
  for (const c of activeColliders(s)) assert.equal(resolveCircleAabb(room.playerStart, 0.4, c), false, `start overlaps ${c.id}`);
  const x0 = snapshot(s).player.x;
  for (let i = 0; i < 30; i++) step(s, { moveX: 1, moveY: 0 }, 1 / 60);
  assert.ok(snapshot(s).player.x > x0, "Jim moves");
});

// ---- the world graph --------------------------------------------------------------------------------
import { WORLD_GRAPHS } from "../src/data/rooms.js";
const WORLD_GRAPH = WORLD_GRAPHS.valley;
import { validateWorldGraph, OPPOSITE, applyWorldGraph } from "../src/world/graph.js";
import { inZone } from "../src/sim/index.js";
import { createStory } from "../src/story/story.js";

test("every world graph is sound: every active link is symmetrical, has a spawn and a placed doorway", () => {
  for (const [name, g] of Object.entries(WORLD_GRAPHS)) assert.deepEqual(validateWorldGraph(g, ROOMS), [], name);
});

test("the real campaign's map is its own graph over its own rooms: the Dry Valley village hub", () => {
  const g = WORLD_GRAPHS.adventure, v = ROOMS.schnitzelfritz_01;
  assert.equal(campaignById("adventure").start, g.startingRegion);
  assert.equal(g.startingRegion, "dry_meadow");
  assert.deepEqual(v.exits.map(z => z.to.room).sort(), ["dry_farm", "dry_graves", "dry_meadow", "dry_woods"]);
  assert.deepEqual(v.exits.find(z => z.to.room === "dry_woods").when, { dry_map: true });
  for (const id of Object.keys(g.regions)) assert.ok(!(id in WORLD_GRAPHS.valley.regions) || WORLD_GRAPHS.valley.regions[id].status === "stub", `${id} must not be an active region of the test map`);
  for (const id of ["clearing_01", "rotten_woods_01", "brewery_dungeon_01"]) assert.ok(!(id in g.regions), `the test room ${id} stays out of the real map`);
});

test("the pilot spine is wired through the graph: village <-> woods <-> cellar, gated by the same flags as before", () => {
  const exit = (room, id) => ROOMS[room].exits.find((z) => z.id === id);
  assert.deepEqual(exit("clearing_01", "north-road").to, { room: "rotten_woods_01", x: 18, y: 25.2 });
  assert.deepEqual(exit("clearing_01", "north-road").when, { exit_unlocked: true });
  assert.deepEqual(exit("rotten_woods_01", "back-to-clearing").to, { room: "clearing_01", x: 22, y: 3.8 });
  const road = exit("rotten_woods_01", "brewery-road");
  assert.deepEqual(road.to, { room: "brewery_dungeon_01", x: 20, y: 29.5, set: { brewery_test_cleared: false } });
  assert.deepEqual(road.when, { brewery_gate_unlocked: true });
  assert.equal(exit("brewery_dungeon_01", "back-to-woods").to.room, "rotten_woods_01");
});

test("planned regions are blocked doorways with a message, never a way through", () => {
  const stubs = ROOMS.clearing_01.exits.filter((z) => z.blocked);
  assert.deepEqual(stubs.map((z) => z.id).sort(), ["portal-east", "portal-west"]);
  for (const z of stubs) { assert.ok(!z.to); assert.ok(z.lockedMessage.length > 10); }
  // even with their unlock flag set, a stub region must not open (its room does not exist yet)
  const story = createStory({ phase2_bloopington_open: true });
  assert.ok(story.matches(stubs.find((z) => z.id === "portal-east").when), "flag is set, doorway still has no destination");
  assert.ok(ROOMS.rotten_woods_01.exits.find((z) => z.blocked && z.lockedMessage.includes("canal")));
});

test("every doorway is reachable: its centre is open ground, and arriving never lands you inside a doorway that leads back", () => {
  for (const room of Object.values(ROOMS)) {
    const s = createState(room, propDefs);
    for (const z of room.exits.filter((x) => x.blocked || x.to)) {
      for (const c of activeColliders(s)) assert.equal(resolveCircleAabb({ x: z.x, y: z.y }, 0.4, c), false, `${room.id}/${z.id} centre is inside ${c.id}`);
    }
  }
});

test("the graph validator catches a one-way link, a missing spawn and an unknown target", () => {
  const rooms = JSON.parse(JSON.stringify(ROOMS)); // plain copies are enough: validate only reads
  const g = JSON.parse(JSON.stringify(WORLD_GRAPH));
  delete g.regions.rotten_woods_01.portals.south;
  assert.ok(validateWorldGraph(g, rooms).some((m) => m.includes("needs a south portal back")));
  const g2 = JSON.parse(JSON.stringify(WORLD_GRAPH)); g2.regions.clearing_01.portals.north.spawnId = "nope";
  assert.ok(validateWorldGraph(g2, rooms).some((m) => m.includes('spawn "nope"')));
  const g3 = JSON.parse(JSON.stringify(WORLD_GRAPH)); g3.regions.clearing_01.portals.north.target = "atlantis";
  assert.ok(validateWorldGraph(g3, rooms).some((m) => m.includes("unknown target")));
  assert.equal(OPPOSITE.north, "south");
});

// Layering: effect sprites (the tankard, projectile, burst, ring) must be cut-outs, not `transparent` materials: three.js draws every
// transparent object after every opaque one regardless of renderOrder, which put the mug over trees that hide Jim.
test("effect strips are opaque cut-outs so they sort with the world; the mug sorts with Jim's feet", () => {
  const meshes = readFileSync(new URL("../src/render/meshes.js", import.meta.url), "utf8");
  const mat = meshes.slice(meshes.indexOf("strip.make = "), meshes.indexOf("setFrame(0);"));
  assert.ok(!/transparent:\s*true/.test(mat), "createEffectStrip material must not be transparent");
  const r = readFileSync(new URL("../src/render/renderer.js", import.meta.url), "utf8");
  assert.ok(!/setGroupOrder\(tankard, sortOrder\(y \+/.test(r), "the mug must not sort by its own offset position");
});

import { findInteractable } from "../src/sim/index.js";

test("Jim can walk from each Act I room start to every conversation, clue and exit once gates open", () => {
  for (const id of Object.keys(WORLD_GRAPHS.adventure.regions)) {
    const room = ROOMS[id], state = createState(room, propDefs);
    const points = [...room.npcs, ...room.interactables];
    const missing = new Set(points.map(p => p.dialogue));
    const exits = room.exits.filter(z => z.to);
    const pending = new Set(exits.map(z => z.id));
    const queue = [room.playerStart], seen = new Set();
    const { maxX, maxY } = room.bounds;
    for (const { x, y } of queue) {
      const key = x + y * 2 * maxX;
      if (seen.has(key) || x <= 0 || y <= 0 || x >= maxX || y >= maxY) continue;
      seen.add(key);
      if (state.colliders.some(c => resolveCircleAabb({ x, y }, state.player.radius, c))) continue;
      for (const z of exits) if (inZone({ x, y }, z)) pending.delete(z.id);
      for (const p of points) if (missing.has(p.dialogue) && Math.hypot(x-p.x, y-p.y) < 2) {
        Object.assign(state.player, { x, y, facing: { x: Math.sign(p.x-x), y: Math.sign(p.y-y) } });
        missing.delete(findInteractable(state)?.target.dialogue);
      }
      queue.push({ x: x+0.5, y }, { x: x-0.5, y }, { x, y: y+0.5 }, { x, y: y-0.5 });
    }
    assert.deepEqual([...missing, ...pending], [], id);
  }
});

import { VIEW_W, VIEW_H } from "../src/render/viewport.js";
import { dryObjective } from "../src/story/dryValley.js";

test("Melvin is fully visible at spawn and reachable from the center of the road", () => {
  const room = ROOMS.dry_meadow, s = createState(room, propDefs);
  const guide = room.npcs.find(n => n.id === "dry-guide");
  assert.ok(guide.x > 1 && guide.x < VIEW_W - 1);
  assert.ok(Math.abs(guide.y - Math.min(room.bounds.maxY - VIEW_H / 2, room.playerStart.y)) + 2.5 < VIEW_H / 2);
  s.player.x = guide.x; s.player.y = 12;
  s.player.facing = { x: 0, y: -1 };
  assert.equal(findInteractable(s)?.target.id, guide.id);
  const story = createStory({ dry_hens: true });
  assert.match(dryObjective(story, room.id).text, /Melvin/);
  assert.match(dryObjective(story, "schnitzelfritz_01").text, /south bridge.*Melvin/);
  story.apply({ dry_guide: true });
  assert.equal(dryObjective(story, room.id).number, 2);
});

test("forest edges close every boundary except the active map's designated roads", () => {
  for (const id of Object.keys(WORLD_GRAPHS.adventure.regions)) {
    const room = ROOMS[id], { maxX, maxY } = room.bounds;
    for (const side of ["north", "south", "east", "west"]) {
      const horizontal = side === "north" || side === "south";
      const door = room.exits.find(e => e.id === "portal-" + side);
      for (let i = 0.25; i < (horizontal ? maxX : maxY); i += 0.5) {
        const point = { x: horizontal ? i : side === "west" ? 0.5 : maxX-0.5,
          y: horizontal ? side === "north" ? 0.5 : maxY-0.5 : i };
        const blocked = room.barriers.some(c => resolveCircleAabb({ ...point }, 0.1, c));
        assert.equal(blocked, !(door && inZone(point, door)), id + " " + side + " " + i);
      }
    }
  }
});

test("the garden loop cannot bypass the farm, and the bridge and gate face the right roads", () => {
  const { regions } = WORLD_GRAPHS.adventure;
  const village = regions.schnitzelfritz_01.portals;
  assert.equal(village.south.target, "dry_meadow");
  assert.equal(village.north.target, "dry_woods");
  assert.equal(village.west.target, "dry_graves");
  assert.equal(regions.dry_meadow.portals.west.target, "dry_garden");
  const garden = regions.dry_garden.portals;
  assert.equal(garden.north.target, "dry_graves");
  assert.equal(garden.north.unlockFlag, "dry_sample");
  assert.equal(village.west.unlockFlag, "dry_sample");
  const story = createStory({ dry_hens: true, dry_guide: true });
  assert.match(dryObjective(story, "dry_garden").text, /east.*Meadow/);
});

test("the village roads and the bend in Eastern Lane remain clear of signposts and trees", () => {
  const state = createState(ROOMS.schnitzelfritz_01, propDefs);
  function walk(x, y) {
    for (const box of activeColliders(state)) {
      assert.equal(resolveCircleAabb({ x, y }, state.player.radius, box), false, `${x},${y} blocked by ${box.id}`);
    }
  }
  for (let x = 0.5; x < 48; x += 0.25) walk(x, 19);
  for (let y = 0.5; y < 32; y += 0.25) walk(24, y);
  for (let y = 19; y <= 27; y += 0.25) walk(35, y);
  for (let x = 35; x <= 37; x += 0.25) walk(x, 27);
  Object.assign(state.player, { x: 37, y: 27, facing: { x: 1, y: 0 } });
  assert.equal(findInteractable(state)?.target.id, "dry-adviser");
});
