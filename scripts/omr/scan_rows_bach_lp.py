"""The classical shelf (2026-12-09): Bach's little preludes read by hand from the Bach-Gesellschaft scan (vol. 36, 1890)
and compared bar by bar with a second public-domain edition where one was at hand. Gathered by scan_rows_classical.py.
No OMR draft (Audiveris is not installed on this machine): every bar was read from the scan by eye, with a reading
aid that only marks staff positions (scratch, not in the repo). Levels are hints from the common teaching order."""

BACH = dict(composer=dict(en='Johann Sebastian Bach', he='יוהאן סבסטיאן באך'), composerKey='Bach', composerBorn=1685, composerDied=1750)
BGA36 = dict(
    published=1890,
    publishedBasis='Bach-Gesellschaft edition vol. 36 (Breitkopf & Härtel, 1890): the print the notes were read from',
    sourceUrl='https://archive.org/details/bach-gesellschaft-ausgabe',
    licence='Public Domain',
    period='baroque', style='classical', timing='strict', qa='unchecked', type='piece', instrument='piano',
)


def bga36_two(where, second, diffs):
    return ('Bach-Gesellschaft edition vol. 36 (Breitkopf & Härtel, 1890), scan from archive.org bach-gesellschaft-ausgabe '
            f'(Public Domain Mark; {where}). TWO EDITIONS COMPARED: read from the BGA scan bar by bar by hand (no OMR draft), '
            f'then compared bar by bar with {second}: {diffs} Ornament signs are not written out; dynamics, slurs and '
            'fingering not carried over. Transcription: scripts/omr/scan-checks/<id>.txt.')


def bga36_single(where, note=''):
    return ('Bach-Gesellschaft edition vol. 36 (Breitkopf & Härtel, 1890), scan from archive.org bach-gesellschaft-ausgabe '
            f'(Public Domain Mark; {where}). SINGLE-SOURCE, HAND-CHECKED: read from the BGA scan bar by bar by hand (no OMR '
            f'draft) and read through a second time against it; no second edition was compared.{note} Ornament signs are not '
            'written out; dynamics, slurs and fingering not carried over. Transcription: scripts/omr/scan-checks/<id>.txt.')


STEIN = 'Steingräber, Kleine Präludien und Fughetten (ed. Hans Bischoff, 1889), IMSLP #343260 scan (public domain)'
PETERS = 'C. F. Peters, Oeuvres complets de J. S. Bach, Livre 7 (ed. Czerny, c. 1840, plate 2748), IMSLP #63614 scan (public domain)'

ROWS = []


def row(id, en, he, cat, level, levelBasis, technique, essential, sourceEdition, **kw):
    ROWS.append(dict(id=id, **BACH, **BGA36, title=dict(en=en, he=he), catalogue=cat, level=level, levelBasis=levelBasis,
                     technique=technique, essential=essential, sourceEdition=sourceEdition, **kw))


row('bach-little-prelude-bwv999', 'Little Prelude in C minor, BWV 999', 'פרלוד קטן בדו מינור, BWV 999', 'BWV 999', 3,
    '≈ ABRSM grade 3–4 (from memory, unverified); common teaching order (hint)', ['broken-chords', 'held-notes', 'legato'], True,
    bga36_two('Zwölf kleine Praeludien No. 3, printed pp. 119–120', STEIN,
              'the notes agree in every bar (Steingräber No. 3, pp. 4–5; its footnote 2 gives C for D in the left hand of '
              'bar 18 from the old Griepenkerl edition, a variant only). The BGA prints a few courtesy accidentals (a flat '
              'before the left hand\'s B flat in bar 8) that change no pitch. The last bar is one beat (the chord under a '
              'fermata), as printed.'))

row('bach-little-prelude-bwv933', 'Little Prelude in C major, BWV 933', 'פרלוד קטן בדו מז׳ור, BWV 933', 'BWV 933', 3,
    '≈ ABRSM grade 3 (from memory, unverified); common teaching order (hint)', ['double-notes', 'scales', 'independence'], False,
    bga36_two('Sechs kleine Praeludien No. 1, printed p. 128', STEIN,
              'the notes agree in every bar (Steingräber, Sechs kleine Präludien No. 1, p. 14). Steingräber adds an '
              'appoggiatura in bar 2 from manuscript P 528 (its footnote 1) and gives editorial fingering; the BGA prints '
              'courtesy naturals (F in bar 10, B in bars 12 and 14) that change no pitch. Both halves repeat, as printed.'))

