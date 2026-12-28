// A named health bar for one-boss rooms. Notches mark where the next phase starts.
export function createBossBar(stage, name, notches) {
  const doc = stage.ownerDocument, root = doc.createElement("div");
  root.id = "boss-bar"; root.hidden = true;
  root.setAttribute("role", "meter"); root.setAttribute("aria-label", name + " health"); root.setAttribute("aria-valuemin", "0"); root.setAttribute("aria-valuemax", "100");
  const label = doc.createElement("span"), track = doc.createElement("i"), fill = doc.createElement("b");
  track.append(fill, ...notches.map(n => { const m = doc.createElement("u"); m.style.left = n * 100 + "%"; return m; }));
  root.append(label, track); stage.append(root);
  let last = "";
  return (b, visible) => {
    const show = !!visible && !!b?.awake, share = show ? Math.max(0, b.hp / b.maxHp) : 0, key = [show, share.toFixed(3), !!b?.open, b?.phase, b?.call].join();
    if (key === last) return;
    last = key;
    root.hidden = !show;
    if (!show) return;
    root.classList.toggle("open", !!b.open);
    label.textContent = b.call ? name+" · "+b.call : b.open ? "Stumbling! Hit him!" : name;
    fill.style.width = share * 100 + "%";
    root.setAttribute("aria-valuenow", String(Math.round(share * 100)));
  };
}
