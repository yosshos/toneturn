"""OMR note accuracy against an independent encoding of the same piece (Czerny Op. 599 No. 69: Rodolfo Medina's
MusicXML, IMSLP #576678, Public Domain dedicated). Bar by bar and staff by staff (written order), a note matches when
pitch, onset in the bar and duration agree; pitch-only matches are counted too.

usage: python -I scripts/omr/compare_ref.py <reference.xml> <omr.mxl>"""
import os
import sys
from collections import Counter

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
sys.stdout.reconfigure(encoding='utf-8')
import mxl


def notes(path):
    _, parts = mxl.parse(path)
    bars = parts[0]
    out = []
    for b in bars:
        out.append([(n['staff'], n['at'], n['midi'], n['dur']) for n in b['notes'] if 'midi' in n and not n['grace']])
    return out


ref, omr = notes(sys.argv[1]), notes(sys.argv[2])
print('bars: reference', len(ref), 'OMR', len(omr))
full = pitch = total = extra = 0
diffs = []
for i, (r, o) in enumerate(zip(ref, omr)):
    cr, co = Counter(r), Counter(o)
    m = sum((cr & co).values())
    pr = Counter((s, p) for s, _, p, _ in r)
    po = Counter((s, p) for s, _, p, _ in o)
    full += m
    pitch += sum((pr & po).values())
    total += len(r)
    extra += sum((co - cr).values())
    if cr != co:
        diffs.append((i + 1, sorted((cr - co).elements())[:3], sorted((co - cr).elements())[:3]))
for r in ref[len(omr):]:
    total += len(r)
print(f'reference notes {total}; exact (pitch+onset+duration) {full} = {100 * full / total:.1f}%; '
      f'pitch per bar/staff {pitch} = {100 * pitch / total:.1f}%; OMR notes not in the reference {extra}')
for d in diffs[:12]:
    print('  bar', d[0], 'reference only', [(s, str(a), p, str(du)) for s, a, p, du in d[1]], 'OMR only', [(s, str(a), p, str(du)) for s, a, p, du in d[2]])
