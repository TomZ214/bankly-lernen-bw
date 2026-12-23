"""Häuser für Stuttgart, Ulm und den Schwarzwald. Jede Funktion baut mit b.fein = True das nahe und mit False das ferne Haus.
Die Spielerin sieht nur die Vorderseite (−y) und die rechte Seite (+x), links stehen gespiegelte Häuser."""
from bau import *
NEU = {}
def neu(fern=True, **k):
    def d(f): NEU[f.__name__] = (f, fern, k); return f
    return d
HELL, SAND, GOLD, EISEN = '#fbf3e4', '#dccbb0', '#ffc13a', '#33424e'
ROT, ROSA, GELB, GRUEN = '#ef4f5f', '#ff9eb4', '#ffcf45', '#5fae4a'

# ---------- Bauteile, Ursprung jeweils unten Mitte auf der Wand ----------
def bluete(b, p, r, c):
    x, y, z = p; T = [(x + r * math.cos(a), y + r * math.sin(a), z) for a in (.3, 1.87, 3.44, 5.01)]; o = (x, y - r * .1, z + r * .75); m = np.array((x, y, z - r * .5)); n = lambda q: norm(np.array(q) - m)
    for i in range(4): k = (T[i], T[(i + 1) % 4], o); b.face(k, c, [n(q) for q in k])
def blatt(b, p, n, r, c, w=0):
    n = norm(n); t = norm(np.cross(n, (0, 0, 1)) if abs(n[2]) < .95 else (1, 0, 0)); u = np.cross(t, n); p = np.array(p, float); a = R(w); t, u = t * math.cos(a) + u * math.sin(a), u * math.cos(a) - t * math.sin(a)
    s = norm(np.array(n) + (0, 0, .5)); b.face([p - u * r, p - t * r * .62 + n * r * .25, p + u * r * 1.1, p + t * r * .62 + n * r * .25], c, [s] * 4)
def blumen(b, w, farben=(ROT, ROSA), tief=.24, kasten='#7d4a2c', dichte=9):
    if not b.fein: b.use('blatt').box((0, -tief / 2, 0), (w, tief, .3), farben[0], weg='hul'); return
    b.use('holz').box((0, -tief / 2 - .02, 0), (w, tief, .17), kasten, .02, 'hu'); b.use('blatt'); n = max(3, int(w * dichte)); r = b.rnd
    for i in range(n):
        x = -w / 2 + (i + .5) * w / n
        for k in range(2): blatt(b, (x + r.uniform(-.05, .05), -tief * (.35 + .75 * k) , .17 + .09 * (1 - k) - .1 * k * r.random()), (r.uniform(-.4, .4), -.8, .7), r.uniform(.09, .14), GRUEN if (i + k) % 3 else '#7cc65a', r.uniform(-50, 50))
        bluete(b, (x + r.uniform(-.04, .04), -tief * r.uniform(.5, 1.25), .2 + r.uniform(-.06, .12)), r.uniform(.055, .085), farben[i % len(farben)])
def fenster(b, w=.8, h=1.2, rahmen=HELL, tief=.17, teil=(1, 1), bank=HELL, laden=None, kasten=None, art=ZIMMER, sturz=None, bogen=False, zier=HELL):
    """Fenster in einem Loch der Wand. teil = senkrechte und waagrechte Sprossen"""
    m = b.m
    if not b.fein:
        b.glas(w, h, art, y=-.02, bogen=bogen)
        if laden: [b.use('holzv').face([(x - .17, -.03, 0), (x + .17, -.03, 0), (x + .17, -.03, h), (x - .17, -.03, h)], laden) for x in (-w / 2 - .19, w / 2 + .19)]
        if kasten: b.an_ = 0; blumen(b, w + .1, kasten)
        b.m = m; return
    b.use('lack'); f, y0, y1 = .075, tief - .08, tief - .015
    if bogen:
        r = w / 2; n = 8; A = [(-r, 0), (r, 0)] + [(r * math.cos(math.pi * i / n), h - r + r * math.sin(math.pi * i / n)) for i in range(n + 1)]; c = np.array([0, h / 2]); I = [tuple(np.array(p) * (1 - f / r) + (0, f if i < 2 else f * (h - r) / r)) for i, p in enumerate(A)]
    else: A = [(-w / 2, 0), (w / 2, 0), (w / 2, h), (-w / 2, h)]; I = [(-w / 2 + f, f), (w / 2 - f, f), (w / 2 - f, h - f), (-w / 2 + f, h - f)]
    for i in range(len(A)):
        k = (i + 1) % len(A); (a, c), (d, e), (p, q), (u, v) = A[i], A[k], I[k], I[i]
        b.face([(a, y0, c), (d, y0, e), (p, y0, q), (u, y0, v)], rahmen); b.face([(u, y0, v), (p, y0, q), (p, y1, q), (u, y1, v)], rahmen)
    b.glas(w, h, art, y=y1, bogen=bogen)
    for i in range(teil[0]): b.box((-w / 2 + (i + 1) * w / (teil[0] + 1), y0 + .035, f), (.055, .07, h - 2 * f - (.05 if bogen else 0)), rahmen, weg='hou')
    for i in range(teil[1]): b.box((0, y0 + .04, h * (.66 if teil[1] == 1 else (i + 1) / (teil[1] + 1))), (w - 2 * f, .06, .05), rahmen, weg='hlr')
    if bank: b.use('glatt').box((0, -.03, -.09), (w + .22, .26, .09), bank, .022, 'hu')
    b.use('glatt')
    if sturz == 'gerade': b.box((0, -.05, h + .1), (w + .3, .2, .1), zier, .03, 'h'); b.box((0, -.03, h), (w + .16, .1, .1), zier, 0, 'ho')
    if sturz == 'giebel': b.box((0, -.04, h + .02), (w + .3, .16, .08), zier, .02, 'h'); b.platte([(-w / 2 - .18, h + .1), (w / 2 + .18, h + .1), (0, h + .42)], -.14, 0, zier)
    if sturz == 'bogen' and bogen:
        r = w / 2; n = 8; P = [[(q * math.cos(math.pi * i / n), y, h - r + q * math.sin(math.pi * i / n)) for q, y in ((r, -.005), (r + .02, -.06), (r + .15, -.06), (r + .17, 0))] for i in range(n, -1, -1)]; b.quads(np.array(P)[:, ::-1], zier); b.box((0, -.05, h - .03), (.16, .13, .28), zier, .03, 'h')
    if laden:
        for g in (-1, 1):
            b.use('holz'); lw = min(.42, w * .52); x = g * (w / 2 + lw / 2 + .02); b.box((x, -.035, 0), (lw, .05, h), laden, .012, 'hu')
            for i in range(6): z = .09 + i * (h - .18) / 6; e = (h - .18) / 6; b.face([(x - lw / 2 + .06, -.085, z), (x + lw / 2 - .06, -.085, z), (x + lw / 2 - .06, -.064, z + e), (x - lw / 2 + .06, -.064, z + e)], laden)
    if kasten:
        with b.an(0, -.06, -.12): blumen(b, w + .1, kasten)
    b.m = m
def gelaender(b, w, h=.78, col=EISEN, tief=.6, n=None, bauch=True):
    """Balkongitter mit Bauch, vorn und an beiden Seiten"""
    if not b.fein:
        b.use('eisen').box((0, -tief, h - .05), (w, .05, .05), col, weg='h'); [b.box((x, -tief, 0), (.04, .04, h), col, weg='hou') for x in (-w / 2, 0, w / 2)]; return
    b.use('eisen'); q = .03; b.zug([(q, h - .03), (q, h + .03), (-q, h + .03), (-q, h - .03)], [(-w / 2, 0), (-w / 2, -tief), (w / 2, -tief), (w / 2, 0)], col, enden=False); b.zug([(.015, .06), (.015, .09), (-.015, .09)], [(-w / 2, 0), (-w / 2, -tief), (w / 2, -tief), (w / 2, 0)], col, enden=False)
    n = n or int(w / .17); Q = [(-w / 2 + i * w / n, -tief, 0, -1) for i in range(n + 1)] + [(g * w / 2, -tief * k / 4, g, 0) for g in (-1, 1) for k in range(1, 4)]; e = .013
    for x, y, u, v in Q:
        P = [(0, .07), (.07 if bauch else 0, .26), (.05 if bauch else 0, .42), (0, .6), (0, h - .03)]
        for (o0, z0), (o1, z1) in zip(P, P[1:]):
            a, c = (x + u * o0, y + v * o0, z0), (x + u * o1, y + v * o1, z1)
            b.face([(a[0] - e, a[1] - e, z0), (a[0] + e, a[1] - e, z0), (c[0] + e, c[1] - e, z1), (c[0] - e, c[1] - e, z1)], col); b.face([(a[0] + e, a[1] - e, z0), (a[0] + e, a[1] + e, z0), (c[0] + e, c[1] + e, z1), (c[0] + e, c[1] - e, z1)], col)
