# Review: SPEC-TEACHER-VIEW v32, round 32

**Verdict: NOT CLEAN.** 0 blockers, 6 major, 10 minor.

**Scope.** This round covers what v32 changed: §0.2, §4.2.0, A-LT-TV-1/2, the SOCIAL v2.1 hand-over, §4.2.2, M8 and the writer registry.

**Compared against:**
- SPEC-PROGRESS-MODEL v12, SPEC-LEVEL-TEST v2.5 and SPEC-PLACEMENT v3.6 (44a2ce1c), as committed at HEAD;
- SPEC-SOCIAL v2.1, read from 520077b1, because the working tree holds an uncommitted v2.2;
- SPEC-BADGES and SPEC-DAILY-ALLOCATION at HEAD, and ZOOMOUT-PLAN-2026-11-30;
- supabase/migrations up to 20261230000000;
- src/ at HEAD.

## Major

### 1. §4.2.0 `step-` ids contain `:`, so path.ts `sessionOf` collapses every path-step session into one
- **Where:** §4.2.0, the A-LT-TV-3 row; this also breaks SPEC-PLACEMENT §9.5 step 4.
- **Problem.**
  - Lesson item and event ids are `${sessionId}:${q.id}` (progress.ts:801, :822, :831, :854).
  - `subEvidence` counts sessions with `sessionOf(e.id)`. That function is `id.split(':')[0]` for every non-`g:` id (path.ts:985, :1015).
  - With `step-step-topic:intervals-all:3-mi9xk2a1`, every path-step session of every topic in mode `step` maps to the same key, `step-step-topic`. Mode `quick` maps to `step-quick-topic`, and so on.
  - `checkStep`'s repetitions rule `ev.sessions < 2` (path.ts:1110) has no `!pl` waiver any more under PL v3.6 §9.5 step 4. So a learner who practises a sub-skill only through path steps never reaches 2 sessions. The rating ✓ is then unreachable for path practice. Mixing modes (step plus quick) gives a false 2.
  - PL's own fixture `pl-ear-placed-own-answer-per-step` ("spread over 2 sessions → `'tested'`") fails.
  - Before v32, Lesson ids were `<ts36>-<rand6>` (Lesson.tsx:156), with no colon. No spec mentions `sessionOf`.
- **Fix.** Do one of these, and add a fixture `tv-step-session-sessions-count` (two `step` sessions of one topic count as 2; one session counts as 1):
  - (a) Make `sessionOf` aware of `stepOf`. If the id starts with `step-`, take the match of `^step-(?:step|probe|quick|pquick)-.+?-[0-9a-z]{6,10}(?=:)` as the session.
  - (b) Encode the step id without colons inside the session id (for example `:` → `.`), and let `stepOf` decode it.

  Also add a line to §4.2.0: every reader that splits an item or event id on `:` was checked. Today that is path.ts:985 only.

### 2. §4.2 "Reported streak" and §4.3 `toneturn_shown_streak`: the entry expires before `pendingThrough` can be read
- **Problem.**
  - The reader qualifies a device only while today ≤ `aliveThrough + 1`, and the device re-pushes only when `(cur, aliveThrough)` changes.
  - Take a 3×-a-week student who practised Monday and Tuesday. `aliveThrough` is Tuesday. On Thursday the entry no longer qualifies, so `toneturn_shown_streak` returns the fallback, whose dates are null.
  - SOCIAL's `alive_on` clause 4 is then false, so the duet dips. The friend and teacher `streak` also fall to the server value mid-week.
  - The `pendingThrough` that v32 adds is therefore never used. SOCIAL round 2 M1 found the same thing (docs/REVIEW-SOCIAL-round2.md). TV owns this reader.
- **Fix.** Apply A-SOC-TV-1, which is already drafted in SOCIAL's working-tree v2.2:
  - an entry qualifies while today ≤ `greatest(aliveThrough, pendingThrough) + 1`;
  - the device re-pushes when `(cur, aliveThrough, pendingThrough)` changes;
  - `tv-reported-streak-expires` gains the mid-week case: practised Monday and Tuesday, read on Thursday.

