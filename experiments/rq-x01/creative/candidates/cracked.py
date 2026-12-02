# Cracked glass: find the cracked panes. A number on a whole pane counts cracked panes around it (8 neighbours, round the corners).
from common import *
from itertools import combinations
def count_solutions(clues, m, wrap, limit=2):
    unknown = [(r,c) for r in range(R) for c in range(C) if (r,c) not in clues]
    sols = []
    for combo in combinations(unknown, m):
        s = set(combo)
        if all(sum(1 for q in nb8(*p, wrap) if q in s) == v for p, v in clues.items()):
            sols.append(s)
            if len(sols) >= limit: break
    return sols
random.seed(5)
for t in range(300):
    m = 5
    mines = set(random.sample([(r,c) for r in range(R) for c in range(C)], m))
    safe = [(r,c) for r in range(R) for c in range(C) if (r,c) not in mines]
    clues = {p: sum(1 for q in nb8(*p) if q in mines) for p in safe}
    order = safe[:]; random.shuffle(order)
    for p in order:
        v = clues.pop(p)
        if len(count_solutions(clues, m, True)) != 1: clues[p] = v
    if len(clues) > 9: continue
    flat = count_solutions(clues, m, False)
    if len(flat) == 1 and flat[0] == mines: continue
    break
print('cracked', sorted(mines), 'clues', len(clues), 'flat solutions', len(flat))
print(show(lambda r,c: str(clues[(r,c)]) if (r,c) in clues else ('x' if (r,c) in mines else '.')))
print('--- puzzle (5 cracked panes)')
print(show(lambda r,c: str(clues[(r,c)]) if (r,c) in clues else '.'))
