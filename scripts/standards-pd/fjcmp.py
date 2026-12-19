"""freedjazz MuseScore file against the Creole Jazz Band book (head pitches and kinds per bar): the longest agreeing runs.
usage: python -I scripts/standards-pd/fjcmp.py <book.pdf> <first pdf page index> <pages> <file.mscz> [min-run]"""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import cmp, fj2heads
sys.stdout.reconfigure(encoding='utf-8')
pdf, first, pages, path = sys.argv[1], int(sys.argv[2]), int(sys.argv[3]), sys.argv[4]
min_run = int(sys.argv[5]) if len(sys.argv) > 5 else 6
info = fj2heads.read(path)
fb = [{'n': m['n'], 'heads': [(mid, cmp.kind_of(q), k) for mid, q, k in m['heads']], 'm': m} for m in info['measures']]
bb = cmp.book_bars(pdf, first, pages)
print(info['title'], len(fb), 'file bars', len(bb), 'book bars')
for n, j, i, off in cmp.runs(fb, bb, min_run)[:8]:
    print('  run', n, 'file m%s' % fb[j]['n'], 'book p%d s%d b%d' % (bb[i]['page'], bb[i]['sys'], bb[i]['bar']), 'transposition', off)
