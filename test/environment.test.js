import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { decodePng } from "../tools/png.mjs";
import { ROOMS } from "../src/data/rooms.js";
import { companyRooms } from "../src/data/company.js";
import { cellarTile, dressRoom, frameAt, hedgeArt, surfaceGrid } from "../src/render/environment.js";

const root = "assets/art-staging/environmental-batch-";
const read = (path) => JSON.parse(readFileSync(root + path));
const { animations } = read("6/manifest.json");

test("each environmental loop samples complete native frames at its own rate", () => {
  for (const a of animations) {
    const { width, height } = decodePng(readFileSync(root + "6/" + a.file));
    assert.deepEqual([width, height], [a.frameSize[0] * a.frameCount, a.frameSize[1]]);
    for (let i = 0; i <= a.frameCount; i++) {
      assert.equal(frameAt(a, (i + 0.5) / a.fps), i % a.frameCount);
      assert.equal(frameAt(a, (i + 0.5) / a.fps, 1), (i + 1) % a.frameCount);
    }
  }
});

test("decorations leave room data intact and village paving stops at the bridge", () => {
  for (const room of Object.values({ ...ROOMS, ...companyRooms })) {
    const before = JSON.stringify(room);
    const grid = surfaceGrid(room);
    dressRoom(room, (id, x, y) => {
      assert.ok(
        animations.some((a) => a.id === id),
        id
      );
      assert.ok(x >= 0 && y >= 0 && x < grid.w && y < grid.h);
    });
    if (room.bridge) {
      assert.equal(grid.cells[18][24], "stone");
      assert.equal(grid.cells[room.bridge.y][24], "path");
    }
    assert.equal(JSON.stringify(room), before);
  }
});

test("woodland hedge end caps face the brewery gate gap, leaving the key stump intact", () => {
  const room = ROOMS.rotten_woods_01;
  const at = (x) => room.props.find((p) => p.x === x && p.y === 2.5 && p.id === "bush-a");
  assert.equal(hedgeArt(room, at(15.5)), "hedge-cap-right");
  assert.equal(hedgeArt(room, at(20.5)), "hedge-cap-left");
  assert.equal(
    hedgeArt(
      room,
      room.props.find((p) => p.art === "stump-with-key")
    ),
    null
  );
});

test("brewery drain connectors meet on both sides and form closed circuits", () => {
  const floor = read("5/tiles/cellar-atlas.json");
  const connections = (x, y) =>
    Object.values(floor.details).find((d) => String(d.tile) === String(cellarTile(floor, x, y)))?.connections || [];
  const sides = { north: [0, -1, "south"], south: [0, 1, "north"], west: [-1, 0, "east"], east: [1, 0, "west"] };
  let tiles = 0;
  for (let x = 0; x < 40; x++)
    for (let y = 0; y < 32; y++) {
      const edges = connections(x, y);
      if (edges.length) tiles++;
      for (const edge of edges) {
        const [dx, dy, other] = sides[edge];
        assert.ok(connections(x + dx, y + dy).includes(other));
      }
    }
  assert.equal(tiles, 24);
});

test("Jim's old yellow pint is absent from every carrying frame", () => {
  const { data, width, height } = decodePng(readFileSync("assets/sprites/jack.png"));
  assert.deepEqual([width, height], [120, 128]);
  for (const row of [0, 2, 3])
    for (let col = 0; col < 5; col++) {
      const x = col * 24 + (row === 2 ? 3 : 20);
      for (let y = 19; y <= 25; y++) assert.equal(data[4 * ((row * 32 + y) * width + x) + 3], 0);
    }
});

test("valley scenery is cached and leaves the campaign maps and quest props intact", async () => {
  const { createValleyArt } = await import("../src/render/valleyArt.js");
  const { buildWorld } = await import("../src/data/test5/index.js");
  const defs = JSON.parse(readFileSync("assets/props/manifest.json")).props;
  const canvas = () => ({ getContext: () => ({ fillRect(){}, translate(){}, scale(){} }) });
  for (const room of Object.values(buildWorld())) {
    const before = JSON.stringify(room);
    const art = createValleyArt(room, canvas);
    if (room.id !== "dry_fields" && room.id !== "dry_forest") {
      assert.equal(art, null);
      continue;
    }
    assert.equal(createValleyArt({...room,test5:false},canvas),null);
    const grid = surfaceGrid(room);
    art.ground({...canvas().getContext(),canvas:{},getImageData:()=>({data:[]}),putImageData(){}},grid);
    assert.deepEqual(grid,surfaceGrid(room));
    if (room.id==="dry_forest") {
      const east=room.exits.find(e=>e.id==="east");
      const strokes=[];
      art.portal({fillRect(...args){strokes.push(args);}});
      const right=Math.round((east.x+east.w/2)*16), middle=east.y*16;
      for(const sign of [-1,1]) assert.ok(strokes.some(([x,y,w])=>x+w===right && y===middle+sign*9));
    } else assert.equal(art.portal,null);
    const cache = new Set();
    for (const p of room.props) {
      const def = defs.find(d=>d.id===p.id);
      const replacement = art.prop(p,def);
      if (p.art || !/^(tree-|fence-h-a)/.test(p.id)) assert.equal(replacement,null);
      if (replacement) {
        cache.add(replacement);
        assert.equal(art.prop(p,def),replacement);
        if (p.id.startsWith("tree-")) assert.deepEqual(replacement.size,def.size);
      }
    }
    assert.ok(cache.size && cache.size<=8);
    assert.equal(JSON.stringify(room),before);
  }
});
