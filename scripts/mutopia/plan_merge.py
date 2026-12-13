"""Adds the proposal-round Mutopia pieces (MUTOPIA_PLAN build output, all passed the header, MIDI cross-check and round trip) to the
labelled works of scripts/pdmx/labelled.py, in the same record format.
usage: python -I scripts/mutopia/plan_merge.py <build out dir> <labelled dir>"""
import json
import os
import sys

out, lab = sys.argv[1:3]
rep = json.load(open(os.path.join(out, '_report.json'), encoding='utf-8'))
works = json.load(open(os.path.join(lab, 'labelled_works.json'), encoding='utf-8'))
man = json.load(open(os.path.join(lab, 'labelled_manifest.json')))
LAB = {'plan-mendelssohn-53-5': ('Henle HN 1669 level 6: Song without Words Op. 53 No. 5', 'https://www.henle.de/Piano-works-Volume-III-Songs-without-Words/HN-1669', 6, [9, 1]),
       'plan-mendelssohn-85-1': ('Henle HN 1669 (appendix) level 5: Song without Words Op. 85 No. 1', 'https://www.henle.de/Piano-works-Volume-III-Songs-without-Words/HN-1669', 5, None),
       'plan-mendelssohn-102-3': ('Henle HN 1669 (appendix) level 5: Song without Words Op. 102 No. 3', 'https://www.henle.de/Piano-works-Volume-III-Songs-without-Words/HN-1669', 5, None),
       'plan-grieg-65-6': ('Henle HN 1636 level 6: Lyric Pieces Op. 65 No. 6', 'https://www.henle.de/Complete-Lyric-Pieces/HN-1636', 6, None)}
for r in rep:
    if not r.get('ok') or r['id'] not in LAB:
        continue
    ref, url, h, key = LAB[r['id']]
    m = r['meta']
    rec = dict(id=r['id'], work=['mutopia', r['id']], henle=h, level=r['level'], ref=ref, labelUrl=url, key=key, title=m['title']['en'], composer=m['composerKey'], ratings=0, bars=0,
               licence='publicdomain', url=m['sourceUrl'] or 'https://www.mutopiaproject.org/ftp/' + r['folder'], kind='piece', mutopia=True)
    works['mutopia|' + r['id']] = [rec]
    man.append({'id': r['id'], 'file': os.path.abspath(os.path.join(out, r['id'] + '.musicxml')).replace('\\', '/'), 'level': r['level'], 'levelBasis': ref})
json.dump(works, open(os.path.join(lab, 'labelled_works.json'), 'w', encoding='utf-8'), ensure_ascii=False)
json.dump(man, open(os.path.join(lab, 'labelled_manifest.json'), 'w'))
print('merged', sum(1 for k in works if k.startswith('mutopia')))
