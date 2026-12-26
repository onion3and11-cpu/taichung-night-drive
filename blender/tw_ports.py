# V9.3: what belongs at airfields and harbours. Front is +o, the driver sits at +x, water is at u = 0 for boats.
import numpy as np
def rail(k, P, r=.02, color='#cfd3d0', posts=None, down=.0, group='chrome'):
    k.tube(P, r, color, group, 6)
    for p in posts or []: k.tube([p, (p[0], p[1] - down, p[2])], r * .9, color, group, 5)
def seat(k, x, u, o, w=.48, c='#2b3134'):
    k.box(x, u, o, w, .13, .48, c, bevel=.045, seg=2); k.box(x, u + .32, o - .24, w, .60, .12, c, bevel=.045, seg=2, rot=(-.12, 0, 0))
def helm(k, x, u, o, r=.17, axis='o'): k.lathe([(r - .015, -.014), (r + .012, 0), (r - .015, .014)], axis, (x, u, o), 18, RUB, 'trim', True)
def jet():
    """Small business jet with rear engines and a high tail."""
    k = Kit(); S = [(6.75, .05, 1.62, 1.52), (6.45, .34, 1.88, 1.26), (5.8, .60, 2.12, 1.04), (4.9, .76, 2.42, .92), (4.0, .84, 2.60, .88), (2.4, .86, 2.64, .88), (0, .86, 2.64, .88), (-2.2, .84, 2.62, .92), (-3.8, .68, 2.56, 1.14), (-5.4, .36, 2.46, 1.62), (-6.7, .10, 2.34, 2.02)]
    Z = []; [Z.extend([tuple(a[i] + (b[i] - a[i]) * t / 4 for i in range(4)) for t in range(4)]) for a, b in zip(S, S[1:])]; Z.append(S[-1])
    def g(i, j):
        t = (j + .5) / 40 * 2 * PI - PI / 2; u = math.sin(t); o = (Z[i][0] + Z[min(i + 1, len(Z) - 1)][0]) / 2
        if 4.35 < o < 5.55 and .22 < u < .86 and abs(math.cos(t)) > .10: return 'glass'
        return 'paint' if u < -.34 else 'matte'
    ovals(k, Z, sgroup=g, n=40, p=2.1)
    for s in (-1, 1):
        for i in range(6): k.blob(s * .845, 1.98, 2.7 - i * .82, .03, .17, .12, '#ffffff', 'glass', 3); 
        for i in range(6): k.lathe([(.125, -.01), (.150, 0), (.125, .01)], 'x', (s * .858, 1.98, 2.7 - i * .82), 20, '#c9cecd', 'metal', True)
        k.box(s * .872, 1.56, -.4, .012, .07, 9.4, '#d9a441', bevel=0, seg=0)
        # swept wing with a turned-up tip
        prof = [(1.05, 0), (.80, .09), (.20, .14), (-.60, .08), (-1.05, 0), (-.30, -.05), (.60, -.05)]; W = [(.55, 1.06, .35, 1.25), (2.0, 1.12, -.10, 1.05), (4.2, 1.24, -.95, .74), (6.0, 1.34, -1.62, .50), (6.28, 1.56, -1.86, .40), (6.38, 2.02, -2.10, .24)]
        b = bmesh.new(); R = [[b.verts.new(G((s * (x + (u * .9 if x > 6.1 else 0)), y + (u if x < 6.1 else 0) * q, z + o * q))) for o, u in prof] for x, y, z, q in W]
        for A, B in zip(R, R[1:]): [b.faces.new((A[i], A[(i + 1) % 7], B[(i + 1) % 7], B[i])) for i in range(7)]
        b.faces.new(R[0]); b.faces.new(R[-1]); bmesh.ops.recalc_face_normals(b, faces=b.faces); k._take(b, '#e9e7dd', 'matte'); k.box(s * 6.31, 1.80, -1.98, .10, .36, .34, '#ffffff', 'paint', bevel=.03, seg=1); k.box(s * 5.98, 1.36, -1.20, .10, .06, .10, '#ffffff', 'lamp', bevel=.02, seg=1)
        k.lathe([(.02, -1.30), (.24, -1.24), (.36, -.70), (.43, .20), (.44, .72), (.40, .94), (.36, .92), (.33, .60), (.10, .40), (0, .42)], 'o', (s * 1.30, 2.14, -3.55), 26, '#ffffff', 'paint'); k.lathe([(.385, .86), (.425, .90), (.385, .95)], 'o', (s * 1.30, 2.14, -3.55), 26, '#c9cecd', 'chrome', True); k.lathe([(0, 0), (.33, 0)], 'o', (s * 1.30, 2.14, -2.98), 22, '#22282b', 'metal'); k.box(s * .92, 2.14, -3.55, .34, .16, 1.05, '#e9e7dd', bevel=.05, seg=2)
        k.tube([(s * 1.5, 1.15, -.55), (s * 1.5, .42, -.62)], .055, '#cfd3d0', 'metal', 8); k.tube([(s * 1.5, .62, -.6), (s * 1.0, 1.10, -.3)], .035, '#cfd3d0', 'metal', 6)
        for q in (-.13, .13): k.lathe([(.12, .055), (.24, .07), (.29, .04), (.29, -.04), (.24, -.07), (.12, -.055)], 'x', (s * 1.5 + q, .29, -.62), 20, RUB, 'trim', True); k.lathe([(0, .05), (.13, .05), (.13, -.05), (0, -.05)], 'x', (s * 1.5 + q, .29, -.62), 14, '#c9cecd', 'metal')
        k.lathe([(.10, .045), (.20, .06), (.24, .03), (.24, -.03), (.20, -.06), (.10, -.045)], 'x', (s * .10, .24, 4.55), 18, RUB, 'trim', True); k.box(s * .36, 1.16, 4.05, .44, .12, .46, '#3a2f26', bevel=.05, seg=2); k.box(s * .36, 1.52, 3.84, .44, .66, .12, '#3a2f26', bevel=.05, seg=2)
        prof = [(.62, 0), (.30, .05), (-.55, 0), (.20, -.04)]; b = bmesh.new(); R = [[b.verts.new(G((s * x, 4.22 + x * .02 + u * q, -6.42 - x * .38 + o * q))) for o, u in prof] for x, q in ((0, 1), (1.3, .85), (2.5, .60))]
        for A, B in zip(R, R[1:]): [b.faces.new((A[i], A[(i + 1) % 4], B[(i + 1) % 4], B[i])) for i in range(4)]
        b.faces.new(R[-1]); bmesh.ops.recalc_face_normals(b, faces=b.faces); k._take(b, '#e9e7dd', 'matte')
    prism(k, [(-4.3, 2.48), (-5.0, 2.72), (-5.95, 4.24), (-7.0, 4.30), (-6.55, 2.30)], .15, bevel=.05, seg=2); k.blob(0, 4.27, -6.35, .10, .10, .72, '#e9e7dd', 'matte', 2); k.tube([(0, 1.0, 4.5), (0, .28, 4.55)], .05, '#cfd3d0', 'metal', 8); k.box(0, .92, 4.0, .30, .02, .9, '#8d9596', bevel=0, seg=0)
    k.box(0, 1.60, 4.86, 1.0, .20, .20, '#22282b', bevel=.05, seg=2); k.box(.872, 1.60, 3.55, .012, 1.36, .02, '#8d9596', bevel=0, seg=0); k.box(.872, 1.60, 2.98 + .15, .012, 1.36, .02, '#8d9596', bevel=0, seg=0); k.box(0, 1.20, 6.2, .22, .06, .10, '#ffffff', 'lamp', bevel=.02, seg=1); k.box(0, 4.30, -7.05, .06, .06, .06, '#ffffff', 'rear', bevel=.02, seg=1)
    return k.object('jet', 34)
