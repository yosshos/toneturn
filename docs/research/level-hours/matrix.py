# v0.4: the melodic Harris model (owner 2026-12-24): FIGURE x ORNAMENT x SCALE (x hands / start / range).
# Computes the matrix (entry levels both ways), places every step, writes model04.json and adds sheets to piano-levels-final.xlsx.
# usage: python -I matrix.py <scratchpad> <outdir>
import json, re, sys
import openpyxl
from openpyxl.styles import Font, Alignment

SP, OUT = sys.argv[1], sys.argv[2]
m = json.load(open(OUT + '/model.json', encoding='utf-8'))
steps = {s['id']: s for s in json.load(open(SP + '/steps.json', encoding='utf-8'))}
FL = {q['id']: q['L1'] for q in m['rows'] if q['track'] == 'jazz' and not q.get('virtual')}
def lv(i):
    v = FL.get(i)
    if isinstance(v, int): return v
    return steps[i]['tier'] if i in steps else None

CAP = [1.8, 2.0, 2.2, 2.7, 3.3, 4.0, 4.8, 5.3, 5.9]   # PIANO_GRADE_NPS by level
FAM = ['major', 'minor', 'Mixolydian', 'Lydian dominant']
HSC = {'major': 'major 6th-dim', 'minor': 'minor 6th-dim', 'Mixolydian': 'dominant 7th-dim', 'Lydian dominant': '7b5-dim'}
HPLAIN = {'major': 3, 'minor': 4, 'Mixolydian': 4, 'Lydian dominant': 5}      # the Harris scale itself, met as a plain scale first
LD_PLAIN = 5                                                                  # Lydian dominant as a plain scale
# figure: (name, base level on plain major, arpeggio-like (x0.78), ids that already do it by family, ornaments allowed)
FIG = [
 ('scale, stepwise (2 octaves)', 2, False, {'plain': 'scales-* / k-sharm-1, -2', 'harris': 'harris-1 (major), harris-25 (minor), harris-26 (dominant, 7b5)'}, ()),
 ('3rds, broken', 3, False, {'plain': 'k-sharm-3 (major, modes), k-sharm-4 (minor)', 'harris': 'k-sharm-4 (Harris forms); k-harrisline-2 (a half step below each 3rd)'}, ('first', 'each')),
 ('1-2-3-5 cells from every degree', 3, False, {'plain': 'k-sharm-45 (major, modes), k-sharm-46 (harmonic, melodic minor)', 'harris': 'missing (M-H1)'}, ()),
 ('triad on every degree', 3, True, {'plain': 'k-sharm-7, k-sharm-8; harris-3 (dominant, in lines)', 'harris': 'k-sharm-8 (Harris forms)'}, ('first', 'each', 'enclosure')),
 ('7th chord on every degree', 4, True, {'plain': 'k-sharm-11, k-sharm-12; harris-4 (dominant, 3 to 9)', 'harris': 'k-sharm-12 (Harris forms: chord and diminished in turn)'}, ('first', 'each', 'enclosure')),
 ('7th chord, inversions broken', 5, True, {'plain': 'k-sharm-51 (major, modes), -52 (minor, Harris)', 'harris': 'k-sharm-52'}, ()),
 ('9th chord on every degree', 5, True, {'plain': 'k-sharm-47 (major, modes), -48 (minor)', 'harris': 'missing (M-H2)'}, ()),
 ('pivot (7th chord, upper notes an octave down)', 5, True, {'plain': 'harris-19 (maj7, m7, 7, m7b5)', 'harris': 'harris-20 (6 and diminished 7th), harris-21 (every chord tone, mirror)'}, ('first', 'each')),
 ('chromatic scale, scale degrees on the beats', 5, False, {'plain': 'k-harrisline-6 (major), -11 (dominant)', 'harris': 'k-harrisline-15 (minor 6th-dim); -19, -34 (two voices); k-hlfast-1 (at tempo)'}, ()),
]
OFF = {'none': 0, 'first': 1, 'each': 2, 'enclosure': 2}
ORN = {'first': 'a half step below the first note', 'each': 'a half step below each note', 'enclosure': 'enclosure (a half step below and a step above)'}
MISSING = {  # cells without an exercise today: (figure index, ornament, family|None) -> code
}
def plain_level(fi, orn, fam):
    name, base, arp, ids, ornaments = FIG[fi]
    l = base + OFF[orn]
    if fam == 'Lydian dominant': l = max(l + 1, LD_PLAIN + (0 if fi == 0 else 1))
    return min(l, 8)
