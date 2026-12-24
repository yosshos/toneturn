# Redistribution check (owner 2026-12-24). Plain python, no app code. Usage: python -I redistribute.py <scratch dir with steps.json, steps-keys.json, calc2.json, moves.json, moves-src.json, improv-parsed.json> <out dir>
# Reads: ledger.csv, the two researches, src/engine/tierOverride.ts (sources of today's levels). Writes verdicts.json and model.json for xl2.py.
import os, csv, json, math, re, sys, collections
sys.stdout.reconfigure(encoding='utf-8')
S, OUT = sys.argv[1], sys.argv[2]
D = {r['id']: r for r in json.load(open(S + '/steps.json', encoding='utf-8'))}
K = json.load(open(S + '/steps-keys.json', encoding='utf-8'))
C2 = json.load(open(S + '/calc2.json', encoding='utf-8'))
M = json.load(open(S + '/moves.json'))
SRC = json.load(open(S + '/moves-src.json'))
IMP = json.load(open(S + '/improv-parsed.json', encoding='utf-8'))
LED = {r['id']: r for r in csv.DictReader(open('docs/research/ledger/ledger.csv', encoding='utf-8'))}
OVT = open('src/engine/tierOverride.ts', encoding='utf-8').read().split('\n')
ADDRESS = ''  # nothing personal is read or written

# ---------------------------------------------------------------- the tempo model (calc.ts.txt, step.ts upNps at quality 1, no context but the target)
GAP = 4.5
def cap(nps): return max(0.035, min(0.2, 0.2 * (2 / max(nps, 0.1)) ** 1.16))
DAMP = False  # calc.ts.txt passes {targetNps} but upNps reads `target`: the real app halves the step near the target (about 12 % more time); the tables keep calc.ts for comparability
def upnps(at, target):
    p = min(0.22, cap(at)); raw = at * (1 + p)
    if DAMP and target and at < target - 1e-9 and abs(raw - target) / target <= 0.1 + 1e-9: p *= 0.5 ** 0.5
    want = at * (1 + p)
    return target if DAMP and target and want >= target - 1e-9 else want
def take(s, bpm): return ((s.get('meter') or 4) + s['beats']) * 60 / bpm + GAP
def climb(s, frm, T):
    n = []; b = min(frm, T); npb = s['npb']
    for _ in range(80):
        n.append(b)
        if b >= T * 0.999: break
        nx = upnps(b * npb / 60, T * npb / 60) * 60 / npb
        b = min(T, max(b + 1, nx))
    return n
def first(s, T, st):
    c = climb(s, st, T); t = 2 * take(s, st) + sum(take(s, b) for b in c) + 2 * (take(s, .8 * T) + take(s, T)); return t, 2 + len(c) + 4
def nxt(s, T):
    c = climb(s, .85 * T, T); return sum(take(s, b) for b in c) + 2 * take(s, T), len(c) + 2

# ---------------------------------------------------------------- per-step cost with the closing rules
ADD_HAND = set('k-sharm-1 k-sharm-2 k-sharm-3 k-sharm-4 k-sharm-5 k-sharm-6 k-sharm-45 k-sharm-46 scales-12 k-mmhm-25 k-mmhm-26 arpeggios-5 arpeggios-8 arpeggios-10 arpeggios-14 fingers-4 fingers-14 scales-34 arpeggios-30 k-first-6 k-gospel-12'.split())
def cost(r, track, level, tgt=None, rule='hand', addhand=False, keys_override=None, tscale=None, offer=None):
    """-> dict(t, n, cells) hours in seconds for one step, one track, at `level`. rule: any | hand | handU"""
    if level is None or level > 8 or not r.get('sub'): return None
    k = K.get(f"{r['sub']}@{level}")
    req = (k.get('requiredJazz' if track == 'jazz' else 'requiredClassical') or 0) if k else 0
    F = [dict(s) for s in r['specs'] if s.get('beats') and s.get('targetBpm')]
    if not F: return None
    if tgt:
        for s in F: s['targetBpm'] = tgt; s['startBpm'] = min(s['startBpm'], tgt * 0.85)
    if tscale and not tgt:
        for s in F: s['targetBpm'] = s['targetBpm'] * tscale; s['startBpm'] = min(s['startBpm'], s['targetBpm'] * 0.8)
    if addhand:
        have = {s['hands'] for s in F}
        for s in list(F):
            if s['hands'] in ('R', 'L') and ('L' if s['hands'] == 'R' else 'R') not in have:
                c = dict(s); c['hands'] = 'L' if s['hands'] == 'R' else 'R'; F.append(c)
    f = r.get('forms') or []; anyMin = any(s.get('minor') for s in F)
    nk = len(r['keys']) or 1
    maj = min(k['major'] if k else 0, nk); mnr = min(k['minor'] if k else 0, nk)
    if offer is not None:   # red-team 5: never require a key that no step offers at the level
        majO, minO = offer
        if not majO: maj = 0
        if not minO: mnr = 0
        req = min(req, maj + mnr) if (maj or mnr) else req
    if keys_override is not None: req = keys_override; maj = min(keys_override, nk); mnr = 0
    if not req: groups = [(F, 1)]
    elif len(f) == 1: groups = [(F, mnr if f[0] == 'minor' else maj)]
    elif anyMin: groups = [([s for s in F if not s.get('minor')], maj), ([s for s in F if s.get('minor')], mnr)]
    else: groups = [(F, min(req, maj + mnr))]
    t = n = cells = 0; seen = set(); one = False; left = max(1, req or 1)
    for L, k0 in groups:
        if not L: continue
        kk = max(1, min(k0 or 1, left)); left = max(0, left - kk)
        for i in range(kk):
            s = L[i % len(L)]; T = s['targetBpm']
            ct, cn = first(s, T, s['startBpm']) if not one else nxt(s, T)
            t += ct; n += cn
            if one and id(s) not in seen: t += take(s, .85 * T); n += 1
            if rule != 'any' and s['hands'] in ('R', 'L'):
                opp = 'L' if s['hands'] == 'R' else 'R'
                os_ = [x for x in L if x['hands'] == opp]; hasRL = any(x['hands'] == 'RL' for x in L)
                if os_ and (rule == 'handU' or not hasRL):
                    et, en = nxt(os_[0], os_[0]['targetBpm']); t += et; n += en
            one = True; seen.add(id(s)); cells += 1
    return dict(t=t, n=n, cells=cells, req=req)

# ---------------------------------------------------------------- sources: today's level
def ov_text(i):
    ls = [l for l in OVT if re.search(r"'" + re.escape(i) + r"(:\d)?'", l)]
    return ' '.join(ls)
APPB = {}
src_ts = open('src/engine/contentTier.ts', encoding='utf-8').read()
mm = re.search(r"export const APPENDIX_B[^{]*\{(.*?)\n\};", src_ts, re.S)
for fam, s in re.findall(r"'?([\w-]+)'?: '([^']*)'", mm.group(1)):
    for tok in s.split():
        ns, v = tok.split(':'); mt = re.match(r'([rRG]?)(\d)', v)
        if ns == '*': APPB[(fam, '*')] = mt.group(1); continue
        a, _, b = ns.partition('-')
        for q in range(int(a), int(b or a) + 1): APPB[(fam, q)] = mt.group(1)
RUNGMOVES = set(re.findall(r"'([\w-]+)': \d", re.search(r"PIANO_RUNG_MOVES[^{]*\{(.*?)\n\};", open('src/engine/drills/topLadder.ts', encoding='utf-8').read(), re.S).group(1)))
BOARD = re.compile(r'(ABRSM|Trinity|RCM|RSL|LCM)')
SOFT = re.compile(r'one level (before|early|after|late)|one level|early for the drill|beside|derived|sight-reading|aural|strict|lenient')
TEACH = re.compile(r'Levine|Harris|Hanon|Galper|Aebersold|Berklee|Czerny|Dohnanyi|Dohnányi|Buckner|Shearing|Barron|Liebman|Mark Levine|RCM|ABRSM Jazz')
def class_today(r):
    i, s = r['id'], r['tierSource']; t = ov_text(i)
    if s == 'spec:override':
        if re.search(r'owner', t, re.I): return 'O', 'owner decision in tierOverride.ts'
        if BOARD.search(t) and re.search(r'(G|Grade|L|Level)\s?\d', t):
            return ('B', 'board named, level derived') if SOFT.search(t) else ('A', 'board and grade named')
        if 'SM §4.1 anchor' in t or TEACH.search(t): return 'C', 'SM 4.1 anchor (audited ladder placement) / teaching sources'
        return 'D', 'spec override by audit / own judgement'
    if s == 'spec:rung':
        if i in RUNGMOVES: return 'A', 'CALIBRATION-PIANO-GRADES 5.2 rung move: grade named'
        if re.match(r'(scales|arpeggios|fingers|advanced|control|cadences)-', i): return 'B', 'rung tier from the ABRSM speed table'
        return 'D', 'rung tier, no board'
    if s == 'spec:table':
        fam, _, n = i.rpartition('-'); kd = APPB.get((fam, int(n) if n.isdigit() else -1), APPB.get((fam, '*')))
        if kd == 'G': return 'B', 'Appendix B grade'
        if kd == 'R': return 'B', 'Appendix B rung tier'
        if kd == 'r': return 'D', 'Appendix B path-rating proposal'
        if kd == '': return 'C', 'Appendix B table value'
        return 'D', 'table'
    return 'E', 'derived from the path rating: no source'
