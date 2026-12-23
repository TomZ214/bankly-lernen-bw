"""Wahrzeichen, Mühle, Boote, Luftschiff und das Bankhaus am Ziel."""
from bau import *
import sdf
from stadt import neu, NEU, fenster, tuer, blumen, kamin, HELL, GOLD, EISEN, ROT, ROSA, GELB, GRUEN
from fuhrpark import tempel, rad, haut, blinkleuchte
STEIN, SAND2, SAND3 = '#f0dcb8', '#d9bf94', '#b99b70'
def ring(b, r, n, f, von=0, bis=360):
    for i in range(n):
        a = von + (bis - von) * (i + .5) / n
        with b.an(r * math.cos(R(a)), r * math.sin(R(a)), 0, rz=a + 90): f(i)
def spitzbogen(w, h, n=3):
    """Umriss eines Spitzbogens, unten Mitte im Ursprung"""
    r = w; q = h - w * .866; A = [(-w / 2, 0), (w / 2, 0)] + [(-w / 2 + r * math.cos(math.pi / 3 * i / n), q + r * math.sin(math.pi / 3 * i / n)) for i in range(n + 1)]
    return A + [(w / 2 - r * math.cos(math.pi / 3 * i / n), q + r * math.sin(math.pi / 3 * i / n)) for i in range(n - 1, -1, -1)]
def gotik(b, w, h, tief=.3, art=HALLE, teile=2, rahmen=SAND2):
    """Hohes Fenster mit Spitzbogen, vor die Wand gesetzt"""
    A = spitzbogen(w, h); I = [(x * .8, .1 * w + z * (1 - .16 * w / h)) for x, z in A]; n = len(A); b.use('stein')
    for i in range(1, n): k = (i + 1) % n; (a, c), (d, e), (p, q), (u, v) = A[i], A[k], I[k], I[i]; b.face([(a, -tief, c), (d, -tief, e), (p, -tief * .8, q), (u, -tief * .8, v)], rahmen); b.face([(d, -tief, e), (a, -tief, c), (a, 0, c), (d, 0, e)], rahmen)
    s = (b.nr * .618 + .2) % 1; b.nr += 1; b.face([(x, -.04, z) for x, z in I], np.array([s, min(1, h / 8), art]), X=[(.5 + x / 8, min(1, max(0, .5 + (z - h / 2) / 8)), min(1, w / 8), .5) for x, z in I])
    b.use('stein'); z = I[0][1]
    for i in range(1, teile): x = -w * .4 + w * .8 * i / teile; b.box((x, -.12, z), (w * .06, .14, h * .72), rahmen, weg='hu')
    b.box((0, -.12, h * .45), (w * .8, .14, w * .06), rahmen, weg='hlr')
def fiale(b, x, y, z, w, h, col=SAND2):
    b.use('stein').box((x, y, z), (w, w, h * .45), col, .0, 'u'); b.dreh([(w * .85, z + h * .42), (w * .85, z + h * .46), (w * .5, z + h * .5), (.03, z + h)], col, 4, 10, c=(x, y, 0)); b.use('gold').kugel((x, y, z + h), w * .16, GOLD, 5)

@neu(False)
def muenster(b):  # Ulmer Münster, Turm vorn (−y), 50 m hoch im Spielmaßstab
    s = 'W1'; t = 3.0
    # Langhaus
    b.use('quader').box((0, 11, 0), (7.6, 18, 11), STEIN, weg='uv'); b.box((0, 11, 0), (13, 17.4, 6), STEIN, weg='uv'); b.use('ziegel')
    for g in (-1, 1): b.face([(g * 4.2, 2, 10.8), (g * 4.2, 20.4, 10.8), (0, 20.4, 17), (0, 2, 17)][::g], '#8c5a48'); b.face([(g * 6.9, 2, 5.8), (g * 6.9, 20, 5.8), (g * 3.8, 20, 8.6), (g * 3.8, 2, 8.6)][::g], '#8c5a48')
    b.use('quader').face([(3.8, 20, 11), (-3.8, 20, 11), (0, 20, 16.8)], STEIN)
    for i in range(6):
        y = 3.4 + i * 3.1
        for g in (-1, 1):
            b.use('quader').box((g * 6.9, y, 0), (1.0, .7, 7.2), SAND2, weg='u'); fiale(b, g * 6.9, y, 7.2, .55, 2.6); b.use('stein').rohr([(g * 6.8, y, 7.4), (g * 5.4, y, 9.2), (g * 3.9, y, 9.9)], .2, SAND2, 4, kappe=False)
            if i < 5 and g < 0:
                with b.an(g * 6.5, y + 1.55, 1.2, rz=90 * g): gotik(b, 1.5, 4.0)
                with b.an(g * 3.8, y + 1.55, 8.2, rz=90 * g): gotik(b, 1.1, 2.3)
    # Turm in drei Geschossen, nach oben schlanker
    G = [(0, 9.5, 3.2), (9.5, 18, 2.95), (18, 25, 2.7)]
    for k, (z0, z1, w) in enumerate(G):
        b.use('quader').box((0, 0, z0), (2 * w, 2 * w, z1 - z0), STEIN, weg='u'); b.use('stein').box((0, 0, z1 - .35), (2 * w + .7, 2 * w + .7, .5), SAND2, .1, 'u')
        for a in (0, 3):
            with b.an(rz=a * 90):
                for x in (-w, w):
                    b.use('quader').box((x, -w, z0), (.95 - k * .1, .95 - k * .1, z1 - z0 + .3), SAND2, .06, 'u'); b.use('stein').face([(x - .16, -w - .52 + k * .05, z0 + .8), (x + .16, -w - .52 + k * .05, z0 + .8), (x + .16, -w - .52 + k * .05, z1 - 1.2), (x, -w - .52 + k * .05, z1 - .8), (x - .16, -w - .52 + k * .05, z1 - 1.2)], SAND3)
                    fiale(b, x, -w, z1 + .3, .7 - k * .08, 3.6)
                if k == 0 and a == 0:
                    for q in range(4): P = spitzbogen(3.2 - q * .5, 5.6 - q * .55); b.use('stein').platte([(x, z + .0) for x, z in P], -w - .75 + q * .18, -w, (SAND2, SAND3)[q % 2])
                    b.use('holzv').face([(-.75, -w - .2, 0), (.75, -w - .2, 0), (.75, -w - .2, 2.6), (0, -w - .2, 3.7), (-.75, -w - .2, 2.6)], '#7a4326')
                    b.use('stein').platte([(-2.1, 5.6), (2.1, 5.6), (0, 8.6)], -w - .5, -w, SAND2); b.use('gold').dreh([(0, 0), (.45, 0), (.45, .1), (0, .1)], GOLD, 12, c=(0, -w - .5, 6.6), rx=90)
                elif k == 0:
                    with b.an(0, -w, 2.2): gotik(b, 2.2, 6.2, teile=3)
                else:
                    for x in (-w * .4, w * .4):
                        with b.an(x, -w, z0 + 1): gotik(b, 1.55, z1 - z0 - 2.4)
                    b.use('stein').platte([(-w * .85, z1 - .9), (w * .85, z1 - .9), (0, z1 + 1.6)], -w - .45, -w - .15, SAND2, True)
    # Achteck mit Maßwerk, darüber der durchbrochene Helm
    z0, z1 = 25, 31.5; b.use('quader').dreh([(2.25, z0), (2.25, z1)], STEIN, 8, 5, rz=0)
    def eck(i):
        with b.an(0, .18, z0 + .6): gotik(b, 1.35, z1 - z0 - 1.4)
    ring(b, 2.25, 5, eck, -157.5 - 45, 22.5)
    ring(b, 2.55, 8, lambda i: fiale(b, 0, 0, z0, .5, 9.2), 22.5, 382.5)
    b.use('stein').dreh([(2.25, z1 - .3), (2.75, z1), (2.75, z1 + .35), (2.2, z1 + .4)], SAND2, 8, 5)
    H = [(2.15, z1 + .3), (1.75, z1 + 3), (1.28, z1 + 7), (.82, z1 + 11), (.4, z1 + 15), (.12, z1 + 18.5)]; b.use('glatt').dreh([(r * .8, z) for r, z in H], '#6b4a3c', 8, 20)
    for i in range(8):
        a = math.pi / 4 * i + math.pi / 8; b.use('stein').rohr([(r * math.cos(a), r * math.sin(a), z) for r, z in H], [.2, .18, .15, .13, .1, .06], SAND2, 4, kappe=False)
        for r, z in [(np.interp(q, [h[1] for h in H], [h[0] for h in H]), q) for q in np.arange(z1 + 1.2, z1 + 18, 1.5)]: b.dreh([(.2, z), (0, z + .42)], STEIN, 4, 10, c=(r * 1.12 * math.cos(a), r * 1.12 * math.sin(a), 0))
    for q in np.arange(z1 + 1.6, z1 + 17, 2.3): r = np.interp(q, [h[1] for h in H], [h[0] for h in H]); b.use('stein').dreh([(r * .8, q), (r + .05, q), (r + .03, q + .22), (r * .8, q + .22)], SAND2, 8, 5)
    b.use('gold').kugel((0, 0, z1 + 18.8), .3, GOLD, 8); b.box((0, 0, z1 + 19), (.09, .09, 1.5), GOLD); b.box((0, 0, z1 + 19.8), (.75, .09, .09), GOLD)
