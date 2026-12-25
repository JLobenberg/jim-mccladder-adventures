import { step } from "../src/sim/step.js";
import { buildEnemy, ENEMIES } from "../src/sim/enemies.js";
import test from "node:test";
import assert from "node:assert/strict";
import { createStory } from "../src/story/story.js";
import { createTutorials, createFieldGuide } from "../src/story/tutorials.js";
import { createInventoryMenu } from "../src/ui/inventoryMenu.js";
import { createState, restoreState } from "../src/sim/state.js";
import { addItem, countOf, useItem } from "../src/sim/inventory.js";
import { adventureSlot } from "../src/save/slots.js";
import { makeSave, sanitizeSave } from "../src/save/save.js";
import { combatSound, COMBAT_SFX } from "../src/audio/sfx.js";

const room = {
  id: "dry_arrival",
  playerStart: { x: 5, y: 5 },
  bounds: { minX: 0, minY: 0, maxX: 16, maxY: 16 },
  enemies: [],
  props: [],
  targets: [],
  npcs: [],
  obstacles: []
};
const key = "pub_pretzel";
function setup(raw) {
  const state = createState(room, {}),
    story = createStory();
  if (raw) {
    const data = sanitizeSave(raw, room, 5);
    story.load(data.story);
    restoreState(state, data);
  }
  const guide = createFieldGuide(state, story),
    p = state.player,
    inv = p.inventory;
  function wound() {
    p.hp--;
    guide.event({ type: "hurt" });
  }
  function win() {
    guide.event({ type: "hit", kill: true });
  }
  return { state, story, guide, p, inv, wound, win };
}

test("a flawless first victory defers healing until a damaging fight ends safely", () => {
  const { guide, inv, state, wound, win } = setup();
  win();
  assert.equal(guide.tick({}), null);
  assert.equal(guide.pages("keys").length, 0);
  wound();
  assert.equal(guide.tick({}), null);
  win();
  state.enemies.push({ hp: 1, x: 6, y: 6, mode: "attack" });
  assert.equal(guide.tick({}), null);
  state.enemies = [];
  state.hazards.push({});
  assert.equal(guide.tick({}), null);
  state.hazards = [];
  assert.equal(guide.tick({ blocked: true }), null);
  assert.equal(countOf(inv, key), 0);
  assert.equal(guide.tick({}).target, "#hearts");
  assert.equal(countOf(inv, key), 1);
  assert.match(guide.tick({ device: "pad" }).text, /RS/);
  assert.match(guide.tick({ device: "mouse" }).text, /Click/);
  assert.equal(countOf(inv, key), 1);
});

test("a real selection and a successful use are required, cancelling backs up a step", () => {
  const { guide, inv, wound, win, p } = setup();
  addItem(inv, "water");
  addItem(inv, key);
  wound();
  wound();
  win();
  const menu = createInventoryMenu(inv, {
    flagOn: () => false,
    heal: (n) => {
      p.hp += n;
      return n;
    }
  });
  const tick = () => guide.tick({ pack: true, picked: inv.backpack[menu.picked]?.itemId });
  assert.equal(guide.tick({}).position, 1);
  assert.equal(countOf(inv, key), 1);
  assert.equal(tick().position, 2);
  menu.confirm();
  assert.equal(tick().position, 2);
  menu.cancel();
  menu.move(1, 0);
  menu.confirm();
  assert.equal(tick().position, 3);
  menu.cancel();
  assert.equal(tick().position, 2);
  menu.confirm();
  const result = menu.confirm();
  guide.action({ pack: true, picked: result.used, used: result.used });
  assert.equal(result.restored, 2);
  assert.equal(p.hp, 5);
  assert.equal(countOf(inv, key), 0);
  assert.equal(guide.tick({}), null);
  assert.equal(guide.pages("keys", ["health"])[0].status, "Completed");
  addItem(inv, key);
  assert.equal(useItem(inv, key, { heal: () => 0 }).ok, false);
  assert.equal(countOf(inv, key), 1);
});

test("full bags defer the gift, and skipping and reviewing cannot duplicate it", () => {
  const { guide, state, inv, wound, win, story } = setup();
  inv.backpack.fill({ itemId: "water", qty: 1 });
  wound();
  win();
  assert.equal(guide.tick({}), null);
  inv.backpack[4] = null;
  assert.equal(guide.tick({}).position, 1);
  assert.ok(guide.skip());
  const before = makeSave(state, story, 1);
  for (const mode of ["pad", "keys", "mouse"]) {
    assert.equal(guide.pages(mode)[0].status, "Skipped");
    assert.equal(guide.tick({ device: mode }), null);
  }
  assert.deepEqual(makeSave(state, story, 1), before);
  const next = setup(before);
  assert.equal(next.guide.tick({}), null);
  assert.equal(countOf(next.inv, key), 1);
});

