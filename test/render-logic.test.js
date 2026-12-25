// Pure render-side logic (no Three.js, no browser): terrain autotiling and draw order.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { buildTileGrid, neighbourMask, tileFor, cellHash } from "../src/render/terrain.js";
import { jackDiagonalRow } from "../src/render/anim.js";
import { sortOrder, LAYER } from "../src/render/layers.js";
import { gateArt } from "../src/render/gateArt.js";
import { ROOMS } from "../src/data/rooms.js";
import { companyRooms } from "../src/data/company.js";
import { adventureRoomsFor, cellarPreview } from "../src/data/cellarRoutes.js";
import { buildLastRound } from "../src/data/lastRound.js";
import { sandboxRooms } from "../src/data/world/sandbox.js";
import { DUNGEON_TEMPLATES } from "../src/data/world/dungeonTemplates.js";
import { brewhandForkRooms } from "../src/data/world/brewhandFork.js";
import room from "../src/data/room01.js";

const def = JSON.parse(readFileSync("assets/tiles/terrain.json", "utf8"));
const grid = (...rows) => buildTileGrid({ rows, legend: { g: "grass", d: "dirt", s: "stone", p: "path" } });

test("neighbour mask bits are N=1 E=2 S=4 W=8; the map border adds no edge", () => {
  const g = grid("ggg", "gdg", "ggg");
  assert.equal(neighbourMask(g, 1, 0, "dirt"), 4);  // dirt to the south
  assert.equal(neighbourMask(g, 0, 1, "dirt"), 2);  // dirt to the east
  assert.equal(neighbourMask(g, 2, 1, "dirt"), 8);  // dirt to the west
  assert.equal(neighbourMask(g, 1, 2, "dirt"), 1);  // dirt to the north
  assert.equal(neighbourMask(g, 0, 0, "dirt"), 0);  // diagonal does not count
});

test("grass touching dirt uses the dirt transition set at the mask index", () => {
  const g = grid("ggg", "gdg", "ggg");
  const [c0, r0] = def.transitions.dirt;
  assert.deepEqual(tileFor(g, 1, 0, def), { col: c0 + 0, row: r0 + 1 }); // mask 4 -> col 0, row 1
  assert.deepEqual(tileFor(g, 0, 1, def), { col: c0 + 2, row: r0 + 0 }); // mask 2
});

test("a grass cell with no overlay neighbours, and overlay cells themselves, use base tiles", () => {
  const g = grid("gggg", "gddg", "gggg");
  const isBase = (name, t) => def.base[name].some(([c, r]) => c === t.col && r === t.row);
  assert.ok(isBase("grass", tileFor(g, 0, 0, def)));
  assert.ok(isBase("dirt", tileFor(g, 1, 1, def)));
});

test("overlay priority: path beats dirt when both touch the same grass cell", () => {
  const g = grid("dgp"); // the grass cell has dirt on its west side and path on its east side
  const [pc, pr] = def.transitions.path;
  assert.deepEqual(tileFor(g, 1, 0, def), { col: pc + 2, row: pr + 0 }); // path set, mask 2 (east only)
  // swap the sides: the path set is still chosen, now with mask 8 (west)
  assert.deepEqual(tileFor(grid("pgd"), 1, 0, def), { col: pc + 0, row: pr + 2 });
});

test("variant choice is deterministic per cell and varies across cells", () => {
  assert.equal(cellHash(3, 4), cellHash(3, 4));
  const seen = new Set();
  for (let x = 0; x < 20; x++) seen.add(cellHash(x, 0) % def.base.grass.length);
  assert.ok(seen.size > 1, "grass variants should vary");
});

test("a bad terrain map is rejected with a clear error", () => {
  assert.throws(() => grid("gg", "g"), /row 1 has length/);
  assert.throws(() => grid("gx"), /not in the legend/);
});

test("draw order: nearer (larger y) things draw later; characters win ties", () => {
  assert.ok(sortOrder(10) < sortOrder(10.5));
  assert.ok(sortOrder(10) < sortOrder(10, true));
  // Jim north of a tree's trunk base is drawn BEFORE the tree (so the canopy covers him)...
  assert.ok(sortOrder(19, true) < sortOrder(20));
  // ...and south of it he is drawn after (in front).
  assert.ok(sortOrder(21, true) > sortOrder(20));
  assert.ok(LAYER.SHADOW < sortOrder(0) && sortOrder(30, true) < LAYER.OVERHEAD);
});

