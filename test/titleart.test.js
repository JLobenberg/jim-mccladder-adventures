import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { titleLayout } from "../src/ui/titleArt.js";

test("the title contains the entire widescreen cover at its native aspect", () => {
  const art = readFileSync("assets/ui/lost-roads-cover.png");
  assert.deepEqual([art.readUInt32BE(16), art.readUInt32BE(20)], [1672, 941]);
  const html = readFileSync("game.html", "utf8");
  assert.match(html, /lost-roads-cover\.png"\) right center \/ contain/);
  assert.doesNotMatch(html, /--title-art-size/);
});

test("the six-row menu fits beside Melvin or below the painting", () => {
  for (const [w,h] of [[1366,768],[1920,1080],[2560,1440],[1024,768],[844,390],[390,844],[2560,1080],[320,320]]) {
    const {scale, top, left} = titleLayout(w,h);
    const right = left + 110 * scale;
    assert.ok(top + 220 * scale <= h && left >= 0 && right <= w);
    if (w > h) assert.ok(right <= w * .32);
    else assert.ok(top >= w * 941 / 1672);
  }
});