def class_prop(text, verdict=''):
    if not text: return 'D', ''
    if re.search(r'owner', text, re.I): return 'O', ''
    if BOARD.search(text) and re.search(r'(Grade|Level|G|L)\s?\d', text) and not re.search(r'one level (before|early)|hands alone one level', text):
        return 'A', 'board named'
    if BOARD.search(text): return 'B', 'board named, level derived'
    if re.search(r'Levine|Harris|Hanon|Galper|Aebersold|Berklee|Czerny', text): return 'C', 'method named'
    return 'D', 'research judgement by difficulty / order'

# ---------------------------------------------------------------- the 213 and their verdicts
univ = sorted(set(i for i in M['mv'] if D[i]['tier'] != M['mv'][i]) | set(M['mg']) | set(M['sh']))
def src_line(i):
    return LED[SRC[i][0][0]] if i in SRC else None
def parts(i):
    l = src_line(i); return [x.strip() for x in l['text'].split('|')] if l else []
V = {}  # id -> dict(verdict, lj, lc, reason, kind)
def setv(i, verdict, lj, lc, why): V[i] = dict(verdict=verdict, lj=lj, lc=lc, why=why)
# defaults: the extraction, track-aware
for i in univ:
    r = D[i]; T0 = r['tier']; pp = parts(i)
    kind = 'merge' if i in M['mg'] else 'shelve' if i in M['sh'] else 'move'
    why = (pp[3] if len(pp) > 3 else pp[-1] if pp else '')[:170]
    if kind == 'merge': setv(i, 'accept', None, None, 'folded into ' + M['mg'][i] + ': ' + why); V[i]['merge'] = M['mg'][i]; continue
    if kind == 'shelve': setv(i, 'accept', 9, 9, why); continue
    new = M['mv'][i]; lvtxt = pp[2] if len(pp) > 2 else ''
    jazz_only = bool(re.search(r'\(Jazz\)|Jazz L\d|, Jazz|and L5 \(Jazz', lvtxt)) and 'Classical' not in lvtxt
    clas_only = 'Classical only' in lvtxt
    lj = new; lc = new
    if jazz_only: lc = T0
    if clas_only: lj = T0
    setv(i, 'accept', lj if 'jazz' in r['tracks'] else T0, lc if 'classical' in r['tracks'] else T0, why)
    if jazz_only and 'classical' in r['tracks']: V[i]['verdict'] = 'accept (jazz only)'
def O(i, verdict, lj, lc, why, merge=None):
    setv(i, verdict, lj, lc, why)
    if merge: V[i]['merge'] = merge
T = lambda i: D[i]['tier']
O('arpeggios-20', 'reject', T('arpeggios-20'), T('arpeggios-20'), 'misreading: the research means the beginner hand-over-hand arpeggio of one or two octaves; our step is 3 and 4 octaves, hands together, 62 > 77. It stays at L4. A one-octave form is a new exercise at L1 (Part 3).')
for i in ('k-switch-3', 'k-switch-4', 'k-switch-5'):
    O(i, 'reject (owner)', T(i), T(i), 'placed by the owner (SCALE-SWITCHING 2.1, owner:SW-T); the research calls it a level too fast. Not moved: question to the owner.')
O('k-switch-7', 'accept', 8, 8, 'inside the spec range [6,8] of its own placement (nps rungs): the speed stage at L8')
O('k-indep-7', 'reject', 1, 1, 'misreading twice: the move to L3 is not in the line; the line merges the harmonic-minor twin k-indep-12 into control-8. L1 is class A (Trinity group 1, tone and balance from the first grade).')
O('k-indep-12', 'correct (merge)', None, None, 'the line P03-7672c5bb absorbs k-indep-12 (harmonic minor, one hand loud) into control-8; the extraction merged k-indep-7 into k-indep-12 and moved it', merge='control-8')
for i, tg, why in (('k-indep-9', 'k-indep-1', 'held notes'), ('k-indep-10', 'k-indep-3', 'two voices in one hand'), ('k-indep-11', 'k-indep-6', 'legato and staccato'), ('k-keyx-6', 'k-keyx-1', 'broken octaves'), ('k-keyx-7', 'k-keyx-3', 'canon / ostinato'), ('advanced-7', 'k-indep-5', 'polyrhythm')):
    O(i, 'correct (merge target)', None, None, f'the line folds the harmonic-minor / more-keys twin into the key axis of its major step ({why}), not into scales-5 as read; its own move line is void once folded', merge=tg)
O('k-modes-10', 'correct', 4, 4, 'two lines: move to L4, and merge into k-switch-1 (L2). A merge at L2 would put the modes through the parent scale at L2, against the research own L4. Kept as its own form at L4.')
O('k-modes-3', 'accept', 4, 4, 'bebop dominant each hand L4')
O('k-modes-4', 'correct', 5, 5, 'extraction misread the pair "L4; L5": hands together is L5 (one level after each hand, as in the code)')
O('scales-34', 'correct', 5, 5, 'same misread: hands together is L5')
O('k-modes-9', 'accept (jazz only)', 5, T('k-modes-9'), 'all modes on one root: L5 (Jazz); modes through the parent (k-modes-10) is L4')
O('k-montuno-7', 'correct', 6, 6, 'misread "L4; L5 -> L5; L6": the second group moves to L6'); O('k-montuno-15', 'correct', 6, 6, 'misread "L4; L5 -> L5; L6": the second group moves to L6')
O('k-harm-4', 'accept', 6, 6, 'voicing level + 1: drop 2 under the melody L6')
for i in ('k-harm-5', 'k-tex-12'): O(i, 'correct', 7, 7, 'misread "L6; L7": the second group moves to L7 (drop 3 and So What under a melody)')
O('cadences-5', 'split', 7, 7, 'two lines: Neapolitan L7, augmented 6th L8 (that form is cadences-13). Counted at L7 with the Neapolitan form.')
O('k-sharm-3', 'correct', 3, 3, 'major and modes L3; target lowered from 110 to 100 (3.3 notes a second, the L3 speed) as the SPEED line asks')
O('k-sharm-4', 'correct (split)', 5, 3, 'minor L3 in both tracks; the Harris scale forms L5 jazz. Counted L5 jazz, L3 classical.')
O('arpeggios-13', 'question', T('arpeggios-13'), T('arpeggios-13'), 'the research gives L2 for triads and L8 for four-note chords; the generated step shows chord lists of 7 left-hand chords per form and no chord size. Unresolved: stays L8 until the generator is read. SPEED table says four-note blocked chords start at L5 (the two researches disagree)')
O('arpeggios-8', 'accept (split)', 2, 2, 'one octave L2, two octaves L3: counted at L2')
O('scales-17', 'accept (split)', 0, 0, 'D minor one octave L0 (ABRSM Initial); the two-octave forms stay L1')
O('scales-16', 'reject', T('scales-16'), T('scales-16'), 'already in the code: options :0 and :1 (C major, contrary) are placed at L1 by SPEC-PIANO-DEPTH Q2')
O('control-4', 'reject', T('control-4'), T('control-4'), 'options :0/:1 (one hand) are already L2 in the code; hands together stays L5 (class B: Trinity G7 one level before) against the research L3 (class D)')
O('control-13', 'reject', T('control-13'), T('control-13'), 'one-hand options already L3; together stays L6 (Trinity G7, class B) against the research L5 (D)')
O('fingers-9', 'split (not moved)', T('fingers-9'), T('fingers-9'), 'mordent and grace note L3, the rest L5: needs form-level levels; step counted at L5')
O('k-rhythm-1', 'split (not moved)', T('k-rhythm-1'), T('k-rhythm-1'), '8ths L1 accepted for that form; triplets: ABRSM sight-reading G6 puts them at L5 (class A) against the research L3 (D) -> stay; 16ths L3 already in code (:2). Step counted at its level.')
O('k-vocab-10', 'split (not moved)', T('k-vocab-10'), T('k-vocab-10'), 'six variants over three levels (2 and 4 L2, the "and" L7, the gap L8): step stays L8 until split')
O('k-rhythm-15', 'split (not moved)', T('k-rhythm-15'), T('k-rhythm-15'), 'duplets and triplets L7, 12/8 and 2/2 L8: step stays L8 until split (Classical L7 has nothing else: add the split)')
O('control-6', 'accept (split)', 4, 4, 'two-note chords L4, three and four notes L5: counted at L4')
O('k-ear-32', 'reject', T('k-ear-32'), T('k-ear-32'), 'misreading: the step stays L7 (ABRSM G7 lower part, class A); only its bass-only variant opens at L5')
O('k-ear-9', 'accept (split)', 7, 7, 'both parts L7 (ABRSM G7 lower part); the upper-part variant stays L6')
O('advanced-10', 'correct', 8, 8, 'the line says beyond L8 and the extraction read L8; RCM L10 is read as ABRSM G8 in CALIBRATION, so L8 is kept; an open question for the outside reader')
O('advanced-12', 'reject', T('advanced-12'), T('advanced-12'), 'misread "beyond L8": only the together variants go beyond; hands alone stays L7 (ABRSM G7, class A)')
O('advanced-8', 'split (not moved)', T('advanced-8'), T('advanced-8'), 'three unrelated things in one step: split along rows or drop; no level change until split')
for i in ('arpeggios-6', 'arpeggios-15'):
    O(i, 'reject', T(i), T(i), 'the research says contrary-motion arpeggios are in no board; the code cites Trinity G7 for contrary dominant/diminished arpeggios (CALIBRATION-PIANO-GRADES). A fact about our app is wrong; stays')
