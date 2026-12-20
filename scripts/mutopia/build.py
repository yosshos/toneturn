"""Build the library files: for each catalogue item, verify the header, parse + evaluate the .ly, compare with the
MIDI, write MusicXML + the expected playing-order notes + the metadata record. Prints a report (JSON).

The whole import (the Mutopia files are untrusted data: keep them outside the repo, never run them, run Python -I):
  1. download the files listed in urls.txt / ccby-urls.txt into <mutopia>/<path under /ftp/>
  2. python -I scripts/mutopia/unzip_safe.py <mutopia>            (the -lys.zip / -mids.zip sets, .ly/.mid only)
  3. python -I scripts/mutopia/build.py <mutopia> <out>           (header check, LilyPond -> notes, MIDI cross-check,
                                                                    MusicXML; manifest.py holds the catalogue rows)
  4. npx rolldown scripts/mutopia/verify.ts ... && node verify.mjs <out>   (round trip through parseMusicXml + the
                                                                    library import; writes <out>/_verify.json)
  5. python -I scripts/mutopia/install.py <out> <repo>            (admitted pieces -> src/content/library/)

The guitar library (docs/GUITAR-CATALOGUE-2026-12-02.md, rows in manifest_guitar.py) runs the same steps with
`--instrument guitar` on build.py and install.py (downloads listed in guitar-urls.txt; scores ->
src/content/library/guitar/, records -> src/content/library/guitarMutopia.ts). Guitar only: the MIDI cross-check
allows one whole-octave offset between the coded notes and the MIDI (LilyPond's \\transposition, which the converter
does not evaluate, moves only the MIDI), and each record gets the sounding pitch offset (catalogue §3).
"""
import json
import os
import re
import sys
import traceback
from fractions import Fraction as F

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
sys.stdout.reconfigure(encoding='utf-8')
import smf
import check
import toxml
from lylex import LyError
from lyparse import Parser
from manifest import C, ITEMS
if os.environ.get('MUTOPIA_PLAN'):  # proposal round (docs/REPERTOIRE-GAPS-2026-12-13.md §8): rows of manifest_plan.py instead of the library rows
    import importlib
    manifest_plan = importlib.import_module('manifest_plan' if os.environ['MUTOPIA_PLAN'] == '1' else os.environ['MUTOPIA_PLAN'])  # '1' or a module name (manifest_ungraded)
    ITEMS = manifest_plan.ITEMS

ARGS = [a for a in sys.argv[1:] if not a.startswith('--')]
INSTRUMENT = 'guitar' if '--instrument' in sys.argv and sys.argv[sys.argv.index('--instrument') + 1] == 'guitar' else 'piano'
ARGS = [a for a in ARGS if a != INSTRUMENT or INSTRUMENT == 'piano']
ROOT, OUT = ARGS[0], ARGS[1]
ONLY = ARGS[2] if len(ARGS) > 2 else None
GUITAR = INSTRUMENT == 'guitar'
if GUITAR:
    from manifest_guitar import GUITAR_ITEMS as ITEMS, MUTO_GUITAR
os.makedirs(OUT, exist_ok=True)

MUTO = {'Beethoven': 'BeethovenLv', 'Petzold': 'BachJS', 'Anon': 'BachJS', 'Bach': 'BachJS', 'Mozart': 'MozartWA',
        'Burgmüller': 'BurgmullerJFF', 'Tchaikovsky': 'TchaikovskyPI', 'Clementi': 'ClementiM', 'Kuhlau': 'KuhlauF',
        'Schumann': 'SchumannR', 'Satie': 'SatieE', 'Chopin': 'ChopinFF', 'Schubert': 'SchubertF',
        'Mendelssohn': 'Mendelssohn-BartholdyF', 'Joplin': 'JoplinS', 'Rameau': 'RameauJP', 'Debussy': 'DebussyC',
        'Grieg': 'GriegE', 'Brahms': 'BrahmsJ', 'Liszt': 'LisztF', 'Czerny': 'CzernyC', 'Scriabin': 'ScriabinA',
        'Handel': 'HandelGF', 'Scarlatti': 'ScarlattiD', 'Behr': 'BehrF', 'Bartók': 'BartokB',
        'Turpin': 'TurpinT', 'Hunter': 'HunterC'}
