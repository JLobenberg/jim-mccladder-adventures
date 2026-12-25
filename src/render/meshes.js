// Sprite meshes, effects and fallback geometry.
import * as THREE from "three";
import { spriteWorldHeight } from "./camera.js";
import { LAYER } from "./layers.js";
import { PIXELS_PER_UNIT } from "./viewport.js";

const KIND_STYLE = {
  tree: { color: 0x2f7d32, height: 2.0 },
  rock: { color: 0x8a8a8a, height: 0.8 },
  wall: { color: 0x7a5a3a, height: 1.5 },
  target: { color: 0xb8864b, height: 1.2 },
  gate: { color: 0x8b5a2b, height: 0.9 },
  enemy: { color: 0x6a8f3a, height: 1.0 },
  vat: { color: 0xb07a3c, height: 1.7 },     // fermentation vat (placeholder)
  barrel: { color: 0x7a4a22, height: 0.9 },
  pillar: { color: 0x8c8c98, height: 2.3 },
  default: { color: 0xc0409a, height: 1.0 } // loud magenta = "unstyled kind"
};

// Sim (x, y) -> three (x, 0, z=y). Boxes are given by centre + size.
export function buildObstacle(o) {
  const style = KIND_STYLE[o.kind] || KIND_STYLE.default;
  const mesh = new THREE.Mesh(
    new THREE.BoxGeometry(o.w, style.height, o.h),
    new THREE.MeshLambertMaterial({ color: style.color, depthTest: false })
  );
  mesh.position.set(o.x, style.height / 2, o.y);
  return mesh;
}

// Jim: an orange box with a small cream "nose" showing the facing direction.
export function buildPlayer(radius) {
  const group = new THREE.Group();
  const size = radius * 2;
  const body = new THREE.Mesh(
    new THREE.BoxGeometry(size, 1.0, size),
    new THREE.MeshLambertMaterial({ color: 0xe8801a, depthTest: false })
  );
  body.position.y = 0.5;
  const nose = new THREE.Mesh(
    new THREE.BoxGeometry(0.3, 1.1, 0.3),
    new THREE.MeshLambertMaterial({ color: 0xfff0c0, depthTest: false })
  );
  nose.position.y = 0.55;
  group.add(body, nose);
  return { group, nose };
}

// Display size is independent of the sheet grid. Alternate poses use the
// standing character's dimensions even when the source frames are larger.
export function buildSpriteSheetMesh(source, widthPx, heightPx, cols, rows) {
  // A predecoded base shares pixels, never the per-actor UV offsets.
  let loaded = typeof source !== "string";
  const texture = loaded ? new THREE.Texture(source) :
    new THREE.TextureLoader().load(source, () => { loaded = true; });
  if (loaded) texture.needsUpdate = true;
  texture.magFilter = THREE.NearestFilter;
  texture.minFilter = THREE.NearestFilter;
  texture.generateMipmaps = false;
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.repeat.set(1 / cols, 1 / rows);

  const material = new THREE.MeshBasicMaterial({ map: texture, alphaTest: 0.5, depthTest: false });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(widthPx / PIXELS_PER_UNIT, spriteWorldHeight(heightPx)), material);
  mesh.visible = false; // shown once the image has loaded

  return {
    mesh,
    get loaded() { return loaded; },
    setFrame(col, row) {
      texture.offset.set(col / cols, 1 - (row + 1) / rows); // v=0 is the bottom row
    }
  };
}

