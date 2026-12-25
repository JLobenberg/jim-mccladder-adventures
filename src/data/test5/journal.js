import { isAwakening } from "../world/awakening.js";
// A read-only companion to roundGoal. Never infer the main story from a
// compass destination (it may be untracked, a side quest, or a shared road).
const chapters = {
  co_first: "Jim needs to find his way back to Ireland. A particularly disagreeable chicken stands between him and the road out of Barstool Meadow.",
  co_seal: "Jim needs directions, a drink and preferably an explanation. Somebody rummaging in the bushes might manage one of the three.",
  co_assist: "Melvin, a remarkably civil dead man, recognised the hare on the lead seal Jim kept from the sample. He thinks the publican at the Dry Tap can identify the brew.",
  co_publican: "Melvin got Jim across the bridge. The brewery seal tucked under the tankard handle is still Jim’s only link to that last pint in Ireland.",
  co_friends: "The roads home are closed. The publican recognised the Returning Hare, and Mr. Farty Pants’ family brewed it. Could another pint take Jim back?",
  co_recipe: "Jim hopes the Hare can get him home. Blackmalt would pay Farty’s bills for Granny’s recipes, but Farty wants to keep her collection house open. The hens have the book.",
  co_route: "Granny served the Hare from a special jug. Melvin remembers how to trace its number in the freight register. He’d like to know why.",
  round_hops: "Getting Granny’s jug up on the public lift would disprove Coddington’s finding. The friends also need wild hops and spring water to brew the Hare for a fresh delivery to the Dry Tap.",
  round_water: "Farty’s got the wild hops. Granny specified water from a spring deep in the Rotten Woods. Apparently, ordinary water would be taking liberties.",
  co_manifest: "A working public lift would disprove Coddington’s report. The friends need it to bring up Granny’s jug. They’ll still have to deliver the Hare in public and feed the bearers.",
  co_brew: "Melvin’s signature proves the jug was delivered years ago. To save the collection house, the friends must brew the Hare and prove they can deliver it today.",
  round_offering: "The Returning Hare is ready. Jim is desperate for a taste, but he gave the spring’s Custodian his word about the first pour.",
  co_supper: "The old receipt wasn’t enough. A delivery at the public counter and supper for the bearers could keep Granny’s collection house in business.",
  complete: "Disposal is suspended for now. Granny’s table is full again and Melvin has a place of his own. Jim hasn’t found his way home yet. He’s found two good men to help him look."
};
const register = [
  "Mayor McWuzzle found the old freight register. Melvin seems considerably more familiar with the filing system than the mayor.",
  "The register links Granny’s jug to the Great Freight Lift. Its receiver is listed as deceased. Melvin wants to see the signature.",
  "The Dry Tap took Granny’s beer at the public counter and the bearers got supper. A fresh receipt and supper today would let the village challenge disposal.",
  "Commercial freight can leave by special warrant. The mayor has confirmed that Jim does not qualify as freight.",
  "The commissioner declared the Great Freight Lift permanently inoperable. Something about the paperwork bothers Jim.",
  "Coddington declared the public lift beyond repair before tomorrow’s inspection. A working lift could prove him wrong. An old receipt alone won’t prove service today."
];