O('scales-35', 'accept (jazz only)', 9, T('scales-35'), 'melodic minor a 3rd, 6th, 10th apart: ABRSM G7-8 (class A) keeps it for classical at L7; jazz may shelve it (owner question 7, optional above Level 6)')
O('scales-39', 'accept', 9, 9, 'Harris scales apart: no board asks it')
O('arpeggios-2', 'accept', 6, 6, 'ABRSM G7 / RCM L7 (hands alone one level before)')
O('k-sharm-7', 'correct (own find)', 3, 3, 'not in the research list: triads on every degree, arpeggiated, in all modes at 4.5 notes a second (90) at L0 = the L5 speed; ordered after k-sharm-43 (root-position triads on every degree, L2). Proposed L3, target 66 (3.3), class D')
O('k-sharm-8', 'correct (own find)', 3, 3, 'same as k-sharm-7 for minor and the Harris scales')
for i in ('k-mmhm-7', 'k-mmhm-8', 'k-mmhm-9', 'k-mmhm-11', 'k-mmhm-12', 'k-mmhm-26'):
    O(i, 'accept (replaced)', 9, 9, 'replaced by one step "harmonic minor from every degree" (new exercise, Part 3)')
O('arpeggios-7', 'reject', T('arpeggios-7'), T('arpeggios-7'), 'class A today (ABRSM Jazz G4-5 names maj7 / m7 / half-diminished broken arpeggios) against the research judgement "an early-grade jazz requirement" (class D): a placement by a board moves only against another board. Stays L4.')
for i in ('cadences-2', 'cadences-14'):
    O(i, 'reject', T(i), T(i), 'today L4 rests on the keyboard-harmony tradition (about G5) and RCM L9 for the cadential 6/4 (CALIBRATION 5.2); the research gives only an order argument (a level has one step). Stays; the empty Classical L3 is filled with new exercises instead (H-1, H-5, H-6)')
for i in ('arpeggios-10', 'arpeggios-30'): V[i]['why'] += ' [A against A: the app cites ABRSM G6 / Trinity for the dominant 7th; the research cites RCM L9-10. Open question for the outside reader]'
V['k-mmhm-7']  # keep
for i in ('jazz-5',): V[i]['why'] += ' (its 12 variants are separate rows in the Jazz table already moved to L6-L7)'
# owner-decision check results are recorded in the reasons above; anything else follows the researches (owner: canonical)
# ---- 2026-12-24 evening: the owner's decisions and the syllabus check (SYLLABUS-CHECK-2026-12-24.md); verified in code first:
#      genBlocked (generate.ts ~3641) is three-note triads unless kind 'blocked-7'; scales-35 is mel() = melodic minor (topLadder.ts line 107)
O('arpeggios-13', 'split (form level)', 4, 4, 'syllabus check Q3: our step is triads (genBlocked); RCM solid triads HS L1-L3, HT 2 octaves L4. Hands apart L1, together L4; counted: the together form at L4, the apart forms as a virtual row at L1. Today L8 is wrong (the four-note blocked form is the separate kind blocked-7).')
O('advanced-10', 'correct', 9, 9, 'syllabus check Q4: chromatic scale in octaves is RCM L10 only, and RCM 10 sits above ABRSM G8 (ABTD accepts RCM 9 for G8): beyond Level 8 (a speed stage at L8, never a level target)')
O('scales-35', 'correct', 9, 9, 'syllabus check Q7 (verified in code: scales-35 is melodic minor apart): no board asks melodic minor a 3rd, 6th or 10th apart (ABRSM G7 harmonic or major, G8 a 6th; RCM L10 major only): beyond Level 8 in both tracks. Overrides the earlier class A claim, which cited the major-scale rows.')
O('arpeggios-6', 'split (form level)', 6, 6, 'syllabus check Q5: contrary-motion arpeggios exist (Trinity G7, triads, 2 octaves HT); the research fact "in no board" is wrong. Parallel 4 octaves stays L6, the contrary form is L7. Counted at L6 / L7 as two rows.')
O('arpeggios-15', 'split (form level)', 7, 7, 'syllabus check Q5: Trinity G8 asks the minor contrary form (F# minor), so the minor form is L8; the contrary dominant and diminished 7ths have no source (CALIBRATION misquotes Trinity): they stay where they are, class E, an open question. Counted: major L7, minor L8.')
for i in ('arpeggios-17', 'k-ear-7'):
    O(i, 'correct (RCM 10)', 9, 9, 'recheck of the placements resting on RCM Level 10: RCM 10 is above ABRSM G8 (syllabus check Q4), so a placement that rests on RCM 10 alone is beyond Level 8 (a speed stage at L8). Default; the alternative is to keep L8 as the top of the scale (owner decision).')
O('cadences-2', 'accept', M['mv'].get('cadences-2', T('cadences-2')), M['mv'].get('cadences-2', T('cadences-2')), 'reverses the earlier rejection: today L4 cited RCM L9 for the cadential 6/4, but RCM L9 is the ABRSM G8 level (syllabus check Q4) and cannot support L4; the other basis is a tradition marked unverified. The research gives the order argument (class D against D): accept.')
for i in ('scales-15', 'scales-6', 'scales-18'):
    if i in V: V[i]['why'] += ' [syllabus check Q2b: one minor form is the player\'s choice through G5 (ABRSM, Trinity), not G4; RCM asks both HS at L2. The second form is a rotation form, not a separate demand (owner 12-24).]'
if 'k-rhythm-1' in V: V['k-rhythm-1']['why'] += ' [syllabus check Q2a: triplets as a steady pattern are L3 (Trinity G1, RCM L1/L3); as a reading rhythm ABRSM G6, so L5 stays for reading and switching; split by form]'

TGT = {'k-sharm-3': 100, 'k-sharm-4': 100, 'k-sharm-7': 66, 'k-sharm-8': 66, 'k-lh-7': 80, 'k-lh-8': 108, 'accomp-30': 92, 'accomp-31': 100, 'k-pop-7': 78, 'accomp-3': 80, 'k-nola-1': 80, 'k-nola-2': 80, 'k-comp-1': 120, 'k-comp-2': 120, 'k-comp-6': 132}
for i in ('accomp-21', 'accomp-22', 'accomp-25', 'accomp-26', 'accomp-27', 'accomp-28', 'accomp-29'):
    if i in D: TGT[i] = round(max(s['targetBpm'] for s in D[i]['specs'] if s.get('targetBpm')) * 0.85)
if 'accomp-36' in D: TGT['accomp-36'] = round(max(s['targetBpm'] for s in D['accomp-36']['specs'] if s.get('targetBpm')) * 4.2 / 5.3)

# ---- red team of SPEC-LEVELS-2 v0.1 (owner 2026-12-24 evening): placements looked at again
TGT.update({'k-sharm-45': 80, 'k-sharm-46': 80, 'k-gospel-12': 66})
O('jazz-5', 'reject (owner: nothing playable disappears)', T('jazz-5'), T('jazz-5'), 'chord scales: a step open today stays open at its level (L5-L7); the earlier shelving is withdrawn')
O('fingers-7', 'correct', 5, 5, 'red team: Hanon Part II 39-43 (scales and arpeggios) targets 4.6 notes a second at L3, above Hanon 11-15 at L4 (4.0) and the L5 speed: placed L5, between Hanon 11-15 (L4) and 16-20 (L6). Class D (order of the book; no board grades Hanon).')
for i in ('k-sharm-5', 'k-sharm-6'): O(i, 'correct', 6, 6, 'red team: double 3rds in one hand are Trinity G6 (A) and ABRSM G7 (A, the scale at speed); this step is the slow chord form (1.5 a second): L6. Two boards disagree by one grade: a question for the outside reader.')
O('k-keyx-5', 'correct', 4, 4, 'red team: a scale hands together over a left-hand ostinato is 3.33 notes a second (the L4 speed) and asks hand independence (k-indep-1 at L1-L2 only holds notes): L4. Class D.')
O('k-read-10', 'split (not moved)', T('k-read-10'), T('k-read-10'), 'red team: 6/8 and 3/4 reading is Grade 4, the quick-study format (a 30-second look) is the L6 step: the format stays L6; the 6/8 and 3/4 content is a form at L4')
for i in ('k-sharm-45', 'k-sharm-46'): V.setdefault(i, dict(verdict='accept (target lowered)', lj=T(i), lc=T(i), why='red team: 4.0 notes a second at L3 against the L3 speed 2.7: the level stays (cells on one hand), the target is lowered to 80 (2.67 a second), as k-sharm-3 and -4 were'))
O('k-gospel-12', 'accept (jazz only, target lowered)', 2, 6, 'jazz L2 (ABRSM early jazz grades, class A); the target was 3.33 a second against the L2 speed 2.2: lowered to 66')

# ---- v0.4 (owner model 2026-12-24 night): the melodic Harris exercises are general figures, FIGURE x ORNAMENT x SCALE; the Harris scale
# is met first as a plain scale (one new thing at a time) and then comes under figures already passed. Moves from the matrix:
for _i, _l, _w in (('harris-1', 3, 'the major 6th-diminished scale as a plain scale: 2.5 notes a second is inside the L3 cap (2.7); the major scale itself opens at L2'),
                   ('harris-25', 4, 'the minor 6th-diminished scale: one level after the major one'),
                   ('harris-26', 5, 'the dominant 7th- and 7b5-diminished scales: one level after the minor one'),
                   ('harris-19', 5, 'the pivot = a 7th chord arpeggiated in an inversion up the scale (owner); the 7th arpeggio opens at L4 and the inversion leap adds one level'),
                   ('harris-20', 6, 'the pivot on the Harris scales (6 and diminished 7th): after the plain pivot (L5) and the Harris scale as a plain scale'),
                   ('harris-21', 7, 'the pivot from every chord tone and its mirror: after the pivot on the Harris scale')):
    O(_i, 'move (owner model v0.4)', _l, T0 if False else _l, _w)

