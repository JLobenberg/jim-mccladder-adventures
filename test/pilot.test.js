// The pilot campaign: rooms registry, the Rotten Woods played through real data, room transitions
// in saves, defeat triggers, and the title / in-game menus.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createState, findInteractable, inZone, objectBox, npcBox, setGateOpen, indexDefs, activeColliders, PLAYER_MAX_HP, ENEMIES } from "../src/sim/index.js";
import { resolveCircleAabb } from "../src/sim/collision.js";
import { createDialogue } from "../src/dialogue/dialogue.js";
import { createStory } from "../src/story/story.js";
import { evaluateTriggers } from "../src/story/triggers.js";
import { createSaveStore, makeSave, makeTransitionSave, sanitizeSave, saveKey } from "../src/save/save.js";
import { createTitleMenu } from "../src/ui/titleMenu.js";
import { createPauseMenu } from "../src/ui/pauseMenu.js";
import { CONTROLS, controlsLines } from "../src/ui/controls.js";
import { ROOMS, START_ROOM } from "../src/data/rooms.js";

const json = (p) => JSON.parse(readFileSync(p, "utf8"));
const conversations = json("assets/dialogue/dialogue.json").conversations;
const quests = json("assets/story/quests.json").quests;
const characters = [...json("assets/sprites/manifest.json").characters, ...json("assets/art-staging/valley-batches-1-2/manifest.json").characters];
const propDefs = { ...indexDefs(json("assets/props/manifest.json"), "props", "./assets"), ...indexDefs(json("assets/buildings/manifest.json"), "buildings", "./assets") };
const woods = ROOMS.rotten_woods_01;

// ---- rooms --------------------------------------------------------------------------------
test("the registry holds the pilot rooms, the brewery cellar and the seven Act I rooms, keyed by their own ids", () => {
  assert.equal(START_ROOM, "clearing_01");
  assert.deepEqual(Object.keys(ROOMS).sort(), ["brewery_dungeon_01", "clearing_01", "dry_farm", "dry_garden", "dry_graves", "dry_hollow", "dry_meadow", "dry_woods", "rotten_woods_01", "schnitzelfritz_01"]);
  for (const [id, r] of Object.entries(ROOMS)) assert.equal(r.id, id);
});

for (const [id, room] of Object.entries(ROOMS)) {
  test(`${id}: terrain, props, enemies, NPCs and gates are consistent with the assets`, () => {
    const b = room.bounds;
    const rows = room.terrain.rows;
    assert.equal(rows.length, b.maxY - b.minY, "terrain row count");
    for (const r of rows) assert.equal(r.length, b.maxX - b.minX, "terrain row width");
    for (const ch of rows.join("")) assert.ok(room.terrain.legend[ch], `terrain char ${ch}`);
    const state = createState(room, propDefs); // throws on unknown props, NPC overlaps, unknown enemy kinds
    for (const e of room.enemies) assert.ok(ENEMIES[e.kind], `${e.id}: kind ${e.kind}`);
    for (const n of room.npcs) assert.ok(characters.some((c) => c.id === n.character), `${n.id}: unknown character ${n.character}`);
    for (const o of [...room.interactables, ...room.npcs, ...room.exits.filter((x) => x.dialogue)]) assert.ok(conversations[o.dialogue], `${o.id}: unknown conversation ${o.dialogue}`);
    const ids = room.interactables.map((o) => o.id);
    assert.equal(new Set(ids).size, ids.length, "interactable ids are unique");
    for (const p of [room.playerStart, ...room.exits.filter((x) => x.to).map((x) => x.to)].filter((p) => !p.room || p.room === id)) {
      for (const c of activeColliders(state)) assert.equal(resolveCircleAabb({ x: p.x, y: p.y }, 0.4, c), false, `(${p.x}, ${p.y}) is inside ${c.id}`);
    }
    for (const e of state.enemies) for (const c of state.colliders) {
      assert.ok(!(Math.abs(e.x - c.x) < c.w / 2 + e.radius && Math.abs(e.y - c.y) < c.h / 2 + e.radius), `${e.id} overlaps a collider`);
    }
  });
}

