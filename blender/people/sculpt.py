# Signed-distance sculpting in numpy: soft clay that Blender then smooths, thins out and shades. x right, y up, z forward, metres.
import numpy as np, math
PI = math.pi
def sm(a, b, v): t = np.clip((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)
def gs(v, c, s): return np.exp(-((v - c) / s) ** 2)
def smin(a, b, k): h = np.maximum(k - np.abs(a - b), 0) / k; return np.minimum(a, b) - h * h * k * .25
def smax(a, b, k): return -smin(-a, -b, k)
class F:
    """Points to measure at, plus helpers for primitives. All distances are approximate but smooth."""
    def __init__(s, x, y, z): s.x, s.y, s.z = x, y, z
    def sph(s, c, r): return np.sqrt((s.x - c[0]) ** 2 + (s.y - c[1]) ** 2 + (s.z - c[2]) ** 2) - r
    def ell(s, c, r):
        a, b, d = (s.x - c[0]) / r[0], (s.y - c[1]) / r[1], (s.z - c[2]) / r[2]; k = np.sqrt(a * a + b * b + d * d); g = np.sqrt((a / r[0]) ** 2 + (b / r[1]) ** 2 + (d / r[2]) ** 2); return k * (k - 1) / np.maximum(g, 1e-6)
    def cap(s, a, b, ra, rb=None):
        rb = ra if rb is None else rb; ax, ay, az = a; dx, dy, dz = b[0] - ax, b[1] - ay, b[2] - az; L = dx * dx + dy * dy + dz * dz + 1e-12
        t = np.clip(((s.x - ax) * dx + (s.y - ay) * dy + (s.z - az) * dz) / L, 0, 1); return np.sqrt((s.x - ax - dx * t) ** 2 + (s.y - ay - dy * t) ** 2 + (s.z - az - dz * t) ** 2) - (ra + (rb - ra) * t)
    def chain(s, P, R, k=0):
        d = None
        for (a, b, ra, rb) in zip(P, P[1:], R, R[1:]): q = s.cap(a, b, ra, rb); d = q if d is None else (smin(d, q, k) if k else np.minimum(d, q))
        return d
    def box(s, c, h, r=.01, rot=None):
        p = np.stack([s.x - c[0], s.y - c[1], s.z - c[2]]);
        if rot is not None: p = np.tensordot(euler(rot).T, p, 1)
        q = np.abs(p) - (np.array(h).reshape(3, *([1] * (p.ndim - 1))) - r); return np.sqrt((np.maximum(q, 0) ** 2).sum(0)) + np.minimum(q.max(0), 0) - r
    def mir(s): return F(np.abs(s.x), s.y, s.z)
def euler(r):
    cx, sx, cy, sy, cz, sz = math.cos(r[0]), math.sin(r[0]), math.cos(r[1]), math.sin(r[1]), math.cos(r[2]), math.sin(r[2])
    return np.array([[1, 0, 0], [0, cx, -sx], [0, sx, cx]]) @ np.array([[cy, 0, sy], [0, 1, 0], [-sy, 0, cy]]) @ np.array([[cz, -sz, 0], [sz, cz, 0], [0, 0, 1]])
def nets(fn, lo, hi, h):
    """Surface nets: one point per crossed cell, one quad per crossed edge. Evaluates in slabs to keep memory low."""
    lo, hi = np.array(lo, float), np.array(hi, float); n = np.ceil((hi - lo) / h).astype(int) + 1; X, Y, Z = (np.arange(n[i], dtype=np.float32) * h + lo[i] for i in range(3)); D = np.empty(n, np.float32)
    for a in range(0, n[0], 24): D[a:a + 24] = fn(F(*np.meshgrid(X[a:a + 24], Y, Z, indexing='ij')))
    S = D < 0; c = np.zeros(n - 1, np.int8)
    for i in (0, 1):
        for j in (0, 1):
            for k in (0, 1): c += S[i:n[0] - 1 + i, j:n[1] - 1 + j, k:n[2] - 1 + k]
    cell = (c > 0) & (c < 8); ix = np.argwhere(cell); idx = np.full(cell.shape, -1, np.int64); idx[cell] = np.arange(len(ix)); acc = np.zeros((len(ix), 3)); cnt = np.zeros(len(ix)); C = [(0, 0, 0), (1, 0, 0), (0, 1, 0), (1, 1, 0), (0, 0, 1), (1, 0, 1), (0, 1, 1), (1, 1, 1)]
    for a, b in ((0, 1), (2, 3), (4, 5), (6, 7), (0, 2), (1, 3), (4, 6), (5, 7), (0, 4), (1, 5), (2, 6), (3, 7)):
        A, B = np.array(C[a]), np.array(C[b]); da = D[tuple((ix + A).T)]; db = D[tuple((ix + B).T)]; m = (da < 0) != (db < 0); t = np.where(m, da / np.where(m, da - db, 1), 0); acc += m[:, None] * (A + (B - A) * t[:, None]); cnt += m
    V = (ix + acc / cnt[:, None]) * h + lo; Q = []
    for ax in range(3):
        u, v = (ax + 1) % 3, (ax + 2) % 3; e = np.eye(3, dtype=int); s0 = S[tuple(slice(0, n[i] - (i == ax)) for i in range(3))]; s1 = S[tuple(slice(1 if i == ax else 0, n[i]) for i in range(3))]; m = np.argwhere(s0 != s1); m = m[(m[:, u] > 0) & (m[:, v] > 0) & (m[:, u] < n[u] - 1) & (m[:, v] < n[v] - 1)]; w = s0[tuple(m.T)]
        q = np.stack([idx[tuple((m - e[u] * i - e[v] * j).T)] for i, j in ((0, 0), (1, 0), (1, 1), (0, 1))], 1); q[~w] = q[~w][:, ::-1]; Q.append(q)
    return V, np.concatenate(Q)
def normals(V, Q):
    N = np.zeros_like(V); a, b, c, d = (V[Q[:, i]] for i in range(4)); n = np.cross(c - a, d - b)
    for i in range(4): np.add.at(N, Q[:, i], n)
    return N / np.maximum(1e-12, np.linalg.norm(N, axis=1))[:, None]
def noise(x, y, z, seed=0):
    """Cheap smooth 3-D noise in -1..1."""
    r = np.random.default_rng(seed); s = 0
    for i in range(5): a = r.normal(size=3); a /= np.linalg.norm(a); f = 1 + .55 * i; s = s + np.sin((x * a[0] + y * a[1] + z * a[2]) * f * 6.283 + r.random() * 6.28 + 1.2 * np.sin((x * a[2] + y * a[0] - z * a[1]) * f * 4.1 + r.random() * 6)) / f ** .8
    return s / 2.4
