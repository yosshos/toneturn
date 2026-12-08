"""The OMR + second-source route for the four-part chorales (owner 2026-12-07): the notes come from optical music
recognition of a pre-1930 scan; an independent second encoding is compared with them note by note, and only the spots
where the two disagree are checked by eye against the scan. The second source is never shipped: it only points at the
spots to check. Each checked spot's verdict is written down (what the scan shows), and the shipped MusicXML is written
here from the OMR notes with those verdicts applied.

Steps (files are untrusted data, kept under .claude/downloads/, never in the repo; run Python with -I):
  1. python -I scripts/omr/chorale.py compare <omr.musicxml> <second.tsv> <out.json>
       OMR notes vs the second source (DCML notes TSV, CC0, provenance unclear: comparison only), bar by bar and staff
       by staff: every written note is (bar, staff, onset in the bar, pitch, value). Writes the disagreements
       (missing / extra / pitch / value) as a list of spots, each with what the OMR says and what the second source says.
  2. a human looks at each spot on the scan and writes the verdict into <verdicts.json>:
       {"spots": [{"bar": 3, "staff": 1, "at": "1", "scan": [[midi, "step", alter, octave, "dur", voice], ...]}, ...]}
       (the notes the scan prints at that bar / staff / onset; an empty list = the scan prints nothing there).
  3. python -I scripts/omr/chorale.py write <omr.musicxml> <verdicts.json> <meta.json> <out.musicxml>
       the OMR notes with every verdict applied, written as a two-staff piano score (soprano + alto on the upper staff,
       tenor + bass on the lower, voices by pitch order), then compared once more with the second source: the only
       differences left must be spots whose verdict sided with the scan against the second source.
The number of spots checked by hand goes into the library record (verification.spotsChecked).

The chorales' OMR was done here by hand-reading being the fallback: when no OMR engine is installed (Audiveris needs
Java; oemer needs model downloads), step 1 takes a reading made from the scan instead (see the record's method)."""
import json
import os
import sys
from collections import defaultdict
from fractions import Fraction as F

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
sys.stdout.reconfigure(encoding='utf-8')
import mxl

STEPS = 'CDEFGAB'
STEP_SEMI = {'C': 0, 'D': 2, 'E': 4, 'F': 5, 'G': 7, 'A': 9, 'B': 11}


def omr_notes(path):
    """Written notes of a MusicXML file: (bar index, staff, onset in bar, midi, value, step, alter, octave)."""
    _, parts = mxl.parse(mxl.fix_divisions(mxl.load_xml(path))[0])
    out = []
    bars = parts[0]
    for b in bars:
        for n in b['notes']:
            if n['rest'] or n['grace'] or 'midi' not in n:
                continue
            out.append(dict(bar=b['index'], staff=n['staff'], at=n['at'], midi=n['midi'], dur=n['dur'], step=n['step'],
                            alter=n['alter'], octave=n['octave'], tie_start=n['tie_start'], tie_stop=n['tie_stop'],
                            fermata=n['el'].find('notations/fermata') is not None))
    return out, bars


def dcml_notes(path):
    """DCML notes TSV (one row per written note): bar = mc - 1 (measure count, the pickup bar included)."""
    rows = open(path, encoding='utf-8').read().splitlines()
    head = rows[0].split('\t')
    ix = {k: i for i, k in enumerate(head)}
    out = []
    for r in rows[1:]:
        c = r.split('\t')
        name = c[ix['name']]
        step = name[0]
        acc = name[1:].rstrip('-0123456789')
        alter = acc.count('#') - acc.count('b')
        out.append(dict(bar=int(c[ix['mc']]) - 1, staff=int(c[ix['staff']]), at=F(c[ix['mc_onset']]) * 4, midi=int(c[ix['midi']]),
                        dur=F(c[ix['duration']]) * 4, step=step, alter=alter, octave=int(c[ix['octave']]), voice=int(c[ix['voice']])))
    return out


