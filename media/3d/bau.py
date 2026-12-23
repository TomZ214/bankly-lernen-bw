"""Baukasten für Häuser, Fahrzeuge und Bauwerke: gefaste Kanten, Gesimse, Wände mit Öffnungen, Fenster mit Zimmerdaten.
Boden bei z = 0, Vorderseite zeigt nach −y, Angaben in Metern.
Farben: '#rrggbb', 'W.9' = Wandfarbe des Hauses mal .9, 'A1' = Akzentfarbe mal 1 (beide kommen je Haus aus src/run-town.js)."""
import math, random, struct, json, numpy as np
from contextlib import contextmanager
import bpy  # bringt mathutils mit
from mathutils import Vector
from mathutils.bvhtree import BVHTree
from sdf import hexc, rot
R = math.radians
D = 1 / 32  # Schrittweite der Musternummern in _mat.w, siehe pattern() in src/run-window.js
# Rauheit, Metall, Leuchten oder Farbwahl, Art
MAT = dict(putz=(.92, 0, 0, D), holz=(.74, 0, 0, 2 * D), holzv=(.74, 0, 0, 3 * D), diele=(.92, 0, 0, 3 * D), ziegel=(.78, 0, 0, 4 * D), schindel=(.86, 0, 0, 5 * D), quader=(.86, 0, 0, 6 * D), backstein=(.84, 0, 0, 7 * D),
           stein=(.82, 0, 0, 0), glatt=(.6, 0, 0, 0), lack=(.26, 0, 0, 0), autolack=(.22, 0, 0, 0), folie=(.38, 0, 0, 0), kunststoff=(.45, 0, 0, 0), metall=(.34, .9, 0, 0), eisen=(.5, .6, 0, 0), gold=(.2, 1, 0, 0), schatz=(.25, 1, 0, .875), gummi=(.95, 0, 0, 0), kupfer=(.55, .35, 0, 0),
           blatt=(.65, 0, 0, .25), stoff=(.88, 0, 0, .75),
           # Lampen: Rauheit wählt die Schaltung. .1 Lichterkette, .4 Straßenlampe, .6 Fahrzeug, .8 und 1 blinken im Wechsel, .2 immer an
           lampe=(.4, 0, 1, 1), kette=(.1, 0, 1, 1), immer=(.2, 0, 1, 1), scheinwerfer=(.6, 0, 1, 1), blinkA=(.8, 0, 1, 1), blinkB=(1, 0, 1, 1), tafel=(.5, 0, 1, .875))
# Fensterarten (blauer Farbkanal). Ab .5 zeichnet der Shader Rahmen und Sprossen selbst (für ferne Häuser).
ZIMMER, LADEN, BUERO, BAHN, HALLE = 0, .1, .2, .3, .4

def farbe(c):
    """Farbe und Farbwahl (0 keine, .5 Wand, 1 Akzent)"""
    if isinstance(c, str):
        if c[0] in 'WA': k = float(c[1:] or 1); return np.array([k, k, k]), .5 if c[0] == 'W' else 1
        return hexc(c), 0
    return np.array(c, float), 0
def norm(v): v = np.asarray(v, float); return v / max(np.linalg.norm(v), 1e-12)
def newell(P):
    Q = np.roll(P, -1, 0); d, s = P - Q, P + Q
    return norm([(d[:, 1] * s[:, 2]).sum(), (d[:, 2] * s[:, 0]).sum(), (d[:, 0] * s[:, 1]).sum()])

