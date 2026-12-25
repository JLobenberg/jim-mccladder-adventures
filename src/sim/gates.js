// Gates: solid barriers that story events can open (the north road barricade). A gate is a
// box { id, x, y, w, h } (centre + size) with an `open` flag; while closed it collides like a wall.
// Story code calls setGateOpen(); the tick itself only reads the result through activeColliders().

export function buildGates(room) {
  return (room.gates || []).map((g) => ({ ...g, open: false }));
}

export function setGateOpen(state, id, open) {
  const g = state.gates.find((x) => x.id === id);
  if (!g) throw new Error(`unknown gate "${id}"`);
  g.open = !!open;
}

// Static colliders plus every gate that is still closed.
export function activeColliders(state) {
  if (!state.gates.length || state.gates.every((g) => g.open)) return state.colliders;
  return [...state.colliders, ...state.gates.filter((g) => !g.open).map((g) => ({ id: `gate:${g.id}`, kind: "gate", x: g.x, y: g.y, w: g.w, h: g.h }))];
}
