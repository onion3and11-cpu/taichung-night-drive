# 臺中夜行 model kit for Blender 5. Every shape is built here from numbers; nothing is imported.
# Game axes are used throughout: x right, u up, o out / forward. Blender gets (x, -o, u).
import bpy, bmesh, math, os, time, json
import numpy as np
from mathutils import Vector, Matrix
from mathutils.bvhtree import BVHTree
W = os.path.dirname(os.path.abspath(__file__)) if '__file__' in globals() else os.path.expanduser('~/Documents/TaichungBlender')
PI = math.pi
G = lambda p: Vector((p[0], -p[2], p[1]))
GROUPS = {'paint': (.20, .42, .50), 'trim': (.022, .024, .026), 'chrome': (.62, .64, .65), 'glass': (.03, .045, .05), 'lamp': (.92, .90, .82), 'rear': (.42, .03, .025), 'inside': (.035, .036, .038), 'matte': (.8, .8, .8), 'metal': (.7, .7, .7), 'leaf': (.2, .35, .12), 'wall': (.5, .25, .18), 'roof': (.2, .3, .28)}

def srgb(h):
    h = h.lstrip('#'); c = [int(h[i:i+2], 16) / 255 for i in (0, 2, 4)]
    return tuple(v / 12.92 if v <= .04045 else ((v + .055) / 1.055) ** 2.4 for v in c)

def material(name):
    m = bpy.data.materials.get(name)
    if m: return m
    m = bpy.data.materials.new(name); m.use_nodes = True
    n = m.node_tree.nodes; b = next(x for x in n if x.type == 'BSDF_PRINCIPLED'); c = GROUPS[name]
    b.inputs['Base Color'].default_value = (*c, 1)
    if name in ('matte', 'metal'):
        a = n.new('ShaderNodeVertexColor'); a.layer_name = 'col'; m.node_tree.links.new(a.outputs['Color'], b.inputs['Base Color'])
    b.inputs['Roughness'].default_value = {'paint': .28, 'chrome': .18, 'glass': .05, 'lamp': .12, 'rear': .15, 'metal': .42}.get(name, .75)
    b.inputs['Metallic'].default_value = {'paint': .35, 'chrome': 1, 'metal': .7}.get(name, 0)
    if name == 'paint' and 'Coat Weight' in b.inputs: b.inputs['Coat Weight'].default_value = 1
    if name == 'glass': b.inputs['Alpha'].default_value = .45
    return m

