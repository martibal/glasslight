#!/usr/bin/env python3
"""Fase 5B: new boards by rebuilding the board they replace (docs/metodikk-analyse.md 5.1).

Start from the board to replace and move one cell at a time to a neighbouring region (regions stay
connected and large enough for their lights). A move is kept only if the board still has exactly
one solution and its logic (model v1) moves towards the band the plan asks for. When the board is
in the band and not trivial, every fase 4 requirement is checked on it: one solution, B3, pattern
rule of the chapter, no copy of another board, no technique the family has not used by then.

    GL_ONLY=one python3 tools/difficulty/mutate5b.py     # everything but two-light geometry
    python3 tools/difficulty/mutate5b.py                 # everything
Writes /tmp/mutate5b.jsonl (one line per board found).
"""
import json
import os
import random
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, '..', 'validate'))
import bankcache  # noqa: E402
import boards as B  # noqa: E402
import gen5b as GB  # noqa: E402
import model_v1 as M  # noqa: E402
import model5a as MA  # noqa: E402
from analyze import bits, pop  # noqa: E402

OUT = '/tmp/mutate5b.jsonl'


def regions_of(x):
    return [m for m in x['regions'] if m]


def connected(mask, orth):
    cs = list(bits(mask))
    if not cs:
        return False
    seen = {cs[0]}
    st = [cs[0]]
    while st:
        a = st.pop()
        for j in orth[a]:
            if mask >> j & 1 and j not in seen:
                seen.add(j)
                st.append(j)
    return len(seen) == len(cs)


def evaluate(x, regions, meas_d):
    sol_all = None
    b = None
    # the solution is not known after a move: solve for it
    b0 = GB.describe(x, regions, [0] * (len(regions) * x['k']))
    sols = B.count_solutions(b0, 2)
    if len(sols) != 1:
        return None
    sol_all = sorted(bits(sols[0]))
    b = GB.describe(x, regions, sol_all)
    xx = dict(x)
    xx['board'] = b
    xx['regions'] = regions
    m = MA.measure(xx)
    if not m:
        return None
    d = dict(meas_d)
    d['m'] = m
    d['meanAxisSpan'] = round(sum(sum(1 for l in x['lineGroups'] if r & l[1]) for r in regions) / max(1, len(regions)), 2)
    M.score_all([d])
    return {'b': b, 'sol': sol_all, 'm': m, 'L': d['L'], 'trivial': d['trivial']}


def main():
    rng = random.Random(int(os.environ.get('GL_SEED', '9137')))
    only = os.environ.get('GL_ONLY')
    repl = json.load(open('/tmp/repl5b.json'))
    done = set()
    if os.path.exists(OUT):
        for line in open(OUT):
            done |= set(json.loads(line))
    meas = {d['id']: d for d in json.load(open(os.path.join(HERE, 'model5a.json')))}
    M.score_all(list(meas.values()))
    results, extra = bankcache.load()
    info = {r['id']: r for r in results}
    layouts = {(r['k'], r['layoutClass']) for r in results}
    orders = json.load(open(os.path.join(HERE, 'plan5b-orders.json')))
    seen_top = {}
    for f, chs in orders.items():
        top = 0
        for c in sorted(chs, key=int):
            top = max([top] + [meas[k]['m']['top'] for k in chs[c]])
            seen_top[(f, c)] = top
    for f, c, key, why, lo, hi in repl:
        x = extra[key]
        pooled = key.startswith('geo:') and x['k'] == 2
        if key in done or (only == 'one' and pooled) or (only == 'pool' and not pooled):
            continue
        geo = x['geometry'] + (x['k'],)
        n, T, perms = B.GEO_CACHE[geo]
        orth = GB.orth_of(x, T)
        target = (lo + hi) / 2
        regions = list(regions_of(x))
        seed = os.environ.get('GL_SEED_HEAVY')  # start from an older layout (a hint-models-heavy.json)
        if seed:
            groups = json.load(open(seed)).get(key, [[]])[0]
            old = [int(v, 16) for g, v in groups if g[0] == 'region']
            if old:
                regions = old
        cur = evaluate(x, regions, meas[key])
        found = None
        for step in range(4000):
            # move one border cell (not the only light-free cell a region needs) to a neighbour region
            ri = rng.randrange(len(regions))
            cells = list(bits(regions[ri]))
            if len(cells) <= x['k'] + 1:
                continue
            c0 = rng.choice(cells)
            nbr = [rj for rj in range(len(regions)) if rj != ri and any(regions[rj] >> j & 1 for j in orth[c0])]
            if not nbr:
                continue
            rj = rng.choice(nbr)
            new = list(regions)
            new[ri] &= ~(1 << c0)
            new[rj] |= 1 << c0
            if not connected(new[ri], orth):
                continue
            ev = evaluate(x, new, meas[key])
            if not ev:
                continue
            better = abs(ev['L'] - target) <= abs(cur['L'] - target) if cur else True
            if better or rng.random() < 0.05:
                regions, cur = new, ev
            if cur and lo <= cur['L'] <= hi and not cur['trivial'] and cur['m']['top'] <= seen_top[(f, c)]:
                ok = check(x, key, f, c, regions, cur, perms, n, info, layouts, orders)
                if ok:
                    found = ok
                    break
        if not found:
            print('no board for', key, f, c, why, lo, hi, 'last L', cur and cur['L'], file=sys.stderr, flush=True)
            continue
        layouts.add((x['k'], found.pop('_lay')))
        info[key] = {**info[key], 'solutionClass': found['class']}
        found.update({'why': why, 'band': [lo, hi], 'was': meas[key]['L'], 'family': f, 'chapter': c, 'steps_taken': step})
        with open(OUT, 'a') as fh:
            fh.write(json.dumps({key: found}) + '\n')
        print(key, f, c, why, 'L %.0f (band %d-%d, was %.0f) after %d moves' % (found['L'], lo, hi, found['was'], step), found['top'], file=sys.stderr, flush=True)


def check(x, key, f, c, regions, cur, perms, n, info, layouts, orders):
    geo = x['geometry'] + (x['k'],)
    sol = cur['sol']
    cls = '%s/%s' % ('-'.join(map(str, geo)), min(tuple(sorted(p[q] for q in sol)) for p in perms))
    chapter = [dict(info[k]) for k in orders[f][c]]
    pos = orders[f][c].index(key)
    old = info[key]
    chapter[pos] = {'id': key, 'solutionClass': cls, 'possibleSet': old['possibleSet'], 'possibleClasses': old['possibleClasses']}
    if any(key in ids for ids, e in B.chapter_rule(chapter)):
        return None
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
        return None
    r = B.ladder(cur['b'], x['k'] == 2)
    if not r or not r['solved'] or r['nested']:
        return None
    return {'regions': regions, 'labels': labels, 'solution': sol, 'class': cls, 'L': cur['L'], 'top': cur['m']['topName'], 'steps': cur['m']['steps'], '_lay': (geo[:4], lay)}


if __name__ == '__main__':
    main()
