# Batch 4: landmarks. The 1917 station front, a lake pavilion, a wave-walled hall front and shared pieces.
STONE, STONED, BRK, GREENR, IRONG = '#e3d5b8', '#cdbd9d', '#b9614a', '#55736a', '#4a5f5a'
def arch_pts(w, h, n=14): return [(-w / 2, 0)] + [(-w / 2 * math.cos(PI * i / n), h - w / 2 + w / 2 * math.sin(PI * i / n)) for i in range(n + 1)] + [(w / 2, 0)]
def frame_arch(k, x, u, o, w, h, t, d, color=STONE, group='matte', n=14, keystone=True):
    """Moulded stone surround of a round-headed opening."""
    b = bmesh.new(); I, O = arch_pts(w, h, n), arch_pts(w + 2 * t, h + t, n); F = []
    for z, sh in ((0, 0), (d * .72, 0), (d, t * .22)):
        F.append([[b.verts.new(G((x + p[0] * (1 + sh * 0), u + p[1], o + z))) for p in Q] for Q in (I, O)])
    m = len(I)
    for i in range(m - 1): b.faces.new((F[2][0][i], F[2][0][i + 1], F[2][1][i + 1], F[2][1][i])); [b.faces.new((F[j][e][i], F[j][e][i + 1], F[j + 1][e][i + 1], F[j + 1][e][i])) for j in (0, 1) for e in (0, 1)]
    bmesh.ops.recalc_face_normals(b, faces=b.faces); k._take(b, color, group)
    if keystone: k.box(x, u + h + t * .35, o + d * .5, t * 1.5, t * 2.0, d * 1.5, color, group, .02, 2, taper=1.25)
def window_arch(k, x, u, o, w, h, bars=(3, 4), color='#e9e0cc'):
    """Glass, glazing bars and a fan light. The glass part keeps its own material in the game."""
    b = bmesh.new(); P = arch_pts(w, h); c = b.verts.new(G((x, u + h * .5, o))); V = [b.verts.new(G((x + p[0], u + p[1], o))) for p in P]
    for i in range(len(V)): b.faces.new((c, V[(i + 1) % len(V)], V[i]))
    b.normal_update()
    if sum(f.normal.y for f in b.faces) > 0: bmesh.ops.reverse_faces(b, faces=b.faces)
    k._take(b, '#ffffff', 'glass'); f = .055; spring = h - w / 2
    for i in range(len(P) - 1): a, c = P[i], P[i + 1]; k.tube([(x + a[0] * .985, u + a[1], o + .03), (x + c[0] * .985, u + c[1], o + .03)], f * .8, color, 'matte', 4, caps=False)
    for i in range(1, bars[0]): xx = -w / 2 + w * i / bars[0]; k.box(x + xx, u + spring / 2, o + .03, f, spring, .05, color, bevel=.006, seg=1)
    for j in range(bars[1] + 1): k.box(x, u + .03 + (spring - .03) * j / bars[1], o + .03, w, f * (1.5 if j == bars[1] else .9), .055, color, bevel=.006, seg=1)
    for a in (PI / 4, PI / 2, 3 * PI / 4): k.tube([(x + math.cos(a) * w * .14, u + spring + math.sin(a) * w * .14, o + .03), (x + math.cos(a) * w * .49, u + spring + math.sin(a) * w * .49, o + .03)], f * .42, color, 'matte', 4)
    k.tube([(x + math.cos(PI * i / 10) * w * .15, u + spring + math.sin(PI * i / 10) * w * .15, o + .03) for i in range(11)], f * .42, color, 'matte', 4)
def quoins(k, x, u0, u1, o, w=.9, d=.16, n=.62):
    i = 0; u = u0
    while u < u1 - n * .4: h = min(n, u1 - u); k.box(x, u + h / 2, o + d / 2, w if i % 2 == 0 else w * .72, h - .05, d, STONE if i % 2 == 0 else STONED, bevel=.02, seg=1); u += n; i += 1
def cornice(k, x0, x1, u, o, dent=True, s=1.0, color=STONE):
    x = (x0 + x1) / 2; w = x1 - x0; k.box(x, u, o + .10 * s, w, .22 * s, .20 * s, color, bevel=.02); k.box(x, u + .20 * s, o + .17 * s, w + .14 * s, .16 * s, .34 * s, color, bevel=.03); k.box(x, u + .36 * s, o + .24 * s, w + .28 * s, .13 * s, .48 * s, color, bevel=.03)
    if dent:
        n = int(w / (.44 * s)); [k.box(x0 + (i + .5) * w / n, u + .06 * s, o + .23 * s, .20 * s, .17 * s, .12 * s, STONED, bevel=.01, seg=1) for i in range(n)]
