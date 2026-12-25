# Mr. Farty Pants — sound effects

Four CC0 (public domain) recordings from BigSoundBank, trimmed, downmixed to mono, resampled to 22.05 kHz 16-bit PCM WAV, and peak-normalized to -3 dBFS. No Suno credits were used. Attribution is included to preserve provenance.

| Asset | Suggested usage | Original source and author |
| --- | --- | --- |
| fart-regular-1.wav | Regular comedic fart | [Flatulence #1](https://bigsoundbank.com/flatulence-1-s0111.html), charlesdu76 |
| fart-regular-2.wav | Short regular variant | [Flatulence #2](https://bigsoundbank.com/flatulence-2-s0240.html), DenisChardonnet |
| fart-discreet.wav | Awkward dialogue beat | [Flatulence #4](https://bigsoundbank.com/flatulence-4-s1031.html), Joseph Sardin |
| fart-heavy.wav | Signature large fart attack or dramatic gag | [Pony flatulence #2](https://bigsoundbank.com/pony-flatulence-2-s1855.html), Joseph Sardin |

All four source pages specify CC0: https://creativecommons.org/publicdomain/zero/1.0/

The roaming releases use `fart-regular-2.wav`, the Woods rescue uses `fart-regular-1.wav`, and the scripted pie scene uses `fart-discreet.wav`. These three edits use only the corresponding recordings from commit `0d10281`. Local filtering, a falling pitch, soft saturation and short edge fades give them more bite. The rescue and pie edits bring the sound forward within the original clip lengths to line up with the animation. The unused heavy recording is unchanged.

The game plays each release once at 80% volume. The -3 dBFS source peaks leave about 5 dB of headroom at playback. When updating a recording, set its revision in `src/audio/fartyPants.js` to the first eight characters of its SHA-256 digest.

## Dungeon Smash player Poot

`smash-raspberry.wav` uses [Raspberry.aif by oldedgar](https://freesound.org/people/oldedgar/sounds/97979/) ([CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/)). The public HQ MP3 preview was converted to 22.05 kHz mono 16-bit PCM with short edge fades and a −3 dBFS peak. The playable Farty kit uses this single cue at release. Guild enemies and story cues retain their own recordings.
