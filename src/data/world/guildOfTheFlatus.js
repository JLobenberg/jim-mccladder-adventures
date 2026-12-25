// A rehearsal under the pub. Every room is on the same walkable floor.
// Coordinates here use tile centres. Pipes connect only along the listed runs.
import { freightFloor } from "./freightFloor.js";

const { r, plan, finish, device, gate, group, posts, vent } =
  freightFloor(1, "Guild of the Flatus", 112, 94, 56.5, 88.5, [
    ["foyer","Signing In",45,79,67,92],
    ["reeds","Wet Reeds",49,62,63,75],
    ["organ","Great Organ",45,43,67,57],
    ["fork","Fork",13,45,32,57],
    ["pans","Scullery",3,27,18,39],
    ["west","Lungs",20,13,40,26],
    ["twins","Twins",80,46,100,58],
    ["stalls","Stalls",94,28,109,40],
    ["east","Cistern",72,12,92,25],
    ["loft","Loft",48,31,64,38],
    ["hall","Concert Hall",45,12,67,26],
    ["supper","Supper",49,2,63,8],
    ["pantry","Pantry",23,65,38,76],
    ["booth","Box Office",73,66,89,77],
    ["secret_shy","Hush",29,82,40,90],
    ["secret_stub","Gallery",95,68,108,77],
    ["secret_wait","Waiting",5,6,17,17]
  ], [
    ["foyer","reeds",[55,75,58,79]],
    ["foyer","secret_shy",[40,84,45,85]],
    ["reeds","organ",[55,57,58,62]],
    ["reeds","pantry",[38,66,49,69]], ["pantry","fork",[25,57,28,65]],
    ["reeds","booth",[63,71,73,74]], ["booth","twins",[82,58,85,66]],
    ["booth","secret_stub",[89,71,95,74]],
    ["organ","fork",[32,51,45,54]],
    ["organ","twins",[67,51,80,54]],
    ["fork","pans",[6,49,13,52],[6,39,9,49]],
    ["pans","west",[10,20,13,27],[10,20,20,23]],
    ["pans","secret_wait",[6,17,7,27]],
    ["west","organ",[34,26,37,39],[34,36,41,39],[38,39,41,47],[38,44,45,47]],
    ["twins","stalls",[100,48,106,51],[103,40,106,48]],
    ["stalls","east",[98,17,101,28],[92,17,98,20]],
    ["east","organ",[76,25,79,33],[70,30,76,33],[70,33,73,47],[67,44,70,47]],
    ["organ","loft",[54,38,58,43]], ["loft","hall",[54,26,58,31]],
    ["hall","supper",[54,8,58,12]]
  ]);

r.id = "guild_flatus";
r.dungeon = { id:r.id, style:"cellar", completion:"gf_done" };
Object.assign(plan, {
  title:r.name, compactLabels:true, survey:"gf_map", solidCover:true,
  finishes:{ foyer:1, reeds:0, pantry:1, fork:1, pans:1, west:3, organ:3,
    twins:3, stalls:1, east:0, booth:1, loft:1, hall:3, supper:1 }
});
const guild = r.guild = { networks:[], channels:[], portrait:[50.5,83.5] };
const hints = (id,x,y,...lines) => device("gf_note_"+id,x,y,"note","read the minutes",
  {flag:null, control:"chalk", zone:"guild_"+id, lines});
const cache = (flag,x,y,coins,...bundle) => device(flag,x,y,"chest","claim expenses",{coins,bundle});
const rest = (id,x,y) => device(id,x,y,"rest","catch your breath",{flag:null,control:"rest"});
function grille(id,x,y,side=false,wide=false) {
  gate(id,x,y,side?1:wide?4:3,side?3:1,id);
  r.gates.at(-1).skin="grille";
}
const member = (role,x,y,options={}) => [role==="pan"?"rooster":role==="tuba"?"grunt":"guardian",x,y,
  { guildRole:role, hp:role==="pan"?8:role==="tuba"?6:24, sight:12, ...options }];
const channel = (x,y,w,h) => {
  guild.channels.push({x,y,w,h});
  r.barriers.push({kind:"channel",x:x+w/2,y:y+h/2,w,h});
};

