import { rootCellarV2 } from "./rootCellarV2.js";
import { underworks } from "./underworks.js";
import { guildOfTheFlatus } from "./guildOfTheFlatus.js";
import { claudeDungeon } from "./claudeDungeon.js";
import { blackthorn } from "./blackthorn.js";
import { dungeon20 } from "./dungeon20.js";
import { claudeBoss1 } from "./claudeBoss1.js";
import { longWayDown } from "./longWayDown.js";
import { temporaryHouse } from "./temporaryHouse.js";
// Small reusable examples, separate from Adventure and the Sandbox save.
import { dungeonCrawl } from "./dungeonCrawl.js";
import { battle, gate, join, link, site } from "./sites.js";
import { playlists } from "../music.js";
import { prop } from "../dryValley.js";

export const templateRooms = {};
function room(key, name, hint, openings, entry, dungeon) {
  const r = site(key,24,18,playlists.dungeon,openings,entry,dungeon);
  Object.assign(r,{name,hint,retryOnDefeat:true});
  templateRooms[r.id] = r;
  return r;
}

function station(r,x,y,prompt,device,art,stateFlag) {
  const p = art ? prop("rock-small-a",x,y,art) : prop("sign-a",x,y);
  if (device.item) p.chest = device.flag;
  if (stateFlag) p.mechanismFlag = stateFlag;
  r.props.push(p);
  r.interactables.push({id:device.flag,x,y,w:device.item?2:1.5,d:.8,prompt,device});
}
function chest(r,x,y,flag,item,when,lockedMessage) {
  station(r,x,y,"open the reward chest",{flag,item,when,lockedMessage,
    message:"Template complete · Return to explore or restart from the menu."},"treasure");
}

const loop = {id:"dev_loop",style:"cellar",completion:"dev_loop_done"};
const entry = room("dev_loop_entry","Type 1 · Shortcut Loop","North route open · East lift locked from the far side",
  {north:12,east:9},"north",loop);
entry.playerStart={x:12,y:13};
const turn = room("dev_loop_gallery","The Bent Passage","Take the east bend · South returns to the entrance",
  {south:12,east:9},"south",loop);
const cache = room("dev_loop_cache","The Lift Store","Slide the service bolt · Claim the reward · South lift to entrance",
  {west:9,south:12},"west",loop);
join(entry,"north",turn,"south");
join(turn,"east",cache,"west");
link(entry,"east",cache,"south","dev_loop_bolt","Lift is bolted at the store landing.","Up");
link(cache,"south",entry,"east","dev_loop_bolt","Slide the service bolt to release the lift.","Down");
gate(entry,"east","dev_loop_bolt");
gate(cache,"south","dev_loop_bolt");
station(cache,8,6,"slide the service bolt",{flag:"dev_loop_bolt",message:"Lift unbolted · Shortcut is open both ways"},"brewery-bolt","dev_loop_bolt");
chest(cache,16,6,loop.completion,"oak_stave",{dev_loop_bolt:true},"Unbolt the shortcut first.");
for (const x of [5,18]) turn.obstacles.push({kind:"pillar",x,y:9,w:1,h:1});
entry.hints=[["dev_loop_bolt","East lift open · North is the long way"]];

const pumps = {id:"dev_pumps",style:"cellar",completion:"dev_pumps_done"};
const floor = room("dev_pumps_floor","Type 2 · Pumpworks","Vent the west pipe, turn the east drain · North to the stores",
  {north:12},"north",pumps);
floor.playerStart={x:12,y:14};
const store=room("dev_pumps_store","Dry Stores","Take the reward · South returns to the pumps",
  {south:12},"south",pumps);
join(floor,"north",store,"south","dev_pumps_drain","The north walkway is flooded.");
gate(floor,"north","dev_pumps_drain");
floor.gates.push({id:"dev_pumps_channel",x:12,y:6,w:6,h:4,water:true,openWhen:"dev_pumps_drain"});
for (const x of [8,16]) floor.obstacles.push({kind:"vat",x,y:9,w:2,h:1.5});
station(floor,7,12,"pull the vent lever",{flag:"dev_pumps_vent",message:"Pressure bled · The east drain is ready"},"brewery-lever","dev_pumps_vent");
station(floor,17,12,"turn the drain crank",{flag:"dev_pumps_drain",when:{dev_pumps_vent:true},
  lockedMessage:"Pressure holds the crank · Vent the west pipe first.",message:"Water drains · North walkway is open"},"brewery-crank","dev_pumps_drain");
floor.hints=[["dev_pumps_drain","North walkway open"],["dev_pumps_vent","Pressure bled · Turn the east drain"]];
chest(store,12,8,pumps.completion,"brass_tap");

const trial={id:"dev_guard",style:"cellar",completion:"dev_guard_done"};
const porch=room("dev_guard_porch","Type 3 · Guardian Route","Take the guardroom key and a pretzel · North to the ward",
  {north:12},"north",trial);
porch.playerStart={x:12,y:14};
const ward=room("dev_guard_ward","The Ward","Clear the ward · The key opens the Guardian door",
  {south:12,north:12},"south",trial);
const boss=room("dev_guard_boss","Guardian Chamber","Defeat the Guardian · Claim the north chest",
  {south:12},"south",trial);
join(porch,"north",ward,"south");
station(porch,12,8,"take the ward key",{flag:"dev_guard_key",message:"Ward key collected"},"stump-with-key");
porch.pickups.push({id:"dev_guard_pretzel",kind:"pub_pretzel",x:9,y:9});
battle(ward,"dev_guard_ward_won",[{id:"dev_ward_sentry",kind:"grunt",x:12,y:8}]);
ward.rules=[{flag:"dev_guard_door",when:{dev_guard_key:true,dev_guard_ward_won:true},message:"The Guardian door opens"}];
ward.keepEncounter=true;
join(ward,"north",boss,"south","dev_guard_door","Take the ward key and clear the sentry.");
gate(ward,"north","dev_guard_door");
battle(boss,"dev_guard_won",[{id:"dev_trial_guardian",kind:"guardian",x:12,y:7}]);
boss.keepEncounter=true;
boss.hints=[["dev_guard_won","Guardian down · Claim the north chest"]];
chest(boss,12,4,trial.completion,"cellar_apron",{dev_guard_won:true},"The Guardian bars the reward.");
for (const r of [ward,boss]) for (const x of [6,18]) r.obstacles.push({kind:"pillar",x,y:10,w:1,h:1});

// Match only these explicit room sets even if someone uses ?room= in a template.
export const DUNGEON_TEMPLATES = [
  {id:"dungeon-type-1",label:"Type 1 · Shortcut Loop",start:entry.id,rooms:[entry,turn,cache]},
  {id:"dungeon-type-2",label:"Type 2 · Pumpworks",start:floor.id,rooms:[floor,store]},
  {id:"dungeon-type-3",label:"Type 3 · Guardian Route",start:porch.id,rooms:[porch,ward,boss]},
  dungeonCrawl, underworks, rootCellarV2, claudeDungeon, claudeBoss1, dungeon20, longWayDown, guildOfTheFlatus, blackthorn, temporaryHouse
];
export function templateRegistry(id) {
  const t=DUNGEON_TEMPLATES.find(spec=>spec.id===id);
  return t ? Object.fromEntries(t.rooms.map(r=>[r.id,r])) : null;
}