def key(n):
    return (n['bar'], n['staff'], n['at'])


def compare(a, b):
    """Spots where reading a and reading b disagree: per (bar, staff, onset) the sets of (midi, value)."""
    ga, gb = defaultdict(list), defaultdict(list)
    for n in a:
        ga[key(n)].append(n)
    for n in b:
        gb[key(n)].append(n)
    spots = []
    same = 0
    for k in sorted(set(ga) | set(gb)):
        sa = sorted((n['midi'], n['dur']) for n in ga.get(k, []))
        sb = sorted((n['midi'], n['dur']) for n in gb.get(k, []))
        if sa == sb:
            same += len(sa)
            continue
        spots.append(dict(bar=k[0], staff=k[1], at=str(k[2]), omr=[[m, str(d)] for m, d in sa], second=[[m, str(d)] for m, d in sb]))
    return same, spots


def apply_verdicts(notes, verdicts):
    out = [n for n in notes]
    for v in verdicts:
        k = (v['bar'], v['staff'], F(v['at']))
        out = [n for n in out if key(n) != k]
        for midi, step, alter, octave, dur, voice in v['scan']:
            assert 12 * (octave + 1) + STEP_SEMI[step] + alter == midi, f'spelling and pitch disagree at {k}: {step}{alter}{octave} vs {midi}'
            out.append(dict(bar=k[0], staff=k[1], at=k[2], midi=midi, dur=F(dur), step=step, alter=alter, octave=octave, voice=voice,
                            tie_start=False, tie_stop=False, fermata=False))
    return out


TYPES = [(F(4), 'whole', 0), (F(3), 'half', 1), (F(2), 'half', 0), (F(3, 2), 'quarter', 1), (F(1), 'quarter', 0),
         (F(3, 4), 'eighth', 1), (F(1, 2), 'eighth', 0), (F(3, 8), '16th', 1), (F(1, 4), '16th', 0), (F(1, 8), '32nd', 0)]


def split_value(d):
    """A length as written values (largest first)."""
    out = []
    while d > 0:
        for v, t, dots in TYPES:
            if v <= d:
                out.append((v, t, dots))
                d -= v
                break
        else:
            raise ValueError(f'length {d} has no written value')
    return out


def assign_voices(notes):
    """Upper staff: soprano (1) and alto (2); lower: tenor (3) and bass (4). A note sounding with another note of its
    staff takes the upper or lower voice by pitch; a lone note keeps the voice given by the reading (verdict) or,
    without one, the voice of the nearest earlier note of its staff at that pitch side."""
    by = defaultdict(list)
    for n in notes:
        by[(n['bar'], n['staff'])].append(n)
    for (bar, staff), ns in by.items():
        hi_v, lo_v = (1, 2) if staff == 1 else (3, 4)
        times = sorted({n['at'] for n in ns})
        for t in times:
            here = sorted([n for n in ns if n['at'] == t], key=lambda n: -n['midi'])
            if len(here) >= 2:
                here[0]['voice'] = hi_v
                for n in here[1:]:
                    n['voice'] = lo_v
            elif not n_has_voice(here[0], hi_v, lo_v):
                # a lone note: the voice whose previous note is still sounding is busy; take the other one
                busy = {m['voice'] for m in ns if m is not here[0] and m.get('voice') in (hi_v, lo_v) and m['at'] < t < m['at'] + m['dur']}
                here[0]['voice'] = lo_v if hi_v in busy else hi_v
    return notes


def n_has_voice(n, hi_v, lo_v):
    return n.get('voice') in (hi_v, lo_v)


