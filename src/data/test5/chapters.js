// Fork the verified route snapshots, never a player's Test 4 save.
import { chapters as comparison } from "../test4Chapters.js";

import { PRISON } from "../world/awakening.js";
import { cellStart } from "./witnessRoad.js";

const snapshots = structuredClone(comparison);
for (const {save} of Object.values(snapshots)) {
  const f = save.story.flags;
  save.story.visits = {};
  if(f.wild_crossed)Object.assign(f,{in_threshold:true,arch_sealed:true,arch_arrival:true});
  for (const k of Object.keys(f)) if (/^(line_|co_tc4_|pie_banter)/.test(k)) delete f[k];
  if (f.co_route) Object.assign(f, {t5_fields:true,t5_flock:true,t5_leaf:5,t5_search:true});
  if (f.visited_underworks) f.t5_package_declined = true;
  if (f.uw_complete) Object.assign(f, {t5_joint:true,t5_shared_half:true,t5_lift_seen_once:true,t5_examined:true,t5_plan:true});
  if (f.co_supper) Object.assign(f, {t5_received:true,t5_suspended:true,t5_withdrawn:true,t5_register_seen:true});
  if (save.room === "dry_tap") f.t5_visit = 1;
}

// Rewind the Woods snapshot to the office briefing that opens the investigation.
const investigation = structuredClone(snapshots.woods);
investigation.label = "Village Investigation";
const {save} = investigation;
save.room = "dry_office";
Object.assign(save.player, {x:12, y:12});
const flags = save.story.flags;
delete flags.visited_dry_forest;
delete flags.patrol_dry_forest;
delete flags.co_route;
Object.assign(flags, {t5_scene_route:true, t5_beat:0});

// Supper is over and the north road is open: the first step onto the town bridge.
const town = structuredClone(snapshots.letter);
town.label = "Trade Town";
town.save.room = "trade_square";
Object.assign(town.save.player, {x:56, y:85});
Object.assign(town.save.story.flags, {t5_north:true, t5_trade_arrived:true});

const {labyrinth, meadow, tap, ...later} = snapshots;
labyrinth.label="The Prison Block";
labyrinth.save.room=PRISON;
Object.assign(labyrinth.save.player,cellStart);
for(const key of Object.keys(labyrinth.save.story.flags))
  if(key.startsWith("wl_") || key==="visited_wild_halls")delete labyrinth.save.story.flags[key];
export const chapters = {labyrinth, meadow, tap, investigation, ...later, town};
