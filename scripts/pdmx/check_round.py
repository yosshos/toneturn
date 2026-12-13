"""Proposal-round check (docs/REPERTOIRE-GAPS-2026-12-13.md section 8): the same file set as build.py (.musicxml, .expected.json, .meta.json
per row) for rows of a JSON list instead of rows.py, written OUTSIDE the library. Then scripts/mutopia/verify.ts (round trip + library
import) and tests/gapMatrix.test.ts (key, bars, model step) read the directory. Nothing is installed.

usage: python -I scripts/pdmx/check_round.py <filesDir with <file>.mxl> <outDir> <rows.json>
rows.json: [{id, file, ms, who, composer (key), composerRec [en, he, born, died], title [en, he], cat, level, period, label [kind, level, ref],
             published, basis, tags, essential, timing, tempoMark, extra}]"""

import json
import os
import sys
from fractions import Fraction as F

sys.stdout.reconfigure(encoding='utf-8')
here = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(here, '..', 'omr'))
sys.path.insert(0, here)
import mxl  # noqa: E402
from rows import ZEN  # noqa: E402

src, out, rows_file = sys.argv[1:4]
ROWS = json.load(open(rows_file, encoding='utf-8'))
os.makedirs(out, exist_ok=True)


def expected(bars):
    mxl.fill_endings(bars)
    order = mxl.performance_order(bars)
    t = F(0)
    res, open_ = [], {}
    for ri in order:
        b = bars[ri]
        full = F(4 * b['state']['time'][0], b['state']['time'][1])
        beats = max(b['length'], F(1, 4)) if b.get('implicit_out') else max(full, b['length'])
        for n in sorted([n for n in b['notes'] if 'midi' in n and not n['grace'] and not n['rest']], key=lambda n: n['at']):
            hand = 'L' if n['staff'] >= 2 else 'R'
            key = (n['midi'], hand)
            prev = open_.get(key)
            if n['tie_stop'] and prev is not None and prev['start'] + prev['dur'] == t + n['at']:
                prev['dur'] += n['dur']
                if not n['tie_start']:
                    open_.pop(key)
                continue
            pn = dict(start=t + n['at'], midi=n['midi'], dur=n['dur'], staff=1 if hand == 'R' else 2)
            res.append(pn)
            if n['tie_start']:
                open_[key] = pn
            else:
                open_.pop(key, None)
        t += beats
    return sorted([[str(x['start']), x['midi'], str(x['dur']), x['staff']] for x in res], key=lambda r: (F(r[0]), r[1]))


for r in ROWS:
    path = os.path.join(src, r['file'] + '.mxl')
    data = mxl.load_xml(path)
    root, parts = mxl.parse(path)
    bars = parts[0]
    for b in bars:
        # a short bar the editor marked implicit (a pickup, or one half of a bar split by a repeat sign)
        b['implicit_out'] = bool(b['implicit'])
    c = r['composerRec']
    open(os.path.join(out, r['id'] + '.musicxml'), 'wb').write(data)
    json.dump(expected(bars), open(os.path.join(out, r['id'] + '.expected.json'), 'w'))
    kind, lvl, ref = r['label']
    meta = {
        'id': r['id'], 'type': 'piece', 'instrument': 'piano',
        'composer': {'en': c[0], 'he': c[1]}, 'composerKey': r['composer'],
        'title': {'en': r['title'][0], 'he': r['title'][1]}, 'catalogue': r['cat'], 'level': r['level'],
        'levelBasis': f'ABRSM Piano 2025 & 2026, Grade {lvl} {ref}' if kind == 'abrsm' else ref,
        'published': r['published'], 'publishedBasis': r['basis'],
        'composerBorn': c[2], 'composerDied': c[3],
        'sourceUrl': r['ms'],
        'sourceEdition': ('UNVERIFIED EDITION: a MuseScore.com score by ' + r['who'] + ' (' + r['ms'] + '), released CC0 by the uploader and read from the PDMX '
                          'public-domain MusicXML dataset (' + ZEN + '; PDMX itself CC BY 4.0). The edition the uploader copied is not named in the file, '
                          'so the notes were NOT compared with a pre-1930 print; the file passed the bar-sum check (every staff covered, no voice past its bar), '
                          'its key, time signature and bar count agree with the work, and it imports through the library checks; no second reading by another '
                          'uploader exists. ' + r['extra'] + '. Fingering, where the file has any, is the uploader\'s, not an edition\'s.'),
        'editionCheck': 'unverified-edition',
        'licence': 'CC0', 'technique': r['tags'], 'essential': r['essential'], 'qa': 'unchecked', 'timing': r['timing'],
        'period': r['period'], 'style': 'classical', 'notes': {'kind': 'score', 'file': r['id'] + '.musicxml'},
    }
    if r['tempoMark']:
        meta['tempoMark'] = r['tempoMark']
    json.dump(meta, open(os.path.join(out, r['id'] + '.meta.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
    print('built', r['id'], len(bars), 'bars')