// Effect strips (assets/sprites/combat): one row of equal frames on a flat magenta (#FF00FF) key. The magenta is made
// transparent once, in a canvas, and every quad made from the strip shares that one texture. `make()` returns
// { mesh, setFrame(i) }; each quad has its own geometry so it can pick its own frame by moving its UVs.
// `flat: true` lays the quad on the ground (rings, puddles); otherwise it stands upright like a character.
export function createEffectStrip(url, frames, worldW, worldH, { flat = false, key = true, smooth = false, fallback = null } = {}) {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 1;
  const texture = new THREE.CanvasTexture(canvas);
  texture.magFilter = smooth ? THREE.LinearFilter : THREE.NearestFilter; // `smooth`: art drawn bigger than it is shown (the tankard)
  texture.minFilter = smooth ? THREE.LinearMipmapLinearFilter : THREE.NearestFilter;
  texture.generateMipmaps = smooth;
  texture.colorSpace = THREE.SRGBColorSpace;
  const strip = { loaded: false };
  const img = new Image();
  let repeat = 1;
  if (fallback) img.onerror = () => {
    img.onerror = null;
    repeat = frames;
    img.src = fallback;
  };
  img.onload = () => {
    // A GPU texture keeps the size it was first uploaded at, so a late-arriving image must go in a fresh canvas and the old GPU copy must be dropped.
    const big = document.createElement("canvas");
    big.width = img.width * repeat; big.height = img.height;
    const ctx = big.getContext("2d", { willReadFrequently: true });
    for (let i = 0; i < repeat; i++) ctx.drawImage(img, i * img.width, 0);
    if (key) {
      const d = ctx.getImageData(0, 0, img.width, img.height), a = d.data;
      for (let i = 0; i < a.length; i += 4) if (a[i] > 240 && a[i + 1] < 16 && a[i + 2] > 240) a[i + 3] = 0;
      ctx.putImageData(d, 0, 0);
    }
    texture.dispose(); texture.image = big; texture.needsUpdate = true; strip.loaded = true;
  };
  img.src = url;
  strip.make = () => {
    const geo = new THREE.PlaneGeometry(worldW, worldH);
    if (flat) geo.rotateX(-Math.PI / 2);
    // A cut-out like the character sheets, NOT `transparent`: three.js draws transparent objects after every opaque one whatever
    // their renderOrder, which put the mug over trees that should hide it.
    const mesh = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ map: texture, alphaTest: 0.5, depthTest: false, side: THREE.DoubleSide }));
    mesh.visible = false;
    const uv = geo.attributes.uv;
    const setFrame = (i) => {
      const f = Math.max(0, Math.min(frames - 1, Math.floor(i)));
      const u0 = f / frames, u1 = (f + 1) / frames;
      uv.setXY(0, u0, 1); uv.setXY(1, u1, 1); uv.setXY(2, u0, 0); uv.setXY(3, u1, 0);
      uv.needsUpdate = true;
    };
    setFrame(0);
    return { mesh, setFrame, geometry: geo };
  };
  return strip;
}

// Contact shadow: a separate decal under an entity (never baked into sprites).
// Hard-alpha checkerboard dither, so it stays pixel-art and renders in the opaque
// pass (a translucent shadow would be drawn after, and over, every sprite).
let shadowTexture = null;
export function buildShadow() {
  if (!shadowTexture) {
    const W = 16, H = 8, data = new Uint8Array(W * H * 4);
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const nx = (x + 0.5 - W / 2) / (W / 2), ny = (y + 0.5 - H / 2) / (H / 2);
      const inside = nx * nx + ny * ny <= 1;
      const i = (y * W + x) * 4;
      data[i] = 16; data[i + 1] = 36; data[i + 2] = 20;
      data[i + 3] = inside && (x + y) % 2 === 0 ? 255 : 0;
    }
    shadowTexture = new THREE.DataTexture(data, W, H, THREE.RGBAFormat);
    shadowTexture.magFilter = THREE.NearestFilter;
    shadowTexture.minFilter = THREE.NearestFilter;
    shadowTexture.generateMipmaps = false;
    shadowTexture.needsUpdate = true;
  }
  const mesh = new THREE.Mesh(
    new THREE.PlaneGeometry(1, 0.5), // exactly 16 x 8 px
    new THREE.MeshBasicMaterial({ map: shadowTexture, alphaTest: 0.5, depthTest: false })
  );
  mesh.rotation.x = -Math.PI / 2;
  mesh.position.y = 0.02;
  mesh.renderOrder = LAYER.SHADOW;
  return mesh;
}

// An upright prop/building sprite from its manifest definition. Textures are shared.
export function buildPropSprite(def, cache, worldH) {
  let texture = cache.get(def.id);
  if (!texture) {
    texture = def.canvas ? new THREE.CanvasTexture(def.canvas) : new THREE.TextureLoader().load(def.url);
    texture.magFilter = THREE.NearestFilter;
    texture.minFilter = THREE.NearestFilter;
    texture.generateMipmaps = false;
    texture.colorSpace = THREE.SRGBColorSpace;
    cache.set(def.id, texture);
  }
  const mesh = new THREE.Mesh(
    new THREE.PlaneGeometry(def.size[0] / PIXELS_PER_UNIT, worldH),
    new THREE.MeshBasicMaterial({ map: texture, alphaTest: 0.5, depthTest: false })
  );
  return mesh;
}

// Debug: a flat translucent rectangle on the ground (footprints, door triggers).
export function buildFootprintOverlay(box, color) {
  const mesh = new THREE.Mesh(
    new THREE.PlaneGeometry(box.w, box.h),
    new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.45, depthTest: false })
  );
  mesh.rotation.x = -Math.PI / 2;
  mesh.position.set(box.x, 0.03, box.y);
  mesh.renderOrder = LAYER.DEBUG;
  return mesh;
}
