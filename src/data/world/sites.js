// A site compiles to ordinary Company rooms. Edges are named by compass
// direction so spawns, collision gaps and return journeys agree.
import { frameValley } from "../valleyEdges.js";

export function site(id, width, height, musicPlaylist, openings, entry, dungeon = null) {
  const stone = dungeon?.style === "cellar";
  const room = {
    id, musicPlaylist, dungeon, bounds: { minX: 0, minY: 0, maxX: width, maxY: height },
    terrain: { legend: { g: "grass", s: "stone", p: "path", d: "dirt" },
      rows: Array(height).fill((stone ? "s" : "g").repeat(width)) },
    portalZones: {}, spawns: {}, props: [], pickups: [], interactables: [], conversations: {},
    enemies: [], waves: [], gates: [], triggers: [], npcs: [], obstacles: [], targets: [], exits: []
  };
  for (const [side, mid] of Object.entries(openings)) {
    const vertical = side === "east" || side === "west";
    const edge = vertical ? width : height;
    const at = n => side === "east" || side === "south" ? edge - n : n;
    const point = n => vertical ? { x: at(n), y: mid } : { x: mid, y: at(n) };
    room.spawns[side] = point(3);
    room.portalZones[side] = { ...point(0.6), w: vertical ? 1.2 : 4, h: vertical ? 4 : 1.2 };
  }
  room.playerStart = room.spawns[entry];
  frameValley(room, openings);
  if (stone) {
    for (const { side, start, end } of room.edges) {
      for (let n = start + 0.5; n < end; n++) {
        const x = side === "west" ? 1 : side === "east" ? width - 1 : n;
        const y = side === "north" ? 1.5 : side === "south" ? height : n + 0.5;
        room.props.push({ id: "wall-stone-a", x, y });
      }
    }
    delete room.edges;
  }
  return room;
}

export function link(room, direction, other, entry, flag, message, hoist = null) {
  const zone = room.portalZones[direction], spawn = other.spawns[entry];
  if (!zone || !spawn) throw new Error("Missing threshold on " + room.id + " to " + other.id);
  room.exits.push({ ...zone, id: direction, to: { room: other.id, ...spawn, ...(hoist && { hoist }) },
    when: flag ? { [flag]: true } : undefined, lockedMessage: message });
}

// Keep the physical gate just inside the walk-in zone. A blocked exit
// also guards against loading a slot behind a closed gate.
export function gate(room, side, flag) {
  const { x, y, w, h } = room.portalZones[side];
  const anchor = room.spawns[side];
  room.gates.push({ id: side, openWhen: flag,
    x: w > h ? x : anchor.x + Math.sign(x - anchor.x),
    y: h > w ? y : anchor.y + Math.sign(y - anchor.y),
    w: w > h ? w : .5, h: h > w ? h : .5 });
}

export function join(a, side, b, back, flag, message) {
  link(a, side, b, back, flag, message);
  link(b, back, a, side);
}

// Dialogue effects commit on the last page. Companions and the player use
// the same collision gates. Flags are durable even with a full backpack.
export function inspect(room, p, id, name, prompt, variants) {
  room.props.push(p);
  room.interactables.push({ id, dialogue: id, name, prompt, x: p.x, y: p.y, w: 1.5, d: 0.75 });
  room.conversations ??= {};
  room.conversations[id] = { variants };
}

export function battle(room, flag, first, ...waves) {
  room.enemies = first;
  room.waves = waves.map((enemies, i) => ({ id: flag + "_" + i, enemies }));
  room.clearFlag = flag;
  room.triggers.push({ id: flag, whenCleared: true, set: { [flag]: true } });
}
