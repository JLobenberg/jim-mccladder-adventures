// Draws sim/rescue.js in the live scene: the horde, Farty and his staff, the wind, and the gate.
// The gate is one canvas over the painted one: open road, then doors, then the bare cliff.
import { createEffectStrip, buildSpriteSheetMesh, buildShadow } from "./meshes.js";
import { spriteWorldHeight } from "./camera.js";

const VIOLET = 0x9447ff, WHITE = 0xfffaff, MINT = 0x9ffff0, TEAL = 0x35d6d0, GOLD = 0xffe59a, INK = 0x14202a;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

export function createRescueView({ THREE, scene, sortOrder, room, document }) {
  /* flat blocks: at this camera a point `h` up at ground y is drawn at ground y - h */
  const geometry = new THREE.PlaneGeometry(1, 1); geometry.rotateX(-Math.PI / 2);
  const materials = new Map(), pool = [];
  let used = 0;
  const material = c => materials.get(c) ?? materials.set(c, new THREE.MeshBasicMaterial({ color: c, depthTest: false, depthWrite: false, side: THREE.DoubleSide })).get(c);
  function block(color, x, y, w, h, angle = 0, order = 95000) {
    let q = pool[used];
    if (!q) { q = pool[used] = new THREE.Mesh(geometry, material(color)); scene.add(q); }
    used += 1; q.visible = true; q.material = material(color); q.position.set(x, .05, y); q.rotation.y = -angle; q.scale.set(w, 1, h); q.renderOrder = order;
  }
  const line = (c, x1, y1, x2, y2, w, o) => block(c, (x1 + x2) / 2, (y1 + y2) / 2, Math.hypot(x2 - x1, y2 - y1) + w * .5, w, Math.atan2(y2 - y1, x2 - x1), o);

  const glassy = spr => { Object.assign(spr.mesh.material, { transparent: true, alphaTest: 0, depthWrite: false, side: THREE.DoubleSide }); scene.add(spr.mesh); return spr; };
  const hoodH = spriteWorldHeight(40) * .8;
  const cloak = createEffectStrip("./assets/sprites/opening-stranger.png", 2, 2, hoodH, { key: false });
  const hoods = Array.from({ length: 48 }, () => { const q = cloak.make(), sh = buildShadow(); sh.visible = false; scene.add(q.mesh, sh); return { ...q, sh }; });
  const farty = buildSpriteSheetMesh("./assets/sprites/smash/farty-staff.png?v=wind1", 64, 64, 20, 8), under = buildShadow();
  scene.add(farty.mesh, under);
  const dome = glassy(buildSpriteSheetMesh("./assets/plot/power/wind-dome.png", 160, 144, 4, 3));
  const crescents = Array.from({ length: 3 }, () => glassy(buildSpriteSheetMesh("./assets/plot/power/breaker.png", 112, 212, 4, 1)));
  // Sitting down: the same standing frame with the legs folded away and the boots stuck out.
  const seatCanvas = document.createElement("canvas"); seatCanvas.width = seatCanvas.height = 64;
  const seatMap = new THREE.CanvasTexture(seatCanvas); seatMap.magFilter = seatMap.minFilter = THREE.NearestFilter; seatMap.generateMipmaps = false; seatMap.colorSpace = THREE.SRGBColorSpace;
  const seated = new THREE.Mesh(new THREE.PlaneGeometry(4, spriteWorldHeight(64)), new THREE.MeshBasicMaterial({ map: seatMap, alphaTest: .5, depthTest: false }));
  seated.visible = false; scene.add(seated);
  const pose = new Image();
  pose.onload = () => {
    const c = seatCanvas.getContext("2d"); c.imageSmoothingEnabled = false;
    c.drawImage(pose, 0, 0, 64, 41, 0, 7, 64, 41);
    for (const x of [27, 34]) { c.fillStyle = "#2a1712"; c.fillRect(x - 1, 45, 6, 6); c.fillStyle = "#5b3524"; c.fillRect(x, 46, 4, 4); }
    seatMap.needsUpdate = true;
  };
  pose.src = "./assets/sprites/smash/farty-staff.png?v=wind1";
  const pie = createEffectStrip("./assets/sprites/combat/farty-pie.png", 1, 1, spriteWorldHeight(16), { key: false }).make();
  scene.add(pie.mesh);

  /* the gate */
  const gate = room.standing.find(p => p.roadGate === "open"), W = 512, H = 159, S = W / 792;
  const face = document.createElement("canvas"); face.width = W; face.height = H;
  const ctx = face.getContext("2d");
  const texture = new THREE.CanvasTexture(face);
  texture.magFilter = texture.minFilter = THREE.NearestFilter; texture.generateMipmaps = false; texture.colorSpace = THREE.SRGBColorSpace;
  const doors = new THREE.Mesh(new THREE.PlaneGeometry(W / 16, spriteWorldHeight(H)), new THREE.MeshBasicMaterial({ map: texture, alphaTest: .5, depthTest: false }));
  doors.position.set(gate.x, spriteWorldHeight(H) / 2, gate.y); doors.renderOrder = sortOrder(gate.y) + .5; doors.visible = false; scene.add(doors);
  const cliff = new Image(); cliff.src = "./assets/plot/power/last-stand/cliffside-source.jpg";
  const sheet = new Image(); sheet.src = "./assets/sprites/opening-stranger.png";
  const arch = () => { ctx.beginPath(); ctx.moveTo(281, 232); for (let x = 281; x <= 511; x++) ctx.lineTo(x, Math.round(137 - 49 * Math.sqrt(Math.max(0, 1 - ((x - 396) / 115) ** 2)))); ctx.lineTo(511, 232); ctx.closePath(); };
  const shut = v => { // the closed half-doors out of the approved cliff picture, sliding in from each side
    for (const side of [-1, 1]) {
      const sx = side < 0 ? 281 : 396, dx = side * (1 - v) * 115;
      ctx.save(); ctx.beginPath(); ctx.rect(sx + dx, 80, 115, 152); ctx.clip(); ctx.drawImage(cliff, sx, 80, 115, 152, sx + dx, 80, 115, 152); ctx.restore();
      if (v < 1) { ctx.fillStyle = "#0b0814"; ctx.fillRect(side < 0 ? sx + dx + 112 : sx + dx, 80, 3, 152); }
    }
  };
  let painted = "";
  function paintGate(r) {
    const key = [r.door, r.link, r.torches, r.medal, r.crowd, r.last?.step ?? 0, r.door || r.crowd || r.last ? r.tick >> 2 : 0].map(v => +(+v).toFixed(3)).join();
    if (key === painted || !cliff.complete || !sheet.complete || !gate.canvas) return;
    painted = key;
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.imageSmoothingEnabled = false; ctx.globalAlpha = 1;
    ctx.drawImage(gate.canvas, 0, 0);
    ctx.scale(S, S);
    ctx.save(); arch(); ctx.clip();
    // Up the stairs, as many as will fit, coming down in step.
    for (let row = 0; row < 6; row++) {
      const k = clamp(r.crowd * 7 - (6 - row), 0, 1); if (!k) continue;
      const size = 30 + row * 7, y = 118 + row * 19 + ((r.tick / 5 + row) % 4 | 0);
      for (let i = 0; i < 4; i++) { ctx.globalAlpha = k; ctx.drawImage(sheet, 0, 0, 40, 40, 396 + (i - 1.5) * (13 + row * 4) - size / 2, y - size, size, size); }
    }
    ctx.globalAlpha = 1;
    if (r.last) { const z = 62 - r.last.step * 10; ctx.drawImage(sheet, 0, 0, 40, 40, 396 - z / 2, 226 - r.last.step * 14 - z, z, z); }
    if (r.door) { ctx.fillStyle = `rgba(8,5,18,${.45 * r.door})`; ctx.fillRect(281, 80, 230, 152); shut(r.door); }
    ctx.restore();
    if (!r.torches) for (const x of [250, 519]) ctx.drawImage(cliff, x, 141, 23, 50, x, 141, 23, 50);
    if (r.link < 1) { ctx.globalAlpha = 1 - r.link; ctx.drawImage(cliff, 0, 0, 792, 246); ctx.globalAlpha = 1; }
    if (r.medal) {
      const g = ctx.createRadialGradient(396, 167, 4, 396, 167, 100);
      g.addColorStop(0, `rgba(214,255,247,${r.medal})`); g.addColorStop(.42, `rgba(88,232,220,${.75 * r.medal})`); g.addColorStop(1, "rgba(60,200,200,0)");
      ctx.fillStyle = g; ctx.fillRect(296, 67, 200, 200);
      ctx.strokeStyle = `rgba(230,255,250,${r.medal})`; ctx.lineWidth = 5; ctx.beginPath(); ctx.arc(396, 167, 47, 0, Math.PI * 2); ctx.stroke();
    }
    texture.needsUpdate = true;
  }

  function lightning(b) {
    const n = Math.max(4, Math.round(Math.hypot(b.x2 - b.x1, b.y2 - b.y1) * 1.7)), dx = b.x2 - b.x1, dy = b.y2 - b.y1, d = Math.hypot(dx, dy) || 1, thin = b.wide * (1 - .5 * b.t / b.life);
    let x = b.x1, y = b.y1;
    for (let i = 1; i <= n; i++) {
      const k = i / n, w = i === n ? 0 : .34 * Math.sin((b.t >> 1) * 5 + i * 3.1 + b.seed);
      const nx = b.x1 + dx * k - dy / d * w, ny = b.y1 + dy * k + dx / d * w;
      line(VIOLET, x, y, nx, ny, .24 * thin, 96000); line(WHITE, x, y, nx, ny, .09 * thin, 96001);
      x = nx; y = ny;
    }
    for (let i = 0; i < 5; i++) { const a = i * 1.26 + b.t * .3; block(i % 2 ? WHITE : 0xc78cff, b.x2 + Math.cos(a) * b.t * .06, b.y2 + Math.sin(a) * b.t * .05, .16, .16, 0, 96002); }
  }

  const ROW = { south: 0, north: 1, west: 2, east: 3 };
  function hold(r) { // [col, row]
    const f = r.farty, t = f.at, walk = 1 + Math.floor(f.walk * 2) % 4;
    if (f.act === "walk") return [walk, ROW.north];
    if (f.act === "swing") return [t < 4 ? 5 : t < 7 ? 6 : t < 19 ? 7 + Math.floor((t - 7) / 3) : t < 40 ? 11 : 12, ROW.north];
    if (f.act === "sweep") return [t < 5 ? 6 : t < 25 ? 7 + Math.floor((t - 5) / 5) : 12, ROW.north];
    if (f.act === "cast" || f.act === "gather" || f.act === "seal") return [13 + Math.floor(t / 7) % 3, ROW.north];
    if (f.act === "sat") return [0, ROW.south];
    return [0, r.phase === "rescue_seal" && r.t > 440 ? ROW.south : ROW.north];
  }
  // Where the gold spiral is, for everything that comes out of it.
  const tip = f => ({ x: f.x + .72, y: f.y - 2 });

  return function draw(snap) {
    const r = snap.rescue; used = 0;
    doors.visible = !!r; farty.mesh.visible = under.visible = dome.mesh.visible = pie.mesh.visible = seated.visible = false;
    for (const h of hoods) h.mesh.visible = h.sh.visible = false;
    for (const c of crescents) c.mesh.visible = false;
    if (r) {
      const t = r.tick, f = r.farty, top = tip(f);
      paintGate(r);
      r.hoods.forEach((h, i) => {
        const q = hoods[i];
        if (!q || !cloak.loaded || h.mode === "gone" || h.delay > 0) return;
        const bob = h.moving && h.mode === "walk" ? Math.abs(Math.sin(t / 5 + i)) * .1 : 0, s = h.small ?? 1;
        q.setFrame(h.hand ? 1 : 0); q.mesh.visible = true;
        q.mesh.scale.set((h.x > 16 ? 1 : -1) * s, s, 1); q.mesh.rotation.z = h.rot;
        q.mesh.position.set(h.x, hoodH / 2 + h.lift + bob, h.y);
        q.mesh.renderOrder = h.mode === "flung" ? 90000 + i : sortOrder(h.y, true);
        q.sh.visible = true; q.sh.position.set(h.x, .02, h.y);
        if (h.hand) block((t + i * 3) % 12 < 6 ? WHITE : 0xb777ff, h.x + (h.x > 16 ? -.7 : .7), h.y - 1, .17, .17, 0, q.mesh.renderOrder + 1);
      });
      if (f.shown && farty.loaded) {
        const [col, row] = hold(r), sat = f.act === "sat"; farty.setFrame(col, row); farty.mesh.visible = !sat; seated.visible = sat; under.visible = true;
        seated.position.set(f.x, spriteWorldHeight(32) / 2 + (1 - f.sat) * .3, f.y); seated.renderOrder = sortOrder(f.y, true) + 5;
        farty.mesh.rotation.z = f.sway || 0;
        farty.mesh.position.set(f.x, spriteWorldHeight(32) / 2, f.y); farty.mesh.renderOrder = sortOrder(f.y, true) + 5; under.position.set(f.x, .02, f.y);
      }
      const pieAt = r.pie ?? (f.shown && f.pie ? { x: f.x - .5, y: f.y + .1, up: .75 } : null);
      if (pieAt) {
        pie.mesh.visible = true; pie.mesh.position.set(pieAt.x, spriteWorldHeight(16) / 2 + (pieAt.up || 0), pieAt.y); pie.mesh.renderOrder = sortOrder(pieAt.y, true) + 7;
        for (let i = 0; i < 2; i++) { const k = (t / 60 + i / 2) % 1; block(0xf4efe2, pieAt.x - .12 + i * .24 + Math.sin(k * 7) * .07, pieAt.y - (pieAt.up || 0) - .7 - k * .8, .08, .08, 0, pie.mesh.renderOrder + 1); }
      }
      if (r.size > .05 && dome.loaded) {
        const k = r.size / 4.4; dome.setFrame(Math.floor(t / 4) % 4, Math.floor(t / 16) % 3);
        dome.mesh.visible = true; dome.mesh.scale.set(k, k, 1); dome.mesh.position.set(f.x, 1, f.y + .55); dome.mesh.renderOrder = 94000;
        dome.mesh.material.opacity = .5 + .5 * r.strain;
      }
      r.waves.forEach((w, i) => {
        const c = crescents[i]; if (!c?.loaded) return;
        const front = w.kind === "front", grow = Math.min(1, .3 + w.t / 14), fade = 1 - clamp((w.t - (front ? 34 : 62)) / 13, 0, 1);
        c.setFrame(Math.floor(w.t / 3) % 4, 0); c.mesh.visible = true;
        c.mesh.rotation.z = front ? Math.PI / 2 : w.side < 0 ? Math.PI * .22 : Math.PI * .78;
        c.mesh.scale.set(front ? 1.1 : .8, (front ? .95 : .62) * grow, 1); c.mesh.position.set(w.x, 1, w.y); c.mesh.renderOrder = 94500; c.mesh.material.opacity = fade;
        for (let j = 0; j < 14; j++) { // grit and torn grass along behind it
          const u = (j * .618 + w.t * .05) % 1, x = w.x + (u - .5) * (front ? 11 : 5), y = w.y + 1 + ((j * 7 + w.t) % 13) * .22;
          line(j % 3 ? MINT : 0x86c04e, x, y, x + (front ? 0 : -w.side * .3), y - .45, .08, 94400);
        }
      });
      if (r.charge && r.phase === "rescue_fall") { // the one meant to finish it
        const h = r.hoods[0], x = h.x - .7, y = h.y - 1.05, R = .15 + .5 * r.charge;
        for (let i = 0; i < 14; i++) { const a = i * .45 + t * .13, d = R + (1 - (t / 20 + i * .37) % 1) * 1.1 * r.charge; block(i % 2 ? WHITE : 0xb777ff, x + Math.cos(a) * d, y + Math.sin(a) * d, .11, .11, 0, 96000); }
        block(VIOLET, x, y, R * 1.6, R * 1.6, t * .1, 96001); block(WHITE, x, y, R, R, -t * .13, 96002);
      } else if (r.charge) { // the road's own air, coming to him
        for (let i = 0; i < 46; i++) {
          const k = 1 - (t / 40 + i * .618) % 1, a = i * 2.4 + k * 3.2, d = k * k * 7.5 * (.5 + .5 * r.charge) + .12, x = top.x + Math.cos(a) * d, y = top.y + Math.sin(a) * d * .8;
          const a2 = a + .16, d2 = d * .93; line(i % 4 ? MINT : GOLD, x, y, top.x + Math.cos(a2) * d2, top.y + Math.sin(a2) * d2 * .8, .06 + .05 * r.charge, 95000);
        }
        const R = .2 + .5 * r.charge;
        for (let i = 0; i < 4; i++) { const a = t * .11 + i * Math.PI / 4; block(i % 2 ? TEAL : MINT, top.x, top.y, R * (i % 2 ? 1.5 : 2.3), .1, a, 95001); }
        block(WHITE, top.x, top.y, R * .45, R * .45, -t * .14, 95002);
      }
      if (r.ribbon) for (const side of [-1, 1]) { // two winds from one staff, one for each door
        const tx = 16 + side * (3.6 * (1 - r.door) + .1), ty = 7.2, n = Math.round(44 * r.ribbon);
        for (const twist of [0, Math.PI]) {
          let px, py;
          for (let i = 0; i <= n; i++) {
            const k = i / 44, bow = Math.sin(Math.PI * k) * 3.4 * side, x = top.x + (tx - top.x) * k + bow + Math.sin(k * 15 - t * .2 + twist) * .26, y = top.y + (ty - top.y) * k + Math.cos(k * 15 - t * .2 + twist) * .16;
            if (i) { line(TEAL, px, py, x, y, .16, 95000); line(twist ? WHITE : MINT, px, py, x, y, .07, 95001); }
            px = x; py = y;
          }
        }
      }
      if (r.dust) for (let i = 0; i < 40; i++) { const u = i / 39 * 2 - 1, k = 1 - r.dust; block(i % 2 ? 0xb9aa94 : 0x8b7d6c, 16 + u * (4.8 + k * 2), 10.3 - Math.abs(Math.sin(i * 5)) * k * 1.6 + k * .5, .3 * r.dust + .05, .24 * r.dust + .05, i, 95000); }
      for (const b of r.bolts) lightning(b);
    }
    for (let i = used; i < pool.length; i++) pool[i].visible = false;
  };
}
