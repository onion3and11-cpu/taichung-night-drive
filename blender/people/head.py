from sculpt import *
# Five faces share one skull above the brows, so hair and hats fit everyone.
FACES = {
 'm': dict(jaw=.95, chin=1.0, cheek=1.0, brow=1.0, nose=1.0, lip=1.0, eye=1.0, len=.005, age=0, soft=0),
 'b': dict(jaw=1.13, chin=1.12, cheek=.95, brow=1.25, nose=1.16, lip=.95, eye=.94, len=.002, age=.35, soft=0),
 'f': dict(jaw=.80, chin=.80, cheek=1.05, brow=.35, nose=.84, lip=1.22, eye=1.10, len=.009, age=0, soft=.7),
 'g': dict(jaw=.85, chin=.78, cheek=1.18, brow=.25, nose=.82, lip=1.15, eye=1.12, len=.012, age=0, soft=1),
 'o': dict(jaw=1.04, chin=1.05, cheek=.92, brow=1.1, nose=1.22, lip=.78, eye=.88, len=.004, age=1, soft=0)}
EYE = np.array([.0315, .0060, .0745]); ER = .0126
def skull(p):
    """Cranium only: the shape that hats and hair wrap."""
    x, y, z = np.abs(p.x) / .0775, (p.y - .026) / .0915, (p.z + .010) / .0995; e = 2.45; k = (x ** e + np.abs(y) ** e + np.abs(z) ** e) ** (1 / e); g = .090
    return smin((k - 1) * g * np.clip(.9 + .1 * k, .9, 1.4), p.ell((0, .006, .014), (.0705, .078, .0775)), .03)
