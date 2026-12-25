import { ledgerCue } from "../src/story/ledgerCompass.js";
import { stepWaves, WAVE_DELAY, wavesCleared } from "../src/sim/waves.js";
import { spawnDrops } from "../src/sim/pickups.js";
import { settlePayments } from "../src/sim/market.js";
import { worldMap } from "../src/ui/maps.js";
import { checkpointBattle, installMechanisms, tickMechanisms, useDevice } from "../src/sim/mechanisms.js";
import { memoryBeat, memoryEnd } from "../src/render/melvinMemory.js";
import test from "node:test";
import assert from "node:assert/strict";
import { createState, step, indexDefs, activeColliders } from "../src/sim/index.js";
import { resolveCircleAabb } from "../src/sim/collision.js";
import { readFileSync } from "node:fs";

const json = (f) => JSON.parse(readFileSync(new URL(`../${f}`, import.meta.url), "utf8"));
const propDefs = {
  ...indexDefs(json("assets/props/manifest.json"), "props", "./assets"),
  ...indexDefs(json("assets/buildings/manifest.json"), "buildings", "./assets")
};
import { companyRooms, START } from "../src/data/company.js";
import { createStory } from "../src/story/story.js";
import { createDialogue } from "../src/dialogue/dialogue.js";
import { createCompany, companyObjective, exchanges, eligibleExchanges } from "../src/story/company.js";
import { evaluateTriggers } from "../src/story/triggers.js";
import { stepParty } from "../src/sim/party.js";
import { restoreVictories, restoreState, respawn } from "../src/sim/state.js";
import { makeSave, makeTransitionSave, sanitizeSave } from "../src/save/save.js";
import { findInteractable, inZone } from "../src/sim/index.js";

function visit(id, story, save, paginate) {
  const state = createState(companyRooms[id], propDefs),
    conversations = {};
  if (save) {
    const data = sanitizeSave(save, state.room, 5);
    story.load(data.story);
    restoreState(state, data);
  }
  restoreVictories(state, story);
  const dialogue = createDialogue({ conversations, story, paginate });
  const stage = {
    memory(t) { return t >= memoryEnd; },
    sound() {},
    pose() {},
    cue() {},
    end() {}
  };
  const director = createCompany({ state, story, dialogue, conversations, stage, paginate, notify() {} });
  function advance() {
    dialogue.update(60);
    director.advance();
    director.update(director.remembering ? memoryEnd : 0.05);
  }
  function move(x, y) {
    Object.assign(state.player, { x, y });
    director.update(0.05);
  }
  function hear(key) {
    director.update(0.05);
    for (let i = 0; i < 40 && dialogue.isOpen && !story.get("co_" + key); i++) advance();
    assert.equal(story.get("co_" + key), true, key);
  }
  function win() {
    for (const e of state.enemies) e.hp = 0;
    for (let n = state.waves.next; n < state.waves.list.length; n++) {
      assert.equal(evaluateTriggers(state.room.triggers, state.enemies, story, wavesCleared(state)), 0);
      for (let i = 0; i <= WAVE_DELAY; i++) stepWaves(state);
      for (const e of state.enemies) e.hp = 0;
    }
    assert.equal(evaluateTriggers(state.room.triggers, state.enemies, story, wavesCleared(state)), 1);
    restoreVictories(state, story);
  }
  return { state, stage, dialogue, director, advance, move, hear, win };
}

test("the screenplay resumes on the saved line, recruits once and ends at the farm handoff", () => {
  const story = createStory();
  let run = visit(START, story);
  run.director.update(0.1);
  assert.equal(run.state.enemies.length, 0);
  run.advance();
  run = visit(START, story, makeSave(run.state, story));
  run.director.update(0.1);
  assert.equal(run.dialogue.view().index, 1);
  run.hear("pint");
  run.hear("wake");
  run.move(16, 16);
  run.hear("chicken");
  assert.equal(run.state.enemies.length, 1);
  run.win();
  run.hear("gravy");
  run.move(17, 12);
  run.hear("leaf");
  run.hear("affliction");
  assert.equal(run.state.party.length, 1);
  assert.ok(
    !run.state.colliders.some((box) => resolveCircleAabb({ ...run.state.player }, run.state.player.radius, box))
  );
  run = visit("dry_crossing", story);
  for (let i = 0; i < 6; i++) run.director.update(8);
  assert.equal(run.state.enemies.length, 0);
  assert.equal(run.dialogue.view().index, 0);
  run.hear("walk");
  assert.equal(run.state.enemies.length, 2);
  run.win();
  run.hear("assist");
  run = visit("dry_village", story);
  run.move(36, 27);
  assert.equal(run.dialogue.isOpen, false);
  run.move(14, 16);
  run.hear("tap");
  run = visit("dry_tap", story);
  run.move(12, 8);
  run.hear("publican");
  run = visit("dry_village", story);
  assert.equal(companyObjective(story, "dry_village").title, "MAIN · Find Nell");
  run.move(36, 27);
  run.hear("pies");
  run.hear("friends");
  assert.equal(run.state.party.length, 2);
  run = visit("dry_office", story);
  run.move(12, 8);
  run.hear("business");
  assert.equal(companyObjective(story, "dry_village").title, "MAIN · Find Nell and the six");
  for (const [room, x, y] of [
    [START, 19, 11],
    ["dry_village", 38, 27],
    ["dry_office", 12, 8],
    ["dry_crossing", 16, 9]
  ]) {
    run = visit(room, story);
    run.move(x, y);
    assert.deepEqual(
      run.state.party.map((c) => c.id),
      ["melvin", "pants"]
    );
    assert.equal(run.director.active, false);
    assert.equal(run.state.enemies.length, 0);
  }
});

