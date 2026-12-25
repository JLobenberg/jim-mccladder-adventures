# UI spec: dialogue box, nameplate, prompt, icons

The art side draws the UI; the engine reads **`assets/ui/dialogue-ui.json`** and positions everything from it.
Change a number or swap a PNG there and the game follows, no code change. If the JSON is missing the game falls back to a
plain built-in box.

## Big picture
- UI sits on the same pixel grid as the world: 1 image pixel = 1 picture pixel, scaled by the same whole number as the
  picture, nearest-neighbour, hard alpha only. All lengths in the JSON are picture pixels.
- The frame is **not** stretched: it is a fixed 304x64 picture, bottom-centred with an 8 px margin (the JSON's `position [8,108]` is for a 320 x 180 picture; the picture is now 384 x 216 so the frame is centred instead).
- Text is live (not baked into PNGs), so dialogue can change without redrawing art.

## What the JSON controls (all read by `src/ui/skin.js`)
| key | meaning |
|---|---|
| `frame.file/size` | dialogue box art. `textRect [x,y,w,h]` is where text goes; `indicatorPosition [x,y]` is the arrow/end icon. |
| `nameplate` | name tab. `positionRelativeToFrame`, `textRect` (name is centred in it; a too-long name shrinks to fit, never clipped). Hidden when no speaker. |
| `prompt` | the "E: talk to ..." label, 9-slice (`nineSlice [top,right,bottom,left]`), grows with its text, minimum `size`. |
| `icons` | one atlas (`cell` size). `continue` = two cells swapped every `continueFrameMs`; `end` = last page; `choice` = reserved. Reduced-motion users get a static arrow. |
| `colors.text / speaker` | text and name colours. |
| `recommendedFont` | `sizePx`, `lineHeightPx`, `maxVisibleLines` (4 at 8/10 px in a 40 px text area). |
| `portraitFrame`, `choiceFrame` | **reserved**, validated but not drawn yet (no portraits or choices yet). |

## Text and pages
- Font: **Pixelify Sans** (SIL Open Font License, `assets/fonts/`). A font is a file, not a picture, so ChatGPT cannot draw it; to change the look,
  replace the font file (keep an open licence and its licence text beside it).
- Long lines are word-wrapped to the text width and split into pages of at most `maxVisibleLines`; each page uses the same
  typewriter, E / Space / Enter controls and arrow. Nothing is cut off. Writers do not paginate by hand.

## Checker (`npm run check-assets`)
Every PNG exists and matches its `size`; hard alpha; `textRect`s sit inside their images; `nineSlice` whole numbers with a stretchable middle;
icon cells inside the atlas (the atlas must include every cell named, including `choice`, so the engine can size it); colours are `#rrggbb`.

## Choice menu

`choiceFrame` (9-slice, border from `nineSlice`) and the `icons.choice` cell are now used. The panel hangs above the right end of the dialogue frame, 10 px per row plus the 7 px borders (height = 14 + 10 x options), sized to the longest option (min 64 px). The cursor is drawn before the selected row, which uses the speaker colour. Without the art, a plain box with a `▶` cursor is used.
