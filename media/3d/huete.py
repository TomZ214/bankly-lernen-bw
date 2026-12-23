"""Finos Kleiderschrank. Alles steht in den Achsen von fino.py (Kopfmitte bei z = 1,235) und hängt im Spiel am Kopf.
Die flauschigen Bommeln entstehen im Spiel aus Schalen (Fluff in src/run-fur.js), hier liegt nur ihr Kern."""
import math, re, numpy as np
from sdf import *; import scene
M = dict(scene.MAT, strick=(.95, 0, 0, .6), samt=(.8, 0, 0, .75), chrom=(.18, .95, 0, 0), spiegel=(.05, .55, 0, .1), stein=(.06, .1, .12, .1), reflex=(.35, .2, .25, 0), led=(.3, 0, .9, 1), stroh=(.8, 0, 0, .65), haube=(.2, 0, 0, 0))
def tilt(f, deg, at=(0, 0, 1.5), ax='x'):
    R = rot(ax, deg); c = np.array(at, float); return lambda p: f((p - c) @ R + c)
def cutz(f, z): return lambda p: np.maximum(f(p), z - p[..., 2])
def ring(c, rx, ry, r, h=None, ribs=0, deep=0.):  # liegender Reif, h = halbe Höhe
    c = np.array(c, float); h = h or r
    def f(p):
        q = p - c; a = np.arctan2(q[..., 1] / ry, q[..., 0] / rx); e = np.stack([rx * np.cos(a), ry * np.sin(a)], -1)
        d = np.linalg.norm(q[..., :2] - e, axis=-1); z = np.maximum(np.abs(q[..., 2]) - (h - r), 0)
        return (np.hypot(d, z) - r - (deep * np.cos(a * ribs) if ribs else 0)) * (.8 if ribs else 1)
    return f
hats = {}
def teil(hut, f, lo, hi, step, tris, base, surf, layers=(), reach=.03, dark=.8):
    V, F = mesh(f, v(*lo), v(*hi), step, tris)
    for _ in range(6): V = V - .8 * f(V)[:, None] * grad(f, V)
    V, F, col = paint(V, F, base, [(c, g) for c, g, *_ in layers]); mat = np.tile(M[surf], (len(F), 1)); mid = V[F].mean(1)
    for c, g, *m in layers:
        if m: mat[g(mid) < 0] = M[m[0]]
    hats.setdefault(hut, []).append((V, F, col, grad(f, V), mat, f, reach, dark)); print(hut, len(F), flush=True)
W, G = '#fbf6ea', '#ffbe26'
# ---- Wintermütze: Strick mit Bündchen, Norwegerstreifen; Bommel im Spiel ----
dome = su(.05, ell((0, .0, 1.50), (.415, .395, .335)), cap((0, .02, 1.70), (0, .03, 1.86), .16, .05))
def ripple(p): a = np.arctan2(p[..., 1], p[..., 0]); return dome(p) + .004 * np.cos(a * 36)
def zig(z, w): return lambda p: np.abs(p[..., 2] - z - .022 * np.abs(((np.arctan2(p[..., 1], p[..., 0]) / np.pi * 14) % 1) * 2 - 1)) - w
teil('muetze', cutz(ripple, 1.45), (-.5, -.5, 1.4), (.5, .5, 1.96), .019, 2300, '#d62f2c', 'strick')
teil('muetze', ring((0, .0, 1.475), .420, .400, .042, .072, 44, .006), (-.55, -.55, 1.35), (.55, .55, 1.6), .0165, 2000, W, 'strick')
teil('muetze', ell((0, .03, 1.915), (.07, .07, .07)), (-.15, -.1, 1.8), (.15, .2, 2.05), .03, 90, W, 'strick')
# ---- Sonnenbrille ----
Z0, X0 = 1.282, .192
def lens(s, g=0.):
    R = rot('z', -15 * s); return lambda p: box((X0 * s, -.455, Z0), (.158 - g + 0, .017, .128 - g), .017, R)(p + np.stack([0 * p[..., 0], 0 * p[..., 0], np.zeros(p.shape[:-1])], -1))
