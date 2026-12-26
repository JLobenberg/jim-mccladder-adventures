# Midgame combat prototype

**Play it:** title -> Development -> Combat -> "Combat Test · Midgame Trial".
A session-only trial: it writes no campaign save. Pause (M / Start / touch menu) has Restart Trial,
Controls and Exit to Main Menu. Falling offers Retry Wave, which keeps the abilities already earned.

Six waves in one arena, the last a boss. Jim starts with 7 hearts and the Wooden Tankard.
Between waves he gets 2 hearts back and a full mug.

| Ability | Who | Earned after | Keys / pad | Cooldown | What it does |
|---|---|---|---|---|---|
| Gale Gust | Mr. Farty Pants | wave 1 | A / LT | 7 s | Cone shove, breaks guards and windups, blows kegs away. Soaked foes take a Froth Burst. |
| Keg Slam | Jim | wave 2 | D / Y | 8 s, 3 drink | Wide, heavy hit ahead. Long windup. |
| Wind Shield | Mr. Farty Pants | wave 3 | S / A | 15 s | Turns 3 hits of any kind, then bursts. Lasts 4 s. |
| Last Orders | Jim | wave 4 | passive | - | Third smack in a row hits wide and hard; Beer Blast bursts on impact. |

Touch gets one button per earned ability. Smack, Beer Blast, Foam, Dodge and Block are the ordinary ones.
Every second smack that lands pours 1 drink back, so melee feeds Slam and Foam.
Melvin follows and fights as companions do elsewhere, and shoulder-checks one windup every 9 s.

**Enemies:** swarmer and brewhand and keg lobber (existing), Warder (turns frontal blows), Brew Caller
(heals or hexes; any hit breaks the channel), Head Brewer (cleave, charge, keg barrage, two calls for
help; opens up when he charges into something solid, or is soaked and then gusted).

## How it is put together
- **Feature flag:** a room with a `midgame` block. Without it, `step()`, `hurtPlayer()` and the snapshot
  do exactly what they did before. Only `midgame_arena` has it.
- `src/data/midgame.js` every number, the waves and the room.
- `src/sim/midgame.js` abilities, waves, caller and boss brains (no Three.js, no DOM).
- `src/render/midgame.js` pixel-block effects, drawn through the existing `createWorldDetails` hook.
- `src/ui/midgameHud.js` wave line, boss bar, new-ability card, key and pad bindings.
- Small hooks in shared files: `sim/step.js`, `sim/damage.js` (shield), `sim/enemies.js` (3 kinds,
  `brain`, `poise`, `relentless`), `sim/snapshot.js`, `input/touch.js` (`extra` buttons),
  `ui/pauseMenu.js` (`defeatRetry`), `main.js`.

## Adding to it safely
- **Ability:** add it to `MIDGAME.abilities` and `unlocks`; add its id to `SKILLS` and its effect to
  `midgameAct` in the sim; add a key and pad button in `SKILL_KEYS` / `SKILL_PAD`; add a touch slot in
  `game.html`. Check the key and button are not already used by an ordinary action in this room.
- **Character:** abilities name their owner in `who`. A second controllable character would be a new
  system; here companions only cast on command or assist.
- **Enemy:** add it to `ENEMIES`; give it `brain` if it has its own moves and handle it in `stepBrain`.
  `test/enemies.test.js` skips the kinds with their own moves, so test those in `test/midgame.test.js`.
- **Wave:** edit `WAVES`. Posts should stay near the edges.
- **Carrying it into a campaign** would need earned abilities and hearts to be saved. Nothing here saves
  them; that needs a save-schema decision first.

## Known limits
- Placeholder art: several enemies are boxes or borrowed sheets; effects are flat pixel blocks.
- No new sounds, voices or music.
- Companions crowd Jim when he stands still, which can hide small foes.
- Balance was tuned with a scripted player and browser checks, not by a person playing it through.
- Controller and touch were simulated in Chrome; no physical pad or phone was used.
