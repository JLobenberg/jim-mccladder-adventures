import { test } from "node:test";
import assert from "node:assert/strict";
import { createGamepad, readPad, mergeIntent, BUTTONS } from "../src/input/gamepad.js";

const mk = (btn = [], axes = [0, 0]) => {
  const buttons = Array.from({ length: 17 }, (_, i) => ({ pressed: btn.includes(i), value: btn.includes(i) ? 1 : 0 }));
  return { connected: true, axes, buttons };
};
function rig(filterSnapback = false) {
  let pad = null;
  const g = createGamepad({ filterSnapback, getPads: () => [pad] });
  return { g, set: (p) => { pad = p; } };
}

test("Development ignores a short opposite kick with or without a center sample", () => {
  const {g,set} = rig(true);
  for (const middle of [[], [0]]) {
    for (const x of [1,...middle,-.39,0]) {
      set(mk([], [x,0]));
      const {intent,presses} = g.poll(.016,true);
      assert.equal(intent.moveX,x === 1 ? 1 : 0);
      assert.ok(!presses.includes("left"));
    }
  }
  set(mk([], [.8,.7])); g.poll(.016,true);
  set(mk([], [-.31,-.2]));
  const bounce = g.poll(.016,true);
  assert.deepEqual([bounce.intent.moveX,bounce.intent.moveY],[0,0]);
  assert.deepEqual(bounce.presses,[]);
  assert.equal(g.poll(.05,true).intent.moveX,-1);
});

test("snapback filtering respects intentional turns, aim, menus, D-pad and reconnect", () => {
  const {g,set} = rig(true);
  const push = (x, buttons=[], tuned=true, aiming=false) => {
    set(mk(buttons,[x,0]));
    return g.poll(.016,tuned,aiming).intent.moveX;
  };
  assert.equal(push(.34),1);
  assert.equal(push(-.9),-1);
  assert.equal(push(.4),0);
  assert.equal(push(.4),0);
  assert.equal(push(.4),0);
  assert.equal(push(.4),1);
  assert.equal(push(-.4,[BUTTONS.rb]),-1);
  push(1);
  assert.equal(push(-.4,[],true,true),-1);
  push(1);
  assert.equal(push(-.45,[],false),-1);
  push(1);
  assert.equal(push(.8,[BUTTONS.left]),-1);
  push(1);
  set(null); g.poll(.016,true);
  assert.equal(push(-.4),-1);
  set(mk()); g.poll(.1,true);
  assert.equal(push(.34),1);
  const adventure = rig();
  adventure.set(mk([],[1,0])); adventure.g.poll(.016,true);
  adventure.set(mk([],[-.31,0]));
  assert.equal(adventure.g.poll(.016,true).intent.moveX,-1);
});

test("left stick and D-pad give 8-way movement; the dead zone ignores drift", () => {
  assert.deepEqual([readPad(mk([], [0.2, -0.3])).moveX, readPad(mk([], [0.2, -0.3])).moveY], [0, 0]);
  const r = readPad(mk([], [0.9, -0.9]));
  assert.deepEqual([r.moveX, r.moveY], [1, -1]);
  const d = readPad(mk([BUTTONS.left, BUTTONS.down]));
  assert.deepEqual([d.moveX, d.moveY], [-1, 1]);
});

test("X is attack while held (RT is the foam splash, B the dodge); A is a single press per physical press", () => {
  const { g, set } = rig();
  set(mk([BUTTONS.x]));
  assert.equal(g.poll().intent.attack, true);
  set(mk([BUTTONS.rt]));
  assert.equal(g.poll().intent.attack, false);
  assert.equal(g.poll().intent.splash, true);
  set(mk([BUTTONS.b]));
  assert.equal(g.poll().intent.dodge, true);
  set(mk([]));
  assert.equal(g.poll().intent.attack, false);
  set(mk([BUTTONS.a])); assert.deepEqual(g.poll().presses, ["a"]);
  assert.deepEqual(g.poll().presses, [], "held A does not repeat");
  set(mk([])); g.poll();
  set(mk([BUTTONS.a])); assert.deepEqual(g.poll().presses, ["a"]);
});

