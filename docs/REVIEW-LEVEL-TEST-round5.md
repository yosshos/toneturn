# Review round 5: SPEC-LEVEL-TEST v2.4 and SPEC-PLACEMENT v3.5 (2026-11-30)

Independent reviewer. Read: docs/SPEC-LEVEL-TEST.md (v2.4), docs/SPEC-PLACEMENT.md (v3.5), docs/RELAY-LEVEL-TEST-TO-PM.md
and the round 1–4 reviews. Checked against SPEC-PROGRESS-MODEL (§2.2, §5.1 at PM:916), SPEC-BADGES (D18, B6),
SPEC-TEACHER-VIEW §4.2, SPEC-SKILL-MAP §4.8 (SM:550–565), SPEC-SOCIAL §2.2–2.3, SPEC-DAILY-ALLOCATION §3.2, and the code
on HEAD (`redesign-v2`): path.ts 1077–1126 (`checkStep`), 2004 (`stepSession`); topicKit.ts:92–97 (`topicLesson`);
App.tsx 728–748 (settings pull), 960–978 (`updateSettings` push), 1351–1368 (`openGenerated`), 2017–2019 (step open);
cloud.ts 97–185 (`toRow`, `fromRow`, `pushSettings`, `pullSettings`); progress.ts 62–86, 541–565, 852–855;
placement.ts 301, 336–345, 372–381, 398–405, 602–625; league.ts:53.

No scripts were needed this round (nothing to delete).

## Verdict: NOT CLEAN

There are no blockers, but there are 4 major and 13 minor findings.

Every round-4 finding is addressed in the text. The new problems sit in what the fixes added:
- **The offline `drillStart` replay** gives the wrong value: the offline write stamps its local value, and HEAD pushes
  the whole settings blob without pulling first.
- **"That step's own questions" has no carrier on HEAD.** A step session's row cannot be told apart from free topic
  practice, and a quick check cannot be told apart from a step session.
- **"First quick check after its mark day"** is ambiguous on the day the test is taken.
- **SPEC-PLACEMENT §9 still names `ax:ear:ticked`**, while SPEC-LEVEL-TEST §6.3 moved the ✓ to `ax:all:ticked:<k>`.

---

## Round-4 findings: status

| R4 | Status | Note |
|---|---|---|
| M1 | Fixed | Marks only from `correct === true` (progress.ts:854 `correct: x.passed > 0`, and `passed: p.lo`, placement.ts:610, so `passed > 0` ⇔ `lo ≥ 1` ⇔ `low` is a real rung). The virtual `low` is never read. A wording residual is m13. |
| M2 | Fixed in rule, not buildable | "Own questions" has no carrier on HEAD (M2 below). |
| M3 | Fixed | Its own branch before the rating rules (LT §6.2 order 3, PL §9.5 step 2). The same-day ambiguity is M3 below. |
| M4 | Fixed | Placed holds until near, closed or ✓. A miss keeps it. Fixtures updated. |
| M5 | Fixed | First-placed day in `ax:all:marks`, never re-stamped; legacy days come from the migration. |
| M6 | Fixed | `t: number \| null`; a prior becomes `gone`. A skip residual is m11. |
| M7 | Fixed | `gone` has the test class; the trace fixture was added. |
| M8 | Fixed online; offline broken | M1 below. |
| m1 | Fixed | `firstTier(course, area)` is undefined (m1 below). |
| m2 | Fixed | The latest row in which the skill places; derived or absent rows leave the marks. |
| m3 | Fixed | `measured` drops skipped runs. |
| m4 | Fixed | `newlyTicked`, the pre-result write, and the first-start seed. |
| m5 | Fixed | |
| m6 | Fixed | |
| m7 | Fixed | The hash is not named (m3 below). |
| m8 | Fixed | One cross-course set. PL §9 still names the old row (M4 below). |
| m9 | Fixed | |
| m10 | Fixed | |
| m11 | Fixed | "Three things" in both; PM:1162 is in the relay; `tieBreak` added. |

---

## Major

### M1. The offline `drillStart` replay returns the stale value, not the traced 6

