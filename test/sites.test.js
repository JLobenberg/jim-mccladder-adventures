import { checkpointBattle, installMechanisms, tickMechanisms, useDevice } from "../src/sim/mechanisms.js";
import { countOf, addItem, useItem, BACKPACK_FULL_MESSAGE } from "../src/sim/inventory.js";
import { guardCapacity } from "../src/sim/attacks.js";
import { stepHazards } from "../src/sim/hazards.js";
import { stepEnemies } from "../src/sim/enemies.js";
import test from "node:test";
import assert from "node:assert/strict";
import { site, battle } from "../src/data/world/sites.js";
import { createState, restoreState, restoreVictories, respawn } from "../src/sim/state.js";
import { stepWaves, WAVE_DELAY } from "../src/sim/waves.js";
import { createStory } from "../src/story/story.js";
import { makeSave, makeTransitionSave, sanitizeSave } from "../src/save/save.js";
import { companyRooms } from "../src/data/company.js";
import { createDialogue } from "../src/dialogue/dialogue.js";
import { evaluateTriggers } from "../src/story/triggers.js";
import { wavesCleared } from "../src/sim/waves.js";
import { cellarMap, recordVisit, worldMap } from "../src/ui/maps.js";
import { indexDefs } from "../src/sim/props.js";
import { readFileSync } from "node:fs";
import { syncParty } from "../src/sim/party.js";
import { step } from "../src/sim/step.js";
import { setMugTier } from "../src/sim/loadout.js";

test("a cleared site stays empty across travel, retries and slot reload", () => {
  const room = site("dry_test", 24, 18, [], { south: 12 }, "south");
  battle(room, "test_clear", ...["one","two"].map(id => [{ id, kind: "chicken", x: 10, y: 8 }]));
  const story = createStory({ test_clear: true });
  const state = createState(room, {});
  restoreVictories(state, story);
  const data = sanitizeSave(makeSave(state, story), room, 5);
  const next = createState(room, {});
  restoreState(next, data);
  restoreVictories(next, createStory(data.story.flags));
  respawn(next);
  for (let i = 0; i <= WAVE_DELAY; i++) stepWaves(next);
  assert.equal(next.enemies.length, 0);
  assert.equal(next.waves.next, 1);
});

const defs = indexDefs(JSON.parse(readFileSync("assets/props/manifest.json")), "props");

test("old Vat Floor checkpoints cannot bring reinforcements into a live first wave", () => {
  const room = companyRooms.dry_vats;
  const original = createState(room, defs);
  const save = makeSave(original, createStory());
  Object.assign(save.enemies, { porter: 0, keg: 1 });
  const state = createState(room, defs);
  restoreState(state, sanitizeSave(save, room, 5));
  assert.deepEqual(state.enemies, original.enemies);
  assert.equal(state.waves.next, 0);
});

for (const [id, exit] of [["dry_vats", "dry_root"], ["dry_fields", "dry_village"]]) {
  test(`${id} forgets the previous attempt's reinforcements after a retry and retreat`, () => {
    const props = { ...defs, ...indexDefs(JSON.parse(readFileSync("assets/buildings/manifest.json")), "buildings") };
    const room = companyRooms[id], outside = createState(companyRooms[exit], props);
    const story = createStory();
    let state = createState(room, props);
    function retreat() {
      checkpointBattle(state, story, outside.room);
      const save = makeTransitionSave(outside, story, { room:id, ...room.playerStart });
      save.enemies = checkpointBattle(outside, story, room);
      state = createState(room, props);
      restoreState(state, sanitizeSave(save, room, 5));
    }
    const first = state.enemies.length;
    for (const e of state.enemies) e.hp = 0;
    for (let i = 0; i <= WAVE_DELAY; i++) stepWaves(state);
    state.enemies[first].hp = 0;
    retreat();
    assert.equal(state.enemies[first].hp, 0, "normal retreats preserve progress");
    respawn(state);
    if (id === "dry_fields") {
      for (const e of state.enemies) e.hp = 0;
      stepWaves(state); // Leave while the warning is still showing.
    }
    retreat();
    assert.equal(state.enemies.length, first);
    for (const e of state.enemies) e.hp = 0;
    for (let i = 0; i <= WAVE_DELAY; i++) stepWaves(state);
    assert.ok(state.enemies[first].hp > 0);
  });
}

