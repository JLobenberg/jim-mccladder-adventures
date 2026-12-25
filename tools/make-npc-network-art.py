#!/usr/bin/env python3
"""Placeholder art for the NPC Network prototype, from the approved palette and villagers.

Run from the repo root: python3 tools/make-npc-network-art.py
Every file lands in assets/npc-network/ and can be redrawn by the art side at the same size.
"""
import colorsys, os
from PIL import Image

OUT = "assets/npc-network/"
INK, DARK, WOOD, TIMBER, OAK = "#30211e", "#39241c", "#563527", "#865432", "#a9683a"
CREAM, GOLD, AMBER, STONE, SLATE = "#f4e6c5", "#e8bd54", "#d49a53", "#969181", "#4c5b61"
os.makedirs(OUT, exist_ok=True)
def rgb(c): return tuple(int(c[i:i + 2], 16) for i in (1, 3, 5)) + (255,)

# ---- The cast: three approved villagers in their own clothes ---------------------
def hsv(p): h, s, v = colorsys.rgb_to_hsv(*(c / 255 for c in p[:3])); return h * 360, s, v
RED = lambda h, s, v, y: (h > 325 or h < 5) and s > .35 and v > .28
BLUE = lambda h, s, v, y: 165 < h < 245 and s > .2 and v > .28
HAIR = lambda h, s, v, y: 8 < h < 32 and s > .5 and .3 < v < .68 and y < 18
VEST = lambda h, s, v, y: 24 < h < 46 and s > .6 and .4 < v and y > 14
TACHE = lambda h, s, v, y: 24 < h < 46 and s > .6 and .4 < v < .8 and y < 15
GREY = lambda h, s, v, y: s < .16 and v > .42 and y < 16
OLIVE = lambda h, s, v, y: 45 < h < 80 and .15 < s < .5 and .2 < v < .5
APRON = lambda h, s, v, y: 45 < h < 80 and s < .4 and v >= .5 and y > 18
def dressed(base, name, *rules):
    im = Image.open("assets/cottages/villager-" + base + ".png").convert("RGBA")
    for y in range(im.height):
        for x in range(im.width):
            p = im.getpixel((x, y))
            if not p[3]: continue
            h, s, v = hsv(p)
            for test, to, middle in rules:
                if test(h, s, v, y % 32):
                    k = v / middle; im.putpixel((x, y), tuple(min(255, round(c * k)) for c in rgb(to)[:3]) + (p[3],)); break
    im.save(OUT + "villager-" + name + ".png")
SKIN = "#efb584"
dressed("market-woman", "lotte", (RED, "#d49a53", .5), (BLUE, "#7a3324", .42), (HAIR, "#c9883f", .55))
dressed("market-woman", "nora", (RED, "#4c5b61", .5), (BLUE, "#394050", .42), (HAIR, "#3b2b2a", .55))
dressed("market-woman", "agnes", (RED, "#f0e4cc", .55), (BLUE, "#a8643c", .42), (HAIR, "#a3401f", .55))
dressed("market-woman", "roisin", (RED, "#3f7a4a", .5), (BLUE, "#7d5a34", .42), (HAIR, "#c2501f", .55))
dressed("market-woman", "maeve", (RED, "#6b4a2c", .5), (BLUE, "#54603a", .42), (HAIR, "#6d6259", .55))
dressed("market-woman", "niamh", (RED, "#c9a23c", .5), (BLUE, "#3c5a7c", .42), (HAIR, "#2b2230", .55))
dressed("elder-woman", "elsa", (RED, "#3c5f9a", .42), (OLIVE, "#46506a", .35))
dressed("elder-woman", "ida", (RED, "#2f4a40", .42), (OLIVE, "#2f3a3c", .35), (GREY, "#d9d2c0", .75))
dressed("elder-woman", "edda", (RED, "#7b6a8f", .42), (OLIVE, "#5d4a55", .35), (APRON, "#cdb9a0", .7))
dressed("tradesman", "klaus", (BLUE, "#33302f", .4), (VEST, "#5f3550", .62), (HAIR, "#54504e", .5), (TACHE, "#6d6864", .6))
dressed("tradesman", "gert", (BLUE, "#7a5a3a", .4), (VEST, "#4f6b5a", .62), (HAIR, "#b5702c", .5), (TACHE, SKIN, .62))
dressed("tradesman", "dieter", (BLUE, "#7a2f28", .4), (VEST, "#5b4030", .62), (HAIR, "#a9a39b", .5), (TACHE, "#d8d2c6", .6))
dressed("tradesman", "anselm", (BLUE, "#54603a", .4), (VEST, "#6f6552", .62), (HAIR, "#8d8579", .5), (TACHE, SKIN, .62))
dressed("tradesman", "fritz", (BLUE, "#3f5f63", .4), (VEST, "#8a8f96", .62), (HAIR, "#6b4423", .5), (TACHE, SKIN, .62))
dressed("tradesman", "eoin", (BLUE, "#3f7a4a", .4), (VEST, "#d8c9a4", .7), (HAIR, "#8a3b1c", .5), (TACHE, SKIN, .62))

