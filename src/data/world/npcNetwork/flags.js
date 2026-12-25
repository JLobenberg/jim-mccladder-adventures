// Story flags for the NPC Network, and the few facts worked out from them.
//
// Everything the town remembers starts nn_, so nothing else in Test 5 can trip
// over it. The data files write short names ("so_oats") and `own` adds the prefix.
// The names in SHARED belong to the engine and pass through untouched; Test 5’s own
// t5_ facts can be read here, but the town never writes them.
const SHARED = /^(nn_|t5_|mug_tier$|schnitzel_coin$|drink_|garden_)/;
export const key = name => (SHARED.test(name) ? name : "nn_" + name);
export const own = flags => flags && Object.fromEntries(Object.entries(flags).map(([k, v]) => [key(k), v]));

export const DAY = 0, EVENING = 1, NIGHT = 2;
export const ORDERS = ["oats", "wicks", "casks", "scale", "horse", "hours"];
export const YARD = ["so_timetable", "so_tags", "so_arch"];
export const CURIOS = ["di_bread", "di_flood", "di_carrots", "di_sacks", "di_cat", "di_plaque", "di_table", "di_sock"];

// A reader over plain flags: has("so_oats"), num("so_n").
export function reader(flags = {}) {
  const has = name => Boolean(flags[key(name)]);
  has.num = name => Number(flags[key(name)]) || 0;
  has.phase = has.num("phase");
  // Read-only memories from the opening. A crossed gate or a chapter seed
  // is never proof that Jim stopped to read a particular document.
  has.memory = {
    copy: flags.cell_copy || flags.t5_note_cell_copy,
    slip: flags.ev_slip, file: flags.ev_file,
    carbon: flags.ev_blot, casks: flags.ev_seal,
    tally: flags.wl_marker, slate: flags.wick_row || flags.t5_note_wick_row,
    rubbing: flags.t5_note_wl_bowl
  };
  return has;
}

// Facts that follow from other facts. Recomputed after every change (see
// `watch`), so dialogue conditions can stay plain data with no "or" in them.
export function derived(flags) {
  const has = reader(flags), count = list => list.filter(has).length;
  const n = count(ORDERS.map(o => "so_" + o)), yard = count(YARD);
  return own({
    so_n: n, so_four: n >= 4, yard_n: yard, yard_read: yard === YARD.length,
    ...(n && { so_start: true }),
    sw_known: has("sw_start") && (has("sw_pivot") || has("sw_loaf")),
    lh_both: has("lh_ida") && has("lh_edda"),
    np_heard: has("np_niamh") && has("np_fritz") && has("np_maeve") && has("np_letters"),
    td_doors: has("td_doorg") && has("td_doork"),
    di_threads: count(["di_s1", "di_s2", "di_s3"]) === 3,
    so_ready: has("so_minute") && has("so_dieter") && yard === YARD.length,
    di_n: count(CURIOS)
  });
}

// Keep the derived flags right however the story changes: dialogue, a device or a
// loaded save. Wraps this story object only; the shared story module is untouched.
export function watch(story) {
  const settle = () => {
    const facts = derived(story.snapshot());
    if (Object.entries(facts).some(([k, v]) => (story.get(k) || false) !== (v || false))) apply(facts);
  };
  const apply = story.apply;
  story.apply = set => { apply(set); settle(); };
  settle();
  return story;
}
