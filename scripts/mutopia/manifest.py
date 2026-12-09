"""The catalogue rows (docs/CLASSICAL-CATALOGUE-2026-12-01.md) for the downloaded Mutopia files: names, level, tags,
rights record. One entry per library item (a folder + score index)."""

C = {  # composer key -> (en, he, born, died, period)
    'Beethoven': ('Ludwig van Beethoven', 'לודוויג ון בטהובן', 1770, 1827, 'classical'),
    'Petzold': ('Christian Petzold', 'כריסטיאן פצולד', 1677, 1733, 'baroque'),
    'Anon': ('Anonymous (Notebook for Anna Magdalena Bach)', 'אלמוני (המחברת לאנה מגדלנה באך)', None, 1800, 'baroque'),
    'Bach': ('Johann Sebastian Bach', 'יוהאן סבסטיאן באך', 1685, 1750, 'baroque'),
    'Mozart': ('Wolfgang Amadeus Mozart', 'וולפגנג אמדאוס מוצרט', 1756, 1791, 'classical'),
    'Burgmüller': ('Friedrich Burgmüller', 'פרידריך בורגמילר', 1806, 1874, 'romantic'),
    'Tchaikovsky': ('Pyotr Ilyich Tchaikovsky', 'פיוטר איליץ׳ צ׳ייקובסקי', 1840, 1893, 'romantic'),
    'Clementi': ('Muzio Clementi', 'מוציו קלמנטי', 1752, 1832, 'classical'),
    'Kuhlau': ('Friedrich Kuhlau', 'פרידריך קוהלאו', 1786, 1832, 'classical'),
    'Schumann': ('Robert Schumann', 'רוברט שומאן', 1810, 1856, 'romantic'),
    'Satie': ('Erik Satie', 'אריק סאטי', 1866, 1925, 'modern'),
    'Chopin': ('Frédéric Chopin', 'פרדריק שופן', 1810, 1849, 'romantic'),
    'Schubert': ('Franz Schubert', 'פרנץ שוברט', 1797, 1828, 'romantic'),
    'Mendelssohn': ('Felix Mendelssohn', 'פליקס מנדלסון', 1809, 1847, 'romantic'),
    'Joplin': ('Scott Joplin', 'סקוט ג׳ופלין', 1868, 1917, 'jazz-roots'),
    'Rameau': ('Jean-Philippe Rameau', 'ז׳אן-פיליפ ראמו', 1683, 1764, 'baroque'),
    'Debussy': ('Claude Debussy', 'קלוד דביסי', 1862, 1918, 'impressionist'),
    'Grieg': ('Edvard Grieg', 'אדוורד גריג', 1843, 1907, 'romantic'),
    'Brahms': ('Johannes Brahms', 'יוהנס ברהמס', 1833, 1897, 'romantic'),
    'Liszt': ('Franz Liszt', 'פרנץ ליסט', 1811, 1886, 'romantic'),
    'Czerny': ('Carl Czerny', 'קרל צ׳רני', 1791, 1857, 'romantic'),
    'Scriabin': ('Alexander Scriabin', 'אלכסנדר סקריאבין', 1872, 1915, 'romantic'),
    'Handel': ('George Frideric Handel', 'גאורג פרידריך הנדל', 1685, 1759, 'baroque'),
    'Scarlatti': ('Domenico Scarlatti', 'דומניקו סקרלטי', 1685, 1757, 'baroque'),
    'Behr': ('Franz Behr', 'פרנץ בהר', 1837, 1898, 'romantic'),
    'Bartók': ('Béla Bartók', 'בלה ברטוק', 1881, 1945, 'modern'),
}

ITEMS = []


def item(folder, id, ck, en, he, cat, level, pub, tags, essential=True, type='piece', family=None, timing=None,
         score=0, ly=None, ccby=False, levelBasis='catalogue', match=None, **kw):
    # kw (2026-12-08 rows): pubBasis (what `pub` rests on, written into the record), levelNote (the level's basis,
    # written into the record's levelBasis: "≈ ABRSM grade N (from memory, unverified)" …)
    ITEMS.append(dict(folder=folder, id=id, ck=ck, en=en, he=he, cat=cat, level=level, pub=pub, tags=tags,
                      essential=essential, type=type, family=family, timing=timing, score=score, ly=ly, ccby=ccby,
                      levelBasis=levelBasis, match=match, **kw))


