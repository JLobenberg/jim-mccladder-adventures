import test from "node:test";
import assert from "node:assert/strict";
import { ITEMS } from "../src/data/inventory_items.js";
import { createState, respawn, restoreState } from "../src/sim/state.js";
import { createInventoryMenu } from "../src/ui/inventoryMenu.js";
import { createStory } from "../src/story/story.js";
import { makeSave, makeTransitionSave, sanitizeSave } from "../src/save/save.js";
import { addItem, countOf } from "../src/sim/inventory.js";
import { stepPickups } from "../src/sim/pickups.js";
import { releaseStack, canRelease } from "../src/sim/groundItems.js";

const room = { id:"test", bounds:{ minX:0, minY:0, maxX:12, maxY:12 },
  playerStart:{ x:6, y:6 }, props:[], enemies:[], exits:[{dialogue:"wake",x:6,y:6,w:12,h:12}] };
const stack = { index:0, kind:"hops", qty:3 };
function load(raw, target = room) {
  const state = createState(target);
  restoreState(state, sanitizeSave(JSON.parse(JSON.stringify(raw)), target, 5));
  return state;
}
function menuFor(s) {
  return createInventoryMenu(s.player.inventory, {release:(spec, action) => releaseStack(s, spec, action)});
}

test("drop the selected stack, keep it through retry, travel and save, recover just once", () => {
  const story = createStory(), next = {...room,id:"test2"};
  let s = createState(room);
  addItem(s.player.inventory,"hops",14);
  const menu = menuFor(s);
  menu.stackAction("open");
  menu.move(1,0); menu.move(1,0);
  assert.ok(menu.confirm().changed);
  assert.deepEqual(s.player.inventory.backpack.slice(0,2).map(slot => slot.qty),[7,4]);
  for (let tick=0; tick<2000; tick++) stepPickups(s);
  respawn(s);
  assert.equal(s.pickups.length,1);
  s = load(makeTransitionSave(s,story,{room:next.id,x:3,y:3}),next);
  assert.equal(s.pickups.length,0);
  s = load(makeTransitionSave(s,story,{room:room.id,x:3,y:3}));
  s = load(makeSave(s,story));
  assert.equal(s.pickups.length,1);
  const {x,y} = s.pickups[0];
  Object.assign(s.player,{x,y});
  stepPickups(s); stepPickups(s);
  assert.equal(s.events.filter(e=>e.type==="reclaim").length,1);
  assert.equal(s.collected.size,0);
  s = load(makeSave(s,story));
  assert.equal(countOf(s.player.inventory,"hops"),14);
  assert.equal(s.pickups.length,0);
  assert.equal(s.ground.length,0);
});

test("no partial collection when full and no deduction on unsafe ground or invalid quantities", () => {
  const s = createState(room), inv = s.player.inventory;
  addItem(inv,"hops",100);
  for (const qty of [0,-1,11,NaN,1.5]) assert.ok(releaseStack(s,{...stack,qty},"drop"));
  const wall = {x:6,y:6,w:6,h:6};
  s.colliders.push(wall);
  assert.ok(releaseStack(s,stack,"drop"));
  s.colliders.pop();
  s.hazards.push({x:6,y:6,r:3});
  assert.ok(releaseStack(s,stack,"drop"));
  assert.equal(s.ground.length,0);
  assert.equal(countOf(inv,"hops"),100);
  s.hazards.pop();
  s.colliders.push({x:6,y:6.8,w:5,h:.1});
  assert.equal(releaseStack(s,stack,"drop"),null);
  const {x,y} = s.ground[0];
  assert.ok(y < 6.8,"never put a stack across the fence");
  Object.assign(s.player,{x,y});
  addItem(inv,"hops",1);
  stepPickups(s);
  assert.equal(countOf(inv,"hops"),98);
  assert.equal(s.pickups[0].qty,3);
  assert.equal(s.ground.length,1);
  assert.equal(s.events.at(-1).type,"backpack_full");
});

test("discard needs its own confirmation, rejects stale or repeated actions and backs out safely", () => {
  const s=createState(room), inv=s.player.inventory, menu=menuFor(s);
  addItem(inv,"pub_pretzel",4);
  function warning() {
    menu.stackAction("open");
    menu.move(1,0);
    menu.move(0,1); menu.move(0,1);
    menu.confirm();
    assert.equal(menu.view().manage.active,"cancel");
    assert.equal(menu.view().manage.qty,2);
  }
  warning(); menu.move(1,0); menu.confirm();
  warning(); menu.cancel();
  menu.stackAction("destroy");
  assert.equal(countOf(inv,"pub_pretzel"),4);
  warning(); menu.stackAction("destroy"); menu.stackAction("destroy");
  assert.equal(countOf(inv,"pub_pretzel"),2);
  warning(); inv.backpack[0]={itemId:"water",qty:2};
  assert.equal(menu.stackAction("destroy").sound,"no");
  assert.equal(countOf(inv,"water"),2);
  assert.equal(s.ground.length,0);
});

test("gear, curios, keys, locked items and upgrade parts are protected even in ordinary slots", () => {
  const s=createState(room);
  for (const {id} of ITEMS) {
    if (["hops","water","yeast_clump","spiced_peat","pub_pretzel","fresh_foam_refill","stout_charge_flask","chamomile_flask"].includes(id)) continue;
    assert.equal(canRelease(id),false,id);
    s.player.inventory.backpack[0]={itemId:id,qty:1};
    assert.equal(menuFor(s).stackAction("open").sound,"no");
    for (const action of ["drop","discard"]) assert.ok(releaseStack(s,{index:0,kind:id,qty:1},action));
    assert.equal(s.player.inventory.backpack[0].qty,1);
  }
});

test("old saves start empty and malformed, duplicate and protected ground records are ignored", () => {
  const raw=makeSave(createState(room),createStory());
  delete raw.ground;
  assert.deepEqual(load({...raw,v:1}).ground,[]);
  const valid={id:"pack-0",kind:"water",room:room.id,qty:2,x:4,y:3};
  raw.ground=[valid,valid,null,{...valid,id:"pack-1",kind:"cellar_apron"},
    {...valid,id:"pack-2",qty:11},{...valid,id:"pack-3",x:45}];
  assert.deepEqual(load(raw).ground,[valid]);
});
