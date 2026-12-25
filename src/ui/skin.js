// Dialogue UI layout: turns assets/ui/dialogue-ui.json (written by the art side, see
// docs/UI_SPEC.md) into CSS custom properties. Pure: no DOM. All lengths are plain picture
// pixels; index.html multiplies them by --s (the integer scale), so the art stays crisp.

const nine = (a) => (Array.isArray(a) && a.length === 4 ? a : [7, 7, 7, 7]);

// The frame already spans 95% of the picture. Grow vertically and take the
// larger portrait and margins out of the available line width.
const grow = n => n * 1.25;
function textRect(frame, portrait) {
  const [x, y, width, height] = (portrait && frame.textRectWithPortrait) || frame.textRect;
  const right = frame.size[0] - x - width;
  return [grow(x), grow(y), frame.size[0] - grow(x + right), grow(height)];
}

export function skinVars(ui, resolveUrl) {
  if (!ui || !ui.frame) return {};
  const v = {};
  const set = (k, val) => { v[`--${k}`] = String(val); };
  const img = (k, file) => { v[`--${k}`] = `url("${resolveUrl(file)}")`; };
  const setRect = (prefix, rect) => {
    ["tx", "ty", "tw", "th"].forEach((key, i) => set(prefix + key, rect[i]));
  };
  const f = ui.frame;
  img("frame-img", f.file); set("frame-w", f.size[0]); set("frame-h", grow(f.size[1]));
  setRect("", textRect(f, false));
  // Keep the arrow clear of the padded third line, with or without a portrait.
  const textBottom = Math.max(...[f.textRect, f.textRectWithPortrait].filter(Boolean).map(r => grow(r[1] + r[3])));
  set("ind-x", f.indicatorPosition[0]);
  set("ind-y", Math.max(grow(f.indicatorPosition[1]), textBottom + 1));
  set("frame-bottom", 8); // margin under the frame, in picture px (the art places it 8 px up)
  const portrait = ui.portraitFrame;
  if (portrait && f.textRectWithPortrait) {
    img("portrait-img", portrait.file);
    const [x, y] = portrait.positionRelativeToFrame.map(grow);
    const [w, h] = portrait.size.map(grow);
    const [left, top, width, height] = portrait.portraitRect.map(grow);
    set("portrait-x", x); set("portrait-y", y);
    set("portrait-w", w); set("portrait-h", h);
    set("face-x", left); set("face-y", top);
    set("face-w", width); set("face-h", height);
    setRect("portrait-", textRect(f, true));
  }
  const n = ui.nameplate;
  if (n) {
    img("np-img", n.file); set("np-w", grow(n.size[0])); set("np-h", grow(n.size[1]));
    set("np-x", grow(n.positionRelativeToFrame[0])); set("np-y", grow(n.positionRelativeToFrame[1]));
    set("np-scale", 1.45);
    setRect("np-", n.textRect.map(grow));
  }
  const p = ui.prompt;
  if (p) {
    img("pf-img", p.file); set("pf-w", p.size[0]); set("pf-h", p.size[1]);
    const [t, r, b, l] = nine(p.nineSlice);
    set("pf-t", t); set("pf-r", r); set("pf-b", b); set("pf-l", l);
  }
  const c = ui.choiceFrame;
  if (c) {
    img("cf-img", c.file);
    const [t, r, b, l] = nine(c.nineSlice);
    set("cf-t", t); set("cf-r", r); set("cf-b", b); set("cf-l", l);
  }
  const ic = ui.icons;
  if (ic) {
    img("icons-img", ic.file);
    set("icon-w", ic.cell[0]); set("icon-h", ic.cell[1]);
    // atlas width = cells up to the right-most one the manifest names (continue, end, choice)
    set("icons-atlas-w", ic.cell[0] * Math.max(1, ...[...(ic.continue || []), ic.end, ic.choice].filter(Boolean).map((c) => c[0] + 1)));
    const cont = ic.continue && ic.continue.length ? ic.continue : [[0, 0]];
    set("cont-a", cont[0][0]); set("cont-b", (cont[1] || cont[0])[0]);
    set("cont-ms", ic.continueFrameMs || 350);
    set("end-cell", ic.end ? ic.end[0] : 0);
    set("choice-cell", ic.choice ? ic.choice[0] : 3);
  }
  v["--text-color"] = ui.colors?.text || "#fff1c7";
  v["--speaker-color"] = ui.colors?.speaker || "#f1d38a";
  v["--font-px"] = String(grow(ui.recommendedFont?.sizePx || 8));
  v["--line-px"] = String(grow(ui.recommendedFont?.lineHeightPx || 10));
  return v;
}

export const isSkinned = (vars) => Boolean(vars["--frame-img"]);

// Text-area numbers the paginator needs: width in picture px and how many lines fit.
export function textBox(ui, withPortrait = false) {
  const rect = textRect(ui.frame, withPortrait);
  const line = grow(ui.recommendedFont?.lineHeightPx || 10);
  const fit = Math.max(1, Math.floor(rect[3] / line));
  return { width: rect[2], maxLines: Math.min(ui.recommendedFont?.maxVisibleLines || fit, fit) };
}
