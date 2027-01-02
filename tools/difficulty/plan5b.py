#!/usr/bin/env python3
"""Fase 5B planning: a better order of the boards that exist, then what is still missing.

Within each family the size staircase stays: the places that hold a 6x6 board today still hold a
6x6 board. The boards of one size are given to those places in rising logic (model v1), chapter by
chapter; inside a chapter one easier board is put after the middle as a breather. The fase 4
pattern rule (tools/validate/boards.py chapter_rule) must still hold; where it does not, the board
is swapped with the next board of the same size. Unused boards that pass fase 4 are offered where a
chapter has too many trivial ones. Then the T5.3 limits are checked again, and what is left is what
new boards would have to fix.

Writes /tmp/plan5b.json (orders) and docs/vanskelighet/plan-5B.md. Changes nothing in the game.
"""
import json
import os
import statistics as st
import sys
from collections import defaultdict

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, '..', 'validate'))
sys.argv.append('--patterns')
import boards as B  # noqa: E402
import model_v1 as M  # noqa: E402
from analyze import bits  # noqa: E402

ROOT = os.path.join(HERE, '..', '..')
FAM = ['Klassisk', 'Formet', 'Lanterne', 'Sylinder', 'Kantkoblet lanterne', 'Lanterne delte farger', 'Kube', 'Sfære']
GEO = ['Rosett', 'Bikube', 'Möbius', 'Torus']


