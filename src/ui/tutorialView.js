import { caption } from "../input/controllers.js";
import { iconHtml } from "./inventoryView.js";
import { ICON_FOR, iconCell } from "../data/inventory_icons.js";

export const lessonIcon = (id) => (id ? iconHtml(iconCell(ICON_FOR, id)) : "");

export function createTutorialView(root, { allowed = () => true, upperHud, resume, skip, openPack, openJournal, openMenu, brew, drink }) {
  const card = document.createElement("aside"),
    shortcuts = document.createElement("nav");
  card.id = "lesson";
  card.setAttribute("aria-live", "polite");
  shortcuts.id = "shortcuts";
  const actions = [
    ["M", "Start", "Menu", openMenu],
    ["I", "Click RS", "Backpack", openPack],
    ["Tab", "View", "Journal", openJournal],
    ["R", "LT", "Brew", brew],
    ["Q", "Y", "Drink", drink]
  ];
  let shortcutMode;
  function showShortcuts(pad, canSwitch) {
    const mode = caption("A") + pad + ":" + canSwitch + actions.map(a=>+allowed(a[2])).join("");
    if (mode === shortcutMode) return;
    shortcutMode = mode;
    shortcuts.replaceChildren();
    actions.forEach(([key, buttonName, label, action]) => {
      if (!allowed(label)) return;
      if (label === "Drink" && !canSwitch) return;
      const button = document.createElement("button");
      button.innerHTML = `<b>${pad ? caption(buttonName) : key}</b> ${label}`;
      button.onclick = () => {
        button.blur();
        action();
      };
      shortcuts.append(button);
    });
  }
  shortcuts.hidden = card.hidden = true;
  upperHud.append(card);
  root.append(shortcuts);
  card.onclick = (e) => {
    if (e.target.closest("[data-resume]")) resume();
    if (e.target.closest("[data-skip]")) skip();
    if (e.target.closest("[data-pack]")) openPack();
  };
  let selected = 0, stepKey = "";
  function highlight() {
    card.querySelectorAll("button").forEach((button, i) => {
      button.classList.toggle("pad-selected", i === selected);
      const label = button.hasAttribute("data-skip") ? "Skip" : "Backpack";
      button.textContent = (i === selected ? caption("A · ") : i === 1 ? caption("B · ") : "") + label;
    });
  }
  let last = "",
    target = null,
    timer;
  return {
    get visible() {
      return !card.hidden;
    },
    get field() { return !card.hidden && card.classList.contains("field"); },
    get hasButtons() {
      return !card.hidden && !!card.querySelector("[data-pack]");
    },
    navigate(direction) {
      selected = direction > 0 ? 1 : 0;
      highlight();
    },
    confirmButton() {
      if (selected) skip();
      else openPack();
    },
    confirm(n) {
      const hearts = root.querySelector("#hearts");
      hearts.dataset.restore = "+" + n + " " + (n === 1 ? "heart" : "hearts");
      clearTimeout(timer);
      timer = setTimeout(() => delete hearts.dataset.restore, 2100);
    },
    draw(lesson, device, inventory, canOpen, slot, wrong, canSwitch) {
      if (canOpen) showShortcuts(device === "pad", canSwitch);
      if (shortcuts.hidden !== !canOpen) shortcuts.hidden = !canOpen;
      const next =
        lesson && root.querySelector(lesson.target === "item" ? '[data-slot="' + slot + '"]' : lesson.target);
      if (target !== next) {
        target?.classList.remove("guided");
        next?.classList.add("guided");
        target = next;
      }
      const sig = JSON.stringify([caption("A"),lesson, device, inventory, wrong]);
      if (sig === last) return;
      last = sig;
      card.hidden = !lesson;
      const step = lesson ? lesson.id + ":" + lesson.position : "";
      if (step !== stepKey || device !== "pad") selected = 0;
      stepKey = step;
      const parent=lesson?.paused ? root : upperHud;
      if (card.parentElement!==parent) parent.append(card);
      card.classList.toggle("practice-pause",!!lesson?.paused);
      if (!lesson) return;
      card.classList.toggle("field", !!lesson.field);
      card.classList.toggle("brief", !!lesson.brief);
      card.classList.toggle("beside", inventory);
      const cancel = device === "pad" ? caption("LB") : (device === "mouse" || device==="touch") ? "Clear pick" : "Esc";
      const text =
        wrong && lesson.target === "item" ? "Choose " + cancel + " to clear the current pick first." : lesson.text;
      const key = device === "pad" ? (lesson.move || lesson.field ? caption("Hold A · ") : caption("B · ")) : (device === "mouse" || device==="touch") ? "" : "K · ";
      const button = lesson.paused ? `<button data-resume>${device==="pad"?caption("A"):device==="touch"?"Tap":"Enter"} · ${lesson.button}</button>` : lesson.field || lesson.move || lesson.id === "sluice" || inventory || (lesson.id === "refill" && lesson.position === 1)
        ? ""
        : "<button data-pack>Backpack</button>";
      const counter = lesson.brief ? "" : " · " + lesson.position + "/" + lesson.total;
      card.innerHTML = `<strong>${lesson.title}${counter}</strong>
        <div>${lessonIcon(lesson.item)}${text}</div>
        ${button} ${lesson.required ? "" : `<button data-skip>${key}Skip</button>`}`;
      if (device === "pad" && button && !lesson.paused) highlight();
    }
  };
}
