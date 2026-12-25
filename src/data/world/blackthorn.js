import { freightFloor } from "./freightFloor.js";
import { keepScenes } from "./keepStory.js";

const id="blackthorn-keep";
const objective="Break into Blackthorn Keep. Take the Returning Hare’s First Pour back to the public hearth and reopen the road to Ireland for passengers.";

export function keepGoal(room,story) {
  const has=story.get;
  const count=["bk_tag1","bk_tag2","bk_tag3"].filter(has).length;
  let task=room.hints.find(([flag])=>has(flag))?.[1] || room.hint;
  if(room.plan.sequence && !has("bk_order") && has("bk_order_misses")>=2)
    task=room.plan.sequence.hint;
  if(has("bk_first")) task=room.id==="bk_bawn" ? "Pour the First Pour into the public hearth beside Melvin, south of the bridge." :
    "Bring the bottle to the hearth on the first floor. The lift beside the bottle goes straight there.";
  if(has("bk_done")) task="The road is open. Read the coach board south of the hearth for the epilogue, or explore the keep.";
  return {test:true,title:has("bk_done")?"Blackthorn Keep · Road open":room.name,
    text:has("bk_done")?"Passenger service restored. The Hollow Order’s toll has fallen.":objective,
    task:task+"  ·  Cancelled tickets "+count+"/3 (optional)",complete:!!has("bk_done")};
}

// Conversations use the normal typewriter, page turns, portraits and choices.
// Automatic scenes are separate from actual outgoing stair destinations.
function keep(key,theme,...layout) {
  const floor=freightFloor(...layout);
  const {r,plan,device,fixture,group}=floor;
  r.id="bk_"+key;
  r.dungeon={id,style:"cellar",completion:"bk_done"};
  r.scenes=[];
  Object.assign(plan,{keep:theme,solidCover:true,title:"Blackthorn Keep",survey:"bk_survey",compactLabels:true});
  function script(name) {
    const dialogue="bk_scene_"+name;
    r.conversations[dialogue]=keepScenes[name];
    return dialogue;
  }
  function scene(name,x,y,w,h,when) {
    r.scenes.push({id:"bk_scene_"+name,x,y,w,h,when,dialogue:script(name)});
  }
  function read(name,x,y,prompt,kind="note",flag=null) {
    const dialogue=script(name);
    fixture(kind,x,y,flag,{deviceId:dialogue});
    r.interactables.push({id:dialogue,x,y:y+.5,w:1.5,d:1,prompt,dialogue});
    r.barriers.push({kind:"fitting",x,y,w:1.25,h:.85});
  }
  function watch(zone,flag,...members) {
    const first=r.enemies.length;
    group(zone,...members);
    r.triggers.push({id:flag,whenDefeated:r.enemies.slice(first).map(e=>e.id),set:{[flag]:true}});
  }
  function spring(x,y) {
    device("bk_well_"+key,x,y,"rest","restore hearts",{flag:null,control:"rest"});
  }
  return {...floor,scene,script,read,watch,spring};
}

