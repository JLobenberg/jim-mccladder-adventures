// Headless tests: run with `node --test test/sim.test.js` (no browser, no Three.js).
import { test } from "node:test";
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

import room from "../src/data/room01.js";
import { createState, step, createAccumulator, indexDefs, buildColliders, buildTriggers } from "../src/sim/index.js";
import { resolveCircleAabb } from "../src/sim/collision.js";
import { intentFromKeys } from "../src/input/keyboard.js";

const DT = 1 / 60;
const near = (a, b, eps = 1e-9) => assert.ok(Math.abs(a - b) <= eps, `${a} !~ ${b}`);

// A tiny open room for movement tests, so scenery can't interfere.
const openRoom = (extra = []) => ({
  id: "test",
  bounds: { minX: 0, minY: 0, maxX: 100, maxY: 100 },
  playerStart: { x: 50, y: 50 },
  obstacles: extra
});
const run = (state, intent, ticks) => { for (let i = 0; i < ticks; i++) step(state, intent, DT); };

test("diagonal speed equals cardinal speed", () => {
  const a = createState(openRoom());
  const b = createState(openRoom());
  run(a, { moveX: 1, moveY: 0 }, 60);
  run(b, { moveX: 1, moveY: 1 }, 60);
  const distA = Math.hypot(a.player.x - 50, a.player.y - 50);
  const distB = Math.hypot(b.player.x - 50, b.player.y - 50);
  near(distA, distB, 1e-6);
  near(distA, a.player.speed, 1e-6); // 1 second at `speed` units/sec
});

test("facing tracks movement and persists when idle", () => {
  const s = createState(openRoom());
  run(s, { moveX: -1, moveY: 0 }, 3);
  assert.deepEqual(s.player.facing, { x: -1, y: 0 });
  run(s, { moveX: 0, moveY: 0 }, 5);
  assert.deepEqual(s.player.facing, { x: -1, y: 0 });
  run(s, { moveX: 1, moveY: 1 }, 1);
  near(s.player.facing.x, Math.SQRT1_2);
  near(s.player.facing.y, Math.SQRT1_2);
});

test("player cannot leave the room bounds", () => {
  const s = createState(openRoom());
  run(s, { moveX: 1, moveY: 1 }, 1800);
  near(s.player.x, 100 - s.player.radius, 1e-9);
  near(s.player.y, 100 - s.player.radius, 1e-9);
  run(s, { moveX: -1, moveY: -1 }, 3600);
  near(s.player.x, s.player.radius, 1e-9);
  near(s.player.y, s.player.radius, 1e-9);
});

test("walls block movement and the player slides along them", () => {
  // Vertical wall just east of the player; push diagonally into it.
  const wall = { id: "w", kind: "wall", x: 55, y: 50, w: 2, h: 40 };
  const s = createState(openRoom([wall]));
  run(s, { moveX: 1, moveY: 1 }, 120); // 2 seconds
  const wallWestFace = 55 - 1;
  assert.ok(s.player.x <= wallWestFace - s.player.radius + 1e-9, "must not enter wall");
  assert.ok(s.player.y > 50 + 3, "must keep sliding south along the wall");
});

test("a thin wall cannot be tunnelled through", () => {
  const wall = { id: "w", kind: "wall", x: 55, y: 50, w: 0.2, h: 40 };
  const s = createState(openRoom([wall]));
  run(s, { moveX: 1, moveY: 0 }, 600);
  assert.ok(s.player.x < 55, "stayed on the west side");
});

test("centre inside a box is pushed out", () => {
  const c = { x: 10.1, y: 10 };
  const hit = resolveCircleAabb(c, 0.4, { x: 10, y: 10, w: 2, h: 2 });
  assert.ok(hit);
  assert.ok(c.x >= 11.4 - 1e-9, "exited through the nearest face (east)");
});

// Real prop definitions, read from the manifests exactly as the browser loader would.
const readJson = (p) => JSON.parse(readFileSync(p, "utf8"));
const realDefs = () => ({
  ...indexDefs(readJson("assets/props/manifest.json"), "props", "./assets"),
  ...indexDefs(readJson("assets/buildings/manifest.json"), "buildings", "./assets")
});

test("starter room: start position is clear of every collider", () => {
  const s = createState(room, realDefs());
  const p = s.player;
  assert.ok(s.colliders.length > 0, "room should have colliders");
  for (const o of s.colliders) {
    const probe = { x: p.x, y: p.y };
    assert.equal(resolveCircleAabb(probe, p.radius, o), false, `start overlaps ${o.id}`);
  }
});

test("starter room is consistent with the asset manifests", () => {
  const defs = realDefs();
  const b = room.bounds;
  for (const p of room.props) {
    assert.ok(defs[p.id], `unknown prop id "${p.id}"`);
    assert.ok(p.x >= b.minX && p.x <= b.maxX && p.y >= b.minY && p.y <= b.maxY, `${p.id} at (${p.x}, ${p.y}) is outside the room`);
  }
  // terrain map matches the room size and only uses legend characters
  const rows = room.terrain.rows;
  assert.equal(rows.length, b.maxY - b.minY, "terrain row count");
  for (const r of rows) assert.equal(r.length, b.maxX - b.minX, "terrain row width");
  for (const ch of rows.join("")) assert.ok(room.terrain.legend[ch], `terrain char "${ch}" not in legend`);
});

