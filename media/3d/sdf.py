"""Kleine Formensprache: weiche Volumen, daraus Netze mit scharfen Farbkanten."""
import numpy as np, fast_simplification
from skimage.measure import marching_cubes
def v(*a): return np.array(a, float)
def hexc(h):
    h = h.lstrip('#'); c = np.array([int(h[i:i+2], 16) / 255 for i in (0, 2, 4)])
    return np.where(c <= .04045, c / 12.92, ((c + .055) / 1.055) ** 2.4)  # linear
def rot(ax, deg):
    a = np.radians(deg); c, s = np.cos(a), np.sin(a)
    return {'x': np.array([[1,0,0],[0,c,-s],[0,s,c]]), 'y': np.array([[c,0,s],[0,1,0],[-s,0,c]]), 'z': np.array([[c,-s,0],[s,c,0],[0,0,1]])}[ax]
def ell(c, r, R=None):
    c, r = np.array(c, float), np.array(r, float)
    def f(p):
        q = p - c
        if R is not None: q = q @ R
        k0 = np.linalg.norm(q / r, axis=-1); k1 = np.linalg.norm(q / (r * r), axis=-1)
        return k0 * (k0 - 1) / np.maximum(k1, 1e-9)
    return f
def cap(a, b, ra, rb=None):
    a, b = np.array(a, float), np.array(b, float); rb = ra if rb is None else rb
    def f(p):
        ab = b - a; t = np.clip(((p - a) @ ab) / (ab @ ab), 0, 1)
        return np.linalg.norm(p - a - t[..., None] * ab, axis=-1) - (ra + (rb - ra) * t)
    return f
def box(c, h, r=.03, R=None):
    c, h = np.array(c, float), np.array(h, float) - r
    def f(p):
        q = p - c
        if R is not None: q = q @ R
        q = np.abs(q) - h
        return np.linalg.norm(np.maximum(q, 0), axis=-1) + np.minimum(q.max(-1), 0) - r
    return f
def su(k, *fs):
    def f(p):
        d = fs[0](p)
        for g in fs[1:]:
            e = g(p); h = np.maximum(k - np.abs(d - e), 0) / k; d = np.minimum(d, e) - h * h * k / 4
        return d
    return f
def ss(k, a, b):  # a ohne b
    def f(p):
        d, e = a(p), -b(p); h = np.maximum(k - np.abs(d - e), 0) / k
        return np.maximum(d, e) + h * h * k / 4
    return f
def grad(f, p, e=1e-3):
    g = np.stack([f(p + d) - f(p - d) for d in np.eye(3) * e], -1)
    return g / np.maximum(np.linalg.norm(g, axis=-1, keepdims=True), 1e-9)
def mesh(f, lo, hi, step=.02, tris=3000):
    ax = [np.arange(l, h + step, step) for l, h in zip(lo, hi)]
    P = np.stack(np.meshgrid(*ax, indexing='ij'), -1)
    V, F, _, _ = marching_cubes(f(P), 0, spacing=(step,) * 3); V = V + np.array(lo)
    if len(F) > tris: V, F = fast_simplification.simplify(V.astype('f4'), F.astype('i4'), target_count=tris, agg=3); V = V.astype(float)
    for _ in range(3): V = V - f(V)[:, None] * grad(f, V)
    n = np.cross(V[F[:, 1]] - V[F[:, 0]], V[F[:, 2]] - V[F[:, 0]]); c = V[F].mean(1)
    if (np.einsum('ij,ij->i', n, grad(f, c)) < 0).mean() > .5: F = F[:, ::-1]
    return V, F
