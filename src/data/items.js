// Weapons, drinks and resources: plain data read by src/sim/loadout.js, the HUD and the dialogue
// checker. Numbers are first guesses for the director to tune, not decisions. `art` / `icon` name files
// that do not exist yet (the art side draws them); until then the renderer shows flat placeholder shapes.

export const STATUS = "integrated";

// Melee tiers (beer mugs), weakest to strongest. `damage` multiplies the base swing damage, `reach`
// its reach; `capacity` is how much drink the mug holds (the Foam Splash costs 2, so every size is even: no stranded notch). The player's tier is the
// story counter `mug_tier` (1..5), raised by dialogue ("set": { "mug_tier": 2 }).
export const MUGS = [
  { id: "chipped_pub_glass", name: "Chipped Pub Glass", tier: 1, starter: true, capacity: 6, damage: 1, reach: 1.0, art: "mug-chipped-pub-glass.png" },
  { id: "wooden_tankard", name: "Wooden Tankard", tier: 2, capacity: 8, damage: 1.5, reach: 1.05, art: "mug-wooden-tankard.png" },
  { id: "pewter_stein", name: "Pewter Stein", tier: 3, capacity: 10, damage: 2, reach: 1.1, art: "mug-pewter-stein.png" },
  { id: "copper_brewmaster_mug", name: "Copper Brewmaster Mug", tier: 4, capacity: 12, damage: 2.5, reach: 1.15, art: "mug-copper-brewmaster.png" },
  { id: "royal_keg_mug", name: "Royal Keg Mug", tier: 5, capacity: 14, damage: 3, reach: 1.25, art: "mug-royal-keg.png" }
];

// A second fitting at tier three. Both share the same drink and reservoir.
export const DECANTER = { id: "hopglass_decanter", name: "Hopglass Decanter", tier: 3, capacity: 10,
  damage: 1.5, reach: 1, blastRange: 1.25, blastPower: 2 };

// What is in the mug. A smack with a wet mug applies the drink's effect (it spends nothing; only the Foam Splash spends drink); a dry
// mug (0 fill) swings at half damage with no effect. Lager is always available; the others unlock
// with the story flag `drink_<id>`.
export const DRINKS = [
  { id: "lager", summary: "Stronger knockback and stagger", name: "Lager", default: true, effect: "foam_knockback", note: "foam knocks enemies back harder and staggers them longer", icon: "drink-lager.png" },
  { id: "stout", summary: "Slow puddles on hit · 4 seconds", name: "Stout", effect: "slow_puddle", note: "each hit leaves a puddle that halves enemy speed for 4 s", icon: "drink-stout.png" },
  { id: "ipa", summary: "Double damage vs undead and gas", name: "IPA", effect: "anti_curse_gas_pop", note: "double damage against cursed (undead) and gassy enemies", icon: "drink-ipa.png" },
  { id: "shandy", summary: "−25% damage · Kills heal one heart", name: "Shandy", effect: "heal_on_kill_less_damage", note: "x0.75 damage; a kill heals one heart", icon: "drink-shandy.png" }
];

// Numbers that go with the effects above.
export const DRINK_TUNING = {
  lager: { knockMul: 1.8, stunBonus: 6 },
  stout: { puddleRadius: 1.2, puddleTicks: 240, slow: 0.5, maxPuddles: 8 },
  ipa: { tags: ["cursed", "gas"], mul: 2 },
  shandy: { damageMul: 0.75, healOnKill: 1 },
  dry: { damageMul: 0.5 }
};

// Resources. hops and water are story counters (so they save and show in the journal); the sim only
// reports pickups. Brewing on the go (R) turns 1 hops + 1 water into BREW_FILL fill. A forgotten pint
// found in the world tops the mug up by PINT_FILL at once; a tavern tap refills it completely.
export const RESOURCES = [
  { id: "hops", name: "Hops", source: "enemy drops, cart", art: "drop-hops.png" },
  { id: "water", name: "Water", source: "enemy drops, cart", art: "drop-water.png" },
  { id: "forgotten_pint", name: "Forgotten Pint", source: "world pickup", art: "pickup-forgotten-pint.png" },
  { id: "beer_refill", name: "Beer Refill", source: "enemy drops (occasional)", art: null },
  { id: "tavern_tap", name: "Tavern Tap", source: "full refill station", art: null }
];
export const BREW_FILL = 2;
export const PINT_FILL = 3;
export const REFILL_FILL = 2; // a beer_refill drop (some enemies leave one) tops the mug up by this much

// Deferred ranged attack: locked behind this story flag, which starts (and in the pilot stays) false.
export const RANGED = { id: "jameson_shot", flag: "has_jameson_shots", unlocked: false, art: ["jameson-shot.png", "jameson-shot-flame.png"] };
