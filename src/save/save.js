// Saving and loading progress. Everything the game needs to continue: story flags, Jim's
// position and health, and which enemies/dummies are already beaten. Stored as JSON in the
// browser's localStorage (injectable so it can be tested). Pure data in and out: nothing here
// touches the DOM or the sim, and anything read back is checked before it is trusted.
//
// What is NOT saved on purpose: living enemies' positions (they return to their posts), open
// dialogue, music position. Saving while Jim is defeated is skipped (he respawns anyway).

// One save file per campaign: `jim-mccladder.save.v1.<campaign id>`. SAVE_KEY is the old single-save key from before
// campaigns existed; the first read of the "test" campaign moves it to its own key (nothing is lost).
export const SAVE_KEY = "jim-mccladder.save.v1";
export const LAST_CAMPAIGN_KEY = "jim-mccladder.lastCampaign";
export const saveKey = (campaign) => `${SAVE_KEY}.${campaign}`;
export const LEGACY_CAMPAIGN = "test";
// Version 2 adds the inventory block. Version 1 saves still load (they just have no inventory; the game moves the old hops / water
// counters into the backpack).
export const SAVE_VERSION = 2;
const READABLE_VERSIONS = [1, 2];
import { readWeapons } from "../sim/loadout.js";
import { readGround } from "../sim/groundItems.js";
import { DRINKS } from "../data/items.js";
import { serializeInventory, sanitizeInventory } from "../sim/inventory.js";
import { DEFAULT_WEAPON, DEFAULT_DRINK_MODE } from "../data/inventory_items.js";
const DRINK_IDS = DRINKS.map((d) => d.id);
const FLAG_RE = /^[a-z][a-z0-9_]*$/;
const ID_RE = /^[a-z0-9][a-z0-9_-]*$/;

function browserStorage() {
  try { return window.localStorage; } catch { return null; } // blocked in some privacy modes
}

// The inventory as saved: the container plus the equipped weapon (the mug) and active drink mode (both live in the loadout).
const inventoryBlock = (p) => ({ ownedWeapons: [...p.loadout.ownedWeapons], equippedWeapon: p.loadout.mug || DEFAULT_WEAPON, activeDrinkMode: p.loadout.drink || DEFAULT_DRINK_MODE, ...serializeInventory(p.inventory) });

// Game state -> plain object (null if there is nothing worth saving right now).
export function makeSave(state, story, now = Date.now()) {
  if (state.player.defeated) return null;
  const p = state.player;
  return {
    ...(state.route && { route: state.route }),
    v: SAVE_VERSION,
    room: state.room.id,
    savedAt: now,
    story: story.toJSON(),
    player: { x: +p.x.toFixed(3), y: +p.y.toFixed(3), hp: p.hp },
    loadout: { drink: p.loadout.drink, fill: p.loadout.fill },
    ground: state.ground.map(k => ({ ...k })),
    inventory: inventoryBlock(p),
    enemies: { ...state.absentPatrolHP, ...Object.fromEntries(state.enemies.map((e) => [e.id, e.hp])) },
    targets: Object.fromEntries(state.targets.map((t) => [t.id, t.hp]))
  };
}

// Moving to another room: the story carries over, Jim arrives at `to` ({ room, x, y }) with his
// current health; enemies and dummies of the new room start fresh.
export function makeTransitionSave(state, story, to, now = Date.now()) {
  return {
    ...(state.route && { route: state.route }),
    v: SAVE_VERSION, room: to.room, savedAt: now, story: story.toJSON(),
    player: { x: to.x, y: to.y, hp: Math.max(1, state.player.hp) },
    loadout: { drink: state.player.loadout.drink, fill: state.player.loadout.fill },
    ground: state.ground.map(k => ({ ...k })),
    inventory: inventoryBlock(state.player),
    enemies: {}, targets: {}
  };
}

const isNum = (v) => typeof v === "number" && Number.isFinite(v);

