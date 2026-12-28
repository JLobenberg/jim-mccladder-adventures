// Film bars, one button prompt and the closing fade for Farty's Power Reveal · Claude.
const KEYS = { hold: { keys: "Shift", pad: "LB", touch: "Block" }, press: { keys: "Z", pad: "X", touch: "Smack" } };
export function createRescueUI(stage) {
  const doc = stage.ownerDocument, el = doc.createElement("div");
  el.id = "rescue"; el.hidden = true;
  el.innerHTML = '<i></i><i></i><p hidden><kbd></kbd><span></span><b><u></u></b></p><em></em>';
  stage.append(el);
  const [p, key, text, bar, black] = ["p", "kbd", "span", "u", "em"].map(q => el.querySelector(q));
  return (r, device, hidden) => {
    const on = !!r && !hidden;
    stage.classList.toggle("rescue", !!r); el.hidden = !on;
    if (!on) return;
    const ask = r.prompt;
    p.hidden = !ask;
    if (ask) {
      key.textContent = KEYS[ask.kind][device] ?? KEYS[ask.kind].keys;
      text.textContent = ask.kind === "hold" ? (ask.down ? "Hold it!" : "Hold: keep the shield up") : ask.text;
      p.className = ask.kind + (ask.down ? " down" : "");
      bar.style.width = Math.round(ask.k * 100) + "%";
    }
    black.style.opacity = r.fade || 0;
  };
}