test("slot flags survive reload independently and legacy inventory remains intact", () => {
  const memory = new Map();
  const storage = {
    getItem: (k) => memory.get(k) ?? null,
    setItem: (k, v) => memory.set(k, v),
    removeItem: (k) => memory.delete(k)
  };
  for (const id of [1, 2, 3]) {
    const { guide, state, story, wound, win, inv } = setup();
    addItem(inv, "water");
    if (id < 3) {
      wound();
      win();
      guide.tick({});
      if (id === 1) guide.skip();
    }
    assert.ok(adventureSlot(id, storage).create("Player" + id, makeSave(state, story)));
  }
  for (const id of [1, 2, 3]) {
    const { guide, inv } = setup(adventureSlot(id, storage).read());
    assert.equal(guide.pages("pad")[0]?.status, ["Skipped", "In progress", undefined][id - 1]);
    assert.equal(guide.tick({})?.position, id === 2 ? 1 : undefined);
    assert.equal(countOf(inv, "water"), 1);
    assert.equal(countOf(inv, key), id === 3 ? 0 : 1);
  }
});

test("guides queue in encounter order and suspend during danger", () => {
  const story = createStory();
  const guide = createTutorials(
    story,
    ["first", "second"].map((id) => ({ id, trigger: (c) => c[id], steps: [{ keys: "Go", done: (c) => c.done }] }))
  );
  assert.equal(guide.update({ safe: true, second: true }).id, "second");
  assert.equal(guide.update({ safe: true, first: true }).id, "second");
  assert.equal(guide.update({ safe: false }), null);
  assert.equal(guide.skip(), false);
  guide.update({ safe: true });
  guide.skip();
  assert.equal(guide.update({ safe: true }).id, "first");
  assert.equal(guide.update({ safe: true, done: true }), null);
});

test("each production clip has a distinct event, with no launch during windup", () => {
  const events = [
    { type: "swing" },
    { type: "hit" },
    { type: "hit", heavy: true },
    { type: "spill" },
    { type: "hit", ranged: true },
    { type: "splash" },
    { type: "dodge" },
    { type: "block" },
    { type: "block", broke: true },
    { type: "hurt" },
    { type: "hurt", fatal: true },
    { type: "heal" }
  ];
  assert.deepEqual(events.map(combatSound), Object.keys(COMBAT_SFX));
  assert.equal(combatSound({ type: "swing", ranged: true }), null);
  assert.equal(combatSound({ type: "swing", splash: true }), null);
  assert.equal(combatSound({ type: "hit", splash: true }), null);
});

function practiceFight(raw) {
  const game = setup(raw);
  const { state, story, guide, p } = game;
  story.apply({ co_wake: true, co_chicken: true });
  const bird = buildEnemy({ kind: "chicken", id: "poultry", x: 5, y: 2 });
  state.enemies.push(bird);
  const tick = (ui = {}) => guide.tick({ device: "pad", ...ui });
  const run = (frames, intent = {}) => {
    for (let i = 0; i < frames; i++) {
      step(state, { moveX: 0, moveY: 0, ...intent }, 1 / 60);
      for (const ev of state.events.splice(0)) guide.event(ev);
      tick();
    }
  };
  p.facing = { x: 0, y: -1 };
  tick();
  return { ...game, bird, tick, run };
}

test("the first chicken waits for contact, a real guard and a dodge, then falls to foam", () => {
  const { bird, story, p, inv, run, tick, guide } = practiceFight();
  const fill = p.loadout.fill;
  assert.equal(tick({ blocked: true }), null);
  assert.equal(tick().move, "attack");
  run(200);
  assert.equal(p.hp, p.maxHp);
  run(160, { splash: true });
  assert.equal(p.loadout.fill, fill);
  assert.equal(bird.hp, bird.maxHp);
  p.facing.y = 1;
  run(40, { attack: true });
  assert.equal(tick().move, "attack");
  run(1);
  p.facing.y = -1;
  run(10, { attack: true });
  assert.match(tick().text, /finish his swing/);
  run(70);
  assert.equal(tick().move, "ranged");
  assert.match(tick().text, /RB/);
  assert.ok(p.y - bird.y > 2);
  run(130, { ranged: true });
  assert.equal(tick().move, "block");
  p.facing.y = 1;
  run(100, { block: true });
  assert.equal(tick().move, "block");
  run(1);
  p.facing.y = -1;
  run(120, { block: true });
  assert.equal(tick().move, "dodge");
  assert.ok(p.guard < 5);
  run(90, { dodge: true });
  assert.equal(tick().move, "splash");
  assert.match(tick().text, /RT/);
  run(40, { splash: true });
  assert.equal(bird.hp, 0);
  assert.equal(p.hp, p.maxHp);
  assert.equal(p.loadout.fill, fill - 2);
  story.apply({ co_first: true, co_affliction: true });
  addItem(inv, "hops");
  addItem(inv, "water");
  assert.equal(tick().position, 2);
  assert.equal(tick({ pack: true }).position, 3);
  assert.equal(tick({ pack: true, picked: "water" }).item, "hops");
  const refill = "fresh_foam_refill";
  addItem(inv, refill);
  assert.equal(tick({ pack: true }).position, 5);
  assert.equal(tick({ pack: true, picked: refill }).position, 6);
  guide.action({ pack: true, picked: refill, used: refill, hasRefill: true });
  for (const name of ["sparring", "refill"]) assert.equal(story.get("lesson_" + name), -1);
});

