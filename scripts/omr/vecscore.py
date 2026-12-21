"""A MusicXML score read ONLY from a typeset edition's own vector glyphs (no OMR engine): for the editions whose music font
the pdfvec reader can follow (Burgmüller Op. 100, Zhang 2024). Pitch, head kind, stems, beams, flags, dots, rests and the
printed "3" come from pdfvec / repair.PrintReader; this module adds the one thing they leave out: turning the printed
values into voices and onsets, and writing the result.

For every bar and staff it tiles one voice (when the events stand at distinct places) or two voices (stems up / down;
a rest goes to the voice the tiling needs) so that each voice fills the bar exactly. It then checks the onsets against the
page: notes struck together stand in one column on the page, a later onset stands further right (across both staves and
both voices). A bar that does not tile uniquely, or whose onsets disagree with the page, raises Bad and the étude is not
written. Ties are read from the tie-like curves (pdfvec.has_tie); repeat barlines from the dot pairs beside a barline;
graces are written as plain grace notes.

The result is a plain MusicXML in <outDir>/<id>.mxl, which scripts/omr/check.py then re-reads and cross-checks like any
other source (bar sums, key / time / clefs, the second reading of heads, onset order, ties). Never executes anything from
the PDF.

usage: python -I scripts/omr/vecscore.py <set> <edition.pdf> <cropDir> <outDir> [<id> ...]"""
import io
import itertools
import json
import os
import sys
import xml.etree.ElementTree as ET
import zipfile
from fractions import Fraction as F

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
sys.stdout.reconfigure(encoding='utf-8')
import pdfvec
import repair
from manifest_omr import EDITIONS, ROWS

DIV = 24
TYPE = {F(4): 'whole', F(2): 'half', F(1): 'quarter', F(1, 2): 'eighth', F(1, 4): '16th', F(1, 8): '32nd'}
CLEF_LINE = {'G': 2, 'F': 4}
STEPS = 'CDEFGAB'
SEMI = pdfvec.SEMI


class Bad(Exception):
    pass


def dotf(n):
    return F(2) - F(1, 2 ** n) if n else F(1)


# ------------------------------------------------------------------------------------------------ events of one staff-bar
def build_events(b, k, sp, L, spell):
    """The events (chords and rests) of staff k in bar b: dict(x, dur, base, dots, tri, kind, dir, notes, y)."""
    heads = b['heads'][k]
    if any(h['base'] is None and not h['grace'] for h in heads):
        raise Bad('a head whose stem / beam / flag could not be read')
    graces = sorted((h for h in heads if h['grace']), key=lambda h: h['x'])
    groups = {}
    for h in heads:
        if h['grace']:
            continue
        key = ('s', round(h['stem'][0], 1), round(h['stem'][1], 1)) if h['stem'] else ('w', round(h['x'] / (0.6 * sp)))
        groups.setdefault(key, []).append(h)
    evs = []
    for key, hs in groups.items():
        base = hs[0]['base']
        if any(h['base'] != base for h in hs):
            raise Bad('one chord, two note values')
        nd = max(h['dots'] for h in hs)
        if key[0] == 's':
            _, y0, y1 = hs[0]['stem']
            my = sum(h['y'] for h in hs) / len(hs)
            up = (my - y0) > (y1 - my)
            x = min(h['x'] for h in hs) if up else max(h['x'] for h in hs)
        else:
            up, x = None, min(h['x'] for h in hs)
        evs.append(dict(x=x, beams=hs[0]['beams'], dur=base * dotf(nd), base=base, dots=nd, tri=False, kind='n', dir=None if up is None else ('u' if up else 'd'),
                        notes=sorted(spell(k, h) for h in hs), y=sum(h['y'] for h in hs) / len(hs), grace=[]))
    for r in b['rests'][k]:
        dur = r['base'] * dotf(r['dots'])
        whole = r['base'] == 4 and not r['dots']
        evs.append(dict(x=r['x'], dur=L if whole else dur, base=r['base'], dots=r['dots'], tri=False, kind='r', dir=None, notes=[],
                        y=r['y'], whole=whole, hidden=bool(r.get('hidden')), grace=[]))
    if not evs:
        # nothing is engraved for this staff in this bar (not even a hidden rest): a bar of silence
        evs.append(dict(x=0.0, dur=L, base=L, dots=0, tri=False, kind='r', dir=None, notes=[], y=0, whole=False, hidden=True, grace=[]))
    evs.sort(key=lambda e: e['x'])
    # graces go to the next event on the right
    for g in graces:
        nxt = [e for e in evs if e['kind'] == 'n' and e['x'] > g['x']]
        if not nxt:
            raise Bad('a grace note with no note after it')
        nxt[0]['grace'].append(spell(k, g))
    # printed 3: the three events (a beam of three) nearest the digit
    for (tx, ty) in b['threes'][k]:
        order = sorted(evs, key=lambda e: e['x'])
        best = None
        for i in range(len(order) - 2):
            tri = order[i:i + 3]
            cx = (tri[0]['x'] + tri[2]['x']) / 2
            if best is None or abs(cx - tx) < best[0]:
                best = (abs(cx - tx), tri)
        if best is None or best[0] > 2.2 * sp:
            raise Bad('a printed 3 with no group of three under it')
        for e in best[1]:
            e['tri'] = True
            e['dur'] = e['dur'] * F(2, 3)
    return evs


