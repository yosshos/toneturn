# Tables, verdict files and the spreadsheet from model.json (redistribute.py). Usage: python -I report.py <scratch dir> <out dir>
import json, csv, sys, collections, re
sys.stdout.reconfigure(encoding='utf-8')
S, OUT = sys.argv[1], sys.argv[2]
m = json.load(open(OUT + '/model.json', encoding='utf-8'))
D = {r['id']: r for r in json.load(open(S + '/steps.json', encoding='utf-8'))}
OWN = set(m['checks']['own'])
rows, V, path, disp, newx, ck = m['rows'], m['V'], m['path'], m['disp'], m['newx'], m['checks']
H = lambda s: s / 3600
COLS = ['today', 'todayH', 'movesAny', 'moves', 'imp', 'new']
LAB = {'today': 'Today (any form)', 'todayH': 'Today, hand rule', 'movesAny': 'After the moves (any form)', 'moves': 'After the moves, hand rule', 'imp': '+ improvisation path', 'new': '+ new exercises (must-have, hand forms)'}
AR = ['Technique', 'Touch', 'Time', 'Harmony', 'Comping', 'Solo piano', 'Improvisation', 'By ear', 'Sight-reading', 'Repertoire (drills)']
agg = collections.defaultdict(float); cntx = collections.defaultdict(float); stepc = collections.defaultdict(int)
def add(track, col, lv, area, sub, t, n=0, c=0):
    agg[(track, col, lv, area, sub)] += t; cntx[(track, col, lv, area, sub)] += n; stepc[(track, col, lv, area, sub)] += c
for q in rows:
    tr = q['track']; a, s = q['area'], q['sub']
    if not q.get('virtual'):
        add(tr, 'today', q['L0'], a, s, q['any0']['t'], q['any0']['n'], 1)
        add(tr, 'todayH', q['L0'], a, s, q['hand0']['t'], q['hand0']['n'], 1)
    if q['handN']:
        L = q['L1']
        add(tr, 'movesAny', L, a, s, q['anyN']['t'], q['anyN']['n'], 1)
        add(tr, 'moves', L, a, s, q['handN']['t'], q['handN']['n'], 1)
        if a != 'Improvisation' or tr == 'classical' or q['id'] in OWN:
            add(tr, 'imp', L, a, s, q['handN']['t'], q['handN']['n'], 1)
        nh = q['newhand'] or q['handN']
        if a != 'Improvisation' or tr == 'classical' or q['id'] in OWN:
            add(tr, 'new', L, a, s, nh['t'], nh['n'], 1)
for p in path:
    if p['excluded']: continue
    sub = 'lines' if p['kind'] == 'Lines' else 'vocabulary'
    add('jazz', 'imp', p['lv'], 'Improvisation', sub, p['t'], p['n_takes'], 1); add('jazz', 'new', p['lv'], 'Improvisation', sub, p['t'], p['n_takes'], 1)
for x in newx:
    if not x['must']: continue
    add('jazz', 'new', x['lv'], x['area'], x['sub'], x['t'], x['n'], 1)
    if x.get('both'): add('classical', 'new', x['lv'], x['area'], x['sub'], x['tc'], x['nc'], 1)
def tot(track, col, lv=None, area=None, sub=None):
    return sum(v for (t, c, l, a, s), v in agg.items() if t == track and c == col and (lv is None or l == lv) and (area is None or a == area) and (sub is None or s == sub))
def totn(d, track, col, lv):
    return sum(v for (t, c, l, a, s), v in d.items() if t == track and c == col and l == lv)
res = {}
for tr in ('jazz', 'classical'):
    print('==', tr)
    for c in COLS:
        r = [round(H(tot(tr, c, l)), 1) for l in range(9)]
        print(c.ljust(9), r, round(sum(r), 1)); res[(tr, c)] = r
    print('exercises', {c: [round(totn(stepc, tr, c, l)) for l in range(9)] for c in ('today', 'moves', 'new')})
    print('takes', {c: [round(totn(cntx, tr, c, l)) for l in range(9)] for c in ('today', 'moves', 'new')})
