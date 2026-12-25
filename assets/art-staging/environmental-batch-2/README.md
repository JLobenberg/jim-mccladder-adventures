# Environmental Batch 2 — Dirt Roads and Path Transitions

Status: **staged for director review; technically validated, not integrated**.

This batch extends the original Irish-inspired meadow art from Batch 1 revision 2 (commit `c84882d967cd747f3c031a9ce4ecfc96946f2d1c`). All original art is drawn at native 16×16 resolution using deliberate pixel clusters, hard alpha, no smoothing, and upper-left lighting. The common palette from Batch 1 is preserved exactly; seven adjacent earth colors extend it for compacted soil, pale footpaths and damp dirt. No live art, gameplay, renderer, map, or Batch 1 files were changed.

## Asset inventory

| Asset | Native resolution | Contents |
|---|---|---|
| `dirt-paths.png` | 64×64 | Four rows, four variants per row: country dirt, worn footpaths, damp/muddy dirt, pebbly dirt |
| `tiles/` | 16×16 each | 16 individual base and accent tiles, all opaque |
| `grass-to-dirt.png` | 64×64 | 16 engine-compatible cardinal masks, 4×4 exact grid |
| `grass-to-path.png` | 64×64 | 16 engine-compatible cardinal masks, 4×4 exact grid |
| `transitions/` | 16×16 each | Individual masks 00–15 for each of the two transition pairs |
| `tracks/` | 16×16 each | Eight hard-alpha nonblocking wagon rut ground decals: two variants in each travel orientation, and four one-ended fade caps |
| `environment-palette.png` | 45×1 | One native pixel per swatch, including the unchanged earlier palette |
| `environment-palette.json` | JSON | Named shared palette and earth extension |
| `manifest.json` | JSON | Base atlas coordinates, individual PNGs, edge groups, exact transition mapping, decal anchors |
| `integration-map.json` | JSON | Exact proposed patch operations for the active atlas, not applied |
| `review-maps.json` | JSON | Illustrative ASCII sample maps used for previews (not game rooms) |
| `verify.mjs`, `validation.json` | JS/JSON | Reproducible asset-specific checks using the repository's PNG decoder and actual terrain-selection function, with file hashes |

## Artwork review

- [Contact sheet](previews/contact-sheet.png) — base tiles and repeatable rut styles, nearest-neighbor enlarged.
- [Palette extension](previews/palette-preview.png) — unchanged grass and soil ramps plus seven new earth swatches.
- [Transition contact sheet](previews/transition-sheet.png) — all 32 cardinal masks, indices are preview-only.
- [Eight-by-eight surface repeat tests](previews/surface-fields-8x8.png). Mud and pebbles are accent tiles displayed at maximum density for technical review, not a recommendation to cover a room uniformly.
- [Eight-by-eight junction and bend tests](previews/junctions-8x8.png) — plain tiles chosen by the repository's actual `tileFor` function.
- [Wagon ruts and fade caps](previews/wagon-ruts-preview.png).
- [Jim and enemy scale preview](previews/jack-scale-preview.png) — actual source character frames on two illustrative 384×216 scenes, at 3×. The road example includes manually composed optional mud, pebbles and wheel rut decals; the path uses the existing engine's plain autotiler. No new room or gameplay renderer was created.
- [Pure native road preview](previews/road-engine-only-1x.png) — exactly the existing engine's atlas selection, no decorations or character overlays.
- [Native decorated road](previews/road-and-ruts-1x.png), [native footpath](previews/footpath-and-junction-1x.png).

## Integration contract

The existing `docs/ENVIRONMENT_SPEC.md` and `src/render/terrain.js` define the 16×16 terrain and cardinal bitmask ordering (N=1, E=2, S=4, W=8), 4×4 mask layout with no gutters, and a grass cell's transition toward an adjacent overlay terrain. The whole of each active mask edge matches the corresponding dirt/footpath base exactly. Inactive edges match Batch 1 grass except the short corner spill from a perpendicular active road bit. The masks are authored specifically for the refined Batch 1 grass edge signature, not the current placeholder grass.