def write_xml(notes, bars_meta, title, composer, fifths, beats, beat_type, pickup):
    """A two-staff MusicXML score of the notes (each voice filled with rests; ties kept)."""
    div = 24
    bar_len = F(beats * 4, beat_type)
    nb = max(n['bar'] for n in notes) + 1
    xml = ['<?xml version="1.0" encoding="UTF-8"?>',
           '<score-partwise version="3.1">',
           f'<work><work-title>{esc(title)}</work-title></work>',
           f'<identification><creator type="composer">{esc(composer)}</creator></identification>',
           '<part-list><score-part id="P1"><part-name>Piano</part-name></score-part></part-list>', '<part id="P1">']
    for b in range(nb):
        length = pickup if (b == 0 and pickup) else bars_meta.get(b, bar_len)
        attrs = ''
        if b == 0:
            attrs = (f'<attributes><divisions>{div}</divisions><key><fifths>{fifths}</fifths></key><time><beats>{beats}</beats>'
                     f'<beat-type>{beat_type}</beat-type></time><staves>2</staves><clef number="1"><sign>G</sign><line>2</line></clef>'
                     '<clef number="2"><sign>F</sign><line>4</line></clef></attributes>')
        xml.append(f'<measure number="{b if pickup else b + 1}"{" implicit=\"yes\"" if length < bar_len else ""}>{attrs}')
        first = True
        for voice in (1, 2, 3, 4):
            staff = 1 if voice <= 2 else 2
            ns = sorted([n for n in notes if n['bar'] == b and n['voice'] == voice], key=lambda n: (n['at'], -n['midi']))
            if not first:
                xml.append(f'<backup><duration>{int(length * div)}</duration></backup>')
            first = False
            pos = F(0)
            groups = defaultdict(list)
            for n in ns:
                groups[n['at']].append(n)
            for at in sorted(groups):
                if at > pos:
                    xml += rest_xml(at - pos, voice, staff, div)
                    pos = at
                g = groups[at]
                d = g[0]['dur']
                assert all(x['dur'] == d for x in g), f'bar {b} voice {voice}: a chord with two lengths'
                pieces = split_value(d)
                for pi, (v, t, dots) in enumerate(pieces):
                    for ci, n in enumerate(g):
                        tie = []
                        if n.get('tie_stop') and pi == 0:
                            tie.append('stop')
                        if pi > 0:
                            tie.append('stop')
                        if pi < len(pieces) - 1 or (n.get('tie_start') and pi == len(pieces) - 1):
                            tie.append('start')
                        xml.append(note_xml(n, v, t, dots, voice, n.get('rh', staff), div, ci > 0, tie, n.get('fermata') and pi == len(pieces) - 1))
                pos = at + d
            if pos < length:
                xml += rest_xml(length - pos, voice, staff, div)
            assert pos <= length, f'bar {b} voice {voice} overfills the bar'
        if b == nb - 1:
            xml.append('<barline location="right"><bar-style>light-heavy</bar-style></barline>')
        xml.append('</measure>')
    xml += ['</part>', '</score-partwise>']
    return '\n'.join(xml) + '\n'


def esc(s):
    return s.replace('&', '&amp;').replace('<', '&lt;').replace('>', '&gt;')


def rest_xml(d, voice, staff, div):
    return [f'<note><rest/><duration>{int(v * div)}</duration><voice>{voice}</voice><type>{t}</type>{"<dot/>" * dots}<staff>{staff}</staff></note>'
            for v, t, dots in split_value(d)]


def note_xml(n, v, t, dots, voice, staff, div, chord, tie, fermata):
    alter = f'<alter>{n["alter"]}</alter>' if n['alter'] else ''
    ties = ''.join(f'<tie type="{x}"/>' for x in tie)
    nots = ''.join(f'<tied type="{x}"/>' for x in tie) + ('<fermata type="upright"/>' if fermata else '')
    stem = 'up' if voice in (1, 3) else 'down'
    return (f'<note>{"<chord/>" if chord else ""}<pitch><step>{n["step"]}</step>{alter}<octave>{n["octave"]}</octave></pitch>'
            f'<duration>{int(v * div)}</duration>{ties}<voice>{voice}</voice><type>{t}</type>{"<dot/>" * dots}<stem>{stem}</stem>'
            f'<staff>{staff}</staff>{f"<notations>{nots}</notations>" if nots else ""}</note>')



