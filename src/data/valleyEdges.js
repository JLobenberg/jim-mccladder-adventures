// The same spans drive the collision walls and the painted forest edge.
// Only actual roads get a break in the trees, including locked roads.
export function frameValley(room, portals) {
  const { maxX: w, maxY: h } = room.bounds;
  const edges = [];
  const barriers = [];
  for (const side of ["north", "south", "west", "east"]) {
    const horizontal = side === "north" || side === "south";
    const length = horizontal ? w : h;
    const z = portals[side] && room.portalZones[side];
    const mid = z && (horizontal ? z.x : z.y);
    const half = z && (horizontal ? z.w : z.h) / 2;
    for (const [start, end] of z ? [[0, mid-half], [mid+half, length]] : [[0, length]]) {
      edges.push({ side, start, end });
      const center = (start + end) / 2;
      barriers.push({ id: side + start, kind: "forest",
        x: horizontal ? center : side === "west" ? 0 : w,
        y: horizontal ? side === "north" ? 0 : h : center,
        w: horizontal ? end-start : 3, h: horizontal ? 3 : end-start });
    }
  }
  if (room.bridge) {
    const { x, y, width, depth } = room.bridge;
    const bank = (start, end) => ({ id: "stream" + start, kind: "stream", x: (start+end)/2,
      y: y+depth/2, w: end-start, h: depth });
    barriers.push(bank(0, x-width/2), bank(x+width/2, w));
  }
  room.edges = edges;
  room.barriers = barriers;
}
