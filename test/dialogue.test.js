import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createDialogue, normalizeLines } from "../src/dialogue/dialogue.js";
import { createState, findInteractable, step } from "../src/sim/index.js";
import { checkDialogue } from "../tools/check-assets.mjs";
import room from "../src/data/room01.js";

const CONV = { hi: { lines: ["Hello there", { speaker: "Echo", text: "Hello!" }, "Bye"] } };
const real = JSON.parse(readFileSync("assets/dialogue/dialogue.json", "utf8")).conversations;

test("text types out over time and the interact key completes it, then advances, then closes", () => {
  const d = createDialogue({ conversations: CONV, charsPerSecond: 10 });
  assert.equal(d.isOpen, false);
  assert.equal(d.advance(), "idle");
  d.open("hi", "Melvin");
  assert.deepEqual([d.view().speaker, d.view().text, d.view().complete], ["Melvin", "", false]);
  d.update(0.5);
  assert.equal(d.view().text, "Hello");               // 5 chars at 10/s
  assert.equal(d.advance(), "typed");                  // skips to the end of the line
  assert.deepEqual([d.view().text, d.view().complete], ["Hello there", true]);
  assert.equal(d.advance(), "next");
  assert.deepEqual([d.view().speaker, d.view().index], ["Echo", 1], "per-line speaker override");
  d.update(10);
  assert.equal(d.advance(), "next");
  assert.equal(d.view().hasMore, false, "last line has no more");
  d.update(10);
  assert.equal(d.advance(), "closed");
  assert.equal(d.isOpen, false);
});

test("bad conversations fail with clear messages", () => {
  const d = createDialogue({ conversations: CONV });
  assert.throws(() => d.open("nope"), /unknown conversation "nope"/);
  assert.throws(() => normalizeLines({ lines: [] }), /non-empty lines/);
  assert.throws(() => normalizeLines({ lines: [42] }), /string or \{ text/);
});

test("emoji and accents count as single characters when typing out", () => {
  const d = createDialogue({ conversations: { e: { lines: ["h\u00e9llo \ud83e\uddcc!"] } }, charsPerSecond: 1 });
  d.open("e"); d.update(7);
  assert.equal(d.view().text, "h\u00e9llo \ud83e\uddcc");
  d.update(1);
  assert.equal(d.view().complete, true);
});

const stateWithNpc = (px, py, fx, fy) => {
  const r = { id: "t", bounds: { minX: 0, minY: 0, maxX: 50, maxY: 50 }, playerStart: { x: px, y: py }, obstacles: [],
              npcs: [{ id: "n", name: "N", character: "c", x: 25, y: 25, facing: "south", dialogue: "hi" }] };
  const s = createState(r);
  s.player.facing = { x: fx, y: fy };
  return s;
};

test("you can talk to an NPC you are facing and touching, not one behind you or far away", () => {
  // NPC footprint spans x 24.65..25.35, y 24.5..25. Player south of it, facing north.
  assert.equal(findInteractable(stateWithNpc(25, 25.6, 0, -1)).npc.id, "n");
  assert.equal(findInteractable(stateWithNpc(25, 25.6, 0, 1)), null, "facing away");
  assert.equal(findInteractable(stateWithNpc(25, 28, 0, -1)), null, "too far");
  assert.equal(findInteractable(stateWithNpc(25, 25.6, 0.7071, -0.7071)).npc.id, "n", "45 degrees off still counts");
  assert.equal(findInteractable(stateWithNpc(25, 25.6, 1, 0)), null, "side-on does not");
});

test("walking up to an NPC (blocked by its footprint) ends within talking range", () => {
  const s = stateWithNpc(25, 30, 0, -1);
  for (let i = 0; i < 600; i++) step(s, { moveX: 0, moveY: -1 }, 1 / 60);
  assert.ok(findInteractable(s), "pressed against the NPC, still able to talk");
});

test("starter room: every NPC dialogue id exists, and every conversation is valid", () => {
  for (const n of room.npcs) if (n.dialogue) assert.ok(real[n.dialogue], `npc ${n.id}: unknown conversation ${n.dialogue}`);
  assert.deepEqual(checkDialogue({ conversations: real }), []);
  for (const n of room.npcs) assert.ok(n.dialogue, `npc ${n.id} should have something to say`);
});

test("the dialogue checker rejects bad files", () => {
  assert.match(checkDialogue({}).join(), /conversations/);
  assert.match(checkDialogue({ conversations: { "Bad Id": { lines: ["x"] } } }).join(), /kebab-case/);
  assert.match(checkDialogue({ conversations: { a: { lines: [] } } }).join(), /non-empty/);
  assert.match(checkDialogue({ conversations: { a: { lines: ["  "] } } }).join(), /is empty/);
  assert.match(checkDialogue({ conversations: { a: { lines: ["x".repeat(300)] } } }).join(), /too long/);
  assert.match(checkDialogue({ conversations: { a: { lines: [5] } } }).join(), /string or/);
});
