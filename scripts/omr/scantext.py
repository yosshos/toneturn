"""Hand-checked scan transcriptions (2026-12-08): a piece read by OMR from a public-domain scan, then corrected bar by
bar against the scan by hand, is kept as a small text file (scripts/omr/scan-checks/<id>.txt) that this module turns
into the library's MusicXML and the note list scripts/mutopia/verify.ts checks the MusicXML against.

The text format (one line per bar and voice; '#' starts a comment):
  @ fifths=0 time=4/4 pickup=0      header: key signature (fifths), time signature, pickup length in quarters (0: none)
  @ fifths=1                        a later header line changes the key / time from the next bar on
  |: 29        28 :|                 a repeat sign at the start of bar 29 / at the end of bar 28 (played as printed)
  @ clef1=G clef2=F                 the clef of the upper / lower staff (G or F) from the next bar on (display only)
  ending 1: 15 16   ending 2: 17    1st / 2nd ending bars (one line each; the 1st ending's last bar carries the ':|')
  @ short=1                         the next bar only is shorter than the time signature (in quarters), as printed
                                    before a repeat sign that completes the pickup
  12 1: c5:4 e5 g5:8. a5:16 [c5,e5]:2   bar 12, voice 1 (voices 1-2 upper staff, 3-5 lower staff)
Comments: a line starting with # or " # " to the end of a line.
Tokens: a pitch is a letter, accidentals (# / b, or n for a printed natural), octave (c4 = middle C), all as printed
(the key signature is NOT applied: write the sounding spelling). ':' + 1/2/4/8/16/32 + dots sets the written value,
which carries over to the next tokens until changed. 'r' is a rest, [a,b,c] a chord, a trailing '~' ties into the
next note of the voice with the same pitch (inside a chord, [d5,f#5~] ties the F sharp only), a leading 'g' marks a grace note (but gb5 is G flat, not a grace B; no length; the value is the printed
one), 't3' before a group of values in brackets {..} is a triplet: t3{c5:8 d5 e5}.
Each voice must fill its bar exactly (a voice may be left out of a bar). Bars are numbered from 1 (the pickup bar 0)."""
import re
from collections import defaultdict
from fractions import Fraction as F

STEP = dict(C=0, D=2, E=4, F=5, G=7, A=9, B=11)
VAL = {1: F(4), 2: F(2), 4: F(1), 8: F(1, 2), 16: F(1, 4), 32: F(1, 8), 64: F(1, 16)}
TYPE = {1: 'whole', 2: 'half', 4: 'quarter', 8: 'eighth', 16: '16th', 32: '32nd', 64: '64th'}
# the grace 'g' is not taken when the token is itself a G-flat pitch (gb5 = G flat, gbb5 = G double flat): a grace
# B natural is written gbn5 (a grace B flat has no spelling yet; none is printed in the transcribed pieces)
TOK = re.compile(r'(g(?!b{1,2}-?\d)|)(r|\[[^\]]+\]|[a-g](?:#|b|n|x|bb)*-?\d)(?::(\d+)(\.*))?(~?)$')
PITCH = re.compile(r'([a-g])((?:#|x|b|n)*)(-?\d)$')


class ScanTextError(ValueError):
    pass


def pitch(s, where):
    m = PITCH.match(s)
    if not m:
        raise ScanTextError(f'{where}: bad pitch "{s}"')
    acc = m.group(2)
    alter = acc.count('#') + 2 * acc.count('x') - acc.count('b')
    step = m.group(1).upper()
    octave = int(m.group(3))
    return dict(step=step, alter=alter, octave=octave, midi=12 * (octave + 1) + STEP[step] + alter, printedNatural='n' in acc)


