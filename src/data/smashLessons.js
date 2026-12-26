import {caption} from "../input/controllers.js";
import { tankardTip } from "./tutorials.js";
// Each pair is a short lesson. The journal reads the same text and bindings.
const blastName = fighter => fighter.id === "farty" ? "Wind Blast" : "Beer Blast";
export function smashLessons(fighter, job, device) {
  const touch=device==="touch";
  const pad = device === "pad";
  const key = (keys, button) => touch ? ({
    E:"Use",Tab:"☰ → Journal",I:"☰ → Backpack",Enter:"the item",Esc:"×",M:"☰ → Pause",
    "arrow keys":"thumbstick",arrows:"target arrows",X:"Blast",Shift:"Block",Space:"Dodge",
    R:"☰ → Brew",Q:"☰ → Drink",C:fighter.skill
  })[keys] : pad ? caption(button) : keys;
  const use = key("E", "A"), journal = key("Tab", "View"), pack = key("I", "RS");
  const confirm = key("Enter", "A"), back = key("Esc", "B");
  const pages = [];
  function add(id, category, title, item, ...lines) {
    pages.push({id, category, title, item, lines, status:"Dungeon Smash"});
  }

  add("move", "movement", "Getting around", "master_tap_key",
    "Move with the " + key("arrow keys", "left stick or D-pad") + ". Face a person, chest or lever and press " + use + " when the prompt appears.",
    "Your first round lasts the whole run. Cider makes you faster. Stout gives you extra guard. Talk to other regulars along the way.");
  add("job", "movement", job.title, "mason_ledger",
    job.goal,
    "Follow the compass arrow. A ring marks the task room. Press " + journal + " for the Journal. Floor map shows only explored rooms. Yellow dots mark unfinished jobs.");
  add("gates", "movement", "Gates and traps", "uw_regulator_key",
    "Release the Hook in the west and the Wheel in the east. Cross the Twin Gate, beat the Warden and finish your job here to unlock the north chest.",
    "Step clear when a pipe starts to hiss. Boiler levers cut the steam. Downstairs, look for Dispatch to stop the carts and the Cistern to drain the poison.");
  add("puzzles", "movement", "Secrets and puzzles", "cellar_deed",
    "Smash barrels and walk over the loot. Read the bar tab at the landing for a clue to Nell’s reserve. Face the cask and press " + use + " to push it along the rail onto its plate.",
    "In the Siding, each lever also flips the tracks beside it. In the fairy ring, read the rhyme and wake the matching caps in order.");
  add("retry", "movement", "Death and new runs", "corkscrew_token",
    "If you fall, choose Return to go back one room with full hearts. Your job, dungeon layout and discoveries stay the same.",
    "Press " + key("M", "Start") + " for the menu. New Dungeon starts a fresh run. Review any of these lessons under Tutorials in your Journal.");
  add("attack", "combat", "Smack and Blast", "oak_stave",
    (fighter.id==="farty" ? (touch?"Tap Smack":"Press "+key("Z","X"))+" to swing your staff." :
      touch?"Tap Smack to swing your Tankard.":(pad?caption(tankardTip(true)):tankardTip(false))) + " Let the swing finish before attacking again.",
    "Press " + key("X", "RB") + " to fire a " + blastName(fighter) + " from a distance. Hold to aim, pick a target with the " + key("arrows","D-pad") + " and release. Shots cost no beer. Watch the Blast bar for your next shot.");
  add("defense", "combat", "Block and dodge", "iron_band",
    "Face the attacker and hold " + key("Shift", "LB") + " to block. Release it between blows to recover guard before it breaks.",
    "Press " + key("Space", "B") + " to dodge. When the Warden marks the floor, move off the seal before the impact.");
  add("heal", "health", "Recover hearts", "pub_pretzel",
    touch?"Tap ☰ → Backpack and tap a Pub Pretzel twice to heal up to two hearts.":"Press " + pack + " for the backpack. Highlight a Pub Pretzel with the " + key("arrows", "D-pad") + " and press " + confirm + " twice to heal up to two hearts.",
    "Look for a spring in the Canteen to restore your hearts. Check the lunchbox for a pretzel and a refill.");
  add("pack", "pack", "Using the backpack", "hops",
    touch?"Tap an item to pick it. Tap it again to use it. Tap × to close.":"In the backpack, press " + confirm + " to pick an item. Confirm it again to use it. Press " + back + " to clear your pick or back out.",
    touch?"Tap an ingredient and a blue partner to combine. Tap Weapons to equip a vessel or Equip to swap.":"To combine items, pick an ingredient, then select a blue partner. Choose a recipe if more than one matches. Move up to Weapons and press " + confirm + " to open it. Select a vessel and press " + confirm + " to equip it. " + key("V","RB") + " swaps the Stein and Decanter.");
  add("craft", "craft", "Recipes and refills", "fresh_foam_refill",
    "Combine Hops and Water for a Fresh Foam Refill. Use it to restore two mug charges. If you find a Yeast Clump, combine it with Water to bake two pretzels.",
    "For a quick top-up, press " + key("R", "LT") + " with Hops and Water. It costs one of each and restores two charges directly.");
  add("upgrade", "craft", "Canteen upgrades", "brass_tap",
    "Clear all five guards in the lower Stores to claim eight coins. The railway puzzle and the fairy ring also pay four coins each.",
    "Spend eight coins at a Canteen. Hop Oil adds one damage to " + blastName(fighter) + ". Bog Oak adds two guard. Earn enough and you can fit both.");
  add("modes", "drinks", "Switching drinks", "stout_charge_flask",
    "Press " + key("Q", "Y") + " to cycle drinks. Check the mug display for the active brew. Lager knocks enemies back harder.",
    "Stout leaves puddles that slow enemies. IPA deals double damage to cursed and gassy foes.");
  add("special", "drinks", fighter.skill, "fresh_foam_refill",
    fighter.name + " · " + fighter.detail,
    "Press " + key("C", "RT") + " for " + fighter.skill + " when enemies close in. It costs two charges. Wait for the ability to recharge before using it again.");
  return pages;
}

