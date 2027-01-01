# Szenen der Minispiele: python games.py zielordner [namen...]   Braucht flags/ aus dem Projekt und LAND (Küstenlinien).
import sys, json; sys.path.insert(0, os_dir := __file__.rsplit('/', 1)[0] if '/' in __file__ else '.')
from studio import *
from PIL import Image, ImageDraw, ImageFilter, ImageChops
R = math.radians; ROOT = os.path.join(os.path.abspath(os_dir), '..'); LAND = os.environ.get('LAND', 'ne_50m_land.geojson')
SIZE = int(os.environ.get('SIZE', 640)); SPP = int(os.environ.get('SPP', 96))
star = lambda r, q=.48: [(k * math.sin(R(36 * i)), k * math.cos(R(36 * i))) for i in range(10) for k in [r if i % 2 == 0 else r * q]]

# ---------- Bauteile ----------
def scene(z=1.5, look=(0, 0, 0), lens=64, **k): reset(SIZE, SPP, cam=(0, -9, z), look=look, lens=lens, **k)
def podium(z=-1.55, r=2.0, ring='#22b8ff'):
    cyl(mat('#0a1636', .14, .5, 1), r, .26, (0, 0, z), b=.06, n=180); torus(gold(), r, .07, (0, 0, z + .1)); torus(neon(ring, 7), r * .78, .018, (0, 0, z + .145)); torus(darkgold(), r * 1.02, .035, (0, 0, z - .1))
def earth(r, lon0, lat0, sea, land, h=.045, n=520):
    W, H = 4096, 2048; im = Image.new('L', (W, H)); d = ImageDraw.Draw(im); xy = lambda p: ((p[0] + 180) / 360 * W, (90 - p[1]) / 180 * H)
    for ft in json.load(open(LAND))['features']:
        g = ft['geometry']
        for poly in [g['coordinates']] if g['type'] == 'Polygon' else g['coordinates']:
            d.polygon([xy(p) for p in poly[0]], fill=255)
            for hole in poly[1:]: d.polygon([xy(p) for p in hole], fill=0)
    soft = np.asarray(im.filter(ImageFilter.GaussianBlur(7)), 'f4') / 255; ht = np.clip((soft - .34) / .32, 0, 1); ht = ht * ht * (3 - 2 * ht)
    V, F, La, Lo = globe_grid(n); px = ((Lo + np.pi) / (2 * np.pi) * W).astype(int) % W; py = np.clip(((np.pi / 2 - La) / np.pi * H).astype(int), 0, H - 1); k = ht[py, px].reshape(-1)
    o = mesh(V * (r * (1 + h * k))[:, None], F, sea); o.data.materials.append(land); o.data.polygons.foreach_set('material_index', (k[F].mean(1) > .3).astype(int))
    o.rotation_euler = (Matrix.Rotation(R(lat0), 3, 'X') @ Matrix.Rotation(R(-90 - lon0), 3, 'Z')).to_euler(); return o
def globe_grid(n):
    u, v = n * 2, n; La, Lo = np.meshgrid(np.linspace(-np.pi / 2, np.pi / 2, v), np.linspace(-np.pi, np.pi, u, endpoint=False), indexing='ij')
    V = np.stack([np.cos(La) * np.cos(Lo), np.cos(La) * np.sin(Lo), np.sin(La)], -1).reshape(-1, 3); i, j = np.meshgrid(np.arange(v - 1), np.arange(u), indexing='ij')
    return V, np.stack([i * u + j, i * u + (j + 1) % u, (i + 1) * u + (j + 1) % u, (i + 1) * u + j], -1).reshape(-1, 4), La, Lo
