exec(compile(open(os.path.join(W, 'kit.py'), encoding='utf8').read(), 'kit.py', 'exec'))
CREAM, WHITE, ALU, DARKALU, IRON, RUST, CONC, GALV = '#d8cfbc', '#e8e4d8', '#b9bfbd', '#4b4238', '#7d8f8c', '#8b5a3c', '#b3ac9b', '#a9b0ad'

# ---- windows. The opening is 1.65 m square around the origin; the glass itself stays in the game so it can light up.
def surround(k, tone=CREAM):
    for sx in (-1, 1): k.box(sx * .865, 0, .06, .10, 1.86, .15, tone, bevel=.012)
    k.box(0, .885, .075, 1.98, .12, .19, tone, bevel=.014); k.box(0, .975, .105, 2.10, .055, .27, tone, bevel=.012, rot=(.10, 0, 0))
    k.box(0, -.905, .10, 2.04, .09, .28, tone, bevel=.014, rot=(.08, 0, 0)); k.box(0, -.985, .05, 1.86, .07, .12, tone, bevel=.012)
def sash(k, x, o, w=.80, h=1.54, tone=ALU, u=0, rail=.045):
    for sx in (-1, 1): k.box(x + sx * (w / 2 - rail / 2), u, o, rail, h, .032, tone, bevel=.005)
    for su in (-1, 1): k.box(x, u + su * (h / 2 - rail / 2), o, w - rail, rail, .030, tone, bevel=.005)
def slide(k, tone=ALU):
    for su in (-.795, .795): k.box(0, su, .135, 1.64, .05, .09, tone, bevel=.006)
    for sx in (-.80, .80): k.box(sx, 0, .135, .05, 1.60, .09, tone, bevel=.006)
    sash(k, -.385, .155, tone=tone); sash(k, .385, .118, tone=tone)
    k.box(-.02, -.05, .176, .022, .16, .014, '#2c2f2f', bevel=.004); k.box(.045, -.05, .138, .022, .16, .012, '#2c2f2f', bevel=.004)
def pot(k, x, u, o, r=.10, h=.17, c='#a5573a', kind=0, seed=1):
    k.lathe([(0, 0), (r * .72, 0), (r * .98, h * .86), (r * 1.10, h * .86), (r * 1.10, h), (r * .92, h), (r * .88, h * .86), (0, h * .84)], at=(x, u, o), seg=10, color=c)
    greens = [['#4f7a3c', '#6a9448', '#3d6434'], ['#7d9a4a', '#56803c', '#a3b45c'], ['#3f6b46', '#588657', '#6f9a63']][kind % 3]
    k.leaves(x, u + h + r * 1.05, o, r * 1.75, 34, .13, greens, seed)
    if kind == 1: k.leaves(x, u + h + r * 1.3, o, r * 1.7, 9, .07, ['#d86a7c', '#e9a0a6'], seed + 9)

def win_slide():
    k = Kit(); surround(k); slide(k); return k.object('win_slide')
def win_cage():
    k = Kit(); surround(k, WHITE); slide(k, DARKALU); D, c = .50, IRON
    for u in (-.93, -.35, .25, .95): k.tube([(-.93, u, .14), (-.93, u, .14 + D), (.93, u, .14 + D), (.93, u, .14)], .013, c, 'metal', 4)
    for i in range(13): x = -.93 + i * 1.86 / 12; k.tube([(x, -.93, .14 + D), (x, .95, .14 + D)], .0095, c, 'metal', 4)
    for sx in (-1, 1):
        for i in range(1, 4): k.tube([(sx * .93, -.93, .14 + i * D / 4), (sx * .93, .95, .14 + i * D / 4)], .0095, c, 'metal', 4)
    for i in range(1, 9): z = .14 + i * D / 9; k.tube([(-.93, -.93, z), (.93, -.93, z)], .008, c, 'metal', 4)
    # The old workshops bent a flower into the middle panel.
    for a in range(6):
        t = a / 6 * 2 * PI; k.tube([(math.cos(t) * .02, -.05 + math.sin(t) * .02, .15 + D)] + [(math.cos(t + w) * r, -.05 + math.sin(t + w) * r, .15 + D) for w, r in ((-.42, .14), (-.30, .22), (0, .265), (.30, .22), (.42, .14))] + [(math.cos(t) * .02, -.05 + math.sin(t) * .02, .15 + D)], .0075, c, 'metal', 4)
    k.lathe([(.27, -.009), (.288, 0), (.27, .009), (.252, 0)], 'o', (0, -.05, .15 + D), 22, c, 'metal', closed=True)
    # Corrugated rain cover.
    b = bmesh.new(); n = 38; rows = []
    for o, u in ((.02, 1.17), (.72, .99)): rows.append([b.verts.new(G((-1.03 + i * 2.06 / n, u + .017 * math.cos(i * PI), o))) for i in range(n + 1)])
    for i in range(n): b.faces.new((rows[0][i], rows[1][i], rows[1][i + 1], rows[0][i + 1]))
    r = bmesh.ops.solidify(b, geom=list(b.faces), thickness=.012); bmesh.ops.recalc_face_normals(b, faces=b.faces); k._take(b, '#6f9384', 'matte')
    for sx in (-.93, .93): k.tube([(sx, .95, .64), (sx, 1.14, .14)], .011, c, 'metal', 4)
    pot(k, -.62, -.92, .42, .095, .16, '#a5573a', 0, 3); pot(k, -.33, -.92, .45, .075, .13, '#d9d2c0', 1, 5); pot(k, .60, -.92, .42, .10, .18, '#5d7f86', 2, 8)
    return k.object('win_cage')
