"""Einfache Fassungen der Hindernisse mit einem Drittel der Dreiecke: für die beiden sparsamen Stufen und für alles, was weit weg ist. Maße und Farben wie in fuhrpark.py."""
from bau import *
from stadt import HELL, GOLD
from fuhrpark import haut, umriss, karosse, tempel, streifen, TEAL, TD, WEISS, DUNKEL, STAHL
LEICHT = {}
def leicht(f): LEICHT[f.__name__] = f; return f

def rad(b, x, y, r, s, w=.2, naben='#c7d3dc'):
    """Rad außen an der Seite s"""
    with b.an(x, y, r, rz=90 * s, m='gummi'):
        with b.an(rx=90): b.dreh([(r * .93, -w), (r, -w * .8), (r, -.03), (r * .92, 0), (r * .68, .0), (r * .66, -.03)], '#20262d', 12); b.use('metall').dreh([(r * .66, -.03), (r * .55, .0), (r * .3, .02), (r * .25, .05), (0, .055)], naben, 10, 30)
def blinkleuchte(b, x, y, z, m, r=.12):
    b.use('gummi').box((x, y, z), (.12, .1, .07), '#222b33', .02); b.use('kunststoff').dreh([(r * 1.1, -.05), (r * 1.1, .05), (r * .95, .06)], '#ffb01f', 16, c=(x, y, z + .07 + r), rx=90); b.use(m)
    for g in (0, 180): b.dreh([(r * .95, .05), (r * .7, .085), (0, .1)], '#ff9410', 16, 90, c=(x, y, z + .07 + r), rx=90, rz=g)