def football(r, loc=(0, 0, 0), rot=(24, -12, 20), n=520):
    ph = (1 + 5 ** .5) / 2; V = set()
    for a in ((0, 1, 3 * ph), (1, 2 + ph, 2 * ph), (ph, 2, 2 * ph + 1)):
        for s in np.ndindex(2, 2, 2):
            p = [x * (1 - 2 * k) for x, k in zip(a, s)]
            for c in range(3): V.add(tuple(round(p[(i + c) % 3], 6) for i in range(3)))
    V = np.array(sorted(V)); V /= np.linalg.norm(V[0]); ico = np.array([np.roll([0, 1 - 2 * s[0], ph * (1 - 2 * s[1])], c) for s in np.ndindex(2, 2) for c in range(3)]); ico = ico / np.linalg.norm(ico[0]); dod = []
    for a in range(12):
        for b in range(a):
            for c in range(b):
                if all(ico[i] @ ico[j] > .4 for i, j in ((a, b), (b, c), (a, c))): q = ico[a] + ico[b] + ico[c]; dod.append(q / np.linalg.norm(q))
    C = np.vstack([ico, dod]); off = np.array([V[np.argmax(V @ c)] @ c for c in C]); D, F, _, _ = globe_grid(n); t = (D @ C.T) / off; o2 = np.sort(t, 1); w = t.argmax(1); gap = o2[:, -1] - o2[:, -2]; e = np.clip(gap / .05, 0, 1)
    leather = lambda c, r: brushed(mat(c, r, 0, .35), 60, .1, .5)
    o = mesh(D * (r * (1 - .035 * (1 - e) ** 2.2))[:, None], F, leather('#e9ebf2', .36)); o.data.materials.append(leather('#0b0f1e', .3)); o.data.materials.append(mat('#3a3f52', .6)); gf = gap[F].mean(1)
    o.data.polygons.foreach_set('material_index', np.where(gf < .006, 2, (w[F[:, 0]] < 12) * 1)); o.location = loc; o.rotation_euler = [R(x) for x in rot]; return o
