"""Round 4 (Levels 4-5) assembly: identity for every proposal, dedupe against the library and within the proposals, label conflicts, new graded rows.
usage: python -I scripts/pdmx/round45_assemble.py <plan.json> <matrix1.json> <new.json> <out.json>
out.json: {proposals, drops: [{piece, level, graded, reason}], conflicts: [...], missing: [...]}"""
import json
import os
import sys
from collections import Counter

sys.stdout.reconfigure(encoding='utf-8')
here = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, here)
import identity as I  # noqa: E402
import labels45 as L  # noqa: E402
from libid import lib_identity  # noqa: E402

plan = json.load(open(sys.argv[1], encoding='utf-8'))['proposals']
mx = json.load(open(sys.argv[2], encoding='utf-8'))
new = json.load(open(sys.argv[3], encoding='utf-8'))
lib = {}
for x in mx['existing']:
    if x.get('type') == 'piece' or True:
        lib.setdefault(lib_identity(x), []).append(x)
GRADED = {  # graded rows whose title carries no number: the identity is the checked listing's (composer plus catalogue or collection number)
    'Sinfonia No. 5 in E flat': 'Bach BWV 791', 'Sinfonia No. 3 in D': 'Bach BWV 789', 'Sinfonia No. 4 in D Minor': 'Bach BWV 790',
    'Wedding Day at Troldhaugen': 'Grieg Op. 65 No. 6', 'Minuet in D Minor, BWV Anh. 132': 'Bach BWV Anh. 132', 'March in D': 'Bach BWV Anh. 122',
    'Sonata in D minor (Aria)': 'Scarlatti K. 32', 'Spindler, Song without Words': 'Spindler Song without Words (ABRSM 2025-26 Grade 1 B15)',
    'The Happy Farmer': 'Schumann Op. 68 No. 10', 'Short Study': 'Schumann Op. 68 No. 14', 'Sonatina in F, first movement': 'Diabelli Op. 168 No. 1 i',
    'Sonatina in A minor, first movement': 'Reinecke Op. 136 No. 4 i', 'Minuet in D, K. 7': 'Mozart K. 7 Minuet', 'Leopold Mozart, Minuet in F': 'L. Mozart Notebook for Nannerl No. 6',
    'Humming Song': 'Schumann Op. 68 No. 3', 'A Little Piece': 'Schumann Op. 68 No. 5', 'Ludwig van Beethoven, Russian': 'Beethoven Op. 107 No. 3',
}


def gid(p):
    for k, v in GRADED.items():
        if k in p['piece']:
            return v, None
    return I.identity(p)


props = []
drops = []
RELEVEL = {  # existing graded rows whose checked label changes under the board-over-Henle rule: id -> (level, evidence)
    'p1410': (5, 'RCM Piano Syllabus 2022 Level 6: Grieg, Lyric Pieces op. 12, Arietta (no. 1) (app Level 5 by RCM_TO_LEVEL); Henle HN 1636 level 4 gives 6: board kept. The library reader reports 2 unison errors in bar 23 (the same note written twice): to be fixed before any import'),
}
mp = {x['id']: x for x in mx.get('proposals', [])}
for p in plan:
    if p['id'] in RELEVEL:
        p = dict(p)
        p['level'], p['evidence'] = RELEVEL[p['id']]
        p['labelUrl'] = 'https://teacherportal.rcmusic.com/getattachment/57f3734d-97e5-4777-b67e-4b1111ee31a3/piano-syllabus-2022-edition.pdf'
        p['henle'] = None
        p['key'], p['step'], p['d'] = mp[p['id']]['key'], mp[p['id']]['step'], mp[p['id']]['d']
    idn, why = gid(p)
    q = dict(p)
    if idn is None:
        drops.append(dict(piece=p['piece'], level=p['level'], graded=p.get('graded', True), reason=why or 'no exact identity (catalogue and number not in the title)'))
        continue
    q['identity'] = idn
    props.append(q)
for n in new:
    props.append(n)
# dedupe against the library by identity
conflicts = []
kept = []
for p in props:
    hit = lib.get(p['identity'])
    if hit:
        lv = sorted({h['level'] for h in hit})
        drops.append(dict(piece=p['piece'], level=p['level'], graded=p.get('graded', True), reason='already in the library (' + p['identity'] + ')'))
        rng = p.get('range') or str(p['level'])
        ok = (str(p['level']) if p.get('graded', True) else rng)
        if p.get('graded', True) and p['level'] not in lv:
            conflicts.append(dict(identity=p['identity'], lib=lv, other='proposal level %s' % p['level'], label=p['evidence'], resolved=('library level is a checked label (' + ('Trinity G5 over Henle level 1' if p['identity'].endswith('846 Prelude') else 'checked') + '): it stands, the proposal is dropped as a duplicate' if any(h.get('checked') for h in hit) else 'library level is an unchecked hint; the proposal is dropped as a duplicate; library id unchanged')))
        continue
    kept.append(p)
# dedupe within the proposals: graded first, then newest round (id starts r45), then the file with more uploads
kept.sort(key=lambda p: (not p.get('graded', True), not str(p['id']).startswith('r45'), -(p.get('uploads') or 0)))
seen = {}
out = []
for p in kept:
    k = p['identity']
    if k in seen:
        o = seen[k]
        if p.get('graded', True) and o.get('graded', True) and p['level'] != o['level']:
            conflicts.append(dict(identity=k, lib=[], other='proposals L%s (%s) against L%s (%s)' % (o['level'], o['evidence'][:60], p['level'], p['evidence'][:60]), label='', resolved='kept L%s (board listing over Henle)' % o['level']))
        drops.append(dict(piece=p['piece'], level=p['level'], graded=p.get('graded', True), reason='second file of the same work (' + k + ')'))
        continue
    seen[k] = p
    out.append(p)
# label rows against the library
rows = {}
for r in L.ROWS:
    idn = r[0].replace(' RCM', '')
    if idn == 'Bach BWV 779 i':
        idn = 'Bach BWV 779'
    rows.setdefault(idn, r)
for idn, r in rows.items():
    for h in lib.get(idn, []):
        if h['level'] != r[1]:
            conflicts.append(dict(identity=idn, lib=[h['level']], other='label level %s' % r[1], label=r[3], resolved=('both checked: ' if h.get('checked') else 'library level is an unchecked hint, ') + 'the checked label (' + r[2] + ') gives ' + str(r[1]) + '; library level id left unchanged (not my change to make), flagged for the owner'))
have = set(seen)
missing = [dict(identity=i, level=r[1], source=r[2], label=r[3]) for i, r in rows.items() if i not in have and i not in lib and r[1] in (4, 5)]
json.dump(dict(proposals=out, drops=drops, conflicts=conflicts, missing=missing), open(sys.argv[4], 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
def grp(l):
    return 'L0-3' if l <= 3 else ('L4-5' if l <= 5 else 'L6-8')
print(len(plan), 'in;', len(out), 'out;', len(drops), 'drops;', len(conflicts), 'conflicts;', len(missing), 'labelled rows with no proposal')
c = Counter((grp(d['level']), 'graded' if d['graded'] else 'ungraded', d['reason'].split(' (')[0]) for d in drops)
for k, v in sorted(c.items()):
    print(v, k)
