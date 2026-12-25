import { receivingDock } from "./receivingDock.js";
import { site, join, inspect, battle, gate, link } from "./sites.js";
import { playlists } from "../music.js";
import { prop } from "../dryValley.js";

function chest(room, x, y, flag, item, when, lockedMessage, cover) {
  room.props.push({ ...prop("rock-small-a",x,y,"treasure"), chest:flag, cover });
  room.interactables.push({id:flag, x,y,w:2,d:1,prompt:"open the chest", revealWhen:cover,
    device:{flag,item,when,lockedMessage}});
}

function channel(room,x,y,w,h,openWhen) {
  room.gates.push({id:"channel",x,y,w,h,openWhen,water:true});
}

function cue(room,x,y,keys,when) {
  (room.cues ??= []).push({id:keys,x,y,w:5,h:5,keys,pad:keys,when});
}

export function rootCellar(woods) {
  const dungeon = { id: "dry_root", style: "cellar", completion: "root_done" };
  const chamber = (id, name, openings, entry) => {
    const r = site(id,24,18,playlists.dungeon,openings,entry,dungeon);
    r.name = name;
    for (const x of [6,18]) for (const y of [5,13])
      r.obstacles.push({ kind:"pillar", x,y,w:1,h:1 });
    return r;
  };
  const hall = chamber("dry_root","Root Cellar",{west:9,north:12,east:9,south:12},"west");
  const pump = chamber("dry_pump","Pump House",{south:12,west:9,east:9},"south");
  const pantry = chamber("dry_stores","Bonded Stores",{east:9},"east");
  const vat = chamber("dry_vats","Vat Floor",{west:9,north:12},"west");
  const survey = chamber("dry_survey","Survey Office",{north:12},"north");
  const basin = chamber("dry_settling","Settling Chamber",{south:12,north:12,west:9},"south");
  const vault = chamber("dry_vault","Deep Vault",{south:12,north:12,east:9},"south");
  join(woods,"east",hall,"west");
  join(hall,"south",survey,"north");
  // The compass breaks equal-length ties in exit order. Prefer the signed
  // east route from the hall even once the pump shortcut is available.
  join(hall,"east",vat,"west","root_drain","Flooded. Check the pumps to the north.");
  join(hall,"north",pump,"south");
  join(pump,"west",pantry,"east","root_key","A little brass lock. The keeper left a key by the stairs.");
  join(vat,"north",basin,"south","root_waves","Clear the vat floor first.");
  join(basin,"north",vault,"south","root_guardian_key","Find the Guardian Key in the settling tank.");
  link(basin,"west",pump,"east","root_return","Lift the service bolt beside the door.");
  link(pump,"east",basin,"west","root_return","Bolted from the Settling Chamber.");
  gate(basin,"north","root_guardian_key");
  gate(basin,"west","root_return");
  gate(pump,"east","root_return");
  link(woods,"north",vault,"north",dungeon.completion,"The hoist is barred from below.", "Down");
  link(vault,"north",woods,"north",dungeon.completion,"The Guardian blocks the hoist.", "Up");
  gate(hall,"east","root_drain");
  gate(pump,"west","root_key");
  gate(vat,"north","root_waves");
  gate(vault,"north",dungeon.completion);
  channel(hall,17.5,9,9,5,"root_drain");
  chest(hall,16,9,"root_supplies","fresh_foam_refill",{root_drain:true},"Under water.");
  cue(hall,12,6,"Flooded · Pumps north",{root_drain:false,root_plan:true});
  cue(hall,12,4,"Water gone · Follow the empty channel east.",{root_drain:true});
  inspect(hall,prop("rock-small-a",7,7,"stump-with-key"),"root-key","Keeper’s stump","search the stump",[
    {when:{root_key:true},lines:["The spare is nailed down."]},
    {lines:["A brass key marked ‘Bonded Stores’. The tag reads ‘West of pumps. Kindly leave it here.’"],set:{root_key:true}}]);
  inspect(hall,prop("sign-a",14,6),"root-board","Cellar plan","read the plan",[
    {when:{nell_marks:false,nell_ledger:false},lines:[
      "Six chalk strokes beside an arrow. ‘Nell’s dispatch ledger. Deep Vault.’",
      {speaker:"Melvin",text:"They counted themselves in. I wish they’d counted themselves out."},
      "Survey Office south. Pumps north. The flagstone channel runs east to the vats."
    ],set:{root_plan:true,nell_marks:true}},
    {lines:["Survey Office south. Pumps north. East sluice to the vats and settling tank. The west pipe leads to the sealed drain."],set:{root_plan:true}}]);
  for (const x of [8,10,14,16]) survey.props.push(prop("rock-small-a",x,13,"brewery-bottle-rack-a"));
  inspect(survey,prop("rock-small-a",12,9,"barrel-pair"),"survey-roll","Surveyor’s desk","unroll the cellar survey",[
    {when:{root_survey:true},lines:["The route is copied into your journal. North to the entrance hall."]},
    {lines:["A plan of the cellar, held flat by four very old pints.",
      {speaker:"Jim",text:"Ah, poor things. Never even got a chance."},
      "Deep Vault · Dispatch records. Six chalk strokes by the door on the plan. Map copied to the Cellar tab."],set:{root_survey:true,nell_marks:true}}]);
  cue(pump,5,9,"Bonded Stores · Keeper’s key in the entrance hall",{root_key:false});
  for (const x of [8,16]) pump.obstacles.push({kind:"vat",x,y:5,w:2.5,h:1.5});
  inspect(pump,{...prop("rock-small-a",8,8,"brewery-lever"),mechanismFlag:"root_air"},"root-vent","West vent","pull the vent lever",[
    {when:{root_air:true},lines:["Only a faint hiss now."]},
    {lines:["Air whistles out of the west pipe. The east handle drops into reach."],set:{root_air:true}}]);
  inspect(pump,{...prop("rock-small-a",16,8,"brewery-crank"),mechanismFlag:"root_drain"},"root-drain","East drain","turn the drain handle",[
    {when:{root_drain:true},lines:["The vat floor is dry."]},
    {when:{root_air:true},lines:["Water roars down the grate. Back in the entrance hall, the east sluice lifts."],set:{root_drain:true}},
    {lines:["Too much pressure. A warning is scratched into the brass. ‘VENT WEST FIRST.’"]}]);
  for (const x of [5,9,13,17]) for (const y of [4,14])
    pantry.obstacles.push({kind:"barrel",x,y,w:1.25,h:1});
  pantry.pickups = ["brass_tap","pub_pretzel","yeast_clump"].map((kind,i)=>({kind,x:8+i*3,y:9,id:"root_cache_"+i}));
  // A mossy seam interrupts the row of casks. A solid wall masks the stash.
  pantry.gates.push({id:"niche",x:11,y:4,w:3,h:1,openWhen:"root_niche",concealed:true,seam:true});
  pantry.targets.push({id:"seam",x:11,y:4,radius:.8,hp:1,breakFlag:"root_niche",breakMessage:"The loose stones fall away."});
  pantry.props.push(prop("mushrooms-gold-a",10,5));
  pantry.interactables.push({id:"seam",x:11,y:4.5,w:3,d:1,prompt:"press the loose stone",hideWhen:"root_niche",
    device:{flag:"root_niche",message:"The loose stones fall away."}});
  chest(pantry,11,4.5,"root_stave","oak_stave",{root_niche:true},"Behind the stones.","root_niche");
  for (const x of [9,15]) for (const y of [6,12])
    vat.obstacles.push({kind:"vat",x,y,w:2.5,h:1.5});
  battle(vat,"root_waves",[{id:"scurry",kind:"swarmer",x:10,y:9},{id:"rush",kind:"grunt",x:12,y:10}],
    [{id:"porter",kind:"brewhand",x:11,y:8},{id:"keg",kind:"lobber",x:17,y:9}]);
  vat.keepEncounter = true;
  vat.clearMessage = "Vat floor clear · North to the settling tank";
  cue(vat,4,9,"Use the gaps between vats. Keep moving when the kegs fly.");
  channel(basin,15,9,7,5,"root_settled");
  basin.obstacles.push({kind:"vat",x:8,y:5,w:2.5,h:1.5});
  inspect(basin,{...prop("rock-small-a",8,8,"brewery-lever"),mechanismFlag:"root_settled"},"settle","Return pipe","divert the return pipe",[
    {when:{root_settled:true},lines:["Only silt in the tank now."]},
    {lines:["The last of the water runs back to the pumps. Something brass catches the light in the tank."],set:{root_settled:true}}]);
  inspect(basin,prop("rock-small-a",15,9,"stump-with-key"),"guardian-key","Valve spindle","take the Guardian Key",[
    {when:{root_guardian_key:true},lines:["An empty notch in the brass."]},
    {when:{root_settled:true},lines:["Guardian Key. The teeth match the north lock."],set:{root_guardian_key:true}},
    {lines:["The spindle is submerged."]}]);
  basin.props.at(-1).cover = "root_settled";
  basin.interactables.at(-1).revealWhen = "root_settled";
  inspect(basin,{...prop("rock-small-a",4,7,"brewery-bolt"),mechanismFlag:"root_return"},"service","Service bolt","slide the service bolt",[
    {when:{root_return:true},lines:["West to the pumps."]},
    {lines:["The bolt slides free. The Pump House is just through here."],set:{root_return:true}}]);
  cue(basin,5,9,"Service bolt · West to Pump House",{root_return:false});
  cue(basin,12,14,"Return pipe to the left · Vault lock north",{root_settled:false});
  vault.pressure = true;
  cue(vault,12,14,"Step off the pressure marks before the steam erupts.",{root_done:false});
  // Only finishing the dialogue copies the evidence. The apron is independent.
  placeDispatch(vault,8,5);
  chest(vault,16,5,"root_apron","cellar_apron",{root_done:true},"The Guardian holds the latch shut.");
  vault.pickups = [{id:"root_ration",kind:"pub_pretzel",x:10,y:15}];
  battle(vault,dungeon.completion,[{id:"keeper",kind:"guardian",x:12,y:7}]);
  vault.clearMessage = "Guardian down · Ledger northwest · Hoist north";
  return [hall,survey,pump,pantry,vat,basin,vault,receivingDock(vault)];
}