def implicit_triplets(evs, time):
    """Rule B of repair.py (simple time only): every beam of exactly three equal black notes that carries no printed 3 is a
    triplet (the edition prints the 3 over the first one only). -> a copy of the events with those marked."""
    if time[1] not in (2, 4, 8) or time[0] % 3 == 0 and time[1] == 8 and False:
        return None
    if time[1] == 8 and time[0] in (6, 9, 12):
        return None  # compound time: groups of three eighths are not triplets
    import copy
    out = copy.deepcopy(evs)
    byb = {}
    for e in out:
        if e['kind'] == 'n' and e.get('beams') and not e['tri']:
            byb.setdefault(e['beams'][0], []).append(e)
    n = 0
    order = sorted(out, key=lambda e: e['x'])
    for bid, grp in list(byb.items()):
        if len(grp) == 2 and grp[0]['base'] == grp[1]['base'] and not any(g['dots'] for g in grp) and not any(g['tri'] for g in grp):
            i0 = order.index(min(grp, key=lambda g: g['x']))
            i1 = order.index(max(grp, key=lambda g: g['x']))
            if i1 == i0 + 1:
                # an eighth rest right before or after the pair completes the group of three
                for j in (i0 - 1, i1 + 1):
                    if 0 <= j < len(order) and order[j]['kind'] == 'r' and order[j]['base'] == grp[0]['base'] and not order[j]['dots']:
                        byb[bid] = grp + [order[j]]
                        break
    for bid, grp in byb.items():
        if len(grp) == 3 and len({g['base'] for g in grp}) == 1 and not any(g['dots'] for g in grp) and grp[0]['base'] in (F(1, 2), F(1, 4)):
            for g in grp:
                g['tri'] = True
                g['dur'] = g['dur'] * F(2, 3)
            n += 1
    return out if n else None


