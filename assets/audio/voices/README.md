# ElevenLabs Creator handoff

There are 23 c01, 30 tragedy and 27 meeting recordings. Stranger means Hooded Stranger. Use voiceId and text verbatim for each export. Save one reviewed MP3 per path relative to the repository root. Never commit account credentials.

From the repository root run `node scripts/voiceManifest.js` after delivery or a script edit. Commit the MP3s, manifest.json and generated src/audio/voices.js together. The generator includes only files present with an assigned voice. A filename depends on the exact speaker and text. Beat is for review only. Changed dialogue stays silent until recorded again.

Test Development → Test Campaigns → Test Campaign 6 → The Pub · A Stranger’s Pint and Development → Plot Devices → John’s Tragedy. For the first Melvin introduction, use Development → Plot Devices → Meeting Melvin (the real Test 6 Barstool Meadow encounter). It uses the same established Jim and Melvin voices with ElevenLabs eleven_v4, MP3 44.1 kHz/128 kbps. Check advance during speech, mute, scene exit and re-entry before release.