class Kit:
    """Collects bevelled primitives into one mesh with a colour per corner and a material per group."""
    def __init__(s): s.bm = bmesh.new(); s.col = s.bm.loops.layers.float_color.new('col'); s.groups = []
    def g(s, name):
        if name not in s.groups: s.groups.append(name)
        return s.groups.index(name)
    def _take(s, src, color, group, matrix=None):
        c = (*srgb(color), 1) if isinstance(color, str) else (*color, 1); gi = s.g(group); mp = {}
        for v in src.verts: mp[v] = s.bm.verts.new(matrix @ v.co if matrix else v.co)
        for f in src.faces:
            try: n = s.bm.faces.new([mp[v] for v in f.verts])
            except ValueError: continue
            n.material_index = gi; n.smooth = True
            for l in n.loops: l[s.col] = c
        src.free(); return s
    def box(s, x, u, o, w, h, d, color='#cccccc', group='matte', bevel=.008, seg=2, rot=None, taper=None):
        b = bmesh.new(); bmesh.ops.create_cube(b, size=1)
        for v in b.verts:
            k = taper if taper and v.co.z > 0 else 1
            v.co = Vector((v.co.x * w * k, v.co.y * d * k, v.co.z * h))
        r = min(bevel, w * .45, h * .45, d * .45)
        if r > .0008 and seg: bmesh.ops.bevel(b, geom=list(b.edges), offset=r, segments=seg, profile=.5, affect='EDGES', clamp_overlap=True)
        m = Matrix.Translation(G((x, u, o)))
        if rot: rx, ru, ro = rot; m = m @ Matrix.Rotation(ru, 4, 'Z') @ Matrix.Rotation(rx, 4, 'X') @ Matrix.Rotation(-ro, 4, 'Y')
        return s._take(b, color, group, m)
    def lathe(s, profile, axis='u', at=(0, 0, 0), seg=24, color='#cccccc', group='matte', closed=False, arc=None):
        b = bmesh.new(); rings = []
        n = seg if not arc else seg + 1
        for r, t in profile:
            ring = []
            for i in range(n):
                a = (arc[0] + (arc[1] - arc[0]) * i / seg) if arc else i / seg * 2 * PI; c, q = math.cos(a) * r, math.sin(a) * r
                p = {'u': (c, t, q), 'x': (t, c, q), 'o': (c, q, t)}[axis]; ring.append(b.verts.new(G((p[0] + at[0], p[1] + at[1], p[2] + at[2]))))
            rings.append(ring)
        if closed: rings.append(rings[0])
        for A, B in zip(rings, rings[1:]):
            for i in range(seg):
                j = (i + 1) % n
                try: b.faces.new((A[i], A[j], B[j], B[i]))
                except ValueError: pass
        bmesh.ops.remove_doubles(b, verts=b.verts, dist=1e-5); bmesh.ops.recalc_face_normals(b, faces=b.faces)
        return s._take(b, color, group)
    def tube(s, pts, r, color='#444444', group='matte', sides=6, closed=False, caps=True):
        b = bmesh.new(); P = [G(p) for p in pts]; n = len(P); rings = []; up = None
        for i, p in enumerate(P):
            a = P[(i - 1) % n] if closed or i else P[0]; c = P[(i + 1) % n] if closed or i < n - 1 else P[-1]
            t = (c - a).normalized() if (c - a).length > 1e-9 else Vector((0, 0, 1))
            if up is None: up = t.orthogonal().normalized()
            up = (up - t * up.dot(t)); up = up.normalized() if up.length > 1e-6 else t.orthogonal().normalized(); q = t.cross(up)
            rr = r(i / max(1, n - 1)) if callable(r) else r
            rings.append([b.verts.new(p + (up * math.cos(k / sides * 2 * PI + PI / sides) + q * math.sin(k / sides * 2 * PI + PI / sides)) * rr) for k in range(sides)])
        for i in range(n if closed else n - 1):
            A, B = rings[i], rings[(i + 1) % n]
            for k in range(sides): b.faces.new((A[k], A[(k + 1) % sides], B[(k + 1) % sides], B[k]))
        if caps and not closed: b.faces.new(rings[0][::-1]); b.faces.new(rings[-1])
        bmesh.ops.recalc_face_normals(b, faces=b.faces); return s._take(b, color, group)
    def blob(s, x, u, o, rx, ru, ro, color, group='matte', sub=2, rough=0, seed=1):
        b = bmesh.new(); bmesh.ops.create_icosphere(b, subdivisions=sub, radius=1); rnd = np.random.default_rng(seed)
        for v in b.verts:
            k = 1 + rough * (rnd.random() - .5) * 2; v.co = Vector((v.co.x * rx * k, v.co.y * ro * k, v.co.z * ru * k))
        return s._take(b, color, group, Matrix.Translation(G((x, u, o))))
    def leaves(s, x, u, o, r, n, size, colors, seed=1, squash=.8):
        """Small folded leaf cards around a centre, for potted plants."""
        rnd = np.random.default_rng(seed)
        for i in range(n):
            d = rnd.normal(size=3); d /= np.linalg.norm(d); d[1] = abs(d[1]) * 1.1 - .25; p = np.array([x, u, o]) + d * r * np.array([1, squash, 1]) * (.45 + .55 * rnd.random())
            t = np.cross(d, [0, 1, .2]); t /= max(1e-6, np.linalg.norm(t)); f = d + np.array([0, -.35, 0]); f /= np.linalg.norm(f); z = size * (.7 + .6 * rnd.random())
            b = bmesh.new(); q = [p - f * z * .5, p + t * z * .32 + np.array([0, z * .10, 0]), p + f * z * .6, p - t * z * .32 + np.array([0, z * .10, 0])]
            vs = [b.verts.new(G(a)) for a in q]; b.faces.new((vs[0], vs[1], vs[2])); b.faces.new((vs[0], vs[2], vs[3])); s._take(b, colors[i % len(colors)], 'matte')
        return s
    def cloth(s, x, u, o, w, h, color, wave=.03, seed=0, sleeves=False):
        b = bmesh.new(); n, m = 8, 6; g = []
        for j in range(m + 1):
            for i in range(n + 1):
                a, c = i / n - .5, j / m; wd = w * (1 + (.34 if sleeves and c < .34 else 0)); g.append(b.verts.new(G((x + a * wd, u - c * h, o + wave * math.sin(i * 1.7 + seed) * c))))
        for side in (1, -1):
            for j in range(m):
                for i in range(n):
                    q = [g[j * (n + 1) + i], g[j * (n + 1) + i + 1], g[(j + 1) * (n + 1) + i + 1], g[(j + 1) * (n + 1) + i]]
                    if side == -1: q = [b.verts.new(v.co + Vector((0, .006, 0))) for v in q][::-1]
                    b.faces.new(q)
        return s._take(b, color, 'matte')
    def object(s, name, sharp=38):
        for e in s.bm.edges:
            if len(e.link_faces) == 2 and (e.link_faces[0].material_index != e.link_faces[1].material_index or e.calc_face_angle(0) > math.radians(sharp)): e.smooth = False
        me = bpy.data.meshes.new(name); s.bm.to_mesh(me); s.bm.free()
        for g in s.groups: me.materials.append(material(g))
        ob = bpy.data.objects.new(name, me); bpy.context.scene.collection.objects.link(ob)
        w = ob.modifiers.new('wn', 'WEIGHTED_NORMAL'); w.keep_sharp = True; w.weight = 60
        return ob