test("every exit that leads to a room lands inside it, in the open, and not inside a zone that would bounce Jim back", () => {
  for (const room of Object.values(ROOMS)) for (const z of room.exits.filter((x) => x.to)) {
    const target = ROOMS[z.to.room];
    assert.ok(target, `${z.id}: unknown room ${z.to.room}`);
    const b = target.bounds;
    assert.ok(z.to.x > b.minX && z.to.x < b.maxX && z.to.y > b.minY && z.to.y < b.maxY, `${z.id}: arrival outside ${target.id}`);
    for (const back of target.exits) assert.equal(inZone({ x: z.to.x, y: z.to.y }, back) && !!back.to, false, `${z.id}: arrives inside ${back.id}`);
    assert.ok(target.exits.some((x) => x.to && x.to.room === room.id), `${target.id} has no way back to ${room.id}`);
  }
});

test("every gate's flag is set by some conversation or trigger; every room trigger names real enemies", () => {
  const written = new Set();
  const walk = (o) => { if (o && typeof o === "object") for (const [k, v] of Object.entries(o)) { if (k === "set" && v && typeof v === "object") Object.keys(v).forEach((f) => written.add(f)); walk(v); } };
  walk(conversations);
  for (const room of Object.values(ROOMS)) {
    for (const t of room.triggers || []) {
      Object.keys(t.set).forEach((f) => written.add(f));
      for (const id of t.whenDefeated || []) assert.ok(room.enemies.some((e) => e.id === id), `${t.id}: no enemy ${id}`);
    }
  }
  for (const room of Object.values(ROOMS)) for (const g of room.gates || []) assert.ok(written.has(g.openWhen), `${g.id}: nothing sets ${g.openWhen}`);
});

// ---- the Rotten Woods, played ---------------------------------------------------------------
function woodsGame() {
  const state = createState(woods, propDefs);
  const story = createStory();
  const dialogue = createDialogue({ conversations, story, charsPerSecond: 1000 });
  const sync = () => { evaluateTriggers(woods.triggers, state.enemies, story); for (const g of woods.gates) setGateOpen(state, g.id, !!story.get(g.openWhen)); };
  const read = () => { const out = []; for (let i = 0; dialogue.isOpen && i < 60; i++) { dialogue.update(5); out.push(dialogue.view().text); dialogue.advance(); } sync(); return out.join(" | "); };
  function use(id, pick) {
    const t = state.interactables.find((o) => o.id === id) || state.npcs.find((n) => n.id === id);
    assert.ok(t, `no such thing: ${id}`);
    const box = t.d !== undefined && t.w !== undefined ? objectBox(t) : npcBox(t);
    state.player.x = box.x; state.player.y = box.y + box.h / 2 + state.player.radius + 0.05;
    state.player.facing = { x: 0, y: -1 };
    const hit = findInteractable(state);
    assert.equal(hit && hit.target.id, id, `pressing E at ${id} should reach it`);
    assert.ok(dialogue.open(hit.target.dialogue, hit.target.name || ""));
    if (pick !== undefined) { dialogue.update(5); while (!dialogue.choosing) { dialogue.advance(); dialogue.update(5); } dialogue.chooseIndex(pick); }
    return read();
  }
  const defeatAll = () => { for (const e of state.enemies) { e.hp = 0; e.mode = "dead"; } sync(); };
  return { state, story, dialogue, use, read, sync, defeatAll };
}

test("woods: Jim's way in plays Melvin's welcome once and starts the quest", () => {
  const g = woodsGame();
  const entry = woods.exits.find((z) => z.id === "woods-entry");
  assert.equal(g.story.matches(entry.when), true);
  assert.ok(inZone(woods.playerStart, entry), "arriving from the clearing lands in the entry zone");
  g.dialogue.open(entry.dialogue); g.read();
  assert.equal(g.story.get("q_woods_started"), true);
  assert.equal(g.story.matches(entry.when), false, "the welcome does not replay");
  const tapKey = quests.find((q) => q.id === "tap-key");
  assert.equal(g.story.matches(tapKey.started), true);
  assert.equal(g.story.matches(tapKey.done), false);
});

