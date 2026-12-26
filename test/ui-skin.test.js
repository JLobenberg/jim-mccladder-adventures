import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { skinVars, isSkinned, textBox } from "../src/ui/skin.js";
import { paginate, wrapLines } from "../src/ui/paginate.js";
import { indexPortraits } from "../src/ui/portraits.js";
import { createDialogue, expandPages } from "../src/dialogue/dialogue.js";
import { checkDialogueUi } from "../tools/check-assets.mjs";

const ui = JSON.parse(readFileSync("assets/ui/dialogue-ui.json", "utf8"));
const url = (f) => `http://x/${f}`;
const m5 = (s) => [...s].length * 5; // fake measure: 5 px per character

test("skinVars maps the art manifest to CSS variables", () => {
  const v = skinVars(ui, url);
  assert.equal(v["--frame-img"], 'url("http://x/dialogue-frame.png")');
  assert.deepEqual([v["--frame-w"], v["--frame-h"], v["--tx"], v["--ty"], v["--tw"], v["--th"]], ["304", "80", "15", "15", "274", "50"]);
  assert.deepEqual([v["--np-x"], v["--np-y"]], ["12.5", "-15"]);
  assert.deepEqual(["font-px", "line-px", "np-w", "np-h", "portrait-w", "portrait-h", "face-w", "face-h"]
    .map(key => Number(v["--" + key])), [12.5, 16.25, 150, 22.5, 52.5, 52.5, 40, 40]);
  for (const portrait of [false, true]) {
    const prefix = portrait ? "--portrait-" : "--";
    const box = textBox(ui, portrait);
    assert.equal(box.width, Number(v[prefix + "tw"]));
    assert.equal(Number(v[prefix + "tx"]) + box.width, Number(v["--frame-w"]) - 15);
    assert.ok(box.maxLines * v["--line-px"] <= v[prefix + "th"]);
    assert.ok(+v[prefix + "ty"] + +v[prefix + "th"] + 1 <= +v["--ind-y"]);
    assert.ok(+v["--ind-y"] + +v["--icon-h"] <= +v["--frame-h"] - 5);
  }
  assert.equal(v["--text-color"], "#fff1c7");
  assert.equal(v["--cont-ms"], "350");
  assert.equal(v["--end-cell"], "2");
  assert.ok(isSkinned(v));
  assert.deepEqual(skinVars(null, url), {}, "no manifest -> plain built-in look");
});
test("textBox: 274 px wide, 3 lines of 16.25 px fit in 50 px", () => {
  assert.deepEqual(textBox(ui), { width: 274, maxLines: 3 });
});

test("wrapping keeps every word, breaks on width, and honours explicit newlines", () => {
  assert.deepEqual(wrapLines("aaa bbb ccc", m5, 35), ["aaa bbb", "ccc"]);
  assert.deepEqual(wrapLines("a\nb", m5, 100), ["a", "b"]);
  assert.deepEqual(wrapLines("abcdefghij", m5, 20), ["abcd", "efgh", "ij"], "overlong word is split, not cut off");
});
test("pagination: at most maxLines per page, nothing lost, never empty", () => {
  const words = Array.from({ length: 30 }, (_, i) => `w${i}`).join(" ");
  const pages = paginate(words, m5, 60, 2);
  assert.ok(pages.every((p) => p.split("\n").length <= 2));
  assert.ok(pages.length > 1);
  assert.equal(pages.join(" ").replace(/\n/g, " ").split(" ").join(" "), words);
  assert.deepEqual(paginate("", m5, 60, 2), [""]);
});

test("dialogue with a paginator: long lines become pages that advance like lines", () => {
  const long = Array.from({ length: 20 }, () => "word").join(" ");
  const d = createDialogue({ conversations: { c: { lines: [long, "short"] } }, charsPerSecond: 1000, paginate: (t) => paginate(t, m5, 100, 2) });
  d.open("c", "N");
  const pages = [];
  for (let safety = 0; safety < 50 && d.isOpen; safety++) {
    d.update(1);
    const v = d.view();
    pages.push(v.text);
    assert.equal(v.speaker, "N");
    d.advance();
  }
  assert.ok(pages.length > 2 && pages.at(-1) === "short");
  assert.ok(pages.every((p) => p.split("\n").length <= 2));
});

