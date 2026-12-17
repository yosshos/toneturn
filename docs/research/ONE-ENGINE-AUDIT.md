# ONE-ENGINE AUDIT (2026-12-17, read-only, code + grep only)

Scope: every concern still implemented more than once across piano, ear, voice, guitar, bass, drums (drills, pieces, licks, reading, games, level test, workout, path). Skipped as already known: Toni post-take speech, Ear area map / promotion round / Play It Back pass, chord-quality names, timing windows (onTimeWindow.ts). Paths are under `src/`. Effort S/M/L. "Frozen" = touching it could move a pass rule or stored id (owner decision first).

Method note: evidence is from grep and reading the cited lines. Items marked (verify) were confirmed only by a grep count or a header comment, not by tracing the full flow.

## Ranked list (learner impact first, owner practises Drills + pieces first)

### 1. Score-to-verdict ("clean / almost / not") is re-derived in 6 places with different cut-offs (S-M)
- `engine/mySong.ts:430` live take verdict: clean >= 0.85, almost >= 0.60.
- `engine/takes/read.ts:210` the same My-song take as read for Progress: clean >= 0.85, almost >= 0.70.
- `engine/mySong.ts:570` stars: 2 at >= 0.85, 1 at >= 0.70.
- `engine/transcribe.ts:333` almost >= 0.70, clean only if every note ok. `engine/transcribe.ts:375` play >= 0.7.
- `engine/voiceLevelTest.ts:78-80` own `verdictOf(score, pass)`: almost = pass - 0.15 (same name as `drills/analyze.ts:131` `verdictOf`, imported in `takes/read.ts:18` under an alias).
- `engine/clicks.ts:154` `pass: accuracy >= 0.7` (rhythm reading, tempo tap); `engine/gameRating.ts:167` `correct: acc >= 0.7`; `engine/voiceDetail.ts:79` `score >= need ?? 0.7`.
- Learner sees: a My-song take scoring 0.62 is "almost" while playing and "not" in Progress / take history. "Almost" means 60, 70 or pass-15 depending on the module, so the same legend means different things.
- Shared one: `drills/analyze.ts` `VERDICT_PROFILES` + `verdictOf` (profiles `timed / piece / untimed / sight`). Add a `score` profile and route the callers through it.
- Frozen: the 0.85 / 0.7 / 0.6 numbers are pass rules. The fix pins today's per-module numbers as profile values, then the My-song 0.6 vs 0.7 mismatch needs an owner decision (pick one). Risk low-medium. Test: one table test per caller.

### 2. Hands-free loop: Drills has its own copy, Licks and Encore share another (M-L)
- Shared hook: `ui/handsFree.tsx:77` `useHandsFree`, `hfStep` (:40), `hfShown` (:70); used by `ui/LickTrainer.tsx:178,287`, `ui/encore/EncoreRun.tsx:122,203`.
- Own copy: `ui/Drills.tsx:2354-2360` (`hfPaused`, `hf`), `:2614-2630` (`hfStop`, `hfSchedule`), `:3149-3179` (run-miss, `nextTail`, `RUN_LINES`). The header of handsFree.tsx says it: "the technique screen has its own copy inside its run".
- Piece coach: its own next-task flow (`ui/Pieces.tsx`), not on the hook (verify).
- Learner sees: review time, Pause, "again / slower / faster" and the brief wait can differ between Drills and Licks; a hands-free fix lands in only one.
- Shared one: `handsFree.tsx` (the retry rule `tempoRule.retryStep` is already shared; the scheduler, pause and preview are not). Move Drills' scheduler onto the hook.
- Risk: Drills.tsx is the owner's main screen; high regression risk. Do it behind the existing e2e `?handsfree` gate. Size M-L.

