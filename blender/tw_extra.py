# V8.0 batch 4: smaller places and things for the road round the island.
def _arch_wall(k, x0, x1, u0, H, W, r, c, n=16, o=0, top=True):
    """A brick wall with one round opening between x0 and x1, W thick."""
    m = (x0 + x1) / 2; P = [(m - r * math.cos(PI * i / n), u0 + H - r * 1.35 + r * math.sin(PI * i / n)) for i in range(n + 1)]
    for s in (-1, 1): quadstrip(k, [[(p[0], p[1], o + s * W / 2) for p in P], [(x0 + (x1 - x0) * i / n, u0 + H, o + s * W / 2) for i in range(n + 1)]], c, flip=s < 0)
    quadstrip(k, [[(p[0], p[1], o + s * W / 2) for p in P] for s in (-1, 1)], '#8a4432', flip=False)
    for a, b in ((x0, m - r), (m + r, x1)): k.box((a + b) / 2, u0 + (H - r * 1.35) / 2, o, b - a, H - r * 1.35, W, c, bevel=0, seg=0)
def brokenbridge():
    """Row of tall brick arches from the old mountain line; the middle fell and was never rebuilt."""
    k = Kit(); c = '#a5533c'
    for i, (x, h) in enumerate([(-30, 19), (-20, 19), (-10, 17), (12, 15), (22, 18), (32, 18)]):
        _arch_wall(k, x - 5, x + 5, 0, h, 4.4, 3.4, c); bx(k, x, h, 0, 10.05 if i not in (2, 3) else 6, .8, 4.9, '#c7b49a')
        for s in (-1, 1): bx(k, x + s * 5, 0, 0, 2.6, h * .72, 5.4, '#99503b', b=.08); bx(k, x + s * 5, 0, 0, 3.4, 1.4, 6.2, '#b9b0a0', b=.08)
    rnd = __import__('random').Random(4)
    for i in range(26): k.box(rnd.uniform(-5, 8), rnd.uniform(.1, 1.2), rnd.uniform(-4, 4), rnd.uniform(.5, 1.8), rnd.uniform(.4, 1.0), rnd.uniform(.5, 1.5), rnd.choice([c, '#8a4432', '#b8684f']), bevel=.05, seg=1, rot=(rnd.random(), rnd.random() * 3, rnd.random()))
    for i in range(16): k.blob(rnd.choice([rnd.uniform(-35, -15), rnd.uniform(17, 37)]), rnd.uniform(17.6, 19), rnd.choice([-2.3, 2.3]), 1.1, .7, .6, '#5f7f4c', 'matte', 1)
    return k.object('brokenbridge', 34)
