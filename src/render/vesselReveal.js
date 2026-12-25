// Native 384×216 overlay. The actual meadow is visible between the stones.
const clamp = x => Math.max(0, Math.min(x, 1));
const ease = x => clamp(x) ** 2 * (3 - 2 * clamp(x));
export function drawSeal(ctx, t) {
  const gap = Math.round(198 * ease((t - 1.1) / 1.45));
  const lit = t > .65;
  ctx.clearRect(0, 0, 384, 216);
  function rect(x, y, w, h, color) {
    ctx.fillStyle = color;
    ctx.fillRect(x, y, w, h);
  }
  for (const side of [-1, 1]) {
    ctx.save();
    ctx.translate(192 + side * gap, 108);
    ctx.scale(side, 1);
    rect(0, -108, 192, 216, "#111924");
    for (let j = -4; j < 4; j++) {
      for (let i = 0; i < 4; i++) {
        const x = 2 + i * 62 - (i && j % 2 ? 30 : 0), y = 30 * j;
        const w = !i && j % 2 ? 30 : 60;
        rect(x, y, w, 28, "#374149");
        rect(x, y, w, 2, "#566260");
        rect(x + 2, y + 24, w - 2, 4, "#252c38");
        rect(x + 5, y + 4, 8 + 3 * i, 2, "#424f55");
      }
    }
    const glow = lit ? "#78ffe3" : "#805128";
    rect(2, -108, 2, 216, glow);
    for (let y = -42; y < 42; y += 2) {
      const r = Math.round(Math.sqrt(42 ** 2 - (y + 1) ** 2));
      rect(0, y, r, 2, "#0c1d27");
      rect(r - 5, y, 4, 2, "#b97533");
      if (r > 14) rect(r - 11, y, 2, 2, glow);
    }
    rect(0, -15, 7, 15, glow);
    rect(0, -6, 12, 7, glow);
    rect(0, -1, 16, 20, glow);
    rect(0, 3, 12, 12, "#126358");
    rect(0, -20 + Math.round(28 * (ease(t / .65) - 1)), 10, 6, "#ffcf6a");
    ctx.restore();
  }
  rect(0, 0, 384, 216, "rgba(255,239,172," + (.55 * Math.max(0, 1 - Math.abs(t - 1.55) / .85)) + ")");
}
