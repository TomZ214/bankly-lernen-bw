"""Bewohner: Köpfe, Körper, Hüte und Dinge in der Hand als einzelne Netze an einem gemeinsamen Skelett. src/run-cast.js setzt daraus Figuren zusammen.
Achsen wie in Blender: x zu ihrer linken Hand, y nach hinten, z nach oben, Angaben in Metern.
Farben: '#rrggbb', 'A' und 'B' = Kleiderfarben der Figur. Fell bekommt im Spiel je Figur eine eigene Tönung.
python3 leute.py schreibt leute.glb, python3 leute.py bild zeigt alles als leute.png."""
import sys, math, os, numpy as np
from sdf import *
import bau
R = math.radians
sys.modules.setdefault('leute', sys.modules[__name__])  # tiere.py benutzt dieselben Werkzeuge
# ---- Skelett, dieselben Zahlen stehen in src/run-rig.js ----
B = dict(huefte=(0, 0, .44), brust=(0, 0, .60), kopf=(0, 0, .80), ohrL=(.17, .02, 1.36), ohrR=(-.17, .02, 1.36), armL=(.165, 0, .715), unterL=(.265, 0, .60), armR=(-.165, 0, .715), unterR=(-.265, 0, .60),
         beinL=(.10, 0, .42), knieL=(.105, 0, .24), beinR=(-.10, 0, .42), knieR=(-.105, 0, .24), schweif=(0, .15, .47), mund=(0, -.36, 1.0), ding=(-.375, 0, .475), dingL=(.375, 0, .475),
         rad=(0, 0, 0), radV=(0, -.46, .27), radH=(0, .40, .27))  # ding und dingL hängen an den Händen, bleiben aber aufrecht
NR = {n: i for i, n in enumerate(B)}; J = {n: np.array(p, float) for n, p in B.items()}
HAND = v(.372, 0, .478); H = v(0, -.01, 1.10)
# Rauheit, Metall, Leuchten oder Farbwahl, Art (.25 Fell, .5 Auge, .75 Stoff, 1 Licht)
MAT = dict(fell=(.8, 0, 0, .25), stoff=(.88, 0, 0, .75), leder=(.5, 0, 0, 0), lack=(.22, 0, 0, 0), holz=(.7, 0, 0, 0), gold=(.25, 1, 0, 0), metall=(.35, .9, 0, 0), auge=(.08, 0, 0, .5), licht=(.4, 0, 0, 1), ballon=(.18, 0, 0, .375), haut=(.6, 0, 0, 0))
TEILE = {}  # Name -> [Liste nah, Liste fern]
STUFE = 0   # 0 nah, 1 fern
def ziel(n): return max(10, int(n * (1, .34)[STUFE]))

class Teil:
    """Sammelt Dreiecke: Ecken, Normalen, Farben, _mat, Knochen"""
    def __init__(s): s.P, s.N, s.C, s.X, s.G = [], [], [], [], []
    def tri(s, V, F, N, col, mat, G, ecken=False):  # col je Fläche oder mit ecken=True je Punkt
        F = np.asarray(F); s.P.append(V[F]); s.N.append(N[F]); s.C.append(col[F] if ecken else np.repeat(col[:, None], 3, 1)); s.X.append(np.tile(np.array(mat, float), (len(F), 3, 1))); s.G.append(G[F])
    def farbe(s, c, m):
        x = np.array(MAT[m], float)
        if c in ('A', 'B'): x[2] = .5 if c == 'A' else 1; return np.ones(3), x
        return hexc(c), x
    # Weiches Volumen. lagen: [(farbe, funktion < 0, material)]
    def sdf(s, f, lo, hi, step, tris, base, mat, bone, lagen=(), ao=None, reach=.05, dunkel=.9):
        V, F = mesh(f, np.array(lo, float), np.array(hi, float), step * (1, 1.5)[STUFE], ziel(tris)); lab = np.zeros(len(F), int)
        for i, (c, g, *m) in enumerate(lagen):
            if STUFE and len(m) > 1: continue
            V, F2, side = cut(V, F, g); src, k = [], 0
            for j, t in enumerate(F):
                n = 1 if k < len(F2) and tuple(F2[k]) == tuple(t) else 3; src += [j] * n; k += n
            lab = lab[src]; lab[~side] = i + 1; F = F2
        N = grad(f, V); a = shade(ao or f, V, N, reach, dunkel)[:, None]; pal = [s.farbe(base, mat)] + [s.farbe(c, m[0] if m else mat) for c, _, *m in lagen]
        G = bone(V); c = np.array([p[0] for p in pal])[lab]; x = np.array([p[1] for p in pal])[lab]
        s.P.append(V[F]); s.N.append(N[F]); s.C.append(c[:, None] * (.32 + .68 * a[F])); s.X.append(np.repeat(x[:, None], 3, 1)); s.G.append(G[F]); return s
    # Teile aus dem Baukasten bau.py, alle an einem Knochen
    def bau(s, b, bone):
        for P, N, C, X in zip(b.P, b.N, b.C, b.X):
            for i in range(1, len(P) - 1):
                k = [0, i, i + 1]
                if np.linalg.norm(np.cross(P[k[1]] - P[k[0]], P[k[2]] - P[k[0]])) < 1e-9: continue
                s.P.append(P[k][None]); s.N.append(N[k][None]); s.C.append(np.repeat(np.array(C, float)[None, None], 3, 1)); s.X.append(X[k][None]); s.G.append((bone(P[k]) if callable(bone) else fest(bone)(P[k]))[None])
        return s
    def netz(s):
        T, N, C, X, G = (np.concatenate(q).reshape(-1, q[0].shape[-1]) for q in (s.P, s.N, s.C, s.X, s.G)); auge = (np.abs(X[:, 3] - .5) < .01)[:, None]; Q = np.clip(C, 0, 1) * 255; Q = np.where(auge, np.round(Q), np.round(Q / 3) * 3)
        A = np.concatenate([np.round(T * 500) / 500, np.round(N * 32), Q, np.round(np.clip(X, 0, 1) * 255), np.round(G * np.array([255 / 63, 255 / 63, 16]) * 1.)], 1) + 0.
        U, idx = np.unique(A, axis=0, return_inverse=True); n = U[:, 3:6]; n = n / np.maximum(np.linalg.norm(n, axis=1, keepdims=True), 1e-9); F = idx.reshape(-1, 3); Q = U[F, :3]; F = F[np.linalg.norm(np.cross(Q[:, 1] - Q[:, 0], Q[:, 2] - Q[:, 0]), axis=1) > 1e-7]
        return U[:, :3], n, np.minimum(255, U[:, 6:9]).astype(np.uint8), U[:, 9:13] / 255, F.reshape(-1).astype(np.uint32), np.c_[U[:, 13:15] / 255, U[:, 15:16] / 16, np.zeros(len(U))]
# Gewichte: höchstens zwei Knochen, (erster, zweiter, Anteil des zweiten)
def fest(n): return lambda p: np.tile([NR[n], NR[n], 0.], (len(p), 1))
def kette(names, pts, soft=.3):
    def f(p):
        t = along(pts, p); i = np.clip(np.round(t).astype(int), 1, len(names) - 1); w = sm(-soft, soft, t - i); ids = np.array([NR[n] for n in names]); return np.c_[ids[i - 1], ids[i], w]
    return f
def seite(l, r):  # links und rechts getrennt
    def f(p): return np.where(p[:, :1] > 0, l(p), r(p))
    return f
