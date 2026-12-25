# Environmental Batch 1 — Grass & Meadows

Status: **revision 2 — staged for director review; technically validated, not integrated**.
Original art authored directly at 16 × 16 pixels, using deliberately placed square pixel clusters and discrete upper-left highlights. No high-resolution illustration was resampled. This is the foundational environmental palette proposal for Schnitzelfritz Valley.

## Revision 2 — organic ground-cover refinement

- Redrew all 32 native terrain tiles and 12 native decals. The 16 px grid, 64 × 128 atlas, tile IDs, atlas coordinates, decal anchors, and full master palette are unchanged.
- Replaced prominent recurring edge strokes with quieter compatible edge connectors. The edge pixels themselves changed; all revised files are meant to be used together. The original staged version remains available in Git history (commit `e4273409b22f3446ba38afa7aaf26b3d3a3d838f`).
- Meadow variants have distinct small blade silhouettes and broad subdued swaths; short village turf is intentionally quieter for combat. Moss cushions use irregular connected lobes with recessed rather than raised-rock shadows. Clover is rendered with separated lobes; daisies and pink blooms have stronger silhouettes, and tall-grass clusters have varied outlines. Worn areas are irregular shallow scuffs.
- The scale preview adds a few offset ground decals in natural pockets rather than placing all accents on the grid. This is a recommendation for art placement only, not a change to the game renderer.
- All 20,480 same-group boundary comparisons were re-run on the revised art; zero partial-alpha and off-palette pixels. Full game checker and live playtest remain outside this staged asset review.

## Repository audit

Reviewed at commit `dfe012c40ae983eb5aaad7e61751db078c97fe08`:
- `docs/ART_DIRECTION.md`: Irish-inspired damp meadows, woodland, moss, restrained color, existing character designs, common lighting.
- `docs/ENVIRONMENT_SPEC.md`: 16 px ground grid, opaque flat terrain, exact atlas grid, separate ground decals, hard alpha, 8-bit RGBA, distinct bitmask transition sets.
- `docs/SPRITE_SPEC.md`: 24 × 32 character frames, 384 × 216 internal resolution, upper-left lighting.
- `docs/ART_WORKFLOW.md`: engine contracts and staged review workflow.
- `assets/tiles/terrain.png` and `terrain.json`: active 256 × 80 atlas is flagged placeholder; existing four grass slots occupy (0–3,0); isolate the new sheet rather than break adjacent placeholder transitions.
- `assets/art-staging/valley-batches-1-2/tiles/valley-base-tiles.png`: earlier 128 × 48 native sampled concept atlas has 5,679 opaque RGB colors; valuable direction but not a finished shared-palette texture or a tested seamless tile set. Preserve it as reference.
- Inspected live Jim, Grunt, Chicken and Keg Lobber sprite sheets and the staged Irish cottage. The current live Jim is the 9-color, green-clothed sheet, rather than the reddish-brown concept; use the actual live sprite to test readability, not an invented replacement. Retain all characters, props, effects, prior staged art, and live assets unchanged.
- No `assets/palette.png` was present at the audit revision. The palette here is a **proposal**, not a silent replacement of any approved global palette. Several exact colors are shared with the live Jim.

## Contents

| File | Purpose |
|---|---|
| `grass-meadows.png` | 64 × 128 native terrain atlas: four variants per row, eight rows, no padding |
| `tiles/` | 32 individual 16 × 16 opaque native terrain PNGs |
| `decals/` | 12 optional 16 × 16 hard-alpha nonblocking ground decorations (clover, wildflowers, grass tufts) |
| `environment-palette.png` | Native one-pixel-per-swatch color strip; 38 swatches including shared colors |
| `environment-palette.json` | Named environmental color ramps; future material ramp provisional |
| `manifest.json` | Grid coordinates, per-tile asset IDs/files, compatible edge groups, decal anchors and suggested metadata |
| `validation.json` | Exact native file dimensions, opacity counts, palette counts, SHA-256 for each production PNG and edge check result |
| `verify.mjs` | Re-run the batch-specific validation using the repo's dependency-free PNG decoder |

## Review at game scale

The previews are separate from production art. All tile and sprite enlargement is integer nearest-neighbor; text and layout are preview-only.
- [Before/after refinement comparison](previews/refinement-comparison.png) — identical 8×8 variant arrangement for grass, with clover, moss and wildflower strips.
- [Contact sheet](previews/contact-sheet.png) — all 32 refined tiles at 6×.
- [Palette preview](previews/palette-preview.png).
- [8×8 sample fields](previews/tile-fields-8x8.png) — every family tested at high density; flower/worn/tall families are accent tiles, not intended as whole-room base fills.
- [Seam check](previews/seam-review-8x8.png) — identical tile repeat and mixed lush variants.
- [Jim and enemy scale preview](previews/jack-scale-preview.png) — two compositions at 384×216 native with 3× presentation. No gameplay or renderer emulation; actual unchanged source frames are composed on the art.
- [Meadow, native](previews/meadow-game-scale-1x.png) and [woodland, native](previews/woodland-game-scale-1x.png).
- [Ground decal preview](previews/decal-preview.png).

## Artistic / integration notes

- Use short grass through village combat and walking areas; use lush grass around the clearing and meadows. Decorate sparingly in irregular pockets. Prefer irregular mixed variants, not equally spaced repeated flowers, tufts or worn patches.
- The six meadow categories share an identical boundary signature. Dark woodland and moss form a distinct mutually compatible boundary group. Meadow-to-woodland transitions are not included; do not place those two groups adjacent in a seamless open field yet.
- Existing grass coordinates can be mapped to the first atlas row during the eventual integration; this atlas is **not** a drop-in replacement for the active terrain image. Grass-to-dirt, grass-to-stone and grass-to-path masks will need to match the approved grass palette in later batches. No dirt roads, cobblestones, trees, cellar tiles or animated terrain in this delivery.
- No live code or active assets changed. This revision replaces only its own staged art PNGs and preview/validation documentation. The staging manifest is not a live terrain manifest. Do not wire it in automatically until the director approves the look and integration strategy.
- Validation: run `node assets/art-staging/environmental-batch-1/verify.mjs` in a repository checkout. It tests the exact file format using the game's own PNG decoder, dimensions, manifest atlas cells, individual/atlas pixel identity, hard alpha, zero off-palette visible pixels, no embedded color metadata, clean decal bounds and every same-group edge pairing. 20,480 comparisons pass. Visual previews were inspected separately. The full game's `npm run check-assets` and playtest were not run from this scratch environment; it is not a complete repository checkout, and the usual checker only visits live assets.

### Source asset blob IDs used for the audit
- `assets/art-staging/valley-batches-1-2/tiles/valley-base-tiles.png`: `b022aa59a0a3dce330eed5cd00226b1e7fca0ca2`
- `assets/sprites/chicken.png`: `47b77e805f8bd7a26f3a1217f6e83dae6ce5e8e1`
- `assets/sprites/grunt.png`: `82db1612ea9def709c6549dd0601f68bfc547fb4`
- `assets/sprites/jack.png`: `f108f9f1d241f3c810b4279d4984a7e8e6679d09`
- `assets/sprites/keg-lobber.png`: `b460cef3dc72c1eccfe073a5d8f18969f24ef758`
- `assets/tiles/terrain.png`: `bc4a5727b95e07702f4ac1b4ee1b3e05384ea0dc`
