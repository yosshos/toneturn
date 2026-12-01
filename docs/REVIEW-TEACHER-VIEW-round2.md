# Review: SPEC-TEACHER-VIEW v2, round 2 (independent)

**Date.** 2026-11-29. **Branch.** `redesign-v2`, working tree at HEAD 798fddaf (0.149.1). The spec is uncommitted.
**Method.**
- Read v2 in full, and round 1 (S1–S15, minor 1–13).
- Checked the cited code: storage/snapshots.ts, engine/resultMinutes.ts, cloud/snapshots.ts, cloud/classes.ts, storage/freshStart.ts, storage/practice.ts, storage/progress.ts, storage/drillMerge.ts, engine/drills/ladder.ts, engine/drills/types.ts, engine/snapshot.ts, ui/App.tsx, ui/TeacherLoop.tsx, ui/Classes.tsx, ui/TeacherProgress.tsx. Also SPEC-SKILL-MAP §5.1 / §5.3, SPEC-DAILY-ALLOCATION §11.2 and SPEC-TEACHER-CLASS.he §4.7.
- Live DB, read-only, through `db-query.py`: the constraints, the function bodies (`prosrc`), `proconfig`, ACLs, RLS, grants, and aggregates only. No ids or tokens were printed.
- Measured the jsonb size of v2-shaped rows on the server with `pg_column_size(jsonb_build_object(...))`. No table was written.
- Simulated I4 under the null (Python, 3 000–4 000 students per cell).

**Verdict: NOT CLEAN.** v2 answers most of round 1 well. Both flagged deviations are right. Most citations are exact.

But the core of phase 0 still has correctness gaps, and they would put wrong numbers in front of the teacher:
- the minutes helper double counts across devices and across kinds;
- the size budget fails for the v2 row shape;
- the merge is unspecified for most fields;
- part of `itemDay` cannot be derived the way the spec says;
- the board's week basis conflicts with the per-day helper;
- phase 0 still leaves pre-join data open in three readers.

There are 11 S issues below.

---

## 0. Round-1 items: status

| # | Status | Remaining gap |
|---|---|---|
| S1 | **Partly resolved** | The helper exists and items ÷ 3 is gone. But: device minutes double count (S1 below); the kind taxonomies differ (S2); the pre-fix instant is wrong (S3); and the consumer list misses the class median, the parent digest and `class_detail.minutes` (minor 3) |
| S2 | Resolved | The fresh-start addition takes effect only at the next epoch (§2 below) |
| S3 | **Partly resolved** | The top-level fields have no merge rule. The `dev` replace is not order-free within one device (S5). `itemDay.c` cannot be derived (S6) |
| S4 | **Not resolved** | The 1.5× ratio does not hold for the v2 shape, and the merged row can overflow while each push fits (S4) |
| S5 | **Partly resolved** | `put` bypasses the bulk limits. The once-a-day limit blocks a second device. There is no cap on devices (S10) |
| S6 | **Mostly resolved** | `my_classes` / board pre-join leaks (S9) |
| S7 | Resolved | — |
| S8 | Resolved | The moment when "seen" is set is undefined (minor 6) |
| S9 | Resolved for `digest_snapshots` | The live anon `toneturn_digest` still shows XP and every teacher's comments, and the link never expires (S9) |
| S10 | **Partly resolved** | I4 names the wrong cause, and Holm does not hold within a week (S11). I13's share is undefined, and I10 has no fallback (minor 8) |
| S11 | Resolved | Where the radar and its definitions sit in Z3 (minor 9) |
| S12 | **Deviation accepted** (correct) | Results-only sessions miss games and most improvisation (S7) |
| S13 | **Partly resolved** | The board window conflicts with the helper. The quest "unchanged rule" is false. `week_measure` has no zone argument (S8) |
| S14 | Resolved | Fixture text scale; the Z2 day list cap (minor 10) |
| S15 | Resolved | The submissions floor after a re-join (minor 7) |
| Minor 1 | Mostly | "חדש בכיתה" is masculine (minor 1) |
| Minor 2–11, 13 | Resolved | — |
| Minor 12 | One wrong citation | `PROGRESS_DBS` is freshStart.ts:**32**, not :37 (spec :472; round 1 had the same slip) |

## 1. The two flagged deviations

