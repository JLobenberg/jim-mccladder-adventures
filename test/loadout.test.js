// Half 2 of the pilot: mug tiers, drinks, fill, drops, pickups and their saves.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createState, step, snapshot, restoreState, PLAYER_MAX_HP, ENEMIES, indexDefs, activeColliders } from "../src/sim/index.js";
import { readWeapons, equipWeapon, vessels, createLoadout, swapVessel, setMugTier, setDrink, topUp, capacity, swingMods, slowFactor } from "../src/sim/loadout.js";
import { resolveCircleAabb } from "../src/sim/collision.js";
import { createStory } from "../src/story/story.js";
import { createDialogue } from "../src/dialogue/dialogue.js";
import { makeSave, makeTransitionSave, sanitizeSave } from "../src/save/save.js";
import { createInventoryMenu } from "../src/ui/inventoryMenu.js";
import { addItem, countOf, createInventory, upgradeMug } from "../src/sim/inventory.js";
import { canRelease } from "../src/sim/groundItems.js";
import * as items from "../src/data/items.js";
import { ROOMS } from "../src/data/rooms.js";

const json = (p) => JSON.parse(readFileSync(p, "utf8"));
const conversations = json("assets/dialogue/dialogue.json").conversations;
const propDefs = { ...indexDefs(json("assets/props/manifest.json"), "props", "./assets"), ...indexDefs(json("assets/buildings/manifest.json"), "buildings", "./assets") };

const arena = (enemies = [], extra = {}) => ({ id: "arena", bounds: { minX: 0, minY: 0, maxX: 30, maxY: 30 }, playerStart: { x: 15, y: 15 }, props: [], enemies, ...extra });
const IDLE = { moveX: 0, moveY: 0, attack: false };
const SWING = { moveX: 0, moveY: 0, attack: true };
// Jim faces east and swings once; runs the whole swing (and a bit more).
function swingOnce(s, ticks = 40) { s.player.facing = { x: 1, y: 0 }; for (let t = 0; t < ticks; t++) step(s, t === 0 ? SWING : IDLE, 1 / 60); }
// Put an enemy right in front of Jim and keep it from wandering into attacks.
const withEnemy = (kind, loadoutSetup) => {
  const s = createState(arena([{ id: "e", kind, x: 16.3, y: 15 }]), {});
  if (loadoutSetup) loadoutSetup(s.player.loadout);
  return s;
};

// ---- data ---------------------------------------------------------------------------------
test("items data: five mug tiers, four drinks, resources, and the ranged shot still locked", () => {
  assert.equal(items.STATUS, "integrated");
  assert.deepEqual(items.MUGS.map((m) => m.id), ["chipped_pub_glass", "wooden_tankard", "pewter_stein", "copper_brewmaster_mug", "royal_keg_mug"]);
  assert.deepEqual(items.MUGS.map((m) => m.tier), [1, 2, 3, 4, 5]);
  for (let i = 1; i < items.MUGS.length; i++) {
    assert.ok(items.MUGS[i].damage > items.MUGS[i - 1].damage && items.MUGS[i].capacity > items.MUGS[i - 1].capacity && items.MUGS[i].reach >= items.MUGS[i - 1].reach, `tier ${i + 1} is better`);
  }
  assert.deepEqual(items.DRINKS.map((d) => d.id), ["lager", "stout", "ipa", "shandy"]);
  assert.deepEqual(items.RESOURCES.map((r) => r.id), ["hops", "water", "forgotten_pint", "beer_refill", "tavern_tap"]);
  assert.equal(items.RANGED.unlocked, false);
  assert.equal(items.RANGED.flag, "has_jameson_shots");
  const ids = [...items.MUGS, ...items.DRINKS, ...items.RESOURCES].map((x) => x.id);
  assert.equal(new Set(ids).size, ids.length);
});

