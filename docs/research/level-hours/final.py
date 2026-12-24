# The final levels table (owner decisions 2026-12-24 and the syllabus check) -> piano-levels-final.xlsx and final.json.
# Usage: python -I final.py <scratch dir> <out dir>   (after redistribute.py and report.py)
import json, sys, collections, re, csv
from openpyxl import Workbook
from openpyxl.styles import Font, PatternFill, Alignment
from openpyxl.utils import get_column_letter as gl
sys.stdout.reconfigure(encoding='utf-8')
S, OUT = sys.argv[1], sys.argv[2]
m = json.load(open(OUT + '/model.json', encoding='utf-8')); ag = json.load(open(OUT + '/agg.json', encoding='utf-8'))
pm = json.load(open(OUT + '/prior/model.json', encoding='utf-8')); pag = json.load(open(OUT + '/prior/agg.json', encoding='utf-8'))
pv = {x['id']: x for x in json.load(open(OUT + '/prior/verdicts.json', encoding='utf-8'))}
vr = json.load(open(OUT + '/verdicts.json', encoding='utf-8')); VR = {x['id']: x for x in vr}
D = {r['id']: r for r in json.load(open(S + '/steps.json', encoding='utf-8'))}
K = json.load(open(S + '/steps-keys.json', encoding='utf-8'))
rows, path, disp, newx, ck, V = m['rows'], m['path'], m['disp'], m['newx'], m['checks'], m['V']
PAR = ck['parents']; CLS = ck['cls']; OWNS = set(ck['own']); TCH = {(x['id'], x['track']): x for x in ck['tchanges']}; OWNI = ck['ownidea']; FG = ck['formgroup']; RF = ck['rform']
H = lambda s: s / 3600
AR = ['Technique', 'Touch', 'Time', 'Harmony', 'Comping', 'Solo piano', 'Improvisation', 'By ear', 'Sight-reading', 'Repertoire (drills)']
NOTE = {1: 'quarter', 2: 'eighth', 3: 'eighth triplet', 4: 'sixteenth', 0.25: 'whole', 0.5: 'half'}
def A(a, tr, col, lv=None, area=None, sub=None):
    out = 0.0; cnt = 0
    for k, v in a.items():
        t, c, l, ar, s = k.split('|')
        if t == tr and c == col and (lv is None or int(l) == lv) and (area is None or ar == area) and (sub is None or s == sub): out += v[0]; cnt += v[2]
    return out, cnt
def byl(a, tr, col, **kw): return [round(H(A(a, tr, col, lv=l, **kw)[0]), 1) for l in range(9)]
cols = ('today', 'moves', 'imp', 'new')
LAB = {'today': 'Today (any form, as the app is)', 'moves': 'After the moves and the syllabus check', 'imp': '+ improvisation path (today\'s key sets)', 'new': 'FINAL: + new exercises and missing hand forms'}
HF = Font(bold=True, color='FFFFFF'); FILL = PatternFill('solid', fgColor='4C1D95')
wb = Workbook(); wb.remove(wb.active)
def sheet(name, cols_, widths, data, wrap=()):
    ws = wb.create_sheet(name[:31]); ws.append(cols_)
    for i, w in enumerate(widths, 1): ws.column_dimensions[gl(i)].width = w
    for c in ws[1]: c.font = HF; c.fill = FILL; c.alignment = Alignment(wrap_text=True, vertical='center')
    for d in data: ws.append(d)
    for r_ in ws.iter_rows(min_row=2):
        for ci in wrap:
            if ci < len(r_): r_[ci].alignment = Alignment(wrap_text=True, vertical='top')
    ws.freeze_panes = 'A2'; ws.auto_filter.ref = ws.dimensions; return ws
