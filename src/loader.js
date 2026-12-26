// Loads asset manifests (JSON) in the browser. Lives beside main.js because it does I/O;
// the parsing itself is the pure indexDefs() in sim/props.js (unit-tested).
import { indexDefs } from "./sim/props.js";
import { loadPortraits } from "./ui/portraits.js";
import { indexCharacters } from "./render/anim.js";
import { getJson } from "./areaLoad.js";

export async function loadAssetDefs(base = "./assets") {
  const valley = `${base}/art-staging/valley-batches-1-2`;
  const batch = (n) => `${base}/art-staging/environmental-batch-${n}`;
  const actionRoot = `${base}/art-staging/character-animation-batch-7`;
  const portraitRoot = `${base}/art-staging/dialogue-portraits`;
  const [props, buildings, terrain, art, replacements, woodland, cellar, floor, loops, actions, supplement, portraits, dialogue, sprites, music, ui, quests] = await Promise.all([
    getJson(`${base}/props/manifest.json?v=office-evidence`),
    getJson(`${base}/buildings/manifest.json`),
    getJson(`${batch(3)}/integration/terrain.json`),
    getJson(`${valley}/manifest.json`),
    getJson(`${batch(4)}/integration-map.json`),
    getJson(`${batch(4)}/props/manifest.json`),
    getJson(`${batch(5)}/props/manifest.json`),
    getJson(`${batch(5)}/tiles/cellar-atlas.json`),
    getJson(`${batch(6)}/manifest.json`),
    getJson(`${actionRoot}/manifest.json`, true),
    getJson(`${actionRoot}-fart/manifest.json`, true),
    getJson(`${portraitRoot}/manifest.json`, true),
    getJson(`${base}/dialogue/dialogue.json`, true),
    getJson(`${base}/sprites/manifest.json`, true),
    getJson(`${base}/audio/music/manifest.json?v=ireland-morning1`, true),
    getJson(`${base}/ui/dialogue-ui.json`, true),
    getJson(`${base}/story/quests.json`, true)
  ]);
  return {
    companyArt: Object.fromEntries([
      [actions, actionRoot], [supplement, actionRoot + "-fart"]
    ].flatMap(([manifest, root]) => (manifest?.sheets || []).map(s => [s.id, { ...s, url: `${root}/${s.file}` }]))),
    uiManifest: ui,
    portraits: await loadPortraits(portraits, portraitRoot),
    quests: (quests && quests.quests) || [],
    ...(sprites ? indexCharacters(sprites, `${base}/sprites`) : { sheet: null, characters: {} }),
    conversations: (dialogue && dialogue.conversations) || {},
    musicTracks: (music && music.tracks) || [],
    scenery: Object.fromEntries(
      [...art.props, ...art.characters].map((p) => [p.id, { ...p, url: `${valley}/${p.file}` }])
    ),
    propDefs: { ...indexDefs(props, "props", base), ...indexDefs(buildings, "buildings", base) },
    environment: {
      grass: `${batch(1)}/grass-meadows.png`,
      ruts: ["a", "b"].map(id => `${batch(2)}/tracks/wagon-ruts-ew-${id}.png`),
      blooms: ["wildflowers-a", "wildflowers-c", "clover-b"].map((id) => `${batch(1)}/decals/${id}.png`),
      paving: `${batch(3)}/dirt-to-stone.png`,
      spills: ["ale-spill-a", "beer-foam-b", "cellar-moisture-b"].map((id) => `${batch(5)}/decals/${id}.png`),
      floor,
      floorUrl: `${batch(5)}/tiles/${floor.image}`,
      woodland: indexDefs(woodland, "props", batch(4)),
      cellar: indexDefs(cellar, "props", batch(5)),
      replacements: Object.fromEntries(
        replacements.suggestedPlaceholderReplacements.map((p) => [p.liveId, p.stagedId])
      ),
      loops: Object.fromEntries(
        loops.animations.map((a) => [
          a.id,
          { ...a, url: `${batch(6)}/${a.file}`, fallback: `${batch(6)}/${a.frameZeroFallback}` }
        ])
      )
    },
    terrainDef: terrain,
    atlasUrl: `${batch(3)}/integration/${terrain.image}`
  };
}