def harris_level(fi, orn, fam, order):
    pl = plain_level(fi, orn, fam)
    if fam == 'Lydian dominant' and fi == 0: pl = LD_PLAIN
    l = max(pl + 1, HPLAIN[fam] + 1)
    if fi == 0: l = HPLAIN[fam]
    if order == 'B' and fi > 0: l = max(l, 5)       # chords of the scale (block, moving inversions, k-sharm-14 at L4) passed first
    return min(l, 8)

cells = []
for fi, (name, base, arp, ids, ornaments) in enumerate(FIG):
    for orn in ('none',) + tuple(ornaments):
        for fam in FAM:
            p = plain_level(fi, orn, fam)
            hA, hB = harris_level(fi, orn, fam, 'A'), harris_level(fi, orn, fam, 'B')
            nps = round(CAP[p] * (0.78 if arp else 1), 1)
            npsH = round(CAP[hA] * (0.78 if arp else 1), 1)
            cells.append(dict(figure=name, ornament=ORN.get(orn, 'none'), family=fam, harris_scale=HSC[fam], plain=p, harrisA=hA, harrisB=hB, nps=nps, npsH=npsH,
                              plain_ids=ids['plain'], harris_ids=ids['harris']))
json.dump(cells, open(OUT + '/matrix04.json', 'w', encoding='utf-8'), ensure_ascii=False)

# ------------------------------------------------------------------ placement of every step
PLACE = {}
def pl(ids, kind, where, why=''):
    for i in ids.split(): PLACE[i] = (kind, where, why)
