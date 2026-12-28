#!/usr/bin/env python3
"""Fase 5B: four chapters for the two-light geometry families (approved 28.12.2026).

Per family (Rosett, Bikube, Möbius, Torus with two lights): chapter 1 is the introduction (the
easiest boards, trivial ones allowed), chapters 2-4 hold every non-trivial board in rising logic
with at most three trivial boards each, so chapter 4 is the real challenge. If there are too few
non-trivial boards, the missing ones are made by rebuilding left-out boards (mutate5b.py); they are
new puzzles with new ids. The 20 left-out boards stay in the bank, outside the campaign.

Writes the four chapter lists into tools/difficulty/plan5b-orders.json (families 17, 19, 21, 23)
and the boards to rebuild into /tmp/repl5b.json.
"""
import json
import os
import statistics as st
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, '..', 'validate'))
import bankcache  # noqa: E402
import boards as B  # noqa: E402
import model_v1 as M  # noqa: E402


def main():
    meas = {d['id']: d for d in json.load(open(os.path.join(HERE, 'model5a.json')))}
    M.score_all(list(meas.values()))
    results, extra = bankcache.load()
    info = {r['id']: r for r in results}
    orders = json.load(open(os.path.join(HERE, 'plan5b-orders.json')))
    repl = []
    report = {}
    for f in range(4):
        code = str(16 + 2 * f + 1)
        ids = ['geo:%d' % i for i in range(f * 140 + 80, f * 140 + 140)]
        L = lambda k: meas[k]['L']
        nt = sorted((k for k in ids if not meas[k]['trivial']), key=L)
        tr = sorted((k for k in ids if meas[k]['trivial']), key=L)
        nt = nt[-30:]
        need = max(0, 21 - len(nt))
        slots_trivial = 30 - len(nt) - need  # at most 9: three per chapter
        assert slots_trivial <= 9, (f, slots_trivial)
        intro = tr[:10]
        rest_tr = tr[10:]
        hard_tr = rest_tr[-slots_trivial:] if slots_trivial else []
        seeds = [k for k in rest_tr if k not in hard_tr][-need:] if need else []
        omitted = [k for k in rest_tr if k not in hard_tr and k not in seeds]
        # chapters 2-4: non-trivial boards in thirds by logic, the new boards (seeds) in the lower two
        # thirds, trivial ones spread three per chapter at most
        # chapter 4: the hardest non-trivial boards (and trivial ones only if chapters 2-3 are full)
        t4 = max(0, slots_trivial - 6)
        ch4 = nt[-(10 - t4):] + hard_tr[-t4:] if t4 else nt[-10:]
        low = [k for k in nt if k not in ch4]
        tr23 = [k for k in hard_tr if k not in ch4]
        ch2, ch3 = low[:len(low) // 2], low[len(low) // 2:]
        for i, k in enumerate(tr23):
            (ch2 if i % 2 == 0 else ch3).append(k)
        for sd in seeds:
            (ch2 if len(ch2) <= len(ch3) else ch3).append(sd)
        thirds = [ch2, ch3, ch4]
        chapters = {'1': sorted(intro, key=L)}
        for c, keys in enumerate(thirds, start=2):
            keys = sorted(keys, key=lambda k: (L(k) if k not in seeds else 25))
            assert len(keys) == 10, (f, c, len(keys))
            if len(keys) >= 6:
                easy = keys.pop(1)
                keys.insert(len(keys) * 2 // 3, easy)
            chapters[str(c)] = keys
        # the pattern rule of fase 4: swap inside the chapter until it holds (new boards excluded:
        # they are checked when they are made)
        for c, keys in chapters.items():
            for _ in range(50):
                bad = B.chapter_rule([info[k] for k in keys if k not in seeds])
                if not bad:
                    break
                ids_bad = bad[0][0]
                i = keys.index(ids_bad[-1])
                j = (i + 2) % len(keys)
                keys[i], keys[j] = keys[j], keys[i]
        orders[code] = chapters
        for s in seeds:
            c = next(c for c, ks in chapters.items() if s in ks)
            repl.append([code, c, s, 'new', 20, 35])
        meds = [st.median([L(k) for k in chapters[c] if k not in seeds] or [0]) for c in sorted(chapters)]
        report[code] = {'nonTrivial': len(nt), 'new': need, 'omitted': omitted, 'medians': [round(m) for m in meds]}
        print('family', f, 'non-trivial', len(nt), 'new', need, 'chapter medians', [round(m) for m in meds], file=sys.stderr)
    json.dump(orders, open(os.path.join(HERE, 'plan5b-orders.json'), 'w'))
    json.dump(report, open(os.path.join(HERE, 'geo5b-report.json'), 'w'), indent=1)
    old = [r for r in json.load(open('/tmp/repl5b.json')) if r[0] not in ('17', '19', '21', '23')]
    json.dump(old + repl, open('/tmp/repl5b.json', 'w'))
    print(len(repl), 'boards to make', file=sys.stderr)


if __name__ == '__main__':
    main()