test("a saved drill resumes, skipping releases the bird and journal review stays read-only", () => {
  const first = practiceFight();
  first.run(90);
  first.run(45, { attack: true });
  const { state, story, guide, tick, bird, run, p } = practiceFight(makeSave(first.state, first.story, 1));
  assert.equal(tick().move, "ranged");
  assert.equal(guide.skip(), true);
  assert.equal(bird.drill, undefined);
  run(100);
  assert.ok(p.hp < p.maxHp);
  const before = makeSave(state, story, 1);
  const page = guide.pages("keys").find(t => t.id === "sparring");
  assert.equal(page.status, "Skipped");
  assert.equal(page.lines.length, 5);
  assert.deepEqual(makeSave(state, story, 1), before);
});

test("a dry mug and a missed splash cannot strand the final drill", () => {
  const { story, state, p, run, bird, tick } = practiceFight();
  story.apply({ lesson_round: 4 });
  p.loadout.fill = 0;
  assert.equal(tick().move, "splash");
  bird.y = bird.prevY = 0.75;
  run(160, { splash: true });
  assert.equal(tick().move, "splash");
  assert.equal(bird.hp, bird.maxHp);
  run(1);
  run(35, { splash: true });
  assert.equal(p.loadout.fill, 0);
  assert.equal(state.enemies[0].hp, 0);
  assert.equal(story.get("lesson_sparring"), -1);
});

test("an early dodge does not count and the yellow peck waits for a fresh dodge", () => {
  const { story, bird, run, tick } = practiceFight();
  story.apply({ lesson_round: 3 });
  assert.match(tick().text, /press B/);
  assert.match(tick({ device: "mouse" }).text, /Space/);
  run(1, { dodge: true });
  run(180);
  assert.equal(tick().move, "dodge");
  assert.equal(bird.mode, "attack");
  assert.equal(bird.t, ENEMIES.chicken.attack.windup - 1);
  run(1, { dodge: true });
  assert.equal(tick().move, "splash");
});

test("chicken practice holds Jim through turning, recoil and dodge, then releases him", () => {
  const { p, bird, run, tick } = practiceFight();
  bird.x += 2; // A diagonal approach must still allow a cardinal shot.
  const spot = [p.x, p.y];
  const practice = (n, intent) => {
    run(n, intent);
    assert.deepEqual([p.x, p.y], spot);
  };
  practice(85, { moveX: 1 });
  assert.equal(p.facing.x, 1);
  practice(40, { moveY: -1, attack: true });
  assert.equal(tick().move, "ranged");
  practice(55, { moveY: -1 });
  practice(130, { moveY: -1, ranged: true });
  assert.equal(tick().move, "block");
  practice(100, { moveX: -1, block: true });
  assert.equal(tick().move, "dodge");
  practice(65, { moveX: 1, dodge: true });
  assert.equal(tick().move, "splash");
  practice(45, { splash: true });
  assert.equal(bird.hp, 0);
  run(5, { moveX: 1 });
  assert.ok(p.x > spot[0]);
});

test("skipping sparring releases movement immediately even with the chicken alive", () => {
  const { p, run, guide } = practiceFight();
  const x = p.x;
  run(10, { moveX: -1 });
  assert.equal(p.x, x);
  assert.equal(guide.skip(), true);
  run(1, { moveX: -1 });
  assert.ok(p.x < x);
});

test("baking teaches either pickup order and ends on crafting even at full health", () => {
  for (const first of ["water", "yeast_clump"]) {
    const { guide, inv, story, p } = setup();
    const second = first === "water" ? "yeast_clump" : "water";
    addItem(inv, first, 1);
    assert.equal(guide.tick({}), null);
    addItem(inv, second, 1);
    assert.equal(guide.tick({}).id, "bake");
    const context = { pack: true, device: "pad", picked: first };
    const menu = createInventoryMenu(inv, {});
    menu.confirm();
    assert.equal(guide.tick(context).item, second);
    menu.setCursor(1);
    const { crafted } = menu.confirm();
    assert.equal(crafted, key);
    guide.action({ ...context, crafted });
    assert.equal(story.get("lesson_bake"), -1);
    assert.equal(countOf(inv, key), 2);
    assert.equal(p.hp, p.maxHp);
    assert.equal(story.get("lesson_heal"), false);
  }
});

