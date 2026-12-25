import { actor, prop } from "../dryValley.js";
import { gate, link, inspect } from "./sites.js";
import { trail } from "./woods.js";

function cue(room, id, x, y, text, when) {
  (room.cues ??= []).push({ id, x, y, w: 5, h: 4, keys: text, pad: text, when });
}

function hens(room, flag, ...positions) {
  room.keepEncounter = true;
  room.waves = [];
  room.enemies = positions.map(([x,y], i) => ({ x, y, kind: "chicken", id: flag + i }));
  room.triggers.push({ id: flag, whenDefeated: room.enemies.map(e => e.id), set: { [flag]: true } });
}

export function addDetours(meadow, garden, road, village) {
  meadow.interactables = meadow.interactables.map(i => i.id === "dry-garden-road"
    ? { ...i, dialogue: "orchard_post" } : i);
  meadow.conversations = { orchard_post: { lines: ["West · Overgrown Orchard Path. North · Bridge Road and the village."] } };
  cue(meadow, "fork", 14, 11, "North to the village · West to the old orchard", { co_affliction: true });
  garden.mechanisms = road.mechanisms = true;
  hens(garden, "orchard_clear", [16,9], [19,12]);
  trail(garden, "p", 1.5, [16,0], [16,11], [11,12]);
  link(garden, "north", road, "west", "orchard_gate", "Free the latch beside the gate.");
  link(road, "west", garden, "north", "orchard_gate", "The latch is on the orchard side.");
  gate(garden, "north", "orchard_gate");
  gate(road, "west", "orchard_gate");
  cue(garden, "orchard", 27, 11, "Overgrown Orchard Path · East back to the meadow");
  garden.interactables.push({ id: "orchard_board", x: 13, y: 10, w: 1, d: .5,
    prompt: "read the orchard board", dialogue: "orchard_board" });
  garden.conversations = { orchard_board: { lines: [
    "Stores to the west. Bridge Road through the north gate. Lift the latch on the left. Mind the hens."
  ] } };
  cue(garden, "gate", 16, 5, "Bridge Road · Latch on the left", { orchard_gate: false });
  garden.props.push({ ...prop("rock-small-a", 10, 12, "treasure"), chest: "orchard_cache" },
    prop("rock-small-a", 14, 4, "jammed-fence-latch"));
  garden.interactables.push(
    { id: "cache", x: 10, y: 12, w: 2, d: 1, prompt: "open the orchard stores",
      device: { when: { orchard_clear: true }, lockedMessage: "The hens are guarding the stores.",
        flag: "orchard_cache", item: "pub_pretzel", set: { water: { add: 1 }, hops: { add: 1 } },
        message: "Orchard stores · Pub Pretzel, hops and water" } },
    { id: "latch", x: 14, y: 4, w: 1.5, d: 1, prompt: "free the jammed latch",
      device: { when: { orchard_clear: true, co_affliction: true }, flag: "orchard_gate",
        lockedMessage: "Bring Melvin and clear the hens first.", message: "Gate open · North to Bridge Road" } }
  );

  road.props = road.props.filter(p => !(p.x < 12 && p.y >= 10 && p.y <= 12.5)
    && !(p.x > 20 && p.y >= 9 && p.y < 17));
  trail(road, "p", 1.3, [0,11], [15,11]);
  trail(road, "d", 1, [17,12], [24,12]);
  road.ruts = [[16,11],[17,11],[18,11],[20,11.25],[21,11.25],[23,11.5]];
  cue(road, "tracks", 16, 12, "North to the bridge · Cart tracks veer east", { cart_note: false });
  cue(road, "locked", 5, 11, "Orchard gate · Jammed on the far side", { orchard_gate: false });
  cue(road, "loop", 6, 11, "West to the orchard · East to the village road", { orchard_gate: true });
  road.props.push({ ...prop("rock-small-a", 21, 10, "treasure"), chest: "bridge_band" });
  road.interactables.push({ id: "cooper_case", x: 21, y: 10, w: 2, d: 1, prompt: "open the cooper’s case",
    device: { when: { co_help: true }, flag: "bridge_band", item: "iron_band",
      lockedMessage: "Clear the hens off Bridge Road first.",
      message: "Iron Band · Select twice in Backpack for a stein and decanter." } });
  cue(road, "cooper", 16, 8, "Cooper’s case east of the road · Tankard upgrade", { co_help: true, bridge_band: false });
  const cargo = { id: "cargo", x: 22, y: 13.5 };
  const message = "Crate open · Check the overturned cart for supplies";
  road.gates.push({ ...cargo, w: 1, h: .9, openWhen: "cart_open", art: "crate" });
  road.targets.push({ ...cargo, hp: 1, radius: .55, breakFlag: "cart_open", breakMessage: message });
  road.interactables.push({ ...cargo, w: 1, d: 1, prompt: "pry open the crate",
    device: { flag: "cart_open", message }, hideWhen: "cart_open" });
  inspect(road, prop("rock-small-a", 25, 12, "toppled-cart"), "cart", "Jim", "inspect the brewery cart", [
    { when: { cart_open: false }, lines: ["Brewery cart. The crate's still roped to it. I could pry it open or give it a belt."] },
    { when: { cart_note: false }, lines: ["Two lots of hops and water. And a note tucked under the rope.",
      { speaker: "Melvin", text: "‘Dry Tap. Two casks. Keep my glass out. Nell.’" },
      "Better bring that to the pub."], set: { cart_note: true, hops: { add: 2 }, water: { add: 2 } } },
    { lines: ["No casks. Just the marks where they sat."] }
  ]);

  trail(village, "d", 1, [16,19], [14,21], [12,24]);
  village.props.push(...[9,11,13,15].map(x => prop("bush-flowering-a", x, 27)),
    prop("mushrooms-gold-a", 9, 23), prop("fern-a", 14, 23));
  village.npcs.push(actor("garden_farmer", "Farmer Kit", "wimblydumf", 12, 21));
  cue(village, "beds", 17, 19, "Tankard sign ahead · A farmer waves from the south garden", { farm_help: false });
  cue(village, "market", 35, 21, "Market · Pie table beside the Eastern Cottage");
  village.encounterWhen = "farm_help";
  hens(village, "farm_clear", [10,25], [13,25]);
  village.conversations = { garden_farmer: { variants: [
    { when: { farm_paid: true, farm_haggle: true }, lines: ["Paid in full. Even got a receipt. Two little footprints in the mud."] },
    { when: { farm_paid: true }, lines: ["First green shoot this morning. I've named it Jim."] },
    { when: { farm_clear: true, farm_haggle: true }, lines: ["Two foam refills, as agreed. You drive a hard bargain for a man fighting poultry."],
      set: { farm_paid: true, garden_foam: { add: 2 } } },
    { when: { farm_clear: true }, lines: ["You saved my seedlings. Here, take both pretzels. I was only keeping one for the scarecrow."],
      set: { farm_paid: true, garden_pretzels: { add: 2 } } },
    { when: { farm_help: true }, lines: ["Just south of me, in the beds. Come back when they're gone."] },
    { lines: [{ text: "Those hens dug up my whole garden. Could you run them off?", choices: [
      { text: "Happy to help", set: { farm_help: true }, lines: ["Bless you. Just south of here. Come back when it's quiet."] },
      { text: "For a fee", set: { farm_help: true, farm_haggle: true }, lines: ["Two foam refills. Any more and I’ll hire the hens to clear you out. They’re just south of me."] },
      { text: "Maybe later", lines: ["I'll keep glaring at them. Pub's north of here, by the tankard sign."] }
    ] }] }
  ] } };
}

