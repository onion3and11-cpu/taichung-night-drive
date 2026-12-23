from hair import *
# Torso, clothes, hands, shoes, hats and carried things. Origin of a torso is the hip joint; the collar is near y .59.
RINGS = {'m': [(-.075, .326, .218, 0), (-.02, .322, .214, 0), (.05, .304, .200, .001), (.12, .290, .192, .001), (.18, .290, .194, .003), (.27, .312, .212, .006), (.35, .338, .228, .008), (.42, .352, .222, .004), (.475, .340, .198, -.004), (.52, .290, .165, -.012), (.555, .200, .138, -.017), (.60, .136, .122, -.022), (.66, .118, .112, -.024)],
 'f': [(-.075, .338, .228, 0), (-.02, .330, .216, 0), (.05, .294, .192, 0), (.12, .252, .170, 0), (.17, .240, .164, .002), (.25, .260, .182, .007), (.33, .288, .214, .014), (.385, .296, .212, .013), (.45, .294, .182, .001), (.50, .268, .158, -.009), (.54, .204, .138, -.015), (.60, .118, .108, -.021), (.66, .100, .098, -.024)]}
def ring(sex, y):
    R = np.array(RINGS[sex]); T = np.linspace(R[0, 0], R[-1, 0], 90); S = np.stack([np.interp(T, R[:, 0], R[:, i]) for i in (1, 2, 3)], 1); k = np.array([1, 4, 6, 4, 1]) / 16
    for _ in range(3): S = np.stack([np.convolve(np.pad(S[:, i], 2, 'edge'), k, 'valid') for i in range(3)], 1)
    return [np.interp(y, T, S[:, i]) for i in range(3)]
def torso(p, sex, muscle=1.0):
    w, d, z = ring(sex, p.y); a, b = w / 2, d / 2; e = 2.3; k = ((np.abs(p.x) / a) ** e + (np.abs(p.z - z) / b) ** e) ** (1 / e); D = (k - 1) * np.minimum(a, b) * .92; q = p.mir(); m = sex == 'm'
    D = smin(D, q.ell((.142 if m else .128, .497, -.006), (.066 if m else .052, .060 if m else .050, .062 if m else .050)), .045)
    D = smin(D, q.cap((.034, .572, -.030), (.128 if m else .110, .522, -.012), .022 if m else .015, .030 if m else .022), .034)
    if m: D = smin(D, q.ell((.072, .405, .078), (.066, .050, .030)), .035); D = D + muscle * (.0035 * gs(p.x, 0, .012) * sm(.0, .08, p.z) * gs(p.y, .38, .09)); D = smin(D, q.ell((.115, .33, -.05), (.045, .11, .05)), .05)
    else: D = smin(D, q.ell((.062, .372, .083), (.054, .052, .040)), .030)
    return D + .004 * gs(p.x, 0, .014) * sm(.0, -.06, p.z) * gs(p.y, .30, .18)
def folds(p, amt=1.0, seed=1, hem=-.03):
    """Creases pulled from the armpits, slack above the hem and soft vertical drape. Negative is a valley."""
    x, y, z = p.x, p.y, p.z; ax = np.abs(x); n1 = noise(x * 5, y * 5, z * 5, seed); n2 = noise(x * 11, y * 9, z * 11, seed + 7); a = np.arctan2(z, x)
    r = lambda s: 1 - 1.6 * np.abs(np.sin(s)) ** 1.1
    pull = r((y * .75 + ax * 1.0) * 26 + n1 * .8) * np.exp(-(((ax - .120) / .062) ** 2 + ((y - .375) / .085) ** 2)); slack = r(y * 34 + n1 * 1.1 + np.cos(a * 2 + seed) * 1.6) * gs(y, hem + .105, .060) * (.45 + .55 * np.cos(a * 2)); drape = np.sin(a * 5 + n1 * 1.2 + seed) * sm(.34, .0, y); cross = r((y * .75 - x * .9) * 17 + n1 * .9 + seed) * gs(y, .25, .10) * sm(.02, .09, ax)
    return amt * (.0038 * pull + .0030 * slack + .0032 * drape + .0024 * cross + .0014 * n1)
SURF = {}
PEL = {'m': (.160, .106), 'f': (.166, .110)}
def pelvis(p, s, g=0):
    m = s == 'm'; W, D = PEL[s]; w = np.interp(p.y, [-.14, -.08, -.02, .04, .09], [.150, W, W * .985, W * .93, W * .86]); d = np.interp(p.y, [-.14, -.08, -.02, .04, .09], [.092, D, D, D * .95, D * .89]); k = ((np.abs(p.x) / w) ** 2.4 + (np.abs(p.z + .002) / d) ** 2.4) ** (1 / 2.4); t = (k - 1) * .10; q = p.mir(); t = smin(t, q.cap((.086, -.050, 0), (.090, -.150, .002), .083 if m else .085, .076), .03); return smin(t, q.ell((.060, -.062, -.062), (.066, .062, .052 if m else .058)), .03) - g
def over(p, s, g):
    """Clothes that hang over trousers clear the belt and the seat."""
    return pelvis(F(p.x, np.maximum(p.y, -.075), p.z), s, g) + .34 * np.maximum(p.y - .005, 0) + .5 * np.maximum(p.y - .10, 0)
def cavity(V, f, base=1.0, k=40): v = f(F(*V.T)); return np.repeat((base * np.clip(1 + v * k, .72, 1.10))[:, None], 3, 1)
B0, B1 = (-.26, -.13, -.20), (.26, .66, .20)
def NECK(p, hi=.64): return np.minimum(hi, .586 - .34 * np.maximum(p.z + .012, 0) + .5 * np.maximum(np.sqrt(p.x ** 2 + (p.z + .02) ** 2) - .086, 0))
def cloth(sex, grow, lo=-.055, hi=.64, amt=1.0, seed=1, neck=None, extra=None, h=.0055, zone=0, gloss=.10, flare=.0, base=1.0, box=(B0, B1), body=None):
    """A garment body: the torso grown outward, creased, and cut at hem and collar."""
    neck_ = neck if neck == 0 else None; neck = neck if neck is not None else (.0585 if sex == 'm' else .0500); f = lambda p: folds(p, amt, seed, lo)
    SURF['f'] = lambda p: smin(torso(p, sex) - grow - f(p) - flare * sm(.12, lo, p.y), over(p, sex, .006 + grow * .55) - f(p) * .7, .060)
    def g(p):
        d = (body or torso)(p, sex) - grow - f(p) - flare * sm(.12, lo, p.y); d = smin(d, over(p, sex, .006 + grow * .55) - f(p) * .7, .060) if neck_ is None else d; d = smax(d, lo + .0012 * noise(p.x * 14, 0 * p.y, p.z * 14, seed) - p.y, .008); d = smax(d, p.y - NECK(p, hi), .007); return extra(p, d) if extra else d
    V, Q = nets(g, *box, h); return V, Q, zone, gloss, cavity(V, f, base)
def flat(Vq, zone, gloss, shade=1.0, col=None):
    V, Q = Vq; c = np.tile(lin(col), (len(V), 1)) if col else np.ones((len(V), 3)); return V, Q, zone, gloss, c * (np.asarray(shade)[:, None] if np.ndim(shade) else shade)
def sdf(f, lo, hi, h, zone=0, gloss=.1, shade=1.0, col=None): return flat(nets(f, lo, hi, h), zone, gloss, shade, col)
def front(sex, y, x=0.0, grow=0.0, back=False):
    z = np.linspace(0, .22, 111) * (-1 if back else 1); d = SURF['f'](F(np.full(111, float(x)), np.full(111, float(y)), z)) if SURF else torso(F(np.full(111, float(x)), np.full(111, float(y)), z), sex) - grow; i = np.argmax(d > 0); return float(z[i - 1] + (z[i] - z[i - 1]) * d[i - 1] / (d[i - 1] - d[i] + 1e-9)) if i else 0.
def on(sex, grow, P): return [np.array([x, y, front(sex, y, x, grow) if b >= 0 else front(sex, y, x, grow, True)]) for x, y, b in P]
def vline(s, a, b, x=0, n=26): return [np.array([x, y, front(s, y, x)]) for y in np.linspace(a, b, n)]
def strip(sex, grow, P, w, t, zone, gloss=.1, shade=1.0, col=None, n=None, stick=None):
    """A flat band lying on the body: a waistband, placket or strap."""
    P = smooth(P, n or (len(P) if len(P) > 15 else len(P) * 4))
    if stick is not None:
        for _ in range(4):
            q = F(*P.T); e = 3e-3; d = SURF['f'](q); g = np.stack([SURF['f'](F(q.x + e, q.y, q.z)) - d, SURF['f'](F(q.x, q.y + e, q.z)) - d, SURF['f'](F(q.x, q.y, q.z + e)) - d], 1); g /= np.maximum(1e-9, np.linalg.norm(g, axis=1))[:, None]; P = P - g * (d - stick)[:, None]
    T = np.gradient(P, axis=0); T /= np.linalg.norm(T, axis=1)[:, None]; pts = F(*P.T); e = 4e-3; d = torso(pts, sex); g = np.stack([torso(F(pts.x + e, pts.y, pts.z), sex) - d, torso(F(pts.x, pts.y + e, pts.z), sex) - d, torso(F(pts.x, pts.y, pts.z + e), sex) - d], 1); g /= np.linalg.norm(g, axis=1)[:, None]; N = g - (g * T).sum(1)[:, None] * T; N /= np.linalg.norm(N, axis=1)[:, None]; S = np.cross(T, N); V, Q = [], []; prof = [(-1, -.8), (-.94, 1), (.94, 1), (1, -.8)]
    for p, s, m in zip(P, S, N): V += [p + s * w / 2 * a + m * t * b for a, b in prof]
    for i in range(len(P) - 1): Q += [(i * 4 + k, i * 4 + (k + 1) % 4, i * 4 + 4 + (k + 1) % 4, i * 4 + 4 + k) for k in range(4)]
    Q += [(3, 2, 1, 0), (len(V) - 4, len(V) - 3, len(V) - 2, len(V) - 1)]; V, Q = np.array(V), np.array(Q)
    if np.einsum('ij,ij->i', np.cross(V[Q[1][2]] - V[Q[1][0]], V[Q[1][3]] - V[Q[1][1]])[None], N[:1])[0] < 0: Q = Q[:, ::-1]
    return flat((V, Q), zone, gloss, shade, col)
