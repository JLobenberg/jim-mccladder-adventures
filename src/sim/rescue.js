// Farty's Power Reveal, Claude's version: the rescue as part of the game instead of a film.
// It starts where Jim is standing when the hoods win, and never cuts away.
//   fall     the gate empties onto the road; Melvin goes down, then Jim; Farty walks in
//   hold     PLAYED: hold the block button and the shield holds. It can't be lost, only strained.
//   gather   PLAYED: one press sends the road back; `sweep` is a second press for the flanks
//   seal     the doors close, the link dies, and he sits down
// Everything is a pure function of ticks and two buttons. Drawing is in render/rescue.js.

export const SPOT = { jim: [14.1, 18.5], melvin: [17.9, 18.8], farty: [16, 17.3], pie: [16.7, 19.7], gate: [16, 10.1] };
export const TIMES = {
  horde: 30, melvin: 135, jim: 190, enter: 285, pie: 330, pieDown: 30, charge: 330, bolt: 404, fall: 455,
  dome: 40, volley: 62, every: 28, hold: 330, finale: 46,
  press: 40, gatherAuto: 330, blast: 100, sweepAuto: 190, sweep: 118,
  stare: 70, cast: 110, grind: 135, shut: 300, medal: 308, dark: 330, link: [318, 390], home: 400, sit: 480, jimUp: 545, melvinUp: 580, wake: 640,
  end: 210
};
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const ease = (t, a, b) => { const k = clamp((t - a) / (b - a), 0, 1); return k * k * (3 - 2 * k); };
const jig = n => { const s = Math.sin(n * 12.9898) * 43758.5453; return (s - Math.floor(s)) * 2 - 1; };
const cue = (s, name) => s.events.push({ type: "rescue", cue: name });

export function ranks() {
  const out = [];
  for (const [y, n] of [[14.9, 7], [13.8, 9], [12.8, 10], [11.8, 10], [10.9, 8]]) for (let i = 0; i < n; i++) {
    const dx = (i - (n - 1) / 2) * 1.75;
    out.push([clamp(16 + dx + jig(y * 7 + i) * .28, 7.2, 24.8), y + Math.min(1.6, Math.abs(dx) * .17) + jig(y + i * 3) * .16]);
  }
  return out;
}

export function startRescue(s) {
  const slots = ranks(), leader = slots.splice(3, 1)[0], here = s.enemies.filter(e => e.hp > 0);
  const hood = (x, y, slot, delay) => ({ x, y, slot, home: [...slot], delay, mode: "walk", lift: 0, rot: 0, vx: 0, vy: 0, vl: 0, spin: 0, hand: false, flip: x > 16 });
  const hoods = [hood(here[0]?.x ?? 16, here[0]?.y ?? 10.6, [16, leader[1]], 0)];
  for (const e of here.slice(1)) {
    slots.sort((a, b) => Math.hypot(a[0] - e.x, a[1] - e.y) - Math.hypot(b[0] - e.x, b[1] - e.y));
    hoods.push(hood(e.x, e.y, slots.shift(), 0));
  }
  // The front fills first, so nobody walks through anybody for long.
  slots.sort((a, b) => b[1] - a[1]);
  slots.forEach((slot, i) => hoods.push(hood(16 + jig(i) * 2.2, 10.25, slot, 6 + i * 3)));
  const p = s.player, c = s.party[0];
  s.enemies = []; s.hazards = []; s.projectiles = [];
  s.midgame.phase = "rescue_fall"; s.midgame.route = null;
  s.rescue = {
    t: 0, hoods, bolts: [], waves: [], last: null,
    jim: { x: p.x, y: p.y, from: [p.x, p.y], down: 0 }, melvin: { x: c?.x ?? 17, y: c?.y ?? 18, from: [c?.x ?? 17, c?.y ?? 18], down: 0 },
    farty: { x: 16, y: 24, shown: false, act: "walk", at: 0, walk: 0, pie: true, sat: 0 }, pie: null,
    dome: 0, strain: .6, held: 0, charge: 0, prompt: null, door: 0, link: 1, torches: 1, medal: 0, crowd: 0, fade: 0, dust: 0,
    cam: { x: 16, y: Math.max(10.8, p.y - 3), zoom: .84 }
  };
}

const bolt = (s, x1, y1, x2, y2, life = 9, wide = 1) => s.rescue.bolts.push({ x1, y1, x2, y2, t: 0, life, wide, seed: s.tick + x1 });
const act = (r, name) => { r.farty.act = name; r.farty.at = 0; };
function camera(r, x, y, zoom, k = .05) { const c = r.cam; c.x += (x - c.x) * k; c.y += (y - c.y) * k; c.zoom += (zoom - c.zoom) * k; }
function throwAt(who, to, k) { who.x = who.from[0] + (to[0] - who.from[0]) * k; who.y = who.from[1] + (to[1] - who.from[1]) * k; }

