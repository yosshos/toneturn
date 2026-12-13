"""Fill pilot 2026-12-13: first check of an Audiveris MusicXML result. Prints every bar of every part with its key, time
signature and the length each voice fills, and the count of bars whose voices do not fill the bar (the bar-sum rule of
check.py). A piece with any such bar is rejected: no note is guessed.

usage: python -I scripts/omr/fill_diag.py <result.mxl ...>"""
import sys,glob
import os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
sys.stdout.reconfigure(encoding='utf-8')
import mxl
from collections import defaultdict
from fractions import Fraction as F
tot=0;bad=0
for f in sorted(sys.argv[1:]):
    _,parts=mxl.parse(f)
    for pi,bars in enumerate(parts):
        nb=len(bars)
        print(f.split('/')[-1],'part',pi,'bars',nb)
        for b in bars:
            st=b['state'];full=F(st['time'][0]*4,st['time'][1])
            v=defaultdict(F)
            for n in b['notes']:
                if n['grace'] or n['chord']: continue
                v[(n['staff'],n['voice'])]+=n['dur']
            ok=all(x==full for x in v.values()) and len(v)>0
            tot+=1
            if not ok: bad+=1
            print(' ',b['number'],'key',st['key'],'t',st['time'],'notes',len(b['notes']),{k:str(x) for k,x in v.items()},'OK' if ok else 'BAD')
print(tot,bad)
