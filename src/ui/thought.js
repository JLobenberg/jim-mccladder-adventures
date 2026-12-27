// The little box over Jim's head. One line, no portrait, no button. He can keep walking.
import { lingers } from "../sim/thoughts.js";

export function createThought(stage) {
  const el = document.createElement("div");
  el.id = "thought";
  el.setAttribute("role", "status");
  stage.append(el);
  let from = null, timer = 0;
  const hide = () => { clearTimeout(timer); from = null; el.classList.remove("show"); };
  return {
    hide,
    get open() { return !!from; },
    show(text, player) {
      clearTimeout(timer);
      from = { x: player.x, y: player.y };
      el.textContent = text;
      el.classList.add("show");
      timer = setTimeout(hide, lingers(text));
    },
    // Follows him, stays inside the picture, and goes once he's walked off.
    follow(player, place, blocked) {
      if (!from) return;
      if (blocked || Math.hypot(player.x - from.x, player.y - from.y) > 4) return hide();
      const { left, top } = place(player), w = el.offsetWidth / stage.clientWidth * 50, h = el.offsetHeight / stage.clientHeight * 100;
      el.style.left = Math.max(w + 1, Math.min(99 - w, left)) + "%";
      el.style.top = Math.max(h + 2, top) + "%";
    }
  };
}
