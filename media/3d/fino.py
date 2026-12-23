"""Fino: ein Fellnetz (Kopf, Ohren, Schopf, Pfoten, Beine, Schweif) und ein Stoffnetz (Hemd, Krawatte, Träger, Rucksack, Schuhe) an einem gemeinsamen Skelett.
Achsen wie in Blender: x zu seiner linken Hand, y nach hinten, z nach oben. Das Fell selbst entsteht im Spiel aus Schalen (src/run-fur.js)."""
import sys, json, math, numpy as np
from sdf import *; import scene, bpy
OR, CR, WH, DK, TE, TEL, PK, GO, MU = '#f2630f', '#fdeedd', '#fbfbf8', '#45201c', '#00755f', '#12b391', '#fb7a80', '#ffc430', '#e0911a'
H = v(0, 0, 1.235)
# ---- Skelett: Name, Elternteil, Gelenk ----
B = [('huefte', None, (0, 0, .46)), ('bauch', 'huefte', (0, .01, .55)), ('brust', 'bauch', (0, .01, .67)), ('kopf', 'brust', (0, .01, .85)), ('kiefer', 'kopf', (0, -.16, 1.10)), ('schopf', 'kopf', (0, -.12, 1.60)),
     ('ohrL', 'kopf', (.27, .03, 1.50)), ('spitzeL', 'ohrL', (.355, .035, 1.73)), ('ohrR', 'kopf', (-.27, .03, 1.50)), ('spitzeR', 'ohrR', (-.355, .035, 1.73)), ('braueL', 'kopf', (.19, -.36, 1.515)), ('braueR', 'kopf', (-.19, -.36, 1.515)),
     ('armL', 'brust', (.165, 0, .745)), ('ellbogenL', 'armL', (.275, 0, .625)), ('handL', 'ellbogenL', (.380, 0, .510)), ('fingerL', 'handL', (.425, -.004, .461)),
     ('armR', 'brust', (-.165, 0, .745)), ('ellbogenR', 'armR', (-.275, 0, .625)), ('handR', 'ellbogenR', (-.380, 0, .510)), ('fingerR', 'handR', (-.425, -.004, .461)),
     ('beinL', 'huefte', (.095, 0, .425)), ('knieL', 'beinL', (.104, -.012, .265)), ('fussL', 'knieL', (.110, .012, .105)), ('zehL', 'fussL', (.114, -.105, .045)),
     ('beinR', 'huefte', (-.095, 0, .425)), ('knieR', 'beinR', (-.104, -.012, .265)), ('fussR', 'knieR', (-.110, .012, .105)), ('zehR', 'fussR', (-.114, -.105, .045)),
     ('tasche', 'brust', (0, .17, .70)), ('knoten', 'brust', (0, -.165, .735)), ('krawatte', 'knoten', (0, -.20, .60)),
     *[(f'schweif{i}', f'schweif{i-1}' if i else 'huefte', tuple(np.array((0, .14, .47)) + np.array((0, .93, .367)) * d)) for i, d in enumerate((0, .16, .33, .50, .67, .84))]]
J = {n: np.array(p, float) for n, _, p in B}; NR = {n: i for i, (n, _, _) in enumerate(B)}
def bones(p, **w):  # Gewichte je Punkt, höchstens vier Knochen
    W = np.zeros((len(p), len(B)))
    for n, k in w.items(): W[:, NR[n]] = k
    i = np.argsort(-W, 1)[:, :4]; k = np.take_along_axis(W, i, 1); k = k / np.maximum(k.sum(1, keepdims=True), 1e-9); return np.where(k > 0, i, 0), k
def chain(names, t, soft=.35):  # t aus along(): 0 = erstes Gelenk
    out = {}; rest = np.ones(len(t))
    for i, n in enumerate(names):
        s = soft[i] if not np.isscalar(soft) else soft; up = sm(i + 1 - s, i + 1 + s, t) if i < len(names) - 1 else np.zeros(len(t)); out[n] = rest * (1 - up); rest = rest * up
    return out
# ---- Kopf ----
skull = at = None
def at(f, c): return lambda p: f(p - c)
skull = at(su(.12, ell((0, .01, 0), (.455, .42, .395)), both(ell((.27, -.07, -.125), (.215, .25, .19))), both(cap((.33, -.01, -.08), (.555, .035, -.135), .13, .018)), both(cap((.31, 0, -.19), (.47, .045, -.275), .10, .014)),
              su(.07, ell((0, -.335, -.125), (.17, .165, .105)), ell((0, -.27, -.205), (.135, .15, .075)))), H)
locks = [curve([(-.02, -.12, .35), (-.045, -.215, .455), (.02, -.31, .505), (.115, -.345, .455)], 5), curve([(.06, -.08, .35), (.10, -.15, .46), (.18, -.20, .485), (.245, -.215, .425)], 5), curve([(-.07, -.10, .34), (-.135, -.16, .435), (-.21, -.20, .44), (-.255, -.215, .385)], 5)]
taper = lambda n, a: [a * (1 - .82 * (i / (n - 1)) ** 1.6) for i in range(n)]
hair = at(su(.035, *[path(l, taper(len(l), r)) for l, r in zip(locks, (.10, .075, .07))]), H)
raw = su(.05, skull, hair)
def front(x, z, f=skull, lo=-1.):  # Tiefe der Oberfläche von vorn
    ys = np.linspace(lo, .2, 2400); d = f(np.c_[np.full(2400, x), ys, np.full(2400, z)]); return ys[np.argmax(d < 0)]
