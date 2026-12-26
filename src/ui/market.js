import { caption } from "../input/controllers.js";
import { currencyName } from "../data/currency.js";
import { balance, quote, catalogue, counters, trade } from "../sim/market.js";
import { BACKPACK_SLOTS, REINFORCED_SLOTS } from "../data/inventory_items.js";
import { ICON_FOR, iconCell } from "../data/inventory_icons.js";

export function createMarket(inv, story, close, save, key) {
  const stock = catalogue(key), tabs = Object.keys(stock);
  let tab = "Buy", cursor = 0, pending = null, yes = false, message = "";
  function offers() {
    const rows = stock[tab].map(({id}) => quote(inv,story,tab,id,1,key))
      .filter(row => tab !== "Sell" || row.held > 0);
    cursor = Math.max(0,Math.min(cursor,rows.length-1));
    return rows;
  }
  function select(action) {
    if (action === "back") {
      if (!pending) return close();
      pending = null;
      message = "";
      return;
    }
    if (pending) {
      // Never resolve confirmation against a row index. A stack may have
      // disappeared, moving an unrelated item into the same visible row.
      const {id,qty,held,price,after} = pending;
      const now = quote(inv,story,tab,id,qty,key);
      if (now.error || now.held !== held || now.price !== price || now.after !== after) {
        pending = null;
        message = "Offer changed. Review again.";
        return;
      }
      if (tab === "Sell" && (action === "more" || action === "less")) {
        const next = Math.max(1,Math.min(held,qty + (action === "more" ? 1 : -1)));
        const offer = quote(inv,story,tab,id,next,key);
        if (!offer.error) pending = offer;
        message = offer.error;
        yes = false;
      } else if (action === "yes") {
        pending = null;
        const result = trade(inv,story,tab,id,qty,key);
        message = result.message;
        if (result.ok) save();
      }
      return;
    }
    if (tabs.includes(action)) {
      tab = action;
      cursor = 0;
      message = "";
      return;
    }
    const rows = offers();
    const i = Number.isInteger(action) ? action : rows.findIndex(r=>r.id === action);
    if (!rows[i]) return;
    cursor = i;
    message = rows[i].error;
    pending = message ? null : rows[i];
    yes = false;
  }
  return {
    select,
    input(code) {
      if (["Escape","Tab","KeyI","KeyM"].includes(code)) return select("back");
      if (["Enter","KeyE","Space"].includes(code)) return select(pending ? (yes ? "yes" : "back") : cursor);
      const dx = Number(code === "ArrowRight") - Number(code === "ArrowLeft");
      const dy = Number(code === "ArrowDown") - Number(code === "ArrowUp");
      if (pending) {
        if (dy && tab === "Sell") select(dy < 0 ? "more" : "less");
        else if (dx || dy) yes = (dx || dy) > 0;
      } else if (dx) select(tabs[(tabs.indexOf(tab) + dx + tabs.length) % tabs.length]);
      else if (dy) {
        const n = offers().length;
        if (n) cursor = (cursor + dy + n) % n;
        message = "";
      }
    },
    view() {
      const rows = offers();
      return { tabs, title:counters[key]?.name ?? "Village Market", tab, rows, cursor, pending, yes, message, coins:balance(story),
        slots:inv.backpack.length, used:inv.backpack.filter(Boolean).length };
    }
  };
}

export function marketHtml(v, device, iconHtml) {
  const {tab, rows, cursor, coins, pending, yes} = v;
  const upgrade = tab === "Upgrade", sale = tab === "Sell";
  const current = pending || rows[cursor];
  const button = (key,label,active,aria = "") =>
    `<button data-market="${key}"${aria ? ` aria-label="${aria}"` : ""} class="${active ? "cur" : ""}">${label}</button>`;
  const preview = `Permanent · ${BACKPACK_SLOTS} → ${REINFORCED_SLOTS} slots · Keeps every item`;
  const pad = device === "pad";
  const hint = device === "mouse" ? "" : (pending ? (sale ? "↑ ↓ Qty · " : "") + "← → Choose" : "← → Tabs · ↑ ↓ Items") +
    (pad ? caption(" · A Select · B Back") : " · Enter Select · Esc Back");
  const content = pending ? `
    <strong>${current.name}${upgrade ? "" : " ×" + current.qty}</strong>
    ${sale ? `<div class="choice">${button("less","−",false,"Sell one fewer")} Quantity ${current.qty} of ${current.held} ${button("more","+",false,"Sell one more")}</div>` : ""}
    <p>${upgrade ? preview : "In pack " + current.held + " → " + (current.held + (sale ? -current.qty : 1))}</p>
    <p>Schnitzelcoins · ${coins} → ${current.after}</p>
    ${v.message ? `<div class="msg">${v.message}</div>` : ""}
    <div class="choice">${button("back","Cancel",!yes)}${button("yes",tab + " · " + current.price,yes)}</div>`
    : `<div class="choice tabs">${v.tabs.map(t=>button(t,t,t===tab)).join("")}</div>
    <div class="goods${sale ? " sales" : ""}">${rows.map((r,i) => button(r.id, upgrade ? r.name + " · " + r.price :
      iconHtml(iconCell(ICON_FOR,r.id)) + r.name + " <small>Held " + r.held + "</small><b>" + r.price + "</b>", i===cursor)).join("") || "Nothing to sell."}</div>
    <div class="msg">${v.message || (upgrade ? current.error || preview : sale ?
      "Prices per item · Key items stay with you" : "Prices per item · Select to review")}</div>`;
  return `<div class="panel market" role="dialog" aria-label="${v.title}">
    <h3>${v.title} <span class="coin">${coins} ${currencyName(coins)}</span>
    <button class="x" data-market="back" aria-label="Back">×</button></h3>
    <div class="eq">${sale && !pending && rows.length ? `Item ${cursor + 1} of ${rows.length} · ` : ""}${v.slots === REINFORCED_SLOTS ? "Reinforced " : ""}Backpack · ${v.used} / ${v.slots} slots used</div>
    ${content}<div class="hint">${hint}</div></div>`;
}
