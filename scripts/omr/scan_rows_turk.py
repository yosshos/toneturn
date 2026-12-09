"""Classical shelf, first pieces (Level 0, 2026-12-10): Türk, Sechzig Handstücke für angehende Klavierspieler, Part 1,
Nos. 1-3, read from the 1797 print by hand (scripts/omr/scan-checks/<id>.txt). Gathered by scan_rows_classical.py.
Essential: the catalogue's Türk row ("2-3 of the easiest nos.", docs/CLASSICAL-CATALOGUE-2026-12-01.md row 2)."""

TURK = dict(composer=dict(en='Daniel Gottlob Türk', he='דניאל גוטלוב טירק'), composerKey='Türk', composerBorn=1750, composerDied=1813,
            published=1797,
            publishedBasis='Sechzig Handstücke für angehende Klavierspieler, Erster Theil, Zweyte Auflage (Leipzig und Halle, auf '
                           'Kosten des Verfassers, 1797; the date is on the title page): the print the notes were read from',
            sourceUrl='https://imslp.org/wiki/Special:ImagefromIndex/299257',
            licence='Public Domain', editionCheck='single-source-hand-checked',
            period='classical', style='classical', timing='strict', qa='unchecked', type='piece', instrument='piano',
            level=0, essential=True,
            levelBasis='teaching practice (hint, from memory, unverified): the first numbers of Part 1 are eight-bar two-voice '
                       'pieces in one five-finger position, before ABRSM grade 1')


def turk_edition(no, extra=''):
    return (f'Sechzig Handstücke für angehende Klavierspieler, Erster Theil, Zweyte Auflage (Leipzig und Halle, 1797), No. {no}, '
            'printed p. 1, IMSLP #299257 scan (public domain). SINGLE-SOURCE, HAND-CHECKED: read from the scan bar by bar by hand '
            '(no OMR draft), every pitch placed on the staff lines and ledger lines at high zoom and checked against the printed '
            f'fingering and the harmony, then read a second time; no second edition was compared. {extra}Dynamics, slurs, '
            'staccato strokes and fingering not carried over. Transcription: scripts/omr/scan-checks/<id>.txt.')


ROWS = [
    dict(id='turk-handstucke-01', **TURK, title=dict(en='Every Beginning Is Hard', he='כל ההתחלות קשות'),
         catalogue='Handstücke Part 1 No. 1', technique=['five-finger', 'held-notes'],
         sourceEdition=turk_edition(1, 'Title "Aller Anfang ist schwer", Allegro, più tosto Presto; 8 bars. ')),
    dict(id='turk-handstucke-02', **TURK, title=dict(en='The Quarter Rest', he='הפסק בן הרבע'),
         catalogue='Handstücke Part 1 No. 2', technique=['five-finger', 'independence'],
         sourceEdition=turk_edition(2, 'Title "Die Viertelpause", Adagio mesto, A minor; 8 bars; the low A1 in the last bar as '
                                       'printed (Türk\'s footnote allows the A above on a keyboard without it). ')),
    dict(id='turk-handstucke-03', **TURK, title=dict(en='The Merry Boy', he='הנער העליז'),
         catalogue='Handstücke Part 1 No. 3', technique=['five-finger', 'staccato'],
         sourceEdition=turk_edition(3, 'Title "Der muntere Knabe", Allegretto; 8 bars. ')),
]
