import { WICKS } from "../world/awakening.js";
import { labyrinth, seals } from "../world/wildHalls.js";

// Ash and Echo. Both low approaches curl round the central altar. The high
// galleries are return paths, opened from inside their respective vaults.
export function wickHalls(meadow) {
  const {r,plan,read,seal,barrels,posts,group,breakable,gate,device,fixture,finish}=labyrinth(
    WICKS,"Ash and Echo",80,88,40.5,80,[
      ["wake","Awakening",29,71,51,86],["breach","Breach",32,65,44,70],
      ["pair","Wicks",36,55,51,63],["hub","Rotunda",28,33,52,52],
      ["cut","Quarry",4,48,21,61],["west","Slate",4,29,22,43],
      ["stone","Stone",7,16,24,26],["kiln","Kiln",59,48,76,61],
      ["east","Fires",58,29,76,44],["flame","Flame",56,16,73,26],
      ["sentinel","Echoes",30,20,50,30],["arena","Guardian",28,3,52,17],
      ["secret_book","Study",53,64,68,74],["secret_cache","Hoard",13,65,25,76]
    ],[
      ["wake","breach",[39,69,42,72]],["breach","pair",[33,59,37,66],[33,59,39,62]],
      ["pair","hub",[44,50,48,56]],
      ["hub","cut",[23,45,29,49],[23,45,27,58],[19,54,27,58]],
      ["cut","west",[7,40,11,50],[16,41,19,51]],
      ["west","stone",[11,25,15,30]],
      ["stone","hub",[22,19,27,23],[24,19,27,39],[24,36,31,39]],
      ["hub","kiln",[51,45,57,49],[53,45,57,57],[53,53,62,57]],
      ["kiln","east",[69,42,73,51],[61,42,64,50]],
      ["east","flame",[65,25,69,30]],
      ["flame","hub",[53,19,58,23],[53,19,56,39],[49,36,56,39]],
      ["hub","sentinel",[38,29,42,34]],["sentinel","arena",[37,16,43,21]],
      ["cut","secret_cache",[15,60,18,66]],["kiln","secret_book",[61,60,64,65]]
    ]);
  Object.assign(r,{quiet:true,lastRound:true,provision:{enemy:"wl_first",id:"wl_bread"}});
  plan.finishes={hub:3,stone:3,flame:3,cut:0,kiln:1,west:0,east:1,secret_book:1,secret_cache:3};
  plan.checkpoint={flag:"wl_seen_hub",requires:"co_wake",x:44,y:49};
  plan.finalCheckpoint={flag:"wick_ready",when:{wl_bound:true},rect:[28,33,52,52],x:40,y:38};
  plan.wicks=[];
  function lamps(title,done,points,edges,lit,message,hint,reset,when) {
    const group=plan.wicks.length;
    const ids=points.map((_,i)=>"wick_"+group+"_"+i);
    const initial=Object.fromEntries(ids.map((id,i)=>[id,lit.includes(i)]));
    const [x,y]=points[0];
    plan.wicks.push({title,done,initial,points,edges,message,hint,x,y,when});
    const action={control:"wick",group,when,lockedMessage:"Bring Stone and Flame to wake these lamps."};
    points.forEach(([x,y],i)=>{
      const flip=[ids[i],...edges.filter(pair=>pair.includes(i)).map(([a,b])=>ids[i===a?b:a])];
      device(ids[i],x,y,"brazier","turn linked lamp",{...action,flip});
    });
    if(reset)device("reset_"+done,...reset,"lever","restore "+title+" lamps",{...action,reset:true},{hideWhen:done});
  }
  // Keep the original three independent pry targets, drop receipts and
  // approach to the shambler. No damaging action is needed to leave spawn.
  posts("pillar",[32,76],[48,76],[33,83],[47,83]);
  read("wl_boots",33,80,"inspect the travelling sack",["Someone’s left their boots. I sincerely hope they’ve taken their feet."],"sack");
  read("wild_stone",43,74,"read the engraving",["‘Arrivals through here. Bolt behind them.’ The bolt’s on the far side. Naturally."],"bottle");
  breakable("wild_broken",40.5,71.5,"barrel","pub_pretzel");
  breakable("wl_cask1",39.5,71.5,"barrel","roll");
  breakable("wl_cask2",41.5,71.5,"barrel","roll");
  group("breach",["shambler",38,67,{id:"wl_first",hp:4}]);
  r.triggers.push({id:"wick_watch",whenDefeated:["wl_first"],set:{wick_watch:true}});
  gate("watch",35,64,4,1,"wick_watch");
  fixture("fallen",43,66);
  read("wick_lesson",38,61,"read the lamplighter’s rule",["‘Staff only. Witnesses in custody. Keep at least one lamp dark.’",
    "Scratched below — ‘Turn either one. It flips itself and every lamp one groove away. Light the lot to lift the bars.’"]);
  lamps("Wicks","wick_pair",[[41,58],[46,58]],[[0,1]],[],"Both lit. The bolt slides back. North to the Rotunda.","Touch either lamp.");
  gate("pair",46,53,4,1,"wick_pair");
  device("wl_survey",43,61,"desk","take the survey",{message:"Ash and Echo · Floor map added to the Journal."});
  fixture("signStone",29,46);fixture("signFlame",51,46);fixture("signEcho",43,34);
  device("wl_rest",33,49,"rest","rest at the spring",{control:"rest"});
  posts("pillar",[32,40],[48,40],[35,35],[45,35]);
  read("wick_cross",47,43,"read the Echo inscription",["‘Stone and Flame arm the five. Centre turns all. Each arm turns itself and the centre.’",
    "‘Custodian to keep the third seal north of the altar. Under no circumstances lend it out again.’"]);
  lamps("Echoes","wl_song",[[40,45],[35,45],[40,41],[45,45],[40,49]],
    [[0,1],[0,2],[0,3],[0,4]],[1,4],"North bars open. The Custodian has the last seal.",
    "From reset, turn the centre, west and south lamps.",[48,49],{wl_stone:true,wl_flame:true});
  for(const [i,key] of seals.entries()){
    const x=35+i*5;
    fixture("socketWild",x,37,"wl_"+key);
    r.barriers.push({kind:"fitting",x,y:37,w:1.5,h:1});
  }
  r.interactables.push({id:"wl_bound",x:40,y:37.5,w:1.5,d:1,hideWhen:"wl_bound",prompt:"Place the seals in the altar",
    device:{flag:"wl_bound",when:{wl_stone:true,wl_flame:true,wl_echo:true},message:"Bars down. A second guard stands between you and the gate."}});

  group("cut",["grunt",16,55],["swarmer",7,53]);
  posts("pillar",[7,57],[16,50],[19,35],[7,32]);
  fixture("brokenPillar",11,56);
  fixture("fallen",9,51);
  fixture("alcove",13,31);
  fixture("alcove",67,31);
  read("wick_row",17,40,"read the slate rubbing",["‘To lock the vault, leave only the middle burning.’",
    "In a different hand — ‘To get OUT, turn both ends. Middle goes out, then back on. Took me six days. You can have it for free.’"]);
  lamps("Slate","wl_divided",[[9,36],[13,36],[17,36]],[[0,1],[1,2]],[1],
    "Stone Vault open. Take the seal to the north.","From reset, turn both ends.",[7,40]);
  gate("slate",13,27,4,1,"wl_divided");
  seal("stone",13,21,"wl_divided");
  gate("stoneReturn",25.5,31,3,1,"wl_stone");
  read("wl_marker",19,18,"inspect a tally",["Six tally marks. The seventh’s an arrow. ‘Take Stone. The high passage east goes straight back. Mind the knees.’"]);
  group("kiln",["shambler",63,51],["swarmer",71,55]);
  posts("vat",[64,58],[73,51],[72,59]);
  fixture("bowl",65,51);
  read("wick_ring",60,39,"read the kiln tally",["‘Turn the two dark corners after a reset. Fire runs along the sides, never across.’",
    "Folded inside the tally — ‘FREIGHT • One barrel • Received at back door.’ Someone’s scraped the mark off.",
    "‘I took a rubbing before they did it. Hid it under the bowl beyond the north bars. Get it to the publican.’"]);
  lamps("Fires","wl_lit",[[64,34],[70,34],[70,40],[64,40]],[[0,1],[1,2],[2,3],[3,0]],[0,2],
    "Flame Vault open. Take the seal to the north.","From reset, turn the two dark corners.",[73,37]);
  gate("kiln",67,27,4,1,"wl_lit");
  seal("flame",67,21,"wl_lit");
  gate("flameReturn",54.5,31,3,1,"wl_flame");
  read("wl_bowl",60,19,"look under the offering bowl",["A scrap of paper. A hare in charcoal. Same wee mark as the lead seal under me tankard handle.",
    "I saw a barrel go round the back. Who round here would know that mark?"],"bowl");
  for(const [flag,x,prompt] of [["wl_crack",16.5,"pry the cracked stones"],["wl_book",62.5,"pull the loose volume"]]){
    gate(flag,x,62,3,1,flag,"crack");
    r.interactables.push({id:flag,x,y:62.5,w:3,d:1,prompt,hideWhen:flag,device:{flag,message:"A draught through the stone."}});
  }
  fixture("books",64,61,"wl_book");
  device("wl_cache",17,70,"chest","open the forgotten chest",{bundle:["oak_stave","pub_pretzel"],coins:6});
  device("wl_gold",56,68,"chest","search the treasury",{bundle:["iron_band","fresh_foam_refill"],coins:8});
  read("wl_watch",65,70,"read the traveller’s note",["Day twelve. The sun hasn’t moved. I’ve stopped winding my watch.",
    "Day thirteen. I’ve started winding it again. I missed the noise."]);
  barrels([[20,58],[6,50],[57,72],[22,69],[70,58],[72,58],[9,23],[69,19]]);
  gate("echoDoor",40,31.5,4,1,"wl_song");
  posts("pillar",[32,24],[48,24],[32,8],[48,8],[33,14],[47,14]);
  group("sentinel",["guardian",40,24,{id:"wl_custodian",hp:6,requires:"wl_song",sight:12}]);
  r.echoReward={id:"wl_custodian",flag:"wl_echo",item:"wl_echo",message:"Echoes recovered. Take all three south to the altar."};
  gate("sentinel",40,18.5,6,1,"wl_bound","bars","boss");
  group("arena",["guardian",40,10,{id:"wild_keeper",hp:10,requires:"wl_bound",sight:14}]);
  r.bossReward={id:"wild_keeper",flag:"wild_guard",name:"Guardian",message:"All that to keep me in? I only told half the parish."};
  device("wild_threshold",40,5,"portal","open the ancient gateway",{when:{wild_guard:true,wl_bound:true},
    lockedMessage:"The Guardian’s posted inside. Defeat him first.",to:{room:meadow.id,...meadow.playerStart,set:{wild_crossed:true,wild_restored:true}}});
  return finish([29,71,34,74],[46,71,51,74],[29,83,32,86],[48,83,51,86],
    [28,33,34,36],[46,33,52,36],[28,49,32,52],[48,50,52,52],
    [10,49,14,55],[10,58,14,61],[4,38,7,43],[20,39,22,43],[5,29,9,31],
    [66,53,70,61],[59,48,61,51],[73,29,76,33],[58,29,62,33],
    [30,20,33,23],[47,20,50,23],[28,3,33,6],[47,3,52,6],[28,14,31,17],[49,14,52,17]);
}
