"""Build the pieces transcribed from public-domain scans and checked bar by bar against them by hand (2026-12-08):
each one's notes are the text file scripts/omr/scan-checks/<id>.txt (scantext.py format; the first draft came from an
Audiveris reading of the scan, scan_draft.py, then every bar was compared with the scan by hand and corrected). This
writes <outDir>/<id>.musicxml / .expected.json / .meta.json for scripts/mutopia/verify.ts and install_scan.py.

usage: python -I scripts/omr/scan_build.py <outDir> [id substring] [--classical]
(--classical: the classical shelf's rows, scripts/omr/scan_rows_classical.py, installed into scanClassical.ts;
 --jazzroots: the jazz roots shelf's manual-download rows, scripts/omr/scan_rows_jazzroots.py, into scanJazzRoots.ts)"""
import json
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
sys.stdout.reconfigure(encoding='utf-8')
import scantext

CLASSICAL = '--classical' in sys.argv  # the classical shelf's rows (scan_rows_classical.py -> scanClassical.ts)
JAZZROOTS = '--jazzroots' in sys.argv  # the jazz roots rows of 2026-12-10 (scan_rows_jazzroots.py -> scanJazzRoots.ts)
ARGV = [a for a in sys.argv[1:] if a not in ('--classical', '--jazzroots')]
OUT = ARGV[0]
ONLY = ARGV[1] if len(ARGV) > 1 else None
os.makedirs(OUT, exist_ok=True)

MOZART = dict(composer=dict(en='Wolfgang Amadeus Mozart', he='וולפגנג אמדאוס מוצרט'), composerKey='Mozart', composerBorn=1756, composerDied=1791)
AMA545 = dict(
    published=1878,
    publishedBasis='Alte Mozart-Ausgabe (Breitkopf & Härtel), Serie 20 No. 15, issued 1878 ("Ausgegeben 1878" on the first page): '
                   'the print the notes were read from',
    sourceUrl='https://imslp.org/wiki/Special:ImagefromIndex/56442',
    licence='Public Domain',
    editionCheck='single-source-hand-checked',
    period='classical', style='classical', timing='strict', qa='unchecked', type='piece', instrument='piano',
)


def ama545_edition(mvt):
    return ('Alte Mozart-Ausgabe, Serie 20 No. 15 (Breitkopf & Härtel, 1878), IMSLP #56442 scan (public domain). '
            'SINGLE-SOURCE, HAND-CHECKED: a first draft read by optical music recognition (Audiveris 5.11) was compared with '
            f'the scan bar by bar and corrected by hand ({mvt}); no second edition was compared. Trills and other ornaments '
            'are not written out (their printed endings left out); dynamics, slurs and fingering not carried over; repeat '
            f'signs as printed. Transcription: scripts/omr/scan-checks/<id>.txt.')


BACH = dict(composer=dict(en='Johann Sebastian Bach', he='יוהאן סבסטיאן באך'), composerKey='Bach', composerBorn=1685, composerDied=1750)
BGA3 = dict(
    published=1853,
    publishedBasis='Bach-Gesellschaft edition vol. 3 (Breitkopf & Härtel, 1853): the print the notes were read from',
    sourceUrl='https://archive.org/details/bach-gesellschaft-ausgabe',
    licence='Public Domain',
    period='baroque', style='classical', timing='strict', qa='unchecked', type='piece', instrument='piano',
)


def bga3_edition(where, diffs):
    return ('Bach-Gesellschaft edition vol. 3 (Breitkopf & Härtel, 1853), Inventionen und Sinfonien, scan from archive.org '
            f'bach-gesellschaft-ausgabe (Public Domain Mark; {where}). TWO EDITIONS COMPARED: read from the BGA scan bar by '
            'bar by hand (an Audiveris 5.11 draft was too poor to start from), then compared bar by bar with C. F. Peters, '
            'Oeuvres complets de J. S. Bach, Livre 7 (ed. Czerny, c. 1840, plate 2748), IMSLP #63611 scan (public domain): '
            f'{diffs} Ornament signs are not written out; dynamics, slurs and Czerny\'s fingering not carried over. '
            'Transcription: scripts/omr/scan-checks/<id>.txt.')