@neu(False)
def fernsehturm(b):
    W, G = '#e9edf0', '#b9c5cd'; b.use('glatt').dreh([(3.6, 0), (3.4, 1.0), (2.6, 1.6), (1.9, 3), (1.45, 7), (1.15, 14), (1.0, 22), (.98, 28)], W, 20, 60)
    b.use('stein'); [b.dreh([(r, z), (r + .03, z + .04), (r + .03, z + .1), (r, z + .14)], G, 20) for z, r in ((7, 1.45), (14, 1.15), (21, 1.01))]
    b.use('metall').dreh([(1.0, 27.4), (1.5, 28.0), (2.7, 28.9), (3.0, 29.3)], G, 24, 30); b.use('glatt').dreh([(3.0, 29.3), (3.12, 29.4), (3.12, 29.65), (2.95, 29.75)], W, 24)
    def band(z, r, h, art):
        n = 20; w = 2 * r * math.sin(math.pi / n) - .06
        def f(i): b.glas(w, h, art, y=0, z=z); b.use('metall').box((w / 2 + .03, 0, z), (.07, .1, h), W, weg='ouh')
        ring(b, r * math.cos(math.pi / n), n, f); b.use('kunststoff').dreh([(r - .12, z), (r - .12, z + h)], '#152330', 20)
    band(29.7, 3.0, .85, BUERO); b.use('glatt').dreh([(2.95, 30.5), (3.2, 30.6), (3.2, 30.85), (3.05, 30.95)], W, 24); band(30.9, 3.1, .85, LADEN); b.use('glatt').dreh([(3.05, 31.7), (3.3, 31.8), (3.3, 32.05), (2.6, 32.1), (2.6, 32.2)], W, 24)
    b.use('eisen'); [b.dreh([(3.2, z), (3.24, z), (3.24, z + .05), (3.2, z + .05)], '#dfe6ea', 24) for z in (32.35, 32.65)]; ring(b, 3.2, 24, lambda i: b.box((0, 0, 32.05), (.05, .05, .6), '#dfe6ea', weg='ou'))
    b.use('glatt').dreh([(2.0, 32.1), (2.0, 33.1), (2.2, 33.2), (2.1, 33.4), (.9, 33.5), (.8, 35), (.55, 35.2)], W, 18, 25)
    for i in range(9): b.use('lack').dreh([(.48 - i * .045, 35.2 + i * 1.35), (.44 - i * .045, 36.55 + i * 1.35)], ('#e8362f', '#ffffff')[i % 2], 10)
    b.use('blinkA').kugel((0, 0, 47.5), .22, '#ff2a1c', 8); ring(b, 3.3, 6, lambda i: b.use('blinkB').kugel((0, 0, 31.95), .13, '#ff2a1c', 6))
