# Learning-loop unification audit (2026-12-06)

Owner: one shared function per concern, called from every context. A split is a bug.

Canonical modules:
- **tempo step:** `drills/tempoRule.ts` `tempoStep`, per SPEC-CLIMB-SYNC §9.2a/b.
- **verdict:** `drills/analyze.ts` `analyzeTake`.
- **what next:** the selection engine (spec to write).
- **wording:** `takeSpots` / `coachPhrases`.
- **progress display:** one record model.

## 1. Tempo step: copies (branch in progress routes the non-game ones)
- `ladder.ts` `ladderStep`/`applyTake`: 3 clean = +4 %, 2 misses = −10 %. Used by Drills list runs, Encore and Licks.
- `LickTrainer.tsx:208`, `EncoreRun.tsx:149`: a ×0.9 slower redo. `handsFree.tsx:26` `hfStep` decides on miss count only.
- `piece/coach.ts`: fixed ×0.97/0.93/0.95/0.9/0.85 drops besides `stepAfter`. `piece/excerpt.ts:49` copies them; `piece/stages.ts:284` has its own.
- `coach.ts:1299,1305,1406` (WAVE_BACK, ×1.03, ×0.95); `slice.ts:25` loop ×0.9; `plateau.ts:159` 85 %.
- **Games, later:**
  - `improvCoach.ts:72` (+12 / −15);
  - `runCatcher.ts:136` (+10 %);
  - `rudimentRush.ts:170`;
  - `drumGames.ts` (+2 / +4);
  - `VoiceTimed.tsx:449`;
  - `Metronome.tsx:390` (a user tool, may stay).

## 2. Verdict: copies
- **Pieces, pass/fail only, no "almost":** `piece/judge.ts`, `piece/coach.ts:352`, `piece/stages.ts`, `piece/take.ts`.
- **Own thresholds per instrument:**
  - drums: `drumAnalyze.ts:563`;
  - guitar: `guitarAnalyze.ts:389,444`, `guitarFree.ts:154`;
  - keys harmony, comping and rubato: `voiceLeadAnalyze.ts:175`, `ctFreeAnalyze.ts:130`, `freeCompAnalyze.ts:43`, `rubato.ts:177`;
  - verdict post-adjusters: `harmonyGrade.ts:151`, `drumSplash`, `drumChoke`.
- **Inline or own score rules:**
  - Drills untimed takes: `DrillTake.tsx:2150` (95 / 80 %);
  - My song: `mySong.ts:430`;
  - Transcribe coach: `transcribe.ts:333`;
  - voice level test: `voiceLevelTest.ts:79`.
- **Voice, no "almost":** `VoiceTimed.tsx:888`, `Vocal.tsx:1280`, `voiceDetail.ts:79`, `game/controller.ts:963`.
- **Phrase take:** `App.tsx:5705` (3 stars = clean). **Key sessions:** `keyCoach.ts:1012` remaps the verdict.
- **Games:** `instGames.ts:526`, `runCatcher` `RC_CLEAN`.

## 3. What next: copies
- **The same next-key rule twice:** `encore/phrase.ts:568` and `licks.ts:633`. Due and review lists: `encore/connect.ts:133`, `licks.ts:732`, `vocab.ts:214`.
- **Drill pickers:**
  - `ladder.ts:495`;
  - `plan.ts:499/514`;
  - `todayPlan.ts:93`;
  - `keyIndex.ts:210,1014`;
  - coach entries `coach.ts:339`, `keyCoach.ts:698`.
- **Daily planners:** `workout2.ts:233,997` (classic workout), `dailyAllocation.ts:270` with `dailyPlan.ts` (the new one), `workout.ts:69`.
- **Pieces:** `piece/coach.ts:304` `nextTask`. **Improvise:** `improvCoach.ts:69`.

## 4. Wording: copies
- `ladder.ts:270-320`;
- `handsFree.tsx:26-39`;
- `Drills.tsx:2385-2414` (an inline copy of the hands-free lines);
- `EncoreRun.tsx:130-147`;
- `piece/feedback.ts`, `piece/take.ts`, `piece/summary.ts`;
- `improvCoach.ts:40-79`;
- `mySong.ts`;
- analyzer messages;
- `RunCatcher.tsx`.

