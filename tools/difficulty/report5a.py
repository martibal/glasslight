#!/usr/bin/env python3
"""Fase 5A report: distributions of the indicators and a proposed three-axis model.

Reads tools/difficulty/model5a.json (model5a.py) and writes docs/vanskelighet/analyse-5A.md and
docs/vanskelighet/kapitler-5A.md. The weights here are a PROPOSAL for the owner (T5.1b); nothing in
the game uses them until they are approved.
"""
import bisect
import json
import math
import os
import statistics as st
from collections import defaultdict

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.join(HERE, '..', '..')
D = json.load(open(os.path.join(HERE, 'model5a.json')))

FAM = ['Klassisk', 'Formet', 'Lanterne', 'Sylinder', 'Kantkoblet lanterne', 'Lanterne delte farger', 'Kube', 'Sfære']
GEO = ['Rosett', 'Bikube', 'Möbius', 'Torus']


def fam_name(d):
    f = d['family']
    if f < 8:
        return FAM[f] + (' To lys' if d['k'] == 2 else '')
    return GEO[(f - 16) % 4] + (' To lys' if d['k'] == 2 else '')


# ---------------------------------------------------------------- the two models
# topology: how hard it is to keep the shape in mind (orientation), 0 flat .. 1 hardest
TOPO = {0: 0.0, 1: 0.15, 3: 0.4, 7: 0.6, 2: 0.5, 4: 0.7, 5: 0.8, 6: 0.9}
TOPO_GEO = {0: 0.5, 1: 0.6, 2: 0.8, 3: 0.8}
LADDER_MAX = {1: 5, 2: 8}
ABSOLUTE = {'topLevel', 'topology'}  # already on a fixed 0..1 scale

# model A: the first proposal (5A, 28.12.2026)
A_LOGIC = {1: [('topLevel', .30), ('advancedPerLight', .25), ('bottlenecks', .15), ('trials', .10), ('depth', .10), ('notSimple', .10)]}
A_LOGIC[2] = A_LOGIC[1]
# model B: the revision (region structure and locking in logic, own weights for two lights)
B_LOGIC = {1: [('regionStructure', .30), ('advancedPerLight', .25), ('topLevel', .15), ('bottlenecks', .15), ('notSimple', .15)],
           2: [('regionConfig', .25), ('advancedPerLight', .20), ('contradiction', .20), ('topLevel', .15), ('bottlenecks', .10), ('notSimple', .10)]}
WORK_W = [('steps', .40), ('cells', .30), ('candidatesPerLight', .30)]
A_ORIENT = [('topology', .40), ('faces', .20), ('multiAxisShare', .25), ('meanAxisSpan', .15)]
B_ORIENT = [('topology', .50), ('faces', .30), ('meanAxisSpan', .20)]  # locking moved to logic


def raw(d):
    m = d['m']
    f = d['family']
    topo = TOPO.get(f, 0.5) if f < 8 else TOPO_GEO[(f - 16) % 4]
    return {
        'topLevel': (m['top'] - 1) / (LADDER_MAX[d['k']] - 1),
        'advancedPerLight': m['advancedPerLight'], 'bottlenecks': m['bottlenecks'], 'trials': m['trials'], 'depth': m['depth'],
        'chain': m['chain'], 'notSimple': 1 - m['simpleLightShare'],
        # open regions not held by a line, through the solve (1 - forced - lock strength)
        'unlocked': m['multiAxisShare'], 'configBits': m['configBits'],
        'steps': m['steps'], 'cells': d['cells'], 'candidatesPerLight': m['candidatesPerLight'],
        'topology': topo, 'faces': d['faces'], 'multiAxisShare': m['multiAxisShare'], 'meanAxisSpan': d['meanAxisSpan'],
    }


SCALE = os.path.join(HERE, 'scale-v1.json')