FTP = 'https://www.mutopiaproject.org/ftp/'
CAT_URLS = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'urls.txt')).read().split() + \
    open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'ccby-urls.txt')).read().split() + \
    open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'guitar-urls.txt')).read().split() + \
    open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'urls-2026-12-08.txt')).read().split() + \
    open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'urls-2026-12-09-jazzroots.txt')).read().split() + \
    open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'urls-2026-12-19.txt')).read().split()
if GUITAR:
    MUTO.update(MUTO_GUITAR)
    check.IMPLICIT_STAFF = True
    import cmpmidi
    cmpmidi.OPEN_TIE_OK = True

# catalogue §6: the credit line of each CC BY guitar row, by typesetter (the licence version is the header's own)
GUITAR_CREDIT = {
    'Stephen Rhen': 'Typeset by Stephen Rhen for the Mutopia Project (www.mutopiaproject.org) from a copy in Statens musikbibliotek (Music Library of Sweden). Licensed under CC BY {v}.',
    'Louie van Bommel': 'Typeset by Louie van Bommel for the Mutopia Project (www.mutopiaproject.org) from A. Eggers, Guitar-Skole (Copenhagen, 1900; Royal Danish Library). Licensed under CC BY {v}.',
}


def header_of(paths):
    h = {}
    for p in paths:
        t = open(p, 'rb').read().decode('utf-8', errors='replace')
        for k in ('title', 'composer', 'opus', 'piece', 'copyright', 'license', 'mutopiatitle', 'mutopiacomposer',
                  'mutopiaopus', 'source', 'maintainer', 'date', 'footer'):
            for m in re.finditer(r'(?m)^\s*' + k + r'\s*=\s*"((?:[^"\\]|\\.)*)"', t):
                h.setdefault(k, m.group(1))
    # newer Mutopia headers: mutopialicense / mutopiasource (the copyright line is then a markup block)
    for p in paths:
        t = open(p, 'rb').read().decode('utf-8', errors='replace')
        for k, to in (('mutopialicense', 'license'), ('mutopiasource', 'source')):
            mm = re.search(r'(?m)^\s*' + k + r'\s*=\s*"((?:[^"\\]|\\.)*)"', t)
            if mm and to not in h:
                h[to] = mm.group(1)
    return h


def digits(s):
    return re.findall(r'\d+', s or '')


def title_ok(it, h):
    """The catalogue row and the file header name the same work."""
    blob = ' '.join(h.get(k, '') for k in ('title', 'mutopiatitle', 'opus', 'mutopiaopus', 'piece')).lower()
    if it.get('match'):
        return re.search(it['match'], blob) is not None
    cat = it['cat']
    nums = digits(cat)
    if it['id'] == 'bach-partita-2':
        return 'sarabande' in blob or 'rondeau' in blob
    if it['id'].startswith('mozart-331-i-'):
        want = 'tema' if it['id'].endswith('theme') else 'variation ' + it['id'][-1]
        return want in blob
    if it['id'].startswith('clementi-36-1'):
        return 'sonatina' in blob and '36' in blob
    if it['folder'].startswith('BurgmullerJFF'):
        import unicodedata
        norm = lambda x: unicodedata.normalize('NFD', x).encode('ascii', 'ignore').decode().lower()
        ht = re.sub(r"^(la |le |l')", '', norm(h.get('title', '')).strip())
        return ht and ht in norm(it['en']) and '100' in blob
    if it['folder'].startswith('JoplinS'):
        return it['en'].lower().split()[-1] in blob
    if it['folder'].startswith('SatieE'):
        return 'gymnop' in blob and '1' in blob
    if it['folder'].startswith('RameauJP'):
        return 'sauvages' in blob
    if it['folder'].startswith('BeethovenLv/ode'):
        return 'ode' in blob
    if it['folder'].startswith('DebussyC/L75'):
        return 'clair' in blob
    if it['folder'].startswith('DebussyC/L66'):
        return 'arabesque' in blob
    # every number of the catalogue string must appear in the header (opus / number)
    bd = set(digits(blob))
    return all(n in bd for n in nums)


