import { installWitnessRoad, witnessGoal } from "./witnessRoad.js";
import { installRun, runScene, runGoal, needsTally } from "./emptyRun.js";
import { wickHalls } from "./wickHalls.js";
import { WICKS } from "../world/awakening.js";
import { addCottages } from "./cottages.js";
import * as base from "../test4.js";
import { roundGoal as campaignGoal } from "../bitterRivals.js";
import { mergeReturnToSenderGoal } from "../returnToSender.js";
import { evidence } from "./sides.js";
export { supplyLabel, supplyTips, tendVault, returnToSenderLetterVisible, upgradeTest3Health, watchRoundCheckpoints } from "../test4.js";
export { context, journalStep, objectiveUpdates } from "./journal.js";
export { createNotes } from "./fieldNotes.js";
export { safe } from "./scenes.js";
export { createInserts, createWorldDetails } from "../../render/test5.js";
export { needsC01, restoreOpening } from "./c01.js";
export { createPerformance } from "./performance.js";

const station=(room,id,x,y,prompt,w=1.5,d=.85)=>{
  room.interactables.push({id,x,y,w,d,prompt,dialogue:id,t5:true});
};
// Test 5 alone opts into the trial. Adventure and old chapter snapshots
// still resolve the original two floors by ID.
export function buildTrial(save,characters={},portraits=new Map(),options){
  const world=buildWorld(save,characters,portraits);
  world[WICKS]=wickHalls(world.dry_arrival);
  world[WICKS].test5=true;
  installRun(world,save,characters,options);
  installWitnessRoad(world,save);
  return world;
}