def shell(k, Z, deck, upper='paint', color='#e9e7dd'):
    """Hull from (o, half width, rim, keel)."""
    R = [[(0, b, o), (w * .60, b + (t - b) * .12, o), (w * .92, b + (t - b) * .36, o), (w, b + (t - b) * .70, o), (w * 1.03, t, o), (max(0, w * 1.03 - .10), t + .04, o), (max(0, w * 1.03 - .16), t + .02, o), (max(0, w * 1.0 - .17), min(t, deck), o)] for o, w, t, b in Z]
    for s in (-1, 1): quadstrip(k, [[(s * x, u, o) for x, u, o in r] for r in R], '#ffffff', flip=s < 0, groups=lambda i, j: upper if j in (2, 3) else 'matte', colors=lambda i, j: '#ffffff' if j in (2, 3) else '#7f3a30' if j < 2 else color)
    b = bmesh.new(); L = [(max(.01, w * 1.0 - .17), deck, o) for o, w, t, b_ in Z if t >= deck]; V = [b.verts.new(G(p)) for p in L] + [b.verts.new(G((-x, u, o))) for x, u, o in L[::-1]]; f = b.faces.new(V); b.normal_update()
    if f.normal.z < 0: bmesh.ops.reverse_faces(b, faces=b.faces)
    k._take(b, '#a98f68', 'matte'); o, w, t, b_ = Z[-1]; pane(k, [(-w * .9, b_ + .2, o - .01), (-w, t, o - .01), (w, t, o - .01), (w * .9, b_ + .2, o - .01)], upper, out=(0, .4, 0))
