// Kilderkin's jobs that need more than a flag: spending a stave on the bridge,
// and carrying a lit taper from the hilltop to the harbour before it goes out.
// Time of day and finished repairs are story flags. The village is rebuilt from
// them on arrival (src/data/world/kilderkin.js), so a change plays as a fade.
import { countOf, removeItem } from "./inventory.js";

export const TAPER_TICKS = 60 * 22;
export const JOBS = ["k_bridge", "k_mill", "k_light", "k_bell"];
export const mended = flags => JOBS.filter(job => flags[job]).length;

export function installVillage(state) {
  if (state.room.hill) state.village = { taper: 0 };
}

// Returns what to say, and where to go if time passes while he works.
export function villageAction(state, story, { town, to }) {
  const v = state.village;
  if (town === "bridge") {
    const inv = state.player.inventory;
    if (!countOf(inv, "oak_stave")) return { say: "One good oak stave would span it. Tadhg sells them in Fittings." };
    removeItem(inv, "oak_stave", 1);
    return { say: "An hour, nine nails and one thumb later.", sound: "work", to };
  }
  if (town === "taper") {
    v.taper = TAPER_TICKS;
    return { say: "The taper catches. Down to the harbour, quick, before it burns out!", sound: "fire" };
  }
  if (town === "light") {
    if (story.get("k_light")) return { say: "Burning steady." };
    if (!v.taper) return { say: "It wants a flame. The beacon on the hill never goes out." };
    v.taper = 0;
    story.apply({ k_light: true });
    return { say: "The harbour light is lit. Somewhere out there, a boat turns round.", sound: "done" };
  }
  if (town === "bell") {
    if (!story.get("k_tongue")) return { say: "The rope’s fine. The bell has no tongue in it." };
    story.apply({ k_bell: true });
    return { say: "The tongue’s hung. Try the rope.", sound: "done" };
  }
  return { say: "" };
}

export function tickVillage(state, story) {
  const v = state.village;
  if (!v?.taper) return;
  v.taper -= 1;
  const say = message => state.events.push({ type: "mechanism", message });
  if (v.taper === 60 * 8) say("The taper’s burning low!");
  if (!v.taper && !story.get("k_light")) say("The taper gutters out. There’s always more fire on the hill.");
}
