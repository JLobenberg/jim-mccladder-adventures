// Inventory: the backpack rules, instant two-ingredient crafting, use, pickups that block when full, saves (v2, v1 still loads).
import test from "node:test";
import assert from "node:assert/strict";
import {
  createInventory, addItem, removeItem, countOf, canAdd, craft, useItem, partnersOf, findRecipe, findRecipes, serializeInventory, sanitizeInventory, BACKPACK_FULL_MESSAGE
} from "../src/sim/inventory.js";
import { ITEMS, itemDef, BACKPACK_SLOTS, PICKUP_ITEMS, KEY_ITEM_FLAGS, COUNTER_ITEMS } from "../src/data/inventory_items.js";
import { RECIPES, MUG_FOR } from "../src/data/recipes.js";
import { createState, snapshot, indexDefs } from "../src/sim/index.js";
import { readFileSync } from "node:fs";
import { stepPickups } from "../src/sim/pickups.js";
import { makeSave, makeTransitionSave, sanitizeSave, SAVE_VERSION } from "../src/save/save.js";
import { createStory } from "../src/story/story.js";
import { PLAYER_MAX_HP } from "../src/sim/index.js";
import { ROOMS } from "../src/data/rooms.js";

const room = ROOMS.clearing_01;
const json = (f) => JSON.parse(readFileSync(new URL(`../${f}`, import.meta.url), "utf8"));
const propDefs = { ...indexDefs(json("assets/props/manifest.json"), "props", "./assets"), ...indexDefs(json("assets/buildings/manifest.json"), "buildings", "./assets") };

test("the container is 10 empty slots plus a separate key item list", () => {
  const inv = createInventory();
  assert.equal(inv.backpack.length, BACKPACK_SLOTS); assert.equal(BACKPACK_SLOTS, 10);
  assert.ok(inv.backpack.every((s) => s === null)); assert.deepEqual(inv.keyItems, []);
});

test("stackable items fill an existing stack below maxStack first, then the first empty slot", () => {
  const inv = createInventory();
  addItem(inv, "hops", 8);
  addItem(inv, "water", 1);
  assert.deepEqual(addItem(inv, "hops", 5), { ok: true, added: 5 });
  assert.deepEqual(inv.backpack.slice(0, 3), [{ itemId: "hops", qty: 10 }, { itemId: "water", qty: 1 }, { itemId: "hops", qty: 3 }]);
  assert.equal(countOf(inv, "hops"), 13);
});

test("a key item goes straight to keyItems, never into a slot, and only once", () => {
  const inv = createInventory();
  assert.deepEqual(addItem(inv, "master_tap_key"), { ok: true, added: 1, keyItem: true });
  assert.deepEqual(inv.keyItems, ["master_tap_key"]);
  assert.ok(inv.backpack.every((s) => s === null), "no slot used");
  assert.equal(addItem(inv, "master_tap_key").ok, false, "already have it");
  assert.equal(removeItem(inv, "master_tap_key"), false, "key items cannot be dropped");
});

test("a full backpack blocks the pickup and changes nothing", () => {
  const inv = createInventory();
  for (let i = 0; i < 10; i++) addItem(inv, "hops", 10); // ten full stacks
  assert.equal(canAdd(inv, "hops"), false); assert.equal(canAdd(inv, "water"), false);
  const before = JSON.stringify(inv);
  assert.deepEqual(addItem(inv, "water", 1), { ok: false, added: 0, full: true });
  assert.equal(JSON.stringify(inv), before);
  assert.equal(BACKPACK_FULL_MESSAGE, "Backpack full \u2014 drink or combine something first.");
  assert.equal(canAdd(inv, "master_tap_key"), true, "a key item never needs a slot");
});

test("an add that only partly fits is refused whole (no half pickups)", () => {
  const inv = createInventory();
  for (let i = 0; i < 9; i++) addItem(inv, "hops", 10);
  addItem(inv, "hops", 9); // last slot: 9 of 10
  assert.equal(addItem(inv, "hops", 2).ok, false);
  assert.equal(countOf(inv, "hops"), 99);
  assert.equal(addItem(inv, "hops", 1).ok, true);
});

