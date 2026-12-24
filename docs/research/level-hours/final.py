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
PAR = ck['parents']; CLS = ck['cls']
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
tot_prior = {tr: byl(pag, tr, 'new') for tr in ('jazz', 'classical')}
# improvisation at the research's own key counts (for the comparison only)
path_r = sum(p.get('t_r', 0) for p in path if not p['excluded']) / 3600
path_t = sum(p['t'] for p in path if not p['excluded']) / 3600
ws_data = []
for tr in ('jazz', 'classical'):
    for c in cols: ws_data.append([tr, LAB[c]] + tot[tr][c] + [R1(sum(tot[tr][c]))])
    ws_data.append([tr, 'Last release of this table (improvisation at the research key counts, no syllabus check)'] + tot_prior[tr] + [R1(sum(tot_prior[tr]))])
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
    if q['area'] == 'Improvisation' and tr == 'jazz' and q['sub'] in ('lines', 'vocabulary'): continue
    L1 = q['L1']
    if L1 == 'merged' or (v and v.get('merge') and not q.get('virtual')): fin = 'merged into ' + (v.get('merge') or '')
    elif isinstance(L1, str): fin = L1
    elif isinstance(L1, int) and L1 > 8: fin = 'beyond L8'
    else: fin = L1
    c = CLS.get(i)
    cls_t = c['today'] if c else q['src0']; cls_p = c['prop'] if c else q['src0']
    hn = q['newhand'] or q['handN']
    bpm_p = m['TGT'].get(i); t0 = tgt(r); t1 = tgt(r, bpm_p)
    role = 'virtual form row (form-level level)' if q.get('virtual') else ('form of the scale; first met as its own exercise (one key), then in the rotation' if (i in ('harris-1', 'harris-25', 'harris-26') and tr == 'jazz') else '')
    ex.append([q['area'], q['sub'], q['title'], i, tr, q['L0'] if not q.get('virtual') else '', fin, (V.get(i) or {}).get('verdict', 'stays'), kreq(q['sub'], q['L0'], tr) if not q.get('virtual') else '', kreq(q['sub'], L1, tr) if isinstance(L1, int) and L1 <= 8 else '', t0[0], t0[1], t0[2], t1[0] if bpm_p else 'same', t1[2] if bpm_p else 'same', forms_of(r), cls_t[0], cls_t[1], cls_p[0], cls_p[1], R1(H(q['any0']['t'])), R1(H(hn['t'])) if hn else 0, hn['n'] if hn else 0, role])
for p in path:
    if p['excluded']: continue
    ex.append(['Improvisation', 'path ' + p['kind'].lower(), p['title'][:90], 'path ' + p['code'], 'jazz', '', p['lv'], 'research path', p['keys'], p['keys'], p['start'], '', '', p['target'], '', p['rule'][:40], '', '', 'O' if p['lv'] >= 3 and 'eighth' in p['frame'].lower() else 'D', 'research path; no board for improvised eighth speed (check Q6)', 0, R1(H(p['t'])), p['n_takes'], ''])
for i, (par, kind, conf) in PAR.items():
    r = D[i]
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
hd = [[i, D[i]['title'][:80], D[i]['tier'], ('path ' + par) if kind == 'P' else par, 'rule form' if kind == 'P' else 'technique form', {'c': 'clear', 'w': 'weak: confirm', 'n': 'rule enters at L8'}[conf]] for i, (par, kind, conf) in sorted(PAR.items())]
sheet('Harris forms (107)', ['Id', 'Title', 'Level today', 'Parent', 'Kind', 'Fit'], [16, 70, 8, 22, 16, 22], hd)
sheet('Improvisation path', ['Step', 'Kind', 'Level', 'Title', 'Bars', 'Tempo', 'Keys (today set)', 'Takes', 'Hours (today keys)', 'Hours (research keys)'], [7, 11, 6, 50, 6, 12, 8, 7, 9, 9], [[p['code'], p['kind'], p['lv'], p['title'][:80], p['bars'], f"{p['start']} > {p['target']}", p['keys'], p['n_takes'], R1(H(p['t'])), R1(H(p.get('t_r', 0)))] for p in path if not p['excluded']])
sheet('New exercises (estimates)', ['Code', 'Package', 'Priority', 'Exercise', 'Level', 'Tempo', 'Hours jazz', 'Hours classical'], [8, 14, 12, 60, 6, 10, 8, 8], [[x['code'], x['pkg'], 'must-have' if x['must'] else 'nice to have', x['title'], x['lv'], f"{x['start']} > {x['target']}" if x['target'] else '', R1(H(x['t'])), R1(H(x['tc'])) if x.get('both') else ''] for x in newx])
# classes
cd = collections.Counter()
for q in rows:
    if q['track'] == 'jazz' and isinstance(q['L0'], int) and not q.get('virtual') and not (q['area'] == 'Improvisation' and q['sub'] in ('lines', 'vocabulary')): cd[(q['area'], q['L0'], q['src0'][0])] += 1
sheet('Source classes today', ['Area', 'Level', 'A', 'B', 'C', 'D', 'E', 'O'], [14, 6, 6, 6, 6, 6, 6, 6], [[a, l] + [cd[(a, l, c)] for c in 'ABCDEO'] for a in AR for l in range(9) if any(cd[(a, l, c)] for c in 'ABCDEO')])
# fixes
kf = ck['keyfix']; b8 = ck['bass8']
fx = [['Jazz Bass L8 empty', 'extend the new walking-bass step S-2 (L5, L6, L7) to L8 as a speed stage with the rule "walk through rhythm changes", 120 to 200 beats a minute', f"+{b8['hours']} h jazz (estimate)", 'D: no source for the speed (Utah quotes 120 for walking with shells)'],
      ['Falling key counts: Connect (jazz 9 at L3, 7 at L4; classical 24 at L6, 12 at L7), Comping (jazz and classical 24 at L7, 12 at L8)', 'a data fix: the key set of a level is never smaller than the one before (max of the level and the previous)', f"jazz {kf['jazz']} h per level, classical {kf['classical']} h per level", 'the owner rule "every key" needs keys that do not fall'],
      ['Classical L2 to L3 jump (6.9 to 15.6 h)', 'the second minor form of scales-15, -6, -18 is a rotation form (owner 12-24 rule 3: forms rotate), not a separate step at L3: one source says choice through G5; Hanon 6-10 (fingers-16) stays by the research (no grade in any syllabus: class D, question 9)', 'see the report: the steps weigh about 1.5 h at L3', 'B/C']]
sheet('Thin cells and fixes', ['Problem', 'Proposed fix', 'Effect', 'Source of the fix'], [50, 90, 40, 50], fx, wrap=(0, 1, 2, 3))
sheet('Thin or empty cells', ['Track', 'Sub-area', 'Level', 'Exercises today', 'Exercises after'], [10, 14, 6, 10, 10], [[x['track'], x['sub'], x['level'], x['today'], x['after']] for x in ck['thin']])
wb.save(OUT + '/piano-levels-final.xlsx')
json.dump(dict(tot=tot, prior=tot_prior, path_t=path_t, path_r=path_r, keyfix=kf, bass8=b8, changes=len(chg)), open(OUT + '/final.json', 'w'), default=str)
print('saved', [w.title for w in wb.worksheets], 'path', round(path_t, 1), 'vs research keys', round(path_r, 1))
for tr in tot:
    for c in cols: print(tr, c, tot[tr][c], R1(sum(tot[tr][c])))
print('keyfix', kf, 'bass8', b8['hours'], 'changes', len(chg))
