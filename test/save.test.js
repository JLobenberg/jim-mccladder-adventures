import { test } from "node:test";
import { createSession } from "../src/save/session.js";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createState, restoreState, indexDefs, PLAYER_MAX_HP, setMugTier, step } from "../src/sim/index.js";
import { companyRooms } from "../src/data/company.js";
import { createStory } from "../src/story/story.js";
import { makeSave, makeTransitionSave, sanitizeSave, createSaveStore, SAVE_KEY, saveKey, listSaves, lastCampaign } from "../src/save/save.js";
import room from "../src/data/room01.js";

const json = (p) => JSON.parse(readFileSync(p, "utf8"));
const propDefs = { ...indexDefs(json("assets/props/manifest.json"), "props", "./assets"), ...indexDefs(json("assets/buildings/manifest.json"), "buildings", "./assets") };
const fakeStorage = () => { const m = new Map(); return { m, getItem: (k) => m.get(k) ?? null, setItem: (k, v) => m.set(k, v), removeItem: (k) => m.delete(k) }; };

test("round trip: story, position, health and beaten enemies come back", () => {
  const s = createState(room, propDefs), story = createStory();
  story.apply({ met_melvin: true, q_ledger_started: true, discoveries: { add: 2 } });
  story.visit("melvin-greeting"); story.visit("melvin-greeting");
  s.player.x = 12.5; s.player.y = 20.25; s.player.hp = 2;
  s.enemies[0].hp = 0; s.targets[0].hp = 1;
  const text = JSON.stringify(makeSave(s, story));

  const s2 = createState(room, propDefs), story2 = createStory();
  const clean = sanitizeSave(JSON.parse(text), room, PLAYER_MAX_HP);
  assert.ok(clean);
  story2.load(clean.story); restoreState(s2, clean);
  assert.equal(story2.get("met_melvin"), true);
  assert.equal(story2.get("discoveries"), 2);
  assert.equal(story2.visit("melvin-greeting"), 2, "visit counts survive (rotating lines continue)");
  assert.deepEqual([s2.player.x, s2.player.y, s2.player.hp], [12.5, 20.25, 2]);
  assert.equal(s2.enemies[0].hp, 0);
  assert.equal(s2.enemies[0].mode, "dead");
  assert.equal(s2.enemies[1].hp, s2.enemies[1].maxHp, "unbeaten enemies are untouched");
  assert.equal(s2.targets[0].hp, 1);
});

test("a wooden tankard hit leaves the same fractional health after loading", () => {
  const bridge = companyRooms.dry_crossing;
  const state = createState(bridge, propDefs);
  const hen = state.enemies[0];
  Object.assign(state.player, { x: hen.x, y: hen.y + 1, facing: { x: 0, y: -1 } });
  setMugTier(state.player.loadout, 2);
  for (let i = 0; i < 10; i++) step(state, { moveX: 0, moveY: 0, attack: i === 0 }, 1 / 60);
  assert.equal(hen.hp, 0.5);
  const save = makeSave(state, createStory({ co_walk: true, mug_tier: 2 }));
  const restored = createState(bridge, propDefs);
  restoreState(restored, sanitizeSave(JSON.parse(JSON.stringify(save)), bridge, PLAYER_MAX_HP));
  assert.equal(restored.enemies[0].hp, hen.hp);

  const practice = createState(room, propDefs);
  practice.targets[0].hp = 1.875;
  const loaded = createState(room, propDefs);
  restoreState(loaded, sanitizeSave(makeSave(practice, createStory()), room, PLAYER_MAX_HP));
  assert.equal(loaded.targets[0].hp, 1.875);
});

test("a defeated Jim is not saved", () => {
  const s = createState(room, propDefs);
  s.player.defeated = true;
  assert.equal(makeSave(s, createStory()), null);
});

