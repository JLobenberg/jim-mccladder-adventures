# Environmental Batch 3 — Village Stonework

Status: **final staged art for director review, technically verified, not live-integrated**.

Original, native 16×16 pixel art, using the final refined Batch 1 (commit `c84882d967cd747f3c031a9ce4ecfc96946f2d1c`) and final Batch 2 (commit `875bddcadf64f76ca4d8b17ae06ec9c4f696cc41`). No superseded production art was included or restored. These existing batch folders remain unchanged. Every previous palette swatch is preserved exactly; seven restrained masonry tones extend it for weathered limestone, cooler stones and worn mortar.

## Contents

| File | Contents |
|---|---|
| `village-stonework.png` | 64×96 native atlas, 6 rows × 4 columns, no padding |
| `tiles/` | 24 individual 16×16 opaque ground tiles: medieval rounded cobbles, mossy cobbles, broken cobbles, weathered flagstone, courtyard slabs, original Celtic-inspired engraved flagstones |
| `grass-to-stone.png` | Exact 64×64 4×4 native grass-to-cobble cardinal mask atlas |
| `dirt-to-stone.png` | Exact 64×64 4×4 native dirt-to-cobble manual mask atlas |
| `transitions/` | 32 separate 16×16 opaque mask PNGs |
| `ornaments/` | One 32×32 original flat Celtic-inspired triple spiral medallion and its four exact 16×16 quadrants (place together as 2×2) |
| `environment-palette.png`, `environment-palette.json` | 52-swatch environment palette with full previous ramps plus 7 masonry tones |
| `manifest.json` | Asset names, grid coordinates, edge groups, mask indices and fixed ornament arrangement |
| `integration/terrain.png` + `integration/terrain.json` | **Combined final Batches 1–3 staged, native 256×80 engine-format atlas and manifest.** All used game terrain slots are now covered; not copied into live assets |
| `integration-map.json` | Exact copy operations and source paths from final batches only |
| `review-maps.json` | Example ASCII terrain maps for preview; not live room data |
| `verify.mjs` + `validation.json` | Reproducible native art and engine-contract checks, including file checksums |

## Artwork previews

- [Stonework contact sheet](previews/contact-sheet.png)
- [Grass and dirt transition masks](previews/transition-sheet.png)
- [8×8 base tile repeat fields](previews/stone-fields-8x8.png) — the accent families are shown at full density for technical comparison; place moss, breakage and engravings sparingly in natural pockets.
- [Celtic-inspired flat stone inlay](previews/celtic-inlays-preview.png)
- [8×8 verge and turn samples](previews/junctions-8x8.png)
- [Village street and courtyard with actual Jim and enemy frames](previews/jack-scale-preview.png)
- [Masonry palette](previews/palette-preview.png)
- [Combined final Batches 1–3 terrain atlas review](previews/combined-terrain-preview.png)
- Native compositions: [autotiler-only village](previews/village-autotile-1x.png), [decorated cobble street](previews/village-square-1x.png), [flagstone courtyard](previews/flagstone-courtyard-1x.png).

## Art direction

Natural irregular cobbles use small, slightly rounded top faces, broken upper-left bevels, subdued weathered tones and short mortar joints. Courtyards use larger slabs with quieter faces. Moss fills occasional cracks and chipped variants show small erosion scars; they are optional placements, not the default room fill. The carved stone motifs are original Celtic-inspired ornament, not copies of historical artifacts. The 2×2 triple spiral is a flat ground inlay, not a raised prop or a collision object.

## Engine contract and integration

The current engine's `terrain.js` uses four terrain names and one transition base, grass. It selects the 4×4 cardinal mask by N=1/E=2/S=4/W=8. The new grass-to-stone set is designed to mate with the current **refined Batch 1** grass signature and Batch 3 cobble signature; mask 0 is the exact grass A tile and mask 15 is cobble A. The dirt-to-stone set similarly mates with Batch 2 dirt and Batch 3 cobble but is a **manual art kit**, because there is no second transition base in the current renderer. Do not claim the current engine automatically places dirt-to-stone artwork. Use the existing grass transition masks for automatic village borders, or request a later manual/terrain enhancement separately.

