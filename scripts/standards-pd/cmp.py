"""Compare a MusicXML reading (mxl2head.py) with the notehead reading of the Creole Jazz Band book (cjbheads.py), bar by bar.
A bar agrees when its notehead pitches (semitones, one constant transposition for the whole run), head kinds (black / half / whole) and note count are equal;
a tied continuation head agrees on pitch class and octave only when the bar before ends in the same note. Prints the longest agreeing runs.

usage: python -I scripts/standards-pd/cmp.py <book.pdf> <first pdf page index> <pages> <file.mxl> [min-run]"""
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import pymupdf
import cjbheads
import mxl2head

SEMI = {'C': 0, 'D': 2, 'E': 4, 'F': 5, 'G': 7, 'A': 9, 'B': 11}


def midi_of(p):
    s = p[0]; i = 1; a = 0
    while i < len(p) and p[i] in '#b':
        a += 1 if p[i] == '#' else -1; i += 1
    return (int(p[i:]) + 1) * 12 + SEMI[s] + a


def book_bars(pdf, first, pages):
    d = pymupdf.open(pdf)
    bars = []
    for pg in range(first, first + pages):
        for si, S in enumerate(cjbheads.page_systems(d[pg])):
            for bi, b in enumerate(cjbheads.read_system(S)):
                bars.append({'page': pg, 'sys': si, 'bar': bi + 1, 'heads': [(midi_of(n), k) for n, k, c in b], 'names': [n for n, k, c in b]})
    return bars


def kind_of(q):
    return 'w' if q >= 4 else 'h' if q >= 2 else 'b'


def mxl_bars(path):
    info = mxl2head.read(path)
    return info, [{'n': m['n'], 'heads': [(mid, kind_of(q), k) for mid, q, k in m['heads']], 'm': m} for m in info['measures']]


def bar_equal(pb, bb, off):
    """pb: file bar, bb: book bar; the book is `off` semitones above the file."""
    if len(pb['heads']) != len(bb['heads']):
        return False
    for (pm, pk, tie), (bm, bk) in zip(pb['heads'], bb['heads']):
        if pk != bk:
            return False
        if pm + off != bm and not (tie == 't' and (pm + off - bm) % 12 in (1, 11) and False):
            return False
    return True


def runs(fb, bb, min_run):
    res = []
    for j in range(len(fb)):
        for i in range(len(bb)):
            # offset from the first pitched head of each
            hf = [h for h in fb[j]['heads']]; hb = bb[i]['heads']
            if not hf or not hb:
                continue
            off = hb[0][0] - hf[0][0]
            n = 0
            while j + n < len(fb) and i + n < len(bb):
                a, b = fb[j + n], bb[i + n]
                if not a['heads'] and not b['heads']:
                    n += 1; continue
                if not bar_equal(a, b, off):
                    break
                n += 1
            if n >= min_run:
                res.append((n, j, i, off))
    res.sort(reverse=True)
    return res


if __name__ == '__main__':
    sys.stdout.reconfigure(encoding='utf-8')
    pdf, first, pages, path = sys.argv[1], int(sys.argv[2]), int(sys.argv[3]), sys.argv[4]
    min_run = int(sys.argv[5]) if len(sys.argv) > 5 else 8
    bb = book_bars(pdf, first, pages)
    info, fb = mxl_bars(path)
    print(info['title'], '| file bars', len(fb), '| book bars', len(bb))
    seen = set()
    for n, j, i, off in runs(fb, bb, min_run)[:12]:
        print('run of', n, 'file bar idx', j, '(m%s)' % fb[j]['n'], 'book bar idx', i, '(p%d s%d b%d)' % (bb[i]['page'], bb[i]['sys'], bb[i]['bar']), 'book-file semitones', off)
