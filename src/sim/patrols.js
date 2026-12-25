// Only these opt-in groups cycle. Named encounters, waves and bosses keep
// their existing story triggers and never enter the ordinary spawn pool.
import { buildEnemy, ENEMIES } from "./enemies.js";
import { resolveCircleAabb } from "./collision.js";

const visitKey = room => "patrol_" + room.id;

// Called on the destination's copy of the story, before committing travel.
// Neither recording map discoveries nor loading a slot advances the rotation.
export function enterPatrolArea(from, room, story) {
  const group = room?.ordinary;
  if (!group || from.id === room.id || !story.matches(group.when)) return;
  const key = visitKey(room);
  const previous = story.get(key);
  const index = Number.isInteger(previous) && previous >= 0 ? previous % group.posts.length : 0;
  story.apply({ [key]: index + 1 });
}

function safePost(state, post, kind) {
  const { room, player } = state;
  const { x, y } = post;
  const { radius, sight } = ENEMIES[kind];
  const near = (p, distance) => Math.hypot(x - p.x, y - p.y) < distance;
  const { minX, minY, maxX, maxY } = room.bounds;
  if (x < minX + radius || x > maxX - radius || y < minY + radius || y > maxY - radius) return false;
  if ([player, room.playerStart, ...Object.values(room.spawns), ...room.exits].some(p => near(p, sight + 1.5))) return false;
  if (room.interactables.some(p => near(p, sight + 1)) || room.pickups?.some(p => near(p, 4))) return false;
  if (room.enemies.some(e => near(e, 3))) return false;
  // Reserve even open gates, sign prompts and the whole footprint of each cue.
  return ![...state.colliders, ...state.gates, ...(room.cues || [])]
    .some(box => resolveCircleAabb({ x, y }, radius + .4, box));
}

export function restorePatrol(state, { story, enemies }) {
  const flags = story?.flags;
  const { room } = state;
  const group = room.ordinary;
  const visit = flags?.[visitKey(room)];
  // Pre-patrol saves stay as they were until the next actual crossing.
  if (!group || !Number.isInteger(visit) || visit < 1 || visit > group.posts.length) return;
  if (Object.entries(group.when).some(([key, value]) => flags[key] !== value)) return;
  const { posts, members } = group;
  // Prefer the authored default if a changed collider or saved player blocks
  // this visit's post. Omit the patrol if there is no safe formation.
  for (const formation of new Set([posts[visit - 1], ...posts])) {
    const specs = formation.map(([x, y], i) => ({ ...members[i], x, y }));
    if (!specs.every((s, i) => safePost(state, s, s.kind) &&
        specs.slice(0, i).every(other => Math.hypot(s.x - other.x, s.y - other.y) >= 1.5))) continue;
    for (const spec of specs) state.enemies.push({ ...buildEnemy(spec), ordinary: spec });
    return;
  }
  // A later save away from the blocked posts must retain earlier defeats.
  state.absentPatrolHP = Object.fromEntries(members.filter(m => Object.hasOwn(enemies, m.id))
    .map(m => [m.id, enemies[m.id]]));
}
