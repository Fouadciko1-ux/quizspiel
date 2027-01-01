# Bewegte Kachelmotive: python turn.py zielordner [namen...]   Dreht jedes Motiv hin und her und legt die Bilder nebeneinander (Streifen).
# FRAMES Bilder je Streifen, SIZE Kantenlänge, SPP Qualität. Licht heller und bunter als im Studio, Hintergrund durchsichtig.
import sys; sys.path.insert(0, __file__.rsplit('/', 1)[0] if '/' in __file__ else '.')
import games; from games import *
from PIL import Image
N = int(os.environ.get('FRAMES', 20)); SW = float(os.environ.get('SWING', 30))

def scene(z=1.5, look=(0, 0, 0), lens=64, **k):
    s = reset(SIZE, SPP, cam=(0, -9, z), look=look, lens=lens * .97, glow=.62); s.view_settings.view_transform = 'Khronos PBR Neutral'; s.view_settings.look = 'None'; s.view_settings.exposure = .25
    b = s.world.node_tree.nodes['Background'].inputs; b[0].default_value = (.62, .55, 1, 1); b[1].default_value = .75
    for loc, sx, sy, p, c, to in (((-3, -8, 6), 5, 5, 620, (1, .97, .92), (0, 0, 0)), ((6, -4, 2), 1.2, 6, 330, (.2, .95, 1), (0, 0, 0)), ((-6, -2, -1), 1.2, 6, 330, (.85, .3, 1), (0, 0, 0))):
        d = bpy.data.lights.new('l', 'AREA'); d.energy = p; d.shape = 'RECTANGLE'; d.size = sx; d.size_y = sy; d.color = c; o = bpy.data.objects.new('l', d); o.location = loc; o.rotation_euler = (Vector(to) - Vector(loc)).to_track_quat('-Z', 'Y').to_euler(); s.collection.objects.link(o)
def podium(z=-1.55, r=2.0, ring='#22b8ff'):
    if r < 1.8: return
    r *= .78; cyl(mat('#f3efff', .2, 0, 1), r, .2, (0, 0, z), b=.06, n=120); torus(gold(), r, .06, (0, 0, z + .08))
games.scene = scene; games.podium = podium
games.paint = paint = lambda c, r=.2: brushed(mat({'#081a4d': '#5b2be0'}.get(c, c), r, .2, 1), 12, .08)
_mat, _ball = games.mat, games.ball
def soft(c, rough=.28, metal=0, *a, **k): return _mat({'#7a3a10': '#c2571a', '#c77718': '#f08a1e', '#e8a02c': '#ffb52e', '#e0912f': '#ffb347', '#f3cf8f': '#ffe7b8'}.get(c, c), rough, min(metal, .12), *a, **k)
def tiere_():
    games.mat = soft; r = games_tiere(); games.mat = _mat; return r
games_tiere = games.tiere; games.tiere = tiere_; games_zufall = games.zufall
def zufall_():
    games.ball = lambda m, r, *a, **k: _ball(m, r, *a, **k) if r > .06 or len(a) != 2 or a[1] != (1, 1, 1) else None; r = games_zufall(); games.ball = _ball; return r
games.zufall = zufall_

def auto():
    scene(1.9, (0, 0, -.12), 62); P = paint('#ff2442', .16); G = mat('#101a33', .05, .2, 1); K = mat('#14161f', .5, 0, .2); S = gold(); wx, wr = 1.02, .41
    def hull(p):
        x, y, z = p; d = rbox((x, y, z), (0, 0, -.18), (1.78, .76, .27), .24); nose = z - (.1 - .09 * np.clip(x - .5, 0, 2) ** 1.4 - .03 * np.clip(-x - 1.1, 0, 2)); d = smax(d, nose, .08)
        d = smin(d, ell((x, y, z), (-.22, 0, .06), (1.02, .62, .5)), .12); return d
    def body(p):
        d = hull(p)
        for s in (1, -1): d = smax(d, (wr + .06) - np.sqrt((p[0] - s * wx) ** 2 + (p[2] + .36) ** 2 + np.where(np.abs(p[1]) < .42, 9, 0)), .03)
        return d
    glass = lambda p: smax(smax(.2 - p[2], p[2] - .47, .03), np.minimum(np.minimum(np.maximum(np.abs(p[0] + .22) - .76, .38 - np.abs(p[1])), 9), 9), .02) # Fensterband
    lo, hi = (-2, -1, -.8), (2, 1, .8)
    def win(p):
        x, y, z = p; pil = np.minimum(np.abs(x + .28 - .05 * (z - .3)) - .045, np.abs(np.abs(x + .22) - (.95 - .75 * (z - .1)) ) - .045); band = smax(.19 - z, z - .44, .04); return smax(band, -np.where(np.abs(y) > .3, pil, 1), .02)
    ob = [sdf(P, lambda p: smax(body(p), -win(p) - .0, .02), lo, hi, 260, 1), sdf(G, lambda p: smax(hull(p) + .02, .12 - p[2], .02), lo, hi, 200, 1), sdf(K, lambda p: smax(hull(p) + .05, p[2] - .1, .02), lo, hi, 140, 1)]
    for s in (1, -1):
        for t in (1, -1):
            a = (R(90), 0, 0); y = t * .62; ob += [torus(K, .31, .115, (s * wx, y, -.36), a), cyl(mat('#3a4156', .3, .9), .27, .14, (s * wx, y, -.36), a, b=.02, n=48), torus(S, .25, .03, (s * wx, y + t * .09, -.36), a), cyl(S, .07, .2, (s * wx, y + t * .02, -.36), a, b=.02, n=32)]
            ob += [box(S, (.05, .05, .46), (s * wx, y + t * .08, -.36), (0, R(36 * i), 0), r=.015) for i in range(5)]
    for t in (1, -1): ob += [ball(neon('#fff6d6', 4), .13, (1.66, t * .5, -.1), (.7, 1.25, .55)), box(neon('#ff3040', 3), (.05, .36, .07), (-1.755, t * .44, -.06), r=.02), box(P, (.16, .12, .1), (.42, t * .76, .2), r=.04)]
    ob += [box(K, (.08, .9, .12), (1.74, 0, -.3), r=.03), box(P, (.34, 1.35, .04), (-1.62, 0, .3), r=.02)] + [box(K, (.06, .05, .22), (-1.58, t * .45, .19), r=.01) for t in (1, -1)] + [box(mat('#ffffff', .25, 0, 1), (1.3, .2, .02), (1.05, 0, .075), (0, R(6), 0), r=.005)]
    group(ob, (0, 0, .1), (0, 0, R(-38)), 1.12); return 'stadion', None
