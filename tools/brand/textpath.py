"""Shape text with HarfBuzz and return SVG path data (font units scaled to `size`).

Used to bake wordmarks into outline SVGs so logos never depend on a web font.
"""
import io
import uharfbuzz as hb
from fontTools.ttLib import TTFont
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen


def load(path):
    data = open(path, 'rb').read()
    tt = TTFont(io.BytesIO(data))
    # HarfBuzz needs the sfnt, not woff2: re-serialise.
    buf = io.BytesIO()
    tt.flavor = None
    tt.save(buf)
    raw = buf.getvalue()
    return TTFont(io.BytesIO(raw)), hb.Font(hb.Face(hb.Blob(raw)))


def text_path(font_path, text, size, x=0.0, y=0.0, tracking=0.0, features=None, direction=None):
    """Return (d, advance, metrics). `y` is the baseline. `tracking` in em."""
    tt, hbfont = load(font_path)
    upem = tt['head'].unitsPerEm
    scale = size / upem
    buf = hb.Buffer()
    buf.add_str(text)
    buf.guess_segment_properties()
    if direction:
        buf.direction = direction
    hb.shape(hbfont, buf, features or {'kern': True, 'liga': True})
    gs = tt.getGlyphSet()
    order = tt.getGlyphOrder()
    pen_x = 0.0
    parts = []
    for info, pos in zip(buf.glyph_infos, buf.glyph_positions):
        name = order[info.codepoint]
        svg = SVGPathPen(gs)
        gx = x + (pen_x + pos.x_offset) * scale
        gy = y - pos.y_offset * scale
        tp = TransformPen(svg, (scale, 0, 0, -scale, gx, gy))
        gs[name].draw(tp)
        d = svg.getCommands()
        if d:
            parts.append(d)
        pen_x += pos.x_advance + tracking * upem
    adv = (pen_x - tracking * upem) * scale
    os2 = tt['OS/2']
    metrics = {
        'capHeight': getattr(os2, 'sCapHeight', 0) * scale,
        'xHeight': getattr(os2, 'sxHeight', 0) * scale,
        'ascender': tt['hhea'].ascent * scale,
        'descender': tt['hhea'].descent * scale,
    }
    return ' '.join(parts), adv, metrics