### 3. Lives / 70 % take rule: 4 take games plus 9 more engines with their own lives machine (M for the 4, L for all)
- Take games still on score + lives: `engine/instGames.ts:592-595` `TAKE_LIVES=3`, `TAKE_PASS=70`, used for walkchanges, changerace, call5432, enclosure (`SHARED_TAKE_GAMES` only has playback and rootsear, :598). `takePassed` :627, `addTakeScore` :629.
- UI hard-codes the 70: `ui/Call5432.tsx:118`, `ui/EnclosureTarget.tsx:116` (`outcome.score < 70`), not `TAKE_PASS`.
- Second copy of the number: `engine/gameKeys.ts:39` falls back to `TAKE_PASS`; `engine/gameRating.ts:167` 0.7.
- Own 3-lives state machines (each with its own save shape and decrement): `beginnerRun.ts:22`, `caseRun.ts:7,49`, `flight.ts:66`, `holdNote.ts:17,166`, `mirrorGame.ts:19`, `reharmSpot.ts:208,243`, `riffEcho.ts:204`, `runCatcher.ts:19`, `rush.ts:34`, `thirdJump.ts:16`, `whichPair.ts:15`.
- Own graders for the 4 take games: `gradeWalk` (`instGames.ts:462`), `gradeChanges` (:559), `call5432.ts:107 gradeCall`, `enclosure.ts:113 gradeEnc`; none goes through `drills/analyze.ts`, which Play It Back and Roots by Ear already use (`ui/HearPlay.tsx:101`).
- Learner sees: the same clean-looking take passes in Play It Back and fails in Walk the Changes (score 69); Call 5-4-3-2 shows "69%" and a lost life, never the shared "X wrong, aim Y" line (only a `WhyLine` with a percentage).
- Shared one: the Play It Back path (`hearOutcome`, `missWhy`, `TakeShell` shared mode). Extend `SHARED_TAKE_GAMES` game by game; the choice games keep lives as game rule (frozen) but through ONE `livesRun` helper.
- Frozen: 70 %, 3 lives, takes per run are pass rules; lift the numbers, do not retune.

### 4. Two brief mechanisms; most modules have none (M)
- `ui/TaskBrief.tsx` (`BriefCard`, `useBriefGate`, `BRIEF_ARM_MS`) is used only by `Drills.tsx`, `DrillTake.tsx`, `RubatoTake.tsx`, `DrumGame.tsx`, `GrooveOff.tsx`, `RoundBrief.tsx`.
- `ui/session/SessionFrame.tsx:1-3` says its entry lead IS the brief gate; used by `Pieces.tsx`, `Vocal.tsx`, `VoiceTimed.tsx`, `ProgPuzzle.tsx` (a different mechanism, "nothing plays until Start, or a MIDI note after 2.5 s", a second timing constant).
- No gate at all (verify by play): the take games on `TakeShell`, Walk / Changes / Call / Enclosure, RiffEcho, PolyLock, BhInTime, TranscribeRace, PitchMemory, ReharmSpot.
- Learner sees: owner rule "short brief on every task-kind change" holds in Drills and not elsewhere; the MIDI-arm delay differs (`BRIEF_ARM_MS` vs 2.5 s).
- Shared one: `TaskBrief` + `taskBriefOf`, mounted by the frame. Size M. Risk low (additive).

### 5. Staff rendering and cursor: 6 VexFlow code paths, 4 cursor computations (L)
- VexFlow renderers: `ui/NoteViews.tsx:430` (`NoteStaff`), `:705` (`GrandStaff`), `:742` (`TabLine`), `:927` (`GuitarTab`), `ui/RhythmStaff.tsx:107`, `ui/ScoreView.tsx:828`; custom (non-VexFlow) `ui/KitStaff.tsx`, `ui/SungStaff.tsx`, `ui/SingLane.tsx`, `ui/StaffRunner.tsx` (via BeginnerShell).
- `engine/perfMarks.ts:1-3` already says "ONE shared staff renderer for drills, the piece coach, reading and licks", yet `NoteStaff` (lessons, drills) and `ScoreView` (pieces, 1132 lines) are two renderers with their own ties (`NoteViews.tsx:596` vs `ScoreView.tsx:1096`), clef/brace logic (`:715` vs `:978`), formatter calls (`:567` vs `:1068`).
- Cursor: `engine/playhead.ts` `glidePos` (notes), `engine/piece/scoreCursor.ts` (score), `ui/NoteViews.tsx:198 Playhead`, own in `ui/SingLane.tsx:174`, `ui/Highway.tsx`.
- Learner sees: a phrase in a drill and the same bars in the piece coach can differ in spacing, ties, cursor glide, mark placement.
- Shared one: `ScoreView` geometry + `scoreCursor` (it already has the per-notehead anchors). Size L, risk high. Do after the piano take path is stable; first step is only a parity test (same drill rendered by both).

