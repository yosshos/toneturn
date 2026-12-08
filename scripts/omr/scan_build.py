"""Build the pieces transcribed from public-domain scans and checked bar by bar against them by hand (2026-12-08):
each one's notes are the text file scripts/omr/scan-checks/<id>.txt (scantext.py format; the first draft came from an
Audiveris reading of the scan, scan_draft.py, then every bar was compared with the scan by hand and corrected). This
writes <outDir>/<id>.musicxml / .expected.json / .meta.json for scripts/mutopia/verify.ts and install_scan.py.

usage: python -I scripts/omr/scan_build.py <outDir> [id substring]"""
import json
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
sys.stdout.reconfigure(encoding='utf-8')
import scantext

OUT = sys.argv[1]
ONLY = sys.argv[2] if len(sys.argv) > 2 else None
os.makedirs(OUT, exist_ok=True)

MOZART = dict(composer=dict(en='Wolfgang Amadeus Mozart', he='וולפגנג אמדאוס מוצרט'), composerKey='Mozart', composerBorn=1756, composerDied=1791)
AMA545 = dict(
    published=1878,
    publishedBasis='Alte Mozart-Ausgabe (Breitkopf & Härtel), Serie 20 No. 15, issued 1878 ("Ausgegeben 1878" on the first page): '
                   'the print the notes were read from',
    sourceUrl='https://imslp.org/wiki/Special:ImagefromIndex/56442',
    licence='Public Domain',
    editionCheck='single-source-hand-checked',
    period='classical', style='classical', timing='strict', qa='unchecked', type='piece', instrument='piano',
)


def ama545_edition(mvt):
    return ('Alte Mozart-Ausgabe, Serie 20 No. 15 (Breitkopf & Härtel, 1878), IMSLP #56442 scan (public domain). '
            'SINGLE-SOURCE, HAND-CHECKED: a first draft read by optical music recognition (Audiveris 5.11) was compared with '
            f'the scan bar by bar and corrected by hand ({mvt}); no second edition was compared. Trills and other ornaments '
            'are not written out (their printed endings left out); dynamics, slurs and fingering not carried over; repeat '
            f'signs as printed. Transcription: scripts/omr/scan-checks/<id>.txt.')


ROWS = [
    dict(id='mozart-545-i', **MOZART, **AMA545,
         title=dict(en='Sonata in C, K. 545: I. Allegro', he='סונטה בדו מז׳ור, ק. 545: פרק ראשון, אלגרו'),
         catalogue='K. 545', level=5, levelBasis='≈ ABRSM grade 5–6 (from memory, unverified)',
         technique=['alberti', 'scales', 'trills'], essential=True,
         sourceEdition=ama545_edition('73 bars')),
    dict(id='mozart-545-ii', **MOZART, **AMA545,
         title=dict(en='Sonata in C, K. 545: II. Andante', he='סונטה בדו מז׳ור, ק. 545: פרק שני, אנדנטה'),
         catalogue='K. 545', level=5, levelBasis='≈ ABRSM grade 5–6 (from memory, unverified)',
         technique=['alberti', 'legato'], essential=True,
         sourceEdition=ama545_edition('74 bars')),
    dict(id='mozart-545-iii', **MOZART, **AMA545,
         title=dict(en='Sonata in C, K. 545: III. Rondo (Allegretto)', he='סונטה בדו מז׳ור, ק. 545: פרק שלישי, רונדו'),
         catalogue='K. 545', level=5, levelBasis='≈ ABRSM grade 5–6 (from memory, unverified)',
         technique=['scales', 'staccato'], essential=True,
         sourceEdition=ama545_edition('74 bars and the upbeat')),
]

done = []
for r in ROWS:
    if ONLY and ONLY not in r['id']:
        continue
    src = os.path.join(HERE, 'scan-checks', f'{r["id"]}.txt')
    xml, exp, notes, bars = scantext.build(open(src, encoding='utf-8').read(), r['title']['en'], r['composer']['en'])
    open(os.path.join(OUT, f'{r["id"]}.musicxml'), 'w', encoding='utf-8', newline='\n').write(xml)
    json.dump(exp, open(os.path.join(OUT, f'{r["id"]}.expected.json'), 'w'))
    meta = dict(r)
    meta['sourceEdition'] = meta['sourceEdition'].replace('<id>', r['id'])
    meta['notes'] = dict(kind='score', file=f'{r["id"]}.musicxml')
    json.dump(meta, open(os.path.join(OUT, f'{r["id"]}.meta.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
    done.append(r['id'])
    print(r['id'], len(bars), 'bars', len(notes), 'notes written,', len(exp), 'sounding in playing order')
print(len(done), 'built')
