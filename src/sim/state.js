import { buildColliders, buildTriggers } from "./props.js";
import { buildNpcColliders, releaseRecruits } from "./npcs.js";
import { restorePatrol } from "./patrols.js";
import { buildEnemy, buildEnemies } from "./enemies.js";
import { PLAYER_MAX_HP } from "./damage.js";
import { buildGates, activeColliders } from "./gates.js";
import { resolveWorld } from "./collision.js";
import { createLoadout, capacity, isDrink } from "./loadout.js";
import { createInventory } from "./inventory.js";
import { buildPickups } from "./pickups.js";
import { buildWaves, waveEnemies } from "./waves.js";
import { GUARD, guardCapacity } from "./attacks.js";

export const buildTargets = (room) => (room.targets || []).map((t) => ({ radius: 0.4, hp: 3, hitTick: -999, ...t }));

// Put a validated save (see save/save.js) back into a fresh state: Jim's spot and health, which
// enemies and dummies are already beaten. Enemies that are still alive stay at their posts.
export function restoreState(state, data) {
  const p = state.player;
  Object.assign(p, { x: data.player.x, y: data.player.y, prevX: data.player.x, prevY: data.player.y, hp: data.player.hp });
  // If the room changed since the save, never start inside a wall: push out, and if that still
  // leaves Jim stuck (wedged between solid pieces), use the room's starting spot instead.
  // Restore gates before collision resolution so an unlocked doorway stays passable.
  for (const gate of state.gates) if (gate.openWhen) gate.open = !!data.story?.flags?.[gate.openWhen];
  releaseRecruits(state, key => data.story?.flags?.[key]);
  const cols = activeColliders(state);
  resolveWorld(p, state.room.bounds, cols);
  const stuck = cols.some((b) => {
    const dx = p.x - Math.min(Math.max(p.x, b.x - b.w / 2), b.x + b.w / 2);
    const dy = p.y - Math.min(Math.max(p.y, b.y - b.h / 2), b.y + b.h / 2);
    return dx * dx + dy * dy < p.radius * p.radius - 1e-9;
  });
  if (stuck) { p.x = state.room.playerStart.x; p.y = state.room.playerStart.y; }
  p.prevX = p.x; p.prevY = p.y;
  state.ground = data.ground || [];
  state.pickups.push(...state.ground.filter(k => k.room === state.room.id));
  if (state.room.reservePosts) state.enemies = waveEnemies(state.room,state);
  restorePatrol(state, data);
  // Saves include every spawned enemy, even the dead ones. Rebuild those waves before applying health.
  for (const wave of state.waves.list) {
    // Older retreat checkpoints may include reinforcements alongside a live first wave.
    if (state.room.keepEncounter && state.enemies.some(e =>
      !e.ordinary && (!wave.after || wave.after.includes(e.id)) && data.enemies[e.id] !== 0)) break;
    if (!wave.enemies.some(e => Object.hasOwn(data.enemies, e.id))) break;
    state.enemies.push(...waveEnemies(wave,state));
    state.waves.next += 1;
  }
  for (const e of state.enemies) if (Object.hasOwn(data.enemies, e.id)) { e.hp = data.enemies[e.id]; if (e.hp <= 0) { e.mode = "dead"; e.dropped = true; } }
  if (data.weapons) {
    p.loadout.mug = data.weapons.mug;
    p.loadout.ownedWeapons = [...data.weapons.ownedWeapons];
    p.loadout.fill = capacity(p.loadout);
  }
  if (data.loadout) {
    if (isDrink(data.loadout.drink)) p.loadout.drink = data.loadout.drink;
    p.loadout.fill = Math.min(capacity(p.loadout), Math.max(0, data.loadout.fill));
  }
  if (data.inventory) p.inventory = data.inventory; // already sanitized by sanitizeSave
  p.guard = guardCapacity(p);
  for (const t of state.targets) if (t.id in data.targets) t.hp = data.targets[t.id];
}

// Completed Act I encounters stay cleared across travel and retries.
export function restoreVictories(state, story) {
  if (!state.room.dungeon && !state.room.id.startsWith("dry_")) return;
  if (story && state.room.clearFlag) state.cleared = !!story.get(state.room.clearFlag);
  if (story && state.room.encounterWhen) state.awaitingEncounter = !story.get(state.room.encounterWhen);
  if (state.awaitingEncounter || state.cleared) {
    state.enemies = [];
    state.waves.next = state.waves.list.length;
    return;
  }
  if (story) state.victories = (state.room.triggers || []).filter(t =>
    story.matches(t.set)).flatMap(t => t.whenDefeated || []);
  state.enemies = state.enemies.filter(e => !state.victories?.includes(e.id));
}