def win_terrace(): return win_balcony(False)
def win_balcony(wash=True):
    k = Kit(); surround(k, WHITE); slide(k, ALU); w, D = 2.35, 1.15
    k.box(0, -1.30, D / 2, w, .15, D, CONC, bevel=.02); k.box(0, -1.40, D / 2, w - .16, .08, D - .12, CREAM, bevel=.015); k.box(0, -1.185, D - .06, w, .09, .13, CREAM, bevel=.012)
    for sx in (-1, 1): k.box(sx * (w / 2 - .055), -1.185, D / 2, .12, .09, D, CREAM, bevel=.012)
    top, c = -.26, '#4f6a66'; z = D - .06; x1 = w / 2 - .06
    k.tube([(-x1, top, .05), (-x1, top, z), (x1, top, z), (x1, top, .05)], .024, c, 'metal', 6); k.tube([(-x1, top - .13, .05), (-x1, top - .13, z), (x1, top - .13, z), (x1, top - .13, .05)], .010, c, 'metal', 4); k.tube([(-x1, -1.08, .05), (-x1, -1.08, z), (x1, -1.08, z), (x1, -1.08, .05)], .012, c, 'metal', 4)
    for i in range(19): x = -x1 + i * 2 * x1 / 18; k.tube([(x, -1.14, z), (x, top, z)], .017 if i % 6 == 0 else .0085, c, 'metal', 4)
    for sx in (-1, 1):
        for i in range(1, 8): k.tube([(sx * x1, -1.14, i * z / 8), (sx * x1, top, i * z / 8)], .0085, c, 'metal', 4)
    for i in range(6):
        x = -x1 + (i + .5) * 2 * x1 / 6; k.lathe([(.055, -.006), (.066, 0), (.055, .006), (.045, 0)], 'o', (x, top - .065, z), 12, c, 'metal', closed=True)
    if not wash:  # a family that grows things instead
        for x, z, rr, h, c3, kd in ((-.95, .92, .13, .22, '#a5573a', 0), (-.62, .95, .10, .16, '#d9d2c0', 1), (-.30, .93, .12, .20, '#5d7f86', 2), (.10, .95, .10, .15, '#a5573a', 1), (.90, .55, .15, .26, '#8f9a92', 0)): pot(k, x, -1.22, z, rr, h, c3, kd, int(x * 50 + 90))
        k.box(.62, -.98, .30, .46, .06, .42, '#3f7f8a', bevel=.02); k.box(.62, -.68, .12, .46, .52, .05, '#3f7f8a', bevel=.02, rot=(-.15, 0, 0))
        for sx in (-.19, .19):
            for so in (.14, .46): k.tube([(.62 + sx, -1.22, so), (.62 + sx, -.98, so)], .014, '#d9d9d2', 'metal', 5)
        return k.object('win_terrace')
    # Laundry pole
    for sx in (-.95, .95): k.tube([(sx, 1.02, .10), (sx, 1.0, .72), (sx, .93, .74)], .012, GALV, 'metal', 5)
    k.tube([(-1.12, .93, .74), (1.12, .93, .74)], .014, '#c9cfcc', 'metal', 6)
    for x, ww, h, c2, sl in ((-.72, .42, .58, '#e9e4d6', True), (-.22, .40, .56, '#5d7f9a', True), (.24, .34, .74, '#c9634a', False), (.70, .44, .60, '#d9b45a', True)):
        k.tube([(x - ww * .45, .84, .74), (x, .90, .74), (x + ww * .45, .84, .74)], .006, '#333638', 'matte', 4); k.cloth(x, .855, .74, ww, h, c2, .035, x * 9, sl)
    pot(k, -.92, -1.22, .90, .12, .21, '#a5573a', 0, 11); pot(k, .92, -1.22, .88, .11, .19, '#d9d2c0', 1, 12); pot(k, .62, -1.22, .93, .09, .15, '#5d7f86', 2, 13)
    return k.object('win_balcony')
def win_louver():
    k = Kit(); surround(k); c = '#5f7f74'
    for su in (-.795, .795): k.box(0, su, .12, 1.64, .06, .08, '#efe9d9', bevel=.006)
    for sx in (-.80, 0, .80): k.box(sx, 0, .12, .055, 1.60, .08, '#efe9d9', bevel=.006)
    for sx in (-1, 1):  # two leaves folded back against the wall
        x = sx * 1.30; sash(k, x, .115, .78, 1.62, c, rail=.075); k.box(x, 0, .115, .66, .07, .030, c, bevel=.005)
        for i in range(24):
            u = -.71 + i * 1.42 / 23
            if abs(u) > .045: k.box(x, u, .113, .645, .050, .009, c, bevel=.002, seg=1, rot=(.75, 0, 0))
        for u in (-.55, .55): k.box(sx * .90, u, .15, .09, .05, .02, '#3a3d3c', 'metal', .004)
    for u in (-.27, .27): k.box(0, u, .125, 1.58, .028, .045, '#efe9d9', bevel=.004)
    return k.object('win_louver')

def ac():
    k = Kit(); w, h, d, c = .92, .64, .34, '#d5d3c6'
    k.box(0, 0, .40, w, h, d, c, bevel=.035, seg=3); o = .40 + d / 2
    k.lathe([(.262, -.02), (.275, .006), (.262, .014), (.250, .006), (.246, -.05)], 'o', (-.13, 0, o), 30, '#c2c1b5'); k.lathe([(.246, -.05), (0, -.05)], 'o', (-.13, 0, o + .002), 30, '#1d2223')
    for a in range(5):
        t = a / 5 * 2 * PI; k.box(-.13 + math.cos(t) * .12, math.sin(t) * .12, o - .035, .17, .085, .008, '#5b6262', bevel=.003, seg=1, rot=(.35, 0, t))
    for r in (.05, .09, .13, .17, .21, .242): k.lathe([(r - .0035, .012), (r, .0155), (r + .0035, .012), (r, .0085)], 'o', (-.13, 0, o), 26, '#3c4344', 'metal', closed=True)
    for a in range(4): t = a / 4 * PI; k.tube([(-.13 + math.cos(t) * .25, math.sin(t) * .25, o + .012), (-.13 - math.cos(t) * .25, -math.sin(t) * .25, o + .012)], .004, '#3c4344', 'metal', 4)
    for i in range(9): k.box(.33, -.18 + i * .045, o + .002, .17, .012, .010, '#a9a99e', bevel=.003, seg=1)
    k.box(.33, .245, o + .002, .16, .045, .006, '#6f8f9a', bevel=.002, seg=1)
    for sx in (-.30, .30):
        k.box(sx, -.355, .30, .05, .05, .62, GALV, 'metal', .006); k.box(sx, -.52, .03, .05, .36, .05, GALV, 'metal', .006); k.tube([(sx, -.68, .05), (sx, -.375, .50)], .013, GALV, 'metal', 5)
    k.tube([(.47, -.12, .36), (.56, -.13, .34), (.60, -.22, .24), (.60, -.60, .10), (.58, -1.15, .06)], .030, '#c9c5b6', 'matte', 8); k.tube([(.47, -.20, .36), (.53, -.22, .33), (.55, -.40, .16), (.54, -1.20, .07)], .012, '#8d8f88', 'matte', 6)
    return k.object('ac')
def tank():
    k = Kit(); c = '#c3cbcb'; prof = [(0, 1.02), (.78, 1.02)]
    for i in range(7): b = 1.06 + i * .21; prof += [(.80, b), (.80, b + .13), (.775, b + .15), (.775, b + .19)]
    prof += [(.80, 2.55), (.74, 2.64), (.50, 2.78), (.28, 2.84), (.27, 2.90), (.20, 2.93), (0, 2.94)]
    k.lathe(prof, seg=30, color=c, group='metal')
    for sx in (-1, 1):
        for so in (-1, 1): k.box(sx * .52, .50, so * .52, .07, 1.0, .07, '#7b8784', 'metal', .008)
    for u in (.95, .35):
        for s in (-1, 1): k.box(0, u, s * .52, 1.12, .06, .05, '#7b8784', 'metal', .006); k.box(s * .52, u, 0, .05, .06, 1.12, '#7b8784', 'metal', .006)
    for a, b in (((-.52, .38, .52), (.52, .92, .52)), ((.52, .38, -.52), (-.52, .92, -.52)), ((.52, .38, .52), (.52, .92, -.52))): k.tube([a, b], .012, '#7b8784', 'metal', 5)
    for sx in (-.17, .17): k.tube([(sx, .02, .97), (sx, 2.62, .90), (sx, 2.74, .70)], .016, GALV, 'metal', 6)
    for i in range(9): k.tube([(-.17, .22 + i * .29, .965 - i * .008), (.17, .22 + i * .29, .965 - i * .008)], .012, GALV, 'metal', 5)
    k.tube([(-.55, 1.12, .55), (-.70, 1.12, .70), (-.74, 1.0, .74), (-.74, .05, .74)], .032, '#d6d2c4', 'matte', 8); k.lathe([(0, .0), (.05, 0), (.05, .03), (0, .03)], 'o', (-.70, 1.12, .73), 10, '#b8432f')
    return k.object('tank')

