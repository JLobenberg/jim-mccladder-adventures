// Picks the sharpest title picture for the screen. The art side can supply bigger versions of the same picture
// (same crop and aspect, 880 x 720 scaled up) named below; only the files that exist are used. Pure + a small loader.
export const TITLE_ART = [
  { height: 720, file: "title-background.png" },       // the original (required)
  { height: 1080, file: "title-background-1080.png" },
  { height: 1440, file: "title-background-1440.png" },
  { height: 2160, file: "title-background-2160.png" }
];

// `needed` = picture pixels tall the art will be drawn at on this screen. Smallest version that is at least that tall,
// else the biggest. `have` limits the choice to files known to exist (default: all listed).
export function pickTitleArt(needed, have = TITLE_ART) {
  const sorted = [...have].sort((a, b) => a.height - b.height);
  return sorted.find((a) => a.height >= needed) || sorted[sorted.length - 1];
}

// Browser: find which versions exist (a missing file just fails to load), then set --title-art-url on <html>.
export function installTitleArt({ base = "./assets/ui/", artScale = 1.12, win = window, ImageCtor = Image } = {}) {
  const exists = new Map(); // file -> Promise<boolean>
  const probe = (a) => {
    if (!exists.has(a.file)) exists.set(a.file, a.height === 720 ? Promise.resolve(true) : new Promise((res) => {
      const im = new ImageCtor(); im.onload = () => res(true); im.onerror = () => res(false); im.src = base + a.file;
    }));
    return exists.get(a.file);
  };
  async function apply() {
    const needed = win.innerHeight * (win.devicePixelRatio || 1) * artScale;
    const flags = await Promise.all(TITLE_ART.map(probe));
    const have = TITLE_ART.filter((_, i) => flags[i]);
    const pick = pickTitleArt(needed, have);
    win.document.documentElement.style.setProperty("--title-art-url", `url("${base}${pick.file}")`);
    return pick;
  }
  let timer = null;
  win.addEventListener("resize", () => { clearTimeout(timer); timer = setTimeout(apply, 250); });
  return apply();
}
