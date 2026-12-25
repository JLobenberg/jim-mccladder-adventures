import { RECIPES } from "../src/data/recipes.js";
import test from "node:test";
import assert from "node:assert/strict";
import { balance, settlePayments, trade, stock } from "../src/sim/market.js";
import { createMarket, marketHtml } from "../src/ui/market.js";
import { createInventoryMenu } from "../src/ui/inventoryMenu.js";
import { createInventory, sanitizeInventory, addItem, countOf, craft } from "../src/sim/inventory.js";
import { createState, restoreState, respawn } from "../src/sim/state.js";
import { ITEMS } from "../src/data/inventory_items.js";
import { makeSave, makeTransitionSave, sanitizeSave } from "../src/save/save.js";
import { createStory } from "../src/story/story.js";
import { stepPickups } from "../src/sim/pickups.js";
import { releaseStack } from "../src/sim/groundItems.js";
import { companyRooms } from "../src/data/company.js";
import { findInteractable } from "../src/sim/interact.js";

const room = { id:"market", bounds:{minX:0,minY:0,maxX:15,maxY:15},
  playerStart:{x:7,y:7}, enemies:[], props:[] };
function read(save, target=room) {
  const data = sanitizeSave(JSON.parse(JSON.stringify(save)),target,5);
  const story = createStory(), s = createState(target);
  story.load(data.story);
  restoreState(s,data);
  settlePayments(story);
  return { s, story, inv:s.player.inventory };
}

test("the pie table uses the village's existing solid footprint and interaction", () => {
  const village = companyRooms.dry_village;
  const table = village.props.find(p => p.id === "pie-table");
  const p = { x:table.x, y:table.y + .5, radius:.4, facing:{x:0,y:-1} };
  assert.ok(findInteractable({...village,player:p}).target.device.market);
  assert.equal(village.interactables.filter(i => i.device?.market).length,1);
});

test("old saves receive only earned coin, once per milestone and independently per run", () => {
  const original = createState(room);
  addItem(original.player.inventory,"iron_band");
  const raw = makeSave(original,createStory({co_assist:true,co_fields_clear:true,root_done:true}));
  delete raw.inventory.packTier;
  for (const v of [1,2]) {
    const {s,inv,story} = read({...raw,v});
    assert.equal(balance(story),32);
    assert.equal(inv.backpack.length,10);
    assert.equal(countOf(inv,"iron_band"),1);
    assert.deepEqual(inv.keyItems,[]);
    assert.equal(settlePayments(story),0);
    assert.ok(trade(inv,story,"Buy","water").ok);
    const restored = read(makeSave(s,story));
    assert.equal(balance(restored.story),30);
    assert.equal(countOf(restored.inv,"water"),1);
  }
  const fresh = createStory();
  assert.equal(settlePayments(fresh),12);
  fresh.apply({co_assist:true});
  assert.equal(settlePayments(fresh),8);
  assert.equal(settlePayments(fresh),0);
  assert.equal(balance(fresh),20);
  const legacy = {...raw,v:1};
  delete legacy.inventory;
  assert.deepEqual(read(legacy).inv,createInventory());
});

test("failed buys, sales, repeated upgrades and insufficient funds are atomic", () => {
  const inv=createInventory(), story=createStory({co_assist:true});
  settlePayments(story);
  addItem(inv,"hops",100);
  const before=structuredClone(inv);
  assert.equal(trade(inv,story,"Buy","water").ok,false);
  assert.equal(trade(inv,story,"Sell","spiced_peat").ok,false);
  assert.deepEqual(inv,before);
  assert.equal(balance(story),20);
  assert.ok(trade(inv,story,"Upgrade","reinforced").ok);
  assert.equal(inv.backpack.length,15);
  assert.deepEqual(inv.backpack.slice(0,10),before.backpack);
  assert.equal(trade(inv,story,"Upgrade","reinforced").ok,false);
  assert.equal(trade(inv,story,"Buy","pub_pretzel").ok,false);
  assert.equal(balance(story),2);
  assert.equal(countOf(inv,"pub_pretzel"),0);
  assert.ok(trade(inv,story,"Buy","water").ok);
  assert.equal(balance(story),0);
});

