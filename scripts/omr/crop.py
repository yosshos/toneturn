"""Cut a typeset IMSLP edition into one small PDF per étude (vector crops of its systems), so the OMR reads each étude
as its own score, and record which page systems each étude has (the vector cross-check reads the same systems).

usage: python -I scripts/omr/crop.py <set> <edition.pdf> <outDir> [<cleaned.pdf>]
  (with a cleaned copy from clean.py, the crops show its pages; the layout is read from the edition)
  set = czerny599 | czerny849 | burgmuller100
Writes <outDir>/<id>.pdf per étude and <outDir>/_systems.json {id: [[page, systemIndex], ...]}."""
import json
import os
import re
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
sys.stdout.reconfigure(encoding='utf-8')
import pymupdf
import pdfvec

SET, PDF, OUT = sys.argv[1], sys.argv[2], sys.argv[3]
os.makedirs(OUT, exist_ok=True)
doc = pymupdf.open(PDF)
content = pymupdf.open(sys.argv[4]) if len(sys.argv) > 4 else doc
assert content.page_count == doc.page_count

# Burgmüller (Zhang 2024): the music font is outlined (no glyph text), so the étude pages are listed by hand
# from the edition's page headings (PDF page numbers; Nos. 1–18 are in the library already).
BURGMULLER_PAGES = {19: [25], 20: [26, 27], 21: [28, 29], 22: [30, 31], 23: [32, 33], 24: [34, 35], 25: [36, 37]}

ID = {'czerny599': 'czerny-599-{:02d}', 'czerny849': 'czerny-849-{:02d}', 'burgmuller100': 'burgmuller-100-{:02d}'}[SET]


def page_systems(pno):
    return pdfvec.systems(doc[pno - 1])


assign = {}  # id -> [(page, sysIndex)]
if SET == 'czerny599':
    cur = None
    for pno in range(1, doc.page_count + 1):
        page = doc[pno - 1]
        labs = pdfvec.labels(page)
        for si, s in enumerate(page_systems(pno)):
            top, bot = s[0]['top'], s[-1]['bottom']
            hit = [n for n, y in labs if top - 2 <= y <= bot + 2]
            if hit:
                cur = hit[0]
            if cur is not None:
                assign.setdefault(ID.format(cur), []).append((pno, si))
elif SET == 'czerny849':
    # Hayashi (MuseScore 3.5): a page can end one étude and start the next, so each system goes to the last heading
    # ("12." in the 21.8 pt title font) that stands above it on its page.
    cur = None
    for pno in range(1, doc.page_count + 1):
        page = doc[pno - 1]
        heads = sorted((s['bbox'][1], int(s['text'].strip().rstrip('.'))) for b in page.get_text('dict')['blocks'] for l in b.get('lines', [])
                       for s in l['spans'] if abs(s['size'] - 21.8) < 0.5 and re.fullmatch(r'\d{1,2}\.\s*', s['text']))
        for si, s in enumerate(page_systems(pno)):
            for y, n in heads:
                if y <= s[-1]['bottom'] + 2:
                    cur = n
            assign.setdefault(ID.format(cur), []).append((pno, si))
else:
    for no, pages in BURGMULLER_PAGES.items():
        for pno in pages:
            for si, _ in enumerate(page_systems(pno)):
                assign.setdefault(ID.format(no), []).append((pno, si))

for eid, systems in assign.items():
    out = pymupdf.open()
    by_page = {}
    for pno, si in systems:
        by_page.setdefault(pno, []).append(si)
    for pno, sis in by_page.items():
        page = doc[pno - 1]
        allsys = page_systems(pno)
        W, H = page.rect.width, page.rect.height
        clips = []
        for si in sis:
            s = allsys[si]
            sp = s[0]['space']
            top = s[0]['top'] - 9 * sp if si == 0 else (allsys[si - 1][-1]['bottom'] + s[0]['top']) / 2
            bot = s[-1]['bottom'] + 9 * sp if si == len(allsys) - 1 else (s[-1]['bottom'] + allsys[si + 1][0]['top']) / 2
            clips.append(pymupdf.Rect(0, max(0, top), W, min(H, bot)))
        height = sum(c.height for c in clips) + 40
        np_ = out.new_page(width=W, height=height)
        y = 20
        for c in clips:
            np_.show_pdf_page(pymupdf.Rect(0, y, W, y + c.height), content, pno - 1, clip=c)
            y += c.height
    out.save(os.path.join(OUT, f'{eid}.pdf'))
json.dump(assign, open(os.path.join(OUT, '_systems.json'), 'w'), indent=0)
print(len(assign), 'études:', ', '.join(f'{k}({len(v)})' for k, v in assign.items()))
