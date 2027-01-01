# Roboter für die Live-Darstellung (js/ui/stage3d.js): python robots.py zielordner [namen...]
# Ausgabe je Figur: <name>.bin = Länge des Kopfteils (uint32), JSON, danach Punkte (int16), Normalen (int8), UV (uint8), Dreiecke (uint16).
# Knoten: body, head, armL, armR, foreL, foreR. Die Gesichter malt die Webseite auf den dunklen Schirm (Werkstoff „face“).
import sys; sys.path.insert(0, __file__.rsplit('/', 1)[0] if '/' in __file__ else '.')
import json, struct
import studio
from studio import *
from mathutils.kdtree import KDTree
R = math.radians; RES = int(os.environ.get('RES', 150)); FACE = {}
def face(): m = mat('#05081c', .08, 0, 1); m['face'] = 1; return m
studio.dark = face; import figures, cast
for mod in (figures, cast): mod.dark = face
figures.RES = RES
_sdf = studio.sdf
def sdf_(m, f, lo=(-2, -2, -2), hi=(2, 2, 2), res=150, relax=2): return _sdf(m, f, lo, hi, min(res, RES), relax)
for mod in (figures, cast): mod.sdf = sdf_

LOOK = {  # Rumpf, Zier, Gelenke, Leuchten; Schultern
 'medium': ('#2f8bff', '#eef4ff', '#7f93bd', '#38e8ff', 'rund'), 'hard': ('#e0263d', '#39415c', '#4b5470', '#ff3b4e', 'spitz'), 'extreme': ('#232036', '#ffbe3d', '#8a6a3a', '#ff9a1f', 'spitz')}
def body(main, trim, joint, glow, pads):
    M, T, J, N = paint(main, .22), paint(trim, .22) if trim != 'gold' else gold(), mat(joint, .32, .9, .2), neon(glow, 3); G = gold(); ob = []
    ob += [torus(J, .42, .075, (0, .1, -1.06 - .14 * i)) for i in range(2)] + [cyl(J, .36, .5, (0, .1, -1.15), b=.02, n=32)]
    T_ = lambda p: smin(ell(p, (0, .1, -2.0), (.98, .8, .78)), ell(p, (0, .1, -2.55), (.6, .54, .62)), .3)
    lo, hi = (-1.3, -1.1, -3.4), (1.3, 1.3, -1.1)
    ob.append(sdf_(M, lambda p: smax(T_(p), -2.58 - p[2], .06), lo, hi, 120)); ob.append(sdf_(J, lambda p: smax(T_(p) + .05, p[2] + 2.56, .05), lo, hi, 90))
    ob.append(sdf_(T, lambda p: smax(np.abs(T_(p) - .02) - .05, smax(np.abs(p[0]) - .52, smax(-2.38 - p[2], p[1] - .05, .03), .1), .03), lo, hi, 130))     # Brustplatte
    ob += [torus(G, .66, .06, (0, .1, -2.57)), torus(G, .5, .06, (0, .1, -1.37)), torus(N, .34, .07, (0, .1, -3.02)), cyl(J, .3, .2, (0, .1, -3.02), b=.05, n=32)]
    yc = -.76; ob += [torus(G, .25, .045, (0, yc, -1.93), (R(84), 0, 0)), ball(N, .2, (0, yc + .02, -1.93), (1, .45, 1))]
    return ob
