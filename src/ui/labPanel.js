import { DRINKS, MUGS } from "../data/items.js";
import { capacity, setDrink, setMugTier } from "../sim/loadout.js";
import { addItem, countOf } from "../sim/inventory.js";
import { PLAYER_MAX_HP } from "../sim/damage.js";

export function supply(inv) {
  let complete = true;
  for (const [id,n] of Object.entries({pub_pretzel:4,hops:6,water:6,yeast_clump:3,oak_stave:2,iron_band:2,brass_tap:1})) {
    const missing=n-countOf(inv,id);
    if (missing>0 && !addItem(inv,id,missing).ok) complete=false;
  }
  return complete;
}

export function labPanel(state,story) {
  const p=state.player, kit=p.loadout;
  const toggle = flag=> story.get(flag) ? "On" : "Off";
  return {
    items() {
      const drink=DRINKS.find(d=>d.id===kit.drink);
      return [
        ["tier","Weapon · "+story.get("mug_tier")+" / "+MUGS.length],
        ["drink","Drink · "+drink.name],["heal","Restore HP & charges"],["supply","Stock backpack"],
        ["immune","Invulnerable · "+toggle("lab_immune")],["bounds","Collisions · "+toggle("lab_bounds")],
        ["flags","Inspect state"],["reset","Reset chamber"],["wipe","Reset sandbox"],["back","Back"]
      ].map(([id,label])=>({id,label}));
    },
    flags() {
      const rows=Object.entries(story.snapshot()).filter(([k])=>k.startsWith("lab_")||k.startsWith("got_lab_"));
      for (const k of state.room.resetFlags) if (!rows.some(([key])=>key===k)) rows.push([k,story.get(k)]);
      return [["Room",state.room.name],["Wave",String(state.waves.next+1)],...rows.map(([k,v])=>[k,String(v)])];
    },
    run(action) {
      switch(action) {
        case "tier": {
          const tier=Number(story.get("mug_tier"))%MUGS.length+1;
          story.apply({mug_tier:tier}); setMugTier(kit,tier); return MUGS[tier-1].name;
        }
        case "drink": {
          const next=DRINKS[(DRINKS.findIndex(d=>d.id===kit.drink)+1)%DRINKS.length];
          setDrink(kit,next.id); return next.name;
        }
        case "heal":
          p.hp=PLAYER_MAX_HP; kit.fill=capacity(kit); p.cooldowns={}; return "Ready";
        case "supply": return supply(p.inventory) ? "Supplies ready" : "Make room in the pack";
        case "immune": case "bounds": {
          const k="lab_"+action;
          story.apply({[k]:!story.get(k)});
          p.invulnerable=!!story.get("lab_immune");
          return toggle(k);
        }
      }
    }
  };
}
