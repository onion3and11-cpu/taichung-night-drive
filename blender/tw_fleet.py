# V8.0 batch 2: work vehicles, two-wheelers and new craft. Front is +o, the road is u = 0.
RUB, GRIM = '#17191a', '#2b3134'
def prism(k, outline, W, color='#ffffff', group='paint', bevel=.07, seg=3, x=0, narrow=0):
    """Side outline [(o,u)...] pushed across the width, with rounded edges. narrow pulls the top in."""
    b = bmesh.new(); us = [p[1] for p in outline]; lo, hi = min(us), max(us)
    R = [[b.verts.new(G((x + s * (W / 2 - narrow * max(0, (u - lo) / (hi - lo) - .35) / .65), u, o))) for o, u in outline] for s in (-1, 1)]; n = len(outline)
    b.faces.new(R[0]); b.faces.new(R[1][::-1])
    for i in range(n): j = (i + 1) % n; b.faces.new((R[0][i], R[1][i], R[1][j], R[0][j]))
    bmesh.ops.recalc_face_normals(b, faces=b.faces)
    if bevel: bmesh.ops.bevel(b, geom=list(b.edges), offset=bevel, segments=seg, profile=.6, affect='EDGES', clamp_overlap=True)
    return k._take(b, color, group)
def pane(k, pts, group='glass', color='#ffffff', out=None):
    """Flat panel through four points, facing away from the vehicle's middle."""
    b = bmesh.new(); V = [b.verts.new(G(p)) for p in pts]; f = b.faces.new(V); b.normal_update(); c = sum((Vector(G(p)) for p in pts), Vector()) / len(pts); ref = c - Vector(G(out or (0, 1.0, 0)))
    if f.normal.dot(ref) < 0: bmesh.ops.reverse_faces(b, faces=b.faces)
    return k._take(b, color, group)
def framed(k, pts, t=.04, out=None): pane(k, pts, out=out); [k.tube([pts[i], pts[(i + 1) % len(pts)]], t * .5, RUB, 'trim', 4) for i in range(len(pts))]
def tw_wheel(name, r, w, hub='#c9cecd', bolts=6, dual=False):
    def f():
        k = Kit(); k.lathe([(r * .62, w * .42), (r * .86, w * .5), (r * .96, w * .46), (r, w * .34), (r, -w * .34), (r * .96, -w * .46), (r * .86, -w * .5), (r * .62, -w * .42)], 'x', seg=28, color=RUB, group='trim')
        k.lathe([(r * .62, w * .42), (r * .58, w * .44), (r * .54, w * .30), (r * .40, w * (.10 if dual else .34)), (r * .22, w * (.12 if dual else .40)), (0, w * (.12 if dual else .42))], 'x', seg=24, color=hub, group='metal'); k.lathe([(r * .62, -w * .42), (0, -w * .40)], 'x', seg=16, color='#3a4043', group='metal')
        for i in range(bolts): a = i / bolts * 2 * PI; k.lathe([(0, .02), (r * .045, .02), (r * .045, -.02)], 'x', (w * (.14 if dual else .40), math.sin(a) * r * .30, math.cos(a) * r * .30), 6, '#8b9391', 'metal')
        for i in range(8): a = (i + .5) / 8 * 2 * PI; k.box(w * .30, math.sin(a) * r * .47, math.cos(a) * r * .47, .02, r * .10, r * .10, '#15181a', bevel=.01, seg=1, rot=(-a, 0, 0))
        return k.object(name)
    f.__name__ = name; return f
def arches(k, W, at, r, color=RUB):
    for o in at:
        for s in (-1, 1):
            P = [(s * (W / 2 + .012), r + math.sin(a) * (r + .09), o + math.cos(a) * (r + .09)) for a in np.linspace(-.12, PI + .12, 13)]; k.tube(P, .035, color, 'trim', 5)
            b = bmesh.new(); V = [b.verts.new(G((s * (W / 2 + .004), r + math.sin(a) * (r + .08), o + math.cos(a) * (r + .08)))) for a in np.linspace(-.12, PI + .12, 13)]; f = b.faces.new(V); b.normal_update()
            if f.normal.x * s < 0: bmesh.ops.reverse_faces(b, faces=b.faces)
            k._take(b, '#0e1011', 'trim')
def lampset(k, W, u, o, s=1, w=.34, h=.17, rear=False):
    for q in (-1, 1): k.box(q * (W / 2 - w * .62), u, o, w, h, .06, '#ffffff', 'rear' if rear else 'lamp', bevel=.03, seg=2); k.box(q * (W / 2 - w * .62), u, o - (.02 if not rear else -.02), w + .06, h + .06, .05, RUB, 'trim', bevel=.03, seg=1)