R1 = lambda x: round(x, 2)
# ---------------------------------------------------------------- totals
tot = {tr: {c: byl(ag, tr, c) for c in cols} for tr in ('jazz', 'classical')}
tot_prior = {'jazz': [3.4, 7.7, 12.3, 23.5, 31.6, 43.8, 55.3, 59.2, 72.5], 'classical': [2.3, 5.1, 6.9, 15.6, 17.2, 17.7, 16.9, 22.1, 17.7]}   # SPEC-LEVELS-2 v0.1
# improvisation at the research's own key counts (for the comparison only)
path_r = sum(p.get('t_r', 0) for p in path if not p['excluded']) / 3600
path_t = sum(p['t'] for p in path if not p['excluded']) / 3600
ws_data = []
for tr in ('jazz', 'classical'):
    for c in cols: ws_data.append([tr, LAB[c]] + tot[tr][c] + [R1(sum(tot[tr][c]))])
    ws_data.append([tr, 'SPEC-LEVELS-2 v0.1 final (before the red team)'] + tot_prior[tr] + [R1(sum(tot_prior[tr]))])
    for c, lab in (('today', 'Exercises today'), ('new', 'Exercises final')):
        ws_data.append([tr, lab] + [A(ag, tr, c, lv=l)[1] for l in range(9)] + [sum(A(ag, tr, c, lv=l)[1] for l in range(9))])
    for c, lab in (('today', 'Takes today'), ('new', 'Takes final')):
        ws_data.append([tr, lab] + [round(sum(v[1] for k, v in ag.items() if k.split('|')[0] == tr and k.split('|')[1] == c and int(k.split('|')[2]) == l)) for l in range(9)] + [round(sum(v[1] for k, v in ag.items() if k.split('|')[0] == tr and k.split('|')[1] == c))])
for tr in ('jazz', 'classical'):
    for a in AR:
        for c in ('today', 'new'):
            v = byl(ag, tr, c, area=a)
            if sum(v) > 0.05: ws_data.append([tr, f'Area {a}: ' + ('today' if c == 'today' else 'final')] + v + [R1(sum(v))])
subs = sorted({k.split('|')[4] for k in ag})
for tr in ('jazz', 'classical'):
    for s_ in subs:
        for c in ('today', 'new'):
            v = byl(ag, tr, c, sub=s_)
            if sum(v) > 0.05: ws_data.append([tr, f'Sub-area {s_}: ' + ('today' if c == 'today' else 'final')] + v + [R1(sum(v))])
sheet('Totals', ['Track', 'Row'] + [f'L{i}' for i in range(9)] + ['Total'], [10, 66] + [8] * 10, ws_data)
# ---------------------------------------------------------------- exercises
def kreq(sub, L, tr):
    k = K.get(f'{sub}@{L}') or {}
    return k.get('requiredJazz' if tr == 'jazz' else 'requiredClassical', 0)
def tgt(r, bpm=None):
    sp = [s for s in r['specs'] if s.get('targetBpm')]
    if not sp: return ('', '', '')
    s = max(sp, key=lambda x: x['targetBpm']); b = bpm or s['targetBpm']
    return (b, NOTE.get(s['npb'], s['npb']), round(b * s['npb'] / 60, 2))
def forms_of(r):
    hs = sorted({s['hands'] for s in r['specs'] if s.get('targetBpm')}); mn = sorted({'minor' if s.get('minor') else 'major' for s in r['specs'] if s.get('targetBpm')})
    return ' '.join(hs) + ' / ' + ' '.join(mn)
