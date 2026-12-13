"""Key x step matrices from the data tests/gapMatrix.test.ts writes. Prints, per level, the keys of K(L), the pieces per step
(existing), the proposals per step, and the slots that still hold fewer than 3 different steps.

usage: python -I scripts/gapMatrix.py <matrix.json> [--md]"""
import json
import sys
from collections import defaultdict

sys.stdout.reconfigure(encoding='utf-8')
NAMES = ['C', 'D♭', 'D', 'E♭', 'E', 'F', 'F♯', 'G', 'A♭', 'A', 'B♭', 'B']
MINOR = ['c', 'c♯', 'd', 'e♭', 'e', 'f', 'f♯', 'g', 'g♯', 'a', 'b♭', 'b']
C, Db, D, Eb, E, F, Fs, G, Ab, A, Bb, B = range(12)
ALL = list(range(12))
K_T = [
    ([C], [D]), ([C, G, F], [D, A]), ([C, G, F, D, A], [D, A, E, G]), ([C, G, F, D, A, Bb, Eb], [D, A, E, G, B, C]),
    ([C, G, F, D, A, Bb, Eb, B, Fs, Ab], [D, A, E, G, B, C, Fs, F]), (ALL, ALL), (ALL, ALL), (ALL, ALL), (ALL, ALL)]
d = json.load(open(sys.argv[1], encoding='utf-8'))
ex, pr = d['existing'], [p for p in d['proposals'] if 'error' not in p]


def keys_of(level):
    maj, mn = K_T[level]
    return [NAMES[k] for k in maj] + [MINOR[k] for k in mn]


def table(level):
    cells = defaultdict(lambda: {'p': [0] * 6, 'e': [0] * 6, 'x': [0] * 6})
    for x in ex:
        if x['level'] == level:
            cells[x['key']]['p' if x['type'] == 'piece' else 'e'][x['step']] += 1
    for x in pr:
        if x['level'] == level:
            cells[x['key']]['x' if x.get('kind', 'piece') == 'piece' else 'e'][x['step']] += 1
    return cells


def sec6():
    out = []
    for L in range(9):
        ks = keys_of(L)
        cells = table(L)
        pieces = [x for x in ex if x['level'] == L and x['type'] == 'piece']
        etudes = [x for x in ex if x['level'] == L and x['type'] != 'piece']
        out.append(f'#### Level {L} ({len(pieces)} pieces, {len(etudes)} études; K(L) = {len(ks)} keys)\n')
        out.append('| Key | 1 | 2 | 3 | 4 | 5 | Total |\n|---|---|---|---|---|---|---|')
        empty, single = [], []
        for k in ks:
            c = cells[k]['p']
            out.append(f'| {k} | ' + ' | '.join(str(c[s]) if c[s] else '·' for s in range(1, 6)) + f' | {sum(c[1:])} |')
            if sum(c[1:]) == 0:
                empty.append(k)
            elif sum(1 for s in range(1, 6) if c[s]) == 1:
                s_ = next(s for s in range(1, 6) if c[s])
                single.append(f'{k} (step {s_}, {c[s_]})')
        outk = defaultdict(int)
        for x in pieces:
            if x['key'] not in ks:
                outk[x['key']] += 1
        if outk:
            out.append('| outside K(L): ' + ', '.join(f'{k} {n}' for k, n in sorted(outk.items())) + ' | | | | | | |')
        tot = [sum(1 for x in pieces if x['step'] == s) for s in range(1, 6)]
        out.append('| **All pieces** | ' + ' | '.join(str(t) for t in tot) + f' | {len(pieces)} |\n')
        out.append(f'- Empty keys ({len(empty)}): ' + (' '.join(empty) if empty else 'none'))
        out.append(f'- Single-step keys ({len(single)}): ' + (', '.join(single) if single else 'none'))
        thin = [str(s) for s in range(1, 6) if tot[s - 1] < 2]
        out.append('- Steps under 2 pieces: ' + (', '.join(thin) if thin else 'none'))
        et = [sum(1 for x in etudes if x['step'] == s) for s in range(1, 6)]
        out.append(f'- Études, listed separately (steps 1-5): ' + '·'.join(str(t) for t in et) + f', {len(etudes)} in all\n')
    return '\n'.join(out)


if __name__ == '__main__' and '--sec6' in sys.argv:
    print(sec6())
    sys.exit(0)

if __name__ == '__main__':
    tot_short = 0
    for L in range(9):
        cells = table(L)
        ks = keys_of(L)
        print(f'\nLevel {L}: K(L) = {len(ks)} keys')
        short = []
        for k in ks:
            c = cells[k]
            steps = {s for s in range(1, 6) if c['p'][s] or c['x'][s]}
            if len(steps) < 3:
                short.append(k)
            print(' ', k.ljust(3), 'existing', c['p'][1:], 'planned', c['x'][1:], 'steps', len(steps))
        print('  slots under 3 steps:', len(short), ' '.join(short))
        tot_short += len(short)
    print('\nTOTAL slots under 3 steps:', tot_short)