### 3. §4.2 `pendingThrough` definition and closed-week-only `rest` reporting: stale reports inflate duets, and duets dip at week boundaries
- **Problem: stale reports.**
  - v32 defines `pendingThrough` as "the last day of the current week while that week can still meet its target", computed when the device reports.
  - Take a 6×-a-week student who practises Monday and goes silent. Monday's report carries Sunday, and nothing re-reports.
  - Clause 4 then keeps Tuesday to Sunday alive, although the week was lost on Wednesday. Duet days are counted that no one kept.
- **Problem: week boundaries.** The "Covered days by reason" bullet sends `rest` only for **closed** weeks. So a weekly partner who met the target and does not open the app on Monday drops the duet to 0 until their device runs.
- These are SOCIAL round 2 M2 and M3. TV is the canonical home of the client computation, so TV's text is what gets built.
- **Fix.** Adopt SOCIAL v2.2's definitions:
  - `pendingThrough` = first + slack − 1, clamped to the week end; absent when slack < 1; never set in daily mode.
  - `rest` rows are reported as soon as the week's target is met, for the week's past and remaining missed days.
  - Add fixtures:
    - a 6×-a-week student silent after Monday: Tuesday is alive, Wednesday is not;
    - daily mode: today is not alive before practice;
    - a weekly student silent from Saturday to Monday after meeting the target.

### 4. §4.2.2 cadence builder: the "clock kind `tool`" claim is false on the current path, so tool time becomes measured `game` minutes
- **Problem.**
  - The builder reports through `store.recordGame2('cadence-builder', …)` (App.tsx:4981–4983).
  - `recordGame2` always calls `bookGameRun` (progress.ts:1225). That calls `book({ kind: 'game', … })` (practice.ts:282).
  - `book` uses `parts.kind ?? lap.kind` (practice.ts:220), so the explicit `'game'` overrides the screen's `tool` clock, and the lap is booked as `game`.
  - Those minutes reach `measuredMsOn`, `dev.min`, `dev.practised` (the 5-minute rule), the teacher's practice day, the server streak and the minutes. That breaks binding decision Q3 ("tool time never measured") and the section's own "no level evidence; clock kind `tool`".
  - `recordGame2` also runs `statsAfterEvents` and `snapshot` on the events (progress.ts:1218–1220), which is more than "internal Elo only".
- **Fix.**
  - Route the builder through a raw writer that records only the `src: 'tool'` events: no `bookGameRun`, no `statsAfterEvents`, no `snapshot`. Alternatively, `recordGame2` skips those three when `src === 'tool'`.
  - `tv-cadence-builder-no-evidence` asserts no `game` lap in the ledger and no `statsDays` change.

### 5. §4.2.2 Perform fold: "a one-time local cleanup keyed by Perform's event-id prefix" would delete Improvise and chart events
- **Problem.**
  - Perform writes four prefixes: `improv:<ms>` (Perform.tsx:230), `read:<ms>` (:354), `guitar:<ms>` (:530) and `clock:<ms>` (:637).
  - `improv:` is shared with Improvise's rating events, `improv:<kind>:<b36>` (rotationSheet.ts:287; `improv:<course>:<kind>:<b36>` after v28's rewrite), and with the chart player's `improv:chart:<ms>` (App.tsx:4975).
  - A cleanup by "the prefix" therefore deletes those events too. The chart ones are raw only and cannot be rebuilt from rows.
- **Fix.**
  - Name the exact key: `^(improv|read|guitar|clock):\d{13}$`. Only Perform's ids are a prefix followed by bare digits.
  - `tv-perform-folded` seeds an `improv:keys:scale:<b36>` event and an `improv:chart:<ms>` event, and asserts both survive.

### 6. §4.2.2 / §4.3 M8 `toneturn_teacher_set_start` validates nothing, so a teacher can break a student's placement sync
- **Problem.**
  - The RPC takes free-form `p_course` and `p_area` and is unique only per (teacher, student, course, area). An enrolled teacher can therefore insert an unbounded number of distinct areas.
  - The student's client folds every row into `placedTier[area]` in `ax:<course>:store`.
  - LT A-LT-SM-1 says an `ax:` row over 24 KB "is refused with a logged error, never dropped". So the student's own placement records stop syncing.
  - The level is not bounded against voice ≤ 7, which is §4.2's `axes` bound.
