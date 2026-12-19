"""A conservative repair of OMR note values, before check.py. Audiveris misreads note values now and then (a dot it
does not see, a beam counted once too often, triplets the edition leaves unmarked), and one such slip fails the
whole étude on its bar sums. This pass reads every note's written value from the edition's own vectors and rewrites
an OMR value only where all of these hold:
  - the bar is wrong: a voice of it does not fill the time signature exactly (pickups and other short bars that the
    edition prints short stay as they are: their values agree with the print, so nothing changes);
  - every note and rest of that voice has a value read from the print: head kind (whole / half / black), the beams
    or flag on its stem, its dots; a rest its glyph; a chord's notes one value (one stem); grace notes are left out;
  - the notes pair with the printed heads one to one (same pitch, kind and grace, in time order = page order);
  - exactly one candidate makes the voice fill the bar: (A) the printed values, with triplets only where a "3" is
    printed over a beam of three notes; (B) only in simple time (2/4, 3/4, 4/4 …) and only when (A) does not fit:
    every beam of three equal black notes of the voice that carries no "3" read as a triplet (the edition leaves
    the "3" out after the first bars, e.g. Op. 599 No. 84);
  - after the rewrite the bar, re-read, has every voice filling it with no gap or overlap.
Never adds, removes or moves a note or changes a pitch; only <duration>, <type>, <dot>, <time-modification> and
tuplet marks of existing notes and rests, the <backup> lengths that follow them and (when a value needs it) the
part's <divisions> scale. Two more narrow classes: a printed rest the OMR result dropped is added ('rest+': only on a
staff holding one voice of the bar, that staff having no OMR rest, the voice's chords standing left to right in time
order and each printed rest between two of them), and an OMR tie is taken off ('untie': its second note carries a
printed staccato / accent and no tie-like curve joins the heads: a slur read as a tie). Every repair is logged; the
repaired file then goes through every check of check.py, and an étude is admitted only if it passes them all.

Repair classes in the log: 'dot+' / 'dot-' (a dot printed / not printed), 'value' (a beam or flag count: the value
halved / doubled …), 'triplet-3' (a printed "3"), 'triplet-beam' (rule B), 'untriplet' (an OMR triplet with no
printed "3" and no candidate B), 'rest+', 'untie'.

usage: python -I scripts/omr/repair.py <set> <edition.pdf> <cropDir> <omrDir> <outDir> <repairs.json> [id]
Writes <outDir>/<id>.mxl for every étude: the OMR file byte for byte when nothing is repaired."""
import io
import json
import math
import os
import shutil
import sys
import zipfile
import xml.etree.ElementTree as ET
from collections import Counter, defaultdict
from fractions import Fraction as F

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import mxl
import pdfvec

TYPE_OF = {F(4): 'whole', F(2): 'half', F(1): 'quarter', F(1, 2): 'eighth', F(1, 4): '16th', F(1, 8): '32nd', F(1, 16): '64th'}
FLAGS = {0xE240: 1, 0xE241: 1, 0xE242: 2, 0xE243: 2, 0xE244: 3, 0xE245: 3, 0xE246: 4, 0xE247: 4}
REST_VAL = {0xE4E3: F(4), 0xE4E4: F(2), 0xE4E5: F(1), 0xE4E6: F(1, 2), 0xE4E7: F(1, 4), 0xE4E8: F(1, 8), 0xE4E9: F(1, 16)}
TUPLET3 = 0xE883
TUPLET_DIGITS = set(range(0xE880, 0xE88A))
KIND_BASE = {'whole': F(4), 'half': F(2)}


def simple_time(time):
    """2/4, 3/4, 4/4, 2/2, 3/8 … — beats not divided in three (6/8, 9/8, 12/8 are compound: no rule B)."""
    n, d = time
    return not (n % 3 == 0 and n > 3)


def value_of(ev, tri):
    """Sounding length (quarters) of an event dict(base, dots) as a triplet member or not."""
    v = ev['base'] * (2 - F(1, 2 ** ev['dots']))
    return v * F(2, 3) if tri else v