def shape(s, g, t):  # abgerundetes Glas, oben breiter
    R = rot('z', -15 * s); c = v(X0 * s, -.455, Z0)
    def f(p):
        q = (p - c) @ R; x = q[..., 0] * (1 - .55 * (q[..., 2] - 0)); d = ((np.abs(x) / (.158 - g)) ** 3.2 + (np.abs(q[..., 2]) / (.132 - g)) ** 3.2) ** (1 / 3.2) - 1
        e = np.stack([d * (.14 - g), np.abs(q[..., 1]) - t], -1); return np.linalg.norm(np.maximum(e, 0), axis=-1) + np.minimum(e.max(-1), 0) - .006
    return f
frame = lambda s: ss(.006, shape(s, 0, .016), shape(s, .026, .2))
arm = both(cap((.342, -.405, Z0 + .055), (.515, -.12, Z0 + .045), .017, .015)); arm2 = both(cap((.515, -.12, Z0 + .045), (.545, .10, Z0 + .02), .015, .013))
teil('brille', su(.012, frame(1), frame(-1), cap((-.055, -.492, Z0 + .045), (.055, -.492, Z0 + .045), .017), arm, arm2), (-.62, -.56, 1.08), (.62, .16, 1.48), .0125, 3000, '#16243b', 'haube', reach=.012)
for s in (1, -1): teil('brille', shape(s, .022, .004), (min(0, .4 * s), -.56, 1.1), (max(0, .4 * s), -.3, 1.46), .012, 420, '#1c5a96', 'spiegel', reach=.004, dark=.3)
teil('brille', both(ell((.300, -.449, Z0 + .075), (.011, .011, .011))), (-.36, -.5, 1.3), (.36, -.4, 1.4), .006, 90, G, 'gold')
# ---- Kopfhörer: der Bügel läuft vor den Ohren und über dem Schopf, damit man ihn auch von vorn sieht ----
arc = [v(.535 * math.cos(a), .06 - .13 * math.sin(a), 1.16 + .485 * math.sin(a) + .16 * math.sin(a) ** 2) for a in map(math.radians, range(12, 169, 12))]
teil('hoerer', path(arc, .024), (-.65, -.15, 1.15), (.65, .15, 1.90), .0135, 1300, '#e8ecf4', 'chrom', reach=.015)
teil('hoerer', path(arc[4:-4], .040), (-.4, -.15, 1.5), (.4, .1, 1.90), .017, 520, '#6a4bd0', 'samt', reach=.015)
teil('hoerer', both(squash(ell((.535, .06, 1.14), (.075, .150, .155)), 1)), (-.70, -.15, .95), (.70, .28, 1.33), .018, 900, '#2b2350', 'samt', reach=.02)
cupf = both(lambda p: (lambda q: np.linalg.norm(np.maximum(q, 0), axis=-1) + np.minimum(q.max(-1), 0) - .014)(np.stack([np.hypot(p[..., 1] - .06, p[..., 2] - 1.14) - .118, np.abs(p[..., 0] - .605) - .026], -1)))
R0 = lambda p: np.hypot(p[..., 1] - .06, p[..., 2] - 1.14)
teil('hoerer', cupf, (-.70, -.12, .97), (.70, .24, 1.31), .0125, 2000, '#7a56e0', 'lack', reach=.01, dark=.4)
kreis = lambda r, x, a: path([v(x, .06 + r * math.cos(t), 1.14 + r * math.sin(t)) for t in np.linspace(0, 2 * math.pi, 25)], a)
teil('hoerer', both(kreis(.086, .642, .0095)), (-.68, -.08, 1.0), (.68, .2, 1.28), .0085, 900, '#7df5ff', 'led', reach=.004, dark=.2)
teil('hoerer', both(ell((.640, .06, 1.14), (.018, .052, .052))), (-.68, -.02, 1.06), (.68, .14, 1.22), .011, 260, '#eef1f8', 'chrom', reach=.004, dark=.2)
# ---- Bollenhut ----
R4 = rot('x', -4); c4 = v(0, 0, 1.5)
brim = lambda p: np.maximum(ell((0, 0, 1.545), (.60, .56, .035))(p), -9.)
crown = tilt(su(.05, ell((0, 0, 1.542 ), (.60, .56, .034)), cap((0, 0, 1.56), (0, 0, 1.66), .31, .27)), -4)
teil('bollenhut', crown, (-.68, -.68, 1.42), (.68, .68, 2.0), .0195, 1700, '#fff0c4', 'stroh')
teil('bollenhut', tilt(ring((0, 0, 1.545), .592, .552, .0125), -4), (-.68, -.68, 1.42), (.68, .68, 1.7), .0125, 900, '#1c1a22', 'samt', reach=.004)
bollen = [(0, -.40, 1.655, .135), (0, .40, 1.655, .135), (-.43, 0, 1.655, .135), (.43, 0, 1.655, .135), (-.31, -.29, 1.65, .12), (.31, -.29, 1.65, .12), (-.31, .29, 1.65, .12), (.31, .29, 1.65, .12), (0, -.19, 1.80, .145), (0, .19, 1.80, .145), (-.21, 0, 1.80, .145), (.21, 0, 1.80, .145), (0, 0, 1.89, .16)]
bollen = [tuple((v(*b[:3]) - c4) @ R4.T + c4) + (b[3],) for b in bollen]
for x, y, z, r in bollen: teil('bollenhut', ell((x, y, z), (r * .68,) * 3), (x - r, y - r, z - r), (x + r, y + r, z + r), .04, 60, '#a81420', 'strick', reach=.02)
both2 = both(su(.01, cap((.40, -.10, 1.47), (.455, -.13, 1.20), .012), cap((.455, -.13, 1.20), (.40, -.20, 1.02), .012)))
# ---- Bauhelm: Rippen, Reflexstreifen, Stirnlampe ----
domeh = cutz(ell((0, .02, 1.375), (.520, .505, .405)), 1.43)
ribs = cutz(su(.015, both(ell((.0, .02, 1.385), (.045, .53, .438))), both(ell((.155, .02, 1.375), (.030, .505, .425)))), 1.46)
shieldh = su(.025, ring((0, .02, 1.445), .525, .51, .024), ell((0, -.47, 1.432), (.34, .235, .024)))
T7 = lambda f: tilt(f, -7)
teil('helm', T7(su(.018, domeh, ribs, shieldh)), (-.65, -.80, 1.28), (.65, .65, 1.95), .0165, 2900, '#ffb400', 'haube', dark=.6)
teil('helm', T7(lambda p: np.maximum(np.maximum(domeh(p), ribs(p) * 0 - 9) - .006, np.abs(p[..., 2] - 1.522) - .024)), (-.65, -.62, 1.4), (.65, .65, 1.68), .0135, 1500, '#eef4f2', 'reflex', reach=.004)
lampc = v(0, -.505, 1.585)
def drum(c, r, h, e=.008): return lambda p: (lambda q: np.linalg.norm(np.maximum(q, 0), axis=-1) + np.minimum(q.max(-1), 0) - e)(np.stack([np.hypot(p[..., 0] - c[0], p[..., 2] - c[2]) - r + e, np.abs(p[..., 1] - c[1]) - h + e], -1))
teil('helm', T7(ss(.004, drum(lampc, .078, .050), drum(lampc + v(0, -.05, 0), .058, .016, .003))), (-.12, -.68, 1.45), (.12, -.35, 1.75), .0085, 900, '#2b3440', 'metall', reach=.01)
teil('helm', T7(ell(lampc + v(0, -.036, 0), (.058, .022, .058))), (-.1, -.65, 1.5), (.1, -.45, 1.72), .011, 220, '#fff3cf', 'led')
# ---- Krone: Gold, Edelsteine, Samt ----
def spikes(p):
    q = p - v(0, -.02, 0); a = np.arctan2(q[..., 1], q[..., 0]); t = np.abs(((a / (2 * np.pi) * 7) % 1) - .5) * 2
    rad = np.hypot(q[..., 0], q[..., 1]); wide = .285 + (p[..., 2] - 1.5) * .20; e = np.stack([np.abs(rad - wide) - .012, 1.495 - p[..., 2], (p[..., 2] - (1.625 + .235 * t ** 1.25)) * .5], -1); return np.linalg.norm(np.maximum(e, 0), axis=-1) + np.minimum(e.max(-1), 0) - .012
