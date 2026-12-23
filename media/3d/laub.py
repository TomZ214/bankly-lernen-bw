"""Pflanzenbilder für Bäume, Büsche, Farne und Blumen: public/lauf/boden-laub.webp (1024 x 1024).
Grün = Helligkeit im Blatt (0 ist Luft, Blätter beginnen bei etwa .35), Rot = Farbabweichung je Blatt, Blau = Blüte statt Blatt."""
import os, numpy as np
from PIL import Image
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../public/lauf/boden-laub.webp')
SS = 2
class Bild:
    def __init__(s, w, h, seed=1):
        s.w, s.h = w * SS, h * SS; s.a = np.zeros((s.h, s.w, 3), 'f4'); s.a[..., 0] = .5; s.r = np.random.default_rng(seed)
    def leaf(s, x, y, l, w, ang, shade, hue=.5, special=0., rib=.12, tip=.9, shadow=.62, round_=.8, fold=.1):
        """Blatt mit Fuß bei x, y (0..1, y nach oben), Länge und Breite in Teilen der Bildbreite, ang 0 zeigt nach oben."""
        W = s.w; px, py, L, B = x * W, s.h - y * W, l * W, w * W / 2; dx, dy = np.sin(ang), -np.cos(ang); m = 6 * SS
        cx, cy, R = px + dx * L / 2, py + dy * L / 2, L / 2 + B + m
        x0, x1, y0, y1 = int(max(0, cx - R)), int(min(s.w, cx + R + 1)), int(max(0, cy - R)), int(min(s.h, cy + R + 1))
        if x1 <= x0 or y1 <= y0: return
        Y, X = np.mgrid[y0:y1, x0:x1]; X = X + .5 - px; Y = Y + .5 - py; t = (X * dx + Y * dy) / L; q = X * -dy + Y * dx
        tt = np.clip(t, 0, 1); half = B * np.power(np.clip(np.sin(np.pi * np.power(tt, tip)), 0, 1), round_) + .4
        d = half - np.abs(q); d = np.where((t < 0) | (t > 1), -np.hypot(np.minimum(np.abs(t), np.abs(t - 1)) * L, q) - .5, d)
        c = np.clip(d / SS + .5, 0, 1); part = s.a[y0:y1, x0:x1]
        under = np.clip((d + 5 * SS) / (5 * SS), 0, 1) * (1 - c); part[..., 1] *= 1 - under * (1 - shadow)
        e = np.clip(np.abs(q) / (B + .1), 0, 1); v = shade * (.84 + .22 * tt) * (1 + fold * np.sign(q) * np.clip(np.abs(q) / SS, 0, 1)) * (1 - rib * np.exp(-(q / (1.1 * SS)) ** 2) * (t < .92))
        v *= .92 + .14 * e; v = np.clip(v, .36, 1)
        for k, val in enumerate((hue, v, special)): part[..., k] = part[..., k] * (1 - c) + val * c
    def twig(s, x, y, l, ang, w=.012, shade=.4): s.leaf(x, y, l, w, ang, shade, .1, 0, rib=0, tip=.5, round_=.35)
    def done(s):
        a = s.a.reshape(s.h // SS, SS, s.w // SS, SS, 3).mean((1, 3)); return a
def laub(size=512, n=150, leaf=.17, wide=.62, seed=3, rad=.4, flat=1.):
    b = Bild(size, size, seed); r = b.r
    for i in range(7): b.twig(.5, .5, .3, i * .9 + r.random(), .012)
    for i in range(n):
        k = i / n; a = r.random() * 6.283; d = np.sqrt(1 - k * .96) * rad * (.82 + .25 * r.random()) ; x, y = .5 + np.sin(a) * d * .98, .5 + np.cos(a) * d * flat
        out = a + r.normal() * .75; L = leaf * (.7 + .5 * r.random()); x -= np.sin(out) * L * .55; y -= np.cos(out) * L * .55
        if not (.02 < x + np.sin(out) * L < .98 and .02 < y + np.cos(out) * L < .98): continue
        b.leaf(x, y, L, L * wide * (.8 + .4 * r.random()), out, .5 + .42 * k * (.75 + .5 * r.random()) + .12 * (y - .5), r.random())
    return b
def tanne(size=512):
    b = Bild(size, size, 5); r = b.r
    def spray(x, y, l, ang, k, needles):
        b.twig(x, y, l, ang, .02 * k, .42)
        for i in range(needles):
            t = (i + r.random()) / needles; sd = 1 if i % 2 else -1; e = .5 + .5 * np.sin(np.pi * min(1, t * .9 + .15)); a = ang + sd * (1.05 - .55 * t) + r.normal() * .1
            b.leaf(x + np.sin(ang) * l * t, y + np.cos(ang) * l * t, .075 * e * (1.12 - .35 * t) * (.8 + .35 * r.random()), .017, a, .5 + .38 * t + r.random() * .14, r.random(), rib=0, round_=.55, shadow=.8, fold=0)
    # Seitenzweige von unten nach oben, der Haupttrieb liegt oben auf
    for i in range(15):
        t = i / 15; sd = 1 if i % 2 else -1; l = (.42 * np.sin(np.pi * (t * .74 + .2)) + .03); spray(.5, .03 + t * .8, l, sd * (1.02 - .42 * t) + r.normal() * .05, 1, 46)
    spray(.5, .01, .93, 0, 1.4, 100); return b
def farn():
    b = Bild(256, 512, 7); r = b.r; b.twig(.5, .0, 1.92, 0, .028, .5)
    for i in range(46):
        t = i / 46; sd = 1 if i % 2 else -1; l = .46 * np.sin(np.pi * np.clip(t * .8 + .17, 0, 1)) ** .8 + .02; y = .1 + t * 1.8; a = sd * (1.35 - .5 * t)
        for j in range(9):
            u = (j + .5) / 9; q = 1 if j % 2 else -1; b.leaf(.5 + np.sin(a) * l * u, y + np.cos(a) * l * u, .085 * (1.1 - u) * (l / .46 + .25), .04, a + q * .8, .6 + .3 * u + .06 * r.random(), .3 + .4 * r.random(), rib=0, shadow=.85)
        b.leaf(.5, y, l, .035, a, .72 + .12 * r.random(), .5, rib=.2, tip=.7)
    return b
def halme():
    b = Bild(256, 512, 9); r = b.r
    for i in range(46):
        k = i / 46; x = .5 + (r.random() - .5) * .5; lean = (x - .5) * 1.0 + r.normal() * .12; L = (1.75 - .9 * k) * (.75 + .3 * r.random())
        n = 7; px, py, a = x, 0., lean * .3
        for j in range(n):  # gebogener Halm aus kurzen Stücken
            w = .05 * (1 - j / n) ** .7 + .006; b.leaf(px, py, L / n * 1.5, w, a, .42 + .5 * (j / n) * (.7 + .4 * k), r.random() * .2 + .4, rib=0, round_=.3, shadow=.97, fold=.05); px += np.sin(a) * L / n; py += np.cos(a) * L / n; a += lean * .25
    return b
def blume(petals=13, w=.17, heart=.13):
    b = Bild(256, 256, 11); r = b.r
    for i in range(petals): a = i / petals * 6.283; b.leaf(.5 + np.sin(a) * .06, .5 + np.cos(a) * .06, .39 + .03 * r.random(), w, a, .86 + .1 * r.random(), .5, 1., rib=.06, tip=1.25, round_=.55, shadow=.86)
    for i in range(60): a = r.random() * 6.283; d = np.sqrt(r.random()) * heart; b.leaf(.5 + np.sin(a) * d, .47 + np.cos(a) * d, .06, .05, a, .7 + .3 * r.random(), 1., .5, rib=0, shadow=.8)
    return b
def bluete(size=256):
    b = laub(size, 60, .2, .6, 13, .36)
    r = b.r; q = []
    while len(q) < 15:
        p = .5 + (r.random(2) - .5) * .68
        if np.hypot(*(p - .5)) < .36 and all(np.hypot(*(p - o)) > .125 for o in q): q.append(p)
    for x, y in q:
        t = r.random()
        for i in range(5): a = i / 5 * 6.283 + t; b.leaf(x, y, .088, .085, a, .82 + .16 * r.random(), .5, 1., rib=.05, tip=1.3, round_=.5, shadow=.8)
        b.leaf(x, y - .018, .036, .036, 0, .9, 1., .5, rib=0)
    return b
def herbst():
    """Vier Blätter am Boden"""
    b = Bild(256, 256, 15)
    for i, (x, y) in enumerate(((.27, .27), (.74, .28), (.26, .74), (.75, .75))):
        a = i * 1.7 + .4
        for q, l in ((-1.1, .13), (1.1, .13), (-.55, .17), (.55, .17), (0, .21)): b.leaf(x - np.sin(a) * .05, y - np.cos(a) * .05, l, l * .5, a + q, .8 - .1 * abs(q), i / 3, rib=.25, shadow=1)
        b.twig(x - np.sin(a) * .05, y - np.cos(a) * .05, .1, a + 3.14, .014, .5)
    return b
if __name__ == '__main__':
    im = np.zeros((1024, 1024, 3), 'f4')
    for b, x, y in ((laub(), 0, 0), (tanne(), 512, 0), (farn(), 0, 512), (halme(), 256, 512), (laub(256, 120, .13, .72, 21), 512, 512), (blume(), 768, 512), (herbst(), 512, 768), (bluete(), 768, 768)):
        a = b.done(); im[y:y + a.shape[0], x:x + a.shape[1]] = a
    Image.fromarray((np.clip(im, 0, 1) * 255 + .5).astype('u1')).save(OUT, quality=82, method=6); print(os.path.getsize(OUT) // 1024, 'KB')