def back(x, z, f, hi=.9):
    ys = np.linspace(hi, -.2, 2400); d = f(np.c_[np.full(2400, x), ys, np.full(2400, z)]); return ys[np.argmax(d < 0)]
EYE = dict(r=(.118, .082, .152), x=.186, z=.055, yaw=13., pitch=-3.)
EYE['y'] = front(EYE['x'], H[2] + EYE['z']) + .052
eyec = v(EYE['x'], EYE['y'], H[2] + EYE['z']); eyeR = rot('z', EYE['yaw']) @ rot('x', EYE['pitch'])
socket = both(ell(eyec, np.array(EYE['r']) * 1.0, eyeR))
headf = ss(.018, raw, socket)
noseY = front(0, H[2] - .055)
NOSE = v(0, noseY, H[2] - .055)
def cream(p):  # helles Gesicht, positiv = hell
    q = p - H; x = np.abs(q[..., 0]); zb = -.035 + .105 * sm(.03, .20, x) - .06 * sm(.30, .55, x); return np.minimum(zb - q[..., 2], .03 + .13 * sm(.40, .55, x) - q[..., 1])
def blush(p): q = p - H; return .058 - np.hypot(np.abs(q[..., 0]) - .335, (q[..., 2] + .125) * 1.25) - np.maximum(q[..., 1] + .06, 0) * 2
# ---- Ohren ----
def ear(s):
    a, b = J['ohrL'] * [s, 1, 1] + v(-.01 * s, 0, -.03), v(.440 * s, .055, H[2] + .735); d = unit(b - a); side = unit(np.cross(d, v(0, 1, 0)))
    m, n = a + (b - a) * .34, a + (b - a) * .70
    outer = su(.10, squash(cap(a, m, .165, .158), 2.0, (0, .04, 0)), squash(cap(m, n, .158, .088), 2.0, (0, .04, 0)), squash(cap(n, b, .088, .008), 2.0, (0, .04, 0)))
    cup = su(.05, squash(cap(a + (b - a) * .08, a + (b - a) * .40, .102, .098), 1.25, (0, -.085, 0)), squash(cap(a + (b - a) * .40, a + (b - a) * .86, .098, .006), 1.25, (0, -.070, 0)))
    return a, b, d, ss(.035, outer, cup), cup
# ---- Rumpf ----
torso = su(.06, cap((0, .0, .52), (0, .005, .745), .205, .150), ell((0, -.045, .555), (.212, .182, .15)), both(cap((.10, .0, .735), (.165, 0, .74), .085, .075)))
hem = lambda p: np.maximum(ell((0, -.01, .50), (.246, .218, .22))(p), p[..., 2] - .52)
shirtf = lambda p: np.maximum(np.maximum(su(.05, torso, hem)(p), .425 + .02 * np.cos(np.arctan2(p[..., 1], p[..., 0]) * 2) - p[..., 2]), -(ell((0, 0, .41), (.205, .185, .10))(p)))
pelvis = ell((0, 0, .455), (.192, .172, .115))
thigh = lambda s: su(.03, cap((.095 * s, 0, .42), (.104 * s, -.012, .265), .098, .080), cap((.104 * s, -.012, .265), (.110 * s, .010, .115), .080, .064))
bagf = su(.02, box((0, .275, .610), (.200, .098, .195), .075), both(box((.195, .265, .54), (.045, .07, .085), .035)))
pocket = box((0, .372, .535), (.145, .045, .098), .036)
flap = lambda p: np.maximum(box((0, .280, .625), (.212, .118, .208), .082)(p), -(p[..., 2] - (.655 - .055 * np.sqrt(np.clip(1 - (p[..., 0] / .23) ** 2, 0, 1)) * (p[..., 1] > .2))))
bagall = mn(bagf, pocket, flap)
A = lambda s, n: J[n] * [s, 1, 1]
def armf(s):
    a, m, b, h = A(s, 'armL'), A(s, 'ellbogenL'), A(s, 'handL'), A(s, 'fingerL'); d = unit(b - m)
    palm = ell(b + d * .040 + v(0, -.002, 0), (.050, .058, .062), rot('y', -s * 42.)); up = unit(np.cross(d, v(0, 1, 0))) * s
    f = [cap(h + v(0, o, 0) - d * .010, h + v(0, o * 1.25, 0) + d * l, .0245, .0215) for o, l in ((-.036, .050), (0, .060), (.036, .050))]
    thumb = cap(b + d * .025 + v(0, -.035, 0), b + d * .055 + v(-.012 * s, -.088, .012), .025, .021)
    return su(.022, su(.03, cap(a + (m - a) * .6, m, .056, .058), cap(m, b, .058, .046), palm), *f, thumb), d, h
