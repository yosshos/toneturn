"""A second, independent reading of a typeset PDF: the engraver's own vector glyphs (SMuFL music font) and lines.

The IMSLP editions used here were exported from Dorico / MuseScore with the music font embedded as text, so every
notehead, clef, accidental and time-signature digit is a glyph with an exact position, and the staff lines and barlines
are vector lines. From these we read, per system and staff, the bars and the noteheads in each bar with their pitch
(clef + key signature + accidentals carried to the barline) and head kind (whole / half / black). Rhythm is not read
(no beams / flags), so this reading checks pitches, bar count and head kinds; the bar-sum check covers rhythm.

Never executes anything from the PDF: PyMuPDF only parses it."""
import re
from collections import defaultdict

import pymupdf

# SMuFL code points (Bravura standard and the Dorico alternates seen in these files)
HEAD = {0xE0A2: 'whole', 0xE0A3: 'half', 0xE0A4: 'black', 0xF4BC: 'whole', 0xF4BD: 'half', 0xF4BE: 'black'}
ACC = {0xE260: -1, 0xE261: 0, 0xE262: 1, 0xE263: 2, 0xE264: -2}
CLEF_G, CLEF_F = 0xE050, 0xE062
TIME_DIGITS = {0xE080 + i: i for i in range(10)}
TIME_COMMON, TIME_CUT = 0xE08A, 0xE08B
RESTS = set(range(0xE4E0, 0xE4F0))
DOT = 0xE1E7
STACC = {0xE4A2, 0xE4A3}
ACCENT = {0xE4A0, 0xE4A1}
OTTAVA = {0xE510, 0xE511, 0xE512, 0xE513, 0xE514, 0xE515, 0xE516, 0xE517, 0xE518, 0xE519, 0xE51A, 0xE51B, 0xE51C, 0xE51D}
STEPS = 'CDEFGAB'


# Editions whose embedded music font has no character map (glyph ids only): the ids were identified by eye from a
# contact sheet of every id's first occurrence (Burgmüller Op. 100, Zhang 2024, FinaleMaestro + Bravura subsets,
# PDF pages 25–37). Ids not listed (flags, dynamics, articulations, dots, brace …) are not needed here.
GID_MAPS = {
    'czerny849': {},  # MuseScore 3.5 (MScore font): SMuFL code points in the text layer, no glyph-id map needed
    'burgmuller100': {
        ('FinaleMaestro', 2): 0xE0A4, ('FinaleMaestro', 3): 0xE0A2, ('FinaleMaestro', 10): 0xE0A3,
        ('FinaleMaestro', 5): 0xE062, ('FinaleMaestro', 6): 0xE050,
        ('Bravura', 1): 0xE050, ('Bravura', 2): 0xE062,
        ('FinaleMaestro', 9): 0xE262, ('FinaleMaestro', 13): 0xE260, ('FinaleMaestro', 15): 0xE261,
        ('FinaleMaestro', 7): 0xE084, ('FinaleMaestro', 34): 0xE083, ('FinaleMaestro', 29): 0xE086, ('FinaleMaestro', 30): 0xE088,
        ('FinaleMaestro', 32): 0xE08A,
        ('FinaleMaestro', 8): 0xE4E5, ('FinaleMaestro', 12): 0xE4E6, ('FinaleMaestro', 16): 0xE4E4, ('FinaleMaestro', 18): 0xE4E3,
        ('FinaleMaestro', 43): 0xE4E7,
        ('FinaleMaestro', 27): 0xE1E7, ('FinaleMaestro', 22): 0xE4A2, ('FinaleMaestro', 26): 0xE4A0,
        # flags (read from the stem ends, 2026-12-19): 19 / 21 eighth up / down, 42 / 44 sixteenth up / down; 36 the italic
        # tuplet 3; 20 the staccato dot under a head
        ('FinaleMaestro', 19): 0xE240, ('FinaleMaestro', 21): 0xE241, ('FinaleMaestro', 42): 0xE242, ('FinaleMaestro', 44): 0xE243,
        ('FinaleMaestro', 36): 0xE883, ('FinaleMaestro', 20): 0xE4A3, ('FinaleMaestro', 11): 0xE044,
        ('FinaleMaestro', 35): 0xE511, ('FinaleMaestro', 38): 0xE511, ('FinaleMaestro', 39): 0xE511, ('FinaleMaestro', 40): 0xE511,
    },
}


