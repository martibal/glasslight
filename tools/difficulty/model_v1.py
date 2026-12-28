"""Difficulty model v1 (approved 28.12.2026, kravspesifikasjon T5.1-T5.2): three axes, logic,
workload and orientation, each 0-100. Model B of the 5A report; model A is kept only for comparison.

Scores are read against the frozen scale tools/difficulty/scale-v1.json, so adding boards does not
move the scores of boards already there. Changing a weight or the scale is a new calibration
(scale-v2, model v2) and needs the owner's approval.

    from model_v1 import score      # score(d) -> {'L':..., 'W':..., 'O':..., 'trivial': bool}
"""
import bisect
import json
import os

HERE = os.path.dirname(os.path.abspath(__file__))
VERSION = 1


def q(v, p):
    v = sorted(v)
    return v[min(len(v) - 1, int(round(p * (len(v) - 1))))]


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
    if D is None:
        raise RuntimeError('scale-v1.json is missing: it is made once, from the bank, by report5a.py')
    sc = {'version': 1, 'made': '2026-12-28', 'note': 'Fase 5A calibration. Do not edit; a new calibration gets a new file.', 'q': {}}
    for k in (1, 2):
        xs = [raw(d) for d in D if d['k'] == k]  # noqa: F821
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


D = None  # the bank, set by report5a.py when the scale is first made


def score_all(boards):
    """Adds LA (model A), L, W, OA, O and trivial to every measured board (model5a.json entries)."""
    sc = freeze_scale()
    for d in boards:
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