test("bad or foreign data is rejected, never thrown on", () => {
  const good = makeSave(createState(room, propDefs), createStory());
  for (const bad of [null, undefined, 5, "x", [], {}, { ...good, v: 3 }, { ...good, room: "elsewhere" },
    { ...good, player: { x: "a", y: 1, hp: 3 } }, { ...good, player: { x: 999, y: 1, hp: 3 } }, { ...good, player: null }]) {
    assert.equal(sanitizeSave(bad, room, PLAYER_MAX_HP), null, JSON.stringify(bad)?.slice(0, 60));
  }
});

test("hostile values are cleaned: bad flag names, huge numbers, impossible health", () => {
  const raw = makeSave(createState(room, propDefs), createStory());
  raw.story = { flags: { ok_flag: true, "__proto__": true, "Bad-Name": true, big: 1e12, text: "yes", n: 4 }, visits: { "melvin-greeting": 3, "../x": 1, neg: -2 } };
  raw.player.hp = 99;
  raw.enemies = { "grunt-1": -5, "grunt-2": 2.5, ok: 1, huge: 100, invalid: NaN, text: "2" };
  const c = sanitizeSave(raw, room, PLAYER_MAX_HP);
  assert.deepEqual(c.story.flags, { ok_flag: true, n: 4 });
  assert.deepEqual(c.story.visits, { "melvin-greeting": 3 });
  assert.equal(c.player.hp, PLAYER_MAX_HP);
  assert.deepEqual(c.enemies, { "grunt-2": 2.5, ok: 1 });
  assert.equal(({}).polluted, undefined);
});

test("a saved position that is now inside a wall is pushed out", () => {
  const s = createState(room, propDefs);
  const wall = s.colliders.find((c) => c.kind !== "npc" && c.w >= 1);
  restoreState(s, { player: { x: wall.x, y: wall.y, hp: 3 }, enemies: {}, targets: {} });
  const inside = Math.abs(s.player.x - wall.x) < wall.w / 2 && Math.abs(s.player.y - wall.y) < wall.h / 2;
  assert.equal(inside, false);
});

test("store: writes only on change, survives corrupt JSON and blocked storage, can be cleared", () => {
  const st = fakeStorage();
  const store = createSaveStore({ storage: st });
  const a = makeSave(createState(room, propDefs), createStory(), 1);
  assert.equal(store.write(a), true);
  assert.equal(store.write({ ...a, savedAt: 2 }), false, "only the timestamp changed");
  const b = { ...a, player: { ...a.player, x: 5 } };
  assert.equal(store.write(b), true);
  assert.deepEqual(store.read().player.x, 5);
  st.m.set(saveKey("test"), "{not json");
  assert.equal(store.read(), null);
  store.clear();
  assert.equal(st.m.has(saveKey("test")), false);
  const none = createSaveStore({ storage: null });
  assert.equal(none.available, false);
  assert.equal(none.write(a), false);
  assert.equal(none.read(), null);
  const throwing = createSaveStore({ storage: { getItem() { throw new Error("blocked"); }, setItem() { throw new Error("full"); }, removeItem() { throw new Error("x"); } } });
  assert.equal(throwing.read(), null);
  assert.equal(throwing.write(a), false);
  assert.doesNotThrow(() => throwing.clear());
});

test("campaigns keep separate saves; the old single save migrates into the test campaign", () => {
  const st = fakeStorage();
  const a = makeSave(createState(room, propDefs), createStory(), 1);
  st.m.set(SAVE_KEY, JSON.stringify(a));
  const test1 = createSaveStore({ storage: st, campaign: "test" });
  assert.ok(test1.read(), "legacy save found");
  assert.equal(st.m.has(SAVE_KEY), false, "legacy key moved");
  assert.ok(st.m.has(saveKey("test")));
  const real = createSaveStore({ storage: st, campaign: "real" });
  assert.equal(real.read(), null, "other campaign untouched");
  real.write({ ...a, player: { ...a.player, x: 7 } });
  assert.equal(test1.read().player.x, a.player.x);
  assert.equal(lastCampaign(st), "real");
  const list = listSaves([{ id: "test", label: "T" }, { id: "real", label: "R" }, { id: "none", label: "N" }], st);
  assert.deepEqual(list.map((c) => c.hasSave), [true, true, false]);
});