# ---- v0.5 (outside research HARRIS-ORDER-OUTSIDE-2026-12-24 where it has the better reason; owner decisions stand over it): moves, jazz track
for _i, _l, _w in (('harris-26', 6, 'the dominant 7th-diminished scale is an advanced variation for jazz players, after the major and minor pair (owner 2026-12-24); the 7b5-diminished scale is a new part at L7'),
                   ('k-dimcol-1', 4, 'research: lower one note of the diminished; the right-hand shape after the dominant 7th in inversions (L3)'),
                   ('k-dimcol-2', 5, 'research and coordinator: raise one note, the twin of lowering one'),
                   ('k-sixdim-13', 5, 'research: one minor 6th, three basses: a naming idea, easy to play'),
                   ('k-sixdim-7', 5, 'research: the dominant b9 from the related diminished is in his basics'),
                   ('k-sixdim-8', 6, 'research: ii-V-I in sixths, the first use in a progression'),
                   ('k-sixdim-5', 6, 'research: diminished passing chords at 6'),
                   ('k-sixdim-9', 7, 'research: a standard in sixths and diminished, the scale used in a tune'),
                   ('k-sharm-38', 8, 'research: three voices (the step holds two ideas, split in section 11)'),
                   ('k-sharm-36', 5, 'research: the sixth on the fifth at L5'),
                   ('k-sharm-32', 6, 'research: minor ii-V-i voicings at 6 (the lines go to the improvisation path)'),
                   ('k-harrisline-30', 8, 'research: no Level 9; the outline opens with its tune'),
                   ('k-harrisline-10', 5, 'research: the outline of rhythm changes opens with the tune')):
    O(_i, 'move (research v0.5)', _l, T(_i), _w)

# ---------------------------------------------------------------- final levels and hours
def level_of(r, track, after):
    i = r['id']
    if not after: return r['tier']
    v = V.get(i)
    if not v: return r['tier']
    if 'merge' in v and v['merge'] is not None: return 'merged'
    lv = v['lj'] if track == 'jazz' else v['lc']
    return r['tier'] if lv is None else lv
AREA = {'scales': 'Technique', 'arpeggios': 'Technique', 'fingers': 'Technique', 'hands': 'Technique', 'dynamics': 'Touch', 'balance': 'Touch', 'articulation': 'Touch', 'pedal': 'Touch', 'pulse': 'Time', 'subdivision': 'Time', 'oddmeter': 'Time', 'build': 'Harmony', 'connect': 'Harmony', 'comping': 'Comping', 'bass': 'Solo piano', 'lhharmony': 'Solo piano', 'reharm': 'Solo piano', 'chordmelody': 'Solo piano', 'vocabulary': 'Improvisation', 'lines': 'Improvisation', 'melodic': 'By ear', 'harmonic': 'By ear', 'transpose': 'By ear', 'sing': 'By ear', 'reading': 'Sight-reading', 'pieces': 'Repertoire (drills)'}
rows = []
for r in D.values():
    if not r.get('sub'): continue
    for track in ('jazz', 'classical'):
        if track not in r['tracks']: continue
        L0 = r['tier']
        if L0 is None or L0 > 8: continue
        c_today_any = cost(r, track, L0, rule='any'); c_today_hand = cost(r, track, L0, rule='hand')
        if not c_today_any: continue
        L1 = level_of(r, track, True)
        tg = TGT.get(r['id'])
        if L1 == 'merged' or (isinstance(L1, int) and L1 > 8):
            c1a = c1h = c1u = None
        else:
            c1a = cost(r, track, L1, tg, 'any'); c1h = cost(r, track, L1, tg, 'hand'); c1u = cost(r, track, L1, tg, 'handU')
        # with the missing hand forms (Part 3)
        c2 = None if c1h is None else (cost(r, track, L1, tg, 'hand', addhand=True) if r['id'] in ADD_HAND else c1h)
        rows.append(dict(id=r['id'], track=track, sub=r['sub'], area=AREA.get(r['sub'], '?'), title=r['title'], L0=L0, L1=L1, src0=class_today(r), any0=c_today_any, hand0=c_today_hand, anyN=c1a, handN=c1h, upN=c1u, newhand=c2))

# ---- 2026-12-24 evening: form-level splits, the Harris scale forms, parents of the 107 steps
_ns = {}; exec(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'parents_data.py'), encoding='utf-8').read(), _ns)
PARENT = _ns['P']; SCALE_FORMS = _ns['SCALE_FORMS']; OWNIDEA = _ns['OWNIDEA']; FORMGROUP = _ns['FORMGROUP']
FORMSPLIT = {'arpeggios-13': [(1, lambda s: s['hands'] in ('R', 'L')), (4, lambda s: s['hands'] == 'RL')],
             'arpeggios-6': [(6, lambda s: s.get('octaves') == 4), (7, lambda s: s.get('octaves') != 4)],
             'arpeggios-15': [(7, lambda s: not s.get('minor')), (8, lambda s: bool(s.get('minor')))],
             'scales-7': [(2, lambda s: s['hands'] in ('R', 'L')), (4, lambda s: s['hands'] == 'RL')],
             'harris-26': [(6, lambda s: s.get('option') == 2), (7, lambda s: s.get('option') == 3)]}
CAPFAM = ('scales', 'arpeggios', 'fingers', 'control', 'k-modes', 'k-mmhm')
GRADE_NPS = [1.8, 2.0, 2.2, 2.7, 3.3, 4.0, 4.8, 5.3, 5.9]
tchanges = []
def capscale(r, track, L0, L):
    """gradeSpeeds.ts levelGradeCap: a capped family's target never exceeds its content level's grade speed; a level with no
    stated range takes the cap. Down move: min(old, cap). Up move: the cap (an upper bound: a level with a stated range keeps it)."""
    fam = r['id'].rsplit('-', 1)[0]
    if fam not in CAPFAM or not isinstance(L, int) or L > 8 or L == L0: return None
    sp = [s for s in r['specs'] if s.get('targetBpm') and s.get('beats')]
    if not sp or any(s.get('target') for s in sp): return None
    s0 = max(sp, key=lambda s: s['targetBpm'] * s['npb']); old = s0['targetBpm'] * s0['npb'] / 60
    cap = GRADE_NPS[L] * (0.78 if fam == 'arpeggios' else 1.0)
    new = min(old, cap) if L < L0 else cap
    if abs(new - old) < 0.02: return None
    tchanges.append(dict(id=r['id'], track=track, L0=L0, L1=L, old_bpm=round(s0['targetBpm']), new_bpm=round(s0['targetBpm'] * new / old), old_nps=round(old, 2), new_nps=round(new, 2), note='down: min(old, cap)' if L < L0 else 'up: raised to the cap (upper bound)'))
    return new / old
OFFER = {}
def _costs(r2, track, L, tg, keys_override=None, L0=None):
    ts = capscale(r2, track, L0, L) if L0 is not None else None
    of = OFFER.get((r2['sub'], L, track))
    kw = dict(keys_override=keys_override, tscale=ts, offer=of)
    a = cost(r2, track, L, tg, 'any', **kw); h = cost(r2, track, L, tg, 'hand', **kw); u = cost(r2, track, L, tg, 'handU', **kw)
    n = (cost(r2, track, L, tg, 'hand', addhand=True, **kw) if r2['id'] in ADD_HAND else h)
    return a, h, u, n
def _recipe(q):
    """-> (r2, level) the cost recipe of a row: the whole step, one form part, or the Harris form's first key"""
    r = D[q['id']]
    if q.get('formpart') and q['id'] in FORMSPLIT:
        k = q['formk']; L, flt = FORMSPLIT[q['id']][k]; return dict(r, specs=[s for s in r['specs'] if flt(s)]), L, None
    if q.get('harrisform'): return r, q['L1'], 1
    return r, q['L1'], None
_extra = []
for q in list(rows):
    i = q['id']
    if i in SCALE_FORMS and q['track'] == 'classical':
        q.update(L1='jazz only', anyN=None, handN=None, upN=None, newhand=None)
    elif i in FORMSPLIT:
        r = D[i]
        for k, (L, flt) in enumerate(FORMSPLIT[i]):
            zero = dict(t=0, n=0, cells=0, req=0)
            if k == 0: q.update(L1=L, formpart=1, formk=0)
            else: _extra.append(dict(q, L1=L, any0=zero, hand0=zero, virtual=True, formpart=1, formk=k, id=i, title=q['title'] + ' (form at L%d)' % L))
    elif i in SCALE_FORMS:
        if q['track'] == 'classical': q.update(L1='jazz only', anyN=None, handN=None, upN=None, newhand=None)
        # v0.7: each Harris scale is an exercise of its own, closed in every key of its level by the normal rule (jazz only)
rows.extend(_extra)
# the content offered at each (sub, level, track) after the moves: which forms (red-team 5)
for q in rows:
    if isinstance(q['L1'], int) and q['L1'] <= 8 and q.get('anyN') is not None or q.get('harrisform') or q.get('formpart'):
        r = D[q['id']]; fs = set(r.get('forms') or ['major'])
        o = OFFER.setdefault((q['sub'], q['L1'], q['track']), [False, False])
        if 'major' in fs: o[0] = True
        if 'minor' in fs: o[1] = True