sp = lambda q, s: np.asarray(q, float) * [s, 1, 1]
def teil(f):
    global STUFE; out = []
    for STUFE in (0, 1): t = Teil(); f(t); out.append(t)
    STUFE = 0; TEILE[f.__name__] = out; return f

# ================= Köpfe =================
def platte(b, x, y, z, w, h, c): b.box((x, y, z - h), (w * 2, .014, h), c, .004)
def mat(b, m, farbwahl=None):
    x = np.array(MAT[m], float)
    for i in range(len(b.X)): q = np.tile(x, (len(b.X[i]), 1)); q[:, 2] = np.where(np.isin(b.X[i][:, 2], (.5, 1.)), b.X[i][:, 2], x[2]); b.X[i] = q
    return b
def vorn(f, x, z):
    y = np.linspace(-.9, .1, 1600); d = f(np.c_[np.full(1600, x), y, np.full(1600, z)]); return y[np.argmax(d < 0)]
def auge(t, f, x=.135, z=.045, r=(.082, .05, .106), aus=.024, yaw=12):
    """Augapfel vor dem Kopf. Farbe = Lage auf dem Auge und Seite, den Rest zeichnet der Shader."""
    n, m = ((12, 3), (8, 2))[STUFE]
    for s in (1, -1):
        c = v(x * s, vorn(f, x, H[2] + z) + r[1] - aus, H[2] + z); M = rot('z', yaw * s); V, C = [], []
        for i in range(m + 1):
            for j in range(n):
                e = i / m * R(82); a = 2 * math.pi * j / n; q = v(math.sin(e) * math.cos(a), -math.cos(e), math.sin(e) * math.sin(a)); V.append(q); C.append((q[0] * .5 + .5, q[2] * .5 + .5, .25 + .5 * (s > 0)))
        V = np.array(V); F = [q for i in range(m) for j in range(n) for q in ((i * n + j, i * n + (j + 1) % n, (i + 1) * n + (j + 1) % n), (i * n + j, (i + 1) * n + (j + 1) % n, (i + 1) * n + j)) if len({tuple(np.round(V[k], 5)) for k in q}) == 3]
        N = unit(V / np.array(r)) @ M.T; F = np.array(F); P = (V * np.array(r)) @ M.T + c
        if np.einsum('ij,ij->', np.cross(P[F[:, 1]] - P[F[:, 0]], P[F[:, 2]] - P[F[:, 0]]), N[F[:, 0]]) < 0: F = F[:, ::-1]
        t.tri(P, F, N, np.array(C), MAT['auge'], fest('kopf')(P), True)
def mund(t, f, z=-.175, w=.085, h=.07, col='#5a1420'):
    """Lachender Mund. Der Knochen mund macht ihn auf und zu, sein Gelenk liegt am oberen Rand."""
    n = (9, 5)[STUFE]; top, low, tong = [], [], []
    for i in range(n):
        q = -1 + 2 * i / (n - 1); x = q * w; a = H[2] + z + .022 * q * q; b = a - h * math.sqrt(max(0, 1 - q * q)) * .98 - .004
        top.append(v(x, vorn(f, x, a) - .006, a)); low.append(v(x, vorn(f, x, b) - .006, b)); m = a + (b - a) * .55; tong.append(v(x, vorn(f, x, m) - .007, m))
    V = np.array(top + tong + low); F = []
    for i in range(n - 1): F += [(i, i + 1, n + i + 1), (i, n + i + 1, n + i), (n + i, n + i + 1, 2 * n + i + 1), (n + i, 2 * n + i + 1, 2 * n + i)]
    F = np.array(F)[:, ::-1]; N = np.tile(v(0, -1, .1), (len(V), 1)); g = np.array([hexc(col) if k % 4 < 2 else hexc('#e8687a') for k in range(len(F))])
    if np.cross(V[F[1, 1]] - V[F[1, 0]], V[F[1, 2]] - V[F[1, 0]])[1] > 0: F = F[:, ::-1]
    t.tri(V, F, N, g, MAT['haut'], fest('mund')(V))
def nase(t, f, z=-.05, r=(.048, .034, .032), col='#2a1312'):
    y = vorn(f, 0, H[2] + z); c = v(0, y + .004, H[2] + z); t.sdf(ell(c, r), c - .08, c + .08, .014, 70, col, 'lack', fest('kopf'))
wange = lambda x=.25, z=-.085, r=.058: ('#f59a8c', lambda p: np.hypot(np.abs(p[..., 0]) - x, (p[..., 2] - H[2] - z) * 1.25) - r + np.maximum(p[..., 1] + .05, 0) * 3, 'fell', 1)
LO, HI = (-.52, -.62, .68), (.52, .5, 1.56)
def kopf(t, base, lagen=(), r=(.37, .335, .325), schnauze=((0, -.27, -.10), (.165, .155, .115)), backe=(.20, -.05, -.10, .19), mehr=(), tris=820, bone=None):
    f = su(.10, ell(H, r), both(ell(H + v(*backe[:3]), (backe[3],) * 3)), ell(H + v(*schnauze[0]), schnauze[1]), *mehr); t.sdf(f, LO, HI, .026, tris, base, 'fell', bone or fest('kopf'), lagen, reach=.05); return f
def ohr(t, spitze, r, base, innen, k=2.0, wurzel=None, rand=None, tris=130, c='L', lagen=()):
    """Ohr als flacher Schlauch vom Gelenk zur Spitze, r = Dicke unten, mitte, oben"""
    for s, c in ((1, 'L'), (-1, 'R')):
        a = sp(wurzel if wurzel is not None else J['ohrL'] - v(.01, 0, .04), s); b = sp(spitze, s); m = (a + b) / 2; y = a[1]
        f = squash(su(.05, cap(a, m, r[0], r[1]), cap(m, b, r[1], r[2])), k, (0, y, 0)); q = max(r[:2]); d = unit(b - a); L = np.linalg.norm(b - a)
        inn = lambda p, a=a, b=b, m=m: np.maximum(mn(cap(a + (b - a) * .1, m, r[0] * .62, r[1] * .62), cap(m, b - (b - a) * .12, r[1] * .62, r[2] * .5))(p * [1, 0, 1] + [0, y, 0]), p[..., 1] - y + .2 * q / k)
        t.sdf(f, np.minimum(a, b) - q * 1.3, np.maximum(a, b) + q * 1.3, .02, tris, base, 'fell', lambda p, a=a, d=d, L=L, c=c: np.c_[np.full(len(p), NR['kopf']), np.full(len(p), NR['ohr' + c]), sm(0, .3, (p - a) @ d / L)], [(innen, inn, 'fell')] + list(lagen), reach=.03)
weich = lambda x: ('#fff3e2', x, 'fell')
def bauch_hell(z, w=.5):  # helles Untergesicht
    return lambda p: p[..., 2] - H[2] - z + .32 * np.abs(p[..., 0]) - .0 + np.maximum(p[..., 1] - .02, 0) * 3

