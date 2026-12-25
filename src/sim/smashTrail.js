import {insideRect} from "./freight.js";

const obituaries=[
  "The pint survived.",
  "A lovely wake. You missed it.",
  "Your tab remains open.",
  "The parish has been notified.",
  "A minute’s silence. That’ll do.",
  "The floor sends its regards.",
  "Your round has been postponed.",
  "The undertaker knows the way.",
  "A fine effort. Brief, though.",
  "Nell kept the deposit.",
  "The band played on.",
  "No need to get up."
];

export function deathLine(story,seed){
  const n=Number(story.get("smash_deaths"));
  story.apply({smash_deaths:n+1});
  return obituaries[(seed+n*5)%obituaries.length];
}

// Numeric keys survive the ordinary checkpoint serializer, including stairs.
// Track actual crossings, independent of which rooms have been explored.
export function trackChamber(state,story){
  const c=state.room.plan.chambers.find(c=>insideRect(state.player,c.rect));
  const last=story.get("smash_here");
  if(!c || last===c.code)return;
  story.apply({smash_here:c.code,smash_from:last,["came_from_"+c.code]:last});
}

export function retreat(state,registry,story){
  const {room,player}=state;
  const inChamber=room.plan.chambers.some(c=>insideRect(player,c.rect));
  const key=story.get(inChamber?"smash_from":"smash_here");
  for(const floor of Object.values(registry)){
    const c=floor.plan.chambers.find(c=>c.code===key);
    if(!c)continue;
    const [l,t,r,b]=c.rect;
    // Keep clear of carts, pools, the Reserve cask and stair triggers.
    const point=c.label==="Landing"?floor.playerStart:{x:(l+r)/2,y:(t+b)/2+3.5};
    return {room:floor.id,...point,label:c.label,code:c.code};
  }
  return {room:room.id,...room.playerStart,label:"Landing"};
}

export function resumeTrail(story,to){
  if(to.code)story.apply({smash_here:to.code,smash_from:story.get("came_from_"+to.code)});
}
