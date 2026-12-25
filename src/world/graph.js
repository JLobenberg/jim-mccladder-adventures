// World graph logic (pure: no DOM, no Three.js). The graph (src/data/world/valley_graph.js) says how regions connect; each room
// says WHERE its doorways are (`portalZones`) and WHERE you can arrive (`spawns`). applyWorldGraph() turns those into ordinary
// walk-in exits, so the sim and main.js need no special cases: an exit with `to` moves Jim, one with `blocked` / a failed `when`
// shows its `lockedMessage`.
export const OPPOSITE = { north: "south", south: "north", east: "west", west: "east" };
export const DIRECTIONS = Object.keys(OPPOSITE);

export function regionIsActive(graph, rooms, id) {
  const r = graph.regions[id];
  return !!r && r.status === "active" && !!rooms[id];
}

// Add one exit per portal whose doorway the room has placed. Rooms are mutated once at load (rooms.js).
export function applyWorldGraph(rooms, graph) {
  for (const [id, region] of Object.entries(graph.regions)) {
    const room = rooms[id];
    if (!room) continue;
    room.exits = room.exits || [];
    for (const [dir, p] of Object.entries(region.portals || {})) {
      const zone = (room.portalZones || {})[dir];
      if (!zone) continue; // doorway not built yet: the portal still exists in the graph
      const exit = { id: zone.id || `portal-${dir}`, x: zone.x, y: zone.y, w: zone.w, h: zone.h };
      if (p.unlockFlag) exit.when = { [p.unlockFlag]: true };
      if (p.lockedMessage) exit.lockedMessage = p.lockedMessage;
      const targetRoom = regionIsActive(graph, rooms, p.target) ? rooms[p.target] : null;
      const spawn = targetRoom && targetRoom.spawns && targetRoom.spawns[p.spawnId];
      if (targetRoom && spawn) exit.to = { room: p.target, x: spawn.x, y: spawn.y, ...(p.set ? { set: p.set } : {}) };
      else { exit.blocked = true; if (!exit.lockedMessage) exit.lockedMessage = "This way isn't open yet."; } // planned region: never opens
      room.exits.push(exit);
    }
  }
  return rooms;
}

// Problems with the graph as data; an empty list means it is sound.
export function validateWorldGraph(graph, rooms) {
  const bad = [];
  const need = (ok, msg) => { if (!ok) bad.push(msg); };
  need(!!graph.regions[graph.startingRegion], `startingRegion "${graph.startingRegion}" is not a region`);
  const start = rooms[graph.startingRegion];
  need(!start || !!(start.spawns && start.spawns[graph.startingSpawn]), `startingSpawn "${graph.startingSpawn}" is missing from ${graph.startingRegion}`);
  for (const [id, region] of Object.entries(graph.regions)) {
    need(region.status === "active" || region.status === "stub", `${id}: status must be active or stub`);
    if (region.status === "active") need(!!rooms[id], `${id} is active but has no room`);
    for (const [dir, p] of Object.entries(region.portals || {})) {
      const at = `${id}.${dir}`;
      need(DIRECTIONS.includes(dir), `${at}: not a direction`);
      const target = graph.regions[p.target];
      need(!!target, `${at}: unknown target "${p.target}"`);
      if (!target || target.status !== "active") continue; // stubs have nothing to check yet
      const back = (target.portals || {})[OPPOSITE[dir]];
      need(!!back && back.target === id, `${at} -> ${p.target}: ${p.target} needs a ${OPPOSITE[dir]} portal back to ${id}`);
      need(!!(rooms[p.target] && rooms[p.target].spawns && rooms[p.target].spawns[p.spawnId]), `${at}: spawn "${p.spawnId}" is missing from ${p.target}`);
      need(!!(rooms[id] && rooms[id].portalZones && rooms[id].portalZones[dir]), `${at}: ${id} has not placed its ${dir} doorway (portalZones.${dir})`);
    }
  }
  return bad;
}
