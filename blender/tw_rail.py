# V8.0 batch 1: trains with real interiors, elevated track and three kinds of station. Liveries are our own.
STEEL, WHITE, DARK, GREYL, GREYD, FLOOR = '#c3c9c9', '#eceee9', '#1d2327', '#dfe2dd', '#878f90', '#8f9592'
def quadstrip(k, rows, color, group='matte', flip=False, skip=None, closed=False, colors=None, groups=None):
    """rows: lists of (x,u,o) with equal length. skip(i,j) leaves a hole; colors/groups may be functions of (i,j)."""
    packs = {}
    n = len(rows[0])
    for i in range(len(rows) - 1):
        for j in range(n if closed else n - 1):
            if skip and skip(i, j): continue
            c = colors(i, j) if colors else color; g = groups(i, j) if groups else group; q = (j + 1) % n
            packs.setdefault((c, g), []).append([rows[i][j], rows[i][q], rows[i + 1][q], rows[i + 1][j]])
    for (c, g), F in packs.items():
        b = bmesh.new(); vm = {}
        def v(p):
            key = tuple(round(a, 5) for a in p)
            if key not in vm: vm[key] = b.verts.new(G(p))
            return vm[key]
        for f in F:
            vs = [v(p) for p in f]; vs = [a for a_i, a in enumerate(vs) if a not in vs[:a_i]]
            if len(vs) < 3: continue
            try: b.faces.new(vs if not flip else vs[::-1])
            except ValueError: pass
        k._take(b, c, g)
def carprofile(W, lo, H, inset=0.0, wb=.78, wt=1.72, r=.55):
    """Right half of a coach section from the sill to the middle of the roof; index 3 is the window band."""
    w = W / 2 - inset; h = H - inset; f = lo
    P = [(w - .10, f - .32 + inset * 2.2), (w, f - .05), (w + .015 * (inset == 0), f + .40), (w + .015 * (inset == 0), f + wb), (w - .02, f + wt), (w - .05, f + wt + .20)]
    for a in (15, 35, 55, 75): t = math.radians(a); P.append((w - .06 - r * 1.35 + math.cos(t) * r * 1.35, h - r * .62 + math.sin(t) * r * .62))
    P.append((0, h)); return P
def coach(name, L, W, H, lo, wins, doors, cols, inner=None, seats=None, light=(-.5, .5), nose=None, door_leaf=True, wb=.78, wt=1.72, tail=None):
    """wins/doors: (centre, width) along the car. cols: colours for skirt, lower body, window band, cant rail, roof; 'paint' picks the line colour."""
    k = Kit(); base = carprofile(W, lo, H, 0, wb, wt); inn = carprofile(W, lo, H, .11, wb, wt); m = len(base)
    end0, end1 = -L / 2, L / 2 - (nose['len'] if nose else 0)
    cuts = {end0, end1}
    for c, w in wins + doors: cuts |= {c - w / 2, c + w / 2}
    Z = sorted(z for z in cuts if end0 <= z <= end1); fill = []
    for a, b in zip(Z, Z[1:]):
        n = max(1, int((b - a) / 2.4)); fill += [a + (b - a) * i / n for i in range(n)]
    Z = fill + [Z[-1]]; inside = lambda z, S: any(abs(z - c) < w / 2 for c, w in S)
    mid = [(a + b) / 2 for a, b in zip(Z, Z[1:])]
    band = lambda j: 0 if j < 1 else 1 if j < 3 else 2 if j == 3 else 3 if j == 4 else 4
    for s in (-1, 1):
        rows = [[(s * x, u, z) for x, u in base] for z in Z]; ri = [[(s * x, u, z) for x, u in inn[1:]] for z in Z]
        cf = lambda i, j: '#ffffff' if cols[band(j)] in ('paint', 'trim') else cols[band(j)]
        gf = lambda i, j: cols[band(j)] if cols[band(j)] in ('paint', 'trim') else 'metal'
        hole = lambda i, j: (j == 3 and inside(mid[i], wins)) or (1 <= j <= 4 and inside(mid[i], doors))
        quadstrip(k, rows, '#ffffff', skip=hole, colors=cf, groups=gf, flip=s < 0)
        if inner: quadstrip(k, ri, inner, skip=lambda i, j: hole(i, j + 1), flip=s > 0, colors=lambda i, j: inner if j != 7 else '#f4f3ea')
        for c, w in wins:
            u0, u1 = lo + wb, lo + wt; x = s * (W / 2 - .02)
            quadstrip(k, [[(x, u0, c - w / 2), (x - s * .02, u1, c - w / 2)], [(x, u0, c + w / 2), (x - s * .02, u1, c + w / 2)]], '#ffffff', 'glass', flip=s < 0)
            for u in (u0, u1): k.box(s * (W / 2 - .055), u, c, .13, .05, w + .05, DARK, bevel=.012, seg=1)
            for e in (-1, 1): k.box(s * (W / 2 - .055), (u0 + u1) / 2, c + e * w / 2, .13, u1 - u0, .05, DARK, bevel=.012, seg=1)
        for c, w in doors:
            u0, u1 = lo - .02, lo + wt + .20
            for e in (-1, 1): k.box(s * (W / 2 - .05), (u0 + u1) / 2, c + e * (w / 2 + .02), .14, u1 - u0, .05, STEEL, 'metal', bevel=.012, seg=1)
            k.box(s * (W / 2 - .05), u1, c, .14, .07, w + .08, STEEL, 'metal', bevel=.012, seg=1); k.box(s * (W / 2 - .06), lo + .012, c, .18, .024, w, '#c9b04e', bevel=0, seg=0); k.box(s * (W / 2 - .13), u1 + .10, c, .05, .16, w * .9, '#20303a', bevel=.01, seg=1); k.box(s * (W / 2 - .158), u1 + .10, c, .006, .05, w * .8, '#ffffff', 'paint', bevel=0, seg=0)
    k.box(0, lo - .06, (end0 + end1) / 2, W - .24, .12, end1 - end0, FLOOR, bevel=0, seg=0); k.box(0, lo - .42, (end0 + end1) / 2, W - .6, .5, (end1 - end0) * .84, '#2c3236', bevel=.05, seg=1)
    for z in (end0 + 2.9, end1 - (2.9 if not nose else 1.0)):  # bogies
        for s in (-1, 1):
            k.box(s * .92, .48, z, .20, .30, 2.9, '#2a2f33', bevel=.05, seg=1)
            for q in (-1.05, 1.05): k.lathe([(0, -.07), (.40, -.07), (.43, -.03), (.43, .03), (.40, .07), (0, .07)], 'x', (s * .76, .43, z + q), 18, '#4b5358', 'metal')
    ends = [end0] + ([] if nose else [end1])
    for z in ends:  # end walls with a gangway
        e = 1 if z > 0 else -1; g = .62
        ring = [(-x, u) for x, u in base] + [(x, u) for x, u in base[::-1]][1:]; b = bmesh.new()
        for a, c in zip(ring, ring[1:]):
            q = lambda p: (max(-g, min(g, p[0])), max(lo, min(lo + 2.02, p[1])))
            vs = [b.verts.new(G((*a, z))), b.verts.new(G((*c, z))), b.verts.new(G((*q(c), z))), b.verts.new(G((*q(a), z)))]
            try: b.faces.new(vs if e < 0 else vs[::-1])
            except ValueError: pass
        bmesh.ops.solidify if False else None; k._take(b, cols[1] if cols[1] not in ('paint', 'trim') else WHITE, 'metal')
        k.box(-(W / 4 + .28), lo + 1.0, z - e * .08, W / 2 - .66, 2.0, .06, inner or GREYL, bevel=0, seg=0); k.box(W / 4 + .28, lo + 1.0, z - e * .08, W / 2 - .66, 2.0, .06, inner or GREYL, bevel=0, seg=0); k.box(0, lo + 2.22, z - e * .08, W - .5, .42, .06, inner or GREYL, bevel=0, seg=0)
        for s in (-1, 1): k.box(s * .72, lo + 1.0, z + e * .22, .16, 2.1, .44, '#24292c', bevel=.03, seg=1)
        k.box(0, lo + 2.12, z + e * .22, 1.6, .16, .44, '#24292c', bevel=.03, seg=1); k.box(0, lo - .02, z + e * .22, 1.6, .08, .44, '#3a4044', bevel=.02, seg=1)
    strips(k, H - .05, end0, end1, light)
    if name.endswith('_in'): k = Kit(); seats(k, end0, end1); return k.object(name, 34)
    if nose: nose['make'](k, base, end1, L / 2, inn)
    for z in [end0 + 2 + i * 4.2 for i in range(int((end1 - end0 - 3) / 4.2) + 1)]: k.box(0, H + .10, z, 1.5, .26, 2.3, '#a9b0b0', 'metal', bevel=.05, seg=1)
    return k.object(name, 34)