test("Root Cellar search requires the vent before drainage and both waves before the vault", () => {
  let story = createStory();
  const open = (id, side) => story.matches(companyRooms[id].exits.find(z => z.id === side).when);
  function use(id, object) {
    const dialogue = createDialogue({ conversations: companyRooms[id].conversations, story });
    assert.ok(dialogue.open(object));
    while (dialogue.isOpen) { dialogue.update(60); dialogue.advance(); }
  }
  assert.equal(open("dry_village","north"), false);
  story.apply({co_knocking:true});
  assert.ok(open("dry_village","north"));
  assert.equal(open("dry_forest","north"), false);
  assert.equal(open("dry_pump","west"), false);
  use("dry_root","root-key");
  assert.ok(open("dry_pump","west"));
  use("dry_pump","root-drain");
  assert.equal(open("dry_root","east"), false);
  use("dry_pump","root-vent");
  const pump = companyRooms.dry_pump;
  const save = sanitizeSave(makeSave(createState(pump, defs), story), pump, 5);
  story = createStory(save.story.flags);
  use("dry_pump","root-drain");
  assert.ok(open("dry_root","east"));
  const vats = createState(companyRooms.dry_vats,defs);
  const clear = state => {
    for (const e of state.enemies) e.hp = 0;
    evaluateTriggers(state.room.triggers,state.enemies,story,wavesCleared(state));
  };
  clear(vats);
  assert.equal(open("dry_vats","north"), false);
  for (let i=0;i<=WAVE_DELAY;i++) stepWaves(vats);
  const retry = createState(vats.room,defs);
  restoreState(retry,sanitizeSave(makeSave(vats,story),vats.room,5));
  assert.equal(retry.enemies.filter(e=>e.hp>0).length,2);
  clear(retry);
  assert.ok(open("dry_vats","north"));
  assert.equal(open("dry_vault","north"), false);
  clear(createState(companyRooms.dry_vault,defs));
  assert.ok(open("dry_vault","north") && open("dry_forest","north"));
  assert.equal(story.get("dry_guardian"),false);
  for (const id of ["dry_forest","dry_root","dry_vault"]) recordVisit(story,id);
  const map = worldMap(story,"dry_vault");
  assert.equal(map.nodes.find(n=>n.current).key,"dry_root");
  assert.ok(map.roads.some(pair=>pair.every(n=>["dry_root","dry_forest"].includes(n.key))));
});


for (const id of ["dry_vats","dry_vault"]) test("party can clear " + id + " using combat inputs", () => {
  const state = createState(companyRooms[id],defs);
  const story = createStory({co_affliction:true,co_friends:true});
  syncParty(state,story);
  const p = state.player;
  setMugTier(p.loadout,2);
  const distance = e=>Math.hypot(e.x-p.x,e.y-p.y);
  for (let i=0;i<1800 && !wavesCleared(state);i++) {
    const e = state.enemies.filter(e=>e.hp>0).sort((a,b)=>distance(a)-distance(b))[0];
    const d = e && distance(e);
    step(state,{
      moveX:d ? (e.x-p.x)/d : 0, moveY:d ? (e.y-p.y)/d : 0,
      attack:d<1.5 && i%6===0, ranged:d>1.5 && d<6 && i%12===0
    },1/60);
    assert.ok(!p.defeated);
  }
  assert.ok(wavesCleared(state));
});

test("cellar survey distinguishes visited rooms and conceals the service route until opened", () => {
  const story = createStory();
  recordVisit(story,"dry_root");
  recordVisit(story,"dry_survey");
  const map = () => cellarMap(story,"dry_survey");
  assert.equal(map().nodes.length,2);
  story.apply({root_survey:true});
  assert.equal(map().nodes.length,7);
  assert.equal(map().nodes.filter(n => n.visited).length,2);
  assert.equal(map().nodes.find(n => n.current).key,"dry_survey");
  assert.equal(map().routes.length,6);
  assert.equal(map().routes.filter(r => r.locked).length,4);
  story.apply({root_return:true});
  assert.equal(map().routes.length,7);
  assert.ok(map().routes.some(r => r.a.key==="dry_pump" && r.b.key==="dry_settling" && !r.locked));
});

