// Shared story content for v2 Adventure slots and Test 4. Chapter starts
// and save policies are selected separately by the launcher.
import { questSelection } from "../story/questSelection.js";
import { installReturnToSender, mergeReturnToSenderGoal } from "./returnToSender.js";
export { syncReturnToSenderStations, wrapReturnToSenderDialogue, returnToSenderLetterVisible } from "./returnToSender.js";
import { brewerTable, tasteLead } from "./test4Taste.js";
export { talkPrompt } from "./test4Taste.js";
import * as base from "./bitterRivals.js";
export * from "./bitterRivals.js";

// Keep the old three scene keys (and their saved line indices) intact.
// The shorter meeting has a separate cursor, even on its first line.
const meeting = "tc4_meeting";
const greeting = [
  ["Melvin", "No. That's a leaf."],
  ["Jim", "Sweet merciful Jaysus! You're dead!"],
  ["Melvin", "Yes. I was rather upset about it at the time."],
  ["Jim", "Jim McCladder. And yourself?"],
  ["Melvin", "Melvin the Zombie. I've forgotten my surname. And lost my underwear."],
  ["Jim", "Melvin will do. Where's the nearest pub?"],
  ["Melvin", "The Returning Hare went quiet. The dead are up. The hens are dreadful."],
  ["Jim", "The Returning Hare went WHAT?"],
  ["Melvin", "Hold still. A lead seal under your tankard handle. The Returning Hare."],
  ["Melvin", "The Dry Tap's north across the bridge. I'll take you. I was going that way."]
];

// The old third line already gave the cottage lead. Keep in-progress
// conversations on that script and give new visits their own saved cursor.
const publicanScene = "tc4_publican";
const faceBar = { x:0, y:-1 };
const publican = [
  ["Publican", "The Returning Hare! That brewery shut before I took this place."],
  ["Jim", "I can brew beer in me pocket. That particular bastard’s beyond me."],
  ["Jim", "It brought me here. Maybe the same recipe’ll get me home."],
  ["Publican", "Mr. Farty Pants. His family brewed it. Try the eastern cottage."]
];

export const director = {
  ...base.director,
  scripts: { ...base.director.scripts, [meeting]: greeting, [publicanScene]: publican },
  effects: {
    ...base.director.effects,
    [meeting]: { co_leaf:true, co_affliction:true, co_seal:true },
    [publicanScene]: { co_publican:true }
  },
  staging: {
    publican: { exitFacing:faceBar },
    [publicanScene]: { pose: beat => ["publican", beat], exitFacing:faceBar },
    leaf: { resumeSettled:true }, affliction: { resumeSettled:true }, seal: { resumeSettled:true },
    [meeting]: {
      resumeSettled:true, framePair:true, joinAs:"affliction",
      // Search, pat pockets, turn to Jim. Save the recoil and raised mug
      // for the news about the pub and the inspection of the handle.
      pose(beat) {
        if (beat < 2) return ["leaf", beat];
        if (beat === 7 || beat === 8) return ["leaf", beat - 5];
        return ["affliction", 0];
      }
    }
  },
  nextScene(state, story) {
    const key = base.director.nextScene(state, story);
    if (key === "publican" && !Number.isInteger(story.get("line_publican"))) return publicanScene;
    if (state.room.id !== "dry_arrival" || story.get("co_seal")) return key;
    if (Number.isInteger(story.get("line_" + meeting))) return meeting;
    if (key === "leaf" && !Number.isInteger(story.get("line_leaf"))) return meeting;
    return key;
  }
};

function addLiftInspection(hall) {
  const lift = hall.plan.fixtures.find(f => f.kind === "lift" && f.flag === "uw_complete");
  const x = lift.x - 2.5, y = lift.y + 4;
  // The west end of the existing south lip, clear of the centre socket.
  hall.plan.fixtures.push({kind:"tally", x, y});
  hall.interactables.push({id:"tc4_tally", x, y:y+.25, w:1.5, d:.75,
    prompt:"inspect the marks on the lift", dialogue:"tc4_tally"});
  hall.conversations = { ...hall.conversations, tc4_tally: { lines:[
    {speaker:"Jim", text:"Can you make that out?"},
    {speaker:"Melvin", text:"Four. Read it from the unloading side."},
    {speaker:"Jim", text:"You were quick enough with that."},
    {speaker:"Melvin", text:"I was, wasn't I?"}
  ] } };
}

const underworks = {
  key: "underworks", name: "Underworks", x: 247, y: 14,
  from: "dry_forest", floors: ["uw_1", "uw_2", "uw_3"],
  visited: "visited_underworks"
};

export function buildWorld(save, characters, portraits) {
  const rooms = base.buildWorld(save, characters, portraits, brewerTable);
  for (const npc of rooms.dry_tap.npcs) {
    if (npc.id === "mike-mcgurk") npc.facing = "east";
    if (npc.id === "mark-mcflurp") npc.facing = "west";
  }
  // Extend the existing bar prompt to where the first conversation stops
  // Jim. Its north edge, the counter collision and the choices stay put.
  const bar = rooms.dry_tap.interactables.find(i => i.id === "round_guild");
  bar.y += 1;
  bar.d += 1;
  // The transition applies this to the destination save. Unlocking the
  // road, inspecting the sign or walking up to it never reveals the site.
  const entrance = rooms[underworks.from].exits.find(e => e.to?.room === "uw_1");
  entrance.to.set = { ...entrance.to.set, [underworks.visited]: true };
  for (const room of Object.values(rooms)) {
    if (!room.plan?.wild) room.worldSite = underworks;
  }
  addLiftInspection(rooms.uw_1);
  rooms.uw_2.hints.unshift(["uw_seal",
    "Carry the Warden’s Seal south to the stairs up to Floor I. Use it at the Great Freight Lift."]);
  return installReturnToSender(rooms, "test4");
}

export function roundGoal(story, room, pad) {
  const goal = base.roundGoal(story, room, pad, tasteLead(story, room.id));
  if (story.get("co_seal") && !story.get("co_publican") && goal.clues?.length) {
    goal.clues[0] = "A lead seal bearing the Returning Hare was caught beneath my tankard handle. " +
      "Melvin reckons the publican at the Dry Tap might recognize it. Follow Bridge Road north.";
  }
  if (room.id === "uw_1" && story.get("uw_plate") && !story.get("uw_wheel") &&
      !story.get("uw_twin") && !story.get("uw_seal") && !story.get("co_manifest")) {
    goal.local = "The plate is set. Go through the eastern gate and turn the Wheel." +
      (story.get("uw_hook") ? "" : " Find the Hook behind the western casks.");
  }
  if (story.get("co_recipe") && !story.get("co_brew")) {
    const secured = [];
    if (story.get("round_hops")) secured.push("Wild hops");
    if (story.get("round_water")) secured.push("Spring water");
    if (secured.length) goal.protectedIngredients = secured.join(" · ");
  }
  return questSelection(mergeReturnToSenderGoal(goal, story, null), story);
}

export const supplyLabel = "Backpack";
export const supplyTips = {
  hops: "Craft with water for foam. Wild hops stay safe.",
  water: "Hops for foam, yeast for pretzels. Spring water stays safe."
};