def tile(evs, L, sp, first_or_last_short=False, level=3):
    """All the ways to give the events to one or two voices so that each voice fills L. -> list of (voices) where voices
    is a list of event lists. One voice first: events at distinct places filling the bar."""
    if not evs:
        raise Bad('a staff with nothing in the bar')
    order = sorted(evs, key=lambda e: e['x'])
    distinct = all(b['x'] - a['x'] > 0.35 * sp for a, b in zip(order, order[1:]))
    tot = sum(e['dur'] for e in order)
    if distinct and tot == L:
        return [[order]]
    if distinct and first_or_last_short and tot < L:
        return [[order]]
    if level >= 5 and distinct and tot < L and not first_or_last_short:
        # one voice that starts late (nothing engraved before it, not even a hidden rest): where it starts is left to the
        # other staff's columns (every start on the 1/12 grid is offered, the page's columns choose)
        opts = []
        for k12 in range(1, int((L - tot) * 12) + 1):
            t0 = F(k12, 12)
            voice = [dict(x=None, dur=t0, base=None, dots=0, tri=False, kind='r', dir=None, notes=[], y=0, hidden=True, grace=[])] + list(order)
            if t0 + tot < L:
                voice.append(dict(x=None, dur=L - t0 - tot, base=None, dots=0, tri=False, kind='r', dir=None, notes=[], y=0, hidden=True, grace=[]))
            opts.append([voice])
        return opts
    if level < 2:
        return []
    # two voices: notes by stem direction, rests free, stemless notes free
    fixed_u = [e for e in evs if e['dir'] == 'u']
    fixed_d = [e for e in evs if e['dir'] == 'd']
    free = [e for e in evs if e['dir'] is None]
    out = []
    # a rest sits high with the upper voice (stems up), low with the lower voice: order the options by that hint
    mid = None
    ys = [e['y'] for e in fixed_u + fixed_d]
    if ys:
        mid = sum(ys) / len(ys)
    for assign in itertools.product((0, 1), repeat=len(free)):
        va = sorted(fixed_u + [e for e, a in zip(free, assign) if a == 0], key=lambda e: e['x'])
        vb = sorted(fixed_d + [e for e, a in zip(free, assign) if a == 1], key=lambda e: e['x'])
        if not va or not vb:
            continue
        ok = True
        for v in (va, vb):
            if any(y['x'] - x['x'] <= 0.35 * sp for x, y in zip(v, v[1:])):
                ok = False
            t = sum(e['dur'] for e in v)
            if t != L and not (first_or_last_short and t < L):
                ok = False
        if ok and (first_or_last_short or True):
            out.append([va, vb])
    if len(free) > 12:
        raise Bad('too many rests to place')
    if level < 3:
        return out
    # a sparse second voice: the printed events of one voice fill the bar (the backbone), the other voice's events stand
    # where the backbone has an onset at the same place on the page; its gaps are hidden rests (engraved without them)
    for assign in itertools.product((0, 1), repeat=len(free)):
        va = sorted(fixed_u + [e for e, a in zip(free, assign) if a == 0], key=lambda e: e['x'])
        vb = sorted(fixed_d + [e for e, a in zip(free, assign) if a == 1], key=lambda e: e['x'])
        for back, sparse in ((va, vb), (vb, va)):
            if not back or not sparse:
                continue
            if any(y['x'] - x['x'] <= 0.35 * sp for x, y in zip(back, back[1:])) or sum(e['dur'] for e in back) != L:
                continue
            if any(y['x'] - x['x'] <= 0.35 * sp for x, y in zip(sparse, sparse[1:])):
                continue
            t = F(0)
            times = []
            for e in back:
                times.append((e['x'], t))
                t += e['dur']
            ok = True
            placed = []
            for e in sparse:
                m = [tt for xx, tt in times if abs(xx - e['x']) < 0.45 * sp]
                if len(m) != 1:
                    ok = False
                    break
                placed.append((m[0], e))
            if not ok:
                continue
            pos = F(0)
            filled = []
            for tt, e in placed:
                if tt < pos:
                    ok = False
                    break
                if tt > pos:
                    filled.append(dict(x=None, dur=tt - pos, base=None, dots=0, tri=False, kind='r', dir=None, notes=[], y=0, hidden=True, grace=[]))
                filled.append(e)
                pos = tt + e['dur']
            if not ok or pos > L:
                continue
            if pos < L:
                filled.append(dict(x=None, dur=L - pos, base=None, dots=0, tri=False, kind='r', dir=None, notes=[], y=0, hidden=True, grace=[]))
            out.append([back, filled])
    if level < 4 or first_or_last_short:
        return out
    # two sparse voices (each engraved without the rests the other voice's notes stand in): a voice's events follow one
    # another; its first event starts when everything engraved to its left in the staff has ended
    for assign in itertools.product((0, 1), repeat=len(free)):
        va = sorted(fixed_u + [e for e, a in zip(free, assign) if a == 0], key=lambda e: e['x'])
        vb = sorted(fixed_d + [e for e, a in zip(free, assign) if a == 1], key=lambda e: e['x'])
        if not va or not vb:
            continue
        if any(y['x'] - x['x'] <= 0.35 * sp for v in (va, vb) for x, y in zip(v, v[1:])):
            continue
        voice_of = {id(e): n for n, v in enumerate((va, vb)) for e in v}
        cols = []
        for e in sorted(va + vb, key=lambda e: e['x']):
            if cols and e['x'] - cols[-1][0]['x'] <= 0.45 * sp:
                cols[-1].append(e)
            else:
                cols.append([e])
        last = {}
        ended = F(0)
        for col in cols:
            cands = []
            for e in col:
                p_ = last.get(voice_of[id(e)])
                cands.append(p_['_t'] + p_['dur'] if p_ else ended)
            T = max(cands)
            for e in col:
                e['_t'] = T
                last[voice_of[id(e)]] = e
            ended = max(ended, max(T + e['dur'] for e in col))
        first, second = va, vb
        if max(e['_t'] + e['dur'] for e in va + vb) > L:
            continue
        ok = True
        built = []
        for v in (first, second):
            pos = F(0)
            filled = []
            for e in v:
                if e['_t'] < pos:
                    ok = False
                    break
                if e['_t'] > pos:
                    filled.append(dict(x=None, dur=e['_t'] - pos, base=None, dots=0, tri=False, kind='r', dir=None, notes=[], y=0, hidden=True, grace=[]))
                filled.append(e)
                pos = e['_t'] + e['dur']
            if not ok:
                break
            if pos < L:
                filled.append(dict(x=None, dur=L - pos, base=None, dots=0, tri=False, kind='r', dir=None, notes=[], y=0, hidden=True, grace=[]))
            built.append(filled)
        if ok:
            out.append(built)
    return out


