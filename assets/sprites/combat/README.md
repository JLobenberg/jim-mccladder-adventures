# Combat art handoff for Claude

These are original assets for The Adventures of Jim McCladder. Integrate them in place of the placeholder VFX; this commit intentionally changes no game code.

## Effect sheets

All use one horizontal row with no padding, equal-size cells, opaque pure magenta (#FF00FF) as the only color key. The native (1x) sheets are exact nearest-neighbor reductions of the large originals. Key out magenta to alpha before rendering. Disable interpolation / texture filtering and avoid sampling neighboring cells.

| Effect | Native source | Frame size | Frames | Playback | Large source |
|---|---|---|---|---|---|
| Beer Spill projectile | beer-spill-projectile-1x.png | 16x16 | 4 | Loop at 12 FPS while in flight; face right at 0 degrees and rotate to travel direction | beer-spill-projectile-8x.png (512x128) |
| Beer Spill impact | beer-spill-impact-1x.png | 32x32 | 5 | Once, suggested 15 FPS, then remove; place at projectile end (hit, wall or range) | beer-spill-impact-8x.png (1280x256) |
| Foam Splash ring | foam-splash-ring-1x.png | 64x64 | 6 | Once, suggested 12 FPS, then remove; center on hero and lay flat on ground plane | foam-splash-ring-4x.png (1536x256) |

These are presentation assets only; retain current sim collision, damage, cooldown and event semantics. The renderer needs to use the effect's age to select the frame. Impact and ring lifetimes should be long enough to display all frames. Do not stretch the circle into an ellipse in the texture itself: the game camera handles ground-plane projection.

## Canonical battle tankard

`beer-tankard.png` is the actual melee weapon. It is a transparent 1283 x 1226 PNG of an oversized wooden tankard, brass tap and bell, metal bands, and cream foam. Do not color-key this image; retain its alpha.

**Non-negotiable: use the exact same texture for the weapon when idle, walking, preparing a swing, swinging, following through and recovering.** Do not redraw, simplify, substitute, recolor or separately resize it for attack states. Animate only its position and rotation (and facing as necessary), attached to Jim's hand around the handle grip. Start with normalized grip pivot (0.82, 0.48) in the original PNG; tune hand attachment to actual animation poses. Keep one fixed rendering scale with preserved aspect ratio; target a visible mug approximately two thirds of Jim's visible standing height. If a lower resolution texture is prepared, use that single derivative in all states. Move the melee collision shape with the mug during the active strike phase. Swing trails, foam and impact effects are distinct layers, not replacements for the mug.

`tankard-scale-preview.png` compares the identical mug texture at rest and rotated next to the original Jim concept sprite, not finished player animation. Actual game player dimensions must be used when setting the scale.

See `src/render/renderer.js`, `src/sim/projectiles.js`, `src/sim/fx.js` and `src/sim/attacks.js` for integration.

### Grunt and Shambler attacks

`grunt-actions.png` has 32 × 40 frames anchored at (16, 40). `shambler-actions.png` has 40 × 40 frames anchored at (20, 40). Both sheets use three columns (recovery, windup, active) and four rows (south, north, west, east). Render at the same pixel scale as the walk cycle, without mirroring. The extra space accommodates the strike.

Guardians using the Shambler body use its windup and active frames while charging and releasing a seal. Brewhands and the Foreman keep their own strip. The simulation controls all timing.