def parse(text):
    """-> (head, bars): head = dict(fifths, time, pickup) of bar 1, bars = {bar: dict(fifths, time, length, voices: {v: [ev]})}."""
    state = dict(fifths=0, time=(4, 4), pickup=F(0), clef1='G', clef2='F')
    pending = {}
    bars = {}
    marks = []
    head = None
    for ln, raw in enumerate(text.splitlines(), 1):
        line = '' if raw.lstrip().startswith('#') else re.split(r'\s#(?:\s|$)', raw, maxsplit=1)[0].strip()
        if not line:
            continue
        if line.startswith('@'):
            for kv in line[1:].split():
                k, _, v = kv.partition('=')
                if k == 'fifths':
                    pending['fifths'] = int(v)
                elif k == 'time':
                    a, b = v.split('/')
                    pending['time'] = (int(a), int(b))
                elif k in ('clef1', 'clef2'):
                    if v not in ('G', 'F'):
                        raise ScanTextError(f'line {ln}: clef {v}')
                    pending[k] = v
                elif k == 'pickup':
                    pending['pickup'] = F(v)
                elif k == 'short':
                    pending['short'] = F(v)
                else:
                    raise ScanTextError(f'line {ln}: unknown header {k}')
            continue
        m = re.match(r'ending\s+([12]):\s*([\d\s]+)$', line)  # 1st / 2nd ending bars (see play_order)
        if m:
            for b in m.group(2).split():
                marks.append((int(b), f'ending{m.group(1)}'))
            continue
        m = re.match(r'\|:\s*(\d+)$', line) or re.match(r'(\d+)\s*:\|$', line)
        if m:
            marks.append((int(m.group(1)), 'forward' if line.startswith('|:') else 'backward'))
            continue
        m = re.match(r'(\d+)\s+([1-5]):\s*(.*)$', line)
        if not m:
            raise ScanTextError(f'line {ln}: expected "<bar> <voice>: tokens"')
        bar, voice, body = int(m.group(1)), int(m.group(2)), m.group(3)
        if bar not in bars:
            short = pending.pop('short', None)
            state.update(pending)
            pending = {}
            full = F(state['time'][0] * 4, state['time'][1])
            bars[bar] = dict(fifths=state['fifths'], time=state['time'], clefs=(state['clef1'], state['clef2']),
                             length=state['pickup'] if bar == 0 else short if short is not None else full, voices={})
            if head is None:
                head = dict(state)
        if voice in bars[bar]['voices']:
            raise ScanTextError(f'line {ln}: bar {bar} voice {voice} given twice')
        bars[bar]['voices'][voice] = events(body, f'bar {bar} voice {voice}')
    for b, kind in marks:
        if b not in bars:
            raise ScanTextError(f'repeat sign at bar {b}: no such bar')
        if kind.startswith('ending'):
            bars[b]['ending'] = int(kind[-1])
        else:
            bars[b][kind] = True
    return head, bars


def play_order(bars):
    """The bars in playing order: each backward repeat goes back once to the last forward repeat (or the start).
    Endings ('ending 1: 15 16' / 'ending 2: 17'): the 1st ending's bars end with the backward repeat and are skipped
    on the way through again; the 2nd ending's bars follow the repeat."""
    order, start = [], min(bars)
    for b in sorted(bars):
        if bars[b].get('forward'):
            start = b
        order.append(b)
        if bars[b].get('backward'):
            order += [x for x in sorted(bars) if start <= x <= b and bars[x].get('ending') != 1]
            start = b + 1
    return order


