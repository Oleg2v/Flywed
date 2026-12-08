"""Variant B mark: a rubber stamp ("התיק" / the case file).

Centre: a round trip that closes into a ring. Outbound flight = solid upper
arc, return flight = dashed lower arc, Israel = a dot, Cyprus = the ring's
stone. Fly in, marry, fly home: the route itself is the wedding ring.
Around it, a text ring baked to curves (never <textPath>: Chromium reorders
Hebrew on a path).
"""
import math
import uharfbuzz as hb
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen
from textpath import load

F = lambda v: f'{v:.2f}'.rstrip('0').rstrip('.')


def shape_run(font, text, direction):
    tt, hbfont = font
    buf = hb.Buffer()
    buf.add_str(text)
    buf.guess_segment_properties()
    buf.direction = direction
    hb.shape(hbfont, buf, {'kern': True})
    order = tt.getGlyphOrder()
    return [(order[i.codepoint], p.x_advance, p.x_offset) for i, p in zip(buf.glyph_infos, buf.glyph_positions)]


def ring_text(runs, r, size, start_deg=-90, tracking=0.06, span=360, gap_deg=0):
    """runs: list of (font, text, direction) in visual order, laid clockwise.
    Glyph baselines sit on radius r, letters upright towards the centre.
    Text is spread to fill `span` degrees exactly (equal extra spacing)."""
    glyphs = []
    for font, text, direction in runs:
        tt = font[0]
        upem = tt['head'].unitsPerEm
        sc = size / upem
        for name, adv, xoff in shape_run(font, text, direction):
            glyphs.append((font, name, adv * sc, xoff * sc, sc))
    total = sum(g[2] for g in glyphs)
    circ = 2 * math.pi * r * (span - gap_deg) / 360
    extra = (circ - total) / len(glyphs)
    parts = []
    s = 0.0
    for font, name, adv, xoff, sc in glyphs:
        tt = font[0]
        mid = s + (adv + extra) / 2
        ang = math.radians(start_deg) + mid / r
        cx, cy = r * math.cos(ang), r * math.sin(ang)
        rot = ang + math.pi / 2  # tangent
        c, si = math.cos(rot), math.sin(rot)
        # glyph local: x from -adv/2..adv/2 along tangent, y up = towards centre
        pen = SVGPathPen(tt.getGlyphSet())
        # local -> world: p = C + R*(x - adv/2 + xoff, -y)
        a, b = c * sc, si * sc
        tp = TransformPen(pen, (a, b, si * sc, -c * sc,
                                cx + c * (-adv / 2 + xoff) , cy + si * (-adv / 2 + xoff)))
        tt.getGlyphSet()[name].draw(tp)
        d = pen.getCommands()
        if d:
            parts.append(d)
        s += adv + extra
    return ' '.join(parts)


def arc_pts(cx, cy, r, a0, a1, n=48):
    return [(cx + r * math.cos(math.radians(a0 + (a1 - a0) * k / n)), cy + r * math.sin(math.radians(a0 + (a1 - a0) * k / n))) for k in range(n + 1)]


def stamp(fonts, size=100, words=None):
    """Return dict of svg fragments in a 100x100 box centred at 50,50."""
    he, mono = fonts
    R_out, R_in, R_core = 47, 40.5, 27.5
    words = words or [(mono, 'FLYWED', 'ltr'), (mono, ' · ', 'ltr'), (he, 'נשואים', 'rtl'), (mono, ' · ', 'ltr'), (mono, 'CYPRUS', 'ltr'), (mono, ' · ', 'ltr'), (he, 'ישראל', 'rtl'), (mono, ' · ', 'ltr')]
    text = ring_text(words, r=31.2, size=7.6, start_deg=-90)
    return text


if __name__ == '__main__':
    import sys
    he = load('fonts/ibm-plex-sans-hebrew-hebrew-700.woff2')
    mono = load('fonts/ibm-plex-mono-latin-600.woff2')
    print(stamp((he, mono))[:200])


def core_roundtrip(variant='ring'):
    """Centre glyph. Returns (strokes, fills, dashed) in the 100-box, centre 50,50."""
    cx, cy, r = 50, 50, 15.5
    if variant == 'ring':
        # outbound: upper half solid, from Israel (left dot, 180deg) to Cyprus (stone, 0deg)
        up = 'M{} {} A{} {} 0 0 1 {} {}'.format(F(cx - r), F(cy), F(r), F(r), F(cx + r), F(cy))
        down = 'M{} {} A{} {} 0 0 1 {} {}'.format(F(cx + r), F(cy), F(r), F(r), F(cx - r), F(cy))
        s = 4.6  # stone half-diagonal
        stone = f'M{F(cx + r)} {F(cy - s)} L{F(cx + r + s * 0.8)} {F(cy)} L{F(cx + r)} {F(cy + s)} L{F(cx + r - s * 0.8)} {F(cy)} Z'
        dot = (cx - r, cy, 2.6)
        return {'solid': [up], 'dashed': [down], 'stone': stone, 'dot': dot}
    if variant == 'lens':
        x0, x1 = cx - 17, cx + 17
        up = f'M{x0} {cy} Q{cx} {cy - 22} {x1} {cy}'
        down = f'M{x1} {cy} Q{cx} {cy + 22} {x0} {cy}'
        s = 4.6
        stone = f'M{x1} {F(cy - s)} L{F(x1 + s * 0.8)} {cy} L{x1} {F(cy + s)} L{F(x1 - s * 0.8)} {cy} Z'
        return {'solid': [up], 'dashed': [down], 'stone': stone, 'dot': (x0, cy, 2.6)}


