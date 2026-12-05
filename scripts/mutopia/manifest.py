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
    'Joplin': ('Scott Joplin', 'סקוט ג׳ופלין', 1868, 1917, 'modern'),
    'Rameau': ('Jean-Philippe Rameau', 'ז׳אן-פיליפ ראמו', 1683, 1764, 'baroque'),
    'Debussy': ('Claude Debussy', 'קלוד דביסי', 1862, 1918, 'impressionist'),
    'Grieg': ('Edvard Grieg', 'אדוורד גריג', 1843, 1907, 'romantic'),
    'Brahms': ('Johannes Brahms', 'יוהנס ברהמס', 1833, 1897, 'romantic'),
    'Liszt': ('Franz Liszt', 'פרנץ ליסט', 1811, 1886, 'romantic'),
    'Czerny': ('Carl Czerny', 'קרל צ׳רני', 1791, 1857, 'romantic'),
    'Scriabin': ('Alexander Scriabin', 'אלכסנדר סקריאבין', 1872, 1915, 'romantic'),
}

ITEMS = []


def item(folder, id, ck, en, he, cat, level, pub, tags, essential=True, type='piece', family=None, timing=None,
         score=0, ly=None, ccby=False, levelBasis='catalogue', match=None):
    ITEMS.append(dict(folder=folder, id=id, ck=ck, en=en, he=he, cat=cat, level=level, pub=pub, tags=tags,
                      essential=essential, type=type, family=family, timing=timing, score=score, ly=ly, ccby=ccby,
                      levelBasis=levelBasis, match=match))


# ---- Level 0
item('BeethovenLv/ode', 'ode-to-joy-setting', 'Beethoven', 'Ode to Joy (simple setting)', 'אודה לשמחה (עיבוד פשוט)', 'Op. 125', 0, 1826, ['five-finger', 'legato'])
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
item('BachJS/BWV926/bach-praeludium-02', 'bach-little-prelude-d-minor', 'Bach', 'Little Prelude in D minor', 'פרלוד קטן ברה מינור', 'BWV 926', 3, 1843, ['broken-chords', 'held-notes', 'independence'])
item('BurgmullerJFF/O100/25EF-06', 'burgmuller-100-06', 'Burgmüller', 'Progrès (Progress)', 'התקדמות', 'Op. 100 No. 6', 3, 1851, ['scales', 'double-notes'], type='etude', family='scales')
item('BurgmullerJFF/O100/25EF-11', 'burgmuller-100-11', 'Burgmüller', 'La Bergeronnette (The Wagtail)', 'הנחליאלית', 'Op. 100 No. 11', 3, 1851, ['velocity', 'staccato'], type='etude', family='fingers')
item('KuhlauF/O20/sonatine-1-rondo', 'kuhlau-20-1-iii', 'Kuhlau', 'Sonatina in C, 3rd movement (Rondo)', 'סונטינה בדו מז׳ור, פרק שלישי (רונדו)', 'Op. 20 No. 1', 3, 1820, ['scales', 'alberti'], essential=False)
# ---- Level 4
item('BurgmullerJFF/O100/25EF-15', 'burgmuller-100-15', 'Burgmüller', 'Ballade', 'בלדה', 'Op. 100 No. 15', 4, 1851, ['staccato', 'voicing', 'dynamics'], type='etude', family='k-indep')
item('BurgmullerJFF/O100/25EF-09', 'burgmuller-100-09', 'Burgmüller', 'La Chasse (The Hunt)', 'הציד', 'Op. 100 No. 9', 4, 1851, ['hand-crossing', 'repeated-notes', 'staccato'], type='etude', family='advanced')
item('BurgmullerJFF/O100/25EF-18', 'burgmuller-100-18', 'Burgmüller', 'Inquiétude (Restlessness)', 'אי-שקט', 'Op. 100 No. 18', 4, 1851, ['broken-chords', 'staccato'], type='etude', family='arpeggios')
item('BachJS/BWV928/bach-praeludium-10', 'bach-little-prelude-f', 'Bach', 'Little Prelude in F', 'פרלוד קטן בפה מז׳ור', 'BWV 928', 4, 1843, ['scales', 'independence'])
item('KuhlauF/O20/sonatine-1-allegro', 'kuhlau-20-1-i', 'Kuhlau', 'Sonatina in C, 1st movement (Allegro)', 'סונטינה בדו מז׳ור, פרק ראשון (אלגרו)', 'Op. 20 No. 1', 4, 1820, ['scales', 'alberti'])
# ---- Level 5
item('BachJS/BWV779/bach-invention-08', 'bach-invention-08', 'Bach', 'Invention No. 8 in F', 'אינוונציה מס׳ 8 בפה מז׳ור', 'BWV 779', 5, 1801, ['counterpoint', 'independence', 'broken-chords'])
item('BachJS/BWV775/bach-invention-04', 'bach-invention-04', 'Bach', 'Invention No. 4 in D minor', 'אינוונציה מס׳ 4 ברה מינור', 'BWV 775', 5, 1801, ['counterpoint', 'scales'])
item('BachJS/BWV784/bach-invention-13', 'bach-invention-13', 'Bach', 'Invention No. 13 in A minor', 'אינוונציה מס׳ 13 בלה מינור', 'BWV 784', 5, 1801, ['counterpoint', 'broken-chords', 'independence'])
item('SchumannR/O15/SchumannOp15No01', 'schumann-15-01', 'Schumann', 'Of Foreign Lands and Peoples', 'על ארצות ואנשים זרים', 'Op. 15 No. 1', 5, 1839, ['voicing', 'independence', 'legato'], timing='flexible')
item('SatieE/gymnopedie_1', 'satie-gymnopedie-1', 'Satie', 'Gymnopédie No. 1', 'ג׳ימנופדיה מס׳ 1', 'Gymnopédie No. 1', 5, 1888, ['leaps', 'pedal', 'legato'], timing='flexible')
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
item('BachJS/BWV826/2-Partita', 'bach-partita-2', 'Bach', 'Partita No. 2: Sarabande and Rondeaux', 'פרטיטה מס׳ 2: סרבנד ורונדו', 'BWV 826', 8, 1727, ['ornaments', 'independence'])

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

# expected header facts per folder: (mutopiacomposer, a word that must be in the title or opus)
EXPECT_TITLE_WORDS = {}
