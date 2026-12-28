"""The bank as the tools need it, computed once and kept (docs/metodikk-analyse.md 5.1).

    import bankcache
    results, extra = bankcache.load()   # seconds when nothing it reads has changed

results: one dict per board (id, k, family, chapter, solution, solutionClass, layoutClass,
possibleSet, possibleClasses), as boards.solution_classes leaves them. extra: the boards
themselves (boards.boards() entries). boards.GEO_CACHE is filled as well.

The cache sits outside the repository (~/.cache/glasslight) under a fingerprint of everything it
is computed from: the legacy scripts and data, the checker and the game's geometry. Any change
there means a fresh computation. The quality gate in CI never uses it.
"""
import glob
import hashlib
import os
import pickle
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.join(HERE, '..', '..')
sys.path.insert(0, HERE)
if '--patterns' not in sys.argv:
    sys.argv.append('--patterns')
import boards as B  # noqa: E402
from analyze import bits  # noqa: E402

DIR = os.path.expanduser('~/.cache/glasslight')


def fingerprint():
    h = hashlib.sha256()
    files = sorted(glob.glob(os.path.join(ROOT, 'public/legacy/js/*.js')) + glob.glob(os.path.join(ROOT, 'public/legacy/data/*'))
                   + glob.glob(os.path.join(HERE, '*.py')) + glob.glob(os.path.join(HERE, '*.json'))
                   + glob.glob(os.path.join(ROOT, 'tools/difficulty/analyze*.py')))
    for f in files:
        if f.endswith('metrics.json'):
            continue
        h.update(os.path.relpath(f, ROOT).encode())
        h.update(open(f, 'rb').read())
    h.update(sys.version.encode())
    return h.hexdigest()[:20]


def compute():
    results, extra = [], {}
    for x in B.boards():
        extra[x['id']] = x
        sols = B.count_solutions(x['board'], 2)
        results.append({'id': x['id'], 'k': x['k'], 'family': x['family'], 'chapter': x['chapter'], 'solution': sorted(bits(sols[0]))})
    B.solution_classes(results, {k: {f: v[f] for f in ('geometry', 'regions', 'lineGroups', 'board', 'labels', 'k', 'full')} for k, v in extra.items()})
    return results, extra


def load():
    os.makedirs(DIR, exist_ok=True)
    path = os.path.join(DIR, 'bank-%s.pkl' % fingerprint())
    if os.path.exists(path):
        with open(path, 'rb') as fh:
            results, extra, geo = pickle.load(fh)
        B.GEO_CACHE.update(geo)
        return results, extra
    results, extra = compute()
    with open(path + '.tmp', 'wb') as fh:
        pickle.dump((results, extra, dict(B.GEO_CACHE)), fh)
    os.replace(path + '.tmp', path)
    return results, extra