@neu(False)
def leuchtturm(b):  # Neuer Lindauer Leuchtturm: heller Stein, Uhr, buntes Spitzdach, Mole
    b.use('quader').box((0, 1.5, -1.2), (9, 14, 1.7), '#b9ad9b', .1, 'u'); [b.use('eisen').dreh([(.14, .5), (.18, .55), (.1, .75), (.17, .95), (0, 1.0)], '#22323d', 8, c=(x, y, 0)) for x in (-3.6, 3.6) for y in (-4.5, 0, 4.5)]
    b.use('quader').dreh([(2.1, .5), (2.05, 1.0), (1.75, 1.3)], '#cbbfac', 16, 30); b.use('putz')
    rr = lambda z: 1.75 - (z - 1.3) * .042
    for i in range(6): b.use('putz').dreh([(rr(1.3 + i * 1.9), 1.3 + i * 1.9), (rr(3.2 + i * 1.9), 3.2 + i * 1.9)], '#fff9ee' if i % 2 == 0 else '#e2453b', 20)
    with b.an(0, -rr(2.2) + .02, .5): b.use('glatt').box((0, 0, 0), (1.5, .5, 2.7), HELL, .06, 'uh'); b.use('holzv').box((0, -.18, 0), (1.0, .2, 2.2), '#1f7f6d', .03, 'uh')
    for i in range(3):
        for a in (0, 90):
            with b.an(rz=a):
                with b.an(0, -rr(5 + i * 2.6) - .02, 4.6 + i * 2.4): b.use('glatt').box((0, .06, -.1), (.85, .26, 1.35), HELL, .05, 'h'); b.glas(.55, 1.0, y=-.1)
    b.use('glatt').dreh([(rr(12.7), 12.4), (1.75, 12.8), (1.85, 13.0), (1.85, 13.2), (1.2, 13.25)], HELL, 20, 25); b.use('eisen'); [b.dreh([(1.72, z), (1.76, z), (1.76, z + .05), (1.72, z + .05)], EISEN, 20) for z in (13.5, 13.85)]; ring(b, 1.74, 16, lambda i: b.box((0, 0, 13.2), (.05, .05, .68), EISEN, weg='ou'))
    for a in (0, 90):  # Uhr
        with b.an(rz=a):
            with b.an(0, -rr(11.6) - .02, 11.6): b.use('gold').dreh([(0, 0), (.62, 0), (.62, .1), (.52, .12), (.52, .06), (0, .06)], GOLD, 20, rx=90); b.use('immer').dreh([(.52, .07), (0, .07)], '#fff4d6', 20, rx=90); b.use('eisen').box((0, -.1, -.02), (.06, .02, .42), '#14202b'); b.box((.14, -.1, -.03), (.32, .02, .06), '#14202b')
    b.use('immer').dreh([(.62, 13.25), (.68, 14.5)], '#ffe6a6', 10, 5); b.use('eisen'); ring(b, .72, 10, lambda i: b.box((0, 0, 13.2), (.06, .06, 1.35), EISEN, weg='ou')); b.dreh([(.95, 14.45), (1.05, 14.55), (1.0, 14.7)], EISEN, 16)
    n = 7
    for i in range(n): z = 14.65 + i * .42; q = 1 - i / n; b.use('ziegel').dreh([(1.02 * q, z), (1.02 * (q - 1 / n), z + .42)], ('#2f8f78', '#ffc93c', '#2f8f78', '#e2453b')[i % 4], 16)
    b.use('gold').kugel((0, 0, 17.7), .16, GOLD, 8); b.rohr([(0, 0, 17.6), (0, 0, 18.5)], .035, GOLD, 5)
def loewe_sdf(p):
    P = lambda *q: np.array(q); L = lambda c, r: (np.linalg.norm((p - P(*c)) / P(*r), axis=-1) - 1) * min(r)
    def K(a, c, r1, r2):
        a, c = P(*a), P(*c); d = c - a; t = np.clip(((p - a) @ d) / (d @ d), 0, 1); return np.linalg.norm(p - a - t[..., None] * d, axis=-1) - (r1 + (r2 - r1) * t)
    def sm(a, c, k): h = np.clip(.5 + .5 * (c - a) / k, 0, 1); return c + (a - c) * h - k * h * (1 - h)
    d = K((0, .55, .55), (0, -.12, 1.25), .5, .42)
    for s in (-1, 1): d = sm(d, L((s * .36, .62, .4), (.26, .5, .4)), .12); d = sm(d, K((s * .27, -.32, 1.0), (s * .27, -.42, .14), .17, .13), .1); d = sm(d, L((s * .27, -.55, .1), (.17, .26, .12)), .06); d = sm(d, L((s * .42, .2, .12), (.17, .42, .14)), .08)
    m = L((0, -.22, 1.68), (.56, .46, .58)); w = p; m = m + .035 * np.sin(12 * np.arctan2(w[..., 0], w[..., 2] - 1.68)) * np.clip(1 - np.abs(p[..., 1] + .2) * 1.2, 0, 1); d = sm(d, m, .14)
    d = sm(d, L((0, -.58, 1.72), (.33, .28, .34)), .05); d = sm(d, L((0, -.82, 1.62), (.2, .2, .15)), .06); d = np.minimum(d, L((0, -1.0, 1.68), (.085, .06, .06)))
    for s in (-1, 1): d = sm(d, L((s * .34, -.36, 2.08), (.13, .09, .14)), .04); d = np.minimum(d, L((s * .14, -.82, 1.82), (.055, .05, .065)))
    return sm(d, K((.45, .95, .15), (.75, .55, .2), .08, .1), .08)
def loewenkoerper(b, col, tris=1500, m='stein'):
    V, F = sdf.mesh(loewe_sdf, (-1.1, -1.3, -.1), (1.1, 1.4, 2.4), .07, tris); V, F = np.asarray(V), np.asarray(F); fn = np.cross(V[F[:, 1]] - V[F[:, 0]], V[F[:, 2]] - V[F[:, 0]]); vn = np.zeros_like(V)
    for i in range(3): np.add.at(vn, F[:, i], fn)
    vn /= np.maximum(np.linalg.norm(vn, axis=1, keepdims=True), 1e-9); b.use(m)
    for f in F: b.face(V[f], col, vn[f])
@neu(False)
def loewe(b):  # Bayerischer Löwe an der Hafeneinfahrt
    b.use('quader').box((0, 1, -1.2), (6, 9, 1.7), '#b9ad9b', .1, 'u'); b.box((0, .2, .5), (3.2, 4.0, .5), '#cbbfac', .06, 'u'); b.box((0, .2, 1.0), (2.5, 3.3, 3.2), '#d9cfbd', .05, 'u'); b.use('glatt').box((0, .2, 4.2), (3.0, 3.8, .35), HELL, .08, 'u'); b.use('gold')
    with b.an(0, -1.46, 2.7): tempel(b, 1.5, GOLD, -.01)
    with b.an(0, 0, 4.5, k=1.7): loewenkoerper(b, '#f1e6d2')