test("the starter room's terrain map loads against the real legend", () => {
  const g = buildTileGrid(room.terrain);
  assert.equal(g.w, 40);
  assert.equal(g.h, 30);
});

// ---- 16:9 viewport ----
import { INTERNAL_W, INTERNAL_H, PIXELS_PER_UNIT, VIEW_W, VIEW_H, computeScale, clampCameraTarget } from "../src/render/viewport.js";

test("internal resolution is 16:9 at 16 px per unit, so the view is 24 x 13.5 units", () => {
  assert.equal(INTERNAL_W, 384);
  assert.equal(INTERNAL_H, 216);
  assert.equal(INTERNAL_W / INTERNAL_H, 16 / 9);
  assert.equal(PIXELS_PER_UNIT, 16);
  assert.equal(VIEW_W, 24);
  assert.equal(VIEW_H, 13.5);
  // heights in whole pixels: the view must be a whole number of pixels both ways
  assert.ok(Number.isInteger(VIEW_W * PIXELS_PER_UNIT) && Number.isInteger(VIEW_H * PIXELS_PER_UNIT));
});

test("scaling is integer when it can be, always 16:9, and letterboxed", () => {
  for (const [w, h, scale] of [[1280, 720, 3], [1920, 1080, 5], [2560, 1440, 6], [1366, 768, 3], [1000, 600, 2], [768, 432, 2], [3840, 2160, 10], [1500, 700, 3]]) {
    const r = computeScale(w, h);
    assert.equal(r.scale, scale, `${w}x${h}`);
    assert.equal(r.integer, true);
    assert.equal(r.width, 384 * scale);
    assert.equal(r.height, 216 * scale);
    assert.ok(r.width <= w && r.height <= h, "fits inside the window");
  }
  // a very wide window is limited by height and letterboxed at the sides; a tall one by width
  assert.equal(computeScale(3000, 400).scale, 1);
  assert.equal(computeScale(500, 3000).scale, 1);
});

test("scale is counted in device pixels, so fractional browser zoom stays crisp", () => {
  // 4K screen at 150% zoom: 2560x1440 CSS px = 3840x2160 device px -> 10 device px per picture px
  const r = computeScale(2560, 1440, 1.5);
  assert.equal(r.deviceScale, 10);
  assert.ok(Math.abs(r.scale * 1.5 - 10) < 1e-9);
  assert.equal(r.width * 1.5, 3840);
  assert.equal(computeScale(1920, 1080, 2).deviceScale, 10, "retina: 3840x2160 device px");
  assert.equal(computeScale(1920, 1080, 2).scale, 5, "= 5 CSS px per picture px");
});

test("windows smaller than 1x use a fractional scale instead of cropping", () => {
  const r = computeScale(300, 150);
  assert.equal(r.integer, false);
  assert.ok(r.scale < 1 && r.width <= 300 && r.height <= 150);
});

test("camera bounds: the expanded view never shows outside the room", () => {
  const b = { minX: 0, minY: 0, maxX: 40, maxY: 30 };
  assert.deepEqual(clampCameraTarget(0, 0, b), { x: 12, y: 6.75 });       // top-left: view edge = room edge
  assert.deepEqual(clampCameraTarget(99, 99, b), { x: 28, y: 23.25 });    // bottom-right
  assert.deepEqual(clampCameraTarget(20, 15, b), { x: 20, y: 15 });        // middle: follows freely
  // view edges land exactly on the room edges at the extremes
  const tl = clampCameraTarget(-5, -5, b), br = clampCameraTarget(50, 50, b);
  assert.equal(tl.x - VIEW_W / 2, b.minX); assert.equal(tl.y - VIEW_H / 2, b.minY);
  assert.equal(br.x + VIEW_W / 2, b.maxX); assert.equal(br.y + VIEW_H / 2, b.maxY);
});

test("a room smaller than the view is centred rather than shifted", () => {
  const small = { minX: 0, minY: 0, maxX: 12, maxY: 8 };
  assert.deepEqual(clampCameraTarget(3, 3, small), { x: 6, y: 4 });
});

// ---- filling the window (1080p / 1440p / 4K) ---------------------------------------------------
import { computeView, MAX_EXTRA } from "../src/render/viewport.js";