def column(k, x, u, o, h, r=.42):
    k.box(x, u + .14, o, r * 2.9, .28, r * 2.9, STONED, bevel=.03); k.lathe([(r * 1.32, .28), (r * 1.34, .36), (r * 1.14, .44), (r * 1.20, .52), (r * 1.02, .58), (r, .70)], at=(x, u, o), seg=22, color=STONE)
    b = bmesh.new(); seg = 40; R = []
    for t in (0, .33, .7, 1.0):
        rr = r * (1 - .13 * t * t); R.append([b.verts.new(G((x + math.cos(i / seg * 2 * PI) * rr * (1 - .055 * (i % 2)), u + .70 + (h - 1.5) * t, o + math.sin(i / seg * 2 * PI) * rr * (1 - .055 * (i % 2))))) for i in range(seg)])
    for A, B in zip(R, R[1:]):
        for i in range(seg): j = (i + 1) % seg; b.faces.new((A[i], A[j], B[j], B[i]))
    bmesh.ops.recalc_face_normals(b, faces=b.faces); k._take(b, STONE, 'matte'); t = u + h
    k.lathe([(r * .87, -.80), (r * .98, -.76), (r * .90, -.70), (r * 1.02, -.52), (r * 1.22, -.36), (r * 1.24, -.30)], at=(x, t, o), seg=22, color=STONE)
    for sx in (-1, 1): k.lathe([(0, -.16), (.10, -.16), (.16, -.08), (.17, .08), (.10, .16), (0, .16)], 'o', (x + sx * r * 1.12, t - .42, o + r * .9), 14, STONED)
    k.box(x, t - .15, o, r * 2.9, .30, r * 2.9, STONE, bevel=.03)
def slate_roof(k, x, u, o, w, d, h, tw, td, rows=16, eave=.35, color='#4f6b63', color2='#5b776e'):
    """Hipped roof as overlapping courses of slate, with ridge caps on the corners."""
    b = {color: bmesh.new(), color2: bmesh.new()}
    def at(t, sx, sz, lift=0): return G((x + sx * ((w / 2 + eave) * (1 - t) + tw / 2 * t), u + h * t + lift, o + sz * ((d / 2 + eave) * (1 - t) + td / 2 * t)))
    for i in range(rows):
        t0, t1 = i / rows, (i + 1) / rows; q = b[color if i % 2 else color2]; lift = .055
        for (a, c) in (((-1, 1), (1, 1)), ((1, 1), (1, -1)), ((1, -1), (-1, -1)), ((-1, -1), (-1, 1))):
            A, B, C, D = at(t0, *a, lift), at(t0, *c, lift), at(t1, *c), at(t1, *a); v = [q.verts.new(p) for p in (A, B, C, D)]; q.faces.new(v); e = [q.verts.new(p) for p in (at(t0, *a), at(t0, *c), B, A)]; q.faces.new(e)
    for c, q in b.items():
        q.normal_update(); mid = G((x, u - 3 * h, o)); [f.normal_flip() for f in q.faces if f.normal.dot(f.calc_center_median() - mid) < 0]; q.normal_update(); k._take(q, c, 'roof')
    for a in ((-1, 1), (1, 1), (1, -1), (-1, -1)): p, r = at(0, *a, .06), at(1, *a, .06); k.tube([(p.x, p.z, -p.y), (r.x, r.z, -r.y)], .085, '#6d8a80', 'roof', 6)
    k.box(x, u + h + .05, o, tw + .3, .16, td + .3, '#6d8a80', 'roof', .04); k.box(x, u - .05, o, w + eave * 2, .16, d + eave * 2, STONE, bevel=.03)
def dormer(k, x, u, o, s=1.0):
    k.box(x, u + .55 * s, o - .4 * s, 1.5 * s, 1.1 * s, 1.6 * s, BRK, 'wall', bevel=.01); frame_arch(k, x, u + .12 * s, o + .40 * s, .74 * s, .92 * s, .13 * s, .10 * s, keystone=False, n=10); window_arch(k, x, u + .12 * s, o + .41 * s, .74 * s, .92 * s, (2, 2))
    b = bmesh.new(); P = [(-.95, 1.05), (0, 1.75), (.95, 1.05)]; V = [[b.verts.new(G((x + p[0] * s, u + p[1] * s, o + z * s))) for p in P] for z in (.55, -1.3)]
    for i in (0, 1): b.faces.new((V[0][i], V[0][i + 1], V[1][i + 1], V[1][i]))
    b.normal_update(); [b.faces.new([b.verts.new(v.co - f.normal * .07) for v in reversed(f.verts)]) for f in list(b.faces)]; k._take(b, '#55736a', 'roof')
    b = bmesh.new(); v = [b.verts.new(G((x + p[0] * .9 * s, u + p[1] * s - .06, o + .50 * s))) for p in P]; b.faces.new(v[::-1]); b.normal_update()
    if b.faces[:][0].normal.y > 0: bmesh.ops.reverse_faces(b, faces=b.faces)
    k._take(b, STONE, 'matte'); k.lathe([(0, 1.72), (.07, 1.74), (.05, 1.86), (.10, 1.96), (.04, 2.10), (0, 2.22)], at=(x, 0, o + .50 * s), seg=10, color='#6d8a80', group='roof') if False else None
