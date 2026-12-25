# Sprite spec: Jim McCladder (v1)

Decided view: **three-quarter, 45° tilted orthographic camera**, GBA-era pixel look.
Characters are upright billboard sprites. The ground is 16 px per world unit.
The game renders at **384 x 216** (16:9), showing 24 x 13.5 world units, scaled by whole numbers. Sprite sizes are unchanged by this: a 24 x 32 frame is always 24 x 32 internal pixels, so Jim is about 1/7 of the screen height (a little smaller than before the view was widened).

## Frame
- **Frame size: 24 x 32 px.** Feet sit at the bottom-centre of the frame (this is the anchor point).
- Jim's body is about 16 px wide and 26-28 px tall inside the frame; leave transparent margin.
- His collision footprint is a circle of radius 0.4 units (~13 px across) at his feet. Keep his feet within that width.

## Directions and animations
- **4 facing directions:** south (toward camera), north (away), west, east.
  East may be a mirror of west unless the design is asymmetric (e.g. tankard in one hand, then draw both).
- **Idle:** 1 frame per direction (a 2-frame breathing idle is a bonus).
- **Walk:** 4 frames per direction (contact, passing, contact, passing).

## Sheet layout (1x size = 120 x 128 px)
- Columns (left to right): `idle, walk1, walk2, walk3, walk4` = 5 columns.
- Rows (top to bottom): `south, north, west, east` = 4 rows.
- Transparent background (PNG with alpha). No padding between frames; frames sit on an exact 24 x 32 grid.

## Pixel rules
- True pixel art: hard edges, no anti-aliasing, no gradients, no blur.
- Limited palette, about 16 colours. 1 px dark outline around the character.
- Light comes from the upper left; shade the right side and underside darker.
- Comic fantasy tone: readable silhouette, slightly exaggerated proportions (big head, small body is fine).

## Jim's design (proposal, edit freely)
- Stout, scruffy hero with a big personality; sloppy adventurer outfit; **carries a tankard** (it becomes his weapon later).
- Pick a signature colour for him that stands out against green ground: the greybox uses orange.

## Delivery
- File: `assets/sprites/jack.png`, exactly 120 x 128 px at 1x.
- Generating larger (4x, 8x or 10x) is fine for AI tools, then downscale with **nearest-neighbour** and clean up stray pixels in Piskel or Aseprite.
- Run `npm run check-assets` before committing: it checks size, grid, hard alpha, non-empty frames and feet height. Feet must touch the bottom edge of the frame and sit at the same height in every frame (a uniform 1 px gap is tolerated with a warning).
- Check: no blurry edges, every frame on the grid, feet at the same height in every frame, colours consistent across frames.

## Later (same style, 16 px tiles)
Ground tiles 16 x 16; trees about 32 x 48; rocks about 32 x 24; wall segments 16 x 32. Style is locked by Jim's sheet.

## Tankard swing (attack animation, art to follow)
Timing is decided by the game's simulation (`src/sim/attacks.js`), in ticks of 1/60 s. Art is drawn to match; the renderer only plays the frames for whatever phase the sim reports.

| phase | ticks | seconds | what happens | frames to draw |
|---|---|---|---|---|
| windup | 6 | 0.10 | telegraph, harmless: Jim draws the tankard back | 2 (frames 0-1) |
| active | 6 | 0.10 | the hit: tankard sweeps through the target area, **damage happens here only** | 2 (frames 2-3) |
| recovery | 14 | 0.23 | follow-through and return to stance, Jim can't act | 2 (frames 4-5) |

- One row per facing (south, north, west, east) like the walk sheet, 6 frames, 24 x 32 each, same feet/anchor rules, in a separate sheet (suggested `jack-swing.png`, 144 x 128).
- Frame 3 (the second active frame) should show the tankard at its farthest reach: the hit area is a circle 0.9 units (about 14 px) in front of Jim's centre with a 0.6 unit (about 10 px) radius.
- If the director changes the feel (faster or slower swing), the tick counts change and the art is re-timed, not the other way round.
- Until that art exists the game draws a gold placeholder mug following the phases.
