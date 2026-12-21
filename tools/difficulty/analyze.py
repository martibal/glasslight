#!/usr/bin/env python3
"""Deductive difficulty of every Glasslight board.

Each board is reduced to the same abstract form: cells, groups that need an exact number of lights
(rows, columns, colour regions, rings, sectors ...), optional groups that allow at most k lights
(the third direction on Honeycomb), and which cells may not both be lit (touching, wrap-around).
The board is then solved with a ladder of human techniques, cheapest first, without guessing and
without looking at the stored solution. What it took to solve the board is its deductive profile.

Techniques, in order:
  T1 single     a group has exactly as many candidates as lights it still needs
  T2 reserve    all candidates of one group lie inside another group (axis reservation):
                the rest of the other group is ruled out
  T3 attack     a candidate would leave some group without enough candidates
  T4 pair       a candidate is ruled out by every possible pair of lights in two small groups,
                or two groups are confined to two other groups
  T5 trial      assuming a candidate leads to a contradiction within T1-T3
  T6 deeper     not solved by T1-T5

Sources: GL27_DATA (2 313 boards) with the hint models (HINT_MODELS32 + hint-models-heavy.json),
and the CP46 geometry bank in 117.js (560 boards: Rosette, Honeycomb, Möbius, Torus).

    python3 tools/difficulty/analyze.py > tools/difficulty/boards.json
"""
import json
import os
import sys

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '../..'))


def load_json_parse(path, head):
    s = open(path, encoding='utf-8').read()
    i = s.index(head) + len(head)
    j = s.index("')", i)
    return json.loads(s[i:j].replace('\\u0027', "'").replace('\\u005c', '\\'))


def pop(x):
    return bin(x).count('1')


def bits(x):
    out = []
    while x:
        b = x & -x
        out.append(b.bit_length() - 1)
        x ^= b
    return out


class Board:
    """exact: list of (mask, need). atmost: list of (mask, k). conf[i]: cells that may not be lit with i."""

    def __init__(self, ncells, exact, atmost, conf, lights):
        self.n = ncells
        self.exact = exact
        self.atmost = atmost
        self.conf = conf
        self.lights = lights
        self.full = (1 << ncells) - 1
        self.member = [[] for _ in range(ncells)]
        for gi, (m, _) in enumerate(exact):
            for c in bits(m):
                self.member[c].append(gi)
        self.amember = [[] for _ in range(ncells)]
        for gi, (m, _) in enumerate(atmost):
            for c in bits(m):
                self.amember[c].append(gi)


class State:
    __slots__ = ('cand', 'need', 'aneed', 'placed')

    def __init__(self, b=None):
        if b:
            self.cand = b.full
            self.need = [n for _, n in b.exact]
            self.aneed = [k for _, k in b.atmost]
            self.placed = 0

    def copy(self):
        s = State()
        s.cand, s.need, s.aneed, s.placed = self.cand, self.need[:], self.aneed[:], self.placed
        return s


def place(b, s, c):
    s.placed |= 1 << c
    s.cand &= ~(1 << c)
    s.cand &= ~b.conf[c]
    for gi in b.member[c]:
        s.need[gi] -= 1
        if s.need[gi] <= 0:
            s.cand &= ~b.exact[gi][0]
    for gi in b.amember[c]:
        s.aneed[gi] -= 1
        if s.aneed[gi] <= 0:
            s.cand &= ~b.atmost[gi][0]


def broken(b, s):
    for gi, (m, _) in enumerate(b.exact):
        if s.need[gi] > 0 and pop(s.cand & m) < s.need[gi]:
            return True
        if s.need[gi] < 0:
            return True
    return False


def t1(b, s):
    for gi, (m, _) in enumerate(b.exact):
        nd = s.need[gi]
        if nd > 0:
            a = s.cand & m
            if pop(a) == nd:
                for c in bits(a):
                    if s.cand >> c & 1:
                        place(b, s, c)
                return True
    return False