def reset():
    for o in list(bpy.data.objects): bpy.data.objects.remove(o, do_unlink=True)
    for coll in (bpy.data.meshes, bpy.data.materials, bpy.data.lights, bpy.data.cameras, bpy.data.curves):
        for d in list(coll): coll.remove(d)
    sc = bpy.context.scene; sc.render.engine = 'CYCLES'; sc.cycles.device = 'CPU'; sc.view_settings.view_transform = 'AgX'; return sc

def bake_ao(ob, helpers=(), distance=.7, samples=48):
    sc = bpy.context.scene; sc.cycles.samples = samples; sc.cycles.use_denoising = False
    if not sc.world: sc.world = bpy.data.worlds.new('World')
    sc.world.light_settings.distance = distance
    keep = {o: o.hide_render for o in bpy.data.objects}
    for o in bpy.data.objects: o.hide_render = not (o is ob or o in helpers)
    a = ob.data.color_attributes.get('ao') or ob.data.color_attributes.new('ao', 'FLOAT_COLOR', 'CORNER'); ob.data.color_attributes.active_color = a
    bpy.ops.object.select_all(action='DESELECT'); ob.select_set(True); bpy.context.view_layer.objects.active = ob
    bpy.ops.object.bake(type='AO', target='VERTEX_COLORS')
    for o, h in keep.items(): o.hide_render = h

def export(ob, name, floor=.30):
    """Positions, normals, colour x occlusion and triangles per material group, in game axes."""
    dg = bpy.context.evaluated_depsgraph_get(); ev = ob.evaluated_get(dg); me = ev.to_mesh(); me.calc_loop_triangles(); n = len(me.loops)
    co = np.empty(len(me.vertices) * 3, np.float32); me.vertices.foreach_get('co', co); co = co.reshape(-1, 3)
    vi = np.empty(n, np.int32); me.loops.foreach_get('vertex_index', vi)
    nr = np.empty(n * 3, np.float32); me.corner_normals.foreach_get('vector', nr); nr = nr.reshape(-1, 3)
    def attr(k):
        a = me.color_attributes.get(k)
        if not a or a.domain != 'CORNER': return np.ones((n, 3), np.float32)
        q = np.empty(n * 4, np.float32); a.data.foreach_get('color', q); return q.reshape(-1, 4)[:, :3]
    ao = attr('ao'); col = attr('col') * (floor + (1 - floor) * np.clip(ao, 0, 1) ** 1.15)
    leaf = [i for i, m in enumerate(me.materials) if m.name.split('.')[0] == 'leaf']
    if leaf:  # leaf cards carry picture positions, and take their light from the whole crown
        pi = np.empty(n, np.int32); mi = np.empty(len(me.polygons), np.int32); me.polygons.foreach_get('material_index', mi); ls = np.empty(len(me.polygons), np.int32); lt = ls.copy(); me.polygons.foreach_get('loop_start', ls); me.polygons.foreach_get('loop_total', lt); pi = np.repeat(mi, lt)
        q = np.isin(pi, leaf); col[q] = attr('col')[q]; cx, cu, co_ = ob['centre']; N = co[vi][q] - np.array([cx, -co_, cu - .8]); nr[q] = N / np.maximum(1e-6, np.linalg.norm(N, axis=1))[:, None]
    t = len(me.loop_triangles); tl = np.empty(t * 3, np.int32); me.loop_triangles.foreach_get('loops', tl); tm = np.empty(t, np.int32); me.loop_triangles.foreach_get('material_index', tm)
    M = np.array(ob.matrix_world, np.float32); co = co @ M[:3, :3].T + M[:3, 3]; nr = nr @ M[:3, :3].T
    flip = lambda a: np.stack([a[:, 0], a[:, 2], -a[:, 1]], 1)
    np.savez_compressed(os.path.join(W, name + '.npz'), pos=flip(co)[vi], nor=flip(nr), col=col, tri=tl.reshape(-1, 3), grp=tm, names=np.array([m.name for m in me.materials]))
    print(name, 'tris', t, {m.name: int((tm == i).sum()) for i, m in enumerate(me.materials)}); ev.to_mesh_clear()
