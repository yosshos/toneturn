"""Exact work identity of a proposal (owner rule 2026-12-13): composer plus a catalogue or opus number with its number in the set,
or a standard collection title plus its number. identity(p) -> (normalised id, None) or (None, reason of the drop).
The id is composer-prefixed, e.g. 'Bach BWV 939', 'Mozart K. 330 i', 'Burgmüller Op. 100 No. 7'. A sonata or other multi-movement
work needs its movement. Titles that are only a year, an arranger or an uploader's label do not identify a work."""
import re
import sys

BURG100 = {'la candeur': 1, "l'arabesque": 2, 'arabesque': 2, 'la pastorale': 3, 'petite réunion': 4, 'la petite réunion': 4, 'innocence': 5, 'progrès': 6, 'le courant limpide': 7,
           'la gracieuse': 8, 'la chasse': 9, 'tendre fleur': 10, 'la bergeronnette': 11, "l'adieu": 12, 'consolation': 13, 'la styrienne': 14, 'ballade': 15, 'douce plainte': 16,
           'la babillarde': 17, 'inquiétude': 18, 'ave maria': 19, 'la tarantelle': 20, "l'harmonie des anges": 21, 'barcarolle': 22, 'retour': 23, "l'hirondelle": 24, 'la chevaleresque': 25}
ROM = {r: i + 1 for i, r in enumerate('I II III IV V VI VII VIII IX X XI XII XIII XIV XV XVI XVII XVIII XIX XX XXI XXII XXIII XXIV'.split())}
MOV = {'1st': 'i', 'first': 'i', 'i': 'i', '2nd': 'ii', 'second': 'ii', 'ii': 'ii', '3rd': 'iii', 'third': 'iii', 'iii': 'iii', '4th': 'iv', 'iv': 'iv'}


def mvt(t):
    m = re.search(r'\b(1st|2nd|3rd|4th|first|second|third)\b|\bmovement (i{1,3}|iv)\b|\bmvt\.? ?(\d)|\b(i{1,3}|iv)\. ', t, re.I)
    if not m:
        m = re.search(r'\b(Allegro|Adagio|Andante|Presto|Rondo)\b', t)
        return None
    g = [x for x in m.groups() if x]
    x = g[0].lower()
    if x.isdigit():
        return {'1': 'i', '2': 'ii', '3': 'iii', '4': 'iv'}[x]
    return MOV.get(x)


MANUAL = [  # (regex on the title, identity): a standard collection title plus the number the title itself gives
    (r'piano sonata no\. 26 movement 1', 'Beethoven Op. 81a i'),
    (r'kinderszenen no 12', 'Schumann Op. 15 No. 12'),
    (r'rhapsody 1 op\. 79', 'Brahms Op. 79 No. 1'),
    (r'transcendental [eé]tude no\.2|139/2', 'Liszt S. 139 No. 2'),
    (r'nocturne no\. 10', 'Field Nocturne No. 10'),
    (r'valse oubli[eé]e', 'Liszt Valse oubliee No. 1 S. 215'),
    (r'ah vous dirai-je maman 1 var', 'Mozart K. 265 Var. 1'),
    (r'ah vous dirai-je maman variation ii', 'Mozart K. 265 Var. 2'),
    (r'french suite v: gigue', 'Bach BWV 816 Gigue'),
    (r'(?i)pr[eé]lude n4 opus 28', 'Chopin Op. 28 No. 4'),
]