test("the cellar mechanism reference remains in the journal without covering the plan", () => {
  for (const flags of [{}, {lesson_sluice:1}]) {
    const guide = createTutorials(createStory(flags));
    assert.equal(guide.update({safe:true, mechanisms:true, device:"keys"}), null);
    assert.ok(guide.pages("keys").some(page => page.id === "sluice"));
  }
});

import { smashLessons, landingLines, smashHint } from "../src/data/smashLessons.js";
import { smashRegistry } from "../src/data/world/smashRun.js";
import { fighters } from "../src/data/smashFighters.js";
import { equipFighter } from "../src/sim/smashCombat.js";

test("Every Smash floor lists the full guide for each fighter without touching campaign progress", () => {
  for (const f of fighters) {
    for (const floor of Object.values(smashRegistry(320,f))) {
      const state=createState(floor), story=createStory();
      equipFighter(state.player,f);
      const before=story.snapshot();
      const guide=createFieldGuide(state,story);
      const pages=guide.pages("keys"), pad=guide.pages("pad");
      assert.equal(pages.length,13);
      assert.equal(new Set(pages.map(p=>p.id)).size,pages.length);
      assert.equal(pages.at(-1).title,f.skill);
      assert.ok(pages.at(-1).lines[0].includes(f.name));
      assert.match(pad.at(-1).lines[1],/RT/);
      assert.ok(pages.some(p=>p.lines.includes(floor.plan.job.goal)));
      assert.deepEqual(guide.pages("keys",["health","pack"]).map(p=>p.id),["heal","pack"]);
      assert.deepEqual(story.snapshot(),before);
    }
  }
});

import { defense, drills, tutorials } from "../src/data/tutorials.js";
import { testJournalGoal } from "../src/story/journalGuidance.js";

test("Combat lessons identify both the Tankard and the correct button for the active device",()=>{
  const f=fighters[0],job=smashRegistry(41).smash.plan.job;
  for(const [device,button] of [["pad","X"],["keys","Z"]]){
    const padMode=device==="pad";
    const expected="Press "+button+" to smash the enemy with your Tankard.";
    const examples=[
      defense[device], drills[0][device],
      tutorials.find(t=>t.id==="wild_swing").steps.at(-1)[device],
      smashLessons(f,job,device).find(p=>p.id==="attack").lines[0],
      ...["pilot","aim"].map(kind=>testJournalGoal({room:{id:"test"},kind,padMode}).task)
    ];
    for(const text of examples)assert.ok(text.includes(expected),text);
  }
});

import { landingGuide, nextSmashTip, tipFlag, tutorialPreference } from "../src/story/smashTips.js";
import { createLoadout } from "../src/sim/loadout.js";

test("Smash remembers No across tabs and runs until explicitly changed",()=>{
  const store=()=>{const data=new Map();return {getItem:k=>data.get(k),setItem:(k,v)=>data.set(k,v)};};
  const localStorage=store(), fresh=()=>tutorialPreference({localStorage,sessionStorage:store()});
  assert.equal(fresh().enabled,null);
  fresh().set(false);
  assert.equal(fresh().enabled,false);
  fresh().set(true);
  assert.equal(fresh().enabled,true);
  const blocked={get localStorage(){throw Error("blocked");},sessionStorage:store()};
  tutorialPreference(blocked).set(false);
  assert.equal(tutorialPreference(blocked).enabled,false);
});

test("Landing guide groups only unseen controls and the current fighter’s special",()=>{
  const story=createStory(), learned=new Set(), profile={has:id=>learned.has(id)};
  const pages=f=>landingGuide(story,profile,f);
  const [combat,kit]=pages(fighters[0]);
  assert.deepEqual(combat.ids,["move","attack","defense"]);
  assert.deepEqual(kit.ids,["modes","pack","craft","special"]);
  for(const pad of [true,false]){
    const [move,attack,defense,modes,pack,craft,special]=landingLines([...combat.ids,...kit.ids],fighters[0],pad);
    assert.match(move,pad?/D-pad.*A/:/Arrows.*E/);
    assert.match(attack,pad?/X .*RB.*hold.*D-pad/:/Z .*X.*hold.*arrows/);
    assert.match(defense,pad?/LB .*B dodges/:/Shift .*Space dodges/);
    assert.match(modes,pad?/Y cycles/:/Q cycles/);
    assert.match(pack,pad?/RS.*Weapons.*RB swaps.*A twice/s:/I.*Weapons.*V swaps.*Enter twice/s);
    assert.match(craft,pad?/LT .*Hops.*Water/:/R .*Hops.*Water/);
    assert.match(special,pad?/RT .*Foam.*two charges/:/C .*Foam.*two charges/);
  }
  learned.add("attack");
  assert.deepEqual(pages(fighters[0])[0].ids,["move","defense"]);
  for(const id of [...combat.ids,...kit.ids])learned.add(lessonKey(id,fighters[0]));
  assert.deepEqual(pages(fighters[0]),[]);
  assert.deepEqual(pages(fighters[1]).map(page=>page.ids),[["special"]]);
});

