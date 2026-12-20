"""A small MusicXML (score-partwise) reader for the OMR check: measures with their notes (onset, duration, pitch,
staff, voice, ties, grace, chord), attributes in force, system breaks and repeat signs. Exact fractions (quarters).
Reads .mxl (zip) or plain .xml. The files are untrusted data: parsed only, with external entities off."""
import io
import zipfile
import xml.etree.ElementTree as ET
from fractions import Fraction as F

STEP = {'C': 0, 'D': 2, 'E': 4, 'F': 5, 'G': 7, 'A': 9, 'B': 11}


def load_xml(path):
    data = open(path, 'rb').read()
    if data[:2] == b'PK':
        z = zipfile.ZipFile(io.BytesIO(data))
        names = [n for n in z.namelist() if n.lower().endswith(('.xml', '.musicxml')) and not n.startswith('META-INF')]
        data = z.read(names[0])
    if b'<!ENTITY' in data:
        raise ValueError('entity declarations are not accepted')
    return data


TYPE_Q = {'whole': F(4), 'half': F(2), 'quarter': F(1), 'eighth': F(1, 2), '16th': F(1, 4), '32nd': F(1, 8), '64th': F(1, 16),
          'breve': F(8)}


def fix_divisions(data):
    """Audiveris writes <divisions> as an integer even when the true value is a fraction (an étude whose shortest
    note is a half note gets divisions 0 with half = 1). The true value is read back from the notes themselves
    (duration / written value, plain notes only); every plain note must agree, else the file is left as it is.
    Returns (bytes, changed)."""
    root = ET.fromstring(data)
    if not any(d.text and d.text.strip() == '0' for d in root.iter('divisions')):
        return data, False
    ratios = set()
    for n in root.iter('note'):
        t, du = n.findtext('type'), n.findtext('duration')
        if n.find('grace') is not None or n.find('time-modification') is not None or t not in TYPE_Q or du is None:
            continue
        q = TYPE_Q[t] * (2 - F(1, 2 ** len(n.findall('dot'))))
        ratios.add(F(int(du)) / q)
    if len(ratios) != 1:
        return data, False
    D = ratios.pop()
    k = D.denominator
    for el in root.iter():
        if el.tag in ('note', 'backup', 'forward'):
            d = el.find('duration')
            if d is not None:
                d.text = str(int(d.text) * k)
        elif el.tag == 'divisions':
            d0 = el.text.strip()
            if d0 != '0':
                return data, False  # mixed divisions: not repaired
            el.text = str(D.numerator)
    for el in root.iter('sound'):
        if el.get('divisions'):
            return data, False
    return ET.tostring(root, encoding='utf-8', xml_declaration=True), True


def parse(path_or_bytes):
    data = load_xml(path_or_bytes) if isinstance(path_or_bytes, str) else path_or_bytes
    root = ET.fromstring(data)
    if root.tag != 'score-partwise':
        raise ValueError(f'not score-partwise: {root.tag}')
    parts = root.findall('part')
    return root, [read_part(p) for p in parts]


def _int(x, d=0):
    try:
        return int(x)
    except (TypeError, ValueError):
        return d


