import { PLAYER_MAX_HP } from "./damage.js";

// Receipts are ordinary per-slot flags. Only authored sources count.
// Derive both stats from the curve on load, never stack saved bonuses.
export function rank({levels,rewards}, read) {
  let xp=0;
  for (const [id,value] of Object.entries(rewards))
    if (read("xp_"+id)===true) xp+=value;
  const i=levels.findLastIndex(row=>row.xp<=xp);
  const {hearts,attack}=levels[i];
  return {xp,level:i+1,next:levels[i+1]?.xp,maxHp:PLAYER_MAX_HP+hearts,attack};
}

export function installProgression(state,story) {
  const current=rank(state.room.progression,story.get);
  state.progression={story,current};
  state.player.maxHp=current.maxHp;
  state.player.hp=Math.min(current.maxHp,state.player.hp);
}

export function awardXP(state,id) {
  const {story,current}=state.progression;
  const curve=state.room.progression;
  if(!Object.hasOwn(curve.rewards,id) || story.get("xp_"+id)===true) return;
  story.apply({["xp_"+id]:true});
  const next=state.progression.current=rank(curve,story.get);
  const gain=next.maxHp-current.maxHp;
  state.player.maxHp=next.maxHp;
  state.player.hp+=gain;
  state.events.push({type:"earned",xp:next.xp-current.xp,
    promotion:next.level>current.level && ("Level "+next.level+" · "+
      (gain ? "+"+gain+" heart" : "+"+(next.attack-current.attack)+" tankard damage"))});
}
