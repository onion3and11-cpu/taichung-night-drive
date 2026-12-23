# Batch 2 and 3: trees, street furniture, scooters, a motorcycle, a coupe and a delivery van. Game axes, numbers only.
def smoothpath(P, n):
    """Points on a Catmull-Rom curve through rows of numbers."""
    P = np.array(P, float); m = len(P) - 1; Q = np.vstack([2 * P[0] - P[1], P, 2 * P[-1] - P[-2]]); out = []
    for t in np.linspace(0, m, n):
        i = min(m - 1, int(t)); f = t - i; a, b, c, e = Q[i:i + 4]; out.append(.5 * ((2 * b) + (c - a) * f + (2 * a - 5 * b + 4 * c - e) * f * f + (3 * b - a - 3 * c + e) * f ** 3))
    return np.array(out)
def sweep(k, st, color='#ffffff', group='paint', seg=20, rows=None, power=2.6, axis='o', caps=True, mirror=False, at=(0, 0, 0), color2=None):
    """Stations (t, x, y, half-width, half-height[, power]) along an axis: o runs forward, u runs up, x runs sideways."""
    st = [tuple(s) + ((power,) if len(s) < 6 else ()) for s in st]; S = smoothpath(st, rows or len(st) * 3 - 2)
    for side in ((1, -1) if mirror else (1,)):
        b = bmesh.new(); R = []
        for t, cx, cy, w, h, p in S:
            ring = []; w = max(w, 1e-4); h = max(h, 1e-4)
            for i in range(seg):
                a = (i + .5) / seg * 2 * PI; c, s = math.cos(a), math.sin(a); e = 2 / p; X = cx + math.copysign(abs(c) ** e, c) * w; Y = cy + math.copysign(abs(s) ** e, s) * h
                q = {'o': (X, Y, t), 'u': (X, t, Y), 'x': (t, Y, X)}[axis]; ring.append(b.verts.new(G((side * q[0] + at[0], q[1] + at[1], q[2] + at[2]))))
            R.append(ring)
        for A, B in zip(R, R[1:]):
            for i in range(seg): j = (i + 1) % seg; b.faces.new((A[i], A[j], B[j], B[i]))
        if caps: b.faces.new(R[0]); b.faces.new(R[-1][::-1])
        bmesh.ops.remove_doubles(b, verts=b.verts, dist=1e-5); bmesh.ops.recalc_face_normals(b, faces=b.faces); k._take(b, color, group)
    return k

