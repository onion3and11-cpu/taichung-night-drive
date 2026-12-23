# Batch 5: people. The clay comes from the scripts in the folder "people"; Blender smooths it, thins it out, keeps the fine
# surface direction from the dense version, bakes contact shading and writes every part in a near and a far version.
import sys, importlib
from mathutils import kdtree
sys.path.insert(0, os.path.join(W, 'people'))
BUDGET = {'face': 4300, 'hair': 1100, 'top': 2700, 'hips': 1700, 'wear': 1500, 'hat': 1300, 'extra': 900, 'shoe': 900, 'hand': 640}; FAR = {'face': 540, 'hair': 260, 'top': 330, 'hips': 200, 'wear': 220, 'hat': 340, 'extra': 160, 'shoe': 90, 'hand': 70}
def part_object(name, pieces, budget, far=False):
    """Joins the pieces of one part. Dense pieces share the triangle budget by area; thin ribbons keep their own."""
    from sculpt import normals
    keep = lambda q: abs(q[3] - .32) < 1e-6; size = lambda q: float(np.prod(np.sort(np.ptp(q[0], axis=0))[1:])); pieces = [q for q in pieces if not far or keep(q) or size(q) > (.00012 if name.startswith('face') else .0009)]; dense = [q for q in pieces if len(q[1]) > 420 and not keep(q)]; small = [q for q in pieces if len(q[1]) <= 420 or keep(q)]; used = sum(len(q[1]) * (2 if len(q[1]) < 90 else .8 if not far else .3) for q in small if not keep(q)); area = []
    for V, Q, *_ in dense: a, b, c, d = (V[Q[:, i]] for i in range(4)); area.append(float(np.linalg.norm(np.cross(c - a, d - b), axis=1).sum() / 2) ** .8)
    left = max(budget * .55, budget - used * (.6 if not far else .3)); out = []
    for q in small + dense:
        V, Q, zone, gloss, C = q; N = normals(V, Q); is_dense = any(q is x for x in dense); me = bpy.data.meshes.new('p'); F_ = [tuple(int(i) for i in dict.fromkeys(f)) for f in Q]; me.from_pydata([tuple(G(v)) for v in V], [], [f for f in F_ if len(f) > 2]); a = me.color_attributes.new('shade', 'FLOAT_COLOR', 'POINT'); a.data.foreach_set('color', np.c_[np.asarray(C, np.float32) * np.ones((len(V), 3), np.float32), np.ones(len(V), np.float32)].astype(np.float32).ravel()); me.update()
        ob = bpy.data.objects.new('p', me); bpy.context.scene.collection.objects.link(ob); hi = None
        thin = name.split('_')[0] in ('wear', 'hat', 'extra', 'shoe')
        if is_dense or not keep(q) and len(Q) > (40 if far else 90):
            if is_dense: s = ob.modifiers.new('s', 'SMOOTH'); s.factor = .5; s.iterations = 2 if name.startswith('face') else 1 if thin else 3
            goal = left * area[[x is q for x in dense].index(True)] / sum(area) if is_dense else len(Q) * 2 * (.16 if far else .42); t = ob.modifiers.new('t', 'TRIANGULATE'); d = ob.modifiers.new('d', 'DECIMATE'); d.ratio = min(1., goal / (len(Q) * 2)); d.use_symmetry = False
        ev = ob.evaluated_get(bpy.context.evaluated_depsgraph_get()); lo = bpy.data.meshes.new_from_object(ev); n = len(lo.vertices); co = np.empty(n * 3, np.float32); lo.vertices.foreach_get('co', co); co = co.reshape(-1, 3); sh = np.empty(n * 4, np.float32); at = lo.color_attributes['shade']; at.data.foreach_get('color', sh); sh = sh.reshape(-1, 4)[:, :3]; lo.calc_loop_triangles(); m = len(lo.loop_triangles); T = np.empty(m * 3, np.int32); lo.loop_triangles.foreach_get('vertices', T); T = T.reshape(-1, 3)
        game = np.stack([co[:, 0], co[:, 2], -co[:, 1]], 1)
        if is_dense:
            kd = kdtree.KDTree(len(V)); [kd.insert(v, i) for i, v in enumerate(V)]; kd.balance(); nr = np.array([sum((np.array(N[i]) / (e + 1e-4) for _, i, e in kd.find_n(p, 4)), np.zeros(3)) for p in game]); nr /= np.maximum(1e-9, np.linalg.norm(nr, axis=1))[:, None]
        else: nr = None
        out.append((game, T, nr, sh, zone, gloss)); bpy.data.objects.remove(ob, do_unlink=True)
    P = np.concatenate([o[0] for o in out]); base = np.cumsum([0] + [len(o[0]) for o in out]); T = np.concatenate([o[1] + b for o, b in zip(out, base)]); me = bpy.data.meshes.new(name); me.from_pydata([tuple(G(v)) for v in P], [], [tuple(int(i) for i in t) for t in T]); me.update(); ob = bpy.data.objects.new(name, me); bpy.context.scene.collection.objects.link(ob); return ob, out, P, T
