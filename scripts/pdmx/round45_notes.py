"""Writes the "Fourth round" notes of section 8 (Levels 4 and 5) to stdout.
usage: python -I scripts/pdmx/round45_notes.py <assembled.json> <planBefore.json> <planAfter.json>"""
import json
import sys
from collections import Counter, defaultdict

sys.stdout.reconfigure(encoding='utf-8')
sys.path.insert(0, __file__.rsplit('pdmx', 1)[0] + 'pdmx')
import labels45 as L  # noqa: E402

a = json.load(open(sys.argv[1], encoding='utf-8'))
before = json.load(open(sys.argv[2], encoding='utf-8'))
after = json.load(open(sys.argv[3], encoding='utf-8'))
C = {4: set('C G F D A B♭ E♭ d a e g b c'.split()), 5: set('C D E♭ E F G A B♭ c d e g a b'.split())}


def cov(plan):
    r = {}
    for lv in (4, 5):
        r[lv] = {}
        for k in plan['levels'][lv]['keys']:
            if k['key'] in C[lv]:
                r[lv][k['key']] = sum(1 for s in k['steps'] if s['now'] + s['plan'] + s['etude'] > 0)
    return r


b, f = cov(before), cov(after)
ub = {lv: sum(1 for v in b[lv].values() if v < 3) for lv in (4, 5)}
uf = {lv: sum(1 for v in f[lv].values() if v < 3) for lv in (4, 5)}
grp = lambda l: 'Levels 0 to 3' if l <= 3 else ('Levels 4 and 5' if l <= 5 else 'Levels 6 to 8')  # noqa: E731
o = []
o.append('**Fourth round: Levels 4 and 5, common keys (2026-12-13, nothing added to the library).**')
o.append(f"- *Result.* Common-key slots under 3 steps (K(4) 13 keys, K(5) 14 keys, 27 slots): **{ub[4] + ub[5]} before (L4 {ub[4]} of 13, L5 {ub[5]} of 14), {uf[4] + uf[5]} after (L4 {uf[4]} of 13, L5 {uf[5]} of 14).** 8 graded proposals added and 1 re-levelled, all Level 5 (RCM 2022 labels; Level 4 got none: every Level 4 board piece in a common key is either already in the library or has no legal file). Ungraded Level 4 and 5 proposals after the identity filter: {sum(1 for p in a['proposals'] if p['level'] in (4, 5) and not p['graded'])}; they do not count.")
o.append("- *New graded proposals (8) and one re-levelled:* " + '; '.join(f"{p['identity']} (L5, {p['key']}, step {p['step']}, {p['source'].split(' ')[0]})" for p in a['proposals'] if p['id'].startswith('r45')) + ". Re-levelled: Grieg Op. 12 No. 1 (existing graded row p1410, Level 6 from Henle level 4, now Level 5 from the RCM 2022 Level 6 listing, board over Henle; its file has 2 unison errors in bar 23 in the library reader, to be fixed before any import). Each new row: checked label (RCM 2022 Level 5 to 7 listing, mapped with `RCM_TO_LEVEL` to app Level 5; the Henle level, where it differs, is in the evidence column), file CC0 or PD, key checked against the work, bar-sum check, and a pass of the library reader (`scripts/mutopia/verify.ts`: round trip, no errors) and the gap matrix (step from the model inside the labelled band). Files not used because the library reader reported errors (the source file writes one note twice at the same time, or a 17-semitone chord in one hand): French Suite Sarabande BWV 812 and Allemande BWV 815, Grieg Op. 12 No. 1 (second upload) and No. 5. Built with `scripts/pdmx/round45_scan.py`, `round45_rows.py`, `check_round.py` and `scripts/mutopia/manifest_round45.py`.")
o.append("- *Identity rule (coordinator, 2026-12-13).* Every proposal now carries an `identity` field (composer plus catalogue or opus number with its number in the set; a standard collection title plus its number; sonatas and suites need the movement; a WTC number needs prelude or fugue stated), computed by `scripts/pdmx/identity.py`; for the graded rows without a number in the title the identity is the checked listing's. Proposals whose identity already exists in the library (`scripts/pdmx/libid.py`) were dropped, and only one proposal is kept per identity (graded first). Drops, by group, kind and reason:")
c = Counter((grp(d['level']), 'graded' if d['graded'] else 'ungraded', d['reason'].split(' (')[0]) for d in a['drops'])
o.append('')
o.append('| Group | Kind | Reason | Dropped |\n|---|---|---|---|')
for k, v in sorted(c.items()):
    o.append(f'| {k[0]} | {k[1]} | {k[2]} | {v} |')
o.append('')
tot = Counter(grp(d['level']) for d in a['drops'])
o.append('Totals: ' + ', '.join(f'{k} {v}' for k, v in sorted(tot.items())) + f'; 378 proposals in, {len(a["proposals"])} out (8 new, 1 re-levelled). Level 6 to 8 drops are counted apart as the coordinator asked; the same rule was applied to them.')
o.append('- *Label conflicts (library against proposals and board tables; library level ids are not changed here).*')
o.append('')
o.append('| Work | Library level | Other level | Source and resolution |\n|---|---|---|---|')
for x in a['conflicts']:
    o.append(f"| {x['identity']} | {', '.join(map(str, x['lib'])) or '-'} | {x['other'].replace('|', '/')} | {(x['label'] + '. ' if x['label'] else '') + x['resolved']} |")