def read_part(part):
    divisions = 1
    key = 0
    time = (4, 4)
    clefs = {}
    out = []
    for mi, m in enumerate(part.findall('measure')):
        bar = dict(index=mi, number=m.get('number'), implicit=m.get('implicit') == 'yes', notes=[], forwards=[],
                   new_system=False, new_page=False, repeat_start=False, repeat_end=False, ending=None, ending_type=None,
                   key=None, time=None, clefs={}, barstyle=None, width=_float(m.get('width')), octave_shift=[])
        pos = F(0)
        last_start = F(0)
        maxpos = F(0)
        snap = None
        head_el = None
        for el in m:
            tag = el.tag
            if snap is None and tag in ('note', 'backup', 'forward'):
                # the signatures in force at the bar's start (attributes written before its first note included)
                snap = dict(key=key, time=time, clefs=dict(clefs), divisions=divisions)
            if tag == 'print':
                if el.get('new-system') == 'yes':
                    bar['new_system'] = True
                if el.get('new-page') == 'yes':
                    bar['new_page'] = True
            elif tag == 'attributes':
                d = el.findtext('divisions')
                if d:
                    divisions = int(d)
                    if divisions <= 0:
                        raise ValueError(f'divisions {d} in bar {mi + 1}')
                k = el.find('key')
                if k is not None and k.findtext('fifths') is not None:
                    key = int(k.findtext('fifths'))
                    bar['key'] = (key, pos)
                t = el.find('time')
                if t is not None and t.findtext('beats'):
                    time = (int(t.findtext('beats')), int(t.findtext('beat-type')))
                    bar['time'] = (time, pos)
                for c in el.findall('clef'):
                    n = _int(c.get('number'), 1)
                    clefs[n] = (c.findtext('sign'), _int(c.findtext('line')), _int(c.findtext('clef-octave-change')))
                    bar['clefs'][n] = (clefs[n], pos)
                    bar.setdefault('clef_seq', []).append((n, clefs[n], pos))  # every change of the bar, in order (clefs keeps the last)
            elif tag == 'backup':
                pos -= F(int(el.findtext('duration')), divisions)
            elif tag == 'forward':
                dur = F(int(el.findtext('duration')), divisions)
                bar['forwards'].append(dict(at=pos, dur=dur, voice=el.findtext('voice'), staff=_int(el.findtext('staff'), 1)))
                pos += dur
                maxpos = max(maxpos, pos)
            elif tag == 'direction':
                off = F(int(el.findtext('offset') or 0), divisions)
                for os_ in el.iter('octave-shift'):
                    bar['octave_shift'].append(dict(type=os_.get('type'), size=_int(os_.get('size'), 8), at=max(F(0), pos + off),
                                                    staff=_int(el.findtext('staff'), 1), number=os_.get('number') or '1', el=el))
            elif tag == 'barline':
                r = el.find('repeat')
                if r is not None and r.get('direction') == 'forward':
                    bar['repeat_start'] = True
                if r is not None and r.get('direction') == 'backward':
                    bar['repeat_end'] = True
                e = el.find('ending')
                if e is not None:
                    bar['ending'] = [int(x) for x in (e.get('number') or '1').replace(',', ' ').split()]
                    bar['ending_type'] = (bar['ending_type'] or '') + ' ' + (e.get('type') or '')
                st = el.findtext('bar-style')
                if st:
                    bar['barstyle'] = st
            elif tag == 'note':
                grace = el.find('grace') is not None
                chord = el.find('chord') is not None
                cue = el.find('cue') is not None
                dur = F(int(el.findtext('duration') or 0), divisions)
                start = last_start if chord else pos
                if not chord:
                    head_el = el  # the chord's first note (where a direction before the chord goes)
                if not chord and not grace:
                    last_start = pos
                    pos += dur
                    maxpos = max(maxpos, pos)
                p = el.find('pitch')
                rest = el.find('rest') is not None
                n = dict(at=start, dur=dur, grace=grace, chord=chord, cue=cue, rest=rest, staff=_int(el.findtext('staff'), 1),
                         voice=el.findtext('voice') or '1', type=el.findtext('type'), dots=len(el.findall('dot')),
                         tie_start=any(t.get('type') == 'start' for t in el.findall('tie')),
                         tie_stop=any(t.get('type') == 'stop' for t in el.findall('tie')),
                         x=_float(el.get('default-x')), tuplet=el.find('time-modification') is not None,
                         tm=(_int(el.findtext('time-modification/actual-notes')), _int(el.findtext('time-modification/normal-notes'))),
                         staccato=el.find('notations/articulations/staccato') is not None,
                         accent=el.find('notations/articulations/accent') is not None,
                         measure_rest=rest and el.find('rest').get('measure') == 'yes', el=el, head_el=head_el)
                if p is not None:
                    step = p.findtext('step')
                    octv = int(p.findtext('octave'))
                    alter = int(float(p.findtext('alter') or 0))
                    n.update(step=step, octave=octv, alter=alter, midi=12 * (octv + 1) + STEP[step] + alter)
                bar['notes'].append(n)
        bar['length'] = maxpos
        bar['state'] = snap or dict(key=key, time=time, clefs=dict(clefs), divisions=divisions)
        bar['end_state'] = dict(key=key, time=time, clefs=dict(clefs), divisions=divisions)
        out.append(bar)
    return out