class Lean(Kit):
    def box(s, x, u, o, w, h, d, color='#cccccc', group='matte', bevel=.008, seg=1, rot=None, taper=None): return Kit.box(s, x, u, o, w, h, d, color, group, bevel, 1 if bevel else 0, rot, taper)
def station_front():
    """Red brick and pale stone bands, a raised middle with a curved gable and clock, two hipped wings. Front faces +o, ground u 0."""
    k = Lean(); F = 0.0; W = 65.0; D = 28.0
    # Walls: brick boxes, drawn with the game's brick picture
    k.box(0, 4.15, -D / 2, W, 8.3, D, BRK, 'wall', 0, 0); k.box(0, 5.6, -D / 2 + 1.5, 13.4, 11.2, D + 3.0, BRK, 'wall', 0, 0)
    for s in (-1, 1):
        k.box(s * 19.75, .45, .12, 25.8, .9, .26, STONED, bevel=.03); k.box(s * 19.75, .95, .16, 25.9, .14, .34, STONE, bevel=.03)
        for u in (2.35, 3.75, 6.75): k.box(s * 19.75, u, .035, 25.6, .24, .09, STONE, bevel=.015)
        cornice(k, s * 19.75 - 12.9, s * 19.75 + 12.9, 7.65, 0); k.box(s * 19.75, 8.42, .05, 25.6, .34, .24, STONED, bevel=.02)
        quoins(k, s * 32.05, 1.05, 7.6, 0, 1.0); quoins(k, s * 7.45, 1.05, 7.6, 0, .9)
        for i in range(6):
            x = s * (10.0 + i * 3.95); frame_arch(k, x, 1.55, .0, 2.05, 4.45, .27, .20); window_arch(k, x, 1.55, .03, 2.05, 4.45, (3, 4)); k.box(x, 1.46, .17, 2.9, .18, .42, STONE, bevel=.03); [k.box(x + q * 1.05, 1.24, .14, .20, .28, .30, STONED, bevel=.03) for q in (-1, 1)]
            if i < 5: xx = s * (11.98 + i * 3.95); k.box(xx, 4.2, .05, .46, 6.4, .14, STONE if i % 2 else STONED, bevel=.02); k.box(xx, 7.25, .10, .66, .30, .28, STONE, bevel=.03)
        slate_roof(k, s * 20.6, 8.6, -D / 2, 24.0, D, 5.0, 12.4, 15.0); [dormer(k, s * (15.0 + i * 5.6), 8.95, -1.0, 1.25) for i in range(3)]
        k.box(s * 20.6, 13.75, -D / 2, 12.9, .28, 15.5, '#6d8a80', 'roof', .05)
        # Side walls
        for i in range(5): o = -3.5 - i * 5.2; k.box(s * (W / 2 + .03), 3.6, o, .08, 3.6, 2.0, '#ffffff', 'glass', 0, 0); [k.box(s * (W / 2 + .07), 3.6, o + q, .10, 3.9, .18, STONE, bevel=.02) for q in (-1.05, 0, 1.05)]; [k.box(s * (W / 2 + .07), u, o, .12, .2, 2.4, STONE, bevel=.02) for u in (1.7, 3.6, 5.5)]
        for u in (.5, 2.35, 6.75, 7.9): k.box(s * (W / 2 + .05), u, -D / 2, .14, .26, D, STONE, bevel=.02)
        k.lathe([(.11, .3), (.11, 8.2)], at=(s * 32.9, 0, .22), seg=10, color='#5d7068', group='metal'); k.box(s * 32.9, 8.2, .22, .34, .3, .3, '#5d7068', 'metal', .03); [k.box(s * 32.9, u, .18, .30, .07, .2, '#5d7068', 'metal', .01) for u in (1.6, 4.2, 6.8)]
    # Entrance block
    C = 3.0; k.box(0, .03, C + .8, 15.0, .06, 2.4, STONED, bevel=.02)
    for x in (-5.6, -2.55, 2.55, 5.6): column(k, x, .05, C + .62, 6.55, .34)
    for x in (-5.6, 5.6): quoins(k, x + (.9 if x > 0 else -.9), .5, 6.5, C, .8, .14)
    k.box(0, 6.98, C + .55, 13.8, .76, 1.30, STONE, bevel=.04); cornice(k, -6.95, 6.95, 7.30, C + 1.1, s=.9); k.box(0, 7.72, C + .75, 14.4, .14, 1.9, STONED, bevel=.03)
    for i in range(23): k.lathe([(.07, 0), (.12, .06), (.07, .18), (.13, .40), (.07, .60), (.10, .66)], at=(-6.6 + i * .6, 7.80, C + 1.25), seg=8, color=STONE)
    k.box(0, 8.52, C + 1.25, 14.0, .16, .34, STONE, bevel=.03); [k.box(x, 8.2, C + 1.25, .5, .95, .46, STONE, bevel=.03) for x in (-6.95, 0, 6.95)]
    frame_arch(k, 0, .06, C, 4.2, 5.95, .42, .26); window_arch(k, 0, .06, C + .02, 4.2, 5.95, (6, 4))
    for s in (-1, 1): frame_arch(k, s * 4.15, .06, C, 1.9, 4.95, .24, .2); window_arch(k, s * 4.15, .06, C + .02, 1.9, 4.95, (2, 4)); [k.box(s * q, 1.5, C + .10, .05, .55, .07, '#d9b04a', 'metal', .015) for q in (.28, .55)]
    # Upper storey, gable and clock
    for x in (-4.6, 0, 4.6): frame_arch(k, x, 8.3, C, 1.7, 2.3, .22, .18, n=12); window_arch(k, x, 8.3, C + .02, 1.7, 2.3, (3, 2)); k.box(x, 8.24, C + .16, 2.3, .14, .3, STONE, bevel=.03)
    for u in (8.6, 9.7): [k.box(x, u, C + .04, w, .22, .10, STONE, bevel=.015) for x, w in ((-6.3, .8), (-2.3, 2.3), (2.3, 2.3), (6.3, .8))]
    cornice(k, -6.9, 6.9, 10.85, C, s=.95)
    prof = [(-7.0, 0), (-7.0, .95), (-6.2, 1.05), (-5.6, 1.5), (-5.1, 2.5), (-4.4, 3.55), (-3.3, 4.2), (-2.5, 4.45), (-2.3, 5.1), (-1.5, 5.75), (-.6, 6.1), (0, 6.18)]; P = [tuple(p) for p in smoothpath(prof, 40)]; P = [p for p in P if p[0] <= 0]; P += [(-x, u) for x, u in P[::-1][1:]]
    b = bmesh.new(); c = [b.verts.new(G((x * .93, 11.2 + u * .95, C - .05))) for x, u in P]; f = b.faces.new(c); bmesh.ops.triangulate(b, faces=[f]); b.normal_update()
    if sum(q.normal.y for q in b.faces) > 0: bmesh.ops.reverse_faces(b, faces=b.faces)
    k._take(b, BRK, 'wall'); b = bmesh.new(); c = [b.verts.new(G((x * .93, 11.2 + u * .95, C - .55))) for x, u in P]; f = b.faces.new(c); bmesh.ops.triangulate(b, faces=[f]); b.normal_update()
    if sum(q.normal.y for q in b.faces) < 0: bmesh.ops.reverse_faces(b, faces=b.faces)
    k._take(b, BRK, 'wall')
    for r, o, c in ((.30, .02, STONE), (.17, .24, STONED)): k.tube([(x, 11.2 + u, C - .25 + o) for x, u in P[1:-1]], r, c, 'matte', 10)
    for s in (-1, 1):
        k.box(s * 6.95, 12.0, C - .2, .95, 1.7, .95, STONE, bevel=.05); k.lathe([(.55, 0), (.60, .1), (.30, .22), (.48, .55), (.42, .85), (.12, 1.05), (.10, 1.2), (.15, 1.32), (0, 1.5)], at=(s * 6.95, 12.85, C - .2), seg=18, color=STONE)
        for a in (0, 1, 2): k.tube([(s * (3.9 - a * .3 + .5 * math.cos(t * 5.5) * (1 - t * .75)), 13.0 + a * .1 + .5 * math.sin(t * 5.5) * (1 - t * .75), C + .02) for t in [i / 14 for i in range(15)]], .06, STONE, 'matte', 5) if a == 0 else None
    k.lathe([(1.50, .0), (1.72, .02), (1.78, .14), (1.66, .20), (1.52, .12)], 'o', (0, 14.0, C - .02), 44, STONE); k.lathe([(0, .055), (1.50, .05)], 'o', (0, 14.0, C - .02), 44, '#ffffff', 'lamp')
    for i in range(12): a = i * PI / 6; k.box(math.sin(a) * 1.24, 14.0 + math.cos(a) * 1.24, C + .05, .07 if i % 3 else .11, .24 if i % 3 else .34, .02, '#2f3b38', bevel=0, seg=0, rot=(0, 0, a))
    k.box(0, 14.42, C + .075, .10, .95, .02, '#2f3b38', bevel=0, seg=0); k.box(.33, 13.85, C + .085, .75, .12, .02, '#2f3b38', bevel=0, seg=0, rot=(0, 0, .42)); k.lathe([(0, .13), (.10, .12), (.10, .08)], 'o', (0, 14.0, C - .02), 14, '#b9953f', 'metal')
    k.lathe([(.12, 0), (.34, .1), (.20, .3), (.40, .7), (.30, 1.05), (.08, 1.3), (.06, 1.9), (.12, 2.0), (.03, 2.2), (0, 2.9)], at=(0, 17.4, C - .25), seg=18, color='#6d8a80', group='roof')
    # Middle roof with lantern tower
    slate_roof(k, 0, 11.2, -D / 2 + .6, 13.6, D + .6, 5.6, 5.0, 12.0, 18); k.box(0, 17.6, -D / 2 + .6, 3.4, 1.7, 6.0, '#dccdae', bevel=.05)
    for s in (-1, 1): [k.box(s * 1.72, 17.6, -D / 2 + .6 + o, .06, 1.0, 1.1, '#3a4a47', 'metal', .01) for o in (-1.8, 0, 1.8)]
    k.box(0, 17.6, -D / 2 + 3.62, 1.6, 1.0, .06, '#3a4a47', 'metal', .01); slate_roof(k, 0, 18.45, -D / 2 + .6, 3.6, 6.2, 1.9, .3, 1.6, 8, .3); k.lathe([(.16, 0), (.05, .3), (.05, 1.8), (.16, 1.95), (.05, 2.1), (.02, 3.4), (0, 3.5)], at=(0, 20.4, -D / 2 + .6), seg=12, color='#8a9d92', group='metal'); [k.tube([(0, 23.0, -D / 2 + .6), (math.cos(a) * .7, 23.0, -D / 2 + .6 + math.sin(a) * .7)], .03, '#8a9d92', 'metal', 5) for a in (0, PI / 2, PI, 3 * PI / 2)]
    for x in (-26.5, 26.5, -14.5, 14.5): k.box(x, 12.3, -D / 2 - 3.5, 1.1, 3.4, 1.1, BRK, 'wall', 0, 0); k.box(x, 14.1, -D / 2 - 3.5, 1.4, .24, 1.4, STONE, bevel=.03); [k.lathe([(.16, 0), (.18, .5), (.14, .55)], at=(x + q, 14.2, -D / 2 - 3.5), seg=10, color='#a8674c') for q in (-.28, .28)]
    # Wall lamps beside the door
    for x in (-6.55, 6.55): k.tube([(x, 4.9, C + .1), (x, 5.05, C + .5), (x, 4.95, C + .75)], .035, '#2f3b38', 'metal', 6); k.lathe([(.10, .30), (.20, .22), (.17, -.10), (.08, -.18)], at=(x, 4.62, C + .75), seg=10, color='#ffffff', group='lamp'); k.lathe([(.04, .42), (.22, .30), (.21, .24)], at=(x, 4.62, C + .75), seg=10, color='#2f3b38', group='metal')
    return k.object('station_front')