test("1080p and 4K keep the exact 384 x 216 picture; 1440p and 720p are filled with a little more world", () => {
  let v = computeView(1920, 1080); assert.deepEqual([v.scale, v.internalW, v.internalH, v.width, v.height], [5, 384, 216, 1920, 1080]);
  v = computeView(3840, 2160); assert.deepEqual([v.scale, v.internalW, v.internalH, v.width, v.height], [10, 384, 216, 3840, 2160]);
  v = computeView(2560, 1440); assert.deepEqual([v.scale, v.internalW, v.internalH], [6, 428, 240]);
  assert.ok(v.width >= 2560 && v.width - 2560 < 2 * v.scale && v.height === 1440, "covers the whole screen (clipped by under two picture pixels)");
  v = computeView(1280, 720); assert.deepEqual([v.scale, v.internalW, v.internalH], [3, 428, 240]);
});

test("the picture is crisp where possible, even-sized, within the limit, and never smaller than the design view", () => {
  for (const [w, h, d] of [[1920, 1080, 1], [2560, 1440, 1], [3840, 2160, 1], [1366, 768, 1], [1920, 1000, 1], [1440, 900, 1], [3440, 1440, 1], [1280, 800, 2], [2560, 1440, 1.5], [800, 1000, 1]]) {
    const v = computeView(w, h, d);
    assert.equal(v.internalW % 2, 0, `${w}x${h}`); assert.equal(v.internalH % 2, 0);
    assert.ok(v.internalW >= 384 && v.internalH >= 216);
    assert.ok(v.internalW <= 384 * MAX_EXTRA && v.internalH <= 216 * MAX_EXTRA, `${w}x${h}: ${v.internalW}x${v.internalH}`);
    if (!v.integer) assert.ok(v.internalW === 384 || v.internalH === 216);
    assert.ok(v.width / d <= w + 2 * v.scale && v.height / d <= h + 2 * v.scale, "never much bigger than the window");
  }
});

test("a window below 1x still uses a uniform fractional fit", () => {
  const v = computeView(300, 150);
  assert.equal(v.integer, false); assert.deepEqual([v.internalW, v.internalH], [432, 216]);
});

test("the camera clamp accepts a wider view, and still centres a room smaller than it", () => {
  const b = { minX: 0, minY: 0, maxX: 40, maxY: 30 };
  assert.deepEqual(clampCameraTarget(0, 0, b), { x: 12, y: 6.75 });
  assert.deepEqual(clampCameraTarget(0, 0, b, 26.75, 15), { x: 13.375, y: 7.5 });
  assert.equal(clampCameraTarget(5, 5, { minX: 0, minY: 0, maxX: 20, maxY: 10 }, 26.75, 15).x, 10);
});

test("stretch mode fills a 16:9 window exactly with the design view, and keeps the picture size", () => {
  for (const [w, h] of [[2560, 1440], [1920, 1080], [3840, 2160], [2560, 1250]]) {
    const v = computeView(w, h, 1, "stretch");
    assert.deepEqual([v.internalW, v.internalH], [384, 216]);
    assert.ok(v.width <= w && v.height <= h && (v.width === w || v.height === h), `${w}x${h}`);
  }
  assert.equal(computeView(2560, 1440, 1, "stretch").width, 2560);
});

import { createStride, gripPose, gripLayers, ROW, facingToRow } from "../src/render/anim.js";

test("walk frames track distance regardless of frame count and pause on frozen positions", () => {
  for (const rate of [30, 60, 120, 144]) {
    const stride = createStride(0.5);
    for (let i = 0; i < rate; i++) stride(i * 1.25 / rate, 0, true);
    for (let i = 0; i < rate; i++) assert.equal(stride(1.25, 0, true), 3);
    assert.equal(stride(1.25, 0, false), 0);
    assert.equal(stride(1.26, 0, true), 1);
  }
});