def glyphs(page, gidmap=None):
    """Every music-font glyph: (code, x, y, size). x / y = the glyph origin (SMuFL: the baseline = the staff position)."""
    if gidmap:
        out = []
        for s in page.get_texttrace():
            font = s['font'].split('+')[-1]
            for ch in s['chars']:
                cp = gidmap.get((font, ch[1]))
                if cp is not None:
                    out.append((cp, ch[2][0], ch[2][1], s['size']))
        return out
    out = []
    for b in page.get_text('rawdict')['blocks']:
        for line in b.get('lines', []):
            for s in line['spans']:
                for c in s['chars']:
                    o = ord(c['c'])
                    if 0xE000 <= o <= 0xF8FF:
                        out.append((o, c['origin'][0], c['origin'][1], s['size']))
    return out


def lines(page):
    """Horizontal (y, x0, x1) and vertical (x, y0, y1, width) line segments (lines and thin filled rectangles)."""
    hs, vs = [], []
    for g in page.get_drawings():
        w = g.get('width') or 0
        for it in g['items']:
            if it[0] == 'l':
                a, b = it[1], it[2]
                if abs(a.y - b.y) < 0.25 and abs(a.x - b.x) > 20:
                    hs.append((a.y, min(a.x, b.x), max(a.x, b.x)))
                elif abs(a.x - b.x) < 0.25 and abs(a.y - b.y) > 5:
                    vs.append((a.x, min(a.y, b.y), max(a.y, b.y), w))
            elif it[0] == 're':
                r = it[1]
                if r.height < 1.2 and r.width > 20:
                    hs.append(((r.y0 + r.y1) / 2, r.x0, r.x1))
                elif r.width < 6 and r.height > 5:
                    vs.append(((r.x0 + r.x1) / 2, r.y0, r.y1, r.width))
            elif it[0] == 'qu':
                q = it[1].rect
                if q.height < 1.2 and q.width > 20:
                    hs.append(((q.y0 + q.y1) / 2, q.x0, q.x1))
                elif q.width < 6 and q.height > 5:
                    vs.append(((q.x0 + q.x1) / 2, q.y0, q.y1, q.width))
    return hs, vs


def staves(page):
    """5-line staves, top to bottom: dict(top, bottom, space, x0, x1)."""
    hs, _ = lines(page)
    rows = defaultdict(list)
    for y, x0, x1 in hs:
        rows[round(y, 1)].append((x0, x1))
    ys = sorted(rows)
    # merge rows closer than 0.3pt
    merged = []
    for y in ys:
        if merged and y - merged[-1][0] < 0.3:
            merged[-1][1].extend(rows[y])
        else:
            merged.append([y, list(rows[y])])
    # keep long rows (staff lines span most of the system width)
    def longest_run(segs):
        best, cur = None, None
        for a, b in sorted(segs):
            if cur and a <= cur[1] + 0.5:
                cur[1] = max(cur[1], b)
            else:
                cur = [a, b]
            if best is None or cur[1] - cur[0] > best[1] - best[0]:
                best = list(cur)
        return best

    # a staff line is one long contiguous run (beams are short pieces at the same height)
    long_rows = []
    for y, segs in merged:
        run = longest_run(segs)
        if run[1] - run[0] > 250:
            long_rows.append((y, run[0], run[1]))
    # the staff space: the most common gap between neighbouring long rows
    from collections import Counter
    gaps = Counter(round(long_rows[k + 1][0] - long_rows[k][0], 1) for k in range(len(long_rows) - 1))
    cands = [g for g, _ in gaps.most_common() if 2.5 < g < 12]
    if not cands:
        return []
    sp0 = cands[0]
    out = []
    used = set()
    for i, (y, a, b) in enumerate(long_rows):
        if i in used:
            continue
        five = [i]
        for k in range(1, 5):
            j = next((j for j in range(i + 1, len(long_rows)) if j not in used and abs(long_rows[j][0] - (y + k * sp0)) < 0.35), None)
            if j is None:
                break
            five.append(j)
        if len(five) == 5:
            rows = [long_rows[j] for j in five]
            used.update(five)
            out.append(dict(top=rows[0][0], bottom=rows[4][0], space=(rows[4][0] - rows[0][0]) / 4, x0=min(r[1] for r in rows), x1=max(r[2] for r in rows)))
    return out