function fling(h, i, side = 0) {
  if (h.mode === "flung" || h.mode === "gone") return;
  // Up, over, and in through the door he came out of.
  const n = 40 + (i % 5) * 4, tx = 16 + jig(i) * 1.7, ty = 9.9;
  Object.assign(h, { mode: "flung", vx: (tx - h.x) / n, vy: (ty - h.y) / n, vl: .15 + Math.abs(jig(i + 5)) * .05, spin: (side || Math.sign(jig(i * 3)) || 1) * (.16 + Math.abs(jig(i)) * .12), left: n, span: n, hand: false });
}
function stepHoods(r) {
  for (const h of r.hoods) {
    if (h.mode === "walk") {
      if (h.delay > 0) { h.delay -= 1; continue; }
      const dx = h.slot[0] - h.x, dy = h.slot[1] - h.y, d = Math.hypot(dx, dy), v = Math.min(d, .088);
      h.moving = d > .03;
      if (h.moving) { h.x += dx / d * v; h.y += dy / d * v; }
    } else if (h.mode === "flung") {
      h.x += h.vx; h.y += h.vy; h.rot += h.spin; h.left -= 1;
      const k = 1 - h.left / h.span; h.lift = Math.sin(Math.PI * k) * (h.vl * 17);
      h.small = 1 - .55 * k * k;
      if (h.left <= 0) h.mode = "gone";
    }
  }
}
const standing = r => r.hoods.filter(h => h.mode === "walk" && h.delay <= 0);