def bus():
    k = Kit(); W, L, H = 2.5, 10.6, 3.12; z0, z1 = -L / 2, L / 2
    prism(k, [(z0, .42), (z0 - .02, 2.7), (z0 + .16, H - .04), (z1 - .55, H), (z1 - .20, H - .14), (z1 - .02, 1.15), (z1, .40)], W, bevel=.13, seg=4, narrow=.05)
    k.box(0, .42, 0, W - .1, .34, L - .2, GRIM, bevel=.04, seg=1); X = W / 2 + .004
    for s in (-1, 1):
        for a, b in ((-4.95, -3.72), (-3.62, -2.12), (-2.02, -.52), (-.42, .55) if s > 0 else (-.42, 1.08), (1.95, 2.95) if s > 0 else (1.18, 2.95)): framed(k, [(s * X, 1.32, a), (s * (X - .035), 2.42, a), (s * (X - .035), 2.42, b), (s * X, 1.32, b)])
        framed(k, [(s * X, 1.12, 4.34), (s * (X - .035), 2.42, 4.34), (s * (X - .035), 2.42, 4.98), (s * X, 1.18, 5.06)]) if s < 0 else None
        k.box(s * (X - .01), 1.05, -.2, .02, .20, 9.9, '#f0ede2', bevel=0, seg=0); k.box(s * (X - .008), .86, -.2, .02, .09, 9.9, '#d9a441', bevel=0, seg=0)
    for a, b in ((.62, 1.88), (3.42, 4.72)):  # two folding doors on the kerb side
        for p, q in ((a, (a + b) / 2 - .02), ((a + b) / 2 + .02, b)): framed(k, [(X + .004, .50, p), (X - .03, 2.46, p), (X - .03, 2.46, q), (X + .004, .50, q)], .06)
    framed(k, [(-1.10, 1.10, z1 + .012), (-1.08, 2.40, z1 - .150), (1.08, 2.40, z1 - .150), (1.10, 1.10, z1 + .012)], .06, (0, 1.5, 0)); k.box(0, 2.66, z1 - .20, 1.9, .30, .10, '#12181b', 'trim', bevel=.03, seg=2, rot=(-.12, 0, 0)); k.box(0, 2.66, z1 - .138, 1.5, .18, .01, '#ffffff', 'lamp', bevel=0, seg=0, rot=(-.12, 0, 0))
    framed(k, [(-1.0, 1.7, z0 - .028), (-1.0, 2.5, z0 - .030), (1.0, 2.5, z0 - .030), (1.0, 1.7, z0 - .028)], .05, (0, 1.5, 0)); lampset(k, W, .76, z1 + .01, w=.44, h=.20); lampset(k, W, 1.12, z0 - .01, rear=True, w=.16, h=.46); k.box(0, .55, z1 + .02, 2.3, .22, .12, GRIM, 'trim', bevel=.05, seg=2); k.box(0, .55, z0 - .03, 2.3, .22, .12, GRIM, 'trim', bevel=.05, seg=2)
    [k.box(0, .92 - i * .07, z0 - .026, 1.5, .03, .03, RUB, 'trim', bevel=.01, seg=1) for i in range(5)]; k.box(0, H + .10, -2.6, 1.8, .24, 2.6, '#e6e7e1', 'metal', bevel=.09, seg=2); k.box(0, H + .06, 1.6, 1.0, .12, 1.0, '#d5d8d2', 'metal', bevel=.04, seg=1)
    arches(k, W, (3.05 - .30, -2.95), .46)
    for s in (-1, 1): k.tube([(s * 1.16, 2.55, z1 - .25), (s * 1.42, 2.50, z1 + .10), (s * 1.44, 2.2, z1 + .12)], .022, RUB, 'trim', 5); k.box(s * 1.44, 2.02, z1 + .12, .22, .42, .10, RUB, 'trim', bevel=.04, seg=2)
    # inside: floor, seats, poles, lights
    k.box(0, .62, 0, W - .16, .04, L - .3, '#6d7274', bevel=0, seg=0)
    for i in range(8):
        for x in ((-.92, -.52, .92, .52) if i < 5 else (-.92, .92)): z = -4.4 + i * .92; k.box(x, 1.02, z, .38, .08, .40, '#2f6f7a', bevel=.02, seg=1); k.box(x, 1.36, z - .20, .38, .62, .07, '#2f6f7a', bevel=.03, seg=1, rot=(-.1, 0, 0))
    k.box(-.55, 1.05, 4.05, .46, .10, .44, '#3a3f42', bevel=.03, seg=1); k.box(-.55, 1.45, 3.84, .46, .72, .10, '#3a3f42', bevel=.03, seg=1); k.lathe([(.20, -.015), (.23, 0), (.20, .015)], at=(-.55, 1.42, 4.62), seg=18, color=RUB, group='trim', closed=True)
    for z in (-1.2, 1.2, 3.0): [k.tube([(x, .62, z), (x, H - .2, z)], .018, '#e6b544', 'matte', 6) for x in (-.36, .36)]
    k.box(0, H - .16, 0, .5, .03, 8, '#ffffff', 'lamp', bevel=0, seg=0); return k.object('bus', 30)
