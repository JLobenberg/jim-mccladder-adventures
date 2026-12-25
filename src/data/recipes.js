// Crafting recipes (director/Gemini spec "recipes" v1; a .js module rather than recipes.json, like the rest of src/data, so browser and
// tests import it the same way). Shape: { id, name, inputs: [{ itemId, qty }, { itemId, qty }], output: { itemId, qty }, category,
//   autoEquip?, requiresUnlockFlag? (story flag), requiresMinLevel? (story counter `level`; there is no level system yet, so these stay locked) }
// category "weapon_upgrade": inputs[0] is Jim's EQUIPPED MUG (it sits outside the backpack) and is retained alongside the output
// (autoEquip); inputs[1] is a part from the backpack, applied by using the part (pick it, confirm again). Every other category combines
// two backpack items. Two recipes may share the same pair (yeast + water); when both are unlocked the screen asks which to make.
export const RECIPES = [
  { id: "craft_fresh_foam_refill", name: "Fresh Foam Refill", category: "consumable",
    inputs: [{ itemId: "hops", qty: 1 }, { itemId: "water", qty: 1 }], output: { itemId: "fresh_foam_refill", qty: 1 } },
  { id: "craft_stout_charge_flask", name: "Stout Charge Flask", category: "consumable",
    inputs: [{ itemId: "hops", qty: 1 }, { itemId: "spiced_peat", qty: 1 }], output: { itemId: "stout_charge_flask", qty: 1 } },
  { id: "craft_pub_pretzel", name: "Pub Pretzel", category: "consumable",
    inputs: [{ itemId: "yeast_clump", qty: 1 }, { itemId: "water", qty: 1 }], output: { itemId: "pub_pretzel", qty: 2 } },
  { id: "upgrade_banded_pint_mug", name: "Banded Pint Mug", category: "weapon_upgrade", autoEquip: true,
    inputs: [{ itemId: "chipped_pub_glass", qty: 1 }, { itemId: "iron_band", qty: 1 }], output: { itemId: "banded_pint_mug", qty: 1 } },
  { id: "upgrade_pewter_stein", name: "Pewter Stein", category: "weapon_upgrade", autoEquip: true, requiresUnlockFlag: "co_help",
    inputs: [{ itemId: "banded_pint_mug", qty: 1 }, { itemId: "iron_band", qty: 1 }], output: { itemId: "pewter_stein", qty: 1 } },
  { id: "upgrade_pressurized_tap_tankard", name: "Pressurized Tap Tankard", category: "weapon_upgrade", autoEquip: true, requiresUnlockFlag: "brewery_gate_unlocked",
    inputs: [{ itemId: "banded_pint_mug", qty: 1 }, { itemId: "brass_tap", qty: 1 }], output: { itemId: "pressurized_tap_tankard", qty: 1 } },
  { id: "upgrade_royal_keg_mug", name: "Royal Keg Mug", category: "weapon_upgrade", autoEquip: true, requiresUnlockFlag: "brewery_test_cleared",
    inputs: [{ itemId: "pressurized_tap_tankard", qty: 1 }, { itemId: "oak_stave", qty: 2 }], output: { itemId: "royal_keg_mug", qty: 1 } },
  { id: "craft_chamomile_flask", name: "Chamomile Flask", category: "consumable", requiresUnlockFlag: "phase2_bloopington_open",
    inputs: [{ itemId: "water", qty: 1 }, { itemId: "yeast_clump", qty: 1 }], output: { itemId: "chamomile_flask", qty: 1 } },
  { id: "craft_jameson_shot", name: "Jameson Shot", category: "consumable", requiresMinLevel: 9,
    inputs: [{ itemId: "spiced_peat", qty: 1 }, { itemId: "brass_tap", qty: 1 }], output: { itemId: "jameson_shot", qty: 1 } }
];

// The spec names mugs by their art ids; the game's mugs (src/data/items.js) keep their own ids and names. This is the pairing
// Company adds a tier-three fitting without changing the legacy brewery path.
export const MUG_FOR = {
  chipped_pub_glass: "chipped_pub_glass",
  pewter_stein: "pewter_stein",
  banded_pint_mug: "wooden_tankard",
  pressurized_tap_tankard: "copper_brewmaster_mug",
  royal_keg_mug: "royal_keg_mug"
};
