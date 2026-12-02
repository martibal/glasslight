# Through-view: two opposite faces of a four-sided lantern, each its own Queens board.
# Looking straight through the lantern, front (r,c) lines up with back (r, n-1-c): at most one light per sightline.
import random, itertools
n = 5
def regions():
    # random region growth into n connected regions
    while True:
        g = [[-1]*n for _ in range(n)]
        seeds = random.sample([(r,c) for r in range(n) for c in range(n)], n)
        for i,(r,c) in enumerate(seeds): g[r][c] = i
        frontier = list(seeds)
        while any(-1 in row for row in g):
            r,c = random.choice(frontier)
            opts = [(r+dr,c+dc) for dr,dc in ((1,0),(-1,0),(0,1),(0,-1)) if 0<=r+dr<n and 0<=c+dc<n and g[r+dr][c+dc]==-1]
            if not opts: frontier.remove((r,c)); continue
            rr,cc = random.choice(opts); g[rr][cc] = g[r][c]; frontier.append((rr,cc))
        return g
def queens(g):
    out = []
    for p in itertools.permutations(range(n)):
        if any(abs(p[r]-p[r+1]) <= 1 for r in range(n-1)): continue
        if len({g[r][p[r]] for r in range(n)}) != n: continue
        out.append(p)
    return out
random.seed(11)
for t in range(200000):
    A, B = regions(), regions()
    qa, qb = queens(A), queens(B)
    if not qa or not qb: continue
    both = [(a,b) for a in qa for b in qb]
    ok = [(a,b) for a,b in both if all(b[r] != n-1-a[r] for r in range(n))]
    if len(ok) == 1 and len(both) >= 4 and len(qa) >= 2 and len(qb) >= 2:
        break
a, b = ok[0]
print('solutions without through-rule:', len(both), ' front alone:', len(qa), ' back alone:', len(qb))
L = 'abcdefgh'
for r in range(n):
    fa = ' '.join((L[A[r][c]].upper() if a[r]==c else L[A[r][c]]) for c in range(n))
    fb = ' '.join((L[B[r][c]].upper() if b[r]==c else L[B[r][c]]) for c in range(n))
    bm = ' '.join((L[B[r][n-1-c]].upper() if b[r]==n-1-c else L[B[r][n-1-c]]) for c in range(n))
    print(fa, '   ', fb, '   seen through:', bm)
print('front options', qa); print('back options', qb)