test("woods: patrol, cart, stump, gate, pilot complete", () => {
  const g = woodsGame();
  const { story, state } = g;
  story.apply({ q_woods_started: true });
  // Locked while the patrol lives
  assert.match(g.use("toppled-cart"), /Hostile poultry/);
  assert.equal(story.get("cart_salvaged"), false);
  assert.equal(state.gates.find((x) => x.id === "woods-thicket").open, false);
  assert.match(g.use("melvin-woods"), /Clear the clearing|Chickens are very honest/);
  // Defeating all four opens the thicket and the cart
  for (const e of state.enemies.slice(0, 3)) e.hp = 0;
  g.sync();
  assert.equal(story.get("woods_patrol_cleared"), false, "three of four is not enough");
  g.defeatAll();
  assert.equal(story.get("woods_patrol_cleared"), true);
  assert.equal(state.gates.find((x) => x.id === "woods-thicket").open, true);
  assert.match(g.use("toppled-cart"), /3 hops and 2 water/);
  assert.equal(story.get("hops"), 3); assert.equal(story.get("water"), 2);
  assert.match(g.use("toppled-cart"), /receipt/);
  assert.equal(story.get("hops"), 3, "the cart pays out once");
  // The stump
  assert.match(g.use("hollow-stump"), /Master Tap Key/);
  assert.equal(story.get("q_woods_key_found"), true);
  assert.match(g.use("melvin-woods"), /Master Tap Key/);
  assert.equal(story.get("melvin_saw_key"), true);
  // The brewery gate: the player chooses to turn the key
  assert.equal(state.gates.find((x) => x.id === "brewery-gate").open, false);
  g.use("brewery-gate", 1); // "Not yet."
  assert.equal(story.get("brewery_gate_unlocked"), false);
  assert.match(g.use("brewery-gate", 0), /gate swings open/);
  assert.equal(story.get("brewery_gate_unlocked"), true);
  assert.equal(state.gates.find((x) => x.id === "brewery-gate").open, true);
  // The road north leads down into the brewery cellar (the combat test)
  const road = woods.exits.find((z) => z.id === "brewery-road");
  assert.equal(story.matches(road.when), true);
  assert.equal(road.to.room, "brewery_dungeon_01");
  const tapKey = quests.find((q) => q.id === "tap-key");
  assert.equal(story.matches(tapKey.done), true);
});

test("woods: the key cannot be found, nor the gate opened, out of order", () => {
  const g = woodsGame();
  const road = woods.exits.find((z) => z.id === "brewery-road");
  assert.equal(g.story.matches(road.when), false, "the road is closed until the gate is unlocked");
  assert.match(g.use("brewery-gate"), /Locked/);
  assert.equal(g.story.get("brewery_gate_unlocked"), false);
});

test("the woods are walled: from the start Jim cannot reach the stump alcove or the brewery road without the gates opening", () => {
  const g = woodsGame();
  const blocked = (gate) => { const gt = g.state.gates.find((x) => x.id === gate); return gt && !gt.open; };
  assert.ok(blocked("woods-thicket") && blocked("brewery-gate"));
  const cols = activeColliders(g.state);
  for (const gate of woods.gates) assert.ok(cols.some((c) => c.x === gate.x && c.y === gate.y), `${gate.id} blocks while closed`);
});

// ---- triggers, saves ------------------------------------------------------------------------
test("triggers fire once every listed enemy is dead, and only plain values are allowed", () => {
  const story = createStory();
  const enemies = [{ id: "a", hp: 0 }, { id: "b", hp: 1 }];
  const t = [{ id: "t", whenDefeated: ["a", "b"], set: { cleared: true } }];
  assert.equal(evaluateTriggers(t, enemies, story), 0);
  enemies[1].hp = 0;
  assert.equal(evaluateTriggers(t, enemies, story), 1);
  assert.equal(story.get("cleared"), true);
  assert.equal(evaluateTriggers(t, enemies, story), 0, "does not fire again every frame");
  assert.equal(evaluateTriggers([{ id: "x", whenDefeated: ["ghost"], set: { z: true } }], enemies, story), 0, "unknown enemy never fires");
  assert.throws(() => evaluateTriggers([{ id: "bad", whenDefeated: ["a"], set: { n: { add: 1 } } }], enemies, createStory()), /plain/);
});

