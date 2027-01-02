#!/usr/bin/env python3
"""Score flat two-light specs ({"n","regions","solution"} per line) with the analyze3 ladder.

    python3 tools/difficulty/score_specs.py < boards.jsonl > scored.jsonl
"""
import json
import os
import sys

sys.path.insert(0, os.path.dirname(__file__))
import analyze3 as A3  # noqa: E402
from analyze import Board, bits  # noqa: E402


def board(sp):
    n = sp['n']
    nn = n * n
    ex = [(sum(1 << (r * n + k) for k in range(n)), 2) for r in range(n)]
    ex += [(sum(1 << (r * n + k) for r in range(n)), 2) for k in range(n)]
    for g in sorted(set(sp['regions'])):
        ex.append((sum(1 << c for c in range(nn) if sp['regions'][c] == g), 2))
    conf = [0] * nn
    for c in range(nn):
        r, k = divmod(c, n)
        for dr in (-1, 0, 1):
            for dk in (-1, 0, 1):
                if (dr or dk) and 0 <= r + dr < n and 0 <= k + dk < n:
                    conf[c] |= 1 << ((r + dr) * n + k + dk)
    return Board(nn, ex, [], conf, 2 * n)


def score(sp):
    b = board(sp)
    res = A3.solve(b)
    return res


if __name__ == '__main__':
    for line in sys.stdin:
        sp = json.loads(line)
        sp['result'] = score(sp)
        print(json.dumps(sp), flush=True)
