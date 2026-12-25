import { places } from "../data/company.js";
import { storyRooms } from "../data/storyRooms.js";
import { PLAYER_MAX_HP } from "../sim/damage.js";
import { sanitizeSave } from "../save/save.js";
import { SLOT_IDS, adventureSlot, ORIGINAL } from "../save/slots.js";
import graph from "../data/world/adventure_graph.js";

export function createSlotMenu({ freshSave, input, defaultName = () => "", storage, currentEdition = false }) {
  let slots, slot, selected, screen, error;
  let previous = false, hasPrevious = false;
  const launch = () => "slot:" + slot.id + (slot.currentEdition ? ":v3" : "");
  const locations = new Map();
  function go(next, index = 0) {
    screen = next;
    selected = next === "manage" && slot.unreadable ? 1 : index;
    error = "";
    if (next === "slots") {
      const older = SLOT_IDS.map(id => adventureSlot(id, storage));
      hasPrevious = currentEdition && older.some(s => s.occupied || s.unavailable);
      if (!hasPrevious) previous = false;
      slots = currentEdition && !previous ? SLOT_IDS.map(id => adventureSlot(id, storage, true)) : older;
      locations.clear();
    }
  }
  go("slots");
  function rows() {
    switch (screen) {
      case "slots": return [...slots.map(s => `${s.id}    ${s.unavailable ? "Unavailable" : s.occupied ? s.name : "Empty slot"}`),
        ...(hasPrevious && !previous ? ["Previous Adventures"] : []), "Back"];
      case "manage": return slot.unreadable ? ["Delete", "Back"] : ["Continue", "Rename", "Delete", "Back"];
      case "delete": return ["Keep save", "Yes, delete"];
      default: return [screen === "rename" ? "Save name" : "Start adventure", "Cancel"];
    }
  }
  function back() {
    if (screen === "slots" && previous) {
      previous = false;
      return go("slots", SLOT_IDS.length);
    }
    if (screen === "slots") return "title";
    if (screen === "rename" || screen === "delete") go("manage");
    else go("slots", slot.id-1);
  }
  return {
    back,
    move(delta) { selected = (selected + delta + rows().length) % rows().length; },
    select(index) { if (index >= 0 && index < rows().length) selected = index; },
    pick(i = selected) {
      if (i === rows().length-1 && screen !== "delete") return back();
      if (screen === "slots") {
        if (i === SLOT_IDS.length) {
          previous = true;
          return go("slots");
        }
        slot = slots[i];
        if (previous && !slot.occupied && !slot.unavailable) {
          error = "Start a new game in the current Adventure.";
          return;
        }
        if (slot.unavailable) {
          error = "Cannot read saves. Check browser storage.";
          return;
        }
        go(slot.occupied ? "manage" : "create");
      } else if (screen === "manage") {
        if (slot.unreadable) return go("delete");
        if (i === 0) {
          const record = slot.read();
          if (!record) {
            error = "Save changed or unavailable. Reopen the slot list.";
            return;
          }
          const rooms = storyRooms(slot.route, record);
          const room = Object.hasOwn(rooms, record.room) && rooms[record.room];
          if (!room || !sanitizeSave(record, room, PLAYER_MAX_HP)) {
            error = "This save cannot be loaded.";
            return;
          }
          return launch();
        }
        go(i === 1 ? "rename" : "delete");
      } else if (screen === "delete") {
        if (i === 0) return back();
        if (slot.remove()) go("slots", slot.id-1);
        else error = "Could not delete. Reopen the slot list.";
      } else {
        const name = input().trim();
        if (!name) { error = "Enter a player name."; return; }
        if (screen === "create" ? slot.create(name, freshSave()) : slot.rename(name)) {
          if (screen === "create") return launch();
          go("slots", slot.id-1);
        } else error = "Save failed. Check storage and reopen the slot list.";
      }
    },
    view() {
      const entry = screen === "slots" ? slots[selected] : slot;
      const lastRound = currentEdition || (entry && (!entry.occupied || entry.route !== ORIGINAL));
      if (entry?.room && !entry.unreadable && !locations.has(entry.room))
        locations.set(entry.room, graph.regions[entry.room]?.name || places[entry.room] || storyRooms(entry.route,entry.read())[entry.room]?.name || "");
      const location = locations.get(entry?.room) || "";
      const previousLink = !previous && hasPrevious && selected === SLOT_IDS.length;
      const heading = {
        slots: previousLink ? "Resume an earlier version." : entry?.unavailable ? "Cannot read saves." :
          entry?.occupied ? location : entry && !previous ? "New adventure" : "",
        manage: slot?.unreadable ? "This save cannot be loaded." : slot?.name + " · " + location,
        create: "Enter your name", rename: "Edit your name",
        delete: `Are you sure you want to delete ${slot?.unreadable ? "this unreadable save" : slot?.name + "'s save"}?\nThis cannot be undone.` };
      return { screen, selected, items: rows(), small: previous ? "Previous Adventures" : lastRound ? "Act I · The Last Round" : entry?.occupied && !places[entry.room] ? "The Dry Valley" : "Act I · The Unlikely Company",
        big: screen === "slots" ? (previous ? "Earlier saves" : "Choose a save") : screen === "delete" ? "Delete slot " + slot.id + "?" : "Slot " + slot.id,
        heading: error || heading[screen],
        nameInput: screen === "create" ? defaultName(slot.id) : screen === "rename" ? slot.name : undefined };
    }
  };
}
