import sys, time, traceback; from body import *
J = {}
for c in 'mbfgo': J['face_' + c] = lambda c=c: face_parts(c)
for k in STYLES: J['hair_' + k] = lambda k=k: style(k)
for k in TOPS:
    for s in 'mf': J[f'top_{k}_{s}'] = lambda k=k, s=s: top(k, s)
for k in HIPS:
    for s in 'mf': J[f'hips_{k}_{s}'] = lambda k=k, s=s: hips(k, s)
for k in WEARS:
    for s in 'mf': J[f'wear_{k}_{s}'] = lambda k=k, s=s: wear(k, s)
for k in HATS: J['hat_' + k] = lambda k=k: hat(k)
for k in EXTRAS: J['extra_' + k] = lambda k=k: extra(k)
for k in SHOES: J['shoe_' + k] = lambda k=k: shoe(k)
for k in ('open', 'grip'): J['hand_' + k] = lambda k=k: hand(k)
if __name__ == '__main__':
    t0 = time.time(); want = sys.argv[1:]
    for n, f in J.items():
        if want and not any(n.startswith(w) for w in want): continue
        try: t = time.time(); P = [q for q in f() if q]; print(n, len(P), sum(len(q[1]) for q in P), round(time.time() - t, 1), 'EMPTY' if any(len(q[1]) == 0 for q in P) else '')
        except Exception as e: print('FAIL', n, repr(e)); traceback.print_exc(limit=-2)
    print(round(time.time() - t0))
