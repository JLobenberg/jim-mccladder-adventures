// The words. Scenes shared with Test 6 keep its exact text, so the recorded voices
// and illustrations still play; `cuts` drops the lines this version doesn't need.
// New henhouse, freight-gate and extended trio conversations are also voiced in this edition.
import * as six from "../goneToIreland/scenes.js";
import { omissions as lean, leanHareText, leanRow } from "../goneToIreland/leanCut.js";
import { option as ask, leave, safe } from "../test5/scenes.js";
import { at } from "./world.js";

const read = text => ["", text], jim = text => ["Jim", text], mel = text => ["Melvin", text];
const farty = text => ["Mr. Farty Pants", text], odo = text => ["Odo", text], peg = text => ["Peg", text];

export const cuts = {
  ...Object.fromEntries(Object.entries(lean).filter(([id]) => id.startsWith("ie_"))),
  arch_arrival: ["Grass. Birds. A barstool. Now if I can find the rest of the pub, I can ask where I am."],
  gravy: ["Try asking a barman to refill a sword."],
  meeting: ["Where did you say?", "Ireland.", "Well, that last one’s fair.", "I’m from Ireland, for God’s sake!",
    "I’d always hoped that if I ever met one, I’d be wearing underwear.", "You’re warm. The books all say damp.", "That’ll be Galway you’re thinking of.",
    "I walked out through that stone arch down there. It sealed itself up behind me.", "Through it? Those old gates only work in nursery rhymes. Did you bump your head?",
    "Only on the way out. I had to shift the bloody walls first. There was an old road running right through the house.",
    "A road through a house? Are you quite sure, Jim?", "I thought we’d settled that, Jim. You must have bumped your head."],
  publican: ["We don’t say that one in here after dark.", "It’s the middle of the day.", "We’re not mad about it then, either."],
  gi_address: ["Thank you. That’s a new one to me."],
  gi_handwriting: ["A fella with lovely handwriting.", "I saw two fellas sneaking a barrel round the back of me local. I talked about it. Then a stranger gave me a sample and I woke up in Cell 9.",
    "I followed the old road out of the Temporary House. Came out through the stone arch in Barstool Meadow.", "My gran used to send us through that arch to ‘Ireland’. All we ever got was nettled.",
    "But that’s real lead. Here, turn it over."],
  pies: ["I may have lost me appetite in the last two minutes.", "I can’t smell a thing, Jim. Judging by your face, I’m rather glad.", "Turn her round a quarter.", "It’s the bloody floor!",
    "Six inches this way and we’re on level ground. Melvin, sit there.", "I can’t eat.", "Does that affect your weight on a chair?", "I’ll find out."],
  friends: ["Consolidated Valley Brewing Company • family recipes and outstanding property costs.", "Gutter over kitchen • postponed again.", "Why?", "She said to keep it somewhere dry."],
  gi_casks: ["That’s quite thoughtful, really."],
  gi_book: ["We could always be somewhere else on Thursday.", "So could Colm have.", "There’s a pen, on a chain."],
  walk: [],
};
// Skip cut lines by text and keep the original beat numbers, so voices, poses and
// pictures stay attached to the lines they were made for.
export function nextBeat(id, scene, from) {
  const skip = cuts[id];
  if (!skip) return from;
  let i = from;
  while (i < scene.rows.length) {
    const row = scene.rows[i];
    if (row.length !== 2 || (scene.choices && i === scene.rows.length - 1) || !skip.includes(row[1])) break;
    i++;
  }
  return i;
}
export const rowFor = leanRow;
export { leanHareText };

// Everybody who can be at the table by the end of this. Granny laid for eight.
export const EIGHT = ["Jim", "Melvin", "Mr. Farty Pants", "the publican", "Trudi", "the clerk", "Odo", "Peg"];

// Trade Town and the journal were written for the longer route. These are the facts
// they still need, all of them true by the time supper's over.
export const settled = { co_business: true, co_route: true, round_hops: true, round_water: true, round_vessel: true, round_offering: true,
  t5_received: true, t5_suspended: true, t5_withdrawn: true, t5_register_seen: true, t5_package_declined: true, t5_examined: true, t5_lift_seen_once: true,
  uw_complete: true, gi_tap: true, gi_brief: true, gi_truth: true };

