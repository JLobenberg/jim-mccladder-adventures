// Tests for tools/check-assets.mjs and the real art in assets/.
import { test } from "node:test";
import assert from "node:assert/strict";
import { encodePng, decodePng } from "../tools/png.mjs";
import { checkSheet, checkProp, checkAssets, countPartialAlpha } from "../tools/check-assets.mjs";

const SPEC = { frameW: 4, frameH: 4, cols: 2, rows: 2 };

// Build a decoded-image fixture: every frame has an opaque block; tweak with `edit`.
function sheet({ w = 8, h = 8, edit } = {}) {
  const data = Buffer.alloc(w * h * 4);
  const set = (x, y, a = 255) => { const i = (y * w + x) * 4; data[i] = 200; data[i + 1] = 50; data[i + 2] = 50; data[i + 3] = a; };
  for (const [fx, fy] of [[0, 0], [4, 0], [0, 4], [4, 4]]) {
    for (let y = 1; y < 4; y++) for (let x = 1; x < 3; x++) set(fx + x, fy + y); // block touching the frame bottom
  }
  if (edit) edit(set, data);
  return { width: w, height: h, data };
}

test("PNG encode/decode round-trips", () => {
  const png = sheet();
  const back = decodePng(encodePng(png.width, png.height, png.data));
  assert.equal(back.width, 8);
  assert.deepEqual(back.data, png.data);
});

test("a good sheet passes with no errors or warnings", () => {
  assert.deepEqual(checkSheet(sheet(), SPEC, "ok"), { errors: [], warnings: [] });
});

test("wrong image size is rejected", () => {
  const { errors } = checkSheet(sheet({ w: 12, h: 8 }), SPEC, "bad");
  assert.match(errors[0], /expected 8x8/);
});

test("partially transparent pixels are rejected", () => {
  const png = sheet({ edit: (set) => set(0, 0, 128) });
  assert.equal(countPartialAlpha(png), 1);
  assert.match(checkSheet(png, SPEC, "bad").errors.join("\n"), /partially transparent/);
});

test("an empty frame is rejected", () => {
  const png = sheet({ edit: (set, data) => { for (let y = 4; y < 8; y++) for (let x = 4; x < 8; x++) data[(y * 8 + x) * 4 + 3] = 0; } });
  assert.match(checkSheet(png, SPEC, "bad").errors.join("\n"), /empty/);
});

test("feet floating more than 1px, or at varying heights, are errors", () => {
  const lifted = sheet({ edit: (set, data) => { for (let y = 3; y < 4; y++) for (let x = 0; x < 8; x++) { data[(y * 8 + x) * 4 + 3] = 0; data[((y + 4) * 8 + x) * 4 + 3] = 0; } } });
  // every frame now has its bottom row removed -> uniform 1px gap -> warning only
  const r = checkSheet(lifted, SPEC, "lift");
  assert.equal(r.errors.length, 0);
  assert.match(r.warnings.join("\n"), /1 px above/);

  const varying = sheet({ edit: (set, data) => { for (let x = 0; x < 4; x++) data[(3 * 8 + x) * 4 + 3] = 0; } }); // only frame (0,0) lifted
  assert.match(checkSheet(varying, SPEC, "var").errors.join("\n"), /varies between frames/);
});

test("prop anchor and footprint rules", () => {
  const png = sheet(); // 8x8, opaque pixels touch the bottom of each frame but check bottom edge of whole image
  const good = { size: [8, 8], anchor: [4, 8], footprint: { w: 1, d: 0.5 }, blocks: true };
  assert.deepEqual(checkProp(png, good, "p"), []);
  assert.match(checkProp(png, { ...good, anchor: [0, 0] }, "p").join("\n"), /anchor must be bottom-centre/);
  assert.match(checkProp(png, { ...good, footprint: { w: 0, d: 1 } }, "p").join("\n"), /footprint/);
  assert.match(checkProp(png, { ...good, size: [16, 16] }, "p").join("\n"), /manifest size/);
});

test("the real art in assets/ passes the checker", () => {
  const { errors, checked } = checkAssets(".");
  assert.deepEqual(errors, []);
  assert.ok(checked.length >= 3, "expected the three character sheets to be checked");
});