test("a transition save puts Jim in the new room with the story and his health intact", () => {
  const state = createState(ROOMS.clearing_01, propDefs);
  state.player.hp = 3;
  const story = createStory();
  story.apply({ exit_unlocked: true, discoveries: 2 });
  const to = ROOMS.clearing_01.exits.find((z) => z.to).to;
  const save = makeTransitionSave(state, story, to, 123);
  assert.equal(save.room, "rotten_woods_01");
  assert.equal(sanitizeSave(save, ROOMS.clearing_01, PLAYER_MAX_HP), null, "not valid for the old room");
  const clean = sanitizeSave(save, woods, PLAYER_MAX_HP);
  assert.deepEqual(clean.player, { x: to.x, y: to.y, hp: 3 });
  assert.equal(clean.story.flags.exit_unlocked, true);
  assert.deepEqual(clean.enemies, {});
  // a full save in the woods round-trips
  const wstate = createState(woods, propDefs);
  assert.equal(sanitizeSave(JSON.parse(JSON.stringify(makeSave(wstate, story))), woods, PLAYER_MAX_HP).player.x, woods.playerStart.x);
});

test("isCurrent tells unsaved progress from saved, including after loading from storage", () => {
  const mem = new Map();
  const storage = { getItem: (k) => mem.get(k) ?? null, setItem: (k, v) => mem.set(k, v), removeItem: (k) => mem.delete(k) };
  const store = createSaveStore({ storage });
  const state = createState(ROOMS.clearing_01, propDefs);
  const story = createStory();
  assert.equal(store.isCurrent(makeSave(state, story)), false, "nothing saved yet");
  store.write(makeSave(state, story, 1));
  assert.equal(store.isCurrent(makeSave(state, story, 2)), true, "only the timestamp differs");
  story.apply({ met_melvin: true });
  assert.equal(store.isCurrent(makeSave(state, story)), false);
  store.write(makeSave(state, story));
  // a fresh page load reads the save and sees it as current
  const fresh = createSaveStore({ storage });
  assert.ok(fresh.read());
  assert.equal(fresh.isCurrent(makeSave(state, story, 99)), true);
  state.player.defeated = true;
  assert.equal(fresh.isCurrent(makeSave(state, story)), true, "nothing savable while defeated counts as nothing to lose");
  assert.ok(mem.has(saveKey("test")));
});

// ---- menus ----------------------------------------------------------------------------------
test("every control is listed: movement, attack keys, talk, choices, menu and quick save", () => {
  const text = controlsLines().join("\n");
  for (const must of ["Arrow keys", "Tankard Smack", "Beer Blast", "Foam Splash", "Dodge", "Shift", "E or Enter", "M (Esc also backs out of menus)", "F9", "Tab", "O", "F"]) assert.ok(text.includes(must), must);
  assert.ok(CONTROLS.every(([a, b]) => a && b));
});

test("title: Controls opens a keys screen and Back returns to the same menu", () => {
  const m = createTitleMenu({ campaigns: [{ id: "test", label: "Test Campaign", hasSave: true }], lastId: "test" });
  m.move(3);
  assert.equal(m.view().items[m.view().selected], "How to Play");
  assert.equal(m.pick(), null);
  const v = m.view();
  assert.equal(v.screen, "controls");
  assert.equal(v.lines.length, CONTROLS.length);
  assert.deepEqual(v.items, ["Back"]);
  assert.equal(m.pick(), null);
  assert.equal(m.view().screen, "main");
});

