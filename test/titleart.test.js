import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { titleLayout } from "../src/ui/titleArt.js";

test("the title fills the viewport with the cover at its native aspect", () => {
  const art = readFileSync("assets/ui/lost-roads-expanse.webp");
  // VP8 WebP frame header: preserve the landscape aspect without stretch.
  assert.equal(art.toString("ascii", 0, 4), "RIFF");
  assert.equal(art.toString("ascii", 8, 16), "WEBPVP8 ");
  assert.deepEqual([art.readUInt16LE(26) & 0x3fff, art.readUInt16LE(28) & 0x3fff], [1672, 941]);
  // The previous title painting remains available as a backup.
  assert.ok(readFileSync("assets/ui/lost-roads-cover.png").length > 0);
  const html = readFileSync("game.html", "utf8");
  assert.match(html, /lost-roads-expanse\.webp"\) center \/ cover/);
  assert.doesNotMatch(html, /--painting-height|filter: blur\(/);
  assert.match(html, /lost-roads-expanse\.webp"\) center top \/ 100% auto/);
});

test("the six-row menu fits beside Melvin or in portrait", () => {
  for (const [w,h] of [[1366,768],[1920,1080],[2560,1440],[1024,768],[844,390],[390,844],[2560,1080],[320,320]]) {
    const {scale, top, left} = titleLayout(w,h);
    const right = left + 110 * scale;
    assert.ok(top + 220 * scale <= h && left >= 0 && right <= w);
    if (w > h) assert.ok(right <= w * .32);
    else assert.ok(top >= w * 941 / 1672);
  }
});
