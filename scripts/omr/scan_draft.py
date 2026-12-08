"""First draft of a hand-checked scan transcription (scantext.py format) from Audiveris pages: every bar and voice as
the OMR read it, with a '# ?' note on each bar whose voices do not fill it. The draft is then corrected bar by bar
against the scan by hand; the OMR draft is kept next to the result so the record can list what the hand check changed.

usage: python -I scripts/omr/scan_draft.py <out.txt> <page.mxl ...>"""
import os
import sys
from collections import defaultdict
from fractions import Fraction as F

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
sys.stdout.reconfigure(encoding='utf-8')
import mxl
import scantext

VALS = {'whole': 1, 'half': 2, 'quarter': 4, 'eighth': 8, '16th': 16, '32nd': 32, '64th': 64}


def main():
    out, pages = sys.argv[1], sys.argv[2:]
    lines = []
    prev_head = None
    bno = 0
    for pg in pages:
        _, parts = mxl.parse(pg)
        bars = parts[0]
        lines.append(f'# ---- {os.path.basename(pg)}: {len(bars)} bars')
        for bar in bars:
            st = bar['state']
            full = F(st['time'][0] * 4, st['time'][1])
            pick = prev_head is None and bar['length'] < full  # a short first bar is the pickup, bar 0
            if not pick:
                bno += 1
            cl = tuple(st['clefs'].get(i, ('G' if i == 1 else 'F',))[0] for i in (1, 2))
            head = (st['key'], st['time'], cl)
            if head != prev_head:
                lines.append(f'@ fifths={st["key"]} time={st["time"][0]}/{st["time"][1]} clef1={cl[0]} clef2={cl[1]}'
                             + ('' if prev_head else f' pickup={bar["length"] if bno == 0 else 0}'))
                prev_head = head
            length = bar['length'] if bno == 0 else full
            vmap = {}
            for n in bar['notes']:
                k = (n['staff'], n['voice'])
                if k not in vmap:
                    used = [x for x in vmap.values() if (x <= 2) == (n['staff'] == 1)]
                    base = 1 if n['staff'] == 1 else 3
                    vmap[k] = base + len(used)
            byv = defaultdict(list)
            for n in bar['notes']:
                byv[vmap[(n['staff'], n['voice'])]].append(n)
            for v in sorted(byv):
                evs, pos, warn = [], F(0), []
                groups = defaultdict(list)
                for n in byv[v]:
                    groups[(n['at'], n['grace'])].append(n)
                for (at, grace), g in sorted(groups.items(), key=lambda kv: (kv[0][0], not kv[0][1])):
                    if not grace and at > pos:
                        evs.append(dict(grace=False, val=4, dots=0, tuplet=False, dur=at - pos, rest=True, pitches=[], tie=False, gap=True))
                        warn.append(f'gap {at - pos}')
                        pos = at
                    if not grace and at < pos:
                        warn.append(f'overlap at {at}')
                    n0 = g[0]
                    val = VALS.get(n0['type'] or '', 4)
                    ev = dict(grace=grace, val=val, dots=n0['dots'], tuplet=n0['tuplet'], dur=F(0) if grace else n0['dur'],
                              rest=n0['rest'], tie=any(x.get('tie_start') for x in g),
                              pitches=[] if n0['rest'] else [dict(step=x['step'], alter=x['alter'], octave=x['octave']) for x in g if not x['rest']])
                    if n0['tuplet']:
                        warn.append(f'tuplet at {at}')
                    if not grace:
                        pos = max(pos, at + n0['dur'])
                    evs.append(ev)
                if pos != length:
                    warn.append(f'fills {pos} of {length}')
                toks = scantext.tokens(evs)
                lines.append(f'{bno} {v}: {toks}' + (f'   # ? {"; ".join(warn)}' if warn else ''))
    open(out, 'w', encoding='utf-8', newline='\n').write('\n'.join(lines) + '\n')
    print(out, bno, 'bars')


main()
