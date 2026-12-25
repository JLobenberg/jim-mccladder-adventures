// Who lives here (and two who are only visiting): trade, home, routine, and how they're tied to each other.
// `at` gives a place for [day, evening, night]; null means behind a locked door.
// `ties` appear in the journal once Jim has actually learned them.
import { reader, DAY, EVENING, NIGHT } from "./flags.js";

const SQ = "trade_square", PUB = "trade_pub";
const inside = (key, x = 12, y = 9) => ({ room: "trade_" + key, x, y });
const out = (x, y, facing = "south") => ({ room: SQ, x, y, facing });
const pub = (x, y, facing = "south") => ({ room: PUB, x, y, facing });

export const CAST = {
  lotte: { name: "Lotte", trade: "Innkeeper", guild: "Runs the Taproom", sheet: "net-lotte", haunt: "The Taproom, day and night",
    about: "Quick and kind. Changes the subject by feeding you.",
    ties: [[{}, "Greta’s younger sister"], [{ td_lotte: true }, "Bolted the cellar door between Greta and Klaus, and said nothing for nine winters"], [{ ko_home: 1 }, "Gave Eoin a job and a bed"]] },
  greta: { name: "Greta", trade: "Cellar brewer", guild: "Beer Guild", sheet: "market-woman", haunt: "Beer Guild by day, Taproom by evening",
    about: "Warm and very loud. Hasn’t said Klaus’s name in nine winters.",
    ties: [[{}, "Lotte’s older sister"], [{ td_greta: true }, "Shared a cellar with Klaus until somebody bolted the door"], [{ td_done: true }, "Brewing with Klaus again"]] },
  klaus: { name: "Klaus", trade: "Cask keeper", guild: "Spirits Guild", sheet: "net-klaus", haunt: "Spirits Guild by day, Taproom by evening",
    about: "Careful, formal, and puts a label on everything.",
    ties: [[{ td_klaus: true }, "Says Greta bolted the door. Greta says Klaus did"], [{ td_done: true }, "Brewing with Greta again"]] },
  nora: { name: "Nora", trade: "Weigh clerk", guild: "Public Weighhouse", sheet: "net-nora", haunt: "The public scales by day, the Weighhouse by evening",
    about: "Takes weights very seriously. Won’t guess, and won’t round up.",
    ties: [[{ sw_start: true }, "Sealed Agnes’s bakehouse for short weight"], [{ sw_ute: true }, "Gert oils her scale every Friday. It doesn’t need it"], [{ sw_done: true }, "Lets Gert carry the lead weights now"]] },
  gert: { name: "Gert", trade: "Scale mechanic", guild: "Scale Repair", sheet: "net-gert", haunt: "Scale Repair by day, Taproom by evening",
    about: "Can hear a bent pivot from across a street. Rarely finishes a sentence.",
    ties: [[{ sw_ute: true }, "Sweet on Nora, according to everybody but Nora"], [{ sw_gert: true }, "Tied the thread on Nora’s scale because a work order told him to"]] },
  agnes: { name: "Agnes", trade: "Baker", guild: "The Bakehouse", sheet: "net-agnes", haunt: "Outside her own sealed door, Taproom by evening",
    about: "Generous, furious, and louder than anybody but Greta.",
    ties: [[{ sw_start: true }, "Shut down by Nora’s scale"], [{}, "Hilda lends her yeast. She pays it back in loaves"]] },
  brid: { name: "Bríd", trade: "Grocer", guild: "General Goods", sheet: "elder-woman", haunt: "General Goods",
    about: "Sells oats, string and soap. Knows everybody’s business.",
    ties: [[{}, "Buys her sacks from Elsa"], [{ so_oats: true }, "Sells Mr. O’Body one sack of thin oats a week"], [{ so_brid: true }, "Knows now who has been eating them"]] },
  elsa: { name: "Elsa", trade: "Weaver", guild: "Loom Lane", sheet: "net-elsa", haunt: "Loom Lane; on her step by evening",
    about: "Exact and proud. Would know her own thread anywhere.",
    ties: [[{}, "Sews Bríd’s sacks, with one blue thread in each"], [{}, "Ute spins for her, and talks for both of them"]] },
  roisin: { name: "Róisín", trade: "Cooper", guild: "Coopers’ Court", sheet: "net-roisin", haunt: "Coopers’ Court",
    about: "Believes in everything. Learned it all from her gran.",
    ties: [[{ ko_start: true }, "Leaves milk out for a kobold in her loft"], [{ h_eoin_hello: true }, "Her lodger calls himself Eoin"], [{ so_casks: true }, "Burns the Returning Hare on Mr. O’Body’s casks. Her gran made them for the McGuffins"]] },
  ida: { name: "Ida", trade: "Toll keeper", guild: "Quay Office", sheet: "net-ida", haunt: "Quay Office; out on the quay at night",
    about: "Taught school for thirty years, and never really stopped.",
    ties: [[{ lh_ida: true }, "Her river wall is paid for by Mr. O’Body"], [{ lh_both: true }, "Her “loose horse” is Edda’s seventh cart"], [{}, "Took Ernst’s trade when she backed the bridge"]] },
  edda: { name: "Edda", trade: "Night porter, retired", guild: "Porter’s Rest", sheet: "net-edda", haunt: "Porter’s Rest; the square by evening; her step at night",
    about: "Hasn’t slept through a night since she was eight.",
    ties: [[{ lh_edda: true }, "Counts Maeve’s carts to get to sleep. The sum won’t come out"], [{ edda_tickets: true }, "Her mother held two tickets to Ireland"], [{ edda_tag: true }, "Has her mother’s luggage label back"]] },
  dieter: { name: "Dieter", trade: "Ostler", guild: "Old Coach House", sheet: "net-dieter", haunt: "Old Coach House by day, Taproom by evening",
    about: "Very sure there’s no Ireland. Laughs at anybody who says there is.",
    ties: [[{ mo_start: true }, "Moves the same motion at the Taproom every year"], [{ so_minute: true }, "Drove the last passenger coach"], [{ lh_dieter: true }, "Leaves the gate on the latch for the night horse"]] },
  anselm: { name: "Anselm", trade: "Archivist", guild: "Town Archive", sheet: "net-anselm", haunt: "The Archive, open till somebody comes",
    about: "Knows where everything’s filed. Hardly ever gets a visitor.",
    ties: [[{}, "Has the old toll books on loan from Ida, and is late with them"], [{ so_minute: true }, "Found the minute nobody was supposed to discuss"]] },
  fritz: { name: "Fritz", trade: "Freight clerk", guild: "Freight Office", sheet: "net-fritz", haunt: "Freight Office, long past closing",
    about: "Kind, worried, and three hundred letters behind.",
    ties: [[{ np_fritz: true }, "Signs for Mr. O’Body every Tuesday without reading it"], [{ np_letters: true }, "Filed Niamh’s letters under Weather"]] },
  maeve: { name: "Maeve", trade: "Carter", guild: "Carters’ Hall", sheet: "net-maeve", haunt: "Carters’ Hall by day, the freight yard by evening",
    about: "Says what she means, and expects it done.",
    ties: [[{ np_maeve: true }, "Taught Niamh to lift. They haven’t had dinner since the stoppage"], [{ np_maeve: true }, "Missing a cart on Tuesdays"]] },
  niamh: { name: "Niamh", trade: "Porter", guild: "The porters", sheet: "net-niamh", haunt: "On a crate outside the Warehouse; Porter’s Rest by evening",
    about: "On strike, and not getting up first.",
    ties: [[{ np_niamh: true }, "Lodges with Edda"], [{ np_maeve: true }, "Learned the work from Maeve"], [{ np_done: true }, "Back at Maeve’s table for dinner"]] },
  eoin: { name: "Eoin", trade: "Eel man", guild: "None. Not from here", sheet: "net-eoin", haunt: "Róisín’s loft",
    about: "From Ballyvaughan. Shy. Won’t touch porridge.",
    ties: [[{ h_eoin_notes: true }, "Carved an arrow so he can find the way out when he wakes"], [{ ko_met: true }, "Mistaken for a kobold, and too polite to say"]] },
  ernst: { name: "Ernst", trade: "Boatman", guild: "The river", sheet: "tradesman", haunt: "The quay, by the bridge that ruined him",
    about: "Lost his trade to the bridge. Doesn’t talk about much else.",
    ties: [[{}, "Lost his fares to the bridge Ida backed"], [{ row_ernst: true }, "His father rowed the last passengers over"]] },
  // Test 5’s own two. They come with Jim and see to their own errands.
  farty: { name: "Mr. Farty Pants", trade: "John McGuffin", guild: "Guild of the Flatus", sprite: "mr-farty-pants", plain: true, haunt: "The Barm House by day, the Taproom by evening",
    about: "In town on guild business. The dough has never risen so well.",
    ties: [[{}, "The Returning Hare is his granny’s mark"], [{ farty_hare: true }, "Orders bearing his family’s hare aren’t his"]] },
  melvin: { name: "Melvin", trade: "Zombie", guild: "Formerly freight", sprite: "melvin", plain: true, haunt: "Carters’ Hall by day, the Taproom by evening",
    about: "Asking the carters, very politely, what became of some people.",
    ties: [[{ melvin_list: true }, "Every name on his list is down as “gone home”, in the same hand"], [{ melvin_eoin: true }, "Has Eoin written down, in pencil"]] }
};