def onsets(voice):
    t = F(0)
    for e in voice:
        e['t'] = t
        t += e['dur']
    return t


def aligned(voices_all, sp):
    """Notes struck together stand in one column on the page, a later onset stands to the right (both staves, all voices)."""
    pts = [(e['x'], e['t']) for v in voices_all for e in v if e['x'] is not None and (e['kind'] == 'n' or not (e.get('hidden') or e.get('whole')))]
    pts.sort()
    for i, (xa, ta) in enumerate(pts):
        for xb, tb in pts[i + 1:]:
            if ta == tb and xb - xa > 1.5 * sp:
                return f'x {xa:.1f} and {xb:.1f} both at {ta} stand {(xb - xa) / sp:.1f} spaces apart'
    for i, (xa, ta) in enumerate(pts):
        for xb, tb in pts[i + 1:]:
            if xb - xa > 3 * sp:
                break
            if abs(xb - xa) < 0.45 * sp and ta != tb:
                return f'x {xa:.1f}/{xb:.1f} at {ta} and {tb}'
        for xb, tb in pts[:i]:
            if xa - xb < 0.45 * sp:
                continue
            if tb > ta:
                return f'x {xb:.1f} at {tb} stands left of x {xa:.1f} at {ta}'
    return None


# ------------------------------------------------------------------------------------------------ one étude
def read_etude(eid, systems, doc, gidmap):
    rd = repair.PrintReader(doc, gidmap)
    bars = []  # dict(sys, key, time, staff_voices {k: [voice events]}, clef changes, repeat flags, short)
    state = dict(key=None, time=None)
    notes_report = []
    for si, (pno, sidx) in enumerate(systems):
        pd = rd.page(pno)
        sysd = pd['systems'][sidx]
        r = rd.system(pno, sidx)
        rr = pdfvec.read_system(pd['page'], sysd, pd['gl'], pd['vl'], pd['staves'], olines=pd['ol'])
        sp = r['space']
        if rr['warnings']:
            raise Bad(f'system {si + 1}: ' + '; '.join(rr['warnings'][:2]))
        time = rr['time'] or state['time']
        if time is None:
            raise Bad('no time signature')
        state['time'] = time
        L = F(4 * time[0], time[1])
        fifths = rr['key'][0]
        if rr['key'][1] != fifths:
            raise Bad('the two staves have different keys')
        clefs = [list(c) for c in rr['clefs']]

        def spell(k, h, _sysd=sysd, _clefs=clefs, _sp=sp):
            st = _sysd[k - 1]
            pos = round((h['y'] - st['top']) / (_sp / 2))
            cl = [c for c in _clefs[k - 1] if c[0] < h['x']]
            clef = cl[-1][1] if cl else _clefs[k - 1][0][1]
            top_d = pdfvec._diatonic('F', 5) if clef == 'G' else pdfvec._diatonic('A', 3)
            step, octv = pdfvec._from_diatonic(top_d - pos)
            alter = h['midi'] - (12 * (octv + 1) + SEMI[step])
            if abs(alter) > 2:
                raise Bad('a spelled pitch more than a double accidental from the written one')
            return (h['midi'], step, octv, alter, round(h['y'], 1), round(h['x'], 1))
        # repeat barlines: a pair of repeat dots (one space apart, about the staff's middle) beside a barline group
        dots = [g for g in pd['gl'] if g[0] == 0xE044 and rr['x0'] - 3 * sp <= g[1] <= rr['x1'] + 3 * sp]
        st0 = sysd[0]

        def dotpair_near(xlo, xhi, side):
            mid0 = (st0['top'] + st0['bottom']) / 2
            hit = [g for g in dots if abs(g[2] - mid0) < 1.6 * sp]
            if side == 'left':
                hit = [g for g in hit if 0.3 * sp < xlo - g[1] < 2.6 * sp]
            else:
                hit = [g for g in hit if 0.3 * sp < g[1] - xhi < 2.6 * sp]
            return len(hit) == 2 and abs(abs(hit[0][2] - hit[1][2]) - sp) < 0.4 * sp
        starts, ends, dbls = set(), set(), set()
        for (xlo, xhi) in rr['barlines']:
            if xlo <= rr['x0'] + 0.5 * sp:
                if dotpair_near(xlo, xhi, 'right'):
                    starts.add(0)
                continue
            left = next((i for i, (lo, hi) in enumerate(rr['intervals']) if abs(hi - xlo) < 0.3 * sp), None)
            if left is None:
                # the bar before this line holds nothing (only a courtesy key change): the line still opens the repeat of the next bar
                nxt = next((i for i, (lo, hi) in enumerate(rr['intervals']) if abs(lo - xhi) < 0.3 * sp), None)
                if nxt is not None and dotpair_near(xlo, xhi, 'right'):
                    starts.add(nxt)
                continue
            if dotpair_near(xlo, xhi, 'left'):
                ends.add(left)
            elif xhi - xlo > 0.5 * sp and not dotpair_near(xlo, xhi, 'right'):
                dbls.add(left)  # two lines (or a thick one) and no repeat dots: a double barline
            if dotpair_near(xlo, xhi, 'right'):
                starts.add(left + 1)
        for bi, b in enumerate(r['bars']):
            lo, hi = rr['intervals'][bi]
            info = dict(sys=si + 1, bi=bi, key=fifths, time=time, L=L, fwd=bi in starts, back=bi in ends, dbl=bi in dbls, volta=None, sysfirst=bi == 0, sp=sp,
                        clefchg={}, graces=0, lo=lo, hi=hi, pno=pno)
            for k in (1, 2):
                cc = [c for c in clefs[k - 1] if (lo - 0.2 * sp <= c[0] or bi == 0) and c[0] < hi]  # a system's start clef stands left of its first bar's interval
                info['clefchg'][k] = cc
            bars.append((b, info, spell, sysd, rr, pd))
    # now the bars: tile each
    out = []
    n_total = len(bars)
    for gi, (b, info, spell, sysd, rr, pd) in enumerate(bars):
        sp, L = info['sp'], info['L']
        short_ok = gi == 0 or gi == n_total - 1 or info['back'] or (gi > 0 and bars[gi - 1][1]['back'])
        # the bar after a short bar completes it (a closing bar and its pick-up around a double bar)
        short_ok = short_ok or bool(out and out[-1][0]['len'] < out[-1][0]['L'])
        per = {}
        for k in (1, 2):
            try:
                evs = build_events(b, k, sp, L, spell)
                alt = implicit_triplets(evs, info['time'])
                # in order of trust: full bars from the printed values (a), then with the implicit triplets (b); then a sparse
                # second voice, then two sparse voices; a short bar only where the print allows one
                opts = []
                for lvl in (1, 2, 3, 4, 5):
                    for src, off in ((evs, 0), (alt, 1)):
                        if src:
                            opts += [(lvl * 2 + off, o) for o in tile(src, L, sp, False, lvl)]
                if short_ok or info['fwd']:
                    # a bar at a repeat sign (or the piece's ends) that holds fewer values than the time signature asks is a pick-up /
                    # closing bar, not a voice that starts late: its printed values alone are the (short) bar; the late-start guesses
                    # (rank 10, 11) are dropped when such a reading exists, the voices of the other staff must then be as short
                    short_opts = []
                    for src, off in ((evs, 0), (alt, 1)):
                        if src:
                            short_opts += [(20 + off, o) for o in tile(src, L, sp, True, 2)]
                    if short_opts:
                        opts = [o for o in opts if o[0] < 10] + short_opts
                # the bar that closes a repeated section opened by a short (pick-up) bar makes up what the pick-up lacks
                if info['back']:
                    opener = next((p_ for p_ in reversed(out) if p_[0]['fwd']), None)
                    if opener is not None and opener[0]['len'] < opener[0]['L']:
                        need = opener[0]['L'] - opener[0]['len']
                        alltiles = list(opts)
                        for src, off in ((evs, 0), (alt, 1)):
                            if src:
                                alltiles += [(20 + off, o) for o in tile(src, L, sp, True, 2)]
                        exact = [o for o in alltiles if all(sum(e['dur'] for e in v) == need for v in o[1])]
                        if exact:
                            opts = exact
            except Bad as e:
                raise Bad(f'bar {gi + 1} (system {info["sys"]}, bar {info["bi"] + 1}) staff {k}: {e}')
            if not opts:
                if os.environ.get('VEC_DEBUG'):
                    print('DEBUG', [(str(e['dur']), e['dir'], e['kind'], e['base'], e['dots'], e['tri'], round(e['x'] or 0)) for e in evs])
                raise Bad(f'bar {gi + 1} (system {info["sys"]}, bar {info["bi"] + 1}) staff {k}: the events do not fill the bar in one or two voices')
            per[k] = opts
        # combine staves: the most trusted combination (lowest rank) whose onsets agree with the page
        def sig(o1, o2):
            # what sounds and what is printed: hidden (unprinted) rests only fill gaps and do not tell two readings apart
            return sorted((e['t'], e['dur'], tuple(e['notes']), e['kind']) for v in o1 + o2 for e in v if not e.get('hidden'))
        good = []
        why = None
        for r1, o1 in per[1]:
            for r2, o2 in per[2]:
                for v in o1 + o2:
                    onsets(v)
                tots = {sum(e['dur'] for e in v) for v in o1 + o2}
                if len(tots) != 1:
                    why = why or 'voices of different lengths'
                    continue
                bad = aligned(o1 + o2, sp)
                if bad is None:
                    good.append((r1 + r2, o1, o2, sig(o1, o2)))
                else:
                    why = why or bad
        if not good:
            raise Bad(f'bar {gi + 1} (system {info["sys"]}, bar {info["bi"] + 1}): onsets disagree with the page ({why})')
        best = min(g[0] for g in good)
        top = [g for g in good if g[0] == best]
        # the same notes and rests with different voice labels for rests only: take the first; otherwise ambiguous
        if any(g[3] != top[0][3] for g in top[1:]):
            raise Bad(f'bar {gi + 1} (system {info["sys"]}, bar {info["bi"] + 1}): {len(top)} readings fit')
        _, o1, o2, _ = top[0]
        for v in o1 + o2:
            onsets(v)
        info['len'] = sum(e['dur'] for e in o1[0])
        out.append((info, o1, o2))
    return out, bars