def trawler():
    """Coastal squid boat: high bow, wheelhouse aft of the middle, strings of big lamps."""
    k = Kit(); Z = [(7.4, .05, 2.55, 1.7), (6.9, .52, 2.40, .70), (5.8, 1.22, 2.05, .05), (4.2, 1.78, 1.70, -.35), (2.0, 2.04, 1.42, -.55), (-1.0, 2.08, 1.30, -.60), (-4.4, 2.00, 1.30, -.55), (-6.4, 1.84, 1.40, -.35)]; shell(k, Z, .92)
    [k.tube([(s * (w * 1.05), t + .03, o) for o, w, t, b in Z], .05, '#3a4043', 'trim', 6) for s in (-1, 1)]
    # wheelhouse
    prism(k, [(-3.9, .92), (-3.9, 3.05), (-.55, 3.05), (-.15, 2.1), (-.05, .92)], 2.5, '#f0ede2', 'matte', .06, 2); k.box(0, 3.12, -2.0, 2.86, .12, 4.0, '#ffffff', 'paint', bevel=.04, seg=2); framed(k, [(-1.06, 2.12, -.13), (-1.02, 2.86, -.45), (1.02, 2.86, -.45), (1.06, 2.12, -.13)], .05, (0, 2, -2)); [k.tube([(x, 2.12, -.12), (x * .97, 2.86, -.44)], .025, '#f0ede2', 'matte', 5) for x in (-.36, .36)]
    for s in (-1, 1): [framed(k, [(s * 1.262, 2.05, a), (s * 1.262, 2.76, a), (s * 1.262, 2.76, b), (s * 1.262, 2.05, b)], .04, (0, 2, -2)) for a, b in ((-1.5, -.65), (-2.6, -1.7))]; k.box(s * 1.262, 1.86, -3.25, .02, 1.72, .76, '#8a5a38', bevel=.01, seg=1); k.lathe([(.17, -.05), (.23, 0), (.17, .05)], 'x', (s * 1.30, 1.62, -1.5), 16, '#d9533a', 'matte', True)
    seat(k, .42, 1.50, -1.55); k.box(.42, 1.18, -1.55, .30, .55, .30, '#4b5457', bevel=.02, seg=1); k.box(.42, 1.78, -.72, .95, .20, .34, '#22282b', bevel=.03, seg=1); helm(k, .42, 1.92, -.98, .20); k.box(.72, 1.95, -.62, .24, .18, .03, '#7fd0c4', 'lamp', bevel=0, seg=0)
    # masts, wires and squid lamps
    for o, h in ((4.6, 5.0), (.35, 5.4), (-4.9, 4.7)): k.tube([(0, .9, o), (0, h, o)], .065, '#d8cfb8', 'matte', 8); k.tube([(-1.7, h - .5, o), (1.7, h - .5, o)], .04, '#d8cfb8', 'matte', 6)
    for s in (-1, 1):
        L = [(s * 1.62, 4.46, 4.6), (s * 1.70, 4.34, 2.5), (s * 1.62, 4.84, .35), (s * 1.70, 4.20, -2.3), (s * 1.62, 4.18, -4.9)]; k.tube(L, .018, '#2b3134', 'trim', 4)
        for (x0, u0, o0), (x1, u1, o1) in zip(L, L[1:]):
            for t in (.14, .38, .62, .86): x, u, o = x0 + (x1 - x0) * t, u0 + (u1 - u0) * t, o0 + (o1 - o0) * t; k.blob(x, u - .24, o, .15, .20, .15, '#ffffff', 'lamp', 2); k.lathe([(.07, 0), (.17, -.06), (.17, -.09)], at=(x, u - .03, o), seg=12, color='#8d9596', group='metal')
        k.box(s * 1.85, 1.72, 3.2, .16, .20, 3.0, '#4d7f5c', bevel=.06, seg=1); [k.blob(s * 1.92, 1.28, 2.6 - i * 2.2, .13, .30, .13, '#d9773f', 'matte', 2) for i in range(4)]; [k.lathe([(.30, -.09), (.40, 0), (.30, .09)], 'x', (s * 2.14, .72, o), 16, RUB, 'trim', True) for o in (3.4, .6, -2.2, -4.8)]
    k.tube([(0, 4.6, 4.6), (0, 2.5, 7.2)], .015, '#2b3134', 'trim', 4); k.tube([(0, 5.0, .35), (0, 4.9, 4.6)], .015, '#2b3134', 'trim', 4); k.lathe([(0, -.45), (.34, -.45), (.34, -.38), (.20, -.36), (.20, .36), (.34, .38), (.34, .45), (0, .45)], 'x', (0, 1.42, 1.7), 18, '#5b6467', 'metal'); [k.box(x, 1.16, 1.7, .12, .60, .5, '#4b5457', bevel=.02, seg=1) for x in (-.55, .55)]
    for i, (x, o, c) in enumerate(((-.9, -5.4, '#4f8790'), (-.15, -5.5, '#4f8790'), (.65, -5.35, '#c9a24e'), (-.85, 3.4, '#4f8790'), (.7, 3.2, '#c9a24e'))): k.box(x, 1.14, o, .66, .42, .50, c, bevel=.03, seg=1); k.box(x, 1.36, o, .58, .03, .42, '#dfe6e4', bevel=0, seg=0)
    k.blob(-.2, 1.14, 4.6, .62, .28, .55, '#3f6f5a', 'matte', 3, .12, 4); k.box(0, 3.42, -2.6, .5, .46, .5, '#e9e7dd', bevel=.06, seg=2); k.tube([(-.6, 3.62, -1.0), (.6, 3.62, -1.0)], .06, '#f0ede2', 'matte', 6); k.tube([(-.4, 3.1, -1.0), (0, 3.62, -1.0), (.4, 3.1, -1.0)], .03, '#cfd3d0', 'chrome', 5); k.box(-1.40, 3.0, -.5, .10, .16, .16, '#ffffff', 'rear', bevel=.03, seg=1); k.box(1.40, 3.0, -.5, .10, .16, .16, '#7fe0b0', 'lamp', bevel=.03, seg=1)
    return k.object('trawler', 34)
