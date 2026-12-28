import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import * as edition from "../src/data/rewritten/index.js";
import * as words from "../src/data/rewritten/script.js";
import { chapters } from "../src/data/rewritten/chapters.js";
import { buildTrial as sixth } from "../src/data/goneToIreland/index.js";
import { campaignById } from "../src/data/campaigns.js";
import { createTitleMenu } from "../src/ui/titleMenu.js";
import { createState, indexDefs, step, createLoadout, activeColliders } from "../src/sim/index.js";
import { findInteractable } from "../src/sim/interact.js";
import { installMechanisms, tickMechanisms, useDevice } from "../src/sim/mechanisms.js";
import { roomForCombatProfile } from "../src/sim/combatProfile.js";
import { resolveCircleAabb } from "../src/sim/collision.js";
import { createStory } from "../src/story/story.js";
import { sceneBook } from "../src/data/test5/scenes.js";
import { walkable } from "./walkable.js";

const defs = Object.assign({}, ...["props", "buildings"].map(k => indexDefs(JSON.parse(readFileSync("assets/" + k + "/manifest.json")), k)));
// The performance falls back to the shared scene book for anything an edition leaves alone.
const sceneFor = (key, story) => words.script(key, sceneBook(story), story.get) ?? sceneBook(story)[key];
const REWRITTEN = ["dry_arrival", "dry_crossing", "dry_village", "dry_tap", "dry_cottage_east", "dry_meadow_cottage", "dry_fields", "dry_forest", "rw_halls"];
const legs = ["meadow", "road", "village", "fields", "woods", "tally", "halls", "warden", "supper"];

function play(id, extra = {}, room) {
  const save = structuredClone(chapters[id].save);
  Object.assign(save.story.flags, extra);
  if (room) save.room = room;
  const characters = {}, world = edition.buildTrial(save, characters, new Map());
  const state = createState(roomForCombatProfile(world[save.room]), defs), story = createStory(save.story.flags);
  state.player.loadout = createLoadout(2);
  if (!room) Object.assign(state.player, { x: save.player.x, y: save.player.y });
  installMechanisms(state, story);
  const gates = () => { for (const g of state.gates) if (g.openWhen) g.open = !!story.get(g.openWhen); };
  gates();
  edition.syncReturnToSenderStations(state, story);
  const said = [];
  const tick = (intent = {}) => {
    tickMechanisms(state, story);
    step(state, { moveX: 0, moveY: 0, ...intent }, 1 / 60);
    gates();
    said.push(...state.events.splice(0).filter(e => e.message || e.type === "knock").map(e => e.message ?? e.tone));
  };
  const put = (x, y, dx, dy) => Object.assign(state.player, { x, y, prevX: x, prevY: y, vx: 0, vy: 0, facing: { x: dx, y: dy }, attack: null, queuedAction: null, cooldowns: {}, attackHeld: false });
  // Stand beside a cask and smack it, only from somewhere Jim can really stand.
  const smack = (cx, cy, [dx, dy]) => {
    const x = cx + .5 - dx, y = cy + .5 - dy;
    assert.ok(!activeColliders(state).some(b => resolveCircleAabb({ x, y }, .39, b)), save.room + " standing room at " + [x, y]);
    put(x, y, dx, dy);
    tick(); tick({ attack: true });
    for (let n = 0; n < 400 && (n < 60 || state.casks.some(c => c.dir)); n++) { state.player.hp = 5; tick(); }
  };
  return { save, world, characters, state, story, tick, put, smack, said };
}
const W = [-1, 0], E = [1, 0], N = [0, -1], S = [0, 1];

test("Claude's Rewritten Campaign sits under Development > Test Campaigns with its own save", () => {
  const c = campaignById("rewritten");
  assert.equal(c.label, "Claude’s Rewritten Campaign");
  assert.ok(c.development && !c.sessionOnly);
  const menu = createTitleMenu({ campaigns: [{ ...c, hasSave: false }], rewrittenChapters: Object.entries(chapters).map(([id, f]) => ({ id, label: f.label })) });
  const go = label => { const i = menu.view().items.indexOf(label); assert.ok(i >= 0, label); return menu.pick(i); };
  go("Development"); go("Test Campaigns"); go("Claude’s Rewritten Campaign");
  assert.ok(menu.view().items.includes("Barstool Meadow · From the Arch"));
  assert.equal(go("Play Full Campaign"), "new:rewritten");
});

