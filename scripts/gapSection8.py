"""Writes §8 of docs/REPERTOIRE-GAPS-2026-12-13.md (matrices with planned pieces + the proposal lists) to stdout.
usage: python -I scripts/gapSection8.py <matrix.json> <proposals.json> <unfilled.json> <extra-notes.md>"""
import json
import sys
from collections import defaultdict

sys.stdout.reconfigure(encoding='utf-8')
sys.path.insert(0, __file__.rsplit('scripts', 1)[0] + 'scripts')
import gapMatrix as g  # noqa: E402

props = json.load(open(sys.argv[2], encoding='utf-8'))
notes = open(sys.argv[4], encoding='utf-8').read()
plan = defaultdict(lambda: [[0, 0] for _ in range(6)])
ung = defaultdict(lambda: [0] * 6)  # ungraded proposals are listed apart and never count as covered
for p in props:
    if p.get('graded', True):
        plan[(p['level'], p['key'])][p['step']][0 if p['kind'] == 'piece' else 1] += 1
    else:
        ung[(p['level'], p['key'])][p['step']] += 1
out = [notes.strip(), '']
under = []
for L in range(9):
    t = g.table(L)
    ks = g.keys_of(L)
    out.append(f'#### Level {L}: existing and planned, by key and step\n')
    out.append('| Key | 1 | 2 | 3 | 4 | 5 | Steps covered |\n|---|---|---|---|---|---|---|')
    for k in ks:
        cells, cov = [], 0
        for s in range(1, 6):
            e, (pc, et) = t[k]['p'][s], plan[(L, k)][s]
            c = (str(e) if e else '·') + (f' +{pc} planned' if pc else '') + (f' +{et} planned étude' if et else '') + (f' (+{ung[(L, k)][s]} ungraded)' if ung[(L, k)][s] else '')
            cells.append(c)
            cov += 1 if (e or pc or et) else 0
        if cov < 3:
            under.append((L, k, cov))
        out.append(f'| {k} | ' + ' | '.join(cells) + f' | {cov} |' + (' **under 3**' if cov < 3 else ''))
    out.append('')
    lp = [p for p in props if p['level'] == L and p.get('graded', True)]
    out.append(f'Proposed for Level {L} ({len(lp)}):\n')
    if lp:
        out.append('| Key | Step | Piece | Kind | Source (licence) | Level evidence (checked label) | D(1) | Bars | Uploads of the work |\n|---|---|---|---|---|---|---|---|---|')
        for p in sorted(lp, key=lambda p: (p['key'], p['step'])):
            out.append(f"| {p['key']} | {p['step']} | {p['piece'].replace('|', '/')} | {'étude' if p['kind'] == 'etude' else 'piece'} | [{p['source'].split(' ')[0]}]({p['url']}) ({p['licence']}) | {('[' + p['evidence'] + '](' + p['labelUrl'] + ')') if p['labelUrl'] else '**' + p['evidence'] + '**'} | {p['d']} | {p['bars']} | {p['uploads']} |")
    else:
        out.append('None.')
    out.append('')
    up = [p for p in props if p['level'] == L and not p.get('graded', True)]
    out.append(f'Ungraded works at Level {L} (model estimate, {len(up)}; not counted as covering a step):\n')
    if up:
        out.append('| Key | Work | Kind | Source (licence) | Model estimate (step, D) | Level range | Why this range | Bars |\n|---|---|---|---|---|---|---|---|')
        for p in sorted(up, key=lambda p: (p['key'], p['step'], p['piece'])):
            out.append(f"| {p['key']} | {p['piece'].replace('|', '/')} | {'étude' if p['kind'] == 'etude' else 'piece'} | [{p['source'].split(' ')[0]}]({p['url']}) ({p['licence']}) | step {p['step']}, D {p['d']} | {p['range']} | {p['rangeWhy']} | {p['bars']} |")
    else:
        out.append('None.')
    out.append('')
out.append(f'**Slots still under 3 steps after the proposals: {len(under)} of 143.** Per level: ' + ', '.join(f'L{L} {sum(1 for u in under if u[0] == L)}' for L in range(9)) + '.\n')
out.append('Exact list (level key, steps covered): ' + '; '.join(f'L{L} {k} ({c})' for L, k, c in under) + '.\n')
print('\n'.join(out))
