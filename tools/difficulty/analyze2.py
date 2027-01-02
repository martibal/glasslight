#!/usr/bin/env python3
"""Deductive difficulty of the two-light boards, with a ladder made for two lights.

Same abstract boards as analyze.py, but the techniques are the ones Two-light players use:

  S1 single       a group has exactly as many candidates as lights it still needs
  S2 shape        list every way a group can hold its remaining lights without touching:
                  a cell in every way is lit, a cell in no way is ruled out, and a cell outside
                  the group that touches every way is ruled out (e.g. three cells in a row needing
                  two: both ends are lit)
  S3 reserve      the candidates of one group lie inside another group with the same need
  S4 counting     the candidates of two groups lie inside two other groups with the same total
                  need, so the rest of those two is ruled out (row pair / region pair counting)
  S5 attack       lighting a cell would leave some group with no valid shape
  S6 short trial  assuming a cell leads to a contradiction using S1-S3 only
  S7 long trial   assuming a cell leads to a contradiction using S1-S5
  S8 deeper       not solved by S1-S7

    python3 tools/difficulty/analyze2.py > tools/difficulty/boards2.json
"""
import itertools
import json
import os
import sys

sys.path.insert(0, os.path.dirname(__file__))
from analyze import Board, State, place, pop, bits, geo_board, load_json_parse, ROOT  # noqa: E402


def ways(b, s, gi):
    """All sets of the group's remaining lights among its candidates, no two in conflict."""
    m, _ = b.exact[gi]
    nd = s.need[gi]
    cs = bits(s.cand & m)
    if nd <= 0:
        return [()]
    if len(cs) < nd:
        return []
    out = []
    for combo in itertools.combinations(cs, nd):
        if all(not (b.conf[i] >> j & 1) for i, j in itertools.combinations(combo, 2)):
            out.append(combo)
            if len(out) > 400:
                break
    return out


def broken(b, s):
    for gi in range(len(b.exact)):
        if s.need[gi] < 0:
            return True
        if s.need[gi] > 0 and not ways(b, s, gi):
            return True
    return False


def s1(b, s):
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


def s2(b, s):
    for gi, (m, _) in enumerate(b.exact):
        if s.need[gi] <= 0:
            continue
        a = s.cand & m
        if pop(a) > 12:
            continue
        w = ways(b, s, gi)
        if not w or len(w) > 400:
            continue
        inall = a
        inany = 0
        hit = s.cand & ~m
        for combo in w:
            cm = 0
            reach = 0
            for c in combo:
                cm |= 1 << c
                reach |= b.conf[c]
            inall &= cm
            inany |= cm
            hit &= reach
        if inall:
            for c in bits(inall):
                if s.cand >> c & 1:
                    place(b, s, c)
            return True
        rm = (a & ~inany) | hit
        if rm:
            s.cand &= ~rm
            return True
    return False


def s3(b, s):
    act = [(gi, s.cand & m, s.need[gi]) for gi, (m, _) in enumerate(b.exact) if s.need[gi] > 0]
    for gi, a, nd in act:
        if not a:
            continue
        for gj, a2, nd2 in act:
            if gj != gi and nd2 == nd and a & ~b.exact[gj][0] == 0:
                rm = a2 & ~a
                if rm:
                    s.cand &= ~rm
                    return True
    return False


def s4(b, s):
    act = [(gi, s.cand & m, s.need[gi]) for gi, (m, _) in enumerate(b.exact) if s.need[gi] > 0 and s.cand & m]
    for (g1, a1, n1), (g2, a2, n2) in itertools.combinations(act, 2):
        if b.exact[g1][0] & b.exact[g2][0]:
            continue
        u = a1 | a2
        tot = n1 + n2
        near = [(gk, ak, nk) for gk, ak, nk in act if gk not in (g1, g2) and ak & u]
        for (h1, c1, m1), (h2, c2, m2) in itertools.combinations(near, 2):
            if m1 + m2 != tot or b.exact[h1][0] & b.exact[h2][0]:
                continue
            cover = b.exact[h1][0] | b.exact[h2][0]
            if u & ~cover == 0:
                rm = (c1 | c2) & ~u
                if rm:
                    s.cand &= ~rm
                    return True
    return False


def s5(b, s):
    for c in bits(s.cand):
        t = s.copy()
        place(b, t, c)
        if broken(b, t):
            s.cand &= ~(1 << c)
            return True
    return False


STEPS = [None, s1, s2, s3, s4, s5]


def settle(b, s, upto):
    while True:
        if broken(b, s):
            return False
        if not any(STEPS[k](b, s) for k in range(1, upto + 1)):
            return True


def trial(b, s, upto):
    for c in bits(s.cand):
        t = s.copy()
        place(b, t, c)
        if not settle(b, t, upto):
            s.cand &= ~(1 << c)
            return True
    return False


def s6(b, s):
    return trial(b, s, 3)


def s7(b, s):
    return trial(b, s, 5)


LADDER = [None, s1, s2, s3, s4, s5, s6, s7]


def solve(b):
    s = State(b)
    use = [0] * 9
    guard = 0
    while pop(s.placed) < b.lights:
        guard += 1
        if guard > 5000 or broken(b, s):
            return None
        used = next((k for k in range(1, 8) if LADDER[k](b, s)), None)
        if used is None:
            use[8] += 1
            break
        use[used] += 1
    placed = pop(s.placed)
    top = 8 if placed < b.lights else max([k for k in range(1, 8) if use[k]] or [1])
    return {'top': top, 'uses': use[1:], 'placed': placed}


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
            chapter_of[key] = (c['chapter'], i + 1)
    out = []
    for bd in D['boards']:
        if (bd.get('k') or 1) != 2:
            continue
        key = bd['id']
        full, size, cols, faces = L[key]
        groups, conflicts = H[key]
        n = size * faces
        exact = [(int(v, 16), 2) for _, v in groups]
        conf = [0] * n
        for c, v in conflicts.items():
            conf[int(c)] = int(v, 16) & ~(1 << int(c))
        b = Board(n, exact, [], conf, bd['lights'])
        regs = [pop(m) for (gk, v), (m, _) in zip(groups, exact) if gk[0] == 'region']
        ch = chapter_of.get(key)
        out.append({'id': key, 'family': bd['family'], 'cells': n, 'lights': bd['lights'], 'regions': len(regs),
                    'small': sum(1 for x in regs if x <= 3), 'meanRegion': round(sum(regs) / max(1, len(regs)), 2),
                    'chapter': ch[0] if ch else None, 'pos': ch[1] if ch else None,
                    'storedTechnique': bd.get('highestTechnique'), 'result': solve(b)})
        print(len(out), key, out[-1]['result'] and out[-1]['result']['top'], file=sys.stderr)
    for i, g in enumerate(G):
        if g['k'] != 2:
            continue
        b = geo_board(g)
        sizes = {}
        for v in g['reg']:
            sizes[v] = sizes.get(v, 0) + 1
        regs = list(sizes.values())
        out.append({'id': 'geo%d' % i, 'family': 16 + g['f'], 'cells': g['n'] ** 2, 'lights': g['n'] * 2, 'regions': len(regs),
                    'small': sum(1 for x in regs if x <= 3), 'meanRegion': round(sum(regs) / len(regs), 2),
                    'chapter': g['ch'], 'pos': g['pos'], 'storedTechnique': None, 'result': solve(b)})
        print(len(out), 'geo', out[-1]['result'] and out[-1]['result']['top'], file=sys.stderr)
    json.dump(out, sys.stdout)


if __name__ == '__main__':
    main()