test("Test 6 keeps its own valley", () => {
  const before = sixth(), rooms = REWRITTEN.filter(id => before[id]).map(id => structuredClone(before[id]));
  edition.buildTrial(structuredClone(chapters.woods.save), {}, new Map());
  const after = sixth();
  for (const r of rooms) assert.deepEqual(after[r.id], r, r.id);
  assert.equal(after.rw_halls, undefined);
});

test("everything Jim can use, meet, pick up or leave by can be reached", () => {
  const open = { rw_hollow: true, rw_glade: true, rw_verge: true, rw_cart: true, rw_lane: true, rw_names: true, rw_cooper: true, rw_bay: true, rw_hook: true, rw_wheel: true, rw_twin: true, rw_boss: true };
  for (const [leg, id, more] of [["meadow", "dry_arrival"], ["road", "dry_crossing"], ["village", "dry_village"], ["village", "dry_tap"], ["supper", "dry_tap", { co_brew: true }], ["village", "dry_cottage_east"], ["village", "dry_meadow_cottage"], ["fields", "dry_fields"], ["woods", "dry_forest"], ["halls", "rw_halls"], ["supper", "dry_tap"]]) {
    const { state } = play(leg, { ...open, ...more }, id), walk = walkable(state);
    const beside = t => {
      for (let dx = -2.5; dx <= 2.5; dx += .5) for (let dy = -2.5; dy <= 2.5; dy += .5) {
        const x = Math.round(t.x * 2) / 2 + dx, y = Math.round(t.y * 2) / 2 + dy;
        if (x < 0 || y < 0 || !walk(x, y)) continue;
        for (let i = 0; i < 8; i++) {
          Object.assign(state.player, { x, y, facing: { x: Math.cos(i * Math.PI / 4), y: Math.sin(i * Math.PI / 4) } });
          if (findInteractable(state)?.target.id === t.id) return true;
        }
      }
    };
    for (const t of [...state.interactables, ...state.npcs]) assert.ok(beside(t), id + " " + t.id);
    for (const p of state.room.pickups ?? []) assert.ok(walk(Math.round(p.x * 2) / 2, Math.round(p.y * 2) / 2), id + " pickup " + p.id);
    for (const e of state.room.exits) if (!e.blocked) assert.ok([-1, -.5, 0, .5, 1].some(d => walk(Math.round((e.x + (e.w > e.h ? d : 0)) * 2) / 2, Math.round((e.y + (e.w > e.h ? 0 : d)) * 2) / 2)), id + " exit " + e.id);
  }
});

test("roads join up both ways, and nobody arrives inside a wall", () => {
  const { world } = play("supper");
  for (const id of REWRITTEN) for (const e of [...world[id].exits, ...world[id].interactables.map(i => i.door ? { id: i.id, to: i.door } : null).filter(Boolean)]) {
    if (!e.to) continue;
    const there = world[e.to.room];
    assert.ok(there, id + " " + e.id);
    const s = createState(there, defs);
    if (e.to.room === "dry_arrival" || e.to.room === "dry_forest") for (const g of s.gates) g.open = true;
    assert.ok(!activeColliders(s).some(b => !b.until && resolveCircleAabb({ x: e.to.x, y: e.to.y }, .39, b)), id + " " + e.id + " lands at " + [e.to.x, e.to.y]);
  }
});

test("a knock tells you what's inside", () => {
  const g = play("woods");
  g.smack(32, 36, N); // from the south
  assert.ok(g.said.includes("tied"));
  assert.deepEqual([g.state.casks[0].cx, g.state.casks[0].cy], [32, 36], "lashed down");
  g.smack(34, 36, N); g.smack(36, 36, N);
  assert.ok(g.said.includes("cough"));
  assert.ok(g.story.get("rw_rap_a") && g.story.get("rw_rap_b") && g.story.get("rw_rap_c"));
  g.state.enemies = [];
  assert.equal(words.next(g.state, g.story), "rw_trudi");
});