const PHASES = {
  rescue_fall(s, r) {
    const T = TIMES, t = r.t, f = r.farty;
    if (t === T.horde) s.events.push({ type: "rescueLine", speaker: "Jim", text: "Great Mercivul Jayyzus!" });
    if (t < T.jim) camera(r, 16, 13.8, .8, .035);
    for (const [who, at, n] of [["melvin", T.melvin, 3], ["jim", T.jim, 7]]) {
      const w = r[who];
      if (t === at - 26) for (const h of [...standing(r)].sort((a, b) => Math.hypot(a.x - w.x, a.y - w.y) - Math.hypot(b.x - w.x, b.y - w.y)).slice(0, n)) h.hand = true;
      if (t === at) {
        for (const h of r.hoods.filter(h => h.hand)) { bolt(s, h.x, h.y - 1.2, w.x, w.y - .8, 14, 1.2); h.hand = false; }
        w.from = [w.x, w.y]; cue(s, who === "jim" ? "jimDown" : "melvinDown");
      }
      if (t >= at) { w.down += 1; throwAt(w, SPOT[who], ease(t, at, at + 26)); }
    }
    if (t > T.jim + 20 && t < T.charge + 28) camera(r, 16, 18.6, 2, .028);
    else if (t >= T.charge + 28 && t < T.bolt + 20) camera(r, 16, 16.4, 1.55, .05);
    // Farty, back from his errand. He puts the pie down first.
    if (t === T.enter) { f.shown = true; f.x = 16.7; f.y = 22.6; }
    if (t > T.enter && t < T.pie) { f.y = 22.6 - (22.6 - 20.4) * (t - T.enter) / (T.pie - T.enter); f.walk += .06; }
    if (t === T.pie) { act(r, "idle"); f.pie = false; r.pie = { x: SPOT.pie[0], y: SPOT.pie[1] }; cue(s, "pie"); }
    const go = T.pie + T.pieDown;
    if (t === go) act(r, "walk");
    if (t > go && t <= T.bolt - 8) { const k = ease(t, go, T.bolt - 8); f.x = 16.7 + (SPOT.farty[0] - 16.7) * k; f.y = 20.4 + (SPOT.farty[1] - 20.4) * k; f.walk += .07; }
    const lead = r.hoods[0];
    if (t === T.charge) { lead.hand = true; cue(s, "charge"); }
    if (t >= T.charge && t < T.bolt) r.charge = (t - T.charge) / (T.bolt - T.charge);
    if (t === T.bolt - 7) act(r, "swing");
    if (t === T.bolt) { // straight back where it came from
      r.charge = 0;
      bolt(s, lead.x, lead.y - 1.2, f.x, f.y - 1.3, 16, 1.6); bolt(s, f.x, f.y - 1.3, lead.x, lead.y - 1, 22, 2.2);
      cue(s, "bat"); fling(lead, 1);
      for (const h of standing(r)) { h.slot = [h.home[0], h.home[1] - .7]; h.hand = false; }
    }
    if (t >= T.bolt + 20) camera(r, 16, 17.2, 2.2, .09);
    if (t >= T.fall) s.midgame.phase = "rescue_arrival";
  },
  rescue_hold(s, r, input) {
    const T = TIMES, t = r.t, f = r.farty;
    camera(r, 16, 16.1, 1.22, .05);
    if (t === 1) { act(r, "cast"); for (const h of standing(r)) { h.slot = [...h.home]; h.hand = true; } cue(s, "charge"); }
    if (t === T.dome) cue(s, "dome");
    if (t >= T.dome) r.dome = Math.min(1, r.dome + .05);
    if (t < T.volley) return;
    const over = r.held >= T.hold;
    if (!over) {
      r.prompt = { kind: "hold", down: input.hold, k: r.held / T.hold };
      r.held += input.hold ? 1 : .3; // it can't be lost; it only takes longer
      r.strain = clamp(r.strain + (input.hold ? .014 : -.007), .18, 1);
      if ((t - T.volley) % T.every === 0) volley(s, r, 4 + Math.floor(r.held / 90), input.hold);
      if (r.held >= T.hold) { r.over = t; r.prompt = null; r.strain = 1; volley(s, r, 16, true); cue(s, "volley"); }
      return;
    }
    r.strain = 1;
    if (t - r.over === 16) volley(s, r, 14, true);
    if (t - r.over >= T.finale) { for (const h of r.hoods) h.hand = false; s.midgame.phase = "rescue_shield"; }
  },
  rescue_gather(s, r, input) {
    const T = TIMES, t = r.t, f = r.farty;
    camera(r, 16, 16.9, 2, .06);
    if (t === 1) { act(r, "gather"); cue(s, "gather"); }
    r.dome = Math.max(0, r.dome - .035);
    r.charge = Math.min(1, t / 90);
    for (const h of standing(r)) h.slot = [h.home[0], h.home[1] - Math.min(1, t / 130)]; // they've noticed
    if (t < T.press) return;
    r.prompt = { kind: "press", k: r.charge, text: "send them back" };
    if (input.press || t >= T.gatherAuto) {
      r.prompt = null; r.charge = 0; act(r, "swing"); cue(s, "blast");
      r.waves.push({ kind: "front", x: f.x, y: f.y - 1.4, t: 0 });
      s.midgame.phase = "rescue_blast"; r.t = 0;
    }
  },
  rescue_blast(s, r, input) {
    const T = TIMES, t = r.t;
    const w = r.waves[0];
    if (t < 70) camera(r, 16, 12.6, 1, .1); else camera(r, 16, 13.8, 1.05, .05);
    r.hoods.forEach((h, i) => { if (w?.kind === "front" && Math.abs(h.x - 16) < 5.4 && h.y > w.y - .6) fling(h, i); });
    if (t < T.blast) return;
    if (t === T.blast) { // the flanks close in on where the middle used to be
      act(r, "gather"); cue(s, "charge");
      for (const h of standing(r)) { h.slot = [16 + (h.x - 16) * .72, Math.min(16, h.y + 1.2)]; h.hand = true; }
    }
    r.charge = Math.min(1, (t - T.blast) / 40);
    if (t < T.blast + 24) return;
    r.prompt = { kind: "press", k: r.charge, text: "and the rest of them" };
    if (input.press || t >= T.blast + T.sweepAuto) {
      r.prompt = null; r.charge = 0; act(r, "sweep"); cue(s, "sweep");
      for (const side of [-1, 1]) r.waves.push({ kind: "side", side, x: 16 + side * 9, y: 17.5, t: 0 });
      s.midgame.phase = "rescue_sweep"; r.t = 0;
    }
  },
  rescue_sweep(s, r) {
    const t = r.t;
    camera(r, 16, 12.9, 1, .06);
    for (const w of r.waves) if (w.kind === "side") r.hoods.forEach((h, i) => {
      if (Math.sign(h.x - 16 || 1) === w.side && Math.hypot(h.x - w.x, h.y - w.y) < 3.4) fling(h, i, -w.side);
    });
    if (t > 60) r.hoods.forEach((h, i) => fling(h, i)); // no stragglers
    // All but one. He's standing on the bridge, looking back.
    r.last = t > 70 ? { step: ease(t, 70, 108) } : null;
    if (t >= TIMES.sweep) { r.crowd = 0; s.midgame.phase = "rescue_seal"; r.t = 0; }
  },
  rescue_seal(s, r) {
    const T = TIMES, t = r.t, f = r.farty;
    if (t < T.shut) camera(r, 16, 11.5, .87, .035); // both of them in it, and the whole road between
    else if (t < T.home - 14) camera(r, 16, 7.6, 1.55, .07);
    else camera(r, 16, 17.7, 2.1, .045);
    if (t === T.cast) { act(r, "seal"); cue(s, "ribbon"); }
    r.ribbon = t > T.cast && t < T.medal + 24 ? ease(t, T.cast, T.grind) * (1 - ease(t, T.medal, T.medal + 24)) : 0;
    if (t === T.grind) cue(s, "grind");
    if (t > T.grind && t <= T.shut) { r.door = Math.pow((t - T.grind) / (T.shut - T.grind), 1.35); if (t % 11 === 0) cue(s, "rumble"); }
    if (t === T.shut) { r.door = 1; r.last = null; r.dust = 1; cue(s, "slam"); }
    if (t > T.shut) r.dust = Math.max(0, r.dust - .02);
    r.medal = t >= T.medal ? Math.max(0, 1 - (t - T.medal) / 70) : 0;
    if (t === T.medal) cue(s, "medal");
    if (t === T.dark) { r.torches = 0; cue(s, "dark"); }
    r.link = 1 - ease(t, ...T.link);
    if (t === T.home) act(r, "idle");
    f.sway = t > T.home + 30 && t < T.sit ? Math.sin((t - T.home) / 9) * .05 : 0;
    if (t === T.sit) { act(r, "sat"); cue(s, "sit"); }
    if (t >= T.sit) f.sat = Math.min(1, f.sat + .12);
    if (t >= T.jimUp) r.jim.down = Math.max(0, Math.min(16, r.jim.down) - 1);
    if (t >= T.melvinUp) r.melvin.down = Math.max(0, Math.min(16, r.melvin.down) - 1);
    if (t >= T.wake) s.midgame.phase = "rescue_wake";
  },
  rescue_end(s, r) {
    camera(r, 16.7, 19.3, 2.9, .03); // it is all right
    r.fade = ease(r.t, 80, TIMES.end - 20);
    if (r.t === TIMES.end) { s.midgame.phase = "rescue_over"; s.events.push({ type: "rescueOver" }); }
  },
  rescue_over() {}
};

