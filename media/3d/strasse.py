"""Was auf den Gehwegen steht: Café, Marktstand, Bank, Brunnen, Litfaßsäule, Uhr, Wäsche, Fahnen und mehr. src/run-props.js stellt es auf.
Vorn (−y) ist die Straße. Farben 'W' und 'A' = Farbwahl des Stücks. python3 strasse.py schreibt strasse.glb, python3 strasse.py bild zeigt alles."""
import os, sys, stadt, bau
from bau import *
from stadt import NEU, HELL, GOLD, EISEN, ROT, ROSA, GELB, GRUEN, blumen
from fuhrpark import tempel, rad
MEIN = []
def neu(f): NEU[f.__name__] = (f, False, dict(boden=True)); MEIN.append(f.__name__); return f
HOLZ, HOLZ2, HOLZ3, STEIN = '#a8713f', '#8a5730', '#c48d55', '#cfc8b8'

def fuchs(b, k=1, y=0):
    """Kopf des Bankly-Fuchses als flaches Bild, Mitte bei (0, 0)"""
    s = 0
    def f(pts, col):
        nonlocal s; s += 1; b.face([(x * k, y - .003 * s, z * k) for x, z in pts], col)
    f([(-.46, .5), (-.42, .06), (-.08, .27)], '#d4591c'); f([(.46, .5), (.08, .27), (.42, .06)], '#d4591c'); f([(-.41, .4), (-.37, .14), (-.17, .27)], '#3a1d16'); f([(.41, .4), (.17, .27), (.37, .14)], '#3a1d16')
    f([(-.46, .02), (-.2, -.26), (0, -.42), (.2, -.26), (.46, .02), (.34, .24), (.12, .32), (-.12, .32), (-.34, .24)], '#f27a24'); f([(-.46, .0), (-.2, -.26), (0, -.42), (-.03, -.1), (-.2, .02)], '#fff4e4'); f([(.46, .0), (.2, .02), (.03, -.1), (0, -.42), (.2, -.26)], '#fff4e4')
    for g in (-1, 1): f([(g * .19 + .062 * math.cos(a), .06 + .08 * math.sin(a)) for a in np.linspace(0, 2 * math.pi, 11)[:-1]], '#22160f'); f([(g * .19 + .02 + .02 * math.cos(a), .09 + .024 * math.sin(a)) for a in np.linspace(0, 2 * math.pi, 7)[:-1]], '#ffffff')
    f([(.07 * math.cos(a), -.38 + .05 * math.sin(a)) for a in np.linspace(0, 2 * math.pi, 9)[:-1]], '#22160f')
def stuhl(b, x, y, rz, col='A1'):
    with b.an(x, y, 0, rz=rz):
        b.use('lack'); b.dreh([(0, .30), (.19, .30), (.205, .325), (.19, .345), (0, .345)], col, 14)
        for g in (-1, 1): b.rohr([(g * .15, -.13, .31), (g * .18, -.17, 0)], .014, EISEN, 4); b.rohr([(g * .18, .18, 0), (g * .16, .15, .33), (g * .15, .2, .62), (0, .22, .70)], .015, EISEN, 5)
        for q in (-.07, 0, .07): b.rohr([(q, .16, .33), (q, .215, .67)], .009, EISEN, 4)
@neu
def cafe(b):  # Tisch für zwei, die Plätze liegen bei x = ±.72
    b.use('lack').dreh([(0, 0), (.2, 0), (.19, .025), (.04, .06), (.032, .5), (.06, .53), (0, .53)], EISEN, 12); b.use('stoff').dreh([(0, .56), (.34, .56), (.36, .545), (.375, .40), (.36, .40)], 'A1', 20, 60); b.use('stoff').dreh([(0, .563), (.21, .563)], HELL, 8)
    b.use('lack').dreh([(0, .57), (.035, .57), (.03, .66), (.022, .66)], '#fdfaf2', 9); b.use('blatt')
    for i in range(6): a = i * 1.05; stadt.bluete(b, (.05 * math.cos(a), .05 * math.sin(a), .70 + .02 * (i % 3)), .035, (ROT, GELB, '#ffffff')[i % 3])
    for g in (-1, 1): b.use('lack').dreh([(0, .565), (.075, .57), (.08, .578), (0, .575)], '#fdfaf2', 10, c=(g * .2, -.08, 0)); b.dreh([(0, .58), (.03, .58), (.038, .63), (.03, .63), (.026, .59)], '#fdfaf2', 8, c=(g * .2, -.08, 0)); b.use('stoff').box((g * .19, .1, .568), (.1, .08, .035), '#c98a45', .012)
    stuhl(b, -.74, 0, 90); stuhl(b, .74, 0, -90)