# ---- car ----------------------------------------------------------------------------------------------------
ST = [  # o, bottom, mid, belt, widths: sill, mid, shoulder, belt, cabin base, | rail out (w,u), rail in (w,u), crown u
 (2.235, .37, .50, .615, .60, .64, .60, .52, .44, .40, .632, .34, .638, .645), (2.13, .28, .50, .755, .76, .79, .75, .67, .54, .50, .768, .44, .775, .788), (1.75, .23, .50, .835, .84, .872, .84, .75, .62, .58, .850, .52, .858, .880),
 (1.28, .22, .50, .880, .86, .895, .865, .775, .66, .62, .898, .56, .908, .940), (1.03, .22, .50, .900, .86, .900, .870, .785, .68, .66, .925, .60, .935, .965), (.93, .22, .50, .905, .86, .900, .870, .785, .69, .675, .955, .625, .975, .995),
 (.28, .22, .50, .920, .86, .900, .872, .790, .725, .640, 1.375, .565, 1.418, 1.442), (.14, .22, .50, .922, .86, .900, .872, .790, .728, .636, 1.392, .555, 1.436, 1.462), (-.28, .22, .50, .930, .86, .900, .872, .790, .732, .632, 1.402, .550, 1.448, 1.476), (-.38, .22, .50, .932, .86, .900, .872, .790, .732, .631, 1.402, .550, 1.448, 1.476),
 (-.92, .22, .50, .940, .86, .898, .870, .788, .728, .628, 1.378, .545, 1.424, 1.450), (-1.06, .22, .50, .944, .86, .896, .868, .786, .726, .626, 1.352, .545, 1.396, 1.418), (-1.60, .23, .51, .955, .855, .890, .862, .778, .715, .655, 1.050, .600, 1.070, 1.088), (-1.74, .24, .52, .958, .85, .886, .858, .772, .700, .650, .985, .590, .996, 1.012),
 (-2.05, .28, .54, .945, .81, .850, .822, .736, .650, .600, .965, .530, .974, .986), (-2.20, .40, .58, .880, .70, .755, .735, .655, .560, .500, .900, .430, .906, .912)]
def ring(s):
    o, zb, zm, zt, ws, wm, wsh, wb, wc, rw, ru, iw, iu, cr = s
    return [(0, zb, o), (ws * .86, zb, o), (ws, zb + .09, o), (wm, zm, o), (wsh, zt - .055, o), (wb, zt, o), (wc, zt + .012, o), (rw, ru, o), (iw, iu, o), (iw * .52, cr, o), (0, cr + .008, o)]
CAR_GLASS = lambda i, j: i == 6 and j in (5, 6, 7, 9, 10) or i in (8, 9) and j in (5, 11)
def shell(ST, glass=CAR_GLASS, arches=(1.33, -1.32), hub=.335, rad=.372, belt=.92, lining=.97, reach=1.7):
    """One smooth body from cross sections. Returns the kit and the tools that lay details on its surface."""
    bm = bmesh.new(); R = [ring(s) for s in ST]; n = len(R[0]); V = []
    for r in R:
        half = [bm.verts.new(G(p)) for p in r]; other = [half[i] if i in (0, n - 1) else bm.verts.new(G((-r[i][0], r[i][1], r[i][2]))) for i in range(n)]; V.append((half, other))
    names = ['paint', 'glass', 'trim']; crease = bm.edges.layers.float.new('crease_edge')
    for j in range(len(R) - 1):
        for side in (0, 1):
            A, B = V[j][side], V[j + 1][side]
            for i in range(n - 1):
                q = [A[i], A[i + 1], B[i + 1], B[i]]
                f = bm.faces.new(q if side else q[::-1]); f.smooth = True
                glassy = glass(i, j)
                f.material_index = 1 if glassy else 2 if i <= 1 else 0
    for j, order in ((0, 1), (len(R) - 1, 0)):
        A, B = V[j]
        for i in range(n - 1):
            q = [v for v in dict.fromkeys((A[i], A[i + 1], B[i + 1], B[i]))]
            if len(q) > 2: f = bm.faces.new(q if order else q[::-1]); f.smooth = True; f.material_index = 2 if i <= 1 else 0
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    for e in bm.edges:
        m = {f.material_index for f in e.link_faces}; a, b = (v.co for v in e.verts)
        if len(m) > 1: e[crease] = 1.0 if 1 in m else .35
        elif abs(a.z - b.z) < .06 and abs(a.x) > .5 and abs(b.x) > .5 and abs(a.z - belt) < .05 and abs(a.y - b.y) > .05: e[crease] = .45
    me = bpy.data.meshes.new('carcage'); bm.to_mesh(me); bm.free()
    for x in names: me.materials.append(material(x))
    ob = bpy.data.objects.new('carcage', me); bpy.context.scene.collection.objects.link(ob)
    s = ob.modifiers.new('s', 'SUBSURF'); s.levels = s.render_levels = CAR_LEVEL
    cut = Kit()
    for o in arches:
        for sx in (-1, 1): cut.lathe([(0, sx * .50), (rad, sx * .50), (rad, sx * 1.2), (0, sx * 1.2)], 'x', (0, hub, o), 28 if CAR_LEVEL > 1 else 16, '#000000', 'trim')
    co = cut.object('cut'); co.modifiers.clear(); co.hide_render = True
    b = ob.modifiers.new('b', 'BOOLEAN'); b.object = co; b.solver = 'EXACT'; b.operation = 'DIFFERENCE'
    try: b.material_mode = 'TRANSFER'
    except Exception: pass
    dg = bpy.context.evaluated_depsgraph_get(); ev = ob.evaluated_get(dg); shell = bpy.data.meshes.new_from_object(ev); tree = BVHTree.FromObject(ob, dg)
    slots = [m.name for m in shell.materials]
    k = Kit(); bs = bmesh.new(); bs.from_mesh(shell); order = {}
    for f in bs.faces: order.setdefault(f.material_index, []).append(f)
    # paint, glass and arch faces go into the kit with their own groups; the painted cabin also gets a dark lining.
    mp = [k.bm.verts.new(v.co) for v in bs.verts]; bs.verts.index_update()
    for f in bs.faces:
        g = slots[f.material_index].split('.')[0]
        try: q = k.bm.faces.new([mp[v.index] for v in f.verts])
        except ValueError: continue
        q.material_index = k.g(g); q.smooth = True
        for l in q.loops: l[k.col] = (1, 1, 1, 1)
        c = f.calc_center_median()
        if g == 'paint' and c.z > lining and abs(c.y) < reach:
            q = k.bm.faces.new([k.bm.verts.new(v.co - f.normal * .014) for v in reversed(f.verts)]); q.material_index = k.g('inside'); q.smooth = True
            for l in q.loops: l[k.col] = (1, 1, 1, 1)
    # Rubber seals follow every edge where glass meets paint.
    rim = {}
    for e in bs.edges:
        g = {slots[f.material_index].split('.')[0] for f in e.link_faces}
        if len(e.link_faces) == 2 and 'glass' in g and len(g) == 2:
            for a, b in (e.verts, reversed(e.verts)): rim.setdefault(a, []).append(b)
    seals, seen = [], set()
    for v0 in rim:
        if v0 in seen or len(rim[v0]) != 2: continue
        loop, v, p = [v0], rim[v0][0], v0; seen.add(v0)
        while v is not v0 and v not in seen and len(rim[v]) == 2: seen.add(v); loop.append(v); v, p = [w for w in rim[v] if w is not p][0] if [w for w in rim[v] if w is not p] else v0, v
        if len(loop) > 8: seals.append([(q.co.x + q.normal.x * .002, q.co.z + q.normal.z * .002, -(q.co.y + q.normal.y * .002)) for q in loop])
    print('seals', [len(q) for q in seals])
    for q in seals: k.tube(q, .0105, '#ffffff', 'trim', 5, True)
    bs.free(); bpy.data.objects.remove(ob, do_unlink=True); bpy.data.objects.remove(co, do_unlink=True)
    hit = lambda p, d: tree.ray_cast(G(p), G(d))
    def line(points, d, off=.0022, r=.0050, mirror=True, color='trim'):
        if len(points) > 2:  # pass a smooth curve through the given points
            P = [2 * Vector(points[0]) - Vector(points[1])] + [Vector(p) for p in points] + [2 * Vector(points[-1]) - Vector(points[-2])]; q = []
            for i in range(1, len(P) - 2):
                for t in [j / 5 for j in range(5)]: a, b, c, e = P[i - 1:i + 3]; q.append(.5 * ((2 * b) + (c - a) * t + (2 * a - 5 * b + 4 * c - e) * t * t + (3 * b - a - 3 * c + e) * t ** 3))
            points = q + [P[-2]]
        for s in ((1, -1) if mirror else (1,)):
            out = []
            for a, b in zip(points, points[1:]):
                m = max(2, int((Vector(a) - Vector(b)).length / (.06 if CAR_LEVEL > 1 else .16)))
                for i in range(m + (b is points[-1])): t = i / m; out.append([a[q] + (b[q] - a[q]) * t for q in range(3)])
            pts = []
            for p in out:
                h = hit((p[0] * s, p[1], p[2]), (d[0] * s, d[1], d[2]))
                if h[0]: q = h[0] + h[1] * (off - r * .55); pts.append((q.x, q.z, -q.y))
            if len(pts) > 1: k.tube(pts, r, '#ffffff', color, 4)
    def patch(cx, cu, rx, ru, group, off=.006, power=4, front=1, nx=10, nu=5, mirror=True, slant=0, back=.02):
        for s in ((1, -1) if mirror else (1,)):
            b = bmesh.new(); g = []
            for j in range(nu + 1):
                for i in range(nx + 1):
                    a, c = i / nx * 2 - 1, j / nu * 2 - 1; m = max(abs(a), abs(c)) or 1; L = (abs(a / m) ** power + abs(c / m) ** power) ** (1 / power) or 1; a, c = a / L, c / L
                    x = cx + a * rx; u = cu + c * ru + slant * a; h = hit((x * s, u, 4 * front), (0, 0, -front))
                    if not h[0]: h = (G((x * s, u, 2.0 * front)), G((0, 0, front)))
                    g.append(h[0] + h[1] * off + G((0, 0, front)) * .002)
            vs = [b.verts.new(p) for p in g]; at = lambda i, j: vs[j * (nx + 1) + i]
            for j in range(nu):
                for i in range(nx): b.faces.new((at(i, j), at(i + 1, j), at(i + 1, j + 1), at(i, j + 1)))
            edge = [at(i, 0) for i in range(nx + 1)] + [at(nx, j) for j in range(1, nu + 1)] + [at(i, nu) for i in range(nx - 1, -1, -1)] + [at(0, j) for j in range(nu - 1, 0, -1)]
            low = [b.verts.new(v.co - G((0, 0, front)) * back) for v in edge]
            for i in range(len(edge)): j = (i + 1) % len(edge); b.faces.new((edge[i], edge[j], low[j], low[i]))
            bmesh.ops.recalc_face_normals(b, faces=b.faces)
            m = b.faces[:] and max(b.faces, key=lambda f: abs(f.normal.y))
            if m.normal.y * -front < 0: bmesh.ops.reverse_faces(b, faces=b.faces)
            k._take(b, '#ffffff', group)
    return k, line, patch, hit
