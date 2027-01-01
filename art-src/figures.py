# Figuren mit beweglichen Ebenen: python figures.py zielordner [namen...]
# Je Figur entstehen koerper, kopf-<stimmung>, augen-<stimmung>. Die Webseite bewegt die Ebenen einzeln (Blinzeln, Kopfbewegung).
import sys; sys.path.insert(0, __file__.rsplit('/', 1)[0] if '/' in __file__ else '.')
from studio import *
R = math.radians; X = lambda p: (np.abs(p[0]), p[1], p[2])
LO, HI = (-1.7, -1.6, -1.6), (1.7, 1.5, 1.8); RES = int(os.environ.get('RES', 230))
SIZE = int(os.environ.get('SIZE', 480)); SPP = int(os.environ.get('SPP', 64)); MOODS = os.environ.get('MOODS', 'normal,happy,sad').split(',')
def groove(d, S, *gs, w=.016, t=.045):  # Fugen in die Oberfläche schneiden
    for g in gs: d = np.maximum(d, -np.maximum(np.abs(g) - w, -S - t))
    return d
def layer(S, off, th, region, k=.025): return smax(np.abs(S - off) - th, region, k)  # Panzerplatte über der Grundform
def mirror(f): return [o for s in (1, -1) for r in [f(s)] for o in (r if isinstance(r, list) else [r])]
def sh(m, f, res=None, lo=LO, hi=HI, relax=1): return sdf(m, f, lo, hi, res or RES, relax)

# ---------- Gesicht: leuchtende Augen und Mund hinter Glas ----------
def eye_shape(style, mood, s):
    if mood == 'happy': t = np.linspace(R(200), R(-20), 22); o = [(.25 * math.cos(a), .2 * math.sin(a) - .05) for a in t]; i = [(.14 * math.cos(a), .085 * math.sin(a) - .05) for a in t[::-1]]; p = o + i
    elif style == 'freund': p = [(.17 * math.copysign(abs(math.cos(a)) ** .62, math.cos(a)), .235 * math.copysign(abs(math.sin(a)) ** .62, math.sin(a))) for a in np.linspace(0, 2 * np.pi, 48, endpoint=False)]
    elif style == 'wild': p = round_poly([(-.27, -.02), (.25, .2), (.27, .05), (.16, -.14), (-.08, -.16)], .07)
    else: p = round_poly([(-.3, -.05), (.05, .1), (.33, .24), (.24, -.02), (.06, -.15), (-.14, -.14)], .05)   # koenig
    if mood == 'sad': c = .07; p = [(x, min(y, c - x * .42)) for x, y in p] if style == 'freund' else [(x, min(y, .05 - x * .5) * .9 - .02) for x, y in p]
    return [(s * x, y) for x, y in p][::s]
def eyes(col, core, style, mood, y, z, gap):
    ob = []
    for s in (1, -1):
        p = np.array(eye_shape(style, mood, s)); c = p.mean(0); loc = (s * gap, y, z); rot = (R(90), 0, R(s * 9))
        ob.append(plate(neon(col, 2.4), [tuple(q) for q in p], .03, 0, rot, loc))
        if style == 'freund' and mood != 'happy': ob.append(plate(neon(core, 2.4), [tuple(c + (q - c) * (.5, .58)) for q in p], (.03), 0, rot, (loc[0], y - .02, z)))
        if style == 'freund' and mood != 'happy': ob.append(ball(neon('#ffffff', 7), .032, (loc[0] + .055, y - .05, z + (.1 if mood == 'normal' else -.02)), (1, .5, 1)))
        if style != 'freund' and mood == 'normal':
            ob.append(plate(neon(core, 3), [tuple(c + (q - c) * (.5, .5)) for q in p], .03, 0, rot, (loc[0], y - .02, z))); ob.append(plate(mat('#050509', .2), round_poly([(-.022, -.11), (.022, -.11), (.03, .12), (-.016, .12)], .015), .02, .006, rot, (loc[0], y - .045, z)))
    return ob
