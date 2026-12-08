"""Kikkey studio credit wordmark ("kikkey°", Unbounded 500, tracking -0.08em),
baked to outlines so the FlyWed footers never load the studio's web font.

Output: packages/core/src/components/kikkey-wordmark.svg (letters use
currentColor, the degree sign uses var(--kk-deg)).
"""
import os
import re
from textpath import text_path


def tidy(d):
    return re.sub(r'-?\d+\.\d+', lambda m: ('%.1f' % float(m.group())).rstrip('0').rstrip('.'), d)

HERE = os.path.dirname(__file__)
FONT = os.path.join(HERE, 'fonts', 'unbounded-latin-500.woff2')
OUT = os.path.join(HERE, '..', '..', 'packages', 'core', 'src', 'components', 'kikkey-wordmark.svg')
SIZE = 100
TRACK = -0.08


def r(v):
    return round(v, 2)


def main():
    word, adv, m = text_path(FONT, 'kikkey', SIZE, 0, 0, tracking=TRACK)
    deg, dadv, _ = text_path(FONT, '°', SIZE, adv + TRACK * SIZE, 0)
    asc = m['ascender']
    desc = m['descender']  # negative
    # tight box: letters sit on the baseline (y=0); "y" descends
    top = -asc * 0.86
    bottom = -desc * 0.92
    width = adv + TRACK * SIZE + dadv
    vb = f'0 {r(top)} {r(width)} {r(bottom - top)}'
    svg = (
        f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="{vb}" aria-hidden="true" focusable="false">'
        f'<path fill="currentColor" d="{tidy(word)}"/>'
        f'<path fill="var(--kk-deg, #244eff)" d="{tidy(deg)}"/>'
        '</svg>'
    )
    open(OUT, 'w').write(svg)
    print('kikkey wordmark', vb, len(svg), 'bytes')


if __name__ == '__main__':
    main()