def yacht():
    """Motor yacht with a glass saloon and an upper bridge."""
    k = Kit(); Z = [(6.9, .05, 2.00, 1.5), (6.3, .58, 1.92, .62), (5.0, 1.24, 1.78, .02), (3.0, 1.74, 1.62, -.30), (.4, 1.94, 1.48, -.42), (-2.6, 1.96, 1.36, -.42), (-5.4, 1.88, 1.30, -.30)]; shell(k, Z, 1.12, 'matte', '#f4f1e8')
    [k.tube([(s * (w * 1.015), b + (t - b) * .62, o) for o, w, t, b in Z], .07, '#ffffff', 'paint', 6) for s in (-1, 1)]; [k.blob(s * (1.93 - max(0, o - 1) * .16), .96, o, .035, .12, .42, '#ffffff', 'glass', 3) for s in (-1, 1) for o in (1.8, .5, -.8)]
    k.box(0, 1.135, -4.1, 3.3, .02, 2.4, '#b08b5e', bevel=0, seg=0); k.box(0, .62, -5.85, 3.3, .10, .95, '#b08b5e', bevel=.03, seg=1)
    prism(k, [(4.7, 1.62), (4.3, 1.84), (2.5, 2.0), (1.9, 1.9), (1.9, 1.3)], 2.0, '#f4f1e8', 'matte', .10, 3)
    prism(k, [(-3.0, 1.12), (-3.0, 3.02), (.9, 3.02), (2.75, 1.86), (2.9, 1.12)], 3.0, '#f4f1e8', 'matte', .10, 3, narrow=.06)
    for s in (-1, 1): framed(k, [(s * 1.505, 1.98, -2.6), (s * 1.44, 2.80, -2.6), (s * 1.44, 2.80, .75), (s * 1.505, 1.98, 1.95)], .04, (0, 2, -1)); [k.tube([(s * 1.51, 1.98, o), (s * 1.45, 2.80, o)], .03, '#f4f1e8', 'matte', 5) for o in (-1.5, -.4, .6)]
    framed(k, [(-1.30, 1.98, 2.60), (-1.22, 2.84, 1.22), (1.22, 2.84, 1.22), (1.30, 1.98, 2.60)], .05, (0, 2, -1)); [k.tube([(x, 1.98, 2.61), (x * .95, 2.84, 1.23)], .03, '#f4f1e8', 'matte', 5) for x in (-.42, .42)]
    k.box(0, 3.08, -1.8, 3.5, .14, 4.6, '#f4f1e8', bevel=.06, seg=2); k.box(0, 3.17, -1.8, 3.1, .02, 4.2, '#b08b5e', bevel=0, seg=0)
    for s in (-1, 1): k.box(s * 1.66, 3.42, -1.0, .10, .52, 3.0, '#f4f1e8', bevel=.04, seg=2); k.tube([(s * 1.55, 1.2, -3.9), (s * 1.62, 3.0, -3.7)], .07, '#f4f1e8', 'matte', 7); rail(k, [(s * 1.70, 1.98, 2.0), (s * 1.50, 2.36, 3.6), (s * .95, 2.52, 5.3), (s * .10, 2.62, 6.7)], .022, posts=[(s * 1.50, 2.36, 3.6), (s * 1.20, 2.46, 4.6), (s * .72, 2.56, 5.8)], down=.62); rail(k, [(s * 1.62, 3.98, -2.4), (s * 1.62, 3.98, -4.0)], .02, posts=[(s * 1.62, 3.98, -2.9), (s * 1.62, 3.98, -3.9)], down=.8)
    k.box(0, 3.46, .42, 3.2, .60, .12, '#f4f1e8', bevel=.05, seg=2, rot=(-.3, 0, 0)); framed(k, [(-1.45, 3.72, .40), (-1.35, 4.10, .15), (1.35, 4.10, .15), (1.45, 3.72, .40)], .03, (0, 3.4, -1)); rail(k, [(-1.62, 3.98, -4.0), (1.62, 3.98, -4.0)], .02, posts=[(0, 3.98, -4.0)], down=.8)
    seat(k, .55, 3.56, -.95, .52, '#2b3d4a'); k.box(.55, 3.32, -.95, .3, .36, .3, '#e9e7dd', bevel=.03, seg=1); k.box(.55, 3.72, -.12, .9, .26, .30, '#22282b', bevel=.05, seg=2); helm(k, .55, 3.90, -.38, .18); k.box(-.4, 3.44, -2.9, 2.2, .40, .7, '#d9c9a4', bevel=.08, seg=2); k.box(-.4, 3.72, -3.2, 2.2, .44, .16, '#d9c9a4', bevel=.06, seg=2)
    k.box(0, 1.38, -4.9, 2.6, .44, .62, '#d9c9a4', bevel=.09, seg=2); k.box(0, 1.68, -5.15, 2.6, .42, .16, '#d9c9a4', bevel=.06, seg=2); [k.tube([(s * 1.30, 3.2, -2.3), (s * 1.15, 5.0, -2.7)], .06, '#f4f1e8', 'matte', 7) for s in (-1, 1)]; k.box(0, 5.05, -2.2, 2.7, .10, 2.2, '#f4f1e8', bevel=.05, seg=2); k.tube([(-.5, 5.28, -2.7), (.5, 5.28, -2.7)], .055, '#f4f1e8', 'matte', 6); k.blob(.0, 5.22, -1.7, .24, .20, .24, '#f4f1e8', 'matte', 3)
    k.box(0, 5.14, -1.12, .14, .08, .08, '#ffffff', 'lamp', bevel=.02, seg=1); k.box(0, 2.88, -3.06, 2.2, .05, .06, '#ffffff', 'lamp', bevel=0, seg=0); framed(k, [(-.9, 1.2, -3.02), (-.9, 2.72, -3.02), (.9, 2.72, -3.02), (.9, 1.2, -3.02)], .05, (0, 2, 0)); k.box(-1.5, 1.5, -5.43, .14, .10, .04, '#ffffff', 'rear', bevel=.02, seg=1); k.box(1.5, 1.5, -5.43, .14, .10, .04, '#ffffff', 'rear', bevel=.02, seg=1)
    return k.object('yacht', 34)