# ------------------------------------------------------------------------------------------- the decision (pure)
def decide(events, target, time):
    """events: the voice in time order, each dict(kind 'note' | 'rest' | 'forward', base, dots, dur (forward only),
    group (beam id or None), three (a printed "3" over its beam), omr=(base, dots, triplet), or None for a printed rest
    the OMR result lacks).
    Returns (new values [(base, dots, triplet) or None for a forward], classes used) or (None, reason)."""
    if any(e['kind'] != 'forward' and e.get('base') is None for e in events):
        return None, 'a value not read from the print'
    groups = defaultdict(list)
    for i, e in enumerate(events):
        if e['kind'] == 'note' and e.get('group') is not None:
            groups[e['group']].append(i)
    explicit = set()
    implicit = set()
    for g, idx in groups.items():
        es = [events[i] for i in idx]
        if any(e.get('three') for e in es):
            if len(idx) != 3 or len({(e['base'], e['dots']) for e in es}) != 1:
                return None, 'a printed 3 over a beam that is not three equal notes'
            explicit.update(idx)
        elif len(idx) == 3 and len({(e['base'], e['dots']) for e in es}) == 1 and es[0]['base'] < 1 and es[0]['dots'] == 0 \
                and idx == list(range(idx[0], idx[0] + 3)):
            implicit.update(idx)

    def total(tri):
        return sum((e['dur'] if e['kind'] == 'forward' else value_of(e, i in tri)) for i, e in enumerate(events))

    cands = []
    if total(explicit) == target:
        cands.append(('A', explicit))
    elif implicit and simple_time(time) and total(explicit | implicit) == target:
        cands.append(('B', explicit | implicit))
    if len(cands) != 1:
        return None, f'no unique fit (printed values give {total(explicit)}, the bar asks {target})'
    rule, tri = cands[0]
    out, classes = [], []
    for i, e in enumerate(events):
        if e['kind'] == 'forward':
            out.append(None)
            continue
        new = (e['base'], e['dots'], i in tri)
        if e['omr'] is None:  # a printed rest the OMR result does not have
            classes.append('rest+')
            out.append(new)
            continue
        ob, od, ot = e['omr']
        if new != (ob, od, ot):
            if e['dots'] > od:
                classes.append('dot+')
            elif e['dots'] < od:
                classes.append('dot-')
            if e['base'] != ob:
                classes.append('value')
            if new[2] and not ot:
                classes.append('triplet-3' if i in explicit else 'triplet-beam')
            if ot and not new[2]:
                classes.append('untriplet')
        out.append(new)
    return out, classes


# ------------------------------------------------------------------------------------------- the print's values
def beams_of(page):
    """Filled parallelograms with two vertical sides (beams): (xa, xb, ya, yb, thickness) — ya / yb the centre line."""
    out = []
    for d in page.get_drawings():
        if d.get('type') == 'f' and len(d['items']) == 1 and d['items'][0][0] == 're':
            # a flat beam drawn as one rectangle (Burgmüller Op. 100, Zhang 2024)
            r = d['items'][0][1]
            if r.width >= 3 and 1.0 < r.height < 4.0:
                out.append((r.x0, r.x1, (r.y0 + r.y1) / 2, (r.y0 + r.y1) / 2, r.height))
            continue
        if d.get('type') != 'f' or len(d['items']) != 4 or any(it[0] != 'l' for it in d['items']):
            continue
        pts = [d['items'][0][1]] + [it[2] for it in d['items']]
        xs = sorted({round(p.x, 1) for p in pts})
        if len(xs) != 2 or xs[1] - xs[0] < 3:
            continue
        left = sorted(p.y for p in pts[:4] if round(p.x, 1) == xs[0])
        right = sorted(p.y for p in pts[:4] if round(p.x, 1) == xs[1])
        if len(left) != 2 or len(right) != 2:
            continue
        th = left[1] - left[0]
        if not (1.0 < th < 4.0) or abs(th - (right[1] - right[0])) > 0.3:
            continue
        out.append((xs[0], xs[1], (left[0] + left[1]) / 2, (right[0] + right[1]) / 2, th))
    return out


def columns(xs, tol):
    """How many columns the x positions stand in (positions closer than tol are one column)."""
    n, last = 0, None
    for x in sorted(xs):
        if last is None or x - last > tol:
            n += 1
        last = x
    return n


def stems_of(vlines, sp):
    return [(x, y0, y1) for x, y0, y1, w in vlines if w < 0.8 and y1 - y0 < 9 * sp]


def head_value(h, kind, grace, stems, beams, flags, sp, pick=None):
    """(base value, stem, beam ids) of one printed head at (x, y), or None when its stem / beams cannot be read."""
    hx, hy = h
    if kind == 'whole':
        return F(4), None, ()
    scale = 0.6 if grace else 1.0
    w = 1.18 * sp * scale
    cand = [s for s in stems if (abs(s[0] - hx) < 0.35 * sp or abs(s[0] - (hx + w)) < 0.35 * sp)
            and s[1] - 0.6 * sp <= hy <= s[2] + 0.6 * sp]
    if pick is not None and len(cand) > pick:
        cand = [cand[pick]]
    if len(cand) != 1:
        return None
    sx, y0, y1 = cand[0]
    up = (hy - y0) > (y1 - hy)
    far = y0 if up else y1
    if kind == 'half':
        return F(2), cand[0], ()
    on = []
    for bi, (xa, xb, ya, yb, th) in enumerate(beams):
        if not (xa - 0.4 <= sx <= xb + 0.4):
            continue
        y = ya + (yb - ya) * (sx - xa) / (xb - xa)
        # a beam meets the stem at its far end, the next ones stack towards the head (within 3 spaces)
        if (up and far - 0.8 * th <= y <= far + 3 * sp) or (not up and far - 3 * sp <= y <= far + 0.8 * th):
            on.append(bi)
    fl = [FLAGS[g[0]] for g in flags if abs(g[1] - sx) < 0.5 * sp and abs(g[2] - far) < 1.5 * sp]
    if on and fl:
        return None
    if len(fl) > 1:
        return None
    n = len(on) or (fl[0] if fl else 0)
    return F(1, 2 ** n), cand[0], tuple(on)