def balkon(b, w=1.7, tief=.72, platte=HELL, farben=None, col=EISEN):
    b.use('glatt').box((0, -tief / 2, -.14), (w, tief, .14), platte, .035, 'h')
    if b.fein:
        for x in (-w / 2 + .22, w / 2 - .22): b.platte([(x - .07, -.62), (x + .07, -.62), (x + .07, -.14), (x - .07, -.14)], -.12, 0, platte); b.box((x, -tief * .36, -.3), (.14, tief * .6, .17), platte, .03, 'ho')
    gelaender(b, w - .1, tief=tief - .06, col=col)
    if farben:
        with b.an(0, -tief + .1, .42): blumen(b, w - .25, farben, .2, '#6b4630')
def markise(b, w=2.4, aus=1.05, h=.55, n=7, fall=.2):
    """Gestreifte Markise in Akzentfarbe, die vordere Kante weht. _mat.x = wie stark sich der Stoff bewegt"""
    X = lambda ws: [(q, 0, 0, .75) for q in ws]; XA = lambda ws: [(q, 0, 1, .75) for q in ws]
    if not b.fein: n = 3
    for i in range(n):
        a, c = -w / 2 + i * w / n, -w / 2 + (i + 1) * w / n; f, k = ('#ffffff', X) if i % 2 else ('A1', XA)
        b.face([(a, -aus, 0), (c, -aus, 0), (c, -aus * .5, h * .42), (a, -aus * .5, h * .42)], f, X=k((.35, .35, .15, .15))); b.face([(a, -aus * .5, h * .42), (c, -aus * .5, h * .42), (c, 0, h), (a, 0, h)], f, X=k((.15, .15, 0, 0)))
        if b.fein: m = (a + c) / 2; d = (c - a) / 2; b.face([(a, -aus, -fall * .55), (m - d * .55, -aus - .01, -fall * .93), (m, -aus - .01, -fall), (m + d * .55, -aus - .01, -fall * .93), (c, -aus, -fall * .55), (c, -aus, 0), (a, -aus, 0)], f, X=k((.8, 1, 1, 1, .8, .35, .35)))
        else: b.face([(a, -aus, -fall), (c, -aus, -fall), (c, -aus, 0), (a, -aus, 0)], f, X=k((1, 1, .3, .3)))
    b.face([(w / 2, -aus, -fall * .6), (w / 2, 0, -.02), (w / 2, 0, h), (w / 2, -aus * .5, h * .42), (w / 2, -aus, 0)], 'A.9', X=XA((.6, 0, 0, .1, .3)))
    if b.fein: b.use('eisen').rohr([(-w / 2, -aus, 0), (w / 2, -aus, 0)], .022, EISEN, 5); [b.rohr([(x, -aus, 0), (x, -.02, -.35)], .016, EISEN, 4) for x in (-w / 2 + .05, w / 2 - .05)]
def ausleger(b, col='A1', aus=.95, form='muenze'):
    """Schild an einem geschmiedeten Arm quer zur Straße"""
    if not b.fein: b.use('lack').box((0, -aus * .62, -.5), (.06, .5, .5), col, weg='h'); return
    b.use('eisen').rohr([(0, 0, .1), (0, -aus, .1)], .022, EISEN, 5); b.rohr([(0, 0, .42), (0, -aus * .3, .4), (0, -aus * .62, .24), (0, -aus * .9, .12)], .016, EISEN, 5); b.kugel((0, -aus, .1), .04, GOLD, 6)
    n = 12; b.rohr([(0, -aus * .3 + .1 * math.cos(2 * math.pi * i / n), .23 + .1 * math.sin(2 * math.pi * i / n)) for i in range(n)], .012, EISEN, 4, True)
    for y in (-aus * .42, -aus * .82): b.rohr([(0, y, .1), (0, y, .0)], .01, EISEN, 4)
    with b.an(0, -aus * .62, -.3):
        if form == 'brezel':
            b.use('lack'); P = [(.0, -.24), (.17, -.2), (.29, -.03), (.23, .15), (.08, .16), (-.03, .02), (-.17, -.17), (-.13, -.25)]
            for g in (-1, 1): b.rohr([(g * .02, y * 1.05, z) for y, z in P] if g > 0 else [(-.02, -y * 1.05, z) for y, z in P], [.03, .045, .055, .055, .05, .045, .035, .028], '#c9762c', 6)
        else:
            b.use('lack').dreh([(0, -.03), (.3, -.03), (.3, .03), (0, .03)], col, 18, ry=90); b.use('gold').dreh([(.27, .03), (.27, .045), (.31, .045), (.31, -.045), (.27, -.045), (.27, -.03)], GOLD, 18, ry=90)
            for z, w in ((-.13, .3), (.09, .3)): b.box((0, 0, z), (.085, w, .035), GOLD, weg='hu')
            for y in (-.09, 0, .09): b.box((0, y, -.09), (.08, .035, .17), GOLD, weg='hou')
            b.face([(.045, -.17, .13), (.045, .17, .13), (.045, 0, .22)], GOLD)
def gaube(b, w=1.0, h=1.05, tief=1.3, dachf='#50616f', wand='W1', rahmen=HELL, form='giebel', muster='ziegel'):
    """Dachgaube, steht mit der Vorderseite bei y = 0"""
    b.use('putz').wand(-w / 2, w / 2, 0, h, [(0, .1, w * .62, h * .8)], wand, .1); [b.face(P, wand) for P in ([(w / 2, 0, 0), (w / 2, tief, 0), (w / 2, tief, h), (w / 2, 0, h)], [(-w / 2, tief, 0), (-w / 2, 0, 0), (-w / 2, 0, h), (-w / 2, tief, h)])]
    with b.an(0, 0, .1): fenster(b, w * .62, h * .8, rahmen, .1, (1, 1), bank=rahmen)
    if form == 'giebel':
        o = .13; g = w * .48; b.use('putz').face([(-w / 2, 0, h), (w / 2, 0, h), (0, 0, h + g)], wand)
        for s in (-1, 1):
            q = [(s * (w / 2 + o), h - o * .96), (0, h + g + .04), (0, h + g + .14), (s * (w / 2 + o + .07), h - o * .96 + .03)]; b.use('holz').face([(x, -.16, z) for x, z in (q if s < 0 else q[::-1])], rahmen)
            a, c = q[3], q[2]; b.use(muster).face([(a[0], -.16, a[1]), (c[0], -.16, c[1]), (c[0], tief, c[1]), (a[0], tief, a[1])] if s < 0 else [(c[0], -.16, c[1]), (a[0], -.16, a[1]), (a[0], tief, a[1]), (c[0], tief, c[1])], dachf)
    else:
        n = 8 if b.fein else 4; o = .1; P = [((w / 2 + o) * math.cos(math.pi * i / n), h + .3 * math.sin(math.pi * i / n)) for i in range(n + 1)]; b.use('putz').face([(w / 2 * math.cos(math.pi * i / n), 0, h + .24 * math.sin(math.pi * i / n)) for i in range(n + 1)][::-1], wand)
        for (x0, z0), (x1, z1) in zip(P, P[1:]): b.use('kupfer').face([(x0, -.14, z0), (x0, tief, z0), (x1, tief, z1), (x1, -.14, z1)], dachf, [norm((x0, 0, (z0 - h) * 4 + .2)), norm((x0, 0, (z0 - h) * 4 + .2)), norm((x1, 0, (z1 - h) * 4 + .2)), norm((x1, 0, (z1 - h) * 4 + .2))]); b.use('glatt').face([(x0, -.14, z0), (x1, -.14, z1), (x1 * .86, -.14, z1 - .07), (x0 * .86, -.14, z0 - .07)], rahmen)
def kamin(b, w=.62, d=.5, h=1.5, col='#b4614a'):
    b.use('quader').box((0, 0, 0), (w, d, h), col, .02, 'uhl'); b.use('glatt').box((0, 0, h), (w + .16, d + .16, .1), '#cbbca6', .025, 'u')
    if b.fein: b.box((0, 0, h - .22), (w + .08, d + .08, .08), '#cbbca6', .02, 'u'); [b.use('ziegel').dreh([(.1, h + .1), (.085, h + .4), (.11, h + .42), (.11, h + .47), (.07, h + .47), (.07, h + .3)], '#c9704f', 8, c=(x, 0, 0)) for x in (-.15, .15)]
def quader_ecke(b, x, y, z0, z1, col, g=1, h=.36):
    """Eckquader, abwechselnd breit und schmal"""
    if not b.fein: b.use('glatt').box((x - g * .2, y - .03 + .2, z0), (.4 + .06, .46, z1 - z0), col, weg='hou'); return
    n = int((z1 - z0) / h); b.use('glatt')
    for i in range(n): a = .42 if i % 2 else .28; e = .28 if i % 2 else .42; b.box((x - g * (a / 2 - .04), y + e / 2 - .04, z0 + i * h + .012), (a, e, h - .03), col, .03, 'hou' + ('l' if g > 0 else 'r'))