def forklift():
    k = Kit(); prism(k, [(-1.28, .34), (-1.34, .98), (-1.10, 1.14), (-.52, 1.12), (-.46, .58), (.42, .56), (.52, .96), (.74, .96), (.78, .30)], 1.12, bevel=.08, seg=3); k.box(0, .74, -1.12, 1.16, .74, .52, '#2f3538', bevel=.10, seg=3); k.box(0, .30, -.2, .94, .16, 1.7, GRIM, bevel=.03, seg=1)
    seat(k, 0, 1.12, -.48, .52); k.box(0, .605, -.02, .92, .03, .82, '#20272a', bevel=0, seg=0); k.tube([(0, .9, .56), (0, 1.22, .28)], .035, RUB, 'trim', 7); k.lathe([(.16, -.012), (.185, 0), (.16, .012)], 'o', (0, 1.30, .20), 20, RUB, 'trim', True); [k.tube([(-.34 + i * .07, .96, .60), (-.34 + i * .07, 1.22, .54)], .010, '#cfd3d0', 'chrome', 5) for i in range(3)]
    for s in (-1, 1):
        k.tube([(s * .50, .98, .66), (s * .47, 2.10, .34)], .038, '#2b3134', 'trim', 6); k.tube([(s * .50, 1.10, -1.05), (s * .47, 2.10, -.86)], .038, '#2b3134', 'trim', 6); k.tube([(s * .47, 2.10, .34), (s * .47, 2.10, -.86)], .038, '#2b3134', 'trim', 6)
        k.box(s * .36, 1.22, .93, .10, 2.10, .14, '#3a4043', 'metal', bevel=.02, seg=1); k.box(s * .24, 1.30, .98, .08, 1.96, .10, '#8d9596', 'metal', bevel=.015, seg=1); k.box(s * .27, .13, 1.62, .13, .045, 1.16, '#8d9596', 'metal', bevel=.012, seg=1); k.box(s * .27, .42, 1.07, .13, .62, .05, '#8d9596', 'metal', bevel=.012, seg=1); k.box(s * .40, 1.96, .42, .15, .15, .10, '#ffffff', 'lamp', bevel=.04, seg=2); k.box(s * .42, 1.02, -1.38, .16, .10, .04, '#ffffff', 'rear', bevel=.02, seg=1)
        k.box(s * .572, .62, -.9, .012, .10, .7, '#1b1f21', bevel=0, seg=0)
    [k.box(0, 2.11, -.72 + i * .20, .94, .035, .05, '#2b3134', 'trim', bevel=.01, seg=1) for i in range(6)]; [k.box(0, u, 1.05, .82, .09, .05, '#3a4043', 'metal', bevel=.015, seg=1) for u in (.30, .62)]; k.box(0, 2.22, .95, .84, .08, .14, '#3a4043', 'metal', bevel=.02, seg=1); k.tube([(0, .4, .92), (0, 2.1, .92)], .045, '#cfd3d0', 'chrome', 8); k.lathe([(.05, 0), (.09, .02), (.09, .12), (.05, .14), (0, .14)], at=(.30, 2.13, -.7), seg=14, color='#ffb84f', group='lamp')
    return k.object('forklift', 34)
