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
  5. octave    (0.178) octave-shift lines are read from the edition (pdfvec.ottava_spans: the mark, its dashed line,
     lines     the end hook, "(8)" continuations across systems); the OMR result's own shift marks are undone first
                (Audiveris shifts the notes between a start and its stop, and none after a start it never stops), so
                rule 4 compares written pitches; then the notes under an edition line get their sounding pitch and the
                output gets one start / stop pair per line, re-read with the app's rule (mxl.note_shifts = score.ts)
  plus: one part with two staves.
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
                                systems=pdfvec.systems(p), curves=pdfvec.curves(p), ol=pdfvec.dashed_lines(p))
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
    # a pick-up bar and the short bar that completes it need not stand side by side: with repeats and endings a section's pick-up is
    # completed by the bar that closes it (or by a second ending). Short bars are matched in order, each with the earliest open
    # short bar of one repeat-sign neighbourhood that makes up the time signature exactly (sums are exact, so a stray match is rare)
    open_ = []
    for i in short:
        if lens[i] > targets[i]:
            continue
        k = next((k for k in open_ if lens[k] + lens[i] == targets[i]), None)
        if k is not None and (bars[k]['repeat_start'] or bars[i]['repeat_end'] or bars[i]['ending'] or bars[k]['barstyle'] in ('light-light', 'light-heavy', 'heavy-light')
                              or bars[i]['barstyle'] in ('light-light', 'light-heavy', 'heavy-light') or (k + 1 < n and bars[k + 1]['repeat_start'])):
            open_.remove(k)
            ok_short.update((k, i))
        else:
            open_.append(i)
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
    prev_semis = {1: 0, 2: 0}
    going_on = {1: False, 2: False}  # an octave line running on into the next system, per staff
    chain = {0: 0, 1: None, 2: None}  # [0] = lines so far; per staff the line a continuation belongs to
    for si, (pno, sidx) in enumerate(systems):
        pd = page_data(pno)
        sysd = pd['systems'][sidx]
        r = pdfvec.read_system(pd['page'], sysd, pd['gl'], pd['vl'], pd['staves'], olines=pd['ol'])
        sp = r['space']
        ombars = bars[bounds[si]:bounds[si + 1]]
        # rule 5: a line runs on only into a "(8)" continuation on the next system, and every "(8)" continues one
        ott = r['ottavas']
        # MuseScore prints no "(8)" where a line runs on: the continuation is a dashed line that starts at the system's left
        # edge on the staff's side; a line that reaches the system end without a hook and has no such piece next ended there
        hs_, vs_ = pd['ol']
        for k in (1, 2):
            if going_on[k] and not any(o['cont_in'] for o in ott if o['staff'] == k):
                st_ = sysd[k - 1]
                cand = [h for h in hs_ if h[1] <= r['x0'] + 3 * sp and h[2] > r['x0'] + 3 * sp
                        and ((st_['top'] - 7 * sp <= h[0] < st_['top']) if k == 1 else (st_['bottom'] < h[0] <= st_['bottom'] + 7 * sp))]
                if cand:
                    y_, _, xe_ = max(cand, key=lambda h: h[2])
                    grown = True
                    while grown:
                        grown = False
                        for h in hs_:
                            if abs(h[0] - y_) < 0.3 and xe_ < h[2] and h[1] <= xe_ + 1.5 * sp:
                                xe_, grown = h[2], True
                    hook = any(abs(v[0] - xe_) < 0.8 and (abs(v[1] - y_) < 0.8 or abs(v[2] - y_) < 0.8) for v in vs_)
                    ott.append(dict(staff=k, semis=prev_semis[k], x0=r['x0'], x1=xe_, cont_in=True, cont_out=xe_ >= r['x1'] - 1.5 and not hook))
                else:
                    going_on[k] = False
        for k in (1, 2):
            cont = any(o['cont_in'] for o in ott if o['staff'] == k)
            if going_on[k] != cont:
                errs.append(f'system {si + 1} staff {k}: ' + ('an octave line runs on from the system before without a continuation mark'
                                                             if going_on[k] else 'an octave continuation mark with no line before it'))
            going_on[k] = any(o['cont_out'] for o in ott if o['staff'] == k)
            for o in ott:
                if o['staff'] == k and o['cont_out']:
                    prev_semis[k] = o['semis']
        # one line = one chain of pieces (a "(8)" piece carries on the line of the system before)
        for o in sorted(ott, key=lambda o: o['x0']):
            if not o['cont_in']:
                chain[0] += 1
                chain[o['staff']] = chain[0]
            o['chain'] = chain[o['staff']]

        def shift_at(k, x, ott=ott, sp=sp):
            hit = [o for o in ott if o['staff'] == k and o['x0'] - 0.8 * sp <= x <= o['x1'] + 0.5 * sp]
            return (hit[0]['semis'], hit[0]['chain']) if hit else (0, None)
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
            st_ = sysd[k]
            hx = [g[1] for g in pd['gl'] if (g[0] in pdfvec.HEAD or g[0] in pdfvec.RESTS) and st_['top'] - 6 <= g[2] <= st_['bottom'] + 6]
            first_hx = min(hx) if hx else None
            cl_ = sorted(r['clefs'][k])
            # clefs printed one after the other before the first note: only the last one is in force
            cl_ = [c for i, c in enumerate(cl_) if not (first_hx is not None and c[0] < first_hx and i + 1 < len(cl_) and cl_[i + 1][0] < first_hx)]
            for _, c in cl_:
                if not pr or pr[-1] != c:
                    pr.append(c)
            om = [st['clefs'].get(k + 1, ('?',))[0]]
            for b in ombars:
                for kk, cl, pos in b.get('clef_seq', []):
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
                        n['shift'], n['line'] = shift_at(k, h[3])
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
    if any(going_on.values()):
        errs.append('an octave line runs on past the last system')
    stats['pdfHeads'] = pdf_heads
    stats['matchedHeads'] = matched


