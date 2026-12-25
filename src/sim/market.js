import { currencyName } from "../data/currency.js";
import { addItem, canAdd, countOf, removeItem } from "./inventory.js";
import { ITEMS, itemDef, BACKPACK_SLOTS, REINFORCED_SLOTS } from "../data/inventory_items.js";

// The wallet and payment receipts use the existing per-run story snapshot.
// Never replay a quest effect or pay for an enemy, pickup, drop or room visit.
const payments = [
  ["welcome", null, 12], ["bridge", "co_assist", 8],
  ["fields", "co_fields_clear", 6], ["cellar", "root_done", 6]
];
export function balance(story) {
  const n = story.get("schnitzel_coin");
  return Number.isInteger(n) && n >= 0 && n < 1e6 ? n : 0;
}
export function settlePayments(story) {
  let amount = 0;
  const receipts = {};
  for (const [name, flag, coins] of payments) {
    const receipt = "paid_" + name;
    if (!story.get(receipt) && (!flag || story.get(flag) === true)) {
      receipts[receipt] = true;
      amount += coins;
    }
  }
  if (amount) story.apply({ ...receipts, schnitzel_coin:Math.min(999999, balance(story) + amount) });
  return amount;
}

// A price guide, never shop stock. Common supplies sell for one coin.
// Crafting yields no more than selling the ingredients separately.
const payouts = new Map([
  ["spiced_peat",2], ["stout_charge_flask",2], ["chamomile_flask",2],
  ["iron_band",3], ["brass_tap",3], ["oak_stave",2],
  ["jameson_shot",3], ["cellar_apron",4]
]);
export const stock = {
  Buy: [
    { id:"water", price:2 }, { id:"pub_pretzel", price:3 },
    { id:"yeast_clump", price:3 }, { id:"fresh_foam_refill", price:4 }
  ],
  Sell: ITEMS.filter(item => !item.keyItem).map(({id}) => ({id,price:payouts.get(id) ?? 1})),
  Upgrade: [{ id:"reinforced", price:18 }]
};

// Each counter has its own buy list. All use the same buyback and inventory safeguards.
const supplies = (...ids) => stock.Buy.filter(item=>ids.includes(item.id));
export const counters = {
  bakery:{name:"Bakehouse",Buy:supplies("pub_pretzel","yeast_clump")},
  cellar:{name:"Bridge Cellar",Buy:[{id:"stout_charge_flask",price:6},...supplies("water")]},
  cloth:{name:"Canvas Works",Buy:[{id:"cellar_apron",price:10}]},
  kiln:{name:"Malt Kiln",Buy:[{id:"spiced_peat",price:5},{id:"hops",price:2}]},
  provisions:{name:"General goods", Buy:supplies("water","pub_pretzel")},
  malt:{name:"Brew supplies", Buy:[{id:"hops",price:2},...supplies("water","yeast_clump")]},
  fittings:{name:"Fittings", Buy:[{id:"iron_band",price:7},{id:"oak_stave",price:5},{id:"brass_tap",price:7}], Upgrade:stock.Upgrade},
  pub:{name:"Taproom", Buy:supplies("pub_pretzel","fresh_foam_refill")}
};
export function catalogue(key) {
  if (key === undefined) return stock;
  const shop = Object.hasOwn(counters,key) && counters[key];
  return shop ? {Buy:shop.Buy,Sell:stock.Sell,...(shop.Upgrade && {Upgrade:shop.Upgrade})} : {};
}
export function quote(inv, story, tab, id, qty = 1, key) {
  const rows = catalogue(key);
  const row = Object.hasOwn(rows, tab) && rows[tab].find(r => r.id === id);
  if (!row) return { error:"Unavailable at this stall." };
  const coins = balance(story), capacity = inv.backpack.length;
  const upgrade = tab === "Upgrade", sale = tab === "Sell";
  if (!Number.isSafeInteger(qty) || qty < 1 || (!sale && qty !== 1))
    return { error:"Invalid quantity." };
  const name = upgrade ? "Reinforced Backpack" : itemDef(id).name;
  const held = countOf(inv,id);
  const price = row.price * qty;
  const after = coins + (sale ? price : -price);
  let error = "";
  if (upgrade && capacity !== BACKPACK_SLOTS) error = "Already reinforced.";
  else if (sale && !held) error = "None to sell.";
  else if (sale && qty > held) error = "Not enough in your backpack.";
  else if (after < 0) error = "Need " + (-after) + " more " + currencyName(-after) + ".";
  else if (after >= 1e6) error = "Your wallet is full.";
  else if (tab === "Buy" && !canAdd(inv,id)) error = "Backpack full. Free a slot first.";
  return { id, name, held, qty, price, after, error };
}

export function trade(inv, story, tab, id, qty = 1, key) {
  const offer = quote(inv, story, tab, id, qty, key);
  if (offer.error) return { ok:false, message:offer.error };
  if (tab === "Upgrade") {
    inv.backpack.push(...Array(REINFORCED_SLOTS - BACKPACK_SLOTS).fill(null));
  } else if (tab === "Buy" ? !addItem(inv,id).ok : !removeItem(inv,id,qty)) {
    return { ok:false, message:"Your backpack changed. Try again." };
  }
  story.apply({ schnitzel_coin:offer.after });
  const message = tab === "Upgrade" ? `Reinforced Backpack fitted · ${REINFORCED_SLOTS} slots` :
    (tab === "Buy" ? "Bought " : "Sold ") + offer.name + " ×" + qty;
  return { ok:true, message };
}