function labyrinth(g, room, x) {
  if (room.plan?.wicks) {
    if (g("wild_guard")) return "Jim’s got a pub to open back in Ireland. Outside that gate, someone might recognise the lead seal under his tankard handle.";
    if (g("wl_bound")) return "The Guardian’s on the inside of the gate. Jim reckons the stranger meant him to stay.";
    if (g("wl_echo")) return "The Custodian carried the one seal nobody inside could fetch off a shelf. All three belong in the Rotunda altar.";
    if (g("wl_song")) return "The north bars are open. The Custodian stands between Jim and the last seal.";
    if (g("t5_note_wl_bowl")) return "The hare under the bowl matches the mark on Jim’s tankard. Someone outside might know whose mark it is.";
    if (g("wick_ring")) return "Somebody saved a copy of a brewer’s mark. Look under the bowl beyond the Flame Vault bars.";
    if (g("wick_row")) return "Six days to work out the lock, and they left the answer for the next poor soul. Jim hopes they made it.";
    if (g("wick_lesson")) return "A holding room for witnesses. Jim remembers the barrel, the back door and how very interested the stranger was in buying him a pint.";
  }
  if (g("wild_guard")) return "The Guardian has fallen. Jim can finally find out where that extraordinary pint took him.";
  if (g("wl_bound")) return "The barrier has fallen. An enormous Guardian has taken personal offence.";
  if (g("wl_stone") && g("wl_flame") && g("wl_echo")) return "All three seals are Jim’s. With any luck the altar is easier to operate than everything leading up to it.";
  if (room.id === "wild_depths") {
    if (g("wl_echo")) return "The Seal of Echoes is safe. Even the upper halls are beginning to look inviting.";
    return g("wl_song") ? "The Sentinel Chamber is open. Unfortunately, somebody appears to have been left in charge." :
      "Somewhere in the depths lies the Seal of Echoes. Jim’s beginning to miss the noise of the pub.";
  }
  const west = g("wl_seen_west") && !g("wl_stone"), east = g("wl_seen_east") && !g("wl_flame");
  if (west && (!east || x < 52)) return "Whoever built the Stone Vault went to considerable trouble to keep its seal locked away. Jim would rather they hadn’t.";
  if (east) return "The Flame Gallery has seen better days. Jim would dearly like to leave it with the Flame Seal and both eyebrows.";
  if (g("wl_seen_hub")) return "The Rotunda altar bars the way out. Every missing seal is another delay in getting back to the bar.";
  return "A stranger offered Jim a magnificent pint in his local pub. He’s woken up in a decidedly less comfortable establishment.";
}

function freight(g) {
  if (g("uw_complete")) return g("t5_examined") ? "There’s a folded slip inside Granny’s jug. Melvin has been hoping for a signature." :
    "The lift has brought up Granny’s delivery. After all that trouble, Jim hopes the jug survived the journey.";
  if (g("uw_seal")) return "The Warden’s seal is theirs. At last they can bring the Great Freight Lift back to life.";
  if (g("uw_oath")) return "The vault stands open. The Freight Warden is the last official between Jim and Granny’s delivery.";
  if (g("uw_regulator")) return "The Foreman’s key opens the way down. The old works go deeper than Jim had hoped.";
  if (g("uw_pressure")) return "The works can run without fouling the stream. The Shift Foreman still has objections.";
  if (g("t5_joint")) return "Starting the works as they stand would foul the stream. Farty asked who’d put it right if Jim’s pint worked. Jim took the wet end.";
  if (g("uw_twin")) return "The Twin Gate is open, but the lift is silent. The trouble goes deeper than the Receiving Halls.";
  if (g("visited_underworks") || g("visited_uw_1")) return "Granny’s last delivery is stranded here. Every hour the lift stands idle helps the commissioner’s case.";
  return chapters.co_manifest;
}

