"""Classical shelf, first pieces (Level 0-1, 2026-12-09): Gurlitt Op. 117, Kohler Op. 190, Beyer Op. 101, read from
public-domain scans by hand (scripts/omr/scan-checks/<id>.txt). Gathered by scan_rows_classical.py.

The levels are hints from teaching practice (from memory, unverified). `essential` follows the Essential rows of
docs/CLASSICAL-CATALOGUE-2026-12-01.md (Gurlitt Op. 117 Nos. 1-6 and No. 15; Kohler Op. 190 early numbers and No. 27;
Beyer Op. 101 No. 39)."""

GURLITT = dict(composer=dict(en='Cornelius Gurlitt', he='קורנליוס גורליט'), composerKey='Gurlitt', composerBorn=1820, composerDied=1901,
               published=1881,
               publishedBasis='first publication 1881 (Augener, London; IMSLP work page); the notes were read from G. Schirmer, '
                              'New York, 1895 (IMSLP #400775)',
               sourceUrl='https://imslp.org/wiki/Special:ImagefromIndex/400775',
               licence='Public Domain', editionCheck='single-source-hand-checked',
               period='romantic', style='classical', timing='strict', qa='unchecked', type='piece', instrument='piano')


def gurlitt_edition(no, page, extra='', clefs='Both staves are in the treble clef as printed. '):
    return (f'G. Schirmer, New York, 1895, The First Lessons (Die Anfangs-Stunden) Op. 117, No. {no}, printed p. {page}, '
            'IMSLP #400775 scan (public domain). SINGLE-SOURCE, HAND-CHECKED: read from the scan bar by bar by hand (no OMR '
            'draft), each pitch confirmed against the printed five-finger fingering, then compared with the scan a second time; '
            'no second edition was compared (the only other pre-1930 print on IMSLP, Augener #675403/675404, holds No. 31 '
            f'only). {clefs}{extra}Dynamics, slurs and fingering not carried over. '
            'Transcription: scripts/omr/scan-checks/<id>.txt.')


G_LEVEL = 'teaching practice (hint, from memory, unverified): Gurlitt Op. 117 opens in five-finger position, before ABRSM grade 1'

KOHLER = dict(composer=dict(en='Louis Köhler', he='לואיס קלר'), composerKey='Köhler', composerBorn=1819, composerDied=1886,
              published=1880,
              publishedBasis='A. Gutheil, Moscow, plate A. 1714 G., n.d. (ca. 1880, IMSLP\'s date): the print the notes were read '
                             'from; the IMSLP work page gives the first publication as 1871 (Bartholf Senff), not checked here',
              sourceUrl='https://imslp.org/wiki/Special:ImagefromIndex/105780',
              licence='Public Domain', editionCheck='single-source-hand-checked',
              period='romantic', style='classical', timing='strict', qa='unchecked', type='piece', instrument='piano')


def kohler_edition(no, page, extra=''):
    return (f'A. Gutheil, Moscow, plate A. 1714 G., n.d. [ca. 1880], Die allerleichtesten Übungsstücke Op. 190, No. {no}, '
            f'printed p. {page}, IMSLP #105780 scan (public domain; Russian State Library). SINGLE-SOURCE, HAND-CHECKED: read '
            'from the scan bar by bar by hand (no OMR draft), each pitch checked against the printed fingering, then compared '
            f'with the scan a second time at a higher zoom; no second edition was compared. {extra}Dynamics, slurs, accents and '
            'fingering not carried over. Transcription: scripts/omr/scan-checks/<id>.txt.')


K_LEVEL = 'teaching practice (hint, from memory, unverified): the first numbers of Köhler Op. 190 are five-finger pieces in octaves, before ABRSM grade 1'

BEYER = dict(composer=dict(en='Ferdinand Beyer', he='פרדיננד באייר'), composerKey='Beyer', composerBorn=1803, composerDied=1863,
             published=1895,
             publishedBasis='Edition Peters No. 2721, plate 8033, n.d. [1895, IMSLP\'s date], revised by Adolf Ruthardt: the print the '
                            'notes were read from; the IMSLP work page gives the first publication as 1850 (Schott), not checked here',
             sourceUrl='https://imslp.org/wiki/Special:ImagefromIndex/81208',
             licence='Public Domain', editionCheck='single-source-hand-checked',
             period='romantic', style='classical', timing='strict', qa='unchecked', type='piece', instrument='piano')


