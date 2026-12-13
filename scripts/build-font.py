"""
Builds the site's web font from Aileen's handwriting OTF.

Her letters are drawn freely, so a few sit oddly once typeset:
- s, u, v, w, x, z reach nearly capital height, so "west" reads as "West": they are scaled down
  (uniformly, so the strokes keep their shape and weight) to SCALE_TO.
- p, g, y, j are drawn standing on the baseline like capitals: they are moved down (SHIFT) so
  their tails hang below it, as q's already does.
- apostrophes and quotes float far above the capitals: they are moved down to cap height.
Everything else is untouched. The original stays in references/fonts; the result is
static/fonts/aileens-handwriting.woff2.

Run: python scripts/build-font.py   (needs fonttools and brotli: pip install fonttools brotli)
After rebuilding, bump the ?v= number on the font's url in src/routes/layout.css, or browsers
keep showing the copy of the old font they saved.
"""

from pathlib import Path

from fontTools.pens.boundsPen import BoundsPen
from fontTools.pens.t2CharStringPen import T2CharStringPen
from fontTools.pens.transformPen import TransformPen
from fontTools.ttLib import TTFont

ROOT = Path(__file__).resolve().parent.parent
SOURCE = ROOT / "references/fonts/AileensHandwriting-Regular.otf"
TARGET = ROOT / "static/fonts/aileens-handwriting.woff2"

# letter -> the height its top should reach, in font units (1000 per em); a and o are ~330-430
SCALE_TO = {"s": 370, "u": 440, "v": 440, "w": 440, "x": 440, "z": 440}
# character -> how far to move it down, in font units
SHIFT = {
    "p": -170,
    "y": -180,
    "g": -150,
    "j": -110,
    "'": -170,
    "\u2019": -170,  # right single quote
    "\u2018": -170,  # left single quote
    '"': -200,
    "\u201c": -200,  # left double quote
    "\u201d": -200,  # right double quote
}
# lowest point a glyph may reach (units below the baseline) without Windows clipping it
MIN_WIN_DESCENT = 300


def glyph_bounds(glyph_set, name: str) -> tuple[float, float, float, float]:
    pen = BoundsPen(glyph_set)
    glyph_set[name].draw(pen)
    return pen.bounds


def transform_glyph(font: TTFont, name: str, factor: float, shift: float) -> None:
    """Redraw glyph `name` scaled by `factor` about its origin and moved up by `shift`."""
    glyph_set = font.getGlyphSet()
    cff = font["CFF "].cff
    charstrings = cff[cff.fontNames[0]].CharStrings
    width, lsb = font["hmtx"][name]
    new_width = round(width * factor)

    pen = T2CharStringPen(new_width, glyph_set)
    glyph_set[name].draw(TransformPen(pen, (factor, 0, 0, factor, 0, shift)))
    old = charstrings[name]
    charstrings[name] = pen.getCharString(private=old.private, globalSubrs=old.globalSubrs)
    font["hmtx"][name] = (new_width, round(lsb * factor))


def main() -> None:
    font = TTFont(SOURCE)
    cmap = font.getBestCmap()
    glyph_set = font.getGlyphSet()
    for char in sorted(set(SCALE_TO) | set(SHIFT)):
        name = cmap[ord(char)]
        top = glyph_bounds(glyph_set, name)[3]
        factor = SCALE_TO[char] / top if char in SCALE_TO and top > SCALE_TO[char] else 1.0
        shift = SHIFT.get(char, 0)
        transform_glyph(font, name, factor, shift)
        print(f"{char!r}: x{factor:.2f}, moved {shift:+d}")

    os2 = font["OS/2"]
    os2.usWinDescent = max(os2.usWinDescent, MIN_WIN_DESCENT)
    font.flavor = "woff2"
    font.save(TARGET)
    print(f"wrote {TARGET.relative_to(ROOT)}, {TARGET.stat().st_size // 1024} KB")


if __name__ == "__main__":
    main()