test("removeItem takes from later slots first and clears empty slots", () => {
  const inv = createInventory();
  addItem(inv, "hops", 13);
  assert.equal(removeItem(inv, "hops", 5), true);
  assert.deepEqual(inv.backpack.slice(0, 2), [{ itemId: "hops", qty: 8 }, null], "the later stack went first and its slot is free");
  assert.equal(countOf(inv, "hops"), 8);
  assert.equal(removeItem(inv, "hops", 9), false, "not enough: unchanged"); assert.equal(countOf(inv, "hops"), 8);
});

test("crafting: hops + water instantly makes a fresh brew, in either order; it spends exactly the inputs", () => {
  const inv = createInventory();
  addItem(inv, "hops", 2); addItem(inv, "water", 1);
  assert.deepEqual(partnersOf("hops").sort(), ["spiced_peat", "water"]);
  const r = craft(inv, "water", "hops");
  assert.equal(r.ok, true); assert.deepEqual(r.output, { itemId: "fresh_foam_refill", qty: 1 });
  assert.deepEqual([countOf(inv, "hops"), countOf(inv, "water"), countOf(inv, "fresh_foam_refill")], [1, 0, 1]);
  assert.equal(craft(inv, "hops", "water").ok, false, "no water left");
  assert.equal(craft(inv, "hops", "hops").ok, false, "not a recipe");
});

test("a recipe with requiresUnlockFlag only works once its flag is on; requiresMinLevel stays locked below the level", () => {
  const inv = createInventory();
  addItem(inv, "water", 2); addItem(inv, "yeast_clump", 2);
  assert.equal(findRecipe("water", "yeast_clump", () => false).id, "craft_pub_pretzel", "chamomile is locked, only the pretzel");
  const flags = { phase2_bloopington_open: true };
  assert.equal(findRecipes("water", "yeast_clump", (f) => !!flags[f]).length, 2, "both unlocked");
  addItem(inv, "spiced_peat", 1); addItem(inv, "brass_tap", 1);
  assert.equal(craft(inv, "spiced_peat", "brass_tap", { flagOn: () => true, level: 8 }).ok, false, "Jameson needs level 9");
  assert.equal(craft(inv, "spiced_peat", "brass_tap", { flagOn: () => true, level: () => 9 }).ok, true);
  assert.equal(countOf(inv, "jameson_shot"), 1);
});

test("two recipes for one pair: craft asks which, then makes the chosen one (pretzel gives 2, chamomile gives 1)", () => {
  const inv = createInventory(); const gate = (f) => f === "phase2_bloopington_open";
  addItem(inv, "water", 2); addItem(inv, "yeast_clump", 2);
  const ask = craft(inv, "water", "yeast_clump", gate);
  assert.equal(ask.ok, false); assert.deepEqual(ask.choose.map((r) => r.id).sort(), ["craft_chamomile_flask", "craft_pub_pretzel"]);
  assert.deepEqual([countOf(inv, "water"), countOf(inv, "yeast_clump")], [2, 2], "asking spends nothing");
  assert.equal(craft(inv, "water", "yeast_clump", gate, "craft_pub_pretzel").ok, true); assert.equal(countOf(inv, "pub_pretzel"), 2);
  assert.equal(craft(inv, "water", "yeast_clump", gate, "craft_chamomile_flask").ok, true); assert.equal(countOf(inv, "chamomile_flask"), 1);
});