ex = []
for q in rows:
    i = q['id']; r = D[i]; v = V.get(i); tr = q['track']
    if q['area'] == 'Improvisation' and tr == 'jazz' and q['sub'] in ('lines', 'vocabulary') and i not in OWNS: continue
    L1 = q['L1']
    if L1 == 'merged' or (v and v.get('merge') and not q.get('virtual')): fin = 'merged into ' + (v.get('merge') or '')
    elif isinstance(L1, str): fin = L1
    elif isinstance(L1, int) and L1 > 8: fin = 'beyond L8'
    else: fin = L1
    c = CLS.get(i)
    cls_t = c['today'] if c else q['src0']; cls_p = c['prop'] if c else q['src0']
    hn = q['newhand'] or q['handN']
    tc_ = TCH.get((i, tr)); bpm_p = m['TGT'].get(i) or (tc_['new_bpm'] if tc_ else None); t0 = tgt(r); t1 = tgt(r, bpm_p)
    role = ('rotation form of ' + RF[i] + ': no hours of its own, one first meeting') if i in RF else ('own exercise: an idea of its own (' + OWNI[i][0] + ')' if i in OWNI else 'own exercise: its parent is more than 2 levels away') if i in OWNS else 'virtual form row (form-level level)' if q.get('virtual') else ('form of the scale; first met as its own exercise (one key), then in the rotation' if (i in ('harris-1', 'harris-25', 'harris-26') and tr == 'jazz') else '')
    ex.append([q['area'], q['sub'], q['title'], i, tr, q['L0'] if not q.get('virtual') else '', fin, (V.get(i) or {}).get('verdict', 'stays'), kreq(q['sub'], q['L0'], tr) if not q.get('virtual') else '', kreq(q['sub'], L1, tr) if isinstance(L1, int) and L1 <= 8 else '', t0[0], t0[1], t0[2], t1[0] if bpm_p else 'same', t1[2] if bpm_p else 'same', forms_of(r), cls_t[0], cls_t[1], cls_p[0], cls_p[1], R1(H(q['any0']['t'])), R1(H(hn['t'])) if hn else 0, hn['n'] if hn else 0, role])
for p in path:
    if p['excluded']: continue
    ex.append(['Improvisation', 'path ' + p['kind'].lower(), p['title'][:90], 'path ' + p['code'], 'jazz', '', p['lv'], 'research path', p['keys'], p['keys'], p['start'], '', '', p['target'], '', p['rule'][:40], '', '', 'O' if p['lv'] >= 3 and 'eighth' in p['frame'].lower() else 'D', 'research path; no board for improvised eighth speed (check Q6)', 0, R1(H(p['t'])), p['n_takes'], ''])
for i, (par, kind, conf) in PAR.items():
    r = D[i]
    if i in OWNS: continue
    ex.append(['Improvisation', 'form of a path step' if kind == 'P' else 'form of an exercise', r['title'][:90], i, 'jazz', r['tier'], 'form of ' + ('path ' + par if kind == 'P' else par), 'owner 2026-12-24: Barry Harris steps become forms', '', '', '', '', '', '', '', '', '', '', '', '', R1(H(next((q['any0']['t'] for q in rows if q['id'] == i and q['track'] == 'jazz'), 0))), 0, 0, {'c': 'clear parent', 'w': 'weak parent: confirm', 'n': 'the rule enters at L8; today the content opens earlier'}[conf]])
for x in newx:
    ex.append([x['area'], x['sub'], x['title'][:90], x['code'], 'jazz' + ('+classical' if x.get('both') else ''), '', x['lv'], 'new exercise' + ('' if x['must'] else ' (nice to have)'), '', x['keys'], x['start'], '', '', x['target'], '', '', '', '', 'D', 'research proposal', 0, R1(H(x['t'])) if x['must'] else 0, x['n'] if x['must'] else 0, 'ESTIMATE'])