# matrix cells
pl('harris-1 harris-25 harris-26', 'matrix', 'scale x Harris scale (plain)', 'the Harris scale met first as a plain scale')
pl('scales-30 scales-31 scales-38', 'matrix', 'scale x Harris scale, hands together / contrary (hands form)', 'merged into the scale steps; same figure, other hands')
pl('scales-40', 'matrix', 'scale x Harris scale, range form (formula pattern, 4 octaves)', 'range form')
pl('scales-39', 'matrix', '3rds broken x Harris scales, layout form (3rd, 6th and 10th apart)', 'layout form (two voices)')
pl('k-sharm-1 k-sharm-2', 'matrix', 'scale x plain (modes; harmonic, melodic minor; Harris scales)', '')
pl('k-sharm-3 k-sharm-4', 'matrix', '3rds broken x none', '')
pl('k-sharm-5 k-sharm-6', 'matrix', '3rds broken x none, hands form (together)', 'hands form')
pl('k-harrisline-2', 'matrix', '3rds broken x a half step below each note', 'the ABCs: ornament on the 3rds')
pl('k-sharm-45 k-sharm-46', 'matrix', '1-2-3-5 cells x none', '')
pl('k-sharm-7 k-sharm-8 harris-3', 'matrix', 'triad on every degree x none', '')
pl('k-sharm-11 k-sharm-12 harris-4', 'matrix', '7th chord on every degree x none', 'harris-4 = the dominant version with "3 to 9"')
pl('harris-5 harris-11 harris-2', 'matrix', '7th chord / scale: start and order forms (chord tones up, scale down from each chord tone)', 'start / order forms')
pl('k-harrisline-4', 'matrix', 'chord arpeggio (the three important ones) x none; UNVERIFIED which three', 'figure form; the three are not named in the docs checked')
pl('k-sharm-51 k-sharm-52', 'matrix', '7th chord, inversions broken x none', '')
pl('k-sharm-47 k-sharm-48', 'matrix', '9th chord on every degree x none', '')
pl('harris-19', 'matrix', 'pivot x none, plain scales (maj7, m7, 7, m7b5)', 'moved 7 to 5')
pl('harris-20', 'matrix', 'pivot x none, Harris scales (6, diminished 7th)', 'moved 7 to 6')
pl('harris-21', 'matrix', 'pivot x none, start form (every chord tone, mirror)', 'moved 8 to 7')
pl('k-harrisline-13', 'matrix', 'pivot x none, into the scale (the b7-major pivot)', 'form of the pivot')
pl('harris-6', 'matrix', 'ornament: a half step below the first note, enclosure (figure it wraps: CHECK in the generator)', 'ornament, not an idea')
pl('harris-16', 'matrix', 'ornament: a half step below the first note, in a progression (context form)', 'ornament in context')
pl('k-harrisline-6 k-harrisline-11 k-harrisline-15 k-harrisline-19 k-harrisline-34 k-hlfast-1 harris-17', 'matrix', 'chromatic scale on the beats (plain, dominant, minor 6th-dim; two voices; at tempo; runs between chord tones)', '')
# improvisation path: rules and lines (not the wrap)
pl('harris-14 harris-15 k-harrisline-3 k-harrisline-7 k-harrisline-12 k-harrisline-16 k-harrisline-33 k-hlfast-2 k-hlfast-3 k-hlfast-4 harris-7 harris-12 k-harrisline-21 k-harrisline-25 k-harrisline-28', 'rule', 'improvisation path: the extra-note rules (chord tones on the beat), not the wrap', 'my addition: the rule is about rhythm in improvising')
pl('k-harrisline-10 k-harrisline-14 k-harrisline-18 k-harrisline-30', 'rule', 'improvisation path: scale outlines of tunes', 'line context')
pl('harris-22 harris-23 harris-24 k-tune-13 k-solo-6 k-istage-44', 'rule', 'improvisation path: a pivot inside the line (k-solo-6 the exercise)', 'the pivot used in a line')
pl('k-harrisline-20 k-harrisline-35', 'rule', 'improvisation path: 3 to b9 over the family', 'line device')
# harmonic ladder
pl('harris-8 harris-27 harris-28 harris-29 harris-18 k-ctx-1 k-ctx-2 k-ctx-4 k-ctx-5 k-vocab-9', 'harmonic', 'the brothers, the m6 family and the important minor (lines through the four scales)', 'inside the diminished scales: stays own')
pl('k-sharm-14 k-sharm-10 k-sharm-13 k-sharm-9', 'harmonic', 'chords of the scale in moving inversions (block)', 'rung H2')
pl('harris-9 harris-10 k-sharm-15 k-sharm-16 k-sharm-17 k-sharm-18 k-sharm-69 k-sixdim-1 k-sharm-35 k-sharm-55 k-sharm-56 k-sharm-34 k-sharm-41', 'harmonic', 'drop 2 / drop 3 / locked hands on the scale', 'rung H3')
pl('k-dimcol-1 k-dimcol-2 k-dimcol-3 k-dimcol-4 k-dimcol-5 k-dimcol-6 k-dimcol-7 k-sharm-36 k-sharm-37 k-rbr-35', 'harmonic', 'the diminished lowered or raised (dominants, m6, colours)', 'rung H4')
pl('k-sharm-19 k-sharm-20 k-sixdim-2 k-sharm-21 k-sharm-22 k-sharm-23 k-sharm-24 k-sharm-25 k-sharm-38 k-sixdim-6 k-sharm-31 k-sixdim-3', 'harmonic', 'borrowing: one voice, two, three, drop 2, drop 3, sources', 'rung H5')
pl('harris-13 k-keys-7 k-keys-8 k-keys-9 k-keys-12 k-sixdim-8', 'harmonic', 'key centres through the shared diminished', 'rung H6')
pl('k-sharm-33 k-sharm-40', 'harmonic', 'the elevator', 'rung H7')
pl('k-sharm-26 k-sharm-27 k-sharm-28 k-sharm-29 k-sharm-39 k-sharm-42 k-sharm-32 k-sharm-30 k-ctx-3 k-sixdim-4 k-sixdim-5 k-sixdim-7 k-sixdim-9 k-sixdim-10 k-sixdim-11 k-sixdim-12 k-sixdim-13 k-sixdim-14', 'harmonic', 'the eight expressions, the important minor, substitutions, standards in 6th chords', 'rungs H8-H9')
# outside
VOIC = 'k-sharm-43 k-sharm-44 k-sharm-49 k-sharm-50 k-sharm-53 k-sharm-54 k-sharm-57 k-sharm-58 k-sharm-59 k-sharm-60 k-sharm-61 k-sharm-62 k-sharm-63 k-sharm-64 k-sharm-65 k-sharm-66 k-sharm-67 k-sharm-68 k-sharm-71 k-sharm-72 k-sharm-73 k-sharm-74 k-sharm-75 k-sharm-76 k-sharm-77'
pl(VOIC, 'outside', 'chord voicings (not a melodic figure): a voicing x scale matrix of its own, same scale axis', 'voicing steps; their "and the Harris scales" variants follow the same one-new-thing order')
pl('k-harrisline-8 k-harrisline-9 k-harrisline-37', 'outside', 'comping rhythm (the ands)', 'rhythm of comping, not a melodic figure')
pl('k-tpair-1 k-tpair-2 k-tpair-3 k-tpair-4 k-tpair-5 k-tpair-6 k-tpair-7 k-tpair-9 k-tpair-11 k-tpair-13 k-tpair-15 k-tpair-16 k-theory-4 k-theory-6 k-solo-7 k-ctx-8 k-ctx-10', 'outside', 'triad pairs and the Coltrane sub: pairs of triads over one root, a figure family of their own (improvisation path)', 'not a stack on one scale')
pl('k-vocab-5 k-vocab-6 k-vocab-7 k-vocab-8 k-tune-11 k-tune-12 k-tune-14 k-tune-15 k-solo-2 k-solo-4 k-solo-5 k-solo-8 k-solo-9 k-solo-13 k-istage-1 k-keylick-16 k-keylick-17 k-keylick-18 k-keylick-19 k-keylick-20 k-impro-4 k-impro-5 k-impro-7 jazz-6 jazz-7 jazz-10 k-theory-7 k-ctx-9', 'outside', 'licks, tune contexts and improvisation stages: the improvisation path (they use the figures; they are not figures)', 'vocabulary and contexts')
KNOWN = set(steps)
missing = []
for i, (kind, where, why) in sorted(PLACE.items()):
    pass
