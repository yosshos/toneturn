"""The classical GUITAR library rows (docs/GUITAR-CATALOGUE-2026-12-02.md §2, owner OK 2026-12-03 for the §7 download
list): one entry per library item, in the catalogue's order (`row` = the §2 row number). Read by build.py with
`--instrument guitar`; the piano rows stay in manifest.py.

Per row beyond the piano fields:
  ccby   None (Public Domain) or the CC BY version the catalogue expects ('3.0' / '4.0'); the build admits a row only
         when the file header says exactly that (a different version is reported, never silently accepted).
  match  a regex the header's title / opus / piece must contain (the file is the catalogue's piece).
  shift  semitones from the file's coded pitch to the sounding pitch (catalogue §3); None = decided by the build from
         the clef (an octave treble clef codes sounding pitch: 0; a plain treble clef codes written pitch: -12) and
         checked against the range rule (lowest note E2 = MIDI 40 .. E3 = MIDI 52).
  pubBasis what `pub` rests on (the dated edition the notes come from, or the first edition from memory).
"""
from manifest import C

C.update({
    'Carulli': ('Ferdinando Carulli', 'פרדיננדו קרולי', 1770, 1841, 'classical'),
    'Horetzky': ('Felix Horetzky', 'פליקס הורצקי', 1796, 1870, 'romantic'),
    'Giuliani': ('Mauro Giuliani', 'מאורו ג׳וליאני', 1781, 1829, 'classical'),
    'Sor': ('Fernando Sor', 'פרננדו סור', 1778, 1839, 'classical'),
    'Mertz': ('Johann Kaspar Mertz', 'יוהאן קספר מרץ', 1806, 1856, 'romantic'),
    'Traditional': ('Traditional (English)', 'מסורתי (אנגלי)', None, 1600, 'renaissance'),
    'Coste': ('Napoléon Coste', 'נפוליאון קוסט', 1805, 1883, 'romantic'),
    'Galilei': ('Vincenzo Galilei', 'וינצ׳נצו גליליי', 1520, 1591, 'renaissance'),
    'Kníže': ('František Max Kníže', 'פרנטישק מקס קניז׳ה', 1784, 1840, 'classical'),
    'Carcassi': ('Matteo Carcassi', 'מתאו קרקאסי', 1792, 1853, 'romantic'),
    'Sanz': ('Gaspar Sanz', 'גספר סאנס', 1640, 1710, 'baroque'),
    'Milán': ('Luis de Milán', 'לואיס דה מילאן', 1500, 1561, 'renaissance'),
    'Tárrega': ('Ludwig van Beethoven, arr. Francisco Tárrega', 'לודוויג ון בטהובן, עיבוד: פרנסיסקו טארגה', None, 1909, 'romantic'),
})

# Mutopia composer folder per composer key (the header's mutopiacomposer must match)
MUTO_GUITAR = {'Carulli': 'CarulliF', 'Horetzky': 'HoretzkyF', 'Giuliani': 'GiulianiM', 'Sor': 'SorF', 'Mertz': 'MertzJK',
               'Traditional': 'Traditional', 'Petzold': 'BachJS', 'Coste': 'CosteN', 'Galilei': 'GalileiV', 'Kníže': 'KnjzeF',
               'Carcassi': 'CarcassiM', 'Sanz': 'SanzG', 'Milán': 'MilanL', 'Bach': 'BachJS', 'Brahms': 'BrahmsJ',
               'Tárrega': 'TarregaF'}

GUITAR_ITEMS = []

EGGERS = 'A. Eggers, Guitar-Skole (Copenhagen: Det Nordiske Forlag, 1900), the edition the Mutopia file was typeset from (catalogue §5)'
BOIJE = '19th-century print in the Boije collection (from memory; the Mutopia header gives the date as "unk"): 1900 used as an upper bound, verify the print year (catalogue §5)'
SCHOTT = '19th-century Schott edition (Mutopia header: "19th C."): 1900 used as an upper bound; first publication before 1853 (from memory)'
BG = 'Bach-Gesellschaft edition (1851–1899): the latest possible year'


