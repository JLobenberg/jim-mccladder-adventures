// Only repeatable ingredients and consumables. New gear, quest rewards and
// upgrade parts stay protected even when they occupy ordinary bag slots.
import { itemDef } from "../data/inventory_items.js";
import { resolveCircleAabb } from "./collision.js";

const expendable = new Set(["hops", "water", "yeast_clump", "spiced_peat",
  "fresh_foam_refill", "stout_charge_flask", "pub_pretzel", "chamomile_flask"]);
export const canRelease = id => expendable.has(id) && !itemDef(id)?.keyItem;
const limit = 128;

export function readGround(raw, room) {
  const seen = new Set(), items = [];
  if (!Array.isArray(raw)) return items;
  for (const k of raw.slice(0, limit)) {
    if (!k || typeof k.room !== "string" || !/^[a-z0-9_-]{1,64}$/.test(k.room) ||
        typeof k.id !== "string" || !/^pack-[0-9]{1,3}$/.test(k.id) || seen.has(k.id) ||
        !canRelease(k.kind) || !Number.isInteger(k.qty) || k.qty < 1 || k.qty > itemDef(k.kind).maxStack ||
        !Number.isFinite(k.x) || !Number.isFinite(k.y)) continue;
    const b = room.bounds;
    if (k.room === room.id && (k.x < b.minX || k.x > b.maxX || k.y < b.minY || k.y > b.maxY)) continue;
    items.push({ id:k.id, room:k.room, kind:k.kind, qty:k.qty, x:k.x, y:k.y });
    seen.add(k.id);
  }
  return items;
}

function nearby(state) {
  const { player:p, room } = state;
  const { minX, minY, maxX, maxY } = room.bounds;
  const obstacles = [...state.colliders, ...state.gates, ...(room.exits || []).filter(e => e.to || e.blocked)];
  // Keep the path to the pickup clear too, even across thin fences.
  const start = Math.atan2(p.facing.y, p.facing.x);
  for (const offset of [0, 2, -2, 4, 1, -1, 3, -3]) {
    const angle = start + offset * Math.PI / 4;
    const point = distance => ({ x:p.x + distance * Math.cos(angle), y:p.y + distance * Math.sin(angle) });
    const { x, y } = point(1.6);
    if (!(x >= minX + .5 && x <= maxX - .5 && y >= minY + .5 && y <= maxY - .5)) continue;
    if ([.4, .8, 1.2, 1.6].some(d => obstacles.some(box => resolveCircleAabb(point(d), p.radius, box)))) continue;
    const near = k => Math.hypot(k.x-x, k.y-y) < (k.r ?? k.radius ?? .55) + .55;
    if ([...state.pickups, ...state.interactables, ...state.hazards, ...(room.emitters || []),
        ...(room.plates || []), ...state.enemies.filter(e => e.hp > 0)].some(near)) continue;
    if (state.blocks?.some(b => Array.from({length:b.steps-b.n}, (_,i) =>
      ({ x:b.x+b.dx*(i+1), y:b.y+b.dy*(i+1) })).some(near))) continue;
    return { x, y };
  }
}

// Operate on the selected slot, never on another stack of the same item.
// Both the backpack and the ground list are written in one save snapshot.
export function releaseStack(state, { index, kind, qty }, action) {
  const { backpack } = state.player.inventory;
  const stack = backpack[index];
  if (!Number.isInteger(index) || !stack || !canRelease(kind) || stack.itemId !== kind ||
      !Number.isInteger(stack.qty) || stack.qty > itemDef(kind).maxStack ||
      !Number.isInteger(qty) || qty < 1 || qty > stack.qty || state.player.defeated ||
      !["drop", "discard"].includes(action)) return "That stack is unavailable.";
  if (action === "drop") {
    if (state.ground.length >= limit) return "Collect a dropped stack first.";
    const spot = nearby(state);
    if (!spot) return "No clear ground nearby. Move and try again.";
    let n = 0;
    while (state.ground.some(k => k.id === "pack-" + n)) n++;
    const item = { id:"pack-" + n, room:state.room.id, kind, qty, ...spot };
    state.ground.push(item);
    state.pickups.push(item);
  }
  stack.qty -= qty;
  if (!stack.qty) backpack[index] = null;
  return null;
}
