// The seven questlines: what the journal says, and where each one points next.
// A quest is worked out from the story flags every time, never stored.
import { reader, ORDERS, YARD, CURIOS, NIGHT, EVENING, DAY } from "./flags.js";
import { CAST } from "./cast.js";

export const QUESTS = [
  { id: "so", n: 0, title: "The Standing Order", main: true }, { id: "sw", n: 1, title: "Short Weight" }, { id: "lh", n: 2, title: "The Loose Horse" },
  { id: "ko", n: 3, title: "The Kobold of Coopers’ Court" }, { id: "np", n: 4, title: "Nobody Pays" }, { id: "td", n: 5, title: "Two Sides of a Door" }, { id: "mo", n: 6, title: "The Motion" }
];
const who = person => ({ person }), spot = (room, x, y, name) => ({ room, x, y, name });
const SPOTS = {
  scales: spot("trade_square", 56, 46.6, "The public scales"), doorG: spot("trade_beer", 14.8, 5, "The big door"), doorK: spot("trade_spirits", 14.4, 5, "The other side"),
  drawer: spot("trade_records", 12, 6, "The humming drawer"), loft: spot("nn_loft", 12, 8, "Róisín’s loft"), quay: spot("trade_square", 60, 70.4, "The quay bench"),
  bench: spot("trade_square", 60.4, 57.8, "A bench in the square"), yard: spot("nn_yard", 16, 12, "The Passenger Yard"), bed: spot("trade_pub", 19.4, 5.4, "Your room at the Taproom"), slate: spot("trade_pub", 14.6, 4.4, "The Taproom slate")
};
const SELLER = { oats: "brid", wicks: "elsa", casks: "roisin", scale: "gert", horse: "ida", hours: "niamh" };
const SOLD = { oats: "Bríd sells him thin oats", wicks: "Elsa sells him five lamp wicks", casks: "Róisín makes his hare-stamped casks", scale: "Gert altered the public scale for him",
  horse: "Ida logs his night cart as a loose horse", hours: "The porters load for him at night" };
const LEADS = ["brid", "ida", "roisin", "elsa", "edda", "gert", "fritz"];

