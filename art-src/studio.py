# Gemeinsames Fotostudio für alle 3D-Grafiken: Licht, Werkstoffe, Formen. Braucht: pip install bpy numpy scikit-image pillow
import bpy, math, os, sys, numpy as np
from mathutils import Vector, Matrix
from skimage.measure import marching_cubes
TMP = os.environ.get('ART_TMP', '/tmp/art'); os.makedirs(TMP, exist_ok=True)

def lin(h):
    h = h.lstrip('#'); c = [int(h[i:i+2], 16) / 255 for i in (0, 2, 4)]
    return tuple(x / 12.92 if x <= .04045 else ((x + .055) / 1.055) ** 2.4 for x in c) + (1,)

def reset(size=512, samples=96, cam=(0, -9, 1.0), look=(0, 0, 0), lens=70, glow=1.0):
    """Dunkles Studio: warmes Hauptlicht, blaue Kantenlichter, Lichtstreifen für die Spiegelungen im Metall."""
    bpy.ops.wm.read_factory_settings(use_empty=True)
    s = bpy.context.scene; r = s.render; r.engine = 'CYCLES'; s.cycles.device = 'CPU'; s.cycles.samples = samples
    s.cycles.use_denoising = True; s.cycles.max_bounces = 8; s.cycles.caustics_reflective = s.cycles.caustics_refractive = False; s.cycles.sample_clamp_indirect = 6
    r.resolution_x = r.resolution_y = size; r.film_transparent = True; r.image_settings.file_format = 'PNG'; r.image_settings.color_mode = 'RGBA'
    r.threads_mode = 'FIXED'; r.threads = int(os.environ.get('THREADS', 4)); s.view_settings.view_transform = 'AgX'; s.view_settings.look = 'AgX - Punchy'; s.view_settings.exposure = .35
    w = bpy.data.worlds.new('w'); s.world = w; w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = (.05, .085, .2, 1); w.node_tree.nodes['Background'].inputs[1].default_value = .9
    def area(loc, sx, sy, power, col, to=(0, 0, 0)):
        d = bpy.data.lights.new('l', 'AREA'); d.energy = power * glow; d.shape = 'RECTANGLE'; d.size = sx; d.size_y = sy; d.color = col
        o = bpy.data.objects.new('l', d); o.location = loc; o.rotation_euler = (Vector(to) - Vector(loc)).to_track_quat('-Z', 'Y').to_euler(); s.collection.objects.link(o)
    warm, cool, white = (1, .8, .55), (.25, .5, 1), (1, .97, .93)
    area((-4.5, -6, 5), 2.6, 2.6, 620, warm); area((1.5, -8.5, 3.2), 5, 1.3, 300, white)      # Hauptlicht, Streifen vorn
    area((5.5, -3, 1.5), .7, 6, 330, cool); area((-5.5, 1, .5), .7, 6, 480, cool)               # blaue Streifen seitlich
    area((4, 5, 3.5), 2.5, 3, 950, cool); area((-3.5, 5, 4.5), 2.5, 2, 620, warm)                # Gegenlicht
    area((0, 0, 7), 3.5, 3.5, 330, white); area((0, -5, -5), 5, 2, 120, cool)                   # oben, unten
    c = bpy.data.cameras.new('c'); c.lens = lens; o = bpy.data.objects.new('c', c); o.location = cam
    o.rotation_euler = (Vector(look) - Vector(cam)).to_track_quat('-Z', 'Y').to_euler(); s.collection.objects.link(o); s.camera = o
    return s

def render(path):
    bpy.context.scene.render.filepath = path; bpy.ops.render.render(write_still=True)

# ---------- Werkstoffe ----------
def mat(col, rough=.28, metal=0, coat=.6, emit=0, glass=0, sss=0, ior=1.45):
    m = bpy.data.materials.new('m'); m.use_nodes = True; b = m.node_tree.nodes['Principled BSDF']; i = b.inputs
    c = lin(col) if isinstance(col, str) else col
    i['Base Color'].default_value = c; i['Roughness'].default_value = rough; i['Metallic'].default_value = metal; i['Coat Weight'].default_value = coat; i['Coat Roughness'].default_value = .06; i['IOR'].default_value = ior
    i['Transmission Weight'].default_value = glass
    if sss: i['Subsurface Weight'].default_value = sss; i['Subsurface Radius'].default_value = (1, .4, .3); i['Subsurface Scale'].default_value = .12
    if emit: i['Emission Color'].default_value = c; i['Emission Strength'].default_value = emit
    return m