def beyer_edition(no, extra=''):
    return (f'Edition Peters No. 2721, plate 8033, n.d. [1895], rev. Adolf Ruthardt, Vorschule im Klavierspiel Op. 101, No. {no}, '
            'printed p. 33, IMSLP #81208 scan (public domain). SINGLE-SOURCE, HAND-CHECKED: read from the scan bar by bar by hand '
            '(no OMR draft), each pitch checked on the lines and ledger lines against the printed fingering and the harmony, then '
            'compared with the scan a second time at a higher zoom; no second edition was compared. Ruthardt\'s revision may differ '
            'from Beyer\'s 1850 Schott text in detail (not checked). Both staves are in the treble clef as printed, no key '
            f'signature. {extra}Dynamics, slurs and fingering not carried over. Transcription: scripts/omr/scan-checks/<id>.txt.')


B_LEVEL = 'teaching practice (hint, from memory, unverified): Beyer Op. 101 Nos. 20-40 are the method\'s first two-hand solo pieces, before ABRSM grade 1'

ROWS = [
    dict(id='kohler-190-02', **KOHLER, title=dict(en='Easiest Practice Pieces, No. 2', he='קטעי התרגול הקלים ביותר, מס׳ 2'),
         catalogue='Op. 190 No. 2', level=0, levelBasis=K_LEVEL, technique=['five-finger', 'legato'], essential=True,
         sourceEdition=kohler_edition(2, 3, '8 bars, both staves in the treble clef as printed, the hands in octaves. ')),
    dict(id='kohler-190-03', **KOHLER, title=dict(en='Easiest Practice Pieces, No. 3', he='קטעי התרגול הקלים ביותר, מס׳ 3'),
         catalogue='Op. 190 No. 3', level=0, levelBasis=K_LEVEL, technique=['five-finger', 'legato'], essential=True,
         sourceEdition=kohler_edition(3, 3, '8 bars in 3/4, both staves in the treble clef as printed, the hands in octaves. ')),
    dict(id='kohler-190-04', **KOHLER, title=dict(en='Easiest Practice Pieces, No. 4', he='קטעי התרגול הקלים ביותר, מס׳ 4'),
         catalogue='Op. 190 No. 4', level=0, levelBasis=K_LEVEL, technique=['five-finger', 'legato'], essential=True,
         sourceEdition=kohler_edition(4, 3, '8 bars, both staves in the treble clef as printed, the hands in octaves. ')),
    dict(id='kohler-190-27', **KOHLER, title=dict(en='Melody in F (No. 27)', he='מנגינה בפה מז׳ור (מס׳ 27)'),
         catalogue='Op. 190 No. 27', level=1,
         levelBasis='teaching practice (hint): ABRSM Piano 2025-2026 Grade 1 List A lists Köhler Op. 190 No. 27 (catalogue row 16, checked 2026-12-01)',
         technique=['legato', 'broken-chords', 'voicing'], essential=True,
         sourceEdition=kohler_edition(27, 9, '32 bars; the left hand\'s broken chords were read on the lines and ledger lines at '
                                             'high zoom and checked against the fingering and the harmony. ')),
    dict(id='gurlitt-117-01', **GURLITT, title=dict(en='The First Lessons, No. 1', he='שיעורים ראשונים, מס׳ 1'),
         catalogue='Op. 117 No. 1', level=0, levelBasis=G_LEVEL, technique=['five-finger', 'legato', 'held-notes'], essential=True,
         sourceEdition=gurlitt_edition(1, 1, '16 bars. ')),
    dict(id='gurlitt-117-02', **GURLITT, title=dict(en='The First Lessons, No. 2', he='שיעורים ראשונים, מס׳ 2'),
         catalogue='Op. 117 No. 2', level=0, levelBasis=G_LEVEL, technique=['five-finger', 'independence'], essential=True,
         sourceEdition=gurlitt_edition(2, 1, '12 bars, both halves repeated as printed. ')),
    dict(id='gurlitt-117-03', **GURLITT, title=dict(en='The First Lessons, No. 3', he='שיעורים ראשונים, מס׳ 3'),
         catalogue='Op. 117 No. 3', level=0, levelBasis=G_LEVEL, technique=['five-finger', 'held-notes', 'independence'], essential=True,
         sourceEdition=gurlitt_edition(3, 2, '25 bars. ')),
    dict(id='gurlitt-117-04', **GURLITT, title=dict(en='The First Lessons, No. 4', he='שיעורים ראשונים, מס׳ 4'),
         catalogue='Op. 117 No. 4', level=0, levelBasis=G_LEVEL, technique=['five-finger', 'independence'], essential=True,
         sourceEdition=gurlitt_edition(4, 2, 'The repeat with first and second endings is written out in playing order '
                                             '(bars 1-8 with the first ending, bars 9-15 = bars 1-7, bars 16-17 = the second ending). ')),
    dict(id='gurlitt-117-05', **GURLITT, title=dict(en='The First Lessons, No. 5', he='שיעורים ראשונים, מס׳ 5'),
         catalogue='Op. 117 No. 5', level=0, levelBasis=G_LEVEL, technique=['five-finger', 'broken-chords'], essential=True,
         sourceEdition=gurlitt_edition(5, 3, '16 bars. ')),
    dict(id='gurlitt-117-06', **GURLITT, title=dict(en='The First Lessons, No. 6', he='שיעורים ראשונים, מס׳ 6'),
         catalogue='Op. 117 No. 6', level=0, levelBasis=G_LEVEL, technique=['five-finger', 'broken-chords', 'legato'], essential=True,
         sourceEdition=gurlitt_edition(6, 3, '24 bars, repeats as printed (bars 1-8, bars 9-24). ')),
    dict(id='gurlitt-117-15', **GURLITT, title=dict(en='The Chase (The First Lessons, No. 15)', he='המרדף (שיעורים ראשונים, מס׳ 15)'),
         catalogue='Op. 117 No. 15', level=1,
         levelBasis='teaching practice (hint): ABRSM Piano 2025-2026 Grade 1 List A lists Gurlitt Op. 117 No. 15 (catalogue row 17, checked 2026-12-01)',
         technique=['staccato', 'leaps', 'held-notes'], essential=True,
         sourceEdition=gurlitt_edition(15, 8, clefs='Treble and bass clef as printed. ', extra='Pickup and 32 bars; the chords were read on their ledger lines '
                                              'and confirmed with the printed fingering. ')),
    dict(id='beyer-101-38', **BEYER, title=dict(en='Children\'s Song (Preparatory School, No. 38)', he='שיר ילדים (בית הספר המכין, מס׳ 38)'),
         catalogue='Op. 101 No. 38', level=0, levelBasis=B_LEVEL, technique=['five-finger', 'independence'], essential=False,
         sourceEdition=beyer_edition(38, '"Kinderlied" on the song "A, a, a, der Winter, der ist da", marked non legato; 12 bars. ')),
    dict(id='beyer-101-39', **BEYER, title=dict(en='Melody in G (No. 39)', he='מנגינה בסול מז׳ור (מס׳ 39)'),
         catalogue='Op. 101 No. 39', level=1,
         levelBasis='teaching practice (hint): ABRSM Piano 2025-2026 Grade 1 lists Beyer Op. 101 No. 39 (catalogue row 18, retailer listing, checked 2026-12-01)',
         technique=['legato', 'independence', 'broken-chords'], essential=True,
         sourceEdition=beyer_edition(39, 'Untitled in this print (the title "Melody in G" is ours, after the music); 16 bars. ')),
    dict(id='beyer-101-40', **BEYER, title=dict(en='Preparatory School, No. 40', he='בית הספר המכין, מס׳ 40'),
         catalogue='Op. 101 No. 40', level=0, levelBasis=B_LEVEL, technique=['legato', 'independence'], essential=False,
         sourceEdition=beyer_edition(40, 'Untitled; 16 bars, bars 9-16 repeated as printed. ')),
]