exh = ['Area', 'Sub-area', 'Exercise', 'Id', 'Track', 'Level today', 'Level final', 'Action', 'Keys asked today', 'Keys at the final level', 'Target tempo today', 'Note value', 'Notes a second', 'Target proposed', 'Notes a second proposed', 'Forms (hands / minor)', 'Class today', 'Source of today level', 'Class final', 'Source of final level', 'Hours today (any form)', 'Hours final (hand rule)', 'Takes final', 'Note']
sheet('Exercises', exh, [14, 14, 50, 14, 11, 7, 18, 22, 8, 8, 8, 12, 8, 9, 9, 16, 6, 38, 6, 38, 9, 9, 7, 40], ex, wrap=(2,))
# ---------------------------------------------------------------- exceptions
exc = [x for x in vr if x['bucket'] != 'accepted' or x['id'] in ('arpeggios-13', 'arpeggios-6', 'arpeggios-15')]
vcols = ['id', 'area', 'sub', 'title', 'tracks', 'today', 'verdict', 'jazz', 'classical', 'merge_into', 'reason', 'class_today', 'class_today_why', 'class_prop', 'class_prop_why', 'research_level', 'research_reason']
sheet('Exceptions', vcols, [14, 12, 11, 44, 14, 7, 20, 8, 9, 12, 90, 6, 34, 6, 30, 30, 60], [[x[c] for c in vcols] for x in sorted(exc, key=lambda x: (x['verdict'], x['id']))], wrap=(3, 10, 16))
# what changed
chg = []
for i, x in VR.items():
    p = pv.get(i)
    if not p: chg.append([i, 'new row', '', f"{x['verdict']} J{x['jazz']} C{x['classical']}", x['reason'][:300]]); continue
    if (p['verdict'], p['jazz'], p['classical'], p['merge_into']) != (x['verdict'], x['jazz'], x['classical'], x['merge_into']):
        chg.append([i, 'verdict changed', f"{p['verdict']} J{p['jazz']} C{p['classical']}", f"{x['verdict']} J{x['jazz']} C{x['classical']}", x['reason'][:300]])
chg += [['rule', 'improvisation keys', 'research key counts 2,3,3,3,5,7,9,12,12', "today's required key sets 1,3,3,3,10,13,18,24,24 (owner 1)", f'path {path_r:.1f} h -> {path_t:.1f} h'],
        ['rule', 'closing', 'hand rule', 'hand rule + forms rotate (missing form first); plain scale in one of the two closing takes (Harris forms)', 'no change in hours: one form a key'],
        ['rule', 'Barry Harris 107 steps', 'no place, outside the totals', 'forms of the parents in sheet Harris forms', 'hours: none of their own (they ride on the parents)'],
        ['rule', 'harris-1, -25, -26', 'own exercises in 24 keys', 'form of the major / minor / dominant scale, jazz track only; first met as an exercise of its own (one key)', ''],
        ['sources', 'pentatonic, blues, Dorian, Mixolydian, Lydian: class D to A', '', 'ABJ / LCJ / RSL (check table)', '']]
sheet('What changed', ['Id / kind', 'What', 'Before', 'Now', 'Why'], [16, 34, 40, 60, 90], chg, wrap=(2, 3, 4))
# harris forms
def why_of(i, par, kind):
    if i in FG: return FG[i][0], FG[i][1]
    return ('path step ' + par if kind == 'P' else par), 'the same idea as the parent step; it changes the order, start, hand, range, register or key layout'
hd = []
for i in sorted(set(PAR) | set(OWNI)):
    r = D[i]
    if i in OWNI: dec, grp, why = 'EXERCISE OF ITS OWN (idea)', OWNI[i][0], OWNI[i][1]
    elif i in OWNS: dec, (grp, why) = 'EXERCISE OF ITS OWN (parent more than 2 levels away, gap %d)' % ck['own_gap'][i], why_of(i, *PAR[i][:2])
    else: dec, (grp, why) = 'form of ' + (PAR[i][0] if PAR[i][1] == 'T' else 'path ' + PAR[i][0]), why_of(i, *PAR[i][:2])
    hd.append([i, r['title'][:80], r['tier'], dec, grp, why + (' | stays open at its old level' if i in ck['stay'] else '')])