function sideStory(q, g) {
  switch (q.id) {
    case "taste":
      if (q.done) return (["Jim settled the dispute.", "Jim sided with Mike. Mark’s back at the mash.", "Jim sided with Mark. Mike’s measuring the potato.", "Jim asked them to brew together. Their master’s chair still gets the best light."][g("tc3_bitter_verdict") || 0] || "The brewers have made peace.") + " Thursday’s brew gets half a potato.";
      if (g("tc3_bitter_book")) return "Forty pages on potatoes, and the important bit was inside the cover. Their master wanted Mike and Mark back at the same table.";
      if (!g("tc3_bitter_met") && !g("tc3_bitter_accepted")) return "Two voices carry across the Dry Tap. Whatever the brewers disagree about, neither is running short of breath.";
      if (!g("tc3_bitter_accepted")) return "Mike wants four ingredients. Mark wants a fifth. The fifth is a potato. Their late master’s notebook might settle it if Jim takes the job.";
      if (g("tc3_bitter_fight")) return "With the steward beaten, Jim can finally collect the notebook for Mike and Mark.";
      if (g("tc3_bitter_calibrated")) return "The tasting gallery is open. Its steward takes the protection of old recipes very seriously.";
      if (g("tc3_bitter_clue") || g("tc3_bitter_seen_gauge")) return "The brewers’ master left his mark on the Survey Office. Getting to his locker may take more than a discerning palate.";
      return "Mike McGurk insists on four ingredients. Mark McFlurp wants to add a potato. Jim promised to fetch their late master’s notebook to settle it.";
    case "linen":
      if (q.done) return "Mending the seam brought back the sound of someone reading to Melvin, pausing to pull the thread through. He remembers feeling safe.";
      if (g("round_linen")) return "Melvin’s washing turned up on a pillar. There’s a tear along the blue seam, and something about that stitch is familiar.";
      if (g("round_missing")) return "The wind took Melvin’s unmentionables north. He remembers the blue stitching rather better than most of his life.";
      return "Melvin’s still looking for his missing washing. He takes the matter very seriously.";
    case "cask":
      if (q.done) return "The seller is paying his customers back. Jim earned four Schnitzelcoins and a place in the Bottomless Cask by drinking water.";
      if (g("round_exposed")) return "The seller blamed the rinse water. Melvin pointed out he’d left the rinse in. Refunds have been promised.";
      if (!g("round_tasting")) return g("t5_declined") ? "The publican kept the sample of suspiciously thin ale in case Jim reconsiders." : "The publican needs a discerning palate. Jim considers himself exceptionally qualified.";
      if (g("round_barrel") && g("round_porter") && g("round_cart")) return "Jim’s tasted all three waters. The guild needs his verdict before it can demand refunds.";
      return "The guild suspects the seller is watering his ale. Jim’s comparing local waters to get the customers their money back.";
    case "return_to_sender":
      if (q.done) return "Melvin registered Jim’s letter home. It’s still waiting behind the bar. Nobody knows when it’ll be collected.";
      if (q.stage === "letter") return "Jim can’t leave the valley, but perhaps a letter can. He’s written home. Whether to send it is still up to him.";
      if (q.stage === "shelf") return "An empty jug waited at the Dry Tap for collection. The paperwork doesn’t say where it went.";
      if (q.stage === "sorting") return g("tc4_rts_outgoing") ? "They’ve found a shipment out of the Hare. Water took the address, but the office kept the stubs." : "The mayor produced the old records. Melvin knows freight paperwork better than he knows his own past.";
      return "Beer from the Returning Hare reached Jim’s pub somehow. Outgoing records might point the way home.";
    default: return "";
  }
}

export function context(goal, {room, player}, {get:g}, side) {
  if (side) return sideStory(side,g);
  if (goal.runContext) return goal.runContext;
  if (goal.number === 0) return labyrinth(g,room,player.x);
  const step = goal.roundStep;
  if (step === "co_recipe" && g("co_fields_clear")) return "The hens have reconsidered their authority over the property. Jim still needs Granny’s recipe before Farty signs it away.";
  if (step === "co_route" && g("t5_search")) return register[Number(g("t5_leaf"))] || register[0];
  if (step === "round_hops") {
    if (g("forest_camp")) return "The logging camp is clear. Farty’s wild hops are somewhere among the abandoned cargo.";
    if (g("round_water")) return "The Custodian supplied the water in exchange for the first pour and supper for everyone. Farty still needs the hops.";
  }
  if (step === "co_manifest") return freight(g);
  return chapters[step];
}

// Journal presentation only. Never change the goal used by the compass.
const headings = {
  co_first:"The meadow", co_seal:"A voice in the bushes", co_assist:"Bridge Road",
  co_publican:"The mark on the tankard", co_friends:"The brewers of the Hare",
  co_recipe:"Granny’s recipe", co_route:"The missing jug", round_hops:"Gathering ingredients",
  round_water:"The woodland spring", co_manifest:"The Great Freight Lift",
  co_brew:"A fresh delivery", round_offering:"Jim’s promise", co_supper:"Proof of service"
};
export function journalStep(goal,{get:g},side,room) {
  if(side){
    let objective=side.text;
    if(side.id==="taste" && !g("tc3_bitter_accepted"))
      objective="Speak to the two brewers at the east table in the Dry Tap.";
    if(side.id==="linen" && g("round_missing") && !g("co_route") && !g("round_linen"))
      objective="Get clearance from the mayor at the Village Office before following the thread north.";
    if(side.id==="cask" && g("round_tasting") && !g("round_exposed")){
      const places=["the west cask at the Dry Tap","the village porter’s flask","the cart on Bridge Road"];
      const missing=["round_barrel","round_porter","round_cart"].findIndex(k=>!g(k));
      return {objective:missing<0?"Question the ale seller east of the village square.":"Sample the water from "+places[missing]+".",
        evidence:side.evidence};
    }
    if(side.id==="return_to_sender" && side.stage==="shelf")
      objective="Check the collection shelf behind the bar at the Dry Tap for docket 185.";
    return {objective};
  }
  const step=goal.roundStep;
  if(goal.runHeading)return {heading:goal.runHeading,objective:goal.text};
  let objective=goal.text;
  if(goal.number===0 && !g("wl_seen_hub") && !g("wl_bound") && !g("wild_guard") && isAwakening(room?.id))
    objective="Follow the passage north and look for a way out.";
  if(step==="co_friends")objective="Follow Eastern Lane southeast to the cottage. Ask Mr. Farty Pants about the Returning Hare.";
  if(step==="co_route" && g("t5_search"))
    objective="At the Village Office, "+(["match Granny’s number","check the outward book","read the warrant","examine the finding","compare the inspection appointment"][Number(g("t5_leaf"))] || "finish the freight search")+".";
  if(step==="round_hops"||step==="round_water"){
    const tasks=[];
    if(!g("round_hops"))tasks.push(g("forest_camp")?"Search the logging cart for wild hops.":"Look for wild hops at the western logging camp in the Rotten Woods.");
    if(!g("round_water"))tasks.push("Ask the Custodian at the shrine north of the camp for spring water.");
    objective=tasks.join(" ");
  }
  if(step==="co_manifest" && !g("visited_underworks") && !g("uw_complete") && g("t5_package_declined"))
    objective="Enter the Receiving Halls through the eastern freight gate in the Rotten Woods.";
  return {heading:headings[step],objective};
}

