#!/usr/bin/env python3
"""Quality gate for the whole board bank (kravspesifikasjon fase 4, T4.1-T4.7).

Every active board (GL27_DATA: the families, packs, Dagens, Mesterprøve; and the 560 geometry
boards in 117.js) is read in the same abstract form as tools/difficulty/analyze.py: cells, groups
that need an exact number of lights, groups that allow at most k, and which cells may not both be
lit. Then, without looking at the stored solution:

  T4.2  an exact search counts the solutions, up to two: there must be exactly one, and it must
        be the stored one.
  T4.3  the board is solved with the human ladder (analyze.py for one light, analyze3.py for two
        lights), cheapest technique first. It must be solved. B3 allows one level of hypothesis
        with deterministic steps after it; the long two-light trial (S7) uses the attack
        technique inside its hypothesis, which is a second level. Those boards are listed, not
        failed, until the owner decides (docs/quality/boards.md).
  T4.5  a fingerprint of the region layout that does not change with the colours, rotation or
        mirroring: no two boards may be the same puzzle.
  T4.6  within a chapter, at most two boards of one symmetry class, and never two in a row.
  T4.7  every region is non-empty and can hold its lights.

The metrics for fase 5 go to tools/validate/metrics.json, the summary to docs/quality/boards.md.
Exit status 1 when a hard rule is broken.

    python3 tools/validate/boards.py            # everything
    python3 tools/validate/boards.py --sample 200   # a quick run on part of the bank
"""
import itertools
import json
import os
import sys
import time

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, '..', 'difficulty'))
import analyze as A1  # noqa: E402
import analyze2 as A2  # noqa: E402
import analyze3 as A3  # noqa: E402
from analyze import Board, bits, pop, geo_board, load_json_parse, ROOT  # noqa: E402

sys.setrecursionlimit(10000)

# ---------------------------------------------------------------- exact search (T4.2)


def count_solutions(b, limit=2):
    """Number of solutions, stopping at `limit`. Branches on the tightest group."""
    found = []

    def go(cand, need, aneed, placed):
        # groups that can no longer be filled
        best = None
        for gi, (m, _) in enumerate(b.exact):
            nd = need[gi]
            if nd < 0:
                return
            if nd == 0:
                continue
            a = cand & m
            k = pop(a)
            if k < nd:
                return
            if best is None or k < best[1]:
                best = (gi, k, a)
        if best is None:
            found.append(placed)
            return
        gi, _, a = best
        c = a & -a
        i = c.bit_length() - 1
        # branch 1: light c
        cand1, need1, aneed1 = cand & ~c & ~b.conf[i], need[:], aneed[:]
        ok = True
        for g in b.member[i]:
            need1[g] -= 1
            if need1[g] == 0:
                cand1 &= ~b.exact[g][0]
        for g in b.amember[i]:
            aneed1[g] -= 1
            if aneed1[g] < 0:
                ok = False
            elif aneed1[g] == 0:
                cand1 &= ~b.atmost[g][0]
        if ok:
            go(cand1, need1, aneed1, placed | c)
            if len(found) >= limit:
                return
        # branch 2: c stays dark
        go(cand & ~c, need, aneed, placed)

    go(b.full, [n for _, n in b.exact], [k for _, k in b.atmost], 0)
    return found


# ---------------------------------------------------------------- deductive ladder (T4.3)


class Probe:
    """Counts what a hypothesis step needed: inner steps until the contradiction."""

    longest = 0
    trials = 0


def measured_trial(settle_fn):
    def trial(b, s):
        for c in bits(s.cand):
            t = s.copy()
            A1.place(b, t, c)
            steps = [0]
            if not settle_fn(b, t, steps):
                s.cand &= ~(1 << c)
                Probe.trials += 1
                Probe.longest = max(Probe.longest, steps[0])
                return True
        return False

    return trial


def settle_counting(steps_list):
    def settle(b, s, counter):
        while True:
            if A2.broken(b, s):
                return False
            moved = False
            for f in steps_list:
                if f(b, s):
                    counter[0] += 1
                    moved = True
                    break
            if not moved:
                return True

    return settle


def attack(b, s):
    """analyze.t3 removes candidates but always reports no move; this one reports it."""
    before = s.cand
    A1.t3(b, s)
    return s.cand != before


