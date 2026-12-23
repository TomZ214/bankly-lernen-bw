import sys, math, random, numpy as np
from sdf import *; import scene, bpy, bmesh
from mathutils import Vector
from mathutils.bvhtree import BVHTree
R = math.radians
class M:
    """Sammelt farbige Grundkörper zu einem Netz. Boden bei z = 0, Vorderseite zeigt nach −y."""
    def __init__(s): s.V, s.F, s.C, s.S, s.M, s.mat = [], [], [], [], [], 'standard'
    def use(s, mat): s.mat = mat; return s  # gilt für alle folgenden Teile, Namen siehe scene.MAT
    def add(s, V, F, c, smooth=False, at=(0, 0, 0), rz=0, rx=0, ry=0):
        V = np.array(V, float); m = np.eye(3)
        for ax, d in (('x', rx), ('y', ry), ('z', rz)):
            if d: m = rot(ax, d) @ m
        n = sum(len(v) for v in s.V); s.V.append(V @ m.T + np.array(at)); s.F += [tuple(int(i) + n for i in f) for f in F]
        cols = c if isinstance(c, list) else [c] * len(F); s.C += [hexc(x) if isinstance(x, str) else x for x in cols]; s.S += [smooth] * len(F); s.M += [scene.MAT[s.mat]] * len(F); return s
    def box(s, c, d, col, **k):  # c = Mitte unten, d = Breite, Tiefe, Höhe
        x, y, z = d[0] / 2, d[1] / 2, d[2]
        V = [(-x, -y, 0), (x, -y, 0), (x, y, 0), (-x, y, 0), (-x, -y, z), (x, -y, z), (x, y, z), (-x, y, z)]
        return s.add(V, [(0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7), (4, 5, 6, 7), (3, 2, 1, 0)], col, at=c, **k)
    def cyl(s, c, r, h, col, n=10, r2=None, smooth=True, cap=True, **k):
        r2 = r if r2 is None else r2; a = [2 * math.pi * i / n + math.pi / n for i in range(n)]
        V = [(r * math.cos(t), r * math.sin(t), 0) for t in a] + [(r2 * math.cos(t), r2 * math.sin(t), h) for t in a]
        s.add(V, [(i, (i + 1) % n, n + (i + 1) % n, n + i) for i in range(n)], col, smooth, at=c, **k)
        if cap: s.add(V, [tuple(range(n, 2 * n)), tuple(range(n - 1, -1, -1))], col, at=c, **k)
        return s
    def prism(s, pts, y0, y1, col, **k):  # Fläche in x/z, gezogen entlang y
        n = len(pts); V = [(x, y0, z) for x, z in pts] + [(x, y1, z) for x, z in pts]
        return s.add(V, [tuple(range(n)), tuple(range(2 * n - 1, n - 1, -1))] + [((i + 1) % n, i, n + i, n + (i + 1) % n) for i in range(n)], col, **k)
    def ball(s, c, r, col, n=8, sq=(1, 1, 1), jitter=0, smooth=True, seed=1):
        rnd = random.Random(seed); m = max(4, n // 2 + 1); V = [(0, 0, -1)]
        for i in range(1, m):
            t = math.pi * i / m
            V += [(math.sin(t) * math.cos(2 * math.pi * (j + i % 2 / 2) / n), math.sin(t) * math.sin(2 * math.pi * (j + i % 2 / 2) / n), -math.cos(t)) for j in range(n)]
        V.append((0, 0, 1)); F = []
        for j in range(n): F.append((0, 1 + (j + 1) % n, 1 + j)); F.append((len(V) - 1, 1 + (m - 2) * n + j, 1 + (m - 2) * n + (j + 1) % n))
        for i in range(m - 2):
            for j in range(n): a, b = 1 + i * n + j, 1 + i * n + (j + 1) % n; F.append((a, b, b + n, a + n))
        V = [tuple(np.array(p) * r * np.array(sq) * (1 + jitter * (rnd.random() - .5))) for p in V]; return s.add(V, F, col, smooth, at=c)
    def sdf(s, f, lo, hi, step, tris, base, layers=(), **k):
        V, F = mesh(f, lo, hi, step, tris); V, F, c = paint(V, F, base, layers); return s.add(V, F, [x for x in c], True, **k)
def finish(name, m, bevel=0, ao=True, cells=0, floor=True, strength=.5, reach=2.2):
    me = bpy.data.meshes.new(name); me.from_pydata(np.concatenate(m.V).tolist(), [], m.F); me.update()
    bm = bmesh.new(); bm.from_mesh(me); lay = bm.faces.layers.int.new('i'); bm.faces.ensure_lookup_table()
    for i, f in enumerate(bm.faces): f[lay] = i; f.smooth = m.S[i]
    if cells:
        for _ in range(3):
            long = [e for e in bm.edges if e.calc_length() > cells]
            if long: bmesh.ops.subdivide_edges(bm, edges=long, cuts=1, use_grid_fill=True)
    if bevel:
        bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-5)
        ed = [e for e in bm.edges if len(e.link_faces) == 2 and e.calc_face_angle(0) > .7 and min(f.calc_area() for f in e.link_faces) > .004]
        bmesh.ops.bevel(bm, geom=ed, offset=bevel, segments=2, affect='EDGES', profile=.6, clamp_overlap=True)
        for f in bm.faces: f.smooth = True
    bmesh.ops.triangulate(bm, faces=bm.faces); bm.to_mesh(me); idx = [f[lay] for f in bm.faces]; bm.free(); me.update()
    if bevel: me.shade_smooth_by_angle(angle=R(38)) if hasattr(me, 'shade_smooth_by_angle') else None
    C = np.array(m.C)[idx]; tree_v = [v.co.copy() for v in me.vertices]; polys = [tuple(p.vertices) for p in me.polygons]
    if floor and ao:
        k = len(tree_v); tree_v += [Vector(p) for p in ((-60, -60, -.01), (60, -60, -.01), (60, 60, -.01), (-60, 60, -.01))]; polys.append((k, k + 1, k + 2, k + 3))
    tree = BVHTree.FromPolygons(tree_v, polys); rnd = random.Random(3)
    dirs = []
    for i in range(28):
        z = (i + .5) / 28; a = i * 2.399963; r = math.sqrt(1 - z * z); dirs.append(Vector((r * math.cos(a), r * math.sin(a), z)))
    col = np.zeros((len(me.loops), 4), 'f4'); col[:, 3] = 1; cache = {}
    nor = [tuple(l.vector) for l in me.corner_normals]
    for p in me.polygons:
        for li in p.loop_indices:
            a = 1.
            if ao:
                n = Vector(nor[li]); co = me.vertices[me.loops[li].vertex_index].co; key = (tuple(round(x, 3) for x in co), tuple(round(x, 1) for x in n))
                if key not in cache:
                    q = n.to_track_quat('Z', 'Y'); o = co + n * .02 + (p.center - co) * .02; h = 0
                    for d in dirs:
                        hit = tree.ray_cast(o, q @ d, reach)
                        if hit[0] is not None: h += (1 - hit[3] / reach) ** .7
                    cache[key] = 1 - h / len(dirs)
                a = 1 - strength * (1 - cache[key]) * 1.5; a = max(.38, min(1, a))
            c = C[p.index]; col[li, :3] = c * np.array([a ** 1.05, a ** 1.0, a ** .88])
    ca = me.color_attributes.new('Color', 'FLOAT_COLOR', 'CORNER'); ca.data.foreach_set('color', col.ravel())
    scene.mats(me, np.array(m.M)[idx]); me.materials.append(scene.material('welt', .8)); ob = bpy.data.objects.new(name, me); bpy.context.collection.objects.link(ob); return ob
