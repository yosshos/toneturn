# Zoom-out audit C: practice, exercise and game surfaces vs the new specs (2026-11-30)

Scope: the practice, exercise and game screens in src/ui (games, Arcade, Workout, Drills, lessons, voice, licks, My song, pieces, repertoire, improvisation, Exams, Perform, PracticeKeys, tools, onboarding and course start, openers, recordings), plus the engine paths they call when they write a result. I checked them against PM v10.1, BADGES v13.2 (A-PM-3), TV v31.1 §4.2, DA v15, LEVEL-TEST v2.1, PLACEMENT v3.2 and DIAGNOSTIC-FEEDBACK v12.4. Code is at HEAD of `redesign-v2`. No code or spec was edited.

## 1. Verdict

The new specs cover the **row layer** well. Every `LessonResult` writer in this slice has a TV §4.2 result kind. The level tests are closed off in detail. The copy inventory (PM Appendix S, §6.17, §8) names nearly every Level, Stage, Round, pp–ff and XP-Level string in these files.

The **rating-event layer** has no such owner. Many screens write `ratingEvents` directly, with no row, no channel and no `test` flag: the games through `recordGame2` and `recordGameRounds`, the cadence builder, True or False, the Perform screen, the chart player's improvisation, the licks' "used" events and My song's transcription. Those events still reach `subEvidence`, the Elo frontier and therefore Path ✓, along with snapshots and the monthly challenge. PM's leak fixes (§3A.1, G8) cover drill takes only.

The Path ladder has a second hole. PM §5.1 defines `secured`, the condition for closing a step, only for topic and vocal steps. Lick, transcription, game, bonus, repertoire and checkpoint steps have no closing rule. DA §3.6 meanwhile gives game steps a status from the game's tier.

Some activities appear in no new spec at all: Perform, the cadence builder, custom drills, Sing-along, Recordings and the progression puzzle's write path. Older specs still in force contradict the new ones on three things: the self-report start (COACH-2, KEY-SESSION-2), the in-practice placement probe, and Momentum's "Progress" half (PRACTICE-SESSION).

Two layers are therefore likely in **measurement** (Path ✓ and status), not in copy. The planned guards would not catch most of it.

## 2. Coverage table

Key to the last column: **C** = covered, **P** = partly covered, **U** = no new spec mentions it.

