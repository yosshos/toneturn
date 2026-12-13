"""Stage A of the proposals: pool pieces that are a known work with a CHECKED difficulty label (Henle, read from henle.de on
2026-12-13, same scale and mapping as src/content/library/pieceLabels.ts: HENLE_TO_LEVEL). Writes the manifest for
tests/gapMatrix.test.ts (GAP_PROPOSALS: the level is the label's, the step still comes from the model) and the work records.

Works covered (every one first published 1849 or earlier, composers d. 1750 / 1849 / 1856): Bach WTC I (HN 14) and II (HN 16),
Inventions and Sinfonias (HN 1589), Chopin Preludes Op. 28 (HN 883), Schumann Album for the Young Op. 68 (HN 45).

usage: python -I scripts/pdmx/labelled.py <pool.json> <pdmx_pool_all.json> <existing matrix.json> <out dir>"""
import json
import os
import re
import sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from collections import defaultdict

sys.stdout.reconfigure(encoding='utf-8')
HENLE_TO_LEVEL = {1: 2, 2: 3, 3: 5, 4: 6, 5: 7, 6: 8, 7: 8, 8: 8, 9: 8}
U = lambda slug, hn: f'https://www.henle.de/{slug}/HN-{hn}'  # noqa: E731
# (prelude level, fugue level) by number n = BWV - 845 (WTC I) and BWV - 869 (WTC II)
W1 = [(1, 6), (6, 5), (6, 6), (5, 6), (6, 5), (4, 5), (6, 6), (4, 6), (4, 6), (5, 4), (5, 5), (4, 6), (4, 5), (4, 5), (4, 6), (5, 6), (4, 5), (5, 5), (6, 6), (6, 7), (5, 5), (4, 5), (4, 5), (5, 7)]
W2 = [(5, 5), (5, 6), (5, 6), (6, 7), (7, 6), (5, 5), (5, 5), (6, 7), (5, 5), (6, 7), (6, 6), (4, 5), (6, 7), (5, 7), (5, 5), (5, 7), (5, 7), (6, 6), (6, 7), (5, 6), (6, 5), (5, 7), (6, 7), (5, 6)]
# keys (pitch class, minor?) of the 24 pairs, C C# D Eb E F F# G Ab A Bb B, major then minor
KEYS = [(0, 0), (0, 1), (1, 0), (1, 1), (2, 0), (2, 1), (3, 0), (3, 1), (4, 0), (4, 1), (5, 0), (5, 1), (6, 0), (6, 1), (7, 0), (7, 1), (8, 0), (8, 1), (9, 0), (9, 1), (10, 0), (10, 1), (11, 0), (11, 1)]
INV = {n: 3 if n in (1, 4, 6) else 4 for n in range(1, 16)}
SIN = {n: 4 if n in (1, 11) else 5 for n in range(1, 16)}
INV_KEYS = [(0, 0), (0, 1), (2, 0), (2, 1), (3, 0), (4, 0), (4, 1), (5, 0), (5, 1), (7, 0), (7, 1), (9, 0), (9, 1), (10, 0), (11, 1)]
CHOP = {1: 6, 2: 5, 3: 7, 4: 4, 5: 7, 6: 4, 7: 4, 8: 8, 9: 5, 10: 7, 11: 7, 12: 8, 13: 6, 14: 7, 15: 5, 16: 8, 17: 7, 18: 7, 19: 7, 20: 4, 21: 6, 22: 7, 23: 6, 24: 9}
CHOP_KEYS = [(0, 0), (9, 1), (7, 0), (4, 1), (2, 0), (11, 1), (9, 0), (6, 1), (4, 0), (1, 1), (11, 0), (8, 1), (6, 0), (3, 1), (1, 0), (10, 1), (8, 0), (5, 1), (3, 0), (0, 1), (10, 0), (7, 1), (5, 0), (2, 1)]
SCH = {1: 2, 2: 2, 3: 2, 4: 3, 5: 2, 6: 3, 7: 3, 8: 3, 9: 3, 10: 3, 11: 3, 12: 4, 13: 5, 14: 3, 15: 4, 16: 4, 17: 4, 18: 4, 19: 4, 20: 5, 21: 4, 22: 5, 23: 5, 24: 5, 25: 5, 26: 4,
       27: 5, 28: 5, 29: 5, 30: 5, 31: 5, 32: 4, 33: 5, 34: 5, 35: 4, 36: 6, 37: 5, 38: 5, 39: 5, 40: 5, 41: 3, 42: 5, 43: 5}