@neu(False)
def goldloewe(b):
    b.use('glatt').box((0, 0, 0), (1.5, 2.2, .3), HELL, .05, 'u')
    with b.an(0, .05, .28, k=.8): loewenkoerper(b, GOLD, 1300, 'gold')
@neu(False, boden=False)
def segelboot(b):
    def rumpf(z, k): return [(.62 * k * (1 - (1 - min(1, t / .55)) ** 2.2 if t < .55 else 1 - .28 * ((t - .55) / .45) ** 2), -1.9 * (.86 + .14 * k) + t * 3.6 * (.93 + .07 * k), z + .28 * (1 - t) ** 2 * k) for t in np.linspace(0, 1, 9)]
    Z = [(0, .45), (.18, .75), (.42, .95), (.6, 1.0)]; C = ['#c8342c', '#ffffff', 'A1']
    for g in (1, -1): Q = np.array([[(g * x, y, z) for x, y, z in rumpf(h, k)] for h, k in Z]); b.use('lack'); [b.quads(Q[i:i + 2] if g > 0 else Q[i:i + 2][:, ::-1], C[i]) for i in range(3)]
    o = rumpf(.6, 1); h = [q for q in o]; b.use('lack').face([(-h[-1][0], h[-1][1], 0.0), (-h[-1][0], h[-1][1], h[-1][2]), (h[-1][0], h[-1][1], h[-1][2]), (h[-1][0], h[-1][1], 0)], '#ffffff')
    b.use('holz').quads([[(-x * .97, y, z - .05) for x, y, z in o], [(x * .97, y, z - .05) for x, y, z in o]], '#c98a4e'); b.use('holz').box((0, .55, .5), (.62, 1.1, .3), '#e2b071', .06, 'u'); b.box((0, -.35, .5), (.7, .7, .22), HELL, .06, 'u')
    b.use('holz').rohr([(0, -.35, .5), (0, -.35, 5.0)], [.05, .03], '#9a6438', 6); b.rohr([(0, -.35, 1.15), (0, 1.5, 1.1)], .032, '#9a6438', 5)
    def segel(A, B, C, bauch, farben):  # A Hals, B Schothorn, C Kopf, bauchig nach +x
        A, B, C = map(np.array, (A, B, C)); n = 6; G = [[A + (C - A) * u + (B - A) * (1 - u) * v + np.array([bauch * math.sin(math.pi * v * .9) * (1 - u * .7) * math.sin(math.pi * min(1, u + .25)), 0, 0]) for v in np.linspace(0, 1, 5)] for u in np.linspace(0, 1, n + 1)]
        G = np.array(G); b.use('stoff'); col = [[farben[i % len(farben)]] * 4 for i in range(n)]; old = MAT['stoff']; MAT['stoff'] = (.3, 0, 0, .75); b.quads(G, col); b.quads(G[:, ::-1], [c[::-1] for c in col]); MAT['stoff'] = old
    segel((0, -.28, 1.22), (0, 1.42, 1.18), (0, -.3, 4.85), .3, ['A1', '#fffaf0', '#fffaf0', 'A1', '#fffaf0', '#fffaf0']); segel((0, -1.75, .95), (0, -.42, 1.05), (0, -.4, 4.3), .22, ['#fffaf0', '#fffaf0', '#fffaf0', '#fffaf0', '#ffd23f', '#ffd23f'])
    b.use('lampe').kugel((0, -.35, 5.08), .1, '#ffd98a', 6); b.kugel((0, 1.62, 1.0), .1, '#ffd98a', 6); X = [(q, 0, 1, .75) for q in (0, .6, 1)]; P = [(0, -.33, 4.98), (0, .1, 4.86), (0, -.33, 4.74)]; b.face(P, 'A1', X=X); b.face(P[::-1], 'A1', X=X[::-1])
@neu(False, boden=False)
def zeppelin(b):
    n = 24; prof = [(1.62 * math.sin(math.pi * t ** .82) ** .62, -6.4 + 12.8 * t) for t in np.linspace(0, 1, 17)]
    with b.an(rx=-90): b.use('kunststoff').dreh(prof, ['A1', 'A1', '#ffd23f'] + ['#fbfdff'] * 9 + ['#fbfdff', '#ffd23f', 'A1', 'A1'], n, 60)
    b.use('kunststoff')
    for i in range(12): a = 2 * math.pi * i / 12; b.rohr([(r * 1.004 * math.cos(a), y, r * 1.004 * math.sin(a)) for r, y in prof[1:-1]], .022, '#c9d6de', 3, kappe=False)
    for a in range(4):
        with b.an(ry=a * 90 + 45): P = [(3.4, .95), (4.7, 2.35), (6.1, 2.35), (5.75, .3)]; b.use('lack'); [b.face([(g * .05, y, z) for y, z in P][::g], 'A1') for g in (1, -1)]; b.face([(-.05, 4.7, 2.35), (.05, 4.7, 2.35), (.05, 3.4, .95), (-.05, 3.4, .95)][::-1], '#ffd23f'); b.face([(-.05, 6.1, 2.35), (.05, 6.1, 2.35), (.05, 4.7, 2.35), (-.05, 4.7, 2.35)][::-1], '#ffd23f')
    for g in (-1, 1):
        with b.an(g * 1.655, -.2, .1, rz=90 * g): b.use('gold').dreh([(0, 0), (1.12, 0), (1.12, .05), (1.0, .08), (.98, .05), (0, .05)], GOLD, 28, rx=90); b.use('lack'); tempel(b, 1.45, '#0a6f5c', -.075)
    with b.an(0, -.8, -2.35): b.use('lack').box((0, 0, 0), (.95, 3.2, .75), '#ffffff', .2); b.use('gold').box((0, 0, .1), (.98, 2.9, .06), GOLD, .02); [b.glas(2.5, .32, LADEN, y=-.485, z=.28) for _ in ()]
    for g in (-1, 1):
        with b.an(g * .49, -.8, 0, rz=90 * g): b.glas(2.5, .34, LADEN, z=-2.08)
        with b.an(g * 1.35, .9, -1.75): b.use('lack').kugel((0, 0, 0), .26, '#d8453b', 8, (1, 1.8, 1)); b.use('eisen').rohr([(0, 0, 0), (-g * .75, 0, .5)], .05, EISEN, 5); b.use('metall').dreh([(.0, 0), (.62, .01), (.62, .03), (0, .04)], '#d5dde2', 12, c=(0, .5, 0), rx=-90)
    b.use('immer').kugel((0, -6.45, 0), .12, '#ff5a3c', 6); [b.use('blinkA').kugel((g * 1.6, 1.8, -.3), .1, '#ff5a3c', 6) for g in (-1, 1)]
