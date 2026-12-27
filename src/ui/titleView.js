import { createNameKeyboard } from "./nameKeyboard.js";

// DOM for a full-screen menu overlay (the title screen and the in-game menu share it). Lives inside
// #stage so it scales with the picture (see index.html). view = { small, big, heading, lines, items,
// selected } from titleMenu / pauseMenu. onPick(i) is called when a row is clicked. Redraws only
// when the view data changes.
export function createTitleView(stage, { id = "title", onScroll, onPick = () => {}, onHover = () => {}, onAdjust = () => {} } = {}) {
  const el = document.createElement("div");
  el.id = id;
  el.className = "menu-overlay";
  el.innerHTML = '<div class="logo"><div class="small"></div><div class="big"></div><div class="subtitle"></div></div>' +
    '<div class="note"></div><div class="menu"></div><div class="keys"></div>';
  stage.append(el);
  const menu = el.querySelector(".menu");
  const note = el.querySelector(".note");
  let pointerSeen=false;
  if(id==="title"){
    el.addEventListener("mousemove",e=>{
      if(pointerSeen && !e.movementX && !e.movementY)return;
      pointerSeen=true;
      const tip=menu.querySelector(".title-tip");
      if(tip)tip.hidden=!tip.parentElement.contains(e.target);
    });
    el.addEventListener("mouseleave",()=>{
      pointerSeen=false;
      const tip=menu.querySelector(".title-tip");
      if(tip)tip.hidden=true;
    });
  }
  // A smooth scroll emits many events. Sound only the start of the gesture.
  let lastScroll = -Infinity;
  note.addEventListener("scroll", () => {
    if (!note.classList.contains("scroll") || !el.classList.contains("show")) return;
    const now = performance.now();
    if (now - lastScroll > 160) onScroll?.();
    lastScroll = now;
  });
  const small = el.querySelector(".small");
  const big = el.querySelector(".big");
  const subtitle = el.querySelector(".subtitle");
  const keys = el.querySelector(".keys");
  const input = document.createElement("input");
  input.className = "player-name";
  input.setAttribute("aria-label", "Player name");
  input.maxLength = 16;
  input.autocomplete = "off";
  input.hidden = true;
  input.addEventListener("keydown", e => {
    if (e.isComposing || !["Enter", "Escape", "ArrowUp", "ArrowDown"].includes(e.code)) e.stopPropagation();
  });
  note.after(input);
  const editor = createNameKeyboard(el, input, { done: () => onPick(0), cancel: () => onPick(1) });
  let nameTitle;
  let last = "";
  return {
    editName(button) {
      if (input.hidden) return false;
      editor.open(nameTitle);
      editor.press(button);
      return true;
    },
    get playerName() { return input.value; },
    show(view) {
      const key = JSON.stringify(view.sliders ? {...view, sliders:view.sliders.map(s=>s?.id ?? null)} : view);
      if (key === last) {
        for (const [i, slider] of (view.sliders ?? []).entries()) {
          if (!slider) continue;
          const row=menu.children[i], input=row?.querySelector("input"), output=row?.querySelector("output");
          const value=String(Math.round(slider.value*100));
          if(input && input.value!==value) input.value=value;
          if(output && output.textContent!==value+"%") output.textContent=value+"%";
        }
        return;
      }
      const firstDraw = !last;
      el.classList.add("show");
      last = key;
      if (view.nameInput !== undefined && input.hidden) {
        input.hidden = false;
        input.value = view.nameInput;
        input.focus();
        input.select();
        nameTitle = view.big + " · " + view.heading;
      }
      if (view.nameInput === undefined) {
        editor.close();
        input.hidden = true;
      } else {
        if (view.padName) editor.open(nameTitle);
        if (editor.active && view.big + " · " + view.heading !== nameTitle) editor.error(view.heading);
      }
      small.textContent = view.small || "";
      small.style.display = view.small ? "block" : "none";
      big.textContent = view.big || "";
      subtitle.textContent = view.subtitle || "";
      el.classList.toggle("left", view.layout === "left"); // the title layout: logo and buttons on the left, art on the right
      keys.textContent = view.footer || "";
      const scroll = view.scroll && note.classList.contains("scroll") ? note.scrollTop : 0;
      note.classList.toggle("scroll", !!view.scroll);
      if (view.scroll) {
        note.replaceChildren();
        const hint = document.createElement("div");
        hint.className = "scroll-help";
        hint.textContent = view.heading;
        note.append(hint);
        for (const [action, binding, section] of view.lines) {
          if (section) {
            const group = document.createElement("h3");
            group.textContent = section;
            note.append(group);
          }
          const row = document.createElement("div");
          row.className = "binding";
          const keys = document.createElement("span");
          keys.textContent = binding;
          row.append(action, keys);
          note.append(row);
        }
      } else note.textContent = [view.heading, ...(view.lines || [])].filter(Boolean).join("\n");
      note.scrollTop = scroll;
      const menuTop = view.scrollItems && el.classList.contains("dungeon-menu") ? menu.scrollTop : 0;
      el.classList.toggle("dungeon-menu",!!view.scrollItems);
      el.classList.toggle("development-menu", view.screen === "development");
      el.classList.toggle("audio-settings", !!view.sliders);
      menu.replaceChildren(...view.items.map((text, i) => {
        const row = document.createElement("div");
        row.className = "opt" + (i === view.selected ? " sel" : "");
        const icon = document.createElement("i");
        const label = document.createElement("span");
        label.textContent = text;
        row.append(icon, label);
        const slider=view.sliders?.[i];
        if (slider) {
          row.classList.add("volume-row");
          const range=document.createElement("input"), output=document.createElement("output");
          range.type="range"; range.min="0"; range.max="100"; range.step="5";
          range.value=String(Math.round(slider.value*100));
          range.setAttribute("aria-label",text);
          output.textContent=range.value+"%";
          range.addEventListener("input",()=>{
            output.textContent=range.value+"%";
            onAdjust(slider.id, Number(range.value)/100);
          });
          // Native keyboard range interaction must not also navigate the menu.
          range.addEventListener("keydown",e=>{
            if (["ArrowLeft","ArrowRight","Home","End","PageUp","PageDown"].includes(e.code)) e.stopPropagation();
          });
          range.addEventListener("click", e=>e.stopPropagation());
          row.append(range,output);
          return row;
        }
        if (view.summaries?.[i]) {
          const summary = document.createElement("small");
          summary.textContent = view.summaries[i];
          row.classList.add("campaign-revision");
          row.append(summary);
        }
        if (id === "title" && view.tip && i === view.selected) {
          const tip=document.createElement("aside");
          tip.className="title-tip";
          tip.setAttribute("role","tooltip");
          tip.textContent=view.tip;
          // The first title row is preselected before the player moves the pointer.
          if (firstDraw && view.screen === "main") {
            tip.hidden = true;
            // The row can appear under a stationary cursor without a mousemove.
            row.addEventListener("mouseenter", () => { tip.hidden = false; });
          }
          row.append(tip);
        }
        row.addEventListener("click", () => onPick(i));
        // The mouse moves the highlight too, but only on real mouse movement (a redraw under a resting pointer must not steal the keyboard's selection).
        row.addEventListener("mousemove", (e) => { if (e.movementX || e.movementY || (id==="title" && (view.screen==="main" || view.screen==="development") && !pointerSeen)) onHover(i); });
        return row;
      }));
      if (view.scrollItems) {
        menu.scrollTop=menuTop;
        const active=menu.children[view.selected];
        if (active) {
          const box=menu.getBoundingClientRect(), row=active.getBoundingClientRect();
          if (row.bottom>box.bottom) menu.scrollTop+=row.bottom-box.bottom+4;
          if (row.top<box.top) menu.scrollTop-=box.top-row.top+4;
        }
      }
    },
    // Scroll the text area (Up / Down, stick) one step; dir -1 up, +1 down. No effect when the text fits.
    scrollText(dir) { note.scrollBy({ top: dir * Math.max(24, note.clientHeight * 0.35), behavior: "smooth" }); },
    hide() { el.classList.remove("show"); last = ""; }
  };
}
