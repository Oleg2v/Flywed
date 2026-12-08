"""Build logo files for both homepage variants.

  python3 tools/brand/build-brand.py           # writes SVGs into apps/variant-*/public/brand
  node tools/brand/rasterize.mjs               # PNG/ICO from those SVGs

Everything is outlined (no font dependency), so the files work anywhere.
"""
import json
import math
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(os.path.dirname(HERE))
sys.path.insert(0, HERE)
from textpath import text_path  # noqa: E402
import mark_a  # noqa: E402


def write(path, content):
    os.makedirs(os.path.dirname(path), exist_ok=True)
    with open(path, 'w', encoding='utf-8') as fh:
        fh.write(content)


def svg(view_box, body, title, w=None, h=None, extra=''):
    size = f' width="{w}" height="{h}"' if w else ''
    return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="{view_box}"{size} role="img" aria-label="{title}"{extra}>'
            f'<title>{title}</title>{body}</svg>\n')


# ---------------------------------------------------------------- Variant A
A = {
    'ink': '#1E1B2E',
    'paper': '#F6EEE3',
    'gold': '#D9A45B',
    'gold_light': '#F2C47E',
}


def build_a():
    out = os.path.join(ROOT, 'apps/variant-a/public/brand')
    m = mark_a.mark()
    # Tight box around the mark (rings r=15 at y=40, trail tip near y=10).
    mx0, my0, mw, mh = 8.6, 8.4, 63.4, 49.8

    def mark_svg(color, name, bg=None):
        body = ''
        if bg:
            body += f'<rect x="{mx0}" y="{my0}" width="{mw}" height="{mh}" fill="{bg}"/>'
        body += mark_a.svg_group(m, color)
        write(os.path.join(out, name), svg(f'{mx0} {my0} {mw} {mh}', body, 'FlyWed'))

    mark_svg(A['ink'], 'mark-dark.svg')            # for light backgrounds
    mark_svg(A['gold_light'], 'mark-light.svg')    # for dark backgrounds
    mark_svg(A['gold'], 'mark-gold.svg')

    font = os.path.join(HERE, 'fonts/bona-nova-latin-400-italic.woff2')
    size = 64
    d, adv, met = text_path(font, 'FlyWed', size, x=0, y=0, tracking=-0.005)
    cap = met['capHeight']
    # Lockup: mark height = 1.5 x cap height, optically centred on the cap height.
    k = (cap * 1.55) / mh
    gap = cap * 0.30
    mark_w = mw * k
    asc, desc = met['ascender'] * 0.80, -met['descender'] * 0.95
    lock_w = mark_w + gap + adv
    mark_y = -cap / 2 - (mh * k) / 2 - cap * 0.02
    top = min(mark_y, -asc)
    height = max(mark_y + mh * k, desc) - top

    def lockup(mark_color, word_color, name):
        body = (f'<g class="logo-mark" transform="translate(0 {mark_y:.2f}) scale({k:.4f}) translate({-mx0} {-my0})">'
                f'{mark_a.svg_group(m, mark_color)}</g>'
                f'<path fill="{word_color}" transform="translate({mark_w + gap:.2f} 0)" d="{d}"/>')
        write(os.path.join(out, name), svg(f'-1 {top - 1:.2f} {lock_w + 2:.2f} {height + 2:.2f}', body, 'FlyWed'))

    lockup(A['gold'], A['ink'], 'logo-dark.svg')          # on light backgrounds
    lockup(A['gold_light'], A['paper'], 'logo-light.svg')  # on dark backgrounds
    lockup(A['ink'], A['ink'], 'logo-mono-dark.svg')
    lockup(A['paper'], A['paper'], 'logo-mono-light.svg')
    # Inline version for the site header: colours come from CSS (currentColor + .logo-mark).
    lockup('currentColor', 'currentColor', '../../src/assets/logo-inline.svg')
    # Wordmark alone
    write(os.path.join(out, 'wordmark-dark.svg'),
          svg(f'-1 {-asc - 1:.2f} {adv + 2:.2f} {asc + desc + 2:.2f}', f'<path fill="{A["ink"]}" d="{d}"/>', 'FlyWed'))

    # Favicon: rounded ink tile, gold mark, scaled for legibility at 16px.
    fm = mark_a.mark(stroke=4.6, gap=12, lift=(9, 16, 22), rise=(0, 5, 13), end_w=1.2)
    fav = (f'<rect width="64" height="64" rx="14" fill="{A["ink"]}"/>'
           f'<g transform="translate(32 32.5) scale(0.86) translate(-37.4 -33.5)">{mark_a.svg_group(fm, A["gold_light"])}</g>')
    write(os.path.join(ROOT, 'apps/variant-a/public/favicon.svg'), svg('0 0 64 64', fav, 'FlyWed'))
    # Maskable/app icon: more padding (safe zone 80%).
    app = (f'<rect width="64" height="64" fill="{A["ink"]}"/>'
           f'<g transform="translate(32 32.5) scale(0.66) translate(-37.4 -33.5)">{mark_a.svg_group(fm, A["gold_light"])}</g>')
    write(os.path.join(out, 'app-icon.svg'), svg('0 0 64 64', app, 'FlyWed'))
    return {'lockup_ratio': (lock_w + 2) / (height + 2)}


if __name__ == '__main__':
    info = {'a': build_a()}
    print(json.dumps(info))
