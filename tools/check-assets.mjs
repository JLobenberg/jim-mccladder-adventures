// Validates game art against docs/SPRITE_SPEC.md and docs/ENVIRONMENT_SPEC.md.
// Usage: node tools/check-assets.mjs        (also runs inside `npm test`)
// Exit code 1 if any ERROR is found. Warnings never fail the run.
import { readFileSync, existsSync, readdirSync, statSync } from "node:fs";
import { join, relative } from "node:path";
import { pathToFileURL } from "node:url";
import { actionSheets, kegFlight, kegBurst, pickupArt } from "../src/render/enemyArt.js";
import { decodePng } from "./png.mjs";

// Flags that room triggers set (src/data/*: e.g. "the patrol is defeated"): dialogue may read them
// without any conversation setting them.
const ROOM_WRITES = new Set();
try {
  const { ROOMS } = await import("../src/data/rooms.js");
  for (const r of Object.values(ROOMS)) for (const t of r.triggers || []) for (const k of Object.keys(t.set || {})) ROOM_WRITES.add(k);
} catch { /* rooms are optional for the checker */ }

const NAME_RE = /^[a-z0-9]+(-[a-z0-9]+)*\.(png|json|mp3|ogg|wav|ttf|woff2|txt|md)$/;

// ---- pure checks on a decoded image (unit-tested) -------------------------

export function countPartialAlpha(png) {
  let n = 0;
  for (let i = 3; i < png.data.length; i += 4) if (png.data[i] > 0 && png.data[i] < 255) n++;
  return n;
}

// Bounding box of opaque pixels in a rectangle, or null if the rectangle is empty.
export function frameBounds(png, x0, y0, w, h) {
  let minX = w, minY = h, maxX = -1, maxY = -1;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      if (png.data[((y0 + y) * png.width + (x0 + x)) * 4 + 3] > 0) {
        if (x < minX) minX = x; if (x > maxX) maxX = x;
        if (y < minY) minY = y; if (y > maxY) maxY = y;
      }
    }
  }
  return maxX < 0 ? null : { minX, minY, maxX: maxX + 1, maxY: maxY + 1 };
}

// Character sheet: grid of frames, feet on the bottom row of every frame.
// Returns { errors, warnings }. Feet rule: all frames must end at the same height
// (error otherwise) and within 1 px of the bottom edge. Exactly 1 px short is only
// a warning, because a consistent offset keeps animation stable and is barely visible.
export function checkSheet(png, { frameW, frameH, cols, rows }, label) {
  const errors = [], warnings = [];
  const wantW = frameW * cols, wantH = frameH * rows;
  if (png.width !== wantW || png.height !== wantH) {
    errors.push(`${label}: size is ${png.width}x${png.height}, expected ${wantW}x${wantH} (${cols}x${rows} frames of ${frameW}x${frameH})`);
    return { errors, warnings }; // grid checks are meaningless at the wrong size
  }
  const partial = countPartialAlpha(png);
  if (partial) errors.push(`${label}: ${partial} partially transparent pixels (art must use hard alpha: opaque or fully transparent)`);
  const gaps = new Set();
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const b = frameBounds(png, c * frameW, r * frameH, frameW, frameH);
      if (!b) errors.push(`${label}: frame (col ${c}, row ${r}) is empty`);
      else gaps.add(frameH - b.maxY); // empty rows between the feet and the bottom edge
    }
  }
  if (gaps.size > 1) errors.push(`${label}: feet height varies between frames (gaps of ${[...gaps].sort().join(", ")} px above the bottom edge); keep feet on one line`);
  else if (gaps.size === 1) {
    const g = [...gaps][0];
    if (g > 1) errors.push(`${label}: feet end ${g} px above the bottom edge; they must touch it so the anchor lines up`);
    else if (g === 1) warnings.push(`${label}: feet end 1 px above the bottom edge in every frame (spec: touch it). Consistent, so tolerated; fix next pass`);
  }
  return { errors, warnings };
}

