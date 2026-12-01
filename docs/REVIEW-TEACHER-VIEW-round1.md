# Review: SPEC-TEACHER-VIEW v1, round 1 (independent)

**Date.** 2026-11-29. **Branch.** `redesign-v2`, working tree at HEAD 798fddaf. The spec is uncommitted.
**Method.**
- Read the spec in full.
- Read the background specs: TEACHER-CLASS v2 (§3, §4.1, §4.2, §4.7, §5), the CN decisions, SKILL-MAP v7 (§2, §4.5, §4.8, §5.1, §5.3), DA (§9, §10.5, §11.2), DF v12.4 (§5.3, §8, §9) and HOLISTIC-2 v20 (header, H9–H21).
- Checked every cited file:line in the code and migrations.
- Read the live function bodies (`pg_proc.prosrc`), the RLS state and the data through `db-query.py`, read-only. User ids were anonymised with `dense_rank()`, and no tokens were printed.

**Verdict: NOT CLEAN.** The audit is strong, and most citations are exact. But four problems block the build:
- the phase-0 minutes fix (D4) makes the live numbers worse;
- the 0 / 0 / 0 / 65 diagnosis misses the two real causes (the join date and the fresh-start cutoff);
- the backfill upload overwrites data across devices;
- phase 0 cannot ship on its own as written.

There are 15 S issues below, then minor notes, then Q1–Q10.

---

## 1. Data-bug diagnoses: confirmed or refuted

| # | Claim | Verdict | Evidence |
|---|---|---|---|
| D1 | Only today's snapshot is pushed | **Confirmed** | storage/snapshots.ts:108 `pushSnapshot(days[today])`. The back-fill at :93 stays local |
| D2 | The sync started 11-24, which explains 0/0/0/65 | **Partly.** The sum is right, but the cause is incomplete (S2) | Live: the earliest `updated_at` is 2026-11-24 20:37 UTC. The student's rows for the week of 11-23 sum to 5.2 + 4.7 + 54.9 + 0.3 = 65.1. However, the student joined KRCQZX on **2026-11-26 16:41 UTC** (`toneturn_class_members.joined_at`), and `PROGRESS_CUTOFF = 2026-11-24T18:45Z` (freshStart.ts:13) wiped all progress before then. The server has one lesson result for this student before 11-24 (on 11-19) and none in the weeks of 11-02 and 11-09. So the empty weeks are "before joining" and "before the fresh start". "It is not lack of practice" cannot be shown from any data |
| D3 | `withResultMinutes` runs for today only | **Confirmed** (storage/snapshots.ts:104). **But the proposed fix does nothing for the past** (S1) | Server `duration_ms` for technique is about 3 s per row until 0.147.0, which shipped 2026-11-29 10:35 (commit f8ea1770). Live, week of 11-23: 0.8 min of results durations, against 65.1 snapshot minutes |
| D4 | `week_measure` = floor(total / 3) | **Confirmed** (live body = 20261219:10–19; the board reads 59 = floor(177/3)). **The fix is refuted** (S1) | — |
| D5 | UTC week, tz days | **Confirmed** (20261216:390 `wk` UTC; :415 days in `pr.tz`; `week_measure` casts `p_week::timestamptz` in the UTC session). **The example is wrong** (S13) | — |
| D6 | Class-map minutes are submission minutes | **Confirmed** (live `class_detail` sums `s.minutes`; label TeacherLoop.tsx:49/:60) | — |
| D7 | Skills are Ear-only | **Confirmed** (live `my_classes` reads `items[].skill`). It is redefined at 20261219:87, not only 20261216:351 | — |
| D8 | Absent renders as 0 | **Confirmed** (TeacherProgress.tsx:34, :107–108; burnup.ts:97) | — |
| D9 | False "few days" | **Confirmed** (burnup.ts:89–104). **The fix is not available in phase 0** (S6) | — |
| V1–V11 | | **All confirmed** at the cited lines: Classes.tsx:258–277, :377; TeacherProgress.tsx:81; TeacherLoop.tsx:418, :508, :531–536; strings.ts:892 / :1826; SinceLesson.tsx:16; ClassCharts.tsx:75 | V8 is worse than stated. The teacher also gets the whole `ProgressOverTime` of the student (ClassCharts.tsx:99, `readOnly`), level included |

