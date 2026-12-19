"""Read the noteheads of one page of the Creole Jazz Band fake book (C treble PDF, Finale 'Inkpen2' font) as a second, independent reading:
per system and bar, the pitch of every full-size notehead (clef treble, key signature and bar accidentals applied) and its head kind
(black / half / whole). Rhythm beyond the head kind is not read. PyMuPDF only parses the PDF; nothing in it is executed.

usage: python -I scripts/standards-pd/cjbheads.py <book.pdf> <pdf page index (0-based)>   -> one line per system: bars of 'pitch:kind' lists"""
import sys
import pymupdf

BLACK, HALF, WHOLE = 0xF0CF, 0xF0FA, 0xF077
FLAT, SHARP, NAT = 0xF062, 0xF023, 0xF06E
LET = 'CDEFGAB'
KEY_FLATS = [6, 2, 5, 1, 4, 0, 3]   # staff steps (0 = E4) of flats B E A D G C F from the top in treble: B4 E5 A4 D5 G4 C5 F4 -> step index
# staff step: 0 = E4 (bottom line), 2 = G4, 4 = B4 ... diatonic index = step + 2 (E=2)
FLAT_ORDER = ['B', 'E', 'A', 'D', 'G', 'C', 'F']
SHARP_ORDER = ['F', 'C', 'G', 'D', 'A', 'E', 'B']


def step_name(step):
    d = step + 2  # E4 = diatonic 2 (C4 = 0)
    return LET[d % 7], 4 + d // 7


def page_systems(page):
    t = page.get_text('rawdict')
    glyphs = []
    chordspans = []
    for b in t['blocks']:
        for l in b.get('lines', []):
            for s in l['spans']:
                if s['font'] == 'Inkpen2':
                    for ch in s['chars']:
                        glyphs.append((ord(ch['c']), ch['origin'][0], ch['origin'][1], s['size']))
                elif s['font'] == 'Inkpen2Chords':
                    txt = ''.join({0xA8: 'b', 0xB7: '#'}.get(ord(c['c']), c['c']) for c in s['chars'])
                    chordspans.append((s['chars'][0]['origin'][0], s['chars'][0]['origin'][1], txt))
    dr = page.get_drawings()
    ys = sorted({round(it[1].y, 2) for x in dr for it in x['items'] if it[0] == 'l' and abs(it[1].y - it[2].y) < 0.01 and abs(it[1].x - it[2].x) > 100})
    staves, cur = [], []
    for y in ys:
        if cur and y - cur[-1] > 8:
            staves.append(cur); cur = []
        cur.append(y)
    if cur:
        staves.append(cur)
    staves = [s for s in staves if len(s) == 5]
    vlines = [(round(it[1].x, 2), min(it[1].y, it[2].y), max(it[1].y, it[2].y)) for x in dr for it in x['items'] if it[0] == 'l' and abs(it[1].x - it[2].x) < 0.01]
    out = []
    for s in staves:
        top, bot = s[0], s[4]
        sp = (bot - top) / 8.0  # one diatonic step
        raw = sorted({x for x, a, b in vlines if abs(a - top) < 0.6 and abs(b - bot) < 0.6})
        bars = []
        for x in raw:
            if bars and x - bars[-1] < 8:
                bars[-1] = x
            else:
                bars.append(x)
        gl = [g for g in glyphs if top - 25 < g[2] < bot + 25]
        # key signature: accidentals before the first note head of the system
        heads = [g for g in gl if g[0] in (BLACK, HALF, WHOLE) and g[3] > 18]
        first_x = min([h[1] for h in heads], default=1e9)
        first_bar = bars[1] if len(bars) > 1 else 1e9
        key = {}
        sig = [g for g in gl if g[0] in (FLAT, SHARP) and g[1] < min(first_x, first_bar) - 1 and g[3] > 18]
        # the key signature sits left of the time signature digits; the system's first accidentals before any head are the signature
        for g in sorted(sig, key=lambda g: g[1]):
            st = round((bot - g[2]) / sp)
            nm, _ = step_name(st)
            key[nm] = 1 if g[0] == SHARP else -1
        bars = [0.0] + bars
        ch = [(x, txt) for x, y, txt in chordspans if top - 60 < y < top]
        out.append({'top': top, 'bot': bot, 'sp': sp, 'bars': bars, 'glyphs': gl, 'key': key, 'chords': ch})
    return out


def read_system(S):
    top, bot, sp, bars = S['top'], S['bot'], S['sp'], S['bars']
    heads = [g for g in S['glyphs'] if g[0] in (BLACK, HALF, WHOLE) and g[3] > 18]
    accs = [g for g in S['glyphs'] if g[0] in (FLAT, SHARP, NAT) and g[3] > 18]
    heads.sort(key=lambda g: g[1])
    first_bar_idx = 0
    res = []
    edges = bars + [1e9]
    # bars between consecutive barlines
    for bi in range(len(bars) - 1 if len(bars) > 1 else 0):
        a, b = bars[bi], bars[bi + 1]
        hs = [h for h in heads if a < h[1] < b]
        used = set()
        carried = {}
        notes = []
        # group chord stacks (same x)
        xs = {}
        for h in hs:
            xs.setdefault(round(h[1], 0), []).append(h)
        for x in sorted(xs):
            stack = xs[x]
            h = min(stack, key=lambda g: g[2])  # top note
            st = round((bot - h[2]) / sp)
            nm, octv = step_name(st)
            # accidental immediately left on the same step
            acc = None
            for i, ac in enumerate(accs):
                if i in used:
                    continue
                if 0 < h[1] - ac[1] < 16 and abs(round((bot - ac[2]) / sp) - st) <= 0 and a < ac[1]:
                    acc = ac; used.add(i); break
            keyname = (nm, octv)
            if acc is not None:
                carried[keyname] = {FLAT: -1, SHARP: 1, NAT: 0}[acc[0]]
            alt = carried.get(keyname, S['key'].get(nm, 0))
            kind = {BLACK: 'b', HALF: 'h', WHOLE: 'w'}[h[0]]
            notes.append((nm + {1: '#', -1: 'b', 0: ''}[alt] + str(octv), kind, len(stack)))
        res.append(notes)
    return res


def bar_chords(S):
    bars = S['bars']
    return [[t for x, t in sorted(S['chords']) if bars[i] < x + 6 and x + 6 < bars[i + 1]] for i in range(len(bars) - 1)]


if __name__ == '__main__':
    sys.stdout.reconfigure(encoding='utf-8')
    d = pymupdf.open(sys.argv[1])
    for si, S in enumerate(page_systems(d[int(sys.argv[2])])):
        print('system', si, 'key', S['key'], 'bars', len(S['bars']) - 1)
        for bi, b in enumerate(read_system(S)):
            print('  ', bi + 1, ' '.join('%s:%s' % (n, k) for n, k, c in b))
