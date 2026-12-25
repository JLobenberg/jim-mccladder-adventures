// Controller vibration (presentation only; the sim never knows). Uses the Gamepad API's dual-rumble actuator, so it works
// on an Xbox pad in Chrome / Edge and does nothing where the browser or pad has no vibration. `getPads` is injectable for tests.
// Each effect is a list of pulses: { at (ms from now), ms, strong (low-frequency motor, the heavy thump), weak (high-frequency, the buzz) }.
export const RUMBLE = {
  swing:  [{ at: 0, ms: 70,  strong: 0.15, weak: 0.35 }],                              // the tankard whoosh: a light buzz
  spill:  [{ at: 0, ms: 60,  strong: 0.0,  weak: 0.3 }],                               // the beer launches: a lighter buzz still
  splash: [{ at: 0, ms: 180, strong: 0.55, weak: 0.4 }],                               // foam splash: a wide, heavy swell
  hit:    [{ at: 0, ms: 90,  strong: 0.55, weak: 0.3 }],                               // you landed one: a solid thunk
  kill:   [{ at: 0, ms: 130, strong: 0.8,  weak: 0.5 }],                               // an enemy goes down: a bigger thunk
  block:  [{ at: 0, ms: 110, strong: 0.7,  weak: 0.7 }],                               // the mug takes a hit: a sharp jolt
  broke:  [{ at: 0, ms: 150, strong: 1.0,  weak: 0.8 }, { at: 200, ms: 250, strong: 0.7, weak: 0.3 }], // guard shattered: a hard double hit
  hurt:   [{ at: 0, ms: 300, strong: 1.0,  weak: 0.6 }],                               // Jim is hurt: the strongest, longest
  dodge:  [{ at: 0, ms: 50,  strong: 0.0,  weak: 0.25 }]                               // a quick whisper
};

const KEY = "jim-mccladder.vibration";

export function createRumble({
  getPads = () => (typeof navigator !== "undefined" && navigator.getGamepads ? navigator.getGamepads() : []),
  storage = (() => { try { return window.localStorage; } catch { return null; } })()
} = {}) {
  let enabled = storage ? storage.getItem(KEY) !== "0" : true;
  const actuator = () => {
    const pad = Array.from(getPads() || []).find((p) => p && p.connected !== false);
    return pad && (pad.vibrationActuator || null);
  };
  return {
    play(name) {
      const pulses = RUMBLE[name];
      if (!enabled || !pulses) return false;
      const a = actuator();
      if (!a || typeof a.playEffect !== "function") return false;
      for (const p of pulses) {
        const r = a.playEffect("dual-rumble", { startDelay: p.at, duration: p.ms, strongMagnitude: p.strong, weakMagnitude: p.weak });
        if (r && r.catch) r.catch(() => {}); // a pad that refuses is not an error
      }
      return true;
    },
    setEnabled(v) { enabled = !!v; if (storage) storage.setItem(KEY, enabled ? "1" : "0"); },
    toggle() { this.setEnabled(!enabled); return enabled; },
    get enabled() { return enabled; }
  };
}
