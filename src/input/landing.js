// A stick can stay held across a frame navigation. Only suppress the
// direction into a nearby return exit, never movement further into a room.
export function returnDirection(room, player, from) {
  const back = room.exits?.find(z => z.to?.room === from &&
    Math.hypot(z.x-player.x,z.y-player.y) <= 5);
  if (!back) return null;
  const dx = back.x-player.x, dy = back.y-player.y;
  return Math.abs(dx) > Math.abs(dy)
    ? {axis:"moveX", sign:Math.sign(dx)}
    : {axis:"moveY", sign:Math.sign(dy)};
}

export function suppressReturn(pad, direction) {
  if (!direction || pad.intent[direction.axis] * direction.sign <= 0) return null;
  pad.intent.moveX = pad.intent.moveY = 0;
  pad.presses = pad.presses.filter(key => !["up","down","left","right"].includes(key));
  return direction;
}
