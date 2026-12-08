"""Variant A mark: two interlaced rings; the right ring unwinds into a rising,
tapering contrail. One line: married, then flying home."""
import math

def _pt(cx, cy, r, deg):
    a = math.radians(deg)
    return (cx + r * math.cos(a), cy + r * math.sin(a))

def arc(cx, cy, r, d1, d2):
    """Clockwise (screen) arc from d1 to d2 degrees."""
    p1, p2 = _pt(cx, cy, r, d1), _pt(cx, cy, r, d2)
    span = (d2 - d1) % 360
    large = 1 if span > 180 else 0
    return f"M{p1[0]:.2f} {p1[1]:.2f}A{r} {r} 0 {large} 1 {p2[0]:.2f} {p2[1]:.2f}"

def bez(p0, p1, p2, p3, t):
    u = 1 - t
    return tuple(u**3*a + 3*u*u*t*b + 3*u*t*t*c + t**3*d for a, b, c, d in zip(p0, p1, p2, p3))

def tapered(p0, p1, p2, p3, w0, w1, n=48):
    """Filled outline of a cubic bezier whose width goes w0 -> w1, round start cap."""
    pts = [bez(p0, p1, p2, p3, i / n) for i in range(n + 1)]
    left, right = [], []
    for i, p in enumerate(pts):
        q = pts[min(i + 1, n)] if i < n else pts[i]
        o = pts[max(i - 1, 0)] if i == n else p
        dx, dy = (q[0] - o[0], q[1] - o[1]) if i < n else (p[0] - pts[i-1][0], p[1] - pts[i-1][1])
        L = math.hypot(dx, dy) or 1
        nx, ny = -dy / L, dx / L
        t = i / n
        w = (w0 + (w1 - w0) * (t ** 0.9)) / 2
        left.append((p[0] + nx * w, p[1] + ny * w))
        right.append((p[0] - nx * w, p[1] - ny * w))
    d = f"M{left[0][0]:.2f} {left[0][1]:.2f}"
    d += ''.join(f"L{x:.2f} {y:.2f}" for x, y in left[1:])
    d += ''.join(f"L{x:.2f} {y:.2f}" for x, y in reversed(right))
    d += 'Z'
    return d

def mark(stroke=3.2, gap=11, cx_a=26, cx_b=44, cy=40, r=15, lift=(10, 18, 26), rise=(0, 5, 15), end_w=0.35):
    # ring intersections
    dx = (cx_b - cx_a) / 2
    h = math.sqrt(r * r - dx * dx)
    ang = math.degrees(math.atan2(h, dx))          # on ring A, bottom-right intersection angle
    ring_a = arc(cx_a, cy, r, ang + gap, ang - gap + 360)
    top_b = -90
    # ring B: from just after its top-left crossing, clockwise to its top, then the contrail leaves.
    b_tl = 180 + ang                                # top-left crossing on B (screen degrees: 180+ang is lower-left; use -180+ang?)
    b_tl = -(180 - ang)                             # = upper-left crossing
    ring_b1 = arc(cx_b, cy, r, b_tl + gap, top_b)   # short piece up to the top
    ring_b2 = arc(cx_b, cy, r, top_b + 28, b_tl - gap + 360)  # rest of B, under A at upper-left
    top = _pt(cx_b, cy, r, top_b)
    p0 = top
    p1 = (top[0] + lift[0], top[1] - rise[0])
    p2 = (top[0] + lift[1], top[1] - rise[1])
    p3 = (top[0] + lift[2], top[1] - rise[2])
    trail = tapered(p0, p1, p2, p3, stroke, end_w)
    return {'strokes': [ring_a, ring_b1, ring_b2], 'fills': [trail], 'stroke': stroke}

def svg_group(m, color):
    s = ''.join(f'<path d="{d}"/>' for d in m['strokes'])
    f = ''.join(f'<path d="{d}"/>' for d in m['fills'])
    return (f'<g fill="none" stroke="{color}" stroke-width="{m["stroke"]}" stroke-linecap="round">{s}</g>'
            f'<g fill="{color}">{f}</g>')
