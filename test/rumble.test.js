import test from "node:test";
import assert from "node:assert/strict";
import { createRumble, RUMBLE } from "../src/input/rumble.js";

const rig = (store = {}) => {
  const calls = [];
  const pad = { connected: true, vibrationActuator: { playEffect: (type, p) => { calls.push([type, p]); return Promise.resolve(); } } };
  const storage = { getItem: (k) => (k in store ? store[k] : null), setItem: (k, v) => { store[k] = v; } };
  return { calls, store, r: createRumble({ getPads: () => [pad], storage }) };
};

test("every effect has valid magnitudes and durations; being hurt is the strongest, a swing the lightest", () => {
  for (const [name, pulses] of Object.entries(RUMBLE)) for (const p of pulses) {
    assert.ok(p.strong >= 0 && p.strong <= 1 && p.weak >= 0 && p.weak <= 1, name);
    assert.ok(p.ms > 0 && p.ms <= 600 && p.at >= 0, name);
  }
  assert.ok(RUMBLE.hurt[0].strong >= RUMBLE.block[0].strong && RUMBLE.block[0].strong > RUMBLE.swing[0].strong);
  assert.ok(RUMBLE.hurt[0].ms > RUMBLE.swing[0].ms);
});

test("play() sends dual-rumble pulses to the pad; a double effect sends two with a delay", () => {
  const { r, calls } = rig();
  assert.equal(r.play("hurt"), true);
  assert.deepEqual(calls[0], ["dual-rumble", { startDelay: 0, duration: 300, strongMagnitude: 1, weakMagnitude: 0.6 }]);
  calls.length = 0; r.play("broke");
  assert.equal(calls.length, 2); assert.equal(calls[1][1].startDelay, 200);
});

test("off means silent, and the choice is remembered", () => {
  const { r, calls, store } = rig();
  assert.equal(r.toggle(), false);
  assert.equal(r.play("hurt"), false); assert.equal(calls.length, 0);
  assert.equal(store["jim-mccladder.vibration"], "0");
  assert.equal(createRumble({ getPads: () => [], storage: { getItem: (k) => store[k] ?? null, setItem() {} } }).enabled, false);
});

test("no pad, no actuator, or an unknown effect: nothing happens and nothing throws", () => {
  assert.equal(createRumble({ getPads: () => [], storage: null }).play("hurt"), false);
  assert.equal(createRumble({ getPads: () => [{ connected: true }], storage: null }).play("hurt"), false);
  assert.equal(rig().r.play("nope"), false);
});

// Regression: effect strips are loaded late; the loader must hand the GPU a fresh canvas, not resize the 1x1 one it first uploaded.
import { readFileSync } from "node:fs";
test("createEffectStrip uploads a fresh canvas when the image arrives late", () => {
  const src = readFileSync(new URL("../src/render/meshes.js", import.meta.url), "utf8");
  assert.match(src, /texture\.dispose\(\); texture\.image = big/);
});