W = {}
def asset(**k):
    def d(f): W[f.__name__] = (f, k); return f
    return d
TEAL, TD, GOLD, CREAM, RED, WHITE = '#12a585', '#0a7a64', '#ffc53a', '#fff6e4', '#ef5350', '#ffffff'
@asset(bevel=0, strength=.4, floor=False)
def muenze():
    m = M(); n = 22; m.cyl((0, .055, 0), .36, .11, '#ffbe2e', n, rx=90); m.cyl((0, .075, 0), .285, .15, '#ffe08a', n, rx=90); m.cyl((0, .08, 0), .245, .16, '#f8b21f', n, rx=90)
    for s in (-1, 1):
        for a in range(45, 316, 27): t, u = R(a), R(a + 27); m.add([(s * (.02 + q * math.cos(k)), s * -.095, q * math.sin(k)) for k in (t, u) for q in (.105, .155)], [(0, 1, 3, 2)], '#fff6d2') if a < 300 else None
        for z in (.032, -.032): m.box((s * -.045, s * -.09, z - .015), (.19, .014, .032), '#fff6d2')
    return m
@asset(bevel=.04, strength=.35)
def tor():  # ein Tor je Spur, Schild kommt als Textur in der App dazu
    m = M()
    for x in (-1.0, 1.0): m.box((x, 0, 0), (.3, .5, .25), '#e8eef2'); m.box((x, 0, .2), (.2, .3, 2.55), '#ffffff'); m.ball((x, 0, 4.05), .15, GOLD, 8)
    m.box((0, 0, 2.6), (2.16, .3, 1.32), '#ffffff'); return m
