// Outdoor maps drawn as shapes. Whatever isn't opened is woodland: the walls, the
// hedge along the path and the trees behind it all come from the same mask, so what
// looks shut is shut. Coordinates are whole tiles.
import { frameValley } from "../valleyEdges.js";

const hash = (x, y) => (((x * 73856093) ^ (y * 19349663)) >>> 0) % 97;
const trees = ["tree-oak-a", "tree-woodland-a", "tree-birch-b", "tree-oak-b", "tree-woodland-b", "valley-alder"];
const low = ["bush-woodland-a", "fern-a", "bush-woodland-b", "fern-b", "bush-flowering-a"];

export const prop = (id, x, y, art) => ({ id, x, y, ...(art && { art }) });

export function land(base, { w, h, portals, shapes, bridge, playerStart, extra = {} }) {
  const room = structuredClone(base);
  const open = Array.from({ length: h }, () => Array(w).fill(false));
  const tiles = Array.from({ length: h }, () => Array(w).fill("g"));
  const set = (x, y, tile) => {
    if (x < 0 || y < 0 || x >= w || y >= h) return;
    open[y][x] = true;
    if (tile) tiles[y][x] = tile;
  };
  const disc = (cx, cy, r, tile) => {
    for (let y = Math.floor(cy - r); y <= cy + r; y++) for (let x = Math.floor(cx - r); x <= cx + r; x++)
      if (Math.hypot(x + .5 - cx, y + .5 - cy) <= r) set(x, y, tile);
  };
  for (const [kind, tile, ...s] of shapes) {
    if (kind === "disc") disc(...s, tile);
    else if (kind === "rect") for (let y = s[1]; y < s[3]; y++) for (let x = s[0]; x < s[2]; x++) set(x, y, tile);
    else {
      const [half, ...points] = s; // a road: open ground either side of a worn strip
      for (let i = 1; i < points.length; i++) {
        const [ax, ay] = points[i - 1], [bx, by] = points[i], n = Math.ceil(Math.hypot(bx - ax, by - ay) * 2);
        for (let k = 0; k <= n; k++) disc(ax + (bx - ax) * k / n, ay + (by - ay) * k / n, half);
      }
      for (let i = 1; i < points.length; i++) {
        const [ax, ay] = points[i - 1], [bx, by] = points[i], n = Math.ceil(Math.hypot(bx - ax, by - ay) * 2);
        for (let k = 0; k <= n; k++) disc(ax + (bx - ax) * k / n, ay + (by - ay) * k / n, Math.min(half, 1.45), tile);
      }
    }
  }
  for (const old of ["ordinary", "rescuePocket", "valleyArch", "reservePosts", "clearFlag", "encounterSight", "keepEncounter", "freightRide", "clearMessage"]) delete room[old];
  const spawns = {}, portalZones = {};
  for (const [side, mid] of Object.entries(portals)) {
    const upright = side === "east" || side === "west";
    const at = n => side === "east" ? w - n : side === "south" ? h - n : n;
    const point = n => upright ? { x: at(n), y: mid } : { x: mid, y: at(n) };
    spawns[side] = point(3);
    portalZones[side] = { ...point(.6), w: upright ? 1.2 : 4, h: upright ? 4 : 1.2 };
  }
  Object.assign(room, {
    bounds: { minX: 0, minY: 0, maxX: w, maxY: h }, playerStart: playerStart ?? spawns.south, spawns, portalZones,
    terrain: { legend: { g: "grass", d: "dirt", p: "path", s: "stone" }, rows: tiles.map(r => r.join("")) },
    props: [], enemies: [], waves: [], npcs: [], interactables: [], pickups: [], gates: [], targets: [], obstacles: [],
    triggers: [], exits: [], cues: [], ruts: [], standing: [], conversations: {}, mechanisms: true, rw: true, ...extra
  });
  if (bridge) room.bridge = bridge; else delete room.bridge;
  frameValley(room, portals); // painted treeline, with gaps at the roads
  const wet = y => bridge && y >= bridge.y - 1 && y < bridge.y + bridge.depth + 1;
  const walls = [], active = new Map();
  for (let y = 0; y <= h; y++) {
    const spans = new Set();
    for (let x = 0; y < h && x < w;) {
      if (open[y][x]) { x++; continue; }
      const from = x; while (x < w && !open[y][x]) x++;
      spans.add(from + ":" + x);
    }
    for (const [key, y0] of active) if (!spans.has(key)) {
      const [a, b] = key.split(":").map(Number);
      walls.push({ id: "wood" + walls.length, kind: "forest", x: (a + b) / 2, y: (y0 + y) / 2, w: b - a, h: y - y0 });
      active.delete(key);
    }
    for (const key of spans) if (!active.has(key)) active.set(key, y);
  }
  room.barriers = walls;
  const shut = (x, y) => x >= 0 && x < w && y >= 0 && y < h && !open[y][x];
  const beside = (x, y) => open[y]?.[x - 1] || open[y]?.[x + 1] || open[y - 1]?.[x] || open[y + 1]?.[x];
  for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++)
    if (!wet(y) && shut(x, y) && beside(x, y) && hash(x, y) % 9) room.props.push(prop(low[hash(x, y) % low.length], x + .5, y + .75));
  // Tall trees only where their crowns can't hang over somewhere Jim can walk.
  for (let y = 4; y < h - 1; y += 2) for (let x = 2 + (y % 4) / 2; x < w - 2; x += 3)
    if (!wet(y) && !wet(y - 2) && [0, 1, 2, 3].every(up => [-1, 0, 1].every(d => shut(x + d, y - up))))
      room.props.push(prop(trees[hash(x, y) % trees.length], x + .5, y + .8));
  room.openCells = open;
  return room;
}

// Small authoring helpers shared by every map.
export function tools(room) {
  const art = (id, file, x, y, size, seen = {}) => room.standing.push({ id: "rw/" + id, url: "./assets/" + file, x, y, size, ...seen });
  const look = (id, x, y, prompt, message, { w = 1.4, d = .8, ...seen } = {}) =>
    room.interactables.push({ id, x, y, w, d, prompt, device: { thought: [message] }, ...seen });
  const scene = (id, x, y, prompt, { w = 1.4, d = .8, key = id, ...seen } = {}) =>
    room.interactables.push({ id, rw: key, dialogue: key, x, y, w, d, prompt, ...seen });
  const person = (id, name, character, x, y, facing = "south", more = {}) =>
    room.npcs.push({ id, name, character, x, y, facing, dialogue: id, rw: id, ...more });
  const props = (...list) => { for (const [id, x, y, skin] of list) room.props.push(prop(id, x, y, skin)); };
  // Old crates across a path. One rolled cask clears the lot.
  function barricade(flag, x, ys, message) {
    for (const [i, y] of ys.entries()) {
      const id = flag + "_" + i;
      room.gates.push({ id, x, y, w: 1, h: 1, openWhen: flag, art: "crate" });
      room.casks.cracks.push({ gate: id, flag, message });
    }
  }
  const casks = (id, homes, tones, more = {}) => room.casks.zones.push({ id: room.id.replace("dry_", "") + "_" + id, homes, tones, ...more });
  room.casks ??= { zones: [], plates: [], channels: [], lips: [], posts: [], cracks: [], stones: [], links: [] };
  return { art, look, scene, person, props, barricade, casks };
}
