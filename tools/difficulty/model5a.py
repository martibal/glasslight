#!/usr/bin/env python3
"""Fase 5A: difficulty indicators for every board, measured through the whole solve (T5.1).

The board is solved with the same ladder as the quality gate (tools/validate/boards.py). After
every step the state is read again, because a region changes its logical value as candidates go:

  forced share      regions whose remaining candidates are exactly what they still need
  axis-locked share how strongly open regions lock a line: candidates on one line, weighted by
                    the region's need over that line's remaining quota
  multi-axis share  the rest of the open regions (1 - lock strength)
  configurations    ways to place a region's remaining lights on its candidates (log2, mean)
  chain             longest run of steps that place no light (also outside hypotheses)
  minimal verified  with every technique below the highest one used, the ladder gets stuck
  candidates        remaining candidate cells per light still to place
  bottlenecks       times the simple steps had run out and a harder one was needed
  depth             longest chain inside a hypothesis (trial), and number of trials
  simple share      lights placed by the simplest steps (single cell, shape, reserve)

The indicators go on three axes (T5.2): logic, workload, orientation. No weights are fixed here
(T5.1b); the report shows distributions and a proposal for the owner.

    python3 tools/difficulty/model5a.py           # writes tools/difficulty/model5a.json
"""
import json
import math
import os
import sys
import time

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, '..', 'validate'))
sys.argv.append('--patterns')  # boards.py: no chapter planning output wanted, only its functions
import boards as B  # noqa: E402
from analyze import bits, pop  # noqa: E402

SIMPLE1 = {1, 2}        # one light: single, reserve
SIMPLE2 = {1, 2, 3}     # two lights: single, shape, reserve


def state_read(b, s, region_ids, line_ids):
    """Regions still open: forced (candidates are exactly what it needs), lock strength (its
    candidates lie on one line; strength = its need over that line's remaining need, so a region that
    takes the whole quota of a line locks it fully), and candidate configurations (ways to place
    its remaining lights on its candidates without two touching)."""
    forced = 0
    lock = 0.0
    open_ = 0.0
    configs = []
    active = 0
    for gi in region_ids:
        m, _ = b.exact[gi]
        need = s.need[gi]
        if need <= 0:
            continue
        a = s.cand & m
        active += 1
        if pop(a) == need:
            forced += 1
            configs.append(1)
            continue
        best = 0.0
        for li in line_ids:
            lm, _ = b.exact[li]
            if a & ~lm == 0 and s.need[li] > 0:
                best = max(best, min(1.0, need / s.need[li]))
        lock += best
        open_ += 1 - best
        cells = list(bits(a))
        if need == 1:
            configs.append(len(cells))
        else:
            n = 0
            for i, c in enumerate(cells):
                for d in cells[i + 1:]:
                    if not (b.conf[c] >> d & 1):
                        n += 1
            configs.append(max(1, n))
    return active, forced, lock, open_, configs