def suche():
    scene(.9, (0, 0, -.02), 60); g = gold()
    def card(x, y, z, r, sun, house):
        o = [box(mat('#ffffff', .25, 0, 1), (1.72, .1, 1.72), (0, 0, 0), r=.05), box(mat('#4cc9ff', .3, 0, 1), (1.5, .06, 1.5), (0, -.04, 0), r=.02), ball(mat(sun, .2, 0, 1, emit=.25), .2, (.42, -.1, .42), (1, .4, 1))]
        o += [plate(mat('#31c96b', .35, 0, 1), round_poly([(-.74, -.74), (.74, -.74), (.74, -.2), (.2, -.36), (-.3, -.12), (-.74, -.3)], .12), .05, .03, loc=(0, -.1, 0)), plate(mat('#fff3e0', .3, 0, 1), [(-.36, -.5), (.2, -.5), (.2, -.06), (-.36, -.06)], .08, .03, loc=(0, -.18, 0)), plate(mat(house, .25, 0, 1), round_poly([(-.48, -.06), (.32, -.06), (-.08, .32)], .04), .1, .03, loc=(0, -.2, 0)), box(mat('#8a4b2a', .4), (.14, .06, .26), (-.08, -.25, -.37), r=.02)]; return group(o, (x, y, z), (0, R(r), 0), .96)
    card(-.62, .5, .42, -9, '#ffc21a', '#ff4d5e'); card(.58, .1, .18, 7, '#ffc21a', '#8a4dff')
    m = [torus(g, .74, .11, (0, 0, 0), (R(90), 0, 0)), torus(mat('#fff2c0', .2, .9), .64, .03, (0, -.06, 0), (R(90), 0, 0)), ball(mat('#eafcff', .0, 0, 1, glass=1, ior=1.18), .68, (0, 0, 0), (1, .12, 1)), cyl(g, .13, .26, (0, 0, -.9), b=.03), cyl(paint('#7a2bff', .16), .17, .95, (0, 0, -1.42), b=.09), torus(g, .175, .03, (0, 0, -1.1)), torus(g, .175, .03, (0, 0, -1.78))]
    group(m, (.3, -1.15, -.2), (0, R(-38), 0), 1.0); return 'daten', None
games.auto = auto; games.suche = suche
NAMES = ['laender', 'staedte', 'tiere', 'vereine', 'fussball', 'vergleich', 'memory', 'autos', 'unterschied', 'zufall']
def make(n, out):
    FN = {'autos': auto, 'unterschied': suche}.get(n) or getattr(games, n); FN(); obs = [o for o in bpy.context.scene.collection.objects if o.type in ('MESH', 'CURVE', 'EMPTY') and o.parent is None]; piv = group([]) ; bpy.context.view_layer.update()
    for o in obs: o.parent = piv
    im = []
    for i in range(N):
        t = i / max(1, N - 1); piv.rotation_euler = (R(4) * math.sin(math.pi * t), 0, R(SW * (2 * t - 1))) if N > 1 else (0, 0, 0); f = f'{TMP}/turn-{n}-{i}.png'; render(f); im.append(Image.open(f).convert('RGBA'))
    # gemeinsamer Zuschnitt auf ein Quadrat, das alle Stellungen fasst
    b = [x.getchannel('A').point(lambda v: 255 * (v > 20)).getbbox() for x in im]; x0, y0, x1, y1 = min(q[0] for q in b), min(q[1] for q in b), max(q[2] for q in b), max(q[3] for q in b); s = max(x1 - x0, y1 - y0) * 1.03; cx, cy = (x0 + x1) / 2, (y0 + y1) / 2; W = int(os.environ.get('OUT', 240))
    strip = Image.new('RGBA', (W * N, W)); [strip.paste(x.crop((round(cx - s / 2), round(cy - s / 2), round(cx + s / 2), round(cy + s / 2))).resize((W, W), Image.LANCZOS), (W * i, 0)) for i, x in enumerate(im)]; strip.save(f'{out}/{n}.png'); print('fertig', n, flush=True)
if __name__ == '__main__':
    for n in sys.argv[2:] or NAMES: make(n, sys.argv[1])
