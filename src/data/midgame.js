// MIDGAME COMBAT PROTOTYPE (Development -> Combat -> "Midgame Trial"). Every number for it lives
// here; docs/MIDGAME_COMBAT.md says how to add abilities, enemies and waves.
// Nothing here is used unless a room carries `midgame` (the feature flag).
import { playlists } from "./music.js";

export const MIDGAME = {
  id: "midgame",
  hearts: 7, mugTier: 2,           // Jim has grown: 7 hearts, the Wooden Tankard
  rest: { hearts: 2 },             // between waves: hearts back, mug refilled
  breather: 240,                   // ticks between a cleared wave and the next (4 s, room to read)
  reinforceAt: 1,                  // the next group of a wave arrives when this many are left
  refillEvery: 2,                  // every 2nd smack that lands pours 1 drink back
  soak: 360,                       // ticks an enemy stays Soaked by beer
  abilities: {
    slam:   { name: "Keg Slam", who: "Jim", key: "D", pad: "Y", cooldown: 480, cost: 3, reach: 2.1, radius: 2.3, damage: 5, stun: 36,
              timing: { windup: 24, active: 4, recovery: 22 }, tip: "A heavy leap of the tankard ahead of you. Costs 3 drink. Smacks pour drink back." },
    gust:   { name: "Gale Gust", who: "Mr. Farty Pants", key: "A", pad: "LT", cooldown: 420, range: 5.5, arc: 0.5, damage: 1, knock: 3.2, stun: 30,
              froth: { damage: 3, stun: 60 }, wallDamage: 2, tip: "Shoves a cone, breaks guards and windups, blows kegs away. SOAKED foes take a Froth Burst." },
    shield: { name: "Wind Shield", who: "Mr. Farty Pants", key: "S", pad: "A", cooldown: 900, ticks: 240, hits: 3, burst: { radius: 2.8, damage: 1, knock: 3 },
              tip: "Turns 3 hits of any kind, kegs included, then bursts and shoves everything back." },
    finisher: { name: "Last Orders", who: "Jim", grace: 36, damageMul: 2.2, radius: 0.95, reach: 1.15, stun: 24,
              blast: { radius: 1.7, damage: 0.75 }, tip: "Third smack in a row hits wide and hard. Beer Blast now bursts on impact and soaks a group." }
  },
  melvin: { every: 540, range: 3.8, damage: 1 }, // Melvin's shoulder check: interrupts one windup
  // What clearing wave N earns.
  unlocks: { 1: "gust", 2: "slam", 3: "shield", 4: "finisher" }
};

const at = (kind, ...spots) => spots.map(([x, y]) => [kind, x, y]);
// Each wave is one or two groups. Posts are on the arena's edges so nothing lands on Jim.
export const WAVES = [
  { name: "Cellar Rats", hint: "Smack, Blast, Foam, Dodge, Block. Find your feet.",
    groups: [at("swarmer", [8, 6], [20, 6], [14, 5]), at("swarmer", [4, 11], [24, 11], [9, 4], [19, 4])] },
  { name: "Lids Up", hint: "Warders turn blows from the front. Get round them, or Gust them aside.",
    groups: [[...at("warder", [9, 5], [19, 5]), ...at("swarmer", [4, 10], [24, 10])],
             [...at("warder", [14, 4]), ...at("swarmer", [6, 15], [22, 15], [14, 15])],
             [...at("warder", [3, 10], [25, 10]), ...at("brewhand", [14, 4])]] },
  { name: "Heavy Delivery", hint: "Sidestep the Brewhand's lunge. Keg Slam the lobbers, or Gust the kegs away.",
    groups: [[...at("brewhand", [10, 5], [18, 5]), ...at("lobber", [3, 3], [25, 3])],
             [...at("brewhand", [14, 4]), ...at("swarmer", [4, 12], [24, 12], [5, 15], [23, 15])],
             [...at("warder", [6, 5], [22, 5]), ...at("lobber", [3, 16], [25, 16]), ...at("swarmer", [14, 15])]] },
  { name: "Bad Medicine", hint: "Brew Callers heal their mates. Any hit breaks the green link.",
    groups: [[...at("warder", [10, 6], [18, 6]), ...at("caller", [14, 3]), ...at("swarmer", [5, 9], [23, 9])],
             [...at("brewhand", [14, 5]), ...at("caller", [3, 3]), ...at("swarmer", [6, 14], [22, 14], [14, 15])],
             [...at("brewhand", [5, 10], [23, 10]), ...at("caller", [25, 16]), ...at("warder", [14, 4])]] },
  { name: "Full House", hint: "Soak them, then Gust. Shield through the kegs.",
    groups: [[...at("brewhand", [8, 5], [20, 5]), ...at("caller", [14, 3]), ...at("lobber", [3, 3]), ...at("swarmer", [4, 11], [24, 11])],
             [...at("warder", [10, 4], [18, 4]), ...at("caller", [25, 3]), ...at("swarmer", [6, 15], [22, 15], [14, 15], [3, 8])],
             [...at("brewhand", [4, 5], [24, 5], [14, 4]), ...at("lobber", [3, 16], [25, 16]), ...at("warder", [14, 15])]] },
  { name: "The Head Brewer", hint: "Bait his charge into a pillar. Soak him, then Gust, to stagger him.", boss: true,
    groups: [at("headbrewer", [14, 5])] }
];