def main_ly(folder, name=None):
    if name:
        # the row names its file (a movement of a multi-file set: french-suite-5-gavotte.ly, 21title-hub.ly …)
        return [os.path.join(r, f) for r, _, fs in os.walk(folder) for f in fs if f == name][:1]
    if GUITAR:
        # a set of included sections (the Eggers Guitar-Skole files): the file named like the folder is the score
        own = [os.path.join(r, f) for r, _, fs in os.walk(folder) for f in fs if f == os.path.basename(folder) + '.ly']
        if own:
            return own
    lys = check.main_lys(folder)
    if not lys:
        # the score is in an included .ily: the .ly that includes it
        for root, _, files in os.walk(folder):
            for f in files:
                if f.endswith('.ly') and '\\include' in open(os.path.join(root, f), 'rb').read().decode('latin-1'):
                    lys.append(os.path.join(root, f))
    a4 = [p for p in lys if 'a4' in os.path.basename(p).lower()]
    title_hub = [p for p in lys if 'title-hub' in os.path.basename(p)]
    if title_hub:
        return title_hub
    return a4[:1] or lys[:1]


def source_url(it, ly):
    rel = it['folder']
    cands = [u for u in CAT_URLS if u.startswith(FTP + rel + '/') and re.search(r'(\.ly|-lys\.zip)$', u)]
    return cands[0] if cands else None