# ------------------------------------------------------------------------------------------------ ties
def add_ties(out, bars):
    """Mark ties: same pitch, next note of the same voice, a tie-like curve between the two heads."""
    # a tie joins a note to the event of its staff that starts exactly when it ends, in whatever voice that event sits
    # (a whole-note chord of one voice can be tied to a note that the next bar writes in its second voice)
    starts = []
    acc = F(0)
    for info, _, _ in out:
        starts.append(acc)
        acc += info['L']
    pairs = []
    for k in (1, 2):
        evs = []
        for gi, (info, o1, o2) in enumerate(out):
            for v in (o1 if k == 1 else o2):
                for e in v:
                    if e['kind'] == 'n':
                        evs.append((starts[gi] + e['t'], gi, e))
        by_start = {}
        for s_, gi, e in evs:
            by_start.setdefault(s_, []).append((gi, e))
        for s_, gi, e in evs:
            for g2, e2 in by_start.get(s_ + e['dur'], []):
                pairs.append(((gi, e), (g2, e2)))
    nties = 0
    for (g1, e1), (g2, e2) in pairs:
        if True:
            for n1 in e1['notes']:
                for n2 in e2['notes']:
                    if n1[0] != n2[0]:
                        continue
                    info1, info2 = out[g1][0], out[g2][0]
                    pd1, pd2 = bars[g1][5], bars[g2][5]
                    sp = info1['sp']
                    if info1['pno'] == info2['pno'] and info1['sys'] == info2['sys']:
                        tied = pdfvec.has_tie(pd1['curves'], n1[5], n2[5], n1[4], sp)
                    else:
                        # across a system break: a curve leaving the first head to the system's end and one arriving at the second
                        rr1, rr2 = bars[g1][4], bars[g2][4]
                        a = any(c.x0 >= n1[5] - 0.8 * sp and c.x0 <= n1[5] + 2.6 * sp and c.x1 >= rr1['x1'] - 3 * sp and abs((c.y0 + c.y1) / 2 - n1[4]) < 2.2 * sp
                                and c.height < 2.2 * sp for c in pd1['curves'])
                        c2 = any(c.x1 >= n2[5] - 1.6 * sp and c.x1 <= n2[5] + 1.8 * sp and c.x0 <= rr2['x0'] + 6 * sp and abs((c.y0 + c.y1) / 2 - n2[4]) < 2.2 * sp
                                 and c.height < 2.2 * sp for c in pd2['curves'])
                        tied = a and c2
                    if tied:
                        n1k = e1.setdefault('tie_start', set())
                        n1k.add(n1[0])
                        e2.setdefault('tie_stop', set()).add(n2[0])
                        nties += 1
    return nties