| # | Activity (screen) | Writes today (file:line) | New specs: TV §4.2 kind / A-PM-3 | Copy and feedback | Measures | Status |
|---|---|---|---|---|---|---|
| 1 | Ear lesson, topic and path step (Lesson, MiniLesson) | row via `recordCompletion` (Lesson.tsx:228); rating events from `items`; XP; a 5-answer `markPracticeDay` (App.tsx:4283) | `ear`; A-PM-3 n/a (except 4b for placement); PM §3.2 cold trials | `RatingCard` (Lesson.tsx:233) deleted by PM §6.8; DF "concept confusions" P1 | cold first-5 trials count (PM §3.2) | C |
| 2 | Find my level (Ear `placement`) | Lesson row, seeds and unlocks | `test` (TV step 0/0b/5; A-PM-3 4b) | PM §6.15–6.16 | never a cold trial (PM §3A.8, G8) | C |
| 3 | Mock exam (Exams → `openMock`, App.tsx:1439) | lesson id `topic` with `exam: true` (Exams.tsx:27) | `ear` by id | Exams.tsx has no level words | **unspecified** whether mock answers are readiness trials, and the "exam prep" mode has no PM home | P |
| 4 | Drills, key session, coach (Drills, DrillTake, PracticeKeys) | `App.take()` → `recordDrill` (App.tsx:2199–2222): ItemState, passLog, events, stretch XP, `takeCounts`, band ms; bonuses (App.tsx:2225–2265); `techResult` row `tech-*` (App.tsx:2269–2276) | `technique`; A-PM-3 1–4 for test takes; SM `axisRanks`; DA "fed" | inventoried (PM S.1: Drills.tsx 211, 225, 1432, 2593, 3224 …; PracticeKeys 145, 211, 333, 406, 433); DF piano and rhythm cases | warm passLog feeds Stage A by design; the **coach probe** is unspecified (gap M4) | P |
| 5 | Instrument level test (TechLevelTest) | HEAD: `techResult('technique-test')` with a `tech-*` id (App.tsx:5078) | `test`, `onTestEnd` (TV step 5, A-PM-3) | PM §6.15 | fully specified (not built) | C |
| 6 | Custom drills (DrillCreator) | family `custom` (engine/drills/types.ts:107) through `App.take()`: stretch XP, records, Momentum | **unspecified** (no SM family → axis row) | — | XP and Momentum with no area; DA "fed" undefined | U |
| 7 | Vocal and timed voice (Vocal, VoiceTimed, VoiceMySong) | `recordVocal` (Vocal.tsx:1162, VoiceTimed.tsx:199): `vocal*` row, `vocal.passed`, takes | `technique`; PM §3A.1 voice `ch`; SM Stage A voice pass | inventoried (voiceCourseText) | covered | C |
| 8 | Voice level test (VoiceLevelTest) | no row today | **conflict:** TV §4.2 says "writes no row" (SPEC-TEACHER-VIEW.md:1130); BADGES D8 and step 5 agree; LEVEL-TEST §7 and PM §3A.8 (SPEC-PROGRESS-MODEL.md:865) say one `test` row; A-LT-TV-1 and A-LT-B-1 are not applied | PM §6.15 (VoiceLevelTest.tsx:26–27) | — | P |
| 9 | Licks library (LickTrainer) | `take()`; "used" events through `recordRatingEvents` (App.tsx:4803); licks row via `leaveMeasured`; **0–5 lick stars** (licks.ts:601–610, LickTrainer.tsx:104); Path stars `min(3, …)` (LickTrainer.tsx:499) | `technique` (`licks`); SM §4.6 "never rank"; SM §7 Repertoire | LickTrainer.tsx:74 inventoried; the 5-star scale is not | Path lick step has **no `secured` rule** (gap H2); "used" events are un-channelled (H1) | P |
| 10 | Encore / "Mine" | `techResult('encore')` (App.tsx:4776, :4833) | `technique` by `tech-*` session | inventoried (encore/Challenge.tsx) | SM §4.6 form only, §7 Repertoire | C |
| 11 | Transcribe coach | `take()`, `onPhrase` (App.tsx:4839ff.) | `technique` (`transcribe`) | TranscribeCoach.tsx:28 inventoried | Path step **has no `secured` rule** | P |
| 12 | Improvise studio (ImprovStudio: rotation, phrasing, vary, trade, harris) | **one row per take** `improv-<kind>` with XP by channel and an `improv` event (App.tsx:4886–4893; rotationSheet.ts:283–289); lick events (App.tsx:4897) | `improv`; TV rewrites the id to `improv:<course>:…` | inventoried (ImprovStudio.tsx:59, 68, 71, 75–80, 477, 713, 716) | **SM §4.6 maps none of the 5 take kinds** to rank, form or `improvLog`; only the chart player's `onImprov` is specified | P |
| 13 | Chart player improvisation and ImprovLevelPage | `improv:chart` event (App.tsx:4975), `improvBest`, `repResult` from repertoire | SM §4.6 `improvLog` at `onImprov` | ImprovLevelPage.tsx:57 inventoried | specified (SM phase 4) | C |
| 14 | Chart comping | `chart-comp` row (App.tsx:4949–4952) | `repertoire`, `comp-<course>-…` (TV v28); PM P13 → Theory | — | covered | C |
| 15 | Repertoire and songbook | `repResult` rows (App.tsx:2371, 2592, 4967); `technique-songs` (App.tsx:5146) | `repertoire` / `technique` | inventoried (repertoire.ts:454) | SM §7 | C |
| 16 | Piece coach (Pieces) | `piece-*` / `log:piece` row, XP from clean reps (App.tsx:4698–4703) | `repertoire` (piece) | DF "Pieces" P2 | SM §7 source; BADGES | C |
| 17 | My song (MySong) | `my-song-<course>` row with items: `timing`, `instrument` and **`dictation` events tagged `sequences`** (mySong.ts:545–580) | `repertoire` | no DF row | **not a Repertoire source in SM §7** (SPEC-SKILL-MAP.md:724); its by-ear events are a PM P12 leak (H1) | P |
| 18 | Perform (improv, inner clock, MIDI reading, guitar from tab) | **raw events only**: `improv`, `sight`, `sight`, `tempo` (Perform.tsx:230, :354, :530, :637); no row, XP, ledger kind or channel; device-local (sync.ts:39–50) | **unspecified** | — | feeds Elo and Path ✓ through Ear skills (`tempo`), with no XP, league, teacher or workout | **U** |
| 19 | Workout run | off-app block → `wk-<id>` `log:other` row (App.tsx:4663–4669); SessionEnd | `self` (TV kind table) | DA §10 strings | DA covers **allocated** plans only | P |
| 20 | Workout editor and templates (`four-slot`, `mistakes`, saved defaults) | settings `workoutToday` / `workoutTemplates` (App.tsx:4594–4625); `listen-` off-app block (workout2.ts:899–905) | DA: "`shapeCore` unchanged for templates and focus sessions" (SPEC-DAILY-ALLOCATION.md:188) | Workout.tsx:64, 147 inventoried | template runs still follow SPEC-WORKOUT; their plan record and ledger credit are unspecified | P |
| 21 | Arcade games (`recordGame2`: Rush, Flight, Highway, Euclid, Mirror, Groove, GrooveOff, the key games …) | bests, counts, **`gameEvents` → ratingEvents, statsDays, snapshots** (progress.ts:1191–1226; gameRating.ts:1–5 says "the path (✓ evidence…)"); `gameKeys` item states (progress.ts:1216); tiered → `game-*` row, XP ≤ 100 a day (progress.ts:919–950) | `games`; BADGES P05 and game badges; PM §3.2 "games never count" (readiness only); DA rule 8 game host | Stage and Round inventoried (PM §6.17) | **Path ✓ and Ear frontier from games are not addressed** (H1); Path game steps have no PM status rule (H2); DA feeds an Ear axis from games (H4) | P |
| 22 | Memory games (Games.tsx) | `recordGameBest`, `recordGameRounds` `g:` events (Games.tsx:351–353; progress.ts:996–1036) | `games` when tiered; streak `g:` days (TV) | Games.tsx:47–48 inventoried | as 21 | P |
| 23 | True or False, Daily, Ghost (TrueFalse, Tournament) | `recordTrueFalse` events (TrueFalse.tsx:283); `recordDaily`, `recordGhost`; `recordTierRun` rows (Tournament.tsx:109–112, :355–357) | `games` rows; `daily` streak days | inventoried (Tournament.tsx:128–131) | events as 21 | P |
| 24 | Progression puzzle (ProgPuzzle) | **only** `markPracticeDay` (App.tsx:4758–4759); no row, no XP | TV's `weekly-puzzle` id is a different writer; this one is unspecified | — | a device-only streak day; no XP, league, teacher or path | U |
| 25 | Chord and cadence builder (tool) | `recordGame2('cadence-builder')` (App.tsx:4981–4983: "counts like a game (ratings, XP, path evidence)") | **unspecified** (no spec mentions it) | — | a tool writing path evidence | U |
| 26 | Duel and online | `recordGame2('duel')` (App.tsx:5472) | `games` | — | as 21 | P |
| 27 | Metronome, Tuner, Drone, Slow-down, Chord finder | settings only (App.tsx:4979–4985) | clock kind `tool`, excluded from minutes (TV) | Mixer.tsx:13 inventoried | none, by design | C |
| 28 | Sing-along | nothing (SingAlong.tsx has no store call) | **unspecified** | — | no minutes, no streak | U |
| 29 | Recordings, TakeReview | nothing | **unspecified** (PM mentions TakeReview once, for copy only) | — | a review tool; fine if declared one | U |
| 30 | Onboarding, Intake | settings: intake, track, `dailyMinutes` (Intake.tsx:320, a TV dated setter) | PLACEMENT priors; TV `setDated` | Onboarding.tsx:34–73 inventoried | covered | C |
| 31 | Course start (self-report, taste, real music) | `courseStart` state, taste and "real" results (App.tsx:4290–4300) | LT §3.1 self-report | CourseStart.tsx 42, 437, 604–628 inventoried | **self-report mapping conflicts** (M3) | P |
| 32 | Catch-up and resume cards (CatchUp) | UI only | PLACEMENT (catch-up placement) | progress bar ("x/y") | — | C |
| 33 | Opener, TaskBrief | nothing (brief gate) | DA §7 "hands-free" names TaskBrief | — | — | C |
| 34 | Game result and celebration (GameResult, GameCele, GameBoard) | display only | PM §6.17 (GameBoard.tsx:21, :25 → Stage) | no emoji in the slice; ✓ ✗ and music glyphs only | — | C |
| 35 | Arcade hub | `LevelRing` and `PlayerStrip` XP Level (Arcade.tsx:132–170); lesson mini-stars 0–3 (Arcade.tsx:527–547) | PM §4 deletes the XP Level | PM §4 | — | C |