- **Severity:** major (sync; a learner's accepted lower start is lost, or the start ends above both tests)
- **Where:**
  - SPEC-LEVEL-TEST §5.2 ("The write" steps 1–3 and "Offline", the third traced case, `mergeDrillStart`);
  - fixture `lt-drillstart-sync-max` ("online and offline");
  - App.tsx:731–748 (the settings pull runs once per sign-in or start);
  - App.tsx:974, :1050, :1109 (every settings change pushes the whole blob with no pull);
  - cloud.ts:162–166 (`pushSettings` upserts the whole blob).

**Problem.** Take the spec's own offline trace:
1. A accepts a lower start, 7 → 4, at T1 and pushes `4@T1`.
2. B holds 7. It re-tests offline at T2 and measures f = 6, with no confirmation.

What goes wrong:
- **The local stamp wins the merge.** "The write applies step 2 to the local value". Step 3 (stamp
  `drillStartAt[f] = now` for `stamp` families) is not excluded offline, and f is measured, so it is stamped. B's blob
  now holds `7@T2`.
  - At the next pull, `mergeDrillStart(local 7@T2, remote 4@T1)` keeps the later stamp: **7**.
  - The replay then gives `max(7, 6)` = **7**, not the 6 the trace states.
- **B's own push spoils the replay even without the stamp.** On reconnect, any settings change on B (theme, volume
  outside `DEVICE_SETTINGS`, …) pushes B's whole blob without pulling first (App.tsx:974). The server now holds B's
  stale 7.
  - The "next successful pull" happens only at the next start (App.tsx:728). It reads that 7, so the replay again gives
    7.
  - B then stamps `7@T2` and pushes it. A's next pull takes 7 over its accepted `4@T1`.
- **The spec's claim fails.** "A stale device never lowers a kept start" holds, but the mirror case is broken: a stale
  device undoes an **accepted lower**, and the result (7) is above both the confirmed lower (4) and this test (6).

**Fix.**
- Offline, do not advance `drillStartAt` locally. Store only `drillStartPending`; the replay stamps `at`.
- While `drillStartPending` is non-empty, no settings push may carry `drillStart` / `drillStartAt` until a pull has
  succeeded and the pending outcomes are replayed (pull → merge → replay → push).
- **Cleaner:** move `drillStart` / `drillStartAt` into an `ax:` row (for example `ax:all:starts`). SM §4.8's stale-write
  guard (a push built on an unseen row version is refused, pulled, merged and pushed again) then gives read-merge-write
  for free, and the blind settings push no longer touches them.
- Extend `lt-drillstart-sync-max` with these cases:
  - B offline, stamped locally → 6;
  - B pushes an unrelated setting after reconnecting, before pulling → 6 on both devices after the next starts.

### M2. "That step's own questions" has no carrier on HEAD, and a quick check cannot be identified