# ---- Level 0
item('BeethovenLv/ode', 'ode-to-joy-setting', 'Beethoven', 'Ode to Joy (simple setting)', 'אודה לשמחה (עיבוד פשוט)', 'Op. 125', 0, 1826, ['five-finger', 'legato'], skip='edition rule (2026-12-08): the Mutopia source line says only "Various" (a modern setting, no edition of 1930 or earlier)')
# ---- Level 1
item('BachJS/BWVAnh114/anna-magdalena-04', 'minuet-g-anh114', 'Petzold', 'Minuet in G', 'מינואט בסול מז׳ור', 'BWV Anh. 114', 1, 1894, ['independence', 'five-finger', 'legato'])
item('BachJS/BWVAnh115/anna-magdalena-05', 'minuet-g-minor-anh115', 'Petzold', 'Minuet in G minor', 'מינואט בסול מינור', 'BWV Anh. 115', 1, 1894, ['independence', 'staccato'])
item('BachJS/BWVAnh113/anna-magdalena-03', 'minuet-f-anh113', 'Anon', 'Minuet in F', 'מינואט בפה מז׳ור', 'BWV Anh. 113', 1, 1894, ['independence', 'legato'])
item('BachJS/BWVAnh126/anna-magdalena-22', 'musette-d-anh126', 'Anon', 'Musette in D', 'מוזט ברה מז׳ור', 'BWV Anh. 126', 1, 1894, ['leaps', 'held-notes'])
item('MozartWA/KV2/menuet_k2', 'mozart-minuet-f-k2', 'Mozart', 'Minuet in F', 'מינואט בפה מז׳ור', 'K. 2', 1, 1828, ['independence', 'legato'], essential=False)
# ---- Level 2
item('BurgmullerJFF/O100/25EF-01', 'burgmuller-100-01', 'Burgmüller', 'La Candeur (Sincerity)', 'כנות', 'Op. 100 No. 1', 2, 1851, ['broken-chords', 'legato', 'voicing'], type='etude', family='arpeggios', timing='flexible')
item('BurgmullerJFF/O100/25EF-02', 'burgmuller-100-02', 'Burgmüller', 'Arabesque', 'ערבסקה', 'Op. 100 No. 2', 2, 1851, ['five-finger', 'velocity', 'staccato'], type='etude', family='fingers')
item('BurgmullerJFF/O100/25EF-03', 'burgmuller-100-03', 'Burgmüller', 'Pastorale', 'פסטורל', 'Op. 100 No. 3', 2, 1851, ['double-notes', 'legato', 'ornaments'], type='etude', family='advanced')
item('BurgmullerJFF/O100/25EF-05', 'burgmuller-100-05', 'Burgmüller', 'Innocence', 'תמימות', 'Op. 100 No. 5', 2, 1851, ['scales', 'legato'], type='etude', family='scales')
item('TchaikovskyPI/O39/01MorningPrayer', 'tchaikovsky-39-01', 'Tchaikovsky', 'Morning Prayer', 'תפילת בוקר', 'Op. 39 No. 1', 2, 1878, ['held-notes', 'legato', 'voicing'], timing='flexible')
item('TchaikovskyPI/O39/05MarchOfTheWoodenSoldiers', 'tchaikovsky-39-05', 'Tchaikovsky', 'March of the Wooden Soldiers', 'מצעד חיילי העץ', 'Op. 39 No. 5', 2, 1878, ['staccato', 'dynamics'])
item('BachJS/BWVAnh119/BWV-119', 'polonaise-g-minor-anh119', 'Anon', 'Polonaise in G minor', 'פולונז בסול מינור', 'BWV Anh. 119', 2, 1894, ['independence', 'legato'])
item('BachJS/BWVAnh120/BWV-120', 'minuet-a-minor-anh120', 'Anon', 'Minuet in A minor', 'מינואט בלה מינור', 'BWV Anh. 120', 2, 1894, ['independence', 'legato'], essential=False)
item('BachJS/BWVAnh121/BWV-121', 'minuet-c-minor-anh121', 'Anon', 'Minuet in C minor', 'מינואט בדו מינור', 'BWV Anh. 121', 2, 1894, ['independence', 'legato'], essential=False)
# ---- Level 3
item('ClementiM/O36/sonatina-1', 'clementi-36-1-i', 'Clementi', 'Sonatina in C, 1st movement (Allegro)', 'סונטינה בדו מז׳ור, פרק ראשון (אלגרו)', 'Op. 36 No. 1', 3, 1797, ['scales', 'alberti', 'staccato'], score=0)
item('ClementiM/O36/sonatina-1', 'clementi-36-1-ii', 'Clementi', 'Sonatina in C, 2nd movement (Andante)', 'סונטינה בדו מז׳ור, פרק שני (אנדנטה)', 'Op. 36 No. 1', 3, 1797, ['legato', 'voicing'], score=1)
item('ClementiM/O36/sonatina-1', 'clementi-36-1-iii', 'Clementi', 'Sonatina in C, 3rd movement (Vivace)', 'סונטינה בדו מז׳ור, פרק שלישי (ויוואצ׳ה)', 'Op. 36 No. 1', 3, 1797, ['scales', 'broken-chords', 'staccato'], score=2)
item('TchaikovskyPI/O39/16OldFrenchSong', 'tchaikovsky-39-16', 'Tchaikovsky', 'Old French Song', 'שיר צרפתי עתיק', 'Op. 39 No. 16', 3, 1878, ['held-notes', 'legato', 'voicing'], timing='flexible')
# 2026-12-08 edition check of BWV 926: OMR of the BGA vol. 36 scan (pp. 122-123) against these notes, every differing
# bar looked at by hand in the BGA scan and in Steingräber 1889 (Bischoff). Both prints agree with each other and differ
# from the Mutopia file in four bars; the scan is followed (build.py apply_fix).
_N = '<voice>1</voice><staff>2</staff></note>'
BWV926_FIX = dict(
    xml=[('<step>A</step><octave>3</octave></pitch><duration>2</duration><voice>1</voice><staff>1</staff></note><backup><duration>2</duration></backup><note><pitch><step>C</step><alter>1</alter><octave>3</octave>',
          '<step>A</step><octave>3</octave></pitch><duration>2</duration><voice>1</voice><staff>1</staff></note><backup><duration>2</duration></backup><note><pitch><step>C</step><alter>1</alter><octave>2</octave>'),
         ('<note><pitch><step>D</step><octave>3</octave></pitch><duration>4</duration>' + _N + '<backup><duration>3</duration></backup>',
          '<note><pitch><step>D</step><octave>2</octave></pitch><duration>4</duration>' + _N + '<backup><duration>3</duration></backup>'),
         ('<note><pitch><step>D</step><octave>3</octave></pitch><duration>2</duration>' + _N + '<note><pitch><step>B</step><octave>2</octave></pitch><duration>2</duration>' + _N,
          '<note><pitch><step>D</step><octave>3</octave></pitch><duration>1</duration>' + _N + '<note><pitch><step>C</step><octave>3</octave></pitch><duration>1</duration>' + _N
          + '<note><pitch><step>B</step><alter>-1</alter><octave>2</octave></pitch><duration>1</duration>' + _N + '<note><pitch><step>A</step><octave>2</octave></pitch><duration>1</duration>' + _N),
         ('<step>D</step><octave>5</octave></pitch><duration>2</duration><voice>1</voice><staff>1</staff></note><backup><duration>2</duration></backup><note><pitch><step>G</step><octave>2</octave>',
          '<step>D</step><octave>5</octave></pitch><duration>2</duration><voice>1</voice><staff>1</staff></note><backup><duration>2</duration></backup><note><pitch><step>A</step><octave>2</octave>')],
    expected=[('113', [49], [(37, '113', '1')]), ('114', [50], [(38, '114', '1')]),
              ('128', [50], [(50, '128', '1/4'), (48, '513/4', '1/4')]), ('257/2', [47], [(46, '257/2', '1/4'), (45, '515/4', '1/4')]),
              ('263/2', [43], [(45, '263/2', '1/2')])],
    edition='EDITION-CHECKED (2026-12-08) against the Bach-Gesellschaft edition vol. 36 (Breitkopf & Härtel, 1890), Zwölf '
            'kleine Praeludien No. 5, printed pp. 122-123, scan from archive.org bach-gesellschaft-ausgabe (Public Domain '
            'Mark), and Steingräber, Kleine Präludien und Fughetten (ed. Hans Bischoff, 1889), IMSLP #343260 scan (public '
            'domain): an optical reading of the BGA scan was compared with these notes and every differing bar was looked '
            'at by hand in both prints. The two prints agree with each other and differ from the Mutopia file in four bars, '
            'where the scan is followed: bar 38, left hand, third beat C sharp 2 (Mutopia C sharp 3); bar 39, left hand, '
            'D2 (Mutopia D3); bar 43, left hand, third beat four sixteenths D3 C3 B flat 2 A2 (Mutopia two eighths D3 '
            'B2); bar 44, left hand, last note A2 (Mutopia G2).',
)
item('BachJS/BWV926/bach-praeludium-02', 'bach-little-prelude-d-minor', 'Bach', 'Little Prelude in D minor', 'פרלוד קטן ברה מינור', 'BWV 926', 3, 1843, ['broken-chords', 'held-notes', 'independence'], fix=BWV926_FIX)
item('BurgmullerJFF/O100/25EF-06', 'burgmuller-100-06', 'Burgmüller', 'Progrès (Progress)', 'התקדמות', 'Op. 100 No. 6', 3, 1851, ['scales', 'double-notes'], type='etude', family='scales')
item('BurgmullerJFF/O100/25EF-11', 'burgmuller-100-11', 'Burgmüller', 'La Bergeronnette (The Wagtail)', 'הנחליאלית', 'Op. 100 No. 11', 3, 1851, ['velocity', 'staccato'], type='etude', family='fingers')
item('KuhlauF/O20/sonatine-1-rondo', 'kuhlau-20-1-iii', 'Kuhlau', 'Sonatina in C, 3rd movement (Rondo)', 'סונטינה בדו מז׳ור, פרק שלישי (רונדו)', 'Op. 20 No. 1', 3, 1820, ['scales', 'alberti'], essential=False)
# ---- Level 4
item('BurgmullerJFF/O100/25EF-15', 'burgmuller-100-15', 'Burgmüller', 'Ballade', 'בלדה', 'Op. 100 No. 15', 4, 1851, ['staccato', 'voicing', 'dynamics'], type='etude', family='k-indep')
item('BurgmullerJFF/O100/25EF-09', 'burgmuller-100-09', 'Burgmüller', 'La Chasse (The Hunt)', 'הציד', 'Op. 100 No. 9', 4, 1851, ['hand-crossing', 'repeated-notes', 'staccato'], type='etude', family='advanced')
item('BurgmullerJFF/O100/25EF-18', 'burgmuller-100-18', 'Burgmüller', 'Inquiétude (Restlessness)', 'אי-שקט', 'Op. 100 No. 18', 4, 1851, ['broken-chords', 'staccato'], type='etude', family='arpeggios')
# 2026-12-08 edition check of BWV 928: read bar by bar by eye in the BGA vol. 36 scan (No. 9, pp. 124-125; the OMR of
# this page was unusable), every doubtful spot compared with Steingräber 1889. Both prints agree; six spots differ from
# the Mutopia file and the scan is followed.
_S1 = '<voice>2</voice><staff>1</staff></note>'
BWV928_FIX = dict(
    xml=[('<duration>3</duration></backup><note><pitch><step>G</step><octave>4</octave></pitch><duration>4</duration><voice>2</voice>',
          '<duration>3</duration></backup><note><pitch><step>G</step><alter>1</alter><octave>4</octave></pitch><duration>4</duration><voice>2</voice>'),
         ('<note><pitch><step>B</step><alter>-1</alter><octave>3</octave></pitch><duration>1</duration>' + _N + '<note><pitch><step>A</step><octave>3</octave></pitch><duration>1</duration>' + _N + '</measure>',
          '<note><pitch><step>D</step><octave>4</octave></pitch><duration>1</duration>' + _N + '<note><pitch><step>A</step><octave>3</octave></pitch><duration>1</duration>' + _N + '</measure>'),
         ('<note><pitch><step>G</step><octave>4</octave></pitch><duration>1</duration>' + _S1 + '<note><chord/><pitch><step>D</step><octave>5</octave></pitch><duration>1</duration>' + _S1
          + '<backup><duration>1</duration></backup><note><pitch><step>B</step><alter>-1</alter><octave>3</octave></pitch><duration>1</duration>' + _N
          + '<note><rest/><duration>15</duration>' + _S1 + '<backup><duration>15</duration></backup>',
          '<note><pitch><step>G</step><octave>4</octave></pitch><duration>2</duration>' + _S1 + '<note><chord/><pitch><step>D</step><octave>5</octave></pitch><duration>2</duration>' + _S1
          + '<note><rest/><duration>14</duration>' + _S1 + '<backup><duration>16</duration></backup>'
          + '<note><pitch><step>B</step><alter>-1</alter><octave>3</octave></pitch><duration>1</duration>' + _N),
         ('<note><pitch><step>D</step><octave>4</octave></pitch><duration>2</duration>' + _S1 + '<note><chord/><pitch><step>G</step><octave>4</octave></pitch><duration>2</duration>',
          '<note><pitch><step>G</step><octave>4</octave></pitch><duration>2</duration>' + _S1 + '<note><chord/><pitch><step>D</step><octave>5</octave></pitch><duration>2</duration>'),
         ('<step>G</step><octave>4</octave></pitch><duration>2</duration>' + _S1 + '<note><chord/><pitch><step>C</step><octave>5</octave></pitch><duration>2</duration>' + _S1
          + '<backup><duration>2</duration></backup><note><pitch><step>A</step><octave>2</octave>',
          '<step>G</step><octave>4</octave></pitch><duration>2</duration>' + _S1 + '<note><chord/><pitch><step>C</step><octave>5</octave></pitch><duration>2</duration>' + _S1
          + '<backup><duration>2</duration></backup><note><pitch><step>C</step><octave>3</octave>'),
         ('<step>B</step><alter>-1</alter><octave>4</octave></pitch><duration>1</duration><voice>1</voice><staff>1</staff></note><backup><duration>1</duration></backup>'
          '<note><rest/><duration>7</duration>' + _S1 + '<backup><duration>7</duration></backup>',
          '<step>B</step><alter>-1</alter><octave>4</octave></pitch><duration>1</duration><voice>1</voice><staff>1</staff></note><backup><duration>1</duration></backup>'
          '<note><rest/><duration>5</duration>' + _S1 + '<note><pitch><step>E</step><octave>4</octave></pitch><duration>2</duration>' + _S1
          + '<note><chord/><pitch><step>A</step><octave>4</octave></pitch><duration>2</duration>' + _S1 + '<backup><duration>7</duration></backup>')],
    expected=[('63', [67], [(68, '63', '1')]), ('143/2', [58], [(62, '143/2', '1/4')]),
              ('72', [67, 74], [(67, '72', '1/2'), (74, '72', '1/2')]), ('77', [62], [(74, '77', '1/2')]),
              ('155/2', [45], [(48, '155/2', '1/4')]), ('167/2', [72], [(64, '167/2', '1/2'), (69, '167/2', '1/2'), (72, '167/2', '1/2')])],
    edition='EDITION-CHECKED (2026-12-08) against the Bach-Gesellschaft edition vol. 36 (Breitkopf & Härtel, 1890), Zwölf '
            'kleine Praeludien No. 9, printed pp. 124-125, scan from archive.org bach-gesellschaft-ausgabe (Public Domain Mark), and Steingräber, '
            'Kleine Präludien und Fughetten (ed. Hans Bischoff, 1889), IMSLP #343260 scan (public domain): every bar was '
            'read by eye in the BGA scan and every doubtful spot was compared with Steingräber. The two prints agree with '
            'each other and differ from the Mutopia file in six spots, where the scan is followed: bar 16, fourth beat, '
            'inner voice G sharp 4 (Mutopia G4; the sharp from earlier in the bar still holds); bar 18, left hand, '
            'second-last sixteenth D4 (Mutopia B flat 3); bar 19, first beat, inner voice G4 and D5 an eighth (Mutopia a '
            'sixteenth); bar 20, second beat, chord G4 D5 F5 (Mutopia D4 G4 F5); bar 20, left hand, seventh sixteenth C3 '
            '(Mutopia A2); bar 21, fourth beat, chord E4 A4 C5 (Mutopia C5 alone).',
)
item('BachJS/BWV928/bach-praeludium-10', 'bach-little-prelude-f', 'Bach', 'Little Prelude in F', 'פרלוד קטן בפה מז׳ור', 'BWV 928', 4, 1843, ['scales', 'independence'], fix=BWV928_FIX)
item('KuhlauF/O20/sonatine-1-allegro', 'kuhlau-20-1-i', 'Kuhlau', 'Sonatina in C, 1st movement (Allegro)', 'סונטינה בדו מז׳ור, פרק ראשון (אלגרו)', 'Op. 20 No. 1', 4, 1820, ['scales', 'alberti'])
# ---- Level 5
item('BachJS/BWV779/bach-invention-08', 'bach-invention-08', 'Bach', 'Invention No. 8 in F', 'אינוונציה מס׳ 8 בפה מז׳ור', 'BWV 779', 5, 1801, ['counterpoint', 'independence', 'broken-chords'])
item('BachJS/BWV775/bach-invention-04', 'bach-invention-04', 'Bach', 'Invention No. 4 in D minor', 'אינוונציה מס׳ 4 ברה מינור', 'BWV 775', 5, 1801, ['counterpoint', 'scales'])
item('BachJS/BWV784/bach-invention-13', 'bach-invention-13', 'Bach', 'Invention No. 13 in A minor', 'אינוונציה מס׳ 13 בלה מינור', 'BWV 784', 5, 1801, ['counterpoint', 'broken-chords', 'independence'])
item('SchumannR/O15/SchumannOp15No01', 'schumann-15-01', 'Schumann', 'Of Foreign Lands and Peoples', 'על ארצות ואנשים זרים', 'Op. 15 No. 1', 5, 1839, ['voicing', 'independence', 'legato'], timing='flexible')
item('SatieE/gymnopedie_1', 'satie-gymnopedie-1', 'Satie', 'Gymnopédie No. 1', 'ג׳ימנופדיה מס׳ 1', 'Gymnopédie No. 1', 5, 1888, ['leaps', 'pedal', 'legato'], timing='flexible', skip='edition rule (2026-12-08): the Mutopia source is a Dover edition (post-1930 reprint house); waits for a check against the 1888 Dupont / Baudoux print')
item('ChopinFF/O28/Chop-28-7', 'chopin-28-07', 'Chopin', 'Prelude in A', 'פרלוד בלה מז׳ור', 'Op. 28 No. 7', 5, 1839, ['voicing', 'pedal'], timing='flexible')
item('ChopinFF/O28/Chop-28-4', 'chopin-28-04', 'Chopin', 'Prelude in E minor', 'פרלוד במי מינור', 'Op. 28 No. 4', 5, 1839, ['voicing', 'pedal', 'dynamics'], timing='flexible')
item('ChopinFF/O28/Chop-28-20', 'chopin-28-20', 'Chopin', 'Prelude in C minor', 'פרלוד בדו מינור', 'Op. 28 No. 20', 5, 1839, ['voicing', 'dynamics', 'pedal'], timing='flexible')
# ---- Level 6
item('BeethovenLv/WoO59/fur_Elise_WoO59', 'fur-elise-full', 'Beethoven', 'Für Elise', 'לאליזה', 'WoO 59', 6, 1867, ['broken-chords', 'pedal', 'repeated-notes'])
item('ChopinFF/O69/w10-h-moll-cfi', 'chopin-69-2', 'Chopin', 'Waltz in B minor', 'ואלס בסי מינור', 'Op. 69 No. 2', 6, 1855, ['leaps', 'ornaments', 'rubato'], timing='flexible')
item('SchubertF/D780/MomentsNo3', 'schubert-d780-3', 'Schubert', 'Moment musical in F minor', 'רגע מוזיקלי בפה מינור', 'D. 780 No. 3', 6, 1828, ['staccato', 'dynamics'])
item('BachJS/BWV785/bach-invention-14', 'bach-invention-14', 'Bach', 'Invention No. 14 in B♭', 'אינוונציה מס׳ 14 בסי במול מז׳ור', 'BWV 785', 6, 1801, ['counterpoint', 'independence', 'velocity'])
item('Mendelssohn-BartholdyF/O30/LiederOhneWorte_-_Op30_No6', 'mendelssohn-30-6', 'Mendelssohn', 'Venetian Gondola Song', 'שיר גונדולה ונציאני', 'Op. 30 No. 6', 6, 1835, ['voicing', 'pedal', 'legato'], timing='flexible')
item('SchumannR/O15/SchumannOp15No07', 'schumann-15-07', 'Schumann', 'Träumerei (Dreaming)', 'טרוימריי (חלום בהקיץ)', 'Op. 15 No. 7', 6, 1839, ['voicing', 'pedal', 'rubato'], timing='flexible')
item('BeethovenLv/O49/LVB_Sonate_49no2_1', 'beethoven-49-2-i', 'Beethoven', 'Sonata in G, 1st movement', 'סונטה בסול מז׳ור, פרק ראשון', 'Op. 49 No. 2', 6, 1805, ['scales', 'alberti'])
item('JoplinS/entertainer', 'joplin-entertainer', 'Joplin', 'The Entertainer', 'המבדר', 'The Entertainer (1902)', 6, 1902, ['leaps', 'octaves'], essential=False)
# ---- Level 7
item('MozartWA/KV574/k574', 'mozart-gigue-k574', 'Mozart', 'Gigue in G', 'ז׳יג בסול מז׳ור', 'K. 574', 7, 1789, ['counterpoint', 'independence'])
item('RameauJP/sauvages', 'rameau-les-sauvages', 'Rameau', 'Les Sauvages', 'הפראים', 'Nouvelles suites (1728)', 7, 1728, ['independence', 'ornaments'])
item('DebussyC/L66/debussy_Arabesque_1', 'debussy-arabesque-1', 'Debussy', 'Arabesque No. 1', 'ערבסקה מס׳ 1', 'L. 66 No. 1', 7, 1891, ['broken-chords', 'pedal', 'rubato'], timing='flexible')
item('BachJS/BWV846/wtk1-prelude1', 'wtc1-prelude-c', 'Bach', 'Prelude in C (complete)', 'פרלוד בדו מז׳ור (שלם)', 'BWV 846', 7, 1801, ['broken-chords', 'held-notes', 'legato'])
item('BachJS/BWV847/bwv847a', 'wtc1-prelude-c-minor', 'Bach', 'Prelude in C minor (complete)', 'פרלוד בדו מינור (שלם)', 'BWV 847', 7, 1801, ['velocity', 'broken-chords', 'independence'])
item('ChopinFF/O28/Chop-28-15', 'chopin-28-15', 'Chopin', 'Prelude in D♭ ("Raindrop")', 'פרלוד ברה במול מז׳ור („טיפת הגשם”)', 'Op. 28 No. 15', 7, 1839, ['repeated-notes', 'voicing', 'pedal'], essential=False, timing='flexible')
item('GriegE/O54/Troldtog', 'grieg-54-3', 'Grieg', 'March of the Dwarfs', 'מצעד הגמדים', 'Op. 54 No. 3', 7, 1891, ['staccato', 'leaps'], essential=False)
# ---- Level 8
item('BeethovenLv/O13/pathetique-2', 'beethoven-13-ii', 'Beethoven', 'Sonata "Pathétique", 2nd movement', 'סונטה „פתטית”, פרק שני', 'Op. 13', 8, 1799, ['voicing', 'legato', 'pedal'])
item('SchubertF/D935/SchubertF-D935-2-Impromptu', 'schubert-d935-2', 'Schubert', 'Impromptu in A♭', 'אימפרומפטו בלה במול מז׳ור', 'D. 935 No. 2', 8, 1839, ['voicing', 'dynamics'])
item('SchumannR/O28/romanze-op28-2', 'schumann-28-2', 'Schumann', 'Romance in F♯', 'רומנסה בפה דיאז מז׳ור', 'Op. 28 No. 2', 8, 1840, ['voicing', 'independence', 'pedal'], timing='flexible')
item('TchaikovskyPI/O37/Tschaikowsky-op37.1', 'tchaikovsky-37a-01', 'Tchaikovsky', 'January ("By the Fireside")', 'ינואר („ליד האח”)', 'Op. 37a No. 1', 8, 1876, ['voicing', 'rubato', 'pedal'], timing='flexible')
item('JoplinS/maple', 'joplin-maple-leaf', 'Joplin', 'Maple Leaf Rag', 'רגטיים עלה האדר', 'Maple Leaf Rag (1899)', 8, 1899, ['leaps', 'octaves'])
item('MozartWA/KV331/KV331_3_RondoAllaTurca', 'mozart-331-iii', 'Mozart', 'Sonata in A, 3rd movement (Alla Turca)', 'סונטה בלה מז׳ור, פרק שלישי (אלה טורקה)', 'K. 331', 8, 1784, ['octaves', 'broken-chords', 'velocity'])
for i, (fd, en, he) in enumerate([('KV331_1_1_tema', 'Theme', 'נושא'), ('KV331_1_2_var1', 'Variation 1', 'וריאציה 1'),
                                  ('KV331_1_3_var2', 'Variation 2', 'וריאציה 2'), ('KV331_1_4_var3', 'Variation 3', 'וריאציה 3'),
                                  ('KV331_1_5_var4', 'Variation 4', 'וריאציה 4'), ('KV331_1_6_var5', 'Variation 5', 'וריאציה 5'),
                                  ('KV331_1_7_var6', 'Variation 6', 'וריאציה 6')]):
    item(f'MozartWA/KV331/{fd}', f'mozart-331-i-{"theme" if i == 0 else f"var{i}"}', 'Mozart',
         f'Sonata in A, 1st movement: {en}', f'סונטה בלה מז׳ור, פרק ראשון: {he}', 'K. 331', 8, 1784,
         ['ornaments', 'hand-crossing', 'octaves'] if i else ['ornaments', 'voicing'])
