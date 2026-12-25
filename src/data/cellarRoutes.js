import {companyRooms,cast} from "./company.js";
import {rootCellarV2,cellarAnchors} from "./world/rootCellarV2.js";

export const CELLAR_V2 = "dry_root_v2";
const legacyIds = Object.values(companyRooms).filter(r=>r.dungeon?.id==="dry_root").map(r=>r.id);

// Only first entry opts in. Old chamber IDs always retain their own
// geometry, even if a stale save also contains a route marker.
export function useNewCellar(save) {
  const id=save?.room, flags=save?.story?.flags || {};
  if(id===CELLAR_V2) return true;
  if(id!=="dry_dock" && legacyIds.includes(id)) return false;
  if(flags.root_v2===true) return true;
  if(id==="dry_dock" || legacyIds.some(key=>flags["visited_"+key])) return false;
  if(Array.isArray(save?.ground) && save.ground.some(item=>legacyIds.includes(item?.room))) return false;
  return !Object.keys(flags).some(k=>
    (flags[k] && /^(root_|got_root_|nell_ledger$|nell_marks$|paid_cellar$|dock_)/.test(k)) ||
    (k.startsWith("hp_") && legacyIds.some(key=>k.startsWith("hp_"+key+"_"))));
}

function connect(id,preview) {
  const forest=companyRooms.dry_forest, dock=companyRooms.dry_dock;
  const landing=(key,extra={})=>{
    const [x,y]=cellarAnchors[key];
    return {room:id,x,y,set:{root_v2:true},...extra};
  };
  const woods={...forest,exits:forest.exits.map(exit=>{
    if(exit.id==="east") return {...exit,to:landing("woods")};
    if(exit.id==="north") return {...exit,to:landing("hoist",{hoist:"Down"})};
    return preview ? {...exit,to:undefined,blocked:true,lockedMessage:"The village is outside this test."} : exit;
  })};
  const receiving={...dock,exits:dock.exits.map(e=>e.id==="west"?{...e,to:landing("dock")}:e)};
  const floor={...rootCellarV2.rooms[0],id,cast,name:preview?"Root Cellar V2":"Root Cellar",exits:[
    {id:"west",x:4,y:61,w:1.5,h:4,to:{room:forest.id,...forest.spawns.east}},
    {id:"east",x:101,y:12.5,w:1.5,h:4,when:{root_done:true,nell_ledger:true},
      lockedMessage:"Read the dispatch ledger first.",to:{room:dock.id,...dock.spawns.west}},
    {id:"north",x:80,y:5.6,w:4,h:1.3,when:{root_done:true},
      lockedMessage:"The Guardian blocks the hoist.",to:{room:forest.id,...forest.spawns.north,hoist:"Up"}}
  ]};
  return {[id]:floor,dry_forest:woods,dry_dock:receiving};
}

const adventureRooms={...companyRooms,...connect(CELLAR_V2,false)};
export const cellarPreview=connect(rootCellarV2.start,true);
export function adventureRoomsFor(save) {
  return useNewCellar(save) ? adventureRooms : companyRooms;
}