@teil
def kopf_igel(t):
    face = lambda p: np.maximum(np.hypot(p[..., 0] / .30, (p[..., 2] - H[2] + .055) / .285) - 1, (p[..., 1] + .06) * 3)
    f = kopf(t, '#8a5a38', [('#ffe6c4', face, 'fell'), wange(.22)], schnauze=((0, -.32, -.09), (.105, .17, .085))); nase(t, f, -.055, (.05, .042, .042)); auge(t, f, .125, .04); mund(t, f, -.165, .07, .055)
    ohr(t, (.31, -.02, 1.36), (.075, .08, .06), '#8a5a38', '#f7b79a', wurzel=(.255, -.02, 1.29), tris=70)
    # Stacheln
    n = (150, 60)[STUFE]; b = bau.B(); gs = math.pi * (3 - math.sqrt(5)); P = []
    for i in range(n):
        z = 1 - 2 * (i + .5) / n; r = math.sqrt(1 - z * z); q = v(r * math.cos(i * gs), r * math.sin(i * gs), z)
        if q[1] < -.12 + .42 * max(0, .35 - q[2]) or q[2] < -.72 or (q[1] < .12 and q[2] < .25 and abs(q[0]) > .5): continue
        o = H + q * [.35, .32, .31]; d = unit(q + v(0, .55, .05)); a = unit(np.cross(d, (0, 0, 1.))); c = np.cross(a, d); L = (.15, .19)[STUFE]; w = (.034, .055)[STUFE]; K = [o + (a * math.cos(k) + c * math.sin(k)) * w for k in (0, 2.09, 4.19)]; tip = o + d * L
        for k in range(3):
            T = np.array([K[k], K[(k + 1) % 3], tip]); e = unit(T.mean(0) - o - d * L * .3)
            if np.cross(T[1] - T[0], T[2] - T[0]) @ e < 0: T = T[::-1]
            col = np.array([hexc('#f5dcae') if np.allclose(x, tip) else hexc('#4a2c1a') for x in T]); t.P.append(T[None]); t.N.append(np.repeat(unit(q + e * .5)[None], 3, 0)[None]); t.C.append(col[None]); t.X.append(np.tile(MAT['fell'], (1, 3, 1)).astype(float)); t.G.append(fest('kopf')(T)[None])
@teil
def kopf_dachs(t):
    str_ = lambda p: np.maximum(np.abs(np.abs(p[..., 0]) - .145 - .03 * sm(1.0, 1.35, p[..., 2])) - (.075 - .03 * sm(-.25, -.45, p[..., 1])), -(p[..., 2] - H[2] + .17 + .3 * np.abs(p[..., 1] + .2)))
    f = kopf(t, '#6d6a72', [('#fbf8f0', lambda p: np.maximum(p[..., 1] - .02 - .08 * sm(.9, 1.2, p[..., 2]), -.2 - (p[..., 2] - H[2] + .02) * 0) , 'fell'), ('#26242c', str_, 'fell')], schnauze=((0, -.31, -.11), (.13, .18, .10)))
    nase(t, f, -.06, (.055, .04, .04), '#1c1a20'); auge(t, f, .14, .05); mund(t, f, -.18, .075, .06); ohr(t, (.30, .03, 1.42), (.075, .08, .06), '#26242c', '#fbf8f0', wurzel=(.235, .02, 1.33), tris=70)
@teil
def kopf_hase(t):
    f = kopf(t, '#c9b3a0', [weich(bauch_hell(-.02)), wange(.23)], r=(.345, .32, .325), schnauze=((0, -.265, -.10), (.135, .12, .095)), backe=(.17, -.10, -.11, .175))
    nase(t, f, -.055, (.034, .022, .022), '#f0788a'); auge(t, f, .14, .05, (.082, .05, .112)); mund(t, f, -.16, .06, .055); ohr(t, (.255, .10, 1.90), (.085, .105, .055), '#c9b3a0', '#f9b9b4', 2.4, wurzel=(.135, .03, 1.34), tris=190)
    b = bau.B(); y = vorn(f, 0, H[2] - .175)
    for s in (-1, 1): platte(b, s * .016, y - .004, H[2] - .178, .015, .034, '#ffffff')
    if not STUFE: t.bau(mat(b, 'lack'), 'kopf')
@teil
def kopf_baer(t):
    f = kopf(t, '#8a5530', [('#e9c79a', lambda p: np.hypot(p[..., 0] / .185, (p[..., 2] - H[2] + .12) / .145) - 1 + np.maximum(p[..., 1] + .22, 0) * 6, 'fell'), wange(.27, -.07)], r=(.39, .35, .335), schnauze=((0, -.29, -.115), (.175, .15, .125)))
    nase(t, f, -.045, (.066, .04, .044)); auge(t, f, .14, .075, (.07, .045, .092)); mund(t, f, -.185, .08, .06); ohr(t, (.31, .0, 1.41), (.10, .105, .09), '#8a5530', '#e9c79a', 1.9, wurzel=(.27, .0, 1.36), tris=110)
@teil
def kopf_storch(t):
    f = kopf(t, '#fbfaf4', [('#2b2b33', lambda p: np.hypot((np.abs(p[..., 0]) - .14) / .088, (p[..., 2] - H[2] - .05) / .098) - 1 + np.maximum(p[..., 1] + .14, 0) * 9, 'fell')], r=(.29, .29, .30), schnauze=((0, -.22, -.03), (.10, .10, .085)), backe=(.12, -.04, -.10, .16), mehr=(cap(H + v(0, .05, .24), H + v(0, .20, .33), .05, .012), cap(H + v(0, .05, .22), H + v(0, .23, .25), .05, .012)))
    auge(t, f, .125, .055, (.068, .045, .088)); s = H + v(0, -.26, -.045)
    for z, k, c in ((.012, 1., '#ff5a2e'), (-.026, .93, '#e2431f')): t.sdf(cap(s + v(0, 0, z), s + v(0, -.47 * k, z * .4 - .17), .066, .012), s - v(.1, .6, .3), s + v(.1, .08, .12), .02, 130, c, 'lack', fest('kopf' if z > 0 else 'mund'))
@teil
def kopf_katze(t):
    strf = lambda p: np.maximum(np.abs(np.abs(p[..., 0] / .062 + 0) % 2 - 1) - .55 + 0 * p[..., 0], np.maximum(-(p[..., 2] - H[2] - .20 - .3 * np.abs(p[..., 0])), np.abs(p[..., 0]) - .16))
    f = kopf(t, '#e8a04c', [('#b86a24', strf, 'fell'), weich(lambda p: np.hypot(p[..., 0] / .20, (p[..., 2] - H[2] + .14) / .13) - 1 + np.maximum(p[..., 1] + .20, 0) * 6), wange(.25)], r=(.38, .32, .315), schnauze=((0, -.265, -.115), (.13, .11, .085)))
    nase(t, f, -.065, (.036, .022, .022), '#e8687a'); auge(t, f, .145, .045, (.088, .05, .104)); mund(t, f, -.17, .06, .05); ohr(t, (.31, .03, 1.52), (.135, .10, .012), '#e8a04c', '#f7b0a6', 2.0, wurzel=(.20, .02, 1.30), tris=120)
@teil
def kopf_maus(t):
    f = kopf(t, '#a9a3b0', [weich(bauch_hell(-.05)), wange(.22)], r=(.33, .32, .30), schnauze=((0, -.30, -.09), (.095, .15, .08)), backe=(.15, -.08, -.10, .165))
    nase(t, f, -.05, (.036, .03, .03), '#f0788a'); auge(t, f, .125, .045, (.076, .048, .098)); mund(t, f, -.155, .055, .05); ohr(t, (.37, .04, 1.45), (.13, .165, .15), '#a9a3b0', '#f9b9b4', 3.4, wurzel=(.24, .02, 1.33), tris=170)