- Mask 0 is the exact Batch 1 lush-grass A tile (the engine normally selects one of the grass variants when no overlay touches).
- Mask 15 is the exact matching country-dirt A or worn-footpath A tile.
- Masks with two adjacent cardinal bits provide the rounded inner corner/turn shapes; opposing bits form narrow connections; three sides leave small grass intrusions. This supports the existing engine's turns, forks and intersections. **Diagonal-only external corner caps and the complete 47-tile blob autotiler are not included**: the existing environment spec explicitly reserves them for a later upgrade. Where cardinal tangential bits differ, a short edge shoulder can step; the art does not claim universal diagonal seam equality.
- Dirt, mud and pebble base variants have the same exact dirt-edge signature. Footpath has a separate signature. Mud and pebble accents can replace a dirt tile visually if integration supports placement; they are not new terrain types.
- Wagon tracks are optional transparent ground decals intended to sit on dirt. NS and EW are independently authored to maintain the lighting direction; repeat along their connected borders. Fade caps connect only on the edge named in their filename and taper away before the opposite edge. Do not rotate artwork blindly.

### Existing atlas patch proposal

The live `assets/tiles/terrain.png` is 256×80 with sixteen columns; grass slots occupy columns 0–3, dirt 4–5, stone 6–7, path 8–9 (row 0). Columns 10–15 were fully transparent at the audit revision. The proposed copy map extends dirt to columns 4,5,10,11 and path to 8,9,12,13, allowing the current hash-based variant selection to use all four without shifting existing coordinates. It places the existing refined Batch 1 grass first-row cells at 0–3 and the new 4×4 dirt/path mask blocks at live origins (0,1) and (8,1). **All stone pixels and other unused cells remain untouched.**

`previews/engine-atlas-candidate-1x.png` shows those exact patch operations in a full-size illustrative atlas. **It is a preview, not a drop-in final atlas**; it retains old stone placeholder art, including the earlier grass/stone colors. The validator confirms every unrelated pixel is unchanged. The active terrain manifest and atlas have not been changed. Retain the placeholder flag until all placeholder terrain is intentionally replaced and the full project checker passes. Integration should re-check that reserved slots are still empty on the current branch before applying anything.

No dirt-to-path, dirt-to-stone or grass-to-stone transitions, stonework, architecture, woodland vegetation or animated environmental art in this batch. Stone surfaces/transitions are Batch 3.

## Verification

From a checkout at this staged revision:

```sh
node assets/art-staging/environmental-batch-2/verify.mjs
```

The script uses the repository's own PNG decoder and real `buildTileGrid`/`tileFor` functions:
- 60 production PNGs, including native individual assets, atlases and palette strip.
- 16 base tiles, 32 transition masks, 8 rut decals.
- 5,120 exact same-group base-edge comparisons.
- 2,048 exact transition-border pixels and 1,024 exact matched-tangent transition-to-transition comparisons.
- 576 exact repeating-rut / fade-cap connection pixels.
- 32 real engine cardinal-mask selections.
- 11,264 copied atlas pixels and 9,216 preserved unrelated atlas pixels checked exactly.
- 82,944 native road-preview pixels checked against active tile-selection logic.
- Zero partially transparent or off-palette visible pixels in production PNGs.
- Native source/atlas equality, hard alpha, valid 8-bit RGBA, no profile metadata, exact swatch ordering, valid IDs, bounds, and anchors.

All checks passed. Visual previews were inspected separately. The full game's `npm run check-assets` and interactive playtest are not run in this scratch-only staging workflow; the asset-specific verifier exercises the relevant real engine function without changing the live game. If the live terrain hash changes after audit, the validator intentionally rejects the stale integration candidate so it cannot silently overwrite unrelated work.

Sources audited: revision `c84882d967cd747f3c031a9ce4ecfc96946f2d1c`; `docs/ART_DIRECTION.md`, `docs/ENVIRONMENT_SPEC.md`, `docs/SPRITE_SPEC.md`, existing art-staging Batch 1, live `assets/tiles/terrain.json` and `terrain.png` (blob `bc4a5727b95e07702f4ac1b4ee1b3e05384ea0dc`), and `src/render/terrain.js` (blob `404000a00b055e36b96c3175ef99200f9ce4ae6d`). The same live Jim, Grunt, Chicken and Keg Lobber source sheets as Batch 1 were used for scale. The current live Jim remains the simpler green-clothed sheet and is intentionally unchanged.
