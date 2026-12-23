"""Tiere am Weg: Taube, Schwan, Ente, Katze, Dackel, Falter, Fledermaus und Eichhörnchen. Jedes hat wenige eigene Knochen, ihre Gelenke stehen auch in src/run-animals.js.
Farben 'A' und 'B' kommen je Tier aus dem Spiel, so wird aus der Taube auch ein Spatz."""
import leute as L
from leute import *
TIERE = {}
def tier(f):
    out = []
    for L.STUFE in (0, 1): t = Teil(); f(t); out.append(t)
    L.STUFE = 0; TIERE[f.__name__] = out; return f
K = lambda i: lambda p: np.tile([i, i, 0.], (len(p), 1))
K2 = lambda i, j, w: lambda p: np.c_[np.full(len(p), i), np.full(len(p), j), w(p)]
def kugelauge(t, c, r, s, bone, yaw=0, dreh=None):  # kleines Knopfauge mit Glanz aus dem Shader
    n, m = ((10, 3), (6, 1))[L.STUFE]; M = rot('z', yaw * s); V, C = [], []
    for i in range(m + 1):
        for j in range(n): e = i / m * R(88); a = 2 * math.pi * j / n; q = v(math.sin(e) * math.cos(a), -math.cos(e), math.sin(e) * math.sin(a)); V.append(q); C.append((q[0] * .5 + .5, q[2] * .5 + .5, .25 + .5 * (s > 0)))
    V = np.array(V); F = np.array([q for i in range(m) for j in range(n) for q in ((i * n + j, (i + 1) * n + (j + 1) % n, i * n + (j + 1) % n), (i * n + j, (i + 1) * n + j, (i + 1) * n + (j + 1) % n)) if len({tuple(np.round(V[k], 5)) for k in q}) == 3]); r = np.array(r, float); N = unit(V / r) @ M.T; P = (V * r) @ M.T + c
    if np.einsum('ij,ij->', np.cross(P[F[:, 1]] - P[F[:, 0]], P[F[:, 2]] - P[F[:, 0]]), N[F[:, 0]]) < 0: F = F[:, ::-1]
    t.tri(P, F, N, np.array(C), MAT['auge'], bone(P), True)
def flaeche(t, pts, col, bone, m='fell'):  # Umriss, von beiden Seiten sichtbar
    b = bau.B(); P = np.array(pts, float); b.face(P, col); b.face(P[::-1], col); t.bau(mat(b, m), bone)

@tier
def taube(t):  # 0 Rumpf, 1 Kopf, 2 und 3 linker Flügel, 4 und 5 rechter Flügel, 6 Schwanz, 7 Beine
    f = su(.05, ell((0, .0, .155), (.075, .125, .075), rot('x', -18)), ell((0, -.085, .185), (.058, .06, .06))); lo, hi = (-.2, -.3, .02), (.2, .3, .4)
    t.sdf(f, lo, hi, .018, 170, 'A', 'fell', K(0), [('B', lambda p: np.maximum(np.maximum(.052 - np.abs(p[..., 0]) - .0, np.abs(p[..., 1] - .045 - (p[..., 2] - .15) * .5) - .085), np.abs(p[..., 2] - .165) - .05), 'fell'), ('#3a3f4c', lambda p: np.maximum(.052 - np.abs(p[..., 0]), np.abs(p[..., 1] - .075) - .010), 'fell', 1)])
    k = su(.03, cap((0, -.10, .20), (0, -.115, .275), .042, .034), ell((0, -.125, .295), (.040, .046, .041))); t.sdf(k, (-.1, -.25, .15), (.1, 0, .37), .014, 110, 'B', 'fell', K2(0, 1, lambda p: sm(.20, .26, p[:, 2])), [('#5aa88a', lambda p: np.abs(p[..., 2] - .232) - .014, 'fell', 1)])
    b = bau.B(); b.dreh([(.013, 0), (.0, .045)], '#e8a04c', 5, c=(0, -.165, .292), rx=100); t.bau(mat(b, 'lack'), K(1))
    for s in (1, -1): kugelauge(t, v(.033 * s, -.145, .305), (.013, .009, .014), s, K(1), 45)
    flaeche(t, [(-.04, .10, .15), (.04, .10, .15), (.055, .25, .125), (0, .265, .125), (-.055, .25, .125)], 'W.8', K(6)); b = bau.B()
    for s in (1, -1): b.rohr([(.028 * s, .0, .11), (.03 * s, -.005, .0)], .006, '#e8705a', 3); b.box((.03 * s, -.02, 0), (.022, .045, .006), '#e8705a')
    t.bau(mat(b, 'haut'), K(7))
    for s, i in ((1, 2), (-1, 4)):
        flaeche(t, [(.05 * s, -.055, .20), (.17 * s, -.075, .21), (.17 * s, .07, .20), (.05 * s, .085, .19)][::s], 'A1', K(i)); flaeche(t, [(.17 * s, -.075, .21), (.27 * s, -.045, .21), (.345 * s, .045, .205), (.25 * s, .075, .20), (.17 * s, .07, .20)][::s], 'W1', K(i + 1))
