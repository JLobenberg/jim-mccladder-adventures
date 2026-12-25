"""Build the game's two-letter Z overlay. Run with Python and fonttools."""
from pathlib import Path

from fontTools.fontBuilder import FontBuilder
from fontTools.pens.ttGlyphPen import TTGlyphPen

OUT = Path(__file__).resolve().parents[1] / "assets/fonts"


def glyph(left, right, top, bottom, bar, diagonal):
    # Straight diagonal, square ends. At HUD sizes the browser rasterizes this
    # into a staircase without the hooks that made the original look like Ƨ.
    high, low = top - bar, bottom + bar
    points = [
        (left, top), (right, top), (right, high), (left + diagonal, low),
        (right, low), (right, bottom), (left, bottom), (left, low),
        (right - diagonal, high), (left, high),
    ]
    pen = TTGlyphPen(None)
    pen.moveTo(points[0])
    for point in points[1:]:
        pen.lineTo(point)
    pen.closePath()
    return pen.glyph()


def build(style, weight, advance, cap, lower, bar, diagonal):
    # Match the existing advance widths and baselines to preserve pagination.
    left = 60 if weight == 400 else 61
    right = advance - 61
    font = FontBuilder(1000, isTTF=True)
    font.setupGlyphOrder([".notdef", "Z", "z"])
    font.setupCharacterMap({90: "Z", 122: "z"})
    font.setupGlyf({
        ".notdef": TTGlyphPen(None).glyph(),
        "Z": glyph(left, right, cap, -12, bar, diagonal),
        "z": glyph(left, right, lower, -12, bar, diagonal + 24),
    })
    font.setupHorizontalMetrics({".notdef": (500, 0), "Z": (advance, left), "z": (advance, left)})
    font.setupHorizontalHeader(ascent=920, descent=-280)
    font.setupNameTable({"familyName": "Meadow Z", "styleName": style,
                         "fullName": "Meadow Z " + style, "psName": "MeadowZ-" + style})
    font.setupOS2(sTypoAscender=920, sTypoDescender=-280, usWinAscent=922,
                  usWinDescent=289, usWeightClass=weight, sxHeight=lower, sCapHeight=cap)
    font.setupPost()
    font.setupMaxp()
    font.font["head"].created = font.font["head"].modified = 3800000000
    font.save(OUT / f"meadow-z-{style.lower()}.ttf")


build("Regular", 400, 586, 631, 450, 100, 128)
build("Bold", 700, 603, 638, 467, 121, 156)
