import { caption } from "../input/controllers.js";
// One list feeds both How to Play and the pause menu. Context matters:
// C casts in the field but opens recipe help inside the backpack.
const bindings = [
  // Action, keyboard, standard controller, optional section heading
  ["Move · eight directions", "Arrow keys", "Left stick or D-pad", "Exploration"],
  ["Talk / inspect / continue", "E or Enter", "A"],
  ["Advance dialogue", "Space", null],
  ["Leave optional dialogue", null, "B"],
  ["Dialogue choices", "Up / Down then Enter, or 1–4", "Up / Down then A"],
  ["Tankard check", "T", "Click left stick (LS)"],
  ["Tankard Smack · Smash the enemy with your Tankard", "Z", "X", "Combat"],
  ["Beer Blast (free shot)", "X", "RB"],
  ["Beer Blast · aim", "Hold X · arrows select · release to fire", "Hold RB · D-pad selects · release to fire"],
  ["Brewhand counter", "Block or dodge, then Z", "Block or dodge, then X"],
  ["Foam Splash (2 drink charges)", "C", "RT"],
  ["Dodge", "Space", "B"],
  ["Block (hold facing the attacker)", "Shift", "LB"],
  ["Switch unlocked drinks", "Q or 1–4", "Y"],
  ["Tutorial buttons", null, "D-pad / A"],
  ["Skip a lesson", "K", "Hold A in drills, B elsewhere"],
  ["Brew (Hops + Water, 1 each)", "R", "LT", "Backpack and crafting"],
  ["Open backpack", "I", "Click right stick (RS) or Start → Inventory"],
  ["Move / pick an item", "Arrows / Enter", "D-pad / A"],
  ["Weapons / equip", "Up from top row, then Enter", "D-pad up from top row, then A"],
  ["Swap owned Stein / Decanter", "V", "RB"],
  ["Use selected item", "Enter or click again", "A again"],
  ["Combine with blue partner", "Enter or click", "A"],
  ["Drop / discard stack", "G, then ← / → for amount", "LT, then left / right for amount"],
  ["Confirm permanent discard", "Delete", "Y at warning"],
  ["Pack help / Craft help", "H / C", "Y / X"],
  ["Clear pick / back", "Esc", "LB clears pick, B backs out"],
  ["Village Market tabs / goods", "Left, right / up, down", "D-pad left, right / up, down"],
  ["Open journal", "Tab", "View", "Journal and maps"],
  ["Quests, tutorials and maps", "Left / Right", "D-pad left / right"],
  ["Select entry", "Up / Down", "D-pad or left stick ↑ ↓"],
  ["Scroll text", "Page Up / Page Down", "A Read · ↑ ↓ or LB / RB · B List"],
  ["All lessons from Help", "Enter", "A while reading"],
  ["Pause, save or exit", "M (Esc also backs out of menus)", "Start", "Menus and saves"],
  ["Party names", "P to focus · Enter for Party", "Start → Party"],
  ["Navigate / select / back", "Up or Down / Enter / Esc", "D-pad / A / B"],
  ["Save to this slot", "F9 or Menu → Save Game", "Start → Save Game"],
  ["Exit without saving", "Keep last save only", "Keep last save only"],
  ["Sound / fullscreen", "O / F", "Start → Music or Fullscreen"],
  ["Name cursor / change letter", null, "Left or Right / LB or RB"],
  ["Delete letter / space", null, "X / Y"]
];

const forDevice = (index) => bindings.filter((row) => row[index]).map((row) => [row[0], row[index], row[3]]);
export const CONTROLS = forDevice(1);
export const PAD_CONTROLS = forDevice(2);

const TOUCH_CONTROLS = [
  ["Walk / face", "Drag the thumbstick", "Exploration"],
  ["Interact / continue", "Tap Use, then tap the dialogue or a choice"],
  ["Check tankard", "☰ → Check"],
  ["Smack / Dodge", "Tap the move", "Combat"],
  ["Blast", "Tap to shoot or hold, tap target arrows and release"],
  ["Guard", "Face the enemy and hold Block"],
  ["Area attack", "Tap Foam or your special skill"],
  ["Brew / change drink", "☰ → Brew or Drink", "Menus"],
  ["Inventory", "☰ → Backpack · Tap twice to use"],
  ["Weapons", "Backpack → Weapons · Tap to equip"],
  ["Notes / quests", "☰ → Journal · Tap a quest to track it"],
  ["Settings / save", "☰ → Pause"]
];

// Last active device: which scheme the on-screen text shows. main.js flips it when the player switches device.
let mode = "keys";
export const setControlsMode = (m) => {
  mode = m === "touch" ? "touch" : m === "pad" ? "pad" : "keys";
};
// The key to name in prompts: "E" with a keyboard, "A" with a pad.
export const talkKey = () => mode==="touch"?"Use":(mode === "pad" ? caption("A") : "E");

export const controlRows = () => mode==="touch"?TOUCH_CONTROLS:(mode === "pad" ? PAD_CONTROLS.map(([a,b,c])=>[a,caption(b),c]) : CONTROLS);
export const controlsHeading = () =>
  mode==="touch"?"Touch · Swipe to scroll":mode === "pad" ? "Controller · D-pad up / down to scroll" : "Keyboard · Up / Down or mouse wheel to scroll";
export const controlsLines = () => controlRows().map(([what, keys]) => `${what}: ${keys}`);
