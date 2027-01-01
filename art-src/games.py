# Motive der Minispiele: python games.py zielordner [namen...]
import sys, json; sys.path.insert(0, __file__.rsplit('/', 1)[0] if '/' in __file__ else '.')
from studio import *
from PIL import Image, ImageDraw, ImageFilter
R = math.radians
LAND = os.environ.get('LAND', 'ne_50m_land.geojson')

def earth(r, lon0, lat0=18, sea='#1565f0', land='#37c978', h=.045, n=720):
    W, H = 4096, 2048; im = Image.new('L', (W, H)); d = ImageDraw.Draw(im); xy = lambda p: ((p[0] + 180) / 360 * W, (90 - p[1]) / 180 * H)
    for ft in json.load(open(LAND))['features']:
        g = ft['geometry']; polys = [g['coordinates']] if g['type'] == 'Polygon' else g['coordinates']
        for poly in polys:
            d.polygon([xy(p) for p in poly[0]], fill=255)
            for hole in poly[1:]: d.polygon([xy(p) for p in hole], fill=0)
    soft = np.asarray(im.filter(ImageFilter.GaussianBlur(7)), 'f4') / 255; ht = np.clip((soft - .34) / .32, 0, 1); ht = ht * ht * (3 - 2 * ht)
    u, v = n * 2, n; lon = np.linspace(-np.pi, np.pi, u, endpoint=False); lat = np.linspace(-np.pi / 2, np.pi / 2, v)
    La, Lo = np.meshgrid(lat, lon, indexing='ij'); px = ((Lo + np.pi) / (2 * np.pi) * W).astype(int) % W; py = np.clip(((np.pi / 2 - La) / np.pi * H).astype(int), 0, H - 1); k = ht[py, px]
    rr = r * (1 + h * k); V = np.stack([rr * np.cos(La) * np.cos(Lo), rr * np.cos(La) * np.sin(Lo), rr * np.sin(La)], -1).reshape(-1, 3)
    i, j = np.meshgrid(np.arange(v - 1), np.arange(u), indexing='ij'); F = np.stack([i * u + j, i * u + (j + 1) % u, (i + 1) * u + (j + 1) % u, (i + 1) * u + j], -1).reshape(-1, 4)
    o = mesh(V, F, mat(sea, .16, 0, 1)); o.data.materials.append(mat(land, .42, 0, .35)); o.data.polygons.foreach_set('material_index', (k.reshape(-1)[F].mean(1) > .3).astype(int))
    o.rotation_euler = (Matrix.Rotation(R(lat0), 3, 'X') @ Matrix.Rotation(R(-90 - lon0), 3, 'Z')).to_euler(); return o

def laender():
    reset(SIZE, SPP, cam=(0, -9, 1.2), lens=62); g = gold()
    earth(1.42, 14, 24); arc = [(1.72 * math.sin(R(a)), 0, 1.72 * math.cos(R(a))) for a in range(0, 181, 10)]
    tilt = Matrix.Rotation(R(20), 3, 'Y'); tube(g, [tuple(tilt @ Vector(p)) for p in arc], .075)
    for s in (1, -1): p = tilt @ Vector((0, 0, 1.6 * s)); cyl(g, .1, .36, p, (0, R(20), 0))
    p = tilt @ Vector((1.72, 0, 0)); foot = -2.02
    tube(g, [(.62, 0, -1.62), (.35, 0, -1.8), (.1, 0, -1.95)], .085)
    lathe(g, [(0, .2), (.16, .2), (.2, .12), (.5, .07), (.86, .03), (.92, -.03), (.9, -.1), (0, -.1)], (0, 0, foot)); return .97

