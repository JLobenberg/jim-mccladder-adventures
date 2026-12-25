import test from "node:test";
import assert from "node:assert/strict";
import { getJson, decodeImage } from "../src/areaLoad.js";
import { returnDirection, suppressReturn } from "../src/input/landing.js";
import { buildLastRound } from "../src/data/lastRound.js";

test("room manifest retries network, HTTP and truncated JSON failures with fresh data", async () => {
  for (const fail of [() => { throw Error("offline"); }, () => new Response("",{status:503}),
    () => new Response("{")]) {
    const modes = [];
    const data = await getJson("room.json",false,(_,options) => {
      modes.push(options.cache);
      return modes.length === 1 ? fail() : new Response('{"floor":2}');
    });
    assert.deepEqual(data,{floor:2});
    assert.deepEqual(modes,["default","reload"]);
  }
});

test("missing optional artwork falls back, missing required data stops startup after two tries", async () => {
  let calls = 0;
  const missing = () => { calls++; return new Response("",{status:404}); };
  assert.equal(await getJson("optional",true,missing),null);
  assert.equal(calls,1);
  await assert.rejects(getJson("floor",false,missing),/floor/);
  assert.equal(calls,3);
  assert.equal(await getJson("optional",true,() => Promise.reject(Error("offline"))),null);
});

test("a stalled image cannot keep floor preparation pending forever", async () => {
  await assert.rejects(decodeImage({src:"floor.png",decode:()=>new Promise(()=>{})},10),/floor.png/);
});

const rooms = buildLastRound();
const pad = y => ({intent:{moveY:y,moveX:0},presses:["down","a"]});
test("both Labyrinth landings absorb a continuous return hold until released",()=>{
  for (const [from,id] of [["wild_halls","Down"],["wild_depths","Up"]]) {
    const {to} = rooms[from].exits.find(e=>e.id===id);
    let guard = returnDirection(rooms[to.room],to,from);
    for(let i=0;i<180;i++) {
      const sample = pad(1);
      guard = suppressReturn(sample,guard);
      assert.equal(sample.intent.moveY,0);
      assert.deepEqual(sample.presses,["a"]);
    }
    guard = suppressReturn(pad(0),guard);
    const deliberate = pad(1);
    assert.equal(suppressReturn(deliberate,guard),null);
    assert.equal(deliberate.intent.moveY,1);
  }
});

test("moving away from a return stair or walking through into the next room is immediate",()=>{
  const {to} = rooms.uw_1.exits.find(e=>e.id==="Down");
  const guard = returnDirection(rooms.uw_2,to,"uw_1");
  const forward = pad(-1);
  assert.equal(suppressReturn(forward,guard),null);
  assert.equal(forward.intent.moveY,-1);
  assert.equal(returnDirection(rooms.uw_2,to,"uw_3"),null);
});