test("clearing an unopened legacy slot prevents the old game from returning", () => {
  const st = fakeStorage();
  st.setItem(SAVE_KEY, JSON.stringify(makeSave(createState(room, propDefs), createStory())));
  const store = createSaveStore({ storage: st });
  store.clear();
  assert.equal(store.read(), null);
});

test("a failed Continue pointer update does not invalidate a successful save", () => {
  const st = fakeStorage();
  const store = createSaveStore({ storage: { ...st, setItem(k, v) {
    if (k !== saveKey("test")) throw new Error("full");
    st.setItem(k, v);
  } } });
  const save = makeSave(createState(room, propDefs), createStory());
  assert.equal(store.write(save), true);
  assert.equal(store.isCurrent(save), true);
  st.removeItem(saveKey("test"));
  assert.equal(store.isCurrent(save), false);
  assert.equal(store.write(save), true);
});

test("restoring a save inside an unlocked gate keeps Jim in place", () => {
  const state = createState(room, propDefs);
  const gate = state.gates[0];
  const story = createStory({ [gate.openWhen]: true });
  const save = makeSave(state, story);
  Object.assign(save.player, { x: gate.x, y: gate.y });
  restoreState(state, sanitizeSave(save, room, PLAYER_MAX_HP));
  assert.equal(state.player.y, gate.y);
  assert.equal(gate.open, true);
});

import { newAdventureSave } from "../src/save/newAdventure.js";
import { adventureSlot, adventureRoute, CURRENT_ROUND, adventureQuery, validLaunch, EXPANDED_ROUND, LAST_ROUND, ORIGINAL } from "../src/save/slots.js";
import { createSlotMenu } from "../src/ui/slotMenu.js";
import { storyRooms } from "../src/data/storyRooms.js";

test("three independent Adventure slots preserve the previous save and reject stale writes", () => {
  const storage = fakeStorage();
  const save = { v: 2, room: "schnitzelfritz_01", player: { x: 15, y: 21, hp: 4 }, story: { flags: { dry_job: true } } };
  storage.setItem(saveKey("adventure"), JSON.stringify(save));
  const open = id => adventureSlot(id, storage);
  assert.throws(() => open(4), RangeError);
  const oldTab = open(1);
  assert.equal(oldTab.name, "Player 1");
  assert.equal(oldTab.rename("Nell"), true);
  assert.equal(open(1).read().story.flags.dry_job, true);
  assert.ok(open(2).create("  Zeke X  ", save));
  assert.ok(open(3).create("Jim", save));
  assert.equal(open(2).name, "Zeke X");
  assert.equal(open(2).create("Overwrite", save), false);
  assert.ok(open(2).write({ ...save, room: "dry_garden" }));
  assert.equal(open(3).read().room, save.room);
  assert.ok(open(1).remove());
  assert.equal(oldTab.write(save), false);
  assert.ok(open(1).create("Fran", save));
  assert.equal(oldTab.write(save), false);
  assert.equal(oldTab.remove(), false);
  assert.equal(open(1).name, "Fran");
  assert.equal(open(2).read().room, "dry_garden");
});

test("unreadable slot data requires explicit deletion and cannot erase a replacement", () => {
  const storage = fakeStorage();
  const key = saveKey("adventure");
  const save = makeSave(createState(room, propDefs), createStory());
  storage.setItem(key, '{"v":2,');
  assert.equal(adventureSlot(1, storage).create("New", save), false);
  const menu = createSlotMenu({ storage });
  assert.match(menu.view().items[0], /unreadable/i);
  menu.pick(0);
  assert.deepEqual(menu.view().items, ["Delete", "Back"]);
  menu.pick(0);
  assert.equal(menu.view().items[menu.view().selected], "Keep save");
  menu.pick();
  assert.equal(storage.getItem(key), '{"v":2,');
  menu.pick(0);
  storage.setItem(key, JSON.stringify(save));
  menu.pick(1);
  assert.deepEqual(adventureSlot(1, storage).read(), save);
  storage.setItem(key, "null");
  const retry = createSlotMenu({ storage });
  retry.pick(0);
  retry.pick(0);
  retry.pick(1);
  assert.equal(storage.getItem(key), null);
});

