// The proof-of-concept story: quests, flags, discoveries and the exit gate, played through
// the real room data, real dialogue.json and real quest list (no browser needed).
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createState, step, findInteractable, inZone, objectBox, npcBox, setGateOpen, indexDefs } from "../src/sim/index.js";
import { createDialogue } from "../src/dialogue/dialogue.js";
import { createStory } from "../src/story/story.js";
import { checkDialogue, checkQuests, checkFlagUse } from "../tools/check-assets.mjs";
import room from "../src/data/room01.js";
import { ROOMS } from "../src/data/rooms.js";
const northRoad = room.exits.find((x) => x.id === "north-road");

const json = (p) => JSON.parse(readFileSync(p, "utf8"));
const conversations = json("assets/dialogue/dialogue.json").conversations;
const quests = json("assets/story/quests.json").quests;
const propDefs = { ...indexDefs(json("assets/props/manifest.json"), "props", "./assets"), ...indexDefs(json("assets/buildings/manifest.json"), "buildings", "./assets") };

function game() {
  const state = createState(room, propDefs);
  const story = createStory();
  const dialogue = createDialogue({ conversations, story, charsPerSecond: 1000 });
  const sync = () => { for (const g of room.gates) setGateOpen(state, g.id, !!story.get(g.openWhen)); };
  // Stand south of a thing, touching it, facing north, press E, and read to the end.
  function use(id) {
    const t = state.interactables.find((o) => o.id === id) || state.npcs.find((n) => n.id === id);
    assert.ok(t, `no such thing: ${id}`);
    const box = t.d !== undefined && t.w !== undefined ? objectBox(t) : npcBox(t);
    state.player.x = box.x; state.player.y = box.y + box.h / 2 + state.player.radius + 0.05;
    state.player.facing = { x: 0, y: -1 };
    const hit = findInteractable(state);
    assert.equal(hit && hit.target.id, id, `pressing E at ${id} should reach it`);
    assert.ok(dialogue.open(hit.target.dialogue, hit.target.name || ""), `${id}: a variant should apply`);
    const spoken = [];
    for (let guard = 0; dialogue.isOpen && guard < 60; guard++) {
      dialogue.update(5);
      spoken.push(dialogue.view().text);
      dialogue.advance();
    }
    sync();
    return spoken.join(" | ");
  }
  return { state, story, dialogue, use, sync };
}

test("every conversation, quest and flag in the story data is valid and consistent", () => {
  const flags = { reads: new Set(), writes: new Set() };
  for (const r of Object.values(ROOMS)) for (const t of r.triggers || []) for (const k of Object.keys(t.set)) flags.writes.add(k); // set by the world, not by talking
  assert.deepEqual(checkDialogue({ conversations }, flags), []);
  assert.deepEqual(checkQuests({ quests }, flags), []);
  assert.deepEqual(checkFlagUse(flags), []);
});

test("the checker catches typos in flags, bad shapes and a missing fallback", () => {
  const flags = { reads: new Set(), writes: new Set() };
  const bad = { a: { variants: [{ when: { seen_it: true }, lines: ["x"] }, { when: { never_set: true }, lines: ["y"] }] } };
  assert.match(checkDialogue({ conversations: bad }, flags).join(), /last variant must have no "when"/);
  assert.match(checkFlagUse(flags).join(), /never_set/);
  assert.match(checkDialogue({ conversations: { a: { variants: [{ set: { Bad: true }, lines: ["x"] }] } } }).join(), /flag name/);
  assert.match(checkDialogue({ conversations: { a: { variants: [{ when: { x: { "~": 1 } }, lines: ["x"] }, { lines: ["y"] }] } } }).join(), /condition/);
  assert.match(checkDialogue({ conversations: { a: { variants: [{ cycle: [], }] } } }).join(), /cycle/);
});

test("every interactable, NPC and exit in the room points at a real conversation, and the room has no overlaps that steal E", () => {
  for (const o of [...room.interactables, ...room.npcs, ...room.exits.filter((x) => x.dialogue)]) assert.ok(conversations[o.dialogue], `${o.id}: unknown conversation ${o.dialogue}`);
  assert.ok(conversations["tankard-check"]);
  const ids = room.interactables.map((o) => o.id);
  assert.equal(new Set(ids).size, ids.length, "interactable ids are unique");
  const g = game();
  for (const o of room.interactables) { g.use(o.id); } // use() asserts the right thing is reached from its south face
});