BGA36 = dict(
    published=1890,
    publishedBasis='Bach-Gesellschaft edition vol. 36 (Breitkopf & Härtel, 1890): the print the notes were read from',
    sourceUrl='https://archive.org/details/bach-gesellschaft-ausgabe',
    licence='Public Domain',
    period='baroque', style='classical', timing='strict', qa='unchecked', type='piece', instrument='piano',
)


def bga36_edition(where, diffs):
    return ('Bach-Gesellschaft edition vol. 36 (Breitkopf & Härtel, 1890), Zwölf kleine Praeludien, scan from archive.org '
            f'bach-gesellschaft-ausgabe (Public Domain Mark; {where}). TWO EDITIONS COMPARED: read from the BGA scan bar by '
            'bar by hand, then compared bar by bar with Steingräber, Kleine Präludien und Fughetten (ed. Hans Bischoff, '
            f'1889), IMSLP #343260 scan (public domain): {diffs} Ornament signs are not written out; dynamics, slurs and '
            'Bischoff\'s fingering not carried over. Transcription: scripts/omr/scan-checks/<id>.txt.')


ROWS = [
    dict(id='bach-little-prelude-bwv924', **BACH, **BGA36,
         title=dict(en='Little Prelude in C, BWV 924', he='פרלוד קטן בדו מז׳ור, BWV 924'),
         catalogue='BWV 924', level=2, levelBasis='common teaching order (hint)',
         technique=['broken-chords', 'held-notes'], essential=True,
         sourceEdition=bga36_edition('printed p. 118, No. 1',
                                     'the notes agree in every bar but the last: there Steingräber leaves out the right '
                                     'hand\'s C4 and adds a low C2 under the left hand\'s C3 (its footnote gives the chord '
                                     'of another copy); the BGA chord is kept. Steingräber\'s footnotes 1 and 3 (A for B in '
                                     'bar 10, F sharp for F in bar 15, from a copy in the Amalienbibliothek) are variants '
                                     'only; its main text agrees with the BGA there.')),
    dict(id='bach-little-prelude-bwv925', **BACH, **BGA36,
         title=dict(en='Little Prelude in D, BWV 925', he='פרלוד קטן ברה מז׳ור, BWV 925'),
         catalogue='BWV 925', level=3, levelBasis='common teaching order (hint)',
         technique=['independence', 'held-notes'], essential=False,
         sourceEdition=bga36_edition('printed p. 121, No. 4',
                                     'the notes agree in every bar but one: in bar 15 the left hand\'s first eighth is '
                                     'D3 in the BGA (a unison with the held D3) and F sharp 3 in Steingräber (whose '
                                     'footnote 2 gives G from the Amalienbibliothek copy and calls it a slip); the BGA '
                                     'note is kept. Where two voices share one printed notehead the note is written '
                                     'once, held for the longer value; in bar 14 the alto B3 that the print joins to '
                                     'the left hand by a dashed line is written in the left-hand voice, and in bar 17 the '
                                     'tenor\'s first A3 is given to the right hand as Steingräber\'s bracket marks it.')),
    dict(id='bach-little-prelude-bwv939', **BACH, **BGA36,
         title=dict(en='Little Prelude in C, BWV 939', he='פרלוד קטן בדו מז׳ור, BWV 939'),
         catalogue='BWV 939', level=2, levelBasis='common teaching order (hint)',
         technique=['broken-chords', 'independence'], essential=True,
         sourceEdition=bga36_edition('printed p. 119, No. 2', 'the notes agree in every bar.')),
    dict(id='bach-invention-01', **BACH, **BGA3,
         title=dict(en='Invention No. 1 in C', he='אינוונציה מס׳ 1 בדו מז׳ור'),
         catalogue='BWV 772', level=5, levelBasis='common teaching order (hint)',
         technique=['counterpoint', 'independence', 'scales'], essential=True,
         sourceEdition=bga3_edition('printed p. 1, PDF page 17', 'the notes agree in every bar.')),
    dict(id='bach-invention-06', **BACH, **BGA3,
         title=dict(en='Invention No. 6 in E', he='אינוונציה מס׳ 6 במי מז׳ור'),
         catalogue='BWV 777', level=6, levelBasis='common teaching order (hint)',
         technique=['counterpoint', 'independence', 'held-notes'], essential=True,
         sourceEdition=bga3_edition('printed pp. 7-8',
                                    'the notes agree in every bar but two, both in the right hand: in bar 30 the BGA '
                                    'prints no sign before the last note (C sharp) where Peters prints a double sharp '
                                    '(C double sharp); in bar 32 Peters prints the double sharp before the third note '
                                    '(G double sharp) instead of the fifth, so its fifth and seventh notes read F sharp '
                                    'where the BGA has F double sharp. The BGA readings are kept.')),
    dict(id='bach-invention-09', **BACH, **BGA3,
         title=dict(en='Invention No. 9 in F minor', he='אינוונציה מס׳ 9 בפה מינור'),
         catalogue='BWV 780', level=6, levelBasis='common teaching order (hint)',
         technique=['counterpoint', 'independence', 'legato'], essential=True,
         sourceEdition=bga3_edition('printed p. 10',
                                    'the notes agree in every bar but one: in the last bar (34) Peters prints the '
                                    'left hand\'s final F an octave higher (F3) than the BGA (F2); the BGA reading is '
                                    'kept. Peters adds a few courtesy accidentals that change no pitch.')),
    dict(id='bach-invention-12', **BACH, **BGA3,
         title=dict(en='Invention No. 12 in A', he='אינוונציה מס׳ 12 בלה מז׳ור'),
         catalogue='BWV 783', level=6, levelBasis='common teaching order (hint)',
         technique=['counterpoint', 'independence', 'trills'], essential=True,
         sourceEdition=bga3_edition('printed pp. 14-15',
                                    'the notes agree in every bar but one: in bar 16 the BGA prints a sharp before '
                                    'the right hand\'s G4 near the end of the bar (G sharp), where Peters prints no '
                                    'sign, so its earlier natural in the bar would make it G natural; the BGA reading '
                                    'is kept.')),
    dict(id='mozart-545-i', **MOZART, **AMA545,
         title=dict(en='Sonata in C, K. 545: I. Allegro', he='סונטה בדו מז׳ור, ק. 545: פרק ראשון, אלגרו'),
         catalogue='K. 545', level=5, levelBasis='≈ ABRSM grade 5–6 (from memory, unverified)',
         technique=['alberti', 'scales', 'trills'], essential=True,
         sourceEdition=ama545_edition('73 bars')),
    dict(id='mozart-545-ii', **MOZART, **AMA545,
         title=dict(en='Sonata in C, K. 545: II. Andante', he='סונטה בדו מז׳ור, ק. 545: פרק שני, אנדנטה'),
         catalogue='K. 545', level=5, levelBasis='≈ ABRSM grade 5–6 (from memory, unverified)',
         technique=['alberti', 'legato'], essential=True,
         sourceEdition=ama545_edition('74 bars')),
    dict(id='mozart-545-iii', **MOZART, **AMA545,
         title=dict(en='Sonata in C, K. 545: III. Rondo (Allegretto)', he='סונטה בדו מז׳ור, ק. 545: פרק שלישי, רונדו'),
         catalogue='K. 545', level=5, levelBasis='≈ ABRSM grade 5–6 (from memory, unverified)',
         technique=['scales', 'staccato'], essential=True,
         sourceEdition=ama545_edition('74 bars and the upbeat')),
]


