// One edition of the valley. Annotate only this campaign's new registry.
export * from "../test5/index.js";
import * as townEdition from "./townContinuity.js";
export { townEdition };
import * as base from "../test5/index.js";
import { needsTally } from "../test5/emptyRun.js";
import { townJob } from "../world/npcNetwork/town.js";
import * as edition from "./scenes.js";
import { addPrologue, prologueGoal, prologueMarker } from "./prologue.js";
import { dressMeadow, dressRoad, migrateRoad } from "./countryRoad.js";

export const createPerformance=options=>base.createPerformance({...options,edition});

export function buildTrial(save,characters,portraits,{town=townEdition}={}){
  migrateRoad(save);
  const w=base.buildTrial(save,characters,portraits,{commerce:true,townEdition:town});
  w.dry_arrival=dressMeadow(w.dry_arrival);
  w.dry_crossing=dressRoad(w.dry_crossing);
  // The meadow's north gate now lands at the foot of the long road.
  const up=w.dry_arrival.exits.find(e=>e.id==="north");
  up.to={...up.to,y:w.dry_crossing.spawns.south.y};
  const {dry_arrival:meadow,dry_forest:woods,uw_1:hall}=w;
  // These are brew ingredients, not the price of admission to the prison.
  // The mayor’s route, return-empty tally and representative still gate the road.
  const east=woods.exits.find(e=>e.id==="east");
  delete east.when.round_hops;
  delete east.when.round_water;
  east.lockedMessage="Empty runs only. Check the slate for Odo’s terms.";
  function lock(room,id,flag,lockedMessage){
    const exit=room.exits.find(e=>e.id===id);
    exit.when={...exit.when,[flag]:true};
    exit.lockedMessage=lockedMessage;
  }
  lock(meadow,"north","gi_peg","Follow the saucers of stout up the north road after meeting Melvin.");
  lock(hall,"Down","gi_moved","Check the hanging book at the Twin Gate.");
  meadow.freightRide={room:"dry_forest",x:40,y:61};
  Object.assign(w.dry_meadow_cottage.npcs.find(n=>n.id==="villager-elder-woman"),{name:"Peg",gi:"peg"});
  Object.assign(w.dry_workshop_ne.npcs.find(n=>n.id==="villager-tradesman"),{name:"Fitter",gi:"pipe"});
  woods.interactables.find(t=>t.id==="forest-fork").gi="ledger";
  function station(room,id,x,y,prompt){
    room.interactables.push({id,x,y,w:2,d:.85,prompt,gi:id,dialogue:id});
  }
  // Free the east shelving. Keep the old bar pickup and its later letter quest intact.
  const tap=w.dry_tap;
  tap.props.find(p=>p.art==="barrel-pair"&&p.x===20).y=13.5;
  station(tap,"gi_mail",19.5,4.3,"Sort the post");
  // The recipe is mandatory; its coat clue has no extra lock. Preserve the
  // original station and collision rather than inventing a new scarecrow.
  w.dry_fields.interactables.find(t=>t.id==="nest").prompt="Search the nest and fence";
  const {dry_office:office}=w;
  for(const [id,art,x,y,prompt] of [
    ["gi_records","office-register",8,9,"Read the freight register"],
    ["gi_hook","office-coat-hook",6,6,"Look at the coat"],
    ["gi_absbook","office-absence-book",17.5,7,"Read the absence book"],
    ["gi_stampbox","office-stamp-box",20,8.5,"Open the stamp box"],
    ["gi_notice","office-notice",4,9,"Read the Commission notice"]
  ]){
    office.props.push({id:art,x,y});
    station(office,id,x,y+.55,prompt);
  }
  station(woods,"gi_tree",22,28,"Check the oak");
  station(w.dry_cottage_east,"gi_gravy",8,8.5,"Read the gravy recipe");
  station(hall,"gi_lids",18,53.5,"Inspect the lids");
  return addPrologue(w,characters);
}

