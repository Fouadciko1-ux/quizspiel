# Figuren: Köpfe mit dunklem Glasvisier und leuchtenden Augen. python cast.py zielordner [namen...]
import sys; sys.path.insert(0, __file__.rsplit('/', 1)[0] if '/' in __file__ else '.')
from studio import *
R = math.radians
X = lambda p: (np.abs(p[0]), p[1], p[2])
#       Form, Lack, zweite Farbe, Augen, Teile
CAST = {
 'funke': ('round', '#ffcb24', '#ff7a1a', '#ffe14a', 'rays'), 'mieze': ('round', '#ff8a2a', '#ffe3c2', '#4dffb0', 'cat'), 'bruno': ('round', '#8a4f2c', '#d9a273', '#ffbf47', 'bear'),
 'quak': ('wide', '#2fb457', '#d3f36b', '#ffe93d', 'frog'), 'buh': ('tall', '#eef0ff', '#a79cff', '#9478ff', 'ghost'), 'hoppel': ('round', '#ffb3cf', '#ffffff', '#ff8fc4', 'bunny'),
 'beep': ('box', '#25b7cf', '#ff4358', '#46efff', 'antenna'), 'glubsch': ('tall', '#8fd61f', '#ff5fb0', '#dfff3d', 'twin'), 'fuchsi': ('round', '#ee4f22', '#ffffff', '#ffb52e', 'fox'),
 'tropfi': ('round', '#2f8fff', '#bfe3ff', '#6fdcff', 'drop'), 'haiko': ('tall', '#6f8fb3', '#eef4fb', '#3fd2ff', 'shark'), 'panda': ('round', '#f6f7fb', '#1d1f2e', '#ffffff', 'bear'),
 'spross': ('round', '#a66df2', '#35b85a', '#a8ff5a', 'leaf'), 'lava': ('round', '#d81f2c', '#ffa21f', '#ffb01a', 'flame'), 'ninja': ('round', '#23263a', '#e5232e', '#ffffff', 'ninja'),
 'drago': ('tall', '#0f9a77', '#ffc53d', '#ffd21f', 'dragon'), 'astro': ('round', '#f4f6fb', '#ff4358', '#4fc3ff', 'astro'), 'koenig': ('round', '#6a2bd0', '#ffc53d', '#ffc933', 'crown'),
 'easy': ('box', '#d5dbe8', '#ff4358', '#3dffa0', 'slots'), 'medium': ('box', '#ff9d12', '#26304f', '#2fe9ff', 'volta'), 'hard': ('box', '#3b4468', '#ff2f45', '#ff2238', 'omega'), 'extreme': ('box', '#4a1a99', '#ff7a12', '#ff9a14', 'inferno'),
}
SHAPE = {'round': lambda p: smin(ell(p, (0, 0, 0), (1.28, 1.12, 1.16)), rbox(p, (0, 0, -.15), (1.08, .9, .8), .5), .25), 'wide': lambda p: smin(ell(p, (0, 0, -.05), (1.42, 1.1, 1.02)), rbox(p, (0, 0, -.25), (1.2, .9, .66), .5), .25),
 'tall': lambda p: smin(ell(p, (0, 0, .12), (1.16, 1.1, 1.3)), rbox(p, (0, 0, -.3), (1.02, .9, .8), .5), .3), 'box': lambda p: smin(rbox(p, (0, 0, 0), (1.22, 1.02, 1.0), .42), ell(p, (0, 0, .1), (1.26, 1.06, 1.1)), .15)}