# Hanon, The Virtuoso Pianist, Part I Nos. 1-20 (L-075, owner 2026-12-09): the scan-check files are written by
# hanon_draft.py from the figures read on the Schirmer scan. Level: a hint from teaching practice (Part I is usually
# begun once both hands read and play five-finger patterns, about the second year; ABRSM, Trinity and RCM list no
# Hanon); Nos. 11-20 widen the hand (extensions 1-5, 3-5, 2-4) and come a level later. Target tempo: Hanon's own
# "M.M. quarter = 60 to 108" over each exercise, the upper mark. Agile (character class A, via 'velocity').
HANON = dict(composer=dict(en='Charles-Louis Hanon', he='שארל-לואי האנון'), composerKey='Hanon', composerBorn=1819, composerDied=1900,
             published=1873,
             publishedBasis='first publication 1873 (Boulogne-sur-Mer: C. L. Hanon; IMSLP work page, WorldCat 23546613); '
                            'the notes were read from G. Schirmer, New York, n.d. [1900], plate 15538',
             sourceUrl='https://imslp.org/wiki/Special:ImagefromIndex/00874',
             licence='Public Domain', editionCheck='single-source-hand-checked',
             period='romantic', style='classical', timing='strict', qa='unchecked', type='etude', instrument='piano',
             family='fingers', tempo=108)
