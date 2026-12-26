import { caption } from "../input/controllers.js";
// Live hints and read-only journal pages use exactly the same steps.
export const categories = {
  movement: "Movement and exploration",
  combat: "Combat and defense",
  health: "Health and consumables",
  pack: "Inventory and equipment",
  craft: "Crafting and upgrades",
  drinks: "Drink modes and special abilities"
};
export const textFor = (step, device) => device==="touch"
  ? step.touch || (step.mouse || step.keys).replaceAll("Click Backpack","Tap ☰ → Backpack").replaceAll("Click","Tap").replaceAll("click","tap").replace("Backpack below","Backpack")
  : device==="pad"&&step.pad ? caption(step.pad) : step[device] || step.keys;
export const tankardTip = pad => "Press " + (pad ? "X" : "Z") + " to smash the enemy with your Tankard.";
export const defense = {
  touch: "Tap Smack to swing your Tankard. Tap Dodge to evade.",
  keys: tankardTip(false) + " Press Space to dodge.",
  pad: tankardTip(true) + " Press B to dodge."
};

// Each demonstration needs a confirmed contact or evasion in the opening encounter.
export const drills = [
  {
    move: "attack", touch: "Face the chicken and tap Smack.", title: "Tankard Smack", target: "#abilities",
    keys: "Face the chicken with the arrows. " + tankardTip(false),
    pad: "Face the chicken with the left stick. " + tankardTip(true)
  },
  {
    move: "ranged", touch: "Face the bird and tap Blast. Wait for the bar to refill.", title: "Beer Blast", target: "#abilities",
    keys: "Aim with the arrows and hit the bird with X. Shots cost no beer. Let the Blast bar refill between shots.",
    pad: "Aim with the left stick and hit the bird with RB. Shots cost no beer. Let the Blast bar refill."
  },
  {
    move: "block", touch: "Face the bird and hold Block. Release to recover guard.", title: "Block a peck", target: "#abilities",
    keys: "Face the bird, then hold Shift to raise your mug. It blocks frontal hits. Release to recover guard.",
    pad: "Face the bird, then hold LB to raise your mug. It blocks frontal hits. Release to recover guard."
  },
  {
    move: "dodge", touch: "Release Block. Tap Dodge when the bird turns yellow.", title: "Dodge", target: "#abilities",
    keys: "Guard breaks at zero. Release Shift. When the bird turns yellow again, press Space to dodge in place.",
    pad: "Guard breaks at zero. Release LB. When the bird turns yellow again, press B to dodge in place."
  },
  {
    move: "splash", touch: "Tap Foam when enemies are close. Costs two charges.", title: "Foam Splash", target: "#mug",
    keys: "Let it come close. Press C to shove enemies on all sides. Costs two charges. Brew more with hops and water.",
    pad: "Let it come close. Press RT to shove enemies on all sides. Costs two charges. Brew more with hops and water."
  }
].map((step, index) => ({ ...step, done: c => c.drill > index }));

// Field prompts accompany free movement. Actions are recorded by the same
// story flags that restore room progress when Jim returns.
function fieldLesson(id, category, title, room, steps) {
  return {
    id, category, title, field: true,
    trigger: c => c.room === room,
    available: c => c.room === room && !c.pack,
    retire: c => room === "wild_halls" ? c.flags?.wl_seen_hub : room === "wild_fork" && c.flags?.wild_fork_clear,
    steps: steps.map(([flag, keys, pad, touch]) => ({ keys, pad, touch, done: c => !!c.flags?.[flag] }))
  };
}

