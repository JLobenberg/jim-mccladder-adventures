import { isAwakening } from "../data/world/awakening.js";
import { findInteractable, objectBox } from "../sim/interact.js";
import { insideRect } from "../sim/freight.js";
import { objectiveCue } from "./ledgerCompass.js";
import { questWaypoint } from "./questWaypoint.js";

// The Journal owns the selected objective and the passage to its floor. Only
// refine local guidance. Never use a switch, puzzle answer or secret as a pin.
const localTasks = {
  co_first: "Face the chicken", co_seal: "Meet Melvin", co_assist: "Clear the crossing",
  co_publican: "Show the seal", co_friends: "Find the cottage", co_recipe: "Clear the fields",
  co_route: "Ask the mayor", round_hops: "Find wild hops", round_water: "Find spring water",
  co_brew: "Brew at the cottage", round_offering: "Visit the shrine", co_supper: "Bring the jug"
};
export const chamberAt = (room, player) => room.plan?.chambers.find(c => insideRect(player, c.rect))?.id;

export function destination(room, story, goal, cue, here) {
  const { get } = story;
  const nav = goal?.navigation;
  const local = (stage, label) => ({ stage, label, search: true });
  if (!cue) return null;
  if(room.witnessRoad)return {...cue,stage:cue.key};
  if (nav?.id === "t5_freight_road" && cue.search)
    return local(goal.questPicker?.active ? cue.key : "offer", cue.label);
  const point = (stage, label, p) => p ? { stage, label, x:p.x, y:p.y } : local(stage, label);
  const region = (stage, label, id) => {
    const chamber = room.plan.chambers.find(c => c.id === id);
    if (!chamber || here === id) return local(stage, label);
    const [l,t,r,b] = chamber.rect;
    return point(stage, label, {x:(l+r)/2, y:(t+b)/2});
  };
  const count = (...flags) => flags.filter(get).length + "/" + flags.length;
  const sequence = label => {
    const {flag, order} = room.plan.sequence;
    return local(flag, label + " · " + Number(get(flag + "_step")) + "/" + order.length);
  };
  const side = goal.questPicker?.active;
  if (room.test5 && !side) {
    if(room.id==="dry_fields" && nav?.id==="co_recipe" && get("co_fields_clear"))return local("nest","Search the nest");
  }
  if (side) {
    const stage = cue.key;
    if (room.id === "uw_1" && ["tc3_bitter_docket","tc3_bitter_cask"].includes(nav.id))
      return region(stage, "Search the vault", "gauge");
    if (nav.id === "tc4_rts_records" && !cue.room) return local(stage, "Check the records");
    return { ...cue, stage };
  }

  if (isAwakening(room.id)) {
    if (get("wild_guard")) return { ...cue, stage:"daylight", label:"Leave the halls" };
    if (get("wl_bound")) return region("guardian", "Defeat the Guardian", "arena");
    if (room.plan?.wicks && !get("wick_watch"))
      return local("awakening",get("t5_c01_first_spoken")?"Face the shambler":"Explore the entrance");
    if (room.plan?.wicks && !get("wick_pair")) return region("wicks","Light both lamps","pair");
    if (!get("wl_seen_hub")) return region("awakening", "Explore the halls", "hub");
    if (get("wl_echo") && get("wl_stone") && get("wl_flame"))
      return point("altar", "Return the seals", room.interactables.find(i => i.id === "wl_bound"));
    if (room.plan?.wicks && get("wl_stone") && get("wl_flame"))
      return get("wl_song") ? region("custodian","Defeat the Custodian","sentinel") : region("echo","Light the Rotunda","hub");
    if (cue.room === "wild_depths") return { ...cue, stage:"depths", label:"Stairs to the Depths" };
    const seals = "Find the seals · " + count("wl_stone","wl_flame","wl_echo");
    if ((here === "west" && !get("wl_divided")) || (here === "east" && !get("wl_lit")))
      return local("seals", seals);
    if (get("wl_divided") && !get("wl_stone")) return region("stone", "Claim the Stone seal", "stone");
    if (get("wl_lit") && !get("wl_flame")) return region("flame", "Claim the Flame seal", "flame");
    if (room.plan?.wicks && (get("wl_stone") || get("wl_flame")))
      return get("wl_stone") ? region("east","Find Flame","east") : region("west","Find Stone","west");
    return local("seals", seals);
  }
  if (room.id === "wild_depths") {
    if (get("wl_echo")) return { ...cue, stage:"return", label:"Return to the halls" };
    if (get("wl_song")) return region("custodian", "Defeat the Custodian", "sentinel");
    return sequence("Echoes");
  }
  if (nav?.id === "co_manifest") {
    if (cue.room) {
      const label = get("uw_seal") ? room.id === "uw_3" ? "Emergency hoist" : "Return to the lift" :
        cue.room === "uw_2" ? "Pressure Works" : cue.room === "uw_3" ? "Lower lift" : "Find the freight lift";
      return { ...cue, stage:cue.key, label };
    }
    if (room.id === "uw_1") {
      const socket = room.interactables.find(i => i.id === "uw_complete");
      if (room.test5 && get("uw_complete") && !get("co_manifest")) {
        // The artwork is on the blocked platform. Steer to the usable socket.
        return point("jug", get("t5_examined") ? "Unfold the slip" : "Inspect the jug", socket && objectBox(socket));
      }
      if (get("uw_seal")) return point("lift", "Restore the lift", socket);
      return local("twin", "Twin Gate · " + count("uw_hook","uw_wheel"));
    }
    if (room.id === "uw_2") {
      if (get("uw_pressure")) return region("foreman", "Defeat the Foreman", "regulator");
      return local("pressure", "Open regulator · " + count("uw_drain","uw_balance"));
    }
    if (room.id === "uw_3") {
      if (get("uw_oath")) return region("warden", "Defeat the Warden", "warden");
      return sequence("Warden’s oath");
    }
  }
  if (cue.search && localTasks[nav?.id]) {
    const actor = { co_seal:"melvin", co_friends:"pants", co_brew:"pants" }[nav.id];
    const landmark = { round_hops:"forest-load", round_water:"forest-shrine", round_offering:"forest-shrine" }[nav.id];
    const place = actor ? room.cast?.find(c => c.id === actor) :
      landmark && room.interactables.find(i => i.id === landmark);
    return point(cue.key, localTasks[nav.id], place);
  }
  return { ...cue, stage:cue.key };
}