// ---- the mug ------------------------------------------------------------------------------
test("a new loadout is a full chipped pub glass of lager; a better mug arrives full", () => {
  const l = createLoadout();
  assert.deepEqual(l, { ownedWeapons:["chipped_pub_glass"], mug: "chipped_pub_glass", drink: "lager", fill: 6 });
  l.fill = 1;
  assert.equal(setMugTier(l, 1), false, "same tier: nothing changes");
  assert.equal(l.fill, 1);
  assert.equal(setMugTier(l, 2), true);
  assert.deepEqual([l.mug, l.fill, capacity(l)], ["wooden_tankard", 8, 8]);
  setMugTier(l, 99);
  assert.equal(l.mug, "royal_keg_mug");
  assert.equal(setDrink(l, "stout"), true);
  assert.equal(setDrink(l, "mead"), false);
  assert.equal(l.drink, "stout");
});

test("topUp stops at capacity and says how much it added", () => {
  const l = createLoadout();
  l.fill = 2;
  assert.equal(topUp(l, 2), 2);
  assert.equal(topUp(l, 9), 2);
  assert.equal(l.fill, 6);
  assert.equal(topUp(l, 1), 0);
});

test("a smack spends no drink and carries the mug's damage; a dry mug does half and no effect", () => {
  const l = createLoadout();
  let m = swingMods(l);
  assert.equal(l.fill, 6, "the smack is the mug itself: nothing is spent");
  assert.deepEqual([m.damage, m.drink], [1, "lager"]);
  setMugTier(l, 3);
  assert.equal(swingMods(l).damage, 2);
  l.fill = 0;
  m = swingMods(l);
  assert.deepEqual([m.damage, m.drink, m.vs], [1, null, null], "dry pewter stein: half of 2, no drink");
  assert.equal(l.fill, 0, "a dry swing spends nothing");
  setDrink(l, "shandy"); l.fill = 3;
  assert.equal(swingMods(l).damage, 1.5, "shandy: x0.75 of 2");
  setDrink(l, "ipa");
  assert.deepEqual(swingMods(l).vs.tags, ["cursed", "gas"]);
});

test("in the sim: a wooden tankard needs two swings for a grunt, a chipped glass three", () => {
  const swingsToKill = (tier) => {
    const s = withEnemy("grunt");
    setMugTier(s.player.loadout, tier);
    let n = 0;
    while (s.enemies[0].hp > 0 && n < 6) { s.enemies[0].x = 16.3; s.enemies[0].y = 15; s.player.invuln = 99; swingOnce(s); n += 1; }
    return n;
  };
  assert.equal(swingsToKill(1), 3);
  assert.equal(swingsToKill(2), 2);
  assert.equal(swingsToKill(3), 2);
  assert.equal(swingsToKill(5), 1);
});

test("a better mug reaches further", () => {
  const reachOf = (tier) => { const s = createState(arena(), {}); setMugTier(s.player.loadout, tier); s.player.facing = { x: 1, y: 0 }; for (let t = 0; t < 8; t++) step(s, t === 0 ? SWING : IDLE, 1 / 60); return snapshot(s).player.attack.hitbox.x - s.player.x; };
  assert.ok(reachOf(5) > reachOf(1));
  assert.ok(Math.abs(reachOf(1) - 0.9) < 1e-9);
});

// ---- the drinks ---------------------------------------------------------------------------
test("lager: foam knocks the enemy back further and staggers it longer than a dry mug", () => {
  const shove = (dry) => {
    const s = withEnemy("grunt", (l) => { if (dry) l.fill = 0; });
    swingOnce(s, 14); // just after the hit
    return { dx: s.enemies[0].x - 16.3, stun: s.enemies[0].stunMax };
  };
  const wet = shove(false), dry = shove(true);
  assert.ok(wet.dx > dry.dx * 1.4, `${wet.dx} vs ${dry.dx}`);
  assert.equal(wet.stun, ENEMIES.grunt.stun + 6);
  assert.equal(dry.stun, ENEMIES.grunt.stun);
});

test("stout: a hit leaves a puddle that slows enemies standing in it, then dries", () => {
  const s = withEnemy("grunt", (l) => setDrink(l, "stout"));
  swingOnce(s, 14);
  assert.equal(s.puddles.length, 1);
  assert.equal(slowFactor(s, s.puddles[0].x, s.puddles[0].y), 0.5);
  assert.equal(slowFactor(s, 0, 0), 1);
  assert.equal(snapshot(s).puddles.length, 1);
  for (let t = 0; t < 260; t++) step(s, IDLE, 1 / 60);
  assert.equal(s.puddles.length, 0, "dries after 4 seconds");
  // capped
  for (let i = 0; i < 20; i++) { s.player.loadout.fill = 5; s.enemies[0].hp = 3; s.enemies[0].x = 16.3; s.player.attack = null; swingOnce(s, 14); }
  assert.ok(s.puddles.length <= 8);
});