function bawn() {
  const {r,plan,device,gate,posts,stairs,scene,script,read,watch,spring,breakable,finish}=keep(
    "bawn","ivy",2,"I · The Bawn",86,72,43,65,[
      ["inn","Last Inn",32,56,54,70],["silt","Old Sluice",7,46,22,59],
      ["sluice","Culvert",4,22,18,34],["court","Inner Ward",30,20,56,39],
      ["camp","Barracks",63,41,81,56],["tower","East Tower",65,18,81,31],
      ["secret_boot","Cobbler",5,5,17,14],["keep","Gatehouse",35,4,51,13]
    ],[
      ["inn","court",[41,38,45,57]],
      ["inn","silt",[26,60,33,64],[26,50,30,64],[20,50,27,54],[13,58,17,66],[13,63,30,66]],
      ["silt","sluice",[9,32,13,47],[9,37,21,41],[17,37,21,47]],
      ["sluice","court",[17,26,25,30],[21,26,25,37],[22,33,32,37]],
      ["sluice","secret_boot",[8,13,10,23]],
      ["inn","camp",[53,61,69,65],[65,54,69,62],[68,60,79,63],[75,54,79,61]],
      ["camp","tower",[70,30,74,42]],
      ["tower","court",[55,24,66,28],[59,24,63,36],[54,32,63,36]],
      ["court","keep",[41,12,45,21]]
    ]);
  plan.finishes={inn:1,silt:2,court:0,tower:3,secret_boot:1,keep:2};
  plan.bridge={x:41,y:41,w:4,h:13};
  plan.checkpoint={flag:"seen_court",x:43,y:35};
  plan.banners=[[39,57],[47,57],[34,21],[52,21],[68,19],[78,19],[38,5],[48,5]];
  r.hint="Take the east guard key or drain the west culvert. Both lead to the inner ward beyond the bridge.";
  r.hints=[["bk_winch","Through the gatehouse north of the ward. Descend into Customs."],
    ["seen_court","Find the portcullis crank on the west side of the inner ward."],
    ["bk_dry","Go north through the drained culvert, then follow the winding gallery east."],
    ["bk_key","Head north to the east tower, then west into the inner ward."]];
  scene("brief",43,65,9,6,{bk_brief:false});
  r.npcs.push({id:"bk_mel",character:"melvin",name:"Melvin",x:39,y:62,facing:"south",dialogue:script("melvin")},
    {id:"bk_farty",character:"mr-farty-pants",name:"Mr. Farty Pants",x:47,y:62,facing:"south",dialogue:script("host")});
  read("hearth",43,60,"inspect the public hearth","hearth","bk_done");
  read("docket",35,59,"read the watch orders");
  read("arch",37,66,"brush ivy from the stone");
  device("bk_survey",50,59,"desk","copy the smuggler’s map",{message:"Public routes copied into the Journal. Hidden rooms are unmarked."});
  scene("coda",43,66,6,3,{bk_done:true,bk_ending:false});
  read("coda",43,68,"read the coach board","coach","bk_done");

  gate("portcullis",43,40,4,1,"bk_winch","bars","boss");
  gate("north",43,16,4,1,"bk_winch","bars","freight");
  device("bk_winch",34,25,"crank","raise both portcullises",{message:"The drawbridge and the northern stair are open."});
  spring(52,25);
  posts("pillar",[36,32],[50,32],[40,25],[46,25],[38,10],[48,10]);
  posts("vat",[9,49],[19,57],[16,49],[79,44],[79,45],[65,52],[67,22]);
  device("bk_dry",10,55,"lever","drain the moat",{message:"The culvert gurgles. The north passage is dry."});
  read("wet",18,52,"read the sanitation permit");
  gate("moat",11,36,4,4,"bk_dry","water");
  // One bootprint and a pair of suspicious barrels at a dead end.
  for(const x of [8.5,9.5]) breakable("bk_boot_"+Math.floor(x),x,21.5,"barrel");
  read("tag1",8,9,"turn out the boot");
  device("bk_purse",14,10,"chest","open the cobbler’s tin",{bundle:["pub_pretzel","iron_band"],coins:6});
  watch("camp","bk_watch",["grunt",67,47],["swarmer",73,51],["brewhand",75,45]);
  device("bk_key",71,44,"key","take the captain’s key",{when:{bk_watch:true},lockedMessage:"Defeat the watch first.",message:"Captain’s key · East tower open."});
  gate("captain",72,34,4,1,"bk_key","bars","key");
  device("bk_tower",77,22,"chest","raid the guardroom",{bundle:["fresh_foam_refill","pub_pretzel"],coins:8});
  posts("barrel",[7,25],[8,25],[16,31],[69,49],[69,50],[77,28],[78,28],[49,67],[50,67]);
  stairs("Down",43,7,{room:"bk_books",x:43,y:59},{bk_winch:true});
  return finish([32,56,35,58],[51,56,54,58],[32,67,36,70],[50,68,54,70],
    [7,46,9,48],[20,56,22,59],[4,22,7,25],[4,31,7,34],[30,20,33,23],[53,20,56,23],
    [39,28,47,31],[30,37,34,39],[52,37,56,39],[63,41,66,44],[78,53,81,56],
    [65,18,68,20],[78,18,81,20],[65,29,68,31],[78,29,81,31]);
}

