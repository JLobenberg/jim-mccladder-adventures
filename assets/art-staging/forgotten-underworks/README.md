# Forgotten Underworks — art staging

Seven independently usable native-scale artwork packs for the Forgotten Underworks and future campaign dungeons. Original pixel art with explicitly documented reuse of existing project-approved assets. No gameplay or layout changes; review assets are not wired yet.

- [A — Overworld entrances](A-entrances/README.md)
- [B — Modular architecture](B-architecture/README.md)
- [C — Doors, barrels and hidden levers](C-interactives/README.md)
- [D/E — Searchable props and secrets](DE-search-secrets/README.md)
- [F — Freight machinery](F-machinery/README.md)
- [G — Signature landmarks](G-landmarks/README.md)
- [H — Objective icons](H-objectives/README.md)

Each pack includes `png/` (native game sprites), `previews/` (reference compositions, not runtime assets), `manifest.json` (filenames, sizes, anchors, draw layers, recommended collisions, states), and `verification.json` (technical checks). The source reference commit was 34a843f06ae25a39af826c49e7b2be0cb4ec4b5b; integration should use the current game code and preserve existing mechanics. Do not replace already-approved artwork or infer game rules solely from visual state. Review mockups are illustrative, not live-playtested. South approaches only for exterior entrances. The approved repository remains the authority for existing art and runtime collision.

237 native game PNGs in seven packs. Separate overlays, effects and state images should stay separate.
