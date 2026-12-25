import { insideRect } from "../sim/freight.js";

export {playerName, tutorialPreference} from "./smashProfiles.js";

export const lessonKey=(id,fighter)=>id==="special"?id+"-"+fighter.id:id;

export const tipFlag=id=>"smash_tip_"+id;

const opening = [
  {title:"Combat basics", item:"oak_stave", ids:["move","attack","defense"]},
  {title:"Brew kit & weapons", item:"hops", ids:["modes","pack","craft","special"]}
];

export function landingGuide(story,profile,fighter){
  return opening.map(page=>({...page, ids:page.ids.filter(id=>
    !story.get(tipFlag(id)) && !profile.has(lessonKey(id,fighter))
  )})).filter(page=>page.ids.length);
}

// Re-evaluate after combat or a menu rather than queuing stale hints.
export function nextSmashTip(state,story,profile){
  const p=state.player, room=state.room;
  if(p.defeated || p.attack || p.dodge || state.projectiles.length ||
    state.hazards.some(h=>Math.hypot(p.x-h.x,p.y-h.y)<6) ||
    state.enemies.some(e=>e.hp>0 && !e.disabled &&
      (e.mode==="attack" || Math.hypot(p.x-e.x,p.y-e.y)<(e.mode==="chase"?10:6))))return;
  const needs=id=>!story.get(tipFlag(id)) && !profile?.has(id);
  if(needs("retry") && story.get("smash_deaths"))return "retry";
  if(needs("heal") && p.hp<p.maxHp)return "heal";
  const here=room.plan.chambers.find(c=>insideRect(p,c.rect))?.label;
  if(needs("gates") && ["Boiler","Hook","Wheel","Twin Gate","Tramway","Bog","Railyard"].includes(here))return "gates";
  if(needs("puzzles") && (story.get("smash_crack") || story.get("tab") || ["Reserve","Fairy Ring","Siding"].includes(here)))return "puzzles";
  if(needs("upgrade") && room.id!=="smash" && ["Canteen","Stores"].includes(here))return "upgrade";
  if(needs("job") && here!=="Landing")return "job";
}
