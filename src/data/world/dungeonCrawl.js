// One handcrafted Development crawl. Its six chambers share only a temporary run.
import { battle, gate, join, site } from "./sites.js";
import { playlists } from "../music.js";
import { prop } from "../dryValley.js";

export const DUNGEON_CRAWL = "dungeon-crawl";
const done = "crawl_complete";
const dungeon = {id:"dev_crawl",style:"cellar",completion:done};
const room=(id,name,hint,w,h,openings,entry="south")=>{
  const r=site("dev_crawl_"+id,w,h,playlists.dungeon,openings,entry,dungeon);
  return Object.assign(r,{name,hint,retryOnDefeat:true,localDefeatRetry:true});
};
const foe=(id,kind,x,y)=>({id:"crawl_"+id,kind,x,y});
const brick=(r,x,y)=>r.props.push(prop("wall-stone-a",x,y+.5));
function switchAt(r,id,x,y,prompt,art,device) {
  r.props.push({...prop("rock-small-a",x,y,art),mechanismFlag:device.flag});
  r.interactables.push({id:"crawl_"+id,x,y,w:1.6,d:.95,prompt,device});
}
function cacheAt(r,id,x,y,item,when,lockedMessage) {
  r.props.push({...prop("rock-small-a",x,y,"treasure"),chest:id});
  r.interactables.push({id,x,y,w:2,d:.9,prompt:"open the chest",device:{flag:id,item,when,lockedMessage}});
}
function clearThreshold(from,to,flag,blocked) {
  join(from,"north",to,"south",flag,blocked);
  gate(from,"north",flag);
  from.keepEncounter=true;
}
function stagedWave(r,warning,posts) {
  const last=r.waves.at(-1);
  last.warning=warning;
  last.reservePosts=posts;
}

const pipe=room("pipe","Service Tunnel","North gate: clear the tunnel · Use the side alcove for space",10,22,{north:5},"north");
pipe.playerStart={x:5,y:19};
for(let y=5;y<=16;y++) {
  for (const x of [2,7,8]) brick(pipe,x,y);
  if (y!==11 && y!==12) brick(pipe,3,y);
}
pipe.lights=[[5,5],[5,11],[5,17]];
battle(pipe,"crawl_pipe_clear",[
  foe("pipe_grunt","grunt",5,13),
  foe("pipe_quick","swarmer",4.5,8),
  foe("pipe_shambler","shambler",5.6,4.5)
]);
pipe.hints=[["crawl_pipe_clear","Tunnel clear · Cask Hall ahead"]];
pipe.clearMessage="Service Tunnel clear · North gate open";

const casks=room("casks","Cask Hall","Clear both packs · Overhead barrels mark their landing spots",22,18,{south:11,north:11});
casks.lights=[[5,5],[17,5],[5,13],[17,13]];
for (const [x,y] of [[4,7],[18,11]]) casks.props.push(prop("rock-small-a",x,y,"brewery-barrel-a"));
battle(casks,"crawl_casks_clear",[
  foe("cask_quick_a","swarmer",7,9),foe("cask_quick_b","swarmer",15,9),
  foe("cask_hand","brewhand",11,5),foe("cask_grunt","grunt",11,10)
],[
  foe("cask_lobber","lobber",11,4),foe("cask_shambler","shambler",15,8)
]);
stagedWave(casks,"A keg thrower and shambler are moving in",[[11,14],[7,11]]);
casks.hints=[["crawl_casks_clear","Hall clear · The sluice is north"]];
casks.clearMessage="Cask Hall clear · North gate open";

const sluice=room("sluice","Sluice Landing","Flooded north route · Vent west, then crank east · Supply room east",20,16,
  {south:10,north:10,east:11});
sluice.lights=[[5,12],[15,12],[10,2]];
sluice.gates.push({id:"crawl_channel",x:10,y:5.1,w:17,h:2.9,water:true,openWhen:"crawl_drain"});
gate(sluice,"north","crawl_drain");
switchAt(sluice,"vent",5,10,"vent the west pipe","brewery-lever",{
  flag:"crawl_vent",message:"Pressure released · The east drain can turn now"});