// Rebuild a path only for a different destination or changed barriers.
// Walking into the destination, rounding a bend and updating a counter
// change the bearing or caption without restarting the expansion timer.
export function createAdventureRoute(rooms, state, story, objective) {
  const { room } = state;
  let version, here, barriers, target, path, pathKey, station;
  return player => {
    const at = chamberAt(room, player);
    const gates = state.gates.filter(g => g.open).map(g => g.id).join(",");
    if (version !== story.version || here !== at || barriers !== gates) {
      version = story.version;
      here = at;
      barriers = gates;
      const goal = objective(false);
      target = destination(room, story, goal, objectiveCue(rooms, room, story, goal), here);
      station = target?.stage === "jug" ? "uw_complete" :
        goal?.navigation?.id === "round_water" && room.id === "dry_forest" ? "forest-shrine" : null;
      if (target && !target.search && (room.plan || state.gates.length)) {
        const key = [target.x, target.y, gates].join("/");
        if (pathKey !== key) {
          pathKey = key;
          path = questWaypoint(state, target);
        }
      }
    }
    if (!target || target.search) return target;
    const next = path ? path(player) : target;
    const distance = Math.hypot(player.x-target.x, player.y-target.y);
    // The interaction prompt can appear at a corner just outside the usual ring.
    if (!next || distance < 1.5 || (station && distance < 2.5 && player === state.player &&
        findInteractable(state)?.target.id === station))
      return { stage:target.stage, label:target.label, search:true };
    return next === target ? target : { ...target, x:next.x, y:next.y };
  };
}
