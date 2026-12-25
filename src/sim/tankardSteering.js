// Staggered release of a diagonal often leaves one
// adjacent axis sampled for a few ticks. Keep the directional intent long
// enough to fence off that roll-off from a deliberate new steering command.
const SETTLE_TICKS = 5; // ~83 ms at the fixed 60 Hz step
const direction = ({moveX,moveY}) => ({x:Math.sign(moveX||0),y:Math.sign(moveY||0)});
const same = (a,b) => a && b && a.x===b.x && a.y===b.y;
const neutral = a => !a.x&&!a.y;
const diagonal = a => a.x&&a.y;
const adjacent = (from,to) => diagonal(from) && !neutral(to) && !diagonal(to) &&
  (to.x === from.x || to.y === from.y);

export function sampleTankardSteering(player,intent,tick) {
  const next=direction(intent);
  const m=player.tankardSteering ??= {last:{x:0,y:0},trail:null,recovery:null};
  if (adjacent(m.last,next)) {
    m.trail={from:m.last,to:next,until:tick+SETTLE_TICKS};
  } else if (!neutral(next) && (!same(next,m.trail?.to) || neutral(m.last))) {
    // A new direction after neutral is intentional, even if it is an axis
    // adjacent to the previous diagonal.
    m.trail=null;
  }
  m.last=next;
}

export function meleeFacingHint(player,pressed,tick) {
  const trail=player.tankardSteering?.trail;
  if (!trail || tick>=trail.until) return null;
  return neutral(pressed) || same(pressed,trail.to) ? trail.from : null;
}

export function noteMeleeRecovery(player,attack,tick) {
  const m=player.tankardSteering;
  if (m && diagonal(attack.facing)) m.recovery={
    from:{x:Math.sign(attack.facing.x),y:Math.sign(attack.facing.y)},
    until:tick+SETTLE_TICKS+1
  };
}

export function retainRecoveryFacing(player,tick) {
  const m=player.tankardSteering;
  if (!m?.recovery || tick>=m.recovery.until) return false;
  const {from}=m.recovery;
  return same(m.trail?.from,from) && same(m.trail?.to,m.last) && adjacent(from,m.last);
}
