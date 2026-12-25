import { test } from "node:test";
import assert from "node:assert/strict";
import { createZoneTracker } from "../src/audio/zones.js";

const NORTH = { track: "road", minX: -5, minY: -5, maxX: 45, maxY: 5 };

test("default track outside any zone, zone track once deep inside", () => {
  const z = createZoneTracker({ defaultTrack: "village", zones: [NORTH], margin: 1 });
  assert.equal(z.update(20, 15), "village");
  assert.equal(z.update(20, 3), "road");
});

test("hysteresis: standing on a boundary does not flip the music", () => {
  const z = createZoneTracker({ defaultTrack: "village", zones: [NORTH], margin: 1 });
  z.update(20, 15);
  assert.equal(z.update(20, 4.5), "village", "inside the edge but not by the margin: not entered yet");
  assert.equal(z.update(20, 3.9), "road", "entered once past the margin");
  assert.equal(z.update(20, 5.5), "road", "just outside the edge: still road (inside the margin band)");
  assert.equal(z.update(20, 5.9), "road");
  assert.equal(z.update(20, 6.1), "village", "left once beyond the margin");
  const seq = [4.9, 5.1, 4.9, 5.1, 4.9, 5.1].map((y) => z.update(20, y));
  assert.ok(new Set(seq).size === 1, "jittering across the edge never changes the track");
});

test("overlapping zones: the first listed wins; no zones means the default", () => {
  const a = { track: "a", minX: 0, minY: 0, maxX: 10, maxY: 10 };
  const b = { track: "b", minX: 0, minY: 0, maxX: 10, maxY: 10 };
  assert.equal(createZoneTracker({ defaultTrack: "d", zones: [a, b], margin: 0 }).update(5, 5), "a");
  assert.equal(createZoneTracker({ defaultTrack: "d" }).update(5, 5), "d");
});