@tier
def schwan(t):  # 0 Rumpf, 1 bis 3 Hals, 4 Kopf, 5 und 6 Flügel
    f = su(.08, ell((0, .05, .10), (.21, .40, .19)), ell((0, .42, .20), (.07, .14, .05), rot('x', -30))); t.sdf(f, (-.4, -.6, -.2), (.4, .75, .5), .05, 260, '#fdfcf8', 'fell', K(0))
    pts = [v(0, -.26, .12), v(0, -.40, .30), v(0, -.33, .52), v(0, -.33, .70), v(0, -.45, .78)]; P = curve(pts, 4); h = path(P, list(np.interp(np.linspace(0, 1, len(P)), [0, .3, 1], [.095, .06, .046]))); t.sdf(su(.05, h, ell((0, -.47, .775), (.052, .078, .05))), (-.2, -.7, 0), (.2, -.05, .95), .028, 230, '#fdfcf8', 'fell', lambda p: (lambda w: np.c_[np.clip(np.round(w).astype(int), 1, 4) - 1, np.clip(np.round(w).astype(int), 1, 4), sm(-.4, .4, w - np.clip(np.round(w), 1, 4))])(along(pts, p) + .5))
    t.sdf(cap((0, -.53, .77), (0, -.63, .745), .024, .013), (-.1, -.75, .65), (.1, -.45, .85), .016, 50, '#ff8a2e', 'lack', K(4), [('#22222a', lambda p: -.545 - p[..., 1], 'lack')])
    for s in (1, -1):
        kugelauge(t, v(.046 * s, -.50, .79), (.012, .009, .013), s, K(4), 60); g = su(.05, ell((.17 * s, .10, .22), (.075, .30, .14), rot('x', -14)), ell((.13 * s, .36, .32), (.05, .15, .07), rot('x', -28))); t.sdf(g, (.17 * s - .25, -.35, 0), (.17 * s + .25, .65, .55), .045, 130, '#ffffff', 'fell', K(4 + (1 if s > 0 else 2)))