switchAt(sluice,"drain",15,10,"turn the east drain crank","brewery-crank",{
  flag:"crawl_drain",when:{crawl_vent:true},lockedMessage:"The crank is held by pressure. Vent the west pipe first.",
  message:"Water drained · North passage open"});
sluice.hints=[["crawl_drain","North tunnel open · Optional supplies east"],
  ["crawl_vent","Pressure is down · Turn the east crank"]];

const stores=room("stores","Keeper’s Stores","Safe side room · Pick up supplies or return west",12,10,{west:5},"west");
stores.lights=[[4,3],[9,7]];
stores.pickups.push({id:"crawl_rest_pretzel",kind:"pub_pretzel",x:7,y:5},
  {id:"crawl_rest_refill",kind:"beer_refill",x:7,y:7});
cacheAt(stores,"crawl_supply_cache",9,3,"pub_pretzel");

const fork=room("fork","Split Service Tunnels","Pick left or right · Sweep both lanes for the north gate",24,20,
  {south:12,north:12});
fork.lights=[[5,6],[19,6],[5,14],[19,14],[12,17]];
// Walkable lanes go around a continuous stone spine and rejoin at both ends.
for (let y=6;y<=14;y++) for (const x of [8,16]) brick(fork,x,y);
for (const y of [6,14]) for (let x=9;x<=15;x++) brick(fork,x,y);
battle(fork,"crawl_fork_clear",[
  foe("fork_west_grunt","grunt",5.5,12.5),
  foe("fork_west_shambler","shambler",5,8.5),
  foe("fork_west_swarmer","swarmer",4,5.5),
  foe("fork_east_swarmer","swarmer",19,11.5),
  foe("fork_east_hand","brewhand",19.5,7.5)
]);
fork.hints=[["crawl_fork_clear","Both lanes clear · Warden’s Vault north"]];
fork.clearMessage="Both lanes clear · North gate open";

const vault=room("vault","Warden’s Vault","Defeat both packs · Then roll the cask east onto the plate",24,18,{south:12});
vault.lights=[[6,5],[18,5],[6,12],[18,12]];
battle(vault,"crawl_vault_clear",[
  foe("vault_guard_left","grunt",7,10),foe("vault_guard_right","grunt",13,8),
  foe("vault_hand","brewhand",9,6),foe("vault_shambler","shambler",16,7)
],[
  foe("vault_warden","guardian",10,6),foe("vault_quick_left","swarmer",6,10),
  foe("vault_quick_right","swarmer",14,10)
]);
stagedWave(vault,"The Warden is coming · Watch the two runners",[[11,13],[6,7],[14,7]]);
vault.keepEncounter=true;
vault.completeHint="Crawl clear · Claim the Warden’s chest or return south";
vault.clearMessage="Vault clear · Roll the east cask onto the floor plate";
vault.blocks=[{id:"crawl_cask",x:17,y:6,dx:1,dy:0,steps:3}];
vault.plates=[{x:20,y:6,flag:"crawl_plate",requires:"block"}];
vault.rules=[{flag:done,when:{crawl_vault_clear:true,crawl_plate:true},
  message:"Dungeon Crawl cleared · The Warden’s chest is open"}];
cacheAt(vault,"crawl_reward",19,3.2,"cellar_apron",{[done]:true},"Defeat the Warden and seat the cask on the plate.");
vault.hints=[["crawl_vault_clear","Vault clear · Stand west of the cask and push it east onto the plate"],
  ["crawl_plate","Plate latched · Defeat the Warden to open the chest"]];

clearThreshold(pipe,casks,"crawl_pipe_clear","Clear the enemies in the service tunnel.");
clearThreshold(casks,sluice,"crawl_casks_clear","Clear both packs in the Cask Hall.");
join(sluice,"north",fork,"south","crawl_drain","Release pressure and drain the north passage.");
join(sluice,"east",stores,"west");
clearThreshold(fork,vault,"crawl_fork_clear","Sweep the enemies in both tunnel branches.");

export const dungeonCrawl = {id:DUNGEON_CRAWL,label:"Dungeon Crawl",start:pipe.id,
  rooms:[pipe,casks,sluice,stores,fork,vault],initial:{mug_tier:3},
  kit:{pub_pretzel:2,hops:2,water:2}};
