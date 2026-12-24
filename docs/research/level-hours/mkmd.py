# Writes REDISTRIBUTION-2026-12-24.md from the model (redistribute.py + report.py). Usage: python -I mkmd.py <out dir> <md path>
import json, sys, collections, re
sys.stdout.reconfigure(encoding='utf-8')
OUT, MD = sys.argv[1], sys.argv[2]
m = json.load(open(OUT + '/model.json', encoding='utf-8')); ag = json.load(open(OUT + '/agg.json', encoding='utf-8'))
vr = json.load(open(OUT + '/verdicts.json', encoding='utf-8')); ck = m['checks']; path = m['path']; disp = m['disp']; newx = m['newx']; rows = m['rows']
H = lambda s: s / 3600
AR = ['Technique', 'Touch', 'Time', 'Harmony', 'Comping', 'Solo piano', 'Improvisation', 'By ear', 'Sight-reading', 'Repertoire (drills)']
KS = [(k.split('|'), v) for k, v in ag.items()]
def tot(tr, c, l=None, a=None):
    return sum(v[0] for (t_, c_, l_, a_, s_), v in KS if t_ == tr and c_ == c and (l is None or int(l_) == l) and (a is None or a_ == a))
def totc(tr, c, l, idx):
    return sum(v[idx] for (t_, c_, l_, a_, s_), v in KS if t_ == tr and c_ == c and int(l_) == l)
LAB = {'today': 'Today', 'moves': 'After the moves', 'imp': '+ improvisation path', 'new': '+ new exercises'}
def line(label, vals, fmt='{:.1f}'): return '| ' + label + ' | ' + ' | '.join(fmt.format(v) for v in vals) + ' | ' + fmt.format(sum(vals)) + ' |'
def table(tr, cols):
    s = ['| ' + tr.capitalize() + ' (hours) | ' + ' | '.join(f'L{i}' for i in range(9)) + ' | Total |', '|---|' + '---|' * 10]
    for c in cols: s.append(line(LAB.get(c, c), [H(tot(tr, c, l)) for l in range(9)]))
    return '\n'.join(s)
def areatable(tr, c):
    s = ['| ' + tr.capitalize() + ', ' + LAB[c].lower() + ' | ' + ' | '.join(f'L{i}' for i in range(9)) + ' | Total |', '|---|' + '---|' * 10]
    for a in AR:
        v = [H(tot(tr, c, l, a)) for l in range(9)]
        if sum(v) > 0.05: s.append(line(a, v))
    s.append(line('**All**', [H(tot(tr, c, l)) for l in range(9)])); return '\n'.join(s)
def subtable(tr, c):
    subs = sorted({k[4] for k, v in KS})
    s = ['| ' + tr.capitalize() + ', ' + LAB[c].lower() + ' | ' + ' | '.join(f'L{i}' for i in range(9)) + ' | Total |', '|---|' + '---|' * 10]
    for sb in subs:
        v = [sum(x[0] for (t_, c_, l_, a_, s_), x in KS if t_ == tr and c_ == c and int(l_) == l and s_ == sb) / 3600 for l in range(9)]
        if sum(v) > 0.05: s.append(line(sb, v))
    return '\n'.join(s)
def cnt(tr, c, idx): return [round(totc(tr, c, l, idx)) for l in range(9)]
b = collections.Counter(x['bucket'] for x in vr if x['in213'])
extra = [x for x in vr if not x['in213']]
exc = [x for x in vr if x['bucket'] != 'accepted']
def esc(s): return str(s).replace('|', '/').replace('\n', ' ')
exc_tab = '\n'.join(f"| {x['id']} | {x['bucket']} | L{x['today']} | {x['jazz'] if x['jazz'] is not None else '-'} / {x['classical'] if x['classical'] is not None else '-'}{(' into ' + x['merge_into']) if x['merge_into'] else ''} | {x['class_today']} / {x['class_prop']} | {esc(x['reason'])} |" for x in sorted(exc, key=lambda x: (x['bucket'], x['sub'], x['id'])))
acc = collections.defaultdict(list)
for x in vr:
    if x['bucket'] == 'accepted':
        fin = ('merged into ' + x['merge_into']) if x['merge_into'] else ('beyond 8' if x['jazz'] == 9 and x['classical'] == 9 else (str(x['jazz']) if x['jazz'] == x['classical'] else f"J{x['jazz']}/C{x['classical']}"))
        acc[x['area']].append(f"{x['id']} L{x['today']}->{fin} ({x['class_today']}>{x['class_prop']})")