item('BeethovenLv/O13/pathetique-1', 'beethoven-13-i', 'Beethoven', 'Sonata "Pathétique", 1st movement', 'סונטה „פתטית”, פרק ראשון', 'Op. 13', 8, 1799, ['octaves', 'scales', 'dynamics'])
item('BeethovenLv/O13/pathetique-3', 'beethoven-13-iii', 'Beethoven', 'Sonata "Pathétique", 3rd movement (Rondo)', 'סונטה „פתטית”, פרק שלישי (רונדו)', 'Op. 13', 8, 1799, ['scales', 'broken-chords', 'octaves'])
item('ChopinFF/O66/chopin_fantaisie-impromptu', 'chopin-66', 'Chopin', 'Fantaisie-Impromptu', 'פנטזיה-אימפרומפטו', 'Op. 66', 8, 1855, ['velocity', 'independence', 'pedal'], timing='flexible')
item('DebussyC/L75/debussy_Ste_Bergamesq_Clair', 'debussy-clair-de-lune', 'Debussy', 'Clair de lune', 'אור ירח', 'L. 75 No. 3', 8, 1905, ['voicing', 'pedal', 'rubato'], timing='flexible')
item('SchubertF/D899/SchubertF-D899-3-Impromptu', 'schubert-d899-3', 'Schubert', 'Impromptu in G♭', 'אימפרומפטו בסול במול מז׳ור', 'D. 899 No. 3', 8, 1857, ['voicing', 'broken-chords', 'pedal'], timing='flexible')
item('BrahmsJ/O118/intermezzo', 'brahms-118-2', 'Brahms', 'Intermezzo in A', 'אינטרמצו בלה מז׳ור', 'Op. 118 No. 2', 8, 1893, ['voicing', 'rubato', 'pedal'], timing='flexible')
item('GriegE/O65/troldhaugen', 'grieg-65-6', 'Grieg', 'Wedding Day at Troldhaugen', 'יום חתונה בטרולהאוגן', 'Op. 65 No. 6', 8, 1896, ['leaps', 'voicing', 'dynamics'], essential=False)
# (2026-12-08) Mutopia's Partita No. 2 holds only the Sinfonia and the Allemande (not the Sarabande / Rondeaux the
# 12-01 row named; the id was never installed, so it now names the Sinfonia)
item('BachJS/BWV826/2-Partita', 'bach-partita-2', 'Bach', 'Partita No. 2 in C minor: Sinfonia', 'פרטיטה מס׳ 2 בדו מינור: סינפוניה', 'BWV 826', 8, 1731, ['independence', 'ornaments', 'velocity'], ly='21title-hub.ly', match=r'no\. 2', pubBasis='Clavier-Übung I (Leipzig, 1731), from memory; notes from the Mutopia edition: Bach-Gesellschaft (1851–1899)', levelNote='≈ ABRSM grade 8 / diploma (from memory, unverified)')
item('BachJS/BWV826/2-Partita', 'bach-partita-2-allemande', 'Bach', 'Partita No. 2 in C minor: Allemande', 'פרטיטה מס׳ 2 בדו מינור: אלמנד', 'BWV 826', 8, 1731, ['counterpoint', 'independence'], essential=False, ly='22title-hub.ly', match=r'no\. 2', pubBasis='Clavier-Übung I (Leipzig, 1731), from memory; notes from the Mutopia edition: Bach-Gesellschaft (1851–1899)', levelNote='≈ ABRSM grade 8 (from memory, unverified)')

