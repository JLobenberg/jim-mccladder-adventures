import { PRISON } from "./world/awakening.js";
// Development shortcuts can opt out of durable saves.
import { smashCampaign } from "./world/dungeonSmash.js";
import { PROLOGUE_START } from "./world/prologue.js";
import { START_ROOM } from "./rooms.js";
import { RANGED_AIM_TEST, RANGED_AIM_LABEL } from "./world/rangedAimTest.js";
import { BREWHAND_PILOT } from "./world/brewhandPilot.js";
import { BREWHAND_FORK } from "./world/brewhandFork.js";
import { DUNGEON_TEMPLATES } from "./world/dungeonTemplates.js";

export const LAST_ROUND_START = {mug_tier:2,uw_b:true};

const farmHandoff = { mug_tier: 2, co_pint: true, co_wake: true, co_chicken: true, co_first: true,
  co_gravy: true, co_leaf: true, co_affliction: true, co_walk: true, co_help: true,
  co_assist: true, co_tap: true, co_publican: true, co_pies: true, co_friends: true,
  co_business: true, co_fields_clear: true, co_knocking: true };

const cultistStoryCampaign = { id: "first-cultist-story", development:true, dungeon:true, sessionOnly:true, label:"First Hooded Stranger Encounter", start:"first_cultist_story",
    // Match the ordinary Trade Town checkpoint vessel and add a small packed
    // road supply. No earned later powers, optional upgrades or currency.
    initial:{mug_tier:2,t5_pack_open:true,t5_brew_open:true,t5_notes_known:true,tankard_checked:true},
    kit:{pub_pretzel:2,fresh_foam_refill:1,hops:2,water:2} };