test("resume a paginated beat without advancing choices or skipping unread words after reflow", () => {
  const open = pages => {
    const d = createDialogue({ conversations: { c: { lines: [
      { text: "one two three four", choices: [{ text: "Done" }] }
    ] } }, paginate: () => pages });
    d.open("c");
    return d;
  };
  const original = open(["one\ntwo", "three four"]);
  original.update(60);
  original.advance();
  assert.equal(original.pageOffset, 6);
  for (const [pages, cursor, expected] of [
    [["one two", "three four"], 6, 1], [["one", "two three", "four"], 6, 1],
    [["one two three", "four"], 6, 0], [["one", "two", "three", "four"], 6, 2],
    [["one", "two three four"], false, 0], [["one", "two three four"], 99, 0]
  ]) {
    const d = open(pages);
    d.resumePage(cursor);
    assert.equal(d.view().index, expected);
    assert.equal(d.view().text, "");
    assert.equal(d.choosing, false);
  }
});

// ---- checker rules
const png = (w, h, a = 255) => ({ width: w, height: h, data: new Uint8Array(w * h * 4).fill(a) });
const loadFor = (overrides = {}) => (file) => {
  const sizes = { "dialogue-frame.png": [304, 64], "nameplate.png": [120, 18], "prompt-frame.png": [88, 18], "choice-frame.png": [144, 46], "portrait-frame.png": [42, 42], "dialogue-icons.png": [32, 8], ...overrides };
  const s = sizes[file]; return s ? { png: png(...s), label: `ui/${file}` } : null;
};
test("checkDialogueUi accepts the supplied art", () => {
  assert.deepEqual(checkDialogueUi(ui, loadFor()).filter(([, ok]) => !ok), []);
});
test("checkDialogueUi rejects size mismatches and bad rects", () => {
  assert.ok(checkDialogueUi(ui, loadFor({ "dialogue-frame.png": [300, 64] })).some(([, ok]) => !ok));
  const bad = structuredClone(ui); bad.frame.textRect = [12, 12, 400, 40];
  assert.ok(checkDialogueUi(bad, loadFor()).some(([m, ok]) => !ok && /textRect/.test(m)));
  const small = structuredClone(ui); small.prompt.nineSlice = [9, 9, 9, 9];
  assert.ok(checkDialogueUi(small, loadFor()).some(([m, ok]) => !ok && /too small/.test(m)));
});

const root = "assets/art-staging/dialogue-portraits";
const manifest = JSON.parse(readFileSync(root + "/manifest.json", "utf8"));
const portraits = indexPortraits(manifest, root);

test("the high-resolution sheet keeps all three portraits distinct across speaker aliases", () => {
  const sheet = indexPortraits(manifest, root, "faces.jpg");
  for (const [name, position] of [["Jim", "0%"], ["Melvin", "50%"], ["Mr. Farty Pants", "100%"]]) {
    assert.deepEqual(sheet.get(name), { src: "faces.jpg", position });
  }
  assert.equal(sheet.get("Melvin the Zombie"), sheet.get("Melvin"));
  assert.equal(sheet.get("Publican"), undefined);
});

test("only manifest speakers get portraits, with the supplied frame and text inset", () => {
  for (const [id, names] of [
    ["jack", ["Jim", "Jim McCladder"]],
    ["melvin", ["Melvin", "Melvin the Zombie"]],
    ["mr-farty-pants", ["Mr. Farty Pants", "Mr Farty Pants"]]
  ]) {
    for (const name of names) assert.equal(portraits.get(name).src, root + "/portraits/" + id + ".png");
  }
  for (const name of ["", "Narrator", "Mayor McWuzzle", "Unknown"]) assert.ok(!portraits.has(name));
  assert.equal(indexPortraits(null, root).size, 0);
  const vars = skinVars(ui, url);
  assert.equal(vars["--portrait-img"], 'url("http://x/portrait-frame.png")');
  assert.equal(vars["--pf-img"], 'url("http://x/prompt-frame.png")');
  assert.deepEqual(textBox(ui, true), { width: 219, maxLines: 3 });
});

test("portrait pages keep the speaker and defer choices to the last page", () => {
  const text = "A".repeat(150);
  const layout = (t, speaker) => {
    const rect = textBox(ui, portraits.has(speaker));
    return paginate(t, m5, rect.width - 5, rect.maxLines);
  };
  assert.equal(expandPages([{ speaker: "Publican", text }], layout).length, 1);
  const pages = expandPages([{ speaker: "Melvin", text }], layout);
  assert.equal(pages.length, 2);
  const d = createDialogue({ conversations: { c: { lines: [
    { speaker: "Melvin", text, choices: [{ text: "Yes" }, { text: "No" }] }
  ] } }, paginate: layout });
  d.open("c");
  for (const [index, page] of pages.entries()) {
    d.update(60);
    assert.equal(d.view().speaker, page.speaker);
    assert.equal(d.view().text, page.text);
    assert.equal(!!d.view().choices, index === 1);
    assert.equal(d.view().hasMore, index === 0);
    d.advance();
  }
});

