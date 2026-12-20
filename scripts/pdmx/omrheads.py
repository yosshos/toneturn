"""Second reading of a scan by Audiveris, heads only: a score's noteheads against the noteheads Audiveris found on the scan,
bar by bar and hand by hand, as staff positions (diatonic step). Audiveris' rhythm and export may fail on a poor scan (they
did on the Wood edition of Czerny Op. 299); its head detection (position on the staff, per measure stack) is still an independent
reading, and it is the only thing used here. A head's accidental is NOT compared: it is read by eye on the scan. Differences are
SPOTS to look at in the scan picture; nothing is changed.

usage: python -I scripts/pdmx/omrheads.py <book.omr> <sheets e.g. 12,13> <score.mxl> [--skip-stacks N] [--from-bar N] [--last-bar N]
The scan's stacks (bars, reading order, the first --skip-stacks dropped: bars of the previous étude) are aligned with the score's
bars <from-bar>..<last-bar> by their shared heads (as edition_check.py does: Audiveris merges or splits a bar now and then); every
aligned group whose (hand, step) multisets differ is printed. The clefs are the scan's own (Audiveris' clef readings, changes inside a system followed)."""
import os
import sys
import zipfile
import xml.etree.ElementTree as ET
from collections import Counter

sys.stdout.reconfigure(encoding='utf-8')
here = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(here, '..', 'omr'))
import mxl  # noqa: E402
import edition_check  # noqa: E402,F401

STEPS = {'C': 0, 'D': 1, 'E': 2, 'F': 3, 'G': 4, 'A': 5, 'B': 6}
NAMES = 'CDEFGAB'
MIDDLE = {('G', 2): 4 * 7 + 6, ('F', 4): 3 * 7 + 1, ('C', 3): 4 * 7 + 0, ('C', 4): 3 * 7 + 5}  # dn of the middle line
FULL = {'NOTEHEAD_BLACK', 'NOTEHEAD_VOID', 'WHOLE_NOTE', 'NOTEHEAD_VOID_2', 'BREVE'}


def nm(dn):
    return f'{NAMES[dn % 7]}{dn // 7}'


def score_bars(bars):
    out = []
    for bar in bars:
        c = Counter()
        for n in bar['notes']:
            if 'midi' in n and not n['grace'] and not n['rest'] and n['staff'] in (1, 2):
                dn = n['octave'] * 7 + STEPS[n['step']]
                if n.get('ott'):
                    dn -= 7 * round(n['ott'] / 12)
                c[(n['staff'], dn)] += 1
        out.append(c)
    return out


def scan_bars(z, sheets, skip):
    """one Counter per scan stack (bar) in reading order: (hand, step); hand 1 = upper staff of its system."""
    out, where = [], []
    for sh in sheets:
        r = ET.fromstring(z.read(f'sheet#{sh}/sheet#{sh}.xml'))
        for si, sy in enumerate(r.find('page').findall('system')):
            stacks = [(float(s.get('left')), float(s.get('right'))) for s in sy.findall('stack')]
            heads = []
            for h in sy.find('sig').find('inters').findall('head'):
                if h.get('shape') not in FULL:
                    continue
                b = h.find('bounds')
                heads.append((float(b.get('x')) + float(b.get('w')) / 2, int(h.get('staff')), int(h.get('pitch'))))
            ids = sorted({s for _, s, _ in heads})
            clefs = {}
            for c in sy.find('sig').find('inters').findall('clef'):
                b = c.find('bounds')
                clefs.setdefault(int(c.get('staff')), []).append((float(b.get('x')), {'TREBLE': 34, 'BASS': 22}.get(c.get('kind'), 34)))
            for v in clefs.values():
                v.sort()

            def mid(sid, x):
                m = 34
                for cx, cm in clefs.get(sid, []):
                    if cx <= x or m == 34 and cx > x and False:
                        m = cm
                return m if clefs.get(sid) else (34 if ids.index(sid) == 0 else 22)

            for k, (xl, xr) in enumerate(stacks):
                if skip > 0:
                    skip -= 1
                    continue
                c = Counter()
                for x, s, p in heads:
                    if xl <= x < xr and s in ids[:2]:
                        hand = ids.index(s) + 1
                        c[(hand, mid(s, x) - p)] += 1
                out.append(c)
                where.append(f'sheet {sh} system {si + 1} bar {k + 1}')
    return out, where


def label(k):
    return f"{'RL'[k[0] - 1]}:{nm(k[1])}"


def main():
    a = sys.argv[1:]
    opt = {'--skip-stacks': 0, '--from-bar': 1, '--last-bar': 10 ** 6}
    for k in list(opt):
        if k in a:
            i = a.index(k)
            opt[k] = int(a[i + 1])
            del a[i:i + 2]
    omr, sheets, score = a[:3]
    _, parts = mxl.parse(score)
    bars = parts[0]
    mxl.note_shifts(bars, mxl.shift_spans(bars, 'end'))
    lo, hi = opt['--from-bar'] - 1, min(opt['--last-bar'], len(bars))
    ref = score_bars(bars)[lo:hi]
    z = zipfile.ZipFile(omr)
    got, where = scan_bars(z, [int(x) for x in sheets.split(',')], opt['--skip-stacks'])
    from edition_check import align
    m = align(got, ref)
    equal, spots = 0, []
    used_r = set()
    for is_, js in m:
        cg = sum((got[i] for i in is_), Counter())
        cr = sum((ref[j] for j in js), Counter())
        used_r.update(js)
        if cg == cr:
            equal += 1
        else:
            spots.append(('+'.join(str(lo + j + 1) for j in js), ' + '.join(where[i] for i in is_), sorted(label(k) for k in (cr - cg).elements()), sorted(label(k) for k in (cg - cr).elements())))
    lost = [lo + j + 1 for j in range(len(ref)) if j not in used_r and ref[j]]
    print(f'score bars {lo + 1}-{lo + len(ref)}, scan stacks {len(got)}, groups equal {equal}, groups differing {len(spots)}, score bars unmatched {lost}')
    for sp in spots:
        print(f' bars {sp[0]} <- {sp[1]}: score-only {sp[2]} | scan-only {sp[3]}')


if __name__ == '__main__':
    main()