// Compare durable milestones only. Waypoints, pins, hints and the player's
// location can change without changing the job.
const milestones = {
  prison_block:["cell_watch","cell_open"],
  tr_house:["tr_hub","tr_st_kitchen","tr_st_goods","tr_st_records","tr_form","tr_porter","tr_road"],
  tr_goods:["tr_st_goods"],
  last_threshold:["span"],
  wild:["wild_inscription","wl_stone","wl_flame","wl_echo","wl_bound","wild_guard"],
  co_recipe:["co_fields_clear"],
  round_hops:["round_water","forest_camp"],
  co_manifest:["t5_package_declined","uw_twin","uw_pressure","uw_regulator","uw_oath","uw_seal","uw_complete","t5_examined"],
  cask:["round_tasting","round_barrel","round_porter","round_cart","round_exposed"],
  taste:["tc3_bitter_accepted","tc3_bitter_calibrated","tc3_bitter_fight","tc3_bitter_book"],
  linen:["round_missing","round_linen"],
  return_to_sender:["tc4_rts_started","tc4_rts_requested","tc4_rts_outgoing","tc4_rts_sorted","tc4_rts_letter_ready"]
};

export function objectiveUpdates(story, read, room) {
  function snapshot() {
    const goal=read(false);
    const step=goal.number===0 && !room?.witnessRoad?"wild":goal.roundStep;
    const key=id=>id+":"+(milestones[id]||[]).map(flag=>Number(!!story.get(flag))).join("");
    const sides=new Map();
    for(const q of goal.sides||[]){
      if(q.done || !milestones[q.id] || !story.get(milestones[q.id][0]))continue;
      sides.set(q.id,{key:key(q.id),q});
    }
    return {goal,main:key(step),sides};
  }
  let prev=snapshot(), version=story.version, card=null, last=null, elapsed=0;
  return (hidden,now)=>{
    if(version!==story.version){
      const next=snapshot();
      version=story.version;
      const main=next.main!==prev.main;
      const side=[...next.sides.values()].find(({key,q})=>prev.sides.get(q.id)?.key!==key)?.q;
      if(card?.id && !next.sides.has(card.id))card=null;
      if(main || (side && !(card && !card.id && !elapsed))){
        const q=main?null:side;
        const complete=next.goal.roundStep==="complete" && main;
        const text=complete ? (story.get("t5_trade_arrived")?"Arrived in Trade Town.":"Explore the valley.") : journalStep(next.goal,story,q,room).objective;
        const label=main?"Main Objective Updated":prev.sides.has(q.id)?"Side Objective Updated":"New Side Quest";
        card={id:q?.id,label,text,compact:false};
        last=null;
        elapsed=0;
      }
      prev=next;
    }
    if(hidden || !card){last=null;return null;}
    if(last!==null)elapsed+=now-last;
    last=now;
    if(elapsed>=4500)card=null;
    else if(elapsed>=3000 && !card.compact)card={...card,compact:true};
    return card;
  };
}
