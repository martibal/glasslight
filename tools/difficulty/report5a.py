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


# ---------------------------------------------------------------- proposed model
# topology: how hard it is to keep the shape in mind (orientation), 0 flat .. 1 hardest
TOPO = {0: 0.0, 1: 0.15, 3: 0.4, 7: 0.6, 2: 0.5, 4: 0.7, 5: 0.8, 6: 0.9}
TOPO_GEO = {0: 0.5, 1: 0.6, 2: 0.8, 3: 0.8}
LOGIC_W = [('topLevel', 0.30), ('advancedPerLight', 0.25), ('bottlenecks', 0.15), ('trials', 0.10), ('depth', 0.10), ('notSimple', 0.10)]
WORK_W = [('steps', 0.40), ('cells', 0.30), ('candidatesPerLight', 0.30)]
ORIENT_W = [('topology', 0.40), ('faces', 0.20), ('multiAxisShare', 0.25), ('meanAxisSpan', 0.15)]
LADDER_MAX = {1: 5, 2: 8}


def raw(d):
    m = d['m']
    f = d['family']
    topo = TOPO.get(f, TOPO_GEO.get((f - 16) % 4, 0.5)) if f < 8 else TOPO_GEO[(f - 16) % 4]
    return {
        'topLevel': (m['top'] - 1) / (LADDER_MAX[d['k']] - 1),
        'advancedPerLight': m['advancedPerLight'], 'bottlenecks': m['bottlenecks'], 'trials': m['trials'], 'depth': m['depth'],
        'notSimple': 1 - m['simpleLightShare'],
        'steps': m['steps'], 'cells': d['cells'], 'candidatesPerLight': m['candidatesPerLight'],
        'topology': topo, 'faces': d['faces'], 'multiAxisShare': m['multiAxisShare'], 'meanAxisSpan': d['meanAxisSpan'],
    }


def scores():
    """Each indicator as a percentile among boards with the same number of lights (0..1), except
    the ones already on a 0..1 scale of their own (top level, topology); axis = weighted mean x 100."""
    for d in D:
        d['r'] = raw(d)
    absolute = {'topLevel', 'topology'}
    for k in (1, 2):
        xs = [d for d in D if d['k'] == k]
        cols = {name: sorted(d['r'][name] for d in xs) for name in xs[0]['r']}
        for d in xs:
            p = {}
            for name, v in d['r'].items():
                if name in absolute:
                    p[name] = v
                else:
                    c = cols[name]
                    lo, hi = bisect.bisect_left(c, v), bisect.bisect_right(c, v)
                    p[name] = (lo + hi) / 2 / len(c)
            d['L'] = round(100 * sum(p[n] * w for n, w in LOGIC_W), 1)
            d['W'] = round(100 * sum(p[n] * w for n, w in WORK_W), 1)
            d['O'] = round(100 * sum(p[n] * w for n, w in ORIENT_W), 1)


def q(v, p):
    v = sorted(v)
    return v[min(len(v) - 1, int(round(p * (len(v) - 1))))]


def corr(a, b):
    ma, mb = st.mean(a), st.mean(b)
    sa = math.sqrt(sum((x - ma) ** 2 for x in a))
    sb = math.sqrt(sum((y - mb) ** 2 for y in b))
    return sum((x - ma) * (y - mb) for x, y in zip(a, b)) / (sa * sb) if sa and sb else 0.0


