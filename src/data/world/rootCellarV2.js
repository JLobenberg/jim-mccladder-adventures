import {placeDispatch} from "./rootCellar.js";
import { freightFloor } from "./freightFloor.js";

// Landing points are outside the matching exit zones in cellarRoutes.js.
export const cellarAnchors = {
  woods: [7, 61], hall: [41, 62], survey: [42, 79], pumps: [41, 41],
  stores: [17, 35], vats: [70, 62], settling: [68, 38], vault: [80, 17],
  dock: [94, 12], hoist: [80, 7]
};

function cellar() {
  const {r, plan, posts, fixture, device, gate, finish, breakable, vent} = freightFloor(
    2, "Root Cellar V2", 104, 88, ...cellarAnchors.woods, [
      ["entry","Entrance Hall",28,52,56,71], ["office","Survey Office",32,73,53,86],
      ["stores","Bonded Stores",4,24,26,48], ["pumps","Pump House",30,24,56,48],
      ["vats","Vat Floor",60,51,100,81], ["settling","Settling Chamber",60,25,97,47],
      ["vault","Deep Vault",62,3,98,22], ["secret_cache","Wall Cache",12,13,23,20]
    ], [
      ["entry","entry",[3,57,14,65],[12,59,20,63],[17,55,21,63],[18,55,30,59]],
      ["entry","office",[39,69,44,75]],
      ["entry","pumps",[37,46,42,54],[40,48,47,52],[44,46,48,52]],
      ["pumps","stores",[24,33,32,38]], ["stores","secret_cache",[16,19,19,25]],
      ["entry","vats",[54,60,59,65],[56,62,63,67]],
      ["vats","settling",[83,45,88,54],[78,47,86,50],[77,48,81,53]],
      ["settling","pumps",[54,33,62,37]],
      ["settling","vault",[77,20,83,27]],
      ["vault","vault",[96,10,102,15]]
    ]);
  r.id = "dev_root_cellar_v2";
  r.dungeon = {id:"dry_root", style:"cellar", completion:"root_done"};
  plan.rootV2 = true;
  plan.title = r.name;
  plan.compactLabels = true;
  plan.finishes = {entry:3, office:1, stores:1, pumps:0, settling:3, vault:0};
  for (const area of [...plan.chambers,...plan.passages]) area.visit = "rc2_"+area.visit;
  const [x,y] = cellarAnchors.settling;
  plan.checkpoint = {flag:"rc2_seen_settling", x, y};

  // The survey, key pocket and unique loot share the legacy receipts.
  plan.survey = "root_survey";
  plan.solidCover = true;
  r.hint = "The east sluice is flooded. Look for the vent in the western Pump House. The office lies south.";
  r.hints = [
    ["dock_trail","North hoist to the Woods · East to the Receiving Dock."],
    ["nell_ledger","The east freight gate leads to the Receiving Dock."],
    ["root_done","Ledger northwest · Apron northeast · Hoist north to the Woods."],
    ["rc2_at_vault","Step off the marked vents. The Guardian alternates rows and columns under pressure."],
    ["root_guardian_key","Take the Guardian Key to the north lock."],
    ["root_settled","Something brass glints in the drained settling tank."],
    ["rc2_weight","The cask has raised the return handle by the north pipe."],
    ["root_waves","Look for the reinforced cask on the west rail in Settling."],
    ["root_drain","The east sluice is dry. Cross to the Vat Floor and clear both crews."],
    ["rc2_feed","The wheel turns. The eastern drain crank is ready."],
    ["root_air","Trace the blue pipe to the wheel. Turn the brass valves to redirect the flow."],
    ["rc2_exposed","The western vent lever is exposed."],
    ["root_survey","Six chalk strokes mark the vault. The west vent controls the flooded route east."]
  ];
  r.props.push({id:"rock-small-a",art:"stump-with-key",x:35,y:60});
  r.interactables.push({id:"root_key",x:35,y:60,w:1.5,d:1,prompt:"search the keeper’s stump",
    device:{flag:"root_key",item:"root_stores_key",message:"Keeper’s Brass Key · Bonded Stores west of the pumps."}});
  device("root_survey",46,77,"desk","study the cellar survey",
    {set:{nell_marks:true},message:"Six chalk strokes beside Nell’s ledger. Cellar survey copied."});
  gate("stores_lock",28,35.5,1,5,"root_key");
  fixture("inscription",29,32,null,{label:"BONDED STORES"});
  gate("rc2_shutter",58,35,1,4,"root_return");
  device("root_return",63,32,"lever","unbar the pump passage",
    {when:{root_waves:true},message:"West passage open to the Pump House."});

  // Break or pry both staves in front of the recessed vent.
  for(const x of [32,33]) breakable("rc2_cover_"+x,x,30,"barrel","roll");
  r.rules.push({flag:"rc2_exposed",when:{rc2_cover_32:true,rc2_cover_33:true},message:"A vent handle behind the casks."});
  device("root_air",32.5,28.5,"lever","vent the western pipe",
    {when:{rc2_exposed:true},message:"Air escapes. The first valve has pressure."},{revealWhen:"rc2_exposed"});
  fixture("inscription",33,27,null,{label:"VENT"});
  fixture("inscription",52,30,null,{label:"DRAIN"});
  plan.circuit={solvedBy:"root_drain",flag:"rc2_feed",nodes:["root_air","rc2_a","rc2_b"],
    initial:{rc2_a:false,rc2_b:false},goal:{root_air:true,rc2_a:true,rc2_b:true}};
  for(const [id,x,label,ports] of [
    ["rc2_a",39,"A",["west tank","east pipe"]],["rc2_b",47,"B",["east tank","wheel"]]
  ]) device(id,x,40,"valve","turn valve "+label,
    {control:"valve",label,ports,when:{root_air:true},lockedMessage:"Vent the west pipe first."});
  posts("vat",[39,44],[47,44]);
  plan.pipes=[
    [[1],[[32.5,28.5],[36,28.5],[36,38],[39,38],[39,40]]],
    [[1,0],[[39,40],[39,44]]],[[1,1],[[39,40],[47,40]]],
    [[1,1,0],[[47,40],[47,44]]],[[1,1,1],[[47,40],[47,34],[43,34],[43,32]]]
  ];
  device("root_drain",52,32,"crank","turn the eastern drain crank",
    {when:{root_air:true,rc2_feed:true},lockedMessage:"Vent west, then feed the wheel between the tanks.",
      message:"Sluice drained. The maintenance walk and supplies are clear."});
  gate("rc2_sluice",57.5,63.5,5,7,"root_drain","water");
  device("root_supplies",56,65,"chest","open the sluice supplies",
    {when:{root_drain:true},bundle:["fresh_foam_refill","pub_pretzel"]},{revealWhen:"root_drain"});

  // Cargo is solid, indestructible and resettable until it latches.
  r.blocks=[]; r.plates=[];
  function rail(id,x,y,steps,flag,resetX) {
    r.blocks.push({id,x,y,dx:1,dy:0,steps,reinforced:true});
    r.plates.push({x:x+steps,y,flag,requires:"block"});
    device(id+"_reset",resetX,y-3,"lever","return the reinforced cask",{control:"resetRail",rail:id});
  }
  rail("rc2_bond",15,41,2,"rc2_bonded",15);
  rail("rc2_cask",63,39,5,"rc2_weight",61);
  for(const [i,item] of ["brass_tap","pub_pretzel","yeast_clump"].entries()) {
    const flag="got_root_cache_"+i;
    device(flag,9+4*i,33,"chest","open bonded stock",{item,
      ...(i===0 && {when:{rc2_bonded:true},lockedMessage:"A blue plate is engraved on the clasp."})});
  }
  gate("seam",17.5,22,3,1,"root_niche","crack");
  r.targets.push({id:"seam",x:17.5,y:22,hp:1,radius:.8,breakFlag:"root_niche",breakMessage:"The masonry gives way."});
  r.interactables.push({id:"seam",x:17.5,y:22.5,w:3,d:1,prompt:"pry the cracked stone",hideWhen:"root_niche",
    device:{flag:"root_niche",message:"A cache behind the wall."}});
  device("root_stave",17,16,"chest","open the wall cache",{item:"oak_stave",when:{root_niche:true}});
  device("rc2_lunch",49,64,"chest","open the lunch tin",{bundle:["pub_pretzel","hops"]});
  device("rc2_tools",95,62,"chest","open the service chest",{bundle:["iron_band","water"]});
  device("rc2_steam",91,64,"lever","isolate the steam line",{message:"The east vents fall quiet."});
  for(const x of [92,94,96]) vent(x,63,"rc2_steam",x*9,{period:185,delay:65,life:38,r:1});

  // Only the four vat guards own the north gate. Other patrols are optional.
  const crew=(id,kind,x,y)=>({id,kind,x,y,zone:[60,51,100,81],sight:10});
  r.enemies.push(crew("scurry","swarmer",72,63),crew("rush","grunt",75,62));
  r.waves=[{id:"vat_relief",after:["scurry","rush"],complete:"root_waves",
    clearMessage:"Vat Floor clear · North to Settling.",
    warning:"Boots on the grating. Another crew!",
    enemies:[crew("porter","brewhand",78,61),crew("keg","lobber",84,62)],
    reservePosts:[[72,68],[79,68]]}];
  gate("rc2_vats",82.5,50,11,1,"root_waves");
  function pack(zone,...members) {
    for(const [kind,x,y] of members) r.enemies.push({id:"rc2_enemy_"+x+"_"+y,kind,x,y,zone,sight:6});
  }
  pack([16,55,32,63],["swarmer",24,57],["grunt",28,58]);
  pack([32,62,55,71],["shambler",38,67],["swarmer",46,65]);
  pack([36,45,49,54],["grunt",43,49],["swarmer",40,47]);
  pack([4,25,24,36],["shambler",11,31],["swarmer",20,31]);
  pack([60,68,98,80],["grunt",87,74],["lobber",92,71]);
  pack([83,26,96,45],["swarmer",89,38],["shambler",88,32]);
  pack([65,26,75,31],["grunt",70,29]);
  for(const [x,y] of [[12,59],[18,60],[30,57],[31,57],[35,66],[51,62],[52,62],
    [35,80],[36,80],[48,79],[33,35],[34,35],[39,28],[45,28],[53,36],
    [6,32],[7,32],[16,28],[19,45],[64,63],[71,57],[73,57],[95,72],[89,78],
    [65,73],[66,56],[78,76],[69,32],[66,35],[88,42],[89,42],[91,29]])
    breakable("rc2_barrel_"+x+"_"+y,x,y,"barrel","roll");

  fixture("pipeSocket",72,28,"rc2_weight");
  device("root_settled",72,28,"lever","divert the return pipe",
    {when:{rc2_weight:true},message:"The settling tank drains. Brass glints below."},{revealWhen:"rc2_weight"});
  gate("rc2_tank",79,37,5,3,"root_settled","water");
  device("root_guardian_key",79,37,"key","take the Guardian Key",
    {when:{root_settled:true},item:"root_guardian_key"},{revealWhen:"root_settled",hideWhen:"root_guardian_key"});
  fixture("keySlot",79,37,"root_settled");
  gate("rc2_outer",80,25,6,1,"root_guardian_key","bars","key");
  // The existing pressure Guardian targets Jim, then marks adjacent
  // outlets below half health. The southern landing stays outside its zone.
  r.pressure=true;
  r.enemies.push({id:"keeper",kind:"guardian",x:80,y:12,zone:[62,3,98,22],requires:"root_guardian_key"});
  r.bossReward={id:"keeper",flag:"root_done",name:"Guardian",
    message:"Guardian down · Ledger northwest · Hoist north"};
  placeDispatch(r,72,8,true);
  device("root_apron",88,8,"chest","open the apron chest",
    {item:"cellar_apron",when:{root_done:true},lockedMessage:"The Guardian holds the latch shut."});
  r.pickups.push({id:"root_ration",kind:"pub_pretzel",x:77,y:18});
  gate("east",98,12.5,1,5,"nell_ledger");
  for(const [x,y] of [[74,12],[86,12],[80,17],[80,8]]) fixture("vent",x,y,"root_done");
  plan.finalCheckpoint={flag:"rc2_at_vault",when:{root_guardian_key:true},rect:[77,22,83,24.5],x:80,y:23};
  function solid(kind,x,y,w,h,extra) {
    fixture(kind,x,y,null,extra);
    r.barriers.push({kind:"fitting",x,y,w,h});
  }
  solid("lift",80,4,4,1.6);
  solid("bell",42,57,2,1);
  solid("wheel",43,32,6,3,{size:7});
  plan.fixtures.at(-1).flag="rc2_feed";
  solid("wheel",34,40,3,2,{size:4});
  solid("wheel",90,34,3,2,{size:4});
  solid("books",36,76,2,1);
  solid("books",39,76,2,1);
  fixture("engraving",80,12);
  fixture("engraving",42,62);
  for (const [text,x,y] of [["WEST · WOODS",6,58],["EAST · DOCK",97,10],["HOIST UP · WOODS",80,3]])
    fixture("inscription",x,y,null,{label:text});
  posts("pillar",[10,59],[10,63],[32,61],[36,56],[48,56],[36,66],[48,66],
    [35,29],[51,29],[51,43],[10,35],[21,35],[65,55],[65,74],[93,74],
    [68,30],[86,30],[86,42],[69,9],[69,16],[91,9],[91,16],[75,6],[85,6]);
  posts("barrel",[8,29],[9,29],[10,29],[8,30],[9,30],[18,28],[19,28],
    [20,28],[21,28],[8,42],[9,42],[10,42],[19,43],[20,43],[21,43],
    [31,66],[32,66],[51,58],[52,58],[64,70],[65,70],[66,70],[91,61],[92,61]);
  posts("vat",[69,56],[74,56],[85,56],[90,56],[76,65],[81,65],[86,65],
    [70,73],[75,73],[86,73],[91,73],[72,34],[79,34],[72,39],[79,39]);
  // Root fans are decorative surface detail. Their bases are on stone
  // edges. The shafts and tanks above use separate solid footprints.
  plan.roots = [[6,57],[13,57],[22,55],[37,52],[50,52],[11,24],[17,24],
    [35,73],[52,78],[64,58],[75,51],[92,51],[70,25],[87,25],[73,3],[86,3],[95,8]];
  r.lights = [[5,59],[13,61],[21,57],[31,56],[41,55],[53,63],[39,69],[44,75],[49,82],
    [7,33],[15,26],[14,45],[24,37],[32,35],[40,26],[47,34],[49,45],
    [62,64],[70,53],[83,53],[96,64],[82,77],[67,75],[75,62],
    [65,34],[74,28],[83,43],[91,38],[79,21],[66,12],[76,6],[84,6],[95,12]];
  return finish(
    // Stepped corners, alternating buttresses and staggered service aisles.
    [28,52,34,55],[50,52,56,55],[28,68,36,71],[49,67,56,71],[28,61,31,64],
    [32,73,35,76],[49,73,53,78],[32,82,38,86],[48,84,53,86],[41,81,47,82],
    [4,24,9,28],[21,24,26,27],[4,45,12,48],[22,40,26,48],
    [13,24,15,32],[12,38,14,44],[17,38,22,40],[4,36,8,38],
    [30,24,37,27],[49,24,56,28],[30,44,36,48],[50,39,56,48],
    [37,31,38,37],[48,31,49,38],[40,36,46,37],[30,30,31,31],
    [60,51,68,54],[60,54,64,58],[94,51,100,59],[60,76,69,81],
    [92,76,100,81],[96,70,100,76],[71,59,77,60],[82,59,89,60],
    [68,65,72,67],[90,66,96,68],[73,69,84,70],[79,74,81,81],
    [60,25,67,30],[92,25,97,31],[60,41,66,47],[93,40,97,47],
    [70,31,82,32],[70,41,82,42],[75,33,76,40],[84,34,85,39],
    [62,3,70,8],[70,3,73,5],[90,3,98,8],[87,3,90,5],[62,17,68,22],
    [68,20,73,22],[88,20,98,22],[93,17,98,20],[62,10,65,15]
  );
}

const room = cellar();
export const rootCellarV2 = {id:"root-cellar-v2",label:room.name,start:room.id,rooms:[room],initial:{mug_tier:2,root_v2:true}};