test("one rolled cask opens each barricade, from ground Jim can reach", () => {
  for (const [leg, flag, cx, cy, dir, room] of [["meadow", "rw_hollow", 27, 36, W], ["road", "rw_glade", 21, 22, E, "dry_arrival"], ["road", "rw_verge", 15, 21, W], ["tally", "rw_lane", 32, 36, W]]) {
    const g = play(leg, {}, room);
    g.state.enemies = [];
    if (room) Object.assign(g.state.player, { x: 16, y: 20 });
    const walk = walkable(g.state);
    assert.ok(walk(cx + .5 - dir[0], cy + .5 - dir[1]), flag + " standing room");
    g.smack(cx, cy, dir);
    assert.ok(g.story.get(flag), flag);
  }
});

test("the lane is shut from the meadow and opened from the woods", () => {
  const g = play("road", {}, "dry_arrival"), west = g.state.room.exits.find(e => e.id === "west");
  assert.deepEqual(west.when, { rw_lane: true });
  Object.assign(g.state.player, { x: 16, y: 20 });
  const walk = walkable(g.state);
  assert.ok(!walk(3, 36));
  // Nothing on the meadow side can be knocked into the crates.
  assert.ok(!g.state.casks.some(c => c.cy >= 35 && c.cy <= 37 && c.cx < 22));
});

test("Cooper's Row: find the empty, roll it, open the way", () => {
  const g = play("halls");
  g.state.enemies = [];
  for (const [x, y] of [[8, 48], [6, 43]]) { g.smack(x, y, N); assert.ok(g.said.includes("dull")); }
  g.put(9.5, 40.6, 0, 1); g.tick();
  assert.ok(!g.story.get("rw_row_plate"), "Jim's weight isn't enough");
  g.smack(13, 48, W);
  assert.deepEqual([g.state.casks[0].cx, g.state.casks[0].cy], [9, 48]);
  g.smack(9, 48, N);
  assert.ok(g.story.get("rw_cooper"));
});

test("Loading Bay can't be done until the clerk is out of his cask", () => {
  const g = play("halls", { rw_cooper: true });
  g.state.enemies = [];
  const bay = i => g.state.casks.filter(c => c.zone.id === "rw_bay")[i];
  g.smack(57, 45, S); g.smack(57, 50, W);
  assert.ok(g.story.get("rw_bay_a"));
  g.smack(50, 47, N);
  assert.deepEqual([bay(1).cx, bay(1).cy], [50, 47], "he won't be rolled");
  assert.ok(g.story.get("rw_ahem"));
  assert.equal(words.next({ ...g.state, projectiles: [], hazards: [] }, createStory({ ...g.story.snapshot(), rw_mouth: true })), "rw_clerk");
  g.story.apply({ rw_clerk: true });
  g.smack(50, 47, N); g.smack(50, 43, E);
  assert.ok(g.story.get("rw_bay"), JSON.stringify([bay(1).cx, bay(1).cy]));
});

test("a rolled cask hurts the Warden far more than a tankard", () => {
  const g = play("warden", { rw_ready: true });
  const boss = g.state.enemies.find(e => e.id === "rw_warden");
  g.state.enemies = [boss];
  Object.assign(boss, { x: 32.5, y: 12.5, prevX: 32.5, prevY: 12.5 });
  const hp = boss.hp;
  g.smack(23, 12, E);
  assert.ok(hp - boss.hp >= 9, String(hp - boss.hp));
});

test("Granny's casks: five hares can be found before the last dungeon, and each opens once", () => {
  const found = [];
  for (const [leg, room, x, y] of [["road", "dry_arrival", 38, 18], ["road", "dry_crossing", 4, 17], ["village", "dry_village", 10, 12], ["fields", "dry_fields", 28, 18], ["woods", "dry_forest", 24, 11]]) {
    const g = play(leg, { rw_glade: true, rw_verge: true, rw_names: true }, room);
    g.state.enemies = []; g.state.waves.next = 99;
    const side = [S, W, E, N].find(([dx, dy]) => !activeColliders(g.state).some(b => resolveCircleAabb({ x: x + .5 - dx, y: y + .5 - dy }, .39, b)));
    g.smack(x, y, side);
    assert.equal(Number(g.story.get("rw_hares")) || 0, 0, room + " needs a second knock");
    g.smack(x, y, side);
    assert.equal(g.story.get("rw_hares"), 1, room);
    found.push(Object.keys(g.story.snapshot()).find(k => k.startsWith("rw_hare_")));
  }
  assert.equal(new Set(found).size, 5);
});

