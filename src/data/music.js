import { PRISON, WICKS } from "./world/awakening.js";
// The title theme is independent of the room selected by Continue.
export const TITLE_MUSIC = "quiet-morning-in-schnitzlefritz";

const roads = "winding-roads-of-fallvalley";
const valley = "rambling-through-schnitzelfritz-valley-take-1";
const valley2 = "rambling-through-schnitzelfritz-valley-take-2";
const woods = "a-shortcut-through-the-sillywood-take-1";
const woods2 = "a-shortcut-through-the-sillywood-take-2";
const hills = "beyond-the-burping-hills-take-1";
const hills2 = "beyond-the-burping-hills-take-2";
export const PUB_MUSIC = "mr-farty-pants-magnificent-entrance-take-2";

// Separate takes across the wraparound too. The pub theme is reserved for the opening and taverns.
export const playlists = {
  tavern: [PUB_MUSIC],
  dungeon: [woods2],
  clearing: [roads, valley2, woods, hills2, valley, hills, woods2],
  valley: [valley, roads, hills, woods2, valley2, woods, hills2],
  tradeTown: [valley, roads, hills],
  kilderkin: [hills2, valley2, roads],
  kilderkinEve: [woods, hills],
  woods: [woods, roads, woods2, hills],
  brewery: [hills2, woods2, hills, roads]
};

// Old sessions may have carried an opening playhead into an unrelated room.
export function openingMusic(room, flags, resume) {
  if ([PRISON,WICKS,"wild_halls","wild_grove"].includes(room.id) && !flags?.co_pint) return { intro: PUB_MUSIC, offset: resume?.introTime ?? 0 };
  if (room.id !== "dry_arrival" || flags?.co_pint || (resume && resume.introTime == null)) return {};
  return { intro: PUB_MUSIC, offset: resume?.introTime ?? 0 };
}