test("storage read failures never authorize creation or show a free slot", () => {
  let writes = 0;
  const storage = {
    getItem() { throw new Error("blocked"); },
    setItem() { writes += 1; }
  };
  const menu = createSlotMenu({ storage });
  assert.match(menu.view().items[0], /unavailable/i);
  menu.pick(0);
  assert.equal(menu.view().screen, "slots");
  assert.match(menu.view().heading, /storage/i);
  const save = makeSave(createState(room, propDefs), createStory());
  assert.equal(adventureSlot(1, storage).create("Jim", save), false);
  assert.equal(writes, 0);
});

test("Continue explains invalid positions without leaving the menu or rewriting the save", () => {
  const storage = fakeStorage();
  const save = makeSave(createState(companyRooms.dry_arrival, propDefs), createStory());
  save.player.x = -100;
  const key = saveKey("adventure");
  storage.setItem(key, JSON.stringify(save));
  const picker = createSlotMenu({ storage });
  picker.pick(0);
  assert.equal(picker.pick(0), undefined);
  assert.match(picker.view().heading, /cannot be loaded/i);
  assert.equal(storage.getItem(key), JSON.stringify(save));
});

test("Continue accepts the original unnamed version one Adventure slot", () => {
  const storage = fakeStorage();
  const legacy = { v: 1, room: "dry_meadow", player: { x: 16, y: 12, hp: 3 } };
  storage.setItem(saveKey("adventure"), JSON.stringify(legacy));
  const menu = createSlotMenu({ storage });
  menu.pick(0);
  assert.equal(menu.pick(0), "slot:1");
  assert.deepEqual(adventureSlot(1, storage).read(), legacy);
});

test("a stale Continue cannot start another player's replacement run", () => {
  const storage = fakeStorage();
  const save = makeSave(createState(room, propDefs), createStory());
  const open = () => adventureSlot(1, storage);
  assert.ok(open().create("First", save));
  const menu = createSlotMenu({ storage });
  menu.pick(0);
  assert.ok(open().remove());
  assert.ok(open().create("Second", save));
  assert.equal(menu.pick(0), undefined);
  assert.match(menu.view().heading, /reopen/i);
  assert.equal(open().name, "Second");
});

test("renaming back to the original name checks the latest stored name", () => {
  const storage = fakeStorage();
  const open = () => adventureSlot(1, storage);
  assert.ok(open().create("Jim", makeSave(createState(room, propDefs), createStory())));
  const slot = open();
  assert.ok(open().rename("Melvin"));
  assert.ok(slot.rename("Jim"));
  assert.equal(open().name, "Jim");
});

test("slot picker requires a name, defaults deletion to keep and deletes only after confirmation", () => {
  const storage = fakeStorage();
  let name = " ";
  const menu = createSlotMenu({ storage, input: () => name, freshSave: () => makeSave(createState(companyRooms.dry_arrival, propDefs), createStory()) });
  menu.pick(1); menu.pick();
  assert.equal(menu.view().screen, "create");
  name = "Mel";
  assert.equal(menu.pick(), "slot:2");
  const picker = createSlotMenu({ storage });
  picker.pick(1); picker.pick(2);
  assert.match(picker.view().heading, /sure.*Mel/);
  picker.pick();
  assert.equal(picker.pick(0), "slot:2");
  picker.pick(2); picker.pick(1);
  assert.equal(adventureSlot(2, storage).occupied, false);
});

