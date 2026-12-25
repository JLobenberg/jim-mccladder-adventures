import test from "node:test";
import assert from "node:assert/strict";
import { pickTitleArt, TITLE_ART } from "../src/ui/titleArt.js";

test("picks the smallest title picture that is tall enough, else the biggest", () => {
  assert.equal(pickTitleArt(600).height, 720);
  assert.equal(pickTitleArt(1000).height, 1080);
  assert.equal(pickTitleArt(1500).height, 2160);
  assert.equal(pickTitleArt(1210).height, 1440);
  assert.equal(pickTitleArt(9999).height, 2160);
});

test("only versions that exist are considered (just the original today)", () => {
  assert.equal(pickTitleArt(2000, [TITLE_ART[0]]).file, "title-background.png");
  assert.equal(pickTitleArt(1000, [TITLE_ART[0], TITLE_ART[2]]).height, 1440);
});
