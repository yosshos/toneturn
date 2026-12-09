"""Hanon, The Virtuoso Pianist, Part I Nos. 1-20 (2026-12-09): write the scan-check text files
scripts/omr/scan-checks/hanon-vp-NN.txt (scantext.py format) from each exercise's figures as printed in the G. Schirmer
edition (New York, n.d. [1900], plate 15538; IMSLP #00874, Part I scan).

Every exercise is a figure of eight 16ths on a base degree of C major, sequenced up by step from C3 (right hand; the
left hand an octave lower, the same notes) and then a figure sequenced down by step, closed by a half note (No. 20: a
two-note chord in each hand). Hanon changes a half's first or last group where a note would repeat at the turn. The
figures below were read from the scan exercise by exercise: the figure of each half, the bar count of every system
(which fixes the number of groups), the last bars of the ascent, the turn, the last bars of the descent and the close
were compared with the scan by eye; the bars between are the figure moved up or down by one step, as printed.
No. 1 descends one group further than the others (15 groups, G5 down to G3; 29 bars before the final note).
A repeat sign closes every exercise before the final note, as printed (the whole exercise is played twice).

Degrees: 0 = C3 (right hand) / C2 (left hand); 7 = an octave up.
  up / down: the figure of the ascent / descent, relative to its base degree
  top: the base degree of the first descending group; n / dn: groups up / down (default 14 / 14); start: first base
  first / upLast / downLast: a changed first group of the ascent / last group of a half
  tail: extra groups after the descent [(base, figure)]; endR / endL: the closing note(s)

usage: python -I scripts/omr/hanon_draft.py   (writes the 20 files; the text files are the record that gets checked)"""
import os

HERE = os.path.dirname(os.path.abspath(__file__))

DEFS = {
    1: dict(up=[0, 2, 3, 4, 5, 4, 3, 2], down=[0, -2, -3, -4, -5, -4, -3, -2], top=18, dn=15),
    2: dict(up=[0, 2, 5, 4, 3, 4, 3, 2], down=[0, -3, -5, -4, -3, -4, -3, -2], top=18),
    3: dict(up=[0, 2, 5, 4, 3, 2, 3, 4], down=[0, -3, -5, -4, -3, -2, -3, -4], top=18),
    4: dict(up=[0, 1, 0, 2, 5, 4, 3, 2], down=[0, -1, 0, -3, -5, -4, -3, -2], top=18),
    5: dict(up=[0, 5, 4, 5, 3, 4, 2, 3], down=[0, 1, 0, 2, 1, 3, 2, 4], top=14),
    6: dict(up=[0, 5, 4, 5, 3, 5, 2, 5], down=[0, -5, -4, -5, -3, -5, -2, -5], top=18, upLast=[0, 5, 4, 5, 3, 5, 2, 1], downLast=[0, -5, -4, -5, -3, -5, -2, -3]),
    7: dict(up=[0, 2, 1, 3, 2, 4, 3, 2], down=[0, -2, -1, -3, -2, -4, -3, -2], top=18),
    8: dict(up=[0, 2, 4, 5, 3, 4, 2, 3], down=[0, -2, -4, -5, -3, -4, -2, -3], top=18),
    9: dict(up=[0, 2, 3, 2, 4, 3, 5, 4], down=[0, -2, -3, -2, -4, -3, -5, -4], top=18, downLast=[0, -2, -3, -2, -4, -3, -4, -3]),
    10: dict(up=[0, 5, 4, 3, 2, 3, 2, 3], down=[0, -5, -4, -3, -2, -3, -2, -3], top=18),
    11: dict(up=[0, 2, 5, 4, 5, 4, 3, 4], down=[0, -3, -5, -4, -5, -4, -3, -4], top=18),
    12: dict(first=[4, 0, 2, 1, 0, 1, 2, 0], up=[5, 0, 2, 1, 0, 1, 2, 0], upLast=[5, 0, 2, 1, 0, 1, 2, 3], down=[0, 5, 3, 4, 5, 4, 3, 5], top=13, tail=[(0, [0, 4, 2, 3, 4, 3, 2, 3])]),
    13: dict(up=[2, 0, 3, 1, 4, 2, 3, 4], down=[2, 4, 1, 3, 2, 0, 1, 2], top=14),
    14: dict(up=[0, 1, 3, 2, 3, 2, 4, 3], down=[0, -1, -3, -2, -3, -2, -4, -3], top=18),
    15: dict(up=[0, 2, 1, 3, 2, 4, 3, 5], upLast=[0, 2, 1, 3, 2, 4, 3, 4], down=[0, -2, -1, -3, -2, -4, -3, -5], downLast=[0, -2, -1, -3, -2, -4, -3, -4], top=18),
    16: dict(up=[0, 2, 1, 2, 5, 4, 3, 4], down=[0, -3, -2, -3, -5, -4, -3, -4], top=18),
    17: dict(up=[0, 2, 5, 4, 6, 5, 4, 5], upLast=[0, 2, 5, 4, 6, 5, 4, 3], down=[0, -3, -5, -4, -6, -5, -4, -6], downLast=[0, -3, -5, -4, -6, -5, -4, -5], top=18, dn=13),
    18: dict(up=[0, 1, 3, 2, 4, 3, 1, 2], down=[0, -1, -3, -2, -4, -3, -1, -2], top=18),
    19: dict(up=[0, 5, 3, 4, 5, 3, 2, 4], down=[0, -5, -3, -4, -5, -3, -2, -4], top=18),
    20: dict(start=2, n=15, up=[0, 2, 5, 7, 5, 4, 5, 3], upLast=[0, 2, 5, 7, 5, 4, 5, 2], down=[0, -2, -5, -7, -5, -6, -5, -7], downLast=[0, -2, -5, -7, -5, -6, -5, -6], top=23, dn=15, endR=[2, 7], endL=[0, 7]),
}