test("travel checkpoints are isolated by slot and run and discard leaves the explicit save intact", () => {
  const storage = fakeStorage();
  const durable = createSaveStore({ storage });
  const state = createState(room, propDefs);
  const story = createStory();
  durable.write(makeSave(state, story));
  const original = durable.read();
  const session = createSession("adventure.1", "a", storage);
  story.apply({ lesson_foam: -1 });
  const next = makeSave(state, story);
  assert.ok(session.write(next, 23));
  assert.deepEqual(session.read().save.story.flags, next.story.flags);
  assert.equal(session.read().introTime, 23);
  assert.equal(createSession("adventure.2", "a", storage).read(), null);
  const replacement = createSession("adventure.1", "replacement", storage);
  assert.equal(replacement.read(), null);
  assert.deepEqual(replacement.inspect(), { checkpoint: null, replaced: true });
  assert.equal(session.inspect().replaced, false);
  session.clear();
  assert.deepEqual(replacement.inspect(), { checkpoint: null, replaced: false });
  assert.equal(session.read(), null);
  assert.ok(original);
  assert.deepEqual(durable.read(), original);
});

test("shared Halls preserve each Adventure's route through travel, checkpoints, rename and Continue",()=>{
  const storage=fakeStorage();
  const open=id=>adventureSlot(id,storage);
  const start=createState(companyRooms.wild_halls,propDefs);
  const story=createStory({mug_tier:2,co_wake:true,uw_b:true});
  const untagged=makeSave(start,story);
  storage.setItem(saveKey("adventure"),JSON.stringify(untagged));
  assert.ok(open(2).create("Fresh",untagged));
  assert.equal(open(2).read().route,EXPANDED_ROUND);
  storage.setItem(saveKey("adventure")+".3",JSON.stringify({...untagged,route:LAST_ROUND,runId:"existing"}));
  assert.equal(storage.getItem(saveKey("adventure")),JSON.stringify(untagged));
  assert.equal(adventureRoute({room:"wild_halls",story:{flags:{co_supper:true}}}),ORIGINAL);
  for(const [id,route,destination] of [[1,ORIGINAL,"dry_root_v2"],[2,EXPANDED_ROUND,"uw_1"],[3,LAST_ROUND,"uw_1"]]){
    const slot=open(id);
    assert.equal(slot.route,route);
    const session=createSession("adventure."+id,slot.read().runId,storage);
    assert.ok(session.write(slot.read(),null));
    const record=session.read().save;
    assert.equal(adventureRoute(record),route);
    const rooms=storyRooms(route,record);
    if (route !== ORIGINAL) {
      assert.equal(!!rooms.uw_1.interactables.find(i=>i.id==="tc4_tally"),route===EXPANDED_ROUND);
      const later=storyRooms(route,{story:{flags:{co_friends:true,tc3_bitter_accepted:true}}});
      assert.equal(later.dry_tap.npcs.some(n=>n.id==="mike-mcgurk"),route===EXPANDED_ROUND);
    }
    assert.equal(rooms.dry_forest.exits.find(e=>e.id==="east").to.room,destination);
    const state=createState(rooms.wild_halls,propDefs);
    state.route=route;
    assert.equal(makeSave(state,story).route,route);
    const travel=makeTransitionSave(state,story,{room:destination,...rooms[destination].playerStart});
    assert.ok(session.write(travel,null));
    assert.equal(session.read().save.route,route);
    assert.ok(slot.write({...travel,route:route===ORIGINAL?LAST_ROUND:ORIGINAL}));
    assert.ok(slot.rename("Slot "+id));
    assert.equal(open(id).read().route,route);
    const menu=createSlotMenu({storage});
    menu.pick(id-1);
    assert.equal(menu.pick(0),"slot:"+id);
  }
});