ROMAN = {r: i + 1 for i, r in enumerate('I II III IV V VI VII VIII IX X XI XII XIII XIV XV XVI XVII XVIII XIX XX XXI XXII XXIII XXIV'.split())}
RX = re.compile(r'\b(XXIV|XXIII|XXII|XXI|XX|XIX|XVIII|XVII|XVI|XV|XIV|XIII|XII|XI|IX|X|VIII|VII|VI|IV|V|III|II|I)\b')


def keypc(name):
    """library key name -> (pitch class, minor)"""
    base = {'C': 0, 'D': 2, 'E': 4, 'F': 5, 'G': 7, 'A': 9, 'B': 11}[name[0].upper()]
    base += 1 if '♯' in name else -1 if '♭' in name else 0
    return base % 12, int(name[0].islower())



def K(x):
    """'f#m' -> (6, 1); 'Bb' -> (10, 0); None stays None"""
    if not x:
        return None
    base = {'C': 0, 'D': 2, 'E': 4, 'F': 5, 'G': 7, 'A': 9, 'B': 11}[x[0].upper()]
    for c in x[1:]:
        base += 1 if c == '#' else -1 if c == 'b' else 0
    return base % 12, int(x.endswith('m'))


# Henle HN 264 (Mazurkas, read 2026-12-13): (op, no) -> (level, key)
MAZ = {(6, 1): (5, 'f#m'), (6, 2): (5, 'c#m'), (6, 3): (5, 'E'), (6, 4): (5, 'ebm'), (7, 1): (5, 'Bb'), (7, 2): (5, 'am'), (7, 3): (5, 'fm'), (7, 4): (5, 'Ab'), (7, 5): (4, None),
       (17, 1): (5, 'Bb'), (17, 2): (5, 'em'), (17, 3): (5, 'Ab'), (17, 4): (5, None), (24, 1): (5, 'gm'), (24, 2): (4, 'C'), (24, 3): (5, 'Ab'), (24, 4): (6, None),
       (30, 1): (5, 'cm'), (30, 2): (5, None), (30, 3): (6, 'Db'), (30, 4): (6, 'c#m'), (33, 1): (5, 'g#m'), (33, 2): (5, None), (33, 3): (4, 'C'), (33, 4): (6, 'bm'),
       (41, 1): (5, 'em'), (41, 2): (6, 'B'), (41, 3): (6, 'Ab'), (41, 4): (6, 'c#m'), (50, 1): (6, 'G'), (50, 2): (6, 'Ab'), (50, 3): (6, 'c#m'), (56, 1): (7, 'B'), (56, 2): (6, 'C'),
       (56, 3): (6, 'cm'), (59, 1): (6, 'am'), (59, 2): (6, 'Ab'), (59, 3): (7, 'f#m'), (63, 1): (6, 'B'), (63, 2): (5, 'fm'), (63, 3): (6, 'c#m'), (67, 1): (6, 'G'), (67, 2): (5, 'gm'),
       (67, 3): (5, 'C'), (67, 4): (5, 'am'), (68, 1): (5, 'C'), (68, 2): (4, 'am'), (68, 3): (4, 'F'), (68, 4): (5, 'fm')}
