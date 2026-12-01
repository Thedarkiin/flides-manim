"""Artwork engine for Flides decks: two-tone dithering, ASCII art, palette tinting.

Every piece is rendered for the 900 x 620 slide frame at 2x (1800 x 1240) and
fades to exactly the deck background, so slides float on the canvas with no
visible edges. Only numpy and Pillow are needed.

    from engine import Piece
    p = Piece(bg="#0f1f2b", ink="#cfe3a8")
    art = p.dither("img/source/x.jpg", region=(0.42, 0, 1, 1), focus=(0.5, 0.4), cell=3)
    p.save(art, "img/x.webp")
"""
import numpy as np
from PIL import Image, ImageDraw, ImageFont, ImageOps, ImageFilter

W, H = 1800, 1240                  # 2x the 900 x 620 slide frame

BAYER8 = np.array([
    [0, 32, 8, 40, 2, 34, 10, 42], [48, 16, 56, 24, 50, 18, 58, 26],
    [12, 44, 4, 36, 14, 46, 6, 38], [60, 28, 52, 20, 62, 30, 54, 22],
    [3, 35, 11, 43, 1, 33, 9, 41], [51, 19, 59, 27, 49, 17, 57, 25],
    [15, 47, 7, 39, 13, 45, 5, 37], [63, 31, 55, 23, 61, 29, 53, 21]], dtype=np.float32) / 64.0


def hex2rgb(h):
    h = h.lstrip('#'); return np.array([int(h[i:i + 2], 16) for i in (0, 2, 4)], dtype=np.float32)