sleeve = lambda s: ss(.012, su(.03, cap(A(s, 'armL') - v(.03 * s, 0, 0), A(s, 'armL') + (A(s, 'ellbogenL') - A(s, 'armL')) * .82, .084, .094)), cap(A(s, 'armL') + (A(s, 'ellbogenL') - A(s, 'armL')) * .74, A(s, 'armL') + (A(s, 'ellbogenL') - A(s, 'armL')) * 1.3, .070, .080))
tailpts = [J[f'schweif{i}'] for i in range(6)] + [J['schweif0'] + v(0, .93, .367) * 1.04]
tailf = su(.06, path(curve(tailpts, 3), np.interp(np.linspace(0, 6.12, 19), [0, .5, 1, 2, 3, 4, 5, 5.6, 6.12], [.040, .052, .078, .122, .150, .150, .108, .062, .016])))
whole = mn(headf, ear(1)[3], ear(-1)[3], shirtf, pelvis, thigh(1), thigh(-1), bagall, armf(1)[0], armf(-1)[0], sleeve(1), sleeve(-1))
# ---- Fellnetz ----
FELL = []
def fur(name, f, lo, hi, step, tris, length, comb, bone, light=None, dark=None, pink=None, reach=.05):
    V, F = mesh(f, np.array(lo, float), np.array(hi, float), step, tris); N = grad(f, V); g = comb(V); mag = np.linalg.norm(g, axis=1, keepdims=True).clip(0, 1); g = g - N * (g * N).sum(1, keepdims=True); g = unit(g) * mag
    L = length(V, N) if callable(length) else np.full(len(V), length); T = [np.full(len(V), -.12) if k is None else np.clip(k(V), -.12, .12) for k in (light, dark, pink)]
    ao = shade(whole, V, N, reach); FELL.append(dict(name=name, V=V, F=F, N=N, uv=carpet(V, F, g), tone=np.c_[T[0], T[1], T[2]] / .24 + .5, L=np.clip(L, 0, .16), comb=g, ao=ao, bone=bone(V))); print(name, len(F), flush=True)
def headLen(p, n):
    q = p - H; x = np.abs(q[:, 0]); L = .040 + 0 * x
    L = L + .032 * sm(.33, .50, x) * sm(.10, -.05, q[:, 2]) + .026 * sm(.05, .3, q[:, 1])  # Wangen und Hinterkopf
    e = np.hypot((x - EYE['x']) / .118, (q[:, 2] - EYE['z']) / .152); face = q[:, 1] < -.05
    L = np.where(face, L * (.10 + .90 * sm(1.12, 2.0, e)), L)
    mz = np.hypot(x / .20, (q[:, 2] + .15) / .125); L = np.where(face, np.minimum(L, .0055 + .038 * sm(1.0, 1.9, mz)), L)  # Schnauze kurz
    L = np.where(socket(p) < .012, 0, L); L = np.where(np.linalg.norm((p - NOSE) / [1, 1, .8], axis=1) < .062, 0, L)
    return np.where(q[:, 2] > .43, .036, L)
def headComb(p):
    f = unit(p - NOSE) + v(0, .10, -.45) * sm(-.2, .25, p[:, 1])[:, None]
    n = grad(headf, p); g = unit(f - n * (f * n).sum(1, keepdims=True)); mag = .95 - .35 * sm(.32, .5, np.abs(p[:, 0]))
    q = p - H; best, t, dirs = np.full(len(p), 9e9), None, np.zeros_like(p)
    for l in locks:
        for a, b in zip(l, l[1:]):
            d = np.linalg.norm(q - (a + b) / 2, axis=1); w = d < best; best[w] = d[w]; dirs[w] = unit(b - a)
    w = sm(.36, .42, q[:, 2])[:, None]; return g * mag[:, None] * (1 - w) + dirs * w
def headBone(p):
    q = p - H; jaw = sm(-.13, -.21, q[:, 2]) * sm(-.10, -.24, q[:, 1]) * sm(.26, .10, np.abs(q[:, 0])); top = sm(.36, .50, q[:, 2]); return bones(p, kopf=1 - jaw - top, kiefer=jaw, schopf=top)