def tuer(b, w=.95, h=2.05, col='A1', rahmen=HELL, stufen=1, tief=.28, licht=True):
    """Haustür mit Oberlicht in einem Loch von w × (h + .45)"""
    H = h + (.42 if licht else 0)
    if not b.fein: b.use('holzv').face([(-w / 2, -.02, 0), (w / 2, -.02, 0), (w / 2, -.02, h), (-w / 2, -.02, h)], col); b.glas(w, H - h, LADEN, y=-.02, z=h) if licht else 0; return
    b.use('holzv').box((0, tief - .02, 0), (w, .08, h), col, weg='hlru')
    for x in (-w * .23, w * .23):
        for z, k in ((.16, .62), (.92, .3)): b.box((x, tief - .075, z), (w * .34, .05, k), col, .02, 'hu')
        b.glas(w * .3, .5, LADEN, x=x, y=tief - .07, z=1.36); b.use('holzv')
    b.use('gold').kugel((w * .06, tief - .13, 1.0), .05, GOLD, 8)
    if licht: b.use('lack').box((0, tief - .08, h), (w, .12, .07), rahmen, .015, 'h'); b.glas(w, H - h - .07, LADEN, y=tief - .03, z=h + .07)
    for i in range(stufen): b.use('stein').box((0, -.1 - i * .28 + .1, -.17 * (i + 1) + .0), (w + .5 + i * .3, .5 + i * .3, .17), '#cfc6b6', .03, 'hu')
def schaufenster(b, w=2.3, h=1.9, rahmen='A1', art=LADEN, teil=2, kopf=True):
    """Ladenfront: Holzrahmen, Sockel, große Scheiben. Loch: w × h ab z = .5"""
    if not b.fein:
        b.glas(w, h, art, y=-.03, z=.5); b.use('lack'); [b.box((x, -.02, .3), (.14, .1, h + .4), rahmen, weg='hou') for x in (-w / 2, w / 2)]; b.box((0, -.02, h + .5), (w + .2, .16, .36), rahmen, weg='h'); return
    b.use('lack').box((0, -.03, .16), (w + .1, .14, .34), rahmen, .02, 'hu'); b.box((0, -.05, .48), (w + .2, .2, .07), rahmen, .02, 'h')
    for x in (-w / 2 - .02, w / 2 + .02): b.box((x, -.05, .16), (.17, .2, h + .4), rahmen, .025, 'hu'); b.box((x, -.09, .3), (.09, .16, h - .1), rahmen, .02, 'h')
    b.glas(w, h, art, y=.06, z=.5)
    for i in range(teil - 1): b.box((-w / 2 + (i + 1) * w / teil, .02, .5), (.06, .1, h), rahmen, weg='hou')
    b.box((0, .02, .5 + h * .76), (w, .08, .05), rahmen, weg='hlr')
    if kopf:
        b.box((0, -.06, h + .5), (w + .24, .22, .4), rahmen, .03, 'h'); b.zug([(0, 0), (.06, .02), (.1, .08), (0, .08)], [(-w / 2 - .14, -.12), (w / 2 + .14, -.12)], HELL, z=h + .9)
        b.use('gold'); n = 7
        for i in range(n): b.box((-w * .3 + i * w * .6 / (n - 1), -.18, h + .6), (.13 if i % 3 else .16, .03, .17 if i % 2 else .2), GOLD, .01, 'h')
def efeu(b, punkte, n, r=(.1, .17), farben=('#3f8f45', '#57a84a', '#2f7a42', '#79bd55')):
    """Blätter auf einer Wand. punkte(u, v) -> Punkt, Normale oder None"""
    if not b.fein: n = n // 9; r = (r[0] * 2.4, r[1] * 2.6)
    b.use('blatt'); q = b.rnd; k = 0
    while k < n:
        p = punkte(q.random(), q.random());
        if p is None: continue
        o, nn = p; nn = np.array(nn, float) + [q.uniform(-.45, .45) for _ in range(3)]; blatt(b, np.array(o) + np.array(p[1]) * q.uniform(.02, .12), nn, q.uniform(*r), farben[k % len(farben)], q.uniform(-60, 60) + 180); k += 1
def rinne(b, x0, x1, y, z, col='#8a969c', rohr=True, unten=.3, wand=0):
    if not b.fein: return
    n = 5; b.use('kupfer').zug([(-.0, 0), *[(.075 - .075 * math.cos(math.pi * i / n), -.075 * math.sin(math.pi * i / n)) for i in range(1, n)], (.15, 0), (.165, .015)], [(x0, y), (x1, y)], col, z=z, rund=True, enden=True)
    if rohr: b.rohr([(x1 - .12, y - .07, z - .06), (x1 - .12, y - .07, z - .2), (x1 - .1, wand - .07, z - .5), (x1 - .1, wand - .07, unten)], .045, col, 6)

# ---------- Stuttgart ----------
@neu()
def altbau2(b):  # Eckhaus mit rundem Turm und Kupferhaube
    w, d, g, e, n = 5.1, 4.6, 2.95, 1.92, 4; y = -d / 2; h = g + n * e; xr = w / 2; tx, ty, tr = xr - .72, y + .3, .98
    lx = -xr + .1
    # Erdgeschoss aus Quadern mit Laden und Tür
    with b.an(0, y, 0, m='quader'): b.wand(-xr, xr, 0, g, [(-1.05, .5, 2.4, 1.75), (.98, .17, .95, 2.2)], 'W.86', .28)
    with b.an(xr, 0, 0, rz=90, m='quader'): b.wand(y, -y, 0, g, [(.4, 1.0, .9, 1.3)], 'W.86', .17); b.use('putz')
    with b.an(-1.05, y, 0): schaufenster(b, 2.4, 1.75, 'A1')
    with b.an(.98, y, .17): tuer(b, .95, 1.8, 'A.8')
    with b.an(-1.05, y - .16, 2.46): markise(b, 2.7, 1.05, .5, 9)
    with b.an(xr, .4, 1.0, rz=90): fenster(b, .9, 1.3, art=LADEN)
    # Obergeschosse
    F = [(x, g + .42 + i * e, .82, 1.2) for i in range(n) for x in (-1.75, -.35)]
    with b.an(0, y, 0, m='putz'): b.wand(-xr, xr, g, h, F, 'W1')
    with b.an(xr, 0, 0, rz=90, m='putz'): b.wand(y, -y, g, h, [(1.1, g + .42 + i * e, .72, 1.15) for i in range(n)], 'W1')
    for i in range(n):
        z = g + .42 + i * e
        with b.an(-.35, y, z): fenster(b, .82, 1.2, sturz=('giebel', 'gerade', 'gerade', None)[i], kasten=(ROT, '#ffffff', ROSA) if i == 1 else None)
        with b.an(-1.75, y, z): fenster(b, .82, 1.2, sturz=('giebel', 'gerade', 'gerade', None)[i])
        with b.an(xr, 1.1, z, rz=90): fenster(b, .72, 1.15, teil=(1, 1))
        if i in (0, 2):
            with b.an(-1.05, y, z - .1): balkon(b, 2.35, .7, farben=(ROSA, ROT, '#ffffff') if i else (GELB, '#ffffff'))
    b.use('glatt'); G = [(0, 0), (.1, .03), (.12, .1), (.2, .14), (.2, .22), (0, .26)]; ecke = [(-xr, y), (xr, y), (xr, -y)]
    b.zug(G, ecke, HELL, z=g - .12, schritt=1.2)
    if b.fein: b.zug([(0, 0), (.06, .02), (.06, .09), (0, .11)], ecke, HELL, z=g + e * 2 - .02, schritt=1.5)
    quader_ecke(b, -xr, y, g + .2, h - .3, HELL, -1)
    # Hauptgesims mit Zahnschnitt
    b.use('glatt').zug([(0, -.34), (.07, -.3), (.07, -.16), (.2, -.12), (.34, 0), (.4, .02), (.4, .1), (0, .14)], ecke, HELL, z=h, schritt=1.2)
    if b.fein: [b.box((-xr + .15 + i * .22, y - .13, h - .27), (.11, .13, .13), HELL, weg='ho') for i in range(16)]
    # Mansarddach
    pr = [(.32, .1), (.1, .55), (-.12, 1.15), (-.3, 1.95), (-.42, 2.05), (-1.9, 2.55)]; zd = h
    Q = [(-xr, y), (xr, y), (xr, -y), (-xr, -y)]; G = []
    for o, z in pr: G.append([(-xr - (0 if 1 else o), y - o, zd + z), (xr + o, y - o, zd + z), (xr + o, -y, zd + z), (-xr, -y, zd + z)])
    dachf = '#5d7486'; b.use('ziegel'); G = np.array(G)
    for j in range(len(pr) - 1):
        for k in range(2): b.face([G[j, k], G[j, k + 1], G[j + 1, k + 1], G[j + 1, k]], dachf)
    b.face(G[-1], dachf); b.use('kupfer').zug([(-.05, 1.9), (.05, 1.93), (.07, 2.02), (-.05, 2.08)], [(-xr, y + .3), (xr - .3, y + .3), (xr - .3, -y)], '#7fb9a4', z=zd, rund=True)
    with b.an(-1.05, y - .02, zd + .34): gaube(b, 1.05, 1.1, 1.0, '#7fb9a4', form='rund')
    with b.an(xr + .02, .9, zd + .34, rz=90): gaube(b, .95, 1.05, 1.0, '#7fb9a4', form='rund')
    with b.an(-1.7, .6, zd + 2.3): kamin(b, .7, .5, 1.1)
    # Turm
    sn = 16 if b.fein else 8
    with b.an(tx, ty, 0):
        b.use('glatt').dreh([(.06, g - .95), (.2, g - .8), (.24, g - .62), (.5, g - .42), (.84, g - .2), (tr + .06, g - .12), (tr + .1, g + .05), (tr, g + .12)], HELL, sn, 35)
        for i in range(n + 1):
            z0 = g + .12 + (i * e if i else 0); z = g + .42 + i * e
            if i == n: b.use('putz').dreh([(tr, h - .1), (tr, h + 1.55)], 'W1', sn); z = h + .3
            else: b.use('putz').dreh([(tr, g + .1 + i * e), (tr, g + .1 + i * e + e)], 'W1', sn)
            for a in (-62, -2):  # Fenster rund um den Turm, zur Straße und zur Spielerin
                with b.an(rz=a + 0):
                    with b.an(0, -tr * math.cos(math.pi / sn) - .0, z):
                        ww, hh = .62, 1.2 if i < n else 1.0
                        if b.fein:
                            b.use('glatt'); f = .09
                            for x, zz, bw, bh in ((-ww / 2 - f / 2, -.05, f, hh + .1), (ww / 2 + f / 2, -.05, f, hh + .1), (0, hh, ww + .24, .1), (0, -.12, ww + .26, .1)): b.box((x, .0, zz), (bw, .2, bh), HELL, .02, 'h')
                            b.use('lack'); b.box((0, -.03, 0), (.045, .06, hh), HELL, weg='hou'); b.box((0, -.03, hh * .66), (ww, .06, .045), HELL, weg='hlr'); b.glas(ww, hh, y=-.012)
                        else: b.glas(ww, hh, y=-.03)
            if i < n and b.fein: b.use('glatt').dreh([(tr, z + 1.36), (tr + .05, z + 1.38), (tr + .05, z + 1.46), (tr, z + 1.48)], HELL, sn, 20)
        b.use('glatt').dreh([(tr, h + 1.4), (tr + .1, h + 1.46), (tr + .24, h + 1.62), (tr + .24, h + 1.72), (tr, h + 1.74)], HELL, sn, 30)
        z = h + 1.72; b.use('kupfer').dreh([(tr + .16, z), (tr + .05, z + .12), (tr + .02, z + .4), (tr - .04, z + .72), (tr - .24, z + 1.08), (tr - .58, z + 1.36), (tr - .72, z + 1.55), (tr - .7, z + 1.72), (tr - .78, z + 1.98), (.07, z + 2.5), (.035, z + 3.1)], '#7cc0a8', sn, 50)
        b.use('gold').kugel((0, 0, z + 2.62), .13, GOLD, 8); b.kugel((0, 0, z + 3.12), .07, GOLD, 6)
        if b.fein: X = [(q, 0, 1, .75) for q in (.0, .5, 1, .55, 0)]; b.face([(.03, 0, z + 2.78), (.4, 0, z + 2.76), (.78, 0, z + 2.92), (.4, 0, z + 3.04), (.03, 0, z + 3.04)], 'A1', X=X); b.face([(.03, 0, z + 2.78), (.4, 0, z + 2.76), (.78, 0, z + 2.92), (.4, 0, z + 3.04), (.03, 0, z + 3.04)][::-1], 'A1', X=X[::-1])
    gehweg(b, w, y); huelle(b, w, d, h)
