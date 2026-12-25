import * as THREE from "three";
import { createEffectStrip } from "./meshes.js";
import { spriteWorldHeight } from "./camera.js";
import { sortOrder, LAYER } from "./layers.js";
import { frameAt, dressRoom } from "./environment.js";
import { cellHash } from "./terrain.js";
import { paintBridge } from "./valleyEdges.js";

// Batch the river into one shallow strip. Only the strip changes at water
// frame boundaries, not the whole village texture or its baked trees.
function river(scene, room, loops) {
  const { bridge } = room;
  const bank = loops["stream-bank-west"];
  const tile = bank.frameSize[0];
  const width = room.bounds.maxX;
  const canvas = document.createElement("canvas");
  canvas.width = width * tile;
  canvas.height = (bridge.depth + 1) * tile;
  const ctx = canvas.getContext("2d");
  ctx.imageSmoothingEnabled = false;
  const texture = new THREE.CanvasTexture(canvas);
  texture.magFilter = texture.minFilter = THREE.NearestFilter;
  texture.generateMipmaps = false;
  texture.colorSpace = THREE.SRGBColorSpace;
  const mesh = new THREE.Mesh(
    new THREE.PlaneGeometry(width, bridge.depth + 1),
    new THREE.MeshBasicMaterial({ map: texture, depthTest: false, alphaTest: 0.5 })
  );
  mesh.rotation.x = -Math.PI / 2;
  mesh.position.set(width / 2, 0, bridge.y + bridge.depth / 2);
  mesh.renderOrder = LAYER.GROUND + 1;
  mesh.visible = false;
  scene.add(mesh);
  const sheets = Object.values(loops).filter((a) => a.layer === "ground-tile");
  const images = {};
  let ready = false,
    last = -1;
  Promise.all(
    sheets.map(async (a) => {
      const img = new Image();
      img.src = a.url;
      await img.decode();
      images[a.id] = img;
    })
  )
    .then(() => {
      ready = true;
    })
    .catch(() => {}); // retain baked river on failed load
  return (time) => {
    const frame = frameAt(bank, time);
    if (!ready || frame === last) return;
    last = frame;
    ctx.save();
    // Rotate the west/east banks a quarter turn to follow the east-west river.
    ctx.translate(canvas.width, 0);
    ctx.rotate(Math.PI / 2);
    for (let x = 1; x < width - 1; x++) {
      for (let row = 0; row <= bridge.depth; row++) {
        const id =
          row === 0
            ? bank.id
            : row === bridge.depth
              ? "stream-bank-east"
              : "stream-water-" + "abcd"[cellHash(x, row) % 4];
        const clip = loops[id];
        ctx.drawImage(images[id], frameAt(clip, time) * tile, 0, tile, tile, row * tile, x * tile, tile, tile);
      }
    }
    ctx.restore();
    paintBridge(ctx, { ...bridge, y: 0.5 }, false);
    texture.needsUpdate = true;
    mesh.visible = true;
  };
}

export function createAmbient(scene, room, loops) {
  const strips = new Map(),
    instances = [];
  const stream = room.bridge && river(scene, room, loops);
  let time = 0;
  function add(id, x, y) {
    const clip = loops[id];
    const [w, h] = clip.frameSize,
      [ax, ay] = clip.anchor;
    const flat = clip.layer.startsWith("ground");
    if (!strips.has(id))
      strips.set(
        id,
        createEffectStrip(clip.url, clip.frameCount, w / 16, flat ? h / 16 : spriteWorldHeight(h), {
          flat,
          key: false,
          fallback: clip.fallback
        })
      );
    const strip = strips.get(id),
      quad = strip.make();
    const mesh = quad.mesh;
    mesh.position.set(
      x + (w / 2 - ax) / 16,
      flat ? 0 : spriteWorldHeight(ay - h / 2),
      flat ? y + (h / 2 - ay) / 16 : y
    );
    mesh.renderOrder = flat ? LAYER.GROUND + 2 : clip.layer === "y-sorted" ? sortOrder(y) : LAYER.OVERHEAD;
    // Fixtures sit on the wall face, in front of the wall tiles but behind passing actors.
    if (id === "torch-flicker-a" || id === "hearth-flicker-a") mesh.renderOrder = sortOrder(Math.ceil(y)) + 0.1;
    scene.add(mesh);
    instances.push({ clip, strip, quad, x, y, phase: cellHash(x * 16, y * 16) % clip.frameCount, last: -1 });
  }
  dressRoom(room, add);
  return {
    add,
    update(dt) {
      time += dt;
      if (stream) stream(time);
      for (const item of instances) {
        const { clip, strip, quad, x, y, phase } = item;
        if (!strip.loaded) continue;
        quad.mesh.visible = true;
        const frame = frameAt(clip, time, phase);
        if (frame !== item.last) {
          quad.setFrame(frame);
          item.last = frame;
        }
        if (clip.id === "leaf-drift-a") {
          const fall = (time / 5 + phase / clip.frameCount) % 1;
          quad.mesh.position.x = x + Math.sin(fall * 7) * 0.6;
          quad.mesh.position.z = y + fall * 2;
          quad.mesh.visible = fall < 0.86;
        }
      }
    }
  };
}