@tier
def ente(t):  # 0 Rumpf, 1 Kopf
    f = su(.05, ell((0, .02, .06), (.105, .185, .095)), ell((0, .20, .115), (.05, .07, .035), rot('x', -30))); t.sdf(f, (-.2, -.3, -.1), (.2, .35, .3), .028, 130, 'A', 'fell', K(0), [('#fbf6ea', lambda p: .155 - p[..., 1] , 'fell', 1)] if 0 else [('#7a4a2a', lambda p: p[..., 1] + .09, 'fell')])
    k = su(.03, cap((0, -.12, .10), (0, -.14, .20), .045, .04), ell((0, -.155, .225), (.052, .06, .05))); t.sdf(k, (-.12, -.27, .02), (.12, 0, .33), .018, 100, 'B', 'fell', K2(0, 1, lambda p: sm(.11, .17, p[:, 2])), [('#fffdf4', lambda p: np.abs(p[..., 2] - .155) - .012, 'fell')])
    t.sdf(ell((0, -.23, .212), (.03, .045, .012)), (-.08, -.31, .17), (.08, -.16, .26), .014, 40, '#ffc02e', 'lack', K(1))
    for s in (1, -1): kugelauge(t, v(.043 * s, -.185, .24), (.012, .009, .013), s, K(1), 50)
@tier
def mieze(t):  # sitzende Katze: 0 Rumpf, 1 Kopf, 2 bis 4 Schwanz, 5 und 6 Ohren
    f = su(.05, ell((0, .05, .12), (.115, .135, .125)), cap((0, .0, .15), (0, -.045, .28), .09, .065), both(cap((.045, -.085, .20), (.045, -.11, .03), .034, .030)), both(ell((.075, -.02, .05), (.05, .10, .05)))); streif = lambda p: np.maximum(np.abs((p[..., 2] + p[..., 1] * .3) % .075 - .037) - .011, .035 - np.abs(p[..., 0]) - p[..., 1])
    t.sdf(f, (-.2, -.2, -.02), (.2, .25, .42), .026, 330, 'A', 'fell', K(0), [('B', streif, 'fell'), ('#fff6ea', lambda p: np.maximum(np.hypot(p[..., 0] / .05, (p[..., 2] - .23) / .07) - 1, p[..., 1] + .03), 'fell'), ('#fff6ea', lambda p: p[..., 2] - .035, 'fell')])
    h = su(.04, ell((0, -.075, .385), (.115, .10, .098)), ell((0, -.155, .355), (.05, .04, .034))); t.sdf(h, (-.2, -.27, .22), (.2, .1, .55), .02, 300, 'A', 'fell', K(1), [('B', lambda p: np.maximum(np.abs(np.abs(p[..., 0] / .024) % 2 - 1) - .5, np.maximum(.435 - p[..., 2], np.abs(p[..., 0]) - .06)), 'fell'), ('#fff6ea', lambda p: np.hypot(p[..., 0] / .062, (p[..., 2] - .345) / .045) - 1 + np.maximum(p[..., 1] + .13, 0) * 9, 'fell')])
    t.sdf(ell((0, -.196, .372), (.013, .009, .009)), (-.04, -.23, .34), (.04, -.16, .4), .008, 20, '#e8687a', 'lack', K(1))
    for s, i in ((1, 5), (-1, 6)):
        kugelauge(t, v(.046 * s, -.158, .40), (.026, .018, .030), s, K(1), 18); a, b = v(.066 * s, -.05, .445), v(.098 * s, -.045, .555); g = squash(cap(a, b, .042, .006), 2., (0, -.05, 0)); t.sdf(g, np.minimum(a, b) - .07, np.maximum(a, b) + .07, .015, 50, 'A', 'fell', K(i), [('#f7b0a6', lambda p, a=a, b=b: np.maximum(cap(a, b - (b - a) * .2, .026, .003)(p * [1, 0, 1] + [0, -.05, 0]), p[..., 1] + .055), 'fell')])
    pts = [v(0, .16, .05), v(.10, .24, .04), v(.21, .19, .05), v(.25, .06, .07)]; P = curve(pts, 4); t.sdf(path(P, [.032] * (len(P) - 1) + [.024]), P.min(0) - .06, P.max(0) + .06, .02, 110, 'A', 'fell', lambda p: (lambda w: np.c_[np.clip(np.round(w).astype(int), 1, 2) + 1, np.clip(np.round(w).astype(int), 1, 2) + 2, sm(-.4, .4, w - np.clip(np.round(w), 1, 2))])(along(pts, p)), [('B', lambda p: np.abs((p[..., 0] + p[..., 1] * .4) % .07 - .035) - .012, 'fell')])