# ---- trees ------------------------------------------------------------------------------------------------
# Leaf cards keep their picture position in the first two colour channels and their shade in the third.
class Tree:
    def __init__(s, seed): s.k = Kit(); s.r = np.random.default_rng(seed); s.tips = []; s.k.g('matte'); s.k.g('leaf')
    def branch(s, p, d, length, r0, depth, spread=.75, droop=.0, kids=3, sides=7, bark='#6b5a49', up=.18, taper=.55, bend=.14):
        r = s.r; p = np.array(p, float); d = np.array(d, float); d /= np.linalg.norm(d); n = max(3, int(length / .45) + 2); P = [p]; q = d.copy()
        for i in range(n):
            q = q + r.normal(size=3) * bend + np.array([0, up - droop * i / n, 0]) * .5; q /= np.linalg.norm(q); P.append(P[-1] + q * length / n)
        k = lambda t, a=r0, b=r0 * taper: a + (b - a) * t
        s.k.tube(P, k, bark, 'matte', sides if depth > 1 else max(4, sides - 2), caps=False)
        if depth == 0: s.tips.append((P[-1], q, length)); s.tips.append((P[len(P) // 2], q, length)); return
        for i in range(kids):
            a = i / kids * 2 * PI + r.random() * 1.1; t = q.copy(); u = np.cross(t, [.3, 1, .2]); u /= np.linalg.norm(u); v = np.cross(t, u); m = P[-1] if i or depth > 2 else P[-1 - (i % 2)]
            s.branch(m, t * (1 - spread * .35) + (u * math.cos(a) + v * math.sin(a)) * spread, length * (.62 + r.random() * .22), r0 * taper * (.72 + .15 * r.random()), depth - 1, spread, droop, kids if depth > 1 else 3, sides, bark, up, taper, bend)
    def card(s, p, f, u, w, h, shade):
        """A slightly folded leaf spray: f points outward along the spray, u is its up side."""
        f = f / np.linalg.norm(f); a = np.cross(f, u); a /= max(1e-6, np.linalg.norm(a)); n = np.cross(a, f); b = bmesh.new(); L = []
        for j, v in enumerate((0, .5, 1)):
            for i, x in enumerate((-1, 0, 1)): L.append((b.verts.new(G(p + f * h * v + a * w * .5 * x - n * (abs(x) * .13 * w + .16 * h * v * v))), ((x + 1) / 2, v)))
        c = s.k.bm.loops.layers.float_color['col']; gi = s.k.g('leaf'); mp = {q[0]: s.k.bm.verts.new(q[0].co) for q in L}; uv = {mp[q[0]]: q[1] for q in L}
        for j in range(2):
            for i in range(2):
                vs = [mp[L[j * 3 + i][0]], mp[L[j * 3 + i + 1][0]], mp[L[j * 3 + i + 4][0]], mp[L[j * 3 + i + 3][0]]]; q = s.k.bm.faces.new(vs); q.material_index = gi; q.smooth = True
                for l in q.loops: l[c] = (*uv[l.vert], shade, 1)
        b.free()
    def foliage(s, per, size, centre, radius, flat=.0, inward=.55, tips=None, down=.2):
        r = s.r; centre = np.array(centre); radius = np.array(radius)
        for p, d, L in (tips or s.tips):
            for i in range(per):
                f = d * .55 + r.normal(size=3) * .62 + np.array([0, .12 - down * r.random(), 0]); f[1] *= 1 - flat; f /= np.linalg.norm(f); at = p + r.normal(size=3) * size * .30 - f * size * .25
                e = np.linalg.norm((at - centre) / radius); low = np.clip((at[1] - centre[1]) / radius[1] * .5 + .5, 0, 1); shade = np.clip(.30 + .38 * np.clip(e, 0, 1.1) ** 2 + .30 * low + r.normal() * .05, .18, 1)
                s.card(at, f, np.array([0, 1, 0]) + r.normal(size=3) * .35, size * (.85 + .4 * r.random()), size * (.95 + .35 * r.random()), shade)
    def done(s, name, centre): o = s.k.object(name, 60); o.modifiers.clear(); o['centre'] = tuple(float(v) for v in centre); return o
def flare(k, n, r, h, bark, seed=1, spread=2.1):
    rnd = np.random.default_rng(seed)
    for i in range(n):
        a = i / n * 2 * PI + rnd.random() * .5; q = spread * (.75 + .5 * rnd.random()); k.tube([(math.cos(a) * r * .55, h, math.sin(a) * r * .55), (math.cos(a) * r * .95, h * .35, math.sin(a) * r * .95), (math.cos(a) * r * q, .02, math.sin(a) * r * q), (math.cos(a) * r * q * 1.35, -.06, math.sin(a) * r * q * 1.35)], lambda t: r * (.42 - .28 * t), bark, 'matte', 6, caps=False)
def tree_banyan(lo=False):
    """Wide street banyan: heavy trunk, low fork, hanging roots and an open, clumped crown."""
    t = Tree(11); bark = '#7a6a57'; k = t.k; k.tube([(0, -.05, 0), (.05, .8, .02), (-.03, 1.5, -.03), (.02, 2.05, 0)], lambda q: .27 - .06 * q, bark, 'matte', 10, caps=False)
    if not lo: flare(k, 7, .27, .55, bark)
    for i, a in enumerate((.2, 1.7, 2.9, 4.1, 5.3)): t.branch((0, 1.75 + .1 * i, 0), (math.cos(a) * .85, .8, math.sin(a) * .85), 1.45, .135, 1 if lo else 2, .85, .10, 3, 4 if lo else 7, bark, .10)
    t.branch((0, 2.0, 0), (.1, 1, .05), 1.6, .14, 1 if lo else 2, .7, .0, 3, 4 if lo else 7, bark, .2)
    c, R = (0, 4.3, 0), (3.1, 1.9, 3.1)
    if not lo:
        r = np.random.default_rng(5)
        for i in range(16): a = r.random() * 6.28; q = .5 + r.random() * 1.2; x, z = math.cos(a) * q, math.sin(a) * q; h = 2.6 + r.random() * .5; k.tube([(x, h, z), (x + .03, h - .5, z), (x, h - .8 - r.random() * .9, z + .02)], .009, '#8a7860', 'matte', 3, caps=False)
    t.foliage(5 if lo else 4, 1.35 if lo else .80, c, R); return t.done('tree_banyan' + ('_lo' if lo else ''), c)
def tree_tier(lo=False):
    """Madagascar almond, the layered street tree of Taiwan: a straight mast with flat whorls of branches."""
    t = Tree(23); bark = '#8d8272'; k = t.k; k.tube([(0, -.05, 0), (.01, 3, .01), (-.01, 6.6, 0)], lambda q: .15 - .12 * q, bark, 'matte', 6 if lo else 9, caps=False); r = t.r; tips = []
    if not lo: flare(k, 5, .15, .3, bark, 3, 1.8)
    for j, (u, L) in enumerate(((2.35, 2.35), (3.1, 2.2), (3.85, 1.9), (4.55, 1.55), (5.2, 1.2), (5.8, .85), (6.35, .5))):
        n = 6 if j < 4 else 5
        for i in range(n):
            a = i / n * 2 * PI + j * .6 + r.random() * .25; d = np.array([math.cos(a), 0, math.sin(a)]); P = [np.array([0, u, 0]) + d * L * q + np.array([0, .16 * math.sin(q * 2.6) + r.normal() * .02, 0]) for q in (0, .35, .7, 1)]; k.tube(P, lambda q: .042 - .034 * q, bark, 'matte', 3 if lo else 5, caps=False)
            for q in ((.45, .8, 1.03) if lo else (.32, .5, .66, .82, .95, 1.05)):
                s = np.cross(d, [0, 1, 0])
                for e in ((-1, 1) if L > 1 else (0,)): tips.append((np.array([0, u + .16 * math.sin(q * 2.6), 0]) + d * L * q + s * e * L * .16 * (1.15 - q * .4), d + s * e * .8, 1))
    c, R = (0, 4.1, 0), (2.3, 2.4, 2.3); t.foliage(1 if lo else 1, 1.05 if lo else .62, c, R, .85, tips=tips, down=.05); return t.done('tree_tier' + ('_lo' if lo else ''), c)
def tree_palm(lo=False):
    """Royal palm: smooth ringed trunk, green crown shaft and arching fronds cut from real leaflets."""
    k = Kit(); k.g('matte'); r = np.random.default_rng(7); prof = [(0, .30), (.25, .24), (1.2, .19), (2.6, .225), (4.2, .19), (5.6, .165), (5.9, .15)]; n = 6 if lo else 12
    for (u0, a), (u1, b) in zip(prof, prof[1:]):
        m = 1 if lo else 4
        for i in range(m): p, q = i / m, (i + 1) / m; k.lathe([(a + (b - a) * p, u0 + (u1 - u0) * p), (a + (b - a) * q, u0 + (u1 - u0) * q)], seg=n, color='#b0a694' if i % 2 else '#a59b88')
    k.lathe([(.15, 5.9), (.165, 6.1), (.13, 6.7), (.07, 7.15), (0, 7.2)], seg=n, color='#7d9a4e'); nf = 10 if lo else 17
    for i in range(nf):
        a = i * 2.39996; rise = .95 - .115 * (i % 8) ; L = 2.7 + r.random() * .5; d = np.array([math.cos(a), 0, math.sin(a)]); s = np.cross(d, [0, 1, 0]); m = 8 if lo else 21; P = []
        for j in range(m + 1): q = j / m; P.append(np.array([0, 6.85, 0]) + d * L * (q * .92) + np.array([0, rise * L * .75 * q - (.62 + .22 * (i % 3)) * L * q * q, 0]))
        k.tube(P, lambda q: .03 - .024 * q, '#8aa04e', 'matte', 3, caps=False); b = bmesh.new(); w = L / m * (1.0 if lo else .62)
        for j in range(1, m + 1):
            q = j / m; ln = .72 * math.sin(min(1, q * 1.5 + .22) * PI * .62) * (1.0 - .45 * max(0, q - .6))
            for e in (-1, 1):
                p = P[j]; t = (P[j] - P[j - 1]); t /= np.linalg.norm(t); o = s * e * .86 + t * .42 + np.array([0, -.28 - .3 * r.random(), 0]); o /= np.linalg.norm(o); A = [p - t * w * .42, p + t * w * .42, p + o * ln * .62 + t * w * .30 + np.array([0, .05, 0]), p + o * ln * .62 - t * w * .28 + np.array([0, .05, 0]), p + o * ln * 1.06 + np.array([0, -.10, 0])]
                v = [b.verts.new(G(x)) for x in A]; b.faces.new((v[0], v[1], v[2], v[3])); b.faces.new((v[3], v[2], v[4]))
        back = b.copy(); bmesh.ops.reverse_faces(back, faces=back.faces); g = .62 + .38 * (rise > .3); col = tuple(x * g for x in srgb(('#6f9142', '#7f9d4c', '#668a3f')[i % 3])); k._take(b, col, 'matte'); k._take(back, tuple(x * .72 for x in col), 'matte')
    return k.object('tree_palm' + ('_lo' if lo else ''), 50)
def shrub(lo=False):
    t = Tree(41); r = t.r; tips = [(np.array([math.cos(i * 2.4) * .42 * math.sqrt(i / 14), .16 + .26 * r.random() * (1 - i / 22), math.sin(i * 2.4) * .30 * math.sqrt(i / 14)]), np.array([math.cos(i * 2.4) * .6, .7, math.sin(i * 2.4) * .6]), 1) for i in range(15)]
    t.foliage(1 if lo else 3, .55 if lo else .36, (0, .2, 0), (.55, .45, .42), tips=tips, down=0); return t.done('shrub' + ('_lo' if lo else ''), (0, .05, 0))
TREES = (tree_banyan, tree_tier, tree_palm, shrub)

# ---- street ------------------------------------------------------------------------------------------------
PG, PGD = '#5b6b68', '#465351'
def street_lamp():
    """Tapered pole, curved arm and a flat LED head; the light panel is its own part."""
    k = Kit(); k.lathe([(.21, 0), (.21, .03), (.13, .05), (.125, .55), (.105, .60), (.10, .62)], seg=18, color=PGD, group='metal'); k.lathe([(.092, .60), (.080, 3.2), (.062, 7.2), (.055, 7.55)], seg=16, color=PG, group='metal')
    for i in range(4): a = i * PI / 2 + PI / 4; k.lathe([(0, .065), (.018, .06), (.018, .03)], at=(math.cos(a) * .165, 0, math.sin(a) * .165), seg=6, color='#9aa3a1', group='metal')
    k.box(0, .38, .118, .11, .22, .02, '#52615f', 'metal', .006); k.lathe([(0, 0), (.009, 0), (.009, -.006), (0, -.006)], 'o', (.035, .38, .134), 8, '#c9cfcd', 'metal')
    k.tube([(0, 7.4, 0), (0, 7.72, .06), (0, 7.86, .26), (0, 7.90, .55), (0, 7.88, .80)], .034, PG, 'metal', 10); k.tube([(0, 7.18, .03), (0, 7.45, .30), (0, 7.86, .52)], .014, PG, 'metal', 6)
    sweep(k, [(.66, 0, 7.88, .045, .035), (.76, 0, 7.885, .11, .042), (.95, 0, 7.885, .145, .046), (1.20, 0, 7.875, .14, .036), (1.34, 0, 7.865, .09, .018)], '#6f7f7c', 'metal', 18, 14, 3); k.box(0, 7.836, 1.02, .20, .012, .42, '#d8dcd6', 'matte', .003); k.box(0, 7.829, 1.02, .175, .008, .385, '#ffffff', 'lamp', .002)
    for i in range(6): k.box(0, 7.935, .84 + i * .055, .17, .022, .012, '#5f6e6b', 'metal', .003)
    k.box(.0, 2.62, .098, .15, .20, .008, '#e9e2cf', bevel=0, seg=0); k.box(0, 2.62, .103, .11, .02, .003, '#8c3b2c', bevel=0, seg=0); k.box(0, 2.57, .103, .11, .012, .003, '#6f7672', bevel=0, seg=0)
    k.tube([(0, 5.2, .06), (0, 5.2, .72)], .014, PG, 'metal', 6); k.tube([(0, 4.1, .07), (0, 4.1, .72)], .014, PG, 'metal', 6); return k.object('street_lamp')
def banner():
    k = Kit(); b = bmesh.new(); g = [[b.verts.new(G((.02 * math.sin(j * 1.1 + i * .6) * (i / 6), 5.17 - 1.05 * j / 10, .10 + .60 * i / 6))) for i in range(7)] for j in range(11)]
    for j in range(10):
        for i in range(6): b.faces.new((g[j][i], g[j][i + 1], g[j + 1][i + 1], g[j + 1][i]))
    b.normal_update(); back = b.copy(); bmesh.ops.reverse_faces(back, faces=back.faces)
    for v in back.verts: v.co.x -= .004
    k._take(b, '#ffffff', 'matte'); k._take(back, '#ffffff', 'matte'); return k.object('banner')
def signal_pole():
    k = Kit(); k.lathe([(.22, 0), (.22, .04), (.15, .07), (.14, .5), (.11, .55)], seg=18, color=PGD, group='metal'); k.lathe([(.10, .5), (.085, 4.5), (.075, 6.95), (0, 7.02)], seg=16, color=PG, group='metal')
    k.box(0, 1.35, .17, .34, .62, .22, '#8a9793', 'metal', .02); k.box(0, 1.35, .285, .28, .54, .01, '#7b8985', 'metal', .004); k.lathe([(0, .30), (.018, .30), (.018, .285)], 'o', (.10, 1.35, 0), 8, '#d0d5d2', 'metal')
    k.box(0, 1.02, -.13, .10, .15, .06, '#e0b03c', bevel=.012); k.lathe([(0, .185), (.028, .18), (.028, .16)], 'o', (0, 1.03, -.345), 12, '#c23b2c'); return k.object('signal_pole')
def signal_head():
    """Three lamps side by side, as used across Taiwan, with a dark back board. The lenses are separate."""
    k = Kit(); k.box(0, 0, -.04, 1.42, .50, .02, '#20292a', 'metal', .03, 2)
    for i in (-1, 0, 1):
        x = i * .42; k.box(x, 0, .04, .405, .40, .16, '#2f3b3a', 'metal', .035, 3); k.lathe([(.158, .12), (.166, .13), (.172, .36), (.168, .362), (.150, .125)], 'o', (x, 0, 0), 22, '#1d2526', 'metal', arc=(-.25, PI + .25)); k.lathe([(.158, .118), (.158, .128), (.14, .130), (.135, .118)], 'o', (x, 0, 0), 22, '#14191a', 'matte')
        if i == 0: k.lathe([(0, .124), (.07, .122), (.137, .112)], 'o', (x, 0, 0), 18, '#4a3a18')
        else: k.lathe([(0, .108), (.137, .104)], 'o', (x, 0, 0), 18, '#3a1512' if i < 0 else '#123226')
    k.tube([(-.75, .16, -.07), (.75, .16, -.07)], .022, PG, 'metal', 8); k.tube([(-.75, -.16, -.07), (.75, -.16, -.07)], .022, PG, 'metal', 8); return k.object('signal_head')
def signal_lens():
    k = Kit(); k.lathe([(0, .132), (.05, .130), (.10, .124), (.137, .114)], 'o', seg=20, color='#ffffff', group='lamp'); return k.object('signal_lens')
def utility_box():
    k = Kit(); k.box(0, .05, 0, .96, .10, .62, '#a39c8e', 'matte', .012); k.box(0, .67, 0, .86, 1.14, .52, '#7f9489', 'metal', .02, 3); k.box(0, 1.265, 0, .92, .05, .58, '#71867b', 'metal', .015)
    for s in (-1, 1): k.box(s * .205, .67, .264, .385, 1.02, .012, '#879c91', 'metal', .006); [k.box(s * .205, .30 + i * .035, .275, .24, .012, .012, '#5c7066', 'metal', .003) for i in range(6)]; k.lathe([(.012, -.05), (.012, .05)], 'u', (s * .405, .95, .262), 8, '#6d8277', 'metal'); k.lathe([(.012, -.05), (.012, .05)], 'u', (s * .405, .38, .262), 8, '#6d8277', 'metal')
    k.box(.055, .72, .28, .03, .14, .03, '#c4cbc6', 'metal', .008); k.box(-.205, .95, .273, .20, .14, .004, '#e8b83a', bevel=.002, seg=0); k.box(-.205, .955, .277, .035, .07, .002, '#22292a', bevel=0, seg=0); k.box(.22, .98, .273, .16, .22, .004, '#efe8d8', bevel=0, seg=0); [k.box(.22, 1.04 - i * .035, .277, .11, .009, .002, '#7a7d7a', bevel=0, seg=0) for i in range(4)]
    k.box(.24, .58, .273, .13, .09, .004, '#c9643a', bevel=0, seg=0); return k.object('utility_box')
def bin_():
    k = Kit(); k.lathe([(.29, .02), (.31, .06), (.315, .92), (.30, .95)], seg=26, color='#4d6358', group='metal'); [k.lathe([(.318, u), (.324, u + .01), (.324, u + .03), (.318, u + .04)], seg=26, color='#5c7367', group='metal') for u in (.16, .74)]
    for i in range(18): a = i / 18 * 2 * PI; k.box(math.cos(a) * .318, .46, math.sin(a) * .318, .022, .48, .012, '#5f776b', 'metal', .004, 1, (0, PI / 2 - a, 0))
    k.lathe([(.34, .95), (.345, .97), (.30, 1.05), (.16, 1.12), (.0, 1.13)], seg=26, color='#b9c0b8', group='metal'); k.lathe([(.12, 1.125), (.10, 1.135), (0, 1.12)], seg=16, color='#1d2324'); k.box(0, .80, .322, .20, .16, .008, '#e9e2cf', bevel=.003, seg=0); k.box(0, .80, .328, .07, .07, .003, '#4d8a5e', bevel=0, seg=0); return k.object('street_bin')
def hydrant():
    k = Kit(); C = '#b2402f'; k.lathe([(.20, 0), (.20, .05), (.13, .07), (.12, .10), (.115, .62), (.15, .64), (.15, .69), (.125, .71), (.115, .80), (.07, .88), (.03, .90), (.03, .95), (0, .96)], seg=20, color=C, group='metal')
    for s in (-1, 1): k.lathe([(.055, .10), (.055, .17), (.07, .17), (.07, .215), (.03, .23), (0, .23)], 'x', (0, .56, 0), 14, '#c9a04a' if s else C, 'metal') if s > 0 else k.lathe([(.055, -.10), (.055, -.17), (.07, -.17), (.07, -.215), (.03, -.23), (0, -.23)], 'x', (0, .56, 0), 14, '#c9a04a', 'metal')
    k.lathe([(.065, .10), (.065, .16), (.085, .16), (.085, .21), (.03, .23), (0, .23)], 'o', (0, .50, 0), 14, '#c9a04a', 'metal'); k.tube([(.07, .50, .2), (.12, .38, .19), (.10, .28, .16)], .006, '#7b7f7c', 'metal', 5); return k.object('hydrant')
def bollard():
    k = Kit(); k.lathe([(.10, 0), (.10, .03), (.062, .05), (.058, .80), (.066, .81), (.066, .85), (.045, .90), (0, .915)], seg=18, color='#50605c', group='metal'); [k.lathe([(.060, u), (.063, u + .005), (.063, u + .055), (.060, u + .06)], seg=18, color='#f1e7c8') for u in (.60, .70)]; return k.object('bollard')
def cone():
    k = Kit(); k.box(0, .02, 0, .40, .04, .40, '#2b3132', bevel=.012); k.lathe([(.155, .04), (.145, .06), (.108, .30), (.105, .30)], seg=22, color='#d9652f'); k.lathe([(.108, .30), (.078, .46)], seg=22, color='#f2efe6'); k.lathe([(.078, .46), (.066, .53)], seg=22, color='#d9652f'); k.lathe([(.066, .53), (.046, .62)], seg=22, color='#f2efe6'); k.lathe([(.046, .62), (.030, .72), (.024, .73), (0, .73)], seg=22, color='#d9652f'); return k.object('road_cone')
def guardrail():
    k = Kit()
    for s in (-1, 1): k.lathe([(.075, 0), (.075, .02), (.04, .03), (.038, .98), (.045, 1.0), (.03, 1.05), (0, 1.06)], at=(s * 1.25, 0, 0), seg=14, color='#8a9d92', group='metal')
    for u, r in ((.92, .028), (.52, .020), (.18, .020)): k.tube([(-1.25, u, 0), (1.25, u, 0)], r, '#a7b6ad', 'metal', 10)
    for i in range(9): k.tube([(-1.0 + i * .25, .18, 0), (-1.0 + i * .25, .92, 0)], .011, '#9aaaa1', 'metal', 6)
    return k.object('guardrail')
def planter():
    k = Kit(); k.box(0, .25, 0, 1.22, .50, .82, '#a89d88', bevel=.03, seg=3); k.box(0, .515, 0, 1.28, .07, .88, '#bab09a', bevel=.02, seg=3); k.box(0, .545, 0, 1.10, .03, .70, '#4b3d30', bevel=0, seg=0); k.box(0, .25, .415, .92, .22, .01, '#988d79', bevel=.004)
    return k.object('planter')
def busstop():
    """Pole sign with two time boards and a slatted bench."""
    k = Kit(); k.lathe([(.16, 0), (.16, .03), (.055, .05), (.05, 3.25), (0, 3.28)], seg=16, color='#5d6f6b', group='metal'); k.lathe([(0, -.03), (.33, -.03), (.35, -.02), (.35, .02), (.33, .03), (0, .03)], 'o', (0, 3.02, .0), 34, '#24493d', 'metal'); k.lathe([(.27, .032), (.27, .036), (.24, .036), (.24, .032)], 'o', (0, 3.02, 0), 34, '#f1e7cf'); k.box(0, 3.05, .034, .24, .15, .006, '#f1e7cf', bevel=.03, seg=2); [k.lathe([(0, .040), (.022, .040), (.022, .034)], 'o', (s * .07, 2.965, 0), 10, '#f1e7cf') for s in (-1, 1)]; k.box(0, 3.075, .040, .19, .06, .004, '#24493d', bevel=.01)
    k.box(0, 2.0, .045, .52, 1.10, .05, '#dfe2d8', 'metal', .012); k.box(0, 2.42, .073, .46, .16, .004, '#24493d', bevel=0, seg=0)
    for i in range(11): k.box(-.05 + .02 * (i % 3), 2.26 - i * .066, .073, .30 - .04 * (i % 3), .018, .003, '#5f6a66', bevel=0, seg=0); k.box(.19, 2.26 - i * .066, .073, .06, .018, .003, '#c9643a', bevel=0, seg=0)
    for s in (.55, 2.05): k.tube([(s, .02, -.20), (s, .43, -.20), (s, .43, .18), (s, .02, .20)], .022, '#4c5a57', 'metal', 8)
    for i in range(5): k.box(1.30, .455, -.18 + i * .09, 1.72, .028, .072, '#8a6242', bevel=.008)
    return k.object('busstop')
def bench():
    k = Kit()
    for s in (-1, 1): k.tube([(s * .82, .0, .26), (s * .82, .42, .22), (s * .82, .43, -.20), (s * .82, .92, -.32)], .024, '#33403e', 'metal', 8); k.tube([(s * .82, .42, -.18), (s * .82, .0, -.26)], .022, '#33403e', 'metal', 8); k.tube([(s * .82, .43, .24), (s * .82, .64, .22), (s * .82, .66, -.05), (s * .82, .62, -.25)], .016, '#33403e', 'metal', 8)
    for i in range(5): k.box(0, .455, .20 - i * .095, 1.84, .032, .080, '#94683f', bevel=.010)
    for i in range(3): k.box(0, .60 + i * .115, -.255 - i * .028, 1.84, .090, .028, '#94683f', bevel=.010, rot=(-.24, 0, 0))
    return k.object('bench')
def paper_lantern():
    k = Kit(); n = 9; P = []
    for i in range(n * 2 + 1): a = i / (n * 2) * PI; r = math.sin(a) ** .62 * (.235 if i % 2 == 0 else .222); P.append((max(.07, r), -.24 * math.cos(a)))
    k.lathe(P, seg=22, color='#ffffff', group='lamp'); [k.lathe([(0, u), (.085, u), (.085, u + .03), (0, u + .03)], seg=16, color='#3a2620') for u in (-.27, .235)]; k.tube([(0, .26, 0), (0, .40, 0)], .006, '#3a2620', 'matte', 4)
    for i in range(6): a = i / 6 * 2 * PI; k.tube([(math.cos(a) * .03, -.27, math.sin(a) * .03), (math.cos(a) * .035, -.42, math.sin(a) * .035)], .004, '#c9973a', 'matte', 3)
    return k.object('paper_lantern')
def stall():
    """Night-market cart: steel counter, griddle, menu strips, striped canopy and wheels."""
    k = Kit(); S = '#b9c0be'
    k.box(0, .52, 0, 3.9, .78, 1.45, '#c4cac7', 'metal', .02, 2); k.box(0, .935, .05, 4.1, .055, 1.75, S, 'metal', .015)
    for i in range(4): k.box(-1.45 + i * .97, .52, .73, .90, .62, .014, '#d2d7d4', 'metal', .006); k.box(-1.45 + i * .97, .76, .745, .20, .018, .022, '#7e8785', 'metal', .005)
    k.box(0, .13, .70, 3.9, .08, .02, '#ffffff', 'paint', .004)
    for s in (-1, 1):
        for q in (-1, 1): k.lathe([(.05, -.03), (.13, -.035), (.14, 0), (.13, .035), (.05, .03), (.0, .03)], 'x', (s * 1.55, .14, q * .48), 16, '#22282a'); k.tube([(s * 1.96, .95, q * .72), (s * 1.96, 2.62, q * .72)], .022, '#8a9593', 'metal', 8)
    k.box(-.95, 1.0, .12, 1.45, .10, .82, '#8e9694', 'metal', .02); k.box(-.95, 1.055, .12, 1.36, .012, .74, '#2a2d2e', 'metal', .004); r = np.random.default_rng(3)
    for i in range(5):
        for j in range(3): k.lathe([(0, .022), (.045, .02), (.060, .008), (.055, 0), (0, 0)], at=(-1.45 + i * .25, 1.062, -.08 + j * .20), seg=10, color=('#d99a4a', '#b9702f', '#e2b866')[int(r.integers(3))])
    for i in range(3): x = .18 + i * .50; k.box(x, 1.02, .12, .44, .13, .70, S, 'metal', .012); k.box(x, 1.075, .12, .38, .05, .62, ('#c9693f', '#8aa04f', '#e8cf8f')[i], bevel=.02); k.leaves(x, 1.10, .12, .22, 30, .07, (('#d97a45', '#b8543a'), ('#8fae52', '#6d9440'), ('#f0dca0', '#d9bf78'))[i], i + 2, .25)
    k.lathe([(.0, .965), (.17, .965), (.18, 1.0), (.18, 1.24), (.165, 1.25), (.165, 1.21), (0, 1.21)], at=(1.72, 0, .05), seg=22, color='#aeb6b4', group='metal'); k.tube([(1.78, 1.2, .05), (1.90, 1.46, .02)], .008, '#d8dcda', 'metal', 6)
    k.box(1.42, 1.05, .62, .14, .16, .14, '#c23b2c', bevel=.03); [k.lathe([(.028, .96), (.03, 1.10), (.010, 1.15), (.008, 1.19), (0, 1.19)], at=(1.60 + i * .08, 0, .66), seg=10, color=('#a8332a', '#e0b84c', '#5a2f1c')[i]) for i in range(3)]
    n = 16
    for i in range(n):
        x = -2.3 + (i + .5) * 4.6 / n; c = '#ffffff' if i % 2 else '#9a9a9a'; b = bmesh.new(); h = 2.3 / n; P = [(2.72, -.95), (2.80, -.3), (2.80, .4), (2.62, 1.25), (2.58, 1.30), (2.34, 1.31)]; g = [[b.verts.new(G((x + s * h, u - (.02 if j == 5 and s == 0 else 0), o))) for s in (-1, 0, 1)] for j, (u, o) in enumerate(P)]
        for j in range(5):
            for q in range(2): b.faces.new((g[j][q], g[j][q + 1], g[j + 1][q + 1], g[j + 1][q]))
        b.normal_update()
        if sum(f.normal.z - f.normal.y for f in b.faces) < 0: bmesh.ops.reverse_faces(b, faces=b.faces); b.normal_update()
        for f in list(b.faces): b.faces.new([b.verts.new(v.co - f.normal * .012) for v in reversed(f.verts)])
        k._take(b, c, 'paint')
    for o in (-.72, .72): k.tube([(-1.96, 2.62, o), (1.96, 2.62, o)], .018, '#8a9593', 'metal', 6)
    k.box(0, 2.05, -.74, 3.8, .95, .03, '#f0e2bd', bevel=.006); [k.box(-1.65 + i * .41, 2.05, -.718, .30, .82, .008, ('#c23b2c', '#f3d384', '#efe8d6')[i % 3], bevel=.003, seg=0) for i in range(9)]
    for i in range(9):
        for j in range(4): k.box(-1.65 + i * .41, 2.33 - j * .18, -.712, .13, .11, .003, ('#fff0d0', '#a83428', '#a83428')[i % 3], bevel=0, seg=0)
    k.box(0, 2.50, .15, 3.5, .035, .06, '#ffffff', 'lamp', .01); return k.object('stall')
STREET = (street_lamp, banner, signal_pole, signal_head, signal_lens, utility_box, bin_, hydrant, bollard, cone, guardrail, planter, busstop, bench, paper_lantern, stall)
