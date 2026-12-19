"""Side by side: book bars (from a first book bar index) against file bars (from a first file measure), with agree / differ per bar.
usage: python -I scripts/standards-pd/show.py <book.pdf> <first pdf page index> <pages> <file> <file start measure number> <book start index> <count> <transposition: book minus file>"""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import cmp, pair
sys.stdout.reconfigure(encoding='utf-8')
pdf, first, pages, path, fm, bi, cnt, off = sys.argv[1], int(sys.argv[2]), int(sys.argv[3]), sys.argv[4], int(sys.argv[5]), int(sys.argv[6]), int(sys.argv[7]), int(sys.argv[8])
bb = cmp.book_bars(pdf, first, pages)
info = pair.load(path)
ms = info['measures']
j = next(k for k, m in enumerate(ms) if m['n'] == str(fm))
for k in range(min(cnt, len(bb) - bi, len(ms) - j)):
    b = bb[bi + k]; m = ms[j + k]
    fb = [(mid + off, cmp.kind_of(q)) for mid, q, t in m['heads']]
    ok = fb == b['heads']
    print('book p%d s%d b%d' % (b['page'], b['sys'], b['bar']), 'file m%s' % m['n'], 'AGREE' if ok else 'DIFF ', '|', ' '.join('%s:%s' % (n, kk) for n, (mm, kk) in zip(b['names'], b['heads'])), '||', m['text'])
