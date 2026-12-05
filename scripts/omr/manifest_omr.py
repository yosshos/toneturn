"""Catalogue rows for the études read by optical music recognition from typeset IMSLP editions (owner OK 2026-12-05).
Placement is a hint from the common teaching order: Op. 599 early numbers 0–1, later 1–2; Op. 849 4–5; Burgmüller
2–4. Technique tags are derived from the notes (check.py: tags_from_notes) unless a row names them."""

EDITIONS = {
    'czerny599': dict(
        imslp=856415, work='https://imslp.org/wiki/Erster_Lehrmeister,_Op.599_(Czerny,_Carl)',
        editor='Yufan', year=2023, engraver='Dorico 5', licence='CC0 1.0', licence_imslp='Creative Commons Zero 1.0',
        # pub: c. 1839 (Diabelli) from memory, not checked against a first edition; the rights rest on the death year
        pub=1839, pubBasis='composer died 1857: public domain; CC0 edition'),
    'czerny849': dict(
        imslp=612302, work='https://imslp.org/wiki/30_%C3%89tudes_de_m%C3%A9canisme,_Op.849_(Czerny,_Carl)',
        editor='Neru Hayashi', year=2020, engraver='MuseScore 3.5', licence='Public Domain', licence_imslp='Public Domain (dedicated)',
        # pub: c. 1856 from memory, not checked against a first edition; the rights rest on the death year
        pub=1856, pubBasis='composer died 1857: public domain; public-domain-dedicated edition'),
    'burgmuller100': dict(
        imslp=935040, work='https://imslp.org/wiki/25_%C3%89tudes_faciles_et_progressives,_Op.100_(Burgm%C3%BCller,_Friedrich)',
        editor='Ruiming Zhang', year=2024, engraver='Dorico 5.1', licence='CC BY 4.0', licence_imslp='Creative Commons Attribution 4.0',
        # pub: 1851 from memory (the IMSLP edition says "edited from the first published edition"); not checked
        pub=1851, pubBasis='composer died 1874: public domain; CC BY 4.0 edition'),
}

ROWS = []


def row(set_, no, id, en, he, cat, level, ck, tags=None, family=None, essential=False, timing='strict'):
    ROWS.append(dict(set=set_, no=no, id=id, en=en, he=he, cat=cat, level=level, ck=ck, tags=tags, family=family,
                     essential=essential, timing=timing))


for no in range(1, 101):
    lv = 0 if no <= 20 else 1 if no <= 60 else 2
    row('czerny599', no, f'czerny-599-{no:02d}', f'Practical Method for Beginners, Exercise No. {no}',
        f'שיטה מעשית למתחילים, תרגיל מס׳ {no}', f'Op. 599 No. {no}', lv, 'Czerny')
for no in range(1, 31):
    row('czerny849', no, f'czerny-849-{no:02d}', f'Études de mécanisme No. {no}', f'אטיודים למכניקה מס׳ {no}',
        f'Op. 849 No. {no}', 4 if no <= 15 else 5, 'Czerny')
for no, en, he, lv, tags, fam, ess, timing in [
        (19, 'Ave Maria', 'אווה מריה', 3, ['voicing', 'legato', 'held-notes'], 'k-indep', False, 'flexible'),
        (20, 'La Tarentelle (Tarantella)', 'טרנטלה', 3, ['velocity', 'staccato'], 'fingers', True, 'strict'),
        (21, "L'Harmonie des anges (Harmony of the Angels)", 'הרמוניית המלאכים', 4, ['arpeggios', 'broken-chords', 'legato'], 'arpeggios', False, 'flexible'),
        (22, 'Barcarolle', 'ברקרולה', 3, ['voicing', 'legato'], 'k-indep', False, 'flexible'),
        (23, 'Le Retour (The Return)', 'השיבה', 3, ['velocity', 'staccato'], 'fingers', False, 'strict'),
        (24, "L'Hirondelle (The Swallow)", 'הסנונית', 4, ['hand-crossing', 'velocity'], 'advanced', True, 'strict'),
        (25, 'La Chevaleresque (Chivalrous)', 'האבירית', 4, ['staccato', 'double-notes', 'dynamics'], 'advanced', True, 'strict')]:
    row('burgmuller100', no, f'burgmuller-100-{no:02d}', en, he, f'Op. 100 No. {no}', lv, 'Burgmüller', tags, fam, ess, timing)