// ---- The story, run through its real scenes in order.
const speakers = new Set();
function runStory(onScene = () => {}, flags = {}) {
  const story = createStory({ ...chapters.meadow.save.story.flags, ...flags }), g = story.get;
  const read = id => {
    for (let key = id; key;) {
      const s = sceneFor(key, story);
      assert.ok(s, "scene " + key);
      let i = words.nextBeat(key, s, 0);
      const heard = [];
      while (i < s.rows.length) { heard.push(s.rows[i]); i = words.nextBeat(key, s, i + 1); }
      for (const r of heard) if (r.length > 1) speakers.add(r[0]);
      onScene(key, heard);
      const c = s.choices?.find(c => c.next && !/again|asking/.test(c.next));
      story.apply({ ...s.set, ...c?.set });
      key = c ? c.next : s.next;
    }
  };
  const must = ["arch_arrival", "chicken", "+co_first", "gravy", "meeting", "rw_peg", "walk", "+co_help", "assist", "rw_drayman", "rw_rope", "publican", "entrance", "+co_fields_clear", "rw_flock", "rw_nest",
    "rw_odo", "+rw_rap_c", "rw_trudi", "rw_peg_home", "rw_take_brass", "rw_odo", "rw_mouth", "+rw_hook", "gi_caps", "+rw_ahem", "rw_clerk", "+rw_wheel", "gi_casks", "+rw_twin", "gi_book", "+rw_boss", "rw_jug", "rw_pipe", "brew", "supper", "north_road"];
  for (const id of must) {
    const goal = edition.roundGoal(story, { rw: true, name: "here" });
    assert.ok(goal.text && goal.navigation, id);
    if (id[0] === "+") story.apply({ [id.slice(1)]: true }); else read(id);
  }
  return { story, read };
}

test("the story runs from the arch to the north road", () => {
  const { story } = runStory();
  for (const k of ["co_seal", "gi_peg", "co_publican", "co_friends", "co_recipe", "rw_trudi", "rw_brass", "rw_names", "rw_book", "co_manifest", "gi_moved", "co_supper", "t5_north"]) assert.ok(story.get(k), k);
  assert.equal(words.EIGHT.length, 8);
});

test("nothing is said that hasn't been earned", () => {
  const all = [];
  runStory((id, rows) => { if (!["entrance"].includes(id)) all.push(...rows.map(r => r[1] ?? "")); }, { rw_board: true, rw_saucers: 3, rw_soup: true, round_missing: true });
  const { world } = play("supper");
  for (const id of REWRITTEN) for (const i of world[id].interactables) if (i.device?.message) all.push(i.device.message);
  const text = all.join("\n");
  for (const secret of [/McGuffin/, /Grandmaster/i, /\bguild/i, /wind mage/i, /\bcult/i, /ancient order/i, /Expanse/, /Lost Roads/i, /leprechaun/i, /O’Body/, /lightning/i, /the other end/i])
    assert.doesNotMatch(text, secret);
  // Before the Halls, nobody explains the scheme. Jim only has what he has knocked on.
  const early = [];
  runStory((id, rows) => { if (!early.done) early.push(...rows.map(r => r[1] ?? "")); if (id === "rw_mouth") early.done = true; });
  assert.doesNotMatch(early.join("\n"), /delivered|made to measure|before the first/i);
});

test("the required talk is under half of Test 7's for the same stretch", () => {
  let mine = 0, longest = 0;
  runStory((id, rows) => { const n = rows.filter(r => r.length > 1).length; mine += rows.reduce((s, r) => s + (r[1]?.split(/\s+/).length ?? 0), 0); longest = Math.max(longest, n); });
  assert.ok(mine < 1980, "words: " + mine);
  assert.ok(longest <= 18, "longest scene: " + longest);
  console.log("# required words " + mine + ", longest scene " + longest + " boxes");
});

test("every scene a person or object can start exists, at every stage", () => {
  for (const leg of legs) for (const id of REWRITTEN) {
    const { world, story } = play(leg, {}, id);
    for (const t of [...world[id].interactables, ...world[id].npcs]) {
      const key = edition.stationScene(t, story);
      if (!key) { assert.ok(t.device || t.door, id + " " + t.id + " does nothing"); continue; }
      const s = sceneFor(key, story);
      assert.ok(s?.rows?.length, leg + " " + id + " " + key);
      for (const c of s.choices ?? []) if (c.next) assert.ok(sceneFor(c.next, story), key + " > " + c.next);
      assert.ok(edition.talkPrompt(t, story));
    }
  }
});

