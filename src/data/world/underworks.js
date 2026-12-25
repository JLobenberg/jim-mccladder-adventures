import {freightFloor} from "./freightFloor.js";

function receiving() {
  const {r,finish,fixture,device,gate,group,posts,vent,breakable,stairs}=freightFloor(
    1,"I · Receiving Halls",96,80,48,74,[
      ["entry","Entrance",37,59,59,78],["guard","Guardroom",7,51,29,70],
      ["supply","Niche",3,72,14,78],["office","Survey",67,52,89,69],
      ["lift","Freight Lift",33,34,63,55],["casks","Cask Hall",5,15,30,44],
      ["gears","Gearworks",66,13,92,45],["twin","Twin Gate",34,7,62,31],
      ["secret_store","Store",5,3,20,12],["stairs","Stairs",66,3,82,10]
    ],[
      ["entry","lift",[45,54,51,60]],["entry","guard",[28,60,38,65]],
      ["entry","office",[58,59,68,64]],["guard","supply",[9,69,13,73]],
      ["lift","casks",[29,37,34,43]],["lift","gears",[62,37,70,43]],
      ["lift","twin",[44,30,52,35]],["casks","twin",[29,25,35,30]],
      ["gears","twin",[61,24,67,29]],["casks","secret_store",[12,11,15,16]],
      ["twin","stairs",[61,7,67,10]]
    ]);
  r.plan.finishes={office:1,guard:3,casks:1,secret_store:1,lift:0};
  r.plan.checkpoint={flag:"seen_lift",x:48,y:51};
  r.hint="Recover the Warden’s Seal below and start the Great Freight Lift. The survey office lies east of the entrance.";
  r.hints=[["uw_seal","Bring the Warden’s Seal to the pedestal south of the lift."],
    ["uw_twin","The counterweights have risen. Take the northeast stairs."],
    ["uw_lift_seen","The Warden keeps the seal below. Match the two emblems on the north gate."]];
  group("entry",["grunt",45,68,{sight:5}],["grunt",51,65,{sight:5}],["swarmer",43,62,{sight:5}],["swarmer",53,62,{sight:5}]);
  breakable("uw_snack",40,69,"barrel","pub_pretzel");
  for(const x of [55,56,57]) breakable("uw_stack_"+x,x,66,"barrel");
  posts("barrel",[39,72],[40,72],[56,76],[57,75],[54,65]);
  posts("pillar",...[14,22].flatMap(x=>[56,61,66].map(y=>[x,y])));
  posts("barrel",[9,54],[10,54],[25,67],[25,68],[10,63]);
  group("guard",["grunt",24,59],["grunt",19,64],["brewhand",17,57],["shambler",10,60]);
  device("uw_keeper",12,55,"key","take the Keeper’s Key",{item:"uw_keeper_key"});
  gate("supply",11,71,4,1,"uw_keeper");
  device("uw_rations",6,75,"chest","open the keeper’s stores",{bundle:["pub_pretzel","fresh_foam_refill","iron_band"],coins:5});
  fixture("desk",18,53.5);
  fixture("desk",82,63.5);
  posts("barrel",[69,54],[70,54],[85,65],[86,65]);
  for(const x of [75,76,77]) breakable("uw_docs_"+x,x+.5,59.5);
  device("uw_survey",83,55,"desk","read the survey",{message:"Dungeon Survey · Floor plans added to the Journal."});
  device("uw_memo",72,66,"note","read the docket",{message:"Replacement Wardens must present the previous Warden’s seal. Previous Wardens must be deceased."});
  fixture("lift",48,43,"uw_complete");
  r.barriers.push({x:48,y:43,w:8,h:8,kind:"lift"});
  posts("pillar",[42,38],[54,38],[42,48],[54,48]);
  device("uw_complete",48,49,"socket","inspect the freight lift",{when:{uw_seal:true},inspect:"uw_lift_seen",
    lockedMessage:"The lift is missing its brass seal. The Warden keeps it below.",
    message:"The seal fits. Great Freight Lift online! Underworks complete · Explore freely."});
  group("casks",["grunt",18,38],["swarmer",21,34],["brewhand",14,36],
    ["grunt",10,22],["swarmer",21,20]);
  for(const x of [7,9,11,19,21,23]) posts("vat",[x,40],[x,17]);
  posts("pillar",[15,22],[15,25],[15,28],[23,30],[9,30]);
  for(const x of [25,26,27]) breakable("uw_hook_"+x,x+.5,21.5,"barrel");
  device("uw_hook",26.5,19,"hook","pull the Hook lever",{message:"A chain rattles in the distance."},{revealWhen:"uw_hook_access"});
  for(const x of [25,26,27]) r.rules.push({flag:"uw_hook_access",when:{["uw_hook_"+x]:true},message:"A brass hook glints behind the casks."});
  fixture("chain",26.5,20,"uw_hook");
  gate("store",13.5,14,3,1,"uw_crack","crack");
  r.targets.push({id:"uw_crack",x:13.5,y:14,hp:1,radius:.85,breakFlag:"uw_crack"});
  r.interactables.push({id:"uw_crack",x:13.5,y:14.5,w:3,d:1,prompt:"pry the cracked stones",hideWhen:"uw_crack",device:{flag:"uw_crack"}});
  device("uw_stash",9,7,"chest","open the private store",{bundle:["oak_stave"],coins:9});
  device("uw_note",16,6,"note","inspect the ledger",{message:"Stocktake, Thursday. One missing wall. Nobody’s come forward."});
  r.blocks=[{id:"uw_cask",x:70,y:30,dx:1,dy:0,steps:4}];
  r.plates=[{x:74,y:30,requires:"block",flag:"uw_plate"}];
  gate("partition",77.5,25,1,4,"uw_plate");
  device("uw_wheel",84,22,"wheel","turn the Wheel lever",{message:"The eastern counterweight drops."});
  group("gears",["grunt",71,36],["grunt",69,21],["swarmer",74,19],["swarmer",74,34],["lobber",86,29,{requires:"uw_plate"}]);
  posts("vat",[82,36],[86,36],[89,16],[71,16]);
  vent(86,34,"uw_wheel");
  fixture("wheel",85,39,"uw_wheel",{size:5});
  posts("pillar",...[40,56].flatMap(x=>[18,23,28].map(y=>[x,y])));
  gate("twin",48,14,6,1,"uw_twin");
  fixture("weight",37,18,"uw_hook");fixture("weight",59,18,"uw_wheel");
  fixture("hook",43,16,"uw_hook");fixture("wheel",53,16,"uw_wheel");
  r.rules.push({flag:"uw_twin",when:{uw_hook:true,uw_wheel:true},message:"Two chains sing. The Twin Gate rises."});
  stairs("Down",76,6,{room:"uw_2",x:56,y:79},{uw_twin:true});
  return finish([37,71,47,72],[51,71,59,72],[48,67,54,68],[38,60,41,62],
    [16,53,21,54],[16,62,20,63],[71,54,72,58],[67,57,70,58],[80,63,85,64],
    [74,52,75,60],[78,59,89,60],[24,15,25,22],[28,15,30,22],[6,28,12,29],
    [20,28,27,29],[77,13,78,23],[77,27,78,45],[89,39,92,45],
    [34,13,45,15],[51,13,62,15],[35,34,40,36],[57,53,63,55]);
}

