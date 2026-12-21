"""Étude fill of 2026-12-21 (SPEC-ETUDES §6): Czerny Op. 740 "Die Kunst der Fingerfertigkeit" from the C. F. Peters edition (ed. Adolf
Ruthardt), IMSLP #253282 scan. First drafts: CC0 MuseScore transcriptions (PDMX, Zenodo 15571083); every bar was then read from the scan
(machine head reading of the staff positions as a second reading, every accidental, 8va line, tie, rest and chord stack by eye), the scan
reading the final word, into scripts/omr/scan-checks/<id>.txt (scantext.py format). Gathered by scan_rows_classical.py."""

CZERNY = dict(composer=dict(en='Carl Czerny', he='קרל צ׳רני'), composerKey='Czerny', composerBorn=1791, composerDied=1857,
              period='romantic', style='classical', qa='unchecked', instrument='piano', type='etude', licence='Public Domain',
              published=1844,
              sourceUrl='https://imslp.org/wiki/Special:ImagefromIndex/253282',
              editionCheck='single-source-hand-checked',
              levelBasis='SPEC-ETUDES §6 places Czerny Op. 740 at levels 7-8 and above; no exam-board listing checked for this number, so level 7 is a hint from the book\'s place in the teaching order')


def row(n, title_he, extra, tempo, checked, **kw):
    pages = {2: '8-10', 5: '19-21', 6: '22-25', 8: '29-32'}[n]
    return dict(
        id=f'czerny-740-{n:02d}', **CZERNY,
        title=dict(en=f'The Art of Finger Dexterity, Op. 740 No. {n}', he=f'אמנות זריזות האצבעות, אופוס 740 מס׳ {n}'),
        catalogue=f'Op. 740 No. {n}', level=7,
        publishedBasis='first edition 1844, Vienna: Mechetti (IMSLP work page, Die Kunst der Fingerfertigkeit, Op.740); composer died 1857. The notes were read '
                       'from C. F. Peters, Edition Peters Nr. 2412, plates 6967-6972, ed. Adolf Ruthardt. The scan prints no year; the plate numbers are the Leipzig '
                       'Peters series of the 1890s (the plate dating is outside knowledge, not printed on the scan), before 1929 either way',
        sourceEdition='C. F. Peters, Edition Peters Nr. 2412, plates 6967-6972, ed. Adolf Ruthardt (imprint Frankfurt / London / New York on the title page), IMSLP #253282 scan, '
                      f'pdf pages {pages} (public domain). SINGLE-SOURCE, HAND-CHECKED. The first draft is a MuseScore.com score released CC0 (PDMX, Zenodo 15571083, '
                      f'pick file c740-{n:02d}); every bar was then compared with the scan: heads against a machine reading of their staff positions and, where that '
                      f'cannot read (ledger lines, chord stacks), against a ruler laid on the staff at 330-1000 dpi; every printed accidental, 8va line, rest and tie by eye. '
                      f'{checked} No second edition was compared. Written at sounding pitch (8va regions as played); a note is placed on the staff it is drawn on '
                      f'(voices 1-2 upper, 3-5 lower; clef changes of the left hand are by bar, display only). Fingering, dynamics, slurs, staccato dots, arpeggio waves, '
                      f'pedal and the fermata are not carried over. Transcription: scripts/omr/scan-checks/<id>.txt.',
        timing='strict', tempo=tempo, essential=False, **kw)


ROWS = [
    row(5, '', '', 168,
        'Corrections to the draft: the time signature is common time (the scan prints no stroke; the mark is on the half note, so the feel is in two), and the last bars\' rests and '
        'timing were repaired (bar 57 had unfilled voices).',
        technique=['scales', 'velocity'], family='scales', part='fingers'),
    row(8, '', '', 176,
        'Corrections to the draft: bars 4 and 43 (sharp before the third note of the second left-hand group), bars 6 and 45 (three heads, no B), bars 14 and 53 (first chord), '
        'bar 16 (last chord three heads), bars 18 and 26 (whole-note chord), bar 23 (last note), bar 24 (left hand an octave lower), bars 37-39 (whole-bar rests), bar 57 (B sharp), '
        'bars 62-65 (the draft had a bar more).',
        technique=['broken-chords', 'velocity'], family='k-indep', part='figures'),
    row(6, '', '', 92,
        'Corrections to the draft: it had two bars (28, 29) the print does not have (72 print bars); the left hand beat 2 of bar 1 and bars 4, 7, 8, 9, 16, 25-27, 37, 42, 45, 50 and 72 (rest), '
        'the right hand beat 2 of bars 2, 10, 43 and 51, bars 28, 38, 62 and 64 (a note, an octave or a pair of heads), and bars 39-41 and 65-70 (restructured).',
        technique=['broken-chords', 'velocity'], family='arpeggios', part='figures'),
    row(2, '', '', 180,
        'The draft was checked against the scan (91 print bars; the dotted half note is marked 60, so tempo 180 is the quarter; the corrections made are not itemised). Bars 63-68: the inner four heads of beat 2 are drawn on the treble staff but sit in the left hand\'s rest (a right-hand chord of 17-18 semitones is not playable), so they are written into the left-hand voice, a display deviation. '
        'The two signs unclear on the scan were settled by the owner looking at it (2026-12-21): the bar 31 right-hand chord has D sharp, the bar 40 right-hand chord top head is E sharp.',
        technique=['broken-chords', 'velocity'], family='arpeggios', part='figures'),
]
