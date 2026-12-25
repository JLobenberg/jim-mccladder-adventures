# Guild of the Flatus

> Let none hold it in.

Run `npm run serve`, open the game and choose **Development → Dungeons → Guild of the Flatus**. This rehearsal is a temporary experiment under `guild-of-the-flatus-dungeon`. It has no campaign consequences. Look in **Tab → Floor map** as soon as you arrive. The committee minutes offer another clue each time you read them.

## What to try

Strike a brass elbow with a tankard or a blast. Every hit turns it clockwise by a quarter turn. Follow the moving green wind from a fan to a bell. A blue rewind stand resets that room's fittings and keeps earned passages open.

- The west route teaches branching flow, then asks Jim to shoot across water. The east route couples fittings with matching pink dots and introduces waste drains. Either wing can go first. Each restores one fan and opens a shortcut to the Great Organ.
- A tee in the Great Organ also pushes the elbow above it. Watch the pink teeth. Ring four bells together without feeding the drains.
- Take the long way through the Pantry for IPA, try both outlets at the Box Office, and look for suspicious plaster. There are three hidden rooms. The Gallery has parts for existing mug upgrades.
- In Wet Reeds, sidestep Niall's staggered tuba blasts and draw Nell's lingering cloud away from the lane you want. Watch for the pan lunge. Ma Bríd conducts three verses in the Concert Hall. Follow her bell calls, move clear of the red circles and strike while she's winded. Missed openings can be earned again. Take your expenses after her bow.

## Art and audio

The three new enemy sheets in `assets/sprites/guild/` use 32 × 40 pixel cells, with rows facing south, north, west and east. The eight columns cover idle, four walking frames, windup, strike and exhalation. The foyer frames an original generated committee portrait. The organ ranks, gears and runners are drawn on the cellar's 16-pixel grid. The cellar atlas, cloud strip, Farty Pants sounds, machinery cues and dungeon music come from the game. No new audio is required.

## Verification

Run `node --test test/guild.test.js` for the circuit search, walking access, retry, damage, equipment and complete control replay. `npm test` includes this suite. `test/guildRoute.js` feeds simulated controls from spawn to the supper chest without editing the world. The 25–45 minute design target still needs a first-time human playtest.

Chromium screenshots from the unmodified game show the [first blast](guild/foyer.png) and [starting survey](guild/map.png). A second run used the same menu, the control replay and an accelerated clock to capture [Wet Reeds](guild/toot.png), the [Great Organ](guild/organ.png), [Ma Bríd's third verse](guild/boss.png) and [supper](guild/supper.png).