# ---- Things ----------------------------------------------------------------------
class Art:
    def __init__(s, w, h): s.im = Image.new("RGBA", (w, h)); s.w, s.h = w, h
    def box(s, x, y, w, h, c):
        if w > 0 and h > 0: s.im.paste(rgb(c), (max(0, x), max(0, y), min(s.w, x + w), min(s.h, y + h)))
    def rows(s, x, y, art, key):
        for j, line in enumerate(art):
            for i, c in enumerate(line):
                if c in key and 0 <= x + i < s.w and 0 <= y + j < s.h: s.im.putpixel((x + i, y + j), rgb(key[c]))
    def outline(s, c=INK):
        src = s.im.copy()
        for y in range(s.h):
            for x in range(s.w):
                if src.getpixel((x, y))[3]: continue
                if any(0 <= x + i < s.w and 0 <= y + j < s.h and src.getpixel((x + i, y + j))[3] for i, j in ((1, 0), (-1, 0), (0, 1), (0, -1))): s.im.putpixel((x, y), rgb(c))
    def save(s, name): s.im.save(OUT + name + ".png")
def wheel(a, cx, cy, r, spin):
    for y in range(-r, r + 1):
        for x in range(-r, r + 1):
            d = (x * x + y * y) ** .5
            if d <= r + .3 and (d > r - 1.7 or (abs(x) < 1 or abs(y) < 1 if spin else abs(abs(x) - abs(y)) < 1)): a.box(cx + x, cy + y, 1, 1, OAK if d > r - 1.7 else AMBER)
    a.box(cx - 1, cy - 1, 3, 3, DARK)
COAT, SHADE, LIGHT, MANE, HOOF = "#8a5a3c", "#6b432e", "#a8754f", "#2c211f", "#d8cbb0"
def horse(a, x, y, step, head=0):
    """A stout pony seen from the side, facing left. x, y = nose and hoof line."""
    a.box(x + 9, y - 18, 18, 9, COAT); a.box(x + 10, y - 19, 15, 1, COAT); a.box(x + 9, y - 11, 18, 2, SHADE); a.box(x + 11, y - 18, 12, 2, LIGHT); a.box(x + 26, y - 17, 2, 7, SHADE)
    h = y - 26 + head
    a.box(x + 7, h + 4, 6, 9, COAT); a.box(x + 5, h + 2, 6, 6, COAT); a.box(x + 1, h + 4, 7, 5, COAT); a.box(x, h + 5, 3, 4, LIGHT); a.box(x + 1, h + 6, 1, 1, INK); a.box(x + 5, h + 4, 1, 1, INK)
    a.box(x + 8, h, 2, 3, SHADE); a.box(x + 10, h + 1, 3, 11, MANE); a.box(x + 28, y - 17, 2, 10, MANE)
    a.box(x + 2, h + 8, 6, 1, "#b8863a"); a.box(x + 11, y - 19, 3, 10, "#b8863a")
    for i, lx in enumerate((10, 14, 21, 25)):
        d = (step if i % 2 else -step); a.box(x + lx + d, y - 9, 3, 7, SHADE if i % 2 else COAT); a.box(x + lx + d, y - 2, 3, 2, HOOF)
def cart_side(a, x, y, spin, full=True):
    a.box(x, y - 14, 30, 7, TIMBER); a.box(x, y - 14, 30, 1, AMBER); a.box(x, y - 10, 30, 1, WOOD); a.box(x - 14, y - 11, 14, 2, WOOD)
    if full:
        for i, c in ((3, OAK), (11, "#8a5230"), (19, OAK)): a.box(x + i, y - 21, 7, 7, c); a.box(x + i, y - 19, 7, 1, DARK); a.box(x + i, y - 16, 7, 1, DARK)
    a.box(x + 27, y - 19, 3, 4, GOLD); wheel(a, x + 8, y - 6, 6, spin); wheel(a, x + 23, y - 6, 6, spin)