test("each attack has a distinct release, mirrors left, and settles back to the grip", () => {
  for (const kind of ["tankard", "spill", "splash"]) {
    const facing = { x: 1, y: 0 };
    const p = { facing, guard: {} };
    const rest = gripPose(p, 0);
    p.attack = { facing, kind, reach: 0.9, phase: "windup", progress: 0.9 };
    const windup = gripPose(p, 0);
    p.attack.phase = "active"; p.attack.progress = 0;
    const contact = gripPose(p, 0);
    assert.ok(contact.height < windup.height && contact.x > windup.x);
    facing.x = -1;
    assert.equal(gripPose(p, 0).x, -contact.x);
    facing.x = 1;
    p.attack.phase = "recovery"; p.attack.progress = 1;
    assert.deepEqual(gripPose(p, 0), rest);
  }
});

import { pubGrip, handle, swingJoints, heldWeaponArt } from "../src/render/tankard.js";

test("the pint stays within reach and settles before the trapdoor opens", () => {
  assert.deepEqual([handle.x * 50, handle.y * 48], [41, 23]);
  for (let beat = 0; beat < 4; beat++) {
    for (let frame = 0; frame <= 180; frame++) {
      const { x, y, angle } = pubGrip(beat, frame / 60);
      assert.ok(Math.hypot(x - 16, y - 95) <= 15);
      assert.ok(angle <= 0 && angle >= -1.05);
    }
    if (beat < 3) assert.deepEqual(pubGrip(beat, 3), pubGrip(beat + 1, 0));
  }
});

import { dialogueFrame, drinkPose, punchFrame } from "../src/render/companyActions.js";
import { lines as companyLines } from "../src/data/companyLines.js";

const batch7 = JSON.parse(readFileSync("assets/art-staging/character-animation-batch-7/manifest.json", "utf8"));
const actionArt = Object.fromEntries(batch7.sheets.map(s => [s.id, s]));

test("the toast, sip and fall share the canonical handle pivot across all eight frames", () => {
  const jack = actionArt["jack-drink"];
  assert.deepEqual(jack.attachment.sourceGripUV, [handle.x, handle.y]);
  assert.equal(jack.attachment.file, "assets/sprites/combat/beer-tankard-game.png");
  const poses = [[0,0], [0,.13], [0,.25], [1,.30], [1,.46], [1,.78], [1,.94], [1,1.08]];
  for (const [i, [line, t]] of poses.entries()) {
    const { frame, x, y, angle } = drinkPose(jack, line, t);
    assert.equal(frame, i);
    const [gx, gy] = jack.attachment.gripFramePx[i];
    assert.ok(Math.abs(x + 30 - 2.5 * gx) < 1e-6);
    assert.equal(y, 51 + 2.5 * gy);
    assert.equal(angle, jack.attachment.rotationDegrees[i] * Math.PI / 180);
  }
  for (let line = 0; line < 3; line++) {
    assert.deepEqual(drinkPose(jack, line, 10), drinkPose(jack, line + 1, 0));
  }
});

test("Melvin holds the leaf until interrupted and returns to idle for the reveal", () => {
  const melvin = actionArt["melvin-search"];
  assert.equal(dialogueFrame(melvin, "leaf", 0, .34), 2);
  assert.equal(dialogueFrame(melvin, "leaf", 0, 8), 4);
  assert.equal(dialogueFrame(melvin, "leaf", 1, 0), 4);
  assert.equal(dialogueFrame(melvin, "leaf", 1, .34), 5);
  assert.equal(dialogueFrame(melvin, "leaf", 2, 0), null);
});

test("laughter is confined to the five scripted laughs and settles after two cycles", () => {
  const laugh = actionArt["mr-farty-pants-laugh"];
  for (const [scene, lines] of Object.entries(companyLines)) {
    lines.forEach(([name, text], i) => {
      const frame = dialogueFrame(laugh, scene, i, 0);
      if (frame !== null) {
        assert.equal(name, "Mr. Farty Pants");
        assert.match(text, /^H[ao] h/i);
        assert.equal(dialogueFrame(laugh, scene, i, .64), 0);
        assert.equal(dialogueFrame(laugh, scene, i, 1.28), null);
      }
      assert.equal(frame !== null, ["pies4", "pies12", "pies23", "friends5", "business15"].includes(scene + i));
    });
  }
});

test("the companion punch starts at contact and uses six three-tick poses", () => {
  const fight = actionArt["mr-farty-pants-fight"];
  for (let tick = 0; tick < 18; tick++) assert.equal(punchFrame(fight, 18 - tick), Math.floor(tick / 3));
  assert.equal(punchFrame(fight, 0), null);
  assert.equal(punchFrame(null, 18), null);
});