function pressure() {
  const {r,plan,finish,fixture,device,gate,group,posts,vent,stairs,breakable}=freightFloor(
    2,"II · Pressure Works",112,88,56,79,[
      ["arrival","Stairs",45,70,67,86],["basin","Reservoir",34,31,78,67],
      ["pumps","Pumps",5,53,29,79],["vault","Vault",5,29,29,49],
      ["wheel","Wheel",7,5,30,25],["foundry","Foundry",82,52,107,79],
      ["traps","Gallery",83,28,106,48],["scales","Scales",81,5,107,24],
      ["regulator","Regulator",36,5,75,27],["secret_drain","Sump",30,26,34,34]
    ],[
      ["arrival","basin",[52,66,60,71]],["basin","pumps",[28,58,35,64]],
      ["pumps","vault",[8,48,13,54]],["vault","wheel",[21,24,26,30]],
      ["vault","basin",[28,37,35,41]],["vault","secret_drain",[28,30,31,33]],
      ["basin","foundry",[77,58,83,64]],["foundry","traps",[92,47,98,53]],
      ["traps","scales",[92,23,98,29]],["traps","basin",[77,36,84,40]],
      ["basin","regulator",[53,26,59,32]],["scales","regulator",[74,14,82,18]]
    ]);
  plan.finishes={basin:2,vault:2,foundry:0,regulator:3,scales:1};
  plan.checkpoint={flag:"uw_approach",x:56,y:32,rect:[53,25,59,32],requires:"uw_pressure"};
  r.hint="Restore the regulator. Follow the west pipes and inspect the east freight scales.";
  r.hints=[["uw_regulator","Use the Regulator Key at the lower lift."],["uw_pressure","The regulator is open. Face the Shift Foreman."],
    ["uw_drain","The water has receded. Balance the freight scales in the northeast."],
    ["uw_feed","The wheel is turning. Find the drain crank."],["uw_balance","Freight balanced. Route the supply to the northwest wheel."]];
  stairs("Up",56,84,{room:"uw_1",x:72,y:6});
  r.pickups.push({id:"uw_snack2",kind:"pub_pretzel",x:56,y:76});
  gate("pool",56,48,28,18,"uw_drain","water");
  fixture("bridge",56,48,"uw_drain");
  device("uw_pool_chest",61,47,"chest","open the sunken chest",{when:{uw_drain:true},bundle:["pub_pretzel","iron_band"],coins:8});
  fixture("wheel",46,35,"uw_feed",{size:5});
  posts("vat",[66,35],[38,47],[74,47]);
  group("basin",["swarmer",39,56],["swarmer",40,61],["grunt",37,59],["brewhand",73,59],["shambler",74,55]);
  gate("regulator",56,29,6,1,"uw_pressure");
  fixture("wheel",52,30,"uw_drain");fixture("balance",60,30,"uw_balance");
  r.rules.push({flag:"uw_pressure",when:{uw_drain:true,uw_balance:true},message:"The regulator gate slides open."});
  // Each outlet has its own path and downstream pressure condition.
  plan.circuit={flag:"uw_feed",nodes:["uw_a","uw_b","uw_c"],initial:{uw_a:false,uw_b:true,uw_c:false},
    goal:{uw_a:true,uw_b:false,uw_c:true}};
  for(const [key,x,y,label,ports] of [
    ["uw_a",10,68,"A",["return tank","east pipe"]],
    ["uw_b",23,65,"B",["upper pipe","overflow vent"]],
    ["uw_c",16,57,"C",["reservoir","waterwheel"]]])
    device(key,x,y,"valve","turn valve "+label,{control:"valve",label,ports});
  plan.pipes=[
    [[],[[10,77],[10,68]]],[[0],[[10,68],[6,68],[6,72]]],
    [[1],[[10,68],[23,68],[23,65]]],[[1,1],[[23,65],[27,65],[27,70]]],
    [[1,0],[[23,65],[23,60],[16,60],[16,57]]],
    [[1,0,0],[[16,57],[16,55],[28,55]]],
    [[1,0,1],[[16,57],[10,57],[10,37],[23,37],[23,14],[18,14]]]
  ];
  posts("vat",[6.5,72],[19,72],[21,72]);
  r.barriers.push({kind:"mill",x:18,y:14,w:5,h:5},{kind:"mill",x:46,y:35,w:3.5,h:3.5});
  device("uw_diagram",8,58,"note","read pump diagram",{message:"Blue runs under pressure. Brass returns to the tank. Trace the live pipe from the south inlet to the wheel."});
  device("uw_reset",26,62,"lever","reset the valves",{control:"reset"});
  group("pumps",["grunt",24,57],["shambler",14,69],["swarmer",10,62]);
  gate("vault",17,39,14,12,"uw_drain","water");
  gate("sump",29.5,31.5,1,3,"uw_drain","bars");
  gate("link",31,39,2,4,"uw_drain","water");
  fixture("stairs",17,35,"uw_drain");
  device("uw_vault",16,41,"chest","inspect the vault",{when:{uw_drain:true},bundle:["fresh_foam_refill","oak_stave"],coins:6});
  device("uw_sump",32,29,"chest","open maintenance box",{bundle:["pub_pretzel"],coins:10});
  group("vault",["swarmer",8,43],["swarmer",26,39],["shambler",21,31]);
  group("wheel",["brewhand",22,19],["grunt",15,12],["swarmer",12,18]);
  fixture("wheel",18,14,"uw_feed",{size:7});
  device("uw_drain",24,19,"lever","turn drain crank",{when:{uw_feed:true},lockedMessage:"No pressure. The wheel needs a supply.",message:"The vault and reservoir drain. A passage opens between them."});
  posts("barrel",[6,32],[7,32],[26,47],[20,8],[26,20]);
  posts("vat",[88,60],[100,62],[94,72]);
  posts("pillar",[97,62],[94,56]);
  breakable("uw_foundry_1",85,64);breakable("uw_foundry_2",101,74,"crate","hops");
  group("foundry",["grunt",86,58],["swarmer",88,65],["brewhand",96,64],
    ["lobber",102,62],["grunt",93,55],["swarmer",101,72]);
  for(const [x,y] of [[90,62],[95,62],[98,69],[90,69]]) vent(x,y,"uw_foundry_off",x*13);
  device("uw_foundry_off",100,54,"lever","isolate foundry vents",{message:"The foundry falls quiet."});
  const jet=(x,y,offset)=>vent(x,y,"uw_trap_off",offset,{period:192,delay:48,life:36});
  jet(95,46,0);
  for(const x of [92,95,98]) {jet(x,42,0);jet(x,39,96);}
  for(const y of [35,32]) plan.carts.push({x:89,end:101,y,period:192,offset:y===35?0:96,off:"uw_trap_off"});
  device("uw_trap_off",88,31,"lever","stop the carriages",{message:"Rails locked. The western bypass opens."});
  gate("bypass",80,38,1,4,"uw_trap_off");
  gate("freight",79,16,1,4,"uw_balance");
  gate("east_regulator",75.5,16,1,4,"uw_pressure");
  plan.checkpoint.alternate={rect:[74,14,77,18],x:76.5,y:16};
  plan.scale={flag:"uw_balance",goal:5};
  r.blocks=[1,2,3,6].map((weight,i)=>({id:"uw_load_"+i,weight,x:86,y:9+i*3,dx:1,dy:0,steps:7}));
  r.plates=r.blocks.map(b=>({x:b.x+b.steps,y:b.y,requires:"weight",block:b.id}));
  device("uw_weigh",97,13,"balance","check the scales",{control:"weigh"});
  device("uw_unload",85,21,"lever","return cargo to start",{control:"unload"});
  device("uw_invoice",98,20,"note","read freight manifest",{message:"Five measures to the lift. Anything heavier is to be entered in the accident book."});
  posts("pillar",[44,11],[66,11],[44,21],[66,21]);
  device("uw_foreman_cache",63,24,"chest","open shift supplies",{bundle:["pub_pretzel","iron_band"]});
  r.pickups.push({id:"uw_regulator_snack",kind:"pub_pretzel",x:56,y:31});
  group("regulator",["brewhand",56,16,{id:"uw_foreman",hp:18,boss:"foreman",sight:17}]);
  for(const x of [49,63]) vent(x,16,"uw_regulator",x*12,{guardian:"uw_foreman"});
  r.bossReward={id:"uw_foreman",flag:"uw_regulator",item:"uw_regulator_key",name:"Shift Foreman"};
  stairs("Down",56,8,{room:"uw_3",x:40,y:57},{uw_regulator:true},"The Foreman has the Regulator Key.");
  return finish([46,70,51,73],[61,70,66,73],[34,31,40,34],[72,31,78,34],[36,5,43,11],[68,5,75,11],
    [36,22,43,27],[69,22,75,27],[5,75,14,79],[18,74,29,79],[25,5,30,10],[7,21,14,25],
    [82,52,88,56],[103,72,107,79],[82,68,89,70],[96,56,100,57],[83,28,86,35],[104,41,106,48],[83,41,91,43],[99,41,106,43],[83,45,93,48],[97,45,106,48],[83,38,91,40],[99,38,106,40],
    [81,5,84,10],[103,5,107,10],[81,22,87,24]);
}

