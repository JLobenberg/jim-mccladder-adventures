// Claude's Rewritten Campaign (Development > Test Campaigns). An edition of Test 6:
// Ireland, the prison and Trade Town are shared with it. Everything between the arch
// and the bridge into Trade Town is this folder. docs/CLAUDES_REWRITTEN_CAMPAIGN.md
export * from "../goneToIreland/index.js";
import * as six from "../goneToIreland/index.js";
import { createPerformance as perform } from "../test5/performance.js";
import { createWorldDetails as details } from "../../render/test5.js";
import { shot } from "../../render/introductions.js";
import { addLeanTapActors, leanTapPoses } from "../goneToIreland/leanWorld.js";
import { clips } from "../../audio/voices.js";
import { clearVoices } from "./clearVoices.js";
import { henhouseVoices } from "./henhouseVoices.js";
import { odoVoices } from "./odoVoices.js";
import { trioVoices } from "./trioVoices.js";
import { publicanVoices } from "./publicanVoices.js";
import { rewrite, at } from "./world.js";
import * as edition from "./script.js";

// The rewritten Dry Tap has a newly cast Publican. Do not fall back to the old
// Test 6 takes, even for a stale save. The Ireland opening Publican is separate.
const otherPublicanOrActor = c => c.speaker !== "Publican" || c.scene === "c01";
export const voiceClips = [{ scene: "pies", speaker: "Mr. Farty Pants", text: edition.leanHareText, path: "assets/audio/voices/lean/farty-hare-short.mp3" }, ...publicanVoices, ...clearVoices.filter(otherPublicanOrActor), ...henhouseVoices, ...odoVoices, ...trioVoices, ...clips.filter(otherPublicanOrActor)];

export const buildTrial = (save, characters = {}, portraits) =>
  addLeanTapActors(rewrite(six.buildTrial(save, characters, portraits), save, characters), characters);

// ---- Pictures. Restore the approved illustrated conversations, keeping the rewrite’s
// own beat map and the shortened pie exchange. New world-only scenes stay in-world.
const pictures = {
  walk: [[0, "rw-walk-conversation-v1"]],
  rw_mouth: [[0, "rw-mouth-conversation-v1"]],
  rw_jug: [[0, "rw-jug-conversation-v1"], [3, null], [4, "rw-jug-conversation-v1"]],
  mend: [[0, "rw-mend-conversation-v1"]],
  rw_bar: [[0, "tap-bar"]],
  friends: [[0, "farty-friends-bills"], [2, "farty-friends-worry"], [5, "farty-friends-hen"], [6, "farty-friends-decision-rw-v2"]],
  supper: [[0, "supper-chair"], [3, null], [8, "supper-failed-pint"], [9, null], [10, "supper-saved-seat"]],
  brew: [[0, "brew-ladle"], [2, "brew-place-card"], [4, "brew-ready"], [5, "brew-homesick"]],
  rw_oak: [[0, "oak-box"], [1, "oak-reading"]], rw_minute: [[0, "oak-minute"]], gi_wait: [[0, "oak-wait"]], gi_letter: [[0, "oak-remembered"]],
  rw_nest: [[0, "fields-nest"], [1, "fields-recipe"], [3, "fields-coat"]], gi_coat: [[0, "fields-ticket"], [3, "fields-missing"]],
};
export function panel(scene, beat, page) {
  const own = pictures[scene];
  // All shared scene indices are original indices (nextBeat skips cut lines).
  // Only the pie conversation needs the lean mapping: its table repair was cut.
  return own ? own.findLast(([from]) => beat >= from)?.[1] ?? undefined : shot(scene, beat, page, scene === "pies");
}

const cues = { knock: "knock", answer: "answer", lid: "creak", tumble: "crash", drink: "clink" };
const present = (n, g) => (!n.when || !!g(n.when)) && !(n.until && g(n.until));

export function createPerformance(options) {
  const { stage, state, story, notify } = options, g = story.get;
  if (!state.room.rw) return perform({ ...options, edition, nextBeat: edition.nextBeat, rowFor: edition.rowFor });
  const comers = state.room.npcs.filter(n => n.when || n.until);
  if (stage) {
    const pose = stage.pose.bind(stage);
    stage.pose = (key, beat, t, staging) => {
      const result = pose(key, beat, t, staging), v = stage.visual;
      v.actors ??= [];
      if (state.room.leanTapActors) v.actors.push(...leanTapPoses(state.room, story, key, beat, t));
      // Somebody who's still in the barrel can't also be standing beside it. Peg goes in when she's said her piece.
      for (const n of comers) v.actors.push({ id: n.id, x: n.x, y: n.y, facing: { south: { x: 0, y: 1 }, north: { x: 0, y: -1 }, west: { x: -1, y: 0 }, east: { x: 1, y: 0 } }[n.facing],
        hidden: !present(n, g) && key !== (n.id === "rw_peg" ? "rw_peg" : null) });
      if (key === "supper" && beat === 6) v.mug = .6 * Math.sin(Math.PI * Math.min(1, t));
      return result;
    };
  }
  let last;
  return perform({ ...options, edition, nextBeat: edition.nextBeat, rowFor: edition.rowFor,
    notify: (text, ms) => notify(text.startsWith("The Last Round") ? "Eight at the table." : text, ms),
    draw: beat => {
      const now = beat?.key ? beat.key + ":" + beat.index : null;
      if (now !== last) { last = now; if (beat?.row?.length === 1 && cues[beat.row[0]]) stage?.sound(cues[beat.row[0]]); }
      options.draw?.(beat);
    } });
}
// The old silent tableaux were staged for the longer scenes. Only the signature still fits.
export function createInserts(root, state, story) {
  const draw = six.createInserts(root, state, story);
  return beat => draw(!state.room.rw || beat?.key === "rw_jug" && beat.index < 4 ? beat && { ...beat, key: beat.key === "rw_jug" ? "signature" : beat.key } : null);
}
// Same arch, same seal. The rest of the old set dressing belonged to the old maps.
export const createWorldDetails = options => details(options.room.rw ? { ...options, room: { ...options.room, id: "rw" } } : options);