@tier
def dackel(t):  # 0 Rumpf, 1 Kopf, 2 und 3 Schwanz, 4 bis 7 Beine (vorn links, vorn rechts, hinten links, hinten rechts), 8 und 9 Ohren
    f = su(.05, cap((0, -.21, .215), (0, .20, .20), .095, .085), cap((0, -.21, .23), (0, -.285, .325), .078, .066)); t.sdf(f, (-.2, -.45, .05), (.2, .36, .45), .028, 260, 'A', 'fell', K(0), [('B', lambda p: p[..., 2] - .16 + np.maximum(-.23 - p[..., 1], 0) * .6, 'fell')])
    b = lambda p: np.hypot(np.hypot(p[..., 0], (p[..., 1] + .262) * .9 + (p[..., 2] - .29) * .6) - .076, (p[..., 2] - .29) - (p[..., 1] + .26) * .7) - .013; t.sdf(b, (-.13, -.4, .15), (.13, -.12, .42), .017, 80, '#e8483c', 'leder', K(0))
    h = su(.04, ell((0, -.32, .395), (.085, .095, .08)), cap((0, -.36, .375), (0, -.50, .345), .055, .036)); t.sdf(h, (-.16, -.6, .25), (.16, -.18, .52), .022, 260, 'A', 'fell', K(1), [('B', lambda p: p[..., 2] - .345 + np.maximum(-.42 - p[..., 1], 0) * -.3 + np.maximum(p[..., 1] + .34, 0) * 3, 'fell'), ('B', lambda p: np.min([np.linalg.norm(p - v(x, -.385, .455), axis=-1) - .018 for x in (-.035, .035)], 0), 'fell', 1)])
    t.sdf(ell((0, -.538, .352), (.021, .016, .016)), (-.05, -.58, .31), (.05, -.5, .4), .01, 30, '#1c1a20', 'lack', K(1))
    pts = [v(0, .27, .23), v(0, .37, .31), v(0, .44, .43)]; t.sdf(path(pts, [.026, .021, .010]), (-.05, .2, .18), (.05, .5, .48), .018, 50, 'A', 'fell', lambda p: np.c_[np.full(len(p), 2), np.full(len(p), 3), sm(.7, 1.3, along(pts, p))])
    for s, i in ((1, 0), (-1, 1)):
        kugelauge(t, v(.043 * s, -.398, .415), (.018, .013, .020), s, K(1), 28); a, c = v(.075 * s, -.30, .435), v(.115 * s, -.31, .30); t.sdf(squash(cap(a, c, .036, .046), 1.9, (0, -.30, 0)) if 0 else (lambda p, a=a, c=c, s=s: cap(a, c, .034, .046)((p - a) * [2.2, 1, 1] + a) / 1.6), np.minimum(a, c) - .07, np.maximum(a, c) + .07, .018, 60, 'A', 'fell', K(8 + i))
        for y, k in ((-.20, 4), (.20, 6)): g = su(.03, cap((.062 * s, y, .17), (.066 * s, y, .035), .040, .030), ell((.066 * s, y - .02, .024), (.032, .045, .024))); t.sdf(g, (.065 * s - .08, y - .1, -.02), (.065 * s + .08, y + .1, .25), .02, 60, 'B', 'fell', K(k + i))
@tier
def falter(t):  # 0 Leib, 1 und 2 Flügel
    b = bau.B(); b.rohr([(0, -.028, 0), (0, .0, .004), (0, .035, 0)], [.003, .006, .003], '#2a2226', 4); t.bau(mat(b, 'haut'), K(0))
    for s, i in ((1, 1), (-1, 2)): flaeche(t, [(.004 * s, -.015, .003), (.06 * s, -.062, .003), (.088 * s, -.048, .003), (.075 * s, -.006, .003), (.004 * s, .004, .003)][::s], 'W1', K(i)); flaeche(t, [(.004 * s, .002, .003), (.068 * s, .004, .002), (.062 * s, .046, .002), (.03 * s, .056, .002)][::s], 'A1', K(i))
