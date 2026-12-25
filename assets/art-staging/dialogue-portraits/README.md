# Dialogue portraits — The Unlikely Company

Original head-and-shoulders mugshots for the three Act I protagonists. The already-approved `assets/ui/title-background.png` is the facial and costume reference, and the current movement sheets are scale/style references. The title art and live movement sprites differ in some clothing colors: these portraits intentionally use the title artwork's olive cap/russet waistcoat for Jim, sage-grey zombie face and ragged brown vest for Melvin, and ginger beard/green vest for Mr. Farty Pants. Existing sprites and title art are untouched.

The three production portraits are hand-refined at native 32×32 pixel resolution, using limited character-specific palettes, opaque or transparent pixels only, and square nearest-neighbor display. The dialogue and Party HUD now use the 1086×362 source concept as three square portraits in manifest order. The 32×32 PNGs remain available if the sheet cannot load. No labels, background or frame are baked into the production portraits.

| Character | Native PNG |
|---|---|
| Jim McCladder | [jack.png](portraits/jack.png) |
| Melvin | [melvin.png](portraits/melvin.png) |
| Mr. Farty Pants | [mr-farty-pants.png](portraits/mr-farty-pants.png) |

[Framed portrait contact sheet](previews/portrait-contact.png) · [Dialogue layout preview](previews/dialogue-layout.png) · [Concept reference](previews/concept-reference.jpg)

## Codex handoff

The existing `assets/ui/dialogue-ui.json` already reserves a 42×42 portrait frame with a 32×32 portrait rectangle. The existing frame art fits the three native portrait files with no resizing needed. The higher-resolution portraits use the same frame geometry. Use the manifest's explicit speaker-name aliases and canonical asset paths. Show only the portrait belonging to the current speaker, including when a line continues to its next page. No portrait for narrator, unknown speaker, or unskinned dialogue; hide old portrait when speaker changes or dialogue closes. Use `pointer-events: none` on the portrait so the current click/tap advance and choice input handlers keep working.

### Layout and pagination

- Draw the existing `assets/ui/portrait-frame.png` at (9,11) relative to the existing dialogue frame, 42×42 picture pixels. Position the new portrait at (5,5) relative to that portrait frame, or (14,16) relative to the dialogue frame, 32×32 picture pixels. Scale each dimension with the existing dialogue `--u`, preserve pixelated rendering and existing nameplate, continue marker and choices. Keep the current Jim-green / other-speaker-red dialogue fills.
- With portrait use `frame.textRectWithPortrait: [56,12,236,40]`; otherwise keep `frame.textRect: [12,12,280,40]`. Do not just change CSS text width without repaginating, or text can overlap the frame/clip.
- The existing `main.js` constructs a single pagination callback. Extend it, `expandPages` and `expandNodes` in `src/dialogue/dialogue.js`, and **both** the dialogue paging and source-line `pageMap` in `src/story/company.js` so the width decision can take the speaker name as an optional second argument (preserve one-argument callers). Use precisely the same choice of width and page calculation in both paths. Keep four lines per page, current safety margin, choice-on-final-page behavior, typewriter, authored source-line cue timing and save/resume-by-source-line unchanged. Add tests for known speakers and unknown speakers, multipage lines with choices, and resumed company dialogue. Do not modify the story script to fit.
- Keep existing `skinVars` prompt prefix `--pf-*` untouched (it refers to prompt frame, not portrait); use separate portrait vars or manifest values. Keep existing dialogue inputs and onAdvance/voice attributes intact. Preserve all current combat, saves, music, menu systems and sprites.

## Validation

```sh
node assets/art-staging/dialogue-portraits/verify.mjs
```

All three native PNG files pass the game PNG decoder, dimensions, hard alpha, connected silhouette, palette and existing dialogue geometry checks. The preview uses the actual dialogue and portrait frames, title-derived faces, speaker colors, and sample dialogue. It is a static layout concept, not a live in-game screenshot. Current dialogue renderer has not yet been modified and browser integration has not been tested.