def strips(k, H, z0, z1, xs=(-.62, .62), drop=.17):
    for x in xs: k.box(x, H - drop, (z0 + z1) / 2, .16, .03, z1 - z0 - .5, '#ffffff', 'lamp', bevel=0, seg=0)
def poles(k, lo, H, Z, x=.0, straps=(-.72, .72), z0=0, z1=0):
    for z in Z: k.tube([(x, lo, z), (x, H - .16, z)], .021, '#cfd5d4', 'chrome', 8, caps=False)
    for s in straps:
        k.tube([(s, H - .42, z0), (s, H - .42, z1)], .016, '#cfd5d4', 'chrome', 6)
        n = int((z1 - z0) / .55)
        for i in range(n): z = z0 + (i + .5) * (z1 - z0) / n; k.box(s, H - .54, z, .012, .20, .025, '#2a2f31', bevel=0, seg=0); k.tube([(s, H - .64 + math.cos(t) * .055 - .05, z + math.sin(t) * .055) for t in [i2 / 7 * 2 * PI for i2 in range(7)]], .010, '#e8e4d8', 'matte', 4, True)
def bench(k, s, W, lo, c, w, n, col, col2='#e9e4d6'):
    """Side seats with a scooped back, facing the aisle."""
    x = s * (W / 2 - .34)
    for i in range(n):
        z = c - w / 2 + (i + .5) * w / n; q = w / n - .03
        k.box(x, lo + .43, z, .44, .07, q, col, bevel=.03, seg=2); k.box(s * (W / 2 - .16), lo + .74, z, .06, .52, q, col, bevel=.025, seg=2, rot=(0, 0, s * .10))
    k.box(x + s * .06, lo + .20, c, .30, .36, w, '#59626a', bevel=.02, seg=1)
    for e in (-1, 1): k.tube([(x - s * .20, lo + .40, c + e * (w / 2 + .02)), (x - s * .20, lo + 1.05, c + e * (w / 2 + .02)), (s * (W / 2 - .14), lo + 1.05, c + e * (w / 2 + .02))], .016, '#cfd5d4', 'chrome', 6); k.box(s * (W / 2 - .28), lo + .74, c + e * (w / 2 + .02), .28, .56, .02, '#ffffff', 'glass', bevel=0, seg=0)
def row(k, lo, z, xs, col, head='#ecebe4', face=1):
    """A row of forward-facing reclining seats."""
    for x in xs:
        k.box(x, lo + .42, z, .43, .11, .44, col, bevel=.035, seg=1); k.box(x, lo + .80, z - face * .24, .42, .72, .12, col, bevel=.045, seg=1, rot=(-face * .13, 0, 0)); k.box(x, lo + 1.12, z - face * .235, .34, .17, .13, head, bevel=.04, seg=1, rot=(-face * .13, 0, 0)); k.box(x + .235, lo + .60, z - .01, .045, .05, .36, '#5b6266', bevel=.015, seg=1)
    k.box(sum(xs) / len(xs), lo + .20, z, (max(xs) - min(xs)) + .2, .30, .30, '#4b5256', bevel=.02, seg=1)
