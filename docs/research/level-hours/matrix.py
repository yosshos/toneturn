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
HSC = {'major': 'major 6th-dim', 'minor': 'minor 6th-dim', 'harmonic minor': 'minor 6th-dim (+A)', 'melodic minor': 'minor 6th-dim (+A-flat)', 'Mixolydian': 'dominant 7th-dim', 'Lydian dominant': '7b5-dim'}
HPLAIN = {'major': 3, 'minor': 4, 'harmonic minor': 4, 'melodic minor': 4, 'Mixolydian': 4, 'Lydian dominant': 5}      # the Harris scale itself, met as a plain scale first
LD_PLAIN = 6                                                                  # Lydian dominant as a plain scale
# figure: (name, base level on plain major, arpeggio-like (x0.78), ids that already do it by family, ornaments allowed)
FIG = [
 ('scale, stepwise (2 octaves)', 2, False, {'plain': 'scales-* / k-sharm-1, -2', 'harris': 'harris-1 (major), harris-25 (minor), harris-26 (dominant, 7b5)'}, ()),
 ('3rds, broken', 2, False, {'plain': 'k-sharm-3 (major, modes), k-sharm-4 (minor)', 'harris': 'k-sharm-4 (Harris forms); k-harrisline-2 (a half step below each 3rd)'}, ('first', 'each')),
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
    if fam == 'Lydian dominant': l = LD_PLAIN if fi == 0 else max(l + 1, LD_PLAIN + 1)
    return min(l, 8)
def harris_level(fi, orn, fam, order):
    pl = plain_level(fi, orn, fam)
    if fam == 'Lydian dominant' and fi == 0: pl = LD_PLAIN
    l = max(pl + 1, HPLAIN[fam] + 1)
    if fi == 0: l = HPLAIN[fam]
    if order == 'B' and fi > 0: l = max(l, 5)       # chords of the scale (block, moving inversions, k-sharm-14 at L4) passed first
    return min(l, 8)

ADV = {'dominant 7th-diminished': 6, '7b5-diminished': 7, 'minor 6th-diminished (variation of natural minor, Dorian)': 6}     # advanced variations for jazz players, own names, after the major and minor pair
ADVNOTES = {'minor 6th-diminished (variation of natural minor, Dorian)': 'C D E-flat F G A-flat A B: against natural minor it lacks B-flat and adds A and B; against Dorian it lacks B-flat and adds A-flat and B (two notes, a different scale)', 'dominant 7th-diminished': 'C D E F G A-flat B-flat B: against Mixolydian it lacks the 6th (A) and adds A-flat and B', '7b5-diminished': 'C D E F G-flat A-flat B-flat B: against Lydian dominant it lacks the 5th (G) and the 6th (A) and adds F, A-flat and B'}
cells = []
for fi, (name, base, arp, ids, ornaments) in enumerate(FIG):
    for orn in ('none',) + tuple(ornaments):
        for fam in ('major', 'harmonic minor', 'melodic minor', 'Mixolydian', 'Lydian dominant'):
            p = plain_level(fi, orn, fam)
            h = harris_level(fi, orn, fam, 'A') if fam in ('major', 'harmonic minor', 'melodic minor') else None
            cells.append(dict(figure=name, ornament=ORN.get(orn, 'none'), family=fam, harris_scale=HSC[fam] if h else 'none: see the variation rows', plain=p, plainT=min(8, p + (0 if fi == 0 else 1)), harris=h, harrisT=(min(8, h + (0 if fi == 0 else 1)) if h else None),
                              nps=round(CAP[p] * (0.78 if arp else 1), 1), plain_ids=ids['plain'], harris_ids=ids['harris']))
        for adv, sl in ADV.items():
            if fi == 0 and orn == 'none': lvl = sl
            elif orn != 'none' and fi == 0: continue
            else: lvl = min(8, max(plain_level(fi, orn, 'Mixolydian') + 1, sl + 1))
            cells.append(dict(figure=name, ornament=ORN.get(orn, 'none'), family=adv, harris_scale='own name: ' + adv, plain=lvl, plainT=min(8, lvl + (0 if fi == 0 else 1)), harris=None, harrisT=None,
                              nps=round(CAP[lvl] * (0.78 if arp else 1), 1), plain_ids='missing' if fi else ('harris-26' if adv.startswith('dominant') else ('harris-25 (the same scale)' if adv.startswith('minor') else 'missing (M-D5)')), harris_ids=ADVNOTES[adv]))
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

LADDER = [  # rung, idea, level (v0.5), must be passed before, ids, source of the level
 ('H1', 'the major and minor 6th-diminished scales as plain scales (a form of the scale: one added note, computed); the linear role beside the chords, neither waits', 'major L3, minor L4', 'the plain scale of the family', 'harris-1, harris-25', 'ours = research'),
 ('H2', 'the diminished 7th as one shape: lower one note a half step, the four dominants', 'L4', 'dominant 7th in inversions (L3)', 'k-dimcol-1, harris-8 (brothers as lines)', 'research (L4; v0.4 had 5)'),
 ('H3', 'the scale of chords, major: the 6th chord and the diminished in turn, block and broken in one session, beside the figures', 'L4 (triads L3)', 'H1 major, 6th chords in inversion', 'k-sharm-14, -10, -13', 'ours = research'),
 ('H4', 'raise one note: the four minor 6ths; one minor 6th three basses; the related diminished (7b9); the sixth on the fifth; minor 6th-dim inversions', 'L5', 'H2, H3', 'k-dimcol-2, k-sixdim-13, -7, k-sharm-36, k-sixdim-6 (part 1)', 'research (v0.4: 6, 8, 8, 7, 7)'),
 ('H5', 'drop 2 on the scale of chords; left hand added; minor scale of chords', 'L5', 'H3', 'harris-9 (drop 2), harris-10, k-sharm-15, -16', 'research'),
 ('H6', 'drop 3; locked hands; "6th, 6th, 6th" ii-V-I; passing diminished; minor ii-V-i voicings; borrowing, ONE voice; one diminished into four keys', 'L6', 'H4, H5', 'harris-9 (drop 3), k-sharm-17, -18, -69, k-sixdim-1, -8, -5, k-sharm-32, -19, -20, k-sixdim-2, harris-13, k-keys-7', 'research (v0.4: 8, 8, 8)'),
 ('H7', 'a tune in sixths and diminished; borrowing, TWO voices, and in drop 2 and 3; colours (single moves first); the movements (each alone); other key centres; the elevator', 'L7', 'H6', 'k-sixdim-9, k-sharm-21, -24, -25, k-dimcol-3, -4, -5 (parts), k-sharm-37 (parts), k-keys-8, k-sharm-33, -40', 'research; elevator is Echols\'s way (label it)'),
 ('H8', 'borrowing, THREE voices, and inside substitutions; the eight expressions, the important minor, the mixes (each idea alone first, the mix last); drop 2&4', 'L8', 'H7', 'k-sharm-38, -31, -26, -29, -39, -42, k-dimcol-6, -7, k-keys-9, -12', 'research (three voices 8; v0.4: 7)'),
]
LINES = [
 (0, 'nothing of his', 'nothing'),
 (1, 'the dominant scale as a scale (jazz)', 'nothing'),
 (2, 'the scale up to the 7th and back in one bar; broken thirds, each hand alone', 'nothing'),
 (3, 'triads on every degree; thirds together; 1-2-3-5 pattern; a half step below the first third; the major scale with one added note; a blues outline', 'the diminished chord as one shape'),
 (4, '7th chords on every degree; a half step below a triad; harmonic and melodic minor with one added note; the one-added-note rule; the three important arpeggios', 'the scale of chords, block and broken together; lower one note: the four dominants'),
 (5, 'the pivot on plain scales; a half step below each note and below a 7th chord; enclosure on triads; the chromatic scale on the beats; major-with-added-note triads and 7ths; 5-4-3-2 phrases', 'raise one note: the four minor 6ths; one minor 6th over three basses; the 7b9 from the diminished; the sixth on the fifth; drop 2'),
 (6, 'the pivot on the major-with-added-note scale; a half step below a pivot; the dominant 7th-diminished scale and the natural minor / Dorian variation with their differing notes', 'drop 3; locked hands; ii-V-I in sixths; passing diminished chords; borrowing with one voice; one diminished into four keys; minor ii-V-i voicings'),
 (7, 'figures on the dominant 7th-diminished scale; the 7b5-diminished scale; Lydian dominant figures; the pivot from every chord tone and inside a line', 'a tune in sixths and diminished; borrowing with two voices, in drop 2 and 3; colours; the movements; other key centres; the elevator'),
 (8, 'figures on the 7b5-diminished scale; ii-V-I lines by the rules; speed at bebop tempo', 'borrowing with three voices and inside substitutions; the eight expressions; the important minor; the mixes; drop 2 and 4'),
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
sheet('v0.5 Melodic matrix', ['Figure', 'Ornament', 'Scale', 'Harris form of it', 'Level, each hand', 'Level, together', 'Notes a second there (cap)', 'Harris form: each hand', 'Harris form: together', 'Exercise that does it (plain)', 'Exercise that does it (Harris form) / notes the advanced scale differs by'], [34, 30, 24, 28, 9, 9, 9, 9, 9, 44, 70],
      [[c['figure'], c['ornament'], c['family'], c['harris_scale'], c['plain'], c['plainT'], c['nps'], c['harris'] or '', c['harrisT'] or '', c['plain_ids'] if (c['ornament'] == 'none' and c['family'] in ('major', 'harmonic minor', 'melodic minor', 'Mixolydian')) or c['family'].startswith(('dominant', '7b5', 'minor 6th')) else 'missing', c['harris_ids'] if c['ornament'] == 'none' else 'missing (wrap forms M-O*)'] for c in cells], wrap=(1, 10, 11))
sheet('v0.5 Placement of steps', ['Id', 'Title', 'Level today', 'Level v0.4', 'Where', 'Cell / reason', 'Note'], [16, 70, 8, 8, 12, 80, 50],
      [[i, steps[i]['title'][:90] if i in steps else '', steps[i]['tier'] if i in steps else '', lv(i), PLACE[i][0], PLACE[i][1], PLACE[i][2]] for i in allids], wrap=(6,))
sheet('v0.5 Harmonic ladder', ['Rung', 'Idea', 'Level', 'Must be passed before', 'Ids', 'Source of the level'], [6, 80, 20, 36, 60, 34], [list(x) for x in LADDER], wrap=(2, 5))
tab = json.load(open(SP + '/harris_tables.json', encoding='utf-8'))
sheet('v0.5 Harris scale tables', ['Scale', '"3rds" (every other note, degrees 1-8)', 'Triads', '4-note chords (chord / bass)'], [30, 70, 70, 90], [[k, v['thirds'], ' | '.join(v['triads']), ' | '.join(v['four'])] for k, v in tab.items()], wrap=(2, 3, 4))
sheet('v0.5 What a player meets', ['Level', 'Melodic: new at this level', 'Harmonic: new at this level'], [8, 110, 100], [list(x) for x in LINES], wrap=(2, 3))
HRS = [['hours jazz today', 3.2, 4.8, 13.8, 18.4, 27.6, 37.4, 62.9, 60.0, 108.1, 336], ['hours jazz v0.4', 3.4, 7.7, 12.7, 23.9, 32.4, 45.8, 63.3, 67.1, 75.9, 332], ['hours jazz v0.5', 3.4, 7.7, 12.8, 24.0, 32.5, 47.5, 65.6, 67.1, 75.7, 336],
       ['hours classical today', 2.7, 3.6, 8.9, 10.6, 13.8, 13.6, 21.1, 16.8, 24.3, 115], ['hours classical v0.4 = v0.5', 2.3, 5.2, 7.2, 15.8, 17.1, 18.1, 18.9, 20.4, 17.6, 123],
       ['Harris exercises today (all separate)', 4, 0, 3, 9, 7, 19, 28, 29, 41, 140], ['v0.5 separate exercises', 0, 0, 3, 10, 3, 15, 22, 31, 19, 103], ['v0.5 forms', 0, 0, 1, 2, 7, 14, 26, 16, 21, 87]]
sheet('v0.5 Hours and counts', ['', 'L0', 'L1', 'L2', 'L3', 'L4', 'L5', 'L6', 'L7', 'L8', 'Total'], [40] + [8] * 10, HRS)

OPEN = [['major 6th-diminished (form of major)', 'the major scale passed in that range, two octaves', 3, 'holds'], ['minor 6th-diminished (form of harmonic and of melodic minor)', 'harmonic minor (scales-5, L2) or melodic minor (scales-18, L4) passed; opens as a form of the one passed', 4, 'holds; melodic is the same level, after it in the session'],
        ['dominant 7th-diminished (variation)', 'Mixolydian passed (scales-21, L2)', 6, 'holds'], ['7b5-diminished (variation)', 'Lydian dominant passed (k-mmhm-3, L6), or Lydian (scales-22, L3) and Mixolydian', 7, 'holds'],
        ['minor 6th-diminished as a variation of natural minor / Dorian', 'natural minor or Dorian passed and the minor 6th-diminished already met', 6, 'holds']]
sheet('v0.6 Opening conditions', ['Harris scale', 'Condition (the player has passed)', 'Earliest level', 'Check'], [60, 90, 10, 50], OPEN, wrap=(1, 2, 4))
KN = [['major 6th-diminished', 'major', 'A-flat', '-'], ['minor 6th-diminished', 'harmonic minor', 'A', '-'], ['minor 6th-diminished', 'melodic minor', 'A-flat', '-'], ['minor 6th-diminished', 'natural minor', 'A, B', 'B-flat'], ['minor 6th-diminished', 'Dorian', 'A-flat, B', 'B-flat'],
      ['dominant 7th-diminished', 'Mixolydian', 'A-flat, B', 'A'], ['7b5-diminished', 'Lydian dominant', 'F, A-flat, B', 'G, A']]
sheet('v0.6 Key notes by pair', ['Harris scale', 'Practised beside', 'Telling notes (in C)', 'Lacks (wrong if played)'], [30, 24, 24, 24], KN)
AUD = [['scales-30 scales-31 scales-33 scales-38 scales-39 scales-40 harris-1 harris-25 harris-26 harris-9 harris-10', 'yes (scale ask by the title)', 'data fix: bugs 1 and 2'],
       ['k-sharm-2 -4 -6 -8 -10 -12 -14 -16 -18 -33 -34 -35 -37 -40 -41 -50 -52 -54 -69', 'yes (scale and colour)', 'data fix; pair from formOf'],
       ['k-sharm-27 k-sharm-28', 'no (sf-line asks borrowed only)', 'BUG 3: ask the scale'], ['harris-20 harris-21', 'no (family harris, pivot kinds ask nothing)', 'BUG 4: ask the scale for the Harris-scale pivot'],
       ['harris-24', 'exempt by test', 'none'], ['k-harrisline-15 -19 -34 k-hlfast-1', 'no (class b lines)', 'decide in the build (beat notes are chord tones)'],
       ['k-sharm-19 -20 -22 -26 -31 -32 -38', 'borrowed voice and return', 'none'], ['k-sixdim-* k-dimcol-*', 'borrowed / colour', 'none'], ['harris-12 -13 -17 -18 -29 k-harrisline-6 -11 -13', 'no', 'none (plain scales or no figure on a Harris scale)']]
sheet('v0.6 Key note audit', ['Ids', 'Marked today', 'To be marked / bug'], [90, 44, 60], AUD, wrap=(1, 2, 3))
wb.save(OUT + '/piano-levels-final.xlsx')
print('sheets ok', len(cells), 'cells; unplaced now', [i for i in allids if i not in PLACE])