@neu()
def muehle(b):  # Schwarzwaldmühle, das Rad (muehlrad) sitzt rechts an der Welle: x = 3.05, y = .2, z = 1.75
    w, d = 4.6, 4.8; y = -d / 2; xr = w / 2; H, HD, df = '#8a5230', '#6b3c22', '#7d6350'
    with b.an(0, y, 0, m='quader'): b.wand(-xr, xr, 0, 2.2, [(-1.3, .8, .8, 1.0), (.7, .17, 1.0, 1.95)], '#cdbfa8', .28)
    with b.an(xr, 0, 0, rz=90, m='quader'): b.wand(y, -y, 0, 2.2, [], '#cdbfa8')
    with b.an(-1.3, y, .8): fenster(b, .8, 1.0, laden='A1', kasten=(ROT, ROSA))
    with b.an(.7, y, .17): tuer(b, 1.0, 1.55, 'A1', stufen=1)
    zt, hg = 4.0, 3.2; yf = y - .25
    with b.an(0, yf, 0, m='holzv'): b.wand(-xr - .1, xr + .1, 2.2, zt, [(-1.0, 2.65, .75, .95), (1.0, 2.65, .75, .95)], H, .14)
    with b.an(xr + .1, 0, 0, rz=90, m='holzv'): b.wand(yf, -y, 2.2, zt, [(.6, 2.65, .75, .95)], H, .14)
    for x in (-1.0, 1.0):
        with b.an(x, yf, 2.65): fenster(b, .75, .95, tief=.14, bank=None, kasten=(ROT, '#ffffff'))
    with b.an(xr + .1, .6, 2.65, rz=90): fenster(b, .75, .95, tief=.14, bank=None)
    b.use('holz').box((0, yf + .2, 2.08), (w + .4, .6, .22), HD, .03, 'h'); b.use('holzv').face([(-xr - .1, yf, zt), (xr + .1, yf, zt), (0, yf, zt + hg)], H)
    with b.an(0, yf - .02, zt + .5): b.glas(.8, .8, y=-.03); [b.use('holz').box((x, 0, -.06), (.1, .12, .95), HELL, .02, 'h') for x in (-.44, .44)]; b.box((0, 0, .8), (1.0, .12, .1), HELL, .02, 'h'); b.box((0, 0, -.1), (1.0, .14, .1), HELL, .02, 'h')
    from stadt import satteldach
    s = hg / (xr + .1); MAT['ziegel'], alt = MAT['schindel'], MAT['ziegel']; satteldach(b, [(0, zt + hg + .25), (1.3, zt + hg + .25 - 1.3 * s), (2.3, zt + hg + .28 - 2.3 * s), (3.25, zt + hg + .25 - 2.3 * s - .95 * s * .6)], yf - .7, -y + .4, df, HD, .18, '#5d4838', False); MAT['ziegel'] = alt
    with b.an(-.9, .6, zt + hg * .6): kamin(b, .6, .5, 1.7, '#c9bba6')
    # Welle, Wassertrog und Bach
    b.use('holz').dreh([(.13, 0), (.13, 1.5), (0, 1.5)], HD, 10, c=(xr - .1, .2, 1.75), ry=90); b.box((3.05, 1.9, 3.35), (1.0, 3.4, .1), HD, .02); [b.box((3.05 + g * .5, 1.9, 3.35), (.09, 3.4, .42), H, .02) for g in (-1, 1)]; [b.box((3.05, q, 0), (.16, .16, 3.4), HD, weg='uo') for q in (1.2, 3.2)]
    b.use('lack').box((3.05, 1.85, 3.5), (.88, 3.4, .12), '#9fdcf0', weg='u'); b.quads([[(3.05 - .4, .1, 3.62), (3.05 + .4, .1, 3.62)], [(3.05 - .4, -.55, 3.3), (3.05 + .4, -.55, 3.3)], [(3.05 - .38, -.85, 2.4), (3.05 + .38, -.85, 2.4)]][::-1], '#c9eefa')
    b.use('quader').box((3.05, .0, -.25), (1.7, 5.4, .35), '#a99c88', .05, 'u'); b.use('lack').box((3.05, .0, .02), (1.3, 5.3, .1), '#6fbfe0', weg='u')
    b.use('putz').face([(xr, -y, 0), (-xr, -y, 0), (-xr, -y, zt), (xr, -y, zt)], '#8d8478'); b.use('quader').box((-.4, y - .6, -.2), (w + .4, 1.8, .24), '#c4b69c', weg='hu')
@neu(False, boden=False)
def muehlrad(b):  # Drehachse x
    H, HD = '#9a6238', '#6b3c22'; r = 1.6
    for g in (-1, 1):
        with b.an(g * .36, 0, 0, ry=90): b.use('holz').quads(np.array([[(q * math.cos(a), q * math.sin(a), z) for q, z in ((r - .22, -.05), (r, -.05), (r, .05), (r - .22, .05), (r - .22, -.05))] for a in np.linspace(0, 2 * math.pi, 25)])[:, ::-1], HD)
        for i in range(4):
            with b.an(g * .36, 0, 0, rx=i * 45): b.use('holz').box((0, 0, -r + .1), (.09, .13, 2 * r - .2), H)
    for i in range(16):
        with b.an(0, 0, 0, rx=i * 22.5): b.use('holz').box((0, r - .13, -.02), (.7, .36, .05), H, rx=24)
    b.dreh([(.2, -.5), (.2, .5), (0, .5)], HD, 10, ry=90)