### 6. Per-take XP formulas: 5 tables (S, owner decision on values)
- `engine/drills/events.ts:249 drillXp` clean 4 / almost 2 / else 1; `engine/licks.ts:681 lickXp` 5 / 2 / 1 (+2 by ear, :672); `engine/mySong.ts:534 takeXp` 4 / 2 / 1 or stars 1/3/5/8; `engine/encore/difficulty.ts:531 takeXp` (difficulty-based); `engine/gameTiers.ts:1277 gameXp` (cap 25, 100 a day); then `ui/App.tsx:3033 stretchXp` and `:2938 channelXp` applied on top for drills only.
- Writer funnel is already one (`storage/progress.ts:1084 applyResult`, streak via `bumpStreak`, rating events via `withEvents`); only the amount per take differs. A clean lick take pays 5, a clean drill take 4; stretch / channel multipliers apply in Drills and not Licks (`ui/LickTrainer.tsx:248` calls `onTake` with `lickXp` directly) (verify the multiplier path in `App.tsx onTake`).
- Shared one: `drillXp` + `stretchXp` through one `takeXp(verdict, kind)`. Frozen? Rewards are not pass rules but the owner tuned them; ask before changing numbers.

### 7. Key choice / rotation: 4 mechanisms, games and Ear have none (M)
- Shared: `engine/practice/keySets.ts`, `keyRound.ts`, `tunes/fresh.ts`, `piece/chartKeys.ts`, drills `keyCoach`.
- Own: `engine/licks.ts:742 reviewKey` (day-hash, avoids only the last key); random roots with no balance: `rush.ts:228,263,381`, `reharmSpot.ts:174`, `holdNote.ts:48`, `instGames.ts:667`, `progGrid.ts:638`, `bingo.ts:225`, `bhInTime.ts:123`, `basics.ts:39`; Ear topics (see EAR-UNIFY-AUDIT item 8).
- Learner sees: a 6-take game can hand the same root three times; licks never learn which key is weak; the key grid (Progress) does not see games.
- Shared one: `keySets` + `freshKeys`-style "least used first" picker behind one `pickRoot(seed, history, set)`. Do NOT apply to promotion rounds (frozen draw). Size M.

### 8. Level-test runners: shared state machine, three UIs and two verdict functions (M)
- Shared state machine: `engine/drills/levelTest.ts:807-841` (`startState`, `recordTake`, `advance`), reused by `engine/voiceLevelTest.ts:83`.
- Own runner UIs: playing test inside `ui/Drills.tsx:4648-4850`; `ui/VoiceLevelTest.tsx` (328 lines, own `warmMic`, own note/verdict at :222); Ear "Find my level" = `engine/placement.ts` (719 lines) via the lesson player (`ui/App.tsx:5586`); `engine/encore/placement.ts` for phrases.
- Placement tables are one mechanism (`levelPlacement.ts` merges 8 data files); not a duplicate.
- Learner sees: the voice test's "almost" is pass - 15 points, the playing test's comes from the profile; different summary screens (`LevelTestSummary.tsx`).
- Fix: one `LevelTestRunner` component taking a strand source; voice verdict moves to item 1. Size M, risk medium (frozen test rules; keep numbers).

