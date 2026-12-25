// Items that can sit in the backpack, and the key items that cannot. Data only (see src/sim/inventory.js for the rules).
//   maxStack   how many fit in one slot (1 = does not stack)
//   keyItem    true: goes to the separate keyItems list, never takes a backpack slot, cannot be dropped or sold
//   color/mark placeholder icon (no art yet): a coloured square with this letter; `art` can name a PNG in assets/ui/items/ later
//   use        what "use" does from the inventory: { topUp: n } adds n drink to the mug (blocked while the mug is full);
//              { upgrade: true } applies the part to the equipped mug through a weapon_upgrade recipe (data/recipes.js)
export const BACKPACK_SLOTS = 10;
export const REINFORCED_SLOTS = 15;
export const DEFAULT_WEAPON = "chipped_pub_glass"; // the equipped weapon is the mug (ids in src/data/items.js MUGS)
export const DEFAULT_DRINK_MODE = "lager";

export const ITEMS = [
  ...[["stone","Stone","#bda781"],["flame","Flame","#ff9245"],["echo","Echoes","#84cfdd"]].map(([key,name,color])=>({
    id:"wl_"+key,name:"Seal of "+name,keyItem:true,maxStack:1,color,mark:name[0],tip:"Bound to the ancient gateway."
  })),
  {id:"uw_keeper_key",name:"Keeper’s Key",keyItem:true,maxStack:1,color:"#dda944",mark:"K",tip:"Unlocks the supply niche south of the Guardroom."},
  {id:"uw_regulator_key",name:"Regulator Key",keyItem:true,maxStack:1,color:"#dda944",mark:"R",tip:"Operates the lower lift in Regulator Hall."},
  {id:"uw_warden_seal",name:"Warden’s Seal",keyItem:true,maxStack:1,color:"#dda944",mark:"S",tip:"Fits the Great Freight Lift on Floor I."},
  { id:"root_stores_key", name:"Keeper’s Brass Key", keyItem:true, maxStack:1, color:"#ce8b32", mark:"K", tip:"Opens Bonded Stores west of the pumps." },
  { id:"root_guardian_key", name:"Guardian Key", keyItem:true, maxStack:1, color:"#ce8b32", mark:"K", tip:"Opens the Deep Vault north of the settling tank." },
  { id:"cellar_apron", name:"Cellar Workman’s Apron", maxStack:1, color:"#a5552d", mark:"A", tip:"Worn automatically while carried. Maximum guard +1." },
  { id: "hops", name: "Hops", maxStack: 10, color: "#6fae3a", mark: "H", tip: "Bitter green cones. Combine with water to brew." },
  { id: "water", name: "Water", maxStack: 10, color: "#4a90d9", mark: "W", tip: "Hops for foam, yeast for two pretzels." },
  { id: "fresh_foam_refill", name: "Fresh Foam Refill", maxStack: 5, color: "#e8b630", mark: "F", tip: "Fresh foam in a mug. Use it to top up the mug (+2).", use: { topUp: 2 } },
  { id: "stout_charge_flask", name: "Stout Charge Flask", maxStack: 5, color: "#6a3a1a", mark: "S", tip: "Dark, strong and smug. Use it to top up the mug (+4).", use: { topUp: 4 } },
  { id: "master_tap_key", name: "Master Tap Key", keyItem: true, maxStack: 1, color: "#d8c24a", mark: "K", tip: "Unlocks every barrel in the valley and one very dramatic gate." },
  // ---- Batch 1.5 items (icons exist; most have no source in the world yet, so they cannot be found until content places them) ----
  { id: "yeast_clump", name: "Yeast Clump", maxStack: 10, color: "#e8dcc0", mark: "Y", tip: "Combine with water for two Pub Pretzels." },
  { id: "spiced_peat", name: "Spiced Peat", maxStack: 10, color: "#6a4a2a", mark: "P", tip: "Smolders gently. Smells like a very old pub." },
  { id: "iron_band", name: "Iron Band", maxStack: 5, color: "#8a8f96", mark: "I", tip: "A weapon part. Use it to upgrade your mug.", use: { upgrade: true } },
  { id: "brass_tap", name: "Brass Tap", maxStack: 5, color: "#d8a83a", mark: "T", tip: "A weapon part. Use it to upgrade your mug.", use: { upgrade: true } },
  { id: "oak_stave", name: "Oak Stave", maxStack: 5, color: "#9a6a3a", mark: "O", tip: "A weapon part. Use it to upgrade your mug (the Royal Keg Mug needs two).", use: { upgrade: true } },
  { id: "pub_pretzel", name: "Pub Pretzel", maxStack: 5, color: "#c98a3a", mark: "Z", tip: "Restores up to two missing hearts.", use: { heal: 2 } },
  { id: "chamomile_flask", name: "Chamomile Flask", maxStack: 5, color: "#e8e0a0", mark: "C", tip: "Calming tea in a flask. Nothing uses it yet." },
  { id: "jameson_shot", name: "Jameson Shot", maxStack: 3, color: "#3a6a3a", mark: "J", tip: "Locked for now. Not obtainable until the shot is unlocked." },
  { id: "mismatched_sock", name: "Mismatched Sock", maxStack: 1, color: "#c05a4a", mark: "S", tip: "A curio. Its partner is somewhere in the valley." },
  { id: "painted_pebble", name: "Painted Pebble", maxStack: 1, color: "#9a9a8a", mark: "R", tip: "A curio. Someone painted a tiny map on it." },
  { id: "corkscrew_token", name: "Corkscrew Token", maxStack: 1, color: "#d8c24a", mark: "X", tip: "A curio. Good for exactly one bad pun." },
  { id: "cellar_deed", name: "Cellar Deed", keyItem: true, maxStack: 1, color: "#e8d8a8", mark: "D", tip: "The deed to the cellar. Melvin was right that it exists." },
  { id: "mason_ledger", name: "Mason's Ledger", keyItem: true, maxStack: 1, color: "#8a5a2a", mark: "L", tip: "The mason's missing ledger. Take it back to Melvin." },
  { id: "melvins_underwear", name: "Melvin's Underwear", keyItem: true, maxStack: 1, color: "#b8c8e0", mark: "U", tip: "Do not ask. Do not return it either." }
];
// Item ids from before the recipe spec, so older saves still load: they become the closest new item.
export const LEGACY_ITEM_IDS = { fresh_brew: "fresh_foam_refill", bitter_brew: "stout_charge_flask" };
export const itemDef = (id) => ITEMS.find((i) => i.id === id) || null;

