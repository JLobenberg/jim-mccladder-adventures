# Dialogue UI sound effects

- `dialogue-open.wav`: warm ascending two-note chime with a soft wooden transient. Play once when a dialogue panel opens.
- `dialogue-close.wav`: softer descending two-note chime with a wooden tuck. Play once when a dialogue panel closes.

Original synthesized mono PCM WAV one-shots (22.05 kHz, 16-bit). Do not trigger these for each typewriter character. Suggested starting gain: 0.35–0.45.

## Added by the engine side (simple synthesized placeholders; replace freely, keep the file names)
- `dialogue-write.wav` gives the typewriter a quiet pulse at most once every 120 ms.
- `dialogue-advance.wav` plays a short rising tone when a line or page advances.
- `dialogue-move.wav` plays a light beep for choice movement and scrolling help text.
- `dialogue-select.wav`: two-note confirm, played when a choice is picked.
- `menu-move.wav`: light high tick, played when the highlighted menu button changes (keys, pad or mouse hover).
- `menu-select.wav`: lower, fuller click, played when a menu button is pressed.
- `campaign-start.wav`: rising whoosh with a bright ping at the top (about 0.9 s), played when Continue or Test Campaign is chosen on the title screen.
