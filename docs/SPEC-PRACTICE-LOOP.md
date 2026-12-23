# SPEC-PRACTICE-LOOP v1.3: one practice loop for every module that practises material at a tempo

Doc status: canonical — draft for owner review: one state model, one tempo model, one priority order and one material identity for the piece coach, drills By key and By topic, the daily workout, licks, Encore, jazz progressions, level-test takes, voice and guitar; owner answered 12 questions (Q1, Q2, Q4 rejected: v1.1 makes the challenge adaptive for every module); v1.2 weights the challenge's size by the starting speed and the complexity and audits every other factor (30 listed), 13 questions open on the challenge; v1.3 adds the learner's own tempo (§3.7, owner-approved, built) (2026-12-10)

**Why this spec exists.** On 2026-12-10 the owner said: "maybe the piece coach algorithm isn't defined to the end, and that's why all these errors keep happening". Later the same day he added: "We try to unify as much as possible. I don't want one mechanism for licks, another for pieces, and a third for jazz chord progressions. Everything must sit on the same idea and the same algorithm, maybe with some variables by context."

**v1.1 (2026-12-10, the same evening):** the owner answered §11. He rejected the fixed challenge rules (one a session, a fixed gate, a fixed size), so §3.6 is now one **adaptive challenge policy** for every module: how often, how big, and what a missed challenge measures.

**v1.2 (2026-12-10, later):** the owner said the jump must also depend on the starting tempo and the complexity, "as we've said several times", and that no parameter may be missing. §3.6.3 now weights the size by a composite difficulty at this tempo (notes a second × the instrument's scale × the material's tempo-free level on the one D scale). §3.6.4's error slope follows the same measure. §3.6.8 audits 30 factors, in or out, with a reason for each. I23–I24 are new, and §11.2 has 5 new questions (9–13).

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
| **challenge** | The adaptive policy (§3.6): on an eligible clean take, with a chance that grows with the time since the last episode, the clean rate, the streak, the learner's pace and (whole runs) the run's lag. | The episode's end: clean, a big miss, a localized miss (→ a spot visit next), or after ≤ 2 follow-ups. | Takes no clean-take slot; a missed challenge costs nothing (I9). | Strong evidence at that tempo; the ask continues from it; for a whole run the ladder steps on from C. | Graded (§3.6.4): a near miss → a follow-up strictly between the base and the challenge; localized → those units become the next spot, the rest credited (pieces); big → the planned take, the ceiling noted. Never lowers anything. | "Challenge: ♩107 · bars 1–64" / "אתגר: ⁦♩107⁩ · תיבות 1–64"; a follow-up: "Again a little slower: ♩103" / "שוב קצת לאט יותר: ⁦♩103⁩" |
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
| Challenges: no fixed count a session (v1's `CHAL_MAX` 2 is gone); `CHAL_GAP` normal takes between episodes, none in the last 5 min, `CHAL_FAILS` big misses a span a day | `challenge.ts` | The hazard keeps running; the next session | I10, I17, I21 |
| Drills: today's limit (`limit`), `STEP_TAKES` 6, plateau (`PLATEAU_TAKES`) | keyCoach / coach | The ceiling is noted and the visit moves on; the next session | drills I2, TREADMILL |
| Copies of open material | `syncRepeats` | Open with their originals, at once, without counting toward newMax | **I13** |

### 1.4 The priority order

The loop decides at two moments, and this is the order the code already has (`Bps.record` / `recordTake`, then `Bps.next`). The build names each branch (`LoopDecision.branch`) **without changing this order**, apart from the two marked changes. Red team round 1 found that an earlier draft of this list did not match the code.

**After a take** (`record`), in this order:
- A1. **The challenge's own outcome** (`recordChallenge`): a clean one is evidence; a missed one costs nothing.
- A2. **The miss rules on the visit**: far under "almost" or a miss at the floor → owe an untimed pass; 2 misses in a row → narrow; 3 → stall (a zoom run is queued, the 2nd stall narrows, the 3rd parks).
- **The floor rule** (owner 2026-12-11): 2 misses in a row with the last at the musical floor (a visit's span, or a run's block) are never a drop — the next take is an untimed pass of those bars; clean → in time again at the floor; 2 untimed misses, or a floor double-miss after it, → left for the session (parked; a run block not asked again) — once a session per segment and per run block (`tempoRule` `frustration` / `floorRescue`, sweep I26).
- A3. **The visit's end**: 3 clean in a row, or the cap; then the run cadence queues a zoom run (the day's first visit, every 2nd short visit, 8 takes without a run, a stall).
- A4. **A challenge episode** may be queued **first** in the queue (`maybeChallenge`; never when the line says "New bars: now"). **Change 1:** the adaptive policy (§3.6) decides: its hazard on an eligible clean take, its size from the evidence, and the graded follow-up after a missed challenge (the follow-up is queued first, ahead of every other take, until the episode ends).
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

The owner declined to change the climb *rate* on 2026-12-10, and decided on 2026-12-23 that the step after a clean take follows how clean it was: the ordinary step stays, a very clean take gets a bigger one, one only just clean a smaller one (SPEC-CLIMB-SYNC §9.2b). This spec says which aim each role uses.

### 3.2 The roles