@tier
def fledermaus(t):  # 0 Leib, 1 und 2 linker Flügel, 3 und 4 rechter Flügel
    f = su(.03, ell((0, 0, 0), (.05, .05, .07)), ell((0, -.01, .075), (.052, .05, .046)), both(cap((.026, 0, .10), (.045, .0, .16), .02, .004))); t.sdf(f, (-.15, -.12, -.12), (.15, .12, .22), .02, 130, '#5a4468', 'fell', K(0))
    for s, i in ((1, 1), (-1, 3)): kugelauge(t, v(.021 * s, -.052, .085), (.014, .010, .016), s, K(0), 12); flaeche(t, [(.03 * s, .0, .05), (.15 * s, .0, .10), (.15 * s, .0, -.06), (.09 * s, 0, -.035), (.03 * s, 0, -.04)][::s], '#7a5c8c', K(i)); flaeche(t, [(.15 * s, .0, .10), (.30 * s, 0, .035), (.265 * s, 0, -.03), (.21 * s, 0, -.025), (.15 * s, 0, -.06)][::s], '#6a4f7c', K(i + 1))
@tier
def hoernchen(t):  # sitzendes Eichhörnchen: 0 Rumpf, 1 Kopf, 2 und 3 Schwanz
    f = su(.04, ell((0, .02, .09), (.075, .08, .095)), ell((0, -.02, .16), (.055, .055, .07)), both(ell((.05, -.05, .025), (.026, .055, .025))), both(cap((.045, -.05, .165), (.018, -.10, .15), .020, .017))); hell = lambda p: np.maximum(np.abs(p[..., 0]) - .035, p[..., 1] + .045); t.sdf(f, (-.15, -.2, -.02), (.15, .15, .3), .02, 200, 'A', 'fell', K(0), [('#fff0dc', hell, 'fell')])
    h = su(.03, ell((0, -.045, .275), (.066, .066, .058)), ell((0, -.105, .258), (.028, .028, .022)), both(cap((.038, -.03, .32), (.055, -.02, .395), .022, .004))); t.sdf(h, (-.13, -.18, .18), (.13, .06, .43), .017, 200, 'A', 'fell', K(1), [('#fff0dc', lambda p: p[..., 2] - .25 + np.maximum(p[..., 1] + .06, 0) * 4, 'fell')]); t.sdf(ell((0, -.133, .264), (.010, .008, .008)), (-.03, -.16, .24), (.03, -.1, .29), .007, 16, '#2a1312', 'lack', K(1))
    for s in (1, -1): kugelauge(t, v(.040 * s, -.092, .288), (.017, .012, .019), s, K(1), 28)
    pts = [v(0, .09, .05), v(0, .19, .13), v(0, .17, .30), v(0, .24, .40)]; P = curve(pts, 4); t.sdf(path(P, list(np.interp(np.linspace(0, 1, len(P)), [0, .3, .75, 1], [.03, .065, .078, .02]))), (-.12, 0, -.05), (.12, .36, .52), .028, 150, 'B', 'fell', lambda p: np.c_[np.full(len(p), 2), np.full(len(p), 3), sm(1, 2, along(pts, p))])
    q = v(0, -.125, .165); t.sdf(ell(q, (.024, .022, .026)), q - .04, q + .04, .014, 24, '#a5672e', 'lack', K(0), [('#6a3f22', lambda p: q[2] + .006 - p[..., 2], 'lack')])
def alle():
    d = {}
    for n, (a, f) in TIERE.items(): d[n] = a.netz(); d[n + '_'] = f.netz()
    return d
