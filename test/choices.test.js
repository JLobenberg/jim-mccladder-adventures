import { createDialogueInput } from "../src/input/dialogue.js";
import test from "node:test";
import assert from "node:assert/strict";
import { createDialogue } from "../src/dialogue/dialogue.js";
import { createStory } from "../src/story/story.js";
import { checkDialogue } from "../tools/check-assets.mjs";

const flags = () => ({ reads: new Set(), writes: new Set() });
// Opens `lines` as the only conversation and types the current line out.
function talk(lines, { set, story = createStory(), paginate = null } = {}) {
  const d = createDialogue({ conversations: { c: { lines, ...(set ? { set } : {}) } }, story, paginate });
  d.open("c", "Npc");
  d.update(60);
  return { d, story };
}
const menu = [
  { text: "Yes", set: { said_yes: true } },
  { text: "Why?", lines: ["Because."], again: true },
  { text: "Bye", lines: ["Fine."], end: true }
];
const texts = (d) => d.view().choices.options;

test("a menu appears only after its prompt has typed out", () => {
  const d = createDialogue({ conversations: { c: { lines: [{ text: "Pick one.", choices: menu }] } } });
  d.open("c", "Npc");
  assert.equal(d.view().choices, null);
  assert.equal(d.choosing, false);
  d.update(60);
  assert.deepEqual(texts(d), ["Yes", "Why?", "Bye"]);
  assert.equal(d.view().choices.selected, 0);
  assert.equal(d.view().hasMore, false, "no continue arrow while choosing");
  assert.equal(d.choosing, true);
});

test("moveChoice wraps; chooseIndex ignores bad indexes", () => {
  const { d } = talk([{ text: "Pick.", choices: menu }]);
  d.moveChoice(-1);
  assert.equal(d.view().choices.selected, 2);
  d.moveChoice(1);
  assert.equal(d.view().choices.selected, 0);
  assert.equal(d.chooseIndex(7), "idle");
  assert.equal(d.chooseIndex(-1), "idle");
  assert.equal(d.isOpen, true);
});

test("advance on a menu picks the selected option; its set applies at once", () => {
  const { d, story } = talk([{ text: "Pick.", choices: menu }, "After."]);
  assert.equal(d.advance(), "chose");
  assert.equal(story.get("said_yes"), true, "option set is immediate, not deferred");
  assert.equal(d.view().text, "");
  d.update(60);
  assert.equal(d.view().text, "After.");
});

test("an option with lines plays them, then continues with the rest", () => {
  const { d } = talk([{ text: "Pick.", choices: [{ text: "A", lines: ["Answer A."] }, { text: "B" }] }, "Then this."]);
  d.advance();
  d.update(60);
  assert.equal(d.view().text, "Answer A.");
  assert.equal(d.advance(), "next");
  d.update(60);
  assert.equal(d.view().text, "Then this.");
});

test("'again' answers, then shows the same menu again without retyping it", () => {
  const { d } = talk([{ text: "Pick.", choices: menu }]);
  d.moveChoice(1);
  assert.equal(d.advance(), "chose");
  d.update(60);
  assert.equal(d.view().text, "Because.");
  assert.equal(d.advance(), "next");
  const v = d.view();
  assert.equal(v.text, "Pick.");
  assert.equal(v.complete, true, "re-shown menu is instant");
  assert.deepEqual(v.choices.options, ["Yes", "Why?", "Bye"]);
  assert.equal(v.choices.selected, 0, "selection resets");
});

test("'end' answers and then closes, skipping the rest, and still applies the conversation's set", () => {
  const { d, story } = talk([{ text: "Pick.", choices: menu }, "Never shown."], { set: { done: true } });
  d.chooseIndex(2);
  d.update(60);
  assert.equal(d.view().text, "Fine.");
  assert.equal(d.advance(), "closed");
  assert.equal(d.isOpen, false);
  assert.equal(story.get("done"), true);
});

test("choosing the last node's option with no lines closes the conversation", () => {
  const { d } = talk([{ text: "Pick.", choices: [{ text: "A" }, { text: "B" }] }]);
  assert.equal(d.chooseIndex(1), "closed");
  assert.equal(d.isOpen, false);
});

test("options hide when their `when` fails; a menu with none visible is just a line", () => {
  const story = createStory();
  const lines = [{ text: "Pick.", choices: [{ text: "Secret", when: { know: true } }, { text: "Open" }] }];
  let r = talk(lines, { story });
  assert.deepEqual(texts(r.d), ["Open"]);
  story.apply({ know: true });
  r = talk(lines, { story });
  assert.deepEqual(texts(r.d), ["Secret", "Open"]);
  const none = talk([{ text: "Hmm.", choices: [{ text: "X", when: { nope: true } }] }, "Next."]);
  assert.equal(none.d.view().choices, null);
  assert.equal(none.d.choosing, false);
  assert.equal(none.d.advance(), "next");
});

