# SPEC — Levels 2: the piano exercises over Levels 0-8 by one placement rule, with forms that rotate and a closing rule by hand (v0.1, 2026-12-24)

Doc status: draft — v0.1 from the owner decisions of 2026-12-24 (every key, forms rotate, closing by hand, Barry Harris steps become forms, both researches canonical with a source on every placement), the redistribution and the syllabus check, not yet red-teamed (2026-12-24)

Docs only. This spec changes no app code. Code references checked in this worktree (`generate.ts` `genBlocked` ~3641, `topLadder.ts` line 107, `keyState.ts` `requiredKeys`). Numbers come from `docs/research/level-hours/` (`redistribute.py`, `final.py`; table `piano-levels-final.xlsx`); the hours are an ideal pianist's, as `calc.ts.txt`, and about 12% short of the real app (the damping near the target is not applied in `calc.ts`).
Step 0 of spec-check (resolution gate): `churn.py` is not in this worktree and was not run. The learner-facing delta is large by design (the whole piano catalogue is re-placed), so the gate does not apply; each build step below is one releasable change with its own sims.

## 1. The rules
1. **One placement per exercise and form: a level, a source, a class.** The class is A (a board or graded method names this requirement at this grade), B (a board names something close, the level is derived), C (two or more teaching sources agree, no board), D (research or our own judgement by difficulty), E (no source), O (owner decision). A placement of class A moves only against another A or an owner decision; D and E give way to a sourced level; two equal classes that disagree are a question for the outside reader, not a coin toss. Both researches (piano order, improvisation path) are canonical for the owner: the default for each of their lines is accept; a correction needs a misreading, a wrong fact about our app, an owner decision, or a contradiction between them, and names which.
2. **Every key of the level, every exercise** (`requiredKeys` from the content offered at the level), except Touch and Time, which ride on other exercises. Improvisation too, by today's required key sets (1, 3, 3, 3, 10, 13, 18, 24, 24).
3. **A key closes** with two clean takes at the target in two sessions (`COLD_GAP_H`). Each hand needs its two; a hands-together take counts for both; from the level where the boards ask the family together (table in §3) at least one take is together; a one-hand-by-nature exercise closes on its hand. The pass rules themselves are not touched (frozen): this is what counts as the two takes.
4. **Forms rotate** through the variation engine, one form a key and another each day, **the form not yet met first**; a form is never a separate demand. Its first meeting costs one take at 85% of the target.
5. **Barry Harris (owner 2026-12-24, jazz track only):** the 107 steps with no place in the improvisation path become forms inside the path steps or of their parent exercise (sheet "Harris forms (107)": 107 mapped, 89 with a clear parent, 6 weak, 12 whose rule enters at L8). The 6th-diminished scale (and the minor 6th and the dominant diminished ones) is a form of the major (minor, dominant) scale, in lines and in arpeggios: first met as an exercise of its own (`harris-1`, `-25`, `-26`, one key), then in the rotation. **At least one of the two clean takes that close a major key is the plain scale** (a rule of mine; the owner was told and did not object).
6. **Beyond Level 8** means: no level requires it, it is playable as the speed stage at L8 (`tierBounds.ts`). A placement that rests only on RCM Level 10 goes there, because RCM 10 is above ABRSM Grade 8 (ABRSM's teaching diploma takes RCM 9 in place of G8).
7. **Nothing stored falls, no id changes.** A merge keeps both ids (the absorbed id is a form of the survivor).
8. The improvised eighths 68 (L3) to 160 (L8), no upper limit, are the owner's decision (O). The syllabus check found no source for or against: boards give beat tempi (RSL 60-130, an American audition 160-180), not unbroken eighths; 204 for groups of four has no source.

## 2. What the placement changed (summary of the 213 lines and the check)
213 lines: 177 accepted, 15 corrected, 12 rejected, 9 split by form level, 0 open. Corrections of the extraction or of a fact about our app, 20 of them: `arpeggios-20` (the research means the beginner form), the harmonic-minor twins merged into their major steps, `k-indep-7`/`-12`, the pairs "L4; L5" (`k-modes-4`, `scales-34`, `k-montuno-7/-15`, `k-harm-5`, `k-tex-12`). From the syllabus check: `arpeggios-13` is triads (hands apart L1, together L4, not L8); `advanced-10`, `arpeggios-17`, `k-ear-7`, `scales-35` beyond L8; `arpeggios-6` contrary form L7 and `arpeggios-15` minor form L8 (the research said "no board": Trinity G7/G8 asks them); `cadences-2` follows the research because its RCM L9 basis is G8; `scales-35` is melodic minor apart, which no board asks. Sources found: pentatonic L1, blues scale L2, Dorian L2, Mixolydian L2, Lydian L3, solo over chords (class A). Full list with reasons: `verdicts.json`, sheet "Exceptions".

## 3. Data fields needed (per step, per track)
| Field | Meaning | Today |
|---|---|---|
| `levelByForm` | map form key (`hands:R/L/RL`, `minor`, `contrary`, `octaves`) to a level; a step with one level has none | not in the data: `tier` is one number per step |
| `rotationGroup` | the parent exercise whose rotation carries this form (its own id when it is a parent) | forms live in `forms` and `specs` of one step only |
| `parent` and `fit` | for the 107 and the Harris scale forms: parent id or path code, and `clear / weak / enters-late` | none |
| `source` | `{class, text}` for the level of each step or form; `tierSource` stays and is mapped (`spec:override` with an owner remark = O, with board + grade = A or B, `spec:rung` = A when in `PIANO_RUNG_MOVES` else B for scales / arpeggios / fingers / advanced / control / cadences, `spec:table` by the Appendix B cell, `derived` = E) | `tierSource` only |
| `beyond8` | placement beyond Level 8 | `tier > 8` in a few steps |
| `htFrom` per family | the level from which the boards ask the family hands together | in no table |
Hands together from the boards: scales L1 (A, ABRSM G1); arpeggios L3 (A, G3); blocked triads L4 (A, RCM L4); chromatic L4 (A, G4); a 3rd apart L7, a 6th apart L8 (A); articulation L1 (A); pulse L1 (A); reading L1 (A); Hanon / fingers L2 (B); dynamics L2 (B); subdivision L2 (B); melodic and harmonic ear L3 (B); comping L3 (C); build, connect L3 (D); bass, left-hand harmony L2 (D). The family gate reads the family: 103 track rows (54 steps) of steps with only R and L forms sit at or above their family's level (examples `scales-2`, `scales-15`, `fingers-4`); the one take together is met by the family's together step, and where a family has none at the level (Hanon 1-5, Articulation L1) a form is missing.

## 4. How stored passes map
- A pass stays on its id. A step that moves **down** keeps its pass (the learner already did more). A step that moves **up** (`k-sharm-3/-4/-7/-8` from L0 to L3, `scales-8`): the stored pass is kept and counts for the old level only (grandfathered); the shown rank never falls (never-lose-progress). With no active users the only holders are the owner's two accounts.
- A merged id (absorbed step) keeps its record; its pass is read as "met" for the form in the survivor.
- A Harris step that became a form: its pass sets the form's `met` flag (the first meeting is done); it adds no take to the parent's closing, because the two clean takes of a key are counted by the new rule from the release on.
- A split step (`arpeggios-13`, `-6`, `-15`, `scales-21`, form-level cases): one record, level read per form; a pass of the whole step counts for every form at or below the level it passed.
- Improvisation: today's Lines and Vocabulary ids keep their records; a path step carries the ids it maps to (`Maps to` in the research: 52 steps, 32 vocabulary, 13 level pieces, 3 rules); 107 go to parents (§1.5).

## 5. Code that changes (and where)
- `src/engine/contentTier.ts`, `tierOverride.ts`, `drills/topLadder.ts` (`PIANO_RUNG_MOVES`, rung rows), `drills/gradeSpeeds.ts`: the placements and sources (data); `levelByForm` read in `contentTier`; wrong comment at `generate.ts` ~8539 ("chromatic octaves RCM L9").
- `practice/keyState.ts`: `requiredKeys` stays derived from content; `keySet` made monotone in level (Connect jazz 9 then 7, Connect classical 24 then 12, Comping jazz 24 then 12 are falls; in the model the number of keys per form does not fall, so the hours do not change, but the required list does).
- the variation engine (`src/engine/variation/`, SPEC-VARIATIONS): rotation over `rotationGroup`, missing form first; the closing record (takes per hand and per form) for the rule in §1.3; the plain-scale take for the Harris forms.
- `src/engine/improv/stageLadder.ts` and `stageGen.ts`: the path replaces Lines and Vocabulary (108 steps, rules per step); the stage ids stay (`k-istage-N` append only).
- `src/engine/promotion.ts` (`promote`) and `credit.ts` (`creditOf`): no change to a threshold; they read the new per-form record.
- Content: the new exercises of the six packages (separate specs each), classical Bass + Left-hand harmony as one topic (18 exercises ordered by level, then notes a second, then chords), the missing hand forms of 21 steps.

## 6. Build order (each step releasable alone)
1. **Data placements and sources**, no engine change: the 213 lines as verdicted, `k-sharm-7/-8`, beyond L8, class field, the comment fix. Tests: every step has a source and a class; a step's level lies inside its spec range; ingredient-before-use pairs (22 so far, 0 violations) as a test.
2. **Monotone key sets** (`keySet`): test that required keys never fall with level, per sub-area and track.
3. **Form-level levels** (`levelByForm`) for the nine split steps; the generator offers the form from its level.
4. **Rotation groups and parents:** the 107 and the three scale forms; the variation engine picks the missing form first; plain-scale take in the major-key close. Sims: memoriser, lucky-sloppy 0.3/0.5/0.7, returner, strong learner, on the real functions.
5. **Closing rule by hand** (§1.3) in the key record; the family gate (`htFrom`). The pass thresholds untouched.
6. **The improvisation path** (the largest step: 108 steps, 2 to 24 keys by level).
7. **New exercises** package by package; **Bass L8** and the classical left-hand topic.
Tests, all related to the engine sweep set: practiceNoStall, keySession2.sim, ownTempoSweep, notYetAndZeroSweep, achievementSweep, areaTierSweep, progressSweep, measureSim, plus a new `levelsPlacement` guard (source and class on every row, no id lost, no pass lost, no stored rank lower).

## 7. The numbers (ideal pianist, hours; "today" = any form as the app is; "final" = the rules above, with the missing hand forms and the must-have new exercises)
| | L0 | L1 | L2 | L3 | L4 | L5 | L6 | L7 | L8 | Total |
|---|---|---|---|---|---|---|---|---|---|---|
| Jazz today | 3.2 | 4.8 | 13.8 | 18.4 | 27.6 | 37.4 | 62.9 | 60.0 | 108.1 | 336 |
| Jazz final | 3.4 | 7.7 | 12.3 | 23.5 | 31.6 | 43.8 | 55.3 | 59.2 | 72.5 | 309 |
| Classical today | 2.7 | 3.6 | 8.9 | 10.6 | 13.8 | 13.6 | 21.1 | 16.8 | 24.3 | 115 |
| Classical final | 2.3 | 5.1 | 6.9 | 15.6 | 17.2 | 17.7 | 16.9 | 22.1 | 17.7 | 122 |
Improvisation (jazz) goes from about 86 h to 50 h at today's key sets (30 h at the research's own, smaller, key counts). By area and sub-area, both tracks, today and final: `piano-levels-final.xlsx`, sheet "Totals".
**Still thin, empty or jumping, each with a fix:**
- *Jazz Bass L8 is empty.* Extend the new walking-bass step to L8 as a speed stage (120 to 200 beats a minute, rhythm changes): about 0.3 h (estimate, the 200 has no source; Utah quotes 120 for walking with shells, class C).
- *Classical L2 to L3 (6.9 to 15.6 h).* Make the second minor form of `scales-15/-6/-18` a rotation form (§1.4) instead of a step at L3, which both ABRSM and Trinity allow through G5 and RCM asks at L2-L3 (B against C: ask); Hanon 6-10 stays (no grade in any syllabus: class D, question below).
- *Falling key counts at Connect and Comping:* the monotone `keySet` of step 2 (hours effect 0.0 in the model).
- *Jazz L8 (72.5 h) over L7 (59.2 h):* kept: L8 holds 156 exercises in 24 keys and the lick steps; the lever, if the owner wants it even, is the key rule at L8, not placement.
- *Jazz L1 and L2 double* (3.4, 7.7, 12.3) on small numbers while keys open 1, 5, 9: no change.

