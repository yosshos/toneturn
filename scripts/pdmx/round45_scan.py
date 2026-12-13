"""Round 4 scan: analyse every extracted PDMX candidate (bar-sum rule, staves, key, bars), attach the exact identity of its title and the index record.
usage: python -I scripts/pdmx/round45_scan.py <index.json> <mxlDir> <out.json>"""
import json
import os
import re
import sys

sys.stdout.reconfigure(encoding='utf-8')
here = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, here)
sys.path.insert(0, os.path.join(here, '..', 'omr'))
import identity as I  # noqa: E402
from analyse import analyse  # noqa: E402

ix = json.load(open(sys.argv[1], encoding='utf-8'))
d = sys.argv[3 - 1]
COMP = [('Bach', 'bach'), ('Handel', 'handel|händel|haendel'), ('Scarlatti', 'scarlatti'), ('Mozart', 'mozart'), ('Haydn', 'haydn'), ('Beethoven', 'beethoven'), ('Schubert', 'schubert'), ('Chopin', 'chopin'),
        ('Schumann', 'schumann'), ('Mendelssohn', 'mendelssohn'), ('Grieg', 'grieg'), ('Tchaikovsky', 'tchaikovsky|chaikovsk'), ('Clementi', 'clementi'), ('Kuhlau', 'kuhlau'), ('Diabelli', 'diabelli'),
        ('Czerny', 'czerny'), ('Burgmüller', 'burgm'), ('Heller', 'heller'), ('Gurlitt', 'gurlitt'), ('Hummel', 'hummel'), ('Field', 'field, john|john field'), ('Brahms', 'brahms'), ('Liszt', 'liszt'),
        ('Weber', 'weber'), ('Couperin', 'couperin'), ('Rameau', 'rameau'), ('Dussek', 'dussek'), ('Kirchner', 'kirchner'), ('Lemoine', 'lemoine'), ('Bertini', 'bertini')]
out = []
for f in sorted(os.listdir(d)):
    if not f.endswith('.mxl'):
        continue
    i = int(f[1:7])
    x = ix[i]
    s = ' '.join([x['title'] or '', x['composer'] or '', x['artist'] or ''])
    comp = next((c for c, p in COMP if re.search(p, s, re.I)), None)
    idn, why = I.identity({'piece': comp + ', ' + (x['title'] or '')}) if comp else (None, 'composer')
    try:
        a = analyse(os.path.join(d, f))
    except Exception as e:  # noqa: BLE001
        out.append(dict(file=f, i=i, err=str(e)[:80]))
        continue
    mm = re.search(r'(\d+)\.json', x['meta'])
    out.append(dict(file=f[:-4], i=i, composer=comp, identity=idn, why=why, title=x['title'], bars=a['bars'], parts=a['parts'], staves=a['staves'], keys=[k[1] for k in a['keys']][:3],
                    times=[t[1] for t in a['times']][:2], bad=len(a['badBars']), short=len(a['shortEnds']), words=a['words'][:3], tempos=a['tempos'][:2], orn=a['orn'], ratings=x['ratings'],
                    lic=x['lic'], url='https://musescore.com/score/' + mm.group(1) if mm else '', meta=x['meta'], mxl=x['mxl']))
json.dump(out, open(sys.argv[3], 'w', encoding='utf-8'), ensure_ascii=False)
print(len(out), 'scanned;', sum(1 for o in out if o.get('identity')), 'with identity;', sum(1 for o in out if o.get('bad') == 0 and o.get('parts') == 1 and o.get('staves') == [1, 2]), 'two-staff, bar sums clean')
