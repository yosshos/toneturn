"""Worker B of the 2026-12-18 étude fill (SPEC-ETUDES §3.3, §6): Chords & hands études (part 'figures') for Levels 5 and 6, read by
hand from public-domain scans into scripts/omr/scan-checks/<id>.txt (scantext.py format). Gathered by scan_rows_classical.py.

Sources (all already downloaded, read-only): the Sibley Music Library scan of Universal Edition U.E. 143 (Czerny Op. 849, archive.org
imslp-etudes-de-mcanisme-op849-czerny-carl) and G. Schirmer's Library of Musical Classics vol. 178 (Heller Op. 47, archive.org
hellertwentyfive00unse, dated 1910). No exam-board list was checked for these numbers, so the levels are hints from difficulty and
teaching order (Heller Op. 47 No. 15 is ABRSM grade 5; Czerny Op. 849 is the step before the School of Velocity Op. 299)."""

HELLER = dict(composer=dict(en='Stephen Heller', he='סטיבן הלר'), composerKey='Heller', composerBorn=1813, composerDied=1888,
              period='romantic', style='classical', qa='unchecked', instrument='piano', type='etude', part='figures', licence='Public Domain')

CZERNY = dict(composer=dict(en='Carl Czerny', he='קרל צ׳רני'), composerKey='Czerny', composerBorn=1791, composerDied=1857,
              period='romantic', style='classical', qa='unchecked', instrument='piano', type='etude', part='figures', licence='Public Domain')

C849_BASIS = ('Op. 849 is Czerny\'s introduction to the School of Velocity Op. 299 (title page: "pour servir d\'introduction à '
              'l\'École de la vélocité"); no exam-board listing checked for this number, so the level is a hint from difficulty and '
              'teaching order (the later numbers of the book are the harder ones)')
C849_PUB = ('first publication date not checked (IMSLP unreachable); the print read is Universal Edition plate U.E. 143, '
            'undated (the firm was founded 1901), so it is a 20th-century print before 1930 by inference, not by '
            'a stated date; the year 1903 above is an estimate from the low plate number, not a printed date')
C849_URL = 'https://archive.org/details/imslp-etudes-de-mcanisme-op849-czerny-carl'

def c849_edition(pages, text):
    return ('Universal Edition ("Universal-Edition Aktiengesellschaft, Wien – Leipzig"), "Nouvelle édition revue et soigneusement '
            'doigtée", plate U.E. 143, n.d. (the firm was founded 1901), printed by Breitkopf & Härtel, Leipzig; Sibley Music '
            'Library (Eastman School) scan, archive.org item imslp-etudes-de-mcanisme-op849-czerny-carl (SIBLEY1802.15917.224b), '
            f'{pages}. SINGLE-SOURCE, HAND-CHECKED: no OMR draft; the pages were deskewed and every notehead located by a '
            'distance-transform helper that named each head against the local staff lines (chords, hollow heads, accidentals, rests '
            'and ledger notes read by eye at 3-8x zoom). ' + text + ' No second edition was compared. Fingering, dynamics, '
            'slurs, staccato dots and the pedal-free phrase marks are not carried over. Transcription: scripts/omr/scan-checks/<id>.txt.')

ROWS = [
    dict(id='czerny-849-20', **CZERNY,
         title=dict(en='30 Etudes de mécanisme, Op. 849 No. 20', he='30 אטיודים של מכניקה, אופוס 849 מס׳ 20'),
         catalogue='Op. 849 No. 20', level=6, levelBasis=C849_BASIS,
         published=1903, publishedBasis=C849_PUB, sourceUrl=C849_URL, editionCheck='single-source-hand-checked',
         sourceEdition=c849_edition('printed pp. 36–37',
             'Second pass, every bar, both hands: each system re-located and compared head by head, then the accidentals (a '
             'natural, flat or sharp before nearly every neighbour-note figure) and every left-hand chord re-read at 8x zoom. The right '
             'hand plays sixteenth triplets printed without their 3 (written as such); the 8va passages are written at sounding pitch '
             '(bars 4 (last two groups)–7, 14 (from the third group) to 22); accidentals carry to the end of their bar, and a printed '
             'natural that repeats the key signature or the bar before is kept. Both repeats are kept. Dotted-quarter notes that share '
             'a head with the first eighth of a left-hand arpeggio (bars 21–23) are written once, in the held voice.'),
         technique=['independence', 'staccato', 'velocity'], family='k-indep', essential=False, timing='strict', tempo=90,
         tempoMark='Allegro piacevole (dotted quarter = 60 = quarter 90)'),
]