function scenes(id, base, g) {
  const book = {};
  const add = (key, rows, set, next, choices, cancel = false) => { book[key] = { rows, set, next, choices, cancel }; };
  const say = (key, ...rows) => add(key, rows, null, null, null, true);
  const old = key => six.script(key, base, g) ?? base[key];
  const drank = Number(g("rw_saucers")) || 0;

  // ---- Barstool Meadow
  say("dry-stool", read(g("rw_brass") ? "Level as a judge, on a flat bit of stone. C.H. is cut in the seat." :
    "One barstool. No bar. C.H. is cut in the seat, and somebody’s wedged the short leg with a bit of brass."));
  add("rw_peg", [
    peg("I’m not looking at you. I’m told you don’t like it."),
    drank ? jim(drank === 1 ? "Missus, I may owe you for a saucer." : "Missus, I may owe you for " + (drank === 2 ? "two" : "three") + " of these.") : jim("Missus, is that stout for me?"),
    drank ? peg("…Well. They always did go. I thought it was the cat.") : peg("You leave it out, and they leave you alone."),
    peg("If you see my Colm over there, tell him the door’s not locked."),
    mel("Two summers now. He went out to work, and ‘Ireland’ took him."),
    jim("…I’ll tell him.")
  ], { gi_peg: true });
  if (g("rw_brass")) say("rw_peg_home", peg("I’ll sit up, so."));
  else if (g("rw_spoon") && !g("rw_told")) {
    add("rw_peg_home", [
      read("Jim puts the spoon on the table."),
      peg("He carried two. One for himself, and one for whoever sat down beside him."),
      peg("Is he well?"), jim("I wish I knew.")
    ], null, null, [ask("I’ll bring him home.", "rw_promise"), ask("I can’t promise you that.", "rw_honest")]);
  } else say("rw_peg_home", g("rw_told") ? peg("Under his stool. Mind it doesn’t wobble after.") : peg("You’ve the look of a man who wants feeding. There’s a plate, but it’s spoken for."));
  add("rw_promise", [peg("Don’t say it unless you mean it."), jim("I mean it. I don’t know that I can. They’re two different things.")], { gi_promise: true }, "rw_under");
  add("rw_honest", [peg("No. Thank you for not.")], null, "rw_under");
  add("rw_under", [peg("If it’s that gate you want, there’s a bit of brass under his stool. He only put it there so nobody’d spill.")], { rw_told: true });
  add("rw_take_brass", [read("Jim slips a flat stone under the short leg first. The stool doesn’t move."), read("A brass tally. EMPTIES. It has a notch in the rim.")], { rw_brass: true, t5_brass: true });

  // ---- The North Road
  if (!g("rw_drayman_met")) add("rw_drayman", [
    ["Old Drayman", "Thirty years I carted beer up this road. Two knocks on every cask. Rings, it’s empty. Doesn’t, it’s beer."],
    jim("And who carts it now?"),
    ["Old Drayman", "The company. Empties, mostly. Mind the ruts."],
    jim("That’s a fierce weight of nothing."),
    ["Old Drayman", "We’d a checker, in my day. Waved the empties by. We all did. Then he stopped coming."],
    read("Melvin has just knocked twice on the table. He looks at his hand.")
  ], { rw_drayman_met: true });
  else if (g("rw_trudi") && !g("rw_drayman_told")) add("rw_drayman", [
    mel("That checker. Did he ever knock on an empty?"), ["Old Drayman", "What for? Grand fella, though. Never took a drink. Tea. Black."], read("Melvin doesn’t say anything for a while.")
  ], { rw_drayman_told: true });
  else say("rw_drayman", ["Old Drayman", g("co_supper") ? "Up the road for supper, all of you? And nobody knocked?" : "Uphill both ways, this road. You’ll see."]);
  add("rw_rope", [mel("Quick release. You pull from the unloading side."), jim("Funny. I’ve seen a load come off like that before."), read("One loose end. One pull.")], null, null,
    [ask("Pull it.", "rw_rope_go"), leave], true);
  add("rw_rope_go", [["tumble"]], { rw_cart: true });

  // ---- The village
  add("gi_address", old("gi_address").rows, { gi_tap: true }, "gi_handwriting");
  add("gi_handwriting", old("gi_handwriting").rows.slice(0, 12), { gi_brief: true, co_publican: true });
  say("rw_bar", ["Publican", g("co_supper") ? "There’s eight clean plates and I’ve charged for none of them." : g("co_brew") ? "Well? Pour it, man." :
    g("gi_moved") ? "You found the jug? Farty’s stove is lit. Go on." : g("rw_trudi") ? "Trudi? In a BARREL? …Who else did they wave through?" :
    g("co_friends") ? "Mind the big hen." : "Eastern Lane. Follow the washing."]);
  say("mike-mcgurk", ["Mike McGurk", "Four things go in a beer."]);
  say("mark-mcflurp", ["Mark McFlurp", "Five. If you’ve any respect for the potato."]);
  add("rw_board", [
    read("GONE TO IRELAND. D. Pell, 14 May. The clerk, 20 May. C. Halloran. Bishop (dog). B. Tansey, post. Each one stamped, very neatly."),
    ...(g("rw_clerk") ? [read("Somebody’s crossed out THE CLERK.")] : [])
  ], { rw_board: true }, null, null, true);
  say("rw_thread", mel("There was a bit of blue on the pillar by the old shrine. In the woods."));
  say("rw_office", read(g("rw_clerk") ? "There’s a light on. Somebody in there is putting things back in the right cupboards." : "Nobody. Through the glass there’s a coat on a hook. The scarf’s still in the sleeve."));
  say("rw_farty_door", ["Pie man", "Can’t stop! I’ve eight to lay for, and only the two hands."]);
  say("rw_granny", farty("Granny only put that hare on a cask if she’d feed whoever carried it. " + hares(g)));
  if (Number(g("rw_hares")) >= 5 && !g("rw_stein")) add("rw_granny", [
    farty("Five of her hares! Then you’ll have found her five casks. She’d want you to have this, dear fellow."),
    read("Granny’s pewter stein. It holds more, and it hits harder.")
  ], { rw_stein: true, mug_tier: 3 });
  say("rw_porter", ["Porter", g("co_supper") ? "I’ve taken to knocking on everything. My wife’s gone to her mother’s." : g("rw_trudi") ? "I’ve lifted hundreds of those. Hundreds. I never thought to ask." : "Empties. You’d think they’d be lighter."]);
  say("rw_traveler", ["Traveler", g("co_recipe") ? "Woods are north. There’s a fella on the gate who weighs things." : "They’ll take a barrel up that road, but they won’t take me."]);
  say("rw_visitor", ["Woman with a basket", drank ? "Something’s been at the saucers! …You’ve foam on your lip." : "Did you put your saucer out? You don’t want them coming in to ask."]);

  // ---- The Common Fields
  add("rw_flock", [farty("The big one’s mine. It’s a matter between her and my picnic basket.")], { t5_flock: true });
  add("rw_nest", [
    farty("Bless her. She’s been sitting on it."),
    read("Granny’s book. On the last page: MY JUG’S BELOW, AT THE RECEIVING HALLS. HE SIGNED FOR IT. ASK HIM."),
    mel("Through the Rotten Woods, then east. …How on earth do I know that?"),
    read("There’s a coat hung on the fence, like a scarecrow. A bus ticket in the pocket. Single.")
  ], { co_recipe: true }, "gi_coat");
  add("gi_coat", old("gi_coat").rows.filter(([who, text]) => who ? !text.startsWith("Perhaps") : text.startsWith("Jim checks")), { gi_coat: true });
  say("rw_nested", read(g("co_recipe") ? "She’s laid an egg in the shape of an objection." : "Not while they’re watching."));

  // ---- The Rotten Woods
  if (g("rw_names")) say("rw_odo", odo(g("co_supper") ? "I knock on all of them now. It takes for ever." : "Rails are east. I’ll mind the lady."));
  else if (g("rw_brass")) add("rw_odo", [
    read("Odo turns the tally over. Notch down."),
    odo("I’ve to put what you weigh."), read("He licks the pencil. He doesn’t write anything."),
    odo("What are you called?"),
    read("JIM McCLADDER. MR. PANTS. MELVIN. It’s the first line in the book with nothing in the weight column.")
  ], { rw_names: true });
  else if (g("rw_trudi")) say("rw_odo", odo("Empties go through on a brass tally, notch down. The last lad who had one was the lad with the spoon."));
  else add("rw_odo", [
    odo("Freight only. Full loads pay. Empties go through for nothing."), jim("And who looks inside an empty?"), odo("What for? It’s empty."),
    ...(g("rw_odo_met") ? [] : [odo("Here, give those three a knock for me, would you? Me ears are gone.")])
  ], { rw_odo_met: true });
  add("rw_trudi", [
    mel("Bless you."), ["Cask", "Thank you."], jim("Who’s in there?"), ["Cask", "Nobody. I’m an empty."],
    ["lid"],
    read("It’s the woman from the Dry Tap, with a shoebox on her knees."),
    ["Trudi", "Is this the wedding?"], jim("It’s a wood."),
    odo("It said empty."), jim("Did you not knock?"), odo("You don’t knock on an empty. Who’d answer?"),
    read("Nobody says anything. Then Odo takes a spoon down off a nail. It has a ticket on it. SPOON."),
    odo("Two summers back. An empty went through heavy, and I found that on the boards after. I kept it, in case anybody came.")
  ], { rw_trudi: true, rw_spoon: true, gi_spoon: true, gi_trudi: true });
  say("rw_trudi_out", ["Trudi", g("rw_names") ? "Go on. I’m not getting back in it." : "Twenty-two, he said I was. ‘Heavy for an empty.’ I was mortified."]);
  if (!g("gi_oak")) {
    add("rw_oak", [read("A tin box, nailed up at the height of a man sitting. On the lid: M. It’s full of letters."), ...old("gi_oak").rows.slice(2)], null, null, [ask("Give him a minute.", "rw_minute"), ask("Are you all right?", "gi_wait")]);
    add("rw_minute", [read("Jim looks at another tree. It’s a very ordinary tree.")], null, "gi_letter");
    add("gi_wait", old("gi_wait").rows, null, "gi_letter");
    add("gi_letter", [mel("I’d thought, you see, that perhaps nobody had noticed.")], { gi_oak: true });
  } else say("rw_oak", read("Only the nail left. Melvin has the letters in his good pocket."));
  if (!g("rw_soup")) add("rw_spring", [
    ["Otherworld Custodian", "You are the guest from Ireland. You are late."], jim("You’ve HEARD of it?"),
    ["Otherworld Custodian", "We used to dine. The soup was hot."], jim("How late am I?"), ["Otherworld Custodian", "It was a good soup."]
  ], { rw_soup: true, schnitzel_coin: { add: 10 } });
  else say("rw_spring", read("Ten coins in the bowl, and nobody there. The water’s warm."));
  if (!g("rw_plan")) add("rw_plan", [
    read("A drawing of a pub. Counter, snug, a fire opposite the door. Behind the counter there’s a wide little man marked ME."),
    jim("That’s off me wall. That’s off me wall AT HOME."),
    read("Under it: YOURS, MR McCLADDER. ROOMS ABOVE. IN EXCHANGE, THE BREWER’S BOOK AND THE DEAD MAN’S LETTERS. A pen, on a string.")
  ], null, null, [ask("Leave it.", "rw_plan_leave"), ask("Tear it down.", "rw_plan_tear"), ask("…Read it again.", "rw_plan_again")], true);
  else say("rw_plan", read(g("rw_plan") === 2 ? "One nail, and a corner of paper." : "It’s still there. So is the pen."));
  add("rw_plan_again", [read("It’s a good drawing. The fire’s in the right place. Neither of the lads says a word.")], null, "rw_plan");
  add("rw_plan_leave", [jim("They’ll have to find another publican.")], { rw_plan: 1 });
  add("rw_plan_tear", [farty("That’s the kindling sorted, dear boy.")], { rw_plan: 2 });

  // ---- The Receiving Halls
  add("rw_mouth", [
    jim("I told a whole snug about that barrel, and there was one hood at the end of the bar. So I’m only telling you two."),
    farty("Telling us what, my boy?"), jim("That I’m frightened out of me wits."), farty("Oh, good. I thought it was only me."), mel("I’m dead, and I’m not enjoying it at all.")
  ], { rw_mouth: true, gi_door: true });
  add("rw_docket", [read("A rubber stamp. GONE TO IRELAND. The docket says one, with ink, delivered 7 May."),
    ...(g("rw_board") ? [jim("First name on the village board is the fourteenth."), mel("Then they ordered the stamp a week before anybody went.")] : [])], { rw_docket: true, ...(g("rw_board") && { rw_date: true }) }, null, null, true);
  say("rw_lids", read("Eleven barrel lids on hooks. Each has a ring of little holes bored under the rim, very neatly."), mel("Those are for breathing."));
  add("gi_caps", [
    read("There are two caps hung on the lever. One of them would do for a coal bucket."),
    jim("That’s Small Eamon’s. And that’s Fintan Daly’s beside it."),
    read("A box has come off the wall. HOW WAS YOUR JOURNEY? WE VALUE YOUR COMMENTS. The lid was painted shut."),
    read("“Very snug. Would come again. D. Pell.”"), read("“Could somebody tell my mother I’ll be late. C. Halloran.”"), read("Jim puts that one in his pocket.")
  ], { gi_caps: true, gi_cards: true });
  add("rw_clerk", [
    ["Cask", "…Is it Tuesday?"], ["lid"], read("A thin man in a good cardigan, holding half a sandwich."),
    ["The clerk", "I only came out for a sandwich."], mel("What did they tell you?"), ["The clerk", "An hour."],
    ["The clerk", "Roll that one where you like. I’m not getting back in."]
  ], { rw_clerk: true });
  say("rw_clerk_out", ["The clerk", "They’ve a book up by the gate. I’d have kept it better. …I’d have kept it differently."]);
  add("gi_casks", old("gi_casks").rows, { gi_casks: true });
  add("gi_book", old("gi_book").rows, null, null, old("gi_book").choices.map(c => ({ ...c, next: { gi_cross: "rw_cross", gi_names: "rw_write", gi_tear: "rw_tear" }[c.next] })));
  for (const [i, [key, line]] of [["rw_cross", mel("One line through all three. I don’t think they’ve a column for that.")], ["rw_write", farty("Jim McCladder, Melvin, Mr. Pants… Put ‘cook’.")], ["rw_tear", jim("They’ll have to go straight to Friday.")]].entries())
    add(key, [line, jim("I’ve been delivered once. I’ll not be delivered twice.")], { gi_thursday: i + 1, gi_book: true, rw_book: true });
  add("rw_jug", [
    ...base.signature.rows.slice(0, 4),
    mel("It was my book, Jim. I knocked on every full one. I waved the empties by."),
    farty("Then we’ll count them now, dear fellow.")
  ], { co_manifest: true, round_vessel: true });
  add("rw_pipe", g("co_manifest") ? [
    ["knock"], ["wait"], ["answer"],
    read("A long way down, three knocks come back."),
    read("Then somebody hums the second verse of something, badly."),
    jim("That’s Small Eamon. He never knew the first."),
    read("Jim hums him the first. It stops. It comes back twice as loud, and just as bad."),
    read("Then it’s further off. Then it’s gone."),
    read("There’s chalk on the wall, under the pipe. 23. 29. MOVED ON. It’s this morning’s date."),
    jim("…Right. Supper. Then we follow the freight.")
  ] : [["knock"], read("Just a pipe. It’s warm.")], g("co_manifest") ? { gi_moved: true } : null, null, null, !g("co_manifest"));
  if (g("gi_moved")) say("rw_pipe", ["knock"], read("Nothing now."));

  // ---- Supper
  add("brew", [
    farty("Spring water. Wild hops. Easy with that ladle, Jim."), farty("Would you do me a great kindness and keep Melvin company?"),
    mel("You’ve put my name on a place card."), jim("In pencil. In case you’re sitting beside a bore and need to shift."),
    farty("Are you ready to go home, Jim?"), jim("I am. I’d give a week’s wages to hear him tell me to get me wet coat off that settle."),
  ], { co_brew: true });
  add("supper", [
    farty("Every chair in Granny’s set. And I’ve had to borrow one for you, Melvin."),
    mel("You needn’t have. I can’t manage a bite."), ["Publican", "It’s a chair, Melvin. You needn’t eat it."],
    read("Eight places. There’s somebody in every one."),
    read("Jim takes the card out of his pocket and puts it by Peg’s plate."),
    peg("“…tell my mother I’ll be late.” Late. Well. Late’s all right."),
    ["drink"], ["wait"],
    jim("Same colour. Same taste. What did I miss?"),
    read("The floor stays where it is."),
    mel("I’ve saved you a place."), jim("Shift over, will you?")
  ], { co_supper: true, co_delivery: true, ...settled });
  add("north_road", [
    farty("I’ve a petition to put to the brewers in Trade Town. For Granny’s sake. Will you come along, Jim?"),
    jim("Aye. That brew didn’t get me home. But follow the freight and we might find where they took the lads."),
    ...(g("rw_soup") ? [mel("A bowl of soup’s turned up on the end of the bar. Nobody ordered it.")] : [])
  ], { t5_north: true });
  return book[id];
}
const hares = g => { const n = Number(g("rw_hares")) || 0; return g("rw_stein") ? "And you found all five." : n ? "You’ve found " + n + " of her five." : "There’s five of hers still out there somewhere. They sound full."; };

