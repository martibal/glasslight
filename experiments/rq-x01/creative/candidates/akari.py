# Ring light: Akari on the unwrapped 3-face lantern (rows wrap around the faces).
from common import *
def solve(walls, nums, wrap, limit=3):
    cells = [(r,c) for r in range(R) for c in range(C) if (r,c) not in walls]
    def seen(r, c):
        s = set()
        for dr, dc in ((1,0),(-1,0),(0,1),(0,-1)):
            rr, cc = r, c
            for _ in range(C):
                rr += dr; cc += dc
                if not (0 <= rr < R): break
                if wrap: cc %= C
                elif not (0 <= cc < C): break
                if (rr, cc) in walls or (rr, cc) == (r, c): break
                s.add((rr, cc))
        return s
    S = {p: seen(*p) for p in cells}
    sols = []
    def ok_nums(lights, final):
        for w, n in nums.items():
            cnt = sum(1 for q in nb4(*w, wrap) if q in lights)
            und = sum(1 for q in nb4(*w, wrap) if q not in walls)
            if cnt > n: return False
            if final and cnt != n: return False
        return True
    def rec(i, lights):
        if len(sols) >= limit: return
        if not ok_nums(lights, False): return
        if i == len(cells):
            lit = set(lights)
            for l in lights: lit |= S[l]
            if all(p in lit for p in cells) and ok_nums(lights, True): sols.append(frozenset(lights))
            return
        p = cells[i]
        if not any(q in lights for q in S[p]):
            lights.add(p); rec(i+1, lights); lights.discard(p)
        rec(i+1, lights)
    rec(0, set())
    return sols
random.seed(7)
best = None
for t in range(4000):
    walls = set(random.sample([(r,c) for r in range(R) for c in range(C)], random.randint(4,6)))
    nums = {w: None for w in walls}
    # numbers on some walls from a random valid configuration found later; start: pick numbers by trial
    for w in list(walls):
        if random.random() < 0.5: del nums[w]
    nums = {w: random.randint(0,2) for w in nums}
    s = solve(walls, nums, True)
    if len(s) != 1: continue
    f = solve(walls, nums, False)
    if len(f) == 1 and f[0] == s[0]: continue   # wrap must matter
    best = (walls, nums, s[0], f); break
walls, nums, sol, flat = best
print('walls', sorted(walls), 'nums', nums, 'flat solutions', len(flat))
print(show(lambda r,c: (str(nums[(r,c)]) if (r,c) in nums else '#') if (r,c) in walls else ('*' if (r,c) in sol else '.')))
print('--- puzzle')
print(show(lambda r,c: (str(nums[(r,c)]) if (r,c) in nums else '#') if (r,c) in walls else '.'))
