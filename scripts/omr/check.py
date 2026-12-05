"""Check each OMR result against the edition and write the admitted études for the library pipeline.

There is no reference MIDI for an OMR result, so the checks are (all must pass, any failure rejects the étude):
  1. bar sums   every bar of every voice adds up to the time signature (a pickup at the start, a short final bar
                after a pickup, and a short bar + short bar pair around a repeat / double bar are allowed); voices
                without gaps or overlaps
  2. signatures the key and time signature in force at every system start equal the printed ones (the edition's own
                glyphs); the clef at every system start, too
  3. range      every note on the instrument; both hands present; right hand above the left on average
  4. second     the edition's own vector glyphs, read independently (pdfvec.py): per bar and staff the same notes
     reading   (pitch, head kind whole / half / black, grace), the same number of bars per system, onsets in the same
                order as the heads stand on the page (notes struck together line up across the staves), the same ties
  plus: no ottava lines (the app does not read octave-shift marks) and one part with two staves.
The picture check (5) is done by eye on the sheets render.py makes.

usage: python -I scripts/omr/check.py <set> <edition.pdf> <cropDir> <omrDir> <outDir>
Writes <outDir>/<id>.musicxml / .expected.json / .meta.json for admitted études (verify.ts + install.py read them)
and <outDir>/_omr_report.json with every étude's checks and numbers."""
import json
import os
import re
import sys
import xml.etree.ElementTree as ET
from collections import Counter, defaultdict
from fractions import Fraction as F

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
sys.stdout.reconfigure(encoding='utf-8')
import mxl
import pdfvec
from manifest_omr import EDITIONS, ROWS

SET, PDF, CROPS, OMR, OUT = sys.argv[1:6]
ONLY = sys.argv[6] if len(sys.argv) > 6 else None
os.makedirs(OUT, exist_ok=True)
ED = EDITIONS[SET]
GIDMAP = pdfvec.GID_MAPS.get(SET)
doc = pdfvec.open_pdf(PDF)
SYSTEMS = json.load(open(os.path.join(CROPS, '_systems.json')))
C = {'Czerny': ('Carl Czerny', 'קרל צ׳רני', 1791, 1857, 'romantic'),
     'Burgmüller': ('Friedrich Burgmüller', 'פרידריך בורגמילר', 1806, 1874, 'romantic')}

_page_cache = {}


def page_data(pno):
    if pno not in _page_cache:
        p = doc[pno - 1]
        _, vl = pdfvec.lines(p)
        _page_cache[pno] = dict(page=p, gl=pdfvec.glyphs(p, GIDMAP), vl=vl, staves=pdfvec.staves(p),
                                systems=pdfvec.systems(p), curves=pdfvec.curves(p))
    return _page_cache[pno]


def kind_of(t):
    return 'whole' if t in ('whole', 'breve') else 'half' if t == 'half' else 'black'


def bar_target(time):
    return F(4 * time[0], time[1])


def check_bar_sums(bars, errs):
    """Rule 1. Returns the indices of legitimately short bars (they get implicit="yes" in the output)."""
    n = len(bars)
    lens = [b['length'] for b in bars]
    targets = [bar_target(b['state']['time']) for b in bars]
    short = [i for i in range(n) if lens[i] != targets[i]]
    ok_short = set()
    for i in short:
        if lens[i] > targets[i]:
            continue
        if i == 0:
            ok_short.add(i)
        elif i == n - 1 and 0 in ok_short and lens[0] + lens[i] == targets[i]:
            ok_short.add(i)
        elif i + 1 < n and lens[i + 1] < targets[i + 1] and lens[i] + lens[i + 1] == targets[i] and \
                (bars[i]['repeat_end'] or bars[i + 1]['repeat_start'] or bars[i]['barstyle'] in ('light-light', 'light-heavy') or bars[i + 1]['ending']):
            ok_short.update((i, i + 1))
        elif i - 1 in ok_short and i - 1 >= 0 and lens[i - 1] + lens[i] == targets[i]:
            ok_short.add(i)
    for i in short:
        if i not in ok_short:
            errs.append(f'bar {i + 1}: lasts {lens[i]} quarters, the time signature asks {targets[i]}')
    # per voice: contiguous, no overlaps, ending at the bar's length
    for i, b in enumerate(bars):
        L = lens[i] if i in ok_short else targets[i]
        by_voice = defaultdict(list)
        for nt in b['notes']:
            if nt['grace'] or nt['chord']:
                continue
            by_voice[(nt['voice'])].append((nt['at'], nt['at'] + nt['dur']))
        for fw in b['forwards']:
            by_voice[fw['voice'] or '?'].append((fw['at'], fw['at'] + fw['dur']))
        for v, evs in by_voice.items():
            evs.sort()
            t = F(0)
            for a, e in evs:
                if a < t:
                    errs.append(f'bar {i + 1} voice {v}: overlapping notes at {a}')
                    break
                if a > t:
                    errs.append(f'bar {i + 1} voice {v}: gap {t}..{a}')
                    break
                t = e
            else:
                if t != L:
                    errs.append(f'bar {i + 1} voice {v}: ends at {t}, the bar lasts {L}')
    return ok_short