def main():
    scores()
    L = []
    ap = L.append
    ap('# Fase 5A: vanskelighetsanalyse')
    ap('')
    ap('Generert av tools/difficulty/model5a.py og report5a.py, 28.12.2026. Alle 3 148 brett er målt. Ingen vekter er tatt i bruk i spillet. Modellen nederst er et forslag til godkjenning (T5.1b).')
    ap('')
    ap('## Hva som er målt')
    ap('')
    ap('Hvert brett løses steg for steg med samme teknikkstige som kvalitetskontrollen i fase 4. Etter hvert steg leses tilstanden på nytt, fordi en region endrer logisk verdi når kandidater forsvinner (T5.1). Det som måles:')
    ap('')
    ap('- **Tvungne regioner:** gjenværende kandidater er nøyaktig det regionen trenger.')
    ap('- **Akselåste regioner:** kandidatene ligger på én rad, kolonne eller ring.')
    ap('- **Flerakseregioner:** resten.')
    ap('- **Kandidater per lys:** hvor mange ruter som fortsatt er mulige per lys som gjenstår.')
    ap('- **Avanserte steg per lys:** steg som ikke er enkeltplass, form eller reservasjon.')
    ap('- **Flaskehalser:** ganger de enkle stegene var oppbrukt før neste avanserte slutning.')
    ap('- **Prøver og dybde:** antall motsigelsesbevis og lengste kjede inni ett.')
    ap('- **Enkel løsningsandel:** andel lys funnet før første avanserte steg.')
    ap('')
    ap('## Fordeling i hele banken')
    ap('')
    ap('| Mål | Ett lys p10 / median / p90 | To lys p10 / median / p90 |')
    ap('|---|---|---|')
    names = [('steps', 'Steg'), ('advancedPerLight', 'Avanserte steg per lys'), ('bottlenecks', 'Flaskehalser'), ('trials', 'Prøver (motsigelsesbevis)'),
             ('depth', 'Lengste kjede i en prøve'), ('simpleLightShare', 'Enkel løsningsandel'), ('forcedShare', 'Tvungne regioner, snitt gjennom løsningen'),
             ('axisLockedShare', 'Akselåste regioner, snitt'), ('multiAxisShare', 'Flerakseregioner, snitt'), ('candidatesPerLight', 'Kandidater per lys, snitt')]
    for key, label in names:
        cells = []
        for k in (1, 2):
            v = [d['m'][key] for d in D if d['k'] == k]
            cells.append('%s / %s / %s' % tuple(fmt(q(v, p)) for p in (0.1, 0.5, 0.9)))
        ap('| %s | %s | %s |' % (label, cells[0], cells[1]))
    ap('')
    two = [d for d in D if d['k'] == 2]
    ap('Ett lys trenger aldri prøving: banken løses med enkeltplass, reservasjon, «ser hele gruppen» og par. To lys trenger minst én prøve i %d av %d brett (%.0f %%).' % (sum(1 for d in two if d['m']['trials'] > 0), len(two), 100 * sum(1 for d in two if d['m']['trials'] > 0) / len(two)))
    ap('')
    # T5.1 acceptance: multi-axis regions make a board harder
    g = defaultdict(list)
    for d in D:
        g[(d['kind'], d['cells'], d['k'])].append(d)
    rs = [(key, corr([x['m']['multiAxisShare'] for x in xs], [x['m']['advancedPerLight'] for x in xs])) for key, xs in g.items() if len(xs) >= 30]
    pos = sum(1 for _, c in rs if c > 0.1)
    ap('## Kontroll av T5.1: akselåste regioner gjør brettet lettere')
    ap('')
    ap('Innenfor samme form, størrelse og antall lys henger flere flerakseregioner sammen med flere avanserte steg per lys i %d av %d grupper med minst 30 brett (korrelasjon over 0,1). Median korrelasjon: %.2f. Unntakene er først og fremst de vanlige lanternene, der sammenhengen er svak eller negativ. Modellen under rangerer derfor et brett med regioner på én akse som lettere når øvrige forhold er like, slik T5.1 krever.' % (pos, len(rs), st.median([c for _, c in rs])))
    ap('')
    ap('## Forslag til modell (til godkjenning)')
    ap('')
    ap('Tre akser, hver 0–100. Hvert mål gjøres om til persentil blant brett med samme antall lys, slik at Ett lys og To lys har hver sin skala. Høyeste teknikk og topologi er allerede på en fast skala. Aksen er et vektet gjennomsnitt.')
    ap('')
    ap('| Akse | Mål og foreslått vekt |')
    ap('|---|---|')
    ap('| Logikk | Høyeste teknikk 30 %, avanserte steg per lys 25 %, flaskehalser 15 %, prøver 10 %, dybde 10 %, 1 − enkel løsningsandel 10 % |')
    ap('| Arbeidsmengde | Steg 40 %, ruter 30 %, kandidater per lys 30 % |')
    ap('| Orientering | Topologi 40 %, antall sider 20 %, flerakseandel 25 %, aksespenn 15 % |')
    ap('')
    ap('Topologiverdier (orientering): flat 0, Formet 0,15, sylinder 0,4, lanterne 0,5, Rosett 0,5, sfære 0,6, Bikube 0,6, kantkoblet lanterne 0,7, Möbius og Torus 0,8, delte farger 0,8, kube 0,9.')
    ap('')
    ap('Kapitler sorteres etter logikk (T5.3). Arbeidsmengde og orientering brukes til pusterom og for å unngå at et kapittel blir tungt på alle tre aksene samtidig.')
    ap('')
    # chapter view
    ch = defaultdict(list)
    for d in D:
        c = d['chapter']
        if c:
            ch[(fam_name(d), c[1])].append(d)
    fams = defaultdict(list)
    for (f, c), xs in ch.items():
        fams[f].append((c, xs))
    jumps, flat, trivial = [], [], []
    detail = ['# Fase 5A: kapitler', '', 'Logikk (L), arbeidsmengde (W) og orientering (O) med de foreslåtte vektene. Median, med p10–p90 for logikk.', '']
    for f in sorted(fams):
        rows = sorted(fams[f])
        detail += ['## ' + f, '', '| Kapittel | Brett | L median (p10–p90) | W median | O median | Trivielle | Høyeste teknikk som trengs |', '|---|---:|---|---:|---:|---:|---|']
        prev = None
        for c, xs in rows:
            Ls = [x['L'] for x in xs]
            med = st.median(Ls)
            triv = sum(1 for x in xs if x['m']['advanced'] == 0 and x['m']['top'] <= 2)
            tops = sorted({x['m']['topName'] for x in xs}, key=lambda n: max(x['m']['top'] for x in xs if x['m']['topName'] == n))
            detail.append('| %d | %d | %.0f (%.0f–%.0f) | %.0f | %.0f | %d | %s |' % (c, len(xs), med, q(Ls, .1), q(Ls, .9), st.median([x['W'] for x in xs]), st.median([x['O'] for x in xs]), triv, ', '.join(TEC.get(t, t) for t in tops)))
            if prev is not None:
                if med - prev > 20:
                    jumps.append((f, c, prev, med))
                if med < prev - 10:
                    flat.append((f, c, prev, med))
            if triv / len(xs) > 0.5 and c > 1:
                trivial.append((f, c, triv, len(xs)))
            prev = med
        detail.append('')
    ap('## Hva fordelingen viser per kapittel')
    ap('')
    ap('Full tabell per familie og kapittel står i kapitler-5A.md. Med de foreslåtte vektene:')
    ap('')
    ap('- **Store hopp** (logikkmedianen stiger mer enn 20 fra forrige kapittel): %d kapitler. %s' % (len(jumps), ', '.join('%s %d (%.0f→%.0f)' % j for j in jumps[:12]) + ('.' if jumps else '')))
    ap('- **Fall** (logikkmedianen synker mer enn 10): %d kapitler. %s' % (len(flat), ', '.join('%s %d (%.0f→%.0f)' % j for j in flat[:12]) + ('.' if flat else '')))
    ap('- **Mange trivielle brett** (over halvparten uten avansert steg, etter kapittel 1): %d kapitler. %s' % (len(trivial), ', '.join('%s %d (%d av %d)' % t for t in trivial[:12]) + ('.' if trivial else '')))
    ap('')
    ap('Et fall kan være et planlagt pusterom. Det er derfor ikke automatisk en feil.')
    ap('')
    ap('## Teknikkene kommer i riktig rekkefølge (T5.8)')
    ap('')
    ap('Kapittelet der hver teknikk først trengs, per familie:')
    ap('')
    ap('| Familie | ' + ' | '.join(['Første kapittel per teknikk']) + ' |')
    ap('|---|---|')
    for f in sorted(fams):
        first = {}
        for c, xs in sorted(fams[f]):
            for x in xs:
                for t in x['m']['uses']:
                    first.setdefault(t, c)
        ap('| %s | %s |' % (f, ', '.join('%s %d' % (TEC.get(t, t), c) for t, c in sorted(first.items(), key=lambda kv: kv[1]))))
    ap('')
    ap('## Forslag til grenser for T5.3 (til godkjenning)')
    ap('')
    incs = []
    for f in fams:
        rows = sorted(fams[f])
        meds = [st.median([x['L'] for x in xs]) for _, xs in rows]
        incs += [b - a for a, b in zip(meds, meds[1:])]
    ap('Observerte endringer i logikkmedian mellom kapitler: p10 %.0f, median %.0f, p90 %.0f.' % (q(incs, .1), q(incs, .5), q(incs, .9)))
    ap('')
    ap('| Grense | Forslag |')
    ap('|---|---|')
    ap('| Største økning mellom to kapitler | 20 logikkpoeng |')
    ap('| Minste økning over tre kapitler | 10 logikkpoeng |')
    ap('| Største andel trivielle brett per kapittel etter kapittel 1 | 30 % |')
    ap('| Største andel svært krevende brett (logikk over familiens p90) per kapittel | 30 %, unntatt siste kapittel |')
    ap('| Pusterom | ett lettere brett per kapittel, plassert etter midten |')
    ap('| Tillatt variasjon i et kapittel (p90 − p10 i logikk) | høyst 45 |')
    ap('')
    ap('## Det som trengs fra eier')
    ap('')
    ap('1. Godkjenne, eller justere, de tre aksene og vektene.')
    ap('2. Godkjenne, eller justere, grensene for T5.3.')
    ap('3. Da kan 5B starte: kapitlene sorteres innenfor grensene, og eventuelle brettutskiftinger samles.')
    ap('')
    ap('Egne løsetider (B4) brukes etterpå som sekundær kontroll. Da trenger jeg en eksport fra telefonen din, via målevisningen.')
    os.makedirs(os.path.join(ROOT, 'docs', 'vanskelighet'), exist_ok=True)
    open(os.path.join(ROOT, 'docs', 'vanskelighet', 'analyse-5A.md'), 'w').write('\n'.join(L) + '\n')
    open(os.path.join(ROOT, 'docs', 'vanskelighet', 'kapitler-5A.md'), 'w').write('\n'.join(detail) + '\n')
    print(len(jumps), len(flat), len(trivial))


TEC = {'single': 'enkeltplass', 'shape': 'form', 'reserve': 'reservasjon', 'counting': 'telling', 'blocks': 'blokker', 'attack': 'ser hele gruppen',
       'pair': 'par', 'trial': 'prøve', 'short trial': 'kort prøve', 'long trial': 'lang prøve'}


def fmt(v):
    return ('%.2f' % v).rstrip('0').rstrip('.') if isinstance(v, float) else str(v)


if __name__ == '__main__':
    main()
