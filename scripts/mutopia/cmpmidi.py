"""Compare the .ly note events with the MIDI LilyPond made from the same file: pitch + onset (to the MIDI tick, +/-1),
unisons counted once, written grace notes matched loosely, durations compared (the MIDI may shorten staccato)."""
from collections import Counter
from fractions import Fraction as F

import smf

# the guitar build (build.py --instrument guitar): a tie written into a rest ("a4~ r8", an engraving slip) makes
# LilyPond's MIDI hold the key on into the next written note of that pitch; that note is then explained, not missing
OPEN_TIE_OK = False


def midi_notes(m):
    out = []
    for ti, tr in enumerate(m.tracks):
        for on, off, pitch, vel, ch in tr['notes']:
            if ch == 9:
                continue
            out.append((on, off - on, pitch, ti))
    return out


def compare(ly, m):
    """ly: [(t, ev)] (t in whole notes). Returns a dict of counts and the chosen tick offset."""
    q = m.ppq * 4
    mn = midi_notes(m)
    if not mn:
        return {'want': 0, 'missing': 1, 'extra': 0, 'graces': 0, 'grace_unmatched': 0, 'longer': 0, 'shorter': 0,
                'miss_list': [], 'extra_list': [], 'offset': 0, 'staff_mismatch': 0}
    first_main = min((t for t, e in ly if not e.grace), default=F(0))
    has_lead_grace = any(e.grace and t == first_main for t, e in ly)
    offsets = [0]
    if has_lead_grace or min(x[0] for x in mn) > 0:
        # LilyPond starts the MIDI at the first grace note: the music after it moves by the grace's length
        ons = sorted({x[0] for x in mn})
        offsets += [o - round(first_main * q) for o in ons[:4]]
    best = None
    for off in offsets:
        r = _cmp(ly, mn, q, off)
        if best is None or r['missing'] + r['extra'] < best['missing'] + best['extra']:
            best = r
    if (best['missing'] or best['extra']) and len(offsets) > 1:
        # LilyPond's "going back in MIDI time" with a grace at the start shifts only the track that has it
        keys = {(round(t * q), e.p.midi()) for t, e in ly if not e.grace}
        shifted = []
        for ti in sorted({x[3] for x in mn}):
            tn = [x for x in mn if x[3] == ti]
            o = max(offsets, key=lambda o: sum((x[0] - o, x[2]) in keys for x in tn))
            shifted += [(x[0] - o, x[1], x[2], x[3]) for x in tn]
        r = _cmp(ly, shifted, q, 0)
        if r['missing'] + r['extra'] < best['missing'] + best['extra']:
            r['offset'] = 'per-track'
            best = r
    return best


def drift_matches(ly, gk, q, off):
    """LilyPond's MIDI loses a tick at each rounding point -- a grace note (its time is taken from the music around it)
    or an onset / length that is not a whole number of ticks (a quintuplet at 384 ppq) -- and the error adds up along
    the staff's track (and the voice). Walk the notes in time order and let the drift of the note's staff (or of its
    voice) move by at most one tick per rounding point since that staff's / voice's last matched note (+/-1 for the
    ordinary rounding); with no rounding point the note must sit at the current drift. Returns {written key: MIDI key}
    for the notes matched this way (a list: one key
    may be written on two staves)."""
    out = {}
    state = {}
    evs = sorted(ly, key=lambda x: (x[0], 0 if x[1].grace else 1))
    for t, e in evs:
        keys = (('staff', e.staff), ('voice', getattr(e, 'thread', None)))
        odd = (t * q).denominator != 1 or (e.dur * q).denominator != 1
        if e.grace or odd:
            for kk in keys:
                st = state.setdefault(kk, [0, 0])
                st[1] += 1
        if e.grace:
            continue
        k = (round(t * q) + off, e.p.midi())
        hit = None
        for kk in keys:
            d, r = state.setdefault(kk, [0, 0])
            for dt in sorted(range(d - 1 - r, d + 2 + r), key=lambda x: (abs(x - d), x)):
                if (k[0] + dt, k[1]) in gk:
                    hit = dt
                    break
            if hit is not None:
                break
        if hit is not None:
            out.setdefault(k, []).append((k[0] + hit, k[1]))
            for kk in keys:
                state[kk] = [hit, 0]
    return out


