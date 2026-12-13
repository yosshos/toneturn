"""Second reading by an independent upload: two MuseScore scores of the same piece by different users, bar by bar, must
carry the same sounding notes (onset, pitch, hand). Prints the bars that differ. Ties are merged, graces ignored, dynamics
and articulation never looked at.

usage: python -I scripts/pdmx/compare.py <a.mxl> <b.mxl> [--shift N]   (--shift: bar offset of b against a)"""
import os
import sys
from fractions import Fraction as F

sys.stdout.reconfigure(encoding='utf-8')
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'omr'))
import mxl  # noqa: E402


def bars_of(path):
    _, parts = mxl.parse(path)
    out = []
    for b in parts[0]:
        s = set()
        for n in b['notes']:
            if 'midi' in n and not n['grace'] and not n['rest']:
                s.add((str(n['at']), n['midi'], 'L' if n['staff'] >= 2 else 'R'))
        out.append(s)
    return out


def compare(a, b, shift=0):
    A, B = bars_of(a), bars_of(b)
    diff = []
    n = 0
    for i, sa in enumerate(A):
        j = i + shift
        if j < 0 or j >= len(B):
            continue
        n += 1
        if sa != B[j]:
            diff.append((i + 1, j + 1, sorted(sa - B[j])[:3], sorted(B[j] - sa)[:3]))
    return len(A), len(B), n, diff


if __name__ == '__main__':
    shift = int(sys.argv[sys.argv.index('--shift') + 1]) if '--shift' in sys.argv else 0
    la, lb, n, d = compare(sys.argv[1], sys.argv[2], shift)
    print('bars', la, lb, 'compared', n, 'differing', len(d))
    for x in d[:12]:
        print(' ', x)