def t2(b, s):
    act = [(gi, s.cand & m, s.need[gi]) for gi, (m, _) in enumerate(b.exact) if s.need[gi] > 0]
    for gi, a, nd in act:
        if not a:
            continue
        for gj, a2, nd2 in act:
            if gj == gi or nd2 != nd:
                continue
            if a & ~b.exact[gj][0] == 0:
                rm = a2 & ~a
                if rm:
                    s.cand &= ~rm
                    return True
    return False


def attack_ok(b, s, c):
    """False if lighting c leaves some exact group short."""
    t = s.copy()
    place(b, t, c)
    return not broken(b, t)


def t3(b, s):
    for c in bits(s.cand):
        if not attack_ok(b, s, c):
            s.cand &= ~(1 << c)
            return True
    return False


def t4(b, s):
    act = [(gi, s.cand & m, s.need[gi]) for gi, (m, _) in enumerate(b.exact) if s.need[gi] == 1]
    small = [x for x in act if 1 < pop(x[1]) <= 3]
    # pair attack: c is ruled out by every compatible pair (i, j) from two small groups
    for x in range(len(small)):
        for y in range(x + 1, len(small)):
            g, a, _ = small[x]
            h, a2, _ = small[y]
            if a & a2:
                continue
            pairs = [(i, j) for i in bits(a) for j in bits(a2) if not (b.conf[i] >> j & 1)]
            if not pairs:
                continue
            rm = s.cand & ~(a | a2)
            for i, j in pairs:
                rm &= b.conf[i] | b.conf[j]
            if rm:
                s.cand &= ~rm
                return True
    # two groups confined to the union of two other groups
    for x in range(len(act)):
        for y in range(x + 1, len(act)):
            u = act[x][1] | act[y][1]
            if act[x][1] & act[y][1] or not u:
                continue
            outs = [gk for gk, a3, _ in act if gk not in (act[x][0], act[y][0]) and a3 & u]
            for p in range(len(outs)):
                for q in range(p + 1, len(outs)):
                    cover = b.exact[outs[p]][0] | b.exact[outs[q]][0]
                    if u & ~cover == 0:
                        rm = (s.cand & cover) & ~u
                        if rm:
                            s.cand &= ~rm
                            return True
    return False


def settle(b, s, upto):
    """Apply techniques up to `upto` until nothing changes. Returns False on contradiction."""
    steps = [t1, t2, t3]
    while True:
        if broken(b, s):
            return False
        moved = False
        for k, f in enumerate(steps[:upto]):
            if f(b, s):
                moved = True
                break
        if not moved:
            return True


def t5(b, s):
    for c in bits(s.cand):
        t = s.copy()
        place(b, t, c)
        if not settle(b, t, 3):
            s.cand &= ~(1 << c)
            return True
    return False


def solve(b):
    s = State(b)
    use = [0] * 7
    lights_by = [0] * 7
    first_stuck = None
    techs = [None, t1, t2, t3, t4, t5]
    guard = 0
    while pop(s.placed) < b.lights:
        guard += 1
        if guard > 5000 or broken(b, s):
            return None
        before = pop(s.placed)
        used = None
        for k in range(1, 6):
            if techs[k](b, s):
                used = k
                break
        if used is None:
            use[6] += 1
            break
        use[used] += 1
        lights_by[used] += pop(s.placed) - before
        if used >= 3 and first_stuck is None:
            first_stuck = pop(s.placed)
    placed = pop(s.placed)
    top = 6 if placed < b.lights else max([k for k in range(1, 6) if use[k]] or [1])
    return {
        'top': top,
        'uses': use[1:],
        'simple': round((lights_by[1] + lights_by[2]) / b.lights, 3) if first_stuck is None else round(first_stuck / b.lights, 3),
        'placed': placed,
    }