// Untrusted value -> a clean save for this room, or null. Never throws.
export function sanitizeSave(raw, room, maxHp) {
  try {
    if (!raw || typeof raw !== "object" || !READABLE_VERSIONS.includes(raw.v) || raw.room !== room.id) return null;
    const flags = {};
    for (const [k, v] of Object.entries((raw.story && raw.story.flags) || {})) {
      if (FLAG_RE.test(k) && (typeof v === "boolean" || (isNum(v) && Math.abs(v) < 1e6))) flags[k] = v;
    }
    // Slots already past the old north grate retain access in both directions.
    // The new tank is downstream of the old waves. No optional loot is inferred.
    // Older slots inside the final arch already passed the old court gate.
    if (room.id === "wild_gate" && !flags.visited_wild_basin) flags.wild_fitting = true;
    if (room.id === "dry_vault" || flags.root_done) {
      flags.root_guardian_key = flags.root_settled = flags.root_waves = true;
      flags.root_air = flags.root_drain = true;
    }
    const visits = {};
    for (const [k, v] of Object.entries((raw.story && raw.story.visits) || {})) {
      if (ID_RE.test(k) && Number.isInteger(v) && v >= 0 && v < 1e6) visits[k] = v;
    }
    let pl = raw.player || {};
    const b = room.bounds;
    // Older Prison Block saves may be in the new grille, beyond it, or
    // back at the bed after prying a barrel. Preserve their return path.
    if (room.id==="prison_block" && (flags.cell_unlocked || flags.cell_watch || flags.cell_open ||
        flags.wild_broken || flags.wl_cask1 || flags.wl_cask2 || flags.t5_c01_first_spoken ||
        (isNum(pl.y) && pl.y<23.8))) flags.cell_key=flags.cell_unlocked=true;
    // Validate against the old 76 × 60 footprint before placing Jim on
    // the new landing. A valid old position can be outside today's bounds.
    if (room.id === "wild_depths" && !flags.wl_revision &&
        isNum(pl.x) && isNum(pl.y) && pl.x >= 0 && pl.x <= 76 && pl.y >= 0 && pl.y <= 60)
      pl = { ...pl, ...room.playerStart };
    // Prototype slots could be inside an unlatched return corridor.
    if (room.id === "wild_halls" && !flags.wl_revision && isNum(pl.x) && isNum(pl.y) && pl.y >= 18 && pl.y < 35 &&
        ((!flags.wl_stone && pl.x >= 30 && pl.x < 33) || (!flags.wl_flame && pl.x >= 71 && pl.x < 74)))
      pl = { ...pl, x: 52, y: 46 };
    if (!isNum(pl.x) || !isNum(pl.y) || pl.x < b.minX || pl.x > b.maxX || pl.y < b.minY || pl.y > b.maxY) return null;
    const hp = Number.isInteger(pl.hp) ? Math.min(maxHp, Math.max(1, pl.hp)) : maxHp;
    // Tankard and splash damage can leave enemies and dummies with fractional HP.
    const hpMap = (m) => Object.fromEntries(Object.entries(m || {}).filter(([k, v]) => ID_RE.test(k) && isNum(v) && v >= 0 && v <= 99));
    const lo = raw.loadout && typeof raw.loadout === "object" ? raw.loadout : null;
    const loadout = lo && typeof lo.drink === "string" && DRINK_IDS.includes(lo.drink) && Number.isInteger(lo.fill) && lo.fill >= 0 && lo.fill <= 99
      ? { drink: lo.drink, fill: lo.fill } : null;
    const inventory = raw.inventory && typeof raw.inventory === "object" ? sanitizeInventory(raw.inventory) : null; // old saves: none
    const weapons = readWeapons(raw.inventory, flags);
    return { weapons, story: { flags, visits }, player: { x: pl.x, y: pl.y, hp }, loadout, inventory, ground: readGround(raw.ground, room), enemies: hpMap(raw.enemies), targets: hpMap(raw.targets) };
  } catch { return null; }
}

// The campaign that was played last (the title screen's Continue), or null.
export function lastCampaign(storage = browserStorage()) {
  try { return storage ? storage.getItem(LAST_CAMPAIGN_KEY) || null : null; } catch { return null; }
}

export function hasSaveHeader(raw) {
  return !!raw && READABLE_VERSIONS.includes(raw.v) && typeof raw.room === "string";
}

// Peek at each campaign's save file for the title screen: [{ id, label, hasSave, savedAt, room }]. Never throws.
export function listSaves(campaigns, storage = browserStorage()) {
  return campaigns.map((c) => {
    if (c.sessionOnly) return { id: c.id, label: c.label, development: c.development, ...(c.dungeon && {dungeon:true}), hasSave: false, savedAt: null, room: null };
    // Keep New Game confirmation even when a development save cannot parse.
    let raw, occupied = false;
    try {
      const text = storage && (storage.getItem(saveKey(c.id)) ?? (c.id === LEGACY_CAMPAIGN ? storage.getItem(SAVE_KEY) : null));
      occupied = text != null;
      raw = text ? JSON.parse(text) : null;
    } catch { raw = null; }
    const ok = hasSaveHeader(raw);
    return { id: c.id, label: c.label, ...(c.development && { development: true }), ...(c.dungeon && {dungeon:true}), hasSave: ok || (!!c.development && occupied), savedAt: ok && isNum(raw.savedAt) ? raw.savedAt : null, room: ok ? raw.room : null };
  });
}

// One store = one campaign's save file.
export function createSaveStore({ storage = browserStorage(), campaign = LEGACY_CAMPAIGN, key = saveKey(campaign), remember = true } = {}) {
  const legacy = campaign === LEGACY_CAMPAIGN && key === saveKey(campaign);
  const body = (save) => JSON.stringify({ ...save, savedAt: 0 });
  function isCurrent(save) {
    if (!save) return true;
    try {
      const stored = JSON.parse(storage.getItem(key));
      return !!stored && body(stored) === body({ ...save, campaign });
    } catch { return false; }
  }
  // Old single-save file -> this campaign's file (once).
  const migrateLegacy = () => {
    if (!legacy || storage.getItem(key)) return;
    const old = storage.getItem(SAVE_KEY);
    if (!old) return;
    storage.setItem(key, old); storage.removeItem(SAVE_KEY);
  };
  // Only null means an empty slot. A failed read must never authorize a new game.
  function readRaw() {
    try {
      migrateLegacy();
      return storage.getItem(key);
    } catch { return undefined; }
  }
  function inspect() {
    const raw = readRaw();
    try { return { raw, save: raw ? JSON.parse(raw) : null }; }
    catch { return { raw, save: null }; }
  }
  return {
    get available() { return storage !== null; },
    get campaign() { return campaign; },
    readRaw,
    inspect,
    read() { return inspect().save; },
    // Writes only when something besides the timestamp changed. Returns true if it wrote.
    write(save) {
      if (!storage || !save) return false;
      if (isCurrent(save)) return false;
      try { storage.setItem(key, JSON.stringify({ ...save, campaign })); }
      catch { return false; }
      try { if (remember) storage.setItem(LAST_CAMPAIGN_KEY, campaign); } catch { /* Continue is optional */ }
      return true;
    },
    isCurrent,
    clear() {
      if (!storage) return;
      try {
        if (legacy) storage.removeItem(SAVE_KEY);
        storage.removeItem(key);
      } catch { /* blocked */ }
    }
  };
}