# ---- the fallback route (2026-12-08): the OMR engine (Audiveris 5.11) reads these small two-staff chorale prints too
# poorly for the second source to point only at real questions (rhythm misreads in about half the bars), so the notes
# come from the second source (DCML, CC0) and are marked "unverified-edition". The OMR reading still serves to find the
# spots where DCML is known to be weak (accidentals: DCML's own warning): every place where the two readings differ by a
# semitone at the same bar / staff / onset is looked at on the Breitkopf scan, and the verdict is written down
# (<verdicts.json>: {"fifths": n, "spots": [{bar, staff, at, secondMidi, scan: "second" | [step, alter, octave]}],
#  "repeats": [[bar, "forward" | "backward"]], "fermatas": [[bar, at, voice]]}); repeat signs and fermatas as the
# scan prints them.

def omr_all(paths):
    """Audiveris may split one chorale into movements (R002.mvt1.mxl, R002.mvt2.mxl): read them as one."""
    notes, bars, off = [], [], 0
    for p in paths:
        ns, bs = omr_notes(p)
        for n in ns:
            n['bar'] += off
        notes += ns
        bars += bs
        off += len(bs)
    return notes, bars


def name_of(step, alter, octave):
    return f"{step}{'#' * alter if alter > 0 else 'b' * -alter}{octave}"


def align_bars(o, d):
    """OMR bar -> second-source bar: Audiveris sometimes merges or splits a bar (a repeat sign inside a bar, a lost
    system), so the bars are aligned by their pitches (sequence alignment, score = shared pitches)."""
    from collections import Counter
    co, cd = defaultdict(Counter), defaultdict(Counter)
    for n in o:
        co[n['bar']][n['midi']] += 1
    for n in d:
        cd[n['bar']][n['midi']] += 1
    A, B = max(co) + 1, max(cd) + 1
    sc = [[sum((co[i] & cd[j]).values()) for j in range(B)] for i in range(A)]
    best = [[0] * (B + 1) for _ in range(A + 1)]
    for i in range(A - 1, -1, -1):
        for j in range(B - 1, -1, -1):
            best[i][j] = max(sc[i][j] + best[i + 1][j + 1], best[i + 1][j], best[i][j + 1])
    m, i, j = {}, 0, 0
    while i < A and j < B:
        if best[i][j] == sc[i][j] + best[i + 1][j + 1] and sc[i][j] > 0:
            m[i] = j
            i, j = i + 1, j + 1
        elif best[i][j] == best[i + 1][j]:
            i += 1
        else:
            j += 1
    return m


def semitone_spots(o, d):
    m = align_bars(o, d)
    o = [dict(n, bar=m[n['bar']]) for n in o if n['bar'] in m]
    go, gd = defaultdict(list), defaultdict(list)
    for n in o:
        go[(n['bar'], n['staff'], n['at'])].append(n)
    for n in d:
        gd[(n['bar'], n['staff'], n['at'])].append(n)
    out = []
    for k in sorted(gd):
        if k not in go:
            continue
        om = {n['midi'] for n in go[k]}
        dm = {n['midi'] for n in gd[k]}
        for n in gd[k]:
            m = n['midi']
            if m in om:
                continue
            alt = [x for x in go[k] if x['midi'] in (m - 1, m + 1) and x['midi'] not in dm]
            if alt:
                out.append(dict(bar=k[0], staff=k[1], at=str(k[2]), secondMidi=m, second=name_of(n['step'], n['alter'], n['octave']),
                                omr=[name_of(x['step'], x['alter'], x['octave']) for x in alt]))
    return out