def buttons(sex, grow, ys, x=0, r=.0055, col='#e9e2d0'): return [flat(ballmesh((x, y, front(sex, y, x, grow) + .0015), r, 8, 5, (1, 1, .45)), 3, .4, 1, col) for y in ys]
def fold_collar(sex, zone, w=None, height=.030, fall=.036, point=.030, gap=.42, y0=.560, spread=.012):
    """Turned-down collar: a stand around the neck that folds over into two points."""
    w = w or (.0585 if sex == 'm' else .0500); n = 30; prof = [(-.0010, .0), (.0, .5), (.0005, 1), (.0045, 1.10), (.0100, .85), (.0165 + spread * .4, .30), (.0220 + spread, -fall / height + 1.0)]; V, Q = [], []
    for side in (0, 1):
        for i in range(n + 1):
            u = i / n; a = PI / 2 + gap / 2 + u * (2 * PI - gap); s = max(0, math.sin(a)); fr = max(0, 1 - min(u, 1 - u) * 5.0)
            for j, (r, v) in enumerate(prof): rr = w + r + (-.0022 if side else 0) * (1 if j > 2 else -1) * -1; y = y0 + height * v * (1 - .22 * s) - .010 * s - (point * fr ** 1.3 if j == len(prof) - 1 else point * .35 * fr if j == len(prof) - 2 else 0); lean = .010 * v if j < 4 else 0; V.append((math.cos(a) * (rr + .004), y, math.sin(a) * (rr + (.012 * fr if j > 4 else 0) + .002) - .021 - lean * .4))
    m = len(prof)
    for side in (0, 1):
        o = side * (n + 1) * m
        for i in range(n):
            for j in range(m - 1): q = (o + i * m + j, o + (i + 1) * m + j, o + (i + 1) * m + j + 1, o + i * m + j + 1); Q.append(q if side else q[::-1])
    V = np.array(V); return flat((V, np.array(Q)), zone, .1, np.where(np.arange(len(V)) % m < 3, .62, 1.0))
def torus(c, R, r, tilt=0, n=30, sides=7, sq=(1, 1), wob=None):
    P = [np.array([math.cos(t) * R * sq[0], (wob(t) if wob else 0) + math.sin(t) * R * sq[1] * math.sin(tilt), math.sin(t) * R * sq[1] * math.cos(tilt)]) + c for t in np.linspace(0, 2 * PI, n + 1)]; return tube(P, r, sides, ends=False, up=(0, 1, 0))
def rib(sex, zone=0, r=.0052, R=None, y=.566): R = R or (.0615 if sex == 'm' else .0530); return flat(torus((0, y, -.020), R, r, 0, 32, 7, (1, 1.0), lambda t: -.017 * max(0, math.sin(t)) ** 1.4), zone, .08, .92)
def skin_top(sex, lo=.28): V, Q = nets(lambda p: smax(torso(p, sex), lo - p.y, .01), B0, B1, .006); c = np.ones((len(V), 3)); c *= (1 - .22 * gs(np.abs(V[:, 0]), .0, .010) * sm(.02, .06, V[:, 2]) * gs(V[:, 1], .40, .07))[:, None] if sex == 'm' else 1; x, y, z = V.T; c *= (1 + .10 * gs(y - .553 + np.abs(x) * .16, 0, .008) * sm(.02, .05, z) * gs(np.abs(x), .06, .05) - .14 * gs(y - .540 + np.abs(x) * .16, 0, .008) * sm(.02, .05, z) * gs(np.abs(x), .06, .05))[:, None]; return V, Q, 2, .30, c
def pocket(sex, grow, x, y, w, h, zone=0, shade=.90, t=.006):
    z = front(sex, y, x, grow); a = math.atan2(front(sex, y, x + .02, grow) - front(sex, y, x - .02, grow), .04); b = math.atan2(front(sex, y + .02, x, grow) - front(sex, y - .02, x, grow), .04); return sdf(lambda p: p.box((x, y, z), (w / 2, h / 2, t), .004, (-b * -1 * -1, -a, 0)), (x - w * .8, y - h * .8, z - .04), (x + w * .8, y + h * .8, z + .04), .0045, zone, .08, shade)
def top(kind, s):
    m = s == 'm'; G = {'tee': .0105, 'print': .0115, 'stripe': .0105, 'jersey': .0125, 'polo': .0105}
    if kind in ('tee', 'print', 'stripe'): return [cloth(s, G[kind], -.075, .64, 1.0, 1 + len(kind), flare=.006), rib(s, 0)] + ([] if kind != 'print' else [])
    if kind == 'tank': cut = lambda p, d: smax(smax(d, -(.060 - np.sqrt((np.abs(p.x) * .95) ** 2 + ((p.y - .560) * .62) ** 2)) * np.where(p.z > 0, 1, .7) * -1, .004) if False else d, -np.minimum(.125 + .045 * sm(.50, .38, p.y) - np.abs(p.x), 1) * -1 if False else -9, .004); return tank(s)
    if kind in ('shirt', 'uniform'):
        g = .0115; P = vline(s, .540, -.070); out = [cloth(s, g, -.080, .64, 1.0, 4, flare=.006), fold_collar(s, 0), strip(s, g, P, .030, .0036, 0, shade=1.04)] + buttons(s, g + .0025, [.50, .42, .34, .26, .18, .10, .02]) + [pocket(s, g, .082, .395, .078, .082, shade=.93)]
        if kind == 'uniform':
            out += [pocket(s, g, -.082, .395, .078, .082, shade=.93)] + [sdf(lambda p, q=q: p.box((q * .082, .430, front(s, .430, .082, g) + .003), (.041, .012, .005), .003, (.12, q * .30, 0)), (q * .082 - .06, .40, .02), (q * .082 + .06, .46, .16), .0045, 0, .08, .78) for q in (-1, 1)]
            out += [sdf(lambda p, q=q: p.box((q * .125, .553, -.010), (.050, .007, .021), .004, (0, 0, -q * .33)), (-.2, .50, -.06), (.2, .60, .05), .005, 1, .1) for q in (-1, 1)]; z = front(s, .462, -.082, g); out += [flat(ballmesh((-.082, .462, z + .003), .017, 10, 6, (1, 1.25, .35)), 3, .9, 1, '#d9b25a'), sdf(lambda p: p.box((.082, .462, front(s, .462, .082, g) + .002), (.031, .007, .003), .002, (.10, .30, 0)), (.03, .44, .05), (.13, .48, .15), .0035, 3, .3, 1, '#e4e0d2'), flat(tube(on(s, g + .004, [(-.140, .47, 1), (-.125, .40, 1), (-.10, .33, 1)]), .0040, 5), 3, .2, 1, '#20262a')]
        return out
    if kind == 'floral': g = .0125; return [cloth(s, g, -.085, .64, 1.1, 6, flare=.012), fold_collar(s, 0, height=.024, fall=.030, point=.026, gap=.95, spread=.020)] + buttons(s, g + .001, [.47, .36, .25, .14, .03])
    if kind == 'polo': g = .0105; return [cloth(s, g, -.075, .64, .9, 5, flare=.006), fold_collar(s, 1, height=.024, fall=.028, point=.020, gap=.65), strip(s, g, vline(s, .540, .435), .030, .0036, 0, shade=.94)] + buttons(s, g + .002, [.515, .465])
    if kind == 'jersey': g = .0130; return [cloth(s, g, -.080, .64, 1.0, 9, flare=.008), rib(s, 1, .0045), strip(s, g, vline(s, .540, -.070), .022, .0036, 1)] + buttons(s, g + .002, [.49, .41, .33, .25, .17, .09, .01])
    if kind == 'hoodie':
        g = .0250; V, Q, z, gl, c = cloth(s, g, -.035, .64, 1.8, 3, neck=.052); hood = lambda p: smin(p.mir().chain([(.0, .505, .102), (.058, .545, .070), (.092, .585, -.010), (.070, .590, -.085), (0, .570, -.120)], [.024, .030, .034, .040, .044], .02), p.ell((0, .520, -.128), (.095, .085, .045)), .04) - .0020 * noise(p.x * 14, p.y * 14, p.z * 14, 4); k = lambda p: smax(hood(p), -p.ell((0, .60, -.005), (.060, .10, .062)), .012); out = [(V, Q, z, gl, c), sdf(k, (-.16, .42, -.20), (.16, .68, .16), .0058, 0, .1, .95)]
        zf = front(s, .11, 0, g); out.append(sdf(lambda p: smax(p.box((0, .105, zf - .004), (.125, .072, .017), .012, (-.03, 0, 0)), -(p.y - .045 + (.115 - np.abs(p.x)) * 1.5) if False else -9 + 0 * p.x, .01) + .0014 * noise(p.x * 20, p.y * 20, p.z * 20, 6), (-.15, .01, .03), (.15, .20, .20), .0055, 0, .1, .90)); out += [flat(tube(smooth([(q * .030, .520, .122), (q * .034, .470, .143), (q * .031, .415, .150)], 7), .0033, 5), 1, .1) for q in (-1, 1)]; out.append(cloth(s, g - .008, -.072, -.028, .2, 3, neck=0, base=.86)); return out
    if kind == 'track': g = .0195; P = vline(s, .540, -.05); return [cloth(s, g, -.045, .64, 1.7, 8), flat(high_collar(s, .046, .006), 1, .1), strip(s, g, P, .009, .0030, 3, .6, 1, '#d8d2c2'), cloth(s, g - .007, -.078, -.040, .2, 3, neck=0, base=.84)]
    if kind == 'jacket': return [cloth(s, .0095, -.03, .64, .8, 2, zone=1), rib(s, 1)] + coat(s, .0270, -.070, .46, 1.7, 11, collar='stand')
    if kind == 'blazer':
        out = [cloth(s, .0075, -.03, .64, .6, 2, zone=1), fold_collar(s, 1, height=.030, fall=.030, point=.022, gap=.40)]
        if m: Z = lambda y, e=.0: front(s, y, 0, .0095) + e; out += [sdf(lambda p: p.ell((0, .540, Z(.535, .008)), (.0145, .013, .010)), (-.03, .51, .03), (.03, .57, .13), .0035, 2, .2), sdf(lambda p: smax(p.box((0, .335, Z(.335, .004)), (.011 + 0, .205, .0045), .003, (-.0, 0, 0)) - .010 * sm(.52, .20, p.y), 9 * 0 - 9 + 0 * p.x, .01), (-.04, .10, .03), (.04, .56, .16), .005, 2, .2)] if False else [strip(s, .0095, vline(s, .530, .10), .040, .0045, 2, .2), sdf(lambda p: p.ell((0, .542, Z(.535, .006)), (.0145, .013, .010)), (-.03, .51, .03), (.03, .57, .13), .0035, 2, .2)]
        return out + coat(s, .0245, -.135, .24, .85, 12, collar='lapel')
    if kind == 'dress': return dress(s)