import { createFartCue, cloudPose } from "../src/render/companyActions.js";
const [gag] = JSON.parse(readFileSync("assets/art-staging/character-animation-batch-7-fart/manifest.json", "utf8")).sheets;

test("pie scene releases sound and cloud together once, then settles without a loop", () => {
  let plays = 0;
  const play = () => plays++;
  assert.equal(createFartCue(gag, "pies", 21, play), null);
  assert.equal(createFartCue(gag, "friends", 17, play), null);
  assert.equal(createFartCue(null, "pies", 22, play), null);
  const cue = createFartCue(gag, "pies", 22, play);
  assert.deepEqual(cue(.449), { action: gag.id, frame: 2, cloud: null });
  assert.equal(plays, 0);
  assert.deepEqual(cue(.450), { action: gag.id, frame: 3, cloud: 0 });
  assert.equal(plays, 1);
  assert.deepEqual([.46, .53, .65, .78, .9].map(t => cue(t).cloud), [0, 1, 2, 3, null]);
  assert.equal(cue(.989).frame, 5);
  assert.equal(cue(.990), null);
  assert.equal(cue(20), null);
  assert.equal(plays, 1);
  assert.match(gag.audio.existingDiscreet, /fart-discreet\.wav$/);
});

test("cloud moves away from the back, with the correct depth on all four facings", () => {
  const [south, north, west, east] = gag.rows.map((_, row) => cloudPose(gag, row, 0));
  assert.ok(south.order < 0 && north.order > 0 && south.height > north.height);
  assert.ok(west.x > 0 && east.x < 0);
  assert.ok(cloudPose(gag, 2, 3).x > west.x && cloudPose(gag, 3, 3).x < east.x);
});

test("Jim occludes the entire grip only when his back is visible", () => {
  const body = sortOrder(10, true);
  const diagonal = { x: 1, y: -1 };
  for (const row of [ROW.north, facingToRow(diagonal, ROW.north)]) {
    const { outline, arm, mug, fist } = gripLayers(body, row);
    assert.ok(sortOrder(10) < outline && outline < arm && arm < mug && mug < fist && fist < body);
  }
  for (const row of [ROW.south, ROW.west, ROW.east, facingToRow(diagonal, ROW.east)]) {
    const { outline, arm, mug, fist } = gripLayers(body, row);
    assert.ok(body < outline && outline < arm && arm < mug && mug < fist);
  }
});

import { ATTACKS, attackTotal, phaseAt, phaseProgress } from "../src/sim/attacks.js";
import { MUGS, DECANTER } from "../src/data/items.js";

test("Smack bends below the beard and keeps the wrist at the projected handle for every tier and row", () => {
  const def = ATTACKS.tankard;
  for (const { reach } of [...MUGS, DECANTER]) {
    for (const [row, facing] of [
      [ROW.south, { x: 0, y: 1 }], [ROW.north, { x: 0, y: -1 }],
      [ROW.east, { x: 1, y: 0 }], [ROW.west, { x: -1, y: 0 }]
    ]) {
      for (let t = 0; t < attackTotal(def); t++) {
        const phase = phaseAt(def, t), progress = phaseProgress(def, t);
        const attack = { facing, kind: "tankard", reach: def.reach * reach, phase, progress };
        const g = gripPose({ facing, attack }, 0, row);
        const height = phase === "windup" ? 1 - 0.06 * progress : 1;
        const x = g.x * PIXELS_PER_UNIT, y = (g.height - g.y) * PIXELS_PER_UNIT;
        const { shoulder, elbow, wrist } = swingJoints(row, height, x, y);
        assert.deepEqual(wrist, [x, y]);
        assert.ok(shoulder[1] + 2.5 <= 17 * height && elbow[1] < shoulder[1]);
        assert.equal(Math.sign(shoulder[0]), g.side);
        // North is occluded by the body. The exposed fist must stay
        // either below the chin or wholly outside the cheek.
        assert.ok(row === ROW.north || y + 3.6 < 16 * height || Math.abs(x) > 10);
        if (phase === "windup" && progress > 0.8) {
          assert.ok(wrist[1] > elbow[1] && Math.abs(x) > 10);
        }
      }
    }
  }
});