def build(id):
    shape, a, b, e, kind = CAST[id]; S = SHAPE[shape]; robot = shape == 'box'; body = mat(a, .24 if not robot else .22, .55 if id in ('hard', 'extreme') else .25 if robot else 0, 1); sec = mat(b, .26, 0, .9); g = gold(); ob = []; vz = -.02 if shape != 'wide' else -.1
    W, H = (.98, .5) if robot else (.92, .5) if shape != 'wide' else (1.0, .44)
    if kind == 'astro': W, H = .98, .72
    vis = lambda p, w, h, r: smax(rbox((p[0], 0 * p[1], p[2]), (0, 0, vz), (w, 1, h), r), p[1] + .1, .01)   # Ausschnitt nach vorn
    lo, hi = (-1.7, -1.5, -1.5), (1.7, 1.5, 1.8)
    shell = lambda p: smax(S(p), -vis(p, W, H, .4), .05)
    ob.append(sdf(body, shell, lo, hi, 210)); ob.append(sdf(dark(), lambda p: smax(S(p) + .075, vis(p, W + .05, H + .05, .42), .03), lo, hi, 190))
    rim = lambda p: smax(np.abs(S(p) + .01) - .05, np.abs(vis(p, W + .015, H + .015, .41)) - .035, .03); rim2 = lambda p: np.where(p[1] < -.15, rim(p), 1)
    ob.append(sdf(chrome() if robot and id != 'extreme' else g if id in ('extreme', 'koenig', 'drago') else sec if kind in ('cat', 'fox', 'shark', 'bunny', 'bear', 'astro', 'drop', 'ghost') else body, rim2, lo, hi, 230, 1))
    def pair(f): return [x for s in (1, -1) for x in (lambda r: r if isinstance(r, list) else [r])(f(s))]
    def ear(pts, m, inner, y=.1, d=.3):  # Ohr als gerundete Platte, für s = ±1
        def f(s):
            q = [(s * x, z) for x, z in pts][::s]; c = np.mean(q, 0); i = [tuple(c + (np.array(k) - c) * .58 + np.array((0, -.03))) for k in q]
            return [plate(m, round_poly(q, .22), d * .45, .11, loc=(0, y, 0)), plate(inner, round_poly(i, .14), d * .45, .05, loc=(0, y - .14, 0))]
        return f
    if kind == 'cat': ob += pair(ear([(.28, .85), (1.14, .5), (1.12, 1.72)], body, sec))
    if kind == 'fox': ob += pair(ear([(.26, .85), (1.16, .45), (1.2, 1.9)], body, mat('#2a1a22', .3)))
    if kind in ('fox', 'cat', 'shark'):
        ob.append(sdf(sec, lambda p: smax(S(p) - .018, smax(p[2] + .6 - .22 * np.abs(p[0]), p[1] - .25, .05), .03), lo, hi, 190))
    if kind in ('cat', 'fox', 'bear', 'bunny'): ob.append(sdf(mat('#1a1420', .1), lambda p: ell(p, (0, -1.06, -.68), (.17, .12, .11)), (-.4, -1.4, -1), (.4, -.7, -.4), 60))
    if kind == 'bear':
        ear_m = sec if id == 'panda' else body; ob += pair(lambda s: [ball(ear_m, .42, (s * .92, .1, .95), (1, .7, 1)), ball(mat('#3a3d52') if id == 'panda' else sec, .25, (s * .95, -.14, .97), (1, .5, 1))])
    if kind == 'bunny':
        ob += pair(lambda s: [sdf(body, lambda p: ell(p, (0, 0, 0), (.3, .18, .85)), (-.5, -.4, -1), (.5, .4, 1), 110), ball(sec, .17, (0, -.12, .02), (1, .5, 3.6))]); E_ = ob[-4:]; ob = ob[:-4]
        ob += [group(E_[:2], (.5, .1, 1.62), (0, R(10), 0)), group(E_[2:], (-.5, .1, 1.62), (0, R(-14), 0))]
    if kind == 'frog': ob += pair(lambda s: [ball(body, .46, (s * .72, -.05, .88)), ball(sec, .33, (s * .76, -.27, .95)), ball(dark(), .2, (s * .79, -.47, .98))]); ob.append(sdf(sec, lambda p: smax(S(p) - .015, smax(p[2] + .74, p[1] - .2, .05), .03), lo, hi, 180))
    if kind == 'rays': ob += [plate(sec if i % 2 else g, round_poly([(math.sin(t - .17) * 1.1, math.cos(t - .17) * 1.1), (math.sin(t) * (1.62 if i % 2 else 1.82), math.cos(t) * (1.62 if i % 2 else 1.82)), (math.sin(t + .17) * 1.1, math.cos(t + .17) * 1.1)], .08), .16, .06, loc=(0, .35, 0)) for i in range(14) for t in [2 * np.pi * i / 14]]
    if kind == 'ghost': ob += [sdf(body, lambda p: smin(smin(cap(X(p), (.78, 0, -.8), (.9, 0, -1.42), .36, .2), cap(p, (0, -.1, -.8), (0, -.15, -1.5), .36, .22), .12), ell(p, (0, 0, -.7), (1.05, .9, .5)), .2), (-1.6, -1.3, -2), (1.6, 1.3, 0), 150)]; ob.append(torus(sec, .62, .05, (0, 0, 1.68), (R(14), R(-8), 0)))
    if kind == 'antenna': ob += [cyl(chrome(), .05, .7, (0, 0, 1.3)), ball(mat(b, .15, emit=1.2), .17, (0, 0, 1.72)), cyl(chrome(), .3, .14, (0, 0, 1.06), b=.05)] + pair(lambda s: [cyl(sec, .34, .2, (s * 1.27, .1, 0), (0, R(90), 0), .06), cyl(chrome(), .18, .28, (s * 1.29, .1, 0), (0, R(90), 0), .05)])
    if kind == 'twin': ob += pair(lambda s: [tube(body, [(s * .4, 0, 1.1), (s * .6, -.02, 1.55), (s * .92, -.05, 1.8)], .07), ball(mat(b, .15, emit=.4), .19, (s * .97, -.05, 1.84))]) + pair(lambda s: ball(sec, .12, (s * .55, -.9, .82), (1, .5, 1)))
    if kind == 'drop': ob.append(sdf(body, lambda p: smax(smin(S(p), cap(p, (0, .05, .95), (.2, .05, 1.95), .5, .02), .4), .62 - p[2], .01), (-1.5, -1.4, .4), (1.5, 1.4, 2.2), 190))
    if kind == 'shark':
        ob.append(plate(body, round_poly([(-.1, .9), (.95, .75), (1.1, 1.0), (.62, 1.9), (.5, 1.98)], .1), .14, .08, (R(90), 0, R(90)), (0, -.3, 0))); ob += pair(lambda s: [plate(body, round_poly([(s * 1.0, -.2), (s * 1.75, -.75), (s * 1.0, -.75)][::s], .1), .1, .06, loc=(0, .25, 0))])
        ob += [plate(mat('#ffffff', .15), round_poly([(x - .1, -.62), (x + .1, -.62), (x, -.84)], .02), .04, .02, loc=(0, -1.02 + .25 * abs(x) ** 2, .0)) for x in np.linspace(-.5, .5, 5)]
    if kind == 'leaf':
        for s, t in ((1, R(50)), (-1, R(-58))):
            l = sdf(sec, lambda p: smax(ell(p, (.34, 0, 0), (.95, .9, .46)), ell(p, (0, 0, .5), (3, 3, .44)) * -1 - 9, .01) if False else smax(smax(ell((p[0], 0 * p[1], p[2]), (0, 0, .7), (.42, 1, .72)), np.abs(p[1] - .12 * p[0] ** 2) - .07, .05), .0 - np.sqrt(p[0] ** 2 + (p[1] + .1) ** 2) + .05, .03), (-.6, -.3, -.1), (.6, .4, 1.5), 130); l.location = (0, 0, 1.12); l.rotation_euler = (R(-12), t, 0); ob.append(l)
        ob.append(ball(sec, .16, (0, 0, 1.14)))
    if kind in ('flame', 'inferno'):
        fm = mat('#ff7a12', .16, 0, 1, emit=.45) if kind == 'flame' else mat('#ff6a0a', .14, 0, 1, emit=.9); fy = mat('#ffd23d', .16, 0, 1, emit=.9); base = 1.0
        for x, h, t in ((-.72, .75, -.22), (-.38, 1.0, -.1), (0, 1.3, .06), (.4, 1.02, .16), (.74, .72, .28)):
            for m, k, y in ((fm, 1, .05), (fy, .58, -.16)):
                o = sdf(m, lambda p: smin(ell(p, (0, 0, .2), (.26, .22, .32)), cap(p, (0, 0, .3), (.14 * h, 0, h), .2, .015), .12), (-.4, -.4, -.2), (.5, .4, 1.5), 90); o.scale = (k, k, k); o.location = (x, y, base - abs(x) * .22); o.rotation_euler = (0, t, 0); ob.append(o)
    if kind == 'ninja':
        ob.append(sdf(sec, lambda p: np.where(np.abs(p[2] - .72 - .05 * p[0]) < .3, smax(np.abs(S(p)) - .06, np.abs(p[2] - .74) - .14, .04), 1), lo, hi, 200)); ob.append(plate(chrome(), round_poly([(-.34, -.13), (.34, -.13), (.34, .13), (-.34, .13)], .05), .05, .03, (R(68), 0, 0), (0, -.83, .78)))
        ob += [tube(sec, [(1.05, .5, .8, 1), (1.45, .5, 1.05, 1.1), (1.85, .45, .95 + .35 * k, .5)], .1) for k in (0, 1)]
    if kind == 'dragon':
        ob += pair(lambda s: tube(sec, [(s * .55, .15, 1.05, 1.3), (s * .85, .25, 1.5, 1), (s * .8, .2, 1.95, .1)], .16)); ob += pair(lambda s: [plate(body, round_poly([(s * .95, .35), (s * 1.85, .75), (s * 1.6, .2), (s * 1.75, -.25), (s * .95, -.35)][::s], .08), .08, .05, loc=(0, .3, 0))])
        ob += [plate(sec, round_poly([(-.16, 0), (.16, 0), (0, .36 - .05 * i)], .03), .06, .05, (R(90 - 32 * i), 0, 0), (0, -.42 + .42 * i, 1.2 + .06 * (i == 1))) for i in range(2)]; ob += pair(lambda s: ball(dark(), .05, (s * .14, -1.05, -.66)))
    if kind == 'astro': ob += pair(lambda s: [cyl(sec, .4, .26, (s * 1.24, .05, 0), (0, R(90), 0), .08), cyl(chrome(), .22, .36, (s * 1.25, .05, 0), (0, R(90), 0), .05)]); ob += [torus(chrome(), .98, .13, (0, 0, -1.1)), tube(chrome(), [(1.3, .05, .3), (1.42, .05, .9), (1.42, .05, 1.35)], .04), ball(mat(b, .15, emit=.8), .1, (1.42, .05, 1.4))]
    if kind == 'crown':
        pts = []; n = 360; t = np.linspace(0, 2 * np.pi, n, endpoint=False); hh = .34 + .42 * np.abs(((t * 7 / (2 * np.pi)) % 1) * 2 - 1) ** 1.1; v = []; 
        for r, top in ((.86, 0), (.94, 1), (.84, 1), (.76, 0)): v += [(r * math.sin(q), r * math.cos(q), h if top else 0) for q, h in zip(t, hh)]
        f = [(k * n + i, k * n + (i + 1) % n, ((k + 1) % 4) * n + (i + 1) % n, ((k + 1) % 4) * n + i) for k in range(4) for i in range(n)]; c = mesh(v, f, g); bevel(c, .02, 3); jew = [c, torus(g, .84, .07, (0, 0, .03))]
        for i in range(7): q = 2 * np.pi * i / 7; jew += [ball(mat(['#ff2f55', '#25c8ff'][i % 2], .06, 0, 1), .09, (.9 * math.sin(q + np.pi), .9 * math.cos(q + np.pi), .26), (1, 1, 1.25)), ball(g, .085, (.91 * math.sin(q), .91 * math.cos(q), .8))]
        ob.append(group(jew, (0, 0, .98), (R(-5), R(6), 0)))
    if robot and kind != 'antenna':
        m = {'volta': sec, 'omega': sec, 'inferno': g, 'slots': sec}[kind]; ob += pair(lambda s: [cyl(chrome() if kind != 'inferno' else dark(), .42, .16, (s * 1.25, .12, -.02), (0, R(90), 0), .05), cyl(m, .31, .28, (s * 1.27, .12, -.02), (0, R(90), 0), .07)])
        ob.append(sdf(mat('#1a1e33', .3, .6, .4), lambda p: smax(S(p) - .03, smax(smax(p[2] + .7, p[1] + .1, .03), np.abs(p[0]) - .55, .06), .03), lo, hi, 190))
        ob += [box(mat(e, .2, emit=.7), (.1, .05, .15), (x, -1.0, -.8), r=.02) for x in (-.3, -.1, .1, .3)]
    if kind == 'volta':
        bolt = [(.12, .62), (-.34, -.08), (-.04, -.08), (-.14, -.62), (.34, .1), (.04, .1)]; ob.append(plate(mat('#5ff2ff', .15, emit=1.3), round_poly([(x * .55, y * .55) for x, y in bolt], .02), .06, .025, (R(62), 0, 0), (0, -.93, .78)))
        ob += pair(lambda s: [plate(sec, round_poly([(s * .0, 0), (s * .3, 0), (s * .62, .95), (s * .42, .95)][::s], .08), .2, .07, loc=(s * .7, .15, .75)), ball(mat('#5ff2ff', .15, emit=1.3), .1, (s * 1.24, .15, 1.72))])
    if kind == 'omega':
        ob += pair(lambda s: tube(sec, [(s * .75, .1, .85, 1.5), (s * 1.28, .15, 1.15, 1.15), (s * 1.3, .05, 1.85, .05)], .17)); ob.append(plate(sec, round_poly([(-.16, -.2), (.16, -.2), (.1, .55), (0, .7), (-.1, .55)], .05), .12, .07, (R(58), 0, 0), (0, -.72, .95)))
        ob += pair(lambda s: plate(mat('#aab4d6', .2, .9, .4), round_poly([(s * .12, 0), (s * .98, .22), (s * 1.0, .4), (s * .1, .17)][::s], .04), .1, .05, loc=(0, -1.02, .5)))
    if kind == 'inferno': ob += pair(lambda s: plate(g, round_poly([(s * .08, 0), (s * .98, .26), (s * 1.06, .5), (s * .06, .18)][::s], .04), .1, .05, loc=(0, -1.02, .48)))
    return ob, mat(e, .3, emit=1.5), vz, kind
