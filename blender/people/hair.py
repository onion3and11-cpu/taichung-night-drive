from head import *
# Hair is a close shell plus tapered locks that run along the head and then fall. n = position on the unit head.
def unit(p): return p.x / .0785, np.where(p.y > 0, p.y / .119, p.y / .127), np.where(p.z > 0, p.z / .093, p.z / .106)
def hairline(x, z, front=.52, side=.12, nape=-.52, peak=0): f = sm(.05, .55, z); b = sm(.08, -.72, z); return front * f + nape * b + side * np.maximum(0, 1 - f - b) + peak * gs(x, 0, .25) * f
def cap_(y, l, t, soft=.16): soft = soft * 1.0 if soft < .1 else .26; return -.011 + (t + .011) * sm(l - soft * .45, l + soft, y)
THICK = {}; Q_ = {'n': 1., 'w': 1., 's': 1.}   # share of locks, their width and their rows; lowered for the distant version
def shell(thick, lo=(-.11, -.16, -.15), hi=(.11, .17, .13), h=.0032, shade=.55, lump=.0):
    THICK['f'] = thick
    def f(p): n = unit(p); return skull(p) - thick(*n) - lump * noise(p.x * 38, p.y * 30, p.z * 38, 9)
    V, Q = nets(f, lo, hi, h); return V, Q, 0, .12, np.repeat((shade + .25 * sm(-.05, .12, V[:, 1]))[:, None], 3, 1)
def near(P):
    p = F(*P.T); e = 1e-3; d = skull(p); g = np.stack([skull(F(p.x + e, p.y, p.z)) - d, skull(F(p.x, p.y + e, p.z)) - d, skull(F(p.x, p.y, p.z + e)) - d], 1); return d, g / np.maximum(1e-9, np.linalg.norm(g, axis=1))[:, None]
def seeds(n, keep, seed=1):
    """Evenly spread roots on the head where keep(x, y, z) says so."""
    m = max(n * 5, 900); i = np.arange(m) + .5; y = 1 - 2 * i / m; a = i * 2.39996; r = np.sqrt(1 - y * y); D = np.stack([np.cos(a) * r, y, np.sin(a) * r], 1); P = D * .10 + np.array([0, .01, -.005])
    for _ in range(12): d, g = near(P); P = P - g * d[:, None]
    m = keep(*unit(F(*P.T))); P = P[m]; return P[np.random.default_rng(seed).permutation(len(P))[:n]] if len(P) else P
def lock(P, w, thick=.5, shade=1.0, seg=None):
    """A tapered three-sided strand lying on its path; the ridge catches the light."""
    P = np.asarray(P); n = len(P); T = np.gradient(P, axis=0); T /= np.maximum(1e-9, np.linalg.norm(T, axis=1))[:, None]; _, g = near(P); N = g - (g * T).sum(1)[:, None] * T; N /= np.maximum(1e-9, np.linalg.norm(N, axis=1))[:, None]; S = np.cross(T, N); t = np.linspace(0, 1, n); W = w * (np.sin(np.clip(t * .87 + .12, 0, 1) * PI) ** .55 * (1 - .18 * t) + .02); V = np.empty((n * 3, 3)); V[0::3] = P - S * W[:, None]; V[1::3] = P + N * (W * thick)[:, None]; V[2::3] = P + S * W[:, None]
    Q = np.array([(i * 3 + k, i * 3 + k + 1, i * 3 + k + 4, i * 3 + k + 3) for i in range(n - 1) for k in (0, 1)]); c = np.repeat((shade * (.66 + .40 * np.sin(np.clip(t * 1.1 + .1, 0, 1) * PI)))[:, None], 3, 1); c[:, 0] *= .72; c[:, 2] *= .80; return V, Q, np.repeat(c.reshape(-1, 1), 3, 1)