def brushed(m, scale=14, amount=.18, bump=0):  # leichte Unregelmäßigkeit in der Rauheit, damit Metall echt wirkt
    n, l = m.node_tree.nodes, m.node_tree.links; b = n['Principled BSDF']; t = n.new('ShaderNodeTexNoise'); t.inputs['Scale'].default_value = scale; t.inputs['Detail'].default_value = 6
    r = n.new('ShaderNodeMapRange'); v = b.inputs['Roughness'].default_value; r.inputs[3].default_value = max(.04, v - amount / 2); r.inputs[4].default_value = v + amount / 2; l.new(t.outputs[0], r.inputs[0]); l.new(r.outputs[0], b.inputs['Roughness'])
    if bump: k = n.new('ShaderNodeBump'); k.inputs['Strength'].default_value = bump; k.inputs['Distance'].default_value = .02; l.new(t.outputs[0], k.inputs['Height']); l.new(k.outputs[0], b.inputs['Normal'])
    return m
gold = lambda: brushed(mat('#ffb534', .2, 1, 0), 9, .16)
darkgold = lambda: brushed(mat('#c9781c', .28, 1, 0), 9, .16)
chrome = lambda: brushed(mat('#dbe4f5', .16, 1, 0), 10, .14)
steel = lambda: brushed(mat('#5f6b86', .3, 1, 0), 10, .18)
gun = lambda: brushed(mat('#262b3a', .3, 1, .3), 10, .16)
black = lambda: brushed(mat('#0c0d14', .24, .7, 1), 10, .12)
paint = lambda c, r=.26: brushed(mat(c, r, .72, 1), 12, .12)      # Autolack
dark = lambda: mat('#04060f', .06, 0, 1)
def neon(c, e=6):  # kräftige Leuchtfarbe; zu hohe Stärke würde sie weiß auswaschen
    m = mat('#000000', .5, 0, 0, emit=1); i = m.node_tree.nodes['Principled BSDF'].inputs; i['Emission Color'].default_value = lin(c); i['Emission Strength'].default_value = .7 + .3 * e ** .9; i['Specular IOR Level'].default_value = 0; return m
def picture(path, rough=.5):
    m = mat('#ffffff', rough, 0, .25); n, l = m.node_tree.nodes, m.node_tree.links; t = n.new('ShaderNodeTexImage'); t.image = bpy.data.images.load(path); l.new(t.outputs[0], n['Principled BSDF'].inputs['Base Color']); return m

# ---------- Formen ----------
def link(me, m, smooth=True, name='o'):
    o = bpy.data.objects.new(name, me); bpy.context.scene.collection.objects.link(o)
    if m: me.materials.clear(); me.materials.append(m)
    if smooth: me.polygons.foreach_set('use_smooth', [True] * len(me.polygons))
    return o
def mesh(v, f, m, smooth=True):
    me = bpy.data.meshes.new('m'); me.from_pydata([tuple(map(float, x)) for x in v], [], [tuple(map(int, x)) for x in f]); me.update(); return link(me, m, smooth)
def bevel(o, w, seg=5, angle=35):
    b = o.modifiers.new('b', 'BEVEL'); b.width = w; b.segments = seg; b.limit_method = 'ANGLE'; b.angle_limit = math.radians(angle); b.harden_normals = False; return o
def op(f, m, smooth=True, **k):
    f(**k); o = bpy.context.object; o.data.materials.append(m)
    if smooth: o.data.polygons.foreach_set('use_smooth', [True] * len(o.data.polygons))
    return o
P = bpy.ops.mesh
def box(m, size, loc=(0, 0, 0), rot=(0, 0, 0), r=.08, seg=6):
    o = op(P.primitive_cube_add, m, size=1, location=loc, rotation=rot); o.scale = size; bpy.ops.object.transform_apply(location=False, rotation=False, scale=True); return bevel(o, r, seg)
def cyl(m, r, h, loc=(0, 0, 0), rot=(0, 0, 0), b=.03, n=96, r2=None):
    o = op(P.primitive_cone_add, m, vertices=n, radius1=r, radius2=r if r2 is None else r2, depth=h, location=loc, rotation=rot); return bevel(o, b, 4) if b else o
def ball(m, r, loc=(0, 0, 0), scale=(1, 1, 1), rot=(0, 0, 0)):
    o = op(P.primitive_uv_sphere_add, m, segments=96, ring_count=48, radius=r, location=loc, rotation=rot); o.scale = scale; return o
def torus(m, R, r, loc=(0, 0, 0), rot=(0, 0, 0)):
    return op(P.primitive_torus_add, m, major_radius=R, minor_radius=r, major_segments=160, minor_segments=32, location=loc, rotation=rot)
def lathe(m, prof, loc=(0, 0, 0), n=128):  # Drehkörper aus (Radius, Höhe)
    a = np.linspace(0, 2 * np.pi, n, endpoint=False); v = [(r * math.cos(t), r * math.sin(t), z) for r, z in prof for t in a]
    f = [(i * n + j, i * n + (j + 1) % n, (i + 1) * n + (j + 1) % n, (i + 1) * n + j) for i in range(len(prof) - 1) for j in range(n)]
    o = mesh(v, f, m); o.location = loc; return o
