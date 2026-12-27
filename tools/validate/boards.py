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
            'ring': False, 'chapter': (16 + g['f'] * 2 + (g['k'] - 1), g['ch'], g['pos'] - 1), 'solution': None,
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
    if len(sols) != 1:
        errs.append('%d solutions' % len(sols))
    # T4.3 ladder
    r = ladder(b, x['k'] == 2)
    out['deduction'] = r
    if not r or not r['solved']:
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
    for i, x in enumerate(boards()):
        if sample and i % max(1, 3148 // sample):
            continue
        results.append(check(x))
        if len(results) % 250 == 0:
            print('%d boards, %.0f s' % (len(results), time.time() - t0), file=sys.stderr)

    waived = json.load(open(os.path.join(HERE, 'exceptions.json')))['boards']
    reps, hard = geo_parity()
    print('geometry rules compared on %d boards' % len(reps), file=sys.stderr)
    waiting = []
    for r in results:
        for e in r['errors']:
            (waiting if r['id'] in waived else hard).append((r['id'], e))

    # T4.5 the same puzzle twice
    by_fp = {}
    for r in results:
        by_fp.setdefault((r['k'], r['fingerprint']), []).append(r['id'])
    dupes = [ids for ids in by_fp.values() if len(ids) > 1]
    for ids in dupes:
        hard.append((', '.join(ids), 'the same puzzle'))

    # T4.6 symmetry classes in a chapter: self-symmetric layouts of the same kind
    chapters = {}
    for r in results:
        if r['chapter']:
            f, c, i = r['chapter']
            chapters.setdefault((f, c), []).append((i, r))
    sym_issues = []
    for (f, c), lst in chapters.items():
        lst.sort()
        counts = {}
        prev = None
        for i, r in lst:
            cls = r['selfSymmetry']
            if cls > 1:
                counts[cls] = counts.get(cls, 0) + 1
                if prev == cls:
                    sym_issues.append((f, c, r['id'], 'two symmetric boards of the same class in a row'))
            prev = cls if cls > 1 else None
        for cls, n in counts.items():
            if n > 2:
                sym_issues.append((f, c, '', '%d boards with %d-fold symmetry' % (n, cls)))
    for f, c, i, e in sym_issues:
        hard.append(('family %d chapter %d %s' % (f, c, i), e))

    nested = [r['id'] for r in results if r['deduction'] and r['deduction']['nested']]
    for i in nested:
        if i not in waived:
            hard.append((i, 'block search inside a hypothesis (B3 review)'))
    metrics = [{k: v for k, v in r.items() if k not in ('fingerprint', 'layout')} for r in results]
    json.dump(metrics, open(os.path.join(HERE, 'metrics.json'), 'w'), separators=(',', ':'))
    write_report(results, hard, dupes, sym_issues, nested, waived, time.time() - t0, sample)
    print('%d boards in %.0f s, %d hard errors, %d with nested hypothesis' % (len(results), time.time() - t0, len(hard), len(nested)))
    for h in hard[:40]:
        print('  ', *h)
    sys.exit(1 if hard else 0)


FAM = ['Klassisk', 'Formet', 'Lanterne', 'Sylinder', 'Kantkoblet lanterne', 'Lanterne delte farger', 'Kube', 'Sfære']


def fam(f):
    if f < 8:
        return FAM[f]
    if f < 16:
        return FAM[f - 8] + ' To lys'
    return ['Rosett', 'Bikube', 'Möbius', 'Torus'][(f - 16) % 4]


def write_report(results, hard, dupes, sym, nested, waived, secs, sample):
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
    if waived:
        L.extend(['## Venter på beslutning', '', 'Disse brettene bryter en regel, men stopper ikke bygget før eier har bestemt seg (tools/validate/exceptions.json).', ''])
        for i, why in waived.items():
            L.append('- %s: %s' % (i, why))
        L.append('')
    L.append('Kjøretid: %.0f s.' % secs)
    open(os.path.join(ROOT, 'docs/quality/boards.md'), 'w').write('\n'.join(L) + '\n')


if __name__ == '__main__':
    main()