def mouth(col, style, mood, y, z):
    w = .2 if style == 'freund' else .26; c = {'normal': .05 if style == 'freund' else 0, 'happy': .13, 'sad': -.09}[mood]; xs = np.linspace(-w, w, 9); m = neon(col, 3.2)
    if style == 'freund' and mood == 'happy': t = np.linspace(R(180), R(360), 20); return [plate(m, round_poly([(.19 * math.cos(a), .16 * math.sin(a) + .05) for a in t], .02), .02, .01, loc=(0, y, z))]
    if style == 'freund': return [tube(m, [(x, y + .1 * x * x, z + c * ((x / w) ** 2 - .5)) for x in xs], .024)]
    return [box(m, (.034, .03, .07 + .03 * (i % 2)), (x, y + .1 * x * x, z + c * ((x / w) ** 2 - .5)), r=.008) for i, x in enumerate(xs)]   # Zackenreihe

# ---------- Rumpf ----------
def bust(main, trim, dark_, glow, pads='rund', emblem=None):
    ob = []; top = -1.52
    for i in range(3): ob.append(torus(steel(), .5 - .02 * i, .07, (0, .12, -1.02 - .13 * i)))
    ob.append(cyl(gun(), .44, .6, (0, .12, -1.2), b=.02)); T = lambda p: smin(ell(p, (0, .15, -2.0), (1.06, .74, .62)), rbox(p, (0, .15, -2.05), (.8, .6, .4), .3), .2); lo, hi = (-1.5, -1.1, -2.9), (1.5, 1.2, -1.2)
    ob.append(sh(dark_, lambda p: smax(T(p) + .03, -2.5 - p[2], .1), 190, lo, hi))
    def chest(p): t = T(p); return groove(smax(layer(t, .02, .05, smax(smax(-.07 - p[1], -2.36 - p[2], .03) * 0 + p[1] - .25, smax(np.abs(p[0]) - .86, -2.34 - p[2], .03), .03)), .3 - np.sqrt(p[0] ** 2 + (p[2] + 1.98) ** 2), .03), t, p[0] * 1.0, np.abs(p[0]) - .5 - .3 * (p[2] + 2))
    ob.append(sh(main, chest, 240, lo, hi)); yc = -.66
    ob += [cyl(dark_, .29, .16, (0, -.52, -1.98), (R(80), 0, 0), .03), torus(trim, .27, .035, (0, yc + .05, -1.96), (R(80), 0, 0)), torus(glow, .2, .022, (0, yc, -1.965), (R(80), 0, 0))]
    if not emblem: ob.append(ball(glow, .1, (0, yc + .03, -1.965), (1, .5, 1)))
    if emblem: ob.append(plate(glow, [(x * .17, y * .17) for x, y in emblem], .03, .01, (R(80), 0, 0), (0, yc - .02, -1.965)))
    ob.append(torus(trim, .62, .06, (0, .12, -1.5)))
    for s in (1, -1):
        c = (s * 1.2, .15, -1.88); ob.append(ball(steel(), .3, (s * 1.1, .15, -1.98)))
        if pads == 'rund':
            P_ = lambda p: ell(p, c, (.44, .48, .42)); ob.append(sh(main, lambda p: groove(smax(P_(p), -2.05 - p[2], .05), P_(p), p[2] + 1.86), 150, (s * 1.2 - .7, -.6, -2.5), (s * 1.2 + .7, .9, -1.2))); ob.append(torus(trim, .42, .03, (s * 1.2, .15, -2.03)))
        else:
            k = 1.0 if pads == 'spitz' else 1.1
            for j, (dz, q) in enumerate(((0, 1), (-.22, .86))):
                f = lambda p: smax(ell(p, (s * 1.16, .15, -2.1 + dz), (.52 * q * k, .56 * q, .5 * q)), (-2.12 + dz + .32 * (np.abs(p[0]) - 1.16)) - p[2], .03); ob.append(sh(main if j == 0 else dark_, f, 140, (s * 1.2 - .8, -.7, -2.8), (s * 1.2 + .8, .9, -1.2)))
            a = (s * 1.25, .12, -1.66); ob.append(tube(trim, [(*a, 1.4), (s * 1.45, .12, -1.42, 1), (s * 1.58, .1, -1.05, .03)], .1)); ob.append(tube(trim, [(s * 1.5, .1, -1.85, 1.2), (s * 1.7, .1, -1.7, .8), (s * 1.84, .1, -1.42, .03)], .08))
            ob.append(torus(trim, .5 * k, .025, (s * 1.16, .15, -2.1), (0, s * R(-18), 0)))
    return ob
