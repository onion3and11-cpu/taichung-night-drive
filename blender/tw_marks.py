# V8.0 batch 3: places around the island, simplified and compressed from memory of their general shape. u = 0 is the ground, the front faces +o.
RED, REDD, GOLD, JADE, TILE, TILEG, STO, STOD, BRICK, WOODB = '#b5352a', '#7c241d', '#d9a441', '#2f7f6b', '#c4622d', '#4f7f5c', '#d8d1c0', '#aaa393', '#a8543c', '#6b4a33'
def bx(k, x, u, o, w, h, d, c=STO, g='matte', b=0, r=None): return k.box(x, u + h / 2, o, w, h, d, c, g, bevel=b, seg=1 if b else 0, rot=r)
def prong(n, r=1, a0=0): return [(math.cos(a0 + i / n * 2 * PI) * r, math.sin(a0 + i / n * 2 * PI) * r) for i in range(n)]
def stack(k, shape, levels, color='#ffffff', group='matte', at=(0, 0), cap=True, colors=None):
    """Lofts a plan outline through (height, scale) levels."""
    quadstrip(k, [[(at[0] + x * s, u, at[1] + z * s) for x, z in shape] for u, s in levels], color, group, closed=True, flip=True, colors=colors)
    if cap: u, s = levels[-1]; b = bmesh.new(); f = b.faces.new([b.verts.new(G((at[0] + x * s, u, at[1] + z * s))) for x, z in shape]); b.normal_update(); (f.normal.z < 0) and bmesh.ops.reverse_faces(b, faces=b.faces); k._take(b, colors(len(levels) - 1, 0) if colors else color, group)
def croof(k, x, u, o, w, d, h, eave=1.2, up=.8, c=TILE, ridge=True, step=.42, trim=JADE, yaw=0):
    """Swallow-tail roof: sagging slopes, ribs of round tile, a ridge that lifts at both ends."""
    n = max(6, int((w + 2 * eave) / step)) * 2; T = [0, .12, .28, .48, .72, 1.0]; ca, sa = math.cos(yaw), math.sin(yaw)
    def P(xn, t, s, lift=0): X = xn * (w / 2 + eave * .55 * t); Z = s * t * (d / 2 + eave); U = u + h * (1 - t) ** 1.45 + up * abs(xn) ** 4 * (.35 + .65 * (1 - t) if t < .5 else .35 + t * .55) + lift; return (x + X * ca + Z * sa, U, o - X * sa + Z * ca)
    for s in (-1, 1):
        quadstrip(k, [[P(-1 + 2 * i / n, t, s, .07 if i % 2 else 0) for t in T] for i in range(n + 1)], c, flip=s < 0); quadstrip(k, [[P(-1 + 2 * i / 8, t, s, -.16) for t in T] for i in range(9)], REDD, flip=s > 0)
        k.tube([P(-1 + 2 * i / 24, 1, s, -.04) for i in range(25)], .10, trim, 'matte', 5)
    for e in (-1, 1): [k.tube([P(e * .99, t, s, .10) for t in T], .11, trim, 'matte', 5) for s in (-1, 1)]; quadstrip(k, [[P(e * .97, t, -1, -.1) for t in T], [P(e * .97, t, 1, -.1) for t in T]], RED, flip=e > 0)
    if ridge:
        R = [P(-1.04 + 2.08 * i / 28, 0, 1, .22 + (.35 * max(0, abs(-1.04 + 2.08 * i / 28) - .9) * 8)) for i in range(29)]; k.tube(R, .17, trim, 'matte', 6); k.tube([(p[0], p[1] + .24, p[2]) for p in R], .10, GOLD, 'matte', 5)
        if w > 7:
            for e in (-1, 1): Q = [P(e * (.18 + .5 * i / 14), 0, 1, .62 + .22 * math.sin(i * 1.25)) for i in range(15)]; k.tube(Q, lambda v: .15 - .09 * v, '#3f8f6f' if e < 0 else '#c9803c', 'matte', 6); q = Q[0]; k.blob(q[0], q[1] + .15, q[2], .24, .20, .17, '#d9a441', 'matte', 1); [k.box(p[0], p[1] + .18, p[2], .10, .16, .05, '#c23b2c', bevel=0, seg=0) for p in Q[1::2]]
            q = P(0, 0, 1, .75); k.blob(q[0], q[1], q[2], .24, .30, .24, '#d8453a', 'matte', 2); k.tube([(q[0], q[1], q[2]), (q[0], q[1] + .8, q[2])], .05, GOLD, 'matte', 5)
def post(k, x, u, o, h, r=.24, c=REDD, dragon=False):
    k.lathe([(r * 1.7, 0), (r * 1.75, .12), (r * 1.25, .26), (r, .36), (r * .97, h)], at=(x, u, o), seg=12, color=c if not dragon else '#8f8a7d')
    if dragon: k.tube([(x + math.cos(t * 7.5) * r * 1.25, u + .4 + t * (h - .8), o + math.sin(t * 7.5) * r * 1.25) for t in np.linspace(0, 1, 30)], lambda v: .075 + .03 * math.sin(v * 20), '#b7b1a2', 'matte', 5)