def stamp_svg(fonts, color='#B3242B', variant='ring', rotate=-8, text=True, bg=None, dash='3.2 2.6', sw=2.6):
    he, mono = fonts
    parts = []
    if bg:
        parts.append(f'<rect width="100" height="100" fill="{bg}"/>')
    g = [f'<g transform="rotate({rotate} 50 50)" fill="none" stroke="{color}">']
    g.append(f'<circle cx="50" cy="50" r="46.5" stroke-width="3.4"/>')
    if text:
        g.append(f'<circle cx="50" cy="50" r="40" stroke-width="1.1"/>')
        g.append(f'<circle cx="50" cy="50" r="27.6" stroke-width="1.1"/>')
    c = core_roundtrip(variant)
    for d in c['solid']:
        g.append(f'<path d="{d}" stroke-width="{sw}" stroke-linecap="round"/>')
    for d in c['dashed']:
        g.append(f'<path d="{d}" stroke-width="{sw}" stroke-linecap="butt" stroke-dasharray="{dash}"/>')
    g.append(f'<path d="{c["stone"]}" fill="{color}" stroke="none"/>')
    x, y, rr = c['dot']
    g.append(f'<circle cx="{F(x)}" cy="{F(y)}" r="{rr}" fill="{color}" stroke="none"/>')
    if text:
        t = stamp((he, mono))
        g.append(f'<path transform="translate(50 50)" d="{t}" fill="{color}" stroke="none"/>')
    g.append('</g>')
    parts += g
    return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">' + ''.join(parts) + '</svg>'


def core_profile(cx=50, cy=50, w=40, h=17, ring_r=4.6):
    """Flight profile of the round trip: climb, land in Cyprus, climb, land home.
    The landing in the middle is a wedding ring sitting on the ground line."""
    x0, x1 = cx - w / 2, cx + w / 2
    base = cy + h * 0.45          # ground
    top = cy - h * 0.55           # cruise
    rc = (cx, base - ring_r)      # ring centre, ring sits on the ground
    vy = base - 2 * ring_r        # valley = top of the ring
    q = w / 4
    d = (f'M{F(x0)} {F(base)} C{F(x0 + q * 0.35)} {F(top)} {F(cx - q * 1.25)} {F(top)} {F(cx - q * 0.9)} {F(top + (vy - top) * 0.15)} '
         f'C{F(cx - q * 0.55)} {F(top + (vy - top) * 0.45)} {F(cx - q * 0.35)} {F(vy)} {F(cx)} {F(vy)} '
         f'C{F(cx + q * 0.35)} {F(vy)} {F(cx + q * 0.55)} {F(top + (vy - top) * 0.45)} {F(cx + q * 0.9)} {F(top + (vy - top) * 0.15)} '
         f'C{F(cx + q * 1.25)} {F(top)} {F(x1 - q * 0.35)} {F(top)} {F(x1)} {F(base)}')
    ground = f'M{F(x0 - 3)} {F(base)} H{F(x1 + 3)}'
    return {'path': d, 'ground': ground, 'ring': (rc[0], rc[1], ring_r)}


def airmail_ring(r_out=47, r_in=41.5, n=28, colors=('#B3242B', '#1E3A8A'), slant=8):
    """Par-avion border as a ring of slanted parallelograms."""
    out = []
    step = 360 / n
    for k in range(n):
        if k % 2 == 1 and False:
            continue
        a0 = -90 + k * step
        a1 = a0 + step * 0.55
        p = []
        for (rr, aa) in ((r_out, a0 + slant / 2), (r_out, a1 + slant / 2), (r_in, a1 - slant / 2), (r_in, a0 - slant / 2)):
            p.append((50 + rr * math.cos(math.radians(aa)), 50 + rr * math.sin(math.radians(aa))))
        d = 'M' + ' L'.join(f'{F(x)} {F(y)}' for x, y in p) + ' Z'
        out.append((d, colors[k % 2]))
    return out