test("the barricade blocks the road until the exit flag opens it", () => {
  const g = game();
  g.state.player.x = 22; g.state.player.y = 4; g.state.player.facing = { x: 0, y: -1 };
  for (let i = 0; i < 240; i++) step(g.state, { moveX: 0, moveY: -1, attack: false }, 1 / 60);
  assert.ok(g.state.player.y >= 2.5 + 0.4 - 1e-6, "stopped by the closed barricade");
  assert.equal(inZone(g.state.player, northRoad), false);
  g.story.apply({ exit_unlocked: true }); g.sync();
  for (let i = 0; i < 240; i++) step(g.state, { moveX: 0, moveY: -1, attack: false }, 1 / 60);
  assert.ok(g.state.player.y < 1.8, "walked through the open gate");
  assert.equal(inZone(g.state.player, northRoad), true);
});

test("the hedgerow seals the north end everywhere except the road", () => {
  const g = game();
  for (const x of [1, 5, 10, 15, 19.5, 24.5, 30, 38]) {
    g.state.player.x = x; g.state.player.y = 4; g.state.player.facing = { x: 0, y: -1 };
    for (let i = 0; i < 300; i++) step(g.state, { moveX: 0, moveY: -1, attack: false }, 1 / 60);
    assert.ok(g.state.player.y > 2.4, `x=${x}: blocked by hedge (y=${g.state.player.y.toFixed(2)})`);
  }
});

test("full playthrough: three quests, discoveries, the exit gate and the end of the proof of concept", () => {
  const g = game();
  const { story, use } = g;
  // Arrival: read the sign, talk to Melvin (starts the ledger quest)
  use("signpost");
  assert.equal(story.get("sign_front_read"), true);
  assert.equal(story.get("sign_back_read"), false, "second inscription needs the cottage first");
  use("mr-farty-pants");
  assert.equal(story.get("q_fence_started"), true);
  use("melvin");
  assert.equal(story.get("q_ledger_started"), true);

  // Ledger: three spots; the third one finds it
  use("wall-gap"); use("rock-cluster");
  assert.equal(story.get("q_ledger_found"), false);
  use("bush-cluster");
  assert.equal(story.get("ledger_clues"), 3);
  assert.equal(story.get("q_ledger_found"), true);
  // The report has priority over the lore branch
  assert.match(use("melvin"), /ledger/i);
  assert.equal(story.get("q_ledger_done"), true);
  assert.match(use("melvin"), /rumors/, "optional lore branch: the wall was built after the rumors started");

  // Fence quest: both spots then report; the two-spot remark changes Farty's next line
  use("pen-fence");
  assert.equal(story.get("q_fence_checked"), false);
  use("trail-east");
  assert.equal(story.get("q_fence_checked"), true);
  assert.match(use("mr-farty-pants"), /coupon/);
  assert.equal(story.get("q_farty_paid"), true);
  assert.match(use("mr-farty-pants"), /two suspicious sites/i);

  // Audit: cottage -> second sign inscription, north trail, then Melvin confirms
  use("cottage");
  assert.match(use("signpost"), /Do not ask the fence/);
  use("trail-north");
  assert.equal(story.get("exit_unlocked"), false);
  assert.match(use("melvin"), /nudging the barricade|worth crossing/i);
  assert.equal(story.get("q_audit_done"), true);
  assert.equal(story.get("exit_unlocked"), true);
  assert.equal(g.state.gates[0].open, true);

  // Discoveries: fence stone, trinket, tankard
  use("tree-hollow");
  assert.equal(story.get("discoveries"), 2);
  g.dialogue.open("tankard-check"); while (g.dialogue.isOpen) { g.dialogue.update(5); g.dialogue.advance(); }
  assert.equal(story.get("discoveries"), 3);
  use("tree-hollow");
  assert.equal(story.get("discoveries"), 3, "no double counting");

  // The way out leads on to the Rotten Woods (the pilot's second area)
  assert.deepEqual(northRoad.to.room, "rotten_woods_01");

  // The three clearing quests now read as done (the woods quest starts on the other side)
  for (const q of quests.filter((x) => x.id !== "tap-key")) assert.equal(story.matches(q.done), true, `${q.id} done`);
});

test("repeat visits rotate through different lines", () => {
  const g = game();
  g.use("melvin"); // intro
  const a = g.use("melvin"), b = g.use("melvin"), c = g.use("melvin");
  assert.notEqual(a, b);
  assert.equal(a, c, "the two-line rotation wraps around");
});

test("a conversation left unfinished does not set story flags", () => {
  const story = createStory();
  const d = createDialogue({ conversations, story });
  d.open("melvin-greeting", "Melvin");
  d.close(); // walked away
  assert.equal(story.get("met_melvin"), false);
});