// Neighbours: a line or two each, and they notice what changes.
export const NEIGHBOURS = {
  otto: ["Otto · Tinker", "tradesman", inside("fittings")],
  sean: ["Seán · Hop factor", "tradesman", inside("malt")],
  finn: ["Finn · Kilner", "tradesman", inside("kiln")],
  hilda: ["Hilda · Brewer", "elder-woman", inside("yeast")],
  una: ["Una · Tailor", "market-woman", inside("cloth")],
  klara: ["Klara · Dyer", "elder-woman", inside("dyer")],
  oisin: ["Oisín · Mender", "tradesman", inside("mender")],
  conor: ["Conor · Cellarman", "tradesman", inside("cellar")],
  maire: ["Máire · Bread seller", "market-woman", out(65.4, 47.2, "west"), pub(4.4, 12.6)],
  lorenz: ["Lorenz · Carter", "tradesman", out(51, 43.4), pub(20.6, 13.2, "west")],
  ute: ["Ute · Spinner", "elder-woman", out(60.6, 41.4), out(14.6, 43.6, "east")]
};

const HOMES = { lotte: "pub", greta: "beer", klaus: "spirits", brid: "provisions", elsa: "lane", roisin: "court", ida: "toll", edda: "porter", dieter: "coach", anselm: "archive", fritz: "records", maeve: "guild", gert: "scales" };

