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
        m = re.match(r'schumann-68-(\d+)$', i)
        if m:
            h.add(('schumann68', int(m.group(1))))
    return h


if __name__ == '__main__':
    poolf, rawf, mf, out = sys.argv[1:5]
    os.makedirs(out, exist_ok=True)
    pool = json.load(open(poolf, encoding='utf-8'))
    raw = json.load(open(rawf, encoding='utf-8'))
    have = have_keys(json.load(open(mf, encoding='utf-8'))['existing'])
    best = {}
    skipped = defaultdict(int)
    for q in pool:
        w = work_of(q['composer'], q['title'])
        if not w:
            continue
        wk, h, key, ref, url = w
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
        rec = dict(id=q['id'], work=list(wk), henle=h, level=HENLE_TO_LEVEL[h], ref=ref, labelUrl=url, key=list(key) if key else None, title=q['title'],
                   composer=q['composer'], ratings=q['ratings'], bars=q['bars'], licence=r['license'], url='https://musescore.com/score/' + mm.group(1))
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