# recompute every final cost with the offered keys and the capped targets
for q in rows:
    if q['L1'] == 'merged' or q.get('anyN') is None and not q.get('formpart') and not q.get('harrisform'): continue
    if not isinstance(q['L1'], int) or q['L1'] > 8: continue
    r2, L, ko = _recipe(q)
    a, h, u, n = _costs(r2, q['track'], L, TGT.get(q['id']), keys_override=ko, L0=q['L0'])
    q.update(anyN=a, handN=h, upN=u, newhand=n)


# rule 11: the second minor form is a rotation form of the minor scale (scales-5), not a step of its own: no hours of its own,
# only its first meeting (one take at 85 % of its target, once per parent)
RFORM = {'scales-15': 'scales-5', 'scales-6': 'scales-5', 'scales-18': 'scales-5'}
for q in rows:
    if q['id'] in RFORM and q['handN'] and isinstance(q['L1'], int):
        s = max([s for s in D[q['id']]['specs'] if s.get('targetBpm') and s.get('beats')], key=lambda s: s['targetBpm'])
        c = dict(t=take(s, .85 * s['targetBpm']), n=1, cells=0, req=0)
        q.update(anyN=c, handN=c, upN=c, newhand=c, rform=RFORM[q['id']])

# today's calc2 check
chk = [(x['t'], next((q['any0']['t'] for q in rows if q['id'] == x['id'] and q['track'] == x['track']), None)) for x in C2 if x['q'] == 1][:400]
errs = [abs(a - b) / a for a, b in chk if b]
print('model vs calc2: n', len(errs), 'mean abs rel err', round(sum(errs) / max(1, len(errs)), 4), 'max', round(max(errs), 3))
tot_c2 = sum(x['t'] for x in C2 if x['q'] == 1 and x['track'] == 'jazz'); tot_me = sum(q['any0']['t'] for q in rows if q['track'] == 'jazz')
print('jazz total calc2 h', round(tot_c2 / 3600), 'model h', round(tot_me / 3600))

# ================================================================ Part 2: the improvisation path costed
IK = {0: 2, 1: 3, 2: 3, 3: 3, 4: 5, 5: 7, 6: 9, 7: 12, 8: 12}   # keys per level, the improvisation research (matrix of keys); the owner's rule asks every key of the level
IK_TODAY = {0: 1, 1: 3, 2: 3, 3: 3, 4: 10, 5: 13, 6: 18, 7: 24, 8: 24}   # today's required keys (jazz)
def spec_from(fr, lv, free_s=None):
    fl = fr.lower()
    tm = re.search(r'(\d+) > (\d+)', fr)
    meter = 3 if 'waltz' in fl else 5 if '5/4' in fl else 4
    bars = None
    m = re.search(r'(\d+) times', fr)
    if m and 'band plays one bar' in fl: bars = 16
    if bars is None:
        m = re.findall(r'(\d+)[ -]bars?', fr)
        if m: bars = int(m[0])
    if bars is None:
        m = re.search(r'(\d+|one|two|three|four) choruses?|one chorus', fr)
        per = 12 if 'blues' in fl else 32 if re.search(r'32|aaba|rhythm changes|standard', fl) else 16
        if m:
            w = m.group(1) or 'one'; k = int(w) if w.isdigit() else {'one': 1, 'two': 2, 'three': 3, 'four': 4}[w]; bars = k * per
    if bars is None: bars = 12 if 'blues' in fl else 8
    if free_s: return dict(meter=4, beats=int(free_s * 1.0) - 4 + 0, npb=1, startBpm=60, targetBpm=60), bars
    if tm: a, b = int(tm.group(1)), int(tm.group(2))
    else: a, b = 60, 84
    pm = re.search(r'\(([\d.]+)/s', fr)
    npb = max(1, round(float(pm.group(1)) * 60 / b)) if pm else (3 if 'triplet' in fl and 'quarter-note triplet' not in fl else 2 if 'eighth' in fl else 1)
    return dict(meter=meter, beats=bars * meter, npb=npb, startBpm=a, targetBpm=b), bars
def keyed(s, keys):
    t = n = 0
    for k in range(keys):
        ct, cn = first(s, s['targetBpm'], s['startBpm']) if k == 0 else nxt(s, s['targetBpm'])
        t += ct; n += cn
    return t, n
path = []
for st in IMP['steps']:
    lv = st['lv']; fr = st.get('Frame', '')
    free = 30 if (lv == 0 and st['n'] == 1) else None
    sp, bars = spec_from(fr, lv, free)
    t, n = keyed(sp, IK_TODAY[lv]); t_r, n_r = keyed(sp, IK[lv])
    path.append(dict(t_r=t_r, kind='Lines', lv=lv, n=st['n'], code=f"{lv}.{st['n']}", title=st['title'], frame=fr, rule=st.get('Rule', ''), maps=st.get('Maps to', ''), bars=bars, start=sp['startBpm'], target=sp['targetBpm'], npb=sp['npb'], meter=sp['meter'], keys=IK_TODAY[lv], t=t, n_takes=n, excluded=(lv == 8 and st['n'] == 6)))
for code, cells in IMP['voc']:
    parts_ = [x.strip() for x in cells.split('|')]
    mat, how, cnt, maps = (parts_ + ['', '', '', ''])[:4]
    lv = int(re.match(r'V(\d)', code).group(1)); duty = 'duty' in mat.lower()
    tm = re.search(r'(\d+) > (\d+)', how)
    tg = re.search(r'target is (\d+)|timed to (\d+)', how)
    if tm: a, b = int(tm.group(1)), int(tm.group(2))
    elif tg: b = int(tg.group(1) or tg.group(2)); a = round(b * 0.65)
    else:
        prev = [p for p in path if p['kind'] == 'Lines' and p['lv'] == lv]; a, b = prev[0]['start'], prev[0]['target']
    bars = 8 if duty else 32 if 'whole forms' in mat else 12 if 'jazz blues' in mat else 4
    npb = 2 if re.search(r'eighth|lines|licks|cell|1-2-3-5|enclos|approach', (mat + how).lower()) else 1
    sp = dict(meter=4, beats=bars * 4, npb=npb, startBpm=a, targetBpm=b)
    t, n = keyed(sp, IK_TODAY[lv]); t_r, n_r = keyed(sp, IK[lv])
    path.append(dict(t_r=t_r, kind='Vocabulary', lv=lv, n=int(code.split('.')[1]), code=code, title=mat[:90], frame=how, rule=cnt, maps=maps, bars=bars, start=a, target=b, npb=npb, meter=4, keys=IK_TODAY[lv], t=t, n_takes=n, excluded=False))
# ---- mapping of today's 210 steps
def ids_in(s):
    out = []; pre = None
    for m in re.finditer(r'([a-z][a-z0-9]*(?:-[a-z][a-z0-9]*)*)-(\d+)(?:\s*(?:to|–)\s*-?(\d+))?|(?<![\w])-(\d+)(?:\s*to\s*-?(\d+))?', s):
        if m.group(1): pre = m.group(1); a = int(m.group(2)); b = int(m.group(3) or a)
        elif pre: a = int(m.group(4)); b = int(m.group(5) or a)
        else: continue
        for q in range(a, min(b, a + 40) + 1):
            k = f'{pre}-{q}'
            if k in D: out.append(k)
    return out
stage_src = open('src/engine/improv/stageLadder.ts', encoding='utf-8').read()
codes = re.findall(r"\{ code: '(\w+)', sub: '(\w+)'", stage_src); CODEID = {c: f'k-istage-{i+1}' for i, (c, s_) in enumerate(codes)}
def stage_ids(s):
    out = []
    for m in re.finditer(r'stages?\s+((?:\w\w?(?:,\s*|\s+and\s+|\s*))+)', s):
        for c in re.findall(r'\b(\d[a-z]|v\d)\b', m.group(1)):
            if c in CODEID: out.append(CODEID[c])
    return out
today = {r['id']: r for r in D.values() if r['sub'] in ('lines', 'vocabulary')}
disp = {}
for p in path:
    ref = ids_in(p['maps']) + stage_ids(p['maps'])
    for i in ref:
        if i not in today: continue
        kind = 'level piece' if (p['kind'] == 'Lines' and p['n'] == 8) else ('vocabulary step' if p['kind'] == 'Vocabulary' else 'path step')
        if re.search(r'made into a rule|join after', p['maps']) and i not in stage_ids(p['maps']) and kind == 'path step' and False: kind = 'rule'
        if i not in disp or (disp[i]['kind'] == 'level piece' and kind != 'level piece'): disp[i] = dict(kind=kind, step=p['code'], via=p['title'][:60])
docs = open('docs/research/IMPROV-PATH-FABLE-REV2-2026-12-23.md', encoding='utf-8').read()
for i in today:
    if i in disp: continue
    if re.search(re.escape(i) + r'(?![\w-])', docs) or any(re.search(r'\b' + c + r'\b', docs.replace(' ', ' ')) and False for c in []):
        disp[i] = dict(kind='rule or variation', step='', via='named in the register or the engine sections')
    else: disp[i] = dict(kind='no place', step='', via='')
# special: 8.6 trading fours is against the owner decision 2026-12-14 (Q18)
for i in ('k-istage-35', 'k-bebop-8'):
    if i in disp: disp[i]['note'] = 'trading fours stays beyond Level 8 (owner 2026-12-14, Q18): step 8.6 of the research is not counted'
imp_today = collections.defaultdict(lambda: [0, 0, 0])
for r in today.values():
    if 'jazz' in r['tracks'] and r['tier'] is not None and r['tier'] <= 8:
        c = cost(r, 'jazz', r['tier'], rule='any')
        if c: imp_today[disp[r['id']]['kind']][0] += 1; imp_today[disp[r['id']]['kind']][1] += c['t']; imp_today[disp[r['id']]['kind']][2] += c['n']

