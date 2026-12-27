// The Receiving Halls, one floor. Teach, test, twist, use:
//   Cooper's Row   four casks look alike. Knock, find the empty one, roll it.
//   Loading Bay    two plates, one empty. The other one coughs.
//   Sorting Floor  both levers drop back beside the gate, so nothing is walked twice.
//   The vault      the Warden can take a tankard all day. He can't take a barrel.
import { freightFloor } from "../world/freightFloor.js";

export const COOPERS = { x: 4, y: 40, w: 13, h: 11, plate: [9, 40], casks: [[13, 48], [8, 48], [12, 41], [6, 43]], tones: ["ring", "dull", "dull", "dull"], stones: [], lips: [[17, 44], [17, 45], [17, 46], [8, 39], [9, 39], [10, 39]] };
export const BAY = { x: 47, y: 40, w: 13, h: 11, plates: [[49, 50], [55, 43]], casks: [[57, 45], [50, 47], [50, 42], [53, 48], [58, 41]], tones: ["ring", "cough", "dull", "dull", "dull"], stones: [[48, 50], [56, 43]], lips: [[46, 44], [46, 45], [46, 46], [53, 39], [54, 39], [55, 39]] };

export function halls() {
  const { r, plan, finish, fixture, device, gate, group, posts } = freightFloor(1, "Receiving Halls", 64, 66, 32, 61, [
    ["mouth", "Goods Inward", 25, 55, 39, 64], ["sorting", "Sorting Floor", 22, 38, 42, 52],
    ["row", "Cooper’s Row", 4, 40, 17, 51], ["hook", "The Hook", 4, 25, 15, 35],
    ["bay", "Loading Bay", 47, 40, 60, 51], ["wheel", "The Wheel", 49, 25, 60, 35],
    ["twin", "Twin Gate", 24, 24, 40, 34], ["vault", "Warden’s Floor", 20, 9, 44, 21], ["lift", "Freight Lift", 25, 1, 39, 7]
  ], [
    ["mouth", "sorting", [30, 51, 34, 56]], ["sorting", "row", [16, 44, 23, 47]], ["row", "hook", [8, 34, 11, 41]],
    ["sorting", "bay", [41, 44, 48, 47]], ["bay", "wheel", [53, 34, 56, 41]], ["sorting", "twin", [30, 33, 34, 39]],
    ["hook", "twin", [14, 28, 25, 31]], ["wheel", "twin", [39, 28, 50, 31]],
    ["twin", "vault", [29, 20, 35, 25]], ["vault", "lift", [30, 6, 34, 10]]
  ]);
  Object.assign(r, { id: "rw_halls", dungeon: { id: "rw_halls", style: "cellar", completion: "rw_halls_done" }, plainBoss: true, rw: true, standing: [] });
  Object.assign(plan, { title: "Receiving Halls", survey: "visited_rw_halls", compactLabels: true, finishes: { row: 1, bay: 1, hook: 3, wheel: 3, twin: 0, vault: 3, lift: 0, mouth: 0, sorting: 0 } });
  const use = (id, x, y, kind, prompt, more = {}, seen = {}) => { // a fitting that starts a scene
    device(id, x, y, kind, prompt, {}, seen);
    const t = r.interactables.at(-1);
    delete t.device;
    Object.assign(t, { rw: id, dialogue: id, ...more });
  };
  const caption = (id, x, y, kind, prompt, message) => device(id, x, y, kind, prompt, { flag: null, thought: [message] });

  const zone = (id, { casks, tones }, more = {}) => ({ id, homes: casks, tones, ...more });
  r.casks = {
    zones: [zone("rw_row", COOPERS), zone("rw_bay", BAY, { hear: [null, "rw_ahem"], freed: "rw_clerk" }),
      { id: "rw_vault", homes: [[23, 12], [40, 12], [23, 18], [40, 18]], tones: ["ring", "ring", "ring", "ring"], refill: true },
      { id: "rw_hall_hare", homes: [[41, 40]], tones: ["dull"] }],
    plates: [{ flag: "rw_row_plate", x: 9, y: 40, heavy: true }, { flag: "rw_bay_a", x: 49, y: 50, heavy: true }, { flag: "rw_bay_b", x: 55, y: 43, heavy: true }],
    bossDamage: 9, channels: [], posts: [], cracks: [], stones: [...BAY.stones], lips: [...COOPERS.lips, ...BAY.lips, [29, 20], [30, 20], [31, 20], [32, 20], [33, 20], [34, 20], [30, 8], [31, 8], [32, 8], [33, 8]],
    links: [{ flag: "rw_row_plate", points: [[9.5, 40.5], [9.5, 39.9]] },
      { flag: "rw_bay_b", points: [[55.5, 43.5], [54.5, 43.5], [54.5, 39.9]] },
      { flag: "rw_bay_a", points: [[49.5, 50.5], [51.5, 50.5], [51.5, 41.5], [54.5, 41.5]] }]
  };
  for (const [x, y] of BAY.stones) r.barriers.push({ kind: "stone", x: x + .5, y: y + .5, w: 1, h: 1 });

  // Goods Inward: people were counted in here.
  caption("rw_pegs", 27.5, 56.5, "note", "read the board", "GOODS GO STRAIGHT THROUGH. PEOPLE GO ROUND.");
  use("rw_docket", 36.5, 56.5, "desk", "open the box of stamps");
  posts("barrel", [26, 62], [26, 61], [38, 62], [37, 62.5]);

  // Sorting Floor: two catches, one gate, and no doubt about which way it goes.
  caption("rw_marks", 28.5, 39.5, "note", "read the plate", "TWIN GATE. Hook to the west. Wheel to the east. Both, or neither.");
  posts("pillar", [26, 42], [38, 42], [26, 49], [38, 49]);
  group("sorting", ["grunt", 28, 45, { sight: 7 }], ["grunt", 36, 45, { sight: 7 }], ["brewhand", 32, 41.5, { sight: 7 }]);
  r.pickups.push({ id: "rw_hall_pretzel", kind: "pub_pretzel", x: 40, y: 50 });

  // Cooper's Row.
  device("rw_bell_row", 5.5, 49.5, "handbell", "ring the casks back", { flag: null, control: "recall", zone: "rw_row" });
  use("rw_lids", 14.5, 41, "note", "look at the lids");
  gate("rw_cooper", 9.5, 39.5, 3, 1, "rw_cooper");
  r.rules.push({ flag: "rw_cooper", when: { rw_row_plate: true }, message: "The plate sinks. A bar lifts." });

  // The Hook. Its side gate opens back onto the Twin Gate.
  device("rw_hook", 9.5, 27, "hook", "pull the Hook", { message: "Something heavy lets go, a long way up." });
  gate("rw_hookside", 16.5, 29.5, 1, 3, "rw_hook");
  group("hook", ["brewhand", 9.5, 30, { sight: 8 }], ["swarmer", 6.5, 31, { sight: 8 }]);

  // Loading Bay.
  device("rw_bell_bay", 48.2, 41.8, "handbell", "ring the casks back", { flag: null, control: "recall", zone: "rw_bay" });
  gate("rw_bay", 54.5, 39.5, 3, 1, "rw_bay");
  r.rules.push({ flag: "rw_bay", when: { rw_bay_a: true, rw_bay_b: true }, message: "Both plates down. The way north opens." });
  r.npcs.push({ id: "rw_clerk_out", rw: "rw_clerk_out", dialogue: "rw_clerk_out", name: "The clerk", character: "rw-clerk", x: 52.6, y: 45.6, facing: "west", footprint: { w: .02, d: .02 }, when: "rw_clerk", until: "rw_book" });

  // The Wheel, and next week's orders.
  device("rw_wheel", 54.5, 27, "wheel", "turn the Wheel", { message: "The other half lets go. Chains start to sing." });
  gate("rw_wheelside", 47.5, 29.5, 1, 3, "rw_wheel");
  group("wheel", ["lobber", 57, 27.4, { sight: 9 }], ["swarmer", 52, 31, { sight: 8 }], ["swarmer", 57, 31, { sight: 8 }]);

  gate("twin", 32, 22.5, 6, 1, "rw_twin", "bars", "twin");
  fixture("hook", 28, 25.5, "rw_hook"); fixture("wheel", 36, 25.5, "rw_wheel");
  r.rules.push({ flag: "rw_twin", when: { rw_hook: true, rw_wheel: true }, message: "Two chains sing. The gate goes up." });
  plan.checkpoint = { flag: "rw_ready", x: 32, y: 23.9, rect: [29, 20, 35, 26], requires: "rw_twin" };

  // The Warden. Four empties, and he's standing in the middle of the lane.
  group("vault", ["guardian", 32, 13, { id: "rw_warden", hp: 45, sight: 15 }]);
  posts("pillar", [26, 15], [38, 15]);
  gate("rw_boss", 32, 8.4, 4, 1, "rw_boss", "bars", "boss");
  r.bossReward = { id: "rw_warden", flag: "rw_boss", name: "Freight Warden", message: "The Freight Warden’s down. The lift gate opens." };

  // The lift.
  use("rw_jug", 32, 3, "chest", "open the freight crate", { hideWhen: "co_manifest" });
  use("rw_pipe", 37, 2.6, "valve", "knock on the pipe");
  device("rw_lift", 27.5, 3, "lift", "ride the lift up", { when: { gi_moved: true }, lockedMessage: "Not yet. Listen. There’s something in that pipe.",
    to: { room: "dry_forest", x: 36, y: 20, set: { rw_halls_done: true } } });
  r.exits.push({ id: "south", x: 32, y: 63.4, w: 5, h: 1.2, to: { room: "dry_forest", x: 57, y: 18 } });
  r.hint = "Knock first. Empties ring and roll until something stops them. Full ones stop them.";
  r.hints = [["rw_boss", "The lift is north of the Warden’s Floor."], ["rw_twin", "The Twin Gate is up."]];
  finish();
  r.lights = [[28, 55], [36, 55], [25, 38], [39, 38], [6, 40], [14.5, 40], [6, 25], [13, 25], [49, 40], [58, 40], [51, 25], [58, 25], [26, 24], [38, 24], [24, 9], [40, 9], [28, 1], [36, 1]];
  return r;
}