T8 = lambda f: tilt(f, -8, (0, 0, 1.5)); on = lambda i, r, z: v(r * math.cos(i * 2 * math.pi / 7), -.02 + r * math.sin(i * 2 * math.pi / 7), z)
teil('krone', T8(spikes), (-.5, -.55, 1.36), (.5, .5, 2.02), .011, 3200, '#ffb81c', 'gold', reach=.02, dark=.5)
teil('krone', T8(su(.004, ring((0, -.02, 1.508), .290, .290, .026), ring((0, -.02, 1.578), .306, .306, .0105), mn(*[ell(on(i / 4, .318, 1.543), (.012,) * 3) for i in range(28)]))), (-.45, -.48, 1.4), (.45, .45, 1.66), .0125, 1500, '#ffc93a', 'gold', reach=.01, dark=.5)
teil('krone', T8(cutz(ell((0, -.02, 1.56), (.272, .272, .17)), 1.5)), (-.4, -.42, 1.4), (.4, .4, 1.8), .026, 420, '#b3122c', 'samt')
teil('krone', T8(mn(*[ell(on(i + .5 - .5, .366, 1.895), (.033,) * 3) for i in range(7)])), (-.5, -.55, 1.75), (.5, .5, 2.06), .0135, 700, '#ffe9a8', 'gold', reach=.004, dark=.3)
for i in range(7):
    c = ['#e0162f', '#00b26f', '#1f66ff'][i % 3]; at = on(i, .327, 1.665); d = unit(at - v(0, -.02, 1.665)); u = v(-d[1], d[0], 0)
    gem = lambda p, at=at, d=d, u=u: (lambda q: np.max([np.abs(q[..., 0]) + np.abs(q[..., 1]) * .72 - .040, np.abs(q[..., 0]) - .032, np.abs(q[..., 2]) + .42 * np.maximum(np.abs(q[..., 0]), np.abs(q[..., 1]) * .72) - .027], 0) * .7)(np.stack([(p - at) @ u, (p - at)[..., 2], (p - at) @ d], -1))
    teil('krone', T8(gem), at - .09, at + .09, .0085, 130, c, 'stein', reach=.004, dark=.2)
