exec(open('shikaku.py').read().split("random.seed(3)")[0])
import random
random.seed(3)
exec(open('shikaku.py').read().split("random.seed(3)")[1].split("lab = {}")[0])
RS = rects(True)
cand = {p: [rc for rc in RS if p in rc and len(rc) == a and sum(1 for q in clues if q in rc) == 1] for p, a in clues.items()}
cells = [(r, c) for r in range(R) for c in range(C)]
step = 0
changed = True
while changed:
    changed = False
    # forced cells: covered by every candidate of a clue
    for p in clues:
        core = set.intersection(*[set(x) for x in cand[p]])
        for q in clues:
            if q == p: continue
            before = len(cand[q]); cand[q] = [x for x in cand[q] if not (set(x) & core)]
            if len(cand[q]) < before:
                step += 1; changed = True
                print(step, f'clue {clues[q]}@{q}: cells {sorted(core)} belong to clue {clues[p]}@{p} -> {len(cand[q])} options left')
    # coverage: a cell coverable by only one clue's candidates -> that clue must cover it
    for cell in cells:
        owners = [p for p in clues if any(cell in x for x in cand[p])]
        if len(owners) == 1:
            p = owners[0]; before = len(cand[p]); cand[p] = [x for x in cand[p] if cell in x]
            if len(cand[p]) < before:
                step += 1; changed = True
                print(step, f'cell {cell} can only be covered by {clues[p]}@{p} -> {len(cand[p])} options left')
print({clues[p]: len(v) for p, v in cand.items()})
