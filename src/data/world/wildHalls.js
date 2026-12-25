// Each passage is a union of half-open rectangles. The same plan drives
// masonry, blockers, encounter zones and survey discovery.
import {freightFloor} from "./freightFloor.js";

export const seals=["stone","flame","echo"];
const names={stone:"Stone",flame:"Flame",echo:"Echoes"};
export function labyrinth(id,name,w,h,x,y,chambers,paths) {
  const floor=freightFloor(id==="wild_depths"?2:1,name,w,h,x,y,chambers,paths);
  const {r,plan,fixture,device}=floor;
  Object.assign(r,{id,cast:[],
    dungeon:{id:"wild_halls",style:"cellar",completion:"wild_crossed"}});
  plan.wild=true;
  plan.survey="wl_survey";
  for(const area of [...plan.chambers,...plan.passages]) area.visit="wl_"+area.visit;
  const read=(key,x,y,prompt,lines,kind="note")=>{
    fixture(kind,x,y,key);
    r.barriers.push({kind:"fitting",x,y,w:1.2,h:.8});
    r.interactables.push({id:key,dialogue:key,name:"Jim",prompt,x,y:y+.5,w:1.5,d:1});
    r.conversations[key]={variants:[{lines:lines.map(text=>({speaker:"Jim",text})),set:{[key]:true}}]};
  };
  function seal(which,x,y,flag) {
    device("wl_"+which,x,y,"relic","take the Seal of "+names[which],
      {when:{[flag]:true},item:"wl_"+which,message:"Seal of "+names[which]+" recovered."});
  }
  function barrels(points) {
    for(const [x,y] of points) floor.breakable("wl_"+id+"_"+x+"_"+y,x,y,"barrel","roll");
  }
  function patrol(rect,...members) {
    for(const [kind,x,y] of members)
      r.enemies.push({id:id+"_"+x+"_"+y,kind,x,y,zone:rect});
  }
  function shortcut(x,y,to) {
    device("wl_arch",x,y,"shortcut","take the Echo passage",{when:{wl_echo:true},to,
      lockedMessage:"Only the Seal of Echoes opens this path."});
  }
  return {...floor,read,seal,barrels,patrol,shortcut};
}

