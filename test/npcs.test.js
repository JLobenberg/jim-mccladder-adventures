import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import room from "../src/data/room01.js";
import { createState, step, indexDefs, buildNpcColliders, validateNpcs, NPC_FOOTPRINT } from "../src/sim/index.js";
import { indexCharacters } from "../src/render/anim.js";

const readJson = (p) => JSON.parse(readFileSync(p, "utf8"));
const defs = () => ({
  ...indexDefs(readJson("assets/props/manifest.json"), "props", "./assets"),
  ...indexDefs(readJson("assets/buildings/manifest.json"), "buildings", "./assets")
});
const overlap = (a, b) => Math.abs(a.x - b.x) < (a.w + b.w) / 2 && Math.abs(a.y - b.y) < (a.h + b.h) / 2;

test("an NPC's collider is its footprint, anchored at its feet", () => {
  const cs = buildNpcColliders({ id: "t", npcs: [{ id: "a", character: "c", x: 10, y: 20, facing: "south" }] });
  assert.deepEqual([cs[0].x, cs[0].y, cs[0].w, cs[0].h], [10, 20 - NPC_FOOTPRINT.d / 2, NPC_FOOTPRINT.w, NPC_FOOTPRINT.d]);
  const custom = buildNpcColliders({ id: "t", npcs: [{ id: "a", character: "c", x: 4, y: 4, facing: "north", footprint: { w: 2, d: 1 } }] });
  assert.deepEqual([custom[0].w, custom[0].h], [2, 1]);
});

test("bad NPC data fails loudly", () => {
  const ok = { id: "a", character: "c", x: 1, y: 1, facing: "south" };
  assert.throws(() => validateNpcs({ id: "t", npcs: [ok, ok] }), /duplicated/);
  assert.throws(() => validateNpcs({ id: "t", npcs: [{ ...ok, facing: "up" }] }), /facing must be one of/);
  assert.throws(() => validateNpcs({ id: "t", npcs: [{ ...ok, character: undefined }] }), /needs a "character"/);
  assert.throws(() => validateNpcs({ id: "t", npcs: [{ ...ok, x: "1" }] }), /numeric x and y/);
});

test("the player cannot walk through an NPC", () => {
  const r = { id: "t", bounds: { minX: 0, minY: 0, maxX: 50, maxY: 50 }, playerStart: { x: 25, y: 30 },
              npcs: [{ id: "a", character: "c", x: 25, y: 20, facing: "south" }], obstacles: [] };
  const s = createState(r);
  for (let i = 0; i < 600; i++) step(s, { moveX: 0, moveY: -1 }, 1 / 60);
  assert.ok(Math.abs(s.player.y - (20 + s.player.radius)) < 1e-6, `stopped at ${s.player.y}`);
});

test("sprite manifest indexes to character urls and rejects a mismatched grid", () => {
  const m = readJson("assets/sprites/manifest.json");
  const { sheet, characters } = indexCharacters(m, "./assets/sprites");
  assert.deepEqual(sheet, { frameW: 24, frameH: 32 });
  assert.equal(characters.melvin, "./assets/sprites/melvin.png");
  assert.throws(() => indexCharacters({ ...m, columns: ["idle"] }), /renderer expects 5x4/);
});

test("starter room NPCs use real characters and don't overlap anything", () => {
  const { characters } = indexCharacters(readJson("assets/sprites/manifest.json"));
  assert.ok(room.npcs.length >= 2);
  const state = createState(room, defs());
  const npcColliders = state.colliders.filter((c) => c.kind === "npc");
  const others = state.colliders.filter((c) => c.kind !== "npc");
  for (const n of room.npcs) {
    assert.ok(characters[n.character], `npc ${n.id}: unknown character ${n.character}`);
    assert.ok(n.x > room.bounds.minX && n.x < room.bounds.maxX && n.y > room.bounds.minY && n.y < room.bounds.maxY);
  }
  for (const c of npcColliders) {
    for (const o of others) assert.ok(!overlap(c, o), `${c.id} overlaps ${o.id}`);
    // leave room to walk around: the player start is not within 2 tiles of any NPC
    assert.ok(Math.hypot(c.x - room.playerStart.x, c.y - room.playerStart.y) > 2);
  }
  for (let i = 0; i < npcColliders.length; i++) for (let j = i + 1; j < npcColliders.length; j++) assert.ok(!overlap(npcColliders[i], npcColliders[j]));
});