@neu()
def altbau1(b):  # Bürgerhaus mit Erker und geschweiftem Giebel, unten ein Café
    w, d, g, e, n = 5.1, 4.6, 2.95, 1.92, 3; y = -d / 2; h = g + n * e; xr = w / 2; ex, ew, et = .55, 1.9, .62
    with b.an(0, y, 0, m='quader'): b.wand(-xr, xr, 0, g, [(.75, .5, 2.6, 1.75), (-1.55, .17, .95, 2.2)], 'W.8', .28)
    with b.an(xr, 0, 0, rz=90, m='quader'): b.wand(y, -y, 0, g, [(-.3, 1.0, 1.1, 1.3)], 'W.8', .17)
    with b.an(.75, y, 0): schaufenster(b, 2.6, 1.75, 'A1', teil=3)
    with b.an(-1.55, y, .17): tuer(b, .95, 1.8, 'A.8')
    with b.an(.75, y - .16, 2.46): markise(b, 2.9, 1.1, .5, 9)
    with b.an(xr, -.3, 1.0, rz=90): fenster(b, 1.1, 1.3, art=LADEN)
    with b.an(-1.0, y, 2.6): ausleger(b, 'A1', .85)
    lf = [(-1.72, g + .42 + i * e, .8, 1.2) for i in range(n)]
    with b.an(0, y, 0, m='putz'): b.wand(-xr, xr, g, h, lf + [(ex, g + .42 + 2 * e, 1.5, 1.2)], 'W1')
    with b.an(xr, 0, 0, rz=90, m='putz'): b.wand(y, -y, g, h, [(-.9, g + .42 + i * e, .72, 1.15) for i in range(n)] + [(1.0, g + .42 + i * e, .72, 1.15) for i in range(n)], 'W1')
    for i in range(n):
        z = g + .42 + i * e
        with b.an(-1.72, y, z): fenster(b, .8, 1.2, laden='A1', kasten=(ROT, ROSA, '#ffffff') if i != 1 else None, sturz='gerade')
        for yy in (-.9, 1.0):
            with b.an(xr, yy, z, rz=90): fenster(b, .72, 1.15)
    # Erker über zwei Stockwerke mit Kupferdach
    ez = g + .1; eh = 2 * e - .05; pf = [(ex - ew / 2 - .05, y), (ex - ew / 2 + .3, y - et), (ex + ew / 2 - .3, y - et), (ex + ew / 2 + .05, y)]
    b.use('glatt').zug([(-.5, -.55), (-.18, -.32), (-.1, -.12), (.1, -.06), (.1, .06), (0, .1)], pf, HELL, z=ez, rund=False, enden=False)
    seiten = [(pf[0], pf[1]), (pf[1], pf[2]), (pf[2], pf[3])]
    for k, (a, c) in enumerate(seiten):
        a, c = np.array(a), np.array(c); L = np.linalg.norm(c - a); rz = math.degrees(math.atan2(*(c - a)[::-1])); mx, my = (a + c) / 2
        with b.an(mx, my, 0, rz=rz, m='putz'):
            fw = L - .3; b.wand(-L / 2, L / 2, ez + .05, ez + eh, [(0, g + .42 + i * e, fw, 1.2) for i in range(2)], 'W.95', .1)
            for i in range(2):
                with b.an(0, 0, g + .42 + i * e): fenster(b, fw, 1.2, tief=.1, teil=(1, 1) if k == 1 else (0, 1), bank=None)
            b.use('lack').box((0, -.02, ez + .1), (fw, .06, .3), 'A.9', .02, 'h'); b.box((0, -.02, ez + e + .02), (fw, .06, .3), 'A.9', .02, 'h')
    b.use('glatt').zug([(0, -.05), (.1, 0), (.14, .1), (0, .12)], pf, HELL, z=ez + e - .12, enden=False); b.zug([(0, -.1), (.1, -.02), (.2, .06), (.2, .14), (0, .16)], pf, HELL, z=ez + eh, enden=False)
    b.use('kupfer').zug([(.18, .14), (.02, .32), (-.25, .46), (-.6, .52)], pf, '#7cc0a8', z=ez + eh, rund=True, enden=False)
    with b.an(ex, y, g + .42 + 2 * e): fenster(b, 1.5, 1.2, teil=(2, 1), sturz='giebel')
    ecke = [(-xr, y), (xr, y), (xr, -y)]; quader_ecke(b, xr, y, g + .2, h - .3, HELL, 1); quader_ecke(b, -xr, y, g + .2, h - .3, HELL, -1)
    b.use('glatt').zug([(0, 0), (.1, .03), (.12, .1), (.2, .14), (.2, .22), (0, .26)], ecke, HELL, z=g - .12, schritt=1.4)
    b.zug([(0, -.3), (.07, -.26), (.07, -.12), (.2, -.08), (.3, 0), (.36, .02), (.36, .1), (0, .14)], ecke, HELL, z=h, schritt=1.4)
    # Satteldach, First längs der Straße
    df = '#c9583f'; dh = 2.5; b.use('ziegel')
    P = [(-d / 2 - .34, .1), (-d / 2 + .25, .48), (0, dh)]
    for (y0, z0), (y1, z1) in zip(P, P[1:]): b.quads([[(x, y0, h + z0) for x in np.linspace(-xr, xr + .15, 4)], [(x, y1, h + z1) for x in np.linspace(-xr, xr + .15, 4)]], df)
    b.face([(xr, y, h + .1), (xr, -y, h + .1), (xr, 0, h + dh - .1)], 'W.9'); b.face([(xr + .15, 0, h + dh), (xr + .15, -y + .3, h + .1), (-xr, -y + .3, h + .1), (-xr, 0, h + dh)], df)
    b.use('ziegel').rohr([(-xr, 0, h + dh), (xr + .18, 0, h + dh)], .1, '#b34a35', 6)
    with b.an(-1.7, y + .55, h + .55): gaube(b, 1.0, .95, 1.3, df)
    # Geschweifter Giebel über dem Erker
    G = [(1.25, 0), (1.25, .35), (1.02, .5), (.98, .95), (.72, 1.12), (.62, 1.5), (.3, 1.68), (.26, 1.95), (0, 2.15)]; U = [(x, z) for x, z in G] + [(-x, z) for x, z in G[-2::-1]]
    with b.an(ex, y - .02, h + .12):
        b.use('putz').platte(U, -.02, .5, 'W1'); b.use('glatt')
        for g_ in (-1, 1):
            for (x0, z0), (x1, z1) in zip(G, G[1:]): m = norm((abs(z1 - z0) + .001, abs(x1 - x0))) * .09; b.quads([[(g_ * x0, -.1, z0), (g_ * x1, -.1, z1)][::g_], [(g_ * (x0 + m[0]), -.1, z0 + m[1]), (g_ * (x1 + m[0]), -.1, z1 + m[1])][::g_], [(g_ * (x0 + m[0]), .5, z0 + m[1]), (g_ * (x1 + m[0]), .5, z1 + m[1])][::g_]], HELL)
        for x, z in ((-1.25, .42), (1.25, .42), (0, 2.22)): b.use('gold').kugel((x, .1, z + .08), .12, GOLD, 8)
        with b.an(0, 0, .28): b.glas(.9, 1.0, y=-.04, bogen=True); b.use('glatt').box((0, -.06, -.1), (1.1, .14, .1), HELL, .02, 'h'); b.use('lack').box((0, -.06, 0), (.05, .04, .95), HELL, weg='hou'); b.box((0, -.06, .5), (.86, .04, .05), HELL, weg='hlr')
        if b.fein: b.use('glatt').quads(np.array([[(q * math.cos(a), yy, .83 + q * math.sin(a)) for q, yy in ((.45, -.03), (.47, -.09), (.56, -.09), (.58, -.02))] for a in np.linspace(math.pi, 0, 9)])[:, ::-1], HELL)
    with b.an(1.9, .7, h + 1.2): kamin(b, .6, .5, 1.7)
    if b.fein: rinne(b, -xr, -.8, y - .34, h + .12, rohr=False)
    efeu(b, lambda u, v: ((-xr + .05 + u * (.5 + .5 * v), y - .03, .2 + 5.6 * v), (0, -1, .15)) if u * .9 + v * .6 < 1.05 - .3 * math.sin(v * 9) else None, 110)
    gehweg(b, w, y); huelle(b, w, d, h)
