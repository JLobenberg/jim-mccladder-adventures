// Floor telegraphs and wind effects for the midgame prototype, drawn through the renderer's
// `createWorldDetails` hook. Opaque pixel cut-outs like every other effect.
import { createEffectStrip } from "./meshes.js";
import { spriteWorldHeight } from "./camera.js";
import { BOSS } from "../sim/midgame.js";

const INK = 0x211523, GOLD = 0xffcf62, RED = 0xff5a3c, MINT = 0x75ffd4, WIND = 0xcff4ff, BEER = 0xffb52e;

export function createMidgameView({ THREE, scene, sortOrder }) {
  const pool = [];
  let used = 0;
  const geometry = new THREE.PlaneGeometry(1, 1);
  geometry.rotateX(-Math.PI / 2);
  const materials = new Map();
  const material = (color) => {
    if (!materials.has(color)) materials.set(color, new THREE.MeshBasicMaterial({ color, depthTest: false, depthWrite: false, side: THREE.DoubleSide }));
    return materials.get(color);
  };
  // One flat block on the floor (or floating at `lift`), `w` x `h` units, turned by `angle`.
  function block(color, x, y, w, h, angle = 0, order = 600, lift = 0.05) {
    let mesh = pool[used];
    if (!mesh) { mesh = pool[used] = new THREE.Mesh(geometry, material(color)); scene.add(mesh); }
    used += 1;
    mesh.visible = true;
    mesh.material = material(color);
    mesh.position.set(x, lift, y);
    mesh.rotation.y = -angle;
    mesh.scale.set(w, 1, h);
    mesh.renderOrder = order;
  }
  const dot = (color, x, y, size = 0.125, order, lift) => block(color, x, y, size, size, 0, order, lift);
  // A dashed ring of pixels; `fill` 0..1 draws only that much of it.
  function ring(color, x, y, r, { fill = 1, step = 0.22, size = 0.125, order, lift } = {}) {
    const n = Math.max(8, Math.round(2 * Math.PI * r / step));
    for (let i = 0; i < n * fill; i++) {
      const a = (i / n) * Math.PI * 2 - Math.PI / 2;
      dot(color, x + Math.cos(a) * r, y + Math.sin(a) * r, size, order, lift);
    }
  }
  function line(color, x1, y1, x2, y2, width = 0.125, order) {
    block(color, (x1 + x2) / 2, (y1 + y2) / 2, Math.hypot(x2 - x1, y2 - y1), width, Math.atan2(y2 - y1, x2 - x1), order);
  }

  const gust = createEffectStrip("./assets/sprites/smash/wind-gust.png", 4, 3, spriteWorldHeight(24) * 2, { key: false });
  const gusts = Array.from({ length: 10 }, () => { const q = gust.make(); scene.add(q.mesh); return q; });

  // The Hooded Stranger's pint: two frames of glow, then one lit from inside (placeholder art).
  const glass = createEffectStrip("./assets/sprites/combat/hooded-pint.png", 3, 1, spriteWorldHeight(16), { key: false });
  const pints = Array.from({ length: 14 }, () => { const q = glass.make(); scene.add(q.mesh); return q; });

  return function draw(snap) {
    const m = snap.midgame;
    used = 0;
    for (const q of gusts) q.mesh.visible = false;
    for (const q of pints) q.mesh.visible = false;
    if (m) {
      const p = snap.player, t = snap.tick;
      let pintIndex=0, drewPull=false;
      for(const cast of m.cultistCasts??(m.stranger?[{...m.stranger,route:m.route}]:[])){
        const { pints: set, bursts, mark, pull } = cast, r = cast.route?.pint ? cast.route : null, left = r ? -r.age : Infinity;
        set.forEach((k, i) => {
          if (r && r.age < 0) { // the edge is where it hurts; the inner ring closes as the strike comes
            const hot = left <= 24 && t % 6 < 3;
            ring(INK, k.x, k.y, 1.75, { size: 0.24 });
            ring(hot ? 0xffffff : 0xc78cff, k.x, k.y, 1.75, { size: 0.15 });
            ring(GOLD, k.x, k.y, 0.3 + 1.45 * Math.min(1, left / r.of), { size: 0.13 });
          }
          const q = pints[pintIndex++];
          if (!q || !glass.loaded) return;
          q.mesh.visible = true;
          q.setFrame(left <= 24 ? 2 : Math.floor(t / 14) % 2);
          q.mesh.position.set(k.x, spriteWorldHeight(16) / 2, k.y);
          q.mesh.renderOrder = sortOrder(k.y, true) + 1;
        });
        for (const b of bursts) {
          ring(0x9447ff, b.x, b.y, 0.5 + b.t * 0.12, { size: 0.3, order: 90000 });
          ring(0xfffaff, b.x, b.y, 0.35 + b.t * 0.1, { size: 0.16, order: 90001 });
        }
        if (mark) ring(t % 8 < 4 ? 0xffffff : 0xb777ff, mark.x, mark.y, 0.55, { size: 0.17 });
        if (pull && !drewPull) for (let i = 0; i < 26; i++) { // everything on the road runs toward the gate
          const k = (t / 46 + i * 0.387) % 1, y = 20.5 - k * 9.5, x = 16 + (((i * 7) % 26) / 13 - 1) * (9 - k * 5);
          line(i % 3 ? WIND : 0xb777ff, x, y, x + (16 - x) * 0.05, y - 0.8, 0.1);
        }
        drewPull ||= pull;
      }
      for(const route of m.cultistCasts ? m.cultistCasts.map(c=>c.route).filter(Boolean) : m.route?[m.route]:[]){
        const {age,lines} = route, caster=m.marks.find(e=>e.id===route.caster)??m.marks[0];
        if(caster) dot(t%6<3?0xffffff:0xb777ff,caster.x+.36,caster.y,.29,90000,1.05);
        for(const l of lines){
          const a=age-l.delay;
          if(a<0){
            const color=l.delay?GOLD:age<=-20?0xc78cff:0xffffff;
            for(let d=0;d<=l.len;d+=.32)dot(color,l.x+d*l.dx,l.y+d*l.dy,.15,90000);
          }else if(a<6){
            // Violet/blue side branches are spectacle, not extra hitboxes;
            // the bright core follows exactly the marked damaging lane.
            if(route.storm){
              for(let branch=0;branch<5;branch++){
                const side=branch%2?-1:1, f=.13+branch*.13, length=Math.min(3.1,l.len*(.40+branch*.045));
                const a=Math.atan2(l.dy,l.dx)+side*(.52+branch*.18);
                let bx=l.x+l.dx*l.len*f,by=l.y+l.dy*l.len*f;
                for(let j=1;j<=5;j++){
                  const off=.18*Math.sin(t*2.7+branch*19+j*4);
                  const nx=bx+Math.cos(a+off)*length/5,ny=by+Math.sin(a+off)*length/5;
                  line(0x7128df,bx,by,nx,ny,.17,89999);
                  line(0x9deaff,bx,by,nx,ny,.065,90001);
                  bx=nx;by=ny;
                }
              }
            }
            let x=l.x,y=l.y;
            for(let i=1;i<=14;i++){
              const d=l.len*i/14, wobble=i===14?0:.18*Math.sin(t*7+i*3);
              const nx=l.x+d*l.dx-wobble*l.dy, ny=l.y+d*l.dy+wobble*l.dx;
              line(0x9447ff,x,y,nx,ny,route.storm ? .38 : .25,90000);line(0xfffaff,x,y,nx,ny,route.storm ? .13 : .09,90001);
              x=nx;y=ny;
            }
          }
        }
      }
      for (const e of m.marks) {
        const over = sortOrder(e.y, true) + 4;
        if (e.soaked) { // amber drips round the feet
          for (let i = 0; i < 5; i++) dot(BEER, e.x + Math.cos(i * 1.26 + t / 25) * (e.r + 0.15), e.y + Math.sin(i * 1.26 + t / 25) * (e.r + 0.15), 0.19);
        }
        if (e.guard) { // the lid: a gold arc on the guarded side
          const face = Math.atan2(e.facing.y, e.facing.x);
          for (let a = -0.9; a <= 0.9; a += 0.18) dot(GOLD, e.x + Math.cos(face + a) * (e.r + 0.35), e.y + Math.sin(face + a) * (e.r + 0.35), 0.19, over);
        }
        if (e.open) ring(MINT, e.x, e.y, e.r + 0.45, { size: 0.19 });
        if (e.move === "heal" && e.target) {
          line(INK, e.x, e.y, e.target.x, e.target.y, 0.28);
          line(MINT, e.x, e.y, e.target.x, e.target.y, 0.12);
          for (let i = 0; i < 3; i++) {
            const k = (t / 45 + i / 3) % 1, x = e.x + (e.target.x - e.x) * k, y = e.y + (e.target.y - e.y) * k;
            block(MINT, x, y, 0.5, 0.16); block(MINT, x, y, 0.16, 0.5);
          }
        }
        if (e.boss && e.move === "cleave" && e.t < BOSS.cleave.windup + BOSS.cleave.active) {
          const a = BOSS.cleave, live = e.t >= a.windup;
          const x = e.x + e.facing.x * a.reach, y = e.y + e.facing.y * a.reach;
          ring(INK, x, y, a.radius, { size: 0.28 });
          ring(live ? RED : GOLD, x, y, a.radius, { size: 0.16 });
          ring(RED, x, y, a.radius * Math.min(1, e.t / a.windup), { size: 0.12 });
        }
        if (e.boss && e.move === "charge" && e.t < BOSS.charge.windup) {
          const len = BOSS.charge.speed * BOSS.charge.active / 60, dx = e.facing.x, dy = e.facing.y;
          for (const side of [-1, 0, 1]) {
            const ox = -dy * side * (e.r + 0.3), oy = dx * side * (e.r + 0.3);
            const k = side ? 1 : e.t / BOSS.charge.windup;
            line(side ? GOLD : RED, e.x + ox, e.y + oy, e.x + ox + dx * len * k, e.y + oy + dy * len * k, side ? 0.14 : 0.3);
          }
        }
      }
      if (m.slam) {
        ring(INK, m.slam.x, m.slam.y, m.slam.r, { size: 0.26 });
        ring(GOLD, m.slam.x, m.slam.y, m.slam.r, { fill: m.slam.k, size: 0.16 });
        if (m.slam.k >= 1) ring(0xfff3c4, m.slam.x, m.slam.y, m.slam.r * 0.65, { size: 0.3 });
      }
      for (const r of m.rings) {
        const k = 0.35 + 0.65 * Math.min(1, r.t / (r.life * 0.6));
        ring(r.kind === "beer" ? BEER : WIND, r.x, r.y, r.r * k, { size: 0.25, order: 90000, lift: 0.4 });
      }
      for (const g of m.gusts) {
        const angle = Math.atan2(g.dy, g.dx);
        // Streaks fanning out, then the sprite puffs riding them.
        for (let i = -3; i <= 3; i++) {
          const a = angle + i * 0.3, from = 0.6 + g.t * 0.16, to = Math.min(5.5, from + 1.4);
          if (from < 5.5) line(WIND, g.x + Math.cos(a) * from, g.y + Math.sin(a) * from, g.x + Math.cos(a) * to, g.y + Math.sin(a) * to, 0.14, 90000);
        }
        if (gust.loaded) [-0.55, 0, 0.55].forEach((spread, i) => {
          const q = gusts[i], a = angle + spread, d = 1 + g.t * 0.19;
          q.mesh.visible = true;
          q.setFrame(g.t / 6);
          q.mesh.position.set(g.x + Math.cos(a) * d, 0.9, g.y + Math.sin(a) * d);
          q.mesh.scale.x = Math.cos(angle) < 0 ? -1 : 1;
          q.mesh.renderOrder = 90001;
        });
      }
      if (m.shield) { // two bands of wind orbiting Jim; one mote per hit left
        const x = p.x, y = p.y;
        for (const [r, lift, dir] of [[1.05, 0.25, 1], [0.85, 0.95, -1]]) for (let i = 0; i < 22; i++) {
          if (i % 11 > 7) continue;
          const a = (i / 22) * Math.PI * 2 + dir * t / 9;
          dot(WIND, x + Math.cos(a) * r, y + Math.sin(a) * r * 0.75, 0.18, sortOrder(y + Math.sin(a), true) + 3, lift);
        }
        for (let i = 0; i < m.shield.hits; i++) block(MINT, x - 0.45 + i * 0.45, y, 0.25, 0.25, Math.PI / 4, 95000, 2.3);
      }
    }
    for (let i = used; i < pool.length; i++) pool[i].visible = false;
  };
}