def head(p, k, eyes=True, detail=True):
    q = p.mir(); L = k['len']; d = skull(p)
    jaw = q.chain([(.054, -.012, -.002), (.0505 * k['jaw'], -.058 + L, .006), (.030 * k['jaw'], -.090 + L, .042), (0, -.100 + L, .062)], [.018, .0165, .0155, .0165]); d = smin(d, jaw, .040)
    d = smin(d, p.ell((0, -.045 + L * .5, .034), (.0515, .058, .050)), .034)                          # lower face
    d = smin(d, p.ell((0, -.1025 + L, .0675), (.0165 * k['chin'], .0125, .0125 * k['chin'])), .022)    # chin
    d = smin(d, q.ell((.0455, -.0135, .0520), (.0165, .0125, .0170 * k['cheek'])), .026)                # cheekbone
    d = smin(d, q.ell((.030, -.040, .058), (.017, .018, .013 + .003 * k['soft'])), .03)
    d = smin(d, q.chain([(.006, .0245, .0835), (.026, .0290, .0800), (.047, .0235, .0620)], [.0060, .0066, .0050]) + (1 - k['brow']) * .0022, .018)   # brow
    if detail:
        d = smax(d, -q.ell((.0315, .0050, .0920), (.0195, .0105, .0135)), .016)                       # eye hollow
        n = k['nose']; d = smin(d, p.chain([(0, .0230, .0815), (0, .0070, .0885), (0, -.0130, .0985), (0, -.0235, .1015 + .002 * (n - 1))], [.0050, .0054 * n, .0072 * n, .0092 * n]), .0115)
        d = smin(d, q.ell((.0098 * n, -.0265, .0945), (.0062 * n, .0058, .0078)), .0062); d = smin(d, p.cap((0, -.0305, .0955), (0, -.0345, .0880), .0042, .003), .006); d = smax(d, -q.ell((.0056 * n, -.0335, .0975), (.0032, .0036, .0052)), .0026)
        # mouth: cushion, two lips and the line between them
        l = k['lip']; d = smin(d, p.ell((0, -.0560, .0765), (.0265, .0200, .0150)), .016); my = -.0560
        up = smin(q.chain([(.0035, my + .0033, .0938), (.0125, my + .0024, .0898), (.0235, my + .0002, .0800)], [.0036 * l, .0031 * l, .0013]), p.sph((0, my + .0022, .0920), .0030 * l), .004); lw = q.chain([(0, my - .0050, .0918), (.0110, my - .0043, .0890), (.0225, my - .0008, .0802)], [.0046 * l, .0039 * l, .0014]); d = smin(d, up, .0045); d = smin(d, lw, .0045)
        d = smax(d, -q.chain([(0, my - .0003, .0985), (.0120, my - .0002, .0945), (.0252, my + .0006, .0835)], [.0011, .0011, .0009]), .0018); d = smax(d, -p.cap((0, -.0385, .0960), (0, -.0475, .0955), .0022, .0026), .005)
        d = d + .0016 * gs(p.y, -.0745, .0060) * gs(p.x, 0, .016) * sm(.05, .08, p.z)
        if k['age']: a = k['age']; d = d + a * (.0022 * gs(q.x - .020 - (-.030 - p.y) * .42, 0, .0030) * sm(-.022, -.034, p.y) * sm(-.072, -.058, p.y) * sm(.05, .07, p.z) + .0010 * gs(q.x, .031, .014) * gs(p.y, -.0095, .0022) * sm(.05, .07, p.z) + .0005 * np.sin(p.y * 900) * gs(p.y, .055, .012) * gs(p.x, 0, .035) * sm(.05, .07, p.z)); d = smin(d, q.ell((.042, -.066, .040), (.012, .016, .012)), .02) if a > .9 else d
        # eyelids: a shell around the ball with an almond opening
        e = k['eye']; ex, ey, ez = EYE; ball = q.sph(EYE, ER); X, Y = q.x - ex, p.y - ey - (q.x - ex) * .10; w = .0148; t = np.clip(1 - (X / w) ** 2, 0, 1); top = .0060 * e * t ** .55 * (1 - .10 * X / w); bot = -.0044 * e * t ** .7; lid = q.sph(EYE, ER + .0014); gap = np.maximum(np.maximum(Y - top, bot - Y), np.abs(X) - w); lid = smax(lid, -gap, .0022); d = smin(d, lid, .0050); front = (p.z > ez - .002); cut = np.where(front, gap, 1.); d = smax(d, -np.maximum(cut, ball - .008), .0022)
        d = d - .0011 * gs(Y, top + .0042, .0013) * gs(X, 0, .015) * front * 0 + .0011 * gs(Y - top, .0052, .0011) * sm(.017, .010, np.abs(X)) * front
    # ear: bowl, rim, inner fold and lobe
    E = (.0775, .0000, -.010); u = q.z - E[2]; v = p.y - E[1]; o = q.x - E[0] + u * .42; ear = F(o, v + u * .22, u); b = ear.ell((.004, 0, 0), (.0045, .0275, .0160)); rim = np.abs(np.sqrt((ear.y / .0275) ** 2 + (ear.z / .0165) ** 2) - .86) * .018; b = smin(b, np.sqrt(rim ** 2 + (ear.x - .0085) ** 2) - .0028, .004); b = smax(b, -ear.ell((.0115, .001, .0035), (.0055, .0150, .0085)), .003); b = smin(b, ear.ell((.0065, -.0245, .0065), (.0040, .0070, .0055)), .005); b = smin(b, ear.cap((.0055, .010, -.004), (.0065, -.012, -.0055), .0024), .003); d = smin(d, b, .006)
    neck = p.chain([(0, -.050, -.018), (0, -.120, -.022), (0, -.235, -.036)], [.0500, .0465, .0540]); nk = q.chain([(.050, -.060, -.024), (.016, -.205, .012)], [.0095, .0100]); neck = smin(neck, nk, .022)
    if k['soft'] < .5: neck = smin(neck, p.ell((0, -.140, .0225), (.0075, .012, .0075)), .012)
    else: neck = neck + .0075
    d = smin(d, neck, .026); return d