def check_tie_pairs(bars, errs):
    """Every tie start must meet a tie stop on the same staff and pitch exactly where it ends (same bar, or the next
    bar's start); every tie stop must have that start. A dangling tie would make the parser merge the wrong notes."""
    def at_end(i, n):
        e = n['at'] + n['dur']
        if e < bars[i]['length']:
            return [(i, e)]
        return [(i + 1, F(0))] if i + 1 < len(bars) else []
    for i, b in enumerate(bars):
        for n in b['notes']:
            if n['grace'] or 'midi' not in n or not n['tie_start']:
                continue
            ok = False
            for j, t in at_end(i, n):
                ok = ok or any(m.get('tie_stop') and m.get('midi') == n['midi'] and m['staff'] == n['staff'] and m['at'] == t
                               and not m['grace'] for m in bars[j]['notes'])
            if not ok:
                errs.append(f'bar {i + 1} staff {n["staff"]}: a tie from midi {n["midi"]} that reaches no note')
    for i, b in enumerate(bars):
        for m in b['notes']:
            if m['grace'] or 'midi' not in m or not m['tie_stop']:
                continue
            ok = any(n.get('tie_start') and n.get('midi') == m['midi'] and n['staff'] == m['staff'] and not n['grace']
                     and (i, m['at']) in at_end(j, n) for j in (i - 1, i) if j >= 0 for n in bars[j]['notes'])
            if not ok:
                errs.append(f'bar {i + 1} staff {m["staff"]}: a tie into midi {m["midi"]} from no note')


def system_starts(bars):
    starts = [0] + [i for i, b in enumerate(bars) if (b['new_system'] or b['new_page']) and i > 0]
    return starts


def in_force(bars, i, field):
    return bars[i]['state'][field]


