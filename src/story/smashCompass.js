import { insideRect } from "../sim/freight.js";
import { questWaypoint } from "./questWaypoint.js";

const errands = {
  ransom: ["Rescue Bríd", "Rescue Colm", "Tear up the bond"],
  bell: ["Recover the clapper", "Recover the bell", "Ring the bell"],
  well: ["Find the ladle", "Restore the flow", "Free the well"],
  yeast: ["Save the yeast", "Feed the yeast", "Start the brew"]
};
const seals = [{flag:"uw_hook"}, {flag:"uw_wheel"}];
const tasks = ["Open the Twin Gate", "Release the brakes", "Gather the caps"];

// Target a room, never its puzzle controls. Stage keys stay stable as the
// player enters, leaves or works within that room.
export function smashTarget(room, story, player) {
  const {plan, dungeon, bossReward} = room;
  const job = plan.job;
  const local = (stage,label) => ({stage,label,search:true});
  const chamber = p => plan.chambers.find(c=>insideRect(p,c.rect));
  const here = chamber(player);
  const region = (stage,label,point) => {
    const goal = point && chamber(point);
    if (!goal || here===goal) return local(stage,label);
    const [l,t,r,b] = goal.rect;
    return {stage,label,x:(l+r)/2,y:(t+b)/2};
  };
  const device = id => room.interactables.find(t=>t.id===id);
  if (story.get(dungeon.completion)) {
    const down = room.exits.find(e=>e.id==="Down");
    return down && {stage:"exit",label:"Stairs down",x:down.x,y:down.y};
  }
  if (!job.index && !story.get("smash_round") && here?.label==="Landing") {
    return local("host","Meet the host");
  }

  const errand = errands[job.id][job.index];
  const locked = job.gate && !story.get(job.gate);
  if (locked || (job.index<2 && !story.get(job.flag))) {
    const label = locked ? ({
      rail_song:"Align the tracks", rail_clear:"Clear the guards",
      rail_off:"Restore the flow", cap_off:"Drain the bog"
    }[job.gate] || "Stop the steam") : errand;
    // Both parts of the foundry jobs and the cellar errands take place
    // in one room. The well's last prerequisite is outside the boss room.
    return region("job",label,device(job.gate==="cap_off" ? job.gate : job.flag));
  }
  const goals = plan.goals || seals;
  const count = goals.filter(g=>story.get(g.flag)).length;
  if (count<goals.length) {
    return local("gate",tasks[job.index]+" · "+count+"/"+goals.length);
  }
  if (!story.get(bossReward.flag)) {
    return region("boss","Defeat the "+(bossReward.name || "Warden"),
      room.enemies.find(e=>e.id===bossReward.id));
  }
  return region("reward",job.index===2 ? errand : "Claim the chest",device(dungeon.completion));
}

// Use the existing collision-aware half-tile router. Refresh on a changed
// destination or opened barrier, not on enemy movement or unrelated flags.
export function createSmashRoute(state,story) {
  const {room} = state;
  let lastX, lastY, version, current, path, pathKey;
  return player=>{
    const x=Math.round(player.x*2), y=Math.round(player.y*2);
    const key=state.gates.filter(g=>g.open).map(g=>g.id).join(",");
    const at=room.plan.chambers.find(c=>insideRect(player,c.rect));
    if (x===lastX && y===lastY && version===story.version && current?.at===at && current?.key===key)
      return current.cue;
    lastX=x;
    lastY=y;
    version=story.version;
    const goal=smashTarget(room,story,player);
    current={at,key,cue:goal};
    if (!goal || goal.search) return goal;
    // An optional puzzle may be on the way. Never steer toward a secret
    // or draw an arrow over an unsolved puzzle while the player is there.
    const puzzle = {Reserve:"smash_plate", "Fairy Ring":"cap_song", Siding:"rail_song"}[at?.label];
    if (puzzle && !story.get(puzzle)) {
      return current.cue={stage:goal.stage,label:goal.label,search:true};
    }
    const next=goal.x+"/"+goal.y+"/"+key;
    if (next!==pathKey) {
      pathKey=next;
      path=questWaypoint(state,goal);
    }
    const point=path(player);
    return current.cue=point ? {...goal,x:point.x,y:point.y} : {...goal,search:true};
  };
}
