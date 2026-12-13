"""Stage B of the proposals: from the labelled works (labelled.py) and the computed steps (tests/gapMatrix.test.ts, GAP_PROPOSALS),
pick for every level x key of K(L) with fewer than 3 distinct steps (existing pieces counted) a labelled piece whose step is new.
Identity check: the file's key must equal the work's catalogue key (where the label table has one). One reading per work, best rated
among those that pass. Études are not used (no labelled étude in this round). Writes proposals.json + proposals.json.unfilled.json.

usage: python -I scripts/pdmx/propose.py <existing matrix.json> <computed labelled matrix.json> <labelled_works.json> <out proposals.json> [<model matrix.json> <pool.json> <pdmx_pool_all.json>]
With the last three: after the labelled pass, slots still under 3 steps may take 'model, unchecked' pieces of Romantic genres (see ROM)."""
import json
import sys
from collections import defaultdict

sys.stdout.reconfigure(encoding='utf-8')
here = __file__.rsplit('pdmx', 1)[0]
sys.path.insert(0, here)
sys.path.insert(0, here + 'pdmx')
import gapMatrix as g  # noqa: E402  (reads sys.argv[1]: the existing matrix)
from labelled import keypc  # noqa: E402

comp = {p['id']: p for p in json.load(open(sys.argv[2], encoding='utf-8'))['proposals']}
works = json.load(open(sys.argv[3], encoding='utf-8'))
out = sys.argv[4]
cands, rejected = [], defaultdict(int)
for wk, recs in works.items():
    ok = []
    for r in recs:
        c = comp.get(r['id'])
        if not c or 'error' in c:
            rejected['unreadable'] += 1
            continue
        if r['key'] and keypc(c['key']) != tuple(r['key']):
            rejected['key differs from the work'] += 1
            continue
        ok.append({**r, 'step': c['step'], 'd': c['d'], 'ckey': c['key'], 'cbars': c['bars']})
    if ok:
        ok[0]['uploads'] = len(recs)
        cands.append(ok[0])
print(len(cands), 'works with a reading that passes;', dict(rejected))
cells = {}
for L in range(9):
    t = g.table(L)
    for k in g.keys_of(L):
        cells[(L, k)] = {s for s in range(1, 6) if t[k]['p'][s]}
props, used = [], set()
for etude in (False, True):  # pieces first; an etude only where no piece is left for the slot (owner rule)
    for need in (3, 2, 1):
        for (L, k), st in sorted(cells.items()):
            while len(st) < 3 and 3 - len(st) >= need:
                done = False
                for s in (3, 2, 4, 1, 5):
                    if s in st:
                        continue
                    c = [r for r in cands if r['id'] not in used and r['level'] == L and r['ckey'] == k and r['step'] == s and (r['kind'] == 'etude') == etude]
                    if c:
                        r = max(c, key=lambda r: (r['ratings'], -r['cbars']))
                        used.add(r['id'])
                        st.add(s)
                        props.append(dict(level=L, key=k, step=s, piece=f"{r['composer']}, {r['title']}", kind=r['kind'], source='Mutopia' if r.get('mutopia') else 'PDMX (MuseScore.com)', licence='CC0' if r['licence'] == 'cc-zero' else 'PD',
                                          evidence=r['ref'], id=r['id'], d=r['d'], bars=r['cbars'], url=r['url'], labelUrl=r['labelUrl'], henle=r['henle'], uploads=r['uploads']))
                        done = True
                        break
                if not done:
                    break

