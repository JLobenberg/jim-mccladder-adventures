// Short field versions of existing Journal lessons. Never replace a saved
// exercise mid-step. The reader can still look up the detailed instructions.
const opening = c => c.room === "wild_halls" && c.flags?.co_wake && !c.flags.wild_crossed && !c.flags.wl_seen_hub;
const hints = {
  wl_arrival: {
    when: c => opening(c) && !c.flags.wild_broken,
    touch: "Drag the thumbstick. Tap Use to interact.",
    keys: "Move with the arrows. E interacts, Z swings your tankard and X fires Beer Blast.",
    pad: "Move with LS or the D-pad. A interacts, X swings your tankard and RB fires Beer Blast."
  },
  wild_aim: {
    when: c => opening(c) && c.flags.wild_moved && c.blastReady,
    touch: "Hold Blast, tap the target arrows and release to fire. Hold Block or tap Dodge.",
    keys: "Hold X, aim with the arrows and release to fire. Shift blocks frontal hits. Space dodges.",
    pad: "Hold RB, aim with the D-pad and release to fire. LB blocks frontal hits. B dodges."
  },
  heal: {
    when: c => c.wounded && c.injured && c.victory && c.hasFood,
    keys: "Open the backpack with I. Press Enter twice on a Pub Pretzel to restore up to two hearts.",
    pad: "Click RS for the backpack. Press A twice on a Pub Pretzel to restore up to two hearts.",
    mouse: "Click Backpack, then click a Pub Pretzel twice to restore up to two hearts."
  },
  refill: {
    when: c => c.needsDrink && c.materials,
    touch: "Tap ☰ → Brew with one Hops and one Water. Foam spends two charges.",
    keys: "R brews two charges from one Hops and one Water. C spends two on Foam Splash.",
    pad: "LT brews two charges from one Hops and one Water. RT spends two on Foam Splash."
  },
  bake: {
    when: c => c.baking,
    touch: "Tap ☰ → Backpack. Combine a Yeast Clump with Water to bake two Pub Pretzels.",
    keys: "In the backpack (I), combine a Yeast Clump with Water to bake two Pub Pretzels.",
    pad: "Click RS for the backpack. Combine a Yeast Clump with Water to bake two Pub Pretzels."
  },
  equip: {
    when: c => c.canEquip,
    touch: "Tap ☰ → Backpack → Weapons, then tap a vessel to equip it.",
    keys: "I opens the backpack. Move up to Weapons. Press Enter to open it, then Enter to equip.",
    pad: "Click RS for the backpack. Move up to Weapons. Press A to open it, then A to equip."
  },
  modes: { when: c => c.canSwitch },
  wl_map: { when: c => c.flags?.wl_survey && !c.flags.wl_map_read },
  wl_puzzles: { when: c => c.flags?.wl_seen_hub && !c.flags.wl_handle && !c.flags.wl_weight &&
    !c.flags.wl_tried_fire && !c.flags.wl_echo }
};

const firstSteps = {
  wl_arrival:{when:c=>opening(c)&&!c.flags.wild_moved,touch:"Drag the thumbstick",keys:"Move • Arrow keys",pad:"Move • LS or D-pad"},
  t5_inspect:{when:c=>opening(c)&&c.flags.wild_moved&&!c.flags.wild_broken,touch:"Face the barrels and tap Use",keys:"Inspect • E",pad:"Inspect • A"},
  t5_threat:{when:c=>c.firstThreat,touch:"Tap Smack or Dodge",keys:"Tankard • Z   Dodge • Space",pad:"Tankard • X   Dodge • B"},
  wild_aim:{...hints.wild_aim,when:c=>c.flags?.t5_fired&&c.blastReady}
};
export function adventureHints(tutorials, status, fifth=false, prison=false) {
  const equip = { id: "equip", category: "pack", title: "Equipping a vessel", steps: [hints.equip] };
  const lessons = [...tutorials,equip];
  if(fifth)lessons.splice(1,0,
    {id:"t5_threat",category:"combat",title:"First defence",steps:[firstSteps.t5_threat]},
    {id:"t5_inspect",category:"movement",title:"Look closer",steps:[firstSteps.t5_inspect]});
  return lessons.map(t => {
    const hint = prison && t.id==="t5_inspect" ? {
      touch:"Face the bunk or bars and tap Use", keys:"Inspect bunk or bars • E", pad:"Inspect bunk or bars • A",
      when:c=>firstSteps.t5_inspect.when(c)&&!c.flags.cell_unlocked
    } : fifth && firstSteps[t.id] || hints[t.id];
    if (!hint || status(t.id) > 0) return t;
    const summary = hint.keys ? hint : t.steps[0];
    return {
      ...t, field: true, reference: true, seconds: 6,
      trigger: c => c.hintsReady && hint.when(c),
      summary: { ...summary, done: c => !hint.when(c) },
      // The old refill walkthrough starts with a location-specific pickup.
      // Keep the recipe, with quick brewing in place of those directions.
      steps: t.id === "refill" ? [summary, ...t.steps.slice(1)] : t.steps
    };
  });
}
