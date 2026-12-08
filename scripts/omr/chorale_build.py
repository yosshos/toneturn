"""Build the chorale starter set (owner 2026-12-07: R 1, 2, 32, 20, 28, 15, 3, 21 + 74, 96, 179, 216) for the library
by the fallback route of chorale.py: notes from DCML bach_chorales (CC0), the scan verdicts of chorale_verdicts.json
applied, every record marked editionCheck 'unverified-edition' (the notes were not compared note by note with a
pre-1930 print: only the semitone disagreements with an OMR reading of the Breitkopf scan were looked at).

usage: python -I scripts/omr/chorale_build.py <dcmlDir with R001.tsv …> <outDir>
Writes <outDir>/<id>.musicxml / .expected.json / .meta.json for scripts/mutopia/verify.ts and install_chorales.py."""
import json
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
sys.stdout.reconfigure(encoding='utf-8')
import chorale

DCML, OUT = sys.argv[1], sys.argv[2]
os.makedirs(OUT, exist_ok=True)
V = json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'chorale_verdicts.json'), encoding='utf-8'))
LV = '≈ ABRSM grade {} for a four-part chorale at the keyboard (from memory, unverified)'
# R number, title as the Breitkopf scan prints it (modern spelling), BWV only where the source list names it, level
ROWS = [
    (1, 'Aus meines Herzens Grunde', 'BWV 269', 3),
    (2, 'Ich dank dir, lieber Herre', 'BWV 347', 3),
    (3, 'Ach Gott, vom Himmel sieh darein', None, 4),
    (15, 'Christ lag in Todesbanden', None, 4),
    (20, 'Ein feste Burg ist unser Gott', None, 4),
    (21, 'Herzlich tut mich verlangen', None, 4),
    (28, 'Nun komm, der Heiden Heiland', None, 3),
    (32, 'Nun danket alle Gott', None, 3),
    (74, 'O Haupt voll Blut und Wunden', None, 4),
    (96, 'Jesu, meine Freude', None, 5),
    (179, 'Wachet auf, ruft uns die Stimme', 'BWV 140/7', 5),
    (216, 'Es ist genug', 'BWV 60/5', 5),
]
report = []
for r, title, bwv, level in ROWS:
    key = f'R{r:03d}'
    v = V[key]
    id = f'bach-chorale-{r:03d}'
    n, checked = chorale.write_second(os.path.join(DCML, f'{key}.tsv'), v, f'Chorale "{title}"', 'Johann Sebastian Bach',
                                      os.path.join(OUT, f'{id}.musicxml'), os.path.join(OUT, f'{id}.expected.json'))
    fixes = sum(1 for s in v['spots'] if s['scan'] != 'second')
    meta = dict(
        id=id, type='piece', instrument='piano',
        composer=dict(en='Johann Sebastian Bach', he='יוהאן סבסטיאן באך'), composerKey='Bach',
        title=dict(en=f'Chorale "{title}"', he=f'כוראל „{title}”'),
        catalogue=f'371 Chorales No. {r}' + (f' ({bwv})' if bwv else ''),
        level=level, levelBasis=LV.format('3–5'),
        published=1875,
        publishedBasis='Breitkopf & Härtel, 371 vierstimmige Choralgesänge, ed. Alfred Dörffel (c. 1875): the print the notes were looked at against',
        composerBorn=1685, composerDied=1750,
        sourceUrl='https://github.com/DCMLab/bach_chorales',
        sourceEdition=(f'DCML bach_chorales (EPFL, CC0; converted from Ulrich Kaiser\'s Capella files, provenance not confirmed in writing). '
                       f'UNVERIFIED EDITION: not compared note by note with a pre-1930 print. An Audiveris OMR reading of the Breitkopf & Härtel '
                       f'(Dörffel, c. 1875) scan pointed at {len(v["spots"])} spots where it differed from DCML by a semitone; each was looked at on '
                       f'the scan ({len(v["spots"]) - fixes} as DCML, {fixes} respelled as printed). Repeat signs as printed; fermatas not carried over. '
                       + (f'The right hand takes the tenor at {v["_moved"]} notes where tenor and bass are 17 semitones or more apart (written on the upper staff).' if v['_moved'] else '')),
        licence='CC0',
        technique=['voicing', 'legato', 'independence'],
        essential=r in (1, 21, 74),
        qa='unchecked', timing='strict', period='baroque', style='classical',
        editionCheck='unverified-edition',
        notes=dict(kind='score', file=f'{id}.musicxml'),
    )
    json.dump(meta, open(os.path.join(OUT, f'{id}.meta.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
    report.append(dict(id=id, notes=n, spotsChecked=checked, respelled=fixes, tenorToRH=v['_moved']))
    print(id, n, 'notes,', checked, 'spots looked at,', v['_moved'], 'tenor notes to the right hand')
json.dump(report, open(os.path.join(OUT, '_chorale_report.json'), 'w'), indent=1)