def staedte():
    reset(SIZE, SPP, cam=(0, -9, 3.6), lens=70); W = mat('#f4efe6', .35, 0, .3); sh = mat('#dcd3c4', .4, 0, .2); g = gold()
    base = mat('#ff6a2b', .25, 0, .8); cyl(base, 1.95, .34, (0, 0, -1.45), b=.13, n=160); cyl(mat('#4cc46a', .5, 0, .2), 1.8, .1, (0, 0, -1.25), b=.05, n=160)
    ob = []
    for i, (w, z) in enumerate([(2.5, -1.13), (2.3, -1.02), (2.1, -.91)]): ob.append(box(W, (w, 1.25 + .2 * (2 - i) - .2, .12), (0, 0, z), r=.025))
    for x in np.linspace(-.9, .9, 6): ob += [cyl(W, .1, .86, (x, -.42, -.42), b=.01, n=40, r2=.085), cyl(W, .135, .07, (x, -.42, -.82), b=.02, n=40), cyl(W, .135, .07, (x, -.42, .03), b=.02, n=40)]
    ob.append(box(sh, (1.75, .6, .9), (0, .08, -.42), r=.03))
    for x in (-.54, -.18, .18, .54): ob.append(box(mat('#26315e', .15, 0, 1), (.15, .04, .5), (x, -.235, -.45), r=.02))
    ob.append(box(W, (2.1, 1.1, .16), (0, 0, .15), r=.03)); ob.append(plate(W, round_poly([(-1.08, 0), (1.08, 0), (0, .42)], .03), .96, .03, loc=(0, 0, .25)))
    ob.append(cyl(W, .5, .34, (0, .1, .66), b=.03)); ob.append(torus(g, .5, .035, (0, .1, .82)))
    ob.append(lathe(mat('#2aa7a0', .22, .0, .9), [(.47 * math.cos(t), .55 * math.sin(t)) for t in np.linspace(0, np.pi / 2, 30)], (0, .1, .84))); ob.append(ball(g, .075, (0, .1, 1.43))); 
    group(ob, (-.42, .25, .02), scale=1.03)
    red = mat('#ff2f45', .14, 0, 1)  # Kartennadel
    f = lambda p: smin(ell(p, (0, 0, .62), (.56, .56, .56)), cap(p, (0, 0, .35), (0, 0, -.62), .42, .015), .18)
    o = sdf(red, f, (-.8, -.8, -.9), (.8, .8, 1.4), 150); o.location = (1.12, -.95, -.36); ball(mat('#ffffff', .2, 0, 1), .24, (1.12, -1.44, .32), (1, .55, 1))
    torus(g, .3, .035, (1.12, -.95, -1.17)); return .97

def fussball():
    reset(SIZE, SPP, cam=(0, -9, 1.1), lens=72)
    ph = (1 + 5 ** .5) / 2; V = set()
    for a in ((0, 1, 3 * ph), (1, 2 + ph, 2 * ph), (ph, 2, 2 * ph + 1)):
        for s in np.ndindex(2, 2, 2):
            p = [x * (1 - 2 * k) for x, k in zip(a, s)]
            for c in range(3): V.add(tuple(round(p[(i + c) % 3], 6) for i in range(3)))
    V = np.array(sorted(V)); V /= np.linalg.norm(V[0]); ico = np.array([p for s in np.ndindex(2, 2) for c in range(3) for p in [np.roll([0, (1 - 2 * s[0]), ph * (1 - 2 * s[1])], c)]]); ico = ico / np.linalg.norm(ico[0])
    dod = []
    for a in range(12):
        for b in range(a):
            for c in range(b):
                if all(ico[i] @ ico[j] > .4 for i, j in ((a, b), (b, c), (a, c))): q = ico[a] + ico[b] + ico[c]; dod.append(q / np.linalg.norm(q))
    C = np.vstack([ico, dod]); off = np.array([V[np.argmax(V @ c)] @ c for c in C])
    n = 620; u, v = n * 2, n; lo = np.linspace(0, 2 * np.pi, u, endpoint=False); la = np.linspace(-np.pi / 2, np.pi / 2, v); La, Lo = np.meshgrid(la, lo, indexing='ij')
    D = np.stack([np.cos(La) * np.cos(Lo), np.cos(La) * np.sin(Lo), np.sin(La)], -1).reshape(-1, 3); t = (D @ C.T) / off; o2 = np.sort(t, 1); w = t.argmax(1); gap = o2[:, -1] - o2[:, -2]
    e = np.clip(gap / .05, 0, 1); rr = 1.66 * (1 - .035 * (1 - e) ** 2.2); i, j = np.meshgrid(np.arange(v - 1), np.arange(u), indexing='ij'); F = np.stack([i * u + j, i * u + (j + 1) % u, (i + 1) * u + (j + 1) % u, (i + 1) * u + j], -1).reshape(-1, 4)
    o = mesh(D * rr[:, None], F, mat('#f7f8fc', .3, 0, .7)); o.data.materials.append(mat('#121a3a', .22, 0, 1)); o.data.materials.append(mat('#aab2c9', .5, 0, 0)); wf = w[F[:, 0]]; gf = gap[F].mean(1); o.data.polygons.foreach_set('material_index', np.where(gf < .006, 2, (wf < 12) * 1))
    o.rotation_euler = (R(24), R(-12), R(20)); return .98

