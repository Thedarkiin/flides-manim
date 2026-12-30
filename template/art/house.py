"""Manim in the deck's own style: colours and fonts are read from css/house.css, css/kraft.css and css/deck.css. For maths only.

    from house import *
    frame(1920, 900)                                          # the picture: 1920 wide, y downwards, shown 804 px wide on the slide
    class Seuil(DeckClip):
        def construct(self):
            self.play(Create(ink_line(120, 700, 1800, 700))); self.stop()       # waits for the presenter's next key press
            self.play(...)

Render from the deck folder:   python art/<name>.py [draft]
It writes media/<name>.mp4 and prints the <video> line to paste, with the exact stops. A complete example: examples/explain/art/seuil.py.
A text rebuilt at every image makes the render crawl: draw each digit once and copy it (Seuil.percent).
"""
import os
import re
import shutil
import sys

import manimpango
from manim import *                                        # noqa: F401,F403
from PIL import ImageFont

DECK = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
FACES = {500: 'Lato-Regular.ttf', 600: 'Lato-Bold.ttf'}


def _colours():
    with open(os.path.join(DECK, 'index.html'), encoding='utf-8') as f:
        html = re.sub(r'<!--.*?-->', '', f.read(), flags=re.S)
    out = {}
    for name in ('house', 'kraft', 'deck'):
        if 'css/%s.css' % name not in html:
            continue
        with open(os.path.join(DECK, 'css', name + '.css'), encoding='utf-8') as f:
            css = re.sub(r'/\*.*?\*/', '', f.read(), flags=re.S)
        for block in re.findall(r':root\s*\{(.*?)\}', css, flags=re.S):
            out.update(re.findall(r'--([\w-]+):\s*(#[0-9a-fA-F]{6})\b', block))
    return out


C = _colours()
BG, INK, MUTED, ACC, HI, ALT, CARD = (C[k] for k in ('bg', 'text', 'muted', 'accent', 'hi', 'alt', 'card'))
CW, CH = 1920, 980                                         # the drawing units; call frame(w, h) for another scene size


def frame(w, h):
    """Same size as the scene the clip takes over (its `size` in js/scenes.js)."""
    global CW, CH
    CW, CH = w, h
    config.pixel_width, config.pixel_height = w, h
    config.frame_width, config.frame_height = 16.0, 16.0 * h / w
    config.frame_rate = 60
    config.background_color = BG


frame(CW, CH)
for _f in FACES.values():
    manimpango.register_font(os.path.join(DECK, 'css', 'fonts', _f))


def u(length):
    """A canvas length in Manim units."""
    return length * 16.0 / CW


def at(x, y):
    """A canvas point (origin top left, y downwards) in Manim coordinates."""
    return np.array([u(x - CW / 2), u(CH / 2 - y), 0.0])


def pt(px):
    """A canvas line width in Manim's stroke width (hundredths of a unit)."""
    return u(px) * 100


def ink_line(x0, y0, x1, y1, width=4, color=None):
    q = Line(at(x0, y0), at(x1, y1), stroke_width=pt(width), color=color or INK)
    q.cap_style = CapStyleType.ROUND
    return q


def disc(x, y, r, fill, line=1.0):
    """K.disc: a filled circle with the kit's 4-unit outline (times `line`)."""
    return Circle(radius=u(r), fill_color=fill, fill_opacity=1, stroke_color=INK, stroke_width=pt(4 * line)).move_to(at(x, y))


def words(s, x, y, size=44, color=None, align='left', bold=False):
    """K.write: the same text at the same place, y being the baseline."""
    font = ImageFont.truetype(os.path.join(DECK, 'css', 'fonts', FACES[600 if bold else 500]), 400)
    k = size / 400
    l, t, r, b = font.getbbox(s, anchor='ls')
    x0 = x - {'left': 0, 'center': .5, 'right': 1}[align] * font.getlength(s) * k
    q = Text(s, font='Lato', weight='BOLD' if bold else 'NORMAL', color=color or INK, disable_ligatures=True)
    q.stretch_to_fit_width(u((r - l) * k)).stretch_to_fit_height(u((b - t) * k))
    return q.move_to(at(x0 + (l + r) / 2 * k, y + (t + b) / 2 * k))


def rnd(i):
    """K.rnd: the kit's fixed "random" numbers, identical here."""
    x = np.sin(i * 127.1 + 311.7) * 43758.5453
    return float(x - np.floor(x))


ENTER, MOVE = rate_functions.ease_out_cubic, rate_functions.ease_in_out_cubic


class DeckClip(Scene):
    """A scene with stops for the presenter."""
    def setup(self):
        self.stops = []

    def stop(self):
        self.wait(.1)                                      # a still moment, so that the pause falls on a finished picture
        self.stops.append(round(self.renderer.time - .05, 3))


def render(cls, beat=0):
    """Render at 60 images a second into media/<name>.mp4 and print the line for index.html."""
    tmp = os.path.join(DECK, 'art', '.manim')
    config.media_dir, config.output_file, config.verbosity = tmp, cls.__name__.lower(), 'WARNING'
    scene = cls()
    scene.render()
    name = cls.__name__.lower() + '.mp4'
    os.makedirs(os.path.join(DECK, 'media'), exist_ok=True)
    shutil.copyfile(str(scene.renderer.file_writer.movie_file_path), os.path.join(DECK, 'media', name))
    shutil.rmtree(tmp, ignore_errors=True)
    sys.stdout.write('<video class="led" data-src="media/%s" data-beat="%d" data-stops="%s" style="aspect-ratio: %d / %d" data-overlap-ok muted playsinline preload="auto"></video>\n'
                     % (name, beat, ','.join('%g' % s for s in scene.stops), CW, CH))