def roundhouse():
    """Fan of engine sheds round a turntable."""
    k = Kit(); R0, R1 = 15, 32; n = 12; A = [math.radians(200 + i * (140 / n)) for i in range(n + 1)]
    P = lambda r, a, u: (math.cos(a) * r, u, -math.sin(a) * r * -1)
    quadstrip(k, [[P(R0 - 1, a, 7.0), P((R0 + R1) / 2, a, 8.6), P(R1 + .8, a, 6.4)] for a in A], '#6d7a78', flip=False); quadstrip(k, [[P(R0 - 1, a, 6.8), P((R0 + R1) / 2, a, 8.4), P(R1 + .8, a, 6.2)] for a in A], '#4c5553', flip=True)
    quadstrip(k, [[P(R1, a, 0), P(R1, a, 6.4)] for a in A], '#c9bfa8', flip=True); quadstrip(k, [[P(R1 - .3, a, 0), P(R1 - .3, a, 6.4)] for a in A], '#a79e8a', flip=False)
    for i, a in enumerate(A): p = P(R0, a, 0); bx(k, p[0], 0, p[2], .7, 6.9, .7, '#8f8a7d'); (i in (0, n)) and quadstrip(k, [[P(R0, a, 0), P(R0, a, 7)], [P(R1, a, 0), P(R1, a, 6.4)]], '#c9bfa8', flip=i == 0); (i in (0, n)) and quadstrip(k, [[P(R0, a, 0), P(R0, a, 7)], [P(R1, a, 0), P(R1, a, 6.4)]], '#c9bfa8', flip=i != 0)
    for i in range(n):
        a = (A[i] + A[i + 1]) / 2
        for s in (-.7, .7): q = [P(r, a, .06) for r in (7.5, R1 - 1)]; dx, dz = -math.sin(a) * s, math.cos(a) * s; k.tube([(q[0][0] + dx, .08, q[0][2] + dz), (q[1][0] + dx, .08, q[1][2] + dz)], .07, '#8a8f90', 'metal', 4)
        if i % 3 == 1: p = P(24, a, 0); y = math.atan2(p[0], p[2]); k.box(p[0], 1.9, p[2], 2.7, 2.6, 9, ('#d9772f', '#23282b', '#3f6f9d', '#8c3b2c')[i // 3], 'paint' if 0 else 'matte', bevel=.12, seg=2, rot=(0, y, 0)); k.box(p[0], 3.4, p[2], 2.3, .7, 7.4, '#d8d1c0', bevel=.1, seg=1, rot=(0, y, 0))
    k.lathe([(8, .0), (8, .35), (7.4, .35), (7.4, .05), (0, .05)], seg=36, color='#8f8a7d'); k.box(0, .3, 0, 14.4, .35, 3.2, '#6b4a33', bevel=.04, seg=1); [k.box(0, .52, s * .7, 14.4, .12, .12, '#8a8f90', 'metal', bevel=0, seg=0) for s in (-1, 1)]; bx(k, 5, .4, 1.9, 1.8, 2.4, 1.2, '#4f7f5c', b=.05)
    return k.object('roundhouse', 34)
def tropic():
    """Marker on the Tropic of Cancer: a slim gate with a ring held over the line."""
    k = Kit(); bx(k, 0, 0, 0, 16, .5, 16, STOD, b=.05); bx(k, 0, .5, 0, 11, .4, 11, STO, b=.05); [k.tube([(s * 3.4, .9, 0), (s * 2.4, 9, 0), (s * .9, 15, 0)], lambda v: .75 - .3 * v, '#efe9da', 'matte', 8) for s in (-1, 1)]
    k.tube([(math.cos(t) * 3.1, 17.4 + math.sin(t) * 3.1, 0) for t in np.linspace(0, 2 * PI, 33)[:-1]], .28, '#c9a24a', 'metal', 8, closed=True); k.tube([(0, 17.4 + math.sin(t) * 2.7, math.cos(t) * 2.7) for t in np.linspace(0, 2 * PI, 33)[:-1]], .2, '#c9a24a', 'metal', 8, closed=True); k.blob(0, 17.4, 0, .9, .9, .9, '#d8453a', 'matte', 2); k.box(0, .96, 0, .4, .06, 15, '#d8453a', bevel=0, seg=0); return k.object('tropic', 34)
def centerstone():
    k = Kit(); bx(k, 0, 0, 0, 12, .4, 9, STOD, b=.05); [bx(k, 0, .4 + i * .35, 0, 7 - i * 1.6, .35, 5 - i * 1.2, STO, b=.04) for i in range(3)]; k.box(0, 4.6, 0, 2.0, 6.4, .8, '#7e8a86', bevel=.12, seg=2, taper=.88); k.box(0, 4.8, .42, 1.3, 5.0, .06, '#e9dfc4', bevel=.02, seg=1); [k.blob(s * 4.4, .9, 2.4, 1.1, .7, .9, '#5f7f4c', 'matte', 2) for s in (-1, 1)]; return k.object('centerstone', 34)
def summitsign():
    k = Kit(); rnd = __import__('random').Random(9)
    for i in range(16): a = i / 16 * 2 * PI; k.blob(math.cos(a) * rnd.uniform(2, 5), .3, math.sin(a) * rnd.uniform(1.4, 3.4), rnd.uniform(.7, 1.6), rnd.uniform(.4, 1.0), rnd.uniform(.6, 1.3), rnd.choice(['#8f8c82', '#7b7a72', '#a09c90']), 'matte', 1)
    k.box(0, 2.3, 0, 1.6, 4.2, .5, '#6b4a33', bevel=.08, seg=2); k.box(0, 2.4, .27, 1.2, 3.4, .06, '#f0e4c6', bevel=.02, seg=1); [bx(k, x, 0, -5, .14, 1.1, .14, WOODB) for x in range(-14, 15, 2)]; [k.box(0, u, -5, 28, .1, .1, WOODB, bevel=0, seg=0) for u in (.55, 1.0)]; return k.object('summitsign', 34)
def tatala():
    """Plank fishing boats with tall curved ends, painted red, white and black."""
    k = Kit()
    for j, (x, y, s) in enumerate([(-3.4, .15, 1), (0, -.1, 1.15), (3.6, .2, .9)]):
        L = 3.2 * s; rows = []
        for i in range(21):
            t = -1 + 2 * i / 20; w = (1 - abs(t) ** 2.4) * .72 * s + .03; b = .22 + abs(t) ** 3 * 1.25 * s; h = .85 * s + abs(t) ** 3.2 * 2.1 * s; rows.append([(x + dx, u, t * L * (1 + .06 * abs(t))) for dx, u in ((-w, h), (-w * .92, b + (h - b) * .55), (-w * .45, b + .06), (0, b), (w * .45, b + .06), (w * .92, b + (h - b) * .55), (w, h))])
        cols = ['#23282b', '#f2ead8', '#b5352a', '#b5352a', '#f2ead8', '#23282b']; [quadstrip(k, [r[a:a + 2] for r in rows], cols[a], flip=True) for a in range(6)]; [quadstrip(k, [r[a:a + 2] for r in rows], '#8a6a48', flip=False) for a in range(6)]
        for t in (-.62, .62):
            for e in (-1, 1): k.lathe([(0, 0), (.2 * s, 0), (.2 * s, .03), (0, .03)], axis='u', at=(x + e * .5 * s, .9 * s, t * L * .55), seg=12, color='#f2ead8')
        [k.box(x, .72 * s, z, 1.2 * s, .05, .3, '#a07a50', bevel=0, seg=0) for z in (-.9, .2, 1.1)]; [k.tube([(x - .5, .1, z), (x + .5, .1, z)], .12, WOODB, 'matte', 6) for z in (-1.4, 1.4)]
    return k.object('tatala', 34)
def hotspring():
    k = Kit(); rnd = __import__('random').Random(5); bx(k, 0, 0, 0, 40, .2, 28, '#a39c8c')
    for cx, cz, a, b in ((-9, 3, 7.5, 5), (8, 4, 5.5, 4), (2, -7, 6, 3.4)):
        for i in range(26): t = i / 26 * 2 * PI; k.blob(cx + math.cos(t) * a, .35, cz + math.sin(t) * b, rnd.uniform(.6, 1.1), rnd.uniform(.35, .6), rnd.uniform(.6, 1.0), rnd.choice(['#7f7d74', '#6d6c65', '#928e83']), 'matte', 1)
        stack(k, prong(24), [(.0, 1), (.42, 1)], '#79b6ad', at=(0, 0)) if 0 else k.lathe([(0, .42), (1, .42)], at=(cx, 0, cz), seg=24, color='#86c4b8', group='metal') if 0 else quadstrip(k, [[(cx, .42, cz), (cx + math.cos(t) * a, .42, cz + math.sin(t) * b)] for t in np.linspace(0, 2 * PI, 25)], '#7fbfb2', 'metal', flip=True)
    hall(k, 0, -13.5, 15, 6, 3.4, roof=2.2, doors=3, dragon=False, c='#8a5a38', tiles='#4d5a5c', wall='#d8d1c0')
    for x, z in ((-17, 11), (17, 11), (-17, -8), (17, -8)): bx(k, x, 0, z, .3, 2.2, .3, WOODB); k.box(x, 2.5, z, .8, .8, .8, '#ffffff', 'lamp', bevel=.06, seg=1); k.box(x, 3.0, z, 1.1, .14, 1.1, WOODB, bevel=.03, seg=1)
    for i in range(14): k.blob(rnd.choice([-1, 1]) * rnd.uniform(14, 19), .8, rnd.uniform(-10, 12), 1.3, 1.0, 1.2, rnd.choice(['#5f7f4c', '#4f6f47', '#739058']), 'matte', 2)
    return k.object('hotspring', 34)
def citygate():
    """Old town gate: a thick wall with an arch, battlements and a small house on top."""
    k = Kit(); c = '#b9a88a'; _arch_wall(k, -7, 7, 0, 6.6, 7.5, 2.5, c)
    for s in (-1, 1): bx(k, s * 14.5, 0, 0, 15, 4.6, 3.6, c, b=.06); [bx(k, s * (8 + i * 2.1), 4.6, z, 1.2, .9, .6, c, b=.03) for i in range(7) for z in (-1.5, 1.5)]
    bx(k, 0, 6.6, 0, 15, .5, 8.4, '#cbbb9d', b=.05); [bx(k, -7 + i * 2, 7.1, z, 1.2, .9, .6, c, b=.03) for i in range(8) for z in (-3.8, 3.8)]; hall(k, 0, -.4, 8.4, 4.4, 2.9, roof=1.9, u=7.1, doors=3, dragon=False); return k.object('citygate', 34)
def skylantern():
    k = Kit(); n = 16; k.lathe([(.32, 0), (.42, .25), (.62, .75), (.60, 1.1), (.34, 1.32), (0, 1.36)], seg=n, color='#ffffff', group='lamp'); k.tube([(math.cos(t) * .33, .01, math.sin(t) * .33) for t in np.linspace(0, 2 * PI, 13)[:-1]], .015, '#5b3a22', 'matte', 4, closed=True); return k.object('skylantern', 40)
def clawmachine():
    k = Kit(); k.box(0, .42, 0, .86, .84, .86, '#e8557a', bevel=.05, seg=2); [k.box(x, 1.32, z, .06, 1.0, .06, '#f2ead8', bevel=.01, seg=1) for x in (-.40, .40) for z in (-.40, .40)]; k.box(0, 1.9, 0, .9, .2, .9, '#3f6f9d', bevel=.04, seg=2); k.box(0, 1.9, .46, .7, .12, .02, '#ffffff', 'lamp', bevel=0, seg=0); k.box(0, .62, .44, .5, .3, .06, '#2b2f33', bevel=.02, seg=1); k.tube([(-.16, .8, .46), (-.16, .96, .52)], .018, '#23282b', 'matte', 6); k.blob(-.16, .98, .52, .035, .035, .035, '#d8453a', 'matte', 1); k.tube([(0, 1.8, 0), (0, 1.45, 0)], .012, '#b9c0c0', 'metal', 5); [k.tube([(0, 1.45, 0), (math.cos(a) * .10, 1.38, math.sin(a) * .1), (math.cos(a) * .05, 1.26, math.sin(a) * .05)], .012, '#b9c0c0', 'metal', 5) for a in (0, 2.1, 4.2)]
    rnd = __import__('random').Random(2); [k.blob(rnd.uniform(-.3, .3), .92 + rnd.random() * .12, rnd.uniform(-.3, .3), .09, .08, .09, rnd.choice(['#e8a23a', '#7fbfb2', '#d8453a', '#f2ead8', '#8f6fb0']), 'matte', 1) for _ in range(18)]; pane(k, [(-.4, .84, .41), (-.4, 1.8, .41), (.4, 1.8, .41), (.4, .84, .41)], 'glass', '#9fc4c8', (0, 1.3, 0)); return k.object('clawmachine', 40)
def clump(name, seed, parts):
    """Low-cost crown for woods seen from a distance."""
    k = Kit(); rnd = __import__('random').Random(seed); [k.blob(rnd.uniform(-1.6, 1.6), 2.4 + rnd.uniform(0, 2.4), rnd.uniform(-1.6, 1.6), rnd.uniform(1.5, 2.3), rnd.uniform(1.3, 2.0), rnd.uniform(1.5, 2.3), c, 'matte', 1) for c in parts]; return k.object(name, 60)
def pine():
    k = Kit(); k.lathe([(.22, 0), (.12, 7)], seg=5, color='#5a4634'); [k.lathe([(0, u + h), (r * .45, u + h * .5), (r, u), (0, u + .1)], seg=7, color=c) for u, r, h, c in ((1.4, 2.0, 3.2, '#3c5a43'), (3.4, 1.55, 2.8, '#456549'), (5.2, 1.05, 2.8, '#4f7050'))]; return k.object('pine', 40)
def build_extra(make, ground):
    for f, d in ((brokenbridge, 1.4), (roundhouse, 1.4), (tropic, .8), (centerstone, .8), (summitsign, .8), (tatala, .6), (hotspring, 1.2), (citygate, 1.2), (skylantern, .3), (clawmachine, .3), (lambda: clump('wood_a', 1, ['#5b7a4c', '#4d6b45', '#6b8a56']), 1), (lambda: clump('wood_b', 7, ['#6b8a4f', '#557547']), 1), (pine, 1)): make(f, (), d)