test("B, Y, shoulders, triggers, Start and View are reported as presses", () => {
  const { g, set } = rig();
  set(mk([BUTTONS.b, BUTTONS.y, BUTTONS.lb, BUTTONS.rb, BUTTONS.lt, BUTTONS.rt, BUTTONS.start, BUTTONS.back]));
  assert.deepEqual(g.poll().presses.sort(), ["b", "back", "lb", "lt", "rb", "rt", "start", "y"]);
});

test("stick clicks check the tankard and toggle the backpack once per press", () => {
  const { g, set } = rig();
  set(mk([10, 11]));
  assert.deepEqual(g.poll().presses, ["check", "pack"]);
  assert.deepEqual(g.poll().presses, []);
});

test("pad: X = tankard smack, RB = beer blast, RT = foam splash (held states), independent of each other; LB blocks", () => {
  const { g, set } = rig();
  set(mk([BUTTONS.x])); let i = g.poll().intent; assert.deepEqual([i.attack, i.ranged, i.splash], [true, false, false]);
  set(mk([BUTTONS.rb])); i = g.poll().intent; assert.deepEqual([i.attack, i.ranged, i.splash], [false, true, false]);
  set(mk([BUTTONS.rt])); i = g.poll().intent; assert.deepEqual([i.attack, i.ranged, i.splash], [false, false, true]);
  set(mk([BUTTONS.y])); i = g.poll().intent; assert.deepEqual([i.attack, i.ranged, i.splash], [false, false, false], "Y only cycles the drink");
  set(mk([BUTTONS.lb])); i = g.poll().intent; assert.equal(i.block, true);
});

test("up/down press once, then repeat while held (menus)", () => {
  const { g, set } = rig();
  set(mk([], [0, 1]));
  assert.deepEqual(g.poll(0.016).presses, ["down"]);
  assert.deepEqual(g.poll(0.1).presses, []);
  let n = 0; for (let i = 0; i < 60; i++) n += g.poll(0.016).presses.length;
  assert.ok(n >= 4 && n <= 8, `repeats while held (${n})`);
});

test("no pad connected: neutral intent, no presses", () => {
  const g = createGamepad({ getPads: () => [null] });
  assert.deepEqual(g.poll(), { intent: { moveX: 0, moveY: 0, attack: false, ranged: false, splash: false, dodge: false, block: false }, presses: [] });
  assert.equal(g.connected, false);
});

test("mergeIntent: keyboard movement wins, attacks combine", () => {
  assert.deepEqual(mergeIntent({ moveX: 1, moveY: 0, attack: false, ranged: false }, { moveX: -1, moveY: 1, attack: true, ranged: true, splash: true }), { moveX: 1, moveY: 1, attack: true, ranged: true, splash: true, dodge: false, block: false });
});

import { controlsLines, setControlsMode, talkKey } from "../src/ui/controls.js";
test("on-screen controls name pad buttons in pad mode and keys otherwise", () => {
  setControlsMode("keys");
  assert.equal(talkKey(), "E");
  assert.ok(controlsLines().some((l) => l.includes("Arrow keys")));
  setControlsMode("pad");
  assert.equal(talkKey(), "A");
  const text = controlsLines().join("\n");
  assert.ok(text.includes("Left stick") && text.includes("Talk / inspect / continue: A") && !text.includes("Arrow keys"));
  setControlsMode("keys");
});

test("stick activation is radial, stable near the boundary, and D-pad overrides drift", () => {
  const { g, set } = rig();
  set(mk([], [0.32, -0.32]));
  const diagonal = g.poll().intent;
  assert.deepEqual([diagonal.moveX, diagonal.moveY], [1, -1]);
  set(mk([], [0.36, 0]));
  assert.equal(g.poll().intent.moveX, 1);
  set(mk([], [0.29, 0]));
  assert.equal(g.poll().intent.moveX, 0);
  set(mk([BUTTONS.left], [0.8, 0]));
  assert.equal(g.poll().intent.moveX, -1);
  set(mk([], [0.36, 0]));
  assert.equal(g.poll().intent.moveX, 0);
});