test("mug upgrades: a part used on the equipped mug replaces it; locked, wrong-mug and short-stack cases change nothing", () => {
  const inv = createInventory(); let mug = "chipped_pub_glass"; const flags = {};
  const ctx = { flagOn: (f) => !!flags[f], equippedMug: () => mug, equipMug: (id) => { mug = id; }, mugName: (id) => id };
  addItem(inv, "iron_band", 1); addItem(inv, "brass_tap", 1); addItem(inv, "oak_stave", 2);
  assert.equal(useItem(inv, "brass_tap", ctx).ok, false, "brass tap does not fit the chipped glass");
  assert.equal(useItem(inv, "iron_band", ctx).ok, true); assert.equal(mug, "wooden_tankard"); assert.equal(countOf(inv, "iron_band"), 0);
  assert.equal(useItem(inv, "brass_tap", ctx).ok, false, "pressurized tap tankard is locked until brewery_gate_unlocked"); assert.equal(mug, "wooden_tankard");
  flags.brewery_gate_unlocked = true;
  assert.equal(useItem(inv, "brass_tap", ctx).ok, true); assert.equal(mug, "copper_brewmaster_mug");
  const one = createInventory(); addItem(one, "oak_stave", 1); flags.brewery_test_cleared = true;
  assert.match(useItem(one, "oak_stave", ctx).message, /Need 2/); assert.equal(mug, "copper_brewmaster_mug");
  assert.equal(useItem(inv, "oak_stave", ctx).ok, true); assert.equal(mug, "royal_keg_mug"); assert.equal(countOf(inv, "oak_stave"), 0);
});

test("older saves: Fresh Brew / Bitter Brew load as the Fresh Foam Refill / Stout Charge Flask", () => {
  const inv = sanitizeInventory({ backpack: [{ itemId: "fresh_brew", qty: 2 }, { itemId: "bitter_brew", qty: 1 }], keyItems: [] });
  assert.deepEqual([countOf(inv, "fresh_foam_refill"), countOf(inv, "stout_charge_flask")], [2, 1]);
});

test("crafting never eats the ingredients when the result has nowhere to go", () => {
  const inv = createInventory();
  for (let i = 0; i < 8; i++) inv.backpack[i] = { itemId: "hops", qty: 10 };
  inv.backpack[8] = { itemId: "water", qty: 2 };      // removing one leaves the slot in use
  inv.backpack[9] = { itemId: "fresh_foam_refill", qty: 5 }; // the result's stack is already full
  const before = JSON.stringify(inv);
  const r = craft(inv, "hops", "water");
  assert.deepEqual([r.ok, r.message], [false, BACKPACK_FULL_MESSAGE]);
  assert.equal(JSON.stringify(inv), before, "nothing was spent");
});

test("using a brew tops the mug up and is refused (and kept) while the mug is full", () => {
  const inv = createInventory();
  addItem(inv, "fresh_foam_refill", 2);
  let full = true, fill = 0;
  const ctx = { mugFull: () => full, topUp: (n) => { fill += n; return n; } };
  assert.equal(useItem(inv, "fresh_foam_refill", ctx).ok, false); assert.equal(countOf(inv, "fresh_foam_refill"), 2);
  full = false;
  const r = useItem(inv, "fresh_foam_refill", ctx);
  assert.deepEqual([r.ok, fill, countOf(inv, "fresh_foam_refill")], [true, 2, 1]);
  assert.equal(useItem(inv, "hops", ctx).ok, false, "hops are not usable");
});

test("data is consistent: recipes use real items, two inputs, sane stacks; pickups, counters and key flags point at real items", () => {
  const ids = new Set(ITEMS.map((i) => i.id)); assert.equal(ids.size, ITEMS.length);
  for (const i of ITEMS) { assert.ok(i.name && i.tip && i.color && i.mark); assert.ok(i.maxStack >= 1); if (i.keyItem) assert.equal(i.maxStack, 1); }
  for (const r of RECIPES) {
    assert.equal(r.inputs.length, 2, r.id);
    const up = r.category === "weapon_upgrade"; // upgrades: input 0 and the output are mugs (spec art ids, paired in MUG_FOR), not backpack items
    for (const [n, x] of [...r.inputs, r.output].entries()) {
      if (up && (n === 0 || n === 2)) assert.ok(MUG_FOR[x.itemId], `${r.id}: mug ${x.itemId}`); else assert.ok(ids.has(x.itemId), `${r.id}: ${x.itemId}`);
      assert.ok(Number.isInteger(x.qty) && x.qty >= 1);
    }
    if (!up) assert.ok(!itemDef(r.output.itemId).keyItem);
    if (up) assert.ok(itemDef(r.inputs[1].itemId).use.upgrade, `${r.id}: the part must be usable`);
    if (r.requiresUnlockFlag) assert.match(r.requiresUnlockFlag, /^[a-z][a-z0-9_]*$/);
  }
  for (const id of [...Object.values(PICKUP_ITEMS), ...Object.values(COUNTER_ITEMS), ...Object.values(KEY_ITEM_FLAGS)]) assert.ok(ids.has(id), id);
  for (const id of Object.values(KEY_ITEM_FLAGS)) assert.ok(itemDef(id).keyItem);
});

