"""Kachelbare Oberflächen für Straße, Gehweg und Wiese. Schreibt public/lauf/boden-*.webp.
Straße und Gehweg: Grün = Höhe, Rot und Blau = Farbton des Steins. Die Normalen rechnet das Spiel beim Laden selbst aus."""
import sys, os, numpy as np
from PIL import Image
from scipy.spatial import cKDTree
from scipy.ndimage import gaussian_filter, map_coordinates
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../public/lauf/')

class Feld:
    """Eine Kachel von w mal l Metern, in beide Richtungen nahtlos."""
    def __init__(s, w, l, nx=2048, ny=2048, seed=1):
        s.w, s.l, s.nx, s.ny = w, l, nx, ny; s.r = np.random.default_rng(seed)
        s.X, s.Z = np.meshgrid((np.arange(nx) + .5) / nx * w, (np.arange(ny) + .5) / ny * l)
    def noise(s, size, seed=0, sharp=1):
        """Nahtloses Rauschen mit Strukturen von etwa size Metern, Streuung 1."""
        n = np.random.default_rng(seed + 100).standard_normal((s.ny, s.nx)); f = np.hypot(*np.meshgrid(np.fft.fftfreq(s.nx, s.w / s.nx), np.fft.fftfreq(s.ny, s.l / s.ny)))
        n = np.fft.ifft2(np.fft.fft2(n) * np.exp(-(f * size) ** 2 * 1.2) * np.minimum(1, (f * size * 2) ** sharp)).real; return (n - n.mean()) / n.std()
    def fbm(s, size, seed=0, n=4): return sum(s.noise(size / 2 ** i, seed + i * 7) * .55 ** i for i in range(n)) / 1.3
    def blur(s, a, m): return gaussian_filter(a, (m / s.l * s.ny, m / s.w * s.nx), mode='wrap')
def smin(es, k): return -np.log(sum(np.exp(-k * np.clip(e, -.5, .5)) for e in es)) / k
def ease(a, b, x): t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)
TAB = np.random.default_rng(8).random((12, 8191))
def rnd(i, s=0): return TAB[s, (np.floor(np.asarray(i, float) * 61 + .5).astype(int) % 8191)]

def stones(f, e, i, gap=.011, edge=.05, dome=.12, tilt=.1, rough=.05, chips=.012, wear=.16, low=.12, seed=0, tone=.6):
    """Aus Abstand zur Fuge (Meter) und Steinnummer werden Höhe und Farbton."""
    e = e + f.fbm(.08, seed + 1, 2) * chips * .5 + np.minimum(0, f.fbm(.1, seed + 2, 2) + 1.1) * chips * 2.2
    t = np.clip((e - gap) / edge, 0, 1); top = np.sqrt(1 - (1 - t) ** 2)
    broad = np.clip(e / .16, 0, 1)
    h = .74 + dome * broad + (rnd(i, 1) - .5) * wear
    a = rnd(i, 2) * 6.283; h += (np.cos(a) * f.gx + np.sin(a) * f.gz) * tilt
    h += f.fbm(.12, seed + 3, 2) * rough * .6  # das feine Korn ergänzt das Spiel
    joint = low + f.noise(.08, seed + 6) * .035
    h = joint + (np.clip(h, .3, 1) - joint) * top
    c = .5 + (rnd(i, 3) - .5) * tone + f.fbm(.2, seed + 7, 2) * .08
    return np.clip(h, 0, 1), np.clip(c, 0, 1)
def local(f, cx, cz):
    """Lage im Stein (für die Neigung), cx und cz sind die Mittelpunkte."""
    f.gx = (f.X - cx + f.w / 2) % f.w - f.w / 2; f.gz = (f.Z - cz + f.l / 2) % f.l - f.l / 2