test("shared voiced Dry Tap scenes restore their original approved narrative pictures", () => {
  const beats = [
    ["publican", 0, {speaker: "Trudi"}, "shoes"],
    ["publican", 1, {speaker: "Publican"}, "shoes"],
    ["publican", 4, {speaker: "Trudi"}, "shoes"],
    ["publican", 7, {speaker: "Jim"}, "mark"],
    ["publican", 12, {speaker: "Publican"}, "tap-county-reaction"],
    ["publican", 13, {speaker: "Gentleman"}, "ledger"],
    ["gi_address", 4, {speaker: ""}, "tap-address-close"],
    ["gi_handwriting", 0, {speaker: "Publican"}, "tap-commissioner"],
    ["gi_handwriting", 7, {speaker: "Publican"}, "tap-seal"],
    ["gi_handwriting", 9, {speaker: "Publican"}, "referral"],
    ["rw_bar", 0, {speaker: "Publican"}, "tap-bar"],
    ["meeting", 23, {speaker: "Melvin"}, "seal"],
    ["pies", 4, {speaker: "Mr. Farty Pants"}, "farty-pies-seal"],
    ["friends", 6, {speaker: "Mr. Farty Pants"}, "farty-friends-decision-rw-v2"],
  ];
  for (const [id, beat, page, expected] of beats) {
    assert.equal(edition.panel(id, beat, page), expected, id + ":" + beat);
    assert.ok(existsSync("assets/plot/introductions/" + expected + ".webp"), expected);
  }
  // The rewrite retains gameplay choreography and does not illustrate ordinary
  // object inspections or the distinct outdoor barrel rescue with a pub image.
  assert.equal(edition.panel("supper", 6, {}), undefined);
  assert.equal(edition.panel("dry-stool", 0, {}), undefined);
  assert.equal(edition.panel("rw_trudi", 4, {}), undefined);
});

test("art and sound on disk", () => {
  const { world, characters } = play("supper");
  for (const id of REWRITTEN) {
    for (const s of world[id].standing ?? []) if (!s.url.startsWith("data:")) assert.ok(existsSync(s.url), s.url);
    for (const p of world[id].props) assert.ok(defs[p.id], id + " prop " + p.id);
  }
  for (const url of Object.values(characters)) assert.ok(existsSync(url), url);
  for (const f of ["cask-ring", "cask-cough"]) assert.ok(existsSync("assets/audio/sfx/" + f + ".wav"));
  runStory((id, rows) => rows.forEach((_, i) => { const p = edition.panel(id, i, {}); if (p) assert.ok(existsSync("assets/plot/introductions/" + p + ".webp"), p); }));
});

test("odds and ends are short, optional, and never crowd out the story", async () => {
  const { oddments } = await import("../src/data/rewritten/oddments.js");
  const all = Object.values(oddments).flat(), lines = all.flatMap(([, , , , l, more]) => [...l, ...(more?.later ?? []).flatMap(v => v.lines)]);
  assert.ok(all.length >= 60);
  for (const line of lines) {
    assert.ok(line.length <= 75, line);
    assert.doesNotMatch(line, /McGuffin|Grandmaster|guild|cult\b|wind mage|Expanse|Lost Road|O.Body|leprechaun/i);
  }
  const { state, story } = play("meadow", {}, "dry_arrival");
  const odd = state.interactables.filter(i => i.id.startsWith("odd_"));
  assert.equal(odd.length, oddments.dry_arrival.length);
  const { think } = await import("../src/sim/thoughts.js"), seen = new Map(), at = id => odd.find(i => i.id === "odd_arrival_" + id);
  assert.equal(think(story, at("gate"), seen).text, "Solid stone. No getting back through there.");
  assert.equal(think(story, at("gate"), seen).text, "Still solid.");
  const purse = Number(story.get("schnitzel_coin")) || 0;
  assert.equal(think(story, at("stump"), seen).coins, 2);
  assert.equal(think(story, at("stump"), new Map()).coins, 0, "a gift is only given once");
  assert.equal(Number(story.get("schnitzel_coin")), purse + 2);
  // A person in reach always beats a thing in reach.
  const peg = state.npcs.find(n => n.id === "rw_peg");
  state.interactables = [{ id: "odd", x: peg.x, y: peg.y + .4, w: 1, d: .4, device: { thought: ["…"] } }];
  Object.assign(state.player, { x: peg.x, y: peg.y + .8, facing: { x: 0, y: -1 } });
  assert.equal(findInteractable(state).target.id, "rw_peg");
});