def events(body, where):
    out = []
    val, dots = 4, 0
    scale = F(1)
    toks = body.replace('{', ' { ').replace('}', ' } ').split()
    i = 0
    while i < len(toks):
        t = toks[i]
        i += 1
        if t.startswith('t') and t[1:].isdigit() and i < len(toks) and toks[i] == '{':
            n = int(t[1:])
            scale = F(2, 3) if n == 3 else F(4, 5) if n == 5 else F(4, 6) if n == 6 else None
            if scale is None:
                raise ScanTextError(f'{where}: tuplet {t} not supported')
            i += 1
            continue
        if t == '}':
            scale = F(1)
            continue
        m = TOK.match(t)
        if not m:
            raise ScanTextError(f'{where}: bad token "{t}"')
        grace, what, v, d, tie = m.groups()
        if v and int(v) not in VAL:
            raise ScanTextError(f'{where}: bad value "{v}"')
        if grace:  # a grace note's printed value does not carry over to the notes after it
            gval, gdots = (int(v), len(d)) if v else (8, 0)
            ev = dict(grace=True, val=gval, dots=gdots, tuplet=False, dur=F(0), tie=bool(tie))
        else:
            if v:
                val, dots = int(v), len(d)
            length = VAL[val] * (2 - F(1, 2 ** dots)) * scale
            ev = dict(grace=False, val=val, dots=dots, tuplet=scale != 1, dur=length, tie=bool(tie))
        if what == 'r':
            ev['rest'] = True
            ev['pitches'] = []
        else:
            names = what[1:-1].split(',') if what.startswith('[') else [what]
            ev['rest'] = False
            ev['pitches'] = []
            for x in names:  # a '~' on one pitch inside a chord ties that pitch only: [d5,f#5~]
                x = x.strip()
                pp = pitch(x.rstrip('~'), where)
                pp['tie'] = x.endswith('~')
                ev['pitches'].append(pp)
        out.append(ev)
    return out


def notes_of(bars):
    """Every struck or tied note: dict(bar, at, dur, midi, step, alter, octave, voice, tie_start, tie_stop, grace)."""
    out = []
    open_ties = {}  # (voice, midi) -> note
    for b in sorted(bars):
        bd = bars[b]
        for v, evs in sorted(bd['voices'].items()):
            pos = F(0)
            for ev in evs:
                if pos >= bd['length'] and not ev['grace']:
                    raise ScanTextError(f'bar {b} voice {v}: more than the bar holds')
                for p in ev['pitches']:
                    n = dict(p, bar=b, at=pos, dur=ev['dur'], voice=v, grace=ev['grace'], val=ev['val'], dots=ev['dots'],
                             tuplet=ev['tuplet'], tie_start=ev['tie'] or p['tie'], tie_stop=False)
                    prev = open_ties.pop((v, p['midi']), None)
                    if prev is not None and not ev['grace']:
                        n['tie_stop'] = True
                    elif prev is not None:
                        open_ties[(v, p['midi'])] = prev
                    if n['tie_start']:
                        open_ties[(v, p['midi'])] = n
                    out.append(n)
                pos += ev['dur']
            if pos != bd['length']:
                raise ScanTextError(f'bar {b} voice {v}: {pos} quarters, the bar holds {bd["length"]}')
        # a tie must find its note in the next bar or this one
    if open_ties:
        k = next(iter(open_ties.values()))
        raise ScanTextError(f'bar {k["bar"]} voice {k["voice"]}: a tie that ends nowhere')
    return out


def bar_starts(bars):
    t, out = F(0), {}
    for b in sorted(bars):
        out[b] = t
        t += bars[b]['length']
    return out


def expected(bars, notes):
    """The sounding notes in playing order (repeats unrolled, ties merged, graces left out) for verify.ts:
    [start, midi, dur, staff] in quarters."""
    order = play_order(bars)
    by = defaultdict(list)
    for n in notes:
        by[n['bar']].append(n)
    st, t, seq = {}, F(0), []
    for k, b in enumerate(order):
        for n in by[b]:
            seq.append((t + n['at'], n['voice'], k, n))
        t += bars[b]['length']
    out = []
    held = {}
    for start, _, _, n in sorted(seq, key=lambda x: (x[0], x[1], x[2])):
        if n['grace']:
            continue
        k = (n['voice'], n['midi'])
        if n['tie_stop'] and k in held:
            held[k][2] += n['dur']
        else:
            e = [start, n['midi'], n['dur'], 1 if n['voice'] <= 2 else 2]
            out.append(e)
        if n['tie_start']:
            held[k] = e if not n['tie_stop'] else held[k]
        else:
            held.pop(k, None)
    out.sort(key=lambda e: (e[0], e[1]))
    return [[str(e[0]), e[1], str(e[2]), e[3]] for e in out]