# ================================================================ Part 3: the new exercises, estimates
NEWPKG = {'HARM-NEW': ('connect', False), 'TIME-NEW': ('pulse', True), 'TECH-NEW': ('scales', False), 'TOUCH-NEW': ('dynamics', True), 'COMP-NEW': ('comping', False), 'SOLO-NEW': ('bass', False)}
newx = []
for r in LED.values():
    pk = re.match(r'\[([\w-]+)\] new step', r['notes'] or '')
    if not pk or pk.group(1) not in NEWPKG or r['status'] != 'todo': continue
    tx = r['text']; mm_ = re.match(r'\*\*([A-Z]-\d+)\*\*\s*(.*?)\s*\|', tx)
    if not mm_: continue
    sub, exempt = NEWPKG[pk.group(1)]
    must = 'must-have' in r['notes']
    lv = re.search(r'\bL(\d)\b', tx); lv = int(lv.group(1)) if lv else 3
    tm = re.search(r'(\d+) > (\d+)', tx); a, b = (int(tm.group(1)), int(tm.group(2))) if tm else (60, 96)
    bars = re.search(r'(\d+)[- ]bars?', tx); bars = int(bars.group(1)) if bars else (12 if 'blues' in tx.lower() else 8 if 'chart' in tx.lower() else 4)
    kd = K.get(f'{sub}@{lv}') or {}
    keys = 1 if exempt else max(1, kd.get('requiredJazz') or 1)
    npb = 2 if re.search(r'8ths|eighth', tx) else 1
    sp = dict(meter=4, beats=bars * 4, npb=npb, startBpm=a, targetBpm=b)
    t_, n_ = keyed(sp, keys)
    keys_c = 1 if exempt else max(1, kd.get('requiredClassical') or 1); tc_, nc_ = keyed(sp, keys_c)
    both = bool(re.search(r'\bCJ\b|Classical', tx)) and not re.search(r'\bJazz\b\.|Jazz only', tx)
    newx.append(dict(both=both, tc=tc_, nc=nc_, id=r['id'], code=mm_.group(1), title=mm_.group(2)[:60], pkg=pk.group(1), must=must, lv=lv, start=a, target=b, bars=bars, keys=keys, keyed=not exempt, t=t_, n=n_, area={'HARM-NEW': 'Harmony', 'TIME-NEW': 'Time', 'TECH-NEW': 'Technique', 'TOUCH-NEW': 'Touch', 'COMP-NEW': 'Comping', 'SOLO-NEW': 'Solo piano'}[pk.group(1)], sub=sub, source=class_prop(tx)[0], text=tx[:260]))
# the one step that replaces the shelved harmonic-minor-from-every-degree steps (estimate: as k-mmhm-7)
rm = D['k-mmhm-7']; c = cost(rm, 'jazz', 8)
newx.append(dict(both=False, tc=0, nc=0, id='NEW-HM-DEGREES', code='N-HM', title='Harmonic minor from every degree (replaces k-mmhm-7 to -12, -26)', pkg='SHELVE-REPLACE', must=True, lv=8, start=60, target=0, bars=0, keys=12, keyed=True, t=c['t'], n=c['n'], area='Technique', sub='scales', source='D', text='the research replaces seven 8-variant steps by one'))

def addnew(code, title, pkg, must, lv, a, b, bars, sub, area, text, src='D'):
    kd = K.get(f'{sub}@{lv}') or {}; keys = max(1, kd.get('requiredJazz') or 1)
    sp = dict(meter=4, beats=bars * 4, npb=1, startBpm=a, targetBpm=b); t_, n_ = keyed(sp, keys)
    newx.append(dict(both=False, tc=0, nc=0, id='NEW-' + code, code=code, title=title, pkg=pkg, must=must, lv=lv, start=a, target=b, bars=bars, keys=keys, keyed=True, t=t_, n=n_, area=area, sub=sub, source=src, text=text))
addnew('S-1', 'Held shells under an improvised line (blues, band, one rule in the right hand)', 'SOLO-NEW', True, 3, 80, 112, 12, 'lhharmony', 'Solo piano', 'P07-b7c23929: the owner approved a solo over simple left-hand chords from Level 3', 'D')
addnew('S-2a', 'Walking bass by rule on a blues (two rules)', 'SOLO-NEW', True, 5, 112, 144, 12, 'bass', 'Solo piano', 'P07-8493d1bd', 'D')
addnew('S-2b', 'Walking bass by rule on a 32-bar form (three rules)', 'SOLO-NEW', True, 6, 144, 176, 32, 'bass', 'Solo piano', 'P07-8493d1bd', 'D')
addnew('S-2c', 'Walking bass by rule, any form, in 12 keys', 'SOLO-NEW', True, 7, 176, 200, 32, 'bass', 'Solo piano', 'P07-8493d1bd: fills the empty Jazz Bass Level 7', 'D')
addnew('S-3b', 'Nocturne left hand with a pedal change per chord', 'SOLO-NEW', False, 6, 60, 92, 8, 'bass', 'Solo piano', 'P07-38f16a73 (b), nice to have', 'D')

# ================================================================ checks
def FL(i, track):
    r = D[i]; l = level_of(r, track, True); return r['tier'] if l == 'merged' else l
checks = {}
# 1. sub-area x level counts after the moves, both tracks
cnt = collections.defaultdict(int); cnt0 = collections.defaultdict(int)
for q in rows:
    cnt0[(q['track'], q['sub'], q['L0'])] += 1
    if isinstance(q['L1'], int) and q['L1'] <= 8: cnt[(q['track'], q['sub'], q['L1'])] += 1
empt = []
for track in ('jazz', 'classical'):
    for sub in sorted({q['sub'] for q in rows}):
        lv = [l for l in range(9) if cnt[(track, sub, l)] or cnt0[(track, sub, l)]]
        if len(lv) < 3: continue
        for l in range(min(lv), max(lv) + 1):
            if cnt[(track, sub, l)] <= 1 and (cnt0[(track, sub, l)] != cnt[(track, sub, l)] or cnt[(track, sub, l)] == 0):
                empt.append(dict(track=track, sub=sub, level=l, today=cnt0[(track, sub, l)], after=cnt[(track, sub, l)]))
checks['thin'] = empt
checks['counts'] = {f'{a}|{b}|{c}': [cnt0[(a, b, c)], cnt[(a, b, c)]] for (a, b, c) in set(cnt) | set(cnt0)}
# 2. ingredient before use (pairs: use, learned-in)
PAIRS = [('k-tune-3', 'k-cadlib-1', 'shells before shells through a head'), ('k-tune-4', 'voicings-4', 'rootless built before rootless through a head'), ('k-tune-5', 'k-cadlib-10', 'drop 2 connected before drop 2 through a head'), ('k-comp-18', 'k-sharm-15', 'drop 2 built before drop 2 comping'), ('k-cadlib-42', 'k-sharm-15', 'drop 2 built before drop 2 in the Charleston'), ('k-comp-10', 'k-sharm-61', 'two-hand voicings built before they are comped'), ('k-harm-4', 'k-sharm-15', 'drop 2 built before drop 2 under a melody'), ('k-tex-12', 'voicings-7', 'So What voicing built before it is used under a melody'), ('k-solo-1', 'k-cadlib-1', 'guide tones connected before an improvised line on them'), ('k-brazil-3', 'voicings-4', 'rootless built before the rootless bossa comp'), ('k-sharm-77', 'k-sharm-75', 'sharp 11 after 6/9 (as the research orders)'), ('k-cadlib-17', 'k-sharm-13', 'four-way close after block 7ths'), ('k-ear-10', 'k-cadlib-1', 'ii-V-I by ear after the shells exist'), ('k-ear-11', 'voicings-4', 'rootless by ear after rootless is built'), ('scales-20', 'scales-19', 'Dorian together after each hand'), ('scales-23', 'scales-22', 'Lydian together after each hand'), ('k-modes-9', 'k-modes-10', 'all modes on one root after the modes through the parent'), ('k-modes-4', 'k-modes-3', 'bebop together after each hand'), ('arpeggios-18', 'arpeggios-2', 'inversions together after inversions apart'), ('k-sharm-5', 'k-sharm-3', 'double 3rds after broken 3rds'), ('k-reharm-1', 'k-sharm-76', 'altered dominants used after they are built'), ('k-rbr-19', 'k-sharm-76', 'the altered tone of a dominant after altered dominants are built')]
viol = []
for u, b, why in PAIRS:
    if u in D and b in D:
        for track in ('jazz', 'classical'):
            if track in D[u]['tracks'] and track in D[b]['tracks']:
                lu, lb = FL(u, track), FL(b, track)
                if isinstance(lu, int) and isinstance(lb, int) and lu < lb: viol.append(dict(track=track, use=u, base=b, lu=lu, lb=lb, why=why))