// Prop / building sprite: whole-image anchor rules.
export function checkProp(png, entry, label) {
  const errors = [];
  const [w, h] = entry.size || [];
  if (png.width !== w || png.height !== h) errors.push(`${label}: image is ${png.width}x${png.height} but manifest size is ${w}x${h}`);
  const [ax, ay] = entry.anchor || [];
  if (ax !== w / 2 || ay !== h) errors.push(`${label}: anchor must be bottom-centre [${w / 2}, ${h}], got [${ax}, ${ay}]`);
  const fp = entry.footprint;
  if (!fp || !(fp.w > 0) || !(fp.d > 0)) errors.push(`${label}: footprint needs positive w and d (units)`);
  if (typeof entry.blocks !== "boolean") errors.push(`${label}: "blocks" must be true or false`);
  const partial = countPartialAlpha(png);
  if (partial) errors.push(`${label}: ${partial} partially transparent pixels`);
  const b = frameBounds(png, 0, 0, png.width, png.height);
  if (!b) errors.push(`${label}: image is empty`);
  else if (b.maxY !== png.height) errors.push(`${label}: nothing touches the bottom edge, so the art does not sit on its footprint`);
  return errors;
}

// terrain.json: every referenced tile must lie inside the atlas.
export function checkTerrainDef(tj, png) {
  const errors = [];
  const cols = png.width / 16, rows = png.height / 16;
  const inside = (c, r, w = 1, h = 1) => Number.isInteger(c) && Number.isInteger(r) && c >= 0 && r >= 0 && c + w <= cols && r + h <= rows;
  if (tj.tileSize !== 16) errors.push("tiles/terrain.json: tileSize must be 16");
  if (!tj.base || typeof tj.base !== "object") errors.push("tiles/terrain.json: missing base{}");
  for (const [name, list] of Object.entries(tj.base || {})) {
    if (!Array.isArray(list) || !list.length) errors.push(`tiles/terrain.json: base "${name}" needs at least one tile`);
    for (const [c, r] of list || []) if (!inside(c, r)) errors.push(`tiles/terrain.json: base "${name}" tile [${c}, ${r}] is outside the ${cols}x${rows} atlas`);
  }
  if (!tj.base || !tj.base[tj.transitionBase]) errors.push("tiles/terrain.json: transitionBase must name a base terrain");
  for (const [name, origin] of Object.entries(tj.transitions || {})) {
    if (!Array.isArray(origin) || !inside(origin[0], origin[1], 4, 4)) errors.push(`tiles/terrain.json: transition "${name}" needs a 4x4 block inside the atlas, got ${JSON.stringify(origin)}`);
    if (!tj.base || !tj.base[name]) errors.push(`tiles/terrain.json: transition "${name}" has no base tiles`);
  }
  for (const name of tj.priority || []) if (!(tj.transitions || {})[name]) errors.push(`tiles/terrain.json: priority lists "${name}" which has no transition set`);
  return errors;
}