@neu
def sonnenschirm(b):  # steht hinter dem Cafétisch
    b.use('stein').dreh([(0, 0), (.24, 0), (.22, .08), (.05, .1), (0, .1)], '#8f8a80', 12); b.use('holz').rohr([(0, 0, .08), (0, 0, 2.55)], .028, HOLZ3, 7); n = 8; b.use('stoff')
    for i in range(n):
        a, c = 2 * math.pi * i / n, 2 * math.pi * (i + 1) / n; f = 'A1' if i % 2 else HELL; p = lambda r, z, t: (r * math.cos(t), r * math.sin(t), z); m = (a + c) / 2
        b.quads([[p(.04, 2.52, a), p(.04, 2.52, c)], [p(.7, 2.34, a), p(.7, 2.34, c)], [p(1.18, 2.05, a), p(1.18, 2.05, c)]][::-1], f); b.quads([[p(.04, 2.51, a), p(.04, 2.51, c)], [p(1.17, 2.04, a), p(1.17, 2.04, c)]], f)
        b.face([p(1.18, 2.05, a), p(1.2, 1.9, a), p(1.16, 1.84, m), p(1.2, 1.9, c), p(1.18, 2.05, c)], f); b.face([p(1.18, 2.05, c), p(1.19, 1.9, c), p(1.15, 1.84, m), p(1.19, 1.9, a), p(1.18, 2.05, a)], f)
    b.use('gold').kugel((0, 0, 2.58), .05, GOLD, 8)
def korb(b, x, y, z, w, d, was, rnd):
    b.use('holz').box((x, y, z), (w, d, .13), HOLZ3, .012); 
    for g in (-1, 1): b.box((x, y + g * d / 2, z + .02), (w + .02, .02, .13), HOLZ2, .005)
    b.use('lack'); f, r = was
    for i in range(int(w / r / 2.05)):
        for j in range(int(d / r / 2.05)):
            b.kugel((x - w / 2 + r + i * r * 2.05 + rnd.uniform(-.01, .01), y - d / 2 + r + j * r * 2.05, z + .13 + rnd.uniform(0, .035)), r, f[rnd.randrange(len(f))], 5)