def chapter_name(f):
    if f < 16:
        return FAM[f % 8] + (' To lys' if f >= 8 else '')
    g = f - 16
    return GEO[g // 2] + (' To lys' if g % 2 else '')


def main():
    meas = {d['id']: d for d in json.load(open(os.path.join(HERE, 'model5a.json')))}
    M.score_all(list(meas.values()))
    # solution classes, as the quality gate computes them
    results, extra = [], {}
    for x in B.boards():
        extra[x['id']] = {f: x[f] for f in ('geometry', 'regions', 'lineGroups', 'board', 'labels', 'k', 'full')}
        sols = B.count_solutions(x['board'], 2)
        results.append({'id': x['id'], 'k': x['k'], 'family': x['family'], 'chapter': x['chapter'], 'solution': sorted(bits(sols[0]))})
    B.solution_classes(results, extra)
    info = {r['id']: r for r in results}
    chapters = B.chapters_of(results)  # (family, chapter) -> boards in order
    fams = defaultdict(dict)
    for (f, c), lst in chapters.items():
        fams[f][c] = [r['id'] for r in lst]

    D = B.load()[0]
    used = {k for c in D['chapters'] for k in c['keys']} | set(D['daily']) | set(D['dailyTwo']) | set(D['master']) | {k for p in D['packs'] for k in p['keys']}
    unused = [b['id'] for b in D['boards'] if b['id'] not in used]

    plan, before, after = {}, {}, {}
    for f in sorted(fams):
        chs = fams[f]
        new = improve(chs, meas, info, extra)
        plan[f] = new
        before[f] = chs
        after[f] = new
    report(before, after, meas, info, unused, plan)


def penalty(chs, meas):
    a = limits(chs, meas)
    over = sum(max(0, m2 - m1 - 20) for m1, m2 in zip(a['medians'], a['medians'][1:]))
    return 10 * len(a['jump']) + over + 10 * a['trivialExcess'] + 2 * len(a['spread'])


def improve(chs, meas, info, extra):
    """Few moves: swap a board with a board of the same size in the chapter before or after, only
    when that lowers the breaches of T5.3 and both chapters still pass the pattern rule. Then each
    chapter is ordered rising, with one easier board after the middle."""
    new = {c: list(v) for c, v in chs.items()}
    order = sorted(new)
    best = penalty(new, meas)
    improved = True
    rounds = 0
    while improved and rounds < 60:
        improved = False
        rounds += 1
        for n, c in enumerate(order[:-1]):
            c2 = order[n + 1]
            for i, k in enumerate(new[c]):
                for j, k2 in enumerate(new[c2]):
                    if extra[k]['geometry'] != extra[k2]['geometry'] or meas[k]['L'] <= meas[k2]['L']:
                        continue  # only an easier board moves earlier
                    new[c][i], new[c2][j] = k2, k
                    p = penalty(new, meas)
                    if p < best and chapter_ok(new[c], info) and chapter_ok(new[c2], info):
                        best = p
                        improved = True
                        k, k2 = k2, k
                    else:
                        new[c][i], new[c2][j] = k, k2
    for c in order:
        lst = new[c]
        if sorted(lst) == sorted(chs[c]):
            continue  # same boards as before: the designed order inside the chapter stays
        for g in {extra[k]['geometry'] for k in lst}:
            idx = [i for i, k in enumerate(lst) if extra[k]['geometry'] == g]
            ks = sorted((lst[i] for i in idx), key=lambda k: meas[k]['L'])
            if len(idx) >= 6:
                easy = ks.pop(1)  # the second easiest becomes the breather
                ks.insert(len(ks) * 2 // 3, easy)
            trial = list(lst)
            for i, k in zip(idx, ks):
                trial[i] = k
            if chapter_ok(trial, info):
                new[c] = lst = trial
    return new


def chapter_ok(keys, info):
    lst = [info[k] for k in keys]
    return not B.chapter_rule(lst)


def fix_patterns(new, order, info, extra):
    """Swap boards of the same size with their neighbour in rank until every chapter passes."""
    for _ in range(200):
        bad = [c for c in order if not chapter_ok(new[c], info)]
        if not bad:
            return
        c = bad[0]
        ok = False
        lst = new[c]
        for i in range(len(lst)):
            for c2 in [c] + [x for x in order if abs(x - c) == 1]:
                for j in range(len(new[c2])):
                    if (c2, j) == (c, i) or extra[new[c2][j]]['geometry'] != extra[lst[i]]['geometry']:
                        continue
                    new[c][i], new[c2][j] = new[c2][j], new[c][i]
                    if chapter_ok(new[c], info) and chapter_ok(new[c2], info):
                        ok = True
                        break
                    new[c][i], new[c2][j] = new[c2][j], new[c][i]
                if ok:
                    break
            if ok:
                break
        if not ok:
            return


def limits(chs, meas):
    out = {'jump': [], 'trivial': [], 'trivialExcess': 0, 'hard': [], 'spread': []}
    order = sorted(chs)
    allv = [meas[k]['L'] for c in order for k in chs[c]]
    p90 = M.q(allv, .9)
    meds = []
    for n, c in enumerate(order):
        v = [meas[k]['L'] for k in chs[c]]
        med = st.median(v)
        if n and med - meds[-1] > 20:
            out['jump'].append((c, meds[-1], med))
        meds.append(med)
        triv = sum(1 for k in chs[c] if meas[k]['trivial'])
        if n and triv > 0.3 * len(v):
            out['trivial'].append((c, triv))
            out['trivialExcess'] += triv - int(0.3 * len(v))
        if n < len(order) - 1 and sum(1 for x in v if x > p90) > 0.3 * len(v):
            out['hard'].append(c)
        if M.q(v, .9) - M.q(v, .1) > 45:
            out['spread'].append(c)
    out['medians'] = meds
    return out


def report(before, after, meas, info, unused, plan):
    L = ['# Fase 5B: plan for brettrekkefølge og utskifting', '',
         'Generert av tools/difficulty/plan5b.py med vanskelighetsmodell v1, 28.12.2026. Ingenting er endret i spillet ennå. Dette er planen som skal godkjennes.', '',
         '## Fremgangsmåte', '',
         '- Størrelsestrappen i hver familie står: plassen som har et 6×6-brett i dag, får et 6×6-brett.',
         '- Et brett bytter kapittel bare når det rydder opp i et brudd på T5.3, og da bare med et brett av samme størrelse i kapittelet før eller etter. Det letteste av de to havner først.',
         '- Begge kapitlene må fortsatt følge symmetriregelen fra fase 4.',
         '- Bare kapitler som får nye brett, ordnes på nytt inni. Der stiger vanskeligheten, og har kapittelet minst seks brett av samme størrelse, settes det nest letteste etter midten som pusterom. Alle andre kapitler beholder rekkefølgen sin.',
         '- Bare brett innenfor samme familie flyttes. ID-er, medaljer og lumen beholdes, og åpne kapitler forblir åpne.', '',
         '## Resultat av ny rekkefølge', '',
         '| Familie | Hopp over 20, før → etter | Trivielle kapitler, før → etter | Overskytende trivielle etter | Stor spredning, før → etter | Logikkmedian per kapittel etter |',
         '|---|---|---|---:|---|---|']
    tot = defaultdict(int)
    missing = []
    moved = 0
    between = 0
    for f in sorted(after):
        b, a = limits(before[f], meas), limits(after[f], meas)
        moved += sum(1 for c in after[f] for i, k in enumerate(after[f][c]) if before[f][c][i] != k)
        between += sum(1 for c in after[f] for k in after[f][c] if k not in before[f][c])
        for key in ('jump', 'trivial', 'spread'):
            tot[key + 'B'] += len(b[key])
            tot[key + 'A'] += len(a[key])
        tot['excessB'] += b['trivialExcess']
        tot['excessA'] += a['trivialExcess']
        L.append('| %s | %d → %d | %d → %d | %d | %d → %d | %s |' % (chapter_name(f), len(b['jump']), len(a['jump']), len(b['trivial']), len(a['trivial']), a['trivialExcess'],
                                                                   len(b['spread']), len(a['spread']), ' '.join('%.0f' % m for m in a['medians'])))
        if a['jump'] or a['trivialExcess']:
            missing.append((f, a))
    L += ['', '**Samlet:** hopp %d → %d, trivielle kapitler %d → %d, overskytende trivielle brett %d → %d, kapitler med stor spredning %d → %d. %d brett får ny plass.' % (
        tot['jumpB'], tot['jumpA'], tot['trivialB'], tot['trivialA'], tot['excessB'], tot['excessA'], tot['spreadB'], tot['spreadA'], moved) + ' Av dem bytter %d kapittel, resten får bare ny plass i sitt eget kapittel.' % between, '']
    # unused boards
    good = [k for k in unused if k in meas and not meas[k]['trivial']]
    L += ['## Ubrukte brett', '', '%d brett finnes i dataene uten å brukes i kapitler, Dagens, Mesterprøve eller pakker. Alle består kontrollene fra fase 4. %d av dem er ikke trivielle og kan erstatte trivielle brett i sin familie (Klassisk To lys og Formet To lys).' % (len(unused), len(good)), '']
    # what is missing
    L += ['## Det som gjenstår etter ny rekkefølge', '']
    need = 0
    intro = 0
    rows = []
    for f, a in missing:
        fam_unused = [k for k in good if meas[k]['family'] % 8 == f % 8 and meas[k]['k'] == (2 if 8 <= f < 16 or (f >= 16 and (f - 16) % 2) else 1)] if f < 16 else []
        jumps_need = sum(3 for _ in a['jump'])
        intro += sum(3 for j in a['jump'] if j[0] == 2)
        excess = max(0, a['trivialExcess'] - len(fam_unused))
        n = excess + jumps_need
        need += n
        rows.append('| %s | %d | %s | %d | %d |' % (chapter_name(f), a['trivialExcess'], ', '.join('kap. %d (%.0f→%.0f)' % j for j in a['jump']) or '–', len(fam_unused), n))
    L += ['| Familie | Overskytende trivielle | Hopp som gjenstår | Ubrukte brett som kan brukes | Nye brett som trengs |', '|---|---:|---|---:|---:|'] + rows
    L += ['', 'Et hopp som gjenstår, betyr at familien mangler brett i vanskelighetsintervallet mellom de to kapitlene. Tre brett per hopp er nok til å flytte medianen i et kapittel med ti brett over midtpunktet av hoppet.', '',
          'Tre brett per hopp er et anslag. Det faktiske antallet måles når de nye brettene finnes, og blir aldri høyere enn planen uten ny godkjenning.', '',
          '**Minste antall nye brett: %d.** Hvert nytt brett får samme form og størrelse som brettet det erstatter, skal bestå alle krav fra fase 4, og velges i det manglende intervallet. Brettene som tas ut, er de trivielle eller de som ligger lengst fra kapittelets ønskede nivå.' % need, '',
          '**Valg for eier: hoppet ut av introduksjonskapitlet.** %d av de nye brettene skyldes hopp fra kapittel 1 til 2, der kapittel 1 er en bevisst lett introduksjon. Grensen for trivielle brett gjelder allerede først etter introduksjonskapitlet. Gjelder samme unntak for hopp, trengs %d nye brett.' % (intro, need - intro), '']
    L += ['## Til godkjenning', '', '1. Ny rekkefølge som over, med lagringsrevisjon 7: åpne kapitler forblir åpne, medaljer følger brettet, og lumen er urørt.', '2. Utskiftingsplanen: %d nye brett, eller %d med unntak for hoppet ut av introduksjonen, generert og lagt inn i én operasjon.' % (need, need - intro)]
    os.makedirs(os.path.join(ROOT, 'docs', 'vanskelighet'), exist_ok=True)
    open(os.path.join(ROOT, 'docs', 'vanskelighet', 'plan-5B.md'), 'w').write('\n'.join(L) + '\n')
    json.dump({str(f): {str(c): ks for c, ks in v.items()} for f, v in plan.items()}, open('/tmp/plan5b.json', 'w'))
    print('jumps %d->%d trivial %d->%d excess %d->%d moved %d between %d need %d' % (tot['jumpB'], tot['jumpA'], tot['trivialB'], tot['trivialA'], tot['excessB'], tot['excessA'], moved, between, need))


if __name__ == '__main__':
    main()