def dcml_full(path):
    """The DCML notes with voice (1-4: soprano, alto, tenor, bass) and ties."""
    rows = open(path, encoding='utf-8').read().splitlines()
    ix = {k: i for i, k in enumerate(rows[0].split('\t'))}
    notes, ts = [], {}
    for r in rows[1:]:
        c = r.split('\t')
        name = c[ix['name']]
        acc = name[1:].rstrip('-0123456789')
        tied = c[ix['tied']].strip()
        bar = int(c[ix['mc']]) - 1
        ts[bar] = c[ix['timesig']]
        notes.append(dict(bar=bar, staff=int(c[ix['staff']]), at=F(c[ix['mc_onset']]) * 4, midi=int(c[ix['midi']]),
                          dur=F(c[ix['duration']]) * 4, step=name[0], alter=acc.count('#') - acc.count('b'), octave=int(c[ix['octave']]),
                          voice=(int(c[ix['staff']]) - 1) * 2 + int(c[ix['voice']]),
                          tie_start=tied in ('1', '0'), tie_stop=tied in ('-1', '0'), fermata=False))
    return notes, ts


def apply_edition(notes, ops):
    """Where the edition-check scan prints something else than the DCML file, the scan is followed (owner 2026-12-08):
    ops from chorale_verdicts.json "edition", each naming a DCML note by bar (DCML mc), onset (quarters) and voice
    (1-4): octave (+/-12, "to" = the scan's MIDI number), untie (the scan strikes the key again: the tie to the next
    note goes), split (the scan strikes the key again inside the note, at "at2"), retime (onset / length as printed)."""
    def find(op):
        hit = [n for n in notes if n['bar'] == op['bar'] - 1 and n['at'] == F(op['at']) and n['voice'] == op['voice']]
        assert len(hit) == 1, f'edition op {op}: {len(hit)} notes'
        return hit[0]
    for op in ops:
        n = find(op)
        if op['op'] == 'octave':
            assert n['midi'] == op['from'], f'edition op {op}: the note is {n["midi"]}'
            n['octave'] += (op['to'] - n['midi']) // 12
            n['midi'] = op['to']
        elif op['op'] == 'untie':
            assert n['tie_start'], f'edition op {op}: not tied'
            nxt = [m for m in notes if m['voice'] == n['voice'] and m['midi'] == n['midi'] and m['tie_stop'] and
                   ((m['bar'] == n['bar'] and m['at'] == n['at'] + n['dur']) or (m['bar'] == n['bar'] + 1 and m['at'] == 0))]
            assert len(nxt) == 1, f'edition op {op}: no tied note after it'
            n['tie_start'] = False
            nxt[0]['tie_stop'] = False
        elif op['op'] == 'split':
            at2 = F(op['at2'])
            assert n['at'] < at2 < n['at'] + n['dur'] and not n['tie_start'], f'edition op {op}: cannot split'
            m = dict(n, at=at2, dur=n['at'] + n['dur'] - at2, tie_stop=False, fermata=False)
            n['dur'] = at2 - n['at']
            notes.append(m)
        elif op['op'] == 'retime':
            n['at'] = F(op.get('newAt', op['at']))
            n['dur'] = F(op['dur'])
        else:
            raise ValueError(f'edition op {op}')
    notes.sort(key=lambda n: (n['bar'], n['at'], n['voice']))