def car():
    k, line, patch, hit = shell(ST)
    # Shut lines
    X = (-1, 0, 0); line([(2, .90, .60), (2, .60, .66), (2, .31, .60), (2, .285, .50), (2, .285, -.30), (2, .60, -.335), (2, .925, -.33)], X); line([(2, .285, -.30), (2, .285, -.84), (2, .45, -.94), (2, .72, -1.02), (2, .93, -1.16)], X)
    D = (0, -1, 0); line([(.60, 3, .99), (.64, 3, 1.30), (.60, 3, 1.85), (.50, 3, 2.12)], D); line([(-.50, 3, 2.12), (0, 3, 2.135), (.50, 3, 2.12)], D, mirror=False); line([(-.62, 3, -1.70), (.62, 3, -1.70)], D, mirror=False); line([(.62, 3, -1.70), (.60, 3, -2.04)], D)
    line([(.02, .555, 3), (.40, .555, 3), (.60, .555, 3)], (0, 0, -1)); line([(.02, .60, -3), (.40, .60, -3), (.70, .60, -3)], (0, 0, 1)); line([(2, .555, 2.10), (2, .56, 1.74)], X); line([(2, .60, -2.10), (2, .58, -1.73)], X)
    line([(2, .50, 1.0), (2, .505, -.95)], X, .004, .009, color='paint')
    # Lamps, grille, plates
    patch(.53, .690, .185, .052, 'lamp', slant=-.004); patch(.53, .690, .200, .066, 'trim', .003, back=.012); patch(0, .660, .27, .040, 'trim', .005, 5, nx=8, mirror=False); patch(0, .37, .44, .055, 'trim', .005, 6, nx=10, mirror=False)
    if CAR_LEVEL > 1:
        for u in (.637, .660, .683): line([(-.25, u, 3), (.25, u, 3)], (0, 0, -1), .012, .006, False, 'chrome')
        patch(.56, .375, .062, .036, 'lamp', .010, 2, nx=8, nu=6)
    patch(.55, .800, .165, .062, 'rear', .006, 5, -1); patch(.55, .800, .178, .075, 'trim', .003, 5, -1, back=.012); patch(.42, .800, .022, .055, 'lamp', .009, 5, -1, nx=3); patch(0, .40, .42, .05, 'trim', .005, 6, -1, mirror=False)
    for front, u in ((1, .485), (-1, .72)): patch(0, u, .19, .058, 'lamp', .012, 9, front, 6, 3, False)
    # Handles, mirrors, wipers, exhaust
    for s in (-1, 1):
        for o in (-.17, -.88):
            h = hit((2 * s, .80, o), (-s, 0, 0)); x = abs(h[0].x)
            k.box(s * (x + .006), .80, o, .022, .030, .17, '#ffffff', 'chrome', .009)
        k.box(s * .955, .985, .70, .19, .125, .085, '#ffffff', 'paint', .038, 3, (0, s * .12, 0)); k.box(s * .955, .985, .654, .16, .095, .012, '#ffffff', 'chrome', .012, 2, (0, s * .12, 0)); k.box(s * .845, .935, .70, .10, .030, .05, '#ffffff', 'trim', .008)
        k.tube([(s * .30 - .20, 1.005, .985), (s * .30 + .18, 1.035, .90)], .008, '#ffffff', 'trim', 4)
    k.lathe([(.020, 0), (.032, 0), (.032, -.10), (.020, -.10)], 'o', (.42, .268, -2.02), 12, '#ffffff', 'chrome', closed=True)
    # Cabin
    b = bmesh.new(); pl = [(.76, .885, .98), (.78, .90, .2), (.78, .90, -1.0), (.70, .93, -1.66)]; A = [b.verts.new(G((-x, u, o))) for x, u, o in pl]; B = [b.verts.new(G((x, u, o))) for x, u, o in pl]
    for i in range(3): b.faces.new((A[i], B[i], B[i + 1], A[i + 1]))
    bmesh.ops.recalc_face_normals(b, faces=b.faces)
    if sum(f.normal.z for f in b.faces) < 0: bmesh.ops.reverse_faces(b, faces=b.faces)
    k._take(b, '#ffffff', 'inside')
    for s in (-1, 1): k.box(s * .37, .985, -.37, .46, .34, .14, '#ffffff', 'inside', .055, 3, (-.20, 0, 0)); k.box(s * .37, 1.215, -.43, .24, .13, .09, '#ffffff', 'inside', .04, 3, (-.15, 0, 0))
    k.box(0, .99, -1.02, 1.20, .24, .16, '#ffffff', 'inside', .06, 3, (-.25, 0, 0)); k.box(0, .925, .66, 1.36, .13, .40, '#ffffff', 'inside', .05, 3); k.box(.37, 1.00, .56, .36, .09, .18, '#ffffff', 'inside', .04, 3)
    k.tube([(.37 + math.cos(t) * .165, .995 + math.sin(t) * .155, .36 + math.sin(t) * -.055) for t in [i / 20 * 2 * PI for i in range(20)]], .013, '#ffffff', 'trim', 6, True); k.tube([(.37, .995, .36), (.37, .95, .52)], .022, '#ffffff', 'trim', 6); k.box(.37, .995, .36, .30, .035, .018, '#ffffff', 'trim', .008)
    k.box(0, 1.35, .22, .20, .055, .02, '#ffffff', 'inside', .012)
    return k.object('car' if CAR_LEVEL > 1 else 'car_far', 30)