test("Smash hints wait for safety, recheck context and fire once per run",()=>{
  const rooms=smashRegistry(320,fighters[0]), s=createState(rooms.smash),p=s.player,story=createStory();
  s.enemies=[];
  const take=id=>{
    assert.equal(nextSmashTip(s,story),id);
    assert.ok(smashHint(id,true) && smashHint(id,false));
    story.apply({[tipFlag(id)]:true});
    assert.notEqual(nextSmashTip(s,story),id);
  };
  assert.ok(!nextSmashTip(s,story));
  p.hp--;
  s.enemies=[{x:p.x+4,y:p.y,hp:1}];
  assert.ok(!nextSmashTip(s,story));
  s.enemies=[];
  s.projectiles.push({});
  assert.ok(!nextSmashTip(s,story));
  s.projectiles=[];
  assert.ok(!nextSmashTip(s,story,{has:id=>id==="heal"}));
  p.hp++;
  assert.ok(!nextSmashTip(s,story));
  p.hp--;take("heal");
  story.apply({smash_deaths:1});take("retry");
  story.apply({tab:true});take("puzzles");
  function enter(label){
    const [a,b,c,d]=s.room.plan.chambers.find(t=>t.label===label).rect;
    p.x=(a+c)/2;p.y=(b+d)/2;
  }
  enter("Boiler");take("gates");take("job");
  s.room=rooms.smash_rail;
  enter("Canteen");take("upgrade");
  assert.ok(!nextSmashTip(s,story));
});

import { lessonKey } from "../src/story/smashTips.js";

test("named profiles retain learned tips independently of seed, run and fighter",()=>{
  const data=new Map();
  const browser={localStorage:{getItem:k=>data.get(k),setItem:(k,v)=>data.set(k,v)}};
  const open=()=>tutorialPreference(browser);
  open().set(false);
  assert.equal(open().select("   "),false);
  open().select(" Bríd ");
  assert.equal(open().name,"Bríd");
  assert.equal(open().enabled,false);
  open().set(true);
  open().learn("move");
  open().learn(lessonKey("special",fighters[0]));
  open().learn("move");
  assert.equal(open().count,2);
  assert.equal(open().has(lessonKey("special",fighters[1])),false);
  const tip=seed=>{
    const state=createState(smashRegistry(seed,fighters[1]).smash);
    state.player.loadout=createLoadout(3);
    return landingGuide(createStory(state.room.initial),open(),fighters[1])[0].ids[0];
  };
  assert.notEqual(tip(320),"move");
  open().select("Seán");
  assert.equal(open().enabled,null);
  assert.equal(open().count,0);
  assert.equal(tip(320),"move");
  open().set(false);
  open().select("bríd");
  assert.equal(open().enabled,true);
  assert.notEqual(tip(13),"move");
  assert.equal(open().count,2);
  open().select("Seán");
  assert.equal(open().enabled,false);
});

test("the opening aim reference needs a ready vessel and a real target, even in combat", () => {
  const halls = {...room,id:"wild_halls",plan:{wild:true}};
  const s = createState(halls);
  const story = createStory({co_wake:true,lesson_wl_arrival:-1});
  const guide = createFieldGuide(s, story);
  s.enemies.push({hp:1,x:7,y:5,mode:"chase"});
  const ready = {device:"keys",hasAimTarget:()=>true};
  assert.equal(guide.tick({...ready,blocked:true}),null);
  assert.equal(guide.tick({...ready,pack:true}),null);
  assert.equal(guide.tick({hasAimTarget:()=>false}),null);
  s.player.cooldowns.spill = 10;
  assert.equal(guide.tick(ready),null);
  s.player.cooldowns.spill = 0;
  assert.equal(story.get("lesson_wild_aim"),false);
  const aim = guide.tick(ready);
  assert.ok(aim.field && aim.brief && !aim.move);
  assert.match(aim.text,/Hold X.*← →.*Release X.*Tap X/);
  assert.match(guide.tick({...ready,device:"pad"}).text,/Hold RB.*D-pad.*Release RB.*Tap RB/);
  assert.equal(guide.tick({...ready,blocked:true,elapsed:20}),null);
  assert.equal(guide.tick({...ready,elapsed:7}).id,"wild_aim");
  assert.equal(guide.tick({...ready,elapsed:1}),null);
  assert.equal(guide.tick(ready),null);
  const restored = createStory();
  restored.load(JSON.parse(JSON.stringify(story.toJSON())));
  const reloaded = createFieldGuide(s,restored);
  assert.equal(reloaded.tick(ready),null);
  assert.equal(reloaded.pages("pad").find(q=>q.id==="wild_aim").lines[0],guide.pages("pad").find(q=>q.id==="wild_aim").lines[0]);
});