def undo_omr_shifts(bars, stats):
    """Rule 5, first half: the OMR result's notes back to their written pitch. Audiveris writes the sounding pitch for
    the notes between an octave-shift start and its stop, and leaves the notes after a start without a stop as written
    (Op. 599 Nos. 89 / 91). A wrong guess here shows up as an octave error in rule 4, never as a pass."""
    stats['omrOctaveMarks'] = sum(len(b['octave_shift']) for b in bars)
    stats['omrShifted'] = mxl.note_shifts(bars, mxl.shift_spans(bars, unclosed='none'))
    for b in bars:
        for n in b['notes']:
            n['aud'] = n.pop('ott')
            if 'midi' in n and n['aud']:
                n['midi'] -= n['aud']


def apply_edition_shifts(bars, errs, stats):
    """Rule 5, second half: the notes under an edition line (rule 4 paired every note with its printed head) sound
    `shift` semitones from where they are written; a grace note must stand on its main note's side of a line."""
    k = 0
    for b in bars:
        for n in b['notes']:
            n.setdefault('shift', 0)
            if 'midi' in n and n['shift']:
                n['midi'] += n['shift']
                k += 0 if n['grace'] else 1
        for g in b['notes']:
            if not g['grace'] or 'midi' not in g:
                continue
            main = [n for n in b['notes'] if not n['grace'] and 'midi' in n and n['staff'] == g['staff'] and n['at'] == g['at']]
            if main and main[0]['shift'] != g['shift']:
                errs.append(f'bar {b["index"] + 1} staff {g["staff"]}: a grace note and its main note on two sides of an octave line')
    stats['octaveShifted'] = k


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
            pn = dict(start=t + n['at'], midi=n['midi'], dur=n['dur'], staff=1 if hand == 'R' else 2, ott=n.get('ott', 0))
            out.append(pn)
            if n['tie_start']:
                open_[key] = pn
            else:
                open_.pop(key, None)
        t += beats
    rows = sorted([[str(x['start']), x['midi'], str(x['dur']), x['staff']] for x in out], key=lambda r: (F(r[0]), r[1]))
    ott = sorted([[str(x['start']), x['midi'], x['ott']] for x in out if x['ott']], key=lambda r: (F(r[0]), r[1]))
    return rows, ott


