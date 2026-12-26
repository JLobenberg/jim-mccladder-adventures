# ElevenLabs Creator handoff

The manifest enumerates the c01, tragedy, meeting and the Dry Tap recordings. Stranger means Hooded Stranger. Use voiceId and text verbatim for each export. Save one reviewed MP3 per path relative to the repository root. Never commit account credentials.

From the repository root run `node scripts/voiceManifest.js` after delivery or a script edit. Commit the MP3s, manifest.json and generated src/audio/voices.js together. The generator includes only files present with an assigned voice. A filename depends on the exact speaker and text. Beat is for review only. Changed dialogue stays silent until recorded again.

Test Development → Test Campaigns → Test Campaign 6 → The Pub · A Stranger’s Pint and Development → Plot Devices → John’s Tragedy. For the first Melvin introduction, use Development → Plot Devices → Meeting Melvin (the real Test 6 Barstool Meadow encounter). It uses the same established Jim and Melvin voices with ElevenLabs eleven_v4, MP3 44.1 kHz/128 kbps. Check advance during speech, mute, scene exit and re-entry before release.

## Dry Tap cast (Test 6)

- Jim McCladder: established Schnitzelfritz Jim v1, `wg01jRdtEcKaG8ROhVeN`.
- Dry Tap Publican: Sean – Irish Narrator (Dublin), `dT5SO0OPYGxTs2qJ5Cg2` (distinct from the Galway opening publican).
- Trudi: Colleen – Warm Southern Irish Woman, `1OYA2kgM85gF2eGN8HEp`.
- Gentleman (later identified as Commissioner Coddington): Giles – Aristocratic British Narrator, `Qnp3tqhQHIbPOCt45v0T`.

All four use eleven_v4, default actor settings, one reviewed take per spoken box (MP3, 44.1 kHz/128 kbps). The caption “(Snickers.)” was rendered as `[chuckles]` performance direction, not spoken text. Scene assets live in `dry-tap/`; the manifest’s scene IDs match the actual game events. Dry Tap speech was level-matched against the existing Meeting Melvin scene (median −18.8 dBFS) with peak-safe gain only; music volume is unchanged. Choice buttons and narration remain silent. The chapter preview and campaign director share these clips.

The early Dry Tap follow-up expansion adds 29 distinct exact-caption variants (lunch retry, slate, repeat bar, Bottomless Cask quest offer/decline/directions, all sample combinations, member and minutes). Existing first-visit and referral recordings are preserved without replacement. Jim and Melvin retain their established voices; Sean continues as Dry Tap publican. Narration, menu choice text and later jug/supper scenes are unchanged.

## Common Fields and the Oak (Test 6)

The Fintan coat and Melvin’s letter scenes retain the same existing Jim, Melvin and John voices. The 18 distinct exact-caption takes are in `character-memories/`. The alternate hat route uses the same coat takes because it is the same, mutually exclusive discovery. The nest repair and hen choreography remain timed and unvoiced. All text, branch and quest effects are unchanged.

### Cottage brewing, the failed return pint, and Róisín’s freight knot (Test 6)

30 exact authored spoken lines, ElevenLabs v4, matched to the current captions and aligned before integration. Existing Jim, Farty, Melvin and Dry Tap Publican voices reused. Róisín: Jordan — Young Irish Woman (`cMnMwhoOlFYOQDBWBwU1`). No extra takes; 715.9284 credits for all 30. Narrative-only beats and original timed animations remain silent. The two rope choice branches preserve their original effects.
