"""Worker C of the étude fill (2026-12-18, SPEC-ETUDES §3.3 / §6): Level 7 études, three for each part, read by hand from
public-domain scans into scripts/omr/scan-checks/<id>.txt (scantext.py format). Gathered by scan_rows_classical.py."""

CZERNY = dict(composer=dict(en='Carl Czerny', he='קרל צ׳רני'), composerKey='Czerny', composerBorn=1791, composerDied=1857,
              period='romantic', style='classical', qa='unchecked', instrument='piano', type='etude', licence='Public Domain')

OP849 = dict(
    published=1856,
    publishedBasis='first edition 1856, Paris: Leduc (the project catalogue SPEC-ETUDES §6, from the IMSLP work page for Op.849; the '
                   'IMSLP page itself could not be re-opened this session); the print read is Universal Edition plate U.E. 143, undated '
                   '(the firm was founded 1901), a 20th-century print before 1930 by inference, not by a stated date',
    sourceUrl='https://archive.org/details/imslp-etudes-de-mcanisme-op849-czerny-carl',
    editionCheck='single-source-hand-checked')


def op849_edition(pages, extra):
    return ('Universal Edition ("Universal-Edition Aktiengesellschaft, Wien – Leipzig"), "Nouvelle édition revue et soigneusement '
            'doigtée", plate U.E. 143, n.d. (the firm was founded 1901), printed by Breitkopf & Härtel, Leipzig; Sibley Music Library '
            '(Eastman School) scan, archive.org item imslp-etudes-de-mcanisme-op849-czerny-carl (SIBLEY1802.15917.224b), '
            f'{pages}. SINGLE-SOURCE, HAND-CHECKED: no OMR draft; the page was deskewed, the staves, barlines and filled noteheads '
            'located by a staff-position helper, and every system then read against the scan at high zoom (accidentals, stems, '
            'beams and rests by eye); each bar was checked for its length. No second edition was compared. ' + extra +
            ' Fingering, dynamics, slurs and staccato dots are not carried over. Transcription: scripts/omr/scan-checks/<id>.txt.')


ROWS = [
    dict(id='czerny-849-29', **CZERNY, **OP849,
         title=dict(en='30 Etudes de mécanisme, Op. 849 No. 29', he='30 אטיודים של מכניקה, אופוס 849 מס׳ 29'),
         catalogue='Op. 849 No. 29', level=7,
         levelBasis='hint from the book\'s order: Op. 849 runs from level 4 (No. 1) to its last numbers, which are the hardest; No. 29 '
                    '(fast single-line sixteenths passing between the hands, chromatic runs, a four-octave line) is placed at level 7; '
                    'no exam-board listing checked for this number',
         sourceEdition=op849_edition('printed p. 53',
                                     'Both hands play single-line sixteenths, one hand at a time, the line passing between them; the '
                                     'left hand is written on the lower staff in bars 9, 11, 15 and 16 (in bar 15 its beamed G3 B3 D4 F4 '
                                     'is partly drawn on the treble staff). Rests the print leaves out for the silent hand are filled '
                                     'in. Form 1-8 repeated, 9-16 repeated, as printed. Tempo: half note = 100 as printed (written '
                                     'here as quarter = 200).'),
         technique=['velocity', 'scales'], family='fingers', part='fingers', essential=False, timing='strict', tempo=200),
    dict(id='czerny-849-30', **CZERNY, **OP849,
         title=dict(en='30 Etudes de mécanisme, Op. 849 No. 30', he='30 אטיודים של מכניקה, אופוס 849 מס׳ 30'),
         catalogue='Op. 849 No. 30', level=7,
         levelBasis='hint from the book\'s order: Op. 849 runs from level 4 (No. 1) to its last numbers, which are the hardest; No. 30, '
                    'the last study (both hands in parallel sixteenth scales and broken figures at "Molto vivace", up to four octaves '
                    'apart), is placed at level 7; no exam-board listing checked for this number',
         sourceEdition=op849_edition('printed pp. 54-55',
                                     'Both hands play sixteenth-note scales and turns in parallel, mostly an octave or a tenth apart; '
                                     'the left hand sits on the treble staff in bars 3-8 and 19-22 (courtesy clefs), and plays short '
                                     'chords on the beat in bars 7-8 and 23-24. The right hand is under an 8va sign in bars 5-8 and '
                                     '21-24 (written here at sounding pitch, one octave above the print); the left hand is not. Bar 24 '
                                     'ends the piece with the closing chords. Form 1-8 repeated, 9-24 repeated, as printed. Tempo: '
                                     'half note = 80 as printed (written here as quarter = 160).'),
         technique=['velocity', 'scales'], family='fingers', part='fingers', essential=False, timing='strict', tempo=160),
]