test("pause menu: resume, save, music / fullscreen / screen, controls and exit; exit always asks first", () => {
  const opts = { music: true, fullscreen: false, display: "auto" };
  const m = createPauseMenu({ getOptions: () => opts });
  m.open();
  assert.deepEqual(m.view().items, ["Resume", "Inventory", "Save Game", "Settings", "Controls", "Tutorials", "Exit to Main Menu"]);
  assert.equal(m.pick(0), "resume");
  m.open();
  assert.equal(m.pick(1), "inventory");
  m.open();
  assert.equal(m.pick(2), "save");
  m.setNotice("Game saved");
  assert.equal(m.view().heading, "Game saved");
  assert.equal(m.pick(3), null);
  assert.equal(m.view().screen, "settings");
  assert.deepEqual(m.view().items, ["Sound: On", "Fullscreen: Off", "Screen: Auto", "Vibration: On", "Music volume", "Game effects volume", "Back"]);
  assert.equal(m.pick(0), "music"); assert.equal(m.pick(1), "fullscreen"); assert.equal(m.pick(2), "display"); assert.equal(m.pick(3), "vibration");
  opts.music = false; opts.fullscreen = true; opts.display = "stretch";
  assert.deepEqual(m.view().items.slice(0, 3), ["Sound: Off", "Fullscreen: On", "Screen: Stretch to fill"]);
  m.back();
  assert.equal(m.view().screen, "main");
  assert.equal(m.view().selected, 3);
  opts.compass = true;
  m.pick();
  assert.equal(m.pick(4), "compass");
  opts.compass = false;
  assert.equal(m.view().items[4], "Compass: Off");
  m.pick(7);
  assert.equal(m.view().items[m.view().selected], "Settings");
  assert.equal(m.pick(5), "tutorials");
  assert.equal(m.pick(6), null);
  assert.equal(m.view().screen, "confirm-exit");
  m.back();
  // unsaved: a confirmation with three ways out
  assert.equal(m.pick(6), null);
  assert.equal(m.view().screen, "confirm-exit");
  assert.deepEqual(m.view().items, ["Save and exit", "Exit without saving", "Cancel"]);
  assert.equal(m.pick(0), "save-exit");
  assert.equal(m.pick(1), "exit");
  assert.equal(m.pick(2), null);
  assert.equal(m.view().screen, "main");
  assert.equal(m.view().selected, 6, "Cancel returns to Exit");
  // controls screen and Esc-style back
  m.pick(4);
  assert.equal(m.view().screen, "controls");
  m.back();
  assert.equal(m.view().screen, "main");
  assert.equal(m.view().selected, 4);
});

test("pause menu: the pilot-complete summary offers to keep exploring or leave", () => {
  const m = createPauseMenu();
  m.openSummary(["Quests completed: 4 of 4"]);
  const v = m.view();
  assert.equal(v.big, "Pilot Complete");
  assert.deepEqual(v.lines, ["Quests completed: 4 of 4"]);
  assert.deepEqual(v.items, ["Keep exploring", "Exit to Main Menu"]);
  assert.equal(m.pick(0), "resume");
  assert.equal(m.pick(1), null);
  m.back();
  assert.equal(m.view().screen, "summary");
  assert.equal(m.pick(1), null);
  assert.equal(m.view().screen, "confirm-exit");
  m.setNotice("Save failed");
  assert.equal(m.view().heading, "Save failed");
});

// ---- the new enemy kinds fight ---------------------------------------------------------------
import { step, snapshot } from "../src/sim/index.js";
for (const kind of ["chicken", "shambler", "rooster", "guardian"]) {
  test(`${kind}: notices Jim, chases, telegraphs, and can be beaten with the tankard`, () => {
    const def = ENEMIES[kind];
    const room = { id: "t", bounds: { minX: 0, minY: 0, maxX: 30, maxY: 30 }, playerStart: { x: 15, y: 15 }, props: [],
      enemies: [{ id: "e", kind, x: 15 + def.sight - 0.5, y: 15 }] };
    const s = createState(room, {});
    s.player.facing = { x: 1, y: 0 };
    const modes = new Set();
    let hurt = false;
    for (let i = 0; i < 600 && !(hurt && modes.has("attack")); i++) { step(s, { moveX: 0, moveY: 0, attack: false }, 1 / 60); modes.add(s.enemies[0].mode); hurt = s.player.hp < PLAYER_MAX_HP; }
    assert.ok(modes.has("chase") && modes.has("attack"), `${kind} modes: ${[...modes]}`);
    assert.ok(hurt, `${kind} hit Jim`);
    // and it goes down to enough swings
    const s2 = createState({ ...room, enemies: [{ id: "e", kind, x: 16.2, y: 15 }] }, {});
    s2.player.facing = { x: 1, y: 0 };
    for (let swings = 0; swings < Math.max(12, def.hp * 2) && s2.enemies[0].hp > 0; swings++) {
      for (let t = 0; t < 40; t++) step(s2, { moveX: 0, moveY: 0, attack: t === 0 }, 1 / 60);
      s2.player.x = 15; s2.player.y = 15; s2.enemies[0].x = 16.2; s2.enemies[0].y = 15; s2.player.hp = PLAYER_MAX_HP; s2.player.invuln = 0; // hold still for the test
    }
    assert.ok(s2.enemies[0].hp <= 0, `${kind} can be defeated (hp ${s2.enemies[0].hp})`);
    assert.equal(snapshot(s2).enemies[0].mode, "dead");
  });
}

