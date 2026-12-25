// Development only. Keep the authored story snapshots intact and insert
// location starts in travel order. Never read the full campaign's save.
import { chapters as base } from "./chapters.js";
import { buildTrial } from "./index.js";

function locations() {
  const world = buildTrial();
  const result = {};
  const labels = {
    meadow: "Barstool Meadow · From the Arch",
    tap: "The Dry Tap · The Last Post",
    woods: "Rotten Woods · Return Empty",
    receiving: "Receiving Halls · Goods Inward"
  };
  // Use the arrival side of the actual connection, not the room centre
  // (in particular the village has a different default spawn).
  function enter(id, label, from, exit, flags) {
    if (!result[from]) return;
    const save = structuredClone(result[from].save);
    const room = world[save.room];
    const to = room?.exits?.find(e => e.id === exit)?.to ??
      room?.interactables?.find(i => i.id === exit)?.device?.to;
    // A retired connection must not prevent the title menu from loading.
    if (!to || !world[to.room] || !Number.isFinite(to.x) || !Number.isFinite(to.y)) return;
    save.room = to.room;
    Object.assign(save.player, {x:to.x, y:to.y});
    Object.assign(save.story.flags, flags, to.set, {["visited_"+to.room]:true});
    result[id] = {label, verified:true, save};
    return save;
  }

  // A fresh start in Kilnabrack, ahead of the pub shortcut.
  const morning = structuredClone(base.labyrinth.save);
  morning.room = "ie_home";
  Object.assign(morning.player, world.ie_home.playerStart);
  result.ireland = {label:"Ireland Village · The Morning Before", verified:true, save:morning};

  for (const [id, fixture] of Object.entries(base)) {
    result[id] = {...fixture, label:labels[id] ?? fixture.label};
    if (id === "labyrinth") {
      enter("house", "The Temporary House", id, "cell_exit", {
        co_pint:true, co_wake:true, wild_pint:true, wild_wake:true,
        cell_key:true, cell_unlocked:true, cell_watch:true, cell_open:true, cell_free:true,
        t5_c01_first_spoken:true, t5_c01_first_resolved:true
      });
      enter("threshold", "The Last Threshold", "house", "tr_out", {
        house_entry:true, tr_hub:true, tr_form:true, tr_porter:true, tr_road:true
      });
    }
    if (id === "meadow") {
      enter("bridge", "Bridge Road", id, "north", {
        arch_arrival:true, arch_sealed:true, co_chicken:true, co_first:true, co_gravy:true,
        co_leaf:true, co_affliction:true, co_seal:true, gi_hedge:true, gi_peg:true
      });
      enter("village", "Schnitzelfritz Village", "bridge", "north", {
        co_walk:true, co_help:true, co_assist:true
      });
    }
    if (id === "receiving") {
      // Carry forward solved mechanism positions, but no later encounters,
      // optional evidence or choice of what Jim wrote in the book.
      const prior = (...keys) => Object.fromEntries(keys.map(k => [k, base.supper.save.story.flags[k]]));
      enter("pressure", "Pressure Works", id, "Down", {
        ...prior("uw_hook_26","uw_hook_access","uw_hook","uw_cask","uw_plate","uw_wheel","uw_twin"),
        gi_door:true, gi_caps:true, gi_cards:true, gi_casks:true, gi_book:true, gi_moved:true
      });
      const vault = enter("warden", "Warden’s Domain", "pressure", "Down", {
        ...prior("uw_a","uw_b","uw_c","uw_feed","uw_drain","uw_load_1","uw_load_2","uw_balance",
          "uw_pressure","uw_approach","uw_regulator","hp_uw_2_uw_foreman"),
        t5_joint:true
      });
      vault?.inventory.keyItems.push("uw_regulator_key");
    }
  }
  return result;
}

export const chapters = locations();