- **Fix.**
  - The RPC raises unless:
    - `p_course` is one of keys, guitar, bass, drums, voice or ear;
    - `p_area` matches `^[a-z]{2,16}$` and is one of that course's v7 axis ids (a fixed list in the function, with a guard test against PM's `axisLabel` keys);
    - `p_level` is 0..8 (≤ 7 for voice).
  - The client fold skips any area that is not a known axis of the course.
  - `tv-teacher-start-rls` adds a bad area, a bad course and level 9.

## Minor

1. **§4.3 M8 row: wrong function signature.** `can_read(auth.uid(), p_student)` does not exist. The forms are `toneturn_teacher_can_read(p_student)` and `toneturn_teacher_can_read2(p_teacher, p_student)`. **Fix:** write `toneturn_teacher_can_read2(auth.uid(), p_student)` or the 1-argument form.
2. **§4.3 M8: read paths and lifetime are unspecified.**
   - The "RLS and grants" block does not list `toneturn_teacher_starts`. "The student reads its own rows" needs either `grant select` plus a `student = auth.uid()` policy, with no insert, update or delete grants, or an RPC.
   - The teacher's Z2 "Placed: Level N" has no data source. `teacher_student`'s fixed keys carry neither starts nor `placedTier`. If the teacher reads their own rows, Z2 keeps showing "Placed" after a measured test has replaced the start.
   - The spec does not say whether a former teacher's rows keep folding after leave.
   - **Fix:** state the grant and policy. Serve the start's current status (applied or replaced) through `teacher_student`, for example from the student's projected `placedTier` `src`. Delete or ignore a teacher's rows once `can_read2` stops.
3. **§4.2.0 table is not the complete grammar it claims to be.**
   - "Every result row's `session_id` follows one of these forms" is false.
     - `rep-<course>-<id>` is `repResult`'s **lesson** id. Its session id is `rep-<ms>` (repertoire.ts:369).
     - Missing session forms:
       - the plain Lesson id `<ts36>-<rand6>`, the most common row (Lesson.tsx:156);
       - `bonus-<h36>-<ts36>` (progress.ts:1087);
       - `lrn-<fnv><fnv>` for `challenge-learned` (sharerBonus.ts:23);
       - Ear Bingo's `bingo-…` (SOCIAL §3.8);
       - Improvise ids before the rewrite.
   - The "a session opened for a path step" wording and `stepId` examples (`tech:<level>`) suggest tech steps get `step-` ids. Tech runs write `tech-<course>-<ts>` (§4.2.1).
   - None of these collides with `step-`; I checked src/.
   - **Fix:** split lesson-id rules from session forms, add the missing forms, and say that only sessions opened through `openGenerated` (topic, `lesson:` and check steps) carry `step-`.
4. **Stale text after A-LT-TV-1 and the puzzle change.**
   - §4.2 step 0 still says "The voice level test writes no row (step 5)".
   - Step 5's voice bullet says `settings.drillStart` is "synced settings … Only that `DRILL_PREFIX` entry has to be added". LT v2.5 §12 step 1 takes `drillStart` out of settings sync (into `ax:all:starts`), so the legacy branch and `tv-voice-tested-from-drillstart` lose their second-device premise.
   - §4.3's `lesson_id` cell still lists "a solved puzzle with points > 0 (App.tsx:4759)" as a client-only streak source.
   - The phase-0 build-plan row (§7) still lists "board and goals on the teacher's week; quest view on UTC … the friends XP-only list … `class_board(p_class)` reading them", which §4.3 now gives to SOCIAL.
   - **Fix:** edit each line to match.