const own = new Set(["arch_arrival", "chicken", "gravy", "meeting", "walk", "assist", "publican", "gi_asking", "entrance", "pies", "friends", "laundry", "linen", "pillar", "mend", "seam", "thread"]);
export function script(id, base, g) {
  if (own.has(id) || id.startsWith("ie_")) return six.script(id, base, g);
  return scenes(id, base, g) ?? six.script(id, base, g);
}
const uniqueVoicedScenes = new Set(["rw_flock", "rw_nest", "rw_odo", "walk", "rw_mouth", "rw_jug", "mend", "rw_oak", "rw_bar"]);
export const voiceScene = id => uniqueVoicedScenes.has(id) ? id : six.voiceScene(id);

// What starts by itself, and where. Everything else waits for Jim to be curious.
export function next(state, story) {
  const { room, player: p } = state, g = story.get;
  if (!room.rw) return six.next(state, story);
  if (!safe(state)) return;
  const near = (o, r = 3) => Math.hypot(p.x - o.x, p.y - o.y) <= r;
  switch (room.id) {
    case "dry_arrival":
      if (!g("arch_arrival")) return "arch_arrival";
      if (!g("co_chicken") && near({ x: 16, y: 12 }, 4.6)) return "chicken";
      if (g("co_first") && !g("co_gravy")) return "gravy";
      if (g("co_gravy") && !g("co_seal") && near(at.hedge)) return "meeting";
      if (g("co_seal") && !g("gi_peg") && near(at.peg, 4.8)) return "rw_peg";
      break;
    case "dry_crossing":
      if (!g("co_walk")) return "walk";
      if (g("co_help") && !g("co_assist") && !state.party?.some(c => c.swing > 0)) return "assist";
      if (!g("rw_drayman_met") && g("co_help") && near(at.drayman, 4.6)) return "rw_drayman";
      break;
    case "dry_tap":
      if (!g("gi_tap") && near({ x: 12, y: 6 }, 3.5)) return "publican";
      if (g("co_brew") && !g("co_supper") && near({ x: 12, y: 9 }, 3.6)) return "supper";
      if (g("co_supper") && !g("t5_north")) return "north_road";
      break;
    case "dry_village":
      if (g("co_publican") && near({ x: 38, y: 27 }, 3.2)) {
        if (!g("co_friends")) return "entrance";
        if (g("gi_moved") && !g("co_brew")) return "brew";
      }
      break;
    case "dry_fields":
      if (!g("t5_flock") && !g("co_fields_clear") && state.waves.next > 0) return "rw_flock";
      break;
    case "dry_forest":
      if (g("rw_rap_c") && !g("rw_trudi")) return "rw_trudi";
      break;
    case "rw_halls":
      if (!g("rw_mouth")) return "rw_mouth";
      if (g("rw_hook") && !g("gi_caps")) return "gi_caps";
      if (g("rw_ahem") && !g("rw_clerk")) return "rw_clerk";
      if (g("rw_wheel") && !g("gi_casks")) return "gi_casks";
      if (g("rw_twin") && g("gi_caps") && g("gi_casks") && !g("rw_book") && p.y > 23 && p.y < 34 && p.x > 24 && p.x < 40) return "gi_book";
      break;
  }
}