test("a chasing enemy is slower inside a puddle", () => {
  const dist = (puddle) => {
    const s = createState(arena([{ id: "e", kind: "grunt", x: 20, y: 15 }]), {});
    if (puddle) s.puddles.push({ x: 19, y: 15, r: 3, ttl: 9999 });
    for (let t = 0; t < 30; t++) step(s, IDLE, 1 / 60);
    return 20 - s.enemies[0].x;
  };
  assert.ok(dist(true) < dist(false) * 0.6);
});

test("IPA: double damage against the cursed (shambler) but not a grunt", () => {
  const hpAfter = (kind) => { const s = withEnemy(kind, (l) => setDrink(l, "ipa")); swingOnce(s, 14); return s.enemies[0].hp; };
  assert.equal(hpAfter("shambler"), ENEMIES.shambler.hp - 2);
  assert.equal(hpAfter("grunt"), ENEMIES.grunt.hp - 1);
});

test("shandy: less damage, but a kill heals a heart", () => {
  const s = withEnemy("grunt", (l) => setDrink(l, "shandy"));
  s.enemies[0].hp = 0.5;
  s.player.hp = 3;
  swingOnce(s, 14);
  assert.ok(s.enemies[0].hp <= 0);
  assert.equal(s.player.hp, 4);
  const full = withEnemy("grunt", (l) => setDrink(l, "shandy"));
  full.enemies[0].hp = 0.5; full.player.hp = PLAYER_MAX_HP;
  swingOnce(full, 14);
  assert.equal(full.player.hp, PLAYER_MAX_HP, "never above max");
});

// ---- drops and pickups -------------------------------------------------------------------------
test("a defeated chicken drops water and a shambler two hops, once; walking over them collects them", () => {
  const s = createState(arena([{ id: "c", kind: "chicken", x: 16.3, y: 15 }, { id: "z", kind: "shambler", x: 10, y: 15 }]), {});
  s.enemies[0].hp = 0; s.enemies[1].hp = 0;
  step(s, IDLE, 1 / 60);
  assert.deepEqual(s.pickups.map((k) => k.kind).sort(), ["hops", "hops", "water"]);
  step(s, IDLE, 1 / 60);
  assert.equal(s.pickups.length, 3, "not dropped twice");
  // Jim steps over the water
  const water = s.pickups.find((k) => k.kind === "water");
  s.player.x = water.x; s.player.y = water.y;
  step(s, IDLE, 1 / 60);
  assert.equal(s.pickups.length, 2);
  assert.deepEqual(s.events.map((e) => [e.type, e.kind, e.drop]), [["pickup", "water", true]]);
  assert.equal(snapshot(s).pickups.length, 2);
});

test("drops fade after thirty seconds", () => {
  const s = createState(arena([{ id: "c", kind: "chicken", x: 3, y: 3 }]), {});
  s.enemies[0].hp = 0;
  step(s, IDLE, 1 / 60);
  assert.equal(s.pickups.length, 1);
  for (let t = 0; t < 1810; t++) step(s, IDLE, 1 / 60);
  assert.equal(s.pickups.length, 0);
  assert.equal(s.events.length, 0, "an expired drop is not a pickup");
});

test("enemies restored as already beaten drop nothing", () => {
  const s = createState(arena([{ id: "c", kind: "chicken", x: 3, y: 3 }]), {});
  restoreState(s, { player: { x: 15, y: 15, hp: 5 }, enemies: { c: 0 }, targets: {} });
  step(s, IDLE, 1 / 60);
  assert.equal(s.pickups.length, 0);
});