@asset(floor=False, strength=.3)
def schild():
    m = M(); f = lambda p: np.maximum(np.abs(p[..., 1]) - .10 - .0 * p[..., 2], np.maximum(np.abs(p[..., 0]) - .44 * np.sqrt(np.clip(1 - np.clip((-.02 - p[..., 2]) / .56, 0, 1) ** 2, 0, 1)), np.maximum(p[..., 2] - .44 + .25 * np.abs(p[..., 0]) ** 1.5 * .6, -p[..., 2] - .58)))
    g = lambda p: f(p) - .02
    m.sdf(g, (-.6, -.3, -.75), (.6, .3, .65), .035, 900, '#dff3ff', [('#2f8fe6', lambda p: f(np.stack([p[..., 0] * 1.22, p[..., 1] * .5, p[..., 2] * 1.2 + .015], -1)))])
    for s in (-1, 1): m.add([(s * x, s * -.135, z) for x, z in ((-.2, .0), (-.1, .1), (-.03, .02), (.17, .24), (.26, .14), (-.03, -.17))], [(0, 5, 2, 1), (5, 4, 3, 2)], WHITE)
    return m
@asset(floor=False, strength=.3)
def magnet():
    m = M(); pts = [(.32 * math.cos(R(a)), 0, .32 * math.sin(R(a)) - .08) for a in range(180, 361, 20)]
    f = mn2(*[cap(a, b, .135) for a, b in zip([(-.32, 0, .38)] + pts, pts + [(.32, 0, .38)])]); m.sdf(f, (-.6, -.25, -.65), (.6, .25, .65), .04, 900, RED, [('#eef3f6', lambda p: .24 - p[..., 2])]); return m
def mn2(*fs): return lambda p: np.min([f(p) for f in fs], 0)
@asset(floor=False, strength=.3)
def doppel():
    m = M(); m.cyl((0, .1, 0), .5, .2, '#7a56e0', 20, rx=90); m.cyl((0, .13, 0), .4, .26, '#9a7bf2', 20, rx=90)
    for s in (-1, 1):
        for a in (45, -45): m.add([(s * (-.19 + u * math.cos(R(a)) - v_ * math.sin(R(a))), s * -.15, u * math.sin(R(a)) + v_ * math.cos(R(a)) - .02) for u, v_ in ((-.13, -.032), (.13, -.032), (.13, .032), (-.13, .032))], [(0, 1, 2, 3)], WHITE)
        P = [(.03, .10), (.08, .19), (.20, .19), (.25, .09), (.21, .0), (.06, -.13)]
        for a, b in zip(P, P[1:]):
            a, b = np.array(a), np.array(b); n = np.array([-(b - a)[1], (b - a)[0]]); n = n / np.linalg.norm(n) * .035; e = (b - a) / np.linalg.norm(b - a) * .02
            m.add([(s * q[0], s * -.15, q[1] - .02) for q in (a - n - e, b - n + e, b + n + e, a + n - e)], [(0, 1, 2, 3)], WHITE)
        m.add([(s * x, s * -.15, z) for x, z in ((.02, -.2), (.27, -.2), (.27, -.13), (.02, -.13))], [(0, 1, 2, 3)], WHITE)
    return m
