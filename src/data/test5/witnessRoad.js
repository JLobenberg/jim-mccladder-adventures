import { labyrinth } from "../world/wildHalls.js";
import { PRISON } from "../world/awakening.js";
import { EVIDENCE, temporaryHouse, houseGoal } from "../world/temporaryHouse.js";

export const THRESHOLD="last_threshold";
export const cellStart={x:16.5,y:25};

function prison(house) {
  const {r,plan,breakable,group,gate,read,device,fixture,finish}=labyrinth(
    PRISON,"The Prison Block",33,32,cellStart.x,cellStart.y,[
      ["wake","Cell 9",12,22,21,29],["breach","Watch",5,13,28,20],
      ["west","Cell 8",5,21,11,28],["east","Cell 10",22,21,28,28],
      ["rail","Catch",11,4,22,11],["lock","Stores",5,5,10,11],["linen","Laundry",23,5,28,11]
    ],[
      ["wake","breach",[15,19,18,23]],["west","breach",[6,19,10,22]],["east","breach",[23,19,27,22]],
      ["breach","rail",[15,10,18,14]],["breach","lock",[6,10,10,14]],["breach","linen",[23,10,27,14]]
    ]);
  Object.assign(r,{quiet:true,provision:{enemy:"wl_first",id:"wl_bread"}});
  Object.assign(plan,{prison:true,survey:"co_wake",title:r.name,finishes:{wake:1,west:1,east:1,rail:3}});
  for(const x of [8,25]){
    gate("cell_"+x,x,20.5,4,1,"sealed_cell","grille");
    gate("store_"+x,x,11.5,4,1,"sealed_cell","grille");
  }
  // The inner grille and the three outer casks have separate footprints.
  // Use the existing bed as the search target, with no extra solid fitting.
  gate("cell_nine",16.5,23,4,1.2,"cell_unlocked","grille");
  r.interactables.push(
    {id:"cell_key",x:19.5,y:27.475,w:1.7,d:2.35,hideWhen:"cell_key",
      prompt:"search the loose bedding",device:{flag:"cell_key",
        message:"A key? In the cell? Ah, that's some mighty fine prison-keepin', that is."}},
    {id:"cell_nine",x:16.5,y:23.6,w:4,d:1.2,hideWhen:"cell_unlocked",
      prompt:"unlock Cell 9",device:{flag:"cell_unlocked",set:{cell_pub_pending:true},when:{cell_key:true},
        lockedMessage:"Scratched into the lock: ‘I hid a spare under the blanket. Pass it on.’",
        message:""}}
  );
  for(const [i,id] of ["wl_cask1","wild_broken","wl_cask2"].entries())
    breakable(id,15.5+i,21.5,"barrel",i===1?"pub_pretzel":"roll");
  group("breach",["shambler",16.5,16,{id:"wl_first",hp:4}]);
  r.triggers.push({id:"cell_watch",whenDefeated:["wl_first"],set:{cell_watch:true}});
  gate("watch",16.5,12,3,1,"cell_watch","grille");
  read("cell_tally",13.5,23,"inspect the tally",[
    "Nine scratches. ‘They counted us in with the freight. I stitched a spare key under the blanket for the next poor sod.’",
    "‘Lift a stave out of any cask in the doorway. Quietly. The last fellow tried biting one.’"]);
  plan.beds=[7,19.5,26];
  for(const x of plan.beds)r.barriers.push({kind:"bed",x,y:26.3,w:1.7,h:2.35});
  fixture("sack",24,25);
  fixture("bottle",8,23);
  read("cell_copy",10,16,"unfold the lining of a coat",[
    "Someone’s sewn a scrap of the freight book into the cuff. ‘A hare scratched beside the words: Witnesses to be held separately.’",
    "‘I made two copies. If they’ve got me, they’ve only got one.’"],"sack");
  read("cell_catch",16.5,9,"read the scored brass",[
    "‘Warders. Raise the bar with the lever on your right as you face the cells.’",
    "Someone’s scratched a left arrow underneath. ‘You’re facing OUT. The other one rings for a clean towel. I’ve been waiting a year.’"]);
  device("cell_open",13,7,"lever","pull the left lever",{message:"The bar slides clear."});
  device("cell_towel",20,7,"lever","pull the right lever",{message:"A little flag says TOWELS. Try the left lever."});
  gate("outer",16.5,6.5,3,1,"cell_open","grille");
  device("cell_exit",16.5,4.7,"stairs","step through the service door",{
    flag:null,when:{cell_open:true,cell_watch:true},lockedMessage:"The door is barred.",
    to:{room:house.id,...house.playerStart,set:{in_house:true}}});
  for(const gate of r.gates)if(gate.art==="grille")gate.customSurface=true;
  return finish([11,4,15,6],[18,4,22,6]);
}

