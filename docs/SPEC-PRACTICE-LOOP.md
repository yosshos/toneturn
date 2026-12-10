# SPEC-PRACTICE-LOOP v1: one practice loop for every module that practises material at a tempo

Doc status: canonical — draft for owner review: one state model, one tempo model, one priority order and one material identity for the piece coach, drills By key and By topic, the daily workout, licks, Encore, jazz progressions, level-test takes, voice and guitar; 12 owner questions open with recommendations; nothing built (2026-12-10)

**Why this spec exists.** On 2026-12-10 the owner said: "maybe the piece coach algorithm isn't defined to the end, and that's why all these errors keep happening". Later the same day he added: "We try to unify as much as possible. I don't want one mechanism for licks, another for pieces, and a third for jazz chord progressions. Everything must sit on the same idea and the same algorithm, maybe with some variables by context."

He was right on both counts:
- The piece coach has eleven mechanisms: balancing, spots, the climb, opening, joins, runs, the 80 % cap, the per-session opening limit with the earned part, the run step-down carry, per-bar needs, and challenges plus listening. Each was written and tested alone, and nothing defined how they interact.
- The drills have a second set of the same ideas under other names: ladders, stretch, miss-drop, warm-up, the measuring take, the spiral's acquire, and challenge.

This spec is the one definition. Every module becomes an instance of it with context parameters (§2). It is written from the learner's side, concrete enough to build from.

**Not changed:**
- The pass rule (memory `pass-rule-freeze`).
- Every tuned constant (BPS_TUNED, the tempoRule constants, the challenge constants).
- The estimate's climb rate (owner 2026-12-10: measure first).

Logic holes are in scope. Every new threshold is an owner question (§11).

**Reads with:**
- SPEC-CLIMB-SYNC (the climb step, the challenge).
- SPEC-PIECE (the method).
- SPEC-REPERTOIRE-READING (reading and by-ear credit).
- SPEC-AREA-MEASURE (one evidence model).
- SPEC-PROGRESS-MODEL §15 (the one offer gate).
- `.claude/docs-src/pedagogy/balanced-piece-practice.md` (BPS).

---

## 0. The data this spec must explain (owner, 2026-12-10)

All tempos are the owner's real takes (`toneturn_piece_state`, `plan.log`, `plan.bps`).

**Minuet in G, Anh. 114** (target ♩140; 64 played bars, 32 written; all 16 units open):

| Time | Take | Tempo | Result |
|---|---|---|---|
| 11:07 | bars 37–40 (spot) | 90 → 92 → 94 | clean |
| 11:10 | **whole piece** | **85** | clean (1 slip) |
| 11:11 | bars 45–48 (spot) | 99 miss, 94, 97, 99 | clean |
| 11:17 | **whole piece** | **87** | clean |
| 11:17 | bars 40–41 (spot) | 94 → 97 → 99 | clean |
| 11:18 | bars 13–16 (spot) | 103 → 106 → 108 | clean |
| 11:20 | **whole piece** | **91** | clean (1 slip) |

The owner: "in the small fixes it brings me to a fun, challenging tempo (105–107); then 'let's run the whole thing' takes me back to ~90. That feels like a bug."

The state afterwards:
- The written bars' estimates (in-context ♩) run 99–117.
- The lower-quartile bar is ♩107 and the median ♩109.
- The ladder for `0-63` stands at ♩91 with a streak of 3.

**Behr, "In May"** (target ♩96, musical floor ♩77; 32 bars, no repeat signs; 6 of 8 units open, 2 of them opened this session):

| Session | Spots | Runs (all clean) |
|---|---|---|
| 06:19–06:37 | 3–4, 4–7, 0–3, **8–11**, **7–8**, all at ♩77 | 0–7@77, 0–11@77, 0–11@77 |
| 10:55–11:06 | 0–3 78→82; **20–23** 77→82; **19–20** 79→83; **11–12** 81→85; 12–15 (2 misses on bar 13) 77–80; 15–16 92→96 | 0–15@77, 0–23@77, 0–23@77, 0–23@80 |

Bold marks spans whose bars and joins are all literal copies of material already open (§5.1). That is 15 of the day's 36 spot takes (42 %).

**The causes, from the code (`bps.ts`):**

1. **Spots and runs aim at different success chances.**
   - A visit is asked at the weakest bar's 70 % point: `muMin − w·logit(pClimb)`, with pClimb 0.7. In isolated terms it is also ÷ρ, which puts it about 1.5 % over that bar's in-context estimate.
   - A run is asked at the 90 % point of the block's lower-quartile bar: `Q25 − w·logit(pZoom)`, with pZoom 0.9. That is ×0.84.
   - So the two asks sit about 16–20 % apart by construction.
   - For the Minuet: Q25 = ♩107, so the run is ♩90 and the 70 % point ♩100. ρ = 0.92 (parts run faster than the whole) explains the rest of the owner's 105 vs 100.
2. **The run ladder is the only way the run climbs, and it climbs slowly.**
   - It adds +4 % (`runStep`) only after 2 clean runs in a row (`runStreak`).
   - It is capped at the median bar.
   - A clean run at a 90 % point carries almost no information to the logistic estimate, so the runs do not lift the estimates either.
   - Closing ♩91 → ♩100 takes 3 more clean whole runs (♩95, ♩99, ♩103; about 7 minutes on the Minuet).
3. **The ladder is keyed by bar range** (`sess.ladder['0-${openEnd}']`).
   - Every opening starts a new ladder from the lower quartile, which the newest bars drag down. In May went 0–15@77, then 0–23 started again @77.
   - In May's runs were also pinned at the floor: the 90 % point of 0–23 is ♩75, under the floor of ♩77.
4. **Literal copies are separate material.**
   - `repeats.ts firstCopies` maps only repeat signs. In May has none, yet 20 of its 32 bars are copies (§5).
   - Three of its 8 units (8–11, 20–23, 24–27) are copies throughout, so 5 openings would do instead of 8.
   - Across the piano library, 18 % of all bars (3,569 of 19,691) are literal copies beyond repeat signs, in 217 of 352 pieces.
5. **No definition of how rules interact.** Caps (the 80 % goal, newMax, the balance δ, the median cap) were each given an exit later, one stall at a time (`pieceNoStall` I1–I8).

---

## 1. The model

### 1.1 Vocabulary (one set of words for every module)

| Term | Meaning |
|---|---|
| **Material** | What a module practises: a piece, a key's ladder, a topic, a lick, a phrase, a progression. |
| **Unit** | The smallest thing with its own tempo evidence (per module: §2). Units are **canonical**: identical material is one unit (§5). |
| **Segment** | What one *visit* plays: a unit or a short group of units, or a **join** between two of them. |
| **Run** | The open material played as a whole, in context. The **whole run** is all of it; a **zoom run** is a part wider than the visit (a section). |
| **Working tempo** `W(u)` | The unit's evidence, read by the loop through one interface (§3.1). |
| **Goal** | The tempo the open material is climbing toward now: the target, or the cap while material is still locked (§3.4). |
| **Role** | Why a take is asked. One of: climb, safe, run-rung, challenge, challenge-run, cold, warm, untimed. The role sets the success aim (§3.2). |
| **Line** | What the screen says about the take (the reason line) and what comes next (the condition line). Both must equal the engine's real condition (I5). |

### 1.2 The states

A session is always in exactly one state. The state is a pure function of the stored plan plus the queue (`loopState(plan) → LoopState`). It is never a second stored field that can disagree with the plan (no two layers).

```ts
type LoopState = 'meet' | 'new' | 'even' | 'spot' | 'join' | 'run' | 'challenge' | 'review' | 'done';
```

For each state:
- **K** = the most consecutive clean timed takes before something *moves*. Moving means: a faster ask on the same span, an opening, the condition-line number moving closer, or the state ending.
- **Clean / miss** = what one take does to the next ask.
- Lines are given in English and Hebrew.

