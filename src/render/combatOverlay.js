// Read-only Development overlay. Shapes come from the same snapshot and
// radii as collision, not from the bounds of the drawn sprites.
export const OVERLAY_COLORS = { receiver:0x78e8ff, flank:0xff8cdb, swing:0xffdb74, projectile:0x8aff9f };

export function outline(x,y,r,pad=0,axis={x:1,y:0}) {
  const pts = [];
  for (let half=0;half<2;half++) for (let i=0;i<=24;i++) {
    const a = (half+i/24)*Math.PI;
    const along = r*Math.cos(a), across = r*Math.sin(a)+(half ? -pad : pad);
    pts.push([x+axis.x*along-axis.y*across, y+axis.y*along+axis.x*across]);
  }
  pts.push(pts[0]);
  return pts;
}
export function combatOutlines({player,enemies,projectiles}) {
  const list=[];
  const a=player.attack;
  for (const enemy of enemies) if (enemy.hp>0) {
    list.push({ kind:"receiver", points:outline(enemy.x,enemy.y,enemy.radius) });
    const wooden = a ? a.woodenReceiver : player.loadout.mug === "wooden_tankard";
    if (wooden && enemy.tankardReceiverPad) list.push({ kind:"flank",
      points:outline(enemy.x,enemy.y,enemy.radius,enemy.tankardReceiverPad,a?.facing || player.facing) });
  }
  if ((a?.kind === "tankard" || a?.kind === "splash") && a.hitbox) {
    const {x,y,r}=a.hitbox;
    list.push({kind:"swing",points:outline(x,y,r)});
  }
  for (const q of projectiles) {
    list.push({kind:"projectile",points:outline(q.x,q.y,q.radius)});
    // This line is part of the path the projectile actually traveled,
    // not a prediction through an enemy or obstruction.
    const trail=Math.min(q.travelled,1.4);
    list.push({kind:"projectile",points:[[q.x-q.dx*trail,q.y-q.dy*trail],[q.x,q.y]]});
  }
  return list;
}