// ---- Talking and looking
export const stationScene = (t, story) => t.rw ? target(t, story.get) : t.device || t.door ? null : six.stationScene(t, story);
function target(t, g) {
  if (t.rw === "dry-stool") return g("rw_told") && !g("rw_brass") ? "rw_take_brass" : "dry-stool";
  if (t.rw === "rw_nest") return g("co_fields_clear") && !g("co_recipe") ? "rw_nest" : "rw_nested";
  if (t.rw === "laundry") return g("round_mended") ? "seam" : g("round_linen") ? "mend" : g("round_missing") ? "rw_thread" : "laundry";
  return t.rw;
}
export function talkPrompt(t, s) {
  if (!t.rw) return t.device ? null : six.talkPrompt(t, s);
  if (target(t, s.get) === "rw_take_brass") return "take the brass";
  return t.prompt ?? "talk to " + t.name;
}
export function questMarker(t, s, state) {
  const g = s.get;
  if (!state.room.rw) return six.questMarker(t, s, state);
  if (t.id === "pants" && g("co_publican") && !g("co_friends")) return "main";
  if (t.id === "rw_peg_home" && g("rw_spoon") && !g("rw_told")) return "main";
  if (t.id === "rw_odo" && (g("rw_brass") ? !g("rw_names") : !g("rw_odo_met"))) return "main";
  return null;
}
export const sideOffer = (t, s) => t.rw ? false : six.sideOffer(t, s);
export function syncReturnToSenderStations(state, story) {
  if (!state.room.rw) return six.syncReturnToSenderStations(state, story);
  state.npcs = state.room.npcs.filter(n => present(n, story.get));
}

// ---- The journal. One clear thing to do, in Jim's words, and never the answer.
const steps = [
  ["arch_arrival", "dry_arrival", "The grass", "Find a way out of the hollow.", null],
  ["co_seal", "dry_arrival", "The grass", "Find somebody. Anybody.", g => g("co_first") ? { x: 19, y: 11.25, label: "Rustling hedge" } : null],
  ["gi_peg", "dry_arrival", "The saucers", "Follow Melvin north.", { x: 12.4, y: 9.8, label: "The wall" }],
  ["co_publican", "dry_tap", "The hare on the seal", "Ask at the Dry Tap who brewed the pint.", { label: "The Dry Tap" }],
  ["co_friends", "dry_village", "The brewer’s family", "Eastern Lane. The cottage by the washing.", { x: 38, y: 27.4, label: "Cottage by the washing" }],
  ["co_recipe", "dry_fields", "Granny’s book", "It’s in the henhouse. The hens have opinions.", { target: "rw_nest", label: "Henhouse" }],
  ["rw_trudi", "dry_forest", "Through the woods", "Granny’s jug is past the freight gate.", { target: "rw_odo", label: "The freight gate" }],
  ["rw_told", "dry_meadow_cottage", "The spoon", "He carried two spoons. Somebody in the valley will know whose this is.", { label: "Home, for somebody" }, "dry_arrival"],
  ["rw_brass", "dry_arrival", "The spoon", "Under his stool.", { target: "dry-stool", label: "The stool" }],
  ["rw_names", "dry_forest", "Return empty", "Take the tally to Odo.", { target: "rw_odo", label: "The freight gate" }],
  ["rw_book", "rw_halls", "Goods inward", "Two catches hold the Twin Gate. Hook to the west, Wheel to the east.", null],
  ["rw_boss", "rw_halls", "Goods inward", "Get past the Freight Warden.", null],
  ["co_manifest", "rw_halls", "Goods inward", "Find Granny’s jug.", null],
  ["gi_moved", "rw_halls", "Goods inward", "There’s something in that pipe.", null],
  ["co_brew", "dry_village", "The Returning Hare", "Bring the jug to Farty’s stove.", { x: 38, y: 27.4, label: "Farty’s cottage" }],
  ["co_supper", "dry_tap", "The Returning Hare", "Supper, at the Dry Tap.", { label: "The Dry Tap" }],
  ["t5_north", "dry_tap", "The north road", "Finish up. The road north is through the woods.", { label: "The Dry Tap" }],
];
const facts = g => [
  "A hooded man bought me a pint. I woke up in a cell.",
  g("co_seal") && "The seal on it is the Returning Hare.",
  g("gi_peg") && "Peg’s Colm went out to work two summers ago.",
  g("rw_cart") && "The company’s carts use that knot. One pull.",
  g("gi_coat") && "Fintan Daly’s coat is on a fence in the Common Fields. Fintan isn’t.",
  g("rw_trudi") && "Trudi went through the freight gate as an empty. Nobody knocked.",
  g("rw_told") && "The spoon’s one of Colm’s.",
  g("rw_plan") && "Somebody’s been in my house.",
  g("rw_date") && "The GONE TO IRELAND stamp was ordered a week before the first one went.",
  g("gi_casks") && "There are three casks made to measure. One has a cushion.",
  g("gi_book") && "I came in as a barrel. Fourteen stone of me.",
  g("co_manifest") && "Melvin signed for Granny’s jug.",
  g("gi_moved") && "Small Eamon’s alive. 23 and 29 were moved on this morning."
].filter(Boolean);