def compare(eid, bars, errs, stats):
    """Rules 2 and 4 against the edition's vector reading."""
    systems = SYSTEMS[eid]
    starts = system_starts(bars)
    if len(starts) != len(systems):
        errs.append(f'{len(starts)} systems in the OMR result, {len(systems)} in the edition')
        return
    bounds = starts + [len(bars)]
    pdf_heads = matched = 0
    for si, (pno, sidx) in enumerate(systems):
        pd = page_data(pno)
        sysd = pd['systems'][sidx]
        r = pdfvec.read_system(pd['page'], sysd, pd['gl'], pd['vl'], pd['staves'])
        sp = r['space']
        ombars = bars[bounds[si]:bounds[si + 1]]
        if r['ottava']:
            errs.append(f'system {si + 1}: an ottava line (the app does not read octave shifts)')
        for w in r['warnings']:
            errs.append(f'system {si + 1}: edition reading: {w}')
        # signatures at the system start
        b0 = ombars[0] if ombars else None
        if b0 is None:
            errs.append(f'system {si + 1}: no bars')
            continue
        st = b0['state']
        for k in (0, 1):
            if r['key'][k] != st['key']:
                errs.append(f'system {si + 1} staff {k + 1}: key {st["key"]} in the OMR result, {r["key"][k]} printed')
        if r['time'] is not None and tuple(r['time']) != tuple(st['time']):
            errs.append(f'system {si + 1}: time {st["time"]} in the OMR result, {r["time"]} printed')
        if r['time'] is None and any(b['time'] for b in ombars) and si > 0:
            errs.append(f'system {si + 1}: a time signature in the OMR result that is not printed at the system start')
        for k in (0, 1):
            # the clef sequence of the system (start clef + changes, repeats of the same clef dropped)
            pr = []
            for _, c in r['clefs'][k]:
                if not pr or pr[-1] != c:
                    pr.append(c)
            om = [st['clefs'].get(k + 1, ('?',))[0]]
            for b in ombars:
                for kk, (cl, pos) in b['clefs'].items():
                    if kk == k + 1 and not (b is b0 and pos == 0) and cl[0] != om[-1]:
                        om.append(cl[0])
            if pr and pr != om:
                errs.append(f'system {si + 1} staff {k + 1}: clefs {om} in the OMR result, {pr} printed')
        if len(r['bars']) != len(ombars):
            errs.append(f'system {si + 1}: {len(ombars)} bars in the OMR result, {len(r["bars"])} in the edition')
            continue
        for bi, (pb, ob) in enumerate(zip(r['bars'], ombars)):
            where = f'bar {ob["index"] + 1}'
            placed = []  # (onset, x, staff, midi)
            dots_bad = []
            for k in (1, 2):
                ph = pb.get(k, [])
                on = [n for n in ob['notes'] if n['staff'] == k and not n['rest'] and 'midi' in n]
                pdf_heads += sum(1 for h in ph if not h[2])
                want = Counter((h[0], h[1], h[2]) for h in ph)
                got = Counter((n['midi'], kind_of(n['type']), n['grace']) for n in on)
                common = sum((want & got).values())
                matched += sum(c for (m, kd, g), c in (want & got).items() if not g)
                if want != got:
                    miss = list((want - got).elements())[:4]
                    extra = list((got - want).elements())[:4]
                    errs.append(f'{where} staff {k}: edition has {miss} not in the OMR result; OMR has {extra} not printed')
                    continue
                # pair OMR notes with heads: same pitch / kind / grace, in time order vs left-to-right order
                groups_p = defaultdict(list)
                for h in ph:
                    groups_p[(h[0], h[1], h[2])].append(h)
                groups_o = defaultdict(list)
                for n in on:
                    groups_o[(n['midi'], kind_of(n['type']), n['grace'])].append(n)
                for key, hs in groups_p.items():
                    hs.sort(key=lambda h: h[3])
                    ns = sorted(groups_o[key], key=lambda n: n['at'])
                    for h, n in zip(hs, ns):
                        n['_x'] = h[3]
                        n['_y'] = h[4]
                        if len(h) > 5 and not n['grace'] and (h[5] > 0) != (n.get('dots', 0) > 0):
                            dots_bad.append(f'{where} staff {k}: midi {n["midi"]} {"dotted" if h[5] else "undotted"} in the edition, '
                                            f'{"dotted" if n.get("dots") else "undotted"} in the OMR result')
                        if not n['grace']:
                            placed.append((n['at'], h[3], k, n['midi']))
            # onset order against the page order (both staves together)
            placed.sort()
            bad = None
            for a in range(len(placed)):
                for b in range(a + 1, len(placed)):
                    ta, xa = placed[a][0], placed[a][1]
                    tb, xb = placed[b][0], placed[b][1]
                    if ta == tb and abs(xa - xb) > 1.8 * sp:
                        bad = f'notes struck together at {ta} stand {abs(xa - xb) / sp:.1f} spaces apart on the page'
                    elif ta < tb and xb < xa - 0.6 * sp:
                        bad = f'a note at {tb} stands left of a note at {ta}'
                    if bad:
                        break
                if bad:
                    break
            if bad:
                errs.append(f'{where}: {bad} (a rhythm error)')
            errs.extend(dots_bad[:2])
        # ties inside the system: consecutive same-pitch notes on a staff
        for k in (1, 2):
            seq = []
            for b in ombars:
                for n in b['notes']:
                    if n['staff'] == k and not n['rest'] and not n['grace'] and '_x' in n:
                        seq.append((b['index'], n['at'], n))
            by_pitch = defaultdict(list)
            for bidx, at, n in seq:
                by_pitch[n['midi']].append((bidx, at, n))
            for m, lst in by_pitch.items():
                lst.sort(key=lambda t: t[2]['_x'])
                for (b1, a1, n1), (b2, a2, n2) in zip(lst, lst[1:]):
                    # only neighbours in time: n2 starts where n1 ends
                    end1 = (b1, a1 + n1['dur'])
                    if not ((b1 == b2 and a1 + n1['dur'] == a2) or (b2 == b1 + 1 and a2 == 0 and a1 + n1['dur'] == bars[b1]['length'])):
                        continue
                    vec = pdfvec.has_tie(pd['curves'], n1['_x'], n2['_x'], n1['_y'], sp)
                    om = n1['tie_start'] and n2['tie_stop']
                    if vec != om:
                        errs.append(f'bar {b1 + 1} staff {k}: tie {"printed, missing in the OMR result" if vec else "in the OMR result, not printed"} (midi {m})')
        # an OMR tie must join neighbours on the same staff (across a system break: checked by eye)
        stats['ties'] = stats.get('ties', 0) + sum(1 for b in ombars for n in b['notes'] if n.get('tie_start'))
    stats['pdfHeads'] = pdf_heads
    stats['matchedHeads'] = matched