@neu
def marktstand(b):  # Theke bei y = −.28, dahinter steht die Marktfrau
    r = random.Random(3); b.use('holz').box((0, -.28, 0), (2.3, .62, .62), HOLZ, .02)
    for i in range(8): b.box((-1.0 + i * .285, -.605, .04), (.25, .03, .52), HOLZ3 if i % 2 else HOLZ2, .008)
    b.use('stoff').face([(-1.18, -.63, .66), (-1.18, -.64, .42), (1.18, -.64, .42), (1.18, -.63, .66)], 'A1'); n = 12
    for i in range(n): x0, x1 = -1.18 + 2.36 * i / n, -1.18 + 2.36 * (i + 1) / n; b.face([(x0, -.642, .43), ((x0 + x1) / 2, -.65, .34), (x1, -.642, .43)], HELL)
    with b.an(0, -.32, .62, rx=14):
        for i, was in enumerate((((ROT, '#d8303a', '#ff6a4a'), .062), (('#ff9a2e', '#ffb03a'), .066), (('#7fc043', '#9ad052'), .06), (('#ffd84a', '#f7c62a'), .062), (('#7a3f8c', '#8f4fa0'), .05))): korb(b, -.92 + i * .46, .0, 0, .42, .5, was, r)
    b.use('holz')
    for x in (-1.2, 1.2):
        b.box((x, -.6, 0), (.07, .07, 1.98), HOLZ2, .01); b.box((x, .72, 0), (.07, .07, 2.36), HOLZ2, .01)
    b.use('stoff'); n = 9; w = 2.7
    for i in range(n):
        x0, x1 = -w / 2 + w * i / n, -w / 2 + w * (i + 1) / n; f = 'A1' if i % 2 else HELL; m = (x0 + x1) / 2
        b.quads([[(x0, .85, 2.38), (x1, .85, 2.38)], [(x0, .1, 2.27), (x1, .1, 2.27)], [(x0, -.95, 1.95), (x1, -.95, 1.95)]][::-1], f); b.face([(x0, -.95, 1.94), (x1, -.95, 1.94), (x1, .85, 2.37), (x0, .85, 2.37)][::-1], f)
        b.face([(x0, -.95, 1.95), (x0, -.97, 1.79), (m, -.98, 1.72), (x1, -.97, 1.79), (x1, -.95, 1.95)], f)
    # Laugenbrezeln an der Stange, Lebkuchenherzen
    b.use('eisen').rohr([(-1.2, -.6, 1.78), (1.2, -.6, 1.78)], .012, EISEN, 4); b.use('stoff')
    for i in range(5):
        x = -.88 + i * .44
        if i % 2: b.rohr([(x, -.6, 1.78), (x, -.6, 1.68)], .006, '#ffffff', 3); b.platte([(x, 1.42), (x + .13, 1.56), (x + .11, 1.65), (x + .05, 1.68), (x, 1.63), (x - .05, 1.68), (x - .11, 1.65), (x - .13, 1.56)], -.62, -.59, '#8a4a24', True); b.platte([(x, 1.47), (x + .08, 1.57), (x + .04, 1.63), (x, 1.6), (x - .04, 1.63), (x - .08, 1.57)], -.63, -.62, (ROT, ROSA)[i // 2])
        else: b.rohr([(x + a * .85, -.6 + .01 * g, 1.60 + c * .85) for g, (a, c) in enumerate([(-.13, -.10), (.0, -.02), (.12, .06), (.07, .14), (0, .08), (-.07, .14), (-.12, .06), (0, -.02), (.13, -.10)])], .024, '#c9762c', 5)
    b.use('holz').box((1.62, -.1, 0), (.42, .5, .34), HOLZ2, .015); [b.use('lack').kugel((1.5 + .12 * i, -.25 + .16 * j, .37), .085, ('#e07a2a', '#f0902e')[(i + j) % 2], 8, (1, 1, .8)) for i in range(3) for j in range(3)]
@neu
def sitzbank(b):
    b.use('eisen')
    for x in (-.62, .62): b.rohr([(x, -.2, 0), (x, -.18, .3), (x, .16, .3), (x, .26, .78)], .026, EISEN, 6); b.rohr([(x, .2, 0), (x, .15, .3)], .026, EISEN, 6); b.rohr([(x, -.2, .3), (x, -.22, .5), (x, .1, .52), (x, .19, .5)], .02, EISEN, 5)
    b.use('holz')
    for i in range(4): b.box((0, -.17 + i * .105, .31), (1.7, .085, .035), HOLZ, .01)
    for i in range(3):
        with b.an(0, .175 + i * .035, .42 + i * .125, rx=-14): b.box((0, 0, 0), (1.7, .03, .095), HOLZ, .01)
@neu
def litfass(b):  # Säule mit Plakaten der Fuchsbank
    b.use('quader').dreh([(0, 0), (.62, 0), (.6, .16), (.54, .22)], STEIN, 20); b.use('putz').dreh([(.53, .2), (.53, 2.35)], '#e9dfc6', 20); b.use('kupfer').dreh([(.53, 2.33), (.68, 2.4), (.68, 2.48), (.5, 2.62), (.2, 2.78), (0, 2.82)], '#4f9a86', 20); b.use('gold').kugel((0, 0, 2.86), .07, GOLD, 8)
    b.use('glatt')
    def plakat(rz, z0, z1, breite, col, rand=HELL):
        with b.an(rz=rz):
            for d, r, f in ((0, .537, rand), (.03, .54, col)):
                a = np.linspace(-breite / 2 + d * 1.6, breite / 2 - d * 1.6, 7); b.quads([[(r * math.sin(t), -r * math.cos(t), z) for t in a] for z in (z0 + d, z1 - d)], f)
    def zeichen(rz, z, f):
        with b.an(rz=rz):
            with b.an(0, -.548, z): f()
    def zeilen(z, w, col, n=2): [b.face([(-w * (1 - i * .3), 0, z - i * .075), (w * (1 - i * .3), 0, z - i * .075), (w * (1 - i * .3), 0, z - i * .075 + .04), (-w * (1 - i * .3), 0, z - i * .075 + .04)], col) for i in range(n)]
    for k in range(3):
        a = k * 120
        plakat(a, .95, 2.1, 1.0, ('#0f8f78', '#24406e', '#f2b632')[k]); zeichen(a, 1.66, lambda: fuchs(b, .42)); zeichen(a, 1.2, lambda: zeilen(0, .17, GOLD if k < 2 else '#24406e'))
        plakat(a + 60, 1.3, 2.2, .78, ('#f27a24', '#8c4fa8', '#0f8f78')[k]); zeichen(a + 60, 1.8, lambda: tempel(b, .34, HELL, 0)); zeichen(a + 60, 1.45, lambda: zeilen(0, .13, HELL))
        plakat(a + 58, .42, 1.2, .8, ('#24406e', '#f2b632', '#c8404a')[k])
        def muenze():
            b.face([(.13 * math.cos(t), 0, .13 * math.sin(t)) for t in np.linspace(0, 2 * math.pi, 15)[:-1]], GOLD); b.face([(.1 * math.cos(t), -.003, .1 * math.sin(t)) for t in np.linspace(0, 2 * math.pi, 15)[:-1]], '#ffdf7a')
        zeichen(a + 58, .9, muenze); zeichen(a + 58, .62, lambda: zeilen(0, .13, HELL))
@neu
def uhr(b):  # Straßenuhr, die Zeiger setzt das Spiel. Mitte der Blätter bei z = 2.95, y = ∓.13
    b.use('lack').dreh([(0, 0), (.2, 0), (.2, .08), (.12, .14), (.1, .42), (.06, .5), (.045, 2.3), (.08, 2.4), (.06, 2.48), (.06, 2.6)], '#1f4a48', 14); b.use('gold').dreh([(.07, 1.2), (.07, 1.25)], GOLD, 12)
    with b.an(0, 0, 2.95): b.use('lack').dreh([(0, -.12), (.40, -.12), (.43, -.06), (.43, .06), (.40, .12), (0, .12)], '#1f4a48', 28, rx=90); [b.use('gold').dreh([(.36, .118), (.375, .14), (.405, .118)], GOLD, 28, rx=90 * g) for g in (1, -1)]
    for g in (1, -1):
        with b.an(0, 0, 2.95, rz=0 if g > 0 else 180):
            b.use('lampe').dreh([(0, .122), (.36, .122)], '#fff6de', 28, rx=90); b.use('lack')
            for i in range(12):
                w = .034 if i % 3 == 0 else .018; l = .09 if i % 3 == 0 else .05
                with b.an(ry=i * 30): b.face([(-w / 2, -.125, .33 - l), (w / 2, -.125, .33 - l), (w / 2, -.125, .33), (-w / 2, -.125, .33)], '#22313a')
    b.use('gold').kugel((0, 0, 3.44), .06, GOLD, 8); b.rohr([(-.2, 0, 2.5), (-.13, 0, 2.42), (0, 0, 2.38), (.13, 0, 2.42), (.2, 0, 2.5)], .018, GOLD, 5)
@neu
def zeiger(b):  # ein Zeiger nach oben, Länge 1
    b.use('lack').platte([(-.05, -.16), (.05, -.16), (.045, .8), (0, 1), (-.045, .8)], -.02, .0, '#22313a')
@neu
def drehschild(b):  # leuchtender Würfel der Fuchsbank, dreht sich um z
    b.use('gold').box((0, 0, -.03), (.66, .66, .05), GOLD, .012); b.box((0, 0, .6), (.66, .66, .05), GOLD, .012); b.use('lack').box((0, 0, .02), (.6, .6, .58), '#0f8f78', .0, 'ou')
    for i in range(4):
        with b.an(0, 0, .31, rz=i * 90):
            with b.an(0, -.304, 0): fuchs(b, .46) if i % 2 == 0 else tempel(b, .44, '#ffe08a', -.003)
@neu
def mast(b):  # trägt das Drehschild bei z = 2.6
    b.use('eisen').dreh([(0, 0), (.16, 0), (.15, .07), (.05, .12), (.04, 2.5), (.07, 2.54), (0, 2.56)], EISEN, 10); b.use('blatt'); blumen_ampel(b, .0, -.0, 1.95)
def blumen_ampel(b, x, y, z, farben=(ROT, ROSA, '#ffffff')):
    r = random.Random(4); b.use('holz').dreh([(.02, z - .2), (.16, z - .1), (.2, z), (.17, z)], HOLZ2, 10, c=(x, y, 0)); b.use('blatt')
    for i in range(26): a, h = r.uniform(0, 6.28), r.uniform(-.1, .13); q = .13 + r.uniform(0, .12); p = (x + q * math.cos(a), y + q * math.sin(a), z + h); stadt.blatt(b, p, (math.cos(a), math.sin(a), .5), .07, ('#4f9a3f', '#66b04a')[i % 2], r.uniform(0, 180))
    for i in range(12): a = r.uniform(0, 6.28); q = .2 + r.uniform(0, .06); stadt.bluete(b, (x + q * math.cos(a), y + q * math.sin(a), z + r.uniform(-.06, .14)), .05, farben[i % 3])
@neu
def haltestelle(b):  # Schild und Glocke der Straßenbahn
    b.use('eisen').dreh([(0, 0), (.13, 0), (.12, .06), (.035, .1), (.03, 2.65), (0, 2.68)], EISEN, 9)
    with b.an(0, 0, 2.45):
        for rz in (90, -90):
            with b.an(rz=rz): b.use('lack').dreh([(0, .03), (.24, .03), (.24, -.0)], '#2f8f4a', 20, rx=90); b.dreh([(0, .034), (.2, .034)], '#ffd84a', 20, rx=90); b.use('glatt'); [b.face([(x - w, -.038, z0), (x + w, -.038, z0), (x + w, -.038, z1), (x - w, -.038, z1)], '#2f8f4a') for x, w, z0, z1 in ((-.075, .022, -.12, .12), (.075, .022, -.12, .12), (0, .06, -.022, .022))]
    b.use('eisen').rohr([(0, 0, 1.92), (0, -.2, 1.98), (0, -.3, 1.92)], .014, EISEN, 5); b.use('gold').dreh([(0, 1.9), (.05, 1.89), (.075, 1.82), (.085, 1.74), (.115, 1.69), (.1, 1.69), (0, 1.8)], GOLD, 14, c=(0, -.3, 0)); b.kugel((0, -.3, 1.7), .028, '#8a5a2a', 6); b.use('glatt').box((0, -.035, 1.1), (.3, .02, .42), HELL, .005); [b.box((0, -.048, 1.42 - i * .06), (.22 - .04 * (i % 2), .004, .022), '#24406e', 0) for i in range(5)]
def tuch(b, x0, x1, z0, z1, col, y=0, unten=None):
    for g in (1, -1): b.face([(x0, y - .002 * g, z0), (x1, y - .002 * g, z0), (x1, y - .002 * g, (z0 + z1) / 2), (x1, y - .002 * g, z1), (x0, y - .002 * g, z1), (x0, y - .002 * g, (z0 + z1) / 2)][::g], col, X=np.array([[k, 0, 1 if col[0] == 'A' else .5 if col[0] == 'W' else 0, .75] for k in (1, 1, .55, .1, .1, .55)]))
@neu
def waesche(b):  # Leine von x = −1.7 bis 1.7, Höhe 0
    b.use('eisen'); [b.rohr([(g * 1.75, .5, .0), (g * 1.75, 0, .04)], .02, EISEN, 5) for g in (-1, 1)]; z = lambda x: -.16 * (1 - (x / 1.75) ** 2); b.use('stoff').rohr([(x, 0, z(x)) for x in np.linspace(-1.75, 1.75, 9)], .008, '#f4eee0', 3); b.use('stoff')
    tuch(b, -1.5, -.88, -.98, z(-1.2), HELL)
    def hemd(x, c, c2):
        h = z(x)
        for g in (1, -1): b.face([(x + u, -.002 * g, h + w) for u, w in ((-.2, -.62), (.2, -.62), (.19, -.2), (.33, -.3), (.38, -.17), (.2, -.0), (.07, .0), (0, -.05), (-.07, 0), (-.2, 0), (-.38, -.17), (-.33, -.3), (-.19, -.2))][::g], c)
        b.face([(x - .19, -.006, h - .4), (x + .19, -.006, h - .4), (x + .19, -.006, h - .32), (x - .19, -.006, h - .32)], c2)
    hemd(-.4, 'A1', HELL); hemd(1.28, '#4f8fc0', HELL)
    for x, c in ((.12, ROT), (.3, ROT), (.52, GELB), (.7, GELB)): h = z(x); [b.face([(x + u, -.002 * g, h + w) for u, w in ((-.05, 0), (-.05, -.26), (-.02, -.33), (.11, -.33), (.11, -.27), (.05, -.23), (.05, 0))][::g], c) for g in (1, -1)]
    b.use('holz'); [b.box((x, 0, z(x) - .05), (.018, .03, .08), HOLZ3) for x in (-1.45, -.93, -.55, -.25, .12, .3, .52, .7, 1.13, 1.43)]
@neu
def fahne(b):  # hängt an einem Stab an der Hauswand, die Wand liegt bei y = .6
    b.use('gold').rohr([(0, .6, .0), (0, -.62, .30)], .02, GOLD, 6); b.kugel((0, -.64, .305), .045, GOLD, 7)
    G = lambda y: (y - .6) * -.246; n = 5; ys = np.linspace(-.55, .28, n + 1)
    for i in range(n):
        y0, y1 = ys[i], ys[i + 1]; f = 'A1' if i in (0, 1, 3, 4) else HELL
        for j in range(4):
            u = lambda y, k: G(y) - k * 1.35 / 4 - (0 if k < 4 else .16 * (1 - abs((y + .135) / .415)))
            P = [(0, y0, u(y0, j)), (0, y1, u(y1, j)), (0, y1, u(y1, j + 1)), (0, y0, u(y0, j + 1))]; X = np.array([[k, 0, 1 if f == 'A1' else 0, .75] for k in (j / 4, j / 4, (j + 1) / 4, (j + 1) / 4)]); b.use('stoff')
            for g in (1, -1): b.face([(x - .002 * g, y, z) for x, y, z in P][::g], f, X=X[::g])
    # Bankzeichen von beiden Seiten
    for rz in (90, -90):
        with b.an(0, -.135, -.62, rz=rz): b.use('gold'); tempel(b, .42, GOLD, -.07)
@neu
def brunnen(b):  # Stadtbrunnen mit Säule, das Wasser bewegt der Shader
    n = 8; b.use('quader').dreh([(0, 0), (1.0, 0), (1.0, .08), (.9, .1), (.88, .46), (.97, .5), (.97, .58), (.82, .58), (.8, .44)], STEIN, n); b.use('lack').dreh([(0, .5), (.81, .5)], '#5fb8d0', n)
    b.use('stein').dreh([(0, .4), (.24, .4), (.22, .7), (.14, .76), (.13, 1.45), (.2, 1.5), (.24, 1.58), (.14, 1.66), (.1, 1.72), (0, 1.75)], '#ded6c4', 12)
    b.use('gold'); b.kugel((0, 0, 1.9), .15, GOLD, 10); b.platte([(-.14, 1.98), (-.03, 2.03), (-.1, 2.18)], -.02, .02, GOLD, True); b.platte([(.14, 1.98), (.1, 2.18), (.03, 2.03)], -.02, .02, GOLD, True); b.kugel((0, -.14, 1.87), .05, GOLD, 7)
    for i in range(4):
        with b.an(rz=i * 90 + 45):
            b.use('eisen').rohr([(0, -.12, 1.3), (0, -.3, 1.32), (0, -.34, 1.28)], .02, EISEN, 5); P = [(0, -.34 - .30 * t, 1.28 - .80 * t * t) for t in np.linspace(0, 1, 7)]; b.use('stoff'); b.rohr(P, [.016, .018, .02, .023, .028, .034, .045], '#cfeeff', 5, kappe=False)
            b.dreh([(.0, .515), (.06, .53), (.13, .505)], '#eefaff', 9, c=(0, -.64, 0))
@neu
def trog(b):  # Holzbrunnen im Schwarzwald
    b.use('holz').box((0, 0, 0), (1.7, .62, .52), HOLZ2, .05, 'o'); [b.box((0, g * .28, .5), (1.72, .1, .06), HOLZ, .02) for g in (-1, 1)]; [b.box((g * .81, 0, .5), (.1, .5, .06), HOLZ, .02) for g in (-1, 1)]; b.use('lack').face([(-.76, -.23, .5), (.76, -.23, .5), (.76, .23, .5), (-.76, .23, .5)], '#5fb0b8')
    b.use('holzv').box((.55, .42, 0), (.2, .2, 1.25), HOLZ, .03); b.use('schindel').face([(.35, .2, 1.3), (.78, .2, 1.3), (.78, .44, 1.42), (.35, .44, 1.42)], '#7a5a3f'); b.use('holz').rohr([(.55, .4, .98), (.55, .0, .94)], .035, HOLZ3, 7); b.use('stoff').rohr([(.55, -.0 - .1 * t, .94 - .43 * t * t) for t in np.linspace(0, 1, 6)], [.018, .02, .022, .026, .03, .04], '#cfeeff', 5, kappe=False); b.dreh([(0, .515), (.07, .53), (.14, .505)], '#eefaff', 9, c=(.55, -.1, 0)); blumen(b, .7) if 0 else None
    with b.an(-.35, .36, .52): blumen(b, .8, (ROT, ROSA))
@neu
def wegweiser(b):  # gelbe Wanderschilder
    b.use('holzv').rohr([(0, 0, 0), (0, 0, 1.95)], .05, HOLZ2, 7); b.use('glatt')
    for z, g, rz, l in ((1.72, 1, 78, .85), (1.5, -1, 100, .75), (1.28, 1, 60, .7)):
        with b.an(0, 0, z, rz=rz):
            b.platte([(g * -.1, -.08), (g * l, -.08), (g * (l + .12), .02), (g * l, .12), (g * -.1, .12)][::g], -.07, -.045, '#ffcf2e', True); b.box((g * l * .45, -.075, .0), (l * .7, .004, .035), '#2a2a2a'); b.box((g * l * .33, -.075, -.045), (l * .4, .004, .02), '#2a2a2a')
    for i in range(7): a = i * .9; b.use('stein').kugel((.16 * math.cos(a), .16 * math.sin(a), .03), .1, ('#9a958a', '#b3ada0')[i % 2], 6, (1, 1, .7))
@neu
def holzstapel(b):
    r = random.Random(2); b.use('glatt'); y = 0
    for j in range(6):
        for i in range(9 - j % 2):
            x = -.9 + i * .222 + (j % 2) * .11; z = .12 + j * .185; q = r.uniform(.092, .112)
            with b.an(x, 0, z, rx=90): b.use('holz').dreh([(q, -.32), (q, .32)], ('#6a4a30', '#7a5638', '#5c4129')[r.randrange(3)], 7); b.use('glatt').dreh([(0, .322), (q * .5, .322)], '#f0cf9a', 7); b.dreh([(q * .5, .321), (q, .32)], ('#d9a868', '#e2b678')[r.randrange(2)], 7)
    b.use('holzv'); [b.box((g * 1.05, 0, 0), (.08, .5, 1.3), HOLZ2, .01) for g in (-1, 1)]; b.use('schindel').quads([[(-1.25, .5, 1.45), (1.25, .5, 1.45)], [(-1.25, -.5, 1.22), (1.25, -.5, 1.22)]][::-1], '#7a5f48')
@neu
def kuebel(b):  # Blumentrog aus Holz
    b.use('holz').dreh([(0, 0), (.26, 0), (.31, .36), (.27, .36), (.25, .3), (0, .3)], HOLZ, 12); b.use('eisen'); [b.dreh([(r1, z), (r1 + .008, z + .04)], EISEN, 12) for r1, z in ((.278, .07), (.30, .25))]; r = random.Random(7); b.use('blatt')
    for i in range(46): a, h = r.uniform(0, 6.28), r.uniform(0, 1); q = .28 * math.sqrt(1 - h * h * .8) * r.uniform(.7, 1); stadt.blatt(b, (q * math.cos(a), q * math.sin(a), .36 + .36 * h), (math.cos(a), math.sin(a), .3 + h), .085, ('#4f9a3f', '#66b04a', '#3f8a3a')[i % 3], r.uniform(0, 180))
    for i in range(20): a, h = r.uniform(0, 6.28), r.uniform(.1, 1); q = .33 * math.sqrt(1 - h * h * .8); stadt.bluete(b, (q * math.cos(a), q * math.sin(a), .39 + .37 * h), .055, 'A1' if i % 3 else HELL)
@neu
def fischkisten(b):  # am Hafen
    b.use('holz')
    for x, y, z, rz in ((0, 0, 0, 4), (.02, .02, .26, -6), (.72, .06, 0, 12)):
        with b.an(x, y, z, rz=rz):
            for g in (-1, 1): b.box((0, g * .2, 0), (.62, .03, .23), HOLZ3, .008); b.box((g * .3, 0, 0), (.03, .4, .23), HOLZ, .008)
            b.box((0, 0, .02), (.58, .38, .1), '#e8f4fa')
            if z or x > .5: [b.use('lack').kugel((-.2 + .1 * i, (-1) ** i * .05, .17), .07, ('#8fb0c4', '#a8c4d4', '#7a9ab0')[i % 3], 7, (.55, 1.9, .45)) for i in range(5)]; b.use('holz')
    b.use('stein').dreh([(0, 0), (.16, 0), (.13, .1), (.11, .38), (.17, .46), (.15, .55), (0, .58)], '#4a5560', 12, c=(-.75, -.1, 0)); b.use('stoff').rohr([(-.75 + .15 * math.cos(t), -.1 + .15 * math.sin(t), .16 + t * .006) for t in np.linspace(0, 18, 40)], .022, '#d8c49a', 4)
@neu
def fahrrad(b):  # lehnt an der Hauswand, entlang x
    n = 18; V, H = (-.5, 0, .3), (.5, 0, .3); b.use('gummi')
    for c in (V, H):
        b.use('gummi').rohr([(c[0] + .28 * math.cos(a), 0, c[2] + .28 * math.sin(a)) for a in np.linspace(0, 2 * math.pi, n + 1)[:-1]], .024, '#2a2f3a', 5, True); b.use('metall'); b.kugel(c, .035, '#dfe5ea', 6); [b.rohr([(c[0] + .26 * math.cos(a), 0, c[2] + .26 * math.sin(a)), (c[0] - .26 * math.cos(a), 0, c[2] - .26 * math.sin(a))], .005, '#dfe5ea', 3, kappe=False) for a in (.2, .82, 1.45, 2.07, 2.7)]
        b.use('lack').rohr([(c[0] + .33 * math.cos(a), 0, c[2] + .33 * math.sin(a)) for a in np.linspace(.2, 2.6, 8)], .022, 'A1', 4)
    k, s, t = (.05, 0, .28), (.2, 0, .74), (-.36, 0, .78)
    for p, q, r in ((k, s, .02), (k, (-.38, 0, .68), .022), ((.18, 0, .66), (-.37, 0, .74), .02), (H, k, .012), (H, (.19, 0, .68), .012), (V, t, .016)): b.rohr([p, q], r, 'A1', 6)
    b.use('metall').rohr([(-.36, 0, .76), (-.36, 0, .9), (-.37, -.2, .94), (-.27, -.26, .92)], .013, '#dfe5ea', 5); b.rohr([(-.36, 0, .9), (-.37, .2, .94), (-.27, .26, .92)], .013, '#dfe5ea', 5); b.use('stoff'); b.kugel((.21, 0, .80), 1, '#6a3f26', 9, (.13, .075, .04)); b.use('metall').dreh([(0, -.015), (.09, -.015), (.09, .015), (0, .015)], '#c3ced6', 12, c=k, rx=90)
    b.use('holz').box((-.6, 0, .74), (.24, .32, .2), HOLZ3, .02); b.use('blatt'); r = random.Random(3)
    for i in range(12): stadt.bluete(b, (-.6 + r.uniform(-.1, .1), r.uniform(-.13, .13), .98 + r.uniform(0, .06)), .05, (ROT, GELB, '#ffffff')[i % 3]); stadt.blatt(b, (-.6 + r.uniform(-.1, .1), r.uniform(-.13, .13), .95), (r.uniform(-1, 1), r.uniform(-1, 1), 1), .07, '#4f9a3f')
@neu
def buecher(b):  # offenes Bücherregal der Stadt
    r = random.Random(8); b.use('holz').box((0, .12, 0), (1.2, .05, 1.75), HOLZ2, .01); [b.box((g * .6, -.03, 0), (.05, .34, 1.75), HOLZ2, .01) for g in (-1, 1)]; b.use('kupfer').quads([[(-.72, .2, 1.95), (.72, .2, 1.95)], [(-.72, -.28, 1.74), (.72, -.28, 1.74)]][::-1], '#4f9a86')
    for z in (.1, .62, 1.14):
        b.use('holz').box((0, -.03, z), (1.16, .3, .035), HOLZ, .005); x = -.55; b.use('glatt')
        while x < .5: w, h = r.uniform(.03, .07), r.uniform(.26, .4); b.box((x + w / 2, .0, z + .035), (w * .92, .2, h), ('#c8404a', '#24406e', '#0f8f78', '#f2b632', '#8c4fa8', '#e8dcc0', '#d8743a')[r.randrange(7)], .0, 'u'); x += w

def haus4(b): stadt.fachwerkhaus(b, 4.9, 1, 3.3, ['x---x'], False, True, holz='#5a3526', dachf='#d8553a', blum=(ROSA, '#ffffff', ROT), gang=True)
NEU['haus4'] = (haus4, True, {}); MEIN.append('haus4')  # Haus mit Durchgang, erst ab Stufe 1, deshalb nicht in welt.glb

def bild(d, datei='strasse.png'):
    import scene; scene.reset(); x = 0; y = 0
    for i, (n, (P, N, C, X, I, *_)) in enumerate(d.items()):
        c = C / 255.; k = X[:, 2] * (1 if X.max() <= 1 else 1 / 255.); k = np.where(np.abs(X[:, 3] - .5 * (1 if X.max() <= 1 else 255)) < .01, 0, k)
        for w, f in ((.5, (.9, .8, .6)), (1., (.75, .15, .12))): c[np.abs(k - w) < .02] *= f
        c = np.where(c > .5, c, c); F = I.reshape(-1, 3); q = P @ rot('z', -28).T + ((i % 7) * 3.2, 0, -(i // 7) * 4); scene.add(n, q, F, c[F].mean(1), N @ rot('z', -28).T)
    scene.world(k=.9); scene.sun((50, 0, -35), 2.6); scene.camera((9.6, -40, -2.6), (9.6, 0, -2.9), 50, ortho=23); scene.render(datei, 1700, 950, 12, False)
if __name__ == '__main__':
    d = stadt.bauen(MEIN)
    if 'bild' in sys.argv: bild(d); sys.exit()
    bau.glb('strasse.glb', d); print(sum(len(x[4]) // 3 for x in d.values()), os.path.getsize('strasse.glb'))