def vergleich():
    reset(SIZE, SPP, cam=(0, -9, 1.5), lens=68); g = gold(); c = chrome(); a = R(11)
    lathe(g, [(0, .3), (.13, .3), (.16, .18), (.42, .1), (.82, .05), (.9, -.03), (.88, -.13), (0, -.13)], (0, .1, -1.8)); cyl(c, .085, 3.1, (0, .1, -.1), b=.01); ball(g, .2, (0, .1, 1.5)); torus(g, .15, .05, (0, .1, -1.2)); torus(g, .15, .045, (0, .1, .9))
    d = lambda s: Vector((s * 1.42 * math.cos(a), .1, 1.32 - s * 1.42 * math.sin(a)))
    tube(g, [(*d(-1), .7), (-.7, .1, 1.53, 1), (0, .1, 1.36, 1.3), (.7, .1, 1.25, 1), (*d(1), .7)], .075)
    for s, col in ((-1, '#ff3348'), (1, '#1f62ff')):
        p = d(s); ball(g, .11, p); z = p.z - 1.55
        for k in range(3): t = R(90 + 120 * k + 15); tube(c, [tuple(p), (p.x + .66 * math.cos(t), p.y + .66 * math.sin(t), z)], .024)
        lathe(g, [(0, -.34), (.3, -.3), (.55, -.17), (.72, 0), (.74, .03), (.7, .03), (.52, -.12), (.28, -.23), (0, -.27)], (p.x, p.y, z))
        ball(mat(col, .12, 0, 1), .43 if s > 0 else .33, (p.x, p.y, z + (.2 if s > 0 else .1)))
    return .97

def memory():
    reset(SIZE, SPP, cam=(0, -9, 1.9), lens=78)
    rng = np.random.default_rng(5); K = rng.normal(size=(60, 3)); K /= np.linalg.norm(K, axis=1)[:, None]; K *= rng.uniform(9.5, 12.5, (60, 1)); ph = rng.uniform(0, 6.3, 60)
    def half(s):
        def f(p):
            x = p[0] * s
            d = ell((x, p[1], p[2]), (.62, 0, .12), (.86, 1.5, 1.12)); d = smin(d, ell((x, p[1], p[2]), (.78, -.35, -.42), (.58, .85, .5)), .22)
            n = sum(np.cos(k[0] * x + k[1] * p[1] + k[2] * p[2] + q) for k, q in zip(K, ph)) / 60 ** .5; fold = np.exp(-(n / .3) ** 2); d = d + .12 * fold - .03
            return smax(d, .055 - x, .1)
        return f
    for s, c in ((1, '#9a4dff'), (-1, '#ff5fa8')): sdf(mat(c, .24, 0, .9, sss=.12), half(s), (-1.75, -1.75, -1.3), (1.75, 1.75, 1.5), 250, 1)
    m = mat('#ff9ac6', .3, 0, .6); sdf(m, lambda p: cap(p, (0, .55, -.7), (0, .8, -1.5), .3, .2), (-.6, 0, -1.9), (.6, 1.4, -.2), 90)
    group(everything(), (0, 0, .15), (R(24), 0, R(28)), 1.1); return .97