def _cmp(ly, mn, q, off):
    want = {}
    graces = []
    for t, e in ly:
        k = (round(t * q) + off, e.p.midi())
        if e.grace:
            graces.append(k)
            continue
        want.setdefault(k, []).append(e)
    got = {}
    for on, d, pitch, ti in mn:
        got.setdefault((on, pitch), []).append((d, ti))
    gk = set(got)

    drifted = drift_matches(ly, gk, q, off)

    def find(k):
        for dt in (0, -1, 1, -2, 2, -3, 3, -4, 4):  # LilyPond rounds tuplet lengths to ticks; the error adds up
            kk = (k[0] + dt, k[1])
            if kk in gk:
                return kk
        return drifted[k][0] if k in drifted else None
    missing = []
    longer_list = []
    matched = set()
    longer = shorter = 0
    for k, es in want.items():
        kk = find(k)
        if kk is None:
            missing.append(k)
            continue
        matched.add(kk)
        x = max(e.dur for e in es) * q
        y = max(d for d, _ in got[kk])
        if y > x + 1:
            # the MIDI holds the key on because another written note of the same pitch is still sounding
            ends = [t2 + max(e2.dur for e2 in es2) * q for (t2, p2), es2 in want.items() if p2 == k[1] and t2 <= k[0] + x and (t2, p2) != k]
            if any(abs(en - (kk[0] + y)) <= 1 for en in ends):
                continue
            span = [(t2, t2 + max(e2.dur for e2 in es2) * q) for (t2, p2), es2 in want.items() if p2 == k[1] and (t2, p2) != k]
            if any(a2 <= kk[0] + y <= b2 + 1 and a2 > k[0] for a2, b2 in span):
                continue
            if any(g[1] == k[1] and abs(g[0] - (k[0] + x)) <= q // 4 for g in graces):
                continue
            longer += 1
            longer_list.append((F(k[0] - off, q), k[1], F(int(x), q), F(y, q)))
        elif y < x - 1:
            shorter += 1
    # a written note the MIDI does not restart: the same key is still sounding from an earlier note (a unison
    # overlap between voices, or a grace note of the same pitch just before it) -- LilyPond merges them
    ly_by_pitch = {}
    open_ties = {}
    for (tk, pitch), es in want.items():
        ly_by_pitch.setdefault(pitch, []).append((tk, max(e.dur for e in es) * q))
        if OPEN_TIE_OK and any(getattr(e, 'open_tie', False) for e in es):
            open_ties.setdefault(pitch, []).append(tk)
    gr_by_pitch = {}
    for tk, pitch in graces:
        gr_by_pitch.setdefault(pitch, []).append(tk)
    covered = []
    still = []
    for k in missing:
        tk, pitch = k
        sounding = [(on, d) for (on, p2), lst in got.items() if p2 == pitch and on < tk - 1 for d, _ in lst if on + d >= tk - 1]
        explained = any(t2 < tk and t2 + d2 > tk for t2, d2 in ly_by_pitch.get(pitch, [])) or             any(tk - q // 2 <= g <= tk for g in gr_by_pitch.get(pitch, [])) or \
            any(t2 < tk and abs(on - t2) <= 1 for t2 in open_ties.get(pitch, []) for on, _ in sounding)
        if sounding and explained:
            covered.append(k)
            for on, d in sounding:
                matched.add((on, pitch))
        else:
            still.append(k)
    missing = still
    # a unison written on two staves is one written key, but with the drift its two MIDI notes may sit apart
    miss_set = set(missing)
    for k, hits in drifted.items():
        if k in want and k not in miss_set:
            matched.update(hits)
    extra = [k for k in gk if k not in matched]
    # grace notes: an unmatched MIDI note shortly before or at a written grace of the same pitch
    gl = list(graces)
    ex2 = []
    for k in sorted(extra):
        hit = None
        for i, g in enumerate(gl):
            if g[1] == k[1] and g[0] - q // 2 <= k[0] <= g[0] + q // 4:
                hit = i
                break
        if hit is None:
            ex2.append(k)
        else:
            gl.pop(hit)
    fr = lambda k: (F(k[0] - off, q), k[1])
    return {'want': len(want), 'missing': len(missing), 'extra': len(ex2), 'graces': len(graces), 'covered': len(covered),
            'grace_unmatched': len(gl), 'longer': longer, 'longer_list': longer_list[:6], 'shorter': shorter,
            'miss_list': [fr(k) for k in sorted(missing)[:6]], 'extra_list': [fr(k) for k in ex2[:6]], 'offset': off}