test("a forgotten pint tops the mug up, is taken only once, and stays gone after a respawn", () => {
  const room = arena([], { pickups: [{ id: "pint_a", kind: "forgotten_pint", x: 15.2, y: 15 }] });
  const s = createState(room, {});
  s.player.loadout.fill = 1;
  assert.equal(s.pickups.length, 1);
  step(s, IDLE, 1 / 60);
  assert.equal(s.player.loadout.fill, 4);
  assert.deepEqual(s.events.map((e) => [e.id, e.drop]), [["pint_a", false]]);
  assert.ok(s.collected.has("pint_a"));
  s.player.hp = 0; s.player.defeated = true; s.respawnIn = 1;
  step(s, IDLE, 1 / 60);
  assert.equal(s.pickups.length, 0, "not back after the respawn");
  assert.equal(s.player.loadout.fill, 6, "respawn refills the mug");
  const next = createState(room, {});
  next.collected.add("pint_a");
  assert.equal(snapshot(next).pickups.length, 1, "createState itself lists it; main removes the ones the story says are taken");
});

test("every placed pickup sits in the open", () => {
  for (const room of Object.values(ROOMS)) {
    const s = createState(room, propDefs);
    const ids = (room.pickups || []).map((k) => k.id);
    assert.equal(new Set(ids).size, ids.length);
    for (const k of room.pickups || []) {
      assert.match(`got_${k.id}`, /^[a-z][a-z0-9_]*$/, "the story flag name must be valid");
      for (const c of activeColliders(s)) assert.equal(resolveCircleAabb({ x: k.x, y: k.y }, 0.4, c), false, `${k.id} is inside ${c.id}`);
    }
  }
});

// ---- saves ------------------------------------------------------------------------------------------
test("the drink and the fill are saved and restored; a bad drink in a save is ignored", () => {
  const room = ROOMS.clearing_01;
  const s = createState(room, propDefs);
  setDrink(s.player.loadout, "stout"); s.player.loadout.fill = 2;
  const save = JSON.parse(JSON.stringify(makeSave(s, createStory())));
  assert.deepEqual(save.loadout, { drink: "stout", fill: 2 });
  const clean = sanitizeSave(save, room, PLAYER_MAX_HP);
  assert.deepEqual(clean.loadout, { drink: "stout", fill: 2 });
  const fresh = createState(room, propDefs);
  restoreState(fresh, clean);
  assert.deepEqual([fresh.player.loadout.drink, fresh.player.loadout.fill], ["stout", 2]);
  assert.equal(sanitizeSave({ ...save, loadout: { drink: "mead", fill: 2 } }, room, PLAYER_MAX_HP).loadout, null);
  assert.equal(sanitizeSave({ ...save, loadout: { drink: "ipa", fill: -3 } }, room, PLAYER_MAX_HP).loadout, null);
  const old = { ...save }; delete old.loadout;
  assert.equal(sanitizeSave(old, room, PLAYER_MAX_HP).loadout, null, "old saves without a loadout still load");
  // a fill larger than the mug is clamped on restore
  restoreState(fresh, { ...clean, loadout: { drink: "lager", fill: 99 } });
  assert.equal(fresh.player.loadout.fill, 6);
  // transitions keep the mug
  const t = makeTransitionSave(s, createStory(), { room: "rotten_woods_01", x: 18, y: 25 });
  assert.deepEqual(t.loadout, { drink: "stout", fill: 2 });
});

// ---- the story that feeds the mug ------------------------------------------------------------
function talk(story, id, pick) {
  const d = createDialogue({ conversations, story, charsPerSecond: 1000 });
  assert.ok(d.open(id, "x"));
  for (let i = 0; i < 80 && d.isOpen; i++) {
    d.update(5);
    if (d.choosing) d.chooseIndex(pick ?? 0); else d.advance();
  }
  return d;
}

test("the toppled cart gives hops, water and the wooden tankard (once)", () => {
  const story = createStory({ woods_patrol_cleared: true });
  talk(story, "woods-cart");
  assert.deepEqual([story.get("hops"), story.get("water"), story.get("mug_tier")], [3, 2, 2]);
  talk(story, "woods-cart");
  assert.equal(story.get("hops"), 3);
});