---

## 2. S issues

### S1. The D4 / §4.2 minutes fix makes the board worse, and §4.3 does not implement §4.2
- **What happens.** §4.3 sets 'minutes' = `coalesce(sum(duration_ms)/60000, floor(sum(total)/3))`.
  - On live data the student's board would fall from 59 to **0.8 min** for the week.
  - Every technique row before 0.147.0 carries about 3 s (live rows: 2997, 3996, 3010 ms, …).
  - `toneturn_lesson_results` is insert-only (the only policies are own read and own insert), so past rows can never be corrected.
- **Two rules disagree.**
  - §4.2 says the minutes are "the larger of snapshot and results".
  - §4.3's SQL reads results only.
- **Wider effect.** `toneturn_week_measure` also feeds **friend quests** and **class goals** (the 20261219:8 comment: "friend quest, class board"). A semantics change there moves goal progress and quest progress. The spec does not mention either.
- **Fix.**
  - Add one SQL helper, `toneturn_minutes_by_day(p_user, p_from, p_to)`. Per local day and kind, it takes `greatest(snapshot.minutes[kind], sum(duration_ms)/60000)`, excludes `log:` and XP-only rows, and caps each row (for example ≤ 3 h).
  - The board, `my_classes` (`minutes_7`) and `toneturn_teacher_student` all read it.
  - Drop items ÷ 3 for minutes.
  - State the effect on class goals and friend quests (or keep a frozen copy of the old function for quests).
  - Test it on a fixture with pre-0.147 rows.

### S2. D1 / D2: restate the cause; the 90-day push is floored by the spec's own rules
- **The real causes of 0 / 0 / 0 / 65:**
  1. the join date, 11-26;
  2. the fresh-start cutoff, 11-24 18:45Z.
- **The push could not show the history anyway.** Under §4.1 / §4.3 (a join-date floor; `share_history` off by default), the teacher would never see the back-filled weeks.
- **The push would upload old-path data.** The device store `toneturn-snapshots` is **not** in `PROGRESS_DBS` (freshStart.ts:37), so pre-cutoff snapshots from the old path survive on devices. A 90-day push would upload them.
- **Fix.**
  - Rewrite D2: the cells are "before joining" or "before the fresh start". The display fix for that pattern is **D8 (no cell before the join date)**.
  - Keep D1 only for cross-device and late corrections.
  - Set the push window to `max(PROGRESS_CUTOFF day, today − 90)`.
  - Add a test: `tv-snap-history-cutoff`.

### S3. `put_many` and the "re-push yesterday" step overwrite other devices' data
- **The current merge rule.** `toneturn_snapshot_put` is last-writer-wins: `do update set data = excluded.data` (20261208:26, the same in the live body). There is **no** max-per-kind merge.
- **How data is lost:**
  - A phone with a thin local store, pushing 90 days or yesterday, replaces the desktop's richer rows.
  - `withResultMinutes` *fabricates* carry-forward rows for days the device never saw, with status, tempo and keys copied from the previous day (resultMinutes.ts:79–85). Those rows would be pushed as if they were real.
  - The new fields come from **device-only** stores: `DiagTrace` stays on the device (DF §8), the profile lives in IndexedDB, and fingering flags are local. So `played.diag`, `fg`, `findings` and `sessions` from device A are lost when device B pushes.