def eyes(m, mood, vz, kind, robot):
    y = -1.13 if not robot else -1.08; o = []; ang = kind in ('omega', 'inferno', 'shark', 'ninja', 'flame', 'dragon')
    for s in (1, -1):
        c = (s * .42, y, vz + .02)
        if mood == 'happy': o.append(tube(m, [(c[0] - .2, y + .03, c[2] - .1), (c[0], y, c[2] + .13), (c[0] + .2, y + .03, c[2] - .1)], .062))
        elif mood == 'sad': o.append(tube(m, [(c[0] - s * .2, y, c[2] + .1), (c[0], y, c[2] + .02), (c[0] + s * .2, y + .03, c[2] - .12)], .062))
        elif ang: o.append(plate(m, round_poly([(c[0] - s * .26, c[2] - .03), (c[0] + s * .24, c[2] + .2), (c[0] + s * .2, c[2] - .13), (c[0] - s * .16, c[2] - .16)][::s], .05), .03, .02, loc=(0, y, 0)))
        else: o.append(plate(m, round_poly([(c[0] + a, c[2] + b) for a, b in ((-.115, -.19), (.115, -.19), (.115, .19), (-.115, .19))], .11), .03, .02, loc=(0, y, 0)))
    return o
SIZE = int(os.environ.get('SIZE', 360)); SPP = int(os.environ.get('SPP', 64)); MOODS = os.environ.get('MOODS', 'normal,happy,sad').split(',')
if __name__ == '__main__':
    out = sys.argv[1]
    for n in sys.argv[2:] or CAST:
        turn = {'medium': 16, 'hard': 16, 'extreme': 16, 'easy': 16}.get(n, -16); reset(SIZE, SPP, cam=(0, -9, 1.0), look=(0, 0, .22), lens=68); ob, m, vz, kind = build(n); root = group(ob, (0, 0, 0), (0, 0, R(turn)), .92)
        for mood in MOODS:
            e = eyes(m, mood, vz, kind, CAST[n][0] == 'box')
            for o in e: o.parent = root
            root.rotation_euler = (R(9 if mood == 'sad' else -4 if mood == 'happy' else 0), R((5 if mood == 'happy' else 0) * (1 if turn < 0 else -1)), R(turn)); render(f'{out}/{n}-{mood}.png')
            for o in e: bpy.data.objects.remove(o)
        print('fertig', n, flush=True)
