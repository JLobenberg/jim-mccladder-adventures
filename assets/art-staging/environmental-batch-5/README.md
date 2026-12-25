# Environmental batch 5 — Brewery, cellars and Irish architecture

Final staging drop. Authored on the native pixel grid, with upper-left lighting, hard RGBA pixels and the existing master palette extended with subdued stone, iron, copper, ale, slate and thatch color ramps. The original approved assets and live outdoor atlas remain untouched. The four floor families intentionally keep contrast low so actors and pickups stay readable.

## Contents

- **26 native 16×16 tiles:** four variants each of warm brewery stone, stained oak boards, damp flagstones and cracked dungeon slabs, plus ten channel/drain/grate pieces. `tiles/cellar-atlas.png` is the exact-grid 64×112 atlas; `tiles/cellar-atlas.json` is a validated terrain-definition shape with four floor families, each drainage piece addressable by its ID, separate connection metadata, and no new transition rule. The last two unreferenced cells are filled with the neutral palette joint color.
- **8 ground decals:** spills, beer foam, moisture and moss. These are visual-only, not damage zones or hazards.
- **12 props:** three 16×32 walls, two 24×48 pillars, two 48×64 closed/ruined doorway facades, two 24×32 barrels, 48×48 copper fermentation vat, bottle rack and hearth.
- **2 buildings:** 64×80 thatched cottage and 96×112 slate-roof brewery front. Cottage is a compatible alternative for the current small-house placeholder, not a replacement for approved art. Brewery frontage has no invented target room.
- **Palette**, native files, engine-shaped prop/building manifests, integration mapping, review compositions and reproducible verification.

## Integration boundaries

Start with `manifest.json`, `props/manifest.json`, `buildings/manifest.json`, `tiles/cellar-atlas.json` and `integration-map.json`. Use the provided footprints and anchors. Keep existing IDs, assets and door targets of approved artwork. The closed/ruined arch props are blocking facades; do not treat them as walk-through gates. The cottage and wall mapping is only for matching live placeholders and only where visually appropriate; retain the old outdoor wall in outdoor areas if it fits better. The brewery building needs an authored destination before enabling a door trigger.

The current live terrain renderer assumes the outdoor atlas and cinematic interiors have separately authored graphics. This dedicated interior atlas is staged for an explicit interior-art integration; **do not replace the outdoor terrain atlas**. No gameplay, character, room, renderer or live asset code is changed here. Place decals on the flat ground layer and upright props at their bottom-centre anchors. Matching vat and hearth animation frames are in Batch 6.

## Review and verification

- `previews/floor-contact-sheet.png`: 16 base variants with repeat strips.
- `previews/repeat-test-8x8.png`: all four floor families tiled over 8×8 samples.
- `previews/detail-contact-sheet.png`: drains and ground decals.
- `previews/prop-contact-sheet.png`: all 12 props.
- `previews/architecture-preview.png`: building alternatives next to the actual Jim frame.
- `previews/jack-scale-preview.png`: native 384×216 illustrative brewery and forgotten cellar compositions enlarged 3×. The corresponding 1× PNGs are review compositions, not gameplay maps.

From the repository root:
```sh
node assets/art-staging/environmental-batch-5/verify.mjs
```
The repository PNG decoder, checkProp, checkTerrainDef, tileFor, buildColliders and buildTriggers were executed against the engine sources at audit commit 98801b0b0fc812808293d6b1b3d083eaf76324ea. See `validation.json`: 26 tiles, 8 decals, 14 upright entries, all checks passed, including 50 ordered compatible drainage connector pairs and two matching placeholder contracts at audit time. This is technical asset validation and review, not a live gameplay test.