// Back to the start of the room: full health, enemies and dummies reset.
export function respawn(state) {
  const { x, y } = state.retryPoint || state.room.playerStart;
  Object.assign(state.player, { x, y, prevX: x, prevY: y, vx: 0, vy: 0, facing: { x: 0, y: 1 }, attack: null,
    hp: state.progression?.current.maxHp ?? state.player.fighter?.hearts ?? PLAYER_MAX_HP, invuln: 0, knockTicks: 0, defeated: false });
  state.targets = buildTargets(state.room);
  // Death is still the same visit. Keep downed ordinary foes down and
  // return survivors to their original posts with their remaining HP.
  const patrol = state.enemies.filter(e => e.ordinary).map(e => e.hp <= 0 ? e :
    { ...buildEnemy(e.ordinary), ordinary: e.ordinary, hp: e.hp });
  const beaten = state.room.plan ? new Set(state.enemies.filter(e=>e.hp<=0).map(e=>e.id)) : null;
  state.enemies = [...buildEnemies(state.room), ...patrol];
  const deployed = state.waves.list.slice(0,state.waves.next).filter(w=>w.after);
  for(const wave of deployed) state.enemies.push(...waveEnemies(wave,state));
  if(beaten) for(const e of state.enemies) if(beaten.has(e.id)) {
    e.hp=0; e.mode="dead"; e.dropped=true;
  }
  state.waves = buildWaves(state.room);
  state.waves.next = deployed.length;
  restoreVictories(state);
  state.pickups = buildPickups(state.room, state.collected).concat(state.ground.filter(k => k.room === state.room.id));
  state.puddles = [];
  state.fx = [];
  state.projectiles = [];
  state.hazards = [];
  Object.assign(state.player, { dodge: null, dodgeI: 0, guard: guardCapacity(state.player), blocking: false, guardT: 0, guardBroken: 0, guardWait: 0, pushTicks: 0 });
  if(state.player.cloud)state.player.cloud=null;
  state.player.cooldowns = {};
  state.player.queuedAction = null;
  state.player.loadout.fill = capacity(state.player.loadout); // wakes up with a full mug
  state.respawnIn = 0;
}

// Simulation state. Pure data, no DOM, no rendering imports.
// Axes: +x = east, +y = south. Facing is a unit vector and persists when idle.

export const PLAYER_RADIUS = 0.4;
export const PLAYER_SPEED = 6; // world units per second

export function createState(room, propDefs = {}) {
  const { x, y } = room.playerStart;
  return {
    tick: 0,
    room, // static, never mutated by the sim
    // Everything the player collides with: raw boxes, prop footprints and NPC footprints.
    colliders: [...(room.barriers || []), ...(room.obstacles || []), ...buildColliders(room, propDefs), ...buildNpcColliders(room),
      ...(room.targets || []).filter(t=>!t.breakFlag).map((t) => ({ kind: "target", x: t.x, y: t.y, w: 0.8, h: 0.8 }))],
    npcs: room.npcs || [], // static for now (they stand still)
    // Things a swing can hurt: { id, x, y, radius, hp } (training dummies for now; enemies later).
    targets: buildTargets(room),
    // Things Jim can inspect with E: { id, x, y, w, d, dialogue, name?, prompt? } (x, y = south-edge middle, like props).
    interactables: room.interactables || [],
    gates: buildGates(room),
    enemies: buildEnemies(room), // { id, kind, x, y, hp, mode, ... } see enemies.js
    respawnIn: 0,               // ticks until Jim respawns after being defeated
    waves: buildWaves(room),    // later enemy waves, spawned when the field is clear (sim/waves.js)
    hazards: [],                // telegraphed ground hazards from lobbing enemies (sim/hazards.js)
    ground: [], // persistent Backpack drops across all rooms in this save
    pickups: buildPickups(room),// things on the ground: drops and placed pickups (see pickups.js)
    puddles: [],                // stout puddles { x, y, r, ttl }
    projectiles: [],            // beer blast projectiles in flight (sim/projectiles.js)
    fx: [],                     // cosmetic combat effects { type, x, y, age, life } (sim/fx.js)
    collected: new Set(),       // ids of placed pickups already taken (main.js fills this from the story)
    dropSeq: 0,
    events: [],                 // { type: "pickup", ... } for main.js to drain each frame
    triggers: buildTriggers(room, propDefs),
    player: {
      x, y,
      prevX: x, prevY: y, // previous tick position, used for render interpolation
      vx: 0, vy: 0,       // current velocity, units/sec
      facing: { x: 0, y: 1 },
      attack: null,       // { kind, t, facing, hit[] } while swinging (see attacks.js)
      queuedAction: null,
      attackHeld: false,  // for press-edge detection
      rangedHeld: false, splashHeld: false, dodgeHeld: false,
      guard: GUARD.max,   // guard points left (see GUARD in attacks.js)
      blocking: false, guardT: 0, guardBroken: 0, guardWait: 0, // holding block / ticks held / ticks left broken / wait before regen
      pushTicks: 0, pushDir: { x: 0, y: 0 }, // the small shove from a blocked hit
      dodge: null,        // { t, dx, dy } while dashing (see DODGE in attacks.js)
      dodgeI: 0,          // ticks of dodge invulnerability left
      cooldowns: {},      // attack kind -> ticks until it can start again
      loadout: createLoadout(), // mug tier, drink, fill (see loadout.js)
      inventory: createInventory(), // backpack + key items (see inventory.js); the equipped weapon / drink mode are the loadout's mug / drink
      hp: PLAYER_MAX_HP, maxHp: PLAYER_MAX_HP,
      invuln: 0,          // ticks of immunity left after a hit
      knockTicks: 0, knockDir: { x: 0, y: 0 }, // stagger after a hit
      defeated: false, defeatedAt: 0,
      radius: PLAYER_RADIUS,
      speed: PLAYER_SPEED
    }
  };
}
