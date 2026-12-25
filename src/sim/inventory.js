// The player's backpack: two or three rows of slots, a separate list of key items, and the crafting / use rules. Pure data in and
// out (no DOM, no Three.js, no story): callers pass what they need (an unlock check, the story) so this runs in Node tests.
//   inventory = { backpack: array of { itemId, qty } | null, keyItems: string[] }
// The equipped weapon and the active drink mode are NOT stored here: they live in the player's loadout (`mug`, `drink`), the single
// source of truth; `inventoryView()` and the save add them as `equippedWeapon` / `activeDrinkMode`.
import { BACKPACK_SLOTS, REINFORCED_SLOTS, LEGACY_ITEM_IDS, itemDef } from "../data/inventory_items.js";
import { RECIPES, MUG_FOR } from "../data/recipes.js";

export const BACKPACK_FULL_MESSAGE = "Backpack full \u2014 drink or combine something first.";

export function createInventory(tier = 0) {
  const capacity = tier === 1 ? REINFORCED_SLOTS : BACKPACK_SLOTS;
  return { backpack: Array(capacity).fill(null), keyItems: [] };
}

export const countOf = (inv, itemId) => inv.backpack.reduce((n, s) => n + (s && s.itemId === itemId ? s.qty : 0), 0);
export const hasKeyItem = (inv, id) => inv.keyItems.includes(id);

// How many of `itemId` would fit right now (stacking onto partial slots first, then empty slots).
export function roomFor(inv, itemId) {
  const def = itemDef(itemId);
  if (!def) return 0;
  if (def.keyItem) return hasKeyItem(inv, itemId) ? 0 : 1;
  let room = 0;
  for (const s of inv.backpack) room += !s ? def.maxStack : s.itemId === itemId ? def.maxStack - s.qty : 0;
  return room;
}
export const canAdd = (inv, itemId, qty = 1) => roomFor(inv, itemId) >= qty;

// Pickup rules. A key item goes straight to keyItems. A stackable item tops up an existing slot below its maxStack, then spills
// into the first empty slot. If it will not all fit nothing is added ("blocked": the pickup stays where it was).
// Returns { ok, added, keyItem?, full? }.
export function addItem(inv, itemId, qty = 1) {
  const def = itemDef(itemId);
  if (!def || !Number.isInteger(qty) || qty < 1) return { ok: false, added: 0 };
  if (def.keyItem) {
    if (hasKeyItem(inv, itemId)) return { ok: false, added: 0 };
    inv.keyItems.push(itemId);
    return { ok: true, added: 1, keyItem: true };
  }
  if (roomFor(inv, itemId) < qty) return { ok: false, added: 0, full: true };
  let left = qty;
  for (const s of inv.backpack) { // existing partial stacks first
    if (left && s && s.itemId === itemId && s.qty < def.maxStack) { const n = Math.min(left, def.maxStack - s.qty); s.qty += n; left -= n; }
  }
  for (let i = 0; left && i < inv.backpack.length; i++) { // then the first empty slot, and so on
    if (!inv.backpack[i]) { const n = Math.min(left, def.maxStack); inv.backpack[i] = { itemId, qty: n }; left -= n; }
  }
  return { ok: true, added: qty };
}

// Take qty out (later slots first, so the first stack stays full). False and unchanged if there is not enough.
export function removeItem(inv, itemId, qty = 1) {
  if (countOf(inv, itemId) < qty) return false;
  let left = qty;
  for (let i = inv.backpack.length - 1; left && i >= 0; i--) {
    const s = inv.backpack[i];
    if (s && s.itemId === itemId) { const n = Math.min(left, s.qty); s.qty -= n; left -= n; if (s.qty === 0) inv.backpack[i] = null; }
  }
  return true;
}

// ---- crafting -------------------------------------------------------------------------------------------------------------
// `gate` says what is unlocked: a function flagOn(flag) (older callers), or { flagOn(flag), level() | level }.
const needs = (r) => r.inputs.map((i) => i.itemId);
const isUpgrade = (r) => r.category === "weapon_upgrade";
function unlocked(r, gate) {
  const g = typeof gate === "function" ? { flagOn: gate } : (gate || {});
  if (r.requiresUnlockFlag && !(g.flagOn && g.flagOn(r.requiresUnlockFlag))) return false;
  if (r.requiresMinLevel) { const lv = typeof g.level === "function" ? g.level() : Number(g.level) || 0; if (lv < r.requiresMinLevel) return false; }
  return true;
}
// Backpack recipes (not mug upgrades) that combine items a and b (either order) and are unlocked. Two can share a pair.
export function findRecipes(a, b, gate = null) {
  return RECIPES.filter((r) => { if (isUpgrade(r) || !unlocked(r, gate)) return false; const n = needs(r); return (n[0] === a && n[1] === b) || (n[0] === b && n[1] === a); });
}
export const findRecipe = (a, b, gate = null) => findRecipes(a, b, gate)[0] || null;
// Item ids that combine with `itemId` into something, given what is unlocked (for the highlight in the inventory screen).
export function partnersOf(itemId, gate = null) {
  const out = new Set();
  for (const r of RECIPES) {
    if (isUpgrade(r) || !unlocked(r, gate)) continue;
    const n = needs(r);
    if (n[0] === itemId) out.add(n[1]); else if (n[1] === itemId) out.add(n[0]);
  }
  return [...out];
}

