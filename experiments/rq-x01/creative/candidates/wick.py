# Wick: draw one unbroken wick through every pane, passing the numbered panes in order (start at 1, end at the highest).
from common import *
import sys; sys.setrecursionlimit(10000)
cells = [(r,c) for r in range(R) for c in range(C)]
def ham_paths(way, wrap, limit=2):
    order = sorted(way, key=lambda p: way[p]); start = order[0]; last = way[order[-1]]
    sols = []; path = [start]; seen = {start}
    def rec(nextnum):
        if len(sols) >= limit: return
        cur = path[-1]
        if len(path) == len(cells):
            if way.get(cur) == last: sols.append(tuple(path))
            return
        for q in nb4(*cur, wrap):
            if q in seen: continue
            if q in way and way[q] != nextnum: continue
            nn = nextnum + 1 if q in way else nextnum
            if q in way and way[q] == last and len(path) + 1 != len(cells): continue
            # prune: unseen must stay connected
            seen.add(q); path.append(q)
            rest = [p for p in cells if p not in seen]
            if rest:
                st = [rest[0]]; vis = {rest[0]}
                while st:
                    x = st.pop()
                    for y in nb4(*x, wrap):
                        if y not in seen and y not in vis: vis.add(y); st.append(y)
                ok = len(vis) == len(rest)
            else: ok = True
            if ok: rec(nn)
            seen.discard(q); path.pop()
    rec(2)
    return sols
def random_ham():
    while True:
        s = random.choice(cells); path = [s]; seen = {s}
        def rec():
            if len(path) == len(cells): return True
            opts = [q for q in nb4(*path[-1]) if q not in seen]; random.shuffle(opts)
            opts.sort(key=lambda q: len([x for x in nb4(*q) if x not in seen]))
            for q in opts:
                seen.add(q); path.append(q)
                if rec(): return True
                seen.discard(q); path.pop()
            return False
        if rec(): return path
random.seed(9)
for t in range(400):
    path = random_ham()
    if sum(1 for i in range(len(path)-1) if abs(path[i][1]-path[i+1][1]) == C-1) < 2: continue  # wick must cross the back seam
    idx = sorted(random.sample(range(1, len(path)-1), random.choice([5,6,7])))
    way = {path[0]: 1}
    for j, i in enumerate(idx): way[path[i]] = j + 2
    way[path[-1]] = len(idx) + 2
    s = ham_paths(way, True)
    if len(s) == 1:
        f = ham_paths(way, False)
        if len(f) == 0 or (len(f) == 1 and f[0] != s[0]): break
    f = None
print('waypoints', way, 'flat solutions', f if f is None else len(f))
pos = {p: i for i, p in enumerate(path)}
print(show(lambda r,c: str(way[(r,c)]) if (r,c) in way else '.'))
print('--- order along the wick')
print(show(lambda r,c: chr(ord('a') + pos[(r,c)]) if pos[(r,c)] < 26 else 'Z'))
