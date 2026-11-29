# Review round 8: SPEC-TEACHER-VIEW v8 (commit 44b6b444)

**Reviewer:** independent. No spec or code was edited.

**How it was checked.**
- Read v8 cold, then round 7 only to confirm its R1–R4 and 13 minor notes.
- **Code on HEAD 44b6b444.** `src/` and `supabase/` are unchanged since bb64f16b (`git diff --stat`), so the spec's citations still apply. Files read:
  - storage/progress.ts (`practiceDays`, `addSessionStats`, `markPracticeDay`, `recordCompletion`, `putProgress`, `drillLock`);
  - storage/practice.ts (`commit`, `onMeasuredDay`, `bookResult`);
  - engine/practiceTime.ts (`PracticeLedger`), engine/practiceLog.ts (`LOG_KINDS`, `makeLogResult`), engine/xpOnly.ts;
  - ui/App.tsx (the practice log `saveLog`, the piece coach `onMinutes`, the workout off-app block, the "five answers in" and puzzle `markPracticeDay` calls);
  - storage/snapshots.ts, cloud/snapshots.ts;
  - engine/drills/types.ts (`KeyOrder`, `DEFAULT_DRILL_SETTINGS`), engine/drills/focusSheet.ts.
- **Live DB, read-only** (`db-query.py -e`), catalog and aggregate queries only, with no ids, emails or tokens printed:
  - the bodies of `toneturn_snapshot_put(date, jsonb)`, `toneturn_streak(uuid, text)`, `toneturn_practised_on` and `toneturn_report_streak_days`;
  - the `lesson_id` CHECK;
  - the columns of `classes`, `class_members`, `teacher_students`, `digest_links` and `leagues`;
  - aggregates: 8 snapshot rows from 3 users, 0 with `dev`, 8 with `minutes`; 42 result rows, 0 `log:%`, 0 `game-%`; 0 digest links. All match the spec.