fur('kopf', headf, (-.68, -.64, .72), (.68, .56, 1.90), .021, 4600, headLen, headComb, headBone, light=cream, pink=lambda p: blush(p) * 1.0)
for s, c in ((1, 'L'), (-1, 'R')):
    a, b, d, f, cup = ear(s); size = np.linalg.norm(b - a)
    def inner(p, cup=cup): return .09 - np.maximum(cup(p) - .008, 0) * 12
    fur('ohr' + c, f, np.minimum(a, b) - v(.24, .20, .22), np.maximum(a, b) + v(.24, .20, .10), .017, 1000, lambda p, n, a=a, d=d, cup=cup: np.where(cup(p) < .012, .010 + .055 * sm(.55, .10, (p - a) @ d / size) , .022 - .008 * sm(.7, 1., (p - a) @ d / size)),
        lambda p, d=d: np.tile(d * .9, (len(p), 1)), lambda p, a=a, b=b, c=c: bones(p, **chain(['ohr' + c, 'spitze' + c], along([a, (a + b) / 2, b], p), .5)), light=lambda p, a=a, d=d, cup=cup: np.where(cup(p) < .012, .17 - (p - a) @ d, -.12),
        dark=lambda p, a=a, d=d, cup=cup: np.where(cup(p) < .004, -.12, (p - a) @ d - .275 + .05 * np.abs(p[:, 0] - a[0] - d[0] * ((p - a) @ d)) / .1), pink=inner)
    a, m, b = A(s, 'armL'), A(s, 'ellbogenL'), A(s, 'handL'); f, d, h = armf(s)
    def armBone(p, s=s, c=c, a=a, m=m, b=b, h=h, d=d):
        t = along([a, m, b, h, h + d * .05], p); w = chain(['arm' + c, 'ellbogen' + c, 'hand' + c, 'finger' + c], t, [.3, .28, .45, .1]); thumb = sm(-.045, -.062, p[:, 1]); w['hand' + c] = w['hand' + c] + w['finger' + c] * thumb; w['finger' + c] = w['finger' + c] * (1 - thumb); return bones(p, **w)
    fur('arm' + c, f, np.minimum(a, h) - .15, np.maximum(a, h) + .15, .0125, 1050, lambda p, n, m=m, b=b, h=h, d=d: .005 + .022 * sm(.02, -.06, (p - b) @ d), lambda p, d=d: np.tile(d * .8, (len(p), 1)), armBone, reach=.03)
    lo = v(min(.0, .22 * s), -.2, .07); hi = v(max(.0, .22 * s), .2, .56)
def legBone(p):
    z, x = p[:, 2], p[:, 0]; l = sm(-.035, .035, x); up = sm(.50, .40, z); knee = sm(.305, .225, z); foot = sm(.15, .09, z)
    w = {'huefte': 1 - up}
    for c, k in (('L', l), ('R', 1 - l)): w['bein' + c] = k * up * (1 - knee); w['knie' + c] = k * knee * (1 - foot); w['fuss' + c] = k * foot
    return bones(p, **w)
fur('beine', su(.025, pelvis, thigh(1), thigh(-1)), (-.26, -.24, .06), (.26, .24, .60), .0165, 1700, lambda p, n: .018 + .016 * sm(.36, .44, p[:, 2]) * sm(.10, -.05, np.abs(p[:, 1]) * 0) , lambda p: np.tile(v(0, .12, -.8), (len(p), 1)), legBone, reach=.04)
def tipline(p):  # gezackte weiße Schwanzspitze
    t = along(tailpts, p); a = np.arctan2(p[:, 2] - .47 - (p[:, 1] - .14) * .39, p[:, 0]) / np.pi / 2; return (t - 3.55) * .17 - .055 * np.abs(((a * 7) % 1) - .5) * 2
fur('schweif', tailf, (-.24, .02, .30), (.24, 1.24, 1.12), .021, 1900, lambda p, n: .022 + .054 * sm(.25, 2.2, along(tailpts, p)) + .012 * sm(4.5, 6, along(tailpts, p)), lambda p: np.tile(v(0, .93, .367) * .72, (len(p), 1)), lambda p: bones(p, **chain([f'schweif{i}' for i in range(6)], along(tailpts, p), .5)), light=tipline)
for s, c in ((1, 'L'), (-1, 'R')):
    pts = curve([v(x * s, front(x * s, H[2] + z) - .006, H[2] + z) for x, z in ((.105, .262), (.19, .292), (.285, .250))], 4); f = path(pts, [.017, .021, .025, .027, .028, .026, .022, .016, .011])
    fur('braue' + c, f, pts.min(0) - .05, pts.max(0) + .05, .0095, 170, .013, lambda p, s=s: np.tile(v(.9 * s, 0, -.1), (len(p), 1)), lambda p, c=c: bones(p, **{'braue' + c: 1.}), dark=lambda p: np.full(len(p), .12), reach=.02)
# ---- Stoffnetz: Farbe und Oberfläche je Fläche ----
STOFF = []; M = scene.MAT
def cloth(name, f, lo, hi, step, tris, base, surf, bone, layers=(), reach=.05, dark=1.):
    V, F = mesh(f, np.array(lo, float), np.array(hi, float), step, int(tris * .69)); V, F, col = paint(V, F, base, [(c, g) for c, g, *_ in layers]); mat = np.tile(M[surf], (len(F), 1))
    mid = V[F].mean(1)
    for c, g, *m in layers:
        if m: mat[g(mid) < 0] = M[m[0]]
    N = grad(f, V); STOFF.append(dict(name=name, V=V, F=F, N=N, col=col, mat=mat, ao=shade(whole, V, N, reach, dark), bone=bone(V))); print(name, len(F), flush=True)