test("a failed room change leaves both reload and Continue in the departing room", () => {
  const tab = fakeStorage(), disk = fakeStorage();
  const session = createSession("test4.0", undefined, tab);
  const store = createSaveStore({campaign:"test4",storage:disk,remember:false});
  const origin = {v:2,room:"dry_tap"}, destination = {v:2,room:"dry_village"};
  assert.ok(store.write(origin));
  const block = () => { throw Error("quota"); };
  const saveDisk = disk.setItem, saveTab = tab.setItem;
  disk.setItem = block;
  assert.equal(session.writeArrival(destination,store),false);
  assert.equal(session.read(),null);
  assert.ok(session.write(origin,17));
  const before = session.read();
  assert.equal(session.writeArrival(destination,store),false);
  assert.deepEqual(session.read(),before);
  disk.setItem = saveDisk;
  tab.setItem = block;
  assert.equal(session.writeArrival(destination,store),false);
  assert.deepEqual(session.read(),before);
  assert.equal(store.read().room,origin.room);
  tab.setItem = saveTab;
  assert.ok(session.writeArrival(destination,store));
  assert.deepEqual(session.read().save,destination);
  assert.equal(store.read().room,destination.room);
  assert.ok(session.writeArrival(origin,null));
  assert.equal(store.read().room,destination.room);
});

test("both Dev stories save and reset independently while Adventure is paused",()=>{
  const storage=fakeStorage(),tab=fakeStorage();
  const adventure=saveKey("adventure");
  const save=makeSave(createState(companyRooms.wild_halls,propDefs),createStory());
  storage.setItem(adventure,JSON.stringify(save));
  const created=adventureSlot(2,storage);
  assert.ok(created.create("New",save));
  const slot=adventureSlot(2,storage);
  const paused=createSession("adventure.2",slot.read().runId,tab);
  assert.ok(paused.write(slot.read(),12));
  const dev=id=>({store:createSaveStore({campaign:id,storage,remember:false}),session:createSession(id+".0",undefined,tab)});
  for(const id of ["test2","test3"]){
    const {store,session}=dev(id);
    assert.ok(store.write(save) && session.write(save,0));
  }
  const devBytes=()=>["test2","test3"].map(id=>[storage.getItem(saveKey(id)),tab.getItem("jim.play."+id+".0")]);
  const before=devBytes();
  assert.ok(slot.rename("Renamed") && paused.write(slot.read(),18));
  assert.deepEqual(devBytes(),before);
  const keep=()=>[storage.getItem(adventure),storage.getItem(adventure+".2"),tab.getItem("jim.play.adventure.2"),lastCampaign(storage)];
  const snapshot=keep();
  for(const [i,id] of ["test2","test3"].entries()){
    const other=devBytes()[1-i];
    const {store,session}=dev(id);
    store.clear();session.clear();
    assert.deepEqual(devBytes()[1-i],other);
    assert.deepEqual(keep(),snapshot);
  }
});

test("unreadable development slots still require New Game confirmation", () => {
  const storage = fakeStorage();
  const campaigns = [{ id: "test4", development: true }];
  assert.equal(listSaves(campaigns, storage)[0].hasSave, false);
  for (const text of ["", "{", "null", '{"v":999}']) {
    storage.setItem(saveKey("test4"), text);
    const [slot] = listSaves(campaigns, storage);
    assert.equal(slot.hasSave, true);
    assert.equal(slot.room, null);
    assert.equal(storage.getItem(saveKey("test4")), text);
  }
});

