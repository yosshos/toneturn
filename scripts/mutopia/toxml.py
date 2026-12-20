"""Write an evaluated LilyPond score as compact MusicXML (score-partwise, one part, two staves) for the app's
parseMusicXml: bars from the time signatures and pickups, repeats as repeat barlines + endings when they fall on bar
lines (else the repeats are written out in playing order), voices filled with rests, notes split at bar lines with
ties, dynamics / hairpins / sustain pedal / una corda as directions, fingering and staccato / accent on notes,
grace notes before their main note."""
from fractions import Fraction as F
from math import gcd

from lylex import LyError

STEPS = 'CDEFGAB'
# LilyPond ornament commands -> MusicXML: \prall (short trill, upper) = inverted-mordent, \mordent (lower, stroked) =
# mordent, \turn = turn, \trill = trill-mark
ORN_XML = {'trill': '<trill-mark/>', 'startTrillSpan': '<trill-mark/>', 'prall': '<inverted-mordent/>', 'prallprall': '<inverted-mordent/>',
           'prallmordent': '<inverted-mordent/>', 'upprall': '<inverted-mordent/>', 'downprall': '<inverted-mordent/>',
           'lineprall': '<inverted-mordent/>', 'pralldown': '<inverted-mordent/>', 'prallup': '<inverted-mordent/>',
           'mordent': '<mordent/>', 'upmordent': '<mordent/>', 'downmordent': '<mordent/>', 'turn': '<turn/>', 'reverseturn': '<turn/>'}
DYN_OK = {'ppp', 'pp', 'p', 'mp', 'mf', 'f', 'ff', 'fff', 'pppp', 'ffff', 'sf', 'sfz', 'sffz', 'fz', 'rf', 'rfz', 'fp',
          'sfp', 'sfpp'}


def lcm(a, b):
    return a * b // gcd(a, b)


def compute_bars(times, partials, end):
    """[(start, length, (n, d))] in whole notes."""
    times = sorted(set(times))
    sig = (4, 4)
    tz = [x for x in times if x[0] == 0]
    if tz:
        sig = (tz[-1][1], tz[-1][2])
    later_t = [x for x in times if x[0] > 0]
    pz = [p for t, p in partials if t == 0]
    later_p = sorted([(t, p) for t, p in partials if t > 0], key=lambda x: x[0])
    bars = []
    cur = F(0)
    L = F(sig[0], sig[1])

    def plen(p, L):
        if isinstance(p, tuple):  # ('mpos', m): measurePosition
            m = p[1]
            return -m if m < 0 else L - m
        return p
    if pz:
        first = plen(pz[-1], L)
        if first > 0 and first < L:
            bars.append((cur, first, sig))
            cur += first
    while cur < end:
        while later_t and later_t[0][0] <= cur:
            x = later_t.pop(0)
            if x[0] < cur:
                raise LyError(f'time signature change inside a bar at {x[0]}')
            sig = (x[1], x[2])
            L = F(sig[0], sig[1])
        nxt = cur + L
        if later_t and later_t[0][0] < nxt:
            nxt = later_t[0][0]  # an irregular bar before a mid-bar time change
        while later_p and later_p[0][0] < nxt:
            t, p = later_p.pop(0)
            if t < cur:
                continue
            nxt = t + plen(p, L)
        nxt = min(nxt, end) if nxt > end else nxt
        if nxt <= cur:
            raise LyError('empty bar')
        bars.append((cur, nxt - cur, sig))
        cur = nxt
    return bars


def segments(tl):
    reps = sorted(tl.repeats, key=lambda r: r['start'])
    segs = []
    cur = F(0)
    for r in reps:
        if r['start'] < cur:
            raise LyError('nested or overlapping repeats')
        segs.append((cur, r['start']))
        n = r['n']
        alts = r['alts']
        for i in range(n):
            segs.append((r['start'], r['end']))
            if alts:
                ai = max(0, i - (n - len(alts)))
                segs.append(alts[ai])
        cur = alts[-1][1] if alts else r['end']
    segs.append((cur, tl.end))
    return [s for s in segs if s[1] > s[0]]