def g(row, folder, id, ck, en, he, cat, level, pub, pubBasis, tags, essential=True, type='piece', timing='strict',
      score=0, ccby=None, match=None, shift=None, levelBasis='catalogue', skip=None, fix=None):
    # fix: an edition check's verdict (build.py apply_fix): where the Mutopia notes disagree with the scan, the scan's
    # notes replace them, and 'edition' replaces the "not yet checked against a scan" note
    GUITAR_ITEMS.append(dict(row=row, folder=folder, id=id, ck=ck, en=en, he=he, cat=cat, level=level, pub=pub,
                             pubBasis=pubBasis, tags=tags, essential=essential, type=type, family=None, timing=timing,
                             score=score, ly=None, ccby=ccby, match=match, shift=shift, levelBasis=levelBasis,
                             instrument='guitar', skip=skip, fix=fix))


# a scordatura piece: its low D (MIDI 38) is below the standard-tuning range the guitar adapter and its tab know
DROP_D = ('drop-D tuning (6th string to D): its lowest note D2 = MIDI 38 is below the guitar range of the coach and the '
          'tab (standard tuning, MIDI 40..88); waits for scordatura support')

# 2026-12-08 edition check of BWV 999 (this setting is the C minor original a major second up, in D minor): compared bar
# by bar with the BGA vol. 36 scan and Steingräber 1889 (Bischoff). Bars 1-42 agree; both prints end on the chord
# B3 D4 G4 over G2, i.e. C#4 E4 A4 over A2 here, where the Mutopia setting has E3 A3 C#4 A4 over A2. The scan is followed.
BWV999_FIX = dict(
    expected=[('126', [52, 57], [(64, '126', '1')])],
    xml=[('<note><chord/><pitch><step>E</step><octave>3</octave></pitch><duration>4</duration><voice>1</voice><staff>1</staff></note>'
          '<note><chord/><pitch><step>A</step><octave>3</octave></pitch><duration>4</duration><voice>1</voice><staff>1</staff></note>'
          '<note><chord/><pitch><step>C</step><alter>1</alter><octave>4</octave></pitch><duration>4</duration><voice>1</voice><staff>1</staff></note>',
          '<note><chord/><pitch><step>C</step><alter>1</alter><octave>4</octave></pitch><duration>4</duration><voice>1</voice><staff>1</staff></note>'
          '<note><chord/><pitch><step>E</step><octave>4</octave></pitch><duration>4</duration><voice>1</voice><staff>1</staff></note>')],
    edition='EDITION-CHECKED (2026-12-08): this setting is Bach\'s C minor original transposed a major second up; compared '
            'bar by bar with the Bach-Gesellschaft edition vol. 36 (Breitkopf & Härtel, 1890), Zwölf kleine Praeludien '
            'No. 3, scan from archive.org bach-gesellschaft-ausgabe (Public Domain Mark), and with Steingräber, Kleine '
            'Präludien und Fughetten (ed. Hans Bischoff, 1889), IMSLP #343260 scan (public domain). Bars 1-42 agree in '
            'both prints. In the last bar both prints have the chord B3 D4 G4 over G2 (here C#4 E4 A4 over A2), where the '
            'Mutopia file had E3 A3 C#4 A4 over A2: the scan\'s chord is used (E3 and A3 left out, E4 added).',
)


def eggers(no, first=None):
    return EGGERS + (f'; first publication {first} (from memory)' if first else '')