**Sessions by time gap: right.**
- Live, `toneturn_lesson_results_user_id_session_id_key UNIQUE (user_id, session_id)` holds.
- The maximum count per (user, session_id) is 1.
- `tech-${Date.now()}` (ui/App.tsx:2268) mints one id per result.

So round 1's premise was wrong, and the ≤ 45-minute gap on one local day, per kind, is the right definition.

**One gap.** Games write no result row: `recordGameRun` books ledger time through `bookGameRun` (storage/progress.ts:1150–1166) and records no completion. Most improvisation writes only the XP row `improv-vocab` (App.tsx:2102). So a results-only session list cannot show those days. See S7.

**"Behind" → "Quiet for N days": right.**
- It is a fact, not a judgement (V7).
- It drops XP.
- It follows Q9.

Two conditions:
- **Count from practice days, not result sessions (S7).** Otherwise a week of games or improvisation reads "Quiet".
- **Use one wording family.** Z1's "No measured practice since {day}" and the status "Quiet for N days" describe the same state. "שקט N ימים" reads oddly in Hebrew. "N ימים בלי אימון" is neutral and clearer.

---

## 2. Fresh start (question 2)

`PROGRESS_DBS` is used only inside `freshStartIfNeeded` (freshStart.ts:109), and only when `seen !== PROGRESS_EPOCH` (:93).

**Effect now: none.** Every device that already ran the 11-24 epoch keeps its pre-cutoff snapshot days. The student's own charts (ProgressOverTime, PlaceCharts, PlaceSpark and CoachTilt all call `loadSnapshots`) keep showing them. The push floor stops them from uploading, and that is the only protection today.

**At the next epoch:**
- the snapshot store is deleted;
- `backfilled` resets;
- the back-fill rebuilds from the (also wiped) items and ledger;
- CoachTilt's inputs reset.

This is consistent with the intent: snapshots are progress. Two things to note:
- **The device id.** If the DA device id is kept in this store, it regenerates. That is harmless: the old `dev` entry keeps its real minutes.
- **The streak stays.** `keepStreak` keeps the practice days (:77–81), so the streak survives while the minutes history goes. That matches the 11-24 behaviour.

**Fix (minor 2).** Add a one-time local prune of days before the cutoff day in `recordSnapshotNow`. It needs no epoch bump, so the student's own charts match `currentResults`.

---

## 3. S issues

### S1. Device minutes double count: `dev[me].min` must be the device ledger, before the results floor
- **Spec.** "measured minutes = max(the device-measured snapshot minutes summed over devices; …)" (spec :387). Readers sum `dev.*.min` (spec :489).
- **Code.** Today's stored snapshot already has the cross-device results floor laid over it: `withResultMinutes` at storage/snapshots.ts:104, fed from `snapshotInputs.ts:34`.
- **What goes wrong.** Say the desktop measures 30 min. The results sync, and the phone opens the app. The phone's day snapshot then holds 30 min. If `dev.phone.min` is filled from that snapshot, the sum is 60. That is exactly the D3 case that 0.147 was built for.
- **Fix.**
  - State that `dev[devId].min` is `minutesOf(ledgerDays[day])` from this device's own ledger only, never after `withResultMinutes`.
  - The top-level `minutes` may keep the floor (old readers).
  - Add `tv-snap-dev-ledger-only`: device A measures 30, device B only opens the app with A's results synced; the server helper returns 30, not 60.

### S2. The two kind taxonomies differ, so per-kind max counts the same time twice; phase 0 needs the kind table, server-side
- **The snapshot side** uses `minuteArea`: technique, improv, repertoire, ear, games, other (engine/snapshot.ts:191–199).
- **The results side** uses `resultArea`: technique, repertoire, ear, other (resultMinutes.ts:15–23). Every unknown id falls to `'ear'`, including `improv-*` (rotationSheet.ts:289), `improv-vocab`, `unit-mastered`, `chart-comp` and `my-song-*`.
- **What goes wrong.** Per kind, max(snapshot improv 30, results improv 0) + max(snapshot ear 0, results "ear" 30) gives **60** for a 30-minute session.
- **When the fix lands.** `resultKind.ts` is listed in phase **1** (spec :586). But the phase-0 helper and `tv-minutes-parity` already need it.
- **The server side is unspecified.** The spec does not say how the SQL helper learns the kinds.
- **Fix.**
  - Move `engine/resultKind.ts` into phase 0, with the six `minuteArea` kinds.
  - Mirror it as `toneturn_result_kind(p_session text, p_lesson text) returns text` (immutable, internal).
  - Add `tv-kind-parity-sql` over every id the catalogue produces.
  - Until then, take the max on the **day total** rather than per kind, and split by the snapshot's shares.

