// Keep one physical press until a simulation tick consumes it. A render frame may run
// zero ticks (high refresh or hitstop) or several (catch-up). Never repeat a held button.
export const padActions = { b: "dodge", x: "attack", rb: "ranged", rt: "splash" };
export function createActionInput() {
  let pending = null, movement = null;
  return {
    move(direction) {
      movement = { moveX: direction.moveX, moveY: direction.moveY };
    },
    press(action, direction, traits = {}) {
      pending = { ...traits, action, moveX: direction.moveX, moveY: direction.moveY };
    },
    samplePad(pad) {
      if (pad.presses.some(key => ["left", "right", "up", "down"].includes(key))) this.move(pad.intent);
      for (const key of Object.keys(padActions)) {
        if (pad.presses.includes(key)) {
          this.press(padActions[key], pad.intent);
          break;
        }
      }
    },
    consume(held) {
      const press = pending;
      // A brief directional tap still gets one step, unless a held direction supersedes it.
      const direction = held.moveX || held.moveY ? null : movement;
      pending = movement = null;
      return { ...held, ...direction, press };
    },
    clear() { pending = movement = null; }
  };
}
