import { places } from "../data/company.js";

// The same locks apply to travel and guidance. Door targets are the
// interaction points in this room, never spawn coordinates in the next.
export function passageOpen(passage, story) {
  return !passage.blocked && story.matches(passage.when) &&
    !(passage.door && passage.id === "dry_office" && !story.get("co_friends"));
}

export function target(passage) {
  return passage.door || passage.to || passage.device?.to;
}

export function passages(room, story) {
  // Prefer an unlocked return arch or hoist over retracing the stairs.
  return [...(room.interactables || []), ...(room.exits || [])].filter(p =>
    target(p) && Number.isFinite(p.x) && Number.isFinite(p.y) &&
    !p.concealed && (!p.revealWhen || story.get(p.revealWhen)) &&
    !(p.hideWhen && story.get(p.hideWhen)) && passageOpen(p, story) &&
    (!p.device || passageOpen(p.device, story)) &&
    !room.gates?.some(g => g.id === p.id && (!g.openWhen || !story.get(g.openWhen))));
}

// Follow actual threshold rules, including one-way passages.
export function firstPassage(rooms, start, destination, story) {
  // Prefer the surveyed interior route over a shorter detour out through
  // the woods. Fall back to the hoist if an older save lacks a cellar key.
  if (start.dungeon?.id === "dry_root" && destination === "dry_dock") {
    const interior = findPassage(rooms, start, destination, story, true);
    if (interior) return interior;
  }
  return findPassage(rooms, start, destination, story, false);
}

function findPassage(rooms, start, destination, story, insideOnly) {
  const queue = [{ room: start }];
  const seen = new Set([start.id]);
  for (const { room, first } of queue) {
    for (const passage of passages(room, story)) {
      const next = rooms[target(passage).room];
      if (!next || seen.has(next.id) || (insideOnly && next.dungeon?.id !== "dry_root")) continue;
      if (next.id === destination) return first || passage;
      // Never take a shortcut through an unrelated dungeon.
      if (next.dungeon && next.dungeon.id !== start.dungeon?.id &&
          next.dungeon.id !== rooms[destination]?.dungeon?.id) continue;
      seen.add(next.id);
      queue.push({ room: next, first: first || passage });
    }
  }
  return null;
}

export function ledgerCue(rooms, room, story, objective) {
  if (!story.get("track_nell")) return null;
  const cellar=rooms.dry_root_v2 || rooms.dev_root_cellar_v2;
  if(cellar && room.id==="dry_forest" && (objective.trackDock || objective.trackLedger)) {
    const exit=passages(room,story).find(e=>e.id===(story.get("root_done")?"north":"east"));
    return exit ? {x:exit.x,y:exit.y,room:cellar.id} : null;
  }
  if (objective.trackDock) {
    if (room.id === "dry_dock") return {search:true};
    const exit = firstPassage(rooms, room, "dry_dock", story);
    return exit ? {x:exit.x, y:exit.y, room:target(exit).room} : null;
  }
  if (!objective.trackLedger || story.get("nell_ledger")) return null;
  if (room.dungeon?.id === "dry_root") return { search: true };
  const passage = (story.get("root_done") && firstPassage(rooms, room, "dry_vault", story)) ||
    firstPassage(rooms, room, cellar?.id || "dry_root", story);
  if (!passage) return null;
  return { x: passage.x, y: passage.y, room: target(passage).room };
}

// A cue identifies the final objective independently of the current exit.
// Only a selected, still active journal entry can override the main route.
export function objectiveCue(rooms, room, story, goal) {
  if (!goal || goal.complete || goal.test) return null;
  if (!goal.questPicker?.active && story.get("track_nell") && (goal.trackLedger || goal.trackDock)) {
    const cue = ledgerCue(rooms, room, story, goal);
    if (!cue) return null;
    return { ...cue, key: goal.trackDock ? "track:dock" : "track:ledger",
      label: goal.trackDock ? "Receiving Dock" : "Root Cellar" };
  }
  const nav = goal.navigation;
  if (!nav || (nav.room ? !rooms[nav.room] : !nav.search)) return null;
  const label = nav.label || places[nav.room] || rooms[nav.room]?.name;
  if (!label) return null;
  const prefix = goal.questPicker?.active ? "side:" + goal.questPicker.active : "main";
  const key = prefix + ":" + nav.id + ":" + (nav.room || "");
  if (nav.room === room.id && nav.target) {
    const point = [room.interactables, room.npcs, room.enemies]
      .map(list => list?.find(p => p.id === nav.target)).find(Boolean);
    return point ? { key, label, x:point.x, y:point.y } : null;
  }
  if (nav.room === room.id && Number.isFinite(nav.x) && Number.isFinite(nav.y))
    return { key, label, x:nav.x, y:nav.y };
  if (!nav.room || nav.room === room.id) return { key, label, search: true };
  const exit = firstPassage(rooms, room, nav.room, story);
  return exit ? { key, label, x: exit.x, y: exit.y, room: target(exit).room } : null;
}