test("the tavern tap refills; the dark tap also unlocks stout, once", () => {
  const story = createStory();
  talk(story, "tavern-tap", 0);
  assert.equal(story.get("tap_refill"), 1);
  assert.equal(story.get("drink_stout"), false);
  talk(story, "tavern-tap", 1);
  assert.equal(story.get("tap_refill"), 2);
  assert.equal(story.get("drink_stout"), true);
  const again = createDialogue({ conversations, story, charsPerSecond: 1000 });
  again.open("tavern-tap"); again.update(5);
  while (!again.choosing) { again.advance(); again.update(5); }
  assert.equal(again.view().choices.options.length, 2, "no second stout offer");
});

test("Melvin's IPA and Farty's shandy come from the story", () => {
  const story = createStory({ q_woods_started: true, q_woods_key_found: true });
  talk(story, "melvin-woods");
  assert.equal(story.get("drink_ipa"), true);
  const s2 = createStory({ met_farty: true, q_fence_checked: true });
  talk(s2, "mr-farty-pants-greeting", 0);
  assert.equal(s2.get("drink_shandy"), true);
  const s3 = createStory({ met_farty: true, q_fence_checked: true });
  talk(s3, "mr-farty-pants-greeting", 1);
  assert.equal(s3.get("drink_shandy"), false, "demanding real payment: no shandy");
});

test("the woods hold a tavern tap that Jim can reach", () => {
  assert.ok(ROOMS.rotten_woods_01.interactables.some((o) => o.id === "tavern-tap"));
});

test("every mug holds an even amount of drink, so the Foam Splash (cost 2) never strands a notch", async () => {
  const { MUGS } = await import("../src/data/items.js");
  const { ATTACKS } = await import("../src/sim/index.js");
  for (const m of MUGS) assert.equal(m.capacity % ATTACKS.splash.cost, 0, `${m.id} holds ${m.capacity}`);
});

test("tier three trades melee and guard for Blast reach without a refill or a stronger shot", () => {
  function fire(decanter) {
    const s = createState(arena(), {});
    const l = s.player.loadout;
    setMugTier(l, 2);
    assert.equal(swapVessel(l), false);
    setMugTier(l, 3, true);
    l.fill = 3;
    setDrink(l, "stout");
    if (decanter) assert.ok(swapVessel(l));
    const melee = swingMods(l);
    const guard = snapshot(s).player.guard.max;
    step(s, { ...IDLE, ranged: true }, 1/60);
    // Opening the bag mid-windup must not change a shot in progress.
    swapVessel(l);
    for (let i = 0; i < 10; i++) step(s, IDLE, 1/60);
    assert.equal(l.fill, 3);
    assert.equal(melee.drink, "stout");
    return { guard, melee, shot: s.projectiles[0] };
  }
  const close = fire(false), far = fire(true);
  assert.equal(close.guard, far.guard + 1);
  assert.ok(close.melee.damage > far.melee.damage && close.melee.reach > far.melee.reach);
  assert.equal(far.shot.range, close.shot.range * 1.25);
  assert.equal(far.shot.damage, close.shot.damage);
});

test("legacy grants preserve actual routes, including skipped tiers and independent fittings", () => {
  const old = (tier, flags={}, equippedWeapon) => readWeapons({equippedWeapon},{mug_tier:tier,...flags});
  assert.deepEqual(old(2,{},"chipped_pub_glass").ownedWeapons,["wooden_tankard"]);
  assert.deepEqual(old(2,{cart_salvaged:true}).ownedWeapons,["chipped_pub_glass","wooden_tankard"]);
  assert.deepEqual(old(3).ownedWeapons,["pewter_stein"]);
  assert.deepEqual(old(4,{wild_pint:true,dry_paid:true}).ownedWeapons,["wooden_tankard","copper_brewmaster_mug"]);
  const copper = old(4,{cart_salvaged:true,brewery_gate_unlocked:true});
  assert.deepEqual(copper.ownedWeapons,["chipped_pub_glass","wooden_tankard","copper_brewmaster_mug"]);
  const story = old(4,{dry_job:true,dry_map:true,dry_paid:true});
  assert.deepEqual(story.ownedWeapons,items.MUGS.slice(0,4).map(m=>m.id));
  const pair = old(3,{co_fittings:true,co_decanter:true});
  assert.equal(pair.mug,"hopglass_decanter");
  assert.deepEqual(pair.ownedWeapons,["wooden_tankard","pewter_stein","hopglass_decanter"]);
  const modern = readWeapons({ownedWeapons:["bogus","wooden_tankard","wooden_tankard"],equippedWeapon:"royal_keg_mug"},{});
  assert.deepEqual(modern,{mug:"wooden_tankard",ownedWeapons:["wooden_tankard"]});
});