def ears(m, trim, glow, x=1.2, z=-.02, r=.36):
    return mirror(lambda s: [cyl(steel(), r, .14, (s * x, .12, z), (0, R(90), 0), .04), cyl(m, r * .86, .2, (s * (x + .05), .12, z), (0, R(90), 0), .05), torus(trim, r * .84, .028, (s * (x + .15), .12, z), (0, R(90), 0)), torus(glow, r * .52, .024, (s * (x + .155), .12, z), (0, R(90), 0)), cyl(chrome(), r * .26, .06, (s * (x + .17), .12, z), (0, R(90), 0), .02)])
def visor(S, main, vis, rim):  # Kopfschale mit Glasgesicht und Einfassung; vis(p) < 0 innerhalb des Ausschnitts
    front = lambda p, d: smax(d, p[1] + .1, .02)
    return [sh(main, lambda p: smax(groove(S(p), S(p), *main_grooves(p)), -front(p, vis(p)), .04)), sh(dark(), lambda p: smax(S(p) + .085, front(p, vis(p) - .05), .03), 180), sh(rim, lambda p: np.where(p[1] < -.15, layer(S(p), .0, .045, np.abs(vis(p) + .005) - .035), 1))]
main_grooves = lambda p: ()
BOLT = [(.12, 1), (-.62, -.12), (-.08, -.12), (-.25, -1), (.62, .18), (.08, .18)]

# ---------- Die drei Gegner ----------
def medium():   # Volta: freundlich, Silber und Blau
    global main_grooves; main_grooves = lambda p: (p[2] - .62, np.abs(p[0]) - .74, np.where(p[1] > 0, p[2] + .3, 1)); A = paint('#1463ff', .2); W = brushed(mat('#eaf0fb', .2, .78, .8), 10, .1); g = gold(); N = neon('#12a8ff', 3)
    S = lambda p: smin(rbox(p, (0, 0, -.02), (1.16, 1.0, .92), .58), ell(p, (0, .02, .16), (1.2, 1.06, 1.06)), .2); vis = lambda p: rbox((p[0], 0 * p[1], p[2]), (0, 0, -.06), (.94, 1, .54), .42); H = visor(S, W, vis, A)
    H.append(sh(A, lambda p: layer(S(p), .05, .045, smax(np.abs(p[0]) - .3 + .1 * np.clip(-p[1], 0, 1), .6 - p[2], .03)))); H.append(sh(g, lambda p: layer(S(p), .05, .025, smax(np.abs(np.abs(p[0]) - .36 + .1 * np.clip(-p[1], 0, 1)) - .02, .6 - p[2], .01))))
    H.append(sh(A, lambda p: layer(S(p), .03, .05, smax(smax(.55 - np.abs(p[0]) - .25 * (p[2] + .9), p[2] + .68, .03), p[1] - .2, .03))))
    H.append(sh(gun(), lambda p: layer(S(p), .0, .05, smax(np.abs(p[0]) - .36, np.abs(p[2] + .82) - .08, .03)))); H += ears(A, g, N)
    H += mirror(lambda s: [plate(A, round_poly([(0, 0), (s * .34, 0), (s * .5, .62), (s * .3, 1.0), (s * .2, .98)][::s], .08), .16, .05, loc=(s * 1.13, .16, .3)), plate(N, round_poly([(s * .2, .3), (s * .27, .3), (s * .35, .72), (s * .29, .8)][::s], .02), .24, .02, loc=(s * 1.13, .12, .3)), ball(g, .05, (s * .62, -.72, .76))])
    H.append(plate(N, [(x * .16, y * .2) for x, y in BOLT], .05, .015, (R(50), 0, 0), (0, -.72, .9))); return H, bust(W, A, gun(), N, 'rund', BOLT), dict(col='#0aa0ff', core='#7fe6ff', style='freund', y=-1.02, z=.02, gap=.4), (-1.0, -.37)