def solo(n): return lambda p: bones(p, **{n: 1.})
def trunk(p): t = sm(.50, .60, p[:, 2]); u = sm(.62, .72, p[:, 2]); return bones(p, huefte=1 - t, bauch=t * (1 - u), brust=u)
def seam(p): return np.maximum(np.abs(p[..., 0]) - .0035, p[..., 1])
def SW(p):  # Hemd mit angesetzten Ärmeln
    i, k = trunk(p); W = np.zeros((len(p), len(B))); np.put_along_axis(W, i, k, 1); W2 = np.zeros_like(W); W2[:, NR['brust']] = 1e-6
    for s, c in ((1, 'L'), (-1, 'R')):
        m = p[:, 0] * s > 0; ch = chain(['brust', 'arm' + c, 'ellbogen' + c], along([A(s, 'armL') - v(.10 * s, 0, -.02), A(s, 'armL'), A(s, 'ellbogenL'), A(s, 'handL')], p[m]), [.35, .22, .1])
        for n, w in ch.items(): W2[m, NR[n]] = w
    near = np.minimum(sleeve(1)(p), sleeve(-1)(p)) - shirtf(p); t = sm(.035, -.035, near)[:, None]; W = W * (1 - t) + W2 * t; i = np.argsort(-W, 1)[:, :4]; k = np.take_along_axis(W, i, 1); return i, k / k.sum(1, keepdims=True)
cloth('hemd', su(.028, shirtf, sleeve(1), sleeve(-1)), (-.42, -.32, .36), (.42, .32, .90), .0155, 4000, WH, 'stoff', SW, [('#d9dfe6', lambda p: np.maximum(np.maximum(np.abs(np.abs(p[..., 0]) - .030) - .0025, p[..., 1]), p[..., 2] - .74))])
for z in (.62, .555, .49): cloth('knopf', ell((0, front(0, z, shirtf) - .002, z), (.013, .007, .013)), (-.03, -.32, z - .03), (.03, -.1, z + .03), .005, 60, '#c9d3dc', 'kunststoff', trunk)
col = both(su(.012, squash(cap((.052, -.160, .800), (.066, -.200, .712), .036, .010), 1.9, (0, -.18, 0)), squash(cap((.03, -.15, .80), (.125, -.03, .815), .035, .035), 1.6, (0, -.1, 0)), cap((.125, -.03, .81), (.10, .09, .825), .034)))
cloth('kragen', col, (-.24, -.30, .66), (.24, .17, .90), .0115, 700, '#f4f6f8', 'stoff', solo('brust'), [('#cfd8e0', lambda p: np.abs(col(p + v(0, 0, -.012)) + .004) - .0022 if False else p[..., 2] * 0 + 1)])
def tieY(z): return front(0, z, shirtf)
blade = su(.010, squash(cap((0, tieY(.70) - .020, .735), (0, tieY(.54) - .018, .520), .022, .054), 3.0, (0, tieY(.58) - .017, 0)), squash(cap((0, tieY(.54) - .018, .520), (0, tieY(.47) - .018, .455), .054, .006), 3.0, (0, tieY(.50) - .018, 0)))
cloth('krawatte', blade, (-.09, -.33, .42), (.09, -.08, .74), .0095, 520, TE, 'stoff', lambda p: bones(p, knoten=sm(.55, .66, p[:, 2]), krawatte=1 - sm(.55, .66, p[:, 2])))
cloth('knoten', su(.01, squash(cap((-.012, tieY(.735) - .024, .748), (.012, tieY(.735) - .024, .748), .027, .027), 1.2, (0, tieY(.735) - .02, 0)), ell((0, tieY(.72) - .022, .722), (.025, .024, .028))), (-.08, -.30, .66), (.08, -.08, .81), .009, 260, '#00604e', 'stoff', solo('knoten'))
def strap(p):  # Hosenträger, zugleich Gurte des Rucksacks
    line = curve([(.095, front(.095, .47, shirtf) - .007, .465), (.105, front(.105, .58, shirtf) - .009, .58), (.118, front(.118, .70, shirtf) - .012, .70), (.128, -.02, .838), (.120, .12, .80), (.110, .19, .73)], 5); return line
SL = strap(0); wide = lambda line, w, t: (lambda p: su(.004, *[lambda q, a=a, b=b: box((a + b) / 2, (w, t, np.linalg.norm(b - a) / 2 + .006), t * .9, frame3(b - a))(q) for a, b in zip(line, line[1:])])(p))
def frame3(d): z = unit(np.array(d, float)); x = unit(v(1, 0, 0) - z * z[0]); return np.stack([x, np.cross(z, x), z], 1)
cloth('traeger', both(wide(SL, .021, .0085)), (-.17, -.30, .43), (.17, .24, .88), .0105, 1500, MU, 'stoff', lambda p: bones(p, **{k: w * (1 - sm(.04, .16, p[:, 1])) for k, w in dict(huefte=1 - sm(.50, .60, p[:, 2]), bauch=sm(.50, .60, p[:, 2]) * (1 - sm(.62, .72, p[:, 2])), brust=sm(.62, .72, p[:, 2])).items()}, tasche=sm(.04, .16, p[:, 1])))
cloth('schnalle', both(mn(box((.0965, front(.0965, .50, shirtf) - .018, .500), (.027, .006, .015), .005), box((.121, front(.121, .69, shirtf) - .022, .69), (.027, .006, .014), .005))), (-.15, -.30, .47), (.15, -.1, .73), .0058, 420, GO, 'gold', trunk)
SK = lambda s, c: (lambda p: bones(p, **chain(['brust', 'arm' + c, 'ellbogen' + c], along([A(s, 'armL') - v(.10 * s, 0, -.02), A(s, 'armL'), A(s, 'ellbogenL'), A(s, 'handL')], p), [.35, .22, .1])))
for s, c in ((1, 'L'), (-1, 'R')):
    a, m = A(s, 'armL'), A(s, 'ellbogenL'); d = unit(m - a); L = np.linalg.norm(m - a)
    pass
