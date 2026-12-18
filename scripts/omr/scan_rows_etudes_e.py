"""Worker B of the étude fill, batch 3 (2026-12-18; SPEC-ETUDES §3.3 / §6). Rows read by hand from public-domain scans into
scripts/omr/scan-checks/<id>.txt (scantext.py format). Gathered by scan_rows_classical.py."""

CZERNY = dict(composer=dict(en='Carl Czerny', he='קרל צ׳רני'), composerKey='Czerny', composerBorn=1791, composerDied=1857,
              period='romantic', style='classical', qa='unchecked', instrument='piano', type='etude', licence='Public Domain')

ROWS = [
    dict(id='czerny-139-51', **CZERNY,
         title=dict(en='100 Progressive Studies, Op. 139 No. 51', he='100 אטיודים מתקדמים, אופוס 139 מס׳ 51'),
         catalogue='Op. 139 No. 51', level=5,
         levelBasis='RCM Piano Syllabus 2022 Edition, Level 6 etude list: "Etude in A flat Major, op. 139, no. 51" (Czerny), verified in the syllabus text; '
                    'RCM Level 6 is app level 5 (RCM_TO_LEVEL in pieceLabels.ts); no ABRSM or Trinity listing',
         published=1827,
         publishedBasis='first publication 1827, Vienna: Tobias Haslinger (IMSLP work page for Op.139, read 2026-12-18); the scan read is an undated later print',
         sourceUrl='https://archive.org/details/imslp-progressive-studies-op139-czerny-carl', editionCheck='single-source-hand-checked',
         sourceEdition='Czerny, 100 Progressive Studies Op. 139, Nos. 50-100 (IMSLP PMLP165092 scan on archive.org, item '
                       'imslp-progressive-studies-op139-czerny-carl), printed pp. 27-28 (pdf pages 1-2); publisher and plate are not on the pages read. '
                       'SINGLE-SOURCE, HAND-CHECKED: no OMR draft; the pages were deskewed, noteheads located by a staff-position helper and read '
                       'against the printed staff and ledger lines at 3-6x zoom, each bar checked for its length and each left-hand chord checked '
                       'against the harmony. No second edition was compared. The right hand sings a cantabile melody with sixteenth turns while the left '
                       'hand plays a bass note with an offbeat eighth (two-note eighths in bars 7-8); the left hand is in the treble clef in bars '
                       '21-24. Bars 17-20 engrave bars 1-4 again. Form 1-8 repeated, 9-24 repeated, as printed. No metronome mark is printed '
                       '(Moderato); tempo 100 is an estimate for a quarter note. The turn sign in bar 23 is not written out. Fingering, dynamics and '
                       'slurs are not carried over. Transcription: scripts/omr/scan-checks/czerny-139-51.txt.',
         technique=['independence', 'legato', 'voicing'], family='accomp', part='figures', essential=False, timing='strict', tempo=100),
]
