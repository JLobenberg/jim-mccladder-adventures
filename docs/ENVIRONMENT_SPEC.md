# Environment art & asset spec (v1)

Single source of truth for terrain, props, buildings, layering and file conventions.
Companion to `docs/SPRITE_SPEC.md` (characters). If art and this spec disagree, fix the art or change the spec **in the same commit**.

## 1. The grid (everything derives from this)
- **1 world unit = 1 tile = 16 x 16 px** on the ground, in both axes.
- Camera: orthographic, 45 degree tilt (three-quarter view). On screen, **1 unit of ground depth = 16 px and 1 unit of height = 16 px.** So an upright object that is 2 units tall is drawn 32 px tall.
- The game renders at a fixed **16:9 internal resolution of 384 x 216 px**, which at 16 px per unit shows **24 x 13.5 world units** (about 24 x 13 tiles). Widescreen was chosen to show more world, never to stretch art: tile, sprite and prop sizes do not change.
- The picture is scaled up by the **largest whole number** that fits the browser window (3x at 1280 x 720, 5x at 1920 x 1080, 6x at 2560 x 1440, 10x at 3840 x 2160; counted in device pixels, so browser zoom stays crisp), centred and letterboxed so it is always exactly 16:9. Only a window smaller than 384 x 216 uses a fractional scale. Fullscreen (key `F` or the button in the top-right corner) uses the same rule. Filtering is nearest-neighbour everywhere.
- All art is authored at **1x** (1 art pixel = 1 internal screen pixel). Never ship pre-scaled or smoothed art.
- Camera limits keep the view inside the room: the camera stops when the view edge reaches the room edge, so **rooms should be at least 24 x 13.5 units** (a smaller room is simply centred).
- Light comes from the **upper left**; shade the right side and underside darker. No baked drop shadows (see 5).

## 2. Terrain (ground tiles)
Flat 16 x 16 tiles, drawn on the ground layer. Never y-sorted.