def minitruck():
    """The little blue farm truck seen on every road."""
    k = Kit(); W = 1.72
    prism(k, [(.62, .36), (.60, 1.18), (.78, 1.90), (1.62, 1.92), (2.18, 1.12), (2.30, .84), (2.30, .36)], W, bevel=.075, seg=3, narrow=.10); X = W / 2 + .004
    for s in (-1, 1):
        framed(k, [(s * X, 1.14, .82), (s * (X - .085), 1.76, .92), (s * (X - .085), 1.76, 1.52), (s * X, 1.14, 1.92)], .03); k.box(s * (X + .012), 1.0, .92, .02, .035, .16, RUB, 'trim', bevel=.01, seg=1); k.tube([(s * X, .42, .74), (s * X, 1.10, .74)], .006, RUB, 'trim', 4); k.tube([(s * X, .42, 1.98), (s * X, 1.06, 1.98)], .006, RUB, 'trim', 4)
        k.tube([(s * .82, 1.18, 1.86), (s * 1.02, 1.26, 1.92)], .014, RUB, 'trim', 5); k.box(s * 1.04, 1.34, 1.92, .16, .26, .06, RUB, 'trim', bevel=.03, seg=2)
    framed(k, [(-.74, 1.16, 2.185), (-.66, 1.80, 1.745), (.66, 1.80, 1.745), (.74, 1.16, 2.185)], .04, (0, 1.2, .8)); framed(k, [(-.60, 1.22, .598), (-.60, 1.74, .705), (.60, 1.74, .705), (.60, 1.22, .598)], .03, (0, 1.2, 1.5))
    lampset(k, W, .78, 2.31, w=.32, h=.18); k.box(0, .76, 2.31, .80, .10, .04, RUB, 'trim', bevel=.02, seg=1); k.box(0, .44, 2.32, 1.66, .17, .10, '#e4e4dd', 'metal', bevel=.04, seg=2)
    k.box(0, .52, -.86, .74, .14, 3.1, GRIM, bevel=.02, seg=1); Z0, Z1 = -2.42, .50  # frame and bed
    k.box(0, .74, (Z0 + Z1) / 2, W + .02, .07, Z1 - Z0, '#ffffff', 'paint', bevel=.015, seg=1); k.box(0, .785, (Z0 + Z1) / 2, W - .06, .02, Z1 - Z0 - .06, '#8d7a5c', bevel=0, seg=0)
    for s in (-1, 1): k.box(s * (W / 2 - .015), .97, (Z0 + Z1) / 2, .045, .38, Z1 - Z0, '#ffffff', 'paint', bevel=.015, seg=1); [k.box(s * (W / 2 + .012), .97, Z0 + .3 + i * .58, .03, .34, .05, '#ffffff', 'paint', bevel=.01, seg=1) for i in range(5)]
    k.box(0, .97, Z0 + .02, W, .38, .045, '#ffffff', 'paint', bevel=.015, seg=1); k.box(0, 1.24, Z1 - .02, W, .92, .045, '#ffffff', 'paint', bevel=.015, seg=1)
    for u in (1.45, 1.68): k.tube([(-.80, u, Z1 - .03), (.80, u, Z1 - .03)], .018, '#cfd3d0', 'metal', 6)
    k.box(-.30, 1.02, -1.75, .62, .42, .84, '#b78a55', bevel=.02, seg=1); k.box(.36, .97, -1.9, .56, .34, .56, '#c9a06a', bevel=.02, seg=1); k.lathe([(0, 0), (.24, .02), (.27, .12), (.27, .30), (.24, .36), (.10, .36)], at=(.40, .80, -1.1), seg=16, color='#3d7a52')  # crates and a drum
    lampset(k, W, .60, Z0 - .02, w=.26, h=.12, rear=True); k.box(0, .50, Z0 - .02, .46, .16, .02, '#e9e4d2', bevel=0, seg=0); arches(k, W - .10, (1.55, ), .33)
    for s in (-1, 1): k.box(s * .36, .92, 1.10, .50, .14, .48, '#33393c', bevel=.04, seg=2); k.box(s * .36, 1.28, .86, .48, .62, .13, '#33393c', bevel=.04, seg=2)
    k.lathe([(.17, -.014), (.19, 0), (.17, .014)], at=(-.36, 1.16, 1.62), seg=18, color=RUB, group='trim', closed=True); k.box(0, 1.06, 1.86, 1.4, .16, .24, '#2a2f31', bevel=.04, seg=2); return k.object('minitruck', 30)