HELLER_URL = 'https://archive.org/details/hellertwentyfive00unse'
HELLER_PUB = ('first edition Berlin: Schlesinger, plate S.3535, n.d. [1849] (IMSLP); notes read from G. Schirmer, Library of Musical '
              'Classics vol. 178 (plates 11799/11800, c. 1910), archive.org hellertwentyfive00unse, a pre-1929 print')


def heller_edition(pages, text):
    return ('G. Schirmer, New York, "Library of Musical Classics" vol. 178, Heller "Twenty-five Studies for rhythm and expression" '
            'Op. 47 (plates 11799 / 11800, c. 1910); archive.org item hellertwentyfive00unse (Public Domain Mark), '
            f'{pages}; the scan carries pencil marks (removed by a colour filter before reading). SINGLE-SOURCE, HAND-CHECKED: no OMR draft; '
            'every notehead located by a distance-transform helper that named it against the local staff lines, then checked by eye '
            'at 2-8x zoom (chords, accidentals, rests and clef changes). ' + text + ' No second edition was compared. Fingering, '
            'dynamics, slurs, staccato dots and pedal marks are not carried over. Transcription: scripts/omr/scan-checks/<id>.txt.')


ROWS += [
    dict(id='heller-47-02', **HELLER,
         title=dict(en='25 Studies, Op. 47 No. 2', he='25 אטיודים, אופוס 47 מס׳ 2'),
         catalogue='Op. 47 No. 2', level=5,
         levelBasis=('no exam-board listing checked for this number (only Op. 47 No. 15, ABRSM grade 5, was found); the level is a hint '
                     'from difficulty and teaching order: a lyrical melody over a left-hand broken-chord accompaniment of six '
                     'sixteenths a bar, with a few right-hand sixteenth runs and a left-hand treble-clef passage'),
         published=1849, publishedBasis=HELLER_PUB, sourceUrl=HELLER_URL, editionCheck='single-source-hand-checked',
         sourceEdition=heller_edition('printed pp. 4-5 (scan pages 10-11)',
             'Second pass: the left hand and right hand of every system were compared with the detected head positions; the dot '
             'after the first left-hand note of each bar is read as a printing mark, not a rhythm (six equal beamed sixteenths = 3/8). '
             'The three-note chord of bar 70 and the grace note of bar 67 were read at 5x zoom.'),
         technique=['broken-chords', 'legato', 'voicing'], family='accomp', essential=False, timing='strict', tempo=84,
         tempoMark='Andante (dotted quarter = 56 = quarter 84)'),
]


ROWS += [
    dict(id='czerny-849-13', **CZERNY,
         title=dict(en='30 Etudes de mécanisme, Op. 849 No. 13', he='30 אטיודים של מכניקה, אופוס 849 מס׳ 13'),
         catalogue='Op. 849 No. 13', level=5,
         levelBasis=C849_BASIS + '; this one repeats a single neighbour-note figure in the right hand over staccato left-hand eighths (the hands never exchange roles), fast (Molto vivace e leggiero, dotted quarter = 100) but with the same figure for 44 of its 48 bars, so it is placed at level 5, one step under No. 20 (level 6) and above Nos. 1-2 (level 4)',
         published=1903, publishedBasis=C849_PUB, sourceUrl=C849_URL, editionCheck='single-source-hand-checked',
         sourceEdition=c849_edition('printed pp. 22–23',
             'Second pass: every bar of both hands re-compared system by system against the detected head positions and the '
             'accidentals (a natural before nearly every neighbour note of the right-hand figure, flats restored after them) '
             're-read at 3-8x zoom; the closing four bars (bar 46 diminished-seventh chords, the cross-staff arpeggio and the left-hand '
             'octave of bar 48) at 3-5x. Bars 1-16 repeat. The left-hand clef changes inside bar 11 (written from bar 11, display only); '
             'the last three notes of the right-hand arpeggio in bar 48 are printed on the bass staff and are written in the upper voice at '
             'sounding pitch.'),
         technique=['independence', 'staccato', 'velocity'], family='k-indep', essential=False, timing='strict', tempo=150,
         tempoMark='Molto vivace e leggiero (dotted quarter = 100 = quarter 150)'),
]
