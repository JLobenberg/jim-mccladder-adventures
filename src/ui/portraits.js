import { isAwakening } from "../data/world/awakening.js";
import { decodeImage } from "../areaLoad.js";
// A single row of square portraits. Decode once before showing any speaker
// so a missing or malformed sheet falls back to the original individual PNGs.
export async function loadPortraits(manifest, root) {
  const sheet = manifest?.highResolution;
  if (sheet) {
    const image = new Image();
    image.src = `${root}/${sheet.file}`;
    try {
      await decodeImage(image, 4000);
      if (image.naturalWidth === image.naturalHeight * sheet.columns.length) {
        return indexPortraits(manifest, root, image.src);
      }
    } catch { /* Keep the native portraits available offline. */ }
  }
  return indexPortraits(manifest, root);
}

export function indexPortraits(manifest, root, sheetUrl) {
  const portraits = new Map();
  const columns = manifest?.highResolution?.columns || [];
  for (const { id, speakerNames, file } of manifest?.portraits || []) {
    const column = columns.indexOf(id);
    const portrait = sheetUrl && column >= 0
      ? { src: sheetUrl, position: 100 * column / Math.max(1, columns.length - 1) + "%" }
      : { src: `${root}/${file}` };
    for (const name of speakerNames) portraits.set(name, portrait);
  }
  return portraits;
}

export function setPortrait(image, portrait) {
  image.style.objectPosition = portrait.position || "center";
  image.style.imageRendering = portrait.position || portrait.highResolution ? "auto" : "pixelated";
  if (image.src !== portrait.src) image.src = portrait.src;
}

const jake = "Jake McBurp";
const burp = "Jake McBurp · burp";

// Only preload speakers who can appear in this room. Keep the party and
// picker maps intact: these square portraits are for spoken dialogue.
function dialogueCast(state, portraits) {
  const { room } = state;
  const cast = new Map();
  const actor = (id, name, character, dialogue) =>
    room.npcs?.some(n => n.id === id && n.name === name && n.character === character &&
      (!dialogue || n.dialogue === dialogue));
  const bind = (speaker, id, ...scenes) => cast.set(speaker, { id, scenes });
  if(room.plan?.keep) {
    bind("Malachy Blackthorn","stranger");
    bind("Fergus Grimble","company-representative");
  }
  const commissioner = "Commissioner Sir Reginald B. Coddington";

  if (isAwakening(room.id)) {
    if (room.test5) {
      bind("Irish publican", "irish-publican", "wild_pint");
      bind("Stranger", "stranger", "wild_pint");
    } else bind("Stranger", "stranger");
  }
  if (room.id === "schnitzelfritz_01" && actor("dry-wizard", "Flushmore", "grandmaster-flushmore"))
    bind("Flushmore", "grandmaster-flushmore");
  if (actor("dry-mayor", "Mayor McWuzzle", "mayor-mcwuzzle") || actor("mayor", "Mayor McWuzzle", "mayor-mcwuzzle"))
    bind("Mayor McWuzzle", "mayor-mcwuzzle");

  if (room.id === "dry_tap") {
    if (actor("publican", "Publican", "wimblydumf")) bind("Publican", "wimblydumf");
    if (room.test5) {
      bind("Woman", "wedding-traveller", "publican");
      bind(commissioner, "coddington", "publican", "challenge", "register");
      bind("Mayor McWuzzle", "mayor-mcwuzzle", "challenge", "ruling");
      if (actor("jake-mcburp", jake, "jake-mcburp")) {
        bind(jake, "jake-mcburp");
        bind(burp, "jake-mcburp-burp", "jake_assessment", "jake_discretion");
      }
    }
  }
  if (room.id === "dry_village") {
    if (actor("porter", "Porter", "mr-doofy", "round_porter")) bind("Porter", "mr-doofy");
    if (actor("visitor", "Ale Seller", "swiggity-swoggity", "round_seller")) {
      bind("Ale Seller", "swiggity-swoggity");
      if (room.test5) bind("Seller", "swiggity-swoggity", "seller", "refund");
    }
    if (actor("traveler", "Traveler", "stagblat-ongadonx", "round_traveler")) {
      bind("Traveler", "stagblat-ongadonx");
      if (room.test5) bind("Traveller", "stagblat-ongadonx", "traveller");
    }
    if (room.test5) bind(commissioner, "coddington", "plan");
  }
  if (room.test5 && room.id === "dry_forest") bind("Company representative", "company-representative", "offer");
  for (const [name, id] of [["Mike McGurk", "mike-mcgurk"], ["Mark McFlurp", "mark-mcflurp"]]) {
    if (portraits.has(name) && (room.id === "dry_tap" || state.player.fighter?.name === name)) bind(name, id);
  }

  return cast;
}

export async function loadDialoguePortraits(state, story, portraits, root = "./assets/art-staging/dialogue-portraits") {
  const cast = dialogueCast(state, portraits);
  // A failed optional image must not reserve a text inset or reveal the
  // previous speaker. Validate the native fallback too when there is one.
  async function square(src, size) {
    try {
      const image = new Image();
      image.src = src;
      await decodeImage(image, 4000);
      if (image.naturalWidth === size && image.naturalHeight === size) return image.src;
    } catch { /* Optional art can be unavailable offline. */ }
  }
  const images = new Map();
  const files = new Map();
  for (const [name, { id }] of cast) {
    if (!files.has(id)) files.set(id, portraits.get(name));
  }
  await Promise.all([...files].map(async ([id, fallback]) => {
    const src = await square(fallback?.highResolution ? fallback.src : `${root}/high-res/${id}.png`, 362);
    if (src) images.set(id, { src, highResolution: true });
    else if (fallback && !fallback.highResolution) {
      const native = await square(fallback.src, 32);
      if (native) images.set(id, { src: native });
    }
  }));

  return speaker => {
    // An expression is never a separate speaker, even if a line uses its key.
    if (speaker === burp) return undefined;
    const name = speaker === jake && state.t5Burping && cast.has(burp) ? burp : speaker;
    const binding = cast.get(name);
    if (!binding) return portraits.get(speaker);
    const { id, scenes } = binding;
    if (scenes.length && !scenes.some(scene => story.get("t5_scene_" + scene))) return undefined;
    return images.get(id);
  };
}