@neu()
def altbau3(b):  # Klinkerhaus mit Rundbogenfenstern, langem Balkon und Bäckerei
    w, d, g, e, n = 5.1, 4.6, 2.95, 2.0, 3; y = -d / 2; h = g + n * e; xr = w / 2; ST = '#f0e2c6'
    with b.an(0, y, 0, m='quader'): b.wand(-xr, xr, 0, g, [(-.62, .5, 2.7, 1.75), (1.7, .17, .95, 2.2)], '#e6d4b4', .28)
    with b.an(xr, 0, 0, rz=90, m='quader'): b.wand(y, -y, 0, g, [(-.2, 1.0, 1.1, 1.3)], '#e6d4b4', .17)
    with b.an(-.62, y, 0): schaufenster(b, 2.7, 1.75, 'A1', teil=2)
    with b.an(1.7, y, .17): tuer(b, .95, 1.8, 'A.7')
    with b.an(-.62, y - .16, 2.46): markise(b, 3.0, 1.0, .5, 9)
    with b.an(1.12, y, 2.62): ausleger(b, 'A1', .9, 'brezel')
    with b.an(xr, -.2, 1.0, rz=90): fenster(b, 1.1, 1.3, art=LADEN)
    X = (-1.7, 0, 1.7)
    with b.an(0, y, 0, m='backstein'):
        b.wand(-xr, xr, g, h, [(x, g + .4 + i * e, .92, 1.36) for i in range(n) for x in X], 'W.75', .17)
        for i in range(n if b.fein else 0):  # Zwickel über den Rundbögen
            for x in X:
                z = g + .4 + i * e + .9; q = 5
                for s in (-1, 1):
                    A = [(x + s * .46 * math.cos(math.pi / 2 * k / q), 0, z + .46 * math.sin(math.pi / 2 * k / q)) for k in range(q + 1)]; o = (x + s * .46, 0, z + .46)
                    for a, c in zip(A, A[1:]): b.face([o, c, a] if s > 0 else [o, a, c], 'W.75', (0, -1, 0))
    with b.an(xr, 0, 0, rz=90, m='backstein'): b.wand(y, -y, g, h, [(yy, g + .42 + i * e, .72, 1.2) for i in range(n) for yy in (-1.0, .9)], 'W.75')
    for i in range(n):
        z = g + .4 + i * e
        for j, x in enumerate(X):
            with b.an(x, y, z): fenster(b, .92, 1.36, bogen=True, sturz='bogen', zier=ST, bank=ST, kasten=(GELB, ROT, '#ffffff') if i == 2 and j != 1 else (ROSA, '#ffffff', ROSA) if i == 0 and j == 1 else None)
        for yy in (-1.0, .9):
            with b.an(xr, yy, g + .42 + i * e, rz=90): fenster(b, .72, 1.2)
    with b.an(0, y, g + 1.32 + .95): balkon(b, 4.5, .78, ST, (ROT, ROSA, '#ffffff', ROT))
    ecke = [(-xr, y), (xr, y), (xr, -y)]
    for x in (-xr + .17, xr - .17): b.use('glatt').box((x, y - .03, g + .1), (.36, .14, h - g - .4), ST, .03, 'hou')
    b.use('glatt').zug([(0, 0), (.12, .03), (.14, .12), (.22, .16), (.22, .24), (0, .28)], ecke, ST, z=g - .12, schritt=1.4)
    b.zug([(0, -.42), (.06, -.38), (.06, -.2), (.2, -.12), (.36, 0), (.42, .02), (.42, .12), (0, .16)], ecke, ST, z=h, schritt=1.4)
    if b.fein:
        for i in range(12): b.box((-xr + .3 + i * .41, y - .17, h - .33), (.13, .22, .24), ST, .02, 'ho')
    df = '#6a5a66'; pr = [(.34, .12), (.08, .6), (-.16, 1.25), (-.36, 2.0), (-.5, 2.1), (-2.2, 2.7)]
    G = np.array([[(-xr, y - o, h + z), (0, y - o, h + z), (xr + o, y - o, h + z), (xr + o, -y, h + z)] for o, z in pr]); b.use('schindel')
    for j in range(len(pr) - 1): [b.face([G[j, k], G[j, k + 1], G[j + 1, k + 1], G[j + 1, k]], df) for k in range(3)]
    b.face(G[-1], df); b.use('kupfer').zug([(-.05, 1.94), (.06, 1.98), (.08, 2.07), (-.05, 2.13)], [(-xr, y + .36), (xr - .36, y + .36), (xr - .36, -y)], '#8a969c', z=h, rund=True)
    for x in (-1.45, 0, 1.45):
        with b.an(x, y - .02, h + .36): gaube(b, 1.0, 1.05, .95, df, ST if x else 'W.8', ST, 'rund' if x else 'giebel', 'schindel')
    with b.an(-1.5, .7, h + 2.3): kamin(b, .8, .5, 1.1)
    if b.fein: rinne(b, -xr, xr, y - .4, h + .12, unten=3.2)
    gehweg(b, w, y); huelle(b, w, d, h)

# ---------- Ulm: Fachwerk ----------
def balken(b, x0, z0, x1, z1, col, t=.15, y=-.06, k=.018):
    L = math.hypot(x1 - x0, z1 - z0); a = math.degrees(math.atan2(z1 - z0, x1 - x0))
    with b.an((x0 + x1) / 2, y / 2, (z0 + z1) / 2, ry=-a): b.box((0, 0, -t / 2), (L, abs(y), t), col, k, 'hlr')
def fach(b, xs, z0, z1, col, loch, muster, bruest=.62):
    """Fachwerk vor der Wand: Ständer, Riegel und Streben. muster: ein Zeichen je Feld: x / \\\\ r (Raute) m (Mannfigur) - (leer)"""
    l, r = xs[0], xs[-1]
    for z in (z0 + .08, z1 - .08): balken(b, l, z, r, z, col, .17)
    for i, x in enumerate(xs): balken(b, x + (.07 if i == 0 else -.07 if i == len(xs) - 1 else 0), z0 + .16, x + (.07 if i == 0 else -.07 if i == len(xs) - 1 else 0), z1 - .16, col, .15)
    if not b.fein: return
    zb = z0 + bruest
    for i, (a, c, q) in enumerate(zip(xs, xs[1:], muster)):
        m = (a + c) / 2; f = i in loch
        if f or q in 'xr': balken(b, a, zb, c, zb, col, .12, -.055)
        o = zb if f or q in 'xr' else z1 - .16; u = z0 + .16
        if q in 'x/': balken(b, a + .05, u, c - .05, o, col, .1, -.045, 0)
        if q in 'x\\': balken(b, a + .05, o, c - .05, u, col, .1, -.05, 0)
        if q == 'r': [balken(b, *p, col, .09, -.05, 0) for p in ((a + .05, (u + o) / 2, m, u), (m, u, c - .05, (u + o) / 2), (c - .05, (u + o) / 2, m, o), (m, o, a + .05, (u + o) / 2))]
        if q == 'm': balken(b, m, u, a + .08, o, col, .11, -.05, 0); balken(b, m, u, c - .08, o, col, .11, -.05, 0)
