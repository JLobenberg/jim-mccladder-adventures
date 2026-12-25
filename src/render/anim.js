// Pure sprite-animation helpers (no Three.js, no DOM) so they can be unit-tested.
// Sheet layout is defined in assets/sprites/manifest.json / docs/SPRITE_SPEC.md:
//   columns: idle, walk1..walk4    rows: south, north, west, east

export const COLS = 5;
export const ROWS = 4;
export const ROW = { south: 0, north: 1, west: 2, east: 3 };
export const WALK_FPS = 8;

// Facing is an 8-way unit vector but the art has 4 directions.
// Dominant axis wins; on an exact diagonal keep the previous row so the sprite
// doesn't flicker between two directions.
export function facingToRow(facing, prevRow = ROW.south) {
  const ax = Math.abs(facing.x);
  const ay = Math.abs(facing.y);
  const EPS = 1e-6;
  if (ax > ay + EPS) return facing.x < 0 ? ROW.west : ROW.east;
  if (ay > ax + EPS) return facing.y < 0 ? ROW.north : ROW.south;
  // Exact diagonal: keep the previous row if it is one of the two valid choices.
  const horiz = facing.x < 0 ? ROW.west : ROW.east;
  const vert = facing.y < 0 ? ROW.north : ROW.south;
  return prevRow === horiz || prevRow === vert ? prevRow : horiz;
}

// Optional Jim sheet adds SE, SW, NE and NW after the four canonical rows.
// Null keeps cardinal poses on the untouched original sheet.
export function jackDiagonalRow({x,y}) {
  const small = Math.min(Math.abs(x),Math.abs(y));
  const large = Math.max(Math.abs(x),Math.abs(y));
  if (!small || small < large * (Math.SQRT2 - 1)) return null;
  return 4 + Number(x < 0) + (y < 0 ? 2 : 0);
}

// Column to show: 0 = idle, 1..4 = walk cycle. `walkTime` is seconds spent walking.
export function frameColumn(moving, walkTime) {
  if (!moving) return 0;
  return 1 + (Math.floor(walkTime * WALK_FPS) % 4);
}

// Turn assets/sprites/manifest.json into { sheet, characters } for the renderer.
// Throws if the manifest's grid disagrees with the layout the renderer assumes.
export function indexCharacters(manifest, baseUrl = "./assets/sprites") {
  const cols = manifest.columns ? manifest.columns.length : 0;
  const rows = manifest.rows ? manifest.rows.length : 0;
  if (cols !== COLS || rows !== ROWS) {
    throw new Error(`sprites manifest grid is ${cols}x${rows}, renderer expects ${COLS}x${ROWS}`);
  }
  const characters = {};
  for (const c of manifest.characters || []) characters[c.id] = `${baseUrl}/${c.file}`;
  return { sheet: { frameW: manifest.frameWidth, frameH: manifest.frameHeight }, characters };
}

// Walk by distance, so slowing to guard slows the feet and a stopped clock freezes
// them. One frame per half tile for Jim. Smaller steps suit the slower enemies.
export function createStride(stepLength) {
  let lastX, lastY, distance = 0;
  return (x, y, walking) => {
    const delta = lastX === undefined ? 0 : Math.hypot(x - lastX, y - lastY);
    lastX = x; lastY = y;
    distance = walking ? (distance + delta) % (4 * stepLength) : 0;
    return frameColumn(walking, distance / (stepLength * WALK_FPS));
  };
}

const ease = t => t * t * (3 - 2 * t);
const mix = (a, b, u) => a + (b - a) * u;

