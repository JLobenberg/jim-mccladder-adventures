// Things lying on the ground: enemy drops (hops, water) and placed pickups (forgotten pints, from
// the room's `pickups`). Simulation only. Walking over one collects it: it disappears and the sim
// queues an event { type: "pickup", id, kind, drop } in state.events for main.js to turn into story
// counters (hops, water) or a "got_<id>" flag. A forgotten pint tops the mug up right here.
import { PINT_FILL } from "../data/items.js";
import { ENEMIES } from "./enemies.js";
import { topUp } from "./loadout.js";
import { jitter } from "./fx.js";
import { REFILL_FILL } from "../data/items.js";
import { PICKUP_ITEMS } from "../data/inventory_items.js";
import { addItem } from "./inventory.js";
const idHash = (id) => [...String(id)].reduce((a, c) => (a * 31 + c.charCodeAt(0)) % 9973, 7);

export const PICKUP_RADIUS = 0.45;
export const DROP_LIFETIME = 1800; // ticks (30 s)

// Placed pickups that have not been collected yet.
export const buildPickups = (room, collected = new Set()) =>
  (room.pickups || []).filter((p) => !collected.has(p.id)).map((p) => ({ ...p }));

// Enemies that have just fallen leave their drops (once).
export function spawnDrops(state) {
  for (const e of state.enemies) {
    if (e.hp > 0 || e.dropped) continue;
    e.dropped = true;
    const ration = state.room.provision;
    if (ration?.enemy === e.id && !state.collected.has(ration.id) && !state.pickups.some(k => k.id === ration.id)) {
      // A placed pickup from here on. Reserve backpack space before rolling ingredients.
      state.pickups.unshift({ id: ration.id, kind: "pub_pretzel", x: e.x, y: e.y });
      state.events.push({ type: "provision", id: ration.id, x: e.x, y: e.y });
    }
    // A drop is "hops" or { kind, chance }: the roll is deterministic (the sim never uses Math.random).
    const roll = (d, i) => typeof d === "string" ? d : ((jitter(state.dropSeq + i + 1, idHash(e.id)) + 1) / 2 < d.chance ? d.kind : null);
    const table = e.ordinary ? e.ordinary.drops : ENEMIES[e.kind].drops;
    const drops = (table || []).map(roll).filter(Boolean);
    drops.forEach((kind, i) => {
      state.pickups.push({ id: `drop-${state.dropSeq++}`, kind, x: e.x + (i - (drops.length - 1) / 2) * 0.5, y: e.y + 0.2, ttl: DROP_LIFETIME, drop: true });
    });
  }
}

export function stepPickups(state) {
  const p = state.player;
  if (state.fullWarnIn > 0) state.fullWarnIn -= 1;
  state.pickups = state.pickups.filter((k) => {
    if (k.drop) { k.ttl -= 1; if (k.ttl <= 0) return false; }
    if (p.defeated || Math.hypot(p.x - k.x, p.y - k.y) > p.radius + PICKUP_RADIUS) return true;
    const item = PICKUP_ITEMS[k.kind];
    // An entire dropped stack must fit. A reclaim never fires a story pickup.
    const reclaim = k.room === state.room.id;
    if (reclaim && !state.ground.includes(k)) return false;
    if (item && !addItem(p.inventory, item, reclaim ? k.qty : 1).ok) {
      if (!(state.fullWarnIn > 0)) { state.fullWarnIn = 90; state.events.push({ type: "backpack_full", kind: k.kind }); } // one warning per 1.5 s, not per tick
      return true;
    }
    if (reclaim) {
      state.ground = state.ground.filter(g => g.id !== k.id);
      state.events.push({ type:"reclaim", kind:item, qty:k.qty });
      return false;
    }
    if (k.kind === "forgotten_pint") topUp(p.loadout, PINT_FILL);
    if (k.kind === "beer_refill") topUp(p.loadout, REFILL_FILL);
    if (!k.drop) state.collected.add(k.id);
    state.events.push({ type: "pickup", id: k.id, kind: k.kind, drop: !!k.drop });
    return false;
  });
}
