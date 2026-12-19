"""Align two independent file readings (MusicXML or freedjazz MuseScore) of one tune and print, bar by bar, where they agree and where they differ.
Bars agree when pitches (one constant transposition), durations and ties are equal. Pickup bars are matched by their own content.
usage: python -I scripts/standards-pd/pair.py <a> <b> [min-run]    (a, b: .mxl / .mscz)"""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import mxl2head, fj2heads
sys.stdout.reconfigure(encoding='utf-8')


def load(p):
    return fj2heads.read(p) if p.endswith('.mscz') else mxl2head.read(p)


def sig(m, off=0):
    return tuple((mid + off, round(q, 3), k) for mid, q, k in m['heads'])


def restsig(m):
    return tuple(round(q, 3) for k, q in zip(m['kinds'], m['q']) if k == 'r')


def eq(a, b, off):
    return sig(a, off) == sig(b) and restsig(a) == restsig(b)


def best(A, B, min_run):
    res = []
    for j in range(len(A)):
        for i in range(len(B)):
            if not A[j]['heads'] or not B[i]['heads']: continue
            off = B[i]['heads'][0][0] - A[j]['heads'][0][0]
            n = 0
            while j + n < len(A) and i + n < len(B) and eq(A[j + n], B[i + n], off):
                n += 1
            if n >= min_run: res.append((n, j, i, off))
    res.sort(reverse=True)
    return res


if __name__ == '__main__':
    a, b = load(sys.argv[1]), load(sys.argv[2])
    min_run = int(sys.argv[3]) if len(sys.argv) > 3 else 4
    A, B = a['measures'], b['measures']
    print(a['title'], len(A), 'bars |', b['title'], len(B), 'bars')
    seen = []
    for n, j, i, off in best(A, B, min_run)[:10]:
        print('  run', n, 'a m%s' % A[j]['n'], 'b m%s' % B[i]['n'], 'transposition', off)