def high_collar(s, h, lean, gap=.34, y0=.556):
    w = .0600 if s == 'm' else .0515; n, m = 30, 5; V, Q = [], []
    for side in (0, 1):
        for i in range(n + 1):
            a = PI / 2 + gap / 2 + i / n * (2 * PI - gap)
            for j in range(m + 1): v = j / m; r = w + lean * v + (-.004 if side else 0); V.append((math.cos(a) * r, y0 + h * v - .014 * max(0, math.sin(a)) * (1 - v * .3), math.sin(a) * r - .021 - .006 * v))
    for side in (0, 1):
        o = side * (n + 1) * (m + 1)
        for i in range(n): Q += [((lambda q: q if side else q[::-1])((o + i * (m + 1) + j, o + (i + 1) * (m + 1) + j, o + (i + 1) * (m + 1) + j + 1, o + i * (m + 1) + j + 1))) for j in range(m)]
    t = (n + 1) * (m + 1); Q += [(i * (m + 1) + m, t + i * (m + 1) + m, t + (i + 1) * (m + 1) + m, (i + 1) * (m + 1) + m) for i in range(n)]; return np.array(V), np.array(Q)
def coat(s, g, lo, gap, amt, seed, collar='stand', zone=0):
    """An open outer layer: a real shell with thickness and a front opening that widens downward."""
    f = lambda p: folds(p, amt, seed, lo); half = lambda y: .020 + gap * .26 * sm(.50, .02, y) + .030 * sm(.44, .57, y)
    def d(p): t = smin(torso(p, s) - g - f(p) - .012 * sm(.10, lo, p.y), over(p, s, .005 + g * .65) - f(p) * .7, .065); q = smax(t, -(t + .0125), .003); q = smax(q, lo - p.y, .006); q = smax(q, p.y - NECK(p), .006); return smax(q, np.where(p.z > 0, half(p.y) - np.abs(p.x + (.004 if collar == 'lapel' else 0)), -1), .005)
    SURF['f'] = lambda p: smin(torso(p, s) - g - f(p) - .012 * sm(.10, lo, p.y), over(p, s, .005 + g * .65) - f(p) * .7, .065)
    V, Q = nets(d, (-.27, -.16, -.20), (.27, .62, .21), .0054); out = [(V, Q, zone, .12, cavity(V, f))]; Z = lambda y, x: front(s, y, x, g + .002)
    if collar == 'stand':
        out.append(flat(high_collar(s, .040, .012, .75), zone, .1, .92)); out += [pocket(s, g, q * .118, .085, .085, .100, zone, .90) for q in (-1, 1)]; out += [flat(tube(smooth([(q * (half(y) + .003), y, Z(y, half(y) + .003)) for y in (.530, .44, .32, .20, .08, lo + .01)], 16), .0032, 5), 3, .7, 1, '#cdb98a') for q in (-1, 1)]
    else:
        for q in (-1, 1):
            P = [(q * .052, .585, .035), (q * .100, .530, .085), (q * .108, .468, Z(.468, .108) + .004), (q * .088, .40, Z(.40, .088) + .006), (q * .050, .30, Z(.30, .050) + .006), (q * .034, .245, Z(.245, .034) + .003)]; W = [.010, .020, .034, .028, .016, .003]; P = smooth(P, 18); W = np.interp(np.linspace(0, 1, 18), np.linspace(0, 1, 6), W); V, Q = [], []
            for i, (p, w) in enumerate(zip(P, W)): out_ = np.array([q * 1.0, 0, -.55]); V += [p - out_ * w * .5 + [0, 0, .002], p + [0, 0, .0065], p + out_ * w * .62 + [0, .010 if 5 < i < 9 else 0, .004], p + out_ * w * .60 + [0, 0, -.002], p + [0, 0, -.001], p - out_ * w * .5 + [0, 0, -.003]]
            for i in range(17): Q += [(i * 6 + k, i * 6 + (k + 1) % 6, i * 6 + 6 + (k + 1) % 6, i * 6 + 6 + k) for k in range(6)]
            Q = np.array(Q); out.append(flat((np.array(V), Q if q > 0 else Q[:, ::-1]), zone, .12, .93)); out.append(pocket(s, g, q * .120, .045, .088, .020, zone, .78, .005))
        out += [flat(ballmesh((.030, y, Z(y, .03) + .003), .0080, 10, 6, (1, 1, .4)), 3, .4, 1, '#1f2426') for y in (.215, .135)]; out.append(flat(high_collar(s, .034, .016, 1.5), zone, .12, .88))
    return out
def tank(s):
    g = .0075; f = lambda p: folds(p, .7, 5, -.07)
    def d(p):
        t = torso(p, s) - g - f(p); t = smax(t, -(t + .0120), .003); t = smax(t, -.075 - p.y, .006); ax = np.abs(p.x); neck = np.where(p.z > 0, .432 + .118 * np.clip(ax / .068, 0, 2) ** 2.6, .500 + .055 * np.clip(ax / .068, 0, 2) ** 2.6); t = smax(t, p.y - neck, .004); arm = .098 + .072 * sm(.475, .375, p.y) + .05 * sm(.385, .36, p.y); return smax(t, ax - arm, .004)
    V, Q = nets(d, B0, B1, .0054); return [(V, Q, 0, .08, cavity(V, f)), skin_top(s)]
def dress(s):
    def body(p, sex): return torso(p, sex)
    f = lambda p: folds(p, .8, 7, -.05)
    def d(p):
        t = torso(p, s) - .0075 - f(p); a = np.arctan2(p.z, p.x); r = np.sqrt(p.x ** 2 + (p.z * 1.12) ** 2); k = sm(.10, -.44, p.y); pleat = np.sin(a * 13 + 1.5 * noise(p.x * 3, p.y * 2, p.z * 3, 2)) * .012 * k; sk = (r - (.120 + .165 * k ** .85) - pleat) * .88; sk = smax(sk, p.y - .12, .02); t = smax(t, -.04 - p.y, .01); t = smin(t, sk, .03); t = smax(t, -.455 - p.y, .004); ax = np.abs(p.x); return smax(t, p.y - np.where(p.z > 0, .468 + .095 * np.clip(ax / .075, 0, 2) ** 3, .545 + .02 * ax), .004)
    V, Q = nets(d, (-.32, -.48, -.32), (.32, .62, .32), .0075); a = np.arctan2(V[:, 2], V[:, 0]); c = np.repeat((1 - .13 * (1 - np.sin(a * 13 + 1.5 * noise(V[:, 0] * 3, V[:, 1] * 2, V[:, 2] * 3, 2))) * .5 * sm(.1, -.44, V[:, 1]) * 1.6)[:, None], 3, 1); return [(V, Q, 0, .16, c), strip(s, .010, on(s, .010, [(math.cos(t) * .10, .135, math.sin(t)) for t in ()] or [(-.115, .135, 1), (-.06, .133, 1), (0, .132, 1), (.06, .133, 1), (.115, .135, 1)]), .030, .003, 1, .2), skin_top(s, .36)]
