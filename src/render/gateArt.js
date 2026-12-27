// Reviewed physical barriers only. Other "bars" include sliding stone and named doors.
// Dimensions are art pixels, including the overhang of half-tile side gates.
function pair(stem, span, side = false) {
  const size = side ? [16, span] : [span, 40];
  const skin = state => {
    const id = stem + "-" + span + "-" + state;
    return { id, size, url: "./assets/art-staging/dungeon-gates-readability/png/" + id + ".png" };
  };
  return { side, closed: skin("closed"), open: skin("open") };
}

const narrow = pair("gate-portcullis-ew", 48);
const iron = pair("gate-portcullis-ew", 64);
const wide = pair("gate-portcullis-ew", 176);
const bolt = pair("door-crossbar-ew", 64);
const sump = pair("gate-portcullis-ns", 48, true);
const sideIron = pair("gate-portcullis-ns", 64, true);
const tallIron = pair("gate-portcullis-ns", 80, true);
const sideBolt = pair("door-crossbar-ns", 64, true);
const tallBolt = pair("door-crossbar-ns", 80, true);

const cellar = { stores_lock: tallBolt, rc2_shutter: sideBolt, rc2_vats: wide, east: tallIron };
const fixtures = {
  bk_abbey: { return: sideIron, abbey_guard: sideIron },
  bell_hall: { west_cut: sideBolt, east_cut: sideBolt, bar_tab: sump },
  bell_works: { west_hand: sideIron, east_hand: sideIron, payroll: sump },
  wild_halls: { west_plate: iron, stoneReturn: narrow, stoneMouth: narrow, flameReturn: narrow, flameMouth: narrow },
  wild_pass: { north: iron }, wild_fork: { north: iron }, wild_court: { north: iron },
  wild_grove: { north: bolt }, wild_mill: { north: bolt }, wild_basin: { north: bolt },
  dry_root: { east: sideIron }, dry_pump: { west: sideBolt, east: sideBolt },
  dry_settling: { west: sideBolt, north: bolt }, dry_vats: { north: iron },
  dry_vault: { north: bolt, east: sideIron },
  dry_root_v2: cellar, dev_root_cellar_v2: cellar,
  claude_dungeon: { cd_bay: narrow, cd_doors: sump, cd_shot: sump, cd_shot_out: narrow, cd_soak_back: narrow, cd_shot_back: narrow },
  rw_halls: { rw_cooper: narrow, rw_bay: narrow, rw_hookside: sump, rw_wheelside: sump },
  uw_1: { partition: sideIron, tc3_bitter_grille: narrow, tc3_bitter_bars: sump },
  uw_2: { sump, bypass: sideIron, freight: sideIron, east_regulator: sideIron },
  dev_crawl_pipe: { north: iron }, dev_crawl_casks: { north: iron },
  dev_crawl_sluice: { north: iron }, dev_crawl_fork: { north: iron },
  dev_loop_entry: { east: sideBolt }, dev_loop_cache: { south: bolt },
  dev_pumps_floor: { north: iron }, dev_guard_ward: { north: bolt },
  lab_combat: { west: sideIron }, lab_puzzle: { north: bolt },
  lab_explore: { east: sideBolt }, lab_secret: { west: sideBolt }, lab_final: { east: sideIron },
  brewery_dungeon_01: { "clear-gate": iron }, rotten_woods_01: { "brewery-gate": bolt }
};

// Newer floors name a skin on the gate itself and let its span choose the art.
const skins = { grille: { 48: narrow, 64: iron, 176: wide }, bolt: { 64: bolt } };
const sideSkins = { grille: { 48: sump, 64: sideIron, 80: tallIron }, bolt: { 64: sideBolt, 80: tallBolt } };
function bySkin(room, gate) {
  const skin = gate.skin ?? room.gates?.find(g => g.id === gate.id)?.skin;
  return gate.h > gate.w ? sideSkins[skin]?.[gate.h * 16] : skins[skin]?.[gate.w * 16];
}

export function gateArt(room, gate) {
  const art = fixtures[room.id]?.[gate.id] ?? bySkin(room, gate);
  if (!art || room.plan?.doors?.[gate.id] || gate.water) return null;
  const [width, height] = art.closed.size;
  const fits = art.side ? gate.h * 16 === height && gate.w <= 1 : gate.w * 16 === width && gate.h <= 1;
  return fits ? art : null;
}