class PrintReader:
    """The edition's systems of one étude, with per bar and staff the heads (pitch, kind, grace, x, y, dots, value,
    beams) and the rests (x, value, dots) and the printed "3"s."""

    def __init__(self, doc, gidmap):
        self.doc, self.gidmap, self.cache = doc, gidmap, {}

    def page(self, pno):
        if pno not in self.cache:
            p = self.doc[pno - 1]
            _, vl = pdfvec.lines(p)
            self.cache[pno] = dict(page=p, gl=pdfvec.glyphs(p, self.gidmap), vl=vl, staves=pdfvec.staves(p),
                                   systems=pdfvec.systems(p), beams=beams_of(p), ol=pdfvec.dashed_lines(p),
                                   curves=pdfvec.curves(p))
        return self.cache[pno]

    def system(self, pno, sidx):
        pd = self.page(pno)
        sysd = pd['systems'][sidx]
        r = pdfvec.read_system(pd['page'], sysd, pd['gl'], pd['vl'], pd['staves'], olines=pd['ol'])
        sp = r['space']
        stems = stems_of(pd['vl'], sp)
        top, bot = sysd[0]['top'], sysd[-1]['bottom']
        band = [g for g in pd['gl'] if top - 8 * sp <= g[2] <= bot + 8 * sp and r['x0'] - 2 * sp <= g[1] <= r['x1'] + 2 * sp]
        flags = [g for g in band if g[0] in FLAGS]
        dots = [g for g in band if g[0] == pdfvec.DOT]
        mid = (sysd[0]['bottom'] + sysd[1]['top']) / 2

        def staff_of(y):
            return 1 if y < mid else 2
        rests = [(g[1], g[2], REST_VAL[g[0]], staff_of(g[2]), g[3] < 8) for g in band if g[0] in REST_VAL]
        threes = [(g[1], g[2], staff_of(g[2])) for g in band if g[0] == TUPLET3]
        other_tuplets = [g for g in band if g[0] in TUPLET_DIGITS and g[0] != TUPLET3]
        bars = []
        for bi, pb in enumerate(r['bars']):
            lo, hi = r['intervals'][bi]
            bar = dict(heads={}, rests={}, threes={}, odd=bool([g for g in other_tuplets if lo <= g[1] < hi]))
            for k in (1, 2):
                hs = []
                seen = {}
                for h in pb.get(k, []):
                    midi, kind, grace, x, y = h[:5]
                    # dots = the dot columns beside the head (a chord's heads on a line and a space share one dot)
                    nd = columns([dt[1] for dt in dots if 0.5 * sp < dt[1] - x < 4.0 * sp and abs(dt[2] - y) <= 0.8 * sp], 0.3 * sp)
                    v = head_value((x, y), kind, grace, stems, pd['beams'], flags, sp)
                    # two voices sharing one notehead (a unison): two glyphs at one place, two stems, one each
                    if v is None:
                        k_ = (round(x, 1), round(y, 1))
                        seen[k_] = seen.get(k_, 0) + 1
                        v = head_value((x, y), kind, grace, stems, pd['beams'], flags, sp, pick=seen[k_] - 1)
                    hs.append(dict(midi=midi, kind=kind, grace=grace, x=x, y=y, dots=nd,
                                   base=v[0] if v else None, stem=v[1] if v else None, beams=v[2] if v else (),
                                   marked=bool(h[6] or h[7])))
                bar['heads'][k] = hs
                rs = []
                for x, y, val, s, hid in rests:
                    if s == k and lo <= x < hi:
                        nd = columns([dt[1] for dt in dots if 0.3 * sp < dt[1] - x < 3.0 * sp and abs(dt[2] - y) <= 1.5 * sp], 0.3 * sp)
                        rs.append(dict(x=x, y=y, base=val, dots=nd, hidden=hid))
                bar['rests'][k] = sorted(rs, key=lambda r_: r_['x'])
                bar['threes'][k] = [(x, y) for x, y, s in threes if s == k and lo <= x < hi]
            bars.append(bar)
        return dict(bars=bars, space=sp, beams=pd['beams'], curves=pd['curves'])


# ------------------------------------------------------------------------------------------- one étude
def voices_tile(bar, target):
    """Every voice of the bar fills 0..target with no gap or overlap (as check.py rule 1 reads it)."""
    by_voice = defaultdict(list)
    for nt in bar['notes']:
        if nt['grace'] or nt['chord']:
            continue
        by_voice[nt['voice']].append((nt['at'], nt['at'] + nt['dur']))
    for fw in bar['forwards']:
        by_voice[fw['voice'] or '?'].append((fw['at'], fw['at'] + fw['dur']))
    bad = []
    for v, evs in by_voice.items():
        evs.sort()
        t = F(0)
        ok = True
        for a, e in evs:
            if a != t:
                ok = False
                break
            t = e
        if not ok or t != target:
            bad.append(v)
    return bad


