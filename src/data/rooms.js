import { frameValley } from "./valleyEdges.js";
// All rooms by id. A save stores the room id; main.js picks the room from here.
import { dryRooms } from "./dryValley.js";
import clearing from "./room01.js";
import woods from "./room02.js";
import brewery from "./room03.js";
import valley from "./room04.js";

import { applyWorldGraph } from "../world/graph.js";
import valleyGraph from "./world/valley_graph.js";
import adventureGraph from "./world/adventure_graph.js";

export const ROOMS = { [clearing.id]: clearing, [woods.id]: woods, [brewery.id]: brewery, [valley.id]: valley };
for (const room of dryRooms) ROOMS[room.id] = room;
export const START_ROOM = clearing.id;
// Portals in each world graph become walk-in exits. The test campaign's map and the real campaign's map are separate graphs over separate rooms.
export const WORLD_GRAPHS = { valley: valleyGraph, adventure: adventureGraph };
for (const g of Object.values(WORLD_GRAPHS)) applyWorldGraph(ROOMS, g);
for (const [id, region] of Object.entries(adventureGraph.regions)) frameValley(ROOMS[id], region.portals);