## 8. Spec-check items
Measurement 1-2: the evidence unit is a clean take at the target; the pass is two sessions apart (§1.3). 3: memory credit is unchanged (freshness decay in SPEC-AREA-MEASURE; a rotation form is not a repeat: the missing form comes first). 4: the take goes through `creditOf` and `promote()`, no second scorer. 5-6: unchanged; challenge keeps rising through the speed stage beyond L8. Coverage 7-8: the keys course (piano), both tracks; the other instruments are untouched; modules: key session and by topic take the rotation, daily workout and the coach read the same `requiredKeys`, level test reads `tier` per form, rounds and Encore unchanged. 9: no mic (piano); MIDI only. Journeys 10-14: a beginner sees L0-L1 (3.4 and 7.7 h, no zeros); a returner after 3 months meets the forms not yet met first; a strong player placed high keeps his pass (§4); the teacher view reads the same record; reload mid-flow keeps the key record. Adversarial 15-16: farming the easy hand is blocked by the hand rule (each hand needs two takes); a wrongly held-back learner: a hands-together take counts for both hands, and a one-hand exercise closes on its hand. Constants 17: every number has a source class; D and E are guesses, listed in sheet "Exercises", to be replaced by sourced levels as the outside reader answers. Display 18-19: none in this spec (the rotation shows the existing form names). Consistency 20-22: no second layer: the 107 steps are not kept beside their parents (grep proof at build); owner principles checked: all keys, one chord order, no Claude-composed music, pass rules frozen, no discouraging zeros.

