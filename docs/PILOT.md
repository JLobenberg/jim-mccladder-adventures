# Pilot campaign (Areas 1-2)

Title screen -> **Test Campaign** -> `clearing_01` (Schnitzelfritz Valley) -> north road -> `rotten_woods_01` (The Rotten Woods) -> the Brewery of Doom gate -> **Pilot Complete** summary. All wording and art are placeholder; the story side rewrites the words, the art side replaces the art. Nothing in this pilot needs new sprites.

## Controls (also in-game: title "Controls", pause menu "Controls")
| Action | Keys |
|---|---|
| Move | Arrow keys |
| Tankard Smack (melee) | Z (pad: X) |
| Beer Blast (ranged, unlimited, ~1.75 s cooldown) | X (pad: RB) |
| Foam Splash (area, spends 2 drink; combat test) | C (pad: RT) |
| Dodge (dash with i-frames) | Space (pad: B) |
| Block (hold; guard breaks after 5 points) | Shift, hold (pad: LB) |
| Talk / inspect / continue | E or Enter; Space also continues (pad: A) |
| Pick a dialogue choice | Up/Down then E or Enter, or 1-4 |
| Brew a top-up | R (pad: LT) |
| Journal | Tab (pad: View) |
| Tankard check | T |
| Menu (pause, save, exit) | M |
| Quick save | F9 |
| Music on/off | O |
| Fullscreen | F |

Deviations from the handoff: the menu is **M** (Esc exits fullscreen in browsers, so it no longer opens the menu) and music mute moved to **O**. Quick save is **F9**, not F5, because F5 is the browser's reload (and Ctrl+S, F6 etc. are taken too).

## The menu
- **M** (or Start on a pad) opens it in play (M first closes the journal if open; not available during dialogue). The world pauses; autosave pauses with it, so "unsaved" means something.
- **Resume**, **Save Game** (also F9; "Game saved" confirmation), **Controls**, **Exit to Main Menu**. Exit asks (Save and exit / Exit without saving / Cancel) only when there is progress newer than the last save; otherwise it just returns to the title.
- Finishing the pilot saves automatically and shows the summary (quests, discoveries, hops, water) with Keep exploring / Exit to Main Menu.
- Title (ChatGPT's concept, now final art): Continue (only with a valid save), **Test Campaign** (the pilot campaign; asks before erasing a save), Options (music, fullscreen), How to Play (controls). Art: `assets/ui/title-background.png`; the logo, buttons and footer are drawn live.

## Rooms and transitions
`src/data/rooms.js` lists the rooms; a save stores the room id and Continue loads that room. A room's `exits` zone can have `when` (story condition), `dialogue` (plays first), `to: { room, x, y }` (move there) and `summary: true`. A transition saves the story and Jim's health, fades out and reloads into the new room (a room is built once per page load; the cost is about half a second). Per-room world state (beaten enemies, the training dummy) resets when you return to a room; story flags persist.

## Area 1 changes
Opening conversation (`wake-up`, once: barstool, dry tap, glass, controls hint). Melvin's departure hook (north trail -> his old stomping grounds, a cellar deed or tap key). The north road now leads to the woods instead of ending the proof of concept.

## Area 2: The Rotten Woods (36 x 28)
1. **Entry:** `woods-entry` (once): Melvin, who "took a shortcut", recognises the smell of bad decisions. Starts quest `tap-key` (`q_woods_started`). Melvin (NPC) hints through the stages.
2. **Skirmish:** 3 chickens + 1 shambler around the toppled cart (two new enemy kinds in `src/sim/enemies.js`, placeholder boxes). Defeating all four fires a room trigger (`triggers` in `room02.js`, `src/story/triggers.js`) that sets `woods_patrol_cleared`: the cart can be salvaged (3 hops + 2 water, as story counters `hops` / `water`, shown in the journal) and the **thicket** gate to the west alcove opens.
3. **Key:** the hollow stump in the alcove holds the **Master Tap Key** (`q_woods_key_found`).
4. **Gate:** at the north wall, with the key, a dialogue **choice** ("Turn the key." / "Not yet.") sets `brewery_gate_unlocked` and opens the gate. Walking through now leads to the Brewery cellar combat test (`docs/COMBAT_TEST.md`).

Flags: `woke_up`, `q_woods_started`, `woods_patrol_cleared`, `cart_salvaged`, `hops`, `water`, `q_woods_key_found`, `melvin_saw_key`, `brewery_gate_unlocked`, `pilot_complete`. Quest: `tap-key` in `assets/story/quests.json`.

## Mug, drinks and resources (Half 2, integrated)
Data lives in `src/data/items.js`; logic in `src/sim/loadout.js` and `src/sim/pickups.js`. All visuals are placeholders.

- **Mug tiers** (story counter `mug_tier`, 1-5): chipped pub glass (start), wooden tankard (from the cart in the woods), pewter stein, copper brewmaster mug, royal keg mug. Higher tiers: bigger capacity, damage and reach. Capacities are 6 / 8 / 10 / 12 / 14 (all even: the Foam Splash costs 2, so a full mug is a whole number of splashes: 3 / 4 / 5 / 6 / 7).
- **Fill:** the smack spends nothing (only the Foam Splash spends drink, 2). A dry mug still swings but at half damage with no drink effect. Refill: the tavern tap (E, woods), a forgotten pint (+3, placed in the rooms, collected once), or **R** to brew a top-up (1 hops + 1 water = +2).
- **Drinks** (keys 1-4, once unlocked): Lager (always; heavy knockback and stagger), Stout (hits leave a slowing puddle; unlocked at the tap), IPA (double damage to cursed/gas enemies; from Melvin once the key is found), Shandy (reduced damage, a kill heals a heart; Farty's coupon). Unlock flags are `drink_<id>`.
- **Drops:** chickens drop water, shamblers drop hops; walk over a drop to collect. Placed pickups set `got_<id>` so they stay collected. Hops and water are story counters.
- **Save:** drink and fill are stored in the save and in room transitions.
- **Deferred:** Jameson shot (`has_jameson_shots: false`, locked), Farty's "Fart Attack" sound/visual cues.
- **Art still needed:** 5 mug sprites, 4 drink icons, hops/water/pint drops, swing arc, foam cone, stout puddle decal.
