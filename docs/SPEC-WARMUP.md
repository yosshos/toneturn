# SPEC-WARMUP v0.1 (2026-12-18): one warm-up engine in the tempo engine, used by every practice start

Doc status: canonical — approved: v0.1 approved by the owner 2026-12-18 with all 7 open questions decided per the recommended defaults (§7): ONE warm-up engine (`src/engine/tempo/warm.ts`) decides whether an item's first take of a session is a warm-up, its tempo (a function of the time since the last session, the material's complexity on the tempo arc, the last result and how warm the session already is), the one redo after a miss and the hand-back to the step engine; every module calls it; every other warm-up layer is deleted; spec-check run, red-team round 1 folded in (2026-12-18)

Docs only. This spec changes no app code.

Sources: owner rule 2026-12-18 (memory owner-answers-2026-12-16, 12-18 lines: "warm-up = ONE general engine … start a bit below last session's tempo for the item, drop again if still not clean; set in one place (tempo engine)"); owner Q42/Q44/Q46 2026-12-06 (declared warm-up, then the measuring take at last time's finishing tempo); SPEC-PRACTICE-INTELLIGENCE §6.2א (the warm-up opens a session under the working tempo); memory sessions-not-days (COLD_GAP_H), tempo-step-inputs (no flat %), miss-drop-by-severity (the one graded drop), pass-rule-freeze (the measuring take and pass rules are frozen); audit docs/research/WORKOUT-LEVELTEST-AUDIT.md §D (the warm-up today and the 6-step proposal this spec is based on).

## 0. The rule in one paragraph

When a learner starts an item they have played before, in a new session (its last take is at least `COLD_GAP_H` = 2 h ago), the first take is a **declared warm-up**: a little under last session's tempo for that item. If it is not clean, **one** more warm-up take comes, lower by the one graded drop. Then the warm-up hands back to the normal engines: the measuring take at last session's finishing tempo when it is due (frozen, unchanged), else the start engine's working tempo, and from there the one step engine (`tempoStep`, `missGrade`). The warm-up never lowers anything that was earned. All of it lives in `src/engine/tempo/warm.ts`; the modules only call it.

## 1. Today (file:line, from the audit §D and a grep of 2026-12-18)

The tempo arithmetic is already one function (`warmBpm` / `warmUnder`). The **policy** (who warms, how many takes, what happens after a miss, when to skip) lives in five state machines plus four side layers:

| # | Where | What it does | Redo / count | Skip rule |
|---|---|---|---|---|
| L1 | `tempo/step.ts:61-64` `WARM_SHARE` 0.8, `warmBpm` | the share and the arithmetic | — | — |
| L2 | `drills/warmUp.ts` `warmUpBpm`, `warmUnder` (+ `markBelow`), `warmMissed`, `warmRedoBpm`, `warmRedoOf`, `WARM_REDOS`=1 | 80 % of the tempo reached, ≥ one mark under the next take, ≤ 80 % of it; the redo by `missGrade`/`missBpm` | 1 redo; a round never redone | — |
| L3 | `drills/coach.ts:1044-1060` `resumeWarmTake` | a workout run resumed after a cold break opens with one warm-up | redo via `c.resumeWarm.redo` | not on stage / challenge / probe / variation / lead takes |
| L4 | `drills/coach.ts:1100-1108` side `warmup`, `:1143` | the family coach's declared warm-up; fallback `warmOf(start)` = `warmBpm(start)` when nothing was reached | `c.side.redo` | — |
| L5 | `drills/exerciseGroup.ts:170-205` | list runs (Drills lists, Licks, Encore) | `warmRedoOf` | round flag |
| L6 | `drills/keyCoach.ts:61` `WARM_TAKES`=2, `:739/:809` (review entry: 2 takes), `:797-801` / `:852-855` (`warmLeft`=1 + `warmTo`), `:2167-2183` (redo) | the key session; a return inside the session re-enters at `RETURN_SHARE` 0.9 without a warm-up (`:152`) | 2 on a review entry, else 1 + redo | in-session return |
| L7 | `piece/bps.ts:155-157` `warmResume`, `:1462-1468`, `:1480` `warmOf(lo,hi)` | the piece coach: the session's first whole run is a warm-up at `warmUnder(R,R)` | none (a miss goes to the miss rules) | only the whole run of a fully open piece |
| L8 | `roundRun.ts:10, 138-145` | the promotion round's one light own warm-up at `warmUnder(reached, target)` | never redone (ladder `wu` needs exactly one) | — |
| L9 | `drills/keyIndex.ts:461` `warmOf`, `:757` | the key session's fixed scale opener (an exercise chosen as "the warm-up") | — | — |
| L10 | `ui/dailyPlan.ts:300` `WARM_ROTATION` (keys/guitar `['harmony','comping']`, bass `['lines','time']`), `:398` `warmAxis`, `:422` `warmTarget` (a `rubato` block), `:645-660` (claims the warm-up's cells); `workout2.ts:45` `rubato` block, `warmMinutes`; `workout2.ts:18, 253` `warmup` block (= review, misnamed) | the daily workout's warm-up **block**: an area rotation, not a tempo rule | — | voice: `vocalWarm` instead |
| L11 | `tempo/arc.ts:45` `ARC_UNITS.warm` = 1.1, `:473` `warmArc` | shadow only: the arc's warm-up tempo is logged next to the rule's (calibration data) | — | — |
| L12 | `tempo/start.ts:142` `COMBO_START` 0.8 "reason: WARM_SHARE" | a combination's first take; reuses the warm share by comment | — | — |
| L13 | `drills/ladder.ts:103-110` `WARM_EXCUSE_SHARE` 0.85 `passCold`; `:604-607`, `:650-653` (`warmN`, `warmBpm`, `warmAt`) | the **measurement** side: a measuring take after exactly one warm-up at ≤ 85 % of it still counts as cold | — | — |
| L14 | `takeDetail.ts:230`, `ui/Drills.tsx:659` | display of the warm-up tempo | — | — |
| — | not tempo: `ui/dailyPlan.ts:555,572`, `dailyAllocation` `vocalWarm`, `Vocal.tsx:393` `warmupItems` | the voice course's physical warm-up (range, SOVT) | — | — |
| — | no warm-up at all today: games with a tempo (`start.ts` `gameTierBpm`), Pieces passages (`pieceSlowStartBpm`, `ornStartBpm`), the hands-free list runs' first take, `ScaleRotation`, sung runs (`FIRST_RUNG`) | — | — | — |

Five different redo counts (0, 1, 2, "never", "regardless") and three different skip rules for one owner rule.

## 2. The model

### 2.1 Who warms (the trigger)

A take gets a declared warm-up when **all** hold:

1. **A known, timed item.** The item (the measured unit: an exercise in a key, `ItemState`; a piece's span; a game's tier; a sung run's level) has a tempo from an earlier session: `endTempo(st)` (last session's finishing tempo, `ItemState.endBpm`, else the tempo reached, `reachedOf`).
2. **Cold for this item.** Its last take is at least `COLD_GAP_H` ago (`isCold`, `measureSession.ts`). An in-session return is **not** a warm-up: it starts a notch under (`RETURN_SHARE`, `tempo/start.ts`), as today. A key left past its target comes back where it left, never lower (2026-12-18: a notch under each single-take visit made a clean key fall ♩104 → 102 → 101).
3. **A plain timed take.** Not: an untimed / rubato take (new material starts untimed: memory rubato-then-tempo), a probe, a challenge take, a variation's first take (`VARY_SHARE`, its own rule), a level-test take (§2.7), a stage `quarters` / slow-block take.

**Two amendments (owner 2026-12-22):**
- An item at its target that owes checks opens on the check itself, with no warm-up on it, once the hands are warm (`drills/returns.ts checkFirst`; SPEC-SPIRAL-PRACTICE §5).
- The gap function is one, `drills/reached.ts decayOf`: the tempo reached is unchanged up to 14 days away, then 10 % lower for each doubling of the gap (30 days 0.89, 60 days 0.79, 90 days 0.73), never under 0.6. Reason: a practised motor skill fades with the logarithm of the time away, and comes back fast, so the first clean working take restores the best at once. It sets the warm-up, the start and the measuring take's tempo (`measureBpm`). The 10 % and the 0.6 are guesses. It replaces the 1 % a week (floor 0.9), which the last clean take cancelled, so a break of 90 days opened like one of 14.

Every module asks `warmPlan(ctx)`; `null` means "no warm-up" with a reason (`new` / `warm-session` / `in-session` / `untimed` / `probe` / `challenge` / `variation` / `test`).

**How many items per session.** Every item that meets 2.1 gets one warm-up on its first take of the session. The depth shrinks as the session warms up (§2.3 `bodyF`), so the 6th item of a 30-minute session gets a shallow warm-up (often one mark under), not a long slow take. No item gets more than `WARM_MAX` = 2 warm takes.

### 2.2 The reference and the take after

- **R** = last session's tempo for the item: `endTempo(st).bpm` (the finishing tempo, the measuring tempo).
- **next** = the take the warm-up hands back to: the measuring take at R when `measureDue` (frozen, unchanged); else the start engine's working tempo (`drillStart.startBpm`, `pieceStartBpm`, the game tier's tempo, the sung rung).

### 2.3 The warm-up tempo (owner: "how much = a function of time since last session, item complexity, last result")

**Phase 1 (the move, numbers unchanged):** `W = warmUnder(R, next)` exactly as today (80 % of R, at least one mark under `next`, at most 80 % of `next`). Every module's warm-up tempo is bit-identical to today's (golden §5 W3).

**Phase 2 (the policy, after calibration data):** the depth is measured on the tempo arc (SPEC-TEMPO-ARC: tempo difficulty = note density × complexity; the arc already reads the base speed and the material, so no flat %: memory tempo-step-inputs):

```
k  = ARC_UNITS.warm × gapF(Δh) × resF(last) × bodyF(minutes)      (arc units under `next`)
W* = arcMove(next, −k, 'fast', M, L)                                (arc.ts; M = arcMaterialOf(drill), L = the learner)
W  = clamp(W*, lo, hi)
lo = max(comfortFloorBpm(drill, target), musicalFloor for a piece span, MIN_BPM)
hi = min(markBelow(next), WARM_EXCUSE_SHARE × next)                 (so the measuring take still counts as cold: ladder.ts passCold)
```

**`hi` wins.** The clamp is `min(hi, max(lo, W*))`. When `lo > hi` (a slow item whose comfortable floor is within a mark of `next`), there is **no warm-up** (`warmPlan` returns `{ none: 'no-room' }`): a warm-up above `WARM_EXCUSE_SHARE × next` would cost the measuring take its cold credit, and a warm-up a mark under a slow tempo warms nothing. Phase 1 has the same guard (today `warmUnder` can return a tempo at or over `next` on very slow items; `coach.ts:1055` already skips when `w >= t.bpm`).

| Input | Function | Values (all **guess**, calibrate §4.3) |
|---|---|---|
| base speed + complexity | the arc itself (`arcMove` on `arcMaterialOf`: density, `kappa`, timed gap) | `ARC_UNITS.warm` = 1.1 (exists, logged in shadow today) |
| time since last session Δh (hours since the item's last take) | `gapF = min(WARM_GAP_MAX, 1 + WARM_GAP_K × log2(Δh / COLD_GAP_H))` | `WARM_GAP_K` = 0.1, `WARM_GAP_MAX` = 1.6 (2 h → 1.0, 24 h → 1.36, 3 days → 1.52, a week → 1.6) |
| last result | `resF` = 1 when the item's last session ended clean, almost or no-penalty; `WARM_MISS_F` when it ended on a miss (its last take not clean) | `WARM_MISS_F` = 1.3 |
| session warmth (memory tempo-step-inputs: "cold or warm") | `bodyF = 1 − (1 − WARM_BODY_F) × min(1, activeMin / WARM_BODY_MIN)` (`practiceSoFar`, active minutes in this session, any item) | `WARM_BODY_F` = 0.5, `WARM_BODY_MIN` = 8 |
| input device | none: a mic take is graded more leniently by the grader, not by the warm-up | — |
| learner rate | none in v0.1 (the learning-rate book moves the start engine, not the warm-up) | — |

When the arc has no material (a sung run, a game with no drill), Phase 2 falls back to Phase 1's `warmUnder`.

### 2.4 The redo ("drops again if still not clean")

- The warm take is graded by the one grader. Clean, "almost" or a no-penalty take (`noTempoPenalty`) → done, hand back.
- A miss → one more warm take at `missBpm(W, npb, missGrade(m))` (the one graded drop, memory miss-drop-by-severity), never under `lo`. `WARM_MAX` = 2 warm takes in all.
- After the second warm take, whatever its verdict → hand back. The step engine now owns the tempo; the frustration ladder (`FRUSTRATION`, `step.ts`) starts counting at the hand-back, never on warm takes.
- **The cold check after a redo (frozen, unchanged):** `ladder.ts:604-605` counts the warm takes of a run (`warmN`) and `:652` gives the measuring take its warm-up excuse (`wu`) only when `warmN === 1`. So, exactly as today with `WARM_REDOS` = 1, a learner who needed the second warm take plays the measuring take **without** cold credit for that session (the take still counts as a working take; the next session tries again). This spec does not change it: a learner who misses the first warm take is not showing cold retention that session, and the pass rule is frozen (memory pass-rule-freeze). Changing the ladder to accept `warmN ≤ WARM_MAX` is an owner decision (decided Q7: no change). W5 covers both learners.
- **The promotion round** keeps one warm take (`WARM_MAX_ROUND` = 1): `ladder.ts` reads exactly one warm-up before a counted take (`wu`), and a round must stay short. Documented exception, one constant, owned by `warm.ts` (decided Q2: kept).

### 2.5 The hand-back

The take after the warm-up is `next` (§2.2), unchanged by the warm-up's verdicts: a measurement never moves with the warm-up (owner 2026-12-06). From there `tempoStep` / `missGrade` / the challenge policy run as today.

### 2.6 Do warm-up takes count? (owner question in the brief)

They **count as evidence, never against the learner**:

| Counts | Never |
|---|---|
| practice minutes, the streak, the habit | a pass, a pass-log entry, a measuring take, a cold check (`passCold` reads it only as the one allowed warm-up) |
| a visit of the item: staleness (`last`), the week coverage, the sub-area's use (`axisUse`), the key round | lowering the reliable tempo, `endBpm`, the clean tempo, rank, a level, a ✓ |
| XP in the comfort band (×0.3, practice-session-rewards) | a "not", a miss on the learning-rate or the forgetting book, the frustration ladder, a challenge's hazard clock |
| a **clean** warm take at W raises the tempo reached only if W is above it (it never is by construction) | a "Show me" offer or a diagnostic line other than "Warm-up" |

The stored take keeps `kind: 'warm'` (`ladder.ts TakeOpts`) and writes exactly the `ItemState` fields it writes today (`warmAt`, `warmN`, `warmBpm`; nothing else). **No new stored field.** The visit, coverage and use counts read the **take log** (warm takes included) when the selector computes them (SPEC-WORKOUT-SUBAREA §4.1 `owed`, `axisUse`); `isCold`, `measureDue`, `lastQual`, `endBpm` and `measAt` keep reading the fields they read today, so a warm take never makes the measuring take after it look warm (guard W6).

### 2.7 Modules (who calls what)

| Module | Today | With the engine |
|---|---|---|
| Drills family coach (`coach.ts`) | L4, L3 | `warmPlan` on the first take of each item in a cold session; `resumeWarmTake` becomes a call with `reason: 'resume'` |
| List runs: Drills lists, Licks, Encore (`exerciseGroup.ts`) | L5 | same call |
| Key session (`keyCoach.ts`) | L6 (1 or 2 takes, `warmTo`) | same call; `WARM_TAKES` deleted; the 2-take review entry becomes `WARM_MAX` with the redo only after a miss |
| Daily workout run (`Workout.tsx` → the coaches) | L10 block + L3 resume | no warm-up **block**: the first block's first item gets the engine's warm-up like any item (§3) |
| Piece coach (`bps.ts`) | L7 (whole run only) | the first timed take of a span (a passage or the whole run) with last-session evidence; `warmResume` and `warmOf(lo,hi)` call the engine; `R` = the span's resume tempo |
| Games with a tempo (`gameTierBpm`) | none | the first round of a game tier played in an earlier session: `warmPlan` with `kind: 'game'`; the warm round is played at the **next lower tier's tempo** (the tier grid is the game's tempo grid; no arc, no `markBelow`); the round counts as play, no score penalty. Games have no measuring take, so the `WARM_EXCUSE_SHARE` cap does not apply |
| Sung runs / voice timed items | none (fresh level starts at `FIRST_RUNG`) | known level: `warmPlan` with `kind: 'sung'`; the warm run is one **rung lower** on the sung ladder (`RUNGS`: 1 → 0.8 → 0.6); no measuring take, no cap. The vocal physical warm-up block stays (it is not a tempo rule: §3 keeps) |
| Promotion round (`roundRun.ts`) | L8 | `warmPlan` with `round: true` (`WARM_MAX_ROUND`) |
| Level test | none | none: a test measures (SPEC-LEVEL-TEST-ADAPTIVE §3.6 opens with its own first probe one step under the known level, which serves as the warm-in) |
| By topic, My song, Path lessons | through the coaches | through the coaches (no own code) |

### 2.8 The API (`src/engine/tempo/warm.ts`, pure)

```ts
export const WARM_MAX = 2, WARM_MAX_ROUND = 1;
export const WARM_GAP_K = 0.1, WARM_GAP_MAX = 1.6, WARM_MISS_F = 1.3, WARM_BODY_F = 0.5, WARM_BODY_MIN = 8; // phase 2, guess
export interface WarmCtx {
  itemId: string; kind: 'timed' | 'piece-run' | 'game' | 'sung';
  st?: ItemState;            // the item's record (endTempo, last take, last verdict)
  next: number;              // ♩ of the take after the warm-up (§2.2)
  npb: number;               // notes a beat
  drill?: Drill;             // the material, for the arc and the floor (phase 2)
  floor?: number;            // a piece span's musical floor
  now: number; activeMin: number;
  take: 'plain' | 'untimed' | 'probe' | 'challenge' | 'variation' | 'test' | 'stage';
  round?: boolean;
}
export type WarmPlan = { bpm: number; max: number; why: WarmWhy } | { none: WarmSkip };
export function warmPlan(ctx: WarmCtx): WarmPlan;
export function warmNext(plan: WarmPlan, played: number, m: TakeMetrics, ctx: WarmCtx): { bpm: number } | 'handBack';
export const isWarmTake: (t: { kind?: string }) => boolean;
```

`warmUnder`, `warmUpBpm`, `warmMissed`, `warmRedoBpm`, `warmRedoOf` move from `drills/warmUp.ts` into `warm.ts` (Phase 1). The measuring functions (`endTempo`, `measureDue`, `measureBpm`, `isMeasuringTake`, `MEASURE_TAKES`) are measurement, not warm-up: they move to `drills/measure.ts` beside `ladder.ts` (they never belonged in a file named warm-up). `WARM_SHARE` and `warmBpm` move from `step.ts` to `warm.ts` (re-exported from `step.ts` for the one phase-1 release, then the re-export is deleted).

## 3. What is deleted (no two layers)

| Deleted | Replaced by |
|---|---|
| `drills/warmUp.ts` (the warm part; the file goes, measure functions move to `drills/measure.ts`) | `tempo/warm.ts` |
| `WARM_REDOS`, `keyCoach.WARM_TAKES`, `warmLeft` counting in `keyCoach.ts` (`:61, :739, :800, :809, :854`), `coach.ts` `c.side.redo` / `c.resumeWarm.redo` bookkeeping, `exerciseGroup` `ch.warm[id].redo`, `roundRun` own warm call, `bps.ts` `warmResume` branch | `warmPlan` / `warmNext`, one state shape `{ plan, played }` stored where each coach keeps its take state |
| `coach.ts:1106` fallback `warmOf(start)` (= `warmBpm(start)`: a warm-up for an item never played clean) | none: no evidence = no warm-up (§2.1 rule 1); the start engine's fresh start already sits under the target |
| `keyIndex.ts:461` `warmOf` + `:757` the fixed scale opener as "the warm-up" | the session's first item is chosen by the one selector with lead rotation (SPEC-WORKOUT-SUBAREA §4.5); the scale's `must` (a key's scale before anything in a key not yet known) stays: it is a prerequisite, not a warm-up |
| `dailyPlan.ts:300` `WARM_ROTATION`, `:398` `warmAxis`, `:422` `warmTarget`, `:645-660` warm claim; `workout2.ts:45` `rubato` warm block and `warmMinutes`; the DA rule 1 warm line | no warm-up block (SPEC-WORKOUT-SUBAREA §4.6); the minutes go to the plan |
| `workout2.ts:18` block kind `warmup` (it is the review block) | renamed `review` (no semantic change) |
| `start.ts:142` comment "reason: WARM_SHARE" on `COMBO_START` | own reason line (a combination's first take is not a warm-up; the constant stays, guess flag kept) |
| `step.ts:8-9` header paragraph on the warm-up | a pointer to `warm.ts` |

Not a warm-up despite the name: `ui/drillWarm.ts` (a cache pre-build of the Drills hub at app start); it is out of scope here, but its `focusOf` read is a style leftover listed in SPEC-WORKOUT-SUBAREA §8.

Kept: `RETURN_SHARE` (in-session return), `VARY_SHARE` (a variation's first take), `ladder.ts` `WARM_EXCUSE_SHARE` and the warm record fields (measurement; it now imports the warm-up's `hi` rule from `warm.ts` so the two cannot drift), the voice physical warm-up (Range/SOVT exercises: a content block of the voice course, not a tempo rule; decided Q4: stays a block).

## 4. Measure

### 4.1 Procedure, grader, placement, pass

- **Procedure:** the same item the learner is about to practise, same notation and hands, at W, with the count-in and click (memory timing-cue-always); the screen line says "Warm-up" and the tempo (no new screen; today's warm-up label in `Drills.tsx`/`takeDetail.ts`).
- **Grader:** the one take grader (`analyze.ts` verdicts); `missGrade` for the redo.
- **Level placement inputs:** none. **Pass rule:** none; pass rules are frozen and untouched (memory pass-rule-freeze).

### 4.2 What the warm-up may change

Only the tempo of at most `WARM_MAX` takes per item per session, and the visit/coverage fields of §2.6. Never a measured value.

### 4.3 Calibrating Phase 2 (memory pass-rule-freeze: data, not intuition)

- Data: the arc shadow already logs `warmArc` next to the rule's tempo on every take (`arc.ts:473`); add `gapF`, `resF`, `bodyF` to that shadow record in Phase 1 (logging only).
- Metric: the **hand-back clean share** (the take after the warm-up clean) and the **warm-up miss share**, on the two calibration accounts (memory calibration-accounts), 2–4 h vs ≥ 12 h gaps.
- Switch Phase 2 on only when **all** hold: ≥ 200 warm-ups per gap band (2–4 h, 4–24 h, > 24 h) are logged (owner accounts plus beta users; two accounts alone are not enough); the shadow shows the arc rule's predicted warm tempo differs from Phase 1's by ≥ one mark in ≥ 30 % of them (else the clamp decides and Phase 2 changes nothing); and the hand-back clean share is ≥ 5 points higher on takes whose Phase 1 warm-up sat nearer the arc rule's tempo, with the warm miss share ≤ 15 %. Otherwise keep Phase 1 (`warmUnder`) and close the question. Until then Phase 2's constants are a plan, not a build item.
- Step 0 resolution gate (spec-check): `churn.py 7` 2026-12-18: no constant re-tuned twice; 7 of 798 commits re-opened a rule. Learner-facing delta of Phase 2: about one take per item per session, a few ♩; cost: Phase 1 ≈ 3 agent-hours, 8 files, ~6 test files; Phase 2 ≈ 1 agent-hour after data. Safety net: the measuring take and the step engine correct any warm-up error within one take. **Phase 1 is a structural fix (one engine, owner rule): build. Phase 2 is a tuning: do not build on intuition; wait for the shadow data** (verdict as written).

## 5. Sweep tests

The audit's sweep list (docs/research/WORKOUT-LEVELTEST-AUDIT.md "Sweep tests", 1–9 + the shared fixture 10) belongs to SPEC-WORKOUT-SUBAREA (1–6) and SPEC-LEVEL-TEST-ADAPTIVE (7–9); this spec owns the warm-up sweep and its guards, and touches two of the audit's tests:

| Test | Owner | What it asserts here |
|---|---|---|
| **W1 warm-up sweep** (`tests/warmSweep.test.ts`) | this spec | For a learner whose last session on an item ended at T, ≥ 2 h ago: every module (family coach, list run, key session, workout run, resume, piece whole run and passage, game tier, sung run, promotion round) asks `warmPlan` on the item's first take, gets a warm take ≤ min(markBelow(T), WARM_EXCUSE_SHARE × T) and ≥ the floor (drill and piece kinds; no warm-up when the floor is above that cap), one tier lower (game) or one rung lower (sung run); a miss lowers the second warm take by `missBpm`; no third warm take (round: no second); the hand-back take is exactly `next`; an in-session return (< 2 h) gets no warm-up; a never-played item gets none. Built over the content registry (every family's first step × every module), not a hand list. |
| W2 no warm arithmetic outside `tempo/` | this spec | `tests/tempoEngineSweep.test.ts` gains the patterns `WARM_`, `warmUnder`, `warmBpm`, `0.8 *` near a warm identifier; the allowlist entry for `drills/warmUp.ts` is removed with the file |
| W3 Phase-1 golden | this spec | the five state machines' take sequences (coach, list run, key session, piece, round) on a fixed seed are identical before and after the move (`daGolden`-style recording, recorded once before the move) |
| W4 evidence never lowers | this spec | a run of missed warm takes leaves `endBpm`, the clean tempo, the reliable tempo, rank, level, the pass log, the learning-rate book and the frustration counters unchanged; the visit fields move |
| W5 cold check intact | this spec | `spiralSweep` and `ladder` `passCold` still reach `RECORD_MIN` independent checks for an always-clean learner who warms up every session; a learner who misses the first warm take and plays the redo gets **no** cold credit that session (today's behaviour, `warmN === 1`), and does on the next session with a clean first warm take; no warm take is ever above `WARM_EXCUSE_SHARE` × the measuring take |
| W6 measuring take stays cold | this spec | after a declared warm-up, `measureDue`, `isCold(lastQual, at)` and `isMeasuringTake` give the same answers as with no warm-up |
| audit 5 `wo-rotation` | WORKOUT-SUBAREA | the first item of a session (which gets the warm-up) rotates; there is no fixed warm-up exercise |
| audit 9 `lt-engines` | LEVEL-TEST-ADAPTIVE | no test take calls `warmPlan` (`take: 'test'` → none) |

## 6. Spec-check (the checklist, answered)

1. Evidence unit: none moves (warm takes are not evidence for passes). Clean = the one grader's clean.
2. Pass rule: unchanged; sessions ≥ 2 h (`COLD_GAP_H`) decide the trigger, never days.
3. Memory vs skill: n/a: a warm-up credits nothing measured.
4. Tier / level: n/a, through no scorer.
5. Ready / round / level: the round keeps one warm take (§2.4).
6. Challenge keeps rising: the warm-up only adds ≤ 2 takes per item and never lowers the working tempo the step engine climbs from; the hand-back is `next` (the start engine's working tempo or the measuring tempo).
7. Courses: keys, guitar, bass (drills and pieces), drums (drill tempos, same coaches), voice (sung runs only; the physical warm-up kept), ear (no tempo items: n/a).
8. Modules: table §2.7.
9. Inputs: MIDI and mic the same (the grader decides the verdict); "none" input (untimed tap games): no tempo, n/a.
10. Beginner day 1: nothing played yet → no warm-up (§2.1 rule 1); the first take is the start engine's (untimed for new material).
11. Returner after 2 weeks / 3 months: the reached tempo steps down with the gap (`decayOf`, §2.1), and over 30 days the return session (SPEC-WORKOUT-SUBAREA, owner decision 2026-12-22); gapF at its cap (1.6); after 60 days the refresh trigger (calendar, forgetting) re-serves the item; its first take is still a warm-up from the last tempo, clamped by the floor.
12. Strong player placed high: placed items have no `endBpm` → no warm-up until played once; the test's start is the start engine's.
13. Teacher view: shows warm takes greyed as "Warm-up" in the take list (today's `takeDetail` field); no new view.
14. Offline / reload / device switch: the warm state is `{ plan, played }` inside each coach's resumable state (memory never-lose-progress); a reload mid-warm-up resumes at the same warm take; a device switch reads `endBpm` / last take from the synced records.
15. Gaming: farming warm takes for XP: comfort band ×0.3 and the per-item daily cap (6 full takes) already cover it; a learner cannot make a measuring take easier (its tempo is frozen at R); starting a "new session" every 2 h to get extra warm-ups costs real waiting time and gives nothing measured.
16. Wrongly held back: the warm-up cannot hold back (no lowering, ≤ 2 takes); a mic learner whose warm takes read as misses still hands back after 2.
17. Constants: §2.3 table (guess flags + §4.3 calibration).
18–19a. Display: no new screen; the existing "Warm-up" label and tempo line. One Hebrew and one English screenshot (390 px) of a warm take in the key session and the piece coach at build time, with the longest item names.
20. No two layers: §3.
21. Amendments: §8.
22. Owner principles checked: sessions-not-days, tempo-step-inputs, miss-drop-by-severity, pass-rule-freeze, never-lose-progress, hands-free-practice (warm takes start automatically, no tap), rubato-then-tempo, lead-rotation-rule, unified-engines, timing-cue-always, no-discouraging-zeros (a missed warm-up shows "Warm-up", never a score).

Adversarial simulation (spec-check §2): no rule here moves a level or a pass, so the four learner sims reduce to W4 (nothing lowers) and W5 (the cold check survives). The Phase 2 switch is gated on data (§4.3).

## 7. Decisions (owner 2026-12-18: all 7 approved per the recommended defaults)

1. **Does "a bit below" replace the fixed 80 % (Q42)?** Decided: yes, in Phase 2 only, and only if the shadow data shows a gain (§4.3); until then 80 % stays.
2. **Promotion round: one warm take, no redo?** Decided: keep the exception (the round must stay short and `ladder.ts` reads exactly one warm-up).
3. **Should a clean warm take count as a retention signal for the forgetting book?** Decided: no (it is a sub-maximal tempo; counting it would inflate retention).
4. **Voice physical warm-up (Range/SOVT) stays a block?** Decided: yes: it is vocal health content, not a tempo rule; it is out of this engine.
5. **Games: is a warm round worth it in a 2-minute game?** Decided: yes for games with a timed tier ≥ T3 (fast tiers), no below (the tier tempo is already slow).
6. **Remove the key session's fixed scale opener?** Decided: yes (owner lead-rotation rule; BYKEY-AUDIT G6), the scale stays as a prerequisite (`must`) only.
7. **Should a measuring take after two warm takes still count as a cold check** (the ladder accepting `warmN ≤ 2`, each ≤ `WARM_EXCUSE_SHARE`)? This touches a frozen pass rule. Decided: no change (today's rule; tune only from the spaced-review failure data, memory pass-rule-freeze).

## 8. Migration and amendments

- **Phase 1 (one release):** create `tempo/warm.ts` with today's numbers; move the measure functions to `drills/measure.ts`; route L3–L8 through `warmPlan` / `warmNext`; add the warm visit fields (§2.6); add the shadow inputs; delete L9, L10, the old counters; W1–W5 green. No stored data changes (the `kind:'warm'` take and the ladder warm fields are kept).
- **Phase 2 (after data):** switch `warmPlan`'s tempo to the arc formula behind one flag; W1 re-run; W3 golden re-recorded once.
- **Amended specs:** SPEC-PRACTICE-INTELLIGENCE.he §6.2א (the warm-up rule points here); SPEC-CLIMB-SYNC (the warm-up redo is the one graded drop, here); SPEC-TEMPO-ARC (`ARC_UNITS.warm` becomes the Phase-2 input); SPEC-KEY-SESSION / KEY-SESSION-2 (no fixed scale opener, `WARM_TAKES` gone); SPEC-PIECE (F6 warm-up through the engine, passages included); SPEC-SKILLS-FIX §1.4 (the round's warm-up through the engine, the exception kept); SPEC-DAILY-ALLOCATION (DA rule 1 warm line and the warm rotation removed; SPEC-WORKOUT-SUBAREA); SPEC-SUNG-TIME §15 (known sung runs warm up).

- **Built 2026-12-21 (owner report: a session opened on a passage at ♩132, no warm-up):** the piece coach's warm-up was the whole run only (`bps.ts` F6); §2.7's "a passage or the whole run" now holds: `Bps.passageWarm` — the session's first timed visit take of a passage known from an earlier session (recorded clean tempo, else the segment's estimate) is the declared warm-up through `warmPlan` (`kind: 'piece-run'`), `warmTo` = the ask it hands back to; a clean one says "Warm-up done" (`warmDone`), a miss goes to the visit's miss rules; it is no cold take (no cold pair for the learner rate) and never a step of the visit's exit streak. Opening line shown on screen as the toast (`sayBrief`), not only spoken. Tests: `tests/pieceWarmPassage.test.ts`, `e2e/pieceOpeningWarm.spec.ts`.