def esc(s):
    return s.replace('&', '&amp;').replace('<', '&lt;').replace('>', '&gt;')


def write_xml(bars, title, composer, tempo=None):
    """A two-staff MusicXML score, voice by voice, the written values as given (rests fill silent voices)."""
    div = 48
    xml = ['<?xml version="1.0" encoding="UTF-8"?>', '<score-partwise version="3.1">',
           f'<work><work-title>{esc(title)}</work-title></work>',
           f'<identification><creator type="composer">{esc(composer)}</creator></identification>',
           '<part-list><score-part id="P1"><part-name>Piano</part-name></score-part></part-list>', '<part id="P1">']
    prev = None
    last = max(bars)
    for b in sorted(bars):
        bd = bars[b]
        full = F(bd['time'][0] * 4, bd['time'][1])
        attrs = []
        if prev is None:
            attrs.append(f'<divisions>{div}</divisions>')
        if prev is None or prev['fifths'] != bd['fifths']:
            attrs.append(f'<key><fifths>{bd["fifths"]}</fifths></key>')
        if prev is None or prev['time'] != bd['time']:
            attrs.append(f'<time><beats>{bd["time"][0]}</beats><beat-type>{bd["time"][1]}</beat-type></time>')
        if prev is None:
            attrs.append('<staves>2</staves>')
        for i, c in enumerate(bd['clefs']):
            if prev is None or prev['clefs'][i] != c:
                attrs.append(f'<clef number="{i + 1}"><sign>{c}</sign><line>{2 if c == "G" else 4}</line></clef>')
        imp = ' implicit="yes"' if bd['length'] < full else ''
        en = bd.get('ending')
        en_start = en and bars.get(b - 1, {}).get('ending') != en
        en_stop = en and bars.get(b + 1, {}).get('ending') != en
        left = ''
        if bd.get('forward') or en_start:
            left = ('<barline location="left">' + ('<bar-style>heavy-light</bar-style>' if bd.get('forward') else '')
                    + (f'<ending number="{en}" type="start"/>' if en_start else '')
                    + ('<repeat direction="forward"/>' if bd.get('forward') else '') + '</barline>')
        xml.append(f'<measure number="{b}"{imp}>' + (f'<attributes>{"".join(attrs)}</attributes>' if attrs else '') + left)
        if prev is None and tempo:
            xml.append(f'<direction placement="above"><direction-type><words>{esc(tempo[0])}</words></direction-type>'
                       f'<sound tempo="{tempo[1]}"/></direction>')
        voices = dict(bd['voices'])
        for v in (1, 3):
            voices.setdefault(v, None)
        first = True
        for v in sorted(voices):
            staff = 1 if v <= 2 else 2
            if not first:
                xml.append(f'<backup><duration>{int(bd["length"] * div)}</duration></backup>')
            first = False
            evs = voices[v]
            if evs is None:
                xml.append(rest(bd['length'], v, staff, div, whole=True))
                continue
            for ev in evs:
                xml += ev_xml(ev, v, staff, div)
        stop = (f'<ending number="{en}" type="{"stop" if bd.get("backward") or en == 1 else "discontinue"}"/>'
                if en_stop else '')
        if bd.get('backward'):
            xml.append(f'<barline location="right"><bar-style>light-heavy</bar-style>{stop}<repeat direction="backward"/></barline>')
        elif stop:
            xml.append(f'<barline location="right">{"<bar-style>light-heavy</bar-style>" if b == last else ""}{stop}</barline>')
        elif b == last:
            xml.append('<barline location="right"><bar-style>light-heavy</bar-style></barline>')
        xml.append('</measure>')
        prev = bd
    xml += ['</part>', '</score-partwise>']
    return '\n'.join(xml) + '\n'


