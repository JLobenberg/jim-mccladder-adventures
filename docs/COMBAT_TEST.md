# Brewery cellar: combat test (`brewery_dungeon_01`)

The cellar beyond the Rotten Woods’ north gate (`src/data/room03.js`) uses Valley sprites for vats, barrels and pillars. The top-down debug view shows collision boxes. Combat stats remain configurable in the simulation.

## How to get there
- Play the Test Campaign to the woods gate and walk north through it, **or**
- title screen -> **Combat Test** (its own save slot; starts with a pewter stein, stout and IPA unlocked, 3 hops and 3 water), **or** `?campaign=combat&newgame=1&skiptitle=1`.

## Flow
1. **Entry vestibule** (path stone, south): safe. A few supplies (a forgotten pint, 2 hops, 2 water). A cue banner names the controls when you arrive.
2. **Cellar door** (a wall with a 4-tile gap): stepping through shows "They have noticed you."
3. **Main vat floor**: 3 vats, 6 pillars, 6 barrels to kite around and shove enemies into. Three waves:
   - wave 1 (`enemies`): 4 swarmers, asleep until Jim is within 9 units
   - wave 2: 2 brewhands + a keg lobber
   - wave 3: 3 swarmers, a brewhand, 2 keg lobbers
   Each wave arrives 1.5 s after the last enemy falls (banner "Wave n / 3").
4. **Clear gate** (north): sealed while anything lives. When the last wave falls the trigger sets `brewery_test_cleared`, the banner reads "DUNGEON CLEARED" and the gate opens. Walking through shows the "Dungeon Cleared" summary (Keep exploring / Exit to Main Menu).
5. **Defeat** (0 hearts): no auto-respawn here (`retryOnDefeat`); a menu offers **Retry Room** (resets enemies, waves, hazards, full hearts and drink) or **Return to Main Menu**.

## Player mechanics under test
| | Keys | Pad | Notes |
|---|---|---|---|
| Tankard Smack (melee) | Z | X | knockback (lager shoves harder); enemies hit walls and obstacles |
| Beer Blast (ranged) | X | RB | unchanged, 1.75 s cooldown |
| **Foam Splash** (area) | C | RT | ring radius 2.0 around Jim, spends **2 drink**, half damage, strong shove + stagger, 2.5 s cooldown; a dry mug can't cast it ("needs drink"; brew with R / LT) |
| **Block** (hold) | Shift | LB | lifts the mug as a guard: hits from the front (about 145 degrees) cost guard points, not hearts; the guard holds 5 points, a normal hit costs its damage (1), the brewhand's lunge costs 2; slow steps while up, no swinging, a short shove on each blocked hit; ground hazards (keg bursts) and hits from behind still hurt; at 0 the guard **breaks** (stagger, 0.5 s grace, no block for 2 s, back at half) and points regenerate by themselves (1 s after the last hit, full in 6 s) |
| **Dodge** | Space | B | 10-tick dash at 14 u/s (2.3 units), i-frames 12 ticks, 50-tick cooldown; goes the way you steer, else the way you face; walls still stop it; not during a swing |
All numbers: `ATTACKS.splash`, `DODGE` and `GUARD` in `src/sim/attacks.js`. On a pad, LB is the block, RB the blast and RT the foam splash, so Y cycles the drinks. Jim still has 5 hearts and a 1 s grace period after a hit (`src/sim/damage.js`); dodging through an attack avoids it entirely.

## Enemies (`src/sim/enemies.js`)
- **swarmer** (chicken sheet, red tint): 1.5 hp, speed 3.9, packs of 3-4; drops water (50%) or a beer refill (10%)
- **brewhand** (Valley combat strip): 6 hp, speed 1.4, 38-tick windup, then **lunges** forward (7 u/s) during the strike; drops hops, 45% a beer refill
- **lobber** has 3 hp and stands still. About every two seconds it marks Jim’s position. The keg leaves the thrower’s hand during release and bursts after the 50-tick warning. The orange area deals 1 damage and lasts 50 ticks. The lobber drops hops and has a 30% chance to drop a beer refill.

New drop: **beer_refill** (`REFILL_FILL` = 2 in `src/data/items.js`), an orange pickup.

## Feedback
Red flash on a hit, knockback, a short **hitstop** (3-5 frames, presentation only: main.js simply doesn't advance the sim), camera **shake** on Jim taking a hit or a kill, **enemy health bars** once hurt, impact bursts and puddles, cooldown readout for Dodge / Foam at the bottom right.

## Data hooks (reusable for real dungeons)
`enemies` (first wave) + `waves: [{ id, enemies }]` (later waves, `src/sim/waves.js`), `triggers: [{ whenCleared: true, set }]`, `gates` with `openWhen`, `cues: [{ x, y, w, h, keys, pad }]`, `retryOnDefeat`, `clearFlag`, exit `to.set` (flags set when taking an exit) and `summary: "combat"`; campaigns can carry `initial` story flags (`src/data/campaigns.js`).

## Not built (per scope)
Boss, multiple floors, loot/inventory screens, real art and sounds for the new effects.