HANON_TECH = {
    **{n: ['five-finger', 'velocity', 'independence'] for n in range(1, 21)},
    10: ['five-finger', 'velocity', 'trills'], 11: ['five-finger', 'velocity', 'trills'], 14: ['five-finger', 'velocity', 'trills'],
}


def hanon_edition(no):
    return ('G. Schirmer, New York, n.d. [1900], plate 15538 (Library of Musical Classics 925; English text by Theodore '
            'Baker), The Virtuoso-Pianist Part I, IMSLP #00874 scan (public domain). SINGLE-SOURCE, HAND-CHECKED: the '
            'exercise is one figure sequenced up by step and one sequenced down; the figures, the bar count of every '
            'system, the turn, the last bars of each half and the close were compared with the scan by eye (the bars '
            'between move the figure by one step, as printed). Right hand from C3, left hand an octave lower, as printed; '
            'the repeat sign before the final note as printed; fingering, dynamics and the metronome text not carried '
            'over. Mutopia\'s typeset Part I (CC BY-SA 4.0) was not used. Transcription: scripts/omr/scan-checks/<id>.txt '
            f'(written by scripts/omr/hanon_draft.py).')


for _no in range(1, 21):
    ROWS.append(dict(id=f'hanon-vp-{_no:02d}', **HANON,
                     title=dict(en=f'The Virtuoso Pianist, Exercise No. {_no}', he=f'הפסנתרן הווירטואוז, תרגיל מס׳ {_no}'),
                     catalogue=f'Part I No. {_no}', level=2 if _no <= 10 else 3,
                     levelBasis='teaching practice (hint, from memory, unverified): Hanon Part I is usually begun about the '
                                'second year of lessons (≈ ABRSM grade 2–3); no exam syllabus (ABRSM, Trinity, RCM) lists '
                                'Hanon; Nos. 11–20 add extensions, a level later',
                     technique=HANON_TECH[_no], essential=_no == 1,
                     sourceEdition=hanon_edition(_no)))

# Joplin, School of Ragtime (2026-12-10, the jazz roots shelf, scan-only list): six exercises from the 1908 first
# edition (New York: Scott Joplin), the only scan of it on IMSLP (fetched from the archive.org mirror of the IMSLP file,
# the same 231,673-byte PDF; IMSLP's own download sits behind a bot check). US public domain: first published 1908.
# The scan is a raster image (no vector glyphs for a second reading), so every bar was read from the scan by hand at 3x
# (staff lines and ledger lines measured on the image) and the Audiveris draft used only as a start. Each exercise
# prints a third staff over the grand staff (the rhythm without syncopation, "not to be played"): left out. Levels are
# estimates (Joplin's exercises: two-voice syncopation over an oom-pah left hand, ♩76 at "Slow march tempo"): 4, see levelBasis.
JOPLIN = dict(composer=dict(en='Scott Joplin', he='סקוט ג׳ופלין'), composerKey='Joplin', composerBorn=1868, composerDied=1917,
              published=1908,
              publishedBasis='first publication 1908, New York: Scott Joplin (IMSLP '
                             'https://imslp.org/wiki/School_of_Ragtime_(Joplin,_Scott), "Publisher Information: New York: '
                             'Scott Joplin, 1908"); the notes were read from that first-edition scan',
              sourceUrl='https://imslp.org/wiki/Special:ImagefromIndex/05494',
              licence='Public Domain', editionCheck='single-source-hand-checked',
              period='jazz-roots', style='jazz', timing='strict', qa='unchecked', type='etude', instrument='piano',
              character='C', tempoMark='Slow march tempo')