def flag(id, w, h, base, lean, L, phase):  # wehende Fahne an goldener Stange
    png = f'{TMP}/flag-{id}.png'; Image.open(f'{ROOT}/flags/{id}.webp').convert('RGB').save(png); nu, nv = 90, 60; v, f = [], []
    for j in range(nv + 1):
        for i in range(nu + 1): a, b = i / nu, j / nv; v.append((a * w, .17 * a ** .6 * math.sin(a * 6.2 + phase + b * .7), (b - 1) * h + .09 * math.sin(a * 5 + phase) * a))
    for j in range(nv):
        for i in range(nu): k = j * (nu + 1) + i; f.append((k, k + 1, k + nu + 2, k + nu + 1))
    c = mesh(v, f, picture(png)); uv = c.data.uv_layers.new(); ve = np.array([l.vertex_index for l in c.data.loops]); uv.data.foreach_set('uv', np.stack([(ve % (nu + 1)) / nu, (ve // (nu + 1)) / nv], -1).astype('f4').ravel())
    so = c.modifiers.new('s', 'SOLIDIFY'); so.thickness = .03; g = gold(); c.location = (.05, 0, L - .12); parts = [c, cyl(g, .052, L, (0, 0, L / 2), b=0), ball(g, .13, (0, 0, L + .08)), torus(g, .07, .03, (0, 0, L - .06)), torus(g, .07, .03, (0, 0, L - .2 - h))]
    return group(parts, (*base[:2], base[2]), (0, R(lean), 0))
def pawn(m, loc, s): return group([ball(m, .3, (0, 0, .86)), lathe(m, [(0, .62), (.16, .6), (.24, .55), (.14, .5), (.16, .3), (.34, .06), (.36, 0), (0, 0)])], loc, (0, 0, 0), s)
def laurel(s, loc, size=1.0, n=7):
    g = gold(); ob = [tube(g, [(s * (.1 + .75 * math.sin(t)), 0, -.95 * math.cos(t), 1 - .5 * t / 2.3) for t in np.linspace(.1, 2.3, 9)], .03)]
    for i, t in enumerate(np.linspace(.35, 2.25, n)):
        for side in (1, -1):
            k = .2 + .02 * (n - i) / n; o = ball(g, 1, (0, 0, 0), (.085, .035, k)); a = t + side * .62; c = np.array([s * (.1 + .75 * math.sin(t)), 0, -.95 * math.cos(t)]); d = np.array([s * math.cos(t - side * .62 * -1 if False else a), 0, math.sin(a)]); o.location = c + d * k * .85; o.rotation_euler = (0, math.atan2(d[0], d[2]), 0); ob.append(o)
    return group(ob, loc, scale=size)

# ---------- Motive ----------
def laender():
    scene(1.3, (0, 0, .12), 60); podium(-1.75, 1.85)
    flag('jp', 1.72, 1.15, (-.3, .75, -1.65), 8, 3.55, 2.1); flag('br', 1.72, 1.2, (-.72, .05, -1.65), 2, 2.85, .4); flag('ca', 1.55, .98, (-1.0, -.75, -1.65), -4, 2.05, 3.6); return 'karte', None
def staedte():
    scene(2.7, (0, 0, .0), 60); podium(-1.5, 2.05); W = mat('#efe6d6', .32, 0, .4); win = neon('#ffb54a', 3.2); g = gold(); ob = []
    for i, w in enumerate((2.5, 2.3, 2.1)): ob.append(box(W, (w, 1.45 - .2 * i, .12), (0, 0, -1.13 + .11 * i), r=.025))
    for x in np.linspace(-.9, .9, 6): ob += [cyl(W, .1, .86, (x, -.42, -.42), b=.01, n=40, r2=.085), cyl(g, .135, .07, (x, -.42, -.82), b=.02, n=40), cyl(g, .135, .07, (x, -.42, .03), b=.02, n=40)]
    ob.append(box(W, (1.75, .6, .9), (0, .08, -.42), r=.03)); ob += [box(win, (.17, .04, .52), (x, -.235, -.45), r=.02) for x in (-.54, -.18, .18, .54)]
    ob += [box(W, (2.1, 1.1, .16), (0, 0, .15), r=.03), box(g, (2.14, 1.14, .035), (0, 0, .235), r=.01), plate(W, round_poly([(-1.08, 0), (1.08, 0), (0, .42)], .03), .96, .03, loc=(0, 0, .27)), cyl(W, .52, .36, (0, .1, .68), b=.03), torus(g, .52, .035, (0, .1, .86))]
    ob += [box(win, (.1, .05, .2), (.5 * math.sin(a), .1 - .5 * math.cos(a), .68), (0, 0, a), r=.01) for a in (-.9, -.45, 0, .45, .9)]
    ob += [lathe(g, [(.49 * math.cos(t), .58 * math.sin(t)) for t in np.linspace(0, np.pi / 2, 30)], (0, .1, .88)), ball(g, .08, (0, .1, 1.5)), cyl(g, .02, .5, (0, .1, 1.7), b=0)]
    group(ob, (-.35, .35, -.2), (0, 0, R(8)), 1.12); f = lambda p: smin(ell(p, (0, 0, .62), (.56, .56, .56)), cap(p, (0, 0, .35), (0, 0, -.62), .42, .015), .18)
    o = sdf(paint('#0f6bff', .16), f, (-.8, -.8, -.9), (.8, .8, 1.4), 150); o.location = (1.12, -1.0, -.72); torus(g, .29, .06, (1.12, -1.5, -.06), (R(90), 0, 0)); ball(neon('#9fe4ff', 4), .24, (1.12, -1.44, -.06), (1, .4, 1)); torus(neon('#22b8ff', 7), .34, .025, (1.12, -1.0, -1.33)); return 'stadt', None
def tiere():
    scene(.7, (0, 0, -.1), 62); fur = brushed(mat('#e0912f', .36, .55, .4), 30, .16, .08); muz_ = brushed(mat('#f3cf8f', .38, .4, .4), 30, .16, .06); m1 = brushed(mat('#7a3a10', .3, .9, .2), 14, .2, .3); m2 = brushed(mat('#c77718', .26, 1, .2), 14, .2, .3); m3 = brushed(mat('#e8a02c', .3, .95, .2), 14, .2, .2)
    def locks(n, r0, r1, y, w, tw, seed):
        rng = np.random.default_rng(seed); L = []
        for i in range(n):
            a = 2 * np.pi * (i + rng.uniform(-.15, .15)) / n; e = r1 * rng.uniform(.93, 1.07) * (1 + .24 * max(0, -math.cos(a))); t = a + tw * (1 if math.sin(a) > 0 else -1); q = r0 * .5 + e * .55
            L.append(((r0 * math.sin(a), y, r0 * math.cos(a)), (q * math.sin(a), y - .06, q * math.cos(a)), (e * math.sin(t), y + .16, e * math.cos(t)), w * rng.uniform(.9, 1.1)))
        def f(p):
            d = ell(p, (0, y + .25, 0), (r0 * 1.15, .5, r0 * 1.15))
            for a, b, c, k in L: d = smin(d, smin(cap(p, a, b, k, k * .95), cap(p, b, c, k * .95, .02), .09), .07)
            return d
        return f
    sdf(m1, locks(31, 1.05, 1.82, .55, .17, .22, 3), (-2.3, -.3, -2.7), (2.3, 1.5, 2.2), 240, 1); sdf(m2, locks(27, .88, 1.5, .24, .145, .28, 8), (-1.9, -.5, -2.2), (1.9, 1.2, 1.9), 230, 1); sdf(m3, locks(23, .78, 1.15, -.04, .11, .32, 4), (-1.6, -.7, -1.7), (1.6, .9, 1.5), 210, 1)
    X = lambda p: (np.abs(p[0]), p[1], p[2])
    def head(p):
        q = X(p); d = ell(q, (0, 0, .12), (.9, .82, .95)); d = smin(d, ell(q, (.34, -.42, -.22), (.42, .42, .36)), .2); d = smin(d, cap(q, (0, -.5, .5), (0, -1.02, -.1), .17, .23), .14); d = smin(d, cap(q, (.16, -.8, .36), (.6, -.6, .56), .115, .07), .08)
        d = smax(d, .2 - np.sqrt((q[0] - .41) ** 2 + (q[1] + .88) ** 2 + (q[2] - .22) ** 2), .06); return smax(d, .03 - np.sqrt(q[0] ** 2 + (q[2] - .75) ** 2 * .1 + (q[1] + .78) ** 2), .05)
    sdf(fur, head, (-1.2, -1.5, -1.1), (1.2, 1, 1.3), 210)
    def muz(p):
        q = X(p); d = ell(q, (.2, -.92, -.32), (.3, .3, .24)); d = smin(d, ell(q, (0, -.74, -.64), (.3, .3, .26)), .1); d = smax(d, .022 - np.sqrt(q[0] ** 2 + (q[1] + 1.18) ** 2), .03); m = np.sqrt((np.sqrt((q[0] - .2) ** 2 + (q[2] + .26) ** 2) - .235) ** 2 + (q[1] + 1.05) ** 2); return smax(d, np.where(q[2] < -.38, .05 - m, -1), .03)
    sdf(muz_, muz, (-.8, -1.4, -1.1), (.8, -.2, .2), 190); nose = mat('#1a0c0a', .14, .2, 1); sdf(nose, lambda p: smin(ell(X(p), (.09, -1.18, -.06), (.15, .11, .09)), ell(p, (0, -1.19, -.15), (.07, .09, .1)), .07), (-.4, -1.4, -.4), (.4, -.9, .2), 110)
    for s in (1, -1):
        ball(mat('#120804', .2, 0, 1), .18, (s * .41, -.64, .22), (1.12, .8, .8), (0, s * R(16), 0)); ball(mat('#ffae1a', .1, 0, 1, emit=.5), .125, (s * .405, -.72, .22), (1, .7, 1)); ball(mat('#020205', .05, 0, 1), .062, (s * .4, -.8, .22), (.8, .5, 1.25)); ball(neon('#ffffff', 5), .02, (s * .4 - .035, -.835, .265))
        o = sdf(fur, lambda p: smax(ell(p, (0, 0, 0), (.33, .2, .34)), .24 - np.sqrt(p[0] ** 2 + (p[1] + .24) ** 2 + (p[2] + .02) ** 2), .05), (-.5, -.4, -.5), (.5, .4, .5), 100); o.scale = (.8,) * 3; o.location = (s * .84, -.08, .9); o.rotation_euler = (0, s * R(38), 0); o = ball(m1, .17, (s * .83, -.12, .88), (1, .35, 1)); o.rotation_euler = (0, s * R(38), 0)
    group(everything(), (0, 0, .1), (R(2), 0, R(-16)), .98); return 'natur', None
def vereine():
    scene(.9, (0, 0, -.08), 58); podium(-1.95, 1.75)
    def sh(k, n=40):
        t = np.linspace(0, np.pi / 2, n); side = [(1.35 * math.cos(a) ** .62, .25 - 1.95 * math.sin(a) ** 1.15) for a in t[1:-1]]; return [(x * k, y * k) for x, y in round_poly([(-1.35, 1.25), (-.7, 1.38), (0, 1.62), (.7, 1.38), (1.35, 1.25)], .1) + side + [(0, -1.72)] + [(-x, y) for x, y in side[::-1]]]
    g = gold(); blue, navy = paint('#0d54e8', .2), paint('#081a4d', .2); ob = [plate(g, sh(1.06), .26, .1), plate(darkgold(), sh(.965), .44, .03), plate(navy, sh(.9), .44, .04)]
    half = [(x, y) for x, y in sh(.9) if x >= 0]; ob.append(plate(blue, half, .47, .045)); ob.append(plate(g, [(-.035, 1.38), (.035, 1.38), (.035, -1.46), (-.035, -1.46)], .5, .03))
    ob.append(plate(g, round_poly(star(.66), .05), .78, .06, loc=(0, 0, .22))); ob.append(plate(mat('#fff0c2', .18, .6, 1), round_poly(star(.4), .03), .9, .04, loc=(0, 0, .22)))
    ob += [plate(g, round_poly([(-1.15, 0), (1.15, 0), (1.0, -.17), (1.15, -.34), (-1.15, -.34), (-1.0, -.17)], .03), .64, .04, loc=(0, 0, -.6))] + [ball(neon('#4fd0ff', 5), .07, (x, -.42, -.77), (1, .5, 1)) for x in (-.6, -.3, 0, .3, .6)]
    group(ob, (0, 0, .2), (R(-3), 0, R(-16)), .98); return 'stadion', None
def fussball():
    scene(1.2, (0, 0, .05), 58); podium(-1.9, 1.7); g = gold()
    lathe(g, [(0, -.5), (.16, -.46), (.3, -.34), (.62, -.05), (.84, .35), (.93, .72), (.98, .8), (.9, .82), (.8, .72), (.6, .2), (0, 0)], (0, 0, -.35)); lathe(g, [(0, -1.02), (.56, -1.02), (.5, -.92), (.2, -.84), (.13, -.66), (.24, -.55), (.12, -.44), (0, -.44)], (0, 0, -.35)); cyl(mat('#081a4d', .16, .5, 1), .72, .3, (0, 0, -1.55), b=.06, r2=.64); plate(g, round_poly([(-.26, -.08), (.26, -.08), (.26, .08), (-.26, .08)], .03), .05, .02, loc=(0, -.7, -1.55))
    for s in (1, -1): tube(g, [(s * .88, 0, .3), (s * 1.3, 0, .34), (s * 1.36, 0, -.12), (s * .7, 0, -.52)], .075)
    plate(neon('#39c8ff', 4), round_poly(star(.2), .02), .04, .015, (R(74), 0, 0), (0, -.87, -.02)); torus(neon('#39c8ff', 5), .86, .02, (0, 0, .4)); football(.98, (0, 0, .98)); return 'stadion', None
def vergleich():
    scene(1.3, (0, 0, -.02), 57); podium(-1.9, 1.75); g = gold(); c = chrome(); a = R(12)
    lathe(g, [(0, .3), (.13, .3), (.16, .18), (.42, .1), (.72, .05), (.78, -.03), (.76, -.1), (0, -.1)], (0, .1, -1.7)); cyl(g, .085, 3.1, (0, .1, -.05), b=.01); ball(paint('#0f6bff', .14), .24, (0, .1, 1.55)); torus(g, .25, .045, (0, .1, 1.55), (R(70), 0, 0)); torus(g, .15, .05, (0, .1, -1.1)); torus(g, .15, .045, (0, .1, .95))
    d = lambda s: Vector((s * 1.36 * math.cos(a), .1, 1.32 + s * 1.36 * math.sin(a)))
    tube(g, [(*d(-1), .7), (-.7, .1, 1.22, 1), (0, .1, 1.36, 1.35), (.7, .1, 1.53, 1), (*d(1), .7)], .085)
    for s in (-1, 1):
        p = d(s); ball(g, .12, p); z = p.z - 1.5
        for k in range(3): t = R(105 + 120 * k); tube(c, [tuple(p), (p.x + .66 * math.cos(t), p.y + .66 * math.sin(t), z)], .022)
        lathe(g, [(0, -.3), (.3, -.27), (.55, -.16), (.74, 0), (.76, .03), (.72, .03), (.52, -.1), (.28, -.2), (0, -.24)], (p.x, p.y, z))
        if s < 0:
            for x, y, k in ((0, .22, 1.02), (-.36, -.08, .86), (.36, -.08, .86)): pawn(paint('#1374ff', .18), (p.x + x, p.y + y, z - .14), k)
        else: pawn(mat('#f2f5ff', .14, .6, 1), (p.x, p.y, z - .2), .95)
    return 'daten', None
def memory():
    scene(1.7, (0, 0, -.12), 58); podium(-1.75, 1.8, '#a35bff'); rng = np.random.default_rng(5); K = rng.normal(size=(60, 3)); K /= np.linalg.norm(K, axis=1)[:, None]; K *= rng.uniform(9.5, 12.5, (60, 1)); ph = rng.uniform(0, 6.3, 60)
    def half(s, off=0):
        def f(p):
            x = p[0] * s; q = (x, p[1], p[2]); d = smin(ell(q, (.62, 0, .12), (.86, 1.5, 1.12)), ell(q, (.78, -.35, -.42), (.58, .85, .5)), .22); n = sum(np.cos(k[0] * x + k[1] * p[1] + k[2] * p[2] + a) for k, a in zip(K, ph)) / 60 ** .5
            return smax(d + .15 * np.exp(-(n / .3) ** 2) - .03 + off, .05 - x, .1) if not off else smax(d + off, .05 - x, .1)
        return f
    lo, hi = (-1.75, -1.75, -1.3), (1.75, 1.75, 1.5); ob = [sdf(gold(), half(1), lo, hi, 250, 1), sdf(mat('#2f7bff', .14, .45, 1, emit=.05), half(-1), lo, hi, 250, 1), sdf(neon('#38d3ff', 3), half(-1, .085), lo, hi, 150, 1), sdf(neon('#ff8a1e', 3), half(1, .11), lo, hi, 150, 1)]
    group(ob, (0, 0, .15), (R(20), 0, R(30)), 1.08); g = gold(); cyl(g, .16, .7, (.05, .2, -1.3), b=.02); torus(g, .3, .06, (.05, .2, -1.55)); torus(g, .2, .04, (.05, .2, -1.2)); return 'netz', None
def die(m, pm, s, loc, rot):
    r = s * .18; h = s / 2; pr = s * .105; q = s * .25; L = {1: [(0, 0)], 2: [(-q, -q), (q, q)], 3: [(-q, -q), (0, 0), (q, q)], 4: [(a, b) for a in (-q, q) for b in (-q, q)], 5: [(0, 0)] + [(a, b) for a in (-q, q) for b in (-q, q)], 6: [(a, b) for a in (-q, q) for b in (-q, 0, q)]}; pts = []
    for n, (ax, sg) in {5: (2, 1), 2: (2, -1), 1: (1, -1), 6: (1, 1), 3: (0, 1), 4: (0, -1)}.items():
        for a, b in L[n]: c = [0, 0, 0]; c[ax] = sg * (h + pr * .5); c[(ax + 1) % 3] = a; c[(ax + 2) % 3] = b; pts.append((c, ax, sg))
    def f(p):
        d = rbox(p, (0, 0, 0), (h,) * 3, r)
        for c, *_ in pts: d = smax(d, pr * 1.12 - np.sqrt(sum((p[i] - c[i]) ** 2 for i in range(3))), .02 * s)
        return d
    b = h * 1.1; obs = [sdf(m, f, (-b,) * 3, (b,) * 3, 210, 1)]
    for c, ax, sg in pts: e = list(c); e[ax] = sg * (h - s * .045); sc = [1, 1, 1]; sc[ax] = .32; obs.append(ball(pm, pr * .96, e, sc))
    return group(obs, loc, [R(x) for x in rot])
def zufall():
    scene(2.0, (0, 0, -.1), 60); podium(-1.85, 1.75); die(paint('#0b2f9c', .14), gold(), 1.72, (-.5, .25, -.48), (10, -12, 30)); die(mat('#e0a02a', .2, 1, .4), mat('#0a0f22', .2, .4, 1), 1.22, (.92, -.45, .92), (30, 26, -22))
    for t in range(10): a = t * 2.4; ball(gold(), .035 + .02 * (t % 3), (1.75 * math.cos(a), .6 * math.sin(a), -1.0 + .29 * t), (1, 1, 1))
    return 'strahlen', None

# ---------- Hintergrund, Rahmen, Leuchten ----------
def backdrop(kind, n):
    rng = np.random.default_rng(len(kind) * 7); y, x = np.mgrid[0:n, 0:n] / n; d = np.hypot(x - .5, (y - .45) * 1.05); a = np.clip(1 - d / .72, 0, 1)[..., None] ** 1.5
    im = Image.fromarray((np.array([5, 9, 30]) * (1 - a) + np.array([22, 74, 190]) * a).clip(0, 255).astype('uint8')).convert('RGB'); add = Image.new('RGB', (n, n)); u = n / 100
    def layer(draw, blur, k=1.0):
        nonlocal add; l = Image.new('RGB', (n, n)); draw(ImageDraw.Draw(l)); l = l.filter(ImageFilter.GaussianBlur(blur * u)) if blur else l; add = ImageChops.add(add, l.point(lambda v: int(v * k)))
    dot = lambda d, x, y, r, c: d.ellipse([(x - r) * u, (y - r) * u, (x + r) * u, (y + r) * u], fill=c)
    if kind in ('stadion', 'strahlen'):
        for s in (1, -1): layer(lambda d: d.polygon([((50 + s * 46) * u, 6 * u), ((50 + s * 2) * u, 100 * u), ((50 - s * 34) * u, 100 * u)], fill=(40, 110, 230)), 5, .42)
    if kind == 'stadion':
        for s in (1, -1):
            for i in range(4):
                for j in range(3): layer(lambda d: dot(d, 50 + s * (30 + i * 3.6), 12 + j * 3.4, 1.15, (235, 245, 255)), .5); layer(lambda d: dot(d, 50 + s * (30 + i * 3.6), 12 + j * 3.4, 2.4, (90, 150, 255)), 2, .5)
        layer(lambda d: [dot(d, rng.uniform(0, 100), 46 + rng.uniform(0, 15), .5, tuple(int(v) for v in rng.choice([[255, 210, 120], [120, 170, 255], [255, 255, 255]]))) for _ in range(420)], .35, .55); layer(lambda d: d.rectangle([0, 62 * u, n, 64 * u], fill=(60, 150, 255)), 1.2, .6)
    if kind == 'stadt':
        h = 62
        for i in range(17): w = 6.3; t = rng.uniform(34, 56); layer(lambda d: d.rectangle([i * 6.1 * u, t * u, (i * 6.1 + w) * u, n], fill=(7, 18, 52)), 0); layer(lambda d: [d.rectangle([(i * 6.1 + 1 + 1.6 * a) * u, (t + 2 + 2.6 * b) * u, (i * 6.1 + 1.8 + 1.6 * a) * u, (t + 3.2 + 2.6 * b) * u], fill=(255, 196, 96) if rng.random() < .5 else (20, 40, 90)) for a in range(3) for b in range(14)], .12, .62)
    if kind in ('karte', 'daten'):
        for i in range(1, 10): layer(lambda d: (d.line([(0, i * 10 * u), (n, i * 10 * u)], fill=(60, 140, 255), width=max(1, int(.25 * u))), d.line([(i * 10 * u, 0), (i * 10 * u, n)], fill=(60, 140, 255), width=max(1, int(.25 * u)))), .1, .2)
    if kind == 'karte':
        m = Image.new('L', (n, n // 2)); d0 = ImageDraw.Draw(m)
        for ft in json.load(open(LAND))['features']:
            g = ft['geometry']
            for poly in [g['coordinates']] if g['type'] == 'Polygon' else g['coordinates']: d0.polygon([((p[0] + 180) / 360 * n, (90 - p[1]) / 180 * n / 2) for p in poly[0]], fill=255)
        m = m.resize((int(n * 1.5), int(n * .75))).crop((n // 4, 0, n // 4 + n, int(n * .75))); l = Image.new('RGB', (n, n)); l.paste((70, 150, 255), (0, int(.12 * n)), m.point(lambda v: int(v * .5))); add = ImageChops.add(add, l)
    if kind == 'daten':
        for i in range(8): hh = 10 + 6.5 * i * (.8 + .3 * rng.random()); layer(lambda d: d.rectangle([(6 + 11.5 * i) * u, (78 - hh) * u, (13 + 11.5 * i) * u, 80 * u], fill=(40, 120, 255)), .5, .4)
    if kind == 'netz':
        P_ = rng.uniform(3, 97, (34, 2))
        for i, p in enumerate(P_):
            for q in P_[:i]:
                if np.hypot(*(p - q)) < 24: layer(lambda d: d.line([tuple(p * u), tuple(q * u)], fill=(90, 120, 255), width=max(1, int(.3 * u))), .15, .5)
            layer(lambda d: dot(d, *p, 1.1, (170, 130, 255)), .5)
    if kind == 'natur':
        for i in range(26):
            x0, a, L = rng.uniform(-5, 105), rng.uniform(-.5, .5), rng.uniform(40, 80); layer(lambda d: d.polygon([((x0 + L * t * math.sin(a) + s * 5.5 * math.sin(math.pi * t) * math.cos(a)) * u, (104 - L * t * math.cos(a) + s * 5.5 * math.sin(math.pi * t) * math.sin(a)) * u) for s, T in ((1, np.linspace(0, 1, 20)), (-1, np.linspace(1, 0, 20))) for t in T], fill=(8, 60 + int(50 * rng.random()), 90)), .5, .42)
    if kind != 'stadion': layer(lambda d: [dot(d, rng.uniform(4, 96), rng.uniform(4, 90), rng.uniform(.5, 2.2), (60, 130, 255) if rng.random() < .7 else (255, 180, 70)) for _ in range(26)], .7, .6)
    return ImageChops.add(im, add)
def frame(n):
    f = f'{TMP}/frame-{n}.png'
    if os.path.exists(f): return Image.open(f)
    reset(n, 64, cam=(0, -9, 0), lens=70); c = bpy.context.scene.camera.data; c.type = 'ORTHO'; c.ortho_scale = 4.1
    def rr(h, r, k=24): return [(sx * (h - r) + r * math.cos(a), sy * (h - r) + r * math.sin(a)) for sx, sy, a0 in ((1, 1, 0), (-1, 1, 90), (-1, -1, 180), (1, -1, 270)) for a in [R(a0 + 90 * i / k) for i in range(k + 1)]]
    def ring(h, r, w, m, d): cu = bpy.data.curves.new('f', 'CURVE'); cu.dimensions = '2D'; cu.fill_mode = 'BOTH'; cu.extrude = d; cu.bevel_depth = w * .42; cu.bevel_resolution = 6; [(lambda s, pts: (s.points.add(len(pts) - 1), setattr(s, 'use_cyclic_u', True), [setattr(p, 'co', (*q, 0, 1)) for p, q in zip(s.points, pts)]))(cu.splines.new('POLY'), pts) for pts in (rr(h - w * .42, r - w * .42), rr(h - w * .58, r - w * .58))]; o = bpy.data.objects.new('f', cu); o.data.materials.append(m); o.rotation_euler = (R(90), 0, 0); bpy.context.scene.collection.objects.link(o)
    ring(1.99, .6, .13, gold(), .05); ring(1.875, .485, .045, chrome(), .03); render(f); return Image.open(f)
def finish(path, kind):
    fg = Image.open(path).convert('RGBA'); n = fg.width; im = backdrop(kind, n); 
    fl = Image.new('RGB', (n, n)); im.paste(fg, (0, 0), fg); hot = im.point(lambda v: max(0, v - 196) * 4); glow = ImageChops.add(hot.filter(ImageFilter.GaussianBlur(n * .012)).point(lambda v: int(v * .45)), hot.filter(ImageFilter.GaussianBlur(n * .045)).point(lambda v: int(v * .5))); im = ImageChops.screen(im, glow)
    y, x = np.mgrid[0:n, 0:n] / n; v = np.clip(1.16 - .62 * np.hypot(x - .5, y - .5) ** 1.6 * 1.9, .35, 1)[..., None]; im = Image.fromarray((np.asarray(im) * v).astype('uint8'))
    M = Image.new('L', (n * 2, n * 2)); k = 2 * n / 4.1; ImageDraw.Draw(M).rounded_rectangle([n - 1.93 * k, n - 1.93 * k, n + 1.93 * k, n + 1.93 * k], .54 * k, fill=255); out = Image.new('RGBA', (n, n)); out.paste(im, (0, 0), M.resize((n, n), Image.LANCZOS)); fr = frame(n).convert('RGBA'); out.alpha_composite(fr); out.save(path)
if __name__ == '__main__':
    out = sys.argv[1]
    for n in sys.argv[2:] or ['laender', 'staedte', 'tiere', 'vereine', 'fussball', 'vergleich', 'memory', 'zufall']:
        kind, _ = globals()[n](); render(f'{out}/{n}.png'); finish(f'{out}/{n}.png', kind); print('fertig', n, flush=True)