def freeze_scale():
    """The reference scale: 101 quantiles of every indicator per light count, from the bank as it
    is at this calibration. Scores are read against this file, so adding boards later does not move
    the scores of the boards already there; a new calibration writes scale-v2."""
    if os.path.exists(SCALE):
        return json.load(open(SCALE))
    sc = {'version': 1, 'made': '2026-12-28', 'note': 'Fase 5A calibration. Do not edit; a new calibration gets a new file.', 'q': {}}
    for k in (1, 2):
        xs = [raw(d) for d in D if d['k'] == k]
        sc['q'][str(k)] = {name: [q([x[name] for x in xs], i / 100) for i in range(101)] for name in xs[0]}
    json.dump(sc, open(SCALE, 'w'), indent=0)
    return sc


def pct(sc, k, name, v):
    """0..1 against the frozen quantiles. A value at the bottom of the scale is 0, so an indicator
    that is zero for every board adds nothing (it gave 0.5 in the first version)."""
    if name in ABSOLUTE:
        return v
    grid = sc['q'][str(k)][name]
    if v <= grid[0]:
        return 0.0
    if v >= grid[-1]:
        return 1.0
    return (bisect.bisect_left(grid, v) + bisect.bisect_right(grid, v)) / 2 / 100


def scores():
    sc = freeze_scale()
    for d in D:
        r = raw(d)
        k = d['k']
        p = {n: pct(sc, k, n, v) for n, v in r.items()}
        p['regionStructure'] = p['unlocked']
        p['regionConfig'] = (p['unlocked'] + p['configBits']) / 2
        p['contradiction'] = (p['trials'] + p['depth'] + p['chain']) / 3
        d['LA'] = round(100 * sum(p[n] * w for n, w in A_LOGIC[k]), 1)
        d['L'] = round(100 * sum(p[n] * w for n, w in B_LOGIC[k]), 1)
        d['W'] = round(100 * sum(p[n] * w for n, w in WORK_W), 1)
        d['OA'] = round(100 * sum(p[n] * w for n, w in A_ORIENT), 1)
        d['O'] = round(100 * sum(p[n] * w for n, w in B_ORIENT), 1)
        # trivial: nothing advanced and little region structure (low logic score in model B)
        d['trivial'] = m_trivial(d)


def m_trivial(d):
    return d['m']['advanced'] == 0 and d['L'] < 20


def spearman(a, b):
    ra = rank(a)
    rb = rank(b)
    return corr(ra, rb)


def rank(v):
    order = sorted(range(len(v)), key=lambda i: v[i])
    r = [0.0] * len(v)
    i = 0
    while i < len(order):
        j = i
        while j + 1 < len(order) and v[order[j + 1]] == v[order[i]]:
            j += 1
        for t in range(i, j + 1):
            r[order[t]] = (i + j) / 2
        i = j + 1
    return r


def q(v, p):
    v = sorted(v)
    return v[min(len(v) - 1, int(round(p * (len(v) - 1))))]


def corr(a, b):
    ma, mb = st.mean(a), st.mean(b)
    sa = math.sqrt(sum((x - ma) ** 2 for x in a))
    sb = math.sqrt(sum((y - mb) ** 2 for y in b))
    return sum((x - ma) * (y - mb) for x, y in zip(a, b)) / (sa * sb) if sa and sb else 0.0


def chapters():
    ch = defaultdict(list)
    for d in D:
        c = d['chapter']
        if c:
            ch[(fam_name(d), c[1])].append(d)
    fams = defaultdict(list)
    for (f, c), xs in ch.items():
        xs.sort(key=lambda d: d['chapter'][2])
        fams[f].append((c, xs))
    for f in fams:
        fams[f].sort(key=lambda t: t[0])
    return fams