test("a diagonal approach uses the displayed shoulder throughout the swing", () => {
  for (const x of [-1, 1]) for (const y of [-1, 1]) {
    const facing = { x, y };
    for (const previous of [ROW.east, ROW.west, ROW.north, ROW.south]) {
      const row = facingToRow(facing, previous);
      const axis = row === ROW.east || row === ROW.west ? { x, y: 0 } : { x: 0, y };
      for (const phase of ["windup", "active", "recovery"]) {
        const pose = f => gripPose({ facing: f, attack: { facing: f, kind: "tankard", phase, reach: 1, progress: 0.6 } }, 0, row);
        assert.deepEqual(pose(facing), pose(axis));
      }
    }
  }
});

test("Jim's optional walking sheet only uses the four diagonal octants", () => {
  for (const [x,y,row] of [[1,1,4],[-1,1,5],[1,-1,6],[-1,-1,7],[0,1,null],[0,-1,null],
    [1,0,null],[-1,0,null],[0,0,null],[1,.3,null],[1,.5,4]]) {
    assert.equal(jackDiagonalRow({x,y}),row);
  }
});


test("combat overlay takes receiver, side padding, active sweep and projectile shapes from snapshot", async () => {
  const {combatOutlines} = await import("../src/render/combatOverlay.js");
  const base = {player:{facing:{x:0,y:1},loadout:{mug:"wooden_tankard"},attack:null},
    enemies:[{x:2,y:3,radius:.45,hp:5,tankardReceiverPad:.125},{x:8,y:8,radius:2,hp:0}],projectiles:[]};
  const before = JSON.stringify(base);
  const width=(shape,i)=>Math.max(...shape.points.map(p=>p[i]))-Math.min(...shape.points.map(p=>p[i]));
  const equal=(a,b)=>assert.ok(Math.abs(a-b)<1e-8,`${a} != ${b}`);
  const [baseShape,flank] = combatOutlines(base);
  assert.equal(baseShape.kind,"receiver"); assert.equal(flank.kind,"flank");
  equal(width(baseShape,0),.9); equal(width(flank,0),1.15);
  equal(width(baseShape,1),width(flank,1)); // no widened forward distance
  assert.equal(JSON.stringify(base),before);
  const player={...base.player,attack:{kind:"tankard",facing:{x:1,y:0},hitbox:{x:5,y:6,r:.6}}};
  const shot={x:7,y:8,dx:1,dy:0,travelled:.4,radius:.3};
  const after=combatOutlines({...base,player,projectiles:[shot]});
  assert.deepEqual(after.map(s=>s.kind),["receiver","swing","projectile","projectile"]); // not a wooden attack
  equal(width(after[1],0),1.2);
  equal(width(after[2],1),.6);
  assert.deepEqual(after[3].points,[[6.6,8],[7,8]]);
});

test("diagonal tankard grip sweeps forward along the latched attack and layers from the correct shoulder", async () => {
  const {gripPose,gripLayers,jackDiagonalRow}=await import("../src/render/anim.js");
  const {swingJoints}=await import("../src/render/tankard.js");
  for (const [x,y] of [[1,1],[1,-1],[-1,1],[-1,-1]]) {
    const f={x:x*Math.SQRT1_2,y:y*Math.SQRT1_2}, row=jackDiagonalRow(f);
    const p={facing:f,attack:{kind:"tankard",phase:"active",progress:.36,reach:.945,facing:f}};
    const grip=gripPose(p,0,row);
    assert.ok(Math.abs(grip.x*f.x+grip.y*f.y-p.attack.reach*.78)<1e-8);
    assert.equal(grip.side,x);
    assert.equal(Math.sign(swingJoints(row,1,0,12).shoulder[0]),x);
    assert.equal(gripLayers(10,row).mug<10,y<0);
  }
});


test("active Foam Splash overlay traces the snapshot's actual scaled radius",async()=>{
  const {combatOutlines}=await import("../src/render/combatOverlay.js");
  const atk={kind:"splash",hitbox:{x:4,y:5,r:2.4}};
  const lines=combatOutlines({player:{attack:atk},enemies:[],projectiles:[]});
  assert.equal(lines.length,1);
  assert.equal(lines[0].points[0][0],6.4);
  assert.deepEqual(combatOutlines({player:{attack:{kind:"splash"}},enemies:[],projectiles:[]}),[]);
});

