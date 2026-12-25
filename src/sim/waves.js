// Waves: groups of enemies that arrive after the field is cleared. Pure sim, data-driven from the room:
//   enemies: [...]   the first wave, standing there from the start
//   waves:   [ { id: "w2", enemies: [ { id, kind, x, y }, ... ] }, ... ]   each spawns once nothing is left alive
// The room is "cleared" when every wave has arrived and every enemy is down. A short pause (WAVE_DELAY)
// separates waves so there is a breath and a banner; main.js shows it from the `wave` event.
import { buildEnemies } from "./enemies.js";
import { addFx } from "./fx.js";

export const WAVE_DELAY = 90; // ticks (1.5 s) after the last enemy falls before the next wave arrives

export const buildWaves = (room) => ({ list: room.waves || [], next: 0, wait: 0 });

// Enemies still to arrive + those alive.
export const alive = (state) => state.enemies.some((e) => e.hp > 0);
export const wavesCleared = (state) => !alive(state) && state.waves.next >= state.waves.list.length && state.enemies.length > 0;

// Optional paired formations. Use the farther clear end for a rush, but
// keep the initial posts on load unless the saved party would overlap.
export function waveEnemies(group, state, rush = false) {
  const enemies = buildEnemies(group);
  if (!group.reservePosts) return enemies;
  const party = [state.player, ...(state.party || [])];
  const space = posts => Math.min(...posts.flatMap(([x,y]) =>
    party.map(p => Math.hypot(x-p.x,y-p.y))));
  const gap = space(enemies.map(e => [e.x,e.y]));
  if ((rush || gap < 3) && space(group.reservePosts) > gap) {
    enemies.forEach((e,i) => {
      const [x,y] = group.reservePosts[i];
      Object.assign(e,{x,y,prevX:x,prevY:y});
    });
  }
  return enemies;
}

export function stepWaves(state) {
  const w = state.waves;
  if (!w.list.length || w.next >= w.list.length || state.player.defeated) return;
  const wave = w.list[w.next];
  // A shared map can contain unrelated patrols. Only the named guards
  // hold up a local wave. Ordinary room-wide battles keep their old rule.
  if (wave.after ? state.enemies.some(e=>wave.after.includes(e.id) && e.hp>0) : alive(state)) return;
  if (!w.wait && wave.warning) state.events.push({type:"mechanism",message:wave.warning});
  if (w.wait < WAVE_DELAY) { w.wait += 1; return; }
  w.next += 1; w.wait = 0;
  for (const enemy of waveEnemies(wave,state,true)) {
    state.enemies.push(enemy);
    addFx(state, "splash", enemy.x, enemy.y);
  }
  state.events.push({ type: "wave", n: w.next + 1, total: w.list.length + 1 });
}