test("settling tank can be revisited to recover the key without any optional detours", () => {
  const room = companyRooms.dry_settling;
  const story = createStory({root_air:true,root_drain:true,root_waves:true});
  const state = createState(room,defs);
  installMechanisms(state,story);
  assert.ok(!state.interactables.some(t => t.id==="guardian-key"));
  const unlocked = side => story.matches(room.exits.find(z => z.id===side).when);
  assert.ok(unlocked("south") && !unlocked("north") && !unlocked("west"));
  const talk = id => {
    const dialogue = createDialogue({conversations:room.conversations,story});
    assert.ok(dialogue.open(id));
    while (dialogue.isOpen) { dialogue.update(60); dialogue.advance(); }
  };
  talk("settle");
  const restored = createState(room,defs);
  const save = sanitizeSave(makeSave(state,story),room,5);
  story.load(save.story);
  installMechanisms(restored,story);
  restoreState(restored,save);
  assert.ok(restored.gates.find(g => g.id==="channel").open);
  assert.ok(restored.interactables.some(t => t.id==="guardian-key"));
  assert.ok(!unlocked("north"));
  talk("guardian-key");
  assert.ok(unlocked("north") && !unlocked("west"));
  talk("service");
  assert.ok(unlocked("west"));
  assert.ok(story.matches(companyRooms.dry_pump.exits.find(z => z.id==="east").when));
});

test("full packs leave the apron unclaimed, old vault victories retain the hoist and guard bonus survives reload", () => {
  const room = companyRooms.dry_vault;
  const state = createState(room,defs);
  const story = createStory({root_done:true,got_root_cache_0:true});
  const inv = state.player.inventory;
  assert.ok(addItem(inv,"hops",100).ok);
  const old = sanitizeSave(makeSave(state,story),room,5);
  story.load(old.story);
  assert.ok(story.matches({root_settled:true,root_guardian_key:true,got_root_cache_0:true}));
  installMechanisms(state,story);
  const claim = () => useDevice(state,story,state.interactables.find(i => i.id==="root_apron"));
  assert.equal(claim(),BACKPACK_FULL_MESSAGE);
  assert.ok(story.matches(room.exits.find(z => z.id==="north").when));
  assert.ok(!story.get("root_apron") && !state.opened.has("root_apron"));
  inv.backpack[0] = null;
  assert.equal(guardCapacity(state.player),5);
  claim();
  assert.equal(claim(),"Already collected");
  const saved = sanitizeSave(makeSave(state,story),room,5);
  assert.ok(saved.story.flags.root_apron);
  const next = createState(room,defs);
  restoreState(next,saved);
  restoreVictories(next,story);
  respawn(next);
  assert.equal(next.enemies.length,0);
  assert.equal(countOf(next.player.inventory,"cellar_apron"),1);
  assert.equal(next.player.guard,6);
  assert.equal(guardCapacity(next.player),6);
});

test("cracked masonry hides a single component, separate from the original brass tap", () => {
  const room = companyRooms.dry_stores;
  const story = createStory({root_key:true,got_root_cache_0:true});
  const state = createState(room,defs);
  installMechanisms(state,story);
  const stash = () => state.interactables.find(i => i.id==="root_stave");
  assert.equal(stash(),undefined);
  state.targets.find(t => t.id==="seam").hp = 0;
  tickMechanisms(state,story);
  assert.ok(stash());
  useDevice(state,story,stash());
  useDevice(state,story,stash());
  assert.equal(countOf(state.player.inventory,"oak_stave"),1);
  assert.equal(countOf(state.player.inventory,"brass_tap"),0);
  assert.equal(room.pickups.find(p=>p.kind==="brass_tap").id,"root_cache_0");
});

