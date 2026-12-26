import { caption } from "../input/controllers.js";
import { currencyName } from "../data/currency.js";
// Inventory screen DOM (the logic is in inventoryMenu.js). A centred panel inside the stage: title, the equipped weapon and drink mode,
// a five-column grid (icon, stack count), key items, a tooltip line and a hint line. Mouse: click a slot to pick / combine / use.
// One atlas cell as a CSS sprite (CSS picks the cell from --c / --r; pixelated). Falls back to the letter chip when there is no art.
import { iconCell, MUG_ICON_FOR } from "../data/inventory_icons.js";
import { marketHtml } from "./market.js";
function iconHtml(icon, color, mark) {
  if (icon?.file) return `<u class="ic" style="background:url(${icon.file}) center/contain no-repeat"></u>`;
  if (!icon) return `<i style="background:${color}">${mark}</i>`;
  return `<u class="ic" style="--c:${icon[0]};--r:${icon[1]}"></u>`;
}
export { iconHtml };
export function createInventoryView(stage, { onMarket, onKeys, onStack, onWeapons, onSwap, onClickSlot, onClickChoice = () => {}, onClose, onHelp, onCancel }) {
  const el = document.createElement("div");
  el.id = "inventory";
  stage.append(el);
  let shown = false;
  el.addEventListener("click", (e) => {
    const market = e.target.closest("[data-market]");
    if (market) {
      const key = market.dataset.market;
      onMarket(/^\d+$/.test(key) ? Number(key) : key);
      return;
    }
    const keyItem = e.target.closest("[data-pocket]");
    if (keyItem) { onKeys(keyItem.dataset.pocket === "" ? null : Number(keyItem.dataset.pocket)); return; }
    const weapon = e.target.closest("[data-weapon]");
    if (weapon) { onWeapons(weapon.dataset.weapon); return; }
    const stack = e.target.closest("[data-stack]");
    if (stack) { onStack(stack.dataset.stack); return; }
    if (e.target.closest("[data-swap]")) { onSwap(); return; }
    const help=e.target.closest("[data-help]");
    if(help){onHelp(help.dataset.help); return;}
    if(e.target.closest("[data-cancel]")){onCancel();return;}
    const ch = e.target.closest("[data-choice]");
    if (ch) { onClickChoice(Number(ch.dataset.choice)); return; }
    const slot = e.target.closest("[data-slot]");
    if (slot) { onClickSlot(Number(slot.dataset.slot)); return; }
    if (e.target.closest("[data-close]")) onClose();
  });
  const esc = (t) => String(t).replace(/[&<>]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;" })[c]);
  return {
    get open() { return shown; },
    show(v, header, keys, device) {
      shown = true; el.classList.add("show");
      if (v.market) {
        const scroll = el.querySelector(".goods")?.scrollTop ?? 0;
        el.innerHTML = marketHtml(v.market,device,iconHtml);
        const list = el.querySelector(".goods.sales");
        if (list) {
          if (device === "mouse" && scroll) list.scrollTop = scroll;
          else list.querySelector(".cur")?.scrollIntoView({block:"nearest"});
        }
        return;
      }
      const prefix = (key, pad) => device === "mouse" ? "" : (device === "pad" ? caption(pad) : key) + " · ";
      if (v.keyItems) {
        const item = v.keyItems[v.keyIndex];
        const tiles = v.keyItems.map((k,i) => `<button class="slot${i === v.keyIndex ? " cur" : ""}" data-pocket="${i}" aria-pressed="${i === v.keyIndex}" aria-label="${esc(k.name)}">${iconHtml(k.icon,k.color,esc(k.mark))}</button>`).join("");
        el.innerHTML = `<div class="panel bag pocket" role="dialog" aria-label="Key Items">
          <h3>Key Items (${v.keyItems.length}) <button class="link" data-cancel>${prefix("Esc","B")}Backpack</button></h3>
          <div class="eq">Quest items never use backpack slots.</div>
          <div class="grid" style="grid-template-columns:repeat(${v.cols},1fr)">${tiles}</div>
          <div class="tip" aria-live="polite">${item ? `<b>${esc(item.name)}</b><br>${esc(item.tip)}` : "No key items yet."}</div>
          <div class="hint">${device === "mouse" ? "Select an item to inspect" : device === "pad" ? caption("D-pad to inspect · B Back") : "Arrows to inspect · Tab or Esc Back"}</div></div>`;
        el.querySelector(".cur")?.scrollIntoView({block:"nearest"});
        return;
      }
      if (v.weapons) {
        const rows = v.weapons.map(m => {
          const equipped = m.id === v.equipped;
          const bonus = m.blastRange ? " · Blast range +" + Math.round(100*(m.blastRange-1)) + "%" :
            m.id === "pewter_stein" ? " · Guard +1" : "";
          return `<button class="vessel${m.id === v.focus ? " cur" : ""}" data-weapon="${m.id}" aria-pressed="${equipped}">
            ${iconHtml(iconCell(MUG_ICON_FOR,m.id),"#725736",m.name[0])}
            <span><strong>${esc(m.name)}</strong><small>Hit ×${m.damage} · Reach ×${m.reach} · Holds ${m.capacity}${bonus}</small></span>
            <b>${equipped ? "Equipped" : "Equip"}</b></button>`;
        }).join("");
        el.innerHTML = `<div class="panel bag weapons" role="dialog" aria-label="Weapons">
          <h3>Weapons <button class="link" data-cancel>${prefix("Esc","B")}Backpack</button></h3>
          <div class="eq">${esc(header.drink)} · ${esc(header.fill)} charges · Excess spills in smaller mugs</div>
          ${rows}<div class="hint">${device === "mouse" ? "Select a vessel to equip" : "↑ ↓ Choose · "+prefix("Enter","A")+"Equip"+(header.alternate ? " · "+prefix("V","RB")+"Swap" : "")}</div>
        </div>`;
        el.querySelector(".cur")?.scrollIntoView({block:"nearest"});
        return;
      }
      const m = v.manage;
      if (m) {
        const button = (action, text) => `<button data-stack="${action}" class="${m.active === action ? "cur" : ""}">${text}</button>`;
        const cancel = button("cancel", "Cancel");
        el.innerHTML = `<div class="panel stack" role="dialog" aria-label="Manage stack">
          <h3>${m.warning ? "Discard permanently?" : "Backpack"}</h3>
          <strong>${esc(m.name)} ×${m.qty}</strong>
          ${m.warning ? `<p>These items will be destroyed. You cannot recover them.</p>
            <div class="choice">${button("destroy",prefix("Delete","Y")+"Destroy ×"+m.qty)}${cancel}</div>`
          : `<div class="choice">${button("less","−")} Quantity ${m.qty} of ${m.max} ${button("more","+")}</div>
             <p>Drops stay in this room until collected. Walk over them to reclaim. Save to keep changes.</p>
             <div class="choice stack-actions">${button("drop","Drop ×"+m.qty)}${cancel}${button("discard","Discard…")}</div>
             <div class="hint">${device === "mouse" ? "" : "← → Amount · ↑ ↓ Action · " + (device === "pad" ? caption("A") : "Enter") + " Select"}</div>`}
          </div>`;
        if (device === "pad") el.querySelector(".cur")?.scrollIntoView({block:"nearest"});
        return;
      }
      const cells = v.slots.map((s) => `<button class="slot${s.cursor ? " cur" : ""}${s.picked ? " picked" : ""}${s.partner ? " partner" : ""}${s.itemId ? "" : " empty"}" data-slot="${s.i}" title="${esc(s.name)}">`
        + (s.itemId ? `${iconHtml(s.icon, s.color, esc(s.mark))}${s.qty > 1 ? `<b>${s.qty}</b>` : ""}` : "") + `</button>`).join("");
      const pocket = `<button class="link${v.header === "keys" ? " cur" : ""}" data-pocket="">${prefix("Tab","↑ →")}Key Items (${v.keyCount})</button>`;
      const tip = v.tooltip ? `<b>${esc(v.tooltip.name)}</b>${v.tooltip.qty > 1 ? ` \u00d7${v.tooltip.qty}` : ""} \u2014 ${esc(v.tooltip.text)}` : "&nbsp;";
      el.innerHTML = `<div class="panel bag"><h3>Backpack <button class="link" data-help="pack">${device==="pad"?caption("Y · "):device==="mouse"?"":"H · "}Help</button>
        <button class="link" data-help="craft">${device==="pad"?caption("X · "):device==="mouse"?"":"C · "}Craft Help</button>
        <button class="x" data-close="1" title="Close">\u00d7</button></h3>`
        + `<div class="eq">${header.weaponIcon ? iconHtml(header.weaponIcon) : ""}${esc(header.weapon)} ${v.choice ? "" : `<button class="link${v.header === "weapons" ? " cur" : ""}" data-weapon="">${device === "mouse" ? "" : "↑ "}Weapons</button> ${pocket}`}</div>`
        + (header.coins !== undefined ? `<div class="purse"><span class="coin">${header.coins} ${currencyName(header.coins)}</span> · ${v.slots.filter(s=>s.qty).length} / ${v.slots.length} slots used</div>` : "")
        + `<div class="eq">${header.drinkIcon ? iconHtml(header.drinkIcon) : "Drink: "}${esc(header.drink)} \u00b7 ${esc(header.fill)}<br>${esc(header.effect)}</div>`
        + (header.alternate ? `<div class="eq"><button class="link" data-swap>${device === "pad" ? caption("RB · ") : device === "mouse" ? "" : "V · "}Equip ${esc(header.alternate)}</button>
          </div>` : "")
        + `<div class="grid" style="grid-template-columns:repeat(${v.cols},1fr)">${cells}</div>`
        + `<div class="keys">${v.releasable ? `<button class="link" data-stack="open">${prefix("G","LT")}Drop / Discard</button>` : v.tooltip && !v.choice ? "<em>Protected</em>" : ""}</div>`
        + `${v.choice ? `<div class="choice"><em>Make which?</em>${v.choice.options.map((o, i) => `<button data-choice="${i}" class="${i === v.choice.index ? "cur" : ""}">${esc(o.name)}</button>`).join("")}</div>` : ""}`
        + `<div class="tip">${tip}</div><div class="msg">${v.slots.some(s=>s.picked)?'<button class="link" data-cancel>Clear pick</button> ':""}${v.message ? esc(v.message) : "&nbsp;"}</div>`
        + `<div class="hint">${esc(keys)}</div></div>`;
      el.querySelector(v.choice ? "[data-choice].cur" : ".cur")?.scrollIntoView({block:"nearest"});
    },
    hide() { shown = false; el.classList.remove("show"); }
  };
}