sheet('Harris 107 form or idea', ['Id', 'Title', 'Level today', 'Decision', 'Group', 'Why (one line)'], [16, 70, 8, 46, 34, 100], hd, wrap=(5,))
# the harmony that stays its own, in the order it is met
HARM = [('6th-diminished scales', 'harris-1', 'the scale, major'), ('6th-diminished scales', 'harris-25', 'minor 6th-diminished'), ('6th-diminished scales', 'harris-26', 'dominant diminished scales'),
 ('chords of the 6th-diminished', 'harris-9', 'block chords, drop 2 / 3'), ('chords of the 6th-diminished', 'harris-10', 'minor 6th-diminished block chords'), ('chords of the 6th-diminished', 'k-sixdim-1', 'the scale of chords from every chord tone'), ('chords of the 6th-diminished', 'k-sharm-69', 'locked hands'), ('chords of the 6th-diminished', 'k-sixdim-3', 'oblique motion over a held bass'), ('chords of the 6th-diminished', 'k-sixdim-4', 'spreads in two hands'), ('chords of the 6th-diminished', 'k-sharm-41', 'shells on the 6th-diminished scales'),
 ('the diminished lowered or raised', 'k-dimcol-1', 'lower one note: the four dominants'), ('the diminished lowered or raised', 'k-dimcol-2', 'raise one note: the four minor 6ths'), ('the diminished lowered or raised', 'k-dimcol-3', 'raise a whole step: 7b9 | one new idea'), ('the diminished lowered or raised', 'k-dimcol-4', 'one down, the tritone note moves: 7b5, 7#5, 13 | two ideas at once'), ('the diminished lowered or raised', 'k-dimcol-5', 'two neighbouring notes move: 13b9, sus4, 7#9 | three ideas at once'), ('the diminished lowered or raised', 'k-dimcol-6', 'colours in drop 2'), ('the diminished lowered or raised', 'k-dimcol-7', 'the run through the four brothers'),
 ('borrowing', 'k-sharm-19', 'one voice steps and returns (soprano, alto, tenor, bass)'), ('borrowing', 'k-sharm-20', 'one voice: minor 6th, dominant 7th, 7b5 diminished scales'), ('borrowing', 'k-sixdim-2', 'one voice moves to the diminished'), ('borrowing', 'k-sharm-21', 'two voices together'), ('borrowing', 'k-sharm-22', 'from the chord above, from another diminished, through the scale | three ideas at once'), ('borrowing', 'k-sharm-23', 'while walking the scale, over ii-V-I and a turnaround | two ideas at once'), ('borrowing', 'k-sharm-24', 'in drop 2 | used before the three-voice step (-38) at the same level'), ('borrowing', 'k-sharm-25', 'in drop 3'), ('borrowing', 'k-sharm-38', 'three voices; the dominant root borrowed'), ('borrowing', 'k-sixdim-6', 'minor 6th-diminished: inversions and borrowing | two ideas at once'), ('borrowing', 'k-sharm-31', 'inside the substitutions | two ideas at once'),
 ('moving between key centres', 'harris-13', 'four keys from one chord'), ('moving between key centres', 'k-keys-7', 'one diminished, four keys: I6, dim7, V7, I6'), ('moving between key centres', 'k-keys-8', 'from a ii-V-I through the common diminished'), ('moving between key centres', 'k-keys-9', 'the other two diminished chords: every key'), ('moving between key centres', 'k-keys-12', '6th-diminished lines from key to key'),
 ('the elevator', 'k-sharm-33', 'major 6th-diminished, nine floors'), ('the elevator', 'k-sharm-40', 'minor 6th-diminished'),
 ('the important minor', 'k-sharm-29', 'mixing the expressions; the important minor as one sound (the chord idea; its lines are harris-18) | two ideas at once'), ('the important minor', 'k-sharm-42', 'a substitute on each V of a tune | three ideas at once'),
 ('the brothers as chords', 'k-ctx-3', 'a brother replaces the V, rootless comping'), ('the brothers as chords', 'k-sharm-39', 'the four related dominants over a shell'), ('the brothers as chords', 'k-sharm-26', 'eight expressions: four brothers, four minor 6ths, all eight in drop 2 | three ideas at once')]