const joined = {
  co_affliction: true,
  co_friends: true,
  co_business: true,
  co_tap: true,
  co_publican: true,
  co_pies: true
};
test("both party members engage independently without stealing kills or blocking Jim", () => {
  const { state } = visit("dry_fields", createStory(joined));
  state.enemies = state.enemies.slice(0, 2);
  state.waves.list = [];
  const [a, b] = state.party;
  state.enemies.forEach((e, i) => Object.assign(e, { x: i ? b.x : a.x, y: a.y + 0.6 }));
  for (let i = 0; i < 200; i++) stepParty(state, 1 / 60);
  assert.deepEqual(
    state.enemies.map((e) => e.hp),
    [1, 1]
  );
  assert.equal(state.events.filter((e) => e.type === "hit").length, 2);
  assert.ok(state.party.every((c) => !("hp" in c)));
  state.enemies = [];
  for (let i = 0; i < 160; i++) {
    step(state, { moveX: 1, moveY: 0 }, 1 / 60);
    for (const c of state.party)
      assert.ok(!activeColliders(state).some((box) => resolveCircleAabb({ ...c }, 0.24, box)));
  }
  assert.ok(state.party.every((c) => c.x > 8 && c.x < state.player.x));
});

test("optional conversations wait through combat and menus, then play once with cooldowns", () => {
  const story = createStory(joined),
    { state, director, dialogue, hear } = visit("dry_village", story);
  state.player.vx = 1;
  state.enemies = [{ hp: 1 }];
  director.update(50);
  assert.ok(!dialogue.isOpen);
  state.enemies = [];
  director.update(50, true);
  assert.ok(!dialogue.isOpen);
  const local = eligibleExchanges("dry_village", story);
  assert.ok(local.includes("last_words"));
  for (const id of local) {
    director.update(2);
    assert.ok(!dialogue.isOpen);
    director.update(18);
    assert.ok(dialogue.isOpen);
    dialogue.update(90);
    director.update(90);
    assert.equal(dialogue.view().index, 0);
    hear(id);
    assert.equal(story.get("co_" + id), true);
  }
  director.update(80);
  assert.ok(!dialogue.isOpen);
});
test("Jim can walk from each Company room start to every conversation, clue and exit once gates open", () => {
  for (const id of Object.keys(companyRooms)) {
    const room = companyRooms[id],
      state = createState(room, propDefs);
    const points = room.interactables;
    const missing = new Set(points.map((p) => p.dialogue));
    const exits = room.exits.filter((z) => z.to);
    const pending = new Set(exits.map((z) => z.id));
    const queue = [room.playerStart],
      seen = new Set();
    const { maxX, maxY } = room.bounds;
    for (const { x, y } of queue) {
      const key = x + y * 2 * maxX;
      if (seen.has(key) || x <= 0 || y <= 0 || x >= maxX || y >= maxY) continue;
      seen.add(key);
      if (state.colliders.some((c) => resolveCircleAabb({ x, y }, state.player.radius, c))) continue;
      for (const z of exits) if (inZone({ x, y }, z)) pending.delete(z.id);
      for (const p of points)
        if (missing.has(p.dialogue) && Math.hypot(x - p.x, y - p.y) < 2) {
          Object.assign(state.player, { x, y, facing: { x: Math.sign(p.x - x), y: Math.sign(p.y - y) } });
          missing.delete(findInteractable(state)?.target.dialogue);
        }
      queue.push({ x: x + 0.5, y }, { x: x - 0.5, y }, { x, y: y + 0.5 }, { x, y: y - 0.5 });
    }
    assert.deepEqual([...missing, ...pending], [], id);
  }
});

test("the party rounds a solid corner and regroups on the far side", () => {
  const { state } = visit("dry_fields", createStory({ ...joined, co_fields_clear: true }));
  state.colliders = [{ x: 6, y: 11, w: 2, h: 4 }];
  for (const [moveX, moveY, ticks] of [
    [0, -1, 36],
    [1, 0, 70],
    [0, 1, 36],
    [0, 0, 30]
  ]) {
    for (let i = 0; i < ticks; i++) {
      step(state, { moveX, moveY }, 1 / 60);
      for (const c of state.party) {
        assert.ok(!resolveCircleAabb({ ...c }, 0.24, state.colliders[0]), c.id);
      }
    }
  }
  assert.ok(state.party.every((c) => c.x > 7 && Math.hypot(c.x - state.player.x, c.y - state.player.y) < 3));
});

test("every Company transition has a safe return route and a clear landing", () => {
  for (const room of Object.values(companyRooms)) {
    const destinations = [...room.exits.map((e) => e.to), ...room.interactables.map((e) => e.door || e.device?.to)].filter(Boolean);
    for (const to of destinations) {
      const other = companyRooms[to.room],
        dest = createState(other, propDefs);
      assert.ok(
        (["wild_gate","wild_halls"].includes(room.id) && to.room === "dry_arrival" && to.set?.wild_crossed) ||
        other.exits.some((e) => e.to?.room === room.id) || other.interactables.some((i) => i.door?.room === room.id),
        room.id
      );
      assert.ok(!other.exits.some((e) => inZone(to, e)), room.id);
      assert.ok(!dest.colliders.some((b) => resolveCircleAabb({ ...to }, dest.player.radius, b)), room.id);
    }
  }
});

test("Melvin's introduction resumes old search lines and new banter without shifting twice", () => {
  const flags = { co_pint: true, co_wake: true, co_chicken: true, co_first: true, co_gravy: true };
  for (const [line_leaf, expected] of [[6, "OHOHOHO! You're dead!"], [15, "What year is it?"]]) {
    const story = createStory({ ...flags, line_leaf });
    const run = visit(START, story);
    run.move(17, 12);
    run.dialogue.update(60);
    assert.equal(run.dialogue.view().text, expected);
    run.advance();
    run.dialogue.update(60);
    const next = run.dialogue.view().text;
    const resumed = visit(START, createStory(), makeSave(run.state, story));
    resumed.director.update(0.1);
    resumed.dialogue.update(60);
    assert.equal(resumed.dialogue.view().text, next);
    resumed.hear("leaf");
  }
});

