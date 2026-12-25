// Claude Boss 1. The arena only; the fight is in src/sim/kegmaster.js.
import { freightFloor } from "./freightFloor.js";

// Keep the arena geometry, moves and practice notices identical in dungeon runs.
export function kegmasterCellar(chambers = [], passages = []) {
  const floor = freightFloor(1, "Claude Boss 1", 34, 32, 17, 28.5, [
    ["cellar", "The Kegmaster’s Cellar", 7, 7, 27, 18], ["porch", "The Delivery Step", 12, 24, 22, 30], ...chambers
  ], [["porch", "cellar", [15, 18, 19, 24]], ...passages]);
  const { r, plan, finish, fixture, device, gate, posts } = floor;

  Object.assign(r, { id: "claude_boss_1", dungeon: { id: "claude_boss_1", style: "cellar", completion: "cb1_done" } });
  Object.assign(plan, { title: "Claude Boss 1", survey: "cb1_survey", compactLabels: true, finishes: { cellar: 3, porch: 1 } });

  r.brawl = {
    arena: [7, 7, 27, 18], // small enough to sit on one screen, clear of the corner readouts
    view: [17, 12.4],
    stacks: [[11.5, 10.6], [22.5, 10.6], [11.5, 15.2], [22.5, 15.2]],
    vents: { west: [[9, 13], [11.7, 13], [14.4, 13]], east: [[19.6, 13], [22.3, 13], [25, 13]] },
    valves: [{ side: "west", x: 15, y: 7.6 }, { side: "east", x: 19, y: 7.6 }]
  };
  for (const v of r.brawl.valves) {
    r.interactables.push({ id: "cb1_valve_" + v.side, x: v.x, y: v.y + .5, w: 1.4, d: 1, prompt: "open the " + v.side + " steam", device: { flag: null, control: "steam", side: v.side } });
    r.barriers.push({ kind: "fitting", x: v.x, y: v.y - .1, w: 1, h: .8 });
  }
  r.enemies.push({ id: "cb1_boss", kind: "kegmaster", x: 17, y: 10, zone: [7, 7, 27, 18], noDrops: true });
  gate("cb1_door", 17, 22.5, 4, 1, "cb1_free", "bars", "freight");

  const chalk = (id, x, y, ...lines) => device(id, x, y, "note", "read the pinned notice", { flag: null, control: "chalk", zone: id, lines });
  chalk("cb1_moves", 13.6, 26.5,
    "‘He’s built like a barrel. Hitting him does nothing. Hit him when he’s seeing stars.’",
    "‘He rolls it at you? Roll it back. One good smack.’",
    "‘Slams and charges bounce off a mug raised at the last second. Not before.’");
  chalk("cb1_room", 20.4, 26.5,
    "‘Three men stacked those barrels. He’d run through them if you let him. Let him.’",
    "‘Spilled beer’s slippery. He’s the only one spilling it.’",
    "‘West valve, west grates. East valve, east grates. Mind they’re under HIM.’");
  fixture("desk", 17, 25.2);
  r.barriers.push({ kind: "fitting", x: 17, y: 25.2, w: 2.4, h: .8 });
  posts("barrel", [12.5, 24.5], [21.5, 24.5], [12.5, 29.5], [21.5, 29.5]);
  r.pickups.push({ id: "cb1_pretzel", kind: "pub_pretzel", x: 17, y: 26.7 });

  r.hint = "Make the Kegmaster stumble, then hit him. The notices by the door explain how.";
  r.completeHint = "Kegmaster beaten. Restart from the pause menu to fight him again.";
  r.cues = [{ id: "cb1_brief", x: 17, y: 27.5, w: 9, h: 5, when: { cb1_done: false },
    keys: "Two notices by the door. North when you’re ready.", pad: "Two notices by the door. North when you’re ready." }];

  finish();
  r.lights = [[9, 7], [12.5, 7], [17, 7], [21.5, 7], [25, 7], [13.5, 24], [20.5, 24]];

  return floor;
}

const { r } = kegmasterCellar();
export const claudeBoss1 = {
  id: "claude-boss-1", label: "Claude Boss 1", start: r.id, rooms: [r],
  initial: { mug_tier: 3, cb1_free: true }, kit: { pub_pretzel: 2, water: 2, hops: 2 }
};