def tug():
    """Airport baggage tractor: low, square and strong."""
    k = Kit(); prism(k, [(-1.42, .30), (-1.46, .82), (-1.30, .92), (-.62, .92), (-.56, .52), (.10, .50), (.20, .98), (1.22, .92), (1.40, .78), (1.42, .30)], 1.34, bevel=.08, seg=3); k.box(0, .32, 0, 1.38, .16, 2.7, GRIM, bevel=.04, seg=1); k.box(0, .46, 1.48, 1.36, .26, .16, RUB, 'trim', bevel=.05, seg=2); k.box(0, .46, -1.52, 1.36, .22, .12, RUB, 'trim', bevel=.05, seg=2)
    seat(k, .32, .98, -.62, .50); seat(k, -.32, .98, -.62, .50); k.box(0, 1.08, .24, 1.20, .20, .24, '#22282b', bevel=.05, seg=2); k.tube([(.32, 1.10, .20), (.32, 1.24, -.02)], .028, RUB, 'trim', 6); k.lathe([(.16, -.012), (.185, 0), (.16, .012)], 'o', (.32, 1.28, -.06), 20, RUB, 'trim', True)
    [k.box(x, .72, 1.43, .30, .16, .05, '#ffffff', 'lamp', bevel=.03, seg=2) for x in (-.46, .46)]; [k.box(0, .62 + i * .07, 1.425, .46, .03, .03, RUB, 'trim', bevel=.01, seg=1) for i in range(4)]; [k.box(x, .74, -1.475, .22, .11, .04, '#ffffff', 'rear', bevel=.02, seg=1) for x in (-.50, .50)]; [k.box(s * .676, .66, o, .012, .10, .34, '#1b1f21', bevel=0, seg=0) for s in (-1, 1) for o in (.95, .45, -1.05)]
    for s in (-1, 1): k.tube([(s * .60, .92, -1.18), (s * .60, 1.94, -1.10), (s * .60, 1.98, -.2), (s * .60, 1.94, .28), (s * .60, 1.08, .36)], .028, '#e9e7dd', 'matte', 7)
    k.box(0, 2.0, -.42, 1.40, .06, 1.66, '#e9e7dd', bevel=.03, seg=2); k.lathe([(.05, 0), (.09, .02), (.09, .12), (.05, .14), (0, .14)], at=(0, 2.03, -.9), seg=14, color='#ffb84f', group='lamp'); k.box(0, .50, -1.66, .12, .10, .30, '#5b6467', 'metal', bevel=.02, seg=1); return k.object('tug', 34)