def joplin_sor_edition(no, pages, extra=''):
    return ('The School of Ragtime (New York: Scott Joplin, 1908), first edition, IMSLP #05494 '
            '(Joplin_-_School_of_Ragtime.pdf, 3 pp., public domain; the same file from the archive.org IMSLP mirror, item imslp-of-ragtime-joplin-scott), '
            f'{pages}. SINGLE-SOURCE, HAND-CHECKED: a raster scan with no vector glyphs, so there is no second reading; an '
            'Audiveris 5.11 draft was compared with the scan bar by bar and every bar corrected by hand (pitches from the '
            'measured staff and ledger lines, every voice summed to the bar). The grand staff only: the printed upper '
            f'staff (the rhythm without syncopation, "not to be played") is left out.{extra} Ties and the repeat sign as '
            'printed (the repeat is played); Joplin\'s dotted guide lines and the slurs not carried over; no fingering is '
            'printed. '
            'Transcription: scripts/omr/scan-checks/<id>.txt.')


JOPLIN_SOR = {
    1: (4, 'page 1', ['held-notes', 'double-notes'], ''),
    2: (4, 'page 1', ['held-notes', 'double-notes'], ''),
    3: (4, 'page 2', ['held-notes', 'double-notes'], ' The right hand\'s two voices as printed.'),
    4: (4, 'page 2', ['held-notes', 'velocity'], ''),
    5: (4, 'pages 2-3', ['held-notes', 'double-notes'], ' The small cue staff over the left hand in bar 7 is left out.'),
    6: (4, 'page 3', ['held-notes', 'octaves'], ' The hands play one line an octave apart.'),
}
for _no, (_lv, _pages, _tech, _extra) in JOPLIN_SOR.items():
    ROWS.append(dict(id=f'joplin-school-of-ragtime-{_no}', **JOPLIN,
                     title=dict(en=f'School of Ragtime, Exercise No. {_no}', he=f'בית הספר לרגטיים, תרגיל מס׳ {_no}'),
                     catalogue=f'School of Ragtime No. {_no} (1908)', level=_lv,
                     levelBasis='estimated (no ABRSM / Henle listing verified): the jazz roots list places the School '
                                'of Ragtime at 4-5, the shelf\'s easy entry below Solace and Wall Street Rag (5); the piece '
                                'model v3 (pieceFacts D at the target tempo, level = (D - 700) / 90) reads 1.6-4.1 for the '
                                'six exercises, so all six sit at the low end, 4',
                     technique=_tech, essential=_no == 1, family='fingers',
                     sourceEdition=joplin_sor_edition(_no, _pages, _extra)))
if CLASSICAL:
    from scan_rows_classical import ROWS  # noqa: E402
if JAZZROOTS:
    from scan_rows_jazzroots import ROWS  # noqa: E402

done = []
for r in ROWS:
    if ONLY and ONLY not in r['id']:
        continue
    src = os.path.join(HERE, 'scan-checks', f'{r["id"]}.txt')
    xml, exp, notes, bars = scantext.build(open(src, encoding='utf-8').read(), r['title']['en'], r['composer']['en'])
    open(os.path.join(OUT, f'{r["id"]}.musicxml'), 'w', encoding='utf-8', newline='\n').write(xml)
    json.dump(exp, open(os.path.join(OUT, f'{r["id"]}.expected.json'), 'w'))
    meta = dict(r)
    meta['sourceEdition'] = meta['sourceEdition'].replace('<id>', r['id'])
    meta['notes'] = dict(kind='score', file=f'{r["id"]}.musicxml')
    json.dump(meta, open(os.path.join(OUT, f'{r["id"]}.meta.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
    done.append(r['id'])
    print(r['id'], len(bars), 'bars', len(notes), 'notes written,', len(exp), 'sounding in playing order')
print(len(done), 'built')
