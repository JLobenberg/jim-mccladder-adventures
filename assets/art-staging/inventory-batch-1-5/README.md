# Inventory icons — Batch 1.5 (Schnitzelfritz Valley)

Original pixel-art icon atlas for the backpack, equipped weapon slot, quick-swap drink selector and separate key item pocket.
- `inventory-icons-32.png`: 256 × 128, 8 columns × 4 rows of 32 × 32 cells.
- `inventory-icons-24.png`: 192 × 96, same 8 × 4 grid with 24 × 24 cells.
- `inventory-icons.json`: exact requested item IDs, zero-based column and row, categories and atlas dimensions.
- `inventory-icons-preview.png`: 4x nearest-neighbor preview of 32px atlas, for review only.

For any icon ID, look up its `col` and `row`, then crop exactly `x=col*cellSize, y=row*cellSize, w=cellSize, h=cellSize`. Use nearest-neighbor/pixelated filtering. Transparent pixels have alpha 0, opaque art alpha 255. Every icon has internal transparent margin and no text label. No gutter between cells. Five intentionally empty cells are reserved, not selectable items.

All 27 requested IDs are present. Row 0: weapons followed by drinks. Rows 1 and 2: ingredients, weapon parts, consumables and curios. Row 3: key items.
The pressurized tap tankard icon is a downsample of the **same canonical beer-tankard.png** already approved, not a replacement weapon texture. Hops and water are derived from prior valley pickup art for continuity.

This commit adds presentation assets only. Do not change inventory capacity, item recipes, stack limits, equipment rules, unlocks or sim logic. Royal keg mug and Jameson shot are icon art for future unlocked tiers; their mere presence does not unlock them. Do not bake quantities, availability, selection borders, or names into the art. Keep key item pocket separate from stackables. Use exact item IDs or explicitly map them to existing sim IDs, rather than renaming existing data.

The 32px and 24px grids were validated for exact dimensions, binary alpha, 27 non-empty cells and clear cell margins. No game integration or gameplay testing performed.