def hips(kind, s):
    m = s == 'm'; W, D = PEL[s]; pel = lambda p, g=0: pelvis(p, s, g)
    if kind in ('pants', 'jean', 'duty'):
        g = .006; f = lambda p: .0026 * (1 - 1.6 * np.abs(np.sin((p.y * 1.0 + np.abs(p.x) * .55) * 34 + noise(p.x * 6, p.y * 6, p.z * 6, 3))) ** 1.1) * np.exp(-((np.abs(p.x) - .035) / .05) ** 2 - ((p.y + .095) / .045) ** 2) + .0014 * noise(p.x * 8, p.y * 8, p.z * 8, 5) + .0016 * gs(p.x, 0, .004) * sm(.0, .06, p.z)
        def d(p): t = pel(p, g) - f(p); t = smax(t, p.y - .078, .004); t = smax(t, -.165 - p.y, .02); return smax(t, .012 - np.abs(p.x) - 9 * sm(-.128, -.112, p.y), .02)
        V, Q = nets(d, (-.21, -.19, -.16), (.21, .10, .16), .0055); out = [(V, Q, 0, .08, cavity(V, f))]; belt = lambda p: smax(np.abs(pel(p, .0085)) - .0022, np.abs(p.y - .058) - .0165, .002); out.append(sdf(belt, (-.20, .035, -.15), (.20, .085, .15), .005, 1, .35))
        z = .115 if m else .118; out.append(sdf(lambda p: smax(p.box((0, .058, z * .98), (.022, .0165, .004), .003), -p.box((0, .058, z * .98), (.014, .0095, .02), .002), .002), (-.03, .03, .08), (.03, .085, .14), .0035, 3, .9, 1, '#c9a75c'))
        if kind == 'jean': SURF['f'] = lambda p: pel(p, g) - f(p); out += [pocket(s, 0, q * .078, -.050, .098, .105, 0, .88, .004) for q in ()] + [sdf(lambda p, q=q: smax(np.abs(pel(p, g + .0022)) - .0022, p.box((q * .076, -.060, -.10), (.048, .052, .08), .01), .002), (min(0, q * .15), -.13, -.18), (max(0, q * .15), .01, -.02), .005, 0, .08, .90) for q in (-1, 1)]
        if kind == 'duty':
            out[1] = sdf(lambda p: smax(np.abs(pel(p, .012)) - .0045, np.abs(p.y - .052) - .025, .003), (-.21, .01, -.16), (.21, .09, .16), .0055, 3, .3, 1, '#15191b')
            for x, y, z_, w, h, dd in ((-.182, .0, -.005, .020, .072, .036), (.182, .02, .02, .019, .046, .028), (.125, .025, .100, .024, .034, .016), (-.125, .028, .104, .021, .031, .016), (.085, .022, -.125, .030, .032, .016), (-.06, .02, -.128, .026, .034, .015)): out.append(sdf(lambda p: p.box((x, y, z_), (w, h, dd), .007, (0, -math.atan2(x, z_) if abs(z_) > .05 else 0, 0)), (x - .06, y - .09, z_ - .06), (x + .06, y + .09, z_ + .06), .006, 3, .25, 1, '#1d2225'))
            out.append(sdf(lambda p: p.chain([(-.186, .062, -.008), (-.190, .098, -.020), (-.188, .104, -.045)], [.012, .013, .011], .01), (-.22, .03, -.08), (-.15, .13, .03), .005, 3, .4, 1, '#101416'))
        return out
    lng = 'long' in kind; tuck = kind.endswith('2'); bot = -.70 if lng else -.40; hi = .030 if tuck else .098; g = .0 if tuck else .002; n = 11 if lng else 14
    def d(p):
        a = np.arctan2(p.z, p.x); k = sm(.02 if tuck else -.085, bot, p.y); w = W + g + (.125 if lng else .078) * k ** .9; dd = D + g + (.012 if tuck else .003) + (.135 if lng else .100) * k ** .9; r = ((np.abs(p.x) / w) ** 2.2 + (np.abs(p.z) / dd) ** 2.2) ** (1 / 2.2); t = (r - 1) * .13 - (.0095 * np.sin(a * n + 1.3 * noise(p.x * 3, p.y * 1.5, p.z * 3, 4)) + .003 * noise(p.x * 8, p.y * 3, p.z * 8, 2)) * k ** .8 - .002 * noise(p.x * 9, p.y * 9, p.z * 9, 8); w2 = np.interp(p.y, [-.05, .02, .10], [W, W * .955, W * .87]) + g; t = smin(t, 9., .001) + .20 * sm(.0, .10, p.y) * .14; t = smax(t, bot - p.y, .004); return smax(t, p.y - hi, .004)
    V, Q = nets(d, (-.34, bot - .03, -.32), (.34, .12, .32), .0085 if lng else .0070); a = np.arctan2(V[:, 2], V[:, 0]); c = np.repeat((1 - .16 * (.5 - .5 * np.sin(a * n + 1.3 * noise(V[:, 0] * 3, V[:, 1] * 1.5, V[:, 2] * 3, 4))) * sm(.05, bot, V[:, 1]) * 1.3)[:, None], 3, 1); out = [(V, Q, 0, .12, c)]
    if False: b = lambda p: smax(np.abs((((np.abs(p.x) / (W * .93 + g + .006)) ** 2.3 + (np.abs(p.z) / (D * .97 + g + .012)) ** 2.3) ** (1 / 2.3) - 1) * .12) - .0035, np.abs(p.y - .083) - .017, .003); out.append(sdf(b, (-.20, .05, -.16), (.20, .115, .16), .0055, 1, .2))
    return out
HIPS = ('pants', 'jean', 'duty', 'skirt', 'skirt2', 'longskirt', 'longskirt2')
def hand(kind):
    X = .0; col = lambda V: np.ones((len(V), 3)) * (1 - .10 * gs(noise(V[:, 0] * 60, V[:, 1] * 60, V[:, 2] * 60, 2), .8, .3))[:, None] * np.array([1, .97, .96])
    def d(p):
        t = p.ell((.001, -.002, -.001), (.0135, .036, .031)); t = smin(t, p.chain([(0, .030, -.002), (0, .004, -.002)], [.0215, .020]), .02); t = smin(t, p.ell((.006, .0, .019), (.0115, .024, .012)), .012)
        for i, (z, L) in enumerate(((-.0235, .82), (-.0075, .97), (.0085, 1.02), (.0240, .94))):
            r = .0076 - .0007 * (i == 0)
            if kind == 'open': P = [(0, -.022, z * .92), (.002, -.034, z), (.006, -.034 - .030 * L, z * 1.02), (.014, -.034 - .052 * L, z * 1.02), (.022, -.034 - .068 * L, z * 1.0)]
            else: P = [(0, -.022, z * .92), (-.001, -.036, z), (.016, -.036 - .020 * L, z), (.036, -.036 - .010 * L, z), (.034, -.030 + .006 * L, z)]
            t = smin(t, p.chain(P, [r * 1.16, r * 1.10, r, r * .92, r * .78], .003), .0055)
        T = [(.004, .016, .024), (.010, .000, .039), (.016, -.020, .047), (.021, -.038, .047)] if kind == 'open' else [(.004, .014, .024), (.014, -.002, .036), (.030, -.014, .032), (.040, -.018, .018)]; return smin(t, p.chain(T, [.0105, .0098, .0088, .0070], .003), .008)
    V, Q = nets(d, (-.03, -.12, -.05), (.06, .05, .065), .0030); return [(V, Q, 0, .30, col(V))]