checks['prereq'] = viol; checks['prereq_checked'] = len([1 for u, b, w in PAIRS if u in D and b in D])
# 3. hands rule: where it breaks
HTL = {'scales': (1, 'A', 'ABRSM G1: C major hands together, one octave'), 'arpeggios': (3, 'A', 'ABRSM G3: the first hands-together arpeggios, 2 octaves'), 'fingers': (2, 'B', 'Hanon 2-5 hands together at L2 (CALIBRATION table, RCM / ABRSM speed)'), 'dynamics': (2, 'B', 'Trinity G2 scales at f / p; ABRSM G1 hairpins'), 'articulation': (1, 'A', 'ABRSM / Trinity G1: legato and staccato over one octave'), 'build': (3, 'D', 'research order: two-hand voicings L3+'), 'connect': (3, 'D', 'research order'), 'comping': (3, 'C', 'Levine / Galper: two hands from the rhythm set at L3'), 'bass': (2, 'D', 'own judgement'), 'lhharmony': (2, 'D', 'own judgement'), 'pulse': (1, 'A', 'ABRSM G1: quarters and halves, hands together, 8 bars'), 'subdivision': (2, 'B', 'ABRSM G2 sight-reading'), 'reading': (1, 'A', 'ABRSM G1 sight-reading: both hands'), 'melodic': (3, 'B', 'RCM L4: playback with both hands'), 'harmonic': (3, 'B', 'RCM L5: triads in any voicing')}
HTSTEP = {'scales-7': (4, 'A', 'ABRSM G4: the first hands-together chromatic scale'), 'scales-8': (7, 'A', 'ABRSM G7: a 3rd apart'), 'scales-13': (8, 'A', 'ABRSM G8: a 6th / 10th apart'), 'scales-14': (8, 'A', 'ABRSM G8'), 'scales-35': (7, 'A', 'ABRSM G7'), 'scales-39': (8, 'D', 'no board')}
HTSTEP['arpeggios-13'] = (4, 'A', 'RCM L4: solid tonic triads hands together, 2 octaves (syllabus check Q3)')
breaks = []
for q in rows:
    r = D[q['id']]; L = q['L1'] if isinstance(q['L1'], int) else q['L0']
    hs = {s['hands'] for s in r['specs'] if s.get('beats') and s.get('targetBpm')}
    if 'RL' in hs or not ({'R', 'L'} <= hs): continue
    htl = HTSTEP.get(q['id']) or HTL.get(q['sub'])
    if htl and L >= htl[0]: breaks.append(dict(id=q['id'], track=q['track'], sub=q['sub'], level=L, htl=htl[0], src=htl[1], title=q['title'][:60]))
checks['ht_break'] = breaks; checks['htl'] = {k: list(v) for k, v in HTL.items()}; checks['htstep'] = {k: list(v) for k, v in HTSTEP.items()}
# 4. keys opened per level (new keys), jazz and classical
keysopen = {}
for sub in ('scales', 'arpeggios', 'fingers', 'build', 'connect', 'comping', 'bass', 'lines'):
    keysopen[sub] = [[(K.get(f'{sub}@{l}') or {}).get('requiredJazz', 0), (K.get(f'{sub}@{l}') or {}).get('requiredClassical', 0)] for l in range(9)]
checks['keys'] = keysopen
# 5. classical left hand: Bass + Left-hand harmony as one topic
lh = []
for q in rows:
    if q['track'] == 'classical' and q['sub'] in ('bass', 'lhharmony') and isinstance(q['L1'], int) and q['L1'] <= 8:
        r = D[q['id']]; sp = [s for s in r['specs'] if s.get('targetBpm')]
        lh.append(dict(id=q['id'], title=q['title'], sub=q['sub'], today=q['L0'], level=q['L1'], nps=round(max(s['npsTarget'] or 0 for s in sp), 2), target=max(s['targetBpm'] for s in sp), npb=sp[0]['npb'], chords=max(s['chordsL'] or 0 for s in sp)))
lh.sort(key=lambda x: (x['level'], x['nps'], x['chords']))
checks['lh'] = lh
# 6. source classes of the placements: today and the proposal
cls = {}
for i in univ + ['k-sharm-7', 'k-sharm-8', 'k-indep-12']:
    r = D[i]; v = V.get(i, {}); pp = parts(i); txt = (pp[3] if len(pp) > 3 else pp[-1] if pp else '') + ' ' + v.get('why', '')
    pc = class_prop((pp[3] if len(pp) > 3 else '') or v.get('why', ''))
    if i in ('scales-7', 'arpeggios-10', 'arpeggios-30'): pc = ('A', 'board named')
    cls[i] = dict(today=class_today(r), prop=pc)

CLS_FIX = {'scales-28': ('A', 'pentatonic: ABJ G1 (minor G2), LCJ G1, RSLold G1'), 'scales-29': ('A', 'blues scale: ABJ G2, LCJ G3, RSLold G3'), 'scales-19': ('A', 'Dorian: ABJ G1 HS / G2 HT, RSL16 G1'), 'scales-20': ('A', 'Dorian HT: ABJ G2'), 'scales-21': ('A', 'Mixolydian: ABJ G1 HS / G2 HT, RSL16 G2, LCJ G4'), 'scales-22': ('A', 'Lydian: ABJ G3, RSL16 G3, LCJ G5'),
           'arpeggios-13': ('A', 'RCM L1 triads HS, L4 HT'), 'arpeggios-10': ('B', 'RCM L9 HT 4 octaves; the one-hand form has no board'), 'arpeggios-30': ('B', 'RCM L9; the left-hand-alone form has no board, L7 only as preparation'),
           'arpeggios-6': ('A', 'Trinity G7 contrary triads 2 octaves'), 'arpeggios-15': ('A', 'Trinity G8 minor contrary; the contrary 7ths: no source'), 'advanced-10': ('A', 'RCM L10 only, above ABRSM G8'), 'scales-35': ('E', 'melodic minor apart: no board')}
for i, c in CLS_FIX.items():
    if i not in cls and i in D: cls[i] = dict(today=class_today(D[i]), prop=c)
    elif i in cls: cls[i]['prop'] = c
if 'cadences-2' in cls: cls['cadences-2']['today'] = ('D', 'RCM L9 is the ABRSM G8 level and cannot support L4; the tradition is unverified')
for i in ('arpeggios-17', 'k-ear-7'):
    if i in D: cls[i] = dict(today=('B', 'RCM L10 alone; RCM 10 is above G8'), prop=('B', 'RCM L10: beyond Level 8'))
checks['cls'] = cls
today_cls = collections.Counter()
for q in rows:
    if q['track'] == 'jazz' and isinstance(q['L0'], int): today_cls[(q['area'], q['L0'], q['src0'][0])] += 1
checks['today_cls'] = {f'{a}|{l}|{c}': n for (a, l, c), n in today_cls.items()}
# 7. targets
def tgt_of(r):
    sp = [s for s in r['specs'] if s.get('targetBpm')]
    if not sp: return None
    s = max(sp, key=lambda x: x['targetBpm']); return dict(bpm=s['targetBpm'], npb=s['npb'], nps=s.get('npsTarget'))
checks['targets'] = {i: tgt_of(D[i]) for i in D if D[i].get('sub')}

# ---- rule 7: a form attaches to a parent within 2 levels, else it stays an exercise of its own (counted)
def _plevel(par, kind):
    if kind == 'P': return int(re.sub(r'^V', '', par).split('.')[0])
    return D[par]['tier']
OWN = {i: 99 for i in OWNIDEA}; FORMOK = {}
for i, (par, kind, conf) in PARENT.items():
    d = 0 if i in _ns['LATE'] else abs((D[i]['tier'] or 0) - _plevel(par, kind))
    (OWN if d > 2 else FORMOK)[i] = d
checks['ownidea'] = {i: list(v) for i, v in OWNIDEA.items()}; checks['formgroup'] = {i: list(v) for i, v in FORMGROUP.items()}; checks['rform'] = RFORM; checks['own'] = sorted(OWN); checks['own_gap'] = OWN
STAY = 'k-tpair-1 k-tpair-2 k-tpair-3 k-tpair-4 k-tpair-5 k-harrisline-10 k-harrisline-13 k-harrisline-14 k-harrisline-19 harris-7 harris-8 k-solo-5 jazz-5'.split()
checks['stay'] = STAY
checks['tchanges'] = tchanges
# moves up and down (red team 1): steps whose final level differs from today's
up = collections.Counter(); dn = collections.Counter(); upl = []; dnl = []
for q in rows:
    if q.get('virtual') or not isinstance(q['L1'], int) or q['L1'] > 8 or q['L0'] is None: continue
    if q['L1'] > q['L0']: up[q['track']] += 1; upl.append((q['id'], q['track'], q['L0'], q['L1']))
    elif q['L1'] < q['L0']: dn[q['track']] += 1; dnl.append((q['id'], q['track'], q['L0'], q['L1']))
checks['moves_up'] = upl; checks['moves_down'] = dnl; checks['move_counts'] = dict(up=dict(up), down=dict(dn))
# forms of the largest parents (rule 4)
pc = collections.Counter(v[0] for v in PARENT.values()); checks['parent_forms'] = pc.most_common(8)
# hands-together gate (rule 8): only where the family really has a together step at the level
NOGATE = ('bass', 'lhharmony', 'melodic', 'harmonic', 'reharm', 'chordmelody')
tog = collections.defaultdict(bool)
for q in rows:
    r = D[q['id']]
    if isinstance(q['L1'], int) and any(s['hands'] == 'RL' for s in r['specs'] if s.get('targetBpm')): tog[(q['track'], q['sub'], q['L1'])] = True
gate = []; missing = []
for b in checks['ht_break']:
    if b['sub'] in NOGATE: continue
    (gate if tog[(b['track'], b['sub'], b['level'])] else missing).append(b)
checks['ht_gate'] = gate; checks['ht_missing_form'] = missing
# empty or thin cells and steps under their sub-area's opening level (rule 10)
OPEN = dict(scales=0, arpeggios=0, fingers=0, hands=1, dynamics=0, balance=1, articulation=0, pedal=4, pulse=0, subdivision=2, oddmeter=6, build=1, connect=0, comping=2, bass=0, lhharmony=1, reharm=1, chordmelody=5, vocabulary=2, lines=0, melodic=0, harmonic=3, transpose=1, reading=0, pieces=0, standards=0, memory=8)
under = []
for q in rows:
    if q.get('virtual') or not isinstance(q['L1'], int) or q['L1'] > 8: continue
    o = OPEN.get(q['sub'])
    if o is not None and q['L1'] < o: under.append(dict(id=q['id'], track=q['track'], sub=q['sub'], level=q['L1'], opens=o))