def identity(p):
    t = re.sub(r'\s+', ' ', p['piece']).strip()
    comp = p['piece'].split(',')[0].strip()
    body = t[len(comp) + 1:].strip() if t.startswith(comp + ',') else t
    low = body.lower()
    if re.search(r'[ÐØ][^\w\s]|â|ÑÐ|Ð.Ð', body) and not re.search(r'[A-Za-z]{6}', body):
        return None, 'title is not readable (encoding damage)'
    for rx, ident in MANUAL:
        if re.search(rx, low) or re.search(rx, body):
            return ident, None
    # Bach
    m = re.search(r'BWV\.? ?(Anh\.? ?)?(\d+)', body, re.I)
    if comp == 'Bach' and m:
        n = int(m.group(2))
        base = f"Bach BWV {'Anh. ' if m.group(1) else ''}{n}"
        if m.group(1):
            return base, None
        if 846 <= n <= 893:  # WTC: a pair shares one BWV number; the part must be stated
            if re.search(r'fug', low) and re.search(r'pr[ae]e?l', low):
                return None, 'prelude and fugue in one file (pair)'
            if re.search(r'fug', low):
                return base + ' Fugue', None
            if re.search(r'pr[ae]e?l', low):
                return base + ' Prelude', None
            return None, 'WTC number without prelude or fugue stated'
        if 806 <= n <= 817:  # English and French suites: a movement is one proposal
            mv = re.search(r'(allemande|alemande|courante|sarabande|gavotte|menuet|minuet|polonaise|gigue|bourr[eé]e|air|loure|anglaise|passepied|prelude)', low)
            if re.search(r'\(a = 415', low) and not mv and re.search(r'suite', low):
                return None, 'whole suite in one file'
            if mv:
                w = {'alemande': 'allemande', 'minuet': 'menuet', 'bourrée': 'bourree'}.get(mv.group(1), mv.group(1))
                return base + ' ' + w.capitalize(), None
            return None, 'suite number without movement'
        return base, None
    if comp == 'Bach':
        m = re.search(r'Invention No\.? ?(\d+)', body)
        if m:
            return f'Bach Two-part Invention No. {m.group(1)}', None
        return None, 'no BWV or collection number'
    # Burgmüller
    if comp.startswith('Burgm'):
        m = re.search(r'Op(?:us|\.)? ?100(?:,? ?No\.? ?(\d+))?', body, re.I)
        t0 = re.sub(r'\s*\(Op.*$', '', body).strip().lower()
        if m and m.group(1):
            return f'Burgmüller Op. 100 No. {m.group(1)}', None
        if m and t0 in BURG100:
            return f'Burgmüller Op. 100 No. {BURG100[t0]}', None
        t1 = re.sub(r'^burgm[uü]ller:? ?', '', t0).replace(' - op. 100 no. 2', '')
        if re.search(r"arabesque", t0) and re.search(r'op\. 100 no\. 2|^l\'arabesque', t0):
            return 'Burgmüller Op. 100 No. 2', None
        return None, 'no opus and number (title only)'
    # Lemoine / Czerny / Bertini by opus + number
    m = re.search(r'op(?:us|\.)? ?(\d+)\D{0,12}?(?:no\.?|n\.?|nr\.?|n°|nº|n) ?(\d+)', body, re.I) or re.search(r'op(?:us|\.)? ?(\d+),? (?:no\.? ?)?(\d+)', body, re.I)
    if m and comp in ('Lemoine', 'Czerny', 'Bertini', 'Chopin', 'Grieg', 'Schumann', 'Schubert', 'Heller', 'Mendelssohn', 'Brahms', 'Field', 'Scriabin', 'Lyadov', 'Beethoven', 'Liszt', 'Tchaikovsky'):
        if comp in ('Beethoven',) and not re.search(r'sonata', low) and not m:
            pass
        mv = mvt(body)
        if comp in ('Beethoven',) and re.search(r'sonata|sonatina', low) and not mv:
            return None, 'sonata without its movement'
        return f"{comp} Op. {m.group(1)} No. {m.group(2)}" + (f' {mv}' if mv and comp == 'Beethoven' else ''), None
    m = re.search(r'op\.? ?(\d+)', body, re.I)
    if m and comp in ('Czerny', 'Chopin', 'Brahms', 'Schumann', 'Lyadov', 'Alkan', 'Tchaikovsky') and re.search(r'no\.? ?\d+|n[º°o]\.? ?\d+| n ?\d+|\bNo ?\d+', body, re.I):
        n = re.search(r'(?:no\.?|nr\.?|n[º°o]\.?|\bN) ?(\d+)', body[m.end():], re.I)
        if n:
            return f"{comp} Op. {m.group(1)} No. {n.group(1)}", None
    # Mozart
    if comp == 'Mozart':
        m = re.search(r'K\.? ?V?\.? ?(\d+[a-z]*)(?:[- .](\d))?', body, re.I)
        if m:
            mv = mvt(body) or ({'1': 'i', '2': 'ii', '3': 'iii'}.get(m.group(2) or '') if m.group(2) else None)
            if re.search(r'sonat|sonate', low) and not mv and not re.search(r'variation', low):
                return None, 'sonata without its movement'
            return f"Mozart K. {m.group(1)}" + (f' {mv}' if mv else ''), None
        return None, 'no K. number'
    if comp == 'Scarlatti':
        m = re.search(r'\bK\.? ?(\d+)', body) or re.search(r'\bL\.? ?\d+ ?/ ?K\.? ?(\d+)', body)
        if m:
            return f'Scarlatti K. {m.group(1)}', None
        m = re.search(r'\bK(\d+)', body)
        if m:
            return f'Scarlatti K. {m.group(1)}', None
        return None, 'no K. number'
    if comp == 'Handel':
        m = re.search(r'HWV ?(\d+)', body, re.I) or re.search(r'HMV ?(\d+)', body)
        if m:
            return f'Handel HWV {m.group(1)}', None
        return None, 'no HWV number'
    if comp == 'Haydn':
        m = re.search(r'Hob\.? ?(?:XVI|IX|X)?[:/ ]?\.?(?:IX|XVI)?[:/ ]?\.?[A-Za-z]*\s?[Nº]*\s?\d+', body)
        h = re.search(r'Hob\.? ?([IVX]+)[:/ ]+ ?(?:No ?)?(\d+)', body)
        if h:
            mv = mvt(body)
            return f"Haydn Hob. {h.group(1)}:{h.group(2)}" + (f' {mv}' if mv else ''), None
        return None, 'no Hob. number'
    if comp == 'Schubert':
        m = re.search(r'\bD\.? ?(\d+)', body)
        if m:
            mv = mvt(body)
            return f"Schubert D. {m.group(1)}" + (f' {mv}' if re.search(r'sonata', low) and mv else ''), None
        return None, 'no D. number'
    if comp == 'Satie':
        m = re.search(r'(gymnop[eé]die|gymnop[eè]dies)[^\d]*(\d)|(premi[eè]re|deuxi[eè]me|troisi[eè]me)|gnossienne[^\d]*(\d)', low)
        if re.search(r'gymnop', low):
            n = re.search(r'(\d)\b', body)
            w = {'premi': 1, 'deux': 2, 'trois': 3}
            nn = n.group(1) if n else next((str(v) for k, v in w.items() if k in low), None)
            if nn:
                return f'Satie Gymnopédie No. {nn}', None
        if re.search(r'gnossienne', low):
            n = re.search(r'No\.? ?(\d)', body)
            if n:
                return f'Satie Gnossienne No. {n.group(1)}', None
        return None, 'no catalogue number'
    if comp == 'Debussy':
        if re.search(r'rêverie', low):
            return 'Debussy Rêverie L. 76', None
        if re.search(r'clair de lune', low):
            return 'Debussy Suite bergamasque No. 3 Clair de lune', None
        if re.search(r'arabesque', low):
            n = re.search(r'(N ?1|Première|first|No\. ?1)', body, re.I)
            if re.search(r'deux|2 arab', low):
                return None, 'whole set, no number'
            if n:
                return 'Debussy Deux arabesques No. 1', None
        if re.search(r'fille aux cheveux', low):
            return 'Debussy Préludes Book I No. 8', None
        if re.search(r'suite bergamasque', low):
            n = re.search(r'\b(I{1,3}V?|IV)\.', body)
            if n:
                return f'Debussy Suite bergamasque No. {ROM[n.group(1)]}', None
        return None, 'no catalogue number'
    if comp == 'Joplin':
        return None, 'not a set-number work (rag title only)' if False else (f'Joplin {body}' if False else None)
    # general designators
    m = re.search(r'\bOp\.? ?(\d+)(?:,? ?No\.? ?(\d+))?', body, re.I)
    if m and m.group(2):
        return f"{comp} Op. {m.group(1)} No. {m.group(2)}", None
    if re.search(r'für elise|fur elise', low):
        return 'Beethoven WoO 59', None
    if re.search(r'moonlight', low):
        mv = mvt(body)
        if mv:
            return f'Beethoven Op. 27 No. 2 {mv}', None
        return None, 'sonata without its movement'
    if re.search(r'pathetique|pathétique', low) and re.search(r'mvt 2|2', body):
        return 'Beethoven Op. 13 ii', None
    if re.search(r'entertainer', low):
        return 'Joplin The Entertainer (1902)', None
    return None, 'no catalogue or collection number in the title'


if __name__ == '__main__':
    import json
    sys.stdout.reconfigure(encoding='utf-8')
    pr = json.load(open(sys.argv[1], encoding='utf-8'))['proposals']
    from collections import Counter
    c = Counter()
    for p in pr:
        i, why = identity(p)
        if p.get('graded', True) is False:
            c[why or 'ok'] += 1
            print(p['level'], '|', p['piece'][:70], '=>', i or 'DROP: ' + str(why))
    print(c)