def map_time(t, segs, inclusive_end=False):
    """Printed time -> list of performance times."""
    out = []
    off = F(0)
    for s, e in segs:
        if s <= t < e or (inclusive_end and t == e):
            out.append(t - s + off)
        off += e - s
    return out


class Built:
    pass


def span_errors(evs):
    by = {}
    for e in evs:
        if not e.grace:
            by.setdefault((e.staff, e.t), []).append(e.p.midi())
    return sum(1 for ms in by.values() if max(ms) - min(ms) >= 17)


def prepare(evs, names, mode):
    """Hands (the staff a note is written on, or the staff its voice belongs to), one note per key and onset in a
    hand, and a key struck again while it still sounds in the same hand ends the earlier note there."""
    out = []
    for e in evs:
        c = _copy(e)
        if mode == 'home' and e.home in names:
            c.staff = e.home
        out.append(c)
    keep = {}
    for e in out:
        if e.grace:
            continue
        k = (e.staff, e.t, e.p.midi())
        if k not in keep or e.dur > keep[k].dur:
            keep[k] = e
    mains = list(keep.values())
    by = {}
    for e in mains:
        by.setdefault((e.staff, e.p.midi()), []).append(e)
    cut = 0
    for lst in by.values():
        lst.sort(key=lambda e: e.t)
        for a, b in zip(lst, lst[1:]):
            if a.t + a.dur > b.t:
                a.dur = b.t - a.t
                cut += 1
    return mains + [e for e in out if e.grace], cut


SPAN = 17  # src/engine/library/validate.ts SPAN_ERROR: a chord this wide does not fit one hand


def reach(evs, names):
    """The hand that can reach it (2026-12-08): where the notes one hand strikes together span SPAN semitones or more
    (two voices on one staff), the inner note nearest the other hand moves to the other hand, as editions and
    teachers distribute it, but only when the other hand can take it there: its own chord at that onset (with the note)
    stays under SPAN, and the key is not already sounding in that hand. Pitches, onsets and lengths never change.
    Returns (events, notes moved, chords still too wide)."""
    mains = [e for e in evs if not e.grace]
    other = {names[0]: names[1], names[1]: names[0]}
    moved = 0
    changed = True
    while changed:
        changed = False
        by = {}
        for e in mains:
            by.setdefault((e.staff, e.t), []).append(e)
        for (st, t), grp in sorted(by.items(), key=lambda kv: (kv[0][1], str(kv[0][0]))):
            ms = [e.p.midi() for e in grp]
            if max(ms) - min(ms) < SPAN:
                continue
            upper = st == names[0]
            # the inner note nearest the other hand: the lowest of the right hand, the highest of the left
            cand = min(grp, key=lambda e: e.p.midi()) if upper else max(grp, key=lambda e: e.p.midi())
            o = other[st]
            there = [e.p.midi() for e in by.get((o, t), [])] + [cand.p.midi()]
            if max(there) - min(there) >= SPAN:
                continue
            if any(e.staff == o and e.p.midi() == cand.p.midi() and e.t < t + cand.dur and t < e.t + e.dur for e in mains):
                continue
            # the moved note must stay on its side: not above the right hand's lowest remaining note (left hand) / not
            # below the left hand's highest (right hand) at that onset
            rest = [e.p.midi() for e in grp if e is not cand]
            if not rest:
                continue
            cand.staff = o
            moved += 1
            changed = True
            break
    by = {}
    for e in mains:
        by.setdefault((e.staff, e.t), []).append(e.p.midi())
    left = sum(1 for ms in by.values() if max(ms) - min(ms) >= SPAN)
    return evs, moved, left