def plan_bar(bar, pbar, sp, beams):
    """The changes for one OMR bar against its printed bar: ({note element: (base, dots, triplet, implicit)}, log
    rows) or (None, reason)."""
    target = F(4 * bar['state']['time'][0], bar['state']['time'][1])
    bad = voices_tile(bar, target)
    if not bad:
        return None, []
    if pbar['odd']:
        return None, 'a tuplet other than a triplet printed in the bar'
    # pair the OMR notes with the printed heads, staff by staff (as check.py rule 4)
    pair = {}
    insert = {}  # voice -> printed rests to add
    for k in (1, 2):
        on = [n for n in bar['notes'] if n['staff'] == k and not n['rest'] and 'midi' in n]
        ph = pbar['heads'].get(k, [])
        want = Counter((h['midi'], h['kind'], h['grace']) for h in ph)
        got = Counter((n['midi'], 'whole' if n['type'] in ('whole', 'breve') else 'half' if n['type'] == 'half' else 'black', n['grace'])
                      for n in on)
        if want != got:
            return None, f'staff {k}: the notes do not match the printed heads'
        gp, go = defaultdict(list), defaultdict(list)
        for h in ph:
            gp[(h['midi'], h['kind'], h['grace'])].append(h)
        for n in on:
            go[(n['midi'], 'whole' if n['type'] in ('whole', 'breve') else 'half' if n['type'] == 'half' else 'black', n['grace'])].append(n)
        for key, hs in gp.items():
            for h, n in zip(sorted(hs, key=lambda h: h['x']), sorted(go[key], key=lambda n: n['at'])):
                pair[id(n)] = h
        # rests: one to one in time order = page order
        orr = sorted([n for n in bar['notes'] if n['staff'] == k and n['rest']], key=lambda n: n['at'])
        pr = pbar['rests'].get(k, [])
        if len(orr) == len(pr):
            for n, r_ in zip(orr, pr):
                pair[id(n)] = r_
        elif not orr:
            # printed rests the OMR result dropped: only on a staff that holds one voice of the bar (that voice on no
            # other staff, no <forward>): its printed heads and rests in page order are the voice's rhythm
            vs = {n['voice'] for n in bar['notes'] if n['staff'] == k and not n['grace']}
            v = next(iter(vs)) if len(vs) == 1 else None
            if v is None or any(n['voice'] == v and n['staff'] != k for n in bar['notes']) or \
                    any((fw['voice'] or '?') == v for fw in bar['forwards']):
                return None, f'staff {k}: {len(orr)} rests in the OMR result, {len(pr)} printed, more than one voice'
            insert[v] = pr
        elif pr or any(n['voice'] in bad for n in orr):
            return None, f'staff {k}: {len(orr)} rests in the OMR result, {len(pr)} printed'
    # the printed "3"s: over a beam (the beam nearest the digit and spanning it)
    three_beams = set()
    for k in (1, 2):
        for tx, ty in pbar['threes'].get(k, []):
            near = [bi for bi, (xa, xb, ya, yb, th) in enumerate(beams) if xa - 0.5 * sp <= tx <= xb + 0.5 * sp
                    and abs((ya + (yb - ya) * (tx - xa) / (xb - xa)) - ty) < 3.5 * sp]
            if len(near) == 0:
                return None, 'a printed 3 without a beam (a bracket triplet: not read)'
            three_beams.add(min(near, key=lambda bi: abs((beams[bi][2] + beams[bi][3]) / 2 - ty)))
    changes, log, added = {}, [], []
    if any(v not in bad for v in insert):
        return None, 'printed rests missing from a voice that fills the bar'
    for v in bad:
        evs, els = [], []
        for n in sorted([n for n in bar['notes'] if n['voice'] == v and not n['grace'] and not n['chord']], key=lambda n: n['at']):
            p = pair.get(id(n))
            omr = (n['_base'], n['dots'], n['tuplet'])
            if p is None:
                return None, f'voice {v}: a note or rest without its printed glyph'
            if n['tuplet'] and n['tm'] != (3, 2):
                return None, f'voice {v}: an OMR tuplet other than a triplet'
            members = [n] + [m for m in bar['notes'] if m['chord'] and m['at'] == n['at'] and m['voice'] == v and m['staff'] == n['staff']
                             and not m['grace']]
            vals = {(pair[id(m)]['base'], pair[id(m)]['dots']) for m in members if id(m) in pair}
            if len(vals) != 1 or len(members) != sum(1 for m in members if id(m) in pair):
                return None, f'voice {v}: a chord whose heads read different values'
            if p['dots'] > 1:
                return None, f'voice {v}: a double dot (not repaired)'
            prim = p.get('beams') or ()
            evs.append(dict(kind='rest' if n['rest'] else 'note', base=p['base'], dots=p['dots'], omr=omr,
                            group=min(prim) if prim and not n['rest'] else None,
                            three=bool(prim) and min(prim) in three_beams))
            els.append(members)
        for fw in bar['forwards']:
            if (fw['voice'] or '?') == v:
                evs.append(dict(kind='forward', dur=fw['dur'], at=fw['at']))
                els.append(None)
        # forwards sit in time order with the notes
        order = sorted(range(len(evs)), key=lambda i: (els[i][0]['at'] if els[i] else evs[i]['at']))
        evs, els = [evs[i] for i in order], [els[i] for i in order]
        if v in insert:
            # the voice's chords stand left to right in time order, each printed rest between two of them
            xs = [min(pair[id(m)]['x'] for m in members) for members in els]
            if any(b - a < 0.5 * sp for a, b in zip(xs, xs[1:])):
                return None, f'voice {v}: the notes do not stand in time order on the page'
            for r_ in insert[v]:
                if any(abs(r_['x'] - x) < 0.8 * sp for x in xs):
                    return None, f'voice {v}: a printed rest under a note (another voice)'
            seq = [(x, 0, i) for i, x in enumerate(xs)] + [(r_['x'], 1, j) for j, r_ in enumerate(insert[v])]
            seq.sort()
            evs2, els2 = [], []
            for x, is_rest, i in seq:
                if is_rest:
                    r_ = insert[v][i]
                    evs2.append(dict(kind='rest', base=r_['base'], dots=r_['dots'], omr=None, group=None, three=False))
                    els2.append(('add', r_))
                else:
                    evs2.append(evs[i])
                    els2.append(els[i])
            evs, els = evs2, els2
        # a beam group: the same primary beam (lowest id among a stem's beams stands for the group)
        new, cls = decide(evs, target, bar['state']['time'])
        if new is None:
            return None, f'voice {v}: {cls}'
        if not cls:
            return None, f'voice {v}: the printed values equal the OMR ones and still do not fill the bar'
        implicit = 'triplet-beam' in cls
        for i, (e, members, nv) in enumerate(zip(evs, els, new)):
            if isinstance(members, tuple):  # a printed rest to add: before the voice's next note, else after its last
                nxt = next((m for m in els[i + 1:] if isinstance(m, list)), None)
                last = [m for m in els if isinstance(m, list)][-1]
                staff = last[0]['staff']
                added.append(dict(voice=v, staff=staff, value=nv, before=nxt[0]['el'] if nxt else None,
                                  after=None if nxt else last[-1]['el']))
                log.append(dict(staff=staff, voice=v, at=str(sum((value_of(dict(base=x[0], dots=x[1]), x[2]) if x else ev['dur'])
                                                                for x, ev in zip(new[:i], evs[:i]))),
                                pitches=['rest'], before='-', after=desc(nv), classes=sorted(set(cls))))
                continue
            if members is None or nv == e['omr']:
                continue
            for m in members:
                changes[id(m)] = (m, nv, implicit)
            log.append(dict(staff=members[0]['staff'], voice=v, at=str(members[0]['at']),
                            pitches=['rest' if m['rest'] else m['midi'] + m['ott'] for m in members],
                            before=desc(e['omr']), after=desc(nv), classes=sorted(set(cls))))
    # rule B holds for the whole staff: every beam of three equal black notes of that value in the bar ends a triplet
    # (else the OMR split the figure into voices that happen to fill the bar: not repaired)
    implied = {(m['staff'], nv[0]) for m, nv, imp in changes.values() if imp and nv[2]}
    if implied:
        stems = defaultdict(set)
        for n in bar['notes']:
            p = pair.get(id(n))
            if p and not n['rest'] and p.get('beams') and p.get('stem'):
                stems[(n['staff'], min(p['beams']))].add(p['stem'])
        for n in bar['notes']:
            p = pair.get(id(n))
            if not p or n['rest'] or n['grace'] or not p.get('beams'):
                continue
            key = (n['staff'], min(p['beams']))
            if len(stems[key]) == 3 and (n['staff'], p['base']) in implied and p['dots'] == 0:
                tri = changes[id(n)][1][2] if id(n) in changes else n['tuplet']
                if not tri:
                    return None, f'staff {n["staff"]}: implied triplets in one voice, the same figure plain in another'
    return (changes, added), log