const fieldLessons = [
  fieldLesson("wl_arrival","movement","Awakening","wild_halls",[
    ["wild_moved","Arrows to walk. Face an object and press E to inspect.","Move with LS. Face an object and press A to inspect.", "Drag the thumbstick. Face an object and tap Use."],
    ["wild_broken","Face the middle barrel. Press Z to smash it with your Tankard. Walk over loot to collect it.","Face the middle barrel. Press X to smash it with your Tankard. Walk over loot to collect it.", "Face the barrels. Tap Use to pry them apart. Walk over loot to collect it."],
    ["wild_raised","Face the blow and hold Shift to guard.","Face the blow and hold LB to guard.", "Face the blow and hold Block."],
    ["wild_dodged","Move and press Space to dodge. X fires Beer Blast.","Move and press B to dodge. RB fires Beer Blast.", "Move and tap Dodge. Tap Blast to shoot."]
  ]),
  fieldLesson("wild_steps", "movement", "On your feet", "wild_grove", [
    ["wild_moved", "Walk with the arrows. Follow the worn path north.",
      "Walk with the left stick or D-pad. Follow the worn path north.", "Drag the thumbstick to walk north."],
    ["wild_stone", "Face the glowing stone and press E.", "Face the glowing stone and press A.", "Face the glowing stone and tap Use."]
  ]),
  fieldLesson("wild_swing", "combat", "Open a breach", "wild_pass", [
    ["wild_broken", "Stand close, face the cask and press Z to smash it with your Tankard.",
      "Stand close, face the cask and press X to smash it with your Tankard.", "Face the cask and tap Smack."],
    ["wild_clear", "Face the sentry. X fires Beer Blast at range for free. " + tankardTip(false),
      "Face the sentry. RB fires Beer Blast for free. " + tankardTip(true), "Face the sentry. Tap Blast or Smack."]
  ]),
  fieldLesson("wild_guarding", "combat", "Meet a blow", "wild_fork", [
    ["wild_raised", "Hold Shift to raise your mug. Face the blow. Release to recover guard.",
      "Hold LB to raise your mug. Face the blow. Release to recover guard.", "Hold Block. Release to recover guard."],
    ["wild_dodged", "Move and press Space to dodge through a windup.", "Move and press B to dodge through a windup.", "Move and tap Dodge through a windup."]
  ]),
  fieldLesson("wild_foam", "drinks", "Foam Splash", "wild_fork", [
    ["wild_splash", "C shoves nearby enemies for two charges. Collect hops and water, then brew with R.",
      "RT shoves nearby enemies for two charges. Collect hops and water, then brew with LT.", "Tap Foam to shove nearby enemies. Tap ☰ → Brew with hops and water."]
  ]),
  fieldLesson("wild_rail", "movement", "Counterweight", "wild_court", [
    ["wild_plate", "Face the cask. Press E to push it one notch. Follow it to the blue plate.",
      "Face the cask. Press A to push it one notch. Follow it to the blue plate.", "Face the cask and tap Use. Follow it to the blue plate."],
    ["wild_lever", "Face the brass handle east of the rail and press E.", "Face the brass handle east of the rail and press A.", "Face the brass handle east of the rail and tap Use."]
  ])
];

