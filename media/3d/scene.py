import bpy, numpy as np, math
# Oberflächen je Fläche: Rauheit, Metall, Leuchten, Art (0 fest, .25 Laub, .5 Fensterglas, .75 Stoff, 1 Lampe). Siehe KINDS in src/run-surface.js
MAT = dict(putz=(.92, 0, 0, 0), holz=(.72, 0, 0, 0), ziegel=(.8, 0, 0, 0), stein=(.85, 0, 0, 0), lack=(.28, 0, 0, 0), kunststoff=(.45, 0, 0, 0), metall=(.36, .9, 0, 0), gold=(.22, 1, 0, 0), gummi=(.95, 0, 0, 0),
           glas=(.06, 0, 0, .5), blatt=(.7, 0, 0, .25), stoff=(.9, 0, 0, .75), lampe=(.4, 0, 1, 1), standard=(.78, 0, 0, 0))
def mats(me, M):
    """Schreibt das Attribut _mat. M hat eine Zeile je Fläche."""
    a = me.attributes.new('_mat', 'FLOAT_COLOR', 'CORNER'); a.data.foreach_set('color', np.repeat(np.array(M, 'f4'), [len(p.vertices) for p in me.polygons], axis=0).ravel())
def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)
def material(name='farbe', rough=.62, **k):
    m = bpy.data.materials.get(name) or bpy.data.materials.new(name); m.use_nodes = True
    n = m.node_tree.nodes; b = n.get('Principled BSDF')
    a = n.get('vc') or n.new('ShaderNodeVertexColor'); a.name = 'vc'; a.layer_name = 'Color'
    m.node_tree.links.new(a.outputs[0], b.inputs['Base Color']); b.inputs['Roughness'].default_value = rough
    for key, val in k.items(): b.inputs[key].default_value = val
    return m
def add(name, V, F, col, normals=None, origin=(0, 0, 0), mat=None, parent=None, surf=None):
    """Netz mit Flächenfarben, optional glatten Normalen (je Punkt) und eigenem Drehpunkt."""
    o = np.array(origin, float); me = bpy.data.meshes.new(name)
    me.from_pydata((np.array(V) - o).tolist(), [], [list(map(int, f)) for f in F]); me.update()
    ca = me.color_attributes.new('Color', 'FLOAT_COLOR', 'CORNER')
    c = np.repeat(np.array(col), [len(f) for f in F], axis=0)
    ca.data.foreach_set('color', np.c_[c, np.ones(len(c))].astype('f4').ravel())
    if surf is not None: mats(me, surf)
    if normals is not None:
        me.polygons.foreach_set('use_smooth', [True] * len(me.polygons)); me.normals_split_custom_set_from_vertices(np.array(normals).tolist())
    me.materials.append(mat or material()); ob = bpy.data.objects.new(name, me); ob.location = origin
    bpy.context.collection.objects.link(ob)
    if parent: ob.parent = parent; ob.location = o - np.array(parent['at'])
    ob['at'] = list(map(float, o)); return ob
def world(top=(.55, .8, 1), low=(1, .95, .88), k=1.0):
    w = bpy.data.worlds.new('w'); bpy.context.scene.world = w; w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = (*[(a + b) / 2 for a, b in zip(top, low)], 1); w.node_tree.nodes['Background'].inputs[1].default_value = k
def sun(rot=(50, 10, 30), e=3.0, ang=8):
    l = bpy.data.lights.new('s', 'SUN'); l.energy = e; l.angle = math.radians(ang); o = bpy.data.objects.new('s', l); o.rotation_euler = [math.radians(a) for a in rot]; bpy.context.collection.objects.link(o); return o
def camera(at, to, lens=50, ortho=None):
    from mathutils import Vector
    c = bpy.data.cameras.new('c'); c.lens = lens
    if ortho: c.type = 'ORTHO'; c.ortho_scale = ortho
    o = bpy.data.objects.new('c', c); o.location = at; o.rotation_euler = (Vector(to) - Vector(at)).to_track_quat('-Z', 'Y').to_euler(); bpy.context.collection.objects.link(o); bpy.context.scene.camera = o; return o
def render(path, w=700, h=700, samples=24, clear=True):
    s = bpy.context.scene; s.render.engine = 'CYCLES'; s.cycles.samples = samples; s.cycles.use_denoising = True; s.cycles.device = 'CPU'
    s.render.resolution_x, s.render.resolution_y = w, h; s.render.film_transparent = clear; s.view_settings.view_transform = 'Standard'
    s.render.filepath = path; s.render.image_settings.file_format = 'PNG'; bpy.ops.render.render(write_still=True)
def glb(path, **k):
    bpy.ops.export_scene.gltf(filepath=path, export_format='GLB', export_yup=True, export_apply=True, export_animations=False, export_vertex_color='ACTIVE', export_attributes=True, export_lights=False, export_cameras=False, **k)
