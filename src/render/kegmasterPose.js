// Which existing keg-lobber frame says what he is doing. Rows are south, north, west, east.
export function kegmasterPose(b, row, walk, tick) {
  const grab = (sheet, col, r = row) => ({ sheet, col, row: r });
  if (b.over) return { sheet: "defeated", col: 0, row: 0 };
  if (b.open) return b.why === "winded" ? grab("throw", 4 + Math.floor(tick / 16) % 2) : { sheet: "hurt", col: Math.floor(b.open / 10) % 2 ? row : 0, row: 0 };
  if (b.roar) return { col: Math.floor(tick / 5) % 5, row: 0 };
  if (b.swat) return grab("throw", 3);
  if (!b.move) return { col: walk, row };
  const wind = b.part === "windup";
  if (b.move.startsWith("rush")) return grab("throw", 4 + Math.floor(tick / (wind ? 10 : 4)) % 2);
  if (b.move === "leap") return grab("throw", wind ? 4 : 1);
  if (b.move === "stoke") return grab("throw", wind ? 5 : 3);
  if (wind) return grab("throw", b.progress > .55 ? 1 : 0);
  return grab("throw", b.t < 8 && b.part === "active" ? 2 : 3);
}
export function kegmasterTint(b, tick) {
  if (b.open) return Math.floor(tick / 6) % 2 ? 0xffffff : 0xc9fff2;
  if (b.roar) return 0xffb39a;
  if (b.part === "windup") return b.locked ? 0xfff2a8 : 0xffdf80;
  if (b.move?.startsWith("rush")) return 0xff8a70;
  return 0xffffff;
}