- **Severity:** major (cannot be built unambiguously)
- **Where:**
  - SPEC-LEVEL-TEST §6.2 ("its `lessonId` / item ids carry the step id `topic:<topic>:<level>`");
  - SPEC-PLACEMENT §9.5 ("its items carry the step id"; the quick-check branch "a `stepSession(s, seed, 'quick')`
    session of this step");
  - topicKit.ts:92–97; App.tsx:2017–2019, :1358–1364; cloud.ts:97–118.

**Problem.** The spec states the carrier as if HEAD had it. It does not:
- **No step id on the row.** `topicLesson` returns `id: 'topic'` and question ids `` `${topic}-${i + 1}` ``: no level
  and no step id. `openGenerated` keeps `pathstep:<id>` only as the local slot key (resume, Again). That key is not on
  the `LessonResult`, and `toRow` syncs only `session_id`, `lesson_id`, counts, `missed`, `items`, `completed_at`.
- **No session marker.** A step session, a probe, a quick check and free topic practice of the same topic and level
  (`openTopic`, key `topic:<t>:<l>`) all write `lessonId: 'topic'`. Nothing tells a quick check from a step session cut
  at 3 answers, or from the existing quick-check offer for an **unplaced** step (path.ts:1104).
- **Nothing opens the quick check for a placed step.** App.tsx:2017 picks `'quick'` only when `x.state === 'quick'`.
  The spec makes it the action of `'placed'`, but does not name that change.
- **The builder has to invent the format.** The builder must pick a field, make sure it syncs (a new top-level
  `LessonResult` field does not reach the server), and invent the "quick" marker. Without them the M2 and M3 fixes of
  round 4 cannot be implemented as written.

**Fix.**
- Name the carrier. Proposed: `stepSession` results write `sessionId` = `` `step-${mode}-${stepId}-${ts}` `` (mode
  `step | probe | quick`). The session id already syncs and is unique per row.
- Optionally also tag each item with `tags` / `tag` = the step id.
- "Own answers of step s" = the `items` of rows whose session id parses to `stepId === s.id`, minus `test` / `set`
  items.
- A quick check = mode `quick`.
- Amend App.tsx:2017: `x.state === 'placed'` opens `'quick'`.
- Add `pl-ear-own-answer-carrier`:
  - free topic practice of the same topic and level does not count;
  - a step session cut at 3 answers is not a quick check;
  - the parse survives `rebuildProgress` from server rows.

### M3. "First quick check after its mark day" is ambiguous on the test day

- **Severity:** major (the natural flow either never confirms, or counts a session from before the placement)
- **Where:**
  - SPEC-PLACEMENT §9.5 step 2;
  - SPEC-LEVEL-TEST §6.1 (mark = local day `yyyymmdd`), §6.2 order 3;
  - fixture `pl-ear-mark-day-first-placed`.

**Problem.**
- The mark is a **day**; sessions carry an ISO `completedAt`.
- **The common flow.** The learner finishes Find my level, sees "Placed · answer to confirm", and taps Quick check at
  once, on the mark day itself.
  - Read strictly ("after the day"), this session does not count. A 3 of 3 gives no ✓.
  - The first quick check that does count is tomorrow's. If it is 2 of 3, the step can never get the quick-check ✓.
- **Read inclusively** ("on or after"), a quick check of the same step taken earlier that day counts as "first". That
  can be the unplaced-step offer (path.ts:1104), opened while the step was not yet placed. It can then decide the
  branch for a placement it preceded.
- The fixture covers only "between D1 and D2".

**Fix.**
- A quick check counts for the branch only when it was **opened while the step was in `placedBy`**. Record this in the
  M2 carrier, for example mode `pquick` (placed quick check) beside `quick`.
- Then "the first `pquick` session of this step", with no day comparison. The mark day remains only for ordering
  across re-placements.
- Add to `pl-ear-placed-then-practised`:
  - test, then a same-day quick check 3 of 3 → ✓;
  - an unplaced quick check earlier the same day is ignored.

### M4. SPEC-PLACEMENT §9 still puts the Ear ✓ in `ax:ear:ticked`

- **Severity:** major (the two canonical specs disagree on a synced carrier)
- **Where:**
  - SPEC-PLACEMENT §9 intro (lines 285, 288: "`everTicked` lives in `ax:ear:ticked`") and §9.4 (line 402);
  - versus SPEC-LEVEL-TEST §6.3, A-LT-SM-1 and the relay (`ax:all:ticked:<k>`, one set keyed by step id, `hash mod 8`).

**Problem.**
- SPEC-PLACEMENT is the canonical home of the Ear rules.
- A builder of the Ear side who follows §9 writes an unsharded `ax:ear:ticked` row. That row:
  - is outside the size guard (840 topic steps at ~34 bytes ≈ 28 KB, above the 24 KB limit);
  - is not read by the keys path's bridges (`lt-ever-ticked-shared-step`).

**Fix.**
- Replace the three mentions with `ax:all:ticked:<k>` (SPEC-LEVEL-TEST §6.3).
- Say in §9.5 that the mark days are `ax:all:marks:<k>` (already there) and the ✓ is the same cross-course set.
- The v3.4 changelog row may keep its historical wording.

---

## Minor

### m1. `firstTier(course, area)` is undefined, and its name collides

- **Where:** SPEC-LEVEL-TEST §4.3 (line 271), §15 Q2.
- **Problem:**
  - No spec defines `firstTier(course, area)`.
  - `league.ts:53` exports `firstTier(rating)`, with another meaning.
  - It is unclear whether the first tier depends on the style or setup (classical vs jazz `comp`, hidden add-ons).
- **Fix:**
  - name it `areaFirstTier(course, area)` = the lowest `contentTierOf` over the course's path levels whose
    `areaOfLevel` is `area` (H2 §1.7a's first tiers), independent of setup;
  - cite it in §4.4's snap rule too.

### m2. The changelog names `ax:<course>:marks`

- **Where:** SPEC-LEVEL-TEST changelog v2.4 (line 33).
- **Problem:** §6.1, A-LT-SM-1 and the relay say `ax:all:marks:<k>`.
- **Fix:** correct the changelog.

### m3. The shard hash is unnamed, and a re-shard mixes builds

- **Where:** SPEC-LEVEL-TEST §6.1, §6.3 (run-time refusal), A-LT-SM-1.
- **Problem:**
  - "`hash(stepId) mod 8`" names no function. Two implementations, or a later refactor, can shard differently.
  - "The next build's shard count is raised by a versioned migration" leaves old-build devices pushing mod-8 rows
    beside mod-16 rows.
- **Fix:**
  - fix the hash: FNV-1a 32-bit over the UTF-16 code units of `stepId`, unsigned;
  - pin it in a test vector;
  - say that readers union every `ax:all:ticked:*` row they find, whatever the modulus, so mixed builds never lose a
    tick.

### m4. One missed re-test answer removes a skill's Ear marks

- **Where:** SPEC-PLACEMENT §9.5 ("the latest `placement` row in which the skill places"; marks only when
  `correct === true`), §3.3 (a follow's budget can be cut to 1 by the area budget).
- **Problem:**
  - A later placing row with the skill's single answer missed has `correct: false`, so it replaces the skill's marks
    with none.
  - The path's "next" drops back to that skill's first steps.
  - `placedTier` needs ≥ 2 answers to lower (§9.1), so the marks are more fragile than the tier they sit under.
- **Fix:** a later row lowers or removes a skill's marks only when the skill had `asked ≥ 2` in it. Otherwise it may
  only add marks. Add the case to `pl-ear-placed-from-rows`.

### m5. After a failed first quick check, the action can no longer confirm

- **Where:** SPEC-PLACEMENT §9.5 step 3 ("with the quick check as its action (also after a failed one)"); LT §6.2
  copy.
- **Problem:**
  - Only the **first** quick check can give the quick-check ✓.
  - A later 3 of 3 confirms only if the sub-skill rating rules happen to pass.
  - "Answer to confirm" with a Quick check button promises a confirmation that the branch no longer gives.
- **Fix:** pick one rule:
  - after a failed first check, the action becomes the step session ("Practise" / "תרגול");
  - or the branch accepts the first `pquick` 3 of 3 after the last failed one.

### m6. "All 3 answers right" does not say first try

- **Where:** SPEC-PLACEMENT §9.5 step 2.
- **Problem:** topic sessions allow 2 attempts (`attemptLimit: 2`, topicKit.ts:96).
- **Fix:** "all 3 first-try answers right (`items[].correct`)".

### m7. The quick-check branch reads trimmed history

- **Where:** SPEC-PLACEMENT §9.5 step 2.
- **Problem:**
  - "The first quick check" is read from result rows, and the local `history` keeps 100 rows.
  - Once the first (failed) check is trimmed, a later passing one becomes "first", and the ✓ then stays for good.
- **Fix:** decide the branch at the quick check's session end (the session-end handler, §6.3 writer) and write the
  tick then. Alternatively, mark a failed first check in `ax:all:marks` (for example a negative day) so that it is
  never re-read.

### m8. The topic order in SPEC-PLACEMENT has no "closed" step

- **Where:** SPEC-PLACEMENT §9.5 steps 1–4 versus SPEC-LEVEL-TEST §6.2 order 1.
- **Problem:** §9.5 mentions the passed-round closure only in a later bullet.
- **Fix:** add step 0 "closed (the area's Ear level ≥ the step's tier, PM §5.1)" so the two lists match.

### m9. The relay does not replace PM:916

- **Where:** RELAY §5.1; PM:916 ("a step in `PathFacts.placedBy` with no own take").
- **Problem:** the relay says "add the bullet". The existing placed bullet, which has the round-3 rule, would stay
  beside it.
- **Fix:** "replace the `placed` bullet at PM:916 with order item 4".

### m10. The mark-day fallback can grant a permanent ✓ on a second device

- **Where:** SPEC-LEVEL-TEST §6.1 (no entry → the earliest of `testsAt[course]` and today).
- **Problem:**
  - Before the marks row syncs, an Ear step first placed on D1 and re-placed on D2 reads D2.
  - A different quick check is then "first", and its ✓ goes into `everTicked` for good.
- **Fix:** M3's `pquick` rule removes the day comparison. If it is kept, defer the branch until the marks row has been
  pulled once.

### m11. A skipped voice section removes a prior

- **Where:** SPEC-LEVEL-TEST §4.1 (skipped "never gives 0, never counts toward lowering"), §4.3, §4.4.
- **Problem:**
  - A section skipped after only misses gives `{ t: null, steps: 0 }`.
  - `placedRecord` turns a `self` or `migrated` prior into `gone`, against "a skip never lowers".
  - `lt-skipped-section-not-tested` does not cover a prior.
- **Fix:**
  - evidence only from skipped runs with `t === null` returns `'keep'` whatever `prev` is (or `areaResult` returns
    null for it);
  - add the prior case to the fixture.

### m12. The own-answer fixture leaves the session count open

- **Where:** fixture `pl-ear-placed-own-answer-per-step`.
- **Problem:**
  - Step 4 still reads sub-skill evidence (§9.5).
  - 3 right answers on a harder step spread over **2** sessions give `'tested'` legitimately.
  - The fixture's "leave the placed steps `'placed'`" holds only for 1 session.
- **Fix:** state "in one session", and add the 2-session case → `'tested'` by the rating rules.

### m13. `low` is not always a passed rung

- **Where:** SPEC-PLACEMENT §3.4, §9.5 ("the highest passed rung's difficulty"); placement.ts:381.
- **Problem:**
  - A pass above a miss clamps `lo = hi − 1`. Example: miss rung 2, pass rung 4 → `lo` 1.
  - Rung 1 was never asked, yet it gives the marks.
- **Fix:** reword it as "the search's `lo` rung (the highest passed rung, clamped below the lowest miss)", or accept
  the clamp explicitly ("a bit lower is fine").

---

## Missing guard tests (new)

- `lt-drillstart-sync-max`: offline with a local stamp; an unrelated push before the pull (M1)
- `pl-ear-own-answer-carrier`: the session-id parse; free practice excluded; a cut step session is not a quick check (M2)
- `pl-ear-placed-then-practised`: a same-day quick check after the test; an earlier unplaced quick check ignored (M3)
- a grep guard: no `ax:ear:ticked` in specs or code (M4)
- a test vector for the shard hash; mixed moduli unioned (m3)
- `pl-ear-placed-from-rows`: a one-answer miss leaves the marks (m4)
- `lt-skipped-section-not-tested`: a prior survives a skipped all-miss section (m11)

## Checked and consistent (no finding)

- **`mergePlaced`:**
  - `CLASS` gives `gone` and `test` 3, `n1l` 2, priors 1;
  - the round-4 trace (`test{T5,T0}`, `n1l{T4,T2,base T0}`, `gone{T3,base T0}`) → `gone`;
  - a stale N1L after a newer `gone` loses by class;
  - an N1L never `corrects` a `gone` (its base is a live record's `at`).
- **`placedRecord`:** the t-null branches. Prior → `gone`; measured with ≥ 2 steps → `gone`; with 1 → keep; no `prev` →
  keep. A `gone` `prev` is ignored by `isMeasured` / `isPrior`, so a new value replaces it.
- **Ear marks:** `setN` for anchor / follow / own is 6 / 4 / 4, all ≥ follow; derived is 2; `timing` is excluded by
  name. `correct` = `passed > 0` = `lo ≥ 1` holds in code.
- **`mergeStarts` online:**
  - pulling first, then stamping only measured or changed families, gives the traced 9 and 6;
  - skipped runs are out of `measured`;
  - legacy entries merge by max.
- **D18 / SOCIAL:** the 20 XP `test-xp` reward row counts in week XP and league XP (SOCIAL §2.2–2.3), never as
  `practised_on` (SOCIAL:214 excludes `test` and `reward`). This is consistent with LT §7 and BADGES B6.
- **The `ax:` carrier:** SM §4.8 (SM:554) allows 32 KB rows with a stale-write guard. LT's 24 KB guard is inside it,
  and A-LT-SM-1 adds the two `ax:all:*` row families with their union merge.
- **The relay:** "three things", the carriers table, the record merge order and the PM:1162 citation match the specs.