def pavilion():
    """Lakeside pavilion: eight red posts, a double roof of green glazed tile with raised corners."""
    k = Kit(); RED = '#a8452f'; GR = '#3d7a5e'; GD = '#2f6650'
    k.box(0, .10, 0, 8.6, .20, 8.6, '#c9beaa', bevel=.04); k.box(0, .28, 0, 8.0, .18, 8.0, '#d8cdb7', bevel=.04)
    for i in range(4):
        a = i * PI / 2; c, s = math.cos(a), math.sin(a); R = lambda x, o: (x * c + o * s, -x * s + o * c)
        for q in (-3.1, -1.05, 1.05, 3.1) if i % 2 == 0 else (-1.05, 1.05): x, o = R(q, 3.1); k.lathe([(.26, .36), (.26, .46), (.19, .50), (.17, 4.6), (.21, 4.7)], at=(x, 0, o), seg=16, color=RED); k.box(x, 4.72, o, .5, .16, .5, '#2f6f8a', bevel=.02)
        for u, h, col in ((4.92, .26, '#2f6f8a'), (4.45, .16, RED), (4.12, .10, RED)): x, o = R(0, 3.1); k.box(x, u, o, 6.6, h, .20, col, bevel=.02, rot=(0, a, 0))
        for j in range(17): q = -3.0 + j * .375; x, o = R(q, 3.1); k.box(x, 4.29, o, .035, .24, .06, RED, bevel=.004, seg=1, rot=(0, a, 0))
        for q0, q1 in ((-3.1, -1.05), (1.05, 3.1)) if i != 0 else ((-3.1, -1.05), (1.05, 3.1)):
            for u in (.62, 1.08): x, o = R((q0 + q1) / 2, 3.1); k.box(x, u, o, 1.9, .09, .12, RED, bevel=.015, rot=(0, a, 0))
            for j in range(5): x, o = R(q0 + .35 + j * .34, 3.1); k.box(x, .85, o, .05, .4, .05, '#efe2c6', bevel=.006, seg=1, rot=(0, a, 0))
            x, o = R((q0 + q1) / 2, 2.85); k.box(x, .70, o, 1.8, .08, .42, '#8a5a3a', bevel=.02, rot=(0, a, 0))
    def tiled(u0, half, top, h, lift, rows=13):
        """One tier. Corners curl up; round tiles run down each side."""
        S = lambda t: half + (top - half) * t ** .82
        for side in range(4):
            a = side * PI / 2; c, s = math.cos(a), math.sin(a); n = 24; b = bmesh.new(); g = []
            for j in range(rows + 1):
                t = j / rows; w = S(t); row = []
                for i in range(n + 1): q = i / n * 2 - 1; up = lift * abs(q) ** 3.2 * (1 - t) ** 1.6; x, o = q * w, w; row.append(b.verts.new(G((x * c + o * s, u0 + h * t ** 1.25 + up, -x * s + o * c))))
                g.append(row)
            for j in range(rows):
                for i in range(n): b.faces.new((g[j][i], g[j][i + 1], g[j + 1][i + 1], g[j + 1][i]))
            bmesh.ops.recalc_face_normals(b, faces=b.faces); b.normal_update()
            if sum(f.normal.z for f in b.faces) < 0: bmesh.ops.reverse_faces(b, faces=b.faces); b.normal_update()
            for f in list(b.faces): b.faces.new([b.verts.new(v.co - f.normal * .10) for v in reversed(f.verts)]).tag = True
            k._take(b, GD, 'roof')
            for i in range(15):
                q = (i + .5) / 15 * 2 - 1; P = []
                for j in range(6): t = j / 5 * (1 - .0); w = S(t); x = q * half; ok = abs(x) <= w; x = max(-w, min(w, x)); up = lift * abs(x / w) ** 3.2 * (1 - t) ** 1.6; P.append((x * c + w * s, u0 + h * t ** 1.25 + up + .03, -x * s + w * c)) if ok or not P else None
                if len(P) > 1: k.tube(P, .06, GR, 'roof', 4)
            P = []
            for j in range(9): t = j / 8; w = S(t) + .02; P.append(((w) * c + w * s, u0 + h * t ** 1.25 + lift * (1 - t) ** 1.6 + .07, -(w) * s + w * c))
            k.tube([(P[0][0] * 1.05, P[0][1] + .16, P[0][2] * 1.05)] + P, lambda t: .085 + .03 * t, '#c9a04a', 'roof', 8)
    tiled(5.05, 4.55, 2.05, 1.55, .75); k.box(0, 6.85, 0, 3.9, .55, 3.9, RED, bevel=.03); [k.box(x, 6.85, o, .7, .34, .06 if abs(o) > abs(x) else .7, '#efe2c6', bevel=.01) if False else None for x, o in ((0, 2.0),)]
    tiled(7.10, 2.95, .22, 2.0, .60, 11); k.lathe([(.34, 0), (.40, .12), (.20, .25), (.32, .50), (.28, .78), (.10, .98), (.07, 1.2), (.13, 1.32), (0, 1.55)], at=(0, 9.05, 0), seg=18, color='#d3a848', group='metal')
    k.box(0, 4.65, 0, 5.8, .06, 5.8, '#e3d3b0', bevel=.01); k.lathe([(.0, 4.62), (.34, 4.60), (.38, 4.45), (.30, 4.30), (0, 4.26)], seg=18, color='#ffffff', group='lamp'); k.box(0, 4.42, 3.24, 2.2, .52, .08, '#24493d', bevel=.02)
    return k.object('pavilion')