**No new spec mentions these activities at all:** Perform (all four tabs), the chord and cadence builder as a result writer, custom drills (DrillCreator), Sing-along, Recordings (write side) and the progression puzzle's write path. Specified only as copy or words, never for their data: TakeReview, ImprovStudio's five take kinds (outside the id rewrite), the lick 0–5 stars, the coach and key-session probe, and the mock exam.

Emoji and one screen: I scanned the slice for pictographic emoji and found none, only ✓ ✗ ★ and music glyphs. ★ appears in Games.tsx:682 (a winner crown) and Arcade.tsx:545. I did not re-verify the "one screen, no scroll" rule at 320 × 720 in this audit.

## 3. Gaps, ranked

### High

**H1. Rating events from outside the drills feed Path ✓ and the Ear frontier unfiltered.**
- `subEvidence` and `checkStep` (path.ts:987, :1077–1110) ✓ a topic step from the Elo frontier plus sub-evidence over every event.
- `practiceEvents()` (A-PM-3 step 8) removes only `set` and `test`.
- These writers add events with no `ch` and no `test`:
  - `gameEvents` (gameRating.ts:143–175), whose header says they feed "the path (✓ evidence, the frontier)";
  - `recordGameRounds` (progress.ts:1004–1020);
  - `recordTrueFalse` (progress.ts:1295);
  - Perform (Perform.tsx:230–637);
  - the chart player (App.tsx:4975);
  - licks "used" (App.tsx:4803, :4897);
  - My song's `dictation` / `sequences` events at w 0.6 (mySong.ts:580), which pass the `t.w >= 0.5` filter PM cites at path.ts:986.
