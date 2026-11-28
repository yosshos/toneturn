# Review: SPEC-FINGERING v26, round 26 (independent, 2026-11-28)

**Verdict: NOT CLEAN.** One substantive issue (R26-1), small and mechanical to fix. Everything else from round 25 is fixed.

**What I checked:**
- **The spec:** §0 (the R24 and R20/R21 rows), §9.2.1 ≈ 462–481, §9.2.2 ≈ 492–496, §9.2.3 ≈ 536–569, §9.5, §15.5, F6, G3, G4, G12, G17, G24, Q3 and the §20 v26 log.
- **Earlier work:** review round 25.
- **Code:**
  - `src/cloud/teacher.ts`: `passed` 207, `assignState` 215–224, `AssignItem` / `Submission`, `setAssignOpts` / `assignOptsFor` 262–271;
  - `src/engine/burnup.ts`: `PASS_AT` 17, `burnup` 52–75;
  - `src/ui/App.tsx`: the Home options fetch 513–524, `submitAssign` 1474–1485, `openAssignItem` 1486–1586, the `from === 'assign'` submit 2606–2624, the `onTake` tally 5009;
  - `TeacherLoop.tsx` 413, `Classes.tsx` 574–608, `ClassCharts.tsx` 90.
- **Migrations:**
  - `20261209000000_toneturn_assignment_opts.sql`;
  - `20261216000000_toneturn_teacher_1a.sql`: `toneturn_assignment_opts_for` 249, `toneturn_my_assignments` 262, `toneturn_class_detail` 283;
  - the class-push and digest functions (none of them reads a pass).

## Round 25: status

| R25 | Status in v26 |
|---|---|
| R25-1a (end of a capped assignment run) | **Fixed** (§9.2.1 ≈ 479, §9.2.2 ≈ 496). The run continues fingering-only only when it is not `!` and contains the held item. Otherwise it ends with the hold line and submits real takes and minutes. G12 has the cases. |
| R25-1b (`!` with no variants) | **Fixed.** Consistent with §9.5 and SP's linear `!`. The attempts window still runs in `!` (§9.2.3 ≈ 550), which is correct. |
| R25-1c (`passed()`) | **Fixed on the teacher's view only. Open on the student's view and in the burn-up (R26-1).** |
| R25-1 "submission targets" | **Deleted** from the exempt list and from Q3. No dangling reference. |
| R25-2 (manual takes) | **Fixed** (§9.2.1 ≈ 475, §0, G12): uncapped only for the cold main item. |
| Minor 1 (migration) | **Fixed in substance.** Two buildability details remain (minor notes 1 and 2). |
| Minor 2 (offline) | **Fixed.** One detail remains (minor note 3). |
| Minors 3 and 4 | Fixed (§14.4 ≈ 870; §0). |

## Answers to the brief

- **G3, G4, G16, G17, G20, G22, G24:** met on every path I traced. The assignment-run end rule closes the G4/G17 gap from round 25.
- **G1 and G12:** not on the student path. The teacher's `assignState` honours the new `passed()` rule, but the student's own copy and the burn-up do not (R26-1).
- **Fingering-take leak:** none found. G24's path is intact, and `onTake`'s channel tally is reached only through `take()`, which `takeFingering()` bypasses.
- **Legitimate loss:**
  - A timed sibling-only assignment can end early with real minutes and the hold line. This is a stated, teacher-visible trade.
  - A clean in-band attempt inside a capped run no longer machine-passes; the teacher's mark decides. Acceptable under SPEC-TEACHER-CLASS principle 1.
- **Consistency:** H2 v16, SP, KS2, IS and SPEC-CLASS-NOTIFICATIONS: no conflicts. No push or reminder SQL reads a pass. SPEC-TEACHER-CLASS: consistent once R26-1 is fixed.
- **Buildable without guessing:** yes after R26-1. Minor notes 1–4 are one-line clarifications.

---

## Substantive issue

### R26-1. The no-machine-pass rule never reaches the student, nor the burn-up

**Evidence.** The spec says the change needs no migration because the client is the only reader of `passed` (§9.2.1 ≈ 479, §20 v26). There are three problems with that.