def finish(a, name): a.outline(); a.save(name)
for frame, (step, spin) in enumerate(((1, 0), (-1, 1))):
    a = Art(80, 36); horse(a, 2, 34, step); cart_side(a, 46, 34, spin); finish(a, f"night-cart-west-{frame}")
    a = Art(40, 56)  # going away: cart nearest, then the pony's back
    a.box(14, 4, 12, 9, COAT); a.box(16, 1, 2, 4, SHADE); a.box(22, 1, 2, 4, SHADE); a.box(18, 4, 4, 14, MANE); a.box(12, 11, 16, 13, COAT); a.box(14, 12, 12, 3, LIGHT); a.box(18, 18, 4, 9, MANE); a.box(12, 13, 2, 14, "#b8863a"); a.box(26, 13, 2, 14, "#b8863a")
    for i, lx in enumerate((13, 24)): d = step if i else -step; a.box(lx, 23 + d, 3, 6, SHADE); a.box(lx, 28 + d, 3, 2, HOOF)
    a.box(6, 27, 28, 20, TIMBER); a.box(6, 27, 28, 1, AMBER)
    for x, c in ((8, OAK), (16, "#8a5230"), (24, OAK)): a.box(x, 25, 8, 14, c); a.box(x, 28, 8, 1, DARK); a.box(x, 35, 8, 1, DARK)
    a.box(6, 40, 28, 8, WOOD); a.box(6, 40, 28, 1, AMBER); a.box(16, 42, 8, 5, "#8a8f96")
    for x in (2, 34): a.box(x, 37, 4, 16, OAK); a.box(x, 39 + spin * 4, 4, 1, DARK); a.box(x, 47 + spin * 2, 4, 1, DARK)
    a.box(6, 48, 28, 2, DARK); a.box(29, 34, 3, 5, GOLD); finish(a, f"night-cart-north-{frame}")
for name, full in (("cart", False), ("cart-loaded", True)):
    a = Art(48, 28); cart_side(a, 16, 26, 1, full); finish(a, name)