@teil
def kopf_schwein(t):
    f = kopf(t, '#f6a9a4', [('#fbc9c0', bauch_hell(-.10), 'fell'), wange(.26, -.06)], r=(.38, .335, .325), schnauze=((0, -.25, -.095), (.15, .12, .11)))
    y = vorn(f, 0, H[2] - .085); c = v(0, y, H[2] - .085); g = lambda p: np.maximum(np.hypot(p[..., 0] / .092, (p[..., 2] - c[2]) / .068) - 1, 0) * .07 + np.abs(p[..., 1] - c[1] + .012) - .028
    t.sdf(ell(c + v(0, -.014, 0), (.094, .04, .070)), c - .13, c + .13, .018, 90, '#ec8a88', 'fell', fest('kopf'), [('#8d3b41', lambda p: np.hypot((np.abs(p[..., 0]) - .034) / .017, (p[..., 2] - c[2]) / .027) - 1, 'fell')])
    auge(t, f, .14, .06, (.074, .046, .096)); mund(t, f, -.195, .075, .06); ohr(t, (.36, -.13, 1.36), (.10, .11, .02), '#f6a9a4', '#e98f8c', 2.0, wurzel=(.235, -.04, 1.33), tris=110)
@teil
def kopf_reh(t):
    f = kopf(t, '#b9763f', [weich(lambda p: np.hypot(p[..., 0] / .15, (p[..., 2] - H[2] + .16) / .11) - 1 + np.maximum(p[..., 1] + .24, 0) * 6), ('#ffe9c8', lambda p: np.min([np.linalg.norm(p - H - v(x, y, z), axis=-1) - .03 for x, y, z in ((.12, .16, .28), (-.10, .20, .26), (.0, .27, .20), (.22, .20, .15), (-.21, .22, .14), (.09, .31, .06), (-.10, .31, .04))], 0), 'fell', 1), wange(.23)], r=(.34, .32, .32), schnauze=((0, -.30, -.12), (.125, .16, .10)), backe=(.16, -.07, -.10, .165))
    nase(t, f, -.075, (.05, .034, .034), '#33201c'); auge(t, f, .14, .05, (.084, .05, .112)); mund(t, f, -.19, .06, .05); ohr(t, (.50, .05, 1.42), (.07, .105, .015), '#b9763f', '#ffe3cc', 2.0, wurzel=(.25, .02, 1.27), tris=120)
    for s in (1, -1): t.sdf(cap(H + v(.10 * s, .03, .28), H + v(.13 * s, .05, .39), .026, .02), H + v(.1 * s - .1, -.1, .2), H + v(.1 * s + .1, .15, .5), .02, 40, '#8a5a36', 'fell', fest('kopf'))
@teil
def kopf_biber(t):
    f = kopf(t, '#7a4a2a', [('#c99a68', lambda p: np.hypot(p[..., 0] / .19, (p[..., 2] - H[2] + .13) / .13) - 1 + np.maximum(p[..., 1] + .22, 0) * 6, 'fell'), wange(.27, -.07)], r=(.375, .335, .32), schnauze=((0, -.275, -.105), (.17, .13, .105)))
    nase(t, f, -.04, (.064, .036, .038)); auge(t, f, .14, .07, (.068, .045, .088)); mund(t, f, -.17, .075, .055); ohr(t, (.31, .02, 1.36), (.065, .07, .06), '#7a4a2a', '#c99a68', 2., wurzel=(.265, .02, 1.31), tris=60); y = vorn(f, 0, H[2] - .175); b = bau.B()
    for s in (-1, 1): platte(b, s * .021, y - .008, H[2] - .172, .02, .062, '#fffbe8')
    t.bau(mat(b, 'lack'), 'kopf')

# ================= Körper =================
rumpf = su(.06, cap((0, 0, .50), (0, 0, .70), .178, .128), ell((0, -.03, .535), (.185, .172, .14)), both(cap((.07, 0, .70), (.15, 0, .70), .075, .066)))
bein = lambda s, r=1.: su(.03, cap(sp((.095, 0, .42), s), sp(J['knieL'], s), .090 * r, .074 * r), cap(sp(J['knieL'], s), sp((.108, .004, .09), s), .074 * r, .066 * r))
becken = ell((0, 0, .455), (.182, .168, .115))
def beinG(p):
    z = p[:, 2]; l = np.where(p[:, 0] > 0, NR['beinL'], NR['beinR']); k = np.where(p[:, 0] > 0, NR['knieL'], NR['knieR']); oben = sm(.47, .37, z) * sm(0, .03, np.abs(p[:, 0])); knie = sm(.29, .19, z); return np.where((z > .33)[:, None], np.c_[np.full(len(p), NR['huefte']), l, oben], np.c_[l, k, knie])
def rumpfG(p): return np.c_[np.full(len(p), NR['huefte']), np.full(len(p), NR['brust']), sm(.48, .66, p[:, 2])]
def armG(c):
    s = 1 if c == 'L' else -1; return kette(['brust', 'arm' + c, 'unter' + c, 'unter' + c], [sp((.09, 0, .73), s), sp(J['armL'], s), sp(J['unterL'], s), sp(HAND, s)], .3)
def arme(t, col, m='stoff', lang=.86, haut='#ffffff', dick=1., lagen=()):
    for s, c in ((1, 'L'), (-1, 'R')):
        a, e, h = sp(J['armL'], s), sp(J['unterL'], s), sp(HAND, s); d = unit(h - e); f = su(.02, cap(a - v(.03 * s, 0, 0), e, .070 * dick, .060 * dick), cap(e, e + (h - e) * lang, .060 * dick, .062 * dick)); lo, hi = np.minimum(a, h) - .16, np.maximum(a, h) + .16
        t.sdf(f, lo, hi, .022, 150, col, m, armG(c), lagen, ao=mn(rumpf, f)); hand = su(.02, ell(h, (.052, .055, .056)), cap(h + v(0, -.02, 0), h + v(-.02 * s, -.065, .012), .024, .021), cap(h, h + d * .05, .042, .034))
        t.sdf(hand, h - .13, h + .13, .02, 80, haut, 'fell', fest('unter' + c))
def schuhe(t, col, sohle='#f4efe4', hoch=.0, m='leder'):
    for s, c in ((1, 'L'), (-1, 'R')):
        f = su(.04, ell(sp((.112, -.055, .055), s), (.070, .118, .058)), ell(sp((.108, .015, .07 + hoch / 2), s), (.064, .072, .072 + hoch))); g = lambda p, f=f: np.maximum(f(p), .004 - p[..., 2])
        t.sdf(g, sp((.112, -.05, .1), s) - .19, sp((.112, -.05, .1), s) + .19, .022, 90, col, m, fest('knie' + c), [(sohle, lambda p: p[..., 2] - .030, 'leder')])
def schweif(t, pts, r, col, lagen=(), tris=120, squ=None, m='fell'):
    P = curve([np.array(q, float) for q in pts], 4); f = path(P, list(np.interp(np.linspace(0, 1, len(P)), np.linspace(0, 1, len(r)), r)))
    if squ: f = squ(f)
    t.sdf(f, P.min(0) - max(r) * 1.4, P.max(0) + max(r) * 1.4, .024, tris, col, m, fest('schweif'), lagen)