def limits(fams, key, trivial):
    """T5.3 as approved 28.12.2026: jump over 20 (hard), more than 30 % trivial after the first
    chapter (hard), more than 30 % very demanding before the last chapter (starting point), p90 - p10
    over 45 (provisional). The minimum rise over three chapters is a guide only."""
    out = {'jump': [], 'trivial': [], 'hard': [], 'spread': [], 'flat3': []}
    for f, rows in fams.items():
        allv = [d[key] for _, xs in rows for d in xs]
        p90 = q(allv, .9)
        meds = []
        for i, (c, xs) in enumerate(rows):
            v = [d[key] for d in xs]
            med = st.median(v)
            meds.append(med)
            if i and med - meds[i - 1] > 20:
                out['jump'].append((f, c, meds[i - 1], med))
            if i and sum(1 for d in xs if trivial(d)) / len(xs) > 0.3:
                out['trivial'].append((f, c, sum(1 for d in xs if trivial(d)), len(xs)))
            if i < len(rows) - 1 and sum(1 for x in v if x > p90) / len(v) > 0.3:
                out['hard'].append((f, c))
            if q(v, .9) - q(v, .1) > 45:
                out['spread'].append((f, c, q(v, .9) - q(v, .1)))
            if i >= 3 and med - meds[i - 3] < 10:
                out['flat3'].append((f, c))
    return out