a = Art(34, 32); horse(a, 2, 30, 0, 3); finish(a, "horse")
a = Art(72, 56)  # the last coach, brought out and half washed
a.box(12, 10, 44, 28, "#2f5a48"); a.box(12, 10, 44, 2, "#5a8a6e"); a.box(12, 34, 44, 4, "#1f3f33"); a.box(10, 7, 48, 4, DARK); a.box(12, 24, 44, 1, GOLD)
for x in (16, 44): a.box(x, 14, 9, 8, "#3b4d57"); a.box(x, 14, 9, 1, "#7f959b"); a.box(x, 14, 1, 8, GOLD)
a.box(29, 13, 11, 23, "#28503f"); a.box(29, 13, 11, 1, GOLD); a.box(31, 15, 7, 7, "#3b4d57"); a.box(37, 26, 2, 2, GOLD); a.box(3, 20, 10, 5, WOOD); a.box(4, 14, 7, 6, "#7a2f28"); a.box(17, 1, 10, 6, "#7a5a3a"); a.box(29, 2, 13, 5, "#5f3550"); a.box(44, 3, 8, 4, "#8a5230")
a.box(54, 12, 3, 5, GOLD); wheel(a, 18, 44, 9, 1); wheel(a, 48, 43, 10, 1); finish(a, "last-coach")
a = Art(40, 30)
for y in range(22):
    w = 12 + y + (y * 7) % 3
    for x in range(w): a.box(20 - w // 2 + x, 6 + y, 1, 1, ("#c9a24a", "#d9b65c", "#b98f3c", "#c9a24a", "#e6cb7d")[(x * 3 + y * y * 7 + x * y) % 5])
finish(a, "hay")
a = Art(32, 40); a.box(2, 1, 28, 38, STONE); a.box(2, 1, 28, 2, "#c3c2b4"); a.box(5, 4, 22, 35, INK)
for x in range(6, 26, 5): a.box(x, 5, 4, 33, TIMBER if x % 2 else WOOD); a.box(x, 5, 1, 33, OAK)
for y in (9, 28): a.box(5, y, 22, 3, SLATE); a.box(6, y, 20, 1, "#7f959b")
a.box(21, 19, 3, 5, GOLD); finish(a, "cellar-door")
a = Art(18, 44)
a.box(2, 2, 3, 41, TIMBER); a.box(13, 2, 3, 41, TIMBER); a.box(2, 2, 1, 41, AMBER)
for y in range(5, 42, 6): a.box(4, y, 10, 2, OAK); a.box(4, y, 10, 1, AMBER)
finish(a, "ladder")
a = Art(80, 30); a.box(1, 6, 78, 7, TIMBER); a.box(1, 6, 78, 1, AMBER); a.box(1, 12, 78, 1, WOOD)
for i in range(11):
    x = 4 + i * 7; a.box(x, 8, 2, 4, GOLD)
    if i != 10: a.box(x - 1, 14, 4, 7, CREAM); a.box(x, 16, 2, 1, "#8b2f2a" if i in (2, 5, 8) else "#6d6259"); a.box(x, 18, 2, 1, "#6d6259"); a.box(x, 12, 1, 2, INK)
a.box(70, 13, 8, 15, "#4a3a34"); a.box(71, 13, 2, 14, "#6b564c"); finish(a, "pegs")
a = Art(16, 14); a.rows(1, 1, ["..o......o....", "..oo....oo....", "..oooooooo...o", "..oyooooyo..oo", "..oooppooo..o.", "...oooooo..oo.", "..oooooooooo..", "..ollooollo...", "..olo..ollo...", "..oo....oo...."], {"o": "#c77a35", "y": "#cfe08a", "p": "#e8a7a0", "l": "#f0dcb8"}); finish(a, "cat")
a = Art(14, 8); a.box(1, 3, 12, 3, "#dfe6ea"); a.box(2, 2, 10, 2, "#ffffff"); a.box(3, 2, 8, 1, CREAM); a.box(3, 6, 8, 1, "#a9b7bf"); finish(a, "saucer")
a = Art(18, 14); a.box(1, 1, 16, 12, CREAM); a.box(1, 1, 16, 1, "#ffffff"); a.box(4, 4, 10, 1, "#6d6259"); a.box(4, 6, 8, 1, "#6d6259"); a.box(10, 8, 4, 4, "#a02c2c"); a.box(11, 9, 2, 2, "#d0524a"); finish(a, "seal")
a = Art(22, 34); a.box(10, 14, 3, 19, TIMBER); a.box(1, 2, 20, 13, CREAM); a.box(1, 2, 20, 1, "#ffffff")
for y, w in ((5, 14), (8, 10), (11, 13)): a.box(4, y, w, 1, "#8b2f2a")
finish(a, "picket")
a = Art(18, 12)
for i, x in enumerate((2, 6, 10)): a.box(x, 5 + i % 2, 6, 2, "#e07a2c"); a.box(x, 5 + i % 2, 3, 1, "#f2a35a"); a.box(x + 6, 3 + i % 2, 2, 3, "#5f8f45")
finish(a, "carrots")
a = Art(30, 16); a.box(1, 1, 28, 14, TIMBER); a.box(1, 1, 28, 1, AMBER)
for i in range(6): a.box(4 + i * 3, 5, 1, 7, CREAM)
a.box(22, 8, 6, 1, CREAM); a.box(26, 7, 1, 3, CREAM); a.box(25, 6, 1, 5, CREAM); finish(a, "tally")
a = Art(34, 26)
for x, y, w, h, c in ((2, 12, 18, 12, "#7a5a3a"), (15, 14, 17, 10, "#5f3550"), (6, 4, 15, 9, "#3f5f63"), (20, 8, 9, 7, "#8a5230")): a.box(x, y, w, h, c); a.box(x, y, w, 1, AMBER); a.box(x + w // 2 - 2, y - 1, 4, 1, INK); a.box(x + 2, y, 1, h, GOLD); a.box(x + w - 3, y, 1, h, GOLD)
finish(a, "luggage")
open(OUT + "README.md", "w").write("Placeholder art for the NPC Network prototype, written by `tools/make-npc-network-art.py`: the three approved villagers in new clothes, and simple props from the approved palette. Redraw any file at the same size and it is picked up as is. See `docs/NPC_NETWORK.md`.\n")
print(len(os.listdir(OUT)), "files in", OUT)