def windscreen(k, W, lo, H, z0, z1, n=9, color=None, dark=DARK, rake=.62, under=.30, lamps=True, sides=None, chin=.8):
    pass
def blunt(style):
    """Cab end of a metro or commuter train: a dark mask with a big window, lamps and a destination box."""
    def make(k, base, a, b, inn):
        W = base[1][0] * 2; lo = base[1][1] + .05; H = base[-1][1]; N = 7; rows = []
        for i in range(N + 1):
            t = i / N; z = a + (b - a) * t; sx = 1 - .16 * t ** 2.2; top = 1 - (.20 if style == 'metro' else .30) * t ** 2.4
            rows.append([(x * sx, (u - lo) * (top if u > lo + 1.0 else 1) + lo - (0 if u > lo else .06 * t), z - (.0 if u < lo + 1 else (u - lo - 1) * .30 * t)) for x, u in base])
        for s in (-1, 1):
            R = [[(s * x, u, z) for x, u, z in r] for r in rows]
            quadstrip(k, R, WHITE, flip=s < 0, colors=lambda i, j: '#ffffff' if (j in (1, 2) and i < 4) else (DARK if j in (3, 4) and i >= 2 else WHITE if style != 'metro' else STEEL), groups=lambda i, j: 'paint' if (j == 2 and i < 5) else 'metal')
        e = rows[-1]; ring = [(-x, u, z) for x, u, z in e] + [(x, u, z) for x, u, z in e[::-1]][1:]; bm = bmesh.new(); c = bm.verts.new(G((0, lo + 1.0, b + .16))); V = [bm.verts.new(G(p)) for p in ring]
        for i in range(len(V) - 1): bm.faces.new((c, V[i + 1], V[i]) if False else (c, V[i], V[i + 1]))
        bm.faces.new((c, V[-1], V[0])); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); k._take(bm, '#ffffff', 'trim')
        w = W * .84
        k.box(0, lo + 1.52, b + .02, w * .80, .84, .10, '#ffffff', 'glass', bevel=.10, seg=3, rot=(-.16, 0, 0)); k.box(0, lo + 2.13, b - .10, w * .62, .20, .12, '#151b1f', bevel=.03, seg=1); k.box(0, lo + 2.13, b - .035, w * .52, .11, .012, '#ffffff', 'lamp', bevel=0, seg=0)
        k.box(0, lo + .52, b + .03, w * .90, .44, .16, WHITE if style != 'metro' else STEEL, 'metal', bevel=.06, seg=2); k.box(0, lo + .84, b + .06, w * .88, .07, .12, '#ffffff', 'paint', bevel=.02, seg=1)
        for s in (-1, 1): k.box(s * w * .36, lo + .60, b + .115, .34, .13, .05, '#ffffff', 'lamp', bevel=.03, seg=2); k.box(s * w * .36, lo + .40, b + .115, .30, .08, .05, '#ffffff', 'rear', bevel=.02, seg=1)
        k.box(0, lo - .22, b - .02, w * .72, .36, .5, '#2a3034', bevel=.08, seg=2); k.box(0, lo + .02, b + .22, .34, .26, .46, '#3a4146', 'metal', bevel=.05, seg=1)
        k.box(0, lo + 1.1, a + .02, W - .3, 2.2, .06, GREYL, bevel=0, seg=0); k.box(0, lo + 1.35, a - .02, 1.0, .9, .05, '#ffffff', 'glass', bevel=0, seg=0)
    return make
def duck(k, base, a, b, inn):
    """Long wedge nose of a high-speed train."""
    lo = base[1][1] + .05; H = base[-1][1]; N = 22; rows = []; L = b - a
    for i in range(N + 1):
        t = i / N; z = a + L * (t ** .94); hs = (1 - t ** 1.9) ** .72 if t < 1 else 0; w = (1 - .10 * t - .52 * max(0, t - .45) ** 1.7 / .55 ** 1.7); H2 = lo + .10 + (H - lo - .10) * (.16 + .84 * hs) if t < 1 else lo + .22
        r = []
        for x, u in base: v = (u - lo) / (H - lo); r.append((x * w * (1 if t < .93 else 1 - (t - .93) * 3.4), lo + (H2 - lo) * v if u > lo else u + .02 * t, z))
        rows.append(r)
    col = lambda i, j: '#ffffff' if j == 2 else (WHITE if j != 0 else GREYD)
    for s in (-1, 1): quadstrip(k, [[(s * x, u, z) for x, u, z in r] for r in rows], WHITE, 'metal', flip=s < 0, colors=lambda i, j: '#20272b' if (9 <= i <= 12 and j >= 5) else col(i, j), groups=lambda i, j: 'glass' if (9 <= i <= 12 and j >= 5) else 'paint' if j == 2 else 'metal')
    e = rows[-1]; bm = bmesh.new(); V = [bm.verts.new(G(p)) for p in [(-x, u, z) for x, u, z in e] + [(x, u, z) for x, u, z in e[::-1]][1:]]; bm.faces.new(V); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); k._take(bm, WHITE, 'metal')
    for s in (-1, 1):
        k.box(s * .92, lo + .62, b - 1.55, .34, .12, 1.0, '#ffffff', 'lamp', bevel=.05, seg=2, rot=(.30, s * .24, 0)); k.box(s * .98, lo + .46, b - 1.50, .30, .05, .9, '#ffffff', 'rear', bevel=.02, seg=1, rot=(.30, s * .24, 0))
    k.box(0, lo - .26, a + L * .45, 2.5, .40, L * .86, GREYD, 'metal', bevel=.10, seg=2); k.box(0, lo + 1.1, a + .02, 2.9, 2.2, .06, GREYL, bevel=0, seg=0)