// Combine: spends the inputs, adds the output. Checks everything first, so a failure changes nothing. If two unlocked recipes share the
// pair, pass `recipeId` to pick one; without it the result is { ok: false, choose: [recipes] } and nothing changes.
// Returns { ok, message, output? }.
export function craft(inv, a, b, gate = null, recipeId = null) {
  const list = findRecipes(a, b, gate);
  if (!list.length) return { ok: false, message: "Those don't combine." };
  const r = recipeId ? list.find((x) => x.id === recipeId) : (list.length === 1 ? list[0] : null);
  if (!r) return recipeId ? { ok: false, message: "Those don't combine." } : { ok: false, choose: list, message: "Make which?" };
  for (const i of r.inputs) if (countOf(inv, i.itemId) < i.qty) return { ok: false, message: `Not enough ${itemDef(i.itemId).name}.` };
  // Simulate on a copy so "no room for the result" cannot eat the ingredients.
  const trial = { backpack: inv.backpack.map((s) => (s ? { ...s } : null)), keyItems: [...inv.keyItems] };
  for (const i of r.inputs) removeItem(trial, i.itemId, i.qty);
  const added = addItem(trial, r.output.itemId, r.output.qty);
  if (!added.ok) return { ok: false, message: BACKPACK_FULL_MESSAGE };
  inv.backpack = trial.backpack; inv.keyItems = trial.keyItems;
  return { ok: true, message: `Made ${r.output.qty > 1 ? r.output.qty + " " : ""}${itemDef(r.output.itemId).name}`, output: r.output };
}

// Mug upgrade: use a weapon part on the equipped mug. Keep the original vessel. Only the part is consumed.
// ctx: { equippedMug() -> game mug id, equipMug(gameMugId), mugName(gameMugId), flagOn, level }. Returns { ok, message }.
export function upgradeMug(inv, partId, ctx) {
  const mine = RECIPES.filter((r) => isUpgrade(r) && r.inputs[1].itemId === partId);
  if (!mine.length) return { ok: false, message: "Nothing happens." };
  const cur = ctx.equippedMug();
  const r = mine.find((x) => MUG_FOR[x.inputs[0].itemId] === cur);
  if (!r) {
    const base = mine.find(x => ctx.ownsWeapon?.(MUG_FOR[x.inputs[0].itemId]) && unlocked(x,ctx));
    if (base) return { ok:false, message:`Equip ${ctx.mugName(MUG_FOR[base.inputs[0].itemId])} in Weapons first.` };
    return { ok: false, message: `It doesn't fit your ${ctx.mugName(cur)}.` };
  }
  if (!unlocked(r, ctx)) return { ok: false, message: "You can't make that yet." };
  const to = MUG_FOR[r.output.itemId];
  if (ctx.ownsWeapon?.(to) && (to !== "pewter_stein" || ctx.ownsWeapon("hopglass_decanter")))
    return { ok:false, message:"Already collected. Select Weapons to equip it." };
  const need = r.inputs[1].qty;
  if (countOf(inv, partId) < need) return { ok: false, message: `Need ${need} ${itemDef(partId).name}.` };
  removeItem(inv, partId, need);
  ctx.equipMug(to);
  return { ok: true, message: `Upgraded to ${ctx.mugName(to)}!` };
}

// ---- use ------------------------------------------------------------------------------------------------------------------
// Use one of `itemId` from the backpack. `ctx.topUp(n)` adds n drink to the mug and returns how much went in (0 = mug already full).
// Returns { ok, message }. A full mug does not waste a brew.
export function useItem(inv, itemId, ctx) {
  const def = itemDef(itemId);
  if (!def || !def.use || countOf(inv, itemId) < 1) return { ok: false, message: "Nothing happens." };
  if (def.use.heal) {
    const restored = ctx.heal?.(def.use.heal) || 0;
    if (!restored) return { ok: false, message: "Your hearts are full." };
    removeItem(inv, itemId, 1);
    return { ok: true, message: `Restored ${restored} heart${restored === 1 ? "" : "s"}.`, restored };
  }
  if (def.use.topUp) {
    if (ctx.mugFull && ctx.mugFull()) return { ok: false, message: "The mug is already full." };
    const n = ctx.topUp(def.use.topUp);
    removeItem(inv, itemId, 1);
    return { ok: true, message: `${def.name}: mug topped up (+${n})` };
  }
  if (def.use.upgrade) return upgradeMug(inv, itemId, ctx);
  return { ok: false, message: "Nothing happens." };
}

// ---- save / validation ----------------------------------------------------------------------------------------------------
export function serializeInventory(inv) {
  return { packTier: inv.backpack.length === REINFORCED_SLOTS ? 1 : 0, backpack: inv.backpack.map((s) => (s ? { itemId: s.itemId, qty: s.qty } : null)), keyItems: [...inv.keyItems] };
}
// Untrusted value -> a clean inventory (never throws; bad slots become empty, over-stacks are clamped, unknown ids are dropped).
export function sanitizeInventory(raw) {
  const inv = createInventory(raw?.packTier);
  if (!raw || typeof raw !== "object") return inv;
  const slots = Array.isArray(raw.backpack) ? raw.backpack.slice(0, inv.backpack.length) : [];
  slots.forEach((s, i) => {
    const def = s && typeof s === "object" ? itemDef(LEGACY_ITEM_IDS[s.itemId] || s.itemId) : null;
    if (!def || def.keyItem || !Number.isInteger(s.qty) || s.qty < 1) return;
    inv.backpack[i] = { itemId: def.id, qty: Math.min(s.qty, def.maxStack) };
  });
  for (const id of Array.isArray(raw.keyItems) ? raw.keyItems : []) {
    const def = itemDef(LEGACY_ITEM_IDS[id] || id);
    if (def && def.keyItem && !inv.keyItems.includes(id)) inv.keyItems.push(id);
  }
  return inv;
}