### 9. Games with their own end screen and run frame (M)
- 30 games end on `ui/session/GameDebrief.tsx`. These render their own "over" screen: `ui/RiffEcho.tsx:391`, `ui/ReharmSpot.tsx:219`, `ui/PolyLock.tsx:319`, `ui/BhInTime.tsx:356`, `ui/TranscribeRace.tsx:285`; PitchMemory, SingAlong, Elevator, BorderControl, WhichBrother, StrumChanges, RootCatcher end elsewhere (verify; may sit in the Games wrapper).
- Learner sees: results layout, XP line, "again" and legend differ; the unified-debrief rule (owner 12-11) is not met for these.
- Shared one: `GameDebrief`. Size S per game. Risk low.

### 10. Note-mark vocabularies: 6 types for the same right/wrong/missed idea (M)
- `engine/noteMarks.ts:9 NoteMark` (ok, early, late, wrong, missed, extra); `engine/memory.ts:175 NoteStatus` (ok, wrong, missed); `engine/beginnerRun.ts:93 BMark` (hit, wrong, miss); `engine/instGames.ts` marks ('hit'...); `engine/compCaller.ts:175` (ok, chord, miss); `engine/lesson.ts:332 PlaceMark`; `ui/RhythmCircle.tsx:9 SlotMark`.
- The drawing is one (`ui/markLayer.ts`, `vfMarks.tsx`, `FeedbackMark.tsx`), so the learner sees the same shapes, but each game maps its own words to them, so "late but right" is early/late in drills and plain "ok" in several games.
- Fix: map every vocabulary to `NoteMark` at the grader's edge. Size M, risk low.

### 11. Bidi, plural and isolate helpers: 5 isolate components, hand-rolled plurals (S)
- Isolate components: `ui/BidiText.tsx:8`, `ui/Recordings.tsx:79 Bidi`, `ui/Iso.tsx:6 Iso`, `ui/session/Lead.tsx:12 Iso` (same name, different props), `ui/ChartTake.tsx:105 Bdi`; plus 496 hand-written `<bdi>` in 145 files.
- Plural: `engine/plural.ts` `countNoun` / `oneCount` is the shared one (76 importers), but hand-rolled `n === 1 ? 'exercise' : 'exercises'` remain: `ui/Drills.tsx:1492, 3858`, `ui/ClassicalLibrary.tsx:251`, `ui/AreaProgress.tsx:93,214`, `ui/ErrorsAdmin.tsx:119`; content strings in `engine/drills/bass.ts` (54), `generate.ts` (49).
- Learner sees: "1 takes", "no isolate may hold a list" violations are only catchable per helper.
- Fix: one `Iso`/`BidiText` and a sweep test banning `=== 1 ?` with plural nouns (principle sweep test). Size S.

### 12. Content entry: no registry, 30 catalog files (L)
- `docs/SPEC-CONTENT-REGISTRY.md` exists; no `ContentItem` / content registry in code (grep empty). Only a course registry (`engine/registry/index.ts`) exists.
- Separate catalogs in `content/`: `classicalLibrary.ts`, `guitarLibrary.ts`, `voiceSongs.ts`, `songbook.ts`, `heads.ts`, `folkHeads.ts`, `standards/`, `library/`, `minilessons.ts`, `mini/`, `units.ts`, `theoryConcepts.ts`, `glossary.ts`, `openers.ts`; topics in `engine/topics*.ts` (60+ files, each with its own chord / key / root tables, see EAR-UNIFY-AUDIT 1, 2).
- Area tables: `areaMap.ts` is the source and `snapshot.ts:194`, `ui/drillAreas.ts:31`, `testPlacement.ts:52` read it; `engine/drills/ladderAreas.ts:103` is a second family-to-area table, used only by the simulator (`measure/sim/realCatalogue.ts:16`) and `topLadder.ts`, so it can drift from `areaMap` silently.
- Fix: a conformance test (every family and kind in `ladderAreas` appears in `areaMap`) now (S); the full registry later (L).