// Reference entries record a mechanic already demonstrated in play.
// Guided entries remain queued until their conditions are satisfied.
export const tutorials = [
  ...fieldLessons,
  {
    id:"wild_aim", category:"combat", title:"Aim Beer Blast", field:true, reference:true, seconds:8,
    trigger:c=>c.flags?.co_wake && !c.flags.wild_crossed && !c.pack && c.blastReady && c.hasAimTarget?.(),
    steps:[{
      touch:"Hold Blast, tap the arrows to change target and release to fire.",
      keys:"Hold X to aim. Use ← → to cycle targets. Release X to fire. Tap X for the nearest foe in line.",
      pad:"Hold RB to aim. D-pad ← → cycles targets. Release RB to fire. Tap RB for the nearest foe in line.",
      done:c=>c.fired || c.defeated
    }]
  },
  {
    id:"wl_map",category:"movement",title:"Survey maps",field:true,
    trigger:c=>c.flags?.wl_survey,available:c=>c.flags?.wl_survey && !c.pack,
    steps:[{touch:"Tap ☰ → Journal and tap the map tabs. Gold marks your position.",
      keys:"Tab opens the journal. Use ← and → to compare floor maps. Gold marks your position.",
      pad:"Press View for the journal. D-pad left and right switch floor maps. Gold marks your position.",
      done:c=>c.flags?.wl_map_read}]
  },
  {
    id:"wl_puzzles",category:"movement",title:"Ancient mechanisms",field:true,
    trigger:c=>c.flags?.wl_seen_hub,available:c=>c.flags?.wl_seen_hub && !c.pack,
    steps:[{touch:"Face a mechanism and tap Use. Follow engraved lines and check the lights above locked doors.",keys:"Face a mechanism and press E. Follow engraved lines and check the lights above locked doors.",
      pad:"Face a mechanism and press A. Follow engraved lines and check the lights above locked doors.",
      done:c=>c.flags?.wl_handle || c.flags?.wl_weight || c.flags?.wl_tried_fire || c.flags?.wl_echo}]
  },
  {
    id: "sluice", category: "movement", title: "Cellar mechanisms",
    // The physical plan and panel lived in the same screen space. Keep a
    // reviewable reference for both new slots and legacy pending lessons.
    reference: true, trigger: c => c.mechanisms, available: () => false,
    steps: [{
      touch: "Face the plan and tap Use to read it. Tap Use at the pump handles to the north.",
      keys: "Face the cellar plan and press E to read it. Use E on the pump handles to the north. Open gates stay open.",
      pad: "Face the cellar plan and press A to read it. Use A on the pump handles to the north. Open gates stay open.",
      done: c => c.readPlan
    }]
  },
  {
    id: "heal",
    category: "health",
    title: "Recover hearts",
    item: "pub_pretzel",
    trigger: (c) => c.wounded && c.injured && c.victory,
    available: (c) => c.injured && c.hasFood,
    steps: [
      {
        target: "#hearts",
        done: (c) => c.pack,
        keys: "Consumables like pretzels restore hearts. Press I to open your backpack.",
        pad: "Consumables like pretzels restore hearts. Press A on Backpack or click the right stick (RS).",
        mouse: "Consumables like pretzels restore hearts. Click Backpack below."
      },
      {
        target: "item",
        done: (c) => c.picked === "pub_pretzel",
        keys: "Move to the Pub Pretzel with the arrows. Press Enter to pick it.",
        pad: "Move to the Pub Pretzel with the D-pad. Press A to pick it.",
        mouse: "Click the highlighted Pub Pretzel to pick it."
      },
      {
        target: "item",
        done: (c) => c.used === "pub_pretzel",
        keys: "Press Enter on the pretzel again to eat it. Restores up to two hearts.",
        pad: "Press A on the pretzel again to eat it. Restores up to two hearts.",
        mouse: "Click the pretzel again to eat it. Restores up to two hearts."
      }
    ]
  },
  {
    id: "move",
    category: "movement",
    title: "Getting around",
    reference: true,
    trigger: (c) => c.moved,
    steps: [
      {
        touch: "Drag the thumbstick. Face someone or something nearby and tap Use.",
        keys: "Move with the arrows. Face someone or something nearby and press E to interact.",
        pad: "Move with the stick or D-pad. Face someone or something nearby and press A to interact."
      }
    ]
  },
  {
    id: "defense",
    category: "combat",
    title: "Smack and dodge",
    reference: true,
    trigger: (c) => c.fought,
    steps: [
      defense,
      {
        touch: "Hold Block facing an attacker. Release to recover guard.",
        keys: "Hold Shift facing an attacker to block. Lower your guard to let it recover.",
        pad: "Hold LB facing an attacker to block. Lower your guard to let it recover."
      }
    ]
  },
  {
    id: "pack",
    category: "pack",
    title: "Using the backpack",
    reference: true,
    trigger: (c) => c.pack,
    steps: [
      {
        keys: "Press I. Move with the arrows and press Enter to pick an item. Confirm again to use it. Esc backs out.",
        pad: "Click the right stick (RS) to open the backpack. Move with the D-pad and press A to pick an item. Press A again to use it. B backs out.",
        mouse: "Click Backpack. Click an item to pick it, then click it again to use it. Click × to close."
      }
    ]
  },
  {
    id: "craft",
    category: "craft",
    title: "Combining items",
    reference: true,
    trigger: (c) => c.pack,
    steps: [
      {
        keys: "Pick an ingredient with Enter. Move to a blue partner and confirm to combine.",
        pad: "Pick an ingredient with A. Move to a blue partner and press A to combine.",
        mouse: "Click an ingredient, then a blue partner to combine them."
      },
      { keys: "When two recipes match, choose one. Pick a fitting upgrade part twice to improve your equipped mug." }
    ]
  },
  {
    id: "modes",
    category: "drinks",
    title: "Switching drinks",
    reference: true,
    trigger: (c) => c.modes,
    steps: [
      {
        touch: "Tap ☰ → Drink to cycle unlocked drinks. Check the mug display.",
        keys: "Press Q to cycle through unlocked drinks or use their number keys. The mug display shows the active drink.",
        pad: "Press Y to cycle through unlocked drinks. Check the mug display for the active drink."
      }
    ]
  },
  {
    id: "sparring",
    title: "Chicken practice",
    category: "combat",
    trigger: c => c.training,
    available: c => c.training && !c.pack,
    steps: drills
  },
  // Keep previously discovered pages readable in older saves.
  ...[["smack", 0], ["blast", 1], ["foam", 4]].map(([id, index]) => ({
    id, title: drills[index].title, category: index ? "drinks" : "combat",
    reference: true, trigger: () => false, steps: [drills[index]]
  })),
  {
    id: "bake",
    title: "Bake two Pub Pretzels",
    category: "craft",
    trigger: c => c.baking,
    available: c => c.baking && (c.pack || c.meadow),
    steps: [
      {
        item: "yeast_clump", done: c => c.pack,
        keys: "Press I. One Yeast Clump and one Water make two pretzels.",
        pad: "Click RS for Backpack. One Yeast Clump and one Water make two pretzels.",
        mouse: "Click Backpack. One Yeast Clump and one Water make two pretzels."
      },
      {
        item: "yeast_clump", target: "item",
        done: c => c.crafted === "pub_pretzel" || ["yeast_clump", "water"].includes(c.picked),
        keys: "Pick Yeast Clump with the arrows and Enter.",
        pad: "Pick Yeast Clump with the D-pad and A.",
        mouse: "Click Yeast Clump."
      },
      {
        item: "water", partner: "yeast_clump", target: "item", done: c => c.crafted === "pub_pretzel",
        keys: "Enter on the highlighted partner to bake. When hurt, select a pretzel twice to heal up to two hearts.",
        pad: "A on the highlighted partner to bake. When hurt, press A twice on a pretzel to heal up to two hearts.",
        mouse: "Click the highlighted partner to bake. When hurt, click a pretzel twice to heal up to two hearts."
      }
    ]
  },
  {
    id: "refill",
    title: "Brew a foam refill",
    category: "craft",
    trigger: (c) => c.brewLesson,
    available: (c) => (c.materials || c.hasRefill || c.supplies) && c.needsDrink,
    steps: [
      {
        item: "hops",
        target: "#mug",
        done: (c) => c.materials || c.hasRefill,
        keys: "Walk over the green hops and blue water bottle on the meadow’s north road. Enemies can drop them too."
      },
      {
        item: "hops",
        done: (c) => c.pack,
        keys: "Press I to open the backpack. Combine Hops and Water to make a Fresh Foam Refill.",
        pad: "Press A on Backpack or click the right stick (RS). Combine Hops and Water to make a Fresh Foam Refill.",
        mouse: "Click Backpack. Combine Hops and Water to make a Fresh Foam Refill."
      },
      {
        item: "hops",
        target: "item",
        done: (c) => c.hasRefill || c.picked === "hops" || c.picked === "water",
        keys: "Move to Hops with the arrows. Press Enter to pick it.",
        pad: "Move to Hops with the D-pad. Press A to pick it.",
        mouse: "Click Hops to pick it."
      },
      {
        item: "water", partner: "hops",
        target: "item",
        done: (c) => c.hasRefill,
        keys: "Select the blue partner and press Enter to combine the ingredients.",
        pad: "Move to the blue partner and press A to combine.",
        mouse: "Click the blue partner to combine."
      },
      {
        item: "fresh_foam_refill",
        target: "item",
        done: (c) => c.picked === "fresh_foam_refill",
        keys: "Pick Fresh Foam Refill with Enter.",
        pad: "Pick Fresh Foam Refill with A.",
        mouse: "Click Fresh Foam Refill."
      },
      {
        item: "fresh_foam_refill",
        target: "item",
        done: (c) => c.used === "fresh_foam_refill",
        keys: "Press Enter again to restore two drink charges. Close with I.",
        pad: "Press A again to restore two drink charges. Close with B.",
        mouse: "Click the refill again to restore two drink charges. Close with ×."
      }
    ]
  }
];
