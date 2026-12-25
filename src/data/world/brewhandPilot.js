// One Development-only exchange; no campaign rooms, drops or durable saves.
import { BATTLE } from "../../sim/combatProfile.js";
import { site } from "./sites.js";
import { playlists } from "../music.js";

export const BREWHAND_PILOT = "brewhand-pilot";
const room = site(BREWHAND_PILOT, 17, 13, playlists.dungeon, {}, null,
  { id:BREWHAND_PILOT, style:"cellar" });
room.eightWayTankard = true;
room.name = "Brewhand Pilot";
room.playerStart = { x:8.5, y:9.2 };
room.lights = [[5,4],[12,4],[5,9],[12,9]];
room.retryOnDefeat = true;
room.enemies = [{ id:"duel_brewhand", kind:"brewhand", duel:true, tankardReceiverPad:BATTLE.brewhandReceiverPad, x:8.5, y:5.5, noDrops:true }];
export const brewhandPilotRooms = { [BREWHAND_PILOT]:room };
