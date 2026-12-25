// Fixed-timestep accumulator. Pure: no timers, no DOM. The caller supplies
// real frame durations, so this is also usable (and testable) in Node.

const EPS = 1e-9;

export function createAccumulator({ dt = 1 / 60, maxFrame = 0.25 } = {}) {
  let acc = 0;
  return {
    dt,
    // Feed in the real seconds since the last frame and a step function.
    // Runs zero or more fixed steps and returns alpha in [0, 1]: how far the
    // render moment is between the previous tick and the next one.
    advance(frameSeconds, stepFn) {
      // Clamp so a background tab or long pause can't trigger a huge catch-up.
      acc += Math.min(Math.max(frameSeconds, 0), maxFrame);
      while (acc >= dt - EPS) {
        stepFn(dt);
        acc -= dt;
      }
      return Math.min(Math.max(acc / dt, 0), 1);
    }
  };
}