def metro_seats(k, a, b):
    lo, H, W = 1.02, 3.56, 2.98
    poles(k, lo, H, [z for z in (-8.2, -2.75, 2.75, 8.2) if a + 1 < z < b - .5] + [-5.5 + .0, 0, 5.5], z0=a + .6, z1=b - .4)
    for s in (-1, 1):
        for c, w, n in ((-8.15, 2.7, 6), (-2.75, 3.6, 8), (2.75, 3.6, 8), (8.15, 2.7, 6)):
            if c + w / 2 < b - .1: bench(k, s, W, lo, c, w, n, '#ffffff' if False else '#3f6f86' if (abs(c) < 3) else '#c9803c')
            k.box(s * (W / 2 - .30), H - .30, c, .40, .24, w + .6, '#f1efe6', bevel=.05, seg=1, rot=(0, 0, s * .5))
def tra_seats(k, a, b):
    lo, H = 1.12, 3.72; z = a + 2.6
    while z < b - 1.9: row(k, lo, z, (-1.12, -.63), '#356a75'); row(k, lo, z, (1.12, .63), '#356a75'); z += .96
    for s in (-1, 1): k.box(s * 1.16, lo + 1.98, (a + b) / 2, .44, .05, b - a - 4.6, '#d9dcd6', 'metal', bevel=.015, seg=1); k.tube([(s * .93, lo + 2.0, a + 2.3), (s * .93, lo + 2.0, b - 2.3)], .016, '#cfd5d4', 'chrome', 6)
def hsr_seats(k, a, b):
    lo, H = 1.22, 3.62; z = a + 2.4
    while z < b - 1.7: row(k, lo, z, (-1.36, -.88, -.40), '#37556e'); row(k, lo, z, (.92, 1.40), '#37556e'); z += 1.02
    for s in (-1, 1): k.box(s * 1.36, lo + 1.92, (a + b) / 2, .46, .06, b - a - 4.0, '#e6e6df', 'metal', bevel=.02, seg=1)
M_DOORS = [(-5.5, 1.34), (0, 1.34), (5.5, 1.34)]; M_WINS = [(-8.1, 1.9), (-2.75, 2.7), (2.75, 2.7)]
def metro_mid(part=''): return coach('metro_mid' + part, 20, 2.98, 3.62, 1.02, M_WINS + [(8.1, 1.9)], M_DOORS, (GREYD, STEEL, STEEL, 'paint', '#b9c0c0'), '#eceae2', metro_seats)
def metro_cab(part=''): return coach('metro_cab' + part, 20, 2.98, 3.62, 1.02, M_WINS, M_DOORS, (GREYD, STEEL, STEEL, 'paint', '#b9c0c0'), '#eceae2', metro_seats, nose={'len': 2.6, 'make': blunt('metro')})
def tra_mid(part=''): return coach('tra_mid' + part, 20, 2.9, 3.78, 1.12, [(-7.0 + i * 1.95, 1.45) for i in range(8)], [(-8.9, .94), (8.9, .94)], ('#2b3236', WHITE, '#23292d', WHITE, '#d6d9d5'), '#ece8dc', tra_seats)
def tra_cab(part=''): return coach('tra_cab' + part, 20, 2.9, 3.78, 1.12, [(-7.0 + i * 1.95, 1.45) for i in range(6)], [(-8.9, .94)], ('#2b3236', WHITE, '#23292d', WHITE, '#d6d9d5'), '#ece8dc', tra_seats, nose={'len': 4.6, 'make': blunt('tra')})
def hsr_mid(part=''): return coach('hsr_mid' + part, 25, 3.38, 3.65, 1.22, [(-9.2 + i * 2.04, 1.35) for i in range(10)], [(-11.3, .92), (11.3, .92)], (GREYD, WHITE, WHITE, WHITE, WHITE), '#efece2', hsr_seats, wb=.92, wt=1.56)
def hsr_cab(part=''): return coach('hsr_cab' + part, 27, 3.38, 3.65, 1.22, [(-10.2 + i * 2.04, 1.35) for i in range(6)], [(-12.3, .92)], (GREYD, WHITE, WHITE, WHITE, WHITE), '#efece2', hsr_seats, nose={'len': 10.4, 'make': duck}, wb=.92, wt=1.56)
def leaf(name, w, h, wh, c, stripe):
    def f():
        k = Kit(); k.box(0, h / 2, 0, .05, h, w, c, 'metal', bevel=.02, seg=1); u = h * .62
        k.box(.0, u, 0, .062, wh, w * .66, '#ffffff', 'glass', bevel=.05, seg=2); [k.box(0, u + e * wh / 2, 0, .066, .03, w * .68, DARK, bevel=0, seg=0) for e in (-1, 1)]; [k.box(0, u, e * w * .335, .066, wh, .03, DARK, bevel=0, seg=0) for e in (-1, 1)]
        if stripe: k.box(0, h * .30, 0, .064, .09, w, '#ffffff', 'paint', bevel=0, seg=0)
        k.box(0, .10, 0, .062, .10, w * .9, '#c9b04e', bevel=0, seg=0); return k.object(name)
    f.__name__ = name; return f
