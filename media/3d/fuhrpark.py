"""Straßenbahn, Geldtransporter, Hindernisse und Laterne. Vorn (−y) sieht die Spielerin an. Maße siehe shapes in src/run-course.js."""
from bau import *
from stadt import neu, NEU, blumen, efeu, HELL, GOLD, EISEN, ROT, ROSA, GELB, GRUEN
TEAL, TD, WEISS, DUNKEL, STAHL = '#12a585', '#0a6f5c', '#f7fafc', '#1d2a36', '#8c9aa6'

def haut(b, G, art, kante=38):
    """Außenhaut aus einem geschlossenen Gitter [Weg][Profil] mit weichen Normalen. art(i, j) -> (Material, Farbe), ('glas', Mitte entlang, Mitte hoch, Breite, Höhe, Zimmerart, Zufall) oder None"""
    G = np.asarray(G, float); m, n = G.shape[:2]; fn = np.zeros((m, n - 1, 3)); c = math.cos(R(kante))
    for i in range(m):
        for j in range(n - 1): a, d, e, f = G[i, j], G[(i + 1) % m, j], G[(i + 1) % m, j + 1], G[i, j + 1]; fn[i, j] = norm(np.cross(e - a, f - d))
    lauf = np.r_[0, np.cumsum(np.linalg.norm(np.diff(np.r_[G[:, n // 2], G[:1, n // 2]], axis=0), axis=1))]
    def nn(i, j, vi, vj):
        s = np.zeros(3)
        for p in (vi - 1, vi):
            for q in (vj - 1, vj):
                if 0 <= q < n - 1 and fn[p % m, q] @ fn[i, j] > c: s += fn[p % m, q]
        return norm(s)
    for i in range(m):
        for j in range(n - 1):
            a = art(i, j)
            if a is None: continue
            k = [(i, j), (i + 1, j), (i + 1, j + 1), (i, j + 1)]; P = [G[p % m, q] for p, q in k]; N = [nn(i, j, p, q) for p, q in k]
            if a[0] == 'glas': _, u, v, w, h, z, r = a; b.face(P, np.array([r, h / 8, z]), N, [(.5 + (lauf[p] - u) / 8, .5 + (P[t][2] - v) / 8, w / 8, .5) for t, (p, q) in enumerate(k)])
            else: b.use(a[0]).face(P, a[1], N)
    return lauf
def umriss(L, W, r, ys, bug=.0, n=4):
    """Grundriss gegen den Uhrzeigersinn ab vorn links, mit gerundeten Ecken. ys = Teilung der Seiten"""
    hx, hy = W / 2, L / 2; P = []
    for x in np.linspace(-hx + r, hx - r, 5): P.append((x, -hy - bug * (1 - (x / (hx - r)) ** 2)))
    for k in range(1, n): a = -math.pi / 2 + math.pi / 2 * k / n; P.append((hx - r + r * math.cos(a), -hy + r + r * math.sin(a)))
    P += [(hx, y) for y in ys]
    for k in range(1, n): a = math.pi / 2 * k / n; P.append((hx - r + r * math.cos(a), hy - r + r * math.sin(a)))
    for x in np.linspace(hx - r, -hx + r, 5): P.append((x, hy + bug * (1 - (x / (hx - r)) ** 2)))
    for k in range(1, n): a = math.pi / 2 + math.pi / 2 * k / n; P.append((-hx + r + r * math.cos(a), hy - r + r * math.sin(a)))
    P += [(-hx, y) for y in ys[::-1]]
    for k in range(1, n): a = math.pi + math.pi / 2 * k / n; P.append((-hx + r + r * math.cos(a), -hy + r + r * math.sin(a)))
    return P
def karosse(P, prof, schub=lambda y, z: 0):
    """prof = [(nach außen, Höhe)]; schub verschiebt Punkte entlang y (schräge Scheiben)"""
    p = [np.array(q, float) for q in P]; m = len(p); G = []
    for i in range(m):
        a, c = norm(p[i] - p[i - 1]), norm(p[(i + 1) % m] - p[i]); t = norm(a + c); nr = np.array([t[1], -t[0]]); reihe = []
        for o, z in prof: q = p[i] + nr * o; reihe.append((q[0], q[1] + schub(p[i][1], z), z))
        G.append(reihe)
    return np.array(G)
ZEICHEN = {'A': '.###.#...##...#######...##...##...#', 'B': '####.#...##...#####.#...##...#####.', 'D': '####.#...##...##...##...##...#####.', 'E': '######....#....####.#....#....#####', 'G': '.###.#...##....#.####...##...#.###.', 'K': '#...##..#.#.#..##...#.#..#..#.#...#', 'L': '#....#....#....#....#....#....#####', 'N': '#...###..##.#.##..###...##...##...#', 'O': '.###.#...##...##...##...##...#.###.', 'P': '####.#...##...#####.#....#....#....', 'S': '.#####....#.....###.....#....#####.', 'T': '#####..#....#....#....#....#....#..', '7': '#####....#...#...#...#....#....#...', ' ': '.' * 35}
def text(b, t, h, col):
    """Schrift aus Punktreihen in der Ebene y = 0, Mitte bei x = 0"""
    e = h / 7; x = -(len(t) * 6 - 1) * e / 2
    for z in t:
        for r in range(7):
            k = 0; q = ZEICHEN[z][r * 5:r * 5 + 5]
            while k < 5:
                if q[k] == '#':
                    n = k
                    while n < 5 and q[n] == '#': n += 1
                    b.face([(x + k * e, 0, (6 - r) * e), (x + n * e, 0, (6 - r) * e), (x + n * e, 0, (6.86 - r) * e), (x + k * e, 0, (6.86 - r) * e)], col); k = n
                else: k += 1
        x += 6 * e
def tempel(b, k=1, col=GOLD, y=-.03):
    """Bankzeichen: Giebel, vier Säulen, Stufe. Mitte bei (0, 0)"""
    with b.an(0, 0, 0, k=k):
        for P in ([(-.5, .18), (.5, .18), (0, .48)], [(-.46, .08), (.46, .08), (.46, .14), (-.46, .14)], [(-.42, -.36), (.42, -.36), (.42, -.28), (-.42, -.28)], [(-.5, -.48), (.5, -.48), (.5, -.39), (-.5, -.39)], *[[(x - .055, -.26), (x + .055, -.26), (x + .055, .06), (x - .055, .06)] for x in (-.33, -.11, .11, .33)]): b.face([(x, y / k, z) for x, z in P], col)
def schraube(b, x, y, z, r=.016, col='#dde4e9', **k):
    """Linsenkopf mit Scheibe, zeigt nach vorn"""
    with b.an(x, y, z, **k): b.dreh([(r * 1.4, 0), (r * .95, r * .45), (0, r * .7)], col, 6, 70, rx=90)
def rad(b, x, y, r, s, w=.2, naben='#c7d3dc', fein=False):
    """Rad außen an der Seite s"""
    if fein:
        with b.an(x, y, r, rz=90 * s, rx=0):
            n = 20; b.use('gummi').dreh([(r * .985, -w * .9), (r, -w * .52), (r * .97, -w * .5), (r * .97, -w * .44), (r, -w * .42), (r, -.06), (r * .97, -.016), (r * .74, .0), (r * .66, -.035)], '#23292f', n, 40, rx=90)
            b.use('metall').dreh([(r * .67, -.035), (r * .65, .0), (r * .59, -.012), (r * .56, -.05), (r * .4, -.012), (r * .26, .004), (r * .22, .036), (0, .046)], naben, n, 34, rx=90)
            for i in range(10): a = R(i * 36); b.use('gummi').dreh([(r * .052, 0), (0, .0)], '#0d1114', 8, c=(r * .475 * math.cos(a), -(-.026), r * .475 * math.sin(a)), rx=90 + 0)
            for i in range(5): a = R(i * 72 + 18); b.use('metall').dreh([(.02, 0), (.017, .02), (0, .022)], '#eef3f6', 5, c=(r * .33 * math.cos(a), -.0, r * .33 * math.sin(a)), rx=90)
        return
    with b.an(x, y, r, rz=90 * s, m='gummi'):
        with b.an(rx=90): b.dreh([(r * .93, -w), (r, -w * .8), (r, -.03), (r * .92, 0), (r * .68, .0), (r * .66, -.03)], '#20262d', 12); b.use('metall').dreh([(r * .66, -.03), (r * .55, .0), (r * .3, .02), (r * .25, .05), (0, .055)], naben, 10, 30)

@neu(False)
def bahn(b):
    L = 11; W = 1.86; r = .42; FE = [-4.0, -2.62, -2.42, -1.5, -1.3, .1, .3, 1.7, 1.9, 2.82, 3.02, 4.4]; ys = [-L / 2 + r, *FE, L / 2 - r]
    P = umriss(L - .14, W, r, ys, .07); m = len(P)
    prof = [(-.06, .22), (.0, .3), (.015, 1.0), (.015, 1.2), (.0, 1.26), (-.012, 1.32), (-.03, 2.2), (-.02, 2.26), (0, 2.31), (-.03, 2.5), (-.1, 2.64), (-.24, 2.74), (-.5, 2.79)]
    schub = lambda y, z: max(0, abs(y) - 4.4) / 1.1 * -math.copysign(1, y) * (.34 * max(0, (z - 1.15) / 1.4) ** 1.3 + .05 * max(0, (.6 - z) / .4))
    G = karosse(P, prof, schub); GE = 'W1'; BL = '#14202b'
    seite = {i for i in range(m) if abs(P[i][0]) > W / 2 - .01 and abs(P[(i + 1) % m][0]) > W / 2 - .01}
    mitte = {}
    laufs = np.r_[0, np.cumsum([np.linalg.norm(G[(i + 1) % m, 6] - G[i, 6]) for i in range(m)])]
    front = [i for i in range(m) if P[i][1] < -L / 2 + r - .02 or P[(i + 1) % m][1] < -L / 2 + r - .02]; heck = [i for i in range(m) if (P[i][1] > L / 2 - r + .02 or P[(i + 1) % m][1] > L / 2 - r + .02)]
    # Frontscheibe geht über die erste Ecke hinweg, daher eigene Rechnung mit x als Laufrichtung
    def art(i, j):
        z0 = prof[j][1]; y0, y1 = sorted((P[i][1], P[(i + 1) % m][1])); ym = (y0 + y1) / 2
        tuer = i in seite and (abs(ym + 1.96) < .5 or abs(ym - 2.36) < .5)
        if j == 5:
            if i in seite and (y1 - y0) > .3 and y0 >= -4.01 and y1 <= 4.41: return ('glas', (laufs[i] + laufs[i + 1]) / 2, 1.76, y1 - y0, .88, BAHN, (i * .618) % 1)
            return ('lack', BL) if i not in front and i not in heck else None
        if j in (4, 6): return ('lack', BL)
        if j == 0 or j == 1: return ('kunststoff', '#26333f')
        if j == 7: return ('autolack', GE)
        if tuer and j in (2, 3): return ('autolack', 'W.88')
        if j >= 10: return ('kunststoff', '#dfe6ea')
        if j == 3: return ('autolack', 'A1')
        return ('autolack', GE)
    haut(b, G, art, 42)
    b.use('kunststoff').face([(x, y, 2.79) for x, y, z in G[:, -1]], '#cfd9df')
    # Scheiben vorn und hinten: Streifen, dessen Lage auf der Scheibe von x abhängt
    for gr, g in ((front, 1), (heck, -1)):
        S = [i for i in gr]; w = 2.1
        for i in S:
            A = [G[i, 5], G[(i + 1) % m, 5], G[(i + 1) % m, 6], G[i, 6]]; n1, n2 = [norm(np.array([q[0] * .42, -g * 1.0, .28])) for q in A[:2]]
            b.face(A, np.array([.37 if g > 0 else .61, .88 / 8, BAHN]), [n1, n2, n2, n1], [(.5 + g * q[0] * 1.08 / 8, .5 + (q[2] - 1.76) / 8, w / 8, .5) for q in A])
    # Türen: Fuge und Griffstange, Zierlinie, Radkästen
    for s in (-1, 1):
        for y in (-1.96, 2.36):
            b.use('gummi').box((s * (W / 2 + .012), y, .34), (.02, .03, 1.95), '#1a222b', weg='u'); [b.box((s * (W / 2 + .018), y + q, .34), (.012, .03, 1.95), '#1a222b', weg='u') for q in (-.47, .47)]
            [b.use('metall').box((s * (W / 2 + .035), y + q, .9), (.025, .03, .55), '#e8eef2', .008) for q in (-.1, .1)]; b.use('immer').box((s * (W / 2 + .02), y, 2.33), (.02, .5, .035), '#8ff5c8', weg='u')
        b.use('gold').box((s * (W / 2 + .016), -.0, 1.2), (.016, L - 1.6, .035), GOLD, weg='u')
        for y in (-3.6, 3.6):
            b.use('gummi').box((s * (W / 2 - .02), y, .06), (.1, 1.5, .4), '#141b22', .08); [rad(b, s * (W / 2 + .04), y + q, .25, s, .1, '#9fb0bc') for q in (-.42, .42)]
        with b.an(s * (W / 2 + .022), .2, .93, rz=90 * s): b.use('gold'); tempel(b, .42, GOLD, -.004)
    b.use('gummi').box((0, 0, .1), (1.5, L - .8, .2), '#10161c')
    # Gesicht: Lichterkranz, Stoßfänger, Zielanzeige, Wischer, Kupplung
    for g in (1, -1):
        with b.an(0, 0, 0, rz=0 if g > 0 else 180):
            f = -L / 2 - .0
            for x in (-.6, .6):
                b.use('gummi').dreh([(.2, 0), (.2, .05), (.165, .065), (.16, .03)], '#101820', 16, c=(x, f + .06, .84), rx=90, rz=16 * (1 if x > 0 else -1))
                if g > 0: b.use('scheinwerfer').dreh([(.155, .03), (.09, .07), (0, .085)], '#fff3cf', 16, 90, c=(x, f + .06, .84), rx=90, rz=16 * (1 if x > 0 else -1))
                else: b.use('scheinwerfer').dreh([(.155, .03), (.09, .07), (0, .085)], '#ff2a1c', 16, 90, c=(x, f + .06, .84), rx=90, rz=16 * (1 if x > 0 else -1))
            b.use('kunststoff').box((0, f + .03, .26), (1.3, .22, .22), '#2b3946', .06); b.use('metall').box((0, f - .02, .32), (.3, .16, .1), STAHL, .03)
            b.use('gold').dreh([(0, 0), (.2, 0), (.2, .03), (.17, .045), (0, .045)][::1], GOLD, 20, c=(0, f - .03, .9), rx=90)
            with b.an(0, f - .078, .9): b.use('lack'); tempel(b, .27, '#8a5200', -.003)
            with b.an(0, f + .3, 2.34, rx=-14):
                b.use('kunststoff').box((0, .02, -.03), (1.24, .16, .3), '#0c1218', .04)
                with b.an(0, -.078, .03): b.use('tafel'); text(b, '7 DEPOT' if g > 0 else 'DANKE'.replace('DANKE', 'GOLD'), .19, '#ffb02a')
            if g > 0:
                for x in (-.32, .32): b.use('gummi').rohr([(x, f + .0, 1.3), (x * .6 - .1, f + .1, 1.72)], .013, '#0a0e12', 4)
                for s in (-1, 1): b.use('kunststoff').rohr([(s * .8, f + .35, 2.3), (s * 1.02, f + .16, 2.2)], .018, DUNKEL, 5); b.box((s * 1.03, f + .14, 1.86), (.07, .13, .34), DUNKEL, .03)
    # Dach: Klimageräte mit Lamellen, Laufsteg, Leitungen, Stromabnehmer
    b.use('kunststoff').box((0, .2, 2.78), (.34, L - 2.6, .03), '#aab8c1', weg='u'); [b.box((0, -3.7 + i * .32, 2.81), (.32, .05, .012), '#8b9aa5', weg='ulrvh') for i in range(25)]
    for y, l in ((-3.6, 1.7), (2.7, 1.9)):
        b.use('kunststoff').box((0, y, 2.78), (1.18, l, .22), '#eef3f5', .06, 'u'); [b.box((0, y - l / 2 + .2 + i * .15, 2.995), (.95, .07, .014), '#73838f', weg='ulrvh') for i in range(int((l - .3) / .15))]
    for y in (-.95, 1.15): b.use('metall').dreh([(.28, 0), (.28, .1), (.24, .13), (0, .13)], '#b8c5cd', 14, c=(.36, y, 2.78)); b.use('gummi').dreh([(.2, .132), (0, .134)], '#27323b', 14, c=(.36, y, 2.78))
    for x in (-.62, .62): b.use('kupfer').rohr([(x, -4.2, 2.78), (x, 4.2, 2.78)], .035, '#8d9aa4', 5)
    b.use('eisen'); b.box((0, .1, 2.8), (.8, .9, .05), '#3d4b57', .02)
    for s in (-1, 1): b.rohr([(s * .32, .4, 2.86), (s * .3, -.35, 3.04), (s * .3, .25, 3.24)], .02, '#d8433a', 5)
    b.use('metall').box((0, .25, 3.23), (1.15, .06, .035), '#c9d3d9', .01); b.box((0, .37, 3.23), (1.15, .05, .035), '#c9d3d9', .01); b.use('kupfer').rohr([(-.7, .3, 3.14), (-.57, .3, 3.25), (.57, .3, 3.25), (.7, .3, 3.14)], .014, '#c9d3d9', 4)

@neu(False)
def transporter(b):  # Gepanzerter Geldtransporter
    L, W, r = 4.6, 1.78, .26; ys = [-L / 2 + r, -1.55, -1.45, -.62, -.52, .3, 1.2, L / 2 - r]; P = umriss(L - .1, W, r, ys, .05); m = len(P)
    prof = [(-.05, .3), (.0, .36), (.02, .62), (.02, .74), (0, .78), (0, 1.02), (-.03, 1.1), (-.03, 1.18), (-.07, 1.86), (-.08, 1.95), (-.13, 2.1), (-.26, 2.2), (-.45, 2.23)]
    kn = lambda z: float(np.interp(z, [.3, .9, 1.02, 1.1, 1.18, 1.86, 1.95, 2.1, 2.23], [0, .02, .1, .34, .52, 1.02, 1.06, 1.12, 1.16]))
    schub = lambda y, z: kn(z) * min(1, max(0, (-y - .55) / 1.35)) ** .9
    G = karosse(P, prof, schub); seite = {i for i in range(m) if abs(P[i][0]) > W / 2 - .01 and abs(P[(i + 1) % m][0]) > W / 2 - .01}
    vorn = {i for i in range(m) if P[i][1] < -L / 2 + r + .01 and P[(i + 1) % m][1] < -L / 2 + r + .01 and abs(P[i][0]) < W / 2 - .02 and abs(P[(i + 1) % m][0]) < W / 2 - .02}
    lauf = np.r_[0, np.cumsum([np.linalg.norm(G[(i + 1) % m, 6] - G[i, 6]) for i in range(m)])]
    def art(i, j):
        if j <= 1: return ('kunststoff', '#28343f')
        if j in (2, 3): return ('autolack', TEAL)
        if j == 7:
            if i in vorn: return None
            if i in seite and P[i][1] * P[(i + 1) % m][1] > 0 and -1.5 < (P[i][1] + P[(i + 1) % m][1]) / 2 < -.6: return ('glas', (lauf[i] + lauf[i + 1]) / 2 + (0), 1.52, .83, .68, BAHN, .3 + .1 * (i % 3))
            if -2.0 > (P[i][1] + P[(i + 1) % m][1]) / 2: return ('lack', '#101a24')
        if j >= 11: return ('autolack', '#e6edf1')
        return ('autolack', WEISS)
    haut(b, G, art, 40); b.use('autolack').face([(x, y, 2.23) for x, y, z in G[:, -1]], '#dbe5ea')
    for i in vorn:
        A = [G[i, 7], G[(i + 1) % m, 7], G[(i + 1) % m, 8], G[i, 8]]; N = [norm((q[0] * .35, -.85, .55)) for q in A]; b.face(A, np.array([.77, .85 / 8, BAHN]), N, [(.5 + q[0] / 8, .5 + (q[2] - 1.52) / 8, 1.5 / 8, .5) for q in A])
    f = -L / 2
    for x in (-.62, .62):
        b.use('gummi').box((x, f + .05, .74), (.4, .1, .24), '#141d26', .05); b.use('metall').box((x, f + .0, .755), (.35, .03, .205), '#dfe6eb', .03)
        for q in (-.078, .078): b.use('gummi').dreh([(.082, 0), (.082, .012), (.074, .016)], '#10171d', 20, c=(x + q, f - .012, .858), rx=90); b.use('scheinwerfer').dreh([(.074, .012), (.06, .028), (.05, .026), (.034, .036), (0, .04)], '#fff3cf', 20, 90, c=(x + q, f - .012, .858), rx=90)
        b.use('blinkA' if x < 0 else 'blinkB').box((x * 1.27, f + .06, .79), (.05, .1, .13), '#ff9a1f', .01)
        b.use('scheinwerfer').box((x * 1.18, L / 2 - .05, .86), (.14, .08, .42), '#ff2a1c', .03)
    b.use('gummi').box((0, f + .02, .72), (.72, .08, .2), '#0f171f', .04); [b.use('metall').box((0, f - .022, .742 + k * .04), (.64, .03, .014), '#dfe6eb', .004) for k in range(4)]; b.box((0, f - .02, .905), (.74, .05, .022), '#eef3f6', .008); b.box((0, f - .02, .712), (.74, .05, .02), '#eef3f6', .008)
    b.use('gold').dreh([(0, 0), (.135, 0), (.135, .02), (.125, .032), (.112, .032), (.106, .02), (0, .02)], GOLD, 32, 30, c=(0, f - .035, .985), rx=90 - 6)
    with b.an(0, f - .06, .985, rx=-6): b.use('gold'); tempel(b, .15, '#ffe08a', -.004)
    b.use('kunststoff').box((0, f + .0, .3), (1.5, .2, .2), '#3a4854', .06); b.use('gummi').box((0, f - .103, .335), (.5, .012, .135), '#0e1418', .003); b.use('glatt').box((0, f - .11, .342), (.47, .01, .12), WEISS, weg='h')
    b.use('gummi')
    with b.an(.02, f - .1165, .365): text(b, 'BANK 7', .075, '#10161c')
    b.use('glatt').box((-.212, f - .1155, .342), (.04, .004, .12), '#1d4fc0', weg='h')
    for x in (-.6, .6): b.use('gummi').dreh([(.07, 0), (.07, .01), (.055, .014)], '#0e1418', 16, c=(x, f - .1, .395), rx=90); b.use('scheinwerfer').dreh([(.055, .008), (.03, .022), (0, .026)], '#ffe9b8', 16, 90, c=(x, f - .1, .395), rx=90)
    [b.use('gummi').box((x, f - .095, .31), (.09, .03, .14), '#141b22', .008) for x in (-.34, .34)]; b.use('kunststoff').box((0, L / 2, .3), (1.6, .16, .16), '#3a4854', .05)
    for s in (-1, 1):
        for y in (-1.45, 1.35):
            rad(b, s * (W / 2 + .035), y, .36, s, .24, '#d5dee5', True)
            with b.an(s * (W / 2 + .0), y, .36, rz=90 * s): n = 16; b.use('kunststoff').quads(np.array([[(q * math.cos(a), yy, q * math.sin(a)) for q, yy in ((.40, .06), (.40, -.05), (.48, -.05), (.5, .02))] for a in np.linspace(math.pi, 0, n)])[:, ::-1], '#28343f')
        with b.an(s * (W / 2 - .02), .72, 1.42, rz=90 * s): b.use('gold').dreh([(0, 0), (.42, 0), (.42, .02), (.37, .035), (0, .035)], GOLD, 24, rx=90); b.use('lack'); tempel(b, .56, TD, -.045)
        b.use('kunststoff').box((s * (W / 2 + .0), -.05, 1.12), (.03, .16, .04), DUNKEL, .01); b.use('kunststoff').rohr([(s * .86, -1.35, 1.25), (s * 1.0, -1.42, 1.3)], .02, DUNKEL, 5); b.box((s * 1.0, -1.43, 1.2), (.09, .12, .28), DUNKEL, .03)
        b.use('metall').box((s * (W / 2 - .01), .85, 2.0), (.03, 2.4, .03), STAHL, .008)
    # Fugen, Griffe, Leisten: folgen der Außenhaut
    aussen = lambda z: W / 2 + float(np.interp(z, [q[1] for q in prof], [q[0] for q in prof])); vorne = lambda x, z: -L / 2 - .05 * (1 - (x / (W / 2 - r)) ** 2) + kn(z) - float(np.interp(z, [q[1] for q in prof], [q[0] for q in prof])) + .05
    Z = [.44, .62, .78, 1.02, 1.12, 1.18, 1.5, 1.86, 1.98]
    for s in (-1, 1):
        fuge = lambda P: b.use('gummi').rohr([(s * (aussen(z) - .0015), y, z) for y, z in P], .0065, '#0b1015', 5)
        fuge([(-.5, z) for z in Z]); fuge([(.2, z) for z in Z]); fuge([(1.26, z) for z in Z]); fuge([(y, .44) for y in (-.5, .2, 1.26)]); fuge([(y, 1.98) for y in (.2, .7, 1.26)]); fuge([(-1.52, z) for z in (.78, .9, 1.02)])
        b.use('gummi').box((s * (W / 2 + .004), 1.62, 1.03), (.016, .7, .035), '#141b22', .004)
        for y in (-.62, .3):
            b.use('gummi').box((s * (W / 2 + .001), y, 1.075), (.012, .2, .06), '#10161c', .004); b.use('metall').rohr([(s * (W / 2 + .004), y - .085, 1.105), (s * (W / 2 + .035), y - .07, 1.105), (s * (W / 2 + .035), y + .07, 1.105), (s * (W / 2 + .004), y + .085, 1.105)], .011, '#eef3f6', 6)
        b.use('kunststoff').box((s * (W / 2 + .022), .0, .52), (.03, 1.9, .06), '#1c252d', .012); b.use('gold').box((s * (W / 2 + .021), .42, .762), (.012, 3.1, .022), GOLD, .004)
    b.use('gummi').rohr([(x, vorne(x, 1.035) - .001, 1.035) for x in np.linspace(-.62, .62, 9)], .0065, '#0b1015', 5)
    for x, q in ((-.36, 1), (.3, 1)):  # Scheibenwischer
        b.use('gummi').rohr([(x, vorne(x, 1.2) - .02, 1.2), (x + .2, vorne(x + .2, 1.3) - .035, 1.3), (x + .34, vorne(x + .34, 1.42) - .025, 1.42)], .011, '#0c1115', 5); b.rohr([(x + .1, vorne(x + .1, 1.24) - .014, 1.24), (x + .5, vorne(x + .5, 1.56) - .014, 1.56)], .009, '#07090b', 4)
    # Hecktür mit Tresorrad
    h = L / 2 - .0; b.use('gummi').box((0, h, .72), (.025, .02, 1.3), '#8fa0ac'); [b.box((x, h - .02, .75), (.02, .03, 1.25), '#b9c6cf') for x in (-.72, .72)]
    b.use('metall').dreh([(0, 0), (.3, 0), (.3, .04), (.24, .06), (0, .06)], '#c3cfd7', 18, c=(0, h, 1.35), rx=-90); b.use('gold').dreh([(.19, .07), (.19, .1), (.15, .1), (.15, .07)], GOLD, 18, c=(0, h, 1.35), rx=-90)
    # Dach
    for x in (-.62, .62): b.use('autolack').box((x, .55, 2.17), (.035, 3.0, .02), '#eef3f6', .008, 'u')
    b.use('gummi').rohr([(.5, -.9, 2.18), (.52, -.78, 2.6)], [.012, .004], '#10161c', 5)
    b.use('blinkA').box((-.36, -.55, 2.27), (.3, .2, .12), '#ff9a1f', .04, 'u'); b.use('blinkB').box((.36, -.55, 2.27), (.3, .2, .12), '#ff9a1f', .04, 'u'); b.use('kunststoff').box((0, -.55, 2.2), (1.2, .28, .08), DUNKEL, .02)
    b.use('kunststoff').box((0, 1.0, 2.2), (.9, 1.1, .1), '#cfd9df', .04, 'u'); [b.box((0, .6 + i * .16, 2.3), (.7, .06, .012), '#7b8a95', weg='ulrvh') for i in range(6)]
    with b.an(0, .12, 2.25, rx=-90): b.use('gold'); tempel(b, .5, GOLD, -.0)

def streifen(b, x0, x1, z0, z1, y, n, c1, c2, schraeg=.5, dick=.05):
    """Schräg gestreifte Latte, vorn und hinten"""
    H = z1 - z0; e = (x1 - x0) / n; s = schraeg * H
    for g in (1, -1):
        for i in range(-1, n + 1):
            P = [(x0 + i * e, z0), (x0 + (i + 1) * e, z0), (x0 + (i + 1) * e + s, z1), (x0 + i * e + s, z1)]; Q = []
            # Rand gerade abschneiden
            def cut(P, k, seite):
                o = []
                for (ax, az), (cx, cz) in zip(P, P[1:] + P[:1]):
                    ia, ic = (ax - k) * seite >= -1e-9, (cx - k) * seite >= -1e-9
                    if ia: o.append((ax, az))
                    if ia != ic: t = (k - ax) / (cx - ax); o.append((k, az + (cz - az) * t))
                return o
            Q = cut(cut(P, x0, 1), x1, -1) if P else []
            if len(Q) > 2: b.face([(x, y - g * dick, z) for x, z in Q][::g], c1 if i % 2 else c2)
    b.face([(x0, y - dick, z1), (x1, y - dick, z1), (x1, y + dick, z1), (x0, y + dick, z1)], c2); b.face([(x0, y + dick, z0), (x1, y + dick, z0), (x1, y - dick, z0), (x0, y - dick, z0)], c1); b.face([(x1, y - dick, z0), (x1, y + dick, z0), (x1, y + dick, z1), (x1, y - dick, z1)], c1); b.face([(x0, y + dick, z0), (x0, y - dick, z0), (x0, y - dick, z1), (x0, y + dick, z1)], c1)
def blinkleuchte(b, x, y, z, m, r=.12):
    b.use('gummi').box((x, y, z), (.13, .11, .05), '#222b33', .015); b.use('metall').box((x, y, z + .04), (.09, .035, .045), '#cfd8de', .008)
    b.use('kunststoff').dreh([(r * .98, -.062), (r * 1.1, -.05), (r * 1.1, -.012), (r * 1.16, -.008), (r * 1.16, .012), (r * 1.1, .016), (r * 1.1, .05), (r * .97, .062), (r * .93, .05)], '#ffb01f', 24, 30, c=(x, y, z + .07 + r), rx=90); b.use(m)
    # Linse mit Ringen
    for g in (0, 180): b.dreh([(r * .95, .05), (r * .86, .078), (r * .78, .07), (r * .7, .088), (r * .6, .08), (r * .5, .096), (r * .38, .088), (r * .24, .1), (0, .104)], '#ff9410', 24, 20, c=(x, y, z + .07 + r), rx=90, rz=g)
@neu(False)
def huerde(b):  # Absperrschranke: drüberspringen
    RT, WS = '#f0202c', '#ffffff'
    for x in (-.74, .74):
        b.use('gummi').box((x, 0, 0), (.26, .64, .055), '#2a323a', .02, 'u'); b.box((x, 0, .05), (.21, .54, .05), '#333d46', .02, 'u'); b.box((x, 0, .095), (.13, .24, .05), '#3b464f', .015, 'u')
        for y in (-.2, .2): b.box((x, y, .097), (.15, .05, .016), '#262e36', .006, 'u'); b.use('folie').box((x, -.302 if y < 0 else .302, .018), (.17, .012, .03), '#ffc21c', .003); b.use('gummi')
        b.use('metall').box((x, 0, .12), (.055, .055, .76), '#dfe6eb', .01, 'u'); schraube(b, x, -.03, .43, .014)
    b.use('folie'); streifen(b, -.95, .95, .515, .825, -.0, 6, RT, WS, .55, .05); streifen(b, -.95, .95, .21, .34, .0, 6, WS, RT, -.55, .036)
    # Rahmen aus Aluminium
    b.use('metall')
    for z0, z1, t in ((.5, .84, .125), (.197, .353, .094)):
        for z in (z0, z1 - .018): b.box((0, 0, z), (1.915, t, .018), '#e3e9ee', .005)
        for x in (-.955, .955): b.box((x, 0, z0), (.02, t, z1 - z0), '#cdd6dc', .005)
    b.use('gummi'); [b.box((g * .972, 0, .47), (.03, .15, .4), '#39434c', .012) for g in (-1, 1)]
    b.use('metall')
    for x in (-.74, .74):
        for z in (.75, .59): schraube(b, x, -.052, z, .019)
        schraube(b, x, -.04, .275, .019)
    blinkleuchte(b, -.66, 0, .84, 'blinkA'); blinkleuchte(b, .66, 0, .84, 'blinkB')
@neu(False)
def balken_hoch(b):  # Höhenkontrolle: drunter durchrutschen. Unterkante bei 1.08
    GE, SW = '#ffc21c', '#1f252c'
    for x in (-.98, .98):
        b.use('gummi').box((x, 0, 0), (.38, .58, .06), '#2a323a', .02, 'u'); b.box((x, 0, .055), (.3, .46, .055), '#333d46', .02, 'u'); b.use('metall').box((x, 0, .1), (.25, .3, .03), '#c3cdd4', .008, 'u')
        for sx in (-.09, .09):
            for sy in (-.115, .115): b.dreh([(.02, 0), (.02, .016), (.012, .02), (0, .021)], '#eef3f6', 6, c=(x + sx, sy, .13))
        b.use('lack')
        for i in range(8): b.box((x, 0, .13 + i * .245), (.17, .2, .245), SW if i % 2 else GE, .014, 'ou')
        b.use('metall').box((x, 0, 2.09), (.22, .25, .05), '#d5dde2', .015)
        for z in (1.3, 1.78): b.box((x, 0, z), (.19, .22, .05), '#cdd6dc', .01); schraube(b, x, -.11, z + .025, .015)
    b.use('lack').box((0, 0, 1.2), (1.8, .2, .68), '#26313b', .03, 'lr'); b.use('folie')
    streifen(b, -.9, .9, 1.08, 1.22, 0, 9, SW, GE, -.9, .14); streifen(b, -.9, .9, 1.86, 2.0, 0, 9, SW, GE, .9, .14)
    b.use('metall')
    for z in (1.222, 1.843): b.box((0, 0, z), (1.79, .27, .015), '#dfe6eb', .004)
    # Anzeige: vertiefte Tafel im Rahmen, leuchtende Pfeile nach unten
    b.use('gummi').box((0, -.1, 1.25), (1.72, .012, .585), '#0a0e12', .004, 'h'); b.use('metall')
    for x in (-.868, .868): b.box((x, -.106, 1.25), (.022, .022, .585), '#aab6be', .005, 'h')
    for z in (1.246, 1.825): b.box((0, -.106, z), (1.758, .022, .016), '#aab6be', .005, 'h')
    for x in (-.835, .835):
        for z in (1.285, 1.795): schraube(b, x, -.106, z, .011)
    b.use('immer')
    for x, k in ((-.58, .72), (0, 1), (.58, .72)):
        for z, c in ((1.52, '#ff4a2a'), (1.70, '#ffd21f')): w, h, t = .2 * k, .2 * k, .1 * k; z = 1.535 + (z - 1.61) * k; [b.face([(x, y, z - h * .5), (x + s * w, y, z + h * .5), (x + s * w, y, z + h * .5 + t), (x, y, z - h * .5 + t)][::s], c) for s in (1, -1) for y in (-.112,)]
    b.use('gummi').box((0, -.0, 1.05), (1.76, .1, .04), '#e8332b', .015)
    blinkleuchte(b, -.98, 0, 2.13, 'blinkA', .1); blinkleuchte(b, .98, 0, 2.13, 'blinkB', .1)
def barren(b, x, y, z, rz=0, k=1):
    """Goldbarren: unten breiter als oben, mit Prägung"""
    with b.an(x, y, z, rz=rz, k=k):
        ring = lambda w, l, c, h: [(sx * (w / 2 - (c if q else 0)), sy * (l / 2 - (0 if q else c)), h) for sx, sy, o in ((-1, -1, 0), (1, -1, 1), (1, 1, 0), (-1, 1, 1)) for q in ((0, 1) if not o else (1, 0))]
        G = [ring(.15, .36, .014, 0), ring(.158, .368, .018, .008), ring(.122, .33, .018, .076), ring(.106, .314, .02, .086)]; b.use('gold').quads(np.array(G), '#ffc13a', um=True); b.face(G[-1], '#ffcf52')
        b.face([(-.034, -.115, .0875), (.034, -.115, .0875), (.034, .115, .0875), (-.034, .115, .0875)], '#d98f18'); b.face([(-.027, -.108, .0885), (.027, -.108, .0885), (.027, .108, .0885), (-.027, .108, .0885)], '#ffc94a')
@neu(False)
def kisten(b):  # Tresorkisten: außen herum
    ST, SH = '#cbd5dc', '#eef3f6'
    def kiste(x, y, z, w, d, h, c, dc, rz=0):
        dunkel = '#' + ''.join('%02x' % int(int(dc[i:i + 2], 16) * .72) for i in (1, 3, 5))
        with b.an(x, y, z, rz=rz):
            b.use('lack').box((0, 0, .04), (w, d, h - .04), c, .03); b.use('gummi').box((0, 0, 0), (w * .9, d * .9, .06), '#1d2730')
            # Kantenschutz aus Winkeln
            b.use('metall')
            for sx in (-1, 1):
                i = 'l' if sx > 0 else 'r'
                b.box((sx * (w / 2 - .024), -d / 2 - .001, .2), (.056, .012, h - .36), ST, weg='hou'); b.box((sx * (w / 2 + .001), -d / 2 + .024, .2), (.012, .056, h - .36), ST, weg=i + 'ou')
                b.box((sx * (w / 2 - .024), 0, h - .006), (.056, d - .3, .012), ST, weg='uvh'); b.box((sx * (w / 2 + .001), 0, h - .052), (.012, d - .3, .056), ST, weg=i + 'vh')
            b.box((0, -d / 2 + .024, h - .006), (w - .3, .056, .012), ST, weg='ulr'); b.box((0, -d / 2 - .001, h - .052), (w - .3, .012, .056), ST, weg='hlr')
            for sx in (-1, 1):
                for sy in (-1, 1):
                    for zz in (.03, h - .145): b.use('gold').box((sx * (w / 2 - .06), sy * (d / 2 - .06), zz), (.156, .156, .156), GOLD, .022)
                    for zz in (.108, h - .067):
                        if sy < 0: schraube(b, sx * (w / 2 - .06), -d / 2 - .017, zz, .021, '#ffd870')
                        if sy < 0: schraube(b, sx * (w / 2 + .017), sy * (d / 2 - .06), zz, .021, '#ffd870', rz=90 * sx)
                # Sicken und Griff an der Seite
                for zz in (.27, .5 * h - .03, h - .33): b.use('lack').box((sx * (w / 2 + .004), 0, zz), (.02, d - .36, .06), c, .009, 'l' if sx > 0 else 'r')
                b.use('metall'); q = h * .5 + .16
                for g in (-1, 1): b.box((sx * (w / 2 + .012), g * .16, q - .04), (.012, .06, .08), ST, 0); b.rohr([(sx * (w / 2 + .012), g * .16, q), (sx * (w / 2 + .055), g * .15, q), (sx * (w / 2 + .072), g * .12, q)], .014, SH, 6)
                b.use('gummi').rohr([(sx * (w / 2 + .072), -.125, q), (sx * (w / 2 + .072), .125, q)], .022, '#20282f', 8)
            # Tür: dunkle Fuge, Blatt, erhabene Füllung, Bolzen ringsum
            dw, dh, z0, f = w * .74, h * .76, .115, -d / 2; b.use('gummi').box((0, f - .004, z0 - .012), (dw + .024, .03, dh + .024), '#0c1216', .006, 'h')
            b.use('lack').box((0, f - .02, z0), (dw, .05, dh), dc, .016, 'h'); b.box((0, f - .046, z0 + .055), (dw - .11, .022, dh - .11), dunkel, .008, 'h')
            b.use('metall')
            for i in range(4):
                xx = (-.5 + (i + .5) / 4) * (dw - .06)
                for zz in (z0 + .027, z0 + dh - .027): schraube(b, xx, f - .045, zz, .0125, SH)
            for i in range(3):
                for sx in (-1, 1): schraube(b, sx * (dw / 2 - .027), f - .045, z0 + dh * (.27 + .23 * i), .0125, SH)
            for zz in (z0 + .05, z0 + dh - .19):
                b.dreh([(.0, 0), (.026, 0), (.026, .064), (.02, .07), (.026, .076), (.026, .14), (0, .14)], SH, 9, c=(-dw / 2 - .012, f - .03, zz)); b.box((dw / 2 + .012, f - .026, zz + .02), (.055, .04, .1), ST, .01)
            # Zahlenscheibe mit Rad
            q = z0 + dh * .44; b.use('metall').dreh([(.0, 0), (.205, 0), (.205, .012), (.196, .024), (.178, .024), (.172, .012), (.125, .012), (.118, .028), (.066, .034), (.06, .06), (.05, .066), (0, .066)], '#d3dce2', 28, 30, c=(0, f - .054, q), rx=90)
            b.use('gummi')
            for i in range(24): t = R(i * 15); b.face([(math.sin(t) * u + math.cos(t) * v, f - .0672, q + math.cos(t) * u - math.sin(t) * v) for u, v in ((.134, -.0035), (.134, .0035), (.166, .0035), (.166, -.0035))], '#1a2229')
            b.use('gold').rohr([(.128 * math.cos(R(i * 15)), f - .135, q + .128 * math.sin(R(i * 15))) for i in range(24)], .0125, GOLD, 6, True)
            for a in range(6): t = R(a * 60 + 30); b.rohr([(.02 * math.cos(t), f - .125, q + .02 * math.sin(t)), (.162 * math.cos(t), f - .137, q + .162 * math.sin(t))], [.013, .009], GOLD, 5, kappe=False); b.kugel((.168 * math.cos(t), f - .138, q + .168 * math.sin(t)), .019, '#ffd870', 6)
            b.dreh([(.042, 0), (.042, .03), (.03, .045), (0, .05)], '#ffd870', 16, 50, c=(0, f - .11, q), rx=90)
            b.use('gummi').box((0, f - .062, z0 + dh - .122), (w * .5 + .03, .012, .06), '#0a0e12', .004, 'h'); b.use('immer').box((0, f - .066, z0 + dh - .108), (w * .5, .012, .032), '#ffd35a', .004, 'h')
    kiste(-.47, 0, 0, .9, .92, .88, '#2f6fd0', '#4a8ae6'); kiste(.475, .02, 0, .86, .9, .88, '#7a4fdb', '#9a75f0', 0); kiste(.0, .0, .88, .98, .88, .84, '#10a083', '#2cc4a2', 5)
    for i in range(3): barren(b, -.2 + i * .19, -.05 + .03 * i, 1.732, i * 3 - 2)
    barren(b, -.1, -.03, 1.818, -4); barren(b, .1, .0, 1.818, 3)
@neu(False, boden=True)
def laterne(b):  # Schmiedeeiserner Kandelaber, das Licht sitzt bei x = .55, z = 3.5
    E = '#1f3a48'; b.use('eisen').dreh([(.24, 0), (.24, .08), (.18, .12), (.16, .3), (.1, .42), (.12, .48), (.075, .56), (.06, 1.2), (.085, 1.24), (.05, 1.3), (.042, 3.3), (.07, 3.36), (.07, 3.42), (0, 3.62)], E, 10, 45)
    b.rohr([(0, 0, 3.2), (.06, 0, 3.6), (.24, 0, 3.86), (.45, 0, 3.86), (.55, 0, 3.74)], .026, E, 6); b.rohr([(.05, 0, 2.95), (.22, 0, 3.08), (.3, 0, 3.3), (.2, 0, 3.4), (.13, 0, 3.3), (.19, 0, 3.24)], .016, E, 5)
    b.use('gold').kugel((0, 0, 3.66), .06, GOLD, 8)
    with b.an(.55, 0, 3.2): b.use('eisen').dreh([(.04, -.08), (.13, -.02), (.15, .02), (.13, .04)], E, 6, 20); b.use('lampe').dreh([(.13, .04), (.2, .4)], '#ffd98a', 6, 5); b.use('eisen').dreh([(.23, .39), (.24, .43), (.13, .54), (.05, .57), (.03, .64)], E, 6, 20); [b.rohr([(.135 * math.cos(a), .135 * math.sin(a), .04), (.205 * math.cos(a), .205 * math.sin(a), .4)], .012, E, 4, kappe=False) for a in [math.pi / 3 * i + math.pi / 6 for i in range(6)]]
    # Blumenampel
    b.use('eisen').rohr([(0, 0, 2.5), (-.25, 0, 2.62), (-.42, 0, 2.55)], .016, E, 5); r = b.rnd
    with b.an(-.42, 0, 2.16):
        b.use('holz').dreh([(.05, -.12), (.2, .02), (.24, .12)], '#7d4a2c', 8, 60); b.rohr([(-.2, 0, .12), (0, 0, .4), (.2, 0, .12)], .008, E, 4)
        b.use('blatt')
        from stadt import blatt, bluete
        for i in range(26): a = i * 2.4; q = .12 + .16 * r.random(); blatt(b, (q * math.cos(a), q * math.sin(a), .16 - (q - .12) * .9 + .06 * r.random()), (math.cos(a), math.sin(a), .8), r.uniform(.08, .12), GRUEN if i % 3 else '#7cc65a', r.uniform(-60, 60))
        for i in range(14): a = i * 2.4 + .5; q = .1 + .17 * r.random(); bluete(b, (q * math.cos(a), q * math.sin(a), .2 - (q - .1) * .8), .06, (ROT, ROSA, '#ffffff')[i % 3])
def kette(b, x0, x1, z, hang, n, wimpel, laengs=False):
    F = ['#ffd98a', '#ff8a5c', '#ffd98a', '#7fe0c8', '#ffd98a', '#ff9eb4']; pt = lambda t: ((x0 + (x1 - x0) * t), z - hang * (1 - (2 * t - 1) ** 2))
    with b.an(rz=90 if laengs else 0):
        q = [pt(i / 16) for i in range(17)]; b.use('gummi').rohr([(x, 0, h) for x, h in q], .012, '#1c2630', 3, kappe=False)
        for i in range(n):
            x, h = pt((i + .5) / n)
            if wimpel and i % 2:
                w = .17; P = [(x - w, 0, h - .02), (x, 0, h - .46), (x + w, 0, h - .02)]; X = [(.2, 0, 1 if i % 4 == 1 else 0, .75), (1, 0, 1 if i % 4 == 1 else 0, .75), (.2, 0, 1 if i % 4 == 1 else 0, .75)]; c = 'A1' if i % 4 == 1 else ('#ffffff', '#ffd23f')[i // 4 % 2]
                b.face(P, c, X=X); b.face(P[::-1], c, X=X[::-1])
            else: b.use('gummi').box((x, 0, h - .07), (.035, .035, .06), '#1c2630', weg='o'); b.use('kette').kugel((x, 0, h - .13), .075, F[i % 6], 6)
@neu(False, boden=False)
def lichterkette(b): kette(b, -6.75, 6.75, 6.3, 1.0, 27, True)
@neu(False, boden=False)
def lichterkette2(b): kette(b, -8.1, 8.1, 3.75, .75, 31, False, True)
if __name__ == '__main__':
    import stadt
    for n in list(NEU):
        if NEU[n][0].__module__ != '__main__': del NEU[n]
    o = stadt.bauen(sys.argv[1:] if (sys := __import__('sys')) else None)