@leicht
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
        if j in (2, 3): return ('lack', TEAL)
        if j == 7:
            if i in vorn: return None
            if i in seite and P[i][1] * P[(i + 1) % m][1] > 0 and -1.5 < (P[i][1] + P[(i + 1) % m][1]) / 2 < -.6: return ('glas', (lauf[i] + lauf[i + 1]) / 2 + (0), 1.52, .83, .68, BAHN, .3 + .1 * (i % 3))
            if -2.0 > (P[i][1] + P[(i + 1) % m][1]) / 2: return ('lack', '#101a24')
        if j >= 11: return ('lack', '#e6edf1')
        return ('lack', WEISS)
    haut(b, G, art, 40); b.use('lack').face([(x, y, 2.23) for x, y, z in G[:, -1]], '#dbe5ea')
    for i in vorn:
        A = [G[i, 7], G[(i + 1) % m, 7], G[(i + 1) % m, 8], G[i, 8]]; N = [norm((q[0] * .35, -.85, .55)) for q in A]; b.face(A, np.array([.77, .85 / 8, BAHN]), N, [(.5 + q[0] / 8, .5 + (q[2] - 1.52) / 8, 1.5 / 8, .5) for q in A])
    f = -L / 2
    for x in (-.62, .62):
        b.use('gummi').box((x, f + .05, .74), (.38, .1, .24), '#141d26', .05); b.use('scheinwerfer').box((x, f + .01, .78), (.3, .07, .15), '#fff3cf', .03); b.use('blinkA' if x < 0 else 'blinkB').box((x * 1.27, f + .06, .79), (.05, .1, .13), '#ff9a1f', .01)
        b.use('scheinwerfer').box((x * 1.18, L / 2 - .05, .86), (.14, .08, .42), '#ff2a1c', .03)
    b.use('gummi').box((0, f + .02, .72), (.72, .08, .2), '#0f171f', .04); [b.use('metall').box((0, f - .02, .745 + k * .055), (.62, .03, .022), '#cfd9df', .006) for k in range(3)]
    b.use('gold').dreh([(0, 0), (.13, 0), (.13, .025), (.1, .04), (0, .04)], GOLD, 16, c=(0, f + .0, .99), rx=90 - 20)
    b.use('kunststoff').box((0, f + .0, .3), (1.5, .2, .2), '#3a4854', .06); b.use('lack').box((0, f - .1, .38), (.42, .015, .1), WEISS, weg='h'); b.use('kunststoff').box((0, L / 2, .3), (1.6, .16, .16), '#3a4854', .05)
    for s in (-1, 1):
        for y in (-1.45, 1.35):
            rad(b, s * (W / 2 + .035), y, .36, s, .24)
            with b.an(s * (W / 2 + .0), y, .36, rz=90 * s): n = 10; b.use('kunststoff').quads(np.array([[(q * math.cos(a), yy, q * math.sin(a)) for q, yy in ((.40, .06), (.40, -.05), (.48, -.05), (.5, .02))] for a in np.linspace(math.pi, 0, n)])[:, ::-1], '#28343f')
        with b.an(s * (W / 2 - .02), .72, 1.42, rz=90 * s): b.use('gold').dreh([(0, 0), (.42, 0), (.42, .02), (.37, .035), (0, .035)], GOLD, 24, rx=90); b.use('lack'); tempel(b, .56, TD, -.045)
        b.use('kunststoff').box((s * (W / 2 + .0), -.05, 1.12), (.03, .16, .04), DUNKEL, .01); b.use('kunststoff').rohr([(s * .86, -1.35, 1.25), (s * 1.0, -1.42, 1.3)], .02, DUNKEL, 5); b.box((s * 1.0, -1.43, 1.2), (.09, .12, .28), DUNKEL, .03)
        b.use('metall').box((s * (W / 2 - .01), .85, 2.0), (.03, 2.4, .03), STAHL, .008)
    # Hecktür mit Tresorrad
    h = L / 2 - .0; b.use('gummi').box((0, h, .72), (.025, .02, 1.3), '#8fa0ac'); [b.box((x, h - .02, .75), (.02, .03, 1.25), '#b9c6cf') for x in (-.72, .72)]
    b.use('metall').dreh([(0, 0), (.3, 0), (.3, .04), (.24, .06), (0, .06)], '#c3cfd7', 18, c=(0, h, 1.35), rx=-90); b.use('gold').dreh([(.19, .07), (.19, .1), (.15, .1), (.15, .07)], GOLD, 18, c=(0, h, 1.35), rx=-90)
    # Dach
    b.use('blinkA').box((-.36, -.55, 2.27), (.3, .2, .12), '#ff9a1f', .04, 'u'); b.use('blinkB').box((.36, -.55, 2.27), (.3, .2, .12), '#ff9a1f', .04, 'u'); b.use('kunststoff').box((0, -.55, 2.2), (1.2, .28, .08), DUNKEL, .02)
    b.use('kunststoff').box((0, 1.0, 2.2), (.9, 1.1, .1), '#cfd9df', .04, 'u'); [b.box((0, .6 + i * .16, 2.3), (.7, .06, .012), '#7b8a95', weg='ulrvh') for i in range(6)]
    with b.an(0, .12, 2.25, rx=-90): b.use('gold'); tempel(b, .5, GOLD, -.0)
@leicht
def huerde(b):  # Absperrschranke: drüberspringen
    RT, WS = '#f0202c', '#ffffff'
    for x in (-.74, .74):
        b.use('gummi').box((x, 0, 0), (.24, .62, .1), '#2a323a', .03, 'u'); b.box((x, 0, .1), (.13, .3, .05), '#39434c', .02, 'u'); b.use('metall').box((x, 0, .1), (.055, .055, .78), '#e6edf1', .012, 'u')
    b.use('kunststoff'); streifen(b, -.95, .95, .5, .84, -.0, 6, RT, WS, .55, .055); streifen(b, -.95, .95, .2, .35, .0, 6, WS, RT, -.55, .04)
    b.use('gummi'); [b.box((g * .95, 0, .48), (.05, .15, .38), '#39434c', .02) for g in (-1, 1)]
    b.use('metall'); [b.dreh([(.035, 0), (.03, .02), (0, .022)], '#c3ced6', 8, c=(x, -.055, z), rx=90) for x in (-.74, .74) for z in (.67, .275)]
    blinkleuchte(b, -.66, 0, .85, 'blinkA'); blinkleuchte(b, .66, 0, .85, 'blinkB')