Both sets maintain exact material signatures on active sides and exact matched tangent seams. On an inactive side, an active perpendicular side may spill through the first/last five pixels; diagonal-only external corners and a 47-tile blob system are not implemented by the existing engine. Cobbles, mossy cobbles and broken cobbles share one edge signature. Flagstones, courtyard slabs and carved flagstones share a different signature; do not treat those as interchangeable primary cobble tiles. The medallion quadrants are valid only in their fixed 2×2 arrangement; its complete outer edges match the flagstone signature.

### Combined final atlas — recommended for Codex

The staged `integration/terrain.png` and `integration/terrain.json` assemble the approved latest artwork only:
- grass: columns 0–3, row 0 (Batch 1);
- dirt: columns 4,5,10,11, row 0 (Batch 2);
- path: columns 8,9,12,13, row 0 (Batch 2);
- stone: columns 6,7,14,15, row 0 (Batch 3);
- transition masks: all three current 4×4 blocks retain their original origins (dirt 0,1; stone 4,1; path 8,1).

The candidate retains `tileSize: 16`, `transitionBase: grass`, original priority and image name, and maps all four variants per terrain. The six additional variant cells were transparent in the audited live atlas. The 64 referenced engine cells (16 bases + 48 masks) are all fully opaque and copied from the final staged assets; 4,096 unrelated pixels outside those cells are unchanged. No old placeholder pixels remain in the referenced terrain cells. The candidate definition omits the placeholder flag since it replaces the complete terrain atlas; **it remains staged until playtest and full repository asset validation are performed.**

For integration, verify the live atlas and renderer spec have not changed, then copy the staged pair into `assets/tiles/` in a separate reviewed integration commit, run the complete game checker/tests, and playtest room boundaries/readability. Optional moss, broken stone, flagstones, medallion and manual dirt transitions must be placed separately if desired; they cannot all be selected by the current four-terrain contract without additional data/implementation decisions. No live atlas, room, renderer or gameplay code was modified here.

## Verification

Run from the repository root at this staged revision:

```sh
node assets/art-staging/environmental-batch-3/verify.mjs
```

This uses the actual repository's PNG decoder and terrain selection function. It passed:
- 66 production PNGs, including native atlas sheets, individual PNGs, palette, ornament assembly and complete staged integration atlas.
- 24 native base/accents, 32 transition mask tiles, 4 medallion quadrant tiles.
- All previous palette swatches unchanged; no off-palette visible pixels, no partial-alpha pixels, exact dimensions and atlas grid, correct file/pixel identity.
- 9,216 exact same-group base edge comparisons.
- 128 exact medallion external edge comparisons.
- 2,048 exact material transition border comparisons, plus 1,024 matched-tangent transition-pair comparisons.
- 48 current engine cardinal mask selection checks across all dirt/path/stone sets.
- 64 referenced engine cells fully replaced; 16,384 exact patch pixels, and 4,096 unchanged unrelated pixels.
- 82,944 exact engine-selected native preview pixels checked.
- All native previews visually reviewed at nearest-neighbor enlargement. The full game's asset checker and interactive playtest were not run in this scratch-only staging workflow, which is not a full checkout. The verifier rejects the original live atlas hash if it has since changed so it cannot silently overwrite new work; after integration the engine's own checker is authoritative.

Audited against revision `274c7fd3a7d93db1515d65aaa2f482afb9688b16` and final staged earlier batch folders. Live `assets/tiles/terrain.png` blob `bc4a5727b95e07702f4ac1b4ee1b3e05384ea0dc`; `src/render/terrain.js` blob `404000a00b055e36b96c3175ef99200f9ce4ae6d`. Used existing unchanged Jim, Grunt, Chicken and Keg Lobber source sheets for scale. No new vegetation, cottage art, dungeon artwork, animation, or older rejected assets in this delivery.