def write_second(dcml_tsv, verdicts, title, composer, out_xml, out_expected):
    """MusicXML from the DCML notes with the scan verdicts applied, the repeat signs and fermatas the scan prints, and
    the playing-order notes (ties merged, repeats unrolled) for scripts/mutopia/verify.ts."""
    notes, ts = dcml_full(dcml_tsv)
    apply_edition(notes, verdicts.get('edition', []))
    checked = 0
    for v in verdicts.get('spots', []):
        k = (v['bar'], v['staff'], F(v['at']))
        hit = [n for n in notes if (n['bar'], n['staff'], n['at']) == k and n['midi'] == v['secondMidi']]
        assert hit, f'verdict at {k} {v["secondMidi"]}: no note'
        checked += 1
        if v['scan'] == 'second':
            continue
        step, alter, octave = v['scan']
        midi = 12 * (octave + 1) + STEP_SEMI[step] + alter
        # a tied continuation carries the same correction
        for n in notes:
            if any(n is h for h in hit) or (n['midi'] == hit[0]['midi'] and n['staff'] == hit[0]['staff'] and n['tie_stop'] and
                               ((n['bar'] == k[0] and n['at'] == k[2] + hit[0]['dur']) or (n['bar'] == k[0] + 1 and n['at'] == 0))):
                n.update(step=step, alter=alter, octave=octave, midi=midi)
    beats, beat_type = map(int, ts[0].split('/'))
    bar_len = F(beats * 4, beat_type)
    nb = max(n['bar'] for n in notes) + 1
    lengths = {}
    for b in range(nb):
        end = max((n['at'] + n['dur'] for n in notes if n['bar'] == b), default=bar_len)
        lengths[b] = bar_len if end > bar_len - F(1, 64) else end
    # a tie inside one bar whose two notes make one written value (half + quarter = dotted half) is written as that one
    # note: the same sound, and the app's tie reading cannot pair a tie across a unison of another voice (R 2, bar 13)
    merged = True
    while merged:
        merged = False
        for n in notes:
            if not n['tie_start']:
                continue
            nxt = [m for m in notes if m['voice'] == n['voice'] and m['bar'] == n['bar'] and m['midi'] == n['midi'] and m['tie_stop'] and m['at'] == n['at'] + n['dur']]
            if nxt and len(split_value(n['dur'] + nxt[0]['dur'])) == 1:
                m = nxt[0]
                n['dur'] += m['dur']
                n['tie_start'] = m['tie_start']
                notes.remove(m)
                merged = True
                break
    # the hand rule (keyboard short score): where the tenor and bass struck together are wider than the left hand can
    # hold (17 semitones or more: engine/library/validate.ts SPAN_ERROR), the right hand takes the tenor note. Pitches
    # and voices stay as printed; only the staff the tenor note is written on changes.
    moved = 0
    for k in {(n['bar'], n['at']) for n in notes}:
        lh = [n for n in notes if (n['bar'], n['at']) == k and n['staff'] == 2 and not n['tie_stop']]
        if len(lh) >= 2 and max(n['midi'] for n in lh) - min(n['midi'] for n in lh) >= 17:
            for n in lh:
                if n['voice'] == 3:
                    nn = n
                    while True:
                        nn['rh'] = 1
                        nn['staff'] = 1
                        moved += 1
                        if not nn['tie_start']:
                            break
                        nxt = [m for m in notes if m['voice'] == 3 and m['midi'] == nn['midi'] and m['tie_stop'] and
                               ((m['bar'] == nn['bar'] and m['at'] == nn['at'] + nn['dur']) or (m['bar'] == nn['bar'] + 1 and m['at'] == 0))]
                        if not nxt:
                            break
                        nn = nxt[0]
    verdicts['_moved'] = moved
    # a moved tenor note whose key the alto strikes again while the tenor still holds it (a unison re-strike printed in
    # both sources: R 179 bar 17, tenor E♭4 dotted quarter, alto E♭4 on beat 4): one hand has one key, so the held
    # note ends where the key is struck again (the rule scripts/mutopia/toxml.py prepare() applies to every piece)
    cut = 0
    for n in notes:
        if not n.get('rh'):
            continue
        again = [m for m in notes if m is not n and m['staff'] == 1 and m['midi'] == n['midi'] and m['bar'] == n['bar']
                 and not m['tie_stop'] and n['at'] < m['at'] < n['at'] + n['dur']]
        if again:
            assert not n['tie_start'], f'bar {n["bar"]}: a re-struck tenor note tied on'
            n['dur'] = min(m['at'] for m in again) - n['at']
            cut += 1
    verdicts['_cut'] = cut
    for b, at, voice in verdicts.get('fermatas', []):
        hit = [n for n in notes if n['bar'] == b and n['at'] == F(at) and n['voice'] == voice]
        assert hit, f'fermata at bar {b} {at} voice {voice}: no note'
        for n in hit:
            n['fermata'] = True
    pickup = lengths[0] if lengths[0] < bar_len else None
    xml = write_xml(notes, lengths, title, composer, verdicts['fifths'], beats, beat_type, pickup)
    lines = xml.split('\n')
    for b, kind in verdicts.get('repeats', []):
        i = next(j for j, l in enumerate(lines) if l.startswith(f'<measure number="{b if pickup else b + 1}"'))
        if kind == 'forward':
            k = lines[i].index('>') + 1
            lines[i] = lines[i][:k] + '<barline location="left"><bar-style>heavy-light</bar-style><repeat direction="forward"/></barline>' + lines[i][k:]
        else:
            j = next(j for j in range(i, len(lines)) if lines[j] == '</measure>')
            lines.insert(j, '<barline location="right"><bar-style>light-heavy</bar-style><repeat direction="backward"/></barline>')
    open(out_xml, 'w', encoding='utf-8', newline='\n').write('\n'.join(lines))
    reps = sorted(verdicts.get('repeats', []))
    seq = list(range(nb))
    if reps:
        fwd = [b for b, kk in reps if kk == 'forward']
        seq, start = [], 0
        for e in [b for b, kk in reps if kk == 'backward']:
            s0 = max([f for f in fwd if f <= e], default=0)
            seq += list(range(start, e + 1)) + list(range(s0, e + 1))
            start = e + 1
        seq += list(range(start, nb))
    exp, pos = [], F(0)
    for b in seq:
        for n in sorted([n for n in notes if n['bar'] == b], key=lambda n: (n['at'], n['midi'])):
            if n['tie_stop']:
                continue
            d, nn, bb = n['dur'], n, b
            while nn['tie_start']:
                if nn['at'] + nn['dur'] < lengths[bb]:
                    at2 = nn['at'] + nn['dur']
                else:
                    bb, at2 = bb + 1, F(0)
                nxt = [m for m in notes if m['bar'] == bb and m['at'] == at2 and m['midi'] == nn['midi'] and m['tie_stop'] and m['voice'] == nn['voice']]
                if not nxt:
                    break
                nn = nxt[0]
                d += nn['dur']
            exp.append([str(pos + n['at']), n['midi'], str(d), n['staff']])
        pos += lengths[b]
    json.dump(exp, open(out_expected, 'w'))
    return len(notes), checked


if __name__ == '__main__':
    cmd = sys.argv[1]
    if cmd == 'spots':
        import glob
        o, _ = omr_all(sorted(glob.glob(sys.argv[2])))
        d = dcml_notes(sys.argv[3])
        for x in semitone_spots(o, d):
            print(json.dumps(x))
    elif cmd == 'write2':
        # write2 <dcml.tsv> <verdicts.json> <title> <composer> <out.musicxml> <out.expected.json>
        n, c = write_second(sys.argv[2], json.load(open(sys.argv[3], encoding='utf-8')), sys.argv[4], sys.argv[5], sys.argv[6], sys.argv[7])
        print(n, 'notes written,', c, 'spots checked on the scan')
    elif cmd == 'compare':
        a, _ = omr_notes(sys.argv[2])
        b = dcml_notes(sys.argv[3])
        same, spots = compare(a, b)
        json.dump(dict(agree=same, omrNotes=len(a), secondNotes=len(b), spots=spots), open(sys.argv[4], 'w'), indent=1)
        print(f'{same} notes agree; {len(spots)} spots disagree (OMR {len(a)} notes, second source {len(b)})')