def hauler():
    """Container lorry."""
    k = Kit(); W = 2.4; prism(k, [(2.62, .70), (2.60, 2.0), (2.66, 3.02), (2.86, 3.16), (4.12, 3.12), (4.42, 1.86), (4.54, 1.40), (4.54, .60)], W, bevel=.11, seg=3, narrow=.05); X = W / 2 + .004
    for s in (-1, 1):
        framed(k, [(s * X, 1.86, 3.04), (s * (X - .045), 2.76, 3.10), (s * (X - .045), 2.76, 3.96), (s * X, 1.86, 4.22)], .05); k.tube([(s * 1.16, 2.84, 4.12), (s * 1.46, 2.80, 4.40)], .02, RUB, 'trim', 5); k.box(s * 1.46, 2.44, 4.40, .20, .66, .10, RUB, 'trim', bevel=.05, seg=2); k.box(s * (X + .012), 1.60, 3.16, .03, .05, .20, RUB, 'trim', bevel=.01, seg=1); k.box(s * 1.10, .62, 2.9, .30, .06, .62, '#9aa3a2', 'metal', bevel=.02, seg=1); k.box(s * 1.10, .98, 2.9, .30, .06, .62, '#9aa3a2', 'metal', bevel=.02, seg=1)
        k.box(s * .42, 1.12, -.8, .16, .30, 7.6, GRIM, bevel=.02, seg=1); k.box(s * 1.05, .92, .7, .12, .46, 2.0, '#3a4043', 'metal', bevel=.03, seg=1); k.lathe([(0, -.55), (.30, -.55), (.30, .55), (0, .55)], 'o', (s * .92, .90, 1.95), 18, '#c9cecd', 'chrome'); k.box(s * 1.02, .98, -4.45, .52, .56, .03, RUB, 'trim', bevel=.01, seg=1)
    framed(k, [(-1.08, 1.90, 4.435), (-1.02, 2.92, 4.19), (1.02, 2.92, 4.19), (1.08, 1.90, 4.435)], .06, (0, 1.8, 2.5)); lampset(k, W, 1.10, 4.55, w=.42, h=.24); k.box(0, 1.46, 4.55, 1.5, .34, .05, RUB, 'trim', bevel=.03, seg=1); [k.box(0, 1.36 + i * .10, 4.58, 1.4, .03, .02, '#c9cecd', 'chrome', bevel=.005, seg=1) for i in range(3)]; k.box(0, .70, 4.58, 2.36, .30, .16, '#d5d8d2', 'metal', bevel=.06, seg=2)
    prism(k, [(2.86, 3.10), (3.0, 3.72), (3.35, 3.86), (4.0, 3.18)], 2.0, bevel=.08, seg=2)
    # container: ribbed steel walls, corner posts, doors behind
    CU, CH, C0, C1 = 1.32, 2.52, -4.36, 2.36; k.box(0, CU + CH / 2, (C0 + C1) / 2, 2.36, CH - .06, C1 - C0 - .06, '#ffffff', 'paint', bevel=.02, seg=1)
    for s in (-1, 1):
        n = 26; [k.box(s * 1.185, CU + CH / 2, C0 + .30 + i * (C1 - C0 - .6) / (n - 1), .05, CH - .30, .13, '#ffffff', 'paint', bevel=.02, seg=1) for i in range(n)]; [k.box(s * 1.17, u, (C0 + C1) / 2, .10, .13, C1 - C0, '#ffffff', 'paint', bevel=.02, seg=1) for u in (CU + .06, CU + CH - .06)]; [k.box(s * 1.17, CU + CH / 2, o, .12, CH, .14, '#ffffff', 'paint', bevel=.02, seg=1) for o in (C0 + .05, C1 - .05)]; [k.box(s * 1.17, u, o, .16, .14, .18, '#5b6467', 'metal', bevel=.02, seg=1) for u in (CU + .07, CU + CH - .07) for o in (C0 + .07, C1 - .07)]
        [k.tube([(s * q, CU + .10, C0 - .05), (s * q, CU + CH - .10, C0 - .05)], .022, '#c9cecd', 'metal', 6) for q in (.28, .80)]; k.box(s * .56, CU + CH / 2, C0 - .01, 1.08, CH - .22, .05, '#ffffff', 'paint', bevel=.02, seg=1); [k.box(s * q, CU + 1.0, C0 - .08, .20, .05, .03, '#c9cecd', 'metal', bevel=.01, seg=1) for q in (.36, .72)]
    lampset(k, W, 1.02, -4.44, w=.30, h=.14, rear=True); k.box(0, .74, -4.46, 2.2, .14, .10, '#d5d8d2', 'metal', bevel=.03, seg=1); arches(k, W - .04, (3.55, ), .46)
    for s in (-1, 1): k.box(s * .56, 1.52, 3.22, .54, .15, .52, '#33393c', bevel=.05, seg=2); k.box(s * .56, 1.96, 2.98, .54, .78, .14, '#33393c', bevel=.05, seg=2)
    k.box(0, 1.72, 4.14, 1.9, .24, .34, '#2a2f31', bevel=.05, seg=2); k.lathe([(.21, -.014), (.24, 0), (.21, .014)], 'o', (.56, 1.92, 3.86), 20, RUB, 'trim', True); return k.object('hauler', 34)