test("Guardian vents telegraph, alternate axes at half health, and stop on defeat", () => {
  const s = createState(companyRooms.dry_vault,defs);
  const boss = s.enemies[0];
  assert.equal(boss.maxHp,16);
  boss.hp = 8;
  boss.rootTimer = 1;
  stepEnemies(s,1/60);
  assert.equal(s.hazards.length,3);
  assert.equal(new Set(s.hazards.map(h=>h.y)).size,1);
  for (let i=0;i<54;i++) stepHazards(s);
  assert.equal(s.player.hp,5);
  stepHazards(s);
  assert.equal(s.player.hp,4);
  for (let i=0;i<24;i++) stepHazards(s);
  boss.rootTimer = 1;
  stepEnemies(s,1/60);
  assert.equal(new Set(s.hazards.map(h=>h.x)).size,1);
  boss.hp = 0;
  stepHazards(s);
  assert.equal(s.hazards.length,0);
});

test("Bridge Road case waits for victory and pack space, remains optional and pays once", () => {
  const room = companyRooms.dry_crossing;
  const s = createState(room, defs);
  const story = createStory({ mug_tier: 2 });
  installMechanisms(s, story);
  const claim = () => useDevice(s, story, s.interactables.find(i => i.id === "cooper_case"));
  const inv = s.player.inventory;
  claim();
  assert.equal(countOf(inv, "iron_band"), 0);
  story.apply({ co_help: true, co_assist: true });
  assert.ok(addItem(inv, "hops", 100).ok);
  assert.equal(claim(), BACKPACK_FULL_MESSAGE);
  assert.ok(!story.get("bridge_band") && !s.opened.has("bridge_band"));
  assert.ok(story.matches(room.exits.find(z => z.id === "north").when));
  inv.backpack[0] = null;
  claim();
  assert.equal(countOf(inv, "iron_band"), 1);
  let mug = "wooden_tankard";
  const ctx = { equippedMug: () => mug, equipMug: id => mug = id, mugName: id => id };
  assert.equal(useItem(inv, "iron_band", ctx).ok, false);
  assert.equal(useItem(inv, "iron_band", { ...ctx, flagOn: story.get }).ok, true);
  assert.equal(mug, "pewter_stein");
  story.load(sanitizeSave(makeSave(s, story), room, 5).story);
  installMechanisms(s, story);
  assert.equal(claim(), "Already collected");
  assert.equal(countOf(inv, "iron_band"), 0);
});

test("brewery machinery keeps the existing blocking footprints and gate flags", () => {
  const root = "assets/art-staging/environmental-batch-5";
  const cellar = indexDefs(JSON.parse(readFileSync(root + "/props/manifest.json")), "props", root);
  for (const [roomId, id, art, flag] of [
    ["dry_dock","dock-drain","brewery-wheel","dock_drained"],
    ["dry_pump","root-vent","brewery-lever","root_air"],
    ["dry_pump","root-drain","brewery-crank","root_drain"],
    ["dry_settling","settle","brewery-lever","root_settled"],
    ["dry_settling","service","brewery-bolt","root_return"]
  ]) {
    const room = companyRooms[roomId], target = room.interactables.find(i => i.id === id);
    const state = createState(room, defs);
    assert.ok(state.colliders.some(c => c.x === target.x && c.y === target.y - .5 && c.w === 1.5 && c.h === 1));
    assert.ok(room.props.some(p => p.art === art && p.mechanismFlag === flag && p.x === target.x && p.y === target.y));
    for (const sprite of [art, art + "-open"]) {
      assert.deepEqual(cellar[sprite].anchor, [16,24]);
      assert.deepEqual(cellar[sprite].size, [32,24]);
      const png = readFileSync(cellar[sprite].url);
      assert.equal(png.readUInt32BE(16), 32);
      assert.equal(png.readUInt32BE(20), 24);
    }
  }
  const dock = companyRooms.dry_dock;
  assert.deepEqual(dock.exits.map(exit => exit.id), ["west"]);
  assert.ok(dock.props.some(prop => prop.art === "brewery-fallen-landing"));
});