## 5. Progress display: copies
- `Drills.tsx:1510,1538` (level bars, twice);
- `licks.ts:604,620`;
- `encore/phrase.ts:256,519`, `encore/difficulty.ts:474`;
- `PracticeKeys.tsx:225-243`;
- `StageStrip.tsx:65`;
- `piece/coach.ts:574`, `piece/summary.ts`;
- `DrumGame.tsx:160`;
- `runCatcher` `topPct`;
- `TeacherLoop.tsx:503`;
- `encore/Challenge.tsx:637`.

## Order
1. Tempo step (in progress).
2. Verdict: a shared clean / almost / not, with pieces and voice gaining "almost".
3. What next: the selection engine with prerequisites, variety and length.
4. Wording: one phrase source.
5. Progress display: one record model.

Each step adds a sweep test that forbids a copy outside the canonical module.

## Course-level engines (second scan)

**Shared already:**
- the course level (most areas), the area-rank core and the "never falls" saved level;
- the path builder;
- the streak;
- the league;
- the step test for piano, guitar, bass, drums and voice.

**Split:**
1. **Level rise:** Ear needs a promotion round (`earLevel.ts`); instruments and voice rise automatically (`progressView.ts:205`).
   - Side ranks: pp–ff for games (`courseSocial.ts:133`), a T tier for the daily planner (`sectionRank.ts:76`).
   - Dead code: `ranks.ts:242`.
2. **Spaced review:** FSRS core with three callers.
   - Pieces use a fixed day ladder; the repertoire library has its own rule.
   - None at all for voice levels or drum technique.
3. **Placement:** Ear uses a rating search (`placement.ts`, plus the old `adaptive.ts:53`); the other courses use the step test.
4. **Path tick:**
   - technique needs 3 items clean;
   - voice needs one session's average;
   - lessons need 4 of 6;
   - the Drills hub needs 3 stars (the path needs 1).

   Only technique checkpoints include a played part. `earCheckpointMet` is never called.
5. **XP formula per activity:**
   - drills 4/2/1;
   - licks 5/2/1;
   - phrases by difficulty;
   - voice its own formula, with no stretch band;
   - pieces 30;
   - My song, transcribe and games each their own.
6. **Adaptivity:**
   - Ear: rating per skill.
   - Drills: tempo ladder and tiers.
   - Voice: a pass mark per level.
   - Games: 2 of the last 3 runs.
7. **Take stores:**
   - `drillItems` is the only store with best tempo and clean counts;
   - `gameKeys`;
   - `progress.vocal` keeps a score only;
   - Ear: rating events and rounds;
   - pieces: IndexedDB;
   - My song: its own store.
8. **No instrument profile:** thresholds are forked code. Exceptions:
   - `bassThresholds` is passed in as a parameter;
   - `piece/instrument.ts` is an adapter for pieces (piano and guitar only).

**Some splits were owner decisions:** Ear's promotion round, and instrument rank from passed cells (SPEC-HOLISTIC-2). Aligning them is a product question, not a cleanup.

**Decided 2026-12-06 (owner):** one level structure in every course: evidence, then "Level N ready", then a ~2-minute promotion round (Ear: questions; instruments and voice: played takes). The automatic rank rise and the side ranks are folded in.

## Step 3 built (2026-12-07): the one selection function

`src/engine/drills/select.ts` (`pickSet`, `needOf`, `sessionSlots`) chooses what a session offers on both axes of the spiral:
- **By key** (`keyCoach.ts` `keySelect`): the key's exercises.
- **By topic** (`coach.ts` `armSpiral`): the keys of one exercise.

Owner requests it implements (2026-12-06/07):
- **Least practised first.** Need = 0.45 × mastery gap + 0.35 × days since played (7 = full) + 0.20 × short of this week's 2 visits.
  - Played today or yesterday: −0.30.
  - Due for its measuring take near its target: +0.35, so finishing what is almost passed beats starting anew.
- **Hierarchy as a gate.** A partial pass is enough to start the next element (coordination stages passed, or half the target tempo clean).
  - 7th chords wait for the triads.
  - A lick waits for the shape it goes into, and for the lick before it.
  - The harmonised rungs keep S10's wait for the scale's A-3 (they still count as candidates and join once it passes).
- **Session length.** Under 20 min: 2 slots; under 40: 3; otherwise 4; a beginner gets 2. The total of distinct elements in a session is capped at the slots (+1 from 30 min), and a finished element is not replaced past the cap.
- **At most one brand-new element** a session. Free slots go to review first.
- **The scale opens every key session.**
  - While its coordination stages are open, it is a must.
  - Otherwise it is a candidate like the rest. When it is not chosen, it is a two-take warm-up and leaves the rotation.