| Role | Aim (success chance) | q | Cap | Used by |
|---|---|---|---|---|
| **climb** (visit, spot) | pClimb 0.7 | 0 (weakest) | `visitGoal` (the section's level, ≤ goal) | even, spot, join, new |
| **safe** (zoom run, day run, end run, stall run) | pZoom 0.9 | zoomQ 0.25 | goal + 0.02 | run (unannounced) |
| **run-rung** (the whole run's ladder) | from the ladder: the last clean run, +runStep after runStreak clean | — | median bar, goal + 0.02 | run |
| **challenge** (any span, a whole run included) | aimed at p_c = p0 − 0.5·ln m − β (§3.6.3) from the span's μ and σ | the span's (as climb / safe) | the soft minimum with the material jump Δ_M(ν_eff) (v1.2), a ceiling's bisection, 120 % of the target, a module cap | challenge |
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
| challenge (and its follow-ups) | Evidence at that tempo; the ask continues from it; a whole run: the ladder steps on from C (§3.6.5). | Graded (§3.6.4); nothing is lowered (I9). |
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

**v1.3 (2026-12-10, the owner approved it):** the learner's own tempo, §3.7. One shared `− ♩ +` control in every module that climbs a tempo; faster than the coach is a self-announced challenge through §3.6's grading, slower is practice only.

### 3.6 The adaptive challenge, one policy for every module (owner 2026-12-10)

**Owner, answering v1's Q1, Q2 and Q4 (all three rejected):**
- On frequency: "One per session is wrong. It depends on session length, the clean-take rate, the streak of clean takes, and the learning rate in this piece or the learner's in general … It can be a regular part of the practice routine."
- On size: "The 24 % jump depends heavily on the player's achievements, in this piece or in general, and on his pace."
- On a miss: "If someone got a +24 % challenge, everything before it was clean, and now he has 10 % errors, you can still stretch him by 14 %."

**The idea.** A challenge is a **measurement**. The loop asks one take above the working tempo, where the evidence says the learner might just hold it. It grades the answer: where the take broke, and by how much. Then it uses that answer: a jump, a closer second try, a spot, or nothing. In every case it costs no progress.

The policy lives in `src/engine/challenge.ts`. Every module calls it: pieces, By key, By topic, the workout, licks, Encore and progressions. Level tests, promotion rounds and voice never get one (approved Q11; a test measures).

Log units throughout: u = ln(♩ / target). The base `u_b` is the clean take the challenge follows. A grid step `st` is the module's smallest climb (`stepOf`, ≈ 4 %).

#### 3.6.1 What the policy reads (one record per module, `ChalEvidence`)

| Input | Piece | Drills (By key, By topic, workout, licks, Encore, progressions) |
|---|---|---|
| μ, σ: the span's 50 % point and its spread | the span's estimate: the weakest bar for a visit, the lower-quartile bar for a run (q as §3.2), with that bar's `sqrt(v)` | **new adapter** `chalEvidence(item)`: the shared `tempoEstimate` replayed over the item's stored take history (`drillItems` history: nps and verdict). This is the same estimator, not a second scorer. |
| m: learning rate | `BpsState.pace` (learnerRate `stepPace`) | the area's pace (learnerRate, the same book) |
| β: how recent challenges went | the learner's challenge calibration for this course area (§3.6.4) | the same |
| Ceiling | `chalCeil[span]`: the graded edge of the last missed challenge (≤ 30 days old) | `ceil` on the item (CLIMB-SYNC §2.4), now with its edge |
| Clean rate, streak | the session's last 10 timed takes; clean takes in a row on this span | the same |
| Speed and complexity (v1.2) | ν: the span's P80 window onsets × bpm / 60; λ: the span's tempo-free D (`pieceDifficulty`) | ν: `npsOf`; λ: `difficultyOf(…).D0` |
| Hard cap | 120 % of the target (v1.2) | Encore: its goal; others: 120 % of the target |

#### 3.6.2 How often: a hazard per eligible clean take

**Eligible** means all of these:
- The take just played was clean.
- At least 2 clean takes in a row on this span.
- At least `CHAL_GAP` (6) normal takes since the last challenge **episode** ended.
- The session is not in a slump (the existing rule: under 60 % clean in the last 10 timed takes).
- Not in the session's last `CHAL_TAIL_MIN` (5) minutes.
- Fewer than `CHAL_FAILS` (2) big misses on this span today.
- The module's own "learned and stable" gate (pieces: `learnedBar`, never on new, untimed, narrowed, carried or end takes).

An episode is one challenge plus its follow-ups (§3.6.3). So "never twice in a row without normal takes between" holds for episodes. The follow-ups are the owner's "try again a bit lower".

**The chance** that an eligible take turns into a challenge:

```
P = 1 − exp(−t / τ)          t = active minutes since the last episode ended (or since the session started)
τ = τ0 / (g_clean · g_streak · g_rate · g_lag · g_stuck)
g_clean  = clamp((r10 − 0.6) / 0.3, 0, 1)      r10: clean share of the last 10 timed takes (0 at the slump line, 1 at 90 %)
g_streak = min(1, streak / 4)
g_rate   = m                                    the learner's pace, 0.67–1.28
g_lag    = 1 + max(0, P70(W) − u(lastClean(W))) / runStep     whole runs only (v1's Q2 gap, now an input, not a gate)
           P70(W) = min(goal() + 0.02, Q_zoomQ{μ_b : b ∈ W} − w·logit(knobs.pClimb)): the run's 70 % point, the spots' aim
g_stuck  = 2 when the span is on a plateau, else 1      v1.2: the owner's "feels stuck" (memory key-session-must-develop)
           plateau = the module's existing stall signal: pieces `stall` on the span; drills PLATEAU_TAKES (3) takes at one
           tempo, or the item's working tempo not risen across its last 3 sessions
```

**v1.2 additions to eligibility:**
- **Not before the day's cold take.** The cold measuring take (pass rule, `coldCheck`) and the warm-up are never challenges, and no challenge comes before them. A challenge is warm evidence (memory `holistic-audit-2026-11-27`: warm-peak bias).
- **One gap across modules.** `CHAL_GAP` and the episode clock are kept per **material identity** (`matKey`, §5), not per module. A lick challenged in Encore is not challenged again in By key within the gap, and a ceiling found in one module holds in the others (one achievement memory, memory `spiral-one-engine-two-axes`).
- **Never on a variation's first take** (a dynamics lens, an approach lick, a new hand split: `VARY_SHARE`), nor on an untimed (rubato-stage) take.
- **A teacher can turn challenges off** for a lesson's items (§3.6.8, §11.2 Q12).

**Amendment (owner 2026-12-22, the key session went flat at Levels 6–8):**
- **Every rung, rotating ones too.** The key session let only its staged rungs (the scale, the harmonised rungs) take a challenge. Once those are known, from about the third session, every rung left is a rotating one, so there was none at all: 0 challenges in 25 sessions at Level 7, and about 100 clean takes a week turned away for that reason alone. A rotating rung has already moved to its next item, so the challenge is on the item just played, above its own raised pulse, and the rotation goes on after it. Never on an item only just met, nor on one done for today.
- **The clock is the session's.** `t` runs over all the blocks of a workout, with the gap and the episode count (`chalSessionStart`). Each block used to start its own.
- **A challenge still waiting when the run is left** (a jump to another axis, a saved run) is let go: its clean streak is over (I18, `dropPendingChallenge`).
- **A new item of a rotating rung opens at the learner's level** (`tempo/firstTempo.ts freshRunNps`: `levelStartBpm`, never under its written start). It opened at the written start: ♩40 for a Level 7 player. It still starts in free time.

- The draw is deterministic, as today (`chalDraw` of the session start and the take number < P), so a session replays.
- **A guarantee:** with no episode yet this session and `t ≥ 1.5·τ`, the next eligible take is one.
- **Struggling:** g_clean = 0 or a slump gives τ = ∞, so no challenge.

**Expected counts** for a clean learner at pace 1 (g ≈ 1, τ0 = 8 min, plus the 6-take gap of about 3 minutes): an episode every ~10 minutes. That is ~2 in 25 minutes and ~5–6 in an hour. A fast learner (m = 1.28) gets about a quarter more. A stretch at 70 % clean gets a third as many. Below 60 % clean it gets none.

This **replaces** `CHAL_P` (⅓), `CHAL_SURE` (the 4th eligible), `CHAL_MAX` (2 a session) and `CHAL_SECOND_MIN` (8 minutes), and v1's one-per-session challenge-run slot.

**Kept:** `CHAL_GAP`, `CHAL_TAIL_MIN`, `CHAL_FAILS` (now counting big misses only), and `chalWindowOk`'s tail rule.

#### 3.6.3 How big: evidence, weighted by the speed and the complexity (v1.2)

**Owner, on v1.1 (2026-12-10):** "The jump percentage also depends on the starting tempo and on the complexity, as we've said several times. Put that into the weighting, and make sure no other parameters are missing." In v1.1 the speed entered only as a maximum that bound neither example, and complexity did not enter at all. v1.2 makes both real inputs. §3.6.8 audits every other factor.

**Two sizes, one result.** Every challenge has two candidate jumps, both in log units above the base u_b:
- **the evidence jump** `Δ_E`: how far above the base the evidence says the learner might just hold it (v1.1's size, unchanged);
- **the material jump** `Δ_M`: how big a step this material allows at this speed, from one composite "difficulty at this tempo" `ν_eff`.

The challenge takes the **soft minimum** of the two. When one is much smaller, it decides. When they are close, both pull the size down.

```
-- 1. the speed at the base, in the app's speed measure (notes per second)
ν      = npb · bpm_b / 60                      npb: onsets a beat, both hands merged, chords once
                                               piece span: the 80th-percentile 4-bar window of the span (hop 2), as pieceDifficulty's windows
                                               drills, licks, Encore, progressions: npsOf(drill, bpm_b) / the phrase's onset rate
ν̂      = ν · 7 / NPS_REF[instrument]           the per-instrument speed scale (encore/difficulty.ts: piano 7, guitar 5.5, bass 4.5);
                                               piano-equivalent notes a second (memory top-tiers-decisions: each instrument its own standard)

-- 2. the complexity, tempo-free, in levels of the one difficulty scale (D: 700 + 90·Level)
λ      = (D_free − 700) / 90,  clamped 0 … 8
         piece span:  D_free = 700 + the 80th percentile over the span's windows of Σ_k W_k·φ_k   (pieceDifficulty windowParts,
                      the five tempo-free components shape, read, poly, voice, hands, at full weight g_k = 1)
         drills, progressions, licks, Encore:  D_free = difficultyOf(input, null, inst).D0      (encore/difficulty.ts; drills via drillInput)

-- 3. one composite: the difficulty at this tempo, as an effective speed
ν_eff  = ν̂ · (1 + η · λ / 8)                   η = 1 (guess): a level-8 texture counts as twice the speed

-- 4. the material jump: the existing speed curve, read at the effective speed
Δ_M    = ln(1 + 1.6 · stepCap(ν_eff) + 0.04)   stepCap = tempoRule.ts (20 % up to 2 nps, 12 % at 3, 7 % at 5, 4 % at 8)

-- 5. the evidence jump (v1.1, unchanged)
w_eff  = sqrt(w² + (3/π²)·σ²)
p_c    = clamp(p0 − 0.5·ln m − β, 0.30, 0.60)
Δ_E    = μ + w_eff · logit(1 − p_c) − u_b

-- 6. the weighting: a soft minimum
Δ      = (Δ_E^(−k) + Δ_M^(−k))^(−1/k)          k = 4 (guess); Δ ≤ min(Δ_E, Δ_M) always
u*     = u_b + Δ
```

**Why each choice:**
- **Notes a second, not ♩.** ♩100 in half notes and ♩100 in sixteenths are different speeds. The app already measures speed this way everywhere (`stepCap`, `tempoBand`, the tier tables).
- **The 80th-percentile window, not the average.** A run breaks at its hard bars. pieceDifficulty already rates a piece by its P80 window, so the challenge reads the same windows.
- **One complexity measure, the D scale.** Pieces (`pieceDifficulty` v3) and phrases, licks and drills (`difficultyOf`) are already rated on one scale, 700 + 90 per level, and both split it into a tempo-free part and a tempo part. The challenge uses **only the tempo-free part**, because the speed enters once, through ν. No new scorer.
- **Complexity as extra speed.** A dense, hand-together, many-voice texture breaks at a lower speed than a five-finger line. Multiplying the speed lets the owner-approved speed curve (`stepCap`) do the rest, with one new number (η).
- **A soft minimum, not a blend.** A precision-weighted blend of the two was tried on paper. It pulled In May's well-measured run up to ♩97, where the learner's own estimate gives about a 28 % clean chance, which overrides the evidence. The soft minimum never goes above either jump, so it can only make a challenge more careful.
- **The logistic width is not narrowed.** The brief suggested it. But w = 0.08 is the shared estimator's tuned width (`EST_DEFAULT`), so changing it changes every ask, not only the challenge. And with p_c > 0.5 a narrower width raises u*, so the size would stop being monotone. Speed and complexity steepen the **error slope** instead (§3.6.4), which is where a sharper break belongs.
- **p_c does not take complexity.** It would count it twice (Δ_M already shrinks).

Then the bounds, in order:
1. **The bisection under a known ceiling.** When this span's graded edge `u_e` (from a missed challenge at `u_m`) is under u*: `u* = (u_e + u_m) / 2`.
2. **The target cap (new, §11.2 Q10).** `u* ≤ ln 1.2` (120 % of the target: the pass rule's own margin line), and the module's hard cap where it has one (Encore: its goal; a teacher's assigned tempo: §3.6.8).
3. **A floor.** If `u* < u_b + 2·st`, there is no challenge: nothing harder to try than the normal climb.

v1.1's "J as the maximum" is gone. Δ_M is now inside the weighting, read at the effective speed.

**What the size grows with:** σ (explore what is not known); the gap μ − u_b; the pace m; β after challenges that went better than predicted.

**What shrinks it:** a faster base (ν); more complex material (λ); a slower instrument scale (guitar, bass); a fresh ceiling; β after misses; a learner at the edge (μ ≈ u_b).

**Worked: the Minuet's whole run after 11:20** (BWV Anh. 114, target ♩140):
- Base ♩91 (clean). Span P80 window: 1.50 onsets a beat, so ν = 1.50 × 91 / 60 = **2.28 nps** (v1.1 said "about 3"; that was wrong). Tempo-free P80 = 180 points, so **λ = 2.0**.
- ν_eff = 2.28 × (1 + 2/8) = **2.84**. stepCap(2.84) = 0.133, so Δ_M = ln 1.253 = 0.225 (**+25 %**).
- Evidence (unchanged): μ = ♩107, σ = 0.09, w_eff = 0.094, so Δ_E = 0.181 (**+20 %**).
- Δ = (0.181⁻⁴ + 0.225⁻⁴)^(−¼) = 0.166: **♩107 (+18 %)**. v1.1 gave ♩109; the material now pulls it down two marks.

**Worked: In May's run** (11:06, target ♩96, timing "flexible"):
- Base ♩80. Every window is 1.0 onsets a beat, so ν = **1.33 nps**. Tempo-free P80 = 49 points, so **λ = 0.54**.
- ν_eff = 1.42: under 2 nps, so stepCap is at its top (20 %) and Δ_M = ln 1.36 = 0.307 (**+36 %**).
- Evidence: μ = ♩89, σ = 0.076, so Δ_E = 0.125 (**+13 %**).
- Δ = 0.124: **♩91 (+13 %)**. A slow, simple piece: the material allows far more than the evidence, so the evidence decides. Same as v1.1.

**Fast or dense against slow and simple, with the same evidence** (μ − u_b = 0.20, σ = 0.08, p_c = 0.45, so Δ_E = +24.4 % in every row):

| Material | ν (nps) | λ | ν_eff | Δ_M | Challenge |
|---|---|---|---|---|---|
| Very slow, plain | 1.0 | 0 | 1.00 | +36 % | **+22.9 %** |
| Slow and simple (In May-like) | 1.5 | 0.5 | 1.59 | +36 % | **+22.9 %** |
| Moderate, Level 2 texture (Minuet-like) | 2.3 | 2.0 | 2.88 | +25 % | **+20.4 %** |
| Fast scale, piano | 6.0 | 1.0 | 6.75 | +12 % | **+11.6 %** |
| Same fast scale, guitar (scale 5.5) | 6.0 | 1.0 | 8.59 | +10 % | **+9.8 %** |
| Fast and dense (Level 5 texture) | 6.0 | 5.0 | 9.75 | +10 % | **+9.5 %** |

So with identical evidence, a fast or dense passage gets less than half the jump of a slow, simple one. The size is flat under 2 nps (stepCap's top), never rising. A script checked monotonicity over ν 0.5–12 and λ 0–8: never rising in either.

#### 3.6.4 Grading a missed challenge

Each take that comes back from a challenge gets these measures:
- `e` = wrong notes ÷ notes of the take (per-note result, `barErrors` / `barNotes`).
- `L` = the share of the wrong notes inside the worst window of 2 neighbouring units. This is the same window the piece's spot accuracy uses.
- `N_w` = that window's share of the notes.
- `s` = the error slope: the share of notes that go wrong per log unit of tempo above the learner's clean edge. Two graded points of one episode measure it (below). Before that, the starting value depends on the material (v1.2): `s = s0 · clamp(sqrt(stepCap(3) / stepCap(ν_eff)), 0.7, 1.6)`, with s0 = 1.2 at 3 nps (about 12 % wrong notes for every 10 % above the edge). Fast or dense material breaks more sharply, so its slope is steeper: 0.95 at 1.5 nps, 1.2 at 3, 1.79 at 6. This is where the "narrower width" for hard material belongs (§3.6.3).
- `e` on a **microphone** take (guitar, bass, acoustic piano): `e' = max(0, e − e_mic)`, with e_mic the input path's false-wrong rate. It is measured from the device's calibration takes (device settings, per input); until measured, 0.03 (guess). MIDI: e_mic = 0.
- **Timing on an uncalibrated output path** (for example the owner's Bluetooth route, about 170 ms, memory `owner-setup`): when the device has no latency calibration for the current output, a timing-only failure is graded by its notes only. It never sets a ceiling and never counts as a big miss.
- **A flexible piece** (library `timing: 'flexible'`, In May): the same. Its challenge takes are graded on notes and continuity, not on steady pulse.

**The clean edge** estimated from one graded take: `u_edge = u_c − e / s`.

| Outcome | Condition (first match) | What happens |
|---|---|---|
| **Clean** | the verdict is clean | The existing path: evidence at u_c (the estimate jumps); the ask continues from it; a ceiling at or under u_c is cleared. The episode ends. |
| **Big miss** | stopped, or acc < 0.5, or `u_edge ≤ u_b + st` (the edge is no higher than the base) | The planned take comes next, unchanged (I9). No evidence. The ceiling is set: `chalCeil = { u_m: u_c, u_e: max(u_b, u_edge) }`. It counts toward `CHAL_FAILS`. The episode ends. |
| **Localized miss** | `L ≥ 0.6` and `N_w ≤ 0.35` | **Piece:** every unit outside the window with no wrong note is observed **clean at u_c**, which is real per-bar evidence. The window's units get no evidence (never lowered) and are queued as the next visit (a spot at their own climb ask, `why: 'spot'`). **Drills** (one evidence unit per item): no evidence; the screen marks the notes (the drills' spot, `CoachNext.spot`); the next take is the planned one. The ceiling stays. The episode ends. |
| **Near miss** (spread) | otherwise | A **follow-up** challenge at `u_f = clamp(u_edge, u_b + st, u_c − st)`, announced like a challenge ("Again a little slower: ♩X" / "שוב קצת לאט יותר: ⁦♩X⁩"). **Piece:** the units with no wrong note are observed clean at u_c (as in the localized case). |

**Follow-ups** (at most N = 2 per episode; each is graded with the same table):
- **Clean:** evidence at u_f; the ask continues from it. The episode ends.
- **A spread miss again with `e₂ < e`:** the episode's two graded points measure the slope, `s = (e − e₂) / (u_c − u_f)`, and the next follow-up goes to `u_f₂ = clamp(u_f − e₂/s, u_b + st, u_f − st)`. This is a secant step: a bisection that uses the miss size.
- **`e₂ ≥ e`** (no better at the slower tempo, so the errors are not tempo-driven): the episode ends. This is a big miss for the ceiling, and the measured slope is not kept.
- **Timing-only failure** (acc ≥ 0.9, timing not ok): there is no error size, so the follow-up is a plain bisection, `u_f = (u_b + u_c) / 2`.
- **After N follow-ups,** or a probe within one step of the base, the episode ends and the planned take resumes. The lowest missed tempo and the last edge become the ceiling.

**The owner's example, reproduced** (v1.2: at ν_eff = 3 nps, where a +24 % challenge is the material jump, s = s0 = 1.2):
- Base B, all clean. Challenge +24 %, so u_c − u_b = ln 1.24 = 0.215. It comes back with e = 0.10, spread.
- u_edge = u_c − 0.10 / 1.2 = u_b + 0.215 − 0.083 = u_b + 0.132, so **the follow-up is at B × e^0.132 = B × 1.141: +14 %.**
- It lies strictly between base and challenge.
- If the +14 % take then has 4 % wrong: s = (0.10 − 0.04) / 0.083 = 0.72, and the second follow-up is at B × e^(0.132 − 0.04/0.72) = **B × 1.079 (+8 %)**.
- The big-miss line for this jump: e ≥ 1.2 × (0.215 − 0.039) = 0.21. That is about 79 % right, close to miss-drop's 75 % "two" band.
- **The same miss on other material** (v1.2): +24 % with 10 % wrong gives a follow-up at **+11.6 %** on slow, simple material (1.5 nps, s = 0.95) and **+17.3 %** on fast material (6 nps, s = 1.79). The same error share means less on fast material, where errors climb quickly with tempo, so the edge sits closer to the challenge. (A +24 % challenge on fast material would itself be rare: its Δ_M is about +12 %.)

**The Minuet run at ♩107 (v1.2) with 5 % wrong, spread:** s = 1.16 at ν_eff 2.84, so the follow-up is at 140 × e^(ln(107.4/140) − 0.05/1.16) = **♩103**. That is close to the owner's "fun, challenging" ♩105 from the same session.

**The calibration term β** (per learner and course area; stored with the learner-rate book, synced):
- After each episode, y is the share of the jump that held: 1 for clean; `(u_edge − u_b)/(u_c − u_b)` for a near miss, using the last follow-up's result; the clean-notes share for a localized miss; 0 for a big miss.
- The update: `β ← clamp(β + 0.2·(y − p_c), −0.15, 0.15)`.
- A learner who keeps beating the prediction gets bigger challenges, and one who keeps missing gets smaller ones. This is the owner's "achievements in general"; μ and the ceiling are "in this piece".

**A challenge never costs progress:**
- No evidence is ever lowered by one.
- No miss counter, `runMiss`, `lagRuns`, ladder streak or `W.earn` changes on a missed challenge or follow-up.
- After an episode, the next normal take is the one planned before it (I9).

#### 3.6.5 The challenge on a whole run (replaces v1's "challenge run" gate)

- A whole run is a span like any other. Its μ is the lower-quartile bar's.
- Its frequency gets `g_lag` (§3.6.2), so a run the spots have outrun is challenged sooner. v1's 2-step gate is now this input (v1 Q2 rejected).
- Its size is §3.6.3. There is no cap at the spots' level (v1 Q4 rejected): the Minuet gets ♩107 (v1.2; ♩109 in v1.1 before the material weighting).
- A clean challenge run steps the ladder on from C (`streak + 1`, the merged rule; Q3 approved).
- Its localized miss queues the failing bars' segment as the next visit. Its near miss gets a whole-run follow-up (≈ 2.4 minutes on the Minuet; it still counts within N).
- It counts as a run for the cadence (`sinceRun`, `sinceZoom`), and toward `W.earn` and `lagRuns` when clean (red team should-fix 11). A zoom run (a section) is a span like any other.

**The line (red team B1, kept):** while a whole-run challenge or follow-up is **queued**, `gate()` returns `{ k: 'chalRun', bpm }`: "Challenge next: the whole piece at ♩C" / "האתגר הבא: כל היצירה ב־⁦♩C⁩". The announced take is the next take, so I5 holds. `chalRun` ranks above `tempoNext` in the sweep's `harder()`.

#### 3.6.6 One policy, every module

| Module | Span challenged | Localization unit | Per-unit credit on a miss | Hard cap |
|---|---|---|---|---|
| Piece | the visit's span or the run | bar (window of 2) | yes (per-bar estimate) | 120 % of the target |
| By key / By topic / workout | the item in its key | bar of the item's notation (one-bar items: no localization) | no (item = unit) | 120 % of the target |
| Licks | the lick in its key | bar | no | 120 % of the target |
| Encore | the phrase in its key and hand | bar | no | the plan's goal |
| Progressions / voicings | the progression or voicing item | chord (each change) | no | 120 % of the target |
| Level test, promotion round, voice | — | — | — | never offered |

The drills' existing challenge outcome paths (`keyCoach` pulse jump, `spiralChallenge`, `applyListTake`'s `pending.back`) become the policy's "clean" and "planned take resumes" branches. The follow-up is new to them too: the same table.

#### 3.6.7 Calibration (the new numbers are unknowns)

The new values, all **guesses**:

| Value | Meaning | Guess |
|---|---|---|
| τ0 | the hazard's time constant | 8 min (the old second-challenge minute) |
| p0 | the aimed clean chance | 0.45 |
| s0 | the error slope | 1.2 |
| N | follow-ups per episode | 2 |
| L0, N_w | localization thresholds | 0.6 / 0.35 |
| β step and bound | the calibration term | 0.2 / ±0.15 |
| 1.5·τ | the guarantee | 1.5 |
| η | complexity as extra speed (v1.2) | 1.0 |
| k | the soft minimum's sharpness (v1.2) | 4 |
| s's speed factor | `sqrt(stepCap(3)/stepCap(ν_eff))`, clamped | 0.7 … 1.6 |
| e_mic | a microphone path's false-wrong rate, until measured | 0.03 |
| g_stuck | the hazard's boost on a plateau | 2 |
| target cap | the largest challenge, as a share of the target | 1.2 |

**Sim (tests/practiceNoStall's drivers plus learnerRateSim's learners, extended with a true edge and a true error slope per learner):**
- Measure:
  - the edge estimate's error after one or two graded probes, against the true edge;
  - minutes to the target;
  - the share of challenges clean (aim 35–55 %);
  - the longest run of misses;
  - episodes per session by length.
- Grid: τ0 ∈ {5, 8, 12}, p0 ∈ {0.35, 0.45, 0.55}, s0 ∈ {0.8, 1.2, 1.6}, η ∈ {0.5, 1, 2}. k stays 4 (it only shapes the corner). At most 2 rounds (agent timebox).
- **v1.2: the sim learners need a true break that depends on the material.** Each simulated learner gets a true edge and a true slope per item, with the slope rising with ν_eff, over a material grid: ν ∈ {1.5, 3, 6} nps × λ ∈ {0.5, 2, 5}. Measure the clean share of challenges **per cell**. The aim is that it stays in 35–55 % in every cell, not only on average. If fast or dense cells come out far under it, η rises; if far over, η falls.
- **Gate:** no setting may cost an average learner more than 5 % in minutes to the target. learnerRateSim found that "more challenges helped no one" on that measure; the owner's reason is how practice feels (not stuck), which a sim cannot score. So the sim decides **do no harm**, and the owner's logs decide the rest.

**The owner's logs:** every episode is logged (`chalLog`: p_c, u_b, u_c, e, L, the outcome, the follow-ups).
- After 20 episodes on his two accounts:
  - the clean share against the predicted p_c moves p0;
  - the measured two-point slopes give the median s, which replaces s0;
  - episodes per hour against his own sense of "stuck" moves τ0.
  - v1.2: the clean share split by speed band (`tempoBand` T1–T2 / T3–T4 / T5+) and by λ (under 2 / 2 and over) checks η on real takes. If one band's clean share is more than 15 points off the others, η moves one grid step.
  - v1.2: e_mic from the guitar and bass calibration takes, once there are 20 microphone episodes.
- Each change is one constant; tests read the constants (memory `pass-rule-freeze`).


#### 3.6.8 Every factor, in or out (v1.2 audit)

The owner asked that no parameter be missing. Each plausible factor is listed here. **In** means it has a term in §3.6.2–§3.6.4; **out** means it is deliberately left out, with the reason. Where it enters: **F** = how often (the hazard and eligibility), **S** = how big, **G** = grading a miss.

| # | Factor | In / out | Source in the code | Enters | Term and why |
|---|---|---|---|---|---|
| 1 | **Base speed** | **In** | `npsOf` / the span's P80 window onsets × bpm / 60 | S, G | ν → ν_eff → Δ_M (`stepCap`), and the error slope s. The owner's "starting tempo". |
| 2 | **Complexity** (texture, reading, voices, hands, ornaments, leaps, stretch) | **In** | pieces: `pieceDifficulty.windowParts` (shape, read, poly, voice, hands); drills, licks, Encore, progressions: `difficultyOf(…).D0` (`drillInput`, `phraseInput`) | S, G | λ → ν_eff = ν̂·(1 + η·λ/8). One scale (D, 700 + 90·Level) for every module. Ornament **rates** and leap **rates** are tempo terms of D; they enter through ν (more notes a second), not λ, so nothing is counted twice. |
| 3 | Density (notes a beat, chords) | In, via 1 | npb = onsets a beat (chords once); chord size is D's `shape` | S | Notes a beat turn ♩ into speed; chord size is complexity. |
| 4 | Hand: RH, LH, together | In, via 1–2 and the evidence | a hands-separate span's own onsets and D (D's `hands` component, `pianoCost`) | S | A hand alone has fewer notes a second and a lower λ, so a bigger jump. The weaker hand needs no term of its own: its spans have their own μ. |
| 5 | **Instrument** | **In** | `NPS_REF` (piano 7, guitar 5.5, bass 4.5) | S | ν̂ = ν·7/NPS_REF: each instrument's own speed standard (memory `top-tiers-decisions`). Voice never gets a challenge (Q11). |
| 6 | **Input: MIDI or microphone** | **In** | the take's input path; device calibration (memory `device-settings`) | G | e' = e − e_mic: a detector's false wrong notes must not look like a near miss. |
| 7 | **Output latency** (Bluetooth ≈ 170 ms, memory `owner-setup`) | **In** | the device's latency calibration for this output | G | Uncalibrated output: timing-only failures are graded by notes only and never set a ceiling (§3.6.4). Not the size: latency does not change what the fingers can do. |
| 8 | Meter | Out | — | — | It changes nothing once speed is notes a second. |
| 9 | Subdivision | In, via 1 | npb | S | Sixteenths at ♩80 are a different speed from quarters at ♩80. |
| 10 | Swing | Out | the analyzer's swing tolerance | — | It affects the timing judgement, which already has its own tolerance; at a fixed ♩ the notes a second are the same. Revisit if challenged swing takes fail on timing more than straight ones (`chalLog` split). |
| 11 | **Rubato / flexible piece** | **In** | library `timing: 'flexible'`; the rubato stage | F, G | No challenge on an untimed take. A flexible piece is challenged on notes and continuity, not on steady pulse (§3.6.4). |
| 12 | Click density (sparse click, 2&4, 1 only) | Out of the size; logged | the take's click setting | — | The evidence μ is built from takes under the learner's own click setting, so it already reflects it. `chalLog` stores the click so the calibration can split by it. A challenge never changes the click. |
| 13 | **The item's stage** (untimed first, hands separate, tempo ladder) | **In** | `rubatoStage`, the stage of the item | F | Only timed takes are eligible. A hands-separate stage is its own span (its own ν, λ, μ). |
| 14 | **Target and the musical ceiling** | **In** | the target tempo | S | New cap: a challenge never goes above 120 % of the target, the pass rule's own margin line (§11.2 Q10). A tempo marking (Allegretto, …) is not used: the target already is the musical choice. |
| 15 | The musical floor | Out | `floor` | — | A challenge only goes up from the base, and every follow-up stays above the base (I19), which is at or above the floor. It never binds. |
| 16 | **Cold or warm** | **In** | `coldCheck`, the warm-up | F | Never a challenge before the day's cold take or on the warm-up (§3.6.2). Challenge results are warm evidence and never feed the pass rule's cold take. |
| 17 | Time since last practised (forgetting) | In, via the evidence | `tempoEstimate`: FSRS-like forgetting lowers μ and grows v a day | S | After a break μ is lower and σ larger: the estimator already does it. A second term would count it twice. |
| 18 | The learner's level, and the item's level above it | Out | — | — | The gap shows in μ (where the learner breaks on **this** item), σ and β. The eligibility needs 2 clean takes in a row, so there is always some evidence. A level term would count it twice. |
| 19 | **Learning rate: per item or global** | **In, global (per area)** | learnerRate `pace` m | S, F | p_c and the hazard use the area's pace. Per item: out, because one item has too few points, and its own climb is already in μ. |
| 20 | **Challenge history across modules** | **In** | β (per learner and course area), the ceiling (per `matKey`) | S | One β for the whole course area, shared by pieces and drills (one engine). A ceiling found in one module holds in all. |
| 21 | Fatigue late in a session | Out as a clock term | `CHAL_TAIL_MIN`, r10, the slump rule | F | Fatigue shows up as falling clean takes, which g_clean and the slump rule already read, and the last 5 minutes are closed. A minutes-based fatigue term would contradict the owner's "more challenges in long sessions". |
| 22 | **The same item just challenged in another module** | **In** | the episode clock per `matKey` | F | `CHAL_GAP` counts across modules (§3.6.2). |
| 23 | **Identical material** (copies) | **In** | `canonOf` (§5) | F, S | Copies share μ, the ceiling and the gap: a challenge on bar 2 counts for its copy at bar 10. |
| 24 | **A teacher-assigned tempo** | **In** | the lesson object (SPEC-TEACHER-CLASS) | S, F | The teacher's tempo is the target, so the 120 % cap is read from it. A teacher can switch challenges off for a lesson's items (§11.2 Q12). |
| 25 | **The owner's "feels stuck"** | **In** | the stall / plateau signal | F | g_stuck = 2 halves τ on a plateau (§3.6.2). The size is unchanged: a plateau means a challenge is due, not that a bigger one would hold. |
| 26 | The key (12 keys, a new key) | In, via the evidence | the cross-key carry (`CARRY_KEYS` 0.85) in the item's evidence | S | A new key starts from a carried, uncertain μ (larger σ); nothing more. |
| 27 | A variation (dynamics lens, approach lick, hand split) | **In** | `VARY_SHARE` | F | Never on a variation's first take. |
| 28 | The span's length (a 2-bar spot or a 2.4-minute run) | Out of the size; in F through time | — | F | The hazard runs on minutes, so a long run is challenged no more often per minute than a spot. Length does not change what holds at a tempo; the P80 window (1–2) does. |
| 29 | Error kind (wrong notes, timing only, a stop) | **In** | the take result | G | The grading table: a stop is a big miss; timing only → plain bisection; wrong notes → e, L, N_w. |
| 30 | Time of day, the day's minutes so far | Out | — | — | No evidence that it matters beyond fatigue (21). |

**Missing factors the audit found and added in v1.2:** 6, 7, 11, 14, 16, 20 (shared across modules), 22, 24, 25, 27. Before v1.2 these were either absent or left to chance.

### 3.7 Own tempo (owner 2026-12-10, v1.3)

**The control.** One shared `− ♩ +` control (`src/ui/OwnTempo.tsx`) in every module that climbs a tempo: pieces, By key, By topic, the daily workout, licks and Encore. It is used between takes, never during one. Each tap moves one metronome mark (the Maelzel marks, `MAELZEL`, carried on past ♩208 in steps of 8: `OWN_GRID` — fast pieces and the key session's note values ask over the dial's top). The choice is kept as a number of marks above (+) or below (−) the coach's ask, so it follows the coach as the coach moves, and it holds across items and keys. It persists, take after take and across a reload, until the learner taps "Coach's tempo". Hands-free keeps working: no click is needed between takes. The ♩ is written with the shared `tempoMark`.

**One engine path** (`src/engine/challenge.ts`, `ownResolve`): the coach's ask, the marks and the module's target give the take's tempo and its kind.

| Kind | When | What the take counts as |
|---|---|---|
| coach | no choice, or the take is not a plain working take (untimed, probe, warm-up, a coach's challenge or follow-up, a variation) | the coach's take, unchanged |
| measure | a measuring take is due (drills: the day's cold or measuring take, `coldCheck`; pieces: the session's first visit) | the coach's tempo; one line says so: "Measuring take: the coach's tempo." / "טייק מדידה: בקצב של המאמן." The pass rule is unchanged. |
| fast | above the coach's ask | a **self-announced challenge**: §3.6.4's grading (`chalGrade`), with no follow-up (the tempo is the learner's) |
| slow | under the coach's ask | practice at that tempo only |

**Faster than the coach.**
- The cap: 120 % of the module's one target, the one the strip shows and the challenge cap reads (`ksTargetNps` in the key session, the piece's target, the item's target, Encore's goal). `+` stops there.
- A clean take is strong evidence: the module's clean-challenge path runs (the piece's estimate at that tempo; the drills' clean take and its climb from it; a list run's "that's your level now").
- A miss is graded (e, L, N_w, the edge) and costs nothing: no evidence lowered, no miss counted, no ladder step, no `CHAL_FAILS`. The planned take resumes. A big or near miss may set the span's ceiling (it only bounds the coach's later challenges).
- It does not consume the hazard's episode (`had`, the hazard clock), but it counts for the `CHAL_GAP` spacing (`chalOwnEnd`): the coach waits 6 normal takes before its own challenge.

**Slower than the coach.** Always allowed (down to the lowest mark, ♩40). The take counts as practice: time, takes, the channel. It never raises a level: no clean tempo, no ladder streak or goal step, no estimate (the piece's bars), and it never counts toward a cold, measuring or margin pass (`TakeOpts.slower` plus `own: 'slow'`). The coach holds its ask: a slow take neither climbs nor drops it.

**The log and the calibration hook.** Every take at an own tempo is logged, chosen against suggested, in the challenge memory of the learner-rate book (`~chal`, `own`: at most 200, synced and merged like the episode log; no new table). A faster take is also an episode in `chalMem.log`, marked `own`, whose aimed chance is the evidence's own prediction at that tempo (`p = σ((μ − u)/w_eff)`). β moves by the spec's step after it: `β ← clamp(β + 0.2·(y − p), ±0.15)`. So a learner who keeps raising the tempo and holds it gets bigger coach challenges; one who keeps raising it and misses gets smaller ones. Bounded as §3.6.4.

A part of a piece may still open after a slower take: the opening reads the evidence from before it (an opening already due is not the slow take's own).

**Invariants (the no-stall sweeps; `tests/pieceNoStall.test.ts`, `tests/drillsNoStall.test.ts`; one control and one resolver per module: `tests/challengeEverywhere.test.ts` C4–C5):** O1 an own faster tempo never lowers any estimate; O2 an own slower tempo never raises a level or passes; O3 the cap holds; O4 the choice persists across takes and resets on "Coach's tempo"; O5 an expert who uses their own tempo (up to what they play clean) reaches the target no slower than without it.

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
- `achievement.comfortKey` becomes `matKey`-based: items with equal `matKey` share the **tempo memory** (`startBpm`, reached, the climb cap). The item id stays the storage key. **Q12, decided 2026-12-11 (built): one pass for identical items, the union.** Read time only (`practice/passUnion.ts` `itemPassIn` / `itemStatusIn`, one lookup every pass reader uses): an item reads passed when it, a twin, or the twins' pooled evidence (pass logs, cold record, checks and take times together, each rule date at its earliest) passes the frozen rule at the reader's target. Twins = the same material under one comfort record **and** the same marks (articulation, dynamics: a crescendo or legato copy keeps its own pass); the table `PASS_TWINS` is generated with `COMFORT_ALIAS`. No stored data changes.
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
| I9 | A missed challenge never lowers any later ask. After the episode the next take is the one planned before it, with two named exceptions: a follow-up (I19) and, in a piece, a localized miss's spot visit on its window (I20), whose ask is that segment's own climb ask, unchanged by the challenge | all with challenges |
| I10 | An always-clean learner gets at least one challenge in every session of 15+ minutes with learned material; never in a level test, promotion round or voice | all with challenges |
| **I11** | **Run lag answered.** In a session where the whole run lags the spots (`g_lag > 1`) and the learner is clean, the whole run's challenge hazard is strictly higher than a span's with the same inputs; over the sweep, a lagging run gets its first challenge sooner than a non-lagging one (median takes), and its size is §3.6.3's (never capped at the spots). | piece (later: the lick 12-key run, the form) |
| **I12** | **The ladder survives an opening.** The first whole run after an opening in the same session is asked at ≥ min(the last clean whole run before it, the block's median cap), unless the run before the opening missed; it never steps up over the new bars; and an earned part still needs 2 clean runs of the new whole (with I6) | piece |
| **I13** | **An identical unit is never re-earned.** (a) A unit whose bars and internal pairs are all copies of open material is open; it never counts toward newMax or the "new bars" line, and never gets a visit of its own. (b) No two estimates exist for one `matKey`. (c) The first take of a copy in context moves its canonical estimate. Checked on every library piece with copies (In May, Joplin, Für Elise…) and across modules: one lick id in Licks and the key session, one voicing in two families. | all |
| **I14** | **The priority order holds.** When two branches apply, the earlier one in §1.4 fires (the sweep logs `LoopDecision.branch`). Only the drivers that expose a branch are checked. | all |
| **I15** | **One learner action, one transition.** A table-driven test with the expected result written out per module (the table below §9), never "unless a parameter says otherwise". | all |
| **I16** | **A listen changes no tempo.** The take after a listen is the take planned before it. A listen before the first read moves that span's first fresh take to the by-ear channel and takes away its reading credit. | piece, drills with "Show me" |
| **I17** | **More challenges when it goes well.** For the clean profile, mean episodes per session rise with session length (15 < 30 < 60 min) and with pace m; a clean 60-min session has ≥ 3 | all with challenges |
| **I18** | **None in a struggling stretch.** No episode starts while under 60 % of the last 10 timed takes were clean (the slump), with a streak under 2, or on a span with 2 big misses today | all with challenges |
| **I19** | **A follow-up sits strictly between.** Every follow-up's tempo is ≥ the base + one step and ≤ the tempo it follows − one step, each lower than the one before; at most 2 per episode; the episode's tempos are announced | all with challenges |
| **I20** | **A localized miss never lowers the other units.** After it, no unit outside the window has a lower estimate or a lower next ask than before; the window's segment is the next visit (pieces) or the marked part (drills) | all with challenges |
| **I21** | **Never two episodes back to back.** At least `CHAL_GAP` normal takes between the end of one episode and the next challenge | all with challenges |
| **I22** | **The size follows the evidence.** With all else equal, the challenge tempo never falls as σ, m or β rise; it never reaches a missed challenge's tempo on that span within 30 days unless a clean take since has passed that miss's edge; it is never under the base + 2 steps (else no challenge) | all with challenges |
| **I23** | **Faster or more complex material, smaller jump** (v1.2). With the same evidence (μ − u_b, σ, m, β) and no ceiling, the challenge's size never rises as the base speed ν rises, as the complexity λ rises, or on a slower instrument scale (guitar, bass against piano at the same ν). It is never above the evidence jump Δ_E nor the material jump Δ_M. Checked over a grid: ν 0.5–12 nps × λ 0–8 × the three instruments, plus real items (the Minuet, In May, a T7 scale, a level-5 drill) | all with challenges |
| **I24** | **The new limits hold** (v1.2). No challenge above 120 % of the target (or a teacher's tempo); none before the day's cold take, on the warm-up, on an untimed take or on a variation's first take; `CHAL_GAP` holds across modules for one `matKey`; a timing-only failure on an uncalibrated output or a flexible piece never sets a ceiling; with g_stuck the plateau profile gets more episodes per hour than the clean profile with no plateau | all with challenges |

**The I15 table** (expected result per learner action; "—" means the module has no such situation):

| Action | Piece | By key | By topic / workout | Licks / Encore | Voice run | Level test / round |
|---|---|---|---|---|---|---|
| Clean (climb) | next ask ≥ this one (or the visit ends) | ≥ one mark up, or stretch / thinner click at the target | +`tempoStep` (≥ 2 ♩) | goal rises after 2 clean | next rung | next step (no tempo) |
| Almost | the same or lower | hold; 3 in a row → one mark back | hold; 3 → ease | counts as half a fail | hold | a miss for the test |
| Miss, by severity | never above it; 2 in a row → narrow | `gradeDrop` by grade | `missBpm` by grade | `FAILS_TO_LOWER` → `dropNps` | 2 misses → rung down | section ends |
| 3 misses on one span | stall: run, then narrow, then park | today's limit | park as a weak spot | move on (`MOVE_ON`) | rung down | — |
| Challenge clean | evidence; ask continues from it | the pulse jumps to it | the slot's return point | `applyListTake`: the goal jumps | — (Q11) | — (never offered) |
| Challenge near miss | follow-up between base and challenge; clean bars credited | follow-up between | follow-up between | follow-up between | — | — |
| Challenge localized miss | those bars the next visit; the rest credited | the part marked; the planned take | the part marked; the planned take | the part marked; the planned take | — | — |
| Challenge missed | the planned take, unchanged | the planned take | the planned take | `pending.back` | — | — |
| Listen | the planned take; credit rule (§6) | the planned take | the planned take | the planned take | the planned take | not offered |

**Replays.** These are the owner's real sessions, driven through the entry points with the logged outcomes:
1. **The Minuet, 2026-12-10, 11:07–11:21.** The state as stored before 11:07, then the 16 logged takes. Check:
   - after the clean run at 11:20, the whole run's hazard has g_lag = 1 + (ln(100/91))/0.04 ≈ 3.4; with the policy's draw forced on (the replay sets the draw), the challenge is **♩107 ± 1** (v1.2; the replay asserts §3.6.3's formula, not the literal number);
   - graded outcomes are replayed synthetically from that state: 5 % wrong spread → a follow-up at ♩105 ± 1; 40 % of the wrong notes in bars 45–46 and the rest spread → not localized (L < 0.6) → a follow-up; all wrong notes in bars 45–46 → localized: bars 45–48's segment is the next visit and no other bar's estimate falls;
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
| Adaptive challenge (§3.6) | Minuet: a whole-run challenge at ♩107 (base ♩91) where the ladder offered ♩95; a near miss is followed up at about ♩103, not dropped to ♩91; in an hour of clean practice ~5–6 episodes instead of at most 2 | ≈ 4 agent-hours (one policy, every module) + the sweep | none for feel; the run ladder for tempo | owner logs + owner direction |
| Copies (§5) | In May: 5 openings instead of 8, so 2 sessions instead of 4 to open everything; 42 % of the day's spot takes were on copies; 18 % of all library bars | ≈ 2 agent-hours | none: opening is the gate | owner log + library probe |
| Reference change from `canonOf` (§10.17) | In May's safe-run tempos move (pooled estimates) | re-run the sweep and `pieceSim` in P1 | the run ladder and step-down | declared, measured in P1 |
| Ladder carry (§3.5) | ≈ 1 run (≈ 1 min) per opening | ≈ 0.5 agent-hours | the ladder catches up anyway | owner log; **small**, but a logic hole: one key change |
| Two layers (§7) | none directly: it removes the class of bugs where the screen reads a field the engine no longer writes | ≈ 3 agent-hours | n/a | memory `no-two-layers` |
| The shared loop (§1.4, §2.2) | none directly; ends the per-module copies of the same rule | ≈ 3–4 agent-hours | n/a | owner rule 12-10 |

The piece changes rest on real data. The adaptive challenge rests on the owner's direction (2026-12-10); its new values are guesses with a calibration plan (§3.6.7) and are listed for the owner (§11, new questions).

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
    - A challenge policy set too timid would only mean the ordinary ladder; a missed challenge costs nothing (I9).
17. **Constants.** No tuned constant of the climb, the pass or the scheduler changes. The challenge's own constants change by owner decision (CHAL_P, CHAL_SURE, CHAL_MAX, CHAL_SECOND_MIN replaced); the new values (τ0, p0, s0, N, L0/N_w, β) are **guesses** with the calibration plan of §3.6.7. **Reference changes are declared** (red team should-fix 8): with `canonOf`, the run's quantile and median read pooled canonical estimates, so In May's safe-run tempos move. The sweep and `pieceSim` are re-run on P1 and their numbers reported before merging.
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
| Lucky-sloppy p = 0.3 / 0.5 / 0.7 | the adaptive challenge | Their clean rate keeps g_clean low (p = 0.3 is in slump: no challenges); a lucky clean challenge is one take of evidence, which the next miss's step-down answers; β falls after misses. A clean challenge at p = 0.3 at most ≈ 0.4 of the time. |
| Returner | the ladder carry | The carry is per session only: a returner starts from the decayed estimate and `runMiss`, never from a stale ladder. |
| Genuine strong learner | the adaptive challenge | Gets more and bigger challenges (m, β); reaches the target sooner than today on the Minuet replay; never slowed (I3, the sim's 5 % do-no-harm gate). |

### Step 3, the red team

One fresh-context round; its findings and the fixes are in §13.

### v1.2 check (the material weighting)

- **Monotone by construction:** Δ_M falls with ν_eff (`stepCap` never rises with speed); ν_eff rises with ν, λ and a slower instrument scale; the soft minimum rises in each argument and is never above either. A script swept ν 0.5–12 × λ 0–8 with fixed evidence: the size never rose (I23 makes it a test).
- **No double counting:** speed enters once (ν; D's tempo terms are left out of λ); forgetting once (the estimator); the learner's level once (μ, β). p_c takes neither speed nor complexity.
- **Adversarial:** a *sandbagger* who plays a dense piece slowly to earn big jumps gains nothing: a slow base on dense material still has a large λ, and Δ_E caps the jump at what the evidence says. A *fast-but-sloppy* learner on a simple piece gets a big Δ_M, but the evidence (g_clean, μ) still decides. A *mic-noise* learner: e_mic keeps detector noise from looking like near misses.
- **Open risk:** η = 1 is a guess, and pieceDifficulty's weights are provisional (fitted to hint labels). If they are badly off, a dense piece's challenges are too small but never unsafe. §3.6.7 checks it per cell.

---

## 11. Owner questions

### 11.1 Answered (owner, 2026-12-10)

| # | Question (v1) | Answer |
|---|---|---|
| 1 | One deterministic challenge run a session, own slot | **Rejected**: "one per session is wrong"; replaced by the adaptive hazard (§3.6.2) |
| 2 | A fixed 2-step gap gates the challenge run | **Rejected**: the gap is now one input to the hazard (`g_lag`), not a gate |
| 3 | After a clean challenge run the ladder steps on from C | **Approved** |
| 4 | A run's challenge capped at the spots' level | **Rejected**: the size comes from the evidence (§3.6.3); the old jump is only a maximum |
| 5 | Identity: pitches, onsets, durations, hand split; no dynamics or fingering | **Approved** |
| 6 | Transpositions, the other hand, another octave: related, never identical | **Approved** |
| 7 | Licks and Encore get the measuring take and the untimed first stage | **Approved** |
| 8 | Right-hand-only identity counts only for the hands-separate stage | **Approved** |
| 9 | Whole-run challenges for the lick 12-key run and a tune's form, after the piece | **Approved** |
| 10 | Chord-change joins for progressions: later, after measuring | **Approved** |
| 11 | Voice: no challenges; its run ladder onto the shared rules | **Approved** |
| 12 | A pass on one identical item counts for the other (the union) | **Approved**; built 2026-12-11 (§5.4, `practice/passUnion.ts`) |

### 11.2 New questions (the adaptive challenge; recommendations first)

1. **When a challenge is just missed, should the follow-up come straight away, at most twice, before normal practice goes on?** **Recommended: yes.** That is your "lower the tempo a bit and try again". The gap of 6 normal takes applies between whole episodes, not between a challenge and its follow-up.
2. **How often, in a session that is going well: about one challenge every 8 minutes of practice?** That is about 2 in 25 minutes and 5–6 in an hour, more for a fast learner, fewer at 70 % clean, none under 60 % clean. **Recommended: 8 minutes as the start**, tuned from your logs after 20 challenges.
3. **How hard: aim each challenge where you would play it clean a bit less than half the time (45 %)?** It aims bigger when you learn fast or keep beating your challenges, and smaller after misses. **Recommended: 45 %.**
4. **(v1.2, replaces v1.1's Q4.) The old fixed size (+36 % at slow speeds down to +10 % at fast ones) now counts as "what this material allows at this speed", and the challenge is never bigger than it or than what your own results say.** It is read at an effective speed: your notes a second, adjusted for the instrument and for how complex the music is. With the same results, a slow, simple passage gets about +23 % and a fast, dense one about +10 %. **Recommended: yes.**
5. **The near-miss rule's starting value: each 10 % above your clean edge costs about 12 % wrong notes.** It turns your example (+24 %, 10 % wrong) into a follow-up at +14 %, and it is re-measured from your own two-try episodes. **Recommended: yes.**
6. **When most of the wrong notes (60 % or more) sit in two neighbouring bars that hold no more than a third of the notes, treat it as a spot, not a follow-up.** Those bars get practised next at their own tempo. **Recommended: yes.**
7. **In a piece, should the bars you played without a wrong note inside a missed challenge count as clean at the challenge tempo?** The bars with errors are never lowered. **Recommended: yes.** It is real evidence, and it makes a near miss worth something.
8. **After two big misses on the same passage in one session, no more challenges there today.** **Recommended: yes** (the existing rule, now counting only big misses).

**New in v1.2 (speed, complexity and the factor audit, §3.6.3, §3.6.8):**

9. **Should complex music count as faster music when sizing a challenge?** Music at Level 8 on the app's difficulty scale (chords, several voices, both hands, hard reading) would count as twice its real speed; Level 2, like your Minuet, as 25 % faster. So the Minuet's challenge becomes ♩107 instead of ♩109. In May stays ♩91. **Recommended: yes, with "twice at Level 8" as the start,** checked against your logs by speed and level after 20 challenges.
10. **May a challenge go above your target tempo?** **Recommended: yes, up to 120 % of the target,** the same margin the pass rule already uses. Without a limit, a well-learned piece could be challenged at 150 % of its marking.
11. **One challenge memory for the same music in every place.** If a lick was just challenged in Encore, By key waits the usual gap. A tempo you missed there counts as a limit here too, and how your challenges go (bigger after successes, smaller after misses) is kept per course, not per screen. **Recommended: yes.**
12. **A teacher's assigned tempo counts as the target for challenges (so the limit is 120 % of it), and a teacher can turn challenges off for a lesson's pieces.** **Recommended: yes, with challenges on by default.**
13. **When you are stuck (the tempo has not risen in your last 3 sessions on it, or 3 takes in a row at one tempo), should challenges come twice as often there?** The size stays as the evidence says. **Recommended: yes.** That is your "feels stuck": a stuck passage gets tested higher sooner, without forcing a bigger jump.

Decided without a question (technical, §3.6.4): wrong notes a microphone invents are subtracted before grading (3 % until measured from your calibration takes); with Bluetooth or other uncalibrated output, and on flexible pieces like In May, a challenge is graded on notes only, never on pulse.

## 12. Amendments to other specs

- **SPEC-PIECE §2:** the loop's states replace the classic algorithm's description. §5's "classic" amendment (focus, the spot machine) becomes historical once P5 lands.
- **SPEC-CLIMB-SYNC §2:** replaced by §3.6: §2.1–§2.2 (eligibility, the ⅓ draw, the 4th for sure) by the hazard; §2.3 (the jump) by the evidence-based size weighted by the material jump at the effective speed (v1.2: the old jump formula, read at ν_eff, inside a soft minimum); §2.4 (what follows) by the graded outcome with follow-ups. SPEC-PRACTICE-INTELLIGENCE §5.2's `CHAL_MAX` 2 and 8th-minute rule are replaced; its tail rule stays.
- **SPEC-REPERTOIRE-READING §3.1:** reading and by-ear credit keyed by canonical bars; the first read of a copy is not a fresh read.
- **SPEC-AREA-MEASURE:** freshness decay per canonical unit.
- **SPEC-COACH-2, SPEC-KEY-SESSION-2:** the decision labels (§1.2) name their states; no rule changes.
- **SPECS-INDEX:** a row for this spec (canonical, draft for owner review).

---

## 13. Red team, round 1 (fresh context, 2026-12-10)

A fresh agent with only this spec, the checklist and the code found 5 blockers, 11 should-fix and 8 nits. All are addressed in this version:

| Finding | Fix |
|---|---|
| B1: the challenge run vs the promised "next run at ♩X" (I5) | §3.6.5: `gate()` returns `chalRun ♩C` while a whole-run challenge is queued |
| B2: a floor at C with streak 1 made the line harder (I1) and contradicted the merged code | §3.6: the merged rule kept (streak + 1, step from C); Q3 revised |
| B3: the ladder carry vs the earned part's run count | §3.5: `W.earn` separate, reset at each opening; `W.streak` capped at 1 at an opening |
| B4: R-lag checked before the 80 % cap | v1.1: the gate is gone; P70 (after the cap) is only an input to the hazard |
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
| **P3** | The adaptive challenge in `challenge.ts` (`chalHazard`, `chalSize`, `chalGrade`, the follow-up episode, β in the learner-rate book, `chalEvidence` for drills from the shared estimator, `chalLog`); v1.2's material weighting (`chalMaterial`: ν from the span's P80 window or `npsOf`, λ from `windowParts` / `difficultyOf(…).D0`, ν_eff, Δ_M, the soft minimum, the speed-dependent slope s, e_mic, the 120 % cap, g_stuck, the cross-module gap per `matKey`); every module's outcome paths onto it; the `chalRun` gate kind and line; the stable `W` key; I17–I24, I11 + the Minuet replay; the sim grid with the material cells (≤ 2 rounds) | 6 |
| **P4** | Lines: the challenge-run reason line, the copy note, the review line; he + en screenshots at 390 and 320 px, critically reviewed | 1 |
| **P5** | Two layers: `chunkView`; delete the classic fields and machine; `backward` and `done` onto the loop; `pieceMerge` stamp; `fullRuns` derived; the grep guards | 3.5 |
| **P6** | `practice/loop.ts`: `LoopState`, `LoopDecision`, the branch names; every module returns its decision (labels only, no behaviour change); I14 | 2 |
| **P7** | `comfortKey` on `matKey`: identical items across modules share one record; I13 across modules | 1.5 |
| **P8** | One frustration ladder in tempoRule; the licks and Encore cold take and meet stage (Q7); voice `runRung` onto tempoRule (Q11) | 3 |
| **P9** | `tests/practiceNoStall.test.ts`: drivers for every module, the profiles, I1–I24, the replays; delete the two old sweeps | 3 |

**Total ≈ 24 agent-hours.**

**Order:**
- First, P1 → P2 → P3 (the owner's daily pain), with P9's piece part growing alongside.
- Then P4 and P5.
- Then P6 → P7 → P8 → P9 complete.

**Concurrency:** at most 3 heavy jobs (memory `max-two-heavy-agents`); never two full suites at once; paused while the owner practises on this laptop.