def build(tl, evs, tempo_qpm, title, staves=2):
    """Returns (xml text, info, final events, segments or None). `staves`: 2 (piano: right and left hand) or 1 (guitar:
    one treble staff, its voices kept; the app's guitar adapter reads the lower voice as the bass)."""
    names = [s for s in tl.staves]
    used = {e.staff for e in evs}
    if not used <= set(names):
        raise LyError(f'notes on an unknown staff {used - set(names)}')
    names = [s for s in names if s in used]
    if len(names) != staves:
        raise LyError(f'{len(names)} staves with notes (need 2: right and left hand)' if staves == 2 else f'{len(names)} staves with notes (need 1)')
    sidx = {names[0]: 1, names[1]: 2} if staves == 2 else {names[0]: 1}
    cands = []
    for mode in ('display', 'home'):
        pe, cut = prepare(evs, names, mode)
        cands.append((span_errors(pe), 0 if mode == 'display' else 1, mode, pe, cut))
    cands.sort(key=lambda c: (c[0], c[1]))
    _, _, hand_mode, evs, cut = cands[0]
    reach_moved = 0
    if staves == 2 and span_errors(evs):
        evs, reach_moved, _ = reach(evs, names)
        if reach_moved:
            hand_mode += '+reach'
            evs, cut2 = prepare(evs, names, 'display')
            cut += cut2
    end = tl.end
    times = [(t, n, d) for t, n, d in tl.times]
    if not times:
        times = [(F(0), 4, 4)]
    bars = compute_bars(times, tl.partials, end)
    bar_starts = {b[0] for b in bars} | {end}
    # repeats as barlines when they fall on bar lines, two passes (an ending of several bars is one bracket: start on
    # its first bar, stop / discontinue on its last, which parseMusicXml spreads over the bars between)
    marks_ok = True
    for r in tl.repeats:
        pts = [r['start'], r['end']] + [x for a in r['alts'] for x in a]
        if any(p not in bar_starts for p in pts) or r['n'] != 2 or len(r['alts']) not in (0, 2):
            marks_ok = False
    if tl.repeats and marks_ok:
        # a note held (tied) across a repeat sign or an ending's edge sounds into different bars on each pass; the
        # app's reader ties by playing order, so such a piece is written out (Joplin's rags)
        edges = {x for r in tl.repeats for x in [r['end']] + [y for a in r['alts'] for y in a]}
        if any(not e.grace and any(e.t < p < e.t + e.dur for p in edges) for e in evs):
            marks_ok = False
    if tl.repeats and marks_ok and not parser_order_ok(bars, tl):
        marks_ok = False  # the app's repeat reader would play another order: write the repeats out
    info = {'repeats': len(tl.repeats), 'written_out': False, 'hands': hand_mode, 'restruck_cut': cut, 'reach_moved': reach_moved,
            'cross_staff': sum(1 for e in evs if not e.grace and e.home in names and e.home != e.staff)}
    final_printed = evs
    segs_out = segments(tl) if tl.repeats else None
    marks = list(tl.marks)
    if tl.repeats and not marks_ok:
        segs = segments(tl)
        info['written_out'] = True
        new = []
        for e in evs:
            for t in map_time(e.t, segs):
                c = _copy(e)
                c.t = t
                new.append(c)
        evs = new
        m2 = []
        for (t, st, th, k, v) in marks:
            for t2 in map_time(t, segs):
                m2.append((t2, st, th, k, v))
        marks = m2
        ptimes = []
        for s, e in segs:
            # the signature in force at each segment start, then the changes inside it
            cur = [x for x in times if x[0] <= s]
            if cur:
                ptimes.append((map_time(s, segs)[0] if False else None, cur[-1][1], cur[-1][2]))
        # rebuild the signature list on the performance timeline
        off = F(0)
        ptimes = []
        for s, e in segs:
            cur = [x for x in sorted(times) if x[0] <= s]
            if cur:
                ptimes.append((off, cur[-1][1], cur[-1][2]))
            for x in sorted(times):
                if s < x[0] < e:
                    ptimes.append((x[0] - s + off, x[1], x[2]))
            off += e - s
        printed_bars = bars
        pparts = [(t, p) for t, p in tl.partials if t == 0]
        end = off
        bars = compute_bars(ptimes, pparts, end)
        # printed bar numbers for the written-out bars
        numbers = []
        for b in bars:
            pt = None
            o2 = F(0)
            for s, e in segs:
                if o2 <= b[0] < o2 + (e - s):
                    pt = b[0] - o2 + s
                    break
                o2 += e - s
            numbers.append(_printed_number(printed_bars, pt))
        reps_out = []
    else:
        numbers = [_printed_number(bars, b[0]) for b in bars]
        reps_out = tl.repeats
    # keys on the output timeline
    keys = sorted(set(tl.keys))
    fifths0 = keys[0][1] if keys and keys[0][0] == 0 else 0

    # ---------------------------------------------------------------- voices
    mains = [e for e in evs if not e.grace]
    graces = [e for e in evs if e.grace]
    chords = {}
    for e in mains:
        k = (sidx[e.staff], e.thread, e.t, e.dur)
        chords.setdefault(k, []).append(e)
    clist = sorted(chords.items(), key=lambda kv: (kv[0][2], kv[0][0], str(kv[0][1])))
    voice_end = {}  # (staff, voice) -> end time
    assigned = []
    for (st, th, t, d), notes in clist:
        role = notes[0].role or 0
        pref = [max(1, role)] + [v for v in range(1, 9) if v != max(1, role)]
        for v in pref:
            if voice_end.get((st, v), F(-1)) <= t:
                voice_end[(st, v)] = t + d
                assigned.append({'staff': st, 'voice': v, 't': t, 'dur': d, 'notes': sorted(notes, key=lambda e: e.p.midi()), 'thread': th, 'graces': []})
                break
        else:
            raise LyError('more than 8 voices on a staff')
    # grace notes -> the main chord at their time in their thread (else the next one in that thread)
    by_thread = {}
    for c in assigned:
        by_thread.setdefault(c['thread'], []).append(c)
    for lst in by_thread.values():
        lst.sort(key=lambda c: c['t'])
    gseen = {}
    for g in sorted(graces, key=lambda e: (e.t, e.gidx or 0)):
        lst = by_thread.get(g.thread, [])
        tgt = next((c for c in lst if c['t'] >= g.t), None)
        if tgt is None:
            continue
        gkey = (id(tgt), g.gidx)
        if gkey in gseen:
            gseen[gkey]['chord'].append(g)
        else:
            entry = {'gidx': g.gidx, 'chord': [g], 'slash': g.grace in ('acciaccatura', 'slashedGrace')}
            gseen[gkey] = entry
            tgt['graces'].append(entry)

    # ---------------------------------------------------------------- divisions
    den = 1
    vals = [b[0] for b in bars] + [b[1] for b in bars]
    for c in assigned:
        vals += [c['t'], c['dur']]
    for (t, *_r) in marks:
        vals.append(t)
    for v in vals:
        den = lcm(den, (v * 4).denominator)
    if den > 100000:
        raise LyError(f'divisions {den} too fine')
    D = den

    def dv(x):
        y = x * 4 * D
        assert y.denominator == 1
        return int(y)

    # ---------------------------------------------------------------- marks
    dirs = []  # (t, order, staff or 0, xml)
    hair_open = {}
    for (t, st, th, k, v) in sorted(marks, key=lambda m: m[0]):
        s = sidx.get(st, 0) if st else 0
        if k == 'dyn':
            if v in DYN_OK:
                dirs.append((t, 1, s, f'<dynamics><{v}/></dynamics>'))
            if th in hair_open:
                dirs.append((t, 0, hair_open.pop(th), '<wedge type="stop"/>'))
        elif k == 'hair':
            if th in hair_open:
                dirs.append((t, 0, hair_open.pop(th), '<wedge type="stop"/>'))
            if v in '<>':
                dirs.append((t, 2, s, f'<wedge type="{"crescendo" if v == "<" else "diminuendo"}"/>'))
                hair_open[th] = s
        elif k == 'uc':
            dirs.append((t, 3, 0, f'<words>{"una corda" if v == "on" else "tre corde"}</words>'))
    # the sustain pedal: one pedal, transitions in time order
    peds = sorted([(t, v) for (t, st, th, k, v) in marks if k == 'ped'], key=lambda x: (x[0], 0 if x[1] == 'off' else 1))
    down = False
    i = 0
    pd = []
    while i < len(peds):
        t = peds[i][0]
        here = [v for tt, v in peds if tt == t]
        while i < len(peds) and peds[i][0] == t:
            i += 1
        if 'off' in here and 'on' in here:
            if down:
                pd.append((t, 'change'))
            else:
                pd.append((t, 'start'))
            down = True
        elif 'on' in here:
            pd.append((t, 'change' if down else 'start'))
            down = True
        elif 'off' in here and down:
            pd.append((t, 'stop'))
            down = False
    for t, typ in pd:
        dirs.append((t, 0 if typ == 'stop' else 4, 2, f'<pedal type="{typ}"/>'))
    # octave lines (\ottava): <octave-shift> per staff, as the MusicXML reader draws them (src/engine/piece/score.ts). The
    # pitches stay the sounding ones as typed; only the notes under a line are marked (e.ott, drawn -> sounding semitones).
    last_end = bars[-1][0] + bars[-1][1]
    ott_changes = {}  # staff index -> [(t, shift in force from t)]
    for s_i in sidx.values():
        by_t = {}  # several words at one time: the last one wins
        for (t, st, th, k, v) in sorted(marks, key=lambda m: m[0]):
            if k == 'ott' and sidx.get(st) == s_i:
                by_t[t] = v
        cur = 0
        for t in sorted(by_t):
            v = by_t[t]
            if v == cur:
                continue
            if cur:
                dirs.append((t, 0, s_i, _ott_xml('stop', cur)))
            if v:
                dirs.append((t, 4, s_i, _ott_xml('start', v)))
            ott_changes.setdefault(s_i, []).append((t, v))
            cur = v
        if cur:  # a line never closed runs to the end of the piece
            dirs.append((last_end, 0, s_i, _ott_xml('stop', cur)))
    for e in evs:
        e.ott = None
        for t, v in ott_changes.get(sidx[e.staff], []):
            if t <= e.t:
                e.ott = v or None
            else:
                break

    # ---------------------------------------------------------------- measures
    out = ['<?xml version="1.0" encoding="UTF-8"?>',
           '<score-partwise version="3.1"><work><work-title>' + _esc(title) + '</work-title></work>'
           '<part-list><score-part id="P1"><part-name>Piano</part-name></score-part></part-list><part id="P1">']
    rep_start = {}
    rep_end = {}
    endings = {}
    for r in reps_out:
        rep_start[r['start']] = True
        if r['alts']:
            a1, a2 = r['alts']
            b1 = [b[0] for b in bars if a1[0] <= b[0] < a1[1]]
            b2 = [b[0] for b in bars if a2[0] <= b[0] < a2[1]]
            endings.setdefault(b1[0], []).append(('1', 'start'))
            endings.setdefault(b1[-1], []).append(('1', 'stop'))
            rep_end[b1[-1]] = True
            endings.setdefault(b2[0], []).append(('2', 'start'))
            endings.setdefault(b2[-1], []).append(('2', 'stop' if len(b2) == 1 else 'discontinue'))
        else:
            last = [b[0] for b in bars if r['start'] <= b[0] < r['end']][-1]
            rep_end[last] = True
    prev_sig = None
    prev_fifths = fifths0
    for bi, (bs, bl, sig) in enumerate(bars):
        be = bs + bl
        full = F(sig[0], sig[1])
        attrs = []
        if bi == 0:
            attrs.append(f'<divisions>{D}</divisions><key><fifths>{fifths0}</fifths></key>')
        else:
            kf = [f for t, f in keys if t <= bs]
            if not info['written_out'] and kf and kf[-1] != prev_fifths:
                attrs.append(f'<key><fifths>{kf[-1]}</fifths></key>')
                prev_fifths = kf[-1]
        if sig != prev_sig:
            attrs.append(f'<time><beats>{sig[0]}</beats><beat-type>{sig[1]}</beat-type></time>')
            prev_sig = sig
        if bi == 0:
            attrs.append('<staves>2</staves><clef number="1"><sign>G</sign><line>2</line></clef><clef number="2"><sign>F</sign><line>4</line></clef>' if staves == 2
                         else '<clef><sign>G</sign><line>2</line></clef>')
        implicit = ' implicit="yes"' if bl < full else ''
        m = [f'<measure number="{numbers[bi]}"{implicit}>']
        if attrs:
            m.append('<attributes>' + ''.join(attrs) + '</attributes>')
        if bi == 0 and tempo_qpm:
            m.append(f'<direction><direction-type><words/></direction-type><sound tempo="{tempo_qpm}"/></direction>')
        left = []
        if bs in rep_start and bi != 0 or (bs in rep_start and bi == 0):
            left.append('<repeat direction="forward"/>')
        for num, typ in endings.get(bs, []):
            if typ == 'start':
                left.append(f'<ending number="{num}" type="start"/>')
        if left:
            m.append('<barline location="left">' + ''.join(left) + '</barline>')
        # elements of this bar
        els = []  # (t, order, staff, voice, xml, advance)
        seen_voices = {}
        for c in assigned:
            cs, ce = c['t'], c['t'] + c['dur']
            if ce <= bs or cs >= be:
                continue
            s0, s1 = max(cs, bs), min(ce, be)
            tie_stop = cs < bs
            tie_start = ce > be
            first = cs >= bs
            seen_voices.setdefault((c['staff'], c['voice']), []).append((s0, s1))
            xml = []
            if first:
                for g in c['graces']:
                    for gi, ge in enumerate(sorted(g['chord'], key=lambda e: e.p.midi())):
                        xml.append('<note>' + ('<grace slash="yes"/>' if g['slash'] else '<grace/>') + ('<chord/>' if gi else '') +
                                   _pitch(ge.p) + f'<voice>{c["voice"]}</voice><staff>{c["staff"]}</staff></note>')
            for ni, e in enumerate(c['notes']):
                ties = ''
                tied = ''
                own_tie_stop = tie_stop
                if own_tie_stop:
                    ties += '<tie type="stop"/>'
                    tied += '<tied type="stop"/>'
                if tie_start:
                    ties += '<tie type="start"/>'
                    tied += '<tied type="start"/>'
                nots = tied
                if first:
                    arts = ''
                    if any(p[0] == 'art' and p[1] == 'staccato' for p in e.posts):
                        arts += '<staccato/>'
                    if any(p[0] == 'art' and p[1] == 'accent' for p in e.posts):
                        arts += '<accent/>'
                    if any(p[0] == 'art' and p[1] == 'tenuto' for p in e.posts):
                        arts += '<tenuto/>'
                    if arts:
                        nots += f'<articulations>{arts}</articulations>'
                    if any(p[0] == 'fermata' for p in e.posts):
                        nots += '<fermata type="upright"/>'
                    # slurs (the reader keeps a slur from its start to its stop, both notes included)
                    if any(p == ('slur', '(') for p in e.posts):
                        nots += '<slur type="start" number="1"/>'
                    if any(p == ('slur', ')') for p in e.posts):
                        nots += '<slur type="stop" number="1"/>'
                    # ornament signs (owner 2026-12-13: the Applicatio's mordents were dropped): the sign on the main
                    # note, never written-out notes; the app accepts the ornament played and never requires it
                    orn = next((ORN_XML[p[1]] for p in e.posts if p[0] == 'orn' and p[1] in ORN_XML), None)
                    # a sign on the whole chord goes on its first note; a sign on one note of a chord stays on it
                    whole = all(any(p[0] == 'orn' for p in x.posts) for x in c['notes'])
                    if orn and (ni == 0 or not whole):
                        nots += f'<ornaments>{orn}</ornaments>'
                    if any(p[0] == 'arp' for p in e.posts):
                        nots += '<arpeggiate/>'
                    fg = [p[1] for p in e.posts if p[0] == 'fing' and 1 <= p[1] <= 5]
                    if len(fg) == 1:
                        nots += f'<technical><fingering>{fg[0]}</fingering></technical>'
                xml.append('<note>' + ('<chord/>' if ni else '') + _pitch(e.p) + f'<duration>{dv(s1 - s0)}</duration>' + ties +
                           f'<voice>{c["voice"]}</voice><staff>{c["staff"]}</staff>' + (f'<notations>{nots}</notations>' if nots else '') + '</note>')
            els.append((s0, 5, c['staff'], c['voice'], ''.join(xml), s1 - s0))
        # rests: fill every voice that sounds in the bar
        for (st, v), spans in seen_voices.items():
            spans.sort()
            cur = bs
            for a, b in spans + [(be, be)]:
                if a > cur:
                    els.append((cur, 5, st, v, f'<note><rest/><duration>{dv(a - cur)}</duration><voice>{v}</voice><staff>{st}</staff></note>', a - cur))
                cur = max(cur, b)
        for (t, order, st, x) in dirs:
            if bs <= t < be or (bi == len(bars) - 1 and t == be):
                stx = f'<staff>{st}</staff>' if st else ''
                els.append((t, order, st, 0, f'<direction><direction-type>{x}</direction-type>{stx}</direction>', F(0)))
        els.sort(key=lambda x: (x[0], x[1], x[2], x[3]))
        pos = bs
        for (t, order, st, v, xml, adv) in els:
            if t < pos:
                m.append(f'<backup><duration>{dv(pos - t)}</duration></backup>')
            elif t > pos:
                m.append(f'<forward><duration>{dv(t - pos)}</duration></forward>')
            pos = t
            m.append(xml)
            pos += adv
        # a short (implicit) bar whose end is silence written as a spacer ("<gis' e''>4 s8" before a mid-piece
        # \partial): the parser reads an implicit bar's length from its notes and rests, so the silence is written out
        if implicit and pos < be and bi != len(bars) - 1:
            m.append(f'<note><rest/><duration>{dv(be - pos)}</duration><voice>1</voice><staff>1</staff></note>')
        right = []
        for num, typ in endings.get(bs, []):
            if typ in ('stop', 'discontinue'):
                right.append(f'<ending number="{num}" type="{typ}"/>')
        if bs in rep_end:
            right.append('<repeat direction="backward"/>')
        if right:
            style = 'regular' if all('discontinue' in x for x in right) and bi != len(bars) - 1 else 'light-heavy'
            m.append(f'<barline location="right"><bar-style>{style}</bar-style>' + ''.join(right) + '</barline>')
        elif bi == len(bars) - 1:
            m.append('<barline location="right"><bar-style>light-heavy</bar-style></barline>')
        m.append('</measure>')
        out.append(''.join(m))
    out.append('</part></score-partwise>')
    info.update({'bars': len(bars), 'divisions': D, 'notes': len(mains), 'graces': len(graces),
                 'dyn': sum(1 for d in dirs if '<dynamics>' in d[3]), 'hairpins': sum(1 for d in dirs if 'crescendo' in d[3] or 'diminuendo' in d[3]),
                 'pedal': len(pd), 'octaveLines': sum(1 for d in dirs if '<octave-shift type="down"' in d[3] or '<octave-shift type="up"' in d[3]),
                 'fingered': sum(1 for e in mains if any(p[0] == 'fing' for p in e.posts)),
                 'staccato': sum(1 for e in mains if any(p == ('art', 'staccato') for p in e.posts)),
                 'voices': len({(c['staff'], c['voice']) for c in assigned}), 'fifths': fifths0,
                 'sigs': sorted({b[2] for b in bars})})
    if info['written_out']:
        return '\n'.join(out) + '\n', info, evs, None
    return '\n'.join(out) + '\n', info, final_printed, segs_out