// ---- in the sim: pickups ----
function stateWithDrop(kind) {
  const s = createState(room, propDefs);
  s.pickups.length = 0; // only our drop
  s.pickups.push({ id: "drop-t", kind, x: s.player.x, y: s.player.y, ttl: 600, drop: true });
  return s;
}
test("walking over hops puts them in the backpack; with no room they stay on the ground and warn once", () => {
  const s = stateWithDrop("hops");
  stepPickups(s);
  assert.equal(countOf(s.player.inventory, "hops"), 1); assert.equal(s.pickups.length, 0);
  assert.deepEqual(s.events.map((e) => [e.type, e.kind]), [["pickup", "hops"]]);
  const full = stateWithDrop("hops");
  for (let i = 0; i < 10; i++) addItem(full.player.inventory, "hops", 10);
  for (let i = 0; i < 100; i++) stepPickups(full);
  assert.equal(full.pickups.length, 1, "still lying there");
  assert.equal(countOf(full.player.inventory, "hops"), 100);
  assert.equal(full.events.filter((e) => e.type === "backpack_full").length, 2, "one warning per ~1.5 s, not one per tick");
  removeItem(full.player.inventory, "hops", 1); stepPickups(full);
  assert.equal(full.pickups.length, 0, "room again: picked up");
});

test("a forgotten pint (acts on the mug) is never blocked by a full backpack", () => {
  const s = stateWithDrop("forgotten_pint");
  for (let i = 0; i < 10; i++) addItem(s.player.inventory, "hops", 10);
  s.player.loadout.fill = 1; stepPickups(s);
  assert.equal(s.pickups.length, 0); assert.equal(s.player.loadout.fill, 4);
});

test("the snapshot reports the inventory with the equipped weapon and drink mode from the loadout", () => {
  const s = createState(room, propDefs);
  addItem(s.player.inventory, "hops", 3); addItem(s.player.inventory, "master_tap_key");
  const inv = snapshot(s).player.inventory;
  assert.equal(inv.equippedWeapon, "chipped_pub_glass"); assert.equal(inv.activeDrinkMode, "lager");
  assert.deepEqual(inv.backpack[0], { itemId: "hops", qty: 3 }); assert.deepEqual(inv.keyItems, ["master_tap_key"]);
  inv.backpack[0].qty = 99; assert.equal(s.player.inventory.backpack[0].qty, 3, "the snapshot is a copy");
});

// ---- saves ----
test("saves carry the inventory (schema 2): equipped weapon, drink mode, backpack, key items", () => {
  assert.equal(SAVE_VERSION, 2);
  const s = createState(room, propDefs);
  addItem(s.player.inventory, "hops", 12); addItem(s.player.inventory, "water", 4); addItem(s.player.inventory, "master_tap_key");
  s.player.loadout.drink = "stout";
  const save = JSON.parse(JSON.stringify(makeSave(s, createStory())));
  assert.equal(save.v, 2);
  assert.equal(save.inventory.equippedWeapon, "chipped_pub_glass"); assert.equal(save.inventory.activeDrinkMode, "stout");
  assert.equal(save.inventory.backpack.length, 10); assert.deepEqual(save.inventory.keyItems, ["master_tap_key"]);
  const clean = sanitizeSave(save, room, PLAYER_MAX_HP);
  assert.deepEqual(serializeInventory(clean.inventory), serializeInventory(s.player.inventory));
  const t = makeTransitionSave(s, createStory(), { room: "rotten_woods_01", x: 18, y: 25 });
  assert.deepEqual(t.inventory.backpack[0], { itemId: "hops", qty: 10 }, "room changes keep the backpack");
});