levf = {q['id']: (q['L1'] if isinstance(q['L1'], int) else q['L0']) for q in rows if q['track'] == 'jazz' and not q.get('virtual')}
hm = []; first = {}
for thr, i, note in sorted(HARM, key=lambda x: (x[0], 0)):
    pass
seq = {}
for thr, i, note in HARM: seq.setdefault(thr, []).append((i, note))
for thr, lst in seq.items():
    for n, (i, note) in enumerate(lst, 1):
        lv = levf.get(i)
        if lv is None and i in D: lv = D[i]['tier']
        prev = [levf.get(j) if levf.get(j) is not None else D[j]['tier'] for j, _ in lst[:n - 1] if j in D]
        flag = []
        if prev and isinstance(lv, int) and lv < max(prev): flag.append('MET BEFORE an earlier step of its thread (level %s after level %s)' % (lv, max(prev)))
        if '|' in note: flag.append(note.split('|')[1].strip())
        hm.append([thr, n, i, lv, D[i]['title'][:80] if i in D else '', note.split('|')[0].strip(), '; '.join(flag)])
sheet('Harris harmony stays own', ['Thread', 'Order met', 'Id', 'Level final (jazz)', 'Title', 'What is new', 'Flag'], [30, 8, 14, 8, 70, 60, 60], hm, wrap=(4, 5, 6))
sheet('Improvisation path', ['Step', 'Kind', 'Level', 'Title', 'Bars', 'Tempo', 'Keys (today set)', 'Takes', 'Hours (today keys)', 'Hours (research keys)'], [7, 11, 6, 50, 6, 12, 8, 7, 9, 9], [[p['code'], p['kind'], p['lv'], p['title'][:80], p['bars'], f"{p['start']} > {p['target']}", p['keys'], p['n_takes'], R1(H(p['t'])), R1(H(p.get('t_r', 0)))] for p in path if not p['excluded']])
sheet('New exercises (estimates)', ['Code', 'Package', 'Priority', 'Exercise', 'Level', 'Tempo', 'Hours jazz', 'Hours classical'], [8, 14, 12, 60, 6, 10, 8, 8], [[x['code'], x['pkg'], 'must-have' if x['must'] else 'nice to have', x['title'], x['lv'], f"{x['start']} > {x['target']}" if x['target'] else '', R1(H(x['t'])), R1(H(x['tc'])) if x.get('both') else ''] for x in newx])
# classes
cd = collections.Counter()
for q in rows:
    if q['track'] == 'jazz' and isinstance(q['L0'], int) and not q.get('virtual') and not (q['area'] == 'Improvisation' and q['sub'] in ('lines', 'vocabulary')): cd[(q['area'], q['L0'], q['src0'][0])] += 1
sheet('Source classes today', ['Area', 'Level', 'A', 'B', 'C', 'D', 'E', 'O'], [14, 6, 6, 6, 6, 6, 6, 6], [[a, l] + [cd[(a, l, c)] for c in 'ABCDEO'] for a in AR for l in range(9) if any(cd[(a, l, c)] for c in 'ABCDEO')])
# fixes
kf = ck['keyfix']; b8 = ck['bass8']
fx = [['Jazz Bass L8 empty', 'extend the new walking-bass step S-2 (L5-L7) to L8 as a speed stage, 120 to 200 beats a minute, rhythm changes', f"+{b8['hours']} h jazz (estimate)", 'D: no source for the speed (Utah quotes 120)'],
      ['Falling key counts (Connect, Comping, also Fingers, Arpeggios, Hands, Building, Chord melody, Melodic, Transposition)', 'the key sets (keySet) already never fall; the required list falls because content changes. Rule: never require a key no step offers at the level (Comping L8 and jazz Left-hand harmony L8 have only major steps); lower-level passes carry for the keys the level cannot ask. Required keys are recomputed after the moves.', 'in the final column; keySet monotone: 0.0 h', 'red team 5'],
      ['Classical L2 to L3 jump', 'the second minor form (scales-15, -6, -18) is a rotation form of scales-5 (rule 11): its hours leave the table; Hanon 6-10 stays by the research (no grade in any syllabus: class D)', 'applied in the final column', 'ABRSM, Trinity: choice through G5; RCM L2-L3'],
      ['Jazz Hands apart L2 and L5, classical Hands apart L2 and L5, classical Melodic L6, jazz Pieces L2-L5 (the Repertoire area has no drill steps there)', 'Hands apart: the research moved k-indep steps; one step each at L2 and L5 is the research list, no fix without a source: ask; Melodic L6: the by-ear melodic step k-ear-9 is L7; Pieces: no drill steps by design', 'none counted', 'see sheet Empty cells and openings']]