test("aiming can be dismissed or fired through and stays out of other campaigns’ combat", () => {
  for (const skip of [true,false]) {
    const s = createState({...room,id:"wild_pass",dungeon:{style:"wild"}}, {});
    const story = createStory({co_wake:true,lesson_wild_swing:-1});
    const guide = createFieldGuide(s,story);
    const ready = {hasAimTarget:()=>true};
    assert.equal(guide.tick(ready).id,"wild_aim");
    if (skip) assert.ok(guide.skip());
    else s.player.cooldowns.spill = 105;
    assert.equal(guide.tick(ready),null);
    s.player.cooldowns.spill = 0;
    assert.equal(guide.tick(ready),null);
    assert.equal(story.get("lesson_wild_aim"),skip ? -2 : -1);
  }
  for (const [id,flags] of [["wild_pass",{co_wake:true,wild_crossed:true}],["wild_pass",{}],["dry_arrival",{co_wake:true}]]) {
    const s = createState({...room,id,...(id==="wild_pass" && {dungeon:{style:"wild"}})}, {});
    const story = createStory(flags);
    createFieldGuide(s,story).tick({hasAimTarget:()=>true});
    assert.equal(story.get("lesson_wild_aim"),false);
  }
});

function profileStore(values={}){
  const data=new Map(Object.entries(values));
  return {
    get length(){return data.size;},
    key:i=>[...data.keys()][i],
    getItem:key=>data.get(key)??null,
    setItem:(key,value)=>data.set(key,value),
    removeItem:key=>data.delete(key),
    snapshot:()=>Object.fromEntries(data)
  };
}

test("Smash profile registry preserves display spelling and only migrates exact legacy fields",()=>{
  const unrelated={
    "jim.smash.profile.fox.learned.backup":"old",
    "jim.smash.profile.fox.notes":"leave",
    "jim.smash.profile.fox.tail.tutorials":"off",
    "jim.play.smash.0":"run",
    "jack.save.adventure":"campaign",
    "jack.smash.profile.other.learned":"move",
    "jack.smash.profile.fox.tutorials":"off",
    "jim.smash.tutorials":"off",
    "jim.smash.learned":"move",
    "jim.smash.profile..learned":"empty"
  };
  const localStorage=profileStore({...unrelated,"jim.smash.player":"Bri\u0301d. <&>",
    "jim.smash.profile.bríd. <&>.learned":"move,special-jack",
    "jim.smash.profile.fox.tutorials":"on"});
  const sessionStorage=profileStore({"jim.smash.profile.fox.learned":"heal"});
  const open=()=>tutorialPreference({localStorage,sessionStorage});
  assert.deepEqual(open().profiles().sort(),["Bríd. <&>","fox","fox.tail"]);
  assert.equal(open().count,2);
  open().select("FOX");
  assert.equal(open().has("heal"),true);
  open().select("BRÍD. <&>");
  assert.equal(open().name,"Bríd. <&>");
  assert.equal(open().remove("Fox"),true);
  assert.equal(open().name,"Bríd. <&>");
  for(const store of [localStorage,sessionStorage]){
    assert.equal(store.getItem("jim.smash.profile.fox.tutorials"),null);
    assert.equal(store.getItem("jim.smash.profile.fox.learned"),null);
  }
  for(const [key,value] of Object.entries(unrelated))assert.equal(localStorage.getItem(key),value);
  assert.equal(open().remove(""),false);
  assert.equal(open().reset("unknown"),false);
});

test("Smash reset and delete clear both copies without replaying stale tab or anonymous choices",()=>{
  const localStorage=profileStore({"jim.smash.tutorials":"off"}), sessionStorage=profileStore();
  const open=()=>tutorialPreference({localStorage,sessionStorage});
  open().select("Otter");
  open().set(true);
  for(const key of ["move","attack","special-jack","special-melvin"])open().learn(key);
  const stale=profileStore(sessionStorage.snapshot());
  const tab=()=>tutorialPreference({localStorage,sessionStorage:stale});
  assert.equal(tab().count,4);
  assert.equal(open().reset("otter"),true);
  for(const fresh of [open(),tab()]){
    assert.equal(fresh.name,"Otter");
    assert.equal(fresh.enabled,null);
    assert.equal(fresh.count,0);
    assert.equal(landingGuide(createStory(),fresh,fighters[0]).length,2);
  }
  open().set(false);
  assert.equal(open().remove("OTTER"),true);
  assert.equal(tab().name,"");
  assert.deepEqual(open().profiles(),[]);
  for(const store of [localStorage,sessionStorage])assert.equal(store.getItem("jim.smash.player"),null);
  open().select("Otter");
  assert.equal(open().enabled,null);
  assert.equal(open().count,0);
});

