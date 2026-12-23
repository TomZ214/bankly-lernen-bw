"""Bauten für die Übergänge zwischen den Etappen und für die Ferne: Stollen, Schwellen, Talbrücke, Stadttor, Holzbrücke, Burg, Dorf, Viadukt.
Die Straße läuft nach +y, gesehen wird alles von vorn (−y). Siehe src/run-passage.js und src/run-horizon.js.
python3 reise.py baut reise.glb, mit Namen als Argumenten nur diese."""
from bau import *
from stadt import neu, NEU, fenster, blumen, balken, blatt, HELL, SAND, GOLD, EISEN, ROT, ROSA, GELB, GRUEN
NEU.clear()
GRAU, GRAU2, GRAU3 = '#b8aea0', '#9d9284', '#857a6d'
SAND1, SAND2, SAND3 = '#e8cfa4', '#d3b483', '#b5925f'
HOLZ, HOLZ2, HOLZ3 = '#8a5a36', '#6e4427', '#a87146'
def bogen(w, bein, stich, n=20):
    """Umriss einer Öffnung von rechts unten über den Scheitel nach links unten"""
    return [(w, 0), (w, bein * .5)] + [(w * math.cos(math.pi * i / n), bein + stich * math.sin(math.pi * i / n)) for i in range(n + 1)] + [(-w, bein * .5), (-w, 0)]
def stamm(b, a, e, r, col, n=9):
    """Rundholz mit hellen Schnittflächen"""
    a, e = np.array(a, float), np.array(e, float); m = (a + e) / 2; q = b.rnd
    b.use('holz').rohr([a, a + (m - a) * .6, m + [q.uniform(-.03, .03) for _ in range(3)], e], [r * 1.05, r, r * .96, r * .92], col, n, kappe=False); t = norm(e - a)
    u = norm(np.cross(t, (0, 0, 1) if abs(t[2]) < .9 else (1, 0, 0))); v = np.cross(t, u)
    for p, s, k in ((a, -1, 1.05), (e, 1, .92)): P = [p + (u * math.cos(2 * math.pi * i / n) + v * math.sin(2 * math.pi * i / n)) * r * k for i in range(n)]; b.use('glatt').face(P if s > 0 else P[::-1], '#d8a870')
def laterne(b, art='immer', k=1.0, glas='#ffb347'):
    """Hängende Laterne, Aufhängung im Ursprung"""
    with b.an(k=k):
        b.use('eisen').rohr([(0, 0, 0), (0, 0, -.2)], .018, EISEN, 5); b.dreh([(.02, -.16), (.2, -.3), (.22, -.34), (.17, -.34)], '#2c3943', 6, 10)
        b.use(art).dreh([(.13, -.72), (.165, -.35)], glas, 6, 5); b.use('eisen')
        for i in range(6): a = math.pi / 3 * i + math.pi / 6; b.rohr([(.17 * math.cos(a), .17 * math.sin(a), -.34), (.135 * math.cos(a), .135 * math.sin(a), -.73)], .014, '#2c3943', 4, kappe=False)
        b.dreh([(0, -.8), (.15, -.76), (.16, -.71), (.12, -.7)], '#2c3943', 6, 10)