function books() {
  const {r,plan,device,gate,posts,stairs,scene,read,watch,spring,fixture,finish}=keep(
    "books","wine",1,"II · Customs",86,70,43,59,[
      ["atrium","Customs",33,52,53,67],["beam","Weighbridge",5,28,26,47],
      ["ink","Registry",60,20,81,35],["stamp","Seal Press",33,23,53,41],
      ["loans","Arrears",61,46,78,59],["loft","Loft",9,9,24,19],
      ["secret_ink","Forgeries",67,4,80,13],["cells","The Cells",33,4,53,14]
    ],[
      ["atrium","stamp",[41,40,45,53]],
      ["atrium","beam",[17,56,34,60],[17,46,21,57],[8,46,12,54],[8,51,21,54]],
      ["beam","loft",[12,18,16,29],[12,21,25,25],[21,21,25,29]],
      ["loft","stamp",[23,13,31,17],[27,13,31,32],[27,28,34,32]],
      ["atrium","loans",[52,54,62,58]],
      ["loans","ink",[71,34,75,47],[64,34,68,44],[64,40,73,44]],
      ["ink","stamp",[52,29,61,33]],
      ["ink","secret_ink",[72,12,74,21]],
      ["stamp","cells",[41,13,45,24]]
    ]);
  plan.finishes={atrium:1,beam:3,stamp:2,ink:1,loans:0,secret_ink:1,loft:1};
  plan.checkpoint={flag:"seen_stamp",x:43,y:37};
  plan.banners=[[36,53],[50,53],[36,24],[50,24],[62,21],[79,21],[12,10],[21,10]];
  r.hint="Match Lot 17’s weight in the west and stamp its records in the east. Visit the central press when both agree.";
  r.hints=[["bk_signed","The press unlocked the cells. Take the north stairs down to the abbey."],
    ["bk_both","Use the central seal press to sign for Lot 17."],
    ["bk_mass","Find the eastern registry past Arrears. Use the stamps in the order of the work."],
    ["bk_order","Recreate Lot 17’s 40 lb reading on the western scales. Interact again with loaded casks to unload."]];
  stairs("Up",43,64,{room:"bk_bawn",x:43,y:10});
  scene("confession",43,58,13,7,{bk_met:false});
  read("confession",47,56,"listen at the speaking pipe","pipe");
  spring(38,56);
  posts("pillar",[35,62],[51,62],[36,27],[50,27],[37,37],[49,37],[36,11],[50,11]);
  plan.scale={flag:"bk_mass",goal:40,units:"lb"};
  r.blocks=[12,19,28,7].map((weight,i)=>({id:"bk_load"+i,x:10,y:33+i*3,dx:1,dy:0,steps:8,weight}));
  r.plates=r.blocks.map(b=>({x:b.x+b.steps,y:b.y,flag:b.id+"_lit",requires:"weight",block:b.id}));
  read("scale",9,30,"inspect Nora’s tally");
  device("bk_beam",22,37,"balance","read weight in pounds",{control:"weigh"});
  device("bk_empty",22,41,"lever","unload the scales",{control:"unload"});
  posts("barrel",[7,45],[7,44],[23,31],[22,31],[11,16],[76,48],[76,49],[62,48]);
  watch("loft","bk_loft",["lobber",12,12],["grunt",19,15]);
  device("bk_tip",20,12,"chest","collect unpaid wages",{when:{bk_loft:true},lockedMessage:"The bailiffs are watching.",bundle:["pub_pretzel","fresh_foam_refill"],coins:12});
  gate("scales",14,26,4,1,"bk_mass","bars","iron");
  gate("counter",23,26,4,1,"bk_mass","bars","iron");
  watch("loans","bk_dismissed",["shambler",70,53],["grunt",73,50],["brewhand",65,50]);
  for(const x of [66,73])gate("arrears"+x,x,38,4,1,"bk_dismissed","bars","wood");
  read("clock",69,31,"compare the three times");
  plan.sequence={flag:"bk_order",prefix:"bk_hour_",order:["7","9","8"],
    response:"The seal takes the ink.",miss:"Blotted. Start again. Read the journal by the south wall.",
    hint:"At the registry, stamp release at 7, dispatch at 9, then return at 8.",
    solved:"The east die clicks into place.",sealed:"Stamped and witnessed."};
  for(const [i,hour] of ["8","7","9"].entries())
    device("bk_hour_"+hour,65+i*5,25,"stamp","stamp "+hour+" o’clock",{control:"sequence",symbol:hour,label:hour});
  read("seal",78,31,"compare signatures");
  device("bk_panel",77,22,"hint","tug the ink-stained ribbon",{message:"A bookcase slides to the north."});
  gate("library",73,16,2,1,"bk_panel","crack");
  read("tag2",70,7,"inspect the complaints book");
  device("bk_pen",77,9,"chest","open the registrar’s drawer",{bundle:["pub_pretzel","oak_stave"],coins:9});
  gate("press",43,45,4,1,"bk_both","bars","boss");
  r.rules.push({flag:"bk_both",when:{bk_order:true,bk_mass:true},message:"Both dies are set. Return to the seal press in the middle."});
  // The east and west galleries reach the press independently. Its own
  // interlock checks both dies, even if Jim took an upstairs shortcut.
  device("bk_signed",43,30,"seal","sign for Lot 17",{when:{bk_both:true},lockedMessage:"Two dies required. West scales and east registry.",message:"Received in person · Jim McCladder. The cells open north."});
  gate("cells",43,19,4,1,"bk_signed","bars","boss");
  fixture("engraving",43,35);
  read("ghost",37,7,"read a claim for damages");
  stairs("Down",43,7,{room:"bk_abbey",x:40,y:57},{bk_signed:true});
  return finish([33,52,36,54],[50,52,53,54],[5,28,8,31],[23,44,26,47],
    [33,23,36,26],[50,23,53,26],[33,38,36,41],[50,38,53,41],[60,20,63,23],[78,20,81,22],
    [61,46,64,48],[75,56,78,59],[33,4,36,7],[50,4,53,7]);
}