export function stationScene(t,story){
  const g=story.get,key=t.dialogue??t.id;
  if(t.door)return null;
  if(key.startsWith("ie_"))return key;
  if(t.gi==="peg")return !g("gi_peg")?"gi_visitor":g("gi_truth")?"gi_kettle":g("t5_carter")?"gi_truth":"gi_kitchen";
  if(t.gi==="pipe"&&g("gi_slate")&&!g("gi_env2"))return "gi_pipe";
  if(t.gi==="gi_gravy")return g("co_friends")&&!g("gi_env3")?"gi_gravy":"gi_recipe";
  if(t.gi==="gi_tree")return g("gi_oak")?"gi_bark":"gi_tree";
  if(t.gi==="gi_lids")return "gi_lids";
  if(key.startsWith("gi_way_"))return key;
  if(t.gi==="gi_records")return !g("co_recipe")?"early_office":!g("t5_search")?"mayor":"desk_menu";
  const clue={gi_hook:"gi_coatCheck",gi_absbook:"gi_absences",gi_stampbox:"gi_docket",gi_notice:"gi_notice"}[t.gi];
  if(clue)return clue;
  if(t.gi==="ledger"&&g("gi_odo")&&!g("gi_ledger"))return "gi_ledger";
  if(key==="desk"&&!g("gi_board"))return "gi_board";
  if(key==="round_guild"&&!g("co_publican"))return !g("gi_tap")?"publican":!g("gi_brief")?"gi_handwriting":"gi_parcels";
  if(key==="gi_mail")return g("gi_brief")&&!g("gi_post")?"gi_parcels":null;
  if(key==="tc4_rts_shelf"){
    if(g("gi_brief")&&!g("gi_post"))return "gi_parcels";
    if(!g("gi_frame")&&edition.letters.every(g))return "gi_frame";
  }
  if(key==="tc4_rts_hare_mark"&&g("tr_dermot")&&!g("gi_dermot")&&g("gi_slate")&&!g("co_supper"))return "gi_dermot";
  if(t.id==="mike-mcgurk"&&g("gi_slate")&&!g("gi_env1"))return "gi_toast";
  if(key==="nest"&&g("co_recipe")&&!g("gi_env4"))return "gi_hat";
  // The counter (where the mayor is reachable) moves the case on once the two
  // pages are read. The register on its stand always opens the records.
  if(!g("co_route")&&g("co_recipe")&&g("t5_search")&&(key==="search"||key==="mayor"))
    return g("t5_leaf")<2?"desk_menu":!g("gi_inspect")?"gi_clerk":"gi_compare";
  if(needsTally(g)){
    if(t.run==="stool"&&g("co_seal")&&!g("t5_brass"))return g("gi_truth")?"take_brass":"gi_stool";
    if(t.run==="nessa")return !g("gi_people")?"gi_early":!g("t5_carter")?"carter":!g("gi_truth")?"gi_visit":
      !g("t5_brass")?"stool_hint":!g("gi_ride")?"gi_road":"ride";
    if(t.run==="odo")return !g("gi_odo")?"gi_weigh":!g("gi_trudi")?"gi_dial":
      !g("gi_ride")?"gi_early":"stamp";
  }
  return base.stationScene(t,story);
}

const prompts={gi_handwriting:"Ask about the stranger",gi_parcels:"Sort the post",gi_weigh:"Ask about empties",
  gi_clerk:"Ask about the clerk",gi_compare:"Show the evidence",desk_menu:"Read the freight register",
  gi_coatCheck:"Look at the coat",gi_absences:"Read the absence book",gi_docket:"Open the stamp box",gi_notice:"Read the Commission notice",gi_truth:"Show Peg the letter",
  gi_dial:"Weigh the casks",gi_road:"Bring Nessa the tally",gi_frame:"Fit the stamps",gi_ledger:"Check Odo’s book",
  gi_toast:"Raise a toast",gi_hat:"Inspect the paper hat",gi_pipe:"Ask about the washer",gi_board:"Check the board"};
