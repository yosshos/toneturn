"""The classical shelf's études for Levels 4-7 (2026-12-09), read by hand from public-domain scans into
scripts/omr/scan-checks/<id>.txt (scantext.py format). Gathered by scan_rows_classical.py.

Source note: IMSLP downloads now sit behind a CAPTCHA bot check (not bypassed), so the scans come from archive.org items:
pre-1930 prints (Schirmer 1910, Wood [191-?], and the Sibley Music Library scan of Universal Edition U.E. 143, undated,
for Op. 849, whose archive.org item carries no date or licence field; pre-1930 by inference from the firm's founding in 1901)."""

HELLER = dict(composer=dict(en='Stephen Heller', he='סטיבן הלר'), composerKey='Heller', composerBorn=1813, composerDied=1888,
              period='romantic', style='classical', qa='unchecked', instrument='piano', type='etude', licence='Public Domain')

CZERNY = dict(composer=dict(en='Carl Czerny', he='קרל צ׳רני'), composerKey='Czerny', composerBorn=1791, composerDied=1857,
              period='romantic', style='classical', qa='unchecked', instrument='piano', type='etude', licence='Public Domain')

ROWS = [
    dict(id='heller-47-15', **HELLER,
         title=dict(en='Study in E minor, Op. 47 No. 15', he='אטיוד במי מינור, אופוס 47 מס׳ 15'),
         catalogue='Op. 47 No. 15', level=5,
         levelBasis='ABRSM Piano 2025–2026 grade 5 (docs/CLASSICAL-CATALOGUE-2026-12-01.md, checked there); app level ≈ the grade',
         published=1849,
         publishedBasis='first edition Berlin: Schlesinger, plate S.3535, n.d. [1849] (IMSLP work page, 25 Etudes, Op.47); the notes '
                        'were read from G. Schirmer, New York, Library of Musical Classics vol. 178 (c. 1910)',
         sourceUrl='https://archive.org/details/hellertwentyfive00unse',
         editionCheck='single-source-hand-checked',
         sourceEdition='G. Schirmer, New York / Boston Music Co., Schirmer\'s Library of Musical Classics vol. 178 (vols. 1123–1124), '
                       'Heller Op. 47, Twenty-five Studies, plates 11799 / 11800, archive.org item hellertwentyfive00unse '
                       '(dated 1910, Public Domain Mark 1.0), printed p. 21. SINGLE-SOURCE, HAND-CHECKED: no OMR draft; every '
                       'notehead was located on the scan at high zoom (a staff-position helper named each filled head, hollow '
                       'heads and accidentals read by eye) and every bar was checked a second time against the scan, with the '
                       'harmony of each beat as a cross-check; no second edition was compared. Where an accented lower-voice '
                       'note shares its head with the first note of a triplet (bars 18, 26–28) it is written once, held for the '
                       'printed quarter (bar 18: the half E4 held until its re-strike on beat 2); the right hand\'s half E3 in bar 28 is held until its own re-strike on beat 4. The '
                       'triplets marked m.d. on the lower staff (bar 28) are written in the right hand. Fingering, dynamics, '
                       'slurs and accents not carried over. Transcription: scripts/omr/scan-checks/<id>.txt.',
         technique=['broken-chords', 'voicing', 'legato'], family='arpeggios', essential=False, timing='flexible', tempo=72),
    dict(id='czerny-299-01', **CZERNY,
         title=dict(en='School of Velocity, Op. 299 No. 1', he='בית הספר למהירות, אופוס 299 מס׳ 1'),
         catalogue='Op. 299 No. 1', level=6,
         levelBasis='Czerny Op. 299 is the standard post-grade-5 velocity book (catalogue hint: level 6); no exam-board listing checked for this number',
         published=1833,
         publishedBasis='first edition (Nos. 1–30) "1833 or earlier", Paris: Schlesinger / Vienna: Diabelli (IMSLP work page, Die Schule der '
                        'Geläufigkeit, Op.299); the notes were read from B.F. Wood, Boston, Edition Wood no. 181 ([191-?])',
         sourceUrl='https://archive.org/details/schoolofvelocity1299czer',
         editionCheck='single-source-hand-checked',
         sourceEdition='B.F. Wood Music Co., Boston, Edition Wood no. 181 (Book I), plate B.F.W. 1302-22, ed. Hans Semper, n.d. [191-?] '
                       '(library card: 1910), archive.org item schoolofvelocity1299czer (Harold B. Lee Library, BYU), pp. 4–5. '
                       'SINGLE-SOURCE, HAND-CHECKED: no OMR draft; every notehead was located on the scan at high zoom (a staff-position '
                       'helper named the filled heads, ledger lines counted by eye for the high passages, whole-note chords read by eye) and '
                       'each bar was checked for 16 sixteenths and against its left-hand harmony; no second edition was compared. The 8va '
                       'passages are written at sounding pitch. Held left-hand chords are tied where the chord repeats; at a chord change only '
                       'the common bass note is tied. Fingering (Semper\'s), dynamics, slurs and the pedal marks the editor added are not '
                       'carried over. Transcription: scripts/omr/scan-checks/<id>.txt.',
         technique=['scales', 'legato'], family='scales', essential=False, timing='strict', tempo=216),
    dict(id='czerny-299-02', **CZERNY,
         title=dict(en='School of Velocity, Op. 299 No. 2', he='בית הספר למהירות, אופוס 299 מס׳ 2'),
         catalogue='Op. 299 No. 2', level=6,
         levelBasis='Czerny Op. 299 is the standard post-grade-5 velocity book (catalogue hint: level 6); no exam-board listing checked for this number',
         published=1833,
         publishedBasis='first edition (Nos. 1–30) "1833 or earlier", Paris: Schlesinger / Vienna: Diabelli (IMSLP work page, Die Schule der '
                        'Geläufigkeit, Op.299); the notes were read from B.F. Wood, Boston, Edition Wood no. 181 ([191-?])',
         sourceUrl='https://archive.org/details/schoolofvelocity1299czer',
         editionCheck='single-source-hand-checked',
         sourceEdition='B.F. Wood Music Co., Boston, Edition Wood no. 181 (Book I), plate B.F.W. 1302-22, ed. Hans Semper, n.d. [191-?] '
                       '(library card: 1910), archive.org item schoolofvelocity1299czer (Harold B. Lee Library, BYU), pp. 5–6. '
                       'SINGLE-SOURCE, HAND-CHECKED: no OMR draft; every notehead was located on the scan at high zoom (a staff-position '
                       'helper named the filled heads, chords, hollow heads and ledger notes read by eye) and each bar was checked for its '
                       'length and against its harmony; no second edition was compared. The 8va passages are written at sounding pitch; '
                       'the grace note before bar 9 is kept. Fingering (Semper\'s), dynamics, slurs and the editor\'s pedal marks are not '
                       'carried over. Transcription: scripts/omr/scan-checks/<id>.txt.',
         technique=['scales', 'legato'], family='scales', essential=False, timing='strict', tempo=208),
    dict(id='czerny-299-03', **CZERNY,
         title=dict(en='School of Velocity, Op. 299 No. 3', he='בית הספר למהירות, אופוס 299 מס׳ 3'),
         catalogue='Op. 299 No. 3', level=6,
         levelBasis='Czerny Op. 299 is the standard post-grade-5 velocity book (catalogue hint: level 6); no exam-board listing checked for this number',
         published=1833,
         publishedBasis='first edition (Nos. 1–30) "1833 or earlier", Paris: Schlesinger / Vienna: Diabelli (IMSLP work page, Die Schule der '
                        'Geläufigkeit, Op.299); the notes were read from B.F. Wood, Boston, Edition Wood no. 181 ([191-?])',
         sourceUrl='https://archive.org/details/schoolofvelocity1299czer',
         editionCheck='single-source-hand-checked',
         sourceEdition='B.F. Wood Music Co., Boston, Edition Wood no. 181 (Book I), plate B.F.W. 1302-22, ed. Hans Semper, n.d. [191-?] '
                       '(library card: 1910), archive.org item schoolofvelocity1299czer (Harold B. Lee Library, BYU), pp. 6–7. '
                       'SINGLE-SOURCE, HAND-CHECKED: no OMR draft; every notehead was located on the scan at high zoom (a staff-position '
                       'helper named the filled heads, chords, hollow heads and ledger notes read by eye) and each bar was checked for its '
                       'length and against its harmony. Second pass: bars 1-5 and 8-24 re-located by the helper and compared; bars 6-7, '
                       'where the scan\'s staff lines are too faint for the helper, re-read by eye at 8-12x zoom (no change). No second '
                       'edition was compared. The 8va passages are written at sounding pitch. '
                       'Fingering (Semper\'s), dynamics, slurs and the editor\'s pedal marks are not '
                       'carried over. Transcription: scripts/omr/scan-checks/<id>.txt.',
         technique=['broken-chords', 'velocity'], family='arpeggios', essential=False, timing='strict', tempo=216),
    dict(id='czerny-849-01', **CZERNY,
         title=dict(en='30 Etudes de mécanisme, Op. 849 No. 1', he='30 אטיודים של מכניקה, אופוס 849 מס׳ 1'),
         catalogue='Op. 849 No. 1', level=4,
         levelBasis='Op. 849 is Czerny\'s introduction to the School of Velocity Op. 299 (title page: "pour servir d\'introduction à '
                    'l\'École de la vélocité"); catalogue hint: level 4; no exam-board listing checked for this number',
         published=1903,
         publishedBasis='first publication date not checked (IMSLP unreachable); the print read is Universal Edition plate U.E. 143, '
                        'undated (the firm was founded 1901), so it is a 20th-century print before 1930 by inference, not by a '
                        'stated date; the year 1903 above is an estimate from the low plate number, not a printed date',
         sourceUrl='https://archive.org/details/imslp-etudes-de-mcanisme-op849-czerny-carl',
         editionCheck='single-source-hand-checked',
         sourceEdition='Universal Edition ("Universal-Edition Aktiengesellschaft, Wien – Leipzig"), "Nouvelle édition revue et '
                       'soigneusement doigtée", plate U.E. 143, n.d. (the firm was founded 1901), printed by Breitkopf & Härtel, Leipzig; Sibley '
                       'Music Library (Eastman School) scan, archive.org item imslp-etudes-de-mcanisme-op849-czerny-carl '
                       '(SIBLEY1802.15917.224b), pp. 2–3. SINGLE-SOURCE, HAND-CHECKED: no OMR draft; the pages were deskewed and every '
                       'notehead located by a staff-position helper (chords, hollow heads and ledger notes read by eye at high zoom). '
                       'Second pass, every bar: right hand re-located by the helper and compared note by note; left hand read bar by '
                       'bar at 5-16x zoom (every chord and held note, ledger lines counted). The second pass corrected bars 27-28 '
                       '(right hand C6 B5 A5 G5 A5 F5; left-hand whole note F3). No second edition was compared. The right-hand eighths are written as the triplets they are (the edition prints '
                       'the figure without a 3); a triplet note that shares its head with a held half or whole note is written once, '
                       'in the held voice. Both repeats are kept. Fingering, dynamics, slurs and staccato dots are not carried over. '
                       'Transcription: scripts/omr/scan-checks/<id>.txt.',
         technique=['broken-chords', 'legato'], family='arpeggios', essential=False, timing='strict', tempo=200),
    dict(id='czerny-849-02', **CZERNY,
         title=dict(en='30 Etudes de mécanisme, Op. 849 No. 2', he='30 אטיודים של מכניקה, אופוס 849 מס׳ 2'),
         catalogue='Op. 849 No. 2', level=4,
         levelBasis='Op. 849 is Czerny\'s introduction to the School of Velocity Op. 299 (title page: "pour servir d\'introduction à '
                    'l\'École de la vélocité"); catalogue hint: level 4; no exam-board listing checked for this number',
         published=1903,
         publishedBasis='first publication date not checked (IMSLP unreachable); the print read is Universal Edition plate U.E. 143, '
                        'undated (the firm was founded 1901), so it is a 20th-century print before 1930 by inference, not by a '
                        'stated date; the year 1903 above is an estimate from the low plate number, not a printed date',
         sourceUrl='https://archive.org/details/imslp-etudes-de-mcanisme-op849-czerny-carl',
         editionCheck='single-source-hand-checked',
         sourceEdition='Universal Edition ("Universal-Edition Aktiengesellschaft, Wien – Leipzig"), "Nouvelle édition revue et '
                       'soigneusement doigtée", plate U.E. 143, n.d. (the firm was founded 1901), printed by Breitkopf & Härtel, Leipzig; Sibley '
                       'Music Library (Eastman School) scan, archive.org item imslp-etudes-de-mcanisme-op849-czerny-carl '
                       '(SIBLEY1802.15917.224b), pp. 4–5. SINGLE-SOURCE, HAND-CHECKED: no OMR draft; the pages were deskewed and every '
                       'notehead located by a staff-position helper (chords, hollow heads and ledger notes read by eye at high zoom). '
                       'Second pass, every bar, both hands: heads re-located by the helper, then each system read against a labelled '
                       'staff-position grid or at 10-16x zoom (ledger lines counted for every note above the staff, every chord and '
                       'held note). The second pass corrected bars 20-22 (left hand C4/E4 over a held G3; bar 20 half note G6). The '
                       'held notes carry a curve in every half bar; they are tied only while the harmony stays. No second edition was compared. The left-hand eighths are written as the triplets they are (the edition prints '
                       'the figure without a 3); the first note of each group shares its head with a held quarter or half note and is '
                       'written once, in the held voice. Both repeats are kept. Fingering, dynamics, slurs and staccato dots are not '
                       'carried over. Transcription: scripts/omr/scan-checks/<id>.txt.',
         technique=['broken-chords', 'staccato'], family='arpeggios', essential=False, timing='strict', tempo=216),
]

# SPEC-ETUDES §2.2: the explicit part of each étude
for _r in ROWS:
    _r.setdefault('part', 'figures' if _r.get('family') in ('arpeggios', 'k-indep', 'control', 'accomp') else 'fingers')
