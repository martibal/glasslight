#!/usr/bin/env python3
"""Extends Dagens To lys from 90 to 365 boards with generated ones.

The new days follow the old ones (the list is only appended, so every day that has been played
keeps its board). Classic and shaped boards alternate as before, and day i gets about the
difficulty of day i mod 90, so the rhythm of the week stays. Each board copies the tables of the
existing daily board the analysis rates the same (its analog).

    python3 tools/difficulty/daily_two.py CLASSIC.jsonl FORM_DIR > scripts/legacy/daily-two-extra.json
CLASSIC.jsonl: scored flat 10x10 boards (gen2.c, score_specs.py). FORM_DIR: <key>.sc files of boards
generated on the shapes of the shaped daily boards (gen2g.c, graph.py masked:<key>).
"""
import glob
import hashlib
import json
import os
import sys

HERE = os.path.dirname(__file__)
sys.path.insert(0, HERE)
from analyze import ROOT, load_json_parse  # noqa: E402
import graph  # noqa: E402
from staircase import score  # noqa: E402

TOTAL = 365


def main():
    D = load_json_parse(os.path.join(ROOT, 'public/legacy/js/063.js'), "const GL27_DATA=JSON.parse('")
    info = {b['id']: b for b in json.load(open(os.path.join(HERE, 'boards3.json')))}
    old = D['dailyTwo']
    kind = lambda k: 'form' if '_form_' in k else 'classic'
    pool = {'classic': [], 'form': []}
    for line in open(sys.argv[1]):
        x = json.loads(line)
        if x['result'] and x['result']['top'] != 9:
            pool['classic'].append({'map': x['regions'], 'solution': sorted(x['solution']), 's': score(x['result'])})
    for f in glob.glob(os.path.join(sys.argv[2], '*.sc')):
        mask = os.path.basename(f)[:-3]
        _, active = graph.masked(mask)
        for line in open(f):
            x = json.loads(line)
            if not x['result'] or x['result']['top'] == 9:
                continue
            m = [-1] * 100
            for i, c in enumerate(active):
                m[c] = x['regions'][i]
            pool['form'].append({'map': m, 'solution': sorted(active[i] for i in x['solution']), 's': score(x['result'])})
    seen = set()
    out = []
    for day in range(len(old), TOTAL):
        like = old[day % len(old)]
        t = kind(like)
        target = score(info[like]['result'])
        free = [b for b in pool[t] if json.dumps(b['map']) not in seen]
        b = min(free, key=lambda b: abs(b['s'] - target))
        seen.add(json.dumps(b['map']))
        an = min((k for k in old if kind(k) == t), key=lambda k: (abs(score(info[k]['result']) - b['s']), k))
        h = hashlib.sha256(json.dumps({'map': b['map'], 'solution': b['solution']}).encode()).hexdigest()
        out.append({'key': 'R4daily2_%s_10_%s' % (t, h[:16]), 'analog': an, 'map': b['map'], 'solution': b['solution'], 'score': round(b['s'], 2), 'target': round(target, 2)})
    print(json.dumps({'note': 'Dagens To lys, days 91-365: generated boards appended to GL27_DATA.dailyTwo (tools/difficulty/daily_two.py).', 'boards': out}, indent=1))


if __name__ == '__main__':
    main()
