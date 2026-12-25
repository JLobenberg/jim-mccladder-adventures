# Combat sound effects — Batch 1

The game loads all twelve original Suno-generated effects through `src/audio/sfx.js`. The previous beer swing and hit clips remain available as source assets.

Each file is mono 16-bit PCM WAV at 22.05 kHz, matching current SFX assets. Selected takes were trimmed to a substantial event, given short edge fades, and peak-normalized to -3 dBFS. The combat player applies a base volume of 0.5 with individual adjustments for launch, splash and impact.

| File | Simulation event |
| --- | --- |
| `tankard-swing.wav` | Tankard Smack starts; once per swing |
| `tankard-light-hit.wav` | Confirmed normal melee damage |
| `tankard-heavy-hit.wav` | Bonus melee damage from IPA against cursed or gas targets |
| `beer-blast-launch.wav` | Beer Blast projectile spawned |
| `beer-blast-impact.wav` | Beer Blast hits a target or wall, or splashes down at maximum range |
| `foam-splash.wav` | Foam Splash activates successfully |
| `dodge.wav` | Dodge starts successfully |
| `block.wav` | Guard absorbs an incoming attack (not on holding the button) |
| `guard-break.wav` | Guard is depleted/broken |
| `player-hurt.wav` | Player takes actual damage (not an invulnerable contact) |
| `player-defeat.wav` | Player enters defeated state, once |
| `player-heal.wav` | Actual HP restoration (not mug refill alone) |

Combat respects mute and tab visibility. Each sound group plays at most once per frame. A fatal hit plays the defeat cue and a broken guard plays the break cue.
