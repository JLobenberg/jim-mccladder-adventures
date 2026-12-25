import { adventureRoomsFor } from "./cellarRoutes.js";
import { buildLastRound } from "./lastRound.js";
import { ROOMS } from "./rooms.js";
import { buildWorld as buildExpandedRound } from "./test4.js";
import { buildWorld as buildCurrentRound } from "./test5/index.js";
import { CURRENT_ROUND, EXPANDED_ROUND, LAST_ROUND } from "../save/slots.js";

// Continue validation and gameplay must agree on the room graph. The
// original story includes pre-Company saves and its own cellar migration.
export function storyRooms(route, save, characters = {}, portraits = new Map()) {
  if (route === CURRENT_ROUND) return buildCurrentRound(save, characters, portraits);
  if (route === EXPANDED_ROUND) return buildExpandedRound(save, characters, portraits);
  return route === LAST_ROUND ? buildLastRound() : { ...ROOMS, ...adventureRoomsFor(save) };
}