def satteldach(b, prof, y0, y1, col, ort=HELL, dick=.16, first='#a8452f', kopf=True):
    """Dach mit Giebel zur Straße. prof = [(x, z)] vom First nach außen"""
    ys = np.linspace(y0, y1, 4 if b.fein else 2)
    for s in (-1, 1):
        q = [(s * x, z) for x, z in prof]; b.use('ziegel'); G = np.array([[(x, yy, z) for yy in ys] for x, z in q]); b.quads(G if s < 0 else G[:, ::-1], col)
        u = [(x, z - dick) for x, z in q]; b.use('holz'); H = np.array([[(x, yy, z) for yy in (y0, y1)] for x, z in u]); b.quads(H[:, ::-1] if s < 0 else H, '#7a5138')
        V = np.array([[(x, y0 - .03, z + .02) for x, z in q], [(x, y0 - .03, z - .06) for x, z in u]]); [b.face([V[1][i], V[1][i + 1], V[0][i + 1], V[0][i]] if s > 0 else [V[1][i + 1], V[1][i], V[0][i], V[0][i + 1]], ort) for i in range(len(q) - 1)]
        x, z = q[-1]; b.use('glatt').face([(x, y0, z - dick), (x, y1, z - dick), (x, y1, z), (x, y0, z)] if s > 0 else [(x, y1, z - dick), (x, y0, z - dick), (x, y0, z), (x, y1, z)], '#8a5a44')
    x, z = prof[0]; b.use('ziegel').rohr([(0, y0 - .04, z), (0, y1, z)], .1, first, 6)
    if kopf: b.use('gold').kugel((0, y0 - .02, z + .24), .09, GOLD, 8); b.rohr([(0, y0 - .02, z), (0, y0 - .02, z + .2)], .03, GOLD, 5)
def giebelwand(b, w, z0, hoehe, y, col, loch=None):
    """Giebeldreieck in Streifen, damit Muster und Schatten fein genug sind"""
    b.use('putz'); n = 4 if b.fein else 1
    for i in range(n):
        a, c = i / n, (i + 1) / n; b.face([(-w / 2 * (1 - a), y, z0 + hoehe * a), (w / 2 * (1 - a), y, z0 + hoehe * a)] + ([(w / 2 * (1 - c), y, z0 + hoehe * c), (-w / 2 * (1 - c), y, z0 + hoehe * c)] if i < n - 1 else [(0, y, z0 + hoehe)]), col)
def fenster_vor(b, w, h, rahmen=HELL, **k):
    """Fenster, das vor der Wand sitzt (ohne Loch)"""
    with b.an(0, -.1, 0): fenster(b, w, h, rahmen, .1, **k)
    if b.fein: b.use('lack'); [b.box((x, -.05, -.04), (.07, .12, h + .1), rahmen, .015, 'h') for x in (-w / 2 - .02, w / 2 + .02)]; b.box((0, -.05, h), (w + .1, .12, .07), rahmen, .015, 'h')
def durchgang(b, y0, y1, xr, g):
    """Torbogen durch das Haus, dahinter ein Hof mit Mauer, Brunnen und Blumen"""
    B = 1.15
    if not b.fein: b.use('glatt').face([(-B, y0 - .02, 0), (B, y0 - .02, 0), (B, y0 - .02, 1.7), (B * .6, y0 - .02, 2.1), (-B * .6, y0 - .02, 2.1), (-B, y0 - .02, 1.7)], '#6a5140'); return
    n = 10; bogen = [(-B * math.cos(math.pi * i / n), 1.25 + .92 * math.sin(math.pi * i / n)) for i in range(n + 1)]
    for y, um in ((y0 - .02, 1), (y1, -1)):  # Zwickel über dem Bogen
        b.use('quader')
        for (a, u), (c, o) in zip(bogen, bogen[1:]): b.face([(a, y, u), (c, y, o), (c, y, 2.22), (a, y, 2.22)][::um], '#d9c7a6')
    r = [(-B, 0)] + bogen + [(B, 0)]; b.use('backstein')
    for (a, u), (c, o) in zip(r, r[1:]): b.face([(a, y0 - .02, u), (a, y1, u), (c, y1, o), (c, y0 - .02, o)], '#c79a78')
    # Keilsteine und Laterne im Durchgang
    for i in range(n + 1):
        a = math.pi * i / n; k = 1.16 if i == n // 2 else 1
        with b.an(-1.27 * math.cos(a), y0 - .05, 1.25 + 1.04 * math.sin(a), ry=math.degrees(a) - 90): b.use('quader').box((0, 0, -.13 * k), (.33, .16, .27 * k), '#e6d8bb', .02, 'h')
    b.use('eisen').rohr([(0, 0, 2.18), (0, 0, 1.95)], .012, EISEN, 4); b.use('lampe').dreh([(0, 1.7), (.07, 1.72), (.1, 1.92), (0, 1.95)], '#ffd48a', 6); b.use('immer').kugel((0, 0, 1.8), .05, '#ffb85a', 6)
    # Hof: helles Pflaster, Mauer mit Efeu, Fenster, Tür, Bäumchen
    H, X = y1 + 3.6, 2.6; b.use('quader').face([(-B, y0 - .2, .03), (B, y0 - .2, .03), (B, y1, .03), (-B, y1, .03)], '#cdbb9c'); b.face([(-X, y1, .03), (X, y1, .03), (X, H, .03), (-X, H, .03)], '#d8c8aa')
    b.use('putz').face([(-X, H, 0), (X, H, 0), (X, H, 3.3), (-X, H, 3.3)], '#ffe2ae'); b.face([(-X, y1, 0), (-X, H, 0), (-X, H, 3.0), (-X, y1, 3.0)], '#f6cfa0'); b.face([(X, H, 0), (X, y1, 0), (X, y1, 3.0), (X, H, 3.0)], '#f6cfa0'); b.use('ziegel').box((0, H, 3.25), (2 * X, .4, .14), '#d8553a')
    with b.an(.72, H - .02, .95): fenster_vor(b, .7, .95, kasten=(ROT, ROSA, '#ffffff'))
    with b.an(-.55, H - .3, .03): tuer(b, .8, 1.6, 'A1', stufen=1)
    efeu(b, lambda u, v: ((-1.7 + u * 3.3, H - .06, 1.7 + v * 1.5), (0, -1, .15)) if v > .45 + .4 * math.sin(u * 9) else None, 60)
    b.use('holz').dreh([(.2, 0), (.26, .34), (.2, .32)], '#8a5730', 9, c=(-.05, H - .9, .03)); b.rohr([(-.05, H - .9, .3), (-.05, H - .9, 1.0)], .03, '#7a5138', 5); r = random.Random(5); b.use('blatt')
    for i in range(70): a, t = r.uniform(0, 6.28), math.acos(r.uniform(-1, 1)); q = (math.sin(t) * math.cos(a), math.sin(t) * math.sin(a), math.cos(t)); blatt(b, (-.05 + .34 * q[0], H - .9 + .34 * q[1], 1.22 + .34 * q[2]), q, .1, ('#5fae4a', '#7cc45a', '#4a9440')[i % 3], r.uniform(0, 180))
    for i in range(12): a = r.uniform(0, 6.28); b.use('lack').kugel((-.05 + .36 * math.cos(a), H - .9 + .36 * math.sin(a), 1.22 + r.uniform(-.22, .22)), .045, '#ff9a2e', 5)