def check_range(bars, errs, stats):
    s1 = [n['midi'] for b in bars for n in b['notes'] if 'midi' in n and n['staff'] == 1 and not n['grace']]
    s2 = [n['midi'] for b in bars for n in b['notes'] if 'midi' in n and n['staff'] == 2 and not n['grace']]
    stats['range'] = [min(s1 + s2 or [0]), max(s1 + s2 or [0])]
    if not s1 or not s2:
        errs.append('a hand has no notes')
        return
    if min(s1 + s2) < 21 or max(s1 + s2) > 108:
        errs.append(f'notes outside the piano: {min(s1 + s2)}..{max(s1 + s2)}')
    m1 = sorted(s1)[len(s1) // 2]
    m2 = sorted(s2)[len(s2) // 2]
    if m1 < m2:
        errs.append(f'the right hand sits below the left (median {m1} vs {m2})')
    if min(s1) < 36 or max(s2) > 96:
        errs.append(f'implausible hand range: right {min(s1)}..{max(s1)}, left {min(s2)}..{max(s2)}')


def expected_notes(bars):
    """The notes the app's parser must produce: score.ts performanceOrder + bar beats rule + tie merge."""
    mxl.fill_endings(bars)
    order = mxl.performance_order(bars)
    t = F(0)
    out = []
    open_ = {}
    for k, ri in enumerate(order):
        b = bars[ri]
        full = bar_target(b['state']['time'])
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
            out.append(pn)
            if n['tie_start']:
                open_[key] = pn
            else:
                open_.pop(key, None)
        t += beats
    return sorted([[str(x['start']), x['midi'], str(x['dur']), x['staff']] for x in out], key=lambda r: (F(r[0]), r[1]))


def clean_xml(data, row, short):
    """The OMR MusicXML, made fit for the library: no local paths, the work's title and composer, short bars marked
    implicit, fingerings and words removed (not cross-checked)."""
    root = ET.fromstring(data)
    for tag in ('identification', 'credit', 'work', 'movement-number', 'movement-title'):
        for el in root.findall(tag):
            root.remove(el)
    work = ET.Element('work')
    ET.SubElement(work, 'work-title').text = f"{row['en']} ({row['cat']})"
    root.insert(0, work)
    ident = ET.Element('identification')
    cr = ET.SubElement(ident, 'creator', type='composer')
    cr.text = C[row['ck']][0]
    rights = ET.SubElement(ident, 'rights')
    rights.text = f"Notes: IMSLP #{ED['imslp']}, edition by {ED['editor']} ({ED['year']}), {ED['licence_imslp']}"
    enc = ET.SubElement(ident, 'encoding')
    ET.SubElement(enc, 'software').text = 'Audiveris 5.11.0 (optical music recognition), checked by scripts/omr/check.py'
    root.insert(1, ident)
    for part in root.findall('part'):
        for i, m in enumerate(part.findall('measure')):
            if i in short:
                m.set('implicit', 'yes')
            for note in m.findall('note'):
                for nt in note.findall('notations'):
                    for tech in nt.findall('technical'):
                        for f in tech.findall('fingering'):
                            tech.remove(f)
                        if len(tech) == 0:
                            nt.remove(tech)
                    if len(nt) == 0:
                        note.remove(nt)
            for d in m.findall('direction'):
                if d.find('direction-type/words') is not None:
                    m.remove(d)
    body = ET.tostring(root, encoding='unicode')
    return '<?xml version="1.0" encoding="UTF-8"?>\n<!DOCTYPE score-partwise PUBLIC "-//Recordare//DTD MusicXML 4.0 Partwise//EN" "http://www.musicxml.org/dtds/partwise.dtd">\n' + body + '\n'


TAG_FAMILY = {'scales': 'scales', 'broken-chords': 'arpeggios', 'arpeggios': 'arpeggios', 'double-notes': 'advanced',
              'five-finger': 'fingers', 'velocity': 'fingers', 'repeated-notes': 'fingers', 'independence': 'k-indep',
              'legato': None, 'staccato': None}


def tags_from_notes(bars):
    """Coarse technique tags from the right hand's notes (a hint, like the level)."""
    rh = defaultdict(list)
    staccato = 0
    for b in bars:
        for n in b['notes']:
            if 'midi' in n and n['staff'] == 1 and not n['grace']:
                rh[(b['index'], n['at'])].append(n['midi'])
    onsets = sorted(rh)
    tops = [max(rh[o]) for o in onsets]
    ivs = [abs(b - a) for a, b in zip(tops, tops[1:])]
    if not ivs:
        return ['five-finger']
    step = sum(1 for i in ivs if 1 <= i <= 2) / len(ivs)
    third = sum(1 for i in ivs if 3 <= i <= 5) / len(ivs)
    dbl = sum(1 for o in onsets if len(rh[o]) >= 2) / len(onsets)
    durs = [n['dur'] for b in bars for n in b['notes'] if 'midi' in n and n['staff'] == 1 and not n['grace']]
    fast = sum(1 for d in durs if d <= F(1, 4)) / max(1, len(durs))
    # a scale run: 7+ steps in one direction
    run = best = 0
    for a, b in zip(tops, tops[1:]):
        d = b - a
        run = run + 1 if 1 <= abs(d) <= 2 and (run == 0 or (d > 0) == up) else (1 if 1 <= abs(d) <= 2 else 0)
        up = d > 0
        best = max(best, run)
    span = max(tops) - min(tops)
    tags = []
    if dbl > 0.35:
        tags.append('double-notes')
    if best >= 7 and span > 9:
        tags.append('scales')
    elif third > 0.45 and third > step:
        tags.append('broken-chords')
    elif step > 0.5 or span <= 9:
        tags.append('five-finger')
    if fast > 0.5:
        tags.append('velocity')
    if not tags:
        tags = ['five-finger']
    tags.append('legato' if fast <= 0.5 else 'staccato' if False else 'legato')
    out = []
    for t in tags:
        if t not in out:
            out.append(t)
    return out[:3]


report = []
for row in ROWS:
    if row['set'] != SET or (ONLY and ONLY != row['id']):
        continue
    eid = row['id']
    res = dict(id=eid, level=row['level'])
    errs = []
    stats = {}
    path = os.path.join(OMR, f'{eid}.mxl')
    if eid not in SYSTEMS:
        res['reject'] = ['not in the edition crop']
        report.append(res)
        continue
    if not os.path.exists(path):
        res['reject'] = ['no OMR result (Audiveris exported nothing)']
        report.append(res)
        continue
    try:
        data, fixed_div = mxl.fix_divisions(mxl.load_xml(path))
        root, parts = mxl.parse(data)
    except Exception as e:
        res['reject'] = [f'OMR result not readable: {type(e).__name__}: {e}']
        report.append(res)
        print('REJECT', eid, res['reject'][0])
        continue
    if len(parts) != 1:
        errs.append(f'{len(parts)} parts (want one piano part)')
    bars = parts[0]
    staves_n = root.find('part/measure/attributes/staves')
    if staves_n is None or staves_n.text != '2':
        errs.append('not a two-staff part')
    if any(b['octave_shift'] for b in bars):
        errs.append('octave-shift marks')
    stats['bars'] = len(bars)
    stats['divisionsRepaired'] = fixed_div
    stats['notes'] = sum(1 for b in bars for n in b['notes'] if 'midi' in n and not n['grace'])
    stats['grace'] = sum(1 for b in bars for n in b['notes'] if n['grace'])
    short = check_bar_sums(bars, errs)
    check_tie_pairs(bars, errs)
    for i in short:
        bars[i]['implicit_out'] = True
    try:
        compare(eid, bars, errs, stats)
    except Exception as e:  # a reader limitation is a reject, never a pass
        errs.append(f'cross-check crashed: {type(e).__name__}: {e}')
    check_range(bars, errs, stats)
    res['stats'] = stats
    res['keys'] = sorted({b['state']['key'] for b in bars})
    res['times'] = sorted({tuple(b['state']['time']) for b in bars})
    if errs:
        res['reject'] = errs
        report.append(res)
        print('REJECT', eid, len(errs), errs[0][:150])
        continue
    tags = row['tags'] or tags_from_notes(bars)
    fam = row['family'] or next((TAG_FAMILY[t] for t in tags if TAG_FAMILY.get(t)), 'fingers')
    ck = C[row['ck']]
    src = f"https://imslp.org/wiki/Special:ImagefromIndex/{ED['imslp']}"
    meta = {
        'id': eid, 'type': 'etude', 'instrument': 'piano',
        'composer': {'en': ck[0], 'he': ck[1]}, 'composerKey': row['ck'],
        'title': {'en': row['en'], 'he': row['he']}, 'catalogue': row['cat'], 'level': row['level'],
        'published': ED['pub'],
        'publishedBasis': f"{ED['pubBasis']}; notes from the IMSLP edition #{ED['imslp']} ({ED['editor']}, {ED['year']})",
        'composerBorn': ck[2], 'composerDied': ck[3],
        'sourceUrl': src,
        'sourceEdition': f"IMSLP #{ED['imslp']}, typeset by {ED['editor']} ({ED['year']}, {ED['engraver']}; IMSLP: {ED['licence_imslp']}); "
                         "read by optical music recognition (Audiveris 5.11) and cross-checked against the edition's own vector "
                         "glyphs (every notehead's pitch and kind, bar by bar; onset order; ties), bar sums, key / time / clefs; "
                         "fingering not taken over; not yet checked against a scan by a human",
        'licence': ED['licence'],
        **({'attribution': f"Notes from the edition by {ED['editor']} ({ED['year']}), IMSLP #{ED['imslp']} ({src}), licensed under "
                           f"CC BY 4.0 (https://creativecommons.org/licenses/by/4.0/); read by optical music recognition and converted "
                           f"to MusicXML for this app (fingering and text not taken over)"} if ED['licence'].startswith('CC BY') else {}),
        'technique': tags, 'essential': row['essential'], 'qa': 'unchecked', 'timing': row['timing'],
        'period': ck[4], 'style': 'classical', 'family': fam,
        'notes': {'kind': 'score', 'file': f'{eid}.musicxml'},
    }
    xml = clean_xml(data, row, short)
    # the expected notes come from the cleaned file (re-read), so the round trip tests the parser on what ships
    _, parts2 = mxl.parse(xml.encode('utf-8'))
    bars2 = parts2[0]
    for i in short:
        bars2[i]['implicit_out'] = True
    exp = expected_notes(bars2)
    open(os.path.join(OUT, f'{eid}.musicxml'), 'w', encoding='utf-8', newline='\n').write(xml)
    json.dump(exp, open(os.path.join(OUT, f'{eid}.expected.json'), 'w'))
    json.dump(meta, open(os.path.join(OUT, f'{eid}.meta.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
    res['ok'] = True
    res['tags'] = tags
    report.append(res)
    print('OK    ', eid, stats)

rp = os.path.join(OUT, f'_omr_report_{SET}.json')
json.dump(report, open(rp, 'w', encoding='utf-8'), ensure_ascii=False, indent=1, default=str)
print(sum(1 for r in report if r.get('ok')), '/', len(report), 'admitted')
