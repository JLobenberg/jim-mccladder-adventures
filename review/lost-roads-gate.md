# Lost Roads stone gate and wind ward

**Canonical candidate for future renders.** The front-facing stone architecture is the approved direction. The seal is local to this crossing, pending adoption as a common asset. Other game gates and staff sprites have not changed.

[Gate reference](Lost-Roads-Gate-Reference.png) · [Transparent seal](Lost-Roads-Seal.png) · [Pressure and casting comparison](Lost-Roads-Heavy-Ward.mp4)

## Registration and construction

The road runs straight north through an opening 152 native pixels wide, centered on x 256. The two leaves hinge at x 180 and 332. Keep their thick stone courses, chains, raised keystone, torches and paired half-arches. The leaves physically close before the seal appears. Wind from the caster pulls the leaves together. The circular ward carries two opposing currents, consistent with the staff’s wind magic. This is the actual crossing motif, not a tracing of the staff sprite.

In the 512 × 496 scene, place the seal at (256, 108). The disk has a 30 px radius and 3 px centered rim. Use a #153E50 field, #FFDB89 rim and #C1FFF6 strokes 3 px wide. Rotate the same angular current by 180 degrees for the other half. The #85FFF9 halo is a separate light on the door. The transparent 1024 × 1024 PNG uses the exact drawing commands at 16× with a centered 64 × 64 native footprint. The 2000 × 1340 sheet also shows nearest-neighbor enlargement of the native mark. For the unwarded closed view the exporter suppresses only the magical flash and seal.

## Reproduction

The source is the approved 7497d33 branch snapshot, [doors()](../src/nativeCrossing.js#L138) and [its seal](../src/nativeCrossing.js#L183), with the stone material applied by [surge.cjs](surge.cjs). From the branch root serve on localhost:50639. With Chromium and Playwright installed run `node review/exportGate.cjs`. It extracts the actual drawing statements and renders the empty crossing without actors.

For the separate silent comparison create review/framesRanks and run `node review/renderRanks.cjs`. Encode 673 PNGs at 30 fps. The render overlays [pressure.cjs](pressure.cjs) and [ranks.cjs](ranks.cjs) on the earlier offline preview. The 78 attackers retain the earlier positions. Four rear casters have stronger bolts. Resistance and acceleration are choreographed. This video does not measure live performance. Distant sprites overlap and the original framing margins remain.