def erkerbau(b, y, z, h, holz, dachf, blum):
    """Kleiner Erker mit drei Seiten vor dem Fachwerk"""
    A, C, T = .82, .5, .52; g = [(-A, y), (-C, y - T), (C, y - T), (A, y)]; u, o = z + .12, z + h - .1
    for i, ((ax, ay), (cx, cy)) in enumerate(zip(g, g[1:])):
        L = math.hypot(cx - ax, cy - ay); w = math.degrees(math.atan2(cy - ay, cx - ax))
        with b.an((ax + cx) / 2, (ay + cy) / 2, 0, rz=w):
            f = (.62, .95) if i == 1 else (.32, .95); b.use('putz')
            if b.fein: b.wand(-L / 2, L / 2, u, o, [(0, z + .75, *f)], 'W1', .08)
            else: b.face([(-L / 2, 0, u), (L / 2, 0, u), (L / 2, 0, o), (-L / 2, 0, o)], 'W1')
            with b.an(0, 0, z + .75): fenster(b, *f, tief=.08, bank=holz if i != 1 else None, kasten=blum if i == 1 else None)
            b.use('holz'); [b.box((0, -.03, q), (L + .06, .1, .15), holz, .02, 'h') for q in (u - .04, o - .1)]; [b.box((s * L / 2, -.02, u), (.1, .1, o - u), holz, .02, 'h') for s in (-1, 1)]
    for r0, z0, r1, z1, c, m in ((1.0, u, .25, u - .55, holz, 'holz'), (1.14, o + .02, .0, o + .75, dachf, 'ziegel')):
        P, Q = [[(x * r, y + (yy - y) * r, q) for x, yy in g] for r, q in ((r0, z0), (r1, z1))]
        for i in range(3): k = [P[i], P[i + 1], Q[i + 1], Q[i]]; k = [p for j, p in enumerate(k) if np.linalg.norm(np.array(p) - k[j - 1]) > 1e-6]; b.use(m).face(k if m == 'ziegel' else k[::-1], c)
    b.use('gold').kugel((0, y - .02, o + .8), .07, GOLD, 6)
def fachwerkhaus(b, w, ober, giebel, muster, laden=False, erker=False, holz='#6a3d28', dachf='#d8553a', blum=(ROT, ROSA), efeu_n=0, d=4.6, gang=False):
    """ober = Zahl der Fachwerkgeschosse, jedes kragt etwas weiter vor"""
    g, e = 2.6, 2.15; y = -d / 2 + .3; xr = w / 2 - .08
    L = [(-.5 * w / 4.8, .5, 2.3, 1.55), (w / 2 - .85, .17, .92, 2.0)] if laden else [(-w * .3, .95, .72, 1.15), (0, .17, 1.0, 2.05), (w * .3, .95, .72, 1.15)]
    if gang: L = [(0, .0, 2.3, 2.2)]
    b_, zz = ('putz', 'W.98') if laden else ('quader', '#d9c7a6')
    with b.an(0, y, 0, m=b_): b.wand(-xr, xr, .0, g, L, zz, .2)
    with b.an(xr, 0, 0, rz=90, m=b_): b.wand(y, d / 2, 0, g, [(.3, .95, .8, 1.15)], zz, .17)
    with b.an(xr, .3, .95, rz=90): fenster(b, .8, 1.15, art=LADEN)
    if gang: durchgang(b, y, d / 2, xr, g)
    else: b.use('quader').box((0, y + .1, 0), (2 * xr + .12, .34, .4), '#b9ab96', .03, 'hu')
    if gang: pass
    elif laden:
        with b.an(L[0][0], y, 0): schaufenster(b, 2.3, 1.55, 'A1')
        with b.an(L[0][0], y - .14, 2.15): markise(b, 2.6, 1.0, .42, 9)
        with b.an(L[1][0], y, .17): tuer(b, .92, 1.62, 'A.8')
    else:
        with b.an(0, y, .17): tuer(b, 1.0, 1.65, 'A1', stufen=2)
        for x in (-w * .3, w * .3):
            with b.an(x, y, .95): fenster(b, .72, 1.15, laden='A1', kasten=blum)
    with b.an(w * .28 if laden else -w * .16 if not gang else w * .36, y, 2.35 if laden else 2.3): ausleger(b, 'A1', .85, 'brezel' if laden else 'muenze')
    felder = 5; vor = .0
    for k in range(ober):
        z0 = g + k * e; vor = .16 * (k + 1); yf = y - vor; ww = w / 2 + .03 * k; xs = [(-ww + 2 * ww * i / felder) for i in range(felder + 1)]; bw = xs[1] - xs[0]; loch = (1, 3) if felder == 5 else (0, 2)
        b.use('holz').box((0, yf + .3, z0 - .1), (2 * ww + .06, .7, .2), holz, .03, 'h')
        if b.fein: [b.use('holz').box((x, yf - .02, z0 - .24), (.13, .34, .15), holz, .03, 'ho') for x in np.linspace(-ww + .12, ww - .12, 9)]
        F = [((xs[i] + xs[i + 1]) / 2, z0 + .72, bw - .2, 1.02) for i in loch]
        with b.an(0, yf, 0, m='putz'): b.wand(-ww, ww, z0, z0 + e, F, 'W1', .12); fach(b, xs, z0 + .1, z0 + e, holz, loch, muster[k])
        for x, z, a, c in F:
            with b.an(x, yf, z): fenster(b, a, c, tief=.12, laden=None, kasten=blum if k == 0 else None, bank=None if k == 0 else holz)
        with b.an(ww, 0, 0, rz=90, m='putz'): b.wand(yf, d / 2, z0, z0 + e, [(.2, z0 + .72, .7, 1.0)], 'W.96', .12); fach(b, list(np.linspace(yf, d / 2, 5)), z0 + .1, z0 + e, holz, (), '/-x\\')
        with b.an(ww, .2, z0 + .72, rz=90): fenster(b, .7, 1.0, tief=.12)
    zt = g + ober * e; hg = giebel; yf = y - vor; ww = w / 2 + .03 * (ober - 1); steig = hg / ww
    # Giebel mit Fachwerk und Fenstern
    giebelwand(b, 2 * ww, zt, hg, yf, 'W1'); innen = lambda z: ww * (1 - (z - zt) / hg)
    with b.an(0, yf, 0):
        b.use('holz').box((0, -.06, zt - .1), (2 * ww + .1, .26, .2), holz, .03, 'h')
        for z, t in ((zt + .98, .13), (zt + hg * .62, .13)): balken(b, -innen(z) + .1, z, innen(z) - .1, z, holz, t)
        for x in (-.52, .52): balken(b, x, zt + .1, x, min(zt + hg * .62, zt + hg - abs(x) * steig), holz, .13)
        balken(b, 0, zt + hg * .62, 0, zt + hg - .15, holz, .13)
        if b.fein:
            for s in (-1, 1): balken(b, s * (ww * .82), zt + .1, s * .56, zt + .95, holz, .11, -.05, 0); balken(b, s * .56, zt + 1.05, s * (innen(zt + hg * .62) - .12), zt + hg * .6, holz, .1, -.05, 0) if hg > 2.6 else None; balken(b, s * .06, zt + hg * .66, s * innen(zt + hg * .8), zt + hg * .8, holz, .09, -.045, 0)
        with b.an(0, 0, zt + .2 + .0): fenster_vor(b, .8, .74 if hg < 2.7 else .9, kasten=blum if ober < 2 and not erker else None)
    o = .42; zf = zt + hg + .2; satteldach(b, [(0, zf), (ww * .55, zf - ww * .55 * steig), (ww * .9, zf - ww * .9 * steig + .02), (ww + o, zf - ww * .9 * steig - (ww * .1 + o) * steig * .62)], yf - .42, d / 2 + .1, dachf, holz)
    with b.an(w * .2, .55, zt + hg * .55): kamin(b, .55, .5, 1.9)
    if efeu_n: efeu(b, lambda u, v: ((-xr + u * 1.1, y - .03 - (vor if v > .52 else 0) * 1.05, .1 + v * 4.6), (0, -1, .15)) if u < .95 - v * .8 + .2 * math.sin(v * 12) else None, efeu_n)
    if gang and b.fein:
        b.use('glatt'); W, D = w / 2 - .1, d / 2
        for a, c, u, o in ((-W, -1.15, 0, zt), (1.15, W, 0, zt), (-1.15, 1.15, 2.2, zt)): b.face([(c, D, u), (a, D, u), (a, D, o), (c, D, o)], '#8d8478')
        b.face([(-W, D, 0), (-W, -D, 0), (-W, -D, zt), (-W, D, zt)], '#a39a8d')
    else: huelle(b, w - .2, d, zt)
    gehweg(b, w, y, '#d9c8ac')
    if erker: erkerbau(b, yf, g + (ober - 1) * e, e, holz, dachf, blum)
    b.use('putz').face([(ww, d / 2, zt), (-ww, d / 2, zt), (0, d / 2, zt + hg)], '#c8b79c')
@neu()
def haus1(b): fachwerkhaus(b, 4.9, 1, 3.1, ['x-r-x'], False, blum=(ROT, ROSA, '#ffffff'), efeu_n=100)
@neu()
def haus2(b): fachwerkhaus(b, 4.7, 2, 2.7, ['xrmrx', '/x-x\\'], True, holz='#7a3326', dachf='#c4503a', blum=(ROT, '#ffffff'))
@neu()
def haus3(b): fachwerkhaus(b, 4.9, 1, 3.6, ['r-x-r'], True, holz='#4f3a30', dachf='#e06a44', blum=(GELB, '#ff8a3c', GELB))