HL, HH = (-.42, -.42, .0), (.42, .42, .92)
@teil
def koerper_hose(t):  # Hemd, Weste, Hose
    alle = mn(rumpf, becken, bein(1), bein(-1)); hemd = lambda p: np.maximum(rumpf(p) - .014, .44 - p[..., 2])
    t.sdf(hemd, HL, HH, .026, 300, 'A', 'stoff', rumpfG, [('B', lambda p: np.maximum(np.maximum(.055 + (.74 - p[..., 2]) * .10 - np.abs(p[..., 0]) - np.maximum(p[..., 1], 0) * 2, p[..., 2] - .745), .0 * p[..., 0] - 1), 'stoff'), ('#ffd66a', lambda p: np.min([np.linalg.norm(p - v(.0, -.20, z), axis=-1) - .02 for z in (.50, .58, .66)], 0), 'gold', 1)], ao=mn(alle, both(cap(J['armL'], J['unterL'], .07))))
    t.sdf(su(.03, becken, bein(1), bein(-1)), HL, HH, .025, 330, '#ffffff' if 0 else '#4a5a78', 'stoff', beinG, [('#6d4a30', lambda p: np.abs(p[..., 2] - .455) - .02, 'leder', 1)], ao=mn(alle, hemd)); arme(t, 'A'); schuhe(t, '#7a4a2e')
@teil
def koerper_kleid(t):  # Kleid mit Schürze und Puffärmeln
    glocke = lambda p: (np.hypot(p[..., 0], p[..., 1] * 1.05) - (.165 + .20 * sm(.58, .17, p[..., 2]) + .012 * np.sin(np.arctan2(p[..., 1], p[..., 0]) * 9) * sm(.45, .2, p[..., 2]))) * .8
    f = lambda p: np.maximum(np.minimum(np.maximum(glocke(p), p[..., 2] - .56), rumpf(p) - .012), .165 - p[..., 2]); sch = lambda p: np.maximum(np.maximum(np.abs(p[..., 0]) - .10 - .10 * sm(.52, .3, p[..., 2]), p[..., 1] + .05), np.maximum(p[..., 2] - .545, .205 - p[..., 2]))
    t.sdf(f, (-.46, -.46, .1), (.46, .46, .92), .028, 420, 'A', 'stoff', lambda p: np.c_[np.full(len(p), NR['huefte']), np.full(len(p), NR['brust']), sm(.50, .66, p[:, 2])], [('#fffaf0', lambda p: .60 + .09 * sm(.10, .0, np.abs(p[..., 0])) * (p[..., 1] < 0) - p[..., 2], 'stoff'), ('B', sch, 'stoff'), ('B', lambda p: np.abs(p[..., 2] - .548) - .022, 'stoff'), ('#ffe08a', lambda p: np.abs(p[..., 2] - .195) - .013, 'stoff', 1)], ao=mn(f, both(cap(J['armL'], J['unterL'], .07))))
    t.sdf(su(.03, becken, bein(1, .8), bein(-1, .8)), HL, (.42, .42, .5), .028, 150, '#fff4e8', 'stoff', beinG, ao=f); arme(t, '#fffaf0', lang=.25, dick=1.18); schuhe(t, 'B')
    for s, c in ((1, 'L'), (-1, 'R')): e, h = sp(J['unterL'], s), sp(HAND, s); t.sdf(cap(e, h, .046, .044), np.minimum(e, h) - .1, np.maximum(e, h) + .1, .02, 60, '#ffffff', 'fell', fest('unter' + c))
@teil
def koerper_mantel(t):  # Mantel bis zum Knie, Schal, Stiefel
    saum = lambda p: (np.hypot(p[..., 0], p[..., 1] * 1.06) - (.178 + .085 * sm(.56, .24, p[..., 2]))) * .85
    f = lambda p: np.maximum(np.minimum(np.maximum(saum(p), p[..., 2] - .56), rumpf(p) - .022), .245 - p[..., 2]); off = lambda p: np.maximum(np.abs(p[..., 0] - .012) - .006 - .02 * sm(.4, .25, p[..., 2]), p[..., 1])
    t.sdf(f, (-.4, -.4, .2), (.4, .4, .92), .026, 380, 'A', 'stoff', lambda p: np.c_[np.full(len(p), NR['huefte']), np.full(len(p), NR['brust']), sm(.50, .66, p[:, 2])], [('#2a2f3a', off, 'stoff', 1), ('#ffe6a8', lambda p: np.min([np.linalg.norm(p - v(-.05, vorn(f, -.05, z), z), axis=-1) - .021 for z in (.42, .52, .62)], 0), 'lack', 1)], ao=mn(f, both(cap(J['armL'], J['unterL'], .07))))
    t.sdf(su(.03, becken, bein(1), bein(-1)), HL, (.42, .42, .5), .028, 190, '#3b4252', 'stoff', beinG, ao=f); arme(t, 'A', dick=1.08, lagen=[('B', lambda p: .335 - np.abs(p[..., 0]), 'stoff', 1)]); schuhe(t, '#5b3a2a', hoch=.05)
    ring = lambda p: np.hypot(np.hypot(p[..., 0], p[..., 1] * 1.02) - .115, (p[..., 2] - .765 - p[..., 1] * .12) * .8) - .05
    t.sdf(ring, (-.3, -.3, .6), (.3, .3, .92), .026, 150, 'B', 'stoff', fest('brust')); t.sdf(box((.075, -.185, .62), (.045, .02, .12), .018, rot('x', -6)), (-.05, -.3, .45), (.2, -.05, .8), .022, 60, 'B', 'stoff', fest('brust'), [('#fff4dc', lambda p: np.abs((p[..., 2] - .5) % .08 - .04) - .012, 'stoff', 1)])
@teil
def koerper_latz(t):  # Latzhose oder Bäckerschürze über gestreiftem Hemd
    alle = mn(rumpf, becken, bein(1), bein(-1)); vor = lambda p: np.maximum(np.maximum(rumpf(p) - .022, p[..., 2] - .665), np.maximum(p[..., 1] + .02, .40 - p[..., 2]))
    t.sdf(lambda p: rumpf(p) - .010, HL, HH, .026, 280, 'A', 'stoff', rumpfG, [('B', lambda p: np.maximum(np.maximum(p[..., 2] - .665, np.abs(p[..., 0]) - .135), p[..., 1]), 'stoff'), ('B', lambda p: np.maximum(np.abs(np.abs(p[..., 0]) - .095) - .022, .6 - p[..., 2]), 'stoff'), ('#ffd66a', lambda p: np.min([np.linalg.norm(p - v(x, vorn(rumpf, x, .645) - .01, .645), axis=-1) - .022 for x in (-.095, .095)], 0), 'gold', 1)], ao=mn(alle, both(cap(J['armL'], J['unterL'], .07))))
    t.sdf(su(.03, becken, bein(1, 1.05), bein(-1, 1.05)), HL, HH, .025, 330, 'B', 'stoff', beinG, [('B' if 0 else '#fff2d6', lambda p: np.abs(p[..., 2] - .115) - .018, 'stoff', 1)], ao=alle); arme(t, 'A', lang=.45); schuhe(t, '#d8483c')
    for s, c in ((1, 'L'), (-1, 'R')): e, h = sp(J['unterL'], s), sp(HAND, s); t.sdf(cap(e, h, .048, .046), np.minimum(e, h) - .1, np.maximum(e, h) + .1, .02, 60, '#ffffff', 'fell', fest('unter' + c))

# ================= Schweife =================
@teil
def schweif_kurz(t): schweif(t, [(0, .15, .47), (0, .23, .50)], [.05, .075, .07], '#ffffff', tris=60)
@teil
def schweif_lang(t): schweif(t, [(0, .15, .46), (0, .32, .40), (0, .46, .55), (0, .52, .76), (.05, .54, .88)], [.05, .046, .042, .036, .018], '#ffffff', tris=120)
@teil
def schweif_maus(t): schweif(t, [(0, .15, .44), (0, .34, .30), (.05, .52, .36), (.04, .62, .56)], [.030, .022, .018, .010], '#f0a8a4', tris=90)
@teil
def schweif_biber(t): t.sdf(ell((0, .36, .30), (.13, .24, .035), rot('x', -38)), (-.25, .05, 0), (.25, .65, .6), .026, 110, '#4a3024', 'leder', fest('schweif'))