# Henle HN 124 (Etudes op. 10, op. 25)
ETU = {(10, 1): (9, 'C'), (10, 2): (8, 'am'), (10, 3): (7, 'E'), (10, 4): (8, 'c#m'), (10, 5): (7, 'Gb'), (10, 6): (7, 'ebm'), (10, 7): (7, 'C'), (10, 8): (8, 'F'), (10, 9): (6, 'fm'),
       (10, 10): (7, 'Ab'), (10, 11): (7, 'Eb'), (10, 12): (8, 'cm'), (25, 1): (6, 'Ab'), (25, 2): (7, 'fm'), (25, 3): (7, 'F'), (25, 4): (8, 'am'), (25, 5): (8, 'em'), (25, 6): (9, 'g#m'),
       (25, 7): (7, 'c#m'), (25, 8): (8, 'Db'), (25, 9): (7, 'Gb'), (25, 10): (9, 'bm'), (25, 11): (9, 'am'), (25, 12): (8, 'cm')}
# Henle HN 348 (Selected Piano Works): waltzes, nocturnes, polonaises, Fantaisie-Impromptu
SEL = {(34, 2): (5, 'am'), (64, 1): (6, 'Db'), (64, 2): (6, 'c#m'), (69, 1): (5, 'Ab'), (15, 3): (5, 'gm'), (27, 1): (6, 'c#m'), (32, 1): (5, 'B'), (37, 1): (5, 'gm'),
       (26, 1): (6, 'c#m'), (40, 1): (5, 'A'), (40, 2): (6, 'cm'), (66, 0): (7, 'c#m')}
# Henle HN 1636 (Grieg, Complete Lyric Pieces): (op, no) -> level
GRI = {12: [4, 3, 3, 4, 3, 4, 3, 2], 38: [4, 4, 4, 5, 5, 4, 4, 5], 43: [6, 4, 4, 5, 5, 6], 47: [6, 6, 4, 5, 5, 5, 5], 54: [5, 5, 6, 6, 6, 3], 57: [6, 5, 4, 5, 6, 6],
       62: [6, 5, 5, 7, 5, 7], 65: [6, 4, 5, 5, 4, 6], 68: [3, 4, 5, 5, 5, 6], 71: [6, 6, 6, 6, 7, 5, 4]}
# Henle HN 1669 (Mendelssohn, Songs without Words): op -> [(level, key)] by number
SWW = {19: [(5, 'E'), (5, 'am'), (6, 'A'), (4, 'A'), (7, 'f#m'), (4, 'gm')], 30: [(5, 'Eb'), (7, 'bbm'), (4, 'E'), (7, 'bm'), (6, 'D'), (5, 'f#m')],
       38: [(5, 'Eb'), (6, 'cm'), (6, 'E'), (5, 'A'), (6, 'am'), (5, 'Ab')], 53: [(5, 'Ab'), (6, 'Eb'), (6, 'gm'), (5, 'F'), (6, 'am'), (7, 'A')],
       62: [(5, 'G'), (7, 'Bb'), (5, 'em'), (5, 'G'), (5, 'am'), (5, 'A')], 67: [(5, 'Eb'), (6, 'f#m'), (5, 'Bb'), (7, 'C'), (5, 'bm'), (6, 'E')]}
OPX = re.compile(r'Op(?:us|\.)?\s*(\d+)(?:\s*[,./]?\s*(?:No\.?|n[º°o]\.?)?\s*(\d+))?', re.I)


def generic_work(composer, t):
    m = OPX.search(t)
    if not m:
        return None
    op, no = int(m.group(1)), int(m.group(2) or 0)
    if composer == 'Chopin':
        for tab, hn, slug, what, kind in ((MAZ, 264, 'Mazurkas', 'Mazurka', 'piece'), (ETU, 124, 'Etudes', 'Etude', 'etude'), (SEL, 348, 'Selected-Piano-Works', 'Piece', 'piece')):
            if (op, no) in tab:
                h, k = tab[(op, no)]
                return (('chopin', op, no), h, K(k), f'Henle HN {hn} level {h}: Chopin {what} Op. {op}' + (f' No. {no}' if no else ''), U(slug, hn), kind)
    if composer == 'Grieg' and op in GRI and 1 <= no <= len(GRI[op]):
        h = GRI[op][no - 1]
        return (('grieg', op, no), h, None, f'Henle HN 1636 level {h}: Lyric Pieces Op. {op} No. {no}', U('Complete-Lyric-Pieces', 1636), 'piece')
    if composer == 'Mendelssohn' and op in SWW and 1 <= no <= 6:
        h, k = SWW[op][no - 1]
        return (('mendelssohn', op, no), h, K(k), f'Henle HN 1669 level {h}: Song without Words Op. {op} No. {no}', U('Piano-works-Volume-III-Songs-without-Words', 1669), 'piece')
    return None