def garbage():
    """Compactor truck. In the game it plays a music-box tune while it works the streets."""
    k = Kit(); W = 2.2; prism(k, [(1.55, .55), (1.52, 1.5), (1.60, 2.42), (2.85, 2.46), (3.18, 1.50), (3.30, 1.05), (3.30, .50)], W, bevel=.09, seg=3, narrow=.06); X = W / 2 + .004
    for s in (-1, 1): framed(k, [(s * X, 1.42, 1.86), (s * (X - .045), 2.18, 1.92), (s * (X - .045), 2.18, 2.72), (s * X, 1.42, 2.98)], .04); k.tube([(s * 1.05, 2.1, 2.95), (s * 1.34, 2.1, 3.1)], .018, RUB, 'trim', 5); k.box(s * 1.36, 1.86, 3.1, .18, .46, .08, RUB, 'trim', bevel=.04, seg=2)
    framed(k, [(-.98, 1.46, 3.215), (-.94, 2.30, 2.935), (.94, 2.30, 2.935), (.98, 1.46, 3.215)], .05, (0, 1.4, 1.5)); lampset(k, W, .92, 3.31, w=.36, h=.20); k.box(0, 1.06, 3.31, 1.1, .20, .04, RUB, 'trim', bevel=.02, seg=1); k.box(0, .62, 3.33, 2.16, .22, .12, '#e4e4dd', 'metal', bevel=.05, seg=2)
    k.box(0, .70, -.6, .86, .20, 5.0, GRIM, bevel=.03, seg=1)
    prism(k, [(-1.75, .92), (-1.75, 2.62), (-1.55, 2.78), (1.30, 2.78), (1.42, 2.66), (1.42, .92)], W + .06, bevel=.08, seg=2); [k.box(s * (W / 2 + .05), 1.84, -1.45 + i * .62, .05, 1.66, .10, '#ffffff', 'paint', bevel=.02, seg=1) for s in (-1, 1) for i in range(5)]
    prism(k, [(-3.25, 1.02), (-3.38, 1.60), (-2.95, 2.72), (-2.65, 2.88), (-1.80, 2.86), (-1.80, .80), (-2.75, .70)], W, bevel=.07, seg=2); k.box(0, 1.52, -3.26, W - .34, .98, .30, '#161a1b', 'trim', bevel=.05, seg=1, rot=(.32, 0, 0)); k.box(0, .98, -3.30, W - .2, .10, .34, '#d8b13a', bevel=.03, seg=1)
    for s in (-1, 1): k.tube([(s * .95, 1.4, -3.35), (s * .95, 2.6, -2.8)], .045, '#cfd3d0', 'chrome', 8); k.box(s * 1.06, .62, -3.0, .22, .06, .5, '#9aa3a2', 'metal', bevel=.02, seg=1); [k.box(s * (W / 2 + .055), 1.0 + (i % 2) * .0, -1.5 + i * .3, .012, .10, .28, '#d8b13a' if i % 2 else '#f4f2e8', bevel=0, seg=0) for i in range(10)]
    lampset(k, W, .78, -3.2, w=.30, h=.14, rear=True); k.box(0, 2.62, 2.2, .9, .18, .28, '#ffffff', 'lamp', bevel=.06, seg=2); k.lathe([(.05, 0), (.10, .10), (.20, .30), (.23, .32)], 'o', (.62, 2.62, 2.3), 16, '#d5d8d2', 'metal'); arches(k, W - .04, (2.35, -1.55), .42)
    k.box(0, 1.3, 1.95, 1.8, .14, .5, '#33393c', bevel=.04, seg=1); k.box(0, 1.7, 1.72, 1.8, .7, .13, '#33393c', bevel=.04, seg=1); k.lathe([(.20, -.014), (.23, 0), (.20, .014)], at=(-.5, 1.52, 2.66), seg=18, color=RUB, group='trim', closed=True); return k.object('garbage', 30)
def escooter():
    """Rounded electric scooter."""
    k = Kit()
    sweep(k, [], '#ffffff') if False else None
    B = [(-.86, .62, .11, .10), (-.70, .66, .17, .17), (-.45, .62, .19, .21), (-.22, .55, .18, .22), (-.08, .46, .16, .17)]
    for (o0, u0, w0, h0), (o1, u1, w1, h1) in zip(B, B[1:]): loft2(k, (o0, u0, w0, h0), (o1, u1, w1, h1))
    k.box(0, .30, .06, .30, .10, .62, '#ffffff', 'paint', bevel=.045, seg=3); k.box(0, .355, .07, .26, .02, .50, RUB, 'trim', bevel=.008, seg=1)
    S = [(.34, .33, .16, .05), (.42, .56, .18, .06), (.47, .80, .17, .06), (.44, .98, .12, .05)]
    for a, c in zip(S, S[1:]):
        b = bmesh.new(); R = [[b.verts.new(G((math.cos(t) * q[2], q[1] + (0), q[0] + math.sin(t) * q[3] * 1.6))) for t in np.linspace(0, 2 * PI, 17)[:-1]] for q in (a, c)]
        for i in range(16): j = (i + 1) % 16; b.faces.new((R[0][i], R[1][i], R[1][j], R[0][j]))
        bmesh.ops.recalc_face_normals(b, faces=b.faces); k._take(b, '#ffffff', 'paint')
    k.blob(0, .80, .55, .095, .095, .045, '#ffffff', 'lamp', 3); k.lathe([(.10, 0), (.115, .015), (.10, .03)], 'o', (0, .80, .54), 24, RUB, 'trim')
    k.blob(0, .845, -.42, .165, .075, .40, RUB, 'trim', 3); k.blob(0, .80, -.60, .150, .075, .24, RUB, 'trim', 3); k.box(0, .66, -.90, .20, .06, .05, '#ffffff', 'rear', bevel=.02, seg=2)
    k.tube([(-.33, 1.08, .32), (-.14, 1.03, .42), (.14, 1.03, .42), (.33, 1.08, .32)], .016, RUB, 'trim', 8); [k.tube([(s * .33, 1.08, .32), (s * .24, 1.055, .37)], .021, '#3a4043', 'matte', 8) for s in (-1, 1)]; [k.tube([(s * .22, 1.05, .38), (s * .27, 1.24, .36)], .007, RUB, 'trim', 5) for s in (-1, 1)]; [k.blob(s * .275, 1.27, .355, .055, .055, .014, RUB, 'trim', 2) for s in (-1, 1)]; k.box(0, 1.05, .40, .16, .03, .09, '#7fd0c4', 'lamp', bevel=.01, seg=1)
    for s in (-1, 1): k.tube([(s * .075, .60, .56), (s * .075, .26, .70)], .020, '#8d9596', 'metal', 7); k.tube([(s * .15, .40, -.55), (s * .15, .26, -.66)], .022, '#d5a23a', 'metal', 6)
    fender(k, (0, .26, .70), .275, .35, 2.5, .16); k.box(0, .43, -.98, .16, .02, .26, RUB, 'trim', bevel=.01, seg=1, rot=(.5, 0, 0)); k.box(0, .47, -1.02, .17, .12, .012, '#e9e4d2', bevel=0, seg=0, rot=(.2, 0, 0)); return k.object('escooter', 40)
