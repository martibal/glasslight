#!/usr/bin/env python3
"""Two-light ladder from analyze2.py plus the block technique that Two-light players use.

  SB blocks   a pair of groups needs N lights, and their candidates can be covered by N
              blocks of mutually touching cells (a 2x2 square on a flat board). Each block then
              holds exactly one of those lights, so block cells outside the pair are ruled out,
              and so is any cell that touches all of the pair's candidates in one block.

The ladder becomes S1 single, S2 shape, S3 reserve, S4 counting, SB blocks, S5 attack,
S6 short trial (S1-S3), S7 long trial (S1-S5 with blocks).

    python3 tools/difficulty/analyze3.py > tools/difficulty/boards3.json
"""
import itertools
import os
import sys

sys.path.insert(0, os.path.dirname(__file__))
import analyze2 as A  # noqa: E402
from analyze import bits, pop  # noqa: E402


def cliques_with(b, cand, c):
    """Maximal sets of mutually touching candidates that contain c."""
    nb = bits(b.conf[c] & cand)
    found = []
    for r in range(min(3, len(nb)), -1, -1):
        for combo in itertools.combinations(nb, r):
            if all(b.conf[i] >> j & 1 for i, j in itertools.combinations(combo, 2)):
                m = 1 << c
                for i in combo:
                    m |= 1 << i
                if not any(m & f == m for f in found):
                    found.append(m)
    return found


def cover(b, cand, u, need, limit=3000):
    """N blocks covering every candidate in u, or None."""
    memo = {}
    visits = [0]

    def go(left, k, chosen):
        visits[0] += 1
        if visits[0] > limit:
            return None
        if not left:
            return chosen if k == 0 else None
        if k == 0:
            return None
        best = None
        for c in bits(left):
            cl = memo.get(c)
            if cl is None:
                cl = memo[c] = cliques_with(b, cand, c)
            if best is None or len(cl) < len(best[1]):
                best = (c, cl)
        for m in sorted(best[1], key=lambda m: -pop(m & left)):
            r = go(left & ~m, k - 1, chosen + [m])
            if r:
                return r
        return None

    return go(u, need, [])


def sb(b, s):
    act = [(gi, s.cand & m, s.need[gi]) for gi, (m, _) in enumerate(b.exact) if s.need[gi] > 0 and s.cand & m]
    for (g1, a1, n1), (g2, a2, n2) in itertools.combinations(act, 2):
        if b.exact[g1][0] & b.exact[g2][0]:
            continue
        u = a1 | a2
        if pop(u) > 22 or pop(u) <= n1 + n2:
            continue
        ks = cover(b, s.cand, u, n1 + n2)
        if not ks:
            continue
        rm = 0
        for k in ks:
            ku = k & u
            rm |= k & ~u
            for x in bits(s.cand & ~ku):
                if all(b.conf[x] >> c & 1 for c in bits(ku)):
                    rm |= 1 << x
        rm &= s.cand
        if rm:
            s.cand &= ~rm
            return True
    return False


def s7b(b, s):
    for c in bits(s.cand):
        t = s.copy()
        A.place(b, t, c)
        if not settle(b, t):
            s.cand &= ~(1 << c)
            return True
    return False


INNER = [A.s1, A.s2, A.s3, A.s4, sb, A.s5]


def settle(b, s):
    while True:
        if A.broken(b, s):
            return False
        if not any(f(b, s) for f in INNER):
            return True


# levels: 1 single, 2 shape, 3 reserve, 4 counting, 5 blocks, 6 attack, 7 short trial, 8 long trial
LADDER = [None, A.s1, A.s2, A.s3, A.s4, sb, A.s5, A.s6, s7b]


def solve(b):
    s = A.State(b)
    use = [0] * 10
    guard = 0
    while pop(s.placed) < b.lights:
        guard += 1
        if guard > 5000 or A.broken(b, s):
            return None
        used = next((k for k in range(1, 9) if LADDER[k](b, s)), None)
        if used is None:
            use[9] += 1
            break
        use[used] += 1
    placed = pop(s.placed)
    top = 9 if placed < b.lights else max([k for k in range(1, 9) if use[k]] or [1])
    return {'top': top, 'uses': use[1:], 'placed': placed}


if __name__ == '__main__':
    A.solve = solve
    A.main()
