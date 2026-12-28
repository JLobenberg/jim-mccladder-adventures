# Farty's Power Reveal: playable lead-up (Development only)

Entry: Development → Plot Devices → Farty’s Power Reveal. Combat → First Hooded Stranger Encounter is the same disposable prototype; Hooded Stranger Duel · Original and Farty's Power Reveal · Original Preview remain independent.

- Old Wayroad: two ordinary creatures; compass then directs Jim to the sealed freight arch. Jim and Melvin recognize the original pub stranger.
- Five illustrated/voiced pre-fight lines. The hooded stranger is unnamed, and no cult organization is revealed. Jim retains his wooden tankard, five-heart cap, ordinary beer attacks, dodge/block and Melvin’s normal assistance; no advanced skills.
- The duel was rebuilt on December 27; see **The fight** below. The old two-phase version is still Combat → Hooded Stranger Duel · Original.
- He is driven to 1 HP (not killed); four illustrated/voiced post-fight lines reveal only that he is an initiate before he vanishes in a flash. A short quiet beat follows. Three other hooded figures arrive, then two more. Their staggered lightning can be sidestepped, blocked, interrupted, or dodged. Low HP or time fallback produces the cinematic handoff; no forced death or damage.
- The last stand is the exact user-approved 24.033333s Wind-and-Stone-Granite.mp4 with the approved sound design and visuals. Stored in six byte-exact parts to keep repository upload manageable, reconstructed into a browser video Blob without transcoding. SHA-256 d12727e2f81d8208bb1ddd44b257b1efe17accda891db26ffe89a609cfa0035d. The cut signifies a cinematic camera change; geography matching and a gameplay-to-shot camera tween are future integration tasks. The original interactive reveal and original 20-second in-engine preview are preserved.
- No campaign map links, quest flags, production save edits or new music. Uses the existing game soundtrack during gameplay and mutes it under the approved video.

Art: original three-character concept and hood portrait referenced for nine distinct new panels; source sheets available separately in review assets. The voice clip mapping and generation IDs are in src/audio/cultistVoices.js. Existing cast IDs, multilingual model, captions match generated recordings. No generated art is a new character source of truth.

Verification: test/cultistStory.test.js exercises normal native inputs across the lead-up, encounter, victory threshold, retry, quiet beat, reinforcements and handoff; also verifies every panel and voice path plus the original movie checksum. Original combat, menu, Expanse and UI tests remain.

## The fight

**One rule, the same for everybody: lightning goes to the pint.** He slides a glowing pint down the road the way he slid one down the bar in Ireland, then calls lightning to it. Whoever is beside it is hit. Jim can knock it back with the tankard, a Beer Blast or Foam Splash. The bosses that already exist use other ideas: Mr Tully's rolling walls, Blackthorn's stamp and rings, Ma Bríd's bells, the Warden's steam and casks.

| Round | What's new |
| --- | --- |
| One | One pint, with a longer first warning. A single bolt between rounds. |
| Two | Two pints, joined by lightning. He vanishes and reappears after pouring, so the angle changes. The forked bolt can be broken with a smack before it forks. |
| Three | He goes to the gate and it pulls. Jim and the pints slide north; the threshold hurts. |

- Behind his ward a smack does a tenth of its damage. His own lightning does 4 and leaves him open for 2.5 seconds. After a missed bolt he is winded for a second, so the fight can be won without the pints, much more slowly.
- A straight bolt can be blocked, for 2 guard. The burst round a pint can't.
- Each hit that would skip a round stops at its threshold. Each defeat gives longer warnings and takes 8% off his health, up to four times.
- Rounds two and three open with lines already recorded: "That tankard won't save you." and "Then I shall send you back."
- Two of his pints are left standing for the three hoods who follow, and the rule holds for them.
- `E` beside a pint offers a drink. Jim declines.

Numbers and patterns are at the top of `src/sim/stranger.js` (`STRANGER`, `TIMING`, `PLAN`). `assets/sprites/combat/hooded-pint.png` is **placeholder art** (three 16 × 16 frames: two of glow, one charged). No new voice, music or lore.
