import { caption } from "../input/controllers.js";
// One editor for both naming flows. Only the owner of the field can save a name.
const layout = ["1234567890", "QWERTYUIOP", "ASDFGHJKL'", "ZXCVBNM-.!", "ÁÉÍÓÚ",
  ["Shift", "Space", "Erase", "Cancel", "Done"]];
const shortcuts = { x:"Erase", y:"Done", b:"Cancel", start:"Done", rb:"Shift" };
const labels = { Cancel:"B Cancel", Done:"Y Done" };

export function nameKeys() {
  // Preserve the column when travelling through the double-width rows.
  let column = 0, row = 1, upper = true;
  const index = () => Math.floor(column * layout[row].length / 10);
  function rows() {
    return layout.map(line => Array.from(line, k => upper || k.length > 1 ? k : k.toLowerCase()));
  }
  return {
    rows,
    position: () => [row, index()],
    press(button, at) {
      if (at) {
        row = at[0];
        column = at[1] * 10 / layout[row].length;
      }
      if (button === "up" || button === "down") {
        row = (row + (button === "up" ? -1 : 1) + layout.length) % layout.length;
      } else if (button === "left" || button === "right") {
        const step = 10 / layout[row].length;
        column = (column + (button === "left" ? -step : step) + 10) % 10;
      } else {
        const key = button === "a" ? rows()[row][index()] : shortcuts[button];
        if (key === "Shift") upper = !upper;
        else return key;
      }
    }
  };
}

// Match native replacement and Backspace, including a selected old name.
export function editText(field, key) {
  let start = field.selectionStart;
  const end = field.selectionEnd;
  const text = key === "Space" ? " " : key === "Erase" ? "" : key;
  if (!text && start === end && start) start -= Array.from(field.value.slice(0,start)).pop().length;
  if (field.value.length - (end - start) + text.length > field.maxLength) return;
  field.setRangeText(text, start, end, "end");
}

export function createNameKeyboard(host, field, { done, cancel, manage }) {
  let board, keys, lines, placeholder, status, count, heading;
  function update() {
    count.textContent = field.value.length + " / " + field.maxLength;
    status.textContent = heading;
  }
  function paint() {
    const [row, col] = keys.position();
    keys.rows().forEach((line,r) => line.forEach((key,c) => {
      const button = lines[r].children[c];
      button.textContent = caption(labels[key]) || key;
      button.classList.toggle("current", r === row && c === col);
    }));
  }
  function press(button, at) {
    const key = keys.press(button, at);
    if (key === "Cancel") return cancel();
    if (key === "Done") {
      if (field.value.trim()) done();
      else status.textContent = "Enter a player name";
      return;
    }
    if (key) {
      editText(field,key);
      update();
    }
    paint();
  }
  function keyboard(e) {
    if (e.isComposing) { e.stopPropagation(); return; }
    if (e.key === "Enter" || e.key === "Escape") {
      e.preventDefault();
      e.stopPropagation();
      if (!e.repeat) press(e.key === "Enter" ? "y" : "b");
    } else if (e.key.startsWith("Arrow")) e.stopPropagation();
  }
  function open(title) {
    if (board) return;
    heading = title;
    keys = nameKeys();
    board = document.createElement("section");
    board.id = "name-board";
    board.setAttribute("aria-label", "Name keyboard");
    board.innerHTML = '<div role="status"></div><div class="name-line"><output></output></div>';
    status = board.firstChild;
    count = board.querySelector("output");
    // Reuse the real field, its selection, maxlength and native text editing.
    const { selectionStart, selectionEnd } = field;
    placeholder = document.createComment("name field");
    field.replaceWith(placeholder);
    count.before(field);
    lines = keys.rows().map((line,r) => {
      const strip = document.createElement("div");
      for (let c=0; c<line.length; c++) {
        const button = document.createElement("button");
        button.type = "button";
        button.tabIndex = -1;
        button.onclick = () => press("a",[r,c]);
        strip.append(button);
      }
      board.append(strip);
      return strip;
    });
    const hints = document.createElement("div");
    hints.className = "name-hints";
    hints.textContent = caption("D-pad / LS Move   ·   A Type   ·   X Backspace   ·   RB Shift");
    if (manage) {
      const profiles = document.createElement("button");
      profiles.type = "button";
      profiles.textContent = caption("LB Profiles");
      profiles.onclick = manage;
      hints.append(profiles);
    }
    board.append(hints);
    board.onpointerdown = e => { if (e.target !== field) e.preventDefault(); };
    host.classList.add("naming");
    host.append(board);
    field.addEventListener("input",update);
    field.addEventListener("keydown",keyboard);
    field.focus({preventScroll:true});
    field.setSelectionRange(selectionStart,selectionEnd);
    update();
    paint();
  }
  return {
    open, press,
    get active() { return !!board; },
    error(message) { status.textContent = message; },
    close() {
      if (!board) return;
      field.removeEventListener("input",update);
      field.removeEventListener("keydown",keyboard);
      placeholder.replaceWith(field);
      host.classList.remove("naming");
      board.remove();
      board = lines = null;
    }
  };
}
