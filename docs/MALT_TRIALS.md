# Malt Trials

Open **Development → Combat → Malt Trials**. Head north. Three solo bouts teach each opponent, then a pair and a trio test target priority. Cleared gates stay open. Use the west springs between rounds. The first and third eastern side chests each hold a pretzel, a foam refill and five coins. The north purse holds 35 coins, a Cellar Apron and a Stout Charge Flask.

## Combat tuning

Timing is in simulation ticks at 60 Hz. A single attack can hit Jim once.

| Opponent | HP | XP | Windup / active / recovery | Counter |
| --- | ---: | ---: | --- | --- |
| Malt Shieldman | 8 | 20 | 36 / 6 / 60 | The gold 120° arc absorbs 80% of frontal damage. Circle during the fixed bash, block its one damage, or use Foam to shove him straight into recovery. |
| Brew Witch | 5 | 15 | 51 / 8 / 45 | Step out of the marked boil. It deals one through guard. |
| Witch support | | | 84 / 1 / 48 | Any damaging hit interrupts the green link. Each witch spends her one serving when she starts the cast. A living ally within seven tiles can recover up to three HP. |
| Barrel Golem | 14 | 30 | 57 / up to 40 / 102 | The rush locks direction, costs two hearts or two guard, and stops on contact or scenery. Sidestep, dodge or block. The golem takes 65% damage normally and 150% during the mint opening. |

## Progression and replay

| Level | Total XP | Hearts | Wet wooden tankard hit |
| ---: | ---: | ---: | ---: |
| 1 | 0 | 5 | 1.5 |
| 2 | 20 | 6 | 1.5 |
| 3 | 50 | 6 | 1.75 |
| 4 | 65 | 7 | 1.75 |
| 5 | 100 | 7 | 2 |

Each introductory win demonstrates one upgrade. The added heart before the rush gives room for a missed dodge. Two quarter-point melee boosts let Jim finish an exposed shieldman in four clean hits instead of six. The full trio tests the capped build. The course awards 165 XP in all. Enemy stats remain fixed and optional loot gives no XP.

The pilot autosaves to `jim-mccladder.save.v1.malt-trials`. Retry returns Jim to the current bout with full earned health. Living foes reset, defeated foes stay down and spent brews stay spent. Reload restores saved health and returns surviving foes to their posts. Choose **Continue** to resume or **New Game → Erase and start over** to reset this slot.

`src/data/world/maltTrials.js` owns the balance table. To reuse the system, opt a room into a shared progression table with ascending cumulative thresholds starting at zero and campaign-wide stable reward IDs. Only confirmed player kills issue `xp_<id>` flags. `src/sim/progression.js` derives XP and bonuses from those flags on load. Removing a reward ID or changing its value would change prior earnings, so preserve historical entries. A future campaign could offer a choice between guard regeneration and mug capacity at milestones.

Run `node --test test/malt.test.js` for the course, timing, retry, save and sheet checks. `test/maltRoute.js` supplies the controls-only route.