# ------------------------------------------------------------------------------------------------ MusicXML
def pitch_el(parent, n):
    midi, step, octv, alter = n[0], n[1], n[2], n[3]
    p = ET.SubElement(parent, 'pitch')
    ET.SubElement(p, 'step').text = step
    if alter:
        ET.SubElement(p, 'alter').text = str(alter)
    ET.SubElement(p, 'octave').text = str(octv)


def dur_int(d):
    v = d * DIV
    if v.denominator != 1:
        raise Bad(f'a duration {d} not on the {DIV}-division grid')
    return int(v)


def write_note(m, e, n, first, staff, voice):
    el = ET.SubElement(m, 'note')
    if e['kind'] == 'r':
        ET.SubElement(el, 'rest', **({'measure': 'yes'} if e.get('whole') else {}))
        if e.get('hidden'):
            el.set('print-object', 'no')
    else:
        if not first:
            ET.SubElement(el, 'chord')
        pitch_el(el, n)
    ET.SubElement(el, 'duration').text = str(dur_int(e['dur']))
    if e['kind'] == 'n':
        if n[0] in e.get('tie_stop', ()):
            ET.SubElement(el, 'tie', type='stop')
        if n[0] in e.get('tie_start', ()):
            ET.SubElement(el, 'tie', type='start')
    ET.SubElement(el, 'voice').text = str(voice)
    if not e.get('whole') and not e.get('hidden'):
        base = e['base']
        if base in TYPE:
            ET.SubElement(el, 'type').text = TYPE[base]
        for _ in range(e['dots']):
            ET.SubElement(el, 'dot')
        if e['tri']:
            tm = ET.SubElement(el, 'time-modification')
            ET.SubElement(tm, 'actual-notes').text = '3'
            ET.SubElement(tm, 'normal-notes').text = '2'
    ET.SubElement(el, 'staff').text = str(staff)
    if e['kind'] == 'n':
        nt = None
        if n[0] in e.get('tie_stop', ()):
            nt = nt if nt is not None else ET.SubElement(el, 'notations')
            ET.SubElement(nt, 'tied', type='stop')
        if n[0] in e.get('tie_start', ()):
            nt = nt if nt is not None else ET.SubElement(el, 'notations')
            ET.SubElement(nt, 'tied', type='start')
    return el


