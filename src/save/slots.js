import { createSaveStore, hasSaveHeader, saveKey, SAVE_VERSION } from "./save.js";

export const SLOT_IDS = [1, 2, 3];
const campaign = "adventure";

// Shared room IDs and quest flags cannot identify the edition of a run.
export const CURRENT_ROUND = "last-round-v3";
export const EXPANDED_ROUND = "last-round-v2";
export const LAST_ROUND = "last-round";
export const ORIGINAL = "original";
export const adventureRoute = save => save?.route === CURRENT_ROUND ? CURRENT_ROUND :
  save?.route === EXPANDED_ROUND ? EXPANDED_ROUND : save?.route === LAST_ROUND ? LAST_ROUND : ORIGINAL;

// Unversioned bookmarks always point at the original three keys. Reject
// ambiguous launches before opening a store, especially before New Game.
export function validLaunch(params) {
  if (["campaign","bank","slot","newgame","skiptitle","playing"].some(k => params.getAll(k).length > 1)) return false;
  const adventure = params.get("campaign") === campaign;
  if (params.has("bank") && (!adventure || params.get("bank") !== "v3" || !params.has("slot") ||
      ["room","slice","newgame","chapter","chapterRun"].some(k => params.has(k)))) return false;
  if (params.has("slot") && (!/^[123]$/.test(params.get("slot")) || (params.has("campaign") && !adventure))) return false;
  return true;
}

export function adventureQuery(slot) {
  return (slot.currentEdition ? "&bank=v3" : "") + "&slot=" + slot.id;
}

// Keep the original key for slot one. Older saves need no copy or destructive migration.
export function adventureSlot(id, storage, currentEdition = false) {
  if (!SLOT_IDS.includes(id)) throw new RangeError("Invalid Adventure slot");
  const scope = campaign + (currentEdition ? ".v3" : "") + "." + id;
  const key = currentEdition ? saveKey(scope) : saveKey(campaign) + (id === 1 ? "" : "." + id);
  const store = createSaveStore({ campaign, key, storage });
  const { raw, save: initial } = store.inspect();
  function compatible(save) {
    if (!hasSaveHeader(save)) return false;
    if (!currentEdition) return save.route == null || [ORIGINAL, LAST_ROUND, EXPANDED_ROUND].includes(save.route);
    const flags = save.story?.flags;
    return save.v === SAVE_VERSION && save.route === CURRENT_ROUND &&
      (save.campaign === undefined || save.campaign === campaign) &&
      (save.revision === undefined || (Number.isSafeInteger(save.revision) && save.revision >= 0)) &&
      typeof save.runId === "string" && !!save.runId &&
      typeof save.playerName === "string" && !!save.playerName.trim() &&
      typeof flags === "object" && flags !== null && !Array.isArray(flags) &&
      Number.isFinite(save.player?.x) && Number.isFinite(save.player?.y);
  }
  const unreadable = typeof raw === "string" && !compatible(initial);
  const run = initial?.runId;
  const route = currentEdition ? CURRENT_ROUND : unreadable ? ORIGINAL : adventureRoute(initial);
  const name = unreadable ? "Unreadable save" : initial?.playerName || "Player " + id;
  // A tab left open after deletion must never restore or overwrite a replacement run.
  // Also reject older progress from another tab of the same current-edition run.
  let revision = initial?.revision;
  const current = () => {
    const saved = store.read();
    return compatible(initial) && compatible(saved) && saved.runId === run && adventureRoute(saved) === route &&
      (!currentEdition || saved.revision === revision) ? saved : null;
  };
  function withIdentity(save) {
    const record = current();
    if (!record || !save || (currentEdition && save.route !== CURRENT_ROUND)) return null;
    return { ...save, route, playerName: record.playerName || name, runId: run, ...(currentEdition && { revision }) };
  }
  return {
    id, name, route, scope, currentEdition, occupied: typeof raw === "string", unreadable, unavailable: raw === undefined, room: initial?.room,
    read: current,
    revision: () => revision,
    create(playerName, save) {
      const label = playerName.trim().slice(0, 16);
      if (!label || store.readRaw() !== null || !save) return false;
      const record = { ...save, route: currentEdition ? CURRENT_ROUND : EXPANDED_ROUND,
        playerName: label, runId: crypto.randomUUID(), ...(currentEdition && { revision: 0 }) };
      return compatible(record) && store.write(record);
    },
    rename(playerName) {
      const label = playerName.trim().slice(0, 16);
      const record = current();
      return !!(label && record && (label === record.playerName || store.write({ ...record, playerName: label })));
    },
    remove() {
      if (unreadable ? store.readRaw() !== raw : !current()) return false;
      store.clear();
      return store.readRaw() === null;
    },
    write(save) {
      const data = withIdentity(save);
      if (!currentEdition) return store.write(data);
      if (!compatible(data) || store.isCurrent(data) || revision === Number.MAX_SAFE_INTEGER) return false;
      data.revision = (revision ?? 0) + 1;
      if (!store.write(data)) return false;
      revision = data.revision;
      return true;
    },
    isCurrent(save) {
      const data = withIdentity(save);
      return !!data && store.isCurrent(data);
    }
  };
}