def work_of(composer, t):
    """-> (work key, henle level, key (pc, minor), ref, url) or None"""
    t = re.sub(r'\s+', ' ', t)
    kind = 'fug' if re.search(r'fug', t, re.I) else 'pre' if re.search(r'prel|praeld', t, re.I) else ''
    if composer == 'Bach':
        m = re.search(r'BWV ?(\d+)', t)
        n = int(m.group(1)) if m else 0
        if 846 <= n <= 893 and kind and not (kind == 'pre' and 'fug' in t.lower()):
            book, i = (1, n - 845) if n <= 869 else (2, n - 869)
            h = (W1 if book == 1 else W2)[i - 1][kind == 'fug']
            slug = 'The-Well-Tempered-Clavier-Part-I-BWV-846-869' if book == 1 else 'The-Well-Tempered-Clavier-Part-II-BWV-870-893'
            return (('wtc', book, kind, i), h, KEYS[i - 1], f'Henle HN {14 if book == 1 else 16} level {h}: WTC {"I" if book == 1 else "II"} {kind == "fug" and "Fugue" or "Prelude"} BWV {n}', U(slug, 14 if book == 1 else 16))
        sinf = re.search(r'sinfonia', t, re.I)
        inv = re.search(r'invention', t, re.I)
        if 772 <= n <= 801 or sinf or inv:
            if 772 <= n <= 786:
                i, s = n - 771, 0
            elif 787 <= n <= 801:
                i, s = n - 786, 1
            else:
                m2 = re.search(r'(?:Invention|Sinfonia)(?: No\.?)? ?(\d+)', t, re.I)
                r2 = RX.search(t)
                i = int(m2.group(1)) if m2 else ROMAN.get(r2.group(1), 0) if r2 else 0
                s = 1 if sinf else 0
            if not 1 <= i <= 15 or (s == 0 and not inv and not 772 <= n <= 786):
                return None
            h = (SIN if s else INV)[i]
            nm = 'Sinfonia' if s else 'Invention'
            return ((nm.lower(), i), h, INV_KEYS[i - 1], f'Henle HN 1589 level {h}: {nm} {i}', U('Inventions-and-Sinfonias', 1589))
    if composer == 'Chopin':
        m = re.search(r'Op\.? ?28.*?No\.? ?(\d+)', t, re.I)
        if m and 1 <= int(m.group(1)) <= 24 and kind != 'fug' and re.search(r'pr[eé]lude', t, re.I):
            i = int(m.group(1))
            return (('chopin28', i), CHOP[i], CHOP_KEYS[i - 1], f'Henle HN 883 level {CHOP[i]}: Prelude Op. 28 No. {i}', U('Preludes', 883))
    if composer == 'Schumann':
        m = re.search(r'Op\.? ?68.*?No\.? ?(\d+)', t, re.I)
        if m and 1 <= int(m.group(1)) <= 43:
            i = int(m.group(1))
            return (('schumann68', i), SCH[i], None, f'Henle HN 45 level {SCH[i]}: Album for the Young Op. 68 No. {i}', U('Album-for-the-Young-op.-68', 45))
    return None


ABRSM_RAW = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', '.claude', 'downloads', 'abrsm-2026-12-13', 'raw.txt')
ABRSM_URL = 'https://caswells-strings.co.uk/wp-content/uploads/2025/07/ABRSM-Piano-syllabus-2025-2026.pdf'
SURNAME = {'Kohler': 'K.hler', 'Burgmuller': 'Burgm.ller', 'Czerny': 'Czerny', 'Mussorgsky': 'Mussorgsky', 'Faure': 'Faur.'}
_ROWS = None


