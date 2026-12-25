# Inventory & light crafting

Open with **I** (keyboard) or **click the right stick (RS)** or **Start menu > Inventory** (pad). Tab stays the journal. The world pauses while it is open.

## Village Market

Take Eastern Lane south to the cottage. Face the pie table beside the washing line and use E, A or the trade prompt. Left and right switch tabs. Up and down select goods. Every trade offers a preview with Cancel selected. Right then Enter or A completes a trade, as does tapping its confirmation.

One party wallet starts at 12 Schnitzelcoins. Completing Bridge Road earns 8, clearing Common Fields earns 6 and finishing the Root Cellar earns 6. Each payment writes a receipt in the same story snapshot as the balance. Loading older saves credits completed milestones once.

Water costs 2, Pub Pretzels and Yeast Clumps cost 3 each, and Fresh Foam Refills cost 4. The stall pays 2 for Spiced Peat or a Stout Charge Flask and 1 for each surplus Yeast Clump. It reserves the last yeast. Repeatable enemy drops and their foam recipe have no sale value.

The Reinforced Backpack costs 18 and adds five empty slots even when the original ten are full. Save the game normally to keep purchases. The optional inventory field `packTier` must be the number 1 for expansion. Missing and unknown values retain ten slots.

## Drop and discard

Highlight an expendable stack and press **G** or **LT**, or tap **Drop / Discard**. Left and right change the amount. Up and down choose an action. Use Enter or A to select it.

- **Drop** places the chosen amount on clear ground nearby. Walk over it to reclaim the whole stack. If it won't fit, it stays there. Items stay in their room across travel and retries. Save the game to keep changes when leaving the session.
- **Discard** opens a warning with Cancel selected. Only Delete, Y or tapping Destroy removes the displayed amount permanently.
- Keys, curios, gear and upgrade parts are protected. Only items listed in `src/sim/groundItems.js` are eligible. If there is no safe spot or 128 stacks are already on the ground in this save, the Backpack keeps the items.

The optional `ground` list lives alongside the inventory in the same save and checkpoint. Older saves start with an empty list. Tests are in `test/groundItems.test.js`.

## What is stored
| field | where it lives | notes |
|---|---|---|
| `equippedWeapon` | the loadout's `mug` | the mug tier id (`chipped_pub_glass` by default); the story's `mug_tier` still decides which mug you have |
| `activeDrinkMode` | the loadout's `drink` | `lager / stout / ipa / shandy` |
| `backpack` | `state.player.inventory.backpack` | 10 slots or 15 with the Reinforced Backpack, each `{ itemId, qty } \| null`, stacks up to the item's `maxStack` |
| `keyItems` | `state.player.inventory.keyItems` | ids; never take a slot, cannot be dropped or sold |

Only `backpack` and `keyItems` are new state; the weapon and drink mode are read from the loadout so there is one source of truth. The snapshot (`snapshot().player.inventory`) and the save both report all four.

## Files
- `src/data/inventory_items.js`: item catalog (`maxStack`, `keyItem`, tooltip, placeholder icon colour / letter, `use`), `PICKUP_ITEMS` (which drops go in the pack), `COUNTER_ITEMS` and `KEY_ITEM_FLAGS` (how story effects reach the pack).
- `src/data/recipes.js`: `{ inputs: [{itemId, qty}, {itemId, qty}], output: {itemId, qty}, requiresUnlockFlag? }`. A .js module rather than `recipes.json`, like all of `src/data`.
- `src/sim/inventory.js` (pure): `addItem`, `removeItem`, `canAdd`, `craft`, `useItem`, `partnersOf`, save helpers.
- `src/ui/inventoryMenu.js` (pure screen logic) and `src/ui/inventoryView.js` (DOM); wired in `main.js`.

## Rules (all tested in `test/inventory.test.js`)
- **Pickup:** a key item goes straight to `keyItems` with a toast. A stackable item tops up an existing stack below `maxStack`, then the first empty slot. If everything cannot fit, nothing is added; in the world the hops / water stay on the ground and the message "Backpack full \u2014 drink or combine something first." shows (at most once every 1.5 s). The forgotten pint and beer refill act on the mug at once and never need a slot.
- **Crafting:** in the screen, Enter on an item picks it (its partners light up blue), Enter on a partner combines instantly, Enter on the picked item again uses it, Esc / B drops the pick. Mouse: click does the same. A craft that has nowhere to put its result changes nothing.
- **Use:** a brew tops the mug up (+2 / +4). A full mug refuses and keeps the brew.
- **R (brew)** still turns 1 hops + 1 water into +2 drink, now taken from the backpack.

