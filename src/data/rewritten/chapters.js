// Development starts. Each is a disposable copy: story flags as they'd stand, nothing optional found.
import { chapters as six } from "../goneToIreland/checkpoints.js";
import { settled } from "./script.js";

const { in_threshold, ...base } = six.meadow.save.story.flags;
const flags = { ...base, in_threshold: true };
const legs = [
  ["meadow", "Barstool Meadow · From the Arch", "dry_arrival", 30, 31.5, {}],
  ["road", "The North Road", "dry_crossing", 15, 57, { arch_arrival: true, arch_sealed: true, rw_hollow: true, co_chicken: true, co_first: true, co_gravy: true, co_leaf: true, co_affliction: true, co_seal: true, gi_hedge: true, gi_peg: true }],
  ["village", "Schnitzelfritz Village", "dry_village", 24, 28, { co_walk: true, co_help: true, co_assist: true, rw_drayman_met: true, rw_cart: true }],
  ["fields", "The Henhouse", "dry_fields", 3, 11, { co_tap: true, gi_tap: true, gi_brief: true, co_publican: true, co_pies: true, co_friends: true }],
  ["woods", "Rotten Woods · Nobody Counts an Empty", "dry_forest", 30, 48, { t5_flock: true, co_fields_clear: true, co_recipe: true, gi_coat: true }],
  ["tally", "The Spoon · Back Down the Lane", "dry_forest", 28, 38, { rw_odo_met: true, rw_rap_a: true, rw_rap_b: true, rw_rap_c: true, rw_trudi: true, rw_spoon: true, gi_spoon: true, gi_trudi: true }],
  ["halls", "The Receiving Halls", "rw_halls", 32, 61, { rw_lane: true, rw_told: true, rw_brass: true, t5_brass: true, rw_names: true, visited_rw_halls: true }],
  ["warden", "The Freight Warden", "rw_halls", 32, 27, { rw_mouth: true, gi_door: true, rw_row_plate: false, rw_cooper: true, rw_hook: true, gi_caps: true, gi_cards: true, rw_ahem: true, rw_clerk: true, rw_bay: true, rw_wheel: true, gi_casks: true, rw_twin: true, gi_book: true, rw_book: true, gi_thursday: 2 }],
  ["supper", "Eight at the Table", "dry_village", 34, 22, { rw_ready: true, rw_boss: true, co_manifest: true, round_vessel: true, gi_moved: true, rw_halls_done: true }],
  ["trade", "Trade Town", "trade_square", 56, 85, { co_brew: true, co_supper: true, co_delivery: true, ...settled, t5_north: true, t5_trade_arrived: true }]
];
export const chapters = { ireland: structuredClone(six.ireland), labyrinth: structuredClone(six.labyrinth) };
for (const [id, label, room, x, y, set] of legs) {
  Object.assign(flags, set);
  const save = structuredClone(six.meadow.save);
  Object.assign(save, { room });
  Object.assign(save.player, { x, y });
  save.story.flags = { ...flags, ["visited_" + room]: true };
  chapters[id] = { label, verified: true, save };
}
