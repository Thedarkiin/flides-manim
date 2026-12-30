"""The two errors of a threshold. healthy ~ N(3, 1), worn ~ N(6, 1) mm/s; every percentage is computed.   python art/seuil.py [draft]"""
import sys
from math import erf, sqrt

from house import *

W, H, BASE, TOP, M0, M1 = 1920, 900, 700, 440, 3.0, 6.0
frame(W, H)
if 'draft' in sys.argv:
    config.frame_rate = 15
SKY = '#1259A6'
X = lambda v: 160 + 180 * v
Phi = lambda z: .5 * (1 + erf(z / sqrt(2)))
bell = lambda v, m: BASE - TOP * np.exp(-(v - m) ** 2 / 2)


def curve(m, color):
    q = VMobject(stroke_color=color, stroke_width=pt(9))
    return q.set_points_as_corners([at(X(v), bell(v, m)) for v in np.linspace(m - 3.4, m + 3.4, 240)])


def area(m, a, b, color):
    vs = np.linspace(a, b, 90)
    q = VMobject(stroke_width=0, fill_color=color, fill_opacity=.42)
    return q.set_points_as_corners([at(X(vs[0]), BASE)] + [at(X(v), bell(v, m)) for v in vs] + [at(X(vs[-1]), BASE), at(X(vs[0]), BASE)])


class Seuil(DeckClip):
    def construct(self):
        self.setup_digits()
        axis = ink_line(120, BASE, 1800, BASE, 4, MUTED)
        name = words('vibration', 1800, BASE + 62, 46, MUTED, 'right')
        blue, red = curve(M0, SKY), curve(M1, HI)
        lb, lr = words('machines saines', 545, 285, 52, SKY, 'right', True), words('machines usées', 1395, 285, 52, HI, 'left', True)
        self.play(Create(axis), FadeIn(name), run_time=.6)
        self.play(Create(blue), FadeIn(lb), run_time=1.0, rate_func=MOVE)
        self.play(Create(red), FadeIn(lr), run_time=1.0, rate_func=MOVE)
        self.stop()

        t = ValueTracker(4.5)
        grow = ValueTracker(0)
        wrong = always_redraw(lambda: area(M0, t.get_value(), M0 + 3.4, SKY).set_fill(opacity=.42 * grow.get_value()))
        missed = always_redraw(lambda: area(M1, M1 - 3.4, t.get_value(), HI).set_fill(opacity=.42 * grow.get_value()))
        line = always_redraw(lambda: ink_line(X(t.get_value()), BASE + 12, X(t.get_value()), BASE + 12 - 560 * grow.get_value(), 9))
        tag = words('seuil', X(4.5), 112, 56, INK, 'center', True)
        tag.add_updater(lambda q: q.set_x(at(X(t.get_value()), 0)[0]))
        a = words('pannes manquées', 160, 850, 48, HI, 'left')
        b = words('fausses alertes', 1010, 850, 48, SKY, 'left')
        na = always_redraw(lambda: self.percent(Phi(t.get_value() - M1), 590, 850, HI, grow.get_value()))
        nb = always_redraw(lambda: self.percent(1 - Phi(t.get_value() - M0), 1390, 850, SKY, grow.get_value()))
        self.add(wrong, missed, line, na, nb)
        self.play(grow.animate.set_value(1), FadeIn(tag), FadeIn(a), FadeIn(b), run_time=.9, rate_func=ENTER)
        self.stop()
        self.play(t.animate.set_value(5.5), run_time=1.5, rate_func=MOVE)
        self.stop()
        self.play(t.animate.set_value(3.5), run_time=1.9, rate_func=MOVE)
        self.wait(.2)

    def setup_digits(self):
        """Each glyph is drawn once, then copied: rebuilding a text at every image is what makes a clip slow."""
        self.font = ImageFont.truetype(os.path.join(DECK, 'css', 'fonts', FACES[600]), 400)
        self.glyph = {(ch, c): words(ch, 0, 0, 72, c, 'left', True) for ch in '0123456789,%' for c in (SKY, HI)}
        self.step = {ch: self.font.getlength('0' if ch.isdigit() else ch) * 72 / 400 for ch in '0123456789,%'}

    def percent(self, p, x, y, color, opacity):
        out = VGroup()
        for ch in ('%.1f' % (100 * p)).replace('.', ',') + ' %':
            if ch == ' ':
                x += 14
                continue
            out.add(self.glyph[ch, color].copy().shift(at(x, y) - at(0, 0)).set_fill(opacity=opacity))
            x += self.step[ch]
        return out


if __name__ == '__main__':
    render(Seuil)