def stairs():
    """Air-stair truck: the steps climb over the cab to the aircraft door."""
    k = Kit(); W = 1.9; prism(k, [(1.52, .50), (1.50, 1.24), (1.62, 1.94), (2.62, 1.96), (3.02, 1.26), (3.14, .96), (3.14, .44)], W, bevel=.08, seg=3, narrow=.06); X = W / 2 + .004
    for s in (-1, 1): framed(k, [(s * X, 1.24, 1.78), (s * (X - .05), 1.82, 1.84), (s * (X - .05), 1.82, 2.48), (s * X, 1.24, 2.78)], .04); k.box(s * 1.10, 1.44, 2.86, .16, .28, .06, RUB, 'trim', bevel=.03, seg=2)
    framed(k, [(-.84, 1.28, 3.035), (-.80, 1.86, 2.69), (.80, 1.86, 2.69), (.84, 1.28, 3.035)], .05, (0, 1.2, 1.5)); lampset(k, W, .84, 3.15, w=.32, h=.18); k.box(0, .56, 3.17, 1.86, .20, .12, '#e4e4dd', 'metal', bevel=.05, seg=2); k.box(0, .66, -.7, .84, .18, 4.6, GRIM, bevel=.03, seg=1); k.box(0, .84, -.75, W, .10, 4.4, '#d5d8d2', 'metal', bevel=.02, seg=1)
    N = 13; A, B = (-3.0, .92), (2.05, 3.10)
    for i in range(N): t = i / (N - 1); o, u = A[0] + (B[0] - A[0]) * t, A[1] + (B[1] - A[1]) * t; k.box(0, u, o, 1.30, .05, .40, '#8d9596', 'metal', bevel=.01, seg=1); k.box(0, u + .03, o - .18, 1.30, .012, .04, '#e8c33a', bevel=0, seg=0)
    k.box(0, 3.12, 2.75, 1.50, .07, 1.35, '#8d9596', 'metal', bevel=.02, seg=1); k.box(0, 3.12, 3.46, 1.56, .16, .10, RUB, 'trim', bevel=.04, seg=2)
    for s in (-1, 1):
        k.box(s * .70, (A[1] + B[1]) / 2 - .02, (A[0] + B[0]) / 2, .07, .26, 5.55, '#ffffff', 'paint', bevel=.02, seg=1, rot=(-math.atan2(B[1] - A[1], B[0] - A[0]), 0, 0)); P = [(s * .72, A[1] + .95, A[0]), (s * .72, B[1] + .98, B[0]), (s * .72, 4.10, 3.36)]; rail(k, P, .026, '#ffffff', group='paint'); rail(k, [(x, u - .45, o) for x, u, o in P], .018, '#e9e7dd', group='matte')
        [k.tube([(s * .72, A[1] + (B[1] - A[1]) * t, A[0] + (B[0] - A[0]) * t), (s * .72, A[1] + (B[1] - A[1]) * t + .95, A[0] + (B[0] - A[0]) * t)], .02, '#e9e7dd', 'matte', 5) for t in (0, .25, .5, .75, 1)]; k.tube([(s * .72, 3.12, 3.36), (s * .72, 4.10, 3.36)], .024, '#e9e7dd', 'matte', 5)
        k.tube([(s * .60, .9, .5), (s * .60, 2.36, .5)], .05, '#cfd3d0', 'metal', 7); k.tube([(s * .60, .9, 1.42), (s * .60, 3.0, 2.2)], .05, '#cfd3d0', 'metal', 7); k.box(s * .42, 1.0, 2.0, .52, .14, .48, '#33393c', bevel=.04, seg=2); k.box(s * .42, 1.36, 1.78, .50, .62, .13, '#33393c', bevel=.04, seg=2)
    k.box(0, 1.14, 2.74, 1.6, .16, .24, '#2a2f31', bevel=.04, seg=2); helm(k, .42, 1.26, 2.5, .18); lampset(k, W, .74, -2.98, w=.24, h=.12, rear=True); arches(k, W - .06, (2.35, ), .34); k.lathe([(.05, 0), (.09, .02), (.09, .12), (.05, .14), (0, .14)], at=(-.6, 1.97, 2.0), seg=14, color='#ffb84f', group='lamp'); return k.object('stairs', 34)
def build_ports(make, ground):
    for f, h, d in ((jet, (), .6), (trawler, (), .6), (yacht, (), .6), (forklift, (ground,), .4), (tug, (ground,), .4), (hauler, (ground,), .6), (stairs, (ground,), .5)): make(f, h, d)