// S feeds wind, B receives it, D wastes it, * opens a side passage.
// Movable elbows and tees list their open ports clockwise. Pink cogs with
// matching stamps drive each other. A single step always turns a quarter.
function network(id, nodes, runs, message, reset) {
  const parts = Object.entries(nodes).map(([key,[x,y,shape,gear,drives]]) => {
    const part = {key,x:x+.5,y:y+.5,shape,gear,drives,turn:"gf_"+id+"_"+key};
    if(shape.length>1) r.targets.push({id:part.turn, x:part.x,y:part.y, radius:.53, armor:0, rotor:id});
    return part;
  });
  const pipes = runs.split(" ").map(run=>[...run].map(k=>parts.find(p=>p.key===k)));
  guild.networks.push({id,parts,pipes,message,flag:"gf_"+id});
  if(reset) device("reset_"+id,...reset,"handbell","rewind this room’s gears",{flag:null,control:"rewind",network:id});
}
network("foyer", {
  a:[52,85,"S"], b:[56,85,"SW"], c:[56,81,"B"]
},"ab bc","First bell! The north grille rattles up.",[64.5,81.5]);
grille("gf_foyer",56.5,78.5);
device("gf_seating",59.5,89,"desk","check the seating plan",{message:"Survey filed in the Journal. Two wings, one organ and one very small privy."});
hints("foyer",53,89,"‘Let none hold it in.’ Hit the brass elbow. Get the wind from the green fan to the bell.",
  "One knock turns the elbow clockwise. The little rewind stand resets it.",
  "Face the elbow and smack it once. The wall west of the portrait got a fair clout, too.");
gate("seam",44.5,84.5,1,1,"gf_crack","crack");
r.targets.push({id:"seam",x:44.5,y:84.5,hp:1,radius:.52,breakFlag:"gf_crack",breakMessage:"A draught behind the plaster!"});
cache("gf_apron",33,85,6,"cellar_apron","pub_pretzel");
hints("hush",37,85,"Apron of Office. Worn backwards for reasons the committee has voted to forget.");
group("reeds", member("tuba",54,66),member("pan",60,65));
posts("vat",[51,69],[61,70]);
hints("reeds",51,73,"Niall blows a line. Nell leaves a hot dinner where you stood. Step aside and mind the pan.");
rest("gf_basin",60,63);
plan.checkpoint={flag:"gf_rest",requires:"gf_foyer",rect:[55,57,58,62],x:56.5,y:59.5};

network("fork",{
  a:[29,51,"S"], b:[23,51,"SWN"], c:[23,47,"ES"], d:[23,55,"NE"],
  e:[17,47,"B"], f:[17,55,"B"]
},"ab bc bd ce df","Two bells. The Scullery is open to the west.",[30,47]);
grille("gf_fork",12.5,50.5,true);
hints("forkbill",15,53,"Niall on tuba. Nell on pan. Ma Bríd on disciplinary matters. Air supplied by the audience.");
hints("fork",29,55,"A tee sends wind down BOTH branches. Both bells must ring together.",
  "Shut the west face of the tee. Turn the two elbows back towards the bells.");
group("pans",member("pan",13,33,{id:"gf_chef"}),member("pan",8,30,{id:"gf_sous"}));
guild.scullery=["gf_chef","gf_sous"];
grille("gf_clean",11.5,26.5);
posts("barrel",[4,32],[5,32],[15,29],[16,29],[14,37]);
vent(9,35,"gf_clean",0); vent(12,31,"gf_clean",85);
hints("pans",5,29,"‘No whistling at work.’ Someone’s scratched in ‘Try stopping us.’ The vent to the north smells of tea.");
gate("gf_tea",6.5,25.5,1,1,"gf_tea","barrel");
r.targets.push({id:"gf_tea",x:6.5,y:25.5,hp:1,radius:.5,breakFlag:"gf_tea",breakMessage:"The tea hatch!"});
cache("gf_tea_money",10,10,11,"spiced_peat","stout_charge_flask");
hints("tea",14,10,"There’s a chair outside every rehearsal for the ones who can’t face the crowd yet. It’s worn smooth.");
rest("gf_kettle",7,14);
hints("chair",13,14,"In a child’s hand · ‘I came in today.’ Underneath, thirty-seven signatures and one greasy thumbprint.");