o.append('')
o.append("  Rule used to resolve: the checked board listing wins over Henle (`pieceLabels.ts`: ABRSM, then Trinity, then RCM, then Henle); a library level that is an unchecked hint (checked false) gives way to a checked label; two checked labels follow the same order. The library level ids above stay as they are; the owner decides whether to change them.")
o.append('- *Labelled Level 4 and 5 pieces with no legal file (the owner may download by hand; US-PD composers), by key (not given: the listing does not state a key):*')
by = defaultdict(list)
for m in a['missing']:
    r = L.ROWS_BY_ID.get(m['identity']) if hasattr(L, 'ROWS_BY_ID') else None
    by[m['level']].append(m)
SPECIAL = {'Heller Op. 45 No. 2': 'licence conflict in the PDMX record', 'Grieg Op. 12 No. 2': 'licence conflict in the PDMX record', 'Mozart K. 15hh': 'file passes the checks; first publication year not proven (rule: published 1929 or earlier, provable)',
           'Schumann Op. 68 No. 11': 'the one PDMX file fails the bar-sum check (bar 18 holds 5/2 in 6/8); Mutopia has Op. 68 only as CC BY-SA'}
for lv in (4, 5):
    o.append(f'  - Level {lv}: ' + '; '.join(f"{m['identity']}" + (f" [{SPECIAL[m['identity']]}]" if m['identity'] in SPECIAL else '') for m in by[lv]) + '.')
o.append("- *Remaining slots, reason.* Level 4, all 13 keys: Level 4 board pieces (ABRSM Grade 4 and Trinity Grade 4) in common keys either are in the library already (Clementi Op. 36 No. 2 i, Inventions 4 and 8 for Level 5) or have no legal file (list above); the keys without any labelled piece (G, A, B♭, E♭, d, b, c) are covered by études (owner option A). Level 5: " + '; '.join(f"{k} ({v} steps)" for k, v in sorted(f[5].items()) if v < 3) + ": the same two reasons; Level 5 a reached 3 steps (Schumann Op. 68 No. 19 at step 2); E, B♭ and g gained one step each.")
o.append("- *Searched and not used.* Mutopia (445 rows, 15 composers listed again with paging, one page per 3 seconds): Burgmüller Op. 100 has only Nos. 1 to 18 (all in the library or the plan), no Op. 109; Clementi has one Op. 36 file (already in the library); Tchaikovsky Op. 39 has Nos. 1, 5, 16 only (library); Schumann Op. 68, Grieg Op. 12 No. 7 and Chopin Op. 28 No. 24 are CC BY-SA; Mendelssohn Op. 30 No. 6 and Op. 19 No. 5 are not on any Level 4 or 5 list; French Suite No. 5 is one whole-suite file (the Gavotte, RCM Level 5, cannot be cut out without altering the file). PDMX (222,856 rows, 157 files extracted and checked): Heller, Gurlitt, Kuhlau, Clementi, Tchaikovsky, Mendelssohn Op. 72 have no usable upload (a single Burgmüller Op. 100 and Kuhlau upload each is already in the library or a duplicate). IMSLP: not used (human-verification page). Schumann Op. 68 No. 11 and Mozart K. 15hh: see the list above.")
o.append("- *Sources.* ABRSM 2025 and 2026 syllabus (Grades 4 and 5), Trinity piano list August 2026 (Grades 4 and 5; downloaded once, 523 KB), RCM Piano Syllabus 2022 Levels 5 to 7 (`rcm_cols.py`), Henle HN pages as in `labelled.py`; files: PDMX (CC0, 7 files, the MuseScore uploader and URL recorded per row) and Mutopia (Handel HWV 585, public domain, edition Handel's Werke 1859). Tools: `scripts/pdmx/round45_scan.py`, `round45_rows.py`, `round45_assemble.py`, `round45_notes.py`, `identity.py`, `libid.py`, `labels45.py`, `scripts/mutopia/manifest_round45.py`.")
def allunder(plan):
    return [sum(1 for k in lv['keys'] if sum(1 for st in k['steps'] if st['now'] + st['plan'] + st['etude'] > 0) < 3) for lv in plan['levels']]


ab, af = allunder(before), allunder(after)
o.append('- *Effect on every level (slots under 3 steps, all keys of K(L), before then after this round).* ' + ', '.join(f'L{i} {x} to {y}' for i, (x, y) in enumerate(zip(ab, af))) + f'; total {sum(ab)} to {sum(af)} of 143. Changes outside Levels 4 and 5 come only from the identity rule and the dedupe: for example Level 2 C loses its planned WTC I Prelude in C (the library already holds it at Level 5 from Trinity Grade 5; the Henle level 1 proposal was a duplicate), and Schumann Op. 68 No. 3 moves from Level 3 (Henle) to Level 5 (RCM).')
print('\n'.join(o))