// dialogue.json: { conversations: { id: { lines: [ "text" | { text, speaker? } ] } } }
const FLAG_RE = /^[a-z][a-z0-9_]*$/;
const OPERATORS = [">=", ">", "<=", "<", "!="];
const checkLines = (label, lines, errors, flags = null) => {
  if (!Array.isArray(lines) || lines.length === 0) { errors.push(`${label}: needs a non-empty lines[] array`); return; }
  lines.forEach((l, i) => {
    const where = `${label} line ${i + 1}`;
    if (l && typeof l === "object" && Array.isArray(l.choices)) { checkChoices(where, l, i > 0, errors, flags); return; }
    const text = typeof l === "string" ? l : l && typeof l.text === "string" ? l.text : null;
    if (text === null) errors.push(`${where}: must be a string or { text, speaker? }`);
    else if (!text.trim()) errors.push(`${where}: is empty`);
    else if ([...text].length > 220) errors.push(`${where}: ${[...text].length} characters is too long for the text box (max 220); split it into two lines`);
  });
};
// A choices node: { text?, choices: [ { text, when?, set?, lines?, again?, end? } ] } (see src/dialogue/dialogue.js)
const checkChoices = (where, node, hasPrevious, errors, flags) => {
  const opts = node.choices;
  if (node.text === undefined && !hasPrevious) errors.push(`${where}: a choices node with no text needs a line before it`);
  else if (node.text !== undefined && (typeof node.text !== "string" || !node.text.trim() || [...node.text].length > 220)) errors.push(`${where}: choices prompt text must be 1-220 characters`);
  if (opts.length < 2 || opts.length > 4) errors.push(`${where}: a menu needs 2-4 options (has ${opts.length})`);
  opts.forEach((o, k) => {
    const ol = `${where} option ${k + 1}`;
    if (!o || typeof o.text !== "string" || !o.text.trim()) { errors.push(`${ol}: needs text`); return; }
    if ([...o.text].length > 40) errors.push(`${ol}: "${o.text}" is ${[...o.text].length} characters; keep options to 40 so the menu stays narrow`);
    if (o.again && o.end) errors.push(`${ol}: "again" and "end" can't be combined`);
    if (o.again && !o.lines) errors.push(`${ol}: "again" without lines would just re-show the menu; add an answer in lines`);
    if (flags) { checkWhen(ol, o.when, errors, flags.reads); checkSet(ol, o.set, errors, flags.writes); }
    if (o.lines !== undefined) checkLines(`${ol}`, o.lines, errors, flags);
  });
  if (opts.length && !opts.some((o) => o && !o.when)) errors.push(`${where}: at least one option needs no "when", so the menu is never empty`);
};
// `when` / `set` shapes (see src/story/story.js). Reports flag names into `reads` / `writes`.
const checkWhen = (label, when, errors, reads) => {
  if (when === undefined) return;
  if (!when || typeof when !== "object" || Array.isArray(when)) { errors.push(`${label}: when must be an object like { "flag": true }`); return; }
  for (const [k, want] of Object.entries(when)) {
    if (!FLAG_RE.test(k)) errors.push(`${label}: flag name "${k}" must be lowercase letters, digits and underscores`);
    reads.add(k);
    if (want !== null && typeof want === "object") {
      for (const [op, n] of Object.entries(want)) if (!OPERATORS.includes(op) || typeof n !== "number") errors.push(`${label}: condition on "${k}" must use ${OPERATORS.join(" ")} with a number`);
    } else if (!["boolean", "number"].includes(typeof want)) errors.push(`${label}: condition on "${k}" must be true, false, a number or { ">=": n }`);
  }
};
const checkSet = (label, set, errors, writes) => {
  if (set === undefined) return;
  if (!set || typeof set !== "object" || Array.isArray(set)) { errors.push(`${label}: set must be an object like { "flag": true }`); return; }
  for (const [k, v] of Object.entries(set)) {
    if (!FLAG_RE.test(k)) errors.push(`${label}: flag name "${k}" must be lowercase letters, digits and underscores`);
    writes.add(k);
    const ok = typeof v === "boolean" || typeof v === "number" || (v && typeof v === "object" && Object.keys(v).join() === "add" && typeof v.add === "number");
    if (!ok) errors.push(`${label}: effect on "${k}" must be true, false, a number or { "add": n }`);
  }
};

// Returns error strings. Pass `flags` ({ reads:Set, writes:Set }) to collect story-flag use.
export function checkDialogue(d, flags = { reads: new Set(), writes: new Set() }) {
  const errors = [];
  const convs = d.conversations;
  if (!convs || typeof convs !== "object" || Array.isArray(convs)) return ["dialogue/dialogue.json: needs a conversations{} object"];
  for (const [id, c] of Object.entries(convs)) {
    const label = `dialogue/${id}`;
    if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(id)) errors.push(`${label}: conversation id must be kebab-case`);
    if (c && Array.isArray(c.variants)) {
      if (c.variants.length === 0) errors.push(`${label}: variants[] is empty`);
      c.variants.forEach((v, n) => {
        const vl = `${label} variant ${n + 1}`;
        checkWhen(vl, v.when, errors, flags.reads);
        checkSet(vl, v.set, errors, flags.writes);
        if (v.cycle !== undefined) {
          if (!Array.isArray(v.cycle) || v.cycle.length === 0) errors.push(`${vl}: cycle must be a non-empty list of line groups`);
          else v.cycle.forEach((g, k) => checkLines(`${vl} cycle ${k + 1}`, g, errors, flags));
        } else checkLines(vl, v.lines, errors, flags);
      });
      if (c.variants.length && c.variants.at(-1).when !== undefined) errors.push(`${label}: the last variant must have no "when", so something always plays`);
      continue;
    }
    if (!c || !Array.isArray(c.lines) || c.lines.length === 0) { errors.push(`${label}: needs a non-empty lines[] array`); continue; }
    checkLines(label, c.lines, errors, flags);
    checkSet(label, c.set, errors, flags.writes);
  }
  return errors;
}