if len(sys.argv) > 7:
    import re
    import abrsm_rows
    from collections import Counter
    mm = {p['id']: p for p in json.load(open(sys.argv[5], encoding='utf-8'))['proposals']}
    pool = {x['id']: x for x in json.load(open(sys.argv[6], encoding='utf-8'))}
    raw = json.load(open(sys.argv[7], encoding='utf-8'))
    ROM = {'Chopin', 'Schumann', 'Grieg', 'Mendelssohn', 'Brahms', 'Tchaikovsky', 'Field', 'Liszt', 'Czerny', 'Burgmuller', 'Alkan', 'Scriabin', 'Schubert', 'Gurlitt', 'Kohler',
           'Diabelli', 'Bertini', 'Weber', 'Kuhlau', 'Hummel', 'Lemoine', 'Duvernoy', 'Gade', 'Raff', 'Streabbog', 'Spindler', 'Behr', 'Pleyel', 'Moszkowski', 'Heller', 'Kirchner'}
    ARR = re.compile(r'arr[.t]|arrang|busoni|halvorsen|OST\b|cover|gitarre|guitar|accordion|marimba|mandolin|cello|quartet|concerto|symphony|overture|4 hands|virus|homage|alvaro|chocolate|short version|themes|fundamentos|fearis|nutcracker|swan lake|sugar plum|schoenberg|bungen|kurze|midi|part \\d|tutti|\\bsatb\\b|choral|vocal|voice|song|lied\\b|aria\\b|film|theme from|annotated|derivations|read not played|m.dchen|tod und|k3\\.|opus ?post|solitary|performance|tutorial|synthesia|ost\\b', re.I)
    ETUDE = re.compile(r'[eé]tude|study|studies|exercise|\bOp\.? ?(10|25|299|300|599|821|740|849|636|100|45|46|47|60|139|37|190|117|101)\b', re.I)
    exj = json.load(open(sys.argv[1], encoding='utf-8'))['existing']
    exdes = [(x['ck'].lower(), d) for x in exj for d in abrsm_rows.designators((x['cat'] or '') + ' ' + x['title'])]
    labdes = [(r['composer'].lower(), d) for recs in works.values() for r in recs for d in abrsm_rows.designators(r['title'])]
    seen = set()
    u = []
    for i, m in mm.items():
        q = pool[i]
        t = q['title']
        if q['composer'] not in ROM or ARR.search(t) or q['licence'] not in ('cc-zero', 'publicdomain') or 'error' in m:
            continue
        des = abrsm_rows.designators(t)
        if not des or q['composer'].lower()[:5] not in re.sub('[äöüé]', lambda c: {'ä': 'a', 'ö': 'o', 'ü': 'u', 'é': 'e'}[c.group()], (raw[int(i[1:])][1]['composer_name'] + ' ' + t).lower()):
            continue
        if any(c == q['composer'].lower() and d[0] == e[0] and d[1] == e[1] and d[2] == e[2] for d in des for c, e in exdes + labdes):
            continue
        k = (q['composer'], tuple(sorted(map(str, des))))
        if k in seen:
            continue
        seen.add(k)
        r = raw[int(i[1:])][1]
        u.append(dict(id=i, composer=q['composer'], title=t, level=m['level'], ckey=m['key'], step=m['step'], d=m['d'], cbars=m['bars'], ratings=q['ratings'], licence=r['license'],
                      url='https://musescore.com/score/' + re.search(r'(\d+)\.json', r['metadata']).group(1), kind='etude' if ETUDE.search(t) else 'piece'))
    best = {}
    for r in u:
        kk = (r['composer'], tuple(sorted(map(str, abrsm_rows.designators(r['title'])))))
        if kk not in best or r['ratings'] > best[kk]['ratings']:
            best[kk] = r
    u = list(best.values())
    print(len(u), 'model-level candidates (Romantic genres, unchecked)')
    for etude in (False, True):
        for need in (3, 2, 1):
            for (L, k), st in sorted(cells.items()):
                while len(st) < 3 and 3 - len(st) >= need:
                    done = False
                    for s in (3, 2, 4, 1, 5):
                        if s in st:
                            continue
                        c = [r for r in u if r['id'] not in used and r['level'] == L and r['ckey'] == k and r['step'] == s and (r['kind'] == 'etude') == etude]
                        if c:
                            r = max(c, key=lambda r: (r['ratings'], -r['cbars']))
                            used.add(r['id'])
                            st.add(s)
                            props.append(dict(level=L, key=k, step=s, piece=f"{r['composer']}, {r['title']}", kind=r['kind'], source='PDMX (MuseScore.com)', licence='CC0' if r['licence'] == 'cc-zero' else 'PD',
                                              evidence='model, unchecked', id=r['id'], d=r['d'], bars=r['cbars'], url=r['url'], labelUrl='', henle=None, uploads=1))
                            done = True
                            break
                    if not done:
                        break
unfilled = [(L, k, sorted(st)) for (L, k), st in sorted(cells.items()) if len(st) < 3]
print(len(props), 'proposals;', len(unfilled), 'slots still under 3 steps')
json.dump(props, open(out, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
json.dump(unfilled, open(out + '.unfilled.json', 'w', encoding='utf-8'))