- **Fix.** Merge on the server in both put functions:
  - minutes: max per kind;
  - `practised`: OR;
  - `played`: union by item id, with max per numeric field;
  - `diag` / `fg`: max per key.

  Also:
  - Or carry device-scoped sub-objects, as DA §11.2 does (max per device, sum on read).
  - Never push carry-forward rows (mark them `carried` and skip them).
  - Derive `played` from the synced `ItemState.history` (drill-item sync), so any device rebuilds the same day.
  - Add a test: two devices, either push order, the same server row.

### S4. The `played` size budget is measured in the wrong unit, and failures are silent
- **The limit is on jsonb, not on text.** The 16 KB check is `pg_column_size(data)` on jsonb (20261208:9). Live rows are about **1.5 ×** their JSON text: 1484 B against 1007 chars, and 712 B against 469.
- **The result.** An 8 KB-text `played` is about 12 KB in the column. With `sessions`, `findings`, `axes` and `cover`, the row reaches or passes 16 KB.
- **The failure is silent.** `pushSnapshot` swallows the error (cloud/snapshots.ts:43–45), so an oversize day never syncs and no one sees it.
- **Not 32 KB.** The 32 KB guard is for drill items (20261211:10), not snapshots.
- **Fix.**
  - Budget the **whole** snapshot at ≤ 10 KB of JSON text on the client.
  - Trim `played` by fewest takes until the snapshot fits.
  - Drop `fam` / `key` / `lvl`, which can be derived from `id`.
  - Make the test assert ≤ 10 KB text on a worst-case fixture (40 items with diag, fg and hands).
  - Count oversize events locally.

### S5. `toneturn_snapshot_put_many` lacks gating and abuse limits
- **What the spec gives.** Only "auth.uid() only" and "the same checks".
- **What is missing:**
  - revoke from public / anon, and grant to authenticated;
  - `search_path = ''`;
  - a day floor (see S2), with the 120-day limit made consistent with the 90-day push;
  - a total payload cap per call (for example 512 KB);
  - a server-side limit on history pushes (for example one per user per day; normal days use `put`);
  - per-day accepted / rejected counts in the return value.
- **Minutes can be inflated.** `lesson_results` accepts any row the student inserts, `duration_ms` included. Once minutes come from `duration_ms`, cap each row and each day in the aggregate (S1).

### S6. Phase 0 cannot ship on its own as listed
- **D9** needs the student's result days. The teacher cannot read them before phase 1's `toneturn_teacher_student`. Phase 0 must add `days_14` (local days, excluding XP-only and `log:` rows; see S10) to `my_classes`, or move D9 to phase 1.
- **D8** needs a join date, and no teacher RPC returns one. `class_detail` students have no `joined_at`.
  - `teacher_students.created_at` is **not** the join date. Live, it is 21:04 against the real join at 16:41, because the 1a migration's back-fill set it (20261216:73–76).
  - The spec's `joined_at` (§4.3) is not a column of `teacher_students`.
  - Use `min(class_members.joined_at)` over the teacher's current classes.
- **V1 breaks V7's tag.**
  - Dropping `week_xp` turns `behind = !s.weekXp && !m` (TeacherLoop.tsx:531) true for every student without submissions.
  - Old cached clients render `Number(undefined)` = **NaN** (cloud/classes.ts:104).
  - Phase 0 must remove `ClassHeatmap` and the behind tag (V6 / V7), and keep the dropped fields as `null` for one release.
- **The streak is left in.** §4.3's drop list for `my_classes` leaves out `streak`, which V1 and the phase-0 text drop.
- **A privacy gap is live today.** `toneturn_class_snapshots` has no join floor (20261208:31–40, the same live): the teacher already reads pre-join days. Move the join floor and `tv-join-floor` into phase 0.

### S7. The parity rule contradicts "only measured practice counts"
- **The spec's premise is wrong.** §4.2 excludes `log:` rows "as the student's own Progress already computes". It does not:
  - `resultArea` maps `log:` to `'other'` (resultMinutes.ts:19);
  - `makeLogResult` sets `durationMs` to the typed minutes (practiceLog.ts:~33–40).