def hard():     # Omega: kantig, dunkles Metall, rotes Licht
    global main_grooves; main_grooves = lambda p: (np.abs(p[0]) - .42 - .2 * p[2], np.where(p[1] > -.2, p[2] - .2, 1)); G = brushed(mat('#7c879f', .25, 1, .2), 10, .14); D = gun(); N = neon('#ff0d1c', 3); rd = paint('#c20d1f', .2); ch = steel()
    def S(p): x, y, z = X(p); d = rbox((x, y, z), (0, 0, 0), (1.14, 1.02, .98), .2); d = smax(d, (x * .82 + z * .57) - 1.16, .05); d = smax(d, (x * .8 - z * .6) - 1.08, .05); d = smax(d, (-y * .86 + z * .5) - 1.06, .05); d = smax(d, (-y * .84 - z * .54) - 1.08, .05); return smax(d, (x * .6 - y * .8) - 1.16, .05)
    vis = lambda p: smax(smax(np.abs(p[0]) - .9, p[2] - (.1 + .36 * np.abs(p[0])), .05), -.34 + .02 - p[2] + .1 * np.abs(p[0]), .05); H = visor(S, G, vis, rd)
    H.append(sh(D, lambda p: layer(S(p), .07, .055, smax(smax(.16 + .36 * np.abs(p[0]) - p[2], p[2] - (.42 + .3 * np.abs(p[0])), .03), p[1] + .35, .03))))       # Brauenpanzer
    H.append(sh(D, lambda p: groove(layer(S(p), .05, .06, smax(smax(p[2] + .44 - .2 * np.abs(p[0]), np.abs(p[0]) - .74, .04), p[1] + .2, .04)), S(p) - .05, *[np.abs(p[0]) - c for c in (.14, .34, .54)], t=.0, w=.02)))  # Kiefer
    H += [box(N, (.045, .05, .2), (x, -.96 + .1 * abs(x), -.66), r=.012) for x in (-.44, -.24, 0, .24, .44)]
    H.append(plate(rd, round_poly([(-.9, .55), (-.55, 1.0), (.35, 1.5), (.95, 1.28), (.6, .9), (.8, .5)], .08), .12, .05, (R(90), 0, R(90)), (0, .05, 0))); H.append(plate(N, [(-.66, .96), (-.58, 1.02), (.3, 1.5), (.34, 1.42)], .17, .012, (R(90), 0, R(90)), (0, .02, .02)))
    H += ears(D, rd, N, 1.1, -.1, .38); H += mirror(lambda s: [tube(G, [(s * .95, .1, .5, 1.5), (s * 1.42, .18, .72, 1.15), (s * 1.62, .28, 1.2, .75), (s * 1.5, .34, 1.72, .03)], .16), torus(N, .19, .03, (s * 1.34, .16, .67), (0, R(s * 62), 0)), plate(ch, round_poly([(s * .0, .0), (s * .3, .1), (s * .42, -.5), (s * .12, -.72)][::s], .05), .07, .04, loc=(s * .78, -.62, -.18))])
    return H, bust(G, rd, D, N, 'spitz', [(0, 1), (-.9, -.6), (.9, -.6)]), dict(col='#ff0a18', core='#ff6a4a', style='wild', y=-.98, z=.02, gap=.44), None