sheet('Thin cells and fixes', ['Problem', 'Proposed fix', 'Effect', 'Source of the fix'], [50, 90, 40, 50], fx, wrap=(0, 1, 2, 3))
sheet('Thin or empty cells', ['Track', 'Sub-area', 'Level', 'Exercises today', 'Exercises after'], [10, 14, 6, 10, 10], [[x['track'], x['sub'], x['level'], x['today'], x['after']] for x in ck['thin']])

# ---- red team sheets
sheet('Target changes', ['Id', 'Track', 'Level today', 'Level final', 'Target today (bpm in the step note value)', 'Target final', 'Notes a second today', 'Notes a second final', 'Rule'], [16, 10, 8, 8, 14, 12, 10, 10, 50], [[x['id'], x['track'], x['L0'], x['L1'], x['old_bpm'], x['new_bpm'], x['old_nps'], x['new_nps'], x['note']] for x in sorted(ck['tchanges'], key=lambda x: (x['track'], x['id']))] + [[i, 'jazz', '', '', '', b, '', '', 'SPEED line / red team: lowered to the level speed'] for i, b in sorted(m['TGT'].items())], wrap=(8,))
sheet('Moves up and down', ['Id', 'Track', 'Level today', 'Level final', 'Direction', 'Earned level kept as'], [16, 10, 8, 8, 8, 50], [[i, tr, a, b, 'up' if b > a else 'down', 'the level of the pass, stored with it (MOVED_LEVELS pattern, per level)'] for i, tr, a, b in ck['moves_up'] + ck['moves_down']])
sheet('Empty cells and openings', ['Kind', 'Track', 'Sub-area', 'Level', 'Opening level', 'Fix or reason'], [22, 10, 14, 6, 8, 100],
      [['empty cell', e['track'], e['sub'], e['level'], e['opens'], 'see the spec, section 7'] for e in ck['empty']] + [['step under the opening level', u['track'], u['sub'], u['level'], u['opens'], u['id'] + ': kept; the level it sits at is below the first level the sub-area gates'] for u in ck['under_opening']])
sheet('Hand gate', ['Id', 'Track', 'Sub-area', 'Level', 'Family together from', 'Class', 'Kind'], [16, 10, 12, 6, 10, 6, 40], [[b['id'], b['track'], b['sub'], b['level'], b['htl'], b['src'], 'gate: the family has a together step at this level'] for b in ck['ht_gate']] + [[b['id'], b['track'], b['sub'], b['level'], b['htl'], b['src'], 'missing together form: ships before the gate'] for b in ck['ht_missing_form']])
wb.save(OUT + '/piano-levels-final.xlsx')
json.dump(dict(tot=tot, prior=tot_prior, path_t=path_t, path_r=path_r, keyfix=kf, bass8=b8, changes=len(chg)), open(OUT + '/final.json', 'w'), default=str)
print('saved', [w.title for w in wb.worksheets], 'path', round(path_t, 1), 'vs research keys', round(path_r, 1))
for tr in tot:
    for c in cols: print(tr, c, tot[tr][c], R1(sum(tot[tr][c])))
print('keyfix', kf, 'bass8', b8['hours'], 'changes', len(chg))
