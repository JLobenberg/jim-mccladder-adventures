// Test 6 only: one ordinary day in Kilnabrack, ending at the pub door.
// The pub, the stranger and the fall are the existing opening, untouched.
// Art is borrowed from the Kilderkin kit. All words are a first draft.
import { playlists } from "../music.js";
import { furnishedRoom } from "../test5/cottages.js";
import { safe } from "../test5/scenes.js";
import { places } from "../company.js";

export const VILLAGE = "ie_village", HOME = "ie_home";
const KIT = "./assets/kilderkin/", NET = "./assets/npc-network/";
const THATCH = "./assets/art-staging/environmental-batch-5/buildings/cottage-thatch-a.png";
const BARRELS = "./assets/art-staging/valley-batches-1-2/props/barrel-pair.png";

export const VOUCHES = ["ie_vouch_cooper", "ie_vouch_snug", "ie_vouch_bread"];
export const vouched = g => VOUCHES.filter(k => g(k)).length;

const thing = (id, x, y, prompt, w = 1.2, d = .8) => ({ id, dialogue: id, x, y, w, d, prompt });
const who = (id, name, sheet, x, y) => ({ id, name, character: "villager-" + sheet, x, y, facing: "south", dialogue: id });
const SHEETS = { "elder-woman": "cottages", "market-woman": "cottages", tradesman: "cottages", edda: "npc-network", gert: "npc-network", ida: "npc-network", klaus: "npc-network", maeve: "npc-network" };