# ---------- Mauerbögen aus einzelnen Quadern ----------
STEINE = ('#dfbb90', '#d3a880', '#e6c9a2', '#cda07c', '#d9b189')  # Buntsandstein
def bogenpunkte(w, stich, bein, n, mitte):
    """n + 1 Punkte einer halben Ellipse von rechts nach links, gleich lange Steine, der mittlere ist "mitte" breit"""
    t = np.linspace(0, math.pi, 2000); x, z = w * np.cos(t), bein + stich * np.sin(t); l = np.r_[0, np.cumsum(np.hypot(np.diff(x), np.diff(z)))]
    k = (l[-1] - mitte) / (n - 1) if n % 2 else l[-1] / n; q = [i * k for i in range((n + 1) // 2)]; q += [l[-1] - v for v in q[::-1]] if n % 2 else [i * k for i in range((n + 1) // 2, n + 1)]
    return [np.array((np.interp(v, l, x), np.interp(v, l, z))) for v in q]
def aus(p, w, stich, bein):  # Richtung aus dem Bogen heraus
    return norm((p[0] / w ** 2, (p[1] - bein) / stich ** 2)) if p[1] > bein + 1e-6 else np.array((math.copysign(1, p[0]), 0))
def keilstein(b, P, y0, col, f=.05, wulst=.03, tief=(.0, .0, .0, .0), g=.008):
    """Behauener Stein, P = Umriss in x/z gegen den Uhrzeiger von vorn gesehen, y0 = Vorderseite, tief = wie weit jede Seite nach hinten reicht (None fehlt)"""
    def enger(Q, d):
        n = len(Q); r = [norm((-(Q[(i + 1) % n] - Q[i])[1], (Q[(i + 1) % n] - Q[i])[0])) for i in range(n)]
        return [Q[i] + (r[i - 1] + r[i]) * d / (1 + r[i - 1] @ r[i]) for i in range(n)]
    P = [np.array(p, float) for p in P]; o = enger(P, g); I = enger(o, f); J = enger(I, min(.13, .3 * min(np.linalg.norm(I[i] - I[i - 1]) for i in range(len(I))))) if wulst else I; col = np.array(hexc(col)) if isinstance(col, str) else np.asarray(col)
    V = lambda q, y: (q[0], y, q[1]); n = len(P); v = np.array((0, -1., 0)); m = sum(I) / n; schr = [norm(v + .55 * np.array((*norm(q - m), 0))[[0, 2, 1]]) for q in I]
    b.face([V(q, y0 - wulst) for q in J], col)
    for i in range(n):
        k = (i + 1) % n; b.face([V(o[i], y0 + f), V(o[k], y0 + f), V(I[k], y0), V(I[i], y0)], np.minimum(col * 1.07, 1))
        if wulst: b.face([V(I[i], y0), V(I[k], y0), V(J[k], y0 - wulst), V(J[i], y0 - wulst)], col, [schr[i], schr[k], v, v])
        if tief[i] is not None: b.face([V(o[i], y0 + f), V(o[i], tief[i]), V(o[k], tief[i]), V(o[k], y0 + f)], col)
def ranke(b, weg, n, r, farben=('#3d6630', '#4f7a34', '#5d8839', '#6f9a42', '#8aae4c')):
    """Efeu: n Blätter dicht an einem Trieb entlang, abwechselnd links und rechts, r = Größe am Anfang und an der Spitze"""
    W = np.array(weg, float); q = b.rnd; b.use('blatt')
    for i in range(n):
        t = i / max(1, n - 1) * (len(W) - 1); k = min(int(t), len(W) - 2); g = 1 - 2 * (i % 2); s = (r[0] + (r[1] - r[0]) * i / n) * q.uniform(.85, 1.2)
        blatt(b, W[k] + (W[k + 1] - W[k]) * (t - k) + (g * s * q.uniform(.45, 1.0), -q.uniform(.01, .07), q.uniform(-.04, .04)), (g * .35 + q.uniform(-.2, .2), -1, .4), s, farben[q.randrange(5)], 180 + g * q.uniform(15, 65))
def leiste(b, weg, profil, farben):
    """Zieht ein Profil [(nach außen, y)] an einem Weg in x/z entlang, außen liegt rechts vom Weg. Jedes Stück ist ein eigener Stein."""
    W = [np.array(p, float) for p in weg]; n = len(W); r = [norm(((q - p)[1], -(q - p)[0])) for p, q in zip(W, W[1:])]
    G = [[(*(W[i] + (r[max(i - 1, 0)] + r[min(i, n - 2)]) * d / (1 + r[max(i - 1, 0)] @ r[min(i, n - 2)])), y) for d, y in profil] for i in range(n)]
    for i in range(n - 1):
        for j in range(len(profil) - 1): b.face([(q[0], q[2], q[1]) for q in (G[i][j], G[i][j + 1], G[i + 1][j + 1], G[i + 1][j])], farben[i % len(farben)])
    for k in (0, -1): b.face([(q[0], q[2], q[1]) for q in (G[k] if k else G[k][::-1])], farben[k])

# ---------- Tunnel ----------
TUNNEL = 5.95, 4.3, 3.0  # halbe Breite, Stich und Höhe der Beine
def gemauert(b, farbe, reihen=(((.565, 1.47), 16), ((1.485, 2.4), 15))):
    """Die ersten 2,4 m des Stollens: Reihen von Steinen in Mörtel, der auch hinter den Fugen des Portals liegt"""
    w, stich, bein = TUNNEL; FUGE = '#6d5847'; P = bogenpunkte(w, stich, bein, 17, 1.4); raus = lambda p, d: p + aus(p, w, stich, bein) * d
    K = [np.array((w, 0.)), *P, np.array((-w, 0.))]; V = lambda q, y: (q[0], y, q[1])
    for p, q in zip(K, K[1:]):
        b.face([V(raus(p, .09), -.27), V(raus(p, .8), -.27), V(raus(q, .8), -.27), V(raus(q, .09), -.27)], FUGE); b.face([V(raus(p, .09), -.27), V(raus(q, .09), -.27), V(raus(q, .09), 2.4), V(raus(p, .09), 2.4)], FUGE)
        b.face([V(raus(p, .03), 2.4), V(raus(q, .03), 2.4), V(raus(q, .6), 2.4), V(raus(p, .6), 2.4)], '#a98768')
    for (y0, y1), n in reihen:
        L = bogenpunkte(w, stich, bein, n, 1.0); L = [np.array((w, z)) for z in (0, 1.0, 2.0)] + L + [np.array((-w, z)) for z in (2.0, 1.0, 0)]
        for i, (p, q) in enumerate(zip(L, L[1:])): d = norm(q - p) * .012; b.face([V(raus(p, .03) + d, y0), V(raus(q, .03) - d, y0), V(raus(q, .03) - d, y1), V(raus(p, .03) + d, y1)], farbe(i) * .86)
@neu(False, weite=1.6)
def portal(b):  # Mauer aus Buntsandstein mit einem Bogen aus Keilsteinen, im Schlussstein Schlägel und Eisen
    r = random.Random(4); w, stich, bein = TUNNEL; MAUER = '#ecd0aa'
    P = bogenpunkte(w, stich, bein, 17, 1.4); raus = lambda p, d: p + aus(p, w, stich, bein) * d
    farbe = lambda i: np.array(hexc(STEINE[(i * 3 + r.randrange(2)) % 5])) * r.uniform(.94, 1.05)
    b.use('stein')
    for i in range(17):  # Keilsteine, abwechselnd lang und kurz
        mitte = i == 8; t = 1.62 if mitte else (1.3 if i % 2 else 1.02) + r.uniform(-.03, .03); y0 = -.62 if mitte else -.42 + r.uniform(-.025, .025)
        a, c = P[i], P[i + 1]; A, C = raus(a, t), raus(c, t)
        if mitte: d = norm(A - C) * .1; A, C = A + d, C - d  # nach oben breiter
        keilstein(b, [a, A, C, c], y0, farbe(i), .055 if mitte else .045, 0 if mitte else .035, (-.25, -.1, -.25, .55))
    for g in (-1, 1):  # Gewände und Kämpfer
        for i, (z0, z1, t, y0, u) in enumerate(((0, .92, 1.42, -.52, .04), (.92, 1.8, 1.05, -.42, .035), (1.8, 2.66, 1.32, -.42, .035), (2.66, 3.0, 1.42, -.54, 0))):
            Q = [(w, z0), (w + t, z0), (w + t, z1), (w, z1)]; Q = Q if g > 0 else [(-x, z) for x, z in Q[::-1]]; keilstein(b, Q, y0, farbe(i + 5 * (g > 0)), .05, u, (-.1, -.1, -.1, .55) if g > 0 else (-.1, .55, -.1, -.1))
    gemauert(b, farbe)
    # Mauer bis zu einem flachen Bogen mit Deckplatten
    V = lambda q, y: (q[0], y, q[1]); R0, X = 9.5, 7.3; oben = lambda p: p / np.linalg.norm(p) * R0 if abs(p[0]) / np.linalg.norm(p) * R0 <= X else np.array((math.copysign(X, p[0]), abs(p[1] / p[0]) * X)); ecke = math.sqrt(R0 ** 2 - X ** 2)
    b.use('quader'); M = [[raus(p, .75) + (oben(raus(p, .75)) - raus(p, .75)) * v for v in (0, .3, .6, 1)] for p in (np.array((w, 0.)), *P, np.array((-w, 0.)))]  # in Streifen, sonst läge überall der Schatten der Ränder
    for p, q in zip(M, M[1:]):
        for i in range(3):
            F = [p[i], p[i + 1]]
            for g in (1, -1):
                if i == 2 and (p[3][0] == g * X) != (q[3][0] == g * X): F.append(np.array((g * X, ecke)))
            b.face([V(v, -.15) for v in (*F, q[i + 1], q[i])], MAUER)
    phi = math.acos(X / R0); D = [(X + .35, ecke)] + [(R0 * math.cos(phi + (math.pi - 2 * phi) * i / 12), R0 * math.sin(phi + (math.pi - 2 * phi) * i / 12)) for i in range(13)] + [(-X - .35, ecke)]
    b.use('stein'); leiste(b, D, [(-.34, -.15), (-.3, -.3), (-.12, -.34), (-.06, -.46), (.12, -.46), (.18, -.4), (.18, .5)], [np.array(hexc(c)) * k for c, k in zip(STEINE * 3, (1, .96, 1.03, 1.05, .98) * 3)])
    # Schlägel und Eisen
    z = float(P[8][1]) + .7; b.use('gold')
    for s in (-1, 1):
        with b.an(0, -.69, z, ry=s * 45): b.box((0, 0, -.62), (.1, .09, 1.1), GOLD, .025); b.box((0, -.02, .33), (.5, .16, .21), GOLD, .035) if s > 0 else b.platte([(-.28, .34), (.06, .34), (.36, .44), (.06, .54), (-.28, .54)], -.1, .07, GOLD, True)
    for g in (-1, 1):  # Pfeiler mit Sockel und Kugel, Radabweiser
        b.use('stein').box((g * 8.35, -.05, 0), (2.85, 1.3, .7), STEINE[1], .07, 'uh'); b.use('quader').box((g * 8.35, 0, .7), (2.5, 1.0, 4.75), MAUER, .05, 'uho')
        b.use('stein').box((g * 8.35, -.03, 5.45), (2.66, 1.14, .16), STEINE[3], .04, 'hu'); b.box((g * 8.35, -.05, 5.61), (2.95, 1.36, .24), STEINE[2], .07, 'h'); b.box((g * 8.35, -.05, 5.85), (1.5, .95, .2), STEINE[1], .05, 'hu')
        b.dreh([(.3, 6.05), (.24, 6.15), (.46, 6.42), (.46, 6.66), (.26, 6.92), (0, 7.0)], STEINE[0], 12, 60, c=(g * 8.35, -.1, 0)); b.dreh([(.34, 0), (.3, .45), (.16, .68), (0, .72)], STEINE[3], 9, 60, c=(g * 6.95, -.75, 0))
        for x, lang in ((7.5, 2.2), (8.1, 3.1), (8.45, 5.0), (8.75, 4.2), (9.0, 5.6), (9.25, 5.1), (9.5, 4.4)): ranke(b, [(g * (x + .16 * math.sin(k * 1.3 + x)), -.55, lang * k / 6) for k in range(7)], int(lang * 9), (.2, .11))
        for a, lang in ((.72, .9), (.77, 1.6), (.82, 1.2), (.87, 2.0), (.92, 1.4), (.98, .9), (1.12, .7), (1.17, 1.3), (1.22, .6)): x, z = R0 * math.cos(a), R0 * math.sin(a); ranke(b, [(g * x, .1, z + .2), (g * x, -.49, z + .12)] + [(g * (x + .1 * math.sin(k * 1.9 + a * 9)), -.49 + min(k, 2) * .12, z - lang * k / 5) for k in range(1, 6)], int(5 + lang * 11), (.19, .09))
        with b.an(g * 6.95, -.95, 4.25): b.use('eisen').rohr([(0, .5, .12), (0, 0, .12), (0, 0, 0)], .035, EISEN, 5); laterne(b, k=1.35)
@neu(False, weite=1)
def laibung(b):  # Ende des Tunnels: niemand sieht es von außen, also nur das Mauerwerk innen
    r = random.Random(5); b.use('stein'); gemauert(b, lambda i: np.array(hexc(STEINE[(i * 3 + r.randrange(2)) % 5])) * r.uniform(.94, 1.05), (((-.27, .55), 17), ((.565, 1.47), 16), ((1.485, 2.4), 15)))
@neu(False, weite=1)
def schwelle(b):  # Steinreihe quer über Fahrbahn und Gehwege: dort stoßen zwei Beläge aneinander, Schienen enden darin
    r = random.Random(6)
    for x0, x1, z, n in ((-3.69, 3.69, .035, 8), (3.72, 5.9, .205, 2), (-5.9, -3.72, .205, 2)):
        l = (x1 - x0) / n; b.use('stein').box(((x0 + x1) / 2, 0, z - .2), (x1 - x0, .58, .17), '#4d4438', 0, 'ulr')
        for i in range(n): b.box((x0 + l * (i + .5), 0, z - .16), (l - .014, .6, .16 + r.uniform(-.004, .004)), np.array(hexc(('#a89c8a', '#968a7a', '#b5a996')[r.randrange(3)])) * r.uniform(.94, 1.06), .022, 'u')
@neu(False, weite=1)
def balkenschwelle(b):  # Ende der Holzbrücke: ein Balken mit eisernen Kanten
    b.use('holz').box((0, 0, -.13), (7.38, .44, .165), HOLZ2, .015, 'u'); b.use('eisen')
    for y in (-.24, .24): b.box((0, y, -.13), (7.38, .07, .17), '#59626a', .012, 'u')
    for i in range(9): b.dreh([(.035, 0), (.03, .012), (0, .016)], '#6b757d', 6, 60, c=(-3.4 + i * .85, 0, .035))
@neu(False, weite=1.6)
def stollen(b):  # Türstock aus Rundholz, links hängt eine Grubenlampe
    r = b.rnd
    for g in (-1, 1):
        stamm(b, (g * 5.62, 0, 0), (g * 5.2, 0, 5.75), .235, HOLZ if g > 0 else '#7f5231'); stamm(b, (g * 5.32, .02, 4.3), (g * 4.05, .02, 5.72), .13, HOLZ3, 7)
        b.use('stein').box((g * 5.62, 0, 0), (.75, .75, .3), GRAU2, .08, 'u'); b.use('eisen').dreh([(.262, 5.05), (.262, 5.25)], '#4b4f52', 10, c=(g * 5.235, 0, 0))
        # Bretter von Türstock zu Türstock halten das Gestein.
        for i in range(4): b.use('holz').box((g * (.55 + i * 1.25) + r.uniform(-.2, .2), 2.5, 6.26 + r.uniform(0, .05)), (r.uniform(.3, .46), 5.3, .09), (HOLZ, HOLZ2, HOLZ3)[r.randrange(3)], .015)
    stamm(b, (-5.95, 0, 5.98), (5.95, 0, 5.98), .27, '#94623a', 10)
    b.use('eisen').rohr([(-5.2, -.24, 3.75), (-4.75, -.3, 3.9), (-4.55, -.3, 3.78)], .035, EISEN, 5)
    with b.an(-4.55, -.3, 3.78): laterne(b, k=1.25)
@neu(False, weite=.8, kraft=.4)
def kristall(b):
    r = random.Random(11); b.use('lack')
    for i in range(9):
        a = i * 2.4; k = 1 if i == 0 else r.uniform(.35, .8); n = norm((math.cos(a) * (.0 if i == 0 else r.uniform(.35, .9)), math.sin(a) * (.0 if i == 0 else r.uniform(.35, .9)), 1)); u = norm(np.cross(n, (0, 1, 0))); v = np.cross(n, u); w = .19 * k ** .7; h = 1.25 * k; o = np.array((math.cos(a), math.sin(a), 0)) * (0 if i == 0 else .22)
        R0 = [o + (u * math.cos(math.pi / 3 * j) + v * math.sin(math.pi / 3 * j)) * w * .8 - n * .15 for j in range(6)]; R1 = [o + (u * math.cos(math.pi / 3 * j) + v * math.sin(math.pi / 3 * j)) * w + n * h * .74 for j in range(6)]; top = o + n * h + u * w * r.uniform(-.4, .4)
        for j in range(6): e = (j + 1) % 6; c = np.array((1, 1, 1)) * (.72 + .28 * ((j * 5 + i) % 3) / 2); b.face([R0[j], R0[e], R1[e], R1[j]], c * .85); b.face([R1[j], R1[e], top], c)

# ---------- Talbrücke, ein Feld von 12 m ----------
TIEF = -34
@neu(False, boden=False, weite=2.6)
def bruecke(b):
    A = 4.95; za = -8.2; r = 4.65; n = 12; oben = -.35; L = [(r * math.cos(math.pi * i / n), za + 6.2 * math.sin(math.pi * i / n)) for i in range(n + 1)]
    for g in (-1, 1):
        b.use('quader')
        for (y0, z0), (y1, z1) in zip(L, L[1:]):
            P = [(g * A, y0, z0), (g * A, y0, oben), (g * A, y1, oben), (g * A, y1, z1)]; b.face(P if g < 0 else P[::-1], SAND1)
        for s in (-1, 1): P = [(g * A, s * r, za), (g * A, s * 6, za), (g * A, s * 6, oben), (g * A, s * r, oben)]; b.face(P if (s * g > 0) else P[::-1], SAND1)
        b.use('stein')  # Keilsteine
        for i in range(n):
            (y0, z0), (y1, z1) = L[i], L[i + 1]; k = 1.13 if i % 2 else 1.09; q0, q1 = (y0 * k, za + (z0 - za) * k), (y1 * k, za + (z1 - za) * k); X = g * (A + .12); P = [(X, y0, z0), (X, *q0), (X, *q1), (X, y1, z1)]; c = (SAND2, '#e2c594')[i % 2]; b.face(P if g < 0 else P[::-1], c)
            Q = [(X, *q0), (g * A, *q0), (g * A, *q1), (X, *q1)]; b.face(Q if g < 0 else Q[::-1], c)
        b.zug([(0, -.5), (.12, -.45), (.12, -.2), (.34, -.05), (.34, .12), (.0, .18)], [(g * A, -6 * g * -1), (g * A, 6 * g * -1)][::1] if g > 0 else [(g * A, 6), (g * A, -6)], SAND2, z=-.12, enden=False) if False else None
        b.use('stein').box((g * (A + .1), 0, -.55), (.42, 12, .2), SAND2, .05); b.box((g * (A + .17), 0, -.35), (.62, 12, .3), '#e6cfa6', .06)
        for i in range(12): b.box((g * (A + .2), -5.5 + i, -.8), (.4, .34, .27), SAND3, .05, 'o')
        # Gehsteig und Brüstung mit Durchbrüchen
        b.use('stein').box((g * 4.2, 0, -.2), (1.0, 12, .38), '#cdbb9c', .05, 'u'); b.use('stein').box((g * 4.98, 0, -.05), (.42, 12, .42), SAND2, .05, 'u')
        for i in range(16): b.use('stein').dreh([(.1, .36), (.075, .42), (.12, .62), (.06, .84), (.1, .92)], '#efdcb8', 8, 50, c=(g * 4.98, -5.62 + i * .75, 0)) if i % 8 else None
        b.box((g * 4.98, 0, .9), (.46, 12, .17), '#efdcb8', .05)
        b.box((g * 4.98, -6 + .0, -.1), (.6, .62, 1.22), SAND1, .06, 'u'); b.box((g * 4.98, -6, 1.1), (.74, .76, .14), '#efdcb8', .05)
        # Pfeiler mit Vorlage
        b.use('quader'); w0, w1 = 1.35, 2.1
        for s in (0,): P = [(g * A, -w0, za), (g * A, w0, za), (g * (A + .9), w1, TIEF), (g * (A + .9), -w1, TIEF)]; P = [(x, y - 6, z) for x, y, z in P]; b.face(P if g < 0 else P[::-1], SAND1)
        b.box((g * (A + .3), -6, za - .1), (.75, 3.0, .45), SAND2, .06)
        b.use('quader').box((g * (A + .12), -6, za + .35), (.5, 1.1, 7.3), SAND1, .05, 'ou')
    b.use('quader')
    for (y0, z0), (y1, z1) in zip(L, L[1:]): b.face([(-A, y1, z1), (-A, y0, z0), (A, y0, z0), (A, y1, z1)], SAND3)
    for s in (-1, 1): P = [(-A, -6 + s * 1.35, za), (A, -6 + s * 1.35, za), (A + .9, -6 + s * 2.1, TIEF), (-A - .9, -6 + s * 2.1, TIEF)]; b.face(P if s > 0 else P[::-1], '#c9a878')
@neu(False, boden=False, weite=2.4)
def brueckenturm(b):  # steht an beiden Enden, x = Mitte des Pfeilers, Fahne zur Straße
    b.use('quader').box((0, 0, -8), (2.6, 2.6, 14.4), SAND1, .05, 'u'); b.use('stein').box((0, 0, 1.0), (2.9, 2.9, .35), SAND2, .07); b.box((0, 0, 6.3), (3.1, 3.1, .3), SAND2, .06); b.box((0, 0, 6.6), (3.4, 3.4, .25), '#efdcb8', .06)
    for i in range(4):
        with b.an(rz=i * 90):
            for x in (-1.2, 0, 1.2): b.use('stein').box((x, -1.45, 6.85), (.62, .35, .6), SAND1, .05, 'u')
            b.box((0, -1.42, 5.6), (2.6, .22, .24), SAND3, .04, 'h')
    b.use('kupfer').dreh([(1.35, 6.9), (1.3, 7.1), (.75, 8.6), (.3, 10.4), (.06, 11.4)], '#3f9c86', 4, 60); b.use('gold').kugel((0, 0, 11.55), .2, GOLD, 10); b.rohr([(0, 0, 11.6), (0, 0, 12.4)], .035, GOLD, 5)
    with b.an(0, -1.31, 3.0): b.use('stein').platte([(-.5, 0), (.5, 0), (.5, 1.3), (.35, 1.7), (0, 1.9), (-.35, 1.7), (-.5, 1.3)], -.08, 0, SAND3); b.glas(.62, 1.45, HALLE, y=-.1, z=.12, bogen=True)
    q = 8; b.use('gold').rohr([(-.75, -1.4, 5.5), (-.75, -2.0, 5.55), (.75, -2.0, 5.55), (.75, -1.4, 5.5)], .04, GOLD, 5)
@neu(False, weite=.5, boden=False)
def fahne(b):  # hängendes Banner, 1,3 m breit, 3 m lang
    q, w = 9, 5
    P = lambda i, j: (-.65 + 1.3 * j / w, 0, -3.0 * i / q - (.45 * (1 - abs(j / w * 2 - 1)) if i == q else 0)); X = lambda i: (i / q, 0, 1, .75)
    for i in range(q):
        for j in range(w):
            c = 'A1' if j in (0, w - 1) or i % 4 == 3 else '#ffe9b8'; f = [P(i + 1, j), P(i + 1, j + 1), P(i, j + 1), P(i, j)]
            for s in (0, 1): b.use('stoff').face(f if s == 0 else f[::-1], c, X=[(*((i + 1) / q if (k in (0, 1)) != bool(s) and True else i / q,), 0, 1 if c[0] == 'A' else 0, .75) for k in range(4)])
    b.use('gold').dreh([(.34, 0), (.34, .02), (.26, .03), (0, .03)], GOLD, 16, c=(0, -.03, -1.35), rx=90)

# ---------- Stadttor und gedeckte Holzbrücke ----------
def oeffnung(b, w, h, W, Z, y0, y1, col, leib, n=16):
    """Wand von −W bis W, 0 bis Z mit Rundbogen; Laibung bis y1"""
    bein = h - w; A = [(w, 0), (w, bein)] + [(w * math.cos(math.pi * i / n), bein + w * math.sin(math.pi * i / n)) for i in range(1, n)] + [(-w, bein), (-w, 0)]
    def rand(p):
        x, z = p
        if z <= bein: return (math.copysign(W, x), z)
        a = math.atan2(z - bein, x); c, s = math.cos(a), math.sin(a); t = min(W / max(abs(c), 1e-9), (Z - bein) / max(s, 1e-9)); return (c * t, bein + s * t)
    for p, q in zip(A, A[1:]):
        P, Q = rand(p), rand(q); V = [(p[0], y0, p[1]), (P[0], y0, P[1])]
        if abs(P[0]) == W and abs(Q[0]) < W and P[0] > 0: V.append((W, y0, Z))
        if abs(Q[0]) == W and abs(P[0]) < W and Q[0] < 0: V.append((-W, y0, Z))
        V += [(Q[0], y0, Q[1]), (q[0], y0, q[1])]; b.face(V, col)
        b.use('quader').face([(p[0], y0, p[1]), (q[0], y0, q[1]), (q[0], y1, q[1]), (p[0], y1, p[1])], leib)
    return A
def zinnen(b, x0, x1, y, z, col, tief=.6, w=.95):
    n = int((x1 - x0) / (w * 1.75)); s = (x1 - x0) / n
    for i in range(n): b.use('stein').box((x0 + s * (i + .5), y, z), (w, tief, .85), col, .05, 'u'); b.box((x0 + s * (i + .5), y, z + .85), (w + .16, tief + .16, .12), SAND3, .03)
@neu(False, weite=2.6)
def stadttor(b):  # Torturm mit Uhr und Mauer, Durchfahrt 9 m breit, Tiefe 0 bis 6
    W, w, h = 6.2, 4.75, 7.0; WA, ZI = '#f3dfb6', '#c8543a'
    for y0, y1, s in ((-.0, 3, 1),): b.use('quader'); oeffnung(b, w, h, W, 9.0, y0, 6, WA, SAND2)
    P = bogenpunkte(w, w, h - w, 17, 1.15); q = random.Random(9); b.use('stein')
    for i, (p0, p1) in enumerate(zip(P, P[1:])):  # Keilsteine, abwechselnd lang und kurz
        t = 1.02 if i == 8 else .78 if i % 2 else .6; keilstein(b, [p0, p0 + aus(p0, w, w, h - w) * t, p1 + aus(p1, w, w, h - w) * t, p1], -.2 if i == 8 else -.14 + q.uniform(-.012, .012), np.array(hexc((SAND2, '#e2c594', '#c9a878')[q.randrange(3)])) * q.uniform(.95, 1.04), .035, .025)
    for g in (-1, 1): Q = [(w, h - w - .32), (w + .9, h - w - .32), (w + .9, h - w), (w, h - w)]; keilstein(b, Q if g > 0 else [(-x, z) for x, z in Q[::-1]], -.2, SAND2, .04, 0)
    b.use('stein').box((0, .0, 9.0), (2 * W + .5, .5, .35), SAND2, .06, 'h'); b.box((0, .0, 13.6), (2 * W + .4, .5, .3), SAND2, .06, 'h')
    b.use('quader')
    for g in (-1, 1):
        for i in range(4): b.use('stein').box((g * (W - .35), -.08, .1 + i * 2.25), (.95, .5, .95), SAND2, .06, 'hu')
        with b.an(g * W, 0, 0, rz=90 * g, m='quader'): b.wand(*sorted((0, 6 * g)), 0, 15.4, [], WA)
    b.use('putz').wand(-W, W, 9.35, 15.4, [(-3.9, 10.3, 1.0, 1.9), (3.9, 10.3, 1.0, 1.9)], WA, .25)
    for x in (-3.9, 3.9):
        with b.an(x, 0, 10.3): fenster(b, 1.0, 1.9, HELL, .25, (1, 2), laden=ROT, sturz=None); blumen(b, 1.2)
    # Uhr
    b.use('gold').dreh([(1.72, 0), (1.72, .16), (1.5, .24), (1.46, .1)], GOLD, 36, c=(0, 0, 11.75), rx=90); b.use('lack').dreh([(1.5, .1), (0, .1)], '#1d3f8c', 36, c=(0, 0, 11.75), rx=90)
    for i in range(12): a = math.pi * i / 6; b.use('gold').box((1.2 * math.sin(a), -.13, 11.75 + 1.2 * math.cos(a) - .1), (.1, .06, .2 if i % 3 else .32), GOLD, 0, 'h')
    for a, l, t in ((-50, .75, .13), (60, 1.1, .09)):
        with b.an(0, -.16, 11.75, ry=a): b.use('gold').box((0, 0, -.15), (t, .05, l + .15), GOLD, .02)
    b.use('gold').kugel((0, -.18, 11.75), .13, GOLD, 8)
    # Wappen über dem Bogen
    b.use('gold').platte([(-.62, 8.75), (-.62, 7.75), (0, 7.1), (.62, 7.75), (.62, 8.75)], -.42, -.1, GOLD); b.use('lack').face([(-.5, -.44, 8.63), (-.5, -.44, 7.8), (0, -.44, 7.27), (0, -.44, 8.63)], '#1b1f26'); b.face([(0, -.44, 8.63), (0, -.44, 7.27), (.5, -.44, 7.8), (.5, -.44, 8.63)], '#fbf3e4')
    # Zinnenkranz auf Konsolen und Spitzdach
    for x in np.linspace(-W + .3, W - .3, 11): b.use('stein').box((x, -.2, 14.75), (.42, .75, .65), SAND2, .06, 'oh')
    b.use('quader').box((0, 3, 15.4), (2 * W + 1.1, 7.1, .5), SAND1, .05, 'u'); zinnen(b, -W - .5, W + .5, -.25, 15.9, WA)
    with b.an(0, 3, 0): b.use('putz').box((0, 0, 15.9), (9.0, 4.4, 1.8), WA, 0, 'uo'); b.use('ziegel'); Z = [(5.1, 2.8, 17.6), (4.2, 2.0, 19.2), (3.2, 1.2, 21.6), (2.4, .5, 24.2)]
    for (x0, y0, z0), (x1, y1, z1) in zip(Z, Z[1:]):
        for P in ([(-x0, 3 - y0, z0), (x0, 3 - y0, z0), (x1, 3 - y1, z1), (-x1, 3 - y1, z1)], [(x0, 3 - y0, z0), (x0, 3 + y0, z0), (x1, 3 + y1, z1), (x1, 3 - y1, z1)], [(-x0, 3 + y0, z0), (-x0, 3 - y0, z0), (-x1, 3 - y1, z1), (-x1, 3 + y1, z1)]):
            G = np.array(P); k = 3; b.quads(np.array([[G[0] + (G[3] - G[0]) * v + ((G[1] + (G[2] - G[1]) * v) - (G[0] + (G[3] - G[0]) * v)) * u for u in np.linspace(0, 1, k + 1)] for v in (0, 1)]), ZI)
    b.use('ziegel').rohr([(-2.5, 3, 24.25), (2.5, 3, 24.25)], .16, '#9c3f2c', 6)
    for g in (-1, 1): b.use('gold').kugel((g * 2.4, 3, 24.7), .22, GOLD, 8); b.rohr([(g * 2.4, 3, 24.7), (g * 2.4, 3, 26)], .04, GOLD, 5)
    # Stadtmauer mit Wehrgang
    for g in (-1, 1):
        x0, x1 = W, 30; m = (x0 + x1) / 2; b.use('quader').box((g * m, 1.2, 0), (x1 - x0, 1.6, 6.6), '#e3cba0', 0, 'uh'); b.use('stein').box((g * m, .55, 6.6), (x1 - x0, .7, .3), SAND2, .05)
        with b.an(g * m, 0, 0): zinnen(b, -(x1 - x0) / 2, (x1 - x0) / 2, .55, 6.9, WA)
        for i in range(7): b.use('quader').box((g * (x0 + 2 + i * 3.4), .3, 0), (.9, .5, 4.6 if i % 2 else 5.4), SAND2, .06, 'uh')
        for x, lang in ((.6, 5.4), (.95, 4.2), (1.25, 5.9), (1.6, 4.9), (1.95, 3.4), (2.4, 4.4), (2.9, 2.6), (3.5, 3.3), (4.2, 1.8), (4.9, 2.3)): ranke(b, [(g * (W + x + .16 * math.sin(k * 1.3 + x * 5)), .33, lang * k / 6) for k in range(7)], int(lang * 8), (.2, .11))
        with b.an(g * 5.45, -.9, 5.2): b.use('eisen').rohr([(0, .9, .15), (0, 0, .15), (0, 0, 0)], .035, EISEN, 5); laterne(b, 'lampe', 1.4, '#ffc56b')
    b.use('holz')  # Fallgatter
    for x in np.linspace(-3.6, 3.6, 9): zz = h - w + math.sqrt(max(0, w * w - x * x)); b.box((x, 1.2, zz - 1.15), (.16, .16, 1.3), HOLZ2, .02); b.use('eisen').dreh([(0, zz - 1.45), (.09, zz - 1.15)], EISEN, 4, 5, c=(x, 1.2, 0)); b.use('holz')
@neu(False, weite=1.8)
def bohlen(b):  # Belag für 6 m
    r = random.Random(8)
    for i in range(15):
        y = -2.8 + i * .4; c = np.array(hexc(('#b98a5c', '#a97c50', '#c59768')[r.randrange(3)])) * r.uniform(.9, 1.05); b.use('diele').box((0, y, -.2 + r.uniform(-.004, .004)), (7.4, .385, .2), c, .018, 'u')
    for x in (-1.15, 1.15):  # helle Einlagen zeigen die Spuren
        for y in (-1.5, 1.5): b.use('glatt').box((x, y, .0), (.11, 1.5, .012), '#f4ead2', 0, 'u')
    for g in (-1, 1): b.use('holz').box((g * 4.15, 0, -.25), (.95, 6, .42), HOLZ3, .04, 'u'); b.box((g * 4.75, 0, -.5), (.4, 6, .5), HOLZ2, .03)
@neu(False, weite=1.8)
def holzbruecke(b):  # ein Feld von 6 m, in der Mitte bei y = 0 ein Gebinde mit zwei Laternen
    r = random.Random(9)
    for g in (-1, 1):
        b.use('holz').box((g * 4.62, 0, 0), (.32, .32, 5.3), HOLZ2, .03, 'u'); b.box((g * 4.62, 3.0, 0), (.24, .24, 5.3), HOLZ2, .03, 'u'); b.box((g * 4.62, 0, 1.12), (.3, 6, .2), HOLZ, .03); b.box((g * 4.62, 0, 4.55), (.3, 6, .28), HOLZ, .03)
        for y0, y1 in ((-3, 0), (3, 0)):  # Streben
            L = math.hypot(3, 3.3); a = math.degrees(math.atan2(3.3, y1 - y0))
            with b.an(g * 4.62, (y0 + y1) / 2, 2.98, rx=math.degrees(math.atan2(3.3, y1 - y0))): b.box((0, 0, -.1), (.17, L * .96, .2), HOLZ, .02)
        for i in range(17): b.use('holzv').box((g * 4.85, -2.82 + i * .353, .1), (.06, .33, 1.02), ('#9a6238', '#8a5630', '#a56b3f')[r.randrange(3)], 0, 'u')
        with b.an(g * 4.62, 0, 4.0): b.use('holz').rohr([(0, 0, -.5), (-g * .75, 0, 1.0)], .1, HOLZ, 4)
        b.use('eisen').rohr([(g * 4.45, 0, 3.72), (g * 3.98, 0, 3.8), (g * 3.95, 0, 3.7)], .03, EISEN, 5)
        with b.an(g * 3.95, 0, 3.7): laterne(b, 'lack', 1.15, '#4a4034')
        # Dach: Sparren, Schalung innen, Schindeln außen
        P0, P1 = np.array((g * 5.7, 4.35)), np.array((0, 8.0)); d = P1 - P0
        for y in (-3 + .5, -1, 1, 2.5): b.use('holz'); L = np.linalg.norm(d); a = math.degrees(math.atan2(d[1], abs(d[0]))); m = (P0 + P1) / 2; 
        for y in (-2.25, -.75, .75, 2.25):
            with b.an(m[0], y, m[1] - .3, ry=g * a): b.box((0, 0, -.1), (L * .97, .15, .22), HOLZ2, .02)
        k = 4; G = [[(*(P0 + d * v), 0)] for v in (0, 1)]
        In = np.array([[(p[0], y, p[1] - .16) for y in (-3, 0, 3)] for p in [P0 + d * v for v in np.linspace(0, 1, k + 1)]]); Au = In + (0, 0, .22); b.use('holz').quads(In if g < 0 else In[:, ::-1], '#96683f'); b.use('schindel').quads(Au[:, ::-1] if g < 0 else Au, '#8d7564')
    b.use('holz').box((0, 0, 5.05), (9.6, .3, .34), HOLZ, .03); b.box((0, 0, 7.55), (.22, 6, .26), HOLZ2, .02)
    b.box((0, 0, 5.4), (.26, .26, 2.2), HOLZ2, .02); [b.rohr([(0, 0, 5.6), (g * 1.9, 0, 6.6)], .09, HOLZ, 4) for g in (-1, 1)]
    b.use('stein')
    for g in (-1, 1): b.box((g * 4.3, 0, -3.2), (1.5, 1.3, 2.8), GRAU2, .1, 'u')
@neu(False, boden=False, weite=.1)
def licht(b):  # brennendes Glas für eine Laterne der Holzbrücke
    with b.an(k=1.15): b.use('immer').dreh([(0, -.725), (.136, -.72), (.172, -.35), (0, -.345)], '#ffc268', 6, 5)
@neu(False, weite=1.6)
def brueckengiebel(b):  # Holzgiebel am Ende der Brücke, Schild ohne Schrift, Blumen
    for i in range(24):
        x = -4.6 + (i + .5) * 9.2 / 24; z = 8.0 - abs(x) * 3.65 / 5.7; b.use('holzv').box((x, 0, 5.2), (.37, .07, max(.05, z - 5.2 - .12)), ('#a56b3f', '#96603a', '#b17848')[i % 3], .012, 'u')
    for g in (-1, 1):
        b.use('holz').box((g * 4.62, 0, 0), (.44, .44, 5.2), HOLZ2, .04, 'u'); b.rohr([(g * 4.6, -.02, 3.9), (g * 3.2, -.02, 5.1)], .13, HOLZ, 4)
        with b.an(0, -.1, 8.12, ry=0):
            a = np.array((g * 5.85, 4.26 - 8.12)); d = -a; b.use('lack').face([(0, 0, -.32), (0, 0, 0), (a[0], 0, a[1]), (a[0], 0, a[1] - .32)] if g > 0 else [(a[0], 0, a[1] - .32), (a[0], 0, a[1]), (0, 0, 0), (0, 0, -.32)], ROT)
        b.use('blatt'); q = b.rnd
        for i in range(26): x = g * q.uniform(3.2, 4.9); blatt(b, (x, -.3 - q.uniform(0, .25), 1.15 + q.uniform(-.1, .35)), (q.uniform(-.5, .5), -1, .6), q.uniform(.1, .17), (GRUEN, '#7cc65a', ROT, ROSA)[i % 4], q.uniform(-60, 60))
        b.use('holz').box((g * 4.05, -.32, .95), (1.7, .36, .26), '#7d4a2c', .03)
    b.use('holz').box((0, 0, 5.0), (9.6, .4, .36), HOLZ2, .04)

# ---------- Ferne ----------
@neu(False, weite=6, strahlen=24)
def burg(b):  # Höhenburg mit Türmen, Mauern und Bergfried
    W1, D = '#efe3cc', '#46607c'
    def turm(x, y, r, h, d, z=0, n=10): b.use('stein').dreh([(r * 1.08, z), (r, z + h * .3), (r, z + h), (r * 1.18, z + h + .4), (r * 1.18, z + h + 1.0)], W1, n, 30, c=(x, y, 0)); b.use('schindel').dreh([(r * 1.35, z + h + .9), (r * .7, z + h + d * .5), (.05, z + h + d)], D, n, 60, c=(x, y, 0)); b.use('immer').box((x, y - r * 1.01, z + h * .72), (.5, .12, .9), '#ffc46a', weg='uh'); b.use('gold').rohr([(x, y, z + h + d), (x, y, z + h + d + 1.2)], .08, GOLD, 4)
    b.use('stein').box((0, 2, 0), (15, 7, 6.5), W1, 0, 'u'); b.use('schindel'); [b.face([(-7.9, 2 + g * 3.9, 6.3), (7.9, 2 + g * 3.9, 6.3), (7.0, 2, 10.6), (-7.0, 2, 10.6)][::-g], D) for g in (-1, 1)]; b.use('stein'); [b.face([(g * 7.5, 2 + g * -3.5, 6.4), (g * 7.5, 2 + g * 3.5, 6.4), (g * 7.0, 2, 10.5)][::-1 if False else 1], W1) for g in (-1, 1)]
    for i in range(6): b.use('immer').box((-6 + i * 2.4, -1.55, 3.6), (.62, .1, 1.3), '#ffc46a', weg='uh')
    turm(-9, 0, 2.2, 10, 6); turm(8.6, 0, 1.9, 8.2, 5.4); turm(3, 5.4, 2.6, 17, 7.5); turm(-3.4, 5, 1.3, 13, 5)
    for g in (-1, 1): b.use('stein').box((g * 13.5, 1, -.5), (9, 1.4, 4.2), '#dccfb4', 0, 'u'); [b.box((g * (9.7 + i * 1.5), .6, 3.7), (.8, .8, .8), '#dccfb4', 0, 'u') for i in range(6)]; turm(g * 18.2, 1, 1.5, 5.6, 3.6, -.5, 8)
@neu(False, weite=3, strahlen=20)
def dorf(b):  # Kirche und Häuser mit hellen Fenstern
    r = random.Random(21)
    def haus(x, y, w, d, h, c, dach):
        b.use('putz').box((x, y, -.6), (w, d, h + .6), c, 0, 'u'); b.use('ziegel'); [b.face([(x - w * .56, y + g * d * .6, h - .1), (x + w * .56, y + g * d * .6, h - .1), (x + w * .56, y, h + d * .62), (x - w * .56, y, h + d * .62)][::-g], dach) for g in (-1, 1)]; b.use('putz'); [b.face([(x + g * w * .5, y - g * d * .5, h), (x + g * w * .5, y + g * d * .5, h), (x + g * w * .5, y, h + d * .5)], c) for g in (-1, 1)]
        for i in range(max(1, int(w / 1.6))): xx = x - w / 2 + .9 + i * 1.6; b.use('immer' if r.random() < .75 else 'lack').box((xx, y - d / 2 - .02, h * .45), (.55, .06, .75), '#ffc46a' if b.m == 'immer' else '#3b4754', weg='uh')
    for i in range(17): a = i * 2.4; q = 2.6 + 2.3 * math.sqrt(i); haus(q * 1.7 * math.cos(a), q * .9 * math.sin(a) + 1, r.uniform(3, 5), r.uniform(2.8, 3.6), r.uniform(2.2, 3.6), ('#f6ead2', '#f0d2b0', '#e8dcc8', '#f2c9b0')[i % 4], ('#b5523a', '#9c4a3a', '#a8604a')[i % 3])
    haus(0, 0, 7, 4, 5, '#fbf3e4', '#8e4636'); b.use('putz').box((-4.4, 0, -.5), (2.6, 2.6, 10.5), '#fbf3e4', 0, 'u'); b.use('schindel').dreh([(2.0, 10), (1.5, 10.8), (1.7, 11.6), (.7, 13), (.08, 16.5)], '#4f7f74', 8, 60, c=(-4.4, 0, 0)); b.use('gold').kugel((-4.4, 0, 16.6), .28, GOLD, 6); b.use('immer').dreh([(.6, 0), (0, .02)], '#fff0c8', 12, c=(-4.4, -1.34, 8.8), rx=90)
@neu(False, boden=False, weite=4, strahlen=20)
def viadukt(b):  # sieben Bögen von je 9 m, Gleis auf z = 0
    N, w, S = 7, 9.0, '#d9b896'; r = 3.6; n = 8; za = -6.5; tief = -30
    for i in range(N):
        c = (i - (N - 1) / 2) * w; A = [(c + r * math.cos(math.pi * k / n), za + 4.6 * math.sin(math.pi * k / n)) for k in range(n + 1)]
        for g in (-1, 1):
            b.use('quader'); Y = g * 1.7
            for p, q in zip(A, A[1:]): F = [(p[0], Y, p[1]), (p[0], Y, -.4), (q[0], Y, -.4), (q[0], Y, q[1])]; b.face(F[::-1] if g < 0 else F, S)
            for s in (-1, 1): F = [(c + s * r, Y, tief), (c + s * w / 2, Y, tief), (c + s * w / 2, Y, -.4), (c + s * r, Y, -.4)]; b.face(F if s * g < 0 else F[::-1], S)
        for p, q in zip(A, A[1:]): b.face([(p[0], -1.7, p[1]), (q[0], -1.7, q[1]), (q[0], 1.7, q[1]), (p[0], 1.7, p[1])], '#a88868')
        for s in (-1, 1): F = [(c + s * r, -1.7, tief), (c + s * r, 1.7, tief), (c + s * r, 1.7, za), (c + s * r, -1.7, za)]; b.face(F if s < 0 else F[::-1], '#a88868')
    b.use('stein').box((0, 0, -.4), (N * w + 60, 3.9, .45), '#c9a884', 0); [b.box((0, g * 1.85, .05), (N * w + 60, .2, .6), '#e2c6a2', 0) for g in (-1, 1)]
@neu(False, weite=1.5, strahlen=20)
def zug(b):  # Dampflok mit vier Wagen, fährt nach +x, vorn bei x = 0
    b.use('lack').dreh([(.95, -6.6), (.95, -1.2), (.8, -1.0), (0, -.98)], '#1d2a33', 12, 30, ry=90, c=(0, 0, 2.15)); b.box((-3.9, 0, .7), (6.6, 2.1, .6), '#c8372c', .05); b.box((-6.9, 0, 1.0), (2.4, 2.4, 2.6), '#1d2a33', .08); b.box((-6.9, 0, 3.6), (2.9, 2.8, .2), '#2c3c47', .05); b.use('immer').box((-6.9, -1.21, 2.3), (1.3, .06, .8), '#ffc46a', weg='uh')
    b.use('lack').dreh([(.28, 2.9), (.24, 3.7), (.42, 3.95), (.42, 4.1)], '#1d2a33', 10, c=(-1.9, 0, 0)); b.use('gold').dreh([(.38, 3.0), (.4, 3.2), (.2, 3.6), (0, 3.65)], GOLD, 10, c=(-3.9, 0, 0)); b.use('immer').dreh([(.3, 0), (0, .02)], '#fff0c8', 10, c=(-.96, 0, 2.6), ry=90)
    for x in (-1.6, -3.0, -4.4, -6.8): b.use('lack').dreh([(.68, -.1), (.68, .1), (0, .1)], '#c8372c', 12, c=(x, -1.1, .7), rx=90)
    for i in range(4):
        x = -12.2 - i * 7.4; b.use('lack').box((x, 0, .9), (6.8, 2.5, 2.3), ('#a8322a', '#2f6b58')[i % 2], .06); b.box((x, 0, 1.9), (6.86, 2.56, .95), '#f3e2bd', 0, 'lrou'); b.box((x, 0, 3.2), (7.0, 2.7, .28), '#59646c', .1)
        for k in range(6): b.use('immer').box((x - 2.75 + k * 1.1, -1.29, 2.0), (.72, .05, .75), '#ffd28a', weg='uh')
        for k in (-2.3, 2.3): b.use('eisen').box((x + k, 0, .2), (1.5, 1.9, .7), '#2a3238', .05)
if __name__ == '__main__':
    import sys, os, stadt; o = stadt.bauen(sys.argv[1:]); f = 'reise-probe.glb' if sys.argv[1:] else 'reise.glb'; glb(f, o); print(f, os.path.getsize(f), sum(len(x[4]) // 3 for x in o.values()))