test("a choices node without text hangs the menu on the previous line", () => {
  const { d } = talk(["Hello there.", { choices: [{ text: "Hi" }, { text: "Go away" }] }]);
  const v = d.view();
  assert.equal(v.text, "Hello there.");
  assert.equal(v.speaker, "Npc");
  assert.deepEqual(v.choices.options, ["Hi", "Go away"]);
  assert.equal(v.total, 1);
});

test("a paginated prompt shows the menu only on its last page", () => {
  const paginate = (t) => t.split("|");
  const { d } = talk([{ text: "one|two", choices: [{ text: "A" }, { text: "B" }] }], { paginate });
  assert.equal(d.view().text, "one");
  assert.equal(d.view().choices, null);
  assert.equal(d.advance(), "next");
  d.update(60);
  assert.equal(d.view().text, "two");
  assert.deepEqual(texts(d), ["A", "B"]);
});

test("option lines are paginated too", () => {
  const paginate = (t) => t.split("|");
  const { d } = talk([{ text: "Pick.", choices: [{ text: "A", lines: ["p1|p2"] }, { text: "B" }] }], { paginate });
  d.advance();
  d.update(60);
  assert.equal(d.view().text, "p1");
  d.advance();
  d.update(60);
  assert.equal(d.view().text, "p2");
});

test("skipping typing does not choose; the menu keys do nothing while text is typing", () => {
  const d = createDialogue({ conversations: { c: { lines: [{ text: "Pick.", choices: menu }] } } });
  d.open("c");
  d.moveChoice(1);
  assert.equal(d.chooseIndex(0), "idle");
  assert.equal(d.advance(), "typed");
  assert.equal(d.choosing, true);
});

test("a conversation closed mid-menu drops its choice state", () => {
  const { d } = talk([{ text: "Pick.", choices: menu }]);
  d.close();
  assert.equal(d.choosing, false);
  assert.deepEqual(d.view(), { open: false });
});

// ---- asset checker --------------------------------------------------------
const check = (lines, f = flags()) => checkDialogue({ conversations: { c: { lines } } }, f);

test("checker accepts a valid menu and records flag reads and writes", () => {
  const f = flags();
  const errors = check([{ text: "Hi.", choices: [{ text: "A", set: { a: true } }, { text: "B", when: { a: true }, lines: ["Ok."], end: true }, { text: "C" }] }], f);
  assert.deepEqual(errors, []);
  assert.ok(f.writes.has("a") && f.reads.has("a"));
});