def hall_front():
    """Concert-hall front of our own drawing: one thin pale wall that swells and folds around round caves. 112 m wide, 28 m high."""
    k = Kit(); W, H = 112.0, 28.0; caves = [(-43, 7.5, 8.2, 6.4), (-20, 9.8, 11, 8.0), (6, 7.2, 8.8, 5.9), (27.5, 9.4, 9.2, 7.6), (46.5, 7.0, 6.0, 5.4), (-35, 22.2, 8.6, 3.1), (-9.5, 22.8, 9.6, 2.9), (17, 21.4, 9.6, 3.6), (41.5, 22.0, 8.0, 3.0)]
    nx, ny = 224, 58; b = bmesh.new(); g = {}
    def f(x, u):
        m = 9.0
        for cx, cu, rx, ru in caves: a = math.atan2((u - cu) / ru, (x - cx) / rx); wob = 1 + .07 * math.sin(a * 2 + cx) + .05 * math.sin(a * 3 + cu); m = min(m, (math.hypot((x - cx) / rx, (u - cu) / ru) / wob - 1) * min(rx, ru))
        return m
    for j in range(ny + 1):
        for i in range(nx + 1):
            x = -W / 2 + W * i / nx; u = H * j / ny; m = f(x, u)
            if m < 0:   # pull the nearest points to the edge of the cave, drop the rest
                if m < -W / nx * 1.25: continue
                e = .2; gx, gu = (f(x + e, u) - f(x - e, u)) / (2 * e), (f(x, u + e) - f(x, u - e)) / (2 * e); l = math.hypot(gx, gu) or 1; x -= gx / l * m; u -= gu / l * m; m = 0
                m = f(x, u); gx, gu = (f(x + e, u) - f(x - e, u)) / (2 * e), (f(x, u + e) - f(x, u - e)) / (2 * e); l = math.hypot(gx, gu) or 1; x -= gx / l * m; u -= gu / l * m; m = 0
            t = min(1, m / 4.2); lip = 3.4 * (1 - math.sqrt(max(0, 1 - (1 - t) ** 2))); edge = min(1, min(x + W / 2, W / 2 - x) / 5); g[i, j] = b.verts.new(G((x + .5 * math.sin(u * .23 + 1) * (1 - edge), min(H, max(0, u)) + .6 * math.sin(x * .07) * (u / H) ** 3, -lip - .9 * (1 - edge) ** 2 + .35 * math.sin(x * .12 + u * .2))))
    for j in range(ny):
        for i in range(nx):
            q = [g.get(p) for p in ((i, j), (i + 1, j), (i + 1, j + 1), (i, j + 1))]
            q = [v for v in q if v]
            if len(q) >= 3: b.faces.new(q)
    bmesh.ops.remove_doubles(b, verts=b.verts, dist=.02); b.normal_update()
    if sum(p.normal.y for p in b.faces) > 0: bmesh.ops.reverse_faces(b, faces=b.faces)
    for _ in range(2): bmesh.ops.smooth_vert(b, verts=[v for v in b.verts if not v.is_boundary], factor=.5, use_axis_x=True, use_axis_y=True, use_axis_z=True)
    k._take(b, '#ebe4d4', 'matte')
    for cx, cu, rx, ru in caves:  # deep reveals and glazing bars behind each cave
        P = []
        for i in range(37): a = i / 36 * 2 * PI; wob = 1 + .07 * math.sin(a * 2 + cx) + .05 * math.sin(a * 3 + cu); P.append((cx + math.cos(a) * rx * wob, max(.02, cu + math.sin(a) * ru * wob)))
        b = bmesh.new(); A = [b.verts.new(G((x, u, -3.2))) for x, u in P[:-1]]; B = [b.verts.new(G((cx + (x - cx) * .93, max(.02, cu + (u - cu) * .93), -6.0))) for x, u in P[:-1]]; m = len(A)
        for i in range(m): b.faces.new((A[i], A[(i + 1) % m], B[(i + 1) % m], B[i]))
        b.normal_update(); q = sum(f.normal.dot(G((cx, cu, 0)) - G((f.calc_center_median().x, f.calc_center_median().z, 0))) for f in b.faces); bmesh.ops.reverse_faces(b, faces=b.faces) if q < 0 else None; k._take(b, '#d9d0bd', 'matte')
        for i in range(1, int(rx * 2 / 2.2)): x = cx - rx + i * 2.2; h = ru * math.sqrt(max(0, 1 - ((x - cx) / rx) ** 2)); k.box(x, max(h, cu if cu - h < 0 else h) if False else cu, -5.7, .14, h * 2, .16, '#8a9a97', 'metal', .02, 1)
        k.box(cx, cu + (ru * .15), -5.7, rx * 1.9, .14, .16, '#8a9a97', 'metal', .02, 1)
    k.box(0, 28.35, -11.5, 114, .8, 25, '#e3dccb', bevel=.2); return k.object('hall_front')