# ---- pieces: every piece is (V, Q, zone, gloss, shade) with zones 0 skin, 1 hair, 2 spare, 3 own colour ----
def lin(h): h = h.lstrip('#'); c = np.array([int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]); return np.where(c <= .04045, c / 12.92, ((c + .055) / 1.055) ** 2.4)
def tube(P, R, sides=6, flat=1.0, up=(0, 0, 1), ends=True):
    P = np.array(P, float); n = len(P); T = np.gradient(P, axis=0); T /= np.linalg.norm(T, axis=1)[:, None]; R = np.array([R(i / (n - 1)) for i in range(n)]) if callable(R) else np.broadcast_to(np.array(R, float), (n,)); V = []
    for i in range(n):
        a = np.cross(T[i], up); a = a / max(1e-9, np.linalg.norm(a)); b = np.cross(a, T[i])
        for k in range(sides): t = k / sides * 2 * PI + PI / sides; V.append(P[i] + a * math.cos(t) * R[i] + b * math.sin(t) * R[i] * flat)
    Q = [(i * sides + k, i * sides + (k + 1) % sides, (i + 1) * sides + (k + 1) % sides, (i + 1) * sides + k) for i in range(n - 1) for k in range(sides)]
    if ends:
        for e, i in ((0, 0), (1, n - 1)): V.append(P[i]); c = len(V) - 1; Q += [((c, i * sides + (k + 1) % sides, i * sides + k, i * sides + k) if not e else (c, i * sides + k, i * sides + (k + 1) % sides, i * sides + (k + 1) % sides)) for k in range(sides)]
    return np.array(V), np.array(Q)
def ballmesh(c, r, nu=16, nv=10, squash=(1, 1, 1)):
    V, Q = [], []
    for j in range(nv + 1):
        for i in range(nu): a, b = i / nu * 2 * PI, j / nv * PI; V.append((c[0] + r * squash[0] * math.sin(b) * math.cos(a), c[1] + r * squash[1] * math.sin(b) * math.sin(a), c[2] + r * squash[2] * math.cos(b)))
    for j in range(nv):
        for i in range(nu): Q.append((j * nu + i, (j + 1) * nu + i, (j + 1) * nu + (i + 1) % nu, j * nu + (i + 1) % nu))
    return np.array(V), np.array(Q)
def almond(k, s, up, lift=.0012):
    """A point on the lid edge; s runs from the inner corner (-1) to the outer (1)."""
    e = k['eye']; w = .0146; t = max(0, 1 - s * s); y = (.0060 * e * t ** .55 * (1 - .10 * s) if up else -.0044 * e * t ** .7) + w * s * .10; x = w * s; r = ER + lift; return np.array([EYE[0] + x, EYE[1] + y, EYE[2] + math.sqrt(max(1e-8, r * r - x * x * .92 - y * y))])
def skin_shade(V, k, kind):
    x, y, z = V.T; ax = np.abs(x); L = k['len']; girl = k['soft'] > .5; f = sm(.02, .06, z); c = np.ones((len(V), 3))
    def mul(m, t): nonlocal c; c = c * (1 + m[:, None] * (np.array(t) - 1))
    mul(gs(ax, .044, .017) * gs(y, -.022, .016) * f * (.8 if girl else .45), (1.02, .80, .76)); mul(gs(x, 0, .012) * gs(y, -.026, .012) * sm(.085, .10, z) * .6, (1.0, .82, .78)); mul(gs(ax, .031, .018) * gs(y, .001, .009) * f, (.86, .76, .74)); mul(sm(.068, .080, ax) * gs(z, -.008, .025) * gs(y, 0, .03), (1.0, .78, .72))
    lip = 0 * gs(y + .0555, 0, .0068 * (.8 + .25 * k['lip'])) * sm(.0265, .0175, ax) * sm(.070, .078, z); mul(np.clip(lip * 1.35, 0, 1), (.84, .44, .42) if girl else (.86, .60, .55))
    if not girl and kind != 'o': mul(sm(-.020, -.050, y) * sm(.10, .02, np.abs(z - .03)) * sm(-.128 + L, -.105 + L, y) * .75 * (1 - lip), (.80, .82, .84))
    if k['age']: mul(np.full(len(V), k['age'] * .8), (.95, .93, .92))
    mul(sm(-.100 + L, -.135, y) * .85, (.80, .72, .70)); return c * (1 + .025 * noise(x * 60, y * 60, z * 60, 3)[:, None])
