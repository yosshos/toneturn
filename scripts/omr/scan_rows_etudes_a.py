"""Worker A of the 2026-12-18 étude fill (SPEC-ETUDES §3.3, §6): Finger work études (part 'fingers') of Czerny Op. 849, read by hand
from the Sibley Music Library scan of Universal Edition U.E. 143 (archive.org imslp-etudes-de-mcanisme-op849-czerny-carl) into
scripts/omr/scan-checks/<id>.txt (scantext.py format). Gathered by scan_rows_classical.py. The levels are hints from teaching order
(Nos. 1-2 are already level 4 in the library); no exam-board list was checked for these numbers."""

CZERNY = dict(composer=dict(en='Carl Czerny', he='קרל צ׳רני'), composerKey='Czerny', composerBorn=1791, composerDied=1857,
              period='romantic', style='classical', qa='unchecked', instrument='piano', type='etude', part='fingers', licence='Public Domain')

_BASIS = ('Op. 849 is Czerny\'s introduction to the School of Velocity Op. 299 (title page: "pour servir d\'introduction à '
          'l\'École de la vélocité"); catalogue hint: level {lv}, from the teaching order (Nos. 1-2 are level 4); '
          'no exam-board listing checked for this number')
_PUBLISHED = ('first publication date not checked (IMSLP unreachable); the print read is Universal Edition plate U.E. 143, '
              'undated (the firm was founded 1901), so it is a 20th-century print before 1930 by inference, not by '
              'a stated date; the year 1903 above is an estimate from the low plate number, not a printed date')
_URL = 'https://archive.org/details/imslp-etudes-de-mcanisme-op849-czerny-carl'
_EDITION = ('Universal Edition ("Universal-Edition Aktiengesellschaft, Wien – Leipzig"), "Nouvelle édition revue et '
            'soigneusement doigtée", plate U.E. 143, n.d. (the firm was founded 1901), printed by Breitkopf & Härtel, Leipzig; Sibley '
            'Music Library (Eastman School) scan, archive.org item imslp-etudes-de-mcanisme-op849-czerny-carl '
            '(SIBLEY1802.15917.224b), {pp}. SINGLE-SOURCE, HAND-CHECKED: no OMR draft; {how} No second edition was compared. '
            'Fingering, dynamics, slurs and staccato dots are not carried over. Transcription: scripts/omr/scan-checks/<id>.txt.')


def _row(no, level, pp, how, technique, family, timing, tempo):
    return dict(id=f'czerny-849-{no:02d}', **CZERNY,
                title=dict(en=f'30 Etudes de mécanisme, Op. 849 No. {no}', he=f'30 אטיודים של מכניקה, אופוס 849 מס׳ {no}'),
                catalogue=f'Op. 849 No. {no}', level=level, levelBasis=_BASIS.format(lv=level),
                published=1903, publishedBasis=_PUBLISHED, sourceUrl=_URL, editionCheck='single-source-hand-checked',
                sourceEdition=_EDITION.format(pp=pp, how=how), technique=technique, family=family, essential=False,
                timing=timing, tempo=tempo)


ROWS = [
    _row(4, 4, 'pp. 7-8',
         'The pages were deskewed and every notehead located by a staff-position helper, then each system was read against the '
         'printed staff and ledger lines at 2-5x zoom (every ledger-line note counted against its own ledger line, the whole and half '
         'notes, the sharps, flats and naturals read by eye). Every beat is a quarter note (stem up) that shares its head with the first '
         'of four beamed sixteenths; the shared note is written once, in the held voice, the other three sixteenths follow a sixteenth '
         'rest. Accidentals carry through the bar. Bar 24 is the exception (eight beamed sixteenths, an eighth, an eighth rest, a quarter '
         'rest). The mark is a quarter note = 144. Both repeats are kept (bars 1-8 and 9-24).',
         ['five-finger', 'held-notes', 'legato'], 'fingers', 'strict', 144),
]