test("Start the Adventure provides three current slots beside three untouched earlier adventures", () => {
  const storage = fakeStorage(), key = saveKey("adventure");
  const older = [undefined, LAST_ROUND, EXPANDED_ROUND].map((route, i) => {
    const raw = JSON.stringify({ v:1, room:i ? "wild_halls" : "dry_meadow", route,
      player:i ? {x:52,y:80} : {x:16,y:12}, playerName:"Past "+i });
    storage.setItem(key + (i ? "." + (i+1) : ""),raw);
    return raw;
  });
  const dev = saveKey("test5");
  storage.setItem(dev, "separate");
  const menu = id => createSlotMenu({storage, currentEdition:true, freshSave:()=>newAdventureSave(propDefs), input:()=>"New "+id});
  for (const id of [1,2,3]) {
    const picker = menu(id);
    assert.equal(picker.view().items[3],"Previous Adventures");
    picker.pick(id-1);
    assert.equal(picker.pick(0),"slot:"+id+":v3");
    const slot = adventureSlot(id, storage, true), record = slot.read();
    assert.equal(record.playerName,"New "+id);
    assert.equal(record.campaign,"adventure");
    assert.equal(adventureRoute(record),CURRENT_ROUND);
    assert.equal(record.room,"wild_halls");
    assert.deepEqual(record.story.flags,{mug_tier:2,uw_b:true});
    assert.equal(record.inventory.equippedWeapon,"wooden_tankard");
    assert.ok(storyRooms(slot.route,record)[record.room].test5);
    assert.equal(adventureQuery(slot),"&bank=v3&slot="+id);
    const again = menu(id);
    again.pick(3);
    assert.equal(again.view().items[id-1],id+"    Past "+(id-1));
    again.pick(id-1);
    assert.equal(again.pick(0),"slot:"+id);
    assert.equal(adventureQuery(adventureSlot(id,storage)),"&slot="+id);
  }
  assert.equal(storage.getItem(dev),"separate");
  assert.deepEqual(["",".2",".3"].map(s=>storage.getItem(key+s)),older);
});

test("Adventure v3 guards newer progress, rename, stale sessions, replacement and failed writes", () => {
  const storage = fakeStorage(), tab = fakeStorage();
  const open = () => adventureSlot(1,storage,true);
  const session = slot => createSession(slot.scope,slot.read().runId,tab,slot.revision);
  const start = newAdventureSave(propDefs);
  assert.ok(open().create("Maeve",start));
  const first = open(), other = open();
  const previous = session(first);
  assert.ok(previous.write(start,3));
  assert.ok(open().rename("Saoirse"));
  const progress = {...start, story:{flags:{co_pint:true}}};
  assert.ok(other.write(progress));
  assert.ok(other.isCurrent(progress));
  assert.equal(open().name,"Saoirse");
  assert.equal(first.write(start),false);
  assert.equal(first.remove(),false);
  assert.equal(first.rename("Outdated"),false);
  assert.deepEqual(session(open()).inspect(),{checkpoint:null,replaced:false});
  const fresh = session(other);
  assert.ok(fresh.write(progress,4));
  const original = storage.setItem;
  storage.setItem = () => { throw Error("quota"); };
  assert.equal(other.write(start),false);
  storage.setItem = original;
  assert.equal(session(open()).read().introTime,4);
  assert.ok(other.isCurrent(progress));
  assert.ok(open().remove());
  assert.ok(open().create("Niamh",start));
  assert.ok(session(open()).inspect().replaced);
  assert.equal(other.write(progress),false);
  assert.equal(open().name,"Niamh");
});

test("Adventure v3 never infers a different bank from corrupted, mixed or duplicate links", () => {
  const valid = s => validLaunch(new URLSearchParams("campaign=adventure&"+s));
  assert.ok(valid("slot=2&skiptitle=1"));
  assert.ok(valid("slot=2&bank=v3&skiptitle=1&playing=1"));
  for (const bad of ["bank=v3","slot=0","slot=01","slot=2&slot=1","slot=1&bank=v4","bank=v3&bank=v3&slot=1",
    "slot=2&bank=v3&chapter=woods","slot=1&bank=v3&room=uw_1","slot=2&campaign=test5","slot=1&bank=v3&newgame=1"])
    assert.equal(valid(bad),false,bad);
  const storage = fakeStorage(), start = newAdventureSave(propDefs), key = saveKey("adventure.v3.2");
  for (const bytes of ["{","null",JSON.stringify({...start,route:EXPANDED_ROUND}),JSON.stringify({...start,player:null})]) {
    storage.setItem(key,bytes);
    const slot = adventureSlot(2,storage,true);
    assert.ok(slot.occupied && slot.unreadable);
    assert.equal(slot.read(),null);
    assert.equal(slot.create("Other",start),false);
    assert.equal(storage.getItem(key),bytes);
  }
});