def loft2(k, a, c, n=20):
    b = bmesh.new(); f = lambda q: [b.verts.new(G((math.copysign(abs(math.cos(t)) ** .8, math.cos(t)) * q[2], q[1] + math.copysign(abs(math.sin(t)) ** .8, math.sin(t)) * q[3], q[0]))) for t in np.linspace(0, 2 * PI, n + 1)[:-1]]; A, B = f(a), f(c)
    for i in range(n): j = (i + 1) % n; b.faces.new((A[i], B[i], B[j], A[j]))
    if a[0] < -.8: b.faces.new(A)
    if c[0] > -.1: b.faces.new(B[::-1])
    bmesh.ops.recalc_face_normals(b, faces=b.faces); k._take(b, '#ffffff', 'paint')
def bicycle():
    """Shared city bicycle with a basket and mudguards."""
    k = Kit(); F, R = .56, -.54; r = .32
    for o in (F, R):
        k.lathe([(r, -.016), (r + .018, 0), (r, .016), (r - .012, 0)], 'x', (0, r + .018, o), 34, RUB, 'trim', True); k.lathe([(r - .022, -.012), (r - .010, 0), (r - .022, .012)], 'x', (0, r + .018, o), 30, '#c9cecd', 'metal', True); k.lathe([(0, -.05), (.028, -.045), (.022, 0), (.028, .045), (0, .05)], 'x', (0, r + .018, o), 12, '#8b9391', 'metal')
        for i in range(16): a = i / 16 * 2 * PI; k.tube([(.018 * (1 if i % 2 else -1), r + .018, o), (0, r + .018 + math.sin(a) * (r - .02), o + math.cos(a) * (r - .02))], .0022, '#cfd3d0', 'metal', 3, caps=False)
        fender(k, (0, r + .018, o), r + .045, .1 if o > 0 else .3, 2.4 if o > 0 else 2.9, .055, thick=.004)
    c = 'paint'; k.tube([(0, .34, 0), (0, .80, .40)], .024, '#ffffff', c, 8); k.tube([(0, .34, 0), (0, .80, -.17)], .020, '#ffffff', c, 8); k.tube([(0, .52, -.05), (0, .68, .36)], .020, '#ffffff', c, 8); [k.tube([(s * .05, .34, 0), (s * .055, r + .018, R)], .011, '#ffffff', c, 6) for s in (-1, 1)]; [k.tube([(s * .03, .74, -.15), (s * .055, r + .018, R)], .009, '#ffffff', c, 6) for s in (-1, 1)]
    [k.tube([(s * .045, .72, .43), (s * .05, r + .018, F)], .012, '#ffffff', c, 6) for s in (-1, 1)]; k.tube([(0, .70, .43), (0, 1.02, .34)], .016, '#cfd3d0', 'metal', 8); k.tube([(-.28, 1.06, .16), (-.22, 1.05, .30), (0, 1.02, .345), (.22, 1.05, .30), (.28, 1.06, .16)], .012, '#cfd3d0', 'metal', 7); [k.tube([(s * .28, 1.06, .16), (s * .262, 1.057, .24)], .018, RUB, 'trim', 7) for s in (-1, 1)]
    k.tube([(0, .80, -.17), (0, .92, -.205)], .013, '#cfd3d0', 'metal', 7); k.blob(0, .945, -.23, .085, .035, .135, RUB, 'trim', 2); k.box(0, .87, .62, .30, .20, .24, '#4b5457', bevel=.02, seg=1); k.box(0, .90, .62, .27, .18, .21, '#20272a', bevel=.01, seg=1); k.box(0, .72, .66, .06, .05, .05, '#ffffff', 'lamp', bevel=.015, seg=1); k.box(0, .62, -.80, .05, .05, .03, '#ffffff', 'rear', bevel=.01, seg=1)
    k.lathe([(0, -.008), (.085, -.008), (.085, .008), (0, .008)], 'x', (.05, .34, 0), 20, '#c9cecd', 'metal'); [(k.box(s * .10, .34 + s * .12, 0, .012, .26, .025, '#9aa3a2', 'metal', bevel=0, seg=0), k.box(s * .15, .34 + s * .23, 0, .10, .02, .07, RUB, 'trim', bevel=.005, seg=1)) for s in (-1, 1)]; k.box(0, .50, -.12, .05, .16, .09, '#e0a63f', bevel=.01, seg=1); return k.object('bicycle', 40)