def desc(v):
    base, dots, tri = v
    return TYPE_OF.get(base, str(base)) + '.' * dots + (' (triplet)' if tri else '')


def omr_base(n):
    return mxl.TYPE_Q.get(n['type'])


def set_value(el, base, dots, tri, implicit, divisions):
    """Rewrite one <note>'s written value and duration (pitch, voice, staff, beams … untouched)."""
    dur = base * (2 - F(1, 2 ** dots)) * (F(2, 3) if tri else 1) * divisions
    assert dur.denominator == 1, dur
    el.find('duration').text = str(int(dur))
    t = el.find('type')
    if t is None:
        t = ET.Element('type')
        el.insert(list(el).index(el.find('voice')) + 1 if el.find('voice') is not None else len(el), t)
    t.text = TYPE_OF[base]
    for d in el.findall('dot'):
        el.remove(d)
    at = list(el).index(t) + 1
    for _ in range(dots):
        el.insert(at, ET.Element('dot'))
    tm = el.find('time-modification')
    if tm is not None and not tri:
        el.remove(tm)
        for nt in el.findall('notations'):
            for tp in nt.findall('tuplet'):
                nt.remove(tp)
            if len(nt) == 0:
                el.remove(nt)
    if tri and tm is None:
        kids = list(el)
        pos = max(kids.index(c) for c in kids if c.tag in ('type', 'dot', 'accidental')) + 1
        tm = ET.Element('time-modification')
        ET.SubElement(tm, 'actual-notes').text = '3'
        ET.SubElement(tm, 'normal-notes').text = '2'
        el.insert(pos, tm)