def cut(V, F, s):
    """Teilt Dreiecke exakt an der Linie s(p) = 0. Gibt Netz und Seite je Dreieck zurück."""
    d = s(V); d = np.where(np.abs(d) < 1e-5, 1e-5, d); V = list(V); out, side, cache = [], [], {}
    def mid(i, j):
        k = (min(i, j), max(i, j))
        if k not in cache:
            t = d[i] / (d[i] - d[j]); V.append(V[i] + t * (V[j] - V[i])); cache[k] = len(V) - 1
        return cache[k]
    for t in F:
        pos = [d[i] > 0 for i in t]
        if all(pos) or not any(pos): out.append(tuple(t)); side.append(pos[0]); continue
        lone = [i for i in range(3) if pos.count(pos[i]) == 1][0]
        a, b, c = t[lone], t[(lone + 1) % 3], t[(lone + 2) % 3]; ab, ac = mid(a, b), mid(a, c)
        out += [(a, ab, ac), (ab, b, c), (ab, c, ac)]; side += [pos[lone], not pos[lone], not pos[lone]]
    return np.array(V), np.array(out), np.array(side)
def paint(V, F, base, layers):
    """layers: [(farbe, funktion)], Fläche mit funktion(p) < 0 bekommt die Farbe. Spätere Lagen liegen oben."""
    col = np.tile(hexc(base), (len(F), 1))
    for c, s in layers:
        tag = np.arange(len(F)); 
        n0 = len(F); V, F2, side = cut(V, F, s)
        # Farbe der Ursprungsflächen übernehmen
        own = []
        d = s(V[:0]) if False else None
        i = 0
        for t in F:
            own.append(i); i += 1
        # cut() hält die Reihenfolge: 1 oder 3 Teile je Fläche
        src, k = [], 0
        ds = None
        for idx, t in enumerate(F):
            if k < len(F2) and tuple(F2[k]) == tuple(t): src.append(idx); k += 1
            else: src += [idx] * 3; k += 3
        col = col[src]; col[~side] = hexc(c); F = F2
    return V, F, col
# ---- Ergänzungen für die Figur: Knochengewichte, Fellkarten, Verdeckung ----
def sm(a, b, x):
    t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)
def unit(q): return q / np.maximum(np.linalg.norm(q, axis=-1, keepdims=True), 1e-9)
def both(f): return lambda p: f(np.concatenate([np.abs(p[..., :1]), p[..., 1:]], -1))
def mx(*fs): return lambda p: np.max([f(p) for f in fs], 0)
def mn(*fs): return lambda p: np.min([f(p) for f in fs], 0)
def squash(f, k, c=(0, 0, 0)):  # in y zusammengedrückt
    c = np.array(c, float); s = np.array([1, k, 1.]); return lambda p: f((p - c) * s + c) / max(1, k)
def path(pts, r):  # Schlauch durch mehrere Punkte, r je Punkt oder fest
    r = [r] * len(pts) if np.isscalar(r) else r; return mn(*[cap(a, b, ra, rb) for a, b, ra, rb in zip(pts, pts[1:], r, r[1:])])
def curve(pts, n):  # weiche Linie durch die Punkte (Catmull-Rom)
    P = np.array(pts, float); P = np.vstack([2 * P[0] - P[1], P, 2 * P[-1] - P[-2]]); out = []
    for i in range(1, len(P) - 2):
        for t in np.linspace(0, 1, n, endpoint=False): out.append(.5 * (2 * P[i] + (P[i + 1] - P[i - 1]) * t + (2 * P[i - 1] - 5 * P[i] + 4 * P[i + 1] - P[i + 2]) * t ** 2 + (3 * P[i] - P[i - 1] - 3 * P[i + 1] + P[i + 2]) * t ** 3))
    return np.array(out + [P[-2]])
def along(pts, p):  # Lage auf einem Linienzug: 0 am ersten Punkt, 1 am zweiten ...
    best, t = np.full(len(p), 9e9), np.zeros(len(p)); n = len(pts) - 1
    for i in range(n):
        a, b = np.array(pts[i], float), np.array(pts[i + 1], float); ab = b - a; u = (p - a) @ ab / (ab @ ab)
        q = np.clip(u, -9 if i == 0 else 0, 9 if i == n - 1 else 1); d = np.linalg.norm(p - a - np.clip(u, 0, 1)[:, None] * ab, axis=-1); w = d < best - 1e-9; best[w] = d[w]; t[w] = i + q[w]
    return t