export function talkPrompt(t,s){
  const id=stationScene(t,s);
  if(id==="ride"&&t.run==="nessa")return "Ride to Odo";
  if(id?.startsWith("ie_"))return t.prompt||("Talk to "+t.name);
  if(id==="desk_menu"&&t.gi!=="gi_records")return base.talkPrompt(t,s);
  return prompts[id]??(id?.startsWith("gi_")?t.prompt||("Talk to "+t.name):base.talkPrompt(t,s));
}
// Keep a plus for optional evidence and follow-ups, distinct from a new offer.
export function sideOffer(t,s){
  const id=stationScene(t,s);
  if(id?.startsWith("ie_"))return false;
  return ["dispute","laundry","hare"].includes(id) ||
    (id==="bar"&&!s.get("round_tasting")&&!s.get("round_exposed"));
}
export function questMarker(t,s,state){
  const id=stationScene(t,s);
  if(id?.startsWith("ie_"))return prologueMarker(id,s);
  if(["gi_handwriting","gi_parcels","gi_clerk","gi_compare","gi_truth","gi_weigh","gi_dial","gi_road","carter","stamp"].includes(id))return "main";
  // The toast can occupy Mike's conversation. Mark still offers the dispute.
  if(t.id==="mark-mcflurp" && id==="dispute" && s.get("gi_slate")&&!s.get("gi_env1"))return "side";
  if(id==="laundry" || id==="hare")return "side";
  if(["gi_toast","gi_pipe"].includes(id))return "side";
  return id?.startsWith("gi_")?null:base.questMarker(t,s,state);
}
export function syncReturnToSenderStations(state,story){
  base.syncReturnToSenderStations(state,story);
  if(state.room.ireland&&story.get("ie_bus")){
    state.npcs=state.npcs.filter(n=>n.id!=="ie_stranger");
    state.colliders=state.colliders.filter(c=>c.id!=="npc:ie_stranger");
  }
  // A new arrival from the village also has a small y. Mark this world before any transition.
  if(!story.get("gi_road2"))story.apply({gi_road2:true});
  if(state.room.id==="dry_tap"){
    state.interactables=state.interactables.filter(t=>t.id!=="gi_mail");
    const mail=state.room.interactables.find(t=>t.id==="gi_mail");
    if(mail&&stationScene(mail,story))state.interactables.push(mail);
  }
  if(state.room.id==="dry_forest"){
    const g=story.get,east=state.room.exits.find(e=>e.id==="east");
    east.lockedMessage=!g("co_route")?"Speak to the mayor at the Village Office first.":needsTally(g)?
      "Empty runs only. Check the slate for Odo’s terms.":"The representative is waiting by the freight road.";
  }
}

