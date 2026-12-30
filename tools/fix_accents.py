"""Add the French accented letters a display font lacks, built from its own base letters and accent marks.

Usage:  python tools/fix_accents.py css/fonts/display.ttf css/fonts/display-fr.ttf

Many hand-written display fonts cover é but not à è ê ç ô œ...; the browser then draws those letters in a
fallback font, a silent third font in the middle of a title. This tool:
  - lists what is missing among the French letters;
  - builds each one from the font's own glyphs: the base letter plus its grave (`), circumflex (^) or acute (´)
    mark scaled and centred above it; a diaeresis from two copies of the dot of i; a cedilla from a small comma
    under c; i without its dot for î ï; œ / Œ from o and e side by side;
  - writes a new font and lists what is still missing (exit code 1 if anything is).
Check the result by eye on a title slide: hand-drawn marks are approximations. The font's licence must allow
modification for this use; say so to the user.
"""
import sys
from fontTools.ttLib import TTFont
from fontTools.pens.recordingPen import RecordingPen, DecomposingRecordingPen
from fontTools.pens.transformPen import TransformPen
from fontTools.pens.ttGlyphPen import TTGlyphPen
from fontTools.pens.boundsPen import BoundsPen

FRENCH = "àâäçéèêëîïôöùûüÿœæÀÂÄÇÉÈÊËÎÏÔÖÙÛÜŸŒÆ"
PLAN = {  # letter: (base, mark)   mark in grave | circ | acute | dier | cedil
    'à': ('a', 'grave'), 'â': ('a', 'circ'), 'ä': ('a', 'dier'), 'è': ('e', 'grave'), 'ê': ('e', 'circ'), 'ë': ('e', 'dier'),
    'é': ('e', 'acute'), 'î': ('ı', 'circ'), 'ï': ('ı', 'dier'), 'ô': ('o', 'circ'), 'ö': ('o', 'dier'), 'ù': ('u', 'grave'),
    'û': ('u', 'circ'), 'ü': ('u', 'dier'), 'ÿ': ('y', 'dier'), 'ç': ('c', 'cedil'),
    'À': ('A', 'grave'), 'Â': ('A', 'circ'), 'Ä': ('A', 'dier'), 'È': ('E', 'grave'), 'Ê': ('E', 'circ'), 'Ë': ('E', 'dier'),
    'É': ('E', 'acute'), 'Î': ('I', 'circ'), 'Ï': ('I', 'dier'), 'Ô': ('O', 'circ'), 'Ö': ('O', 'dier'), 'Ù': ('U', 'grave'),
    'Û': ('U', 'circ'), 'Ü': ('U', 'dier'), 'Ÿ': ('Y', 'dier'), 'Ç': ('C', 'cedil'),
}
LIGATURES = {'œ': 'oe', 'æ': 'ae', 'Œ': 'OE', 'Æ': 'AE'}


def contours(font, name):
    """The glyph's outline as a list of contours, each a list of pen operations."""
    pen = DecomposingRecordingPen(font.getGlyphSet()); font.getGlyphSet()[name].draw(pen)
    out, cur = [], []
    for op in pen.value:
        cur.append(op)
        if op[0] in ('closePath', 'endPath'):
            out.append(cur); cur = []
    return out


def bounds(font, ops_list):
    bp = BoundsPen(font.getGlyphSet())
    for c in ops_list:
        for op, args in c:
            getattr(bp, op)(*args)
    return bp.bounds


def replay(ops_list, pen):
    for c in ops_list:
        for op, args in c:
            getattr(pen, op)(*args)