### S3. The pre-fix rule uses the wrong instant and ignores stale clients; < 5 s rows are undefined
- **The instant is two hours late.** Spec :382 uses `2026-11-29T10:35:00Z`. Commit f8ea1770 is dated `2026-11-29 10:35:15 +0200`, which is **08:35 UTC**. The deploy may be later still.
- **Stale clients.** `completed_at` is set by the client, and a cached PWA keeps sending 3 s technique rows after the deploy. The table records no app version.
- **A gap in the table.** The row-duration table has no case for a non-technique row under 5 s.
- **Live.** No technique row exists after 11-28 07:00. So any instant works today, but the rule will be wrong for future stale clients.
- **Fix.**
  - Make the rule independent of the date: a technique-kind row with `duration_ms` < 60 000 counts as unknown. A real technique session under one minute adds nothing anyway.
  - Or add `app_version` to results from now on.
  - Add the case "< 5 s → unknown".

### S4. The size budget is wrong for the v2 shape, and the merged row can overflow while every push fits
**The ratio (live measurement).**

| Row | JSON text | jsonb (`pg_column_size`) | Ratio |
|---|---|---|---|
| Today's rows | 516 chars | 778 B | **1.50** |
| v2, `itemDay` × 40 only | 5 050 chars | 8 308 B | 1.65 |
| v2, `itemDay` × 40 + 3 `dev` (diag × 10, fg, free × 10) | 7 323 chars | 12 532 B | 1.71 |
| v2, the same with `itemDay` × 60 | **9 543 chars** | **16 372 B** | 1.72 |

The constraint is `CHECK (pg_column_size(data) <= 16384)` (live). It runs on the uncompressed datum, before TOAST.

**So 10 KB of text, the spec's budget (:495), is about 17.2 KB of jsonb: rejected.**

**Merging makes it worse.**
- The server row is the union of every device's `dev` entry and the union of `itemDay`.
- Each device budgets only what it pushes, so the merged row can pass 16 KB while each push fits.
- Spec :432 then "raises".
- After that, every later push from any device fails, and client trimming cannot help, because the client never sees the other devices' entries.

**Fix.**
- Budget at **≤ 8 KB of text per push** (8 KB × 1.75 ≈ 14 KB).
- In the server merge, trim deterministically instead of raising: `itemDay` by the lowest `c`, then the oldest `dev` entry's optional fields. Return `{trimmed: n}`.
- Or move `itemDay` into its own row with a 32 KB cap, like drill items (20261211:10).
- Make `tv-snap-size-worst` assert on the **merged** server row for 3 devices.

### S5. The merge rules cover 5 of about 20 fields; the `dev` replace is not order-free
- **Fields with no rule.** §4.4 (:480–489) defines a merge for `dev`, `itemDay`, `open`, `minutes`, `practised` and `carried`. It gives none for the top-level `status`, `tempo`, `keys`, `stuck`, `level`, `ladder`, `channels`, `channelsBy`, `vocab`, `chTakes`, `chMinutes`, `mix`, `mixTarget` or `improv`.
  - Those are exactly what the teacher reads today (TeacherProgress, ClassCharts).
  - With no rule they stay last-writer-wins: a phone with stale items still overwrites the desktop's status, tempo and keys. That is round 1's S3 again.