// The far bank is sealed all the way to the north and east walls.
network("west",{
  a:[22,20,"S"], b:[27,20,"NES"], c:[27,15,"NW"], d:[33,15,"NE"],
  e:[33,20,"NSW"], f:[37,20,"B"], g:[33,24,"B"], h:[27,24,"D"], i:[30,20,"B"]
},"ab bc cd de ef eg bh bi","West lung singing. Shortcut south to the Organ.",[22,15]);
channel(30,13,1,6); channel(31,18,9,1);
grille("gf_west",35.5,26.5);
hints("west",24,24,"Red grates steal pressure. Keep them dry. Beer Blast turns a wheel over water.",
  "The high road feeds two bells. The third is east of the first tee.",
  "Left tee shuts south. Far elbow joins west to south. Right tee shuts west.");

// East wing: a pair of elbows then two couplings under a no-waste constraint.
network("twins",{
  a:[82,53,"S"], b:[88,53,"NE",1], c:[88,48,"SW",1], d:[94,48,"NE"], e:[94,54,"B"]
},"ab bc cd de","The Stalls open east. Mind the cheap seats.",[82,48]);
grille("gf_twins",100.5,49.5,true);
hints("twins",97,55,"Pink twins turn together. Knock either and watch the other.",
  "Run the wind up the twins, then down the lonely elbow.");
group("stalls",member("tuba",98,31),member("tuba",105,32),member("pan",102,37));
posts("pillar",[96,35],[106,35],[101,30]);
cache("gf_stalls",107,30,7,"pub_pretzel","fresh_foam_refill");
hints("stalls",96,38,"Rough night. The back row demanded their money back and they’d come in free.");
network("east",{
  a:[89,19,"S"], b:[85,19,"NES",1], c:[85,14,"WN",2], d:[78,14,"SW",2],
  e:[78,19,"WNE",1], f:[74,19,"B"], g:[78,23,"B"], h:[85,23,"D"], i:[82,19,"B"]
},"ab bc cd de ef eg bh bi","East lung singing. Follow the spillway south.",[90,14]);
grille("gf_east",77.5,25.5);
hints("east",89,23,"A red drain voids the whole performance. Count the dots on the pink wheels.",
  "Drive the high loop first. The two-dot elbows should point inwards and down.",
  "Turn the top pair inwards. Left tee shuts east. Right tee shuts south.");

// Optional loop, reachable early through either wing. Alternate outlet opens
// the hidden Gallery. Once earned the door never drops on the player.
group("pantry", member("pan",26,70),member("tuba",34,68));
posts("barrel",[24,74],[25,74],[26,74],[35,66],[36,66]);
device("gf_hops",32,73,"chest","sample the bitter",{set:{drink_ipa:true},message:"IPA unlocked. Double damage against gassy guild members."});
hints("pantry",29,67,"Mrs Muldoon’s recipe. Two onions, a pot of beans, an onion for the pot and a second pot.");
network("booth",{
  a:[75,71,"S"], b:[80,71,"EN"], c:[80,68,"NW"], d:[86,68,"B"],
  e:[80,75,"NE"], f:[86,75,"*"]
},"ab bc cd be ef","The usher refunds your dignity. Check the cash box.",[75,68]);
grille("gf_gallery",90.5,72.5,true);
device("gf_cash",86,72,"chest","claim a refund",{when:{gf_booth:true},lockedMessage:"Ring the upper bell for refunds.",coins:14,bundle:["yeast_clump","yeast_clump"]});
hints("booth",75,75,"Top bell for refunds. Bottom for a private box. There’s no rule against asking twice.");
cache("gf_ticket",103,72,20,"brass_tap","oak_stave","oak_stave");
hints("gallery",98,70,"The brass tap fits the wooden tankard. Fit two staves to the copper mug for the royal treatment.");

// One-way ratchets: striking a tee advances both tees AND the elbow
// directly above that tee. A direct hit on an elbow advances both elbows.
network("organ",{
  a:[46,51,"S","gf_west"], b:[50,51,"NES",1,"c"], c:[50,46,"SW",2], d:[54,46,"B"],
  e:[50,55,"SW"], m:[54,55,"B"], f:[53,51,"D"],
  g:[65,51,"S","gf_east"], h:[61,51,"SWN",1,"i"], i:[61,46,"WN",2], j:[57,46,"B"],
  k:[61,55,"NE"], n:[57,55,"B"], l:[58,51,"D"]
},"ab bc cd be bf gh hi ij hk hl em kn","Four bells! The north loft is open.",[65,48]);
grille("gf_organ",56,42.5,false,true);
hints("organ",47,48,"Two lungs feed this organ. West via Fork, east via Twins. Return when both fans spin.",
  "Same dots, same turn. But knocking a tee ALSO drives the elbow above it. Follow the little teeth.",
  "Turn the tees out, the elbows in. The two upper elbows must travel the same distance.",
  "From rewind, each tee once. One top elbow twice. Bottom elbows turn in.");
