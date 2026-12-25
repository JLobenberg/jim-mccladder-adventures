# Controls and animation audit

The baseline is commit `538a070`. The game runs its simulation at 60 ticks per second. A browser frame can contain zero, one or several ticks.

## Comparison

These are qualitative design references. The measurements below come from Jim McCladder alone.

| Reference | Useful characteristic | Change in Jim McCladder |
| --- | --- | --- |
| The Legend of Zelda: A Link to the Past | A quick turn should make the attack direction clear. Ground contact should be easy to track. | A direction pressed with an attack takes effect before the swing locks. Walking uses distance traveled, including slower guard movement. |
| Hyper Light Drifter | A committed dash and a clear return to control make rapid sequences legible. | Dodge direction persists into the follow-up. One command can wait for recovery to end. Beer Blast respects the dash lock. |
| Death’s Door | A visible windup, contact and recovery make close combat readable. | Melee poses and hitboxes use the resolved tick. Blast and Splash have distinct mug motions. Enemies lean back before a strike and toward its target on contact. |

## Input test

Chromium ran the same synthetic keyboard sequence on the baseline and revised builds. Each trial dispatched a Z keydown and keyup together before a render frame. The harness advanced a controlled animation clock by enough frames to cross a 60 Hz simulation boundary, counted a started attack and cleared the attack before the next trial. The fixed tick accumulator kept its remainder. This deliberately stresses alignment between the two clocks. The numbers measure press delivery in that sequence. They cannot predict human miss rates or hardware latency.

| Simulated display rate | Baseline taps registered | Revised taps registered |
| --- | ---: | ---: |
| 30 Hz | 12/12 | 12/12 |
| 60 Hz | 12/12 | 12/12 |
| 120 Hz | 0/12 | 12/12 |
| 144 Hz | 3/12 | 12/12 |

The previous input reader cleared taps on every render. The revised reader retains the latest press until the first simulation step, including across hitstop. A sampled gamepad press now survives release before the next tick. Browser polling cannot see a physical gamepad tap that starts and ends entirely between polls. Controller checks used simulated standard gamepads.

## Timing decisions

- Queue one action for up to six more simulation ticks (100 ms). A new press replaces it. Holding never repeats attacks. Pause, focus loss, defeat and retry clear pending actions. Raising guard discards offensive commands.
- Keep Tankard Smack at 6 windup, 6 active and 14 recovery ticks. Preserve damage, movement speed, ability costs and cooldown lengths. Dodge protects against enemies and floor damage for the full configured 12 ticks.
- Use eight stick directions with a circular 40% activation threshold and a 30% release threshold. D-pad directions take priority over stick drift.
- Mark cooldown readiness at zero. Brief hit pauses consume only their remaining duration. Retain Jim’s silhouette while hurt. Keep the warning ring visible under the landing effect.
- Use the existing room fade for campaign changes. The delay before navigation drops from 700 to 320 ms. The destination still needs to load.

## Animation review and play checks

1. In the clearing, walk, stop, face a wall, guard and back away. Feet should stop at the wall. The lifted mug follows the guard direction. NPC facing and dialogue reveal still use the existing interaction rules.
2. Swing and change direction during recovery. The current swing stays locked. Tap the next attack shortly before recovery ends. One follow-up should fire. Pause and resume with Space. Resume should never dodge.
3. In Combat Test, use Blast, Splash and dodge. Check the flying beer, foam ring, impact particles, cooldown bars and mug return. Projectiles interpolate between ticks. Camera shake holds during pause.
4. Watch the Brewery enemies through windup, strike, stun and defeat. The Keg Lobber’s projectile and landing stay tied to its original mark. Survive a hit, then lose the remaining hearts and retry. Jim falls over, then returns upright with the room reset.
5. Check title, backpack, journal, dialogue choices and pause navigation with arrows and a pad. Direction keys can repeat in menus. Confirm buttons remain single-press. The existing title art, dialogue typing speed, NPC sheets and pickup bobbing are retained.

The game uses existing artwork. Some enemies have only side-facing attack art and Jim has no dedicated attack or defeat sheets. Pose changes use existing frames, grip motion and sprite transforms. Further directional poses would require new artwork.
