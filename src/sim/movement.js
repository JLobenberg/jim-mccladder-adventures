// Turns an input intent into a velocity and a facing direction.
// intent = { moveX: -1|0|1, moveY: -1|0|1 }

export function applyIntent(player, intent) {
  // Clamp to -1/0/1 so a bad caller can't cheat speed.
  const ix = Math.sign(intent.moveX || 0);
  const iy = Math.sign(intent.moveY || 0);
  const len = Math.hypot(ix, iy); // 1 for cardinal, sqrt(2) for diagonal

  if (len === 0) {
    player.vx = 0;
    player.vy = 0;
    return; // facing is deliberately left unchanged
  }

  // Normalising here is what keeps diagonal speed equal to cardinal speed.
  const dx = ix / len;
  const dy = iy / len;
  player.vx = dx * player.speed;
  player.vy = dy * player.speed;
  player.aim = cardinal(ix, iy, player.aim || player.facing);
  player.facing.x = dx;
  player.facing.y = dy;
}

// On a diagonal, keep the axis Jim was already showing in the walk art.
export function cardinal(x, y, previous) {
  const horizontal = Math.abs(x) > Math.abs(y) || (Math.abs(x) === Math.abs(y) && previous?.x);
  return horizontal ? { x: Math.sign(x), y: 0 } : { x: 0, y: Math.sign(y) };
}

// Choose one of the walking headings, including intentional diagonal swings.
// Use exact cardinals rather than tiny sine residuals at cardinal angles.
const D = Math.SQRT1_2;
const OCTANTS = [[1,0],[D,D],[0,1],[-D,D],[-1,0],[-D,-D],[0,-1],[D,-D]];
export function octant(x,y) {
  if (!x && !y) return {x:0,y:1};
  const [dx,dy] = OCTANTS[(Math.round(Math.atan2(y,x)/(Math.PI/4))+8)%8];
  return {x:dx,y:dy};
}