// quests.json: { quests: [{ id, title, started, done, objective: [{ when, text }] }] }
export function checkQuests(q, flags = { reads: new Set(), writes: new Set() }) {
  const errors = [];
  if (!q || !Array.isArray(q.quests)) return ["story/quests.json: needs a quests[] array"];
  for (const quest of q.quests) {
    const label = `story/${quest.id}`;
    if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(quest.id || "")) errors.push(`${label}: id must be kebab-case`);
    if (!quest.title) errors.push(`${label}: needs a title`);
    checkWhen(`${label} started`, quest.started, errors, flags.reads);
    checkWhen(`${label} done`, quest.done, errors, flags.reads);
    if (!Array.isArray(quest.objective) || quest.objective.length === 0) errors.push(`${label}: needs objective[] lines`);
    else {
      quest.objective.forEach((o, n) => {
        checkWhen(`${label} objective ${n + 1}`, o.when, errors, flags.reads);
        for (const m of String(o.text || "").matchAll(/\{([a-z0-9_]+)\}/g)) flags.reads.add(m[1]);
        if (!o.text) errors.push(`${label} objective ${n + 1}: needs text`);
      });
      if (quest.objective.at(-1).when && Object.keys(quest.objective.at(-1).when).length) errors.push(`${label}: the last objective must have an empty "when" ({}) so there is always something to show`);
    }
  }
  return errors;
}

// A flag that is read but never set anywhere is almost certainly a typo, and the line would never play.
export function checkFlagUse({ reads, writes }) {
  return [...reads].filter((k) => !writes.has(k)).map((k) => `story flag "${k}" is read but never set by any conversation (typo?)`);
}