test("checker rejects bad menus", () => {
  const bad = (lines, re) => assert.match(check(lines).join("\n"), re);
  bad([{ text: "Hi.", choices: [{ text: "Only" }] }], /2-4 options/);
  bad([{ text: "Hi.", choices: [1, 2, 3, 4, 5].map((n) => ({ text: `o${n}` })) }], /2-4 options/);
  bad([{ text: "Hi.", choices: [{ text: "A", again: true, end: true, lines: ["x"] }, { text: "B" }] }], /can't be combined/);
  bad([{ text: "Hi.", choices: [{ text: "A", again: true }, { text: "B" }] }], /again/);
  bad([{ text: "Hi.", choices: [{ text: "x".repeat(41) }, { text: "B" }] }], /40/);
  bad([{ text: "Hi.", choices: [{ text: "A", when: { a: true } }, { text: "B", when: { a: true } }] }], /no "when"/);
  bad([{ choices: [{ text: "A" }, { text: "B" }] }], /needs a line before/);
  bad([{ text: "Hi.", choices: [{ text: "A", set: { Bad: true } }, { text: "B" }] }], /flag name/);
  bad([{ text: "Hi.", choices: [{ text: "A", lines: [] }, { text: "B" }] }], /non-empty/);
});

// ---- the real placeholder conversations -----------------------------------
import { readFileSync } from "node:fs";
const real = JSON.parse(readFileSync("assets/dialogue/dialogue.json", "utf8")).conversations;
function playTo(d, predicate) { // advance until the predicate holds (a menu showing, or closed)
  for (let i = 0; i < 40 && d.isOpen; i += 1) { d.update(60); if (predicate()) return true; d.advance(); }
  return predicate();
}

test("Melvin's first visit ends in a hub: ask questions, then accept the quest", () => {
  const story = createStory();
  const d = createDialogue({ conversations: real, story });
  assert.ok(d.open("melvin-greeting", "Melvin"));
  assert.ok(playTo(d, () => d.choosing));
  assert.equal(texts(d).length, 3);
  d.chooseIndex(1); d.update(60);
  assert.match(d.view().text, /wall/);
  d.advance();                                   // back to the same menu
  assert.equal(d.choosing, true);
  assert.equal(story.get("q_ledger_started"), false, "the quest starts only when the talk is over");
  assert.equal(d.chooseIndex(0), "closed");
  assert.equal(story.get("q_ledger_started"), true);
});

test("Mr. Farty Pants: demanding real payment sets a flag the later variant reads", () => {
  const story = createStory();
  story.apply({ met_farty: true, q_fence_checked: true });
  const d = createDialogue({ conversations: real, story });
  assert.ok(d.open("mr-farty-pants-greeting", "Mr. Farty Pants"));
  assert.ok(playTo(d, () => d.choosing));
  d.chooseIndex(1);
  assert.equal(story.get("farty_haggled"), true);
  d.update(60); d.advance();
  assert.equal(d.isOpen, false);
  assert.equal(story.get("q_farty_paid"), true);
  d.open("mr-farty-pants-greeting", "Mr. Farty Pants"); d.update(60);
  assert.match(d.view().text, /coupon/);
});

test("a burst can reveal and advance pages freely but cannot accept an unseen or default answer", () => {
  let time = 0;
  const input = createDialogueInput(() => time);
  const story = createStory();
  const d = createDialogue({ story, conversations: {
    c: { lines: ["First", "Second", {text:"Choose", choices:menu}], set:{ payouts:{add:1} } }
  } });
  const press = () => input.confirm(d.choosing, false) ? d.advance() : "blocked";
  d.open("c");
  for (const expected of ["typed","next","typed","next","typed"]) assert.equal(press(), expected);
  time += 500;
  assert.equal(press(), "blocked", "the menu has not been drawn yet");
  input.rendered(d.view().choices);
  for (let i = 0; i < 15; i++) {
    time += 70;
    assert.equal(press(), "blocked");
  }
  assert.equal(story.get("said_yes"), false);
  d.moveChoice(1);
  input.move();
  assert.equal(press(), "chose");
  assert.equal(press(), "typed");
  assert.equal(press(), "next");
  input.rendered(d.view().choices);
  assert.equal(press(), "blocked", "the returning prompt requires another decision");
  time += 300;
  assert.equal(press(), "closed");
  assert.equal(story.get("said_yes"), true);
  assert.equal(story.get("payouts"), 1);
  input.closed();
  assert.equal(input.allowWorldPress(), false);
  assert.equal(input.allowWorldPress(true), true, "A did not close with the dodge key");
  time += 300;
  assert.equal(input.allowWorldPress(), true);
});

test("visible touch and numbered choices are explicit, and closing with Space cannot dash on a burst", () => {
  let time = 0;
  const input = createDialogueInput(() => time);
  assert.ok(input.confirm(false, false));
  assert.ok(!input.confirm(true, true));
  input.rendered({options:["One","Two"]});
  assert.ok(input.confirm(true, true));
  input.closed(true);
  for (let i = 0; i < 8; i++) {
    time += 80;
    assert.ok(!input.allowWorldPress(true));
  }
  time += 300;
  assert.ok(input.allowWorldPress(true));
});

test("read choices survive saves, filtering and pagination without crossing NPCs", () => {
  const story = createStory();
  const c = {lines:[{text:"Ask?",choices:[{text:"Other",when:{done:false}},
    {text:"Why?",set:{done:true},lines:["Because."],again:true}]}]};
  const start = (id, state, paginate) => {
    const d = createDialogue({story:state, conversations:{first:c, second:c}, paginate});
    d.open(id,"Keeper"); d.update(60);
    return d;
  };
  let d = start("first",story);
  d.moveChoice(1);
  assert.deepEqual(d.view().choices.read,[false,false]);
  d.advance();
  d.update(60); d.advance();
  assert.deepEqual(d.view().choices.read,[true]);
  const restored = createStory();
  restored.load(JSON.parse(JSON.stringify(story.toJSON())));
  d = start("first",restored, text => text==="Ask?" ? ["Ask","?"] : [text]);
  d.advance(); d.update(60);
  assert.deepEqual(d.view().choices.read,[true]);
  assert.equal(d.chooseIndex(0),"chose");
  d.update(60);
  assert.equal(d.view().text,"Because.");
  assert.deepEqual(start("second",restored).view().choices.read,[false]);
});

test("changing the list of Jake's available topics keeps read state on the right topic", () => {
  const conv = {choiceScope:"topics",lines:[{text:"Jake",choices:[{text:"Opinion"},{text:"Who?"}]}]};
  const d = createDialogue({story:createStory(), conversations:{scene:conv}});
  d.open("scene"); d.update(60); d.chooseIndex(1);
  conv.lines[0].choices.shift();
  d.open("scene"); d.update(60);
  assert.deepEqual(d.view().choices.read,[true]);
  conv.choiceScope="elsewhere";
  d.open("scene"); d.update(60);
  assert.deepEqual(d.view().choices.read,[false]);
});
