#!/usr/bin/env python3
"""Plans a two-light family as a gentle staircase with generated boards.

For each board size the family's existing boards are matched against an even ramp of difficulty.
Ramp steps with no existing board close enough get a generated board, and the existing boards that
matched nothing (surplus, mostly easy) give their keys to the new ones. Chapters keep their board
sizes, are filled in rising order, and get easier boards as breathers. A larger size starts 1.5
below where the smaller size ended, so a new size is a short step back, not a restart.

    python3 tools/difficulty/staircase.py FAMILY TWO_FAMILY KIND OUT.json SIZE=FILE.jsonl ...
    e.g. staircase.py 3 11 flat scripts/legacy/two-light-sylindre.json 72=/tmp/sc_cyl6.jsonl ...

Difficulty is the score from analyze3 (boards3.json for existing boards, "result" in the files).
"""
import json
import math
import os
import statistics as st
import sys

HERE = os.path.dirname(__file__)


def score(r):
    t = r['top']
    n = r['uses'][6] + r['uses'][7]
    return t * 0.5 if t <= 6 else 3 + math.log2(1 + n) + (1 if t >= 8 else 0)


def main():
    fam, two, kind, out = int(sys.argv[1]), int(sys.argv[2]), sys.argv[3], sys.argv[4]
    files = dict(a.split('=') for a in sys.argv[5:])
    d = [b for b in json.load(open(os.path.join(HERE, 'boards3.json'))) if b['family'] == fam and b['chapter']]
    ex = [dict(id=b['id'], size=b['cells'], s=score(b['result']), ch=b['chapter'], pos=b['pos'], new=False) for b in d]
    gen = {}
    for size, f in files.items():
        gen[int(size)] = [dict(id='new%s_%d' % (size, i), size=int(size), s=score(x['result']), new=True, spec=x)
                          for i, x in enumerate(map(json.loads, open(f))) if x['result'] and x['result']['top'] != 9]
    chapters = sorted(set(b['ch'] for b in ex))
    quota = {c: {} for c in chapters}
    for b in ex:
        quota[b['ch']][b['size']] = quota[b['ch']].get(b['size'], 0) + 1
    before = [st.median(b['s'] for b in ex if b['ch'] == c) for c in chapters]

    chosen, drops, adds = [], [], []
    prev_hi = None
    for size in sorted(set(b['size'] for b in ex)):
        tier = sorted([b for b in ex if b['size'] == size], key=lambda b: b['s'])
        k = len(tier)
        lo, hi = tier[0]['s'], tier[-2]['s'] if k > 2 else tier[-1]['s']
        # a larger size starts a little below where the smaller one ended, not from the bottom
        if prev_hi is not None:
            lo = min(hi, max(lo, prev_hi - 1.5))
        prev_hi = hi
        ramp = [lo + (hi - lo) * i / (k - 1) for i in range(k)] if k > 1 else [lo]
        ramp[-1] = max(ramp[-1], tier[-1]['s'])
        free = tier[:]
        need = []
        for t in ramp:
            near = min(free, key=lambda b: abs(b['s'] - t)) if free else None
            if near and abs(near['s'] - t) <= 0.45:
                free.remove(near)
                chosen.append(near)
            else:
                need.append(t)
        # surplus boards give their keys; easiest first, and never a board from the harder half of
        # its size (a hard board is content, not surplus)
        free.sort(key=lambda b: b['s'])
        middle = st.median(b['s'] for b in tier)
        keep_hard = [b for b in free if b['s'] > middle]
        free = [b for b in free if b['s'] <= middle]
        need = need[:len(free)]
        chosen += keep_hard
        if os.environ.get('NEEDS'):
            # dry run: which boards give their keys, and the difficulty each new board should have
            for t, old in zip(need, free):
                print(json.dumps({'size': size, 'target': round(t, 2), 'key': old['id'], 'score': round(old['s'], 2)}))
            continue
        used = set()
        for t, old in zip(need, free):
            # a shaped board keeps its own outline: its new layout was generated on its mask
            own = [g for g in gen[size] if g['id'] not in used and g['spec'].get('mask') == old['id']]
            nb = min(own or [g for g in gen[size] if g['id'] not in used and 'mask' not in g['spec']], key=lambda g: abs(g['s'] - t))
            used.add(nb['id'])
            adds.append((nb, old))
            chosen.append(nb)
            drops.append(old)
        chosen += free[len(need):]

    if os.environ.get('NEEDS'):
        return
    # breathers: first board of chapter 3 on, and the sixth of the last half of the chapters
    late = chapters[len(chapters) // 2:]
    slots = {c: ([0] if i >= 2 else []) + ([5] if c in late and i >= 3 else []) for i, c in enumerate(chapters)}
    # straight rising order per size gives each chapter's level
    bysize = {s: sorted([b for b in chosen if b['size'] == s], key=lambda b: b['s']) for s in set(b['size'] for b in chosen)}
    rough, cursor = {}, {s: 0 for s in bysize}
    for c in chapters:
        row = []
        for s, q in sorted(quota[c].items()):
            row += bysize[s][cursor[s]:cursor[s] + q]
            cursor[s] += q
        rough[c] = st.median(b['s'] for b in row)
    left = chosen[:]
    dips = {}
    for c in chapters:
        for sl in slots[c]:
            sizes = set(quota[c])
            pool = [b for b in left if b['size'] in sizes and 1.0 < b['s'] < rough[c] - 0.8] or [b for b in left if b['size'] in sizes and b['s'] < rough[c]]
            b = min(pool, key=lambda b: abs(b['s'] - (rough[c] - 1.5)))
            left.remove(b)
            dips[(c, sl)] = b
    bysize = {s: sorted([b for b in left if b['size'] == s], key=lambda b: b['s']) for s in set(b['size'] for b in left)}
    cursor = {s: 0 for s in bysize}
    rows = []
    for c in chapters:
        q = dict(quota[c])
        for (cc, _), b in dips.items():
            if cc == c:
                q[b['size']] -= 1
        rest = []
        for s, n in sorted(q.items()):
            rest += bysize[s][cursor[s]:cursor[s] + n]
            cursor[s] += n
        rest.sort(key=lambda b: (b['size'], b['s']))
        row = []
        for i in range(10):
            row.append(dips[(c, i)] if (c, i) in dips else rest.pop(0))
        rows.append(row)
    after = [st.median(b['s'] for b in r) for r in rows]
    jump = lambda a: max(y - x for x, y in zip(a, a[1:]))
    print('before', [round(x, 1) for x in before], 'max jump %.1f' % jump(before))
    print('after ', [round(x, 1) for x in after], 'max jump %.1f' % jump(after), 'new', len(adds))
    for c, r in zip(chapters, rows):
        print(' ', c, ' '.join('%.1f%s/%d' % (b['s'], '*' if b['new'] else '', b['size']) for b in r))
    kept = [b for b in chosen if not b['new']]
    boards = {}
    for nb, old in adds:
        an = min((b for b in kept if b['size'] == nb['size']), key=lambda b: (abs(b['s'] - nb['s']), b['id']))
        entry = {'solution': nb['spec']['solution'], 'analog': an['id'], 'score': round(nb['s'], 2), 'analogScore': round(an['s'], 2)}
        entry['regions' if kind == 'cube' else 'map'] = nb['spec']['regions']
        boards[old['id']] = entry
    ids = {nb['id']: old['id'] for nb, old in adds}
    json.dump({'note': 'Generated by tools/difficulty/staircase.py: %d generated boards take the keys of surplus boards; difficulty fields come from the analog board; chapters rise with easier boards as breathers.' % len(adds),
               'family': two, 'kind': kind, 'boards': boards, 'chapters': [[ids.get(b['id'], b['id']) for b in r] for r in rows]}, open(out, 'w'), indent=1)


if __name__ == '__main__':
    main()