def shade(f, p, n, reach=.05, k=1.):  # Verdeckung aus dem Abstandsfeld
    s = 0
    for i in range(1, 6): h = reach * i; s = s + np.maximum(h - f(p + n * h), 0) / h * .62 ** i
    return np.clip(1 - k * s, 0, 1)
def carpet(V, F, comb):
    """Verzerrungsarme Fellkarte in Metern: Netz an Richtungswechseln der Normalen auftrennen, abwickeln, nach dem Strich drehen."""
    import bpy
    n = np.cross(V[F[:, 1]] - V[F[:, 0]], V[F[:, 2]] - V[F[:, 0]]); area = np.linalg.norm(n, axis=1) / 2; n = unit(n)
    ax = np.array([[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1.]]); score = n @ ax.T
    edge = {}
    for i, t in enumerate(F):
        for a, b in ((0, 1), (1, 2), (2, 0)): edge.setdefault((min(t[a], t[b]), max(t[a], t[b])), []).append(i)
    pairs = np.array([e for e in edge.values() if len(e) == 2])
    for _ in range(24):  # glätten, damit wenige große Stücke entstehen
        s = score.copy(); np.add.at(s, pairs[:, 0], score[pairs[:, 1]]); np.add.at(s, pairs[:, 1], score[pairs[:, 0]]); score = s / 4 + score * 0
    kind = score.argmax(1)
    me = bpy.data.meshes.new('abwicklung'); me.from_pydata(V.tolist(), [], F.tolist()); me.update(); ob = bpy.data.objects.new('abwicklung', me); bpy.context.collection.objects.link(ob)
    for e in me.edges:
        fs = edge[tuple(sorted(e.vertices))]; e.use_seam = bool(len(fs) != 2 or kind[fs[0]] != kind[fs[1]])
    bpy.context.view_layer.objects.active = ob; ob.select_set(True); me.uv_layers.new(name='UVMap')
    bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.unwrap(method='ANGLE_BASED', margin=0); bpy.ops.object.mode_set(mode='OBJECT')
    uv = np.zeros(len(me.loops) * 2, 'f4'); me.uv_layers[0].data.foreach_get('uv', uv); uv = uv.reshape(-1, 3, 2).astype(float)
    bpy.data.objects.remove(ob); bpy.data.meshes.remove(me)
    root = np.arange(len(F))
    def find(i):
        while root[i] != i: root[i] = root[root[i]]; i = root[i]
        return i
    for a, b in pairs:
        if kind[a] == kind[b]: root[find(a)] = find(b)
    isle = np.array([find(i) for i in range(len(F))])
    cf = comb[F].mean(1)
    for i in np.unique(isle):
        m = isle == i; u = uv[m]; d1, d2 = u[:, 1] - u[:, 0], u[:, 2] - u[:, 0]; flat = np.abs(d1[:, 0] * d2[:, 1] - d1[:, 1] * d2[:, 0]).sum() / 2
        u = u * np.sqrt(area[m].sum() / max(flat, 1e-12))
        # Strichrichtung in der Karte
        e1, e2 = V[F[m, 1]] - V[F[m, 0]], V[F[m, 2]] - V[F[m, 0]]; d1, d2 = u[:, 1] - u[:, 0], u[:, 2] - u[:, 0]
        a11, a12, a22 = (e1 * e1).sum(1), (e1 * e2).sum(1), (e2 * e2).sum(1); b1, b2 = (e1 * cf[m]).sum(1), (e2 * cf[m]).sum(1); det = np.maximum(a11 * a22 - a12 ** 2, 1e-14)
        s, t = (b1 * a22 - b2 * a12) / det, (b2 * a11 - b1 * a12) / det; g = (d1 * s[:, None] + d2 * t[:, None]) * area[m][:, None]; g = g.sum(0)
        if np.linalg.norm(g) > 1e-9:
            g = g / np.linalg.norm(g); u = u @ np.array([[g[1], g[0]], [-g[0], g[1]]])  # Strich zeigt nach +v
        uv[m] = u - u.reshape(-1, 2).min(0) + np.random.RandomState(int(i)).rand(2) * .02
    return uv