## Bridges so old content keeps working
- Dialogue effects still add to the `hops` / `water` **story counters** (the toppled cart): each frame the game moves them into the backpack as room allows; the rest wait in the counter.
- `campaign.initial` kits and **version 1 saves** use the same bridge.
- `KEY_ITEM_FLAGS`: a story flag hands over a key item once (now `q_woods_key_found` gives the Master Tap Key).

## Saves
`SAVE_VERSION` is now 2 and carries `inventory: { equippedWeapon, activeDrinkMode, backpack, keyItems }`. Version 1 saves still load (no inventory; the bridge fills it from the counters). `sanitizeInventory` clamps stacks, drops unknown / non-key ids and validates the saved tier before reading 10 or 15 slots, so a hand-edited save cannot break anything.

## Placeholders and open choices
Icons are coloured squares with a letter until the art side supplies item art. The recipes (hops + water = Fresh Brew; Fresh Brew + hops = Bitter Brew once `drink_ipa` is on) and their numbers are placeholders for the director to tune.

## Icon art (Batch 1.5)
The backpack, key item row and the equipped mug / drink in the header use ChatGPT's icon atlas (`assets/art-staging/inventory-batch-1-5/inventory-icons-24.png`, 8 x 4 cells of 24 px, drawn as pixelated CSS sprites). `src/data/inventory_icons.js` maps OUR item / mug / drink ids to the art ids (no sim ids were renamed); an item without a mapping falls back to the old letter chip. Placeholder pairings to approve: Fresh Brew = `fresh_foam_refill`, Bitter Brew = `stout_charge_flask`; the Pewter Stein has no weapon icon (the art has four mug icons for five tiers). A test keeps the table in step with the art folder's `inventory-icons.json`.

All 27 icons are now items in `src/data/inventory_items.js`. Only the ones the story already supports can be obtained: the Mason's Ledger key item is granted by `q_ledger_found` and leaves the pocket on `q_ledger_done` (handed back to Melvin; `KEY_ITEM_RETIRE_FLAGS`), the Master Tap Key by `q_woods_key_found`. Yeast, peat, weapon parts, pretzel, chamomile flask, Jameson shot (still locked), the three curios, the Cellar Deed and Melvin's Underwear have names, tips and icons but no source in the world yet (no flags or pickups exist for them). Pretzel and flask have no use effect: that is a design call.

**Placed in the world:** the real campaign's hub (`schnitzelfritz_01`, `src/data/room04.js` `pickups`) holds nine finds: Pub Pretzel, Yeast Clump, Spiced Peat, Oak Stave, Iron Band, Brass Tap, Mismatched Sock, Painted Pebble, Corkscrew Token (scattered by the sign, bushes, rocks and the two lone trees). A pickup's `kind` is the item id (`PICKUP_ITEMS`), it is drawn with its icon art on the ground (renderer), a full pack leaves it where it lies, and a collected one stays gone (`got_<id>` flag in the save). Not placed: Chamomile Flask (no place decided), Jameson Shot (locked), Cellar Deed / Melvin's Underwear (story rewards, no flag yet), Mason's Ledger (flag-granted).

## Recipes (spec v1, `src/data/recipes.js`)
Eight recipes. Brews: Hops + Water = Fresh Foam Refill (tops the mug up +2); Hops + Spiced Peat = Stout Charge Flask (+4); Yeast + Water = 2 Pub Pretzels; Water + Yeast = Chamomile Flask once `phase2_bloopington_open` is on; Spiced Peat + Brass Tap = Jameson Shot, which needs level 9 (`requiresMinLevel`; there is no level system, so it stays locked: the check reads a story counter `level`). When two recipes share a pair (yeast + water after the flag) the screen shows a **Make which?** two-button choice (left / right + confirm, or click; cancel backs out). The old Fresh Brew / Bitter Brew items became Fresh Foam Refill / Stout Charge Flask (older saves convert); the old hops + brew = Bitter Brew recipe and its `drink_ipa` gate are gone.
**Mug upgrades** (`weapon_upgrade`): the equipped mug sits outside the pack, so the recipe consumes it directly. Pick a weapon part (Iron Band, Brass Tap, Oak Stave) and confirm again: if it fits the mug you hold, the mug is replaced and equipped (full of drink; `mug_tier` in the save moves with it). Chain: Chipped Pub Glass + Iron Band -> Wooden Tankard (spec: Banded Pint Mug); + Brass Tap (needs `brewery_gate_unlocked`) -> Copper Brewmaster Mug (spec: Pressurized Tap Tankard); + 2 Oak Staves (needs `brewery_test_cleared`) -> Royal Keg Mug. The spec has four mug steps for our five tiers, so the **Pewter Stein has no recipe** (story-only) and a Pewter holder cannot upgrade; `MUG_FOR` in recipes.js is the pairing and the game keeps its own mug names.
