"""Screen the PDMX pool (extract.py output for the composers of the gap plan): keep a piano score (one part, two staves) that
passes the MuseScore bar-sum rule of analyse.py, write it as <outDir>/<id>.musicxml and list it in <outDir>/pool.json with its
PDMX record (title, composer, licence, ratings, source URL). Untrusted data: parsed only.

usage: python -I scripts/pdmx/pool.py <poolDir with pXXXX.mxl> <pdmx_pool.json> <metadata.json: {pXXXX: score metadata}> <outDir>"""
import json
import os
import sys

sys.stdout.reconfigure(encoding='utf-8')
here = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, here)
sys.path.insert(0, os.path.join(here, '..', 'omr'))
import mxl  # noqa: E402
from analyse import analyse  # noqa: E402

pool_dir, pool_file, meta_file, out = sys.argv[1:5]
os.makedirs(out, exist_ok=True)
pool = json.load(open(pool_file, encoding='utf-8'))
metas = json.load(open(meta_file, encoding='utf-8')) if os.path.exists(meta_file) else {}
keep, drop = [], {}
for i, (comp, r) in enumerate(pool):
    name = 'p%04d' % i
    path = os.path.join(pool_dir, name + '.mxl')
    if not os.path.exists(path):
        drop['missing'] = drop.get('missing', 0) + 1
        continue
    try:
        a = analyse(path)
    except Exception as e:  # noqa: BLE001
        drop['unreadable'] = drop.get('unreadable', 0) + 1
        continue
    if a['parts'] != 1 or a['staves'] != [1, 2]:
        drop['not a two-staff piano part'] = drop.get('not a two-staff piano part', 0) + 1
        continue
    if a['badBars']:
        drop['bar sums'] = drop.get('bar sums', 0) + 1
        continue
    if a['bars'] < 8:
        drop['too short'] = drop.get('too short', 0) + 1
        continue
    open(os.path.join(out, name + '.musicxml'), 'wb').write(mxl.load_xml(path))
    m = metas.get(name, {})
    keep.append(dict(id=name, composer=comp, title=r['title'], composer_name=r['composer_name'], licence=r['license'], bars=a['bars'], keys=a['keys'][:3],
                     times=a['times'][:2], tempo=a['tempos'][:1], words=a['words'][:2], orn=a['orn'], ratings=int(r['n_ratings'] or 0), views=int(r['n_views'] or 0),
                     url=m.get('url', ''), user=m.get('user', ''), mxl=r['mxl']))
json.dump(keep, open(os.path.join(out, 'pool.json'), 'w', encoding='utf-8'), ensure_ascii=False)
print(len(keep), 'kept; dropped', drop)