def wheel():
    k = Kit(); W1 = '#ffffff'
    k.lathe([(.205, .070), (.232, .092), (.285, .102), (.318, .092), (.334, .062), (.335, .030), (.328, .027), (.328, .019), (.335, .016), (.335, -.016), (.328, -.019), (.328, -.027), (.335, -.030), (.334, -.062), (.318, -.092), (.285, -.102), (.232, -.092), (.205, -.070)], 'x', seg=36, color=W1, group='trim')
    k.lathe([(.205, .070), (.212, .084), (.204, .088), (.194, .072), (.186, .030), (.182, -.060), (.205, -.070)], 'x', seg=36, color=W1, group='chrome'); k.lathe([(.182, -.02), (0, -.02)], 'x', seg=24, color=W1, group='inside'); k.lathe([(.150, .010), (.150, .022), (.06, .024), (.06, .010)], 'x', seg=24, color='#8c8f90', group='metal')
    for a in range(5):
        for q in (-.17, .17):
            t = a / 5 * 2 * PI; k.tube([(.062, math.sin(t + q * .5) * .045, math.cos(t + q * .5) * .045), (.066, math.sin(t + q * .75) * .115, math.cos(t + q * .75) * .115), (.074, math.sin(t + q) * .192, math.cos(t + q) * .192)], lambda v: .019 - .004 * v, W1, 'chrome', 6)
    k.lathe([(0, .078), (.028, .076), (.038, .066), (.052, .060), (.052, .03)], 'x', seg=20, color=W1, group='chrome')
    for a in range(5): t = (a + .5) / 5 * 2 * PI; k.lathe([(0, .010), (.0085, .008), (.0085, 0)], 'x', (.058, math.sin(t) * .037, math.cos(t) * .037), 6, '#55595b', 'metal')
    return k.object('wheel')

# ---- shop fronts. One bay is 3.2 m wide, 2.95 m high, standing on u 0; the wall plane is o 0. ---------------
STEEL, BRICKRED, WOOD = '#b4bbbb', '#a83c2e', '#8a6242'
def jambs(k, tone='#9aa19d'):
    for sx in (-1, 1): k.box(sx * 1.56, 1.475, .06, .08, 2.95, .14, tone, 'metal', .008)
    k.box(0, 2.90, .07, 3.2, .10, .16, tone, 'metal', .008); k.box(0, .03, .10, 3.2, .06, .22, '#a39d8e', bevel=.01)
def shop_shutter():
    k = Kit(); c = '#8f9d99'; jambs(k)
    k.box(0, 2.66, .13, 3.04, .38, .26, '#7d8a87', 'metal', .02); k.box(0, 2.46, .15, 3.04, .03, .20, '#6c7775', 'metal', .006)
    n = 27
    for i in range(n):
        u = .13 + i * 2.30 / n; k.box(0, u + .036, .085, 2.98, .070, .032, ['#8f9d99', '#93a19d', '#8a9894'][i % 3], 'metal', .014, 2, (.12, 0, 0))
    k.box(0, .10, .095, 3.0, .07, .06, '#5e6866', 'metal', .008)
    for sx in (-.16, .16): k.box(sx, .22, .125, .10, .035, .03, '#4b5452', 'metal', .006)
    k.box(.98, 1.42, .118, .30, .42, .004, '#e9e2cf', bevel=0, seg=0); k.box(.98, 1.56, .121, .24, .05, .003, BRICKRED, bevel=0, seg=0)
    for i in range(4): k.box(.98, 1.46 - i * .06, .121, .22, .012, .003, '#5b5a55', bevel=0, seg=0)
    k.box(-1.02, 1.28, .12, .24, .17, .004, '#f0d24a', bevel=0, seg=0); k.box(-.72, 1.22, .12, .22, .15, .004, '#5fa0b8', bevel=0, seg=0)
    k.box(-1.44, 1.25, .16, .17, .28, .10, '#a83c2e', 'metal', .012); k.box(-1.44, 1.33, .213, .11, .018, .004, '#2b1a17', bevel=0, seg=0)
    return k.object('shop_shutter')
def shop_glass():
    k = Kit(); c = '#c3c8c6'; jambs(k, c); k.box(0, 2.32, .07, 3.04, .07, .10, c, 'metal', .008)
    for x in (-1.14, -.38, .38, 1.14):
        o = .10 if abs(x) < .5 else .06
        for sx in (-1, 1): k.box(x + sx * .355, 1.18, o, .05, 2.22, .045, c, 'metal', .008)
        for u, h in ((.115, .11), (2.25, .07)): k.box(x, u, o, .70, h, .042, c, 'metal', .008)
        k.box(x, 1.02, o + .002, .66, .035, .044, c, 'metal', .006)
    for sx in (-.09, .09): k.tube([(sx, .88, .13), (sx, .88, .175), (sx, 1.24, .175), (sx, 1.24, .13)], .014, '#e3e6e4', 'metal', 6)
    for i in range(4): x = -1.14 + i * .76; k.box(x, 2.60, .055, .72, .40, .03, ['#24493d', '#b84f32', '#24493d', '#d9a441'][i], bevel=.006)
    for x, u, w, h, c2 in ((-1.22, 1.62, .34, .46, '#e9e2cf'), (-1.02, 1.30, .26, .34, '#d9a441'), (1.20, 1.55, .38, .52, '#b84f32'), (1.05, .62, .30, .22, '#5fa0b8')): k.box(x, u, .092 + .006 * (h < .40), w, h, .004, c2, bevel=0, seg=0)
    k.box(0, .075, .62, 1.30, .025, .72, '#4a3a33', bevel=.008); k.box(0, .09, .62, 1.10, .012, .52, '#7a2f27', bevel=.004)
    k.lathe([(0, .05), (.13, .05), (.15, .55), (.16, .58), (.14, .58), (.13, .10), (0, .10)], at=(1.38, 0, .42), seg=12, color='#54706a')
    for i, c3 in enumerate(('#b84f32', '#2f4a5c', '#d9a441')): k.tube([(1.36 + i * .03, .14, .40 + i * .03), (1.33 + i * .06, .98, .36 + i * .07)], .020, c3, 'matte', 6); k.tube([(1.33 + i * .06, .98, .36 + i * .07), (1.33 + i * .06, 1.06, .36 + i * .07), (1.36 + i * .06, 1.08, .36 + i * .07), (1.375 + i * .06, 1.03, .36 + i * .07)], .010, '#d9d2c0', 'matte', 5)
    return k.object('shop_glass')
