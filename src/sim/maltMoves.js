export const moves={
  bash:   {windup:36, active:6, recovery:60, reach:1, radius:.8},
  charge: {windup:57, active:40,recovery:102, speed:10.5},
  boil:   {windup:51, active:8, recovery:45, radius:1.25},
  brew:   {windup:84, active:1, recovery:48}
};
export function recover(e,move){
  e.mode="attack";
  e.move=move;
  e.t=moves[move].windup+moves[move].active;
  e.open=true;
}
export function commit(e,move,mark){
  Object.assign(e,{mode:"attack",move,t:0,mark,hitPlayer:false,open:false});
}

// Melee, foam and projectiles share the same directional test. A shot's
// source is its incoming bearing, independent of Jim's later movement.
export function trialArmor(e,x,y,foam=false) {
  if(e.open) return e.trialRole==="golem" ? 1.5 : 1;
  if(e.trialRole==="golem") return .65;
  if(e.trialRole!=="shield") return 1;
  const dx=x-e.x, dy=y-e.y;
  if(foam) {
    recover(e,"bash");
    e.push={x:dx/(Math.hypot(dx,dy)||1),y:dy/(Math.hypot(dx,dy)||1),left:9};
    return 1;
  }
  return dx*e.facing.x+dy*e.facing.y>=.5*Math.hypot(dx,dy) ? .2 : 1;
}

export function interruptTrial(e){
  if(e.move==="brew" && e.t<=moves.brew.windup){
    e.mark=null;
    recover(e,"brew");
  }
}