export function buildWorld(save,characters={},portraits=new Map()){
  const world=base.buildWorld(save,characters,portraits);
  addCottages(world, characters);
  const {dry_tap:tap,dry_office:office,dry_village:village,dry_crossing:bridge,dry_forest:woods,uw_1:hall,uw_2:works,uw_3:vault}=world;
  for(const room of Object.values(world))room.test5=true;
  if(save?.story?.flags?.co_friends){
    const id="jake-mcburp",name="Jake McBurp";
    characters[id]="./assets/sprites/"+id+".png";
    if (!portraits.has(name)) portraits.set(name,{src:"./assets/art-staging/dialogue-portraits/portraits/jake-mcburp.png"});
    if (!portraits.has("Jake McBurp · burp")) portraits.set("Jake McBurp · burp",{src:"./assets/art-staging/dialogue-portraits/portraits/jake-mcburp-burp.png"});
    tap.npcs.push({id,name,character:id,x:19,y:8.65,facing:"south",dialogue:id});
  }
  tap.npcs.find(n=>n.id==="publican").dialogue="round_guild";
  office.npcs.find(n=>n.id==="mayor").dialogue="mayor";
  station(world.dry_arrival,"wake",19,11.25,"Ask about the wake");
  station(bridge,"lane",12,8,"Look along the lane");
  for(const r of [world.wild_halls,world.wild_depths]){
    for(const t of r.interactables){
      const message=({wl_survey:"Survey taken. Both floors charted.",wl_bound:"Three seals seated. The northern barrier sinks.",
        wl_crack:"A draught through the stone.",wl_book:"One book sits proud of the shelf.",wl_crypt:"The mortar’s loose."})[t.id];
      if(message)t.device.message=message;
      if(t.id==="wild_threshold")t.device.lockedMessage="Something still guards the passage.";
    }
  }
  world.wild_halls.conversations.wl_fire_hint.variants[0].lines[0].text="Turn a torch and its clockwise neighbour changes too. Let all four burn.";
  world.wild_depths.conversations.wl_tablet.variants[0].lines[0].text="The vessel received the flame. The flame warmed the stone. The stone returned an echo.";
  world.wild_halls.rules.find(r=>r.flag==="wl_exposed").message="A brass handle behind the staves.";
  const crate="Crate open. The cart is clear.";
  bridge.targets.find(t=>t.id==="cargo").breakMessage=crate;
  bridge.interactables.find(i=>i.id==="cargo").device.message=crate;
  station(village,"notice",17.5,9,"Read notice");
  station(village,"cottage",38,26.75,"Visit the cottage",2.5,1.5);
  station(village,"margin",35.5,27,"Read margin");
  station(world.dry_fields,"nest",26,10,"Search nest",2);
  station(office,"search",12,7.45,"Show Granny’s number",2);
  station(office,"circular",15,7.5,"Read circular");
  station(office,"tc4_rts_mayor",13.8,7.5,"Request outgoing records");
  station(office,"tc4_rts_records",9.5,7.5,"Inspect freight records and counterfoils");
  station(tap,"tc4_rts_hare_mark",5,11.25,"Inspect Hare mark");
  station(tap,"tc4_rts_shelf",7,7.5,"Inspect collection shelf");
  station(woods,"fitting",34,49,"Examine fitting");
  const east=woods.exits.find(e=>e.id==="east");
  east.when={...east.when,t5_package_declined:true};
  east.lockedMessage="The freight road is closed.";
  station(hall,"desk",82,64,"Look at desk");
  station(vault,"reliefs",40,48,"Read dispatch reliefs",3);
  for(const rule of hall.rules)if(rule.flag==="uw_hook_access")rule.message="Brass glints behind the staves.";
  hall.freightRide=hall.exits.find(e=>e.id==="freight").to;
  hall.exits=hall.exits.filter(e=>e.id!=="freight");
  hall.hints=[["uw_twin","The Twin Gate is open. Take the northeast stairs."]];
  hall.hint="Two marks. Two catches.";
  for(const [id,text] of Object.entries({
    uw_hook:"The western weight drops. Hook catch clear.",uw_wheel:"The eastern weight drops. Wheel catch clear.",
    uw_complete:"Lift online.",uw_memo:"Replacement Wardens must present the previous Warden’s seal.",
    uw_survey:"Dungeon Survey • floor plans added to journal.",uw_drain:"The vault and reservoir drain. A passage opens.",
    uw_keeper:"Keeper’s Key. Supply gate open.",uw_note:"Stocktake, Thursday. One missing wall. Nobody charged.",
    uw_diagram:"Blue runs under pressure. Brass returns to tank. Supply the northwest wheel.",
    uw_invoice:"Five measures to the lift. Anything heavier is to be entered in the accident book.",
    uw_plaque:"Load the goods. Secure the load. Raise it. Announce delivery.",
    uw_west:"West bank isolated.",uw_east:"East bank isolated."
  })){
    const device=[hall,works,vault].flatMap(r=>r.interactables).find(i=>i.id===id)?.device;
    if(device)device.message=text;
  }
  hall.interactables.find(i=>i.id==="uw_complete").device.lockedMessage="Socket empty. Freight Warden’s Seal required.";
  works.rules.find(r=>r.flag==="uw_pressure").message="The regulator gate slides open. Return flowing to tank.";
  vault.bossReward.message="Freight Warden’s Seal recovered.";
  world.wild_depths.bossReward.message="Seal of Echoes recovered. The Echo passage opens.";
  world.wild_halls.bossReward.message="The gate is quiet.";
  works.enemies.find(e=>e.id==="uw_foreman").hp=24;
  vault.enemies.find(e=>e.id==="uw_warden").hp=30;
  const gauge=hall.conversations.tc3_bitter_cask;
  if(gauge)gauge.variants.at(-1).lines[0].choices[1].lines.length=1;
  return world;
}

