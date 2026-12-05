"""Picture check (5): for an étude, the edition's systems with the OMR result drawn under each one as a piano roll on
two staves (notes at their onsets inside the edition's own bar widths, a line for each note's length; right hand blue,
left hand red; the OMR clef in force decides the staff position). Wrong clefs, a missing hand, octave shifts and
rhythm slips show at a glance.

usage: python -I scripts/omr/render.py <set> <edition.pdf> <cropDir> <omrDir> <id> <out.png> [maxSystems]"""
import json
import os
import sys
from fractions import Fraction as F

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import pymupdf
from PIL import Image, ImageDraw
import mxl
import pdfvec

SET, PDF, CROPS, OMR, EID, OUTP = sys.argv[1:7]
MAXS = int(sys.argv[7]) if len(sys.argv) > 7 else 3
Z = 2.0
doc = pdfvec.open_pdf(PDF)
gidmap = pdfvec.GID_MAPS.get(SET)
systems = json.load(open(os.path.join(CROPS, '_systems.json')))[EID]
_, parts = mxl.parse(mxl.fix_divisions(mxl.load_xml(os.path.join(OMR, f'{EID}.mxl')))[0])
bars = parts[0]
starts = [0] + [i for i, b in enumerate(bars) if (b['new_system'] or b['new_page']) and i > 0]
bounds = starts + [len(bars)]
STEPS = 'CDEFGAB'
SEMI_TO_STEP = None
panels = []
for si, (pno, sidx) in enumerate(systems[:MAXS]):
    page = doc[pno - 1]
    st = pdfvec.staves(page)
    sysd = pdfvec.systems(page)[sidx]
    _, vl = pdfvec.lines(page)
    r = pdfvec.read_system(page, sysd, pdfvec.glyphs(page, gidmap), vl, st)
    sp = sysd[0]['space']
    top, bot = sysd[0]['top'] - 5 * sp, sysd[1]['bottom'] + 5 * sp
    W = page.rect.width
    pix = page.get_pixmap(matrix=pymupdf.Matrix(Z, Z), clip=pymupdf.Rect(0, top, W, bot))
    img = Image.frombytes('RGB', (pix.width, pix.height), pix.samples)
    # the roll panel: same width, two staves at the same spacing as the edition
    ph = img.height
    panel = Image.new('RGB', (img.width, ph), (250, 250, 245))
    d = ImageDraw.Draw(panel)
    s_tops = [(sysd[k]['top'] - top) * Z for k in (0, 1)]
    for k in (0, 1):
        for li in range(5):
            y = s_tops[k] + li * sp * Z
            d.line([(sysd[0]['x0'] * Z, y), (sysd[0]['x1'] * Z, y)], fill=(170, 170, 170))
    ombars = bars[bounds[si]:bounds[si + 1]] if si < len(bounds) - 1 else []
    ivs = r.get('intervals', [])
    for (lo, hi) in ivs:
        d.line([(hi * Z, s_tops[0]), (hi * Z, s_tops[1] + 4 * sp * Z)], fill=(120, 120, 120))
    for bi, b in enumerate(ombars):
        if bi >= len(ivs):
            d.text((10, 10 + 12 * bi), f'OMR bar {b["index"] + 1}: no edition bar', fill=(255, 0, 0))
            continue
        lo, hi = ivs[bi]
        L = max(b['length'], F(4 * b['state']['time'][0], b['state']['time'][1]))
        x0 = lo + 1.5 * sp
        x1 = hi - 0.8 * sp
        clefs = dict(b['state']['clefs'])
        for n in sorted(b['notes'], key=lambda n: n['at']):
            if 'midi' not in n:
                continue
            for kk, (cl, pos) in b['clefs'].items():
                if pos <= n['at']:
                    clefs[kk] = cl
            k = n['staff']
            cl = clefs.get(k, ('G', 2, 0))[0]
            dia = n['octave'] * 7 + STEPS.index(n['step'])
            top_d = 5 * 7 + STEPS.index('F') if cl == 'G' else 3 * 7 + STEPS.index('A')
            y = s_tops[k - 1] + (top_d - dia) * sp / 2 * Z
            xa = (x0 + float(n['at'] / L) * (x1 - x0)) * Z
            xb = (x0 + float((n['at'] + n['dur']) / L) * (x1 - x0)) * Z
            col = (30, 80, 220) if k == 1 else (210, 40, 40)
            if n['grace']:
                d.ellipse([xa - 3, y - 2, xa + 3, y + 2], outline=col)
                continue
            d.line([(xa, y), (max(xa + 2, xb - 2), y)], fill=col, width=2)
            d.ellipse([xa - 5, y - 4, xa + 5, y + 4], fill=col if n['type'] not in ('half', 'whole') else None, outline=col)
            if n['alter']:
                d.text((xa - 14, y - 7), '#' if n['alter'] > 0 else 'b', fill=col)
            if n['tie_start']:
                d.arc([xa, y - 8, xb + 6, y + 2], 200, 340, fill=(0, 140, 0))
    both = Image.new('RGB', (img.width, img.height + ph + 6), 'white')
    both.paste(img, (0, 0))
    both.paste(panel, (0, img.height + 6))
    panels.append(both)
H = sum(p.height for p in panels)
sheet = Image.new('RGB', (max(p.width for p in panels), H), 'white')
y = 0
for p in panels:
    sheet.paste(p, (0, y))
    y += p.height
sheet.save(OUTP)