def write_grace(m, n, staff, voice):
    el = ET.SubElement(m, 'note')
    ET.SubElement(el, 'grace')
    pitch_el(el, n)
    ET.SubElement(el, 'voice').text = str(voice)
    ET.SubElement(el, 'type').text = '16th'
    ET.SubElement(el, 'staff').text = str(staff)


def to_xml(eid, out, title, composer, rights, software):
    root = ET.Element('score-partwise', version='4.0')
    w = ET.SubElement(root, 'work')
    ET.SubElement(w, 'work-title').text = title
    ident = ET.SubElement(root, 'identification')
    ET.SubElement(ident, 'creator', type='composer').text = composer
    ET.SubElement(ident, 'rights').text = rights
    ET.SubElement(ET.SubElement(ident, 'encoding'), 'software').text = software
    pl = ET.SubElement(root, 'part-list')
    sp_ = ET.SubElement(pl, 'score-part', id='P1')
    ET.SubElement(sp_, 'part-name').text = 'Piano'
    part = ET.SubElement(root, 'part', id='P1')
    cur = dict(key=None, time=None, clef={1: None, 2: None})
    for gi, (info, o1, o2) in enumerate(out):
        m = ET.SubElement(part, 'measure', number=str(gi + 1))
        if gi > 0 and info['bi'] == 0:
            ET.SubElement(m, 'print', **{'new-system': 'yes'})
        if info['fwd']:
            bl = ET.SubElement(m, 'barline', location='left')
            ET.SubElement(bl, 'bar-style').text = 'heavy-light'
            ET.SubElement(bl, 'repeat', direction='forward')
        att = ET.SubElement(m, 'attributes')
        ET.SubElement(att, 'divisions').text = str(DIV)
        if cur['key'] != info['key']:
            ET.SubElement(ET.SubElement(att, 'key'), 'fifths').text = str(info['key'])
            cur['key'] = info['key']
        if cur['time'] != info['time']:
            t = ET.SubElement(att, 'time')
            ET.SubElement(t, 'beats').text = str(info['time'][0])
            ET.SubElement(t, 'beat-type').text = str(info['time'][1])
            cur['time'] = info['time']
        if gi == 0:
            ET.SubElement(att, 'staves').text = '2'
        mid = {1: [], 2: []}
        for k in (1, 2):
            cc = info['clefchg'][k]
            first_x = min((e['x'] for v in (o1 if k == 1 else o2) for e in v if e['x'] is not None), default=0)
            eff = cur['clef'][k]  # the clef in force after the changes listed so far
            for x, c in cc:
                if eff == c:
                    continue
                eff = c
                if x <= first_x - 0.0 or x < info['lo'] + 3 * info['sp']:
                    cl = ET.SubElement(att, 'clef', number=str(k))
                    ET.SubElement(cl, 'sign').text = c
                    ET.SubElement(cl, 'line').text = str(CLEF_LINE[c])
                    cur['clef'][k] = c
                else:
                    mid[k].append((x, c))  # a clef change inside the bar: written before the first event to its right
        L = info['len']
        streams = []
        for k, o in ((1, o1), (2, o2)):
            for vi, v in enumerate(o):
                streams.append((k, 1 + vi + (0 if k == 1 else 2), v))
        first_stream = {}
        left = []  # clef changes not yet written (those standing right of every event of their staff: at the bar's end)
        for si, (k, voice, v) in enumerate(streams):
            todo = sorted(mid[k]) if k not in first_stream else []
            first_stream[k] = True
            left.extend((k, x_, c_) for x_, c_ in todo)
            for e in v:
                while todo and e['x'] is not None and todo[0][0] < e['x']:
                    x_, c_ = todo.pop(0)
                    left.remove((k, x_, c_))
                    a2 = ET.SubElement(m, 'attributes')
                    cl2 = ET.SubElement(a2, 'clef', number=str(k))
                    ET.SubElement(cl2, 'sign').text = c_
                    ET.SubElement(cl2, 'line').text = str(CLEF_LINE[c_])
                    cur['clef'][k] = c_
                for g in e['grace']:
                    write_grace(m, g, k, voice)
                if e['kind'] == 'r':
                    write_note(m, e, None, True, k, voice)
                else:
                    for ni, n in enumerate(e['notes'][::-1] if e['dir'] == 'd' else e['notes']):
                        write_note(m, e, n, ni == 0, k, voice)
            if si < len(streams) - 1:
                ET.SubElement(ET.SubElement(m, 'backup'), 'duration').text = str(dur_int(sum(e['dur'] for e in v)))
        for k_, x_, c_ in left:
            a2 = ET.SubElement(m, 'attributes')
            cl2 = ET.SubElement(a2, 'clef', number=str(k_))
            ET.SubElement(cl2, 'sign').text = c_
            ET.SubElement(cl2, 'line').text = str(CLEF_LINE[c_])
            cur['clef'][k_] = c_
        if info['back']:
            bl = ET.SubElement(m, 'barline', location='right')
            ET.SubElement(bl, 'bar-style').text = 'light-heavy'
            ET.SubElement(bl, 'repeat', direction='backward')
        elif info['dbl'] and gi < len(out) - 1:
            bl = ET.SubElement(m, 'barline', location='right')
            ET.SubElement(bl, 'bar-style').text = 'light-light'
    ET.indent(root)
    return '<?xml version="1.0" encoding="UTF-8"?>\n' + ET.tostring(root, encoding='unicode') + '\n'