test("tier expands before slot readback, survives travel, crafting, drop, reclaim and retry", () => {
  const s=createState(room), story=createStory({co_assist:true});
  const inv=s.player.inventory, menu=createInventoryMenu(inv,{});
  settlePayments(story);
  addItem(inv,"hops",100);
  trade(inv,story,"Upgrade","reinforced");
  addItem(inv,"water",41);
  assert.equal(menu.view().rows,3);
  menu.setCursor(14);
  assert.equal(menu.cursor,14);
  assert.equal(releaseStack(s,{index:14,kind:"water",qty:1},"drop"),null);
  const next = {...room,id:"next"};
  const away=read(makeTransitionSave(s,story,{room:"next",x:5,y:5}),next);
  const back=read(makeTransitionSave(away.s,away.story,{room:"market",x:7,y:7}));
  respawn(back.s);
  const {x,y}=back.s.pickups[0];
  Object.assign(back.s.player,{x,y});
  stepPickups(back.s);
  const loaded=read(makeSave(back.s,back.story));
  assert.equal(balance(loaded.story),2);
  assert.equal(loaded.inv.backpack[14].itemId,"water");
  assert.equal(countOf(loaded.inv,"water"),41);
  assert.equal(loaded.s.ground.length,0);
  assert.ok(craft(loaded.inv,"water","hops",{}).ok);
  assert.equal(loaded.inv.backpack[14].itemId,"fresh_foam_refill");
  for (const tier of [undefined,0,true,"1",2,-1])
    assert.equal(sanitizeInventory({packTier:tier,backpack:inv.backpack}).backpack.length,10);
});

test("every held ordinary item sells at the market without changing purchase or upgrade stock", () => {
  const fixed = structuredClone(stock);
  for (const {id,keyItem} of ITEMS) {
    const story=createStory(), inv=createInventory();
    settlePayments(story);
    addItem(inv,id);
    const menu=createMarket(inv,story,()=>{},()=>{});
    menu.select("Sell");
    const {rows}=menu.view();
    if (keyItem) {
      assert.deepEqual(rows,[]);
      assert.equal(trade(inv,story,"Sell",id).ok,false,id);
      assert.deepEqual(inv.keyItems,[id]);
      assert.equal(balance(story),12);
      continue;
    }
    assert.deepEqual(rows.map(r=>r.id),[id]);
    const price=rows[0].price;
    assert.ok(Number.isInteger(price) && price>0);
    menu.select(id);
    menu.select("yes");
    assert.equal(balance(story),12+price,id);
    assert.equal(countOf(inv,id),0);
    assert.deepEqual(menu.view().rows,[]);
    assert.deepEqual(stock,fixed);
    menu.select("Buy");
    assert.deepEqual(menu.view().rows.map(r=>r.id),fixed.Buy.map(r=>r.id));
  }
});

test("selling purchases or crafting with purchased supplies never turns a profit",()=>{
  const price=id=>stock.Sell.find(r=>r.id===id).price;
  for (const row of stock.Buy) assert.ok(price(row.id)<row.price);
  for (const {inputs,output,category} of RECIPES) {
    if (category==="weapon_upgrade") continue;
    const value=inputs.reduce((sum,i)=>sum+price(i.itemId)*i.qty,0);
    assert.ok(price(output.itemId)*output.qty<=value,output.itemId);
  }
});