import { dryObjective } from "../src/story/dryValley.js";
import { restoreVictories } from "../src/sim/state.js";

for (const choice of [0, 1]) test(`The Dry Valley plays through all eight chapters with Melvin's ${choice ? "private" : "public"} toast`, () => {
  const story = createStory(), chapters = new Set();
  const dialogue = createDialogue({ conversations, story });
  let room = ROOMS.dry_meadow;
  const hub = "schnitzelfritz_01";
  function track() { chapters.add(dryObjective(story, room.id).number); }
  function travel(to) {
    const exit = room.exits.find(z => z.to?.room === to);
    assert.ok(exit && story.matches(exit.when), `${room.id} to ${to}`);
    room = ROOMS[to];
    track();
  }
  function fight() {
    const state = createState(room, propDefs);
    state.enemies.forEach(e => { e.hp = 0; });
    assert.equal(evaluateTriggers(room.triggers, state.enemies, story), 1);
    const revisit = createState(room, propDefs);
    restoreVictories(revisit, story);
    assert.equal(revisit.enemies.length, 0);
    track();
  }
  function talk(name) {
    const id = "dry-" + name;
    assert.ok([...room.npcs, ...room.interactables, ...room.exits].some(n => n.dialogue === id));
    assert.ok(dialogue.open(id));
    const lines = [];
    for (let i = 0; i < 60 && dialogue.isOpen; i++) {
      dialogue.update(10);
      lines.push(dialogue.view().text);
      if (dialogue.choosing) dialogue.chooseIndex(choice);
      else dialogue.advance();
    }
    assert.equal(dialogue.isOpen, false);
    track();
    return lines.join(" ");
  }
  talk("fall"); talk("guide"); assert.equal(story.get("dry_guide"), false);
  fight(); talk("guide"); travel(hub);
  talk("pub"); assert.equal(story.get("dry_done"), false);
  talk("mayor"); talk("adviser"); travel("dry_farm");
  fight(); talk("water"); travel(hub); travel("dry_graves");
  fight(); talk("grave"); talk("memory"); travel(hub); talk("wizard");
  travel("dry_woods"); talk("cart"); fight(); talk("sign"); travel("dry_hollow");
  talk("rescue"); assert.equal(story.get("dry_key"), false);
  fight(); talk("rescue"); travel("dry_woods"); travel(hub); talk("mayor");
  assert.match(talk("pub"), choice ? /Just Melvin/ : /Keeper of the Valley Waters/);
  assert.deepEqual([...chapters], [1,2,3,4,5,6,7,8]);
  assert.ok(story.matches({ dry_done: true, dry_key: true, mug_tier: 4 }));
});

test("Guardian marks the ground before striking and shortens its interval at half health", () => {
  const s = createState(ROOMS.dry_hollow, propDefs);
  s.player.x = 10;
  const tick = () => step(s, { moveX: 0, moveY: 0 }, 1 / 60);
  for (let i = 0; i < 60; i++) tick();
  assert.equal(s.hazards.length, 1);
  assert.ok(s.hazards[0].delay > s.hazards[0].t);
  const boss = s.enemies[0], interval = boss.rootTimer;
  boss.hp = boss.maxHp / 2;
  boss.rootTimer = 1;
  tick();
  assert.ok(boss.rootTimer < interval);
  assert.equal(s.player.hp, PLAYER_MAX_HP);
});
