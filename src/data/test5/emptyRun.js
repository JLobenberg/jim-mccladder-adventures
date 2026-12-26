// Explicit Test 5 only. The named Adventure shares the script engine, so
// attach the new beats to this registry's stations, never to a shared ID.
import { buildTown, dressTown, townJob } from "../world/npcNetwork/town.js";

export function needsTally(g) {
  return g("co_route") && !passedGate(g);
}

function passedGate(g) {
  // A saved offer (even mid-speech) and earlier runs inside the Halls
  // have already passed the gate. Never send them back for paperwork.
  return ["t5_empty_run","t5_scene_offer","t5_package_declined",
    "visited_underworks","uw_complete","round_vessel","co_manifest","co_brew","co_supper"].some(k=>g(k));
}

export function installRun(world,save,characters,options) {
  const {dry_arrival:meadow,dry_village:village,dry_forest:woods}=world;
  const flags=save?.story?.flags ?? {};
  // The cart comes back after the office search. Keep the opening meadow clear.
  if(flags.co_route) meadow.npcs.push({id:"nessa",run:"nessa",name:"Nessa",character:"villager-market-woman",
    x:14,y:6,facing:"south",dialogue:"nessa"});
  meadow.interactables.find(i=>i.id==="dry-stool").run="stool";
  village.npcs.find(n=>n.id==="traveler").run="traveler";
  woods.npcs.push({id:"odo",run:"odo",name:"Odo",character:"villager-tradesman",
    x:42,y:54,facing:"south",dialogue:"odo"});
  const east=woods.exits.find(e=>e.id==="east");
  if(!passedGate(k=>flags[k]))east.when.t5_empty_run=true;

  // Trade Town, dressed from this save: its people, hours and quests live in
  // world/npcNetwork. The party splits up once they're over the bridge (Farty
  // and Melvin become townsfolk there) and falls in again on the way out.
  const streets=buildTown(characters,options);
  const interior=save?.room!=="trade_square" && Object.hasOwn(streets,save?.room);
  const townFlags=interior && !flags.nn_arrived ? {...flags,nn_arrived:true} : flags;
  const town=dressTown(streets,townFlags,options?.townEdition);
  for(const room of Object.values(town)){
    room.test5=true;
    room.cast=townFlags.nn_arrived ? village.cast.map(n=>({...n,joinedWhen:"nn_party"})) : village.cast;
    room.tradeVisit=true;
    room.worldSite=village.worldSite;
  }
  Object.assign(world,town);
  for(const room of Object.values(world))if(!room.id.startsWith("wild_"))room.emptyRun=true;
  Object.assign(woods.exits.find(e=>e.id==="north"),{
    blocked:false,when:{t5_north:true},lockedMessage:"Trade Town road closed. Freight entrance east.",
    to:{room:"trade_square",x:56,y:85,set:{t5_trade_arrived:true}}
  });
  woods.conversations["forest-hatch"]={variants:[
    {when:{t5_north:true},lines:["Trade Town north along the old shaft road. Freight entrance east."]},
    {lines:["Old shaft closed. Freight entrance east."]}
  ]};
  const square=town.trade_square;
  square.exits.push({id:"south",x:56,y:87.4,w:5,h:1.2,to:{room:"dry_forest",x:68,y:3}});
  square.conversations.trade_square_notice_52_76.lines=["River Quay. South across the bridge for the Rotten Woods. "+(options?.townEdition && flags.nn_so_choice>1 ? "River wall fund held in reserve." : flags.nn_so_choice?"Below, in copperplate: “Mr. O’Body’s donation has been returned.”":"Toll one coin. Loose horses go free.")];
}

export function runScene(role,g) {
  if(needsTally(g)){
    if(role==="traveler")return g("t5_dray")?"dray_reminder":"dray";
    if(role==="nessa")return g("t5_brass")?"brass_found":g("t5_carter")?"stool_hint":"carter";
    if(role==="stool" && !g("t5_brass"))return g("t5_carter")?"take_brass":"wedged";
    if(role==="odo")return g("t5_brass")&&g("t5_dray")?"stamp":"porter_hint";
  }
  if(role==="nessa")return "cart_back";
  if(role==="odo")return "gate_clear";
}