def plate(m, pts, depth, b=.08, rot=(math.pi / 2, 0, 0), loc=(0, 0, 0), smooth=True):  # Umriss (x, y) mit Dicke
    cu = bpy.data.curves.new('c', 'CURVE'); cu.dimensions = '2D'; cu.fill_mode = 'BOTH'; cu.extrude = depth / 2; cu.bevel_depth = b; cu.bevel_resolution = 6
    s = cu.splines.new('POLY'); s.points.add(len(pts) - 1); s.use_cyclic_u = True
    for p, q in zip(s.points, pts): p.co = (q[0], q[1], 0, 1)
    o = bpy.data.objects.new('p', cu); o.data.materials.append(m); o.location = loc; o.rotation_euler = rot; bpy.context.scene.collection.objects.link(o); return o
def tube(m, pts, r, cyc=False, res=12):
    cu = bpy.data.curves.new('t', 'CURVE'); cu.dimensions = '3D'; cu.bevel_depth = r; cu.bevel_resolution = 8; cu.resolution_u = res; cu.use_fill_caps = True
    s = cu.splines.new('BEZIER'); s.bezier_points.add(len(pts) - 1); s.use_cyclic_u = cyc
    for p, q in zip(s.bezier_points, pts):
        p.co = q[:3]; p.handle_left_type = p.handle_right_type = 'AUTO'; p.radius = q[3] if len(q) > 3 else 1
    o = bpy.data.objects.new('t', cu); o.data.materials.append(m); bpy.context.scene.collection.objects.link(o); return o
def round_poly(pts, r=.12, n=8):  # Ecken eines Umrisses abrunden
    out = []; k = len(pts)
    for i in range(k):
        p, a, b = (np.array(pts[j % k], float) for j in (i, i - 1, i + 1)); u, v = a - p, b - p; lu, lv = np.linalg.norm(u), np.linalg.norm(v); d = min(r, lu / 2.1, lv / 2.1)
        s, e = p + u / lu * d, p + v / lv * d
        out += [tuple((1 - t) ** 2 * s + 2 * t * (1 - t) * p + t * t * e) for t in np.linspace(0, 1, n)]
    return out

# ---------- Modellieren mit Abstandsfunktionen ----------
def smin(a, b, k): h = np.clip(.5 + .5 * (b - a) / k, 0, 1); return b * (1 - h) + a * h - k * h * (1 - h)
def smax(a, b, k): return -smin(-a, -b, k)
def ell(p, c, r):
    q = [(p[i] - c[i]) / r[i] for i in range(3)]; k0 = np.sqrt(sum(x * x for x in q)); k1 = np.sqrt(sum((x / r[i]) ** 2 for i, x in enumerate(q))); return k0 * (k0 - 1) / np.maximum(k1, 1e-6)
def cap(p, a, b, ra, rb=None):  # Kapsel mit zwei Radien
    rb = ra if rb is None else rb; a, b = np.array(a, float), np.array(b, float); d = b - a; t = np.clip(sum((p[i] - a[i]) * d[i] for i in range(3)) / d.dot(d), 0, 1)
    return np.sqrt(sum((p[i] - a[i] - t * d[i]) ** 2 for i in range(3))) - (ra + (rb - ra) * t)
def rbox(p, c, h, r):
    q = [np.abs(p[i] - c[i]) - h[i] + r for i in range(3)]; return np.sqrt(sum(np.maximum(x, 0) ** 2 for x in q)) + np.minimum(np.maximum(np.maximum(q[0], q[1]), q[2]), 0) - r
def sdf(m, f, lo=(-2, -2, -2), hi=(2, 2, 2), res=150, relax=2):
    ax = [np.linspace(lo[i], hi[i], max(8, int(res * (hi[i] - lo[i]) / max(hi[j] - lo[j] for j in range(3))))).astype('f4') for i in range(3)]
    d = f(np.meshgrid(*ax, indexing='ij')); v, t, _, _ = marching_cubes(d, 0, spacing=[a[1] - a[0] for a in ax]); o = mesh(v + np.array(lo), t[:, ::-1], m)
    if relax: s = o.modifiers.new('s', 'SMOOTH'); s.factor = .5; s.iterations = relax * 3
    return o
def group(objs, loc=(0, 0, 0), rot=(0, 0, 0), scale=1):
    e = bpy.data.objects.new('g', None); bpy.context.scene.collection.objects.link(e)
    for o in objs:
        if o.parent is None: o.parent = e
    e.location = loc; e.rotation_euler = rot; e.scale = (scale,) * 3; return e
def everything(): return [o for o in bpy.context.scene.collection.objects if o.type in ('MESH', 'CURVE', 'EMPTY') and o.parent is None]