def bowl(k, x, u, o, r, c, fill=None):
    k.lathe([(0, 0), (r * .5, 0), (r * .95, r * .55), (r, r * .62), (r * .9, r * .58), (0, r * .42)], at=(x, u, o), seg=12, color=c)
    if fill: k.lathe([(0, r * .50), (r * .84, r * .50)], at=(x, u, o), seg=12, color=fill)
def shop_food():
    k = Kit(); jambs(k); z = .62
    k.box(-.35, .44, z, 2.10, .86, .72, STEEL, 'metal', .014); k.box(-.35, .885, z, 2.18, .035, .80, '#cdd2d1', 'metal', .010)
    for x in (-1.05, -.35, .35): k.box(x, .42, z + .366, .62, .62, .012, '#a6aeae', 'metal', .006); k.box(x + .22, .60, z + .380, .10, .016, .018, '#6d7575', 'metal', .004)
    k.box(-.35, .10, z + .37, 2.10, .07, .01, '#7c8484', 'metal', .003)
    # glass case with side dishes
    for x in (-1.36, -.30):
        for o in (z - .18, z + .30): k.box(x, 1.13, o, .022, .46, .022, '#dfe3e1', 'metal', .004)
    k.box(-.83, 1.365, z + .06, 1.10, .022, .52, '#dfe3e1', 'metal', .005); k.box(-.83, 1.12, z + .06, 1.06, .012, .46, '#c9d4d2', 'metal', .003)
    for i in range(4):
        for u in (.905, 1.13): x = -1.22 + i * .26; k.box(x, u + .02, z + .06, .23, .035, .36, '#e2e5e3', 'metal', .008); k.blob(x, u + .045, z + .06, .095, .030, .155, ['#8a5a35', '#c9743a', '#6f8f43', '#e2c27a', '#a8452f', '#d9a441', '#4f7a3c', '#efe6cf'][i + (4 if u > 1 else 0)], sub=2, rough=.10, seed=i)
    # two soup pots, ladle, burner glow stays in the game
    for x, r, h, lid in ((.12, .24, .34, False), (.58, .20, .28, True)):
        k.lathe([(0, 0), (r * .97, 0), (r, .02), (r, h), (r * 1.05, h + .01), (r * 1.0, h + .02), (r * .94, h), (r * .94, h * .84), (0, h * .84)], at=(x, .905, z), seg=20, color='#c6cccb', group='metal')
        for sx in (-1, 1): k.tube([(x + sx * r, .905 + h * .70, z - .05), (x + sx * (r + .05), .905 + h * .74, z - .05), (x + sx * (r + .05), .905 + h * .74, z + .05), (x + sx * r, .905 + h * .70, z + .05)], .009, '#8f9695', 'metal', 5)
        if lid: k.lathe([(r * 1.04, h + .02), (r * .6, h + .07), (0, h + .09)], at=(x, .905, z), seg=20, color='#d3d8d7', group='metal'); k.blob(x, .905 + h + .11, z, .025, .02, .025, '#23282a', sub=1)
        else: k.lathe([(0, h * .85), (r * .93, h * .85)], at=(x, .905, z), seg=16, color='#c98a4a'); k.tube([(x - .05, .905 + h * .8, z), (x + .12, .905 + h + .20, z - .08), (x + .20, .905 + h + .34, z - .12)], .009, '#b8bebd', 'metal', 5)
    for i in range(5): bowl(k, -.12, .905 + i * .030, z + .22, .075, '#f0ead8')
    for i, c in enumerate(('#a8452f', '#2b2a28', '#d9a441', '#e9e2cf')): k.lathe([(0, 0), (.030, 0), (.030, .11), (.012, .15), (.012, .18), (0, .18)], at=(.80, .905, z - .18 + i * .085), seg=8, color=c)
    # hood, bulb line, red menu strips
    k.box(-.10, 2.32, .66, 2.5, .10, .92, '#aeb5b5', 'metal', .02, rot=(.10, 0, 0)); k.box(-.10, 2.50, .34, .60, .34, .34, '#a2aaaa', 'metal', .02)
    for i in range(8): x = -1.22 + i * .32; k.box(x, 2.06, 1.09, .20, .40, .006, ['#c23b2c', '#c23b2c', '#f0d24a'][i % 3], bevel=0, seg=0, rot=(0, 0, 0)); [k.box(x, 2.18 - j * .085, 1.095, .085, .055, .003, '#f6eeda' if i % 3 < 2 else '#a83c2e', bevel=0, seg=0) for j in range(4)]
    for x in (-.85, .55): k.tube([(x, 2.28, .80), (x, 1.98, .80)], .006, '#23282a', 'matte', 4); k.lathe([(.03, .10), (.13, 0), (.125, -.004), (.025, .09)], at=(x, 1.88, .80), seg=14, color='#c23b2c')
    # gas cylinder and stacked stools beside the cart
    k.lathe([(0, 0), (.15, 0), (.165, .03), (.165, .52), (.13, .62), (.07, .66), (0, .67)], at=(1.24, .02, .36), seg=16, color='#8f9ea0', group='metal'); k.lathe([(.09, .66), (.10, .66), (.10, .76), (.09, .76)], at=(1.24, .02, .36), seg=12, color='#6d7a7c', group='metal', closed=True)
    for i in range(5): stool(k, 1.22, .06 * i, .92, '#c23b2c')
    return k.object('shop_food')
def stool(k, x, u, o, c='#c23b2c'):
    k.box(x, u + .44, o, .27, .030, .27, c, bevel=.012); k.box(x, u + .40, o, .25, .05, .25, c, bevel=.008)
    for sx in (-1, 1):
        for so in (-1, 1): k.tube([(x + sx * .105, u + .42, o + so * .105), (x + sx * .145, u + .01, o + so * .145)], .017, c, 'matte', 5)
    for so in (-1, 1): k.box(x, u + .20, o + so * .127, .24, .022, .012, c, bevel=.003, seg=1); k.box(x + so * .127, u + .20, o, .012, .022, .24, c, bevel=.003, seg=1)
def table_set():
    k = Kit(); k.box(0, .74, 0, .92, .030, .66, '#d8dcdb', 'metal', .010); k.box(0, .72, 0, .88, .03, .62, '#8f9796', 'metal', .006)
    for sx in (-1, 1): k.tube([(sx * .40, .72, -.26), (sx * .34, .02, .26)], .013, '#b9bfbe', 'metal', 6); k.tube([(sx * .40, .72, .26), (sx * .34, .02, -.26)], .013, '#b9bfbe', 'metal', 6)
    for x, o, c in ((-.30, .58, '#c23b2c'), (.32, .60, '#c23b2c'), (-.34, -.58, '#c23b2c'), (.28, -.60, '#2f6f9a')): stool(k, x, 0, o, c)
    bowl(k, -.22, .757, .12, .085, '#f0ead8', '#b86a35'); bowl(k, .24, .757, -.10, .085, '#f0ead8', '#d9b45a'); k.lathe([(0, 0), (.045, 0), (.045, .13), (0, .13)], at=(.02, .757, -.20), seg=10, color='#a83c2e')
    for i in range(7): a = i * .9; k.tube([(.02 + math.cos(a) * .02, .80, -.20 + math.sin(a) * .02), (.02 + math.cos(a) * .045, .99, -.20 + math.sin(a) * .045)], .0045, '#d9b98a', 'matte', 4)
    k.box(.33, .79, .20, .13, .07, .10, '#e9e2cf', bevel=.008); k.lathe([(0, 0), (.032, 0), (.028, .10), (0, .10)], at=(-.02, .757, .20), seg=8, color='#7fb8a6')
    return k.object('table_set')
