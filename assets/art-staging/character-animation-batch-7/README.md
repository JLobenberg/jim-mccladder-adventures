# Opening character action art — Batch 7

Scope: exactly the dedicated character animations requested for Act I's opening personality beats: Jim drinking, Melvin searching, Mr. Farty Pants laughing and fighting. The live 24×32 character movement sheets are the appearance references; no costume, face identity, palette, actor size or live source has been redesigned.

| Sheet | Layout | Purpose |
|---|---|---|
| `sprites/jack-drink.png` | 8 columns × 1 south-facing row | Rest, raise, toast, sip, hold, lower, settle, rest |
| `sprites/melvin-search.png` | 6 columns × 4 facing rows | Bend, search, lift leaf, inspect, pocket pat |
| `sprites/mr-farty-pants-laugh.png` | 6 columns × 4 facing rows | Laugh, shoulders and belly motion, settle |
| `sprites/mr-farty-pants-fight.png` | 6 columns × 4 facing rows | Contact-first punch, follow-through, recoil, ready |

Each native frame is 24×32, anchor (12,32), no gutters, hard RGBA transparency, exact character-specific palette. Every frame keeps the reference's planted boots, including the consistent single transparent bottom row accepted by the engine checker. Nothing is baked behind the characters.

## Codex integration cues

Read `manifest.json` for per-frame durations, grip positions, facings and dialogue action hints. The current `src/render/companyStage.js` implements the opening action by moving a separate mug on top of the movement idle frame, and uses transforms/height for later dialogue poses. Substitute the dedicated art only for the corresponding animation beat. All other scene and combat behavior stays as implemented.

**Jim's tankard is NOT in the body sprite.** The canonical original and already-used derivative must not be modified or replaced. Draw the same `assets/sprites/combat/beer-tankard-game.png` at the existing opening scene draw size (43×41 cinema pixels per 60×80 character) using the frame grip point and rotation specified in the manifest. The updated opening renderer at audit commit 2bcabcc40fd4048018a049f0da4ffc75b1f23837 uses the original handle grip point (41/50, 23/48) of the unchanged image, mirrors horizontally and draws a small fist on top. Keep that exact transform order. Replace only the procedural arm/grip with the dedicated pose and grip coordinates when these frames are active; retain the fist overlay and do not paint a second arm. The rest, toast and sip show the same mug. Do not display the old idle placeholder mug and real attached mug together. The opening trapdoor movement and fall can stay as implemented; this batch only replaces the drinking action.

Melvin's search corresponds to `leaf` source dialogue lines 0–1, after which he can return to the movement idle frame. Farty's laughing cues are listed in the manifest; other lines retain current behavior. For Farty's current companion combat in `src/sim/party.js`, damage is immediately applied and swing starts at 18 ticks. The 6-frame fight sheet is **contact-first**, at 3 ticks per frame over the existing 18-tick countdown. Do not alter attack damage, range, hit timing or AI just to show the animation. The 4-row order is south, north, west, east.

## Review and validation

PNG contact sheets magnify native frames using nearest-neighbor. The Jim preview composites the actual existing game mug separately for review; this is **not** a new tankard file. The GIFs are illustrative playback reviews; production data are the four exact-size native PNGs.

```sh
node assets/art-staging/character-animation-batch-7/verify.mjs
```

Checked using the repository's actual checker and source sheets at the manifest audit commit. All 4 sheets / 80 frames passed engine grid, nonempty frame, hard alpha, source palette, anchor and exact source boots checks. The only warnings are the intentionally preserved one-pixel foot gap already present in the live movement sprites. The tankard derivative hash matches the current game image. The integrated renderer reads the native PNGs and timing data directly from this directory. The source audit now uses Jim’s mug-free movement sheet. The supplied validation report is unchanged.