function volley(s, r, n, held) {
  const f = r.farty, all = standing(r), size = domeSize(r);
  for (let i = 0; i < n && all.length; i++) {
    const h = all[(i * 7 + r.t) % all.length], a = Math.atan2(h.y - f.y, h.x - f.x);
    bolt(s, h.x, h.y - 1.2, f.x + Math.cos(a) * size * .95, f.y - .3 + Math.sin(a) * size * .8, 10 + i % 4, 1);
  }
  if (!held) r.strain = Math.max(.18, r.strain - .1);
  cue(s, held ? "hit" : "strain");
}
export const domeSize = r => r.dome * (2.9 + 1.2 * r.strain);

const PENDING = { rescue_arrival: "rescue_hold", rescue_shield: "rescue_gather", rescue_wake: "rescue_end" };
export const rescueScene = phase => PENDING[phase] ? phase : null;
export function finishRescueScene(s) {
  const next = PENDING[s.midgame.phase];
  if (!next) return false;
  s.midgame.phase = next; s.rescue.t = 0; return true;
}

export function stepRescue(s) {
  const r = s.rescue, p = s.player, phase = s.midgame.phase;
  // Jim's body stays put. His buttons belong to Farty for the moment.
  const input = { hold: !!p.blocking, press: !!p.attack };
  s.events = s.events.filter(e => !["swing", "spill", "splash", "dodge", "block"].includes(e.type));
  s.projectiles = []; s.hazards = []; s.fx = []; s.puddles = [];
  Object.assign(p, { attack: null, dodge: null, queuedAction: null, vx: 0, vy: 0, knockTicks: 0, guardBroken: 0, invuln: 30, hp: Math.max(1, p.hp), cooldowns: {} });
  if (PHASES[phase]) {
    r.t += 1; r.farty.at += 1; r.prompt = null;
    r.bolts = r.bolts.filter(b => ++b.t < b.life);
    for (const w of r.waves) { w.t += 1; if (w.kind === "front") w.y -= .2; else { w.x -= w.side * .115; w.y -= .098; } }
    r.waves = r.waves.filter(w => w.t < (w.kind === "front" ? 46 : 76));
    stepHoods(r);
    if (["rescue_fall", "rescue_hold", "rescue_gather"].includes(phase)) r.crowd = Math.min(1, r.crowd + .008); else r.crowd = Math.max(0, r.crowd - .03);
    PHASES[phase](s, r, input);
  }
  Object.assign(p, { x: r.jim.x, y: r.jim.y, prevX: r.jim.x, prevY: r.jim.y });
  const c = s.party[0]; if (c) Object.assign(c, { x: r.melvin.x, y: r.melvin.y, cooldown: 9, swing: 0, moving: false });
}

export function snapRescue(s) {
  const r = s.rescue;
  return r && { ...r, phase: s.midgame.phase, size: domeSize(r), tick: s.tick };
}
