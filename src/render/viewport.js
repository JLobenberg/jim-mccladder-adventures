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

// Bound the visible world, even on a panoramic display or a portrait phone.
// Use a uniform fractional fit when an integer would waste available space.
// Even dimensions keep the camera centre on an internal pixel boundary.
export const MAX_EXTRA = 1.5;
export function computeView(windowW, windowH, dpr = 1, mode = "auto") {
  const base = computeScale(windowW, windowH, dpr);
  if (mode === "stretch") return computeScaleToFit(windowW, windowH, dpr);
  const maxW = INTERNAL_W * MAX_EXTRA, maxH = INTERNAL_H * MAX_EXTRA;
  const fit = Math.max(0.01, Math.min(windowW / INTERNAL_W, windowH / INTERNAL_H));
  const fractional = windowW > maxW * base.scale || windowH > maxH * base.scale;
  const scale = fractional ? fit : base.scale;
  const even = n => 2 * Math.ceil(n / 2);
  const internalW = Math.max(INTERNAL_W, Math.min(even(windowW / scale), maxW));
  const internalH = Math.max(INTERNAL_H, Math.min(even(windowH / scale), maxH));
  const deviceScale = scale * (dpr > 0 ? dpr : 1);
  return { scale, integer: Number.isInteger(deviceScale), deviceScale, internalW, internalH,
    width: Math.round(internalW * scale), height: Math.round(internalH * scale) };
}

// Keep the explicitly selected fixed-frame display option.
function computeScaleToFit(windowW, windowH, dpr) {
  const scale = Math.max(0.01, Math.min(windowW / INTERNAL_W, windowH / INTERNAL_H));
  return { scale, integer: false, deviceScale: scale * (dpr > 0 ? dpr : 1),
    internalW: INTERNAL_W, internalH: INTERNAL_H,
    width: Math.round(INTERNAL_W * scale), height: Math.round(INTERNAL_H * scale) };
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
