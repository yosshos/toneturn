"""Picture of the scan for one or more bars of omrheads.py's spots, to be read by eye at zoom, with the score's notes of the matching
bars printed beside it (hand, onset in quarters, step name, accidental), so the two can be compared note by note.

usage: python -I scripts/pdmx/cropbar.py <book.omr> <scan.pdf> <sheet> <system> <bar-in-system> <last-bar-in-system> <score.mxl> <score-bar>[,<score-bar>...] <out.png> [staff-number: 1 right hand, 2 left hand] [--zoom 1.0] [--ruler]
(bars as printed by omrheads.py: 'sheet S system Y bar K')"""
import os
import sys
import zipfile
import xml.etree.ElementTree as ET
from fractions import Fraction as F

import pymupdf

sys.stdout.reconfigure(encoding='utf-8')
here = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(here, '..', 'omr'))
import mxl  # noqa: E402


def main():
    a = sys.argv[1:]
    zoom = 1.0
    ruler = '--ruler' in a
    if ruler:
        a.remove('--ruler')
    if '--zoom' in a:
        i = a.index('--zoom')
        zoom = float(a[i + 1])
        del a[i:i + 2]
    omr, pdf, sheet, system, b1, b2, score, sbars, out = a[:9]
    sheet, system, b1, b2 = int(sheet), int(system), int(b1), int(b2)
    z = zipfile.ZipFile(omr)
    r = ET.fromstring(z.read(f'sheet#{sheet}/sheet#{sheet}.xml'))
    pw = int(r.find('picture').get('width'))
    sy = r.find('page').findall('system')[system - 1]
    stacks = sy.findall('stack')
    xl, xr = float(stacks[b1 - 1].get('left')), float(stacks[b2 - 1].get('right'))
    ys = []
    only = [int(x) for x in a[9:] if x.isdigit()]
    for si_, st in enumerate(sy.find('part').findall('staff')):
        if only and (si_ + 1) not in only:
            continue
        for ln in st.find('lines').findall('line'):
            ys += [float(p.get('y')) for p in ln.findall('point')]
    y0, y1 = min(ys) - 110, max(ys) + 110
    d = pymupdf.open(pdf)
    page = d[sheet - 1]
    sc = pw / page.rect.width
    pm = page.get_pixmap(matrix=pymupdf.Matrix(sc * zoom, sc * zoom), clip=pymupdf.Rect((xl - 120) / sc, y0 / sc, (xr + 60) / sc, y1 / sc), colorspace=pymupdf.csGRAY)
    if ruler:
        from PIL import Image, ImageDraw
        im = Image.frombytes('L', (pm.width, pm.height), pm.samples).convert('RGB')
        dr = ImageDraw.Draw(im)
        sc2 = sc * zoom
        names = 'CDEFGAB'
        for si, st in enumerate(sy.find('part').findall('staff')):
            ly = [sum(float(q.get('y')) for q in ln.findall('point')) / len(ln.findall('point')) for ln in st.find('lines').findall('line')]
            ly.sort()
            # clef at the first inter of this staff; bottom line E4 (treble) = step 30, G2 (bass) = step 18
            clef = [c for c in sy.find('sig').find('inters') if c.tag == 'clef' and c.get('staff') == st.get('id') and float(c.find('bounds').get('x')) <= xl + 40]
            kind = clef[-1].get('kind') if clef else ('TREBLE' if si == 0 else 'BASS')
            bottom = 30 if kind == 'TREBLE' else 18
            half = (ly[-1] - ly[0]) / 8
            for k in range(-8, 17):
                y = ly[-1] - k * half
                step = bottom + k
                nm = f'{names[step % 7]}{step // 7}'
                yy = (y - y0) * sc2 / sc
                if 0 <= yy < pm.height:
                    dr.line([(0, yy), (14 if k % 2 == 0 else 8, yy)], fill=(255, 0, 0) if k % 2 == 0 else (0, 0, 255))
                    if nm[0] in 'CEG' or k % 2 == 0:
                        dr.text((16, yy - 5), nm, fill=(255, 0, 0) if k % 2 == 0 else (0, 0, 255))
        im.save(out)
        pm = None
    else:
        pm.save(out)
    _, parts = mxl.parse(score)
    bars = parts[0]
    mxl.note_shifts(bars, mxl.shift_spans(bars, 'end'))
    for sb in [int(x) for x in sbars.split(',')]:
        bar = bars[sb - 1]
        print(f'--- score bar {sb} ({bar["state"]["time"][0]}/{bar["state"]["time"][1]}, key {bar["state"]["key"]}, clefs {bar["state"]["clefs"]})')
        for staff in (1, 2):
            ns = sorted([n for n in bar['notes'] if 'step' in n and n['staff'] == staff and not n['grace']], key=lambda n: (n['at'], n['midi']))
            by = {}
            for n in ns:
                acc = {1: '#', -1: 'b', 2: '##', -2: 'bb', 0: ''}[n['alter']]
                sh = f"({'8va' if n.get('ott') else ''})" if n.get('ott') else ''
                by.setdefault(n['at'], []).append(f"{n['step']}{acc}{n['octave']}{sh}")
            print(' RL'[staff], ' '.join(f"{float(k):g}:{'/'.join(v)}" for k, v in sorted(by.items())))


if __name__ == '__main__':
    main()