# ---- Burgmüller Op. 100: the rest of the études on Mutopia (placement: common teaching grade, a hint)
for no, en, he, lv, tags, fam in [
        (4, 'La Petite Réunion (The Little Party)', 'המפגש הקטן', 2, ['staccato', 'five-finger'], 'fingers'),
        (7, 'Le Courant limpide (The Clear Stream)', 'הנחל הצלול', 3, ['velocity', 'legato'], 'fingers'),
        (8, 'La Gracieuse (Grace)', 'החיננית', 3, ['ornaments', 'legato'], 'fingers'),
        (10, 'Tendre fleur (Tender Flower)', 'פרח עדין', 3, ['double-notes', 'staccato'], 'advanced'),
        (12, "L'Adieu (Farewell)", 'הפרידה', 4, ['independence', 'voicing'], 'k-indep'),
        (13, 'Consolation', 'נחמה', 3, ['broken-chords', 'voicing'], 'arpeggios'),
        (14, 'La Styrienne', 'הסטיריאנית', 4, ['staccato', 'leaps'], 'advanced'),
        (16, 'Douce plainte (Gentle Lament)', 'קינה רכה', 3, ['independence', 'legato'], 'k-indep'),
        (17, 'La Babillarde (The Chatterbox)', 'הפטפטנית', 4, ['velocity', 'repeated-notes'], 'fingers')]:
    item(f'BurgmullerJFF/O100/25EF-{no:02d}', f'burgmuller-100-{no:02d}', 'Burgmüller', en, he, f'Op. 100 No. {no}', lv,
         1851, tags, essential=False, type='etude', family=fam, levelBasis='common teaching grade')
# ---- Czerny
for no in range(1, 20):
    item(f'CzernyC/Op_821/Czerny_Op_821_No_{no:03d}', f'czerny-821-{no:02d}', 'Czerny', f'Eight-Measure Exercise No. {no}',
         f'תרגיל בן שמונה תיבות מס׳ {no}', f'Op. 821 No. {no}', 1 if no <= 10 else 2, 1850,
         ['velocity', 'five-finger'], essential=False, type='etude', family='fingers', levelBasis='catalogue range 0–2')
for no in range(1, 11):
    item(f'CzernyC/O840/op840-{no}', f'czerny-840-{no:02d}', 'Czerny', f'Melodic Study No. {no}', f'אטיוד מלודי מס׳ {no}',
         f'Op. 840 No. {no}', 2 if no <= 5 else 3, 1850, ['voicing', 'independence'], essential=False, type='etude',
         family='k-indep', levelBasis='catalogue range 1–3')
# ---- Chopin études (catalogue: 8+)
for fd, id, en, he, cat, tags, fam in [
        ('ChopinFF/O10/chp-10-01', 'chopin-10-01', 'Étude in C', 'אטיוד בדו מז׳ור', 'Op. 10 No. 1', ['arpeggios', 'velocity'], 'arpeggios'),
        ('ChopinFF/O10/10-02-i', 'chopin-10-02', 'Étude in A minor', 'אטיוד בלה מינור', 'Op. 10 No. 2', ['velocity', 'independence'], 'fingers'),
        ('ChopinFF/O10/chp-10-05', 'chopin-10-05', 'Étude in G♭ ("Black Keys")', 'אטיוד בסול במול מז׳ור („הקלידים השחורים”)', 'Op. 10 No. 5', ['velocity', 'leaps'], 'fingers'),
        ('ChopinFF/O10/chopin-op-10-09-wfi', 'chopin-10-09', 'Étude in F minor', 'אטיוד בפה מינור', 'Op. 10 No. 9', ['arpeggios', 'velocity'], 'arpeggios'),
        ('ChopinFF/O10/op-10-12-wfi', 'chopin-10-12', 'Étude in C minor ("Revolutionary")', 'אטיוד בדו מינור („המהפכני”)', 'Op. 10 No. 12', ['scales', 'velocity', 'octaves'], 'scales'),
        ('ChopinFF/O25/chopin-op-25-01', 'chopin-25-01', 'Étude in A♭ ("Aeolian Harp")', 'אטיוד בלה במול מז׳ור („נבל איאולי”)', 'Op. 25 No. 1', ['arpeggios', 'voicing', 'pedal'], 'arpeggios'),
        ('ChopinFF/O25/PS-chopin-25-02', 'chopin-25-02', 'Étude in F minor', 'אטיוד בפה מינור', 'Op. 25 No. 2', ['velocity', 'independence'], 'fingers')]:
    item(fd, id, 'Chopin', en, he, cat, 8, 1833 if '10' in cat.split()[1] else 1837, tags, essential=False, type='etude',
         family=fam, timing='flexible', levelBasis='catalogue 8+')
# ---- Étude audit 2026-12-05: what Mutopia still holds of the étude canon (Public Domain headers only).
# Inventions 1, 6, 9 and 12 are CC BY-SA 3.0 on Mutopia (out). Placement is a hint: the library's first inventions
# (4, 8, 13) sit at 5 and No. 14 at 6; No. 10 is usually taught among the first ones, the others after them.
for no, bwv, en, he, lv, tags in [
        (2, 773, 'C minor', 'בדו מינור', 6, ['counterpoint', 'independence']),
        (3, 774, 'D', 'ברה מז׳ור', 6, ['counterpoint', 'velocity']),
        (5, 776, 'E♭', 'במי במול מז׳ור', 6, ['counterpoint', 'ornaments']),
        (7, 778, 'E minor', 'במי מינור', 6, ['counterpoint', 'legato']),
        (10, 781, 'G', 'בסול מז׳ור', 5, ['counterpoint', 'broken-chords']),
        (11, 782, 'G minor', 'בסול מינור', 6, ['counterpoint', 'independence']),
        (15, 786, 'B minor', 'בסי מינור', 6, ['counterpoint', 'independence'])]:
    item(f'BachJS/BWV{bwv}/bach-invention-{no:02d}', f'bach-invention-{no:02d}', 'Bach', f'Invention No. {no} in {en}',
         f'אינוונציה מס׳ {no} {he}', f'BWV {bwv}', lv, 1801, tags, essential=no in (2, 10), levelBasis='common teaching order (hint)')
# the easiest Chopin étude and an early Scriabin étude: the étude rung below Chopin Op. 10 / 25 (8+)
item('ChopinFF/B130/TroisNouvellesEtudes_Chopin_n1', 'chopin-b130-1', 'Chopin', 'Nouvelle Étude No. 1 in F minor',
     'אטיוד חדש מס׳ 1 בפה מינור', 'B. 130 No. 1', 7, 1840, ['independence', 'legato', 'voicing'], essential=False,
     type='etude', family='k-indep', timing='flexible', match=r'nouvelles etudes, no\. 1', levelBasis='below Op. 10 / 25 (hint)')
item('ScriabinA/O2/scriabin_etude_2_1', 'scriabin-2-1', 'Scriabin', 'Étude in C♯ minor', 'אטיוד בדו דיאז מינור',
     'Op. 2 No. 1', 7, 1893, ['double-notes', 'voicing', 'pedal'], essential=False, type='etude', family='advanced',
     timing='flexible', levelBasis='below Op. 10 / 25 (hint)')
# ---- CC BY 3.0 items (owner OK 2026-12-01; placement from common syllabi, a hint)
item('SchumannR/O15/SchumannOp15No02', 'schumann-15-02', 'Schumann', 'A Curious Story', 'סיפור מוזר', 'Op. 15 No. 2', 5, 1839, ['staccato', 'voicing'], essential=False, ccby=True, levelBasis='common syllabus placement')
item('SchumannR/O15/SchumannOp15No03', 'schumann-15-03', 'Schumann', 'Blind Man\'s Buff', 'תופסת', 'Op. 15 No. 3', 6, 1839, ['velocity', 'staccato'], essential=False, ccby=True, levelBasis='common syllabus placement')
item('SchumannR/O15/SchumannOp15No04', 'schumann-15-04', 'Schumann', 'Pleading Child', 'ילד מתחנן', 'Op. 15 No. 4', 4, 1839, ['voicing', 'legato'], essential=False, ccby=True, timing='flexible', levelBasis='common syllabus placement')
item('SchumannR/O15/SchumannOp15No06', 'schumann-15-06', 'Schumann', 'An Important Event', 'אירוע חשוב', 'Op. 15 No. 6', 5, 1839, ['octaves', 'dynamics'], essential=False, ccby=True, levelBasis='common syllabus placement')
item('LisztF/S.172/liszt-consolation-no1', 'liszt-consolation-1', 'Liszt', 'Consolation No. 1 in E', 'נחמה מס׳ 1 במי מז׳ור', 'S. 172 No. 1', 6, 1850, ['voicing', 'pedal'], essential=False, ccby=True, timing='flexible', levelBasis='common syllabus placement')
item('LisztF/S.172/liszt-consolation-no3', 'liszt-consolation-3', 'Liszt', 'Consolation No. 3 in D♭', 'נחמה מס׳ 3 ברה במול מז׳ור', 'S. 172 No. 3', 8, 1850, ['voicing', 'broken-chords', 'pedal'], essential=False, ccby=True, timing='flexible', levelBasis='common syllabus placement')
item('LisztF/S.172/liszt-consolation-no4', 'liszt-consolation-4', 'Liszt', 'Consolation No. 4 in D♭', 'נחמה מס׳ 4 ברה במול מז׳ור', 'S. 172 No. 4', 7, 1850, ['voicing', 'pedal'], essential=False, ccby=True, timing='flexible', levelBasis='common syllabus placement')
item('Mendelssohn-BartholdyF/O19/Lieder-ohne-Worte-Venetianisches-Gondellied-Op19-No6', 'mendelssohn-19-6', 'Mendelssohn', 'Venetian Gondola Song in G minor', 'שיר גונדולה ונציאני בסול מינור', 'Op. 19 No. 6', 6, 1832, ['voicing', 'pedal'], essential=False, ccby=True, timing='flexible', levelBasis='common syllabus placement')
item('ChopinFF/O6/Mazurka-Op6-No1', 'chopin-mazurka-6-1', 'Chopin', 'Mazurka in F♯ minor', 'מזורקה בפה דיאז מינור', 'Op. 6 No. 1', 7, 1832, ['ornaments', 'rubato'], essential=False, ccby=True, timing='flexible', levelBasis='common syllabus placement')
item('ChopinFF/O33/Mazurka-Op33-No1', 'chopin-mazurka-33-1', 'Chopin', 'Mazurka in G♯ minor', 'מזורקה בסול דיאז מינור', 'Op. 33 No. 1', 6, 1838, ['voicing', 'rubato'], essential=False, ccby=True, timing='flexible', levelBasis='common syllabus placement')