// Validates dialogue-ui.json against its PNGs. `load(file)` returns { png, label } or null.
// Returns [[message, ok], ...] so the unit tests can see every rule.
export function checkDialogueUi(ui, load) {
  const out = [];
  const need = (cond, msg) => out.push([msg, !!cond]);
  const sized = (key, def) => {
    const l = def && load(def.file);
    if (!l) return null;
    need(l.png.width === def.size?.[0] && l.png.height === def.size?.[1], `${l.label}: image is ${l.png.width}x${l.png.height} but dialogue-ui.json ${key}.size is ${def.size}`);
    need(countPartialAlpha(l.png) === 0, `${l.label}: partially transparent pixels (hard alpha only)`);
    return l;
  };
  const inside = (r, w, h) => Array.isArray(r) && r.length === 4 && r[0] >= 0 && r[1] >= 0 && r[0] + r[2] <= w && r[1] + r[3] <= h;
  const frame = ui.frame;
  if (!frame) { need(false, "dialogue-ui.json: missing frame"); return out; }
  sized("frame", frame);
  need(inside(frame.textRect, ...frame.size), "dialogue-ui.json: frame.textRect must sit inside the frame");
  for (const key of ["nameplate", "prompt", "choiceFrame", "portraitFrame"]) if (ui[key]) sized(key, ui[key]);
  if (ui.nameplate) need(inside(ui.nameplate.textRect, ...ui.nameplate.size), "dialogue-ui.json: nameplate.textRect must sit inside the nameplate");
  for (const key of ["prompt", "choiceFrame"]) {
    const d = ui[key]; if (!d || !d.nineSlice) continue;
    const [t, r, b, l] = d.nineSlice;
    need([t, r, b, l].every((v) => Number.isInteger(v) && v >= 1), `dialogue-ui.json: ${key}.nineSlice must be whole numbers >= 1`);
    need(d.size[0] > l + r && d.size[1] > t + b, `dialogue-ui.json: ${key} is too small for its nineSlice (needs a stretchable middle)`);
  }
  if (ui.icons) {
    const l = load(ui.icons.file);
    if (l) {
      const [cw, ch] = ui.icons.cell;
      need(l.png.height === ch && l.png.width % cw === 0, `${l.label}: atlas must be ${ch} px tall and a whole number of ${cw} px cells wide`);
      need(countPartialAlpha(l.png) === 0, `${l.label}: partially transparent pixels (hard alpha only)`);
      const cols = Math.floor(l.png.width / cw);
      const cells = [...(ui.icons.continue || []), ui.icons.end, ui.icons.choice].filter(Boolean);
      need(cells.every(([cx, cy]) => cy === 0 && cx >= 0 && cx < cols), "dialogue-ui.json: icon cells must point inside the atlas");
    }
  }
  need(/^#[0-9a-fA-F]{6}$/.test(ui.colors?.text || "") && /^#[0-9a-fA-F]{6}$/.test(ui.colors?.speaker || ""), "dialogue-ui.json: colors.text and colors.speaker must be #rrggbb");
  return out;
}

// ---- whole-repo check -------------------------------------------------------

function loadJson(path, errors, label) {
  try { return JSON.parse(readFileSync(path, "utf8")); }
  catch (e) { errors.push(`${label}: cannot read JSON (${e.message})`); return null; }
}
function loadPng(path, errors, label) {
  try { return decodePng(readFileSync(path)); }
  catch (e) { errors.push(`${label}: ${e.message}`); return null; }
}
function walk(dir) {
  const out = [];
  for (const e of readdirSync(dir, { withFileTypes: true })) {
    const p = join(dir, e.name);
    if (e.isDirectory()) out.push(...walk(p)); else out.push(p);
  }
  return out;
}

export function checkAssets(root = ".") {
  const errors = [], warnings = [], checked = [];
  const assets = join(root, "assets");
  if (!existsSync(assets)) return { errors, warnings: ["no assets/ folder"], checked };

  // 1. file naming
  for (const f of walk(assets)) {
    const name = f.split(/[\\/]/).pop();
    // The staged tavern skin includes a standalone menu review page.
    if (/^art-staging\/tavern-menu-ui\/(review\.(html|js)|tavern-menu\.css|previews\/title-layout\.jpg)$/.test(relative(assets, f).replaceAll("\\", "/"))) continue;
    // The approved high-resolution portrait sheet is a JPEG.
    if (f === join(assets, "art-staging/dialogue-portraits/previews/concept-reference.jpg")) continue;
    // Animated reference sheets belong in staging previews only.
    if (/^art-staging\/[^/]+\/previews\/[a-z0-9]+(-[a-z0-9]+)*\.gif$/.test(relative(assets, f).replaceAll("\\", "/"))) continue;
    if (name === "verify.mjs" && relative(assets, f).split(/[\\/]/)[0] === "art-staging") continue; // per-batch validation scripts
    if (!/(^|-)README\.md$/.test(name) && !NAME_RE.test(name)) errors.push(`${relative(root, f)}: file names must be lowercase kebab-case .png/.json/.mp3/.ogg/.wav/.md/.ttf/.woff2/.txt`);
  }

  // 2. character sheets
  const sm = join(assets, "sprites", "manifest.json");
  if (existsSync(sm)) {
    const m = loadJson(sm, errors, "assets/sprites/manifest.json");
    if (m) {
      const spec = { frameW: m.frameWidth, frameH: m.frameHeight, cols: m.columns?.length, rows: m.rows?.length };
      if (!(spec.frameW > 0 && spec.frameH > 0 && spec.cols > 0 && spec.rows > 0)) errors.push("sprites/manifest.json: needs frameWidth, frameHeight, columns[], rows[]");
      else {
        if (!m.anchor || m.anchor[0] !== spec.frameW / 2 || m.anchor[1] !== spec.frameH)
          errors.push(`sprites/manifest.json: anchor must be [${spec.frameW / 2}, ${spec.frameH}]`);
        for (const ch of m.characters || []) {
          const p = join(assets, "sprites", ch.file || "");
          const label = `sprites/${ch.file}`;
          if (!ch.file || !existsSync(p)) { errors.push(`${label}: listed for "${ch.id}" but file is missing`); continue; }
          const png = loadPng(p, errors, label);
          if (png) { const r = checkSheet(png, spec, label); errors.push(...r.errors); warnings.push(...r.warnings); checked.push(label); }
        }
      }
    }
  }

  // Action poses have independent grids. Effects have no fixed foot baseline.
  const valley = "assets/art-staging/valley-batches-1-2";
  const manifest = loadJson(join(root, valley, "manifest.json"), errors, "Valley art");
  const images = [
    ...Object.values(actionSheets), kegFlight, kegBurst,
    ...Object.values(pickupArt).map(file => ({ file, frameW: 16, frameH: 16 })),
    ...(manifest?.props || []).map(p => ({ file: `${valley}/${p.file}`, frameW: p.size[0], frameH: p.size[1] }))
  ];
  for (const { file, frameW, frameH, cols = 1, rows = 1 } of images) {
    const png = loadPng(join(root, file), errors, file);
    if (!png) continue;
    checked.push(file);
    if (png.width !== frameW * cols || png.height !== frameH * rows) {
      errors.push(`${file}: expected ${cols}x${rows} frames of ${frameW}x${frameH}`);
      continue;
    }
    if (countPartialAlpha(png)) errors.push(`${file}: expected hard alpha`);
    for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) {
      if (!frameBounds(png, x * frameW, y * frameH, frameW, frameH)) errors.push(`${file}: empty frame ${x},${y}`);
    }
  }

  // 3. props and buildings (manifest is an array, or { props|buildings: [...] })
  for (const kind of ["props", "buildings"]) {
    const mp = join(assets, kind, "manifest.json");
    if (!existsSync(mp)) continue;
    const m = loadJson(mp, errors, `${kind}/manifest.json`);
    if (!m) continue;
    const list = Array.isArray(m) ? m : m[kind];
    if (!Array.isArray(list)) { errors.push(`${kind}/manifest.json: expected an array or { "${kind}": [...] }`); continue; }
    const ids = new Set(), files = new Set();
    for (const e of list) {
      const label = `${kind}/${e.file || e.id}`;
      if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(e.id || "")) errors.push(`${label}: id must be kebab-case`);
      if (ids.has(e.id)) errors.push(`${label}: duplicate id "${e.id}"`); ids.add(e.id);
      const p = join(assets, kind, e.file || "");
      if (!e.file || !existsSync(p)) { errors.push(`${label}: file is missing`); continue; }
      files.add(e.file);
      const png = loadPng(p, errors, label);
      if (png) { errors.push(...checkProp(png, e, label)); checked.push(label); }
      if (e.placeholder) warnings.push(`${label}: placeholder art (replace the PNG, keep id/file name, then remove "placeholder": true)`);
    }
    for (const f of readdirSync(join(assets, kind))) {
      if (f.endsWith(".png") && !files.has(f)) warnings.push(`${kind}/${f}: PNG is not listed in the manifest`);
    }
  }

  // 3b. music: every track listed, file present, sensible size
  const mm = join(assets, "audio", "music", "manifest.json");
  if (existsSync(mm)) {
    const m = loadJson(mm, errors, "audio/music/manifest.json");
    const ids = new Set(), files = new Set();
    for (const t of (m && m.tracks) || []) {
      const label = `audio/music/${t.file || t.id}`;
      if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(t.id || "")) errors.push(`${label}: id must be kebab-case`);
      if (ids.has(t.id)) errors.push(`${label}: duplicate id "${t.id}"`); ids.add(t.id);
      const p = join(assets, "audio", "music", t.file || "");
      if (!t.file || !existsSync(p)) { errors.push(`${label}: file is missing`); continue; }
      files.add(t.file); checked.push(label);
      const mb = statSync(p).size / 1048576;
      if (mb > 25) errors.push(`${label}: ${mb.toFixed(1)} MB is too large for a web game (limit 25 MB)`);
      else if (mb > 8) warnings.push(`${label}: ${mb.toFixed(1)} MB is large; consider a lower bitrate`);
      if (t.volume !== undefined && !(t.volume >= 0 && t.volume <= 1)) errors.push(`${label}: volume must be between 0 and 1`);
    }
    for (const f of readdirSync(join(assets, "audio", "music"))) {
      if (/\.(mp3|ogg)$/.test(f) && !files.has(f)) warnings.push(`audio/music/${f}: audio file is not listed in the manifest`);
    }
  }

  const storyFlags = { reads: new Set(), writes: new Set() };
  // 3c. dialogue: every conversation has non-empty lines of sensible length
  const dp = join(assets, "dialogue", "dialogue.json");
  if (existsSync(dp)) {
    const d = loadJson(dp, errors, "dialogue/dialogue.json");
    if (d) {
      errors.push(...checkDialogue(d, storyFlags));
      checked.push("dialogue/dialogue.json");
      if (d.placeholder) warnings.push('dialogue/dialogue.json: placeholder dialogue (replace the words, keep the ids, then remove "placeholder": true)');
    }
  }

  // 3c2. quests (journal text and conditions), then flag consistency across dialogue + quests
  const qp = join(assets, "story", "quests.json");
  if (existsSync(qp)) {
    const q = loadJson(qp, errors, "story/quests.json");
    if (q) { errors.push(...checkQuests(q, storyFlags)); checked.push("story/quests.json"); }
  }
  if (existsSync(join(root, "src", "data", "rooms.js"))) for (const k of ROOM_WRITES) storyFlags.writes.add(k);
  errors.push(...checkFlagUse(storyFlags));

  // 3d. Dialogue UI (assets/ui/dialogue-ui.json, drawn by the art side; see docs/UI_SPEC.md)
  const uiPath = join(assets, "ui", "dialogue-ui.json");
  if (existsSync(uiPath)) {
    const ui = loadJson(uiPath, errors, "ui/dialogue-ui.json");
    if (ui) {
      const load = (file) => {
        const label = `ui/${file}`;
        const p = join(assets, "ui", file || "");
        if (!file || !existsSync(p)) { errors.push(`${label}: file is missing`); return null; }
        const png = loadPng(p, errors, label);
        if (png) checked.push(label);
        return png && { png, label };
      };
      for (const [msg, ok] of checkDialogueUi(ui, load)) if (!ok) errors.push(msg);
    }
  }

  // 4. terrain atlas
  const terrain = join(assets, "tiles", "terrain.png");
  if (existsSync(terrain)) {
    const png = loadPng(terrain, errors, "tiles/terrain.png");
    if (png) {
      if (png.width % 16 || png.height % 16) errors.push(`tiles/terrain.png: size ${png.width}x${png.height} is not a multiple of 16`);
      const partial = countPartialAlpha(png);
      if (partial) errors.push(`tiles/terrain.png: ${partial} partially transparent pixels`);
      checked.push("tiles/terrain.png");
    }
    const tjPath = join(assets, "tiles", "terrain.json");
    if (!existsSync(tjPath)) warnings.push("tiles/terrain.png has no terrain.json describing its tiles");
    else if (png) {
      const tj = loadJson(tjPath, errors, "tiles/terrain.json");
      if (tj) errors.push(...checkTerrainDef(tj, png));
      if (tj && tj.placeholder) warnings.push("tiles/terrain.png: placeholder art (replace it, keep terrain.json valid, remove \"placeholder\": true)");
    }
  }
  return { errors, warnings, checked };
}

if (import.meta.url === pathToFileURL(process.argv[1] || "").href) {
  const { errors, warnings, checked } = checkAssets(".");
  for (const w of warnings) console.log("warning:", w);
  for (const e of errors) console.log("ERROR:", e);
  console.log(`${checked.length} asset file(s) checked, ${errors.length} error(s), ${warnings.length} warning(s)`);
  process.exit(errors.length ? 1 : 0);
}
