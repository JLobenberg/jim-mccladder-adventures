// Music zones: rectangles in a room that switch the background track.
// Pure logic (no DOM, no audio). Zones use the same min/max style as room.bounds.
//
// Hysteresis: a zone is entered only when the player is `margin` units INSIDE its edge,
// and left only when `margin` units OUTSIDE it. Standing on a boundary therefore can't
// flip the music back and forth. Extend a zone past the room edge (e.g. minY: -5) so the
// margin never applies at the map border.
// If zones overlap, the first one listed wins.
export function createZoneTracker({ defaultTrack = null, zones = [], margin = 1 } = {}) {
  const inside = zones.map(() => false);
  return {
    // Returns the track id that should be playing for the player at (x, y).
    update(x, y) {
      zones.forEach((z, i) => {
        if (inside[i]) {
          if (x < z.minX - margin || x > z.maxX + margin || y < z.minY - margin || y > z.maxY + margin) inside[i] = false;
        } else if (x >= z.minX + margin && x <= z.maxX - margin && y >= z.minY + margin && y <= z.maxY - margin) {
          inside[i] = true;
        }
      });
      const active = inside.indexOf(true);
      return active >= 0 ? zones[active].track : defaultTrack;
    }
  };
}
