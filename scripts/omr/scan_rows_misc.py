"""Classical shelf, single pieces read from public-domain scans by hand (2026-12-10): Clementi Op. 36 No. 2, I.
Gathered by scan_rows_classical.py; the notes are in scripts/omr/scan-checks/<id>.txt.

Schumann Op. 68 Nos. 1, 2, 8, 10 and 16 were tried and left out: the only scan that could be downloaded
(IMSLP #51556, Breitkopf & Härtel 1887) is about 120 dpi, too coarse to read every pitch with confidence."""

CLEMENTI = dict(composer=dict(en='Muzio Clementi', he='מוציו קלמנטי'), composerKey='Clementi', composerBorn=1752, composerDied=1832,
                published=1797,
                publishedBasis='Op. 36 first published 1797 in London (from memory, as for Op. 36 No. 1 in the Mutopia manifest; not '
                               'checked against the first edition); the notes were read from G. Schirmer, New York, 1893, '
                               'Sonatina Album (IMSLP #29868)',
                sourceUrl='https://imslp.org/wiki/Special:ImagefromIndex/29868',
                licence='Public Domain', editionCheck='single-source-hand-checked',
                period='classical', style='classical', timing='strict', qa='unchecked', type='piece', instrument='piano')

ROWS = [
    dict(id='clementi-36-2-i', **CLEMENTI, title=dict(en='Sonatina in G, 1st movement (Allegretto)', he='סונטינה בסול מז׳ור, פרק ראשון (אלגרטו)'),
         catalogue='Op. 36 No. 2', level=3,
         levelBasis='teaching practice (hint, from memory, unverified): Op. 36 No. 2 follows No. 1 (Level 3 in this library); '
                    'no exam list checked',
         technique=['scales', 'broken-chords', 'staccato'], essential=False,
         sourceEdition=('G. Schirmer, New York, 1893, Sonatina Album, Clementi Op. 36 No. 2, I. Allegretto, printed pp. 6-7, '
                        'IMSLP #29868 scan (public domain). SINGLE-SOURCE, HAND-CHECKED: read from the scan bar by bar by hand '
                        '(no OMR draft), at high zoom with the note heads measured against the staff lines, then compared with '
                        'the scan a second time; no second edition was compared. 53 bars and the upbeat, both halves repeated as '
                        'printed (bar 22 is 3/8 and completes the upbeat; the second half opens on a 1/8 upbeat and ends on a '
                        '1/4 bar, as printed). Dynamics, slurs and fingering not carried over. '
                        'Transcription: scripts/omr/scan-checks/<id>.txt.')),
]