# every id of the 160 catalogue + the 107: placed or reported
cat = [i for i in steps if re.match(r'(k-sharm|harris|k-harrisline|k-hlfast|k-sixdim|k-dimcol)-\d+$', i) or i in ('scales-30', 'scales-31', 'scales-38', 'scales-39', 'scales-40')]
ns = {}; exec(open(__file__.replace('matrix.py', 'parents_data.py'), encoding='utf-8').read(), ns)
ids107 = set(ns['P']) | set(ns['OWNIDEA'])
allids = sorted(set(cat) | ids107, key=lambda x: (x.rsplit('-', 1)[0], int(re.findall(r'\d+', x)[-1])))
unplaced = [i for i in allids if i not in PLACE]
json.dump(dict(unplaced=unplaced, n=len(allids), placed=len(allids) - len(unplaced)), open(OUT + '/place04.json', 'w'))
print('ids', len(allids), 'unplaced', unplaced)

for i in unplaced:
    PLACE[i] = ('outside', 'improvisation stages and tune contexts: the improvisation path (they use the figures; they are not figures)', 'vocabulary and contexts')

LADDER = [  # rung, idea, level (final), must be passed before, ids
 ('H1', 'the four Harris scales as plain scales', 'major L3, minor L4, dominant L4-5, 7b5 L5', 'the plain scale of the family', 'harris-1, harris-25, harris-26'),
 ('H2', 'the chords of the scale in moving inversions (block): the 6th chord and the diminished in turn', 'L4 (triads L3)', 'H1 major; block 7th chords (k-sharm-13)', 'k-sharm-14, k-sharm-10'),
 ('H3', 'drop 2 / drop 3 and locked hands on the scale', 'L5-L6', 'H2', 'harris-9, -10, k-sharm-15 to -18, k-sharm-69, k-sixdim-1'),
 ('H4a', 'the diminished lowered a half step: the four dominants (brothers)', 'L5', 'H2', 'k-dimcol-1, harris-8'),
 ('H4b', 'the diminished raised a half step: the four minor 6ths', 'L6', 'H4a', 'k-dimcol-2'),
 ('H4c', 'colours: one note up a whole step (7b9); then the paired moves', 'L7 (the single moves one level earlier)', 'H4b', 'k-dimcol-3, -4, -5 (split), -6, -7'),
 ('H5a', 'borrowing, one voice (S, A, T, B)', 'L6', 'H3 (drop 2), H2', 'k-sharm-19, -20, k-sixdim-2'),
 ('H5b', 'borrowing, two voices', 'L7', 'H5a', 'k-sharm-21'),
 ('H5c', 'borrowing, three voices (before drop 2 and drop 3)', 'L7', 'H5b', 'k-sharm-38, then -24, -25'),
 ('H5d', 'borrowing: from the chord above / another diminished / through the scale; while walking the scale (split, one idea each)', 'L6-L7 parts, mix L7', 'H5a-c', 'k-sharm-22, -23 (split)'),
 ('H5e', 'borrowing in minor 6th-dim and in substitutions (split)', 'L7 parts, mix L8', 'H5d, H4b', 'k-sixdim-6, k-sharm-31 (split)'),
 ('H6', 'key centres through the shared diminished', 'L6, L6, L7, L8, L8', 'H4a-b; the diminished chord by ear', 'harris-13, k-keys-7, -8, -9, -12, k-sixdim-8'),
 ('H7', 'the elevator', 'L7', 'H3, H5a', 'k-sharm-33, -40'),
 ('H8', 'the brothers as chords, the eight expressions, the important minor (split)', 'L7 parts, mix L8', 'H4a-b, H5', 'k-ctx-3, k-sharm-26, -29, -39, -42, harris-18, -27, -28, -29'),
]
LINES = [
 (0, 'plain scales and arpeggios; no Harris material.'),
 (1, 'plain scales and arpeggios in more keys; the major scale hands together; no figures beyond the arpeggio.'),
 (2, 'the major scale in 2 octaves, the dominant scale down from each chord tone (harris-2), shells; first lines.'),
 (3, 'broken 3rds, 1-2-3-5 cells, triads on every degree (plain, modes, minor); the major 6th-diminished scale as a plain scale; chord-tone lines on the dominant (harris-3 to -5).'),
 (4, '7th chords on every degree; a half step below the first note of a 3rd or a triad; the minor and dominant 6th-diminished scales as plain scales; chords of the scale in moving inversions (block).'),
 (5, 'a half step below each note (ABCs); enclosures; the chromatic scale on the beats; the pivot on plain scales; 9th and inverted 7th arpeggios; Harris triads and 7ths on the major 6th-diminished; drop 2/3 on the scale; the dominants from the diminished.'),
 (6, 'the pivot on the Harris scales; ornaments on the 7th chords; the extra-note rules from every degree; scale outlines; borrowing with one voice; key centres through the shared diminished; the minor 6ths from the diminished.'),
 (7, 'the pivot from every chord tone and inside a line; ornaments on the pivot; Lydian dominant figures; borrowing with two and three voices; colours; the elevator; the single ideas of the nine mixed steps.'),
 (8, 'ii-V-I lines by the rules, the family and the important minor, the eight expressions, substitutions, the nine mixes, speed work at bebop tempo.'),
]
wb = openpyxl.load_workbook(OUT + '/piano-levels-final.xlsx')
def sheet(name, head, widths, rows, wrap=()):
    if name in wb.sheetnames: del wb[name]
    ws = wb.create_sheet(name[:31]); ws.append(head)
    for c in ws[1]: c.font = Font(bold=True)
    for r in rows: ws.append(r)
    for k, w in enumerate(widths, 1): ws.column_dimensions[openpyxl.utils.get_column_letter(k)].width = w
    for row in ws.iter_rows(min_row=2):
        for c in row:
            if c.column in wrap: c.alignment = Alignment(wrap_text=True, vertical='top')
    ws.freeze_panes = 'A2'
