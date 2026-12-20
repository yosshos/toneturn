"""Étude fill of 2026-12-20 (SPEC-ETUDES §3.3 / §6). Rows whose notes began as a CC0 MuseScore transcription (PDMX, Zenodo 15571083)
and were then checked bar by bar against a public-domain scan, the scan reading the final word, into scripts/omr/scan-checks/<id>.txt
(scantext.py format). Gathered by scan_rows_classical.py."""

CZERNY = dict(composer=dict(en='Carl Czerny', he='קרל צ׳רני'), composerKey='Czerny', composerBorn=1791, composerDied=1857,
              period='romantic', style='classical', qa='unchecked', instrument='piano', type='etude', licence='Public Domain')

ROWS = [
    dict(id='czerny-299-06', **CZERNY,
         title=dict(en='School of Velocity, Op. 299 No. 6', he='בית הספר למהירות, אופוס 299 מס׳ 6'),
         catalogue='Op. 299 No. 6', level=6,
         levelBasis='Czerny Op. 299 is the standard post-grade-5 velocity book (catalogue hint: level 6); no exam-board listing checked for this number',
         published=1833,
         publishedBasis='first edition (Nos. 1–30) "1833 or earlier", Paris: Schlesinger / Vienna: Diabelli (IMSLP work page, Die Schule der '
                        'Geläufigkeit, Op.299); the notes were read from B.F. Wood, Boston, Edition Wood no. 181 ([191-?])',
         sourceUrl='https://archive.org/details/schoolofvelocity1299czer',
         editionCheck='single-source-hand-checked',
         sourceEdition='B.F. Wood Music Co., Boston, Edition Wood no. 181 (Book I), plate B.F.W. 1302-22, ed. Hans Semper, n.d. [191-?] '
                       '(library card: 1910), archive.org item schoolofvelocity1299czer (Harold B. Lee Library, BYU), pp. 12–13 (pdf pages 16–17). '
                       'SINGLE-SOURCE, HAND-CHECKED. The first draft is a MuseScore.com score released CC0 (https://musescore.com/score/5982343, '
                       'PDMX path mxl/2/54/QmcyP6kLSZ8Ea5CLkziSCcgiaMxnEBcJVy2E84Q7C8ySCY.mxl; PDMX itself CC BY 4.0, Zenodo 15571083), '
                       'whose 32 bars carry no edition name; every bar was then compared with the scan: the right hand head by head against the '
                       'printed staff (the high-ledger bars 6-8, 12, 13, 16 and 32 against a labelled staff ruler at 1.1-1.2x zoom, since the '
                       'machine reading confuses neighbouring ledger notes there), every left-hand chord against the staff and its ledger '
                       'lines, and every printed accidental against an independent Audiveris reading of the same page (the accidental count '
                       'per bar agrees in 29 of 32 bars; bars 13 and 15, where the machine missed or invented one sign, were settled by eye, '
                       'and bar 31 differs). One correction: in bar 31 the scan prints a sharp before the first F (it holds for the second group) and a '
                       'natural before the F of the third group, which the draft lacked (F sharp in the first two groups, F natural after). '
                       'No second edition was compared. The 8va passages (bars 28-32) are written at sounding pitch; the left hand is in the '
                       'treble clef in bars 5-20 (display only). Fingering (Semper\'s), dynamics, slurs and the editor\'s pedal marks are not '
                       'carried over; the half note is marked 104 (Molto Allegro), tempo 208 is the quarter. Transcription: '
                       'scripts/omr/scan-checks/<id>.txt.',
         technique=['broken-chords', 'velocity'], family='arpeggios', part='figures', essential=False, timing='strict', tempo=208),
]