def make_part(name, pieces, far, dist, samples):
    pieces = [q for q in pieces if q and len(q[1])]; kind = name.split('_')[0]; ob, out, P, T = part_object(name, pieces, (FAR if far else BUDGET)[kind] * (2.4 if far and 'tank' in name else 1), far); me = ob.data
    bake_ao(ob, (), dist, samples); n = len(me.loops); ao = np.empty(n * 4, np.float32); me.color_attributes['ao'].data.foreach_get('color', ao); ao = ao.reshape(-1, 4)[:, 0]; vi = np.empty(n, np.int32); me.loops.foreach_get('vertex_index', vi)
    # Average the shading at every point, so neighbouring triangles agree.
    s = np.bincount(vi, ao, len(P)); c = np.bincount(vi, minlength=len(P)); aov = (s / np.maximum(1, c))
    fn = np.cross(P[T[:, 1]] - P[T[:, 0]], P[T[:, 2]] - P[T[:, 0]]); nv = np.zeros_like(P); [np.add.at(nv, T[:, i], fn) for i in range(3)]; nv /= np.maximum(1e-12, np.linalg.norm(nv, axis=1))[:, None]; at = 0; col = np.empty_like(P); zo = np.empty(len(P), np.float32)
    for g, t, nr, sh, zone, gloss in out:
        m = len(g)
        if nr is not None: q = nr; w = (q * nv[at:at + m]).sum(1); nv[at:at + m] = np.where((w > .25)[:, None], q, nv[at:at + m])
        col[at:at + m] = np.clip(sh, 0, 4); zo[at:at + m] = zone + min(.98, gloss) * .5; at += m
    k = .42 if kind in ('face', 'hand') else .30; col = col * (k + (1 - k) * np.clip(aov, 0, 1) ** 1.1)[:, None]
    np.savez_compressed(os.path.join(W, 'people', name + ('_far' if far else '') + '.npz'), pos=P.astype(np.float32), nor=nv.astype(np.float32), col=col.astype(np.float32), zone=zo, tri=T.astype(np.int32)); print('ok', name, 'far' if far else '', len(T), round(time.time() - t0, 1)); bpy.data.objects.remove(ob, do_unlink=True)
def _p(): pass
def build_people(make, ONLY):
    import sculpt, head, hair, body; J = importlib.import_module('all').J; want = {'heads': ('face_',), 'hair': ('hair_',), 'clothes': ('top_', 'hips_', 'wear_'), 'gear': ('hat_', 'extra_', 'shoe_', 'hand_')}; D = {'face': .05, 'hair': .03, 'top': .12, 'hips': .10, 'wear': .10, 'hat': .05, 'extra': .03, 'shoe': .05, 'hand': .025}
    for name, f in J.items():
        if not any(name.startswith(p) for k, v in want.items() if k in ONLY for p in v): continue
        try:
            for far in (False, True):
                hair.Q_.update(dict(n=.34, w=2.1, s=.6) if far else dict(n=1., w=1., s=1.)); P = f() if far is False or name.startswith('hair') else P; make_part(name, P, far, D[name.split('_')[0]], 16 if far or QUICK else 40)
        except Exception: print('FAILED', name); traceback.print_exc()
    if 'limbs' in ONLY: L = body.limbs(); np.savez_compressed(os.path.join(W, 'people', 'limbs.npz'), **{k + '_' + q: v[i] for k, v in L.items() for i, q in enumerate(('skin', 'cloth'))}); print('ok limbs')
    import zipfile, glob
    with zipfile.ZipFile(os.path.join(W, 'people.zip'), 'w', zipfile.ZIP_STORED) as z:
        for f in sorted(glob.glob(os.path.join(W, 'people', '*.npz'))): z.write(f, os.path.basename(f))
