#!/usr/bin/env python3
"""Fase 5B: the new boards of the approved replacement plan (docs/vanskelighet/plan-5B.md).

For each board to replace (/tmp/repl5b.json: family, chapter, key, reason, logic band) a new board
of the same shape and light count is made and accepted only if it has exactly one solution, is
solved within B3, is no copy of any board, keeps the chapter within the pattern rule of fase 4,
falls in the logic band of model v1, is not trivial, and needs no technique the family has not
already used by that chapter. Two-light geometry boards come from the C generator (gen2g.c, pools
in /tmp/g5); the rest are grown here around a chosen pattern.

    python3 tools/difficulty/gen5b.py > /tmp/new5b.json
"""
import json
import os
import random
import statistics as st
import sys
from collections import defaultdict

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, '..', 'validate'))
sys.argv.append('--patterns')
import boards as B  # noqa: E402
import replace as R  # noqa: E402
import model_v1 as M  # noqa: E402
import model5a as MA  # noqa: E402
from analyze import bits, pop, Board, load_json_parse  # noqa: E402


def orth_of(x, T):
    """Side neighbours (for growing regions): a grid per face, with the columns wrapping on a
    cylinder or sphere; on the geometry boards the touching cells that share a row or column."""
    kind, size, cols, faces = x['geometry']
    n = size * faces
    live = x['full']
    if kind.startswith('geo'):
        lines = [m for key, m in x['lineGroups'] if key[0] == 'line']
        return [[j for j in bits(T[i]) if live >> j & 1 and any(L >> i & 1 and L >> j & 1 for L in lines)] for i in range(n)]
    rows = size // cols
    wrap = kind in ('cylinder', 'sphere')
    out = []
    for i in range(n):
        f, p = divmod(i, size)
        r, c = divmod(p, cols)
        nb = []
        for dr, dc in ((-1, 0), (1, 0), (0, -1), (0, 1)):
            rr, cc = r + dr, c + dc
            if wrap:
                cc %= cols
            if 0 <= rr < rows and 0 <= cc < cols:
                j = f * size + rr * cols + cc
                if live >> j & 1:
                    nb.append(j)
        out.append(nb)
    return out


def real_touch(x, T):
    """The touching the game rules for this board. A plain lantern (family 2) is four separate
    faces: the shape's ring of faces (used for symmetry) does not make cells on two faces touch."""
    kind, size, cols, faces = x['geometry']
    if kind != 'lantern' or x['family'] != 2:
        return T
    out = []
    for i, t in enumerate(T):
        f = i // size
        out.append(t & (((1 << size) - 1) << (f * size)))
    return out


def describe(x, regions, sol):
    """The checks' form of a candidate: board (with diagonal limits on Bikube), and its measure."""
    k, live = x['k'], x['full']
    n = len(x['labels'])
    exact = sorted({m for key, m in x['lineGroups'] if key[0] != 'diag'})
    atmost = [(m, k) for key, m in x['lineGroups'] if key[0] == 'diag']
    T = real_touch(x, B.GEO_CACHE[x['geometry'] + (k,)][1])
    groups = [(m, k) for m in exact] + [(m, k) for m in regions]
    conf = [0] * n
    for i in bits(live):
        cf = T[i]
        if k == 1:
            for m, _ in groups:
                if m >> i & 1:
                    cf |= m
            for m, kk in atmost:
                if kk == 1 and m >> i & 1:
                    cf |= m
        conf[i] = cf & ~(1 << i) & live
    b = Board(n, groups, atmost if k == 2 else [], conf, len(sol))
    return b