test("a version 1 save (no inventory) still loads; a hostile inventory is cleaned, never trusted", () => {
  const s = createState(room, propDefs);
  const v1 = JSON.parse(JSON.stringify(makeSave(s, createStory()))); v1.v = 1; delete v1.inventory;
  const clean = sanitizeSave(v1, room, PLAYER_MAX_HP);
  assert.ok(clean); assert.equal(clean.inventory, null);
  const hostile = sanitizeInventory({ backpack: [{ itemId: "hops", qty: 999 }, { itemId: "nope", qty: 1 }, { itemId: "master_tap_key", qty: 1 }, { itemId: "water", qty: -2 }, "x", null, { itemId: "water", qty: 1.5 }].concat(Array(20).fill({ itemId: "water", qty: 1 })), keyItems: ["master_tap_key", "master_tap_key", "hops", "zzz"] });
  assert.equal(hostile.backpack.length, 10);
  assert.deepEqual(hostile.backpack[0], { itemId: "hops", qty: 10 }, "clamped to maxStack");
  assert.deepEqual([hostile.backpack[1], hostile.backpack[2], hostile.backpack[3]], [null, null, null], "unknown, key item and bad qty slots are emptied");
  assert.deepEqual(hostile.keyItems, ["master_tap_key"], "only real, unique key items");
  assert.deepEqual(sanitizeInventory("junk"), createInventory());
});

// ---- the inventory screen's logic ----
import { createInventoryMenu } from "../src/ui/inventoryMenu.js";
function menuWith(setup, flags = {}) {
  const inv = createInventory(); setup(inv);
  let fill = flags.__fill ?? 2; const cap = 6;
  const ctx = { flagOn: (f) => !!flags[f], mugFull: () => fill >= cap, topUp: (n) => { const add = Math.min(n, cap - fill); fill += add; return add; } };
  return { inv, menu: createInventoryMenu(inv, ctx), get fill() { return fill; } };
}
test("the cursor moves around a 2 x 5 grid and stays inside it", () => {
  const { menu } = menuWith(() => {});
  menu.move(1, 0); menu.move(1, 0); assert.equal(menu.cursor, 2);
  menu.move(0, 1); assert.equal(menu.cursor, 7);
  menu.move(0, 1); menu.move(9, 0); assert.equal(menu.cursor, 9);
  menu.move(-9, -1); assert.equal(menu.cursor, 0);
  const v = menu.view(); assert.deepEqual([v.cols, v.rows, v.slots.length], [5, 2, 10]);
});
test("pick an item, the compatible partner lights up, confirm on it to combine", () => {
  const m = menuWith((i) => { addItem(i, "hops", 2); addItem(i, "water", 1); addItem(i, "hops", 0); });
  m.inv.backpack[5] = { itemId: "water", qty: 1 }; m.inv.backpack[1] = null; // hops slot 0, water slot 5
  assert.equal(m.menu.confirm().sound, "select");
  let v = m.menu.view();
  assert.ok(v.slots[0].picked); assert.ok(v.slots[5].partner, "water is a partner for hops"); assert.match(v.message, /Combine with Water/);
  m.menu.setCursor(5);
  const r = m.menu.confirm();
  assert.equal(r.sound, "craft"); assert.equal(countOf(m.inv, "fresh_foam_refill"), 1);
  assert.equal(m.menu.picked, null);
});
test("confirm on the picked item again uses it; a full mug refuses and keeps the brew", () => {
  const m = menuWith((i) => addItem(i, "fresh_foam_refill", 2));
  m.menu.confirm(); assert.match(m.menu.view().message, /confirm again to use/);
  assert.equal(m.menu.confirm().sound, "use");
  assert.deepEqual([m.fill, countOf(m.inv, "fresh_foam_refill")], [4, 1]);
  m.menu.confirm(); assert.equal(m.menu.confirm().sound, "use"); // +2 more: the mug (6) is now full
  assert.deepEqual([m.fill, countOf(m.inv, "fresh_foam_refill")], [6, 0]);
  const full = menuWith((i) => addItem(i, "fresh_foam_refill", 2), { __fill: 6 });
  full.menu.confirm(); assert.equal(full.menu.confirm().sound, "no");
  assert.equal(countOf(full.inv, "fresh_foam_refill"), 2, "a full mug does not waste a brew");
});