def shoe(kind):
    # The ankle joint is the origin; the floor is .095 below it; toes point to +z.
    out = []; foot = lambda p, w=1.0, L=1.0: smin(smin(p.ell((0, -.060, .105 * L), (.043 * w, .030, .068 * L)), p.ell((0, -.048, -.012), (.037 * w, .046, .052)), .06), p.chain([(0, -.046, .055), (0, -.012, .0), (0, .035, -.016)], [.036 * w, .038 * w, .041 * w]), .03)
    def sole(w, u0, u1, z0=-.066, z1=.178, waist=.86, g=.004): return lambda p: smax(((np.abs(p.x + .004 * sm(.0, .12, p.z)) / (w * (waist + (1 - waist) * (gs(p.z, .105, .06) + .75 * gs(p.z, -.03, .05))))) ** 2.6 + (np.abs(p.z - (z0 + z1) / 2) / ((z1 - z0) / 2)) ** 2.6) ** (1 / 2.6) * .040 - .040, np.abs(p.y - (u0 + u1) / 2 - .010 * sm(.12, .19, p.z)) - (u1 - u0) / 2, .005)
    lo, hi = (-.065, -.115, -.09), (.065, .13, .21)
    if kind == 'sneaker':
        up = lambda p: smax(smax(smax(foot(p, 1.03), -.074 - p.y, .004), p.y - (.020 + .012 * np.cos(np.clip((p.z + .02) * 30, -3, 3))), .004), -p.chain([(0, .06, -.012), (0, .010, -.008)], [.034, .030]), .005) - .0010 * np.abs(np.sin(p.z * 60)) * sm(-.03, -.06, p.y)
        out = [sdf(sole(.0475, -.095, -.068), lo, hi, .0042, 1, .15), sdf(up, lo, hi, .0040, 0, .15), sdf(lambda p: smax(foot(p, 1.0) + .002, -p.ell((0, .06, 0), (.2, .075, .2)) * -1 - 9, .004) if False else p.chain([(0, .030, .016), (0, -.012, .058)], [.018, .021], .01), (-.03, -.05, -.02), (.03, .06, .10), .0045, 0, .1, .92)]
        out += [sdf(lambda p, s=s: smax(smax(np.abs(foot(p, 1.03) - .0010) - .0038, p.chain([(s * .06, -.060, -.02), (s * .05, -.040, .035), (s * .045, -.026, .062)], [.010, .008, .005]), .002), -s * p.x, .002), lo, hi, .0040, 2, .2) for s in (-1, 1)]
        for i in range(4): y, z = -.012 - i * .0098, .058 + i * .0175; out.append(flat(tube([(-.022, y - .006, z - .002), (-.010, y + .0050, z + .004), (.010, y + .0050, z + .004), (.022, y - .006, z - .002)], .0032, 5), 1, .1))
    elif kind == 'leather':
        up = lambda p: smax(smax(smin(foot(p, .94, 1.08), p.ell((0, -.066, .150), (.030, .020, .040)), .04), -.080 - p.y, .004), p.y - .012, .004); out = [sdf(sole(.041, -.095, -.080, -.064, .190, .74), lo, (.065, .13, .22), .0042, 3, .3, 1, '#17120f'), sdf(up, lo, (.065, .13, .22), .0042, 0, .55), sdf(lambda p: p.box((0, -.084, -.036), (.034, .011, .030), .005), (-.05, -.11, -.08), (.05, -.06, .01), .0045, 3, .3, 1, '#17120f')] + [flat(tube([(-.016, -.024 - i * .009, .058 + i * .013), (0, -.017 - i * .009, .064 + i * .013), (.016, -.024 - i * .009, .058 + i * .013)], .0024, 5), 3, .2, 1, '#17120f') for i in range(3)]
    elif kind == 'boot':
        up = lambda p: smax(smax(smin(foot(p, 1.06), p.chain([(0, -.02, -.012), (0, .10, -.006)], [.044, .048], .02), .03), -.076 - p.y, .004), p.y - .100, .005) - .0012 * noise(p.x * 22, p.y * 22, p.z * 22, 3); out = [sdf(lambda p: sole(.0475, -.095, -.070)(p) + .0016 * (np.sin(p.z * 260) > 0), lo, hi, .0042, 3, .1, 1, '#1d1a18'), sdf(up, lo, hi, .0045, 0, .30), sdf(lambda p: np.sqrt((np.sqrt(p.x ** 2 + (p.z + .006) ** 2) - .047) ** 2 + (p.y - .100) ** 2) - .007, (-.07, .08, -.07), (.07, .12, .06), .0045, 0, .2, .85)] + [flat(tube([(-.021, y, z - .008), (-.008, y + .004, z), (.008, y + .004, z), (.021, y, z - .008)], .0032, 5), 1, .1) for y, z in ((-.030, .078), (-.012, .056), (.008, .042), (.030, .040), (.052, .041), (.074, .042))]
    elif kind == 'slipper':
        out = [sdf(sole(.0475, -.095, -.076, -.062, .172), lo, hi, .0042, 1, .1), sdf(lambda p: smax(foot(p, .88, .96) - .004 * 0, -.078 - p.y, .003), lo, hi, .0042, 2, .3)] + [sdf(lambda p, i=i: p.ell((-.026 + i * .0135, -.070, .150 - abs(i - 1) * .006 - (i > 2) * .006), (.0082 - (i > 0) * .0012, .0085, .013)), (-.05, -.09, .10), (.06, -.05, .19), .0035, 2, .3) for i in range(5)]
        out.append(sdf(lambda p: smax(np.abs(foot(p, .88, .96) - .0055) - .0040, np.abs(p.z - .066 + p.y * .35) - .030, .004), lo, hi, .0042, 0, .15))
    else:
        rise = lambda p: F(p.x, p.y - .052 * sm(.105, -.02, p.z), p.z)
        body = lambda p: smin(p.ell((0, -.074, .118), (.032, .020, .050)), p.chain([(0, -.046, .060), (0, -.010, .0), (0, .04, -.014)], [.028, .031, .036]), .035); out = [sdf(lambda p: smax(body(p), -.092 - p.y, .003), lo, hi, .0042, 2, .3), sdf(lambda p: smax(smax(np.abs(body(p) - .0022) - .0046, p.y - np.where(p.z > .075, -.052 - (p.z - .075) * .1, np.where(p.z < .0, .006, -.040)), .003), -.093 - p.y, .003), lo, hi, .0038, 0, .55), sdf(lambda p: p.chain([(0, -.034, -.040), (0, -.092, -.046)], [.0085, .0045]), (-.02, -.11, -.07), (.02, -.01, -.01), .0035, 1, .5), sdf(lambda p: smax(p.ell((0, -.092, .115), (.034, .0045, .056)), -.096 - p.y, .001), lo, hi, .0038, 1, .4)]
    return out
