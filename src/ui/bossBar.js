// A named health bar for one-boss rooms. Notches mark where the next phase starts.
export function createBossBar(stage, name, notches, options = {}) {
  const doc = stage.ownerDocument, root = doc.createElement("div");
  root.id = options.id ?? "boss-bar"; root.classList.add("boss-health-bar"); root.hidden = true;
  if(options.slot != null){root.classList.add("boss-health-stacked");root.style.top="calc(var(--s) * "+(5+options.slot*11)+"px)";}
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
    label.textContent = options.exactLabel ? name : b.call ? name+" · "+b.call : b.open ? "Stumbling! Hit him!" : name;
    fill.style.width = share * 100 + "%";
    root.setAttribute("aria-valuenow", String(Math.round(share * 100)));
  };
}

// Keep each clone's bar bound to its own HP and open window, in arrival order.
export function createCultistBossStack(stage) {
  const bars=Array.from({length:5},(_,slot)=>createBossBar(stage,"Cultist",[1/3,2/3],{id:"cultist-bar-"+slot,slot,exactLabel:true}));
  return (state,visible)=>{
    const hoods=state.enemies.filter(e=>e.cultistBoss);
    bars.forEach((bar,i)=>{
      const e=hoods[i], c=e?.cultistContext;
      bar(e&&{hp:e.hp,maxHp:e.maxHp,awake:true,phase:e.duelPhase,open:c?.until>state.midgame.ticks},visible&&state.midgame.phase==="escalation");
    });
  };
}
