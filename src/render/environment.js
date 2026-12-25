import { cellHash, buildTileGrid } from "./terrain.js";

export const isCellar = (room) => room.dungeon?.style === "cellar" || room.id === "brewery_dungeon_01";
export const wooded = (id) => id.startsWith("wild_") || ["dry_forest", "dry_woods", "dry_hollow", "rotten_woods_01", "dry_graves"].includes(id);
export function frameAt(clip, seconds, phase = 0) {
  return (Math.floor(seconds * clip.fps) + phase) % clip.frameCount;
}

export function surfaceGrid(room) {
  const grid = buildTileGrid(room.terrain);
  if (room.bridge) {
    // Pave the village streets up to the wooden bridge. This grid is a
    // private render copy. The authored roads and portal zones stay intact.
    for (let y = 0; y < room.bridge.y; y++)
      grid.cells[y] = grid.cells[y].map((name) => (name === "path" ? "stone" : name));
  }
  return grid;
}

export function grassRow(id, x, y) {
  const seed = cellHash(x, y);
  const patch = cellHash(x >> 2, y >> 2) % 7;
  if (wooded(id)) return patch < 3 || seed % 8 === 0 ? 4 : 2;
  if (id === "dry_village" || id === "schnitzelfritz_01") return seed % 12 ? 1 : 7;
  if (id === "dry_orchard" || id === "dry_garden") return seed % 3 ? 3 : 5;
  if (patch === 0 || patch === 3) return seed % 3 ? 3 : 5;
  return seed % 9 === 0 ? 6 : 0;
}

export function cellarTile(floor, x, y) {
  const seed = cellHash(x, y);
  // A pair of closed drain circuits flanking the open central aisle.
  for (const left of [7, 29]) {
    const right = left + 3;
    if (x < left || x > right || y < 9 || y > 12) continue;
    const edge = x === left ? "e" : x === right ? "w" : "";
    const end = y === 9 ? "s" : y === 12 ? "n" : "";
    if (edge || end) {
      const corner = { es: "es", en: "ne", ws: "sw", wn: "wn" }[edge + end];
      return floor.details["drain-" + (corner || (edge ? "ns" : x === left + 1 ? "grate-ew" : "ew"))].tile;
    }
  }
  const family =
    y >= 23
      ? "ale-board"
      : y < 5 || seed % 17 === 0
        ? "cracked-dungeon"
        : y === 21 || seed % 13 === 0
          ? "damp-flagstone"
          : "brewery-stone";
  return floor.base[family][seed % 4];
}

// Decorative placements only. Blocking props are attached to authored
// colliders by the renderer instead of adding new obstacles here.
export function dressRoom(room, add) {
  for (const [x,y] of room.lights || []) add("torch-flicker-a",x,y);
  if (room.dungeon?.style === "wild") return;
  if (room.dungeon) {
    for (const { x, y } of Object.values(room.portalZones)) {
      add("torch-flicker-a", x < 2 ? 1.5 : x > room.bounds.maxX - 2 ? x - 1 : x - 2.5, y < 2 ? 2 : y - 2);
    }
    return;
  }
  if (isCellar(room)) {
    for (const y of [4, 23]) for (const x of [16.5, 23.5]) add("torch-flicker-a", x, y - 0.25);
    add("hearth-flicker-a", 12.5, 23);
    return;
  }
  if (room.indoor) {
    if (room.cottage) return;
    for (const x of [1.625, 22.375]) add("lantern-flicker-a", x, 3.25);
    return;
  }
  const forest = wooded(room.id);
  const rows = room.terrain?.rows || [];
  for (let y = 2; y < rows.length - 2; y++) {
    for (let x = 2; x < rows[y].length - 2; x++) {
      if (room.terrain.legend[rows[y][x]] !== "grass" || (room.bridge && y >= 27)) continue;
      const seed = cellHash(x, y);
      if (seed % 31 === 0) add(seed & 1 ? "grass-sway-a" : "grass-sway-b", x + 0.5, y + 1);
      if (forest && seed % 67 === 0) add("fireflies-a", x, y);
      if (forest && seed % 83 === 0) add("leaf-drift-a", x, y);
    }
  }
  if (room.id === "dry_forest") add("celtic-ground-pulse-a", 28, 11);
  if (room.id === "dry_graves") add("celtic-ground-pulse-a", 16, 7);
}

// Only join contiguous placeholder bushes. Gate gaps, quest props and
// stand-alone bushes retain their authored positions and functions.
export function hedgeArt(room, p) {
  if (room.id !== "rotten_woods_01" || p.id !== "bush-a" || p.art) return null;
  const adjacent = (dx) => room.props.some((q) => q.id === p.id && !q.art && q.x === p.x + dx && q.y === p.y);
  const left = adjacent(-1),
    right = adjacent(1);
  if (left && right) return Math.floor(p.x) % 2 ? "hedge-h-a" : "hedge-h-b";
  return left ? "hedge-cap-right" : right ? "hedge-cap-left" : null;
}
