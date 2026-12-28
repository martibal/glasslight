#!/usr/bin/env python3
"""Fase 4: new boards for the chapters with too many boards of one solution pattern.

For each board to replace: same shape (size, holes, number of lights), a solution pattern the
chapter has room for and that differs from both neighbours, regions grown around the lights until
the board has exactly one solution, solved by the ladder with no harder top technique than the
board it replaces and about the same number of steps, and no copy of any board of the bank.

    python3 tools/validate/replace.py > /tmp/replacements.json
"""
import json
import os
import random
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
sys.argv.append('--patterns')
import boards as B  # noqa: E402
from analyze import Board, bits, pop  # noqa: E402

# (family, chapter): positions (0-based) to replace, chosen so the kept boards stay where they are
PLAN = {
    (0, 2): [5, 8, 9],
    (0, 4): [4],
    (0, 5): [3],
    (1, 1): [1, 2, 4, 5, 6],
    (1, 2): [2, 3, 5],
    (11, 6): [5, 9],
    (15, 8): [5],
}
LADDER1 = B.ONE_NAMES
LADDER2 = B.TWO_NAMES


def main():
    rng = random.Random(4127)
    results, extra = [], {}
    for x in B.boards():
        extra[x['id']] = x
        sols = B.count_solutions(x['board'], 2)
        results.append({'id': x['id'], 'k': x['k'], 'family': x['family'], 'chapter': x['chapter'], 'solution': sorted(bits(sols[0]))})
    B.solution_classes(results, {k: {f: v[f] for f in ('geometry', 'regions', 'lineGroups', 'board', 'labels', 'k', 'full')} for k, v in extra.items()})
    by_id = {r['id']: r for r in results}
    layouts = {(r['k'], r['layoutClass']) for r in results}
    chapters = B.chapters_of(results)
    metrics = {m['id']: m for m in json.load(open(os.path.join(HERE, 'metrics.json')))}
    out = {}
    only = os.environ.get('GL_ONLY')  # e.g. "0,1": only these families
    for (f, c), positions in PLAN.items():
        if only and str(f) not in only.split(','):
            continue
        lst = chapters[(f, c)]
        for pos in positions:
            old = lst[pos]
            x = extra[old['id']]
            geo = x['geometry'] + (x['k'],)
            n, T, perms = B.GEO_CACHE[geo]
            want = metrics[old['id']]['deduction']
            names = LADDER2 if x['k'] == 2 else LADDER1
            top = names.index(want['topName'])
            got = None
            # two-light shapes: candidates from the C generator (gen2g.c), read from a file
            pool = None
            path = os.environ.get('GL_CANDIDATES', '') and os.path.join(os.environ['GL_CANDIDATES'], old['id'] + '.jsonl')
            if path and os.path.exists(path):
                pool = [json.loads(line) for line in open(path)]
            for attempt in range(len(pool) if pool is not None else 4000):
                cand = from_file(x, T, pool[attempt]) if pool is not None else make(rng, x, T, perms)
                if not cand:
                    continue
                regions, sol, b = cand
                cls = '%s/%s' % ('-'.join(map(str, geo)), min(tuple(sorted(p[q] for q in sol)) for p in perms))
                # the chapter with this board in place: the rule must accept it
                trial = [dict(r) for r in lst]
                trial[pos] = {'id': old['id'], 'solutionClass': cls, 'possibleSet': old['possibleSet'], 'possibleClasses': old['possibleClasses']}
                if any(old['id'] in ids for ids, e in B.chapter_rule(trial)):
                    continue
                neighbours = [trial[i]['solutionClass'] for i in (pos - 1, pos + 1) if 0 <= i < len(trial)]
                if cls in neighbours:
                    continue
                r = B.ladder(b, x['k'] == 2)
                if not r or not r['solved'] or r['nested'] or r['top'] > top or abs(r['steps'] - want['steps']) > max(2, want['steps'] // 4):
                    continue
                labels = [None] * n
                for ri, m in enumerate(regions):
                    for q in bits(m):
                        labels[q] = ri
                lay = None
                for p in perms:
                    mv = [None] * n
                    for q, v in enumerate(labels):
                        mv[p[q]] = v
                    fp = B.canon(mv)
                    lay = fp if lay is None or fp < lay else lay
                if (x['k'], (geo[:4], lay)) in layouts:
                    continue
                got = {'regions': regions, 'labels': labels, 'solution': sol, 'class': cls, 'deduction': r, 'was': want, 'tries': attempt + 1}
                break
            if not got:
                print('no board found for', old['id'], file=sys.stderr)
                continue
            lst[pos] = {**old, 'solutionClass': got['class']}
            layouts.add((x['k'], (geo[:4], lay)))
            out[old['id']] = got
            with open('/tmp/replacements.partial.jsonl', 'a') as fh:
                fh.write(json.dumps({old['id']: got}) + '\n')
            print(old['id'], 'family', f, 'chapter', c, 'pos', pos, got['deduction']['topName'], got['deduction']['steps'], 'was', want['topName'], want['steps'], 'tries', got['tries'], file=sys.stderr)
    json.dump(out, sys.stdout)


def make(rng, x, T, perms, orth=None):
    """A random board of the same shape: a pattern first, then regions around its lights."""
    k = x['k']
    live = x['full']
    exact = sorted({m for key, m in x['lineGroups'] if key[0] != 'diag'})
    n = len(x['labels'])
    cells = list(bits(live))
    # a random pattern: lines in random order, cells in random order
    sol = pattern(rng, live, exact, T, k)
    if sol is None:
        return None
    nreg = len([m for m in x['regions'] if m])
    # side neighbours: touching cells on one line. With one light the game reports side neighbours as
    # row or column, not as touching, so on a flat board they come from the grid itself
    given = orth is not None  # side neighbours of the shape, from the caller
    if not given:
        orth = [[j for j in bits(T[i]) if (live >> j & 1) and sum(1 for m in exact if m >> i & 1 and m >> j & 1) > 0] for i in range(n)]
    if not given and x['geometry'][0] == 'flat':
        cols = x['geometry'][2]
        for i in range(n):
            r, c = divmod(i, cols)
            orth[i] = [j for j in (i - cols if r else -1, i + cols if i + cols < n else -1, i - 1 if c else -1, i + 1 if c < cols - 1 else -1) if j >= 0 and live >> j & 1]
    reg = [-1] * n
    if k == 1:
        for ri, q in enumerate(sol):
            reg[q] = ri
    else:
        # pairs of lights that can share a region: put the lights of the pattern in pairs at random
        s = sol[:]
        rng.shuffle(s)
        for ri in range(nreg):
            reg[s[2 * ri]] = ri
            reg[s[2 * ri + 1]] = ri
    # grow regions from their cells until every playable cell has one
    frontier = True
    while frontier:
        frontier = False
        order = cells[:]
        rng.shuffle(order)
        for q in order:
            if reg[q] >= 0:
                continue
            nb = [reg[j] for j in orth[q] if reg[j] >= 0]
            if nb:
                reg[q] = rng.choice(nb)
                frontier = True
    if any(reg[q] < 0 for q in cells):
        return None
    lights = set(sol)

    def build():
        regions = [sum(1 << q for q in cells if reg[q] == ri) for ri in range(nreg)]
        groups = [(m, k) for m in exact] + [(m, k) for m in regions]
        conf = [0] * n
        for i in cells:
            cf = T[i]
            if k == 1:
                for m, _ in groups:
                    if m >> i & 1:
                        cf |= m
            conf[i] = cf & ~(1 << i) & live
        return regions, Board(n, groups, [], conf, len(sol))

    regions, b = build()
    cur = len(B.count_solutions(b, 50))
    for _ in range(600):
        if cur == 1:
            return regions, sol, b
        q = rng.choice(cells)
        if q in lights:
            continue
        nb = [reg[j] for j in orth[q] if reg[j] != reg[q]]
        if not nb:
            continue
        old = reg[q]
        reg[q] = rng.choice(nb)
        # the region left behind must stay connected
        rest = [c for c in cells if reg[c] == old]
        if rest and not connected(rest, orth):
            reg[q] = old
            continue
        regions, b = build()
        nc = len(B.count_solutions(b, 50))
        if nc == 0 or nc > cur:
            reg[q] = old
        else:
            cur = nc
    return None


def from_file(x, T, g):
    """A generated board ({"regions": [...], "solution": [...]}) in the form the checks use."""
    k, n, live = x['k'], len(x['labels']), x['full']
    exact = sorted({m for key, m in x['lineGroups'] if key[0] != 'diag'})
    regs = {}
    for q, r in enumerate(g['regions']):
        if r >= 0 and live >> q & 1:
            regs[r] = regs.get(r, 0) | 1 << q
    regions = [regs[r] for r in sorted(regs)]
    groups = [(m, k) for m in exact] + [(m, k) for m in regions]
    conf = [0] * n
    for i in bits(live):
        cf = T[i]
        if k == 1:
            for m, _ in groups:
                if m >> i & 1:
                    cf |= m
        conf[i] = cf & ~(1 << i) & live
    b = Board(n, groups, [], conf, len(g['solution']))
    if len(B.count_solutions(b, 2)) != 1:
        return None
    return regions, sorted(g['solution']), b


def connected(cs, orth):
    want = set(cs)
    seen = {cs[0]}
    stack = [cs[0]]
    while stack:
        a = stack.pop()
        for j in orth[a]:
            if j in want and j not in seen:
                seen.add(j)
                stack.append(j)
    return len(seen) == len(want)


def pattern(rng, live, exact, T, k):
    member = {}
    for gi, m in enumerate(exact):
        for q in bits(m):
            member.setdefault(q, []).append(gi)
    need = [k] * len(exact)
    nodes = [0]

    def go(cand, need, placed):
        nodes[0] += 1
        if nodes[0] > 20000:
            return None
        best = None
        for gi, m in enumerate(exact):
            if need[gi] == 0:
                continue
            a = cand & m
            if pop(a) < need[gi]:
                return None
            if best is None or pop(a) < pop(best[1]):
                best = (gi, a)
        if best is None:
            return placed
        opts = list(bits(best[1]))
        rng.shuffle(opts)
        for q in opts:
            n1 = need[:]
            c1 = cand & ~(1 << q) & ~T[q]
            for g in member.get(q, []):
                n1[g] -= 1
                if n1[g] == 0:
                    c1 &= ~exact[g]
            r = go(c1, n1, placed + [q])
            if r is not None:
                return r
            cand &= ~(1 << q)
        return None

    r = go(live, need, [])
    return sorted(r) if r else None


if __name__ == '__main__':
    main()