def main(src, dst):
    font = TTFont(src); cmap = font.getBestCmap(); gname = lambda ch: cmap.get(ord(ch))
    missing = [c for c in FRENCH if ord(c) not in cmap]
    print('missing before:', ''.join(missing) or 'none')
    if not missing:
        font.save(dst); return 0
    glyf, hmtx = font['glyf'], font['hmtx']
    marks = {}
    if gname('`'): marks['grave'] = contours(font, gname('`'))
    if gname('^'): marks['circ'] = contours(font, gname('^'))
    if gname('´'): marks['acute'] = contours(font, gname('´'))
    if gname('i'):                                            # the dot of i = its highest contour; the rest is ı
        ic = contours(font, gname('i'))
        if len(ic) >= 2:
            ic.sort(key=lambda c: bounds(font, [c])[3])
            marks['dot'], dotless = ic[-1], ic[:-1]
        else:
            dotless = ic
    if gname(','): marks['comma'] = contours(font, gname(','))
    built = []
    for ch in missing:
        pen = TTGlyphPen(font.getGlyphSet())
        if ch in LIGATURES:
            a, b = LIGATURES[ch]
            if not (gname(a) and gname(b)): continue
            ca, cb = contours(font, gname(a)), contours(font, gname(b))
            wa = hmtx[gname(a)][0]; overlap = int(wa * 0.18)
            replay(ca, pen); replay(cb, TransformPen(pen, (1, 0, 0, 1, wa - overlap, 0)))
            adv = wa - overlap + hmtx[gname(b)][0]
        else:
            base, mark = PLAN[ch]
            if base == 'ı':
                if 'dot' not in marks: continue
                bc, adv = dotless, hmtx[gname('i')][0]
            else:
                if not gname(base): continue
                bc, adv = contours(font, gname(base)), hmtx[gname(base)][0]
            bx0, by0, bx1, by1 = bounds(font, bc)
            cx, w = (bx0 + bx1) / 2, bx1 - bx0
            replay(bc, pen)
            if mark == 'dier':
                if 'dot' not in marks: continue
                d = marks['dot']; dx0, dy0, dx1, dy1 = bounds(font, [d]); dw = dx1 - dx0
                gap = max(w * 0.18, dw * 0.6); top = by1 + 60
                for sx in (cx - gap / 2 - dw / 2, cx + gap / 2 - dw / 2):
                    replay([d], TransformPen(pen, (1, 0, 0, 1, sx - dx0, top - dy0)))
            elif mark == 'cedil':
                if 'comma' not in marks: continue
                m = marks['comma']; mx0, my0, mx1, my1 = bounds(font, m); s = 0.55
                tx, ty = cx - s * (mx0 + mx1) / 2, by0 - s * my1 + 30
                replay(m, TransformPen(pen, (s, 0, 0, s, tx, ty)))
            else:
                if mark not in marks: continue
                m = marks[mark]; mx0, my0, mx1, my1 = bounds(font, m)
                s = min(1.0, 0.62 * max(w, 300) / (mx1 - mx0))
                tx, ty = cx - s * (mx0 + mx1) / 2, by1 + 70 - s * my0
                replay(m, TransformPen(pen, (s, 0, 0, s, tx, ty)))
        name = 'uni%04X' % ord(ch)
        g = pen.glyph(); g.recalcBounds(glyf)
        if name not in font.getGlyphOrder(): font.getGlyphOrder().append(name)
        glyf[name] = g
        hmtx[name] = (int(adv), int(getattr(g, 'xMin', 0)))
        for t in font['cmap'].tables:
            if t.isUnicode(): t.cmap[ord(ch)] = name
        built.append(ch)
    font.setGlyphOrder(font.getGlyphOrder())
    if 'maxp' in font: font['maxp'].numGlyphs = len(font.getGlyphOrder())
    font.save(dst)
    left = [c for c in FRENCH if ord(c) not in TTFont(dst).getBestCmap()]
    print('built:', ''.join(built))
    print('still missing:', ''.join(left) or 'none')
    return 1 if left else 0


if __name__ == '__main__':
    sys.exit(main(sys.argv[1], sys.argv[2]) if len(sys.argv) == 3 else __doc__)