const W = 28, H = 19;
const rows = Array.from({ length: H }, () => "s".repeat(W));
const wallRow = (y) => Array.from({ length: W }, (_, i) => ({ id: "wall-stone-a", x: i + 0.5, y }));
const pillar = (x, y) => ({ id: `pillar-${x}-${y}`, kind: "pillar", x, y, w: 1, h: 1 });
const barrel = (x, y) => ({ id: `barrel-${x}-${y}`, kind: "barrel", x, y, w: 0.9, h: 0.9 });
const actor = (id, name, character, x, y) => ({ id, name, character, x, y, facing: "north" });

// LEVELING TRIAL: the same arena and abilities, earned by level instead of by wave.
// Curve format is the Malt Trials one (sim/progression.js). Keep source ids stable.
export const LEVELS = {
  baseHearts: 6,
  rewards: { wave_1: 30, wave_2: 40, wave_3: 50, wave_4: 60, wave_5: 70, wave_6: 100, feat_froth: 10, feat_stagger: 10 },
  levels: [
    { xp: 0,   hearts: 0, attack: 0 },
    { xp: 30,  hearts: 0, attack: 0,    unlock: ["gust"] },
    { xp: 70,  hearts: 1, attack: 0,    unlock: ["slam"] },
    { xp: 120, hearts: 1, attack: 0.25, unlock: ["shield"] },
    { xp: 180, hearts: 2, attack: 0.25, unlock: ["finisher"] },
    { xp: 250, hearts: 2, attack: 0.25, perk: { id: "gust", cooldown: 330, name: "Second Wind", who: "Mr. Farty Pants", tip: "Gale Gust is ready again sooner: 5.5 s instead of 7." } }
  ]
};
// Fixed tougher versions of two foes, met once the kit to answer them is in hand.
export const ELITES = { ironwarder: { hp: 14, scale: 1.35 }, foreman: { hp: 16, scale: 1.35 } };
const elite = (name, kind, x, y) => [kind, x, y, ELITES[name]];
const withElites = (wave, group, ...extra) => ({ ...wave, groups: wave.groups.map((g, i) => i === group ? [...g, ...extra] : g) });
export const LEVEL_WAVES = WAVES.map((wave, i) =>
  i === 3 ? { ...withElites(wave, 2, elite("foreman", "brewhand", 14, 15)), hint: wave.hint + " Mind the big Foreman." } :
  i === 4 ? { ...withElites(wave, 2, elite("ironwarder", "warder", 14, 3)), hint: wave.hint + " Flank the Iron Warder." } : wave);

export const midgameRooms = {
  midgame_arena: {
    id: "midgame_arena", name: "The Tasting Pit",
    midgame: MIDGAME,
    bounds: { minX: 0, minY: 1, maxX: W, maxY: H - 1 },
    playerStart: { x: 14, y: 13 },
    musicPlaylist: playlists.dungeon,
    retryOnDefeat: true,
    terrain: { legend: { s: "stone" }, rows },
    props: [...wallRow(1), ...wallRow(H)],
    obstacles: [pillar(8, 7.5), pillar(20, 7.5), pillar(8, 13.5), pillar(20, 13.5), barrel(1.5, 16.5), barrel(26.5, 16.5)],
    cast: [actor("melvin", "Melvin", "melvin", 12.5, 14), actor("pants", "Mr. Farty Pants", "mr-farty-pants", 15.5, 14)],
    enemies: [], targets: []
  }
};
midgameRooms.midgame_levels = {
  ...midgameRooms.midgame_arena, id: "midgame_levels",
  progression: LEVELS,
  midgame: { ...MIDGAME, hearts: LEVELS.baseHearts, unlocks: {}, waves: LEVEL_WAVES, levelFloors: LEVELS.levels.map(l => l.xp) }
};