def abrsm_work(composer, t):
    """A pool file whose designator (op/no, K, BWV, Hob, D) equals that of an ABRSM 2025-26 row of the same composer. Level = the grade."""
    global _ROWS
    if _ROWS is None:
        import abrsm_rows
        _ROWS = abrsm_rows.rows(ABRSM_RAW) if os.path.exists(ABRSM_RAW) else []
    import abrsm_rows
    des = abrsm_rows.designators(t)
    if not des or any(d[0] == 'k' and int(re.sub(r'\D', '', d[1])) <= 20 for d in des):  # K. 1-20: first publication not established (§5c rows 11, 21)
        return None
    sn = re.compile(SURNAME.get(composer, composer), re.I)
    for i, r in enumerate(_ROWS):
        if not sn.search(r['text']):
            continue
        hit = [d for d in des for e in r['des'] if d[0] == e[0] and d[1] == e[1] and d[2] == e[2]]
        if not hit or (re.search(r'and Fugue', r['text']) and not re.search(r'fug', t, re.I)):
            continue
        if re.search(r'movt|movement', r['text'], re.I):  # a movement row: the title must name the movement (tempo word of the row)
            w = re.search(r'\d+ [^,(]*?\b([A-Z][a-z]+)(?: [^(]*)?\((?:\d|1st|2nd|3rd|4th)', r['text'])
            tw = re.search(r'([A-Z][a-z]+(?: [a-z]+)?) \((\d(?:st|nd|rd|th)) movt', r['text'])
            if not tw or tw.group(1).split()[0].lower() not in t.lower():
                continue
        if re.search(r'arr\.|duet', r['text'], re.I) and not re.search(r'attrib', r['text']):
            continue
        km = re.search(r'\bin ([A-G])(?:-flat| flat|-sharp| sharp|-|♭|♯)? ?(major|minor)?', r['text'])
        return (('abrsm', i), (None, r['grade']), None, f"ABRSM Piano 2025 & 2026 Grade {r['grade']}: {r['text'][:80]}", ABRSM_URL, 'piece')
    return None


RCM_TXT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', '.claude', 'downloads', 'rcm-2026-12-13', 'rcm.txt')
RCM_URL = 'https://teacherportal.rcmusic.com/getattachment/57f3734d-97e5-4777-b67e-4b1111ee31a3/piano-syllabus-2022-edition.pdf'
RCM_TO_LEVEL = {1: 1, 2: 1, 3: 2, 4: 3, 5: 5, 6: 5, 7: 5, 8: 6, 9: 7, 10: 8}  # as src/content/library/pieceLabels.ts
_RCM = None


def rcm_work(composer, t):
    """A pool file with the designator of an RCM 2022 repertoire line of the same composer (three-line window). Level = RCM_TO_LEVEL."""
    global _RCM
    import abrsm_rows
    import rcm_rows
    if _RCM is None:
        _RCM = rcm_rows.level_windows(RCM_TXT) if os.path.exists(RCM_TXT) else []
    des = abrsm_rows.designators(t)
    if not des or any(d[0] == 'k' and int(re.sub(r'\D', '', d[1])) <= 20 for d in des):
        return None
    sn = re.compile(SURNAME.get(composer, composer), re.I)
    for lv, i, win in _RCM:
        if not sn.search(win):
            continue
        wd = abrsm_rows.designators(win)
        if not any(d[0] == e[0] and d[1] == e[1] and d[2] == e[2] for d in des for e in wd):
            continue
        if re.search(r': (?:I|II|III|IV)\b', win) and not re.search(r'mov|1st|first|\bI\b', t, re.I):
            continue
        return (('rcm', composer, tuple(sorted(map(str, des)))), (None, RCM_TO_LEVEL[lv]), None, f"RCM Piano Syllabus 2022 Level {lv}: {win[:80]}", RCM_URL, 'etude' if re.search(r'[EÉe]tude|Study', t) else 'piece')
    return None