1. **The student's copy has no metrics.** `toneturn_my_assignments` (`20261216000000` ≈ 274) builds each submission as `{id, created_at, score, comment, mark}`. **`metrics` is not returned.** Only `toneturn_class_detail` (the teacher's view, ≈ 298) carries it.
   - The student's Home card runs `assignState(a)` on these items (`AssignedCard` from `assignMine`, App 4045; `Classes.tsx` `doneLately` 576 and the rows 587–608).
   - Right after the submit, `submitAssign` refetches `myAssignments()` "so the list shows this one done" (App 1482–1484).
   - So a capped run at score 1.0 shows **passed / done ✓ to the student**, and **'sent' to the teacher**. The student stops working on an item the rule says was not machine-passed.
   - That is a measured outcome above the feature-off baseline on the student's screen (G1), and G12's case ("is `'sent'`, not `'passed'`") fails on the student's side.
2. **The burn-up has its own copy of the pass rule.** `burnup.ts` keeps its own `PASS_AT` and closes an item on `s.score >= pass` (68). It never calls `passed()`. The teacher's `ClassCharts` burn-up (90) therefore shows the capped submission as closed while the inbox row says 'sent'.
3. **`passed(a, s)` cannot compute the threshold.**
   - It has neither the catalogue target nor the item's note value. `AssignItem` carries only `targetBpm`, and a timed assignment covers several items (`[cell, ...scaleFormsFor forms]`).
   - The cap's unit is unstated: E is kept in nps (§1.4), while the row shows ♩.
   - "(or < `a.targetBpm` …)" leaves open whether 0.95 × applies.
   - §9.5 attaches `fingeringHold` only "when the submission came from a held cell", while §9.2.1 also attaches it to sibling-only runs. A sibling-only capped run without it would machine-pass.

**Fix (§9.2.1 ≈ 479, §9.5, §15.5, F6, G12).**
1. **Decide at submit, on the client, which has the catalogue.** Set `metrics.fingeringHold = { cap, item, binds }` whenever **any** take of the run was capped, whether by the held item or by a sibling.
   - `cap` is ♩ in `item`'s note value.
   - `binds` = true iff some capped item of the run has cap < 0.95 × its target. Its target is the teacher's `a.targetBpm` when set (item ♩), else the H2 catalogue target.
2. **One pure predicate in `src/engine`.** Add `machinePass(strictness, score, metrics)`, which returns false when `metrics?.fingeringHold?.binds` is true. Both `teacher.ts` `passed` and `burnup.ts` use it, so the burn-up and the inbox agree.
3. **Return the flag to the student.** In the same dry-run migration, `create or replace` `toneturn_my_assignments` (same `jsonb` return type, so no drop is needed) to add `'metrics', s.metrics` (the student's own data), or only `'hold', s.metrics -> 'fingeringHold'`. Map it in `itemFromRaw` / `sub`. Delete "no migration" from §9.2.1 and §20.
4. **G12 additions:**
   - the same capped submission is `'sent'` in **both** `myAssignments` and `classDetail`;
   - the burn-up does not close it;
   - a sibling-only capped run carries `fingeringHold` and does not machine-pass.

---

## Minor notes

1. **Extending `toneturn_assignment_opts_for`.** It `returns table (...)`. Postgres cannot change a function's result columns with `create or replace`, so the migration must:
   - `drop function public.toneturn_assignment_opts_for(uuid[])`;
   - recreate it from the **teacher_1a version** (≈ 249, with the personal-assignment filter `a.student_id is null or a.student_id = auth.uid()`), not from the 20261209 original;
   - redo the revoke/grant lines.

   Say this, or the builder may regress the personal filter.
2. **Synced flag for the new columns.** The migration is dry-run first, so name a client flag beside `ASSIGN_OPTS_SYNCED` (e.g. `FINGER_OPTS_SYNCED`). Until it is applied, the new setters are no-ops and the class page hides "Don't hold" and "Positions", as `setAssignOpts` does today.
3. **"Awaits its options".** Today `openAssignItem` writes `opts` only `if (o[a.id])` (App 1505). An assignment with no options row (the common case, since the defaults are false) therefore looks the same as "not loaded yet".
   - The wait must key on fetch **completion** (e.g. `optsLoaded: true` on `activeAssign`), not on `opts` being present.
   - The "Home cache" is the in-memory `assigned` state (App 520), not persisted, so it is empty after an offline reload. That is fine, because the fallback applies the hold, but say "in-memory".
4. **Teacher row colour.** `TeacherLoop` 413 colours rows by `passed()`. A binding-cap submission at 1.0 will show `low` beside "fingering hold at ♩N". Use a neutral class when `binds` is true, so a clean capped run does not read as a failure.
