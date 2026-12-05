"""A copy of the edition without the text the OMR stumbles on (fingerings, titles, bar numbers, expression words),
keeping every music glyph (noteheads, clefs, accidentals, rests, time digits, tuplet numbers) and all line art.

The page content streams are edited: a text object (BT … ET) is dropped when its font is a text font, or (Bravura)
when its glyph is a fingering digit (SMuFL U+ED10–ED1F). MuseScore's italic text font is kept (its tuplet numbers).
Every page is checked afterwards: the music glyphs the cross-check reads must all still be there with the same
positions, else the page is kept exactly as printed.

usage: python -I scripts/omr/clean.py <set> <edition.pdf> <out.pdf>"""
import os
import re
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
sys.stdout.reconfigure(encoding='utf-8')
import pymupdf
import pdfvec

SET, SRC, DST = sys.argv[1:4]
MUSIC = ('Bravura', 'MScore', 'FinaleMaestro', 'BravuraText')
KEEP_TEXT = {'czerny849': ('CenturySchoolbook-Italic',)}.get(SET, ())
gidmap = pdfvec.GID_MAPS.get(SET)
doc = pymupdf.open(SRC)


def sig(page):
    return sorted((g[0], round(g[1], 1), round(g[2], 1)) for g in pdfvec.glyphs(page, gidmap)
                  if g[0] in pdfvec.HEAD or g[0] in pdfvec.ACC or g[0] in (pdfvec.CLEF_G, pdfvec.CLEF_F) or g[0] in pdfvec.RESTS
                  or g[0] in pdfvec.TIME_DIGITS or g[0] in (pdfvec.TIME_COMMON, pdfvec.TIME_CUT))


BT = re.compile(rb'BT\b(.*?)\bET\b', re.S)
total = 0
kept = 0
for pno, page in enumerate(doc):
    before = sig(page)
    fonts = {f[4]: f[3].split('+')[-1] for f in page.get_fonts(full=True)}  # resource name -> base font
    finger_codes = set()
    for s in page.get_texttrace():
        if s['font'].split('+')[-1] == 'Bravura':
            for ch in s['chars']:
                if 0xED10 <= ch[0] <= 0xED1F:
                    finger_codes.add(ch[1])
    xrefs = page.get_contents()
    dropped = [0]
    new_streams = {}
    for x in xrefs:
        data = doc.xref_stream(x)

        def repl(m):
            body = m.group(1)
            fm = re.findall(rb'/([A-Za-z0-9_.+-]+)\s+[-\d.]+\s+Tf', body)
            if not fm:
                return m.group(0)
            names = {fonts.get(f.decode('latin-1'), '?') for f in fm}
            if len(names) != 1:
                return m.group(0)
            name = names.pop()
            if name in KEEP_TEXT:
                return m.group(0)
            if name not in MUSIC and name != '?':
                dropped[0] += 1
                return b''
            if name == 'Bravura' and finger_codes:
                codes = re.findall(rb'<([0-9A-Fa-f]{4})>\s*Tj', body)
                if codes and len(re.findall(rb'Tj|TJ', body)) == len(codes) and all(int(c, 16) in finger_codes for c in codes):
                    dropped[0] += 1
                    return b''
            return m.group(0)

        new_streams[x] = BT.sub(repl, data)
    for x, data in new_streams.items():
        doc.update_stream(x, data)
    after = sig(page)
    if after != before:
        print(f'page {pno + 1}: music glyphs changed ({len(before)} -> {len(after)}): page kept as printed')
        src = pymupdf.open(SRC)
        for x in xrefs:
            doc.update_stream(x, src.xref_stream(x))
        kept += 1
        continue
    total += dropped[0]
doc.save(DST, garbage=3, deflate=True)
print(f'{total} text objects removed; {kept} pages kept as printed')