def measure(x):
    b = x['board']
    two = x['k'] == 2
    steps = B.TWO if two else B.ONE
    names = B.TWO_NAMES if two else B.ONE_NAMES
    simple = SIMPLE2 if two else SIMPLE1
    line_set = {m for key, m in x['lineGroups'] if key[0] != 'diag'}
    region_set = set(x['regions'])
    region_ids = [gi for gi, (m, _) in enumerate(b.exact) if m in region_set]
    line_ids = [gi for gi, (m, _) in enumerate(b.exact) if m in line_set and m not in region_set]
    s = B.A1.State(b)
    B.Probe.longest = B.Probe.trials = 0
    seq = []
    by_tech = {}
    reads = []
    lights_by = {}
    streak = 0
    bottlenecks = 0
    first_adv = None
    chain = run = 0
    guard = 0
    while pop(s.placed) < b.lights:
        guard += 1
        if guard > 20000 or B.A1.broken(b, s):
            return None
        active, forced, lock, open_, configs = state_read(b, s, region_ids, line_ids)
        left = b.lights - pop(s.placed)
        cfg = sum(math.log2(c) for c in configs) / max(1, len(configs))
        reads.append((active, forced, lock, open_, pop(s.cand) / max(1, left), cfg))
        before = pop(s.placed)
        used = next((k for k in range(1, len(steps)) if steps[k](b, s)), None)
        if used is None:
            return None
        seq.append(used)
        by_tech[names[used]] = by_tech.get(names[used], 0) + 1
        lights_by[used] = lights_by.get(used, 0) + pop(s.placed) - before
        # read before the step: the lights the simple steps had found when the first advanced one came
        if used not in simple and first_adv is None:
            first_adv = before
        # reasoning length: steps in a row that place no light (eliminations the next light needs)
        run = 0 if pop(s.placed) > before else run + 1
        chain = max(chain, run)
        if used in simple:
            streak += 1
        else:
            if streak:
                bottlenecks += 1
            streak = 0
    n = max(1, len(reads))
    share = lambda i: round(sum(r[i] / max(1, r[0]) for r in reads) / n, 3)
    first = reads[0] if reads else (1, 0, 0, 0, 0, 0)
    return {
        'steps': len(seq),
        'top': max(seq) if seq else 1,
        'topName': names[max(seq)] if seq else names[1],
        'uses': by_tech,
        'advanced': sum(1 for u in seq if u not in simple),
        'advancedPerLight': round(sum(1 for u in seq if u not in simple) / b.lights, 3),
        # lights found before the first advanced step was needed (the spec's "enkel løsningsandel")
        'simpleLightShare': round((b.lights if first_adv is None else first_adv) / b.lights, 3),
        'bottlenecks': bottlenecks,
        'trials': B.Probe.trials,
        'depth': B.Probe.longest,
        'chain': chain,
        'forcedShare': share(1),
        'axisLockedShare': share(2),
        'multiAxisShare': share(3),
        'startForcedShare': round(first[1] / max(1, first[0]), 3),
        'startAxisLockedShare': round(first[2] / max(1, first[0]), 3),
        'configBits': round(sum(r[5] for r in reads) / n, 3),
        'startConfigBits': round(first[5], 3),
        'minimalVerified': below_fails(x, max(seq) if seq else 1),
        'candidatesPerLight': round(sum(r[4] for r in reads) / n, 2),
        'startCandidatesPerLight': round(first[4], 2),
    }


def below_fails(x, top):
    """The highest technique is also the lowest that is enough: with every technique below it the
    ladder must get stuck (True), or the board needs nothing harder (True when top is the first)."""
    if top <= 1:
        return True
    b = x['board']
    steps = (B.TWO if x['k'] == 2 else B.ONE)[:top]
    s = B.A1.State(b)
    guard = 0
    while pop(s.placed) < b.lights:
        guard += 1
        if guard > 20000 or B.A1.broken(b, s):
            return True
        if not any(steps[k](b, s) for k in range(1, len(steps))):
            return True
    return False


def main():
    t0 = time.time()
    D = B.load()[0]
    chapter_of = {}
    for c in D['chapters']:
        for i, key in enumerate(c['keys']):
            chapter_of[key] = (c['family'], c['chapter'], i)
    out = []
    for i, x in enumerate(B.boards()):
        m = measure(x)
        kind, size, cols, faces = x['geometry']
        regs = [r for r in x['regions'] if r]
        out.append({
            'id': x['id'], 'family': x['family'], 'k': x['k'], 'kind': kind, 'cells': pop(x['full']), 'faces': faces,
            'cols': cols, 'lights': x['board'].lights, 'regions': len(regs),
            'singleRegions': sum(1 for r in regs if pop(r) <= x['k']),
            'meanAxisSpan': round(sum(sum(1 for l in x['lineGroups'] if r & l[1]) for r in regs) / max(1, len(regs)), 2),
            'chapter': x['chapter'] if x['chapter'] else chapter_of.get(x['id']),
            'm': m,
        })
        if len(out) % 250 == 0:
            print('%d boards, %.0f s' % (len(out), time.time() - t0), file=sys.stderr)
    json.dump(out, open(os.path.join(HERE, 'model5a.json'), 'w'), separators=(',', ':'))
    print('%d boards in %.0f s, %d not solved' % (len(out), time.time() - t0, sum(1 for o in out if not o['m'])), file=sys.stderr)


if __name__ == '__main__':
    main()