test("saves from before the extra jokes keep their place in both introductions", () => {
  const meadow = visit(START, createStory({
    co_pint: true, co_wake: true, co_chicken: true, co_first: true, co_gravy: true,
    leaf_banter: true, line_leaf: 12
  }));
  meadow.move(17, 12);
  meadow.dialogue.update(60);
  assert.match(meadow.dialogue.view().text, /^If you've quite finished/);
  const village = visit("dry_village", createStory({ co_tap: true, co_publican: true, line_pies: 17 }));
  village.move(36, 27);
  village.dialogue.update(60);
  assert.equal(village.dialogue.view().text, "Well, the name checks out.");
});

test("road talk follows the party, the region and what they have learned", () => {
  const available = new Set();
  assert.deepEqual(eligibleExchanges("dry_village", createStory()), []);
  const duo = { co_affliction: true, co_assist: true };
  const phases = [duo, { ...duo, co_publican: true }, { ...joined, co_business: false },
    joined, { ...joined, co_knocking: true }];
  for (const phase of phases) {
    const story = createStory(phase);
    for (const room of ["dry_village", "dry_arrival", "dry_crossing", "dry_orchard", "dry_fields"]) {
      for (const id of eligibleExchanges(room, story)) available.add(id);
    }
  }
  assert.equal(new Set(exchanges).size, exchanges.length);
  assert.deepEqual(available, new Set(exchanges));
  assert.equal(eligibleExchanges("dry_village", createStory(duo))[0], "directions");
  assert.equal(eligibleExchanges("dry_village", createStory(phases[1]))[0], "scent");
  assert.equal(eligibleExchanges("dry_village", createStory(phases[2]))[0], "appointment");
  assert.equal(eligibleExchanges("dry_orchard", createStory(duo))[0], "beds");
  assert.equal(eligibleExchanges("dry_fields", createStory(phases[4]))[0], "answer");
});

test("the farm reply waits for combat recovery, resumes mid-scene and plays once", () => {
  const story = createStory(joined);
  let run = visit("dry_fields", story);
  run.director.update(1);
  assert.equal(run.dialogue.isOpen, false);
  run.win();
  run.state.player.attack = { kind: "tankard" };
  run.director.update(1);
  assert.equal(run.dialogue.isOpen, false);
  run.state.player.attack = null;
  run.director.update(1);
  assert.ok(run.dialogue.isOpen);
  for (let i = 0; i < 9; i++) run.advance();
  run = visit("dry_fields", story, makeSave(run.state, story));
  run.director.update(0.1);
  assert.equal(run.dialogue.view().index, 9);
  run.hear("knocking");
  assert.match(companyObjective(story, "dry_fields").task, /answered/);
  run = visit("dry_fields", story);
  run.director.update(1);
  assert.equal(run.dialogue.isOpen, false);
});

test("an unfinished walking exchange survives a save and makes way for story scenes", () => {
  const story = createStory({ co_affliction: true, co_assist: true });
  let run = visit("dry_village", story);
  run.state.player.vx = 1;
  run.director.update(3);
  run.advance();
  assert.equal(story.get("line_directions"), 1);
  run = visit("dry_village", story, makeSave(run.state, story));
  run.director.update(18, false, true);
  assert.ok(!run.dialogue.isOpen);
  run.director.update(0.1);
  run.dialogue.update(60);
  assert.match(run.dialogue.view().text, /jogged your memory/);
  run.hear("directions");
  run.move(14, 16);
  run.hear("tap");
  assert.ok(story.get("co_directions"));
});

test("an older save at the tavern exit retains the step joke", () => {
  const run = visit("dry_tap", createStory({ co_affliction: true, line_publican: 12 }));
  run.move(12, 8);
  run.dialogue.update(30);
  assert.match(run.dialogue.view().text, /Mind the step/);
});

test("portrait page breaks keep the same cue and resume at the saved source line", () => {
  const split = (text, speaker) => speaker === "Jim" && text.startsWith("Now THAT")
    ? [text.slice(0, 8), text.slice(8)] : [text];
  const story = createStory();
  const run = visit(START, story, null, split);
  const cues = [];
  run.stage.cue = (scene, beat) => cues.push([scene, beat]);
  run.director.update(0.1);
  run.advance();
  assert.equal(story.get("line_pint"), 0);
  assert.deepEqual(cues, [["pint", 0]]);
  run.advance();
  assert.equal(story.get("line_pint"), 1);
  const resumed = visit(START, createStory(), makeSave(run.state, story), split);
  resumed.director.update(0.1);
  resumed.dialogue.update(60);
  assert.equal(resumed.dialogue.view().index, 2);
  assert.match(resumed.dialogue.view().text, /^Another evening/);
});

test("walking and dodging stop at sign edges, props, villagers and waiting companions", () => {
  for (const [room, x, y, dialogue] of [
    [START, 19.7, 5, "dry-north-sign"],
    [START, 19, 11.25],
    [START, 20.85, 18.8],
    ["dry_village", 30, 16],
    ["dry_village", 38, 27],
    ["dry_village", 10.1, 7],
    ["dry_village", 37, 17.75, "company-lane"]
  ]) {
    const state = createState(companyRooms[room], propDefs);
    state.enemies = [];
    Object.assign(state.player, { x, y: y + 1.25 });
    for (let i = 0; i < 35; i++) step(state, { moveX: 0, moveY: -1, dodge: i === 0 }, 1 / 60);
    assert.ok(Math.abs(state.player.y - y - state.player.radius) < 1e-6, room + " at " + x);
    if (dialogue) assert.equal(findInteractable(state)?.target.dialogue, dialogue);
  }
});

test("recruits release their former positions on load and step aside when approached", () => {
  for (const [room, id, x, y] of [[START, "melvin", 19, 11.25], ["dry_village", "pants", 38, 27]]) {
    const story = createStory(joined);
    const initial = createState(companyRooms[room], propDefs);
    Object.assign(initial.player, { x, y });
    const { state } = visit(room, story, makeSave(initial, story));
    assert.ok(!state.colliders.some(b => b.id === "npc:" + id));
    assert.deepEqual([state.player.x, state.player.y], [x, y]);
    const c = state.party.find(n => n.id === id);
    Object.assign(state.player, { x: 15, y: 18 });
    Object.assign(c, { x: 16, y: 18 });
    state.enemies = [];
    for (let i = 0; i < 20; i++) {
      step(state, { moveX: 1, moveY: 0 }, 1 / 60);
      assert.ok(Math.hypot(c.x - state.player.x, c.y - state.player.y) >= 0.79);
    }
    assert.ok(state.player.x > 16.9);
  }
});

test("company pickups have a full player footprint clear of props and barriers", () => {
  for (const room of Object.values(companyRooms)) {
    const state = createState(room, propDefs);
    for (const item of room.pickups || []) {
      for (const box of activeColliders(state)) {
        assert.ok(!resolveCircleAabb({ ...item }, state.player.radius, box), room.id + " " + item.id);
      }
    }
  }
});

test("Bridge Road holds the last page of Jim's question through the memory and waits for Melvin's reply", () => {
  const story = createStory({ co_affliction: true, line_walk: 6 });
  const split = text => text.startsWith("How did") ? ["How did", "you die, anyway?"] : [text];
  const { state, director, dialogue, advance } = visit("dry_crossing", story, null, split);
  director.update(0.1);
  advance();
  assert.equal(director.remembering, false);
  dialogue.update(1);
  assert.equal(dialogue.view().text, "you die, anyway?");
  assert.equal(director.advance(), "memory");
  director.update(3);
  assert.equal(director.advance(), "idle");
  director.update(8, true);
  assert.equal(director.remembering, true);
  assert.equal(state.enemies.length, 0);
  const replay = visit("dry_crossing", createStory(), makeSave(state, story));
  replay.director.update(0.1);
  replay.dialogue.update(1);
  assert.equal(replay.dialogue.view().text, "How did you die, anyway?");
  director.update(memoryEnd - 3);
  assert.equal(director.remembering, false);
  assert.equal(dialogue.view().text, "");
  dialogue.update(1);
  assert.equal(dialogue.view().speaker, "Melvin");
  assert.equal(dialogue.view().text, "A keg fell on me. I'd rather not elaborate.");
  assert.equal(state.enemies.length, 0);
  advance();
  dialogue.update(2);
  assert.equal(dialogue.view().text, "A keg, was it? Maybe you don't want a beer, so.");
  assert.equal(state.enemies.length, 0);
  const resumed = visit("dry_crossing", createStory(), makeSave(state, story));
  resumed.director.update(0.05);
  resumed.dialogue.update(2);
  assert.equal(resumed.dialogue.view().text, dialogue.view().text);
  while (dialogue.view().hasMore) advance();
  dialogue.update(2);
  assert.match(dialogue.view().text, /What'll you have/);
  assert.equal(state.enemies.length, 0);
  advance();
  assert.equal(story.get("co_walk"), true);
  assert.equal(state.enemies.length, 2);
});

test("Melvin finishes the toast before the keg interrupts his next sentence and the pint lands", () => {
  const toast = memoryBeat(4.16, 4);
  assert.equal(toast.page.speaker, "Melvin");
  assert.equal(toast.page.text, "Oh, I do love the Shamrock Brew at the Dry Tap!");
  assert.deepEqual(memoryBeat(6.14, 6).page, toast.page);
  const speech = memoryBeat(9.46, 9.4);
  assert.match(speech.page.text, /Shamrock Brew at the Dry Tap/);
  assert.match(speech.page.text, /happy in all my li—$/);
  assert.equal(speech.fall, 0);
  const falling = memoryBeat(9.53, 9.46);
  assert.ok(falling.fall > 0 && falling.fall < 1);
  assert.deepEqual(falling.sounds, []);
  const hit = memoryBeat(9.56, 9.53);
  assert.equal(hit.fall, 1);
  assert.deepEqual(hit.sounds, ["thump"]);
  assert.equal(hit.page.open, false);
  assert.deepEqual(memoryBeat(10.3, 9.56).sounds, ["clink"]);
  assert.equal(memoryBeat(11.3, 10.3).page.open, false);
  for (const t of [11.4, 12.4, 13.3]) {
    const ow = memoryBeat(t, t - 0.1);
    assert.equal(ow.page.speaker, "Melvin");
    assert.equal(ow.page.text, "Oww.");
    assert.deepEqual(ow.sounds, []);
  }
  assert.equal(memoryBeat(14.2, 13.3).page.open, false);
});

test("the flashback cues fire once even when a frame spans the entire keg drop", () => {
  for (const fps of [12, 30, 60, 120]) {
    const sounds = [];
    for (let frame = 1; frame <= memoryEnd * fps; frame++) {
      sounds.push(...memoryBeat(frame / fps, (frame - 1) / fps).sounds);
    }
    assert.deepEqual(sounds, ["thought", "thump", "clink"]);
  }
});


function converse(room, story, id, choice) {
  const dialogue = createDialogue({ conversations: room.conversations, story });
  assert.ok(dialogue.open(id));
  while (dialogue.isOpen) {
    dialogue.update(60);
    if (dialogue.choosing) {
      assert.ok(Number.isInteger(choice));
      dialogue.chooseIndex(choice);
    } else dialogue.advance();
  }
}

test("orchard loop opens after Melvin and the hens, preserves the bridge encounter and cache", () => {
  const story = createStory({ co_pint:true, co_wake:true, co_chicken:true, co_leaf:true,
    co_first:true, co_gravy:true, visited_dry_orchard:true });
  const west = companyRooms.dry_arrival.exits.find(e => e.id === "west");
  assert.ok(!story.matches(west.when));
  story.apply({co_affliction:true});
  assert.ok(story.matches(west.when));
  const meadow = visit(START, story);
  meadow.move(8,11);
  meadow.hear("orchard_hint");
  const garden = visit("dry_orchard", story);
  installMechanisms(garden.state,story);
  const activate = (s,id) => useDevice(s,story,s.interactables.find(i => i.id === id));
  activate(garden.state,"latch");
  activate(garden.state,"cache");
  assert.equal(story.get("orchard_gate"),false);
  assert.equal(story.get("orchard_cache"),false);
  assert.equal(worldMap(story,"dry_crossing").roads.length,0);
  garden.win();
  activate(garden.state,"cache");
  activate(garden.state,"latch");
  const back = visit("dry_orchard",story,makeSave(garden.state,story));
  installMechanisms(back.state,story);
  assert.ok(back.state.opened.has("orchard_cache"));
  assert.equal(activate(back.state,"cache"),"Already collected");
  assert.equal(story.get("hops"),1);
  assert.equal(back.state.enemies.length,0);
  assert.equal(worldMap(story,"dry_crossing").roads.length,1);
  const road = visit("dry_crossing",story);
  const north = road.state.room.exits.find(e => e.id === "north");
  road.move(3,11);
  road.hear("walk");
  assert.ok(!story.matches(north.when));
  road.win();
  road.hear("assist");
  assert.ok(story.matches(north.when));
});

test("cart can be pried or broken, pays once and adds one exchange at the pub", () => {
  for (const pry of [true,false]) {
    const story = createStory({co_walk:true,co_help:true,co_assist:true});
    const {state} = visit("dry_crossing",story);
    installMechanisms(state,story);
    const read = () => converse(state.room,story,"cart");
    read();
    assert.equal(story.get("cart_note"),false);
    if (pry) useDevice(state,story,state.interactables.find(i => i.id === "cargo"));
    else state.targets.find(t => t.id === "cargo").hp = 0;
    tickMechanisms(state,story);
    assert.ok(!state.interactables.some(i => i.id === "cargo"));
    read();
    const restored = visit("dry_crossing",story,makeSave(state,story));
    assert.ok(restored.state.gates.find(g => g.id === "cargo").open);
    read();
    assert.equal(story.get("hops"),2);
    assert.equal(story.get("water"),2);
    const pub = visit("dry_tap",story);
    pub.move(12,8);
    pub.hear("publican");
    pub.hear("delivery");
    const again = visit("dry_tap",story);
    again.move(12,8);
    assert.ok(!again.dialogue.isOpen);
  }
});

test("Kit accepts a return after declining and pays the agreed reward once across saves", () => {
  for (const choice of [0,1]) {
    const story = createStory({co_assist:true,co_affliction:true,co_walk:true,co_first:true,co_chicken:true});
    const village = visit("dry_village",story);
    const objective = () => companyObjective(story,"dry_village").text;
    const task = objective();
    const talk = i => converse(village.state.room,story,"garden_farmer",i);
    talk(2);
    village.director.update(.1);
    assert.equal(village.state.enemies.length,0);
    assert.equal(story.get("farm_help"),false);
    talk(choice);
    village.director.update(.1);
    assert.equal(village.state.enemies.length,2);
    assert.equal(objective(),task);
    village.win();
    const back = visit("dry_village",story,makeSave(village.state,story));
    assert.equal(back.state.enemies.length,0);
    talk();
    talk();
    assert.equal(story.get("garden_pretzels"),choice ? false : 2);
    assert.equal(story.get("garden_foam"),choice ? 2 : false);
    assert.equal(objective(),task);
  }
});

test("the farm and Timber Road lead to the dispatch ledger without any side quest", () => {
  const story = createStory(joined);
  const farms = visit("dry_fields",story);
  farms.state.player.inventory.backpack.fill({itemId:"hops",qty:10});
  farms.win();
  farms.hear("knocking");
  const woods = visit("dry_forest",story);
  woods.state.player.inventory = farms.state.player.inventory;
  const before = companyObjective(story,"dry_forest");
  assert.match(before.title,/MAIN.*Nell.*six/);
  assert.match(before.text,/fork/);
  assert.deepEqual(before.sides,[]);
  converse(woods.state.room,story,"forest-fork");
  const resumed = createStory();
  visit("dry_forest",resumed,makeSave(woods.state,story));
  assert.equal(resumed.get("nell_trail"),true);
  const objective = companyObjective(resumed,"dry_village");
  assert.equal(objective.task,"Search Root Cellar for Nell’s dispatch ledger.");
  assert.match(objective.why,/last run/);
  assert.match(objective.clues.at(-1),/Timber Road/);
  assert.match(companyObjective(resumed,"dry_forest").text,/cellar stairs/);
  for (const key of ["cart_note","farm_help","root_drain","root_done","root_apron"]) assert.equal(resumed.get(key),false);
  const older = createStory({co_knocking:true,root_done:true});
  assert.match(companyObjective(older,"dry_forest").text,/hoist/);
  assert.match(companyObjective(older,"dry_vault").local,/hoist/i);
  assert.equal(older.get("nell_trail"),false);
});

test("the publican remembers a deferred or saved lead without paying for the same docket again", () => {
  for (const [i,flag,goal,other,reply] of [
    [0,"cart_route","forest_load","orchard_cache",/staves/],
    [1,"cart_cache","orchard_cache","forest_load",/pretzel/]
  ]) {
    const story = createStory({...joined,cart_open:true,cart_note:true,co_delivery:true,hops:2,water:2});
    const pub = visit("dry_tap",story);
    function ask(run) {
      const bar = run.state.interactables.find(o => o.id==="delivery_followup");
      assert.ok(run.dialogue.open(bar.dialogue,bar.name));
      run.dialogue.update(60);
    }
    ask(pub);
    assert.equal(pub.dialogue.chooseIndex(2),"chose");
    pub.dialogue.close();
    assert.equal(story.get(flag),false);
    const main = companyObjective(story,"dry_village").text;
    ask(pub);
    assert.equal(pub.dialogue.chooseIndex(i),"chose");
    const again = visit("dry_tap",story,makeSave(pub.state,story));
    assert.equal(story.get(flag),true);
    assert.equal(story.get(i ? "cart_route":"cart_cache"),false);
    assert.equal(companyObjective(story,"dry_village").text,main);
    story.apply({[other]:true});
    assert.equal(companyObjective(story,"dry_tap").sides[0].done,false);
    story.apply({[goal]:true});
    assert.equal(companyObjective(story,"dry_tap").sides[0].done,true);
    ask(again);
    assert.match(again.dialogue.view().text,reply);
    assert.ok(!again.dialogue.choosing);
    while (again.dialogue.isOpen) again.advance();
    assert.equal(story.get("cart_reported"),true);
    ask(again);
    assert.equal(again.dialogue.view().speaker,"Publican");
    converse(companyRooms.dry_crossing,story,"cart");
    assert.equal(story.get("hops"),2);
    assert.equal(story.get("water"),2);
  }
});

test("the journal tracks Kit only after acceptance and carries unpaid gifts across a full-pack reload", () => {
  const story = createStory({...joined,cart_note:true,co_delivery:true});
  const village = visit("dry_village",story);
  const quest = () => companyObjective(story,"dry_village");
  const main = quest().text;
  const talk = i => converse(village.state.room,story,"garden_farmer",i);
  talk(2);
  assert.equal(quest().sides.length,1);
  talk(1);
  village.director.update(.1);
  assert.match(quest().sides[1].text,/foam refills/);
  village.win();
  assert.match(quest().sides[1].text,/Return to Kit/);
  village.state.player.inventory.backpack.fill({itemId:"hops",qty:10});
  talk();
  const reload = visit("dry_village",story,makeSave(village.state,story));
  assert.equal(reload.state.enemies.length,0);
  assert.match(quest().sides[1].text,/pending/);
  talk();
  assert.equal(story.get("garden_foam"),2);
  assert.equal(quest().text,main);
});

test("cellar marks point to the vault without the fingerpost and only the last ledger page commits", () => {
  const story = createStory({ ...joined, co_knocking: true });
  const vault = companyRooms.dry_vault;
  converse(companyRooms.dry_root, story, "root-board");
  assert.ok(story.matches({ root_plan: true, nell_marks: true, nell_trail: false }));
  const quest = () => companyObjective(story, "dry_forest");
  assert.match(quest().task, /dispatch ledger/);
  assert.match(quest().clues.at(-1), /chalk/);
  converse(companyRooms.dry_survey, story, "survey-roll");
  assert.equal(quest().clues.filter(c => c.includes("chalk")).length, 1);
  converse(vault, story, "dispatch");
  assert.equal(story.get("nell_ledger"), false);
  story.apply({ root_done: true });
  const d = createDialogue({ conversations: vault.conversations, story });
  assert.ok(d.open("dispatch"));
  while (d.isOpen) {
    assert.equal(story.get("nell_ledger"), false);
    assert.doesNotMatch(quest().task, /receiving dock/);
    d.update(60);
    d.advance();
  }
  assert.ok(story.get("nell_ledger"));
  assert.match(quest().task, /receiving dock.*east freight gate/i);
  assert.match(quest().clues.at(-1), /beneath the old brewery/);
  const before = story.snapshot();
  converse(companyRooms.dry_forest, story, "forest-fork");
  converse(vault, story, "dispatch");
  assert.deepEqual(story.snapshot(), before);
});

test("pre-ledger hoist saves recover protected evidence with full bags, optional loot and side tasks intact", () => {
  for (const claimed of [false, true]) {
    const story = createStory({ ...joined, co_knocking: true, root_done: true, root_key: true,
      got_root_cache_0: true, root_apron: claimed, cart_note: true, farm_help: true });
    const vault = companyRooms.dry_vault;
    const old = createState(vault, propDefs);
    const inv = old.player.inventory;
    inv.keyItems.push("root_stores_key", "root_guardian_key");
    inv.backpack.fill({ itemId: "hops", qty: 10 });
    if (claimed) inv.backpack[0] = { itemId: "cellar_apron", qty: 1 };
    const run = visit(vault.id, story, makeSave(old, story));
    assert.equal(run.state.enemies.length, 0);
    assert.equal(story.get("nell_ledger"), false);
    assert.match(companyObjective(story, vault.id).local, /ledger/i);
    converse(vault, story, "dispatch");
    const restored = createStory();
    const loaded = visit(vault.id, restored, makeSave(run.state, story));
    assert.deepEqual(loaded.state.player.inventory, inv);
    assert.ok(restored.matches({ root_done: true, root_apron: claimed, got_root_cache_0: true, nell_ledger: true }));
    assert.ok(restored.matches(vault.exits.find(z => z.id === "north").when));
    const quest = companyObjective(restored, "dry_village");
    assert.equal(quest.sides.length, 2);
    assert.match(quest.task, /old brewery/);
    assert.equal(quest.clues.filter(c => c.includes("Dispatch ledger")).length, 1);
  }
});

test("Jim tells the Dry Tap his route before the publican responds, with the same saved Nell indices", () => {
  for (const wild_crossed of [false, true]) {
    const story = createStory({ wild_crossed, co_affliction:true, line_publican:6 });
    const run = visit("dry_tap", story);
    run.move(12,8);
    const heard = [];
    while (run.dialogue.isOpen) {
      run.dialogue.update(60);
      heard.push(run.dialogue.view().text);
      run.advance();
    }
    assert.match(heard[0], wild_crossed ? /pint.*labyrinth.*valley/ : /floor/);
    assert.match(heard.join(" "), /Nell.*Eastern Lane/);
    if (wild_crossed) assert.doesNotMatch(heard.join(" "), /floor|attached/);
    assert.ok(story.get("co_publican"));
    run.move(12,8);
    assert.ok(!run.dialogue.isOpen);
    const mid = visit("dry_tap",createStory({wild_crossed, line_publican:13, nell_intro:true}));
    mid.move(12,8);
    mid.dialogue.update(60);
    assert.match(mid.dialogue.view().text,/Nell/);
  }
});

function crossArea(state, story, id) {
  const to = state.room.exits.find(exit => exit.to?.room === id).to;
  const enemies = checkpointBattle(state, story, companyRooms[id]);
  return visit(id, story, { ...makeTransitionSave(state, story, to), enemies }).state;
}

const post = s => s.enemies.filter(e => e.ordinary).map(e => [e.x, e.y]);
const roadDone = { co_walk:true, co_help:true, co_assist:true, co_affliction:true };
const woodsDone = { co_knocking:true, forest_camp:true, forest_trail:true, forest_road:true, forest_carts:true };

test("ordinary patrols rotate only across visits and stay away from entrances, controls and solid ground", () => {
  for (const id of ["dry_crossing", "dry_forest"]) {
    const story = createStory({ ...roadDone, ...woodsDone, orchard_gate:true, root_done:true });
    const room = companyRooms[id];
    for (const entry of room.exits) {
      let s = visit(entry.to.room, story).state;
      for (let i = 0; i < room.ordinary.posts.length * 2; i++) {
        s = crossArea(s, story, id);
        const expected = room.ordinary.posts[i % room.ordinary.posts.length];
        assert.deepEqual(post(s), expected, id + " from " + entry.to.room);
        assert.equal(s.enemies.length, 2);
        for (const e of s.enemies) {
          assert.ok(!activeColliders(s).some(c => resolveCircleAabb({...e}, e.radius, c)));
          for (const p of [...Object.values(room.spawns), ...room.interactables, s.player])
            assert.ok(Math.hypot(e.x - p.x, e.y - p.y) > 6);
        }
        for (let n = 0; n < 90; n++) step(s, {moveX:0,moveY:0}, 1/60);
        assert.deepEqual(post(s), expected, "no attack at the arrival point");
        const flags = story.snapshot();
        worldMap(story, id);
        restoreVictories(s, story);
        checkpointBattle(s, story, room);
        assert.deepEqual(story.snapshot(), flags);
        s = crossArea(s, story, entry.to.room);
        if (s.room.id === "dry_vault") assert.equal(s.enemies.length, 0);
      }
    }
  }
});

test("old slots and the original Bridge Road fight never gain a patrol mid-visit", () => {
  const story = createStory({co_walk:true});
  const s = crossArea(visit("dry_arrival",story).state,story,"dry_crossing");
  assert.deepEqual(s.enemies.map(e => [e.id,e.x,e.y]), [["bridge-hen",16,8],["bridge-hen-2",19,6]]);
  for (const e of s.enemies) e.hp = 0;
  evaluateTriggers(s.room.triggers,s.enemies,story);
  story.apply({co_assist:true});
  restoreVictories(s,story);
  assert.equal(s.enemies.length,0);
  for (const v of [1,2]) {
    const loaded = visit("dry_crossing",story,{...makeSave(s,story),v}).state;
    assert.equal(loaded.enemies.length,0);
    assert.ok(story.get("co_help"));
  }
  const back = crossArea(crossArea(s,story,"dry_village"),story,"dry_crossing");
  assert.equal(post(back).length,2);
});

test("ordinary kills survive retry and save within a visit but never pay unique loot or unlock a quest", () => {
  const story = createStory({...roadDone,...woodsDone,bridge_band:true,cart_note:true,nell_ledger:true,root_done:true});
  for (const id of ["dry_crossing","dry_forest"]) {
    let s = crossArea(visit("dry_village",story).state, story, id);
    const flags = story.snapshot();
    for (const e of s.enemies) e.hp = 0;
    step(s, {moveX:0,moveY:0}, 1/60);
    assert.deepEqual(s.pickups.filter(p => p.drop).map(p => p.kind),[id === "dry_crossing" ? "water" : "hops"]);
    assert.equal(evaluateTriggers(s.room.triggers,s.enemies,story,true),0);
    respawn(s);
    s = visit(id,story,makeSave(s,story)).state;
    for (let i=0; i<120; i++) step(s,{moveX:0,moveY:0},1/60);
    assert.ok(s.enemies.length === 2 && s.enemies.every(e => e.hp === 0));
    assert.ok(!s.pickups.some(p => p.drop));
    assert.deepEqual(story.snapshot(), flags);
    s = crossArea(crossArea(s,story,"dry_village"),story,id);
    assert.ok(s.enemies.length === 2 && s.enemies.every(e => e.ordinary && e.hp === e.maxHp));
    for (const flag of ["bridge_band","cart_note","nell_ledger","root_done"]) assert.ok(story.get(flag));
  }
});

test("an unsafe alternate patrol falls back as a group and an occupied lane stays empty", () => {
  const story = createStory({...woodsDone,patrol_dry_forest:2});
  const s = visit("dry_forest",story).state;
  const data = sanitizeSave(makeSave(s,story),s.room,5);
  s.colliders.push({x:24,y:30,w:1,h:1});
  restoreState(s,data);
  assert.deepEqual(post(s),s.room.ordinary.posts[0]);
  const roadStory = createStory({...roadDone,patrol_dry_crossing:1});
  const road = visit("dry_crossing",roadStory).state;
  Object.assign(road.player,{x:11,y:12});
  const cleared = makeSave(road,roadStory);
  for (const m of road.room.ordinary.members) cleared.enemies[m.id] = 0;
  const occupied = visit("dry_crossing",roadStory,cleared).state;
  assert.deepEqual(post(occupied),[]);
  Object.assign(occupied.player,{x:16,y:19});
  const reloaded = visit("dry_crossing",roadStory,makeSave(occupied,roadStory)).state;
  assert.equal(post(reloaded).length,2);
  assert.ok(reloaded.enemies.every(e => e.hp === 0));
});

test("dock evidence waits for drainage and the final page, respects the party and persists independently of inventory", () => {
  const dock = companyRooms.dry_dock;
  const back = dock.exits.find(z=>z.id==="west");
  assert.equal(back.to.room,"dry_vault");
  assert.equal(back.when,undefined);
  for (const melvin of [false,true]) {
    const story = createStory({root_done:true,nell_ledger:true,co_affliction:melvin,root_key:true,track_nell:true});
    const state = createState(dock,propDefs);
    state.player.inventory.backpack.fill({itemId:"water",qty:10});
    state.player.inventory.keyItems.push("root_stores_key","root_guardian_key");
    const before = structuredClone(state.player.inventory);
    const objective = () => companyObjective(story,dock.id);
    assert.match(objective().text,/Divert/);
    converse(dock,story,"dock-mark");
    assert.equal(story.get("dock_trail"),false);
    converse(dock,story,"dock-drain");
    assert.match(objective().text,/east bank/);
    const dialogue = createDialogue({conversations:dock.conversations,story});
    assert.ok(dialogue.open("dock-mark"));
    const speakers = new Set();
    while (dialogue.isOpen) {
      assert.doesNotMatch(JSON.stringify(objective()),/malt store/i);
      dialogue.update(60);
      speakers.add(dialogue.view().speaker);
      dialogue.advance();
    }
    assert.equal(speakers.has("Melvin"),melvin);
    assert.equal(speakers.has("Mr. Farty Pants"),false);
    assert.equal(story.get("track_nell"),false);
    assert.match(objective().task,/still missing.*isn’t playable/);
    const saved = story.snapshot();
    converse(dock,story,"dock-mark");
    converse(dock,story,"dock-drain");
    assert.deepEqual(story.snapshot(),saved);
    const restored = createStory();
    const loaded = visit(dock.id,restored,makeSave(state,story));
    assert.ok(restored.matches({dock_trail:true,dock_drained:true,root_done:true,nell_ledger:true,root_key:true}));
    assert.ok(loaded.state.gates.find(g=>g.id==="dock-channel").open);
    assert.deepEqual(loaded.state.player.inventory,before);
    assert.match(companyObjective(restored,"dry_forest").clues.at(-1),/lower malt store/);
  }
});

test("Common Fields allows a safe arrival and a single warned rush before knocking", () => {
  for (const x of [11, 17, 25]) {
    const story = createStory(joined);
    settlePayments(story);
    const { state, director, dialogue, hear } = visit("dry_fields", story);
    const check = () => evaluateTriggers(state.room.triggers, state.enemies, story, wavesCleared(state));
    const clearPosts = birds => {
      for (const e of birds) {
        assert.ok(!activeColliders(state).some(box => resolveCircleAabb({ ...e }, e.radius, box)));
        for (const p of [state.player, ...state.party, ...birds])
          if (e !== p) assert.ok(Math.hypot(e.x - p.x, e.y - p.y) > 1, e.id);
      }
    };
    for (let i = 0; i < 120; i++) step(state, { moveX: 0, moveY: 0 }, 1 / 60);
    assert.equal(state.enemies.length, 4);
    assert.ok(state.enemies.every(e => e.mode === "idle"));
    clearPosts(state.enemies);
    for (const e of state.enemies) e.hp = 0;
    spawnDrops(state);
    Object.assign(state.player, { x, y: 11, vx: 1 });
    for (const c of state.party) c.x = x - 1;
    for (let i = 0; i < WAVE_DELAY; i++) stepWaves(state);
    assert.equal(state.events.filter(e => e.type === "mechanism").length, 1);
    assert.equal(state.enemies.length, 4);
    assert.equal(check(), 0);
    director.update(30);
    assert.ok(!dialogue.isOpen && !story.get("co_knocking"));
    assert.equal(settlePayments(story), 0);
    stepWaves(state);
    assert.equal(new Set(state.enemies.map(e => e.id)).size, 8);
    const rush = state.enemies.slice(4);
    clearPosts(rush);
    assert.ok(rush.every(e => Math.abs(e.x - x) >= 4));
    for (const e of rush.slice(0, 3)) e.hp = 0;
    assert.equal(check(), 0);
    rush[3].hp = 0;
    spawnDrops(state);
    assert.deepEqual(state.pickups.filter(k => k.drop).map(k => k.kind), ["water", "water"]);
    assert.equal(check(), 1);
    assert.equal(story.get("co_fields_clear"), true);
    assert.equal(settlePayments(story), 6);
    restoreVictories(state, story);
    hear("knocking");
    assert.equal(settlePayments(story), 0);
  }
});

test("Common Fields resumes old partial saves, retreats and retries without mixing waves", () => {
  const story = createStory(joined);
  const saved = makeSave(visit("dry_fields", story).state, story);
  saved.enemies = { hen: 0, pullet: 1 };
  Object.assign(saved.player, { x: 12, y: 13 });
  let { state } = visit("dry_fields", story, saved);
  assert.deepEqual(state.enemies.map(e => e.hp), [0, 1, 1.5, 1.5]);
  assert.ok(state.enemies.every(e => e.x > 20));
  for (const e of state.enemies) e.hp = 0;
  state = visit("dry_fields", story, makeSave(state, story)).state;
  for (let i = 0; i <= WAVE_DELAY; i++) stepWaves(state);
  state.enemies[4].hp = 0;
  state.enemies[5].hp = 0.5;
  const hp = state.enemies.map(e => e.hp);
  state = visit("dry_fields", story, makeSave(state, story)).state;
  assert.deepEqual(state.enemies.map(e => e.hp), hp);
  function retreat() {
    const village = companyRooms.dry_village;
    checkpointBattle(state, story, village);
    const town = createState(village, propDefs);
    const back = makeTransitionSave(town, story, { room: "dry_fields", ...state.room.playerStart });
    back.enemies = checkpointBattle(town, story, state.room);
    return visit("dry_fields", story, back).state;
  }
  state = retreat();
  assert.deepEqual(state.enemies.map(e => e.hp), hp);
  respawn(state);
  state = retreat();
  assert.equal(state.enemies.length, 4);
  saved.story.flags = { ...joined, co_fields_clear: true, co_knocking: true, paid_fields: true };
  saved.enemies = { hen: 0, pullet: 0 };
  state = visit("dry_fields", story, saved).state;
  respawn(state);
  for (let i = 0; i <= WAVE_DELAY; i++) stepWaves(state);
  assert.equal(state.enemies.length, 0);
  assert.ok(story.get("paid_fields"));
});

test("the post-knock publican offers a saved pipe clue without needing the cart", () => {
  const story = createStory({ ...joined, co_knocking:true });
  assert.equal(story.get("cart_note"), false);
  const pub = visit("dry_tap", story);
  const target = pub.state.interactables.find(o => o.id === "knock_followup");
  assert.ok(target && pub.dialogue.open(target.dialogue, target.name));
  assert.equal(story.get("co_pipe_lead"), false);
  while (pub.dialogue.isOpen) pub.advance();
  assert.ok(story.get("co_pipe_lead"));
  assert.ok(companyObjective(story, "dry_tap").clues.some(line => /share a pipe/.test(line)));
  assert.equal(story.get("co_delivery"), false);
  const noKnock = visit("dry_tap", createStory({ ...joined, co_knocking:false }));
  assert.ok(!noKnock.state.interactables.some(o => o.id === "knock_followup"));
});

test("the completed dock has a preview endpoint and a separate return route", () => {
  const old = createStory({ ...joined, nell_ledger:true, track_nell:true });
  assert.equal(companyObjective(old, "dry_dock").trackDock, true);
  old.apply({dock_trail:true});
  const goal = companyObjective(old, "dry_dock");
  assert.match(goal.text, /end of this preview/i);
  assert.match(goal.returnText, /vault.*hoist/i);
  assert.equal(goal.trackDock, undefined);
  assert.equal(ledgerCue(companyRooms, companyRooms.dry_dock, old, goal), null);
});