function domain() {
  const {r,plan,finish,fixture,device,gate,group,posts,vent,stairs,breakable}=freightFloor(
    3,"III · Warden’s Domain",80,64,40,57,[
      ["landing","Lift",31,54,49,63],["procession","Procession",23,39,57,53],
      ["oath","Sequence",24,23,56,37],["west","West bank",4,27,20,50],
      ["east","East bank",60,27,76,50],["warden","Warden’s Vault",16,4,64,21],
      ["hoist","Hoist",36,1,44,4]
    ],[
      ["landing","procession",[37,52,43,55]],["procession","oath",[36,36,44,40]],
      ["procession","west",[19,45,24,49]],["procession","east",[56,45,61,49]],
      ["west","oath",[19,31,25,36]],["east","oath",[55,31,61,36]],
      ["oath","warden",[37,20,43,24]],["warden","hoist",[37,3,43,5]]
    ]);
  plan.finishes={procession:3,west:0,east:0,warden:3};
  r.pressure=true;
  plan.checkpoint={flag:"uw_threshold",x:40,y:24.5,rect:[37,20,43,25],requires:"uw_oath"};
  r.hint="Unseal the Warden’s Vault. Side galleries control the steam banks.";
  r.hints=[["uw_seal","Take the emergency hoist behind the throne to the Great Freight Lift."],
    ["uw_oath","The Warden’s Vault is open. Recover the seal."]];
  stairs("Up",40,61,{room:"uw_2",x:56,y:11});
  r.pickups.push({id:"uw_last_snack",kind:"pub_pretzel",x:40,y:56});
  device("uw_plaque",35,57,"note","read maintenance plaque",{message:"Load the goods. Secure the load. Raise the platform. Announce its arrival."});
  plan.sequence={flag:"uw_oath",order:["cask","hook","wheel","bell"],prefix:"oath_",
    hint:"Look back at the four freight scenes in Processional Hall, starting at the lift."};
  for(const [symbol,x,y] of [["cask",29,51],["hook",49,48],["wheel",29,45],["bell",49,42]]) {
    fixture(symbol,x,y,null,{scene:true});
    r.barriers.push({kind:"relief",x,y,w:2,h:1});
  }
  for(const [symbol,x,y] of [["bell",30,28],["wheel",49,28],["cask",30,34],["hook",49,34]])
    device("oath_"+symbol,x,y,symbol,"press the "+symbol,{control:"sequence",symbol});
  gate("oath",40,22,6,1,"uw_oath");
  fixture("sockets",40,22.5,"uw_oath_step");
  posts("pillar",...[33,46].flatMap(x=>[41,46,51].map(y=>[x,y])),[30,10],[50,10],[30,16],[50,16]);
  group("procession",["grunt",36,50,{sight:5}],["grunt",44,50,{sight:5}],
    ["shambler",37,42],["shambler",43,42],["brewhand",40,40]);
  group("west",["brewhand",13,34],["swarmer",14,43],["swarmer",9,42]);
  group("east",["lobber",67,33],["grunt",70,42],["grunt",63,43]);
  posts("pillar",[65,37],[71,37]);
  vent(11,39,"uw_west");vent(14,39,"uw_west",85);
  breakable("uw_maintenance",68.5,31.5);
  for(const [id,x] of [["west",12],["east",68.5]]) {
    device("uw_"+id,x,29,"lever","isolate "+id+" steam",{message:"A row of steam outlets falls silent."},
      id==="east"?{revealWhen:"uw_maintenance"}:{});
    for(const y of [8,12,16]) vent(id==="west"?25:55,y,"uw_"+id,y*17,{guardian:"uw_warden",half:y!==12});
  }
  device("uw_supplies",72,33,"chest","open emergency supplies",{bundle:["pub_pretzel","fresh_foam_refill"]});
  for(const x of [20,60]) {
    fixture("weight",x,14,"uw_seal");
    posts("pillar",[x,12]);
  }
  group("warden",["guardian",40,11,{id:"uw_warden",boss:"warden",hp:22,sight:14}]);
  r.bossReward={id:"uw_warden",flag:"uw_seal",item:"uw_warden_seal",name:"Freight Warden"};
  device("uw_reward",49,7,"chest","open the Warden’s coffer",{when:{uw_seal:true},item:"cellar_apron"});
  device("uw_hoist",40,2.5,"lift","ride the emergency hoist",{when:{uw_seal:true},to:{room:"uw_1",x:48,y:51},lockedMessage:"The seal powers this hoist."});
  fixture("seal",40,16,"uw_seal",{size:4});
  return finish([16,4,22,9],[58,4,64,9],[16,17,23,21],[57,17,64,21],
    [4,27,9,32],[4,38,9,40],[16,38,20,40],[67,27,68,32],[69,27,70,32],
    [60,40,65,41],[71,27,76,32],[24,33,27,37],[53,33,56,37]);
}

const rooms=[receiving(),pressure(),domain()];
export const underworks={id:"dungeon-crawl-v2",label:"Dungeon Crawl V2 · Forgotten Underworks",
  start:rooms[0].id,rooms,initial:{mug_tier:3,uw_b:true,lesson_heal:-1},
  kit:{pub_pretzel:3,water:3,hops:3}};
