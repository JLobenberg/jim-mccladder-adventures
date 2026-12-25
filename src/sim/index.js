// Public surface of the simulation layer.
export { createState, restoreState } from "./state.js";
export { step } from "./step.js";
export { snapshot } from "./snapshot.js";
export { createAccumulator } from "./loop.js";
export { indexDefs, buildColliders, buildTriggers } from "./props.js";
export { buildNpcColliders, validateNpcs, npcBox, NPC_FOOTPRINT } from "./npcs.js";
export { ATTACKS, DODGE, GUARD, phaseAt, attackTotal } from "./attacks.js";
export { respawn } from "./state.js";
export { wavesCleared } from "./waves.js";
export { ENEMIES, buildEnemies } from "./enemies.js";
export { createLoadout, setMugTier, setDrink, topUp, capacity, mugDef, drinkDef, isDrink } from "./loadout.js";
export { createInventory, addItem, removeItem, countOf, canAdd, craft, useItem, upgradeMug, partnersOf, findRecipe, findRecipes, serializeInventory, sanitizeInventory, BACKPACK_FULL_MESSAGE } from "./inventory.js";
export { buildPickups } from "./pickups.js";
export { spawnProjectile, stepProjectiles } from "./projectiles.js";
export { PLAYER_MAX_HP, INVULN_TICKS, RESPAWN_TICKS } from "./damage.js";
export { buildGates, setGateOpen, activeColliders } from "./gates.js";
export { findInteractable, inZone, objectBox } from "./interact.js";
