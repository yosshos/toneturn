"""Read one MusicXML (.mxl or .xml) lead sheet into the head grammar of src/content/heads.ts, bar by bar (read-only: the file is parsed, never run).
One part, one staff, voice 1 only; anything else is reported and the file is not used. Ties become '-' holds, a chord stack keeps its top note.

usage: python -I scripts/standards-pd/mxl2head.py <file.mxl> [--json]   -> one line per measure: number, flags, beats sum, melody text, chord symbols"""
import json
import sys
import zipfile
import xml.etree.ElementTree as ET

STEP = {'C': 0, 'D': 2, 'E': 4, 'F': 5, 'G': 7, 'A': 9, 'B': 11}


def load(path):
    if path.endswith('.mxl'):
        z = zipfile.ZipFile(path)
        names = z.namelist()
        root_name = None
        if 'META-INF/container.xml' in names:
            c = ET.fromstring(z.read('META-INF/container.xml'))
            for r in c.iter():
                if r.tag.endswith('rootfile'):
                    root_name = r.attrib.get('full-path')
                    break
        if not root_name:
            root_name = next(n for n in names if n.endswith('.xml') and not n.startswith('META-INF'))
        return ET.fromstring(z.read(root_name))
    return ET.parse(path).getroot()


def merged_heads(evs):
    """Heads of one bar: a tied continuation straight after its note in the same bar is one sustained note (the book writes one longer note)."""
    out = []
    prev_head = False
    for e in evs:
        if e['k'] == 'r':
            prev_head = False
            continue
        if e['k'] == 't' and prev_head and out:
            m, q, k = out[-1]
            out[-1] = (m, q + e['q'], k)
        else:
            out.append((e['midi'], e['q'], e['k']))
        prev_head = True
    return [(m, round(q, 4), k) for m, q, k in out]


def num(x):
    s = ('%.4f' % x).rstrip('0').rstrip('.')
    return s


def chord_name(h):
    r = h.find('root')
    if r is None:
        return None
    n = r.findtext('root-step') or ''
    a = int(float(r.findtext('root-alter') or 0))
    n += {1: '#', -1: 'b', 0: ''}.get(a, '')
    k = h.find('kind')
    kt = (k.attrib.get('text') if k is not None else '') or ''
    kind = (k.text or '') if k is not None else ''
    if not kt:
        kt = {'major': '', 'minor': 'm', 'dominant': '7', 'major-seventh': 'maj7', 'minor-seventh': 'm7', 'diminished': 'dim', 'diminished-seventh': 'dim7', 'augmented': 'aug', 'major-sixth': '6', 'minor-sixth': 'm6', 'dominant-ninth': '9', 'half-diminished': 'm7b5', 'suspended-fourth': 'sus4'}.get(kind, kind)
    s = n + kt
    for d in h.findall('degree'):
        v = d.findtext('degree-value'); al = int(float(d.findtext('degree-alter') or 0)); ty = d.findtext('degree-type')
        s += '(%s%s%s)' % ('add' if ty == 'add' else ty or '', {1: '#', -1: 'b', 0: ''}.get(al, ''), v)
    b = h.find('bass')
    if b is not None:
        s += '/' + (b.findtext('bass-step') or '') + {1: '#', -1: 'b', 0: ''}.get(int(float(b.findtext('bass-alter') or 0)), '')
    return s