def main(argv):
    SET, PDF, CROPS, OUT = argv[:4]
    only = argv[4:]
    os.makedirs(OUT, exist_ok=True)
    doc = pdfvec.open_pdf(PDF)
    SY = json.load(open(os.path.join(CROPS, '_systems.json')))
    gid = pdfvec.GID_MAPS[SET]
    ed = EDITIONS[SET]
    rows = {r['id']: r for r in ROWS if r['set'] == SET}
    summary = {}
    for eid in sorted(SY):
        if only and eid not in only:
            continue
        row = rows[eid]
        try:
            out, bars = read_etude(eid, SY[eid], doc, gid)
            nt = add_ties(out, bars)
            xml = to_xml(eid, out, f"{row['en']} ({row['cat']})", ed['composer'],
                         f"Notes: IMSLP #{ed['imslp']}, edition by {ed['editor']} ({ed['year']}), {ed['licence_imslp']}",
                         'ToneTurn scripts/omr/vecscore.py (read from the edition\'s own vector glyphs)')
        except Bad as e:
            print('BAD   ', eid, e)
            summary[eid] = dict(bad=str(e))
            continue
        buf = io.BytesIO()
        with zipfile.ZipFile(buf, 'w', zipfile.ZIP_DEFLATED) as z:
            z.writestr('META-INF/container.xml', '<?xml version="1.0" encoding="UTF-8"?><container><rootfiles><rootfile full-path="score.xml"/></rootfiles></container>')
            z.writestr('score.xml', xml)
        open(os.path.join(OUT, f'{eid}.mxl'), 'wb').write(buf.getvalue())
        nb = len(out)
        nn = sum(len(e['notes']) for _, o1, o2 in out for v in o1 + o2 for e in v)
        print('OK    ', eid, 'bars', nb, 'notes', nn, 'ties', nt, 'repeats', sum(i['fwd'] for i, _, _ in out), sum(i['back'] for i, _, _ in out))
        summary[eid] = dict(bars=nb, notes=nn, ties=nt)
    json.dump(summary, open(os.path.join(OUT, '_vecscore.json'), 'w'), ensure_ascii=False, indent=1)


if __name__ == '__main__':
    main(sys.argv[1:])