sheet('v0.4 Melodic matrix', ['Figure', 'Ornament', 'Scale family', 'Harris form of it', 'Opens on plain scales (L)', 'Notes a second there', 'Opens on the Harris scale: figures after the scale (order A)', 'Same, chords of the scale first (order B)', 'Notes a second there', 'Source', 'Exercise that does it (plain)', 'Exercise that does it (Harris)'], [34, 30, 14, 18, 10, 9, 14, 14, 9, 30, 44, 50],
      [[c['figure'], c['ornament'], c['family'], c['harris_scale'], c['plain'], c['nps'], c['harrisA'], c['harrisB'], c['npsH'], 'judgement D from the calibration of triads (L3) and 7th arpeggios (L4); ids with a research placement keep it', c['plain_ids'] if c['ornament'] == 'none' and c['family'] in ('major', 'minor', 'Mixolydian') else ('missing' if c['family'] == 'Lydian dominant' or c['ornament'] != 'none' else c['plain_ids']), c['harris_ids'] if c['ornament'] == 'none' else 'missing (ornament forms M-O*)'] for c in cells], wrap=(1, 11, 12))
sheet('v0.4 Placement of steps', ['Id', 'Title', 'Level today', 'Level v0.4', 'Where', 'Cell / reason', 'Note'], [16, 70, 8, 8, 12, 80, 50],
      [[i, steps[i]['title'][:90] if i in steps else '', steps[i]['tier'] if i in steps else '', lv(i), PLACE[i][0], PLACE[i][1], PLACE[i][2]] for i in allids], wrap=(6,))