def arm(main, trim, joint, glow, pads, s):
    """Gelenke: Schulter (Oberarm) und Ellbogen (Unterarm mit Hand). Ruhelage: hängt nach unten."""
    M, T, J, G, N = paint(main, .22), paint(trim, .22) if trim != 'gold' else gold(), mat(joint, .32, .9, .2), gold(), neon(glow, 3); sh, el = Vector((s * 1.1, .1, -1.72)), Vector((s * 1.34, .08, -2.34))
    up = [ball(M, .34, sh, (1, 1, .95)), torus(G, .31, .035, sh + Vector((s * .03, 0, -.1)), (0, R(s * 20), 0)), tube(J, [tuple(sh), tuple((sh + el) / 2), tuple(el)], .15)]
    if pads == 'spitz': up.append(tube(T, [(sh.x + s * .1, .1, sh.z + .16, 1.3), (sh.x + s * .27, .1, sh.z + .4, .9), (sh.x + s * .32, .08, sh.z + .72, .04)], .12))
    w = el + Vector((s * .05, -.1, -.5)); h = w + Vector((0, -.05, -.24))
    fo = [ball(J, .2, el), cyl(M, .2, .46, (el + w) / 2, (R(-11), R(-s * 6), 0), b=.07, n=40, r2=.15), torus(G, .22, .045, w, (R(-11), R(-s * 6), 0))]
    fo[1].scale = (1.18, 1.18, 1)
    H = lambda p: smin(smin(smin(ell(p, h, (.2, .25, .24)), cap(p, h + Vector((0, -.14, -.1)), h + Vector((0, -.2, -.34)), .088), .05), smin(cap(p, h + Vector((0, 0, -.12)), h + Vector((0, 0, -.39)), .09), cap(p, h + Vector((0, .14, -.1)), h + Vector((0, .19, -.33)), .085), .03), .05), cap(p, h + Vector((-s * .12, -.1, .04)), h + Vector((-s * .32, -.19, -.12)), .085), .06)
    fo.append(sdf_(T, H, tuple(h - Vector((.55, .55, .65))), tuple(h + Vector((.55, .55, .45))), 80)); return up, fo, sh, el

def evaluated(o, dg):  # Punkte und glatte Normalen des hochaufgelösten Netzes, dazu ein vereinfachtes Netz
    if o.type == 'EMPTY': return None
    me = bpy.data.meshes.new_from_object(o.evaluated_get(dg), depsgraph=dg); me.transform(o.matrix_world)
    if o.matrix_world.determinant() < 0: me.flip_normals()
    return me
def simplify(me, budget):
    me.calc_loop_triangles(); n = len(me.loop_triangles)
    if not n: return None
    t = bpy.data.objects.new('t', me); bpy.context.scene.collection.objects.link(t); me.set_sharp_from_angle(angle=R(38)); me.update()
    kd_v = np.empty(len(me.loops) * 3, 'f4'); me.corner_normals.foreach_get('vector', kd_v); N0 = kd_v.reshape(-1, 3); vi = np.empty(len(me.loops), 'i4'); me.loops.foreach_get('vertex_index', vi); V0 = np.empty(len(me.vertices) * 3, 'f4'); me.vertices.foreach_get('co', V0); V0 = V0.reshape(-1, 3)
    d = t.modifiers.new('d', 'DECIMATE'); d.ratio = min(1, budget / n); d.use_collapse_triangulate = True; dg = bpy.context.evaluated_depsgraph_get(); lo = bpy.data.meshes.new_from_object(t.evaluated_get(dg), depsgraph=dg); bpy.data.objects.remove(t)
    lo.calc_loop_triangles(); v = np.empty(len(lo.vertices) * 3, 'f4'); lo.vertices.foreach_get('co', v); v = v.reshape(-1, 3); f = np.empty(len(lo.loop_triangles) * 3, 'i4'); lo.loop_triangles.foreach_get('vertices', f); f = f.reshape(-1, 3)
    from scipy.spatial import cKDTree
    fn = np.cross(v[f[:, 1]] - v[f[:, 0]], v[f[:, 2]] - v[f[:, 0]]); fn /= np.linalg.norm(fn, axis=1)[:, None] + 1e-9
    _, near = cKDTree(V0[vi]).query(v[f].reshape(-1, 3) * 1.0, k=min(12, len(vi))); near = near.reshape(len(f) * 3, -1); face_n = np.repeat(fn, 3, 0); C = N0[near]; w = np.clip((C * face_n[:, None]).sum(-1), 0, 1) ** 8 + 1e-6; nn = (C * w[..., None]).sum(1); nn /= np.linalg.norm(nn, axis=1)[:, None] + 1e-9
    return v[f].reshape(-1, 3), nn
def material(m):
    i = m.node_tree.nodes['Principled BSDF'].inputs; g = lambda k: [round(x, 4) for x in i[k].default_value][:3] if hasattr(i[k].default_value, '__len__') else round(i[k].default_value, 3)
    return dict(c=g('Base Color'), r=g('Roughness'), m=g('Metallic'), k=g('Coat Weight'), e=g('Emission Color') if g('Emission Strength') else 0, s=g('Emission Strength'), face=int(bool(m.get('face'))))

