// Keyboard -> intent. Knows nothing about the simulation or the renderer.
// Intent: { moveX: -1|0|1, moveY: -1|0|1, attack, ranged, splash, dodge, block: boolean }  (up/north is moveY = -1)
// Arrow keys move (right hand); the left hand has the actions: Z = tankard smack (melee), X = beer blast (ranged),
// C = foam splash (area), Space = dodge, Shift (hold) = block.

const LEFT = ["ArrowLeft"];
const RIGHT = ["ArrowRight"];
const UP = ["ArrowUp"];
const DOWN = ["ArrowDown"];
const ATTACK = ["KeyZ"];  // tankard smack (E / Enter are for talking)
const RANGED = ["KeyX"];  // beer blast
const SPLASH = ["KeyC"];  // foam splash (area attack, costs drink)
const DODGE = ["Space"];  // dash with i-frames (Space also advances a conversation that is already open)
const BLOCK = ["ShiftLeft", "ShiftRight"]; // guard: held
const GAME_KEYS = new Set([...BLOCK, ...LEFT, ...RIGHT, ...UP, ...DOWN, ...ATTACK, ...RANGED, ...SPLASH, ...DODGE]);

const anyDown = (down, codes) => codes.some((c) => down.has(c));

// Pure helper (testable in Node). Opposing keys cancel out.
export function intentFromKeys(down) {
  return {
    moveX: (anyDown(down, RIGHT) ? 1 : 0) - (anyDown(down, LEFT) ? 1 : 0),
    moveY: (anyDown(down, DOWN) ? 1 : 0) - (anyDown(down, UP) ? 1 : 0),
    attack: anyDown(down, ATTACK),
    ranged: anyDown(down, RANGED),
    splash: anyDown(down, SPLASH),
    dodge: anyDown(down, DODGE),
    block: anyDown(down, BLOCK)
  };
}

const actions = { KeyZ: "attack", KeyX: "ranged", KeyC: "splash", Space: "dodge" };

export function createKeyboard(target = window, onPress = () => {}, onMove = () => {}, onRelease = () => {}) {
  const down = new Set();
  const onKeyDown = (e) => {
    if (!GAME_KEYS.has(e.code)) return;
    e.preventDefault();
    if (e.repeat || down.has(e.code)) return;
    down.add(e.code);
    if (e.code.startsWith("Arrow")) onMove(intentFromKeys(down), e.code);
    if (actions[e.code]) onPress(actions[e.code], intentFromKeys(down));
  };
  const onKeyUp = (e) => {
    if (down.delete(e.code) && actions[e.code]) onRelease(actions[e.code], intentFromKeys(down));
  };
  const onBlur = () => down.clear();

  target.addEventListener("keydown", onKeyDown);
  target.addEventListener("keyup", onKeyUp);
  target.addEventListener("blur", onBlur);
  return {
    getIntent: () => intentFromKeys(down),
    dispose() {
      target.removeEventListener("keydown", onKeyDown);
      target.removeEventListener("keyup", onKeyUp);
      target.removeEventListener("blur", onBlur);
    }
  };
}
