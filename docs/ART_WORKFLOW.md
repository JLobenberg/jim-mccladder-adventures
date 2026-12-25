# Art workflow: from ChatGPT to the live game

Goal: art arrives in the repo in a form the game can load, with the checker catching mistakes
before they reach the live site.

## 1. One asset type per chat
Start a fresh ChatGPT chat per asset type (characters, terrain, props, UI) and paste in the matching spec first:
`docs/SPRITE_SPEC.md`, `docs/ENVIRONMENT_SPEC.md`, `docs/UI_SPEC.md`. Include the director-approved
Irish and Celtic visual brief in `docs/ART_DIRECTION.md` with every future asset request, along with the
GBA-era pixel look, palette and the Jim reference image so every chat starts from the same brief.

## 2. Generate big, then shrink
Image generators do not produce true pixel art at 16 px. Ask for the art large (about 4-8x the target size) on a flat
background, then shrink with **nearest-neighbour** scaling and clean up by hand in Piskel or Aseprite
(hard alpha, no blur, consistent palette, feet on the correct row for sprites).

## 3. Put it in the right place
- Sprites: `assets/sprites/`, props: `assets/props/`, buildings: `assets/buildings/`, tiles: `assets/tiles/`, UI: `assets/ui/`.
- UI: edit `assets/ui/dialogue-ui.json` (see `docs/UI_SPEC.md`).
- Update the matching manifest entry and remove `"placeholder": true` from what you replaced.
- Names: lowercase kebab-case.

## 4. Check
```bash
npm run check-assets
```
Fix every error. Read warnings. Preview locally or on the live site (`?debug=1` shows footprints).

## 5. Commit small
```bash
git pull --rebase origin main
git add assets && git commit -m "Add <thing>" && git push origin main
```
One asset or one small set per commit, so a bad one is easy to undo.

## Who decides what
The director approves the look; the art side owns the pixels; the engine side owns the specs and checker.
If the checker complains about something that looks right, tell the engine side: it may be the spec that is wrong.
