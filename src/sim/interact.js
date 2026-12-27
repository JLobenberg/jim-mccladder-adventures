// Who can the player talk to right now? Pure geometry on sim state; no UI.
// An NPC is interactable when the player's circle is within `reach` of its footprint box
// AND the player is facing it (so you can't talk through someone's back or across a wall).
import { rayHitsBox } from "./collision.js";
import { activeColliders } from "./gates.js";
import { npcBox } from "./npcs.js";

// Closest point on an axis-aligned box (centre + size) to (px, py).
function closestPoint(box, px, py) {
  const hx = box.w / 2, hy = box.h / 2;
  return {
    x: Math.min(Math.max(px, box.x - hx), box.x + hx),
    y: Math.min(Math.max(py, box.y - hy), box.y + hy)
  };
}

// An inspectable object's box: anchored like props (x, y = middle of the south edge), size w x d.
export const objectBox = (o) => ({ x: o.x, y: o.y - o.d / 2, w: o.w, h: o.d });

// What can Jim talk to or inspect right now? Considers NPCs and `state.interactables`.
// Returns { target, kind: "npc" | "object", npc?, distance } for the nearest one in reach and in
// front of the player, or null. `npc` is also set for NPCs (older callers use it).
// `reach` is measured from the player's EDGE (circle) to the box edge.
// `minDot` is how directly the player must face it (1 = dead on, 0.5 = within 60 degrees).
export function findInteractable(state, { reach = 0.6, minDot = 0.5 } = {}) {
  const p = state.player;
  let best = null;
  const candidates = [
    ...(state.npcs || []).map((t) => ({ t, kind: "npc", box: npcBox(t) })),
    ...(state.interactables || []).map((t) => ({ t, kind: "object", box: objectBox(t) }))
  ];
  for (const { t, kind, box } of candidates) {
    const q = closestPoint(box, p.x, p.y);
    const dx = q.x - p.x, dy = q.y - p.y;
    const dist = Math.hypot(dx, dy);
    const gap = Math.max(0, dist - p.radius);
    if (gap > reach) continue;
    // Direction to it; if the circle already overlaps the box edge, any facing counts.
    const facingOk = dist < 1e-6 || (dx * p.facing.x + dy * p.facing.y) / dist >= minDot;
    if (!facingOk) continue;
    // A barrel, cask or fitted device can be its own solid collider.
    if ((state.room?.plan?.wild || state.room?.plan?.solidCover) && dist > 0 && activeColliders(state).some(w =>
      w !== t.device?.block && w.id !== "gate:" + t.id &&
      !(w.x === box.x && w.y === box.y) &&
      rayHitsBox(p.x, p.y, dx/dist, dy/dist, w, 0, 0, dist - 1e-6))) continue;
    const rank = gap + (t.device?.thought ? reach + 1 : 0); // idle remarks never crowd out a person or a lever
    if (!best || rank < best.rank) best = { target: t, kind, npc: kind === "npc" ? t : undefined, distance: gap, rank };
  }
  return best;
}

// Is the player's centre inside a zone box (centre + size)? Used for walk-in triggers such as the exit.
export function inZone(player, zone) {
  return Math.abs(player.x - zone.x) <= zone.w / 2 && Math.abs(player.y - zone.y) <= zone.h / 2;
}