# ---- track: one 12 m bay, both ways. Rail top is the origin; the deck is 8.4 m above the street.
def track_span():
    k = Kit(); L = 12.16
    prof = [(-4.6, -.30), (-4.6, -.62), (-3.0, -.86), (-2.1, -2.05), (2.1, -2.05), (3.0, -.86), (4.6, -.62), (4.6, -.30)]
    quadstrip(k, [[(x, u, z) for x, u in prof] for z in (-L / 2, L / 2)], '#b6b6ab', closed=True)
    for s in (-1, 1):
        k.box(s * 4.52, .22, 0, .16, 1.05, L, '#c2c1b6', bevel=.02, seg=1); k.box(s * 4.52, .76, 0, .24, .07, L, '#d2d0c4', bevel=.02, seg=1)
        k.box(s * 3.95, -.20, 0, .5, .22, L, '#a5a69c', bevel=.02, seg=1)
        for r in (-.72, .72):
            k.box(s * 2.1 + r, -.09, 0, .07, .16, L, '#6d5f54', 'metal', bevel=0, seg=0); k.box(s * 2.1 + r, -.012, 0, .072, .024, L, '#c9cdcc', 'chrome', bevel=0, seg=0)
        for i in range(20): k.box(s * 2.1, -.21, -L / 2 + (i + .5) * L / 20, 2.35, .12, .26, '#8d8e86', bevel=0, seg=0)
    return k.object('track_span')
def track_pier():
    k = Kit()
    quadstrip(k, [[(x, u, z) for x, u in [(-3.3, -2.06), (-3.3, -2.55), (-1.15, -3.9), (1.15, -3.9), (3.3, -2.55), (3.3, -2.06)]] for z in (-.95, .95)], '#b0b0a5', closed=True)
    for e in (-1, 1): b = bmesh.new(); vs = [b.verts.new(G((x, u, e * .95))) for x, u in [(-3.3, -2.06), (-3.3, -2.55), (-1.15, -3.9), (1.15, -3.9), (3.3, -2.55), (3.3, -2.06)]]; b.faces.new(vs); bmesh.ops.recalc_face_normals(b, faces=b.faces); k._take(b, '#b0b0a5', 'matte')
    k.lathe([(1.18, -3.7), (1.12, -4.4), (1.12, -8.2), (1.35, -8.3), (1.35, -8.7)], seg=20, color='#aeaea3'); k.box(0, -8.25, 0, 3.2, .6, 3.2, '#9b9c93', bevel=.06, seg=1)
    for u in (-7.5, -7.1, -6.7): k.lathe([(1.13, u), (1.135, u), (1.135, u + .2), (1.13, u + .2)], seg=20, color='#d8b13a' if u != -7.1 else '#22282b')
    return k.object('track_pier')
def track_mast():
    k = Kit(); c = '#8b9592'
    for s in (-1, 1): k.box(s * 4.5, 3.4, 0, .22, 6.6, .22, c, 'metal', bevel=.02, seg=1)
    for u in (6.3, 5.8): k.box(0, u, 0, 9.2, .09, .09, c, 'metal', bevel=0, seg=0)
    for i in range(9): k.tube([(-4.4 + i * .98, 5.8 if i % 2 else 6.3, 0), (-4.4 + (i + 1) * .98, 6.3 if i % 2 else 5.8, 0)], .03, c, 'metal', 4)
    for s in (-1, 1): k.tube([(s * 2.1, 5.8, 0), (s * 2.1, 5.3, 0)], .03, c, 'metal', 5); k.box(s * 2.1, 4.95, 0, 1.4, .05, .05, c, 'metal', bevel=0, seg=0); k.lathe([(.05, 0), (.10, .06), (.05, .12), (.10, .18), (.05, .24)], at=(s * 2.1, 5.04, 0), seg=8, color='#7a4a38')
    return k.object('track_mast')
def stairs(k, x, z, dz, u0, u1, w, side):
    n = 26; H = u1 - u0
    for i in range(n): k.box(x, u0 + H * (i + .5) / n - .04, z + dz * (i + .5) / n, w, H / n + .06, abs(dz) / n + .03, '#b9b8ac', bevel=0, seg=0)
    for s in (-1, 1): k.box(x + s * w / 2, (u0 + u1) / 2 + .55, z + dz / 2, .05, .95, math.hypot(dz, H), '#ffffff', 'glass', bevel=0, seg=0, rot=(-math.atan2(H, dz), 0, 0)); k.tube([(x + s * w / 2, u0 + 1.05, z), (x + s * w / 2, u1 + 1.05, z + dz)], .035, '#cfd5d4', 'chrome', 6)