def extreme():  # Inferno: schwarz und gold, glühender Kern
    global main_grooves; main_grooves = lambda p: (np.abs(p[0]) - .6 + .15 * p[2],); B = black(); g = gold(); N = neon('#ff6a00', 3); dg = darkgold()
    def S(p): q = X(p); d = smin(ell(q, (0, .03, .18), (1.16, 1.06, 1.06)), rbox(q, (0, 0, -.25), (1.0, .96, .74), .4), .25); return smax(d, (q[0] * .78 - q[2] * .62) - 1.06, .12)
    vis = lambda p: smax(smax(np.abs(p[0]) - .92, p[2] - (.14 + .34 * np.abs(p[0]) ** 1.3), .08), -.36 + .22 * np.abs(p[0]) - p[2], .08); H = visor(S, B, vis, g)
    H.append(sh(g, lambda p: layer(S(p), .07, .05, smax(smax(.19 + .34 * np.abs(p[0]) ** 1.3 - p[2], p[2] - (.34 + .42 * np.abs(p[0]) ** 1.2), .03), p[1] + .25, .03))))   # goldene Brauen
    H.append(sh(g, lambda p: layer(S(p), .04, .045, smax(smax(np.abs(p[0]) - .13 - .1 * np.clip(p[2] - .3, 0, 1), .36 - p[2], .03), p[1] - .9, .03))))                       # Mittelsteg
    H.append(sh(B, lambda p: layer(S(p), .05, .06, smax(smax(p[2] + .48 - .28 * np.abs(p[0]), np.abs(p[0]) - .78, .04), p[1] + .1, .04)))); H.append(sh(g, lambda p: layer(S(p), .1, .025, smax(np.abs(p[2] + .53 - .28 * np.abs(p[0])) - .03, smax(np.abs(p[0]) - .76, p[1] + .15, .02), .01))))
    H += [plate(g, round_poly([(x - .05, 0), (x + .05, 0), (x, -.2 - .06 * (abs(x) < .2))], .01), .03, .02, loc=(0, -1.04 + .12 * x * x, -.56 + .2 * abs(x))) for x in (-.42, -.22, 0, .22, .42)]
    for k, (x, h, t) in enumerate(((0, 1.25, 0), (.42, 1.02, 15), (-.42, 1.02, -15), (.8, .78, 32), (-.8, .78, -32))):   # Flammenkrone
        fl = lambda u, q=1: [(q * a, b) for a, b in ((-.19, 0), (-.25, .28), (-.12, .6), (-.15, .78), (.03, 1.0), (.03, .74), (.2, .42), (.17, 0))]; zz = .98 - .3 * abs(x) ** 1.6; kw = dict(rot=(R(90), R(t), 0))
        sc = lambda f, q: [(a * q * (1 if x >= 0 else -1), b * q * h) for a, b in f][::(1 if x >= 0 else -1)]
        H += [plate(g, round_poly(sc(fl(0), 1), .05), .09, .045, loc=(x, -.12 + .1 * abs(x), zz), **kw), plate(N, round_poly([(a, b + .1) for a, b in sc(fl(0), .6)], .03), .15, .03, loc=(x, -.12 + .1 * abs(x), zz), **kw)]
    H.append(ball(mat('#ff5a0a', .08, 0, 1, emit=.6), .11, (0, -1.02, .5), (1, .6, 1.3))); H.append(torus(g, .13, .03, (0, -1.0, .5), (R(80), 0, 0)))
    H += ears(B, g, N, 1.1, -.05, .4); H += mirror(lambda s: [plate(g, round_poly([(s * .0, -.1), (s * .55, .5), (s * .62, 1.05), (s * .2, .55), (s * -.05, .3)][::s], .06), .1, .05, loc=(s * 1.14, .2, .0)), plate(B, round_poly([(s * .0, -.3), (s * .6, -.05), (s * .78, .4), (s * .3, .15)][::s], .06), .1, .05, loc=(s * 1.14, .3, .0))])
    return H, bust(B, g, dg, N, 'krone', [(0, 1), (-.6, .1), (-.55, -.7), (0, -1), (.55, -.7), (.6, .1)]), dict(col='#ff7a00', core='#ffd23a', style='koenig', y=-1.0, z=.03, gap=.43), None
BOTS = {'medium': medium, 'hard': hard, 'extreme': extreme}

def shoot(name, out):
    bot = name in BOTS
    if bot: reset(SIZE, SPP, cam=(0, -10, .7), look=(0, 0, -.28), lens=67); head, body, e, m = BOTS[name]()
    else:
        import cast; reset(SIZE, SPP, cam=(0, -10, .7), look=(0, 0, -.28 if name != 'hoppel' else 0), lens=67 if name != 'hoppel' else 58); head, body, e, m = cast.character(name)
    bpy.context.scene.view_settings.exposure = .6
    turn = 17 if bot else -17; rb = group(body, (0, 0, 0), (0, 0, R(turn * .7))); rh = group(head, (0, 0, .0), (0, 0, 0)); sc = bpy.context.scene
    def show(obs, on):
        for o in obs: o.hide_render = not on
    render_ = lambda f, spp: (setattr(sc.cycles, 'samples', spp), render(f'{out}/{name}-{f}.png'))
    show(head, False); render_('koerper', SPP)
    for mood in MOODS:
        rh.rotation_euler = {'normal': (R(0), 0, R(turn)), 'happy': (R(-7), R(5 if bot else -5), R(turn * .8)), 'sad': (R(13), R(-4 if bot else 4), R(turn * 1.15))}[mood]; rh.location = (0, -.05 if mood == 'sad' else 0, -.1 if mood == 'sad' else .03 if mood == 'happy' else 0)
        mo = mouth(e['col'], e['style'], mood, *m) if m else []
        for o in mo: o.parent = rh
        show(body, False); show(head + mo, True); render_('kopf-' + mood, SPP)
        ey = eyes(mood=mood, **e)
        for o in ey: o.parent = rh
        show(head + mo, False); render_('augen-' + mood, 16)
        for o in ey + mo: bpy.data.objects.remove(o)
if __name__ == '__main__':
    import glob
    for n in sys.argv[2:]: shoot(n, sys.argv[1]); print('fertig', n, flush=True)