# Rucksack
TB = solo('tasche'); K = (-.27, .12, .38), (.27, .47, .87)
cloth('tasche', bagf, *K, .0155, 1500, TEL, 'stoff', TB, [(TE, lambda p: .475 - p[..., 2])], dark=.8)
cloth('fach', pocket, (-.20, .30, .40), (.20, .45, .68), .012, 700, '#0fa184', 'stoff', TB, [(TE, lambda p: np.abs(p[..., 2] - .600) - .004)], dark=.8)
cloth('klappe', flap, *K, .0135, 1700, '#17c3a0', 'stoff', TB, dark=.8)
edge = lambda x: .655 - .055 * math.sqrt(max(0, 1 - (x / .23) ** 2))
hem2 = [v(x, back(x, edge(x) + .004, box((0, .280, .625), (.212, .118, .208), .082)), edge(x) + .003) for x in np.linspace(-.198, .198, 17)]
rimL = [v(-.209, y, .655) for y in (.205, .25, .30)] + hem2 + [v(.209, y, .655) for y in (.30, .25, .205)]
cloth('paspel', path(rimL, .0085), (-.24, .16, .56), (.24, .43, .69), .0088, 900, MU, 'stoff', TB, reach=.02)
band = [v(0, back(0, z, flap) + .004, z) for z in (.80, .76, .72, .68, .64, .605)]
cloth('riemen', su(.004, *[box((a + b) / 2, (.030, .007, np.linalg.norm(b - a) / 2 + .005), .006, frame3(b - a)) for a, b in zip([v(0, .30, .838)] + band, band)]), (-.05, .25, .56), (.05, .45, .87), .0095, 420, MU, 'stoff', TB, reach=.02)
for s in (-1, 1): cloth('griff', path(curve([(-.055, .245, .825), (-.045, .245, .868), (.045, .245, .868), (.055, .245, .825)], 4), .013), (-.09, .20, .80), (.09, .29, .90), .0095, 300, '#b8700f', 'stoff', TB, reach=.02) if s > 0 else None
CC = v(0, back(0, .585, mn(pocket, flap)) + .014, .578); RC = .092
disc = lambda c, r, h, e=.006: (lambda p: (lambda q: np.linalg.norm(np.maximum(q, 0), axis=-1) + np.minimum(q.max(-1), 0) - e)(np.stack([np.hypot(p[..., 0] - c[0], p[..., 2] - c[2]) - r + e, np.abs(p[..., 1] - c[1]) - h + e], -1)))
coinf = ss(.004, disc(CC, RC, .015), disc(CC + v(0, .017, 0), RC - .017, .008, .002))
arc = [CC + v(-.006 - .043 * math.cos(math.radians(a)), .014, .047 * math.sin(math.radians(a))) for a in np.arange(48, 313, 22)]
euro = mn(path(arc, .0088), path([CC + v(.056, .014, .012), CC + v(-.016, .014, .012)], .0066), path([CC + v(.056, .014, -.012), CC + v(-.010, .014, -.012)], .0066))
cloth('muenze', coinf, CC - v(.11, .04, .11), CC + v(.11, .04, .11), .0066, 900, GO, 'gold', TB, [('#e79a10', lambda p: np.maximum(np.hypot(p[..., 0], p[..., 2] - CC[2]) - RC + .018, CC[1] - p[..., 1]))], reach=.01, dark=.5)
cloth('euro', euro, CC - v(.08, .02, .08), CC + v(.08, .035, .08), .0052, 620, '#fff0b0', 'gold', TB, reach=.004, dark=.4)
def stitches(line, gap=.019, size=(.0055, .0016, .0016)):
    seg = np.linalg.norm(np.diff(line, axis=0), axis=1); s = np.r_[0, np.cumsum(seg)]; n = int(s[-1] / gap); out = []
    for t in (np.arange(n) + .5) * s[-1] / n: a, b = [np.array([np.interp(t + e, s, line[:, k]) for k in range(3)]) for e in (-size[0], size[0])]; out.append((a, b))
    return out
