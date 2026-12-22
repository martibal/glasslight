#!/usr/bin/env python3
"""Board graphs for gen2g.c, and scoring of its output with the analyze3 ladder.

    python3 tools/difficulty/graph.py cube | /tmp/gen2g ...      # graph for the generator
    python3 tools/difficulty/graph.py score cube < out.jsonl     # adds "result" to each line
"""
import json
import os
import sys

sys.path.insert(0, os.path.dirname(__file__))
from analyze import Board, ROOT, load_json_parse  # noqa: E402


def cube():
    S = load_json_parse(os.path.join(ROOT, 'public/legacy/js/061-glCP13Quota.js'), "const GLCP13_SPECS=JSON.parse('")
    H = json.load(open(os.path.join(ROOT, 'public/legacy/data/hint-models-heavy.json')))
    key = next(k for k, v in S.items() if v.get('topology') == 'globalCube')
    groups, conflicts = H[key]
    n = 96
    fixed = [int(v, 16) for g, v in groups if g[0] != 'region']
    conf = [int(conflicts[str(i)], 16) & ~(1 << i) for i in range(n)]
    # edge neighbours: touching cells that share a loop
    orth = [[j for j in range(n) if conf[i] >> j & 1 and any(L >> i & 1 and L >> j & 1 for L in fixed)] for i in range(n)]
    return n, fixed, conf, orth


def cells(m):
    return [i for i in range(m.bit_length()) if m >> i & 1]


def dump(g):
    n, fixed, conf, orth = g
    out = ['%d %d' % (n, len(fixed))]
    out += [' '.join(map(str, [len(cells(m))] + cells(m))) for m in fixed]
    out += [' '.join(map(str, [len(cells(m))] + cells(m))) for m in conf]
    out += [' '.join(map(str, [len(o)] + o)) for o in orth]
    print('\n'.join(out))


def board(g, regions):
    n, fixed, conf, _ = g
    ex = [(m, 2) for m in fixed]
    for r in sorted(set(regions)):
        ex.append((sum(1 << i for i in range(n) if regions[i] == r), 2))
    return Board(n, ex, [], conf, 2 * (len(ex) - len(fixed)))


if __name__ == '__main__':
    graphs = {'cube': cube}
    if sys.argv[1] == 'score':
        import analyze3 as A3
        g = graphs[sys.argv[2]]()
        for line in sys.stdin:
            x = json.loads(line)
            x['result'] = A3.solve(board(g, x['regions']))
            print(json.dumps(x), flush=True)
    else:
        dump(graphs[sys.argv[1]]())