rest("gf_loft",50,34);
hints("notice",54,32,"Please refrain from applauding with the hands. We’ve a reputation to maintain.");
hints("loft",61,34,"Ma Bríd conducts with her back to the pipes. West bell, east bell, both bells. Strike while she’s winded.",
  "When a fan lights, turn its elbow in towards Bríd. Duck the red circles. You can always retreat.");
plan.finalCheckpoint={flag:"gf_ready",when:{gf_organ:true},rect:[48,31,64,38],x:56,y:34};
network("hall",{
  a:[49,23,"S","left"], b:[49,18,"WN"], c:[53,18,"B"],
  d:[62,23,"S","right"], e:[62,18,"NE"], f:[58,18,"B"]
},"ab bc de ef");
group("hall",member("ma",56,17,{id:"gf_ma",boss:"conductor",requires:"gf_organ"}));
r.bossReward={id:"gf_ma",flag:"gf_bow",name:"Ma Bríd",message:"Bríd takes a bow. ‘You’ll do. Supper’s through there.’"};
grille("gf_bow",56,10.5,false,true);
cache("gf_done",56,5,35,"stout_charge_flask","corkscrew_token");
hints("supper",51,5,"A place card for John McGuffin, Mr. Farty Pants. Another for ‘Whoever’s waiting outside.’ The soup is still warm.");
posts("barrel",[60,3],[61,3],[61,4]);
r.hint="Strike brass joints to turn them. Get the wind to the bells.";
r.hints=[
  ["gf_bow","Supper is north of the Hall. Claim expenses."],
  ["gf_organ","North to Bríd. Feed the lit pipes, then strike."],
  ["gf_both","Great Organ · Four bells together, no red drains."],
  ["gf_west","East via Twins. Find the other lung."],
  ["gf_east","West via Fork. Find the other lung."],
  ["gf_foyer","Wake both lungs. Fork west, Twins east. Read the minutes twice."]
];
r.rules.push({flag:"gf_both",when:{gf_west:true,gf_east:true},message:"Both lungs full! Back to the Great Organ."});
r.completeHint="Guild rehearsal complete · Let none hold it in.";
r.cues=[
  {id:"gf_intro",x:56.5,y:89,w:8,h:4,when:{gf_foyer:false},
    keys:"Z turns brass clockwise. Light the bell. Tab → Floor map.",
    pad:"X turns brass clockwise. Light the bell. A reads the minutes. View opens the map."},
  {id:"gf_shot",x:24,y:20,w:8,h:9,when:{gf_west:false},
    keys:"X shoots over water. Don’t feed red drains.",pad:"RB shoots over water. Don’t feed red drains."}
];
finish([45,79,47,82],[65,79,67,81],[49,62,52,65],[60,72,63,75],
  [13,45,15,48],[13,54,15,57],[3,27,5,30],[14,34,18,36],
  [94,28,97,32],[94,33,96,36],[99,33,104,35],[107,37,109,40],
  [80,46,81,49],[96,46,100,48],[98,53,100,58],[20,23,22,26],
  [23,68,29,70],[31,69,33,71],[73,66,76,67],[66,54,67,57],
  [45,12,49,14],[63,12,67,14],[45,23,47,26],[65,23,67,26],[48,31,50,33],[62,31,64,33]);
posts("pillar",[47,16],[65,16]);
// Lights are deliberately clear of ports and handles.
r.lights = [[48,79],[63,79],[47,90],[65,90],[51,65],[61,63],[46,44],[65,44],
  [16,45],[31,45],[25,13],[38,13],[4,30],[16,27],[97,28],[107,28],[82,46],
  [95,46],[73,12],[87,12],[49,33],[63,33],[50,12],[62,12],[51,2],[61,2],
  [30,82],[39,82],[5,6],[16,6],[96,68],[107,68],[24,65],[37,65],[78,66],[88,66],
  [39,45],[71,45],[7,43],[104,44],[35,33],[77,27],[56,76],[56,59]];
export const guildOfTheFlatus = {
  id:"guild-of-the-flatus-dungeon", label:r.name, start:r.id, rooms:[r],
  initial:{mug_tier:3,brewery_gate_unlocked:true,brewery_test_cleared:true,gf_map:true},
  kit:{pub_pretzel:3,water:2,hops:2}
};