@neu()
def schwarzwaldhaus(b):  # Schwarzwaldhof: tief gezogenes Schindeldach, Holzbalkon mit Blumen, Brennholz vor der Steinwand
    w, d = 7.4, 6.2; y = -d / 2; xr = w / 2; g, e = 2.3, 2.1; H = '#8a5230'; HD = '#6b3c22'
    F = [(-2.7, .85, .85, 1.05), (-1.35, .85, .85, 1.05), (.1, .17, 1.05, 2.0), (1.75, .85, .85, 1.05)]
    with b.an(0, y, 0, m='putz'): b.wand(-xr, xr, 0, g, F, '#fff4e2', .25)
    with b.an(xr, 0, 0, rz=90, m='putz'): b.wand(y, -y, 0, g, [(-1.6, .85, .85, 1.05), (.2, .85, .85, 1.05)], '#fff4e2', .25)
    b.use('quader').box((0, y + .1, 0), (w + .16, .4, .62), '#b3a798', .04, 'hu'); b.box((xr - .1, .1, 0), (.4, d, .62), '#b3a798', .04, 'hul')
    for x in (-2.7, -1.35, 1.75):
        with b.an(x, y, .85): fenster(b, .85, 1.05, laden='A1' if x != -1.35 else None, kasten=(ROT, ROT, ROSA))
    for q in (-1.6, .2):
        with b.an(xr, q, .85, rz=90): fenster(b, .85, 1.05, laden='A1')
    with b.an(.1, y, .17): tuer(b, 1.05, 1.6, 'A1', stufen=2)
    # Obergeschoss aus Holz mit umlaufendem Balkon
    O = [(x, g + .75, .8, .95) for x in (-2.6, -1.3, 0, 1.3, 2.6)]
    with b.an(0, y, 0, m='holzv'): b.wand(-xr, xr, g, g + e, O, H, .14)
    with b.an(xr, 0, 0, rz=90, m='holzv'): b.wand(y, -y, g, g + e, [(q, g + .75, .8, .95) for q in (-1.7, 0, 1.7)], H, .14)
    for x, z, a, c in O:
        with b.an(x, y, z): fenster(b, a, c, tief=.14, bank=None)
    for q in (-1.7, 0, 1.7):
        with b.an(xr, q, g + .75, rz=90): fenster(b, .8, .95, tief=.14, bank=None)
    t = 1.0; b.use('holz').box((.45, y - t / 2, g - .1), (w + .9, t, .14), HD, .03, 'h'); b.box((xr + .45, .3, g - .1), (.9, d - .6, .14), HD, .03, 'l')
    for x in np.linspace(-xr + .3, xr + .3, 6 if b.fein else 0): b.box((x, y - t / 2 + .05, g - .3), (.16, t, .2), HD, .03, 'ho')
    def bruestung(L):
        b.use('holz').box((0, 0, .86), (L, .12, .1), HD, .02); b.box((0, 0, .1), (L, .07, .08), HD)
        n = int(L / .21)
        if b.fein:
            for i in range(n): x = -L / 2 + (i + .5) * L / n; P = [(x - .075, .14), (x + .075, .14), (x + .05, .36), (x + .085, .5), (x + .05, .64), (x + .075, .88), (x - .075, .88), (x - .05, .64), (x - .085, .5), (x - .05, .36)]; b.use('holz'); [b.face([(q, 0, z) for q, z in P][::g], '#a4683c') for g in (1, -1)]
        else: b.box((0, 0, .1), (L, .04, .76), '#a4683c')
        with b.an(0, -.02, .72): blumen(b, L - .2, (ROT, ROSA, ROT, '#ffffff'), .26, dichte=6)
    with b.an(.42, y - t + .06, g): bruestung(w + .8)
    with b.an(xr + .84, .2, g, rz=90): bruestung(d - .7)
    for x in (-xr + .1, -.9, 1.5, xr + .8): b.use('holz').box((x, y - t + .06, g), (.15, .15, 2.0), HD, .025, 'ou')
    for x in (xr + .8,): b.box((x, y - t + .06, 0), (.18, .18, g), HD, .03, 'ou'); b.box((x, d / 2 - .4, 0), (.18, .18, g + 2.0), HD, .03, 'ou')
    # Dach mit halbem Walm, Unterseite aus Holz
    zd = g + e - .75; ax, ay = xr + 1.25, -y + 1.5; fz = zd + 4.1; fx = xr - 1.1; df = '#7d6350'; n = 5 if b.fein else 1
    kurve = lambda k: k + .10 * math.sin(math.pi * k) * -1
    def flaeche(A, B, C, D, col, m):  # A-B Traufe, D-C First
        A, B, C, D = map(np.array, (A, B, C, D)); G = []
        for i in range(n + 1): k = i / n; G.append([(A + (D - A) * k) * (1 - q) + (B + (C - B) * k) * q - np.array([0, 0, .5 * math.sin(math.pi * k)]) for q in (np.linspace(0, 1, 5) if b.fein else (0, 1))])
        b.use(m).quads(G, col)
    E = [(-ax, -ay, zd), (ax, -ay, zd), (ax, ay, zd), (-ax, ay, zd)]; f1, f2 = (-fx, 0, fz), (fx, 0, fz)
    flaeche(E[0], E[1], f2, f1, df, 'schindel'); flaeche(E[1], E[2], f2, f2, df, 'schindel'); b.face([E[2], E[3], f1, f2], df); b.face([E[3], E[0], f1], df)
    b.use('schindel').zug([(0, -.22), (.03, -.2), (.03, 0), (0, .02)], [E[0][:2], E[1][:2], E[2][:2]], '#5d4838', z=zd, enden=False)
    b.use('holz').face([(-ax, -ay, zd - .2), (-ax, ay, zd - .2), (ax, ay, zd - .2), (ax, -ay, zd - .2)], '#6e4a32')
    if b.fein: [b.box((x, -ay + .55, zd - .34), (.12, 1.1, .15), HD, .02, 'ho') for x in np.linspace(-ax + .3, ax - .3, 14)]
    b.use('schindel').rohr([(-fx - .1, 0, fz), (fx + .1, 0, fz)], .16, '#5d4838', 6)
    with b.an(-1.0, -ay + 1.75, zd + 1.25): gaube(b, 1.5, 1.0, 1.6, df, H, HELL, 'giebel', 'schindel')
    with b.an(1.3, .3, fz - .7): b.use('quader').box((0, 0, 0), (.85, .75, 1.7), '#c9bba6', .03, 'u'); b.use('holz').box((0, 0, 1.95), (1.1, 1.0, .12), HD, .03); [b.box((x, 0, 1.7), (.1, .6, .26), HD) for x in (-.3, .3)]
    # Brennholz, Bank und Milchkanne
    r = b.rnd
    for i in range(10 if b.fein else 0):
        for k in range(6): x, z = 2.55 + i * .125 + (k % 2) * .06, .1 + k * .13; b.use('holz').dreh([(.066, 0), (.066, .5), (0, .5)] if k == 5 or i == 9 else [(.066, .5), (0, .5)], ['#6d4326'][:k == 5 or i == 9] + [('#d9a86c', '#e6bd85', '#c8945a')[r.randrange(3)]], 6, c=(x, y - .05, z), rx=90)
    if not b.fein: b.box((3.1, y - .3, 0), (1.3, .5, .85), '#b98452')
    b.use('holz').box((-2.0, y - .5, .42), (1.7, .42, .07), H, .02, 'h'); [b.box((x, y - .5, 0), (.1, .36, .42), HD, weg='ou') for x in (-2.65, -1.35)]
    if b.fein: b.use('metall').dreh([(.13, 0), (.15, .05), (.15, .32), (.09, .42), (.1, .5), (0, .52)], '#cfd6da', 10, c=(.95, y - .45, 0))
    b.use('quader').box((0, y - .7, -.2), (w + 1.4, 2.0, .24), '#c4b69c', weg='hu')
    b.use('putz').face([(xr, -y, 0), (-xr, -y, 0), (-xr, -y, zd), (xr, -y, zd)], '#8d8478'); b.face([(-xr, -y, 0), (-xr, y, 0), (-xr, y, zd), (-xr, -y, zd)], '#a39a8d')
def gehweg(b, w, y, col='#cfcdc6'):
    """Pflaster zwischen Hauswand und Gehweg"""
    b.use('quader').box((0, y - .3, -.2), (w + .5, 1.1, .235), col, weg='hlru')
def huelle(b, w, d, h):
    """Schlichte Rückseiten, damit das Haus einen geschlossenen Schatten wirft"""
    b.use('glatt'); b.face([(w / 2, d / 2, 0), (-w / 2, d / 2, 0), (-w / 2, d / 2, h), (w / 2, d / 2, h)], '#8d8478'); b.face([(-w / 2, d / 2, 0), (-w / 2, -d / 2, 0), (-w / 2, -d / 2, h), (-w / 2, d / 2, h)], '#a39a8d')

def bauen(namen=None):
    """{name: netz}, dazu name_fern"""
    import time; aus = {}
    for n, (f, fern, k) in NEU.items():
        if namen and n not in namen: continue
        t = time.time(); b = B(); f(b); teile = fertig(b, **k); aus[n] = netz(teile); z = [len(teile[0])]
        if fern: b = B(False); f(b); teile = fertig(b, **k); aus[n + '_fern'] = netz(teile); z.append(len(teile[0]))
        print(n, z, 'Ecken', len(aus[n][0]), round(time.time() - t, 1), 's', flush=True)
    return aus
if __name__ == '__main__':
    import sys; o = bauen(sys.argv[1:]); glb('stadt-probe.glb', o)