def sew(line, f, col, bone, **k):  # kleine Stiche als flache Kästchen auf der Oberfläche
    Vs, Fs = [], []; q = np.array([[-1, -1], [1, -1], [1, 1], [-1, 1]]) * .0026
    for a, b in stitches(np.array(line), **k):
        d = unit(b - a); n = grad(f, ((a + b) / 2)[None])[0]; u = unit(np.cross(d, n)); i = 8 * len(Vs)
        Vs.append(np.array([e + u * x + n * (y + .0012) for e in (a, b) for x, y in q])); Fs += [[i + j for j in t] for t in ((0, 4, 5), (0, 5, 1), (1, 5, 6), (1, 6, 2), (2, 6, 7), (2, 7, 3), (3, 7, 4), (3, 4, 0), (4, 7, 6), (4, 6, 5), (0, 1, 2), (0, 2, 3))]
    V, F = np.concatenate(Vs), np.array(Fs); N = grad(f, V); STOFF.append(dict(name='stich', V=V, F=F, N=N, col=np.tile(hexc(col), (len(F), 1)), mat=np.tile(M['stoff'], (len(F), 1)), ao=np.ones(len(V)), bone=bone(V))); print('stich', len(F), flush=True)
sew([p + v(0, 0, .021) for p in [v(x, back(x, edge(x) + .021, flap), edge(x)) for x in np.linspace(-.185, .185, 25)]], flap, '#e9fff6', TB)
loop = [v(.122 * math.copysign(abs(math.cos(a)) ** .42, math.cos(a)), 0, .515 + .068 * math.copysign(abs(math.sin(a)) ** .42, math.sin(a))) for a in np.linspace(math.radians(152), math.radians(388), 40)]
sew([v(p[0], back(p[0], p[2], pocket), p[2]) for p in loop], pocket, '#d8fff0', TB)
# Schuhe
for s, c in ((1, 'L'), (-1, 'R')):
    X = .114 * s; mir = lambda p, X=X: p - v(X, 0, 0)
    upper = su(.045, ell((0, -.085, .068), (.086, .105, .066)), cap((0, .005, .085), (0, .012, .135), .073, .068), ell((0, .022, .07), (.075, .070, .065)))
    opening = cap((0, .008, .130), (0, .016, .22), .052, .062); body = ss(.012, upper, opening)
    outline = lambda p: np.hypot(p[..., 0] / (.092 + .012 * sm(.05, -.10, p[..., 1])), (p[..., 1] + .046) / .150) - 1
    solef = lambda p: np.maximum(outline(p) * .092, np.abs(p[..., 2] - .026) - .026) if False else (lambda q: np.linalg.norm(np.maximum(q, 0), axis=-1) + np.minimum(q.max(-1), 0) - .010)(np.stack([outline(p) * .092 + .010, np.abs(p[..., 2] - .0275) - .0175], -1))
    foot = lambda p, c=c: bones(p, **{'fuss' + c: 1 - sm(-.075, -.135, p[:, 1]), 'zeh' + c: sm(-.075, -.135, p[:, 1])})
    w = lambda f, mir=mir: (lambda p: f(mir(p)))
    lo, hi = v(X - .12, -.22, -.01), v(X + .12, .12, .22)
    cap3 = lambda p: np.linalg.norm((p - v(0, -.195, .03)) / [1.15, 1, 1], axis=-1) - .098
    cloth('schuh' + c, w(body), lo, hi, .0115, 1250, TEL, 'stoff', foot, [(WH, w(cap3), 'gummi'), ('#0d8f74', w(lambda p: np.abs(cap3(p)) - .004)), (TE, w(lambda p: np.abs(p[..., 2] - .158 + .10 * np.maximum(-p[..., 1], 0)) - .016)), (MU, w(lambda p: np.maximum(np.abs(p[..., 0]) - .017, .055 - p[..., 1])))], reach=.03, dark=.7)
    tread = w(lambda p: np.maximum(p[..., 2] - .0195, np.abs(((p[..., 1] + .3) / .036) % 1 - .5) - .30))
    cloth('sohle' + c, w(solef), lo, hi, .0105, 900, WH, 'gummi', foot, [('#0d9c80', w(lambda p: p[..., 2] - .017)), ('#ffc430', w(lambda p: np.abs(p[..., 2] - .034) - .003))], reach=.015, dark=.5)
    lace = [path([v(-.036 * k, 0, 0), v(.036 * k, 0, 0)], .0066) for k in (1, .92)]
    laces = []
    for y in (-.052, -.078, -.104): laces.append(path([v(x + X, y - .006 * math.cos(x * 40), max(.0, [zz for zz in np.linspace(.20, .0, 800) if body(v(x, y, zz)[None])[0] < 0][0]) + .004) for x in np.linspace(-.040, .040, 6)], .0068))
    cloth('senkel' + c, mn(*laces), lo, hi, .0062, 420, '#fffdf4', 'stoff', foot, reach=.01)