def settle_one(b, s, counter):
    steps = [A1.t1, A1.t2, attack]
    while True:
        if A1.broken(b, s):
            return False
        moved = False
        for f in steps:
            if f(b, s):
                counter[0] += 1
                moved = True
                break
        if not moved:
            return True


ONE = [None, A1.t1, A1.t2, attack, A1.t4, measured_trial(settle_one)]
ONE_NAMES = ['', 'single', 'reserve', 'attack', 'pair', 'trial']
ONE_NESTED = set()  # the trial only uses direct steps inside it
TWO = [None, A2.s1, A2.s2, A2.s3, A2.s4, A3.sb, A2.s5, measured_trial(settle_counting([A2.s1, A2.s2, A2.s3])), measured_trial(settle_counting([A2.s1, A2.s2, A2.s3, A2.s4, A3.sb, A2.s5]))]
TWO_NAMES = ['', 'single', 'shape', 'reserve', 'counting', 'blocks', 'attack', 'short trial', 'long trial']
TWO_NESTED = {8}  # the long trial runs the block search (a bounded cover search) inside its hypothesis


def ladder(b, two):
    steps = TWO if two else ONE
    s = A1.State(b)
    use = [0] * len(steps)
    seq = []
    Probe.longest = Probe.trials = 0
    simple_streak, bottlenecks, guard = 0, 0, 0
    while pop(s.placed) < b.lights:
        guard += 1
        if guard > 20000 or A1.broken(b, s):
            return None
        used = next((k for k in range(1, len(steps)) if steps[k](b, s)), None)
        if used is None:
            break
        use[used] += 1
        seq.append(used)
        # a bottleneck: the simple techniques had run out and something harder was needed
        simple = used <= (3 if two else 2)
        if not simple and simple_streak > 0:
            bottlenecks += 1
        simple_streak = simple_streak + 1 if simple else 0
    solved = pop(s.placed) == b.lights
    top = max(seq) if seq else 1
    names = TWO_NAMES if two else ONE_NAMES
    return {
        'solved': solved,
        'top': top,
        'topName': names[top],
        'steps': len(seq),
        'uses': {names[k]: use[k] for k in range(1, len(steps)) if use[k]},
        'trials': Probe.trials,
        'longestChain': Probe.longest,
        'bottlenecks': bottlenecks,
        'nested': top in (TWO_NESTED if two else ONE_NESTED),
    }


# ---------------------------------------------------------------- layout fingerprint (T4.5, T4.6)


def canon(labels):
    """Region labels renamed by first appearance, so colours do not matter."""
    seen = {}
    return tuple(seen.setdefault(v, len(seen)) if v is not None else -1 for v in labels)


def square_forms(grid, n):
    """The eight rotations and mirror images of an n x n grid."""
    out = []
    g = [grid[y * n:(y + 1) * n] for y in range(n)]
    for _ in range(4):
        g = [list(r) for r in zip(*g[::-1])]
        out.append(tuple(v for r in g for v in r))
        out.append(tuple(v for r in g for v in r[::-1]))
    return out


def fingerprint(labels, faces, rows, cols, ring=False):
    """The smallest canonical form over the symmetries the board allows."""
    forms = []
    if faces == 1 and rows == cols:
        forms = square_forms(labels, rows)
    elif faces == 1:
        g = [labels[y * cols:(y + 1) * cols] for y in range(rows)]
        variants = [g, g[::-1], [r[::-1] for r in g], [r[::-1] for r in g[::-1]]]
        if ring:  # a cylinder or sphere band: any turn around the axis
            variants = [[r[s:] + r[:s] for r in v] for v in variants for s in range(cols)]
        forms = [tuple(v for r in x for v in r) for x in variants]
    else:
        per = rows * cols
        fs = [labels[i * per:(i + 1) * per] for i in range(faces)]
        orders = []
        for s in range(faces):  # a lantern: any face first, either way round
            o = fs[s:] + fs[:s]
            orders += [o, o[::-1]]
        forms = [tuple(v for f in o for v in f) for o in orders]
    return min(canon(f) for f in forms), canon(labels)


def self_symmetry(labels, faces, rows, cols):
    """How many of the allowed symmetries map the layout onto itself (1 = none)."""
    if faces == 1 and rows == cols:
        base = canon(labels)
        return sum(1 for f in square_forms(labels, rows) if canon(f) == base)
    return 1