def ovals(k, S, group='paint', color='#ffffff', n=28, skip=None, p=2.4, sgroup=None):
    """Fuselage from ovals (o, x half-width, top, bottom)."""
    R = [[(math.copysign(abs(math.cos(t)) ** (2 / p), math.cos(t)) * w, (a + b) / 2 + math.copysign(abs(math.sin(t)) ** (2 / p), math.sin(t)) * (a - b) / 2, o) for t in np.linspace(-PI / 2, 1.5 * PI, n + 1)[:-1]] for o, w, a, b in S]
    quadstrip(k, R, color, group, closed=True, skip=skip, groups=sgroup, flip=True)
def heli():
    k = Kit(); S = [(2.55, .10, 1.10, .95), (2.45, .40, 1.32, .78), (2.15, .66, 1.62, .62), (1.65, .82, 2.02, .54), (1.0, .90, 2.36, .50), (.2, .92, 2.50, .50), (-.6, .90, 2.50, .52), (-1.3, .76, 2.42, .66), (-1.9, .52, 2.34, 1.02), (-2.5, .32, 2.28, 1.46), (-4.2, .20, 2.22, 1.74), (-6.3, .12, 2.18, 1.94)]
    Z = []; [Z.extend([tuple(a[i] + (b[i] - a[i]) * t / 3 for i in range(4)) for t in range(3)]) for a, b in zip(S, S[1:])]; Z.append(S[-1]); mid = lambda i: (Z[i][0] + Z[min(i + 1, len(Z) - 1)][0]) / 2
    def g(i, j):
        t = (j + .5) / 28 * 2 * PI - PI / 2; u = math.sin(t); o = mid(i); return 'glass' if (1.02 < o < 2.45 and -.30 < u < .90 and abs(math.cos(t)) > .06) or (-.45 < o < .80 and -.05 < u < .72) else 'paint'
    ovals(k, Z, sgroup=g)
    for s in (-1, 1):
        k.tube([(s * .86, .72, .94), (s * .90, 1.5, .92), (s * .70, 2.28, .88)], .045, '#ffffff', 'paint', 6); k.tube([(s * .86, .9, -.50), (s * .88, 1.6, -.52), (s * .66, 2.36, -.55)], .05, '#ffffff', 'paint', 6); k.box(s * .925, 1.28, .62, .02, .04, .16, RUB, 'trim', bevel=.01, seg=1)
        k.tube([(s * 1.08, .10, 2.0), (s * 1.10, .05, 1.6), (s * 1.10, .05, -1.5), (s * 1.10, .08, -1.7)], .045, '#c9cecd', 'metal', 8); [k.tube([(s * .55, .62, o), (s * 1.0, .30, o), (s * 1.10, .07, o)], .035, '#c9cecd', 'metal', 7) for o in (1.05, -.85)]; k.box(s * .34, 1.34, .30, .46, .12, .46, '#3a2f26', bevel=.05, seg=2); k.box(s * .34, 1.74, .06, .46, .72, .13, '#3a2f26', bevel=.05, seg=2); k.box(s * .55, 2.06, -5.35, .95, .05, .42, '#ffffff', 'paint', bevel=.02, seg=1); k.box(s * 1.03, 2.10, -5.35, .04, .42, .56, '#ffffff', 'paint', bevel=.02, seg=1)
    k.tube([(0, .60, 2.30), (0, 1.98, 1.72)], .035, '#ffffff', 'paint', 6); k.box(0, 1.12, 1.45, .84, .34, .30, '#22282b', bevel=.05, seg=2); k.box(0, 1.24, 1.31, .70, .20, .02, '#7fd0c4', 'lamp', bevel=0, seg=0); k.box(0, .56, .2, 1.6, .10, 2.6, '#2c3134', bevel=.03, seg=1)
    k.blob(0, 2.60, -.55, .46, .30, 1.10, '#ffffff', 'paint', 3); k.box(0, 2.70, .38, .52, .22, .10, RUB, 'trim', bevel=.05, seg=2); k.lathe([(.17, 0), (.13, .18), (.07, .30), (.07, .52)], at=(0, 2.72, -.15), seg=16, color='#8d9596', group='metal'); [k.lathe([(.10, 0), (.12, .10), (.11, .34)], 'o', (s * .30, 2.62, -1.86), 14, '#4b5457', 'metal') for s in (-1, 1)]
    prism(k, [(-5.95, 2.10), (-6.35, 3.06), (-6.75, 3.10), (-6.62, 2.0)], .12, bevel=.03, seg=2); prism(k, [(-6.05, 1.98), (-6.40, 1.36), (-6.66, 1.38), (-6.62, 2.0)], .10, bevel=.03, seg=2); k.blob(0, .60, 1.9, .10, .08, .10, '#ffffff', 'lamp', 2); k.box(0, 2.0, -6.86, .06, .06, .05, '#ffffff', 'rear', bevel=.02, seg=1); return k.object('heli', 34)
def heli_blade():
    k = Kit(); [k.box(math.sin(a) * 2.55, 0, math.cos(a) * 2.55, .24, .035, 4.5, '#20272a', bevel=.012, seg=1, rot=(0, a, 0)) for a in [i / 4 * 2 * PI for i in range(4)]]; [k.box(math.sin(a) * 4.62, .001, math.cos(a) * 4.62, .245, .037, .34, '#d8b13a', bevel=0, seg=0, rot=(0, a, 0)) for a in [i / 4 * 2 * PI for i in range(4)]]; k.lathe([(0, -.10), (.17, -.08), (.20, .02), (.12, .10), (0, .12)], seg=18, color='#5b6467', group='metal'); return k.object('heli_blade')