acc_tab = '\n'.join(f"- **{a}** ({len(v)}): " + '; '.join(v) for a, v in acc.items())
byl = collections.defaultdict(lambda: [0, 0, 0.0])
for p in path:
    if not p['excluded']: byl[p['lv']][0] += 1; byl[p['lv']][1] += p['n_takes']; byl[p['lv']][2] += p['t'] / 3600
imp_t = [H(tot('jazz', 'today', l, 'Improvisation')) for l in range(9)]
def first_lines(l): return [p for p in path if p['lv'] == l and p['kind'] == 'Lines'][0]
path_tab = '| Level | Steps (Lines + Vocabulary) | Keys | Tempo of the first Lines step | Takes to close all keys | Hours | Hours today |\n|---|---|---|---|---|---|---|\n' + '\n'.join(
    f"| L{l} | {byl[l][0]} | {first_lines(l)['keys']} | {first_lines(l)['start']} > {first_lines(l)['target']} | {byl[l][1]} | {byl[l][2]:.1f} | {imp_t[l]:.1f} |" for l in range(9))
dk = collections.defaultdict(lambda: [0, 0.0])
for i, d in disp.items():
    q = [r for r in rows if r['id'] == i and r['track'] == 'jazz']
    dk[d['kind']][0] += 1; dk[d['kind']][1] += H(q[0]['any0']['t']) if q else 0
disp_tab = '\n'.join(f"| {k} | {v[0]} | {v[1]:.1f} |" for k, v in sorted(dk.items(), key=lambda kv: -kv[1][1]))
nofam = collections.Counter(re.match(r'(.*)-\d+', i).group(1) for i, d in disp.items() if d['kind'] == 'no place')
new_must = [x for x in newx if x['must']]; new_nice = [x for x in newx if not x['must']]
by_pkg = collections.defaultdict(lambda: [0, 0, 0.0, 0.0])
for x in newx:
    k = by_pkg[x['pkg']]; k[0 if x['must'] else 1] += 1; k[2 if x['must'] else 3] += x['t'] / 3600