test("a blocked Gamepad API leaves the keyboard available", () => {
  const g = createGamepad({ getPads() { throw new Error("denied"); } });
  assert.deepEqual(g.poll().presses, []);
  assert.equal(g.connected, false);
});

import { createActionInput } from "../src/input/actions.js";
import { createKeyboard } from "../src/input/keyboard.js";
import { createAccumulator } from "../src/sim/loop.js";

test("brief taps between ticks survive hitstop, never replay across catch-up ticks, and clear on blur", () => {
  const input = createActionInput(), target = new EventTarget();
  const kb = createKeyboard(target, (a, d) => input.press(a, d), d => input.move(d));
  target.addEventListener("blur", () => input.clear());
  const key = (type, code) => target.dispatchEvent(Object.assign(new Event(type), { code }));
  const clock = createAccumulator(), commands = [];
  const tick = () => commands.push(input.consume(kb.getIntent()));
  key("keydown", "ArrowLeft");
  key("keydown", "KeyZ");
  clock.advance(1 / 144, tick);
  key("keyup", "KeyZ");
  key("keyup", "ArrowLeft");
  clock.advance(0, tick);
  assert.equal(commands.length, 0);
  clock.advance(3 / 60, tick);
  assert.deepEqual(commands.map(c => c.press?.action), ["attack", undefined, undefined]);
  assert.deepEqual(commands.map(c => c.moveX), [-1, 0, 0]);
  assert.equal(commands[0].press.moveX, -1);
  key("keydown", "Space");
  target.dispatchEvent(new Event("blur"));
  clock.advance(1 / 60, tick);
  assert.equal(commands.at(-1).press, null);
  assert.equal(commands.at(-1).dodge, false);
  kb.dispose();
});

test("a sampled gamepad tap survives release before a tick and menu input can be discarded", () => {
  const input = createActionInput(), { g, set } = rig();
  set(mk([BUTTONS.rb, BUTTONS.up]));
  input.samplePad(g.poll());
  set(mk([]));
  const released = g.poll();
  input.samplePad(released);
  assert.deepEqual(input.consume(released.intent).press, { action: "ranged", moveX: 0, moveY: -1 });
  assert.equal(input.consume(released.intent).press, null);
  set(mk([BUTTONS.b]));
  input.samplePad(g.poll());
  input.clear();
  input.samplePad(g.poll());
  assert.equal(input.consume(g.poll().intent).press, null);
});

test("a brief physical keyboard attack reaches the next tick at common display rates", () => {
  for (const hz of [30, 60, 120, 144]) {
    const input = createActionInput(), target = new EventTarget(), clock = createAccumulator();
    const kb = createKeyboard(target, (action, direction) => input.press(action, direction));
    for (let trial = 0; trial < 12; trial++) {
      for (const type of ["keydown", "keyup"]) target.dispatchEvent(Object.assign(new Event(type), { code: "KeyZ" }));
      const presses = [];
      for (let frame = 0; frame < Math.ceil(hz / 60); frame++) {
        clock.advance(1 / hz, () => {
          const press = input.consume(kb.getIntent()).press;
          if (press) presses.push(press.action);
        });
      }
      assert.deepEqual(presses, ["attack"], `${hz} Hz trial ${trial}`);
    }
    kb.dispose();
  }
});

import { intentFromKeys } from "../src/input/keyboard.js";
import { CONTROLS, PAD_CONTROLS } from "../src/ui/controls.js";

test("combat help lists distinct live bindings for each input device", () => {
  const names = { attack: "Tankard Smack", ranged: "Beer Blast", splash: "Foam Splash", dodge: "Dodge", block: "Block" };
  const binding = (rows, name) => rows.find(([label]) => label.startsWith(name))[1];
  assert.equal(new Set(Object.values(BUTTONS)).size, Object.keys(BUTTONS).length);
  for (const [action, name] of Object.entries(names)) {
    const key = binding(CONTROLS, name);
    const code = key === "Shift" ? "ShiftLeft" : key === "Space" ? key : "Key" + key;
    const button = BUTTONS[binding(PAD_CONTROLS, name).toLowerCase()];
    const { g, set } = rig();
    set(mk([button]));
    for (const intent of [intentFromKeys(new Set([code])), g.poll().intent]) {
      assert.deepEqual(Object.keys(names).filter(k => intent[k]), [action]);
    }
  }
});

