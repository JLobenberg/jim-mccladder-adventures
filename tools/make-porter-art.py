#!/usr/bin/env python3
"""Placeholder art for Claude Dungeon 3, derived from approved sheets. Needs Pillow.

  porter.png       the Malt Shieldman sheet in a porter's uniform, carrying a door for a shield
  porter-rest.png  the same man once he has put it down

Redraw either at the same size and grid (32 x 40 cells; rows south, north, west, east;
idle, four steps, windup, strike, stumble) and it drops straight in.
"""
from pathlib import Path
from PIL import Image

ROOT = Path(__file__).resolve().parent.parent / "assets"
OUT = ROOT / "temporary-house"
W, H = 32, 40
hexed = lambda s: tuple(int(s[i:i + 2], 16) for i in (0, 2, 4)) + (255,)
INK = hexed("211922")
SHIELD = {hexed(c) for c in ("21878a", "17535a")}
RIM = {hexed(c) for c in ("ffdb60", "f49b32", "fff0c3")}
CLOTH = {"d53928": "3f5c8f", "8c2730": "27395f", "d36122": "5b7bb0"}
CAP = {"dbc2ab": "e0b04a", "9e7e82": "31466f", "605061": "24324f"}
GREY = {"994321": "8f8a93", "d36122": "c9c4c9"}
swap = lambda table: {hexed(a): hexed(b) for a, b in table.items()}
CLOTH, CAP, GREY = swap(CLOTH), swap(CAP), swap(GREY)


def door(cell, box, side):
    """A four-panel door with a brass 1 on it, stood where the shield was."""
    l, t, r, b = box
    w, h = (8, 27) if side else (15, 28)
    x = max(0, min(W - w, (l + r + 1 - w) // 2))
    y = max(1, min(H - 1 - h, (t + b + 1 - h) // 2))
    # Whatever is left of the shield's rim goes: the far side into thin air, the near side into shadow.
    outward = -1 if l + r < W else 1
    for Y in range(max(0, t - 4), H):
        for X in range(max(0, l - 5), min(W, r + 6)):
            if x <= X < x + w:
                if Y >= y + h and cell.getpixel((X, Y)) in RIM:
                    cell.putpixel((X, Y), INK)
            elif (X < x) == (outward < 0):
                cell.putpixel((X, Y), (0, 0, 0, 0))
            elif cell.getpixel((X, Y)) in RIM:
                cell.putpixel((X, Y), INK)
    put = lambda X, Y, c: cell.putpixel((X, Y), hexed(c) if isinstance(c, str) else c)
    for j in range(h):
        for i in range(w):
            edge = i in (0, w - 1) or j in (0, h - 1)
            put(x + i, y + j, INK if edge else "a9683a" if i == 1 or j == 1 else "7d4a2a")
    panels = [(2, 3, w - 5, 9), (2, 15, w - 5, 9)] if side else [(2, 3, 5, 9), (8, 3, 5, 9), (2, 15, 5, 9), (8, 15, 5, 9)]
    for px, py, pw, ph in panels:
        for j in range(ph):
            for i in range(pw):
                put(x + px + i, y + py + j, "4f2d1c" if j == 0 or i == 0 else "935a33" if j == ph - 1 or i == pw - 1 else "693c22")
    if side:
        put(x + w - 3, y + 13, "ffdb60")
        return
    for j in range(5):
        put(x + 7, y + 5 + j, "ffdb60")
    put(x + 6, y + 6, "ffdb60")
    for i in range(3):
        put(x + 6 + i, y + 10, "ffdb60")
    put(x + 12, y + 13, "ffdb60"); put(x + 12, y + 14, "c98f2c")


def dress(cell):
    light = [sum(cell.getpixel((x, y)) == hexed("dbc2ab") for x in range(W)) for y in range(H)]
    brim = light.index(max(light))
    out = cell.copy()
    for y in range(H):
        for x in range(W):
            p = cell.getpixel((x, y))
            if y <= brim + 1 and p in CAP:
                out.putpixel((x, y), CAP[p] if p != hexed("dbc2ab") or y >= brim else hexed("4a6496"))
            elif brim < y < brim + 11 and p in GREY:
                out.putpixel((x, y), GREY[p])
            elif brim < y < brim + 14 and p == hexed("605061"):
                out.putpixel((x, y), hexed("a7a2ab"))
            elif p in CLOTH:
                out.putpixel((x, y), CLOTH[p])
    return out


def paint_front(cell):
    """The shield hid his face and buttons, so those are drawn in."""
    def fill(x, y, w, h, c):
        for j in range(h):
            for i in range(w):
                cell.putpixel((x + i, y + j), hexed(c))
    fill(11, 17, 12, 5, "ffc58b"); fill(11, 21, 12, 1, "ef986d")
    fill(12, 17, 3, 1, "a7a2ab"); fill(19, 17, 3, 1, "a7a2ab")
    fill(13, 19, 1, 1, "211922"); fill(20, 19, 1, 1, "211922")
    fill(16, 19, 2, 2, "ef986d")
    fill(12, 21, 10, 3, "c9c4c9"); fill(13, 24, 8, 1, "8f8a93"); fill(16, 21, 2, 1, "8f8a93")
    fill(12, 25, 10, 3, "3f5c8f"); fill(11, 28, 12, 2, "482934"); fill(16, 28, 2, 2, "ffdb60")
    fill(12, 30, 10, 3, "3f5c8f"); fill(13, 33, 8, 1, "27395f")
    fill(16, 26, 1, 1, "ffdb60"); fill(16, 31, 1, 1, "ffdb60")


def main():
    OUT.mkdir(exist_ok=True)
    source = Image.open(ROOT / "sprites/malt/shield.png").convert("RGBA")
    sheet = Image.new("RGBA", source.size)
    for row in range(4):
        for col in range(8):
            at = (col * W, row * H)
            raw = source.crop((*at, at[0] + W, at[1] + H))
            teal = [(x, y) for y in range(H) for x in range(W) if raw.getpixel((x, y)) in SHIELD]
            cell = dress(raw)
            if teal:
                xs, ys = zip(*teal)
                door(cell, (min(xs), min(ys), max(xs), max(ys)), row > 1)
            sheet.paste(cell, at)
            if row == 0 and col == 0:
                # The half the shield never covers, turned round to make the other one.
                rest, mid = dress(raw), 17
                for y in range(H):
                    for x in range(mid):
                        far = 2 * mid - 1 - x
                        rest.putpixel((x, y), rest.getpixel((far, y)) if far < W else (0, 0, 0, 0))
                paint_front(rest)
                rest.save(OUT / "porter-rest.png")
    sheet.save(OUT / "porter.png")


if __name__ == "__main__":
    main()