test("sell across stacks, preview changes, default to Cancel, save once and reload without touching quest supplies",()=>{
  const s=createState(room),inv=s.player.inventory;
  const story=createStory({round_hops:true,round_water:true,round_vessel:true,tc3_bitter_book:true});
  settlePayments(story);
  addItem(inv,"hops",13);
  addItem(inv,"mason_ledger");
  addItem(inv,"water",1);
  let saves=0;
  const m=createMarket(inv,story,()=>{},()=>saves++);
  const press=(...keys)=>keys.forEach(k=>m.input(k));
  press("ArrowRight","Enter","ArrowDown");
  assert.equal(m.view().pending.qty,1);
  press("ArrowRight","ArrowUp");
  assert.equal(m.view().yes,false);
  press("Enter");
  assert.equal(saves,0);
  press("Enter",...Array(10).fill("ArrowUp"));
  assert.equal(m.view().pending.qty,11);
  assert.match(marketHtml(m.view(),"pad",()=>""),/In pack 13 → 2/);
  press("ArrowRight","Enter");
  m.select("yes");
  assert.equal(saves,1);
  const restored=read(makeSave(s,story));
  assert.equal(balance(restored.story),23);
  assert.equal(countOf(restored.inv,"hops"),2);
  assert.equal(countOf(restored.inv,"water"),1);
  assert.deepEqual(restored.inv.keyItems,["mason_ledger"]);
  for (const flag of ["round_hops","round_water","round_vessel","tc3_bitter_book"])
    assert.equal(restored.story.get(flag),true);
  press("ArrowUp","Enter","ArrowRight","Enter");
  assert.equal(m.view().cursor,0);
  assert.equal(m.view().rows[0].id,"hops");
  press("Enter","ArrowUp","ArrowUp");
  assert.equal(m.view().pending.qty,2);
  press("ArrowRight","Enter","ArrowDown","ArrowUp","Enter");
  assert.equal(m.view().cursor,0);
  assert.match(marketHtml(m.view(),"keys",()=>""),/Nothing to sell/);
  assert.equal(saves,3);
});

test("stale sales never switch to an adjacent row, an altered quantity or a new balance",()=>{
  const inv=createInventory(),story=createStory();
  addItem(inv,"water",3);
  addItem(inv,"iron_band",1);
  const m=createMarket(inv,story,()=>{},()=>assert.fail("stale trade saved"));
  m.select("Sell");
  m.select(0);
  inv.backpack[0].qty=2;
  m.select("yes");
  assert.equal(countOf(inv,"water"),2);
  m.select(0);
  inv.backpack[0]=null;
  assert.equal(m.view().pending.id,"water");
  m.select("yes");
  assert.equal(countOf(inv,"iron_band"),1);
  m.select(0);
  story.apply({schnitzel_coin:1});
  m.select("yes");
  assert.equal(balance(story),1);
  assert.equal(countOf(inv,"iron_band"),1);
});

test("invalid quantities, equipped vessels and over-cap sales are atomic",()=>{
  const inv=createInventory(), story=createStory({schnitzel_coin:999998});
  addItem(inv,"water",4);
  for(const n of [null,-1,0,1.5,NaN,Infinity,"2",2,5])
    assert.equal(trade(inv,story,"Sell","water",n).ok,false);
  assert.equal(trade(inv,story,"Sell","wooden_tankard").ok,false);
  assert.equal(trade(inv,story,"Buy","water",2).ok,false);
  assert.equal(countOf(inv,"water"),4);
  assert.equal(balance(story),999998);
  assert.ok(trade(inv,story,"Sell","water").ok);
  assert.equal(balance(story),999999);
  assert.equal(trade(inv,story,"Sell","water").ok,false);
  assert.equal(countOf(inv,"water"),3);
});

test("market confirmation starts on Cancel, rechecks stock and commits a sale once", () => {
  const story=createStory(), inv=createInventory();
  let saves=0;
  const menu=createMarket(inv,story,()=>{},()=>saves++);
  addItem(inv,"spiced_peat",2);
  menu.input("ArrowRight");
  menu.input("Enter");
  assert.equal(menu.view().yes,false);
  menu.input("Enter");
  assert.equal(balance(story),0);
  menu.select(0);
  menu.select("yes");
  menu.select("yes");
  assert.equal(balance(story),2);
  assert.equal(countOf(inv,"spiced_peat"),1);
  menu.select(0);
  inv.backpack[0]=null;
  menu.select("yes");
  assert.equal(saves,1);
  assert.equal(balance(story),2);
});