def save(name, h, c, q=74, size=None):
    """Grün trägt die volle Auflösung, Rot und Blau nur die groben Farbtöne."""
    im = Image.fromarray((np.stack([c, h, c], -1) * 255 + .5).astype('u1'))
    if size: im = im.resize(size, Image.LANCZOS)
    p = OUT + 'boden-' + name + '.webp'; im.save(p, quality=q, method=6); print(name, im.size, os.path.getsize(p) // 1024, 'KB')
    if im.width > 1024: save(name + '-klein', h, c, q, (1024, 1024))

def feldstein():
    """Schwarzwald: runde Feldsteine, moosige Fugen"""
    f = Feld(3.7, 4.0, seed=4); n = 172; p = f.r.random((n, 2)) * (f.w, f.l); grid = np.c_[f.X.ravel(), f.Z.ravel()][::7]
    for _ in range(5):  # Punkte auseinanderrücken
        i = cKDTree(p, boxsize=(f.w, f.l)).query(grid)[1]; d = (grid - p[i] + np.array([f.w, f.l]) / 2) % (f.w, f.l) - np.array([f.w, f.l]) / 2
        cnt = np.bincount(i, minlength=n)[:, None]; p = (p + .8 * np.c_[np.bincount(i, d[:, 0], n), np.bincount(i, d[:, 1], n)] / np.maximum(cnt, 1)) % (f.w, f.l)
    q = np.c_[(f.X + f.noise(.3, 3) * .012).ravel() % f.w, (f.Z + f.noise(.3, 4) * .012).ravel() % f.l]; d, i = cKDTree(p, boxsize=(f.w, f.l)).query(q, k=8)
    es = []
    for k in range(1, 8):
        v = p[i[:, k]] - p[i[:, 0]]; v = (v + np.array([f.w, f.l]) / 2) % (f.w, f.l) - np.array([f.w, f.l]) / 2; es.append(((d[:, k] ** 2 - d[:, 0] ** 2) / (2 * np.linalg.norm(v, axis=1))).reshape(f.X.shape))
    i = i[:, 0].reshape(f.X.shape); local(f, p[i, 0], p[i, 1])
    save('feld', *stones(f, smin(es, 38) + .012, i, gap=.012, edge=.085, dome=.16, tilt=.3, rough=.07, chips=.008, wear=.2, seed=20))
def bogen():
    """Stuttgart: Segmentbögen aus kleinem Basaltpflaster"""
    f = Feld(3.7, 4.0, seed=5); w = f.w / 4; X = f.X + f.noise(.25, 5) * .006; Z = f.Z + f.noise(.25, 6) * .006
    col = np.floor(X / w); u = X - (col + .5) * w; r = .74; t = np.arcsin(np.clip(u / r, -1, 1)); rows = 22; s = f.l / rows
    v = (Z - (np.sqrt(r * r - u * u) - r) + col % 2 * s / 2) / s; row = np.floor(v); fr = v - row; row = row % rows
    size = .172; a = t * r / size + (row % 2) * .5 + (rnd(row, 8) - .5) * .3; k = np.floor(a)
    edge = lambda k: k + (rnd(k * 7.3 + row * 3.1 + col * 57, 9) - .5) * .3
    k = np.where(a < edge(k), k - 1, np.where(a >= edge(k + 1), k + 1, k)); A, B = edge(k), edge(k + 1)
    i = k + row * 40 + col * 4000; cx = (col + .5) * w + r * np.sin((A + B) / 2 * size / r); local(f, cx, f.Z + (fr - .5) * s)
    es = [(a - A) * size, (B - a) * size, fr * s * np.cos(t), (1 - fr) * s * np.cos(t), w / 2 - np.abs(u) + .004]
    save('bogen', *stones(f, smin(es, 75) + .008, i, gap=.009, edge=.05, dome=.12, tilt=.45, rough=.06, chips=.006, wear=.2, seed=40, tone=.8))
def reihen():
    """Ulm: Sandsteinquader in Reihen"""
    f = Feld(3.7, 4.0, seed=6); X = f.X + f.noise(.4, 5) * .007; Z = f.Z + f.noise(.4, 6) * .007; h = f.r.uniform(.8, 1.25, 13); zb = np.r_[0, np.cumsum(h) / h.sum() * f.l]
    zz = Z % f.l; row = np.clip(np.searchsorted(zb, zz, 'right') - 1, 0, 12); es = [zz - zb[row], zb[row + 1] - zz]; A = np.zeros_like(X); B = np.zeros_like(X); i = np.zeros_like(X); cx = np.zeros_like(X)
    for r in range(13):
        d = f.r.uniform(.75, 1.4, 9 if r % 3 else 8); xb = np.r_[0, np.cumsum(d) / d.sum() * f.w]; m = row == r; x = (X[m] + r * .77) % f.w; k = np.clip(np.searchsorted(xb, x, 'right') - 1, 0, len(d) - 1)
        A[m] = x - xb[k]; B[m] = xb[k + 1] - x; i[m] = r * 20 + k; cx[m] = (xb[k] + xb[k + 1]) / 2 - r * .77
    local(f, cx, (zb[row] + zb[row + 1]) / 2)
    save('reihen', *stones(f, smin(es + [A, B], 60) + .006, i, gap=.01, edge=.05, dome=.08, tilt=.22, rough=.06, chips=.012, wear=.18, seed=60, tone=.75))
def platten():
    """Bodensee: große Platten in wildem Verband"""
    f = Feld(3.7, 4.0, seed=9); nx, nz = 9, 10; g = -np.ones((nz, nx), int); box = []
    for z in range(nz):
        for x in range(nx):
            if g[z, x] >= 0: continue
            for a, b in sorted([(1, 1), (2, 1), (1, 2), (2, 2), (3, 2)], key=lambda q: -q[0] ** .5 * q[1] ** .5 * f.r.random()):
                c = [((z + dz) % nz, (x + dx) % nx) for dz in range(b) for dx in range(a)]
                if all(g[p] < 0 for p in c):
                    for p in c: g[p] = len(box)
                    box.append((x, z, a, b)); break
    box = np.array(box, float); X = (f.X + f.noise(.5, 5) * .006) / f.w * nx; Z = (f.Z + f.noise(.5, 6) * .006) / f.l * nz; i = g[(np.floor(Z) % nz).astype(int), (np.floor(X) % nx).astype(int)]; b = box[i]
    x = (X - b[..., 0]) % nx * f.w / nx; z = (Z - b[..., 1]) % nz * f.l / nz; w, l = b[..., 2] * f.w / nx, b[..., 3] * f.l / nz; local(f, (b[..., 0] / nx * f.w + w / 2), (b[..., 1] / nz * f.l + l / 2))
    save('platten', *stones(f, smin([x, w - x, z, l - z], 55) + .006, i, gap=.01, edge=.045, dome=.05, tilt=.1, rough=.075, chips=.013, wear=.15, seed=80, tone=.8))

ALLE = dict(feld=feldstein, bogen=bogen, reihen=reihen, platten=platten)
if __name__ == '__main__':
    for n in sys.argv[1:] or ALLE: ALLE[n]()