| State | Entry | Exit (an exit from every cap) | Progress within K clean takes | Clean | Miss | Reason line (en / he) |
|---|---|---|---|---|---|---|
| **meet** | A unit with no timed evidence: piece stages 1–3 (probe, hands, rubato), the drills' coordination or rubato stage, Encore `keyStage`. Not for time-feel material (band, groove, comping: memory `rubato-then-tempo`). | Clean untimed passes reach the need (`rubatoNeed`, `SPOT_FREE_PASSES` 2), or 4 untimed takes (`SPOT_FREE_TAKES`). The learner may skip with one tap (`skipFree`). Its timed start comes from the clean pass (`balancedStartAt`). | K = 2: the 2nd clean pass ends it. | Counts toward the need. | Counts as a take; after 4 the timed start comes anyway, at the floor. | "Bars 5–8 without the click first." / "תיבות 5–8 קודם בלי קליק." |
| **new** | The opening condition holds (§4.2). The next take is the new unit's first visit. | After its first visit (k takes, or 3 clean in a row: `spotExit`), it is part of **even**. | K = spotExit (3). | The climb (§3.2). | Miss-drop (§3.3). | "New material: bars 9–12." / "חומר חדש: תיבות 9–12." |
| **even** (climb the weakest) | The default. `nextVisit` picks the segment with the highest need: `needOf`, plus the blocker bonus, the carried bonus and tomorrow-first. | The visit cap: k takes (5, +1 when the next would finish the streak) or 120 s, or 3 clean in a row. Then a zoom run or the next pick. A segment over rMax (3 visits) or a 35 % share is parked; parked yesterday means first tomorrow. | K = spotExit + 1 + runStreak = 6 (pieceNoStall). | The climb. | Miss-drop; 2 misses → **spot**. | "Weakest now: bars 13–16." / "הכי חלש עכשיו: תיבות 13–16." |
| **spot** | 2 misses in a row on a visit (narrow to the failing unit and its entry), or a known trouble unit missed in a run. **Untimed first** when the spot is far under "almost" (accuracy < 0.7) or missed at the floor. | 3 clean in a row (the visit exits), or 3 misses → stall (a zoom run now; the 2nd stall today halves the span, the 3rd parks it until tomorrow-first). | K = 3. | The climb from the spot's own estimate. | Never above the missed tempo (`missBpm`); a run of misses lowers, narrows or parks (I4). | "Bars 46–47 — the harder half." / "תיבות 46–47 — החצי הקשה יותר." |
| **join** | A join segment (the seam between two units) is the highest need. Pieces only, and progressions later (§2, Q10). | As **even**. | As **even**. | As **even**. | As **even**. | "Weakest now: bars 8–9." (the seam is named as bars). |
| **run** | Cadence: after every 2nd short visit, after 8 takes with no run, the day's safe run, a stall, the session's end, a visit with nothing to climb, an earned-part or carry run. | One take. | One take; the **run-rung** climbs after runStreak (2) clean runs (§3.5). | Ladder streak +1; after 2 clean the next is +runStep, never over the median bar or the cap. | Never asked faster the next time; each further miss steps it down; the step-down carries to the next session (`runMiss`). | "A run: bars 1–64." / "ריצה: תיבות 1–64."; the condition line names the ladder ("Tempo up after 2 clean runs (1 so far)"). |
| **challenge** | `challenge.ts chalDue` on a learned, stable span after a tidy streak. **Challenge run** (new, §3.6): the whole run when the spots have outrun it. | One take. | Takes no clean-take slot: a missed challenge costs nothing (I9). | Strong evidence: recorded as a take at that tempo; for the challenge run, the ladder steps on from C (§3.6). | Nothing changes (no drop, no miss count, no step-down); the ceiling is noted (`chalCeil`) and sizes the next challenge. | "Challenge: ♩100 · bars 1–64" / "אתגר: ⁦♩100⁩ · תיבות 1–64" |
| **review** | A learned item due by spaced review: piece maintenance after done (`maint`); FSRS for licks; the drills' weak spot every 5 takes; spiral returns; the cold or measuring take of a known item. | One take (the cold take) or a short visit. A clean review moves the next due date on; a broken one brings it back tomorrow, one step lower. | K = 1. | Due date moves on. | Back tomorrow, one step lower (the unit returns to **even**). | Piece: "Review run: the whole piece." / "ריצת חזרה: כל היצירה."; drills: "Measuring take at last time's tempo." (existing). |
| **done** | The budget is used: the last take is the safe end run (`remaining < 60 s`), or the learner stops. A module may also have nothing due: all material at its goal and every review moved on. | The next session (≥ 2 h later: `COLD_GAP_H`). | n/a. | n/a. | n/a. | The session summary. |

**Listening is not a state.** It is a side action between takes (§6). It changes which credit channel the next take of that span feeds. It never changes a tempo.

### 1.3 Every cap and its exit (the no-dead-end table)

A cap with no exit is a stall. Every cap in the loop is listed here with its exit and the invariant that guards it.

| Cap | Where | Exit | Guard |
|---|---|---|---|
| Goal capped at 80 % of the target while units are locked (`capAbove`) | `bps.goal()` | The session's share of openings is used, so the goal becomes the target; or every unit is open | I3, I6 |
| newMax (2) openings a session | `maybeOpen` | The earned part (`earnRuns` 2 clean whole runs, every open bar at the goal); otherwise the next session | I6 |
| Balance δ (open bars within δ of the reference) | `laggingBars(…, gating)` | The carry rule (≤ 2 lagging bars, their segments visited, 2 clean runs over them); the balancing cap (2 qualifying sessions and 25 min unbalanced, then forced open, laggard carried); `openWhenAlone` | I8, I1 |
| The reference frozen per session, never above the goal | `balRef` | Lowered by misses; reset at an opening | I1 |
| Visit cap: k takes / 120 s | `recordTake` | The visit always ends | I2 |
| rMax 3 visits, 35 % share | `recordTake` | Parked; first tomorrow | I2 |
| Stall: 3 misses | `recordTake` | Zoom run; the 2nd stall narrows, the 3rd parks | I4 |
| Musical floor | `bpm()` / `floorOf` | A miss at the floor brings the untimed pass; a clean take at the floor lifts the estimate to it | I4, I2 |
| **Run ladder: median-bar cap** | `runBpm` | **New: the challenge run (§3.6).** Today the only exit is spots raising the estimates, which is the lag the owner felt. | **I11** |
| **Run ladder per bar range** | `sess.ladder` | **New: one whole-run ladder per session, carried across openings (§3.5)** | **I12** |
| Missed run step-down across sessions | `runMiss` | A clean run clears it | I7 |
| CHAL_MAX 2 challenges a session, none in the last 5 min | `chalWindowOk` | The next session | I10 |
| Drills: today's limit (`limit`), `STEP_TAKES` 6, plateau (`PLATEAU_TAKES`) | keyCoach / coach | The ceiling is noted and the visit moves on; the next session | drills I2, TREADMILL |
| Copies of open material | `syncRepeats` | Open with their originals, at once, without counting toward newMax | **I13** |

### 1.4 The priority order

The loop decides at two moments, and this is the order the code already has (`Bps.record` / `recordTake`, then `Bps.next`). The build names each branch (`LoopDecision.branch`) **without changing this order**, apart from the two marked changes. Red team round 1 found that an earlier draft of this list did not match the code.

**After a take** (`record`), in this order:
- A1. **The challenge's own outcome** (`recordChallenge`): a clean one is evidence; a missed one costs nothing.
- A2. **The miss rules on the visit**: far under "almost" or a miss at the floor → owe an untimed pass; 2 misses in a row → narrow; 3 → stall (a zoom run is queued, the 2nd stall narrows, the 3rd parks).
- A3. **The visit's end**: 3 clean in a row, or the cap; then the run cadence queues a zoom run (the day's first visit, every 2nd short visit, 8 takes without a run, a stall).
- A4. **A challenge** may be queued **first** in the queue (`maybeChallenge`; never when the line says "New bars: now"). **Change 1:** if R-lag(W) holds (§3.6), the queued challenge is the challenge run of W.
- A5. **The opening** (`maybeOpen`), when its condition holds.

**Before a take** (`next`), the first that applies:
- N1. **The queue**: a queued challenge first, then queued runs. Every announced take is here, so I5 holds by construction.
- N2. **The session's end**: under 60 s left, no visit open, and 5 takes since a run → the safe end run. **Change 2:** the end run's block never reaches into bars opened in this session that have no clean take yet (it was possible when the opening came in A5 just before the end).
- N3. **A new visit** when none is open: the opening is checked once more; then the pick (`nextVisit`: tomorrow-first on the day's first visit, else need with the blocker, carried and tomorrow bonuses); the same segment twice in a row → a run between; everything parked → unpark. A picked segment already at its goal becomes a run (not on the day's first visit, whose first take is the cold take).
- N4. **An owed untimed pass** on the open visit.
- N5. **The climb** on the open visit (the climb role, never above a missed tempo).
- N6. **Review and done**: no open material needs work (all at the goal and the target reached) → the review queue (maintenance, FSRS), then done. This is the classic coach's job today (`done` plans); it moves into the loop in P5.

**I14** checks this order with its own predicates (`applies(branch, state)` written in the sweep from the stored state), not with the label the deciding function returns.

Drills use the same two moments, with the branches their context lacks skipped (§2). There:
- A2 is `missGrade` (spot / reset / limit) and the frustration rules;
- A5 is the spiral's acquire or the next stage;
- N3 is `pickSet` / `keySelect`, and the first take of a known item is the warm-up, then the measuring take.

---

## 2. One loop, many contexts

Each module is the loop with these parameters. A blank means the branch does not apply in that context. Rows marked **diverges** are migrated in §8.

### 2.1 Context table