def systems(page, per=2):
    """Piano systems: staff pairs joined by the system's start line (a vertical line at the staff start that runs
    from the upper staff's top to the lower staff's bottom). A staff without a partner raises: the page layout is
    not the one this reader knows."""
    st = staves(page)
    _, vs = lines(page)
    out, k = [], 0
    while k < len(st):
        a = st[k]
        b = st[k + 1] if k + 1 < len(st) else None
        joined = False
        if b is not None:
            near = [(y0, y1) for x, y0, y1, w in vs if abs(x - a['x0']) < 1.5]
            near.sort()
            lo, hi = None, None
            for y0, y1 in near:
                if hi is not None and y0 <= hi + 1.0:
                    hi = max(hi, y1)
                else:
                    if lo is not None and lo <= a['top'] + 0.5 and hi >= b['bottom'] - 0.5:
                        break
                    lo, hi = y0, y1
            joined = lo is not None and lo <= a['top'] + 0.5 and hi >= b['bottom'] - 0.5
        if not joined:
            raise ValueError(f'staff at y={a["top"]:.1f} is not joined to a second staff')
        out.append([a, b])
        k += 2
    return out


def labels(page, font_size=15.0, xmax=60):
    """Piece numbers printed at the left of a system (Op. 599 layout): [(number, y_center)]."""
    out = []
    for b in page.get_text('dict')['blocks']:
        for line in b.get('lines', []):
            for s in line['spans']:
                t = s['text'].strip()
                if re.fullmatch(r'\d{1,3}', t) and abs(s['size'] - font_size) < 0.6 and s['bbox'][0] < xmax and not (s['flags'] & 2):
                    out.append((int(t), (s['bbox'][1] + s['bbox'][3]) / 2))
    return out


def _diatonic(step, octave):
    return octave * 7 + STEPS.index(step)


def _from_diatonic(d):
    return STEPS[d % 7], d // 7


# The lines a key signature's signs stand on, in order (diatonic number: octave * 7 + step; C = 0): sharps F C G D A E B, flats B E A D G C F.
_SHARPS_G = [_diatonic(x, o) for x, o in (('F', 5), ('C', 5), ('G', 5), ('D', 5), ('A', 4), ('E', 5), ('B', 4))]
_FLATS_G = [_diatonic(x, o) for x, o in (('B', 4), ('E', 5), ('A', 4), ('D', 5), ('G', 4), ('C', 5), ('F', 4))]
_SHARPS_F = [d - 14 for d in _SHARPS_G]  # the bass clef's signature stands two octaves lower
_FLATS_F = [d - 14 for d in _FLATS_G]


def _ksig_positions_ok(run, clefs, top_of_staff, sp):
    """A run of accidentals after a barline is a key change only if its sharps / flats stand on a key signature's lines
    (the first n of the order for the clef in force); naturals (cancelling the old key) may stand on any of those lines."""
    for a in run:
        cl = [c for c in clefs if c[0] < a[1]]
        clef = cl[-1][1] if cl else (clefs[0][1] if clefs else 'G')
        d = (_diatonic('F', 5) if clef == 'G' else _diatonic('A', 3)) - round((a[2] - top_of_staff) / (sp / 2))
        if ACC[a[0]] == 0:
            if d not in (_SHARPS_G + _FLATS_G if clef == 'G' else _SHARPS_F + _FLATS_F):
                return False
    for sign, order_g, order_f in ((1, _SHARPS_G, _SHARPS_F), (-1, _FLATS_G, _FLATS_F)):
        mine = [a for a in run if ACC[a[0]] == sign]
        if not mine:
            continue
        ds = []
        for a in mine:
            cl = [c for c in clefs if c[0] < a[1]]
            clef = cl[-1][1] if cl else (clefs[0][1] if clefs else 'G')
            ds.append((_diatonic('F', 5) if clef == 'G' else _diatonic('A', 3)) - round((a[2] - top_of_staff) / (sp / 2)))
            order = order_g if clef == 'G' else order_f
        if sorted(ds) != sorted(order[:len(ds)]):
            return False
    return True