function abbey() {
  const {r,plan,device,gate,posts,stairs,scene,read,watch,spring,fixture,vent,finish}=keep(
    "abbey","tide",2,"III · Drowned Abbey",80,66,40,57,[
      ["font","Font",31,50,49,64],["wash","Pump House",5,34,25,56],
      ["wheel","Mill",7,11,25,25],["nave","Nave",30,25,50,43],
      ["aisle","Cloister",57,30,75,51],["trial","Trial Stamp",55,9,74,22],
      ["secret_choir","Choir",59,55,73,63],["spire","Spire",32,3,48,15]
    ],[
      ["font","wash",[19,54,32,58],[18,50,22,57]],
      ["wash","wheel",[10,24,14,35],[10,27,23,31],[19,24,23,35]],
      ["wheel","nave",[24,17,30,21],[27,17,31,34],[27,30,32,34]],
      ["font","nave",[38,42,42,51]],
      ["nave","aisle",[49,36,58,40]],
      ["aisle","trial",[65,21,69,31],[57,24,68,28],[57,21,61,28]],
      ["aisle","secret_choir",[67,50,70,56]],
      ["trial","spire",[47,10,56,14]],
      ["nave","spire",[38,14,42,26]]
    ]);
  plan.finishes={font:1,nave:0,trial:3,aisle:2,secret_choir:1};
  plan.banners=[[34,51],[46,51],[32,26],[48,26],[58,10],[71,10]];
  plan.checkpoint={flag:"seen_wheel",x:20,y:21};
  plan.finalCheckpoint={flag:"bk_crossed",rect:[57,30,75,51],when:{bk_drain:true},x:59,y:38};
  r.hint="West to the pumps. Follow the live pipes and feed the mill. Release its brake to drain the nave.";
  r.hints=[["bk_trial","The spire is open west of the trial stamp. Climb to Blackthorn’s hall."],
    ["bk_drain","Cross the dry nave east. Reach the trial stamp north of the cloister. Lure a strike onto the brass ring."],
    ["bk_flow","The mill is turning. Release its brake in the northwest."]];
  stairs("Up",40,61,{room:"bk_books",x:43,y:11});
  spring(35,55);
  read("recipe",45,55,"compare the two recipes");
  read("drain",21,51,"read the pump schematic");
  plan.circuit={flag:"bk_flow",nodes:["bk_a","bk_b","bk_c"],initial:{bk_a:false,bk_b:true,bk_c:false},
    goal:{bk_a:true,bk_b:false,bk_c:true}};
  for(const [key,x,y,label,ports] of [
    ["bk_a",10,49,"A",["west drain","east feed"]],["bk_b",20,45,"B",["north header","waste"]],
    ["bk_c",16,38,"C",["east sump","west mill"]]])
    device(key,x,y,"valve","turn valve "+label,{control:"valve",label,ports});
  plan.pipes=[
    [[],[[10,55],[10,49]]],[[0],[[10,49],[6,49]]],
    [[1],[[10,49],[20,49],[20,45]]],[[1,1],[[20,45],[24,45]]],
    [[1,0],[[20,45],[20,38],[16,38]]],[[1,0,0],[[16,38],[16,35],[24,35]]],
    [[1,0,1],[[16,38],[12,38],[12,18],[15,18]]]
  ];
  device("bk_reset",7,43,"lever","reset the pipes",{control:"reset"});
  fixture("wheel",15,17,"bk_flow",{size:7});
  r.barriers.push({kind:"mill",x:15,y:17,w:5,h:5});
  device("bk_drain",21,16,"crank","release the mill brake",{when:{bk_flow:true},lockedMessage:"No flow. Check the three valves south of here.",message:"Water rushes out of the nave. The cloister lies east."});
  for(const [x,y,t] of [[12,32,0],[21,32,95],[17,29,50]]) vent(x,y,"bk_flow",t);
  gate("pool",40,34,20,18,"bk_drain","water");
  gate("spire",40,20,4,1,"bk_trial","bars","boss");
  gate("return",52,12,1,4,"bk_trial");
  watch("nave","bk_choir",["grunt",35,29,{requires:"bk_drain"}],["brewhand",42,37,{requires:"bk_drain"}],
    ["lobber",47,30,{requires:"bk_drain"}]);
  gate("abbey_guard",54,38,1,4,"bk_choir");
  posts("pillar",[33,28],[47,40],[33,40],[47,28],[34,12],[46,12]);
  posts("barrel",[9,14],[9,15],[22,23],[23,23],[7,53],[8,53],[70,57]);
  // Two offset lanes with a shelter between them. A longer outside loop
  // leads to a permanent shutoff and a concealed stair under the organ.
  for(const [y,offset] of [[40,0],[35,94]]) plan.carts.push({x:58,end:69,y,period:190,offset,off:"bk_stop"});
  device("bk_stop",72.5,47,"lever","stop the pendulums",{message:"The rails fall silent. A stair unfolds to the south."});
  gate("choir",68.5,53,3,1,"bk_stop","bars","secret");
  read("tag3",63,58,"read the blue-stitched ticket");
  device("bk_cache",70,60,"chest","open the choir box",{bundle:["pub_pretzel","fresh_foam_refill"],coins:17});
  read("charge",65,32,"inspect the stamping instructions");
  plan.trial={rect:[55,9,74,22],disc:[64,15],flag:"bk_trial"};
  r.rules.push({flag:"bk_spire",when:{bk_trial:true},message:"The seal cracks! Follow the west passage to the spire."});
  scene("warning",40,10,12,9,{bk_warning:false,bk_trial:true});
  stairs("Up to hall",40,6,{room:"bk_high",x:20,y:41},{bk_trial:true});
  return finish([31,59,34,64],[46,59,49,64],[5,34,9,38],[22,52,25,54],
    [7,11,10,14],[22,11,25,14],[57,43,63,51],[63,43,68,45],[70,30,71,43],
    [55,9,58,10],[71,9,74,12],[71,19,74,22],[32,3,35,6],[45,3,48,6]);
}

