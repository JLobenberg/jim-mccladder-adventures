# Environmental batch 4 — Irish woodland and vegetation

Final staging drop for Schnitzelfritz Valley. Original native pixel art, authored directly on the game-resolution grid, using upper-left lighting and the master terrain palette. A small extension of the palette takes the exact oak/alder/bark colors from the existing non-placeholder trees and adds two mushroom tones. This folder does not alter any live assets, room placements, gameplay or renderer code.

## Production assets

| Family | Count | Native dimensions |
|---|---:|---|
| Oak, woodland, birch, willow trees | 8 | 32×48 or 48×64 |
| Woodland and flowering bushes | 3 | 16×16 |
| Repeatable horizontal hedges and end caps | 4 | 16×16 |
| Ferns and mushrooms | 5 | 16×16 |
| Stumps | 2 | 16×16 |
| Fallen logs | 2 | 32×24 |
| Moss-covered rocks | 4 | 16×16 or 32×24 |

All 28 PNGs under `props/` are native, straight RGBA, fully opaque or fully transparent at every pixel; no shadows are baked into them. The common baseline is the bottom-center anchor. `props/manifest.json` contains ready-to-copy engine-shaped prop definitions, with positive footprint sizes; small ferns and mushroom clusters are deliberately nonblocking. Use trees and shrubs to define sightlines and use moss rocks, stumps, and logs for grounded visual detail. Keep broad navigable paths clear. Hedge links A/B can be placed at exactly one ground unit apart (16 native pixels), with the left and right caps on their respective ends; all nine compatible ordered edge pairings are pixel-identical at the shared boundary. Hedges are horizontal only.

## Handoff

- `manifest.json` describes all native files, categories, labels, and hedge connections.
- `integration-map.json` identifies five dimension/anchor/footprint-compatible replacement candidates for live placeholders. If a live asset is no longer marked as a placeholder, do not overwrite it. Keep the existing `valley-oak` and `valley-alder` unchanged.
- Add new prop entries when needed using the existing prop system. Suggested collision and placement metadata are included; don't change renderer code or invent new collision behavior for this handoff.
- `environment-palette.json` preserves every prior master palette group, with added woodland swatches; `environment-palette.png` is its native swatch strip.
- `previews/tree-contact-sheet.png` and `previews/understory-contact-sheet.png` show each prop magnified at integer scale. `previews/jack-scale-preview.png` shows actual current 24×32 actor frames on illustrative 24×14 terrain compositions using the finalized grass, woodland, paths and adjacent terrain atlas. `previews/hedgerow-preview.png` demonstrates connections. `previews/anchor-occlusion-preview.png` demonstrates y-sort and anchor behavior. The two `*-1x.png` compositions show the native game pixels. These are review illustrations, not production textures or proposed room layouts.

## Verification

From the repository root:

```sh
node assets/art-staging/environmental-batch-4/verify.mjs
```

Executed against the repository's own PNG decoder, `checkProp`, and `buildColliders`/`buildTriggers` implementations captured at audit commit `fb719e02759a692da76d31692e1342e6086d1897`; result in `validation.json`. All 28 pass size/format/anchor/alpha/palette and bottom-contact tests; 23 blocking colliders and five decorative props behave according to their metadata; nine connector pairs and five placeholder mappings match. This verifies asset contracts, not gameplay integration or a running game. Native sprite files and the review previews are separate.