def parser_order_ok(bars, tl):
    """Port of performanceOrder (src/engine/piece/score.ts) over the barlines we would write; True when it plays the
    bars in the order of the repeat segments."""
    starts = [b[0] for b in bars]
    info = [{'rs': False, 're': False, 'end': None} for _ in bars]
    for r in tl.repeats:
        info[starts.index(r['start'])]['rs'] = True
        if r['alts']:
            a1, a2 = r['alts']
            b1 = [i for i, b in enumerate(bars) if a1[0] <= b[0] < a1[1]]
            b2 = [i for i, b in enumerate(bars) if a2[0] <= b[0] < a2[1]]
            for i in b1:
                info[i]['end'] = [1]
            info[b1[-1]]['re'] = True
            for i in b2:
                info[i]['end'] = [2]
        else:
            last = [i for i, b in enumerate(bars) if r['start'] <= b[0] < r['end']][-1]
            info[last]['re'] = True
    order = []
    done = set()
    i = start = 0
    pas = 1
    in_end = False
    guard = 0
    while i < len(bars) and guard < 20000:
        guard += 1
        b = info[i]
        if not b['end'] and in_end:
            # the first bar after the last ending closes that repeat (score.ts: checked before the forward sign)
            pas = 1
            in_end = False
            start = i
        if b['rs'] and pas == 1:
            start = i
        if b['end'] and pas not in b['end']:
            i += 1
            continue
        if b['end']:
            in_end = True
        order.append(i)
        if b['re'] and i not in done:
            done.add(i)
            pas = 2
            in_end = False
            i = start
            continue
        if b['re']:
            pas = 1
            start = i + 1
        i += 1
    want = []
    for s0, e0 in segments(tl):
        want += [i for i, b in enumerate(bars) if s0 <= b[0] < e0]
    return order == want


def _printed_number(bars, t):
    pickup = bars and bars[0][1] < F(bars[0][2][0], bars[0][2][1])
    for i, b in enumerate(bars):
        if b[0] <= t < b[0] + b[1]:
            return i if pickup else i + 1
    return len(bars)


def _copy(e):
    from lyeval import Ev
    c = Ev()
    for k in Ev.__slots__:
        setattr(c, k, getattr(e, k))
    return c


def _ott_xml(kind, v):
    """LilyPond \\ottava 1 / 2 / -1 / -2 (8va / 15ma / 8vb / 15mb) as a MusicXML octave-shift: 'down' = drawn below the sound."""
    size = 8 if abs(v) == 1 else 15
    return f'<octave-shift type="{"stop" if kind == "stop" else "down" if v > 0 else "up"}" number="1" size="{size}"/>'


def _pitch(p):
    o = p.o + 4
    alt = f'<alter>{p.a}</alter>' if p.a else ''
    return f'<pitch><step>{STEPS[p.s]}</step>{alt}<octave>{o}</octave></pitch>'


def _esc(s):
    return s.replace('&', '&amp;').replace('<', '&lt;').replace('>', '&gt;')
