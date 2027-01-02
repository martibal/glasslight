#!/usr/bin/env python3
"""Rising order inside each Ett lys chapter, with a breather in the second half of the family.

Chapters keep their boards. Inside a chapter, smaller boards come first and, within a size, the
easier ones (D from summarize.py). From the middle chapter on, the easiest board that would come
after position 6 moves to position 6, so each later chapter has a short step back.

    python3 tools/difficulty/onelight_order.py > scripts/legacy/one-light-order.json
"""
import json
import os
import statistics as st
import sys

HERE = os.path.dirname(__file__)
sys.path.insert(0, HERE)
from analyze import ROOT, load_json_parse  # noqa: E402

W = [0, 0, 0, 1, 2, 4, 8]  # as in summarize.py


def score(x):
    r = x['result']
    return r['top'] + min(0.99, sum(W[t + 1] * n for t, n in enumerate(r['uses'])) / x['lights'] / 2)


def main():
    D = load_json_parse(os.path.join(ROOT, 'public/legacy/js/063.js'), "const GL27_DATA=JSON.parse('")
    s = open(os.path.join(ROOT, 'public/legacy/js/063.js'), encoding='utf-8').read()
    # the order the game applies at start is the truth for chapter membership
    i = s.index('const order={"0:1":') + len('const order=')
    order = json.JSONDecoder().raw_decode(s[i:])[0]
    info = {x['id']: x for x in json.load(open(os.path.join(HERE, 'boards.json')))}
    out, report = {}, []
    for f in range(8):
        chapters = sorted(int(k.split(':')[1]) for k in order if k.split(':')[0] == str(f))
        rows = []
        for n, c in enumerate(chapters):
            keys = order['%d:%d' % (f, c)]
            missing = [k for k in keys if k not in info]
            if missing:
                raise SystemExit('no analysis for ' + missing[0])
            row = sorted(keys, key=lambda k: (info[k]['cells'], score(info[k]), k))
            if n >= len(chapters) // 2 and len(row) >= 8:
                tail = row[6:]
                easy = min(tail, key=lambda k: (score(info[k]), info[k]['cells']))
                if score(info[easy]) < score(info[row[5]]):
                    row.remove(easy)
                    row.insert(5, easy)
            rows.append(row)
        out[str(f)] = rows
        # how often the next board is clearly harder than the one before, before and after
        def climbs(rs):
            # steps to a board of the same size that is clearly easier
            a = [score(info[b]) - score(info[a_]) for r in rs for a_, b in zip(r, r[1:]) if info[a_]['cells'] == info[b]['cells']]
            return round(sum(1 for x in a if x < -0.5) / len(a), 2)
        report.append((f, climbs([order['%d:%d' % (f, c)] for c in chapters]), climbs(rows)))
    for f, b, a in report:
        print('family %d: same-size steps that drop more than 0.5, before %.2f after %.2f' % (f, b, a), file=sys.stderr)
    print(json.dumps({'note': 'Ett lys: rising order inside each chapter (tools/difficulty/onelight_order.py). Chapters keep their boards.', 'families': out}, indent=1))


if __name__ == '__main__':
    main()
