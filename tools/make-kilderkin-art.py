#!/usr/bin/env python3
"""Placeholder art for Kilderkin (Claude Town 1), built from the approved palette and Trade Town's modules.

Run from the repo root: python3 tools/make-kilderkin-art.py
Every file lands in assets/kilderkin/ and can be redrawn by the art side at the same size.
Buildings come in pairs: name.png for day and name-lit.png with the lamps on.
"""
import math, os, random
from PIL import Image

OUT = "assets/kilderkin/"
MOD = "assets/trade-town/modules/"
INK, DARK, WOOD, TIMBER = "#30211e", "#39241c", "#563527", "#865432"
STONE, STONE_L, STONE_D, MORTAR = "#969181", "#a4a397", "#70766b", "#666b62"
SLATE, SLATE_L, SLATE_D = "#4c5b61", "#62737a", "#35434a"
PLASTER, CREAM, GOLD, AMBER, HONEY = "#dbcfb2", "#f4e6c5", "#e8bd54", "#d49a53", "#a36e28"
GLASS, GLASS_L, LIT, LIT_L = "#3b4d57", "#7f959b", "#e8a83e", "#ffe39a"
os.makedirs(OUT, exist_ok=True)

def rgb(c, a=255): return tuple(int(c[i:i + 2], 16) for i in (1, 3, 5)) + (a,)
def mix(a, b, t): return "#%02x%02x%02x" % tuple(round(x + (y - x) * t) for x, y in zip(rgb(a)[:3], rgb(b)[:3]))
class Art:
    def __init__(s, w, h): s.im = Image.new("RGBA", (w, h)); s.w, s.h = w, h
    def box(s, x, y, w, h, c):
        x, y, w, h = map(int, (x, y, w, h))
        if w > 0 and h > 0: s.im.paste(rgb(c), (max(0, x), max(0, y), min(s.w, x + w), min(s.h, y + h)))
    def px(s, x, y, c):
        if 0 <= x < s.w and 0 <= y < s.h: s.im.putpixel((int(x), int(y)), rgb(c))
    def frame(s, x, y, w, h, line, fill): s.box(x, y, w, h, line); s.box(x + 1, y + 1, w - 2, h - 2, fill)
    def tile(s, name, x, y, w, h):
        t = Image.open(MOD + name + ".png").convert("RGBA")
        for j in range(int(y), int(y + h)):
            for i in range(int(x), int(x + w)):
                if 0 <= i < s.w and 0 <= j < s.h: s.im.putpixel((i, j), t.getpixel(((i - int(x)) % 16, (j - int(y)) % 16)))
    def paste(s, path, x, y):
        t = Image.open(path).convert("RGBA"); s.im.alpha_composite(t, (int(x), int(y)))
    def disc(s, cx, cy, r, c, ry=None):
        ry = ry or r
        for j in range(-ry, ry + 1):
            w = int(math.sqrt(max(0, 1 - (j / (ry + .4)) ** 2)) * (r + .4)); s.box(cx - w, cy + j, 2 * w + 1, 1, c)
    def outline(s, c=INK):
        src = s.im.copy()
        for y in range(s.h):
            for x in range(s.w):
                if src.getpixel((x, y))[3]: continue
                if any(0 <= x + i < s.w and 0 <= y + j < s.h and src.getpixel((x + i, y + j))[3] for i, j in ((1, 0), (-1, 0), (0, 1), (0, -1))): s.im.putpixel((x, y), rgb(c))
    def save(s, name): s.im.save(OUT + name + ".png")

def chimney(a, x, y, h=18, w=10):
    a.box(x, y, w, h, INK); a.box(x + 1, y + 1, w - 2, h - 1, STONE_D); a.box(x + 1, y + 1, 3, h - 1, STONE_L); a.box(x - 1, y, w + 2, 4, INK); a.box(x, y + 1, w, 2, STONE)
    for j in range(6, h, 5): a.box(x + 1, y + j, w - 2, 1, MORTAR)
    a.box(x + 2, y - 4, 3, 5, INK); a.box(x + 6, y - 4, 3, 5, INK); a.box(x + 3, y - 3, 1, 4, "#a34b24"); a.box(x + 7, y - 3, 1, 4, "#a34b24")
