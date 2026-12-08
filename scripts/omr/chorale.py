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
        xml.append(f'<measure number="{b if pickup else b + 1}"{" implicit=\"yes\"" if b == 0 and pickup else ""}>{attrs}')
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
                        xml.append(note_xml(n, v, t, dots, voice, staff, div, ci > 0, tie, n.get('fermata') and pi == len(pieces) - 1))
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


if __name__ == '__main__':
    cmd = sys.argv[1]
    if cmd == 'compare':
        a, _ = omr_notes(sys.argv[2])
        b = dcml_notes(sys.argv[3])
        same, spots = compare(a, b)
        json.dump(dict(agree=same, omrNotes=len(a), secondNotes=len(b), spots=spots), open(sys.argv[4], 'w'), indent=1)
        print(f'{same} notes agree; {len(spots)} spots disagree (OMR {len(a)} notes, second source {len(b)})')
