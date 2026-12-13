"""Round 4 rows (Levels 4-5): the PDMX files chosen for the proposals with a checked board label. Written as rows.json for check_round.py.
usage: python -I scripts/pdmx/round45_rows.py <chosen.json> <metaDir> <rows.json>"""
import json
import sys

sys.stdout.reconfigure(encoding='utf-8')
chosen = json.load(open(sys.argv[1], encoding='utf-8'))
meta = {}
import os
for f in os.listdir(sys.argv[2]):
    d = json.load(open(os.path.join(sys.argv[2], f), encoding='utf-8'))['data']['score']
    meta[f[:-4]] = d['user']['name']
C = {'Bach': ('Johann Sebastian Bach', 'יוהאן סבסטיאן באך', 1685, 1750), 'Schumann': ('Robert Schumann', 'רוברט שומאן', 1810, 1856),
     'Grieg': ('Edvard Grieg', 'אדוארד גריג', 1843, 1907), 'Hummel': ('Johann Nepomuk Hummel', 'יוהאן נפומוק הומל', 1778, 1837)}
BGA = 'Bach-Gesellschaft edition (1851–1899): the latest possible year'
R = {
    'Bach BWV 812 Sarabande': dict(id='r45-bach-fs1-sarabande', comp='Bach', title=('French Suite No. 1, Sarabande', 'הסוויטה הצרפתית מס׳ 1, סרבנד'), cat='BWV 812', period='baroque', pub=1899, basis=BGA,
                                   label=('rcm', 5, 'RCM Piano Syllabus 2022 Level 6: Bach, Sarabande from French Suite No. 1 in D Minor, BWV 812 (app Level 5 by RCM_TO_LEVEL)'), tags=['legato', 'ornaments', 'voicing'], timing='flexible', mark=None),
    'Bach BWV 815 Allemande': dict(id='r45-bach-fs4-allemande', comp='Bach', title=('French Suite No. 4, Allemande', 'הסוויטה הצרפתית מס׳ 4, אלמנד'), cat='BWV 815', period='baroque', pub=1899, basis=BGA,
                                   label=('rcm', 5, 'RCM Piano Syllabus 2022 Level 7: Bach, Allemande from French Suite No. 4 in E flat Major, BWV 815 (app Level 5 by RCM_TO_LEVEL)'), tags=['counterpoint', 'legato', 'independence'], timing='flexible', mark=None),
    'Bach BWV 817 Menuet': dict(id='r45-bach-fs6-menuet', comp='Bach', title=('French Suite No. 6, Menuet', 'הסוויטה הצרפתית מס׳ 6, מינואט'), cat='BWV 817', period='baroque', pub=1899, basis=BGA,
                                label=('rcm', 5, 'RCM Piano Syllabus 2022 Level 5: Bach, Menuet in E Major from French Suite No. 6, BWV 817'), tags=['legato', 'independence', 'staccato'], timing='strict', mark=None),
    'Bach BWV 817 Polonaise': dict(id='r45-bach-fs6-polonaise', comp='Bach', title=('French Suite No. 6, Polonaise', 'הסוויטה הצרפתית מס׳ 6, פולונז'), cat='BWV 817', period='baroque', pub=1899, basis=BGA,
                                   label=('rcm', 5, 'RCM Piano Syllabus 2022 Level 7: Bach, Polonaise in E Major from French Suite No. 6, BWV 817 (app Level 5 by RCM_TO_LEVEL)'), tags=['independence', 'staccato', 'ornaments'], timing='strict', mark=None),
    'Bach BWV 842': dict(id='r45-bach-menuet-842', comp='Bach', title=('Minuet in G minor', 'מינואט בסול מינור'), cat='BWV 842', period='baroque', pub=1899, basis='Klavierbüchlein für Wilhelm Friedemann Bach, printed in the Bach-Gesellschaft edition (1851–1899): the latest possible year',
                         label=('rcm', 5, 'RCM Piano Syllabus 2022 Level 5: Bach, Minuet in G Minor, BWV 842 (in Klavierbüchlein für Wilhelm Friedemann Bach)'), tags=['independence', 'legato', 'ornaments'], timing='strict', mark=None),
    'Schumann Op. 68 No. 19': dict(id='r45-schumann-68-19', comp='Schumann', title=('A Little Romance (Album for the Young, Op. 68 No. 19)', 'רומנסה קטנה (אלבום לנוער, אופוס 68 מס׳ 19)'), cat='Op. 68 No. 19', period='romantic', pub=1849,
                                   basis='Album für die Jugend Op. 68, first published 1849 (Breitkopf & Härtel, Leipzig)', label=('rcm', 5, 'RCM Piano Syllabus 2022 Level 5: Schumann, A Little Romance (no. 19), Album für die Jugend, op. 68'), tags=['legato', 'voicing', 'dynamics'], timing='flexible', mark='Nicht schnell'),
    'Schumann Op. 68 No. 3': dict(id='r45-schumann-68-03', comp='Schumann', title=('Humming Song (Album for the Young, Op. 68 No. 3)', 'שיר זמזום (אלבום לנוער, אופוס 68 מס׳ 3)'), cat='Op. 68 No. 3', period='romantic', pub=1849,
                                  basis='Album für die Jugend Op. 68, first published 1849 (Breitkopf & Härtel, Leipzig)', label=('rcm', 5, 'RCM Piano Syllabus 2022 Level 6: Schumann, Trällerliedchen (no. 3), Album für die Jungend, op. 68 (app Level 5 by RCM_TO_LEVEL; Henle level 2 gives 3: board kept)'), tags=['legato', 'voicing', 'staccato'], timing='flexible', mark=None),
    'Schumann Op. 68 No. 7': dict(id='r45-schumann-68-07', comp='Schumann', title=("The Little Hunter's Song (Album for the Young, Op. 68 No. 7)", 'שיר הציידים הקטן (אלבום לנוער, אופוס 68 מס׳ 7)'), cat='Op. 68 No. 7', period='romantic', pub=1849,
                                  basis='Album für die Jugend Op. 68, first published 1849 (Breitkopf & Härtel, Leipzig)', label=('rcm', 5, 'RCM Piano Syllabus 2022 Level 5: Schumann, Hunting Song (no. 7), Album für die Jugend, op. 68; Henle HN 45 level 3 agrees'), tags=['staccato', 'dynamics', 'leaps'], timing='strict', mark='Frisch und fröhlich'),
    'Grieg Op. 12 No. 1': dict(id='r45-grieg-12-01', comp='Grieg', title=('Arietta (Lyric Pieces, Op. 12 No. 1)', 'אריאטה (קטעים לירייים, אופוס 12 מס׳ 1)'), cat='Op. 12 No. 1', period='romantic', pub=1867,
                               basis='Lyric Pieces Book I, Op. 12, first published 1867 (Horneman & Erslev, Copenhagen)', label=('rcm', 5, 'RCM Piano Syllabus 2022 Level 6: Grieg, Lyric Pieces op. 12, Arietta (no. 1) (app Level 5; Henle HN 1636 level 4 gives 6: board kept)'), tags=['legato', 'voicing', 'ornaments'], timing='flexible', mark='Poco Andante e sostenuto'),
    'Grieg Op. 12 No. 5': dict(id='r45-grieg-12-05', comp='Grieg', title=('Folk Melody (Lyric Pieces, Op. 12 No. 5)', 'מנגינה עממית (קטעים לירייים, אופוס 12 מס׳ 5)'), cat='Op. 12 No. 5', period='romantic', pub=1867,
                               basis='Lyric Pieces Book I, Op. 12, first published 1867 (Horneman & Erslev, Copenhagen)', label=('rcm', 5, 'RCM Piano Syllabus 2022 Level 6: Grieg, Folksong (no. 5), Lyric Pieces op. 12; Henle HN 1636 level 3 agrees'), tags=['ornaments', 'voicing', 'dynamics'], timing='flexible', mark='Con moto'),
}
rows = []
for idn, r in R.items():
    o = chosen[idn]
    rows.append(dict(id=r['id'], file=o['file'], ms=o['url'].replace('/score/', '/user/' + '0' + '/scores/') if False else o['url'], who=meta[o['file']], composer=r['comp'], composerRec=list(C[r['comp']]),
                     title=list(r['title']), cat=r['cat'], level=5, period=r['period'], label=list(r['label']), published=r['pub'], basis=r['basis'], tags=r['tags'], essential=False,
                     timing=r['timing'], tempoMark=r['mark'], extra='no tempo metronome is taken from the file; ornaments and fermatas as the file carries them'))
# Hummel: identity by title, key and the RCM listing (the file names no number)
o = chosen['Hummel Anweisung No. 45']
rows.append(dict(id='r45-hummel-scherzo-a', file=o['file'], ms=o['url'], who=meta[o['file']], composer='Hummel', composerRec=list(C['Hummel']),
                 title=['Scherzo in A major', 'סקרצו בלה מז׳ור'], cat='Anweisung No. 45', level=5, period='classical',
                 label=['rcm', 5, 'RCM Piano Syllabus 2022 Level 7: Hummel, Anweisung zum Piano-Forte-Spiel, Scherzo in A Major (no. 45)'], published=1828,
                 basis='Ausführliche theoretisch-practische Anweisung zum Piano-Forte-Spiel, first published 1828 (Haslinger, Vienna)', tags=['staccato', 'dynamics', 'leaps'], essential=False,
                 timing='strict', tempoMark='Con brio', extra='the file names no number: identity by title, composer, key and the RCM listing'))
json.dump(rows, open(sys.argv[3], 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
print(len(rows), 'rows')