export function landingLines(ids,fighter,pad,touch=false){
  if(touch){
    const prompts={
      move:"Drag the thumbstick to move. Face someone and tap Use to talk.",
      attack:"Tap Smack to swing. Tap Blast to shoot or hold it, tap the arrows and release.",
      defense:"Face danger and hold Block. Tap Dodge to evade.",
      modes:"Tap ☰ → Drink to cycle drinks. Your toast bonus lasts all run.",
      pack:"Tap ☰ → Backpack. Tap Weapons to equip a vessel. Tap an item twice to use it or tap an ingredient and a blue partner to craft.",
      craft:"Tap ☰ → Brew to refill two charges with 1 Hops and 1 Water.",
      special:"Tap "+fighter.skill+" for two charges."
    };
    return ids.map(id=>prompts[id]);
  }
  const key=(keys,button)=>pad?caption(button):keys;
  const lines={
    move:key("Arrows","Left stick or D-pad")+" to move. Face someone and press "+key("E","A")+" to talk.",
    attack:key("Z","X")+" swings your "+(fighter.id==="farty"?"staff":"Tankard")+". Tap "+key("X","RB")+" for a free "+blastName(fighter)+" or hold to aim, choose with "+key("arrows","the D-pad")+" and release.",
    defense:"Face danger and hold "+key("Shift","LB")+" to block. "+key("Space","B")+" dodges.",
    modes:key("Q","Y")+" cycles drinks. Your toast bonus lasts all run.",
    pack:"Backpack ("+key("I","RS")+") · Go up to Weapons to equip a vessel. "+key("V","RB")+" swaps Stein and Decanter.\n"+key("Enter","A")+" twice uses an item. Pick an ingredient and a blue partner to craft.",
    craft:"Low on beer? "+key("R","LT")+" refills two charges with 1 Hops + 1 Water.",
    special:key("C","RT")+" · "+fighter.skill+" costs two charges."
  };
  return ids.map(id=>lines[id]);
}

export function smashHint(id,pad,touch=false){
  if(touch && id==="job")return "Follow the compass. Tap ☰ → Journal for your job and floor map.";
  if(touch && id==="heal")return "Tap ☰ → Backpack and tap a Pub Pretzel twice.";
  return {
    job:"Follow the compass to your job. "+(pad?caption("View"):"Tab")+" opens the Journal and floor map.",
    heal:"Low on hearts? Open the Backpack ("+(pad?caption("RS"):"I")+") and press "+(pad?caption("A"):"Enter")+" twice on a Pub Pretzel.",
    gates:"Watch for hissing pipes and check nearby levers.",
    puzzles:"Look for clues nearby. Try reading the signs and notes.",
    upgrade:"Spend eight coins at the Canteen for a Blast or guard upgrade.",
    retry:"You kept your job and discoveries. New Dungeon starts over."
  }[id];
}