# ---------- Bankhaus ----------
TX, TZ, TR = 0, 3.35, 2.05  # Mitte und Radius der Tresortür
def loch_wand(b, w, z0, z1, r, cz, y, col, n=40):
    A = [2 * math.pi * i / n + math.pi / n for i in range(n)]
    def rand(a): c, s = math.cos(a), math.sin(a); t = min(w / 2 / max(abs(c), 1e-9), (z1 - cz if s > 0 else cz - z0) / max(abs(s), 1e-9)); return (c * t, cz + s * t)
    K = [math.atan2(z - cz, x) % (2 * math.pi) for x in (-w / 2, w / 2) for z in (z0, z1)]; A = sorted(A + K)
    for a, c in zip(A, A[1:] + A[:1]): p, q = rand(a), rand(c); b.face([(r * math.cos(a), y, cz + r * math.sin(a)), (r * math.cos(c), y, cz + r * math.sin(c)), (q[0], y, q[1]), (p[0], y, p[1])][::-1], col)
def saeule(b, x, y, z, h, r, voll=True):
    b.use('glatt').box((x, y, z), (r * 2.9, r * 2.9, r * .5), HELL, .05); b.dreh([(r * 1.35, z + r * .5), (r * 1.42, z + r * .65), (r * 1.35, z + r * .8), (r * 1.08, z + r * .95)], HELL, 20, 50, c=(x, y, 0))
    n = 28 if voll else 16; H = [(r, z + r * .95), (r * .98, z + h * .4), (r * .84, z + h - r * 1.6)]; G = []
    for q, zz in H: G.append([(x + q * (1 - .07 * (i % 2) * voll) * math.cos(2 * math.pi * i / n), y + q * (1 - .07 * (i % 2) * voll) * math.sin(2 * math.pi * i / n), zz) for i in range(n)])
    b.quads(np.array(G), '#fffaf0', None, False, True)
    b.use('gold').dreh([(r * .86, z + h - r * 1.62), (r * .96, z + h - r * 1.55), (r * .86, z + h - r * 1.45), (r * .9, z + h - r * 1.2), (r * 1.25, z + h - r * .45), (r * 1.35, z + h - r * .4)], GOLD, 16, 35, c=(x, y, 0))
    if voll:
        for i in range(8): a = math.pi / 4 * i + math.pi / 8; b.rohr([(x + r * k * math.cos(a), y + r * k * math.sin(a), z + h - r * q) for k, q in ((.9, 1.4), (1.05, .95), (1.4, .6), (1.5, .8))], [.05 * r / .4, .06 * r / .4, .05 * r / .4, .03 * r / .4], GOLD, 4, kappe=False)
    b.use('glatt').box((x, y, z + h - r * .42), (r * 3, r * 3, r * .42), HELL, .05)
