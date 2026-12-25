# Environmental batch 6 — A living Schnitzelfritz Valley

Final environmental animation drop. Nineteen horizontal, native-resolution loop sheets containing 114 game frames, plus corresponding native frame-zero PNG fallbacks. All frames are identical in dimensions within a sheet, with no gutters or padding. Every visible pixel is in the master palette and all transparency is hard. No gradients, glow textures, soft edges, baked shadows or gameplay effects.

## Contents

| Family | Sheets | Frame size |
|---|---:|---|
| Swaying grass and foliage | 4 | 16×16 |
| Lantern and torch flicker | 2 | 16×24 |
| Drifting leaf | 1 | 16×16 |
| Water surface and two banks | 6 | 16×16 |
| Bubbling vat and hearth | 2 | 48×48 |
| Chimney smoke | 1 | 24×40 |
| Fireflies | 1 | 16×16 |
| Celtic standing stone and ground pulse | 2 | 24×40 and 32×32 |

`manifest.json` declares exact dimensions, frame count, suggested fps, looping, render layer, anchor and collision guidance. The vat and hearth start with **pixel-identical Batch 5 static assets**; only the beer surface and fire pocket change. Foliage sheet frames zero match the two existing Batch 4 shrubs. Keep their collision, anchor and original ID while selecting the animated version; never substitute unrelated art. Three new static upright definitions (lantern, torch, standing stone) are in `static/manifest.json`. The stone is blocking; the lantern and torch are decorative wall fixtures.

Ground water variants share identical per-frame boundary pixels. West/east banks have matching top/bottom boundaries and a common interior water edge. Each bank is a north–south straight bank; this is not a complete arbitrary river autotile set. The final palette extends earlier palettes with subdued stream, folklore and smoke tones.

## Using the assets

No environmental animation loader or interior/water terrain integration is assumed by this handoff; the artwork and metadata are ready for Codex to integrate. Keep static fallback PNGs until a renderer supports looping sprite sheets. Clip each source frame to its declared rectangle and use nearest-neighbour. Respect the specified ground, y-sorted or ambient layer and anchor. Suggested fps is cosmetic, not a simulation tick contract. Phase offset noninteractive decorations where useful; do not change gameplay collision or add story triggers just because these assets exist. Smoke originates at the chimney outlet and is overhead. Fireflies and the Celtic decorations are not pickups or hazards. Water artwork makes no decisions about traversability.

## Review and verification

The `previews/` directory contains frame-by-frame contact sheets, an 8×8 tiled water sample, actual Jim scale compositions, and a short nearest-neighbor animated GIF montage. The GIF is illustrative only; it resets the montage after three seconds and is not a runtime texture. Runtime animation comes from the exact PNG sheet rows.

From repository root:
```sh
node assets/art-staging/environmental-batch-6/verify.mjs
```
`validation.json` records all 114 frames passing size, palette, alpha and nonempty-frame checks. The current repo's checkProp was applied to 38 y-sorted frames, all fixed bottom contacts checked; four static references match exactly, both equipment structures remain unchanged outside the localized animation, all 24 water interior frames and 12 bank frames have matching boundary pixels, and three static prop definitions validate.

## Environmental roadmap complete

The final asset sources for the six requested art batches are all under `assets/art-staging/environmental-batch-1` through `environmental-batch-6`. Use only the finalized versions there, preserve previously approved live artwork, and follow each batch's manifest and integration notes. The complete artwork is staged; implementation, actual room design and gameplay testing remain separate integration work.
