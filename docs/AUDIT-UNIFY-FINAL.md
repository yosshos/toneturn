# Engine unification: the final audit (2026-12-22)

This audit was taken from the code at redesign-v2 781125fb6. It replaces AUDIT-UNIFY-2026-12-06 and the unify parts of OPEN-WORK-2026-12-15, AUDIT-PIANO-READY S6 and AUDIT-DESIGN-CONFORMANCE stage 6a.

Its enforcement is `tests/unifyGuard.test.ts`: one check per concern over all of `src/`, with a debt list that can only shrink. Done means every debt list is empty.

## 1. Why three rounds did not close it

1. **The guards watched names and file lists, not the concern.**
   - `verdictSweep` checks 21 hand-listed paths. Three of them no longer exist (`drills/tempoRule.ts`, `drills/licks.ts`, `engine/dailyPlan.ts`), so `engine/licks.ts` and `ui/dailyPlan.ts` were never checked.
   - `oneEngineGames` names 4 files.
   - Each `*OneLayer` guard blacklists retired identifiers.
   - So a module written after a guard passed CI with its own copies. Sing Your Line (12-19) arrived with its own count-in, chord pcs, chord label and `verdictOf`, the day after "one chord reader". 11c432cc2 removed most of them; `singLine.ts` still has its own `verdictOf`.
2. **"Later" lists had no owner and no date.**
   - The tempo `OUT_OF_SCOPE` list (runCatcher, drumGames, rudimentRush, VoiceTimed, Metronome) is still the 12-06 "Games, later" list.
   - In 16 days only `improvCoach` left that list, and only because its file was deleted.
3. **Ratchets froze the copies instead of deleting them.**
   - `oneXpSource` freezes 35 calculators behind `XP_V2_FROM = null`.
   - `oneDailyPlanner` lets `suggestWorkout` live on in App.tsx.
   - A ratchet that is not empty still passes, so nothing fails when the work stalls.