@leicht
def balken_hoch(b):  # Höhenkontrolle: drunter durchrutschen. Unterkante bei 1.08
    GE, SW = '#ffc21c', '#1f252c'
    for x in (-.98, .98):
        b.use('gummi').box((x, 0, 0), (.36, .56, .13), '#2a323a', .04, 'u'); b.use('lack')
        for i in range(8): b.box((x, 0, .13 + i * .245), (.17, .2, .245), SW if i % 2 else GE, .012, 'ou')
        b.use('metall').box((x, 0, 2.09), (.22, .25, .05), '#d5dde2', .015)
    b.use('lack').box((0, 0, 1.2), (1.8, .2, .68), '#26313b', .03, 'lr'); b.use('kunststoff')
    streifen(b, -.9, .9, 1.08, 1.22, 0, 9, SW, GE, -.9, .14); streifen(b, -.9, .9, 1.86, 2.0, 0, 9, SW, GE, .9, .14)
    # Leuchtende Pfeile nach unten
    b.use('immer')
    for x, k in ((-.58, .72), (0, 1), (.58, .72)):
        for z, c in ((1.52, '#ff4a2a'), (1.70, '#ffd21f')): w, h, t = .2 * k, .2 * k, .1 * k; z = 1.535 + (z - 1.61) * k; [b.face([(x, y, z - h * .5), (x + s * w, y, z + h * .5), (x + s * w, y, z + h * .5 + t), (x, y, z - h * .5 + t)][::s], c) for s in (1, -1) for y in (-.106,)]
    b.use('gummi').box((0, -.0, 1.05), (1.76, .1, .04), '#e8332b', .015)
    blinkleuchte(b, -.98, 0, 2.13, 'blinkA', .1); blinkleuchte(b, .98, 0, 2.13, 'blinkB', .1)
@leicht
def kisten(b):  # Tresorkisten: außen herum
    def kiste(x, y, z, w, d, h, c, dc, rz=0):
        with b.an(x, y, z, rz=rz):
            b.use('lack').box((0, 0, .04), (w, d, h - .04), c, .05); b.box((0, 0, 0), (w * .9, d * .9, .06), '#1d2730')
            b.box((0, -d / 2 - .012, .12), (w * .74, .05, h * .76), dc, .03, 'h')
            for sx in (-1, 1):
                for sy in (-1, 1):
                    for zz in (.03, h - .15): b.use('gold').box((sx * (w / 2 - .06), sy * (d / 2 - .06), zz), (.16, .16, .16), GOLD, .035)
                b.use('metall').box((sx * w * .31, -d / 2 - .04, .2), (.06, .04, .12), '#d5dde2', .012); b.box((sx * w * .31, -d / 2 - .04, h - .32), (.06, .04, .12), '#d5dde2', .012)
                b.use('metall').rohr([(sx * (w / 2 + .01), -.16, h * .58), (sx * (w / 2 + .06), -.12, h * .58), (sx * (w / 2 + .06), .12, h * .58), (sx * (w / 2 + .01), .16, h * .58)], .02, '#d5dde2', 5)
            q = h * .5; b.use('metall').dreh([(.2, 0), (.2, .03), (.16, .05), (.05, .05), (.05, .1), (0, .11)], '#cbd6dd', 18, c=(0, -d / 2 - .035, q + .02), rx=90)
            for a in range(3): b.use('gold').rohr([(-.15 * math.cos(R(a * 60)), -d / 2 - .125, q + .02 - .15 * math.sin(R(a * 60))), (.15 * math.cos(R(a * 60)), -d / 2 - .125, q + .02 + .15 * math.sin(R(a * 60)))], .018, GOLD, 5)
            b.use('immer').box((0, -d / 2 - .03, h - .17), (w * .5, .03, .035), '#ffd35a', .008)
    kiste(-.47, 0, 0, .9, .92, .88, '#2f6fd0', '#4a8ae6'); kiste(.475, .02, 0, .86, .9, .88, '#7a4fdb', '#9a75f0', 0); kiste(.0, .0, .88, .98, .88, .84, '#10a083', '#2cc4a2', 5)
    b.use('gold')
    for i in range(3): b.box((-.2 + i * .19, -.05 + .03 * i, 1.72), (.15, .36, .085), GOLD, .025, 'u')
    b.box((-.1, -.03, 1.805), (.15, .36, .085), '#ffd35a', .025, 'u'); b.box((.1, .0, 1.805), (.15, .36, .085), GOLD, .025, 'u')

def bauen():
    aus = {}
    for n, f in LEICHT.items(): b = B(); f(b); aus[n] = netz(fertig(b))
    return aus
