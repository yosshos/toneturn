# SPEC-VARIATION-STEPS v1.2 (2026-12-15): the step down after misses, and the next improvisation axes

Doc status: canonical — v1.2 rewords one hand-roles item to the owner's Comping definition (SPEC-SOLO-PIANO v0.4 §0); v1.1 adds two improvisation amendments from piano-depth D (last section; D Q1 default); v1, owner-approved 2026-12-14 with all 4 defaults (§18): the step-down after misses (mirror of the streak→challenge rule, one counter, one ladder, every module; floor trigger 2 misses everywhere; a broken improvisation rule counts as a step-down miss only) and the next pack of improvisation axes, incl. time feel from L4 with a ±30 ms steadiness limit, improvisation only until the 2027-01-08 review (2026-12-14)

It records two owner decisions of 2026-12-14 (memory `step-down-after-misses`), the owner's addition of the same day on the time-feel baseline, and how both fit the code as it is on `redesign-v2` at 980f33dae.

**Legend.** [cited] a published reference the owner's decision rests on, quoted from the literature; its bibliographic details were not re-fetched this session. [V-repo] verified earlier in a repo doc (named). [V-web] checked on the web, but only titles or publisher descriptions. [A] an owner decision (memory or spec). [I] an app choice, no published source. [U] unverified: never a basis. **guess** marks a number with a calibration plan (§15, item 17).

---

## 0. Summary

**Part A, the step-down.** Today a streak of clean takes can bring a challenge take. The mirror rule: a run of misses brings a short easier take, then the hard version comes back.
1. The frozen tempo drop comes first, unchanged (`missBpm`, tempoRule.ts:330).
2. The step-down fires when the tempo is at its floor and the floor count is reached, or after 3 misses in a row on the same item (its unit, across its combinations).
3. It removes ONE axis: the one with the lowest measured success on that combination. With none measured, it uses the module's own easier step (untimed, hands separately, a smaller span, a simpler LH).
4. After 1–2 clean easier takes the axis comes back, in the same session. The return is owed; it is never an escape.
5. The easier take never counts as a pass, a history row or a climb for anything.
6. The rule shares one counter and one file with the challenge (`challenge.ts`), and it replaces the floor→untimed rescue and the piece's floor rescue as one ladder rung (no two layers, §4).

**Part B, improvisation axes.** Eight axes enter through the one shared selector (`pickVariation` / `pickConstraints`, variation.ts:197–281):
- register;
- a limited note pool;
- the 3rd on beat 1;
- rhythm on one note;
- space, and call and response;
- a sequence through the chords;
- dynamics;
- time feel.

Each axis has a sub-area, an opening level, an exact MIDI measure, its sources and what is left out. Time feel is measured against an on-the-beat baseline take played at the start of the session (owner addition, 2026-12-14). The baseline cancels any calibration error.

**Resolution gate (spec-check step 0).** `churn.py 7` (run 2026-12-14) reports RECORD_MIN and RECORD_SHARE re-tuned twice. Neither is touched here, and no pass rule is touched.
- **Learner-facing delta:** per stuck episode, 1–3 easier takes (about 1–2 minutes) replace up to 2 more failing takes at the floor, plus a new kind of practice (8 axes).
- **Cost:** about 16 agent-hours and 16 test files (§17).
- **Safety net:** the pass rule and spaced review are untouched; the step-down only changes which take comes next.
- **Evidence:** an owner decision backed by research (§7), not intuition-tuned thresholds. The counts are the owner's (3 misses, 1–2 clean takes, 1 axis) or existing constants.

---

## 1. The code today (file:line, redesign-v2 at 980f33dae)

| What | Where | What it does now |
|---|---|---|
| The shared variety selector | `src/engine/drills/variation.ts:227` `pickVariation`; `:197` `pickConstraints`; `:187` `axisScore`; `:183` `comboKey`; `:168` `varyEligible` | One selector for Drills, By key and the improvisation rounds (B11, merge f9c3db31f). Order: least used ÷ most used + measured success (unknown = 0). Never the same combination twice in a row (`prevCombo`, `comboKey`). Stack room 1 → 2 from L4 → 3 from L6 (improvisation) or from tier 4 / tier 6 (Drills). |
| The axis table and constraints | `src/engine/drills/variationAxes.ts:50` `VARIATION_AXES`; `:123` `CONSTRAINTS`; `:158` `conFits`; `:170` `constraintsFor`; `:146` `CON_SESSION_SLOTS`; `:405` `axisUse`; `:434` `axisWeak` | One row per axis; improvisation constraints carry a rule card, an axis, a slot and a level window. `axisWeak` = kept ÷ measured per constraint (`ItemState.con`, types.ts:1350) or the variation items' clean share. |
| Constraint measure | `src/engine/improv/stageMeasure.ts:305` `measureConstraints` → `src/engine/ruleCards.ts:1575` `checkCard` | Each constraint is a rule card measured on the improvised line (above `split`). SHADOW: never changes a verdict until the 2027-01-08 review (stageMeasure.ts:69–73). |
| Stage measure, tempo fit | `stageMeasure.ts:334` `measureStage`; `:284` `tempoFit`; `:181` `STAGE_LIMITS` | The stage verdict's measures (strong-beat chord tones, in-scale share, thin bars, gaps, steadiness, swing). |
| The challenge (streak side) | `src/engine/challenge.ts:275` `chalDue`; `:205` `chalTau`; `:219` `ChalCount`; `:319` `chalEnd` | Asked by every module: `coach.ts:678`, `keyCoach.ts:2331`, `exerciseGroup.ts:278`, `piece/bps.ts:2052`. Needs `tidy ≥ 2` (clean takes in a row on the span) and the last two timed takes clean (`:296–299`). |
| The streak counter (`tidy`) | computed separately in `drills/coach.ts:575`, `:710`, `:1968`; `keyCoach.ts:2331` (`ch.tidy[rung]`); `exerciseGroup.ts:140`; `piece/bps.ts:2052` | Five copies of "clean in a row". |
| The frozen tempo drop | `src/engine/drills/tempoRule.ts:196` `missGrade`; `:330` `missBpm`; `:258` `stepVerdict`; `:265` `nextMissRun`; `:71` `noTempoPenalty`; `:291` `musicalFloor`; `:311` `floorBpm`; `:309` `MIN_BPM` | Severity-scaled drop (memory `miss-drop-by-severity`). |
| The one frustration ladder | `tempoRule.ts:382` `FRUSTRATION`; `:437` `frustration`; `:485` `floorRescue`; `:356` `easierOffer` | Per unit: segment (piece), item (key session), key (family coach), list. |
| Floor → untimed (owner 2026-12-11) | `tempoRule.ts:444–447` (segment: 2 misses at the floor → untimed rescue); `:457–463` (item: `FLOOR_MISSES` 4 at the floor → once untimed → limit); `keyCoach.ts:65`, `:1829–1846` `floorMiss` (hands separately on piano RL, else free time) | Two counts for one idea. |
| The piece spot-fix | `piece/bps.ts:2192` (the spot visit, `why: 'spot'`); `:2339–2400` (spot accuracy, the ladder: untimed → narrow → stall → park); `:2251`, `:2281`, `:2308` (`floorRescue` on runs and visits); `:925–931` (ornament spans) | Memory `piece-spot-fix`. |
| Take kinds | `src/engine/drills/tendency.ts:28–39` `TAKE_KIND` | `remedy`: history, staircase, passes and tendencies all false. |
| Improvisation LH ladder | `src/engine/improv/stageLadder.ts:40` `LH_RHYTHM_BY_LEVEL`; `:63` `LH_ROLE_RANK`; `:27` `StageLh` | The rhythm and role of the LH by level. |
| Improvisation closer, lead rotation | `src/engine/improv/closer.ts:46` `closerStage`; `:96` `stageFrontier`; `drills/keyCoach.ts:1051` `leadRotate` | The closer is always last and never leads; the frontier rotates its lead. |
| Latency calibration | `src/engine/latency.ts:118` `steadyOffset`; `:89` `STEADY`; `:136` `NUDGE`; `:170` `adaptStep`; `:83` `HABIT_MS`; `src/engine/latencyRoute.ts:54` `routeStatus`, `:106` `routeMs`; `src/ui/latencyGate.ts:104` `adaptRouteCalibration`; `src/engine/drills/analyze.ts:716–731` `analyzeTake` | Per-route stored delay. `analyzeTake` regrades a take whose onsets sit at a steady offset of 40 ms or more with that offset removed. Two agreeing steady takes nudge the stored delay. |
| Existing time-feel cards | `ruleCards.ts:1014` `behind`, `:1024` `ahead`, `:1450` `placement` | Absolute window: each on-beat note 10–90 ms late / early, no baseline, no spread. |
| Other cards reused below | `ruleCards.ts:750` `three-on-one`; `:641` `guide-target`; `:956` `rest-bar`; `:1034` `sparse`; `:1048` `call-response`; `:1072` `motif-dev`; `:1162` `full-range`; `:1219` `accent-off` | |
| Motif transforms | `src/engine/improvPhrasing.ts:98` `Transform`; `:105` `motifReturns`; `:28` `phrasesOf` | Classifies a cell's return as exact / sequence / inversion / displaced / rhythm. |
| Velocity bands | `drills/analyze.ts:887–915` (`velocityBand`, the cresc slope) | Used by the Drills dynamics lenses (`keyIndex.ts:322` `LENSES`). |

