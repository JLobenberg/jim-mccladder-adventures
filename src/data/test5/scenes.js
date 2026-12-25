import { needsTally, runScenes } from "./emptyRun.js";
import { lines } from "./lines.js";
import { optionalScenes } from "./sides.js";
import { freightAccess } from "../lastRound.js";

export const say = (text, speaker="") => [[speaker,text]];
export const option = (text,next,set) => ({text,next,set});
export const leave = option("Leave");
export const leaves = ["inward","outward","warrant","finding","appointment"];
export const notices = ["Public freight facilities proposed for disposal. Objections at final inspection.", "Disposal suspended pending inquiry."];
const actions = ["Match Granny’s number","Turn to the house’s outward book","Read the warrant","Examine finding","Compare appointment"];

// Rebuild at beat boundaries. Only a scene name and a line number ever
// cross storage, so unfinished choices cannot commit effects on reload.
export function sceneBook(story) {
  const g=story.get, book={};
  function add(id,rows=lines[id],set,next,choices,cancel=false) {
    book[id]={rows,set,next,choices,cancel};
  }
  function talk(id,rows,set,next,choices) { add(id,rows,set,next,choices,true); }
  function note(id,text,speaker) { talk(id,say(text,speaker)); }
  for(const id of ["wild_pint","wild_wake","chicken","gravy","walk","assist","tap","publican","pies","friends"]) {
    const flag="co_"+id.replace("wild_","");
    add(id,lines[id],{[flag]:true,...(id.startsWith("wild_")?{[id]:true}:{})},id==="pies"?"friends":null);
  }
  add("cell_pub",[["Jim","Ah, sure, I don't suppose there's a pub in this bloody prison, is there?"]],{cell_pub_pending:false});
  add("cell_free",[["Jim","That's it! Let's be gettin' out of here."]],{cell_free:true});
  add("house_entry",[["Jim","Ah, shite. This isn't going to be easy, is it?"]],{house_entry:true});
  add("chasm_view",[["look_out"],["Jim","Ah, shite. A great bloody chasm. Of course there's a chasm. There's always a chasm!"]],{chasm_view:true});
  add("arch_arrival",[["emerge"],["Jim","Ah. So that's that, then."],["Jim","Grass. Birds. A barstool. Now if I can find the rest of the pub, I can ask where I am."]],{arch_arrival:true});
  add("wild_inscription",g("wl_survey")?[lines.wild_inscription[0],["Jim","A map and no mention of a gents."]]:lines.wild_inscription,{wild_inscription:true});
  const meeting=g("in_threshold") ? [...lines.meeting.slice(0,9),
    ["Jim","I walked out through that stone gate down there."],
    ["Melvin","Through it? Those old gates only work in nursery rhymes. Did you bump your head?"],
    ["Jim","Only on the way out."],...lines.meeting.slice(9)] : lines.meeting;
  add("meeting",meeting,{co_leaf:true,co_affliction:true,co_seal:true});
  talk("wake",lines.wake,{t5_wake:true});
  talk("rope",lines.rope,{t5_rope:true});
  note("strapped","The crate’s strapped down.");
  note("knot","New rope. Old cart.");
  talk("lane",lines.lane,{t5_lane:true});
  add("entrance",lines.entrance,{}, "pies");
  add("fields",lines.fields,{t5_fields:true});
  add("flock",lines.flock,{t5_flock:true});
  note("busy","She’s still got reinforcements.");
  note("egg","The hen has laid an egg in the shape of an objection.");
  talk("nest",lines.nest,{co_recipe:true});
  note("notice",notices[Number(!!g("t5_suspended"))]);
  note("margin","Remove dismantling charge. The brass alone will cover it. A.B.","Blackmalt");
  note("home",g("co_brew")?"Mind you keep her upright.":"I’d like that table full again.","Mr. Farty Pants");
  note("early_office","If you’ve come about the roads, the answer’s still no.","Mayor McWuzzle");
  note("office",g("co_supper")?"Disposal suspended. Inquiry pending. I’ve put the certificate somewhere very unsafe.":"A working lift spoils his report. Get today’s receipt at the Dry Tap. Feed the bearers.","Mayor McWuzzle");
  talk("circular",lines.circular);
  talk("mayor",lines.mayor,{t5_search:true},"desk_menu");
  const index=Number(g("t5_leaf"));
  const read=leaves.slice(0,index).map((id,i)=>option(actions[i],"read_"+id));
  talk("desk_menu",say("Freight records"),null,null,[
    ...(!g("co_route")?[option(actions[index]??"Finish the search",leaves[index]??"route")]:[]),
    option("Close"),...(read.length?[option("Review records","review_leaves")]:[])]);
  talk("review_leaves",say("Freight records"),null,null,[option("Back","desk_menu"),...read]);
  leaves.forEach((id,i)=>{
    talk(id,lines[id],{t5_leaf:i+1},"desk_menu");
    talk("read_"+id,lines[id],null,"review_leaves");
  });
  talk("route",lines.route,{co_route:true});
  talk("fitting",lines.fitting,{t5_fitting:true});
  note("trickle","The outfall’s down to a trickle. The timber’s still rotten.");
  talk("hops",[...lines.hops,g("round_water")?["Jim","Now for that jug. Freight road east."]:["Melvin","The spring’s north of here."]],{round_hops:true});
  note("wrapped","Wild hops wrapped.");
  note("camp","Clear the camp before disturbing the load.");
  talk("water",[...lines.water,["Melvin",g("round_hops")?"Full to the neck. The freight road runs east.":"Full to the neck. We still need hops from the cart south of here."]],{round_water:true});
  note("promise","The first pour in the old jug. And supper.","Otherworld Custodian");
  note("bowl",g("co_supper")?"The smell of warm bread lingers.":"A warm light lingers in the empty bowl.");
  add("offer",lines.offer,{t5_package_declined:true});
  talk("desk",g("t5_shared_half")?[lines.desk[0],...lines.reconciled]:lines.desk);
  talk("tally",g("co_manifest")?say("I still read them from this side.","Melvin"):lines.tally);
  talk("grease",say("Dust on everything except that bolt. Someone’s laid it on a clean cloth.","Jim"),{t5_grease:true});
  talk("scuff",say("Same scuffs as a pub floor. Something heavy’s been rolled as far as that plate.","Jim"),{t5_scuff:true});
  add("joint",lines.joint,{t5_joint:true});
  add("provisions",lines.provisions,{t5_shared_half:true});
  talk("reliefs",["A cask prepared.","A hook takes the rope.","Hands turn a wheel.","A bell calls the receiver."].map(t=>["",t]).concat([["Melvin","The bell’s polished on the underside. Someone still reaches up there."]]));
  add("lift",lines.lift,{t5_lift_seen_once:true});
  talk("examine",lines.examine,{t5_examined:true});
  add("signature",lines.signature,{co_manifest:true,round_vessel:true});
  add("plan",lines.plan,{t5_plan:true});
  add("brew",lines.brew,{co_brew:true});
  add("pour",lines.pour,{round_offering:true});
  add("present",lines.present,{t5_received:true},"challenge");
  add("challenge",lines.challenge,{t5_suspended:true},"ruling");
  add("ruling",lines.ruling,{t5_withdrawn:true},"supper");
  add("supper",lines.supper,{co_supper:true,t5_register_pending:true},"register");
  add("register",lines.register,{t5_register_pending:false,t5_register_seen:true});
  talk("traveller",lines.traveller);
  optionalScenes({g,story,add,talk,note});
  runScenes({g,add,talk,note});
  return book;
}

