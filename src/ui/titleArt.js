// The 110-unit logo and buttons share the quiet left third of the painting.
// Reserve room for six rows and the keyboard hint, even on short screens.
export function titleLayout(width, height) {
  const stacked = width <= height;
  const top = stacked ? width * 941 / 1672 : 0;
  const scale = Math.min(width / (stacked ? 150 : 390), (height - top) / 224);
  return { scale, top, left: stacked ? (width - 110 * scale) / 2 : width * .032 };
}

export function installTitleArt({ win = window } = {}) {
  const style = win.document.documentElement.style;
  function fit() {
    const { scale, top, left } = titleLayout(win.innerWidth, win.innerHeight);
    style.setProperty("--title-scale", String(scale));
    style.setProperty("--title-top", top + "px");
    style.setProperty("--title-left", left + "px");
  }
  win.addEventListener("resize", fit);
  fit();
}