checks['under_opening'] = under
cellc = collections.Counter(); 
for q in rows:
    if isinstance(q['L1'], int) and q['L1'] <= 8 and q['handN']: cellc[(q['track'], q['sub'], q['L1'])] += 1
empty = []
for tr in ('jazz', 'classical'):
    for sub in sorted({q['sub'] for q in rows if q['track'] == tr}):
        o = OPEN.get(sub, 0); lv = [l for l in range(9) if cellc[(tr, sub, l)]]
        if not lv: continue
        for l in range(max(o, min(lv)), 9):
            if not cellc[(tr, sub, l)] and l <= max(lv): empty.append(dict(track=tr, sub=sub, level=l, opens=o))
checks['empty'] = empty; checks['open'] = OPEN

# ---- the fixes proposed, costed
checks['parents'] = PARENT
_hf = lambda kk: sum(q['handN']['t'] for q in rows if q['handN'] and q['track'] == kk[0] and q['L1'] == kk[1] and q['sub'] in kk[2])
_keyfix = {}
for tr, key in (('jazz', 'requiredJazz'), ('classical', 'requiredClassical')):
    base = [sum(q['handN']['t'] for q in rows if q['handN'] and q['track'] == tr and q['L1'] == l and q['sub'] in ('connect', 'comping')) for l in range(9)]
    saved = {}
    for sub in ('connect', 'comping'):
        for l in range(9):
            e = K.get(f'{sub}@{l}')
            if e: saved[(sub, l)] = dict(e)
    for sub in ('connect', 'comping'):
        for l in range(1, 9):
            e, pe = K.get(f'{sub}@{l}'), K.get(f'{sub}@{l-1}')
            if e and pe:
                for kx in ('major', 'minor', 'requiredJazz', 'requiredClassical'):
                    if (pe.get(kx) or 0) > (e.get(kx) or 0): e[kx] = pe[kx]
    new = []
    for l in range(9):
        s_ = 0
        for q in rows:
            if q['handN'] and q['track'] == tr and q['L1'] == l and q['sub'] in ('connect', 'comping'):
                r_ = D[q['id']]; c_ = cost(r_, tr, l, TGT.get(q['id']), 'hand')
                s_ += c_['t'] if c_ else 0
        new.append(s_)
    for (sub, l), e in saved.items(): K[f'{sub}@{l}'] = e
    _keyfix[tr] = [round((new[l] - base[l]) / 3600, 2) for l in range(9)]
checks['keyfix'] = _keyfix
_kb = (K.get('bass@8') or {}).get('requiredJazz') or 12
_sp = dict(meter=4, beats=32, npb=1, startBpm=120, targetBpm=200)
checks['bass8'] = dict(keys=_kb, hours=round(keyed(_sp, _kb)[0] / 3600, 2), note='walking quarter notes, 8 bars, 120 to 200 beats a minute (3.3 notes a second), keys of Bass at L8; Utah placement quotes 120 for shells and walking; the 200 target is a proposal (no source), an estimate')
# ---- v0.4 melodic matrix: what is missing and has to be generated (estimates, same costing as the other new exercises)
def addm(code, title, lv, a, b, bars, sub='lines', text=''):
    addnew(code, title, 'MEL-NEW', True, lv, a, b, bars, sub, 'Technique', text or 'owner model 2026-12-24: figure x ornament x scale; a missing cell of the matrix', 'D')
for _code, _fig, _lv in (('M-O1a', 'triad on every degree', 4), ('M-O1b', '3rds broken', 4), ('M-O2a', '7th chord on every degree', 5), ('M-O3a', 'pivot', 6)):
    addm(_code, 'A half step below the first note: ' + _fig + ' (a wrap of the first note)', _lv, 60, 96, 4)
for _code, _fig, _lv in (('M-O4a', 'triad on every degree', 5), ('M-O4b', '7th chord on every degree', 6), ('M-O4c', 'pivot', 7)):
    addm(_code, 'A half step below each note: ' + _fig, _lv, 56, 88, 4)
for _code, _fig, _lv in (('M-L2', '3rds broken', 7), ('M-L3', 'triad on every degree', 7), ('M-L4', '7th chord on every degree', 7), ('M-L5', 'pivot', 8), ('M-L6', 'chromatic scale on the beats', 8)):
    addm(_code, 'Lydian dominant: ' + _fig + ' (one option in the scale list; the scale itself is k-mmhm-3, L6)', _lv, 60, 96, 4, 'lines')
addm('M-H1', '1-2-3-5 cells on the four Harris scales', 4, 60, 100, 4, 'scales')
addm('M-H2', '9th chords on every degree arpeggiated: the Harris scales', 6, 60, 92, 4, 'build')
# the nine steps that mix ideas: each idea alone, one level before the mix (parts are named from the step title; the mix stays where it is)
for _code, _id, _lv, _parts in (('M-S1', 'k-dimcol-4', 6, ['the note a tritone away moves up (7#5)', 'the note a tritone away moves down (7b5)']),
                                ('M-S2', 'k-dimcol-5', 7, ['two neighbouring notes move: 13b9', 'the suspended 4th', '7#9']),
                                ('M-S3', 'k-sharm-22', 6, ['borrowing from the chord above', 'borrowing from another diminished', 'passing through the scale']),
                                ('M-S4', 'k-sharm-23', 6, ['borrowing while walking the scale', 'over ii-V-I and a turnaround']),
                                ('M-S5', 'k-sixdim-6', (5, 6), ['minor 6th-diminished inversions', 'minor 6th-diminished borrowing']),
                                ('M-S6', 'k-sharm-31', 7, ['borrowing: the minor 6th', 'borrowing: the tritone brother']),
                                ('M-S7', 'k-sharm-29', 7, ['mixing the expressions per bar', 'the important minor as one sound over ii-V']),
                                ('M-S8', 'k-sharm-42', 7, ['a substitute on each V: itself and the family', 'the important minor', "the tritone's minor"]),
                                ('M-S9', 'k-sharm-26', 7, ['the four brothers', 'the four minor 6ths', 'all eight in drop 2'])):
    for _n, _p in enumerate(_parts, 1):
        addnew(_code + chr(96 + _n), 'Split of ' + _id + ' (idea alone): ' + _p, 'MEL-NEW', True, (_lv[_n - 1] if isinstance(_lv, tuple) else _lv), 60, 80, 4, 'connect' if _id.startswith(('k-sharm-2', 'k-sixdim', 'k-sharm-3', 'k-sharm-4')) and _id not in ('k-sharm-26',) else 'build', 'Harmony', 'owner model 2026-12-24: each idea alone, the mix last (the mix stays at its level)', 'D')

for _code, _t, _lv, _sub in (('M-D1', 'Dominant 7th-diminished scale: broken 3rds, every other note (the differing notes shown at the first meeting)', 7, 'lines'),
                             ('M-D2', 'Dominant 7th-diminished scale: every other note, three notes (not always a triad), with a half step below', 7, 'lines'),
                             ('M-D3', 'Dominant 7th-diminished scale: 7th chords on every degree, chord and diminished in turn', 7, 'lines'),
                             ('M-D4', 'Dominant 7th-diminished scale: the pivot', 8, 'lines'),
                             ('M-D6', '7b5-diminished scale: broken 3rds and 7th chords, every other note', 8, 'lines')):
    addm(_code, _t, _lv, 60, 96, 4, _sub)
for _code, _t, _lv, _sub in (('M-A1', 'The scale up to the 7th and back, one bar (his unit for every outline)', 2, 'lines'),
                             ('M-A2', 'Scale outline of a blues', 3, 'lines'),
                             ('M-A3', '5-4-3-2 phrases (the 4 a three-note enclosure, the 3 a pivot; students report it, source for the name not found)', 5, 'lines')):
    addm(_code, _t, _lv, 60, 100, 4, _sub)
for _code, _id, _lv, _parts in (('M-S10', 'k-sharm-37', 6, ['the first movement', 'the next move', 'major - minor - minor/6']), ('M-S11', 'harris-9', 6, ['drop 3 (drop 2 stays in the step)'])):
    for _n, _p in enumerate(_parts, 1):
        addnew(_code + chr(96 + _n), 'Split of ' + _id + ' (idea alone): ' + _p, 'MEL-NEW', True, _lv, 60, 80, 4, 'build', 'Harmony', 'outside research: each idea alone', 'D')
json.dump(dict(rows=rows, V=V, TGT=TGT, univ=univ, path=path, disp=disp, newx=newx, checks=checks, imp_today={k: v for k, v in imp_today.items()}), open(OUT + '/model.json', 'w', encoding='utf-8'), ensure_ascii=False, default=str)
H = lambda x: round(x / 3600, 1)
print('path hours', H(sum(p['t'] for p in path if not p['excluded'])), 'steps', len(path), 'excluded', [p['code'] for p in path if p['excluded']])
print('today improv jazz hours by disposition', {k: (v[0], H(v[1])) for k, v in imp_today.items()})

print('new', collections.Counter((x['pkg'], x['must']) for x in newx), 'hours must', H(sum(x['t'] for x in newx if x['must'])), 'nice', H(sum(x['t'] for x in newx if not x['must'])))
