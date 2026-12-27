import { guildPose } from "./guild.js";
import { createCaskSprites } from "./casks.js";
import { createInnSprites } from "./inn.js";
import { createHouseSprites } from "./house.js";
import { createHill } from "./kilderkin.js";
import { createNetwork } from "./npcNetwork.js";
import { createBrawlSprites } from "./kegmaster.js";
import { kegmasterTint } from "./kegmasterPose.js";
import { decodeFloorImage } from "../areaLoad.js";
import { pipeSources, pipePose } from "./pipeEffects.js";
import { gateArt } from "./gateArt.js";
import {cacheSkins,paintReservoir,artFrame} from "./underworksArt.js";
import {freightLayer} from "./freight.js";
import { combatOutlines, OVERLAY_COLORS } from "./combatOverlay.js";
import { paintChannel, steamStrip } from "./channel.js";
import { treasureArt, crateArt } from "./treasure.js";
import { vessels } from "../sim/loadout.js";
import { ATTACKS } from "../sim/attacks.js";
import { NPC_FOOTPRINT } from "../sim/npcs.js";
import { drawFist, heldWeaponArt, drawSwingArm } from "./tankard.js";
// The only module (with camera.js / meshes.js / ground.js / ambient.js) that imports Three.js.
// Receives snapshots from the sim; never mutates sim state.
//
// Layering (docs/ENVIRONMENT_SPEC.md section 4): ground first, then contact shadows,
// then every standing thing (props, buildings, Jim) painted back-to-front by the y of
// its feet. The depth buffer is not used, so "walking behind" a tree is just draw order.
import * as THREE from "three";
import { createFollowCamera, spriteWorldHeight } from "./camera.js";
import { PIXELS_PER_UNIT, INTERNAL_W, INTERNAL_H, computeView } from "./viewport.js";
import { cloudPose, punchFrame } from "./companyActions.js";
import { buildObstacle, buildPlayer, buildSpriteSheetMesh, buildShadow, buildPropSprite, buildFootprintOverlay, createEffectStrip } from "./meshes.js";
import { createAmbient } from "./ambient.js";
import { isCellar, hedgeArt } from "./environment.js";
import { createGround } from "./ground.js";
import { COLS, ROWS, ROW, facingToRow, staffFrame, jackDiagonalRow, createStride, gripPose, gripLayers } from "./anim.js";
import { boltPose, sealHand, vesselBolt, actionSheets, directionalAction, enemyPose, kegFlight, kegBurst, kegPose, kegTarget, kegSpill, kegSpray, kegLayers, pickupArt } from "./enemyArt.js";
import { LAYER, sortOrder } from "./layers.js";
import { ICON_ATLAS, ICON_FOR, iconCell } from "../data/inventory_icons.js";
import { PICKUP_ITEMS } from "../data/inventory_items.js";

const DEFAULT_SHEET = { frameW: 24, frameH: 32 }; // used only if the sprites manifest is missing