export function addPrologue(world, characters = {}) {
  const pub = world.prison_block, tap = world.dry_tap;
  const shared = { test5: true, cast: tap.cast, ireland: true };
  Object.assign(places, { [HOME]: "Jim’s Cottage", [VILLAGE]: "Kilnabrack" });

  // ---- Jim's cottage ------------------------------------------------------
  const home = world[HOME] = {
    ...furnishedRoom({ id: HOME, name: "Jim’s Cottage", parent: VILLAGE, x: 5, y: 11, style: "home", edge: 3, items: [
      ["cottage-bed-teal", 6.5, 7], ["cottage-kitchen-dresser", 16, 4.6], ["home-bookcase", 9.5, 4.6],
      ["cottage-recipe-table", 12, 9], ["cottage-wooden-chair", 10, 9.2], ["cottage-storage-chest", 18, 9],
      ["home-copper-kettle", 19.5, 8.6], ["home-knot-rug", 12, 12.5]
    ] }, playlists.valley),
    ...shared
  };
  home.playerStart = { x: 7.5, y: 8.5 };
  home.interactables = home.interactables.map(i => ({ ...i, when: { ie_tankard: true } }));
  home.exits = home.exits.map(e => ({ ...e, when: { ie_tankard: true }, lockedMessage: "Not without Da’s tankard. It’s on the dresser." }));
  home.interactables.push(
    thing("ie_jar", 12, 9.3, "Count the pub jar", 2, 1.2),
    thing("ie_tankard", 16, 4.9, "Look at Da’s tankard", 2),
    thing("ie_plan", 9.5, 4.9, "Look at the drawing", 2),
    thing("ie_bed", 6.5, 7.3, "Consider the bed", 2));

  // ---- Kilnabrack ---------------------------------------------------------
  const W = 56, H = 30;
  const rows = Array.from({ length: H }, () => Array(W).fill("g"));
  const fill = (x0, y0, x1, y1, c) => { for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) rows[y][x] = c; };
  fill(2, 12, 44, 16, "s");                  // the street
  fill(44, 13, 55, 15, "p"); fill(49, 5, 51, 13, "p"); // the old road
  fill(22, 16, 24, 22, "p"); fill(24, 21, 47, 23, "p"); fill(8, 16, 10, 24, "p");
  fill(26, 16, 31, 19, "s");

  const room = world[VILLAGE] = {
    ...shared, id: VILLAGE, name: "Kilnabrack", quiet: true, mechanisms: true,
    musicPlaylist: playlists.kilderkin, bounds: { minX: 0, minY: 0, maxX: W, maxY: H }, playerStart: { x: 5, y: 12.5 },
    spawns: {}, portalZones: {}, terrain: { rows: rows.map(r => r.join("")), legend: { g: "grass", p: "path", s: "stone" } },
    enemies: [], props: [], obstacles: [], standing: [], npcs: [], interactables: [], conversations: {},
    triggers: [], gates: [], targets: [], exits: [],
    edges: [{ side: "north", start: 0, end: W }, { side: "south", start: 0, end: W }, { side: "west", start: 0, end: H }, { side: "east", start: 0, end: H }],
    barriers: [
      // Back gardens behind the fronts, and the four hedges.
      { x: 22, y: 5.5, w: 44, h: 11 }, { x: 28, y: .75, w: 56, h: 1.5 }, { x: 28, y: 29.25, w: 56, h: 1.5 },
      { x: .75, y: 15, w: 1.5, h: 30 }, { x: 55.25, y: 15, w: 1.5, h: 30 }
    ]
  };
  function put(url, x, y, size, solid) {
    room.standing.push({ id: "ie/" + room.standing.length, url, x, y, size });
    if (solid) room.barriers.push({ x, y: y - solid[1] / 2, w: solid[0], h: solid[1] });
  }
  const kit = (file, x, y, size, solid) => put(KIT + file + ".png", x, y, size, solid);
  const tree = (id, x, y) => room.props.push({ id, x, y });

  put(THATCH, 5, 11, [64, 80]);
  kit("terrace-ochre", 11, 11, [64, 112]);
  kit("terrace-cream", 15.5, 11, [64, 112]);
  kit("terrace-rose", 20, 11, [64, 112]);
  kit("pub", 28, 11, [128, 128]);
  kit("terrace-sage", 34, 11, [64, 112]);
  kit("forge", 39.5, 11, [96, 96]);
  put(THATCH, 46, 25, [64, 80], [3.8, 3]);
  kit("slate", 16.6, 12.3, [40, 28], [2, .6]);
  kit("pint-table", 33.5, 13.2, [32, 28], [1.6, .8]);
  kit("bench", 20.5, 18, [32, 20], [2, .8]);
  kit("fingerpost", 24.7, 12.4, [24, 40], [.7, .5]);
  kit("bunting", 24, 9, [96, 28]);
  for (const x of [8, 24, 32, 43]) kit("lamp", x, 12.4, [16, 48], [.5, .4]);
  for (const x of [13, 17.5, 25.5, 30.5]) kit("flower-tub", x, 11.9, [16, 16]);
  put(BARRELS, 41.5, 12.8, [32, 24], [1.8, .8]);
  put(NET + "saucer.png", 46.5, 12.6, [14, 8]);
  put(NET + "tally.png", 52.8, 14.2, [30, 16]);
  put(NET + "luggage.png", 48.3, 7.5, [34, 26], [1.6, .8]);
  // The old gateway: two stones and nothing behind them.
  room.props.push({ id: "rock-moss-large-a", x: 48.5, y: 4.6 }, { id: "rock-moss-large-b", x: 51.8, y: 4.6 });
  for (let x = 2.5; x < 20; x += 1) if (x < 7.5 || x > 10.5) room.props.push({ id: "fence-h-a", x, y: 24.5 });
  for (const [x, y] of [[3, 19], [14, 20], [17, 27], [34, 27], [40, 18], [53, 21], [44, 6], [54.5, 7], [31, 25]]) tree("tree-oak-a", x, y);
  for (const [x, y] of [[5, 27], [28, 27.5], [52, 27], [37, 26], [46, 9], [53.5, 11]]) tree("tree-willow-a", x, y);
  for (const [x, y] of [[13, 17], [18, 22], [32, 19], [43, 19], [47, 17], [45, 8], [54, 17]]) tree("bush-flowering-a", x, y);

  function person(id, name, sheet, x, y) {
    characters["villager-" + sheet] = "./assets/" + (SHEETS[sheet] || "kilderkin") + "/villager-" + sheet + ".png";
    room.npcs.push(who(id, name, sheet, x, y));
  }
  person("ie_breen", "Constable Breen", "ferryman", 9, 13);
  person("ie_keane", "Mrs. Keane", "ida", 21.8, 13);
  person("ie_aoife", "Aoife the Baker", "baker", 11.5, 13);
  person("ie_hegarty", "Hegarty the Cooper", "smith", 37.5, 13.2);
  person("ie_mossie", "Mossie", "miller", 32.3, 13.3);
  person("ie_tadgh", "Tadgh", "tradesman", 34.8, 13.3);
  person("ie_biddy", "Biddy Nolan", "edda", 15, 18);
  person("ie_quill", "Mistress Quill", "maeve", 30, 20);
  person("ie_liam", "Liam the Fiddler", "fiddler", 20.5, 19);
  person("ie_pat", "Pat Cullinane", "gert", 43.5, 25.2);
  person("ie_sweeney", "Sergeant Sweeney", "publican", 45.5, 15.8);

  // Gone the moment the bus is, whether or not he was on it.
  person("ie_stranger", "Man at the Stop", "klaus", 25.7, 13);
  Object.assign(room.npcs.at(-1), { dialogue: "ie_stop", leaveWhen: "ie_bus" });

  room.interactables.push(
    { ...thing("ie_homedoor", 5, 11.45, "Go home", 1.5, .7), door: { room: HOME, x: 12, y: 12.5 } },
    thing("ie_letting", 19.6, 11.5, "Look in the empty shop", 1.5, .7),
    { ...thing("ie_pubshut", 28, 11.5, "Try the pub door", 1.8, .7), hideWhen: "ie_deal" },
    { ...thing("ie_pubdoor", 28, 11.5, "Go in for a pint", 1.8, .7), revealWhen: "ie_deal", when: { ie_deal: true, ie_bus: true },
      door: { room: pub.id, x: pub.playerStart.x, y: pub.playerStart.y } },
    thing("ie_notice", 16.6, 12.5, "Read the notice board", 1.8, .7),
    thing("ie_knock", 15, 11.5, "Knock", 1.2, .7),
    thing("ie_casks", 41.5, 13, "Look at the casks", 1.8, .9),
    thing("ie_post", 24.7, 12.6, "Read the bus post", 1, .5),
    thing("ie_saucer", 46.5, 12.9, "Look at the saucer", 1, .8),
    thing("ie_tally", 52.8, 14.4, "Pick at the ruts", 1.6, 1),
    thing("ie_bag", 48.3, 7.8, "Look at the satchel", 1.8, 1),
    thing("ie_gate", 50.1, 5, "Look through the old gateway", 2, 1));
  return world;
}

