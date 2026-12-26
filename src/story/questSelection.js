// The saved value is a stable ID, never a row index. 0 restores the main
// route. Return to Sender already owns 1, including in older saves.
import { freightAccess } from "../data/lastRound.js";
import { fillText } from "./story.js";

// An explicit opt-out survives room loads and is distinct from an expired pin.
export const NO_QUEST = -1;

function target(room, id, label) {
  return {room, id, label, target:id};
}

function taste(story, main, goal) {
  const {get} = story;
  if (!get("tc3_bitter_accepted")) return;
  if (get("tc3_bitter_book")) return target("dry_tap", "mike-mcgurk", "Brewers’ table");
  // Test 6 follows the rescue before collecting brewing ingredients. The
  // older routes still require both, and keep the same early side-quest help.
  if(goal?.ingredientsOptional&&!get("co_route"))return main;
  if(goal?.ingredientsOptional&&!get("t5_empty_run")&&!get("visited_underworks")&&!get("co_manifest"))return main;
  if (!goal?.ingredientsOptional&&!story.matches(freightAccess)) {
    if (!get("co_route")) return main;
    if (!get("round_hops")) return target("dry_forest", "forest-load", get("forest_camp") ? "Logging cart" : "Logging camp");
    return target("dry_forest", "forest-shrine", "Woodland spring");
  }
  if ((!goal?.ingredientsOptional && main?.emptyRun) || main?.id === "t5_freight_road") return main;
  if (get("tc3_bitter_fight")) return target("uw_1", "tc3_bitter_locker", "Tasting locker");
  if (get("tc3_bitter_calibrated")) return target("uw_1", "tc3_bitter_steward", "Gallery steward");
  if (get("tc3_bitter_clue")) return target("uw_1", "tc3_bitter_cask", "Tasting cask");
  return target("uw_1", "tc3_bitter_docket", get("tc3_bitter_seen_gauge") ? "Tasting docket" : "Survey · South wall");
}

function linen({get}, main) {
  if (get("round_linen")) return target("dry_village", "laundry", "Washing line");
  if (!get("round_missing")) return;
  return get("co_route") ? target("dry_forest", "round_linen", "Blue thread") : main;
}

function cask({get}) {
  if (!get("round_tasting")) return;
  if (get("round_exposed")) return target("dry_tap", "round_guild", "Publican");
  if (!get("round_barrel")) return target("dry_tap", "round_barrel", "West cask");
  if (!get("round_porter")) return target("dry_village", "porter", "Porter’s flask");
  if (!get("round_cart")) return target("dry_crossing", "cart", "Bridge Road cart");
  return target("dry_village", "visitor", "Ale seller");
}

function rounds({get}, main) {
  if (get("cart_route")) return get("co_knocking") ? target("dry_forest","forest-load","Logging cart") : main;
  if (get("cart_cache")) return get("orchard_clear") ? target("dry_orchard","cache","Orchard stores") :
    {room:"dry_orchard",id:"orchard_clear",label:"Orchard hens"};
  if (!get("cart_note")) return target("dry_crossing","cart","Overturned cart");
  if (!get("co_assist")) return main;
  return {room:"dry_tap",id:"delivery_followup",label:"Publican",x:12,y:7.25};
}

function seedlings({get}) {
  if (get("farm_paid")) return; // Making backpack space has no map location.
  return get("farm_clear") ? target("dry_village","garden_farmer","Farmer Kit") :
    {room:"dry_village",id:"farm_clear",label:"Kit’s garden",x:12,y:24};
}

// The original pilot has parallel jobs, with no designated main quest.
// Use the journal's own start, completion and text conditions.
export function pilotGoal(quests, story) {
  const sides = quests.filter(q => story.matches(q.started)).map(q => {
    const done = story.matches(q.done);
    const step = q.objective.find(o => story.matches(o.when));
    return {id:q.id,title:q.title,objective:true,done,text:done ? "Done." : fillText(step?.text || "",story)};
  });
  return {pilot:true,sides};
}

function clearing(id, label) { return target("clearing_01", id, label); }

function ledger({get}) {
  if (get("q_ledger_found")) return clearing("melvin","Melvin");
  if (!get("wall_checked")) return clearing("wall-gap","Unfinished wall");
  if (!get("cluster_rock_checked")) return clearing("rock-cluster","Big rock");
  if (!get("cluster_bush_checked")) return clearing("bush-cluster","Bushes");
}

function fence({get}) {
  if (get("q_fence_checked")) return clearing("mr-farty-pants","Mr. Farty Pants");
  if (!get("fence_checked")) return clearing("pen-fence","Southeast fence");
  if (!get("path_checked")) return clearing("trail-east","Stone path");
}

function audit({get}) {
  if (!get("sign_back_read")) return get("cottage_checked") ? clearing("signpost","Signpost") : clearing("cottage","Cottage");
  if (!get("trail_north_checked")) return clearing("trail-north","North trail");
  if (!get("path_checked")) return clearing("trail-east","Stone path");
  return clearing("melvin","Melvin");
}

function tapKey({get}) {
  if (!get("woods_patrol_cleared")) return target("rotten_woods_01","toppled-cart","Cart patrol");
  if (!get("q_woods_key_found")) return target("rotten_woods_01","hollow-stump","Hollow stump");
  return target("rotten_woods_01","brewery-gate","Brewery gate");
}

const routes = {
  taste: { trackingId:2, next:taste },
  cask: { trackingId:3, next:cask },
  linen: { trackingId:4, next:linen },
  rounds: { trackingId:5, next:rounds },
  seedlings: { trackingId:6, next:seedlings },
  ledger: { trackingId:7, next:ledger },
  fence: { trackingId:8, next:fence },
  audit: { trackingId:9, next:audit },
  "tap-key": { trackingId:10, next:tapKey }
};

export function questSelection(goal, story) {
  if (!goal || goal.test || goal.questPicker) return goal;
  const sides = (goal.sides || []).map(q => {
    const route = routes[q.id];
    if (!route || q.done) return q;
    const navigation = route.next(story, goal.navigation, goal);
    if (!navigation) return q; // A lead, not an accepted quest.
    return { ...q, trackingId:route.trackingId, navigation };
  });
  const choices = sides.filter(q => q.trackingId && q.navigation && !q.done);
  const pin = story.get("tracked_side");
  const active = choices.find(q => q.trackingId === pin);
  const nell = !!(goal.trackLedger || goal.trackDock);
  if (!goal.complete && (goal.navigation || nell)) choices.unshift({trackingId:0, title:goal.title.replace(/^MAIN · /,"")});
  const main = pin === NO_QUEST || (nell && !story.get("track_nell")) ? null : 0;
  return { ...goal, sides, navigation:pin === NO_QUEST ? null : active?.navigation ?? goal.navigation,
    questPicker:{ choices, nell, active:active?.trackingId ?? main } };
}
