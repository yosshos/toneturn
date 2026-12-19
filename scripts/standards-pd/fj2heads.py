"""Read a freedjazz.org MuseScore file (.mscz, a zip with one .mscx) into the same per-measure structure as mxl2head.py (first staff, first voice;
lyrics are ignored, never copied). Read-only: the file is parsed, never run.
usage: python -I scripts/standards-pd/fj2heads.py <file.mscz>   -> one line per measure"""
import sys
import zipfile
import xml.etree.ElementTree as ET

DUR = {'whole': 4.0, 'half': 2.0, 'quarter': 1.0, 'eighth': 0.5, '16th': 0.25, '32nd': 0.125, '64th': 0.0625, 'breve': 8.0}
LET = ['F', 'C', 'G', 'D', 'A', 'E', 'B']
NAMES = {'C': 0, 'D': 2, 'E': 4, 'F': 5, 'G': 7, 'A': 9, 'B': 11}


def tpc_name(t):
    t = int(t)
    return LET[(t - 13) % 7] + {-1: 'b', 0: '', 1: '#', -2: 'bb', 2: '##'}[(t - 13) // 7]


def spell(midi, tpc):
    nm = tpc_name(tpc)
    base = NAMES[nm[0]] + (1 if '#' in nm else -1 if 'b' in nm else 0) * (2 if nm.count('#') == 2 or nm.count('b') == 2 else 1)
    octv = (midi - base) // 12 - 1
    return nm + str(octv)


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
    return ('%.4f' % x).rstrip('0').rstrip('.')


def read(path):
    z = zipfile.ZipFile(path)
    n = next(x for x in z.namelist() if x.endswith('.mscx'))
    root = ET.fromstring(z.read(n))
    score = root.find('Score')
    title = ''
    for t in score.iter('Text'):
        if t.findtext('style') == 'title':
            title = (t.findtext('text') or '').strip()
    staff = score.find('Staff')
    info = {'title': title, 'parts': len(score.findall('Staff')), 'issues': [], 'measures': []}
    fifths = 0
    meter = '4/4'
    mnum = 0
    tup = None
    pending_tie = False
    for m in staff.findall('Measure'):
        mnum += 1
        voices = m.findall('voice')
        v = voices[0]
        flags = []
        if len(voices) > 1:
            flags.append('v2')
        for e in v.iter('KeySig'):
            fifths = int(e.findtext('concertKey') or e.findtext('accidental') or 0)
        for e in v.iter('TimeSig'):
            meter = '%s/%s' % (e.findtext('sigN'), e.findtext('sigD'))
        evs = []
        chords = []
        pos = 0.0
        total = 0.0
        for el in v:
            if el.tag == 'Harmony':
                hi = el.find('harmonyInfo')
                if hi is not None:
                    r = hi.findtext('root')
                    nm = hi.findtext('name') or ''
                    chords.append((round(pos, 3), (tpc_name(r) if r else '?') + nm.replace('-', 'm')))
            elif el.tag == 'Tuplet':
                tup = (int(el.findtext('actualNotes') or 3), int(el.findtext('normalNotes') or 2))
            elif el.tag == 'endTuplet':
                tup = None
            elif el.tag in ('Chord', 'Rest'):
                dt = el.findtext('durationType')
                if dt == 'measure':
                    q = 4.0
                    ln = m.attrib.get('len')
                    if ln:
                        a, b = ln.split('/'); q = int(a) * 4.0 / int(b)
                    else:
                        a, b = meter.split('/'); q = int(a) * 4.0 / int(b)
                else:
                    q = DUR[dt]
                    d = int(el.findtext('dots') or 0)
                    q = q * (2 - 0.5 ** d)
                if tup:
                    q = q * tup[1] / tup[0]
                    flags.append('tuplet')
                if el.tag == 'Rest':
                    evs.append({'k': 'r', 'q': q, 'text': 'r:' + num(q)})
                else:
                    notes = el.findall('Note')
                    nn = max(notes, key=lambda x: int(x.findtext('pitch')))
                    midi = int(nn.findtext('pitch'))
                    # tie stop: a Spanner Tie with <prev>
                    tie_stop = False
                    tie_start = False
                    for sp in nn.findall('Spanner'):
                        if sp.attrib.get('type') == 'Tie':
                            if sp.find('prev') is not None:
                                tie_stop = True
                            if sp.find('next') is not None:
                                tie_start = True
                    if el.find('Grace') is not None or any(c.tag.startswith('Grace') or c.tag in ('acciaccatura', 'appoggiatura') for c in el):
                        flags.append('grace'); continue
                    if len(notes) > 1:
                        flags.append('stack')
                    if tie_stop:
                        evs.append({'k': 't', 'q': q, 'text': '-:' + num(q), 'midi': midi})
                    else:
                        evs.append({'k': 'n', 'q': q, 'text': spell(midi, nn.findtext('tpc')) + ':' + num(q), 'midi': midi})
                total += q
                pos += q
        for e in evs:
            if e['text'].endswith(':1'):
                e['text'] = e['text'][:-2]
        info['measures'].append({'n': str(mnum), 'implicit': 'len' in m.attrib, 'sum': round(total, 4), 'meter': meter, 'fifths': fifths,
                                 'text': ' '.join(e['text'] for e in evs), 'chords': chords, 'flags': flags,
                                 'kinds': [e['k'] for e in evs], 'q': [round(e['q'], 4) for e in evs],
                                 'heads': merged_heads(evs)})
    info['fifths'] = fifths
    return info


if __name__ == '__main__':
    sys.stdout.reconfigure(encoding='utf-8')
    i = read(sys.argv[1])
    print(i['title'], i['parts'])
    for m in i['measures']:
        print(m['n'], m['meter'], 'k%+d' % m['fifths'], m['sum'], ','.join(m['flags']), '|', m['text'], '|', ' '.join('%s@%s' % (c, o) for o, c in m['chords']))