pkg_tab = '\n'.join(f"| {k} | {v[0]} | {v[2]:.1f} | {v[1]} | {v[3]:.1f} |" for k, v in sorted(by_pkg.items()))
lh_tab = '\n'.join(f"| {k+1} | L{x['level']} | {x['id']} | {x['title'][:62]} | {x['sub']} | {x['nps']} | {x['target']} |" for k, x in enumerate(ck['lh']))
thin_tab = '\n'.join(f"| {x['track']} | {x['sub']} | L{x['level']} | {x['today']} | {x['after']} |" for x in ck['thin'] if x['after'] == 0 or x['today'] == 0 or x['today'] >= 2)
htb = collections.Counter(x['sub'] for x in ck['ht_break'] if x['track'] == 'jazz')
tc = collections.Counter(x['class_today'] for x in vr if x['in213']); pc = collections.Counter(x['class_prop'] for x in vr if x['in213'])
cols = ('today', 'moves', 'imp', 'new')
gj = {c: [H(tot('jazz', c, l)) for l in range(9)] for c in cols + ('movesAny', 'todayH')}; gc = {c: [H(tot('classical', c, l)) for l in range(9)] for c in cols + ('movesAny', 'todayH')}
ups = {tr: sum(q['upN']['t'] for q in rows if q['track'] == tr and q['upN']) / 3600 for tr in ('jazz', 'classical')}
pathsum = sum(p['t'] for p in path if not p['excluded']) / 3600
cls_ab = len([x for x in vr if x['in213'] and x['class_today'] in ('A', 'B') and x['class_prop'] == 'D'])
S = f'''# Redistribution of the piano exercises over Levels 0-8, checked (2026-12-24)

Status: analysis only. No app code was changed. Files beside this one: `verdicts.json` and `verdicts.csv` (one row a line), `piano-redistribution.xlsx` (21 sheets; plain values; one sheet of the exceptions; reviewer sheets without any verdict), and the scripts `redistribute.py`, `report.py`, `mkmd.py` (they read `docs/research/ledger/ledger.csv`, the two researches and the exported steps; run them in that order).
Rule of the count (owner): an ideal pianist, no mistake; every exercise in every key its level asks, **recounted at the new level**; one form a key, forms rotating; a key closes with two clean takes at the target in two sessions, with the closing rule of 12-24 (each hand two clean takes, hands together counts for both, from the level where the boards ask the family together at least one take together, a one-hand exercise closes on its hand); opening tempi and steps as `calc.ts.txt`. Both researches are canonical for the owner: the default for a line is ACCEPT; a correction or rejection needs a misreading by the extraction, a wrong fact about our app, an owner decision, or a contradiction between the researches (or, from the owner's source rule, a board-based placement against judgement), and the verdict names which. Difficulty decides a level, never the hours.

## 1. Summary

**Hours of the ideal pianist, by level** (hand rule):

{table('jazz', ['today', 'moves', 'imp', 'new'])}

{table('classical', ['today', 'moves', 'imp', 'new'])}

Old count ("any form") after the moves: jazz {sum(gj['movesAny']):.0f} h, classical {sum(gc['movesAny']):.0f} h. Today (any form): jazz {sum(gj['today']):.0f} h, classical {sum(gc['today']):.0f} h, the numbers of the 12-24 table.

- **The 213 lines:** {b['accepted']} accepted, {b['corrected']} corrected, {b['rejected']} rejected, {b['split, not moved']} split (the step stays where it is until the research's form-level levels are put into data), {b['open question']} open question. Besides these, {len(extra)} further rows of mine: two moves the extraction missed, one merge it aimed at the wrong step, two exercises the research did not list. Every correction and rejection is in section 3 with its reason.
- **The extraction misread about 25 lines** (groups "L4; L5", "beyond L8", a merge aimed at the wrong step, a move that is only a form of a step). The biggest: `arpeggios-20` (L4 to L1: the research means the beginner hand-over-hand of 1-2 octaves; ours is 3 and 4 octaves, hands together), the six harmonic-minor "twins" merged into `scales-5` instead of into their major steps, `k-indep-7` (merged and moved the wrong way), `k-modes-4` / `scales-34` / `k-montuno-7` / `k-harm-5` (the second group of a pair read as the first).
- **Improvisation:** the research path replaces 210 steps by 108 steps (72 Lines, 36 Vocabulary; the 8.6 trading fours is not counted: owner 2026-12-14 keeps it beyond Level 8). Jazz Improvisation goes from {sum(imp_t):.0f} h to {pathsum:.0f} h. **{dk['no place'][0]} of today's steps ({dk['no place'][1]:.0f} h) have no place in the path**; their passes can be kept only if they stay in the catalogue (section 4).
- **New exercises:** {len(new_must)} must-have (about {sum(x['t'] for x in new_must)/3600:.1f} h, estimate) and {len(new_nice)} nice-to-have (about {sum(x['t'] for x in new_nice)/3600:.1f} h), plus the missing hand forms of 21 steps.
- **Closing rule against "any form":** +{sum(gj['moves'])-sum(gj['movesAny']):.0f} h jazz (+{(sum(gj['moves'])/sum(gj['movesAny'])-1)*100:.0f} %), +{sum(gc['moves'])-sum(gc['movesAny']):.0f} h classical (+{(sum(gc['moves'])/sum(gc['movesAny'])-1)*100:.0f} %). It breaks in the places of section 6.
- **Sources:** of 1,005 jazz exercises, 60 rest on a board and grade (A), 61 on a board with a derived level (B), 15 on two teaching sources (C), 796 on judgement or a path rating (D), 61 on nothing (E), 12 on an owner decision (O): first pass by rules, not read one by one.
- **Flags:** classical L2 to L3 jumps 2.2x; classical L8 falls 14 % under L7; jazz L8 is still 26 % over L7; key counts fall at two places (a data fact). Section 6 says what difficulty does and does not support.

## 2. How the count works, and what it can not see
- Same model as `calc.ts.txt`: it reproduces the 12-24 table to the second (0.0 % error over 400 exercises). One flaw in it: `calc.ts` passes `targetNps` to `upNps`, which reads `target`, so the halving of the step near the target is never applied; the real app would take about 12 % longer. The tables keep `calc.ts` so that they compare with the table the owner has.
- The first key of an exercise has the climb from the opening tempo, every later key opens at 85 % of the target, forms rotate over the keys.
- A moved step uses the keys of its **new** level (`steps-keys.json`), so a step that moves to L3 asks 13 keys, not the 5 of L1.
- Hand rule in the count: an exercise whose forms are hands apart only (R and L, no hands-together form) asks the second hand too: a further 85 % opening and two takes at the target in every key. An exercise with a hands-together form closes on it (no change). Upper bound, if the rotation serves the hands apart forms separately even where a together form exists: jazz {ups['jazz']:.0f} h, classical {ups['classical']:.0f} h (against {sum(gj['moves']):.0f} and {sum(gc['moves']):.0f}, whole catalogue after the moves).
- Estimates: the new exercises and the improvisation path are costed from their own bars, tempi and keys; source classes are by rule. Target-speed lines: only the step-specific numbers are applied (`k-sharm-3/-4/-7/-8`, `k-lh-7/-8`, `accomp-21/22/25-31/36`, `k-pop-7`, `accomp-3`, `k-nola-1/-2`, `k-comp-1/-2/-6`); the table lines (bass band targets, reading density, chord changes a second, arpeggio targets, Touch tempo) are rules for the speed spec and their effect was not computed.

## 3. Part 1: the moves, line by line

Counts of the 213: accepted {b['accepted']}, corrected {b['corrected']}, rejected {b['rejected']}, split and not moved {b['split, not moved']}, open question {b['open question']}.

### Every correction, rejection, split and question
Columns: id, verdict, level today, final level (jazz / classical), source class of today's placement and of the proposal, reason. The extra rows (not among the 213) are included.

| Id | Verdict | Today | Final | Class today / proposal | Reason |
|---|---|---|---|---|---|
{exc_tab}

### Accepted (the default), by area: id level today -> final (class today > class of the proposal)
{acc_tab}

### Consistency checks
- **Ingredient before use:** {ck['prereq_checked']} pairs checked (shells before a head with shells, rootless, drop 2, two-hand voicings, 6/9 and sharp 11, hands together after each hand, double 3rds, altered dominants ...): **{len(ck['prereq'])} violations after the moves.** A sample of the pairs I could name, not every pair.
- **The improvisation path against the other areas** (by reading): 2.1 swing eighths needs the Time swing step M-7 (new, must-have, L1); 2.2 the blues needs `scales-29` (L2 jazz after the move) and `k-cadlib-27` (L2); 3.5 Dorian needs `scales-19` at L2; 3.6 ii-V-I in guide tones needs shells (`k-cadlib-1`, L3); 5.1 minor ii-V-i needs harmonic minor (`scales-5`, L2); 6.1 altered needs `k-mmhm-6` at L6 (moved there); 7.1 the bridge needs the bebop dominant (`k-modes-3`, L4). All in order.
- **Cells left empty or with one exercise after the moves** (only cells that change, or are empty, or lose exercises):

| Track | Sub-area | Level | Exercises today | Exercises after |
|---|---|---|---|---|
{thin_tab}

  Real gaps: **jazz Bass L8 has none** (its one step `k-cadlib-13` moves to L6); Bass L7 has only the moved `k-lh-10`, and the new S-2 (walking bass by rule, L5 / L6 / L7) fills L5-L7 but not L8, for which a fast walking or stride step is needed (not in the research list). Hands apart L5 has none (`k-indep-5` to L6, `advanced-2` merged). Classical By-ear melodic L6 has none. The others are thin by one exercise because their step moved to the level the research gives; the new exercises add one each where noted.
- **Keys opened at each level** (jazz, required keys of Scales): 1, 5, 9, 13, 18, 24, 24, 24, 24: new keys 1, +4, +4, +4, +5, +6, then none at L6-L8. The hours at L6-L8 do not come from new keys but from 24 keys on ever more exercises (158, 151 and 206 exercises at L6, L7, L8 against 36 at L1 with +4 keys). **Key counts fall in two places** (a data fact, not the research): jazz Connect 9 keys at L3 then 7 at L4, Comping 24 at L7 then 12 at L8 (classical Connect 24 at L6 then 12 at L7).
- **Wrong levels the research did not list:** `k-sharm-7` / `-8` (triads on every degree arpeggiated in all modes, 4.5 notes a second at L0 = the L5 speed): corrected to L3, target 66 (3.3 a second); `k-sharm-3` / `-4` are in the research (L3, jazz L5 for the Harris forms) and their target 110 (3.67 a second) is lowered to 100; Bass jazz L7 was empty (now `k-lh-10` and S-2); Hanon in all keys (`fingers-6`, L2 to L5) lands on the level with the most keys.

## 4. Part 2: the improvisation path replaces today's Lines and Vocabulary

The path as the research states it: Levels 0-8; 72 Lines steps (8 a level: one new thing at a time, a level piece last) and 36 Vocabulary steps (4 a level); one, two or three rules graded a take; each step with its frame (bars, tempo, keys); eighths 68 at Level 3 to 160 at Level 8 for runs, no upper limit; one clean take at the opening tempo opens the next step. Each step is costed with its own bars (a blues chorus 12, a standard 32), its tempo opening > target, and the research's keys (2, 3, 3, 3, 5, 7, 9, 12, 12). Today's required keys are 1, 3, 3, 3, 10, 13, 18, 24, 24: with the owner's rule "every key of the level" read as today's key sets the path would cost about 1.9 times more; which of the two the owner means is not settled here.

{path_tab}

Where the path meets an owner decision: the research's step 8.6 (trading fours) contradicts the owner's decision of 2026-12-14 (Q18: trading fours stays beyond Level 8), so it is not counted; step 4.7 (jazz waltz) takes stage 5d from L5 to L4 (the research says so itself); Dorian at 3.5 agrees with the Technique move of Dorian to L2. Classical learners may open Levels 0-3 of the path as a choice (owner 12-23): about {sum(p['t'] for p in path if not p['excluded'] and p['lv']<=3)/3600:.1f} h, not in any classical total above.

**What happens to today's 210 steps** (jazz hours today in the last column):

| Becomes | Steps | Hours today |
|---|---|---|
{disp_tab}

- *path step* = named in "Maps to" of a Lines step (the stage or lick becomes that step; its passes move with it); *level piece* = only in a level piece; *vocabulary step* = named in a Vocabulary row; *rule or variation* = named only in the rule register or the engine part.
- **No place: {dk['no place'][0]} steps, {dk['no place'][1]:.0f} h.** By family: {', '.join(f'{k} {v}' for k, v in nofam.most_common())}. These are the Barry Harris line family (`harris-*`, `k-harrisline-*`, `k-hlfast-*`), triad pairs (`k-tpair-*`), the context lines (`k-ctx-*`), tune embellishments, stages and others. The research rebuilds the area as rules inside the steps (the rule `harris`, `bebop-scale`, `pivot`, `triad-pair`) and does not list these as steps. To keep their passes they can stay as exercises outside the path (a lines strand, about {dk['no place'][1]:.0f} h if every key is kept), or become forms of the path; **an owner decision, not made here.** The totals do not count them.
- Pass retention: every path step, level piece, vocabulary step and rule keeps the id it maps to, so its passes carry over; the no-place steps keep their passes only if they stay in the catalogue.

## 5. Part 3: what is missing

All hours are estimates (level, tempo and bars from the research; the key count of the level; Touch and Time are not asked per key, owner).

| Package | Must-have | Hours | Nice-to-have | Hours |
|---|---|---|---|---|
{pkg_tab}

Full list with level, tempo, bars and keys: sheet "New exercises (estimates)". Beside them: the missing hand forms of 21 steps (left hand for `k-sharm-1` to `-6`, `-45`, `-46`, `scales-12`, `k-mmhm-25`, `-26`, `arpeggios-5`, `-8`, `-10`, `-14`, `fingers-4`, `-14`; right hand for `scales-34`, `arpeggios-30`, `k-first-6`; hands alone first for `k-gospel-12`) are counted in the last column as the second hand of each key (about {sum(gj['new'])-sum(gj['imp'])-sum(x['t'] for x in new_must)/3600:.1f} h jazz). One step replaces the seven shelved harmonic-minor-from-every-degree steps. The "main lines" of the packages that are rules, not exercises, are not counted.

**Classical left hand: Bass and Left-hand harmony as one topic (18 exercises), by rising difficulty inside each level** (target notes a second):

| # | Level | Id | Exercise | Was | Notes a second | Target tempo |
|---|---|---|---|---|---|---|
{lh_tab}

It is thin as the owner expected: one or two exercises a level, no level empty, and inside each level the order rises by speed. Level 0 has one exercise, so the merge changes no pass. The research's classical cells (SOLO-NEW `P07-8de4b9e6`, pattern by progression by right-hand layer) would be the way to grow it.

## 6. Part 4: the numbers

{areatable('jazz', 'new')}

{areatable('classical', 'new')}

The same by sub-area for all four stages, both tracks, and every exercise with its target tempo, note value, notes a second and keys are in the spreadsheet. By sub-area, jazz, final column:

{subtable('jazz', 'new')}

**Exercises and takes a level** (jazz): exercises today {cnt('jazz','today',2)}, after the moves {cnt('jazz','moves',2)}, final {cnt('jazz','new',2)}; takes today {cnt('jazz','today',1)}, after the moves {cnt('jazz','moves',1)}, final {cnt('jazz','new',1)}. Classical: exercises today {cnt('classical','today',2)}, final {cnt('classical','new',2)}; takes today {cnt('classical','today',1)}, final {cnt('classical','new',1)}.

**Levels that jump or fall against their neighbours (final column), and whether difficulty gives a reason:**
- *Jazz L0, L1, L2 (3.8, 7.6, 12.3 h):* doubling twice on small numbers while the key sets open 1, 5, 9. No change.
- *Jazz L2 to L3 (12.3 to 23.5 h):* L3 takes the triad-and-shell material at 13 keys; the moves bring the Dorian and blues scales down to L2, not up. No difficulty reason.
- *Classical L2 to L3 (6.9 to 15.5 h, 2.2x):* real. The three minor-scale forms leave L2 for L3-L4 (a difficulty reason, backed by ABRSM, which lets the player choose one minor form until G4), `k-sharm-3/-4/-7/-8` leave L0 for L3, and Hanon 6-10 comes down to L3 (the research's reason there is the empty L3 and that Hanon 1-20 is of even difficulty: an hours-shaped reason; but it is the research and the default is accept). L2 is thin (43 exercises). Difficulty gives one thing to look at: the new L2 exercises (H-1, H-5, H-6, T-2, T-8, the missing hand forms) should come first; whether the L3 stays heavy depends on the outside reader's answer on the minor forms.
- *Classical L6 (17.2) under L5 (18.1) and L8 (19.0) under L7 (22.2):* small falls. L8 loses `k-mmhm-*`, `k-modes-*` and the shelved apart-scales to "above Level 8" (difficulty: no board asks them), and L7 gains the diminished and Neapolitan cadences. Nothing to change by difficulty alone.
- *Jazz L8 (67.6 h) is still 26 % over L7 (53.5 h):* L8 keeps 158 exercises at 24 keys (the lick steps `k-keylick-11` to `-20`, `k-gig-*`, `k-solo-*` lines) while keys open no more after L5. No further difficulty reason to move steps out; if the owner wants L7 and L8 even, the lever is the key rule at L8, not the placement.

**The closing rule: where it breaks** (a real exercise each):
1. *A hands-apart-only exercise at or above the level where the boards ask its family together*: {len(ck['ht_break'])} exercise-track rows, {len({x['id'] for x in ck['ht_break']})} exercises, mostly Fingers ({htb['fingers']} jazz), Scales each-hand steps ({htb['scales']}), Articulation ({htb['articulation']}), Arpeggios ({htb['arpeggios']}), Connect ({htb['connect']}), Reading ({htb['reading']}). "At least one take together" can not be met inside these steps (e.g. `scales-2`, `scales-15`, `fingers-4`): it has to be met by the family's together step, so the gate must read the family, not the exercise. Where a family has no together step at the level (Hanon, `fingers-4/-5`, Level 1 Articulation) the rule asks for a new form.
2. *Exercises with a hand missing:* `k-sharm-3` to `-6`, `scales-34` and 15 more have no left (or right) hand form; the rule can not be applied until the Part 3 hand forms exist.
3. *One-hand exercises* (`k-ear-32` the lower part, `k-lh-6` to `-8`, bass lines) close on their hand: no break.
4. *The first take together is harder than the apart takes:* where the boards first ask hands together (Scales L1, Arpeggios L3, Chromatic L4, a 3rd apart L7) the together take opens at the 85 % opening of the apart form; with the rule the first key of such a family takes longer than the table says (see the upper bound).

Levels from which the boards ask hands together (class): Scales L1 (A: ABRSM G1), Arpeggios L3 (A: ABRSM G3), Chromatic L4 (A: ABRSM G4), scales a 3rd / 6th apart L7 / L8 (A: ABRSM G7 / G8), Articulation L1 (A), Fingers L2 (B), Dynamics L2 (B), voicing families L3 (D): sheet "Hands together by family".

## 7. Source classes

Of the 213 lines: today's placement A {tc['A']}, B {tc['B']}, C {tc['C']}, D {tc['D']}, E {tc['E']}, O {tc['O']}; the proposal A {pc['A']}, B {pc['B']}, C {pc['C']}, D {pc['D']}, O {pc['O']}. Weighing: an A placement moved only against another A or an owner decision (three lines rejected on this ground: `arpeggios-7`, `cadences-2`, `cadences-14`; two A against A are open questions: `arpeggios-10`, `arpeggios-30`; `k-sharm-57/-58` are marked A but the grade cited is for 7th chords, not shells, and the owner's chord-order decision of 12-24 breaks the tie); a D or E placement gave way to a sourced one; the three owner placements `k-switch-3/-4/-5` were not moved. The classes are by rule over the code's text (`tierOverride.ts`, Appendix B, the rung tables) and the research line, per-level and per-area counts in the sheet "Source classes today". The weak point: **796 of 1,005 placements rest on judgement or a path rating**, so a research proposal rarely stands against a stronger source: only {cls_ab} of the 213 lines set a board-based placement (A or B) against judgement.

## 8. Disagreements an outside researcher could settle (as questions)
1. Does any board place **dominant and diminished 7th arpeggios from every chord tone** at ABRSM G6-7 / Trinity, or at RCM Levels 9-10 (`arpeggios-10`, `-30`: L7 today, L8 by the research)?
2. Do boards ask **triplets** before ABRSM Grade 6 (`k-rhythm-1`: research L3, calibration L5), and **one minor form at a time** until Grade 4 (`scales-15/-6/-18`)?
3. At which grade do boards ask **blocked four-note chords** (`arpeggios-13`: the research gives L2 for triads and L8 for four-note chords; its own speed table starts four-note blocked chords at L5)?
4. Is RCM Level 10 equal to ABRSM Grade 8 for **chromatic scales in octaves** (`advanced-10`: the research says beyond Level 8, calibration says G8)?
5. Does any board ask **contrary-motion arpeggios** (the research says none; our calibration cites Trinity G7: `arpeggios-6`, `-15`)?
6. Is the **improvised eighth-note speed** of 68 at Level 3 to 160 at Level 8 (groups of four to 204) right, against the piano research's 66 to 176?
7. Should **jazz** learners keep scales a 3rd, 6th and 10th apart (ABRSM G7-8) above Level 6 (`scales-35`)?
8. Should the **Barry Harris line family** (`harris-*`, `k-harrisline-*`, `k-hlfast-*`, `k-tpair-*`) stay as exercises beside the path or be folded into its rules?
9. Is **Hanon in all keys** (`fingers-6`) a Level 2 or a Level 5 exercise, given that the keys are 24 at Level 5?
10. For the owner, not for the reader: `k-switch-3/-4/-5` (his own SW-T placement, L3-L4) are called one level too fast by the research.

## 9. What stays an estimate
All hours of the new exercises, the improvisation path (keys by the research's counts) and the missing hand forms; the effect of the speed-table lines (not applied); the real app's halving of the step near the target (+12 %); every source class (by rule); the six split steps (no form-level data); the 22 prerequisite pairs (a sample). Nothing here was played, seen or run in the app: "done" is 0.
'''
open(MD, 'w', encoding='utf-8').write(S); print('md', len(S))