// Each step: [is it still to do?, what to do, why (short), where]
const STEPS = {
  so: has => {
    const n = has.num("so_n"), next = LEADS.find(id => has("ld_" + id) && !{ brid: has("so_oats"), ida: has("so_horse"), roisin: has("so_casks"), elsa: has("so_wicks"), gert: has("so_scale"), fritz: has("so_hours"), edda: true }[id])
      ?? Object.values(SELLER)[ORDERS.findIndex(o => !has("so_" + o))];
    return [
      [!has("so_start"), "Ask Lotte at the Taproom who handles the hare-marked casks.", who("lotte")],
      [has.test6&&!has("so_four")&&!has("so_casks"),"Show the hare to Róisín in Coopers’ Court. She makes the barrels.",who("roisin")],
      [!has("so_four"), n ? `Find who else sells to Mr. N. O’Body (${n} of 4). Show people the hare.` : "Show the hare to people who deal in odd things. " + CAST[next].name + " is a good start.", who(next)],
      [!has("so_laid"), "Ask Anselm at the Town Archive to lay the orders side by side.", who("anselm")],
      [!has("so_minute") && has("td_done"), "Greta and Klaus are speaking again, so both keys to the guild strongbox can turn. Ask either of them. Or work out where Passenger Row was, and tell Anselm.", who("greta")],
      [!has("so_minute"), "Find out who opened the account. Work out where Passenger Row was and tell Anselm, or get both keys to the guild strongbox turned.",
        has("row_ida") || has("row_elsa") || has("row_ernst") ? who("anselm") : who("ida")],
      [!has("so_dieter"), "Ask Dieter what happened on Closing Night." + (has("edda_tickets") || has("so_tags") ? "" : " Edda might know how to put it kindly."), who("dieter")],
      [has.num("yard_n") < 3, `Look round the Passenger Yard behind the Old Coach House (${has.num("yard_n")} of 3).`, SPOTS.yard],
      [!has("meet_called"), "Ask Lotte to get the whole town into the Taproom.", who("lotte")],
      [!has("so_done"), "Tell them. The Taproom, this evening.", who("lotte")]
    ];
  },
  sw: has => [
    [!has("sw_known"), "Weigh Agnes’s loaf on another scale, or take a close look at the public one. Bríd has a counter scale.", has("sw_pivot") ? who("brid") : has("sw_loaf") ? SPOTS.scales : who("brid")],
    [!has("sw_gert"), has("sw_thread") ? "Elsa says Gert ties bows like that. Talk to Gert." : "Somebody altered that beam. Gert looks after it.", who("gert")],
    [!has("sw_done"), "Go down to the public scales, by day, and get it said.", has.phase === DAY ? who("nora") : SPOTS.bed]
  ],
  lh: has => [
    [!has("lh_both") && !has("lh_seen"), "Ida says it’s a loose horse. Edda says loose horses don’t have wheels. Hear them both, or go and see.", has("lh_ida") ? who("edda") : who("ida")],
    [!has("lh_seen"), has.phase === NIGHT ? "Follow the seventh cart. Not too close." : "Wait on the quay bench until after dark, and follow the seventh cart.", has.phase === NIGHT ? { cart: true, name: "The seventh cart" } : SPOTS.quay],
    [!has("lh_done"), "Tell Ida what her loose horse really is.", who("ida")]
  ],
  ko: has => [
    [!has("ko_met"), has("ko_tally") ? "Somebody marked the way out. Try leaving a snack on the saucer in the loft." : "Have a look round Róisín’s loft.", SPOTS.loft],
    [!has("h_eoin_hello"), "Speak to the man in the hay in Róisín’s loft.", who("eoin")],
    [!has("ko_home"), "Find Eoin somewhere to live. Lotte might want help, Edda might have a bed, or he could stay.", !has("ko_lotte") ? who("lotte") : !has("ko_edda") ? who("edda") : who("eoin")]
  ],
  np: has => [
    [!has("np_heard"), "Hear all sides of the stoppage: " + [["np_niamh", "Niamh"], ["np_maeve", "Maeve"], ["np_fritz", "Fritz"], ["np_letters", "whatever is in Fritz’s drawer"]].filter(([f]) => !has(f)).map(([, t]) => t).join(", ") + ".",
      !has("np_niamh") ? who("niamh") : !has("np_maeve") ? who("maeve") : !has("np_fritz") ? who("fritz") : SPOTS.drawer],
    [!has("np_done"), "Put the eleven letters in front of Maeve, Niamh and Fritz.", who("maeve")]
  ],
  td: has => [
    [!has("td_greta") || !has("td_klaus"), "Greta says Klaus bolted the door. See what Klaus says. Then see what Greta says to that.", has("td_greta") ? who("klaus") : who("greta")],
    [!has("td_doors"), "Look at the door itself, from both sides.", has("td_doorg") ? SPOTS.doorK : SPOTS.doorG],
    [!has("td_lotte"), "No bolt on either side. Ask Lotte what’s in the middle.", who("lotte")],
    [!has("td_done"), "Catch Greta and Klaus in the Taproom of an evening, with Lotte.", has.phase === EVENING ? who("lotte") : SPOTS.bench]
  ],
  mo: has => [[!has("mo_done"), "Change some minds before the vote. Doing right by people seems to help. The slate in the Taproom keeps count.", SPOTS.slate]]
};
const STORY = {
  so: has => (has("so_done") ? "The town has heard what the witness accounts may be paying for. " + ["", "The orders have stopped.", "The next sack has a note in it.", "The next cart will be followed."][has.num("so_choice")] + " The goods arch is still shut."
    : has("so_minute") ? "An undated minute charges the board of three people to “nobody”. Dieter was on duty when the gate shut."
    : has("so_laid") ? "The orders carry a boarding charge for witnesses. Jim suspects the town has been supplying a prison."
    : has.num("so_n") ? "The orders are in the name of Mr. N. O’Body. Who collects them?"
    : "The Returning Hare is Farty’s granny’s mark, but it reached Jim on a pint in Ireland. Who handles the casks up here?"),
  sw: has => (has("sw_done") ? "Two ounces in every pound. The beam is true, the ovens are lit, and " + ["", "Gert has somewhere to be at two o’clock.", "Gert is allowed to hold the ladder.", "the whole square heard about it."][has.num("sw_told")] : "Nora’s scale says Agnes bakes short. Agnes says her arms don’t lie. One of them is wrong, and neither is a liar."),
  lh: has => (has("lh_done") ? "Nobody is driving. The horse does the round alone, and the town loads her in the dark. " + (has.num("lh_book") === 1 ? "It’s in the toll book now, in full." : "The toll book still says “loose horse”, on purpose.") : "On Tuesday nights something goes through town that Ida calls a horse and Edda calls a cart."),
  ko: has => (has("ko_done") ? "Eoin says he got out in a load of sacks. He " + ["", "washes glasses at the Taproom, and somebody tipped him.", "has a bed at Porter’s Rest and carries things for a living.", "is the best kobold Coopers’ Court has ever had."][has.num("ko_home")] : "Somebody in Róisín’s loft sweeps the floor, sorts the staves and drinks the cat’s milk."),
  np: has => (has("np_done") ? "The yard is moving again. " + ["", "Every night hour is in the book, and Mr. O’Body is paying for it.", "The carters pay half, the office pays half, and there’s dinner.", "Nothing gets loaded after dark any more. Not by a porter."][has.num("np_deal")] : "The porters load a cart every Tuesday night and nobody pays them, so they’ve sat down. Maeve says they never asked."),
  td: has => (has("td_done") ? "Greta and Klaus are brewing together. " + (has.num("td_truth") === 1 ? "Lotte told them the truth, and got her hair pulled for it." : "Officially it was the frost. Nobody believes it, and nobody minds.") : "Greta and Klaus shared a cellar until one of them bolted the door. Each says it was the other."),
  mo: has => (has("mo_done") ? "Dieter rubbed the word “not” off the slate himself. " + (has("mo_carried") ? "Carried. Officially, Ireland exists." : "It wasn’t carried, but nobody laughed. Next year it’ll be close.") : "Every year the Taproom votes that Ireland does not exist. Every year it passes. Then there are sausages.")
};