@asset(floor=False, strength=.3)
def herz():
    m = M(); f = lambda p: ((p[..., 0] / .5) ** 2 + (p[..., 1] / .3) ** 2 * 1.2 + ((p[..., 2] + .02) / .48 - .62 * np.sqrt(np.abs(p[..., 0] / .5) + .02)) ** 2 - 1) * .2; m.sdf(f, (-.75, -.45, -.8), (.75, .45, .95), .045, 900, '#ff5269', [('#ffa3b0', lambda p: np.linalg.norm((p - np.array([-.25, -.24, .33])) * [1, .5, 1.5], axis=-1) - .1)]); return m
def build(names=None):
    obs = {}
    for n, (f, k) in W.items():
        if names and n not in names: continue
        try: obs[n] = finish(n, f(), **k)
        except Exception as e: print('FEHLER', n, repr(e)); raise
    return obs
def show(file, args):
    """Baut alles, was angemeldet ist, schreibt <file>.glb und ein Vorschaubild <file>.png. Mit Namen als Argumenten nur diese und ohne glb."""
    import time, os; t = time.time(); scene.reset(); o = build(args or None); print({n: len(x.data.polygons) for n, x in o.items()}, round(time.time() - t, 1), 's')
    if not args: scene.glb(file + '.glb'); print(os.path.getsize(file + '.glb'))
    x = y = row = 0
    for n, ob in o.items():
        big = max(ob.dimensions.x, ob.dimensions.y * .6)
        if x + big > 46: x = 0; y += row + 4; row = 0
        ob.location = (x + big / 2 + (0), y, 0 if ob.bound_box[0][2] > -.2 else -ob.bound_box[0][2]); x += big + 1.2; row = max(row, ob.dimensions.y + ob.dimensions.z * .75)
    scene.world(k=.7); scene.sun((42, 0, -28), 2.8)
    m2 = bpy.data.meshes.new('g'); m2.from_pydata([(-20, -20, -.02), (70, -20, -.02), (70, 160, -.02), (-20, 160, -.02)], [], [(0, 1, 2, 3)]); g = bpy.data.objects.new('g', m2); mt = bpy.data.materials.new('g'); mt.use_nodes = True; mt.node_tree.nodes['Principled BSDF'].inputs[0].default_value = (.75, .9, .85, 1); m2.materials.append(mt); bpy.context.collection.objects.link(g)
    Y = y + row; scene.camera((23, -60, 52 + Y * .3), (23, Y * .42, 0), 50, ortho=max(50, Y * 1.15)); scene.render(file + '.png', 1500, int(1500 * min(1.1, max(.45, Y * .9 / 50))), 16, False); print('fertig', round(time.time() - t, 1))

def alles():
    """Münzen aus dieser Datei und die Bauten aus stadt.py, fuhrpark.py und bauwerke.py zusammen in welt.glb. Die feinen
    Hindernisse kommen in eine eigene Datei, die nur die guten Stufen laden, ihre einfachen Fassungen in welt.glb."""
    import os, bau, stadt, fuhrpark, fuhrpark_leicht, bauwerke; neu = stadt.bauen(); scene.reset(); o = build([n for n in W if n not in neu and n not in ('schild', 'magnet', 'doppel', 'herz')])
    d = {n: bau.netz(bau.aus_blender(x)) for n, x in o.items()}; d.update(neu); fein = {n: d.pop(n) for n in fuhrpark_leicht.LEICHT}; d.update(fuhrpark_leicht.bauen())
    for name, teile in (('welt.glb', d), ('fuhrpark.glb', fein)): bau.glb(name, teile); print({n: len(x[4]) // 3 for n, x in teile.items()}, os.path.getsize(name))
if __name__ == '__main__': show('welt', sys.argv[1:]) if sys.argv[1:] else alles()
