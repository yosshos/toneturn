"""Index of PDMX.csv for the candidate search: keeps only rows whose uploader licence is cc-zero or publicdomain AND whose
license_conflict flag is False. Writes a compact JSON (list of dicts). The CSV is untrusted data: parsed only.

usage: python -I scripts/pdmx/index.py <PDMX.csv> <out.json>"""
import csv
import json
import sys

csv.field_size_limit(10**8)
sys.stdout.reconfigure(encoding='utf-8')
rows, n = [], 0
with open(sys.argv[1], encoding='utf-8', newline='') as f:
    for r in csv.DictReader(f):
        n += 1
        if r['license'] not in ('cc-zero', 'publicdomain') or r['license_conflict'] != 'False':
            continue
        rows.append(dict(mxl=r['mxl'].lstrip('./'), meta=r['metadata'].lstrip('./'), title=r['title'], song=r['song_name'], composer=r['composer_name'], artist=r['artist_name'],
                         lic=r['license'], tracks=r['n_tracks'], bars=r['song_length.bars'], ratings=int(r['n_ratings'] or 0), rating=r['rating'], views=int(r['n_views'] or 0), ann=r['has_annotations']))
json.dump(rows, open(sys.argv[2], 'w', encoding='utf-8'), ensure_ascii=False)
print(n, 'rows read;', len(rows), 'kept (cc-zero / publicdomain, no conflict)')