if __name__ == '__main__':
    scene.reset()
    import bpy
    for n, parts in hats.items():
        whole = mn(*[p[5] for p in parts]); k, Vs, Fs, Cs, Ns, Ms = 0, [], [], [], [], []
        for V, F, col, N, mat, f, reach, dark in parts:
            ao = np.round(shade(whole, V, N, reach, dark) * 24) / 24; Vs.append(V); Fs.append(F + k); Cs.append(np.repeat(col, 3, 0) * (.35 + .65 * ao[F.ravel()][:, None])); Ns.append(N); Ms.append(mat); k += len(V)
        V, F, C, N = (np.concatenate(x) for x in (Vs, Fs, Cs, Ns)); me = bpy.data.meshes.new(n); me.from_pydata(V.tolist(), [], F.tolist()); me.update()
        ca = me.color_attributes.new('Color', 'FLOAT_COLOR', 'CORNER'); ca.data.foreach_set('color', np.c_[C, np.ones(len(C))].astype('f4').ravel()); scene.mats(me, np.concatenate(Ms))
        me.polygons.foreach_set('use_smooth', [True] * len(F)); me.normals_split_custom_set_from_vertices(N.tolist()); me.materials.append(scene.material('hut', .5)); bpy.context.collection.objects.link(bpy.data.objects.new(n, me)); print(n, len(F))
    print('bommel', [[round(float(x), 3) for x in (b[0], b[2], -b[1], b[3])] for b in bollen]); scene.glb('huete.glb')