def geo_board(g):
    n, k, f, reg = g['n'], g['k'], g['f'], g['reg']
    N = n * n
    exact = []
    for y in range(n):
        exact.append((sum(1 << (y * n + x) for x in range(n)), k))
    for x in range(n):
        exact.append((sum(1 << (y * n + x) for y in range(n)), k))
    for r in sorted(set(reg)):
        exact.append((sum(1 << i for i, v in enumerate(reg) if v == r), k))
    atmost = []
    conf = [0] * N
    for i in range(N):
        y, x = divmod(i, n)
        for j in range(N):
            if i == j:
                continue
            a, h = divmod(j, n)
            r, c = abs(a - y), abs(h - x)
            hit = False
            if f == 1:
                hit = r + c == 1 or (a + h == x + y and r == 1)
            elif f == 2:
                hit = (r <= 1 and c <= 1) or (c == n - 1 and abs(y + a - n + 1) <= 1)
            else:
                hit = (r <= 1 or (f == 3 and r == n - 1)) and (c <= 1 or c == n - 1)
            if hit:
                conf[i] |= 1 << j
    if f == 1:
        for d in range(2 * n - 1):
            m = sum(1 << (y * n + x) for y in range(n) for x in range(n) if x + y == d)
            if pop(m) > 1:
                atmost.append((m, k))
    if k == 1:  # one light per group: group-mates conflict too
        for m, _ in exact:
            for i in bits(m):
                conf[i] |= m & ~(1 << i)
    b = Board(N, exact, atmost, conf, n * k)
    return b


def main():
    s063 = os.path.join(ROOT, 'public/legacy/js/063.js')
    D = load_json_parse(s063, "const GL27_DATA=JSON.parse('")
    hs = open(os.path.join(ROOT, 'public/legacy/data/HINT_MODELS32.js'), encoding='utf-8').read()
    a = hs.index("const light=JSON.parse('") + len("const light=JSON.parse('")
    L = json.loads(hs[a:hs.index("')", a)])
    H = json.load(open(os.path.join(ROOT, 'public/legacy/data/hint-models-heavy.json')))
    G = load_json_parse(os.path.join(ROOT, 'public/legacy/js/117.js'), "bank=JSON.parse('")
    chapter_of = {}
    for c in D['chapters']:
        for i, key in enumerate(c['keys']):
            chapter_of[key] = (c['family'], c['chapter'], i + 1)
    out = []
    for bd in D['boards']:
        key, k = bd['id'], bd.get('k') or 1
        full, size, cols, faces = L[key]
        groups, conflicts = H[key]
        n = size * faces
        exact = [(int(v, 16), k) for _, v in groups]
        conf = [0] * n
        for c, v in conflicts.items():
            conf[int(c)] = int(v, 16) & ~(1 << int(c))
        b = Board(n, exact, [], conf, bd['lights'])
        r = solve(b)
        regs = [pop(m) for (gk, v), (m, _) in zip(groups, exact) if gk[0] == 'region']
        ch = chapter_of.get(key)
        out.append({'id': key, 'family': bd['family'], 'k': k, 'faces': faces, 'cells': n, 'lights': bd['lights'],
                    'regions': len(regs), 'singles': sum(1 for x in regs if x <= k), 'meanRegion': round(sum(regs) / max(1, len(regs)), 2),
                    'chapter': ch[1] if ch else None, 'pos': ch[2] if ch else None, 'campaign': bool(ch),
                    'storedTechnique': bd.get('highestTechnique'), 'result': r})
        print(len(out), key, r and r['top'], file=sys.stderr) if len(out) % 200 == 0 else None
    for i, g in enumerate(G):
        b = geo_board(g)
        r = solve(b)
        sizes = {}
        for v in g['reg']:
            sizes[v] = sizes.get(v, 0) + 1
        regs = list(sizes.values())
        out.append({'id': 'geo%d' % i, 'family': 16 + g['f'], 'k': g['k'], 'faces': 1, 'cells': g['n'] ** 2, 'lights': g['n'] * g['k'],
                    'regions': len(regs), 'singles': sum(1 for x in regs if x <= g['k']), 'meanRegion': round(sum(regs) / len(regs), 2),
                    'chapter': g['ch'], 'pos': g['pos'], 'campaign': True, 'storedTechnique': None, 'result': r})
    json.dump(out, sys.stdout)


if __name__ == '__main__':
    main()