export function halls(meadow) {
  const {r,plan,patrol,barrels,shortcut,vent,group,posts,read,breakable,device,gate,stairs,fixture,seal,finish}=labyrinth(
    "wild_halls","Halls of Wandering",104,88,52,80,[
      ["wake","Awakening",39,71,65,86],["breach","Passage",44,65,56,70],
      ["bend","Bend",50,60,62,64],["watch","Watch",42,56,54,59],
      ["survey","Survey",15,69,33,84],["hub","Rotunda",35,31,69,55],
      ["arena","Guardian",34,4,70,28],["west","Stone Maze",3,20,31,65],
      ["stone","Stone Vault",4,4,29,17],["east","Gallery",73,20,101,65],
      ["flame","Flame Vault",75,4,100,17],["secret_cache","Reliquary",4,69,12,78],
      ["secret_gold","Treasury",75,69,99,84]
    ],[
      ["wake","breach",[50,69,54,72]],["breach","bend",[52,63,56,66]],
      ["bend","watch",[50,58,54,61]],["watch","hub",[48,54,52,57]],
      ["breach","survey",[30,66,45,67],[29,66,32,71]],
      ["hub","arena",[49,27,55,32]],["hub","west",[30,41,36,46]],
      ["hub","east",[68,41,74,46]],["west","stone",[13,16,19,21],[23,16,26,21]],
      ["east","flame",[84,16,90,21]],["west","secret_cache",[7,64,10,70]],
      ["east","secret_gold",[85,64,88,70]],["stone","hub",[28,11,33,15],[30,11,33,37],[30,35,40,37]],
      ["flame","hub",[71,11,76,15],[71,11,74,37],[64,35,74,37]],
      ["hub","hub",[62,49,69,56]]
    ]);
  plan.finishes={wake:0,hub:3,arena:0,stone:3,flame:3,survey:1};
  r.lights=[[54,73],[46,68],[60,61],[44,57],[20,71],[30,80],[39,40],[65,40],[45,33],[59,33],
    [42,50],[62,50],[8,44],[26,23],[22,60],[6,8],[26,8],[78,8],[96,8],[98,57],[80,22],
    [39,14],[65,14],[47,6],[57,6],[9,72],[96,76]];
  posts("pillar",[44,76],[60,76],[43,82],[61,83],[42,38],[62,38],[42,47],[62,47],
    [45,35],[59,35],[40,11],[64,11],[40,22],[64,22],[22,74],[28,79],[8,10],[23,10],[79,11],[96,11]);
  read("wl_boots",45,80,"inspect the travelling sack",["Someone’s left their boots. I sincerely hope they’ve taken their feet."],"sack");
  read("wild_stone",55,74,"read the engraving",["‘Those who drink shall wander.’ That’s a fierce long way of saying ‘last orders’."],"bottle");
  breakable("wild_broken",52,71.5,"barrel","pub_pretzel");
  breakable("wl_cask1",51,71.5,"barrel","roll");
  breakable("wl_cask2",53,71.5,"barrel","roll");
  r.provision={enemy:"wl_first",id:"wl_bread"};
  group("breach",["shambler",50,67,{id:"wl_first",hp:2}]);
  group("bend",["swarmer",55,61],["swarmer",57,62]);
  group("watch",["grunt",47,57],["swarmer",49,57]);
  breakable("wl_boards",43.5,66.5);
  device("wl_survey",23,72,"desk","take the survey",{message:"Architectural survey · Both floors charted in your journal."});
  read("wl_watch",19,78,"read the traveller’s note",["Day twelve. The sun hasn’t moved. I’ve stopped winding my watch.",
    "Day thirteen. I’ve started winding it again. I missed the noise."]);
  device("wl_lunch",30,76,"chest","search the stores",{bundle:["pub_pretzel","fresh_foam_refill"]});
  fixture("engraving",52,43);
  barrels([[18,72],[19,72],[94,79]]);
  read("wl_west_hint",28,39,"read the divided stone",["One hand pulls what the casks conceal. One weight rests upon the plate. Only together shall the stone give way."]);
  fixture("signStone",36,42);
  fixture("signFlame",68,42);
  fixture("signEcho",65,51);
  fixture("fallen",43,67);
  fixture("brokenPillar",44,74);
  fixture("alcove",65,50);
  for(const [i,s] of seals.entries()) {
    fixture("socketWild",[47,52,57][i],34,"wl_"+s);
    r.barriers.push({kind:"fitting",x:[47,52,57][i],y:34,w:1.5,h:1});
  }
  stairs("Down",65,53,{room:"wild_depths",x:36,y:49});
  shortcut(40,45,{room:"wild_depths",x:41,y:8});
  r.interactables.push({id:"wl_bound",x:52,y:34.5,w:1.5,d:1,hideWhen:"wl_bound",prompt:"Place the seals in the altar",
    device:{flag:"wl_bound",when:{wl_stone:true,wl_flame:true,wl_echo:true},
      lockedMessage:"The altar needs all three seals · Stone, Flame and Echoes.",message:"Three seals seated · The northern barrier sinks into the floor."}});
  barrels([[46,82],[58,78],[59,78],[30,74],[17,80],[7,38],[16,40],[18,62],[28,55],[25,9],
    [96,28],[97,28],[79,59],[83,62],[93,44],[96,73],[81,8]]);
  device("wl_rest",58,46,"rest","rest at the spring",{control:"rest"});
  plan.checkpoint={flag:"wl_seen_hub",requires:"co_wake",x:52,y:46};
  gate("sentinel",52,29.5,6,1,"wl_bound","bars","boss");
  group("arena",["guardian",52,15,{id:"wild_keeper",hp:8,requires:"wl_bound",sight:14}]);
  r.bossReward={id:"wild_keeper",flag:"wild_guard",name:"Guardian"};
  device("wild_threshold",52,6,"portal","open the ancient gateway",{when:{wild_guard:true,wl_bound:true},
    lockedMessage:"Defeat the Guardian first.",to:{room:meadow.id,...meadow.playerStart,set:{wild_crossed:true,wild_restored:true}}});
  // The western vault has two independent locks. Either side can be solved first.
  for(const x of [9,10,11]) {
    breakable("wl_hide_"+x,x+.5,53.5,"barrel","roll");
    if(x===10) r.rules.push({flag:"wl_exposed",when:{wl_hide_10:true},message:"A handle behind the staves."});
  }
  fixture("hint",10.5,53,"wl_exposed");
  device("wl_handle",10.5,52,"lever","pull the stone lever",{message:"The western wall recedes."},{revealWhen:"wl_exposed"});
  device("wl_reset_rail",13,35,"lever","return the pressure cask",{control:"resetRail"});
  r.blocks=[{id:"wl_rail",x:15,y:33,dx:1,dy:0,steps:5}];
  r.plates=[{x:20,y:33,flag:"wl_weight",requires:"block"}];
  fixture("westMark",9,42,"wl_handle");
  gate("west_wall",9,42,4,1,"wl_handle");
  gate("west_plate",24,28,4,1,"wl_weight");
  r.rules.push({flag:"wl_divided",when:{wl_handle:true,wl_weight:true},message:"The divided stone slides apart."});
  gate("stoneGrille",24.5,18.5,3,1,null,"bars");
  gate("stoneVault",16,18.5,6,1,"wl_divided","bars","seal");
  gate("stoneReturn",31.5,18,3,1,"wl_stone");
  gate("stoneMouth",31.5,34,3,1,"wl_stone");
  seal("stone",16,9,"wl_divided");
  patrol([20,39,31,48],["grunt",24,43],["swarmer",26,47]);
  patrol([4,56,22,65],["shambler",8,59],["grunt",18,58]);
  patrol([3,29,8,40],["swarmer",6,33]);
  patrol([13,20,29,27],["shambler",24,24],["grunt",15,24],["swarmer",17,26]);
  vent(28,57,"wl_west_safe",0,{period:210,delay:62,life:34});
  gate("cache",8.5,67,3,1,"wl_crack","crack","secret");
  r.interactables.push({id:"wl_crack",x:8.5,y:67.5,w:3,d:1,prompt:"pry the cracked stones",hideWhen:"wl_crack",device:{flag:"wl_crack"}});
  device("wl_cache",7,74,"chest","open the forgotten chest",{bundle:["oak_stave","pub_pretzel"],coins:6});
  device("wl_cache2",27,59,"chest","open the stone coffer",{bundle:["iron_band"],coins:4});
  read("wl_marker",6,24,"inspect a tally",["Six days scratched into the stone. Then somebody’s scratched out the seventh."]);
  plan.torches=[
    ["north",86,27,"east",true],["east",86,44,"south",false],
    ["south",76,49,"west",true],["west",76,33,"north",false]
  ];
  // Engraved paths follow the open lanes around the gallery walls.
  plan.links=[[[86,27],[83,27],[83,44],[86,44]],[[86,44],[86,45],[79,45],[79,49],[76,49]],
    [[76,49],[78,49],[78,33],[76,33]],[[76,33],[76,27],[86,27]]];
  for(const [key,x,y,next] of plan.torches)
    device("wl_fire_"+key,x,y,"brazier","turn the "+key+" torch",{control:"torch",next:"wl_fire_"+next});
  device("wl_reset_fire",75,44,"lever","reset the torch circuit",{control:"resetFire"},{hideWhen:"wl_lit"});
  read("wl_fire_hint",78,42,"read the scorched tablet",["‘Turn a torch and its clockwise neighbour changes too. Let all four burn.’"]);
  gate("flameVault",87,18.5,6,1,"wl_lit","bars","seal");
  gate("flameReturn",72.5,18,3,1,"wl_flame");
  gate("flameMouth",72.5,34,3,1,"wl_flame");
  seal("flame",87,9,"wl_lit");
  patrol([90,20,101,37],["lobber",96,25],["grunt",95,35]);
  patrol([91,40,101,54],["swarmer",94,53],["swarmer",98,47]);
  patrol([73,56,90,65],["swarmer",84,60],["shambler",77,61],["grunt",87,58]);
  device("wl_stop",93,56,"lever","close the steam valve",{message:"The steam falls silent."});
  for(const x of [94,97,100]) vent(x,59,"wl_stop",x*12,{period:184,delay:54,life:40});
  device("wl_east1",97,63,"chest","open the gallery chest",{bundle:["fresh_foam_refill"],coins:5});
  device("wl_east2",98,22,"chest","open the carved chest",{bundle:["iron_band","pub_pretzel"]});
  gate("library",86.5,67,3,1,"wl_book","crack");
  r.interactables.push({id:"wl_book",x:86.5,y:67.5,w:3,d:1,prompt:"pull the loose volume",hideWhen:"wl_book",device:{flag:"wl_book"}});
  device("wl_gold",87,77,"chest","search the treasury",{bundle:["iron_band","fresh_foam_refill"],coins:12});
  return finish([43,65,44,66],[43,67,44,69],[39,71,44,74],[61,71,65,73],[39,83,42,86],[62,83,65,86],[50,70,51,71],[30,20,31,35],[73,20,74,35],[9,50,12,51],
    [35,31,41,35],[35,37,38,39],[63,31,69,35],[66,37,69,39],[35,49,39,55],[39,52,44,55],[60,51,63,55],
    [34,4,40,8],[64,4,70,8],[34,23,38,28],[66,23,70,28],
    [11,20,13,29],[5,28,10,30],[15,27,22,29],[26,27,31,29],[20,21,22,26],
    [8,31,10,39],[12,36,26,38],[3,41,7,43],[11,41,20,43],[18,42,20,51],
    [23,38,25,42],[23,48,31,50],[6,46,15,48],[7,50,9,54],[12,50,14,54],
    [14,54,17,61],[20,55,24,57],[22,56,24,65],[4,56,10,58],[25,54,27,61],
    [80,29,82,41],[73,37,77,39],[85,31,96,33],[92,23,94,31],[90,37,101,39],
    [82,46,84,57],[88,48,96,50],[76,54,81,56],[90,55,92,65],[96,41,98,46]);
}

