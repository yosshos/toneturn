"""Writes docs/repertoire-plan.json (the owner's live page reads it) from the matrix data of tests/gapMatrix.test.ts and the
proposal list (proposals.json: [{level, key, step, piece, kind, source, licence, evidence}]).

usage: python -I scripts/repertoirePlan.py <matrix.json> <proposals.json|-> <out.json> "<note | @file with the note (Hebrew: use a file)>" """
import datetime
import json
import sys
from collections import defaultdict

sys.stdout.reconfigure(encoding='utf-8')
sys.path.insert(0, __file__.rsplit('scripts', 1)[0] + 'scripts')
import gapMatrix as g  # noqa: E402  (reads sys.argv[1] at import: the matrix file)

props = [] if sys.argv[2] == '-' else json.load(open(sys.argv[2], encoding='utf-8'))
plan = defaultdict(lambda: [[0, 0] for _ in range(6)])
ung = defaultdict(lambda: [0] * 6)  # ungraded proposals (graded: false) are counted apart, never in 'plan'
for p in props:
    if p.get('graded', True):
        plan[(p['level'], p['key'])][p['step']][0 if p['kind'] == 'piece' else 1] += 1
    else:
        ung[(p['level'], p['key'])][p['step']] += 1
levels = []
for L in range(9):
    cells = g.table(L)
    ks = []
    for k in g.keys_of(L):
        steps = [{'now': cells[k]['p'][s], 'plan': plan[(L, k)][s][0], 'etude': plan[(L, k)][s][1], 'ungraded': ung[(L, k)][s]} for s in range(1, 6)]
        ks.append({'key': k, 'steps': steps})
    levels.append({'level': L, 'keys': ks})
out = {'updated': datetime.datetime.now(datetime.timezone.utc).strftime('%Y-%m-%dT%H:%M:%SZ'), 'note': open(sys.argv[4][1:], encoding='utf-8').read().strip() if sys.argv[4].startswith('@') else sys.argv[4], 'levels': levels, 'proposals': props}
json.dump(out, open(sys.argv[3], 'w', encoding='utf-8', newline='\n'), ensure_ascii=False, indent=1)
print('written', sys.argv[3], len(props), 'proposals')