- **The effect.** The student's Progress counts self-reported minutes as measured. `tv-minutes-parity` would either fail or lock the violation in.
- **Fix.** In phase 0, `resultArea` returns null (or `'self'`) for `log:`. Define parity on measured minutes, and show self-reported minutes apart on both sides.

### S8. Disclosure text (V8): accuracy per phase and a single source
- **The phase-0 text claims data that does not exist yet.** The proposed text (§4.1) lists "exercises, keys, tempo, clean takes, common slips", which arrive in phase 2. Shipped in phase 0 it overstates.
- **It also omits what the teacher sees today:**
  - minutes by kind;
  - area tempo;
  - stuck items;
  - keys;
  - channel mix;
  - the improvisation map;
  - level;
  - in groups with the board on, peers see the student's minutes, clean count and days.
- **Fix.**
  - Keep one `TEACHER_SEES` list in code. The disclosure strings render from it.
  - `tv-disclosure-exact` checks the list against the fields each teacher RPC returns.
  - Make `teacherDisclosureSeen` a per-account synced flag. If it is device-local, a second device would push `played` first.

### S9. The parent path would leak the new fields
- **The client already expects it.** `DigestCharts` and F6 read full snapshot JSON through `toneturn_digest_snapshots` (cloud/snapshots.ts:81–87).
- **The function does not exist on the server yet.** `pg_proc` has none, so the parent charts are empty today.
- **The risk.** Once it is built, an unauthenticated link holder would receive `played`, `diag`, `fg` and `findings`.
- **Fix.** Add a §4.3 rule: every reader that is not the teacher (the digest, the class median) uses a server-side **projection whitelist**. Add a test for it.

### S10. Insight rules: false alarms and wrong attribution

| Rule | Problem | Fix |
|---|---|---|
| I4 | 12 keys × 3–4 bands, each tested at z ≥ 2. Under pure noise, about 1 − 0.954^36 ≈ 80 % of students get at least one false flag | A Holm or Bonferroni correction across cells, or recurrence in ≥ 2 weeks plus shrinkage toward the student's mean |
| I10, F2 | In key sessions the coach sets tempo, hands and rubato (rubato-then-tempo; the key-session ladder). "Straight through only" would grade the coach's plan, not the student. Rubato takes have no ♩, so `slow` is undefined for them. "Best ♩" is ambiguous (that day's best or all-time) | Count only self-directed takes (add `src: 'coach' \| 'free'` to `played`). Count rubato takes as slow. Define `best` |
| I2, status Climbing | Uses the warm best clean ♩ in a session. The key session raises tempo after every clean take, so a rise of 5 % (status) or 8 % (I2) is nearly automatic. This is the warm-peak bias noted in the holistic audit. The two thresholds also differ | Use the first clean take of the day, or the median of day-bests. Use one threshold |
| I7 | Needs `s(a)`, which exists only after DA §9. Phase 3 still lists I7 | Phase 3 builds a kind-only variant (≥ 3 days, one kind ≥ 70 %). The axis variant moves to phase 4 |
| I13 | `mix` must count only novel takes (SKILL-MAP D14, §5.3 R2) | Count "≥ 20 novel channel takes"; derivable takes never count |
| I11 / Quiet, D9 | "Measured session" is undefined. XP-only rows count as practice days on the board by design (20261219:3–4) | Define it: a non-XP-only, non-`log:` result, or a snapshot with `practised` |
| I12 | "≤ 2 days" here, but the flag in §3.1 says "Due tomorrow". Path, topic and piece assignments have no item in `played` | Use one window. Define "started" for each assignment kind |
| I6 | "RL is open" is not in `played` | Add an `open` level list, or read assignments only |
| Priority | "I2 always shows if no other slot is used" contradicts "a page is never all problems" when 3 problem insights exist | Reserve slot 3 for I2 when I2 qualifies |