@neu(False)
def banksaeule(b): saeule(b, 0, 0, 0, 6.7, .42)  # sechs davon stehen vor dem Bankhaus, siehe run-track.js
@neu(False)
def bankhaus(b):
    w, d, z0 = 13.4, 8, 1.05; f = -2.6; ST = '#fff6e6'; S2 = '#ecdcbc'
    for i in range(6): t = 5.35 - i * .42; b.use('glatt').box((0, -t / 2 - 1.2 - .0, i * .175), (9.4 - i * .1, t * 1.0 + 1.0, .175), (ST, S2)[i % 2], .025, 'uh')
    b.use('quader').box((0, 2.2, 0), (w + .8, d + 3.2, z0), S2, .05, 'u')
    for g in (-1, 1): b.use('glatt').box((g * 5.6, -3.9, 0), (1.9, 3.0, z0 + .35), ST, .06, 'u'); b.use('gold').box((g * 5.6, -3.9, z0 + .1), (1.95, 3.05, .08), GOLD, .02)
    # Wand mit runder Öffnung, Schatzkammer dahinter
    H = 6.7; b.use('quader'); loch_wand(b, 5.4, z0, z0 + H, TR + .12, TZ, f, ST)
    for g in (-1, 1):
        with b.an(g * 4.7, f, 0, m='quader'): b.wand(-2.0, 2.0, z0, z0 + H, [(0, z0 + 1.0, 1.7, 4.3)], ST, .4)
        with b.an(g * 4.7, f, z0 + 1.0): fenster(b, 1.7, 4.3, GOLD, .4, (2, 3), bank=HELL, art=HALLE, bogen=False, sturz='giebel')
        with b.an(g * 6.7, 0, 0, rz=90 * g, m='quader'): b.wand(*sorted((f * g, 5.4 * g)), z0, z0 + H, [], ST)
    # Tresorrahmen
    b.use('metall').dreh([(TR + .5, 0), (TR + .5, .26), (TR + .42, .36), (TR + .22, .36), (TR + .1, .28), (TR + .1, 0)], '#c9d4db', 48, 25, c=(TX, f, TZ), rx=90); b.use('gold').dreh([(TR + .74, 0), (TR + .72, .14), (TR + .6, .2), (TR + .5, .14), (TR + .5, 0)], GOLD, 48, 40, c=(TX, f, TZ), rx=90)
    for i in range(24): a = 2 * math.pi * i / 24; b.use('gold').kugel((TX + (TR + .32) * math.cos(a), f - .36, TZ + (TR + .32) * math.sin(a)), .075, GOLD, 6)
    n = 32; G = np.array([[(TX + (TR + .1 - (.12 if k % 2 else 0)) * math.cos(2 * math.pi * i / n), f + y, TZ + (TR + .1 - (.12 if k % 2 else 0)) * math.sin(2 * math.pi * i / n)) for i in range(n)] for k, y in enumerate((0, .25, .5, .8, 1.1, 1.5, 1.9, 2.8))]); b.use('schatz').quads(G, [['#e08a18', '#ffbe3c'][k % 2] for k in range(n)], None, False, True)
    # Rückwand aus Schließfächern, die von innen leuchten
    b.use('schatz').face([(TX + TR * 1.05 * math.cos(2 * math.pi * i / n), f + 2.8, TZ + TR * 1.05 * math.sin(2 * math.pi * i / n)) for i in range(n)], '#7a3c08')
    for i in range(-4, 5):
        for k in range(-4, 5):
            x, zz = i * .46, k * .44
            if math.hypot(abs(x) + .2, abs(zz) + .2) < TR * 1.04: q = .75 + .25 * ((i * 7 + k * 3) % 4) / 3; b.use('schatz').box((TX + x, f + 2.72, TZ + zz - .2), (.41, .1, .39), np.array(hexc('#ffb52e')) * q, .03, 'hlru'); b.face([(TX + x - .05, f + 2.66, TZ + zz - .05), (TX + x + .05, f + 2.66, TZ + zz - .05), (TX + x, f + 2.66, TZ + zz + .05)], '#8a4a08')
    r = random.Random(4); b.use('schatz')
    for zz, m in ((0, 5), (1, 4), (2, 3), (3, 2)):
        for i in range(m):
            for g in (-1, 1): b.box((TX + g * 1.05 + (i - (m - 1) / 2) * .27, f + 1.5, TZ - 1.72 + zz * .15), (.25, .62, .14), ('#ffc13a', '#ffd35a')[(i + zz) % 2], .035, 'u')
    for i in range(38): q = r.random() ** .7; a = r.uniform(0, 6.28); x, y = q * 1.25 * math.cos(a), q * .6 * math.sin(a); b.dreh([(.17, 0), (.17, .045), (0, .045)], ('#ffd35a', '#ffc13a', '#ffe08a')[i % 3], 8, c=(TX + x, f + .85 + y, TZ - 1.85 + (1 - q) * 1.15 + r.random() * .06), rx=r.uniform(-35, 35), ry=r.uniform(-35, 35))
    # Scharnierblock links
    for zz in (-.75, .75): b.use('metall').box((TX - TR - .42, f - .3, TZ + zz - .28), (.6, .5, .56), '#aebbc4', .07, 'h')
    # Säulenhalle
    for x in (-6.45, 6.45): b.use('glatt').box((x, f - .12, z0), (.7, .3, H), ST, .04, 'h')
    z = z0 + H; pf = [(-w / 2 - .1, 5.4), (-w / 2 - .1, f - 2.1), (w / 2 + .1, f - 2.1), (w / 2 + .1, 5.4)]
    b.use('glatt').box((0, 1.6, z), (w + .1, 11.6 - 1.9, .5), ST, weg='o'); b.zug([(0, 0), (.0, .3), (.06, .32), (.06, .62), (0, .64), (0, 1.1), (.12, 1.16), (.2, 1.3), (.42, 1.4), (.46, 1.6), (0, 1.62)], pf, ST, z=z, enden=False); b.face([(-w / 2, f - 2.1, z), (-w / 2, f + .1, z), (w / 2, f + .1, z), (w / 2, f - 2.1, z)], S2)
    b.use('gold').zug([(.07, .36), (.09, .38), (.09, .56), (.07, .58)], pf, GOLD, z=z, enden=False)
    for i in range(21): x = -w / 2 + .35 + i * (w - .7) / 20; b.use('glatt').box((x, f - 2.2, z + 1.12), (.22, .24, .16), ST, .02, 'ho'); (b.use('gold').dreh([(0, 0), (.15, 0), (.15, .04), (.11, .06), (0, .06)], GOLD, 12, c=(x, f - 2.1, z + .86), rx=90) if i % 2 == 0 else None)
    # Giebel mit Wappen
    zg = z + 1.62; gh = 2.7; b.use('glatt').platte([(-w / 2 - .2, zg), (w / 2 + .2, zg), (0, zg + gh)], f - 1.75, 5, S2)
    for g in (-1, 1):
        A, C = np.array([g * (w / 2 + .6), zg - .02]), np.array([0, zg + gh + .22]); q = norm((C - A)[::-1] * (1, -1)) * -g * -1; q = q if q[1] > 0 else -q
        for t0, t1, y, col, mm in ((0, .2, f - 2.55, ST, 'glatt'), (.2, .3, f - 2.68, GOLD, 'gold'), (.3, .44, f - 2.6, ST, 'glatt')):
            P = [A + q * t0, C + (0, t0 / max(q[1], .1)), C + (0, t1 / max(q[1], .1)), A + q * t1]; P = P if g < 0 else P[::-1]; b.use(mm).face([(x, y, zz) for x, zz in P], col); o = (A + q * t1, C + (0, t1 / max(q[1], .1))); o = o if g < 0 else o[::-1]; b.face([(o[0][0], y, o[0][1]), (o[1][0], y, o[1][1]), (o[1][0], 5.2, o[1][1]), (o[0][0], 5.2, o[0][1])], col if t1 < .4 else '#2fa58c')
    b.use('gold').dreh([(0, 0), (1.05, 0), (1.05, .12), (.9, .2), (.86, .12), (0, .12)], GOLD, 32, c=(0, f - 1.75, zg + 1.12), rx=90); b.use('lack')
    with b.an(0, f - 1.9, zg + 1.12): tempel(b, 1.25, '#0a6f5c', -.0)
    for g in (-1, 1):
        for i in range(5): x = g * (1.7 + i * .62); hh = 1.25 - i * .2; b.use('gold').rohr([(g * 1.25 + i * g * .5, f - 1.85, zg + .25), (x, f - 1.85, zg + .25 + hh * .5), (x + g * .28, f - 1.85, zg + .3 + hh * .35)], [.07, .05, .02], GOLD, 5)
    for x, zz in ((0, zg + gh + .75), (-w / 2 - .3, zg + .55), (w / 2 + .3, zg + .55)): b.use('gold').dreh([(.2, -.3), (.26, -.1), (.12, 0), (.3, .25), (.34, .45), (.12, .7), (0, 1.05)], GOLD, 12, 50, c=(x, f - 2.2, zz))
    # Tambour und goldene Kuppel
    b.use('glatt').box((0, 2.2, zg), (7.4, 6, 2.2), S2, .05, 'u'); zt = zg + 2.2
    with b.an(0, 2.2, 0):
        b.use('glatt').dreh([(3.1, zt), (3.1, zt + .3), (2.75, zt + .35), (2.75, zt + 2.2), (3.05, zt + 2.35), (3.2, zt + 2.6), (2.9, zt + 2.65)], ST, 32, 20)
        def feld(i): b.glas(.62, 1.4, HALLE, y=-.03, z=zt + .55); b.use('gold').box((.0, -.02, zt + .43), (.8, .1, .1), GOLD, .02, 'h'); b.use('glatt').dreh([(.12, zt + .35), (.1, zt + 2.2)], '#fffaf0', 8, c=(.54, -.1, 0))
        ring(b, 2.74, 16, feld, 0, 360)
        K = [(2.85 * math.cos(math.pi / 2 * i / 9), zt + 2.6 + 3.0 * math.sin(math.pi / 2 * i / 9)) for i in range(9)] + [(.5, zt + 5.58)]; b.use('gold').dreh(K, '#ffb92e', 32, 60)
        for i in range(16): a = 2 * math.pi * i / 16; b.rohr([(r_ * 1.01 * math.cos(a), r_ * 1.01 * math.sin(a), zz) for r_, zz in K], .06, '#ffe08a', 4, kappe=False)
        b.use('glatt').dreh([(.7, zt + 5.5), (.7, zt + 5.65), (.5, zt + 5.7)], ST, 12); b.use('immer').dreh([(.42, zt + 5.7), (.42, zt + 6.5)], '#ffe6a6', 8, 5); ring(b, .5, 8, lambda i: b.use('gold').box((0, 0, zt + 5.68), (.09, .09, .85), GOLD, weg='ou')); b.use('gold').dreh([(.66, zt + 6.5), (.6, zt + 6.62), (.3, zt + 7.0), (.08, zt + 7.3), (.06, zt + 8.1), (0, zt + 8.2)], GOLD, 12, 40)
    # Fahnen auf den Ecken
    for g in (-1, 1):
        x = g * 5.6; b.use('gold').rohr([(x, -.2, zg), (x, -.2, zg + 4.6)], .06, GOLD, 6); b.kugel((x, -.2, zg + 4.65), .13, GOLD, 8); q = 7
        for i in range(q): x0, x1 = x + .06 + i * .32, x + .06 + (i + 1) * .32; X = [(i / q, 0, 1, .75), ((i + 1) / q, 0, 1, .75)]; P = [(x0, -.2, zg + 3.1), (x1, -.2, zg + 3.1), (x1, -.2, zg + 4.5), (x0, -.2, zg + 4.5)]; X = [X[0], X[1], X[1], X[0]]; b.face(P, 'A1', X=X); b.face(P[::-1], 'A1', X=X[::-1])
