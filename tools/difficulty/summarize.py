#!/usr/bin/env python3
"""Summaries of tools/difficulty/boards.json for the difficulty report."""
import json, statistics as st, collections, os, sys
d = json.load(open(os.path.join(os.path.dirname(__file__), 'boards.json')))
NAMES = {0: 'Klassisk', 1: 'Formbrett', 2: 'Lanterner', 3: 'Sylindre', 4: 'Kantkoblede lanterner', 5: 'Delte farger',
         6: 'Kuber', 7: 'Sfærer', 16: 'Rosett', 17: 'Bikube', 18: 'Möbius', 19: 'Torus'}
W = [0, 0, 0, 1, 2, 4, 8]  # weight of each use of T1..T6 (index = technique)


def score(x):
    r = x['result']
    hard = sum(W[t + 1] * n for t, n in enumerate(r['uses']))
    return r['top'] + min(0.99, hard / x['lights'] / 2)


def rank(a):
    s = sorted(range(len(a)), key=lambda i: a[i])
    r = [0] * len(a)
    for k, i in enumerate(s):
        r[i] = k
    return r


def spearman(a, b):
    if len(a) < 3:
        return None
    ra, rb = rank(a), rank(b)
    return round(st.correlation(ra, rb), 2)


for x in d:
    x['D'] = score(x)
out = {}
for k in (1, 2):
    rows = []
    for f in NAMES:
        g = [x for x in d if x['family'] == f and x['k'] == k]
        if not g:
            continue
        tops = collections.Counter(x['result']['top'] for x in g)
        singles = [x['singles'] / max(1, x['regions']) for x in g]
        D = [x['D'] for x in g]
        stored = [(x['storedTechnique'], x['result']['top']) for x in g if x['storedTechnique'] is not None]
        camp = [x for x in g if x['campaign'] and x['chapter']]
        chs = collections.defaultdict(list)
        for x in camp:
            chs[x['chapter']].append(x['D'])
        prog = [round(st.mean(chs[c]), 2) for c in sorted(chs)]
        rows.append({'family': NAMES[f], 'n': len(g), 'tops': {t: tops.get(t, 0) for t in range(1, 7)},
                     'meanD': round(st.mean(D), 2), 'corrSinglesD': spearman(singles, D),
                     'corrStored': spearman([a for a, _ in stored], [b for _, b in stored]) if len(stored) > 10 else None,
                     'chapters': prog})
    out[k] = rows
json.dump(out, sys.stdout, ensure_ascii=False, indent=1)