- PM §3.2 (SPEC-PROGRESS-MODEL.md:546) excludes games only from readiness, and §3A.1 and G8-a/b/h address drill families and drill channels only. So a game, an inner-clock run or a replayed own song can still ✓ an Ear step, and maybe close it (`secured` counts "answers on the step's topic" with no source rule, PM §5.1).
- This breaks "only measured, cold evidence" and P12 (by-ear playback counts only on fresh material).

**H2. Path steps with no status rule.**
- PM §5.1 defines `secured` only for topic and vocal steps (SPEC-PROGRESS-MODEL.md:908–910).
- Lick (`licks:*`), transcription, game, bonus, repertoire and checkpoint steps have none. `stepLadder` therefore leaves them at "near" (3★) until the area level reaches the step's tier.
- DA §3.6 (SPEC-DAILY-ALLOCATION.md:373) says game steps take their status from the game's tier rule. That is a second rule PM never adopts, and it contradicts "games are never level evidence".

**H3. Perform is outside every spec.**
- Four practice tools write only device-local rating events: no row, XP, league, minutes kind, channel, teacher view or workout feed.
- Yet they move Elo and (through `tempo` / `sight`) Path evidence.
- That fails "everything connects" in both directions.

**H4. DA feeds Ear and Voice axes from games that PM says never count.**
- DA rule 8 (SPEC-DAILY-ALLOCATION.md:438) lets a `game` block host an Ear or Voice segment from 30 minutes.
- "Measured take" includes "a game result" (:257), and an Ear axis is fed at 6 graded answers (§11.1).
- So the ledger can call an axis served on game days while readiness (PM §3.2) receives nothing, and the dose controller stops pushing that axis.

