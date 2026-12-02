from common import *
mines = {(0, 8), (1, 2), (2, 1), (2, 5), (2, 7)}
clues = {(0,0):1,(0,1):1,(0,5):0,(0,7):1,(1,7):2,(2,0):1,(2,2):2,(2,6):2,(2,8):1}
state = {}  # cell -> 'x' or 'o'
unknown = lambda: [(r,c) for r in range(R) for c in range(C) if (r,c) not in clues and (r,c) not in state]
step = 0; changed = True
while changed:
    changed = False
    cons = []
    for p, v in clues.items():
        u = [q for q in nb8(*p) if q not in clues and q not in state]
        k = v - sum(1 for q in nb8(*p) if state.get(q) == 'x')
        cons.append((p, frozenset(u), k))
    for p, u, k in cons:
        if u and k == 0:
            for q in u: state[q] = 'o'
            step += 1; print(step, f'{clues[p]} at {p}: all its open neighbours whole -> {sorted(u)}'); changed = True; break
        if u and k == len(u):
            for q in u: state[q] = 'x'
            step += 1; print(step, f'{clues[p]} at {p}: needs all -> cracked {sorted(u)}'); changed = True; break
    if changed: continue
    for p, u, k in cons:
        for p2, u2, k2 in cons:
            if p != p2 and u and u < u2 and u2 - u:
                d, dk = u2 - u, k2 - k
                if dk == 0:
                    for q in d: state[q] = 'o'
                    step += 1; print(step, f'{clues[p2]} at {p2} minus {clues[p]} at {p}: {sorted(d)} whole'); changed = True; break
                if dk == len(d):
                    for q in d: state[q] = 'x'
                    step += 1; print(step, f'{clues[p2]} at {p2} minus {clues[p]} at {p}: {sorted(d)} cracked'); changed = True; break
        if changed: break
    if changed: continue
    left = 5 - sum(1 for v in state.values() if v == 'x'); u = unknown()
    if u and left == 0:
        for q in u: state[q] = 'o'
        step += 1; print(step, 'all 5 found: rest whole'); changed = True
print('solved' if all(state.get(q) == ('x' if q in mines else 'o') for q in [(r,c) for r in range(R) for c in range(C) if (r,c) not in clues]) and not unknown() else f'stuck, unknown {unknown()}')