# ---- 2026-12-08: Bach first (owner 2026-12-07), then the level gaps, Mozart, the rest. Downloads: the Bach CAND rows of
# .claude/docs-src/pedagogy/bach-mozart-sources.md and the 12-07 rows of repertoire-gaps-piano.md §3. Only rows whose
# Mutopia edition is dated 1930 or earlier (or is the Bach-Gesellschaft, 1851–1899) are listed; the EDITION CHECK rows
# (no source line, "Unknown", undated Peters / Kalmus / Augener / Dover) wait for a check against a pre-1930 scan.
# Every level here is a hint from memory (levelNote), never a checked syllabus placement.
def bg(year, vol=None):
    return f"Bach-Gesellschaft edition{f' vol. {vol}' if vol else ''} ({year}), the dated edition the Mutopia file names"


def lv(n, more=''):
    return f'≈ ABRSM grade {n}{more} (from memory, unverified)'


AMB = 'Anon'
# Level 0–1: the Notebook for Anna Magdalena Bach and Bach's own teaching pieces
item('BachJS/BWVAnh116/anna-magdalena-07', 'minuet-g-anh116', AMB, 'Minuet in G', 'מינואט בסול מז׳ור', 'BWV Anh. 116', 1, 1894, ['independence', 'legato'], pubBasis=bg('1851–1899; Anh. vol. 43, 1894'), levelNote=lv(1))
item('BachJS/BWVAnh117b/BWV-117b', 'polonaise-f-anh117b', AMB, 'Polonaise in F', 'פולונז בפה מז׳ור', 'BWV Anh. 117b', 1, 1894, ['independence', 'staccato'], essential=False, pubBasis=bg(1894, 43), levelNote=lv('1–2'))
item('BachJS/BWVAnh118/BWV-118', 'minuet-b-flat-anh118', AMB, 'Minuet in B♭', 'מינואט בסי במול מז׳ור', 'BWV Anh. 118', 1, 1894, ['independence', 'legato'], essential=False, pubBasis=bg(1894, 43), levelNote=lv('1–2'))
item('BachJS/BWV994/bach-applicatio', 'bach-applicatio-994', 'Bach', 'Applicatio (with Bach\'s own fingering)', 'אפליקציו (באצבוע של באך עצמו)', 'BWV 994', 1, 1890, ['five-finger', 'ornaments', 'legato'], pubBasis='Bach-Gesellschaft edition (1851–1899; the Clavierbüchlein for W. F. Bach), from memory: check the volume year', levelNote=lv(1))
item('BachJS/BWV510/BWV-510', 'bach-gib-dich-zufrieden-510', 'Bach', 'Chorale setting "Gib dich zufrieden" in F', 'עיבוד כוראל „Gib dich zufrieden” בפה מז׳ור', 'BWV 510', 1, 1894, ['legato', 'independence'], essential=False, pubBasis=bg(1894, 43), levelNote=lv('1–2'))
item('BachJS/BWV511/BWV-511', 'bach-gib-dich-zufrieden-511', 'Bach', 'Chorale setting "Gib dich zufrieden" in D minor', 'עיבוד כוראל „Gib dich zufrieden” ברה מינור', 'BWV 511', 2, 1894, ['legato', 'independence'], essential=False, pubBasis=bg(1894, 43), levelNote=lv('1–2'))
item('BachJS/BWV512/BWV-512', 'bach-gib-dich-zufrieden-512', 'Bach', 'Chorale setting "Gib dich zufrieden" in E minor', 'עיבוד כוראל „Gib dich zufrieden” במי מינור', 'BWV 512', 2, 1894, ['legato', 'independence'], essential=False, pubBasis=bg(1894, 43), levelNote=lv('1–2'))
# Level 2
item('BachJS/BWVAnh127/BWV-127', 'march-e-flat-anh127', AMB, 'March in E♭', 'מארש במי במול מז׳ור', 'BWV Anh. 127', 2, 1894, ['leaps', 'staccato'], essential=False, pubBasis=bg(1894, 43), levelNote=lv(2))
item('BachJS/BWVAnh128/BWV-128', 'polonaise-d-minor-anh128', AMB, 'Polonaise in D minor', 'פולונז ברה מינור', 'BWV Anh. 128', 2, 1894, ['independence', 'legato'], essential=False, pubBasis=bg(1894, 43), levelNote=lv(2))
item('BachJS/BWV515/anna-magdalena-20a', 'aria-anh-515', AMB, 'Aria "So oft ich meine Tobackspfeife"', 'אריה „So oft ich meine Tobackspfeife”', 'BWV 515', 2, 1894, ['legato', 'independence'], essential=False, pubBasis='Bach-Gesellschaft edition (1851–1899; Notebook vol. 43, 1894), from memory', levelNote=lv(2))
item('BachJS/BWV516/BWV-516', 'aria-warum-516', AMB, 'Aria "Warum betrübst du dich"', 'אריה „Warum betrübst du dich”', 'BWV 516', 2, 1894, ['legato', 'independence'], essential=False, pubBasis=bg(1894, 43), levelNote=lv(2))
item('BachJS/BWV454/bwv_454', 'bach-schmelli-454', 'Bach', 'Song "Ermuntre dich, mein schwacher Geist" (melody and bass)', 'שיר „Ermuntre dich, mein schwacher Geist” (מנגינה ובס)', 'BWV 454', 2, 1893, ['independence', 'legato'], essential=False, match=r'schmelli', pubBasis="Schemelli's Gesangbuch (1736); notes from Franz Wüllner's edition (1893), the dated edition the Mutopia file names", levelNote=lv(2))
item('BachJS/BWV462/bwv_462', 'bach-schmelli-462', 'Bach', 'Song "Gott, wie groß ist deine Güte" (melody and bass)', 'שיר „Gott, wie groß ist deine Güte” (מנגינה ובס)', 'BWV 462', 2, 1893, ['independence', 'legato'], essential=False, match=r'schmelli', pubBasis="Schemelli's Gesangbuch (1736); notes from Franz Wüllner's edition (1893), the dated edition the Mutopia file names", levelNote=lv(2))
# Level 3
item('BachJS/BWVAnh691/BWV-691', 'bach-chorale-prelude-691', 'Bach', 'Chorale prelude "Wer nur den lieben Gott läßt walten"', 'פרלוד כוראל „Wer nur den lieben Gott läßt walten”', 'BWV 691', 3, 1894, ['ornaments', 'legato', 'independence'], essential=False, pubBasis=bg(1894, 43), levelNote=lv(3))
# Level 4–7: the suites
for mv, en, he, lvl, tags, ess in [('gavotte', 'Gavotte', 'גבוט', 4, ['independence', 'staccato'], True), ('bourree', 'Bourrée', 'בורה', 5, ['independence', 'velocity'], False),
                                   ('loure', 'Loure', 'לור', 5, ['independence', 'ornaments'], False), ('sarabande', 'Sarabande', 'סרבנד', 6, ['ornaments', 'voicing'], False),
                                   ('allemande', 'Allemande', 'אלמנד', 6, ['counterpoint', 'independence'], False), ('courante', 'Courante', 'קוראנט', 7, ['counterpoint', 'velocity'], False),
                                   ('gigue', 'Gigue', 'ז׳יג', 7, ['counterpoint', 'velocity'], False)]:
    item('BachJS/BWV816/french-suite-5', f'bach-french-suite-5-{mv}', 'Bach', f'French Suite No. 5 in G: {en}', f'סוויטה צרפתית מס׳ 5 בסול מז׳ור: {he}', 'BWV 816', lvl, 1863, tags, essential=ess, ly=f'french-suite-5-{mv}.ly', match=r'french suite',
         pubBasis='Bach-Gesellschaft edition (1851–1899; French Suites vol. 13, c. 1863), from memory; the Mutopia file names no edition', levelNote=lv(lvl))
for fd, mid, en, he, lvl in [('bach-english-suite-1-bourree-1', 'english-suite-1-bourree-1', 'English Suite No. 1 in A: Bourrée I', 'סוויטה אנגלית מס׳ 1 בלה מז׳ור: בורה I', 5),
                             ('bach-english-suite-1-bourree-2', 'english-suite-1-bourree-2', 'English Suite No. 1 in A: Bourrée II', 'סוויטה אנגלית מס׳ 1 בלה מז׳ור: בורה II', 5),
                             ('bach-english-suite-2-bourree-1', 'english-suite-2-bourree-1', 'English Suite No. 2 in A minor: Bourrée I', 'סוויטה אנגלית מס׳ 2 בלה מינור: בורה I', 6),
                             ('bach-english-suite-2-bourree-2', 'english-suite-2-bourree-2', 'English Suite No. 2 in A minor: Bourrée II', 'סוויטה אנגלית מס׳ 2 בלה מינור: בורה II', 6),
                             ('bach-english-suite-2-prelude', 'english-suite-2-gigue', 'English Suite No. 2 in A minor: Gigue', 'סוויטה אנגלית מס׳ 2 בלה מינור: ז׳יג', 7)]:
    item(f"BachJS/BWV80{6 if 'suite-1' in fd else 7}/{fd}", f'bach-{mid}', 'Bach', en, he, f"BWV 80{6 if 'suite-1' in fd else 7}", lvl, 1899, ['counterpoint', 'independence'], essential=False, match=r'english suite',
         pubBasis='Bach-Gesellschaft edition (1851–1899): the latest possible year', levelNote=lv(lvl))
