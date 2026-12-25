// Pure terrain logic (no Three.js, no DOM): ASCII rows -> grid -> atlas tile choice.
// Rules are documented in docs/ENVIRONMENT_SPEC.md section 2.

export function buildTileGrid(terrain) {
  const { rows, legend } = terrain;
  const h = rows.length;
  const w = rows[0].length;
  const cells = rows.map((row, y) => {
    if (row.length !== w) throw new Error(`terrain row ${y} has length ${row.length}, expected ${w}`);
    return [...row].map((ch) => {
      const name = legend[ch];
      if (!name) throw new Error(`terrain: character "${ch}" is not in the legend`);
      return name;
    });
  });
  return { w, h, cells };
}

// Bit set for each of N=1, E=2, S=4, W=8 whose neighbour is `name`.
// Cells outside the grid count as "not name" (no edge drawn at the map border).
export function neighbourMask(grid, x, y, name) {
  const at = (cx, cy) => (cx >= 0 && cy >= 0 && cx < grid.w && cy < grid.h ? grid.cells[cy][cx] : null);
  return (at(x, y - 1) === name ? 1 : 0) | (at(x + 1, y) === name ? 2 : 0) |
         (at(x, y + 1) === name ? 4 : 0) | (at(x - 1, y) === name ? 8 : 0);
}

// Deterministic per-cell variation so large areas don't look tiled.
export function cellHash(x, y) {
  let h = (Math.imul(x, 73856093) ^ Math.imul(y, 19349663)) >>> 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177) >>> 0;
  return (h ^ (h >>> 16)) >>> 0;
}

// Which atlas tile ({ col, row }) draws cell (x, y)?
//  - Overlay terrains (dirt, stone, path) are drawn as their plain base tiles.
//  - A cell of the transition base (grass) touching an overlay terrain uses that
//    overlay's 4 x 4 edge set, indexed by the neighbour bitmask. If several overlay
//    terrains touch, the first in `priority` wins.
export function tileFor(grid, x, y, def) {
  const name = grid.cells[y][x];
  if (name === def.transitionBase) {
    for (const overlay of def.priority) {
      const mask = neighbourMask(grid, x, y, overlay);
      if (mask !== 0) {
        const [c0, r0] = def.transitions[overlay];
        return { col: c0 + (mask % 4), row: r0 + Math.floor(mask / 4) };
      }
    }
  }
  const variants = def.base[name];
  if (!variants) throw new Error(`terrain: no base tiles for "${name}"`);
  const [col, row] = variants[cellHash(x, y) % variants.length];
  return { col, row };
}