| Parameter | Piece coach | By key (key session) | By topic (spiral) | Daily workout block | Licks | Encore | Jazz progressions / voicings | Level test / promotion round | Voice (sung) | Guitar / bass |
|---|---|---|---|---|---|---|---|---|---|---|
| **Unit** | written bar (canonical, §5) | stage item: exercise × hand × kind in one key | item × key | cell (exercise × key) | lick × key | phrase × key × hand | voicing / cadence item × key | step (level item) | sung item | as piano, instrument profile |
| **Segment** | ≤ 4-bar unit or join | stage visit | spiral slot visit (3 takes + 2) | slot | the key's ladder | the key's ladder | stage visit | one take | rung | as piano |
| **Run** | whole open part; zoom = section | — (the closing visit is a review) | — | — | the 12-key run (hands-free list) | the 12-key run | the form (comp a standard: `tuneLadder`) | — | the 60 / 80 / 100 % run rungs | as piano |
| **Joins** | yes (seams, `joinCtx`) | — | — | — | — | — | later (chord-to-chord seams, Q10) | — | — | as piano |
| **Target source** | `libraryTarget` / the score / teacher | `stages.targetNps` + `stretchTarget` | `targetBpmOf` + `climbCap` | as By topic | `lickTempos` rung 4 | `defaultPlan` × 1.25, `NPS_CEIL` | as its family | the level's own tempo | `runRung` rungs | tier tables |
| **Working tempo W(u)** | logistic estimate μ (`tempoEstimate.ts`) | last clean pulse, the stage's best (`achievement`) | `achievement` reached, `startBpm` | as By topic | ladder goal / last clean | ladder | as its coach | — | rung reached | as piano |
| **Climb** | estimate + 70 % aim | `gradedUp` (= `tempoRule.upNps`, marks) | `climbFrom` (= `tempoStep`) | as By topic | `ladderUp` after 2 clean | as licks | as its coach | — | **diverges**: `runRung.nextRungs` | as piano |
| **Miss-drop** | `missBpm` cap; stall ladder | `missGrade` + `gradeDrop` | `missBpm` + grade | as By topic | `FAILS_TO_LOWER` → `dropNps` | as licks | as its coach | — | **diverges**: `runRung` (2 misses step down) | as piano |
| **meet** | stages 1–3 + bps untimed | coordination stages, probe | `rubatoStage` | as By topic | **diverges**: none | `keyStage` | Harris lines free → ♩; comping: none (time-feel) | — | none (sung: timing first) | as piano |
| **cold / measuring take** | the day's first visit (cold), safe run | `warmTo` + `measurePulse` | `coachTake` warm + `coldCheck` | as By topic | **diverges**: none | **diverges**: none | as its coach | promotion round = 3 cold takes | `voicePasses` | as piano |
| **Opening (new)** | balance gate + newMax 2 + earned part | `keySelect`, `isOpen`, `harmGated` | `pickSet` newMax 1, acquire after 2 clean | `pickBudget` ≤ 1 new | `nextLickKey` | `keyOrder` | as its coach | — | level order | as piano |
| **spot** | narrow, untimed, park | `missGrade` 'spot' | `MISSES_TO_PARK` → weak spot | as By topic | — | — | as its coach | — | — | as piano |
| **challenge** | yes (`maybeChallenge`, learned spans) | yes | yes | yes (key axis) | yes (`applyListTake`) | yes | yes | **no** (a test measures) | **no** (Q11) | yes |
| **challenge run** | **new** (§3.6) | — | — | — | later (12-key run, Q9) | later | later (the form) | — | — | as piano |
| **review** | `maint` after done (**diverges**: classic coach) | closing visit, cold check | weak spot every 5, returns | FSRS maintenance cells | FSRS `reviewAfter` | — | as its coach | re-test | voice review | as piano |
| **Listen** | yes (§6) | "Show me" (`miss-drop-by-severity`: offered under half right) | as By key | as By key | demo | demo | as its coach | no (a test) | the model line | as piano |
| **Identity classes (§5)** | identical bars and joins | identical items across modules | `distinctKeys` (symmetric scales) | as By topic | same lick and key in any module | same phrase and key | same voicing and key in any family | — | — | per-hand or string set (Q5) |

### 2.2 What becomes one shared module

The duplicates were found by reading the code. The column on the right is the one implementation that stays; the others call it or are deleted.

| Family | Implementations today | The shared one |
|---|---|---|
| **State and priority** | `Bps.next` / `record` / `maybeOpen`; `keyCoach` next; `coach.coachTake`; `exerciseGroup.applyListTake` + `hfStep` | **new `src/engine/practice/loop.ts`**: `LoopState`, `loopState()`, the branch names of §1.4 and `reasonLine()` / `conditionLine()`. Each module keeps its scheduler, but returns its decision as a `LoopDecision { state, role, branch, span, bpm }`. |
| **The tempo of a role** | `bps.next` (visit), `bps.runBpm` (run), keyCoach `pulseBpm`, coach `climbFrom`, ladder `ladderUp`, `piece/coach.stepUpBpm`, `runRung.nextRungs` | **new `src/engine/practice/tempoModel.ts`**: `aimOf(role)`, `askOver(span, role)` for multi-unit material (§3.1); single-unit modules call `tempoRule.tempoStep` / `upNps` (unchanged) through `askNext(role, W)` |
| **Challenge and stretch** | `challenge.ts` (merged 2026-12-10, `c715ba33a`; shared already), `stages.stretchTarget` / `nextStretch`, `keyCoach.stretchFrom`, coach stretch | `challenge.ts` (plus `chalRun`, §3.6); the stretch stays the drills' over-target climb, one counter (`STRETCH_RUN`) |
| **Miss-drop** | `tempoRule.missGrade` / `dropNps` / `missBpm` / `retryStep`; `keyCoach.gradeDrop` / `stepBack` / `limit`; `ladder.applyTake` (`FAILS_TO_LOWER`); coach `waveBack`; `bps.runBpm` runMiss; `runRung` | `tempoRule` (`missGrade` + `dropNps` + `missBpm`); the bps run step-down calls `dropNps` with the run's grid (it already obeys the I4 rule) |
| **Warm-up, measuring and cold take** | `warmUp.ts`; `tempoRule.warmBpm`; `ladder.coldTake` / `passCold`; coach `coachTake`; keyCoach `warmTo` / `measurePulse`; bps cold visit + `safeRun`; `areaRound` | `warmUp.ts` + the `ladder` cold record for drills. The piece's cold take stays in bps (the learner-rate cold pairs) and **never** feeds `ladder`'s pass records: that would feed the frozen pass rule with piece data (red team should-fix 9) |
| **Run tempo** | `bps.runBpm`; piece classic join / seam chunks | `tempoModel.askOver(…, 'safe' / 'run-rung' / 'challenge-run')` (§3) |
| **Opening new material** | `select.pickSet` / `pickBudget` / `nextVisit`; spiral acquire; keyCoach `keySelect` / `isOpen`; `nextLickKey`; Encore `keyOrder`; `bps.gate` / `earnShort` | `select.ts` (needOf + newMax) stays the one selector; the piece's balance gate is the multi-unit instance of the spiral's "acquire after 2 clean" (§4.2) |
| **Untimed first** | `rubato.rubatoStage`, Encore `keyStage`, `piece/rubato.flexJudge`, piece stages 1–3, bps `freeLeft` | `rubato.ts` (one rule: who starts untimed, how many passes, the time-feel exception); the piece's stages call it |
| **Repeated-material sharing** | `repeats.firstCopies`; `stages.musicKey` / `sameMusic` / `seedRepeatTempo`; `achievement.comfortKey` / `startBpm`; `stages.comfortStart` / `relatedCleanNps` / `handPeers`; `spiral.distinctKeys`; `exerciseGroup.retentionFor` | **new `src/engine/practice/material.ts`** (§5): `matKey`, `canonOf`, `relatedOf` |
| **Stall guards** | coach `PLATEAU_TAKES` / `MISSES_TO_PARK`; keyCoach `STEP_TAKES` / `FLOOR_MISSES` / `missAt`; tempoRule `HOLDS_BACK` / `MOVE_ON`; bps stall / narrow / park | the frustration ladder of §1.2 **spot**, one implementation in `tempoRule` (narrow → untimed → park), parameterised by the unit kind |

**Non-goal:** one scheduler class for every module. The piece is multi-unit with joins and runs; a key session is a list of single units. The **decisions**, the **asks per role**, the **miss rules**, the **identity** and the **lines** are one. The pickers are the one `select.ts` with each module's candidates.

---

## 3. One tempo model

### 3.1 Working tempo and the ask

Every take is asked from the evidence of the units it covers, at a **success aim set by its role**.

For a multi-unit span P (a piece passage):

```
askOver(P, role) = min( cap(role), Q_q(role){ μ_u : u ∈ canon(P) } − w · logit(aim(role)) ) − (isolated ? log ρ : 0)
```

- μ_u is the unit's in-context log tempo at a 50 % clean chance (`tempoEstimate`).
- w = 0.08; ρ = 0.92 (in context ÷ isolated).
- Q_q is the q-quantile over the canonical units of P. q = 0 means the weakest unit; q = zoomQ = 0.25 means the lower quartile.
- The result is snapped to the module's grid, and kept between the floor and the target (`bpm()`).