### Medium

**M1. Improvisation has two measurement paths.**
- ImprovStudio writes one `improv-<kind>` row per take (App.tsx:4886–4893).
- SM §4.6 (SPEC-SKILL-MAP.md:520–535) specifies rank, form and `improvLog` only for drill families and the chart player (`onImprov`).
- Rotation (RBI), Harris, phrasing, vary and trade takes have no rank, form or `improvLog` mapping. Trade is "form only" by name (:527).

**M2. A third star scale.**
- Lick stars run 0–5 (licks.ts:601–610: 5 = all 12 keys, 4 = 6 keys), shown by `Stars of=5` (LickTrainer.tsx:104).
- That is the retired PATH-ROLE §8 semantics, while PM retires stars 4–5 on the Path (§5.1, A-EI-2).
- It also overlaps the pending technique-star decision.

**M3. The self-report start contradicts itself.**
- LT §3.1 (SPEC-LEVEL-TEST.md:112–113, Q1 :713): only "well" moves the start, to T2.
- SPEC-COACH-2 §3.1 and SPEC-KEY-SESSION-2 §4.1: new → T0, "a bit" → T2, "well" → T4.
- The code (Drills.tsx:62) treats "some" or "a lot" as past the basics.

**M4. A second placement mechanism.**
- The coach probe (coach.ts:90–93, `PROBE_TAKES` 4, :150) and the key-session probe (KEY-SESSION-2 §4.2) mark stages A-1 to A-3 passed from one clean take.
- The UI announces it as a "short level check" (Drills.tsx:2593).
- LT and PM never name it. Its takes are ordinary practice takes, so the "warm, single take" passes go straight into the ladder.

**M5. The voice-test row: the canonical text disagrees.**
- TV §4.2 step 5 (SPEC-TEACHER-VIEW.md:1130) and BADGES D8 / A-PM-3 step 5 say "no row".
- LT §7 and PM §3A.8 say one `test` row.
- A builder following TV, the declared canonical home, writes nothing and loses D18's 20 XP.

**M6. My song is not a Repertoire source** (SM §7, SPEC-SKILL-MAP.md:724). Its by-ear phrase events also follow SPEC-MY-SONG (:5, :73), which says dictation ratings come from the learner's own songs. That conflicts with PM P12.

**M7. Momentum's "Progress" half counts warm gains.**
- SPEC-PRACTICE-SESSION §11.4 (:292, :304) counts tempo records, cells closed, keys filled, "rating gained" and "a rank promotion +100". The code pays these in `afterTake` (App.tsx:2225–2265).
- PM §4 changes the code (no `WeekGains.rating`, `levelUpBonus`) but not this spec.
- The word "Progress" on an effort ring next to the Level is the two-language risk the owner fears.

**M8. Templates and edited workouts stay on the old shaper** (DA :188). SPEC-WORKOUT §3 (:41–43: a game at the end, areas by goal × rank) and SPEC-DAILY-WORKOUT §4 still govern those runs, and nothing says whether they write a plan record or ledger credit.

**M9. Custom drills.** Family `custom` maps to no axis, yet it earns stretch XP, tempo-record bonuses and Momentum. It is unspecified for DA "fed" and the skill map.

**M10. The cadence builder is a tool that writes game evidence** (App.tsx:4981–4983). With no tier it writes events and bests but no row, so it gives no XP, league or teacher credit while still feeding the Path.

**M11. Mock exams.** It is unspecified whether `exam: true` lessons are cold trials (PM §3.2) or excluded like the level test.

**M12. Diagnostic feedback has no case rows for:**
- improvisation over changes (ImprovStudio rule cards, chart improvisation);
- My song playback;
- Perform;
- chart comping beyond the "comping pattern" row.

  Games are P3 only (SPEC-DIAGNOSTIC-FEEDBACK.md:281).

### Low