4. **No definition of done.**
   - Steps 4 (one wording source) and 5 (one progress model) of 12-06 never got a guard or an owner.
   - The planners were listed on 12-06 and found again on 12-19 (S6).
   - The Drills hands-free copy was listed on 12-06 and again on 12-17 (#2). It is unchanged today.
5. **Finished work was stranded.**
   - Planner part 2 (12-20), decisive promotion (12-20) and the games engine (12-21) are built but unmerged, 279 to 465 commits behind.
   - The promotion exam round (41aa72bb5) has since changed the same engine the decisive branch was built on.
6. **Splits were deferred to decisions or reviews with no date:** take-store migration, the content registry, and tempo arc phase 5.
7. **Dead code is kept alive by its tests.** `updateRanks` and `earCheckpointMet` have test callers only, so a zero-callers check never fires.

**What this round changes:**
- one guard per concern, pattern-based over all of `src/`, so a new file is caught the day it lands;
- the debt list fails on growth AND on a fix that is not recorded, so it can only shrink;
- the branches are settled (§5);
- the splits kept by decision are named (§3);
- one work list with an order (§4).

## 2. Matrix (from the code)

1 = the ONE shared path. O = its own path. – = does not apply. D = its own path, kept by owner decision (§3).

Columns:
- Gen = passage generation;
- Stf = score;
- Frm = take frame (listen / notes / ready / count-in);
- Grd = grading and clean;
- Tmp = tempo;
- Evd = evidence write;
- Lvl = level and credit;
- Pln = planner;
- Dbf = debrief;
- Fbk = feedback lines;
- XP;
- Res = resume;
- Ins = instrument profile.

| Module | Gen | Stf | Frm | Grd | Tmp | Evd | Lvl | Pln | Dbf | Fbk | XP | Res | Ins |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| Drills list run | 1 | 1 | 1 | 1 | 1 | O | 1 | – | 1 | O hf | O | O | O |
| Key session | 1 | 1 | 1 | O | O | O | 1 | 1 | 1 | 1 | O | O | O |
| By topic | 1 | 1 | 1 | O | O | O | 1 | O | 1 | 1 | O | O | O |
| Daily workout + blocks | 1 | 1 | 1 | 1 | 1 | O | 1 | O | 1 | 1 | – | O | O |
| Warm-up | 1 | 1 | 1 | 1 | 1 | O | – | O | 1 | 1 | O | – | – |
| Licks (Vocabulary) | O | 1 | O | 1 | 1 | O | O | O | 1 | 1 | O | – | O |
| Encore | O | 1 | 1 | 1 | O | O | O | O | 1 | 1 | O | 1 | O |
| Improv stages (Drills) | 1 | 1 | 1 | 1 | 1 | O | 1 | 1 | 1 | 1 | O | O | 1 |
| ImprovStudio | O | – | O | O | – | O | O | O | O | O | O | – | – |
| Piece coach + library | D | 1 | 1 | O | D | O | 1 | D | 1 | O | O | O | 1 |
| Reading | 1 | 1 | 1 | 1* | 1 | O | 1 | 1 | 1 | 1 | O | O | 1 |
| Ear course | D | – | D | D | – | O | D | D | 1 | O | O | O | – |
| Level test | 1 | 1 | 1 (voice O) | 1 | 1 | O | D | D | O | 1 | O | O | O |
| Promotion round | D | 1 | 1 | 1 / D | 1 | O | 1 | 1 | O | 1 | O | – | – |
| Games (take shell) | 1 | 1 | 1 | 1 | D | O | D | – | 1 | 1 | O | O | O |
| Games (Run Catcher, drums, rush) | O | 1 | O | O | O | O | D | – | 1 | O | O | O | O |
| Lessons | 1 | 1 | D | D | – | O | D | – | 1 | O | O | 1 | – |
| My song | – | 1 | 1 | O | O | O | 1 | – | O | O | O | – | 1 |
| Voice (Vocal, VoiceTimed, Sing*) | 1 | 1 | O | O | O | O | 1 | 1 | 1 (SingAlong O) | O | O | 1 | – |
| Transcribe | O | 1 | 1 | O | – | O | 1 | – | 1 | 1 | O | – | O |
| XP / badges / streak | – | – | – | – | – | – | – | – | – | – | O (shadow) | – | – |
| Session trace (`takeTraces.ts`) | – | – | – | 1 | – | 1 | – | – | – | – | – | – | – |

\*Reading is 1 except the piece read-through: `piece/stages.ts:356 READ_CLEAN_ACC`.

**Evidence, by concern.** File:line examples; the full list for each is in the guard's debt.

- **Tempo (57 hits):**
  - `encore/phrase.ts:548` (`best*0.8` against `tempo/start.ts` `carryKeys` 0.85);
  - `keyCoach.ts:282` (`*1.03`), `coach.ts:1255` (`bpm+2`);
  - `spiral.ts:80` (`SPIRAL_MARKS`, a copy of `MAELZEL`);
  - `Encore.tsx:889`;
  - `runCatcher.ts:142` (+10 %);
  - not caught by the pattern: `drumGames.ts:81,173`, `rudimentRush.ts:170` and `VoiceTimed.tsx:467` (×0.9). These stay in `tempoRuleSweep` `OUT_OF_SCOPE`.
- **Verdict (70):**
  - `coach.ts:1259` `easyTake`, `coach.ts:623/759` and `keyCoach.ts:2214` (`q >= 0.6`);
  - `rotationSheet.ts:314`;
  - `piece/judge.ts:34-41` (its own timing tolerance);
  - `piece/stages.ts:356`;
  - `runCatcher.ts:22` (`RC_CLEAN` 75);
  - `singLine.ts:456` (its own `verdictOf`);
  - `mySong.ts:430,558`; `Vocal.tsx:1330`.
- **Planner (10):**
  - `todayPlan.ts:100-154` (`todayTechPlan`, `dueClosed`, `weekKeyFromMatrix`);
  - `licks.ts:641/708/716`;
  - `encore/phrase.ts:570`, `encore/connect.ts:133`;
  - `coach.ts:851` `srcKeysOf`;
  - `workout2.ts:225` `suggestWorkout`.
- **Evidence write (91):**
  - `credit.ts creditOf` has 0 callers;
  - each module writes its own store (App.tsx 49 writers);
  - `TranscribeCoach.tsx:203-219` builds `ItemState` by hand, bypassing `applyDrillTake`.
- **Take frame (22 screens):** capture without DrillTake / TakeShell / GameFrame / WaitMode, e.g. `lickShared.tsx:100-152`, `ImprovStudio.tsx:363-436`, Vocal, VoiceTimed, SingAlong, RunCatcher, Perform, CompCaller.
- **Debrief (5 + 2):** DrumViews, LevelTestSummary (+ `Drills.tsx:6018 LevelTestResultView`), MiniLesson, MySong (`ms-result`), SingAlong. ImprovStudio and ImprovCheck have no end at all.
- **Feedback (21):** `Drills.tsx` `hfSchedule` (16; the inline copy of `handsFree.tsx`), `piece/judge.ts takeLine`, `feedback.ts remarksFor`, `improvPhrasing phrasingReport`, `takeSpeech composeTake`.
- **XP (8 inline + 35 frozen legacy):** `Vocal.tsx:1333`, `VoiceTimed.tsx:206`, `mySong.ts:549`, `bingo.ts:282`, `scoring.ts:196`, `encore/difficulty.ts:538`. `xp.ts` runs in shadow only.
- **Resume (11):** three mechanisms: `storage/coachRun.ts`, `storage/resume.ts saveSlot`, and `todayTech.ts PLAN_KEY`. Also `earLevel resumeRound` and `piece/summary RESUME_MS`.
- **Instrument seam (301 name branches in 90 files):**
  - the most are in `Drills.tsx` (29), `encore/phrase.ts` (20), `keyIndex.ts` (17), `plan.ts` (12) and `licks.ts` (10);
  - bass pitch settings are hard-coded at `lickShared.tsx:141`, `yin.ts:51` and `bassNiche.ts:91`;
  - `INSTRUMENT_DEFS` is used by Drills.tsx only.
- **Level (5):**
  - dead code: `ranks.ts updateRanks`, `pathLadder.ts earCheckpointMet`, `offer/gate.ts areaCeiling`;
  - side ranks: `licks.ts lickStars`, `encore/phrase.ts phraseRank`.
- **Passage (5):** `licks.ts lickDrill`, `encore/phrase.ts phraseDrill`, `ImprovStudio callPhrase`, `improvPhrasing phraseToVary`, `drills/variation.ts`.

## 3. Kept by owner decision (D): not debt

- **Ear course:** question loop, SPRT round, and `earAreaLevel` (2026-11-27 / 12-06).
- **Lessons:** question loop.
- **Level test:** placement search (`levelTest/game.ts`).
- **Promotion round:** pass rule (`promotion.ts roundPasses`, 12-20).
- **Piece coach:** chunk planner (`balanced.ts`/`bps.ts`) and its frozen run step (`tempo/pieceTempo.ts`; it lives in the tempo module).
- **Games:** tiers and fixed tier tempo.
- **Metronome:** a user tool.

Each of these still has to use the ONE path for every other concern in its row.

## 4. Work list, in build order

Times are agent hours. Risk: R = a pass rule or a learner's level can change; – = display or internals only.

| # | Item | Files / what is deleted | Guard → 0 | Risk | Est |
|---|---|---|---|---|---|
| W0a | Rebase + merge "one daily planner part 2" (aae3baa) | `workout2.ts suggestWorkout`, `SHARES`, `techShareByNeed`, `earSharesByNeed`, the Settings "Classic" switch | planner (−1), `oneDailyPlanner` calls → [] | – (Classic users get the one plan) | 3 h |
| W0b | Rebase + merge the games engine (aa50b5) | GameFrame / InputSurface / Verdict; one `CHORD_SUFFIX` table instead of 5; the Styles card | takeFrame (games) | – | 3 h |
| W0c | **OWNER:** decisive promotion (ae7524) | branch built on the pre-exam `promote()`; SPECS-INDEX says "Q6 default freeze" | – | R | 0 / 4 h |
| W1 | One planner for keys, licks and phrases | `todayTechPlan`, `dueClosed`, `weekKeyFromMatrix` → `pickCells`/`pickBudget`; `srcKeysOf` → `pickSet`; `nextLickKey` + `nextKey` → `nextVisit`; `dueLicks`, `duePhrases`, `reviewKey` → select's due | planner | – (which key comes next changes) | 8 h |
| W2 | Every tempo number into `engine/tempo/` | the 57 hits, `SPIRAL_MARKS`; games `runCatcher`, `drumGames`, `rudimentRush`, `VoiceTimed ×0.9` → `tempoStep`/`slowerBpm` | tempo; `tempoRuleSweep OUT_OF_SCOPE` = Metronome only | R-light (Encore start 0.8→0.85 **OWNER**; game climb curve **OWNER**) | 12 h |
| W3 | Every clean cut-off into `VERDICT_PROFILES` | inline cut-offs → `passesScore`; `easyTake` → `isPreciseTake`; `singLine verdictOf`, `RC_CLEAN`, `READ_CLEAN_ACC` and the piece timing tolerance become named profiles **with the same numbers** | verdict; delete `verdictSweep` SCOPE (superseded) | – if numbers move unchanged; R only for the two **OWNER** items | 12 h |
| W4 | XP switch | **OWNER:** set `XP_V2_FROM`; move the inline formulas (Vocal, VoiceTimed, mySong, bingo, scoring, encore difficulty) into `xp.ts`; delete the 35 legacy calculators | xp; `oneXpSource LEGACY` → {} | XP and league only | 8 h |
| W5 | One take writer | new `engine/takes/write.ts` (or `creditOf`) called by every module; App's 49 direct writes become calls; Transcribe → `applyDrillTake` | evidence | R (Transcribe passes follow the shared rule, **OWNER**) | 16 h |
| W6 | Instrument profile (**engine half done 2026-12-24**, see below; the screens are left) | `InstrumentProfile` in `registry/index.ts`: analysis thresholds (`bassThresholds`, guitarAnalyze), capture (minHz, fft), input kind, lick / ladder flags, clef and hands. The engine branches go first; UI branches shrink alongside W7 | instrument | – | 24 h |
| W7 | Shared take frame everywhere | 22 screens onto DrillTake / TakeShell / GameFrame; voice gets a sung-input adapter of DrillTake (Vocal, VoiceTimed, SingAlong, SingInterval, SingLine); Licks "Use it"; ImprovStudio | takeFrame | – (screenshots HE + EN) | 32 h |
| W8 | Shared debrief everywhere | DrumViews, LevelTestSummary and `LevelTestResultView`, MiniLesson, MySong, SingAlong, ImprovStudio / ImprovCheck → SessionFrame | debrief | – | 8 h |
| W9 | One feedback source | Drills `hfSchedule` copy → `handsFree.tsx`; `takeLine`, `remarksFor`, `phrasingReport`, `composeTake`, `feedbackMelody` → coachPhrases / takeSpots / missWhy | feedback | – (wording) | 8 h |
| W10 | One resume store | `coachRun.ts`, `todayTech PLAN_KEY`, `resumeRound`, `RESUME_MS` → `storage/resume.ts` slots; read the old key once on load, then delete it | resume | – (a run open across the release may not resume) | 6 h |
| W11 | Level: dead code and side ranks | delete `updateRanks`, `earCheckpointMet`, `areaCeiling` and their tests; `lickStars` / `phraseRank` → the area rank (**OWNER**: stars go) | level | display | 4 h |
| W12 | Passages through the content registry | `lickDrill`, `phraseDrill`, `callPhrase`, `phraseToVary`, `variation.ts` → registry + `generate.ts` | passage | – | 12 h |

**W6, engine half (2026-12-24).** `INSTRUMENT_DEFS[...].profile` (`src/engine/registry/index.ts`, `InstrumentProfile`) answers each question once; the engine reads it through `profileOf` / `specProfile` / `courseProfile` (`owner.ts`). A row does not compile before it answers all of them.
- The guard now catches the branch in every form (a compare, a course standing in for its instrument, a list, a registry reader given a name, a named predicate, a switch, a table). Counted that way the debt was 782 places, 384 of them in the engine and 8 in storage. Both are 0 today and a test keeps them there; 381 are left, 380 of them in `ui/`.
- **A course by content (2026-12-24, second part).** What a course is made of is data, in four places: its row in `registry/index.ts` (instrument, course), its row in `courseContent.ts` (areas, families and the area each ranks on, day shares, **sub-areas with their steps**, retired area ids), its families in `drills/catalogue.ts`, its key ladder in `drills/ladders.ts`. A new family's level says its own place (`LevelDef.contentLevel`). `subAreas.ts`, `areaMap.ts`, `topLadder.ts`, the key gate, the level bar, the level test and the By topic tree read them by course. The piano's sub-areas are the rows they were (`pianoSubs.ts`); the other courses have none yet, and a sub-area id belongs to one course.
- `tests/newInstrument.test.ts` adds a melodica by those rows alone and walks it from a drill to Level 1 of its sub-areas, its area and its course. Its last test pins what still blocks a course by content only: the course card (`COURSE_DISPLAY`) and the input kind.
- The double bass and the organ are rows that are read (`modeOf`, `specProfile`); their values are the electric bass's and the piano's until their content work.
- Left for the screens: the callers that ask for sub-areas without a course get the piano's (`SUB_COURSE`): `App.tsx`, `ByKey.tsx`, `ClosedStep.tsx`, `SkillMap.tsx`, `TrackParts.tsx`, `courseProgress.ts`, `dailyPlan.ts`, `todayTech.ts`.
- Left as content decisions: Voice reads at the piano's speeds, and the weights of the reading look.
- `tests/instrumentSweep.test.ts` compares every instrument's drills, takes, tempo steps, sessions and games before and after a change to the profile.
- These names stay in the engine for the screens alone and go with the ui half: `isGuitarDrill` / `isDrumDrill` / `isBassTechDrill` (`drills/events.ts`), `isBassDrill` (`guitarAnalyze.ts`), `isGuitarCustom` (`custom.ts`), `bassPitchOpts` (`yin.ts`); in storage `isVoiceFamily` (`drillStarts.ts`).

**Total:** about 150 agent hours (≈ 19 working days at 8 h), in waves of 3 agents. The order puts what the new courses need first: W6 must land before the second course starts, W7 before voice and wind.

**Engine items** (W1, W2, W3, W5) also run the engine sweep set from CLAUDE.md.

### Owner decisions, each with the recommended default (ALL APPROVED by the owner 2026-12-22)

1. **W0c decisive promotion.**
   - Default: **close the branch, keep the exam round.** The red-team sim found the strict rule decisive for 0 % of learners. If you want it, it is rebuilt on the exam rule (4 h).
2. **W2 Encore carry-over start.**
   - Default: **use the shared 0.85** (today 0.8, so 5 % faster starts).
3. **W2 games' climb.**
   - Default: **games use `tempoStep`**.
   - The Run Catcher "top %" records are kept but marked as the old scale.
4. **W3 piece timing tolerance and the read-through clean.**
   - Default: **same numbers, moved into named profiles.** No rule change. Aligning them with drills is a later pass-rule decision.
5. **W4 XP switch date.**
   - Default: **Monday 2026-12-28 00:00 UTC.**
6. **W5 Transcribe passes.**
   - Default: **use the shared take rule** (`applyDrillTake`).
7. **W11 lick and phrase stars.**
   - Default: **replace them with the area rank.**

## 5. Unmerged branches

| Branch | Verdict |
|---|---|
| `worktree-agent-aae3baa10c749d139` (planner part 2) | Still needed → W0a. 465 behind; App.tsx and `dailyPlan.ts` have moved. |
| `worktree-agent-aa50b5138a85889b4` (games engine) | Still needed → W0b. 279 behind; nothing equivalent on redesign-v2 (`InputSurface`, `CHORD_SUFFIX`: 0 hits). |
| `worktree-agent-ae75248f04d1565a6` (decisive promotion) | Owner decision (W0c). Not mergeable as is: it is built on the pre-exam `promote()` (41aa72bb5 changed it after). |
| `worktree-agent-a305352ac13f41731` (one source table) | Merged elsewhere (`git cherry` −). Delete. |
| `skills-fix`, `fixes-k7-badge-hold` | Obsolete: re-applied 12-14 (K1–K7). Delete. |
| `worktree-agent-af8b540fe5caa26b9` (registry steps) | Obsolete: step 6 was redone differently (d28cb9811…). Delete. |
| `worktree-agent-ab52ce1eba51796bc` | Stale library WIP, not unification. Leave for the content owner. |
| `worktree-agent-a1c818c6fc62fecca` | Active level-test work. Leave. |

## 6. Definition of done

1. `tests/unifyGuard.test.ts`: every `debt` list is `{}`, and every `exempt` entry carries a reason a reviewer accepts.
2. `tempoRuleSweep OUT_OF_SCOPE` = Metronome only; `oneXpSource LEGACY` = {}; `oneDailyPlanner` calls = []; `verdictSweep` is deleted (superseded).
3. The branches in §5 are merged or deleted.
4. Every module row in §2 reads 1 or D in every column, and each D is listed in §3.
5. A new module adds no file to any debt list. The guard enforces this, which is the guard's whole point.

## 7. What a new course needs in order to plug in

Every course gets these from the one engine, with no new code: the tempo rule, the verdict, the planner, the evidence write (after W5), level and promotion, the debrief, XP (after W4), resume (after W10) and the feedback lines.

A course provides:
1. **One `INSTRUMENT_DEFS` row** with its profile (W6): input kind (MIDI / mono mic / poly mic / kit), the pitch range and capture settings, thresholds if its analysis differs, clef and hands.
2. **Content through the registry** (W12) into `generate.ts`, with its areas and sub-areas in the area map.
3. **A take input adapter for DrillTake** if its input is new (W7: voice / wind = the sung-input adapter).
4. **A `VERDICT_PROFILES` entry** only if it grades a new kind of take.

Per course:
- **Guitar / bass:** W6 (guitarAnalyze and bass thresholds into the profile). Then content only.
- **Drums:** W6; W2 (drum games); W7 and W8 (DrumViews).
- **Voice:** W7 (sung adapter), W4, W5, W2 (VoiceTimed). This is the largest gap.
- **Wind / strings (mono):** the voice adapter plus a W6 profile.
- **Ear:** kept by decision; needs only W4 and W10.

## Owner additions 2026-12-22

- W12 (passages through the content registry) also carries the exercise signature: one `sig` field written by the generator, read by every surface (docs/SPEC-EXERCISE-GLYPHS.md). No surface derives glyphs from titles; a second derivation is a unifyGuard violation.