test("Schnitzelcoin labels reflect the existing balance, shortfall and price",()=>{
  const story=createStory({schnitzel_coin:1}),inv=createInventory();
  const menu=createMarket(inv,story,()=>{},()=>{});
  const html=()=>marketHtml(menu.view(),"keys",()=>"");
  assert.match(html(),/1 Schnitzelcoin</);
  assert.equal(menu.view().rows[0].error,"Need 1 more Schnitzelcoin.");
  assert.equal(menu.view().rows[1].error,"Need 2 more Schnitzelcoins.");
  story.apply({schnitzel_coin:12});
  menu.select(0);
  assert.match(html(),/12 Schnitzelcoins</);
  assert.match(html(),/Schnitzelcoins · 12 → 10/);
  assert.equal(balance(story),12);
  menu.select("yes");
  assert.equal(balance(story),10);
  assert.equal(countOf(inv,"water"),1);
});

import { buildTown, restoreTownLayout, arrivalShot } from "../src/data/world/tradeTown.js";
import { catalogue, counters } from "../src/sim/market.js";
import { resolveWorld } from "../src/sim/collision.js";
import { indexDefs } from "../src/sim/props.js";
import { readFileSync, existsSync } from "node:fs";

test("Trade Town counters share Sell and key protection but reject another stall's stock",()=>{
  for(const key of Object.keys(counters)){
    const inv=createInventory(), story=createStory({schnitzel_coin:36});
    addItem(inv,"master_tap_key",1);
    assert.equal(catalogue(key).Sell,stock.Sell);
    assert.equal(trade(inv,story,"Sell","master_tap_key",1,key).ok,false);
    assert.equal(trade(inv,story,"Buy","iron_band",1,key).ok,key==="fittings");
    for(const {id} of catalogue(key).Buy){
      assert.ok(trade(inv,story,"Buy",id,1,key).ok,id);
      assert.ok(trade(inv,story,"Sell",id,1,key).ok,id);
    }
    assert.equal(trade(inv,story,"Upgrade","reinforced",1,key).ok,key==="fittings");
    assert.deepEqual(inv.keyItems,["master_tap_key"]);
  }
});

test("Trade Town connects every door, conversation, ledger and counter on foot",()=>{
  const defs=indexDefs(JSON.parse(readFileSync("assets/props/manifest.json")),"props");
  const characters={},world=buildTown(characters);
  assert.equal(Object.keys(world).length,25);
  for(const path of Object.values(characters)) assert.ok(existsSync(path),path);
  for(const room of Object.values(world)){
    const state=createState(room,defs), p=state.player;
    for(const prop of [...room.standing||[],...room.cottage?.standing||[],...room.cottage?.ground||[]])
      assert.ok(existsSync(prop.url),prop.url);
    const pending=new Set([...state.npcs,...state.interactables]);
    for(const obj of pending){
      if(obj.door){
        const target=world[obj.door.room];
        assert.ok(target.interactables.some(t=>t.door?.room===room.id));
        const arrival={...obj.door,radius:p.radius};
        resolveWorld(arrival,target.bounds,createState(target,defs).colliders);
        assert.deepEqual(arrival,{...obj.door,radius:p.radius});
      }else if(obj.device) assert.ok(counters[obj.device.market]);
      else assert.ok(room.conversations[obj.dialogue].lines.length);
    }
    const queue=[[p.x,p.y]], seen=new Set();
    for(const [x,y] of queue){
      const k=x+","+y;
      if(seen.has(k))continue;
      seen.add(k);
      Object.assign(p,{x,y});
      resolveWorld(p,room.bounds,state.colliders);
      if(p.x!==x||p.y!==y)continue;
      for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]){
        p.facing={x:dx,y:dy};
        pending.delete(findInteractable(state)?.target);
        queue.push([x+dx/2,y+dy/2]);
      }
      if(!pending.size)break;
    }
    assert.deepEqual([...pending].map(t=>t.id),[],room.id);
  }
});

