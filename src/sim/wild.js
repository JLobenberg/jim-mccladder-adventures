import {jitter} from "./fx.js";

// Only the authored lamps participate. Restoring a completed circuit always
// wins over a stale partial lamp snapshot from the first prototype.
function lamps(plan,lit=false) {
  return Object.fromEntries(plan.torches.map(([name,,,,initial])=>["wl_fire_"+name,lit || initial]));
}

export function initWild(state,story) {
  const {plan}=state.room;
  if(plan.wicks && !story.get("wl_wicks"))
    story.apply({wl_wicks:true,...Object.assign({},...plan.wicks.map(w=>w.initial))});
  if(plan.torches && !story.get("wl_circuit"))
    story.apply({wl_circuit:true,...lamps(plan,story.get("wl_lit") || story.get("wl_flame"))});
  if(!story.get("wl_revision")) {
    // The old three-bell puzzle is incompatible with the four-symbol puzzle.
    // Keep completed vaults, any collected seals and the old Guardian unlock.
    story.apply({wl_revision:2,wl_song_step:story.get("wl_song")?4:0});
  }
}

export function changeFlame(plan,story,action) {
  if(story.get("wl_lit")) return "The sanctuary is open.";
  if(action.control==="resetFire") {
    story.apply(lamps(plan));
    return "The original flames return.";
  }
  const {flag,next}=action;
  story.apply({[flag]:!story.get(flag),[next]:!story.get(next),wl_tried_fire:true});
  if(story.matches(lamps(plan,true))) {
    story.apply({wl_lit:true});
    return "All four flames burn. The sanctuary opens.";
  }
  return [flag,next].map(key=>key.slice(8)+" "+(story.get(key)?"lit":"dark")).join(" · ");
}

export function barrelPrize(roll) {
  return roll<55?null:roll<80?"coin":roll<86?"hops":roll<92?"water":roll<98?"pub_pretzel":"iron_band";
}

// A numbered roll survives a full pack, retreat, reload and retry. Only
// the first write credits coins. Physical drops use the normal got_ receipt.
export function barrelDrop(state,story,t) {
  const key="roll_"+t.id;
  let roll=story.get(key);
  if(roll===false) {
    roll=Math.floor(50*(1+jitter(state.tick+Math.round(t.x*13),Math.round(t.y*37))));
    const coin=barrelPrize(roll)==="coin";
    story.apply({[key]:roll,...(coin && {schnitzel_coin:{add:2}})});
    if(coin) state.events.push({type:"mechanism",message:"+2 Schnitzelcoins",sound:"coin"});
  }
  const prize=barrelPrize(roll);
  return prize==="coin"?null:prize;
}

// A flame travels exactly one edge. Touching the same lamp twice undoes
// a move, and a completed circuit is latched even across defeat and reload.
export function changeWicks(group,story,action) {
  if(story.get(group.done))return "All lit. The way is open.";
  if(action.reset) {
    story.apply(group.initial);
    return "Lamps restored to their starting pattern.";
  }
  const changes=Object.fromEntries(action.flip.map(id=>[id,!story.get(id)]));
  const flags=Object.keys(group.initial);
  const lit=flags.filter(id=>changes[id] ?? story.get(id)).length;
  const solved=lit===flags.length;
  story.apply({...changes,...(!group.local && {wl_tried_fire:true}),[group.done]:solved});
  return solved ? group.message : lit+" / "+flags.length+" lit · Touch again to undo.";
}