- **L1. Progression puzzle:** a local streak mark only (App.tsx:4759). No XP, league or teacher credit, so it does not connect.
- **L2. Sing-along, Recordings, TakeReview** write nothing and are not declared as tools in TV's `tool` list.
- **L3. Key-relative games write into the hand map.** They write `k-game-*` item states (gameKeys.ts:1–5, :10), which the hand map and Insights read (profile.ts:41, Insights.tsx:73, :78). PM §6.18 keeps the hand map without saying whether game cells count.
- **L4. Local events diverge across devices.** Game and other local events are kept device-only through a rebuild (sync.ts:39–50), so Path ✓ from them differs between devices.
- **L5. Arcade XP Level** (Arcade.tsx:132–170) is covered by PM §4. Listed only to confirm it.

## 4. Recommended fixes (each with its home spec)

| Gap | Fix | Spec |
|---|---|---|
| H1 | Add a **source rule** to `practiceEvents` or `subEvidence`: Path ✓, `secured` and the Ear frontier read only lesson / topic / path-step answers and channelled drill events (`ear-fresh` / `page-sight` per §3A.2). Events from games, Perform, the chart player, licks "used" and My song stay in Elo only. Extend G8-b/h to "any event without `ch` from a non-lesson source changes no Path ✓ and no Ear frontier", with fixtures for `g:`, `read:`, `clock:`, `improv:chart`, `g:mysong:` | PM §3A.1, §5.1, §9.8 (G8) |
| H2 | Define `secured` (or a closing rule) for every Path step kind: lick, transcribe, game, bonus, rep and check. Decide whether a game step can close (recommended: a game step is ✓ = introduced only, never closed, and counts for the seal as done once played at its tier). Then strike or align DA §3.6's game-step sentence | PM §5.1 / §5.3; DA §3.6 |
| H3 | Either fold Perform's four tabs into existing writers (inner clock → Time-cell takes; MIDI reading → `page-sight` drill takes; improvisation → `improvLog`), or retire the screen. Until then, give it a TV kind and a ledger kind | TV §4.2 (kind table); SM §4.6, §5.1 |
| H4 | Make DA rule 8 game hosting count for **balance only**, with an explicit statement that it never serves readiness, or require ≥ 1 non-game Ear line on any axis-day hosted by a game | DA §4.2 rule 8, §11.1 |
| M1 | Map ImprovStudio's kinds: `harris` and rule-checked `rotation` → rule-checked line exercises (rank) when the rule checks run; `phrasing`, `vary` and `trade` → form only. Write `improvLog` entries from `onTake` too | SM §4.6 |
| M2 | Replace lick stars with the PM item status (new · learning · near · closed + keys12), or cap at 3 plus a keys-12 mark | PM §5.1 / §8.2 |
| M3, M4 | Amend COACH-2 §3.1–3.2 and KEY-SESSION-2 §4.1–4.2 to point to LT §3.1. Classify the probe as either practice (its passes need the normal Stage A count) or a test (flag its takes `test`) | LEVEL-TEST §3; amendment blocks in COACH-2 and KEY-SESSION-2 |
| M5 | Apply A-LT-TV-1 to TV §4.2 step 5 and A-LT-B-1 to BADGES D8 / step 5 now, so the canonical text matches | TV §4.2; BADGES §10 |
| M6 | Add My song to the SM §7 sources. Its by-ear events follow §3A.2 (fresh only; a repeat phrase is `ear-known`) | SM §7; PM §3A.2 |
| M7 | Rename Momentum's halves to effort words (e.g. "Showing up" / "Work done") and drop "rating gained" and "rank promotion" from PS §11.4. PM §4 already removes them in code | PM §4 (amend PS) |
| M8 | State what a template or edited workout writes (no plan record, picks rule §9.5) and retire SPEC-WORKOUT §3 / §9.2 for every plan kind | DA §9.5 |
| M9, M10 | Custom drills: an "own drills" bucket that pays effort only and feeds no axis. Cadence builder: either a `games` row with its own tier, or tool-only with no events | SM §3; TV §4.2 |
| M11 | Mock exam answers: decide trial or not, and say so | PM §3.2 |
| M12 | Add case rows for improvisation over changes, My song and chart comping | DIAGNOSTIC-FEEDBACK §4 |
| L1–L3 | Puzzle: write its `weekly-puzzle` row. List Sing-along, Recordings and TakeReview as `tool`. State that game key cells are effort only in the hand map | TV §4.2; PM §6.18 |