test("Smash storage failures report an incomplete change and preserve prior settings",()=>{
  const localStorage=profileStore(), sessionStorage=profileStore();
  const open=()=>tutorialPreference({localStorage,sessionStorage});
  open().select("Name");
  open().learn("move");
  open().set(true);
  const before=[localStorage.snapshot(),sessionStorage.snapshot()];
  const remove=sessionStorage.removeItem;
  sessionStorage.removeItem=key=>{if(key.endsWith(".learned"))throw Error("blocked");remove(key);};
  assert.equal(open().remove("Name"),false);
  assert.deepEqual([localStorage.snapshot(),sessionStorage.snapshot()],before);
  sessionStorage.removeItem=remove;
  assert.equal(open().remove("Name"),true);
  assert.equal(open().name,"");
});

test("Smash profile actions work in session-only and memory-only browsers",()=>{
  for(const browser of [{get localStorage(){throw Error("blocked");},sessionStorage:profileStore()},{}]){
    const open=()=>tutorialPreference(browser);
    open().select("__proto__");
    open().learn("defense");
    open().set(true);
    open().select("A.B");
    open().set(false);
    assert.equal(open().reset("__proto__"),true);
    assert.equal(open().enabled,false);
    assert.equal(open().remove("A.B"),true);
    assert.equal(open().name,"");
    assert.deepEqual(open().profiles(),["__proto__"]);
    open().select("__PROTO__");
    assert.equal(open().count,0);
    assert.equal(open().enabled,null);
  }
});

test("Smash read-only empty storage uses volatile profiles without reviving removed lessons",()=>{
  const localStorage=profileStore();
  localStorage.setItem=()=>{throw Error("full");};
  const browser={localStorage}, open=()=>tutorialPreference(browser);
  open().select("A");
  open().set(false);
  open().learn("attack");
  open().select("B");
  assert.deepEqual(open().profiles(),["A","B"]);
  assert.equal(open().reset("A"),true);
  open().select("A");
  assert.equal(open().count,0);
  assert.equal(open().enabled,null);
  assert.equal(open().remove("A"),true);
  assert.deepEqual(open().profiles(),["B"]);
  assert.equal(open().name,"");
});

test("Smash deletion only clears matching active pointers when tabs have different selections",()=>{
  const localStorage=profileStore(), sessionStorage=profileStore();
  const open=()=>tutorialPreference({localStorage,sessionStorage});
  open().select("One");
  open().select("Two");
  sessionStorage.setItem("jim.smash.player","One");
  assert.equal(open().name,"One");
  assert.equal(open().remove("Two"),true);
  assert.equal(open().name,"One");
  assert.equal(localStorage.getItem("jim.smash.player"),null);
  assert.equal(sessionStorage.getItem("jim.smash.player"),"One");
});

function adventureGuide(flags = {}, area = { ...room, id: "wild_halls", plan: { wild: true } }) {
  const state = createState(area, {});
  const story = createStory(flags);
  const guide = createFieldGuide(state, story, { quietAdventure: true });
  const tick = (options = {}) => guide.tick({ device: "keys", elapsed: 0.5, ...options });
  return { state, story, guide, tick, p: state.player };
}

test("Adventure waits for the wake scene, offers two short field tips and remembers a skip", () => {
  const { state, story, guide, tick, p } = adventureGuide();
  assert.equal(tick(), null);
  story.apply({ co_wake: true });
  for (const key of ["blocked", "busy", "aiming", "pack"]) assert.equal(tick({ [key]:true }), null);
  assert.equal(story.get("lesson_wl_arrival"), false);
  assert.equal(tick({ elapsed: .3 }), null);
  const start = tick();
  assert.ok(start.brief && start.field && !start.move && !start.target);
  assert.match(start.text, /arrows.*E.*Z.*X/);
  assert.match(tick({ device:"pad" }).text, /LS.*A.*X.*RB/);
  assert.ok(guide.skip());
  p.vx = 1;
  assert.equal(tick(), null);
  assert.match(tick().text, /Hold X.*Shift.*Space/);
  assert.match(tick({ device:"pad" }).text, /Hold RB.*LB.*B/);
  assert.equal(tick({ aiming:true }), null);
  assert.equal(tick(), null);
  const restored = createStory();
  restored.load(JSON.parse(JSON.stringify(story.toJSON())));
  const reloaded = createFieldGuide(state, restored, { quietAdventure:true });
  assert.equal(reloaded.tick({ elapsed:1 }), null);
  const before = restored.toJSON();
  const pages = reloaded.pages("pad");
  assert.equal(pages.find(t => t.id === "wl_arrival").status, "Skipped");
  assert.match(pages.find(t => t.id === "wild_aim").lines[0], /Hold RB/);
  assert.deepEqual(restored.toJSON(), before);
});