def main():
    scores()
    L = []
    ap = L.append
    ap('# Fase 5A: vanskelighetsanalyse (revidert)')
    ap('')
    ap('Generert av tools/difficulty/model5a.py og report5a.py, 28.12.2026. Alle 3 148 brett er målt på nytt med rettet måleverktøy. To modeller sammenlignes: A er det første forslaget, og B er revisjonen der regionstruktur og akselåsing inngår i logikken. Ingen vekter er tatt i bruk i spillet.')
    ap('')
    ap('## Rettelser i måleverktøyet')
    ap('')
    ap('- **Akselåsing tar hensyn til aksens lyskvote.** Regionens behov måles mot linjens gjenværende behov. En region som tar hele kvoten, låser linjen fullt.')
    ap('- **Resonnementslengde** er nytt mål: lengste rekke steg uten nytt lys, også utenfor prøver.')
    ap('- **Kandidatkonfigurasjoner** er nytt mål: antall gyldige plasseringer av regionens gjenværende lys, uten berøring, i log2 og som snitt gjennom løsningen.')
    ap('- **Enkel løsningsandel** leses nå av før steget.')
    ap('- **Null gir persentil 0.** I første versjon fikk en indikator som var null for alle brett 0,5, noe som ga Ett lys en fast pluss på 10 poeng.')
    ap('- **Skalaen er frosset i tools/difficulty/scale-v1.json.** Nye brett flytter ikke scoren til eksisterende brett. En ny kalibrering gir scale-v2.')
    mv = sum(1 for d in D if d['m']['minimalVerified'])
    ap('- **Høyeste teknikk er den laveste som er nok.** For hvert brett er det kontrollert at løseren blir stående når alle teknikker under den høyeste brukes: %d av %d brett.' % (mv, len(D)))
    ap('')
    ap('## Fordeling i hele banken')
    ap('')
    ap('| Mål | Ett lys p10 / median / p90 | To lys p10 / median / p90 |')
    ap('|---|---|---|')
    names = [('steps', 'Steg'), ('advancedPerLight', 'Avanserte steg per lys'), ('bottlenecks', 'Flaskehalser'), ('chain', 'Resonnementslengde (steg uten nytt lys)'),
             ('trials', 'Motsigelsesbevis'), ('depth', 'Lengste kjede i et motsigelsesbevis'), ('simpleLightShare', 'Enkel løsningsandel'),
             ('forcedShare', 'Tvungne regioner, snitt'), ('axisLockedShare', 'Låsestyrke, snitt'), ('multiAxisShare', 'Ulåste regioner, snitt'),
             ('configBits', 'Kandidatkonfigurasjoner per region (log2), snitt'), ('candidatesPerLight', 'Kandidater per lys, snitt')]
    for key, label in names:
        cells = []
        for k in (1, 2):
            v = [d['m'][key] for d in D if d['k'] == k]
            cells.append('%s / %s / %s' % tuple(fmt(q(v, p)) for p in (0.1, 0.5, 0.9)))
        ap('| %s | %s | %s |' % (label, cells[0], cells[1]))
    ap('')
    two = [d for d in D if d['k'] == 2]
    ap('Ett lys trenger aldri motsigelsesbevis. To lys trenger minst ett i %d av %d brett (%.0f %%).' % (sum(1 for d in two if d['m']['trials'] > 0), len(two), 100 * sum(1 for d in two if d['m']['trials'] > 0) / len(two)))
    ap('')
    g = defaultdict(list)
    for d in D:
        g[(d['kind'], d['cells'], d['k'])].append(d)
    rs = [corr([x['m']['multiAxisShare'] for x in xs], [x['m']['advancedPerLight'] for x in xs]) for xs in g.values() if len(xs) >= 30]
    ap('**T5.1, akselåsing gjør brettet lettere.** Innenfor samme form, størrelse og antall lys gir flere ulåste regioner flere avanserte steg per lys i %d av %d grupper med minst 30 brett (korrelasjon over 0,1, median %.2f).' % (sum(1 for c in rs if c > 0.1), len(rs), st.median(rs)))
    ap('')
    ap('## Modell A og modell B')
    ap('')
    ap('| Logikk | A (første forslag) | B Ett lys | B To lys |')
    ap('|---|---|---|---|')
    ap('| Regionstruktur og akselåsing (ulåste regioner) | – | 30 % | 25 %, sammen med kandidatkonfigurasjoner |')
    ap('| Avanserte steg per lys | 25 % | 25 % | 20 % |')
    ap('| Motsigelsesbevis og resonnementslengde | 20 % (prøver 10, dybde 10) | – | 20 % (prøver, dybde og lengde, likt) |')
    ap('| Høyeste teknikk | 30 % | 15 % | 15 % |')
    ap('| Flaskehalser | 15 % | 15 % | 10 % |')
    ap('| 1 − enkel løsningsandel | 10 % | 15 % | 10 % |')
    ap('')
    ap('Arbeidsmengden er lik i begge modellene: steg 40 %, ruter 30 %, kandidater per lys 30 %. I B flyttes akselåsingen fra orientering til logikk, og orientering blir topologi 50 %, sider 30 % og aksespenn 20 %. Et stort kubebrett får dermed ikke høyere logikk av størrelsen alene.')
    ap('')
    for k in (1, 2):
        xs = [d for d in D if d['k'] == k]
        ap('- **%s:** rangeringen av logikk i A og B samsvarer med Spearman %.2f.' % ('Ett lys' if k == 1 else 'To lys', spearman([d['LA'] for d in xs], [d['L'] for d in xs])))
    big = defaultdict(list)
    for d in D:
        big[fam_name(d)].append(d)
    rows = sorted(((f, spearman([d['LA'] for d in xs], [d['L'] for d in xs]), len(xs)) for f, xs in big.items() if len(xs) >= 20), key=lambda t: t[1])
    ap('- **Familiene der B rangerer mest annerledes enn A:** ' + ', '.join('%s (%.2f)' % (f, r) for f, r, _ in rows[:6]) + '.')
    cmp = [x for x in D if x['k'] == 1 and x['kind'] == 'cube']
    flat = [x for x in D if x['k'] == 1 and x['kind'] == 'flat' and x['cells'] <= 49]
    ap('- **Kube mot små flate brett, Ett lys:** logikkmedianen er %.0f mot %.0f i A, og %.0f mot %.0f i B.' % (st.median([x['LA'] for x in cmp]), st.median([x['LA'] for x in flat]), st.median([x['L'] for x in cmp]), st.median([x['L'] for x in flat])))
    ap('')
    fams = chapters()
    old_triv = lambda d: d['m']['advanced'] == 0 and d['m']['top'] <= 2
    LA = limits(fams, 'LA', old_triv)
    LB = limits(fams, 'L', m_trivial)
    ap('## Kapittelprogresjon mot T5.3')
    ap('')
    ap('Trivielt i B: ingen avanserte steg, og logikk under 20. Det betyr lite regionstruktur. Et brett uten avanserte steg men med mange ulåste regioner er altså ikke trivielt.')
    ap('')
    ap('| Grense (godkjent 28.12.2026) | Kapitler utenfor, A | Kapitler utenfor, B |')
    ap('|---|---:|---:|')
    ap('| Økning over 20 mellom to kapitler (krav) | %d | %d |' % (len(LA['jump']), len(LB['jump'])))
    ap('| Over 30 %% trivielle etter introduksjonskapitlet (krav) | %d | %d |' % (len(LA['trivial']), len(LB['trivial'])))
    ap('| Over 30 %% svært krevende før siste kapittel (utgangspunkt) | %d | %d |' % (len(LA['hard']), len(LB['hard'])))
    ap('| p90 − p10 over 45 i et kapittel (foreløpig) | %d | %d |' % (len(LA['spread']), len(LB['spread'])))
    ap('| Under 10 i økning over tre kapitler (veiledende) | %d | %d |' % (len(LA['flat3']), len(LB['flat3'])))
    ap('')
    ap('**Hopp i B:** ' + (', '.join('%s %d (%.0f→%.0f)' % j for j in LB['jump']) or 'ingen') + '.')
    ap('')
    ap('**Trivielle kapitler i B:** ' + (', '.join('%s %d (%d av %d)' % t for t in LB['trivial']) or 'ingen') + '.')
    ap('')
    ap('Full tabell per kapittel med A og B side om side står i kapitler-5A.md.')
    ap('')
    ap('## Det som trengs fra eier')
    ap('')
    ap('1. Godkjenne modell B, eller justere vektene. Endelige vekter godkjennes samlet før 5B.')
    ap('2. B9, målgruppen: bekreftes av eier.')
    ap('')
    ap('Etter godkjenningen er planen for 5B: kapitlene sorteres innenfor grensene, med pusterom etter midten. Brettutskiftinger samles i én runde, og ID-ene til brett som ikke endres, beholdes.')
    detail = ['# Fase 5A: kapitler, modell A og B', '', 'Median logikk i A og B, med p10–p90 for B, arbeidsmengde (W) og orientering (O, B). Trivielle etter Bs definisjon.', '']
    for f in sorted(fams):
        detail += ['## ' + f, '', '| Kapittel | Brett | Logikk A | Logikk B (p10–p90) | W | O | Trivielle | Høyeste teknikk som trengs |', '|---|---:|---:|---|---:|---:|---:|---|']
        for c, xs in fams[f]:
            v = [x['L'] for x in xs]
            tops = sorted({x['m']['topName'] for x in xs}, key=lambda n: max(x['m']['top'] for x in xs if x['m']['topName'] == n))
            detail.append('| %d | %d | %.0f | %.0f (%.0f–%.0f) | %.0f | %.0f | %d | %s |' % (c, len(xs), st.median([x['LA'] for x in xs]), st.median(v), q(v, .1), q(v, .9), st.median([x['W'] for x in xs]), st.median([x['O'] for x in xs]), sum(1 for x in xs if x['trivial']), ', '.join(TEC.get(t, t) for t in tops)))
        detail.append('')
    os.makedirs(os.path.join(ROOT, 'docs', 'vanskelighet'), exist_ok=True)
    open(os.path.join(ROOT, 'docs', 'vanskelighet', 'analyse-5A.md'), 'w').write('\n'.join(L) + '\n')
    open(os.path.join(ROOT, 'docs', 'vanskelighet', 'kapitler-5A.md'), 'w').write('\n'.join(detail) + '\n')
    print({k: len(v) for k, v in LA.items()}, {k: len(v) for k, v in LB.items()})


TEC = {'single': 'enkeltplass', 'shape': 'form', 'reserve': 'reservasjon', 'counting': 'telling', 'blocks': 'blokker', 'attack': 'ser hele gruppen',
       'pair': 'par', 'trial': 'prøve', 'short trial': 'kort prøve', 'long trial': 'lang prøve'}


def fmt(v):
    return ('%.2f' % v).rstrip('0').rstrip('.') if isinstance(v, float) else str(v)


if __name__ == '__main__':
    main()