- **By topic: the set keeps the caller's order** (the key in progress first, so a run starts where it left off). At most one key never played.
- A warm-up never lands on a due key, even outside the set, because the set refills by need.

Proof: `tests/selectWeek.test.ts`, a real week of A♭ key sessions (15/30 min):
- day 1: scale + ostinato;
- days 2–3: 3rds + lick 1;
- day 4: triads;
- day 5: 7th chords;
- day 6: lick into 3rds.

Also `tests/spiralSweep.test.ts` (time zones) and `tests/keySession*.test.ts`.

Not yet:
- the variation layer (`variation.ts`, a parallel branch).

## The daily workout on the one engine (2026-12-08)

The workout keeps its time budget and block structure as product rules (`dailyAllocation.allocate`, `sessionOrder`: the
warm-up, the review, the doses, the concept line, the areas' segments, the minutes). Every "which item next" now comes
from `select.ts`:
- **A block's cells** (`pickCells`, now eligibility only): `pickBudget`. It uses the same need and tiers as `pickSet`, but fills
  the block's minutes. It takes one cell per exercise a round and at most one never-played cell while others are left.
  The key of the week gets a bonus of +0.25. Cells below the tested start are used only when nothing else is left. Was:
  coverage-first round-robin (the exercise in the fewest keys first, the week key first).
- **The warm-up's exercise** is now reserved before the segments when its area has two or more families. A budget filled
  over every exercise could leave none for it. The goldens gain a warm-up in 37 cases and lose no block.
- **The run of a block** (`coach.ts` `armKeySpiral`, the key axis on a list run): `pickSet` by `sessionSlots`, as on By key
  and By topic; the run moves to the set's first slot. Was: the list's order from step 0 and a second set-size rule
  (`spiral.ts` `setSizeOf`, deleted). The slot candidate (`slotCand`) is shared with By topic. Teacher list runs use
  the same call (an exact assignment has no spiral).
- **A voice block's next level** (`vocalBlockRef`): `nextVisit`. Was: the fewest takes today.
- **The learner's rate** stays piece-only. No drill rate events exist yet (only pieces write them), and no drill harness
  measures the pace.

Proof: `tests/workoutEngineSweep.test.ts`. The plan's blocks equal the engine's picks, source guards check it, and a replay
of four owner-like mornings passes these checks:
- a warm-up before the measured tempo;
- the memory carries over;
- never the same clean take twice at one tempo;
- the challenge rises.

The DA goldens (`tests/fixtures/daGolden.json`) were re-recorded for this deliberate change.

## Step 7: one take record (read model) (2026-12-09)

Item 7 above: six take stores, each with its own shape. This step adds ONE read model over them. **No data migration:** no stored field, id or level changes; every store keeps loading and writing where it does today. The read model is derived on read, like the sessions.

**`TakeRecord`** (`src/engine/takes/read.ts`), one per take:
- `at` (ISO), `course`, `kind` (the practice clock's kind, `practiceTime.ts` KINDS: technique / game / ear / vocal / piece / song …);
- `area` (the course section, `snapshot.ts` areaOf: `keys:technique` …; Ear: `ear:<skill>`; pieces: `<course>:repertoire`), `itemId`, `part` (a piece's chunk), `key` (pitch class or null);
- `bpm` and `nps` (null when unknown), `target` (the item's or piece's target ♩, when known), `level` (a piece's estimated level);
- `verdict`: the shared clean / almost / not, or null when the store kept no verdict for that take;
- `accuracy` (0..1) and `timing` (0..1 timing score) when known;
- `session` (derived: `measureSession.ts` sessionsOf over the course's takes; never stored), `cold` (true / false / null), `channel` (page-sight, page-known, ear-fresh …, or null), `source` (the store).

`allTakes(stores)` runs every adapter and sorts by time. Each adapter is pure over the store's loaded shape.

**`LearnerProfile`** (`src/engine/takes/profile.ts`, `learnerProfile(takes, ctx)`), derived and pure:
- per area: best clean nps, recent clean nps (the median of the best clean take per session, last 30 days), best cold / best warm clean nps, sessions, takes, last seen;
- per course: the reading level (passed in from the reading rank, `progressView.ts` readingArea: the profile does not rebuild the rank), the technique tempo band (`analyze.ts` tempoBand of the best and recent technique nps), and the pieces: per piece its target, level, density and the share of the target reached (the median of its chunks' best clean tempo over the target).

**Store map** (what each field reads; "–" = the store does not keep it):

| Store | at | verdict | bpm / nps | key | cold | channel | accuracy / timing | Gaps |
|---|---|---|---|---|---|---|---|---|
| `drillItems` (ItemState) | passLog, cold, checks, history, takeLog | clean from passLog / history; clean or not from cold / checks; takeLog-only takes: null | bpm yes; nps only when the notes per beat are known (`ceil.npb`, `:pbN` in the id) | yes | passLog `cold`, cold[] | page-sight / ear-fresh on the first fresh take (t0) | – | misses outside cold / checks keep no tempo; "almost" not kept per take; nps mostly unknown (the drill must be built) |
| `gameKeys` (ItemState) | history (clean takes, last 40) | clean | bpm (100 = untimed) | yes | – | – | – | misses not kept per take |
| `progress.vocal.takes` (last 400) | yes | from the level's pass mark (`voiceLevelTest.ts` verdictOf) | – | – | – | – | score; `m.timing` | no tempo; voice timed items keep their own score only |
| Ear: `history` rows of kind ear (last 100 rows on the device) | the row's completedAt | correct → clean, else not | – | – | – | – | item score | `ratingEvents` carry no time: no take record (they are the same items as the rows) |
| pieces (IndexedDB, joined with the synced server copy) | plan.log | clean; else almost / not by the piece profile's share (`VERDICT_PROFILES.piece`) | tempo; nps from the plan's notes a beat | – | log `cold` | fc → page-sight, else page-known | acc | the bars of older takes; a piece synced without its score has no level |
| My song (`history` rows `my-song-<course>`; the songs' own store: the last score per course) | row completedAt; song score `at` | item correct → clean, else not | – | – | – | – | section timing / notes scores | the song id is not on the rows; a song score is used only when no row is within 10 min of it |

**Not take stores** (the source guard lists each with its reason): the other Progress fields (aggregates, ranks, caches; `tierRuns` is a game run per tier, not an item take, and could get an adapter later) and the other IndexedDB stores. One finding: `toneturn-traces` (`takeTraces.ts`) keeps one compact record per judged drill take, with its verdict, on this device only (90 days, calibration). It could fill the drill items' per-take gaps, but it is not synced, so the read model does not depend on it.

**Loading** stays where it is. `src/storage/takeStores.ts` `loadTakeStores()` gathers progress, the pieces with their synced server copy (the sync's shadow joined by `pieceMerge.ts` mergeStoredPiece, as the sync does) and the songs' list.

**First consumer: the piece start tempo** (`src/engine/takes/piecePrior.ts`). Before any free pass, a new piece starts near what the learner's profile says is comfortable:
- similar pieces (level within 1.5): 80 % of the median share of the target they reached;
- technique: 70 % of the recent clean technique speed over the piece's speed at its target (nps);
- reading: ±5 % per level between the reading level and the piece's level (85–110 %).

The start is never under the musical floor, and an estimate stays at or under 85 % of the target (a ladder to climb; a measured free pass may start at 90 %). Without evidence it stays at today's 55 %. A clean free pass still sets the timed start (`stages.ts` freeStartBpm). The weights are a first version; they wait for real learners' data. The piece screen says it in one line ("Starting near ♩84, about where your similar pieces sit"; "…, from your drills' tempo"), on the piece's first page until its first take.

Proof: `tests/takesRead.test.ts` (each adapter on a fixture, the registry sweep and source guard), `tests/takesProfile.test.ts`, `tests/piecePrior.test.ts`.

## Open items

- **Retention passes are weaker than normal ones (2026-12-09).** Under the 2/3 sessions rule, retention passes miss the later cold check 21.5 % of the time against the 16.3 % bar (normal 11.3 % + 5). The retention rule needs tightening; learnerRateSim G5 is marked it.fails until then. One try (the next independent check clean before the grant) turned G5 green but broke G1 and 7 climb targets, so it was reverted.
- **The app has no pending-clean expiry.** A clean check before a 60-day break still completes the pair; the harness V1 rule (PENDING_MAX_DAYS) expires it.
