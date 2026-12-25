import { test } from "node:test";
import assert from "node:assert/strict";
import { createStory, fillText } from "../src/story/story.js";
import { createDialogue, resolveConversation } from "../src/dialogue/dialogue.js";

test("unset flags read as false/0; conditions: booleans, numbers, comparisons", () => {
  const s = createStory();
  assert.equal(s.matches({ a: false }), true);
  assert.equal(s.matches({ a: true }), false);
  s.apply({ a: true, n: 3 });
  assert.equal(s.matches({ a: true, n: 3 }), true);
  assert.equal(s.matches({ n: { ">=": 3 } }), true);
  assert.equal(s.matches({ n: { ">": 3 } }), false);
  assert.equal(s.matches({ n: { "<": 4 } }), true);
  assert.equal(s.matches({ missing: { ">=": 1 } }), false, "an unset counter is 0");
  assert.equal(s.matches({}), true);
  assert.equal(s.matches(undefined), true);
  assert.throws(() => s.matches({ n: { "~": 1 } }), /unknown operator/);
});

test("effects: set, clear, add (from nothing), and the version bumps on change", () => {
  const s = createStory();
  const v0 = s.version;
  s.apply({ n: { add: 1 } }); s.apply({ n: { add: 2 } });
  assert.equal(s.get("n"), 3);
  s.apply({ f: true }); s.apply({ f: false });
  assert.equal(s.get("f"), false);
  assert.ok(s.version > v0);
  assert.throws(() => s.apply({ n: { plus: 1 } }), /add: number/);
});

test("fillText fills {flag} placeholders", () => {
  const s = createStory({ clues: 2 });
  assert.equal(fillText("Clues {clues}/3, spare {nothing}", s), "Clues 2/3, spare 0");
});

test("variants: the first whose condition holds plays; effects apply only at the end", () => {
  const conv = { variants: [
    { when: { done: true }, lines: ["after"] },
    { when: { seen: false }, set: { seen: true }, lines: ["first", "second"] },
    { lines: ["again"] }
  ] };
  const story = createStory();
  const d = createDialogue({ conversations: { c: conv }, story, charsPerSecond: 1000 });
  d.open("c"); d.update(1);
  assert.equal(d.view().text, "first");
  assert.equal(story.get("seen"), false, "not set yet");
  d.advance(); d.advance(); d.update(1); d.advance();
  assert.equal(d.isOpen, false);
  assert.equal(story.get("seen"), true);
  d.open("c"); d.update(1);
  assert.equal(d.view().text, "again");
  story.apply({ done: true });
  d.close(); d.open("c"); d.update(1);
  assert.equal(d.view().text, "after");
});

test("cycle rotates by visit count; open() reports false when nothing applies", () => {
  const story = createStory();
  const conv = { variants: [{ cycle: [["one"], ["two"]] }] };
  const d = createDialogue({ conversations: { c: conv, x: { variants: [{ when: { never: true }, lines: ["no"] }] } }, story, charsPerSecond: 1000 });
  const heard = [];
  for (let i = 0; i < 3; i++) { d.open("c"); d.update(1); heard.push(d.view().text); d.close(); }
  assert.deepEqual(heard, ["one", "two", "one"]);
  assert.equal(d.open("x"), false);
  assert.equal(d.isOpen, false);
  assert.equal(resolveConversation({ lines: ["plain"] }).lines[0], "plain", "plain conversations still work");
});