// Enemy drops / world pickups that become backpack items: pickup kind -> item id. (Pickups not listed here, like the
// forgotten pint and the beer refill, act on the mug at once and never take a slot.)
// The Batch 1.5 finds are pickups whose kind is the item id. Not listed (no pickup, story-only or locked): the key items
// (cellar_deed, mason_ledger, melvins_underwear) and jameson_shot.
export const PICKUP_ITEMS = {
  fresh_foam_refill: "fresh_foam_refill", stout_charge_flask: "stout_charge_flask",
  hops: "hops", water: "water",
  yeast_clump: "yeast_clump", spiced_peat: "spiced_peat", iron_band: "iron_band", brass_tap: "brass_tap", oak_stave: "oak_stave",
  pub_pretzel: "pub_pretzel", chamomile_flask: "chamomile_flask",
  mismatched_sock: "mismatched_sock", painted_pebble: "painted_pebble", corkscrew_token: "corkscrew_token"
};

// Story counters that dialogue effects can still add to (the toppled cart gives hops and water): the game moves them into the
// backpack as room allows, so conversations did not have to change.
export const COUNTER_ITEMS = { garden_pretzels: "pub_pretzel", garden_foam: "fresh_foam_refill", hops: "hops", water: "water" };

// A story flag that hands over a key item (it appears in keyItems with a toast the first time the flag is true).
export const KEY_ITEM_FLAGS = { root_key: "root_stores_key", root_guardian_key: "root_guardian_key", dry_key: "master_tap_key", q_woods_key_found: "master_tap_key", q_ledger_found: "mason_ledger" };
// A key item handed back leaves the pocket when this flag turns on (and is not granted again): the ledger goes back to Melvin.
export const KEY_ITEM_RETIRE_FLAGS = { mason_ledger: "q_ledger_done" };