def die(m, pm, s, loc, rot):
    r = s * .2; h = s / 2; pr = s * .105; q = s * .25; L = {1: [(0, 0)], 2: [(-q, -q), (q, q)], 3: [(-q, -q), (0, 0), (q, q)], 4: [(a, b) for a in (-q, q) for b in (-q, q)], 5: [(0, 0)] + [(a, b) for a in (-q, q) for b in (-q, q)], 6: [(a, b) for a in (-q, q) for b in (-q, 0, q)]}
    faces = {5: (2, 1), 2: (2, -1), 1: (1, -1), 6: (1, 1), 3: (0, 1), 4: (0, -1)}; pts = []
    for n, (ax, sg) in faces.items():
        for a, b in L[n]: c = [0, 0, 0]; c[ax] = sg * (h + pr * .5); c[(ax + 1) % 3] = a; c[(ax + 2) % 3] = b; pts.append((c, ax, sg))
    def f(p):
        d = rbox(p, (0, 0, 0), (h,) * 3, r)
        for c, *_ in pts: d = smax(d, pr * 1.12 - np.sqrt(sum((p[i] - c[i]) ** 2 for i in range(3))), .02 * s)
        return d
    b = h * 1.1; obs = [sdf(m, f, (-b,) * 3, (b,) * 3, 210, 1)]
    for c, ax, sg in pts:
        e = list(c); e[ax] = sg * (h - s * .045); sc = [1, 1, 1]; sc[ax] = .32; obs.append(ball(pm, pr * .96, e, sc))
    return group(obs, loc, rot)
def zufall():
    reset(SIZE, SPP, cam=(0, -9, 2.6), lens=72); die(mat('#ff2f45', .12, 0, 1), mat('#fff4dc', .25, 0, .8), 1.75, (-.62, .25, -.42), (R(8), R(-10), R(32))); die(mat('#f7f8fc', .16, 0, 1), gold(), 1.35, (1.02, -.55, .62), (R(28), R(24), R(-24))); return .97

def vereine():
    reset(SIZE, SPP, cam=(0, -9, .9), lens=72)
    def sh(k, n=40):
        top = [(-1.35, 1.25), (-.7, 1.38), (0, 1.62), (.7, 1.38), (1.35, 1.25)]; t = np.linspace(0, np.pi / 2, n); side = [(1.35 * math.cos(a) ** .62, .25 - 1.95 * math.sin(a) ** 1.15) for a in t[1:-1]]
        return [(x * k, y * k) for x, y in round_poly(top, .1) + side + [(0, -1.72)] + [(-x, y) for x, y in side[::-1]]]
    g = gold(); ob = [plate(g, sh(1.06), .34, .09), plate(mat('#c2124f', .2, 0, 1), sh(.9), .44, .05)]
    half = [(x, y) for x, y in sh(.9) if x >= 0]; ob.append(plate(mat('#3b1a8f', .2, 0, 1), half, .47, .045))
    st = lambda r, q: [(rr * math.sin(R(36 * i)), rr * math.cos(R(36 * i))) for i in range(10) for rr in [r if i % 2 == 0 else r * q]]
    ob.append(plate(g, round_poly(st(.72, .48), .05), .7, .06, loc=(0, 0, .12)))
    for x in (-.45, 0, .45): ob.append(plate(g, round_poly(st(.17, .48), .015), .62, .025, loc=(x, 0, -.88 if x else -.98)))
    group(ob, (0, 0, .05), (R(-3), 0, R(-20)), 1.06); return .97