export function createRenderer(canvas, room, opts = {}) {
  const reducedMotion = room.test5 && globalThis.matchMedia?.("(prefers-reduced-motion: reduce)");
  const { view = "tilted", propDefs = {}, scenery = {}, environment, terrainDef = null, atlasUrl = null, debug = false, sheet = null, characters = {}, jackEightWay = null } = opts;
  if (room.dungeon?.style === "wild") canvas.style.filter = "brightness(.84) saturate(.82) hue-rotate(24deg)";
  const frame = sheet || DEFAULT_SHEET;
  const tilted = view !== "topdown";

  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false });
  renderer.setPixelRatio(1);
  renderer.setSize(INTERNAL_W, INTERNAL_H, false); // low internal resolution

  const scene = new THREE.Scene();
  const drawLetterProps = opts.createLetterProps?.({ THREE, scene, sortOrder, room, document });
  const drawWorldDetails = opts.createWorldDetails?.({ THREE, scene, sortOrder, room, document });
  scene.background = new THREE.Color(0x1c2b1c);

  // Simple fixed lighting so the greybox box faces (fallbacks, raw obstacles) read as 3D.
  scene.add(new THREE.AmbientLight(0xffffff, 1.6));
  const sun = new THREE.DirectionalLight(0xffffff, 1.6);
  sun.position.set(-0.4, 1, 0.6);
  scene.add(sun);

  const ground = createGround(room, terrainDef, atlasUrl, propDefs, environment, opts.valleyArt);
  if(opts.crossingArt?.floor){
    const map=ground.mesh.material.map;
    map.image.getContext("2d").drawImage(opts.crossingArt.floor,0,0,map.image.width,map.image.height);
    map.needsUpdate=true;
  }
  scene.add(ground.mesh);
  const ambient = tilted && createAmbient(scene, room, environment.loops);
  const kit=environment.underworks?.defs;
  const cellar = isCellar(room) && environment.cellar;

  // Art changes only the painted surface. Preserve the original collision boxes and doors.
  const textures = new Map();
  const covered = [], machinery = [];
  let counterweight;
  const channels = [];
  const sceneryFor = { vat: "fermentation-vat", pillar: "celtic-pillar", barrel: "barrel-pair",
    "house-small-a": "irish-cottage", "sign-a": "crooked-signpost" };
  function placeArt(def, x, feet, scale = 1) {
    const height = spriteWorldHeight(def.size[1]) * scale;
    const mesh = buildPropSprite(def, textures, height);
    mesh.scale.x = scale;
    mesh.position.set(x, height / 2, feet);
    mesh.renderOrder = def.overhead ? LAYER.OVERHEAD : sortOrder(feet);
    scene.add(mesh);
    return mesh;
  }
  const dressing = []; // scenery that comes and goes with a story flag
  for (const prop of room.cottage?.standing || room.standing || []) {
    const mesh = placeArt(prop,prop.x,prop.y);
    if (prop.when || prop.until) dressing.push({mesh,when:prop.when,until:prop.until});
    if (prop.order) mesh.renderOrder = sortOrder(prop.order) + .5;
    if(prop.counterweight)counterweight={mesh,rest:mesh.position.y};
    if (prop.alternate) {
      const active=placeArt({...prop,id:prop.alternate,url:prop.alternate},prop.x,prop.y);
      active.renderOrder=mesh.renderOrder;
      machinery.push({idle:mesh,active,flag:prop.flag});
    } // on top of its table
  }
  for (const o of room.obstacles || []) {
    const art = scenery[sceneryFor[o.kind]];
    const feet = o.y + o.h / 2;
    if (tilted && cellar && o.kind === "vat") ambient.add("vat-bubbles-a", o.x, feet);
    else if (tilted && cellar && o.kind === "pillar") placeArt(kit?.["load-bearing-pillar"] || cellar["cellar-pillar-knot-a"], o.x, feet);
    else if (tilted && cellar && o.kind === "barrel") placeArt(kit?.["barrel-reinforced-intact"] || cellar["brewery-barrel-a"], o.x, feet);
    else if (tilted && art) placeArt(art, o.x, feet, o.kind === "barrel" ? 0.5 : 1);
    else {
      const m = buildObstacle(o);
      m.renderOrder = sortOrder(feet);
      scene.add(m);
    }
  }

  const treasure = [];
  for (const p of room.props || []) {
    const def = propDefs[p.id];
    if (!def) throw new Error(`room "${room.id}": unknown prop id "${p.id}"`);
    if (tilted) {
      if (p.collisionOnly) continue;
      if (p.chest) {
        treasure.push({cover:p.cover,flag:p.chest, shut:placeArt(treasureArt(false),p.x,p.y), open:placeArt(treasureArt(true),p.x,p.y)});
        continue;
      }
      // Keep explicit quest art, the original ID, footprint and door destinations.
      const staged = def.placeholder && environment.replacements[p.id];
      const hedge = def.placeholder && hedgeArt(room, p);
      const art = opts.valleyArt?.prop(p, def) || scenery[p.art || sceneryFor[p.id]] || environment.cellar?.[p.art] || environment.woodland[hedge] || propDefs[staged] || def;
      if (p.pulse || (room.id === "clearing_01" && !p.art && p.id === "rock-small-a" && p.x === 11.5)) {
        // The standing stone and this placeholder have identical blocking footprints.
        ambient.add("celtic-stone-pulse-a", p.x, p.y);
      } else if (room.dungeon?.style === "wild" && p.id === "wall-stone-a") {
        placeArt(environment.cellar["cellar-wall-moss-a"], p.x, p.y);
      } else if (cellar && p.id === "wall-stone-a") {
        const column = Math.floor(p.x);
        const wall = column % 7 === 0 ? "cellar-wall-knot-a" : column % 3 ? "cellar-wall-a" : "cellar-wall-moss-a";
        placeArt(cellar[wall], p.x, p.y);
      } else if (art.id === "bush-woodland-a" || art.id === "bush-woodland-b") {
        ambient.add("foliage-sway-" + art.id.slice(-1), p.x, p.y);
      } else {
        const mesh = placeArt(art, p.x, p.y);
        if (p.cover) covered.push({mesh,flag:p.cover});
        const mechanismArt = room.id==="trade_warehouse" ? environment.cellar : cellar;
        if (p.mechanismFlag && mechanismArt?.[p.art + "-open"]) {
          const active = placeArt(mechanismArt[p.art + "-open"], p.x, p.y);
          active.visible = false;
          machinery.push({idle:mesh, active, flag:p.mechanismFlag});
        }
        if (art.id === "irish-cottage") ambient.add("chimney-smoke-a", p.x + 1, p.y - 58 / 16);
      }
    } else if (def.blocks) {
      const m = buildObstacle({ kind: def.category, x: p.x, y: p.y - def.footprint.d / 2, w: def.footprint.w, h: def.footprint.d });
      m.renderOrder = sortOrder(p.y);
      scene.add(m);
    }
  }

  // NPCs: standing characters from the same sheets as Jim. Feet are the anchor; they sort
  // with props and Jim by feet y, and get a contact shadow like Jim.
  const art = opts.companyArt || {};
  const fart = room.cast?.some(c => c.id === "pants") && art["mr-farty-pants-fart"];
  // The extra transparent margin accommodates the staff, centred on the same 24x32 body.
  const staff = tilted && room.dungeon?.id === "smash" && room.fighter?.id === "farty"
    ? buildSpriteSheetMesh("./assets/sprites/smash/farty-staff.png?v=wind1", 64, 64, 20, 8) : null;
  if (staff) scene.add(staff.mesh);
  const pootArt = tilted && room.fighter?.id==="farty" && art["mr-farty-pants-fart"];
  const poot = pootArt && buildSpriteSheetMesh(pootArt.url,...pootArt.frameSize,pootArt.frameCount,ROWS);
  if(poot)scene.add(poot.mesh);
  const gas = fart?.effects;
  const cloud = tilted && gas && buildSpriteSheetMesh(gas.file, ...gas.frameSize, gas.frameCount, 1);
  if (cloud) scene.add(cloud.mesh);
  const entranceStrip = cloud && room.test5 && room.id === "dry_village" &&
    createEffectStrip("./assets/sprites/smash/farty-burst.png", 10, 4, 4, {flat:true, key:false});
  const entranceBurst = entranceStrip && entranceStrip.make();
  if (entranceBurst) scene.add(entranceBurst.mesh);
  // All six poofs share the release cloud's texture and frame.
  const poofs = cloud && room.rescuePocket ? room.rescuePocket.birds.map(() => {
    const mesh = cloud.mesh.clone();
    scene.add(mesh);
    return mesh;
  }) : [];
  const npcSprites = new Map(); // id -> { spr, base }
  for (const n of [...(room.npcs || []), ...(room.cast || []), ...(room.extraCast || [])]) {
    if (tilted) {
      const portrait = scenery[n.character];
      const url = portrait?.url || characters[n.character];
      if (!url) throw new Error(`room "${room.id}", npc "${n.id}": unknown character "${n.character}"`);
      const [w, h] = portrait?.size || [frame.frameW, frame.frameH];
      const worldH = spriteWorldHeight(h);
      const spr = buildSpriteSheetMesh(url, w, h, portrait ? 1 : COLS, portrait ? 1 : ROWS);
      spr.setFrame(0, portrait ? 0 : ROW[n.facing]); // standing: idle column, facing row
      spr.mesh.position.set(n.x, worldH / 2, n.y);
      spr.mesh.renderOrder = sortOrder(n.y, true);
      const sh = buildShadow();
      sh.position.set(n.x, 0.02, n.y);
      scene.add(spr.mesh, sh);
      const actions = {};
      if (room.cast?.includes(n)) {
        for (const action of Object.values(art)) {
          if (action.character !== n.character || (action.effects && !fart)) continue;
          const pose = buildSpriteSheetMesh(action.url, w, h, action.frameCount, action.rows.length);
          actions[action.id] = pose;
          scene.add(pose.mesh);
        }
      }
      npcSprites.set(n.id, { spr, actions, base: n.facing, portrait, sh, worldH });
    } else {
      const fp = n.footprint || NPC_FOOTPRINT;
      const m = buildObstacle({ kind: "npc", x: n.x, y: n.y - fp.d / 2, w: fp.w, h: fp.d });
      m.renderOrder = sortOrder(n.y, true);
      scene.add(m);
    }
  }

  // Training dummies (sim "targets"): a box that flashes red when hit and flops over at 0 hp.
  const targetMeshes = new Map();
  for (const t of room.targets || []) {
    if (t.breakFlag || t.rotor) continue; // Its linked gate supplies the scenery and collision.
    const m = buildObstacle({ kind: "target", x: t.x, y: t.y, w: 0.8, h: 0.8 });
    m.renderOrder = sortOrder(t.y + 0.4, false);
    m.userData.base = m.material.color.getHex();
    scene.add(m);
    targetMeshes.set(t.id, m);
  }
  const gateMeshes = new Map(), openGates = new Map();
  for (const g of room.gates || []) {
    if (g.customSurface) {gateMeshes.set(g.id,[]);continue;}
    if (g.water) {
      const tile = document.createElement("canvas");
      tile.width = g.w * PIXELS_PER_UNIT;
      tile.height = g.h * PIXELS_PER_UNIT;
      const surface = inlay(g.x,g.y,g.w,g.h,0xffffff,1);
      const map = new THREE.CanvasTexture(tile);
      map.colorSpace = THREE.SRGBColorSpace;
      map.minFilter = map.magFilter = THREE.NearestFilter;
      map.generateMipmaps = false;
      surface.material.map = map;
      channels.push({id:g.id, fitting:g.fitting, map, ctx:tile.getContext("2d")});
      gateMeshes.set(g.id,[]);
      continue;
    }
    const art = gateArt(room, g);
    if (art) {
      const feet = g.y + g.h / 2;
      const placeGate = def => {
        if (tilted && !art.side) return placeArt(def, g.x, feet);
        // Project profiles along the floor, above freight details and below Jim.
        const length = def.size[1] / PIXELS_PER_UNIT;
        const mesh = buildPropSprite(def, textures, length);
        mesh.rotation.x = -Math.PI / 2;
        mesh.position.set(g.x, 0.03, feet - length / 2);
        mesh.renderOrder = LAYER.GROUND + 10;
        scene.add(mesh);
        return mesh;
      };
      gateMeshes.set(g.id, [placeGate(art.closed)]);
      openGates.set(g.id, placeGate(art.open));
      continue;
    }
    if (room.plan && ["bars","crack","rolled"].includes(g.art)) { gateMeshes.set(g.id,[]); continue; }
    if (room.plan && g.art==="barrel") {
      gateMeshes.set(g.id,[placeArt(kit["barrel-small-intact"],g.x,g.y+.5)]);
      continue;
    }
    if (tilted && g.art === "crate") {
      gateMeshes.set(g.id, [placeArt(crateArt(), g.x, g.y + g.h/2)]);
      continue;
    }
    if (tilted && g.art && scenery[g.art]) {
      gateMeshes.set(g.id,[placeArt(scenery[g.art],g.x,g.y+g.h/2)]);
      continue;
    }
    if (cellar && g.concealed) {
      const wall = [];
      for (let x=g.x-g.w/2+.5;x<g.x+g.w/2;x++)
        wall.push(placeArt(cellar[g.seam && x===g.x ? "cellar-wall-moss-a" : "cellar-wall-a"],x,g.y));
      gateMeshes.set(g.id,wall);
      continue;
    }
    const m = buildObstacle({ kind: "gate", x: g.x, y: g.y, w: g.w, h: g.h });
    m.renderOrder = sortOrder(g.y + g.h / 2, false);
    scene.add(m);
    gateMeshes.set(g.id, [m]);
  }
  // Enemies (placeholder boxes, created on first sight in a snapshot). The colour shows what
  // the sim says they are doing: green chasing, yellow windup (the telegraph), red striking,
  // white staggered, grey flat when defeated.
  const enemyMeshes = new Map();
  // Decode each affected identity once, before simulation starts. Brewhands
  // (including the Foreman) stand in frame 0 of their own combat strip.
  const bases = new Map();
  const roster = [...(room.enemies || []), ...(room.ordinary?.members || []),
    ...(room.waves || []).flatMap(w => w.enemies), ...(room.inn?.fights || []).flatMap(f => f.waves.flat())];
  const baseFiles = {grunt:characters.grunt, shambler:characters.shambler,
    guardian:characters.shambler, brewhand:actionSheets.brewhand.file};
  const files = new Set(tilted ? roster.map(e => baseFiles[e.kind]).filter(Boolean) : []);
  const basesReady = [...files].map(async file => {
    const image = new Image();
    image.src = file;
    try { bases.set(file, await decodeFloorImage(image)); }
    catch { bases.set(file, null); } // visible enemy geometry if both requests fail
  });
  function duelMark() {
    const mark = new THREE.Group();
    const material = new THREE.MeshBasicMaterial({color:0xffdf72, side:THREE.DoubleSide,
      transparent:true, opacity:0.9, depthTest:false, depthWrite:false});
    for (const start of [0.57,1.05,1.53]) {
      const arrow = new THREE.Shape();
      arrow.moveTo(start,-0.38); arrow.lineTo(start+0.24,-0.38);
      arrow.lineTo(start+0.54,0); arrow.lineTo(start+0.24,0.38);
      arrow.lineTo(start,0.38); arrow.lineTo(start+0.29,0); arrow.closePath();
      const tip = new THREE.Mesh(new THREE.ShapeGeometry(arrow),material);
      tip.rotation.x = -Math.PI / 2; tip.renderOrder = LAYER.SHADOW + 1;
      mark.add(tip);
    }
    scene.add(mark);
    return { mark, material };
  }
  function addPose(m, name) {
    const { file, frameW, frameH, cols, rows } = actionSheets[name];
    const spr = buildSpriteSheetMesh(file, frameW, frameH, cols, rows);
    m.poses[name] = spr;
    scene.add(spr.mesh);
  }
  const ENEMY_COLOR = { idle: 0x6a8f3a, chase: 0x6a8f3a, stun: 0xf0f0f0, dead: 0x555555 };
  const tankard = new THREE.Group();
  const hand = document.createElement("canvas");
  hand.width = hand.height = 6;
  drawFist(hand.getContext("2d"));
  const fingers = new THREE.CanvasTexture(hand);
  fingers.colorSpace = THREE.SRGBColorSpace;
  fingers.magFilter = fingers.minFilter = THREE.NearestFilter;
  const fist = new THREE.Mesh(new THREE.PlaneGeometry(6 / PIXELS_PER_UNIT, spriteWorldHeight(6)),
    new THREE.MeshBasicMaterial({ map: fingers, alphaTest: 0.5, depthTest: false, side: THREE.DoubleSide }));
  tankard.add(fist);
  const arm = new THREE.Group(), sleeve = new THREE.Vector3();
  for (const [width, color] of [[5, 0x28232a], [3, 0xe7a574]]) {
    arm.add(new THREE.Mesh(new THREE.PlaneGeometry(1, spriteWorldHeight(width)),
      new THREE.MeshBasicMaterial({ color, depthTest: false })));
  }
  scene.add(arm);
  const limb = document.createElement("canvas");
  limb.width = 40;
  limb.height = 32;
  const limbCtx = limb.getContext("2d");
  const pixels = new THREE.CanvasTexture(limb);
  pixels.colorSpace = THREE.SRGBColorSpace;
  pixels.magFilter = pixels.minFilter = THREE.NearestFilter;
  const swingArm = new THREE.Mesh(new THREE.PlaneGeometry(limb.width / PIXELS_PER_UNIT, spriteWorldHeight(limb.height)),
    new THREE.MeshBasicMaterial({ map: pixels, alphaTest: 0.5, depthTest: false }));
  swingArm.visible = false;
  scene.add(swingArm);
  tankard.visible = false;
  scene.add(tankard);
  const setGroupOrder = (g, n) => g.traverse((o) => { if (o.isMesh) o.renderOrder = n; });
  // Stout puddles (placeholder): flat dark discs, a small pool of them.
  const puddleMeshes = Array.from({ length: 8 }, () => {
    const m = new THREE.Mesh(new THREE.CircleGeometry(1, 20).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0x2e1a0c, transparent: true, opacity: 0.65, depthTest: false }));
    m.visible = false; m.renderOrder = LAYER.SHADOW - 50; scene.add(m); return m;
  });
  // Hit feedback (placeholders): a pale burst where a hit lands, and a beer puddle that fades.
  const impactMeshes = Array.from({ length: 12 }, () => {
    const m = new THREE.Mesh(new THREE.RingGeometry(0.55, 1, 16).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xfff3c0, transparent: true, opacity: 0.9, depthTest: false }));
    m.visible = false; m.renderOrder = 100002; scene.add(m); return m;
  });
  const decalMeshes = Array.from({ length: 12 }, () => {
    const m = new THREE.Mesh(new THREE.CircleGeometry(0.55, 14).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xd9962a, transparent: true, opacity: 0.5, depthTest: false }));
    m.visible = false; m.renderOrder = LAYER.SHADOW - 40; scene.add(m); return m;
  });
  // Particles and the beer blast projectile (placeholders; the flying-beer sprite is being supplied separately).
  const pool = (n, make) => Array.from({ length: n }, () => { const m = make(); m.visible = false; scene.add(m); return m; });
  const foamBits = pool(60, () => { const m = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.13, 0.13), new THREE.MeshBasicMaterial({ color: staff ? 0x9bffad : 0xffffff, transparent: true, depthTest: false })); m.renderOrder = 100003; return m; });
  const dropBits = pool(40, () => { const m = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.09, 0.09), new THREE.MeshBasicMaterial({ color: staff ? 0xffe777 : 0xe8b630, transparent: true, depthTest: false })); m.renderOrder = 100003; return m; });
  // Beer spill effect sprites (assets/sprites/combat): the flying glob (4 frames, looped) and the splash where it ends (5 frames, once).
  const shotStrip = staff
    ? createEffectStrip("./assets/sprites/smash/wind-gust.png", 4, 1.5, spriteWorldHeight(24), {key:false})
    : createEffectStrip("./assets/sprites/combat/beer-spill-projectile-1x.png", 4, 1, spriteWorldHeight(16));
  const shots = pool(6, () => { const q = shotStrip.make(); q.mesh.userData.q = q; q.mesh.renderOrder = 100004; return q.mesh; });
  const splashStrip = staff
    ? createEffectStrip("./assets/sprites/smash/wind-break.png", 5, 2.25, spriteWorldHeight(36), {key:false})
    : createEffectStrip("./assets/sprites/combat/beer-spill-impact-1x.png", 5, 2, spriteWorldHeight(32));
  const splashDiscs = pool(8, () => { const q = splashStrip.make(); q.mesh.userData.q = q; q.mesh.renderOrder = 100002; return q.mesh; });
  const tintColor = new THREE.Color();
  // Enemy health bar (placeholder): a dark backing and a red fill, floating over the enemy.
  const buildHpBar = () => {
    const group = new THREE.Group();
    const back = new THREE.Mesh(new THREE.PlaneGeometry(0.86, 0.14), new THREE.MeshBasicMaterial({ color: 0x1a0c0c, depthTest: false }));
    const fill = new THREE.Mesh(new THREE.PlaneGeometry(0.8, 0.08), new THREE.MeshBasicMaterial({ color: 0xe0304a, depthTest: false }));
    fill.position.z = 0.001;
    group.add(back, fill); group.visible = false;
    return { group, fill };
  };
  // Guard endurance bar (placeholder): over Jim's head while the guard is up or recovering. Blue, then amber, then red as it wears down;
  // grey and refilling while the guard is broken (the cooldown).
  const guardBar = buildHpBar();
  guardBar.fill.material.color.setHex(0x6ab4ff); scene.add(guardBar.group);
  // Foam Splash ring: 6 frames of a flat ring, 64 px = 4 units across (the splash's reach is a radius of 2 units).
  const ringSize = 2*ATTACKS.splash.radius;
  const special=room.fighter;
  const ringStrip = special
    ? createEffectStrip("./assets/sprites/smash/"+special.id+"-burst.png",10,ringSize,ringSize,{flat:true,key:false})
    : createEffectStrip("./assets/sprites/combat/foam-splash-ring-1x.png", 6, ringSize, ringSize, { flat: true });
  const ringQuad = ringStrip.make(); ringQuad.mesh.renderOrder = LAYER.SHADOW - 20; // a flat ground effect: under every standing thing, trees and walls cover it
  ringQuad.mesh.name = "foam-splash-ring";
  scene.add(ringQuad.mesh);
  const kegStrip = (art) => createEffectStrip(art.file, art.cols, art.frameW / PIXELS_PER_UNIT, spriteWorldHeight(art.frameH), { key: false });
  const flying = kegStrip(kegFlight), landing = kegStrip(kegBurst);
  const floorStrip = art => createEffectStrip(art.file, art.cols, art.frameW / PIXELS_PER_UNIT,
    art.frameH / PIXELS_PER_UNIT, { flat: true, key: false });
  const warning = floorStrip(kegTarget), spill = floorStrip(kegSpill), spray = kegStrip(kegSpray);
  const kegEffects = Array.from({ length: room.guild ? 16 : room.blackthorn ? 9 : room.plan ? 8 + room.emitters.length : 8 }, () => {
    const flight = flying.make(), burst = landing.make();
    const target = warning.make(), puddle = spill.make(), jets = spray.make();
    target.mesh.renderOrder = puddle.mesh.renderOrder = LAYER.SHADOW - 30;
    scene.add(flight.mesh, burst.mesh, target.mesh, puddle.mesh, jets.mesh);
    return { flight, burst, target, puddle, jets };
  });
  // Generic hazards and a fallback while the keg art loads.
  // Keep the warning in the ground pass. Three's transparent pass would paint over actors and impacts.
  const hazardMeshes = pool(kegEffects.length, () => {
    const g = new THREE.Group();
    // dark outline (reads on any floor), a thick coloured ring, a filling disc, and a thin ring that closes in to show the landing time
    g.edge = new THREE.Mesh(new THREE.RingGeometry(0.98, 1.12, 32).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0x1a0505, blending: THREE.CustomBlending, opacity: 0.85, depthTest: false }));
    g.ring = new THREE.Mesh(new THREE.RingGeometry(0.76, 1, 32).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xff3030, blending: THREE.CustomBlending, depthTest: false }));
    g.disc = new THREE.Mesh(new THREE.CircleGeometry(0.76, 32).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xff3030, blending: THREE.CustomBlending, opacity: 0.35, depthTest: false }));
    g.close = new THREE.Mesh(new THREE.RingGeometry(0.94, 1, 32).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xffffff, blending: THREE.CustomBlending, depthTest: false }));
    g.add(g.edge, g.disc, g.ring, g.close); g.traverse((o) => { if (o.isMesh) o.renderOrder = LAYER.SHADOW - 30; });
    return g;
  });
  // Fixed outline is the damage radius. The inner ring is a countdown.
  const sealMark = room.enemies?.some(e=>e.boss==="warden") &&
    createEffectStrip("./assets/sprites/smash/seal.png",10,48/22,48/22,{flat:true,key:false});
  const spikeMark = room.emitters?.some(e=>e.kind==="spike") &&
    createEffectStrip(room.plan?.smashTheme==="grove"?"./assets/sprites/smash/spore-bed.png":"./assets/sprites/smash/teeth.png",6,2,2.5,{flat:true,key:false});
  function marks(strip){
    return strip && hazardMeshes.map(()=>{
      const q=strip.make();
      q.mesh.renderOrder=LAYER.SHADOW-24;
      scene.add(q.mesh);
      return q;
    });
  }
  const gust = room.guild && createEffectStrip("./assets/art-staging/valley-batches-1-2/effects/fart-cloud.png",4,2,spriteWorldHeight(32),{key:false});
  const gusts=marks(gust);
  const seals=marks(sealMark), spikes=marks(spikeMark);
  const boltStrip = tilted && (room.plan?.wild || room.id === "wild_gate" || room.enemies?.some(e=>e.boss==="warden")) && createEffectStrip(
    vesselBolt.file, vesselBolt.cols, 1, spriteWorldHeight(16), { key: false });
  const bolts = boltStrip && hazardMeshes.map(() => {
    const q = boltStrip.make();
    q.mesh.renderOrder = LAYER.OVERHEAD - 1;
    scene.add(q.mesh);
    return q;
  });
  const charge=boltStrip && room.enemies.some(e=>e.boss==="warden") && boltStrip.make();
  if (charge) {
    charge.mesh.renderOrder=LAYER.OVERHEAD-1;
    scene.add(charge.mesh);
  }
  const crown = tilted && room.id==="smash_cap" && createEffectStrip(
    "./assets/sprites/smash/crown.png",2,24/PIXELS_PER_UNIT,spriteWorldHeight(14),{key:false}).make();
  if (crown) scene.add(crown.mesh);
  const pipes=tilted ? pipeSources(room) : [];
  function pipeStrip(name,frames) {
    return createEffectStrip("./assets/sprites/combat/"+name+".png",frames,24/PIXELS_PER_UNIT,spriteWorldHeight(32),{key:false});
  }
  const burstSteam=pipes.length && pipeStrip("steam-active-anchored",4);
  const wisp=pipes.length && pipeStrip("steam-warning-wisp",1);
  const outlets=pipes.map(source=>{
    const active=burstSteam.make(), warning=wisp.make();
    scene.add(active.mesh,warning.mesh);
    return {source,active,warning};
  });
  const jet=kit?.["steam-fx"];
  const steam = tilted && (jet ? createEffectStrip(jet.url,jet.frames,jet.frameSize[0]/PIXELS_PER_UNIT,spriteWorldHeight(jet.frameSize[1]),{key:false})
    : room.pressure && createEffectStrip(steamStrip(),8,2.5,spriteWorldHeight(32),{key:false}));
  const plumes = steam && hazardMeshes.map(() => {
    const puff = steam.make();
    scene.add(puff.mesh);
    return puff;
  });
  // Camera shake (set from main.js on big moments): decays on its own.
  let shakeMag = 0, shakeLeft = 0;
  // Pickups bob above their ground positions.
  const PICKUP_COLOR = { hops: 0x86c440, water: 0x4aa6e8, forgotten_pint: 0xf4c84a, beer_refill: 0xff9a2e };
  const pickupMeshes = new Map();
  // Use world sprites for ingredients and atlas cells for other backpack finds.
  // Clone atlas cells for permanent objects only once the image is ready.
  const iconAtlas = new THREE.TextureLoader().load(ICON_ATLAS.file, () => {
    for (const prop of room.props || []) {
      if (!prop.displayIcon) continue;
      const icon = iconSprite(iconCell(ICON_FOR, prop.displayIcon));
      icon.position.set(prop.x - 0.65, spriteWorldHeight(34), prop.y);
      icon.scale.set(1.15, 1.15, 1);
      icon.renderOrder = sortOrder(prop.y) + 1;
      scene.add(icon);
    }
  });
  iconAtlas.magFilter = THREE.NearestFilter; iconAtlas.minFilter = THREE.NearestFilter; iconAtlas.colorSpace = THREE.SRGBColorSpace;
  const iconSprite = (cell, art) => {
    if (art) {
      const map = new THREE.TextureLoader().load(art);
      map.magFilter = map.minFilter = THREE.NearestFilter;
      map.colorSpace = THREE.SRGBColorSpace;
      return new THREE.Sprite(new THREE.SpriteMaterial({ map, alphaTest: 0.5, depthTest: false }));
    }
    const t = iconAtlas.clone(); t.needsUpdate = true;
    t.repeat.set(1 / ICON_ATLAS.cols, 1 / ICON_ATLAS.rows); t.offset.set(cell[0] / ICON_ATLAS.cols, 1 - (cell[1] + 1) / ICON_ATLAS.rows);
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, alphaTest: 0.5, depthTest: false }));
    sp.scale.set(0.8, 0.8, 1); return sp;
  };
  // Preload each texture once. Swap only the held mesh, keeping the same
  // wrist, fist, silhouette ordering and animation throughout a weapon change.
  const weapons = new Map();
  for (const {id} of staff ? [] : vessels) {
    const {file, width, height, pivot, cell, smooth} = heldWeaponArt(id);
    const w = width / PIXELS_PER_UNIT, h = spriteWorldHeight(height);
    const map = cell ? iconAtlas : new THREE.TextureLoader().load(file);
    if (!cell) {
      map.colorSpace = THREE.SRGBColorSpace;
      if (!smooth) map.magFilter = map.minFilter = THREE.NearestFilter;
    }
    const geometry = new THREE.PlaneGeometry(w, h);
    const mesh = new THREE.Mesh(geometry, new THREE.MeshBasicMaterial({
      map, alphaTest:0.5, depthTest:false, side:THREE.DoubleSide
    }));
    mesh.visible = false;
    if (cell) {
      const uv = geometry.attributes.uv;
      for (let i = 0; i < uv.count; i++) {
        uv.setXY(i, (cell[0] + uv.getX(i)) / ICON_ATLAS.cols,
          1 - (cell[1] + 1 - uv.getY(i)) / ICON_ATLAS.rows);
      }
    }
    geometry.translate((0.5 - pivot.x) * w, (pivot.y - 0.5) * h, 0);
    weapons.set(id, mesh);
    tankard.add(mesh);
  }
  let held;
  const hitRing = debug ? new THREE.Mesh(new THREE.RingGeometry(0.95, 1, 24).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xffff00, depthTest: false })) : null;
  if (hitRing) { hitRing.visible = false; hitRing.renderOrder = LAYER.DEBUG; scene.add(hitRing); }

  const colliderLines = [];
  function drawCombatOutlines(snap) {
    const shapes = snap.showCombatOutlines ? combatOutlines(snap) : [];
    for (const [i,shape] of shapes.entries()) {
      let line = colliderLines[i];
      if (!line) {
        const pos=new THREE.BufferAttribute(new Float32Array(51*3),3).setUsage(THREE.DynamicDrawUsage);
        const geo=new THREE.BufferGeometry().setAttribute("position",pos);
        line=new THREE.Line(geo,new THREE.LineBasicMaterial({depthTest:false,depthWrite:false}));
        line.frustumCulled=false; line.renderOrder=LAYER.DEBUG+10;
        line.name="combat-collision-outline";
        colliderLines[i]=line;
        scene.add(line);
      }
      const attr=line.geometry.attributes.position;
      shape.points.forEach(([x,y],n)=>attr.setXYZ(n,x,.06,y));
      attr.needsUpdate=true;
      line.geometry.setDrawRange(0,shape.points.length);
      line.material.color.setHex(OVERLAY_COLORS[shape.kind]);
      line.visible=true;
    }
    for(let i=shapes.length;i<colliderLines.length;i++) colliderLines[i].visible=false;
  }

  const player = buildPlayer(0.4); // greybox box: fallback + the ?view=topdown view
  scene.add(player.group);

  // Upright sprite only makes sense in the tilted view (it is edge-on from straight above).
  const sprite = tilted
    ? buildSpriteSheetMesh(characters.jack || "./assets/sprites/jack.png", frame.frameW, frame.frameH, COLS, ROWS)
    : null;
  const spriteH = spriteWorldHeight(frame.frameH);
  if (sprite) scene.add(sprite.mesh);
  const jackWalk = sprite && jackEightWay && frame.frameW === 24 && frame.frameH === 32
    ? buildSpriteSheetMesh(jackEightWay,frame.frameW,frame.frameH,COLS,8) : null;
  if (jackWalk) scene.add(jackWalk.mesh);
  const shadow = buildShadow();
  scene.add(shadow);

  const overlays = [];
  const blockArt = (room.blocks || []).map(b => (!b.weight || room.localScale) && environment.cellar ? placeArt(b.reinforced ? kit["barrel-reinforced-intact"] : environment.cellar["brewery-barrel-a"],b.x,b.y+.5) : null);
  // Opaque floor inlays sort below boots and casks, unlike debug overlays.
  function inlay(x,y,w,h,color,layer) {
    const m=buildFootprintOverlay({x,y,w,h},color);
    m.material.transparent=false;
    m.renderOrder=LAYER.GROUND+layer;
    scene.add(m);
    return m;
  }
  let drawFreight;
  if(room.plan) {
    const canvas=document.createElement("canvas");
    canvas.width=48*16; canvas.height=32*16;
    const texture=new THREE.CanvasTexture(canvas);
    texture.colorSpace=THREE.SRGBColorSpace;
    texture.minFilter=texture.magFilter=THREE.NearestFilter;
    texture.generateMipmaps=false;
    const layer=inlay(0,0,48,32,0xffffff,9);
    Object.assign(layer.material,{map:texture,alphaTest:.5,opacity:1});
    const update=freightLayer(room,canvas.getContext("2d"),environment.underworks);
    const caches=[];
    for(const o of room.plan.fixtures) {
      const prop=name=>placeArt(kit[name],o.x,o.y+.5);
      if(o.kind==="weight" && room.plan.number===3) prop("warden-guardian-statue");
      if(o.kind==="desk" && !o.flag) prop("surveyor-desk-collected");
      if(o.kind!=="chest" && !(o.kind==="desk" && o.flag)) continue;
      const skins=o.kind==="desk"?["surveyor-desk-occupied","surveyor-desk-collected"]:cacheSkins(o.flag);
      const flooded=["uw_pool_chest","uw_vault"].includes(o.flag);
      caches.push({flag:o.flag,flooded,revealWhen:o.revealWhen,
        shut:skins?prop(skins[0]):flooded?null:placeArt(treasureArt(false),o.x,o.y+.5),
        open:skins?prop(skins[1]):placeArt(treasureArt(true),o.x,o.y+.5)});
    }
    drawFreight=snap=>{
      update(snap,layer);
      for(const c of caches) {
        const shown=!c.revealWhen || snap.mechanisms[c.revealWhen];
        c.open.visible=!!shown && !!snap.mechanisms[c.flag] && (!c.flooded || snap.mechanisms.uw_drain);
        if(c.shut) c.shut.visible=!!shown && !c.open.visible;
      }
    };
  }
  const drawBrawl = room.brawl && createBrawlSprites(room,scene,placeArt,environment.underworks);
  const drawCasks = room.casks && createCaskSprites(room,placeArt,environment.underworks);
  // A see-through sheet over the whole picture: night, darkness, unvisited rooms.
  const veilSheet = (canvas, w, h) => {
    const map = new THREE.CanvasTexture(canvas);
    map.colorSpace = THREE.SRGBColorSpace;
    map.minFilter = map.magFilter = THREE.NearestFilter;
    map.generateMipmaps = false;
    const mesh = buildFootprintOverlay({ x: 0, y: 0, w, h }, 0xffffff);
    Object.assign(mesh.material, { map, transparent: true, opacity: 1, depthTest: false, depthWrite: false });
    mesh.renderOrder = 90000;
    scene.add(mesh);
    return mesh;
  };
  const drawInn = room.inn && createInnSprites(room, { ...environment.cellar, ...kit }, placeArt, veilSheet);
  const drawHouse = room.house && createHouseSprites(room, { scene, placeArt, sheet: veilSheet, props: { ...environment.cellar, ...kit, ...scenery } });
  const drawHill = room.hill && createHill(room, { sheet: veilSheet, placeArt, ambient });
  const drawNetwork = room.network && createNetwork(room, { sheet: veilSheet, placeArt, ambient });
  let lastShift = null;
  for (const rail of room.blocks || []) {
    for (let i=0;i<=rail.steps;i++) {
      const x=rail.x+i*rail.dx,y=rail.y+i*rail.dy;
      inlay(x,y,.88,.88,0x382818,1);
      inlay(x,y,.75,.6,0x946638,2);
    }
  }
  const plates = (room.plates || []).map(({x,y}) => {
    inlay(x,y,1.75,1.75,0x31271f,3);
    inlay(x,y,1.6,1.6,0xbc9147,4);
    inlay(x,y,1.4,1.4,0x393734,5);
    inlay(x,y,.55,.55,0x47382a,7);
    return inlay(x,y,1.18,1.18,0xffffff,6);
  });
  let row = ROW.south;
  const playerStride = createStride(0.5);

  const follow = createFollowCamera(view);

  // Scale the picture up by a whole number and size it to FILL the window (384 x 216 at 1080p / 4K, a little more
  // world at 1440p / 720p; see computeView). The #stage wrapper is sized to match, so UI placed inside it follows the picture.
  const stage = canvas.parentElement;
  let shownW = 0, shownH = 0;
  const DISPLAY_KEY = "jim-mccladder.display"; // "auto" (whole-number pixels, a little more world) or "stretch" (exact view, filled by a fractional scale)
  let displayMode = window.matchMedia("(pointer:coarse) and (max-height: 540px), (pointer:coarse) and (max-width: 540px)").matches ? "stretch" : "auto";
  try { const saved = localStorage.getItem(DISPLAY_KEY); if (saved === "stretch" || saved === "auto") displayMode = saved; } catch (e) { /* storage blocked: stay on auto */ }
  let stressScale = 1;
  function fit() {
    let { scale, width, height, internalW, internalH } = computeView(window.innerWidth, window.innerHeight, window.devicePixelRatio || 1, displayMode);
    // Extra native pixels for the stress arena only. CSS and HUD scale stay fixed.
    if (stressScale !== 1) {
      internalW = 2 * Math.round(internalW * stressScale / 2);
      internalH = 2 * Math.round(internalH * stressScale / 2);
    }
    if (internalW !== shownW || internalH !== shownH) {
      shownW = internalW; shownH = internalH;
      renderer.setSize(internalW, internalH, false); // the drawing surface follows the picture size
      follow.setView(internalW / PIXELS_PER_UNIT, internalH / PIXELS_PER_UNIT);
    }
    stage.style.width = width + "px";
    stage.style.height = height + "px";
    stage.style.setProperty("--s", String(scale)); // UI sizes itself in multiples of this
  }
  fit();
  window.addEventListener("resize", fit);

  const projected = new THREE.Vector3();
  const npcRow = new Map(); // current row per NPC (for diagonal hysteresis)
  return {
    ready: Promise.all([ground.ready, ...basesReady]),
    // Normalized screen position just above the character, after camera follow and shake.
    npcLabelPosition(npc) {
      const height = tilted ? spriteWorldHeight(frame.frameH + 2) : 0;
      projected.set(npc.x, height, npc.y - (tilted ? 0 : 1)).project(follow.camera);
      return { left: (1 + projected.x) * 50, top: (1 - projected.y) * 50 };
    },
    setStressView(factor) { if (room.id === "stress_arena") { stressScale = factor; fit(); } },
    get displayMode() { return displayMode; },
    toggleDisplayMode() {
      displayMode = displayMode === "auto" ? "stretch" : "auto";
      try { localStorage.setItem(DISPLAY_KEY, displayMode); } catch (e) { /* ignore */ }
      fit();
      return displayMode;
    },
    // Turn an NPC toward a direction vector {x, y} (sim axes), or back to its placed
    // facing with null. Used while talking so the NPC looks at Jim.
    setNpcFacing(id, vector) {
      const e = npcSprites.get(id);
      if (!e || e.portrait) return;
      const row = vector ? facingToRow(vector, npcRow.get(id) ?? ROW[e.base]) : ROW[e.base];
      npcRow.set(id, row);
      e.spr.setFrame(0, row);
    },
    // Presentation only: shake the camera for ~0.25 s (magnitude in world units; 0.12 = about 2 px).
    shake(mag = 0.12) { if (reducedMotion?.matches) return; shakeMag = Math.max(shakeMag * (shakeLeft > 0 ? 1 : 0), mag); shakeLeft = 0.25; },
    // alpha in [0,1] interpolates between the previous and current tick.
    // frameDt is real elapsed seconds, used only for camera smoothing and animation.
    draw(snap, alpha, frameDt) {
      if (ambient) ambient.update(frameDt);
      drawFreight?.(snap);
      drawCasks?.(snap,alpha);
      drawBrawl?.(snap,alpha);
      drawInn?.(snap,frameDt);
      drawHouse?.(snap,frameDt);
      drawHill?.(snap);
      drawNetwork?.(snap);
      if (snap.inn?.moved && snap.inn.moved !== lastShift) { lastShift = snap.inn.moved; follow.shift(lastShift.dx, lastShift.dy); }
      drawLetterProps?.(snap);
      drawWorldDetails?.(snap);
      drawCombatOutlines(snap);
      const pose = snap.company || {};
      const p = pose.facing ? { ...snap.player, facing: pose.facing } : snap.player;
      const x = p.prevX + (p.x - p.prevX) * alpha + (pose.dx || 0);
      const y = p.prevY + (p.y - p.prevY) * alpha + (pose.dy || 0);

      const revealed = flag => !flag || snap.gates.some(g => g.openWhen === flag && g.open);
      for (const item of covered) item.mesh.visible = revealed(item.flag);
      if(counterweight){
        const {mesh,rest}=counterweight;
        mesh.position.y=rest+(snap.mechanisms?.t5_p4_loaded?0:.45)+(snap.mechanisms?.t5_p4_brake?0:.25);
      }
      for (const item of dressing)
        item.mesh.visible = (!item.when || !!snap.mechanisms?.[item.when]) && !(item.until && snap.mechanisms?.[item.until]);
      for (const item of machinery) {
        item.active.visible = !!snap.mechanisms?.[item.flag];
        item.idle.visible = !item.active.visible;
      }
      for (const water of channels) {
        const dry = snap.gates.find(g => g.id === water.id).open;
        const frame = dry ? -1 : kit ? 0 : Math.floor(snap.tick/8) % water.ctx.canvas.width;
        if (water.frame === frame) continue;
        water.frame = frame;
        if(kit) paintReservoir(water.ctx,water.id,dry,environment.underworks);
        else paintChannel(water.ctx,dry,frame,water.fitting);
        water.map.needsUpdate = true;
      }
      for (const chest of treasure) {
        const visible = revealed(chest.cover);
        chest.open.visible = visible && snap.opened.has(chest.flag);
        chest.shut.visible = visible && !chest.open.visible;
      }
      for (const [i,b] of (snap.blocks || []).entries()) {
        const m=blockArt[i];
        if (m) { m.position.x=b.x; m.position.z=b.y+.5; m.renderOrder=sortOrder(b.y+.5); }
      }
      for (const [i,plate] of (snap.plates || []).entries())
        plates[i].material.color.setHex(plate.lit ? 0x4cfa81 : plate.requires==="block" ? 0x43bbff : 0xffc640);
      if (debug || snap.showBounds) {
        const boxes=[...snap.colliders,...snap.gates.filter(g=>!g.open),...snap.triggers];
        boxes.forEach((box,i)=>{
          if (!overlays[i]) {
            overlays[i]=buildFootprintOverlay({x:0,y:0,w:1,h:1},0xff2020);
            scene.add(overlays[i]);
          }
          const m=overlays[i];
          m.visible=true;
          m.material.color.setHex(i>=boxes.length-snap.triggers.length ? 0x2060ff : 0xff2020);
          m.position.set(box.x,.03,box.y);
          m.scale.set(box.w,box.h,1);
        });
        for (let i=boxes.length;i<overlays.length;i++) overlays[i].visible=false;
      } else for (const m of overlays) m.visible=false;

      for (const t of snap.targets) {
        const m = targetMeshes.get(t.id);
        if (!m) continue;
        const flash = snap.tick - t.hitTick < 12;
        m.material.color.setHex(t.hp <= 0 ? 0x555555 : flash ? 0xd03030 : m.userData.base);
        m.scale.y = t.hp <= 0 ? 0.25 : 1;
        m.position.y = (1.2 * m.scale.y) / 2;
      }

      for (const g of snap.gates) {
        for (const m of gateMeshes.get(g.id)) m.visible = !g.open;
        const open = openGates.get(g.id);
        if (open) open.visible = g.open;
      }
      // Retry removes later waves. Hide cached meshes until their ids return.
      for (const m of enemyMeshes.values()) {
        m.current.visible = m.shadow.visible = m.bar.group.visible = false;
      }
      if (charge) charge.mesh.visible=false;
      if (crown) crown.mesh.visible=false;
      for (const e of snap.enemies) {
        const hood=opts.crossingArt&&(!opts.crossingArt.cultistSelective||e.cultist);
        let m = enemyMeshes.get(e.id);
        if (!m) {
          const hand = hood ? {file:opts.crossingArt.hood,frameW:40,frameH:40,cols:2,rows:1} : e.porter ? {file:"./assets/temporary-house/porter.png",frameW:32,frameH:40,cols:8,rows:4} : e.blackthorn ? {file:"./assets/sprites/opening-stranger.png",frameW:40,frameH:40,cols:2,rows:1} :
            e.trialRole ? {file:"./assets/sprites/malt/"+e.trialRole+".png",frameW:32,frameH:40,cols:8,rows:4} :
            e.guildRole ? {file:"./assets/sprites/guild/"+e.guildRole+".png",frameW:32,frameH:40,cols:8,rows:4} :
            e.kind === "brewhand" ? actionSheets.brewhand : null;
          const url = tilted && (hand ? hand.file : characters[e.sprite]);
          const source = bases.has(url) ? bases.get(url) : url;
          const grid = hand || frame;
          m = source
            ? buildSpriteSheetMesh(source, grid.frameW, grid.frameH, hand?.cols ?? COLS, hand?.rows ?? ROWS)
            : { mesh: buildObstacle({ kind: "enemy", x: 0, y: 0, w: e.radius * 2, h: e.radius * 2 }), loaded: true, box: true };
          m.current = m.mesh;
          m.poses = {};
          if (source && !hand) {
            if (e.kind === "lobber" || e.kind === "kegmaster") for (const name of ["throw", "hurt", "defeated"]) addPose(m, name);
            else {
              m.directional = directionalAction(e);
              if (m.directional) addPose(m, m.directional);
              else if (e.sprite === "chicken") addPose(m, "chicken");
            }
          }
          m.stride = createStride(0.32); m.row = ROW.south;
          m.shadow = buildShadow();
          if (e.duel || e.guildRole) m.duel = duelMark();
          m.bar = buildHpBar();
          scene.add(m.mesh); scene.add(m.shadow); scene.add(m.bar.group);
          enemyMeshes.set(e.id, m);
        }
        const ex = e.prevX + (e.x - e.prevX) * alpha, ey = e.prevY + (e.y - e.prevY) * alpha;
        let color = ENEMY_COLOR[e.mode] ?? e.color, lift = 0;
        const flash = snap.tick - e.hitTick < 5 && e.hp > 0; // a quick red flash when Jim's hit lands
        if (e.mode === "attack" && e.attack) {
          color = e.attack.phase === "windup" ? 0xf2d230 : e.attack.phase === "active" ? 0xe02020 : e.color;
          lift = e.attack.phase === "windup" ? 0.25 * e.attack.progress : 0; // rears up before striking
        }
        const dead = e.mode === "dead";
        if (m.duel) {
          const phase = e.attack?.phase;
          m.duel.mark.visible = !dead && (phase === "windup" || phase === "active");
          m.duel.mark.position.set(ex, 0.03, ey);
          m.duel.mark.rotation.y = -Math.atan2(e.facing.y,e.facing.x);
          m.duel.material.color.setHex(phase === "active" ? 0xff7e4d : e.duelCommit ? 0xffe07c : 0xe6bf68);
          m.duel.material.opacity = phase === "active" ? 0.99 : e.duelCommit ? 0.87 : 0.52;
        }
        if (m.box) {
          m.mesh.visible = true;
          m.mesh.material.color.setHex(flash ? 0xff3030 : color);
          m.mesh.scale.y = dead ? 0.2 : 1 + lift;
          m.mesh.position.set(ex, 0.5 * m.mesh.scale.y, ey);
        } else {
          // Sprite: tint shows the telegraph (yellow windup, red strike, white-hot stagger); the sim's facing picks the row.
          const moving = Math.hypot(e.x - e.prevX, e.y - e.prevY) > 1e-4;
          const stride = m.stride(ex, ey, moving && e.mode === "chase");
          m.row = facingToRow(e.facing, m.row);
          if (charge && boltStrip.loaded && e.sealCast==="windup") {
            const progress=(15-e.sealTimer)/14;
            charge.mesh.visible=true;
            charge.setFrame(Math.floor(progress*3));
            charge.mesh.scale.setScalar(.4+.6*progress);
            charge.mesh.position.set(ex+sealHand(e.facing.x,e.facing.y),spriteWorldHeight(30),ey);
          }
          const pose = e.porter ? {row:m.row,col:e.porter.open?7:e.porter.move==="bash"||e.porter.move==="charge"?(e.porter.part==="windup"?5:6):e.porter.move?5:stride} : e.trialRole ? {row:m.row,col:e.open?7:e.attack?.phase==="windup"?5:e.attack?.phase==="active"?6:stride} : e.guildRole ? guildPose(e,m.row,stride,snap.tick) : enemyPose(e, m.row, stride, snap.tick, !!m.poses[m.directional]?.loaded);
          const action = pose.sheet === "brewhand" ? m : m.poses[pose.sheet];
          const useAction = !!action?.loaded;
          const spr = useAction ? action : m;
          if(hood) spr.setFrame(e.attack?1:0,0);
          else if(e.blackthorn) spr.setFrame(e.casting?1:0,0);
          else if (!useAction && pose.sheet) spr.setFrame(0, m.row);
          else spr.setFrame(pose.col, pose.row);
          const mesh = m.current = spr.mesh;
          const fallen = dead && (e.kind === "lobber" || e.kind === "kegmaster") && useAction;
          const tint = e.attack?.phase === "windup" ? 0xffe060 : e.attack?.phase === "active" ? 0xff6060 : e.mode === "stun" ? 0xffa0a0 : 0xffffff;
          mesh.material.color.setHex(dead && !fallen ? 0x777777 : e.duelOpening ? 0xc5fff0 : flash ? (e.duel ? 0xfff2c7 : 0xff3030) : tint);
          if (!flash && !dead && (!useAction || m.directional || e.kind === "swarmer")) mesh.material.color.multiply(tintColor.setHex(e.tint));
          if (e.brawl && !flash) mesh.material.color.setHex(kegmasterTint(e.brawl, snap.tick));
          // The extra canvas around a matching attack is transparent padding.
          // Keep the same pixels per unit and foot anchor, even before it loads.
          const heightScale = useAction || m.directional || e.brawl ? 1 : 1 + lift * 0.4;
          mesh.scale.set(pose.flip && useAction ? -1 : 1, dead && !fallen ? 0.2 : heightScale, 1);
          if(hood){
            mesh.scale.x=e.facing.x>0?-1:1;
            mesh.material.color.setHex(flash?0xff5555:opts.crossingArt.expanse&&e.expanseRole==="caster"?0xc5a0ff:tint);
          }
          mesh.scale.multiplyScalar(hood ? (opts.crossingArt.expanse&&e.expanseRole==="caster"?1:.8) : e.blackthorn?1.36:e.scale);
          if(e.blackthorn){
            if(e.facing.x>0) mesh.scale.x*=-1;
            mesh.material.color.setHex(e.seal!==null ? 0xffc666 : flash ? 0xff5247 : 0xffffff);
          }
          // Brewhand has one walking pose. Give each planted foot a small rise.
          const bob = e.kind === "brewhand" && stride % 2 ? 1 / PIXELS_PER_UNIT : 0;
          // Single-direction combat strips need a directional cue on north/south strikes.
          const shift = e.kind === "lobber" || e.brawl ? 0 : e.attack?.phase === "windup" ? -0.12 * e.attack.progress :
            e.attack?.phase === "active" ? 0.18 : e.attack?.phase === "recovery" ? 0.18 * (1 - e.attack.progress) ** 4 : 0;
          mesh.position.set(ex + shift * e.facing.x, mesh.geometry.parameters.height * mesh.scale.y / 2 + bob, ey + shift * e.facing.y);
          if(e.blackthorn && !dead) mesh.position.y+=.16+.1*Math.sin(snap.tick/15);
          if (e.brawl) mesh.position.y += e.brawl.height;
          mesh.visible = spr.loaded && !((e.blackthorn || e.porter) && dead);
        }
        m.shadow.visible = !dead;
        const showBar = !dead && !e.scenic;
        m.bar.group.visible = showBar;
        if (showBar) {
          m.bar.group.position.set(ex, (m.box ? 1.15 : spriteWorldHeight(e.trialRole || e.guildRole ? 40 : frame.frameH) * e.scale) + 0.15, ey);
          if (crown && e.id===room.bossReward.id) {
            crown.mesh.visible=true;
            crown.setFrame(e.sealCast ? 1 : 0);
            const {x,z}=m.current.position;
            crown.mesh.position.set(x,m.bar.group.position.y-spriteWorldHeight(6),z);
            crown.mesh.renderOrder=sortOrder(ey,true)+1;
            m.bar.group.position.y+=spriteWorldHeight(5);
          }
          m.bar.fill.scale.x = Math.max(0.001, e.hp / e.maxHp);
          m.bar.fill.position.x = -(1 - m.bar.fill.scale.x) * 0.4;
          m.bar.group.traverse((o) => { if (o.isMesh) o.renderOrder = sortOrder(ey, true) + 5; });
        }
        m.shadow.position.set(ex, 0.02, ey);
        m.current.renderOrder = sortOrder(ey, true);
      }

      // Pickups on the ground, stout puddles, foam: placeholder effects until the art side draws them.
      const seen = new Set();
      for (const k of snap.pickups) {
        seen.add(k.id);
        let m = pickupMeshes.get(k.id);
        if (!m) {
          const cell = PICKUP_ITEMS[k.kind] ? iconCell(ICON_FOR, PICKUP_ITEMS[k.kind]) : null;
          m = cell || pickupArt[k.kind] ? iconSprite(cell, pickupArt[k.kind]) : new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.28, 0.28), new THREE.MeshLambertMaterial({ color: PICKUP_COLOR[k.kind] ?? 0xffffff, depthTest: false }));
          scene.add(m); pickupMeshes.set(k.id, m);
        }
        m.visible = !pose.hideLoot; // staged companions can stand on the drops during dialogue
        m.position.set(k.x, 0.3 + 0.08 * Math.sin(snap.tick / 12 + k.x), k.y);
        if (!m.isSprite) m.rotation.y = snap.tick / 30;
        m.renderOrder = sortOrder(k.y, true) + 1;
      }
      for (const [id, m] of pickupMeshes) if (!seen.has(id)) { scene.remove(m); if (m.geometry) m.geometry.dispose(); if (m.material.map) m.material.map.dispose(); m.material.dispose(); pickupMeshes.delete(id); }
      puddleMeshes.forEach((m, i) => {
        const u = snap.puddles[i];
        m.visible = !!u;
        if (u) { m.position.set(u.x, 0.03, u.y); m.scale.setScalar(u.r * Math.min(1, u.ttl / 30)); }
      });

      { // combat effects, straight from the sim's fx list (age/life are sim ticks)
        const impacts = snap.fx.filter((f) => f.type === "impact"), decals = staff ? [] : snap.fx.filter((f) => f.type === "decal");
        impactMeshes.forEach((m, i) => {
          const f = impacts[i]; m.visible = !!f;
          if (f) { m.position.set(f.x, 0.35, f.y); m.scale.setScalar(0.4 + 1.1 * f.t); m.material.opacity = 0.9 * (1 - f.t); }
        });
        decalMeshes.forEach((m, i) => {
          const f = decals[i]; m.visible = !!f;
          if (f) { m.position.set(f.x, 0.04, f.y); m.scale.setScalar(0.7 + 0.5 * Math.min(1, f.t * 6)); m.material.opacity = 0.5 * (1 - f.t); }
        });
      }
      { // foam, droplets, splash bursts and flying beer: all straight from the sim (positions advance with its ticks)
        const of = (type) => snap.fx.filter((f) => f.type === type);
        const place = (list, items, fn) => list.forEach((m, i) => { const f = items[i]; m.visible = !!f; if (f) fn(m, f); });
        place(foamBits, of("foam"), (m, f) => { m.position.set(f.x, 0.35 + 0.5 * f.t, f.y); m.scale.setScalar(1 - 0.5 * f.t); m.material.opacity = 1 - f.t; });
        place(dropBits, of("droplet"), (m, f) => { m.position.set(f.x, 0.3 + 0.6 * Math.sin(Math.PI * f.t), f.y); m.material.opacity = 1 - 0.6 * f.t; });
        place(splashDiscs, of("splash"), (m, f) => { m.position.set(f.x, staff ? spriteWorldHeight(12) : 0.5, f.y); m.renderOrder = sortOrder(f.y, true) + 3; m.userData.q.setFrame(f.t * 5); });
        place(shots, snap.projectiles, (m, q) => {
          const qx = q.prevX + (q.x - q.prevX) * alpha, qy = q.prevY + (q.y - q.prevY) * alpha;
          m.position.set(qx, staff ? spriteWorldHeight(15) : 0.45, qy); m.renderOrder = sortOrder(qy, true) + 3;
          m.userData.q.setFrame(Math.floor(q.t * 8) % 4); // about 12 frames a second over its flight
          m.rotation.z = Math.atan2(-q.dy * 0.71, q.dx); // art faces right; turn it to the way it flies (screen space)
        });
      }
      const atk = p.attack?.freeTurn ? null : p.attack;
      const gd = p.guard;
      const walking = pose.walking || !atk && !p.dodge && !p.knockTicks && !p.defeated && Math.hypot(p.x - p.prevX, p.y - p.prevY) > 1e-4;
      const stride = playerStride(x, y, walking);
      const carried = !p.defeated;
      const equipped = weapons.get(p.loadout.mug) || weapons.get("wooden_tankard");
      if (!staff && held !== equipped) {
        if (held) held.visible = false;
        held = equipped;
        held.visible = true;
      }
      row = facingToRow(p.facing, row);
      const walkingPose = !atk && !p.dodge && (room.test5 || (!gd.up && !gd.raising)) && !gd.broken &&
        !p.knockTicks && !p.defeated && !pose.trip;
      const diagonalSmack = room.eightWayTankard && atk?.kind === "tankard";
      const diag = walkingPose || diagonalSmack ? jackDiagonalRow(atk?.facing || p.facing) : null;
      const image = jackWalk?.mesh.material.map.image;
      const useDiagonal = diag !== null && jackWalk?.loaded && image?.width === 120 && image?.height === 256;
      const visibleRow = useDiagonal ? diag : row;
      // The cast can unlock movement before its damage and cloud end.
      const area=p.attack?.kind==="splash" ? p.attack : p.cloud;
      const releasing=poot?.loaded && area && area.t<24 && !p.defeated && (!atk || atk.kind === "splash");
      // Never fall back to Jim's prop, even during loading, drinking or a cast over a live cloud.
      const usingStaff = staff?.loaded && carried && !releasing;
      tankard.visible = !staff && !releasing && carried && tilted && sprite.loaded && !!held.material.map.image;
      swingArm.visible = tankard.visible && atk?.kind === "tankard";
      arm.visible = tankard.visible && !swingArm.visible;
      fist.scale.setScalar(swingArm.visible ? 5 / 6 : 1);
      const showGuardBar = !p.defeated && (gd.up || gd.raising || gd.broken > 0 || gd.value < gd.max);
      guardBar.group.visible = showGuardBar;
      if (showGuardBar) {
        const frac = gd.broken > 0 ? 1 - gd.broken : gd.value / gd.max; // broken: refills as the cooldown runs out
        guardBar.group.position.set(x, spriteH + 0.15, y);
        guardBar.fill.scale.x = Math.max(0.001, frac);
        guardBar.fill.position.x = -(1 - guardBar.fill.scale.x) * 0.4;
        if (gd.broken > 0) guardBar.fill.material.color.setHex(0x8a8aa0);
        else guardBar.fill.material.color.setHex(frac > 0.5 ? 0x6ab4ff : frac > 0.25 ? 0xf2b830 : 0xe0304a); // blue, amber, then red as it runs low
        guardBar.group.traverse((o) => { if (o.isMesh) o.renderOrder = sortOrder(y, true) + 5; });
      }
      // Keep a walking stumble on its stride. At rest the full fall
      // pivots at the feet, with the same transform on Jim's hand.
      const side = pose.trip && pose.actors.find(c => c.id === "melvin")?.x < x ? -1 : 1;
      const trip = side * (pose.trip || 0) * (walking ? .75 : 1.38);
      if (carried && !staff) {
        const grip = gripPose(atk === p.attack ? p : {...p,attack:atk}, stride, visibleRow);
        tankard.position.set(x + grip.x, grip.height + (pose.mug || 0), y + grip.y);
        tankard.rotation.z = grip.angle + (pose.mug || 0) * 0.5;
        if (trip) {
          const h = grip.height-grip.y;
          tankard.position.x = x + grip.x*Math.cos(trip) - h*Math.sin(trip);
          tankard.position.y = grip.y + grip.x*Math.sin(trip) + h*Math.cos(trip) + .4*pose.trip;
          tankard.rotation.z += trip;
        }
        tankard.scale.x = -grip.side;
      }
      { // Foam Splash: the ring sheet follows the sim's phases: frames 0-1 while bracing, 2-3 (the biggest) while it hurts, 4-5 as it fades
        const sp = area;
        ringQuad.mesh.visible = !!sp && ringStrip.loaded;
        if (sp) {
          const half = Math.min(1, Math.floor(sp.progress * 2));
          if(special){
            // Hold the full silhouette during contact. Poot billows as it travels.
            const frame=sp.phase==="windup" ? half : sp.phase==="active" ?
              (special.id==="farty"?2+Math.floor(sp.progress*12)%4:2+Math.floor(sp.progress*4)) :
              6+Math.min(3,Math.floor(sp.progress*4));
            ringQuad.setFrame(frame);
            ringQuad.mesh.material.color.setHex(({Firewater:0xff7641,"Bog mist":0x86dfff,Cure:0x77ff91})[sp.brew] || 0xffffff);
          }else ringQuad.setFrame(sp.phase === "windup" ? half : sp.phase === "active" ? 2 + half : 4 + half);
          const scale = sp.radius / ATTACKS.splash.radius;
          ringQuad.mesh.scale.set(scale,1,scale);
          ringQuad.mesh.position.set(x, 0.07, y);
        }
      }
      for (const {source,active,warning} of outlets) {
        const h=snap.hazards.find(h=>h.pipe && h.x===source.x && h.y===source.y);
        const pose=pipePose(h,source,snap);
        active.mesh.visible=warning.mesh.visible=false;
        if (!pose || !(pose.warning?wisp:burstSteam).loaded) continue;
        const puff=pose.warning?warning:active;
        puff.setFrame(pose.frame);
        puff.mesh.position.set(source.x,spriteWorldHeight(pose.height),source.y);
        puff.mesh.renderOrder=sortOrder(source.y)-1;
        puff.mesh.visible=true;
      }
      hazardMeshes.forEach((g, i) => {
        const h = snap.hazards[i]; g.visible = !!h;
        const { flight, burst, target, puddle, jets } = kegEffects[i];
        flight.mesh.visible = burst.mesh.visible = target.mesh.visible = puddle.mesh.visible = jets.mesh.visible = false;
        if (bolts) {
          const q = bolts[i], pose = boltStrip.loaded && boltPose(h, alpha);
          q.mesh.visible = !!pose;
          if (pose) {
            q.setFrame(pose.frame);
            q.mesh.scale.setScalar(pose.scale);
            q.mesh.position.set(pose.x, spriteWorldHeight(pose.height), pose.y);
          }
        }
        if (plumes) {
          const puff = plumes[i];
          puff.mesh.visible = !!(steam.loaded && h?.kind === "steam" && h.active && !(h.pipe && pipes.length));
          if (puff.mesh.visible) {
            puff.setFrame(jet?artFrame(jet,Math.max(0,h.age-h.delay-1)):(h.age-h.delay-1)/3);
            puff.mesh.position.set(h.x,spriteWorldHeight(16),h.y);
            puff.mesh.renderOrder = sortOrder(h.y)-1;
          }
        }
        if(gusts) {
          const q=gusts[i];
          q.mesh.visible=!!(gust.loaded && h?.kind==="flatus" && h.active);
          if(q.mesh.visible) {
            q.setFrame(h.t*4);
            q.mesh.position.set(h.x,spriteWorldHeight(9),h.y);
            q.mesh.scale.setScalar(h.r);
            q.mesh.renderOrder=sortOrder(h.y)-1;
          }
        }
        if(seals)seals[i].mesh.visible=false;
        if(spikes)spikes[i].mesh.visible=false;
        if(h?.bolt?.warden && sealMark.loaded){
          const q=seals[i];
          q.mesh.visible=true;
          q.setFrame(h.active?6+Math.min(3,Math.floor(h.t*4)):Math.min(5,Math.floor(h.t*6)));
          q.mesh.scale.set(h.r,1,h.r);
          q.mesh.position.set(h.x,.06,h.y);
          g.visible=false;
        }
        if(h?.kind==="spike" && spikeMark.loaded){
          const q=spikes[i];
          q.mesh.visible=true;
          q.setFrame(h.active?(h.t<.8?3:4):(h.t<.65?1:2));
          q.mesh.position.set(h.x,.06,h.y-.375);
          g.visible=false;
        }
        const layers = h && kegLayers(h);
        if (layers) {
          const floor = h.active ? puddle : target;
          floor.setFrame(layers.spill ?? layers.target);
          floor.mesh.position.set(h.x, 0.05, h.y);
          floor.mesh.scale.setScalar(h.r / 1.2);
          floor.mesh.visible = h.active ? spill.loaded : warning.loaded;
          g.visible = !floor.mesh.visible;
          if (tilted && spray.loaded && layers.spray != null) {
            jets.setFrame(layers.spray);
            jets.mesh.position.set(h.x, spriteWorldHeight(48 - kegSpray.frameH / 2), h.y);
            // A direct hit can splash over Jim's boots without hiding his face.
            jets.mesh.renderOrder = sortOrder(h.y) - 1;
            jets.mesh.visible = true;
          }
        }
        const pose = tilted && h && kegPose(h, alpha);
        if (pose) {
          const q = pose.burst ? burst : flight;
          q.setFrame(pose.frame);
          q.mesh.position.set(pose.x, spriteWorldHeight(pose.height), pose.y);
          q.mesh.renderOrder = pose.burst ? sortOrder(pose.y, true) + 2 : LAYER.OVERHEAD - 1;
          q.mesh.visible = pose.burst ? landing.loaded : flying.loaded;
        }
        if (!g.visible) return;
        g.position.set(h.x, 0.05, h.y); g.scale.setScalar(h.r);
        g.ring.material.color.setHex((h.kind==="pool" || (h.kind==="flatus" && h.active)) ? 0x86bc29 : h.active ? (h.kind==="steam" ? 0xcaedff : 0xff8a1e) : 0xff2a2a);
        g.disc.material.color.setHex((h.kind==="pool" || (h.kind==="flatus" && h.active)) ? 0x86bc29 : h.active ? (h.kind==="steam" ? 0xcaedff : 0xff8a1e) : 0xff2a2a);
        if (h.bolt) {
          g.ring.material.color.setHex(h.active ? 0xffd187 : 0x20edd3);
          g.disc.material.color.setHex(h.active ? 0xe96b32 : 0x05655e);
        }
        g.disc.material.opacity = h.active ? 0.7 : 0.25 + 0.3 * h.t;    // fills in as it nears landing
        g.ring.material.opacity = h.active ? 1 : 0.75 + 0.25 * Math.abs(Math.sin(h.t * 16)); // pulses while telegraphing
        g.edge.material.opacity = 0.85;
        g.close.visible = !h.active;                                    // a white ring shrinks onto the edge as the keg lands
        g.close.scale.setScalar(2.2 - 1.2 * h.t);
        g.close.material.opacity = 0.35 + 0.6 * h.t;
      });
      if (hitRing) hitRing.visible = !!(atk && atk.hitbox);
      if (hitRing && atk?.hitbox) {
        hitRing.position.set(atk.hitbox.x, 0.05, atk.hitbox.y);
        hitRing.scale.setScalar(atk.hitbox.r);
      }

      const order = sortOrder(y, true);
      player.group.position.set(x, 0, y); // sim y -> three z
      player.nose.position.x = p.facing.x * p.radius * 0.8;
      player.nose.position.z = p.facing.y * p.radius * 0.8;
      for (const child of player.group.children) child.renderOrder = order;
      shadow.position.set(x, 0.02, y);

      if (sprite) {
        // Animation state is derived from the snapshot; the sim knows nothing of it.
        sprite.setFrame(p.dodge ? 1 : stride, row);
        const dash = p.dodge ? Math.sin(Math.PI * p.dodge.t) : 0;
        const brace = atk?.phase === "windup" ? atk.progress : 0;
        const height = (pose.height || 1) - 0.14 * dash - 0.06 * brace;
        sprite.mesh.scale.set(1 + 0.1 * dash, height, 1);
        sprite.mesh.position.set(x, spriteH * height / 2, y);
        sprite.mesh.rotation.z = p.dodge ? -0.18 * p.dodge.dx * dash : 0;
        if (trip) {
          sprite.mesh.rotation.z = trip;
          sprite.mesh.position.x -= spriteH/2*Math.sin(trip);
          sprite.mesh.position.y = spriteH/2*Math.cos(trip) + .4*pose.trip;
        }
        sprite.mesh.renderOrder = order;
        if (tankard.visible) {
          // Project the moving grip into Jim's upright plane (45° camera).
          const gripY = tankard.position.y - (tankard.position.z - y);
          const layers = gripLayers(order, visibleRow);
          if (swingArm.visible) {
            drawSwingArm(limbCtx, visibleRow, height, (tankard.position.x - x) * PIXELS_PER_UNIT,
              gripY * PIXELS_PER_UNIT);
            pixels.needsUpdate = true;
            swingArm.position.set(x, spriteWorldHeight(limb.height / 2), y);
            swingArm.renderOrder = layers.arm;
          } else {
            // Keep the original idle grip, including dodge lean and squash.
            sleeve.set(-tankard.scale.x * 6 / PIXELS_PER_UNIT, -1 / PIXELS_PER_UNIT, 0);
            sprite.mesh.updateMatrix();
            sleeve.applyMatrix4(sprite.mesh.matrix);
            const dx = tankard.position.x - sleeve.x, dy = gripY - sleeve.y;
            arm.position.set(sleeve.x + dx / 2, sleeve.y + dy / 2, y);
            arm.rotation.z = Math.atan2(dy, dx);
            arm.scale.x = Math.hypot(dx, dy);
            arm.children[0].renderOrder = layers.outline;
            arm.children[1].renderOrder = layers.arm;
          }
          setGroupOrder(tankard, layers.mug);
          fist.renderOrder = layers.fist;
        }
        // Keep the silhouette readable throughout the post-hit grace period.
        const flash = p.invuln > 0 && Math.floor(p.invuln / 4) % 2 === 0;
        sprite.mesh.material.color.setHex(p.dodge ? 0x8ec8ff : p.knockTicks ? 0xff8686 :
          gd.broken > 0 ? 0xa0a0b8 : flash ? 0xffc4c4 : 0xffffff);
        if (p.defeated) {
          // Tip over around the centre while lowering it to the floor. Hold until retry.
          const fall = Math.min(1, p.defeatedTicks / 16);
          sprite.mesh.rotation.z = fall * fall * Math.PI / 2;
          sprite.mesh.position.y = spriteH / 2 - 0.44 * fall;
          sprite.mesh.material.color.setHex(0xaaa0a0);
        }
        if (jackWalk) {
          jackWalk.mesh.visible = !!useDiagonal;
          if (useDiagonal) {
            jackWalk.setFrame(stride,diag);
            jackWalk.mesh.scale.copy(sprite.mesh.scale);
            jackWalk.mesh.position.copy(sprite.mesh.position);
            jackWalk.mesh.rotation.copy(sprite.mesh.rotation);
            jackWalk.mesh.renderOrder = order;
            jackWalk.mesh.material.color.copy(sprite.mesh.material.color);
          }
        }
        if(poot){
          poot.mesh.visible=!!releasing;
          if(releasing){
            const frame=area.t<6 ? Math.floor(area.t/2) : 3+Math.floor((area.t-6)/6);
            poot.setFrame(frame,row);
            poot.mesh.position.copy(sprite.mesh.position);
            poot.mesh.renderOrder=order;
            poot.mesh.material.color.copy(sprite.mesh.material.color);
          }
        }
        if (staff) {
          staff.mesh.visible = usingStaff;
          if (usingStaff) {
            const frame = staffFrame(atk, p.dodge ? 1 : stride, row);
            staff.setFrame(frame.col, frame.row);
            staff.mesh.position.copy(sprite.mesh.position);
            staff.mesh.rotation.copy(sprite.mesh.rotation);
            staff.mesh.scale.copy(sprite.mesh.scale);
            staff.mesh.renderOrder = order;
            staff.mesh.material.color.copy(sprite.mesh.material.color);
          }
        }
        sprite.mesh.visible = sprite.loaded && !useDiagonal && !releasing && !usingStaff;
        player.group.visible = !sprite.loaded && !useDiagonal && !usingStaff; // box only until the art has loaded
      }

      for (const { spr, actions } of npcSprites.values()) {
        spr.mesh.visible = spr.loaded;
        for (const alt of Object.values(actions)) alt.mesh.visible = false;
      }

      if (cloud) cloud.mesh.visible = false;
      if (entranceBurst) entranceBurst.mesh.visible = false;
      for (const c of pose.actors || []) {
        const actor = npcSprites.get(c.id);
        if (!actor) continue;
        const { sh, worldH, actions } = actor;
        const punch = actions["mr-farty-pants-fight"] ? punchFrame(art["mr-farty-pants-fight"], c.swing) : null;
        const alt = actions[punch !== null ? "mr-farty-pants-fight" : c.action];
        const spr = alt?.loaded ? alt : actor.spr;
        actor.spr.mesh.visible = false;
        sh.visible = spr.mesh.visible = !c.hidden && spr.loaded;
        if (c.hidden) continue;
        const lunge = spr === alt ? 0 : Math.sin(Math.PI * (c.swing || 0) / 18);
        const ax = c.x + c.facing.x * lunge * 0.35, ay = c.y + c.facing.y * lunge * 0.35;
        const h = c.height || 1;
        spr.mesh.scale.y = h;
        spr.mesh.position.set(ax, worldH * h / 2 + lunge * 0.17 + (c.lift||0), ay);
        spr.mesh.rotation.z = -c.facing.x * lunge * 0.28;
        if (c.trip) {
          const tilt = side * c.trip * (c.moving ? .75 : 1.38);
          spr.mesh.rotation.z = -tilt;
          spr.mesh.position.x += worldH/2*Math.sin(tilt);
          spr.mesh.position.y = worldH/2*Math.cos(tilt) + .4*c.trip;
        }
        sh.position.set(ax, 0.02, ay);
        spr.mesh.renderOrder = sortOrder(ay, true);
        const row = facingToRow(c.facing, ROW.south);
        if (entranceStrip?.loaded && c.entranceBurst != null) {
          entranceBurst.setFrame(c.entranceBurst);
          entranceBurst.mesh.position.set(ax, 0.07, ay);
          entranceBurst.mesh.renderOrder = spr.mesh.renderOrder - 1;
          entranceBurst.mesh.visible = true;
        }
        if (cloud?.loaded && c.cloud != null) {
          const puff = cloudPose(fart, row, c.cloud);
          cloud.setFrame(c.cloud, 0);
          cloud.mesh.position.set(ax + puff.x / PIXELS_PER_UNIT, spriteWorldHeight(puff.height), ay);
          cloud.mesh.renderOrder = spr.mesh.renderOrder + puff.order;
          cloud.mesh.visible = true;
        }
        // AI can turn back toward Jim before recoil ends. Keep the contact facing.
        if (punch === null) actor.punchRow = null;
        else actor.punchRow ??= row;
        if (spr === alt) spr.setFrame(punch ?? c.frame, punch === null ? row : actor.punchRow);
        else spr.setFrame(c.moving ? 1 + Math.floor(c.walk / 0.31) % 4 : 0, row);
      }
      poofs.forEach((mesh,i) => {
        const bird = pose.poofs?.[i];
        mesh.visible = !!bird && cloud.loaded;
        if (mesh.visible) {
          mesh.position.set(bird.x, .85, bird.y);
          mesh.renderOrder = sortOrder(bird.y,true)+1;
        }
      });
      // A boss room is one screen. Hold it still while the fight is on.
      const still = opts.crossingArt && !opts.crossingArt.expanse ? [x,Math.max(12,y-1.6)] : room.blackthorn && snap.enemies.some(e=>e.blackthorn && e.awake)
        ? room.blackthorn.view : snap.porter?.awake ? room.porter.view : snap.brawl?.awake && room.brawl.view;
      follow.update(still ? still[0] : x + (pose.panX || 0), still ? still[1] : y + (pose.panY || 0), snap.bounds, frameDt, pose.focus);
      if (shakeLeft > 0) { // jolt the camera by whole internal pixels so the picture stays crisp
        shakeLeft -= frameDt;
        const k = Math.max(0, shakeLeft / 0.25) * shakeMag, px = 1 / PIXELS_PER_UNIT;
        const phase = Math.floor(shakeLeft * 60);
        follow.camera.position.x += Math.round(Math.sin(phase * 2.4) * k / px) * px;
        follow.camera.position.z += Math.round(Math.cos(phase * 1.7) * k / px) * px;
      }
      renderer.render(scene, follow.camera);
    }
  };
}