export function stationScene(target,story){
  if(target.door)return null;
  if(target.run){
    const scene=runScene(target.run,story.get);
    if(scene)return scene;
  }
  const g=story.get, key=target.dialogue??target.id;
  switch(key){
    case "round_guild":return g("co_publican")?"bar":"publican";
    case "mayor":case "search":return !g("co_recipe")?"early_office":g("co_route")&&key==="mayor"?"office":g("t5_search")?"desk_menu":"mayor";
    case "nest":return g("co_recipe")?"egg":g("co_fields_clear")?"nest":"busy";
    case "cottage":return g("t5_plan")&&!g("co_brew")&&g("co_recipe")&&g("round_hops")&&g("round_water")&&g("round_vessel")?"brew":"home";
    case "forest-load":return g("round_hops")?"wrapped":g("forest_camp")?"hops":"camp";
    case "forest-shrine":return g("round_offering")?"bowl":g("co_brew")?"pour":g("round_water")?"promise":"water";
    case "fitting":return g("uw_pressure")?"trickle":"fitting";
    case "tc4_tally":return "tally";
    case "uw_complete":return !g("uw_complete")?null:!g("t5_lift_seen_once")?"lift":g("co_manifest")?"ride":g("t5_examined")?"signature":"examine";
    case "cart":return g("round_tasting")?"cart":!g("cart_open")?"strapped":g("t5_rope")?"knot":"rope";
    case "round_seller":return !g("round_exposed")&&g("round_tasting")&&!evidence(g).missing.length?"seller":"advert";
    case "round_porter":return g("round_tasting")?"flask":"porter";
    case "round_barrel":return g("round_tasting")?"barrel":"water_cask";
    case "round_traveler":return g("co_supper")?"traveller":null;
    case "dry-laundry":return g("round_mended")?"seam":g("round_linen")?"mend":g("round_missing")?"thread":"laundry";
    case "round_linen":return g("round_linen")?"pillar":"linen";
    case "tc3_bitter_table":return g("tc3_bitter_paid")?"callback_"+(g("tc3_bitter_verdict")-1):g("tc3_bitter_book")?"verdict":!g("tc3_bitter_accepted")?"dispute":g("round_hops")&&g("round_water")?"late":"early";
    case "tc3_bitter_locker":return g("tc3_bitter_fight")&&!g("tc3_bitter_book")?"locker":null;
    case "jake-mcburp":return !g("t5_jake_met")?"jake_intro":g("tc3_bitter_paid")&&!g("t5_jake_ack")?["","jake_mike","jake_mark","jake_together"][g("tc3_bitter_verdict")]:"topics";
    case "tc4_rts_hare_mark":return !g("co_supper")?"table":g("tc4_rts_started")?"table_lead":"hare";
    case "tc4_rts_mayor":return g("tc4_rts_requested")?"requested":"request";
    case "tc4_rts_records":return g("tc4_rts_outgoing")?"paired":"dockets";
    case "tc4_rts_shelf":return g("tc4_rts_complete")?"waiting":g("tc4_rts_letter_ready")?"letter":g("tc4_rts_sorted")?"shelf":"counter";
    default:return target.t5?key:null;
  }
}
// Only speakers with a currently actionable quest beat receive an icon.
export function questMarker(npc, story, state) {
  const g = story.get;
  const scene = stationScene(npc, story);
  if (npc.run && ["dray","carter","stamp"].includes(scene)) return "main";
  if (npc.homeRoom) {
    if (npc.homeRoom !== state.room.id || g(npc.joinedWhen)) return null;
    if (npc.id === "melvin" && g("co_gravy") && !g("co_seal")) return "main";
    if (npc.id === "pants" && g("co_publican") && !g("co_friends")) return "main";
  }
  if (npc.id === "publican") {
    if (scene === "publican" || (scene === "bar" && g("round_offering") && !g("t5_received"))) return "main";
    if (scene === "bar" && !g("round_cask_member") && (g("round_exposed") || !g("round_tasting"))) return "side";
  }
  if (npc.id === "mayor") {
    if (scene === "mayor" || (scene === "desk_menu" && !g("co_route"))) return "main";
    // The outgoing-record request is the interaction just beside the mayor.
    const request = state.interactables.find(t => t.id === "tc4_rts_mayor");
    if (g("tc4_rts_started") && !g("tc4_rts_complete") && request && stationScene(request, story) === "request") return "side";
  }
  // Mike and Mark share this conversation. Marking Mike avoids two icons for one quest.
  if (npc.id === "mike-mcgurk" && (scene === "dispute" || scene === "verdict")) return "side";
  if (npc.id === "visitor" && scene === "seller") return "side";
  return null;
}

export function syncReturnToSenderStations(state,story){
  const g=story.get;
  const visible={wake:g("co_seal")&&!g("t5_wake"),lane:g("co_assist")&&!g("t5_lane"),dry_cottage_east:g("co_friends"),cottage:g("co_friends"),margin:g("co_friends"),
    tc4_rts_mayor:g("tc4_rts_started"),tc4_rts_records:g("tc4_rts_requested")};
  state.interactables=state.interactables.filter(i=>!i.t5).concat(state.room.interactables.filter(i=>i.t5&&(!(i.id in visible)||visible[i.id])));
  const east=state.room.id==="dry_forest"&&state.room.exits.find(e=>e.id==="east");
  if(east){
    const missing=[!g("round_hops")&&"wild hops",!g("round_water")&&"spring water"].filter(Boolean);
    if(state.room.emptyRun && needsTally(g))missing.push(g("t5_brass")&&g("t5_dray")?"Odo’s stamp at the southern fork":"an empties pass · see the village Traveler");
    east.lockedMessage=missing.length?"Still needed: "+missing.join(", "):"The representative is waiting by the freight road.";
  }
}

