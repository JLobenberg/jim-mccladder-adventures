import { BATTLE } from "../../sim/combatProfile.js";
import { site } from "./sites.js";
import { playlists } from "../music.js";

export const RANGED_AIM_TEST = "ranged-aim-test";
export const RANGED_AIM_LABEL = "4-Axis Combat";
const room = site(RANGED_AIM_TEST, 16, 14, playlists.dungeon, {}, null,
  { id:RANGED_AIM_TEST, style:"cellar" });
room.eightWayTankard = true;
room.name = RANGED_AIM_LABEL;
room.decanterAim = true;
room.decanterRangeScale = BATTLE.decanterRangeScale;
room.foamSplashRadiusScale = BATTLE.foamSplashRadiusScale;
room.playerStart = {x:8,y:7};
room.lights = [[4,4],[14,4],[4,10],[14,10]];
// Eight existing enemy sprites at equal range; they never move, attack or die.
room.enemies = Array.from({length:8},(_,i)=>{
  const θ = i*Math.PI/4, dx = Math.sin(θ), dy = Math.cos(θ);
  return {id:"aim_post_"+i,kind:i%2 ? "shambler" : "brewhand",
    practiceTarget:true,noDrops:true,x:8+3.6*dx,y:7+3.6*dy,facing:{x:-dx,y:-dy}};
});
export const rangedAimRooms = { [RANGED_AIM_TEST]:room };