export const CAMPAIGNS = [
  // THE REAL GAME (first on the title screen). The title uses the legacy fallback here. New named runs use the current story registry and its prologue.
  { id: "adventure", label: "Start the Adventure", start: "dry_meadow" },
  smashCampaign,
  { id: "test", development: true, label: "Test Campaign 1", start: START_ROOM },
  // Dev shortcut: jump straight into the Brewery cellar combat test with a decent kit (own save slot, so it never
  // touches the Test Campaign). `initial` = story flags set on a fresh start: a pewter stein, stout and IPA unlocked, a little hops and water.
  { id:"malt-trials", label:"Malt Trials", development:true, start:"malt_floor", initial:{mug_tier:2,malt_map:true} },
  { id: "combat", development: true, dungeon: true, label: "Combat Test", start: "brewery_dungeon_01",
    initial: { mug_tier: 3, drink_stout: true, drink_ipa: true, hops: 3, water: 3 } },
  // Midgame combat prototype (docs/MIDGAME_COMBAT.md). Disposable: never writes a save slot.
  { id: "first-cultist", development:true, dungeon:true, sessionOnly:true, label:"Hooded Stranger Duel · Original", start:"first_cultist" },
  cultistStoryCampaign,
  { ...cultistStoryCampaign, id: "first-cultist-aftermath", label: "Hooded Stranger · After the Fight", postDuel: true },
  { ...cultistStoryCampaign, id: "farty-reveal-claude", label: "Farty’s Power Reveal · Claude", start: "farty_reveal_claude" },
  { ...cultistStoryCampaign, id: "farty-reveal-claude-short", label: "Farty’s Power Reveal · Claude (skip the fight)", start: "farty_reveal_claude", postDuel: true },
  { id: "expanse-region", development:true, dungeon:true, sessionOnly:true, label:"Realm Study", start:"expanse_region" },
  { id: "lost-crossing", development:true, dungeon:true, sessionOnly:true, label:"Lost Roads · Playable Reveal (Original View)", start:"lost_crossing" },
  { id: "stress", development: true, dungeon: true, sessionOnly: true, label: "Engine Stress Test", start: "stress_arena" },
  { id: "midgame-levels", development: true, dungeon: true, sessionOnly: true, label: "Combat Test · Leveling Trial", start: "midgame_levels" },
  { id: "midgame", development: true, dungeon: true, sessionOnly: true, label: "Combat Test · Midgame Trial", start: "midgame_arena" },
  { id: "sandbox", development: true, dungeon: true, label: "Dungeon Sandbox", start: "lab_prep",
    initial: { mug_tier: 3, drink_stout: true, drink_ipa: true, drink_shandy: true } },
  { id: "labyrinth", development: true, dungeon: true, sessionOnly: true, label: "Wild Labyrinth", start: PROLOGUE_START,
    initial: { mug_tier: 2, co_pint: true, co_wake: true } },
  // Match the party at the farm handoff. All cellar progress starts empty.
  { id: "cellar", development: true, dungeon: true, sessionOnly: true, label: "Root Cellar", start: "dry_root",
    kit: { pub_pretzel: 2, hops: 3, water: 3, yeast_clump: 1, iron_band: 1 },
    initial: { ...farmHandoff } },
  { id: "dock", development: true, dungeon: true, sessionOnly: true, label: "Receiving Dock", start: "dry_dock",
    initial: { ...farmHandoff, root_air:true, root_drain:true, root_waves:true, root_settled:true,
      root_guardian_key:true, root_done:true, nell_ledger:true } },
  { id: BREWHAND_PILOT, development:true, sessionOnly:true, label:"Combat Test · Brewhand Pilot",
    start:BREWHAND_PILOT, initial:{ mug_tier:2 } },
  { id: RANGED_AIM_TEST, development:true, sessionOnly:true, label:RANGED_AIM_LABEL,
    start:RANGED_AIM_TEST, initial:{ mug_tier:3 } },
  { id:"roads-remember", development:true, label:"The Roads Remember · Part 4 pilot", start:"trade_square",
    initial:{...farmHandoff,co_supper:true,t5_received:true,t5_suspended:true,t5_withdrawn:true,t5_register_seen:true,
      t5_p4_summons:true,paid_bridge:true,paid_fields:true,schnitzel_coin:36,paid_welcome:true}, kit:{pub_pretzel:2,oak_stave:1} },
  { id:"trade-town", development:true, label:"Trade Town · Prototype", start:"trade_square",
    initial:{mug_tier:2,schnitzel_coin:36,paid_welcome:true}, kit:{pub_pretzel:2,oak_stave:1} },
  { id:"claude-town-1", development:true, label:"Claude Town 1", start:"kilderkin",
    initial:{mug_tier:2,schnitzel_coin:24,paid_welcome:true}, kit:{pub_pretzel:1} },
  { id:"test2", label:"Test Campaign 2", development:true, start:PROLOGUE_START, initial:{mug_tier:2} },
  { id:"test3", label:"Test Campaign 3", development:true, start:PROLOGUE_START,
    initial:LAST_ROUND_START },
  { id:"test4", label:"Test Campaign 4", development:true, start:PROLOGUE_START,
    initial:{...LAST_ROUND_START} },
  { id:"test5", label:"Test Campaign 5", development:true, start:PRISON, initial:{...LAST_ROUND_START} },
  { id:"test6", base:"test5", label:"Test Campaign 6", development:true, start:"ie_home", initial:{...LAST_ROUND_START} },
  { id:"test7", base:"test5", label:"Test Campaign 7 · Tighter Dialogue", development:true, start:"ie_home", initial:{...LAST_ROUND_START} },
  { id:"rewritten", base:"test5", label:"Claude’s Rewritten Campaign", development:true, start:"ie_home", initial:{...LAST_ROUND_START} },
  { id: BREWHAND_FORK, development:true, dungeon:true, sessionOnly:true, label:"Combat Test · Labyrinth Fork",
    start:"wild_fork", initial:{ mug_tier:2 } },
  ...DUNGEON_TEMPLATES.map(({id,label,start,initial,kit,autosave})=>({id,label,start,development:true,dungeon:true,
    ...(autosave ? {autosave:true} : {sessionOnly:true}),template:true,initial:initial || {mug_tier:2},...(kit && {kit})})),
  {id:"labyrinth-legacy",development:true,dungeon:true,sessionOnly:true,label:"Original Labyrinth",start:"wild_grove",
    initial:{mug_tier:2,co_pint:true,co_wake:true}},
];
export const DEFAULT_CAMPAIGN = "adventure";
export const campaignById = (id) => CAMPAIGNS.find((c) => c.id === id) || null;