def export(name, out, budget=15000):
    reset(64, 1)
    if name in LOOK: head, _, e, _ = figures.BOTS[name](); look = LOOK[name]
    else:
        ob, vz, kind, e_, b, a, _, _ = cast.build(name); head = ob; look = (a, b if b.lower() not in ('#ffffff',) else '#e6ecfa', '#7f86a5', e_, 'spitz' if kind in ('dragon', 'flame') else 'rund'); e = dict(col=e_, z=vz + .05)
    nodes = [('head', head, (0, .1, -.95)), ('body', body(*look), (0, 0, 0))]
    for s, k in ((1, 'L'), (-1, 'R')): up, fo, sh, el = arm(*look, s); nodes += [('arm' + k, up, sh), ('fore' + k, fo, el)]
    bpy.context.view_layer.update(); dg = bpy.context.evaluated_depsgraph_get(); parts = []
    def flat(o): return [o] + [y for c in o.children for y in flat(c)]
    for node, obs, piv in nodes:
        for o in {id(y): y for x in obs for y in flat(x)}.values():
            me = evaluated(o, dg)
            if me and len(me.polygons): me.calc_loop_triangles(); area = sum(t.area for t in me.loop_triangles); parts.append([node, o.data.materials[0], me, area, piv])
    total = sum(p[3] ** .6 for p in parts); merged = {}; mats, keys = [], {}
    for node, m, me, area, piv in parts:
        r = simplify(me, max(120, budget * area ** .6 / total))
        if r is None: continue
        d = material(m); k = json.dumps(d, sort_keys=True)
        if k not in keys: keys[k] = len(mats); mats.append(d)
        merged.setdefault((node, keys[k]), []).append((r[0] - np.array(piv, 'f4'), r[1]))
    SC = 32767 / 4; blob_p, blob_n, blob_u, blob_i, meta = [], [], [], [], []; nv = 0
    for (node, mi), L in merged.items():
        P_ = np.concatenate([x[0] for x in L]); N_ = np.concatenate([x[1] for x in L]); piv = next(p for n, _, p in nodes if n == node)
        uv = np.zeros((len(P_), 2))
        if mats[mi]['face']: w = P_ + np.array(piv); uv[:, 0] = (w[:, 0] + 1.15) / 2.3; uv[:, 1] = (w[:, 2] - e['z'] + .69) / 1.38
        q = np.concatenate([np.round(np.stack([P_[:, 0], P_[:, 2], -P_[:, 1]], 1) * SC), np.round(np.stack([N_[:, 0], N_[:, 2], -N_[:, 1]], 1) * 32), np.round(np.clip(uv, 0, 1) * 255)], 1).astype('i4'); u, inv = np.unique(q, axis=0, return_inverse=True); inv = inv.ravel(); assert len(u) < 65536
        t = inv.reshape(-1, 3); t = t[(t[:, 0] != t[:, 1]) & (t[:, 1] != t[:, 2]) & (t[:, 0] != t[:, 2])]; n8 = np.clip(np.round(u[:, 3:6] * 127 / 32), -127, 127)
        meta.append([node, mi, len(u), len(t) * 3]); blob_p.append(u[:, :3].astype('<i2')); blob_n.append(n8.astype('i1')); blob_u.append(u[:, 6:8].astype('u1')); blob_i.append(t.astype('<u2'))
    head_ = json.dumps(dict(eye=e['col'], scale=1 / SC, mats=mats, parts=meta, pivots={n: [round(float(p[0]), 4), round(float(p[2]), 4), round(-float(p[1]), 4)] for n, _, p in nodes}), separators=(',', ':')).encode(); head_ += b' ' * (-len(head_) % 4)
    with open(f'{out}/{name}.bin', 'wb') as f:
        f.write(struct.pack('<I', len(head_)) + head_)
        for L in (blob_p, blob_i, blob_n, blob_u):
            for x in L: f.write(x.tobytes())
    print('fertig', name, sum(m[2] for m in meta), 'Punkte', sum(m[3] for m in meta) // 3, 'Dreiecke', os.path.getsize(f'{out}/{name}.bin') // 1024, 'KB', flush=True)
if __name__ == '__main__':
    for n in sys.argv[2:] or [*LOOK, *cast.CAST]: export(n, sys.argv[1])
