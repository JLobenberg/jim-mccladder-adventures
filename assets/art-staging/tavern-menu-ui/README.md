# Irish tavern menu skin

A visual-only, opt-in stylesheet and 15 native-resolution pixel-art parts for the existing 384×216 menu system. Referenced existing menu implementation audited through commit `1b2bfe1d419b0cd2e059e248a6fe76a48bca3959`. Oak grain rails, aged brass, Celtic knot medallions, clover cursor, deep bottle green, parchment-gold active rows. Text stays live; use the existing Pixelify Sans and Meadow Z fonts.

## Review
- [Pause menu concept](previews/pause-layout.png)
- [Backpack concept](previews/backpack-layout.png)
- [Journal / tutorials concept](previews/journal-layout.png)
- [Title composition concept](previews/title-layout.jpg) — original, approved illustration; unchanged.
- [Native elements enlarged contact sheet](previews/elements-contact.png)

These PNG/JPG reviews are manually assembled layout concepts using native assets, current menu model labels, and existing world and item art, not screenshots of a live implementation. The preview world is a fixture for the review page only; none of these previews should be loaded by the game. The added `review.html` imports the actual current game menu view modules and base game stylesheet, using isolated fixture data rather than actual save files or gameplay. Serve the repo root over HTTP and open:

```
assets/art-staging/tavern-menu-ui/review.html?screen=pause
```

Screen choices: `title`, `save`, `name`, `options`, `pause`, `confirm`, `controls`, `defeat`, `summary`, `pack`, `lesson`, `lesson-below`, `journal`, `library`, `map`. Add `&pad=1` for controller labels, `&before=1` for the old visual treatment, or `&scale=2` for a specific integer scale. The review fixture is for visual inspection, not a replacement game or complete simulation of menu input.

## Integration instructions for Codex

1. Pull the latest main. Read this README, `manifest.json`, and `tavern-menu.css`. Keep all original UI artwork and files, title art loader, dialogue geometry, font files, HUD positions, UI data, menu logic and bindings.
2. Add the stylesheet after the existing `src/ui/tutorials.css` link in `game.html`:
   ```html
   <link rel="stylesheet" href="./assets/art-staging/tavern-menu-ui/tavern-menu.css">
   ```
   Add `tavern-ui` to the existing `#stage` class list (do not replace `skinned`, which is added independently by the engine). The skin is scoped, reversible and works from a GitHub Pages subpath; PNG paths resolve relative to the stylesheet. For promotion into `assets/ui/` later, move CSS and `art/` together and adjust only the stylesheet link.
3. The existing shared title and pause menu view retains its same rows, selected classes and event handlers. The CSS dresses the title/slots/options/controls, pause/save/confirm/defeat and summary menus. Preserve recently added title illustration behavior on every pre-game screen.
4. The backpack stays 176 picture pixels wide, 2×5 slots, with the same exact atlas icons, stack counts, equipped weapon, drink mode, keys, tooltip, crafting link, and selected cursor. Picked green, partner blue, and an independent amber cursor ring can coexist. Preserve guidance highlights and the existing side tutorial card. Journal retains tab order, map renderers and scroll containers; tutorial notes use smaller six-pixel frame rails, including the new below placement.
5. Keep original gameplay, player data, save/load, controls, tutorial trigger and combat code untouched. Do not change dialogue art, title illustration or canonical tankard. Do not introduce new items or menu actions for decorative reasons.
6. Run `node assets/art-staging/tavern-menu-ui/verify.mjs` and `npm test`. Test live in-game at 1×, 2×, 3× and stretch/portrait modes as supported. Check pause's ten rows, longest settings/delete-confirmation text, save slot names, controls scrolling, backpack's two-row slots (picked+partner+cursor+guided), side/below tutorials, journal tabs and map labels. Test keyboard, mouse and controller navigation, focus, save, resume and exit. Fix only relevant presentation issues; keep controls and all actions as coded.

## Validation status
Native 15 PNG assets have exact manifest dimensions, binary transparency and valid nine-slice boundaries; the stylesheet references every asset, and PNGs are checked using the game's own decoder. The local Chromium wrapper could not start because its executable is missing. The static concept previews have been visually checked, but the DOM review fixture and live assembled CSS require browser validation by the integrator. This drop deliberately does not change the live game HTML or renderer.