export function placeDispatch(vault,x,y,marks=false) {
  inspect(vault,{...prop("rock-small-a",x,y,"barrel-pair"), displayIcon:"mason_ledger"},
    "dispatch","Dispatch ledger","read Nell’s dispatch ledger",[
      {when:{nell_ledger:true},lines:["Nell’s last stop · Receiving dock beneath the old brewery. The six followed her marks below."]},
      {when:{root_done:true},lines:[
        "The dispatch book lies open. A smear of flour holds two pages together.",
        {speaker:"Mr. Farty Pants",text:"There’s my house. She’s put me down as a pie supplier."},
        {speaker:"Melvin",text:"That’s Nell’s writing. She always loops the tail of the g twice."},
        {speaker:"Jim",text:"You remember her, then?"},
        {speaker:"Melvin",text:"No. Just the g."},
        "Final delivery · Receiving dock beneath the old brewery. Signed, Nell.",
        "Six different signatures below. ‘Found Nell’s marks at the dock. Going down after her.’",
        {speaker:"Mr. Farty Pants",text:"They left directions."},
        {speaker:"Jim",text:"Aye. In case anyone came looking. And here we bloody are."}
      ],set:{nell_ledger:true,track_nell:false,...(marks && {nell_marks:true})}},
      {lines:["The Guardian slams the book shut."]}]);
}
