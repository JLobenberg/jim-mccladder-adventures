# Mr. Farty Pants — opening fart gag (Batch 7 supplement)

This is dedicated character art for the existing fart gag, in the same live character silhouette and eight-color palette as the other Batch 7 animations. No source artwork is replaced. The 144×128 sprite sheet contains four rows (south, north, west, east), six 24×32 frames each, no gutters, hard transparency, anchor (12,32).

| Column (zero-based) | Action | Duration |
|---|---|---|
| 0 | Original idle | 110 ms |
| 1 | Brace | 130 ms |
| 2 | Strain / squat | 210 ms |
| 3 | Release / arms spread | 160 ms |
| 4 | Recoil | 160 ms |
| 5 | Satisfied recovery | 220 ms |

Play once, then return to existing idle. **Emit the gas and play one sound at entry to column 3 (450 ms).** The existing separate 4-frame, 32×32 fart cloud is referenced by path in the manifest; no duplicate effect, baked gas, or sound is included. See the direction/emitter metadata and layer the cloud behind or in front of the actor according to its facing. The GIF demonstrates illustrative timing using the existing cloud and staged grass. The previews are not game assets.

## Codex handoff

Read the manifest and coordinate this supplement with the earlier Batch 7 animations. In the current `src/render/companyStage.js`, `pies` source dialogue line 17 uses a procedural height dip and placeholder `toot`. Replace that specific gag with the dedicated one-shot sequence and the existing `fart-discreet.wav`, using the existing audio settings and event system. Do not combine the procedural squash with the new discrete frames. Ensure skipping or advancing dialogue doesn't leave the character stuck in an action or re-trigger the sound on each update. Return to the original idle and preserve all other dialogue, scene movement and animation behavior.

The repository's party combat at the audit commit is melee-only. The fart animation and heavy fart cue are available for a designated future attack, but this art delivery does not authorize new mechanics or change the existing punch, damage, hit timing, AI, or balance. Use the same original gas texture if a designated attack is implemented separately.

## Validation

Run from repository root:

```sh
node assets/art-staging/character-animation-batch-7-fart/verify.mjs
```

All 24 frames passed the engine sheet validator, source palette, distinct poses, hard alpha and planted boots tests. The four idle frames exactly match existing movement idle. The native foot baseline intentionally preserves the source one-pixel gap (the engine accepts that consistent offset with a warning). Existing source gas and audio are unchanged; the village pie scene now uses this one-shot action with the discreet recording.