// ---- Words -----------------------------------------------------------------
export function prologueScenes(add, g) {
  const jim = text => ["Jim", text], say = name => text => [name, text], read = text => ["", text];
  const ask = (text, next, set) => ({ text, next, set }), later = text => ({ text, next: null });
  const one = (id, rows, set) => add(id, rows, set);
  const breen = say("Constable Breen"), sweeney = say("Sergeant Sweeney"), keane = say("Mrs. Keane"), aoife = say("Aoife"),
    hegarty = say("Hegarty"), mossie = say("Mossie"), tadgh = say("Tadgh"), biddy = say("Biddy"), quill = say("Mistress Quill"),
    liam = say("Liam"), pat = say("Pat"), bus = say("Man at the Stop");
  const names = vouched(g);

  one("ie_wake", [
    read("Morning in Kilnabrack. Or close enough to morning that nobody can prove otherwise."),
    jim("Right. Who put the sun there?"),
    jim("Big day. Mrs. Keane’s showing me the empty shop. My empty shop, if she’s any sense."),
    jim("Da’s tankard comes with me. A man looking at his own premises should have something to hold.")
  ], { ie_woke: true });
  one("ie_jar", [
    read("A pickle jar, labelled PUB in three kinds of ink."),
    jim("Forty-one pounds, a button and a Canadian dime."),
    jim("That’s two years of not buying the second round. Don’t tell anyone I’ve been not buying it."),
    read("At the bottom is an I.O.U. FIVE POUND. F. DALY, EASTER. He has not said which Easter.")
  ], { ie_jar: true });
  one("ie_tankard", g("ie_tankard") ? [jim("Got you. Sit still.")] : [
    read("Pewter, dented on one side. Under the base, scratched with a nail: FOR THE FIRST ONE IN YOUR OWN PLACE. DA."),
    jim("He meant I was to pull it, not drink it."),
    jim("I’ve drunk about nine thousand out of it while we waited."),
    jim("...Come on, so. You can have a look at the place.")
  ], { ie_tankard: true });
  one("ie_plan", [
    read("A drawing in pencil and gravy. A bar, a fire, and a very large man labelled ME."),
    jim("The fire goes opposite the door. You see it from the road, and you’re in before you’ve decided."),
    jim("Ma said a house with the fire facing the door never lets a stranger go by cold."),
    jim("She meant it as a warning about the draught. I took it as a business plan.")
  ], { ie_plan: true });
  one("ie_bed", [jim("No. We’ve been through this. You had your turn.")]);

  // ---- The constables ------------------------------------------------------
  add("ie_constable", [
    breen("McCladder. Stand there a minute. You’re not in trouble. That’s a new one for both of us."),
    breen("Nora Cullinane went out for milk a week last Tuesday. Dinny Roche walked home from a wedding on Friday with his pipes."),
    breen("Neither of them arrived."),
    jim("Dinny walking off with his pipes is the first good news I’ve had all week."),
    breen("Jim."),
    jim("...No. Sorry. Nora’s a grand woman."),
    breen("Where were you Tuesday?")
  ], null, null, [
    ask("The pub.", "ie_statement", { ie_alibi: 1 }),
    ask("A different part of the pub.", "ie_statement", { ie_alibi: 2 }),
    ask("Is this about the barrel?", "ie_statement", { ie_alibi: 3 })
  ]);
  add("ie_statement", [
    ...(g("ie_alibi") === 3 ? [breen("What barrel?"), jim("No barrel. Never heard of barrels.")] : [breen("I had you down for that already. I wrote it last week.")]),
    breen("You’d tell me if you saw anything on the old road? Lights, carts, a stranger?"),
    jim("Fairies?"),
    read("Breen turns to the back of his notebook. There is a column headed F. It has five ticks in it."),
    breen("I’m not writing it down. I’m keeping count of who says it."),
    breen("Sergeant’s out at the old road now, if you think of anything. Off with you.")
  ], { ie_constable: true });
  one("ie_breen", [breen("Still not arrested, McCladder. Make the most of it.")]);

  // ---- The premises --------------------------------------------------------
  add("ie_keane", g("ie_deal") ? [keane("First of May. I’ll not let it to another soul before then. Don’t make a liar of me.")] :
    !g("ie_offer") ? [
      keane("So you came. And upright."),
      keane("Six years it’s been shut. It wants a roof slate, a floor and somebody with more hope than sense."),
      jim("I’ve been told I’m most of that."),
      keane("I’ll hold it till spring. But I want two people in this village who’ll say you’d make a go of it."),
      jim("Two? Living?"),
      keane("Living, sober at the time of asking, and not yourself."),
      keane("Aoife at the bakery. Hegarty at the forge. Mossie in the snug. Any two will do me.")
    ] : names < 2 ? [keane(names ? "That’s one name. One name is a friend. Two is a reference." : "No names yet? Aoife, Hegarty or Mossie. Go and be likeable.")] : [
      keane("Two names. I checked them. One of them used a long word about you."),
      ...(g("ie_vouch_bread") ? [keane("Aoife says you sat with Pat Cullinane and didn’t try to sell him anything.")] : []),
      ...(g("ie_vouch_cooper") ? [keane("Hegarty says you tied a knot that stayed tied. He sounded shaken.")] : []),
      ...(g("ie_vouch_snug") ? [keane("Mossie says you’ve a palate. He says it like it’s a medical thing.")] : []),
      keane("What’ll you call it?")
    ], g("ie_offer") ? null : { ie_offer: true }, null,
    g("ie_offer") && !g("ie_deal") && names >= 2 ? [
      ask("McCladder’s.", "ie_deal", { ie_name: 1 }),
      ask("The Open Door.", "ie_deal", { ie_name: 2 }),
      ask("Da’s.", "ie_deal", { ie_name: 3 })
    ] : undefined);
  add("ie_deal", [
    ...(g("ie_name") === 3 ? [read("Mrs. Keane looks at the tankard, and then, for a good while, at the roof."), keane("He’d have been unbearable.")] :
      g("ie_name") === 2 ? [keane("With you in it, it’d never shut.")] : [keane("Modest.")]),
    keane("Done, so. It’s yours to lose till the first of May."),
    read("She puts the key in his hand, closes his fingers on it, and then takes it straight back."),
    keane("That was so you’d know the weight of it."),
    jim("That’s the best day I’ve had since I was born, and I don’t remember that one."),
    jim("This calls for a pint.")
  ], { ie_deal: true });
  one("ie_letting", [
    read("Dust, one chair, a calendar six years stale. On the far wall, a fireplace."),
    jim("Opposite the door. Would you look at that. Opposite the bloody door."),
    jim("Counter there. Snug there. Fintan barred there.")
  ], { ie_seen_shop: true });

  // ---- Aoife, and Pat ------------------------------------------------------
  one("ie_aoife", g("ie_vouch_bread") ? [aoife("You did right by him. I’ve told Mrs. Keane, so you’re stuck with it.")] :
    g("ie_sat") ? [
      aoife("He ate it?"), jim("Half. He’s saving the heel for her."),
      aoife("...Right. You can tell Keane I said you’d run a decent house."),
      aoife("A decent house is one where a person can sit and not be asked how they are.")
    ] : g("ie_loaf") ? [aoife("Pat’s is the thatch at the bottom of the green, east side. Go on, it’s cooling.")] : [
      aoife("You want my good name? I want this loaf taken to Pat Cullinane."),
      aoife("He’s not left the step since Nora went. He’ll not take it off me again. He thinks I pity him."),
      jim("Do you?"), aoife("Of course I do. That’s why it has to be you. Nobody’ll think you mean anything.")
    ], g("ie_vouch_bread") ? null : g("ie_sat") ? { ie_vouch_bread: true } : { ie_loaf: true });
  add("ie_pat", g("ie_sat") ? [pat("The kettle’s on. It’s been on. Go on about your day.")] : !g("ie_loaf") ? [
    pat("I’m waiting on my wife."), jim("Has she the key?"), pat("She has. It’s the milk I’m worried about.")
  ] : [
    pat("Is that Aoife’s bread? I told her I’m not a charity."),
    jim("It’s not charity. I dropped it."),
    pat("Did you?"), jim("I will if you don’t take it."),
    read("Pat takes it. He breaks it in two and puts the bigger half on a second plate."),
    pat("She’d only gone for milk. Ten minutes. The jug was on the old road, stood upright, full."),
    pat("Who sets a jug down careful and then runs away from her own life?"),
    pat("Biddy says it’s the Good People. The Sergeant says Liverpool. Which do you say?")
  ], null, null, !g("ie_sat") && g("ie_loaf") ? [
    ask("I say leave the light on.", "ie_pat_light"),
    ask("I don’t know, Pat.", "ie_pat_honest"),
    ask("Fairies can’t abide Nora. She’ll be home by dinner.", "ie_pat_joke")
  ] : undefined);
  add("ie_pat_light", [pat("It’s not been off."), jim("Then she’ll not miss it."), read("They sit until the bread is gone. Jim says nothing for nearly four minutes, a local record.")], { ie_sat: true });
  add("ie_pat_honest", [pat("No. You’re the first to own up to it."), read("Pat moves along the step. Jim sits. Neither of them is any use, together, for some time.")], { ie_sat: true });
  add("ie_pat_joke", [read("Pat looks at him. Then he makes a noise like a gate. It takes Jim a moment to know it’s a laugh."), pat("God forgive you. She would, too. She’d send them back for the change."), read("Jim stays till the bread is gone.")], { ie_sat: true });

  // ---- Hegarty’s knot ------------------------------------------------------
  add("ie_hegarty", g("ie_vouch_cooper") ? [hegarty("It’s still holding. I’ve been looking at it. I don’t care for it.")] : [
    hegarty("My word on you? You couldn’t keep your own laces shut."),
    hegarty("Tie me this cask to the cart. It has to hold all day on a bad road, and come off in one pull at the far end."),
    jim("I saw two fellas do exactly that round the back of the pub the other night."),
    hegarty("At night? Whose fellas?"), jim("Never saw them before. Lovely knot."),
    hegarty("Well, show me. What goes on first?")
  ], null, null, g("ie_vouch_cooper") ? undefined : [
    ask("A granny knot, and trust in God.", "ie_knot_bad"),
    ask("Twice round the post, so it bites.", "ie_knot2"),
    ask("I sit on the barrel.", "ie_knot_sit"), later("Let me think about it.")
  ]);
  add("ie_knot_bad", [hegarty("God has seen your granny knot. He’s not coming."), jim("Give me another go.")], null, "ie_hegarty_retry");
  add("ie_knot_sit", [hegarty("All day? On a bad road?"), jim("I’ve sat through worse.")], null, "ie_hegarty_retry");
  add("ie_hegarty_retry", [hegarty("It has to hold. What goes on first?")], null, null, [
    ask("Twice round the post, so it bites.", "ie_knot2"), ask("A bigger granny knot.", "ie_knot_bad"), later("Let me think about it.")]);
  add("ie_knot2", [hegarty("Huh. It bites. Now finish it so one pull frees the lot.")], null, null, [
    ask("Seven more knots. For luck.", "ie_knot_seven"),
    ask("A loop tucked under, with the tail hanging.", "ie_knot_done"),
    ask("A pretty bow.", "ie_knot_bow")
  ]);
  add("ie_knot_seven", [hegarty("They’d be at it till Lent. Try again.")], null, "ie_knot2");
  add("ie_knot_bow", [hegarty("It’s a cask, not a christening. Try again.")], null, "ie_knot2");
  add("ie_knot_done", [
    read("Jim pulls the tail. The whole load drops free and rolls politely to Hegarty’s foot."),
    hegarty("...That’s no farm knot. That’s a man who moves a great many barrels and wants to be quick away."),
    jim("Sure maybe they were in a hurry to get a drink."),
    hegarty("I’ll give Keane your name. Don’t show anyone else that.")
  ], { ie_vouch_cooper: true });
  one("ie_casks", [read("Every cask wears Hegarty’s mark but one. That one has no mark at all, only a row of little holes under the rim."), jim("Somebody’s had the woodworm something shocking.")], { ie_clue_holes: true });

  // ---- The snug ------------------------------------------------------------
  add("ie_mossie", g("ie_vouch_snug") ? [mossie("The finest judge of a pint in the county. I’ve told several people. I told a man at the bus stop.")] : [
    mossie("Keane wants a reference? A publican needs one thing. Three glasses, Jim."),
    mossie("One’s the pub’s porter. One’s from Tadgh’s shed, where he keeps his onions. One is cold tea."),
    tadgh("It is not beside the onions. It is above them.")
  ], null, null, g("ie_vouch_snug") ? undefined : [ask("Line them up.", "ie_taste"), later("Too early even for me.")]);
  add("ie_taste", [
    read("The first is dark, soft and smells faintly of the pub’s own chimney."),
    read("The second is dark, lively and brings tears to the eyes."),
    read("The third is dark, still and tastes of somebody’s aunt."),
    mossie("Which one’s from the shed?")
  ], null, null, [ask("The first.", "ie_taste_wrong"), ask("The second.", "ie_taste_right"), ask("The third.", "ie_taste_wrong")]);
  add("ie_taste_wrong", [mossie("And you want to sell the stuff?"), jim("I was warming up. Pour them again.")], null, "ie_taste");
  add("ie_taste_right", [
    jim("Onion. Late onion. Planted after Paddy’s Day."),
    tadgh("The week after. That’s witchcraft."),
    mossie("That’s nine thousand pints of study. You’ve my word, and Tadgh’s if he stops crying."),
    mossie("Fintan Daly owes you a fiver, I hear."), jim("He’s owed it me since Easter. That’s not a debt any more, that’s a pension.")
  ], { ie_vouch_snug: true });
  one("ie_tadgh", [
    tadgh("Quiet in here without Small Eamon humming."),
    jim("Did he ever get the first verse?"),
    tadgh("Never. Second verse, start to finish, and off key. He’ll turn up. You can’t lose a noise like that.")
  ]);

  // ---- Everyone has a view ---------------------------------------------------
  add("ie_biddy", [
    biddy("You leave a drop out on the wall, and they leave you alone."),
    jim("Who’s they, Biddy?"),
    biddy("We don’t say. Say them and they think they’re wanted."),
    biddy("Nora laughed at me for it. Dinny drank out of my saucer.")
  ], { ie_heard_biddy: true }, null, [
    ask("Biddy, there’s no such thing.", "ie_biddy_no"), ask("I’ll watch my step.", "ie_biddy_yes"), later("Good day to you.")]);
  one("ie_biddy_no", [biddy("That’s what they’d want you saying."), jim("Then they’re very easily pleased.")]);
  one("ie_biddy_yes", [biddy("You will not. But it was nice of you to say."), biddy("If you’re ever among them, take nothing you’re offered. Not a sup.")]);
  one("ie_quill", [
    quill("Fairies. Every time a person in this county gets on a boat, fairies."),
    quill("My grandmother’s uncle came back after a year claiming he’d been to a country where the cows had opinions."),
    jim("And had he?"),
    quill("He’d been to Manchester. No one believed that either."),
    quill("People want to hear the thing they already think. Anything else, they call drink.")
  ]);
  one("ie_liam", [
    liam("Dinny owes me the back half of a reel. He’d never leave a tune in the middle."),
    liam("And I heard pipes Saturday night, out east. Under the road, if that’s a place."),
    jim("Had you been in the pub?"),
    liam("I had."), jim("Well, then."), liam("I’ve been in the pub thirty years, Jim. I’ve never heard the ground play.")
  ], { ie_clue_pipes: true });

  // ---- The old road ----------------------------------------------------------
  const found = g("ie_clue_bag") && g("ie_clue_pipes") && g("ie_heard_biddy");
  add("ie_sweeney", g("ie_walk") ? [sweeney("Saucer, pipes, satchel, stones. I’ve read it nine times. It doesn’t get any further.")] :
    !found ? [
      sweeney("Don’t walk on anything."),
      ...(g("ie_clue_tally") ? [sweeney("A brass disc with a notch? That’s the third. One at the Cullinane jug, one by the wedding road.")] : [sweeney("Cart ruts, fresh, and no cart. They run up to those stones and stop.")]),
      sweeney("I know Dinny left the wedding at ten. I don’t know a thing after it. You drink with these people."),
      sweeney("Ask around. Who saw him, who heard him, and what did he leave behind?"),
      jim("Is that an order?"), sweeney("It’s a favour. Don’t let on.")
    ] : [
      sweeney("You’ve the look of a man who’s been listening. Dinny leaves the wedding at ten. What’s the first thing he does?")
    ], g("ie_walk") || found ? null : { ie_heard_sweeney: true }, null, found && !g("ie_walk") ? [
      ask("Drinks Biddy’s saucer off the wall.", "ie_walk2"),
      ask("Plays a reel under the ground.", "ie_walk_wrong"),
      ask("Sits down and loses his satchel.", "ie_walk_wrong"),
      later("Let me get it straight first.")
    ] : undefined);
  one("ie_walk_wrong", [sweeney("In that order? Think about it. Where was the wall, and where was the bag?")]);
  add("ie_walk2", [sweeney("He would. Then up the old road, full of cake and other people’s porter. Who has him next?")], null, null, [
    ask("Liam hears pipes, out east.", "ie_walk3"),
    ask("Hegarty sells him a cask.", "ie_walk_wrong"),
    later("Let me get it straight first.")
  ]);
  add("ie_walk3", [sweeney("And the satchel’s here, this side of the stones. So what was he doing when it came off him?")], null, null, [
    ask("Running home.", "ie_walk_wrong2"),
    ask("Going on, somewhere he needed his pipes and not his bag.", "ie_walk4")
  ]);
  one("ie_walk_wrong2", [sweeney("Home’s behind him, Jim. The bag’s past the last house.")]);
  add("ie_walk4", [
    read("Sweeney writes it down, reads it over, and looks at the stones for a long time."),
    sweeney("Somebody asked him to play. A man doesn’t take his pipes out in the dark for nobody."),
    jim("He’d go anywhere for a free drink and somebody to listen."),
    jim("...So would I."),
    sweeney("Then do me a second favour. If anybody offers you either, ask where.")
  ], { ie_walk: true });
  one("ie_saucer", [read("A saucer of porter on the wall, with a leaf in it. It has been topped up this morning."), jim("Criminal waste.")]);
  one("ie_tally", [
    read("Pressed into the rut: a round brass disc with one notch filed in the edge. No name. The number 12."),
    jim("Cloakroom ticket. Some poor soul’s going home without a coat.")
  ], { ie_clue_tally: true });
  one("ie_bag", [
    read("A leather satchel with D.R. burned into the flap. Inside: two reeds, a slice of wedding cake and no pipes."),
    jim("Dinny never left cake in his life."),
    read("He stands holding it for a moment. Then he puts it back exactly how it was, for the Sergeant.")
  ], { ie_clue_bag: true });
  one("ie_gate", [
    read("Two old standing stones and a field. Between them: grass, a cow and the usual sky."),
    read("A warm breath of air comes across from the field. It smells of somebody else’s beer."),
    jim("...That’s the cow. That’s probably the cow.")
  ], { ie_clue_gate: true });

  // ---- The news gets round -------------------------------------------------
  // Once the key is promised, everyone has something to say before the pint.
  if (g("ie_deal")) {
    if (g("ie_vouch_bread")) one("ie_aoife", [
      aoife("I heard. News goes faster than you do."),
      aoife("I’ll send up the bread for your first night. You’ll pay for the second."),
      jim("What if there’s no second night?"),
      aoife("Then you’ll owe me for one, and you’ll have to stay open till you’ve paid it.")
    ], { ie_told_aoife: true });
    if (g("ie_vouch_cooper")) one("ie_hegarty", [
      hegarty("You’ll want casks."), jim("I’ll want credit."),
      hegarty("You’ll want casks on credit. God help me."),
      hegarty("Your da still owes me for a hoop. I’ll put it on yours and you can inherit it properly.")
    ], { ie_told_hegarty: true });
    if (g("ie_vouch_snug")) one("ie_mossie", [
      mossie("I’ll be there the first night. That corner, by the fire."),
      jim("You’ve never seen the place."),
      mossie("It’s got a corner and a fire. I’ve drunk in worse for thirty years."),
      tadgh("You’ve drunk in this one for thirty years."), mossie("I know what I said.")
    ], { ie_told_mossie: true });
    one("ie_tadgh", [
      tadgh("I’ll bring the onions."), jim("You will not."),
      tadgh("For the sandwiches, Jim."), jim("...Bring the onions.")
    ], { ie_told_tadgh: true });
    if (g("ie_sat") || !g("ie_loaf")) one("ie_pat", g("ie_sat") ? [
      pat("A pub. Will you have a light in the window?"),
      jim("Fire opposite the door. You’ll see it from the road."),
      read("Pat thinks about the road for a long moment."),
      pat("Keep it in late, so. For people walking."),
      jim("I will."), pat("Don’t say it easy."), jim("...I will, Pat.")
    ] : [pat("A pub. Well. Somebody ought to get what they were waiting for.")], { ie_told_pat: true });
    one("ie_biddy", [
      biddy("Put a saucer on your wall."), jim("It’s a pub, Biddy. The whole inside is a saucer."),
      biddy("On the wall. Outside. So they needn’t come in for it."),
      read("She says it so simply that he almost agrees to."),
      biddy("Dinny drank mine, the night he went. Clean off the wall.")
    ], { ie_told_biddy: true, ie_heard_biddy: true });
    one("ie_quill", [
      quill("You’ll have to add up."), jim("I can add."),
      quill("You can add in your own favour. I taught you. I’ve never forgiven either of us."),
      quill("Well done, James. I mean it. Don’t look at me like that or I’ll take it back.")
    ], { ie_told_quill: true });
    one("ie_liam", [
      liam("You’ll want music."), jim("I’ll want quiet, paying customers."),
      liam("You’ll get me. Me and Dinny, Fridays, once he turns up."),
      jim("Fridays, so. I’ll keep him a chair."),
      liam("Keep it near the door. I heard his pipes Saturday, out east, under the road.")
    ], { ie_told_liam: true, ie_clue_pipes: true });
    one("ie_breen", [
      breen("A licensed premises. You."), breen("I’ll have to inspect it. Frequently. At closing."),
      jim("Will you pay?"), breen("I’ll be on duty.")
    ], { ie_told_breen: true });
  }

  // ---- Odds and ends ---------------------------------------------------------
  one("ie_notice", [
    read("MISSING. NORA CULLINANE. DENIS ‘DINNY’ ROCHE. Any information to Sergeant Sweeney."),
    read("Under it, in another hand: ASK WHO’S LEAVING THE SAUCERS. Under that: ME. IT’S ME. BIDDY."),
    read("Under that: WHIST DRIVE CANCELLED.")
  ]);
  one("ie_knock", [read("A voice within: ‘If that’s Jim McCladder, we’ve no money.’"), jim("I’ve money of my own!"), read("A long silence. ‘Is that him?’")]);
  one("ie_post", [read("BUS. MONDAY, WEDNESDAY, AND WHEN HE’S PASSING."), jim("Never been wrong yet.")]);
  one("ie_pubshut", [
    read("The door’s on the latch. Smell of the fire, clink of glass."),
    jim(g("ie_offer") ? "No. Two names first. I want to walk in there with something to say." : "Not yet. Mrs. Keane first, and on my own two feet.")
  ]);
  one("ie_stop", [bus("Waiting on the bus. Don’t let me keep you."), read("He has a newspaper, a fine coat for a weekday, and all the patience in the world.")]);
  add("ie_busman", [
    bus("You look like a man with news."),
    jim("I’m a man with premises. Nearly. Fire opposite the door and all."),
    bus("A publican! You’ll know your casks."),
    jim("I know two fellas were loading them out the back of that very pub the other night. No lamp. Lovely knot."),
    bus("Did you see their faces?"),
    jim("Saw the knot."),
    bus("And did you tell anyone?"),
    jim("Only the whole snug. And yourself."),
    bus("That’s very good of you. What did you say your name was?"),
    jim("McCladder. Jim. You’ll see it over a door."),
    bus("I’m sure I’ll see it written somewhere."),
    read("The bus comes. When it pulls away, he hasn’t got on it, and he isn’t at the stop.")
  ], { ie_bus: true });
}