# ---- Level 0
g(1, 'CarulliF/guitar-skole-no-01', 'carulli-241-1', 'Carulli', 'Waltz', 'ואלס', 'Op. 241 No. 1', 0, 1900, eggers(1, 'c. 1825'), ['legato', 'independence'], ccby='4.0', match=r'no\. 1 :.*241')
g(4, 'HoretzkyF/horetzky8', 'horetzky-air-08', 'Horetzky', 'Russian Air', 'שיר עם רוסי', 'Air No. 8', 0, 1900, BOIJE, ['rest-stroke', 'legato'], essential=False, match=r'\b8\b.*russian')
g(5, 'HoretzkyF/horetzky39', 'horetzky-air-39', 'Horetzky', 'Air', 'שיר', 'Air No. 39', 0, 1900, BOIJE, ['rest-stroke', 'legato'], essential=False, match=r'\b39\b')
g(6, 'HoretzkyF/horetzky6', 'horetzky-air-06', 'Horetzky', 'Un Noël', 'מזמור חג המולד', 'Air No. 6', 0, 1900, BOIJE, ['rest-stroke', 'legato'], essential=False, match=r'\b6\b.*noel')
g(7, 'HoretzkyF/horetzky5', 'horetzky-air-05', 'Horetzky', 'French Air', 'שיר עם צרפתי', 'Air No. 5', 0, 1900, BOIJE, ['rest-stroke', 'staccato'], essential=False, match=r'\b5\b.*french')
g(8, 'HoretzkyF/horetzky58', 'horetzky-air-58', 'Horetzky', "Sul margine d'un rio", 'על גדת הנחל', 'Air No. 58', 0, 1900, BOIJE, ['legato', 'voicing'], essential=False, match=r'\b58\b.*rio')
g(9, 'HoretzkyF/horetzky46', 'horetzky-air-46', 'Horetzky', "C'est l'amour", 'זו האהבה', 'Air No. 46', 0, 1900, BOIJE, ['legato', 'rest-stroke'], essential=False, match=r'\b46\b.*amour')
g(10, 'HoretzkyF/horetzky10', 'horetzky-air-10', 'Horetzky', 'Air in 6/8', 'שיר במשקל 6/8', 'Air No. 10', 0, 1900, BOIJE, ['independence', 'legato'], essential=False, match=r'\b10\b')
# ---- Level 1
g(14, 'GiulianiM/O50/giuliani-op50n01', 'giuliani-50-01', 'Giuliani', 'Le Papillon No. 1', 'הפרפר מס׳ 1', 'Op. 50 No. 1', 1, 1814, 'first publication c. 1814 (from memory); notes from the copy in Statens musikbibliotek (Music Library of Sweden)', ['independence', 'legato'], ccby='3.0', match=r'opus 50 no\. 1\b')
g(15, 'GiulianiM/O50/giuliani-op50n02', 'giuliani-50-02', 'Giuliani', 'Le Papillon No. 2', 'הפרפר מס׳ 2', 'Op. 50 No. 2', 1, 1814, 'first publication c. 1814 (from memory); notes from the copy in Statens musikbibliotek (Music Library of Sweden)', ['rest-stroke', 'legato'], ccby='3.0', match=r'opus 50 no\. 2\b')
g(16, 'GiulianiM/O50/giuliani-op50n03', 'giuliani-50-03', 'Giuliani', 'Le Papillon No. 3', 'הפרפר מס׳ 3', 'Op. 50 No. 3', 1, 1814, 'first publication c. 1814 (from memory); notes from the copy in Statens musikbibliotek (Music Library of Sweden)', ['independence', 'staccato'], ccby='3.0', match=r'opus 50 no\. 3\b')
g(17, 'CarulliF/guitar-skole-no-06', 'carulli-241-4', 'Carulli', 'Waltz in G', 'ואלס בסול מז׳ור', 'Op. 241 No. 4', 1, 1900, eggers(6, 'c. 1825'), ['independence', 'legato'], ccby='4.0', match=r'no\. 6 :.*241.*4')
g(18, 'SorF/guitar-skole-no-03', 'sor-44-02', 'Sor', 'Allegretto', 'אלגרטו', 'Op. 44 No. 2', 1, 1900, eggers(3, '1831'), ['counterpoint', 'independence'], ccby='3.0', match=r'no\. 3 :.*44.*2')
g(19, 'MertzJK/guitar-skole-no-04', 'mertz-andante-a-minor', 'Mertz', 'Andante in A minor', 'אנדנטה בלה מינור', 'Guitar-Skole No. 4', 1, 1900, eggers(4, 'c. 1848'), ['independence', 'legato'], match=r'no\. 4 :.*andante', ccby='3.0', timing='flexible')
g(20, 'Traditional/Greensleaves', 'greensleeves-guitar', 'Traditional', 'Greensleeves', 'גרינסליבס', 'Traditional', 1, 1700, 'a 16th-century English tune, in print by the 17th century (from memory): 1700 used as an upper bound', ['independence', 'legato'], essential=False, match=r'greensl(?:e|ea)ves')
# ---- Level 2
g(22, 'GiulianiM/O50/giuliani-op50n04', 'giuliani-50-04', 'Giuliani', 'Le Papillon No. 4', 'הפרפר מס׳ 4', 'Op. 50 No. 4', 2, 1814, 'first publication c. 1814 (from memory); notes from the copy in Statens musikbibliotek (Music Library of Sweden)', ['legato', 'independence'], ccby='3.0', match=r'opus 50 no\. 4\b')
g(23, 'GiulianiM/O50/giuliani-op50n08', 'giuliani-50-08', 'Giuliani', 'Le Papillon No. 8', 'הפרפר מס׳ 8', 'Op. 50 No. 8', 2, 1814, 'first publication c. 1814 (from memory); notes from the copy in Statens musikbibliotek (Music Library of Sweden)', ['slurs', 'legato'], ccby='3.0', match=r'opus 50 no\. 8\b')
g(24, 'GiulianiM/O50/giuliani-op50n11', 'giuliani-50-11', 'Giuliani', 'Le Papillon No. 11', 'הפרפר מס׳ 11', 'Op. 50 No. 11', 2, 1814, 'first publication c. 1814 (from memory); notes from the copy in Statens musikbibliotek (Music Library of Sweden)', ['rest-stroke', 'velocity'], ccby='3.0', match=r'opus 50 no\. 11\b')
g(25, 'GiulianiM/O50/giuliani-op50n13', 'giuliani-50-13', 'Giuliani', 'Le Papillon No. 13', 'הפרפר מס׳ 13', 'Op. 50 No. 13', 2, 1814, 'first publication c. 1814 (from memory); notes from the copy in Statens musikbibliotek (Music Library of Sweden)', ['legato', 'independence'], ccby='3.0', match=r'opus 50 no\. 13\b')
g(26, 'BachJS/BWVAnh114/anna-magdalena-04-guitar', 'minuet-g-anh114-guitar', 'Petzold', 'Minuet in G', 'מינואט בסול מז׳ור', 'BWV Anh. 114', 2, 1894, 'first publication 1894 (catalogue, from memory: check against the edition); guitar setting typeset for the Mutopia Project', ['counterpoint', 'independence'], match=r'anh\. 114')
g(27, 'CarulliF/guitar-skole-no-08', 'carulli-241-5', 'Carulli', 'Andantino', 'אנדנטינו', 'Op. 241 No. 5', 2, 1900, eggers(8, 'c. 1825'), ['independence', 'legato'], ccby='4.0', match=r'no\. 8 :.*241.*5')
g(28, 'SorF/guitar-skole-no-18', 'sor-landler-e', 'Sor', 'Ländler in E', 'לנדלר במי מז׳ור', 'Guitar-Skole No. 18', 2, 1900, eggers(18), ['independence', 'legato'], ccby='3.0', match=r'no\. 18 :.*landler')
g(29, 'CosteN/guitar-skole-no-10', 'coste-menuet-e-minor', 'Coste', 'Menuet (from the 17th century)', 'מנואט (מהמאה ה־17)', 'Guitar-Skole No. 10', 2, 1900, eggers(10), ['independence', 'legato'], ccby='3.0', match=r'no\. 10 :.*menuett')
g(30, 'MertzJK/guitar-skole-no-05', 'mertz-andantino-a-minor', 'Mertz', 'Andantino in A minor', 'אנדנטינו בלה מינור', 'Guitar-Skole No. 5', 2, 1900, eggers(5, 'c. 1848'), ['independence', 'legato'], ccby='3.0', match=r'no\. 5 :.*andantino', timing='flexible')
g(31, 'GalileiV/saltarello', 'galilei-saltarello', 'Galilei', 'Saltarello', 'סלטרלו', 'Fronimo', 2, 1584, 'Fronimo (Venice, 1568; 2nd ed. 1584), from memory', ['counterpoint', 'independence'], essential=False, match=r'saltarello', skip=DROP_D)
g(32, 'KnjzeF/SixStudiesC', 'knize-study-3', 'Kníže', 'Progressive Study No. 3', 'אטיוד מדורג מס׳ 3', 'Six Progressive Studies No. III', 2, 1900, BOIJE, ['scales', 'rest-stroke'], essential=False, type='etude', match=r'no\. iii\b')
# ---- Level 3
g(36, 'GiulianiM/O50/giuliani-op50n12', 'giuliani-50-12', 'Giuliani', 'Le Papillon No. 12', 'הפרפר מס׳ 12', 'Op. 50 No. 12', 3, 1814, 'first publication c. 1814 (from memory); notes from the copy in Statens musikbibliotek (Music Library of Sweden)', ['legato', 'independence'], ccby='3.0', match=r'opus 50 no\. 12\b')
g(37, 'GiulianiM/O50/giuliani-op50n15', 'giuliani-50-15', 'Giuliani', 'Le Papillon No. 15', 'הפרפר מס׳ 15', 'Op. 50 No. 15', 3, 1814, 'first publication c. 1814 (from memory); notes from the copy in Statens musikbibliotek (Music Library of Sweden)', ['slurs', 'legato'], ccby='3.0', match=r'opus 50 no\. 15\b')
g(38, 'GiulianiM/O50/giuliani-op50n19', 'giuliani-50-19', 'Giuliani', 'Le Papillon No. 19', 'הפרפר מס׳ 19', 'Op. 50 No. 19', 3, 1814, 'first publication c. 1814 (from memory); notes from the copy in Statens musikbibliotek (Music Library of Sweden)', ['independence', 'legato'], ccby='3.0', match=r'opus 50 no\. 19\b')
g(39, 'GiulianiM/O50/giuliani-op50n22', 'giuliani-50-22', 'Giuliani', 'Le Papillon No. 22', 'הפרפר מס׳ 22', 'Op. 50 No. 22', 3, 1814, 'first publication c. 1814 (from memory); notes from the copy in Statens musikbibliotek (Music Library of Sweden)', ['velocity', 'rest-stroke'], ccby='3.0', match=r'opus 50 no\. 22\b')
g(40, 'CarcassiM/guitar-skole-no-15', 'carcassi-allegretto-a', 'Carcassi', 'Allegretto in A', 'אלגרטו בלה מז׳ור', 'Guitar-Skole No. 15', 3, 1900, eggers(15), ['independence', 'double-notes'], ccby='3.0', match=r'no\. 15 :.*allegretto')
g(41, 'CarcassiM/guitar-skole-no-22', 'carcassi-allegretto-f', 'Carcassi', 'Allegretto in F', 'אלגרטו בפה מז׳ור', 'Guitar-Skole No. 22', 3, 1900, eggers(22), ['independence', 'legato'], ccby='3.0', match=r'no\. 22 :.*allegretto')
g(42, 'CarulliF/guitar-skole-no-11', 'carulli-valse-d', 'Carulli', 'Tempo di Valse in D', 'בקצב ואלס ברה מז׳ור', 'Guitar-Skole No. 11', 3, 1900, eggers(11), ['shifts', 'independence'], ccby='4.0', match=r'no\. 11 :.*valse')
g(43, 'CosteN/guitar-skole-no-24', 'coste-gavotte-d-minor', 'Coste', 'Gavotte (from the 17th century)', 'גבוט (מהמאה ה־17)', 'Guitar-Skole No. 24', 3, 1900, eggers(24), ['independence', 'staccato'], ccby='3.0', match=r'no\. 24 :.*gavotte')
g(44, 'MertzJK/guitar-skole-no-07', 'mertz-andante-g', 'Mertz', 'Andante (Studies in Style No. 3)', 'אנדנטה (אטיודים בסגנון מס׳ 3)', 'Guitar-Skole No. 7', 3, 1900, eggers(7, 'c. 1848'), ['independence', 'voicing'], ccby='3.0', match=r'no\. 7 :.*andante', timing='flexible')
g(45, 'SanzG/sanz-1', 'sanz-preludio', 'Sanz', 'Preludio', 'פרלודיו', 'Instrucción de música', 3, 1674, 'Instrucción de música sobre la guitarra española (Zaragoza, 1674), from memory', ['counterpoint', 'independence'], essential=False, match=r'preludio')
g(46, 'KnjzeF/SixStudiesE', 'knize-study-5', 'Kníže', 'Progressive Study No. 5', 'אטיוד מדורג מס׳ 5', 'Six Progressive Studies No. V', 3, 1900, BOIJE, ['scales', 'rest-stroke'], essential=False, type='etude', match=r'no\. v\b')
# ---- Level 4
g(48, 'MertzJK/guitar-skole-no-09', 'mertz-adagio-e-minor', 'Mertz', 'Adagio in E minor', 'אדג׳ו במי מינור', 'Guitar-Skole No. 9', 4, 1900, eggers(9, 'c. 1848'), ['voicing', 'legato'], ccby='3.0', match=r'no\. 9 :.*adagio', timing='flexible')
g(49, 'CarcassiM/O60/carcassi-op60-01', 'carcassi-60-01', 'Carcassi', 'Study in C', 'אטיוד בדו מז׳ור', 'Op. 60 No. 1', 4, 1900, SCHOTT, ['scales', 'rest-stroke'], type='etude', match=r'op\. 60 no\. 1\b')
g(50, 'SorF/O35/Sor_Etude_Opus35_14', 'sor-35-14', 'Sor', 'Study in A minor', 'אטיוד בלה מינור', 'Op. 35 No. 14', 4, 1828, 'first publication 1828 (from memory); Mutopia numbering', ['voicing', 'independence'], type='etude', match=r'opus 35, no\. 14')
g(51, 'GiulianiM/O50/giuliani-op50n24', 'giuliani-50-24', 'Giuliani', 'Le Papillon No. 24', 'הפרפר מס׳ 24', 'Op. 50 No. 24', 4, 1814, 'first publication c. 1814 (from memory); notes from the copy in Statens musikbibliotek (Music Library of Sweden)', ['shifts', 'independence'], ccby='3.0', match=r'opus 50 no\. 24\b')
g(52, 'GiulianiM/O50/giuliani-op50n29', 'giuliani-50-29', 'Giuliani', 'Le Papillon No. 29', 'הפרפר מס׳ 29', 'Op. 50 No. 29', 4, 1814, 'first publication c. 1814 (from memory); notes from the copy in Statens musikbibliotek (Music Library of Sweden)', ['velocity', 'scales'], ccby='3.0', match=r'opus 50 no\. 29\b')
g(53, 'GiulianiM/O50/giuliani-op50n32', 'giuliani-50-32', 'Giuliani', 'Le Papillon No. 32', 'הפרפר מס׳ 32', 'Op. 50 No. 32', 4, 1814, 'first publication c. 1814 (from memory); notes from the copy in Statens musikbibliotek (Music Library of Sweden)', ['scales', 'velocity'], ccby='3.0', match=r'opus 50 no\. 32\b')
g(54, 'CarulliF/guitar-skole-no-20', 'carulli-poco-allegro-f', 'Carulli', 'Poco Allegro in F', 'פוקו אלגרו בפה מז׳ור', 'Guitar-Skole No. 20', 4, 1900, eggers(20), ['independence', 'counterpoint'], ccby='4.0', match=r'no\. 20 :.*poco allegro')
g(55, 'CarcassiM/guitar-skole-no-19', 'carcassi-allegretto-e', 'Carcassi', 'Allegretto in E', 'אלגרטו במי מז׳ור', 'Guitar-Skole No. 19', 4, 1900, eggers(19), ['slurs', 'independence'], ccby='3.0', match=r'no\. 19 :.*allegretto')
g(56, 'MertzJK/guitar-skole-no-14', 'mertz-andantino-a', 'Mertz', 'Andantino in A', 'אנדנטינו בלה מז׳ור', 'Guitar-Skole No. 14', 4, 1900, eggers(14, 'c. 1848'), ['independence', 'voicing'], ccby='3.0', match=r'no\. 14 :.*andantino', timing='flexible')
g(57, 'MertzJK/guitar-skole-no-16', 'mertz-moderato-a', 'Mertz', 'Moderato in A', 'מודרטו בלה מז׳ור', 'Guitar-Skole No. 16', 4, 1900, eggers(16, 'c. 1848'), ['independence', 'voicing'], ccby='3.0', match=r'no\. 16 :.*moderato', timing='flexible')
g(58, 'CosteN/guitar-skole-no-23', 'coste-allegro-d-minor', 'Coste', 'Allegro in D minor', 'אלגרו ברה מינור', 'Guitar-Skole No. 23', 4, 1900, eggers(23), ['velocity', 'independence'], ccby='3.0', match=r'no\. 23 :.*allegro')
g(59, 'MilanL/milan-pavan2', 'milan-pavana-2', 'Milán', 'Pavana No. 2', 'פוואנה מס׳ 2', 'El Maestro', 4, 1536, 'El Maestro (Valencia, 1536), from memory', ['counterpoint', 'independence'], essential=False, match=r'pavan 2')
# ---- Level 5
g(64, 'CarcassiM/O60/carcassi-op60-03', 'carcassi-60-03', 'Carcassi', 'Study in A', 'אטיוד בלה מז׳ור', 'Op. 60 No. 3', 5, 1900, SCHOTT, ['arpeggios', 'voicing'], type='etude', match=r'op\. 60, no\. 3\b')
g(65, 'CarcassiM/O60/carcassi-op60-09', 'carcassi-60-09', 'Carcassi', 'Study in A (Allegretto grazioso)', 'אטיוד בלה מז׳ור (אלגרטו גרציוזו)', 'Op. 60 No. 9', 5, 1900, SCHOTT, ['slurs', 'ornaments'], type='etude', match=r'op\. 60, no\. 9\b')
g(66, 'CarcassiM/O59/TwoMinorPreludes', 'carcassi-59-prelude-1', 'Carcassi', 'Prelude in A minor', 'פרלוד בלה מינור', 'Op. 59', 5, 1906, 'Oliver Ditson edition (1906, the Mutopia header), the edition the notes come from; first publication 1836 (from memory)', ['arpeggios', 'shifts'], score=0, match=r'two minor preludes')
g(66, 'CarcassiM/O59/TwoMinorPreludes', 'carcassi-59-prelude-2', 'Carcassi', 'Prelude in E minor', 'פרלוד במי מינור', 'Op. 59', 5, 1906, 'Oliver Ditson edition (1906, the Mutopia header), the edition the notes come from; first publication 1836 (from memory)', ['arpeggios', 'shifts'], score=1, match=r'two minor preludes')
g(67, 'MertzJK/mertz_etude', 'mertz-etude-a-minor', 'Mertz', 'Study in A minor', 'אטיוד בלה מינור', 'Étude', 5, 1900, 'before 1856 (from memory; the Mutopia file names no edition): 1900 used as an upper bound, verify the print year', ['arpeggios', 'repeated-notes'], type='etude', match=r'etude in a minor')
g(69, 'BrahmsJ/O39/brahms-vals3', 'brahms-39-03-guitar', 'Brahms', 'Waltz No. 3 (guitar)', 'ואלס מס׳ 3 (גיטרה)', 'Op. 39 No. 3', 5, 1866, 'first publication 1866 (from memory); guitar transcription placed in the public domain by its Mutopia typesetter', ['independence', 'voicing'], essential=False, timing='flexible', match=r'vals no\. 3\b')
# ---- Level 6
g(74, 'CarcassiM/O60/carcassi-op60-07', 'carcassi-60-07', 'Carcassi', 'Study in A minor', 'אטיוד בלה מינור', 'Op. 60 No. 7', 6, 1900, SCHOTT, ['arpeggios', 'repeated-notes'], type='etude', match=r'op\. 60, no\. 7\b')
g(75, 'CarcassiM/O60/carcassi-op60-08', 'carcassi-60-08', 'Carcassi', 'Study in E', 'אטיוד במי מז׳ור', 'Op. 60 No. 8', 6, 1900, SCHOTT, ['arpeggios', 'slurs'], type='etude', match=r'op\. 60, no\. 8\b')
g(76, 'CarcassiM/O60/carcassi-op60-15', 'carcassi-60-15', 'Carcassi', 'Study No. 15 (Allegro moderato)', 'אטיוד מס׳ 15 (אלגרו מודרטו)', 'Op. 60 No. 15', 6, 1900, SCHOTT, ['arpeggios', 'dynamics'], type='etude', match=r'op\. 60, no\. 15\b')
g(77, 'BachJS/BWV999/Bach_Prelude_BWV999', 'bach-prelude-bwv999', 'Bach', 'Prelude in D minor (guitar)', 'פרלוד ברה מינור (גיטרה)', 'BWV 999', 6, 1843, 'first publication 1843 (from memory); guitar setting placed in the public domain by its Mutopia typesetter', ['broken-chords', 'arpeggios'], match=r'bwv 999', fix=BWV999_FIX)
g(79, 'BrahmsJ/O39/brahms-vals9', 'brahms-39-09-guitar', 'Brahms', 'Waltz No. 9 (guitar)', 'ואלס מס׳ 9 (גיטרה)', 'Op. 39 No. 9', 6, 1866, 'first publication 1866 (from memory); guitar transcription placed in the public domain by its Mutopia typesetter', ['independence', 'voicing'], essential=False, timing='flexible', match=r'vals no\. 9\b')
# ---- Level 7
g(86, 'BachJS/BWV997/bwv997-03sarabande', 'bach-997-sarabande', 'Bach', 'Sarabande, Lute Suite in C minor (guitar, A minor)', 'סרבנדה, סוויטה ללאוטה בדו מינור (גיטרה, לה מינור)', 'BWV 997', 7, 1899, BG, ['held-notes', 'ornaments'], match=r'997: 3\. sarabande')
g(88, 'TarregaF/claro-de-luna', 'tarrega-claro-de-luna', 'Tárrega', 'Claro de Luna (Moonlight Sonata, 1st movement)', 'אור ירח (סונטת אור הירח, פרק ראשון)', 'Op. 27 No. 2', 7, 1885, 'Madrid: Ildefonso Alier, n.d. (plate 5754), c. 1885 per the Mutopia header', ['arpeggios', 'voicing'], essential=False, timing='flexible', match=r'claro de luna', skip=DROP_D)
# ---- Level 8
g(90, 'BachJS/BWV997/bwv997-04gigue', 'bach-997-gigue', 'Bach', 'Gigue, Lute Suite in C minor (guitar, A minor)', 'ז׳יג, סוויטה ללאוטה בדו מינור (גיטרה, לה מינור)', 'BWV 997', 8, 1899, BG, ['counterpoint', 'velocity'], match=r'997: 4\. gigue')
g(94, 'BachJS/BWV997/bwv997-05double', 'bach-997-double', 'Bach', 'Double, Lute Suite in C minor (guitar, A minor)', 'דובל, סוויטה ללאוטה בדו מינור (גיטרה, לה מינור)', 'BWV 997', 8, 1899, BG, ['velocity', 'scales'], match=r'997: 5\. double')
g(95, 'BachJS/BWV997/bwv997-01prelude', 'bach-997-prelude', 'Bach', 'Prelude, Lute Suite in C minor (guitar, A minor)', 'פרלוד, סוויטה ללאוטה בדו מינור (גיטרה, לה מינור)', 'BWV 997', 8, 1899, BG, ['counterpoint', 'independence'], match=r'997: 1\. prelude')
g(96, 'BachJS/BWV997/bwv997-02fuga', 'bach-997-fuga', 'Bach', 'Fugue, Lute Suite in C minor (guitar, A minor)', 'פוגה, סוויטה ללאוטה בדו מינור (גיטרה, לה מינור)', 'BWV 997', 8, 1899, BG, ['counterpoint', 'independence'], match=r'997: 2\. fuga')