function threshold(meadow){
  const {r,plan,read,device,gate,posts,finish}=labyrinth(THRESHOLD,"The Last Threshold",36,32,18,21,[
    ["bank","Mooring",6,18,30,27],["far","Beyond",12,4,24,11]
  ],[["bank","far",[16,10,20,19]]]);
  r.quiet=true;
  Object.assign(plan,{chasm:true,title:r.name,survey:"in_threshold",finishes:{bank:2,far:3}});
  posts("pillar",[13,7],[23,7],[8,24],[28,24]);
  read("span_order",16,20,"read the warders’ order",[
    "‘After taking in a witness, withdraw the bridge. Hook. Wheel. Bell. Leave nobody on the far bank.’"]);
  read("span_reply",20,20,"read the cuts under the seal",[
    "A square stamp, top right. ‘We watched them take it in. To lay it out, do their work backwards.’",
    "‘The first of us across left a light for the rest. Pass it on.’"]);
  plan.sequence={flag:"span",prefix:"span_",order:["bell","wheel","hook"],
    miss:"The span slips away. Read the order backwards, starting with the bell.",
    response:"A length of bridge rises through the mist.",solved:"The hook takes hold. A light answers across the gulf.",sealed:"The bridge holds."};
  for(const [symbol,x,y] of [["hook",11,20],["wheel",18,24],["bell",25,20]])
    device("span_"+symbol,x,y,symbol,"engage the "+symbol,{control:"sequence",symbol});
  // No footing until the final hook catches. A reset can't strand Jim.
  gate("gap",18,14.5,4,7,"span","void");
  r.gates.at(-1).customSurface=true;
  device("valley_passage",18,6,"portal","step into the daylight",{when:{span:true},
    to:{room:meadow.id,x:17.5,y:17,set:{wild_crossed:true,wild_restored:true}}});
  return finish([6,18,9,20],[27,18,30,20],[6,25,10,27],[26,25,30,27]);
}

// Keep conditions, choices, evidence receipts and puzzle flags on the copied
// variants. These documents can suggest a trail without identifying the sender.
function adapt(h,g){
  h.scenes=h.scenes.filter(s=>s.dialogue!=="tr_house_scene_wake");
  delete h.conversations.tr_house_scene_wake;
  const variant=(key,i=0)=>(h.conversations[key]??g.conversations[key]).variants[i];
  const replace=(id,lines,i)=>{variant(id,i).lines=lines.map(([speaker,text])=>({speaker,text}));};
  replace("slip",[
    ["Guest register","Transferred from Cell 9 to Room 9. McCladder, J. Witness to a delivery."],
    ["Guest register","A BARREL. TWO MEN. THE BACK DOOR. Keep apart from other witnesses."],
    ["Jim","I’ve gone up in the world. They’re putting sheets on the sentence."]]);
  replace("cloaks",[["Cloakroom book","One wet cloak. A publican’s receipt for a single pint. Name struck out."],
    ["Jim","Now, which end of that pint have they charged me for?"]]);
  replace("round",[["Round book","Letters out, returned unopened. Beer out, waved through."],
    ["Round book","‘I copied the freight list onto the backs of the envelopes. Look for my stamp, top right.’"],
    ["Round book","Statement • A LETTER. THE COMMISSION. THE OLD ROAD."]]);
  variant("card4").lines[0].text="ROOM 4. HEN, one. Taken from the yard behind a public house.";
  replace("bag",[
    ["Mailbag","Undelivered letters. Dry as a bone. One marked ‘Mr C. Tully, Night Porter. By hand.’"],
    ["Jim","He’s only up the stairs. I’ll take that one."]]);
  replace("bag",[["Jim","The rest had best stay dry. Somebody might still be looking for them."]],1);
  replace("parcel",[["Scratched in the wall","‘The scales believe a label. I’m thinking of going as stationery.’"]]);
  replace("drawer6",[["Room 6","Declined to amend. Declined again. Declined in verse. Forwarding address missing."]],1);
  replace("carbon",[["Carbon copy","One parcel. Contents struck through. Under the ink, a hare running back on itself."],
    ["Jim","That’s the mark off me pint. Somebody kept the duplicate." ]],1);
  replace("barrels",[["Barrel heads","The brewer’s name has been planed off. One little lead hare caught in a stave."],
    ["Jim","Same as the one I kept."]]);
  replace("drawer9",[["File 9","McCladder, J. Repeated his account in a public house. Statement still unamended."],
    ["Jim","They’ve sent me here for seeing that delivery. And the barrel gets to go on its merry way."],
    ["File 9","The RECORDS stamp is tucked behind his name."]],1);
  for(const [i,id] of ["ten","eleven","twelve"].entries())
    replace(id,[["Room card","ROOM "+(10+i)+". Witness. Name to follow."]]);
  replace("tr_house_scene_rota",[["Jim","Fresh sheets. Three more beds."],["Jim","Best leave a few directions, so."]]);
  replace("tr_house_scene_clear",[["Jim","Straight through at last. Now let’s see where it goes."]]);
  variant("tully",3).lines[0].text="All those rounds and not a card. It’d be Room 6 you’d want to ask, only there isn’t one.";
  variant("tully",2).lines[2].text=variant("tr_house_scene_after").lines[2].text="The date’s gone brown. The fold’s worn clean through.";
  variant("tr_house_scene_after").lines[6].text="I put her in Room 6 myself. She never said she’d a letter for me.";
  variant("tr_house_scene_porter",1).lines[2].text="All those rounds. You’d think there’d be a card.";
  h.interactables.find(i=>i.id==="tr_out").device.to={room:THRESHOLD,x:18,y:21,set:{in_threshold:true}};
}