# ================= Hüte und Dinge =================
def dinge(knochen='kopf'):
    b = bau.B(fein=not STUFE); return b
def runde(b, c, r, h, col, n=14): return b.dreh([(0, 0), (r, 0), (r, h), (0, h)], col, n if b.fein else 8, 30, c=c)
@teil
def hut_koch(t):
    f = su(.05, cap(H + v(0, .03, .25), H + v(0, .04, .38), .20, .20), *[ell(H + v(.13 * math.cos(a), .04 + .13 * math.sin(a), .47), (.13, .13, .11)) for a in np.linspace(0, 2 * math.pi, 7)[:-1]], ell(H + v(0, .04, .50), (.14, .14, .11)))
    t.sdf(f, H + v(-.36, -.34, .1), H + v(.36, .40, .72), .028, 260, '#ffffff', 'stoff', fest('kopf'), [('B', lambda p: np.abs(p[..., 2] - H[2] - .275) - .025, 'stoff')])
@teil
def hut_post(t):
    b = bau.B(fein=not STUFE); n = 16 if b.fein else 9; c = H + v(0, .02, .22); b.dreh([(.25, 0), (.265, .07), (.30, .15), (.28, .185), (0, .21)], 'W1', n, 30, c=c); b.dreh([(.255, .0), (.272, .055)], '#ffcf3a', n, 30, c=c)
    P = [(.27 * math.sin(a), -.27 * math.cos(a) + .02) for a in np.linspace(-1.15, 1.15, 9)]; Q = [(.36 * math.sin(a), -.40 * math.cos(a) + .02) for a in np.linspace(-1.0, 1.0, 9)]
    G = [[(x + c[0], y, c[2] + .02) for x, y in P], [(x + c[0], y, c[2] - .035) for x, y in Q]]; b.quads(np.array(G), '#22262e'); b.quads(np.array(G)[::-1] - v(0, 0, .012), '#22262e'); b.kugel(c + v(0, -.285, .10), .035, '#ffcf3a', 6); t.bau(mat(b, 'leder'), 'kopf')
@teil
def hut_wandern(t):
    b = bau.B(fein=not STUFE); n = 18 if b.fein else 9; c = H + v(0, .02, .24); b.dreh([(.0, .0), (.40, -.02), (.42, .0), (.27, .03), (.245, .17), (.20, .23), (0, .235)], '#5d7a3e', n, 30, c=c); b.dreh([(.268, .035), (.258, .085)], '#7a3b2a', n, 30, c=c)
    F = [(.27, .04), (.33, .16), (.36, .34), (.30, .30), (.25, .16)]
    for g in (1, -1): b.face([c + v(x, -.02 * g * 0, z + .03) for x, z in F][::g], '#e8483c')
    t.bau(mat(b, 'stoff'), 'kopf')
@teil
def hut_stroh(t):
    b = bau.B(fein=not STUFE); n = 18 if b.fein else 9; c = H + v(0, .03, .22); b.dreh([(0, -.01), (.47, -.03), (.48, -.01), (.28, .035), (.25, .15), (.16, .21), (0, .22)], '#f0cf7c', n, 40, c=c); b.dreh([(.284, .035), (.266, .10)], 'A1', n, 30, c=c)
    t.bau(mat(b, 'stoff'), 'kopf')
@teil
def hut_bollen(t):  # Schwarzwälder Bollenhut mit elf roten Bollen
    b = bau.B(fein=not STUFE); n = 16 if b.fein else 9; c = H + v(0, .03, .235); b.dreh([(0, -.01), (.40, -.02), (.41, .0), (.24, .03), (.22, .10), (0, .12)], '#fbf4e4', n, 40, c=c); m = mat(b, 'stoff'); t.bau(m, 'kopf')
    for k, (x, y, z, r) in enumerate([(0, 0, .19, .125), (.18, -.13, .10, .105), (-.18, -.13, .10, .105), (.0, -.22, .10, .11), (.23, .06, .09, .10), (-.23, .06, .09, .10), (.11, .20, .09, .10), (-.11, .20, .09, .10), (.10, -.06, .20, .095), (-.10, -.06, .20, .095), (0, .13, .19, .095)]): q = c + v(x, y, z); t.sdf(ell(q, (r, r, r * .85)), q - r * 1.2, q + r * 1.2, .045, 46, '#e3202c', 'fell', fest('kopf'))
@teil
def hut_muetze(t):
    f = lambda p: np.maximum(ell(H + v(0, .02, .02), (.392, .36, .37))(p), .16 - (p[..., 2] - H[2]) - .25 * p[..., 1])
    t.sdf(f, H + v(-.45, -.45, 0), H + v(.45, .45, .5), .03, 220, 'B', 'stoff', fest('kopf'), [('#fff6e6', lambda p: .235 - (p[..., 2] - H[2]) - .25 * p[..., 1], 'stoff')]); q = H + v(0, .05, .43); t.sdf(ell(q, (.085,) * 3), q - .1, q + .1, .04, 50, '#fff6e6', 'fell', fest('kopf'))
@teil
def ding_korb(t):  # Korb in der rechten Hand
    b = bau.B(fein=not STUFE); n = 14 if b.fein else 7; c = HAND * [-1, 1, 1] + v(-.02, 0, -.30); b.dreh([(0, 0), (.13, 0), (.17, .15), (.185, .16), (.165, .165), (.12, .05), (0, .05)], '#c98d4a', n, 30, c=c); b.rohr([c + v(.17 * math.cos(a), 0, .15 + .16 * math.sin(a)) for a in np.linspace(0, math.pi, 7)], .014, '#a56a32', 5); t.bau(mat(b, 'holz'), 'ding')
    for i, (x, y, col) in enumerate(((.05, .05, '#e8483c'), (-.07, .02, '#ffcf45'), (.0, -.08, '#7cc65a'), (.08, -.05, '#ff8a3c'))): q = c + v(x, y, .15); t.sdf(ell(q, (.062,) * 3), q - .07, q + .07, .03, 40, col, 'lack', fest('ding'))
@teil
def ding_taschen(t):  # Einkaufstaschen in beiden Händen
    for s, c, col in ((1, 'dingL', '#ff7a4a'), (-1, 'ding', '#12b391')):
        b = bau.B(fein=not STUFE); h = sp(HAND, s) + v(0, 0, -.33); b.box(h, (.11, .23, .24), col, .008); b.box(h + v(0, 0, .09), (.114, .10, .08), '#fff6e6', 0)
        for x in (-.03, .03): b.rohr([h + v(x, y, z) for y, z in ((-.06, .23), (-.045, .31), (.045, .31), (.06, .23))], .007, '#fff6e6', 4)
        t.bau(mat(b, 'leder'), c)