export function roundGoal(story,room,pad){
  const goal=base.roundGoal(story,room,pad),g=story.get;
  goal.ingredientsOptional=true;
  if(goal.roundStep==="standing_order"){
    const job=townJob(story,true);
    Object.assign(goal,{title:job.title,task:job.task,runContext:job.summary,text:(room.tradeVisit?"":"Back up the north road to Trade Town. ")+job.task});
  }
  if(goal.navigation?.id==="north_road")goal.runContext="Farty needs support for Granny’s brewery. Follow the freight and ask the carters about the missing lads.";
  if(room.ireland)return prologueGoal(goal,story,room);
  // Older editions publish leads at story milestones. Only a real start
  // belongs in Six's log, before the picker, archive and town read it.
  if(goal.sides)goal.sides=goal.sides.filter(q=>{
    if(q.done)return true;
    if(q.id==="linen")return g("round_missing")||g("round_linen");
    if(q.id==="taste")return g("tc3_bitter_accepted")||g("tc3_bitter_book");
    if(q.id==="cask")return g("round_tasting")||g("round_exposed");
    return true;
  });
  if(!g("tc4_rts_started") && goal.local?.startsWith("Optional · Inspect the Hare mark"))delete goal.local;
  function lead(id,heading,text,summary,where,target,label){
    return {...goal,roundStep:id,runHeading:heading,runContext:summary,text,task:text,
      navigation:{id,room:where,target,label,emptyRun:true}};
  }
  if(g("gi_slate")&&!g("co_supper")){
    const count=edition.letters.filter(g).length;
    goal.clues.push("Jim’s slate · Who poured it? Who signed for me? Who else?",
      g("gi_frame")?"THEY WRITE IT DOWN BEFORE HAND":count===6?"Fit the six stamps at the Dry Tap shelf.":count+"/6 backs · Tap, workshop, cottage, fields, meadow, oak.");
  }
  if(g("co_recipe")&&!g("co_manifest")&&(!g("round_hops")||!g("round_water"))){
    goal.clues.push("Granny’s list (optional for now) · "+[!g("round_hops")&&"wild hops at the logging camp",!g("round_water")&&"spring water at the shrine"].filter(Boolean).join(" and ")+". Before the Halls or after.");
  }
  const taste=goal.sides?.find(q=>q.id==="taste");
  if(taste&&g("tc3_bitter_accepted")&&!g("tc3_bitter_book")&&g("co_route"))
    taste.text=needsTally(g)?"Open the freight road with Odo before looking for the tasting locker.":g("tc3_bitter_calibrated")&&!g("tc3_bitter_fight")?"Get past the tasting steward.":g("tc3_bitter_fight")?"Inspect the tasting locker at the west end of the gallery.":g("tc3_bitter_seen_gauge")?"Find the tasting docket and reach the west gallery.":"Receiving Halls · inspect the tasting sign on Survey’s south wall.";
  if(g("co_seal")&&!g("gi_peg"))return lead("gi_peg","The saucers","Follow the north road in Barstool Meadow.","Melvin thinks Ireland takes people.","dry_arrival","dry-north-sign","North road");
  if(g("gi_tap")&&!g("co_publican"))return g("gi_brief")?
    lead("gi_post","The last post","Check the right-hand shelf at the Dry Tap. Match the stamp to the postcard.","A parcel for anyone who knows how to post one.","dry_tap","gi_mail","Shelf"):
    lead("gi_brief","The ledger","Ask the Dry Tap publican who took your name.","The man with the ledger knew Jim’s spelling mattered.","dry_tap","round_guild","Publican");
  if(!g("co_route")&&g("co_recipe")&&g("t5_search")){
    const at=(id,text,target,label,heading="Gone to Ireland")=>lead(id,heading,text,
      "Granny’s jug is in the register. The office clerk isn’t anywhere.","dry_office",target,label);
    if(g("t5_leaf")<2)return at("gi_register",g("t5_leaf")?"Check the outward book at the register desk.":"Match Granny’s number at the register desk.","search","Register","The missing jug");
    if(!g("gi_inspect"))return at("gi_clerk","Ask the mayor about the missing clerk.","search","Mayor");
    if(!g("gi_names")&&!g("gi_clerk"))return at("gi_clerk","Look through what the clerk left behind.","gi_absbook","Absence book");
    if(!g("gi_date")&&!g("gi_clerk"))return at("gi_clerk","Find out where the mayor’s stamp came from.","gi_stampbox","Stamp box");
    return at("gi_clerk","Show the mayor two things that can’t both make sense.","search","Mayor");
  }
  if(needsTally(g)){
    const woods="dry_forest", meadow="dry_arrival";
    if(!g("gi_trudi"))return lead("gi_weigh","Return empty",g("gi_odo")?"Weigh three different casks at Odo’s scales.":"Ask Odo about empties at the southern fork in the Rotten Woods.",
      g("gi_coat")?"Fintan’s coat is on a fence. Fintan isn’t. Everything on this road goes past Odo.":"Granny’s jug is below the freight gate. Empties pass free.","dry_forest","odo","Odo");
    if(!g("gi_oak"))return lead("gi_oak","M. · Dry side","Search the oak north of the logging camp in the Rotten Woods.","Trudi proved that an empty can answer back.",woods,"gi_tree","Dry oak");
    if(!g("t5_carter"))return lead("carter","The tailboard","Ask Nessa about Colm in northern Barstool Meadow.","The empties weigh too much. Who drove the cart?",meadow,"nessa","Nessa");
    if(!g("gi_truth"))return lead("gi_truth","Two spoons","Visit Peg in the Meadow Cottage.","Nessa told Peg it was Ireland. The letters say otherwise.","dry_meadow_cottage","villager-elder-woman","Peg");
    if(!g("t5_brass"))return lead("take_brass","A wobble","Lift the stool in southern Barstool Meadow.","Peg knows where the brass tally is.",meadow,"dry-stool","Stool");
    if(!g("gi_ride"))return lead("gi_road","The one road","Return the tally to Nessa in the Meadow.","Tell her Peg’s put the kettle on.",meadow,"nessa","Nessa");
    return lead("stamp","Return empty","Ride with Nessa or walk to Odo. Stamp the tally at the southern fork.","Colm went in as an empty. So will we. Notch down.",woods,"odo","Odo");
  }
  // The base brewery objective normally orders ingredients before the lift.
  // Keep its real facts and side quests, but direct Test 6 to the prison first.
  if(g("co_route")&&!g("co_manifest")&&(!g("round_hops")||!g("round_water"))){
    goal.roundStep="co_manifest";
    goal.runHeading="The Great Freight Lift";
    goal.runContext="People went down as empty loads. Follow the freight and recover the serving jug.";
    goal.navigation=!g("t5_package_declined")&&!g("visited_underworks")&&!g("uw_complete")?
      {id:"t5_freight_road",room:"dry_forest",label:"Eastern freight road"}:
      {id:"co_manifest",room:g("uw_seal")?"uw_1":g("uw_regulator")?"uw_3":g("uw_twin")?"uw_2":"uw_1"};
    goal.text=g("uw_complete")?(g("t5_examined")?"Unfold the slip at the freight lift.":"Inspect the jug on the platform."):
      g("uw_seal")?"Return to the Great Freight Lift with the Seal.":
      g("uw_regulator")?(g("uw_oath")?"Claim the Freight Warden’s Seal.":"Read the dispatch reliefs. Open the Warden’s Vault."):
      g("uw_pressure")?"Get past the Shift Foreman.":g("uw_twin")?"Restore the safe return. Check the pump circuit and freight scales.":
      g("visited_underworks")?"Inspect the lift socket and the Twin Gate.":"Follow the eastern freight road in the Woods. Restore the lift to recover Granny’s jug.";
    goal.task=goal.text;
    goal.local=room.id==="uw_1"&&!g("uw_twin")?(g("uw_hook")?"Twin Gate • Wheel":g("uw_wheel")?"Twin Gate • Hook":"Two marks. Two catches."):
      room.id==="uw_2"&&!g("uw_pressure")?(g("uw_drain")?"Return clear. The pointer won’t hold. Check the east freight scales.":g("uw_feed")?"Turn the drain crank by the wheel.":g("uw_balance")?"Pointer steady. Return still flooded. Trace the west supply.":"Check the pump circuit and freight scales."):undefined;
  }
  if(g("co_manifest")&&!g("co_brew")&&(!g("round_hops")||!g("round_water"))){
    const hops=!g("round_hops");
    return lead(hops?"round_hops":"round_water","Granny’s list",hops?"Collect wild hops at the logging camp in the Rotten Woods.":"Fill the bottle at the shrine north of the logging camp.",
      "The jug is recovered. Before we brew, Granny’s list still needs "+[hops&&"wild hops",!g("round_water")&&"spring water"].filter(Boolean).join(" and ")+".",
      "dry_forest",hops?"forest-load":"forest-shrine",hops?"Logging cart":"Woodland spring");
  }
  if(room.id==="uw_1"&&g("uw_twin")&&!g("gi_moved"))return lead("gi_book","Thursday",
    g("gi_book")?"Follow the pipes to the northeast stairs.":"Read the hanging book under the Twin Gate in the north.",
    "Both chains are singing.","uw_1",null,"Twin Gate");
  return goal;
}
export function puzzleHelp(room,g,p){
  if(room.id==="dry_tap"&&g("gi_brief")&&!g("gi_post"))return ["Post","Check the sister’s postcard.","The stamp belongs at the top right."];
  if(room.id==="dry_forest"&&g("gi_ride")&&needsTally(g))return ["Odo’s stamp","Think of how an empty gets in.","Slide it in notch down."];
  if(room.id==="dry_forest"&&g("gi_trudi")&&!g("gi_oak"))return ["Dry oak","Look north of the logging camp.","Try the bare roots, away from the mushrooms."];
  if(room.id==="dry_office"&&g("gi_inspect")&&!g("co_route"))return ["Missing clerk","Two things the clerk left have dates on them.","Put the absence book beside the stamp docket and see which came first."];
  if(room.id==="dry_forest"&&g("gi_odo")&&!g("gi_trudi"))return ["Weighing","Listen to the rims as you knock.","Try all three different casks."];
  return base.puzzleHelp(room,g,p);
}