def tiere():  # Löwenkopf
    reset(SIZE, SPP, cam=(0, -9, .7), lens=66); fur = mat('#f0a63a', .42, 0, .35, sss=.08); cream = mat('#fbe3bd', .42, 0, .3, sss=.1); mane = mat('#8a3b12', .36, 0, .45); mane2 = mat('#c2601a', .38, 0, .4)
    def locks(n, r0, r1, y, w, tw, seed, low=1.0):
        rng = np.random.default_rng(seed); L = []
        for i in range(n):
            a = 2 * np.pi * (i + rng.uniform(-.15, .15)) / n; e = r1 * rng.uniform(.93, 1.07) * (1 + .2 * max(0, -math.cos(a)) * low); t = a + tw * (1 if math.sin(a) > 0 else -1)
            L.append(((r0 * math.sin(a), y, r0 * math.cos(a)), (r0 * .5 * math.sin(a) + e * .55 * math.sin(a), y - .06, r0 * .5 * math.cos(a) + e * .55 * math.cos(a)), (e * math.sin(t), y + .16, e * math.cos(t)), w * rng.uniform(.9, 1.1)))
        def f(p):
            d = ell(p, (0, y + .25, 0), (r0 * 1.15, .5, r0 * 1.15))
            for a, b, c, w_ in L: d = smin(d, smin(cap(p, a, b, w_, w_ * .95), cap(p, b, c, w_ * .95, .03), .05), .05)
            return d
        return f
    sdf(mane, locks(27, 1.05, 1.78, .55, .19, .2, 3), (-2.3, -.3, -2.6), (2.3, 1.5, 2.2), 230, 1); sdf(mane2, locks(23, .86, 1.42, .22, .16, .26, 8), (-1.9, -.5, -2.1), (1.9, 1.2, 1.8), 210, 1)
    sdf(mat('#e08a2a', .4, 0, .4), locks(19, .76, 1.08, -.06, .13, .3, 4), (-1.5, -.7, -1.6), (1.5, .9, 1.4), 200, 1)
    X = lambda p: (np.abs(p[0]), p[1], p[2])
    def head(p):
        q = X(p); d = ell(q, (0, 0, .12), (.92, .82, .95)); d = smin(d, ell(q, (.34, -.42, -.22), (.42, .42, .36)), .2); d = smin(d, cap(q, (0, -.55, .45), (0, -.98, -.1), .2, .24), .18)
        d = smin(d, cap(q, (.2, -.72, .42), (.56, -.56, .5), .11, .09), .14); return smax(d, .17 - np.sqrt((q[0] - .4) ** 2 + (q[1] + .86) ** 2 + (q[2] - .24) ** 2), .08)
    sdf(fur, head, (-1.2, -1.5, -1.1), (1.2, 1, 1.3), 200)
    def muz(p):
        q = X(p); d = ell(q, (.2, -.9, -.32), (.3, .3, .24)); d = smin(d, ell(q, (0, -.72, -.62), (.3, .3, .24)), .1); d = smax(d, .022 - np.sqrt(q[0] ** 2 + (q[1] + 1.16) ** 2), .03)
        m = np.sqrt((np.sqrt((q[0] - .2) ** 2 + (q[2] + .26) ** 2) - .235) ** 2 + (q[1] + 1.03) ** 2); return smax(d, np.where(q[2] < -.38, .05 - m, -1), .03)
    sdf(cream, muz, (-.8, -1.4, -1.1), (.8, -.2, .2), 190)
    nose = mat('#3a1712', .14, 0, 1); sdf(nose, lambda p: smin(ell(X(p), (.09, -1.16, -.06), (.15, .11, .09)), ell(p, (0, -1.17, -.15), (.07, .09, .1)), .07), (-.4, -1.4, -.4), (.4, -.9, .2), 110)
    for s in (1, -1):
        ball(mat('#2a0f08', .2, 0, 1), .175, (s * .4, -.64, .24), (1.08, .8, .86), (0, s * R(12), 0)); ball(mat('#ffb21f', .1, 0, 1), .13, (s * .395, -.72, .24), (1, .7, 1)); ball(mat('#0a0505', .05, 0, 1), .07, (s * .39, -.792, .24), (1, .5, 1.1)); ball(mat('#ffffff', .1, emit=1.5), .022, (s * .39 - .035, -.832, .285))
        ob = sdf(fur, lambda p: smax(ell(p, (0, 0, 0), (.33, .2, .34)), .24 - np.sqrt(p[0] ** 2 + (p[1] + .24) ** 2 + (p[2] + .02) ** 2), .05), (-.5, -.4, -.5), (.5, .4, .5), 100); ob.scale = (.82,) * 3; ob.location = (s * .84, -.06, .92); ob.rotation_euler = (0, s * R(38), 0)
        ob = ball(mane2, .18, (s * .83, -.1, .9), (1, .35, 1)); ob.rotation_euler = (0, s * R(38), 0)
        for k in range(3): ball(nose, .018, (s * (.3 + .07 * k), -1.165 + .022 * k + .02 * (k == 2), -.3 - .05 * (k % 2)))
    group(everything(), (0, 0, 0), (R(2), 0, R(-20)), .92); return .97
SIZE = int(os.environ.get('SIZE', 512)); SPP = int(os.environ.get('SPP', 96))
if __name__ == '__main__':
    out = sys.argv[1]; names = sys.argv[2:] or ['laender', 'staedte', 'tiere', 'vereine', 'fussball', 'vergleich', 'memory', 'zufall']
    for n in names: globals()[n](); render(f'{out}/{n}.png'); print('fertig', n, flush=True)