def pair_heads(bar, pbar):
    """{id(OMR note): printed head} for a bar whose notes match the printed heads staff by staff, else None."""
    pair = {}
    for k in (1, 2):
        on = [n for n in bar['notes'] if n['staff'] == k and not n['rest'] and 'midi' in n]
        kind = lambda n: 'whole' if n['type'] in ('whole', 'breve') else 'half' if n['type'] == 'half' else 'black'
        gp, go = defaultdict(list), defaultdict(list)
        for h in pbar['heads'].get(k, []):
            gp[(h['midi'], h['kind'], h['grace'])].append(h)
        for n in on:
            go[(n['midi'], kind(n), n['grace'])].append(n)
        if {a: len(b) for a, b in gp.items()} != {a: len(b) for a, b in go.items()}:
            return None
        for key, hs in gp.items():
            for h, n in zip(sorted(hs, key=lambda h: h['x']), sorted(go[key], key=lambda n: n['at'])):
                pair[id(n)] = h
    return pair


def untie_plan(ob, ps):
    """Rule 'untie': an OMR tie between two neighbouring notes of one system whose second note carries a printed
    staccato or accent (a tied note is not struck again) and with no tie-like curve between the two heads (check.py's
    own test): a slur read as a tie. → [(note, next note, log row)]."""
    pairs = [pair_heads(b, pb) for b, pb in zip(ob, ps['bars'])]
    sp = ps['space']
    out = []
    for i, b in enumerate(ob):
        for n in b['notes']:
            if not n['tie_start'] or n['grace'] or 'midi' not in n or pairs[i] is None or id(n) not in pairs[i]:
                continue
            end = n['at'] + n['dur']
            j, at = (i, end) if end < b['length'] else (i + 1, F(0))
            if j >= len(ob) or pairs[j] is None:
                continue
            nxt = [m for m in ob[j]['notes'] if m['tie_stop'] and m.get('midi') == n['midi'] and m['staff'] == n['staff']
                   and m['at'] == at and not m['grace'] and id(m) in pairs[j]]
            if len(nxt) != 1:
                continue
            h1, h2 = pairs[i][id(n)], pairs[j][id(nxt[0])]
            if h2['marked'] and not pdfvec.has_tie(ps['curves'], h1['x'], h2['x'], h1['y'], sp):
                out.append((n, nxt[0], dict(bar=b['index'] + 1, staff=n['staff'], voice=n['voice'], at=str(n['at']),
                                            pitches=[n['midi'] + n['ott']], before='tied to the next note',
                                            after='not tied (the next note is staccato / accented; no tie printed)',
                                            classes=['untie'])))
    return out


def drop_tie(el, typ):
    for t in el.findall('tie'):
        if t.get('type') == typ:
            el.remove(t)
    for nt in el.findall('notations'):
        for t in nt.findall('tied'):
            if t.get('type') == typ:
                nt.remove(t)
        if len(nt) == 0:
            el.remove(nt)


def rest_element(a, divisions):
    """A printed rest the OMR result dropped, as a <note><rest/> of its voice and staff."""
    base, dots, tri = a['value']
    assert not tri
    el = ET.Element('note')
    ET.SubElement(el, 'rest')
    ET.SubElement(el, 'duration').text = str(int(base * (2 - F(1, 2 ** dots)) * divisions))
    ET.SubElement(el, 'voice').text = a['voice']
    ET.SubElement(el, 'type').text = TYPE_OF[base]
    for _ in range(dots):
        ET.SubElement(el, 'dot')
    ET.SubElement(el, 'staff').text = str(a['staff'])
    return el


def mark_tuplets(groups):
    """Tuplet start / stop marks on each new triplet (bracket and number hidden when the print shows none)."""
    for els, implicit in groups:
        for el, typ in ((els[0], 'start'), (els[-1], 'stop')):
            nt = el.find('notations')
            if nt is None:
                nt = ET.SubElement(el, 'notations')
            attrs = dict(type=typ, number='1')
            if typ == 'start':
                attrs['bracket'] = 'no'
                if implicit:
                    attrs['show-number'] = 'none'
            ET.SubElement(nt, 'tuplet', attrs)


