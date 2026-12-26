# Farty's Power Reveal: playable lead-up (Development only)

Entry: Development → Plot Devices → Farty’s Power Reveal. Combat → First Hooded Stranger Encounter is the same disposable prototype; Hooded Stranger Duel · Original and Farty's Power Reveal · Original Preview remain independent.

- Old Wayroad: two ordinary creatures; compass then directs Jim to the sealed freight arch. Jim and Melvin recognize the original pub stranger.
- Five illustrated/voiced pre-fight lines. The hooded stranger is unnamed, and no cult organization is revealed. Jim retains his wooden tankard, five-heart cap, ordinary beer attacks, dodge/block and Melvin’s normal assistance; no advanced skills.
- Two-phase duel: a visible line tracks then locks 20 ticks before a strike. A second phase forks the line; a timely tankard hit between the main arc and the two delayed arcs interrupts it. Both successful avoidance and a broken cast create punish windows. Retry restores current kit and gradually adds a bounded telegraph allowance.
- He is driven to 1 HP (not killed); four illustrated/voiced post-fight lines reveal only that he is an initiate before he vanishes in a flash. A short quiet beat follows. Three other hooded figures arrive, then two more. Their staggered lightning can be sidestepped, blocked, interrupted, or dodged. Low HP or time fallback produces the cinematic handoff; no forced death or damage.
- The last stand is the exact user-approved 24.033333s Wind-and-Stone-Granite.mp4 with the approved sound design and visuals. Stored in six byte-exact parts to keep repository upload manageable, reconstructed into a browser video Blob without transcoding. SHA-256 d12727e2f81d8208bb1ddd44b257b1efe17accda891db26ffe89a609cfa0035d. The cut signifies a cinematic camera change; geography matching and a gameplay-to-shot camera tween are future integration tasks. The original interactive reveal and original 20-second in-engine preview are preserved.
- No campaign map links, quest flags, production save edits or new music. Uses the existing game soundtrack during gameplay and mutes it under the approved video.

Art: original three-character concept and hood portrait referenced for nine distinct new panels; source sheets available separately in review assets. The voice clip mapping and generation IDs are in src/audio/cultistVoices.js. Existing cast IDs, multilingual model, captions match generated recordings. No generated art is a new character source of truth.

Verification: test/cultistStory.test.js exercises normal native inputs across the lead-up, encounter, victory threshold, retry, quiet beat, reinforcements and handoff; also verifies every panel and voice path plus the original movie checksum. Original combat, menu, Expanse and UI tests remain.