def market_gate():
    k = Kit(); R = '#a83c2b'
    for s in (-1, 1): k.box(s * 9.4, .5, 0, 1.5, 1.0, 1.5, '#c9beaa', bevel=.05); k.lathe([(.46, 1.0), (.42, 1.2), (.38, 6.8), (.44, 7.0)], at=(s * 9.4, 0, 0), seg=24, color=R); [k.lathe([(.44, u), (.48, u + .08), (.44, u + .16)], at=(s * 9.4, 0, 0), seg=24, color='#d3a848', group='metal') for u in (1.6, 6.3)]; k.box(s * 9.4, 7.1, 0, 1.2, .25, 1.2, '#2f6f8a', bevel=.03)
    k.box(0, 7.35, 0, 21.4, .34, .8, R, bevel=.04); k.box(0, 9.5, 0, 21.4, .30, .8, R, bevel=.04); k.box(0, 8.42, 0, 19.6, 1.9, .5, '#8c2f22', bevel=.03)
    for s in (-1, 1): [k.box(0, 8.42 + q * .92, s * .28, 19.2, .07, .06, '#d3a848', 'metal', .01) for q in (-1, 1)]; [k.box(q * 9.55, 8.42, s * .28, .07, 1.9, .06, '#d3a848', 'metal', .01) for q in (-1, 1)]
    for i in range(27): k.box(-10.4 + i * .8, 7.12, 0, .16, .18, .9, '#d3a848', bevel=.01, seg=1)
    slate_roof(k, 0, 9.85, 0, 21.8, 2.2, 1.0, 19.6, .3, 6, .5, '#3d7a5e', '#347058'); k.tube([(-9.9, 11.0, 0), (0, 10.95, 0), (9.9, 11.0, 0)], .16, '#c9a04a', 'roof', 8)
    for s in (-1, 1): k.tube([(s * 9.6, 11.0, 0), (s * 10.3, 11.2, 0), (s * 10.8, 11.75, 0)], lambda t: .16 - .10 * t, '#c9a04a', 'roof', 8)
    return k.object('market_gate')