def stamp2_svg(fonts, color='#B3242B', rotate=-8, text=True, airmail=False, sw=2.8, bg=None, blue='#1E3A8A'):
    he, mono = fonts
    parts = [f'<rect width="100" height="100" fill="{bg}"/>'] if bg else []
    g = [f'<g transform="rotate({rotate} 50 50)" fill="none" stroke="{color}">']
    if airmail:
        for d, col in airmail_ring(colors=(color, blue)):
            g.append(f'<path d="{d}" fill="{col}" stroke="none"/>')
        g.append(f'<circle cx="50" cy="50" r="40" stroke-width="1.1"/>')
    else:
        g.append(f'<circle cx="50" cy="50" r="46.5" stroke-width="3.4"/>')
        if text:
            g.append(f'<circle cx="50" cy="50" r="40" stroke-width="1.1"/>')
    if text:
        g.append(f'<circle cx="50" cy="50" r="27.6" stroke-width="1.1"/>')
        t = stamp((he, mono))
        g.append(f'<path transform="translate(50 50)" d="{t}" fill="{color}" stroke="none"/>')
    c = core_profile(w=36 if text else 52, h=15 if text else 24, ring_r=4.2 if text else 6.4)
    g.append(f'<path d="{c["ground"]}" stroke-width="{sw * 0.45}" stroke-dasharray="1.6 1.6"/>')
    g.append(f'<path d="{c["path"]}" stroke-width="{sw}" stroke-linecap="round" stroke-linejoin="round"/>')
    x, y, rr = c['ring']
    g.append(f'<circle cx="{F(x)}" cy="{F(y)}" r="{F(rr)}" stroke-width="{sw}"/>')
    g.append('</g>')
    return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">' + ''.join(parts + g) + '</svg>'


def airmail_band(cx=50, cy=50, r_out=44, r_in=34, n=22, colors=('#B3242B', '#1E3A8A'), slant=14, fill=0.5, skip=None):
    """Ring band made of slanted par-avion stripes. `skip`: (a0, a1) degree window left empty for the stone."""
    out = []
    step = 360 / n
    k = 0
    for i in range(n):
        a0 = -90 + i * step + step * 0.25
        a1 = a0 + step * fill
        mid = (a0 + a1) / 2
        if skip and skip[0] <= ((mid + 90) % 360 if (mid + 90) % 360 <= 180 else (mid + 90) % 360 - 360) <= skip[1]:
            continue
        p = []
        for (rr, aa) in ((r_out, a0 + slant / 2), (r_out, a1 + slant / 2), (r_in, a1 - slant / 2), (r_in, a0 - slant / 2)):
            p.append((cx + rr * math.cos(math.radians(aa)), cy + rr * math.sin(math.radians(aa))))
        d = 'M' + ' L'.join(f'{F(x)} {F(y)}' for x, y in p) + ' Z'
        out.append((d, colors[i % 2]))
    return out


def ring_mark(red='#B3242B', blue='#1E3A8A', line=None, cx=50, cy=54, r_out=38, r_in=29.5, n=20, gem=15, keyline=1.6, gap='#F3F0E7', cls=False):
    """The FlyWed B symbol: a wedding ring whose band is an air-mail border, stone on top."""
    line = line or red
    g = []
    # cls=True: colours come from CSS classes (inline SVG in the site header)
    fill = (lambda c, k: f'class="{k}"') if cls else (lambda c, k: f'fill="{c}"')
    strk = (lambda c, k: f'class="{k}"') if cls else (lambda c, k: f'stroke="{c}"')
    reds, blues = [], []
    for i, (d, col) in enumerate(airmail_band(cx, cy, r_out - keyline * 0.5, r_in + keyline * 0.5, n=n, colors=(red, blue), skip=(-20, 20), slant=26, fill=0.56)):
        (reds if col == red else blues).append(d)
    g.append(f'<path d="{" ".join(reds)}" {fill(red, "mk-r")}/>')
    g.append(f'<path d="{" ".join(blues)}" {fill(blue, "mk-b")}/>')
    g.append(f'<circle cx="{F(cx)}" cy="{F(cy)}" r="{F(r_out)}" fill="none" {strk(line, "mk-l")} stroke-width="{keyline}"/>')
    g.append(f'<circle cx="{F(cx)}" cy="{F(cy)}" r="{F(r_in)}" fill="none" {strk(line, "mk-l")} stroke-width="{keyline}"/>')
    # stone: a rhombus seated on the band at 12 o'clock, with a setting notch
    top = cy - r_out
    w, h = gem * 0.62, gem
    sy = top + 2.2  # seat
    stone = f'M{F(cx)} {F(sy - h)} L{F(cx + w)} {F(sy - h * 0.42)} L{F(cx)} {F(sy + h * 0.2)} L{F(cx - w)} {F(sy - h * 0.42)} Z'
    if cls:
        g.append(f'<path d="{stone}" class="mk-s" stroke-width="{keyline * 1.4}" stroke-linejoin="round" paint-order="stroke"/>')
        g.append(f'<path d="M{F(cx - w)} {F(sy - h * 0.42)} H{F(cx + w)}" class="mk-g" fill="none" stroke-width="{keyline * 0.8}"/>')
    else:
        g.append(f'<path d="{stone}" fill="{red}" stroke="{gap}" stroke-width="{keyline * 1.4}" stroke-linejoin="round" paint-order="stroke"/>')
        g.append(f'<path d="M{F(cx - w)} {F(sy - h * 0.42)} H{F(cx + w)}" stroke="{gap}" stroke-width="{keyline * 0.8}"/>')
    return g