test("the rewritten campaign preserves Trudi’s clearer recordings and the separate opening Publican", async () => {
  const { clips } = await import("../src/audio/voices.js");
  const { clearVoices } = await import("../src/data/rewritten/clearVoices.js");
  assert.equal(clearVoices.length, 37);
  for (const row of clearVoices.filter(c=>c.speaker==="Trudi")) {
    const match = c => c.scene === row.scene && c.speaker === row.speaker && c.text === row.text;
    assert.ok(["Publican", "Trudi"].includes(row.speaker));
    assert.notEqual(row.scene, "c01");
    assert.ok(clips.find(match));
    assert.notEqual(clips.find(match).path, row.path);
    assert.equal(edition.voiceClips.find(match).path, row.path);
    assert.ok(readFileSync(row.path).length > 1000);
  }
  for (const row of clips.filter(c => c.scene === "c01" || !["Publican", "Trudi"].includes(c.speaker))) {
    const match = c => c.scene === row.scene && c.speaker === row.speaker && c.text === row.text;
    assert.equal(edition.voiceClips.find(match).path, row.path);
  }
});

test("the henhouse voices fill only the unrecorded spoken beats in the rewrite", async () => {
  const { clips } = await import("../src/audio/voices.js");
  const { henhouseVoices } = await import("../src/data/rewritten/henhouseVoices.js");
  const { createSpeech } = await import("../src/audio/speech.js");
  const { voiceScene: sharedVoiceScene } = await import("../src/data/goneToIreland/scenes.js");
  const story = createStory({co_fields_clear:true, t5_flock:true});
  const events = [];
  const speech = createSpeech({muted:false}, edition.voiceClips, url => ({
    volume:1, play(){events.push(url); return Promise.resolve();}, pause(){}, removeAttribute(){}, load(){}
  }));
  assert.equal(henhouseVoices.length, 3);
  for (const id of ["rw_flock", "rw_nest", "gi_coat", "rw_nested"]) {
    const script = sceneFor(id, story);
    const spoken = script.rows.filter(([speaker,text]) => speaker && text);
    if (id.startsWith("rw_")) assert.equal(sharedVoiceScene(id), null);
    if (id === "rw_nested") assert.equal(words.voiceScene(id), null);
    for (const [speaker,text] of spoken) {
      const scene = words.voiceScene(id);
      assert.equal(scene, id);
      const exact = c => c.scene === scene && c.speaker === speaker && c.text === text;
      const chosen = edition.voiceClips.find(exact);
      assert.ok(chosen, text);
      if (id === "gi_coat") assert.equal(chosen.path, clips.find(exact).path);
      else {
        assert.ok(henhouseVoices.find(exact), text);
        assert.equal(clips.find(c => c.speaker === speaker && c.text === text), undefined);
        assert.ok(readFileSync(chosen.path).length > 1000);
      }
      speech.say(scene, speaker, text);
      assert.ok(events.at(-1).endsWith(chosen.path), text);
    }
  }
  assert.equal(events.length, 6);
});

