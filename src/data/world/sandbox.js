// This registry is intentionally separate from the campaign and legacy rooms.
import { site, join, gate, battle, link } from "./sites.js";
import { playlists } from "../music.js";
import { prop } from "../dryValley.js";

const dungeon = { id:"lab", style:"cellar", completion:"lab_done" };
export const sandboxRooms = {};
function chamber(id, name, hint, openings, entry) {
  const r = site("lab_"+id, 24, 18, playlists.dungeon, openings, entry, dungeon);
  Object.assign(r,{name,hint,plates:[],blocks:[],emitters:[],rules:[],resetFlags:[]});
  sandboxRooms[r.id] = r;
  return r;
}
function station(r,x,y,prompt,action,art="sign-a") {
  const id = r.id+"_"+r.interactables.length;
  const p = art==="sign-a" ? prop(art,x,y) : prop("rock-small-a",x,y,art);
  if (action.item) p.chest = action.flag;
  r.props.push(p);
  r.interactables.push({id,x,y,w:action.item ? 2 : 1.5,d:.8,prompt,device:action});
  if (action.flag) r.resetFlags.push(action.flag);
}
function door(r,x,y,label,dest,when) {
  station(r,x,y,label,{to:{room:dest.id,...dest.playerStart},when});
}
const foe = (kind,x,y,id=kind)=>({kind,x,y,id});
const steam = (x,y,offset,off)=>({kind:"steam",x,y,offset,off,r:1.25,period:180,delay:60,life:56,damage:1});
const prep = chamber("prep","Preparation","North to hub · Read the bench for supplies",{north:12},"north");
prep.playerStart = {x:12,y:12};
station(prep,12,8,"open the supply bench",{panel:true},"barrel-pair");
for (const x of [5,19]) for (const y of [5,12]) prep.obstacles.push({kind:"vat",x,y,w:2.5,h:1.5});
const hub = chamber("hub","The Crossroads","West combat · North puzzles · East vents\nLeft sign exploration · Right sign finale · South prep",
  {south:12,north:12,west:9,east:9},"south");
join(prep,"north",hub,"south");
for (const x of [5,19]) for (const y of [5,13]) hub.obstacles.push({kind:"pillar",x,y,w:1,h:1});
for (const x of [8,16]) hub.obstacles.push({kind:"barrel",x,y:13,w:1.25,h:1});
const fight = chamber("combat","The Brawl","East to hub · Win both waves for the west boss door",{east:9,west:9},"east");
join(hub,"west",fight,"east");
battle(fight,"lab_brawl",[foe("brewhand",14,9)],[foe("swarmer",10,7),foe("lobber",6,9),foe("shambler",11,12)]);
fight.clearMessage="West door open · Optional Guardian";
const boss = chamber("boss","Guardian Practice","East to the brawl · Pause to reset",{east:9},"east");
battle(boss,"lab_boss",[foe("guardian",10,9)]);
boss.clearMessage="Guardian down · Return east";
join(fight,"west",boss,"east","lab_brawl","Clear the brawl first.");
gate(fight,"west","lab_brawl");