SHOES = ('sneaker', 'leather', 'boot', 'slipper', 'heel')
def hat(kind):
    out = []; cov = lambda line, t, soft=.05: (lambda p: skull(p) - (lambda x, y, z: cap_(y, line(x, y, z), t(x, y, z), soft))(*unit(p)))
    lo, hi = (-.16, -.17, -.17), (.16, .19, .19)
    def brim(y, L, drop, w=.094, t=.0052):
        def d(p): r = np.sqrt((p.x / 1.0) ** 2 + ((p.z + .004) * .92) ** 2); a = np.clip((p.z - .015) / .06, 0, 1); outer = np.sqrt((p.x / w) ** 2 + (np.maximum(p.z - .045, 0) / (L + .058)) ** 2.4 * 1) - 1; yy = y - drop * np.clip((p.z - .07) / L, 0, 1.3) ** 1.5 - 5.2 * p.x ** 2 * (1 + p.z * 3); s = np.abs(p.y - yy) - t; s = smax(s, outer * .06, .003); s = smax(s, .058 - p.z, .003); return smax(s, .078 - r, .003)
        return d
    if kind == 'cap':
        L = lambda x, y, z: .17 - .10 * sm(0, -.8, z); f = cov(L, lambda x, y, z: .0170 - .003 * sm(.6, 1, y)); V, Q = nets(f, lo, hi, .0045); a = np.arctan2(V[:, 2], V[:, 0]); c = np.repeat((1 - .20 * sm(.10, .0, np.abs(np.sin(a * 3))) * sm(.03, .06, V[:, 1]))[:, None], 3, 1); out = [(V, Q, 0, .08, c), sdf(brim(.036, .072, .020), lo, hi, .0042, 1, .08), flat(ballmesh((0, .137, -.008), .008, 10, 6, (1, .55, 1)), 1, .1), sdf(lambda p: p.ell((0, .072, .102), (.020, .016, .007)), (-.03, .04, .08), (.03, .10, .13), .0035, 1, .1)]
    elif kind == 'police':
        out = [sdf(cov(lambda x, y, z: .22 + 0 * x, lambda x, y, z: .0165 + 0 * x), lo, hi, .0045, 0, .1), sdf(lambda p: smin(smax(p.ell((0, .108, -.002), (.118, .034, .134)), .092 - p.y, .010), smax(p.ell((0, .11, -.002), (.105, .05, .122)), .13 - p.y, .02), .01), lo, hi, .005, 0, .12), sdf(lambda p: smax(np.abs(((p.x / .0965) ** 2 + ((p.z + .004) / .1165) ** 2) ** .5 * .1 - .101) - .0042, np.abs(p.y - .066) - .0105, .002), lo, hi, .0045, 3, .1, 1, '#dfe3e0'), sdf(brim(.050, .060, .030, .090), lo, hi, .0042, 3, .8, 1, '#15191b'), flat(ballmesh((0, .096, .127), .017, 10, 7, (1, 1.2, .4)), 3, .9, 1, '#d9b25a')]
    elif kind == 'bucket':
        def d(p): r = np.sqrt(p.x ** 2 + ((p.z + .004) * .88) ** 2); R = np.interp(p.y, [.0, .046, .050, .120, .146], [.172, .104, .096, .088, .070]); t = (r - R) * .8; t = smax(t, -(t + .005), .002) if False else t; t = smax(t, p.y - .146, .010); t = smax(t, .004 - p.y, .003); inner = np.interp(p.y, [.0, .044, .050], [.160, .092, .082]) - r; return smax(t, inner * .8 - 9 * sm(.050, .056, p.y), .003)
        V, Q = nets(d, (-.19, -.01, -.21), (.19, .17, .21), .0048); c = np.repeat((1 - .10 * (np.sin(V[:, 1] * 700) > .6) * (V[:, 1] < .046) - .12 * gs(V[:, 1], .049, .004))[:, None], 3, 1); out = [(V, Q, 0, .06, c)]
    elif kind == 'beanie': f = lambda p: skull(p) - (lambda x, y, z: cap_(y, .20 - .2 * sm(.1, -.6, z), .0170 + .010 * sm(.6, 1, y) + .0016 * np.sin(np.arctan2(z, x) * 40), .03))(*unit(p)); out = [sdf(f, lo, hi, .0038, 0, .04), sdf(lambda p: smax(np.abs(skull(p) - .0185) - .0045 - .0016 * np.sin(np.arctan2(p.z, p.x) * 40), np.abs(p.y - .034 - .12 * p.z) - .020, .005), lo, hi, .0038, 0, .04, .88)]
    elif kind == 'straw':
        def d(p): r = np.sqrt(p.x ** 2 + ((p.z + .004) * .92) ** 2); t = smax(np.abs(p.y - .052 + .28 * np.maximum(r - .10, 0) - .012 * np.cos(np.arctan2(p.z, p.x) * 2)) - .0046, r - .205, .003); c = smax(r - np.interp(p.y, [.05, .13, .155], [.099, .090, .060]), p.y - .155, .015); return smin(smax(c, .048 - p.y, .003), t, .006) - .0008 * np.sin(r * 700)
        V, Q = nets(d, (-.23, .0, -.25), (.23, .18, .25), .0052); c = np.repeat((.90 + .12 * np.sin(np.hypot(V[:, 0], V[:, 2]) * 420))[:, None], 3, 1); out = [(V, Q, 0, .15, c), sdf(lambda p: smax(np.abs(np.sqrt(p.x ** 2 + ((p.z + .004) * .92) ** 2) - .1005) - .0042, np.abs(p.y - .070) - .011, .002), (-.12, .04, -.13), (.12, .10, .13), .0045, 1, .15)]
    elif kind == 'helmet':
        shellf = lambda p, t=.034: smax(skull(p) - t - .010 * sm(-.02, -.10, p.z), -.105 - p.y + .0 * p.x, .012); face = lambda p: p.box((0, -.030, .115), (.078, .072 + 0, .080), .030); out = [sdf(lambda p: smax(shellf(p), -face(p), .008), lo, hi, .0055, 0, .80), sdf(lambda p: smax(np.abs(skull(p) - .0375) - .0042, p.box((0, .012, .12), (.105, .050, .115), .020), .003), lo, hi, .0045, 3, .95, 1, '#1a2226'), sdf(lambda p: smax(np.abs(shellf(p) - .0010) - .0014, np.abs(p.x) - .016, .002) if False else smax(smax(np.abs(shellf(p) - .0010) - .0036, np.abs(np.abs(p.x) - .022) - .007, .002), .05 - p.y, .002), lo, hi, .0045, 1, .7), sdf(lambda p: p.mir().chain([(.092, -.05, .0), (.080, -.105, .020), (.045, -.135, .045), (0, -.142, .052)], [.0045] * 4), lo, hi, .0038, 3, .2, 1, '#23282a')]
    elif kind == 'mask':
        out = [sdf(lambda p: smax(skull(p) - .030, -(p.y - .036 + 9 * sm(.0, -.04, p.z)) , .008), lo, hi, .0055, 0, .7)]; bars = [[(-.105, y, .02), (-.078, y, .104), (0, y - .004, .142), (.078, y, .104), (.105, y, .02)] for y in (.050, .016, -.022, -.060, -.098)] + [[(x, .064, .134 - abs(x) * .45), (x, -.02, .146 - abs(x) * .45), (x * .8, -.115, .122 - abs(x) * .35)] for x in (-.05, 0, .05)]; out += [flat(tube(smooth(b, 14), .0045, 6), 3, .6, 1, '#2a3032') for b in bars]; out.append(sdf(lambda p: p.box((0, -.122, .092), (.046, .016, .024), .010), (-.06, -.15, .05), (.06, -.09, .13), .005, 1, .1)); out += [sdf(lambda p, s=s: p.box((s * .098, -.02, .03), (.010, .060, .022), .008), (min(0, s * .13), -.1, -.01), (max(0, s * .13), .06, .07), .005, 1, .1) for s in (-1, 1)]
    return out
HATS = ('cap', 'police', 'bucket', 'beanie', 'straw', 'helmet', 'mask')
def extra(kind):
    if kind in ('glasses', 'shades'):
        out = []
        for s in (-1, 1):
            c = np.array([s * .0330, .0050, .0965]); ring = [c + np.array([math.cos(t) * .0225, math.sin(t) * .0170 * (1 if math.sin(t) > 0 else 1.06), -abs(math.cos(t) * .0225 + s * .0) * .0 - (s * math.cos(t) * .0225) * .34]) for t in np.linspace(0, 2 * PI, 22)]; out.append(flat(tube(ring, .0017 if kind == 'glasses' else .0022, 5, ends=False), 0, .6)); out.append(flat(tube(smooth([(s * .0550, .010, .0885), (s * .0740, .011, .050), (s * .0830, .010, .0), (s * .0820, -.006, -.020)], 9), .0018, 5), 0, .6))
            if kind == 'shades': V = np.array([c + [0, 0, .0015]] + [q + [0, 0, .0010] for q in ring[:-1]]); n = len(ring) - 1; out.append((V, np.array([(0, 1 + i, 1 + (i + 1) % n, 1 + (i + 1) % n) for i in range(n)]), 3, 1.0, np.tile(lin('#14181a'), (len(V), 1))))
        out.append(flat(tube(smooth([(-.0110, .009, .1035), (0, .0125, .1065), (.0110, .009, .1035)], 5), .0016, 5), 0, .6)); return out
    if kind == 'surgical':
        k = FACES['m']; m = lambda p: smin(head(p, FACES['f'], detail=False), p.chain([(0, -.018, .100), (0, -.055, .100), (0, -.090, .082)], [.016, .020, .018], .02), .03) - .0040; f = lambda p: smax(smax(np.abs(m(p)) - .0034 - .0007 * np.sin(p.y * 330), np.maximum(p.y + .010 + .25 * np.abs(p.x) * 0, -.112 - p.y), .003), .034 - p.z + np.abs(p.x) * .10, .003); out = [sdf(f, (-.09, -.13, .01), (.09, .01, .14), .0032, 0, .05)]; return out + [flat(tube(smooth([(s * .066, y0, .040), (s * .078, y1, .012), (s * .0880, .010, -.016)], 7), .0011, 4), 0, 0) for s in (-1, 1) for y0, y1 in ((-.022, -.008), (-.082, -.045))]
    if kind == 'phones': return [sdf(lambda p: p.mir().ell((.0920, -.002, -.008), (.0150, .0350, .0320)), (-.12, -.05, -.05), (.12, .05, .04), .0045, 0, .4), sdf(lambda p: p.mir().ell((.1045, -.002, -.008), (.0060, .0250, .0230)), (-.12, -.05, -.05), (.12, .05, .04), .0042, 1, .3), flat(tube(smooth([(-.0990, .02, -.008), (-.0930, .100, -.010), (0, .1530, -.012), (.0930, .100, -.010), (.0990, .02, -.008)], 22), .0075, 7, 1.5), 0, .3)]
    k = FACES['b']; r = np.random.default_rng(7); H = lambda p: head(p, k, detail=False)
    if kind == 'stubble':
        def f(p): x, y, z = p.x, p.y, p.z; ax = np.abs(x); m = np.maximum(sm(-.040, -.062, y + .35 * (ax - .02) * 0) * sm(-.02, .02, z), gs(y, -.0425, .0055) * sm(.036, .026, ax) * sm(.06, .07, z)) * (1 - gs(x, 0, .022) * gs(y, -.056, .0085)); return head(p, k) + .0045 - .0056 * sm(.25, .7, m)
        return [sdf(f, (-.09, -.14, -.03), (.09, -.02, .13), .0030, 0, .05, .75)]
    P, dirs = [], []; n = 0; out = []
    for i in range(2400):
        a = r.uniform(-1.9, 1.9); y = r.uniform(-.118, -.036); x0, z0 = math.sin(a), math.cos(a); ax = abs(x0)
        if y > -.046 and not (ax < .42): 
            if y > -.036 - .0 or ax < .80: continue
        q = F(np.full(60, 0.) + np.linspace(.02, .13, 60) * x0, np.full(60, y), np.linspace(.02, .13, 60) * z0 + .008); d = H(q); j = np.argmax(d > 0)
        if j == 0: continue
        p = np.array([q.x[j], q.y[j], q.z[j]])
        if abs(p[0]) < .021 and -.0665 < y < -.0475: continue
        if y > -.0475 and abs(p[0]) > .030 and p[2] > .04: continue
        g = np.array([x0, -.15, z0]); L = .010 + .006 * r.random() + .012 * sm(-.085, -.115, y); dd = np.array([x0 * .30, -1.0, z0 * .35]); dd /= np.linalg.norm(dd); out.append(lock([p - g * .002, p + g * .0030 + dd * L * .4, p + g * .0015 + dd * L], .0040, .6, .75 + .35 * r.random())); n += 1
        if n > 430: break
    return [extra('stubble')[0], build(out)]