sheet('v0.4 Harmonic ladder', ['Rung', 'Idea', 'Level', 'Must be passed before', 'Ids'], [6, 80, 34, 36, 60], [list(x) for x in LADDER], wrap=(2, 5))
tab = json.load(open(SP + '/harris_tables.json', encoding='utf-8'))
sheet('v0.4 Harris scale tables', ['Scale', '"3rds" (every other note, degrees 1-8)', 'Triads', '4-note chords (chord / bass)'], [30, 70, 70, 90], [[k, v['thirds'], ' | '.join(v['triads']), ' | '.join(v['four'])] for k, v in tab.items()], wrap=(2, 3, 4))
sheet('v0.4 What a player meets', ['Level', 'Barry Harris material met (melodic figures first, harmony later)'], [8, 200], [[l, t] for l, t in LINES], wrap=(2,))
wb.save(OUT + '/piano-levels-final.xlsx')
print('sheets ok', len(cells), 'cells; unplaced now', [i for i in allids if i not in PLACE])
# differences between the two orders
d = [c for c in cells if c['harrisA'] != c['harrisB']]
print('order A vs B differ in', len(d), 'of', len(cells), 'cells', sorted({(c['figure'][:12], c['ornament'][:10], c['family'][:5], c['harrisA'], c['harrisB']) for c in d})[:40])