**Older specs to retire or amend** (none of them is named as superseded by the new specs, except PATH-ROLE through PM's A-PR):

| Spec and section | What it says that contradicts the new specs |
|---|---|
| SPEC-PATH-ROLE §2, §4, §8 (:24, :52–54, :83–104) | "checkpoint raises the rank", 4★ / 5★ "mastered", gold ring, silver refresh. PM A-PR amends this (SPEC-PROGRESS-MODEL.md:1836), but the file is not marked |
| SPEC-PATH §5.1, §6 (:41, :53–54, :84) | the frontier = rating per skill; ✓ decided from ratings and speed. Conflicts with PM §5.0 (content-tier placement) and §2.6 |
| SPEC-PRACTICE-SESSION §11.1 (:234), §11.4 (:292, :304), §11.5 (:316) | rating and rank as "Level"; +100 for a rank promotion; weak area "from the area ratings" |
| SPEC-TODAY (:31) | the player strip as "XP level" |
| SPEC-COACH-2 §3.1–3.2; SPEC-KEY-SESSION-2 §4.1–4.2 | the self-report mapping and the probe (M3, M4) |
| SPEC-EAR-AND-READING §4, §5 | two axes "computed by channel" plus two extra level-test checks (now SM §5.3 and LT); the weak channel earns more XP on every take (PM E0: novel takes only) |
| SPEC-MY-SONG (:5, :73) | dictation ratings from the learner's own songs (PM P12) |
| SPEC-WORKOUT §3, §9.2; SPEC-DAILY-WORKOUT §4 | game block at the end, shares by goal × rank, "one unit a day". DA supersedes these only for allocated plans |
| SPEC-TECHNIQUE K3 (:147) | pp–ff is fine as Touch. Mark it Touch-only so G4 has a source |

**Would the planned guards catch the leftovers?** None of PM G1–G9, BADGES B12–B14 (G-EV, G-RES) or the TV `tv-*` tests exist yet. tests/ holds only `diagGuards.test.ts` from this family. As specified:

- `tv-result-writers-listed` scans `applyResult(` callers only. It would **miss** every raw-event writer: `recordRatingEvents`, `recordGameRounds`, `recordTrueFalse`, the `gameEvents` inside `recordGame2`, and `markPracticeDay` (H1, H3, L1).
- G-EV guards raw **reads** of `ratingEvents`, not who writes them. `practiceEvents` keeps game events, so H1 passes.
- G8-b/h test drill families and channels only, so H1 passes.
- G5 has no rule for Path steps without `secured`, so H2 passes.
- G2, G3 and G7 would catch the copy leftovers already inventoried, but not the lick ★ scale (M2) or Momentum's "Progress" (M7).
- No guard compares DA's "fed" with PM readiness (H4), and none checks the older specs.

## 5. Product questions for the owner

1. **Should games ever tick a Path step?** I recommend no. A game shows a step as "introduced" at most, never closed, and a game never counts toward the Ear level. Games keep XP, streak, league and badges.
2. **Perform screen: fold it in or retire it?** I recommend folding the inner clock into Time takes, MIDI reading into sight-reading drills and the improvisation tab into Improvise, then removing the tab. That leaves one place per skill, so the measurement has one owner.
3. **Lick stars.** I recommend replacing the 5 stars with the same status everyone else uses (new · learning · near · closed, plus "all 12 keys"), so licks speak the Path's language.
4. **Self-report start.** LEVEL-TEST says only "I play well" moves the start (to T2). The coach and key-session specs, and today's code, also move it for "a bit". I recommend LEVEL-TEST's rule everywhere: a self-report is a weak prior, and measured play decides.
5. **The quick "level check" at the start of a coach session.** I recommend keeping it as a warm-up that picks the starting exercise, but never letting it mark stages as passed. Passes come only from the normal take counts.
6. **Momentum's "Progress" half.** I recommend renaming both halves to effort words and showing "Does not change your level" there too, so "Progress" means only the Level.
7. **A game block in an Ear session.** I recommend that it fills the Ear session's balance minutes only. On those days the planner still adds at least one short non-game Ear exercise, so the Ear level can move.