def scale_divisions(root, k):
    for el in root.iter():
        if el.tag in ('note', 'backup', 'forward'):
            d = el.find('duration')
            if d is not None:
                d.text = str(int(d.text) * k)
        elif el.tag == 'divisions':
            el.text = str(int(el.text) * k)
        elif el.tag == 'offset' and el.text:
            el.text = str(int(el.text) * k)


def one_divisions(root):
    """A part that changes <divisions> on the way gets one value for the whole part (the least common multiple; every
    duration and offset rescaled), so a value written in one bar means the same everywhere. False when it cannot."""
    vals = {int(d.text) for d in root.iter('divisions')}
    if len(vals) <= 1:
        return True
    if any(el.get('divisions') for el in root.iter('sound')):
        return False
    L = 1
    for v in vals:
        L = L * v // math.gcd(L, v)
    for part in root.findall('part'):
        d = None
        for m in part.findall('measure'):
            for el in m:
                if el.tag == 'attributes' and el.find('divisions') is not None:
                    d = int(el.find('divisions').text)
                    el.find('divisions').text = str(L)
                if d is None:
                    continue
                for sub in ([el.find('duration')] if el.tag in ('note', 'backup', 'forward') else []) + \
                        (list(el.iter('offset')) if el.tag == 'direction' else []):
                    if sub is not None and sub.text:
                        sub.text = str(int(sub.text) * (L // d))
    return True


def repair_file(data, systems, reader):
    """→ (new bytes or None, log rows, skipped [(bar, reason)])."""
    data, _ = mxl.fix_divisions(data)
    root0 = ET.fromstring(data)
    if not one_divisions(root0):
        return None, [], [(0, 'divisions change inside the part with <sound divisions>')]
    root, parts = mxl.parse(ET.tostring(root0, encoding='utf-8', xml_declaration=True))
    if len(parts) != 1:
        return None, [], [(0, 'not one part')]
    bars = parts[0]
    divs = {b['state']['divisions'] for b in bars}
    if len(divs) != 1:
        return None, [], [(0, 'more than one divisions value')]
    for b in bars:
        for n in b['notes']:
            n['_base'] = omr_base(n)
    # written pitch (Audiveris' own octave shifts undone, as check.py does before comparing with the print)
    mxl.note_shifts(bars, mxl.shift_spans(bars, unclosed='none'))
    for b in bars:
        for n in b['notes']:
            if 'midi' in n and n['ott']:
                n['midi'] -= n['ott']
    starts = [0] + [i for i, b in enumerate(bars) if (b['new_system'] or b['new_page']) and i > 0]
    if len(starts) != len(systems):
        return None, [], [(0, 'system count differs from the print')]
    bounds = starts + [len(bars)]
    plans, log, skipped, unties = [], [], [], []
    for si, (pno, sidx) in enumerate(systems):
        ps = reader.system(pno, sidx)
        ob = bars[bounds[si]:bounds[si + 1]]
        if len(ps['bars']) == len(ob):
            for t in untie_plan(ob, ps):
                unties.append(t)
                log.append(t[2])
        if len(ps['bars']) != len(ob):
            for b in ob:
                if voices_tile(b, F(4 * b['state']['time'][0], b['state']['time'][1])):
                    skipped.append((b['index'] + 1, 'bar count of the system differs from the print'))
            continue
        for b, pb in zip(ob, ps['bars']):
            plan, rows = plan_bar(b, pb, ps['space'], ps['beams'])
            if plan is None:
                if rows:
                    skipped.append((b['index'] + 1, rows))
                continue
            if plan[0] or plan[1]:
                plans.append((b, plan))
                for r_ in rows:
                    r_['bar'] = b['index'] + 1
                log.extend(rows)
    if not plans and not unties:
        return None, [], skipped
    # the divisions scale the new values need
    d0 = divs.pop()
    need = 1
    for _, (ch, added) in plans:
        for base, dots, tri in [nv for _, nv, _ in ch.values()] + [a['value'] for a in added]:
            q = base * (2 - F(1, 2 ** dots)) * (F(2, 3) if tri else 1) * d0
            need = need * q.denominator // math.gcd(need, q.denominator)
    if need > 1:
        scale_divisions(root, need)
    divisions = d0 * need
    measures = root.find('part').findall('measure')
    for b, (ch, added) in plans:
        old = {}
        for _, (m, nv, implicit) in ch.items():
            old[id(m['el'])] = int(m['el'].find('duration').text)
            set_value(m['el'], *nv, implicit, divisions)
        meas = measures[b['index']]
        for a in added:
            el = rest_element(a, divisions)
            kids = list(meas)
            meas.insert(kids.index(a['before']) if a['before'] is not None else kids.index(a['after']) + 1, el)
            old[id(el)] = 0
        # the <backup>s after a changed note go back by the change too
        delta = 0
        for el in meas:
            if el.tag == 'note' and id(el) in old and el.find('chord') is None and el.find('grace') is None:
                delta += int(el.find('duration').text) - old[id(el)]
            elif el.tag == 'backup':
                d = el.find('duration')
                d.text = str(int(d.text) + delta)
                delta = 0
        # tuplet marks: consecutive new triplet notes of a voice, three at a time
        seq = defaultdict(list)
        for _, (m, nv, implicit) in ch.items():
            if nv[2] and not m['tuplet'] and not m['chord']:
                seq[(m['staff'], m['voice'])].append((m['at'], m['el'], implicit))
        groups = []
        for key, lst in seq.items():
            lst.sort(key=lambda t: t[0])
            for i in range(0, len(lst) - len(lst) % 3, 3):
                groups.append(([t[1] for t in lst[i:i + 3]], lst[i][2]))
        mark_tuplets(groups)
    for n1, n2, _ in unties:
        drop_tie(n1['el'], 'start')
        drop_tie(n2['el'], 'stop')
    out = ET.tostring(root, encoding='utf-8', xml_declaration=True)
    # re-read: every repaired bar fills its time signature in every voice, and no other bar changed its notes
    _, parts2 = mxl.parse(out)
    bars2 = parts2[0]
    repaired = {b['index']: len(p[1]) for b, p in plans}
    for b1, b2 in zip(bars, bars2):
        t = F(4 * b2['state']['time'][0], b2['state']['time'][1])
        sig1 = [(n['midi'] + n['ott'], n['staff'], n['voice'], n['grace'], n['chord']) for n in b1['notes'] if 'midi' in n]
        sig2 = [(n['midi'], n['staff'], n['voice'], n['grace'], n['chord']) for n in b2['notes'] if 'midi' in n]
        r1, r2 = sum(1 for n in b1['notes'] if n['rest']), sum(1 for n in b2['notes'] if n['rest'])
        if sig1 != sig2 or r2 != r1 + repaired.get(b1['index'], 0):
            raise AssertionError(f'bar {b1["index"] + 1}: notes changed by the repair')
        if b1['index'] in repaired:
            if voices_tile(b2, t):
                raise AssertionError(f'bar {b1["index"] + 1}: still does not fill the bar after the repair')
        elif [(n['at'], n['dur']) for n in b1['notes']] != [(n['at'], n['dur']) for n in b2['notes']]:
            raise AssertionError(f'bar {b1["index"] + 1}: changed without a repair')
    return out, log, skipped


def to_mxl(xml_bytes, name):
    buf = io.BytesIO()
    with zipfile.ZipFile(buf, 'w', zipfile.ZIP_DEFLATED) as z:
        # a fixed timestamp: the same repair gives the same bytes
        stamp = (1980, 1, 1, 0, 0, 0)
        z.writestr(zipfile.ZipInfo('META-INF/container.xml', stamp), '<?xml version="1.0" encoding="UTF-8"?>\n<container><rootfiles>'
                   '<rootfile full-path="' + name + '"/></rootfiles></container>\n', zipfile.ZIP_DEFLATED)
        z.writestr(zipfile.ZipInfo(name, stamp), xml_bytes, zipfile.ZIP_DEFLATED)
    return buf.getvalue()


def main(argv):
    from manifest_omr import ROWS
    SET, PDF, CROPS, OMR, OUT, LOG = argv[1:7]
    ONLY = argv[7] if len(argv) > 7 else None
    os.makedirs(OUT, exist_ok=True)
    systems = json.load(open(os.path.join(CROPS, '_systems.json')))
    reader = PrintReader(pdfvec.open_pdf(PDF), pdfvec.GID_MAPS.get(SET))
    report = {}
    for row in ROWS:
        eid = row['id']
        if row['set'] != SET or (ONLY and ONLY != eid):
            continue
        src = os.path.join(OMR, f'{eid}.mxl')
        if not os.path.exists(src) or eid not in systems:
            continue
        dst = os.path.join(OUT, f'{eid}.mxl')
        try:
            out, log, skipped = repair_file(mxl.load_xml(src), systems[eid], reader)
        except Exception as e:  # a reader limit or a failed self-check: the OMR file goes on unrepaired
            out, log, skipped = None, [], [(0, f'{type(e).__name__}: {e}')]
        if out is None:
            shutil.copyfile(src, dst)
        else:
            open(dst, 'wb').write(to_mxl(out, f'{eid}.xml'))
        if log or skipped:
            report[eid] = dict(repairs=log, notRepaired=[dict(bar=b, why=w) for b, w in skipped])
        print(eid, f'{len(log)} repairs' if out is not None else 'unchanged', f'({len(skipped)} bars not repaired)' if skipped else '')
    json.dump(report, open(LOG, 'w', encoding='utf-8', newline='\n'), ensure_ascii=False, indent=1)


if __name__ == '__main__':
    sys.stdout.reconfigure(encoding='utf-8')
    main(sys.argv)
