import graph from "../data/world/adventure_graph.js";

const village = "schnitzelfritz_01";
const chapters = [
  "An Unexpected Departure", "A Pub Without Beer", "Trouble on the Farms", "The Dead Won't Rest",
  "The Toilet Wizard", "Into the Rotten Woods", "The Guardian of the Rotten Woods", "The First Pint"
];
const steps = [
  [1, "dry_hens", "dry_meadow", "Drive off the three chickens on the road."],
  [1, "dry_guide", "dry_meadow", "Face Melvin just above the road and talk."],
  [2, "dry_brief", village, "Meet McWuzzle outside the pub on the west road."],
  [2, "dry_job", village, "Find Mr. Farty Pants at the southeast cottage."],
  [3, "dry_flock", "dry_farm", "Free the farm. Sidestep the rooster's charge."],
  [3, "dry_sample", "dry_farm", "Sample the trough at the east end of the pen."],
  [4, "dry_rest", "dry_graves", "Lay the two restless dead to rest."],
  [4, "dry_seal", "dry_graves", "Read the broken stone on the north path."],
  [4, "dry_memory", "dry_graves", "Show the seal to Melvin beside the grave."],
  [5, "dry_map", village, "Visit Flushmore on the east road."],
  [6, "dry_supplies", "dry_woods", "Search the cart west of the bend."],
  [6, "dry_workers", "dry_woods", "Break the workers' trance on the east trail."],
  [6, "dry_trail", "dry_woods", "Check the sign at the east end of the trail."],
  [7, "dry_guardian", "dry_hollow", "Defeat the Guardian. Avoid the marked ground."],
  [7, "dry_key", "dry_hollow", "Speak to the Brewmaster beyond the roots."],
  [8, "dry_paid", village, "Report to McWuzzle outside the pub."],
  [8, "dry_done", village, "Knock on the pub door behind the mayor."]
];

// Follow the shortest route even if Jim has wandered back to an earlier region.
function direction(from, to, story) {
  const queue = [[from]], seen = new Set([from]);
  for (const [id, first] of queue) {
    for (const [way, { target, unlockFlag }] of Object.entries(graph.regions[id]?.portals || {})) {
      if (unlockFlag && !story.get(unlockFlag)) continue;
      if (target === to) return first || way;
      if (!seen.has(target)) queue.push([target, first || way]);
      seen.add(target);
    }
  }
}

export function dryObjective(story, room) {
  const [number, id, target, task] = steps.find(([, flag]) => !story.get(flag)) ||
    [8, null, room, "Act I complete · The Master Tap Key is yours."];
  const navigation = id ? { id, room: target, label: graph.regions[target].name } : null;
  // Older Adventure saves start in the village, north of the opening encounter.
  if (number === 1 && room === village) {
    return { number, navigation, title: chapters[0], text: "Cross the south bridge to find Melvin.", task };
  }
  const way = room !== target && direction(room, target, story);
  const text = way ? `Go ${way} to ${graph.regions[graph.regions[room].portals[way].target].name}.` : task;
  return { number, navigation, title: chapters[number - 1], text, task };
}