- **Other specs:** SPEC-PROGRESS-MODEL **v3** (e1253a59): §2.3–§2.10, §4, §6.13, §6.14, §10.2, §10.3, §13. SPEC-DAILY-ALLOCATION v7: §9, §11.2. SPEC-DIAGNOSTIC-FEEDBACK v12.4: §5.5, §9 and Appendix A. SPEC-SKILL-MAP v7: D4, D10, D12 and §2.6 (still untracked on HEAD). SPEC-BADGES v1: §2.4, P01, P02, F20, F21, S02–S04 and §6.6.
- **I4 re-simulated independently.** The script is scratchpad `r8rev_i4.py`. It was written from the v8 §3.3 text, not from `r8_i4.py`'s generator:
  - its own generator, a session built day by day (bands slow to fast, keys in the day's order);
  - its own Welch test and incomplete beta, with seeds 501+;
  - 14 new nulls against the position guard and 2 power rows;
  - three settings (outputs `r8rev_played.txt`, `r8rev_slot.txt`, `r8rev_noguard.txt`, `r8rev_bal.txt`):
    - `played`: the spec's position, the rank among the band's keys **played that day**;
    - `slot`: the rank in a nominal full order, which is what `r8_i4.py` uses;
    - no guard.

## Verdict: NOT CLEAN

**What holds.**
- **Round 7 R1 (the effort line)** is settled by the owner. It is consistent with PM v3: PM §4.4 and §10.3 now say the teacher line follows TV's floor, and A-PM-TV-1 is already applied there.
- **Round 7 R2 (PM v2 shapes)** is applied: `AreaRec`, `.l` optional, A-TV-1, the step citation, and the "near" and "Stage" words. PM v3 drift is listed under R4.
- **Round 7 R3 (the per-bucket baseline)** can now be built. The ledger only ever adds to a bucket (`book`, practiceTime.ts:190), so Σ max(0, ms − base) is exact.
- **Most round-7 minor notes are fixed**: 1, 2, 4, 5, 6, 8, 10, 11 and 13. Notes 3, 7, 9 and 12 are not fully fixed (below).
- **The author's I4 numbers reproduce under the author's position definition.**
  - Fixed-order fatigue +16 per slot gives 30.7 % with no guard (author M3: 30.6 %) and 0.0 % with the guard.
  - +40 ms power with a rotated order is 53.9 % (author: 50.9 %).

**Five blockers:**
- **R1.** The session-position guard, as the spec defines it, does not stop fatigue nulls: 11.6–25.8 % of students are flagged per term. The power headline also assumes a rotated key order that the app never produces.
- **R2.** The new streak rule names the lesson id `log:piece`. But the **self-reported** practice log writes `log:piece` too, so self-reported piece minutes would make a streak day on both sides.
- **R3.** The lock restructure covers only result writers. `markPracticeDay` and the other read-then-put writers still overwrite a result recorded at the same moment, and one call path triggers this from inside `recordCompletion`.
- **R4.** There is drift from PM v3: the Ear hint must stay hidden until the reliability gate passes, bars are drawn at ≤ 92 %, and the "provisional" mark appears only in the expanded row.
- **R5.** The disclosure is not exact in phase 0. `course_levels.a` serves per-area levels to the teacher from gate 0, but the text discloses "your level in each area" only at phase 2.

---

## Blockers

### R1. The I4 session-position guard fails with the position the spec defines; power rests on an order the app does not produce (phase 4, statistical claim)

**Evidence: the definition.**
- §3.3 defines a key's position as "its rank among the band's keys in that day's session order, from the take timestamps". Timestamps exist only for keys **played** that day, so the position must be the rank among the keys played that day.
- `r8_i4.py` instead takes the position from a full permutation of every key in the band, including keys not played that day (`pos = order[(d, b)].index(k)`). Cells are practised on only 3–4 of the 4–6 days, so skipped keys are common.
- When a key earlier in a fixed order is skipped, the later keys move up a rank. So under a fixed order a "always last" key gets 2 distinct positions and passes the guard, while it is still the most tired key every day.

**Evidence: the reviewer's runs.** N = 1 000 students, 12-week term, every other rule as in §3.3, no key effect.

| Null (no key effect) | No guard | Guard, spec position (`played`) | Guard, author position (`slot`) |
|---|---|---|---|
| Q0 fixed order, fatigue +16 ms per slot (author M3) | 30.7 % | **25.8 %** | 0.0 % |
| Q1 fixed order, +16 ms per played rank | 1.5 % | 0.5 % | 0.0 % |
| Q3b fixed order, reversed on one day a week; last-played key +40 ms | 0.9 % | 0.7 % | 0.0 % |
| Q4 mostly fixed (0.8); last-played key +40 ms | 16.5 % | **14.0 %** | 0.1 % |
| Q4b mostly fixed (0.9); +16 ms per played rank | 0.9 % | 0.5 % | 0.0 % |
| Q5 one key always last, the others rotate; last +30 ms | 18.2 % | **11.6 %** | 0.3 % |
| Q6 mostly fixed (0.8); cold first key +30 ms | 5.3 % | 0.1 % | 0.0 % |
| Q1b, Q1c, Q2, Q2b, Q3, Q5b, Q7 (smaller or rotated fatigue; time-in-session fatigue) | ≤ 0.8 % | ≤ 0.2 % | 0.0 % |

- With the spec's own definition, the guard removes almost nothing from Q0, Q4 and Q5. They are 25–14× over the ≤ 1 % gate.
- Q5 is exactly the student the spec names ("a key always played last … is never compared"), and it passes the guard 11.6 % of the time.
- The author's 0.0 % depends on knowing each key's slot on days it was not played. The app cannot observe that.

**Evidence: the order the power figure assumes.**
- The +40 ms figure (51 %) assumes a **rotated** order. The spec says "Planned key sessions rotate keys, so they pass."
- In code, `KeyOrder` is one of six fixed orders (`chromatic-up/down`, `fifths-up/down`, `difficulty`, `fingering`; drills/types.ts:240). The default is `fifths-up` (types.ts:1316). `focusSheet` / `rungCells` sort weak cells first, then by that fixed order (focusSheet.ts:56–90).
- A key session works one key per level (SPEC-KEY-SESSION-2, line 26). A day with one key per band gives every cell position 0 every day, so the guard makes it ineligible.
- Nothing in the spec or code makes the order rotate. So the realistic cases are the spec's own rows "mostly fixed" (11.0 %) and "fixed" (0 %) with the author's definition, or the false flags above with the spec's definition. The headline "about one student in two" describes a practice pattern the app does not produce.

**Fix.**
- Define the position on the **played** keys, the only definition that can be computed, and re-simulate with it. `r8rev_i4.py` with `POSDEF=played` is a ready harness.
- Replace or extend the "≥ 2 distinct positions" rule with one that measures position balance. A candidate was tested (`BAL=1`): a cell is ineligible when it is the last-played key, or the first-played key, on more than half of its days. Every null above drops to ≤ 0.3 %, but +40 ms term power falls to **23.4 %** (table under "I4: independent re-simulation"). A position covariate (a pooled within-day slope on the played rank, like β for tempo) is the other option.
- Restate the power headline for the orders the planner really produces (weak-first then `fifths-up`; one key per key session). Either make the planner rotate the within-band order, or say plainly that I4 seldom fires for app-planned practice.
- Add the Q0, Q4 and Q5 rows to `tv-ins-i4-null`, and add a `tv-ins-i4-position-guard` test to §7 phase 4.

### R2. The streak rule names `log:piece`, but the self-reported practice log also writes `log:piece` (phase 0, wrong numbers; "only measured practice counts")

**Evidence.**
- engine/practiceLog.ts:7: `LOG_KINDS = ['piece', 'technique', …]`. The practice-log sheet's "A piece / song" entry writes `lessonId: 'log:piece'` with `sessionId: 'log-<id>'` (`makeLogResult`, called from App.tsx `saveLog`, :547).
- The piece coach writes the same lesson id with `sessionId: 'piece-<id>'` (App.tsx:4701–4702).
- The spec's streak rule is written by lesson id:
  - §0.2 R4: "`log:piece` counts; other `log:*` … do not";
  - §4.3: "game rows and `log:piece` count";
  - §8: "Client `practiceDays` stops skipping `log:piece` (piece-coach) rows".
- **Built as written,** a 10-minute self-reported "A piece / song" entry makes a streak day on the server (`toneturn_streak`, `practised_on`, friends, `my_classes`, `due_reminders`, digest) and on the client (`practiceDays`, and through it SPEC-BADGES P01, P02, F20 and F21).
- That reverses AUDIT-5 #4 ("minutes logged away from the app no longer make a day on their own", progress.ts:1585) and the binding rule that only measured practice counts.
- The kind table (§4.2) gets it right: `repertoire` needs session `piece-*`, and every other `log:*` is `self`. Only the streak text is keyed wrongly.

**Fix.**
- State both streak rules by kind: "a result row whose `resultKind` is not `reward` or `self` (so `games` and the piece coach count)".
- On the client, `practiceDays` and `addSessionStats` skip `log:*` unless `sessionId` starts with `piece-`.
- `tv-server-streak-matches-client` must include a practice-log `log:piece` day (not a streak day) next to a piece-coach day (a streak day).

### R3. Read-then-put writers outside the restructure still lose results; one reaches back into `recordCompletion` (phase 0, lost writes)

**Evidence.**
- `putProgress` takes `drillLock`, but the callers read **before** the lock. `markPracticeDay` (progress.ts:1343–1352), `recordSession`, `recordGameRounds` and about 14 other methods do `loadProgress()` → modify → `putProgress(next)`.
- `putProgress` keeps only `drillItems` from the store (:966–971). The history, XP, `applied` marks and stats come from the caller's stale copy.
- **A path that does this inside `recordCompletion`:**
  1. `recordCompletion` loads `p` (:1406).
  2. It calls `bookResult` synchronously (:1412).
  3. That reaches `commit` (practice.ts), which fires `dayListeners` when the day first passes `STREAK_MIN_MS`.
  4. App.tsx:554 `onMeasuredDay(() => store.markPracticeDay())` starts at once. Its `loadProgress()` is issued **before** `recordCompletion`'s `putProgress` runs, so it reads the progress without the new result.
  5. If the day is not yet in `practiceDays` (the first session of the day that crosses 5 minutes), `markPracticeDay` puts `p_old + day` **after** `recordCompletion`'s write. The new result, its XP and its `applied` mark are lost from the stored progress.
  6. Under v8, `uploadPending` reads pending rows from that progress, so the row is never uploaded either.
- Whether step 3 fires at the result or at an earlier drill take depends on which booking crosses 5 minutes. Path lessons are usually marked earlier ("five answers in", App.tsx:4283). Sessions booked only at their result are exposed.
- **v8 does not close this.** §4.2 restructures "every listed writer", meaning the result writers. A non-result writer with an outside read can still overwrite `runSync`'s new locked merge too. `tv-results-upload-no-lost-write` tests only `recordCompletion` against an upload and against `runSync`.

**Fix.**
- Make **every** progress writer an update function run inside the lock: `updateProgress(f)` reads, applies `f` and writes, with `putProgressUnlocked` inside.
- Remove the public read-then-`putProgress` pattern, so `tv-no-nested-lock` and a new guard test can scan for it.
- Add the fixture `markPracticeDay` fired by `bookResult` inside `recordCompletion` → the result survives.

### R4. PM v3 drift (phases 0–2, display rules)

v8 aims at PM v2. PM v3 (e1253a59) changed these teacher-visible rules:

| PM v3 | TV v8 | Fix |
|---|---|---|
| §2.4 (m10, A-EI-3): **the Ear hint is hidden everywhere, "friend and teacher chips" included, until the EI §4.6 reliability gate passes** (test-retest r ≥ 0.8) | §0.1, §3.2 line 2 and §5.3 always show "Covers the aural content of ABRSM 5" | Show the Ear hint only after the gate; until then, Ear chips carry the level only |
| §2.4: every hint carries the tooltip "A rough guide, not a grade or exam result" / "הערכה גסה, לא ציון ולא תוצאת מבחן" | not mentioned | Add it to the chip tooltip and the table fallback |
| A-SM-2: bars are drawn at ≤ 92 % | the bar from `i` (bound 0.95); "never full below the top" | Draw at min(`i`, 0.92) |
| §2.9: "provisional" shows only as a small mark in the **expanded** row | the §3.2 header chip shows "provisional" when `v` | Move it to Z3 › Levels |
| §6.14: TeacherLoop.tsx:701 "Mastered this month" → "Closed this month" / "נסגר החודש"; Classes.tsx:500 "רמת דרישה" → "קפדנות" | §8 lists only the assign labels | List both in §8 |
| Header and §8 dependency: PM v3 | "PM v3 is in progress; v2 is the committed reference" | Re-base on e1253a59 |

A phase-0/1 build from TV would show an Ear hint that PM v3 forbids, so the two specs cannot both be met.

### R5. The phase-0 disclosure omits the per-area levels that `course_levels.a` already serves (phase 0, privacy disclosure)

**Evidence.**
- §4.3 `my_classes` passes `course_levels` "as stored". Under PM v2 and v3 that includes `.a: {axis: AreaRec}`, every area's level, bar and placement (§8: "`.a` is also available"). It is served at gate 0, whatever `shareStats` says.
- The phase-0 text says "course levels". "Your level in each area" appears only in the "+ 2" line.
- The owner's R1 decision requires that the student is told **exactly** what the teacher sees. `tv-disclosure-exact` compares RPC **keys**, so it passes while the content is wider than the text.
- The same gap: §10's amended TC principle and Q4 still say "within the student's privacy settings", with no mention of the owner's XP / streak / league exception.

**Fix.** Pick one:
- `my_classes` (and `teacher_student`) strip `.a` until the synced `teacherSeesSeen` ≥ 2;
- or the phase-0 text says "your course levels and your level in each area".

Also word §10 and Q4 with the exception. Extend `tv-disclosure-exact` to nested keys (`course_levels.*.a`).

---

## Minor notes

1. **Legacy units lose to their own earlier push** (round 7 minor 3, not fully fixed).
   - Old-client units are "non-live, stamp 0", so two old pushes of the same day tie. The md5 tie-break then keeps an **arbitrary** one, not the latest.
   - Live `snapshot_put` overwrites (`do update set data = excluded.data`), so today the latest wins. An old-client-only student would show a random stale status for the day.
   - Fix: among legacy units the larger `srvAt` wins, still below every `v: 2` unit.
2. **`board_days` has no `path` column.**
   - §4.3 defines `(user_id, day, min jsonb, practised boolean, freeze_at)`, but §4.4 says the row also holds the `path` flag.
   - Add the column, or say that `path` lives inside `min`.
3. **The `freeze_at` join hook** sets "the new class's week end + 1 day" on every row ≥ the join day. A row for today + 1 that falls in the next week freezes at the end of this week + 1 day.
   - Fix: use "the end, + 1 day, of the new class's week **containing that day**".
4. **The baseline edge cases** (round 7 R3):
   - `tv-new-devid-no-double`'s "equal the ledger's day total" holds only if the old id had pushed everything up to `base`. State that in the fixture.
   - State that the creation day's minutes the old id never pushed (before `base`) are dropped too, not only earlier days.
   - Say that catch-up skips days before the creation day even when the copied `ackSeq` shows them unsynced.
5. **Client-only streak sources are wider than `g:`.** `stats.days` also gets:
   - "five answers in" on an unfinished lesson (App.tsx:4283);
   - a solved progression puzzle with points > 0 (App.tsx:4759);
   - finished practice-session records (`withSessionRecord`).
   
   Under 5 measured minutes none of these is a server streak day. List them beside the `g:` gap and add them to `tv-server-streak-matches-client`, or state them as accepted.
6. **SPEC-BADGES readers.** The `practiceDays` change (R2) moves P01, P02, F20 and F21 (SPEC-BADGES §2.4 uses `practiceDays`). Add SPEC-BADGES to §8 as an affected reader.
7. **Stale text** (round 7 minor 12, not fully fixed):
   - §7 phase 4 still says `tv-ins-i4-power` "fails below 50 % … SD 4 ♩; reports SD 2 / 4 / 6 / 10". §3.3 says 45 % and coverage, order and spacing rows.
   - §0.2 R2 renames "`tv-course-levels-v2-arearec` → `tv-course-levels-v2-arearec`" (the same name twice).
   - §4.3 phase 1's `teacher_student` key is still `ranks` (PM retires "Rank"); name it `levels`.
   - §1.2 D7 says "Replace with ranks and detail".
8. **§0.4 and §3.3** say "0.0 % … in every null tried (A–O, M–M5)". After R1 that is true only under the author's position definition.
9. **SPEC-SKILL-MAP v7** is still untracked on HEAD. §8 amends a file that is not in git.

---

## I4: independent re-simulation (round 8)

N = 1 000 students per row, 12-week term, the same cell with the same sign in 3 consecutive weeks. The rules follow §3.3:
- the spread guard; the tempo-overlap rule (q10–q90 ≥ 6 ♩), with no trimming;
- ≥ 12 takes on ≥ 3 days, and ≥ 3 comparison (key, day) means;
- Holm at α = 0.05, |d| ≥ 15 ms;
- the position guard as stated.

The generator has 3 keys × 3 bands, 4–6 days a week, 12–20 takes per cell on 3–4 days, take SD 15, day SD 10 and in-cell tempo SD 4 ♩, all keys of a band at one tempo centre. Each day is one session: bands slow to fast, keys in that day's order.

**Power (+40 ms on one fast-band key):**

| Row | No guard | Spec position | Author position |
|---|---|---|---|
| Rotated order | 57.0 % | 50.9 % | 53.9 % |
| Rotated, keys skipped (p = 0.7) | 18.6 % | 12.6 % | 16.0 % |

**Nulls:** see R1. Full lines: `r8rev_played.txt`, `r8rev_slot.txt`, `r8rev_noguard.txt`.

**Candidate fix (balance guard, `BAL=1`, spec position plus "last- or first-played on at most half of the cell's days"):**

| Row | Term |
|---|---|
| Q0, Q1–Q3b, Q4b, Q5b, Q6, Q7 | 0.00 % each |
| Q4 mostly fixed, last +40 | 0.20 % |
| Q5 one key always last, last +30 | 0.30 % |
| **Power +40 ms, rotated** | **23.4 %** (from 50.9 %) |
| Power +40 ms, rotated, p = 0.7 | 5.3 % |

The balance guard meets the gate, but it halves power. Under a balanced rule, the honest headline is about one student in four, and only with a rotated order. A position covariate may cost less power; it is untested here.

**Reading.**
- The tempo rules from rounds 6–7 still hold.
- With the spec's own definition, the new guard does not remove the session-order confound.
- The power headline is conditional on a rotated order that the planner does not produce.

Script: scratchpad `r8rev_i4.py`. Run it as `python -I r8rev_i4.py 1000 [prefixes…]`, with the environment variables `POSDEF=played|slot`, `GUARD=0|1` and `BAL=0|1`.
