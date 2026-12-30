"""Colours for one deck, from its subject: two hues in, every role out, contrasts checked.

Usage:  python tools/palette.py <main #RRGGBB> <highlight #RRGGBB> [--white]
        main: the colour of the subject or of the user's identity; highlight: the one colour kept for "look here"
        --white: plain white paper (academic defense, legal or medical subject)

Prints the variables to paste in css/deck.css, light slides and dark slides. A colour too pale or too dark for its role
is moved in lightness only, its hue stays; the ratio is written beside it. Needs nothing but Python.
"""
import colorsys
import sys


def rgb(h):
    h = h.lstrip('#')
    if len(h) != 6:
        sys.exit('stop: write colours as #RRGGBB')
    return [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]


def hexa(c):
    return '#' + ''.join('%02X' % round(max(0, min(1, v)) * 255) for v in c)


def lum(c):
    f = [v / 12.92 if v <= .04045 else ((v + .055) / 1.055) ** 2.4 for v in c]
    return .2126 * f[0] + .7152 * f[1] + .0722 * f[2]


def ratio(a, b):
    x, y = sorted((lum(a), lum(b)))
    return (y + .05) / (x + .05)


def tone(c, light, sat=1):                       # same hue, another lightness
    h, _, s = colorsys.rgb_to_hls(*c)
    return list(colorsys.hls_to_rgb(h, light, min(1, s * sat)))


def fit(c, bg, least):                           # nearest lightness that reaches the contrast on this background
    h, l, s = colorsys.rgb_to_hls(*c)
    d = -1 if lum(bg) > .18 else 1
    while ratio([round(v * 255) / 255 for v in colorsys.hls_to_rgb(h, l, s)], bg) < least and 0 < l < 1:
        l = max(0, min(1, l + d * .01))
    return list(colorsys.hls_to_rgb(h, l, s))


def block(name, bg, main, hi, dark):
    s = colorsys.rgb_to_hls(*main)[2]
    base = main if s > .05 else [.5, .5, .5]
    ink = tone(base, .95 if dark else .12, .35)
    roles = [('text', ink, 7), ('title', ink, 7), ('muted', tone(base, .75 if dark else .33, .25), 4.5), ('accent', main, 4.5), ('hi', hi, 4.5), ('alt', tone(base, .6 if dark else .5, .2), 3)]
    out = ['  --bg: %s; --card: %s; --line: %s;' % (hexa(bg), hexa(tone(base, .17, .5) if dark else [1, 1, 1]), hexa(tone(base, .3, .4) if dark else tone(base, .85, .25)))]
    for role, c, least in roles:
        c = fit(c, bg, least)
        out.append('  --%s: %s;   /* %.1f:1 */' % (role, hexa(c), ratio(rgb(hexa(c)), bg)))
    best = lambda c: max(([1, 1, 1], tone(base, .1, .5)), key=lambda x: ratio(x, c))      # words written on a filled shape
    for role, c in (('on-accent', fit(main, bg, 4.5)), ('on-hi', fit(hi, bg, 4.5))):
        out.append('  --%s: %s;   /* %.1f:1 on it */' % (role, hexa(best(c)), ratio(best(c), c)))
    return '%s {\n%s\n}' % (name, '\n'.join(out))


def main(a, b, white=False):
    m, h = rgb(a), rgb(b)
    hm, _, sm = colorsys.rgb_to_hls(*m)
    hh, _, sh = colorsys.rgb_to_hls(*h)
    gap = abs(hm - hh) * 360
    gap = min(gap, 360 - gap)
    if sm > .15 and sh > .15 and gap < 40:
        print('/* warning: the two hues are only %d degrees apart: the highlight will not stand out */' % gap, file=sys.stderr)
    paper = [1, 1, 1] if white else tone(m if sm > .05 else [.5, .5, .5], .965, .45)
    paper, night = rgb(hexa(paper)), rgb(hexa(tone(m, .11, .75)))
    print(block(':root', paper, m, h, False))
    print(block('.dark, .step[data-tone="dark"]', night, m, h, True))


if __name__ == '__main__':
    args = [x for x in sys.argv[1:] if x != '--white']
    if len(args) != 2:
        sys.exit(__doc__)
    main(args[0], args[1], '--white' in sys.argv)
