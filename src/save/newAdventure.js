import { LAST_ROUND_START } from "../data/campaigns.js";
import { storyRooms } from "../data/storyRooms.js";
import { PROLOGUE_START } from "../data/world/prologue.js";
import { roomForCombatProfile } from "../sim/combatProfile.js";
import { createState } from "../sim/state.js";
import { createLoadout } from "../sim/loadout.js";
import { createStory } from "../story/story.js";
import { makeSave } from "./save.js";
import { CURRENT_ROUND } from "./slots.js";

// Build the named opening from the production registry. A chapter fixture
// may already contain solved puzzles and must never seed a new Adventure.
export function newAdventureSave(propDefs) {
  const room = storyRooms(CURRENT_ROUND)[PROLOGUE_START];
  const state = createState(roomForCombatProfile(room), propDefs);
  state.route = CURRENT_ROUND;
  state.player.loadout = createLoadout(LAST_ROUND_START.mug_tier);
  return makeSave(state, createStory(LAST_ROUND_START));
}