## Smaller duplicates (not in the top 12)
- Second `getUserMedia` stream: `ui/TeachPhrase.tsx:208` (no iOS guard; memory notes iOS mutes the first stream), `ui/Charts.tsx:338` (has the guard), `ui/VoiceLevelTest.tsx:112` (warm-up only, stops tracks). Shared: `speech/mic.ts openCapture`, `speech/captureTap.ts`, `storage/sessionRec.ts`. Input listeners otherwise single-sourced (`speech/midi.ts`, `speech/mic.ts`). Not a laptop/ES920 issue. S.
- `Hand` type defined 4 times (`drills/types.ts:4`, `fingering/types.ts:4`, `fingering/copy.ts:11`, `drills/axisGrade.ts:86`) plus `PassHand`/`OneHand` (`practice/passHand.ts`) and `'R-then-RL'` in `encore/phrase.ts:250`. Values agree; S.
- Timing windows outside `onTimeWindow`: `compCaller.ts:168 COMP_WIN 0.2`, `analysis/grooveTrainer.ts:12` and `grooveTier.ts:143` window 0.4, `instGames.ts:546 STRUM_WINDOW_MS 130`, `clicks.ts gradeReading/gradeTempo`, `memory.ts:390 gradeRhythm` tolerance, `polyLock.ts:83`, `bhInTime.ts:239`, `euclid.ts:157`, `darkSide.ts:181`. Extends the known timing-window item. M, numbers frozen.
- Tempo choice: drills own it (`drills/achievement.ts:139 startBpm`, `stages.ts:236 comfortStart`, `tempoRule.ts:772 tempoStep`); pieces share `tempoRule` pieces (`missBpm`, `musicalFloor`) but pick the timed start themselves (`piece/stages.ts:367 freeStartBpm`, FREE_START 0.87, `:232 seedRepeatTempo`); stretch/runRung/games have their own (`stretch.ts:87 stretchTempo` x1.06, `runRung.ts` rungs 0.6/0.8/1). The owner's "tempo step inputs" rule says every jump depends on base tempo plus measured error, so the piece start rule is the one to compare first. M, frozen.
- Miss lines: mostly one (`diagnose/missWhy.ts:46`, `roundMiss.ts`, `drills/coach.ts:1203 missLine` is a thin wrapper). Remaining answer-explanation builders per game: `darkWhy`, `euclidWhy`, `holdWhy`, `mirrorWhy`, `jumpWhy`, `tzWhy`, `wpWhy`, `gridWhy`, `cwWhy`, `brotherWhy` (10 files; content-specific text, shared shell `ui/NewGameBits.tsx:27 WhyLine`). Piece-only: `ui/Pieces.tsx:419 fullMissLine`, `engine/piece/take.ts:30 flexWhy`, `piece/waitTake.ts:60 waitMissLine`, `sungRule.ts:67 earSeqMiss` (these are measured-vs-target lines; check they follow never-bare-not-yet). S.
- Take storage: six stores, one read model (`engine/takes/read.ts`, `storage/takeStores.ts`); writes are separate (`takeTraces`, `analysis`, `drillSync`, `pieceSync`, `gameKeys`, `mySongs`, `recordings`). Read side is already unified; leave until a bug appears. L, low.

## Checked and fine (single path)
- Count-in: `engine/drills/timeline.ts:366 countInBeats` is used by 30 files (rhythm, voice, riff, poly, memory, bh) via thin wrappers.
- XP / streak / session writer: one funnel `storage/progress.ts applyResult` (`applyGameRun`, `applyPuzzleSolve`, `testXpRow` all call it).
- Piece verdict uses `VERDICT_PROFILES.piece` (`piece/coach.ts:304`), `HearPlay` uses `missWhy`.
- Ear take checks, hand/pass records (`practice/passHand.ts`), level bar readers (`ui/LevelBar.tsx`) are single-sourced.
