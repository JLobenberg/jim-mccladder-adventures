// Circle-vs-AABB collision, resolved by pushing the circle out of overlaps.
// Pushing out along the contact normal leaves the tangential motion intact,
// which is what produces smooth sliding along walls.
// Box format: center (x, y) and size (w, h).

function clamp(v, lo, hi) {
  return v < lo ? lo : v > hi ? hi : v;
}

// Moves `c` ({x, y}) out of `box` if the circle of radius `r` overlaps it.
// Returns true if a correction was made.
export function resolveCircleAabb(c, r, box) {
  const hx = box.w / 2;
  const hy = box.h / 2;
  const dx = c.x - box.x;
  const dy = c.y - box.y;
  // Closest point on the box to the circle centre, as an offset from the box centre.
  const qx = clamp(dx, -hx, hx);
  const qy = clamp(dy, -hy, hy);
  const nx = dx - qx;
  const ny = dy - qy;
  const d2 = nx * nx + ny * ny;

  if (d2 >= r * r) return false; // no overlap

  if (d2 > 1e-12) {
    // Centre is outside the box: push along the contact normal.
    const d = Math.sqrt(d2);
    const push = r - d;
    c.x += (nx / d) * push;
    c.y += (ny / d) * push;
  } else {
    // Centre is inside the box: exit through the nearest face.
    const px = hx - Math.abs(dx);
    const py = hy - Math.abs(dy);
    if (px < py) c.x = box.x + (dx < 0 ? -1 : 1) * (hx + r);
    else c.y = box.y + (dy < 0 ? -1 : 1) * (hy + r);
  }
  return true;
}

// Resolves the player against every collider and the room bounds.
// A few passes handle corners where two obstacles push in different directions.
export function resolveWorld(player, bounds, obstacles, passes = 4) {
  const r = player.radius;
  for (let i = 0; i < passes; i++) {
    let moved = false;
    for (const box of obstacles) {
      if (resolveCircleAabb(player, r, box)) moved = true;
    }
    if (!moved) break;
  }
  // Bounds last, so the player can never leave the room.
  player.x = clamp(player.x, bounds.minX + r, bounds.maxX - r);
  player.y = clamp(player.y, bounds.minY + r, bounds.maxY - r);
}

// Intersect a finite ray with an expanded box. Direction must be a unit vector.
export function rayHitsBox(x, y, dx, dy, wall, radius, muzzle, distance) {
  let near = muzzle, far = distance;
  for (const [p, d, center, width] of [[x,dx,wall.x,wall.w],[y,dy,wall.y,wall.h]]) {
    const half = width/2 + radius;
    if (Math.abs(d) < 1e-8) {
      if (p < center-half || p > center+half) return false;
      continue;
    }
    const a = (center-half-p)/d, b = (center+half-p)/d;
    near = Math.max(near, Math.min(a,b));
    far = Math.min(far, Math.max(a,b));
    if (near > far) return false;
  }
  return near <= far;
}