5. **Step 0b's "Kept" list omits the A-LT-TV-2 derivations.** `applyResult` skips most work for `test` rows. `testsAt` (from complete `test` rows) and `earPlaced` (from `placement` rows) must still run there. **Fix:** add them, and `quickPassed` for clarity, to the Kept list.
6. **Writer registry (§4.2).**
   - It keeps a `perform` source while v32 deletes every Perform writer.
   - It lists "BingoCard's parent", which does not exist: nothing in src/ui imports `BingoCard` (SOCIAL round 2 minor 9).
   - Registering `applyResult(` call sites lists progress.ts internals (`recordCompletion`, `rebuildProgress`, `applyGameRun`, …), not the UI writers. A new `store.recordCompletion` call in the UI passes the guard.
   - **Fix:**
     - drop `perform`, or keep it only as a forbidden source;
     - name the real Bingo writer once it exists;
     - register call sites of `recordCompletion`, `recordVocal` and `applyGameRun` (and keep `applyResult` internal).
7. **§4.2.2 progression puzzle row is underspecified.**
   - It does not give `total` / `firstTry`, where the XP comes from (`pts`?), or whether a 0-point solve writes.
   - "Within the games daily cap" is enforced inside `applyGameRun` (`gameXpDays`), not by a direct `recordCompletion`.
   - A second solve or a second device on the same day reuses the session id, so the later XP is silently dropped by `complete:<id>`, and by the server's unique key.
   - **Fix:** state the values, the writer (through `applyGameRun`, or with the cap check copied) and the same-day rule.
8. **§4.2.2 custom drills: no start site sets the label.** No start sets `technique-custom`: it is not in §4.2.1's session-start list, and a custom drill played inside a `drills` default run is labelled `technique`. **Fix:** add DrillCreator's play action as a session start, or label per take section the way Licks does.
9. **§4.2.2 Perform fold has gaps.** Perform has a fifth tab, `backing` (Perform.tsx:24, :109), whose fate is not stated. The inner clock's target is named only for `k-rhythm` / `b-time`; the guitar, drums and voice courses also reach Perform. **Fix:** state where Backing goes (the chart player?) and each course's time drill.
10. **§4.3 test list keeps guards for functions SOCIAL now owns.** It still lists `tv-board-floor`, `tv-board-member-same-week`, `tv-old-board-signature`, `tv-goal-week-teacher`, `tv-quest-week-both-sides` and `tv-board-teacher-week`. TV's migration no longer defines those functions. **Fix:** move them to SOCIAL's guard list, or mark them as run against S1.

## Checked and correct
- **The `step-` id fits the server.** `session_id` allows 4–64 characters, is unique per user and has no pattern (20261104000000:17, :26). 5 + 6 + 1 + 40 + 1 + 8 = 61, which fits. The `lesson_id` stays `topic`, which passes the 20261220 CHECK.
- **`stepOf` parses.** The greedy `.+` correctly ends at the last ts36 segment.
- **No `step-` prefix collides with any session id in src/.**
- **Migration order is consistent with SOCIAL v2.1 §6:**
  - PM 20261231 → S0 20270101 (`toneturn_week_xp_own`, `toneturn_own_week_start`) → TV 20270102 (5-argument `week_measure`, `shown_streak`, `class_set_week`, `week_start smallint`) → S1 20270103 (drops the 3-argument form) → BADGES 20270104.
  - `toneturn_classes.week_start` is not live yet, and TV phase 0 creates it.
  - The live quest and goal metrics are `minutes` / `clean` only (20261130120000:668, :693; 20261216:445), so `'days'` is read only by SOCIAL's board.
- **Kind table additions.**
  - `ear-bingo` falls in the `ear` set and is not `games`.
  - `technique-custom` and `game-prog-puzzle` pass the live `lesson_id` CHECK.
- **References.** `recordGame2`, `markPracticeDay`, `recordGameRounds` and `recordTrueFalse` exist, and every caller is where the spec says. Family `custom` is at drills/types.ts:107. `k-read`, `g-reading`, `k-rhythm` and `b-time` exist.
- **M8 against LT.** The M8 record class matches LT §4.5's `CLASS` ordering: a prior is class 1, and test, gone and n1l beat it. The relay to LT is in §8.