def shop_grocer():
    k = Kit(); jambs(k); F = [('#d9772e', .045), ('#c23b2c', .042), ('#8aa04f', .045), ('#e2b23c', .040), ('#5c7a37', .060), ('#a84a6a', .036), ('#d8c27a', .050), ('#7f3b52', .030)]; rnd = np.random.default_rng(4)
    for row, (u, o) in enumerate(((.30, 1.16), (.56, .84), (.82, .52))):
        k.box(0, u / 2 - .02, o, 2.90, u - .02, .05, WOOD, bevel=.006)
        for i in range(4):
            x = -1.08 + i * .72; c, rr = F[(row * 3 + i) % 8]; w = .66
            for sz in (-1, 1): k.box(x, u + .07, o + sz * .155, w, .13, .014, '#c9a06a', bevel=.003, seg=1, rot=(.30, 0, 0))
            for sx in (-1, 1): k.box(x + sx * w / 2, u + .07, o, .014, .13, .31, '#b98f5a', bevel=.003, seg=1, rot=(.30, 0, 0))
            k.box(x, u + .02, o, w, .014, .30, '#a37c4b', bevel=0, seg=0, rot=(.30, 0, 0)); n = int(.60 / (rr * 1.95))
            for a in range(n):
                for b in range(3): y = (b - 1) * .098; k.blob(x - .30 + rr + a * rr * 1.95 + rnd.normal() * .006, u + .085 - y * .31 + rnd.random() * .012, o + y, rr, rr * .93, rr, tuple(np.array(srgb(c)) * (.82 + .32 * rnd.random())), sub=1)
            k.box(x + .16, u + .22, o - .10, .15, .10, .005, '#f0d24a', bevel=0, seg=0, rot=(.15, 0, 0)); k.box(x + .16, u + .225, o - .096, .09, .035, .004, '#a83c2e', bevel=0, seg=0, rot=(.15, 0, 0)); k.tube([(x + .16, u + .05, o - .11), (x + .16, u + .18, o - .11)], .004, '#6d7575', 'metal', 4)
    for x in (-1.2, -.4, .5): # hanging bananas
        k.tube([(x, 2.85, .55), (x, 2.20, .55)], .005, '#6b5a48', 'matte', 4)
        for j in range(9): a = j / 9 * 2 * PI; k.tube([(x, 2.20, .55), (x + math.cos(a) * .07, 2.13, .55 + math.sin(a) * .07), (x + math.cos(a) * .09, 2.03, .55 + math.sin(a) * .09), (x + math.cos(a) * .06, 1.95, .55 + math.sin(a) * .06)], lambda t: .020 * (1 - .55 * abs(t * 2 - 1) ** 3), '#e2bf3a', 'matte', 6)
    k.box(1.18, 1.10, .24, .56, .30, .36, '#3f7f8a', bevel=.02); k.box(1.18, 1.32, .24, .40, .16, .26, '#d6d2c4', bevel=.02); k.box(1.18, .48, .24, .60, .92, .40, '#8a6242', bevel=.012)
    for i in range(3): k.box(-1.30, .16 + i * .29, .22, .40, .27, .36, ['#c39a63', '#b88d57', '#c9a26d'][i], bevel=.008, rot=(0, .05 * (i - 1), 0)); k.box(-1.30, .16 + i * .29, .402, .10, .27, .004, '#d8c69a', bevel=0, seg=0)
    return k.object('shop_grocer')
def tyre(k, x, u, o, r, axis='u', c='#1d2021'):
    k.lathe([(r * .60, -.055), (r * .78, -.07), (r * .95, -.055), (r, -.02), (r, .02), (r * .95, .055), (r * .78, .07), (r * .60, .055), (r * .57, 0)], axis, (x, u, o), 18, c, closed=True)
def shop_garage():
    k = Kit(); jambs(k, '#6f7d7a'); k.box(0, 1.55, .035, 3.0, 2.4, .03, '#5f7f74', bevel=.004)
    for r in range(3):
        for i in range(9): x = -1.25 + i * .19; u = 1.42 + r * .34; k.tube([(x, u + .10, .06), (x, u - .10 - .015 * (i % 4), .06)], .010 + .002 * (i % 3), ['#c9cfcd', '#b84f32', '#d9a441', '#c9cfcd'][(i + r) % 4], 'metal' if (i + r) % 4 in (0, 3) else 'matte', 5); (k.box(x, u + .11, .062, .05, .028, .022, '#c9cfcd', 'metal', .004) if i % 2 else k.lathe([(.022, -.006), (.030, 0), (.022, .006), (.014, 0)], 'o', (x, u + .12, .062), 10, '#c9cfcd', 'metal', closed=True))
    for i in range(4): tyre(k, 1.12, .10 + i * .135, .42, .29)
    for i in range(3): tyre(k, .60 + i * .24, 2.28, .16, .27, 'o')
    k.box(-.75, .44, .40, 1.45, .06, .62, '#7a5a3f', bevel=.010)
    for x in (-1.40, -.10):
        for o in (.16, .64): k.box(x, .22, o, .07, .42, .07, '#6b4e36', bevel=.006)
    k.box(-1.10, .60, .38, .42, .26, .28, '#c23b2c', 'metal', .014); k.box(-1.10, .745, .38, .16, .03, .03, '#23282a', bevel=.008); k.box(-1.10, .60, .525, .38, .02, .006, '#7a2219', bevel=0, seg=0)
    k.lathe([(0, 0), (.055, 0), (.055, .15), (.02, .19), (0, .19)], at=(-.66, .47, .46), seg=10, color='#d9a441'); k.lathe([(0, 0), (.045, 0), (.045, .13), (.015, .18), (0, .18)], at=(-.52, .47, .40), seg=10, color='#2f6f9a'); k.box(-.28, .52, .40, .26, .10, .20, '#5b6262', 'metal', .012)
    k.box(.34, .40, .34, .52, .76, .42, '#b84f32', 'metal', .016)
    for i in range(4): k.box(.34, .16 + i * .17, .555, .46, .14, .012, '#a3432a', 'metal', .006); k.box(.34, .19 + i * .17, .568, .20, .018, .012, '#d3d8d7', 'metal', .004)
    k.tube([(1.38, 1.95, .10), (1.44, 1.6, .16), (1.30, 1.3, .16), (1.44, 1.05, .16), (1.32, .8, .18), (1.40, .62, .40)], .016, '#c23b2c', 'matte', 6)
    k.box(-.10, 2.72, .10, 2.4, .20, .05, '#f0d24a', bevel=.008)
    for i in range(7): k.box(-1.05 + i * .32, 2.72, .128, .16, .12, .004, '#2b2a28', bevel=0, seg=0)
    return k.object('shop_garage')