def platform(k, L, PW=4.4, edge=3.72, gates=None, tile='#c9c6b8', back='#e4e1d5', pf=1.02, sign='#ffffff'):
    """Side platforms either side of two tracks. gates: list of door centres for platform screen doors."""
    for s in (-1, 1):
        cx = s * (edge + PW / 2); k.box(cx, pf - .22, 0, PW, .44, L, '#a9a99e', bevel=.02, seg=1); k.box(cx, pf + .004, 0, PW - .06, .012, L - .06, tile, bevel=0, seg=0)
        k.box(s * (edge + .28), pf + .014, 0, .42, .012, L - .4, '#d8b13a', bevel=0, seg=0); k.box(s * (edge + .03), pf + .014, 0, .07, .012, L, '#f2efe2', bevel=0, seg=0)
        n = int(L / .6)
        for i in range(0, n, 2): k.box(s * (edge + .28), pf + .024, -L / 2 + (i + .5) * L / n, .3, .008, .3, '#c09a2c', bevel=0, seg=0)
        k.box(s * (edge + PW - .06), pf + .62, 0, .10, 1.24, L, back, bevel=.02, seg=1); k.box(s * (edge + PW - .06), pf + 1.27, 0, .16, .06, L, '#8e9896', 'metal', bevel=.015, seg=1)
        for z in [(-L / 2 + 6) + i * 11 for i in range(int((L - 12) / 11) + 1)]:
            bx = s * (edge + PW - .55); k.box(bx, pf + .43, z, .42, .05, 2.6, '#8a6a4b', bevel=.015, seg=1); [k.box(bx, pf + .21, z + e, .34, .42, .06, '#5f6a6d', 'metal', bevel=.01, seg=1) for e in (-1.0, 0, 1.0)]
            k.box(s * (edge + PW - .14), pf + 1.95, z + 4.2, .05, .62, 3.6, '#ffffff', 'paint', bevel=.01, seg=1); k.box(s * (edge + PW - .175), pf + 1.95, z + 4.2, .03, .44, 3.3, '#f4f2e8', bevel=0, seg=0)
            k.lathe([(0, 0), (.21, 0), (.24, .05), (.24, .80), (.20, .84), (0, .84)], at=(s * (edge + PW - .5), pf, z + 2.0), seg=14, color='#77827f', group='metal')
        if gates:
            zs = sorted(gates); last = -L / 2 + 1
            for g in zs + [None]:
                a, b = last, (g - .78 if g is not None else L / 2 - 1)
                if b - a > .1: k.box(s * (edge + .12), pf + .66, (a + b) / 2, .06, 1.06, b - a, '#ffffff', 'glass', bevel=0, seg=0); k.box(s * (edge + .12), pf + .10, (a + b) / 2, .16, .20, b - a, '#aeb6b5', 'metal', bevel=.02, seg=1); k.box(s * (edge + .12), pf + 1.24, (a + b) / 2, .16, .12, b - a, '#aeb6b5', 'metal', bevel=.03, seg=1)
                if g is not None: last = g + .78; [k.box(s * (edge + .12), pf + .66, g + e * .82, .18, 1.32, .10, '#7f8a8a', 'metal', bevel=.02, seg=1) for e in (-1, 1)]
def st_metro():
    k = Kit(); L = 66; PF = 1.02; gates = [c + d for c in (-20, 0, 20) for d in (-5.5, 0, 5.5)]; platform(k, L, gates=gates)
    k.box(0, -1.25, 0, 17.0, 1.4, L, '#b4b4a9', bevel=.05, seg=1)
    for s in (-1, 1):
        for i in range(9):  # curved ribs carrying a two-tone roof
            z = -L / 2 + 1 + i * (L - 2) / 8; P = [(s * 8.0, PF, z), (s * 8.15, PF + 2.4, z), (s * 7.2, PF + 4.0, z), (s * 4.6, PF + 5.0, z), (s * 1.6, PF + 5.35, z)]; k.tube(smoothpath(P, 14), .11, '#dfe3e0', 'metal', 6)
        prof = [(8.9, 3.0), (8.2, 3.75), (7.0, 4.45), (5.4, 4.95), (3.6, 5.28), (1.7, 5.45)]
        quadstrip(k, [[(s * x, PF + u, z) for x, u in prof] for z in np.linspace(-L / 2 - 1, L / 2 + 1, 23)], '#eef0ec', 'metal', flip=s < 0, skip=lambda i, j: i % 3 == 1 and j in (1, 2)); quadstrip(k, [[(s * x, PF + u - .07, z) for x, u in prof] for z in np.linspace(-L / 2 - 1, L / 2 + 1, 23)], '#d9d5c6', flip=s > 0, skip=lambda i, j: i % 3 == 1 and j in (1, 2))
        quadstrip(k, [[(s * x, PF + u + .02, z) for x, u in prof[1:4]] for z in np.linspace(-L / 2 - 1, L / 2 + 1, 23)], '#ffffff', 'glass', flip=s < 0, skip=lambda i, j: i % 3 != 1)
        k.box(s * 8.92, PF + 2.95, 0, .16, .32, L + 2, '#ffffff', 'paint', bevel=.03, seg=1); k.box(s * 5.7, PF + 4.35, 0, .22, .06, L - 6, '#ffffff', 'lamp', bevel=0, seg=0)
        k.box(s * 8.3, -.40, 0, .22, 1.6, L, '#ffffff', 'paint', bevel=.03, seg=1); k.box(s * 8.36, -.40, 0, .16, 1.2, L - 1, '#d9d9cf', bevel=.02, seg=1)
        for i in range(6): z = -L / 2 + 5.5 + i * 11; k.box(s * 6.4, -5.0, z, 1.1, 7.0, 1.1, '#aeaea3', bevel=.08, seg=2)
        # concourse box below the tracks, with stairs down to the street on both sides
        k.box(s * 6.0, -3.2, s * 12, 5.0, 2.7, 22, '#ffffff', 'glass', bevel=.04, seg=1); [k.box(s * 6.0, -3.2 + e * 1.42, s * 12, 5.3, .22, 22.3, '#e6e6de', 'metal', bevel=.04, seg=1) for e in (-1, 1)]; [k.box(s * 8.52, -3.2, s * 12 - 11 + j * 2.75, .10, 2.7, .10, '#5f6b6c', 'metal', bevel=0, seg=0) for j in range(9)]
        k.box(s * 6.0, -4.55, s * 12, 4.8, .05, 21.6, '#ffe9bd', 'lamp', bevel=0, seg=0)
        stairs(k, s * 7.2, s * 1.0 - s * 13.5, s * 13.0, -8.2, -4.6, 2.2, s); k.box(s * 7.2, -4.3, s * -5.6, 2.9, .10, 15.6, '#e6e6de', 'metal', bevel=.03, seg=1)
    return k.object('st_metro')
