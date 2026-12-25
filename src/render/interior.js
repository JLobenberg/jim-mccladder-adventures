// Shared 16 px grid for the cinematic pub, the dry tap and the village office.
export function paintInterior(ctx, type) {
  const inn = type !== "office",
    ink = "#251b1b",
    oak = "#744027",
    gold = "#db964b";
  const r = (x, y, w, h, c) => {
    ctx.fillStyle = c;
    ctx.fillRect(x, y, w, h);
  };
  function panel(x, y, w, h) {
    r(x, y, w, h, ink);
    r(x + 2, y + 2, w - 4, h - 5, oak);
    r(x + 3, y + 3, w - 6, h - 9, "#a65d31");
    r(x + 3, y + 3, w - 6, 2, gold);
    for (let i = 6; i < h - 6; i += 5) r(x + 4, y + i, w - 8, 1, "#854324");
    for (const a of [x + 4, x + w - 6]) r(a, y + 5, 2, 2, ink);
  }
  r(0, 0, 384, 256, ink);
  for (let j = 0; j < 24; j++)
    for (let i = 0; i < 8; i++) {
      const x = i * 56 - 27 * (j % 2),
        y = 44 + j * 9,
        seed = (i * 17 + j * 7) % 19;
      r(x, y, 55, 8, ["#71442f", "#784933", "#804f34"][seed % 3]);
      r(x, y, 55, 1, "#945f3c");
      r(x + seed, y + 4, 17, 1, "#633928");
      r(x + 2, y + 3, 1, 1, ink);
    }
  r(0, 0, 384, 55, "#432622");
  for (const x of [38, 145, 253]) {
    panel(x, 3, 93, 47);
    for (const y of [10, 27]) {
      r(x + 6, y, 81, 14, ink);
      for (let i = 0; i < 10; i++) {
        const a = x + 9 + i * 8,
          b = y + 2 + ((i * 5 + y) % 4);
        if (inn && type !== "opening" && i % 4) continue;
        const color = ["#567554", "#b47639", "#984535", "#347170"][(i + y) % 4];
        r(a, b, inn ? 5 : 7, y + 14 - b, color);
        r(a + 1, b - (inn ? 3 : 0), 2, 3, color);
        r(a + 1, b + 3, inn ? 3 : 5, 2, "#e9b965");
      }
    }
  }
  for (const x of [14, 129, 239, 345]) {
    panel(x, 0, 24, 61);
    r(x + 4, 27, 16, 21, ink);
    r(x + 7, 29, 10, 14, "#ed8333");
    r(x + 10, 30, 4, 11, "#fff2a0");
    const glow = ctx.createRadialGradient(x + 12, 36, 2, x + 12, 36, 53);
    glow.addColorStop(0, "#ffad3f88");
    glow.addColorStop(1, "#ffb24200");
    r(x - 42, 0, 107, 90, glow);
  }
  for (const x of [0, 352]) panel(x, 0, 32, 256);
  for (const x of [0, 224]) panel(x, 224, 160, 32);
  const carpet = inn ? "#953835" : "#21645d";
  r(135, 117, 114, 99, ink);
  r(137, 119, 110, 95, carpet);
  r(141, 123, 102, 87, gold);
  r(143, 125, 98, 83, carpet);
  for (const x of [149, 235])
    for (let y = 130; y < 210; y += 10) {
      r(x - 2, y, 5, 1, gold);
      r(x, y - 2, 1, 5, gold);
    }
  for (let y = 225; y < 256; y += 7) r(160, y, 64, 5, "#c08548");
  if (inn) {
    panel(104, 94, 176, 19);
    for (const x of [56, 280]) panel(x, 148, 48, 25);
    for (const x of [118, 252, 72, 295]) {
      const y = x === 72 || x === 295 ? 154 : 97;
      r(x, y, 9, 8, ink);
      r(x + 1, y - 1, 6, 8, "#c28e58");
      r(x + 1, y - 1, 6, 2, "#eee1b5");
    }
  } else {
    panel(144, 94, 96, 19);
    for (const x of [152, 162, 175, 197, 218]) {
      const y = 91 + (x % 5);
      r(x, y, 13, 12, ink);
      r(x, y, 12, 10, "#ffdf98");
      for (let i = 2; i < 9; i += 3) r(x + 2, y + i, 5 + (i % 4), 1, oak);
    }
  }
}