# per area, final column and today
for tr in ('jazz', 'classical'):
    for a in AR:
        print(tr, a.ljust(14), 'today', [round(H(tot(tr, 'today', l, a)), 1) for l in range(9)], 'new', [round(H(tot(tr, 'new', l, a)), 1) for l in range(9)])
json.dump({f'{k[0]}|{k[1]}|{k[2]}|{k[3]}|{k[4]}': [v, cntx[k], stepc[k]] for k, v in agg.items()}, open(OUT + '/agg.json', 'w', encoding='utf-8'))

# ================================================================ deliverables
import csv as _csv
from openpyxl import Workbook
from openpyxl.styles import Font, PatternFill, Alignment
from openpyxl.utils import get_column_letter as gl
LED = {r['id']: r for r in _csv.DictReader(open('docs/research/ledger/ledger.csv', encoding='utf-8'))}
SRC = json.load(open(S + '/moves-src.json')); K = json.load(open(S + '/steps-keys.json', encoding='utf-8'))
TGT = m['TGT']; univ = m['univ']; CLS = ck['cls']
NOTE = {1: 'quarter', 2: 'eighth', 3: 'eighth triplet', 4: 'sixteenth'}
AREA = {q['sub']: q['area'] for q in rows}
def tg(i, proposed=False):
    t = ck['targets'].get(i)
    if not t: return ('', '', '')
    b = TGT.get(i) if proposed else None
    bpm = b or t['bpm']; return (bpm, NOTE.get(t['npb'], str(t['npb'])), round(bpm * t['npb'] / 60, 2))
def bucket(v):
    v = v.split(' ')[0]; return {'accept': 'accepted', 'correct': 'corrected', 'reject': 'rejected', 'split': 'split, not moved', 'question': 'open question'}.get(v, v)
vrows = []
for i, v in V.items():
    r = D[i]; ln = SRC.get(i, [[None]])[0][0]; L = LED.get(ln) if ln else None
    pp = [x.strip() for x in L['text'].split('|')] if L else []
    rl = M_mv = None
    raw = 'merge' if i in json.load(open(S + '/moves.json'))['mg'] else ('beyond L8' if i in json.load(open(S + '/moves.json'))['sh'] else json.load(open(S + '/moves.json'))['mv'].get(i, ''))
    h0 = sum(q['any0']['t'] for q in rows if q['id'] == i) / 3600; h1 = sum(q['handN']['t'] for q in rows if q['id'] == i and q['handN']) / 3600
    c = CLS.get(i) or {'today': ('', ''), 'prop': ('', '')}
    vrows.append(dict(id=i, in213=i in univ, area=AREA.get(r['sub'], ''), sub=r['sub'], title=r['title'], tracks='+'.join(r['tracks']), today=r['tier'], extraction=raw, verdict=v['verdict'], bucket=bucket(v['verdict']), jazz=('merged' if v.get('merge') else v['lj']), classical=('merged' if v.get('merge') else v['lc']), merge_into=v.get('merge') or '', reason=v['why'], line=ln or '', research_level=(pp[2] if len(pp) > 2 else ''), research_reason=(pp[3] if len(pp) > 3 else (pp[-1] if pp else '')), class_today=c['today'][0], class_today_why=c['today'][1], class_prop=c['prop'][0], class_prop_why=c['prop'][1], target_today='%s %s (%s/s)' % tg(i), target_prop='%s %s (%s/s)' % tg(i, True), hours_today=round(h0, 2), hours_after=round(h1, 2)))