test("Adventure rechecks real supplies, unlocks and quiet time before giving a tip", () => {
  const { state, tick, story, guide, p } = adventureGuide({ co_wake:true, wl_seen_hub:true, lesson_wl_puzzles:-2 });
  assert.equal(tick(), null);
  addItem(p.inventory, "water");
  addItem(p.inventory, "hops");
  assert.equal(tick(), null);
  const inventory = JSON.stringify(p.inventory);
  const full = p.loadout.fill;
  p.loadout.fill -= 2;
  state.projectiles.push({});
  assert.equal(tick(), null);
  state.projectiles.length = 0;
  state.enemies.push({ hp:2, mode:"chase", x:p.x, y:p.y });
  assert.equal(tick(), null);
  state.enemies.length = 0;
  p.blocking = true;
  assert.equal(tick(), null);
  p.blocking = false;
  p.loadout.fill = full;
  assert.equal(tick(), null);
  assert.equal(story.get("lesson_refill"), false);
  p.loadout.fill -= 2;
  assert.match(tick({ device:"pad" }).text, /LT.*Hops.*Water.*RT/);
  assert.equal(JSON.stringify(p.inventory), inventory);
  assert.equal(p.loadout.fill, full - 2);
  assert.equal(tick({ elapsed:6 }), null);
  assert.equal(tick(), null);
  assert.equal(story.get("lesson_equip"), false);
  p.loadout.ownedWeapons.push("wooden_tankard");
  assert.match(tick().text, /Weapons.*Enter/);
  assert.ok(guide.skip());
  assert.equal(tick({ canSwitch:true }), null);
  for (let i = 0; i < 10; i++) assert.equal(tick(), null);
  assert.match(tick({ canSwitch:true, device:"pad" }).text, /Y to cycle/);
  assert.equal(story.get("lesson_wl_puzzles"), -2);
});

test("Adventure keeps pending inventory exercises and the scripted chicken drill intact", () => {
  const old = adventureGuide({ co_wake:true, lesson_heal:1, lesson_order:1 });
  old.p.hp--;
  addItem(old.p.inventory, "pub_pretzel");
  assert.equal(old.tick().target, "#hearts");
  assert.equal(old.tick({ pack:true }).target, "item");
  assert.equal(old.story.get("lesson_wl_arrival"), false);
  old.guide.action({ pack:true, picked:"pub_pretzel", used:"pub_pretzel" });
  assert.equal(old.story.get("lesson_heal"), -1);
  const drill = adventureGuide({ co_chicken:true, co_wake:true }, room);
  const bird = buildEnemy({ kind:"chicken", id:"poultry", x:5, y:2 });
  drill.state.enemies.push(bird);
  assert.equal(drill.tick().move, "attack");
  assert.equal(bird.drill, "attack");
  drill.guide.event({ type:"hit", id:"poultry" });
  assert.equal(drill.tick().move, "ranged");
});

test("Test 5 shows First defence on the first safe frame after Jim chooses his tankard",()=>{
  const flags={co_wake:true,wild_moved:true,lesson_wl_arrival:-1,lesson_t5_inspect:-1};
  const {state,tick,p,story}=adventureGuide(flags,{...room,id:"wild_halls",test5:true,plan:{wild:true}});
  state.enemies=[buildEnemy({id:"wl_first",kind:"shambler",x:p.x,y:p.y-9.5})];
  assert.equal(tick({deferThreat:true}),null);
  assert.equal(tick({afterTankard:true,blocked:true}),null);
  assert.equal(story.get("lesson_t5_threat"),false);
  const first=tick({afterTankard:true,elapsed:1/60});
  assert.equal(first.id,"t5_threat");
  assert.match(first.text,/Tankard.*Z.*Dodge/);
  assert.equal(story.get("lesson_t5_threat"),-1);
  state.enemies[0].mode="chase";
  assert.equal(tick({afterTankard:true}),null);
  state.enemies[0].mode="idle";
  assert.equal(tick({afterTankard:true}),null);
});

test("touch lesson pages use the visible buttons while hardware prompts stay distinct",async()=>{
  const {tutorials,textFor}=await import("../src/data/tutorials.js");
  const {smashLessons,landingLines}=await import("../src/data/smashLessons.js");
  const fighter={name:"Jim",skill:"Foam",detail:"Splash"};
  const pages=tutorials.flatMap(t=>t.steps.map(s=>textFor(s,"touch")));
  pages.push(...smashLessons(fighter,{title:"Task",goal:"Explore"},"touch").flatMap(t=>t.lines),
    ...landingLines(["move","attack","defense","modes","pack","craft","special"],fighter,false,true));
  for(const line of pages)assert.doesNotMatch(line,/\b(undefined|D-pad|Shift|Space|Tab|Enter|Esc|RB|LB|LT|RT|RS|LS|Z|X|C|E|I)\b/);
  const aim=tutorials.find(t=>t.id==="wild_aim").steps[0];
  assert.match(textFor(aim,"touch"),/Hold Blast/);
  assert.match(textFor(aim,"keys"),/Hold X/);
  assert.match(textFor(aim,"pad"),/Hold RB/);
});
