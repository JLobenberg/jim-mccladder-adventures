// Checkpoints from the no-side-quests playRound scenario in lastRound.test.js.
// Each step records only the changes since the previous arrival. Positive
// encounter HP and intact targets use the room defaults on first entry.
export const chapters = {};
let flags = {}, visits = {};
function arrival(id, label, room, x, y, keyItems, changes, seen) {
  flags = {...flags, ...changes};
  visits = {...visits, ...seen};
  chapters[id] = {label, verified:true, save:{
    v:2, room, player:{x, y, hp:5}, story:{flags, visits},
    loadout:{drink:"lager", fill:8},
    inventory:{ownedWeapons:["wooden_tankard"], equippedWeapon:"wooden_tankard",
      activeDrinkMode:"lager", packTier:0, backpack:Array(10).fill(null), keyItems}
  }};
}

arrival("labyrinth", "Wild Labyrinth", "wild_halls", 52, 80,
  [], {
  mug_tier:2, uw_b:true, tc3_enemy_hp_scale:2, visited_wild_halls:true, wl_circuit:true,
  wl_fire_north:true, wl_fire_east:false, wl_fire_south:true, wl_fire_west:false, wl_revision:2,
  wl_song_step:0, wl_seen_wake:true
}, {});

arrival("meadow", "Barstool Meadow", "dry_arrival", 16, 19,
  ["wl_stone", "wl_flame", "wl_echo"], {
  wl_fire_east:true, wl_fire_west:true, wl_song_step:4, line_wild_pint:5, wild_pint:true,
  co_pint:true, line_wild_wake:1, wild_wake:true, co_wake:true, wild_broken:true,
  wl_seen_hub:true, line_wild_inscription:1, wild_inscription:true, wl_hide_10:true,
  roll_wl_hide_10:45, wl_exposed:true, wl_handle:true, wl_rail:5, wl_weight:true, wl_divided:true,
  wl_stone:true, wl_tried_fire:true, wl_lit:true, wl_flame:true, visited_wild_depths:true,
  hp_wild_halls_wild_keeper:0, wl_seen_landing:true, wl_chime_vessel:true, wl_song:true,
  wl_chime_flame:true, wl_chime_stone:true, wl_chime_echo:true, wl_echo:true,
  hp_wild_depths_wl_custodian:0, wl_seen_hub_hub:true, wl_bound:true, wild_guard:true,
  wild_crossed:true, wild_restored:true, visited_dry_arrival:true, wild_reveal:true
}, {
  "company-wild_pint":1, "company-wild_wake":1, "company-wild_inscription":1
});

arrival("tap", "The Dry Tap", "dry_tap", 12, 12,
  ["wl_stone", "wl_flame", "wl_echo"], {
  line_chicken:1, co_chicken:true, co_first:true, line_gravy:1, co_gravy:true, line_tc4_meeting:9,
  co_tc4_meeting:true, co_leaf:true, co_affliction:true, co_seal:true, visited_dry_crossing:true,
  line_walk:16, co_walk:true, co_help:true, line_assist:6, co_assist:true,
  visited_dry_village:true, line_tap:1, co_tap:true
}, {
  "company-chicken":1, "company-gravy":1, "company-tc4_meeting":1, "company-walk":1,
  "company-assist":1, "company-tap":1
});

arrival("woods", "Rotten Woods", "dry_forest", 40, 61,
  ["wl_stone", "wl_flame", "wl_echo"], {
  line_tc4_publican:3, co_tc4_publican:true, co_publican:true, line_pies:2, pie_banter:true,
  co_pies:true, line_friends:4, co_friends:true, visited_dry_fields:true, co_fields_clear:true,
  line_recipe:2, co_recipe:true, hp_dry_fields_hen:0, hp_dry_fields_pullet:0,
  hp_dry_fields_speckle:0, hp_dry_fields_bantam:0, hp_dry_fields_redcomb:0,
  hp_dry_fields_pepper:0, hp_dry_fields_ginger:0, hp_dry_fields_pip:0, line_route:1,
  co_route:true, visited_dry_forest:true, patrol_dry_forest:1
}, {
  "company-tc4_publican":1, "company-pies":1, "company-friends":1, "company-recipe":1,
  "company-route":1
});

arrival("receiving", "Receiving Halls", "uw_1", 48, 74,
  ["wl_stone", "wl_flame", "wl_echo"], {
  forest_camp:true, round_hops:true, round_water:true, visited_underworks:true, seen_entry:true
}, {
  "forest-load":1, "forest-shrine":1
});

arrival("supper", "Supper", "dry_tap", 12, 12,
  ["wl_stone", "wl_flame", "wl_echo", "uw_regulator_key", "uw_warden_seal"], {
  uw_b:false, uw_hook_26:true, uw_hook_access:true, uw_hook:true, uw_cask:4, uw_plate:true,
  uw_wheel:true, uw_twin:true, seen_arrival:true, uw_a:true, uw_c:true, uw_feed:true,
  uw_drain:true, uw_load_1:7, uw_load_2:7, uw_balance:true, uw_pressure:true,
  seen_basin_regulator:true, uw_approach:true, seen_basin:true, uw_regulator:true,
  hp_uw_2_uw_foreman:0, seen_landing:true, uw_oath_step:4, oath_cask:true, uw_oath:true,
  oath_hook:true, oath_wheel:true, oath_bell:true, uw_seal:true, hp_uw_3_uw_warden:0,
  seen_lift:true, uw_complete:true, line_manifest:3, co_manifest:true, round_vessel:true,
  line_brew:4, co_brew:true, round_offering:true
}, {
  "forest-shrine":2, "company-manifest":1, "company-brew":1
});

arrival("letter", "Return to Sender", "dry_tap", 12, 8,
  ["wl_stone", "wl_flame", "wl_echo", "uw_regulator_key", "uw_warden_seal"], {
  line_supper:4, co_supper:true
}, {
  "company-supper":1
});