// ---- When things start -----------------------------------------------------

export function prologueNext(state, story) {
  const { room, player: p } = state, g = story.get;
  if (!safe(state)) return;
  if (room.id === HOME && !g("ie_woke")) return "ie_wake";
  if (room.id !== VILLAGE) return;
  if (!g("ie_constable") && p.x > 6.5) return "ie_constable";
  if (g("ie_deal") && !g("ie_bus") && (Math.hypot(p.x - 25.7, p.y - 13) < 3 || Math.hypot(p.x - 28, p.y - 11.5) < 3)) return "ie_busman";
}

export function prologueMarker(id, story) {
  const g = story.get;
  if (id === "ie_tankard") return g("ie_tankard") ? null : "main";
  if (!g("ie_constable")) return null;
  if (id === "ie_sweeney" && !g("ie_walk") && (!g("ie_heard_sweeney") || (g("ie_clue_bag") && g("ie_clue_pipes") && g("ie_heard_biddy")))) return "side";
  if (id === "ie_keane") return !g("ie_offer") || (!g("ie_deal") && vouched(g) >= 2) ? "main" : null;
  if (g("ie_offer") && vouched(g) < 2) {
    if (id === "ie_hegarty" && !g("ie_vouch_cooper")) return "main";
    if (id === "ie_mossie" && !g("ie_vouch_snug")) return "main";
    if (id === "ie_aoife" && !g("ie_vouch_bread")) return "main";
    if (id === "ie_pat" && g("ie_loaf") && !g("ie_sat")) return "main";
  }
  return null;
}