test("Trade Town has distinct indoor counters and a walkable bridge across the quay",()=>{
  const world=buildTown({}), square=world.trade_square;
  const vendors=Object.values(world).filter(r=>r!==square).flatMap(r=>r.interactables.filter(t=>t.device).map(t=>t.device.market));
  assert.equal(new Set(vendors).size,8);
  assert.equal(new Set(vendors.map(k=>catalogue(k).Buy.map(o=>o.id).sort().join())).size,8);
  assert.equal(Object.values(world).flatMap(r=>r.npcs).length,28);
  const defs=indexDefs(JSON.parse(readFileSync("assets/props/manifest.json")),"props");
  const state=createState(square,defs);
  for(const x of [50,56,61]) {
    const p={x,y:77.1,radius:state.player.radius};
    resolveWorld(p,square.bounds,state.colliders);
    assert.equal(p.y===77.1,x===56);
  }
});

test("Old town saves migrate street positions once without resetting interiors or coin",()=>{
  const world=buildTown({});
  for (const room of [world.trade_square,world.trade_malt]) {
    const story=createStory({schnitzel_coin:27});
    const loaded={player:{x:8,y:11,hp:3},ground:[{room:"trade_square",x:27,y:16},{room:"trade_malt",x:5,y:9}]};
    restoreTownLayout(room,story,loaded);
    assert.deepEqual(loaded.player,room.indoor?{x:8,y:11,hp:3}:{x:56,y:46,hp:3});
    assert.deepEqual(loaded.ground,[{room:"trade_square",x:53,y:48},{room:"trade_malt",x:5,y:9}]);
    loaded.player.x=10;
    restoreTownLayout(room,story,loaded);
    assert.equal(loaded.player.x,10);
    assert.equal(story.get("schnitzel_coin"),27);
  }
});

test("Trade Town arrival waits for the bridge, holds for one line and returns to Jim",()=>{
  const room=buildTown({}).trade_square;
  for(const reduce of [false,true]){
    const story=createStory();
    restoreTownLayout(room,story,null);
    assert.equal(story.get("trade_arrived"),false);
    assert.equal(room.playerStart.y,85);
    const shot=arrivalShot(), opened=[];
    const dialogue={open(id){opened.push(id);this.isOpen=true;}};
    shot.update(3,room.playerStart,dialogue,reduce);
    assert.equal(shot.active,false);
    const tick=()=>shot.update(1/60,{y:77.4},dialogue,reduce);
    tick();
    assert.ok(shot.active);
    assert.equal(shot.moving,!reduce);
    for(let i=0;i<300;i++)tick();
    assert.equal(shot.focus.amount,1);
    assert.ok(shot.focus.zoom<.35);
    dialogue.isOpen=false;
    for(let i=0;i<200;i++)tick();
    assert.deepEqual(opened,["trade_arrival"]);
    assert.equal(shot.focus,undefined);
    assert.equal(shot.active,false);
  }
});

test("Established town visits skip arrival and retain safe street positions",()=>{
  const room=buildTown({}).trade_square,story=createStory({trade_layout2:true});
  const loaded={player:{x:56,y:46},ground:[{x:56,y:44,room:room.id}]};
  restoreTownLayout(room,story,loaded);
  assert.equal(story.get("trade_arrived"),true);
  assert.equal(loaded.player.y,46);
  assert.equal(loaded.ground[0].y,58);
});

test("the Trade Town prototype adds trading connections without changing the shared town", () => {
  const prototype = buildTown({}, { commerce: true });
  const standard = buildTown({});
  assert.deepEqual(Object.keys(prototype), Object.keys(standard));
  const square = prototype.trade_square;
  assert.equal(square.interactables.find(t => t.id === "stall_malt").device.market, "malt");
  assert.ok(!square.interactables.some(t => t.id === "stall_pub"));
  assert.ok(standard.trade_square.interactables.some(t => t.id === "stall_pub"));
  assert.equal(prototype.trade_pub.interactables.find(t => t.id === "counter").device.market, "pub");
  assert.match(square.conversations.trade_square_notice_53_49.lines.join(" "), /Brew supplies/i);
  assert.doesNotMatch(standard.trade_square.conversations.trade_square_notice_53_49.lines.join(" "), /Market counters/);
  const carter = square.npcs.find(n => n.name.startsWith("Lorenz"));
  assert.match(square.conversations[carter.dialogue].lines.join(" "), /Nora.*Seán.*Máire/);
});