@teil
def ding_schirm(t):  # aufgespannter Schirm, steht am Knochen ding
    b = bau.B(fein=not STUFE); n = 8; o = J['ding']; top = o + v(0, 0, 1.36); b.m = 'metall'; b.rohr([o - v(0, 0, .10), top], .011, '#e8e4da', 5); b.rohr([o + v(0, 0, -.10), o + v(0, 0, -.16), o + v(0, -.03, -.19), o + v(0, -.06, -.16)], .016, '#7a4a2a', 5); G, W = [], 3 if b.fein else 2
    m = len(b.X); r0 = .62
    for i in range(W + 1):
        e = i / W * R(66); G.append([top + v(r0 * math.sin(e) / math.sin(R(66)) * math.cos(a), r0 * math.sin(e) / math.sin(R(66)) * math.sin(a), -(1 - math.cos(e)) * .52 - (.035 if i == W and k % 2 else 0)) for k, a in enumerate(np.linspace(0, 2 * math.pi, n * 2 + 1)[:-1])])
    G = np.array(G); N = unit(G - (top - v(0, 0, .75))); mat(b, 'metall'); c = bau.B(); cols = ['W1' if (j // 2) % 2 else 'A1' for j in range(n * 2)]
    for i in range(W):
        for j in range(n * 2):
            k = [(i, j), (i, (j + 1) % (n * 2)), (i + 1, (j + 1) % (n * 2)), (i + 1, j)]; P = np.array([G[q] for q in k]); q = np.array([N[x] for x in k])
            if i == 0: P, q = P[[0, 2, 3]], q[[0, 2, 3]]
            up = bau.newell(P)[2] > 0; c.face(P if up else P[::-1], cols[j], q if up else q[::-1]); c.face((P if not up else P[::-1]) - v(0, 0, .006), cols[j], -(q if not up else q[::-1]))
    t.bau(b, 'ding'); t.bau(mat(c, 'stoff'), 'ding')
@teil
def ding_ballon(t):  # Ballon an einer Schnur, schwebt am Knochen ding
    o = J['ding']; q = o + v(0, 0, 1.52); f = su(.06, ell(q, (.235, .235, .27)), cap(q - v(0, 0, .26), q - v(0, 0, .30), .02, .035)); t.sdf(f, q - .36, q + .36, .045, 200, 'B', 'ballon', fest('ding')); b = bau.B(); b.rohr([o + v(0, 0, z) + v(.012 * math.sin(z * 7), .012 * math.cos(z * 6), 0) for z in np.linspace(0, 1.23, 8 if not STUFE else 3)], .006, '#fffaf0', 3, kappe=False); t.bau(mat(b, 'stoff'), 'ding')
@teil
def ding_akkordeon(t):  # eine Hälfte in jeder Hand, der Balg dehnt sich dazwischen
    b = bau.B(fein=not STUFE); c = J['dingL'] * [0, 1, 1]
    for s in (1, -1): b.box(c + v(.335 * s, -.02, -.13), (.09, .17, .27), 'A1', .014); b.box(c + v(.384 * s, -.03, -.10), (.012, .11, .21), '#fffaf0' if s < 0 else '#2a2f3a', 0); b.box(c + v(.335 * s, -.02, .128), (.094, .174, .02), '#ffd66a', 0)
    for i in range(5): b.box(c + v(.33, -.108, -.11 + i * .046), (.05, .012, .02), '#ffd66a', 0)
    def g(p): return np.where(p[:, :1] > 0, fest('dingL')(p), fest('ding')(p))
    t.bau(mat(b, 'lack'), g); d = bau.B(); n = 14 if not STUFE else 7; w = .295
    for dy, dz in (((-.095, .12), (.055, .12)), ((.055, .12), (.055, -.12)), ((.055, -.12), (-.095, -.12)), ((-.095, -.12), (-.095, .12))):
        for i in range(n - 1):
            x0, x1 = -w + 2 * w * i / (n - 1), -w + 2 * w * (i + 1) / (n - 1); e0, e1 = 1 - .14 * (i % 2), 1 - .14 * ((i + 1) % 2); P = np.array([c + v(x0, dy[0] * e0, dy[1] * e0), c + v(x1, dy[0] * e1, dy[1] * e1), c + v(x1, dz[0] * e1, dz[1] * e1), c + v(x0, dz[0] * e0, dz[1] * e0)])
            m = P.mean(0) - c; d.face(P if bau.newell(P) @ (m * [0, 1, 1] + v(0, .02, 0)) > 0 else P[::-1], '#d8483c' if i % 2 else '#fff2d6')
    t.bau(mat(d, 'stoff'), lambda p: np.c_[np.full(len(p), NR['ding']), np.full(len(p), NR['dingL']), np.clip(p[:, 0] / .67 + .5, 0, 1)])
@teil
def ding_laterne(t):  # Laterne am Stock
    b = bau.B(fein=not STUFE); o = J['ding']; e = o + v(0, -.62, .36); b.rohr([o + v(0, .10, -.06), e], .013, '#8a5a36', 5); b.rohr([e, e - v(0, 0, .12)], .005, '#2a2f3a', 3); t.bau(mat(b, 'holz'), 'ding'); q = e - v(0, 0, .29); f = lambda p: ell(q, (.165, .165, .165))(p) - .006 * np.cos(p[..., 2] * 90)
    t.sdf(f, q - .22, q + .22, .036, 210, '#ffb04a', 'licht', fest('ding'), [('#ff7a3c', lambda p: np.abs(p[..., 2] - q[2]) - .035, 'licht')]); c = bau.B(); c.dreh([(.06, -.165), (.065, -.145)], '#7a3b2a', 8, c=q); c.dreh([(.065, .145), (.04, .175), (0, .175)], '#7a3b2a', 8, c=q); t.bau(mat(c, 'leder'), 'ding')
@teil
def ding_angel(t):  # Angelrute
    b = bau.B(fein=not STUFE); o = J['ding']; P = [o + v(0, .25, -.05), o + v(0, -.55, .42), o + v(0, -1.05, .82), o + v(0, -1.42, 1.02)]; b.rohr(P, [.016, .012, .008, .004], '#c98d4a', 5); b.rohr([P[-1], P[-1] + v(0, -.10, -2.9)], .0035, '#ffffff', 3, kappe=False); b.kugel(P[-1] + v(0, -.10, -2.45), .05, '#e8483c', 6); b.kugel(o + v(.0, -.06, .0), .035, '#33424e', 6); t.bau(mat(b, 'leder'), 'ding')
@teil
def ding_rucksack(t):
    f = su(.03, box((0, .245, .60), (.165, .085, .185), .06), both(box((.175, .235, .53), (.03, .055, .07), .025)), box((0, .325, .54), (.11, .035, .075), .025)); t.sdf(f, (-.3, .1, .35), (.3, .42, .86), .028, 200, 'B', 'stoff', fest('brust'), [('#7a4a2a', lambda p: np.maximum(np.abs(np.abs(p[..., 0]) - .085) - .016, .30 - p[..., 1]), 'leder', 1)])
    q = v(0, .25, .835); t.sdf(cap(q - v(.17, 0, 0), q + v(.17, 0, 0), .062), q - .26, q + .26, .036, 90, '#e8a04c', 'stoff', fest('brust'), [('#fff2d6', lambda p: np.abs(np.abs(p[..., 0]) - .09) - .016, 'stoff', 1)])
@teil
def ding_stock(t):  # Wanderstock in der rechten Hand
    b = bau.B(fein=not STUFE); o = J['ding']; b.rohr([o + v(0, -.02, .40), o + v(.01, 0, .1), o - v(0, 0, .46)], [.02, .016, .012], '#9a6a3a', 6); b.kugel(o + v(0, -.02, .42), .034, '#7a4a2a', 6); t.bau(mat(b, 'holz'), 'ding')
@teil
def ding_brezel(t):  # Tablett mit Brezeln auf der linken Hand
    b = bau.B(fein=not STUFE); c = J['dingL'] + v(-.12, -.10, .075); b.box(c, (.52, .34, .02), '#a56a32', .006); b.m = 'holz'
    for i in range(3 if b.fein else 2):
        q = c + v(-.16 + i * .16, .0, .045); P = [q + v(x, y, 0) for x, y in ((.0, .075), (.06, .02), (.02, -.09), (-.04, -.08), (-.065, .0), (-.045, .07), (.0, .03), (.045, .07), (.065, .0), (.04, -.08), (-.02, -.09), (-.06, .02))]; b.rohr(P, .017, '#b5621f', 5 if b.fein else 3, zu=True)
    t.bau(mat(b, 'leder'), 'dingL')
@teil
def ding_tasse(t):
    b = bau.B(fein=not STUFE); c = J['ding'] + v(0, -.05, .0); b.dreh([(0, 0), (.032, 0), (.05, .085), (.042, .085), (.03, .012), (0, .07)], '#fffdf6', 10, 30, c=c); t.bau(mat(b, 'lack'), 'ding')
@teil
def ding_zeitung(t):  # wird mit beiden Händen gelesen
    b = bau.B(fein=not STUFE); o = v(0, -.40, .70)
    for s in (1, -1):
        G = [[o + v(s * x, .05 * math.sin(x * 9) - .10 * x, z) for x in (0, .1, .2, .3)] for z in (-.22, .20)]; P = np.array(G); P = P if s > 0 else P
        b.quads(P, '#f6f0e2'); b.quads(P[::-1] + v(0, .004, 0), '#f6f0e2')
        for i in range(5): b.quads(np.array([[o + v(s * x, .05 * math.sin(x * 9) - .10 * x - .006, z) for x in (.04, .15, .26)] for z in (.11 - i * .06, .13 - i * .06 + (.03 if i == 0 else 0))])[::s], '#5a5f6a')
    t.bau(mat(b, 'stoff'), 'brust')

@teil
def ding_rad(t):  # Fahrrad, die Räder drehen sich um eigene Knochen
    b = bau.B(fein=not STUFE); n = 16 if b.fein else 10; V, HI_ = J['radV'], J['radH']; m = v(0, .02, .25); sat, kopf_ = v(0, .16, .62), v(0, -.30, .66)
    b.rohr([m, sat + v(0, .02, .04)], .017, 'A1', 5); b.rohr([m, kopf_ - v(0, 0, .06)], .02, 'A1', 5); b.rohr([v(0, .13, .56), kopf_ + v(0, 0, -.01)], .017, 'A1', 5)
    for s in (1, -1): b.rohr([HI_ + v(.045 * s, 0, 0), sat + v(.012 * s, .02, -.05)], .010, 'A1', 4); b.rohr([HI_ + v(.045 * s, 0, 0), m], .010, 'A1', 4); b.rohr([V + v(.045 * s, 0, 0), kopf_ + v(.02 * s, .0, -.05)], .012, 'A1', 4); b.rohr([kopf_ + v(0, 0, .06), kopf_ + v(.12 * s, -.03, .13), kopf_ + v(.22 * s, .05, .13)], .012, '#e8e4da', 5); b.kugel(kopf_ + v(.225 * s, .06, .13), .024, '#5b3a2a', 5)
    b.kugel(sat + v(0, .02, .07), 1, '#5b3a2a', 7, (.075, .12, .035)); b.box(kopf_ + v(0, -.19, .0), (.26, .18, .15), '#c98d4a', .02); b.rohr([m + v(-.05, -.09, .04), m + v(-.05, 0, 0), m + v(.05, 0, 0), m + v(.05, .09, -.04)], .010, '#e8e4da', 4); t.bau(mat(b, 'lack'), 'rad')
    for c, k in ((V, 'radV'), (HI_, 'radH')):
        w = bau.B(fein=not STUFE); w.rohr([c + v(0, .25 * math.cos(a), .25 * math.sin(a)) for a in np.linspace(0, 2 * math.pi, n + 1)[:-1]], .022, '#2a2f3a', 4, zu=True); w.kugel(c, .03, '#e8e4da', 5)
        for i in range(5 if w.fein else 3): a = math.pi * i / (5 if w.fein else 3); w.rohr([c - v(0, .24 * math.cos(a), .24 * math.sin(a)), c + v(0, .24 * math.cos(a), .24 * math.sin(a))], .005, '#e8e4da', 3, kappe=False)
        t.bau(mat(w, 'lack'), k)
def bild(d, datei='leute.png', dreh=-22):
    """Vorschau aller Teile nebeneinander"""
    import bpy, scene; scene.reset(); x = z = 0; AB = {.5: (.55, .16, .12), 1.: (.10, .30, .26)}
    def zeile(n, dx, dz):
        P, N, C, X, I, G = d[n]; c = (C / 255.).copy(); k = X[:, 2]
        for w, f in AB.items(): c[np.abs(k - w) < .02] *= f
        e = np.abs(X[:, 3] - .5) < .01; r = np.hypot(C[:, 0] / 127.5 - 1, C[:, 1] / 127.5 - 1); c[e] = np.where(r[e, None] < .75, .01, .9); F = I.reshape(-1, 3)
        scene.add(n + str(dx), P @ rot("z", dreh).T + (dx, 0, dz), F, c[F].mean(1), N @ rot("z", dreh).T)
    k = [n for n in d if n.startswith('kopf_')]; kk = [n for n in d if n.startswith('koerper_')]
    for reihe, namen in enumerate(([n for n in k if n[-1] != '_'], [n for n in k if n[-1] == '_'])):
        for i, n in enumerate(namen): f = n[-1] == '_'; zeile(n, i * 1.12, -reihe * 2); zeile(kk[(i * 2 + f) % len(kk) if 0 else [j for j, m in enumerate(kk) if (m[-1] == '_') == f][i % 4]], i * 1.12, -reihe * 2)
    r = [n for n in d if n.startswith(('hut_', 'ding_')) and n[-1] != '_']
    for i, n in enumerate(r): zeile(n, (i % 10) * 1.12, -4.4 - (i // 10) * 2 + (-.8 if n.startswith('hut') else 0))
    for i, n in enumerate([n for n in d if n in ('taube', 'schwan', 'ente', 'mieze', 'dackel', 'falter', 'fledermaus', 'hoernchen')]): P = d[n]; zeile(n, i * 1.2, -8.2)
    scene.world(k=.8); scene.sun((50, 0, -35), 2.6); scene.camera((5.1, -40, -3.2), (5.1, 0, -3.6), 50, ortho=12); scene.render(datei, 1800, 1700, 12, False)
if __name__ == '__main__':
    d = {}
    for n, (a, f) in TEILE.items(): d[n], d[n + '_'] = a.netz(), f.netz()
    import tiere; d.update(tiere.alle())
    if 'bild' in sys.argv: bild(d); sys.exit()
    for n, x in d.items(): print(n, len(x[4]) // 3, end='  ')
    # Alles in einem Netz spart viel Verwaltung in der Datei. Das vierte Byte von _BONE sagt, zu welchem Teil ein Punkt gehört.
    k, n = [], 0
    for i, x in enumerate(d.values()): G = x[5].copy(); G[:, 3] = i / 255; k.append((*x[:4], x[4] + n, G)); n += len(x[0])
    bau.glb('leute.glb', {'leute': tuple(np.concatenate(q) for q in zip(*k))}, extras=dict(teile=list(d))); print('\n', sum(len(x[4]) // 3 for x in d.values()), os.path.getsize('leute.glb'))
