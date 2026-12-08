"""Edition check (2026-12-08): the notes of a library score against an OMR reading of an independent pre-1930 scan.

usage: python -I scripts/omr/edition_check.py <reference.musicxml> <out.json> <omr page.mxl> [more pages ...]
       [--parts 0,1,2,3] [--from P:B] [--to P:B]

Both sides are reduced to the keys struck in each bar (a tied continuation is not a new key; grace notes are left out),
the bars are aligned by their shared keys (Audiveris merges or splits a bar now and then), and every aligned bar whose
keys differ is a spot for a look at the scan. Nothing is changed by this script: its spots are read by hand against
the scan picture and the verdicts recorded with the piece. --parts picks OMR parts (a full score: the voices, not the
doubling instruments); --from/--to cut the OMR reading to the piece (page index : bar index, both inclusive)."""
import json
import os
import sys
from collections import Counter

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
sys.stdout.reconfigure(encoding='utf-8')
import mxl

NAMES = ['C', 'C♯', 'D', 'E♭', 'E', 'F', 'F♯', 'G', 'A♭', 'A', 'B♭', 'B']


def nm(m):
    return f'{NAMES[m % 12]}{m // 12 - 1}'


def bars_of(path, parts=None):
    _, ps = mxl.parse(mxl.fix_divisions(mxl.load_xml(path))[0])
    use = [ps[i] for i in parts] if parts else ps
    nb = max(len(p) for p in use)
    out = []
    for b in range(nb):
        c = Counter()
        for p in use:
            if b < len(p):
                for n in p[b]['notes']:
                    if not n['rest'] and not n['grace'] and not n['tie_stop'] and 'midi' in n:
                        c[n['midi']] += 1
        out.append(c)
    return out


def align(a, b):
    """Groups of 1–2 scan bars against groups of 1–2 library bars (an edition that prints the chorale in half notes
    has two bars for each of the other's; a bar merged or split by the reader), scored by shared keys minus the keys
    left over, so a group is only taken when it explains the notes better. Returns [(scan bar ids, library bar ids)]."""
    A, B = len(a), len(b)
    NEG = -10 ** 9
    best = [[NEG] * (B + 1) for _ in range(A + 1)]
    step = [[None] * (B + 1) for _ in range(A + 1)]
    best[A][B] = 0
    for i in range(A, -1, -1):
        for j in range(B, -1, -1):
            if i == A and j == B:
                continue
            cands = []
            if i < A:
                cands.append((best[i + 1][j] - sum(a[i].values()), (1, 0)))
            if j < B:
                cands.append((best[i][j + 1] - sum(b[j].values()), (0, 1)))
            for di in (1, 2):
                for dj in (1, 2):
                    if i + di <= A and j + dj <= B and best[i + di][j + dj] > NEG:
                        ca = sum(a[i:i + di], Counter())
                        cb = sum(b[j:j + dj], Counter())
                        s = 2 * sum((ca & cb).values()) - sum(ca.values()) - sum(cb.values())
                        if di + dj > 2:
                            s -= 1  # a plain bar-to-bar pairing wins a tie
                        cands.append((best[i + di][j + dj] + s, (di, dj)))
            best[i][j], step[i][j] = max(cands, key=lambda c: c[0])
    m, i, j = [], 0, 0
    while (i, j) != (A, B):
        di, dj = step[i][j]
        if di and dj:
            m.append((list(range(i, i + di)), list(range(j, j + dj))))
        i, j = i + di, j + dj
    return m


def main():
    args = [a for a in sys.argv[1:]]
    opt = {}
    for k in ('--parts', '--from', '--to'):
        if k in args:
            i = args.index(k)
            opt[k] = args[i + 1]
            del args[i:i + 2]
    ref_path, out_path, pages = args[0], args[1], args[2:]
    parts = [int(x) for x in opt['--parts'].split(',')] if '--parts' in opt else None
    ref = bars_of(ref_path)
    omr, where = [], []
    lo = tuple(map(int, opt['--from'].split(':'))) if '--from' in opt else (0, 0)
    hi = tuple(map(int, opt['--to'].split(':'))) if '--to' in opt else (10 ** 6, 10 ** 6)
    for pi, p in enumerate(pages):
        for bi, c in enumerate(bars_of(p, parts)):
            if lo <= (pi, bi) <= hi:
                omr.append(c)
                where.append(f'{os.path.basename(p)} bar {bi + 1}')
    m = align(omr, ref)
    spots = []
    matched_r = {j for _, js in m for j in js}
    matched_o = {i for is_, _ in m for i in is_}
    agree = 0
    for is_, js in m:
        co = sum((omr[i] for i in is_), Counter())
        cr = sum((ref[j] for j in js), Counter())
        agree += sum((co & cr).values())
        miss, extra = cr - co, co - cr
        if miss or extra:
            spots.append(dict(refBar='+'.join(str(j + 1) for j in js), scan=' + '.join(where[i] for i in is_),
                              onlyLibrary=[nm(k) for k in sorted(miss.elements())],
                              onlyScan=[nm(k) for k in sorted(extra.elements())]))
    lost_r = [dict(refBar=j + 1, keys=sum(ref[j].values())) for j in range(len(ref)) if j not in matched_r and ref[j]]
    lost_o = [dict(scan=where[i], keys=sum(omr[i].values())) for i in range(len(omr)) if i not in matched_o and omr[i]]
    total = sum(sum(c.values()) for c in ref)
    res = dict(reference=os.path.basename(ref_path), libraryKeys=total, scanKeys=sum(sum(c.values()) for c in omr),
               agree=agree, spots=spots, libraryBarsUnmatched=lost_r, scanBarsUnmatched=lost_o)
    json.dump(res, open(out_path, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
    print(f'{res["reference"]}: {agree}/{total} keys agree, {len(spots)} bars differ, '
          f'{len(lost_r)} library bars and {len(lost_o)} scan bars unmatched')


if __name__ == '__main__':
    main()
