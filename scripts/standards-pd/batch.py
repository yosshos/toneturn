"""Run cmp.py's alignment for every extracted file whose title is in the book's table of contents.
usage: python -I scripts/standards-pd/batch.py <book.pdf> <toc.json> <dir of .mxl files> [min-run]"""
import json, os, re, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import cmp, mxl2head
sys.stdout.reconfigure(encoding='utf-8')
pdf, tocf, dirp = sys.argv[1:4]
min_run = int(sys.argv[4]) if len(sys.argv) > 4 else 8
toc = json.load(open(tocf))
norm = lambda s: re.sub(r'[^a-z0-9]+', '', s.lower())
T = {norm(t): int(p) for t, p in toc}
ALIAS = {'ja-da': 'jada', 'jazz-me-blues': 'jazzmeblues', 'bill-bailey': None, 'indiana': 'indiana', 'ain-t-misbehavin': None}
cache = {}
for f in sorted(os.listdir(dirp)):
    if not f.endswith('.mxl'): continue
    try:
        info = mxl2head.read(os.path.join(dirp, f))
    except Exception as e:
        print(f, 'ERR', e); continue
    keys = [norm(info['title']), norm(f.rsplit('-', 1)[0])]
    page = None
    for k in keys:
        for tk, pg in T.items():
            if k and (k == tk or (len(k) > 6 and (k.startswith(tk) or tk.startswith(k)))):
                page = pg; break
        if page: break
    if not page:
        continue
    bb = cmp.book_bars(pdf, page + 5, 3)
    info, fb = cmp.mxl_bars(os.path.join(dirp, f))
    rs = cmp.runs(fb, bb, min_run)
    print('==', f, '|', info['title'], '| toc page', page, '| file bars', len(fb), '| parts', info['parts'], info['issues'])
    for n, j, i, off in rs[:3]:
        print('   run', n, 'file m%s' % fb[j]['n'], 'book p%d s%d b%d' % (bb[i]['page'], bb[i]['sys'], bb[i]['bar']), 'semitones', off)