def rest(length, v, staff, div, whole=False):
    return (f'<note><rest measure="yes"/><duration>{int(length * div)}</duration><voice>{v}</voice><staff>{staff}</staff></note>')


def ev_xml(ev, v, staff, div):
    tm = '<time-modification><actual-notes>3</actual-notes><normal-notes>2</normal-notes></time-modification>' if ev['tuplet'] else ''
    dur = '' if ev['grace'] else f'<duration>{int(ev["dur"] * div)}</duration>'
    typ = f'<type>{TYPE[ev["val"]]}</type>' + '<dot/>' * ev['dots']
    if ev['rest']:
        return [f'<note><rest/>{dur}<voice>{v}</voice>{typ}{tm}<staff>{staff}</staff></note>']
    out = []
    stem = 'up' if v in (1, 3) else 'down'
    for ci, p in enumerate(ev['pitches']):
        n = p.get('_note', {})
        ties = []
        if n.get('tie_stop'):
            ties.append('stop')
        if n.get('tie_start'):
            ties.append('start')
        alter = f'<alter>{p["alter"]}</alter>' if p['alter'] else ''
        tie = ''.join(f'<tie type="{x}"/>' for x in ties)
        tied = ''.join(f'<tied type="{x}"/>' for x in ties)
        out.append(f'<note>{"<grace/>" if ev["grace"] else ""}{"<chord/>" if ci else ""}<pitch><step>{p["step"]}</step>{alter}'
                   f'<octave>{p["octave"]}</octave></pitch>{dur}{tie}<voice>{v}</voice>{typ}{tm}<stem>{stem}</stem>'
                   f'<staff>{staff}</staff>{f"<notations>{tied}</notations>" if tied else ""}</note>')
    return out


def build(text, title, composer, tempo=None):
    """-> (musicxml, expected, notes, bars)."""
    head, bars = parse(text)
    notes = notes_of(bars)
    # link each pitch dict to its note so the writer sees the ties
    by = defaultdict(list)
    for n in notes:
        by[(n['bar'], n['voice'])].append(n)
    for b, bd in bars.items():
        for v, evs in bd['voices'].items():
            it = iter(by[(b, v)])
            for ev in evs:
                for p in ev['pitches']:
                    p['_note'] = next(it)
    return write_xml(bars, title, composer, tempo), expected(bars, notes), notes, bars


def to_text(bars):
    """Bars (as parse returns them) back to the text format, one line per bar and voice."""
    lines = []
    prev = None
    for b in sorted(bars):
        bd = bars[b]
        h = []
        if prev is None or prev['fifths'] != bd['fifths']:
            h.append(f'fifths={bd["fifths"]}')
        if prev is None or prev['time'] != bd['time']:
            h.append(f'time={bd["time"][0]}/{bd["time"][1]}')
        if prev is None:
            h.append(f'pickup={bd["length"] if b == 0 else 0}')
        if h:
            lines.append('@ ' + ' '.join(h))
        for v, evs in sorted(bd['voices'].items()):
            lines.append(f'{b} {v}: ' + tokens(evs))
        prev = bd
    return '\n'.join(lines) + '\n'


def name(p):
    acc = '#' * max(p['alter'], 0) + 'b' * max(-p['alter'], 0)
    return f'{p["step"].lower()}{acc}{p["octave"]}'


def tokens(evs):
    out, cur = [], None
    for ev in evs:
        what = 'r' if ev['rest'] else name(ev['pitches'][0]) if len(ev['pitches']) == 1 else '[' + ','.join(name(p) + ('~' if p.get('tie') and not ev['tie'] else '') for p in ev['pitches']) + ']'
        v = (ev['val'], ev['dots'])
        out.append(('g' if ev['grace'] else '') + what + (f':{v[0]}' + '.' * v[1] if v != cur or ev['grace'] else '') + ('~' if ev['tie'] else ''))
        if not ev['grace']:
            cur = v
    return ' '.join(out)