test("party HUD follows recruitment and restored membership without rebuilding portraits", async () => {
  const { createPartyHud } = await import("../src/ui/hud.js");
  const { cast } = await import("../src/data/company.js");
  const ownerDocument = {
    createElement() {
      return {
        style: { setProperty(k, v) { this[k] = v; } },
        children: [], append(el) { this.children.push(el); }, setAttribute(k, v) { this[k] = v; }
      };
    }
  };
  const stage = { ...ownerDocument.createElement(), ownerDocument };
  const render = createPartyHud(stage, cast, portraits);
  const [panel] = stage.children;
  const labels = () => panel.children.filter(card => !card.hidden).map(card => card.children[0].children[1].textContent);
  assert.ok(panel.hidden);
  render([], true, { hp:3, maxHp:5 });
  assert.deepEqual(labels(), ["Jim"]);
  const jack = panel.children[0].children[0];
  assert.match(jack["aria-label"], /Jim · 3 of 5 hearts/);
  const solo = createPartyHud(stage, [], portraits);
  solo(undefined, true, { hp: 5, maxHp: 5 });
  const strip = stage.children[1];
  assert.equal(strip.children.length, 1);
  assert.equal(strip.children[0].children[0].children[0].src, portraits.get("Jim").src);
  render([{ id: "melvin" }], true);
  assert.deepEqual(labels(), ["Jim", "Melvin"]);
  render([], false);
  assert.ok(panel.hidden);
  render([{ id: "pants" }, { id: "melvin" }], true);
  assert.deepEqual(labels(), ["Jim", "Melvin", "Mr. Farty Pants"]);
  assert.deepEqual(panel.children.map(card => card.children[0].children[0].src), labels().map(name => portraits.get(name).src));
  render([], true);
  assert.deepEqual(labels(), ["Jim"]);
});

test("the frame and dialogue modules request the same revision through a Pages subpath", () => {
  const shell = readFileSync("index.html", "utf8");
  const game = readFileSync("game.html", "utf8");
  const revision = shell.match(/searchParams\.set\("_ui", "([^"]+)"\)/)[1];
  const { imports } = JSON.parse(game.match(/<script type="importmap">([\s\S]*?)<\/script>/)[1]);
  const base = "https://example.org/game/game.html?campaign=adventure&bank=v3&slot=2";
  const entry = new URL(game.match(/await import\("([^"]+\/main\.js[^"]*)"\)/)[1], base);
  assert.equal(entry.searchParams.get("v"), revision);
  assert.ok(game.includes(`href="./src/ui/nameKeyboard.css?v=${revision}"`));
  assert.ok(shell.includes(`import("./src/audio/music.js?v=${revision}")`));
  for (const module of ["render/introductions", "render/betrayal", "ui/titleMenu", "audio/music", "ui/nameKeyboard", "ui/smashPicker", "ui/titleView",
    "sim/market", "ui/market", "ui/inventoryMenu", "ui/inventoryView", "ui/skin", "ui/dialogueView", "ui/portraits", "dialogue/dialogue",
    "data/test5/index", "data/test5/c01", "render/c01", "render/c01Art", "render/companyStage",
    "data/test5/performance", "render/test5", "render/melvinMemory", "render/renderer", "render/meshes", "render/enemyArt",
    "ui/journal", "ui/pauseMenu", "ui/objectiveCompass", "story/questSelection", "story/adventureCompass"]) {
    const path = "./src/" + module + ".js";
    assert.ok(imports[path], path);
    const request = new URL(imports[path], base);
    assert.equal(request.pathname, new URL(path, base).pathname);
    assert.equal(request.searchParams.get("v"), revision);
  }
});

test("Journal hover artwork resolves relative to the quest stylesheet under a Pages subpath", () => {
  const css = readFileSync("src/ui/tutorials.css","utf8");
  const hover = css.match(/\.quest-picker button\[aria-pressed=false\]:hover::before\s*\{([^}]+)\}/)[1];
  const path = hover.match(/border-image-source:\s*url\("([^"]+)"\)/)?.[1];
  assert.ok(path);
  const art = new URL(path,"https://example.org/game/src/ui/tutorials.css");
  assert.equal(art.pathname,"/game/assets/art-staging/tavern-menu-ui/art/compact-green-button.png");
  assert.ok(readFileSync(art.pathname.slice("/game/".length)).length);
});