row('bach-little-prelude-bwv934', 'Little Prelude in C minor, BWV 934', 'פרלוד קטן בדו מינור, BWV 934', 'BWV 934', 3,
    '≈ ABRSM grade 3 (from memory, unverified); common teaching order (hint)', ['broken-chords', 'independence', 'held-notes'], False,
    bga36_two('Sechs kleine Praeludien No. 2, printed pp. 128–129', STEIN,
              'the notes agree in every bar (Steingräber, Sechs kleine Präludien No. 2, p. 15). Steingräber adds an '
              'appoggiatura in bar 22 found only in the newer Peters editions (its footnote 2) and gives editorial '
              'fingering; the BGA prints courtesy naturals (D in bars 17, 22 and 25) that change no pitch. The arcs over '
              'D–D (bars 17–18), G–G (18–19), A flat–A flat (16–17) and B flat–B flat (32–33) are read as ties. Both '
              'halves repeat, as printed.'))

row('bach-little-prelude-bwv927', 'Little Prelude in F major, BWV 927', 'פרלוד קטן בפה מז׳ור, BWV 927', 'BWV 927', 2,
    '≈ ABRSM grade 2 (from memory, unverified); common teaching order (hint)', ['broken-chords', 'independence', 'double-notes'], False,
    bga36_two('Zwölf kleine Praeludien No. 8, printed p. 124', STEIN,
              'the notes agree in every bar (Steingräber, Zwölf kleine Präludien No. 8, p. 9; its footnote 1 mentions a '
              'common reading with G for F in the left hand\'s lower notes in the first two quarters of bar 1 and rejects '
              'it; the BGA has F, kept). In bar 4 the right hand\'s F major chord is a quarter in the BGA and an eighth '
              'plus an eighth rest in Steingräber (kept: quarter). In bar 2 the BGA prints no rests after the right '
              'hand\'s last F (Steingräber does); rests are filled in. Steingräber gives editorial fingering and dynamics.'))

row('bach-little-prelude-bwv941', 'Little Prelude in E minor, BWV 941', 'פרלוד קטן במי מינור, BWV 941', 'BWV 941', 2,
    '≈ ABRSM grade 2–3 (from memory, unverified); common teaching order (hint)', ['broken-chords', 'independence', 'held-notes'], False,
    bga36_two('Zwölf kleine Praeludien No. 7, printed p. 123', STEIN,
              'the notes agree in every bar (Steingräber, Zwölf kleine Präludien No. 7, pp. 8–9). Steingräber writes out '
              'the trill of bar 10 in a footnote (NB 1); the trills of bars 10 and 21 are not written out here. The BGA '
              'prints courtesy naturals (F in bar 8, D in bar 18) that change no pitch. The triplet in bar 21 is printed '
              'in both. The last chord has the major third (G sharp), as printed.'))

row('bach-little-prelude-bwv942', 'Little Prelude in A minor, BWV 942', 'פרלוד קטן בלה מינור, BWV 942', 'BWV 942', 2,
    '≈ ABRSM grade 2–3 (from memory, unverified); common teaching order (hint)', ['broken-chords', 'independence', 'scales'], False,
    bga36_two('Zwölf kleine Praeludien No. 12, printed p. 127', STEIN,
              'the notes agree in every bar (Steingräber, Zwölf kleine Präludien No. 12, p. 13, main text after Peters). '
              'Steingräber also offers, in a footnote, its own conjectural variant for bars 3–4 (the piece survives only '
              'in a Kellner copy); not used. In bar 10 the BGA puts the sharp on the high G in brackets (editorial), '
              'Steingräber prints it; G sharp is kept. Accidentals carry through the bar as printed (F sharp in the last '
              'third of bar 3, D sharp and F sharp in bar 4). Steingräber gives editorial fingering and dynamics.'))

row('bach-little-prelude-bwv935', 'Little Prelude in D minor, BWV 935', 'פרלוד קטן ברה מינור, BWV 935', 'BWV 935', 3,
    '≈ ABRSM grade 3 (from memory, unverified); common teaching order (hint)', ['counterpoint', 'independence', 'velocity'], False,
    bga36_two('Sechs kleine Praeludien No. 3, printed p. 130', STEIN,
              'the notes agree in every bar but one (Steingräber, Sechs kleine Präludien No. 3, p. 16, main text after '
              'Peters). Bar 26, left hand: E–A–C in the BGA, E–C–E in Steingräber (kept: BGA). Steingräber ties the A of '
              'bar 4 into bar 5 (the BGA does not; not tied here), notes that manuscript 542 has G for B flat in bar 33 '
              '(the BGA has B flat, kept) and gives a manuscript variant for bar 23 (not used). The trills of bars 4 and '
              '23 are not written out. The BGA prints courtesy accidentals (A natural in bar 20, F natural in bar 39) '
              'that change no pitch. Both halves repeat, as printed.'))