def read(path):
    root = load(path)
    title = (root.findtext('work/work-title') or root.findtext('movement-title') or '').strip()
    parts = root.findall('part')
    info = {'title': title, 'parts': len(parts), 'notes': [], 'measures': [], 'issues': []}
    pl = root.findall('part-list/score-part')
    info['partNames'] = [(p.findtext('part-name') or '') for p in pl]
    best = None
    for p in parts:
        n = len(p.findall('.//note'))
        if best is None or n > best[0]:
            best = (n, p)
    p = best[1]
    div = 1
    fifths = 0
    beats, beat_type = 4, 4
    pend_tie = False
    for m in p.findall('measure'):
        a = m.find('attributes')
        if a is not None:
            if a.findtext('divisions'):
                div = int(a.findtext('divisions'))
            if a.find('key') is not None and a.findtext('key/fifths') is not None:
                fifths = int(a.findtext('key/fifths'))
            if a.find('time') is not None:
                beats = int(a.findtext('time/beats').split('+')[0]); beat_type = int(a.findtext('time/beat-type'))
            st = a.findtext('staves')
            if st and int(st) > 1:
                info['issues'].append('staves=%s' % st)
        pos = 0.0
        evs = []
        chords = []
        total = 0.0
        flags = []
        for el in m:
            if el.tag == 'harmony':
                cn = chord_name(el)
                if cn:
                    chords.append((round(pos / div, 3), cn))
            elif el.tag == 'forward':
                pos += float(el.findtext('duration'))
            elif el.tag == 'backup':
                pos -= float(el.findtext('duration'))
            elif el.tag == 'note':
                if el.find('grace') is not None:
                    flags.append('grace'); continue
                voice = el.findtext('voice') or '1'
                staff = el.findtext('staff') or '1'
                dur = float(el.findtext('duration') or 0)
                if el.find('chord') is not None:
                    # keep the top note of a stack: replace the previous event's pitch if higher
                    if voice == '1' and staff == '1' and evs and evs[-1]['k'] == 'n':
                        pe = el.find('pitch')
                        if pe is not None:
                            midi = (int(pe.findtext('octave')) + 1) * 12 + STEP[pe.findtext('step')] + int(float(pe.findtext('alter') or 0))
                            if midi > evs[-1]['midi']:
                                evs[-1].update(midi=midi, text=pitch_text(pe))
                            flags.append('stack')
                    continue
                if voice != '1' or staff != '1':
                    flags.append('v%s' % voice if voice != '1' else 's%s' % staff)
                    pos += 0  # other voices do not move voice 1
                    continue
                q = dur / div
                tie_stop = any(t.attrib.get('type') == 'stop' for t in el.findall('tie'))
                tie_start = any(t.attrib.get('type') == 'start' for t in el.findall('tie'))
                if el.find('rest') is not None:
                    evs.append({'k': 'r', 'q': q, 'text': 'r:' + num(q)})
                else:
                    pe = el.find('pitch')
                    if pe is None:
                        flags.append('unpitched'); pos += dur; continue
                    midi = (int(pe.findtext('octave')) + 1) * 12 + STEP[pe.findtext('step')] + int(float(pe.findtext('alter') or 0))
                    if tie_stop:
                        evs.append({'k': 't', 'q': q, 'text': '-:' + num(q), 'midi': midi})
                    else:
                        evs.append({'k': 'n', 'q': q, 'text': pitch_text(pe) + ':' + num(q), 'midi': midi})
                if el.find('time-modification') is not None:
                    flags.append('tuplet')
                pos += dur
                total += q
        for e in evs:
            if e['k'] == 'n' and e['text'].endswith(':1'):
                e['text'] = e['text'][:-2]
            if e['k'] == 't' and e['text'] == '-:1':
                e['text'] = '-'
            if e['k'] == 'r' and e['text'] == 'r:1':
                e['text'] = 'r'
        bar = m.find('barline')
        rep = []
        for b in m.findall('barline'):
            r = b.find('repeat')
            if r is not None:
                rep.append('rep-' + r.attrib.get('direction', ''))
            e = b.find('ending')
            if e is not None:
                rep.append('ending-%s-%s' % (e.attrib.get('number'), e.attrib.get('type')))
        info['measures'].append({
            'n': m.attrib.get('number'), 'implicit': m.attrib.get('implicit') == 'yes', 'sum': round(total, 4), 'meter': '%d/%d' % (beats, beat_type), 'fifths': fifths,
            'text': ' '.join(e['text'] for e in evs), 'chords': chords, 'flags': sorted(set(flags + rep)),
            'midi': [e['midi'] for e in evs if e['k'] in ('n',)], 'kinds': [e['k'] for e in evs],
            'q': [round(e['q'], 4) for e in evs],
            'heads': merged_heads(evs),
        })
    info['fifths'] = fifths
    return info


def pitch_text(pe):
    a = int(float(pe.findtext('alter') or 0))
    return pe.findtext('step') + {1: '#', -1: 'b', 0: '', 2: '##', -2: 'bb'}[a] + pe.findtext('octave')


if __name__ == '__main__':
    sys.stdout.reconfigure(encoding='utf-8')
    i = read(sys.argv[1])
    if '--json' in sys.argv:
        print(json.dumps(i, ensure_ascii=False))
    else:
        print(i['title'], '| parts', i['parts'], i['partNames'], i['issues'])
        for m in i['measures']:
            print(m['n'], 'imp' if m['implicit'] else '', m['meter'], 'k%+d' % m['fifths'], m['sum'], ','.join(m['flags']), '|', m['text'], '|', ' '.join('%s@%s' % (c, o) for o, c in m['chords']))