function highHall() {
  const {r,plan,device,gate,posts,stairs,scene,read,group,spring,finish}=keep(
    "high","gold",1,"IV · The High Hall",40,48,20,41,[
      ["ante","Antechamber",11,35,29,46],["bench","The Bench",10,16,30,28],
      ["private","Private Bar",10,3,30,11]
    ],[
      ["ante","bench",[18,27,22,36]],["bench","private",[18,10,22,17]],
      ["ante","private",[28,38,36,42],[33,6,37,42],[29,6,35,10]]
    ]);
  plan.finishes={ante:1,bench:3,private:1};
  plan.banners=[[13,36],[27,36],[12,17],[28,17],[13,4],[27,4]];
  r.hint="Defeat Malachy. Draw his stamp onto each glowing ring when he shields himself. Take the First Pour from the private bar.";
  r.hints=[["bk_fell","Take the First Pour from the cask in the private bar north of the hall."]];
  stairs("Down",20,44,{room:"bk_abbey",x:40,y:11});
  spring(15,39);
  read("last",25,39,"listen to Fergus");
  scene("challenge",20,33,4,3,{bk_challenge:false});
  gate("audience",20,30,4,1,"bk_challenge","bars","freight");
  // A cancelled introduction must remain replayable without leaving the floor.
  read("challenge",21.5,32,"answer Blackthorn","pipe");
  r.interactables.at(-1).hideWhen="bk_challenge";
  r.blackthorn={view:[20,22],arena:[10,16,30,28],discs:[[14,22],[26,22]]};
  group("bench",["guardian",20,19,{id:"malachy",boss:"blackthorn",hp:36,noDrops:true,
    targetZones:[r.blackthorn.arena],requires:"bk_challenge"}]);
  r.bossReward={id:"malachy",flag:"bk_fell",message:"The Hollow Order yields. Claim the First Pour at the north bar."};
  gate("vault",20,13,4,1,"bk_fell","bars","boss");
  gate("escape",35,31,4,1,"bk_first","bars","iron");
  read("bottle",20,6,"take the First Pour","first","bk_first");
  device("bk_lift",26,7,"lift","ride to the public hearth",{when:{bk_first:true},lockedMessage:"Take the First Pour from the cask first.",to:{room:"bk_bawn",x:43,y:63}});
  device("bk_till",14,7,"chest","empty the private till",{bundle:["cellar_apron"],coins:40});
  posts("vat",[12,9],[28,9],[13,43],[27,43]);
  return finish([10,3,12,5],[28,3,30,5],[11,35,13,37],[27,35,29,37]);
}

export const blackthorn={
  id,label:"Blackthorn Keep",start:"bk_bawn",rooms:[bawn(),books(),abbey(),highHall()],
  initial:{mug_tier:3,bk_b:true},kit:{pub_pretzel:3,hops:3,water:3}
};