SEMI = {'C': 0, 'D': 2, 'E': 4, 'F': 5, 'G': 7, 'A': 9, 'B': 11}
SHARP_ORDER = 'FCGDAEB'


def key_alter(fifths, step):
    if fifths > 0 and step in SHARP_ORDER[:fifths]:
        return 1
    if fifths < 0 and step in SHARP_ORDER[::-1][:-fifths]:
        return -1
    return 0


def dashed_lines(page):
    """The pieces of an octave-shift line: dashed horizontal segments (y, x0, x1) and short solid vertical ones
    (x, y0, y1) — the end hooks."""
    hs, vs = [], []
    for g in page.get_drawings():
        dashed = bool(re.search(r'\[\s*[0-9.]', g.get('dashes') or ''))
        for it in g['items']:
            if it[0] != 'l':
                continue
            a, b = it[1], it[2]
            if dashed and abs(a.y - b.y) < 0.25 and abs(a.x - b.x) > 2:
                hs.append((a.y, min(a.x, b.x), max(a.x, b.x)))
            elif abs(a.x - b.x) < 0.25 and 2 < abs(a.y - b.y) < 12:
                vs.append((a.x, min(a.y, b.y), max(a.y, b.y)))
    return hs, vs


OTT_15 = {0xE514, 0xE515, 0xE516, 0xE51D}
OTT_ALTA = {0xE511, 0xE515}
OTT_BASSA = {0xE512, 0xE513, 0xE516, 0xE51C, 0xE51D}


def ottava_spans(system, band, olines, sp, x_end, warn):
    """The system's octave-shift lines as the engraver drew them: the mark (8va, 15ma, 8vb … or a "(8)" continuation at
    the system start), its dashed line and the end hook. → [dict(staff 1|2, semis drawn→sounding, x0, x1, cont_in,
    cont_out)]: the notes of that staff whose heads stand from x0 to x1 sound `semis` away from where they are drawn.
    A mark this reader cannot place (no line, no hook before the system's end, 22ma, an unclear staff) is a warning."""
    hs, vs = olines
    marks = sorted((g for g in band if g[0] in OTTAVA), key=lambda g: g[1])
    groups = []
    for g in marks:
        if groups and g[1] - groups[-1][-1][1] < 2.5 * sp and abs(g[2] - groups[-1][-1][2]) < 0.5 * sp:
            groups[-1].append(g)
        else:
            groups.append([g])
    out = []
    top, bot = system[0]['top'], system[-1]['bottom']
    for grp in groups:
        codes = {g[0] for g in grp}
        gx, gy = grp[0][1], grp[0][2]
        if codes & {0xE517, 0xE518, 0xE519}:
            warn.append(f'a 22ma / 22mb line at x {gx:.0f} (not read)')
            continue
        semis = 24 if codes & OTT_15 else 12
        if gy < top:
            staff, sign = 1, (-1 if codes & OTT_BASSA else 1)
        elif gy > bot:
            staff, sign = 2, (1 if codes & OTT_ALTA else -1)
        elif codes & OTT_ALTA:
            staff, sign = 2, 1
        elif codes & OTT_BASSA:
            staff, sign = 1, -1
        else:
            warn.append(f'an octave mark between the staves at x {gx:.0f}: which staff is unclear')
            continue
        if (sign > 0 and gy > bot) or (sign < 0 and gy < top):
            warn.append(f'an octave mark at x {gx:.0f} on the unusual side of its staff')
            continue
        last = grp[-1][1]
        cands = sorted(l for l in hs if last < l[1] < last + 5 * sp and abs(l[0] - gy) < 3 * sp)
        if not cands:
            warn.append(f'an octave mark at x {gx:.0f} without its dashed line')
            continue
        y, _, xe = min(cands, key=lambda l: l[1])
        # the line may be drawn in pieces at the same height
        grown = True
        while grown:
            grown = False
            for l in hs:
                if abs(l[0] - y) < 0.3 and xe < l[2] and l[1] <= xe + 1.5 * sp:
                    xe, grown = l[2], True
        hook = any(abs(v[0] - xe) < 0.8 and (abs(v[1] - y) < 0.8 or abs(v[2] - y) < 0.8) for v in vs)
        cont_out = xe >= x_end - 1.5
        if not hook and not cont_out:
            warn.append(f'an octave line at x {gx:.0f}..{xe:.0f} ends without a hook before the system end')
            continue
        out.append(dict(staff=staff, semis=sign * semis, x0=gx, x1=xe, cont_in=0xE51A in codes, cont_out=cont_out and not hook))
    return out


