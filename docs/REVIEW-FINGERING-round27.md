# Review: SPEC-FINGERING v27, round 27 (independent, 2026-11-28)

**Verdict: CLEAN.** R26-1 and all four round-26 minor notes are fixed. The final pass found no substantive issue. The five minor notes below are one-line clarifications and do not block the build.

**What I checked:**
- **The spec:** §0, §9.2.1 ≈ 470–481, §9.2.2, §9.2.3 ≈ 569, §9.5 ≈ 600–606, §15.5 ≈ 1019, F6, G1, G3, G4, G12, G16, G17, G20, G22, G24 and the §20 v27 log.
- **Earlier work:** review round 26.
- **Code:**
  - `src/cloud/teacher.ts`: `RawSub` / `sub` / `itemFromRaw` 92–106, `myAssignments` 180, `PASS` / `passed` 206–207, `assignState` 215–224, `assignOptsFor` 267–271;
  - `src/engine/burnup.ts`: `PASS_AT` 18, `burnup` 52–75 (`BurnSub.metrics` already exists);
  - `src/engine/classCharts.ts` 70;
  - `src/ui/App.tsx`: the Home options fetch 516–521, `submitAssign` 1474–1485, `openAssignItem` 1486–1586, `drillQueueDone` and the `from === 'assign'` submit ≈ 2606–2624;
  - `TeacherLoop.tsx` 413 (inbox) and 560–600 (the student's "My assignments", which runs `assignState` and `burnup`);
  - `Classes.tsx` 429, 576–608.
- **Migrations:**
  - `20261209000000` (the original `opts_for`, without the personal filter);
  - `20261216000000` teacher_1a: `opts_for` 249, `toneturn_my_assignments` 262–281, `toneturn_class_detail` 283;
  - `20261217000000` (it redefines `toneturn_class_submit`, which stores `p_metrics` unchanged, but not `opts_for` or `my_assignments`);
  - `20261218000000` (unrelated).
- **Pass readers:** a repo-wide grep for `score >=` found only `teacher.ts` 207 and `burnup.ts` 68 as assignment-pass readers. No SQL reads a pass.

## Round 26: status

| R26 | Status in v27 |
|---|---|
| R26-1 `metrics.fingeringHold = { cap, item, binds }` | **Fixed** (§9.2.1 ≈ 479, §9.5, §15.5, F6).<br>• It is set whenever any take of the run was capped, sibling-only runs included.<br>• `binds` uses the teacher's `targetBpm` when set, else the catalogue target, and is computed on the client.<br>• `class_submit` stores the metrics as sent. |
| R26-1 shared predicate | **Fixed.** `assignPasses(score, metrics, strictness)` lives in `src/engine`.<br>• `passed()` uses it, and so does `burnup.ts` on both branches (≈ 63 and ≈ 68).<br>• `assignState`, the inbox, `classCharts` and the student's burn-up therefore agree. |
| R26-1 student view | **Fixed in substance.** `toneturn_my_assignments` adds `'hold'`. The `jsonb` return type is unchanged, so `create or replace` is valid.<br>• No later migration redefines it, so teacher_1a ≈ 262 is the right base.<br>• Two details remain: where the field is mapped (minor 1) and the rollout window (minor 2). |
| Minor 1 `opts_for` drop/recreate | **Fixed** (≈ 569).<br>• `drop function …(uuid[])`, then recreate from teacher_1a ≈ 249, which keeps the personal filter, then redo revoke/grant.<br>• Correct: `20261209` lacks the filter, and no SQL function depends on `opts_for`. |
| Minor 2 `FINGER_OPTS_SYNCED` | **Fixed** (≈ 569). |
| Minor 3 `optsLoaded` / in-memory cache | **Fixed** (≈ 569). One detail remains (minor 3). |
| Minor 4 neutral inbox row | **Fixed** (§9.2.1, G12). |

## Answers to the brief

- **G1, G3, G4, G12, G16, G17, G20, G22, G24:** met on every path I traced.
  - G12's student half now has a data path.
  - The assignment score is `clean / takes` of measured takes only (`drillQueueDone` counts; `onFingerTake` uses `drillSession.fgTakes`, never `count.current`). So fingering takes cannot move a submission's score.
- **Fingering-take leak:** none. `takeFingering()` bypasses `take()`, `onTake`'s channel tally, `applyTake` and `recordDrill`, as G24 states.
- **Legitimate loss:** nothing new. Two trades remain, both stated and accepted:
  - a clean attempt at target inside a capped run waits for the teacher's mark;
  - a sibling-only timed run ends early.
- **Consistency:** no conflicts with any of them.
  - **SPEC-TEACHER-CLASS:** consistent with principle 1 ("the machine suggests, the teacher decides").
  - **SPEC-CLASS-NOTIFICATIONS:** no push or digest reads a pass.
  - **H2 v16, SP, KS2 and IS:** unchanged since round 26, and nothing in v27 touches them.
- **Buildable without guessing:** yes. Minor notes 1–5 make it exact.

---

## Minor notes

1. **Where `hold` lands on the student side.** `assignPasses` reads `metrics?.fingeringHold`. Students' raw submissions have no `metrics`.
   - The spec says only "mapped in `itemFromRaw` / `sub`". A builder who adds `Submission.hold` makes the student path silently machine-pass again. G12 would catch it, but late.
   - **Fix:** in `sub`, `metrics: s.metrics ?? (s.hold ? { fingeringHold: s.hold } : undefined)`, and add `hold?` to `RawSub`.
2. **The dry-run window.** Once F6 ships, the client writes `fingeringHold` into every capped submission. Until the migration is applied, `my_assignments` returns no `hold`, so the student sees "done ✓" while the teacher sees `'sent'`.
   - **Fix:** either gate the submit field (or `assignPasses`' `binds` check) on `FINGER_OPTS_SYNCED`, which gives a consistent feature-off-like state on both sides, or state that F6's assignment part ships only after the migration is applied.
   - There are no users yet, so either choice is fine. The spec just needs to pick one.
3. **The options wait needs a bound.** "Awaits its options … on the fetch's completion" can hang on a stalled network, because the rpc has no timeout. A hands-free run would then never start.
   - **Fix:** add a short timeout (e.g. 3 s) that counts as a failed fetch, which falls back to the in-memory cache, else the hold.
   - Also, `openAssignItem`'s promise needs a `.catch` that sets `optsLoaded`. Today a rejection leaves it unset (App 1504 has no catch).
4. **Which `cap` / `item` is recorded** when several items of a run were capped at different caps (held item plus siblings, e.g. a `walk` assignment).
   - **Fix:** record the item with the lowest cap / target ratio, so the class-page line "fingering hold at ♩N" names the binding item. `binds` stays the OR over all capped items.
5. **Student-facing copy.** The student's "My assignments" line (`TeacherLoop` ≈ 584) would read "sent 100% (try)" under a binding hold, and the Home card (`Classes.tsx` ≈ 607) shows it as open with no reason.
   - **Fix:** when `binds` is true, add a §14.4 string such as "Fingering hold, your teacher will check" / "החזקת אצבוע, המורה יבדוק" in place of "(try)", in both places.
   - Also give the new migration a timestamp after `20261218000000`.