### S11. Consistency with SKILL-MAP v7
- **Definitions.** G3 puts the axis definitions "in a tap tooltip". SKILL-MAP D12 says the translated definition is **always visible next to the name**.
- **Time's vocabulary.** Z1's "Time: Current form Solid" uses the Ear band word. Time's current form is a T-level: "Steady time in every take: T3" (SKILL-MAP §5.1).
- **A name collision.** SKILL-MAP §5.3 R2 defines a **`played` channel**, and this spec adds a snapshot field also called `played`.
- **Fix.** Show the definitions in a list under the radar. Use the §5.1 wording for Time. Rename the snapshot field (for example `items`).

### S12. "Sessions" are undefined, so Z2 is not computable as written
- **Result rows are not sessions.** Live: one technique session id has 5 result rows from 09:43 to 15:13 UTC.
- **Kinds are missing.** `resultArea` yields only technique / repertoire / ear / other. Z2's Improvisation and Games kinds cannot be derived.
- **Fix.**
  - Define a session: rows grouped by `session_id`, split at gaps > 45 min.
  - Take the part of day from the session's first row, in the student's tz.
  - Add a lesson-id → kind table, with its own test.

### S13. Day and week basis is inconsistent
- **D5's example is wrong.** For Israel (UTC+2), the wrong-week case is **Monday 00:00–02:00 local**, not Sunday evening. Sunday evening is the US case.
- **`stuckItems` uses UTC days.** It takes `h.at.slice(0, 10)` (snapshot.ts:161), while I1 talks about local session days.
- **The board has two week bases.** A group board with one class goal but per-student tz weeks mixes windows: `goal.progress` sums over different weeks, while `wk` / `ends_at` is one value.
- **Fix.**
  - Board and goal: the class's week is in the teacher's tz; each student's days are local within it.
  - Teacher pages: the student's local week.
  - Move `stuckItems` to local days, with a test.

### S14. The one-screen claim for Z1 is not met
- **What Z1 holds at 390 × 844:**
  - the sentence;
  - up to 3 insight cards;
  - every active assignment, each with a burn-up and a 12-key strip;
  - What moved;
  - Balance;
  - the last note;
  - the action.

  That does not fit on one screen.
- **Fix.** Set caps and an order:
  - 2 insights;
  - 2 assignments, then "+n more" opens Detail grouped by assignment;
  - What moved and Balance as one line each.

  Add `tv-one-screen-390` per zoom level, with a worst-case fixture.

### S15. Server gating details for `toneturn_teacher_student`
- **What is right.** The gate is correct in principle: `teacher_students` status ≠ 'left'. 'left' is set only when no membership remains (20261216:47–58), and it is reset to 'active' on re-join.
- **What is missing:**
  - The floor must also apply to **`sessions`**, not only to `snapshots`.
  - "Earliest join" must be **current** membership. Leave and re-join resets the floor, which is what Q6 implies.
  - `share_history` on `toneturn_profiles` is global. A student with two teachers cannot share with only one, so make it per enrolment: a column on `teacher_students`, set by the student through an RPC.
  - The function must return no `note`, `xp`, `items` or `missed`. The test must list the returned keys.
- **"No RLS changes" rests on a false claim.** "Every table involved has RLS with no grants" is false: `lesson_results` and `profiles` have grants and own-row policies (live). The conclusion still holds, because the new functions are security definer, but correct the sentence.

---