# Level 7: the Well-Tempered Clavier preludes (Breitkopf / Bach-Gesellschaft 1866)
WTC_PUB = 'Bach-Gesellschaft edition vol. 14 (Breitkopf & Härtel, 1866), the dated edition the Mutopia file names'
for no, bwv, fd, key, he, lvl, tags in [
        (3, 848, 'bwv848a', 'C♯', 'בדו דיאז מז׳ור', 7, ['velocity', 'independence']), (4, 849, 'bwv849a', 'C♯ minor', 'בדו דיאז מינור', 7, ['counterpoint', 'voicing']),
        (5, 850, 'bwv850a', 'D', 'ברה מז׳ור', 7, ['velocity', 'broken-chords']), (6, 851, 'bwv851a', 'D minor', 'ברה מינור', 7, ['velocity', 'broken-chords']),
        (8, 853, 'bwv853a', 'E♭ minor', 'במי במול מינור', 7, ['voicing', 'ornaments']), (9, 854, 'BWV854_Praeludium_IX_rh', 'E', 'במי מז׳ור', 7, ['counterpoint', 'legato']),
        (10, 855, 'bwv855a', 'E minor', 'במי מינור', 7, ['voicing', 'velocity']), (11, 856, 'BWV856_Praeludium11', 'F', 'בפה מז׳ור', 7, ['counterpoint', 'velocity']),
        (16, 861, 'BWV861_Praeludium16', 'G minor', 'בסול מינור', 7, ['counterpoint', 'ornaments']), (17, 862, 'bach-prelude17', 'A♭', 'בלה במול מז׳ור', 7, ['counterpoint', 'broken-chords']),
        (20, 865, 'BWV865_Praeludium20', 'A minor', 'בלה מינור', 7, ['counterpoint', 'independence'])]:
    item(f'BachJS/BWV{bwv}/{fd}', f'wtc1-prelude-{no:02d}', 'Bach', f'Well-Tempered Clavier I: Prelude No. {no} in {key}', f'הפסנתר המושווה I: פרלוד מס׳ {no} {he}', f'BWV {bwv}', lvl, 1866, tags, essential=no in (6, 10),
         match=rf'(praeludium|prelude)', pubBasis=WTC_PUB, levelNote=lv(7))
for no, bwv, fd, key, he, lvl in [
        (3, 848, 'bwv848b', 'C♯', 'בדו דיאז מז׳ור', 8), (4, 849, 'bwv849b', 'C♯ minor', 'בדו דיאז מינור', 8), (6, 851, 'bwv851_fugue06', 'D minor', 'ברה מינור', 8),
        (8, 853, 'bwv853b', 'D♯ minor', 'ברה דיאז מינור', 8), (10, 855, 'bwv855b', 'E minor', 'במי מינור', 7), (11, 856, 'BWV856_Fugue11', 'F', 'בפה מז׳ור', 8),
        (16, 861, 'BWV861_Fuga16', 'G minor', 'בסול מינור', 8), (17, 862, 'bach-fugue17', 'A♭', 'בלה במול מז׳ור', 8), (20, 865, 'BWV865_Fuga20', 'A minor', 'בלה מינור', 8),
        (24, 869, 'bwv869b', 'B minor', 'בסי מינור', 8)]:
    item(f'BachJS/BWV{bwv}/{fd}', f'wtc1-fugue-{no:02d}', 'Bach', f'Well-Tempered Clavier I: Fugue No. {no} in {key}', f'הפסנתר המושווה I: פוגה מס׳ {no} {he}', f'BWV {bwv}', lvl, 1866, ['counterpoint', 'independence'], essential=False,
         match=r'(fuga|fugue)', pubBasis=WTC_PUB, levelNote=lv(lvl, '+' if lvl == 8 else ''))
for no, bwv, fd, key, he, pub, pb in [(1, 870, 'wtk2prelude1', 'C', 'בדו מז׳ור', 1866, WTC_PUB), (2, 871, 'wtk2-prelude2', 'C minor', 'בדו מינור', 1899, 'Bach-Gesellschaft edition (1851–1899): the latest possible year'),
                                      (6, 875, 'bwv875a', 'D minor', 'ברה מינור', 1866, WTC_PUB)]:
    item(f'BachJS/BWV{bwv}/{fd}', f'wtc2-prelude-{no:02d}', 'Bach', f'Well-Tempered Clavier II: Prelude No. {no} in {key}', f'הפסנתר המושווה II: פרלוד מס׳ {no} {he}', f'BWV {bwv}', 7, pub, ['counterpoint', 'velocity'], essential=False,
         match=r'(praeludium|prelude)', pubBasis=pb, levelNote=lv(7))
# Level 7–8: Partitas (Clavier-Übung I, Leipzig 1731), duets, fantasias, fugues
CU1 = 'Clavier-Übung I (Leipzig, 1731), from memory; notes from the Mutopia edition: Bach-Gesellschaft'
for n, mvs in [(1, [('11', 'praeludium', 'Praeludium', 'פרלודיום', 7), ('12', 'allemande', 'Allemande', 'אלמנד', 7), ('13', 'corrente', 'Corrente', 'קורנטה', 8),
                    ('14', 'sarabande', 'Sarabande', 'סרבנד', 7), ('15', 'menuets', 'Menuets I and II', 'מינואטים I ו-II', 6), ('16', 'gigue', 'Gigue', 'ז׳יג', 8)]),
               (5, [('51', 'praeambulum', 'Praeambulum', 'פראמבולום', 8), ('52', 'allemande', 'Allemande', 'אלמנד', 8), ('53', 'corrente', 'Corrente', 'קורנטה', 8),
                    ('54', 'sarabande', 'Sarabande', 'סרבנד', 8), ('55', 'tempo-di-minuetta', 'Tempo di Minuetta', 'טמפו די מינואטה', 7), ('56', 'passepied', 'Passepied', 'פספייה', 7),
                    ('57', 'gigue', 'Gigue', 'ז׳יג', 8)])]:
    key, khe, bwv = ('B♭', 'בסי במול מז׳ור', 825) if n == 1 else ('G', 'בסול מז׳ור', 829)
    for f, mv, en, he, lvl in mvs:
        item(f'BachJS/BWV{bwv}/{n}-Partita', f'bach-partita-{n}-{mv}', 'Bach', f'Partita No. {n} in {key}: {en}', f'פרטיטה מס׳ {n} {khe}: {he}', f'BWV {bwv}', lvl, 1731, ['counterpoint', 'independence'], essential=n == 1 and mv in ('praeludium', 'menuets'),
             ly=f'{f}title-hub.ly', match=rf'no\. {n}', pubBasis=CU1, levelNote=lv(lvl))
# BWV 827 / 830 here are the early versions in the 1725 Notebook for Anna Magdalena Bach (Bach-Gesellschaft vol. 43,
# 1894): six movements with the notebook's names (Prelude, … Menuet / Tempo di Gavotta), not the 1731 print. The
# movements are read from the full file (its MIDI files are numbered by score: BWV-827.mid, BWV-827-1.mid …).
for n, bwv, key, khe, mvs in [(3, 827, 'A minor', 'בלה מינור', [(0, 'prelude', 'Prelude', 'פרלוד'), (1, 'allemande', 'Allemande', 'אלמנד'), (2, 'courante', 'Courante', 'קוראנט'), (3, 'sarabande', 'Sarabande', 'סרבנד'), (4, 'menuet', 'Menuet', 'מינואט'), (5, 'gigue', 'Gigue', 'ז׳יג')]),
                              (6, 830, 'E minor', 'במי מינור', [(0, 'prelude', 'Prelude', 'פרלוד'), (1, 'allemande', 'Allemande', 'אלמנד'), (2, 'courante', 'Courante', 'קוראנט'), (3, 'sarabande', 'Sarabande', 'סרבנד'), (4, 'tempo-di-gavotta', 'Tempo di Gavotta', 'טמפו די גבוטה'), (5, 'gigue', 'Gigue', 'ז׳יג')])]:
    for f, mv, en, he in mvs:
        item(f'BachJS/BWV{bwv}/BWV-{bwv}', f'bach-partita-{n}-1725-{mv}', 'Bach', f'Partita in {key}, early version (1725 Notebook): {en}', f'פרטיטה {khe}, גרסה מוקדמת (מחברת 1725): {he}', f'BWV {bwv}', 8 if mv not in ('menuet', 'tempo-di-gavotta', 'sarabande') else 7, 1894, ['counterpoint', 'independence'], essential=False,
             ly=f'BWV-{bwv}.ly', score=f, match=r'partita', pubBasis='the early version in the 1725 Notebook for Anna Magdalena Bach; notes from the Bach-Gesellschaft edition vol. 43 (1894), the dated edition the Mutopia file names', levelNote=lv('7–8'))
for no, bwv, fd in [(3, 804, 'Bach-Duet3'), (4, 805, 'Bach-Duet4')]:
    item(f'BachJS/BWV{bwv}/{fd}', f'bach-duetto-{no}', 'Bach', f'Duetto No. {no}', f'דואטו מס׳ {no}', f'BWV {bwv}', 8, 1890, ['counterpoint', 'independence'], essential=False, match=r'duetto',
         pubBasis='Clavier-Übung III (1739), from memory; notes from the Bach-Gesellschaft edition (Ernst Naumann, 1890), the dated edition the Mutopia file names', levelNote=lv(8))