def face_parts(kind, h=.0016):
    k = FACES[kind]; V, Q = nets(lambda p: head(p, k), (-.10, -.232, -.125), (.10, .135, .125), h); out = [(V, Q, 0, .30, skin_shade(V, k, kind))]; girl = k['soft'] > .5
    for s in (1, -1):
        m = np.array([s, 1, 1]); fl = (lambda Q: Q) if s > 0 else (lambda Q: Q[:, ::-1])
        v, q = ballmesh(EYE, ER, 18, 12, (1.16, .99, 1)); out.append((v * m, fl(q), 3, .85, np.array([.80, .77, .72]) * (1 - .35 * gs(v[:, 1], EYE[1] + .010, .006))[:, None]))
        v, q = ballmesh((EYE[0], EYE[1] + .0004, EYE[2] + ER - .0200), .019, 20, 14, (1, .78, 1)); X = np.abs(v[:, 0] - EYE[0]); w = sm(.0098, .0138, X)[:, None]; out.append((v * m, fl(q), 3, .7, np.array([.76, .71, .67]) * (1 - w) + np.array([.66, .38, .35]) * w))   # fills the corners of the eye
        look = np.array([-.03, -.015, 1.0]); look /= np.linalg.norm(look)
        for r, d, col, g in ((.0063, .0007, '#40281b', .25), (.0030, .0011, '#070505', .2)):
            v = [EYE + look * (ER + d + .0004)]; a = np.cross(look, (0, 1, 0)); b = np.cross(a, look); n = 16; v += [EYE + (look * math.sqrt(max(0, (ER + d) ** 2 - r * r)) + (a * math.cos(t) + b * math.sin(t)) * r) for t in np.arange(n) / n * 2 * PI]; v = np.array(v); q = np.array([(0, 1 + i, 1 + (i + 1) % n, 1 + (i + 1) % n) for i in range(n)]); n0 = np.cross(v[1] - v[0], v[2] - v[0]); q = q if n0[2] > 0 else q[:, [0, 2, 1, 1]]; c = np.tile(lin(col), (len(v), 1)); c[0] *= 1.6; out.append((v * m, fl(q), 3, g, c))
        gl = EYE + look * (ER + .0018) + np.array([.0016 * s, .0022, 0]); v, q = ballmesh(gl, .0010, 6, 4, (1, 1, .4)); out.append((v * m, fl(q), 3, 0, np.tile([3.2, 3.2, 3.2], (len(v), 1))))
        S = np.linspace(-1, 1, 11); up = [almond(k, t, True) for t in S]; lo = [almond(k, t, False) for t in S]
        v, q = tube(up, lambda t: .0017 * (.6 + .4 * math.sin(t * PI)), 6); out.append((v * m, fl(q), 0, .25, np.tile([.80, .68, .64], (len(v), 1)))); v, q = tube(lo, lambda t: .0013 * (.6 + .4 * math.sin(t * PI)), 5); out.append((v * m, fl(q), 0, .30, np.tile([.90, .70, .66], (len(v), 1))))
        P = [p + np.array([0, -.0004, .0014]) for p in up]; P = P + [P[-1] + np.array([.0022, .0012 if girl else -.0004, -.0014])]; v, q = tube(P, lambda t: (.0011 if girl else .00065) * (.35 + t * .9) * (1 if t < .93 else .3), 4, .9); out.append((v * m, fl(q), 3, .1, np.tile(lin('#17100e'), (len(v), 1))))
        fo = [almond(k, t, True, .0022) + np.array([0, .0042 - .0010 * abs(t), -.0002]) for t in np.linspace(-.9, 1.05, 9)]; v, q = tube(fo, lambda t: .0010 * math.sin(max(.05, t) * PI) + .0002, 4); out.append((v * m, fl(q), 0, .2, np.tile([.62, .48, .45], (len(v), 1)))) if kind not in 'o' else None
    return out