def _float(x):
    try:
        return float(x)
    except (TypeError, ValueError):
        return None


def shift_semis(type_, size):
    """As score.ts octaveShiftSemis: drawn → sounding semitones ("down" = drawn lower than it sounds: 8va +12)."""
    octs = max(1, round((size - 1) / 7))
    return -12 * octs if type_ == 'up' else 12 * octs


def shift_spans(bars, unclosed='end'):
    """Octave-shift spans per staff and number: dict(staff, semis, frm=(bar, at), to=(bar, at) or None). A start without
    a stop runs to the part's end (unclosed='end', the app's rule) or is dropped (unclosed='none', as Audiveris writes
    it: also a start that is started again before any stop)."""
    spans, open_ = [], {}
    for bi, b in enumerate(bars):
        for o in b['octave_shift']:  # stream order, as the app reads them
            key = (o['staff'], o['number'])
            here = (bi, o['at'])
            if o['type'] in ('up', 'down'):
                if key in open_:  # started again before its stop: ends here (the app's rule), never stopped (Audiveris)
                    prev = open_.pop(key)
                    prev['to'], prev['restarted'] = here, True
                s = dict(staff=o['staff'], semis=shift_semis(o['type'], o['size']), frm=here, to=None)
                spans.append(s)
                open_[key] = s
            elif o['type'] == 'stop' and key in open_:
                open_.pop(key)['to'] = here
    if unclosed == 'none':
        spans = [s for s in spans if s['to'] is not None and not s.get('restarted')]
    return spans


def note_shifts(bars, spans):
    """As score.ts applyShifts: each note's shift (0 = none) from its staff's spans; start included, stop excluded;
    nested spans: the latest started counts. Sets n['ott'] on every note and returns the count of shifted notes."""
    k = 0
    for bi, b in enumerate(bars):
        for n in b['notes']:
            here = (bi, n['at'])
            best = None
            for s in spans:
                if s['staff'] != n['staff'] or here < s['frm'] or (s['to'] is not None and not here < s['to']):
                    continue
                if best is None or best['frm'] < s['frm']:
                    best = s
            n['ott'] = best['semis'] if best else 0
            k += 1 if n['ott'] else 0
    return k


def performance_order(bars):
    """The same unrolling as src/engine/piece/score.ts performanceOrder (repeats and voltas)."""
    order, done = [], set()
    i, start, pas, in_end, guard = 0, 0, 1, False, 0
    while i < len(bars) and guard < 20000:
        guard += 1
        b = bars[i]
        if not b['ending_all'] and in_end:
            pas, in_end, start = 1, False, i
        if b['repeat_start'] and pas == 1:
            start = i
        if b['ending_all'] and pas not in b['ending_all']:
            i += 1
            continue
        if b['ending_all']:
            in_end = True
        order.append(i)
        if b['repeat_end'] and i not in done:
            done.add(i)
            pas, in_end, i = 2, False, start
            continue
        if b['repeat_end']:
            pas, start = 1, i + 1
        i += 1
    return order


def fill_endings(bars):
    """As score.ts fillEndings: a bracket written on its first and last bar covers the bars between."""
    for b in bars:
        b['ending_all'] = list(b['ending']) if b['ending'] else None
        t = b['ending_type'] or ''
        b['ending_open'] = 'start' in t
        b['ending_close'] = 'stop' in t or 'discontinue' in t
    i = 0
    while i < len(bars):
        b = bars[i]
        if not b['ending_open'] or b['ending_close'] or not b['ending_all']:
            i += 1
            continue
        j = i + 1
        while j < len(bars) and not bars[j]['ending_close'] and not bars[j]['ending_open'] and not bars[j]['repeat_start'] and not bars[j]['repeat_end']:
            j += 1
        if j >= len(bars) or not bars[j]['ending_close'] or bars[j]['ending_open']:
            i += 1
            continue
        if bars[j]['ending_all'] and bars[j]['ending_all'] != b['ending_all']:
            i += 1
            continue
        for k in range(i + 1, j + 1):
            bars[k]['ending_all'] = list(b['ending_all'])
        i = j + 1
    return bars