def grow(root, flow, length, lift, steps=8, drop=0, wave=0, freq=0, ph=0, thick=None, fall=-9):
    """Follow a flow direction over the head at a given height above it; past the head the lock hangs freely."""
    p = root.copy(); out = []; ds = length / steps; v = None
    for i in range(steps + 1):
        t = i / steps; d, g = near(p[None]); g = g[0]; h = lift(t) + (max(0, float(thick(*unit(F(*p[None].T)))[0])) if thick else 0); inside = p[1] > fall or d[0] < h
        if inside: p = p - g * (d[0] - h)
        out.append(p + (np.array([math.cos(ph), 0, math.sin(ph)]) * wave * t * math.sin(t * freq + ph) if wave else 0)); f = np.array(flow(p, t), float); f = f / max(1e-9, np.linalg.norm(f)); f = f + np.array([0, -drop * t, 0])
        if inside: f = f - g * (f @ g) * (1 if p[1] > fall else (1 if f @ g < 0 else .2))
        else: f = np.array([-p[0] * 1.2, -1, -(p[2] + .02) * .6])
        v = f if v is None else v * .35 + f * .65; p = p + v / max(1e-9, np.linalg.norm(v)) * ds
    return np.array(out)
def build(parts):
    V, Q, C, n = [], [], [], 0
    for v, q, c in parts: V.append(v); Q.append(q + n); C.append(c); n += len(v)
    return np.concatenate(V), np.concatenate(Q), 0, .32, np.concatenate(C)
def locks(n, keep, flow, length, lift, width, seed=1, steps=5, jitter=.25, keepoff=True, **kw):
    r = np.random.default_rng(seed); out = []; n = int(n * Q_['n']); width = width * Q_['w']; steps = max(3, int(steps * Q_['s']))
    for p in seeds(n, keep, seed):
        a = r.normal(size=3) * jitter; L = (length(p) if callable(length) else length) * (.8 + .4 * r.random()); o = r.random() * .0035; k = dict(kw)
        if kw.get('wave'): k['ph'] = r.random() * 6.28
        G_ = grow(p, lambda q, t: np.array(flow(q, t)) + a, L, lambda t: lift(t) + o, steps, thick=THICK['f'], **k)
        if (keepoff and ((np.abs(G_[:, 0]) < .050) & (G_[:, 1] < .045) & (G_[:, 1] > -.13) & (G_[:, 2] > .045)).any()): continue
        out.append(lock(G_, width * (.75 + .5 * r.random()), .55, .82 + .3 * r.random()))
    return build(out)