test("prop colliders come from manifest footprints, anchored at the south edge", () => {
  const defs = { crate: { id: "crate", category: "props", blocks: true, footprint: { w: 2, d: 1 } },
                 flower: { id: "flower", category: "props", blocks: false, footprint: { w: 1, d: 1 } } };
  const r = { id: "t", props: [{ id: "crate", x: 10, y: 20 }, { id: "flower", x: 5, y: 5 }] };
  const cs = buildColliders(r, defs);
  assert.equal(cs.length, 1, "non-blocking props make no collider");
  assert.deepEqual([cs[0].x, cs[0].y, cs[0].w, cs[0].h], [10, 19.5, 2, 1]); // centre is d/2 north of the anchor
  assert.throws(() => buildColliders({ id: "t", props: [{ id: "nope", x: 0, y: 0 }] }, defs), /unknown prop id "nope"/);
});

test("door triggers sit just south of the building's footprint", () => {
  const defs = { hut: { id: "hut", category: "buildings", blocks: true, footprint: { w: 4, d: 3 },
                        doors: [{ id: "front", x: 1, w: 1, d: 0.5, target: "inside" }] } };
  const t = buildTriggers({ id: "t", props: [{ id: "hut", x: 10, y: 20 }] }, defs);
  assert.deepEqual([t[0].x, t[0].y, t[0].w, t[0].h, t[0].target], [11, 20.25, 1, 0.5, "inside"]);
});

test("player collides with a prop footprint, not with its (overhanging) art", () => {
  const defs = { tree: { id: "tree", category: "props", blocks: true, footprint: { w: 0.75, d: 0.5 } } };
  const r = { id: "t", bounds: { minX: 0, minY: 0, maxX: 50, maxY: 50 }, playerStart: { x: 25, y: 30 },
              props: [{ id: "tree", x: 25, y: 20 }], obstacles: [] };
  const s = createState(r, defs);
  run(s, { moveX: 0, moveY: -1 }, 600); // walk north into the trunk
  // trunk footprint spans y 19.5..20 at x 24.625..25.375; the circle stops 0.4 south of it
  near(s.player.y, 20 + s.player.radius, 1e-6);
});

test("movement is frame-rate independent (fixed timestep)", () => {
  const simulate = (hz, seconds) => {
    const s = createState(openRoom());
    const acc = createAccumulator({ dt: DT });
    const frame = 1 / hz;
    for (let i = 0; i < hz * seconds; i++) {
      acc.advance(frame, (dt) => step(s, { moveX: 1, moveY: 0 }, dt));
    }
    return s.player.x;
  };
  const x60 = simulate(60, 2);
  const x144 = simulate(144, 2);
  const x30 = simulate(30, 2);
  // Differences come only from leftover partial ticks: at most one tick of travel.
  const oneTick = 6 * DT;
  assert.ok(Math.abs(x60 - x144) <= oneTick + 1e-9, `60 vs 144: ${x60} ${x144}`);
  assert.ok(Math.abs(x60 - x30) <= oneTick + 1e-9, `60 vs 30: ${x60} ${x30}`);
});

test("accumulator clamps huge frames (background tab)", () => {
  const acc = createAccumulator({ dt: DT, maxFrame: 0.25 });
  let n = 0;
  acc.advance(30, () => n++); // 30 s hiccup
  assert.ok(n <= Math.ceil(0.25 / DT), `ran ${n} steps`);
});

test("keyboard intent: opposing keys cancel, normal keys map", () => {
  assert.deepEqual(intentFromKeys(new Set(["ArrowLeft", "ArrowRight"])), { moveX: 0, moveY: 0, attack: false, ranged: false, splash: false, dodge: false, block: false });
  assert.deepEqual(intentFromKeys(new Set(["ArrowUp", "ArrowRight"])), { moveX: 1, moveY: -1, attack: false, ranged: false, splash: false, dodge: false, block: false });
  assert.deepEqual(intentFromKeys(new Set(["ArrowDown"])), { moveX: 0, moveY: 1, attack: false, ranged: false, splash: false, dodge: false, block: false });
  assert.deepEqual(intentFromKeys(new Set()), { moveX: 0, moveY: 0, attack: false, ranged: false, splash: false, dodge: false, block: false });
});