- **The `dev` replace depends on order.** "The incoming device's sub-object replaces only that device's entry" (:482) is order-free across devices, but not within one device. A retried `put` or a `put_many`, carrying an older copy of today, that lands after a newer `put` lowers that device's minutes. `tv-snap-merge-two-devices` (:490) claims "any number of repeats" give the same row, and this rule cannot pass it.
- **Old clients are ignored.** "Measured snapshot minutes = the sum over `dev.*.min`, or the top-level minutes when there is no `dev`" (:489). In a mixed-version week, an old client's minutes are dropped from the snapshot side as soon as any new device has written `dev`.
- **Fix.**
  - Inside `dev[devId]`, use component-wise max (grow-only within a day, as DA §11.2's cover merge does).
  - Top-level fields: either they are derived from the synced items, so equal on every device after sync (then take the copy with the newer `at`; add `at` to the row), or they are per-field max / union. State which, field by field.
  - Reader: measured snapshot minutes = max(Σ `dev.*.min`, top-level minutes − the result-floor part). Or simply max(Σ dev, top-level) once S1 holds.

### S6. Part of `itemDay` cannot be "derived from the synced item state"
`ItemState` (engine/drills/types.ts:1091–1134) holds:
- `history`: one entry per day, the day's best clean ♩ (ladder.ts:148–151);
- `passLog`: capped at 60 entries (drillMerge.ts:10, :81);
- `takes`: max-merged across devices;
- `channels`: cumulative counts.

What follows:

| `itemDay` field | Derivable? |
|---|---|
| `c` (clean takes that day) | **No.** There is no per-day count |
| `st` and `t` for a **past** day | **No.** Only the current values are stored |
| `b` | Yes |
| `cf` | Yes, until the pass log prunes it |

**Why max-union does not rescue `c`.** If each device fills `c` from its own local count, device A's 5 and device B's 7 merge to 7. The true count is 12.

**The same gap feeds other readers.** Z3 "14 clean takes · 9 min" (keyLine), F4 and I6/I10 thresholds all lean on per-day counts.

**Fix.**
- Move per-day counters (`c`, `h`, and the minutes per item) into `dev[devId].items` as per-device counters, summed on read.
- Keep `itemDay` for derivable values only (`b`, `cf`, and `t` / `st` as of the push).
- Say that `cf` for a day older than the pass-log window is frozen at the last push (max-merge keeps it).
- `tv-itemday-derived-same` must then cover only the derivable fields.

### S7. "Quiet", `days_14` and sessions read results only; games and most improvisation leave no result row; `XP_ONLY_IDS` is incomplete
- **The definitions disagree.** Practice day (:395) includes a snapshot with `practised`. But V7 / phase 0 compute Quiet "when there is no measured session" from `days_14` / `last_active_day` (:124, :585), and `days_14` is results-only (round 1 S6).
- **Games and improvisation are missed.** Game runs write no result (storage/progress.ts:1150–1166). So a student who did 5 days of games or improvisation shows "Quiet for 5 days".
- **Reward rows get booked as practice.**
  - `unit-mastered` (App.tsx:1858) and `improv-vocab` (App.tsx:2102) are XP rows, but they are not in `XP_ONLY_IDS` (engine/xpOnly.ts:7).
  - `bookResult` books them as `kind: 'lesson'` (practice.ts:270–274). That takes the clock's lap and gives them a duration.
  - So they become "measured result rows": minutes, sessions and practice days, filed under Ear.
- **Fix.**
  - Quiet and `days_14` = practice days (results ∪ device-measured snapshot `practised`) on the same day basis.
  - Z2 adds an "other measured practice" line from snapshot minutes when a day has minutes but no session.
  - Classify every `recordCompletion` lesson id as practice or reward. Extend `XP_ONLY_IDS` (and the SQL list) with `unit-mastered` and `improv-vocab`, or move them to `xpOnly(lessonId)` with a prefix rule.
  - Add a test over every call site's lesson id.

### S8. Week and zone basis: the board conflicts with the helper; the quest rule is misstated; `week_measure` has no zone
- **The board's window conflicts with the helper.** The board counts "each student's rows … within that window by `completed_at`" (:429). But the helper's snapshot minutes are per student-local **day** (:422). A day cannot be split at the teacher's Monday 00:00, so the board's 'minutes' is undefined for a student in another zone.
- **The signature has no zone.** "The week runs in the zone the caller passes" (:428), but the signature is `(p_user, p_week, p_metric)`.
- **The quest rule is not "unchanged".**
  - Spec :430 calls the starter's zone the "unchanged rule".
  - Live, `toneturn_quest` and `toneturn_quest_view` both use `date_trunc('week', now() at time zone 'utc')` and look the row up by `x.week = wk`.
  - Moving one side to a per-user zone makes the friend's `quest_view` miss the row near the boundary.
- **The live-effect row assumes a floor the board does not have.** The board effect, "about 60 … from the join day on" (:439), assumes a join floor. The board row (:429) defines none.
- **Board `days` counts XP rows.** Live, board `days` counts any row except `log:`, so XP-only rows are included. That contradicts §4.2.
- **Fix.**
  - Board / goal: the teacher's local Monday→Sunday as a range of **dates**. Each student's days are their local dates within that range: helper days, practice days per S7, floored at the join day (S9).
  - Change the signature to `week_measure(p_user, p_from date, p_to date, p_metric)`.
  - Quests: keep UTC, stored on the row, and say so. Or store `starts_at` / `ends_at` on the quest row and use them on both sides.
  - Add `tv-quest-week-both-sides`.

### S9. Phase 0 still leaves pre-join and raw data open in three readers (question 6)
P1–P4 are fixed. These remain:
- **`my_classes`.** The new `days_14`, `minutes_7`, `self_minutes_7` and `last_active_day/part` (:427) carry no join floor. A student who joined 3 days ago exposes 11 pre-join days. That is the same class of gap as P1, and the client only *hides* the cells (D8).
- **`class_board` rows.** The current week's minutes, clean count and days include the days before joining. The teacher sees them, and classmates too when the board is on.
- **`class_snapshots` returns raw `data`.** The teacher projection (:455–461) arrives with phase 1's `teacher_student`. Phase 0 already writes `dev` (:585), so device ids, and any later `dev` fields, go out raw.
- **The live anon `toneturn_digest`** (`anon=X`):
  - It returns `xp`, `streak` and `days` (XP-only rows included).
  - Its `minutes` are submission minutes (the D6 bug again).
  - It returns the last 3 comments from **every** teacher.
  - Its link never expires.

  TC §4.7 (he) requires an expiring link per teacher and "no XP numbers", so a parent-link holder sees more than intended today. The spec defers this to F6 / phase 5 (:571, :590).
- **Fix.**
  - Apply `join_floor` to every `my_classes` teaching field and to the board rows.
  - Make `class_snapshots` return `toneturn_snapshot_project(data, 'teacher')` in phase 0.
  - Either add P5 to phase 0 (drop `xp`, the helper's minutes, practice days, own-teacher comments only, an expiry) or name it as an open gap with an owner date.
  - Add tests: `tv-myclasses-floor`, `tv-board-floor`, `tv-class-snapshots-projected`.

### S10. Upload limits: `put` bypasses the bulk limits; once a day blocks a second device; no device cap
- **`put` is unlimited.** `put` accepts any day ≥ max(cutoff, today − 90) (:432), as often as the client likes. So "once per user per local day" on `put_many` (:433) limits nothing. A client can loop `put` 90 times.
- **The second device loses.** The bulk log is keyed `(user_id, day)`. When a second device makes its own history push the same day, the call raises, and that device's measured days never upload: the history push is "once" (:504).
- **No device cap.** `dev` accepts any number of `devId` keys, and readers sum them (:489). A student can inflate snapshot minutes up to the day cap, and fake `practised` days, with invented device ids.
- **The cap's split is undefined.** "The day total is capped at 8 h" (:388) does not say how the cap is shared across kinds.
- **The trust model is unstated.** Results are client-inserted (own-insert policy). `completed_at` has no lower bound, `duration_ms` ≤ 10 h (live constraint), and 'clean' = Σ `first_try` stays uncapped.
- **Fix.**
  - `put`: days in [today − 2, today + 1] only; history goes through `put_many`.
  - Key the bulk log `(user_id, dev_id, day)`, with at most 3 devices per day.
  - At most 4 `dev` entries per row: the newest by `at` are kept.
  - Cap per kind by proportional scaling.
  - Add one paragraph naming the trust model: student data is self-reported to the server, and the caps bound the damage. Cap 'clean' per row (≤ `total`) and per day.

### S11. I4 still names the wrong cause, and Holm does not control false alarms within a week (question 3)
**The rule tests each key × band cell "against the student's own mean" (:300), so a tempo effect becomes a key flag.** Most players rush more at fast tempos, in every key. Every fast-band cell then differs from the overall mean, and I4 reports "Rushes above ♩{band} in {key}" for one key. That duplicates I3 / `bpm:fast` (model.ts:498) and names a key that is not the cause.

**Simulation, under the null of no key effect.**
- Setup: 9 practised cells over 3 bands, 12–20 takes on 2–3 days each. Per-take SD 10–15 ms, a day effect with SD 0–10 ms, |bias| ≥ 15 ms after Holm at α 0.05.
- Recurrence is counted only for the same cell.

| Per-take SD / day SD / fast-band effect (ms) | vs overall mean: 1 week | vs overall mean: + recurrence | vs band mean: 1 week | vs band mean: + recurrence |
|---|---|---|---|---|
| 10 / 0 / 0 | 0 % | 0 % | 0 % | 0 % |
| 10 / 10 / 0 | **21 %** | 0.6 % | 8 % | 0.1 % |
| 15 / 10 / 0 | **27 %** | 0.9 % | 12 % | 0.2 % |
| 10 / 6 / 15 | 41 % | 5.9 % | 0.3 % | 0 % |
| 10 / 6 / 25 | **97 %** | **81 %** | 0.2 % | 0 % |
| 15 / 10 / 25 | **97 %** | **75 %** | 12 % | 0.3 % |

**What the table shows.**
1. With a realistic tempo effect, 75–81 % of students get a false key flag, even with Holm and recurrence.
2. Within one week, Holm alone does not hold α (8–27 %), because a per-take t-test ignores the clustering by day. Recurrence is what rescues it.
3. Against the band mean, with recurrence in the same cell, the rate is ≤ 0.3 %.

**Fix.**
- Test key × band against the **student's mean in the same band** (the interaction), or as a residual after a band term.
- Use day-level means (a cluster-robust SE), or require ≥ 3 days per cell.
- Say "the same cell" for recurrence.
- `tv-ins-i4-holm-null` (:589) must include a day random effect **and** a fast-band effect. As written, a fixture without them passes trivially.

**The other rules check out:**
- **The confirmed tempo (:284) is sound**: the highest b on ≥ 2 days is the second-best day's peak, so a single warm day never counts. But:
  - it is still a warm peak replicated over two days, so soften the claim "not the warm peak";
  - the pass-log `at` is UTC (`slice(0, 10)`, ladder.ts:44, :147); convert it to local days;
  - after 60 entries (PASS_CAP) a past day's `cf` cannot be recomputed (S6).
- **The novelty rule for I13 (:310) is correct in principle**, following SKILL-MAP D14 / §5.3 R1–R5. Its "share" is undefined (minor 8).

---

## 4. Time zones (question 4)

The split itself is sound once S8 is fixed:
- the board and goal follow the teacher's zone, because the class shares one week;
- the student pages follow the student's zone, because days are the student's.

Three points can confuse a reader:
- **Two numbers side by side.** The overview line ("since last lesson", in the student's zone) and the board ("this week", in the teacher's zone) sit on the same screen with different minutes. Label both windows: "since Tue" / "week Mon–Sun".
- **Whose lesson day?** `lessonDow` is the teacher's schedule. Reading it in the student's zone (:193) shifts the day for remote students, and "today's lessons first" (:218) has no zone at all. Use the teacher's zone for `lessonDow`, and show it on the student's dates.
- **Two zone sources.** Snapshot day keys are device-local dates, while results days use `profiles.tz`, which the last device to sign in overwrites (cloud/social.ts:42). Travel splits a day. That is acceptable until DA's `dayZone` arrives; say so.

---

## 5. UI (question 5)

- **Z1, one screen.** The caps make it plausible at 390 × 844, about 570 px of content under the app chrome. It is not proven:
  - the fixture must state Hebrew, the longest item names and the largest `textScale` setting;
  - an opened "Why?" expander must open a sheet, not grow the page.
- **Z2.** A day with many sessions needs a cap ("+n more") or its own scroll frame. Otherwise "only the Detail list scrolls" (:229) is broken.
- **Z3.** The radar with every axis definition always visible (:272), plus the key overview, plus the list frame, will not fit one screen. Say where the radar lives (a fourth segment, or above the list with the list frame shortened).
- **Definitions** are always visible (D12): resolved.
- **he / en.** Mostly neutral. The exceptions are "חדש בכיתה" (masculine) and "שקט N ימים" (see minor 1).
- **No zeros.** The gaps are covered in minor 4.
- **Colour-blind safety.**
  - Fill + glyph for keys, one hue for the calendar plus a "–" glyph and hatching, and line style for G2: good.
  - G4 uses "two neutral hues": state that they must differ in lightness, not only in hue.

---

## 6. Minor notes

1. **Hebrew.**
   - "חדש בכיתה" (:207): use "הצטרפות חדשה".
   - "שקט N ימים" (:208, :542): use "N ימים בלי אימון".
   - Align the Z1 "אין אימון מדוד מאז {day}" with the status.
2. **Fresh start.** Add a one-time prune of local snapshot days before the cutoff day (§2). Also note that the cutoff day 11-24 itself holds old-path hours before 18:45Z; the floor is by day.
3. **Consumers that skip the helper.**
   - `toneturn_class_median` sums top-level `minutes`.
   - `toneturn_digest` uses submission minutes.
   - `class_detail.minutes` uses submission minutes, and the class map goes away, so drop the field.

   List them in the S1 table. Also move `class_median`, `class_median_on` and `class_set_median` from `search_path=public` (live) to `''` while you are there.
4. **No zeros.**
   - "longest gap 0 days" (:254): omit the clause.
   - The Z1 sentence with 0 assignments: omit the clause.
   - All rows unknown: "5 practice days · time not measured".
   - Submission `minutes` 0 in `teacher_student`: omit.
5. **Old cached clients** get `Number(null)` = 0, so they show 0 XP and a "behind" tag on every student for one release. That is acceptable only because the owner is the sole teacher. Say so.
6. **The disclosure gate (:366–369)** never says where "seen" is set. Today the text is only a hint on the classes screen (strings.ts:892). Also say that phase-0 data, already flowing, does not stop while "seen" is 0.
7. **After a re-join**, `class_detail` filters submissions by `can_read` only (:426), so submissions from the earlier membership reappear. Apply the floor, or state that this is intended (Q6 covers leaving only).
8. **Insight rules.**
   - I13: define the share (novel ear ÷ (novel ear + novel page)?) and the target on the same basis. `mixTarget` covers all takes.
   - I10: "slow" without a confirmed tempo should fall back to the target.
   - The priority list puts I11 last, below I1, which shows a stale "Stuck" card to a quiet student. Under Q9, I11 should rank above I1.
9. **"Ear axes use the form word (§2.6)"** (:240): §2.6 of which spec? Cite SKILL-MAP.
10. **`tv-one-screen-390-*`** needs the fixture's text scale and locale written down.
11. **`toneturn_share_history`** must be a no-op unless a `teacher_students` row exists for (p_teacher, auth.uid()). The teacher's enrolment update must not touch the column. Add it to `tv-share-history-per-teacher`.
12. **`last_active_day`**: define it as the last practice day (S7), not `max(completed_at)`, which includes XP rows.
13. **The join floor's "local day"** is in the student's zone. State that the teacher therefore sees the whole join day, including the hours before joining (:425 says this). Fine.
14. **Citations checked and exact:**
    - init.sql:26; App.tsx:2268;
    - snapshots.ts:93, :103–104, :108; cloud/snapshots.ts:43–45, :81;
    - resultMinutes.ts:19; ladder.ts:114, :148–151; drillMerge.ts:80–81;
    - TeacherProgress.tsx:33; TeacherLoop.tsx:49/60, :503, :531; Classes.tsx:251;
    - strings.ts:892; freshStart.ts:13.

    Wrong: freshStart.ts:37 → **:32**.

---

## 7. What round 3 needs

1. S1 / S2 / S3: `dev.min` from the ledger only; one six-kind table in phase 0, with its SQL twin and a parity test; a pre-fix rule that does not depend on the date.
2. S4 / S5 / S6: an 8 KB text budget, trimming in the merge (or a separate `itemDay` row), a merge rule for every field, grow-only `dev`, and per-device counters for `c` / `h`.
3. S7 / S8: Quiet and `days_14` from practice days; reward ids classified; the board as a date range in the teacher's zone over student-local dates; the `week_measure` signature; the quest rule stated as UTC.
4. S9 / S10: the floor on `my_classes` and the board; projected `class_snapshots` in phase 0; a decision on the live digest; `put` limited to recent days; the bulk log per device; a cap on devices; the trust model.
5. S11: I4 tested within band, clustered by day, with a fixture that includes the tempo effect.