def st_rail():
    k = Kit(); L = 108; PF = 1.10; platform(k, L, PW=5.4, tile='#bdb9aa', back='#d7cfba', pf=PF); k.box(0, -1.25, 0, 18.8, 1.4, L, '#b4b4a9', bevel=.05, seg=1)
    for s in (-1, 1):
        for i in range(13):
            z = -L / 2 + 3 + i * (L - 6) / 12; k.box(s * 7.6, PF + 2.0, z, .30, 4.0, .30, '#4f6b63', 'metal', bevel=.03, seg=1); k.tube([(s * 7.6, PF + 3.1, z), (s * 5.4, PF + 4.05, z)], .07, '#4f6b63', 'metal', 6); k.tube([(s * 7.6, PF + 3.1, z), (s * 9.2, PF + 3.75, z)], .07, '#4f6b63', 'metal', 6); k.box(s * 6.6, PF + 4.1, z, 6.0, .16, .16, '#4f6b63', 'metal', bevel=.02, seg=1)
        for a, b, c in (((3.5, 4.55), (6.6, 4.95), '#7d4a3a'), ((6.6, 4.95), (9.7, 4.0), '#8a5342')):
            quadstrip(k, [[(s * a[0], PF + a[1], z), (s * b[0], PF + b[1], z)] for z in np.linspace(-L / 2, L / 2, 28)], c, flip=s < 0); quadstrip(k, [[(s * a[0], PF + a[1] - .12, z), (s * b[0], PF + b[1] - .12, z)] for z in np.linspace(-L / 2, L / 2, 28)], '#d8ccb0', flip=s > 0)
        [k.box(s * 6.6, PF + 5.0 - 0 * i, -L / 2 + (i + .5) * L / 54, 6.3, .02, .06, '#6d4032', bevel=0, seg=0) for i in range(0)]
        k.box(s * 5.6, PF + 3.95, 0, .2, .06, L - 8, '#ffffff', 'lamp', bevel=0, seg=0)
        for i in range(8): z = -L / 2 + 8 + i * 13.1; k.box(s * 6.9, -5.0, z, 1.2, 7.0, 1.2, '#aeaea3', bevel=.08, seg=2)
        k.box(s * 9.2, -.4, 0, .22, 1.6, L, '#c9b48f', bevel=.03, seg=1); stairs(k, s * 7.9, -s * 14, s * 13, -8.2, -1.9, 2.2, s)
        for i in range(5): z = -40 + i * 20; k.lathe([(0, -.05), (.42, -.05), (.44, 0), (.42, .05), (0, .05)], 'o', (s * 5.2, PF + 3.2, z), 20, '#f3efe2'); [k.box(s * 5.2 + dx, PF + 3.2 + du, z + e * .056, .035 if dx == 0 else .22, .24 if dx == 0 else .035, .006, DARK, bevel=0, seg=0) for dx, du in ((0, .1), (.1, 0)) for e in (-1, 1)]; k.box(s * 5.2, PF + 3.75, z, .05, .7, .05, '#4f6b63', 'metal', bevel=0, seg=0)
    return k.object('st_rail')
def st_hsr():
    k = Kit(); L = 136; PF = 1.24; platform(k, L, PW=6.2, edge=3.86, tile='#cfcdc2', back='#dfe3e0', pf=PF); k.box(0, -1.3, 0, 21, 1.5, L, '#c2c3ba', bevel=.05, seg=1); n = 15
    def rf(z): return 1 + .16 * math.cos(z / (L / 2) * PI / 2)
    Z = np.linspace(-L / 2 - 4, L / 2 + 4, 33); prof = [(-14.5, 5.0), (-12, 7.0), (-8, 9.0), (-4, 10.1), (0, 10.4), (4, 10.1), (8, 9.0), (12, 7.0), (14.5, 5.0)]
    sky = lambda i, j: j in (3, 4) and i % 2 == 0
    quadstrip(k, [[(x, u * rf(z), z) for x, u in prof] for z in Z], '#e9ecea', 'metal', flip=True, skip=sky); quadstrip(k, [[(x * .995, u * rf(z) - .22, z) for x, u in prof] for z in Z], '#dcd6c6', skip=sky); quadstrip(k, [[(x, u * rf(z) + .02, z) for x, u in prof[3:6]] for z in Z], '#ffffff', 'glass', flip=True, skip=lambda i, j: i % 2)
    for i in range(n):
        z = -L / 2 + 2 + i * (L - 4) / (n - 1); f = rf(z)
        k.tube(smoothpath([(x, u * f - .42, z) for x, u in prof], 24), .15, '#f4f5f2', 'metal', 6)
        for s in (-1, 1): k.tube([(s * 9.6, PF, z), (s * 10.4, 4.2, z), (s * 11.6, 6.8 * f - .4, z)], .20, '#f4f5f2', 'metal', 8); k.tube([(s * 10.4, 4.2, z), (s * 7.4, 8.8 * f - .4, z)], .13, '#f4f5f2', 'metal', 6); k.box(s * 8.4, -5.0, z, 1.4, 7.0, 1.4, '#aeaea3', bevel=.1, seg=2)
    for s in (-1, 1):
        k.box(s * 10.5, -.4, 0, .22, 1.8, L, '#e4e5df', bevel=.03, seg=1); k.box(s * 10.62, -.1, 0, .06, .3, L, '#ffffff', 'paint', bevel=0, seg=0); k.box(s * 7.4, 7.2, 0, .3, .08, L - 10, '#ffffff', 'lamp', bevel=0, seg=0)
        k.box(s * 13.0, -5.1, 0, 6.6, 6.2, 60, '#ffffff', 'glass', bevel=.05, seg=1); k.box(s * 13.0, -1.9, 0, 7.6, .4, 61.5, '#eef0ec', 'metal', bevel=.1, seg=2); [k.box(s * 16.32, -5.1, -30 + j * 3, .12, 6.2, .12, '#7b8786', 'metal', bevel=0, seg=0) for j in range(21)]; k.box(s * 13.0, -8.1, 0, 6.8, .1, 60, '#d6d3c6', bevel=0, seg=0); k.box(s * 13, -2.2, 0, 5.4, .06, 54, '#ffe9bd', 'lamp', bevel=0, seg=0)
        k.box(s * 16.5, -3.0, 0, .2, 1.1, 16, '#ffffff', 'paint', bevel=.03, seg=1); stairs(k, s * 9.0, -s * 40, s * 14, -8.2, -2.0, 2.6, s)
    return k.object('st_hsr')