Two findings the build must handle:
- **F1.** `analyzeTake` (analyze.ts:719) removes a steady offset of 40 ms or more before grading. `adaptStep` (latency.ts:170) moves the route's stored delay after two agreeing steady takes. Left as they are, a deliberate 50 ms lay-back would be erased from the measure and then moved into the calibration. §10.5 fixes both.
- **F2.** "Clean in a row" is computed in five places, and "missed in a row" in three more (`MissRun.run`, `ks.floor`, the piece's `v.misses`), with different keys. So "one shared counter" needs a refactor, not only a new function (§3 lists them all).

---

# Part A. The step-down

## 2. The rule

### 2.1 Words

- **Combination:** what a take asks, as its item id. A plain item is its own id. A variation take has its own id with suffixes (`:lens-…`, `:feel-…`, `:con-…`; variationAxes.ts:95).
- **Unit:** what the run is counted on. It is the module's existing frustration unit, the same key today's `tidy` uses (§3 table): a rung of the key session, an item of a list or of the family coach, a span (visit) of the piece, a stage of improvisation. **All the combinations of one unit count together.** The selector never draws the same combination twice in a row (variation.ts:197–225), so a run counted per combination would almost never reach 3. The combination is used only to choose which axis comes off (§2.3).
- **Axis of a combination:** each lens, feel, register, rhythm, colour, split or constraint the id carries (`axisOf`, variation.ts:98, and the `plus` list).
- **Clean, for the run:** today's gate, unchanged: verdict clean and the module's quality gate (`stepQuality ≥ 0.6` on a speed-stage take, coach.ts:575 / :710, keyCoach.ts:1960). The family coach's own slower take is **neutral** (exerciseGroup.ts:258–261 zeroes nothing new).
- **Miss, for the run (T2):** `stepVerdict(m, g) === 'miss'` (tempoRule.ts:258). An `almost` **clears both runs**, as today (`tidy` → 0; `nextMissRun` clears, tempoRule.ts:269). A take that `noTempoPenalty` excuses (tempoRule.ts:71), or that the severity grade does not count (`g.counts` false), is **neutral**: it neither adds nor clears.
- **Not clean in a row (`notClean`):** a separate count, kept beside the run. Any take that is not clean, `almost` included, adds 1; only a clean take clears it; a neutral take leaves it. This is what today's floor and piece counts read (bps.ts `v.misses`, keyCoach.ts `ks.floor`).
  - So an `almost` clears the miss run (T2) but still counts toward T1 and the piece's narrow and stall.
  - **T1** reads `notClean` counted over takes at the floor only (`floor`: reset when a take is above the floor).
- **Constraint not kept (the practice verdict):** the run reads one practice verdict per take, not two. On an improvisation constraint take whose stage verdict is clean, the practice verdict depends on the scored constraints:
  - all of them kept → the practice verdict is clean;
  - any one not kept → it is `miss` (Q2, default yes). The clean run is cleared too, so no challenge follows a broken rule.
  - The stage verdict itself, its history and its marks stay clean: the shadow rule holds, and only the next take changes.
  - A stage verdict that is not clean is read as usual, whatever the constraints did.
  - A constraint the card could not score (`total < min`) is ignored.
- **Easier take:** the take the step-down asks. Kind `remedy` (TAKE_KIND, tendency.ts:35).

### 2.2 Trigger (after the frozen drop)

The frozen tempo drop runs first on every miss, exactly as today. The step-down is decided after it, on the same take. It fires when either holds:
- **T1, floor:** the take was at the unit's floor, and the not-clean takes in a row at the floor reached `STEP_FLOOR_MISSES` = 2. This is the owner's 2026-12-11 count, now used for every unit (Q1). The floor is the unit's own, as today:
  - the musical floor of a passage (`musicalFloor`, tempoRule.ts:291);
  - the key session's `MIN_BPM` = 40 (keyCoach.ts:67);
  - `floorBpm` / `MIN_BPM` = 30 elsewhere (tempoRule.ts:309–311).

  The step-down does not unify these floors; it only reads `atFloor`.
- **T2, run:** 3 misses in a row on the unit (`STEP_RUN_MISSES` = 3) [A].

Takes on other units in between neither add nor clear a unit's run, as `tidy` per rung or span works today.

**Fatigue comes first.** When the same take also reaches `FATIGUE_MISSES` (tempoRule.ts:92, the grade's `rest`: "suggest a break"), the line suggests the break as today. The step-down is the next take only if the learner goes on, and the break suggestion resets the run as today (`g.rest`, tempoRule.ts:272).

### 2.3 Action: remove ONE axis

1. **Candidates:** the combination's axes (§2.1). A plain item has none.
2. **Measured success of each candidate**, always as a 0–1 share of its target met, so different axes compare on one scale. The first source that has data is used:
   - (a) this session's takes on this combination: a constraint's `ok / total` (`ConstraintResult`, stageMeasure.ts:89); a Drills axis turned into the same share, namely
     - dynamics: `bandHit`, the share of notes in the band (analyze.ts:894), or the cresc as 1 / 0;
     - touch: the share of notes with the asked articulation;
     - swing feel: 1 / 0 for the ratio in its band (`STAGE_LIMITS.swingLo` – `swingHi`);
     - time feel: 1 / 0 (§10.3);
   - (b) the combination's stored marks (`ItemState.con` for constraints: ok ÷ n);
   - (c) the learner's `axisWeak` value for that axis (variationAxes.ts:434), already a share.
3. **Remove the lowest.** Ties, and axes with no per-axis measure (register, rhythm, colour, split, licks), break in this order:
   1. the axis added last (the last of `plus`, then the main one): fading undoes the last scaffold first [I];
   2. then the lower `axisWeak`;
   3. then the session's hash draw (`varyHash`, variation.ts:160).
4. **The easier take** is the combination minus that axis. A one-axis combination steps down to the plain item.
5. **No measured axis at all** (a plain item, or nothing measured anywhere): the module's own easier step, which already exists:

| Module | Easier step (fallback) | Where it is now |
|---|---|---|
| Key session (By key), By topic, daily workout, family coach | Hands separately on a piano RL item, else one take in free time | keyCoach.ts:1841–1846; tempoRule.ts:356 `easierOffer` |
| Piece coach | An untimed pass of the spot; then narrowing to the failing bar and its entry. On an ornament span: ornaments off, when their kept share is lower than the notes' accuracy | bps.ts:2394–2400; ornaments: bps.ts:925–931, memory `ornaments-two-marks` |
| Lists (Drills hands-free, Licks, Encore) | One take in free time when the item has a free-time stage (`freeOk`), else none (the list's own move-on stays) | tempoRule.ts:356 |
| Improvisation stage (plain take) | The LH one rung down: first its rhythm, to the previous *different* value of `LH_RHYTHM_BY_LEVEL` (stageLadder.ts:40: whole, half, charleston, charleston-push, pool; L1–L3 have none below); else its role, to the role ranked one lower (`LH_ROLE_RANK`, stageLadder.ts:63; root has none below). With neither, there is no easier step: the unit stays on the frozen ladder (its leave) | stageLadder.ts:40, :63 |
| Voice | n/a for now: no voice variation axis exists, and the run rungs step down on their own grid (`gridLadder`, tempoRule.ts:498). Voice joins when it gets an axis. | |

"A simpler harmony" for improvisation (a vamp in place of the changes) does not exist in the code. It stays out until it is built as an axis (§12).

### 2.4 The easier take

- **Tempo:** the tempo the frozen drop asked for the next take (the floor on T1). Never higher. The easier take never climbs: kind `remedy` has `staircase: false`.
- **It writes nothing that can pass:** no pass check, no history row, no staircase move, no tendencies (`TAKE_KIND.remedy`, tendency.ts:35). It writes no `ItemState.con` marks, so the easier combination's marks cannot be farmed.
- **The challenge's slump guard still sees its misses** (SPEC-PRACTICE-LOOP I18, as keyCoach.ts:1855–1858 does today for the hands-separately take):
  - a missed easier take is added to `recent` and clears the unit's clean run;
  - a clean easier take is added to neither, so easy takes never inflate the clean rate or bring a challenge.
- **It does count:** active time, the session's minutes and XP for time played, under the existing rule for untimed takes (owner 2026-12-11 Q3: untimed takes give XP). The streak counts as practice.
- **Never nested:** while a step-down is open, no second one starts. A miss on the easier take goes to §2.6.

### 2.5 Return (required)

- After `RETURN_CLEAN` clean easier takes in a row, the next take is the hard combination again, at the tempo it left at.
- `RETURN_CLEAN` is 1 when the take that triggered the step-down graded `hold` or `one` (≥ 75 % right, tempoRule.ts:82). It is 2 when it graded `two` or `reset` [A, owner's "1–2", split by the existing severity grade].
- The return take is an ordinary take: it can be clean, add to the run and, later, meet a challenge.
- **The return bypasses the selector.** It is exempt from "never the same combination twice in a row" (`prevCombo`, the item's last `hist` mark). Easier takes are not written to `hist`, so without the exemption the selector would refuse the return.
- **The return per kind of easier step:**

| Easier step | The return | What is owed if it cannot happen |
|---|---|---|
| An axis off | the full combination | the combination id |
| Untimed | the same span or item timed again at the tempo it left (today's `floorRescue` 'timed') | the unit, timed |
| Hands separately | hands together at that tempo | the unit, hands together |
| LH one rung down | the stage's own LH | the stage id |
| Piece narrow | the join backwards, which is the existing return of the spot loop (memory `piece-spot-fix` rules 3–4) | the trouble span, as the piece's trouble memory carries it today (rule 5): nothing new |
| Piece ornaments off | the span with ornaments | the ornament span |

### 2.6 No escape, no loop

- **Easier takes are capped** at `STEP_MAX_EASY` = 3 (**guess**). If they end without `RETURN_CLEAN` clean takes, the combination is left for the session by the ladder's existing leave: `park` (piece), `limit` (key session), `next` (lists), `park` (family coach). An **owed return** is stored on the combination.
- **An owed return is paid in the next session**, as the same carry as the piece's trouble memory (memory `piece-spot-fix` rule 5) and invariant I7 (SPEC-PRACTICE-LOOP §9):
  - **Where:** at the unit's first visit after its cold take (`take.coldCheck`, `VaryTakeInfo`, variation.ts:101), which stays first and cold. For a variation, it comes at the unit's first visit the selector may vary (the first visit is straight, variation.ts:236). The owed combination replaces the selector's pick once.
  - **A time-feel combination** is paid after the session's baseline (§10.2), and dropped if the baseline is unsteady.
  - **As built (2026-12-14):** the record is `ItemState.owed` (by unit, `challenge.ts` `StepOwed`), saved by the screen from `CoachNext.owedItems` and read back by `coachStart`. It carries the tempo it left (`bpm`, `per`, or `nps` for a varied take), the item, and for a variation the combination itself. A varied take's return is paid by `coach.ts` `varyArm` (By topic, the daily workout, the lists, and the key session's varied takes); the key session's own floor step-down is paid by `keyCoach.ts` `payOwed` when the item's speed stage opens, as the take after the warm-up at the tempo it left. Both say the line of §6 once. A teacher's exact assignment pays nothing and drops nothing.
  - **Dropped, with no line, when it can no longer be played:**
    - the stage's level left the constraint's window (`from` / `to`);
    - MIDI or the velocity calibration is gone;
    - a teacher made the item exact;
    - the unit was passed meanwhile.

    The drop is logged for the sweeps (`stepWhyNot = 'owedGone'`).
- **At most `STEP_MAX` = 2 step-downs per combination per session (guess).** A third trigger goes straight to the leave, with the owed return.
- **Session end:** if the session ends during the easier takes, the return is owed too. The step-down still fires in the session's last minutes (it is help, not a challenge), but it is never started inside the closer's last take.

### 2.7 Where it never fires

| Context | Why |
|---|---|
| A level test, a placement probe, a promotion round | It measures; owner rule. SPEC-PRACTICE-LOOP I10 keeps the challenge out of the same places. |
| A cold or measuring take (`take.coldCheck`, variation.ts:101; the challenge's `coldPending`, challenge.ts:256, only says one is still to come) and a retention or review take (`TAKE_KIND.retention`, `review`) | A cold check must stay cold. A miss on a cold take still counts toward the unit's run afterwards; only the step-down itself waits for the next practice take. |
| A challenge episode and its follow-ups (`ChalEpisode` in flight) | The follow-ups already have their own rule (I19). |
| A warm-up take, the closing return to the scale, the lead-in | They are not practice of a combination. |
| A teacher's exact assignment ("!", `off` in `VaryCtx`, variation.ts:151) | The teacher fixed the material. |
| The time-feel baseline take (§10.2) | It is a reference, not practice. |

### 2.8 Interactions

- **Lead rotation** (memory `lead-rotation-rule`, keyCoach.ts:1051 `leadRotate`; closer.ts:96 `stageFrontier`): a step-down never changes which exercise leads. An owed return is paid at the item's first visit in the next session, wherever that visit falls. It never makes the item the lead, and it is not a tempo-build exception.
- **The closer** (closer.ts:46): the closer is ordinary practice on a stage not yet passed, so the step-down may fire inside it. The easier takes share the closer's time (`closerMs`). If that time ends first, the return is owed. A closer never becomes a step-down's plain fallback for another item.
- **The challenge:** the two rules read one counter (§3). A clean run of 2 makes a challenge possible; a miss run of 3 makes a step-down due. They can never both be due on one take. After a step-down the run is 0, so no challenge comes before two clean takes of the hard combination.
- **Hands-free** (memory `hands-free-practice`): the step-down needs no tap. The line (§6) is shown, then the count-in starts the easier take.
- **Show me** (memory `miss-drop-by-severity`): under half right the app still only *offers* Show me. The step-down does not auto-play anything.

## 3. One counter, one place

`challenge.ts` becomes the one home of the run:

```ts
/** Per unit: clean (> 0) or missed (< 0) takes in a row, and not-clean takes in a row at the floor. */
export type PracticeRun = Record<string, { n: number; notClean: number; floor: number }>;
/** n: clean (> 0) / miss (< 0) in a row; 'almost' clears n. notClean: not clean in a row ('almost' adds), only clean
 *  clears it. floor: notClean over takes at the floor. 'neutral' (excused, own slower take, not counted by the grade)
 *  leaves all three. The verdict passed is the practice verdict (§2.1). */
export function runNext(run: PracticeRun, unit: string, v: 'clean' | 'almost' | 'miss' | 'neutral', atFloor: boolean): PracticeRun;
export const runClean = (run: PracticeRun, unit: string): number => Math.max(0, run[unit]?.n ?? 0);   // today's `tidy`
export const runMiss  = (run: PracticeRun, unit: string): number => Math.max(0, -(run[unit]?.n ?? 0));
/** The mirror of chalDue: is a step-down due on this take? Pure; sets stepWhyNot for the sweeps. */
export function stepDue(run: PracticeRun, o: StepDueIn): boolean;
```

Every "in a row" counter today, and what happens to it:

| Counter | Where | Key today | After |
|---|---|---|---|
| `tidy` (clean in a row) | coach.ts:575, :710, :1968 | the session (one number) | `runClean` keyed by the family coach's unit (the key) |
| `ch.tidy[rung]` | keyCoach.ts:1573, :1858, :1960, :2331 | the rung | `runClean`, same key |
| `ch.tidy` | exerciseGroup.ts:140, :258–264 | the list item | `runClean`, same key; the own slower take is `neutral` |
| `ch.tidy` | piece/bps.ts:2010, :2052 | the span | `runClean`, same key |
| `MissRun.run` (misses in a row, plus the bars, rights and nps it carries for the severity grade) | tempoRule.ts:265; read at coach.ts:1250, keyCoach.ts:1575, Drills.tsx:2934, handsFree.tsx | the item | the count comes from `runMiss`; `MissRun` keeps only what the severity grade needs (`rights`, `bars`, `nps`, `same`) |
| `ks.floor` (not clean at the floor) | keyCoach.ts:1829–1840 | the rung | `run[unit].floor` |
| `v.misses`, `lad.miss` (a visit's or a run block's not-clean takes, `almost` included) | bps.ts:2245–2400 | the visit / block | `run[unit].notClean` with the visit's span (or run block) as the unit. The piece's narrow (2) and stall (3) keep reading not-clean takes, as today; they do not read `runMiss`, so an `almost` still narrows. `v.misses` resets where it resets today (a new visit), by starting a new unit key. |

- **One deliberate change:** the family coach's clean run moves from session-wide to per key. A clean take on key A no longer counts toward a challenge on key B. The challenge's own sweeps (SPEC-PRACTICE-LOOP I10, I17, I18) must still pass. This is the only effect on the challenge.
- `ChalDueIn.tidy` is replaced by `runClean(run, unit)`.
- The local computations in the table are deleted. Each module calls `runNext` once per graded take.
- `stepDue` reads `runMiss`, the floor fields and the no-fire contexts of §2.7. It uses the same `module` and `mat` fields as `chalDue`, and the same trace as `chalTrace` (`stepTrace`), so the principle sweep proves every module asks it.
- **Which axis to remove** is picked in `variation.ts` (`pickStepDown(ctx)`), beside `pickVariation`, from the same `VaryCtx`. It never writes a second selector.
- **The ladder:** `frustration()` (tempoRule.ts:437) gains one output field, `ease?: Ease`, where `Ease = { kind: 'axis'; axis: AxisId } | { kind: 'untimed' } | { kind: 'hands' } | { kind: 'narrow' } | { kind: 'lh' }`. The fields `untimed` and `rescue` fold into it.

## 4. No two layers: what it replaces

| Today | After | Delete |
|---|---|---|
| Segment floor rescue: 2 misses at the floor → untimed, `floorRescue` reads its outcome (tempoRule.ts:444–447, :485) | T1 with fallback `untimed`; the return of §2.5; §2.6 replaces "untimed misses → leave" | `FrustStep.rescue`, `FrustStep.untimed`, `floorRescue`, `FRUSTRATION.floor`, bps `v.rescue`, `rescueFails`, `s.rescued` (bps.ts:2251–2310) |
| Item floor: 4 misses at the floor → once hands separately or free → limit (tempoRule.ts:457–463; keyCoach.ts:1829–1846) | T1 at 2 (Q1) with fallback `hands` / `untimed`; the return of §2.5 | `FRUSTRATION.item.floorMisses`, `FLOOR_MISSES` (keyCoach.ts:65), `ks.floorHelp` and the `ks.floor = FLOOR_MISSES - 2` reset (keyCoach.ts:1838–1840) |
| Piece spot: far under "almost" (accuracy < 0.7) → untimed first; 2 misses → narrow; 3 → stall (bps.ts:2394–2400) | The piece keeps these as its own extra triggers, set by the owner on 2026-12-08: `far` fires on one take, narrow at 2. They are now `stepDue` inputs, not a second path, and the easier step each picks is an `ease` (`untimed`, `narrow`). The return per kind is §2.5's table: narrow returns by the join-backwards, untimed by the timed take. The local loop's climb (memory `piece-spot-fix` rule 3) is the climb, not a step-down: it stays. | nothing beyond the rescue fields above |
| The `tidy`, `MissRun.run`, `ks.floor`, `v.misses` and `lad.miss` counters (§3 table) | `runNext` / `runClean` / `runMiss` | the local computations listed in §3 |
| The absolute `placement` window for `behind` / `ahead` (ruleCards.ts:1450) | The baseline-relative measure (§10) | `placement` |

A grep test (§14, S3) fails if any deleted name comes back.

## 5. Course and module coverage

| Course | Applies | Notes |
|---|---|---|
| Keys (piano) | yes | every module below |
| Guitar, bass | yes | same coaches; the fallback is free time (no hands-separately step) |
| Drums | yes, fallback only | no drum variation axes are built; the fallback is the drum coach's free-time take where `freeOk` |
| Voice | n/a for now | §2.3 table |
| Ear | n/a | no tempo ladder, no axes; answers are not takes |

| Module | Fires | Axes it can remove | Fallback |
|---|---|---|---|
| Key session (By key) | yes | lens, feel, register, rhythm, colour, split, licks; improvisation constraints in the improvisation slot and the closer | hands / untimed |
| By topic, family coach | yes | same | hands / untimed |
| Daily workout blocks | yes, on blocks that climb a tempo | same | untimed |
| Lists (Drills hands-free, Licks, Encore) | yes | the lens or axis of the item | untimed if `freeOk` |
| Piece coach | yes | ornaments | untimed, narrow |
| Improvisation stages (By key, closer) | yes | the round's constraints, incl. Part B | the LH ladder |
| Level test, rounds, placement, cold checks, review | never | — | — |
| My song | yes when it runs on the piece coach | as the piece | as the piece |
| Games | n/a | no takes | — |

## 6. The line the learner sees (one line, en / he)

It is the coach's one feedback line (memory `practice-feedback-short`). It never says a bare "not yet" (memory `never-bare-not-yet`): it names what was measured against what is asked, what was removed, and that it comes back. No zeros (memory `no-discouraging-zeros`). Tempos go in their own `<bdi>`; an English axis name inside Hebrew goes in its own `<bdi>`. The removed axis is named by `axisVarName` / `conName`, which already exist in both languages.

`{R}` is the return count: en "1 clean take" / "2 clean takes", he "פעם אחת נקי" / "פעמיים נקי" (`RETURN_CLEAN`, §2.5). `{a}` is the take's measured share of notes right and `{goal}` the clean line (both as today's miss line shows them).

| When | en | he |
|---|---|---|
| Axis off, measured (k ≥ 1) | `{Axis}: {k} of {n} (aim {t}). Without it for now; after {R} it comes back.` | `{axis}: {k} מתוך {n} (היעד {t}). בינתיים בלי זה; אחרי {R} זה חוזר.` |
| Axis off, measured k = 0 | `{Axis} is the hardest part here (aim {t} of {n}). Without it for now; after {R} it comes back.` | `{axis} הוא החלק הקשה כאן (היעד {t} מתוך {n}). בינתיים בלי זה; אחרי {R} זה חוזר.` |
| Axis off by tie (no per-axis measure) | `{a}% right (clean is {goal}%), {m} times in a row. Without {axis} for now; after {R} it comes back.` | `{a}% נכון (נקי זה {goal}%), {m} פעמים ברצף. בינתיים בלי {axis}; אחרי {R} זה חוזר.` |
| Fallback: untimed | `At ♩{bpm}: {a}% right (clean is {goal}%). Without the click for now; after {R}, back at ♩{bpm}.` | `ב־<bdi>♩{bpm}</bdi>: {a}% נכון (נקי זה {goal}%). בינתיים בלי קליק; אחרי {R}, חזרה ל־<bdi>♩{bpm}</bdi>.` |
| Fallback: hands separately | `At ♩{bpm}: {a}% right (clean is {goal}%). Each hand alone for now; after {R}, together again.` | `ב־<bdi>♩{bpm}</bdi>: {a}% נכון (נקי זה {goal}%). בינתיים כל יד לבד; אחרי {R}, שוב יחד.` |
| Fallback: LH one rung down (improvisation) | `{Factor}: {measured} (aim {target}). A simpler left hand for now; yours comes back after {R}.` | `{factor}: {measured} (היעד {target}). בינתיים יד שמאל פשוטה יותר; שלך חוזרת אחרי {R}.` |
| Return: axis | `Back on: {axis}.` | `חוזרים: {axis}.` |
| Return: untimed | `Back in time: ♩{bpm}.` | `חזרה לקצב: <bdi>♩{bpm}</bdi>.` |
| Return: hands | `Hands together again.` | `שוב שתי הידיים יחד.` |
| Return: LH | `Your left hand again.` | `שוב יד שמאל שלך.` |
| Owed return, next session | `First, {axis} again: it came off last time.` | `קודם {axis} שוב: בפעם הקודמת זה ירד.` |

Notes:
- In Hebrew, `{axis}` is wrapped in `<bdi>` whenever the name holds a Latin character (for example `p`, `f`, `♯9`). No isolate ever holds a list: a stacked combination's names stay outside isolates, joined by the Hebrew list wording.
- `{m}` and `{n}` are digits, so the Hebrew needs no gender agreement ("3 פעמים").
- The Hebrew "it" is "זה" (neutral), so any axis name fits.
- The piece's narrow line is today's line; only its return part comes from here.
- An improvisation stage has no "% of notes right". Its LH line names the stage's worst failing factor (`stageFactors`, stageMeasure.ts:604) with its measured value and target, in the factor's own wording from the existing miss line. On a stage take, the tie row uses the same factor in place of `{a}% right`.
- `{a}` is never 0 in a shown line: a take under 1 % right says "Most notes missed (clean is {goal}%)" / "רוב הצלילים לא נוגנו (נקי זה {goal}%)".

**Display.** No new screen and no new component: the line uses the existing coach line slot, and the removed and returned axis show in the existing round chips (`StageConstraintChips.tsx`) with the removed chip struck through and a legend entry ("Off for now, comes back" / "ירד בינתיים, יחזור") (memory `symbol-legend`). At build: Hebrew and English screenshots at 390 px and 1280 px of each row above, with the longest axis name (`Skip down, step up` / `קפיצה למטה, צעד למעלה`) and ♩208. They are reviewed for wrapping, RTL order and the `<bdi>` isolates.

## 7. Evidence

- **Guadagnoli & Lee 2004**, the challenge point framework (*Journal of Motor Behavior* 36(2), 212–224): learning is best at a functional difficulty matched to the learner's level. Too hard yields too little usable information. A miss run at the floor is the signal of "too hard". [cited]
- **Wilson, Shenhav, Straccia & Cohen 2019**, "The Eighty Five Percent Rule for optimal learning" (*Nature Communications* 10, 4646): for a broad class of gradient learners, training error near 15.87 % (about 85 % success) maximises learning rate. Three misses in a row is far below 85 %, so the step-down moves the take back toward that band; the return keeps it from settling below the band. [the model is for learning algorithms and is applied to people by analogy, which the paper itself discusses; cited]
- **Bandura** (1977, "Self-efficacy", *Psychological Review* 84(2); 1997, *Self-Efficacy: The Exercise of Control*): mastery experiences are the strongest source of self-efficacy, and repeated failure lowers it. A short success experience before retrying protects persistence. [cited]
- **Scaffolding and fading** (Wood, Bruner & Ross 1976, *J. Child Psychology and Psychiatry* 17): support is withdrawn as competence returns. The required return is the fading. [cited]
- The pieces of the rule (3 misses, 1 axis, 1–2 clean, the return) are the owner's [A]. The numbers in §2.6 are **guesses**.

---

# Part B. Improvisation axes

## 8. How an axis enters

Every axis below:
- is a row of `VARIATION_AXES` (variationAxes.ts:50) with `improv: true`;
- has its constraints as rows of `CONSTRAINTS` (`:123`): a rule card, an axis, a slot and a level window;
- is measured only by `measureConstraints` → `checkCard` (stageMeasure.ts:305), in SHADOW like B11: it never changes a stage verdict until the 2027-01-08 review;
- is drawn only by `pickConstraints` (variation.ts:197).

A constraint that cannot be measured on the learner's input is not offered (memory `step-down-after-misses`: "an axis that cannot be measured stays out"). It is not shown as "not measured" either. MIDI only for velocity and time feel; the pitch-only axes also run on the mic path where the stage itself runs.

**Sub-area.** Improvisation has two sub-areas (`StageSub`, stageLadder.ts:17): **lines** and **vocabulary**. Every axis below is a lines axis, because it shapes how the line is built, not which vocabulary item is used. A constraint take is its own item (`:con-…`), so it never credits a sub-area's pass; it only feeds `axisUse` / `axisWeak` (memory `pass-rule-freeze`).

**Slots** (one constraint per slot per take; `conFits`, variationAxes.ts:158). New slots: `range`, `pool`, `target`, `touch`, `feel`. Fit rules beyond one-per-slot and one-per-axis:
- `pool` is a line rule: it does not fit with the `line` slot (an interval rule plus a pool rule can be impossible together), nor with `texture`.
- `target` does not fit with `pool: three` (three notes may not include the 3rd) or `texture`.
- `space` constraints use the `density` slot (they fight density contrast).
- `range`, `touch` and `feel` fit with anything except: `feel` (time feel) does not fit with `density` (space distorts the on-beat sample) and `touch` does not fit with `texture: block` (a block chord has one velocity per hand).

## 9. The next pack

Notation used in the formulas:
- L = the improvised line: the notes above `split`, in the windows (stageMeasure.ts:47, `line()` in ruleCards).
- P = its phrases (`phrases()`, ruleCards.ts:164: a gap of more than 0.9 beat starts a new phrase).
- S = the chord spans of the lead sheet (`g.scales`).
- `tonesOf(s.iv)` gives the 3rd and 7th of a span.
- A card returns `{ ok, total }`. **Kept** means `ok / total ≥ pass` with `total ≥ min`.
- **Unscored:** with `total < min` the card is not scored. The round's chip says nothing for it (never a zero), and for the step-down it is neutral (§2.1). A continuous player at L1–L3 often plays one long phrase, so the phrase-based cards (`reg-switch`, `one-note`, `space-call`, `dyn-cresc`) are then unscored, never failed.

### 9.1 Register (axis `register`, slot `range`)

| Constraint | Opens | Measure (MIDI pitch) | Kept |
|---|---|---|---|
| `reg-top` top only | L2 | items = notes of L; ok = midi ≥ 72 (C5) | ≥ 0.9, min 8 notes (**guess**) |
| `reg-low` bottom only | L2 | items = notes of L; ok = midi ≤ 67 (G4) | ≥ 0.9, min 8 notes (**guess**); not offered when `split` > 60 (the LH leaves too little room) |
| `reg-switch` switch register per phrase | L3 | items = pairs of consecutive phrases with ≥ 3 notes each; ok = the medians' gap ≥ 7 semitones | ≥ 0.75, min 3 pairs (**guess**) |
| `reg-octave` a range of one octave | L3 | per chorus: max − min of L ≤ 12; items = choruses | all choruses, min 8 notes a chorus |
| `reg-wide` two octaves or more | L4 | the existing card `full-range` (ruleCards.ts:1162): max − min ≥ 24 over the whole take | its own pass (1) |

Sources: register as a variable of a line is the owner's [A]; the zones and the 7-semitone switch are [I]. No published exercise design was verified [U].

Left out:
- the Drills register move ("an octave away", `reg:up/down`), which stays a Drills axis;
- registers per hand.

### 9.2 A limited note pool (axis `note-pool`, slot `pool`)

| Constraint | Opens | Measure | Kept |
|---|---|---|---|
| `pool-ct` chord tones only | L1 | items = notes of L; ok = pitch class ∈ the span's chord tones (`basicOf(s.iv)`) | ≥ 0.85, min 8 (the `inside` card's share) |
| `pool-37` 3rds and 7ths only | L2 | items = notes of L; ok = interval from the root ∈ {3rd, 7th} of its span (`tonesOf`) | ≥ 0.85, min 8 |
| `pool-three` three notes | L1 | one item per chorus: the number of distinct pitch classes in L ≤ 3 | every chorus, min 8 notes; the three are the learner's choice [I] |

Sources:
- chord-tone soloing before chord-scale soloing: Crook, *Ready, Aim, Improvise!* Book 2, part "Target Practice" [V-web, titles only; REVIEW-IMPROV-LADDER §0];
- chord tone on the beat: Barry Harris [V-repo BARRY-HARRIS-THEORY §8, §11, owner-verified];
- guide tones 3 and 7: Berklee Harmony 2 and Galper's melody guide tones [V-repo RESEARCH-EXERCISE-GAPS-EAR-IMPROV §1];
- three notes: [A owner-named].

Left out:
- an app-chosen set of three notes;
- tensions only (the existing `tensions` card stays a studio rule).

### 9.3 A target note: the 3rd on beat 1 (axis `target`, slot `target`)

- **Constraint:** `target-3`, opens at L2. It reuses the existing card `three-on-one` (ruleCards.ts:750).
- **Measure:** each chord change with a note on its first beat is one item. ok = that note is the span's 3rd.
- **Kept:** ≥ 0.8 (the card's own pass), with min 4 changes.
- **Sources:** Crook "Target Practice" [V-web titles]; Harris, chord tone on the beat [V-repo].
- **Left out:** the 7th on beat 1 (`guide-target` covers 3rd or 7th as a studio rule); targets on beat 3.

### 9.4 Rhythm on one note (axis `rhythm`, constraint `one-note`, slot `line`)

- **Opens:** L1.
- **Measure:** items = the phrases of L with ≥ 3 notes. ok = every note of the phrase has the same MIDI pitch. The pitch may change from phrase to phrase, to follow the changes.
- **Variety:** across the chorus, the inter-onset intervals rounded to the 8th / triplet grid must show ≥ 3 different values. Without it the card is not kept (repeated quarter notes are not rhythm practice) [I].
- **Kept:** ≥ 0.9, min 3 phrases (**guess**).
- **The rhythm axis row** gets `improv: true`. Its Drills transforms (`rhy:dotted`) stay Drills-only.
- **Sources:** [A owner-named]; "rhythm first" exercises in Crook [U, contents not verified].
- **Left out:** rhythm on two notes; set rhythmic cells (the subdivision axis of memory `improv-constraint-variety` is its own later axis).

### 9.5 Space, and call and response (axis `space`, slot `density`)

| Constraint | Opens | Measure | Kept |
|---|---|---|---|
| `space-rest` a bar of rest between phrases | L1 | existing card `rest-bar` (ruleCards.ts:956): items = phrase starts after the first; ok = the gap before it ≥ one bar − ¼ beat | ≥ 0.8, min 2 |
| `space-call` call and response | L3 | existing card `call-response` (ruleCards.ts:1048): pairs of phrases (≥ 3 notes); ok = the answer keeps the call's first two inter-onset intervals within ±0.26 beat and changes a pitch | ≥ 0.75, min 2 pairs |

- **The stage's thin-bar and longest-gap measures** must not punish the rest the rule asks for. A `space-*` take sets `restBars` on its goal (stageMeasure.ts:38–44), which already exempts one bar of rest in four from the thin bars. It also sets a new `restGap` flag that lifts `longestGap` to one bar plus the stage's own gap (stageMeasure.ts:377–412). Both change the constraint item's goal only, never the stage's frozen pass rule: the plain stage stays the measured item.
- **Sources:**
  - space, phrase length and density (Crook) [V-repo RESEARCH-EXERCISE-GAPS-EAR-IMPROV "already covered"];
  - call and response (ABRSM jazz aural test) [V-repo AUDIT-6 line 205];
  - Barry Harris call games [V-repo BARRY-HARRIS-METHOD].
- **Left out:** the app as the caller (the 0b / 1c stage calls stay their own stages); trading fours (Beyond L8 already has it).

### 9.6 A sequence: a motif carried through the chords (axis `sequence`, slot `line`)

- **Constraint:** `seq-chords`, opens at L4.
- **Measure:**
  - The motif is the first 3 notes of the first span of S that has ≥ 3 notes.
  - Each later span with ≥ 3 notes is one item. ok = its first 3 notes return the motif as `exact` or `sequence`, by the same test as `motifReturns` (improvPhrasing.ts:105–121): the same interval steps, each within ±1 semitone (a diatonic transposition), any start pitch.
  - A rhythm-only return does not count.
- **Kept:** ≥ 0.75, min 3 spans (**guess**).
- **Sources:**
  - Crook, *How to Improvise*, motive development [V scope, RESEARCH-EXERCISE-GAPS-EAR-IMPROV I6];
  - Kostka–Payne, sequences [V-repo AUDIT-5 KP].
- **Left out:** inversion and displacement returns (the `motif-dev` card at L4 covers the wider development); sequences by key area.

### 9.7 Dynamics (axis `dynamics`, slot `touch`)

It reuses the Drills dynamics layer (memory `variation-layer-licks-dynamics`): the same `velocityBand(level, cal)` and the same per-device velocity calibration (analyze.ts:887–895; `DrillCalibration`). There is no second velocity scale.

| Constraint | Opens | Measure (MIDI velocity) | Kept |
|---|---|---|---|
| `dyn-p` soft | L2 | items = notes of L; ok = velocity inside `velocityBand('p', cal)` | ≥ 0.75, min 8 (**guess**) |
| `dyn-f` loud | L2 | same with `'f'` | ≥ 0.75, min 8 |
| `dyn-cresc` each phrase grows | L3 | items = phrases with ≥ 4 notes; ok = least-squares slope of velocity on note index > 0 and the last third's mean ≥ the first third's + 12 | ≥ 0.75, min 2 (**guess**) |
| `dyn-accent-off` accents off the beat | L4 | existing card `accent-off` (ruleCards.ts:1219) | its own pass |

- **Offered only** with MIDI and a velocity calibration on the device (memory `device-settings`). Never on the mic path (`micUnmeasurable`, analyze.ts:595).
- **Plumbing, built in B4:** today `stageLine` (stageMeasure.ts:229) returns notes without velocity, and `measureConstraints` passes only `{beat, dur, midi}` (stageMeasure.ts:305–312). So `accent-off` already returns total 0 on a stage take (ruleCards.ts:1219–1225). B4 adds `vel` to `N`, `stageLine` and the card context, and S7 checks that `dyn-p` on synthetic velocities is kept.
- **Sources:** [A owner]; the Drills lenses [A].
- **Left out:** terraced dynamics and voicing (the top note louder) in improvisation.

## 10. Time feel (axis `time-feel`, slot `feel`)

### 10.1 What it asks

| Constraint | Opens | Asks |
|---|---|---|
| `tf-behind` behind the beat (laid back) | L4 | the on-beat notes later than the learner's own on-the-beat placement, steadily |
| `tf-ahead` ahead of the beat (on top, pushing) | L4 | earlier, steadily |
| `tf-centre` back on the beat | L4 | right on the learner's own placement (the baseline); only offered after a `tf-behind` or `tf-ahead` take in the same session (a contrast) |

- **"On top of the beat":** in the repo's own source this means the front edge, i.e. the ahead side (BASS_CURRICULUM "on top, centre or laid back" [V-repo]). So it is `tf-ahead`, and "on the beat" is `tf-centre`.
- **L4** is the existing cards' level (ruleCards.ts:1014–1031) [A].

### 10.2 The baseline take (owner addition, 2026-12-14)

**When.** A session in which the selector would draw a time-feel constraint first plays one baseline take, right before the first time-feel take. It is **4 bars** in any meter, with the stage's click and count-in, at the tempo of the time-feel take that follows. The ask:
- en: "Improvise as usual, right on the beat."
- he: "אלתרו כרגיל, בדיוק על הפעמה."

The baseline is played in the same texture as the time-feel take, an improvised line, not plain quarter notes. People place busy lines and plain quarter notes differently, so a quarter-note baseline would put that context bias into Δ [I]. The owner asked for "a short play-on-the-beat take" of 2–4 bars; 4 bars keeps enough on-beat notes for the gate below.

**The onsets (MIDI only).**
- **Before the stored delay:** each onset is read as received time − the click's scheduled time, *before* the route's stored delay is subtracted, i.e. with that delay added back. The baseline and the takes are then compared on the same physical route with no calibration term at all. A change of the stored delay during the session, for example by the adaptive nudge, cannot move Δ.
- **Raw beat positions:** the beats are the line's `raw` positions (`N.raw`, stageMeasure.ts:229–240), not the swing-straightened `beat` the other cards read. Straightening scales offsets non-linearly (an early on-beat note by about 1.5×, a late one by about 0.75×). The time-feel card therefore gets `raw`.

**The baseline's measure:**
1. **Coarse on-beat selection:** notes of L within ±0.25 beat of a whole beat.
2. **Tight selection:** keep those within ±45 ms of their own median. This drops anticipations, 16ths and wrong-beat notes. A 16th at ♩120 is 125 ms away [I].
3. **b** = the mean of the kept offsets d_i (ms, + = late); **s_b** = their standard deviation; **n_b** = their count.

**Valid when all hold:**
- n_b ≥ 8;
- s_b ≤ `TF_SD` = 30 ms (`STEADY.SD_MAX`, latency.ts:95, the app's own steady-take limit) [I];
- |b| ≤ 0.45 beat (`STEADY.MAX_BEAT`).

**Unsteady baseline** (not valid): no time-feel constraint is offered for the rest of the session, and the round's chip strip shows nothing for it. There is no retry within the session [A owner: "not offered this session"]; the next session plays a new baseline. The learner sees one line:
- **s_b too high:**
  - en: `Your on-the-beat take spread ±{s_b} ms (steady is ±30), so no ahead / behind rule this session.`
  - he: `הנגינה על הפעמה התפזרה ב־<bdi>±{s_b} ms</bdi> (יציב זה <bdi>±30</bdi>), אז בסשן הזה בלי כלל ״לפני / אחרי הפעמה״.`
- **Too few notes on the beat:**
  - en: `Only {n_b} notes landed on the beat (8 are needed to measure), so no ahead / behind rule this session.`
  - he: `רק {n_b} צלילים נפלו על הפעמה (צריך 8 כדי למדוד), אז בסשן הזה בלי כלל ״לפני / אחרי הפעמה״.`

**It never counts.** The baseline is TAKE_KIND `baseline`, a new row with history, staircase, passes and tendencies all false. It writes no `ItemState`, no tempo, no XP beyond active time, and it never triggers a step-down (§2.7).

**Re-baseline** before the next time-feel take when either happens:
- the time-feel take's tempo differs from the baseline's by more than 15 % [I];
- the output route changes (`onDefaultOutput`, outputDevice.ts:53), because the physical delay changed.

A change of the stored delay alone needs no re-baseline (see "before the stored delay" above).

### 10.3 The measure of a time-feel take

The same coarse selection, then a tight selection of ±`REACH_MS` (105 ms) around b, give **m** (mean, ms), **s** (SD, ms) and n.
- **n ≥ 12** on-beat onsets, else the card is unscored (neutral).
- Δ = m − b.
- **The one window** (owner 2026-12-14, "time feel opens at L4 with ±30 ms"; v1.2 replaces the 20–60 ms window and its tempo scaling): the target ±30 ms, from `PLACE_TARGET_MS` / `PLACE_WINDOW_MS` in `drills/placement.ts`, the same constants Drills `place` and a piece's feel variant read. No second window anywhere.

| Constraint | Kept |
|---|---|
| `tf-behind` | 10 ≤ Δ ≤ 70 (target 40 ± 30) and s ≤ 30 |
| `tf-ahead` | 10 ≤ −Δ ≤ 70 (target −40 ± 30) and s ≤ 30 |
| `tf-centre` | \|Δ\| ≤ 30 and s ≤ 30 |

**Noise.** With s = 25 ms, n_b = 8 and n = 12, the standard error of Δ is about √(25²/8 + 25²/12) ≈ 11 ms.
- The ±30 ms window is about 2.7 SE: a player aiming at the target is kept roughly 99 % of the time.
- The window is the owner's; the noise figure is for the shadow review only.
- These are **guesses** to calibrate in shadow (§15.17). Below n = 12 the card is unscored, never failed.

**Display and limits:**
- The card returns one item per take (ok 1 or 0). The chip names the measured shift:
  - en: "Behind by 34 ms (aim 10–70)";
  - he: "מאחורי הפעמה ב־<bdi>34 ms</bdi> (היעד <bdi>10–70</bdi>)".
- **Not offered above ♩220**, where the window is over a fifth of a beat and too narrow to aim at [I].
- **Swing:** only on-beat notes are read, on raw positions (§10.2), so the swung off-beat 8ths neither enter m nor bend it.

**Sources:**
- the owner's figures: laid-back ≈ 40 ms, ±30 ms (2026-12-14), MIDI accurate to ≈ 1 ms [A];
- micro-timing asynchronies of about 20–30 ms in jazz and funk, pocket as a chosen offset [V-repo BASS_CURRICULUM line 82].

### 10.4 Why the baseline (and the calibration)

The baseline and the take are compared before any stored delay, in the same session, on the same route. That cancels:
- any constant error in the stored latency (the owner's Bluetooth route has been off by about 130–170 ms; memory `owner-setup`);
- the learner's habitual rush or drag.

What it cannot cancel is jitter, and the baseline's own s_b gate catches a jittery route. So the axis **does not require a recent calibration** to be offered. This supersedes the first brief ("require a recent calibration, otherwise not offered"): the owner's addition makes the relative measure calibration-proof.

**The absolute offset is information only.** It is b with the stored delay subtracted (the usual corrected offset). It is shown once per session, after the first time-feel take, when the route is calibrated (`routeStatus === 'calibrated'`, latencyRoute.ts:54) within the last 30 days (`at`) [I], and |b| ≥ `HABIT_MS` = 10 (latency.ts:83):
- en: `On the beat you sit {|b|} ms {early|late} on average.`
- he: `על הפעמה אתם בממוצע <bdi>{|b|} ms</bdi> {מוקדם|מאוחר}.`

It never gates, grades or picks anything.

**Gaming.** A baseline played deliberately early by x ms makes `tf-behind` easier by x. A baseline played late makes it harder.
- **Guard:** once the learner has 3 or more valid baselines on the route, a baseline more than 40 ms from their median counts as unsteady (the same line, the s_b wording replaced by "far from your usual") [I].
- **Residual exposure:** the first three baselines on a route can still be gamed. The axis is in shadow and credits nothing, so the exposure is accepted.

### 10.5 Guards against the timing-input rule (F1)

Today an improvisation take reaches `measureStage` inside `analyzeTakeCore` (analyze.ts:1352). If its `perNote` is non-empty, `analyzeTake` may regrade it on notes shifted by `steadyOffset` (analyze.ts:718–731), and then the stage measure sees shifted notes. Whether stage takes carry `perNote` is to be checked at build (B5, first step).

1. **One source of onsets for the card:** `measureStage` gets an extra `rawPlayed` option, the unshifted `played0` with the stored delay added back (§10.2). The time-feel card always reads it, on both the first grading and any regrade. Every other card keeps reading the notes it reads today.
2. **The take's own verdict:** on a time-feel take, `analyzeTake` is called with `offsetDone` and the notes shifted by m, using the existing mechanism (analyze.ts:719–730). An intended lay-back of 20–39 ms, which `steadyOffset` ignores, is then never marked late. Because guard 1 reads `rawPlayed`, the shift cannot reach the card.
3. **No adaptive nudge:** `adaptRouteCalibration` (latencyGate.ts:104) skips time-feel takes and baseline takes, so two agreeing laid-back takes can never move the stored delay. `steadyTakeOf` (latency.ts:179) returns null when the take carries a `feelRule`. Other takes in the session may still nudge; §10.2 makes Δ immune to that.

### 10.6 Left out

- the mic path (too coarse; memory `step-down-after-misses`);
- tap input;
- off-beat placement;
- a time feel per hand (LH on, RH behind);
- drifting feel within a phrase;
- time feel in Drills: superseded (owner 2026-12-14): `place` is a general axis from L4 (answer 4).

## 11. The pack after (list only)

1. **Melody paraphrase:** the head with rhythmic and ornamental changes. It needs the head's melody in the stage goal (`needs: 'melody'`, like `quote-head`). Public-domain heads only (memory `us-copyright-law`).
2. **Hand roles:** RH in octaves; LH solo over RH chords (an Improv take; one-hand chords are not Comping, SPEC-SOLO-PIANO v0.4 §0).
3. **Ornaments** in the line: grace notes, turns, trills (the piece coach's ornament measure is the model; memory `ornaments-two-marks`).
4. **Outside playing at L7–8:** side-slips and superimposed keys. The `side-slip` and `tritone-sub` cards exist as studio rules.

## 12. What is left out of v1, and why

- **A simpler harmony** for improvisation (a vamp in place of the changes): not built, so it is not a fallback (§2.3).
- **Ear axes:** no takes.
- **A seventh slot sweep:** `CON_SESSION_SLOTS` stays density, duty, shape. The new slots join the draw but not the per-session "meet each slot" sweep, which would crowd 20-minute sessions.
- **Anything unmeasurable** (memory `step-down-after-misses`).

## 13. The selector with the new axes (unchanged rules, new inputs)

- **One selector:** `pickConstraints` (variation.ts:197), order `axisScore` = use ÷ the most used candidate's use + measured success (variation.ts:187): the least practised and the weakest first.
- **Never twice in a row:** the same combination is never drawn twice in a row, in the session or on the item (`prevCombo`, `comboKey`).
- **Stack:** 1 constraint below L4, 2 from L4, 3 from L6 (`room`, variation.ts:207 (improvisation), :271 (Drills tiers)).
- **New eligibility inputs** in `VaryCtx`:
  - `midi: boolean`: velocity and time feel need it;
  - `velCal: boolean`;
  - `tf: 'none' | 'due' | 'ok' | 'off'`: no baseline yet, baseline to play now, valid, unsteady this session.
  - `constraintsFor` (variationAxes.ts:170) filters on them.
- **A step-down's removed axis** is not drawn again in the same round. After the return, the selector's normal order applies.

## 14. Sweep tests to add

| # | File | Proves |
|---|---|---|
| S1 | `tests/stepDownSweep.test.ts` | Every module that climbs a tempo (key session, By topic, workout block, list, piece, improvisation stage), with a simulated learner who misses the hard combination: the step-down fires exactly at T1 / T2; exactly one axis comes off and it is the lowest measured; the hard combination returns after `RETURN_CLEAN` clean easier takes or is owed; the owed return is that item's first take next session; at most `STEP_MAX` a session; never nested. |
| S2 | `tests/stepDownNeverPasses.test.ts` | No `remedy` or `baseline` take ever writes a pass, a history row, a staircase move, `ItemState.con`, the session's `recent`, or a `tidy` run; the pass gates of spec-check §2 hold with and without the step-down (p = 0.3 passes ≤ 0.4, p = 0.5 ≥ 0.75). |
| S3 | `tests/stepDownOneLayer.test.ts` | A grep: `floorRescue`, `FRUSTRATION.floor`, `floorMisses`, `FLOOR_MISSES`, `floorHelp`, `rescueFails`, `placement(` and any `tidy:` assignment outside `challenge.ts` are gone; `chalDue` and `stepDue` read the same `PracticeRun`. |
| S4 | `tests/stepDownContexts.test.ts` | Never in a level test, placement probe, promotion round, cold or review take, challenge episode or follow-up, warm-up, closing return, teacher exact, baseline. Lead rotation: over a simulated week, the lead set is identical with and without step-downs. |
| S5 | `tests/stepDownEscape.test.ts` | A learner who misses on purpose: the hard combination still returns; easier takes ≤ 25 % of a 30-minute session's takes; the easier combination gains no marks. |
| S6 | extend `tests/improvConstraintSweep.test.ts` | With the new constraints: rounds differ, the least-practised and weakest axes are favoured, never the same combination twice in a row, the stack grows at L4 / L6, velocity and time-feel constraints are never drawn without MIDI (and calibration for velocity). |
| S7 | `tests/improvAxesMeasure.test.ts` | For each new constraint: a synthetic line that obeys it is kept; one that breaks it is not; a line under `min` is unscored (never a zero shown). |
| S8 | `tests/timeFeelBaseline.test.ts` | The baseline at +170 ms (a mis-set Bluetooth route) and a behind take at +210 ms → kept (Δ 40); a stored-delay nudge between them leaves Δ unchanged; s_b 40 ms or n_b 6 → no time-feel rule this session and the matching line; a swung take laid back 40 ms reads Δ ≈ 40 (raw beats); the baseline never passes; `adaptStep` sees no time-feel or baseline take; the card reads `rawPlayed` on the first grading and on a `steadyOffset` regrade; re-baseline on a 15 % tempo change and on an output change; a baseline 60 ms from the learner's median of 3 is refused; nothing above ♩220; n < 12 is unscored. |
| S9 | replays (extend) | The owner's minuet logs 2026-12-07 / 12-08 (memory `piece-spot-fix`): still sent to bars 45–47, untimed first, kept there until ♩88; now with the return owed. Key session at the floor: hands separately after 2 floor misses (Q1). |
| S10 | principle sweep (extend `tests/principle*`) | Every new line exists in en and he, has no zero, puts tempos and English names in `<bdi>`, and puts no list inside an isolate. |

## 15. spec-check answers (checklist §1)

1. **Evidence unit and clean:** a take; clean = `stepVerdict` clean (unchanged). Per-axis kept rules are in §9–§10 with numbers per constraint.
2. **Pass rule:** unchanged and frozen. Easier takes and baselines never pass (S2).
3. **Memory vs skill:** n/a. Nothing here credits a level; constraint takes are improvised, so there are no fixed items to memorise.
4. **Take → tier → level:** unchanged; nothing new feeds `creditOf` or `promote()`.
5. **Ready → round → level:** n/a, as 4.
6. **Challenge keeps rising:** yes. The step-down never lowers the hard combination's tempo beyond the frozen drop, and the return restores it. The challenge rule is untouched beyond reading the shared counter.
7. **Courses:** §5 (keys, guitar, bass yes; drums fallback only; voice and ear n/a, with reasons).
8. **Modules:** §5 table.
9. **Inputs:** MIDI: everything. Mic: the step-down, and the pitch-only axes where the stage runs on mic; no velocity or time-feel constraint (never offered, so never "not measured"). None (no input): n/a, no takes.
10. **Beginner, day 1:** improvisation from L1 meets `pool-ct`, `pool-three`, `one-note` and `space-rest`. A step-down on a plain L1 stage has no LH rung below it (whole notes, root), so the unit stays on the frozen ladder. A step-down on an L1 constraint round removes the constraint. No zero is shown anywhere (§6, §9).
11. **Returner after 2 weeks or 3 months:** an owed return waits at the item's first visit. A long gap does not clear it, because it is one take and costs nothing if the skill is still there. The time-feel baseline is per session, so a returner is re-measured.
12. **Strong player placed high:** three misses in a row on one unit are rare, so the step-down almost never fires (S1, the p = 0.9 profile, fewer than 1 per 10 sessions). Time feel opens at L4 and stacks with the rest from L6.
13. **Teacher view:** a teacher's exact assignment turns the step-down off (§2.7). The teacher's session log shows "eased: {axis}, returned" per item (SPEC-TEACHER-VIEW shows takes; one row kind added).
14. **Offline, reload, device switch:** the run, the open step-down and the owed return live in the session state that is already saved and resumed (memory `never-lose-progress`). The owed return is stored on `ItemState` (`owed?: string`, the removed axis), so it syncs with the item. The time-feel baseline is per session and route; a reload mid-session keeps it while the route is the same.
15. **Gaming:**
    - Missing on purpose to get the easier version gains nothing: no pass, no marks, and the hard version returns (S5).
    - A baseline played early makes "behind" easier. It is bounded by the 40 ms median guard after 3 baselines, and it is otherwise accepted because the axis is in shadow and credits nothing (§10.4).
16. **Wrongly held back:**
    - the step-down only adds help, never a gate;
    - a strict `TF_SD` (30, the app's own steady limit) could hide time feel from a jittery route, and the one line says why;
    - a mic learner simply never meets velocity or time-feel rules.
17. **Constants:**
    - [A] owner: 3, 1–2, 1 axis, ±30 ms about the target;
    - reused: `NUDGE.SD_MAX` 25, `STEADY.MAX_BEAT`, `HABIT_MS`, the card passes;
    - **guess**: `STEP_FLOOR_MISSES` 2 (Q1), `STEP_MAX_EASY` 3, `STEP_MAX` 2, the register zones, the 7-semitone switch, the cresc +12, the ±45 ms tight selection, n ≥ 12, the 40 ms baseline guard, the 15 % re-baseline, ♩220, the 30-day info window;
    - **calibration plan:** the shadow data until the 2027-01-08 review (memory `shadow-review-2027-01-08`): step-down count per session, return success rate, the share of owed returns paid clean, constraint kept shares, s_b distribution on the owner's two calibration accounts (memory `calibration-accounts`). Re-tune only from that data (memory `pass-rule-freeze`).
18. **Screenshots:** §6, at build (en and he, 390 and 1280).
19. **Fits one screen:** one line plus the existing chips; nothing scrolls.
    - 19a: use the longest axis names, ♩208 and three stacked chips in the screenshots.
20. **No two layers:** §4, S3.
21. **Amendments:** §16; SPECS-INDEX row added.
22. **Owner principles checked:**
    - `step-down-after-misses`, `improv-constraint-variety`, `variation-layer-licks-dynamics`, `spiral-one-engine-two-axes`;
    - `miss-drop-by-severity`, `pass-rule-freeze`, `owner-answers-2026-12-11` (floor → untimed), `piece-spot-fix`, `owner-setup`;
    - `lead-rotation-rule`, `hands-free-practice`, `never-bare-not-yet`, `no-discouraging-zeros`, `practice-feedback-short`;
    - `symbol-legend`, `only-verified-theory`, `unified-engines`, `challenge-rises-without-rank`, `never-lose-progress`.

**Adversarial simulation (spec-check §2), at build, with the real functions:**
- the lucky-sloppy learner at p = 0.3 / 0.5 / 0.7 on a stacked combination: the pass rates of the plain item are unchanged within noise with the step-down on and off;
- the memoriser: n/a (§15.3);
- the returner after 2 weeks: owed returns paid first;
- the strong learner (p = 0.9): fewer than 1 step-down per 10 sessions and no slower progress.

## 16. Amendments to other specs

- **SPEC-PRACTICE-LOOP v1.3:**
  - §1.3, the cap table: a new row "Step-down (one axis off) | `stepDue` | the return after `RETURN_CLEAN`, or owed | I25";
  - §2.2: the run counter joins the shared modules;
  - §9: new invariants:
    - **I25** a step-down removes exactly one axis and the hard combination returns or is owed;
    - **I26** an easier take never passes or climbs;
    - **I27** never in a level test, cold check or challenge episode.
  - The row in §1.3 "Stall: 3 misses" keeps its piece meaning; the floor rescue fields leave §8's mapping.
- **SPEC-CLIMB-SYNC §9:** the step after a miss is unchanged; the step-down comes after it.
- **SPEC-SPIRAL-PRACTICE §16:** the variation layer can also take an axis off (§2.3).
- **REVIEW-IMPROV-LADDER-2026-12-13 §5.3–5.4:** the constraint canon gains §9–§10.
- **SPEC-VARIATIONS (draft, the variation layer):** the step-down is the layer's way down. Its axes table gains §9–§10's improvisation axes, and its "what each variant feeds" gains the `remedy` row (feeds nothing that can pass).
- **SPEC-TEACHER-VIEW:** the session log gains one row kind, "eased: {axis}, returned / owed" (§15.13).
- **SPECS-INDEX:** a new row.

## 17. Build plan (agent-hours; past estimates ran long, so these are padded)

| Step | Hours | Tests |
|---|---|---|
| B1: `PracticeRun`, `runNext`, `stepDue` in challenge.ts; the five `tidy` copies replaced | 2 | S3, existing chal tests |
| B2: `frustration()` `ease` field; the floor rescue and item floor folded; `pickStepDown` | 3 | S1, S4, S9 |
| B3: return, owed carry (`ItemState.owed`), `remedy` wiring, copy en / he | 2 | S2, S5, S10 |
| B4: Part B constraints §9 (cards, `CONSTRAINTS` rows, `conFits` slots; `vel` through `N`, `stageLine` and the card context; `restGap`) | 4 | S6, S7 |
| B5: time feel §10 (first: check whether stage takes reach the `steadyOffset` regrade; baseline kind, `rawPlayed`, raw beats, measure, guards, info line) | 4 | S8 |
| B6: screenshots and review | 1 | — |

About 16 hours, 16 test files touched (10 new or extended above plus the existing chal / frustration / improv tests that read the removed fields). Build in that order: B1–B3 touch keyCoach and the piece coach; one engine owner at a time (memory `process-2026-12-07`).

## 18. Owner questions: all answered 2026-12-14 (every default approved)

Answers (memory `step-down-after-misses`): 1. yes, 2 misses at the floor everywhere; 2. yes, a rule not kept is a step-down miss only, never a verdict; 3. L4, with a steadiness limit of ±30 ms (`TF_SD`, §10.2; the question below said ±25, the approved value is 30); 4. ~~improvisation only until the 2027-01-08 shadow review~~ superseded (owner 2026-12-14): time feel is a general variation axis (`place`) from L4 on every item the matrix allows (VL §18, matrix v1.2), measured against the learner's on-beat baseline by the one shared implementation, window ±30 ms around the target offset.

The questions as asked:

1. **One floor count.** The step-down's floor trigger uses 2 misses in a row at the floor for every module: your 2026-12-11 count for runs, now also for the key session item, which today waits 4. **Default: yes, 2 everywhere.**
2. **Constraints in shadow count as misses for the step-down.** On an improvisation round, a rule not kept counts toward the 3 in a row on that stage. It changes only the next take, never a verdict. Constraint results on takes that follow a step-down are tagged in the shadow record, so the 2027-01-08 review can tell them apart. **Default: yes.**
3. **Time feel opens at L4,** where the existing ahead / behind rule cards sit, with a steadiness limit of ±25 ms for the baseline and the take. **Default: L4 and ±25 ms.**
4. **Time feel in Drills too?** For example, a scale or a Harris line played laid back, using the same baseline. **Default: improvisation only for now; Drills after the 2027-01-08 shadow review.**
---

## Amendments from the piano-depth sections (v1.1, 2026-12-14)

Applied from the amendment lists of SPEC-PIANO-DEPTH v1's six sections. Where a pair rule here differs from the one matrix, SPEC-VARIATION-LOAD §18 (data `docs/piano-depth/matrix.json`) wins: it is the spec of record for every pair.

- **§8 and `CONSTRAINTS` (D §9; D Q1's default).** At Levels 1–2 the constraint **is** the take's one rule: the stage's other cards are logged, not asked. Two rules together come from Level 3. This keeps the research cap ("the rule only" up to Level 2) and the built rotation in agreement. The owner-approved decisions of §18 are unchanged.
- **A subdivision constraint (D §9).** The triplet and double-time constraint (memory 2026-12-13) needs its own entry before it is offered: measure, levels and feedback line. Until then the matrix keeps `lines` × `subdivision` ✗ (VL §18). The `swing` axis still rides on swing stages.
