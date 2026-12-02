# Glassmaker: Shikaku on the unwrapped 3-face lantern. Rectangles may continue round a corner (columns wrap).
from common import *
def rects(wrap):
    out = []
    for r0 in range(R):
        for h in range(1, R - r0 + 1):
            for c0 in range(C):
                for w in range(1, C + 1):
                    if not wrap and c0 + w > C: break
                    if w == C: continue
                    cells = frozenset((r, (c0 + j) % C) for r in range(r0, r0 + h) for j in range(w))
                    out.append(cells)
    return list(set(out))
def solve(clues, wrap, limit=3):
    RS = rects(wrap)
    cand = {}
    for p, a in clues.items():
        cand[p] = [rc for rc in RS if p in rc and len(rc) == a and sum(1 for q in clues if q in rc) == 1]
    order = sorted(clues, key=lambda p: len(cand[p]))
    sols = []
    def rec(i, used, chosen):
        if len(sols) >= limit: return
        if i == len(order):
            if len(used) == R * C: sols.append(tuple(chosen))
            return
        for rc in cand[order[i]]:
            if used & rc: continue
            chosen.append(rc); rec(i + 1, used | rc, chosen); chosen.pop()
    rec(0, frozenset(), [])
    return sols
def random_partition():
    grid = {}
    RS = rects(True)
    cells = [(r, c) for r in range(R) for c in range(C)]
    while len(grid) < R * C:
        free = [p for p in cells if p not in grid]
        p = free[0]
        opts = [rc for rc in RS if p in rc and not any(q in grid for q in rc) and 2 <= len(rc) <= 6]
        if not opts: opts = [frozenset([p])]
        rc = random.choice(opts)
        for q in rc: grid[q] = rc
    return set(grid.values())
random.seed(3)
for t in range(5000):
    part = random_partition()
    if any(len(x) == 1 for x in part) or len(part) > 7: continue
    clues = {random.choice(sorted(rc)): len(rc) for rc in part}
    s = solve(clues, True)
    if len(s) != 1: continue
    f = solve(clues, False)
    if len(f) == 1: continue
    sol = s[0]; break
lab = {}
for i, rc in enumerate(sol):
    for q in rc: lab[q] = 'ABCDEFGH'[i]
print('flat solutions:', len(f), 'regions', len(sol))
print(show(lambda r, c: str(clues[(r, c)]) if (r, c) in clues else '.'))
print('---')
print(show(lambda r, c: lab[(r, c)]))
RS = rects(True)
for p, a in clues.items():
    cand = [rc for rc in RS if p in rc and len(rc) == a and sum(1 for q in clues if q in rc) == 1]
    print(p, a, len(cand), [sorted(x) for x in cand][:6])