item('BachJS/BWV903/bwv903fan', 'bach-chromatic-fantasia', 'Bach', 'Chromatic Fantasia', 'פנטזיה כרומטית', 'BWV 903', 8, 1890, ['velocity', 'broken-chords', 'rubato'], essential=False, match=r'fantasy', pubBasis='Bach-Gesellschaft edition (1890), the dated edition the Mutopia file names', levelNote=lv(8, '+ / diploma'))
item('BachJS/BWV903/bwv903fug', 'bach-chromatic-fugue', 'Bach', 'Chromatic Fugue', 'פוגה כרומטית', 'BWV 903', 8, 1890, ['counterpoint', 'independence'], essential=False, match=r'fugue', pubBasis='Bach-Gesellschaft edition (1890), the dated edition the Mutopia file names', levelNote=lv(8, '+ / diploma'))
item('BachJS/BWV910/bwv910', 'bach-toccata-910', 'Bach', 'Toccata in F♯ minor', 'טוקטה בפה דיאז מינור', 'BWV 910', 8, 1853, ['counterpoint', 'velocity'], essential=False, match=r'toccata', pubBasis='Bach-Gesellschaft edition (1853), the dated edition the Mutopia file names', levelNote=lv(8, '+ / diploma'))
item('BachJS/BWV895/bwv895', 'bach-prelude-fugue-895-prelude', 'Bach', 'Prelude and Fugue in A minor: Prelude', 'פרלוד ופוגה בלה מינור: פרלוד', 'BWV 895', 6, 1890, ['broken-chords', 'velocity'], essential=False, score=0, match=r'preludio', pubBasis='Bach-Gesellschaft edition (Naumann, 1890), the dated edition the Mutopia file names', levelNote=lv('6–7'))
item('BachJS/BWV895/bwv895', 'bach-prelude-fugue-895-fugue', 'Bach', 'Prelude and Fugue in A minor: Fugue', 'פרלוד ופוגה בלה מינור: פוגה', 'BWV 895', 7, 1890, ['counterpoint', 'independence'], essential=False, score=1, match=r'preludio', pubBasis='Bach-Gesellschaft edition (Naumann, 1890), the dated edition the Mutopia file names', levelNote=lv(7))
item('BachJS/BWV1080/contrapunctusI', 'bach-art-of-fugue-1', 'Bach', 'The Art of Fugue: Contrapunctus I', 'אמנות הפוגה: קונטרפונקטוס I', 'BWV 1080', 8, 1885, ['counterpoint', 'independence', 'legato'], essential=False, match=r'contrapunctus', pubBasis='Breitkopf & Härtel (1885), the dated edition the Mutopia file names', levelNote=lv(8, '+'))
item('BachJS/BWV1079/ricercare', 'bach-ricercar-a-3', 'Bach', 'The Musical Offering: Ricercar a 3', 'המנחה המוזיקלית: ריצ׳רקר לשלושה קולות', 'BWV 1079', 8, 1885, ['counterpoint', 'independence'], essential=False, match=r'ricercare', pubBasis='Breitkopf & Härtel (1885), the dated edition the Mutopia file names', levelNote=lv(8, '+'))
# ---- Level 0–2 gaps (repertoire-gaps-piano.md §3)
item('BehrF/in_may_piano', 'behr-in-may', 'Behr', 'In May', 'במאי', 'In May (Im Mai)', 0, 1903, ['five-finger', 'legato'], match=r'in may', pubBasis='Thiebes-Stierlin Music Co. edition (c. 1903), the dated edition the Mutopia file names', levelNote='≈ a first-year piece, before ABRSM grade 1 (from memory, unverified)')
item('HandelGF/Aylesford/12-menuet', 'handel-menuet-aylesford-12', 'Handel', 'Menuet (Aylesford Pieces)', 'מינואט (קטעי איילספורד)', 'Aylesford Pieces', 1, 1930, ['independence', 'legato'], match=r'menuet', pubBasis='Edition Schott (1930), the dated edition the Mutopia file names', levelNote=lv('1–2'))
item('HandelGF/Aylesford/09-menueti', 'handel-menuet-i-aylesford', 'Handel', 'Menuet I (Aylesford Pieces)', 'מינואט I (קטעי איילספורד)', 'Aylesford Pieces', 1, 1930, ['independence', 'legato'], essential=False, match=r'menuet', pubBasis='Edition Schott (1930), the dated edition the Mutopia file names', levelNote=lv('1–2'))
item('HandelGF/Aylesford/06-impertinence', 'handel-impertinence', 'Handel', 'Impertinence (Aylesford Pieces)', 'חוצפה (קטעי איילספורד)', 'HWV 494', 2, 1930, ['independence', 'staccato'], match=r'impertinence', pubBasis='Edition Schott (1930), the dated edition the Mutopia file names', levelNote=lv('2–3'))
item('KuhlauF/O20/sonatine-1-andante', 'kuhlau-20-1-ii', 'Kuhlau', 'Sonatina in C, 2nd movement (Andante)', 'סונטינה בדו מז׳ור, פרק שני (אנדנטה)', 'Op. 20 No. 1', 3, 1820, ['legato', 'voicing'], essential=False, pubBasis='first edition c. 1820 (from memory); notes from the Mutopia edition: B. Schott\'s Söhne (19th century)', levelNote=lv(3))
item('BeethovenLv/WoO82/menuett_WoO82', 'beethoven-woo82', 'Beethoven', 'Minuet in E♭', 'מינואט במי במול מז׳ור', 'WoO 82', 3, 1865, ['staccato', 'independence'], essential=False, pubBasis='Breitkopf & Härtel complete edition (1862–1865), the dated edition the Mutopia file names', levelNote=lv('3–4'))
item('BeethovenLv/O49/LVB_Sonate_49no2_2', 'beethoven-49-2-ii', 'Beethoven', 'Sonata in G, 2nd movement (Tempo di Menuetto)', 'סונטה בסול מז׳ור, פרק שני (טמפו די מנואטו)', 'Op. 49 No. 2', 4, 1865, ['staccato', 'broken-chords'], pubBasis='Breitkopf & Härtel complete edition (1862–1865), the dated edition the Mutopia file names', levelNote=lv('4–5'))
item('SchumannR/O15/SchumannOp15No05', 'schumann-15-05', 'Schumann', 'Happy Enough (Glückes genug)', 'מאושר דיו', 'Op. 15 No. 5', 4, 1900, ['voicing', 'legato'], essential=False, timing='flexible', match=r'15', pubBasis='"Leichte Stücke" edition (1900), the dated edition the Mutopia file names', levelNote=lv('4–5'))
item('BeethovenLv/O49/LVB_Sonate_49no1_1', 'beethoven-49-1-i', 'Beethoven', 'Sonata in G minor, 1st movement (Andante)', 'סונטה בסול מינור, פרק ראשון (אנדנטה)', 'Op. 49 No. 1', 5, 1865, ['voicing', 'legato'], essential=False, pubBasis='Breitkopf & Härtel complete edition (1862–1865), the dated edition the Mutopia file names', levelNote=lv('5–6'))
item('BeethovenLv/O49/LVB_Sonate_49no1_2', 'beethoven-49-1-ii', 'Beethoven', 'Sonata in G minor, 2nd movement (Rondo)', 'סונטה בסול מינור, פרק שני (רונדו)', 'Op. 49 No. 1', 5, 1865, ['scales', 'staccato'], essential=False, pubBasis='Breitkopf & Härtel complete edition (1862–1865), the dated edition the Mutopia file names', levelNote=lv('5–6'))
item('BartokB/rom_folk_dance_1_bartok', 'bartok-romanian-dance-2', 'Bartók', 'Romanian Folk Dance No. 2 (Brâul)', 'ריקוד עם רומני מס׳ 2 (בראול)', 'Sz. 56 No. 2', 5, 1918, ['staccato', 'dynamics'], essential=False, match=r'romanian folk dance', pubBasis='Universal Edition, Vienna (1918), the dated edition the Mutopia file names; the composer died 1945', levelNote=lv('5–6'))
item('ScarlattiD/K11/sonatensatz', 'scarlatti-k11', 'Scarlatti', 'Sonata in C minor', 'סונטה בדו מינור', 'K. 11', 6, 1739, ['ornaments', 'independence'], essential=False, match=r'k 11', pubBasis='Essercizi per Gravicembalo (London, 1738–39), from memory; notes from P. J. Tonger (19th century) as the Mutopia file names it', levelNote=lv(6))
item('BeethovenLv/O79/LVB_Sonate_79_1', 'beethoven-79-i', 'Beethoven', 'Sonata in G, 1st movement (Presto alla tedesca)', 'סונטה בסול מז׳ור, פרק ראשון (פרסטו אלה טדסקה)', 'Op. 79', 7, 1865, ['scales', 'hand-crossing'], essential=False, pubBasis='Breitkopf & Härtel complete edition (1862–1865), the dated edition the Mutopia file names', levelNote=lv(7))
item('BeethovenLv/O31/LVB_Sonate_31no2_1', 'beethoven-31-2-i', 'Beethoven', 'Sonata in D minor "Tempest", 1st movement', 'סונטה ברה מינור „הסערה”, פרק ראשון', 'Op. 31 No. 2', 8, 1865, ['broken-chords', 'dynamics', 'pedal'], essential=False, pubBasis='Breitkopf & Härtel complete edition (1862–1865), the dated edition the Mutopia file names', levelNote=lv(8, ' / diploma'))
item('Mendelssohn-BartholdyF/O19/5.Inquietude', 'mendelssohn-19-5', 'Mendelssohn', 'Song without Words "Restlessness"', 'שיר ללא מילים „אי-שקט”', 'Op. 19 No. 5', 8, 1880, ['velocity', 'voicing'], essential=False, timing='flexible', pubBasis='Novello, Ewer & Co. (c. 1880), the edition the Mutopia file names', levelNote=lv(8))
# ---- Mozart (Breitkopf & Härtel Alte Mozart-Ausgabe, 1877–1910)
item('MozartWA/KV309/KV309_1', 'mozart-309-i', 'Mozart', 'Sonata in C, 1st movement', 'סונטה בדו מז׳ור, פרק ראשון', 'K. 309', 7, 1883, ['scales', 'alberti', 'dynamics'], essential=False, pubBasis='Breitkopf & Härtel (1877–83), the dated edition the Mutopia file names', levelNote=lv(7))
for mv, en, he in [(1, '1st movement', 'פרק ראשון'), (2, '2nd movement', 'פרק שני'), (3, '3rd movement', 'פרק שלישי')]:
    item(f'MozartWA/KV457/sonata{mv}', f'mozart-457-{"i" * mv}', 'Mozart', f'Sonata in C minor, {en}', f'סונטה בדו מינור, {he}', 'K. 457', 8, 1878, ['dynamics', 'scales', 'voicing'], essential=mv == 1,
         pubBasis='Breitkopf & Härtel (1878) and G. Schirmer (1918), the dated editions the Mutopia file names', levelNote=lv(8))
for kv, fd, en, he, comp in [(153, 'k153', 'Fugue in E♭ (completed by Simon Sechter)', 'פוגה במי במול מז׳ור (השלמה: זימון זכטר)', 'KV 153/375f'), (154, 'k154', 'Fugue in G minor (completed by Simon Sechter)', 'פוגה בסול מינור (השלמה: זימון זכטר)', 'KV 154/385k')]:
    item(f'MozartWA/KV{kv}/{fd}', f'mozart-fugue-k{kv}', 'Mozart', en, he, f'K. {kv}', 8, 1887, ['counterpoint', 'independence'], essential=False, match=rf'{kv}',
         pubBasis='Breitkopf & Härtel (1878–1887), the dated edition the Mutopia file names; Sechter died 1867', levelNote=lv(8))
item('MozartWA/KV401/k401', 'mozart-fugue-k401', 'Mozart', 'Fugue in G minor (completed by Maximilian Stadler)', 'פוגה בסול מינור (השלמה: מקסימיליאן שטדלר)', 'K. 401', 8, 1887, ['counterpoint', 'independence'], essential=False, ly='k401-two-hands.ly', match=r'401',
     pubBasis='Breitkopf & Härtel (1878–1887), the dated edition the Mutopia file names; Stadler died 1833', levelNote=lv(8))

# ---- 2026-12-08 EDITION CHECK rows: the Mutopia file names no edition ("Unknown"), so each is admitted only when its
# notes agree with the Bach-Gesellschaft scan (archive.org item bach-gesellschaft-ausgabe, PD mark 1.0), read by OMR
# and every disagreement looked at by hand: scripts/omr/edition-checks/<id>.json. A row whose check has not passed
# carries skip= with the reason.
import os  # noqa: E402
EDITION_CHECKED = {}  # id -> the BGA volume and pages it was checked against (filled from scripts/omr/edition-checks)
EDITION_FAILED = {}  # id -> why it stays out


def bga_row(folder, id, en, he, cat, level, pub, vol, tags, **kw):
    if id in EDITION_CHECKED or os.environ.get('EDITION_TRIAL') == '1':  # EDITION_TRIAL: build the score for the check itself
        item(folder, id, 'Bach', en, he, cat, level, pub, tags, essential=False,
             pubBasis=f'Bach-Gesellschaft edition vol. {vol} ({pub}): the Mutopia file names no edition, and its notes were checked '
                      f'against the BGA scan ({EDITION_CHECKED.get(id, 'trial build')}; scripts/omr/edition-checks/{id}.json)', levelNote=lv(level), **kw)
    else:
        item(folder, id, 'Bach', en, he, cat, level, pub, tags, essential=False, levelNote=lv(level),
             skip=EDITION_FAILED.get(id, 'EDITION CHECK (2026-12-08): the Mutopia file names no edition; waits for the check against the BGA scan'), **kw)