EXTRAS = ('glasses', 'shades', 'surgical', 'phones', 'stubble', 'beard')
def wear(kind, s):
    out = []; T = lambda p: smin(torso(p, s), over(p, s, .004), .060); SURF['f'] = lambda p: T(p) - (.030 if kind in ('whistle', 'towel') else .020); add = lambda *a, **k: out.append(sdf(*a, **k)); z0 = lambda y, x=0: front(s, y, x)
    straps = lambda zone, w=.040, sh=.80, back=-.115: [strip(s, 0, [(q * .092, .520, back + .01), (q * .100, .562, -.050), (q * .108, .562, .000), (q * .112, .520, z0(.52, .112) if z0(.52, .112) else .06), (q * .118, .42, z0(.42, .118) + .004), (q * .134, .30, z0(.30, .134) + .003), (q * .165, .20, .055), (q * .172, .175, -.02), (q * .13, .165, back + .02)], w, .010, zone, .08, sh, n=30) for q in (-1, 1)]
    if kind == 'pack':
        b = lambda p: smin(p.box((0, .300, -.190), (.145, .205, .075), .045, (.05, 0, 0)), p.box((0, .215, -.262), (.112, .095, .040), .032, (.04, 0, 0)), .012) - .0025 * noise(p.x * 9, p.y * 9, p.z * 9, 2); add(b, (-.18, .06, -.33), (.18, .54, -.08), .0065, 0, .10); add(lambda p: smax(np.abs(b(p) - .001) - .0022, np.abs(p.y - .420 + 1.2 * p.z * 0) - .0045, .002), (-.18, .36, -.33), (.18, .46, -.08), .005, 1, .2); add(lambda p: p.chain([(-.030, .500, -.150), (-.022, .532, -.158), (.022, .532, -.158), (.030, .500, -.150)], [.007] * 4), (-.05, .48, -.18), (.05, .55, -.12), .0045, 1, .1); add(lambda p: smax(np.abs(b(p) - .001) - .0022, p.box((0, .290, -.30), (.075, .0045, .05), .001), .002), (-.1, .27, -.34), (.1, .31, -.24), .0045, 1, .2); return out + straps(0)
    if kind == 'courier': add(lambda p: p.box((0, .325, -.300), (.200, .215, .165), .022), (-.23, .08, -.49), (.23, .57, -.11), .009, 0, .10); add(lambda p: p.box((0, .325, -.4665), (.115, .050, .002), .001), (-.13, .26, -.48), (.13, .39, -.455), .006, 1, .1); add(lambda p: smax(np.abs(p.box((0, .325, -.300), (.200, .215, .165), .022) - .001) - .0025, np.abs(p.y - .505) - .008, .002), (-.23, .48, -.49), (.23, .53, -.11), .007, 1, .2); add(lambda p: smax(np.abs(p.box((0, .325, -.300), (.200, .215, .165), .022) - .001) - .002, np.abs(p.y - .180) - .016, .002), (-.23, .15, -.49), (.23, .21, -.11), .007, 3, .6, 1, '#e9ece4'); return out + straps(1)
    if kind == 'sling': out.append(strip(s, 0, [(-.095, .560, -.045), (-.085, .545, .040), (-.03, .47, z0(.47, .03) + .003), (.06, .32, z0(.32, .06) + .003), (.14, .14, z0(.14, .14) + .004), (.176, .05, 0), (.12, .18, -.100), (.02, .38, -.116), (-.07, .52, -.090), (-.097, .560, -.045)], .030, .006, 1, .15, n=46, stick=.004)); add(lambda p: p.box((.212, -.035, -.015), (.040, .095, .120), .022, (0, .10, .06)) - .002 * noise(p.x * 12, p.y * 12, p.z * 12, 3), (.14, -.16, -.17), (.29, .09, .14), .006, 0, .25); add(lambda p: p.box((.250, -.005, -.015), (.012, .062, .108), .008, (0, .10, .06)), (.21, -.09, -.15), (.29, .08, .12), .005, 0, .25, .86); return out
    if kind == 'tote': add(lambda p: smax(p.box((.262, -.270, 0), (.030 + .010 * 0, .145, .135), .014, (0, 0, .03)) - .008 * gs(p.y, -.33, .08) - .003 * noise(p.x * 8, p.y * 8, p.z * 8, 5), p.y + .128, .004), (.20, -.45, -.17), (.33, -.09, .17), .0065, 0, .06); add(lambda p: p.box((.300, -.275, 0), (.0025, .050, .060), .001, (0, 0, .03)), (.28, -.34, -.08), (.32, -.21, .08), .005, 1, .06); return out + [flat(tube(smooth([(.262, -.135, z), (.246, .06, z), (.226, .30, z), (.206, .47, z * .98), (.186, .553, z * .62), (.170, .574, 0)], 16), .0046, 5, 1.6), 1, .06) for z in (-.062, .062)]
    if kind == 'waist': SURF['f'] = lambda p: T(p) - .022; out.append(sdf(lambda p: smax(np.abs(T(p) - .023) - .005, np.abs(p.y - .040) - .015, .003), (-.22, .01, -.17), (.22, .07, .18), .0055, 1, .15)); z = z0(.03, .03); add(lambda p: p.box((.020, .025, z + .030), (.088, .052, .032), .022, (.08, 0, 0)) - .0015 * noise(p.x * 14, p.y * 14, p.z * 14, 3), (-.09, -.05, z - .03), (.13, .10, z + .09), .0055, 0, .2); add(lambda p: p.box((.020, .040, z + .060), (.070, .003, .004), .002), (-.07, .02, z + .03), (.11, .06, z + .09), .004, 1, .6); return out
    if kind == 'vest' or kind == 'heavy':
        v = lambda p: smax(smax(smax(T(p) - .034, -(T(p) - .014), .004), np.maximum(.045 - p.y, p.y - np.where(np.abs(p.x) > .062, .575, np.where(p.z > 0, .455, .500))), .008), np.abs(p.x) - (.110 + .075 * sm(.44, .36, p.y)), .008); add(v, (-.23, .0, -.19), (.23, .62, .20), .0062, 0, .06)
        for x in (-.078, 0, .078): z = front(s, .170, x) + .022; add(lambda p, x=x, z=z: p.box((x, .165, z), (.033, .052, .018), .008), (x - .05, .09, z - .04), (x + .05, .24, z + .04), .0055, 0, .08, .86); add(lambda p, x=x, z=z: p.box((x, .205, z + .004), (.034, .014, .018), .006), (x - .05, .17, z - .04), (x + .05, .24, z + .04), .005, 0, .08, .98)
        for y in (.300, .335): add(lambda p, y=y: smax(np.abs(T(p) - .036) - .0024, np.maximum(np.abs(p.y - y) - .008, np.abs(p.x) - .125), .002), (-.14, y - .03, .02), (.14, y + .03, .20), .005, 0, .06, .84)
        z = front(s, .405, 0) + .026; add(lambda p: p.box((0, .400, z), (.062, .018, .0035), .002, (-.05, 0, 0)), (-.08, .36, z - .03), (.08, .44, z + .03), .0045, 1, .1); add(lambda p: p.box((-.105, .415, front(s, .415, .105) + .024), (.015, .034, .013), .005), (-.14, .36, .03), (-.07, .47, .18), .0045, 3, .3, 1, '#15191b'); out.append(flat(tube([(-.105, .45, front(s, .415, .105) + .026), (-.108, .545, front(s, .415, .105) + .020)], .0030, 4), 3, .3, 1, '#15191b'))
        if kind == 'heavy': add(lambda p: p.mir().ell((.200, .470, -.004), (.066, .062, .078)), (-.29, .38, -.11), (.29, .56, .10), .0062, 0, .1, .92); add(lambda p: smax(np.abs(p.mir().ell((.200, .470, -.004), (.066, .062, .078)) - .002) - .0055, np.abs(p.y - .435) - .010, .003), (-.29, .40, -.11), (.29, .47, .11), .0055, 1, .1); add(lambda p: smax(np.abs(np.sqrt(p.x ** 2 + (p.z + .02) ** 2) - .082) - .009, np.abs(p.y - .575) - .030, .010), (-.12, .52, -.14), (.12, .63, .10), .0062, 0, .1, .85)
        return out
    if kind == 'hivis':
        g = .0275; f = lambda p: folds(p, 1.2, 14, -.05)
        def v(p, e=0): t = T(p) - g - f(p) - e; t = smax(t, -(t + (.012 if not e else .0095)), .003); t = smax(t, np.maximum(-.055 - p.y, p.y - .580), .005); t = smax(t, np.abs(p.x) - (.108 + .10 * sm(.455, .365, p.y)), .005); t = smax(t, np.where(p.z > 0, .060 * sm(.40, .56, p.y) + .0045 - np.abs(p.x), -1), .003); return smax(t, .052 - np.sqrt(p.x ** 2 + (p.z + .02) ** 2) - 9 * sm(.55, .50, p.y), .004)
        V, Q = nets(v, (-.26, -.09, -.20), (.26, .62, .21), .0058); out.append((V, Q, 0, .06, cavity(V, f))); band = lambda p: np.minimum(np.minimum(np.abs(p.y - .095) - .021, np.abs(p.y - .215) - .021), np.maximum(np.abs(np.abs(p.x) - .092) - .020, .215 - p.y)); add(lambda p: smax(v(p, .0036), band(p), .001), (-.26, -.09, -.20), (.26, .62, .21), .0055, 3, .55, 1, '#dfe4da'); return out
    if kind == 'apron':
        def v(p): w = np.where(p.y > .16, .078 + .030 * sm(.42, .18, p.y), .150 + .020 * sm(0, -.4, p.y)); base = T(F(p.x, np.maximum(p.y, -.05), p.z)) - .025; r = base - .020 * sm(-.05, -.42, p.y) - .006 * np.sin(p.x * 55 + 1) * sm(-.05, -.40, p.y) - folds(p, .5, 21, -.05); t = np.abs(r) - .0062; t = smax(t, np.maximum(p.y - .425, -.42 - p.y), .003); t = smax(t, np.abs(p.x) - w, .004); return smax(t, .0 - p.z, .003)
        add(v, (-.20, -.45, -.01), (.20, .45, .26), .0058, 0, .05); z = front(s, -.05, 0) + .030; add(lambda p: p.box((0, -.105, z + .006), (.085, .058, .0060), .004, (.10, 0, 0)), (-.11, -.19, z - .04), (.11, -.02, z + .05), .005, 0, .05, .88); SURF['f'] = lambda p: T(p) - .016
        return out + [strip(s, 0, [(q * .070, .415, z0(.415, .07) + .008), (q * .072, .50, z0(.50, .072) + .004), (q * .068, .565, .010), (q * .050, .588, -.045), (0, .580, -.078)], .020, .006, 1, .05, n=16, stick=.006) for q in (-1, 1)] + [sdf(lambda p: smax(smax(np.abs(T(p) - .021) - .0040, np.abs(p.y - .120) - .009, .002), p.z - .075, .002), (-.22, .10, -.17), (.22, .14, .10), .005, 1, .05), flat(tube(smooth([(-.035, .145, -.140), (0, .122, -.133), (.040, .150, -.142)], 7), .0055, 5), 1, .05), flat(tube(smooth([(0, .122, -.135), (-.016, .05, -.150), (-.024, -.02, -.145)], 6), .0055, 5, 1.4), 1, .05)]
    if kind == 'catcher':
        for i in range(5): y = .470 - i * .083; w = .150 - .010 * i; add(lambda p, y=y, w=w: smax(smax(T(p) - .036, -(T(p) - .012), .005), p.box((0, y, .10), (w, .036, .14), .016), .010), (-.18, y - .06, .0), (.18, y + .06, .21), .0062, 0, .15, .90 if i % 2 else 1); add(lambda p, y=y: p.ell((0, y, front(s, y, 0) + .022), (.026, .022, .010)), (-.05, y - .04, .05), (.05, y + .04, .20), .005, 1, .2)
        add(lambda p: p.mir().ell((.198, .470, .008), (.068, .056, .074)), (-.29, .38, -.09), (.29, .56, .11), .0062, 0, .15); add(lambda p: smax(smax(np.abs(T(p) - .018) - .004, np.minimum(np.abs(p.y - .33) - .013, np.abs(p.y - .18) - .013), .002), p.z - .02, .002), (-.23, .14, -.18), (.23, .37, .05), .0055, 1, .1); return out
    if kind == 'whistle': return [flat(tube(smooth([(-.066, .580, -.01), (-.050, .50, z0(.50, .05) + .004), (-.012, .37, z0(.37, .012) + .004), (0, .345, z0(.345) + .006), (.012, .37, z0(.37, .012) + .004), (.050, .50, z0(.50, .05) + .004), (.066, .580, -.01)], 24), .0028, 4), 3, .1, 1, '#23282a'), sdf(lambda p: smin(p.ell((0, .322, z0(.33) + .012), (.011, .014, .014)), p.box((0, .334, z0(.33) + .026), (.0075, .007, .014), .003), .004), (-.03, .29, z0(.33) - .02), (.03, .36, z0(.33) + .06), .0032, 3, .9, 1, '#d9b25a')]
    if kind == 'towel':
        def path(q): return [(q * .078, .26 if q > 0 else .31, z0(.29, .078) + .010), (q * .082, .40, z0(.40, .082) + .010), (q * .084, .50, z0(.50, .084) + .010), (q * .082, .570, .018), (q * .062, .605, -.045), (0, .608, -.078)]
        A, B = smooth(path(-1), 16), smooth(path(1), 16)[::-1]; P = np.concatenate([A[:-1], B]); return [flat((lambda VQ: VQ)(tube(P, lambda t: .030 - .003 * math.sin(t * PI) + .0015 * math.sin(t * 40), 12, .42, up=(0, 0, 1))), 0, .03, .97), flat(tube(P[1:3], .0312, 12, .42, ends=False), 1, .03), flat(tube(P[-3:-1], .0312, 12, .42, ends=False), 1, .03)]