def canopy():
    """One 12 m bay of a modern platform roof on a branching steel column. Origin at the platform floor."""
    k = Kit(); S = '#c3ccc6'; k.lathe([(.34, 0), (.34, .06), (.20, .10), (.17, 2.5), (.15, 2.7)], seg=20, color='#7f908b', group='metal')
    for sx in (-1, 1):
        for so in (-1, 1): k.tube([(0, 2.5, 0), (sx * 1.6, 3.3, so * 1.8), (sx * 4.6, 4.05, so * 5.2)], lambda t: .11 - .04 * t, '#7f908b', 'metal', 10)
    for o in (-5.2, 0, 5.2): k.box(0, 4.12, o, 12, .18, .16, S, 'metal', .02)
    for i in range(7): x = -6 + i * 2; k.tube([(x, 4.55, -7.2), (x, 4.22, -4), (x, 4.16, 0), (x, 4.22, 4), (x, 4.55, 7.2)], .05, S, 'metal', 6)
    b = bmesh.new(); n = 14; g = [[b.verts.new(G((x, 4.26 + .33 * (abs(o) / 7.2) ** 2, o))) for o in [-7.4 + 14.8 * j / n for j in range(n + 1)]] for x in (-6, 6)]
    for j in range(n): b.faces.new((g[0][j], g[1][j], g[1][j + 1], g[0][j + 1]))
    b.normal_update()
    if sum(f.normal.z for f in b.faces) < 0: bmesh.ops.reverse_faces(b, faces=b.faces); b.normal_update()
    [b.faces.new([b.verts.new(v.co - f.normal * .06) for v in reversed(f.verts)]) for f in list(b.faces)]; k._take(b, '#dfe3da', 'metal')
    for o in (-2.6, 2.6): k.box(0, 4.05, o, 11.4, .07, .16, '#ffffff', 'lamp', .02)
    for s in (-1, 1): k.box(0, 4.60, s * 7.42, 12, .22, .10, '#8fa39a', 'metal', .02)
    return k.object('canopy')
def dome_lamp():
    """Low garden lamp for paths and plazas."""
    k = Kit(); k.lathe([(.13, 0), (.13, .03), (.07, .06), (.06, 2.9), (.08, 2.95)], seg=16, color='#3f4e4a', group='metal'); k.lathe([(.10, 2.95), (.20, 3.05), (.22, 3.32), (.14, 3.45)], seg=18, color='#ffffff', group='lamp'); k.lathe([(.30, 3.46), (.31, 3.50), (.12, 3.62), (0, 3.66)], seg=20, color='#3f4e4a', group='metal'); return k.object('dome_lamp')
def build_station(make, ground): make(station_front, (ground,), 1.6)
def build_landmarks(make, ground):
    make(pavilion, (ground,), 1.0); make(hall_front, (ground,), 3.5); make(market_gate, (ground,), .8); make(canopy, (), .8); make(dome_lamp, (ground,), .4)