def heli_tail(): k = Kit(); [k.box(0, math.cos(a) * .38, math.sin(a) * .38, .03, .68, .10, '#20272a', bevel=.01, seg=1, rot=(a, 0, 0)) for a in (0, PI / 2, PI, 1.5 * PI)]; k.lathe([(0, -.07), (.08, -.06), (.08, .06), (0, .07)], 'x', seg=12, color='#8d9596', group='metal'); return k.object('heli_tail')
def plane():
    k = Kit(); S = [(2.86, .22, 1.40, .96), (2.70, .42, 1.62, .76), (2.0, .54, 1.74, .62), (1.25, .58, 1.80, .58), (.4, .60, 1.86, .56), (-.8, .56, 1.82, .60), (-2.0, .40, 1.66, .74), (-3.4, .22, 1.50, .98), (-4.5, .09, 1.44, 1.20)]
    ovals(k, S); G1 = [(1.32, .50, 1.74, 1.66), (.90, .52, 2.34, 1.66), (.30, .53, 2.44, 1.66), (-.55, .50, 2.38, 1.66), (-1.35, .36, 1.86, 1.66)]; ovals(k, G1, 'glass', p=3.4)
    for s in (-1, 1): k.tube([(s * .47, 1.72, 1.24), (s * .49, 2.36, .74)], .028, '#ffffff', 'paint', 6); k.tube([(s * .50, 1.72, -.55), (s * .47, 2.38, -.55)], .032, '#ffffff', 'paint', 6); k.tube([(s * .48, 2.36, .74), (s * .47, 2.39, -.55), (s * .34, 1.86, -1.33)], .03, '#ffffff', 'paint', 6)
    b = bmesh.new(); prof = [(.80, 0), (.66, .10), (.30, .17), (-.10, .14), (-.76, .02), (-.80, 0), (-.10, -.05), (.60, -.06)]; R = [[b.verts.new(G((x, 2.52 + abs(x) * .025 + u * k2, .30 + (o * k2)))) for o, u in prof] for x, k2 in ((-5.5, .62), (-5.2, .82), (-3.0, 1), (0, 1), (3.0, 1), (5.2, .82), (5.5, .62))]
    for A, B in zip(R, R[1:]): [b.faces.new((A[i], A[(i + 1) % 8], B[(i + 1) % 8], B[i])) for i in range(8)]
    b.faces.new(R[0]); b.faces.new(R[-1][::-1]); bmesh.ops.recalc_face_normals(b, faces=b.faces); k._take(b, '#ffffff', 'paint')
    for s in (-1, 1): k.tube([(s * .54, .92, .55), (s * 2.7, 2.54, .42)], .045, '#e6e7e1', 'matte', 7); k.box(s * 3.9, 2.60, -.36, 2.1, .035, .34, '#f0ede2', bevel=.01, seg=1); k.box(s * 4.9, 2.67, .32, .05, .06, 1.2, '#d9a441', bevel=.01, seg=1); k.box(s * .30, 1.34, .10, .40, .10, .42, '#3a2f26', bevel=.04, seg=1); k.box(s * .30, 1.66, -.12, .40, .56, .10, '#3a2f26', bevel=.04, seg=1); k.tube([(s * .42, .80, .62), (s * .98, .34, .60)], .05, '#e6e7e1', 'matte', 7); k.box(s * 1.0, .42, .60, .20, .16, .62, '#ffffff', 'paint', bevel=.07, seg=2)
    prism(k, [(-3.5, 1.42), (-4.10, 2.62), (-4.62, 2.72), (-4.72, 1.34)], .10, bevel=.03, seg=2); [k.box(s * .92, 1.44, -4.25, 1.76, .05, .62, '#ffffff', 'paint', bevel=.02, seg=1) for s in (-1, 1)]; k.tube([(0, .98, 2.2), (0, .34, 2.32)], .04, '#cfd3d0', 'metal', 7)
    k.box(0, 1.52, 1.12, .86, .22, .16, '#22282b', bevel=.03, seg=1); [k.box(s * .24, .98, 2.84, .22, .16, .06, RUB, 'trim', bevel=.03, seg=1) for s in (-1, 1)]; k.box(0, .78, 2.76, .18, .08, .06, '#ffffff', 'lamp', bevel=.02, seg=1); [k.box(s * .59, 1.24, -.6, .02, .12, 4.0, '#d9a441', bevel=0, seg=0) for s in (-1, 1)]; return k.object('plane', 34)