def lantern(k, x, u, o, s=.42): k.lathe([(0, 0), (s * .45, 0), (s * .5, s * .1), (s, s * .55), (s * 1.08, s * .95), (s, s * 1.35), (s * .5, s * 1.8), (s * .45, s * 1.9), (0, s * 1.9)], at=(x, u - s * 1.9, o), seg=12, color='#ffffff', group='lamp'); k.lathe([(s * 1.02, s * .5), (s * 1.12, s * .95), (s * 1.02, s * 1.4)], at=(x, u - s * 1.9, o), seg=12, color=RED); [k.tube([(x, u, o), (x, u + .5, o)], .015, '#2b2b2b', 'matte', 4), k.box(x, u - s * 2.3, o, .06, s * .8, .06, RED, bevel=0, seg=0)]
def hall(k, x, o, w, d, h, roof=2.6, u=0, front=True, doors=5, c=RED, tiles=TILE, dragon=True, wall='#a8543c'):
    """One temple hall: stone base, carved front with columns, red doors, swallow-tail roof."""
    bx(k, x, u, o, w + 1.6, .55, d + 2.4, STOD, b=.05); U = u + .55
    bx(k, x, U, o - d * .10, w, h, d * .72, wall); n = doors; zf = o + d * .26 + .05
    bx(k, x, U, zf - .03, w + .02, h, .10, '#c9bfa8')
    for i in range(n): X = x + (i - (n - 1) / 2) * w / n; bx(k, X, U, zf + .06, w / n * .62, h * .72, .12, REDD, b=.03); [bx(k, X + e * w / n * .16, U + .1, zf + .13, w / n * .27, h * .66, .05, RED if i % 2 == 0 else JADE, b=.02) for e in (-1, 1)]; [k.blob(X + e * w / n * .05, U + h * .36, zf + .19, .07, .07, .04, GOLD, 'matte', 1) for e in (-1, 1)]; bx(k, X, U + h * .78, zf + .10, w / n * .8, h * .16, .10, '#22402f' if i % 2 else '#1f2f45', b=.02); [k.box(X + q * w / n * .13, U + h * .86, zf + .16, w / n * .08, h * .08, .03, GOLD, bevel=0, seg=0) for q in (-2, -1, 0, 1, 2)]
    m = n + 1
    for i in range(m): X = x + (i / (m - 1) - .5) * w * .98; post(k, X, U, o + d * .5 + .5, h, .26, dragon=dragon and i in (m // 2 - 1, m // 2)); [bx(k, X, U + h - .55 + q * .2, o + d * .5 + .5 - q * .12, .5 + q * .22, .18, .5 + q * .3, (JADE, GOLD, RED)[q]) for q in range(3)]
    bx(k, x, U + h - .30, o + d * .5 + .5, w * 1.0, .34, .28, '#1f4f45'); bx(k, x, U + h - .62, o + d * .5 + .52, w * .98, .26, .20, GOLD)
    [lantern(k, x + (i / max(1, m - 2) - .5) * w * .8, U + h - .7, o + d * .5 + 1.1) for i in range(m - 1)]
    croof(k, x, U + h, o, w, d, roof, c=tiles)
def temple(name, W=30, D=34, big=True):
    def f():
        k = Kit(); bx(k, 0, 0, 0, W + 4, .12, D + 6, '#9d978a'); bx(k, 0, .12, D * .5 + 1.5, W * .62, .12, 4, STOD)
        fz = D * .5 - 7; hall(k, 0, fz, W * .42, 7, 5.0, 3.0, doors=3); [hall(k, s * W * .345, fz - .6, W * .24, 6, 4.2, 2.4, doors=3 if big else 1, dragon=False) for s in (-1, 1)]
        hall(k, 0, -D * .5 + 9, W * .50, 11, 6.6, 3.8, u=.7, doors=5); bx(k, 0, 0, -D * .5 + 9, W * .56, .75, 15, STOD, b=.05)
        [k.box(0, .10 + i * .14, -D * .5 + 17.4 - i * .34, 7, .14, .4, STO, bevel=0, seg=0) for i in range(5)]
        for s in (-1, 1): bx(k, s * (W * .5 - 1.4), .1, -1.5, 2.6, 3.4, D * .52, BRICK); croof(k, s * (W * .5 - 1.4), 3.5, -1.5, D * .52, 3.0, 1.5, .8, .4, yaw=PI / 2, ridge=False, step=.6)
        if big:
            for s in (-1, 1): bx(k, s * W * .34, .1, 1.0, 4.4, 3.6, 4.4, BRICK, b=.04); [post(k, s * W * .34 + a * 2.0, 3.7, 1.0 + b_ * 2.0, 2.6, .16) for a in (-1, 1) for b_ in (-1, 1)]; bx(k, s * W * .34, 3.6, 1, 5, .22, 5, STO); croof(k, s * W * .34, 6.2, 1.0, 5, 5, 2.6, 1.0, .9, step=.5); k.lathe([(0, 0), (.62, 0), (.60, .6), (.36, 1.1), (0, 1.15)], at=(s * W * .34, 4.6, 1), seg=14, color='#6f7a4f', group='metal')
        k.lathe([(0, 0), (.75, 0), (.55, .25), (.95, .7), (1.1, 1.2), (.95, 1.5), (1.05, 1.62), (.85, 1.62), (.8, 1.3), (0, 1.25)], at=(0, .12, 5.5 if big else 3.5), seg=20, color='#8a6a35', group='metal'); [k.tube([(a * .3, 1.4, (5.5 if big else 3.5) + b_ * .3), (a * .32, 2.2, (5.5 if big else 3.5) + b_ * .32)], .012, '#c23b2c', 'matte', 3) for a in (-1, 0, 1) for b_ in (-1, 0, 1)]
        for s in (-1, 1):  # stone lions
            X, Z = s * W * .17, D * .5 + .6; bx(k, X, .12, Z, 1.3, 1.0, 1.6, STOD, b=.05); k.blob(X, 1.75, Z - .1, .42, .62, .55, '#cfc8b6', 'matte', 2); k.blob(X, 2.45, Z + .22, .40, .40, .38, '#cfc8b6', 'matte', 2, .10, 3); [k.box(X + e * .22, 1.35, Z + .42, .18, .55, .22, '#cfc8b6', bevel=.06, seg=1) for e in (-1, 1)]
        return k.object(name, 40)
    f.__name__ = name; return f
def pagoda(name, n=9, r=5.2, h=3.7, sides=8, c='#efe6d2', tiles=TILE, top=4.5, rail=True):
    def f():
        k = Kit(); u = .5; stack(k, prong(sides, r * 1.35, PI / sides), [(0, 1.05), (.5, 1)], STOD); s = 1
        for i in range(n):
            q = r * s; stack(k, prong(sides, q * .78, PI / sides), [(u, 1), (u + h * s, 1)], c, cap=False)
            for a in range(sides):
                t = (a + .5) / sides * 2 * PI + PI / sides - PI / sides; R = q * .78 * math.cos(PI / sides); X, Z = math.cos(t + PI / sides) * R, math.sin(t + PI / sides) * R; yw = PI / 2 - (t + PI / sides)
                k.box(X, u + h * s * .42, Z, q * .22, h * s * .62, .12, REDD if a % 2 == 0 else '#33454a', bevel=.02, seg=1, rot=(0, yw, 0)); t2 = a / sides * 2 * PI + PI / sides; post(k, math.cos(t2) * q * .96, u, math.sin(t2) * q * .96, h * s * .98, .10 + .04 * s, RED)
            if rail:
                P = [(math.cos(a / sides * 2 * PI + PI / sides) * q, 0, math.sin(a / sides * 2 * PI + PI / sides) * q) for a in range(sides)]; [k.tube([(x, u + e, z) for x, _, z in P], .05, RED if e > .5 else GOLD, 'matte', 4, True) for e in (.45, .85)]
            stack(k, prong(sides, q * 1.02, PI / sides), [(u - .02, 1), (u + .10, 1)], STO); e = u + h * s; m = sides * 5; rib = []
            for t, hh in ((0, 1.05), (.35, .52), (.7, .16), (1.0, .10)):
                ring = []
                for j in range(m): a = j / m * 2 * PI + PI / sides; seg = (j % 5) / 5 - .0; w = math.cos(PI / sides) / math.cos(((a - PI / sides) % (2 * PI / sides)) - PI / sides); cr = max(0, 1 - min(j % 5, 5 - j % 5) / 1.2); rr = q * (.72 + .66 * t) * w; ring.append((math.cos(a) * rr, e + hh * s + (.55 * cr * t ** 2) * s + (.05 if j % 2 else 0), math.sin(a) * rr))
                rib.append(ring)
            quadstrip(k, rib, tiles, closed=True); quadstrip(k, [[(x * .99, y - .14, z * .99) for x, y, z in rib[0]], [(x * .99, y - .14, z * .99) for x, y, z in rib[-1]]], REDD, closed=True, flip=True)
            u = e + .75 * s; s *= .935
        k.lathe([(r * s * .8, 0), (r * s * .5, .9), (.35, 1.5), (.55, 2.0), (.55, 2.4), (.2, 2.8), (.42, 3.2), (.2, 3.6), (.10, top), (0, top + .6)], at=(0, u - .2, 0), seg=16, color=GOLD, group='metal'); return k.object(name, 36)
    f.__name__ = name; return f
def paifang(name, W=26, bays=5, roof='#2f5f96', col='#f2efe6', H=11, sign=RED):
    """Memorial gateway with stepped roofs."""
    def f():
        k = Kit(); n = bays + 1; xs = [(i / bays - .5) * W for i in range(n)]
        for i, x in enumerate(xs):
            e = abs(i - bays / 2) - .5; h = H - e * 1.9; bx(k, x, 0, 0, 1.3, 1.6, 2.4, STO, b=.08); bx(k, x, 1.6, 0, .85, h - 1.6, .85, col, b=.05); [k.lathe([(.5, 0), (.55, .3), (.4, .9), (.2, 1.3), (0, 1.35)], at=(x, 1.6, q * .85), seg=12, color=STO) for q in (-1, 1)]
        for i in range(bays):
            c = abs(i - (bays - 1) / 2); x = (xs[i] + xs[i + 1]) / 2; w = W / bays; h = H - c * 1.9 - (.0 if c else -.6); bx(k, x, h - 2.3, 0, w, .55, .8, col, b=.03); bx(k, x, h - .6, 0, w, .6, .9, col, b=.03); bx(k, x, h - 1.75, 0, w * .92, 1.15, .4, '#264a72', b=.02); [bx(k, x + (q - 2) * w * .17, h - 1.6, e * .22, w * .10, .8, .06, GOLD) for q in range(5) for e in (-1, 1)] if c < 1 else None; [bx(k, x + (q - 1.5) * w * .2, h, 0, .3, .5, 1.3, ('#2f7f6b', '#c9803c')[q % 2]) for q in range(4)]
            croof(k, x, h + .5, 0, w * .98, 1.8, 1.3, .75, .5, roof, step=.36, trim=roof, ridge=c < 1)
        return k.object(name, 36)
    f.__name__ = name; return f
# ---- north
def tp101():
    k = Kit(); sq = [(-.72, -1), (.72, -1), (.72, -.86), (.86, -.86), (.86, -.72), (1, -.72), (1, .72), (.86, .72), (.86, .86), (.72, .86), (.72, 1), (-.72, 1), (-.72, .86), (-.86, .86), (-.86, .72), (-1, .72), (-1, -.72), (-.86, -.72), (-.86, -.86), (-.72, -.86)]
    C, C2, L = '#4f8c86', '#3d716d', '#a9b8b1'; bx(k, 0, 0, 0, 58, 1, 58, '#b9b3a4', b=.1); bx(k, 0, 1, 6, 50, 15, 34, '#c3b8a2', b=.15); bx(k, 0, 16, 6, 46, 5, 30, '#6f9b98', 'metal', b=.2)
    for i in range(11): bx(k, -23 + i * 4.6, 2.5, 23.05, 3.6, 5, .3, '#2b4a4d', 'metal'); bx(k, -23 + i * 4.6, 8.5, 23.05, 3.6, 5.5, .3, '#5b8583', 'metal')
    bx(k, 0, 7.8, 23.4, 47, .5, 1.6, '#ffffff', 'lamp'); u = 1; B = 14.0; stack(k, sq, [(u, B * 1.12), (u + 46, B * .82)], C, 'metal'); [stack(k, sq, [(u + 2 + i * 2.2, B * (1.125 - .30 * (2 + i * 2.2) / 46)), (u + 2.35 + i * 2.2, B * (1.125 - .30 * (2.35 + i * 2.2) / 46))], C2, 'metal', cap=False) for i in range(20)]; u += 46
    k.lathe([(0, -.2), (2.6, -.2), (2.6, .2), (0, .2)], 'o', (0, u - 5, B * .86), 24, GOLD, 'metal'); k.lathe([(0, -.2), (2.6, -.2), (2.6, .2), (0, .2)], 'o', (0, u - 5, -B * .86), 24, GOLD, 'metal')
    for s in range(8):
        stack(k, sq, [(u, B * .70), (u + 12.6, B * .90), (u + 12.6, B * .94), (u + 13.2, B * .94)], C, 'metal', colors=lambda i, j: C if i < 1 else L); [stack(k, sq, [(u + 1 + i * 1.55, B * (.708 + .2 * (1 + i * 1.55) / 12.6)), (u + 1.28 + i * 1.55, B * (.708 + .2 * (1.28 + i * 1.55) / 12.6))], C2, 'metal', cap=False) for i in range(8)]; stack(k, sq, [(u - .05, B * .72), (u + .25, B * .72)], '#ffffff', 'lamp', cap=False)
        for a in range(4): t = a * PI / 2; k.lathe([(0, 0), (.5, .3), (.7, 1.2), (.4, 2.2), (0, 2.6)], at=(math.cos(t) * B * .93, u + 11, math.sin(t) * B * .93), seg=8, color=L, group='metal')
        u += 13.4
    stack(k, sq, [(u, B * .56), (u + 8, B * .46)], C, 'metal'); u += 8; stack(k, sq, [(u, B * .52), (u + 1, B * .50), (u + 1, B * .34), (u + 9, B * .28)], L, 'metal'); u += 9; k.lathe([(3.4, 0), (3.0, 4), (1.9, 7), (1.7, 16), (.8, 18), (.7, 30), (.2, 32), (.15, 38), (0, 38)], at=(0, u, 0), seg=16, color=L, group='metal'); k.blob(0, u + 32, 0, .9, .9, .9, '#ffffff', 'lamp', 2); return k.object('tp101', 30)
def memorial():
    k = Kit(); W = '#f1efe8'; B = '#2f5f96'; oc = prong(8, 1, PI / 8)
    for i, (r, h) in enumerate(((34, 2.2), (29, 4.4), (24, 6.6))): stack(k, [(-r, -r), (r, -r), (r, r), (-r, r)], [(h - 2.2, 1), (h, 1)], '#d9d6cc'); [k.tube([(-r, h + e, z) if a else (z, h + e, -r) for z in (-r, r)] if 0 else ([(x, h + e, a * r) for x in (-r, r)] if c else [(a * r, h + e, x) for x in (-r, r)]), .10, W, 'matte', 4) for e in (.5, 1.0) for a in (-1, 1) for c in (0, 1)]
    for i in range(30): bx(k, 0, i * .22, 24 + 11.0 - i * .34, 12, .24, .4, '#e6e3d8')
    bx(k, 0, .4, 30.0, 3.2, .3, 13, B, r=(.56, 0, 0)); stack(k, [(-1, -1), (1, -1), (1, 1), (-1, 1)], [(6.6, 17), (30, 16.2), (30, 17.4), (31.5, 17.6)], W); [bx(k, x, 8, 16.9, 1.2, 21, .5, '#e2dfd4') for x in (-14, -9.5, 9.5, 14)]; frame_arch(k, 0, 6.6, 16.3, 9.5, 17, 1.0, 1.2, '#e2dfd4'); bx(k, 0, 6.6, 16.35, 9.2, 12, .5, '#5a3a24'); bx(k, 0, 6.6, 16.75, .2, 12, .2, GOLD)
    def oroof(u, r0, r1, h, up):
        m = 80; R = []
        for t in (0, .25, .5, .75, 1):
            ring = []
            for j in range(m): a = j / m * 2 * PI; w = math.cos(PI / 8) / math.cos((a + PI / 8) % (PI / 4) - PI / 8); cr = max(0, 1 - abs((a + PI / 8) % (PI / 4) - PI / 8 - 0) * 0) ; e = abs(((a + PI / 8) % (PI / 4)) - PI / 8) / (PI / 8); e = 1 - e; ring.append((math.cos(a) * (r0 + (r1 - r0) * t) * w, u + h * (1 - t) ** 1.5 + up * e ** 4 * t * t + (.10 if j % 2 else 0), math.sin(a) * (r0 + (r1 - r0) * t) * w))
            R.append(ring)
        quadstrip(k, R, B, closed=True); quadstrip(k, [[(x, y - .3, z) for x, y, z in R[0]], [(x * .98, y - .3, z * .98) for x, y, z in R[-1]]], '#c9803c', closed=True, flip=True)
    oroof(32.0, 13.5, 21.5, 7.5, 2.2); stack(k, oc, [(38, 13.2), (42.5, 13.2)], RED, cap=False); oroof(42.5, .6, 17, 13, 2.0); k.lathe([(1.6, 0), (1.0, 1.2), (1.5, 2.2), (.9, 3.4), (.3, 5), (0, 6)], at=(0, 55, 0), seg=14, color=GOLD, group='metal'); return k.object('memorial', 34)
def brickhall():
    """Red-brick government hall of the 1910s with white bands and a tall middle tower."""
    k = Kit(); BR, WH = '#a5492f', '#e8dfcc'; bx(k, 0, 0, 0, 76, 1.6, 30, '#9d978a')
    for s in (-1, 0, 1): bx(k, s * 24, 1.6, 0, 26 if s else 24, 15.5, 24 if s else 27, BR)
    for u in (4.6, 5.6, 9.4, 10.4, 14.4): bx(k, 0, u, 0, 74.4, .35, 24.5, WH); bx(k, 0, u, 0, 24.4, .35, 27.5, WH)
    for s in (-1, 1):
        for i in range(17):
            x = -34 + i * 4.25; z = 12.05 if abs(x) > 12.5 else 13.55
            for u in (2.2, 6.6, 11.2): bx(k, x, u, s * z, 1.7, 2.6, .18, '#2c3a3c', 'metal'); bx(k, x, u + 2.6, s * z, 2.1, .3, .4, WH); bx(k, x, u - .25, s * z, 2.1, .22, .4, WH)
    for x in (-36, 36, -13, 13): bx(k, x, 1.6, 0, 4.6, 18.5, 28 if abs(x) < 20 else 26, BR, b=.05); [bx(k, x, q, 0, 5.0, .4, 28.5 if abs(x) < 20 else 26.5, WH) for q in (4.6, 9.4, 14.4, 19)]; k.lathe([(3.2, 0), (3.0, .8), (2.4, 2.0), (1.0, 3.0), (.3, 3.6), (.12, 5), (0, 5)], at=(x, 20.1, 10), seg=12, color='#4f6b63')
    bx(k, 0, 16.4, 0, 75, .9, 25.5, WH, b=.1); bx(k, 0, 17.3, 0, 60, 2.2, 14, '#55736a'); T = 5.2
    bx(k, 0, 1.6, 9.5, T * 2, 40, T * 2, BR, b=.05); [bx(k, 0, u, 9.5, T * 2 + .5, .4, T * 2 + .5, WH) for u in range(5, 42, 3)]; [bx(k, a * (T + .02) if c else 0, 24, 9.5 + (0 if c else a * (T + .02)), .2 if c else 2.4, 12, 2.4 if c else .2, '#2c3a3c', 'metal') for a in (-1, 1) for c in (0, 1)]; bx(k, 0, 41.6, 9.5, 12, 1.2, 12, WH, b=.1); [bx(k, a * 4.2, 42.8, 9.5 + c * 4.2, 1.6, 5, 1.6, BR) for a in (-1, 1) for c in (-1, 1)]; bx(k, 0, 47.8, 9.5, 11, .8, 11, WH, b=.1); stack(k, [(-1, -1), (1, -1), (1, 1), (-1, 1)], [(48.6, 4.4), (52.5, 3.2), (54, .5)], '#55736a', at=(0, 9.5)); k.tube([(0, 54, 9.5), (0, 62, 9.5)], .10, '#c9cecd', 'metal', 5)
    for i in range(3): frame_arch(k, (i - 1) * 4.2, 1.6, 14.75, 2.6, 5, .5, .6, WH); bx(k, (i - 1) * 4.2, 1.6, 14.7, 2.4, 4, .2, '#33261d')
    [bx(k, 0, i * .3, 19.4 - i * .5, 17, .3, .6, '#c9c2b2') for i in range(5)]; return k.object('brickhall', 32)
def octhall():
    """Octagonal red-brick market house with a cross-shaped wing."""
    k = Kit(); BR, WH = '#a5492f', '#e8dfcc'; oc = prong(8, 9.2, PI / 8); stack(k, oc, [(0, 1), (8.6, 1)], BR, cap=False); [stack(k, oc, [(u, 1.012), (u + .3, 1.012)], WH, cap=False) for u in (.8, 3.9, 4.6, 7.9)]
    for a in range(8):
        t = a / 8 * 2 * PI; R = 9.2 * math.cos(PI / 8); X, Z = math.cos(t) * R, math.sin(t) * R; yw = PI / 2 - t; [k.box(X + math.cos(t + PI / 2) * e * 1.7, u + .95, Z + math.sin(t + PI / 2) * e * 1.7, 1.3, 1.9, .2, '#2c3a3c', 'metal', bevel=0, seg=0, rot=(0, yw, 0)) for e in (-1, 1) for u in (1.6, 5.2)]
    stack(k, oc, [(8.6, 1.10), (8.9, 1.10), (13.2, .24), (14.4, .20)], '#6d6a5f'); k.lathe([(1.9, 0), (1.7, 1.4), (0, 2.6)], at=(0, 14.2, 0), seg=8, color='#55736a'); bx(k, 0, 0, -20, 14, 7.4, 26, BR); prism(k, [(-33.4, 7.4), (-6.6, 7.4), (-6.6, 7.6), (-20, 7.7), (-33.4, 7.6)], 15, '#6d6a5f', 'matte', 0) if False else None
    for s in (-1, 1): quadstrip(k, [[(s * 7.8, 7.2, z), (0, 11.4, z)] for z in (-33.6, -6)], '#6d6a5f', flip=s < 0); [bx(k, s * 7.05, 1.4, -31 + i * 3.6, .2, 3.6, 1.6, '#2c3a3c', 'metal') for i in range(7)]; [bx(k, s * 7.0, u, -20, .4, .3, 26.2, WH) for u in (.8, 5.6)]
    pane(k, [(-7, 7.4, -33.0), (0, 11.2, -33.0), (7, 7.4, -33.0), (0, 7.0, -33.0)], 'matte', BR, (0, 8, -20)); frame_arch(k, 0, 0, 8.4, 3, 4.8, .5, .7, WH); bx(k, 0, 0, 8.5, 2.6, 4, .2, '#33261d'); return k.object('octhall', 32)
def grandhotel():
    k = Kit(); bx(k, 0, 0, 0, 66, 3.5, 30, '#c9bfa8', b=.1); [bx(k, x, 3.5, 13.6, .9, 5, .9, RED, b=.05) for x in np.linspace(-31, 31, 15)]; bx(k, 0, 8.4, 0, 65, .8, 29.4, GOLD, b=.05); bx(k, 0, 3.5, -1, 60, 5, 24, '#8a6a4b'); u = 9.2
    for i in range(9):
        bx(k, 0, u, 0, 54, 3.4, 19, '#d8cba9'); [bx(k, x, u, s * 10.6, .62, 3.4, .62, RED) for x in np.linspace(-28, 28, 15) for s in (-1, 1)]; bx(k, 0, u + 3.1, 0, 58, .32, 23, '#e8ddbd'); [bx(k, 0, u + .7, s * 11.0, 57, .12, .12, RED) for s in (-1, 1)]; [bx(k, x, u + .5, s * 9.6, 2.6, 2.2, .1, '#ffffff' if (n_ * 7 + i * 3) % 5 == 0 else '#3a3f3c', 'lamp' if (n_ * 7 + i * 3) % 5 == 0 else 'metal') for n_, x in enumerate(np.linspace(-26, 26, 14)) for s in (-1, 1)]; u += 3.42
    croof(k, 0, u, 0, 60, 24, 6.5, 2.6, 2.2, '#d9952f', step=.8, trim='#c23b2c'); bx(k, 0, u + 3.2, 0, 40, 4, 13, '#d8cba9'); [bx(k, x, u + 3.2, s * 6.8, .5, 4, .5, RED) for x in np.linspace(-19, 19, 11) for s in (-1, 1)]; croof(k, 0, u + 7.2, 0, 42, 14, 8.0, 2.4, 2.4, '#d9952f', step=.8, trim='#c23b2c'); return k.object('grandhotel', 34)
def redfort():
    k = Kit(); R = '#9c3d2c'; bx(k, 0, 0, 0, 16, 2.0, 16, '#b8ad97', b=.1); bx(k, 0, 2, 0, 12.4, 11, 12.4, R, b=.08); [bx(k, 0, u, 0, 12.8, .4, 12.8, '#e3d9c3', b=.04) for u in (2.2, 7.2, 12.6)]
    for a in (-1, 1):
        for c in (-1, 1): k.lathe([(1.1, 0), (1.1, 2.6), (1.3, 2.7), (1.3, 3.2), (0, 3.2)], at=(a * 6, 12.4, c * 6), seg=12, color=R)
        for i in range(5): bx(k, -4 + i * 2, 13.0, a * 6, 1.0, 1.0, .7, R); bx(k, a * 6, 13.0, -4 + i * 2, .7, 1.0, 1.0, R)
        for i in range(3): [bx(k, -3.6 + i * 3.6, u, a * 6.24, 1.1, 2.2, .1, '#2c3a3c', 'metal') for u in (3.6, 8.6)]; [bx(k, a * 6.24, u, -3.6 + i * 3.6, .1, 2.2, 1.1, '#2c3a3c', 'metal') for u in (3.6, 8.6)]
    x0 = 24; bx(k, x0, 0, 0, 20, 9, 13, R, b=.05)
    for u in (0, 4.6):
        for i in range(6): frame_arch(k, x0 - 8.2 + i * 3.3, u + .3, 8.3, 2.3, 3.6, .35, .4, '#e3d9c3', n=8); bx(k, x0 - 8.2 + i * 3.3 + 1.65, u, 8.4, .8, 4.4, .7, R)
        bx(k, x0, u + 4.3, 7.6, 20.6, .4, 2.6, '#e3d9c3'); bx(k, x0, u + .1, 6.8, 20, 4.2, .1, '#5b3226')
    croof(k, x0, 9.2, 1, 20, 15, 3.4, 1.0, 0, '#8a4a35', ridge=False, step=.5, trim='#8a4a35'); [bx(k, x0 + e * 7, 10, -1, 1.2, 4.4, 1.2, R) for e in (-1, 1)]; k.tube([(0, 13, 0), (0, 21, 0)], .08, '#c9cecd', 'metal', 5); return k.object('redfort', 32)
def teahouse():
    """Hillside tea house: stacked wooden storeys, wide windows, rows of red lanterns."""
    k = Kit(); u = 0; W = 17; bx(k, 0, 0, 0, 20, 2.4, 14, '#7c7668', b=.1)
    u = 2.4
    for i, (w, d, z) in enumerate(((17, 11, 0), (15.5, 10, -.4), (13, 8.4, -.9), (8, 6, -1.4))):
        bx(k, 0, u, z, w, 3.2, d, '#4a3426' if i % 2 else '#57402e'); [bx(k, x, u + .8, z + d / 2 + .04, w / 7.6, 1.9, .10, '#ffffff', 'lamp') for x in np.linspace(-w / 2 + w / 14 + .3, w / 2 - w / 14 - .3, 7)]; [bx(k, x, u + .3, z + d / 2 + .12, .14, 2.7, .12, '#2f2018') for x in np.linspace(-w / 2 + .1, w / 2 - .1, 15)]; [bx(k, 0, u + e, z + d / 2 + .12, w, .12, .14, '#2f2018') for e in (.75, 1.7, 2.75)]; [bx(k, s * (w / 2 + .04), u + .9, z + q, .1, 1.7, 1.6, '#ffffff', 'lamp') for s in (-1, 1) for q in (-2, 1)]
        croof(k, 0, u + 3.1, z, w, d, .95, 1.15, .3, '#3f4a47', ridge=i == 3, step=.4, trim='#2f3a37'); [lantern(k, x, u + 3.0, z + d / 2 + .8, .30) for x in np.linspace(-w / 2 + .6, w / 2 - .6, int(w / 1.25))]; u += 3.25
    [bx(k, -11.5 - i * 0, i * .28, 8 - i * .42, 3.4, .30, .5, '#8f897b') for i in range(34)]; [post(k, -9.6, 0, 7 - i * 3, 5 + i, .07, '#4a3426') for i in range(4)]; [lantern(k, -9.6, 5 + i, 7 - i * 3, .26) for i in range(4)]; return k.object('teahouse', 34)
def queenrock():
    k = Kit(); rnd = np.random.default_rng(4); C = ['#b08a5a', '#c09a68', '#a37d50']
    k.lathe([(1.9, 0), (1.3, .5), (.62, 1.5), (.42, 2.4), (.40, 2.9), (.62, 3.3)], at=(0, 0, 0), seg=16, color=C[0]); k.blob(.05, 4.15, -.15, .78, .95, .92, C[1], 'matte', 3, .06, 2); k.blob(0, 4.75, -.75, .55, .60, .75, C[1], 'matte', 3, .08, 5); k.blob(0, 4.05, .62, .26, .30, .40, C[1], 'matte', 2); k.blob(0, 3.62, .45, .30, .22, .32, C[2], 'matte', 2)
    for i in range(16): a = rnd.random() * 6.28; r = 4 + rnd.random() * 13; s = .5 + rnd.random() * .9; x, z = math.cos(a) * r, math.sin(a) * r; k.lathe([(.9 * s, 0), (.45 * s, .5 * s), (.32 * s, 1.3 * s), (.5 * s, 1.6 * s)], at=(x, 0, z), seg=10, color=C[i % 3]); k.blob(x, 2.0 * s, z, 1.0 * s, .55 * s, .95 * s, C[(i + 1) % 3], 'matte', 2, .12, i)
    for i in range(5): stack(k, [(math.cos(a) * (18 - i * 1.5) * (1 + .12 * math.sin(a * 3 + i)), math.sin(a) * (15 - i * 1.3) * (1 + .1 * math.cos(a * 4))) for a in np.linspace(0, 2 * PI, 25)[:-1]], [(-1.2 + i * .28, 1.02), (-.9 + i * .28, 1)], C[i % 3]); 
    return k.object('queenrock', 50)
def harbourrow():
    """A row of brightly painted harbour houses."""
    k = Kit(); C = ['#d8574a', '#e8b23f', '#4f9d8f', '#5f86c2', '#e38a4b', '#c9698c', '#8fb556', '#e8dfc4', '#4a7f9d', '#d96f5a']; x = -36
    for i, c in enumerate(C):
        w = 6.4 + (i * 7 % 3) * .8; h = 7 + (i * 5 % 4) * 2.4; bx(k, x + w / 2, 0, 0, w - .05, h, 10, c); bx(k, x + w / 2, h, 0, w + .1, .35, 10.4, '#efe9da'); n = int(h // 3.1)
        for f_ in range(n):
            [bx(k, x + w * q, f_ * 3.1 + 1.0, 5.03, w * .26, 1.6, .12, '#ffffff' if (i + f_) % 3 == 0 else '#2f4247', 'lamp' if (i + f_) % 3 == 0 else 'metal') for q in ((.28, .72) if f_ else ())]; [bx(k, x + w * q, f_ * 3.1 + .85, 5.12, w * .30, .12, .3, '#efe9da') for q in ((.28, .72) if f_ else ())]
        bx(k, x + w / 2, .1, 5.05, w * .8, 2.6, .14, '#6b777a', 'metal'); [bx(k, x + w / 2, .3 + q * .3, 5.13, w * .78, .05, .03, '#525d60') for q in range(8)]; bx(k, x + w / 2, 2.8, 5.7, w * .9, .12, 1.5, '#d8d2c2', r=(.18, 0, 0)); (i % 3 == 0) and k.lathe([(0, 0), (.9, 0), (.9, 1.6), (0, 1.8)], at=(x + w * .6, h + .3, -2), seg=14, color='#c9cecd', group='metal'); x += w
    return k.object('harbourrow', 34)
def tower_ctl():
    k = Kit(); bx(k, 0, 0, 0, 90, 13, 26, '#dfe2dd', b=.2); [bx(k, x, 1.2, 13.05, 5.4, 10.6, .3, '#4d7078', 'metal') for x in np.linspace(-41, 41, 14)]
    quadstrip(k, [[(x, 13 + 5 * math.sin((x + 50) / 100 * PI), z) for x in np.linspace(-50, 50, 25)] for z in (-17, 20)], '#eef0ec', 'metal', flip=True); quadstrip(k, [[(x, 12.5 + 5 * math.sin((x + 50) / 100 * PI), z) for x in np.linspace(-50, 50, 25)] for z in (-17, 20)], '#cfd3cd'); [k.tube([(x, 0, 18), (x, 13.4 + 4.5 * math.sin((x + 50) / 100 * PI), 19)], .28, '#eef0ec', 'metal', 8) for x in np.linspace(-44, 44, 12)]; bx(k, 0, 9.6, 17, 88, .3, 7, '#d5d8d2', 'metal'); bx(k, 0, 9.4, 17, 80, .1, .5, '#ffffff', 'lamp')
    k.lathe([(4.2, 0), (3.0, 4), (2.6, 34), (4.4, 38), (5.6, 39), (5.6, 40)], at=(62, 0, -4), seg=20, color='#e6e3d8'); k.lathe([(5.2, 40), (6.2, 44)], at=(62, 0, -4), seg=20, color='#ffffff', group='glass'); k.lathe([(0, 40), (5, 40)], at=(62, 0, -4), seg=20, color='#8b9391'); k.lathe([(6.8, 44), (6.8, 45), (3, 46.4), (0, 46.6)], at=(62, 0, -4), seg=20, color='#eef0ec', group='metal'); k.tube([(62, 46, -4), (62, 54, -4)], .14, '#c23b2c', 'matte', 6); return k.object('airterminal', 34)
def wheelpark():
    k = Kit(); R = 27; C = 31
    for s in (-1, 1):
        k.tube([(math.cos(a) * R, C + math.sin(a) * R, s * 1.5) for a in np.linspace(0, 2 * PI, 49)[:-1]], .24, '#e9e7dd', 'metal', 6, True); k.tube([(math.cos(a) * R * .86, C + math.sin(a) * R * .86, s * 1.5) for a in np.linspace(0, 2 * PI, 41)[:-1]], .14, '#ffffff', 'lamp', 5, True); [k.tube([(0, C, s * 2.2), (math.cos(a) * R, C + math.sin(a) * R, s * 1.5)], .07, '#e9e7dd', 'metal', 4) for a in np.linspace(0, 2 * PI, 25)[:-1]]; [k.tube([(0, C, s * 3.4), (q * 15, 0, s * 6)], .62, '#d8574a', 'matte', 10) for q in (-1, 1)]
    k.lathe([(0, -3.6), (1.7, -3.6), (1.7, 3.6), (0, 3.6)], 'o', (0, C, 0), 20, '#8b9391', 'metal'); cs = ['#d8574a', '#e8b23f', '#4f9d8f', '#5f86c2', '#c9698c', '#e38a4b']
    for i in range(24): a = i / 24 * 2 * PI; x, u = math.cos(a) * R, C + math.sin(a) * R; k.box(x, u - 1.5, 0, 1.9, .9, 1.7, cs[i % 6], bevel=.25, seg=2); k.box(x, u - .75, 0, 1.75, .9, 1.55, '#ffffff', 'glass', bevel=.2, seg=1); k.box(x, u - .1, 0, 1.95, .3, 1.75, cs[i % 6], bevel=.12, seg=1)
    bx(k, 0, 0, 0, 34, 1.2, 16, '#b9b3a4', b=.1); bx(k, 0, 1.2, 7, 12, 4, 4, '#e9e7dd', b=.2); bx(k, 0, 4.2, 9.2, 11, .8, .2, '#ffffff', 'lamp'); return k.object('ferriswheel', 40)
def archbridge(name='redbridge', L=150, H=26, c='#c2392b'):
    """Single tied arch over the roadway, which passes through along +o."""
    def f():
        k = Kit(); n = 26
        for s in (-1, 1):
            P = [(s * (14.5 - 3.5 * math.sin(i / n * PI)), 1 + H * math.sin(i / n * PI), -L / 2 + L * i / n) for i in range(n + 1)]; k.tube(P, 1.0, c, 'matte', 6); [k.tube([P[i], (s * 14.5, .4, P[i][2])], .10, '#e6d9cf', 'metal', 5) for i in range(2, n - 1)]; bx(k, s * 14.5, -.6, 0, 1.4, 1.7, L, c, b=.1); bx(k, s * 13.4, .1, 0, .3, 1.1, L, '#d8d2c2'); [bx(k, s * 14.5, -8, z * (L / 2 - 3), 5, 8, 6, STOD, b=.2) for z in (-1, 1)]
        [k.tube([(-(14.5 - 3.5 * math.sin(i / n * PI)), 1 + H * math.sin(i / n * PI), -L / 2 + L * i / n), (14.5 - 3.5 * math.sin(i / n * PI), 1 + H * math.sin(i / n * PI), -L / 2 + L * i / n)], .45, c, 'matte', 6) for i in range(6, n - 5, 2)]; return k.object(name, 40)
    f.__name__ = name; return f
def trussbridge():
    k = Kit(); L = 72; c = '#b8402f'; n = 8
    for s in (-1, 1):
        x = s * 10.5; [k.box(x, u, 0, .6, .6, L, c, bevel=.05, seg=1) for u in (.4, 9.5)]
        for i in range(n + 1): z = -L / 2 + L * i / n; k.box(x, 5, z, .45, 9, .45, c, bevel=.03, seg=1); (i < n) and k.tube([(x, .5 if i % 2 else 9.4, z), (x, 9.4 if i % 2 else .5, z + L / n)], .26, c, 'matte', 5)
        bx(k, x - s * .7, .1, 0, .12, 1.0, L, '#d8d2c2')
    for i in range(n + 1): z = -L / 2 + L * i / n; k.box(0, 9.5, z, 21, .45, .45, c, bevel=.03, seg=1); (i < n) and [k.tube([(-10.5 * e, 9.5, z), (10.5 * e, 9.5, z + L / n)], .14, c, 'matte', 4) for e in (-1, 1)]
    return k.object('trussbridge', 40)
# ---- middle and south
def buddha(k, x, u, o, s, c, group='matte', seated=True):
    B = lambda dx, du, do, a, b, d, sub=3: k.blob(x + dx * s, u + du * s, o + do * s, a * s, b * s, d * s, c, group, sub)
    if seated:
        [B(e * 1.55, .75, .75, 1.75, .72, 1.15) for e in (-1, 1)]; B(0, .62, 1.2, 1.9, .55, .9); B(0, 2.5, 0, 1.55, 1.75, 1.05); B(0, 3.6, 0, 1.75, .85, .95); [B(e * 1.75, 2.75, .1, .55, 1.25, .60) for e in (-1, 1)]; [B(e * .95, 1.55, 1.0, .95, .42, .55) for e in (-1, 1)]; B(0, 1.55, 1.45, .55, .30, .38); h = 5.25
        for i in range(7): k.tube([(x + math.cos(a) * (1.35 - i * .1) * s, u + (3.7 - i * .42) * s + math.sin(a) * .5 * s, o + (.72 + .06 * i) * s) for a in np.linspace(PI * 1.08, PI * 1.92, 10)], .045 * s, c, group, 4)
    else:
        k.lathe([(1.35 * s, 0), (1.25 * s, 1.2 * s), (1.0 * s, 4 * s), (1.15 * s, 6 * s), (1.35 * s, 7.2 * s), (.95 * s, 8.2 * s), (.4 * s, 8.7 * s)], at=(x, u, o), seg=22, color=c, group=group); [B(e * 1.25, 6.4, .2, .42, 1.3, .5) for e in (-1, 1)]; B(-1.0, 7.4, .9, .28, .7, .28); B(1.1, 5.2, .9, .3, .3, .7); h = 9.45; [k.tube([(x + math.cos(a) * 1.0 * s, u + (6.2 - i * .75) * s + math.sin(a) * .8 * s, o + 1.05 * s) for a in np.linspace(PI * 1.1, PI * 1.9, 9)], .06 * s, c, group, 4) for i in range(6)]
    B(0, h - .55, 0, .48, .5, .48); B(0, h + .25, .05, .78, .95, .82); [B(e * .78, h + .05, 0, .13, .45, .2, 2) for e in (-1, 1)]; B(0, h + 1.05, -.05, .42, .36, .42, 2); B(0, h + .15, .85, .12, .24, .12, 2)
    rnd = [(math.cos(a) * math.cos(b), math.sin(b), math.sin(a) * math.cos(b)) for b in (.45, .75, 1.05, 1.35) for a in np.linspace(0, 2 * PI, int(18 * math.cos(b)) + 3)[:-1]]
    for a, b, d in rnd:
        if d > .55 and b < .75: continue
        k.blob(x + a * .80 * s, u + (h + .25) * s + b * .97 * s, o + (.03 + d * .84) * s, .105 * s, .105 * s, .105 * s, c, group, 1)
def buddha_seated(): k = Kit(); stack(k, prong(8, 9, PI / 8), [(0, 1.1), (1.2, 1.08), (1.2, 1), (3.2, .96), (3.2, 1.02), (3.8, 1.02)], '#8f897b'); [k.blob(math.cos(a) * 7.4, 4.4, math.sin(a) * 7.0, 1.5, .85, 1.3, '#4b4a45', 'matte', 2) for a in np.linspace(0, 2 * PI, 17)[:-1]]; stack(k, prong(16, 6.8), [(3.8, 1), (5.2, 1)], '#4b4a45'); buddha(k, 0, 5.2, -.4, 2.6, '#3a3a37'); [bx(k, 0, i * .3, 13.5 - i * .5, 8, .3, .6, STO) for i in range(8)]; return k.object('buddha_seated', 60)
def buddha_gold(): k = Kit(); bx(k, 0, 0, 0, 26, 5, 26, '#c9a86a', b=.2); stack(k, prong(8, 9, PI / 8), [(5, 1), (9, .92), (9, 1), (10, 1)], '#b98f45'); [k.blob(math.cos(a) * 7, 10.4, math.sin(a) * 7, 1.7, .9, 1.4, '#d9a441', 'metal', 2) for a in np.linspace(0, 2 * PI, 15)[:-1]]; buddha(k, 0, 10.4, 0, 3.4, '#d9a441', 'metal', False); return k.object('buddha_gold', 60)
def twintowers():
    """Two seven-storey lake towers joined to the shore by a zigzag bridge."""
    k = Kit(); return k.object('x')
def chikan():
    k = Kit(); bx(k, 0, 0, 0, 34, 3.4, 26, BRICK, b=.1); [bx(k, x, .4, 13.05, 2.2, 2.4, .3, '#8a4631') for x in np.linspace(-14, 14, 8)]; bx(k, 0, 3.4, 0, 34.6, .3, 26.6, '#d8cbb0'); [k.tube([(-17, 4.2, e * 13), (17, 4.2, e * 13)], .12, '#d8cbb0', 'matte', 5) for e in (-1, 1)]; [bx(k, 0, i * .34, 17.4 - i * .46, 5, .34, .6, STO) for i in range(10)]
    for x, w in ((-8, 13), (8, 13)):
        [post(k, x + a * w * .46, 3.7, b * 4.6, 3.6, .22, RED) for a in (-1, -.34, .34, 1) for b in (-1, 1)]; bx(k, x, 3.7, 0, w * .76, 3.6, 7.0, '#c9b893'); bx(k, x, 3.7, 3.55, w * .3, 3.0, .15, REDD); croof(k, x, 7.3, 0, w, 10, 2.0, 1.3, 1.1, TILE); bx(k, x, 8.8, 0, w * .6, 2.8, 5.2, RED); [post(k, x + a * w * .34, 8.7, b * 3.1, 2.8, .15, REDD) for a in (-1, 0, 1) for b in (-1, 1)]; croof(k, x, 11.5, 0, w * .72, 6.4, 2.8, 1.2, 1.2, TILE)
    [bx(k, -13 + i * 2.6, 0, 15.2, 1.2, .5, 2.0, '#8f897b', b=.1) for i in range(4)]; [bx(k, -13 + i * 2.6, .5, 15.2, .9, 2.0, .3, '#a39d8f', b=.08) for i in range(4)]; return k.object('chikan', 36)
def whitefort():
    k = Kit(); [bx(k, 0, i * 3, 0, 46 - i * 9, 3, 38 - i * 8, BRICK, b=.12) for i in range(3)]; [[bx(k, 0, i * 3 + 2.7, 0, 46.5 - i * 9, .35, 38.5 - i * 8, '#d8cbb0')] for i in range(3)]; [bx(k, 0, i * .3, 21.4 - i * .4, 6, .3, .5, STO) for i in range(30)]
    bx(k, -4, 9, -2, 16, 4.6, 10, '#efe9da', b=.05); croof(k, -4, 13.6, -2, 16, 10, 2.6, .9, 0, '#b5523a', ridge=False, step=.5, trim='#b5523a'); [bx(k, -10 + i * 3, 9.9, 3.05, 1.5, 2.2, .1, '#3c5257', 'metal') for i in range(5)]
    bx(k, 9.5, 9, -2, 6.2, 13, 6.2, '#efe9da', b=.05); [bx(k, 9.5 + a * 3.12 * (1 - c), 17, -2 + a * 3.12 * c, 1.6 if c else .1, 2.4, .1 if c else 1.6, '#3c5257', 'metal') for a in (-1, 1) for c in (0, 1)]; bx(k, 9.5, 22, -2, 7.2, .5, 7.2, '#d8cbb0'); stack(k, [(-1, -1), (1, -1), (1, 1), (-1, 1)], [(22.5, 3.8), (28.5, .1)], '#b5352a', at=(9.5, -2)); k.tube([(9.5, 28, -2), (9.5, 31, -2)], .06, '#2b2b2b', 'matte', 5); return k.object('whitefort', 34)
def kh85():
    """Harbour tower on two legs that join above the gap."""
    k = Kit(); C, C2 = '#8a7f73', '#5f6f74'; bx(k, 0, 0, 0, 62, 14, 40, '#b0a595', b=.2); [bx(k, x, 2, 20.05, 4.6, 9, .3, '#3c5257', 'metal') for x in np.linspace(-27, 27, 10)]
    def body(x, w, d, u0, u1):
        bx(k, x, u0, 0, w, u1 - u0, d, C, b=.3); u = u0 + 1
        while u < u1 - 1.4: bx(k, x, u, 0, w + .14, 1.5, d + .14, C2, 'metal'); u += 3.0
        [bx(k, x + a * (w / 2 + .1), u0, b * (d / 2 + .1), 1.4, u1 - u0, 1.4, '#a99c8c') for a in (-1, 1) for b in (-1, 1)]
    [body(s * 15.5, 15, 24, 14, 84) for s in (-1, 1)]; body(0, 46, 24, 84, 118); body(0, 30, 21, 118, 150); body(0, 18, 17, 150, 186); [prism(k, [(-10, 118), (10, 118), (8, 124), (-8, 124)], 7, '#a99c8c', 'matte', .1, 1, x=s * 19) for s in (-1, 1)]; stack(k, [(-1, -1), (1, -1), (1, 1), (-1, 1)], [(186, 8.2), (194, 5.2), (200, 2.4), (201, .6)], '#6f8a8c', 'metal'); k.tube([(0, 200, 0), (0, 222, 0)], .5, '#d5d8d2', 'metal', 8); [bx(k, 0, u, e * 12.2, 46, .5, .2, '#ffffff', 'lamp') for u in (84, 117) for e in (-1, 1)]; frame_arch(k, 0, 14, 12, 15, 62, 1.4, 1, '#a99c8c', n=12); return k.object('kh85', 30)
def lighthouse():
    k = Kit(); bx(k, 0, 0, 0, 30, 1.0, 22, '#d8d2c2', b=.1); W = '#f3f1ea'; k.lathe([(3.6, 1), (3.4, 2), (2.7, 13), (3.3, 13.6), (3.6, 14), (3.6, 14.4)], seg=24, color=W); [k.lathe([(3.55, 14.4 + e), (3.55, 14.5 + e)], seg=20, color='#2b3134') for e in (.5, 1.0)]; [k.tube([(math.cos(a) * 3.5, 14.4, math.sin(a) * 3.5), (math.cos(a) * 3.5, 15.5, math.sin(a) * 3.5)], .04, '#2b3134', 'matte', 4) for a in np.linspace(0, 2 * PI, 17)[:-1]]; k.lathe([(1.9, 14.4), (1.9, 15.3), (1.9, 17.6)], seg=16, color='#ffffff', group='glass'); k.lathe([(0, 15), (.8, 15.2), (1.0, 16.2), (.8, 17.2), (0, 17.4)], seg=14, color='#ffffff', group='lamp'); k.lathe([(2.3, 17.6), (2.2, 17.9), (1.2, 19.2), (.3, 19.7), (.25, 20.4), (0, 20.6)], seg=18, color='#2b3134')
    bx(k, -8.5, 1, 0, 11, 4, 9, W, b=.05); bx(k, -8.5, 5, 0, 11.8, .5, 9.8, '#d8d2c2'); [bx(k, -12 + i * 3.4, 2, 4.53, 1.2, 1.9, .1, '#33474c', 'metal') for i in range(3)]; [bx(k, x, 1, z, .8, 1.4, .8, W) for x in np.linspace(-14.5, 14.5, 13) for z in (-10.6, 10.6)]; [bx(k, 0, 1, z, 29.6, .9, .4, W) for z in (-10.6, 10.6)]; bx(k, 2.75, 1, 2.1, 1.2, 2.3, .4, '#6b4a33', r=(0, .9, 0)); return k.object('lighthouse', 40)
def eightarch():
    """Footbridge of eight waves to an islet; walks along +o."""
    k = Kit(); n = 8; S = 24; L = n * S; f = lambda z: 3.6 + 2.6 * abs(math.sin((z + L / 2) / S * PI)) ** .8; Z = np.linspace(-L / 2, L / 2, 129)
    quadstrip(k, [[(-1.7, f(z), z), (1.7, f(z), z)] for z in Z], '#c9c2b2', flip=True); quadstrip(k, [[(-1.8, f(z) - .5, z), (1.8, f(z) - .5, z)] for z in Z], '#b3412f'); 
    for s in (-1, 1): quadstrip(k, [[(s * 1.8, f(z) - .5, z), (s * 1.8, f(z) + .06, z)] for z in Z], '#b3412f', flip=s < 0); k.tube([(s * 1.7, f(z) + 1.05, z) for z in Z[::2]], .07, '#e9e2d0', 'matte', 5); [k.tube([(s * 1.7, f(z), z), (s * 1.7, f(z) + 1.05, z)], .04, '#e9e2d0', 'matte', 4) for z in Z[::3]]
    for i in range(n): z0 = -L / 2 + i * S; [k.tube([(s * 1.5, -1.5 + (f(z0 + S / 2) + .8) * math.sin(t * PI), z0 + S * t) for t in np.linspace(0, 1, 13)], .42, '#c2503a', 'matte', 6) for s in (-1, 1)]
    for i in range(n + 1): bx(k, 0, -3, -L / 2 + i * S, 5, 4.4, 2.6, '#8f897b', b=.2)
    return k.object('eightarch', 50)
def taroko():
    k = Kit(); R = '#b5352a'
    for x in (-5.4, 5.4): bx(k, x, 0, 0, 2.2, 1.2, 2.2, STO, b=.08); post(k, x, 1.2, 0, 9.2, .55, R)
    for x in (-10.2, 10.2): bx(k, x, 0, 0, 1.8, 1.0, 1.8, STO, b=.08); post(k, x, 1.0, 0, 6.4, .42, R)
    bx(k, 0, 8.0, 0, 13, .8, .8, '#2f7f6b', b=.03); bx(k, 0, 9.6, 0, 13, .7, .9, '#2f7f6b', b=.03); bx(k, 0, 8.8, 0, 10, .8, .3, '#1f3f66'); [bx(k, (i - 2.5) * 1.5, 8.9, e * .18, .8, .6, .06, GOLD) for i in range(6) for e in (-1, 1)]; croof(k, 0, 10.4, 0, 13, 2.6, 2.0, 1.3, 1.1, '#3f8f6f', step=.36, trim='#d9a441')
    for s in (-1, 1): bx(k, s * 7.8, 5.8, 0, 5.4, .6, .7, '#2f7f6b', b=.03); bx(k, s * 7.8, 6.8, 0, 5.4, .5, .8, '#2f7f6b', b=.03); bx(k, s * 7.8, 6.2, 0, 4.2, .6, .25, '#1f3f66'); croof(k, s * 7.9, 7.4, 0, 5.4, 2.2, 1.5, 1.0, .8, '#3f8f6f', step=.36, trim='#d9a441', ridge=False)
    return k.object('mountaingate', 36)
def forestrain():
    """Red narrow-gauge mountain train: engine and two coaches on a short platform."""
    k = Kit(); R = '#b8352a'
    for i, z in enumerate((9.4, 0, -9.4)):
        prism(k, [(z - 4.4, .8), (z - 4.4, 2.9), (z - 4.2, 3.05), (z + (4.2 if i else 2.0), 3.05), (z + (4.4 if i else 2.4), 2.9), (z + (4.4 if i else 2.5), 1.95 if not i else 2.2), (z + 4.4, 1.9 if not i else 2.0), (z + 4.4, .8)], 2.1, bevel=.08, seg=2, color='#ffffff', group='paint'); bx(k, 0, 1.55, z, 2.14, .16, 8.7, '#efe6d2'); bx(k, 0, .45, z, 1.5, .4, 7.6, '#23282b'); [k.lathe([(0, -.06), (.33, -.06), (.33, .06), (0, .06)], 'x', (s * .55, .36, z + q), 14, '#3a4043', 'metal') for s in (-1, 1) for q in (-3, -2, 2, 3)]
        [bx(k, s * 1.06, 1.85, z + q, .03, .75, 1.05, '#2f4247', 'metal') for s in (-1, 1) for q in ((-3.2, -1.9, -.6, .7, 2.0, 3.3) if i else (-3.2, -1.6))]
    k.lathe([(.12, 0), (.16, .1), (0, .1)], at=(0, 3.0, 9), seg=8, color='#2b2b2b'); k.blob(0, 1.5, 13.85, .17, .17, .06, '#ffffff', 'lamp', 2); [bx(k, s * .55, .0, 0, .07, .12, 34, '#6d5f54', 'metal') for s in (-1, 1)]; [bx(k, 0, -.06, -16.5 + i * .75, 1.7, .10, .2, WOODB) for i in range(45)]
    bx(k, 4.6, 0, 0, 5.2, .75, 32, '#a39d8f', b=.03); [post(k, 5.8, .75, -13 + i * 5.2, 3.2, .16, WOODB) for i in range(6)]; [quadstrip(k, [[(5.6 + s * 3.4, 3.9, z), (5.6, 5.3, z)] for z in (-15, 15)], '#5a4a3c', flip=s < 0) for s in (-1, 1)]; [quadstrip(k, [[(5.6 + s * 3.4, 3.78, z), (5.6, 5.18, z)] for z in (-15, 15)], '#8a6a4b', flip=s > 0) for s in (-1, 1)]; [bx(k, 6.4, .75, -9 + i * 9, .5, .45, 2.4, WOODB) for i in range(3)]; return k.object('foresttrain', 36)
def giantree():
    k = Kit(); rnd = np.random.default_rng(8); n = 26
    R = [[((3.4 * (1 - t) ** 1.7 + 1.15 * (1 - t * .75)) * (1 + .16 * math.sin(a * 5 + t * 3) * (1 - t)) * math.cos(a), t * 34, (3.4 * (1 - t) ** 1.7 + 1.15 * (1 - t * .75)) * (1 + .16 * math.sin(a * 5 + t * 3) * (1 - t)) * math.sin(a)) for a in np.linspace(0, 2 * PI, n + 1)[:-1]] for t in np.linspace(0, 1, 13)]; quadstrip(k, R, '#6b4a38', closed=True, flip=True, colors=lambda i, j: '#6b4a38' if j % 2 else '#7d5a45')
    for i in range(20): t = .42 + .56 * i / 20; a = i * 2.4; L = (1.1 - t) * 11 + 1.5; x, z = math.cos(a), math.sin(a); k.tube([(x * .8, t * 34, z * .8), (x * L * .6, t * 34 + .8, z * L * .6), (x * L, t * 34 + .3, z * L)], lambda v: .34 * (1 - v * .7) * (1.2 - t), '#6b4a38', 'matte', 6); [k.blob(x * L * q + rnd.normal() * .6, t * 34 + 1.0 + rnd.random(), z * L * q + rnd.normal() * .6, 2.1 * (1.25 - t) + .5, .9, 2.0 * (1.25 - t) + .5, ('#3f5f3a', '#4b6e42', '#365434')[(i + e) % 3], 'matte', 2, .22, i * 3 + e) for e, q in enumerate((.55, .8, 1.05))]
    k.blob(0, 35, 0, 1.8, 2.6, 1.8, '#4b6e42', 'matte', 2, .22, 2); return k.object('giantree', 60)
def wedge():
    """Museum shaped like the tilted bedrock of the north-east shore."""
    k = Kit(); C = ['#8f8b82', '#7d7a72', '#a39e92']
    def tilt(x, o, w, d, h, s):
        b = bmesh.new(); V = [b.verts.new(G(p)) for p in ((x - w / 2, 0, o - d / 2), (x + w / 2, 0, o - d / 2), (x + w / 2, 0, o + d / 2), (x - w / 2, 0, o + d / 2), (x + s * w / 2, h, o - d / 2), (x + s * w / 2, h, o + d / 2))]; f = [(0, 1, 2, 3), (1, 4, 5, 2) if s > 0 else (0, 3, 5, 4), (0, 4, 5, 3) if s > 0 else (1, 2, 5, 4), (0, 1, 4), (3, 5, 2)]
        for q in f:
            u = []; [u.append(V[i]) for i in q if V[i] not in u]
            try: b.faces.new(u)
            except ValueError: pass
        bmesh.ops.recalc_face_normals(b, faces=b.faces); k._take(b, C[0], 'matte')
        n = int(d / 1.2)
        for i in range(n): z = o - d / 2 + (i + .5) * d / n; k.box(x, h / 2 + .06, z, math.hypot(w, h), .10, d / n * .82, C[(i * 7) % 3], bevel=0, seg=0, rot=(0, 0, math.atan2(h, w) * s))
    tilt(-6, 0, 46, 22, 24, 1); tilt(16, 15, 30, 12, 15, 1); tilt(8, -16, 26, 9, 11, -1); [bx(k, 17.1, 2 + i * 3.6, -8 + j * 4, .3, 2.8, 3.4, '#3c5257', 'metal') for i in range(5) for j in range(5)]; [bx(k, 31.1, 1.5 + i * 3.4, 10.5 + j * 3.2, .3, 2.6, 2.7, '#ffffff' if (i + j) % 3 == 0 else '#3c5257', 'lamp' if (i + j) % 3 == 0 else 'metal') for i in range(3) for j in range(4)]; return k.object('wedgemuseum', 40)
def balloon():
    k = Kit(); C = ['#d8453a', '#f2ead8', '#e8a23a', '#f2ead8', '#3f7fa8', '#f2ead8']; n = 24; P = [(1.0, 5.2), (2.6, 7.2), (4.8, 10.2), (6.4, 13.4), (6.9, 16.4), (6.2, 19.4), (4.2, 21.6), (1.8, 22.7), (0.02, 22.9)]
    quadstrip(k, [[(math.cos(a) * r, u, math.sin(a) * r) for a in np.linspace(0, 2 * PI, n + 1)[:-1]] for r, u in P], '#ffffff', closed=True, flip=True, colors=lambda i, j: C[(j // 2 + (0 if i < 7 else 1)) % 6]); quadstrip(k, [[(math.cos(a) * r * .985, u, math.sin(a) * r * .985) for a in np.linspace(0, 2 * PI, 13)[:-1]] for r, u in P[:4]], '#c98a4a', closed=True)
    [k.tube([(a * .62, 1.15, b * .62), (a * .9, 5.3, b * .55)], .025, '#4a3426', 'matte', 4) for a in (-1, 1) for b in (-1, 1)]; k.box(0, .6, 0, 1.5, 1.15, 1.5, '#8a6236', bevel=.08, seg=2); k.box(0, 1.17, 0, 1.6, .10, 1.6, '#5a3a24', bevel=.04, seg=1); k.box(0, .9, 0, 1.3, .6, 1.3, '#2b2018', bevel=0, seg=0); k.lathe([(.12, 0), (.16, .3), (.06, .5)], at=(0, 2.6, 0), seg=10, color='#c9cecd', group='metal'); k.blob(0, 3.6, 0, .20, .55, .20, '#ffffff', 'lamp', 2); return k.object('balloon', 60)
def domehall():
    """White classical museum with a central dome and a long colonnade."""
    k = Kit(); W = '#efebdf'; bx(k, 0, 0, 0, 92, 2.2, 40, '#d8d2c2', b=.1); bx(k, 0, 2.2, -2, 84, 13, 28, W); bx(k, 0, 15.2, -2, 87, 1.4, 31, W, b=.15); [bx(k, x, 16.6, 13.2, .6, 1.0, .4, W) for x in np.linspace(-42, 42, 43)]; bx(k, 0, 17.6, 13.2, 86, .3, .7, W)
    [column(k, x, 2.2, 14.6, 13, .62) for x in [s * (15 + i * 4.6) for s in (-1, 1) for i in range(6)]]; [bx(k, x, 4.2, 12.1, 1.8, 6.6, .2, '#33474c', 'metal') for x in [s * (17.3 + i * 4.6) for s in (-1, 1) for i in range(5)]]
    [column(k, x, 2.2, 20.4, 14, .75) for x in np.linspace(-11, 11, 6)]; bx(k, 0, 16.2, 17, 27, 1.8, 9, W, b=.1); pane(k, [(-14, 18, 21.6), (0, 23.4, 21.6), (14, 18, 21.6), (0, 17.9, 21.6)], 'matte', W, (0, 18, 0)); [quadstrip(k, [[(s * 14.6, 18, z), (0, 23.8, z)] for z in (10, 22)], '#d8d2c2', flip=s < 0) for s in (-1, 1)]; [bx(k, 0, i * .22, 27.4 - i * .5, 26, .22, .6, '#e2ddd0') for i in range(10)]
    k.lathe([(10.5, 16.6), (10.5, 20), (9.6, 20.4), (9.6, 27), (10.4, 27.4), (10.4, 28.2), (9.4, 28.6), (9.2, 31), (7.9, 35), (5.4, 38.4), (2.4, 40.2), (1.7, 40.4), (1.7, 43.4), (1.9, 43.6), (0, 46)], at=(0, 0, -2), seg=36, color='#e6e1d3'); [post(k, math.cos(a) * 10.0, 20.4, -2 + math.sin(a) * 10.0, 6.6, .34, W) for a in np.linspace(0, 2 * PI, 21)[:-1]]; [bx(k, s * 40, 2.2, -2, 10, 17, 32, W, b=.1) for s in (-1, 1)]; [bx(k, s * 40, 19.2, -2, 11, 1.2, 33, W, b=.1) for s in (-1, 1)]; return k.object('domehall', 34)
def warehouses():
    """Pier warehouses turned art space, with a big painted figure made of pipes and panels."""
    k = Kit(); C = ['#b5523a', '#c9c2b2', '#5f8f8c', '#d8a441']
    for i in range(4):
        x = -33 + i * 22; bx(k, x, 0, 0, 20, 7, 30, C[i] if i != 1 else '#c9bfa8'); [quadstrip(k, [[(x + s * 10.6, 6.9, z), (x, 11.2, z)] for z in (-15.6, 15.6)], '#6b777a', flip=s < 0) for s in (-1, 1)]; pane(k, [(x - 10, 7, 15.02), (x, 11, 15.02), (x + 10, 7, 15.02), (x, 6.9, 15.02)], 'matte', C[i] if i != 1 else '#c9bfa8', (x, 7, 0)); bx(k, x, 0, 15.05, 7, 5.4, .2, '#33474c', 'metal'); bx(k, x, 7.4, 15.2, 2.4, 2.4, .2, C[(i + 2) % 4], r=(0, 0, .785)); [bx(k, x + s * 7, 1.6, 15.06, 2.4, 2.4, .1, '#ffffff', 'lamp') for s in (-1, 1)]; [bx(k, x + 10.05 * s, 3.4, -12 + j * 5, .12, 2, 2.6, '#33474c', 'metal') for s in (-1, 1) for j in range(6)]
    k.box(0, 3.4, 24, 2.6, 3.4, 1.8, '#e8a23a', bevel=.2, seg=2); [k.box(s * .75, .9, 24, .9, 1.9, 1.0, '#3f6f9d', bevel=.15, seg=2) for s in (-1, 1)]; k.box(0, 6.2, 24, 2.0, 1.9, 1.8, '#f2ead8', bevel=.25, seg=2); [k.box(s * .42, 6.35, 24.92, .34, .34, .06, '#23282b', bevel=.05, seg=1) for s in (-1, 1)]; k.tube([(1.3, 4.6, 24), (2.5, 5.6, 24.2), (3.0, 7.2, 24.4)], .32, '#e8a23a', 'matte', 8); k.tube([(-1.3, 4.6, 24), (-2.3, 3.6, 24.4), (-2.4, 2.4, 24.8)], .32, '#e8a23a', 'matte', 8); k.box(0, 7.4, 24, 2.3, .5, 2.1, '#d8453a', bevel=.12, seg=1); return k.object('warehouses', 34)
def woodtown():
    """Japanese-era timber houses around a small court."""
    k = Kit()
    for x, z, w, d, yw in ((-13, 0, 13, 9, 0), (4, -5, 14, 8.6, 0), (18, 4, 9, 12, 0), (3, 9, 11, 7.6, 0)):
        bx(k, x, 0, z, w + .6, .55, d + .6, '#8f897b'); bx(k, x, .55, z, w, 3.1, d, '#5a3f2c'); [bx(k, x, .6 + i * .31, z, w + .08, .03, d + .08, '#432e20') for i in range(10)]; [bx(k, x + (i - 1.5) * w / 4.4, 1.0, z + s * (d / 2 + .05), w / 5.6, 2.0, .1, '#ffffff' if (i + s) % 2 else '#e8dfc4', 'lamp' if (i + s) % 2 else 'matte') for i in range(4) for s in (-1, 1)]; [bx(k, x + (i - 1.5) * w / 4.4, 1.0 + q * .5, z + s * (d / 2 + .12), w / 5.6, .05, .05, '#432e20') for i in range(4) for s in (-1, 1) for q in range(5)]; croof(k, x, 3.6, z, w, d, 2.8, 1.1, .15, '#4a5356', ridge=False, step=.42, trim='#3a4346'); k.tube([(x - w / 2 - .6, 6.45, z), (x + w / 2 + .6, 6.45, z)], .22, '#3a4346', 'matte', 6)
    [bx(k, -8 + i * 1.4, .0, 5.5 + math.sin(i) * .4, .9, .12, .8, '#a39d8f', b=.03) for i in range(12)]; [k.blob(*p, .9, .7, .9, '#4b6e42', 'matte', 2, .2, 3) for p in ((-3, .6, 4), (9, .6, 2), (-20, .6, 6), (12, .6, 11))]; return k.object('woodtown', 34)
def kinmen():
    k = Kit(); S = '#c9bfa8'; bx(k, 0, 0, 0, 26, 7, 18, '#b8ad97', b=.15); [bx(k, x, .8, 9.05, 2.2, 3.2, .2, '#4a3426') for x in (-8, 0, 8)]; bx(k, 0, 7, 0, 27, .6, 19, STO, b=.05); [bx(k, x, 7.6, 9.2, .9, 1.0, .5, STO) for x in np.linspace(-13, 13, 14)]; u = 7.6
    for w, d in ((18, 12), (12, 8)): bx(k, 0, u, 0, w, 4.0, d, '#efe6d2'); [post(k, x, u, s * (d / 2 + 1.1), 4.0, .22, RED) for x in np.linspace(-w / 2, w / 2, 5) for s in (-1, 1)]; [bx(k, x, u + .6, s * (d / 2 + .05), 1.6, 2.4, .1, REDD) for x in np.linspace(-w / 2 + 2.2, w / 2 - 2.2, 4) for s in (-1, 1)]; croof(k, 0, u + 4, 0, w, d + 1.6, 2.4, 1.6, 1.2, '#4f8f6f', step=.5, trim=GOLD); u += 5.2
    return k.object('islandtower', 34)
def heartweir():
    k = Kit(); rnd = np.random.default_rng(3)
    def heart(cx, cz, s, n=120): return [(cx + s * 16 * math.sin(t) ** 3 / 16, cz - s * (13 * math.cos(t) - 5 * math.cos(2 * t) - 2 * math.cos(3 * t) - math.cos(4 * t)) / 16) for t in np.linspace(0, 2 * PI, n + 1)[:-1]]
    for cx, cz, s in ((-11, 6, 17), (12, -10, 15)): [k.blob(x + rnd.normal() * .25, .2 + rnd.random() * .3, z + rnd.normal() * .25, 1.0 + rnd.random() * .5, .8, 1.0 + rnd.random() * .5, ('#5b5a52', '#6d6a5f', '#4b4a45')[i % 3], 'matte', 1, .25, i) for i, (x, z) in enumerate(heart(cx, cz, s))]
    [k.blob(-26 - i * 1.3, .2, 26 + i * 1.6, 1.0, .7, 1.0, '#5b5a52', 'matte', 1, .25, i) for i in range(24)]; return k.object('heartweir', 60)
def build_north(make, ground):
    for f, d in ((tp101, 3), (memorial, 2.5), (brickhall, 1.6), (octhall, 1.6), (grandhotel, 2.2), (redfort, 1.4), (teahouse, 1.2), (queenrock, 1.0), (harbourrow, 1.4), (tower_ctl, 2.5), (wheelpark, 1.5), (archbridge(), 2), (trussbridge, 1.2)): make(f, (), d)
def build_middle(make, ground):
    for f, d in ((buddha_seated, 1.6), (pagoda('pagoda'), 1.2), (forestrain, .8), (giantree, 1.6), (woodtown, 1.2), (paifang('gate_blue'), 1.0), (paifang('gate_red', 18, 3, TILE, RED, 9), 1.0)): make(f, (), d)
def build_south(make, ground):
    for f, d in ((buddha_gold, 1.6), (chikan, 1.4), (whitefort, 1.6), (kh85, 3), (pagoda('pagoda7', 7, 4.6, 3.3, 8, '#e8c25a', '#d9952f'), 1.2), (lighthouse, 1.2), (domehall, 2), (warehouses, 1.6)): make(f, (), d)
def build_east(make, ground):
    for f, d in ((eightarch, 1), (taroko, 1), (wedge, 1.6), (balloon, 1), (kinmen, 1.4), (heartweir, .8)): make(f, (), d)
def build_temples(make, ground):
    for f, d in ((temple('temple'), 1.4), (temple('temple_small', 18, 24, False), 1.2)): make(f, (), d)