def st_gate():
    """Street entrance: glass canopy over an escalator head, with a totem."""
    k = Kit(); k.box(0, .06, 0, 4.4, .12, 6.6, '#c4c1b4', bevel=.02, seg=1)
    for s in (-1, 1):
        k.box(s * 2.0, 1.3, -.3, .06, 2.3, 5.4, '#ffffff', 'glass', bevel=0, seg=0); [k.box(s * 2.0, 1.45, -3.0 + i * 1.35, .10, 2.7, .10, '#dfe3e0', 'metal', bevel=.01, seg=1) for i in range(5)]; k.box(s * 2.0, .16, -.3, .16, .2, 5.6, '#8e9896', 'metal', bevel=.02, seg=1)
    k.box(0, 1.3, -3.0, 4.0, 2.3, .06, '#ffffff', 'glass', bevel=0, seg=0)
    quadstrip(k, [[(x, 2.95 + .34 * math.cos(x / 2.7 * PI / 2) + .10 * (z / 3.4), z) for x in np.linspace(-2.7, 2.7, 9)] for z in (-3.6, 0, 4.0)], '#eef0ec', 'metal', flip=True); quadstrip(k, [[(x, 2.88 + .34 * math.cos(x / 2.7 * PI / 2) + .10 * (z / 3.4), z) for x in np.linspace(-2.7, 2.7, 9)] for z in (-3.6, 0, 4.0)], '#e0dccd')
    k.box(0, 2.78, 3.6, 4.6, .52, .14, '#ffffff', 'paint', bevel=.03, seg=1); k.box(0, 2.78, 3.69, 3.9, .34, .03, '#f6f4ea', bevel=0, seg=0); k.box(0, 2.84, 0, .2, .05, 4.6, '#ffffff', 'lamp', bevel=0, seg=0)
    for s in (-1, 1):  # escalator pair going down into the floor
        k.box(s * .85, .55, -1.2, .10, .85, 3.0, '#ffffff', 'glass', bevel=0, seg=0); k.tube([(s * .85, 1.0, .5), (s * .85, 1.0, -2.6)], .045, '#23282b', 'matte', 6); k.box(s * .85, .18, -1.2, .22, .16, 3.2, '#9aa3a2', 'metal', bevel=.02, seg=1)
    k.box(0, .135, -1.1, 1.5, .03, 2.7, '#30363a', bevel=0, seg=0); [k.box(0, .155, -2.3 + i * .24, 1.4, .014, .05, '#7c8586', 'metal', bevel=0, seg=0) for i in range(11)]
    k.box(2.65, 1.5, 3.2, .16, 3.0, .7, '#2a3336', bevel=.03, seg=1); [k.box(2.65 + e * .085, 2.2, 3.2, .01, 1.0, .56, '#ffffff', 'paint', bevel=0, seg=0) for e in (-1, 1)]; [k.box(2.65 + e * .085, 1.0, 3.2, .01, .9, .56, '#efece0', bevel=0, seg=0) for e in (-1, 1)]
    k.box(-1.35, .60, 1.5, .5, .96, .34, '#cfd4d2', 'metal', bevel=.05, seg=2); k.box(-1.35, 1.02, 1.64, .36, .22, .03, '#7fd0c4', 'lamp', bevel=0, seg=0, rot=(-.5, 0, 0))
    return k.object('st_gate')
def tunnel():
    """12 m of bored tunnel for the sections below ground."""
    k = Kit(); L = 12.05; A = [math.radians(a) for a in range(-52, 233, 15)]; R = 5.1
    P = [(math.cos(a) * R, 1.7 + math.sin(a) * R) for a in A]; quadstrip(k, [[(x, u, z) for x, u in P] for z in (-L / 2, -L / 2 + .4, 0, L / 2 - .4, L / 2)], '#8c8f88', flip=True); quadstrip(k, [[(x * .985, 1.7 + (u - 1.7) * .985, z) for x, u in P] for z in (-.14, .14)], '#6f736d', flip=True)
    k.box(0, -.45, 0, 8.4, .5, L, '#7c7f78', bevel=0, seg=0)
    for s in (-1, 1):
        for r in (-.72, .72): k.box(s * 2.1 + r, -.09, 0, .07, .16, L, '#6d5f54', 'metal', bevel=0, seg=0); k.box(s * 2.1 + r, -.012, 0, .072, .024, L, '#c9cdcc', 'chrome', bevel=0, seg=0)
        k.box(s * 4.55, .9, 0, .5, .18, L, '#8f918a', bevel=.02, seg=1); k.box(s * 4.78, 3.0, 0, .10, .14, 1.6, '#ffffff', 'lamp', bevel=0, seg=0); [k.tube([(s * 4.86, 2.0 + q * .16, -L / 2), (s * 4.86, 2.0 + q * .16, L / 2)], .045, c, 'matte', 5, caps=False) for q, c in enumerate(('#2b2f31', '#a5392c', '#2b2f31'))]
    return k.object('tunnel')
def build_rail(make, ground):
    for f in (metro_mid, metro_cab, tra_mid, tra_cab, hsr_mid, hsr_cab): make(f, (), .5); make(f, (), .4, '_in')
    for f in (leaf('door_metro', .66, 2.0, .92, STEEL, True), leaf('door_tra', .92, 2.0, .80, WHITE, False), leaf('door_hsr', .90, 1.86, .62, WHITE, False)): make(f, (), .2)
    for f, d in ((track_span, .8), (track_pier, 1.2), (track_mast, .3), (st_metro, 1.6), (st_rail, 1.6), (st_hsr, 2.0), (st_gate, .8), (tunnel, 1.2)): make(f, (), d)