STEPS = 'cdefgab'


def name(deg, octave0):
    return f'{STEPS[deg % 7]}{octave0 + deg // 7}'


def groups_of(no):
    h = DEFS[no]
    n, dn, start = h.get('n', 14), h.get('dn', 14), h.get('start', 0)
    out = []
    for i in range(n):
        fig = h['first'] if i == 0 and 'first' in h else h['upLast'] if i == n - 1 and 'upLast' in h else h['up']
        out.append([start + i + x for x in fig])
    for j in range(dn):
        fig = h['downLast'] if j == dn - 1 and 'downLast' in h else h['down']
        out.append([h['top'] - j + x for x in fig])
    for b, fig in h.get('tail', []):
        out.append([b + x for x in fig])
    return out, h.get('endR', [0]), h.get('endL', [0])


def text(no):
    groups, endR, endL = groups_of(no)
    lines = [f'# Hanon, The Virtuoso Pianist, Part I No. {no}. G. Schirmer, New York, n.d. [1900], plate 15538 (IMSLP #00874);',
             '# written by scripts/omr/hanon_draft.py from the figures read on the scan (figures, bar counts, turn and close checked by eye).',
             '# Right hand voice 1, left hand voice 3 (an octave lower, the same notes). Fingering and dynamics not carried over.']
    clef = None
    for i, g in enumerate(groups, 1):
        want = 'G' if sum(g) / len(g) >= 7 else 'F'  # display only: the right hand reads the bass clef below about C4
        head = '@ fifths=0 time=2/4 clef2=F pickup=0' if i == 1 else ''
        if want != clef:
            head = (head + f' clef1={want}') if head else f'@ clef1={want}'
            clef = want
        if head:
            lines.append(head)
        lines.append(f'{i} 1: ' + ' '.join(name(d, 3) + (':16' if k == 0 else '') for k, d in enumerate(g)))
        lines.append(f'{i} 3: ' + ' '.join(name(d, 2) + (':16' if k == 0 else '') for k, d in enumerate(g)))
    last = len(groups)
    lines.append(f'{last} :|')
    if clef != 'F':
        lines.append('@ clef1=F')
    chord = lambda ds, o: name(ds[0], o) if len(ds) == 1 else '[' + ','.join(name(d, o) for d in ds) + ']'
    lines.append(f'{last + 1} 1: {chord(endR, 3)}:2')
    lines.append(f'{last + 1} 3: {chord(endL, 2)}:2')
    return '\n'.join(lines) + '\n'


if __name__ == '__main__':
    for no in DEFS:
        p = os.path.join(HERE, 'scan-checks', f'hanon-vp-{no:02d}.txt')
        open(p, 'w', encoding='utf-8', newline='\n').write(text(no))
        print(p, len(groups_of(no)[0]) + 1, 'bars')