For a single-unit module, the span has one unit. Its **climb** stays `tempoRule.tempoStep` / `upNps` from the last ask (the drills' measured step: quality × stepCap). Its **safe** take is the warm-up at 80 % of the reached tempo (`warmUnder`).

The owner declined to change the climb *rate* (2026-12-10). This spec only says which aim each role uses; how fast the climb moves stays as it is.

### 3.2 The roles

| Role | Aim (success chance) | q | Cap | Used by |
|---|---|---|---|---|
| **climb** (visit, spot) | pClimb 0.7 | 0 (weakest) | `visitGoal` (the section's level, ≤ goal) | even, spot, join, new |
| **safe** (zoom run, day run, end run, stall run) | pZoom 0.9 | zoomQ 0.25 | goal + 0.02 | run (unannounced) |
| **run-rung** (the whole run's ladder) | from the ladder: the last clean run, +runStep after runStreak clean | — | median bar, goal + 0.02 | run |
| **challenge** (one span) | `chalBpm` (1.6 × stepCap + 4 %, or halfway to a ceiling) | — | none (CLIMB-SYNC §2.3) | challenge |
| **challenge-run** (new) | pClimb 0.7: **the same aim as the spots** | zoomQ 0.25 | `chalBpm` of the last clean run, and goal + 0.02 | challenge |
| **cold** | the day's first take on a segment: the climb's ask, recorded as cold | as climb | as climb | even (day opening), review |
| **warm** (drills) | 80 % of the reached tempo (`warmUnder`) | — | — | review |
| **untimed** | no tempo | — | — | meet, spot |

**The relation between spot, run and target.** All three are read off one set of numbers, the per-unit μ:
- A spot is asked where its weakest bar is clean 70 % of the time.
- A safe run is asked where the block's lower-quartile bar is clean 90 % of the time. That is `exp(−w·(logit 0.9 − logit 0.7)) = 0.897`, so about 10 % under the 70 % point.
- The whole run's own ladder climbs from its last clean tempo.
- Spots and runs approach the target together. While units are locked, the goal is capped at 80 %.

The gap between spot and run is a designed safety margin (pZoom) plus ρ. Until now, nothing ever closed it except the slow run-rung. The **challenge run** (§3.6) closes it in one announced take, at the spots' own aim.

### 3.3 Clean and miss, per role

| Role | Clean | Miss |
|---|---|---|
| climb | The estimate rises (logistic update); the next ask follows it. Drills: `tempoStep` up. | The next ask is never above the missed tempo (`missBpm`). 2 misses → spot. 3 → stall run. Drills: `missGrade` → drop by severity (memory `miss-drop-by-severity`). |
| safe | The ladder streak +1; in-context evidence for every bar. | The next run of that block is never faster; each further miss steps it down; `runMiss` carries it to the next session (I7). |
| run-rung | After runStreak (2) clean runs: +runStep (4 %). | As safe. |
| challenge / challenge-run | Evidence at that tempo. A span: the ask continues from it. The challenge run: the ladder steps on from C (§3.6). | Nothing (I9). `chalCeil` is noted (`chalCeil.W` for the challenge run). |
| cold | Evidence, plus the cold record. | Evidence. The visit continues with miss-drop. |
| untimed | Counts a pass. | Counts a take. |

### 3.4 The goal

```
goal() = 80 % of the target   while units are locked AND this session may still open one
       = the target           otherwise
```

This is the code as it stands (owner 2026-12-10). Drills have no locked-material cap; their goal is the stage's target, raised by the stretch.

### 3.5 The whole-run ladder carries across openings (fixes In May, cause 3)

Today the ladder is keyed by bar range, so every opening restarts it.

**Rule:**
- The session keeps **one** whole-run ladder under a stable key: `sess.ladder.W = { bpm, streak, miss, earn, to }`. It always means "the whole open part"; `to` is the open end it was last played to. `chalCeil.W` and `runMiss.W` use the same stable key, and are cleared at an opening, because the whole has changed.
- **On an opening:** `W.to` becomes the new open end. `W.bpm` is kept; `W.streak` becomes `min(W.streak, 1)`. The first whole run after an opening therefore **holds** (it is asked at `max(safe ask, W.bpm)`, within the median cap) and **never steps up** over brand-new bars.
- **`W.earn`** counts clean whole runs for the earned part (`earnDone`) and the carry rule's runs over the whole part. It is **reset to 0 at every opening**, as the range-keyed streak was, so an earned part still needs 2 runs of the *new* whole (I6). `W.streak` only paces the run's tempo.
- **The reference set is unchanged:** the quantile and the median still run over the played bars of the block, each through its canonical estimate (`E(b)`), exactly as `runBpm` iterates today. New bars are **not** left out (an earlier draft did that; red team round 1 showed it makes the end run over unplayed bars faster). The median cap therefore includes new bars at their entry estimate. I12 is bounded by it.
- **Zoom runs** (sections) keep their range-keyed ladders as today. Only the whole run carries.
- **Sessions:** the ladder stays per session. The next session starts from the decayed estimates plus `runMiss.W` (I7), never from a stale ladder.

**In May replayed** (the 10:55 session):
- Today: 0–15@77 → 0–23@77 (new key, streak 1) → 77 (streak 2) → 80 → next 83.
- New rule: 0–15@77 (W streak 1) → opening → 0–23 holds at 77 (W streak 1, then 2 after the clean run) → 80 → 83.
- The gain is small, at most one run step per opening. This change is kept because it is a logic hole (a ladder that forgets itself), not for its minutes. In May's large gain is §5: 3 of its 8 units are copies.

### 3.6 The challenge run (the owner's answer to run-lag; fixes cause 2)

All tempos here are in log units, u = ln(♩ / target).

**The 70 % point of W, after the cap:**

```
P70(W) = min( goal() + 0.02 , Q_zoomQ{ μ_b : b ∈ W, played bars, canonical estimates } − w·logit(knobs.pClimb) )
```

This uses the learner's paced `knobs.pClimb`, not the raw constant.

**R-lag(W)** holds when all of these hold:
- Every unit is open, or this session can open no more (so `goal()` is the target and the 80 % cap is not binding). This keeps the challenge run out of In May's locked-cap sessions (red team B4).
- The last whole run of W this session was **clean**.
- `P70(W) ≥ u(lastClean(W)) + 2·runStep` (**threshold: Q2**), compared after the grid snap of C below.
- Every bar of W is learned and stable (`learnedBar`): played on an earlier day, its unit neither carried nor parked. Otherwise there is **no** challenge run (never a prefix: a clean prefix would set a floor for bars never played at C).
- The session is not in a slump (`sess.slump`).
- No challenge run of W was missed this session.
- The challenge-run slot is free. **Recommendation (Q1):** one challenge run per session, in its own slot, **not** counted in `CHAL_MAX`, because it is structure, not a surprise. It still keeps `CHAL_TAIL_MIN` (none in the session's last 5 minutes).

**Tempo:**

```
C = snapDown( min( P70(W), chalBpm(lastClean(W), npb(W), ceilNps(W)) ) )
```

- `ceilNps(W)` is the noted ceiling `chalCeil.W` converted to notes a second, as `chalBpm` expects.
- When the snap puts C under `lastClean·e^(2·runStep)`, there is no challenge run.

**Trigger:** decided after a clean whole run (A4 in §1.4). When R-lag holds, the challenge queued is the challenge run of W; the ⅓ draw (`chalDue`) stays for span challenges (**Q1**).

**The line (red team B1).** While R-lag holds, `gate()` returns a new kind, `{ k: 'chalRun', bpm: C }`, in place of `tempoRuns` / `tempoNext`:
- "Challenge next: the whole piece at ♩C" / "האתגר הבא: כל היצירה ב־⁦♩C⁩".
- The next whole run is the challenge at exactly C, so I5 holds with no carve-out.
- In the sweep's `harder()`, `chalRun` ranks above `tempoNext`.
- While an earned part is pending (`earn`), the gate line stays `earn` (it names run counts, no tempo); the challenge run is announced by its reason line only.

The reason line is "Challenge: ♩C · the whole piece" / "אתגר: ⁦♩C⁩ · כל היצירה", announced before the count-in (`chalLabel`).

**Clean (red team B2; the merged code's rule kept).**
- The take is evidence (`observe`).
- `W = { bpm: C, streak: W.streak + 1, miss: 0 }` (`recordChallenge`, `bps.ts:1362`). The next whole run steps from C, bounded by the median cap and the goal. A clean take never makes the line harder (I1): `chalRun` is followed by `tempoNext` at a higher tempo, or by the cap.
- It counts as **a run** for the cadence (`sinceRun = 0`, `sinceZoom = 0`), toward `W.earn`, and toward `lagRuns` when it covers the lagging bars. `takeNo` is unchanged, as the merged code has it (spacing is untouched).

**Missed:**
- Nothing changes: no ladder take, no `runMiss`, no `W.earn` or `lagRuns` change, no miss count (I9).
- `chalCeil.W` is set to C, so a later challenge run goes halfway to it.
- No second challenge run today.
- The next whole run is the one planned without the challenge (`tempoNext` / `tempoRuns` as before).

**The Minuet replayed** (the state after 11:20; all parts open, so the goal is the target):
- lastClean(W) = 91; Q25 = ♩107; P70 = 107 · e^(−0.068) = **♩100**.
- ln(100/91) = 0.094 ≥ 0.08, so R-lag holds.
- The challenge size at about 3 notes a second is ~24 %, which gives 113. That cap is not the binding one.
- **C = ♩100.** If clean, the next run is about ♩104 (capped by the median, ♩109).
- Today's ladder needs 3 clean runs to pass ♩100 (♩95, ♩99, ♩103), at about 2.4 minutes each.
- Against the owner's 105–107 isolated spots, ♩100 in context is ρ's 8 % below them, which is the designed relation, said on the screen as a challenge.

**In May:** at 11:06 the session's share of openings was used, so the goal was the target. lastClean 80, P70 = 89 · e^(−0.068) = 83, and ln(83/80) = 0.037 < 0.08. No challenge run; the normal ladder gives 83. In May's lag is causes 3 and 4, not 2.

**What "70 %" means (red team should-fix 6).** The aim is per bar: the lower-quartile bar's chance under the logistic estimate. It is not the chance that the whole run is clean; that is lower, and unknown, as it is for the safe run's "90 %". The owner played every one of the day's safe runs clean, so the joint model is pessimistic, but it is not calibrated.
- **Calibration:** log every challenge run's result.
- After 10 challenge runs on the owner's two accounts:
  - a clean share under 30 % means the challenge run is too hard, and the owner chooses between a higher R-lag threshold and a run-specific aim. A new aim would be a constant change, so it is the owner's decision.
  - a clean share over 80 % is a candidate to move the run-rung's own aim.
- Until then, nothing is tuned.

**Fit with the merged challenge module** (`c715ba33a`):
- Today, after a clean zoom run, `maybeChallenge` may queue a span challenge of the same run at `chalBpm(t.bpm)`, about +24 %. On a whole piece that is well past every spot; the Minuet would get ♩113.
- **Amendment (Q4):** a run (`t.zoom`) is never given the uncapped span jump. The whole run gets the challenge run; a zoom run (a section) gets no challenge.
- Span challenges on visits are unchanged.

## 4. Opening new material (one rule, every module)

### 4.1 The one idea

New material opens when the open material is **even enough and good enough**. It opens at most newMax times a session; the earned part and the carry rule are the exits (§1.3).

| Context | "Even enough and good enough" | newMax |
|---|---|---|
| Piece | Every open written bar's estimate reaches its need (`gateNeed`: the reference − δ, never rising across sessions) and the level ≥ eOpen | 2 + earned |
| By topic | The spiral's acquire: 2 clean takes in a key before the next key; promotion after `KEYS_TO_PROMOTE` | 1 |
| By key | The stage before passed (`isOpen`); harmonised rungs wait for the scale's A-3 | the session's `cap` |
| Workout | `pickBudget` ≤ 1 new | 1 |
| Licks / Encore | The key passed (3 clean at the goal) → `nextLickKey` / `keyOrder` | 1 at a time |

### 4.2 Copies open with their originals

Copies open at once and **never count** toward newMax or the balancing wait (§5.3). `opened` stays a prefix count. The open prefix extends through every pure-copy unit right after it whose originals are open (`syncRepeats`, which today only knows later passes of repeat signs). A pure-copy unit further on opens when the prefix reaches it, at once and for free.

**A teacher-set unit made only of copies** (red team should-fix 3): the teacher wins on segmentation. It is a segment of its own and may be visited, but it is not new material (it opens for free) and its evidence is the canonical bars'. The "never gets a visit" clause of I13 applies to engine-made units only.

In May:
- Units 8–11, 20–23 and 24–27 are pure copies.
- Unit 8–11 opens with 4–7.
- Units 20–23 and 24–27 open when 16–19 opens, because their originals (16–18, 15, 0–3) are then open.
- That leaves 5 openings, not 8. At newMax 2 that is ⌈4/2⌉ = 2 sessions instead of ⌈7/2⌉ = 4.

---

## 5. Repeated material: one identity for repeat signs, literal copies and every module

### 5.1 What "identical" means

```ts
// src/engine/practice/material.ts
matKey(notes, span): string  // canonical text of a span's notes, relative to its start
```

**What the key includes:**
- the bar lengths in beats;
- for every note: the hand (or string set), pitch (MIDI), onset and written duration, in 1/48 beat;
- grace notes and ornament realisations (as notes).

**What it leaves out:**
- dynamics, hairpins, accents, staccato and slurs, which are the music layer's own key (§5.4);
- written fingering, a printed hint that is never graded;
- the printed bar number and the repeat sign.

**The probe** (2026-12-10, every library piece):
- In May, whole-bar identity gives exactly the owner's list: 2, 8, 10, 24, 26 = 0; 3, 7, 9, 11, 25, 27 = 1; 12, 28 = 4; 19–23 = 15–18, 15; 29–30 = 13–14. That is 20 copies of 32 bars.
- Leaving out durations changes nothing in either piece.
- Copies whose marks differ: 0. Copies whose fingering differs: 0.
- Minuet: the repeat-sign copies (32), plus bar 10 = bar 2.
- Per hand, more matches appear. Minuet RH 8–13 = RH 0–5, with a different LH. In May LH: 28 copies.

**Durations are in the key** (the stages.ts `musicKey` leaves them out today). Held versus detached notes are different playing, and note length is graded (CLIMB-SYNC §9.2b). The probe shows this costs nothing on the two pieces.

**Recommendation:** dynamics out of the tempo identity, durations in (**Q5**).

### 5.2 The unit of identity: the bar for evidence, the phrase for segments, the pair for joins

```ts
canonOf(piece): number[]  // per played bar, the first played bar with the same matKey (itself if none)
```

**One map for evidence and opening.** `canonOf` replaces `firstCopies` as the source of `BpsState.canon`. Repeat-sign copies are a special case: their `w` is equal, so their notes are equal. The bar index `w` stays a fast path, but identity is decided by `matKey`. A 1st or 2nd ending is identical only if its notes are. **`firstCopies` stays** for its other user, `withoutRepeats` (playing the piece without its repeats, `repeats.ts:229`). That path cuts written repeats only, never literal copies, which are real bars of the piece.

**Evidence lives on the canonical bar.** `est[canon[b]]` holds it, exactly as `BpsState.canon` works today. Every take of a copy updates it, with one observation per canonical bar per take: the notes of both passes are summed, as `observe` does now.

**A join's identity is its pair** `(canon[a], canon[a+1])`.
- A join whose pair is already held by an open unit or join is a copy.
- A copy bar in a **new neighbourhood** (a pair not held yet) still makes its join a real segment to learn, because context matters at the seam.
- Example: In May bar 12 (= 4) comes after 11 (= 1). The pair (1, 4) is held by the seam 3–4, so it is a copy. Bar 28 (= 4) comes after 27 (= 1), the same pair, also a copy. Bar 31 (new) after 30 (= 14) gives a new pair, so it is a real seam.

**The phrase (unit or segment) is identical** when all its bars and all its internal pairs are copies. A copy segment:
- is never visited on its own;
- opens with its original;
- is never counted as new.

This is `Seg.copy` and `isCopyUnit`, generalised from "later passes" to "copies".

**Where the miss happened still matters to the learner.** A spot after a miss in a copy bar plays the bars where it happened, so the score cursor stays where the learner is. The *segment identity* and the evidence are the canonical one (no separate visit history). In the reason line, the bars are named with their printed numbers plus "(same as bars 17–18)" / "(כמו תיבות 17–18)" the first time a copy is played in a session.

**The whole run still plays every bar** in performance order. Identity only decides evidence and opening.

### 5.3 What sharing changes

**Evidence:** one estimate per canonical bar.

**Opening:**
- Copies open with their originals.
- Counts ("new bars", newMax, `earnShort`, `laggingBars`, the level's median over units) are over **canonical** bars and units only. Today's `level()` already leaves copy units out.

**Reading and by-ear credit** (SPEC-REPERTOIRE-READING §3.1):
- The first read of a copy is not a fresh sight-reading attempt.
- `flow.heardBars` and `reads` are keyed by canonical bars.

**Pre-stages:** `stages.preStageOf` uses `canonOf` units (not `sameMusic` chunks). A unit is past its untimed stages when its canonical original is.

**Repertoire and levels:** unchanged. A piece is credited per piece, so repetition inside it inflates nothing.

**Migration on read** (`writtenMigrate`, generalised as `canonMigrate`).

Red team B5: today's migration fires only when `canon` is absent. Every stored plan already has one (from `firstCopies`), so the owner's plans would never migrate. The trigger is therefore a version.

- **Trigger.** `BpsState.canonV` (absent = 1, the repeat-sign map). A plan with `canonV < 2` is migrated once; the result has `canonV: 2`.
- **Estimates, pooled conservatively.** For each canonical class: `μ = min` over the copies that have evidence, `v = max`, `t = max`. Taking the minimum never raises an ask on load, and never opens a part on load. A copy's lower estimate is kept, not thrown away.
- **`barNeed`.** Per canonical bar, the minimum over its copies (I8: a need never rises).
- **`carried` / `parkedTomorrow`.** A copy segment named there is replaced by the canonical segment holding its bars, so a stale carried copy can never sit unvisited and uncleared.
- **`segDays` / `segLastDay`.** Merged onto the canonical segment (union of days, latest day).
- **Run state.** `runMiss`, `ladder` and `chalCeil` keys are re-keyed (the whole run to `W`; section keys as they are). `sess.visit` and `sess.queue` are cleared, so the next take is planned again.
- **Opening.** The open prefix extends through copy units right after it (`syncRepeats`).
- **History** (`log`, `reads`, `flow`) is never rewritten. Only the maps that read it change.
- **The owner's In May plan** migrates to 12 canonical bars, and bars 20–23 share 16–18 and 15's classes. Under the minimum rule their estimates become the lower of each pair (for example, bar 20 and bar 16: min(92, 109) = 92). Pooling is conservative on purpose: the next clean takes lift the class quickly, because a copy's take now moves one estimate with all the evidence.
- **Pure and idempotent.**

### 5.4 Across modules (the same idea, not a piece rule)

**Identical** (full sharing: one evidence unit, one opening status):
- The same notes, hand split and key in two modules or two families. For example:
  - a lick rung in the key session and the same lick in Licks (today they are the same item id);
  - a ii–V–I voicing in the cadence library and the same voicing in a chart drill;
  - a scale ladder in By key and By topic.
- `achievement.comfortKey` becomes `matKey`-based: items with equal `matKey` share the **tempo memory** (`startBpm`, reached, the climb cap). The item id stays the storage key. **Pass records are not merged** (the frozen pass rule); whether identical items in two modules share a pass is **Q12** (recommendation: a pass on one counts for the other, the union, from the merge date on).
- This is the "one achievement memory" of memory `spiral-one-engine-two-axes`, made exact.

**Related** (prior carry only; never pass or opening sharing):
- a transposition (another key);
- the same shape in the other hand;
- another octave or position;
- on guitar, another string set;
- symmetric scales (`spiral.distinctKeys`) are a special case, already collapsed as *identical* only where the pitch classes repeat.
- The existing carries stay: `CARRY_KEYS` 0.85, `RETURN_SHARE` 0.9, `handPeers`, `passedElsewhere` (opens with a check).
- Memory `all-12-keys` keeps every key as its own material (**Q6**).

**The music layer** has its own key: the marks, per canonical bar. A copy with different marks keeps its own music-layer pass (`stages.musicOn`).

### 5.5 Gaming and holding back

- **Memoriser.** A copy is the *same* skill, so crediting it once is right. No unit is credited twice for one take, because there is one observation per canonical bar.
- **Held back.** A real learner is no longer held back by re-earning copies. This was the owner's "2–4× the clean takes" complaint.
- **Over-sharing risk.** Two bars with equal notes in different keys are not identical, because `matKey` holds absolute MIDI pitch. A copy in a different musical context still has its seams learned (§5.2).

---

## 6. Listening and its credits

Listening is a side action. It is available between takes in every module that has a model to hear.

- **Piece:** "Listen to the passage" between takes; "Listen to bar N" after a missed timed take (the bar as written, then as played; merged as `BarCompareButton`).
- **Drills:** "Show me". Under half right it is offered and never auto-played (memory `miss-drop-by-severity`).

**Credit:**
- A listen **before a passage's first read-through** (no timed or untimed take of those canonical bars yet) forfeits that passage's reading credit. The screen says so under the button, and the passage's first fresh take goes to the **by-ear** channel instead (SPEC-PROGRESS-MODEL §3A.2: fresh material only, weighted by first contact and complexity). Merged as `flow.heardBars`; it becomes keyed by canonical bars (§5.3).
- A listen after the first read changes no credit.
- **Tempo is never changed by a listen.** The take after a listen is the take the loop had planned (the I9 test, applied to listening: I16).
- A listen in a level test or promotion round is not offered.

---

## 7. Two layers: the old piece scheduler's fields

The plan still carries the classic coach's state next to `bps`. Inventory (grep, 2026-12-10):

| Field | Written by | Read by (outside the classic paths) | Fate |
|---|---|---|---|
| `chunks[].status` / `.tempo` / `.best` / `.cleans` | `balanced.syncChunks`, `balancedRep`, classic | `stages.ts` (`preStageOf`, `seedRepeatTempo`, `memoryOpen`, stage of plan), `summary.ts` (best per chunk), `excerpt.ts`, `repState.ts`, `ui/Pieces.tsx` (304–365, 875) | **Derive on read.** `chunkView(plan)` computes status, tempo and best from `bps` (opened, estimates) and the `log` (best clean per chunk). Stored chunks keep only `id`, `kind`, `from` and `to`, the segmentation that the `log` and `flow.chunks` reference. |
| `chunks[].recent` / `.fails` / `.downs` | classic | none outside coach.ts | **Delete** |
| `order` | `initPlan` | `stages.isBase`, `balanced.bases` | Keep (the unit order) |
| `cursor`, `upsInRow`, `repsOnCursor` | classic, `excerpt.ts` | none outside coach.ts and excerpt.ts | **Delete** with the classic loop |
| `totalUps` | classic | `pieceMerge.planStamp` (the merge tie-break) | **Replace** the stamp by `[last log at, log length]` (`totalUps` stays 0 on balanced plans already), then delete |
| `focus`, `loop`, `burst`, `warm`, `troubleQueue` | classic; `balanced` clears them; `stages.ts:469` `practiseFirst` writes `warm` and `troubleQueue` (called from `Pieces.tsx:1157`) | none on a balanced plan: bps never reads `troubleQueue`, so "Practise these bars" is **dead on balanced plans today** | **Delete.** `practiseFirst` calls `balancedFirst` (it exists) on a balanced plan; the sweep gets a driver step for it. |
| `spot` (+ `Spot`, `SpotStage`, the `spot*` events) | classic | `ui/Pieces.tsx:359` | **Delete**; the screen reads the loop's `spot` state (§1.2) |
| `trouble` | classic | `adoptBalanced` (a one-time seed) | Read once by `canonMigrate`/adoption, then **delete** |
| `fullRuns` | classic `recordRep` | `library/transfer.ts`, `stages.memoryOpen`, `repState` | **Derive** from the log (days with a clean whole run at the target), then delete |
| `done`, `maint` | classic | `reviewDue`, `continue.ts` | Keep. `maint` becomes the **review** state's schedule, run by the loop. |
| `backward` | `initPlan` | `isBalanced` | **Migrate** backward chaining onto the loop as a context parameter: the opening order runs from the last unit. Then the classic coach has no plan left to run. |
| `log`, `target`, `npb`, `barFloor`, `sections`, `phraseEnds`, `rep`, `reads`, `prior`, `day` | | | Keep (the source of truth and the shared fields) |

**`piece/coach.ts`'s classic machine** goes once `done` (the review state) and `backward` (a context) run on the loop. That is about 900 lines: `nextTask`'s classic branch, `spotRep`, `grow`, `rotateIfDue`, `openNext`, `startFocus`, `concentration`, `stepUpBpm`. `pieceSim.ts` and `repReadSim.ts` move to the loop.

**`stages.ts` `musicKey` / `sameMusic` / `repeatOf` / `seedRepeatTempo`** are replaced by `material.ts` `canonOf` (§5). The guard is a grep test: no `musicKey(` outside `material.ts`.

**Drill-side layers** (§2.2): `runRung.nextRungs` and the voice rung ladder move onto tempoRule's step and miss rules, with the rung grid kept as the voice profile's grid. The duplicated stall constants fold into one frustration ladder. This needs a profile per unit kind, not new values (**Q11**).

---

## 8. Mapping today's code onto the model, module by module

| Module | Today | Diverges from the model | Migration |
|---|---|---|---|
| Piece | bps + the classic coach for done and backward plans | run lag (§3.6); ladder per range (§3.5); copies only for repeat signs (§5); two layers (§7) | P1–P5 |
| By key | keyCoach: probe, coordination, warm → measure, climb on marks, challenge, stretch, thin click, closing visit | its decisions are not named as loop states; no shared identity for related items beyond `comfortStart` | P6 (decision labels), P7 (`matKey` in `comfortKey`) |
| By topic | coach + spiral: rubato, warm/cold, `climbFrom`, `missBpm`, plateau wave, returns, challenge | plateau (`PLATEAU_TAKES` → ceiling) and wave are a second stall ladder | P6, P8 (one frustration ladder) |
| Workout | the By topic coach on the key axis | none of its own | P6 |
| Licks | list ladder (`applyDrillTake` + `hfStep`), FSRS | **no cold or measuring take, no meet stage** for library licks | P8: the known-item cold take (warmUp.ts) and the meet rule (rubato.ts) apply as in By topic (**Q7**) |
| Encore | `keyStage` + list ladder | **no cold take** | P8 (as licks) |
| Jazz progressions | ordinary drill families in both coaches; `tuneLadder` per tune | no joins at chord changes (Q10); the form run has no challenge run | later (Q9, Q10) |
| Level test / promotion | one take per step; 3 cold takes | n/a: no climb. It uses the verdict and the cold take only. | none (it must not get challenges; I10 excludes it) |
| Voice | sung items outside the coach; `runRung`; `voicePasses` | a separate rung ladder and miss rule | P8: rung grid as the voice profile, tempoRule rules (Q11) |
| Guitar / bass | the same coaches with an instrument profile | none | none |

---

## 9. Acceptance: one invariant sweep for every module

`tests/pieceNoStall.test.ts` and `tests/drillsNoStall.test.ts` become **one** sweep, `tests/practiceNoStall.test.ts`. The two old files are deleted when it passes, and their replays move into it.

**Drivers.** One interface per module, each through the module's own app entry points (as both sweeps do today):

```ts
interface Driver { id: 'piece' | 'key' | 'topic' | 'workout' | 'jump' | 'licks' | 'encore' | 'voiceRun' | 'levelTest' | 'round';
  start(day: number, now: Date): void; next(): Ask; record(o: Outcome): void; line(): Line; state(): LoopState; }
```

**Profiles:** the union of the two sweeps plus the spec-check four:
- clean, mostly, ceiling, returning (existing);
- memoriser (perfect on material met before, the base rate on new);
- lucky-sloppy at p = 0.3 / 0.5 / 0.7.

**K and SAME_MAX** stay per context, from each module's constants (never hardcoded):
- piece: spotExit + 1 + runStreak;
- coaches: VISIT_TAKES + VISIT_EXTRA + 1;
- lists: LIST_RAISE_AFTER + 1.

**Invariants** (I1–I10 are today's, now over every module; I11–I16 are new):

| # | Invariant | Modules |
|---|---|---|
| I1 | A clean take never moves a goal away (no condition-line number gets harder right after it) | all |
| I2 | Within K clean takes something moves; never the same span at one tempo more than SAME_MAX times in a row; drills' TREADMILL folded in | all |
| I3 | A clean player reaches the target: piece within ⌈(U_canon − 1)/newMax⌉ + 4 sessions, **U counted in canonical units**; By key passes stages; By topic is promoted within 3 sessions; lists reach the target by session 2 | all |
| I4 | Misses never raise the tempo; 2 misses in a row lower, narrow or leave | all |
| I5 | The line names the engine's own condition and number; an announced tempo is the next take's | all |
| I6 | An earned part opens only under its line with its proof | piece |
| I7 | The run step-down is carried across sessions | piece |
| I8 | A bar's need never rises from one session to the next | piece |
| I9 | A missed challenge never lowers any later ask (the next take is the one planned) | all with challenges |
| I10 | An always-clean learner gets at least one challenge in every session of 15+ minutes with learned material; never in a level test or promotion round | all with challenges |
| **I11** | **Run lag.** Whenever R-lag(W) holds after a clean whole run (its full condition of §3.6: goal at the target, every bar of W learned, no slump, the slot free, none missed today), the next whole run of W is the challenge run at C, with ln(C / lastClean) ≥ 2·runStep, and the line said `chalRun ♩C` before it. The sweep also reports how often R-lag was blocked, and by which condition. | piece (later: the lick 12-key run, the form) |
| **I12** | **The ladder survives an opening.** The first whole run after an opening in the same session is asked at ≥ min(the last clean whole run before it, the block's median cap), unless the run before the opening missed; it never steps up over the new bars; and an earned part still needs 2 clean runs of the new whole (with I6) | piece |
| **I13** | **An identical unit is never re-earned.** (a) A unit whose bars and internal pairs are all copies of open material is open; it never counts toward newMax or the "new bars" line, and never gets a visit of its own. (b) No two estimates exist for one `matKey`. (c) The first take of a copy in context moves its canonical estimate. Checked on every library piece with copies (In May, Joplin, Für Elise…) and across modules: one lick id in Licks and the key session, one voicing in two families. | all |
| **I14** | **The priority order holds.** When two branches apply, the earlier one in §1.4 fires (the sweep logs `LoopDecision.branch`). Only the drivers that expose a branch are checked. | all |
| **I15** | **One learner action, one transition.** A table-driven test with the expected result written out per module (the table below §9), never "unless a parameter says otherwise". | all |
| **I16** | **A listen changes no tempo.** The take after a listen is the take planned before it. A listen before the first read moves that span's first fresh take to the by-ear channel and takes away its reading credit. | piece, drills with "Show me" |

**The I15 table** (expected result per learner action; "—" means the module has no such situation):

| Action | Piece | By key | By topic / workout | Licks / Encore | Voice run | Level test / round |
|---|---|---|---|---|---|---|
| Clean (climb) | next ask ≥ this one (or the visit ends) | ≥ one mark up, or stretch / thinner click at the target | +`tempoStep` (≥ 2 ♩) | goal rises after 2 clean | next rung | next step (no tempo) |
| Almost | the same or lower | hold; 3 in a row → one mark back | hold; 3 → ease | counts as half a fail | hold | a miss for the test |
| Miss, by severity | never above it; 2 in a row → narrow | `gradeDrop` by grade | `missBpm` by grade | `FAILS_TO_LOWER` → `dropNps` | 2 misses → rung down | section ends |
| 3 misses on one span | stall: run, then narrow, then park | today's limit | park as a weak spot | move on (`MOVE_ON`) | rung down | — |
| Challenge clean | evidence; ask continues from it | the pulse jumps to it | the slot's return point | `applyListTake`: the goal jumps | — (Q11) | — (never offered) |
| Challenge missed | the planned take, unchanged | the planned take | the planned take | `pending.back` | — | — |
| Listen | the planned take; credit rule (§6) | the planned take | the planned take | the planned take | the planned take | not offered |

**Replays.** These are the owner's real sessions, driven through the entry points with the logged outcomes:
1. **The Minuet, 2026-12-10, 11:07–11:21.** The state as stored before 11:07, then the 16 logged takes. Check:
   - after the clean run at 11:20, the next whole run is the challenge run at **♩100 ± 1** (the replay asserts `C` from the formula, not the literal number);
   - if it is clean, the following whole run is asked at ≥ C;
   - if it is missed, the next run equals the one planned without it (♩95 today).
2. **In May, 2026-12-10, both sessions.** Under `canonOf`:
   - units 8–11, 20–23 and 24–27 are copies;
   - the spans 8–11, 7–8, 20–23, 19–20 and 11–12 produce no visit of their own (I13);
   - the morning's 2 openings plus the copies they bring open 6 of 8 units' bars;
   - the 10:55 runs carry the ladder across the opening (I12: 0–23's first run ≥ 0–15's last clean ♩77, streak kept);
   - the number of sessions for a clean learner to reach every unit open drops from 4 to 2 (I3 with canonical U).
3. **In May morning (the existing replay, 24 takes at ♩77)** and the drills' A-major replay (`fixtures/drillReplay1209.json`) move over unchanged.

---

## 10. spec-check (`.claude/skills/spec-check`)

### Step 0, the resolution gate

`churn.py 7`:
- RECORD_MIN and RECORD_SHARE were each re-tuned twice.
- 12 of 721 commits re-opened a rule; 53 re-ran sims.
- Verdict: "diminishing returns likely".

This spec re-tunes **no** constant. Its changes and their numbers:

| Change | Learner-facing delta | Cost | Safety net? | Evidence |
|---|---|---|---|---|
| Challenge run (§3.6) | Minuet: the run reaches ♩100 in 1 take instead of 3 clean runs (≈ 5 min saved of a 25-min session, ≈ 20 %); costs one ≈ 2.4-min take per qualifying session | ≈ 1 agent-hour + the sweep | none: the run is the only whole-piece practice | owner log 12-10 |
| Copies (§5) | In May: 5 openings instead of 8, so 2 sessions instead of 4 to open everything; 42 % of the day's spot takes were on copies; 18 % of all library bars | ≈ 2 agent-hours | none: opening is the gate | owner log + library probe |
| Reference change from `canonOf` (§10.17) | In May's safe-run tempos move (pooled estimates) | re-run the sweep and `pieceSim` in P1 | the run ladder and step-down | declared, measured in P1 |
| Ladder carry (§3.5) | ≈ 1 run (≈ 1 min) per opening | ≈ 0.5 agent-hours | the ladder catches up anyway | owner log; **small**, but a logic hole: one key change |
| Two layers (§7) | none directly: it removes the class of bugs where the screen reads a field the engine no longer writes | ≈ 3 agent-hours | n/a | memory `no-two-layers` |
| The shared loop (§1.4, §2.2) | none directly; ends the per-module copies of the same rule | ≈ 3–4 agent-hours | n/a | owner rule 12-10 |

All the evidence is real data. None of these is intuition-only threshold tuning. The one new threshold (2·runStep for R-lag) is put to the owner (Q2).

### Step 1, the checklist

1. **Evidence unit.** The canonical unit (§5). Clean = the one verdict (`repClean`; drills' `missGrade`), unchanged.
2. **Pass rule.** Unchanged and frozen (`ladder.itemPass`, sessions ≥ 2 h apart). The loop's states are pacing, not passing.
3. **Memory vs skill.** Copies are one skill (§5.5). Freshness decay (SPEC-AREA-MEASURE §1.2) applies per canonical unit, so a re-played copy is not fresh.
4. **Take → tier → level.** Through the one engine (`creditOf`, `promote()`); the loop never scores.
5. **Ready → round → level.** Unchanged (SPEC-AREA-MEASURE).
6. **Challenge rises while rank lags.** Yes: the challenge run and span challenges are pacing; rank stays evidence-gated (memory `challenge-rises-without-rank`).
7. **Courses.** Keys, guitar and bass: all of it. Voice: the loop, with no challenge (Q11) and no untimed meet. Drums: the drill coaches as they are (no piece coach for drums; e-kit over MIDI). Ear: n/a, no tempo climb.
8. **Modules.** §2.1 is the module × parameter table. Games: n/a (no tempo climb; XP only).
9. **Inputs.** MIDI: everything. Mic: the piece coach on guitar and the mic follower; per-bar errors may be "not measured", in which case the take is whole-span evidence (`outcomeOf` already falls back) and the spot narrows by the worst bar only when measured. None: no timed loop.
10. **Beginner on day 1.** meet → new; the condition line shows the first opening condition, never a zero. In May's beginner sees "New material: bars 1–4", then the existing 'bar' or 'level' condition line with a real number (I5), never "0".
11. **Returner.** After 2 weeks: the cold take, `runMiss` carried, estimates decayed (D), the tomorrow-first queue. After 3 months: the same, and the decayed estimates pull asks down. No state is lost; the review state applies to done pieces.
12. **Strong player placed high.** Challenges and the challenge run let them jump; the earned part opens more than 2 parts in one session.
13. **Teacher view.** Unchanged (teacher marks override the units and the target; SPEC-PIECE §4). Copies follow the teacher's units: a teacher-set unit is never merged away, but its evidence is shared.
14. **Offline, reload, device switch.** `loopState` is derived, never stored, so a reload resumes the same state. The new fields (`sess.ladder.W`, `chalCeil`, `canonV`) live in `plan.bps`, which is stored and synced whole with the plan. The merge picks the newer plan by its stamp (`pieceMerge.planStamp`; no field-wise merge), so a session that moves to another device continues on the newer copy and its session state. `canonMigrate` is pure and idempotent.
15. **Gaming.**
    - Copies are credited once.
    - A lucky challenge run gives one take of evidence and a floor that one later miss steps down (I7).
    - Tiny sessions do not count toward the balancing wait (`qualifies`).
    - Listening first loses reading credit.
16. **Wrongly held back.**
    - Fixed: re-earning copies, run lag, ladder resets.
    - Remaining: mic learners without per-bar results, where the spot falls back to the unit (stated in 9).
    - An R-lag threshold set too high would only mean the ordinary ladder (Q2).
17. **Constants.** No tuned constant changes. The R-lag threshold 2·runStep is a **guess** (Q2), calibrated as §3.6 says. **Reference changes are declared** (red team should-fix 8): with `canonOf`, the run's quantile and median read pooled canonical estimates, so In May's safe-run tempos move. The sweep and `pieceSim` are re-run on P1 and their numbers reported before merging.
18. **Screenshots.** The new lines are the challenge-run reason line, the copy note "(same as bars 17–18)" and the review-run line. Each needs he + en at 390 and 320 px, with the longest data (bar ranges like "129–152", three-digit tempos, the longest piece title).
19. **One screen; text fits.** One line each; the existing `keepRanges` and isolate rules apply.
20. **No two layers.** §7 is the inventory and the delete list. Guard greps: `musicKey(` and `sameMusic(` outside `material.ts`; `upsInRow|repsOnCursor|troubleQueue` anywhere in `src`.
21. **Amended specs.** §12.
22. **Owner principles checked:**
    - `piece-coach-no-stall`, `piece-spot-fix`, `miss-drop-by-severity`, `rubato-then-tempo`, `pass-rule-freeze`, `unified-engines`, `no-two-layers`, `challenge-rises-without-rank`;
    - `all-12-keys` (transpositions are not identical), `spiral-one-engine-two-axes` (one achievement memory), `sessions-not-days`, `practice-feedback-short` (one line), `brief-before-task`, `hands-free-practice` (no clicks between takes: the challenge is announced, not asked).

### Step 2, adversarial simulation

This is a **build gate**, not run here: the rules are not built, and a simulation must use the real function. It is part of `practiceNoStall`:

| Profile | Rule | Gate |
|---|---|---|
| Memoriser | copies (§5) | A memoriser is no faster through *canonical* material than a fresh learner. Copies save the same takes for both, because they are the same skill. |
| Lucky-sloppy p = 0.3 / 0.5 / 0.7 | the challenge run | Clean challenge runs at p = 0.3 at most ≈ 0.4 of the time; a missed one costs nothing (I9). A lucky clean run's floor is stepped down by the next miss (I7, the step-down). |
| Returner | the ladder carry | The carry is per session only: a returner starts from the decayed estimate and `runMiss`, never from a stale ladder. |
| Genuine strong learner | the challenge run | Reaches the target sooner than today on the Minuet replay; never slowed (I3). |

### Step 3, the red team

One fresh-context round; its findings and the fixes are in §13.

---

## 11. Owner questions (recommendations first)

1. **Is the challenge run deterministic when the spots have outrun the run, with its own slot (one a session, outside `CHAL_MAX` 2)?** **Recommended: yes to both**, as structure, not chance; it keeps the last-5-minutes rule. Alternative: the shared ⅓ draw and the shared count.
2. **The R-lag threshold: the 70 % point at least 2 run steps (8 %) above the last clean run.** **Recommended: yes**, flagged as a guess. Below 2 steps, the ordinary ladder closes the gap in 2–4 runs.
3. **After a clean challenge run, the next whole run steps from C (the merged code's rule: the ladder's streak + 1), bounded by the median bar.** **Recommended: yes, keep it.** Holding at exactly C instead would need a new line kind, and a clean take would read as a step back.
4. **A challenge on a run is never the drills' uncapped jump (+24 % at ~3 notes a second = ♩113 on the Minuet); it is the challenge run, capped at the spots' level.** **Recommended: yes.**
5. **Identical = the same pitches, onsets, written durations and hand split; dynamics and fingering ignored for tempo (the music layer keeps its own).** **Recommended: yes.**
6. **A transposition, the other hand or another octave is related (a start-tempo carry) and never identical.** **Recommended: yes** (memory `all-12-keys`).
7. **Licks and Encore get the known-item cold (measuring) take and the untimed first stage, as By topic has.** **Recommended: yes.** One rule; it changes no constant.
8. **Per-hand identity (Minuet RH 8–13 = RH 0–5) credits only the hands-separate untimed stage, not the tempo.** **Recommended: yes.**
9. **The challenge run later for the lick 12-key run and for the form of a tune.** **Recommended: after the piece**, once the piece's numbers are in.
10. **Joins at chord changes for progressions (the seam ii→V as its own segment).** **Recommended: later, after measuring** whether progression misses cluster at the changes.
11. **Voice: no challenges, and `runRung` onto the shared step and miss rules with its rung grid as the voice profile.** **Recommended: yes** (sung timing first, memory `singing-timing-first`).
12. **Identical items in two modules (e.g. a voicing in two families): does a pass on one count for the other?** **Recommended: yes, the union, from the merge date on**; the tempo memory is shared either way. This touches pass records, so it is your call.

---

## 12. Amendments to other specs

- **SPEC-PIECE §2:** the loop's states replace the classic algorithm's description. §5's "classic" amendment (focus, the spot machine) becomes historical once P5 lands.
- **SPEC-CLIMB-SYNC §2:** the challenge run (§3.6) is the run instance of the challenge; §2.3's "no caps" does not apply to runs (Q4).
- **SPEC-REPERTOIRE-READING §3.1:** reading and by-ear credit keyed by canonical bars; the first read of a copy is not a fresh read.
- **SPEC-AREA-MEASURE:** freshness decay per canonical unit.
- **SPEC-COACH-2, SPEC-KEY-SESSION-2:** the decision labels (§1.2) name their states; no rule changes.
- **SPECS-INDEX:** a row for this spec (canonical, draft for owner review).

---

## 13. Red team, round 1 (fresh context, 2026-12-10)

A fresh agent with only this spec, the checklist and the code found 5 blockers, 11 should-fix and 8 nits. All are addressed in this version:

| Finding | Fix |
|---|---|
| B1: the challenge run vs the promised "next run at ♩X" (I5) | §3.6: `gate()` returns `chalRun ♩C` while R-lag holds |
| B2: a floor at C with streak 1 made the line harder (I1) and contradicted the merged code | §3.6: the merged rule kept (streak + 1, step from C); Q3 revised |
| B3: the ladder carry vs the earned part's run count | §3.5: `W.earn` separate, reset at each opening; `W.streak` capped at 1 at an opening |
| B4: R-lag checked before the 80 % cap | §3.6: P70 after the cap; R-lag requires the goal at the target |
| B5: migration never fires (every plan has `canon`) | §5.3: `canonV` version trigger |
| Migration details (`barNeed`, carried, days, keys, pooling) | §5.3 |
| `withoutRepeats` needs `firstCopies` | §5.2: kept for that path |
| Teacher units of copies | §4.2 |
| §1.4 did not match the code | §1.4 rewritten as the code's two decision moments, with 2 marked changes; I14 uses its own predicates |
| I11 false as written; prefix challenge | §3.6 conditions; no prefix; I11 restated |
| "70 %" is per bar | §3.6: stated, plus a calibration plan |
| I12 vs the median cap; new bars out of the reference | §3.5: no exclusion; the first run after an opening holds |
| Undeclared reference changes | §10 Step 0 and #17 |
| Cold take into the pass rule; pass merge | §2.2, §5.4, Q12 |
| I15 untestable | the I15 table |
| Challenge-run bookkeeping | §3.6 Clean |
| Nits: 3 runs not 4; nps units; log form; paced pClimb; stable W key; prefix wording; `practiseFirst`; spot location; level-test driver | fixed in place |

Per the lean process, a second round runs only if the owner's review or the build finds a blocker.

---

## 14. Build plan (agent-hours; my past estimates ran 4–7× long, these are the corrected ones)

Each step leaves the full suite and CI green, has a sweep, and gets one review round.

| Step | What | Agent-hours |
|---|---|---|
| **P1** | `material.ts` (`matKey`, `canonOf`, `relatedOf`); `bps` canon from `canonOf`; `isCopyUnit` / `Seg.copy` / `syncRepeats` generalised (§4.2, §5.2); `canonMigrate` with `canonV` (§5.3); a visit's played location kept apart from its canonical segment (`BpsVisit.at`, so a spot plays the printed bars where the miss was); `stages.ts` onto `canonOf` (delete `musicKey` / `sameMusic` / `seedRepeatTempo`); I13 + the In May replay | 3 |
| **P2** | Whole-run ladder `W` carried across openings; bars opened today out of the reference until clean in context (§3.5); I12 | 0.75 |
| **P3** | The challenge run on the merged challenge module: `chalRun` in `challenge.ts`, the `chalRun` gate kind and line, the stable `W` key, the run amendment (Q4); I11 + the Minuet replay | 1.25 |
| **P4** | Lines: the challenge-run reason line, the copy note, the review line; he + en screenshots at 390 and 320 px, critically reviewed | 1 |
| **P5** | Two layers: `chunkView`; delete the classic fields and machine; `backward` and `done` onto the loop; `pieceMerge` stamp; `fullRuns` derived; the grep guards | 3.5 |
| **P6** | `practice/loop.ts`: `LoopState`, `LoopDecision`, the branch names; every module returns its decision (labels only, no behaviour change); I14 | 2 |
| **P7** | `comfortKey` on `matKey`: identical items across modules share one record; I13 across modules | 1.5 |
| **P8** | One frustration ladder in tempoRule; the licks and Encore cold take and meet stage (Q7); voice `runRung` onto tempoRule (Q11) | 3 |
| **P9** | `tests/practiceNoStall.test.ts`: drivers for every module, the profiles, I1–I16, the replays; delete the two old sweeps | 3 |

**Total ≈ 19 agent-hours.**

**Order:**
- First, P1 → P2 → P3 (the owner's daily pain), with P9's piece part growing alongside.
- Then P4 and P5.
- Then P6 → P7 → P8 → P9 complete.

**Concurrency:** at most 3 heavy jobs (memory `max-two-heavy-agents`); never two full suites at once; paused while the owner practises on this laptop.
