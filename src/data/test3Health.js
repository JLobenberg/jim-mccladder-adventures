// Runs only on the private registry built for the resolved test3 campaign.
// Both full play and Practice use this registry, including later wave spawns.
import { ENEMIES } from "../sim/enemies.js";
import { hpFlag } from "../sim/mechanisms.js";

const scale=2;
const marker="tc3_enemy_hp_scale";

function roster(room){
  return [...room.enemies,...(room.waves || []).flatMap(w=>w.enemies),...(room.ordinary?.members || [])];
}

export function tuneTest3Rooms(rooms){
  for(const room of Object.values(rooms)){
    for(const spec of roster(room)) spec.hp=(spec.hp ?? ENEMIES[spec.kind].hp)*scale;
  }
  return rooms;
}

// Upgrade the sanitized current snapshot and all stored retreats together.
// The marker travels with them in both session and durable saves. Only
// known enemies with a plausible old HP value can be scaled proportionally.
export function upgradeTest3Health(story, rooms, current, loaded){
  if(story.get(marker)===scale) return;
  const changes={[marker]:scale};
  if(loaded){
    for(const room of Object.values(rooms)){
      for(const spec of roster(room)){
        const legacy=hp=>typeof hp==="number" && hp>0 && hp<=spec.hp/scale;
        if(room.id===current.id && legacy(loaded.enemies[spec.id]))
          loaded.enemies[spec.id]*=scale;
        if(room.keepEncounter){
          const key=hpFlag(room,spec),hp=story.get(key);
          if(legacy(hp)) changes[key]=hp*scale;
        }
      }
    }
  }
  story.apply(changes);
}