test("Odo's first freight-gate conversation has four exact recordings in the rewrite only", async () => {
  const { clips } = await import("../src/audio/voices.js");
  const { odoVoices } = await import("../src/data/rewritten/odoVoices.js");
  const { voiceScene: sharedVoiceScene } = await import("../src/data/goneToIreland/scenes.js");
  const { createSpeech } = await import("../src/audio/speech.js");
  const story = createStory(chapters.woods.save.story.flags);
  const scene = sceneFor("rw_odo", story);
  assert.equal(words.voiceScene("rw_odo"), "rw_odo");
  assert.equal(sharedVoiceScene("rw_odo"), null);
  assert.equal(odoVoices.length, 4);
  assert.deepEqual(scene.rows.map(([speaker,text])=>({speaker,text})), odoVoices.map(({speaker,text})=>({speaker,text})));
  assert.equal(odoVoices.filter(c=>c.speaker==="Odo").length, 3);
  assert.equal(new Set(odoVoices.filter(c=>c.speaker==="Odo").map(c=>c.voiceId)).size, 1);
  assert.equal(odoVoices.find(c=>c.speaker==="Jim").voiceId, "wg01jRdtEcKaG8ROhVeN");
  const played=[];
  const speech=createSpeech({muted:false}, edition.voiceClips, url=>({
    volume:1, play(){played.push(url); return Promise.resolve();}, pause(){}, removeAttribute(){}, load(){}
  }));
  for(const clip of odoVoices) {
    assert.ok(readFileSync(clip.path).length>1000);
    assert.ok(!clips.some(c=>c.speaker===clip.speaker && c.text===clip.text));
    speech.say(clip.scene,clip.speaker,clip.text);
    assert.ok(played.at(-1).endsWith(clip.path));
  }
  assert.equal(played.length,4);
  story.apply({rw_odo_met:true});
  const repeat=sceneFor("rw_odo",story);
  assert.equal(repeat.rows.length,3);
  story.apply({rw_trudi:true});
  for(const [speaker,text] of sceneFor("rw_odo",story).rows) speech.say("rw_odo",speaker,text);
  assert.equal(played.length,4,"later conversations remain unrecorded");
});

test("long trio conversations use every authored spoken line and reuse the exact oak voices", async () => {
  const { clips } = await import("../src/audio/voices.js");
  const { trioVoices } = await import("../src/data/rewritten/trioVoices.js");
  const { voiceScene: sharedVoiceScene } = await import("../src/data/goneToIreland/scenes.js");
  const { createSpeech } = await import("../src/audio/speech.js");
  const story=createStory({...chapters.supper.save.story.flags,round_missing:true,round_linen:true});
  const played=[];
  const speech=createSpeech({muted:false}, edition.voiceClips, url=>({
    volume:1, play(){played.push(url); return Promise.resolve();}, pause(){}, removeAttribute(){}, load(){}
  }));
  assert.equal(trioVoices.length,24);
  const actors={"Jim":"wg01jRdtEcKaG8ROhVeN","Melvin":"ADdNBCZBXFGCRHv3v3UM","Mr. Farty Pants":"1cXc44EXBUpeoGH82sY3"};
  for(const [id,count] of [["walk",5],["rw_mouth",5],["rw_jug",5],["mend",7],["rw_oak",2]]) {
    const s=sceneFor(id,story);
    assert.equal(words.voiceScene(id),id);
    assert.equal(sharedVoiceScene(id),null);
    let i=words.nextBeat(id,s,0);
    const rows=[];
    while(i<s.rows.length) {
      const [speaker,text]=words.rowFor(id,s.rows[i]);
      if(speaker && text) rows.push({speaker,text});
      i=words.nextBeat(id,s,i+1);
    }
    assert.equal(rows.length,count,id);
    assert.deepEqual(rows,trioVoices.filter(c=>c.scene===id).map(({speaker,text})=>({speaker,text})));
    for(const {speaker,text} of rows) {
      const clip=trioVoices.find(c=>c.scene===id && c.speaker===speaker && c.text===text);
      assert.equal(clip.voiceId,actors[speaker]);
      assert.equal(clip.modelId,"eleven_v4");
      assert.ok(readFileSync(clip.path).length>1000);
      const prior=clips.find(c=>c.speaker===speaker && c.text===text);
      if(id==="rw_oak") assert.equal(clip.path,prior.path);
      else assert.equal(prior,undefined,"new recordings should not duplicate existing takes");
      speech.say(id,speaker,text);
      assert.ok(played.at(-1).endsWith(clip.path),text);
    }
  }
  assert.equal(played.length,24);
  for(const key of ["assist","rw_rope","gi_book","north_road","laundry","rw_trudi","rw_peg"]) assert.equal(words.voiceScene(key),null,"Shorter and NPC exchanges unmodified: "+key);
});