// Reconstruct the slate from evidence on every read, including chapter starts.
export function createNotes(world,story,options){
  const notes=base.createNotes(world,story,options),g=story.get;
  return {...notes,pages(){
    const pages=notes.pages();
    if(!g("gi_slate"))return pages;
    const facts=[
      "Who poured it? A hooded man. Lovely manners. The Returning Hare’s been shut for years.",
      g("co_friends")&&"Farty’s family brewed it. Who’s using their mark now?",
      g("t5_package_declined")&&"Somebody knows where I’d put the fire.",
      "Who signed for me? Coddington had to ask how to spell my name.",
      g("gi_absences")&&"The stamp arrived a week before the first disappearance.",
      g("gi_book")&&"Last Thursday. Delivered through the pub floor. Fourteen stone of me.",
      "Who else? Two lads missing by the old road.",
      g("gi_coat")&&"Fintan Daly’s coat was at the Common Fields. Bus ticket, single. Where is Fintan?",
      g("gi_truth")&&"Colm Halloran. His mother’s keeping his supper warm.",
      g("gi_caps")&&"Fintan and Small Eamon. Both caps on the Hook.",
      g("gi_moved")&&"Small Eamon’s alive. I know that voice.",
      g("gi_frame")?"THEY WRITE IT DOWN BEFORE HAND.":"Letters left — "+["Tap","workshop","cottage","fields","meadow","oak"].filter((_,i)=>!g(edition.letters[i])).join(", ")
    ];
    if(edition.letters.every(g)&&!g("gi_frame"))facts[facts.length-1]="Six stamps. Try the shelf at the Dry Tap.";
    return [{id:"gi_slate",title:"Owed to J. McCladder",location:"Jim’s slate",text:facts.filter(Boolean).join("\n")},...pages];
  }};
}