for no, key, he, lvl in [(1, 'C', 'בדו מז׳ור', 7), (2, 'C minor', 'בדו מינור', 6), (3, 'D', 'ברה מז׳ור', 7), (4, 'D minor', 'ברה מינור', 6),
                         (5, 'E♭', 'במי במול מז׳ור', 8), (6, 'E', 'במי מז׳ור', 6), (7, 'E minor', 'במי מינור', 7), (8, 'F', 'בפה מז׳ור', 7),
                         (9, 'F minor', 'בפה מינור', 8), (10, 'G', 'בסול מז׳ור', 6), (11, 'G minor', 'בסול מינור', 6), (12, 'A', 'בלה מז׳ור', 7),
                         (13, 'A minor', 'בלה מינור', 8), (14, 'B♭', 'בסי במול מז׳ור', 7), (15, 'B minor', 'בסי מינור', 6)]:
    bwv = 786 + no
    bga_row(f'BachJS/BWV{bwv}/bwv{bwv}', f'bach-sinfonia-{no:02d}', f'Sinfonia No. {no} in {key}', f'סינפוניה מס׳ {no} {he}', f'BWV {bwv}', lvl, 1853, 3,
            ['counterpoint', 'independence', 'voicing'])
bga_row('BachJS/BWV846/wtk1-fugue1', 'wtc1-fugue-01', 'Well-Tempered Clavier I: Fugue No. 1 in C', 'הפסנתר המושווה I: פוגה מס׳ 1 בדו מז׳ור', 'BWV 846', 8, 1866, 14,
        ['counterpoint', 'independence'])
bga_row('BachJS/BWV870/wtk2fuga1', 'wtc2-fugue-01', 'Well-Tempered Clavier II: Fugue No. 1 in C', 'הפסנתר המושווה II: פוגה מס׳ 1 בדו מז׳ור', 'BWV 870', 8, 1866, 14,
        ['counterpoint', 'independence'])
bga_row('BachJS/BWV871/wtk2-fugue2', 'wtc2-fugue-02', 'Well-Tempered Clavier II: Fugue No. 2 in C minor', 'הפסנתר המושווה II: פוגה מס׳ 2 בדו מינור', 'BWV 871', 8, 1866, 14,
        ['counterpoint', 'independence'])
bga_row('BachJS/BWV952/fugue-c-major', 'bach-fugue-c-952', 'Fugue in C', 'פוגה בדו מז׳ור', 'BWV 952', 6, 1890, 36, ['counterpoint', 'independence'])

# ---- 2026-12-09 Jazz roots shelf (owner OK 2026-12-09; .claude/docs-src/jazz-roots-list.md). Period 'jazz-roots', style
# 'jazz', character C (another style). First publication from the IMSLP work page (its first-publication field or the
# imprint of its first-edition scan); the Mutopia header's source line names the edition the notes come from. Levels
# are estimates (no ABRSM / Henle listing verified), placed against The Entertainer (6) and Maple Leaf Rag (8). The
# tempo comes from the edition's printed words (tempoMark; engine/piece/libraryTarget.ts maps them), never from the
# typesetter's MIDI \tempo.
C['Turpin'] = ('Tom Turpin', 'טום טרפין', 1873, 1922, 'jazz-roots')
C['Hunter'] = ('Charles Hunter', 'צ׳רלס האנטר', 1876, 1906, 'jazz-roots')
JR_LEVEL = 'estimated (no ABRSM / Henle listing verified): placed against The Entertainer (6) and Maple Leaf Rag (8), then moved at most one level toward the piece model v3 (pieceFacts D at the target tempo, level = (D - 700) / 90)'


def jr(folder, id, ck, en, he, cat, level, pub, pubWhere, imslp, tags, mark=None, **kw):
    src = {'Joplin': 'Joplin,_Scott', 'Turpin': 'Turpin,_Tom', 'Hunter': 'Hunter,_Charles'}[ck]
    item(folder, id, ck, en, he, cat, level, pub, tags, essential=False, period='jazz-roots', style='jazz', character='C',
         tempoMark=mark, levelNote=JR_LEVEL,
         pubBasis=f'first publication {pub}, {pubWhere} (IMSLP https://imslp.org/wiki/{imslp}_({src})); notes from the Mutopia edition, source line: {{source}}',
         **kw)


jr('JoplinS/winners', 'joplin-easy-winners', 'Joplin', 'The Easy Winners', 'המנצחים בקלות', 'The Easy Winners (1901)', 7, 1901, 'Scott Joplin, St. Louis', 'The_Easy_Winners', ['octaves', 'leaps'], mark='Not fast')
jr('JoplinS/peacherine', 'joplin-peacherine', 'Joplin', 'Peacherine Rag', 'רגטיים פיצ׳רין', 'Peacherine Rag (1901)', 6, 1901, 'John Stark & Son', 'Peacherine_Rag', ['leaps', 'staccato'], mark='Not too fast')
jr('JoplinS/sun-flower-slow-drag', 'joplin-sun-flower', 'Joplin', 'Sun Flower Slow Drag', 'סלואו דראג חמנייה', 'Sun Flower Slow Drag (1901)', 7, 1901, 'Jos. W. Stern & Co. (with Scott Hayden)', 'Sunflower_Slow_Drag', ['double-notes', 'leaps'], mark='Not fast', match='sun ?flower')
jr('JoplinS/EliteSyncopations', 'joplin-elite-syncopations', 'Joplin', 'Elite Syncopations', 'סינקופות עילית', 'Elite Syncopations (1902)', 6, 1902, 'John Stark & Son', 'Elite_Syncopations', ['octaves', 'leaps'], mark='Not fast')
jr('JoplinS/TheStrenuousLife', 'joplin-strenuous-life', 'Joplin', 'The Strenuous Life', 'החיים המאומצים', 'The Strenuous Life (1902)', 7, 1902, 'John Stark & Son', 'The_Strenuous_Life', ['octaves', 'leaps'], mark='Not fast')
jr('JoplinS/a-breeze-from-alabama', 'joplin-breeze-from-alabama', 'Joplin', 'A Breeze from Alabama', 'רוח מאלבמה', 'A Breeze from Alabama (1902)', 6, 1902, 'John Stark & Son', 'A_Breeze_from_Alabama', ['leaps', 'double-notes'], mark='Not fast')
jr('JoplinS/SomethingDoing', 'joplin-something-doing', 'Joplin', 'Something Doing', 'משהו קורה', 'Something Doing (1903)', 6, 1903, 'Val. A. Reis Music Co. (with Scott Hayden)', 'Something_Doing', ['double-notes', 'leaps'], mark='Not fast')
jr('JoplinS/bethena', 'joplin-bethena', 'Joplin', 'Bethena (A Concert Waltz)', 'בת׳ינה (ואלס קונצרטי)', 'Bethena (1905)', 7, 1905, 'T. Bahnsen Piano Mfg. Co., St. Louis', 'Bethena', ['leaps', 'voicing'], mark='A Concert Waltz', ly='joplin_bethena.ly', match='bethena')
jr('JoplinS/search', 'joplin-search-light', 'Joplin', 'Search-Light Rag', 'רגטיים זרקור', 'Search-Light Rag (1907)', 7, 1907, 'Jos. W. Stern & Co.', 'Searchlight_Rag', ['octaves', 'leaps'], mark='Slow March Tempo', match='search')
jr('JoplinS/PineappleRag', 'joplin-pine-apple', 'Joplin', 'Pine Apple Rag', 'רגטיים אננס', 'Pine Apple Rag (1908)', 7, 1908, 'Seminary Music Co.', 'Pine_Apple_Rag', ['octaves', 'leaps'], mark='Slow March Tempo', match='pine ?apple')
jr('JoplinS/sugar-cane', 'joplin-sugar-cane', 'Joplin', 'Sugar Cane', 'קני סוכר', 'Sugar Cane (1908)', 6, 1908, 'Seminary Music Co.', 'Sugar_Cane', ['octaves', 'leaps'], mark='Slow March Tempo')
jr('JoplinS/solace', 'joplin-solace', 'Joplin', 'Solace (A Mexican Serenade)', 'נחמה (סרנדה מקסיקנית)', 'Solace (1909)', 5, 1909, 'Seminary Music Co.', 'Solace', ['voicing', 'legato'], mark='Very slow march time', ly='joplin_solace.ly', match='solace')
jr('JoplinS/WallStreetRag', 'joplin-wall-street', 'Joplin', 'Wall Street Rag', 'רגטיים וול סטריט', 'Wall Street Rag (1909)', 5, 1909, 'Seminary Music Co.', 'Wall_Street_Rag', ['octaves', 'leaps'], mark='Very slow march time', match='wall street')
jr('JoplinS/magnetic', 'joplin-magnetic', 'Joplin', 'Magnetic Rag', 'רגטיים מגנטי', 'Magnetic Rag (1914)', 7, 1914, 'Scott Joplin Music Publishing Co.', 'Magnetic_Rag', ['octaves', 'leaps', 'dynamics'], mark='Allegretto ma non troppo')
jr('TurpinT/turpinhar', 'turpin-harlem-rag', 'Turpin', 'Harlem Rag', 'רגטיים הארלם', 'Harlem Rag (1899)', 6, 1899, 'Jos. W. Stern & Co., arr. W. H. Tyers (the 1897 DeYong edition is in secondary sources only)', 'The_Harlem_Rag', ['octaves', 'leaps'], mark='Allegretto', match='harlem')
jr('TurpinT/turpin', 'turpin-st-louis-rag', 'Turpin', 'The St. Louis Rag', 'רגטיים סנט לואיס', 'The St. Louis Rag (1903)', 6, 1903, 'Sol Bloom, New York & Chicago', 'The_St._Louis_Rag', ['octaves', 'leaps'], mark='Allegretto', match='louis')
jr('HunterC/PossumAndTaters', 'hunter-possum-and-taters', 'Hunter', 'Possum and Taters', 'אופוסום ותפוחי אדמה', 'Possum and Taters (1900)', 6, 1900, 'Henry A. French, Nashville', 'Possum_and_Taters', ['leaps', 'staccato'], mark='Tempo di Rag', match='possum')
# the edition rule (2026-12-08): the Mutopia file names no edition, so these wait for a check against the IMSLP scan
jr('JoplinS/original', 'joplin-original-rags', 'Joplin', 'Original Rags', 'רגטיים מקוריים', 'Original Rags (1899)', 6, 1899, 'Carl Hoffman, Kansas City', 'Original_Rags', ['leaps', 'octaves'],
   skip='EDITION CHECK (2026-12-09): the Mutopia source line says "Unknown"; waits for the check against the 1899 Hoffman scan')
jr('JoplinS/eugenia', 'joplin-eugenia', 'Joplin', 'Eugenia', 'יוג׳ניה', 'Eugenia (1906)', 7, 1906, 'Will Rossiter, Chicago', 'Eugenia', ['octaves', 'leaps'],
   skip='EDITION CHECK (2026-12-09): the Mutopia file names no source edition; waits for the check against the Rossiter scan')

# expected header facts per folder: (mutopiacomposer, a word that must be in the title or opus)
EXPECT_TITLE_WORDS = {}