export function installWitnessRoad(world,save){
  if(save?.story?.flags?.in_threshold && save.story.flags.wild_crossed){
    const meadow=world.dry_arrival;
    meadow.valleyArch={x:17.5,y:16.5};
    meadow.barriers=[...meadow.barriers,{kind:"arch",x:17.5,y:16,w:3.7,h:1}];
  }
  const [h,g]=structuredClone(temporaryHouse.rooms.slice(0,2));
  adapt(h,g);
  for(const r of [prison(h),h,g,threshold(world.dry_arrival)]){
    Object.assign(r,{cast:[],test5:true,witnessRoad:true});
    world[r.id]=r;
  }
}

const evidence={
  ev_slip:"A witness to the delivery was transferred from Cell 9 to Room 9.",
  ev_cloak:"A wet cloak and a receipt for one pint. The name is gone.",
  ev_round:"Someone copied freight lists onto letters.",ev_file:"Jim was detained for repeating what he saw.",
  ev_blot:"A second copy survives, bearing the hare.",ev_seal:"The same lead hare as Jim’s.",
  ev_rota:"Three more beds are ready for witnesses."
};
export function witnessGoal(room,story){
  const g=story.get;
  if(room.house){
    const goal=houseGoal(room,story);
    goal.casebook.rows=EVIDENCE.filter(([flag])=>g(flag)).map(([flag,title,line])=>[
      ({ev_round:"Round book",ev_rota:"Three empty beds",ev_seal:"The barrel mark"})[flag]||title,evidence[flag]||line]);
    const label=g("tr_road")?"Front door":g("tr_porter")?"Clear the old road":g("tr_form")?"Night Porter":g("tr_hub")?"Stamp Form 3":"Reach Reception";
    return {company:true,number:0,title:room.name,location:room.name,text:goal.task,task:goal.task,
      runHeading:"Escape",runContext:goal.text,roundStep:room.id,
      clues:goal.casebook.rows.map(([name,line])=>name+" · "+line),sides:[],
      navigation:{id:room.id,search:true,label}};
  }
  const cell=room.plan.prison;
  const text=cell?"Escape the prison block.":"Cross the chasm and reach the light.";
  const task=cell ? g("cell_open")?"Go north through the service door.":g("cell_watch")?"Read the brass between the two levers.":g("wild_broken")||g("wl_cask1")||g("wl_cask2")?"Get past the watchman.":!g("cell_key")?"Search the bedding on the right for a hidden key.":!g("cell_unlocked")?"Unlock the bars at the north end of Cell 9.":"Face any barrel to the north and pry it apart." :
    g("span")?"Cross the bridge and step into the daylight.":"Compare the order and the scratches at the edge. Reverse the warders’ sequence.";
  return {company:true,number:0,title:room.name,location:room.name,text:task,task,runContext:text,runHeading:"Escape",
    roundStep:room.id,clues:[],sides:[],navigation:{id:room.id,search:true,label:cell?"Escape the prison block":g("span")?"Cross the bridge":"Raise the bridge"}};
}
