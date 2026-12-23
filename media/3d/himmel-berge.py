# Bergketten für den Horizont: Höhenfelder aus Rauschen, von vorn als Streifen gezeichnet.
# Jeder Streifen ist 2048 x 256 groß, schließt links und rechts nahtlos an und hat vier Graubilder:
# Neigung seitlich, Neigung nach oben, Stoff (Schnee/Fels/Wald und Tiefe), Umriss.
# Aufruf: python himmel-berge.py <ziel.webp> [vorschau.png]
import sys
import numpy as np
from PIL import Image

W, H, OVER = 2048, 256, 2
rng = np.random.default_rng(11)


def grid(px, pz):
    return rng.uniform(-1, 1, (pz + 2, px)), rng.uniform(-1, 1, (pz + 2, px))


def waves(u, z, px, pz):
    """Gradientenrauschen, in u periodisch. u, z in 0..1"""
    gx, gz = grid(px, pz)
    a, b = u * px, z * pz
    i, j = np.floor(a).astype(int), np.clip(np.floor(b).astype(int), 0, pz)
    f, g = a - i, b - j
    s, t = f**3 * (f * (f * 6 - 15) + 10), g**3 * (g * (g * 6 - 15) + 10)

    def dot(di, dj):
        return gx[j + dj, (i + di) % px] * (f - di) + gz[j + dj, (i + di) % px] * (g - dj)

    return (dot(0, 0) * (1 - s) + dot(1, 0) * s) * (1 - t) + (dot(0, 1) * (1 - s) + dot(1, 1) * s) * t


def layer(kind):
    w, d = W * OVER, 700
    u, z = np.meshgrid(np.arange(w) / w, np.arange(d) / d)
    fold = waves(u, z, 6, 3) * 0.035
    fold2 = waves(u, z, 9, 4) * 0.05
    uu, zz = (u + fold) % 1, np.clip(z + fold2, 0, 1)
    if kind == 'alpen':
        # Grate mit Rinnen: feine Stufen wirken nur dort, wo es noch nicht steil ist
        h, amp, damp, total = np.zeros_like(u), 1.0, np.ones_like(u), 0
        for px, pz in ((9, 3), (19, 7), (41, 15), (83, 30), (171, 62), (350, 125)):
            n = 1 - np.abs(waves(uu, zz, px, pz)) * 2.1
            n = np.clip(n, 0, 1) ** 1.7
            h += n * amp * damp
            damp = np.clip(damp * (0.25 + n * 1.05), 0, 1)
            total += amp
            amp *= 0.5
        h = h / total
        rise = 0.16 + 0.84 * np.clip((z - 0.12) / 0.6, 0, 1) ** 1.25
        big = 0.72 + 0.55 * waves(u, z * 0 + 0.4, 5, 2)
        h = h * rise * big * 440
        reach = 2.1
    elif kind == 'ruecken':
        h = 0.46 + 0.85 * waves(uu, zz, 7, 3) + 0.26 * waves(uu, zz, 17, 7) + 0.1 * waves(uu, zz, 40, 16) + 0.03 * waves(uu, zz, 120, 50)
        h = h * (0.3 + 0.7 * np.clip(z / 0.7, 0, 1)) * 330
        reach = 2.0
        h = trees(h, u, z, 34000, 2.3, 6.5)
    else:
        h = 0.46 + 0.8 * waves(uu, zz, 5, 2) + 0.2 * waves(uu, zz, 13, 5)
        h = h * (0.45 + 0.55 * np.clip(z / 0.6, 0, 1)) * 190
        reach = 1.4
        h = trees(h, u, z, 7000, 6, 21)
    return paint(h, z, reach, kind)


def trees(h, u, z, count, radius, tall):
    """Setzt Tannen als spitze Kegel auf das Gelände."""
    d, w = h.shape
    out = h.copy()
    x, y = rng.integers(0, w, count), (rng.uniform(0, 1, count) ** 0.8 * d).astype(int)
    size = rng.uniform(0.65, 1.35, count)
    r = int(radius * OVER * 1.4) + 1
    oy, ox = np.mgrid[-r : r + 1, -r : r + 1]
    far = np.hypot(ox, oy * 1.6)
    for k in np.argsort(y):
        s = size[k]
        base = h[y[k], x[k]]
        cone = 1 - far / (radius * OVER * s)
        # Astetagen
        step = 0.86 + 0.14 * (cone * 5 % 1)
        top = np.where(cone > 0, base + tall * s * cone * step, -1)
        yy, xx = np.clip(y[k] + oy, 0, d - 1), (x[k] + ox) % w
        out[yy, xx] = np.maximum(out[yy, xx], top)
    return out


def paint(h, z, reach, kind):
    d, w = h.shape
    unit = 1.6
    gx = (np.roll(h, -1, 1) - np.roll(h, 1, 1)) / 2 * OVER
    gz = np.gradient(h, axis=0) / unit
    soft = 1 / np.sqrt(gx**2 + gz**2 + 1)
    nx, ny = -gx * soft, soft
    # Schatten in den Rinnen
    from scipy.ndimage import gaussian_filter

    wide = gaussian_filter(h, 14, mode=('nearest', 'wrap'))
    deep = np.clip(0.62 + (h - wide) / (0.09 * h.max()), 0.1, 1)
    if kind == 'alpen':
        level = h / h.max()
        rough = waves(np.arange(w)[None, :] / w + z * 0, z, 90, 30)
        snow = np.clip((level - 0.33 + rough * 0.12) * 5, 0, 1) * np.clip((ny - 0.30 + level * 0.12) * 7, 0, 1)
        stuff = 0.5 * deep * 0.98 * (1 - snow) + snow * (0.5 + 0.5 * deep)
    else:
        stuff = deep
    hh = H * OVER
    out = np.zeros((4, hh, w))
    top = np.zeros(w, int)
    cols = np.arange(w)
    for i in range(d):
        s = 1 / (1 + z[i, 0] * reach * 0.35)
        y = np.clip((h[i] * s * OVER).astype(int), 0, hh - 1)
        new = y > top
        if not new.any():
            continue
        rows = np.arange(hh)[:, None]
        m = (rows >= top) & (rows < y)
        for c, v in enumerate((nx[i] * 0.5 + 0.5, ny[i], stuff[i], np.ones(w))):
            out[c] = np.where(m, v, out[c])
        top = np.maximum(top, y)
    # Außerhalb des Umrisses gehen die Werte der Kante weiter, damit beim Verkleinern kein Saum entsteht.
    for c in range(3):
        out[c] = np.where(out[3] > 0, out[c], out[c][np.maximum(top - 1, 0), cols])
    out = out[:, ::-1].reshape(4, H, OVER, W, OVER).mean((2, 4))
    print(kind, 'höchster Punkt', top.max() / OVER, 'niedrigster Kamm', top.min() / OVER)
    return out


kinds = ('alpen', 'ruecken', 'tannen')
strips = [layer(k) for k in kinds]
sheet = np.concatenate([np.concatenate([s[0], s[1], s[2], s[3]], 0) for s in strips], 0)
Image.fromarray((np.clip(sheet, 0, 1) * 255).astype('uint8')).save(sys.argv[1], quality=62, method=6)
if len(sys.argv) > 2:
    view = []
    for s in strips:
        n = s[0] * 2 - 1
        lit = np.clip(0.35 + n * -0.6 + s[1] * 0.45, 0, 1) * (0.3 + 0.7 * s[2])
        view.append(lit * s[3] + (1 - s[3]) * 0.75)
    Image.fromarray((np.clip(np.concatenate(view, 0), 0, 1) * 255).astype('uint8')).save(sys.argv[2])
