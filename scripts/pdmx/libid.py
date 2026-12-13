"""Normalised identity of a library item (composer key + catalogue + movement), the same format as identity.py, for dedupe and label comparison."""
import re

ROMAN = {'I': 'i', 'II': 'ii', 'III': 'iii', 'IV': 'iv'}


def lib_identity(x):
    ck, cat, title = x['ck'], (x['cat'] or '').strip(), x['title']
    comp = {'Burgmüller': 'Burgmüller'}.get(ck, ck)
    if ck == 'Joplin' and 'Entertainer' in cat + title:
        return 'Joplin The Entertainer (1902)'
    m = re.search(r'(\d+) ?(?:i{1,3}|iv)?', '')
    mv = None
    mm = re.search(r'\b(I{1,3}|IV)\.', title) or re.search(r'(1st|2nd|3rd|4th) movement', title, re.I)
    if mm:
        g = mm.group(1)
        mv = ROMAN.get(g) or {'1st': 'i', '2nd': 'ii', '3rd': 'iii', '4th': 'iv'}.get(g.lower())
    wtc = re.match(r'wtc(\d)-(prelude|fugue)(?:-|$)', x['id'])
    b = re.match(r'(?:BWV)\.? ?(Anh\. )?(\d+)', cat)
    if ck in ('Bach', 'Petzold', 'Anonymous', 'Anon') and b:
        n = int(b.group(2))
        base = f"Bach BWV {b.group(1) or ''}{n}"
        sm = re.match(r'bach-(?:french|english)-suite-\d-([a-z]+)', x['id'])
        if sm:
            w = {'menuets': 'menuet', 'menuet': 'menuet', 'tempo': 'tempo'}.get(sm.group(1), sm.group(1))
            return base + ' ' + w.capitalize()
        if wtc:
            return base + (' Prelude' if wtc.group(2) == 'prelude' else ' Fugue')
        return base
    if re.match(r'(?:Op\.|Opus) ?\d+', cat):
        o = re.match(r'(?:Op\.|Opus) ?(\d+)(?:,? ?No\. ?(\d+))?', cat)
        s = f"{comp} Op. {o.group(1)}" + (f" No. {o.group(2)}" if o.group(2) else '')
        return s + (f' {mv}' if mv else '')
    k = re.match(r'K\. ?(\d+[a-z]*)', cat)
    if k:
        return f"{comp} K. {k.group(1)}" + (f' {mv}' if mv else '')
    return f"{comp} {cat}" + (f' {mv}' if mv else '')