export function runScenes({g,add,talk,note}) {
  talk("dray",[
    ["Traveler","A full dray pays by the barrel. An empty one goes through the freight gate for nothing. Guess which I drive."],
    ["Jim","The poor horse must be delighted."],
    ["Traveler","Show Odo the brass tally, notch DOWN. Nessa drove the last empties. Try the north end of Barstool Meadow."]
  ],{t5_dray:true});
  note("dray_reminder","Notch down for empties. Nessa’s south across Bridge Road, Odo’s at the fork in the Rotten Woods.","Traveler");
  talk("carter",[
    ...(!g("t5_dray")?[["Nessa","Freight gate? Used to run empties through there on a brass tally."]]:[]),
    ["Nessa","When the lift worked, I’d take a keg apiece from six kitchens. Now the company wants six from each."],
    ["Jim","Any chance of borrowing your empties tally?"],
    ["Nessa","It’s keeping the barstool level down south. Put a stone in its place. I’ve enough on my conscience without spilling a pint."]
  ],{t5_carter:true});
  note("wedged","A brass disc under the short leg. Someone’s scratched NESSA on it.");
  note("stool_hint","Under the short leg of the barstool, down south.","Nessa");
  talk("take_brass",[
    ["","Jim slips a flat stone under the short leg. The brass tally has a notch in the rim."],
    ["Jim",g("t5_dray")?"Notch down. Now to Odo at the fork in the Rotten Woods.":"I’ll ask the Traveler in the village square which way this goes."]
  ],{t5_brass:true});
  note("brass_found","Odo keeps the freight stamp at the fork in the Rotten Woods.","Nessa");
  note("cart_back",g("uw_complete")?"I’ve six kitchens to call on. Seven if you count the one that denies it.":"The stool’s still level. You’re wasted on the road.","Nessa");
  note("porter_hint",!g("t5_dray")?"No toll for empties. Ask the Traveler in the village square how to work the stamp.":
    "Bring Nessa’s brass tally from Barstool Meadow. The company charges for full loads, even if it’s only you that’s full.","Odo");
  talk("stamp",[
    ["Odo","Mind the stamp. One way charges you for a full load, the other lets you through as empties."],
    ["Jim","I’ve never been quite so keen to be empty."]
  ],null,null,[
    {text:"Slide it in notch up.",next:"wrong_stamp"},
    {text:"Slide it in notch down.",next:"empty_stamp"}
  ]);
  talk("wrong_stamp",[["","FULL • six barrels due. Odo catches the handle."],["Odo","You can pay in beer or turn it over."]],null,"stamp");
  talk("empty_stamp",[
    ["","CLACK. RETURN EMPTY. Odo lifts the bar across the freight road."],
    ["Odo","Inside the Receiving Halls, look for the Hook to the west and the Wheel to the east. Twin Gate needs both."],
    ["Melvin","We used to have a man at each. You could hear them singing to keep time."]
  ],{t5_empty_run:true});
  note("gate_clear",g("uw_complete")?"Hear that? My floorboards are rattling again. Lovely.":"Freight road east. Hook west, Wheel east inside the Halls.","Odo");
  add("north_road",[
    ["Mr. Farty Pants","I’m due in Trade Town on Guild of the Flatus business. Will you come along, Jim?"],
    ["Jim","Aye. Somebody up there might know who ships the Hare to Ireland."],
    ["Melvin","I’m coming too. There were other names beside mine. I’d like to ask the carters who got home."],
    ["Mr. Farty Pants","North through the Rotten Woods, then. Melvin, you’re in charge of the lunch."],
    ["Melvin","At last. A position of trust."]
  ],{t5_north:true});
}

export function runGoal(goal,story,room){
  const g=story.get;
  function lead(id,heading,text,summary,where,target,label){
    return {...goal,roundStep:id,runHeading:heading,runContext:summary,text,
      navigation:{id,room:where,target,label,emptyRun:where!=="trade_square"}};
  }
  if(g("co_supper")){
    if(room.tradeVisit)goal.location=room.name;
    if(g("t5_trade_arrived") && !g("nn_so_done")){
      const job=townJob(story);
      goal.title=job.title;
      goal.task=job.task;
      return lead("standing_order","Trade Town",(room.tradeVisit?"":"Back up the north road to Trade Town. ")+job.task,job.summary,"trade_square",null,"Trade Town");
    }
    if(g("t5_trade_arrived")){
      goal.task=room.tradeVisit?"Explore Trade Town. Cross the south bridge to return to the Rotten Woods.":"Explore the valley or follow the north road back to Trade Town.";
      goal.text=goal.task;
    }else if(g("t5_north")){
      goal.title="The North Road";
      goal.task="Accompany Mr. Farty Pants to Trade Town.";
      return lead("north_road","Travel with Farty","Take the road north past the old shaft in the northeast Rotten Woods to Trade Town.",
        "Farty has Guild of the Flatus business. Jim wants to trace the Hare, and Melvin means to ask the carters about the others in his book.",
        "trade_square",null,"Trade Town");
    }
    return goal;
  }
  if(!needsTally(g)){
    if(g("t5_empty_run")&&!g("uw_twin"))goal.clues.push("Odo’s tip · Twin Gate needs the western Hook and eastern Wheel.");
    return goal;
  }
  const taste=goal.sides.find(q=>q.id==="taste");
  if(taste && g("tc3_bitter_accepted") && g("round_hops") && g("round_water"))
    taste.text="Open the freight road with Odo before looking for the tasting locker.";
  if(!g("t5_dray") && (!g("t5_carter") || g("t5_brass")))
    return lead("dray","Ask the Traveler","Let’s investigate. Speak with the locals about getting through the freight gate. Start with the Traveler in the north of the village square.",
      "Granny’s jug is stranded on the Great Freight Lift. With the gate barred, how do the empty beer casks get back in?",
      "dry_village","traveler","Traveler");
  if(!g("t5_carter"))return lead("carter","Find Nessa","Cross Bridge Road south to Barstool Meadow. Ask Nessa at the north end for her brass tally.",
    "The Traveler gets empties through for free. Nessa drove the last load before the lift stopped.","dry_arrival","nessa","Nessa");
  if(!g("t5_brass"))return lead("take_brass","Steady the stool","Turn over the barstool at the south end of Barstool Meadow. Replace the tally with a stone.",
    "Nessa’s last load came back empty. Her freight tally is holding up a considerably smaller business.","dry_arrival","dry-stool","Barstool");
  return lead("stamp","Work Odo’s stamp","Show Nessa’s tally to Odo at the southern fork in the Rotten Woods, north of the village.",
    "Notch down for empties. We still need the public lift working to bring Granny’s jug back up.","dry_forest","odo","Odo");
}
