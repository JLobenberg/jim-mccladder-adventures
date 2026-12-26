import { normalize, down, selectLabels } from "./controllers.js";
// Gamepad (Xbox / "standard" mapping) -> the same intent the keyboard gives, plus button presses.
// Knows nothing about the sim or the renderer. `getPads` is injectable so this runs in Node.
//
//   left stick / D-pad  move (and move through menus / choices)
//   A  talk, advance text, confirm        B  dodge in play; close dialogue / back / close journal
//   X  tankard smack (melee)   RT  foam splash (area)   RB  beer blast (ranged)   B  dodge   LB  block (hold)   LT  brew a top-up
//   Y  next drink        Start  game menu     View (Back)  journal     RS  backpack
//
// poll() returns { intent: {moveX, moveY, attack}, presses: [names] }. Presses are edge-triggered
// (one per physical press). All four directions repeat while held for menus.

export const BUTTONS = { a: 0, b: 1, x: 2, y: 3, lb: 4, rb: 5, lt: 6, rt: 7, back: 8, start: 9, check: 10, pack: 11, up: 12, down: 13, left: 14, right: 15 };
export const DEADZONE = 0.4;
const ACTION_BUTTONS = ["a", "b", "x", "y", "lb", "rb", "lt", "rt", "back", "start", "check", "pack"];
const REPEAT_FIRST = 0.4, REPEAT_NEXT = 0.14; // seconds

const pressed = (pad, i) => { const b = pad.buttons && pad.buttons[i]; return !!b && (typeof b === "object" ? b.pressed || b.value > 0.5 : b > 0.5); };

// Pure: one pad's current state as held directions + button names.
export function readPad(pad, moving = false) {
  const ax = (pad.axes && pad.axes[0]) || 0, ay = (pad.axes && pad.axes[1]) || 0;
  // A circular dead zone gives diagonals the same onset as cardinals. A smaller
  // release threshold keeps the stick from chattering at the edge of the zone.
  const radius = Math.hypot(ax, ay);
  const active = radius > (moving ? 0.30 : DEADZONE);
  const threshold = radius * Math.sin(Math.PI / 8);
  const dpad = ["left", "right", "up", "down"].some(k => pressed(pad, BUTTONS[k]));
  const dpadLeft = pressed(pad,BUTTONS.left), dpadRight = pressed(pad,BUTTONS.right);
  const dpadUp = pressed(pad,BUTTONS.up), dpadDown = pressed(pad,BUTTONS.down);
  const left = dpad ? pressed(pad, BUTTONS.left) : active && ax < -threshold;
  const right = dpad ? pressed(pad, BUTTONS.right) : active && ax > threshold;
  const up = dpad ? pressed(pad, BUTTONS.up) : active && ay < -threshold;
  const down = dpad ? pressed(pad, BUTTONS.down) : active && ay > threshold;
  const held = new Set();
  for (const n of ACTION_BUTTONS) if (pressed(pad, BUTTONS[n])) held.add(n);
  if (up) held.add("up"); if (down) held.add("down");
  if (left) held.add("left"); if (right) held.add("right");
  return { dpadLeft, dpadRight, dpadUp, dpadDown, stickActive: active && !dpad, moveX: (right ? 1 : 0) - (left ? 1 : 0), moveY: (down ? 1 : 0) - (up ? 1 : 0), held };
}

// During play, from a cardinal, enter the neighboring diagonal
// at 20°; if already diagonal, keep it until within 15° of a cardinal.
// Neutral chooses at 18°. The rebound check runs after sector selection.
const STICK_OCTANTS = [[1,0],[1,1],[0,1],[-1,1],[-1,0],[-1,-1],[0,-1],[1,-1]];
function tunedStickSector(pad, prior) {
  const x = pad.axes?.[0] || 0, y = pad.axes?.[1] || 0;
  if (Math.hypot(x,y) <= (prior == null ? 0.33 : 0.25)) return null;
  const angle = Math.atan2(y,x);
  const quarter = Math.round(angle/(Math.PI/2));
  const cardinal = (quarter*2+8)%8;
  const offset = angle-quarter*Math.PI/2;
  const diagonal = (cardinal+Math.sign(offset)+8)%8;
  const threshold = prior === cardinal ? 20 : prior === diagonal ? 15 : 18;
  return Math.abs(offset) + 1e-9 >= threshold*Math.PI/180 ? diagonal : cardinal;
}