import { createTitleMenu } from "../src/ui/titleMenu.js";
import { createPauseMenu } from "../src/ui/pauseMenu.js";

test("How to Play and pause controls switch together while open", () => {
  const title = createTitleMenu(), pause = createPauseMenu();
  title.pick(title.view().items.indexOf("How to Play"));
  pause.open();
  pause.pick(pause.view().items.indexOf("Controls"));
  try {
    for (const [mode, help, skip] of [["pad", "Y / X", "Hold A in drills, B elsewhere"], ["keys", "H / C", "K"]]) {
      setControlsMode(mode);
      const view = title.view();
      assert.deepEqual(view.lines, pause.view().lines);
      const bindings = new Map(view.lines);
      assert.equal(bindings.get("Pack help / Craft help"), help);
      assert.equal(bindings.get("Skip a lesson"), skip);
      if (mode === "pad") {
        assert.match(bindings.get("Open backpack"), /Click right stick .*RS/);
        assert.match(bindings.get("Tankard check"), /Click left stick .*LS/);
      }
      assert.ok(bindings.has("Save to this slot"));
      assert.ok(bindings.has("Quests, tutorials and maps"));
    }
  } finally {
    setControlsMode("keys");
  }
});

test("journal separates continuous analog scroll from repeatable D-pad presses",()=>{
  const {g,set}=rig();
  const poll=()=>g.poll(.1,false,false,true);
  set(mk([], [.7,.8]));
  assert.equal(poll().scrollY,.8);
  assert.deepEqual(poll().presses,[]);
  set(mk([BUTTONS.down],[0,.8]));
  assert.deepEqual(poll().presses,["down"]);
  set(mk([BUTTONS.right]));
  assert.deepEqual(poll().presses,["right"]);
  set(mk([], [0,-1]));
  assert.deepEqual(poll().presses,[]);
  assert.deepEqual(g.poll().presses,["up"]);
});

import {caption, family} from "../src/input/controllers.js";
test("standard pad positions retain actions across families, including a second slot",()=>{
  for(const [id,labels] of [
    ["Xbox Wireless Controller","A B X Y LB RB LT RT View Start"],
    ["Pro Controller (STANDARD GAMEPAD Vendor: 057e Product: 2009)","B A Y X L R ZL ZR − +"],
    ["Wireless Controller (Vendor: 054c Product: 09cc)","✕ ○ □ △ L1 R1 L2 R2 Share Options"],
    ["DualSense Wireless Controller","✕ ○ □ △ L1 R1 L2 R2 Create Options"]
  ]){
    const live={...mk([0,2,4,5,7,8,9]),id,mapping:"standard",index:2};
    const g=createGamepad({getPads:()=>[{...mk(),index:0},null,live]});
    const p=g.poll();
    assert.equal(caption("A B X Y LB RB LT RT View Start"),labels);
    assert.deepEqual(p.presses,["a","x","lb","rb","rt","back","start"]);
    assert.ok(p.intent.block&&p.intent.attack&&p.intent.ranged&&p.intent.splash);
    assert.deepEqual(g.poll().presses,[]);
    live.axes=[0,1]; live.buttons=mk([13]).buttons;
    assert.equal(g.poll(.01,false,false,true).scrollY,1);
  }
});
test("unregistered raw pads are visible without firing guessed actions",()=>{
  const p={...mk([0]),id:"Switch Pro",mapping:"",index:0};
  const g=createGamepad({getPads:()=>[p]});
  assert.deepEqual(g.poll().presses,[]);
  assert.equal(g.raw,p);
  assert.equal(family(p.id),"Nintendo");
});