def octave_marks(root, bars):
    """Rule 5 in the output: the OMR result's own octave-shift marks out, each note's octave rewritten to its sounding
    pitch (written + edition shift), and one start / stop pair per run of shifted notes on a staff: the start before
    the run's first chord, the stop right after its last chord (the app's rule: start included, stop excluded)."""
    parent = {c: p for p in root.iter() for c in p}
    for b in bars:
        for o in b['octave_shift']:
            d = o['el']
            if d not in parent:
                continue
            dts = d.findall('direction-type')
            if all(dt.find('octave-shift') is not None for dt in dts):
                parent.pop(d).remove(d)
            else:
                for dt in dts:
                    if dt.find('octave-shift') is not None:
                        d.remove(dt)
    for b in bars:
        for n in b['notes']:
            delta = n.get('shift', 0) - n.get('aud', 0)
            if 'midi' in n and delta:
                o = n['el'].find('pitch/octave')
                o.text = str(int(o.text) + delta // 12)
    kept = {1: [], 2: []}  # per staff: (semis, first onset, last onset) of the marks written
    for staff, voice in sorted({(n['staff'], n.get('voice')) for b in bars for n in b['notes'] if 'midi' in n and not n['grace']}, key=str):
        # runs are read per VOICE: two voices that both carry the line (a unison bass note) would otherwise get one pair whose
        # stop lands after the other voice's notes in the file
        seq = sorted((((bi, n['at']), n) for bi, b in enumerate(bars) for n in b['notes']
                      if n['staff'] == staff and n.get('voice') == voice and 'midi' in n and not n['grace']), key=lambda t: t[0])
        # a run = the notes of one edition line in time order (two lines back to back stay two marks)
        runs, cur = [], None
        for pos, n in seq:
            n['pos'] = pos
            s = n.get('shift', 0)
            if cur is not None and cur[0] == s and cur[2] == n.get('line'):
                cur[1].append(n)
            elif s:
                cur = [s, [n], n.get('line')]
                runs.append(cur)
            else:
                cur = None
        for semis, ns, _ in runs:
            # the app reads a mark per staff and time: a run whose notes all stand inside an earlier mark of the same shift
            # (the same unison note in the other voice) needs no pair of its own
            if all(any(k[0] == semis and k[1] <= n['pos'] <= k[2] for k in kept[staff]) for n in ns):
                continue
            kept[staff].append((semis, ns[0]['pos'], ns[-1]['pos']))
            def mark(type_, semis=semis, staff=staff):
                d = ET.Element('direction', placement='above' if semis > 0 else 'below')
                dt = ET.SubElement(d, 'direction-type')
                ET.SubElement(dt, 'octave-shift', type=type_, number='1', size='8' if abs(semis) == 12 else '15')
                ET.SubElement(d, 'staff').text = str(staff)
                return d
            first, last = ns[0], ns[-1]
            m = parent[first['head_el']]
            m.insert(list(m).index(first['head_el']), mark('down' if semis > 0 else 'up'))
            m2 = parent[last['head_el']]
            kids = list(m2)
            end = kids.index(last['head_el'])
            # the chord's other notes follow its first note without a break
            while end + 1 < len(kids) and kids[end + 1].tag == 'note' and kids[end + 1].find('chord') is not None:
                end += 1
            m2.insert(end + 1, mark('stop'))


def clean_xml(root, row, short):
    """The OMR MusicXML, made fit for the library: no local paths, the work's title and composer, short bars marked
    implicit, fingerings and words removed (not cross-checked)."""
    soft = root.findtext('identification/encoding/software') or ''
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
    ET.SubElement(enc, 'software').text = ((soft.split(' (read')[0] + " (read from the edition's own vector glyphs), checked by scripts/omr/check.py") if soft.startswith('ToneTurn') else 'Audiveris 5.11.0 (optical music recognition), checked by scripts/omr/check.py')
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
    undo_omr_shifts(bars, stats)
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
    apply_edition_shifts(bars, errs, stats)
    check_range(bars, errs, stats)
    res['stats'] = stats
    res['keys'] = sorted({b['state']['key'] for b in bars})
    res['times'] = sorted({tuple(b['state']['time']) for b in bars})
    if errs:
        res['reject'] = errs
        report.append(res)
        print('REJECT', eid, len(errs), errs[0][:150])
        continue
    VEC = (root.findtext('identification/encoding/software') or '').startswith('ToneTurn')
    tags = row['tags'] or tags_from_notes(bars)
    fam = row['family'] or next((TAG_FAMILY[t] for t in tags if TAG_FAMILY.get(t)), 'fingers')
    ck = C[row['ck']]
    src = f"https://imslp.org/wiki/Special:ImagefromIndex/{ED['imslp']}"
    meta = {
        'id': eid, 'type': 'etude', **({'part': row['part']} if row.get('part') else {}), 'instrument': 'piano',
        'composer': {'en': ck[0], 'he': ck[1]}, 'composerKey': row['ck'],
        'title': {'en': row['en'], 'he': row['he']}, 'catalogue': row['cat'], 'level': row['level'],
        'published': ED['pub'],
        'publishedBasis': f"{ED['pubBasis']}; notes from the IMSLP edition #{ED['imslp']} ({ED['editor']}, {ED['year']})",
        'composerBorn': ck[2], 'composerDied': ck[3],
        'sourceUrl': src,
        'sourceEdition': f"IMSLP #{ED['imslp']}, typeset by {ED['editor']} ({ED['year']}, {ED['engraver']}; IMSLP: {ED['licence_imslp']}); "
                         + ("read from the edition's own vector glyphs by scripts/omr/vecscore.py (no OMR engine: pitch from the staff position of every "
                          "notehead, value from its stem, beams, flags, dots and rests, onsets tiled so that every voice fills its bar and notes "
                          "struck together stand in one column), then re-read and cross-checked by check.py (bar sums, key / time / clefs, every "
                          "notehead's pitch and kind bar by bar, onset order, ties); fingering not taken over; the opening systems compared by "
                          "eye with scripts/omr/render.py piano-roll sheets"
                          if VEC else
                          "read by optical music recognition (Audiveris 5.11) and cross-checked against the edition's own vector "
                          "glyphs (every notehead's pitch and kind, bar by bar; onset order; ties), bar sums, key / time / clefs; "
                          "fingering not taken over; not yet checked against a scan by a human"),
        'licence': ED['licence'],
        **({'attribution': f"Notes from the edition by {ED['editor']} ({ED['year']}), IMSLP #{ED['imslp']} ({src}), licensed under "
                           f"CC BY 4.0 (https://creativecommons.org/licenses/by/4.0/); {'read from the edition' + chr(39) + 's own vector glyphs' if VEC else 'read by optical music recognition'} and converted "
                           f"to MusicXML for this app (fingering and text not taken over)"} if ED['licence'].startswith('CC BY') else {}),
        'technique': tags, 'essential': row['essential'], 'qa': 'unchecked', 'timing': row['timing'],
        'period': ck[4], 'style': 'classical', 'family': fam,
        'notes': {'kind': 'score', 'file': f'{eid}.musicxml'},
    }
    if SET == 'czerny849':
        meta['levelBasis'] = ("Op. 849 is Czerny's introduction to the School of Velocity Op. 299 (title page); no exam-board listing checked for this number, "
                              "so the level is a hint from the teaching order of the book, as for the Op. 849 études already in the library "
                              "(Nos. 1-9 level 4, 10-19 level 5, 20-26 level 6, 27-30 level 7); the kind ('part') is read from the notes")
    octave_marks(root, bars)
    xml = clean_xml(root, row, short)
    # the expected notes come from the cleaned file (re-read), so the round trip tests the parser on what ships
    _, parts2 = mxl.parse(xml.encode('utf-8'))
    bars2 = parts2[0]
    for i in short:
        bars2[i]['implicit_out'] = True
    # rule 5: the shipped marks, read with the app's rule, put every note exactly where the edition's lines do
    mxl.note_shifts(bars2, mxl.shift_spans(bars2))
    bad = []
    for b1, b2 in zip(bars, bars2):
        p1 = [n for n in b1['notes'] if 'midi' in n and not n['grace']]
        p2 = [n for n in b2['notes'] if 'midi' in n and not n['grace']]
        if [(n['midi'], n['shift']) for n in p1] != [(n['midi'], n['ott']) for n in p2]:
            bad.append(f'bar {b1["index"] + 1}: the written octave marks do not reproduce the edition\'s lines')
    if len(bars) != len(bars2) or bad:
        res['reject'] = bad[:3] or ['the cleaned file lost bars']
        report.append(res)
        print('REJECT', eid, res['reject'][0])
        continue
    exp, exp_ott = expected_notes(bars2)
    open(os.path.join(OUT, f'{eid}.musicxml'), 'w', encoding='utf-8', newline='\n').write(xml)
    json.dump(exp, open(os.path.join(OUT, f'{eid}.expected.json'), 'w'))
    ott_path = os.path.join(OUT, f'{eid}.ott.json')
    if exp_ott:
        json.dump(exp_ott, open(ott_path, 'w'))
    elif os.path.exists(ott_path):
        os.remove(ott_path)
    json.dump(meta, open(os.path.join(OUT, f'{eid}.meta.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
    res['ok'] = True
    res['tags'] = tags
    report.append(res)
    print('OK    ', eid, stats)

rp = os.path.join(OUT, f'_omr_report_{SET}.json')
json.dump(report, open(rp, 'w', encoding='utf-8'), ensure_ascii=False, indent=1, default=str)
print(sum(1 for r in report if r.get('ok')), '/', len(report), 'admitted')