def sash(a, x, y, w, h, lit, trim=CREAM):
    a.box(x - 1, y - 1, w + 2, h + 2, INK); a.box(x, y, w, h, trim); a.box(x + 1, y + 1, w - 2, h - 2, LIT if lit else GLASS)
    a.box(x + 1, y + 1, w - 2, 3, LIT_L if lit else GLASS_L); a.box(x + w // 2, y, 1, h, trim); a.box(x, y + h // 2, w, 1, trim)
    a.box(x - 2, y + h, w + 4, 2, STONE_L); a.box(x - 2, y + h + 2, w + 4, 1, MORTAR)
def door(a, x, y, w, h, c, lit):
    a.box(x - 1, y - 1, w + 2, h + 1, INK); a.box(x, y, w, h, c); a.box(x, y, 1, h, mix(c, "#ffffff", .3)); a.box(x + w - 2, y, 2, h, mix(c, "#000000", .3))
    a.box(x + 1, y + 1, w - 2, 4, LIT_L if lit else GLASS_L); a.box(x + w // 2, y + 1, 1, 4, INK)
    for j in (7, 14):
        if y + j + 5 < y + h: a.box(x + 2, y + j, w - 5, 5, mix(c, "#000000", .22))
    a.box(x + w - 4, y + 12, 1, 2, GOLD); a.box(x - 2, y + h - 1, w + 4, 2, STONE_L)
def wall(a, x, y, w, h, c, seed=1):
    a.box(x, y, w, h, c); a.box(x, y, 2, h, mix(c, "#ffffff", .22)); a.box(x + w - 3, y, 3, h, mix(c, "#000000", .16)); a.box(x, y, w, 2, mix(c, "#000000", .24))
    r = random.Random(seed)
    for _ in range(w * h // 160):
        i, j = r.randrange(x + 2, x + w - 5), r.randrange(y + 3, y + h - 2); a.box(i, j, r.choice((2, 3)), 1, mix(c, r.choice(("#000000", "#ffffff")), .1))
def roof(a, y, h, kind="roof-slate-16", x=0, w=None):
    w = w or a.w; a.tile(kind, x, y, w, h); a.box(x, y, w, 1, INK); a.box(x, y + 1, w, 2, SLATE_L if "slate" in kind else AMBER)
    a.box(x, y + h - 2, w, 2, INK); a.box(x, y + h - 3, w, 1, SLATE_D if "slate" in kind else "#6d3324")

# ---- The terrace: four-tile fronts that share their side walls ----------------
def terrace(name, paint, front, dr, sign=None, flip=False, plain=False):
    for lit in (False, True):
        a = Art(64, 112)
        roof(a, 14, 30); chimney(a, 6 if flip else 48, 6, 20)
        wall(a, 0, 44, 64, 68, paint, name)
        a.box(0, 44, 1, 68, INK); a.box(63, 44, 1, 68, INK); a.box(1, 66, 62, 1, mix(paint, "#000000", .14))
        for x in (9, 27, 45): sash(a, x, 48, 10, 15, lit and x != (9 if flip else 45))
        if plain:
            sash(a, 9 if not flip else 43, 80, 12, 17, lit); door(a, 42 if not flip else 10, 80, 12, 30, dr, lit); a.box(26, 78, 12, 20, mix(paint, "#ffffff", .08)); sash(a, 27, 80, 10, 17, lit)
        else:
            a.box(1, 72, 62, 40, INK); a.box(2, 73, 60, 38, front); a.box(2, 73, 60, 1, mix(front, "#ffffff", .35))
            a.box(3, 75, 58, 8, mix(front, "#000000", .35)); a.box(4, 76, 56, 1, GOLD); a.box(4, 81, 56, 1, HONEY)
            dx = 42 if not flip else 10
            door(a, dx, 86, 12, 25, dr, lit)
            wx = 5 if not flip else 27
            a.box(wx, 86, 32, 17, INK); a.box(wx + 1, 87, 30, 15, LIT if lit else GLASS); a.box(wx + 1, 87, 30, 3, LIT_L if lit else GLASS_L)
            for i in (10, 20): a.box(wx + i, 87, 1, 15, CREAM)
            goods = {"provisions": ["#d7b978", "#b5532b", "#6c9d59"], "fittings": ["#a4a397", "#d78a38", "#70766b"], "bakery": ["#d49a53", "#edc178", "#c5803d"], "books": ["#8b3f50", "#4c5b61", "#6c9d59"]}.get(sign, [CREAM])
            for i in range(7): a.disc(wx + 4 + i * 4, 99, 1, goods[i % len(goods)]); a.box(wx + 3 + i * 4, 101, 4, 1, WOOD)
            a.box(wx, 104, 32, 6, mix(front, "#000000", .2)); a.box(wx + 2, 105, 28, 1, mix(front, "#ffffff", .2))
        a.box(0, 110, 64, 2, STONE_D); a.box(0, 110, 64, 1, STONE_L); a.box(0, 111, 64, 1, INK)
        a.save(name + ("-lit" if lit else ""))
terrace("terrace-teal", "#5f8f8a", "#2d5a57", "#8b3f50", "provisions")
terrace("terrace-cream", PLASTER, None, "#315c38", plain=True)
terrace("terrace-rose", "#c08a80", None, "#35434a", plain=True, flip=True)
terrace("terrace-ochre", "#d2a04e", "#7a3324", "#315c38", "bakery", flip=True)
terrace("terrace-navy", "#5b6f8f", "#35434a", "#a34b24", "fittings", flip=True)
terrace("terrace-sage", "#8ba37a", None, "#8b3f50", plain=True)

def pub():
    for lit in (False, True):
        a = Art(128, 128); green, deep = "#24483a", "#16302a"
        roof(a, 16, 38); chimney(a, 8, 6, 22); chimney(a, 108, 6, 22)
        for x in (40, 76): # dormers
            a.box(x - 3, 28, 20, 24, INK); a.box(x - 2, 33, 18, 18, PLASTER); sash(a, x + 1, 36, 11, 12, lit); a.box(x - 5, 28, 24, 5, INK); a.box(x - 4, 29, 22, 3, SLATE_L)
        wall(a, 0, 54, 128, 74, PLASTER, "pub"); a.box(0, 54, 1, 74, INK); a.box(127, 54, 1, 74, INK)
        for i, x in enumerate((8, 28, 88, 108)): sash(a, x, 60, 12, 16, lit and i != 3)
        # clock-sized painted roundel: one small cask, the town's own mark
        a.disc(64, 68, 9, INK); a.disc(64, 68, 8, GOLD); a.disc(64, 68, 6, deep); a.disc(64, 68, 3, AMBER, 4); a.box(61, 66, 7, 1, DARK); a.box(61, 70, 7, 1, DARK)
        a.box(1, 82, 126, 46, INK); a.box(2, 83, 124, 44, green); a.box(2, 83, 124, 1, "#4d7a64")
        a.box(4, 85, 120, 10, deep); a.box(5, 86, 118, 1, GOLD); a.box(5, 93, 118, 1, HONEY)
        for x in range(12, 118, 6): a.box(x, 88 + (x // 6) % 2, 3, 4, GOLD); a.box(x + 1, 89 + (x // 6) % 2, 1, 2, deep)
        for x in (7, 34, 79, 106):
            a.box(x, 98, 17 if x in (7, 106) else 16, 18, INK); a.box(x + 1, 99, 14, 16, LIT if lit else GLASS); a.box(x + 1, 99, 14, 3, LIT_L if lit else GLASS_L); a.box(x + 8, 99, 1, 16, CREAM); a.box(x, 107, 16, 1, CREAM)
            a.box(x + 2, 111, 4, 3, "#a34b24" if x < 60 else "#6c9d59"); a.box(x + 10, 111, 4, 3, GOLD); a.box(x, 118, 16, 7, deep)
        a.box(53, 96, 23, 31, INK); door(a, 55, 98, 9, 28, "#8b2f2a", lit); door(a, 65, 98, 9, 28, "#8b2f2a", lit)
        for x in (28, 99): # a lantern each side
            a.box(x, 96, 1, 4, INK); a.frame(x - 2, 99, 6, 8, INK, LIT_L if lit else HONEY); a.box(x - 1, 101, 4, 4, LIT if lit else TIMBER)
        a.box(0, 126, 128, 2, STONE_D); a.box(0, 126, 128, 1, STONE_L); a.box(0, 127, 128, 1, INK)
        a.save("pub" + ("-lit" if lit else ""))
pub()

def stones(a, x, y, w, h, seed, base=STONE):
    r = random.Random(seed); a.box(x, y, w, h, MORTAR); j = 0
    while j < h:
        i = -r.randrange(6)
        while i < w:
            n = r.randrange(6, 11); c = r.choice((base, STONE_L, STONE_D, "#7d8780", base)); L = max(0, i)
            ww, hh = min(w - L, n - 1 - (L - i)), min(4, h - j)
            if ww > 0: a.box(x + L, y + j, ww, hh, c); a.box(x + L, y + j, ww, 1, mix(c, "#ffffff", .22))
            i += n
        j += 5
def tower():
    for lit in (False, True):
        a = Art(56, 176)
        half = lambda y: 14 + (y - 40) * 7 / 134
        s = Art(56, 176); stones(s, 0, 40, 56, 134, "tower")
        for y in range(40, 174):
            k = int(half(y))
            for x in range(28 - k, 28 + k):
                t = (x - 28) / k; c = s.im.getpixel((x, y)); d = -.16 if t < -.55 else .12 if t > .2 else 0; d = .34 if t > .62 else d
                a.im.putpixel((x, y), rgb(mix("#%02x%02x%02x" % c[:3], "#ffffff" if d < 0 else "#1b2030", abs(d))))
        for y in range(8, 42): # conical cap
            k = int((y - 6) * 17 / 35)
            for x in range(28 - k, 28 + k + 1): a.px(x, y, SLATE_D if x > 28 + k * .35 else SLATE_L if x < 28 - k * .4 else SLATE)
            if y % 5 == 0: a.box(28 - k, y, 2 * k + 1, 1, SLATE_D)
        a.box(27, 1, 3, 8, GOLD); a.box(25, 3, 7, 2, GOLD)
        for x in (18, 32): a.box(x, 48, 8, 17, INK); a.box(x + 1, 50, 6, 14, LIT if lit else "#1b2030"); a.box(x + 2, 48, 4, 2, "#1b2030")
        a.box(24, 52, 9, 8, HONEY); a.box(25, 51, 7, 2, GOLD); a.box(23, 59, 11, 2, GOLD)
        for x, y in ((31, 84), (24, 108), (32, 128)): a.box(x, y, 4, 9, INK); a.box(x + 1, y + 1, 2, 7, LIT if lit else "#1b2030")
        for y in (68, 100): a.box(28 - int(half(y)), y, 2 * int(half(y)), 3, STONE_L); a.box(28 - int(half(y)), y + 3, 2 * int(half(y)), 1, MORTAR)
        a.disc(28, 151, 9, INK); a.box(19, 151, 19, 23, INK); a.disc(28, 151, 7, STONE_L); a.box(21, 151, 15, 23, STONE_L); a.disc(28, 152, 5, WOOD); a.box(23, 152, 11, 22, WOOD)
        for x in (25, 28, 31): a.box(x, 149, 1, 25, DARK)
        a.box(31, 162, 2, 2, GOLD); a.outline(); a.save("round-tower" + ("-lit" if lit else ""))
tower()

def mill():
    for lit in (False, True):
        a = Art(96, 128)
        stones(a, 2, 58, 92, 68, "mill"); a.box(2, 58, 2, 68, STONE_L); a.box(90, 58, 4, 68, STONE_D)
        for y in range(12, 60):
            k = 8 - (y - 12) // 6
            if k > 0: a.tile("roof-slate-16", k, y, 96 - 2 * k, 1)
        t = Art(96, 128); t.tile("roof-slate-16", 0, 12, 96, 48)
        for y in range(12, 60):
            k = max(0, 8 - (y - 12) // 6)
            for x in range(k, 96 - k): a.im.putpixel((x, y), t.im.getpixel((x, y)) if x < 74 + (y - 12) // 5 else rgb(mix("#%02x%02x%02x" % t.im.getpixel((x, y))[:3], "#1b2030", .35)))
        a.box(0, 57, 96, 3, INK); a.box(8, 12, 80, 2, SLATE_L)
        a.box(37, 26, 24, 34, INK); a.box(38, 34, 22, 26, TIMBER); a.box(34, 26, 30, 7, INK); a.box(35, 27, 28, 4, SLATE_L); a.frame(42, 38, 14, 20, INK, WOOD); a.box(48, 38, 1, 20, INK)
        a.box(47, 20, 4, 12, INK); a.box(48, 21, 2, 12, TIMBER); a.box(48, 33, 1, 22, "#d9c08a") # hoist and rope
        for x in (11, 71): sash(a, x, 70, 12, 14, lit)
        sash(a, 11, 98, 12, 15, lit); door(a, 40, 94, 17, 32, "#315c38", lit); sash(a, 71, 98, 12, 15, lit)
        for x, y in ((5, 118), (86, 112), (88, 118), (64, 121)): a.box(x, y, 4, 3, "#527f48"); a.box(x + 1, y - 1, 2, 1, "#7bad68")
        chimney(a, 78, 4, 18); a.box(0, 126, 96, 1, STONE_L); a.outline(); a.save("mill" + ("-lit" if lit else ""))
mill()

def forge():
    for lit in (False, True):
        a = Art(96, 96)
        stones(a, 2, 44, 92, 50, "forge"); roof(a, 14, 32, "roof-terracotta-16"); chimney(a, 66, 2, 26, 16)
        a.box(8, 54, 48, 40, INK); a.box(10, 56, 44, 38, "#241c21"); a.box(8, 52, 48, 4, WOOD); a.box(8, 52, 48, 1, TIMBER)
        a.box(28, 68, 24, 24, STONE_D); a.box(28, 66, 24, 3, STONE_L); a.disc(40, 65, 7, "#a34b24", 4); a.disc(40, 64, 5, "#e8812e", 3); a.disc(39, 63, 3, LIT_L, 2)
        a.box(14, 80, 11, 4, "#59606c"); a.box(12, 80, 4, 2, "#93a2ac"); a.box(17, 84, 5, 4, "#454755"); a.box(14, 88, 11, 6, WOOD)
        sash(a, 68, 60, 14, 14, lit); a.box(64, 80, 24, 3, WOOD)
        for x in (66, 74, 82): a.box(x, 83, 1, 3, INK); a.box(x - 1, 86, 4, 5, "#93a2ac"); a.box(x, 87, 2, 4, STONE_D)
        a.box(0, 94, 96, 1, STONE_L); a.box(0, 95, 96, 1, INK); a.save("forge" + ("-lit" if lit else ""))
forge()

def boathouse():
    for lit in (False, True):
        a = Art(112, 104)
        for i in range(0, 112, 6):
            c = random.Random(i).choice(("#5b6f7a", "#64798a", "#566a75")); a.box(i, 48, 6, 54, c); a.box(i, 48, 1, 54, mix(c, "#ffffff", .2)); a.box(i + 5, 48, 1, 54, SLATE_D)
        roof(a, 16, 34, "roof-ochre-16"); a.box(0, 48, 1, 56, INK); a.box(111, 48, 1, 56, INK)
        a.box(10, 60, 46, 42, INK); a.box(12, 62, 42, 40, "#241c21"); a.box(12, 84, 42, 3, TIMBER) # open bay, a hull on trestles
        for j in range(9): a.box(16 + j, 74 + j, 34 - 2 * j, 1, "#a34b24" if j < 2 else "#7a3324" if j % 3 else DARK)
        a.box(20, 87, 3, 15, WOOD); a.box(43, 87, 3, 15, WOOD)
        door(a, 66, 74, 13, 28, "#7a3324", lit); sash(a, 88, 72, 14, 15, lit); a.disc(94, 54, 4, CREAM); a.disc(94, 54, 2, "#5b6f7a"); a.box(90, 53, 2, 3, "#a34b24"); a.box(97, 53, 2, 3, "#a34b24")
        a.box(0, 102, 112, 1, STONE_L); a.box(0, 103, 112, 1, INK); a.save("boathouse" + ("-lit" if lit else ""))
boathouse()

# ---- Street furniture --------------------------------------------------------
def great_cask():
    a = Art(80, 80)
    a.disc(40, 68, 38, INK, 11); a.disc(40, 66, 37, STONE_L, 10); a.disc(40, 67, 35, STONE_D, 9); a.disc(40, 66, 32, "#3e6770", 7); a.disc(36, 65, 20, "#5b8b90", 3)
    a.box(24, 46, 32, 20, INK); a.box(25, 47, 30, 18, STONE); a.box(25, 47, 30, 2, STONE_L); a.box(25, 56, 30, 1, MORTAR)
    for x, y, h in ((33, 47, 9), (45, 47, 9), (28, 57, 8), (39, 57, 8), (50, 57, 8)): a.box(x, y, 1, h, MORTAR)
    for y in range(4, 47): # the barrel, standing up
        k = int(17 + 5 * math.sin((y - 4) / 42 * math.pi)); a.box(40 - k - 1, y, 2 * k + 3, 1, INK)
        for x in range(40 - k, 40 + k + 1):
            t = (x - 40) / k; c = "#b06a35" if t < -.5 else "#8a5230" if t < .35 else "#613f30"
            if int((t + 1) * 5.5) != int(((x - 41) / k + 1) * 5.5): c = DARK
            a.px(x, y, c)
    for y in (10, 38, 24):
        k = int(17 + 5 * math.sin((y - 4) / 42 * math.pi)); a.box(40 - k - 1, y, 2 * k + 3, 5, INK); a.box(40 - k, y + 1, 2 * k + 1, 3, "#d78a38"); a.box(40 - k, y + 1, k, 1, SHINE := "#ffe09a")
    a.disc(40, 4, 16, INK, 3); a.disc(40, 4, 15, "#a9683a", 2)
    a.box(37, 29, 7, 6, INK); a.box(38, 30, 5, 4, GOLD); a.box(38, 34, 5, 6, INK); a.box(39, 34, 3, 5, GOLD); a.box(35, 27, 11, 3, INK); a.box(36, 28, 9, 1, "#ffe09a")
    a.box(39, 40, 3, 24, "#e8bd54"); a.box(40, 40, 1, 24, "#fff3c0"); a.disc(40, 65, 6, CREAM, 2)
    a.save("great-cask")
great_cask()
def lamp(lit):
    a = Art(16, 48); a.box(6, 14, 4, 33, INK); a.box(7, 14, 1, 32, "#59606c"); a.box(8, 14, 1, 32, "#35434a"); a.box(4, 43, 8, 4, INK); a.box(5, 44, 6, 2, "#59606c"); a.box(3, 14, 10, 2, INK)
    a.box(3, 3, 10, 12, INK); a.box(4, 5, 8, 9, LIT if lit else "#4c5b61"); a.box(5, 6, 3, 7, LIT_L if lit else "#7f959b"); a.box(8, 5, 1, 9, INK); a.box(5, 1, 6, 3, INK); a.box(7, 0, 2, 1, INK); a.save("lamp" + ("-lit" if lit else ""))
lamp(False); lamp(True)
def bench():
    a = Art(32, 20); a.box(2, 2, 28, 5, INK); a.box(3, 3, 26, 3, "#a9683a"); a.box(3, 3, 26, 1, "#c58447"); a.box(1, 9, 30, 6, INK); a.box(2, 10, 28, 3, "#a9683a"); a.box(2, 10, 28, 1, "#d49a53")
    for x in (3, 26): a.box(x, 6, 3, 13, INK); a.box(x + 1, 7, 1, 11, "#59606c")
    a.save("bench")
bench()
def quay_things():
    a = Art(16, 20); a.box(4, 3, 8, 16, INK); a.box(5, 4, 6, 14, TIMBER); a.box(5, 4, 2, 14, "#a9683a"); a.box(3, 8, 10, 4, "#d9c08a"); a.box(3, 10, 10, 1, "#b99a5e"); a.box(4, 2, 8, 3, INK); a.box(5, 3, 6, 1, "#c58447"); a.save("mooring")
    a = Art(24, 20); 
    for x, y in ((1, 8), (12, 8), (6, 0)):
        a.box(x, y, 12, 12, INK); a.box(x + 1, y + 1, 10, 10, "#8a6a3c")
        for i in range(1, 11, 3): a.box(x + i, y + 1, 1, 10, WOOD); a.box(x + 1, y + i, 10, 1, "#b99a5e")
    a.save("pots")
    a = Art(48, 32); a.box(3, 4, 3, 27, INK); a.box(42, 4, 3, 27, INK); a.box(4, 5, 1, 25, "#a9683a"); a.box(43, 5, 1, 25, "#a9683a"); a.box(2, 5, 44, 3, INK); a.box(3, 6, 42, 1, "#a9683a")
    for i in range(7, 41):
        for j in range(8, 8 + int(17 + 3 * math.sin(i / 5))):
            if (i + j) % 5 == 0 or (i - j) % 5 == 0: a.px(i, j, "#d9c08a")
    for i in range(9, 41, 8): a.disc(i, 25, 1, "#a34b24")
    a.save("net-rack")
    a = Art(56, 28) # a currach pulled in, seen from above the gunwale
    for y in range(4, 24): k = int(26 * math.sin(math.pi * (y + 2) / 27) ** .45); a.box(28 - k, y, 2 * k, 1, "#29252b" if y > 15 else "#3a3440")
    a.disc(28, 11, 21, TIMBER, 5); a.disc(28, 11, 19, "#4a3527", 4)
    for x in (16, 28, 40): a.box(x - 1, 7, 3, 9, "#a9683a")
    a.box(12, 9, 34, 1, "#d49a53"); a.box(44, 7, 8, 2, "#d49a53"); a.outline(); a.save("currach")
    a = Art(80, 72) # the ferry: a stout thing with one patched sail, furled
    for y in range(44, 66): k = int(38 - (y - 44) * .55 - (8 if y > 60 else 0)); c = "#a34b24" if y < 48 else "#7a3324" if y < 58 else "#29252b"; a.box(40 - k, y, 2 * k, 1, c)
    a.box(3, 42, 74, 3, "#d49a53"); a.box(3, 44, 74, 1, WOOD); a.box(10, 50, 60, 1, "#5b2a20"); a.box(14, 55, 52, 1, "#5b2a20")
    a.box(38, 2, 4, 42, WOOD); a.box(38, 2, 1, 42, "#a9683a"); a.box(12, 10, 56, 3, WOOD)
    for x in range(14, 66): h = 5 + int(2 * math.sin(x / 4)); a.box(x, 12, 1, h, CREAM if x % 13 else "#bdb49e")
    a.box(20, 12, 7, 6, "#8b3f50"); a.box(42, 3, 12, 5, "#315c38"); a.box(42, 5, 12, 1, GOLD); a.box(50, 34, 14, 9, "#5b6f7a"); a.box(49, 32, 16, 3, SLATE_L); a.box(53, 36, 5, 5, LIT)
    a.outline(); a.save("ferry")
    a = Art(24, 40); a.box(4, 14, 16, 24, INK); stones(a, 5, 15, 14, 22, "beacon"); a.box(2, 12, 20, 4, INK); a.box(3, 13, 18, 2, STONE_L); a.box(6, 6, 12, 7, INK); a.box(7, 7, 10, 5, "#59606c"); a.save("beacon")
    for x, y, r, c in ((12, 6, 5, "#a34b24"), (12, 6, 4, "#e8812e"), (11, 5, 3, LIT), (11, 6, 2, "#fff3c0")): a.disc(x, y, r, c)
    a.save("beacon-lit")
    a = Art(24, 64); a.box(10, 14, 5, 49, INK); a.box(11, 15, 2, 48, "#a9683a"); a.box(13, 15, 1, 48, WOOD); a.box(5, 20, 15, 3, INK)
    a.box(5, 4, 15, 17, INK); a.box(7, 7, 11, 12, "#4c5b61"); a.box(8, 8, 3, 10, "#7f959b"); a.box(12, 7, 1, 12, INK); a.box(7, 1, 11, 4, INK); a.box(8, 2, 9, 1, "#a34b24"); a.save("quay-light")
    a.box(7, 7, 11, 12, LIT); a.box(8, 8, 5, 10, "#fff3c0"); a.box(12, 7, 1, 12, INK); a.save("quay-light-lit")
quay_things()
def dressing():
    a = Art(16, 16); a.box(1, 7, 14, 8, INK); a.box(2, 8, 12, 6, "#a9683a"); a.box(2, 9, 12, 1, "#59606c"); a.box(2, 12, 12, 1, "#59606c")
    for x, y, c in ((3, 5, "#c58b9a"), (6, 3, CREAM), (9, 5, GOLD), (12, 4, "#c58b9a"), (5, 6, "#6c9d59"), (8, 6, "#527f48"), (11, 6, "#6c9d59")): a.box(x, y, 2, 3, c)
    a.save("flower-tub")
    a = Art(32, 28); a.disc(16, 10, 14, INK, 6); a.disc(16, 9, 13, "#a9683a", 5); a.disc(15, 8, 10, "#c58447", 3); a.box(14, 15, 5, 11, INK); a.box(15, 15, 2, 10, WOOD); a.box(9, 25, 14, 2, INK)
    for x in (9, 18): a.box(x, 2, 6, 7, INK); a.box(x + 1, 3, 4, 5, "#c9882f"); a.box(x + 1, 2, 4, 2, "#fff3d0"); a.box(x + 5, 4, 2, 3, "#a4a397")
    a.save("pint-table")
    a = Art(24, 40); a.box(10, 8, 4, 31, INK); a.box(11, 9, 1, 29, "#a9683a")
    for y, d in ((9, 1), (17, -1)): a.box(3 if d > 0 else 1, y, 20, 7, INK); a.box(4 if d > 0 else 2, y + 1, 18, 5, "#c58447"); a.box(5, y + 3, 14, 1, DARK)
    a.save("fingerpost")
    a = Art(96, 28) # bunting: strung across the street on fair night
    for x in range(96):
        y = int(3 + 9 * math.sin(math.pi * x / 95)); a.box(x, y, 1, 1, INK)
        if x % 12 == 4 and x < 90:
            c = ("#a34b24", GOLD, "#315c38", CREAM, "#5b6f8f")[x // 12 % 5]
            for j in range(9): w = 9 - j; a.box(x + j // 2, y + 1 + j, w, 1, c)
    a.save("bunting")
    a = Art(16, 24); t = Image.open("assets/art-staging/valley-batches-1-2/characters/doug.png").convert("RGBA"); a.im.alpha_composite(t); a.save("doug")
    b = Art(32, 40); b.im.alpha_composite(t, (6, 16)) # the same bird, reunited with his umbrella
    b.box(20, 12, 2, 24, INK); b.box(20, 13, 1, 22, "#a9683a")
    for j in range(9): k = int(14 * math.sin(math.pi * (j + 2) / 20) ** .6); b.box(20 - k, 3 + j, 2 * k + 1, 1, "#8b3f50" if j < 8 else INK)
    for x in (10, 20, 30): b.box(x, 6, 1, 5, "#5b2a38")
    b.box(20, 0, 1, 4, INK); b.outline(); b.save("doug-umbrella")
dressing()

def undercroft():
    def brolly(a, x, y): # stuck fast, half open, upside down
        a.box(x + 12, y, 2, 18, INK); a.box(x + 12, y + 1, 1, 16, "#a9683a"); a.box(x + 9, y, 4, 2, INK)
        for j in range(8): k = 3 + j; a.box(x + 13 - k, y + 24 - j, 2 * k, 1, "#8b3f50" if j % 3 else "#5b2a38")
    for stuck in (True, False):
        a = Art(80, 64); a.box(0, 4, 80, 60, INK); stones(a, 2, 6, 76, 56, "sluice", STONE_D); a.box(14, 14, 52, 48, INK); a.box(16, 16, 48, 46, "#16262c")
        a.box(18, 10, 4, 50, "#59606c"); a.box(58, 10, 4, 50, "#59606c"); a.disc(40, 8, 8, INK); a.disc(40, 8, 7, "#d78a38"); a.disc(40, 8, 5, INK); a.box(33, 7, 15, 2, "#ffe09a"); a.box(39, 1, 2, 15, "#ffe09a")
        top = 34 if stuck else 18
        a.box(20, top, 40, 26 if stuck else 10, INK)
        for i in range(21, 59, 7): a.box(i, top + 1, 6, 24 if stuck else 8, TIMBER); a.box(i, top + 1, 1, 24 if stuck else 8, "#a9683a")
        if stuck: a.box(24, 58, 3, 4, "#5b8b90"); a.box(50, 57, 2, 5, "#5b8b90"); brolly(a, 28, 28)
        else:
            a.box(20, 30, 40, 32, "#3e6770")
            for i in range(22, 58, 5): a.box(i, 30 + i % 4, 2, 30 - i % 4, "#7fb0b0"); a.box(i + 2, 34, 1, 26, "#d9f0ea")
            a.box(18, 58, 44, 5, "#d9f0ea")
        a.save("sluice-" + ("jammed" if stuck else "running"))
    a = Art(40, 48); stones(a, 4, 26, 32, 20, "plinth"); a.box(2, 23, 36, 5, INK); a.box(3, 24, 34, 3, STONE_L); a.box(10, 5, 20, 19, INK)
    for x in range(11, 29): a.box(x, 6, 1, 17, "#613f30" if x > 23 else "#8a5230" if x > 16 else "#a9683a"); 
    for x in (15, 20, 25): a.box(x, 6, 1, 17, DARK)
    for y in (8, 18): a.box(10, y, 20, 3, INK); a.box(11, y + 1, 18, 1, "#d78a38")
    a.disc(20, 14, 3, INK); a.disc(20, 14, 2, GOLD); a.box(12, 34, 16, 1, INK); a.box(14, 38, 12, 1, INK); a.outline(); a.save("first-kilderkin")
undercroft()
def slate_board():
    a = Art(40, 28); a.box(0, 0, 40, 28, INK); a.box(1, 1, 38, 26, TIMBER); a.box(1, 1, 38, 1, "#a9683a"); a.box(3, 3, 34, 22, INK); a.box(4, 4, 32, 20, "#2c343a")
    for i, w in enumerate((18, 9, 21, 7)): a.box(10, 7 + i * 4, w, 1, "#c9c3b4"); a.box(6, 6 + i * 4, 2, 2, "#c9c3b4")
    a.save("slate")
slate_board()
def bar():
    a = Art(128, 44); a.box(0, 12, 128, 32, INK); a.box(1, 13, 126, 6, "#a9683a"); a.box(1, 13, 126, 2, "#d49a53"); a.box(1, 19, 126, 2, DARK); a.box(1, 21, 126, 21, "#24483a")
    for x in range(4, 124, 20): a.frame(x, 24, 17, 15, "#16302a", "#2d5a4a"); a.box(x + 1, 25, 15, 1, "#4d7a64")
    a.box(1, 41, 126, 2, GOLD)
    for x in (44, 54, 64): a.box(x, 1, 5, 13, INK); a.box(x + 1, 2, 3, 5, "#8b2f2a" if x == 54 else "#315c38"); a.box(x + 1, 7, 3, 6, GOLD); a.box(x - 2, 9, 4, 2, GOLD)
    for x in (12, 86, 96): a.box(x, 5, 7, 9, INK); a.box(x + 1, 7, 5, 6, "#c9882f" if x != 96 else "#3a2418"); a.box(x + 1, 6, 5, 2, "#fff3d0")
    a.save("bar")
bar()

# ---- Neighbours: the approved villagers in different clothes ------------------
def dressed(base, name, swaps):
    im = Image.open("assets/cottages/villager-" + base + ".png").convert("RGBA")
    for y in range(im.height):
        for x in range(im.width):
            r, g, b, al = im.getpixel((x, y))
            if not al: continue
            for (R, G, B), to in swaps:
                lum, L = (r + g + b) / 3, (R + G + B) / 3
                if lum > 45 and abs(r / (lum + 1) - R / (L + 1)) < .13 and abs(g / (lum + 1) - G / (L + 1)) < .13 and abs(b / (lum + 1) - B / (L + 1)) < .13:
                    T = rgb(to); im.putpixel((x, y), tuple(min(255, round(v * lum / L)) for v in T[:3]) + (al,)); break
    im.save(OUT + "villager-" + name + ".png")
RED, BLUE, NAVY, TAN = (139, 63, 80), (83, 113, 118), (73, 79, 103), (167, 114, 47)
dressed("market-woman", "publican", [(RED, "#a34b24"), (BLUE, "#315c38")])
dressed("market-woman", "baker", [(RED, "#c9a04e"), (BLUE, "#8a7a68")])
dressed("market-woman", "smith", [(RED, "#4c5b61"), (BLUE, "#7a3324")])
dressed("tradesman", "ferryman", [(NAVY, "#7a3324"), (TAN, "#4f6b7a")])
dressed("tradesman", "miller", [(NAVY, "#a4a397"), (TAN, "#c9bfa0")])
dressed("tradesman", "fiddler", [(NAVY, "#315c38"), (TAN, "#8b3f50")])
dressed("elder-woman", "bellkeeper", [((93, 91, 68), "#4c5b61"), (RED, "#4c5b61"), ((99, 57, 66), "#4c5b61")])
print(len(os.listdir(OUT)), "files in", OUT)