test("older equipment stays selected across saves and doors with no refill, spill reversal or tier loss", () => {
  const room = arena(), s = createState(room,{}), story = createStory({mug_tier:5});
  const l = s.player.loadout = createLoadout(2);
  setMugTier(l,4);
  setMugTier(l,5);
  setDrink(l,"ipa");
  assert.equal(equipWeapon(l,"pewter_stein"),false);
  assert.equal(equipWeapon(l,"wooden_tankard"),true);
  assert.equal(l.fill,8);
  equipWeapon(l,"royal_keg_mug");
  assert.equal(l.fill,8);
  l.fill=1;
  equipWeapon(l,"wooden_tankard");
  for (const save of [makeSave(s,story),makeTransitionSave(s,story,{room:room.id,x:15,y:15})]) {
    const clean = sanitizeSave(JSON.parse(JSON.stringify(save)),room,5);
    const loaded = createState(room,{});
    restoreState(loaded,clean);
    assert.deepEqual(loaded.player.loadout,l);
    assert.equal(clean.story.flags.mug_tier,5);
    assert.ok(loaded.player.inventory.backpack.every(slot=>!slot));
  }
  assert.ok(vessels.every(m=>!canRelease(m.id)));
});

test("fittings are crafted once, keep their input, and cannot be farmed by switching back", () => {
  const l=createLoadout(2), inv=createInventory();
  const ctx={equippedMug:()=>l.mug,ownsWeapon:id=>l.ownedWeapons.includes(id),
    equipMug:id=>setMugTier(l,items.MUGS.find(m=>m.id===id).tier,true),flagOn:id=>id==="co_help",mugName:id=>id};
  addItem(inv,"iron_band",2);
  setMugTier(l,3);
  assert.equal(swapVessel(l),false);
  l.fill=2;
  equipWeapon(l,"wooden_tankard");
  assert.ok(upgradeMug(inv,"iron_band",ctx).ok);
  assert.ok(swapVessel(l));
  assert.equal(l.fill,2);
  equipWeapon(l,"wooden_tankard");
  assert.equal(upgradeMug(inv,"iron_band",ctx).ok,false);
  assert.equal(countOf(inv,"iron_band"),1);
  assert.equal(l.fill,2);
  assert.equal(l.ownedWeapons.length,3);
});

test("weapon focus isolates stack and grid actions, backs out to the header and restores the column", () => {
  const inv=createInventory(), l=createLoadout(2);
  setMugTier(l,4);
  addItem(inv,"hops",3);
  const menu=createInventoryMenu(inv,{equippedMug:()=>l.mug,ownsWeapon:id=>l.ownedWeapons.includes(id),
    weapons:()=>vessels.filter(m=>l.ownedWeapons.includes(m.id)),selectWeapon:id=>equipWeapon(l,id)});
  menu.move(2,0);
  menu.move(0,-1);
  assert.ok(menu.view().header);
  menu.confirm();
  assert.equal(menu.view().weapons.length,2);
  menu.clickSlot(0);
  menu.stackAction("open");
  assert.equal(menu.managing,false);
  assert.equal(menu.picked,null);
  menu.selectWeapon("royal_keg_mug");
  assert.equal(menu.view().focus,"copper_brewmaster_mug");
  menu.move(0,-1);
  assert.equal(menu.confirm().changed,true);
  assert.equal(menu.confirm().changed,false);
  assert.equal(l.mug,"wooden_tankard");
  assert.ok(menu.cancel());
  assert.ok(menu.view().header);
  menu.move(0,1);
  assert.ok(menu.view().slots[2].cursor);
  assert.equal(countOf(inv,"hops"),3);
  menu.setCursor(0);
  menu.stackAction("open");
  menu.openWeapons();
  assert.equal(menu.weaponsOpen,false);
});