def run_item(it):
    folder = os.path.join(ROOT, it['folder'])
    res = {'id': it['id'], 'folder': it['folder'], 'level': it['level'], 'type': it['type']}
    if it.get('skip'):
        res['reject'] = it['skip']
        return res
    lys = main_ly(folder, it.get('ly'))
    if not lys:
        res['reject'] = 'no LilyPond file found'
        return res
    ly = lys[0]
    h = header_of([ly] + [os.path.join(os.path.dirname(ly), f) for f in os.listdir(os.path.dirname(ly)) if f.endswith(('.ly', '.ily'))])
    lic = h.get('license') or h.get('copyright') or ''
    res['licence_text'] = lic
    want_lic = f"Creative Commons Attribution {it['ccby'] if isinstance(it['ccby'], str) else '3.0'}" if it['ccby'] else 'Public Domain'
    if lic.strip() != want_lic:
        res['reject'] = f'header licence "{lic}" is not "{want_lic}"'
        return res
    if h.get('mutopiacomposer') != MUTO[it['ck']]:
        res['reject'] = f'header composer {h.get("mutopiacomposer")} does not match {it["ck"]}'
        return res
    if not title_ok(it, h):
        res['reject'] = f'header title/opus does not match the catalogue row ({h.get("mutopiatitle") or h.get("title")} / {h.get("opus")} / {h.get("piece")})'
        return res
    res['header'] = {k: h.get(k) for k in ('mutopiatitle', 'opus', 'source', 'maintainer', 'date', 'footer')}
    try:
        p = Parser(ly, os.path.dirname(ly))
    except LyError as e:
        res['reject'] = f'LilyPond file not readable by the converter: {e}'
        return res
    lay = [s for s in p.scores if s['layout']]
    if it['score'] >= len(lay):
        res['reject'] = f'score {it["score"]} not in the file'
        return res
    sc = lay[it['score']]
    si = p.scores.index(sc)
    ms = sc if sc['midi'] else next((s for s in p.scores[si + 1:] if s['midi'] and not s['layout']), None)
    if ms is None:
        res['reject'] = 'no MIDI score in the file'
        return res
    mids = check.midis(folder)
    midi_scores = [s for s in p.scores if s['midi']]
    k = midi_scores.index(ms)
    base = os.path.splitext(os.path.basename(ly))[0]
    mname = f'{base}.mid' if k == 0 else f'{base}-{k}.mid'
    if mname not in mids and len(midi_scores) == 1 and len(mids) == 1:
        mname = list(mids)[0]
    if mname not in mids:
        res['reject'] = f'MIDI file {mname} not downloaded'
        return res
    m0 = smf.read(mids[mname])
    best = None
    for oct_ in ((0, -12, 12, -24, 24) if GUITAR else (0,)):
        m = shifted_midi(m0, -oct_)
        for rd in ('version', 'c1', 'f'):
            try:
                r = check.analyse(p, sc, ms, m, rd)
            except LyError as e:
                res['reject'] = f'evaluation: {e}'
                return res
            r['midiOct'] = oct_
            if best is None or r['score'] < best['score']:
                best = r
    m = shifted_midi(m0, -best['midiOct'])
    c = best['c']
    tl = best['tl']
    res['midi'] = {k2: v for k2, v in c.items() if 'list' not in k2}
    res['midi']['order'] = best['mode']
    fails = []
    if c['missing'] or c['extra']:
        fails.append(f"MIDI cross-check: {c['missing']} written notes not in the MIDI, {c['extra']} MIDI notes not written "
                     f"(first: {[(str(t), p2) for t, p2 in c['miss_list'][:3]]} / {[(str(t), p2) for t, p2 in c['extra_list'][:3]]})")
    if c['longer'] > c.get('covered', 0):
        fails.append(f"MIDI cross-check: {c['longer']} notes longer in the MIDI than written {[(str(t), p2, str(a2), str(b2)) for t, p2, a2, b2 in c['longer_list'][:3]]}")
    if tl.tremolo:
        fails.append(f'{tl.tremolo} single-note tremolo marks (the written note is not what is played)')
    # time signatures and keys against the MIDI (printed order only)
    if best['mode'] == 'printed':
        q = m.ppq * 4
        mts = []
        for tick, n, d in sorted(set(m.timesigs)):
            x = (F(tick - (c['offset'] if isinstance(c['offset'], int) else 0), q) if tick else F(0), n, d)
            if not mts or mts[-1][1:] != x[1:]:
                mts.append(x)
        lts = []
        for t, n, d in sorted(set(best['tlm'].times)) or [(F(0), 4, 4)]:
            if not lts or lts[-1][1:] != (n, d):
                lts.append((t, n, d))
        if [x[1:] for x in mts] != [x[1:] for x in lts]:
            fails.append(f'time signatures differ from the MIDI: {mts[:4]} vs {lts[:4]}')
        mks = []
        for tick, sf, mi in sorted(set(m.keysigs)):
            if not mks or mks[-1] != sf:
                mks.append(sf)
        lks = []
        for t, f in sorted(set(best['tlm'].keys)):
            if not lks or lks[-1] != f:
                lks.append(f)
        if mks and lks and mks != lks:
            fails.append(f'key signatures differ from the MIDI: {mks} vs {lks}')
    if fails:
        res['reject'] = '; '.join(fails)
        return res
    tempo = round(60000000 / m.tempos[0][1]) if m.tempos else None
    try:
        xml, info, final, segs = toxml.build(tl, best['evs'], tempo, it['en'], staves=1 if GUITAR else 2)
    except LyError as e:
        res['reject'] = f'MusicXML: {e}'
        return res
    except AssertionError as e:
        res['reject'] = f'MusicXML: duration grid {e}'
        return res
    res['info'] = info
    res['orn'] = tl.orn
    # expected playing-order notes (non-grace, ties merged)
    evs = final
    if segs:
        exp = []
        off = F(0)
        for s, e in segs:
            for x in evs:
                if not x.grace and s <= x.t < e:
                    exp.append((x.t - s + off, x))
            off += e - s
    else:
        exp = [(x.t, x) for x in evs if not x.grace]
    names = [s for s in tl.staves if s in {e.staff for e in evs}]
    # octave lines (\ottava): the notes under a line, for verify.ts's drawn-octave check (start, sounding MIDI, drawn -> sounding semitones)
    ott_semis = {1: 12, 2: 24, -1: -12, -2: -24}
    ott_expected = sorted([[str(t * 4), x.p.midi(), ott_semis[x.ott]] for t, x in exp if x.ott], key=lambda r: (F(r[0]), r[1]))
    expected = sorted([[str(t * 4), x.p.midi(), str(x.dur * 4), 1 if x.staff == names[0] else 2] for t, x in exp], key=lambda r: (F(r[0]), r[1]))
    url = source_url(it, ly)
    ck = C[it['ck']]
    shift = 0
    if GUITAR:
        # catalogue §3: the sounding pitch. An octave treble clef (treble_8 / G_8) codes the sound; a plain treble clef
        # codes the written note, an octave above it. Then the range rule: lowest note E2 (40) .. E3 (52).
        src_text = ' '.join(open(x, 'rb').read().decode('utf-8', 'replace') for x in [ly] + [os.path.join(os.path.dirname(ly), f) for f in os.listdir(os.path.dirname(ly)) if f.endswith(('.ly', '.ily'))])
        octave_clef = re.search(r'\\clef\s*"?(treble_8|G_8)', src_text) is not None
        coded = [x.p.midi() for x in final if not x.grace]
        auto = 0 if octave_clef else -12
        shift = it['shift'] if it.get('shift') is not None else auto
        lo, hi = min(coded) + shift, max(coded) + shift
        res['octave'] = {'clef8': octave_clef, 'auto': auto, 'shift': shift, 'codedLow': min(coded), 'codedHigh': max(coded),
                         'soundLow': lo, 'soundHigh': hi, 'midiOct': best['midiOct'],
                         'transposition': re.findall(r'\\transposition\s+[a-g][,\']*', src_text)[:1]}
        if lo < 40 or hi > 88:
            res['reject'] = f'sounding range {lo}..{hi} (shift {shift}) is outside the guitar (MIDI 40..88)'
            return res
        if lo > 52 and it.get('shift') is None:
            res['reject'] = f'lowest sounding note {lo} is above E3 (52) with shift {shift}: decide the octave by hand (catalogue §3)'
            return res
    credit = None
    if it['ccby'] and GUITAR:
        v = re.search(r'Attribution (\d\.\d)', lic).group(1)
        credit = GUITAR_CREDIT[h.get('maintainer')].format(v=v)
    meta = {
        'id': it['id'], 'type': it['type'], 'instrument': INSTRUMENT,
        **({'soundingShift': shift} if GUITAR else {}),
        'composer': {'en': ck[0], 'he': ck[1]}, 'composerKey': it['ck'] if it['ck'] != 'Anon' else 'Anonymous',
        'title': {'en': it['en'], 'he': it['he']}, 'catalogue': it['cat'], 'level': it['level'],
        'published': it['pub'],
        'publishedBasis': (it['pubBasis'].replace('{source}', h.get('source') or 'source not named') + (f"; composer unknown, {ck[3]} is an upper bound for the death year" if it['ck'] == 'Traditional' else '')) if it.get('pubBasis') else
        f"first publication {it['pub']} (catalogue, from memory: check against the edition); notes from the Mutopia edition: {h.get('source') or 'source not named'}"
        + ('; composer unknown — the notebook dates from 1725, so 1800 is an upper bound for the death year' if it['ck'] == 'Anon' else ''),
        **({'composerBorn': ck[2]} if ck[2] else {}), 'composerDied': ck[3],
        'sourceUrl': url,
        'sourceEdition': f"Mutopia Project {h.get('footer', '').replace('Mutopia-', '')} LilyPond file typeset by {h.get('maintainer') or 'unknown'} "
                         f"from {h.get('source') or 'an unnamed edition'}; converted by the LilyPond + MIDI cross-check (every note's pitch and onset matched the Mutopia MIDI); not yet checked against a scan",
        'licence': h.get('license') or h.get('copyright'),
        **({'attribution': credit} if credit else {'attribution': f"Typeset by {h.get('maintainer')} for the Mutopia Project (mutopiaproject.org), {h.get('footer', '').replace('Mutopia-', 'ref. ')}; licensed under Creative Commons Attribution 3.0 (CC BY 3.0); converted to MusicXML for this app"} if it['ccby'] else {}),
        'technique': it['tags'], 'essential': it['essential'], 'qa': 'unchecked',
        'timing': it['timing'] or ('flexible' if C[it['ck']][4] in ('romantic', 'impressionist') and it['type'] == 'piece' else 'strict'),
        'period': it.get('period') or C[it['ck']][4], 'style': it.get('style') or 'classical',
        **({'character': it['character']} if it.get('character') else {}),
        **({'tempoMark': it['tempoMark']} if it.get('tempoMark') else {}),
        **({'family': it['family']} if it['family'] else {}),
        **({'tempo': tempo} if False else {}),
        'notes': {'kind': 'score', 'file': f"{'guitar/' if GUITAR else ''}{it['id']}.musicxml"},
        **({'levelBasis': it['levelNote']} if it.get('levelNote') else {}),
    }
    if it.get('fix'):
        xml, expected = apply_fix(it['fix'], xml, expected)
        meta['sourceEdition'] = meta['sourceEdition'].replace('; not yet checked against a scan', '. ' + it['fix']['edition'])
    res['meta'] = meta
    res['levelBasis'] = it['levelBasis']
    if GUITAR:
        res['row'] = it['row']
    open(os.path.join(OUT, f"{it['id']}.musicxml"), 'w', encoding='utf-8', newline='\n').write(xml)
    json.dump(expected, open(os.path.join(OUT, f"{it['id']}.expected.json"), 'w'))
    if ott_expected:
        json.dump(ott_expected, open(os.path.join(OUT, f"{it['id']}.ott.json"), 'w'))
    json.dump(meta, open(os.path.join(OUT, f"{it['id']}.meta.json"), 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
    res['ok'] = True
    return res


def apply_fix(fix, xml, expected):
    """An edition check's verdict (manifest fix=): the scan's notes replace the Mutopia notes where they disagree. Each
    xml (old, new) must occur exactly once; 'expected' lists (at, drop, add): at quarter onset 'at' the MIDI notes in
    drop leave the expected list, and each (midi, quarter onset, quarter duration) in add joins it on the staff of the
    first dropped note."""
    for old, new in fix['xml']:
        assert xml.count(old) == 1, f'fix: {old[:60]}... found {xml.count(old)} times'
        xml = xml.replace(old, new)
    out = list(expected)
    for at, drop, add in fix['expected']:
        hit = [r for r in out if F(r[0]) == F(at) and r[1] in drop]
        assert len(hit) == len(drop), f'fix: {drop} not all found at {at}'
        out = [r for r in out if r not in hit]
        out += [[str(F(t)), m, str(F(d)), hit[0][3]] for m, t, d in add]
    return xml, sorted(out, key=lambda r: (F(r[0]), r[1]))


def shifted_midi(m, d):
    """The MIDI with every note moved by d semitones (a copy; d = 0 returns it as is)."""
    if not d:
        return m
    import copy
    m2 = copy.copy(m)
    m2.tracks = [{**tr, 'notes': [(on, off, pitch + d, vel, ch) for on, off, pitch, vel, ch in tr['notes']]} for tr in m.tracks]
    return m2


report = []
for it in ITEMS:
    if ONLY and ONLY not in it['id']:
        continue
    try:
        r = run_item(it)
    except Exception as e:
        r = {'id': it['id'], 'folder': it['folder'], 'level': it['level'], 'type': it['type'], 'reject': f'converter crash {type(e).__name__}: {e}'}
        traceback.print_exc()
    report.append(r)
    print(('OK   ' if r.get('ok') else 'SKIP ') + r['id'], '' if r.get('ok') else r['reject'][:200])
json.dump(report, open(os.path.join(OUT, '_report.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=1, default=str)