CROWN = np.array([.012, .118, -.045])
def away(c=CROWN): return lambda p, t: p - c
def style(kind):
    A = lambda *a, **k: (lambda x, y, z: y > hairline(x, z, *a, **k))
    if kind == 'crop': return [shell(lambda x, y, z: cap_(y, hairline(x, z, .60, .06, -.42), .010 + .010 * sm(.35, 1, y), .12)), locks(190, A(.52, .14, -.34), lambda p, t: (p - CROWN) + np.array([0, .02, .10 * sm(.05, .11, p[1])]), lambda p: .036 + .018 * sm(.05, .11, p[1]), lambda t: -.004 + .0075 * math.sin(min(1, t * 1.15) * PI), .0088, 2)]
    if kind == 'part': S = -.028; return [shell(lambda x, y, z: cap_(y, hairline(x - .18, z, .56, .02, -.5), .011 + .011 * sm(.4, .95, y) - .006 * gs(x, -.36, .06) * sm(-.4, .4, z) * sm(.5, .8, y), .13)), locks(180, A(.52, .10, -.36), lambda p, t: ((1.0 if p[0] > S else -1.0) * (.9 if p[1] > .05 else .25), .15 - 1.1 * sm(.09, .02, p[1]), (.35 if p[2] > .02 else -.35)), lambda p: .055 + .025 * sm(.06, .11, p[1]), lambda t: -.004 + .0085 * math.sin(min(1, t * 1.1) * PI), .0100, 3)]
    if kind == 'fade': return [shell(lambda x, y, z: cap_(y, hairline(x, z, .60, .0, -.45), .0030 + .013 * sm(.50, .68, y), .05), shade=.48), locks(105, A(.66, .52, .46), lambda p, t: (p[0] * 2, .35, .75 + p[2]), .036, lambda t: -.003 + .012 * t, .0085, 4, jitter=.30)]
    if kind == 'buzz': return [shell(lambda x, y, z: cap_(y, hairline(x, z, .62, .04, -.45), .0038, .08), shade=.62)]
    if kind == 'bald': return [shell(lambda x, y, z: np.where((z > .32) | (y > .66), -.02, cap_(y, hairline(x, z, .9, .0, -.45), .008 * sm(.66, .42, y), .1)), shade=.6), locks(70, lambda x, y, z: (y > hairline(x, z, .9, .08, -.36)) & (y < .54) & (z < .2), lambda p, t: (p[0] * .6, -.8, -.9), .034, lambda t: -.002 + .005 * math.sin(t * PI), .0072, 5)]
    if kind == 'comb': return [shell(lambda x, y, z: cap_(y, hairline(x, z, .66, .02, -.46), .009 + .008 * sm(.5, 1, y), .14)), locks(135, A(.62, .10, -.34), lambda p, t: (p[0] * .5, .30 * sm(.02, .08, p[2]) - .5 * sm(.02, -.08, p[2]), -1), lambda p: .070, lambda t: -.003 + .0055 * math.sin(min(1, t * 1.3) * PI), .0082, 6, jitter=.10)]
    if kind in ('bob', 'bangs', 'long', 'wave'):
        end = {'bob': -.115, 'bangs': -.105, 'long': -.27, 'wave': -.25}[kind]; w = kind == 'wave'; S = {'bob': .012, 'bangs': 0, 'long': -.012, 'wave': .018}[kind]
        sh = shell(lambda x, y, z: cap_(y, hairline(x, z, .60, -.30, -.95), .015 + .010 * sm(.2, .9, y), .14))
        side = locks(165 if end > -.2 else 170, lambda x, y, z: (y > hairline(x, z, .58, .10, -.35)) , lambda p, t: ((1. if p[0] > S else -1.) * sm(.03, .10, p[1]), -.15 - 1.6 * sm(.11, .05, p[1]), (.10 if p[2] > .0 else -.55) * sm(.02, .08, p[1]) - .9 * sm(.02, .06, p[2]) * sm(.085, .05, p[1])), lambda p: max(.06, (p[1] - end) * 1.05 + .035 * sm(.04, .11, p[1])), lambda t: -.003 + .006 * math.sin(min(1, t * 1.4) * PI) + (.007 * t if w else 0), .0138, 7, steps=6 if end > -.2 else 8, jitter=.07, drop=.6, fall=-.035, wave=.016 if w else (.004 if kind == 'long' else 0), freq=11 if w else 5)
        out = [sh, side]
        if kind == 'bangs': out.append(locks(46, lambda x, y, z: (y > .60) & (y < .88) & (z > .30) & (np.abs(x) < .74), lambda p, t: (p[0] * .5, -.75, .8), lambda p: max(.03, p[1] - .030) * 1.25, lambda t: -.001 + .008 * math.sin(t * PI * .8), .0100, 8, steps=7, jitter=.05, drop=.8, keepoff=False))
        return out
    if kind in ('pony', 'bun'):
        tie = np.array([0, .060, -.112]) if kind == 'pony' else np.array([0, .098, -.080]); out = [shell(lambda x, y, z: cap_(y, hairline(x, z, .60, .05, -.44), .0085 + .006 * sm(.3, 1, y), .12)), locks(130, A(.56, .08, -.38), lambda p, t: tie - p, lambda p: float(np.linalg.norm(p - tie)) * 1.12, lambda t: -.002 + .0045 * math.sin(t * PI), .0076, 9, jitter=.004)]
        r = np.random.default_rng(3)
        if kind == 'pony':
            L = []
            for i in range(int(34 * Q_['n'])): a = r.random() * 6.28; q = .017 * math.sqrt(r.random()); o = np.array([math.cos(a) * q, math.sin(a) * q * .8, 0]); s = 1 + 1.1 * r.random(); L.append(lock(smooth([tie + o * .4, tie + o * 1.2 + [0, .012, -.030], tie + o * 1.6 * s + [0, -.030, -.068], tie + o * 1.5 * s + [0, -.110, -.072], tie + o * 1.0 + [o[0] * .6, -.190 - .03 * r.random(), -.052]], max(4, int(9 * Q_['s']))), .0100 * Q_['w'], .6, .8 + .35 * r.random()))
            out.append(build(L)); v, q = tube([tie + [math.cos(t) * .0145, math.sin(t) * .0145, -.004] for t in np.linspace(0, 2 * PI, 13)], .0050, 5, ends=False); out.append((v, q, 2, .1, np.ones((len(v), 3))))
        else:
            L = []
            for i in range(int(40 * Q_['n'])): a = i / int(40 * Q_['n']) * 6.28 * 3.1; b = r.random() * 3.14; c = tie + [0, .012, -.006]; L.append(lock([c + np.array([math.cos(a + t * 2.4) * math.sin(b + t * .4), math.cos(b + t * .4) * .9, math.sin(a + t * 2.4) * math.sin(b + t * .4)]) * (.034 + .004 * r.random()) for t in np.linspace(0, 1, max(4, int(7 * Q_['s'])))], .0085 * Q_['w'], .6, .78 + .35 * r.random()))
            v, q = ballmesh(tie + [0, .012, -.006], .033, 14, 9); out += [(v, q, 0, .1, np.full((len(v), 3), .5)), build(L)]; v, q = tube([tie + [math.cos(t) * .026, -.012, math.sin(t) * .026 - .004] for t in np.linspace(0, 2 * PI, 15)], .0055, 5, ends=False); out.append((v, q, 2, .1, np.ones((len(v), 3))))
        return out
    if kind == 'perm':
        r = np.random.default_rng(5); L = []
        for p in seeds(int(200 * Q_['n']), A(.44, -.05, -.45), 1):
            _, g = near(p[None]); g = g[0]; a = np.cross(g, [.2, 1, .1]); a /= np.linalg.norm(a); b = np.cross(g, a); R = .0070 + .0040 * r.random(); h = .012 + .012 * r.random() + .008 * sm(.04, .1, p[1]); s = r.random() * 6.28; w = 1 if r.random() < .5 else -1; L.append(lock([p + g * (h + .010 * math.sin(t * 5)) + (a * math.cos(s + w * t * 7.2) + b * math.sin(s + w * t * 7.2)) * R * (1 - .35 * t) for t in np.linspace(0, 1, max(5, int(8 * Q_['s'])))], .0062 * Q_['w'], .7, .75 + .4 * r.random()))
        return [shell(lambda x, y, z: cap_(y, hairline(x, z, .52, -.12, -.55), .016 + .008 * sm(.2, .9, y), .13), lump=.004, shade=.45), build(L)]
def smooth(P, n):
    P = np.array(P, float); m = len(P) - 1; Q = np.vstack([2 * P[0] - P[1], P, 2 * P[-1] - P[-2]]); out = []
    for t in np.linspace(0, m, n): i = min(m - 1, int(t)); f = t - i; a, b, c, e = Q[i:i + 4]; out.append(.5 * ((2 * b) + (c - a) * f + (2 * a - 5 * b + 4 * c - e) * f * f + (3 * b - a - 3 * c + e) * f ** 3))
    return np.array(out)
STYLES = ('crop', 'part', 'fade', 'buzz', 'bald', 'comb', 'bob', 'bangs', 'long', 'wave', 'pony', 'bun', 'perm')