def plane_prop(): k = Kit(); k.lathe([(0, .26), (.10, .20), (.17, .06), (.18, -.06), (0, -.07)], 'o', seg=18, color='#c9cecd', group='metal'); [k.box(math.sin(a) * .52, math.cos(a) * .52, 0, .13, .92, .035, '#20272a', bevel=.012, seg=1, rot=(0, .35, -a)) for a in (0, PI)]; [k.box(math.sin(a) * .93, math.cos(a) * .93, 0, .13, .10, .038, '#d8b13a', bevel=0, seg=0, rot=(0, .35, -a)) for a in (0, PI)]; return k.object('plane_prop')
def boat():
    k = Kit(); Z = [(3.55, .04, 1.18, .92), (3.25, .34, 1.14, .52), (2.6, .74, 1.08, .18), (1.6, 1.02, 1.00, -.08), (.2, 1.14, .92, -.20), (-1.4, 1.16, .88, -.22), (-2.75, 1.10, .86, -.20)]; R = []
    for o, w, t, b_ in Z: R.append([(0, b_, o), (w * .55, b_ + (t - b_) * .16, o), (w * .92, b_ + (t - b_) * .40, o), (w, b_ + (t - b_) * .72, o), (w * 1.02, t, o), (w * .92, t + .05, o), (max(0, w * .80), t + .03, o), (max(0, w * .78), max(b_ + .12, .26), o)])
    for s in (-1, 1): quadstrip(k, [[(s * x, u, o) for x, u, o in r] for r in R], '#ffffff', flip=s < 0, groups=lambda i, j: 'paint' if j in (2, 3) else 'matte', colors=lambda i, j: '#ffffff' if j in (2, 3) else '#e9e7dd' if j < 2 or j > 3 else '#ffffff')
    pane(k, [(-1.1, -.10, -2.76), (-1.12, .86, -2.76), (1.12, .86, -2.76), (1.1, -.10, -2.76)], 'paint', out=(0, .4, 0)); k.box(0, .24, -.6, 1.72, .06, 4.3, '#b08b5e', bevel=0, seg=0); [k.box(-.75 + i * .25, .275, -.6, .012, .012, 4.2, '#7d5f3d', bevel=0, seg=0) for i in range(7)]
    prism(k, [(3.2, .98), (2.9, 1.16), (1.15, 1.20), (.95, .98)], 1.42, '#e9e7dd', 'matte', .06, 2); framed(k, [(-.86, 1.10, 1.30), (-.70, 1.62, .78), (.70, 1.62, .78), (.86, 1.10, 1.30)], .04, (0, 1.0, -1)); [framed(k, [(s * .88, 1.08, 1.28), (s * .72, 1.60, .77), (s * .78, 1.42, .18), (s * .94, 1.04, .30)], .03, (0, 1.0, .5)) for s in (-1, 1)]
    for s in (-1, 1):
        k.box(s * .46, .56, .02, .46, .46, .50, '#e9e7dd', bevel=.05, seg=2); k.box(s * .46, .84, .02, .48, .12, .50, '#2b3d4a', bevel=.05, seg=2); k.box(s * .46, 1.14, -.22, .48, .54, .12, '#2b3d4a', bevel=.05, seg=2); k.tube([(s * .98, 1.02, 1.2), (s * .98, 1.34, 1.5), (s * .62, 1.46, 2.7), (s * .12, 1.48, 3.3)], .022, '#cfd3d0', 'chrome', 7); k.tube([(s * .70, 1.16, 2.5), (s * .66, 1.46, 2.55)], .016, '#cfd3d0', 'chrome', 6); k.lathe([(0, -.05), (.05, -.05), (.05, .05), (0, .05)], at=(s * 1.02, 1.02, -2.3), seg=10, color='#cfd3d0', group='chrome')
        k.box(s * 1.18, .60, -.2, .03, .05, 4.9, RUB, 'trim', bevel=.01, seg=1)
    k.box(0, .52, -1.95, 1.7, .40, .50, '#e9e7dd', bevel=.05, seg=2); k.box(0, .76, -1.95, 1.7, .12, .52, '#2b3d4a', bevel=.05, seg=2); k.box(-.46, 1.02, .82, .60, .26, .20, '#22282b', bevel=.04, seg=2); k.lathe([(.15, -.014), (.17, 0), (.15, .014)], 'o', (-.46, 1.12, .62), 18, RUB, 'trim', True)
    k.box(0, 1.05, -2.98, .52, .56, .62, '#2a3033', bevel=.13, seg=3); k.box(0, .40, -3.0, .22, 1.0, .34, '#3a4043', bevel=.06, seg=2); k.box(0, 1.08, -2.98, .54, .10, .64, '#ffffff', 'paint', bevel=.03, seg=1); k.tube([(.8, .92, -2.4), (.8, 1.75, -2.4)], .02, '#cfd3d0', 'chrome', 6); k.blob(.8, 1.80, -2.4, .06, .06, .06, '#ffffff', 'lamp', 2); k.box(0, .96, 3.30, .16, .06, .10, '#ffffff', 'lamp', bevel=.02, seg=1); return k.object('boat', 34)
def build_fleet(make, ground):
    for f in (bus, minitruck, garbage, escooter, bicycle): make(f, (ground,), .45)
    for f in (tw_wheel('wheel_bus', .46, .30, bolts=8), tw_wheel('wheel_truck', .42, .26), tw_wheel('wheel_mini', .30, .19, '#dfe2dd', 5)): make(f, (), .15)
def build_craft(make, ground):
    for f in (heli, plane, boat): make(f, (), .6)
    for f in (heli_blade, heli_tail, plane_prop): make(f, bake=False)