@neu(False, boden=False)
def tresortuer(b):  # Drehpunkt links an der Angel, Mitte bei x = 2.3
    x = 2.3; r = TR; S1, S2_, S3 = '#dbe4ea', '#a9b7c1', '#7d8c98'
    b.use('metall').dreh([(r * .8, -.5), (r * .9, -.48), (r * .9, -.2), (r, -.15), (r, .12), (r * .97, .2), (r * .86, .24), (r * .84, .18), (r * .7, .18)], [S2_, S2_, S3, S1, S1, S1, S3, S2_], 48, 25, c=(x, 0, 0), rx=90); b.face([(x + r * .8 * math.cos(2 * math.pi * i / 32), .5, -r * .8 * math.sin(2 * math.pi * i / 32)) for i in range(32)][::-1], S2_)
    b.dreh([(r * .7, .18), (r * .69, .1), (0, .1)], '#33434f', 40, 20, c=(x, 0, 0), rx=90)
    b.use('gold').dreh([(r * .78, .16), (r * .78, .25), (r * .74, .29), (r * .7, .25), (r * .7, .16)], GOLD, 48, 50, c=(x, 0, 0), rx=90)
    for i in range(24): a = 2 * math.pi * i / 24; b.use('gold').kugel((x + r * .92 * math.cos(a), -.22, r * .92 * math.sin(a)), .062, GOLD, 6)
    # Riegel: Stangen mit Führungen, außen stehen die Bolzen über
    for i in range(8):
        with b.an(x, 0, 0, ry=i * 45 + 22.5): b.use('metall').box((0, -.17, .62), (.15, .12, .82), S1, .035); b.box((0, -.17, .9), (.3, .17, .14), S3, .03); b.box((0, -.17, 1.18), (.3, .17, .14), S3, .03); b.use('gold').kugel((0, -.24, 1.04), .055, GOLD, 6); b.use('metall').dreh([(.09, r - .12), (.09, r + .07), (.06, r + .1), (0, r + .1)], S1, 8, c=(0, .32, 0))
    # Zahnräder
    def zahnrad(cx, cz, q, n, y, col, m='gold'):
        P = []
        for i in range(n): a = 2 * math.pi * i / n; e = math.pi / n; P += [(cx + q * math.cos(a - e * .5), cz + q * math.sin(a - e * .5)), (cx + q * 1.17 * math.cos(a - e * .28), cz + q * 1.17 * math.sin(a - e * .28)), (cx + q * 1.17 * math.cos(a + e * .28), cz + q * 1.17 * math.sin(a + e * .28)), (cx + q * math.cos(a + e * .5), cz + q * math.sin(a + e * .5))]
        b.use(m).platte(P, y, y + .08, col); b.use('metall').dreh([(q * .72, 0), (q * .66, -.02), (q * .3, -.02), (q * .3, .05), (q * .16, .07), (0, .07)], S3, 14, c=(cx, y - .005, cz), rx=90)
    zahnrad(x, 0, .5, 18, -.2, '#e0a02a'); [zahnrad(x + .86 * math.cos(R(a)), .86 * math.sin(R(a)), .27, 11, -.17, c) for a, c in ((0, GOLD), (120, '#ffe08a'), (240, GOLD))]
    # Angel
    for zz in (-.75, .75): b.use('metall').dreh([(.17, zz - .34), (.2, zz - .3), (.2, zz + .3), (.17, zz + .34), (0, zz + .34)], S1, 14, 30); b.box((.35, -.02, zz - .2), (.8, .26, .4), S2_, .06)
    b.use('gold').dreh([(.1, -1.25), (.1, 1.25), (0, 1.32)], GOLD, 10)
@neu(False, boden=False)
def tresorrad(b):  # Handrad mit fünf Speichen, dreht sich um y
    b.use('gold').rohr([(.74 * math.cos(2 * math.pi * i / 30), 0, .74 * math.sin(2 * math.pi * i / 30)) for i in range(30)], .06, GOLD, 8, True)
    for i in range(5): a = 2 * math.pi * i / 5 + math.pi / 2; c, s = math.cos(a), math.sin(a); b.use('metall').rohr([(.1 * c, .05, .1 * s), (.74 * c, 0, .74 * s), (.93 * c, 0, .93 * s)], [.07, .05, .045], '#e3ebf0', 8); b.use('lack').kugel((.98 * c, 0, .98 * s), .1, '#12a585', 10)
    b.use('gold').dreh([(.25, -.12), (.25, .05), (.2, .1), (.08, .14), (0, .15)], GOLD, 20, 40, rx=90)
if __name__ == '__main__':
    import sys, stadt
    for n in list(NEU):
        if NEU[n][0].__module__ != '__main__': del NEU[n]
    stadt.bauen(sys.argv[1:])