class B:
    def __init__(s, fein=True): s.P, s.N, s.C, s.X = [], [], [], []; s.T = np.eye(4); s.m = 'putz'; s.fein = fein; s.rnd = random.Random(5); s.nr = 0
    def use(s, m): s.m = m; return s
    @contextmanager
    def an(s, x=0, y=0, z=0, rz=0, rx=0, ry=0, k=1, m=None):
        old, om = s.T, s.m; M = np.eye(4); r = np.eye(3)
        for ax, d in (('x', rx), ('y', ry), ('z', rz)):
            if d: r = rot(ax, d) @ r
        M[:3, :3] = r * k; M[:3, 3] = (x, y, z); s.T = old @ M
        if m: s.m = m
        try: yield s
        finally: s.T, s.m = old, om
    def face(s, P, col, N=None, X=None):
        P = np.asarray(P, float); n = newell(P) if N is None else np.asarray(N, float)
        if n.ndim == 1: n = np.repeat(n[None], len(P), 0)
        A = s.T[:3, :3]; c, sel = farbe(col); x = np.array(MAT[s.m] if X is None else X, float)
        if x.ndim == 1:
            if sel: x = x.copy(); x[2] = sel
            x = np.repeat(x[None], len(P), 0)
        n = n @ A.T; n /= np.maximum(np.linalg.norm(n, axis=1, keepdims=True), 1e-12)
        s.P.append(P @ A.T + s.T[:3, 3]); s.N.append(n); s.C.append(c); s.X.append(x); return s
    def quads(s, G, col, N=None, zu=False, um=False):
        """Gitter aus Punkten (Reihen × Spalten × 3)"""
        G = np.asarray(G, float); a, b = G.shape[:2]
        for i in range(a if zu else a - 1):
            for j in range(b if um else b - 1):
                k = [(i, j), (i, (j + 1) % b), ((i + 1) % a, (j + 1) % b), ((i + 1) % a, j)]
                P = np.array([G[q] for q in k]); nn = None if N is None else np.array([N[q] for q in k])
                keep = [q for q in range(4) if np.linalg.norm(P[q] - P[q - 1]) > 1e-6]
                if len(keep) < 3: continue
                s.face(P[keep], col[i][j] if isinstance(col, list) and isinstance(col[0], list) else col[j] if isinstance(col, list) else col, None if nn is None else nn[keep])
        return s
    # Quader mit gefasten Kanten. c = Mitte unten. weg: Seiten, die niemand sieht (l r v h o u)
    def box(s, c, d, col, b=0, weg='', **k):
        if k:
            with s.an(*c, **k): return s.box((0, 0, 0), d, col, b, weg)
        if not s.fein: b = 0
        c = np.array(c, float) + (0, 0, d[2] / 2); h = np.array(d, float) / 2; b = min(b, *(h * .9))
        off = {(0, -1): 'l', (0, 1): 'r', (1, -1): 'v', (1, 1): 'h', (2, 1): 'o', (2, -1): 'u'}; da = lambda a, g: off[(a, g)] not in weg
        def pt(a, g, o1, g1, o2, g2):  # Ecke der Seite (a, g)
            p = np.zeros(3); p[a] = g * h[a]
            for o, q in ((o1, g1), (o2, g2)): p[o] = q * (h[o] - (b if da(o, q) else 0))
            return p + c
        def raus(P, N, n):
            P = np.array(P); N = np.array(N, float)
            if newell(P) @ n < 0: P, N = P[::-1], N[::-1]
            s.face(P, col, N)
        E = np.eye(3)
        for a in range(3):
            o1, o2 = [i for i in range(3) if i != a]
            for g in (-1, 1):
                if da(a, g): raus([pt(a, g, o1, x, o2, y) for x, y in ((-1, -1), (1, -1), (1, 1), (-1, 1))], [E[a] * g] * 4, E[a] * g)
        if b:
            for a1, a2 in ((0, 1), (0, 2), (1, 2)):
                o = 3 - a1 - a2
                for g1 in (-1, 1):
                    for g2 in (-1, 1):
                        if da(a1, g1) and da(a2, g2): raus([pt(a1, g1, a2, g2, o, -1), pt(a1, g1, a2, g2, o, 1), pt(a2, g2, a1, g1, o, 1), pt(a2, g2, a1, g1, o, -1)], [E[a1] * g1] * 2 + [E[a2] * g2] * 2, E[a1] * g1 + E[a2] * g2)
            for x in (-1, 1):
                for y in (-1, 1):
                    for z in (-1, 1):
                        if da(0, x) and da(1, y) and da(2, z): raus([pt(0, x, 1, y, 2, z), pt(1, y, 0, x, 2, z), pt(2, z, 0, x, 1, y)], [E[0] * x, E[1] * y, E[2] * z], np.array([x, y, z]))
        return s
    # Profil [(nach außen, Höhe)] entlang eines Wegs im Grundriss. Außen liegt rechts vom Weg.
    def zug(s, profil, pfad, col, z=0, zu=False, rund=False, enden=True, schritt=0):
        pf = [np.array(p, float) for p in pfad]
        if schritt and s.fein:
            q = []
            for a, e in zip(pf, pf[1:] + ([pf[0]] if zu else [])):
                n = max(1, int(math.ceil(np.linalg.norm(e - a) / schritt))); q += [a + (e - a) * i / n for i in range(n)]
            pf = q + ([] if zu else [pf[-1]])
        n = len(pf); G = []
        nor = lambda a, e: norm([(e - a)[1], -(e - a)[0]])
        for i in range(n):
            if zu or 0 < i < n - 1: n1, n2 = nor(pf[i - 1], pf[i]), nor(pf[i], pf[(i + 1) % n]); m = (n1 + n2) / max(.2, 1 + n1 @ n2)
            else: m = nor(pf[0], pf[1]) if i == 0 else nor(pf[-2], pf[-1])
            G.append([(*(pf[i] + m * o), z + h) for o, h in profil])
        G = np.array(G); N = None
        for i in range(n if zu else n - 1):
            a, e = G[i], G[(i + 1) % n]; pn = [newell(np.array([a[j], e[j], e[j + 1], a[j + 1]])) for j in range(len(profil) - 1)]
            for j in range(len(profil) - 1):
                if rund:
                    n0 = norm(pn[j] + pn[j - 1]) if j else pn[j]; n1 = norm(pn[j] + pn[j + 1]) if j < len(pn) - 1 else pn[j]; N = [n0, n0, n1, n1]
                s.face([a[j], e[j], e[j + 1], a[j + 1]], col[j] if isinstance(col, list) else col, N)
        if enden and not zu:
            c = col[0] if isinstance(col, list) else col; s.face(G[0], c); s.face(G[-1][::-1], c)
        return s
    # Drehkörper aus [(Radius, Höhe)], von unten nach oben
    def dreh(s, profil, col, n=12, kante=40, von=0, bis=360, c=(0, 0, 0), **k):
        with s.an(*c, **k):
            voll = bis - von >= 360; a = [R(von + (bis - von) * i / n) + (math.pi / n if voll else 0) for i in range(n + (0 if voll else 1))]; p = [np.array(q, float) for q in profil]
            seg = [norm([(e - q)[1], -(e - q)[0]]) if np.linalg.norm(e - q) > 1e-9 else np.array([1., 0]) for q, e in zip(p, p[1:])]
            def nn(i, j):  # Normale des Abschnitts i am Ende j
                o = i + (1 if j else -1)
                return norm(seg[i] + seg[o]) if 0 <= o < len(seg) and seg[i] @ seg[o] > math.cos(R(kante)) else seg[i]
            for i in range(len(p) - 1):
                (r0, z0), (r1, z1) = p[i], p[i + 1]; n0, n1 = nn(i, 0), nn(i, 1); cc = col[i] if isinstance(col, list) else col
                for j in range(n):
                    t, u = a[j], a[(j + 1) % len(a)]; P, N = [], []
                    for w, r, z, q in ((t, r0, z0, n0), (u, r0, z0, n0), (u, r1, z1, n1), (t, r1, z1, n1)):
                        if r < 1e-6 and len(P) and np.allclose(P[-1], (0, 0, z)): continue
                        P.append((r * math.cos(w), r * math.sin(w), z)); N.append((q[0] * math.cos(w), q[0] * math.sin(w), q[1]))
                    if len(P) > 2: s.face(P, cc, N)
        return s
    def rohr(s, pts, r, col, n=6, zu=False, kappe=True):
        p = [np.array(q, float) for q in pts]; m = len(p); G, N = [], []; up = None
        for i in range(m):
            t = norm((p[(i + 1) % m] if zu or i < m - 1 else p[i]) - (p[i - 1] if zu or i else p[i]))
            if up is None: up = norm(np.cross(t, (0, 0, 1) if abs(t[2]) < .9 else (1, 0, 0)))
            up = norm(up - t * (up @ t)); q = np.cross(t, up); ri = r[i] if isinstance(r, (list, tuple)) else r
            nn = [up * math.cos(2 * math.pi * j / n) + q * math.sin(2 * math.pi * j / n) for j in range(n)]; N.append(nn); G.append([p[i] + v * ri for v in nn])
        s.quads(np.array(G), col, np.array(N), zu, True)
        if kappe and not zu: s.face(G[0][::-1], col); s.face(G[-1], col)
        return s
    def platte(s, pts, y0, y1, col, hinten=False, b=0):  # Umriss in x/z, von y0 (vorn) bis y1
        n = len(pts); a = newell(np.array([(x, y0, z) for x, z in pts]))
        if a[1] > 0: pts = pts[::-1]
        s.face([(x, y0, z) for x, z in pts], col)
        if hinten: s.face([(x, y1, z) for x, z in pts][::-1], col)
        for i in range(n): (x0, z0), (x1, z1) = pts[i], pts[(i + 1) % n]; s.face([(x1, y0, z1), (x0, y0, z0), (x0, y1, z0), (x1, y1, z1)], col)
        return s
    def kugel(s, c, r, col, n=8, sq=(1, 1, 1)):
        with s.an(*c):
            A = s.T.copy(); s.T = s.T @ np.diag([*np.array(sq, float) * r, 1]); m = max(3, n // 2)
            s.dreh([(math.sin(math.pi * i / m), -math.cos(math.pi * i / m)) for i in range(m + 1)], col, n, 180); s.T = A
        return s
    # Wand in der Ebene y = 0 mit Löchern [(x, z, b, h)], x = Mitte, z = Unterkante. rand(z) = linke und rechte Grenze
    def wand(s, x0, x1, z0, z1, loch, col, tief=.17, zelle=1.4, leib=None):
        if not s.fein: loch = []; zelle = 99
        def teile(a, b, k):
            c = sorted({round(q, 4) for q in [a, b, *k] if a - 1e-6 <= q <= b + 1e-6}); o = []
            for u, v in zip(c, c[1:]): n = max(1, int(math.ceil((v - u) / zelle))); o += [u + (v - u) * i / n for i in range(n)]
            return o + [c[-1]]
        X = teile(x0, x1, [x + g * w / 2 for x, z, w, h in loch for g in (-1, 1)]); Z = teile(z0, z1, [q for x, z, w, h in loch for q in (z, z + h)])
        for a, b in zip(X, X[1:]):
            for c, d in zip(Z, Z[1:]):
                mx, mz = (a + b) / 2, (c + d) / 2
                if any(abs(mx - x) < w / 2 and z < mz < z + h for x, z, w, h in loch): continue
                s.face([(a, 0, c), (b, 0, c), (b, 0, d), (a, 0, d)], col)
        for x, z, w, h in loch:
            l, r, t = x - w / 2, x + w / 2, z + h; k = leib or col
            s.face([(l, tief, z), (l, tief, t), (l, 0, t), (l, 0, z)], k); s.face([(r, tief, t), (r, tief, z), (r, 0, z), (r, 0, t)], k)
            s.face([(l, tief, t), (r, tief, t), (r, 0, t), (l, 0, t)], k); s.face([(r, tief, z), (l, tief, z), (l, 0, z), (r, 0, z)], k)
        return s
    def glas(s, w, h, art=ZIMMER, seed=None, y=0, z=0, x=0, bogen=False, raum=None):
        """Scheibe mit Mitte (x, z + h / 2). Farbe = Zufallszahl, halbe Höhe / 4, Art. _mat = Lage zur Mitte (4 m = 0..1), halbe Breite / 4"""
        s.nr += 1; seed = seed if seed is not None else (s.nr * .6180339 + .13) % 1; k = art + (0 if s.fein else .5)
        if bogen:
            r = w / 2; n = 8 if s.fein else 4; U = [(-r, 0), (r, 0), (r, h - r)] + [(r * math.cos(math.pi * i / n), h - r + r * math.sin(math.pi * i / n)) for i in range(1, n)] + [(-r, h - r)]
        else: U = [(-w / 2, 0), (w / 2, 0), (w / 2, h), (-w / 2, h)]
        s.face([(x + a, y, z + b) for a, b in U], np.array([seed, min(1, h / 8), k]), X=[(.5 + a / 8, .5 + (b - h / 2) / 8, min(1, w / 8), .5) for a, b in U]); return s

# ---------- Werkzeuge auf Netzen ----------
def verform(b, f):
    """Biegt alle Punkte mit f(P) -> P. Normalen folgen näherungsweise."""
    e = 1e-3
    for i, P in enumerate(b.P):
        Q = f(P); J = np.stack([(f(P + np.eye(3)[a] * e) - Q) / e for a in range(3)], -1); n = np.einsum('kij,kj->ki', np.linalg.inv(J).transpose(0, 2, 1), b.N[i]); b.N[i] = n / np.linalg.norm(n, axis=1, keepdims=True); b.P[i] = Q
    return b
def fertig(b, boden=True, kraft=.55, weite=2.2, strahlen=36):
    """Dreiecke mit Umgebungsschatten in der Farbe"""
    T, N, C, X = [], [], [], []
    for P, n, c, x in zip(b.P, b.N, b.C, b.X):
        for i in range(1, len(P) - 1):
            k = [0, i, i + 1]
            if len(P) == 4 and np.linalg.norm(P[0] - P[2]) > np.linalg.norm(P[1] - P[3]) + 1e-6: k = [(q + 1) % 4 for q in k]
            if np.linalg.norm(np.cross(P[k[1]] - P[k[0]], P[k[2]] - P[k[0]])) < 1e-8: continue
            T.append(P[k]); N.append(n[k]); C.append(np.repeat(c[None], 3, 0)); X.append(x[k])
    T, N, C, X = map(np.array, (T, N, C, X)); C = C.astype(float)
    V = [Vector(p) for p in T.reshape(-1, 3)]; tri = [(i, i + 1, i + 2) for i in range(0, len(V), 3)]
    if boden: k = len(V); V += [Vector(p) for p in ((-60, -60, -.01), (60, -60, -.01), (60, 60, -.01), (-60, 60, -.01))]; tri += [(k, k + 1, k + 2), (k, k + 2, k + 3)]
    tree = BVHTree.FromPolygons(V, tri); dirs = []; cache, dreh = {}, {}
    for i in range(strahlen): u = (i + .5) / strahlen; a = i * 2.399963; dirs.append(Vector((math.sqrt(u) * math.cos(a), math.sqrt(u) * math.sin(a), math.sqrt(1 - u))))
    for i in range(len(T)):
        if abs(X[i, 0, 3] - .5) < .01: continue
        m = T[i].mean(0)
        for j in range(3):
            nk = tuple(np.round(N[i, j], 2)); key = (tuple(np.round(T[i, j], 3)), nk)
            if key not in cache:
                if nk not in dreh: q = Vector(N[i, j]).normalized().to_track_quat('Z', 'Y'); dreh[nk] = [q @ d for d in dirs]
                o = Vector(T[i, j] + N[i, j] * .015 + (m - T[i, j]) * min(.12, .03 / max(np.linalg.norm(m - T[i, j]), 1e-6))); h = 0
                for d in dreh[nk]:
                    t = tree.ray_cast(o, d, weite)
                    if t[0] is not None: h += (1 - t[3] / weite) ** .8
                cache[key] = h / strahlen
            a = max(.3, 1 - kraft * 1.35 * cache[key]); C[i, j] *= (a ** 1.06, a, a ** .9)
    return T, N, C, X
def netz(teile):
    """Verschweißt gleiche Ecken: Punkte, Normalen, Farben (8 Bit), _mat, Reihenfolge"""
    T, N, C, X = teile; n = len(T) * 3
    glas = (np.abs(X.reshape(n, 4)[:, 3] - .5) < .01)[:, None]; F = np.clip(C.reshape(n, 3), 0, 1) * 255; F = np.where(glas, np.round(F), np.minimum(255, np.round(F / 3) * 3))  # gröbere Stufen packen besser
    A = np.concatenate([np.round(T.reshape(n, 3) * 400) / 400, np.round(N.reshape(n, 3) * 40), F, np.round(np.clip(X.reshape(n, 4), 0, 1) * 255)], 1) + 0.
    U, idx = np.unique(A, axis=0, return_inverse=True); nn = U[:, 3:6]; nn = nn / np.maximum(np.linalg.norm(nn, axis=1, keepdims=True), 1e-9)
    return U[:, :3], nn, U[:, 6:9].astype(np.uint8), U[:, 9:13] / 255, idx.reshape(-1).astype(np.uint32)
def aus_blender(ob):
    """Liest ein Objekt aus welt.finish() in dieselbe Form"""
    me = ob.data; T, N, C, X = [], [], [], []; co = np.array([v.co for v in me.vertices]); ca, mt = me.color_attributes['Color'].data, me.attributes['_mat'].data; nor = me.corner_normals
    for p in me.polygons:
        l = list(p.loop_indices); T.append(co[list(p.vertices)]); N.append([nor[i].vector for i in l]); C.append([ca[i].color[:3] for i in l]); X.append([mt[i].color[:] for i in l])
    return tuple(np.array(q, float) for q in (T, N, C, X))
def glb(path, dinge, extras=None):
    """Schreibt {name: netz} als GLB, y nach oben"""
    bin_, views, acc, meshes, nodes = bytearray(), [], [], [], []
    def daten(a, typ, art, ziel, grenzen=False, norm=False):
        while len(bin_) % 4: bin_.append(0)
        views.append(dict(buffer=0, byteOffset=len(bin_), byteLength=a.nbytes, target=ziel)); bin_.extend(a.tobytes()); e = dict(bufferView=len(views) - 1, componentType=typ, count=len(a), type=art)
        if norm: e['normalized'] = True
        if grenzen: e.update(min=a.min(0).tolist(), max=a.max(0).tolist())
        acc.append(e); return len(acc) - 1
    hoch = lambda v: np.stack([v[:, 0], v[:, 2], -v[:, 1]], 1).astype('<f4')
    for name, (P, N, C, X, I, *G) in dinge.items():
        at = dict(POSITION=daten(hoch(P), 5126, 'VEC3', 34962, True), NORMAL=daten(hoch(N), 5126, 'VEC3', 34962), COLOR_0=daten(np.c_[C, np.full(len(C), 255, np.uint8)].astype(np.uint8), 5121, 'VEC4', 34962, norm=True), _MAT=daten(np.round(np.clip(X, 0, 1) * 255).astype(np.uint8), 5121, 'VEC4', 34962, norm=True))
        if G: at['_BONE'] = daten(np.round(np.clip(G[0], 0, 1) * 255).astype(np.uint8), 5121, 'VEC4', 34962, norm=True)  # nur bewegte Figuren, siehe leute.py
        meshes.append(dict(name=name, primitives=[dict(attributes=at, indices=daten(I.astype('<u4'), 5125, 'SCALAR', 34963))])); nodes.append(dict(name=name, mesh=len(meshes) - 1, **(dict(extras=extras) if extras else {})))
    while len(bin_) % 4: bin_.append(0)
    j = json.dumps(dict(asset=dict(version='2.0', generator='bankly'), scene=0, scenes=[dict(nodes=list(range(len(nodes))))], nodes=nodes, meshes=meshes, accessors=acc, bufferViews=views, buffers=[dict(byteLength=len(bin_))])).encode(); j += b' ' * (-len(j) % 4)
    open(path, 'wb').write(struct.pack('<III', 0x46546C67, 2, 12 + 8 + len(j) + 8 + len(bin_)) + struct.pack('<II', len(j), 0x4E4F534A) + j + struct.pack('<II', len(bin_), 0x004E4942) + bytes(bin_))
