# Symbole für Menü und Ergebnisse: python symbols.py zielordner [namen...]
import sys; sys.path.insert(0, __file__.rsplit('/', 1)[0] if '/' in __file__ else '.')
from studio import *
R = math.radians; SIZE = int(os.environ.get('SIZE', 320)); SPP = int(os.environ.get('SPP', 64))
def start(z=1.2): reset(SIZE, SPP, cam=(0, -9, z), lens=66)
star = lambda r, q=.48: [(k * math.sin(R(36 * i)), k * math.cos(R(36 * i))) for i in range(10) for k in [r if i % 2 == 0 else r * q]]
def bolt():
    start(); p = [(.3, 1.9), (-1.05, -.2), (-.12, -.2), (-.42, -1.9), (1.05, .42), (.14, .42), (.72, 1.9)]
    group([plate(mat('#ffcd24', .16, .1, 1, emit=.16), round_poly(p, .1), .42, .14)], rot=(R(-4), 0, R(-24)))
def trophy():
    start(1.6); g = gold(); lathe(g, [(0, -.55), (.14, -.5), (.34, -.3), (.78, .1), (.98, .7), (1.06, 1.45), (1.1, 1.52), (1.02, 1.55), (.94, 1.45), (.86, .75), (.6, .2), (0, .0)])
    lathe(g, [(0, -1.25), (.5, -1.25), (.42, -1.12), (.16, -1.0), (.13, -.75), (.24, -.62), (.13, -.5), (0, -.5)]); m = mat('#1c2a66', .16, 0, 1); cyl(m, .78, .5, (0, 0, -1.5), b=.08, r2=.66); plate(g, round_poly([(-.28, -.12), (.28, -.12), (.28, .12), (-.28, .12)], .05), .06, .03, loc=(0, -.74, -1.5))
    for s in (1, -1): tube(g, [(s * 1.0, 0, 1.2), (s * 1.5, 0, 1.25), (s * 1.55, 0, .7), (s * .8, 0, .1)], .09)
    plate(mat('#ffffff', .2, 0, 1), round_poly(star(.42), .04), .1, .05, (R(80), 0, 0), (0, -1.0, .85))
def gear():
    start(); p = []
    for i in range(8):
        for d, r in ((-15, 1.28), (-10, 1.75), (10, 1.75), (15, 1.28)): t = R(45 * i + d); p.append((r * math.sin(t), r * math.cos(t)))
    group([plate(mat('#8e9cc4', .22, .7, .6), round_poly(p, .12), .5, .1), torus(chrome(), .92, .1, (0, -.34, 0), (R(90), 0, 0)), cyl(mat('#1f62ff', .12, 0, 1), .62, .3, (0, -.3, 0), (R(90), 0, 0), .1), cyl(chrome(), .24, .3, (0, -.4, 0), (R(90), 0, 0), .06)], rot=(0, 0, R(-28)))
def tiles():
    start(); group([box(mat(c, .16, 0, 1), (1.45, .6, 1.45), (x * .84, 0, z * .84), r=.24, seg=10) for c, x, z in (('#1f62ff', -1, 1), ('#ff3348', 1, 1), ('#ffd02e', -1, -1), ('#1fb866', 1, -1))], rot=(R(-6), 0, R(-26)))
def person(a, loc, s, y=0):
    m = mat(a, .18, 0, 1); return group([ball(m, .68, (0, 0, .95)), sdf(m, lambda p: smax(ell(p, (0, 0, -1.3), (1.3, .85, 1.5)), -1.25 - p[2], .18), (-1.5, -1, -1.5), (1.5, 1, .5), 130)], loc, (0, 0, R(y)), s)
def user(): start(); person('#1f62ff', (0, 0, .0), 1.1)
def friends(): start(); person('#ff3348', (.72, .9, .2), .92); person('#1f62ff', (-.5, -.3, -.12), .98)
def medal():
    start(); ob = [plate(mat(c, .3, 0, .6), round_poly([(s * .1, .4), (s * .95, .4), (s * 1.25, 2.0), (s * .45, 2.0)][::s], .05), .1, .05, loc=(0, .12 + .05 * s, 0)) for s, c in ((1, '#1f62ff'), (-1, '#ff3348'))]; g = gold()
    group(ob + [cyl(g, 1.25, .36, (0, 0, -.5), (R(90), 0, 0), .1), torus(g, 1.08, .09, (0, -.2, -.5), (R(90), 0, 0)), plate(mat('#fff3cf', .2, 0, 1), round_poly(star(.72), .06), .2, .06, loc=(0, -.2, -.52))], rot=(0, 0, R(-20)))
def check():
    start(); group([cyl(mat('#1fb866', .16, 0, 1), 1.75, .5, (0, 0, 0), (R(90), 0, 0), .2), plate(mat('#ffffff', .2, 0, 1), round_poly([(-.98, .02), (-.66, .34), (-.25, -.08), (.7, .86), (1.02, .54), (-.25, -.74)], .1), .2, .06, loc=(0, -.28, 0))], rot=(0, 0, R(-20)))
if __name__ == '__main__':
    for n in sys.argv[2:] or ['bolt', 'trophy', 'gear', 'tiles', 'user', 'friends', 'medal', 'check']: globals()[n](); render(f'{sys.argv[1]}/{n}.png'); print('fertig', n, flush=True)