export function safe(state) {
  const p=state.player;
  return !p.defeated && !p.knockTicks && !p.dodge && !p.attack &&
    !state.projectiles.some(e=>Math.hypot(e.x-p.x,e.y-p.y)<8) &&
    !state.hazards.some(e=>Math.hypot(e.x-p.x,e.y-p.y)<5) &&
    !state.enemies.some(e=>e.hp>0&&!e.disabled&&(e.mode!=="idle" || e.engaged)&&Math.hypot(e.x-p.x,e.y-p.y)<10);
}
export function nextScene(state,story) {
  const {room,player:p}=state,g=story.get;
  const near=(x,y,r=3.2)=>Math.hypot(p.x-x,p.y-y)<=r;
  if (!safe(state)) return;
  if(g("t5_register_pending")&&!g("t5_register_seen"))return "register";
  if(room.emptyRun && g("co_supper") && !g("t5_north"))return "north_road";
  if(g("tc3_bitter_book")&&!g("tc3_bitter_spoken"))return g("co_supper")?"later":"exchange";
  switch(room.id) {
    case "prison_block":
      if(!g("co_pint"))return "wild_pint";
      if(!g("co_wake"))return "wild_wake";
      // Only an actual unlock arms this beat. Old saves can already be outside.
      if(g("cell_pub_pending") && p.y<=20.5 && !g("t5_c01_first_spoken"))return "cell_pub";
      if(g("cell_open")&&!g("cell_free"))return "cell_free";
      break;
    case "tr_house":if(room.witnessRoad&&g("tr_house_seen_nine")&&!g("house_entry"))return "house_entry";break;
    case "last_threshold":if(!g("chasm_view"))return "chasm_view";break;
    case "wild_wicks":
    case "wild_halls":
      if(!g("co_pint"))return "wild_pint";
      if(!g("co_wake"))return "wild_wake";
      if(g("wl_seen_hub")&&!g("wild_inscription"))return "wild_inscription";
      break;
    case "dry_arrival":
      if(room.valleyArch && !g("arch_arrival"))return "arch_arrival";
      if(!g("co_chicken")&&near(16,12,4.6))return "chicken";
      if(g("co_first")&&!g("co_gravy"))return "gravy";
      if(g("co_gravy")&&!g("co_seal")&&near(19,11.25,3))return "meeting";
      break;
    case "dry_crossing":
      if(!g("co_walk"))return "walk";
      // Finish the elbow lunge before freezing the party for speech.
      if(g("co_help")&&!g("co_assist")&&!state.party?.some(c=>c.swing>0))return "assist";
      break;
    case "dry_village":
      if(!g("co_tap")&&!g("co_publican")&&near(14,14,5))return "tap";
      if(g("co_publican")&&near(38,27)){
        if(!g("co_friends"))return "entrance";
        if(g("round_vessel")&&!g("t5_plan"))return "plan";
      }
      break;
    case "dry_tap":
      if(!g("co_publican")&&near(12,6,3.5))return "publican";
      if(g("t5_received")&&!g("co_supper"))return g("t5_withdrawn")?"supper":g("t5_suspended")?"ruling":"challenge";
      break;
    case "dry_fields":
      if(!g("t5_fields"))return "fields";
      if(!g("t5_flock")&&!g("co_fields_clear")&&(state.waves.wait>0||state.waves.next>0))return "flock";
      break;
    case "dry_forest":
      if((!room.emptyRun||!needsTally(g))&&story.matches(freightAccess)&&!g("t5_package_declined")&&near(79,18,6))return "offer";
      break;
    case "uw_1":
      if(g("uw_complete")&&!g("t5_lift_seen_once"))return "lift";
      if(g("uw_hook_access")&&!g("t5_grease")&&near(26,22,7))return "grease";
      if(!g("uw_plate")&&!g("t5_scuff")&&near(70,30,6))return "scuff";
      break;
    case "uw_2": if(!g("t5_joint"))return "joint";break;
    case "uw_3": if(g("uw_regulator")&&!g("t5_shared_half"))return "provisions";break;
  }
}