test("long trio exchanges display matching new narrative panels without covering the timed blot", () => {
  const story=createStory({...chapters.supper.save.story.flags,round_missing:true,round_linen:true});
  for(const [scene,expected] of [["walk",5],["rw_mouth",5],["rw_jug",5],["mend",7]]) {
    const s=sceneFor(scene,story);let count=0;
    for(let i=words.nextBeat(scene,s,0); i<s.rows.length; i=words.nextBeat(scene,s,i+1)) {
      const [speaker,text]=words.rowFor(scene,s.rows[i]);
      if(!speaker||!text)continue;
      assert.ok(["Jim","Melvin","Mr. Farty Pants"].includes(speaker));
      const panel=edition.panel(scene,i,{speaker,text});
      assert.ok(panel,scene+" : "+i);
      assert.ok(existsSync("assets/plot/introductions/"+panel+".webp"));
      count++;
    }
    assert.equal(count,expected,scene);
  }
  for(const [scene,beat] of [["rw_jug",3],["rw_pipe",0],["supper",6],["assist",0]]) assert.equal(edition.panel(scene,beat),undefined,scene+" : "+beat);
});


test("the rewritten road conversation mounts the illustrated dialogue view", async () => {
  const { introductionMode, shot } = await import("../src/render/introductions.js");
  assert.equal(introductionMode("test6","dry_crossing"),"campaign");
  assert.equal(introductionMode("test5","dry_crossing"),null);
  assert.equal(shot("walk",0),undefined,"shared Test 6 retains the in-world delivery");
  assert.equal(edition.panel("walk",0),"rw-walk-conversation-v1");
});

test("every reachable Dry Tap Publican line exclusively uses the new v4 casting", async () => {
  const { clips } = await import("../src/audio/voices.js");
  const { clearVoices } = await import("../src/data/rewritten/clearVoices.js");
  const { publicanVoices } = await import("../src/data/rewritten/publicanVoices.js");
  const { createSpeech } = await import("../src/audio/speech.js");
  const { voiceScene: sharedVoiceScene } = await import("../src/data/goneToIreland/scenes.js");
  const expected=[];
  for(const [id,variants] of [
    ["publican",[chapters.village.save.story.flags]],
    ["gi_handwriting",[chapters.village.save.story.flags]],
    ["supper",[chapters.supper.save.story.flags]],
    ["rw_bar",[{}, {co_friends:true}, {rw_trudi:true}, {gi_moved:true}, {co_brew:true}, {co_supper:true}]]
  ]) {
    assert.equal(words.voiceScene(id),id);
    for(const flags of variants) {
      const story=createStory(flags), s=sceneFor(id,story);
      for(let i=words.nextBeat(id,s,0);i<s.rows.length;i=words.nextBeat(id,s,i+1)){
        const [speaker,text]=words.rowFor(id,s.rows[i]);
        if(speaker==="Publican") expected.push({scene:id,speaker,text});
      }
    }
  }
  assert.equal(sharedVoiceScene("rw_bar"),null);
  assert.equal(expected.length,14);
  assert.deepEqual(publicanVoices.map(({scene,speaker,text})=>({scene,speaker,text})),expected);
  const active=edition.voiceClips.filter(c=>c.speaker==="Publican"&&c.scene!=="c01");
  assert.deepEqual(active,publicanVoices,"no old muffled Publican clip may be selected in this edition");
  assert.equal(clips.filter(c=>c.speaker==="Publican"&&c.scene!=="c01").length,35,"shared campaign voices unchanged");
  assert.equal(clearVoices.filter(c=>c.speaker==="Publican").length,35,"older assets preserved but not selected");
  const played=[];
  const speech=createSpeech({muted:false},edition.voiceClips,url=>({
    volume:1,play(){played.push(url);return Promise.resolve()},pause(){},removeAttribute(){},load(){}
  }));
  for(const clip of publicanVoices) {
    assert.equal(clip.voiceId,"8HqWeGHxemL3oTtnmuF7");
    assert.equal(clip.modelId,"eleven_v4");
    assert.ok(readFileSync(clip.path).length>1000);
    speech.say(clip.scene,clip.speaker,clip.text);
    assert.ok(played.at(-1).endsWith(clip.path),clip.text);
  }
  assert.equal(played.length,14);
  for(const c of clips.filter(c=>c.speaker==="Publican"&&c.scene==="c01")) {
    speech.say(c.scene,c.speaker,c.text);
    assert.ok(played.at(-1).endsWith(c.path));
  }
  assert.equal(played.length,24,"Ireland's original ten voices remain intact");
  assert.equal(publicanVoices.find(c=>c.text.startsWith("(Snickers.)")).performanceCue,"[chuckles]");
});