// The first exchange still plays once. A place at the counter lets players
// defer the choice, recover it on older saves, or hear the result later.
export const deliveryFollowup = { variants: [
  { when: { cart_reported:true, cart_route:true }, lines:["I’ve set aside a wheel for Nell. Just in case she wants to build a barrel."] },
  { when: { cart_reported:true, cart_cache:true }, lines:["If Melvin asks, I’m out of pretzels."] },
  { when: { cart_route:true, forest_load:true }, set:{cart_reported:true}, lines: [
    { speaker:"Jim", text:"Eleven staves. The twelfth was holding the wheel on." },
    "Nell’s handiwork. She’d mend a cart with a sandwich if you’d lend her the bread."
  ] },
  { when: { cart_cache:true, orchard_cache:true }, set:{cart_reported:true}, lines: [
    { speaker:"Jim", text:"Found a pretzel in the orchard stores." },
    "Just the one? She always left two.",
    { speaker:"Melvin", text:"I may have remembered something." }
  ] },
  { when: { cart_route:true }, lines:["West at the fork in the Rotten Woods. Check the slip on the logging camp cart."] },
  { when: { cart_cache:true }, lines:["West of Barstool Meadow. Past the hens, look for the chest by the orchard board."] },
  { lines:[{ text:"Nell always made a stop on her rounds. What are you after?", choices:[
    { text:"Her route", set:{cart_route:true}, lines:[
      "West at the fork in the Rotten Woods. Read the slip on the logging camp cart.",
      { speaker:"Jim", text:"A paper trail. That’s a first for a woman who drives through hedges." }
    ] },
    { text:"Her supply cache", set:{cart_cache:true}, lines:[
      "Old orchard, west of Barstool Meadow. She kept a chest past the hens.",
      { speaker:"Jim", text:"She hired the hens, did she?" },
      "No. They took over."
    ] },
    { text:"Maybe later", lines:["You know where to find me. I’m minding a glass."] }
  ] }] }
] };