def main():
    rng = random.Random(5281)
    repl = json.load(open('/tmp/repl5b.json'))
    meas = {d['id']: d for d in json.load(open(os.path.join(HERE, 'model5a.json')))}
    M.score_all(list(meas.values()))
    results, extra = [], {}
    for x in B.boards():
        extra[x['id']] = x
        sols = B.count_solutions(x['board'], 2)
        results.append({'id': x['id'], 'k': x['k'], 'family': x['family'], 'chapter': x['chapter'], 'solution': sorted(bits(sols[0]))})
    B.solution_classes(results, {k: {f: v[f] for f in ('geometry', 'regions', 'lineGroups', 'board', 'labels', 'k', 'full')} for k, v in extra.items()})
    info = {r['id']: r for r in results}
    layouts = {(r['k'], r['layoutClass']) for r in results}
    orders = json.load(open(os.path.join(HERE, 'plan5b-orders.json')))
    # techniques the family uses up to each chapter (no new technique comes in earlier)
    seen_top = {}
    for f, chs in orders.items():
        top = 0
        for c in sorted(chs, key=int):
            top = max([top] + [meas[k]['m']['top'] for k in chs[c]])
            seen_top[(f, c)] = top
    G = load_json_parse(os.path.join(B.ROOT, 'public/legacy/js/117.js'), "bank=JSON.parse('")
    pools = {}
    out = {}
    part = os.environ.get('GL_PART')  # 'one': boards grown here, 'pool': two-light geometry boards
    for f, c, key, why, lo, hi in repl:
        x = extra[key]
        pooled = key.startswith('geo:') and x['k'] == 2
        if (part == 'one' and pooled) or (part == 'pool' and not pooled):
            continue
        geo = x['geometry'] + (x['k'],)
        n, T, perms = B.GEO_CACHE[geo]
        chapter = [dict(info[k]) for k in orders[f][c]]
        pos = orders[f][c].index(key)
        old = info[key]
        found = None
        source = None
        if key.startswith('geo:') and x['k'] == 2:
            g = G[int(key[4:])]
            path = '/tmp/g5/geo%d_%d.jsonl' % (g['f'], g['n'])
            pools.setdefault(path, [json.loads(line) for line in open(path)] if os.path.exists(path) else [])
            source = pools[path]
        tries = len(source) if source is not None else 3000
        orth = orth_of(x, T)
        for t in range(tries):
            if source is not None:
                cand = source[t]
                if cand.get('used'):
                    continue
                regs = {}
                for q, r in enumerate(cand['regions']):
                    regs.setdefault(r, 0)
                    regs[r] |= 1 << q
                regions = [regs[r] for r in sorted(regs)]
                sol = sorted(cand['solution'])
            else:
                made = R.make(rng, x, T, perms, orth)
                if not made:
                    continue
                regions, sol, _ = made
            b = describe(x, regions, sol)
            s2 = B.count_solutions(b, 2)
            if len(s2) != 1 or sorted(bits(s2[0])) != sol:
                continue
            cls = '%s/%s' % ('-'.join(map(str, geo)), min(tuple(sorted(p[q] for q in sol)) for p in perms))
            trial = list(chapter)
            trial[pos] = {'id': key, 'solutionClass': cls, 'possibleSet': old['possibleSet'], 'possibleClasses': old['possibleClasses']}
            if any(key in ids for ids, e in B.chapter_rule(trial)):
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
            xx = dict(x)
            xx['board'] = b
            xx['regions'] = regions
            m = MA.measure(xx)
            if not m or m['top'] > seen_top[(f, c)]:
                continue
            r = B.ladder(b, x['k'] == 2)
            if not r or not r['solved'] or r['nested']:
                continue
            d = dict(meas[key])
            d['m'] = m
            d['meanAxisSpan'] = round(sum(sum(1 for l in x['lineGroups'] if rr & l[1]) for rr in regions) / max(1, len(regions)), 2)
            M.score_all([d])
            if d['trivial'] or not (lo <= d['L'] <= hi):
                continue
            found = {'regions': regions, 'labels': labels, 'solution': sol, 'class': cls, 'L': d['L'], 'top': m['topName'], 'steps': m['steps'], 'why': why, 'band': [lo, hi], 'was': meas[key]['L'], 'family': f, 'chapter': c}
            if source is not None:
                cand['used'] = True
            break
        if not found:
            print('no board for', key, f, c, why, lo, hi, file=sys.stderr)
            continue
        layouts.add((x['k'], (geo[:4], lay)))
        orders[f][c][pos] = key  # same place; the chapter's pattern list now has the new class
        info[key] = {**old, 'solutionClass': found['class']}
        out[key] = found
        with open('/tmp/new5b.partial.jsonl', 'a') as fh:
            fh.write(json.dumps({key: found}) + '\n')
        print(key, f, c, why, 'L %.0f (band %d-%d, was %.0f)' % (found['L'], lo, hi, found['was']), found['top'], file=sys.stderr)
    json.dump(out, sys.stdout)


if __name__ == '__main__':
    main()