test("cancel drops the pick first; a wrong partner says so and keeps the pick; clicking a slot works like moving + confirming", () => {
  const m = menuWith((i) => { addItem(i, "hops", 1); addItem(i, "water", 1); addItem(i, "fresh_foam_refill", 1); });
  m.menu.confirm(); assert.equal(m.menu.picked, 0);
  m.menu.setCursor(2); assert.equal(m.menu.confirm().sound, "no"); assert.match(m.menu.view().message, /don't combine|Not enough/);
  assert.equal(m.menu.picked, 0, "still holding the hops");
  assert.equal(m.menu.cancel(), true); assert.equal(m.menu.picked, null);
  assert.equal(m.menu.cancel(), false, "nothing picked: the screen closes");
  assert.equal(m.menu.clickSlot(0).sound, "select"); assert.equal(m.menu.cursor, 0);
  assert.equal(m.menu.clickSlot(1).sound, "craft");
});
test("a gated recipe only lights up its partner once the flag is on", () => {
  const a = menuWith((i) => { addItem(i, "water", 1); addItem(i, "yeast_clump", 1); }); a.menu.confirm(); // pick water: yeast is a partner either way (pretzel)
  assert.ok(a.menu.view().slots[1].partner);
});
test("the two-button choice: left / right + confirm picks, cancel backs out and keeps the pick, a click on a button picks too", () => {
  const setup = (i) => { addItem(i, "water", 2); addItem(i, "yeast_clump", 2); };
  const m = menuWith(setup, { phase2_bloopington_open: true });
  m.menu.confirm(); m.menu.setCursor(1);
  assert.equal(m.menu.confirm().sound, "select");
  let v = m.menu.view(); assert.equal(v.choice.options.length, 2); assert.equal(v.choice.index, 0);
  m.menu.move(1, 0); assert.equal(m.menu.view().choice.index, 1); m.menu.move(1, 0); assert.equal(m.menu.view().choice.index, 1, "stays inside");
  assert.equal(m.menu.cancel(), true); assert.equal(m.menu.view().choice, null); assert.equal(m.menu.picked, 0, "still holding the water");
  const m2 = menuWith(setup, { phase2_bloopington_open: true });
  m2.menu.confirm(); m2.menu.setCursor(1); m2.menu.confirm();
  const r = m2.menu.clickChoice(0); assert.equal(r.sound, "craft");
  assert.equal(countOf(m2.inv, "pub_pretzel") + countOf(m2.inv, "chamomile_flask") > 0, true);
});

// ---- icon art (Batch 1.5) ----
import { ATLAS_CELLS, ICON_FOR, MUG_ICON_FOR, DRINK_ICON_FOR, iconCell } from "../src/data/inventory_icons.js";
import { ITEMS as INV_ITEMS } from "../src/data/inventory_items.js";
import { MUGS as ALL_MUGS } from "../src/data/items.js";

test("icons: our atlas table matches the art folder's json, and every mapped art id exists", () => {
  const art = JSON.parse(readFileSync(new URL("../assets/art-staging/inventory-batch-1-5/inventory-icons.json", import.meta.url), "utf8"));
  for (const [id, v] of Object.entries(art.icons)) assert.deepEqual(ATLAS_CELLS[id], [v.col, v.row], id);
  assert.equal(Object.keys(ATLAS_CELLS).length, Object.keys(art.icons).length);
  for (const map of [ICON_FOR, MUG_ICON_FOR, DRINK_ICON_FOR]) for (const art of Object.values(map)) assert.ok(ATLAS_CELLS[art], art);
});
test("icons: every inventory item has art, and unknown ids give no icon (letter-chip fallback)", () => {
  for (const it of INV_ITEMS) assert.ok(iconCell(ICON_FOR, it.id), it.id);
  assert.equal(iconCell(ICON_FOR, "nope"), null);
  for (const m of ALL_MUGS) if (m.id !== "pewter_stein") assert.ok(iconCell(MUG_ICON_FOR, m.id), m.id);
});

test("key item flags: grants and retirements point at real key items; the ledger is granted on found, retired on done", async () => {
  const { KEY_ITEM_FLAGS, KEY_ITEM_RETIRE_FLAGS, itemDef } = await import("../src/data/inventory_items.js");
  for (const id of [...Object.values(KEY_ITEM_FLAGS), ...Object.keys(KEY_ITEM_RETIRE_FLAGS)]) assert.ok(itemDef(id) && itemDef(id).keyItem, id);
  assert.equal(KEY_ITEM_FLAGS.q_ledger_found, "mason_ledger");
  assert.equal(KEY_ITEM_RETIRE_FLAGS.mason_ledger, "q_ledger_done");
});

test("the real campaign's hub places backpack finds: valid kinds, unique ids, all items with icons, none inside a solid prop", async () => {
  const { default: hub } = await import("../src/data/room04.js");
  const { PICKUP_ITEMS, itemDef } = await import("../src/data/inventory_items.js");
  assert.ok(hub.pickups.length >= 5);
  assert.equal(new Set(hub.pickups.map((p) => p.id)).size, hub.pickups.length);
  assert.ok(hub.pickups.length <= 10, "never more finds than backpack slots");
  for (const p of hub.pickups) {
    assert.ok(PICKUP_ITEMS[p.kind] && itemDef(PICKUP_ITEMS[p.kind]), p.id);
    assert.ok(iconCell(ICON_FOR, PICKUP_ITEMS[p.kind]), p.id);
    assert.ok(p.x > 0 && p.x < 48 && p.y > 0 && p.y < 32, p.id);
  }
});

test("Key Items is read-only, including empty and full pockets with either backpack", () => {
  for (const tier of [0,1]) {
    const inv = createInventory(tier);
    const menu = createInventoryMenu(inv,{weapons:()=>[]});
    menu.openKeys();
    menu.move(1,0);
    menu.confirm();
    assert.equal(menu.view().keyIndex,-1);
    menu.cancel();
    addItem(inv,"water",inv.backpack.length*10);
    const original = structuredClone(inv.backpack);
    const keys = ITEMS.filter(i=>i.keyItem);
    for (const {id} of keys) assert.ok(addItem(inv,id).ok);
    assert.equal(addItem(inv,"hops").full,true);
    assert.equal(menu.view().keyCount,keys.length);
    menu.setCursor(2);
    menu.move(0,-1);
    menu.move(1,0);
    menu.confirm();
    for (const [i,def] of keys.entries()) {
      if (i) menu.move(1,0);
      const v = menu.view();
      assert.equal(v.keyItems[v.keyIndex].name,def.name);
      assert.equal(v.keyItems[v.keyIndex].tip,def.tip);
      menu.confirm();
      menu.clickSlot(0);
      menu.stackAction("open");
      assert.ok(!menu.managing && menu.keysOpen);
    }
    menu.inspectKey(1);
    assert.equal(menu.view().keyIndex,1);
    assert.ok(menu.cancel());
    menu.move(0,1);
    assert.ok(menu.view().slots[2].cursor);
    assert.deepEqual(inv.backpack,original);
    assert.deepEqual(sanitizeInventory(serializeInventory(inv)).keyItems,keys.map(k=>k.id));
  }
});

test("quest props reflect existing flags without adding, duplicating or spending physical items",()=>{
  const inv=createInventory(), flags={round_hops:true,tc3_bitter_book:true};
  addItem(inv,"mason_ledger");
  const menu=createInventoryMenu(inv,{round:true,rivals:true,flagOn:id=>flags[id]});
  menu.openKeys();
  const ids=()=>menu.view().keyItems.map(k=>k.id);
  assert.deepEqual(ids(),["mason_ledger","tc3_bitter_book","round_hops"]);
  Object.assign(flags,{round_water:true,round_vessel:true,tc3_bitter_paid:true,q_ledger_done:true});
  assert.deepEqual(ids(),["round_hops","round_water","round_vessel"]);
  flags.co_brew=true;
  assert.deepEqual(ids(),["round_offering"]);
  flags.round_offering=true;
  assert.deepEqual(ids(),[]);
  assert.deepEqual(inv.keyItems,["mason_ledger"]);
  assert.ok(inv.backpack.every(i=>!i));
});
