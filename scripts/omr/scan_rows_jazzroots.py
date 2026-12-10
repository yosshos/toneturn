"""The jazz roots shelf's rows from the scans the owner downloaded by hand (2026-12-10: Gershwin, Three Preludes and
Rialto Ripples; Confrey, Kitten on the Keys and Dizzy Fingers). Kept in their own module (and their own TS file,
src/content/library/scanJazzRoots.ts) so parallel work on scan_build.py / scanChecked.ts never touches the same lines.
Built with `scan_build.py <out> --jazzroots`, installed with `install_scan.py <out> <repo> --jazzroots`.

Every row has the LibraryMeta fields (engine/library/schema.ts) except `notes` (scan_build.py fills it); the notes are
scripts/omr/scan-checks/<id>.txt (scantext.py format). No Audiveris on this machine: every bar was read by hand from the
scan. The legal rule: a US first publication in 1930 or earlier, read on the scan's own copyright line.

Not built (2026-12-10, reported to the owner):
  - Gershwin, Three Preludes (IMSLP #16881): the scan is a later New World Music printing (plate N.W. 50-11, "(c)
    MCMXXVII by New World Music Corporation / Copyright renewed"), not the Muzgiz 1963 one; legally fine, but its dense
    chords (stacked noteheads merged in the print, Prelude I bars 3-6) and Prelude II's rhythms need far longer than the
    time box to read cleanly. Left for a later pass.
  - Gershwin & Donaldson, Rialto Ripples (Remick 1917, IMSLP #102093): a 150 dpi scan (a staff space about 8 px);
    its close-position chords cannot be read note by note with confidence.
  - Confrey, Kitten on the Keys (Jack Mills 1921, IMSLP #555863): an 863 px wide scan (a staff space about 6 px); too
    coarse to read.
  - Confrey, Dizzy Fingers (Jack Mills 1923, IMSLP #667987): only the opening (introduction and first strain, bars
    1-34) was read; the rest of the piece waits.
"""

CONFREY = dict(composer=dict(en='Zez Confrey', he='זז קונפרי'), composerKey='Confrey', composerBorn=1895, composerDied=1971)

ROWS = [
    dict(id='confrey-dizzy-fingers-a', **CONFREY,
         title=dict(en='Dizzy Fingers', he='אצבעות מסוחררות'),
         catalogue='Dizzy Fingers (1923)',
         excerpt=dict(en='Introduction and first strain (bars 1-34)', he='מבוא והפרק הראשון (תיבות 1–34)'),
         published=1923,
         publishedBasis='first publication 1923, New York: Jack Mills Inc. ("Copyright MCMXXIII by Jack Mills Inc., 148-150 W. '
                        '46th St. New York" on the first page of music of the scan read; IMSLP '
                        'https://imslp.org/wiki/Dizzy_Fingers_(Confrey,_Zez)); the notes were read from that first edition',
         sourceUrl='https://imslp.org/wiki/Special:ImagefromIndex/667987',
         licence='Public Domain', editionCheck='single-source-hand-checked',
         period='jazz-roots', style='jazz', timing='strict', qa='unchecked', type='piece', instrument='piano',
         character='A', tempoMark='Presto',
         level=6,
         levelBasis='estimated (no ABRSM / Henle / Trinity / RCM listing found in pieceLabels.ts): the jazz roots list puts '
                    'the whole of Dizzy Fingers at 8 (novelty velocity piece at Presto); this record is only its opening '
                    '(introduction and first strain: broken-chord runs in eighths over an oom-pah left hand, A major), '
                    'two levels lower, 6, placed against The Entertainer (6)',
         technique=['velocity', 'broken-chords', 'leaps'], essential=False,
         sourceEdition='Dizzy Fingers (New York: Jack Mills Inc., 1923), first edition, IMSLP #667987 (PMLUS02187, '
                       'SheetMusic_36214.pdf, 8 pp., public domain), printed pages 2-3. THE OPENING ONLY: the introduction '
                       '(bars 1-2, repeated as printed) and the first strain through its cadence (bar 34), up to the double '
                       'bar where the key turns to C major. SINGLE-SOURCE, HAND-CHECKED: no Audiveris draft; every bar read '
                       'by hand from the raster scan at 4-12x, pitches from the measured staff and ledger lines, every voice '
                       'summed to the bar. Bars 33-34: the right hand\'s eighths printed on the lower staff (stems up) are '
                       'written in the right hand. Accents, staccato and slurs not carried over; the printed fingering not '
                       'carried over. Transcription: scripts/omr/scan-checks/<id>.txt.'),
]