export const started = (id, has) => has(id + "_start");
export const finished = (id, has) => has(id + "_done");
// { id, n, title, main, active, done, summary, task, target, steps: [{ text, done }] }
export function questLog(flags, test6=false) {
  const has = reader(flags);
  has.test6=test6;
  return QUESTS.map(q => {
    const done = finished(q.id, has), active = !done && (q.main || started(q.id, has)), steps = STEPS[q.id](has);
    const at = steps.findIndex(([open]) => open), step = steps[at];
    return { ...q, done, active, summary: STORY[q.id](has), task: done ? (q.main ? "Look at the goods arch in the Passenger Yard once more." : "Done.") : step?.[1] ?? "", target: done ? (q.main && !has("epilogue") ? SPOTS.yard : null) : step?.[2] ?? null,
      steps: q.id === "so" && !has("so_four") ? ORDERS.filter(o => has("so_" + o)).map(o => ({ text: SOLD[o], done: true })) : [] };
  });
}
export { SPOTS };

// ---- Clues, and the ones that don't agree -------------------------------------
export function clues(flags) {
  const has = reader(flags), list = [];
  const add = (when, title, text, extra = {}) => when && list.push({ title, text, ...extra });
  add(has("qm_knot"),"The knot from Ireland","Róisín showed Jim a quick-release knot ordered this spring. He saw the same knot on the barrel behind his Irish pub. Fritz’s porters collect the casks after dark.");
  add(has("so_n"), "Mr. N. O’Body’s orders", ORDERS.filter(o => has("so_" + o)).map(o => "· " + SOLD[o] + ".").join("\n") + (has("so_laid") ? "\n\nThe same stamp on every order. “Witnesses. Hold separately.”" : ""));
  const clash = (when, title, a, b, solved, answer) => add(when, title, a + "\n" + b + (solved ? "\n\n" + answer : "\n\nThese can’t both be right."), { clash: !solved });
  clash(has("lh_ida") && has("lh_edda"), "Horse or cart?", "Ida: “Two bells for a loose horse.”", "Edda: “Loose horses don’t have iron tyres.”", has("lh_seen"), "Both right. It’s a cart, and there’s nobody holding the horse.");
  clash(has("sw_start") && has("sw_loaf"), "Fourteen or sixteen?", "Nora’s scale: fourteen ounces.", "Bríd’s scale: sixteen, on the nose.", has("sw_gert"), "Agnes was right. Gert altered the beam because a work order told him to.");
  clash(has("td_greta") && has("td_klaus"), "Who bolted the door?", "Greta: “He bolted it.”", "Klaus: “She bolted it. From her side.”", has("td_lotte"), "Neither. Lotte did, from the middle, because she heard somebody knocking.");
  clash(has("np_niamh") && has("np_maeve"), "Did Niamh ask?", "Niamh: “In writing. Eleven times.”", "Maeve: “She never asked!”", has("np_letters"), "She asked. The letters are in Fritz’s drawer, filed under Weather.");
  clash(has("so_casks") && has("ko_hare"), "What does the hare mean?", "Róisín: “Said it meant they’d come home.”", "Eoin: “It’s on the inside of the door, where the handle should be.”", has("hare_two"), "Róisín’s gran saw a promise in it. Eoin remembers a locked door.");
  clash(has("dieter_lug") && has("h_dieter_hello"), "Dieter’s luggage", "Dieter: “No passengers. No such place.”", "Dieter’s coach house: eleven pieces of luggage, dusted.", has.num("so_dieter") === 1 || has("so_tags"), "The coachman on duty was Dieter. He still looks after the bags.");
  add(has("sw_pivot"), "Blue thread", "A loop of blue thread round the pivot of the public scale." + (has("sw_thread") ? " Elsa says it came off an oat sack, tied by somebody very neat." : ""));
  add(has("ko_tally"), "Six strokes and an arrow", "Scratched on a beam in Róisín’s loft. The arrow points out.");
  add(has("so_light"), "Why alter a scale?", "So a cart with something extra on it reads as honest. Nora doesn’t know what the something is. It sloshes.");
  add(has("so_room"), "Strays", "Lotte’s family has always charged strays to Mr. O’Body. Jim is her fourth. The other three were gone by morning.");
  add(has("so_minute"), "The minute", "Undated. The passenger gate was to close that night. Board for three people waiting below was charged to nobody.");
  add(has("so_minute"), "An Irish penny", "Pinned to the minute. A harp on one side, a hen on the other. Who put it there?");
  add(has("so_hand"), "Two hands", "The scale, toll and night work appear in a different hand this spring. A different clerk or a different customer?");
  add(has("so_timetable"), "The timetable", "Galway, Lisdoonvarna, Ballinasloe, all spelled right. Under the varnish: GOODS ONLY.");
  add(has("so_tags"), "Eleven pegs", "Eight labels crossed off. Three say “gone below to wait”." + (has("edda_tag") ? " One was Edda’s mother’s." : ""));
  add(has("so_arch"), "The goods arch", "Oiled hinges, fresh ruts and a chalk hare. The notice says goods only.");
  add(has("eoin_cell") || has("td_lotte") || has("h_conor_curtain"), "Three knocks", [has("td_lotte") && "Lotte heard three polite knocks under her cellar stairs, nine winters ago.", has("eoin_cell") && "Eoin heard them through a wall where he was held.", has("h_conor_curtain") && "Conor hears them in the Bridge Cellar and says it’s pipes."].filter(Boolean).join("\n") + "\n\nWho’s knocking?");
  return list;
}

const CURIO = { di_bread: ["Nobody’s bread", "Bríd’s gran’s loaf, with a cross cut in the top. It’s Jim’s mam’s bread."], di_flood: ["High water", "Ida drew the line from on top of her desk. It was over the school."],
  di_carrots: ["Carrots on the wall", "For the night horse. She won’t stop for a chat."], di_sacks: ["The census of sacks", "A pillow, an apron and a curtain, all still in use."], di_cat: ["A less round cat", "The kobold’s been getting her milk."],
  di_plaque: ["The bench plaque", "“For those who are late.”"], di_table: ["Under the table", "HOME, and an arrow. It points at the bar."], di_sock: ["Ernst’s passenger", "One sock. The river may have the other."] };
export const curios = flags => CURIOS.map(id => ({ id, found: reader(flags)(id), title: CURIO[id][0], text: CURIO[id][1] }));
export const YARD_FINDS = YARD;