export function talkPrompt(t,s){
  const key=stationScene(t,s);
  if(t.id==="uw_complete"&&!key&&s.get("uw_seal"))return "Restore freight lift";
  if(t.id==="search"&&s.get("t5_search"))return s.get("co_route")?"Review freight records":"Resume freight search";
  return ({take_brass:"Steady the stool",stamp:"Stamp the tally",dray:"Ask about the freight gate",carter:"Ask about empties",bar:s.get("round_offering")&&!s.get("co_supper")?"Present the Hare’s jug / Guild":"Ask about the Bottomless Cask",
    brew:"Brew Granny’s recipe",pour:"Pour the first serving",examine:"Examine jug",signature:"Unfold",ride:"Ride lift to the woods",
    dispute:"Settle a brewing dispute",verdict:"Settle a brewing dispute",mend:"Mend the seam",water:"Ask for water",cart:"Taste water / Inspect fastening",
    rope:"Inspect fastening",strapped:"Inspect fastening",laundry:"Inspect Melvin’s peg",linen:"Inspect blue thread",
    flask:"Try flask",barrel:"Taste west cask",mayor:"Show Granny’s number"})[key]??(t.id==="jake-mcburp"?"Chat with Jake":null);
}

export function roundGoal(story,room,pad){
  if(room.witnessRoad)return witnessGoal(room,story);
  const g=story.get;
  const goal=mergeReturnToSenderGoal(campaignGoal(story,room,pad),story,null);
  if(room.plan?.wild){
    goal.clues=goal.clues.filter(c=>!c.startsWith("Hint"));
    if(room.id==="wild_depths")return goal;
    if(room.plan.wicks) {
      goal.clues=["Each lamp changes itself and the lamps one groove away. Light the whole group."];
      if(!g("wild_guard")) goal.navigation={id:"wl_search",search:true,label:"Wild Labyrinth"};
      if(g("wl_seen_hub")&&!g("wl_echo")) {
        goal.text=!g("wl_stone")||!g("wl_flame") ?
          "Recover "+[!g("wl_stone")&&"Stone to the west",!g("wl_flame")&&"Flame to the east"].filter(Boolean).join(" and ")+". Follow the low passages." :
          g("wl_song")?"Face the Echo Custodian north of the altar.":"Light the five lamps in the Rotunda for Echoes.";
        return goal;
      }
    }
    if(!g("wl_seen_hub"))goal.text="A stranger bought me a pint in Ireland. I woke up here. Find a way out.";
    else if(!g("wl_bound")&&!g("wild_guard")){
      const missing=["Stone","Flame","Echoes"].filter((_,i)=>!g(["wl_stone","wl_flame","wl_echo"][i]));
      goal.text=missing.length?"Fit the seals to the Rotunda altar. Still needed: "+missing.join(", ")+".":"Place the three seals at the Rotunda altar.";
    }
    return goal;
  }
  if(goal.roundStep==="co_friends")goal.text="The roads won’t take me home. Ask the Hare family at the eastern cottage.";
  if(goal.roundStep==="co_brew")goal.text="Bring the jug back to Farty’s cottage on Eastern Lane.";
  if(goal.roundStep==="co_recipe"&&g("co_fields_clear"))goal.text="Search the nest in the Common Fields.";
  if(goal.roundStep==="co_route"&&g("t5_search"))goal.text="Resume the freight search at the Village Office.";
  if(goal.roundStep==="co_supper"){
    if(room.id==="dry_tap")goal.text="Present the Hare’s jug to the publican at the bar.";
    if(room.id==="dry_village")goal.text="Bring the jug to the Dry Tap under the tankard sign.";
  }
  if(goal.roundStep==="round_hops"||goal.roundStep==="round_water"){
    const need=g("round_hops")?"spring water":g("round_water")?"wild hops":"wild hops and spring water";
    goal.text="Gather "+need+" in the Rotten Woods. Granny’s jug is on the old freight lift to the east.";
  }
  if(goal.roundStep==="co_manifest"){
    // Both routes need the meeting in the Woods before the east exit opens.
    if(!g("t5_package_declined")&&!g("visited_underworks")&&!g("uw_complete"))
      goal.navigation={id:"t5_freight_road",room:"dry_forest",label:"Eastern freight road"};
    if(g("uw_complete"))goal.text=g("t5_examined")?"Unfold the slip at the freight lift.":"Inspect the jug on the platform.";
    else goal.text=g("uw_seal")?"Return to the Great Freight Lift with the Seal.":
      g("uw_regulator")?g("uw_oath")?"Claim the Freight Warden’s Seal.":"Read the dispatch reliefs. Open the Warden’s Vault.":
      g("uw_pressure")?"Get past the Shift Foreman.":g("uw_twin")?"Restore the safe return. Check the pump circuit and freight scales.":
      g("visited_underworks")?"Inspect the lift socket and the Twin Gate.":"Follow the eastern freight road in the Woods. Restore the lift to recover Granny’s jug.";
    goal.local=room.id==="uw_1"&&!g("uw_twin")?(g("uw_hook")?"Twin Gate • Wheel":g("uw_wheel")?"Twin Gate • Hook":"Two marks. Two catches."):
      room.id==="uw_2"&&!g("uw_pressure")?(g("uw_drain")?"Return clear. The pointer won’t hold. Check the east freight scales.":g("uw_feed")?"Turn the drain crank by the wheel.":g("uw_balance")?"Pointer steady. Return still flooded. Trace the west supply.":"Check the pump circuit and freight scales."):undefined;
  }
  if(g("co_recipe")&&!g("co_brew"))goal.protectedIngredients=[g("round_hops")&&"Wild hops",g("round_water")&&"Spring water"].filter(Boolean).join(" · ");
  for(const q of goal.sides||[]){
    if(q.id==="cask"&&g("round_tasting")&&!g("round_exposed")){
      const {notes,lead}=evidence(g);q.evidence=notes.join(" ");q.text=notes.join(" ")+" "+lead;
    }
    if(q.id==="linen"&&g("round_missing")&&!g("co_route")&&!g("round_linen"))q.text="The blue thread leads beyond the north road. It’s closed until the mayor clears the route.";
    if(q.id==="taste"&&g("tc3_bitter_accepted")&&!g("tc3_bitter_book")){
      if(!g("round_water")||!g("round_hops"))q.text="Look beyond Survey when the freight road opens.";
      else if(goal.navigation?.id==="t5_freight_road")q.text="Follow the eastern freight road in the Rotten Woods to reach the Receiving Halls.";
      else if(g("tc3_bitter_calibrated")&&!g("tc3_bitter_fight"))q.text="Get past the tasting steward.";
      else if(!g("tc3_bitter_seen_gauge"))q.text="Receiving Halls • inspect the tasting sign on Survey’s south wall.";
    }
  }
  return room.emptyRun ? runGoal(goal,story,room) : goal;
}

