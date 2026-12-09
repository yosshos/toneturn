"""Classical shelf, single pieces read from public-domain scans by hand (2026-12-10): Clementi Op. 36 No. 2, I;
Schumann Op. 68 Nos. 1, 2, 8 and 16. Gathered by scan_rows_classical.py; the notes are in scripts/omr/scan-checks/<id>.txt.

Schumann is read from archive.org b26976821 (Schuberth [1867], Klauser), page images about 220 dpi; the IMSLP scan
(#51556, Breitkopf & Härtel 1887) was about 120 dpi, too coarse to read every pitch with confidence."""

CLEMENTI = dict(composer=dict(en='Muzio Clementi', he='מוציו קלמנטי'), composerKey='Clementi', composerBorn=1752, composerDied=1832,
                published=1797,
                publishedBasis='first edition 1797 (London), from memory, not checked; the notes were read from G. Schirmer, '
                               'New York, 1893, Sonatina Album (IMSLP #29868)',
                sourceUrl='https://imslp.org/wiki/Special:ImagefromIndex/29868',
                licence='Public Domain', editionCheck='single-source-hand-checked',
                period='classical', style='classical', timing='strict', qa='unchecked', type='piece', instrument='piano')

SCHUMANN = dict(composer=dict(en='Robert Schumann', he='רוברט שומאן'), composerKey='Schumann', composerBorn=1810, composerDied=1856,
                published=1848,
                publishedBasis='first edition 1848 (J. Schuberth & Co.), from the IMSLP work page / catalogue, not checked; the notes '
                               'were read from a J. Schuberth & Co., Leipzig, print, ed. with fingering by K. Klauser, undated '
                               '(library record: [1867]; the title-page prices are in Mark, so this printing is 1873 or later, '
                               'and before 1930), archive.org b26976821',
                sourceUrl='https://archive.org/details/b26976821',
                licence='Public Domain', editionCheck='single-source-hand-checked',
                period='romantic', style='classical', timing='strict', qa='unchecked', type='piece', instrument='piano')


def schumann_edition(no, page, extra=''):
    return (f'J. Schuberth & Co., Leipzig, undated (library record [1867]; title-page prices in Mark, so printed 1873 or '
            f'later), Erstes Album für die Jugend Op. 68, "progressiv geordnet", ed. with fingering by K. Klauser, '
            f'{no}, printed p. {page}; archive.org b26976821 (Gaylord Music Library, Washington University in St. Louis; '
            'Public Domain Mark). SINGLE-SOURCE, HAND-CHECKED: read from the archive.org page images (about 220 dpi) bar by bar by '
            'hand (no OMR draft), every doubtful head at high zoom against the staff and ledger lines, then compared with the scan '
            f'a second time; no second edition was compared. {extra}Dynamics, slurs and fingering not carried over. '
            'Transcription: scripts/omr/scan-checks/<id>.txt.')


S_BASIS = ('teaching practice (hint, from memory, unverified; catalogue row {row} of docs/CLASSICAL-CATALOGUE-2026-12-01.md)')

ROWS = [
    dict(id='schumann-68-01', **SCHUMANN, title=dict(en='Melody (Album for the Young, No. 1)', he='מנגינה (אלבום לנוער, מס׳ 1)'),
         catalogue='Op. 68 No. 1', level=2, levelBasis=S_BASIS.format(row=27),
         technique=['legato', 'voicing', 'independence'], essential=True,
         sourceEdition=schumann_edition('No. 1', 3,'20 bars; bars 1-4 carry a repeat sign in this print (played as printed); the left '
                                              'hand is in the treble clef throughout, as printed. ')),
    dict(id='schumann-68-02', **SCHUMANN, title=dict(en="Soldiers' March (Album for the Young, No. 2)", he='מארש חיילים (אלבום לנוער, מס׳ 2)'),
         catalogue='Op. 68 No. 2', level=2, levelBasis=S_BASIS.format(row=28),
         technique=['staccato', 'voicing'], essential=True,
         sourceEdition=schumann_edition('No. 2', 4,'31 bars as printed: this print writes the first eight bars out twice (bars 1-16, '
                                              'no repeat sign) and repeats bars 17-31; the second part is 15 bars (bars 17-23 make a '
                                              '7-bar phrase), as printed. ')),
    dict(id='schumann-68-08', **SCHUMANN, title=dict(en='The Wild Horseman (Album for the Young, No. 8)', he='הפרש הפראי (אלבום לנוער, מס׳ 8)'),
         catalogue='Op. 68 No. 8', level=3,
         levelBasis='ABRSM Grade 3 per docs/CLASSICAL-CATALOGUE-2026-12-01.md row 37 (hint)',
         technique=['staccato', 'independence', 'voicing'], essential=True,
         sourceEdition=schumann_edition('No. 11 in this print (Op. 68 No. 8)', 13,
                                        '26 bars and the upbeat as printed: bars 1-8 repeat (bar 8 is 5/8); the middle part '
                                        '(upbeat bar 9, bars 10-17) puts the tune in the left hand; the return (upbeat bar 18, '
                                        'bars 19-26) is written out and not repeated, as printed. ')),
    dict(id='schumann-68-16', **SCHUMANN, title=dict(en='First Loss (Album for the Young, No. 16)', he='האובדן הראשון (אלבום לנוער, מס׳ 16)'),
         catalogue='Op. 68 No. 16', level=4,
         levelBasis='grade 4 per docs/CLASSICAL-CATALOGUE-2026-12-01.md row 57 (marked there as from memory; hint)',
         technique=['legato', 'voicing', 'independence'], essential=True,
         sourceEdition=schumann_edition('No. 8 in this print (Op. 68 No. 16)', 10,
                                        '33 bars and the upbeat as printed: bars 9-16 write out the repeat of bars 1-8 with a '
                                        'second ending (bar 16 is 3/8); the second part (upbeat bar 17, bars 18-33) repeats, '
                                        'bar 33 is 3/8. Two places hard to read in the scan: the second accidental before the '
                                        'first left-hand chord of bar 30 (read as G sharp, B) and the top note of the last chord '
                                        'of bar 31 (read as G, making C sharp, E, G over A sharp). ')),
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