def any_work(composer, t):
    w = work_of(composer, t)
    if w:
        return w + ('piece',)
    w = generic_work(composer, t)
    if w:
        return w
    # rcm_work is OFF: the pdftotext layout of the RCM list is two columns, a 3-line window mixes neighbouring entries (false matches seen)
    return abrsm_work(composer, t)


def have_keys(ex):
    h = set()
    for x in ex:
        i = x['id']
        m = re.match(r'wtc(\d)-(prelude|fugue)-(\d+)$', i)
        if m:
            h.add(('wtc', int(m.group(1)), 'pre' if m.group(2) == 'prelude' else 'fug', int(m.group(3))))
        m = re.match(r'bach-invention-(\d+)$', i)
        if m:
            h.add(('invention', int(m.group(1))))
        m = re.match(r'chopin-28-(\d+)$', i)
        if m:
            h.add(('chopin28', int(m.group(1))))
        m2 = re.search(r'Op\. (\d+)(?: No\. (\d+))?', x['cat'] or '')
        if m2:
            h.add((x['ck'].lower(), int(m2.group(1)), int(m2.group(2) or 0)))
        m = re.match(r'schumann-68-(\d+)$', i)
        if m:
            h.add(('schumann68', int(m.group(1))))
    return h


if __name__ == '__main__':
    poolf, rawf, mf, out = sys.argv[1:5]
    os.makedirs(out, exist_ok=True)
    pool = json.load(open(poolf, encoding='utf-8'))
    raw = json.load(open(rawf, encoding='utf-8'))
    exj = json.load(open(mf, encoding='utf-8'))['existing']
    have = have_keys(exj)
    import abrsm_rows
    exdes = [(x['ck'].lower(), d) for x in exj for d in abrsm_rows.designators((x['cat'] or '') + ' ' + x['title'])]
    best = {}
    skipped = defaultdict(int)
    for q in pool:
        w = any_work(q['composer'], q['title'])
        if not w:
            continue
        wk, h, key, ref, url, kind = w
        if wk[0] in ('abrsm', 'rcm') and any(c == q['composer'].lower() and d[0] == e[0] and d[1] == e[1] and d[2] == e[2] for d in abrsm_rows.designators(q['title']) for c, e in exdes):
            skipped['already in the library'] += 1
            continue
        if wk in have:
            skipped['already in the library'] += 1
            continue
        r = raw[int(q['id'][1:])][1]
        if r['license'] not in ('cc-zero', 'publicdomain') or r.get('license_conflict') == 'True':
            continue
        if re.search(r'arr[.t]|arrang|transcri|OpenWTC|cover|marimba|guitar|accordion|lute|mandolin|annotated|derivations', q['title'], re.I):
            skipped['arrangement or annotated'] += 1
            continue
        mm = re.search(r'(\d+)\.json', r['metadata'])
        rec = dict(id=q['id'], work=list(wk), henle=None if isinstance(h, tuple) else h, level=h[1] if isinstance(h, tuple) else HENLE_TO_LEVEL[h], ref=ref, labelUrl=url, key=list(key) if key else None, title=q['title'],
                   kind=kind, composer=q['composer'], ratings=q['ratings'], bars=q['bars'], licence=r['license'], url='https://musescore.com/score/' + mm.group(1))
        best.setdefault(tuple(wk), []).append(rec)
    works = {}
    for wk, recs in best.items():
        recs.sort(key=lambda r: (-r['ratings'], r['bars']))
        works[wk] = recs
    json.dump({'|'.join(map(str, k)): v for k, v in works.items()}, open(os.path.join(out, 'labelled_works.json'), 'w', encoding='utf-8'), ensure_ascii=False)
    man = [{'id': r['id'], 'file': os.path.abspath(os.path.join(os.path.dirname(poolf), r['id'] + '.musicxml')).replace('\\', '/'), 'level': r['level'], 'levelBasis': r['ref']}
           for recs in works.values() for r in recs]
    json.dump(man, open(os.path.join(out, 'labelled_manifest.json'), 'w'))
    print(len(works), 'labelled works,', len(man), 'files; skipped', dict(skipped))
