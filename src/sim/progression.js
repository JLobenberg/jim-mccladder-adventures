import { PLAYER_MAX_HP } from "./damage.js";

// Receipts are ordinary per-slot flags. Only authored sources count.
// Derive both stats from the curve on load, never stack saved bonuses.
// Optional per-curve extras (Malt Trials uses none): `baseHearts`, and per row
// `unlock` (ability ids, cumulative) and `perk` ({id, ...changed ability numbers}).
export function rank({levels,rewards,baseHearts=PLAYER_MAX_HP}, read) {
  let xp=0;
  for (const [id,value] of Object.entries(rewards))
    if (read("xp_"+id)===true) xp+=value;
  const i=levels.findLastIndex(row=>row.xp<=xp);
  const {hearts,attack}=levels[i];
  const out={xp,level:i+1,next:levels[i+1]?.xp,maxHp:baseHearts+hearts,attack};
  const reached=levels.slice(0,i+1);
  if(levels.some(row=>row.unlock)) out.unlocked=reached.flatMap(row=>row.unlock??[]);
  if(levels.some(row=>row.perk)) out.perks=Object.fromEntries(reached.filter(row=>row.perk).map(row=>[row.perk.id,row.perk]));
  return out;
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
  const bonus=[gain && "+"+gain+" heart", next.attack>current.attack && "+"+(next.attack-current.attack)+" tankard damage"].filter(Boolean);
  state.events.push({type:"earned",xp:next.xp-current.xp,level:next.level,
    promotion:next.level>current.level && ["Level "+next.level,...bonus].join(" · ")});
}