# ---------------------------------------------------------------- solution classes (T4.6)
#
# Two boards are in the same symmetry class when the lit cells of one solution can be turned into
# the lit cells of the other by a transformation the board allows. "Allows" is read from the game's
# own structure, not from a list per shape: a transformation must map touching cells to touching
# cells and every row, column, ring or diagonal to another one. So a cube gets its rotations and
# mirror images, a cylinder its turns about the axis, a Möbius band only what it really has.

# all pattern rules stop the build (fase 4 closed with none open)
ENFORCE_PATTERNS = True
ENFORCE_CAP = True
FAST = '--patterns' in sys.argv  # only solutions and patterns, for planning chapter orders

GEOCLASS = {0: 'flat', 1: 'flat', 2: 'lantern', 3: 'cylinder', 4: 'lantern', 5: 'lantern', 6: 'cube', 7: 'sphere'}


_GEOMETRY = None


def geometry_structure(boards_of):
    """Touching cells and lines of one shape.

    Touching comes from the game itself: tests/browser/geometry.spec.ts lit every cell of one
    board of each shape and noted what the game blocks for touching (tools/validate/geometry.json).
    The geometry boards use the rule in 117.js (geo_board, checked against it by geo_parity) with
    two lights, where nothing but touching blocks a single light. Lines are the rows, columns,
    rings and diagonals of the boards given.
    """
    global _GEOMETRY
    first = boards_of[0]
    kind, size, cols, faces = first['geometry']
    n = size * faces
    T = [0] * n
    if kind.startswith('geo'):
        f = int(kind[3:])
        g = {'n': cols, 'k': 2, 'f': f, 'reg': [0] * n}
        T = list(geo_board(g).conf)
    else:
        if _GEOMETRY is None:
            _GEOMETRY = json.load(open(os.path.join(HERE, 'geometry.json')))
        key = '%s-%d-%d-%d' % (kind, size, cols, faces)
        for i, row in enumerate(_GEOMETRY[key]['touch']):
            for j in row:
                T[i] |= 1 << j
        crosses = any(j // size != i // size for i in range(n) for j in bits(T[i]))
        if kind == 'lantern' and not crosses:
            # a plain lantern: the faces still stand in a ring, the last column of a face beside
            # the first column of the next, as on the linked lanterns
            rows = size // cols
            for fa in range(faces):
                fb = (fa + 1) % faces
                for r in range(rows):
                    x = fa * size + r * cols + cols - 1
                    for dr in (-1, 0, 1):
                        if 0 <= r + dr < rows:
                            y = fb * size + (r + dr) * cols
                            T[x] |= 1 << y
                            T[y] |= 1 << x
    for i in range(n):
        for j in bits(T[i]):
            T[j] |= 1 << i
    # a shaped board's rows stop at its holes: the full row is the union over the boards
    lines = {}
    for x in boards_of:
        for key, m in x['lineGroups']:
            lines[key] = lines.get(key, 0) | m
    return n, T, [0] * n, sorted(set(lines.values()))


def automorphisms(n, T, U, lines):
    """The pairs that were never seen apart from a shared region are read both ways, as touching
    and as free; the larger group wins. A real geometry is regular, so a wrong reading can only
    lose symmetries, and the reading that keeps the most is the one the object has."""
    if not any(U):
        return automorphisms_known(n, T, U, lines)
    zero = [0] * n
    a = automorphisms_known(n, T, zero, lines)
    b = automorphisms_known(n, [T[i] | U[i] for i in range(n)], zero, lines)
    return a if len(a) >= len(b) else b


def automorphisms_known(n, T, U, lines, cap=20000, budget=3000000):
    """Every permutation of the cells that keeps touching and lines (up to `cap`).

    Touching pairs must go to pairs that touch or are unknown, free pairs to free or unknown.
    """
    line_set = set(lines)
    member = [[] for _ in range(n)]
    for m in lines:
        for c in bits(m):
            member[c].append(m)
    inv = [(pop(T[i]) if not U[i] else -1, tuple(sorted(pop(m) for m in member[i]))) for i in range(n)]
    P = [T[i] | U[i] for i in range(n)]  # may touch
    order, parent, seen = [], {}, set()
    for root in range(n):
        if root in seen:
            continue
        seen.add(root)
        queue = [root]
        parent[root] = None
        while queue:
            v = queue.pop(0)
            order.append(v)
            for w in bits(T[v]):
                if w not in seen:
                    seen.add(w)
                    parent[w] = v
                    queue.append(w)
    out = []
    img = [-1] * n
    used = [False] * n
    mapped = [0]
    steps = [0]

    def ok(v, t):
        if inv[v] != inv[t]:
            return False
        for u in bits(mapped[0]):
            iu = img[u]
            if T[v] >> u & 1:
                if not (P[t] >> iu & 1):
                    return False
            elif not (U[v] >> u & 1):  # free
                if T[t] >> iu & 1:
                    return False
        return True

    def go(d):
        steps[0] += 1
        if len(out) >= cap or steps[0] > budget:
            return
        if d == n:
            perm = img[:]
            for m in lines:
                if sum(1 << perm[c] for c in bits(m)) not in line_set:
                    return
            out.append(perm)
            return
        v = order[d]
        p = parent[v]
        cand = bits(P[img[p]]) if p is not None else range(n)
        for t in cand:
            if not used[t] and ok(v, t):
                img[v] = t
                used[t] = True
                mapped[0] |= 1 << v
                go(d + 1)
                mapped[0] &= ~(1 << v)
                used[t] = False
                img[v] = -1

    go(0)
    return out


GEO_CACHE = {}
_POSSIBLE = {}


def possible_classes(x, geo, limit=12):
    """How many solution patterns (up to the shape's symmetries) the board's shape allows at all:
    every row, column, ring and loop with its number of lights, diagonals at most theirs, and no
    two lights touching. Regions are left out, since any pattern can be given regions. Counted up
    to `limit`, which is all the chapter rule needs."""
    n, T, perms = GEO_CACHE[geo]
    k = x['k']
    exact = sorted({m for key, m in x['lineGroups'] if key[0] != 'diag'})
    atmost = sorted({m for key, m in x['lineGroups'] if key[0] == 'diag'})
    key = (geo, tuple(exact), tuple(atmost), x['full'])
    if key in _POSSIBLE:
        return _POSSIBLE[key]
    found = set()
    member = [[gi for gi, m in enumerate(exact) if m >> c & 1] for c in range(n)]
    amember = [[gi for gi, m in enumerate(atmost) if m >> c & 1] for c in range(n)]
    nodes = [0]

    def go(cand, need, aneed, placed):
        nodes[0] += 1
        if len(found) >= limit or nodes[0] > 400000:
            return
        best = None
        for gi, m in enumerate(exact):
            if need[gi] == 0:
                continue
            a = cand & m
            if pop(a) < need[gi]:
                return
            if best is None or pop(a) < pop(best[1]):
                best = (gi, a)
        if best is None:
            sol = list(bits(placed))
            found.add(min(tuple(sorted(p[c] for c in sol)) for p in perms))
            return
        c = best[1] & -best[1]
        i = c.bit_length() - 1
        n1, a1 = need[:], aneed[:]
        cand1 = cand & ~c & ~T[i]
        ok = True
        for g in member[i]:
            n1[g] -= 1
            if n1[g] == 0:
                cand1 &= ~exact[g]
        for g in amember[i]:
            a1[g] -= 1
            if a1[g] == 0:
                cand1 &= ~atmost[g]
        if ok:
            go(cand1, n1, a1, placed | c)
        go(cand & ~c, need, aneed, placed)

    go(x['full'], [k] * len(exact), [k] * len(atmost), 0)
    _POSSIBLE[key] = frozenset('%s/%s' % ('-'.join(map(str, geo)), f) for f in found)
    return _POSSIBLE[key]


def solution_classes(results, extra):
    """Class id of every solved board, and the size of each geometry's group."""
    by_geo = {}
    for r in results:
        if r['solution'] is not None:
            by_geo.setdefault(extra[r['id']]['geometry'] + (r['k'],), []).append(r)
    groups = {}
    for geo, rs in by_geo.items():
        n, T, U, lines = geometry_structure([extra[r['id']] for r in rs])
        perms = automorphisms(n, T, U, lines)
        groups[geo] = len(perms)
        GEO_CACHE[geo] = (n, T, perms)
        for r in rs:
            sol = r['solution']
            r['solutionClass'] = '%s/%s' % ('-'.join(map(str, geo)), min(tuple(sorted(p[c] for c in sol)) for p in perms))
            labels = extra[r['id']]['labels']
            best = None
            for p in perms:
                moved = [None] * len(labels)
                for c, v in enumerate(labels):
                    moved[p[c]] = v
                f = canon(moved)
                if best is None or f < best:
                    best = f
            r['layoutClass'] = (geo, best)
            r['possibleSet'] = possible_classes(extra[r['id']], geo)
            r['possibleClasses'] = len(r['possibleSet'])
    return groups


# ---------------------------------------------------------------- loading


def load():
    D = load_json_parse(os.path.join(ROOT, 'public/legacy/js/063.js'), "const GL27_DATA=JSON.parse('")
    hs = open(os.path.join(ROOT, 'public/legacy/data/HINT_MODELS32.js'), encoding='utf-8').read()
    a = hs.index("const light=JSON.parse('") + len("const light=JSON.parse('")
    L = json.loads(hs[a:hs.index("')", a)])
    H = json.load(open(os.path.join(ROOT, 'public/legacy/data/hint-models-heavy.json')))
    G = load_json_parse(os.path.join(ROOT, 'public/legacy/js/117.js'), "bank=JSON.parse('")
    lib = {}
    s = open(os.path.join(ROOT, 'public/legacy/js/063.js'), encoding='utf-8').read()
    return D, L, H, G


def boards():
    D, L, H, G = load()
    chapter_of = {}
    for c in D['chapters']:
        for i, key in enumerate(c['keys']):
            chapter_of[key] = (c['family'], c['chapter'], i)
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
        regions = [int(v, 16) for g, v in groups if g[0] == 'region']
        lines = [int(v, 16) for g, v in groups if g[0] in ('row', 'col')]
        labels = [None] * n
        for ri, m in enumerate(regions):
            for c in bits(m):
                labels[c] = ri
        rows = size // cols if cols else size
        yield {
            'id': key, 'family': bd['family'], 'k': k, 'board': b, 'full': int(full, 16) if isinstance(full, str) else full,
            'regions': regions, 'lines': lines, 'labels': labels, 'faces': faces, 'rows': rows, 'cols': cols,
            'ring': bd['family'] in (3, 7, 11, 15), 'chapter': chapter_of.get(key), 'solution': None,
            'geometry': (GEOCLASS[bd['family']], size, cols, faces),
            'lineGroups': [(tuple(g), int(v, 16)) for g, v in groups if g[0] != 'region'],
        }
    for i, g in enumerate(G):
        b = geo_board(g)
        n = g['n']
        regs = {}
        for c, v in enumerate(g['reg']):
            regs.setdefault(v, 0)
            regs[v] |= 1 << c
        lines = [sum(1 << (y * n + x) for x in range(n)) for y in range(n)] + [sum(1 << (y * n + x) for y in range(n)) for x in range(n)]
        yield {
            'id': 'geo:%d' % i, 'family': 16 + g['f'], 'k': g['k'], 'board': b, 'full': (1 << n * n) - 1,
            'regions': list(regs.values()), 'lines': lines, 'labels': list(g['reg']), 'faces': 1, 'rows': n, 'cols': n,
            'ring': False, 'chapter': (16 + g['f'] * 2 + (g['k'] - 1), g['ch'], g['pos'] - 1) if g.get('ch') else None, 'solution': None,
            'geometry': ('geo%d' % g['f'], n * n, n, 1),
            'lineGroups': [(('line', i), m) for i, m in enumerate(lines)] + [(('diag', i), m) for i, (m, _) in enumerate(b.atmost)],
        }


# ---------------------------------------------------------------- per board


def region_metrics(x):
    k = x['k']
    regs = [m for m in x['regions'] if m]
    one_axis = 0
    for m in regs:
        if any(m & ~l == 0 for l in x['lines']):
            one_axis += 1
    spans = []
    for m in regs:
        spans.append(sum(1 for l in x['lines'] if m & l))
    n = max(1, len(regs))
    return {
        'regions': len(regs),
        'singleShare': round(sum(1 for m in regs if pop(m) <= k) / n, 3),
        'oneAxisShare': round(one_axis / n, 3),
        'multiAxisShare': round(1 - one_axis / n, 3),
        'meanAxisSpan': round(sum(spans) / n, 2),
    }


def check(x):
    b = x['board']
    out = {'id': x['id'], 'family': x['family'], 'k': x['k'], 'chapter': x['chapter']}
    errs = []
    # T4.7 regions
    for m in x['regions']:
        if not m:
            errs.append('empty region')
        elif pop(m) < x['k']:
            errs.append('region smaller than its lights')
    # T4.2 solutions
    sols = count_solutions(b, 2)
    out['solutions'] = len(sols)
    out['solution'] = sorted(bits(sols[0])) if len(sols) == 1 else None
    if len(sols) != 1:
        errs.append('%d solutions' % len(sols))
    # T4.3 ladder
    r = None if FAST else ladder(b, x['k'] == 2)
    out['deduction'] = r
    if not FAST and (not r or not r['solved']):
        errs.append('not solved by the ladder')
    out['candidates'] = pop(b.full)
    out.update(region_metrics(x))
    out['fingerprint'], out['layout'] = fingerprint(x['labels'], x['faces'], x['rows'], x['cols'], x['ring'])
    out['selfSymmetry'] = self_symmetry(x['labels'], x['faces'], x['rows'], x['cols'])
    out['errors'] = errs
    return out


def geo_parity():
    """T4.4: the game's rule in 117.js and this checker rule out the same cells."""
    import subprocess
    reps = json.loads(subprocess.check_output(['node', os.path.join(HERE, 'geo-rules.mjs')]))
    G = load()[3]
    bad = []
    for r in reps:
        b = geo_board(G[r['idx']])
        for i, want in enumerate(r['blocked']):
            got = b.conf[i]
            for m, k in b.atmost:  # a Bikube diagonal holds at most k: with one light it is full
                if k == 1 and m >> i & 1:
                    got |= m & ~(1 << i)
            got = sorted(bits(got))
            if got != sorted(want):
                bad.append(('geo:%d' % r['idx'], 'rule mismatch at cell %d: game %s, checker %s' % (i, sorted(set(want) - set(got)), sorted(set(got) - set(want)))))
                break
    return reps, bad


def main():
    sample = None
    if '--sample' in sys.argv:
        sample = int(sys.argv[sys.argv.index('--sample') + 1])
    t0 = time.time()
    results = []
    extra = {}
    for i, x in enumerate(boards()):
        if sample and i % max(1, 3148 // sample):
            continue
        extra[x['id']] = {k: x[k] for k in ('geometry', 'regions', 'lineGroups', 'board', 'labels', 'k', 'full')}
        results.append(check(x))
        if len(results) % 250 == 0:
            print('%d boards, %.0f s' % (len(results), time.time() - t0), file=sys.stderr)

    waived = json.load(open(os.path.join(HERE, 'exceptions.json')))['boards']
    pending = []
    reps, hard = geo_parity()
    # every rule is mandatory: a board on the exceptions list is itself an error
    for i in waived:
        hard.append((i, 'on the exceptions list (tools/validate/exceptions.json must stay empty)'))
    print('geometry rules compared on %d boards' % len(reps), file=sys.stderr)
    group_sizes = solution_classes(results, extra)
    print('symmetry groups: ' + ', '.join('%s=%d' % ('-'.join(map(str, g)), n) for g, n in sorted(group_sizes.items())), file=sys.stderr)
    waiting = []
    for r in results:
        for e in r['errors']:
            (waiting if r['id'] in waived else hard).append((r['id'], e))

    # T4.5 the same puzzle twice: same regions after a transformation the board allows and new colours
    by_fp = {}
    for r in results:
        if 'layoutClass' in r:
            by_fp.setdefault((r['k'], r['layoutClass']), []).append(r['id'])
    dupes = [ids for ids in by_fp.values() if len(ids) > 1]
    # T4.5 and T4.6 are reported and wait for the owner's decision on scope (docs/quality/boards.md);
    # set to True when it is made, so they stop the build like the other rules
    for ids in dupes:
        (hard if ENFORCE_PATTERNS else pending).append((', '.join(ids), 'the same puzzle'))

    # T4.6 the same solution pattern: at most two per chapter, never two in a row
    sym_issues = check_sequences(results, waived)
    capped = {w for w, ids, e in sym_issues if 'grensen er' in e}
    for where, ids, e in sym_issues:
        if not all(i in waived for i in ids):
            # in a chapter with too many boards of one pattern, the pairs in a row go with it
            enforce = ENFORCE_PATTERNS and (ENFORCE_CAP or where not in capped)
            (hard if enforce else pending).append((where + ' ' + ', '.join(ids), e))

    if FAST:
        plan = {}
        for (f, c), lst in sorted(chapters_of(results).items()):
            if any('på rad' in e for _, e in chapter_rule(lst)):
                new = reorder(lst)
                plan['%d:%d' % (f, c)] = [r['id'] for r in new] if new else None
        json.dump({'issues': [(w, ids, e) for w, ids, e in sym_issues], 'reorder': plan, 'dupes': dupes}, open('/tmp/patterns.json', 'w'), ensure_ascii=False, indent=1)
        print('%d issues, %d chapters to reorder (%d without a solution), %d dupes' % (len(sym_issues), len(plan), sum(1 for v in plan.values() if v is None), len(dupes)))
        return
    nested = [r['id'] for r in results if r['deduction'] and r['deduction']['nested']]
    for i in nested:
        if i not in waived:
            hard.append((i, 'block search inside a hypothesis (B3 review)'))
    metrics = [{k: v for k, v in r.items() if k not in ('fingerprint', 'layout', 'possibleSet', 'layoutClass')} for r in results]
    json.dump(metrics, open(os.path.join(HERE, 'metrics.json'), 'w'), separators=(',', ':'))
    write_report(results, hard, dupes, sym_issues, nested, waived, time.time() - t0, sample, pending)
    print('%d boards in %.0f s, %d hard errors, %d with nested hypothesis' % (len(results), time.time() - t0, len(hard), len(nested)))
    for h in hard[:40]:
        print('  ', *h)
    sys.exit(1 if hard else 0)


def chapter_rule(lst):
    """The owner's rule for one chapter (list of results in order). Returns the problems.

    A solution class may be used at most max(2, ceil(n / C)) times, C being the number of patterns
    the shape allows at all (the fewest over the boards of that class); with one possible pattern
    any number is fine. Two boards of one class in a row are wrong whenever an order without them
    exists for these boards; otherwise only the unavoidable number of such pairs is allowed."""
    n = len(lst)
    out = []
    by = {}
    for r in lst:
        by.setdefault(r['solutionClass'], []).append(r)
    # the patterns the chapter can hold: every pattern that at least one of its boards' shapes allows
    # (a shaped board's holes decide which patterns fit it), counted over the whole chapter
    union = set()
    for r in lst:
        union |= r['possibleSet']
    for cls, rs in by.items():
        C = len(union)
        cap = n if C <= 1 else max(2, -(-n // C))
        if len(rs) > cap:
            out.append(([r['id'] for r in rs], '%d brett med samme løsningsmønster, grensen er %d (%d mulige mønstre)' % (len(rs), cap, C)))
    m = max(len(v) for v in by.values())
    allowed = max(0, 2 * m - n - 1)
    pairs = [(a, b) for a, b in zip(lst, lst[1:]) if a['solutionClass'] == b['solutionClass'] and min(a['possibleClasses'], b['possibleClasses']) > 1]
    if len(pairs) > allowed:
        for a, b in pairs:
            out.append(([a['id'], b['id']], 'samme løsningsmønster to brett på rad'))
    return out


def chapters_of(results):
    ch = {}
    for r in results:
        if r['chapter'] and r.get('solutionClass'):
            f, c, i = r['chapter']
            ch.setdefault((f, c), []).append((i, r))
    return {k: [r for _, r in sorted(v, key=lambda t: t[0])] for k, v in ch.items()}


def check_sequences(results, waived):
    out = []
    for (f, c), lst in sorted(chapters_of(results).items()):
        for ids, e in chapter_rule(lst):
            out.append(('%s, kapittel %d:' % (fam(f), c), ids, e))
    return out


def reorder(lst, reach=2):
    """An order of the chapter that the rule accepts, moving no board more than `reach` places and
    as little as possible in total (so the difficulty staircase stays). None if there is none."""
    n = len(lst)
    if not chapter_rule(lst) or all('på rad' not in e for _, e in chapter_rule(lst)):
        return None
    best = [None, 10 ** 9]
    order = [None] * n
    used = [False] * n

    def go(pos, cost):
        if cost >= best[1]:
            return
        if pos == n:
            if not any('på rad' in e for _, e in chapter_rule(order)):
                best[0], best[1] = order[:], cost
            return
        for i in range(max(0, pos - reach), min(n, pos + reach + 1)):
            if used[i]:
                continue
            # every board must still find a place within reach
            if any(not used[j] and j < pos - reach + 1 for j in range(n)) and i != min(j for j in range(n) if not used[j]):
                continue
            r = lst[i]
            if pos and order[pos - 1]['solutionClass'] == r['solutionClass'] and r['possibleClasses'] > 1:
                pass  # allowed only when unavoidable; the full rule decides at the end
            used[i] = True
            order[pos] = r
            go(pos + 1, cost + abs(i - pos))
            used[i] = False
        order[pos] = None

    go(0, 0)
    return best[0]


def daily_runs(results):
    """Dagens lists: days in a row with the same solution pattern (reported, not a rule yet)."""
    D = load()[0]
    cls = {r['id']: r.get('solutionClass') for r in results}
    out = {}
    for name in ('daily', 'dailyTwo', 'master'):
        keys = D.get(name) or []
        out[name] = sum(1 for a, b in zip(keys, keys[1:]) if cls.get(a) and cls.get(a) == cls.get(b))
    return out


FAM = ['Klassisk', 'Formet', 'Lanterne', 'Sylinder', 'Kantkoblet lanterne', 'Lanterne delte farger', 'Kube', 'Sfære']


def fam(f):
    if f < 8:
        return FAM[f]
    if f < 16:
        return FAM[f - 8] + ' To lys'
    return ['Rosett', 'Bikube', 'Möbius', 'Torus'][(f - 16) % 4]


def write_report(results, hard, dupes, sym, nested, waived, secs, sample, pending=()):
    if sample:
        return
    os.makedirs(os.path.join(ROOT, 'docs/quality'), exist_ok=True)
    L = ['# Brettkvalitet (fase 4)', '', 'Generert av tools/validate/boards.py, som kjøres i CI ved hver endring. Tallene under gjelder hele banken.', '']
    L.append('| Kontroll | Resultat |')
    L.append('|---|---|')
    L.append('| Brett kontrollert | %d |' % len(results))
    L.append('| Nøyaktig én løsning (T4.2) | %d av %d |' % (sum(1 for r in results if r['solutions'] == 1), len(results)))
    L.append('| Løst med teknikkstigen (T4.3) | %d av %d |' % (sum(1 for r in results if r['deduction'] and r['deduction']['solved']), len(results)))
    L.append('| Like oppgaver (T4.5) | %d |' % len(dupes))
    L.append('| Brudd på symmetriregelen (T4.6) | %d |' % len(sym))
    L.append('| Ugyldige regioner (T4.7) | %d |' % sum(1 for r in results for e in r['errors'] if 'region' in e))
    L.append('| Blokksøk inni en antakelse (B3, til vurdering) | %d |' % len(nested))
    L.append('')
    NO = {'single': 'enkeltplass', 'shape': 'form', 'reserve': 'reservasjon', 'counting': 'telling', 'blocks': 'blokker',
          'attack': 'ser hele gruppen', 'pair': 'par', 'trial': 'prøve', 'short trial': 'kort prøve', 'long trial': 'lang prøve'}
    for k, order in ((1, ONE_NAMES[1:]), (2, TWO_NAMES[1:])):
        rs_k = [r for r in results if r['k'] == k and r['deduction']]
        L.extend(['## Høyeste nødvendige teknikk, %s' % ('Ett lys' if k == 1 else 'To lys'), ''])
        L.append('| Familie | Brett | ' + ' | '.join(NO[n] for n in order) + ' |')
        L.append('|---|---:|' + '---:|' * len(order))
        for f in sorted({r['family'] for r in rs_k}):
            rs = [r for r in rs_k if r['family'] == f]
            name = fam(f).replace(' To lys', '')
            L.append('| %s | %d | ' % (name, len(rs)) + ' | '.join(str(sum(1 for r in rs if r['deduction']['topName'] == n)) for n in order) + ' |')
        L.append('')
    if hard:
        L.extend(['## Feil som stopper bygget', ''])
        for h in hard[:200]:
            L.append('- %s: %s' % h)
        L.append('')
    if pending:
        L.extend(['## For mange brett med samme løsningsmønster (venter på beslutning)', '', 'Kan bare rettes med nye brett. Rapporteres, men stopper ikke bygget før eier har godkjent utskiftingen (ENFORCE_CAP i tools/validate/boards.py).', ''])
        for h in pending:
            L.append('- %s: %s' % h)
        L.append('')
    if waived:
        L.extend(['## Venter på beslutning', '', 'Disse brettene bryter en regel, men stopper ikke bygget før eier har bestemt seg (tools/validate/exceptions.json).', ''])
        for i, why in waived.items():
            L.append('- %s: %s' % (i, why))
        L.append('')
    L.append('Kjøretid: %.0f s.' % secs)
    open(os.path.join(ROOT, 'docs/quality/boards.md'), 'w').write('\n'.join(L) + '\n')


if __name__ == '__main__':
    main()