class Piece:
    def __init__(self, bg, ink, accent=None):
        self.bg, self.ink = hex2rgb(bg), hex2rgb(ink)
        self.accent = hex2rgb(accent) if accent else None

    # ---------- placement ----------
    def _fit(self, src, region, focus, zoom=1.0):
        """Crop the source to the region's aspect around `focus` (fractions of the source), resize to the region."""
        im = Image.open(src).convert("L") if isinstance(src, str) else src.convert("L")
        x0, y0, x1, y1 = region
        rw, rh = int((x1 - x0) * W), int((y1 - y0) * H)
        sw, sh = im.size
        target = rw / rh
        cw = min(sw, sh * target) / zoom; ch = cw / target
        cx, cy = focus[0] * sw, focus[1] * sh
        left = min(max(cx - cw / 2, 0), sw - cw); top = min(max(cy - ch / 2, 0), sh - ch)
        im = im.crop((int(left), int(top), int(left + cw), int(top + ch)))
        return im, (int(x0 * W), int(y0 * H), rw, rh)

    def _feather(self, rw, rh, edge, sides):
        """Mask 1 inside, fading to 0 over `edge` (fraction of width/height) on the listed sides."""
        m = np.ones((rh, rw), np.float32)
        ex, ey = max(1, int(edge * rw)), max(1, int(edge * rh))
        ramp = lambda n: (np.linspace(0, 1, n) ** 1.6)
        if 'l' in sides: m[:, :ex] *= ramp(ex)[None, :]
        if 'r' in sides: m[:, -ex:] *= ramp(ex)[::-1][None, :]
        if 't' in sides: m[:ey, :] *= ramp(ey)[:, None]
        if 'b' in sides: m[-ey:, :] *= ramp(ey)[::-1][:, None]
        return m

    def _compose(self, tone, box, edge, sides, strength):
        """tone: float array 0..1 (1 = ink colour). Paste into a full frame of bg with feathered edges."""
        x, y, rw, rh = box
        frame = np.zeros((H, W), np.float32)
        frame[y:y + rh, x:x + rw] = tone * self._feather(rw, rh, edge, sides) * strength
        rgb = self.bg[None, None, :] * (1 - frame[..., None]) + self.ink[None, None, :] * frame[..., None]
        return Image.fromarray(np.clip(rgb, 0, 255).astype(np.uint8))

    # ---------- styles ----------
    def dither(self, src, region=(0, 0, 1, 1), focus=(.5, .5), zoom=1.0, cell=3, contrast=1.15,
               gamma=1.0, method="bayer", invert=False, edge=.18, sides="lrtb", strength=.92):
        """Two-tone dither: ink dots on the background. `cell` = size of one dot in 2x pixels."""
        im, box = self._fit(src, region, focus, zoom)
        x, y, rw, rh = box
        small = im.resize((max(1, rw // cell), max(1, rh // cell)), Image.LANCZOS)
        small = ImageOps.autocontrast(small, cutoff=1)
        g = np.asarray(small, np.float32) / 255.0
        g = np.clip((g - .5) * contrast + .5, 0, 1) ** gamma
        if invert: g = 1 - g
        if method == "fs":
            g = g.copy(); h_, w_ = g.shape
            for j in range(h_):
                for i in range(w_):
                    o = g[j, i]; n = 1.0 if o > .5 else 0.0; e = o - n; g[j, i] = n
                    if i + 1 < w_: g[j, i + 1] += e * 7 / 16
                    if j + 1 < h_:
                        if i > 0: g[j + 1, i - 1] += e * 3 / 16
                        g[j + 1, i] += e * 5 / 16
                        if i + 1 < w_: g[j + 1, i + 1] += e * 1 / 16
            bits = g
        else:
            t = np.tile(BAYER8, (g.shape[0] // 8 + 1, g.shape[1] // 8 + 1))[:g.shape[0], :g.shape[1]]
            bits = (g > t).astype(np.float32)
        tone = np.asarray(Image.fromarray((bits * 255).astype(np.uint8)).resize((rw, rh), Image.NEAREST), np.float32) / 255
        return self._compose(tone, box, edge, sides, strength)

    def ascii(self, src, region=(0, 0, 1, 1), focus=(.5, .5), zoom=1.0, cols=150,
              chars=" .'`^,:;Il!i~+_-?][}{1)(|/tfjrxnuvczXYUJCLQ0OZmwqpdbkhao*#MW&8%B@$",
              font="consola.ttf", contrast=1.2, invert=False, edge=.15, sides="lrtb", strength=.95):
        """Detailed ASCII rendering: each character's density follows the image brightness."""
        im, box = self._fit(src, region, focus, zoom)
        x, y, rw, rh = box
        cw = rw / cols; fs = max(6, int(cw * 1.7)); rows = int(rh / (fs * 1.0))
        g = np.asarray(ImageOps.autocontrast(im.resize((cols, rows), Image.LANCZOS), cutoff=1), np.float32) / 255
        g = np.clip((g - .5) * contrast + .5, 0, 1)
        if invert: g = 1 - g
        try: f = ImageFont.truetype(font, fs)
        except OSError: f = ImageFont.load_default()
        canvas = Image.new("L", (rw, rh), 0); d = ImageDraw.Draw(canvas)
        n = len(chars) - 1
        for r in range(rows):
            line = "".join(chars[int(v * n)] for v in g[r])
            d.text((0, r * fs), line, fill=255, font=f)
        tone = np.asarray(canvas, np.float32) / 255
        return self._compose(tone, box, edge, sides, strength)

    def tint(self, src, region=(0, 0, 1, 1), focus=(.5, .5), zoom=1.0, invert=False, contrast=1.1,
             edge=.15, sides="lrtb", strength=1.0, keep_pixels=False):
        """Map an existing image (e.g. the user's asset) onto the two inks, keeping its own texture."""
        im, box = self._fit(src, region, focus, zoom)
        x, y, rw, rh = box
        im = ImageOps.autocontrast(im, cutoff=1)
        im = im.resize((rw, rh), Image.NEAREST if keep_pixels else Image.LANCZOS)
        g = np.clip((np.asarray(im, np.float32) / 255 - .5) * contrast + .5, 0, 1)
        if invert: g = 1 - g
        return self._compose(g, box, edge, sides, strength)

    @staticmethod
    def save(img, path, preview=None):
        img.save(path, "WEBP", lossless=True)
        if preview: img.resize((W // 4, H // 4), Image.NEAREST).save(preview)
