import { artFrame } from "./underworksArt.js";

// Only these floors pair fixed steam sources with the 24px pressure outlet.
// Foreman lunges and other ground attacks have no physical nozzle.
export function pipeSources(room) {
  return ["guild_flatus","smash","smash_rail","uw_1","uw_2","uw_3","bell_hall","bell_works","bk_abbey"].includes(room.id)
    ? room.emitters.filter(e=>e.kind==="steam") : [];
}

export function outletOpen(source,snap) {
  if (snap.mechanisms[source.off] || (source.remote && snap.mechanisms[source.remote])) return false;
  if (!source.guardian) return true;
  const boss=snap.enemies.find(e=>e.id===source.guardian);
  return !!boss && boss.hp>0 && (!source.half || boss.hp<=boss.maxHp/2);
}

const cycle={frames:4,timingMs:110,loop:true};
export function pipePose(h,source,snap) {
  if (!h || !source || !outletOpen(source,snap)) return null;
  const elapsed=h.age-h.delay-1;
  if (elapsed < -12 || elapsed >= source.life-1) return null;
  // The fixed contact is 12px below centre, the rim 10px above the floor.
  return {warning:elapsed<0, frame:elapsed<0?0:artFrame(cycle,elapsed),height:22};
}