// Grip offsets from Jim's feet, in world units. Phase changes come from the
// simulation. The weapon meets its target immediately on the first damage tick.
export function gripPose(p, stride, row = facingToRow(p.facing)) {
  const diagonal = row >= 4 && row <= 7;
  const side = p.attack?.kind === "tankard"
    ? (diagonal ? Math.sign(p.attack.facing.x) : row === ROW.west ? -1 : 1)
    : (p.facing.x < -0.5 ? -1 : 1);
  const rest = { x: side * 0.42, y: 0.12, height: 0.62, angle: 0, side };
  // Raise the grip for the weight hanging below the hand, especially
  // the Decanter's bowl. Keep the wrist below the face.
  const bottle = p.loadout?.mug === "hopglass_decanter";
  if (bottle) {
    rest.height += 0.34;
    rest.x += side * 0.2;
  } else if (p.loadout) rest.height += 0.16;
  const a = p.attack;
  if (!a) {
    if (p.dodge) {
      const lean = Math.sin(Math.PI * p.dodge.t);
      rest.height -= 0.14 * lean;
      rest.angle = side * 0.6 * lean;
    } else if (p.guard.up || p.guard.raising) {
      rest.height += 0.4 * p.guard.lift;
      rest.x += p.facing.x * 0.14 * p.guard.lift;
    } else if (stride) {
      rest.height += stride % 2 ? 0.06 : 0;
      rest.angle = side * (stride === 1 ? 0.12 : stride === 3 ? -0.12 : 0);
    }
    return rest;
  }
  const f = a.facing;
  const pose = (forward, across, height, angle) => ({
    x: f.x * forward - f.y * across, y: f.y * forward + f.x * across, height, angle: angle * side
  });
  const u = ease(a.progress);
  let target;
  if (a.kind === "tankard") {
    // The old backward pull crossed the face. Cock the wrist outside
    // the cheek, then sweep from the shoulder on the displayed sprite row.
    const sweep = a.phase === "active" ? u : 1;
    if (diagonal) {
      target = a.phase === "windup" ? pose(-.08,-side*.58,.8,.6)
        : pose(a.reach*.78,mix(-side*.24,side*.13,sweep),f.y>0 ? .88 : .69,-.74);
    } else if (a.phase === "windup") {
      target = { x: side * 0.72, y: 0, height: 0.8, angle: side * 0.6 };
    } else if (row === ROW.south) {
      target = { x: mix(0.37, 0.08, sweep), y: a.reach * 0.75, height: 1, angle: -1.1 };
    } else if (row === ROW.north) {
      target = { x: mix(0.48, 0.12, sweep), y: -a.reach * 0.72, height: 0.62, angle: 0.65 };
    } else {
      target = { x: side * a.reach * 0.82, y: mix(0.02, 0.26, sweep), height: 0.7, angle: -side * 0.52 };
    }
    // Swing the bottle base outward. Mugs already project past the fist.
    if (bottle && a.phase !== "windup") target.angle = side * 1.18;
  } else if (a.kind === "spill") {
    target = a.phase === "windup" ? pose(-0.1, 0, 1.08, 0.7) : pose(0.6, 0, 0.67, -1.12);
  } else {
    target = a.phase === "windup" ? pose(0.1, 0, 1.38, 0.36) : pose(0.32, 0, 0.28, -0.6);
  }
  const weight = a.phase === "active" ? 1 : a.phase === "windup" ? 0.2 + 0.8 * u : 1 - u;
  for (const key of ["x", "y", "height", "angle"]) rest[key] = mix(rest[key], target[key], weight);
  return rest;
}

// Use the displayed row, including diagonal ties and dialogue overrides.
// Facing away, keep the entire grip between same-foot props and Jim's silhouette.
export function gripLayers(order, row) {
  return row === ROW.north || row === 6 || row === 7
    ? { outline: order - 0.8, arm: order - 0.6, mug: order - 0.4, fist: order - 0.2 }
    : { outline: order + 1, arm: order + 2, mug: order + 3, fist: order + 4 };
}

// Dungeon Smash staff sheet. The first five columns match the walking sheet.
// The swing follows the attack's locked octant, even while Poot is still active.
export function staffFrame(attack, stride, row) {
  if (!attack || attack.kind === "splash") return { col: stride, row };
  const { facing, phase, progress } = attack;
  const direction = jackDiagonalRow(facing) ?? facingToRow(facing);
  // Cast 13–15 charges, 16 launches on the projectile tick, 17–19 recoils.
  const cast = attack.kind === "spill";
  const [start, count] = phase === "windup" ? (cast ? [13,3] : [5,2])
    : phase === "active" ? (cast ? [16,1] : [7,3])
    : (cast ? [17,3] : [10,3]);
  return { col: start + Math.min(count - 1, Math.floor(progress * count)), row: direction };
}
