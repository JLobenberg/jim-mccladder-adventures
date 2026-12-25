// Draw order. Everything standing in the world is painted back-to-front by the
// y of its feet (the south edge of its footprint); larger y = nearer the camera.
// No depth buffer is involved, so sprites sort exactly like the spec says.
export const LAYER = {
  GROUND: 0,
  SHADOW: 500,        // all contact shadows: above the ground, below every entity
  ENTITY_BASE: 1000,
  OVERHEAD: 100000,   // arch tops, eaves: always above characters
  DEBUG: 200000
};

// `isCharacter` breaks exact ties: characters draw after props at the same y.
export function sortOrder(feetY, isCharacter = false) {
  return LAYER.ENTITY_BASE + feetY * 100 + (isCharacter ? 1 : 0);
}