export function roundGoal(story, room, pad) {
  const g = story.get;
  if (!room.rw) return six.roundGoal(story, room, pad);
  const done = !!g("t5_north");
  const [flag, where, heading, text, nav, via] = done ? ["t5_north", "trade_square", "The north road", "Follow the freight north, to Trade Town.", { label: "Trade Town" }] : steps.find(([k]) => !g(k)) ?? steps.at(-1);
  const pin = typeof nav === "function" ? nav(g) : nav;
  const hares = Number(g("rw_hares")) || 0, sides = [];
  if (hares && !g("rw_stein")) sides.push({ id: "rw_hares", title: "Granny’s five casks", text: hares < 5 ? "Lead hares: " + hares + "/5. Full casks thud. Some of them rattle." : "All five. Farty ought to see these." });
  if (g("rw_stein")) sides.push({ id: "rw_hares", title: "Granny’s five casks", text: "Her stein is Jim’s.", done: true });
  if (g("round_missing")) sides.push({ id: "rw_linen", title: "Melvin’s unmentionables", done: !!g("round_mended"), text: g("round_linen") ? "Back to the washing line with them." : "Blue thread, somewhere near the shrine in the Rotten Woods." });
  return { company: true, number: 1, title: "Return Empty", location: room.name ?? "", text, task: text, runHeading: heading, runContext: "", roundStep: "rw_" + flag,
    clues: facts(g), sides, navigation: pin ? { id: "rw_" + flag, room: where, ...pin } : { id: "rw_" + flag, room: where, search: true, label: heading } };
}
export const context = (goal, places, story, side) => side ? "" : goal.roundStep?.startsWith("rw_") ? "" :
  goal.roundStep === "complete" && !goal.runContext ? "Granny’s table is full again. The pint didn’t take Jim home. Two of his friends went through here this morning, going the other way." : six.context(goal, places, story, side);
export const journalStep = (goal, story, side, room) => side?.id?.startsWith("rw_") ? { objective: side.text } : six.journalStep(goal, story, side, room);
export function createNotes(world, story, options) {
  const notes = six.createNotes(world, story, options);
  return { ...notes, pages: () => notes.pages().filter(p => p.id !== "signature" || !story.get("rw_book")) };
}

// Asked for, from the journal: a nudge, then the answer.
export function puzzleHelp(room, g, p) {
  if (!room.rw) return six.puzzleHelp(room, g, p);
  if (room.id === "rw_halls") {
    if (p.x < 18 && p.y > 38 && !g("rw_cooper")) return ["Cooper’s Row", "Only an empty will roll. Knock on all four.", "Knock the eastern cask west. It stops against the full one. Then knock it north, onto the plate."];
    if (p.x > 45 && p.y > 38 && !g("rw_bay")) return g("rw_clerk") ? ["Loading Bay", "Two empties now. Full casks and the stones are for stopping against.",
      "Eastern cask: south, then west. The clerk’s: north, then east."] : ["Loading Bay", "Two plates and one empty. Keep knocking.", "One of them isn’t beer. Knock on the cask to the west."];
    if (g("rw_ready") && !g("rw_boss")) return ["The Freight Warden", "He shrugs off a tankard.", "Get a cask between you and him, and knock it at him."];
  }
  if (room.id === "dry_forest" && !g("rw_trudi")) return ["The freight gate", "Odo asked for something.", "Knock on all three casks by his scales."];
  if (room.id === "dry_forest" && g("rw_trudi") && !g("rw_lane")) return ["A shorter way", "Odo’s casks aren’t tied down any more.", "Knock one of them west. It’ll go through the old barricade."];
  if (room.id === "dry_arrival" && !g("rw_hollow")) return ["The hollow", "There’s a barrel. There’s a fence.", "Stand east of the barrel and smack it."];
  return null;
}
export { at };
