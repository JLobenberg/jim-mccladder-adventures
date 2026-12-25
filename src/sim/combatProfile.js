// Applied on every room entry, including restores. Keep the authored
// encounters immutable and the combat tuning out of save files.
export const BATTLE = Object.freeze({
  eightWayTankard:true, decanterAim:true, decanterRangeScale:1.2,
  foamSplashRadiusScale:1.2, brewhandReceiverPad:.125
});

const SMASH = Object.freeze({
  ...BATTLE, foamSplashRadiusScale:1.30,
  damageScale:Object.freeze({spill:.85,splash:.60})
});

const LAST_ROUND_TRIAL = Object.freeze({
  ...BATTLE, foamSplashRadiusScale:1.35,
  damageScale:Object.freeze({spill:.90,splash:.80})
});

export function roomForCombatProfile(room) {
  const smash = room.dungeon?.id === "smash";
  const {brewhandReceiverPad,...mechanics}=room.test5 ? LAST_ROUND_TRIAL : smash ? SMASH : BATTLE;
  const enemy = e => e.kind === "brewhand" && !e.practiceTarget
    ? {...e,duel:true,...((room.test5 || smash) && e.boss==="foreman"?{committed:true}:{}),tankardReceiverPad:brewhandReceiverPad}
    : {...e,...(room.test5 && e.boss==="warden"?{heavyStrike:true}:{})};
  return {
    ...room,
    ...mechanics,
    enemies:(room.enemies || []).map(enemy),
    ...(room.waves && {waves:room.waves.map(w=>({...w,enemies:w.enemies.map(enemy)}))}),
    ...(room.ordinary && {ordinary:{...room.ordinary,members:room.ordinary.members.map(enemy)}})
  };
}