## 3. Minor notes
1. Hebrew copy uses masculine singular for the student: תרגל, מתקדם, תקוע, דילג, ניגן, ממהר, התחיל. Use neutral forms, for example "בעלייה", "עצירה ב־{item}", "עוד לא נפתח".
2. Q2 consistency: `my_classes.last_active` and the submissions' `created_at` expose clock times. Show day + part of day.
3. Q6: `class_detail` still lists the submissions of students who left (there is no membership filter).
4. G5 reuses `ib-strip`, which is `aria-hidden="true"` (TeacherLoop.tsx:446). Add a text alternative.
5. `PracticeCalendar` takes `Record<string, number>` only. It needs no-data and before-join states. The "no data" tooltip needs a tap or legend equivalent on touch screens.
6. The Z1 sentence can produce "0 of 4 assignments passed". Give the zero variant ("4 assignments open").
7. Status naming: the id `Steady` shows as "Practising". I1 says "Stalled" where the status says "Stuck". Pick one term.
8. §3.1 says "a struggling student is never pushed below a thriving one", but rule 1 (a submission) does exactly that, and Q9 confirms it. Reword the sentence. Also place Paused rows in the order (last).
9. §4.4 `sessions` duplicates what results give once durations are real (post-0.147). Mark it temporary.
10. The evaluation counters are local to the teacher's device, so F10 works only because the owner is the teacher. Say so.
11. Phase 0 tests are missing for: two-device merge, the size guard, the fresh-start floor, the join floor, the effect of the tz week on goals and quests, old-client compatibility, the behind tag's removal, and the returned keys of the teacher RPCs.
12. Citations checked and exact:
    - Classes.tsx:222, :258–277, :377;
    - TeacherLoop.tsx:113, :389, :446, :508, :531;
    - teacher.ts:164, :199;
    - ClassCharts.tsx:23, :75;
    - TeacherProgress.tsx:34, :81, :149, :181, :216;
    - OverTimeCharts.tsx:166, :204, :258, :288, :350;
    - ProgressOverTime.tsx:68, :116;
    - keyIndex.ts:26, :28, :106, :139, :148;
    - model.ts:342, :429, :439, :461, :498;
    - strings.ts:892, :1826;
    - SinceLesson.tsx:16.

    One citation needs a second reference: D7 should also cite 20261219:87, where `my_classes` was redefined.
13. The research numbers (C3 +32 %, B5) are flagged as abstract-level. Fine for a spec, but keep them out of user-facing copy.

---

## 4. Owner questions: my view

| # | View |
|---|---|
| Q1 | **Yes**, but only after S3 (merge), S4 (size) and S11 (rename), and with `played` derived from the synced item history |
| Q2 | **Part of day.** Apply it to `last_active` and the submission times too (minor 2) |
| Q3 | **Agree.** It needs S7's fix first, or "never in measured totals" is already false on the student side |
| Q4 | **Yes, all, streak included**, plus the behind tag and the red→green heatmap, in the same release (S6) |
| Q5 | **Default off, agree.** Use the current-membership join date. Make the switch **per teacher** (on the enrolment), not global on the profile (S15). Note that this hides the owner's own 11-24 to 11-26 data |
| Q6 | **Agree.** Also filter the submissions of students who left out of `class_detail` |
| Q7 | **Agree:** wait for the consent spec |
| Q8 | **Agree:** full threshold only. It needs S10's corrections (I4 multiple testing, warm-peak) to be honest |
| Q9 | **Agree with the order.** Fix the §3.1 sentence. Consider putting "Stuck ≥ 2 weeks" above "due tomorrow" |
| Q10 | **Agree:** the same app, responsive |

---

## 5. What a round-2 version needs (summary)
1. S1: one server minutes helper (snapshot ∨ results), its effect on goals and quests, and items ÷ 3 dropped.
2. S2 / S6: D2 rewritten; phase 0 = join floor + D8 + `days_14` / `minutes_7` + V1 / V6 / V7 together + the S7 fix + per-phase disclosure (S8).
3. S3 / S4 / S5: server-side merge, a client size budget in jsonb terms, and gating and limits for `put_many`.
4. S9 / S15: a projection whitelist for non-teacher readers; the floor on sessions; per-enrolment sharing.
5. S10–S14: corrected insight rules, SKILL-MAP alignment, defined sessions, the day/week basis, and Z1 caps.