test("separation of concerns: sim and input never import three/render/DOM", () => {
  const files = [];
  for (const dir of ["src/sim", "src/data", "src/data/world", "src/world"]) {
    for (const f of readdirSync(dir)) if (f.endsWith(".js")) files.push(join(dir, f));
  }
  for (const f of files) {
    const src = readFileSync(f, "utf8");
    assert.ok(!/from\s+["']three["']|import\s+["']three["']/.test(src), `${f} imports three`);
    assert.ok(!/\/render\//.test(src), `${f} reaches into render/`);
    assert.ok(!/\b(document|window|requestAnimationFrame)\b/.test(src.replace(/\/\/.*$/gm, "")),
      `${f} touches the DOM/browser`);
  }
  const kb = readFileSync("src/input/keyboard.js", "utf8");
  assert.ok(!/three|\/sim\/|\/render\//.test(kb.replace(/\/\/.*$/gm, "")), "input must stay independent");
});

// ---- render-side animation helpers (pure; no Three.js) ----
import { facingToRow, frameColumn, ROW } from "../src/render/anim.js";

test("facing maps to the 4 art directions; diagonals keep the previous row", () => {
  assert.equal(facingToRow({ x: 0, y: 1 }), ROW.south);
  assert.equal(facingToRow({ x: 0, y: -1 }), ROW.north);
  assert.equal(facingToRow({ x: -1, y: 0 }), ROW.west);
  assert.equal(facingToRow({ x: 1, y: 0 }), ROW.east);
  const d = Math.SQRT1_2;
  assert.equal(facingToRow({ x: d, y: d }, ROW.south), ROW.south); // keeps south
  assert.equal(facingToRow({ x: d, y: d }, ROW.east), ROW.east);   // keeps east
  assert.equal(facingToRow({ x: d, y: d }, ROW.north), ROW.east);  // neither valid -> horizontal
});

test("walk cycle: idle is column 0, walking cycles columns 1-4", () => {
  assert.equal(frameColumn(false, 5), 0);
  const cols = new Set();
  for (let t = 0; t < 1; t += 0.01) cols.add(frameColumn(true, t));
  assert.deepEqual([...cols].sort(), [1, 2, 3, 4]);
});

import { guardFacing, guardUp } from "../src/sim/damage.js";
import { jackDiagonalRow } from "../src/render/anim.js";

test("Adventure guard locks all eight headings through raise, strafe and idle release", () => {
  for (const moveX of [-1,0,1]) for (const moveY of [-1,0,1]) {
    if (!moveX && !moveY) continue;
    const s=createState({...openRoom(),test5:true,eightWayTankard:true}), p=s.player;
    step(s,{moveX,moveY},DT);
    const facing={...p.facing}, aim={...p.aim}, row=jackDiagonalRow(facing);
    const turn={moveX:-moveY,moveY:moveX};
    for(let i=0;i<10;i++){
      step(s,{...turn,block:true},DT);
      assert.deepEqual(p.facing,facing);
      assert.deepEqual(p.aim,aim);
      assert.equal(jackDiagonalRow(p.facing),row);
    }
    assert.ok(guardUp(p));
    if(moveX) assert.ok(guardFacing(p,p.x+moveX,p.y));
    if(moveY) assert.ok(guardFacing(p,p.x,p.y+moveY));
    assert.ok(!guardFacing(p,p.x-moveY,p.y+moveX));
    step(s,{moveX:0,moveY:0},DT);
    assert.deepEqual(p.facing,facing);
    step(s,turn,DT);
    assert.notDeepEqual(p.facing,facing);
  }
});

test("campaign guard acquires the nearest visible hostile only within its initial three sectors",()=>{
  const enemy=(id,x,y)=>({id,x:50+x,y:50+y,kind:"grunt"});
  const guard={moveX:0,moveY:0,block:true};
  for(const diagonal of [false,true]){
    const s=createState({...openRoom(),test5:true,eightWayTankard:true,enemies:[
      enemy("behind",0,-1.5),enemy("outside",diagonal?-1.5:1.5,diagonal?1.5:0),
      enemy("far",0,5),enemy("near",2,diagonal?0:2)
    ]});
    const p=s.player, e=s.enemies.at(-1);
    p.facing=diagonal?{x:Math.SQRT1_2,y:Math.SQRT1_2}:{x:0,y:1};
    step(s,guard,DT);
    assert.equal(p.guardTarget,"near");
    assert.ok(p.facing.x>.7);
    assert.equal(p.facing.y,diagonal?0:Math.SQRT1_2);
    Object.assign(e,{x:50,y:53});
    step(s,guard,DT);
    assert.deepEqual(p.facing,{x:0,y:1});
    e.hp=0;
    step(s,guard,DT);
    assert.equal(p.guardTarget,null);
    step(s,guard,DT);
    assert.equal(p.guardTarget,null);
    step(s,{moveX:0,moveY:0},DT);
    assert.equal(p.guardOrigin,null);
  }
  const s=createState({...openRoom(),test5:true,enemies:[enemy("hidden",0,4),enemy("distant",8,8),enemy("back",0,-2)]});
  s.colliders.push({x:50,y:52,w:2,h:1});
  step(s,guard,DT);
  assert.equal(s.player.guardTarget,null);
  assert.deepEqual(s.player.facing,{x:0,y:1});
});
