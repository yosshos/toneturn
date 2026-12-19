"""For every extracted file with a long run that agrees with the book (cmp.py), write the run as a candidate head: the file's melody text per bar
(durations from the MusicXML, pitches in the file's key), the book's chord symbols per bar, the bar sums and the book location.
usage: python -I scripts/standards-pd/cand.py <book.pdf> <toc.json> <dir of .mxl> <out.json> [min-run]"""
import json, os, re, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import cmp, mxl2head, cjbheads, pymupdf
sys.stdout.reconfigure(encoding='utf-8')
pdf, tocf, dirp, outf = sys.argv[1:5]
min_run = int(sys.argv[5]) if len(sys.argv) > 5 else 8
toc = json.load(open(tocf))
norm = lambda s: re.sub(r'[^a-z0-9]+', '', s.lower())
T = {norm(t): int(p) for t, p in toc}
doc = pymupdf.open(pdf)
out = []
for f in sorted(os.listdir(dirp)):
    if not f.endswith('.mxl'): continue
    try:
        info = mxl2head.read(os.path.join(dirp, f))
    except Exception as e:
        continue
    page = None
    for k in [norm(info['title']), norm(f.rsplit('-', 1)[0])]:
        for tk, pg in T.items():
            if k and (k == tk or (len(k) > 6 and (k.startswith(tk) or tk.startswith(k)))):
                page = pg; break
        if page: break
    if not page: continue
    bb = cmp.book_bars(pdf, page + 5, 3)
    info, fb = cmp.mxl_bars(os.path.join(dirp, f))
    rs = cmp.runs(fb, bb, min_run)
    if not rs: continue
    n, j, i, off = rs[0]
    # book chords per bar
    chords = []
    for pg in range(page + 5, page + 8):
        for S in cjbheads.page_systems(doc[pg]):
            for c in cjbheads.bar_chords(S):
                chords.append(c)
    # chords list aligned with bb order (same traversal)
    bars = []
    for k in range(n):
        m = info['measures'][j + k]
        bars.append({'text': m['text'], 'sum': m['sum'], 'chords': chords[i + k] if i + k < len(chords) else [], 'pdmx': [c for o, c in m['chords']], 'flags': m['flags'], 'book': (bb[i + k]['page'], bb[i + k]['sys'], bb[i + k]['bar'])})
    out.append({'file': f, 'title': info['title'], 'tocPage': page, 'run': n, 'fileBar': j, 'bookIdx': i, 'offset': off, 'fifths': info['measures'][j]['fifths'], 'meter': info['measures'][j]['meter'], 'bars': bars})
json.dump(out, open(outf, 'w', encoding='utf-8'), ensure_ascii=False, indent=0)
for c in out:
    print(c['file'], c['run'], 'bars', 'fifths', c['fifths'], c['meter'], 'sums', sorted({b['sum'] for b in c['bars']}))