// The journal reveals one extra level only when requested. No solved
// switch or secret location is used as a compass waypoint.
export function puzzleHelp(room,g,p){
  const id=room.id;
  if(room.plan?.wicks){
    const help=room.plan.wicks.find(w=>!g(w.done) && (!w.when||Object.keys(w.when).every(g)) &&
      Math.hypot(p.x-w.x,p.y-w.y)<13);
    return help && [help.title,"Only direct neighbours change. A second touch undoes the first.",help.hint];
  }
  if(id==="wild_halls"){
    if(!g("wl_divided")&&g("wl_seen_west")&&(g("wl_lit")||p.x<52))
      return ["Stone","The halves have separate catches.","Break the barrels by the western handle. Pull it and push the rail cask east onto the plate."];
    if(!g("wl_lit")&&g("wl_seen_east"))return ["Flame","Watch the neighbour each time.","Reset. Turn East, then South."];
  }
  if(id==="wild_depths"&&!g("wl_song"))return ["Echoes","What received the flame?","Vessel, Flame, Stone, Echo."];
  if(id==="uw_1"&&!g("uw_twin")){
    if(!g("uw_hook")&&(g("uw_wheel")||p.x<48))return ["Hook","Look behind the casks in the western hall.","Break the row in front of the concealed Hook and pull the lever."];
    return ["Wheel","Follow the scuffs inside Gearworks.","Push the cask onto the east plate. Pass the partition and turn the Wheel."];
  }
  if(id==="uw_2"&&!g("uw_pressure")){
    if(!g("uw_feed")&&(p.x<56||g("uw_balance")))return ["Pump circuit","Find where the moving water stops.","A to east pipe. B to upper pipe. C to waterwheel."];
    if(!g("uw_balance"))return ["Freight scales","They’re measures, not a count of crates.","Unload. Push the two and three all the way onto their plates."];
  }
  if(id==="uw_3"&&!g("uw_oath"))return ["Dispatch","Start at the lift end of the reliefs.","Cask → Hook → Wheel → Bell."];
}