json.dump(vrows, open(OUT + '/verdicts.json', 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
with open(OUT + '/verdicts.csv', 'w', encoding='utf-8', newline='') as f:
    w = _csv.DictWriter(f, fieldnames=list(vrows[0].keys())); w.writeheader(); [w.writerow(x) for x in vrows]
cnt = collections.Counter(x['bucket'] for x in vrows if x['in213']); print('verdict buckets (213)', cnt, 'extra', [x['id'] for x in vrows if not x['in213']])
# hands rule upper bound
up = {tr: [round(H(sum(q['upN']['t'] for q in rows if q['track'] == tr and q['upN'] and q['L1'] == l)), 1) for l in range(9)] for tr in ('jazz', 'classical')}
print('upper (apart forms served separately)', up, {k: round(sum(v), 1) for k, v in up.items()})
# jumps: largest contributors at flagged levels
def top(tr, l, n=7):
    xs = sorted([q for q in rows if q['track'] == tr and q['L1'] == l and q['handN']], key=lambda q: -q['handN']['t'])[:n]
    return [(q['id'], q['title'][:38], round(q['handN']['t'] / 3600, 1), q['L0']) for q in xs]
for tr, l in (('classical', 3), ('classical', 4), ('classical', 7), ('jazz', 8), ('jazz', 5), ('jazz', 3)): print('top', tr, l, top(tr, l))

# ================================================================ spreadsheet
HF = Font(bold=True, color='FFFFFF'); FILL = PatternFill('solid', fgColor='4C1D95'); ALT = PatternFill('solid', fgColor='F3EEFF')
wb = Workbook()
def sheet(name, cols, widths, data, wrap=()):
    ws = wb.create_sheet(name[:31]); ws.append(cols)
    for i, w in enumerate(widths, 1): ws.column_dimensions[gl(i)].width = w
    for c in ws[1]: c.font = HF; c.fill = FILL; c.alignment = Alignment(wrap_text=True, vertical='center')
    for d_ in data: ws.append(d_)
    for r_ in ws.iter_rows(min_row=2):
        for ci in wrap:
            if ci < len(r_): r_[ci].alignment = Alignment(wrap_text=True, vertical='top')
    ws.freeze_panes = 'A2'; ws.auto_filter.ref = ws.dimensions; return ws
wb.remove(wb.active)
R1 = lambda x: round(x, 2)
# Read me
ws = wb.create_sheet('Read me'); ws.column_dimensions['A'].width = 130
for tline in ['Piano exercises over Levels 0-8: today, after the checked moves, plus the improvisation path, plus the new exercises. 2026-12-24. Hours are an ideal pianist: no mistakes.',
 'Count: every exercise in every key its level asks (recounted at the NEW level), one form a key, forms rotating; a key closes with two clean takes at the target in two sessions. Hand rule (owner, approved): each hand two clean takes; hands together counts for both; from the level where the boards ask the family together at least one take together; a one-hand exercise closes on its hand. "any form" columns are the old count, shown for comparison.',
 'Opening tempi and steps: the app tempo rules as in calc.ts.txt (which passes targetNps while upNps reads target: the real app halves the step near the target, about 12 % more time; the tables keep calc.ts for comparability).',
 'Source classes: A = a board or graded method names this requirement at this grade; B = close, level derived; C = two or more teaching sources, no board; D = research or own judgement by difficulty; E = no source (a guess); O = owner decision. The class was assigned from the text of tierOverride.ts / Appendix B / the research line by rules, not read one by one: treat it as a first pass.',
 'New exercises and the improvisation path are costed with the same tempo model from their own bars, tempi and keys: estimates. Improvisation keys: the research counts (2,3,3,3,5,7,9,12,12).',
 'Sheet "Reviewer data" holds the data without any verdict, for an independent reader.']:
    ws.append([tline]); ws[ws.max_row][0].alignment = Alignment(wrap_text=True)
# totals
def lvl_row(tr, c): return [R1(H(tot(tr, c, l))) for l in range(9)]
data = []
for tr in ('jazz', 'classical'):
    for c in COLS:
        r_ = lvl_row(tr, c); data.append([tr, LAB[c]] + r_ + [R1(sum(r_))])
    for c in ('today', 'moves', 'new'):
        data.append([tr, 'Exercises: ' + LAB[c]] + [round(totn(stepc, tr, c, l)) for l in range(9)] + [round(sum(totn(stepc, tr, c, l) for l in range(9)))])
        data.append([tr, 'Takes: ' + LAB[c]] + [round(totn(cntx, tr, c, l)) for l in range(9)] + [round(sum(totn(cntx, tr, c, l) for l in range(9)))])
    data.append([tr, 'Upper bound of the hand rule (apart forms served separately)'] + up[tr] + [round(sum(up[tr]), 1)])
sheet('Totals by level', ['Track', 'Column'] + [f'L{i}' for i in range(9)] + ['Total'], [10, 52] + [8] * 10, data)
# area / sub tables
for tr in ('jazz', 'classical'):
    for kind, keyf, items in (('area', lambda a, s: a, AR), ('sub', lambda a, s: s, sorted({q['sub'] for q in rows}, key=lambda s: (AR.index(AREA[s]) if AREA[s] in AR else 99, s)))):
        data = []
        for c in ('today', 'moves', 'imp', 'new'):
            for it in items:
                vals = [R1(H(sum(v for (t, cc, l, a, s), v in agg.items() if t == tr and cc == c and l == lv and keyf(a, s) == it))) for lv in range(9)]
                if any(vals): data.append([LAB[c], it, (AREA[it] if kind == 'sub' else '')] + vals + [R1(sum(vals))])
        sheet(f'{tr.capitalize()} by {kind}', ['Column', kind.capitalize(), 'Area'] + [f'L{i}' for i in range(9)] + ['Total'], [40, 18, 16] + [8] * 10, data)
# exercises
ex = []
for q in rows:
    i = q['id']; r = D[i]; v = V.get(i)
    L1 = q['L1']; t0 = tg(i); t1 = tg(i, True)
    kd0 = K.get(f"{q['sub']}@{q['L0']}") or {}; kd1 = K.get(f"{q['sub']}@{L1}") or {} if isinstance(L1, int) else {}
    kk = 'requiredJazz' if q['track'] == 'jazz' else 'requiredClassical'
    act = 'stays' if not v else ('merged into ' + v['merge'] if v.get('merge') else v['verdict'])
    ex.append([q['area'], q['sub'], q['title'], i, q['track'], q['L0'], L1 if not isinstance(L1, str) else 'merged', act, kd0.get(kk, 0), kd1.get(kk, 0) if kd1 else '', t0[0], t0[1], t0[2], t1[0] if t1[0] != t0[0] else 'same', t1[2] if t1[0] != t0[0] else 'same', q['src0'][0], q['src0'][1], R1(H(q['any0']['t'])), R1(H(q['hand0']['t'])), R1(H(q['handN']['t'])) if q['handN'] else 0, q['handN']['n'] if q['handN'] else 0])
sheet('Exercises', ['Area', 'Sub-area', 'Exercise', 'Id', 'Track', 'Level today', 'Level proposed', 'Action', 'Keys asked today', 'Keys asked at the new level', 'Target tempo today', 'Note value', 'Notes a second', 'Target proposed', 'Notes a second proposed', 'Source class today', 'Source of today level', 'Hours today (any form)', 'Hours today (hand rule)', 'Hours after the moves (hand rule)', 'Takes after'], [14, 14, 50, 14, 9, 7, 9, 28, 8, 8, 8, 12, 8, 9, 9, 8, 38, 9, 9, 9, 7], ex, wrap=(2,))
vcols = ['id', 'in213', 'area', 'sub', 'title', 'tracks', 'today', 'extraction', 'verdict', 'jazz', 'classical', 'merge_into', 'reason', 'class_today', 'class_today_why', 'class_prop', 'class_prop_why', 'research_level', 'research_reason', 'line', 'target_today', 'target_prop', 'hours_today', 'hours_after']
vd = [[x[c] for c in vcols] for x in vrows]
sheet('Verdicts', vcols, [14, 6, 12, 11, 44, 14, 7, 10, 18, 8, 9, 12, 70, 6, 34, 6, 26, 34, 60, 13, 16, 16, 8, 8], vd, wrap=(4, 12, 18))
sheet('Exceptions only', vcols, [14, 6, 12, 11, 44, 14, 7, 10, 18, 8, 9, 12, 70, 6, 34, 6, 26, 34, 60, 13, 16, 16, 8, 8], [[x[c] for c in vcols] for x in vrows if x['bucket'] != 'accepted'], wrap=(4, 12, 18))
pd_ = [[p['code'], p['kind'], p['lv'], p['title'], p['frame'], p['rule'], p['maps'], p['bars'], p['meter'], f"{p['start']} > {p['target']}", NOTE.get(p['npb'], p['npb']), p['keys'], p['n_takes'], R1(p['t'] / 3600), 'not counted: trading fours stays beyond Level 8 (owner 2026-12-14)' if p['excluded'] else ''] for p in path]
sheet('Improvisation path', ['Step', 'Kind', 'Level', 'Title', 'Frame (research)', 'Rule / counted', 'Maps to today', 'Bars a take', 'Meter', 'Tempo open > target', 'Note value', 'Keys', 'Takes to close all keys', 'Hours', 'Note'], [7, 11, 6, 40, 70, 30, 50, 7, 6, 12, 12, 6, 9, 8, 30], pd_, wrap=(3, 4, 5, 6))
dd = []
for i, dsp in disp.items():
    r = D[i]; c = [q for q in rows if q['id'] == i and q['track'] == 'jazz']
    dd.append([i, r['sub'], r['title'][:70], r['tier'], dsp['kind'], dsp['step'], dsp['via'], dsp.get('note', ''), R1(H(c[0]['any0']['t'])) if c else 0])
sheet('Improv today to path', ['Id', 'Today sub', 'Title', 'Level today', 'Becomes', 'Path step', 'Via', 'Note', 'Hours today (jazz)'], [14, 11, 60, 7, 18, 8, 40, 40, 9], dd, wrap=(2,))
nd = [[x['code'], x['id'], x['pkg'], 'must-have' if x['must'] else 'nice to have', x['area'], x['title'], x['lv'], f"{x['start']} > {x['target']}" if x['target'] else '', x['bars'], x['keys'], x['n'], R1(x['t'] / 3600), R1(x['tc'] / 3600) if x.get('both') else '', 'jazz+classical' if x.get('both') else 'jazz', 'ESTIMATE', x['text'][:200]] for x in newx]
sheet('New exercises (estimates)', ['Code', 'Ledger id', 'Package', 'Priority', 'Area', 'Exercise', 'Level', 'Tempo', 'Bars', 'Keys', 'Takes', 'Hours jazz', 'Hours classical', 'Track', 'Status', 'Research text'], [8, 14, 14, 12, 12, 60, 6, 10, 6, 6, 7, 8, 8, 14, 10, 80], nd, wrap=(5, 15))
sheet('Classical left hand (18)', ['Order', 'Level', 'Id', 'Exercise', 'Was', 'Level today', 'Notes a second target', 'Target tempo', 'Note value', 'Most chords in a form'], [6, 6, 12, 60, 12, 8, 10, 8, 10, 8], [[k + 1, x['level'], x['id'], x['title'], x['sub'], x['today'], x['nps'], x['target'], NOTE.get(x['npb']), x['chords']] for k, x in enumerate(ck['lh'])], wrap=(3,))
sheet('Hand rule breaks', ['Id', 'Track', 'Sub-area', 'Level', 'Level from which the boards ask hands together', 'Class', 'Exercise'], [14, 9, 12, 6, 14, 6, 60], [[x['id'], x['track'], x['sub'], x['level'], x['htl'], x['src'], x['title']] for x in ck['ht_break']])
sheet('Hands together by family', ['Family', 'From level', 'Class', 'Source'], [14, 10, 6, 90], [[k, v[0], v[1], v[2]] for k, v in {**ck['htl'], **ck['htstep']}.items()])
sheet('Thin or empty cells', ['Track', 'Sub-area', 'Level', 'Exercises today', 'Exercises after the moves'], [10, 14, 6, 10, 10], [[x['track'], x['sub'], x['level'], x['today'], x['after']] for x in ck['thin']])
sheet('Keys opened', ['Sub-area', 'Level', 'Keys required (jazz)', 'Keys required (classical)', 'New keys at this level (jazz)'], [14, 6, 12, 12, 12], [[s, l, v[l][0], v[l][1], v[l][0] - (v[l - 1][0] if l else 0)] for s, v in ck['keys'].items() for l in range(9)])
cd = collections.Counter()
for k_, n_ in ck['today_cls'].items():
    a_, l_, c_ = k_.split('|'); cd[(a_, int(l_), c_)] += n_
sheet('Source classes today', ['Area', 'Level', 'A', 'B', 'C', 'D', 'E', 'O'], [14, 6, 6, 6, 6, 6, 6, 6], [[a, l] + [cd[(a, l, c)] for c in 'ABCDEO'] for a in AR for l in range(9) if any(cd[(a, l, c)] for c in 'ABCDEO')])
# reviewer data (no verdicts)
rv = []
for q in rows:
    if q['track'] != 'jazz' and not ('classical' in D[q['id']]['tracks'] and 'jazz' not in D[q['id']]['tracks']): pass
    i = q['id']; t0 = tg(i); ln = SRC.get(i, [[None]])[0][0]; L = LED.get(ln) if ln else None; pp = [x.strip() for x in L['text'].split('|')] if L else []
    kd0 = K.get(f"{q['sub']}@{q['L0']}") or {}; kk = 'requiredJazz' if q['track'] == 'jazz' else 'requiredClassical'
    rv.append([q['area'], q['sub'], q['title'], q['track'], q['L0'], pp[2] if len(pp) > 2 else '', pp[3] if len(pp) > 3 else '', q['src0'][0], q['src0'][1], CLS.get(i, {}).get('prop', ['', ''])[0], t0[0], t0[1], t0[2], kd0.get(kk, 0), R1(H(q['any0']['t']))])
sheet('Reviewer data', ['Area', 'Sub-area', 'Exercise', 'Track', 'Level today', 'Level the research asks (as written, only where it names one)', 'Reason in the research (as written)', 'Source class of today level', 'Source of today level', 'Source class of the research placement', 'Target tempo today', 'Note value', 'Notes a second', 'Keys asked today', 'Hours today (ideal pianist, any form)'], [14, 12, 50, 9, 7, 40, 60, 8, 36, 8, 8, 12, 8, 8, 9], rv, wrap=(2, 5, 6))
sheet('Reviewer - improvisation', ['Step', 'Kind', 'Level', 'Title', 'Frame', 'Rule', 'Bars', 'Tempo open > target', 'Keys', 'Hours (estimate)'], [7, 11, 6, 40, 70, 30, 7, 12, 6, 8], [[p['code'], p['kind'], p['lv'], p['title'], p['frame'], p['rule'], p['bars'], f"{p['start']} > {p['target']}", p['keys'], R1(p['t'] / 3600)] for p in path if not p['excluded']], wrap=(3, 4, 5))
sheet('Reviewer - new exercises', ['Code', 'Package', 'Priority', 'Exercise', 'Level', 'Tempo', 'Hours (estimate)'], [8, 14, 12, 60, 6, 10, 8], [[x['code'], x['pkg'], 'must-have' if x['must'] else 'nice to have', x['title'], x['lv'], f"{x['start']} > {x['target']}" if x['target'] else '', R1(x['t'] / 3600)] for x in newx], wrap=(3,))
wb.save(OUT + '/piano-redistribution.xlsx'); print('saved xlsx', [w.title for w in wb.worksheets])
# class counts for the 213
cc = collections.Counter((x['class_today'], x['class_prop']) for x in vrows if x['in213']); print('class today x proposal (213)', sorted(cc.items()))
print('class today', collections.Counter(x['class_today'] for x in vrows if x['in213']), 'prop', collections.Counter(x['class_prop'] for x in vrows if x['in213']))
allc = collections.Counter(q['src0'][0] for q in rows if q['track'] == 'jazz'); print('all jazz exercises by class today', allc, sum(allc.values()))