export function createGamepad({ filterSnapback = false, getPads = () => (typeof navigator !== "undefined" && navigator.getGamepads ? navigator.getGamepads() : []) } = {}) {
  let raw, error, activity=new Map();
  let prev = new Set();
  let repeatAt = { up: 0, down: 0, left: 0, right: 0 };
  let clock = 0;
  let sector = null;
  let lastStick = null;
  let connected = false, stickActive = false, prevDpadLeft = false, prevDpadRight = false;
  let prevDpadUp = false, prevDpadDown = false;
  const none = { intent: { moveX: 0, moveY: 0, attack: false, ranged: false, splash: false, dodge: false, block: false }, presses: [] };

  return {
    get raw(){return raw},
    get error(){return error},
    poll(dt = 1 / 60, tuned = false, aiming = false, journal = false) {
      clock += dt;
      let pads;
      error="";
      try { pads = getPads(); } catch { pads = []; error="Browser permission denied for gamepads."; }
      const available=Array.from(pads || []).filter(p=>p&&p.connected!==false);
      // A new press takes priority over an idle first slot or drifting stick.
      const now=new Map();
      let button,stick;
      for(const p of available){
        const old=activity.get(p.index);
        const keys=Array.from(p.buttons||[],down);
        const moving=Math.hypot(p.axes?.[0]||0,p.axes?.[1]||0)>.5;
        if(keys.some((v,i)=>v&&!old?.keys[i]))button=p;
        if(moving&&!old?.moving)stick=p;
        now.set(p.index,{keys,moving});
      }
      activity=now;
      const chosen=button||stick||available.find(p=>p.index===raw?.index)||available.find(normalize)||available[0];
      if(raw?.index!==chosen?.index||raw?.id!==chosen?.id){
        prev.clear();sector=lastStick=null;
        stickActive=prevDpadLeft=prevDpadRight=prevDpadUp=prevDpadDown=false;
      }
      raw=chosen;
      selectLabels(raw);
      const pad=raw&&normalize(raw);
      connected = !!pad;
      const filter = filterSnapback && tuned && pad && !aiming && !pressed(pad,BUTTONS.rb);
      if (lastStick && (!filter || lastStick.pad !== pad.index || clock - lastStick.time > .060)) lastStick = null;
      if (!pad) { sector = null; prevDpadLeft = prevDpadRight = prevDpadUp = prevDpadDown = false; stickActive = false; prev = new Set(); return none; }
      const s = readPad(pad, stickActive);
      const directions = ["up", "down", "left", "right"];
      if (tuned && !directions.some(n => pressed(pad,BUTTONS[n]))) {
        sector = tunedStickSector(pad,sector);
        [s.moveX,s.moveY] = STICK_OCTANTS[sector] || [0,0];
        if (filter && sector != null) {
          const [x = 0, y = 0] = pad.axes;
          const radius = Math.hypot(x,y);
          // Compare raw directions even if we skipped the center sample.
          // Suppressed samples never extend the window for a held reversal.
          if (lastStick && radius < .78 && x*lastStick.x + y*lastStick.y < -.8*radius) {
            s.moveX = s.moveY = 0;
          } else {
            lastStick = { x:x/radius, y:y/radius, time:clock, pad:pad.index };
          }
        }
        for (const n of directions) s.held.delete(n);
        if (s.moveX) s.held.add(s.moveX > 0 ? "right" : "left");
        if (s.moveY) s.held.add(s.moveY > 0 ? "down" : "up");
      } else {
        sector = null;
        lastStick = null;
      }
      if (journal && s.stickActive) {
        for (const n of directions) s.held.delete(n);
      }
      stickActive = s.stickActive;
      const presses = [];
      for (const n of ACTION_BUTTONS) if (s.held.has(n) && !prev.has(n)) presses.push(n);
      for (const n of directions) {
        if (!s.held.has(n)) continue;
        if (!prev.has(n)) { presses.push(n); repeatAt[n] = clock + REPEAT_FIRST; }
        else if (clock >= repeatAt[n]) { presses.push(n); repeatAt[n] = clock + REPEAT_NEXT; }
      }
      prev = s.held;
      const dpadStep = Number(s.dpadRight && !prevDpadRight)-Number(s.dpadLeft && !prevDpadLeft);
      const dpadVerticalStep = Number(s.dpadDown && !prevDpadDown)-Number(s.dpadUp && !prevDpadUp);
      prevDpadLeft = s.dpadLeft; prevDpadRight = s.dpadRight;
      prevDpadUp = s.dpadUp; prevDpadDown = s.dpadDown;
      return { intent: { moveX: s.moveX, moveY: s.moveY, attack: s.held.has("x"), ranged: s.held.has("rb"), splash: s.held.has("rt"), dodge: s.held.has("b"), block: s.held.has("lb") }, presses, dpadStep, dpadVerticalStep, ...(journal && {scrollY:pad.axes?.[1] || 0}) };
    },
    get confirmHeld() { return prev.has("a"); },
    get connected() { return connected; }
  };
}

// Keyboard and pad together: keyboard movement wins when both are used.
export function mergeIntent(a, b) {
  return { moveX: a.moveX || b.moveX, moveY: a.moveY || b.moveY, attack: !!(a.attack || b.attack), ranged: !!(a.ranged || b.ranged), splash: !!(a.splash || b.splash), dodge: !!(a.dodge || b.dodge), block: !!(a.block || b.block) };
}