export function prologueGoal(goal, story, room) {
  const g = story.get;
  function lead(id, heading, text, where, target, label) {
    return { ...goal, number: 1, roundStep: id, runHeading: heading,
      runContext: "Kilnabrack. Two people are missing and everybody has a theory. Jim has a pub to think about.",
      text, task: text, local: undefined, clues: clues(g), sides: [],
      navigation: { id, room: where, target, label, emptyRun: true } };
  }
  if (!g("ie_tankard")) return lead("ie_tankard", "A big day", "Take Da’s tankard off the dresser.", HOME, "ie_tankard", "Dresser");
  if (!g("ie_constable")) return lead("ie_constable", "A big day", "Step out into Kilnabrack.", VILLAGE, "ie_breen", "The street");
  if (!g("ie_offer")) return lead("ie_offer", "The empty shop", "Meet Mrs. Keane at the empty shop, west of the pub.", VILLAGE, "ie_keane", "Mrs. Keane");
  const n = vouched(g);
  if (!g("ie_deal") && n < 2) {
    const target = g("ie_loaf") && !g("ie_sat") ? ["ie_pat", "Pat Cullinane"] : g("ie_sat") && !g("ie_vouch_bread") ? ["ie_aoife", "Aoife"] :
      !g("ie_vouch_cooper") ? ["ie_hegarty", "Hegarty"] : !g("ie_vouch_snug") ? ["ie_mossie", "Mossie"] : ["ie_aoife", "Aoife"];
    return lead("ie_names", "Two good names", "Find two people to vouch for you (" + n + "/2): Aoife the baker, Hegarty the cooper or Mossie in the snug.", VILLAGE, ...target);
  }
  if (!g("ie_deal")) return lead("ie_deal", "Two good names", "Take your two names back to Mrs. Keane.", VILLAGE, "ie_keane", "Mrs. Keane");
  if (!g("ie_bus")) return lead("ie_bus", "On the way to the pub", "Pass the man at the bus stop beside the pub.", VILLAGE, "ie_stranger", "Bus stop");
  return lead("ie_pint", "A pint to celebrate", "Go to the pub for a pint. Or tell the village your news first.", VILLAGE, "ie_pubdoor", "The pub");
}
function clues(g) {
  return [
    g("ie_constable") && "Missing: Nora Cullinane, a week last Tuesday. Dinny Roche, Friday.",
    g("ie_clue_tally") && "A notched brass disc in the cart ruts. Number 12.",
    g("ie_clue_bag") && "Dinny’s satchel by the old road, cake and all.",
    g("ie_clue_pipes") && "Liam heard pipes under the east road.",
    g("ie_walk") && "Dinny’s walk: the saucer, the pipes, the satchel, the stones. Somebody asked him to play.",
    g("ie_clue_holes") && "A cask with no mark and little holes under the rim.",
    g("ie_vouch_cooper") && "That barrel knot is for moving a lot of casks quickly."
  ].filter(Boolean).slice(-4);
}