WEARS = ('whistle', 'towel', 'vest', 'heavy', 'hivis', 'apron', 'catcher', 'pack', 'sling', 'tote', 'waist', 'courier')
def limbs():
    """Skin and sleeve radii around each limb: rows along the length, columns around. Angle 0 is the wearer's left, 90 degrees is forward."""
    n, m = 22, 44; a = np.arange(n + 1) / n * 2 * PI; t = np.linspace(0, 1, m + 1); T, A = np.meshgrid(t, a, indexing='ij'); C, S = np.cos(A), np.sin(A); I = lambda K: np.interp(T, *zip(*K)); r = lambda s: 1 - 1.7 * np.abs(np.sin(s)) ** 1.1; N = lambda f, g, k: noise(C * f, T * g, S * f, k); out = {}
    arm = I([(0, 0), (.012, .030), (.035, .046), (.08, .0550), (.14, .0530), (.24, .0455), (.36, .0425), (.46, .0370), (.52, .0355), (.60, .0400), (.70, .0385), (.84, .0300), (.94, .0252), (1, .0250)]); arm = arm * (1 + .10 * gs(T, .27, .11) * np.maximum(0, S) + .09 * gs(T, .22, .13) * np.maximum(0, -S) + .10 * gs(T, .62, .10) * C ** 2 - .10 * gs(T, .92, .10) * S ** 2 + .07 * gs(T, .50, .035) * np.maximum(0, -S))
    sl = I([(0, 0), (.012, .038), (.035, .057), (.08, .0680), (.14, .0665), (.28, .0590), (.46, .0530), (.55, .0530), (.75, .0480), (.92, .0425), (.965, .0400), (1, .0385)]); fold = .0030 * r(T * 26 + S * 1.5 + N(1.2, 3, 1) * .9) * gs(T, .50, .11) * (.4 + .6 * np.maximum(0, S)) + .0026 * r(T * 30 - C * 1.2 + N(1.4, 4, 2)) * gs(T, .90, .07) + .0024 * r(T * 17 + C * 1.6 + S * .8) * gs(T, .15, .08) + .0018 * N(1.3, 4, 3); out['arm'] = (arm, np.maximum(sl + fold * sm(.0, .06, T), arm * 1.03 + .002 * sm(0, .03, T)))
    leg = I([(0, .086), (.08, .0905), (.22, .0800), (.38, .0630), (.47, .0560), (.52, .0545), (.62, .0560), (.72, .0510), (.86, .0385), (.95, .0340), (1, .0345)]); leg = leg * (1 + .24 * gs(T, .635, .105) * np.maximum(0, -S) ** 1.2 + .07 * gs(T, .20, .15) * np.maximum(0, S) + .06 * gs(T, .485, .035) * np.maximum(0, S) - .06 * gs(T, .66, .15) * np.maximum(0, S) + .05 * gs(T, .22, .14) * np.maximum(0, -S))
    tr = I([(0, .094), (.08, .0985), (.22, .0900), (.40, .0770), (.50, .0730), (.62, .0715), (.80, .0660), (.93, .0640), (1, .0630)]); fold = .0036 * r(T * 24 + S * 1.8 + N(1.2, 3, 4) * .9) * gs(T, .50, .085) * (.45 + .55 * np.maximum(0, -S)) + .0050 * r(T * 32 + C * .9 + S * .7 + N(1.5, 4, 5) * .9) * gs(T, .945, .060) + .0028 * r(T * 16 - S * 1.4 + C) * gs(T, .08, .09) + .0022 * N(1.2, 3, 6) + .0028 * gs(C, 0, .05) * (S > 0) * sm(.1, .3, T); out['leg'] = (leg, np.maximum(tr + fold, leg * 1.03 + .002)); return out
TOPS = ('tee', 'print', 'stripe', 'tank', 'shirt', 'floral', 'polo', 'hoodie', 'jacket', 'blazer', 'uniform', 'jersey', 'track', 'dress')