export function depths() {
  const {r,plan,stairs,group,patrol,barrels,shortcut,device,posts,read,gate,fixture,finish}=labyrinth(
    "wild_depths","Forgotten Depths",72,56,36,49,[
      ["landing","Landing",27,45,45,54],["tombs","Catacombs",4,22,25,47],
      ["archive","Archive",48,22,68,47],["resonance","Resonance",25,15,47,31],
      ["sentinel","Sentinel",24,3,48,12],["secret_rest","Rest",6,50,19,55]
    ],[
      ["landing","tombs",[21,43,25,50],[21,47,29,50]],
      ["landing","archive",[47,43,51,50],[43,47,51,50]],
      ["resonance","tombs",[22,24,27,28]],["resonance","archive",[46,24,51,28]],
      ["resonance","sentinel",[33,11,39,16]],["tombs","secret_rest",[11,46,14,51]]
    ]);
  // Keep the northwestern sconce clear of the Echo inscription.
  r.lights=r.lights.map(([x,y])=>x===27 && y===16?[32,16]:[x,y]);
  plan.finishes={tombs:0,sentinel:3,archive:1,resonance:3};
  stairs("Up",36,52,{room:"wild_halls",x:65,y:50});
  shortcut(44,7,{room:"wild_halls",x:42,y:45});
  device("wl_spring",31,49,"rest","rest at the spring",{control:"rest"});
  plan.checkpoint={flag:"wl_seen_resonance",x:36,y:25};
  posts("pillar",[30,46],[42,46],[9,28],[18,31],[12,42],[58,33],[64,42],[30,8],[41,6]);
  fixture("brokenPillar",8,38); fixture("alcove",15,23);fixture("alcove",5.5,33);
  read("wl_vessel",19,43,"inspect the discarded vessel",["An empty cup. There’s a lick of soot inside the rim."],"sack");
  read("wl_bowl",9,32,"inspect the offering bowl",["The flame’s gone. The stone underneath is still warm."],"bowl");
  read("wl_carving",20,25,"study the bottle carving",["That same bottle again. Whoever carved it left out the label."],"bottle");
  patrol([13,37,25,47],["shambler",16,41],["swarmer",21,38]);
  patrol([4,24,14,38],["shambler",7,34],["swarmer",11,29]);
  patrol([14,22,23,33],["brewhand",17,27]);
  gate("crypt",12.5,48.5,3,1,"wl_crypt","crack","secret");
  r.interactables.push({id:"wl_crypt",x:12.5,y:49,w:3,d:1,prompt:"pry the displaced masonry",hideWhen:"wl_crypt",device:{flag:"wl_crypt"}});
  device("wl_supper",16,53,"chest","search the forgotten pack",{bundle:["pub_pretzel","fresh_foam_refill"]});
  patrol([48,38,66,47],["grunt",54,43],["swarmer",61,41]);
  patrol([57,31,68,38],["shambler",65,34],["swarmer",61,36]);
  read("wl_journal",52,29,"read the traveller’s journal",["I struck the pillars at random. The room has a better memory than I do."]);
  read("wl_tablet",59,25,"read the Archive tablet",["The vessel received the flame. The flame warmed the stone. The stone returned an echo."],"tablet");
  read("wl_pillar",65,27,"touch the resonant pillar",["I can hear my own voice coming back. It sounds remarkably well."],"resonant");
  device("wl_survey",52,23.5,"desk","take the survey",{message:"Both floors charted."});
  device("wl_archive",63,30,"chest","search the archive stores",{bundle:["pub_pretzel","hops","water"]});
  device("wl_shelf",66,24,"books","pull the loose book",{bundle:["oak_stave"],coins:5});
  barrels([[7,43],[8,43],[18,36],[5,25],[23,39],[50,40],[57,43],[60,28],[66,38],[15,53]]);
  plan.sequence={flag:"wl_song",prefix:"wl_chime_",response:"An amber socket lights.",sealed:"The Sentinel Chamber is open.",order:["vessel","flame","stone","echo"],
    hint:"The Archive tablet describes what the vessel received.",miss:"The sound dies away. The sockets go dark."};
  for(const [symbol,x,y] of [["echo",29,19],["stone",43,19],["vessel",29,27],["flame",43,27]])
    device("wl_chime_"+symbol,x,y,"chime","sound the "+symbol+" pillar",{control:"sequence",symbol});
  fixture("sockets",36,14,"wl_song_step");
  gate("echoVault",36,13.5,6,1,"wl_song","bars","seal");
  group("sentinel",["guardian",36,6,{id:"wl_custodian",hp:5,requires:"wl_song",sight:12}]);
  r.bossReward={id:"wl_custodian",flag:"wl_echo",item:"wl_echo",name:"Echo Custodian"};
  return finish([25,22,26,24],[25,28,26,31],[44,15,47,17],[25,15,28,17],
    [24,3,27,5],[45,3,48,5],[4,22,7,24],[12,22,14,31],[18,29,25,31],[9,35,20,36],
    [9,36,11,43],[15,39,17,40],[48,32,55,34],[54,34,56,42],[59,38,63,39],
    [56,29,58,32],[63,31,68,32],[48,45,49,47]);
}
