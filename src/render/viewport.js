// The game's fixed internal resolution and how it maps onto the browser window.
// Pure (no Three.js, no DOM) so it can be unit-tested. One place defines the numbers.
//
// 16:9 widescreen: 384 x 216 internal pixels at 16 px per world unit shows
// 24 x 13.5 ground units. Art is never rescaled; a wider/taller view just shows more world.
// 384 x 216 was picked because it scales by whole numbers onto the common screens:
// 1080p = 5x exactly, 4K = 10x exactly, 1440p = 6x. A window that is not an exact multiple (1440p, 720p) is filled by
// showing a little more world around the edges (see computeView), never by stretching the art.

export const PIXELS_PER_UNIT = 16;
export const INTERNAL_W = 384;
export const INTERNAL_H = 216;
export const VIEW_W = INTERNAL_W / PIXELS_PER_UNIT; // 24 world units
export const VIEW_H = INTERNAL_H / PIXELS_PER_UNIT; // 13.5 world units

// Largest whole-number scale that fits the window; the canvas keeps 16:9 and the rest of the
// window is letterboxed. The whole number is counted in DEVICE pixels (dpr = devicePixelRatio),
// so a 4K screen at 150% browser scaling still gets crisp, evenly sized pixels. Only if the
// window is smaller than 1x is a fractional scale used, so the picture is never cropped.
// `scale` is in CSS pixels per picture pixel (what the layout uses).
export function computeScale(windowW, windowH, dpr = 1) {
  const d = dpr > 0 ? dpr : 1;
  const fit = Math.min((windowW * d) / INTERNAL_W, (windowH * d) / INTERNAL_H);
  const integer = fit >= 1;
  const device = integer ? Math.floor(fit) : Math.max(fit, 0.01);
  const scale = device / d;
  return {
    scale,
    integer,
    deviceScale: device,
    width: Math.round(INTERNAL_W * scale),
    height: Math.round(INTERNAL_H * scale)
  };
}

// How far past the design view (384 x 216) the picture may grow to fill a window that is not a clean multiple of it.
// 1.12 covers 1440p (2560 / 6 = 426.7 px) and 720p (1280 / 3 = 426.7 px); odd window shapes keep a thin border.
export const MAX_EXTRA = 1.12;
const evenDown = (n) => n - (n % 2);
const evenUp = (n) => n + (n % 2);

// The picture for a window: the whole-number scale from computeScale, but the picture itself (internalW x internalH
// picture pixels) is made big enough to FILL the window, up to MAX_EXTRA beyond the design view, so 1440p and 720p
// have no border and just show a little more world at the edges. Pixels stay whole-number sized, so art stays crisp.
// Both sizes are even so the camera's centre sits on a pixel edge (no half-pixel blur). 1080p and 4K stay exactly 384 x 216.
// Below 1x the old fractional fit is used. `width` / `height` are CSS pixels of the stage (they may exceed the window by
// under two picture pixels; the page clips that).
export function computeView(windowW, windowH, dpr = 1, mode = "auto") {
  if (mode === "stretch") { // Display option: scale 384 x 216 by whatever fraction fills the window (pixels slightly uneven, nothing extra shown)
    const k = dpr > 0 ? dpr : 1, fit = Math.max(Math.min(windowW / INTERNAL_W, windowH / INTERNAL_H), 0.01);
    return { scale: fit, integer: false, deviceScale: fit * k, internalW: INTERNAL_W, internalH: INTERNAL_H, width: Math.round(INTERNAL_W * fit), height: Math.round(INTERNAL_H * fit) };
  }
  const base = computeScale(windowW, windowH, dpr);
  if (!base.integer) return { ...base, internalW: INTERNAL_W, internalH: INTERNAL_H };
  const d = base.deviceScale, k = dpr > 0 ? dpr : 1;
  const internalW = Math.max(INTERNAL_W, Math.min(evenUp(Math.ceil((windowW * k) / d)), evenDown(Math.floor(INTERNAL_W * MAX_EXTRA))));
  const internalH = Math.max(INTERNAL_H, Math.min(evenUp(Math.ceil((windowH * k) / d)), evenDown(Math.floor(INTERNAL_H * MAX_EXTRA))));
  return { ...base, internalW, internalH, width: Math.round(internalW * base.scale), height: Math.round(internalH * base.scale) };
}

function clampRange(v, lo, hi) {
  if (lo > hi) return (lo + hi) / 2; // room smaller than the view: centre it
  return v < lo ? lo : v > hi ? hi : v;
}

// Where the camera may look so the view never shows outside the room.
export function clampCameraTarget(x, y, bounds, viewW = VIEW_W, viewH = VIEW_H) {
  return {
    x: clampRange(x, bounds.minX + viewW / 2, bounds.maxX - viewW / 2),
    y: clampRange(y, bounds.minY + viewH / 2, bounds.maxY - viewH / 2)
  };
}