# Nase, feucht
nosef = su(.018, ell(NOSE + v(0, -.004, .004), (.052, .034, .030)), ell(NOSE + v(0, .004, -.018), (.026, .026, .024)))
cloth('nase', nosef, NOSE - .09, NOSE + .09, .0088, 420, '#2a1312', 'lack', solo('kopf'), reach=.01, dark=.4)
# Armbanduhr
wr = J['handL'] * .72 + J['ellbogenL'] * .28; wd = unit(J['handL'] - J['ellbogenL']); wn = unit(np.cross(wd, v(0, 1, 0))); wn = wn if wn[2] > 0 else -wn
Rw = np.stack([wd, v(0, 1, 0), np.cross(wd, v(0, 1, 0))], 1)
def loopf(p): q = (p - wr) @ Rw; r = np.hypot(q[..., 1], q[..., 2]); return np.linalg.norm(np.maximum(np.stack([np.abs(q[..., 0]) - .010, np.abs(r - .064) - .004], -1), 0), axis=-1) + np.minimum(np.maximum(np.abs(q[..., 0]) - .010, np.abs(r - .064) - .004), 0) - .003
wc = wr + wn * .070
def dial(r, h, off=0): return lambda p: (lambda q: np.maximum(np.linalg.norm(q - (q @ wn)[..., None] * wn, axis=-1) - r, np.abs(q @ wn - off) - h) - .003)(p - wc)
WB = solo('ellbogenL')
cloth('uhrband', loopf, wr - .10, wr + .10, .0085, 420, TE, 'stoff', WB, reach=.01)
cloth('uhr', dial(.030, .008), wc - .06, wc + .06, .0068, 260, GO, 'gold', WB, reach=.005)
cloth('blatt', dial(.022, .002, .011), wc - .06, wc + .06, .0052, 160, '#ffffff', 'lack', WB, reach=.005)
# ---- Mund: Stück der Schnauze, auf das der Schattierer Lippen, Zunge und Zähne zeichnet ----
def mouthPatch():
    f = lambda p: headf(p) - .0075; V, F = mesh(f, v(-.20, -.62, H[2] - .34), v(.20, -.05, H[2] - .02), .0165, 100000); N = grad(f, V)
    q = V - H; ok = (np.abs(q[:, 0]) < .165) & (q[:, 2] < -.070) & (q[:, 2] > -.285) & (N[:, 1] < .10); F = F[ok[F].all(1)]; use = np.unique(F); nr = np.zeros(len(V), int); nr[use] = np.arange(len(use)); return V[use], nr[F], N[use]
MV, MF, MN = mouthPatch()
def welt(P): return np.stack([P[..., 0], P[..., 2], -P[..., 1]], -1)  # Achsen des Spiels
def store(me, name, data, domain='POINT'):
    a = me.attributes.new(name, 'QUATERNION', domain); a.data.foreach_set('value', np.asarray(data, 'f4').ravel())
def solidmesh(name, parts, furry):
    n, Vs, Fs = 0, [], []
    for p in parts: Vs.append(p['V']); Fs.append(np.array(p['F']) + n); n += len(p['V'])
    V, F = np.concatenate(Vs), np.concatenate(Fs); cat = lambda k: np.concatenate([p[k] for p in parts]); me = bpy.data.meshes.new(name); me.from_pydata(V.tolist(), [], F.tolist()); me.update()
    bi, bw = np.concatenate([p['bone'][0] for p in parts]), np.concatenate([p['bone'][1] for p in parts]); store(me, '_bone', bi / 63.); store(me, '_weight', np.round(bw * 32) / 32)
    if furry:
        store(me, '_tone', np.round(np.c_[cat('tone'), cat('L') / .16] * 128) / 128); store(me, '_comb', np.round(np.c_[welt(cat('comb')), cat('ao')] * 32) / 32); w = cat('uv').reshape(-1, 2); print('Fellkarte bis', w.max(0)); u = me.attributes.new('_karte', 'FLOAT2', 'CORNER'); u.data.foreach_set('vector', (np.round(w * 1024) / 1024).astype('f4').ravel())
    else:
        ca = me.color_attributes.new('Color', 'FLOAT_COLOR', 'CORNER'); ao = cat('ao')[F.ravel()][:, None]; ca.data.foreach_set('color', np.c_[np.repeat(cat('col'), 3, 0) * (.30 + .70 * ao), np.ones(len(F) * 3)].astype('f4').ravel()); scene.mats(me, cat('mat'))
    me.polygons.foreach_set('use_smooth', [True] * len(me.polygons)); me.normals_split_custom_set_from_vertices(cat('N').tolist())
    me.materials.append(scene.material(name, .6) if not furry else bpy.data.materials.new('fell')); ob = bpy.data.objects.new(name, me); bpy.context.collection.objects.link(ob); return ob
def build():
    scene.reset(); solidmesh('fell', FELL, True); solidmesh('stoff', STOFF, False)
    m = dict(V=MV, F=MF, N=MN, col=np.tile(hexc(CR), (len(MF), 1)), mat=np.tile(M['standard'], (len(MF), 1)), ao=np.ones(len(MV)), bone=headBone(MV)); solidmesh('mund', [m], False)
if __name__ == '__main__':
    print({k: sum(len(p['F']) for p in x) for k, x in (('fell', FELL), ('stoff', STOFF))}, 'mund', len(MF)); build(); scene.glb('fino.glb')
    t = lambda p: [round(float(x), 4) for x in (p[0], p[2], -p[1])]
    json.dump(dict(bones=[[n, pa, t(p)] for n, pa, p in B], eye=dict(at=t(eyec), r=[EYE['r'][0], EYE['r'][2], EYE['r'][1]], yaw=EYE['yaw'], pitch=EYE['pitch']), nose=t(NOSE), head=t(H)), open('fino.json', 'w')); print(open('fino.json').read())
