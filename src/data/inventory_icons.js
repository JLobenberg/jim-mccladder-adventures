// Icon art for the backpack (ChatGPT Batch 1.5, assets/art-staging/inventory-batch-1-5/). One atlas, 8 x 4 cells; pure data, no DOM.
// ATLAS_CELLS mirrors that folder's inventory-icons.json ([col, row] per art id; a test keeps them in step). ICON_FOR maps OUR item ids
// (sim data stays as is, the art README asks for a mapping, not renames) to art ids. An item with no entry shows the old letter chip.
export const ICON_ATLAS = { file: "./assets/art-staging/inventory-batch-1-5/inventory-icons-24.png", cell: 24, cols: 8, rows: 4 };

export const ATLAS_CELLS = {
  chipped_pub_glass: [0, 0],
  lager: [4, 0],
  banded_pint_mug: [1, 0],
  stout: [5, 0],
  pressurized_tap_tankard: [2, 0],
  ipa: [6, 0],
  royal_keg_mug: [3, 0],
  shandy: [7, 0],
  hops: [0, 1],
  water: [1, 1],
  yeast_clump: [2, 1],
  spiced_peat: [3, 1],
  iron_band: [4, 1],
  brass_tap: [5, 1],
  oak_stave: [6, 1],
  fresh_foam_refill: [7, 1],
  stout_charge_flask: [0, 2],
  pub_pretzel: [1, 2],
  chamomile_flask: [2, 2],
  jameson_shot: [3, 2],
  mismatched_sock: [4, 2],
  painted_pebble: [5, 2],
  corkscrew_token: [6, 2],
  master_tap_key: [0, 3],
  cellar_deed: [1, 3],
  mason_ledger: [2, 3],
  melvins_underwear: [3, 3]
};

export const ICON_FOR = {
  wl_stone:"corkscrew_token",wl_flame:"corkscrew_token",wl_echo:"corkscrew_token",
  uw_keeper_key:"master_tap_key", uw_regulator_key:"master_tap_key", uw_warden_seal:"corkscrew_token",
  root_guardian_key: "master_tap_key", root_stores_key: "master_tap_key",
  hops: "hops",
  water: "water",
  fresh_foam_refill: "fresh_foam_refill",
  stout_charge_flask: "stout_charge_flask",
  master_tap_key: "master_tap_key",
  yeast_clump: "yeast_clump", spiced_peat: "spiced_peat", iron_band: "iron_band", brass_tap: "brass_tap", oak_stave: "oak_stave",
  pub_pretzel: "pub_pretzel", chamomile_flask: "chamomile_flask", jameson_shot: "jameson_shot",
  mismatched_sock: "mismatched_sock", painted_pebble: "painted_pebble", corkscrew_token: "corkscrew_token",
  cellar_deed: "cellar_deed", mason_ledger: "mason_ledger", melvins_underwear: "melvins_underwear"
};
// Tier three uses individual icons outside the original atlas.
export const MUG_ICON_FOR = {
  chipped_pub_glass: "chipped_pub_glass",
  wooden_tankard: "banded_pint_mug",
  copper_brewmaster_mug: "pressurized_tap_tankard",
  royal_keg_mug: "royal_keg_mug"
};
export const DRINK_ICON_FOR = { lager: "lager", stout: "stout", ipa: "ipa", shandy: "shandy" };

// [col, row] of the art for one of our ids in a map, or null.
const objectives={wl_stone:"warden-seal",wl_flame:"ancient-brass-component",wl_echo:"wheel-emblem",uw_keeper_key:"ordinary-dungeon-key",uw_regulator_key:"regulator-key",uw_warden_seal:"warden-seal"};
export function iconCell(map, id) {
  if(map===ICON_FOR && objectives[id]) return {file:"./assets/art-staging/forgotten-underworks/H-objectives/png/under-"+objectives[id]+"-icon.png"};
  if (map === MUG_ICON_FOR && ["pewter_stein", "hopglass_decanter"].includes(id)) return { file: `./assets/ui/${id.replaceAll("_","-")}.png` };
  if (map === ICON_FOR && id === "cellar_apron") return { file: "./assets/ui/cellar-apron.png" };
  const art = map[id];
  return art && ATLAS_CELLS[art] ? ATLAS_CELLS[art] : null;
}