// Where somebody is right now, or null if they can't be reached at this hour.
export function whereIs(id, flags = {}) {
  const has = reader(flags), phase = has.phase, home = HOMES[id] && inside(HOMES[id]);
  if (id === "eoin") {
    if (!has("ko_met")) return null;
    const lodging = has.num("ko_home");
    if (has("meet_called") && !has("so_done") && phase === EVENING) return pub(20.4, 7.6, "west");
    if (lodging === 1) return pub(15.4, 7.4);
    if (lodging === 2) return phase === DAY ? out(101.4, 57) : inside("porter", 15, 8);
    return { room: "nn_loft", x: 9, y: 7.6, facing: "south" };
  }
  if (id === "farty" || id === "melvin") {
    if (!has("arrived")) return null; // still at Jim’s heels
    if (has("meet_called") && !has("so_done") && phase === EVENING) return id === "farty" ? pub(11.4, 14) : pub(2.6, 9.6, "east");
    if (phase === NIGHT) return null;
    if (phase === EVENING) return id === "farty" ? pub(9.4, 7.4) : pub(11.6, 7.2);
    return id === "farty" ? inside("yeast", 16.4, 9.6) : inside("guild", 16.4, 9.6);
  }
  if (NEIGHBOURS[id]) {
    const [, , day, evening = day] = NEIGHBOURS[id];
    if (phase === NIGHT) return null;
    if (has("meet_called") && !has("so_done") && ["maire", "lorenz", "ute"].includes(id)) return null;
    return phase === EVENING ? evening : day;
  }
  // The night everybody comes: the whole town in one room.
  if (has("meet_called") && !has("so_done") && phase === EVENING) return {
    lotte: pub(12, 9), dieter: pub(15.4, 6.6), greta: pub(4.2, 9), klaus: pub(4.2, 11.4), nora: pub(9.2, 12.6, "east"), gert: pub(7.4, 12.6, "east"),
    agnes: pub(14.6, 11.6, "west"), brid: pub(5.6, 7.6), elsa: pub(8, 7.6), roisin: pub(18.4, 7.6), ida: pub(14.4, 13.4, "west"), edda: pub(16.4, 13.4, "west"),
    anselm: pub(20.4, 11.8, "west"), fritz: pub(20.4, 13.6, "west"), maeve: pub(5.6, 13.4), niamh: pub(3.6, 13.4), ernst: pub(18.2, 13.6)
  }[id];
  if (phase === NIGHT) return {
    lotte: pub(12, 9), anselm: home, ida: out(94.6, 68.6), edda: out(101.4, 57)
  }[id] ?? null;
  const evening = phase === EVENING;
  switch (id) {
    case "greta": return evening ? pub(...(has("td_done") ? [16, 12.8] : [4.4, 8.6]), "south") : home;
    case "klaus": return evening ? pub(...(has("td_done") ? [17.8, 12.8] : [20.4, 8.2]), "south") : home;
    case "dieter": return evening ? pub(15.4, 6.6) : has("so_done") ? out(51, 8.8, "west") : home;
    case "elsa": return evening ? out(18.6, 42.6) : home;
    case "edda": return evening ? out(60.4, 56.4, "west") : home;
    case "nora": return evening ? inside("weights") : out(59.4, 45.8);
    case "gert":
      if (!evening && (has("sw_gert") || has("sw_done"))) return out(52.6, 46.4, "east");
      return evening ? pub(9.6, 13, "west") : home;
    case "agnes":
      if (has("sw_done")) return inside("bakery");
      if (evening) return pub(6.6, 13);
      return has("sw_gert") ? out(59.2, 47.6, "west") : out(72, 46.8);
    case "fritz": return evening && has("np_done") ? pub(20.4, 11) : home;
    case "maeve": return evening ? out(88.6, 43.8, "east") : home;
    case "niamh": return evening ? inside("porter", 8.4, 9.6) : has("np_done") ? out(101.6, 43.6, "west") : out(98.8, 43.6);
    case "ernst": return out(61.6, 75);
    default: return home ?? null;
  }
}
export const personName = id => (CAST[id] ? CAST[id].name + (CAST[id].plain ? "" : " · " + CAST[id].trade) : NEIGHBOURS[id][0]);
export const everyone = () => [...Object.keys(CAST), ...Object.keys(NEIGHBOURS)];
