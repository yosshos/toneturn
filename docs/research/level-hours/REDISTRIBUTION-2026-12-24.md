# Redistribution of the piano exercises over Levels 0-8, checked (2026-12-24)

> **Updated the same evening.** Sections 1-9 are the first pass. Section 10 (end of file) applies the owner's final decisions and the syllabus check and supersedes the numbers and verdicts above where they differ. The rules and the build plan are in `docs/SPEC-LEVELS-2.md`; the final table is `piano-levels-final.xlsx` (scratchpad `redistribution/`).

Status: analysis only. No app code was changed. Files beside this one: `verdicts.json` and `verdicts.csv` (one row a line), `piano-redistribution.xlsx` (21 sheets; plain values; one sheet of the exceptions; reviewer sheets without any verdict), and the scripts `redistribute.py`, `report.py`, `mkmd.py` (they read `docs/research/ledger/ledger.csv`, the two researches and the exported steps; run them in that order).
Rule of the count (owner): an ideal pianist, no mistake; every exercise in every key its level asks, **recounted at the new level**; one form a key, forms rotating; a key closes with two clean takes at the target in two sessions, with the closing rule of 12-24 (each hand two clean takes, hands together counts for both, from the level where the boards ask the family together at least one take together, a one-hand exercise closes on its hand); opening tempi and steps as `calc.ts.txt`. Both researches are canonical for the owner: the default for a line is ACCEPT; a correction or rejection needs a misreading by the extraction, a wrong fact about our app, an owner decision, or a contradiction between the researches (or, from the owner's source rule, a board-based placement against judgement), and the verdict names which. Difficulty decides a level, never the hours.

## 1. Summary

**Hours of the ideal pianist, by level** (hand rule):

| Jazz (hours) | L0 | L1 | L2 | L3 | L4 | L5 | L6 | L7 | L8 | Total |
|---|---|---|---|---|---|---|---|---|---|---|
| Today | 3.2 | 4.8 | 13.8 | 18.4 | 27.6 | 37.4 | 62.9 | 60.0 | 108.1 | 336.1 |
| After the moves | 2.5 | 5.8 | 10.9 | 20.8 | 31.5 | 44.7 | 61.8 | 63.8 | 100.0 | 341.7 |
| + improvisation path | 3.4 | 6.8 | 11.5 | 20.7 | 29.5 | 40.2 | 49.2 | 52.3 | 65.6 | 279.2 |
| + new exercises | 3.8 | 7.6 | 12.3 | 23.5 | 29.8 | 41.9 | 51.0 | 53.5 | 67.6 | 291.0 |

| Classical (hours) | L0 | L1 | L2 | L3 | L4 | L5 | L6 | L7 | L8 | Total |
|---|---|---|---|---|---|---|---|---|---|---|
| Today | 2.7 | 3.6 | 8.9 | 10.6 | 13.8 | 13.6 | 21.1 | 16.8 | 24.3 | 115.3 |
| After the moves | 2.0 | 4.4 | 6.5 | 13.1 | 17.4 | 17.2 | 17.0 | 21.1 | 18.8 | 117.5 |
| + improvisation path | 2.0 | 4.4 | 6.5 | 13.1 | 17.4 | 17.2 | 17.0 | 21.1 | 18.8 | 117.5 |
| + new exercises | 2.3 | 5.0 | 6.9 | 15.5 | 17.5 | 18.1 | 17.2 | 22.2 | 19.0 | 123.7 |

Old count ("any form") after the moves: jazz 324 h, classical 108 h. Today (any form): jazz 336 h, classical 115 h, the numbers of the 12-24 table.

- **The 213 lines:** 177 accepted, 14 corrected, 15 rejected, 6 split (the step stays where it is until the research's form-level levels are put into data), 1 open question. Besides these, 5 further rows of mine: two moves the extraction missed, one merge it aimed at the wrong step, two exercises the research did not list. Every correction and rejection is in section 3 with its reason.
- **The extraction misread about 25 lines** (groups "L4; L5", "beyond L8", a merge aimed at the wrong step, a move that is only a form of a step). The biggest: `arpeggios-20` (L4 to L1: the research means the beginner hand-over-hand of 1-2 octaves; ours is 3 and 4 octaves, hands together), the six harmonic-minor "twins" merged into `scales-5` instead of into their major steps, `k-indep-7` (merged and moved the wrong way), `k-modes-4` / `scales-34` / `k-montuno-7` / `k-harm-5` (the second group of a pair read as the first).
- **Improvisation:** the research path replaces 210 steps by 108 steps (72 Lines, 36 Vocabulary; the 8.6 trading fours is not counted: owner 2026-12-14 keeps it beyond Level 8). Jazz Improvisation goes from 86 h to 30 h. **107 of today's steps (40 h) have no place in the path**; their passes can be kept only if they stay in the catalogue (section 4).
- **New exercises:** 49 must-have (about 9.3 h, estimate) and 23 nice-to-have (about 3.5 h), plus the missing hand forms of 21 steps.
- **Closing rule against "any form":** +18 h jazz (+6 %), +9 h classical (+9 %). It breaks in the places of section 6.
- **Sources:** of 1,005 jazz exercises, 60 rest on a board and grade (A), 61 on a board with a derived level (B), 15 on two teaching sources (C), 796 on judgement or a path rating (D), 61 on nothing (E), 12 on an owner decision (O): first pass by rules, not read one by one.
- **Flags:** classical L2 to L3 jumps 2.2x; classical L8 falls 14 % under L7; jazz L8 is still 26 % over L7; key counts fall at two places (a data fact). Section 6 says what difficulty does and does not support.

## 2. How the count works, and what it can not see
- Same model as `calc.ts.txt`: it reproduces the 12-24 table to the second (0.0 % error over 400 exercises). One flaw in it: `calc.ts` passes `targetNps` to `upNps`, which reads `target`, so the halving of the step near the target is never applied; the real app would take about 12 % longer. The tables keep `calc.ts` so that they compare with the table the owner has.
- The first key of an exercise has the climb from the opening tempo, every later key opens at 85 % of the target, forms rotate over the keys.
- A moved step uses the keys of its **new** level (`steps-keys.json`), so a step that moves to L3 asks 13 keys, not the 5 of L1.
- Hand rule in the count: an exercise whose forms are hands apart only (R and L, no hands-together form) asks the second hand too: a further 85 % opening and two takes at the target in every key. An exercise with a hands-together form closes on it (no change). Upper bound, if the rotation serves the hands apart forms separately even where a together form exists: jazz 347 h, classical 123 h (against 342 and 118, whole catalogue after the moves).
- Estimates: the new exercises and the improvisation path are costed from their own bars, tempi and keys; source classes are by rule. Target-speed lines: only the step-specific numbers are applied (`k-sharm-3/-4/-7/-8`, `k-lh-7/-8`, `accomp-21/22/25-31/36`, `k-pop-7`, `accomp-3`, `k-nola-1/-2`, `k-comp-1/-2/-6`); the table lines (bass band targets, reading density, chord changes a second, arpeggio targets, Touch tempo) are rules for the speed spec and their effect was not computed.

## 3. Part 1: the moves, line by line

Counts of the 213: accepted 177, corrected 14, rejected 15, split and not moved 6, open question 1.

### Every correction, rejection, split and question
Columns: id, verdict, level today, final level (jazz / classical), source class of today's placement and of the proposal, reason. The extra rows (not among the 213) are included.

| Id | Verdict | Today | Final | Class today / proposal | Reason |
|---|---|---|---|---|---|
| k-sharm-7 | corrected | L0 | 3 / 3 | D / D | not in the research list: triads on every degree, arpeggiated, in all modes at 4.5 notes a second (90) at L0 = the L5 speed; ordered after k-sharm-43 (root-position triads on every degree, L2). Proposed L3, target 66 (3.3), class D |
| k-sharm-8 | corrected | L0 | 3 / 3 | D / C | same as k-sharm-7 for minor and the Harris scales |
| k-indep-12 | corrected | L3 | merged / merged into control-8 | D / D | the line P03-7672c5bb absorbs k-indep-12 (harmonic minor, one hand loud) into control-8; the extraction merged k-indep-7 into k-indep-12 and moved it |
| k-harm-5 | corrected | L8 | 7 / 7 | D / D | misread "L6; L7": the second group moves to L7 (drop 3 and So What under a melody) |
| k-tex-12 | corrected | L8 | 7 / 7 | D / D | misread "L6; L7": the second group moves to L7 (drop 3 and So What under a melody) |
| k-montuno-15 | corrected | L5 | 6 / 6 |  /  | misread "L4; L5 -> L5; L6": the second group moves to L6 |
| k-montuno-7 | corrected | L5 | 6 / 6 |  /  | misread "L4; L5 -> L5; L6": the second group moves to L6 |
| advanced-10 | corrected | L7 | 8 / 8 | B / A | the line says beyond L8 and the extraction read L8; RCM L10 is read as ABRSM G8 in CALIBRATION, so L8 is kept; an open question for the outside reader |
| k-indep-10 | corrected | L2 | merged / merged into k-indep-3 | D / D | the line folds the harmonic-minor / more-keys twin into the key axis of its major step (two voices in one hand), not into scales-5 as read; its own move line is void once folded |
| k-indep-9 | corrected | L1 | merged / merged into k-indep-1 | D / D | the line folds the harmonic-minor / more-keys twin into the key axis of its major step (held notes), not into scales-5 as read; its own move line is void once folded |
| k-keyx-6 | corrected | L5 | merged / merged into k-keyx-1 | A / D | the line folds the harmonic-minor / more-keys twin into the key axis of its major step (broken octaves), not into scales-5 as read; its own move line is void once folded |
| advanced-7 | corrected | L8 | merged / merged into k-indep-5 | D / D | the line folds the harmonic-minor / more-keys twin into the key axis of its major step (polyrhythm), not into scales-5 as read; its own move line is void once folded |
| k-indep-11 | corrected | L3 | merged / merged into k-indep-6 | D / D | the line folds the harmonic-minor / more-keys twin into the key axis of its major step (legato and staccato), not into scales-5 as read; its own move line is void once folded |
| k-keyx-7 | corrected | L3 | merged / merged into k-keyx-3 | D / D | the line folds the harmonic-minor / more-keys twin into the key axis of its major step (canon / ostinato), not into scales-5 as read; its own move line is void once folded |
| k-modes-10 | corrected | L8 | 4 / 4 | D / D | two lines: move to L4, and merge into k-switch-1 (L2). A merge at L2 would put the modes through the parent scale at L2, against the research own L4. Kept as its own form at L4. |
| k-modes-4 | corrected | L6 | 5 / 5 | D / D | extraction misread the pair "L4; L5": hands together is L5 (one level after each hand, as in the code) |
| k-sharm-3 | corrected | L0 | 3 / 3 | D / D | major and modes L3; target lowered from 110 to 100 (3.3 notes a second, the L3 speed) as the SPEED line asks |
| k-sharm-4 | corrected | L0 | 5 / 3 | D / D | minor L3 in both tracks; the Harris scale forms L5 jazz. Counted L5 jazz, L3 classical. |
| scales-34 | corrected | L6 | 5 / 5 | D / D | same misread: hands together is L5 |
| arpeggios-13 | open question | L8 | 8 / 8 | D / B | the research gives L2 for triads and L8 for four-note chords; the generated step shows chord lists of 7 left-hand chords per form and no chord size. Unresolved: stays L8 until the generator is read. SPEED table says four-note blocked chords start at L5 (the two researches disagree) |
| arpeggios-15 | rejected | L7 | 7 / 7 | A / A | the research says contrary-motion arpeggios are in no board; the code cites Trinity G7 for contrary dominant/diminished arpeggios (CALIBRATION-PIANO-GRADES). A fact about our app is wrong; stays |
| arpeggios-20 | rejected | L4 | 4 / 4 | B / D | misreading: the research means the beginner hand-over-hand arpeggio of one or two octaves; our step is 3 and 4 octaves, hands together, 62 > 77. It stays at L4. A one-octave form is a new exercise at L1 (Part 3). |
| arpeggios-6 | rejected | L6 | 6 / 6 | A / A | the research says contrary-motion arpeggios are in no board; the code cites Trinity G7 for contrary dominant/diminished arpeggios (CALIBRATION-PIANO-GRADES). A fact about our app is wrong; stays |
| arpeggios-7 | rejected | L4 | 4 / 4 | A / D | class A today (ABRSM Jazz G4-5 names maj7 / m7 / half-diminished broken arpeggios) against the research judgement "an early-grade jazz requirement" (class D): a placement by a board moves only against another board. Stays L4. |
| advanced-12 | rejected | L7 | 7 / 7 | A / B | misread "beyond L8": only the together variants go beyond; hands alone stays L7 (ABRSM G7, class A) |
| k-indep-7 | rejected | L1 | 1 / 1 | A / D | misreading twice: the move to L3 is not in the line; the line merges the harmonic-minor twin k-indep-12 into control-8. L1 is class A (Trinity group 1, tone and balance from the first grade). |
| cadences-14 | rejected | L4 | 4 / 4 | B / D | today L4 rests on the keyboard-harmony tradition (about G5) and RCM L9 for the cadential 6/4 (CALIBRATION 5.2); the research gives only an order argument (a level has one step). Stays; the empty Classical L3 is filled with new exercises instead (H-1, H-5, H-6) |
| cadences-2 | rejected | L4 | 4 / 4 | A / D | today L4 rests on the keyboard-harmony tradition (about G5) and RCM L9 for the cadential 6/4 (CALIBRATION 5.2); the research gives only an order argument (a level has one step). Stays; the empty Classical L3 is filled with new exercises instead (H-1, H-5, H-6) |
| control-13 | rejected | L6 | 6 / 6 | B / D | one-hand options already L3; together stays L6 (Trinity G7, class B) against the research L5 (D) |
| control-4 | rejected | L5 | 5 / 5 | B / D | options :0/:1 (one hand) are already L2 in the code; hands together stays L5 (class B: Trinity G7 one level before) against the research L3 (class D) |
| k-ear-32 | rejected | L7 | 7 / 7 | A / A | misreading: the step stays L7 (ABRSM G7 lower part, class A); only its bass-only variant opens at L5 |
| k-switch-3 | rejected | L3 | 3 / 3 | O / D | placed by the owner (SCALE-SWITCHING 2.1, owner:SW-T); the research calls it a level too fast. Not moved: question to the owner. |
| k-switch-4 | rejected | L4 | 4 / 4 | O / D | placed by the owner (SCALE-SWITCHING 2.1, owner:SW-T); the research calls it a level too fast. Not moved: question to the owner. |
| k-switch-5 | rejected | L4 | 4 / 4 | O / D | placed by the owner (SCALE-SWITCHING 2.1, owner:SW-T); the research calls it a level too fast. Not moved: question to the owner. |
| scales-16 | rejected | L2 | 2 / 2 | D / D | already in the code: options :0 and :1 (C major, contrary) are placed at L1 by SPEC-PIANO-DEPTH Q2 |
| cadences-5 | split, not moved | L6 | 7 / 7 | B / A | two lines: Neapolitan L7, augmented 6th L8 (that form is cadences-13). Counted at L7 with the Neapolitan form. |
| advanced-8 | split, not moved | L7 | 7 / 7 | B / D | three unrelated things in one step: split along rows or drop; no level change until split |
| fingers-9 | split, not moved | L5 | 5 / 5 | D / D | mordent and grace note L3, the rest L5: needs form-level levels; step counted at L5 |
| k-vocab-10 | split, not moved | L8 | 8 / 8 | D / D | six variants over three levels (2 and 4 L2, the "and" L7, the gap L8): step stays L8 until split |
| k-rhythm-1 | split, not moved | L2 | 2 / 2 | D / D | 8ths L1 accepted for that form; triplets: ABRSM sight-reading G6 puts them at L5 (class A) against the research L3 (D) -> stay; 16ths L3 already in code (:2). Step counted at its level. |
| k-rhythm-15 | split, not moved | L8 | 8 / 8 | D / D | duplets and triplets L7, 12/8 and 2/2 L8: step stays L8 until split (Classical L7 has nothing else: add the split) |

### Accepted (the default), by area: id level today -> final (class today > class of the proposal)
- **Solo piano** (16): accomp-1 L1->J1/C2 (D>D); accomp-18 L8->J7/C8 (D>D); accomp-2 L2->J3/C2 (D>D); k-bebop-7 L7->J6/C7 (C>D); k-cadlib-13 L8->J6/C8 (D>D); k-comp-8 L8->J5/C8 (E>D); k-harm-13 L5->J3/C5 (D>D); k-harm-4 L7->6 (D>D); k-lh-10 L6->J7/C6 (D>D); k-lh-17 L8->J7/C8 (D>D); k-lh-6 L2->J4/C2 (D>D); k-rbr-19 L7->J6/C7 (D>D); k-rbr-21 L5->J6/C5 (D>D); k-rbr-4 L2->1 (D>A); k-souljazz-4 L4->J6/C4 (D>D); k-tex-6 L6->J4/C6 (D>D)
- **Technique** (80): advanced-2 L4->merged into k-indep-5 (D>D); arpeggios-10 L7->8 (A>A); arpeggios-12 L4->5 (B>D); arpeggios-14 L5->4 (D>A); arpeggios-18 L6->7 (B>A); arpeggios-2 L4->6 (B>B); arpeggios-30 L7->8 (A>A); arpeggios-8 L3->2 (B>B); arpeggios-9 L4->6 (B>B); fingers-16 L4->3 (B>C); fingers-17 L5->4 (B>C); fingers-18 L6->5 (B>C); fingers-19 L6->7 (C>C); fingers-2 L0->1 (D>C); fingers-20 L7->8 (C>C); fingers-3 L1->3 (D>D); fingers-6 L2->5 (D>D); fingers-8 L4->1 (B>D); jazz-3 L3->merged into scales-28 (D>D); jazz-5 L5->beyond 8 (D>D); k-first-2 L0->merged into fingers-1 (D>D); k-first-5 L0->merged into fingers-1 (D>D); k-first-6 L0->merged into fingers-1 (D>D); k-gospel-12 L6->J2/C6 (D>B); k-indep-1 L1->4 (D>D); k-indep-2 L3->5 (D>D); k-indep-3 L2->4 (D>D); k-indep-5 L5->6 (D>D); k-mmhm-10 L8->6 (D>D); k-mmhm-11 L8->beyond 8 (D>D); k-mmhm-12 L8->beyond 8 (D>D); k-mmhm-13 L8->beyond 8 (D>C); k-mmhm-14 L8->beyond 8 (D>C); k-mmhm-15 L8->beyond 8 (D>C); k-mmhm-16 L8->beyond 8 (D>C); k-mmhm-21 L8->6 (D>D); k-mmhm-22 L8->7 (D>D); k-mmhm-23 L8->7 (D>D); k-mmhm-25 L8->7 (D>D); k-mmhm-26 L8->beyond 8 (D>D); k-mmhm-3 L8->6 (D>D); k-mmhm-5 L8->7 (D>D); k-mmhm-6 L8->6 (D>D); k-mmhm-7 L8->beyond 8 (D>D); k-mmhm-8 L8->beyond 8 (D>D); k-mmhm-9 L8->beyond 8 (D>D); k-modes-1 L3->merged into scales-15 (D>D); k-modes-11 L8->merged into scales-33 (D>D); k-modes-2 L3->merged into scales-15 (D>D); k-modes-3 L5->4 (D>D); k-modes-5 L8->beyond 8 (D>C); k-modes-6 L8->beyond 8 (D>C); k-modes-7 L8->beyond 8 (D>C); k-modes-8 L8->merged into scales-32 (D>D); k-modes-9 L8->J5/C8 (D>D); k-sharm-1 L2->merged into scales-3 (D>D); k-sharm-2 L2->merged into scales-3 (D>D); k-sharm-5 L3->7 (D>D); k-sharm-6 L3->7 (D>D); k-switch-7 L6->8 (D>D); scales-14 L6->8 (B>A); scales-15 L2->3 (D>A); scales-17 L1->0 (B>B); scales-18 L2->4 (B>A); scales-19 L3->J2/C3 (D>D); scales-2 L0->1 (D>A); scales-20 L3->J2/C3 (D>D); scales-21 L4->J2/C4 (B>D); scales-22 L4->J3/C4 (B>D); scales-28 L2->J1/C2 (B>D); scales-29 L3->J2/C3 (B>D); scales-30 L5->merged into harris-1 (D>D); scales-31 L6->merged into harris-25 (B>D); scales-35 L7->J9/C7 (B>O); scales-36 L6->7 (B>A); scales-38 L6->merged into harris-26 (B>D); scales-39 L7->beyond 8 (B>C); scales-6 L2->4 (D>A); scales-7 L2->4 (B>A); scales-9 L5->3 (B>A)
- **Harmony** (33): cadences-12 L6->J6/C7 (B>A); cadences-13 L7->J7/C8 (B>A); cadences-17 L6->J6/C7 (B>A); cadences-26 L8->J8/C6 (B>A); cadences-27 L8->J8/C7 (B>D); cadences-28 L8->J8/C7 (B>D); k-cadlib-17 L4->J6/C4 (D>D); k-cadlib-26 L6->J7/C6 (D>D); k-cadlib-3 L3->J6/C3 (D>D); k-cadlib-42 L4->J5/C4 (D>D); k-mediant-3 L6->J8/C6 (D>D); k-mediant-4 L7->J8/C7 (D>D); k-reharm-1 L7->J6/C7 (D>D); k-reharm-11 L3->J4/C3 (D>D); k-sharm-35 L6->J8/C6 (D>D); k-sharm-44 L2->merged into k-sharm-43 (D>D); k-sharm-55 L6->J8/C6 (D>D); k-sharm-56 L6->J8/C6 (D>D); k-sharm-57 L4->J3/C4 (A>D); k-sharm-58 L4->J3/C4 (A>D); k-sharm-65 L1->5 (D>D); k-sharm-69 L4->J6/C4 (D>C); k-sharm-72 L1->J3/C1 (D>D); k-sharm-73 L2->J4/C2 (D>C); k-sharm-74 L2->J4/C2 (D>C); k-sharm-75 L3->J5/C3 (D>D); k-sharm-77 L5->J6/C5 (D>D); k-vl-6 L5->merged into k-cadlib-10 (D>D); voicings-10 L7->merged into k-cadlib-36 (D>D); voicings-18 L3->merged into voicings-4 (D>D); voicings-3 L2->merged into k-cadlib-1 (D>D); voicings-7 L5->J6/C5 (D>D); voicings-9 L6->merged into k-sharm-61 (D>D)
- **Touch** (3): control-24 L8->merged into control-42 (B>D); control-6 L3->4 (D>D); k-pedal-1 L2->3 (D>D)
- **Comping** (30): k-brazil-2 L2->J3/C2 (D>D); k-brazil-3 L3->J4/C3 (D>D); k-brazil-4 L3->J4/C3 (D>D); k-brazil-6 L3->J4/C3 (D>D); k-brazil-8 L4->J5/C4 (D>D); k-comp-10 L7->J6/C7 (D>D); k-comp-18 L5->J6/C5 (D>D); k-montuno-1 L2->J3/C2 (D>D); k-montuno-12 L7->J4/C7 (D>D); k-montuno-13 L3->J4/C3 (D>D); k-montuno-14 L4->J5/C4 (D>D); k-montuno-2 L2->J3/C2 (D>D); k-montuno-3 L3->J4/C3 (D>D); k-montuno-4 L3->J4/C3 (D>D); k-montuno-40 L3->J4/C3 (D>D); k-montuno-5 L4->J5/C4 (D>D); k-montuno-6 L4->J5/C4 (D>D); k-organ-10 L8->J5/C8 (D>D); k-organ-4 L8->J7/C8 (D>D); k-organ-5 L8->J7/C8 (D>D); k-organ-6 L8->J5/C8 (D>D); k-organ-7 L8->J5/C8 (D>D); k-organ-9 L8->J5/C8 (D>D); k-pop-4 L3->J4/C3 (E>D); k-sharm-30 L8->J7/C8 (C>D); k-tune-1 L6->J1/C6 (E>D); k-tune-2 L6->J3/C6 (E>D); k-tune-3 L6->J3/C6 (E>D); k-tune-4 L7->J5/C7 (E>D); k-tune-5 L7->J6/C7 (E>D)
- **By ear** (6): k-ear-10 L6->J4/C6 (D>D); k-ear-11 L6->J5/C6 (D>D); k-ear-13 L8->J7/C8 (D>D); k-ear-15 L8->J6/C8 (D>D); k-ear-16 L8->J7/C8 (D>D); k-ear-9 L6->7 (B>A)
- **Sight-reading** (7): k-first-8 L1->0 (D>D); k-read-10 L6->4 (D>D); k-read-11 L7->6 (D>D); k-read-13 L8->7 (D>D); k-read-14 L8->J7/C8 (D>D); k-read-3 L2->3 (D>D); k-read-9 L6->4 (D>D)
- **Time** (2): k-rhythm-12 L6->4 (D>D); k-rhythm-5 L4->5 (D>D)

### Consistency checks
- **Ingredient before use:** 22 pairs checked (shells before a head with shells, rootless, drop 2, two-hand voicings, 6/9 and sharp 11, hands together after each hand, double 3rds, altered dominants ...): **0 violations after the moves.** A sample of the pairs I could name, not every pair.
- **The improvisation path against the other areas** (by reading): 2.1 swing eighths needs the Time swing step M-7 (new, must-have, L1); 2.2 the blues needs `scales-29` (L2 jazz after the move) and `k-cadlib-27` (L2); 3.5 Dorian needs `scales-19` at L2; 3.6 ii-V-I in guide tones needs shells (`k-cadlib-1`, L3); 5.1 minor ii-V-i needs harmonic minor (`scales-5`, L2); 6.1 altered needs `k-mmhm-6` at L6 (moved there); 7.1 the bridge needs the bebop dominant (`k-modes-3`, L4). All in order.
- **Cells left empty or with one exercise after the moves** (only cells that change, or are empty, or lose exercises):

| Track | Sub-area | Level | Exercises today | Exercises after |
|---|---|---|---|---|
| jazz | arpeggios | L0 | 3 | 1 |
| jazz | bass | L7 | 0 | 1 |
| jazz | bass | L8 | 1 | 0 |
| jazz | chordmelody | L3 | 0 | 1 |
| jazz | chordmelody | L4 | 0 | 1 |
| jazz | comping | L1 | 0 | 1 |
| jazz | dynamics | L8 | 2 | 1 |
| jazz | fingers | L1 | 3 | 1 |
| jazz | hands | L4 | 2 | 1 |
| jazz | hands | L5 | 1 | 0 |
| jazz | harmonic | L5 | 0 | 1 |
| jazz | harmonic | L6 | 2 | 1 |
| jazz | harmonic | L8 | 4 | 1 |
| jazz | melodic | L6 | 2 | 1 |
| jazz | pedal | L2 | 2 | 1 |
| jazz | pedal | L3 | 0 | 1 |
| jazz | reading | L6 | 2 | 1 |
| classical | arpeggios | L0 | 3 | 1 |
| classical | build | L3 | 2 | 1 |
| classical | connect | L8 | 3 | 1 |
| classical | dynamics | L8 | 2 | 1 |
| classical | fingers | L1 | 3 | 1 |
| classical | hands | L4 | 2 | 1 |
| classical | hands | L5 | 1 | 0 |
| classical | lhharmony | L1 | 2 | 1 |
| classical | melodic | L6 | 1 | 0 |
| classical | pedal | L2 | 2 | 1 |
| classical | pedal | L3 | 0 | 1 |
| classical | reading | L6 | 2 | 1 |

  Real gaps: **jazz Bass L8 has none** (its one step `k-cadlib-13` moves to L6); Bass L7 has only the moved `k-lh-10`, and the new S-2 (walking bass by rule, L5 / L6 / L7) fills L5-L7 but not L8, for which a fast walking or stride step is needed (not in the research list). Hands apart L5 has none (`k-indep-5` to L6, `advanced-2` merged). Classical By-ear melodic L6 has none. The others are thin by one exercise because their step moved to the level the research gives; the new exercises add one each where noted.
- **Keys opened at each level** (jazz, required keys of Scales): 1, 5, 9, 13, 18, 24, 24, 24, 24: new keys 1, +4, +4, +4, +5, +6, then none at L6-L8. The hours at L6-L8 do not come from new keys but from 24 keys on ever more exercises (158, 151 and 206 exercises at L6, L7, L8 against 36 at L1 with +4 keys). **Key counts fall in two places** (a data fact, not the research): jazz Connect 9 keys at L3 then 7 at L4, Comping 24 at L7 then 12 at L8 (classical Connect 24 at L6 then 12 at L7).
- **Wrong levels the research did not list:** `k-sharm-7` / `-8` (triads on every degree arpeggiated in all modes, 4.5 notes a second at L0 = the L5 speed): corrected to L3, target 66 (3.3 a second); `k-sharm-3` / `-4` are in the research (L3, jazz L5 for the Harris forms) and their target 110 (3.67 a second) is lowered to 100; Bass jazz L7 was empty (now `k-lh-10` and S-2); Hanon in all keys (`fingers-6`, L2 to L5) lands on the level with the most keys.

## 4. Part 2: the improvisation path replaces today's Lines and Vocabulary

The path as the research states it: Levels 0-8; 72 Lines steps (8 a level: one new thing at a time, a level piece last) and 36 Vocabulary steps (4 a level); one, two or three rules graded a take; each step with its frame (bars, tempo, keys); eighths 68 at Level 3 to 160 at Level 8 for runs, no upper limit; one clean take at the opening tempo opens the next step. Each step is costed with its own bars (a blues chorus 12, a standard 32), its tempo opening > target, and the research's keys (2, 3, 3, 3, 5, 7, 9, 12, 12). Today's required keys are 1, 3, 3, 3, 10, 13, 18, 24, 24: with the owner's rule "every key of the level" read as today's key sets the path would cost about 1.9 times more; which of the two the owner means is not settled here.

| Level | Steps (Lines + Vocabulary) | Keys | Tempo of the first Lines step | Takes to close all keys | Hours | Hours today |
|---|---|---|---|---|---|---|
| L0 | 12 | 2 | 60 > 60 | 152 | 1.5 | 0.6 |
| L1 | 12 | 3 | 54 > 68 | 204 | 2.0 | 1.0 |
| L2 | 12 | 3 | 60 > 76 | 204 | 2.2 | 1.6 |
| L3 | 12 | 3 | 72 > 92 | 221 | 2.1 | 2.1 |
| L4 | 12 | 5 | 88 > 112 | 332 | 2.3 | 3.9 |
| L5 | 12 | 7 | 110 > 138 | 462 | 3.0 | 6.6 |
| L6 | 12 | 9 | 104 > 130 | 583 | 5.1 | 16.1 |
| L7 | 12 | 12 | 115 > 144 | 860 | 6.0 | 15.9 |
| L8 | 11 | 12 | 128 > 160 | 809 | 6.1 | 37.8 |

Where the path meets an owner decision: the research's step 8.6 (trading fours) contradicts the owner's decision of 2026-12-14 (Q18: trading fours stays beyond Level 8), so it is not counted; step 4.7 (jazz waltz) takes stage 5d from L5 to L4 (the research says so itself); Dorian at 3.5 agrees with the Technique move of Dorian to L2. Classical learners may open Levels 0-3 of the path as a choice (owner 12-23): about 7.8 h, not in any classical total above.

**What happens to today's 210 steps** (jazz hours today in the last column):

| Becomes | Steps | Hours today |
|---|---|---|
| no place | 107 | 39.8 |
| path step | 54 | 20.4 |
| vocabulary step | 32 | 15.5 |
| level piece | 13 | 9.5 |
| rule or variation | 4 | 0.5 |

- *path step* = named in "Maps to" of a Lines step (the stage or lick becomes that step; its passes move with it); *level piece* = only in a level piece; *vocabulary step* = named in a Vocabulary row; *rule or variation* = named only in the rule register or the engine part.
- **No place: 107 steps, 40 h.** By family: k-harrisline 20, harris 18, k-tpair 12, k-istage 11, k-solo 8, k-ctx 8, k-vocab 5, k-tune 5, k-keylick 5, k-theory 3, jazz 3, k-sharm 3, k-hlfast 3, k-impro 3. These are the Barry Harris line family (`harris-*`, `k-harrisline-*`, `k-hlfast-*`), triad pairs (`k-tpair-*`), the context lines (`k-ctx-*`), tune embellishments, stages and others. The research rebuilds the area as rules inside the steps (the rule `harris`, `bebop-scale`, `pivot`, `triad-pair`) and does not list these as steps. To keep their passes they can stay as exercises outside the path (a lines strand, about 40 h if every key is kept), or become forms of the path; **an owner decision, not made here.** The totals do not count them.
- Pass retention: every path step, level piece, vocabulary step and rule keeps the id it maps to, so its passes carry over; the no-place steps keep their passes only if they stay in the catalogue.

## 5. Part 3: what is missing

All hours are estimates (level, tempo and bars from the research; the key count of the level; Touch and Time are not asked per key, owner).

| Package | Must-have | Hours | Nice-to-have | Hours |
|---|---|---|---|---|
| COMP-NEW | 5 | 2.6 | 1 | 0.1 |
| HARM-NEW | 7 | 1.5 | 0 | 0.0 |
| SHELVE-REPLACE | 1 | 0.3 | 0 | 0.0 |
| SOLO-NEW | 4 | 1.6 | 1 | 0.4 |
| TECH-NEW | 11 | 2.2 | 5 | 2.0 |
| TIME-NEW | 10 | 0.5 | 6 | 0.3 |
| TOUCH-NEW | 11 | 0.6 | 10 | 0.6 |

Full list with level, tempo, bars and keys: sheet "New exercises (estimates)". Beside them: the missing hand forms of 21 steps (left hand for `k-sharm-1` to `-6`, `-45`, `-46`, `scales-12`, `k-mmhm-25`, `-26`, `arpeggios-5`, `-8`, `-10`, `-14`, `fingers-4`, `-14`; right hand for `scales-34`, `arpeggios-30`, `k-first-6`; hands alone first for `k-gospel-12`) are counted in the last column as the second hand of each key (about 2.5 h jazz). One step replaces the seven shelved harmonic-minor-from-every-degree steps. The "main lines" of the packages that are rules, not exercises, are not counted.

**Classical left hand: Bass and Left-hand harmony as one topic (18 exercises), by rising difficulty inside each level** (target notes a second):

| # | Level | Id | Exercise | Was | Notes a second | Target tempo |
|---|---|---|---|---|---|---|
| 1 | L0 | accomp-21 | Classical bass line in quarters: I–IV–V–I | bass | 1.8 | 108 |
| 2 | L1 | accomp-22 | Classical bass line in quarters: with the cadential 6/4, major | bass | 2 | 120 |
| 3 | L1 | accomp-30 | Left-hand block chords: I–IV–V–I | lhharmony | 2.5 | 150 |
| 4 | L2 | accomp-23 | Drum bass in 8ths, major and minor | bass | 2.2 | 66 |
| 5 | L2 | accomp-1 | Alberti bass | lhharmony | 2.5 | 75 |
| 6 | L2 | accomp-31 | Left-hand block chords and the waltz bass, major and minor | lhharmony | 2.5 | 150 |
| 7 | L3 | accomp-24 | Drum bass in 8ths: the circle and ii6 | bass | 2.7 | 81 |
| 8 | L3 | accomp-32 | Alberti bass in 8ths through the cadence, major and minor | lhharmony | 2.7 | 81 |
| 9 | L4 | accomp-33 | Waltz bass through the circle, major and minor | lhharmony | 2.5 | 150 |
| 10 | L4 | accomp-25 | Broken-octave bass in 8ths, major and minor | bass | 3.3 | 99 |
| 11 | L5 | accomp-26 | Broken-octave bass in 8ths: the circle and V/V | bass | 4 | 120 |
| 12 | L5 | accomp-34 | Broken chords 1-5-8-5: ii6 and V/V | lhharmony | 4 | 120 |
| 13 | L6 | accomp-27 | Broken-octave bass in 8ths: deceptive, Neapolitan and augmente | bass | 4.8 | 144 |
| 14 | L6 | accomp-35 | Alberti bass in 16ths: deceptive cadence and the circle | lhharmony | 4.8 | 72 |
| 15 | L7 | accomp-36 | Arpeggiated left hand 1-5-10-5, major and minor | lhharmony | 5.3 | 159 |
| 16 | L7 | accomp-28 | Broken-octave bass in 16ths, major and minor | bass | 5.33 | 80 |
| 17 | L8 | accomp-29 | Broken-octave bass in 16ths: the rule of the octave and the ci | bass | 5.93 | 89 |
| 18 | L8 | accomp-37 | Alberti bass in 16ths: Neapolitan and augmented 6th | lhharmony | 5.93 | 89 |

It is thin as the owner expected: one or two exercises a level, no level empty, and inside each level the order rises by speed. Level 0 has one exercise, so the merge changes no pass. The research's classical cells (SOLO-NEW `P07-8de4b9e6`, pattern by progression by right-hand layer) would be the way to grow it.

## 6. Part 4: the numbers

| Jazz, + new exercises | L0 | L1 | L2 | L3 | L4 | L5 | L6 | L7 | L8 | Total |
|---|---|---|---|---|---|---|---|---|---|---|
| Technique | 0.8 | 2.1 | 4.4 | 8.7 | 9.3 | 11.8 | 10.0 | 11.3 | 10.5 | 68.8 |
| Touch | 0.1 | 0.4 | 0.4 | 0.4 | 0.4 | 0.6 | 0.5 | 0.3 | 0.4 | 3.7 |
| Time | 0.1 | 0.4 | 0.3 | 0.3 | 0.4 | 0.2 | 0.6 | 0.7 | 0.5 | 3.5 |
| Harmony | 0.3 | 0.8 | 1.0 | 2.7 | 6.3 | 12.1 | 15.3 | 16.0 | 24.6 | 78.9 |
| Comping | 0.0 | 0.1 | 1.4 | 1.6 | 3.5 | 4.8 | 6.2 | 6.8 | 3.8 | 28.3 |
| Solo piano | 0.2 | 0.9 | 1.7 | 4.0 | 4.9 | 7.9 | 10.8 | 10.0 | 17.3 | 57.8 |
| Improvisation | 1.5 | 2.0 | 2.2 | 2.1 | 2.3 | 3.0 | 5.1 | 6.0 | 6.1 | 30.3 |
| By ear | 0.4 | 0.4 | 0.5 | 2.0 | 1.9 | 1.1 | 2.1 | 1.8 | 3.1 | 13.2 |
| Sight-reading | 0.3 | 0.5 | 0.4 | 1.6 | 0.8 | 0.4 | 0.3 | 0.6 | 1.3 | 6.2 |
| Repertoire (drills) | 0.0 | 0.1 | 0.0 | 0.0 | 0.0 | 0.0 | 0.1 | 0.0 | 0.0 | 0.2 |
| **All** | 3.8 | 7.6 | 12.3 | 23.5 | 29.8 | 41.9 | 51.0 | 53.5 | 67.6 | 291.0 |

| Classical, + new exercises | L0 | L1 | L2 | L3 | L4 | L5 | L6 | L7 | L8 | Total |
|---|---|---|---|---|---|---|---|---|---|---|
| Technique | 0.8 | 1.8 | 3.4 | 9.7 | 9.9 | 10.1 | 10.6 | 11.6 | 10.9 | 68.8 |
| Touch | 0.1 | 0.4 | 0.4 | 0.4 | 0.4 | 0.6 | 0.5 | 0.3 | 0.3 | 3.6 |
| Time | 0.1 | 0.3 | 0.3 | 0.3 | 0.4 | 0.2 | 0.6 | 0.7 | 0.5 | 3.3 |
| Harmony | 0.3 | 0.9 | 1.3 | 0.6 | 3.3 | 3.7 | 2.3 | 3.3 | 1.8 | 17.4 |
| Solo piano | 0.2 | 0.5 | 0.6 | 0.8 | 0.9 | 1.5 | 1.7 | 3.3 | 2.3 | 11.8 |
| By ear | 0.4 | 0.4 | 0.5 | 2.0 | 1.6 | 1.5 | 1.2 | 2.7 | 1.9 | 12.2 |
| Sight-reading | 0.3 | 0.5 | 0.4 | 1.6 | 0.8 | 0.4 | 0.3 | 0.3 | 1.3 | 5.8 |
| Repertoire (drills) | 0.1 | 0.2 | 0.1 | 0.1 | 0.2 | 0.1 | 0.1 | 0.1 | 0.0 | 0.9 |
| **All** | 2.3 | 5.0 | 6.9 | 15.5 | 17.5 | 18.1 | 17.2 | 22.2 | 19.0 | 123.7 |

The same by sub-area for all four stages, both tracks, and every exercise with its target tempo, note value, notes a second and keys are in the spreadsheet. By sub-area, jazz, final column:

| Jazz, + new exercises | L0 | L1 | L2 | L3 | L4 | L5 | L6 | L7 | L8 | Total |
|---|---|---|---|---|---|---|---|---|---|---|
| arpeggios | 0.1 | 0.2 | 0.3 | 1.0 | 1.5 | 1.9 | 3.1 | 1.9 | 1.5 | 11.5 |
| articulation | 0.1 | 0.1 | 0.1 | 0.1 | 0.1 | 0.2 | 0.1 | 0.1 | 0.1 | 0.8 |
| balance | 0.0 | 0.2 | 0.1 | 0.1 | 0.1 | 0.1 | 0.1 | 0.1 | 0.1 | 1.0 |
| bass | 0.1 | 0.3 | 0.7 | 0.8 | 1.3 | 2.4 | 2.3 | 0.2 | 0.0 | 8.1 |
| build | 0.0 | 0.6 | 0.5 | 1.4 | 4.8 | 8.6 | 5.6 | 3.3 | 6.3 | 31.0 |
| chordmelody | 0.0 | 0.0 | 0.0 | 0.1 | 0.1 | 1.0 | 1.6 | 4.6 | 5.8 | 13.1 |
| comping | 0.0 | 0.1 | 1.4 | 1.6 | 3.5 | 4.8 | 6.2 | 6.8 | 3.8 | 28.3 |
| connect | 0.3 | 0.2 | 0.4 | 1.3 | 1.5 | 3.5 | 9.7 | 12.7 | 18.3 | 47.9 |
| dynamics | 0.1 | 0.1 | 0.2 | 0.1 | 0.1 | 0.2 | 0.2 | 0.1 | 0.2 | 1.3 |
| fingers | 0.1 | 0.7 | 1.6 | 1.5 | 2.8 | 5.2 | 2.2 | 2.9 | 2.9 | 19.9 |
| hands | 0.0 | 0.1 | 0.2 | 0.4 | 0.3 | 0.0 | 0.6 | 0.8 | 0.6 | 3.0 |
| harmonic | 0.0 | 0.0 | 0.0 | 0.8 | 1.4 | 0.1 | 1.2 | 0.3 | 0.6 | 4.5 |
| lhharmony | 0.0 | 0.2 | 0.7 | 2.6 | 2.4 | 2.9 | 4.0 | 2.9 | 5.7 | 21.5 |
| lines | 1.1 | 1.5 | 1.8 | 1.7 | 1.7 | 2.3 | 4.0 | 4.8 | 4.0 | 22.8 |
| melodic | 0.4 | 0.2 | 0.2 | 0.9 | 0.1 | 0.3 | 0.3 | 0.9 | 1.9 | 5.2 |
| oddmeter | 0.0 | 0.0 | 0.0 | 0.0 | 0.0 | 0.0 | 0.3 | 0.3 | 0.1 | 0.7 |
| pedal | 0.0 | 0.0 | 0.1 | 0.1 | 0.1 | 0.1 | 0.1 | 0.1 | 0.0 | 0.6 |
| pieces | 0.0 | 0.1 | 0.0 | 0.0 | 0.0 | 0.0 | 0.1 | 0.0 | 0.0 | 0.2 |
| pulse | 0.1 | 0.4 | 0.2 | 0.2 | 0.2 | 0.1 | 0.2 | 0.2 | 0.3 | 2.0 |
| reading | 0.3 | 0.5 | 0.4 | 1.6 | 0.8 | 0.4 | 0.3 | 0.6 | 1.3 | 6.2 |
| reharm | 0.1 | 0.4 | 0.3 | 0.5 | 1.1 | 1.6 | 2.9 | 2.2 | 5.8 | 15.1 |
| scales | 0.6 | 1.0 | 2.3 | 5.7 | 4.8 | 4.8 | 4.1 | 5.7 | 5.4 | 34.5 |
| subdivision | 0.0 | 0.0 | 0.1 | 0.1 | 0.2 | 0.1 | 0.1 | 0.1 | 0.1 | 0.9 |
| transpose | 0.0 | 0.2 | 0.3 | 0.4 | 0.3 | 0.7 | 0.7 | 0.6 | 0.5 | 3.6 |
| vocabulary | 0.3 | 0.5 | 0.5 | 0.4 | 0.6 | 0.7 | 1.1 | 1.2 | 2.2 | 7.5 |

**Exercises and takes a level** (jazz): exercises today [32, 37, 87, 92, 92, 120, 160, 145, 240], after the moves [25, 36, 71, 86, 101, 127, 158, 151, 206], final [37, 50, 75, 95, 101, 118, 141, 136, 158]; takes today [364, 654, 1826, 2694, 3503, 5860, 9757, 9236, 15699], after the moves [314, 698, 1561, 2720, 4087, 6794, 10315, 9891, 14311], final [480, 935, 1679, 3126, 3859, 6216, 8552, 8572, 9780]. Classical: exercises today [28, 30, 55, 46, 45, 43, 58, 51, 67], final [26, 33, 45, 50, 52, 47, 52, 61, 47]; takes today [317, 508, 1205, 1595, 1834, 2276, 3641, 3265, 4518], final [334, 628, 1028, 2165, 2426, 2866, 3432, 4113, 3241].

**Levels that jump or fall against their neighbours (final column), and whether difficulty gives a reason:**
- *Jazz L0, L1, L2 (3.8, 7.6, 12.3 h):* doubling twice on small numbers while the key sets open 1, 5, 9. No change.
- *Jazz L2 to L3 (12.3 to 23.5 h):* L3 takes the triad-and-shell material at 13 keys; the moves bring the Dorian and blues scales down to L2, not up. No difficulty reason.
- *Classical L2 to L3 (6.9 to 15.5 h, 2.2x):* real. The three minor-scale forms leave L2 for L3-L4 (a difficulty reason, backed by ABRSM, which lets the player choose one minor form until G4), `k-sharm-3/-4/-7/-8` leave L0 for L3, and Hanon 6-10 comes down to L3 (the research's reason there is the empty L3 and that Hanon 1-20 is of even difficulty: an hours-shaped reason; but it is the research and the default is accept). L2 is thin (43 exercises). Difficulty gives one thing to look at: the new L2 exercises (H-1, H-5, H-6, T-2, T-8, the missing hand forms) should come first; whether the L3 stays heavy depends on the outside reader's answer on the minor forms.
- *Classical L6 (17.2) under L5 (18.1) and L8 (19.0) under L7 (22.2):* small falls. L8 loses `k-mmhm-*`, `k-modes-*` and the shelved apart-scales to "above Level 8" (difficulty: no board asks them), and L7 gains the diminished and Neapolitan cadences. Nothing to change by difficulty alone.
- *Jazz L8 (67.6 h) is still 26 % over L7 (53.5 h):* L8 keeps 158 exercises at 24 keys (the lick steps `k-keylick-11` to `-20`, `k-gig-*`, `k-solo-*` lines) while keys open no more after L5. No further difficulty reason to move steps out; if the owner wants L7 and L8 even, the lever is the key rule at L8, not the placement.

**The closing rule: where it breaks** (a real exercise each):
1. *A hands-apart-only exercise at or above the level where the boards ask its family together*: 103 exercise-track rows, 54 exercises, mostly Fingers (17 jazz), Scales each-hand steps (10), Articulation (9), Arpeggios (8), Connect (5), Reading (4). "At least one take together" can not be met inside these steps (e.g. `scales-2`, `scales-15`, `fingers-4`): it has to be met by the family's together step, so the gate must read the family, not the exercise. Where a family has no together step at the level (Hanon, `fingers-4/-5`, Level 1 Articulation) the rule asks for a new form.
2. *Exercises with a hand missing:* `k-sharm-3` to `-6`, `scales-34` and 15 more have no left (or right) hand form; the rule can not be applied until the Part 3 hand forms exist.
3. *One-hand exercises* (`k-ear-32` the lower part, `k-lh-6` to `-8`, bass lines) close on their hand: no break.
4. *The first take together is harder than the apart takes:* where the boards first ask hands together (Scales L1, Arpeggios L3, Chromatic L4, a 3rd apart L7) the together take opens at the 85 % opening of the apart form; with the rule the first key of such a family takes longer than the table says (see the upper bound).

Levels from which the boards ask hands together (class): Scales L1 (A: ABRSM G1), Arpeggios L3 (A: ABRSM G3), Chromatic L4 (A: ABRSM G4), scales a 3rd / 6th apart L7 / L8 (A: ABRSM G7 / G8), Articulation L1 (A), Fingers L2 (B), Dynamics L2 (B), voicing families L3 (D): sheet "Hands together by family".

## 7. Source classes

Of the 213 lines: today's placement A 12, B 38, C 4, D 149, E 7, O 3; the proposal A 23, B 7, C 17, D 165, O 1. Weighing: an A placement moved only against another A or an owner decision (three lines rejected on this ground: `arpeggios-7`, `cadences-2`, `cadences-14`; two A against A are open questions: `arpeggios-10`, `arpeggios-30`; `k-sharm-57/-58` are marked A but the grade cited is for 7th chords, not shells, and the owner's chord-order decision of 12-24 breaks the tie); a D or E placement gave way to a sourced one; the three owner placements `k-switch-3/-4/-5` were not moved. The classes are by rule over the code's text (`tierOverride.ts`, Appendix B, the rung tables) and the research line, per-level and per-area counts in the sheet "Source classes today". The weak point: **796 of 1,005 placements rest on judgement or a path rating**, so a research proposal rarely stands against a stronger source: only 22 of the 213 lines set a board-based placement (A or B) against judgement.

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

## 10. After the owner's decisions and the syllabus check (2026-12-24, evening)

**Final hours** (ideal pianist; hand rule; today's key sets for improvisation; the 107 Barry Harris steps are forms, with no hours of their own):

| | L0 | L1 | L2 | L3 | L4 | L5 | L6 | L7 | L8 | Total |
|---|---|---|---|---|---|---|---|---|---|---|
| Jazz today | 3.2 | 4.8 | 13.8 | 18.4 | 27.6 | 37.4 | 62.9 | 60.0 | 108.1 | 336 |
| Jazz after the moves | 2.5 | 5.9 | 10.9 | 20.8 | 31.5 | 44.4 | 61.6 | 64.0 | 99.2 | 341 |
| Jazz + improvisation path | 3.0 | 6.9 | 11.5 | 20.7 | 31.4 | 42.2 | 53.5 | 58.0 | 70.5 | 298 |
| **Jazz final** | 3.4 | 7.7 | 12.3 | 23.5 | 31.6 | 43.8 | 55.3 | 59.2 | 72.5 | **309** |
| Classical today | 2.7 | 3.6 | 8.9 | 10.6 | 13.8 | 13.6 | 21.1 | 16.8 | 24.3 | 115 |
| **Classical final** | 2.3 | 5.1 | 6.9 | 15.6 | 17.2 | 17.7 | 16.9 | 22.1 | 17.7 | **122** |

- The improvisation path at today's key sets costs 49.7 h (30.3 h at the research's own key counts, which the owner's rule replaces).
- **Verdicts:** 177 accepted, 15 corrected, 12 rejected, 9 split by form level, 7 further rows of mine. Changed by the check: `arpeggios-13` (triads: apart L1, together L4), `advanced-10`, `arpeggios-17`, `k-ear-7` and `scales-35` beyond L8 (RCM 10 is above G8; `scales-35` is melodic minor apart, which no board asks), `arpeggios-6` contrary form L7, `arpeggios-15` minor form L8, `cadences-2` follows the research (its RCM L9 basis is G8).
- **Source classes (jazz, 1,008 exercises today):** A 59, B 61, C 15, D 619 (plus the improvisation steps, mostly D), E 33, O 12; final A 70, B 40, C 29, D 624, E 27, O 9. Sourced now: pentatonic, blues scale, Dorian, Mixolydian, Lydian (A), solo over chords (A); still no source: walking bass speed, shells, guide-tone lines, Hanon, improvised eighth speed (owner decision O).
- **The 107 steps** map to parents in the spreadsheet (sheet "Harris forms (107)"): 89 clear, 6 weak, 12 enter at L8 with the triad-pair rule.
- **Fixes:** jazz Bass L8, classical L2 to L3 and the falling key counts: SPEC-LEVELS-2 section 7.

**Update after the red team (SPEC-LEVELS-2 v0.2):** final jazz 313 h (3.4, 7.7, 12.7, 23.8, 31.5, 44.4, 57.3, 57.5, 74.5), classical 123 h (2.3, 5.2, 7.2, 15.8, 17.1, 18.1, 18.9, 20.4, 17.6); the table of section 10 is the v0.1 one.