def shop_boutique():
    k = Kit(); jambs(k, '#efe9d9'); k.box(0, .20, .07, 3.04, .34, .10, '#7a5a3f', bevel=.010); k.box(0, 2.36, .07, 3.04, .06, .09, '#efe9d9', bevel=.008)
    for x in (-1.52, -.42, .42, 1.52): k.box(x, 1.36, .07, .06, 1.96, .09, '#efe9d9', bevel=.008)
    C = ['#b84f32', '#e9e4d6', '#2f4a5c', '#d9a441', '#5f7f74', '#d8a0a0', '#3a3f44', '#9a6a4a']
    for x0, n in ((-.98, 9), (1.0, 8)):
        o = .72; k.tube([(x0 - .42, .03, o), (x0 - .42, 1.42, o), (x0 + .42, 1.42, o), (x0 + .42, .03, o)], .014, '#c9cfcd', 'metal', 6)
        for sx in (-.42, .42): k.tube([(x0 + sx, .03, o - .20), (x0 + sx, .03, o + .20)], .014, '#c9cfcd', 'metal', 6)
        for i in range(n):
            x = x0 - .34 + i * .68 / (n - 1); c = C[(i * 3 + n) % 8]; h = .62 + .12 * (i % 3)
            k.box(x, 1.36 - h / 2, o, .030, h, .40, c, bevel=.012, seg=2, taper=.90); k.box(x, 1.38, o, .024, .03, .26, c, bevel=.01); k.tube([(x, 1.42, o), (x, 1.46, o)], .004, '#23282a', 'matte', 4)
    k.box(0, .06, .74, .60, .10, .40, WOOD, bevel=.008)
    for i in range(3): x = -.18 + i * .18; [k.box(x + sx * .038, .145, .76, .055, .055, .20, C[(i * 2) % 8], bevel=.022, seg=2) for sx in (-1, 1)]
    for x in (-.98, 0, .98): k.lathe([(.02, .16), (.05, .15), (.16, 0), (.155, -.004), (.04, .14)], at=(x, 2.48, .55), seg=16, color='#2f4a5c'); k.tube([(x, 2.90, .55), (x, 2.63, .55)], .006, '#23282a', 'matte', 4)
    k.box(0, 2.64, .06, 3.0, .44, .06, '#24493d', bevel=.008); pot(k, -1.38, .03, .42, .13, .24, '#d9d2c0', 0, 21); pot(k, 1.40, .03, .40, .12, .22, '#a5573a', 2, 22)
    return k.object('shop_boutique')

def pillar():
    """Tiled arcade pier, one metre tall in the shaft so the game can stretch it; .44 m square."""
    k = Kit(); k.box(0, .5, 0, .44, 1, .44, '#ffffff', bevel=.014, seg=2); return k.object('pillar')
def pillar_kit():
    k = Kit(); w = .235
    k.box(0, .14, 0, .52, .28, .52, '#8f968b', bevel=.018); k.box(0, .30, 0, .49, .05, .49, '#a8aea2', bevel=.012)
    k.box(0, 1.62, w, .30, .13, .012, '#24493d', bevel=.004, seg=1); k.box(0, 1.62, w + .008, .20, .045, .003, '#f6eeda', bevel=0, seg=0)
    for u, x, ww, h, c in ((1.22, -.06, .22, .30, '#e9e2cf'), (1.10, .09, .18, .24, '#f0d24a'), (.80, -.04, .26, .18, '#c23b2c')): k.box(x, u, w - .012 + (1.3 - u) * .012, ww, h, .004, c, bevel=0, seg=0)
    for i in range(4): k.box(-.06, 1.30 - i * .05, w - .007, .15, .010, .002, '#55544f', bevel=0, seg=0)
    k.box(w + .03, 1.55, -.02, .10, .34, .24, '#9aa39f', 'metal', .012); k.lathe([(0, .055), (.075, .055), (.085, .02), (.085, 0)], 'x', (w + .035, 1.60, -.02), 14, '#cfd6d4', 'metal'); k.tube([(w + .03, 1.72, -.06), (w + .03, 3.1, -.06)], .018, '#a7ada8', 'matte', 6); k.tube([(w + .03, 1.38, .03), (w + .03, .02, .03)], .018, '#a7ada8', 'matte', 6)
    k.box(-w - .02, .62, .02, .05, .42, .20, '#c23b2c', 'metal', .012); k.lathe([(0, 0), (.055, 0), (.06, .02), (.06, .30), (.03, .36), (0, .36)], at=(-w - .08, .30, .02), seg=12, color='#b8322a', group='metal'); k.box(-w - .08, .70, .02, .05, .06, .05, '#23282a', bevel=.008)
    return k.object('pillar_kit')
def signbox():
    """Light box for the shop name, 8 m wide and .86 m high; the lettering itself stays in the game."""
    k = Kit(); w, h, d = 8.0, .98, .24
    k.box(0, 0, -.14, w, h, d, '#3a4442', 'metal', .02)
    for su in (-1, 1): k.box(0, su * (h / 2 - .03), .0, w + .04, .07, .10, '#c3c8c6', 'metal', .012)
    for sx in (-1, 1): k.box(sx * (w / 2 - .02), 0, .0, .07, h, .10, '#c3c8c6', 'metal', .012)
    for i in range(5):
        x = -3.2 + i * 1.6; k.tube([(x, h / 2, -.05), (x, h / 2 + .20, .02), (x, h / 2 + .24, .22), (x, h / 2 + .17, .42)], .016, '#2f3836', 'metal', 6); k.lathe([(.03, .10), (.06, .08), (.12, 0), (.112, -.004), (.05, .07)], at=(x, h / 2 + .07, .45), seg=14, color='#24493d')
    return k.object('signbox')
def awning():
    """Striped canvas on a folding frame, 3 m wide."""
    k = Kit(); w, D = 3.0, 1.25; n = 12
    for i in range(n):
        x = -w / 2 + (i + .5) * w / n; c = '#ffffff' if i % 2 else '#9a9a9a'; b = bmesh.new(); W2 = w / n / 2; P = [(.0, .05), (-.10, .45), (-.23, .85), (-.36, D), (-.40, D + .02), (-.56, D + .02)]; g = [[b.verts.new(G((x + s * W2, u - (.018 if j == 5 and s == 0 else 0), o))) for s in (-1, 0, 1)] for j, (u, o) in enumerate(P)]
        for j in range(len(P) - 1):
            for q in (0, 1): b.faces.new((g[j][q], g[j + 1][q], g[j + 1][q + 1], g[j][q + 1]))
        b.normal_update()
        if sum(f.normal.z - f.normal.y for f in b.faces) < 0: bmesh.ops.reverse_faces(b, faces=b.faces); b.normal_update()
        for f in list(b.faces): b.faces.new([b.verts.new(v.co - f.normal * .012) for v in reversed(f.verts)])
        k._take(b, c, 'matte')
    for sx in (-1, 0, 1): k.tube([(sx * 1.42, -.62, .04), (sx * 1.42, -.40, D)], .014, '#c3c8c6', 'metal', 6); k.tube([(sx * 1.42, -.03, .05), (sx * 1.42, -.385, D)], .012, '#c3c8c6', 'metal', 6)
    k.tube([(-1.5, -.385, D), (1.5, -.385, D)], .018, '#c3c8c6', 'metal', 6); k.box(0, .03, .04, 3.04, .09, .10, '#c3c8c6', 'metal', .014)
    return k.object('awning')
SHOPS = (shop_shutter, shop_glass, shop_food, shop_grocer, shop_garage, shop_boutique)