test("each equipped vessel has distinct loaded artwork and a grip inside its frame", () => {
  const frames = new Set();
  for (const {id} of [...MUGS, DECANTER]) {
    const {file, cell, pivot} = heldWeaponArt(id);
    const png = readFileSync(file);
    const [col,row] = cell || [0,0];
    assert.ok(png.readUInt32BE(16) >= (col+1)*24);
    assert.ok(png.readUInt32BE(20) >= (row+1)*24);
    assert.ok(pivot.x > 0 && pivot.x < 1 && pivot.y > 0 && pivot.y < 1);
    frames.add(JSON.stringify([file,cell]));
  }
  assert.equal(frames.size, MUGS.length + 1);
  assert.equal(heldWeaponArt("copper_brewmaster_mug").pivot, handle);
});

test("the Decanter hangs from the neck and swings its base away from Jim on either side", () => {
  for (const x of [-1,1]) {
    const facing = {x,y:0};
    const p = {facing, guard:{}, loadout:{mug:DECANTER.id}};
    const rest = gripPose(p,0);
    assert.ok((rest.height-rest.y)*PIXELS_PER_UNIT >= 13);
    assert.ok(rest.x*x > 0.5);
    p.attack = {kind:"tankard", facing, phase:"active", progress:0.5, reach:1};
    const swing = gripPose(p,0);
    assert.ok(swing.angle*x > 0);
    p.loadout.mug = "wooden_tankard";
    assert.equal(gripPose(p,0).x,swing.x);
  }
});

test("barred passages use native pairs matching their span in all room registries", () => {
  const rooms = [ROOMS, companyRooms, adventureRoomsFor(null), cellarPreview, buildLastRound(),
    sandboxRooms, brewhandForkRooms].flatMap(r => Object.values(r)).concat(DUNGEON_TEMPLATES.flatMap(t => t.rooms));
  const placements = new Set(), files = new Set();
  for (const room of rooms) for (const gate of room.gates || []) {
    const art = gateArt(room, gate);
    if (!art) continue;
    const key = room.id + "/" + gate.id;
    placements.add(key);
    assert.ok(gate.openWhen && !gate.water && !room.plan?.doors?.[gate.id], key);
    assert.equal(art.side, gate.h > gate.w, key);
    const size = art.side ? [16, gate.h * 16] : [gate.w * 16, 40];
    for (const state of ["closed", "open"]) {
      const def = art[state];
      assert.ok(def.url.endsWith("-" + state + ".png"), key);
      assert.deepEqual(def.size, size, key);
      const png = readFileSync(def.url);
      assert.deepEqual([png.readUInt32BE(16), png.readUInt32BE(20)], size, def.url);
      files.add(def.url);
    }
  }
  assert.equal(placements.size, 101);
  assert.equal(files.size, 18);
  for (const key of ["wild_halls/west_wall", "wild_halls/stoneGrille", "lab_explore/north",
    "dry_orchard/north", "rotten_woods_01/woods-thicket"]) assert.ok(!placements.has(key), key);
});

test("shared rooms use the same gate skins in campaign and practice copies", () => {
  const last = buildLastRound();
  const underworks = DUNGEON_TEMPLATES.find(t => t.id === "dungeon-crawl-v2");
  const skins = room => room.gates.flatMap(g => {
    const art = gateArt(room, g);
    return art ? [[g.id, art.closed.id, art.open.id]] : [];
  });
  for (const [source, copy] of [
    [companyRooms.wild_halls, last.wild_halls],
    [companyRooms.wild_fork, brewhandForkRooms.wild_fork],
    [cellarPreview.dev_root_cellar_v2, adventureRoomsFor(null).dry_root_v2],
    ...underworks.rooms.slice(0, 2).map(room => [room, last[room.id]])
  ]) {
    assert.ok(skins(source).length, source.id);
    assert.deepEqual(skins(source), skins(copy), source.id);
  }
});

test("auto covers laptop, tablet and landscape phones at one scale", () => {
  for (const d of [1, 1.5, 2, 3]) for (const [w,h] of [[1440,900],[1512,982],[844,390],[1024,768],[3440,1440],[1280,800]]) {
    const v = computeView(w,h,d);
    assert.ok(v.width >= w && v.height >= h);
    assert.ok(Math.abs(v.width - v.scale*v.internalW) <= .5 && Math.abs(v.height - v.scale*v.internalH) <= .5);
  }
});
