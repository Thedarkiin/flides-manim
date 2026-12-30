"""Spiral layout for a Flides deck: prints data-x / data-y for every slide and the overview.

Usage:  python tools/spiral.py 1 5 3 3 5 3 b2
        (slides per section, the title counted as its own section of 1; bN adds N backup slides in a row below)

Why a spiral: rows (right, right, right, then down) read as a mechanical order; on a spiral every move
turns a little. Why this spiral: an Archimedean one, r = r0 + b*theta, keeps a constant gap between its
arms, so the canvas stays compact and the overview shows slides about twice as large as a golden
(logarithmic) spiral, which grows too fast (overview scale about 9 instead of 18 for 20 slides).

The script searches the start radius, arm spacing and step for the most compact layout in which no two
frames overlap. Each section's name slide sits just above the first slide of its section.
Exit code 1 if no layout without overlap was found.
"""
import math
import re
import sys

W, H, MARGIN = 900, 620, 60                    # slide frame
NAME_SCALE = 1.5                                # section-name slides: data-scale, so they read on the overview
NAME_W, NAME_H = W * NAME_SCALE, 160 * NAME_SCALE   # their size on the canvas (160 px tall at scale 1)
NAME_ABOVE = H / 2 + NAME_H / 2 + 180           # centre-to-centre: the name sits well above its section, never at the edge of the screen


def build(sizes, r0, arm, gap, sgap):
    b = arm / (2 * math.pi)

    def pt(th):
        r = r0 + b * th
        return r * math.cos(th), r * math.sin(th)

    def advance(th, dist):
        x0, y0 = pt(th)
        walked = 0.0
        while walked < dist:
            th += 0.002
            x1, y1 = pt(th)
            walked += math.hypot(x1 - x0, y1 - y0)
            x0, y0 = x1, y1
        return th

    th, slides = 0.0, []
    for k, n in enumerate(sizes):
        if k:
            th = advance(th, gap + sgap)
        for i in range(n):
            if i:
                th = advance(th, gap)
            x, y = pt(th)
            slides.append((k, i, round(x), round(y)))
        if k:
            fx, fy = slides[-n][2], slides[-n][3]
            slides.append((k, 'name', fx, round(fy - NAME_ABOVE)))
    return slides


def overlaps(slides):
    bad = []
    for a in range(len(slides)):
        for c in range(a + 1, len(slides)):
            sa, sc = slides[a], slides[c]
            if sa[0] == sc[0] and 'name' in (sa[1], sc[1]) and 0 in (sa[1], sc[1]):
                continue                        # a name slide touching its own first slide is intended
            ha, wa = (NAME_H, NAME_W) if sa[1] == 'name' else (H, W)
            hc, wc = (NAME_H, NAME_W) if sc[1] == 'name' else (H, W)
            if abs(sa[2] - sc[2]) < (wa + wc) / 2 + MARGIN and abs(sa[3] - sc[3]) < (ha + hc) / 2 + MARGIN:
                bad.append((sa[:2], sc[:2]))
    return bad


def frame(slides):
    xs = [s[2] for s in slides]
    top = min(s[3] - (NAME_H if s[1] == 'name' else H) / 2 for s in slides)
    bottom = max(s[3] for s in slides) + H / 2
    cx, cy = (min(xs) + max(xs)) / 2, (top + bottom) / 2
    scale = max((max(xs) - min(xs) + NAME_W) / W, (bottom - top) / H) * 1.06
    return round(cx), round(cy), scale


if __name__ == '__main__':
    args = sys.argv[1:]
    if not all(re.fullmatch(r'b?\d+', a) for a in args):
        sys.exit(__doc__)
    backups = sum(int(a[1:]) for a in args if a.startswith('b'))      # e.g. b3: three backup slides
    sizes = [int(a) for a in args if not a.startswith('b')] or [1, 5, 3, 3, 5, 3]
    best = None
    for r0 in range(300, 2101, 150):
        for arm in range(1100, 2601, 100):
            for gap in (1000, 1050, 1100, 1150, 1200):
                for sgap in (0, 150, 300):
                    s = build(sizes, r0, arm, gap, sgap)
                    if overlaps(s):
                        continue
                    sc = frame(s)[2]
                    if best is None or sc < best[0]:
                        best = (sc, s, (r0, arm, gap, sgap))
    if best is None:
        print('no layout without overlap: split the deck or raise the search ranges')
        sys.exit(1)
    _, slides, params = best
    for k, i, x, y in slides:
        extra = f' data-scale="{NAME_SCALE}"' if i == 'name' else ''
        print(f'section {k} slide {i}: data-x="{x}" data-y="{y}"{extra}')
    if backups:                                    # backup slides: a row under the spiral, outside the flow
        xs = [s[2] for s in slides]
        tops = [s[3] - (NAME_H if s[1] == 'name' else H) / 2 for s in slides]
        span = max(s[3] for s in slides) + H / 2 - min(tops)
        y = round(max(s[3] for s in slides) + H / 2 + 0.6 * span)   # below the overview's frame, so they never peek in
        step = 1.8 * W                                # wide enough that a 16:9 screen never shows the next backup
        x0 = (min(xs) + max(xs)) / 2 - (backups - 1) * step / 2
        for j in range(backups):
            x = round(x0 + j * step)
            slides.append(('backup', j, x, y))
            print(f'backup {j}: data-x="{x}" data-y="{y}" data-fixed="1"')
    cx, cy, sc = frame([s for s in slides if s[0] != 'backup'])   # the overview frames the talk; backups are reached by links
    print(f'overview: data-x="{cx}" data-y="{cy}" data-scale="{sc:.2f}"   (r0, arm, gap, section gap = {params})')
