#!/usr/bin/env python3
"""Fase 5B: turns the approved plan into the inputs of npm run import (scripts/legacy).

  - chapter orders of the families 0-15: one-light-order.json and the two-light plans
  - new layouts of replaced boards (families 0-15): one-light-fase5.json, two-light plans
  - the geometry bank: geo-bank-5b.json (new order by permanent id, new puzzles with new ids)

Inputs: tools/difficulty/plan5b-orders.json, tools/difficulty/geo5b-report.json and the new boards
in tools/difficulty/new-boards-5b.jsonl (mutate5b.py).
"""
import json
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.join(HERE, '..', '..')
LEG = os.path.join(ROOT, 'scripts', 'legacy')
sys.path.insert(0, os.path.join(HERE, '..', 'validate'))
import bankcache  # noqa: E402
from analyze import bits, load_json_parse  # noqa: E402

TWO = {8: 'two-light-klassisk.json', 9: 'two-light-formbrett.json', 11: 'two-light-sylindre.json', 14: 'two-light-kuber.json', 15: 'two-light-sfaerer.json'}
SKIP = {'final51_shared_6_6_5106_019'}  # shared-colour lantern: its cross-face regions are not written by this tool


def dump(path, obj):
    json.dump(obj, open(path, 'w'), ensure_ascii=False, indent=1)
    open(path, 'a').write('\n')


def main():
    orders = json.load(open(os.path.join(HERE, 'plan5b-orders.json')))
    geo = json.load(open(os.path.join(HERE, 'geo5b-report.json')))
    new = {}
    for line in open(os.path.join(HERE, 'new-boards-5b.jsonl')):
        new.update(json.loads(line))
    results, extra = bankcache.load()
    touch = json.load(open(os.path.join(ROOT, 'tools', 'validate', 'geometry.json')))
    H = json.load(open(os.path.join(ROOT, 'public', 'legacy', 'data', 'hint-models-heavy.json')))

    # ---- families 0-15: chapter orders
    one = json.load(open(os.path.join(LEG, 'one-light-order.json')))
    for f in range(8):
        chs = orders[str(f)]
        one['families'][str(f)] = [chs[str(c)] for c in sorted(map(int, chs))]
    if 'Fase 5B' not in one['note']:
        one['note'] += ' Fase 5B (28 Dec 2026): chapter orders from difficulty model v1 (tools/difficulty/plan5b.py).'
    dump(os.path.join(LEG, 'one-light-order.json'), one)
    for f, name in TWO.items():
        p = json.load(open(os.path.join(LEG, name)))
        chs = orders[str(f)]
        p['chapters'] = [chs[str(c)] for c in sorted(map(int, chs))]
        dump(os.path.join(LEG, name), p)

    # ---- families 0-15: new layouts (one light; no two-light board of these families is replaced)
    plan = {'note': 'Fase 5B (28 Dec 2026): one-light boards replaced for difficulty model v1 (trivial boards over the chapter limit, and the easiest boards before a jump). Board id @5, save revision 7. Made by tools/difficulty/mutate5b.py.', 'family': -1, 'kind': 'mixed', 'boards': {}}
    rev7 = []
    for key, b in sorted(new.items()):
        if key.startswith('geo:') or key in SKIP:
            continue
        x = extra[key]
        kind, size, cols, faces = x['geometry']
        T = touch['%s-%d-%d-%d' % (kind, size, cols, faces)]['touch']
        if kind == 'lantern' and x['family'] == 2:  # plain lantern: no touching across faces
            T = [[j for j in row if j // size == i // size] for i, row in enumerate(T)]
        lines = [m for k2, m in x['lineGroups']]
        regs = b['regions']
        conf = {}
        conf0 = H[key][1]
        for c in conf0:
            ci = int(c)
            if b['labels'][ci] is None:
                conf[c] = conf0[c]
                continue
            m = sum(1 << j for j in T[ci]) | 1 << ci
            for g in lines + regs:
                if g >> ci & 1:
                    m |= g
            conf[c] = format(m, 'x')
        plan['boards'][key] = {'map': [-1 if v is None else v for v in b['labels']], 'solution': b['solution'], 'analog': key, 'conflicts': conf,
                               'faces': faces, 'faceSize': size, 'fase5': '%s, logic %.0f (band %s, was %.0f), %s' % (b['why'], b['L'], b['band'], b['was'], b['top'])}
        rev7.append(key)
    dump(os.path.join(LEG, 'one-light-fase5.json'), plan)

    # ---- the geometry bank
    G = load_json_parse(os.path.join(ROOT, 'public/legacy/js/117.js'), "bank=JSON.parse('")
    ids = [str(b.get('id', i)) for i, b in enumerate(G)]
    by_id = {ids[i]: i for i in range(len(G))}
    order = [None] * (4 * 140)
    tail = []
    newer = {}
    next_id = 1000
    for f in range(4):
        base = f * 140
        one_ch = orders[str(16 + 2 * f)]
        two_ch = orders[str(17 + 2 * f)]
        slots = [k for c in sorted(map(int, one_ch)) for k in one_ch[str(c)]]
        slots += [k for c in sorted(map(int, two_ch)) for k in two_ch[str(c)]]
        slots += geo[str(17 + 2 * f)]['omitted']
        assert len(slots) == 140, (f, len(slots))
        for p, key in enumerate(slots):
            old = key[4:]
            if key in new:
                nid = str(next_id)
                next_id += 1
                newer[nid] = {'from': old, 'reg': [v for v in new[key]['labels']], 'logic': round(new[key]['L'], 1)}
                order[base + p] = nid
                tail.append(old)  # the replaced puzzle keeps its id, outside the campaign
            else:
                order[base + p] = old
    used = set(order) | set(tail)
    tail += [i for i in ids if i not in used]
    plan_geo = {'note': 'Fase 5B (28 Dec 2026): geometry boards by permanent id. Index = place in the campaign (family * 140, Ett lys 80, To lys 40 in four chapters, then the 20 left out). New puzzles have ids from 1000; the puzzles they replace keep their ids after the 560 campaign places. Made by tools/difficulty/apply5b.py.',
                'order': order + tail, 'new': newer}
    dump(os.path.join(LEG, 'geo-bank-5b.json'), plan_geo)
    print('families 0-15: %d new layouts (rev 7), geometry: %d new puzzles, %d entries' % (len(rev7), len(newer), len(order) + len(tail)), file=sys.stderr)
    json.dump(rev7, open(os.path.join(HERE, 'rev7-keys.json'), 'w'))


if __name__ == '__main__':
    main()