def read_system(page, system, gl=None, vlines=None, all_staves=None, olines=None):
    """One system → dict(bars=[{staff: [(midi, kind, grace, x)]}], key=[fifths at start per staff], time=(n, d) or None,
    clefs, ottava, ottavas, warnings). Bars are delimited by barlines (vertical lines spanning a staff top to bottom).
    midi is the written pitch (an octave-shift line does not change it: see ottavas)."""
    gl = glyphs(page) if gl is None else gl
    if vlines is None:
        _, vlines = lines(page)
    top, bot = system[0]['top'], system[-1]['bottom']
    sp = system[0]['space']
    x0, x1 = system[0]['x0'], system[0]['x1']
    warn = []
    # barlines: vertical lines that cover each staff top..bottom (within 0.4 pt)
    bx = []
    # join the segments of one barline drawn piecewise (staff by staff) at the same x
    segs = sorted((x, y0, y1) for x, y0, y1, w in vlines if x0 - 1 <= x <= x1 + 1 and y1 >= top - 2 and y0 <= bot + 2)
    groups = []
    for s_ in segs:
        if groups and s_[0] - groups[-1][-1][0] < 0.15:
            groups[-1].append(s_)
        else:
            groups.append([s_])
    joined = []
    for g_ in groups:
        run = None
        for x, y0, y1 in sorted(g_, key=lambda t: t[1]):
            if run and y0 <= run[2] + 1.0:
                run[2] = max(run[2], y1)
            else:
                run = [x, y0, y1]
                joined.append(run)
    for x, y0, y1 in joined:
        if all(y0 <= s['top'] + 0.4 and y1 >= s['bottom'] - 0.4 for s in system):
            bx.append(x)
    bx.sort()
    bars_x = []
    for x in bx:
        if bars_x and x - bars_x[-1][-1] < 1.6 * sp:  # thin + thick of a double / repeat barline
            bars_x[-1].append(x)
        else:
            bars_x.append([x])
    barlines = [(min(g), max(g)) for g in bars_x]
    # glyphs in this system's band
    band = [g for g in gl if top - 8 * sp <= g[2] <= bot + 8 * sp and x0 - 2 * sp <= g[1] <= x1 + 2 * sp]

    page_staves = all_staves if all_staves is not None else staves(page)

    def staff_of(y):
        # the nearest staff on the whole page; -1 when that staff is not in this system
        best = min(page_staves, key=lambda st: abs(y - (st['top'] + st['bottom']) / 2))
        for k, st in enumerate(system):
            if abs(st['top'] - best['top']) < 0.5:
                return k
        return -1

    normal = max((g[3] for g in band if g[0] in HEAD), default=0)
    out = dict(bars=[], key=[], time=None, clefs=[], ottava=False, ottavas=[], warnings=warn, barlines=barlines, x0=x0, x1=x1, space=sp)
    if any(g[0] in OTTAVA for g in band):
        out['ottava'] = True
        # only the marks nearer to this system's staves than to any other staff on the page
        mine = [g for g in band if g[0] in OTTAVA and staff_of(g[2]) != -1]
        out['ottavas'] = ottava_spans(system, mine, dashed_lines(page) if olines is None else olines, sp, x1, warn)
    per_staff = []
    acc_x = [[g[1] for g in band if g[0] in ACC and staff_of(g[2]) == j] for j in range(len(system))]
    for k, s in enumerate(system):
        mine = [g for g in band if staff_of(g[2]) == k]
        clefs = sorted([(g[1], 'G' if g[0] == CLEF_G else 'F', g[2]) for g in mine if g[0] in (CLEF_G, CLEF_F)])
        heads = sorted([g for g in mine if g[0] in HEAD])
        accs = sorted([g for g in mine if g[0] in ACC])
        times = sorted([g for g in mine if g[0] in TIME_DIGITS or g[0] in (TIME_COMMON, TIME_CUT)])
        rests = [g for g in mine if g[0] in RESTS]
        out['clefs'].append([(round(x, 1), c) for x, c, _ in clefs])
        if not clefs or clefs[0][0] > x0 + 6 * sp:
            warn.append(f'staff {k + 1}: no clef at the system start')
        # clef positions must be the standard ones (G on line 2, F on line 4)
        for x, c, y in clefs:
            want = s['bottom'] - sp if c == 'G' else s['top'] + sp
            if abs(y - want) > 0.3 * sp:
                warn.append(f'staff {k + 1}: {c} clef at an unusual line')
        # accidentals: attached to the first head to their right on the same staff position (within 4 spaces)
        def pos(y):
            return round((y - s['top']) / (sp / 2))  # 0 = top line, 8 = bottom line, +1 = one step down

        head_pos = [(g[1], pos(g[2]), g) for g in heads]
        attached, keyish = {}, []
        # right to left: an accidental is attached when its head is close (< 2.2 spaces), or further left in a stacked
        # column (< 5 spaces) when an attached accidental of the same chord lies between them
        att_x = []
        # the key signature: the run of accidentals right after the first clef, each within 1.7 spaces of the one before, one
        # sign (a flat standing close to the first note is a key-signature flat, not that note's accidental)
        sig_ids, run_end, run_sign = set(), None, None
        for a in sorted(accs, key=lambda a: a[1]):
            if not clefs or a[1] < clefs[0][0] or (heads and a[1] > min(h_[1] for h_ in heads) - 0.2 * sp):
                continue
            # a key signature stands in the same column on every staff of the system: an accidental with no partner on the
            # other staff is a note's accidental (a first note right after the clef), not part of the signature
            if len(system) > 1 and not any(abs(a[1] - x_) < 0.8 * sp for j, xs in enumerate(acc_x) if j != k for x_ in xs):
                continue
            if run_end is None:
                if a[1] - clefs[0][0] < 6 * sp:
                    sig_ids.add(id(a))
                    run_end, run_sign = a[1], ACC[a[0]]
            elif a[1] - run_end <= 1.7 * sp and ACC[a[0]] == run_sign:
                sig_ids.add(id(a))
                run_end = a[1]
        # a key change in mid-system: the same kind of run right after a barline, before the next head
        kc_runs = []
        for (blo, bhi) in barlines:
            if bhi <= x0 + 0.5 * sp:
                continue
            nxt = [h for h in heads if h[1] > bhi]
            lim = nxt[0][1] - 0.2 * sp if nxt else x1
            run, end_ = [], None
            for a in sorted(accs, key=lambda a: a[1]):
                if a[1] <= bhi or a[1] >= lim:
                    continue
                # as for the system-start signature: a key change stands in the same column on every staff; an accidental with no
                # partner on the other staff is the first note's own sign (after a start-repeat barline, say)
                if len(system) > 1 and not any(abs(a[1] - x_) < 0.8 * sp for j, xs in enumerate(acc_x) if j != k for x_ in xs):
                    continue
                if not run:
                    if a[1] - bhi < 3.5 * sp:
                        run, end_ = [a], a[1]
                elif a[1] - end_ <= 1.7 * sp:
                    run.append(a)
                    end_ = a[1]
            if run and not _ksig_positions_ok(run, clefs, top_of_staff=s['top'], sp=sp):
                run = []  # not a key signature's pattern of lines (a note's courtesy sign on the bar's first note, say)
            if run:
                sharps = sum(1 for a in run if ACC[a[0]] == 1)
                flats = sum(1 for a in run if ACC[a[0]] == -1)
                kc_runs.append((run[0][1], sharps - flats, [id(a) for a in run]))
                sig_ids.update(id(a) for a in run)
        kc_ids = {i_ for r_ in kc_runs for i_ in r_[2]}
        for a in sorted(accs, key=lambda a: -a[1]):
            if id(a) in sig_ids:
                keyish.append(a)
                continue
            ap = pos(a[2])
            cand = [h for h in head_pos if h[1] == ap and 0 < h[0] - a[1] < 5 * sp]
            h = min(cand, key=lambda h: h[0]) if cand else None
            ok = h is not None and (h[0] - a[1] < 2.6 * sp or any(a[1] < x < h[0] for x in att_x))
            if ok:
                attached.setdefault(id(h[2]), ACC[a[0]])
                att_x.append(a[1])
            else:
                keyish.append(a)
        keyish.sort()
        # key signature at the system start: the unattached accidentals before the first head / time signature
        first_head_x = min(h_[1] for h_ in heads) if heads else x1  # heads sort by glyph code first, not by x
        start_key = [a for a in keyish if a[1] < first_head_x and (not barlines or a[1] < barlines[0][0] or barlines[0][0] < x0 + 2 * sp)]
        fifths = 0
        if start_key:
            vals = {ACC[a[0]] for a in start_key}
            if len(vals) > 1:
                vals.discard(0)  # naturals cancelling the key before, then the new signature
            if vals == {1}:
                fifths = sum(1 for a in start_key if ACC[a[0]] == 1)
            elif vals == {-1}:
                fifths = -sum(1 for a in start_key if ACC[a[0]] == -1)
            elif vals == {0}:
                fifths = 0  # only naturals: the key cancelled to none
            else:
                warn.append(f'staff {k + 1}: mixed key-signature accidentals')
        out['key'].append(fifths)
        out.setdefault('key_changes', []).append([(x_, f_) for x_, f_, _ in kc_runs])
        others = [a for a in keyish if a not in start_key and id(a) not in kc_ids]
        # unattached accidentals elsewhere: a key change (after a barline) or a courtesy key at the end; recorded
        key_changes = []
        for a in others:
            if a[1] > x1 - 4 * sp:
                continue
            key_changes.append(a)
        if key_changes:
            warn.append(f'staff {k + 1}: {len(key_changes)} accidentals not next to a head (key change or a missed head)')
        if times:
            digs = [g for g in times if g[0] in TIME_DIGITS]
            if any(g[0] == TIME_COMMON for g in times):
                t = (4, 4)
            elif any(g[0] == TIME_CUT for g in times):
                t = (2, 2)
            elif digs:
                xs = digs[0][1]
                col = [g for g in digs if abs(g[1] - xs) < 2 * sp]
                upper = [g for g in col if g[2] < (s['top'] + s['bottom']) / 2]
                lower = [g for g in col if g[2] >= (s['top'] + s['bottom']) / 2]
                num = int(''.join(str(TIME_DIGITS[g[0]]) for g in sorted(upper, key=lambda g: g[1])) or 0)
                den = int(''.join(str(TIME_DIGITS[g[0]]) for g in sorted(lower, key=lambda g: g[1])) or 0)
                t = (num, den)
            else:
                t = None
            if k == 0:
                out['time'] = t
            if len({round(g[1]) for g in times}) > 2 and len(times) > 2:
                warn.append(f'staff {k + 1}: more than one time signature in the system')
        dots = [g for g in mine if g[0] == DOT]
        staccs = [g for g in mine if g[0] in STACC]
        accents = [g for g in mine if g[0] in ACCENT]

        def mark_of(marks, hx, hy):
            # an articulation sits over / under the head column (same x), the nearest head of the column within 4 spaces
            for m in marks:
                if abs(m[1] - hx) < 1.2 * sp and abs(m[2] - hy) < 4.5 * sp:
                    col = [h for h in heads if abs(h[1] - hx) < 1.2 * sp]
                    near = min(col, key=lambda h: abs(h[2] - m[2]))
                    if abs(near[2] - m[2]) < 4.5 * sp:
                        return True
            return False

        # pitch of each head
        notes = []
        for hx, hp, g in head_pos:
            cl = [c for c in clefs if c[0] < hx]
            clef = cl[-1][1] if cl else (clefs[0][1] if clefs else 'G')
            top_d = _diatonic('F', 5) if clef == 'G' else _diatonic('A', 3)
            d = top_d - hp
            step, octv = _from_diatonic(d)
            ndots = sum(1 for dt in dots if 0.5 * sp < dt[1] - hx < 4.0 * sp and abs(dt[2] - g[2]) <= 0.8 * sp)
            notes.append(dict(x=hx, d=d, step=step, octave=octv, kind=HEAD[g[0]], grace=g[3] < 0.8 * normal, acc=attached.get(id(g)), y=g[2],
                              dot=ndots > 0, stacc=mark_of(staccs, hx, g[2]), accent=mark_of(accents, hx, g[2])))
        per_staff.append((notes, rests))
    # bars: intervals between barlines; the first interval starts at the staff start
    edges = [x0] + [b[0] for b in barlines if b[0] > x0 + 0.5 * sp]
    rights = [b[1] for b in barlines if b[0] > x0 + 0.5 * sp]
    intervals = []
    for i in range(len(edges) - 1):
        lo = edges[i] if i == 0 else rights[i - 1]
        intervals.append((lo, edges[i + 1]))
    # trailing part after the last barline (courtesy signs): only if it holds heads
    if rights and x1 - rights[-1] > 2 * sp:
        intervals.append((rights[-1], x1 + sp))
    bar_fifths = []
    for lo, hi in intervals:
        bar = {}
        content = False
        for k, (notes, rests) in enumerate(per_staff):
            fifths = out['key'][k]
            for kx, kf in out['key_changes'][k]:
                if kx < lo + 0.0 or kx < hi and kx >= lo - 1.0 * sp and kx < lo + 3.5 * sp:
                    pass
            ks_ = [kf for kx, kf in out['key_changes'][k] if kx < hi - 0.5 * sp]
            if ks_:
                fifths = ks_[-1]
            bar_fifths.append(fifths) if k == 0 else None
            carried = {}
            got = []
            for n in notes:
                if lo <= n['x'] < hi:
                    content = True
                    if n['acc'] is not None:
                        carried[n['d']] = n['acc']
                    alter = carried.get(n['d'], key_alter(fifths, n['step']))
                    midi = 12 * (n['octave'] + 1) + SEMI[n['step']] + alter
                    got.append((midi, n['kind'], n['grace'], n['x'], n['y'], n['dot'], n['stacc'], n['accent']))
            if any(lo <= r[1] < hi for r in rests):
                content = True
            bar[k + 1] = got
        if content:
            out['bars'].append(bar)
            out.setdefault('intervals', []).append((lo, hi))
            out.setdefault('bar_keys', []).append(bar_fifths[-1] if bar_fifths else out['key'][0])
    return out


def open_pdf(path):
    return pymupdf.open(path)


def curves(page):
    """Bounding boxes of the curved paths (ties and slurs are drawn as filled Bézier shapes): [Rect]."""
    out = []
    for g in page.get_drawings():
        if any(it[0] == 'c' for it in g['items']):
            out.append(g['rect'])
    return out


def has_tie(curve_rects, x1, x2, y, sp):
    """A tie-like curve between a head at x1 and the next head at x2 (both at height y): starts near the first head,
    ends near the second, flat, and close to the heads' height. (A slur between the same two heads looks the same: a
    disagreement with the OMR then rejects the étude, it never admits one.)"""
    for r in curve_rects:
        if r.height > 2.2 * sp or r.width < 0.5 * (x2 - x1) or r.width < 0.8 * sp:
            continue
        if not (x1 - 0.8 * sp <= r.x0 <= x1 + 2.6 * sp):
            continue
        if not (x2 - 1.6 * sp <= r.x1 <= x2 + 1.8 * sp):
            continue
        if abs((r.y0 + r.y1) / 2 - y) < 2.2 * sp:
            return True
    return False