**Base tiles** (4 variants of each grass, 2 of the rest so large areas don't look tiled):
`grass_a..d`, `dirt_a..b`, `stone_a..b` (flagstone/path), `path_a..b` (worn trail).

**Transitions** (grass <-> dirt, grass <-> stone, grass <-> path): a 16-tile "edge" set per pair, indexed by which neighbours are the *other* terrain.
Bitmask: N=1, E=2, S=4, W=8 (index 0 = no neighbours = plain base tile, 15 = surrounded). Lay out as a 4 x 4 grid, index = row*4 + col.
Inner/outer corners beyond this set are a later upgrade (47-tile "blob" set); do not ask for it yet.

**Atlas:** one PNG per family, tiles packed on an exact 16 px grid, no padding, no scaling.
- `assets/tiles/terrain.png` + `assets/tiles/terrain.json` (maps tile name -> column,row; and each transition set -> its 4 x 4 origin).
- Must tile seamlessly at 16 px; test by repeating each base tile 4 x 4.

## 3. Props
Upright sprites, **bottom-centre anchored** (see 4). Each prop ships with a manifest entry (see 6).

| Prop | Sprite (w x h px) | Footprint (units, w x d) | Blocks? | Notes |
|---|---|---|---|---|
| tree_small | 32 x 48 | 0.75 x 0.5 | trunk only | canopy overhangs, walkable under |
| tree_large | 48 x 64 | 1.0 x 0.75 | trunk only | |
| bush | 16 x 16 | 1.0 x 0.5 | yes | |
| flowers / grass tuft | 16 x 16 | none | no | decoration, ground decal layer |
| rock_small | 16 x 16 | 0.875 x 0.5 | yes | |
| rock_large | 32 x 24 | 1.75 x 1.0 | yes | |
| fence_h (east-west) | 16 x 24 | 1.0 x 0.25 | yes | tiles horizontally |
| fence_v (north-south) | 16 x 32 | 0.25 x 1.0 | yes | tiles vertically; 16 px of ground depth + 16 px of height |
| fence_gate | 32 x 24 | 2.0 x 0.25 | yes (until opened) | |
| wall (stone) | 16 x 32 | 1.0 x 1.0 | yes | top face + front face; matches the greybox walls |
| sign / post | 16 x 24 | 0.25 x 0.25 | yes | |

Rules:
- **The footprint is the collision.** It is an axis-aligned box on the ground at the prop's base, defined in the manifest, *not* inferred from the art. Collision stays small and forgiving (the trunk, not the canopy).
- Art may overhang the footprint (canopies, leaning rocks). That is intentional: it is what lets Jim walk behind it.
- Keep the visual base (trunk bottom, rock bottom) inside the footprint's width so Jim doesn't seem to stop in mid-air.

## 4. Anchors, collision and "walking behind" (layering)
**One rule for anchors:** the sprite's **bottom edge is the south edge of its footprint, and the sprite is horizontally centred on the footprint.** The anchor pixel is bottom-centre `(w/2, h)`. Characters follow the same rule (Jim: `(12, 32)`).

**Draw order, back to front:**
1. Ground tiles (flat)
2. Ground decals (flowers, cracks, worn paths, contact shadows)
3. **Y-sorted layer:** props, buildings and characters, sorted by **anchor y (the south edge of the footprint in world y; larger y = nearer the camera = drawn later)**. Ties: props first, characters after.
4. Overhead layer: things that must always cover characters (arch tops, doorway eaves, high branches) flagged `"overhead": true`
5. UI

How "walk behind" works: Jim's sort key is his feet. If his feet are north of a tree's trunk base he is drawn first and the canopy covers him; if south, he is drawn on top. No special-casing. For props wider than they are deep (long walls, buildings) the south edge is the key, which is correct because Jim cannot enter the footprint.
- Sprites use hard alpha (opaque or fully transparent). No semi-transparent pixels (they break depth ordering and the pixel look).
- Do not bake shadows into sprites. A soft contact shadow is drawn as a separate decal (`shadow_s`, `shadow_m`, `shadow_l`, 16/32/48 px wide ellipses) under each entity.

## 5. Buildings
Same rules as props, plus entrances. Seen from the tilted camera a building shows its **front wall** and **roof top**.

- **Footprint** is whole tiles. Reference size: *small house* 4 x 3 units.
- **Sprite size** = `footprint_w x 16` wide; tall = `footprint_depth x 16` (roof top face) `+ wall_height x 16` (front wall) `+ roof peak`. Example: 4 x 3 footprint, 2-unit walls = **64 x 80 px** minimum.
- **Collision:** the full footprint. Optionally trimmed by a unit at the back corners if the art tapers.
- **Entrance:** a door is 1 tile (16 px) wide, centred or offset on the **south** edge. It is a **trigger**, not a hole in the collision: a 1 x 0.5 unit rectangle just in front of the door (manifest `doors`). Walking into it loads the interior room. Door art is drawn as part of the front wall.
- Only the front (south) face and the roof need detail; the north face is never seen.
- Y-sort key: the south edge of the footprint, like any prop.

## 6. Files, naming, manifests
```
assets/
  palette.png          # 1 px swatches of the master palette (extract from approved art)
  sprites/             # characters (see SPRITE_SPEC.md)
  tiles/
    terrain.png        # atlas, exact 16 px grid
    terrain.json
  props/
    manifest.json      # one entry per prop
    <name>.png         # one PNG per prop, tight to its sprite size
  buildings/
    manifest.json
    <name>.png
```
- Names: lowercase, `kebab-case`, `<category>-<name>[-<variant>]`, e.g. `tree-small-a.png`, `rock-large-b.png`, `house-small-red.png`.
- PNG, 8-bit RGBA, transparent background, **no anti-aliasing, no gradients, no partial alpha**, no embedded colour profile.
- **Palette:** limited and shared. Reuse the master palette so Jim, enemies and the world look like one game.

Prop / building manifest entry:
```json
{
  "id": "tree-small-a",
  "file": "tree-small-a.png",
  "size": [32, 48],
  "anchor": [16, 48],
  "footprint": { "w": 0.75, "d": 0.5 },
  "blocks": true,
  "overhead": false,
  "doors": []
}
```
`anchor` must equal `[size.w/2, size.h]`. For buildings, `doors` is a list of `{ "id": "front", "x": <units from footprint centre>, "w": 1, "d": 0.5, "target": "<room id>" }`.

Rooms (`src/data/*.js`) will reference props by `id` and a ground position, and the engine derives the collision AABB from the manifest footprint. **Art and collision therefore share one source of truth.**

## 7. Delivery checklist (run before committing art)
Run `npm run check-assets` (also part of `npm test`); it enforces the sizes, grid, hard alpha, anchors, manifests and names below. A prop/building manifest is an array of entries, or `{ "props": [...] }` / `{ "buildings": [...] }`.

- [ ] Exact sizes from the table; atlas on a 16 px grid, no padding.
- [ ] Hard edges, 0 partial-alpha pixels, transparent background.
- [ ] Base tiles tile seamlessly; every transition index renders correctly.
- [ ] Props: bottom edge touches the footprint's south edge; art centred on the footprint.
- [ ] Manifest entry added with correct `size`, `anchor`, `footprint`.
- [ ] Palette: no colours outside the master palette.
- [ ] File names follow section 6.

## 8. How rooms use all this (implemented)
A room is a plain JS module (`src/data/room01.js` is the reference):
- `terrain.rows`: an ASCII map, one string per tile row, north to south, one character per 16 x 16 tile. `terrain.legend` maps characters to terrain names (`g` grass, `d` dirt, `s` stone, `p` path). Edit it by hand.
- `props`: `{ id, x, y }` placements. `id` is an entry in `assets/props/manifest.json` or `assets/buildings/manifest.json`; `(x, y)` is the **anchor** (middle of the footprint's south edge, in world units). Collision is derived from the manifest footprint.
- `npcs`: `{ id, name, character, x, y, facing }`: standing characters. `character` is a sheet id from `assets/sprites/manifest.json`, `(x, y)` is the feet = middle of the south edge of the footprint (same anchor rule as props), `facing` is `south | north | west | east`. They block movement through a default 0.7 x 0.5 footprint (override with `footprint: { w, d }`), draw the sheet's idle frame, sort with props and Jim by feet y, and get a contact shadow. They don't move or talk yet. Don't place a character just north of a tall prop: its canopy will hide them (the layering is correct, the spot is bad).
- Terrain rules: grass is the transition base. A grass cell touching dirt, stone or path uses that terrain's 4 x 4 edge set, indexed by the neighbour bitmask (N=1, E=2, S=4, W=8). If several touch, priority is path, then stone, then dirt. Overlay terrains are drawn as their plain base tiles. Edges against other pairings (e.g. dirt next to stone) are hard edges for now. Map borders draw no edge.
- `terrain.json` maps terrain names to atlas tiles: `base: { grass: [[col,row],...] }`, `transitions: { dirt: [col,row of the 4 x 4 block] }`, `transitionBase`, `priority`.
- Debug: open the game with `?debug=1` to see collision footprints (red) and door triggers (blue) over the art. Use it to check that art and footprint line up.
- **Placeholder art:** `node tools/make-placeholder-art.mjs` generates stand-in PNGs flagged `"placeholder": true` in the manifests. Real art replaces a placeholder by keeping the same id and file name and removing the flag. The generator never overwrites an entry without the flag.

## 9. Not decided yet (ask before assuming)
- Water, cliffs/elevation, interior tilesets, animated tiles (water, grass sway), seasons/lighting variants.
- Whether props get alt versions for day/night.
