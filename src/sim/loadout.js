// The player's mug: which tier, which drink, how much is left. Simulation only (no DOM, no Three.js).
// Rules (numbers in src/data/items.js): a smack with a wet mug (fill above 0, nothing is spent) applies the drink's
// effect; a dry mug swings at half damage with no effect.
import { ATTACKS } from "./attacks.js";
import { DECANTER, MUGS, DRINKS, DRINK_TUNING } from "../data/items.js";

export const vessels = [...MUGS, DECANTER].sort((a,b) => a.tier - b.tier);
const mugOf = (id) => vessels.find((m) => m.id === id) || MUGS[0];
export const mugDef = mugOf;
export const drinkDef = (id) => DRINKS.find((d) => d.id === id) || DRINKS[0];
export const capacity = (l) => mugOf(l.mug).capacity;
export const isDrink = (id) => DRINKS.some((d) => d.id === id);

// Target selection and projectile travel use the same Decanter range.
export function blastTuning(room,vessel) {
  const scale = vessel.id === DECANTER.id ? room.decanterRangeScale : undefined;
  return {range:ATTACKS.spill.projectile.range*(vessel.blastRange ?? 1)*(scale ?? 1), exactRange:scale !== undefined};
}

const tierMug = tier => MUGS[Math.min(MUGS.length, Math.max(1, Math.floor(tier) || 1)) - 1];

export function createLoadout(tier = 1) {
  const m = tierMug(tier);
  return { mug:m.id, ownedWeapons:[m.id], drink:"lager", fill:m.capacity };
}

// A starter kit is a single vessel. Legacy saves recorded equipment but no
// collection. Recover only documented grants and their necessary inputs.
export function readWeapons(inv, flags) {
  const tier = tierMug(flags.mug_tier);
  const current = inv?.equippedWeapon;
  const modern = Array.isArray(inv?.ownedWeapons);
  const owned = new Set(modern ? inv.ownedWeapons : []);
  if (!modern) {
    if (flags.mug_tier || !vessels.some(m => m.id === current)) owned.add(tier.id);
    if (flags.cart_salvaged || flags.dry_job) owned.add("chipped_pub_glass");
    if (flags.cart_salvaged || flags.dry_job || flags.wild_crossed || flags.wild_pint) owned.add("wooden_tankard");
    if (flags.dry_map) owned.add("pewter_stein");
    if (flags.dry_paid) owned.add("copper_brewmaster_mug");
    if (flags.co_fittings || current === DECANTER.id) {
      owned.add("wooden_tankard");
      owned.add("pewter_stein");
      owned.add(DECANTER.id);
    }
    // The old named-run initializer wrote a placeholder glass before the
    // tier-two starter was applied on first load.
    if (current && !(current === MUGS[0].id && tier.tier === 2)) owned.add(current);
    if (owned.has("royal_keg_mug")) owned.add("copper_brewmaster_mug");
    if (owned.has("copper_brewmaster_mug") && flags.brewery_gate_unlocked && !flags.dry_paid)
      owned.add("wooden_tankard");
  }
  const ownedWeapons = vessels.filter(m => owned.has(m.id)).map(m => m.id);
  if (!ownedWeapons.length) ownedWeapons.push(tier.id);
  const legacy = flags.co_fittings && flags.co_decanter && tier.tier === 3 ? DECANTER.id : tier.id;
  const saved = !modern && legacy === DECANTER.id ? legacy : current;
  const mug = ownedWeapons.includes(saved) ? saved : ownedWeapons.includes(legacy) ? legacy : ownedWeapons[0];
  return { mug, ownedWeapons };
}

export function equipWeapon(l, id) {
  if (l.mug === id || !l.ownedWeapons.includes(id)) return false;
  l.mug = id;
  l.fill = Math.min(l.fill, capacity(l));
  return true;
}

// Only a first acquisition arrives full. Recipe fittings are independent
// of the story stein and use a single shared reservoir.
export function setMugTier(l, tier, fittings = false) {
  const m = tierMug(tier);
  const fresh = !l.ownedWeapons.includes(m.id);
  if (fresh) l.ownedWeapons.push(m.id);
  if (fittings && m.id === "pewter_stein" && !l.ownedWeapons.includes(DECANTER.id))
    l.ownedWeapons.push(DECANTER.id);
  const changed = equipWeapon(l, m.id);
  if (fresh) l.fill = m.capacity;
  return changed;
}

export function otherVessel(l) {
  const next = l.mug === "pewter_stein" ? DECANTER : l.mug === DECANTER.id ? mugOf("pewter_stein") : null;
  return next && l.ownedWeapons.includes(next.id) ? next : null;
}

export function swapVessel(l) {
  return equipWeapon(l, otherVessel(l)?.id);
}

export function setDrink(l, id) {
  if (!isDrink(id)) return false;
  l.drink = id;
  return true;
}

// Add fill, up to capacity. Returns how much was actually added.
export function topUp(l, amount) {
  const before = l.fill;
  l.fill = Math.min(capacity(l), l.fill + amount);
  return l.fill - before;
}

// Called when a smack starts: returns the modifiers the attack carries. The smack is the mug itself, so it spends NO drink; the
// drink in the mug only decides whether the smack carries its effect (an empty mug hits dry: weaker, no effect). Drink is spent by the Foam Splash.
export function swingMods(l) {
  const m = mugOf(l.mug);
  const wet = l.fill > 0;
  const drink = wet ? l.drink : null;
  let damage = m.damage;
  if (!wet) damage *= DRINK_TUNING.dry.damageMul;
  if (drink === "shandy") damage *= DRINK_TUNING.shandy.damageMul;
  return {
    damage, reach: m.reach, drink,
    vs: drink === "ipa" ? { tags: DRINK_TUNING.ipa.tags, mul: DRINK_TUNING.ipa.mul } : null
  };
}

// A swing with drink `drinkId` just hurt enemy `e`: returns options for hurtEnemy and may add a puddle.
export function onHit(state, drinkId, e) {
  if (drinkId === "lager") return { knockMul: DRINK_TUNING.lager.knockMul, stunBonus: DRINK_TUNING.lager.stunBonus };
  if (drinkId === "stout") {
    const t = DRINK_TUNING.stout;
    state.puddles.push({ x: e.x, y: e.y, r: t.puddleRadius, ttl: t.puddleTicks });
    if (state.puddles.length > t.maxPuddles) state.puddles.shift();
  }
  return {};
}

// The swing killed an enemy.
export function onKill(state, drinkId) {
  if (drinkId === "shandy" && state.player.hp < state.player.maxHp) {
    state.player.hp = Math.min(state.player.maxHp, state.player.hp + DRINK_TUNING.shandy.healOnKill);
    state.events?.push({type:"heal"});
  }
}

// Enemy speed factor from puddles (1 = unaffected).
export function slowFactor(state, x, y) {
  return state.puddles.some((p) => Math.hypot(x - p.x, y - p.y) <= p.r) ? DRINK_TUNING.stout.slow : 1;
}

export function stepPuddles(state) {
  if (state.puddles.length) state.puddles = state.puddles.filter((p) => { p.ttl -= 1; return p.ttl > 0; });
}
