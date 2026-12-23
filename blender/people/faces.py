"""Paints the fine detail of the five faces: lips, brows, lashes, pores and creases. Top row: colour. Bottom row: brow hair (red), lip gloss (green), relief (blue).
   python3 faces.py <out.webp>   Each tile covers x -.064..+.064, y -.112...+.080 of the head and is laid on from the front."""
import sys, cv2, numpy as np, math
from head import *
W, H = 320, 480; X0, X1, Y0, Y1 = -.064, .064, -.112, .080
def tile(kind):
    k = FACES[kind]; girl = k['soft'] > .5; L = k['len']; xs = np.linspace(X0, X1, W); ys = np.linspace(Y1, Y0, H); x, y = np.meshgrid(xs, ys)
    zs = np.linspace(.118, .0, 60); z = np.full(x.shape, .0); hit = np.zeros(x.shape, bool); prev = None
    for q in zs:   # walk in from the front until the skin is met
        d = head(F(x, y, np.full(x.shape, q)), k)
        if prev is not None: n = (d < 0) & ~hit; z = np.where(n, q + (zs[0] - zs[1]) * (-d) / np.maximum(1e-9, prev - d), z); hit |= n
        prev = d
    ax = np.abs(x); c = np.ones((H, W, 3)); rng = np.random.default_rng(len(kind) + ord(kind[0]))
    def mul(m, t): nonlocal c; c = c * (1 + np.clip(m, 0, 1)[..., None] * (np.array(t) - 1))
    zf = np.where(hit, z, .0).astype(np.float32); cav = np.zeros(x.shape)
    for s, a in ((1.6, 260), (4, 110), (9, 34)): cav += np.clip((cv2.GaussianBlur(zf, (0, 0), s) - zf) * a, -.10, .45) * (.8 if girl else 1.05)
    cav *= hit & (z > .035); c = c * (1 - np.clip(cav, -.05, .5)[..., None] * np.array([.62, .80, .84]))
    n1 = cv2.GaussianBlur(rng.normal(size=(H, W)), (0, 0), .9); n1 /= n1.std(); n2 = cv2.GaussianBlur(rng.normal(size=(H, W)), (0, 0), 7); n2 /= n2.std(); n3 = cv2.GaussianBlur(rng.normal(size=(H, W)), (0, 0), 18); n3 /= n3.std()
    pore = .5 if girl else 1; c = c * (1 + (n1 * .016 * pore + n2 * .012)[..., None] * np.array([.7, 1, 1.05]) + (n3 * .018)[..., None] * np.array([-.2, 1, .8]))
    # lips
    my = -.0561; hw = .0238 * (1.02 if girl else 1.06); t = np.clip(1 - (ax / hw) ** 2, 0, 1); l = k['lip']; mid = my + .0006 * (ax / hw) ** 2 * 2 - .0004 * gs(ax, .006, .005)
    top = mid + (.0058 * l) * t ** .62 * (1 - .20 * gs(ax, 0, .0026)) * (1 + .10 * gs(ax, .0055, .004)); bot = mid - (.0080 * l) * t ** .58
    soft = .0009 if girl else .0014; up = sm(top + soft, top - soft, y) * sm(mid - .0004, mid + .0004, y) * sm(hw, hw - .003, ax); lo = sm(bot - soft, bot + soft, y) * sm(mid + .0004, mid - .0004, y) * sm(hw, hw - .003, ax); lines = 1 + .10 * np.sin(x * 5200 + 2.4 * np.sin(x * 900) + y * 300) * (.5 + .5 * n1 / 2)
    A, B = (((.76, .34, .35), (.86, .43, .43)) if girl else ((.76, .52, .48), (.85, .60, .55)) if kind != 'o' else ((.80, .58, .55), (.86, .66, .62))); mul(up * lines, A); mul(lo * lines, B); c = c * (1 + (gs(y, mid - .0044 * l, .0016) * lo * .16)[..., None])
    mul(gs(y, mid, .00085) * sm(hw + .001, hw - .004, ax) * .95, (.30, .16, .15)); mul(gs(y, mid + .0002, .0022) * gs(ax, hw, .0022) * .55, (.55, .40, .38)); mul(gs(y, bot - .0022, .0022) * gs(x, 0, .011) * .40, (.72, .62, .60)); gloss = np.clip(up * .5 + lo, 0, 1) * (1 if girl else .45)
    # nostrils and the crease beside them
    n = k['nose']; mul(sm(1.25, .75, np.hypot((ax - .0060 * n) / .0034, (y + .0334) / .0019)) * .9, (.26, .14, .13)); mul(gs(np.hypot((ax - .0148 * n), (y + .0265) * .8), .0, .0030) * .35, (.72, .52, .50)); mul(gs(ax, 0, .013) * gs(y, -.024, .010) * .35, (1.0, .84, .81))
    # eyes: lash line, crease and a little shadow
    e = k['eye']; ex, ey, _ = EYE; X = ax - ex; Yy = y - ey - X * .10; w = .0148; t = np.clip(1 - (X / w) ** 2, 0, 1); lt = .0060 * e * t ** .55 * (1 - .10 * X / w); lb = -.0044 * e * t ** .7; io = sm(w + .0030, w - .001, np.abs(X + (-.001 if girl else 0)))
    mul(gs(Yy, lt + .0007, .0011 if girl else .0009) * io * (.95 if girl else .75), (.22, .15, .14)); mul(gs(Yy, lb - .0004, .0008) * io * (.55 if girl else .35), (.45, .30, .28)); mul(gs(Yy, lt + .0046, .0010) * sm(w + .002, w - .004, np.abs(X)) * .55, (.55, .40, .36)); mul(gs(Yy, lt + .0030, .0040) * sm(w + .005, w - .003, np.abs(X)) * (.42 if girl else .22), (.78, .56, .52) if girl else (.80, .68, .64)); mul(gs(Yy, lb - .0050, .0032) * sm(w, .0, np.abs(X)) * (.20 + .35 * k['age']), (.78, .66, .68))
    if girl: mul(gs(ax, .040, .013) * gs(y, -.020, .013) * .42, (1.0, .72, .70)); mul(((X > w - .003) & (X < w + .0042)) * gs(Yy, (X - w) * .55 + .0006, .0007) * .85, (.2, .14, .13))
    if kind in 'mb': S = rng.random((H, W)); st = cv2.GaussianBlur((S > .80).astype(np.float32), (0, 0), .7) * 1.5; area = np.maximum(sm(-.058, -.078, y) * sm(-.112, -.095, y), gs(y, -.0425, .0050) * sm(.026, .016, ax)); area = np.maximum(area, sm(.030, .046, ax) * sm(-.018, -.05, y)) * (1 - up) * (1 - lo); mul(area * (.35 + .65 * st) * (.42 if kind == 'm' else .75), (.55, .55, .58))
    if k['age']:
        for q in range(int(70 * k['age'])): px, py, r = rng.uniform(-.055, .055), rng.uniform(-.09, .072), rng.uniform(.0005, .0015); mul(gs(np.hypot(x - px, y - py), 0, r) * .28, (.62, .46, .38))
        for yy in (.047, .0555, .064): mul(gs(y, yy + .0016 * np.cos(x * 60) + .0006 * np.sin(x * 260 + yy * 900), .0007) * sm(.042, .020, ax) * .40 * k['age'], (.62, .46, .42))
        for a in (-.5, 0, .5): mul(gs(y - ey - .001 - (ax - .049) * a, 0, .0005) * sm(.047, .050, ax) * sm(.060, .054, ax) * .45 * k['age'], (.60, .44, .40))
    # brow hairs, drawn three times larger and shrunk
    S = 3; M = np.zeros((H * S, W * S), np.uint8); px = lambda u, v: (int(((u - X0) / (X1 - X0) * W * S) * 16), int(((Y1 - v) / (Y1 - Y0) * H * S) * 16)); full = .55 + .45 * k['brow']; thick = (.0043 if not girl else .0029) * (.7 + .3 * k['brow']); rs = np.random.default_rng(7)
    for i in range(int(330 * (1.15 if not girl else .95) * (.75 if kind == 'o' else 1))):
        t = rs.random() ** .92; bx = .0118 + .0368 * t; arc = .0262 + .0066 * math.sin(min(1, t * 1.4) * PI * .58) - .0085 * max(0, t - .60) * 1.7; half = thick * (1.0 - .72 * max(0, t - .35) / .65) * (.75 + .25 * min(1, t * 6)); v = rs.uniform(-1, 1); by = arc + .0008 * (1 - t) ** 2 + v * half * (.8 - .25 * (1 - t) ** 3); a = (.80 * (1 - t) ** 1.7 - .26 * t) - v * .26 + rs.normal() * .10; ln = (.0068 if not girl else .0054) * (1 - .35 * t) * rs.uniform(.7, 1.1)
        for m in (1, -1): p0 = px(bx * m, by - math.sin(a) * ln * .4); p1 = px((bx + math.cos(a) * ln * .5) * m, by + math.sin(a) * ln * .25); p2 = px((bx + math.cos(a) * ln) * m, by + math.sin(a) * ln * .45); cv2.polylines(M, [np.array([p0, p1, p2], np.int32)], False, int(150 + 90 * rs.random()), 1 if girl else 2, cv2.LINE_AA, 4)
    brow = cv2.resize(M, (W, H), interpolation=cv2.INTER_AREA) / 255.; base = np.zeros((H, W)); t = np.clip((ax - .0125) / .0368, 0, 1); arc = .0262 + .0066 * np.sin(np.minimum(1, t * 1.4) * PI * .58) - .0085 * np.maximum(0, t - .60) * 1.7; base = gs(y - arc, 0, thick * (1 - .7 * np.maximum(0, t - .35) / .65)) * sm(.0105, .0165, ax) * sm(.051, .044, ax) * .34; brow = np.clip(np.maximum(brow * 1.15, base) * (.90 if not girl else .82), 0, 1)
    edge = sm(.0635, .054, ax) * sm(Y0 + .001, Y0 + .012, y) * sm(Y1 - .001, Y1 - .012, y); c = 1 + (np.clip(c, 0, 1.25) - 1) * edge[..., None]
    to8 = lambda v: np.clip(np.sqrt(np.clip(v, 0, 1.25) / 1.25) * 255 + .5, 0, 255).astype(np.uint8)   # square root keeps the darks clean
    relief = np.clip(.5 + n1 * .07 * pore - np.clip(cav, 0, .5) * .3 + (lines - 1) * (up + lo) * 1.2, 0, 1) * edge + .5 * (1 - edge)
    return to8(c)[..., ::-1], np.dstack([relief, gloss * edge, brow * edge])
if __name__ == '__main__':
    T = [tile(k) for k in 'mbfgo']; A = np.vstack([np.hstack([t[0] for t in T]), np.hstack([(t[1] * 255).astype(np.uint8) for t in T])]); cv2.imwrite(sys.argv[1], A, [cv2.IMWRITE_WEBP_QUALITY, 88])