## 9. Open questions (default in brackets)
1. Placements that rest on RCM 10 alone (`arpeggios-17`, `k-ear-7`): beyond L8 [beyond L8; the alternative keeps L8 as the top of the scale].
2. The 6 weak parents and the 12 triad-pair steps whose rule enters only at L8 (`k-tpair-1..16` open at L5-L7 today) [parent as in sheet "Harris forms"; the early forms sit as the first take of path step 8.1; confirm].
3. The second minor form: one step at L3 (RCM L2-L3) or only a rotation form (ABRSM, Trinity through G5) [rotation form].
4. Hanon 6-10 at L3 and Hanon in all keys at L2 vs L5: no grade in any syllabus [stay as the research places them].
5. Dominant and diminished 7th arpeggios from every chord tone: L8 by RCM L9 (`arpeggios-31`), the one-hand forms `-10`, `-30` have no board [L8 for the hands-together form, L7 for the one-hand preparation].
6. Contrary dominant and diminished 7th arpeggios (`arpeggios-15`) have no source [stay where they are, class E, until sourced].
7. Triplets as a pattern L3 and as reading L5 (`k-rhythm-1`) [split by form].
8. Bass L8 speed 200 [estimate; no source].

## 10. Older specs this amends (their rows and pins are re-checked when this one is built; none is edited now)
- SPEC-PIANO-DEPTH v1.3: the levels of every piano sub-area (§1, §2 placements) and §6 (the classical left hand: Bass and Left-hand harmony one topic).
- SPEC-LEVELS-BY-COMBINATION v1.2: the key sets per level (monotone), forms by level.
- SPEC-HARMONY-ORDER v0.2: one chord order in every area (approved 2026-12-24; supersedes its 12-18 order).
- SPEC-IMPROV-FOLD v1.6: Lines and Vocabulary replaced by the path; the 107 as forms; keys by today's sets; trading fours stays beyond L8.
- SPEC-VARIATIONS v2.1 and SPEC-VARIATION-STEPS v1.2: rotation over `rotationGroup`, missing form first.
- SPEC-SOLO-PIANO v0.7: Bass and Left-hand harmony merge for the classical track.
- SPEC-PROGRESS-MODEL v12.19 and SPEC-AREA-MEASURE v1.6: the closing rule (what counts as the two clean takes); thresholds unchanged.
- SPEC-SCALE-SWITCHING v6.1: no change (the owner's `k-switch-3/-4/-5` placements stand).