const puzzle = chamber("puzzle","The Weigh House","Push the cask onto blue · Stand on gold · Pull lever\nSearch the stump for the north door key",{south:12,north:12},"south");
join(hub,"north",puzzle,"south");
puzzle.blocks.push({id:"lab_cask",x:6,y:9,dx:1,dy:0,steps:4});
puzzle.plates.push({x:10,y:9,flag:"lab_weight",requires:"block"},{x:16,y:10,flag:"lab_floor",requires:"player"});
station(puzzle,18,6,"pull the sluice lever",{flag:"lab_lever",message:"Lever down · Steam disabled in the vent room"},"jammed-fence-latch");
station(puzzle,6,5,"take the brass key",{flag:"lab_key",message:"Brass key collected"},"stump-with-key");
puzzle.rules.push({when:{lab_weight:true,lab_floor:true,lab_key:true,lab_lever:true},flag:"lab_lock",message:"The north lock opens"});
const store = chamber("store","Key Vault","South to the Weigh House",{south:12},"south");
join(puzzle,"north",store,"south","lab_lock","Solve the Weigh House.");
gate(puzzle,"north","lab_lock");
station(store,12,8,"open the supply chest",{flag:"lab_supplies",item:"iron_band"},"treasure");
const vents = chamber("vents","The Scalding Room","West to hub · Skirt the pools along the south wall\nShut the east valve to drain the room",{west:9},"west");
join(hub,"east",vents,"west");
for (const y of [5,9,13]) vents.emitters.push({...steam(10,y,(y-5)*15,"lab_drain"),remote:"lab_lever"});
for (const y of [7,11]) vents.emitters.push({kind:"pool",x:15,y,r:1.7,damage:1,off:"lab_drain"});
station(vents,20,9,"close the pressure valve",{flag:"lab_drain",message:"Vents quiet · Pools drained"},"jammed-fence-latch");
const explore = chamber("explore","Smugglers’ Walk","South to hub · Check the broken stonework",{south:12,north:6,east:9},"south");
door(hub,7,7,"enter Smugglers’ Walk",explore);
link(explore,"south",hub,"south");
for (let y=5;y<=13;y++) explore.props.push(prop("wall-stone-a",12,y));
station(explore,18,5,"press the loose stone",{flag:"lab_hidden",message:"A passage opens in the northwest wall"},"half-built-stone-wall");
explore.pickups.push({id:"lab_stave",kind:"oak_stave",x:5,y:12});
const secret = chamber("secret","Smugglers’ Cache","Unbolt the west shortcut · South to the passage",{south:12,west:9},"south");
join(explore,"north",secret,"south","lab_hidden","The wall is sealed.");
gate(explore,"north","lab_hidden");
explore.gates[0].concealed = true;
link(explore,"east",secret,"west","lab_cut","Bolted on the far side.");
link(secret,"west",explore,"east","lab_cut","Unbolt the shortcut.");
for (const [r,side] of [[secret,"west"],[explore,"east"]]) gate(r,side,"lab_cut");
station(secret,6,6,"lift the bolt",{flag:"lab_cut",message:"Shortcut open"},"jammed-fence-latch");
station(secret,15,7,"open the hidden chest",{flag:"lab_loot",item:"brass_tap"},"treasure");
const final = chamber("final","Last Orders","Survive two waves · Open the north chest\nSouth to retreat · East shortcut after victory",{south:12,east:9},"south");
door(hub,17,7,"enter Last Orders",final);
link(final,"south",hub,"south");
link(final,"east",hub,"east","lab_done","Defeat the Guardian and claim the reward.");
gate(final,"east","lab_done");
battle(final,"lab_final",[foe("brewhand",12,8),foe("lobber",18,7)],[foe("guardian",12,6)]);
final.clearMessage="The reward chest is unlocked";
final.emitters.push(steam(8,10,0,"lab_done"),steam(16,10,90,"lab_done"));
station(final,12,4,"claim the reward chest",{when:{lab_final:true},flag:dungeon.completion,item:"corkscrew_token",message:"Dungeon complete · East shortcut open"},"treasure");

for (const x of [5,19]) for (const y of [4,14]) {
  fight.obstacles.push({kind:"barrel",x,y,w:1.25,h:1});
  final.obstacles.push({kind:"pillar",x,y,w:1,h:1});
}
for (const x of [6,18]) for (const y of [6,12])
  store.obstacles.push({kind:"barrel",x,y,w:1.25,h:1});
puzzle.hints = [["lab_lock","North vault open · South to hub"]];
fight.hints = [["lab_brawl","West to Guardian practice · East to hub"]];
explore.hints = [["lab_cut","East shortcut open · South to hub"],["lab_hidden","Northwest passage open · South to hub"]];
vents.hints = [["lab_drain","Room drained · West to hub"],["lab_lever","Steam off · East valve drains the pools"]];
final.hints = [["lab_done","Dungeon complete · East to hub"],["lab_final","Claim the reward in the north chest"]];

for (const r of Object.values(sandboxRooms)) {
  r.resetFlags.push(...r.blocks.map(b=>b.id), ...r.plates.map(p=>p.flag), ...r.rules.map(rule=>rule.flag),
    ...r.pickups.map(p=>"got_"+p.id));
  if (r.clearFlag) { r.keepEncounter=true; r.resetFlags.push(r.clearFlag); }
}
