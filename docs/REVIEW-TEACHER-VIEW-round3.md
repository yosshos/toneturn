# Review: SPEC-TEACHER-VIEW v3, round 3 (independent)

**Date.** 2026-11-29. **Branch.** `redesign-v2`, working tree at HEAD 798fddaf (0.149.1). The spec is uncommitted (`?? docs/SPEC-TEACHER-VIEW.md`, 709 lines).

**Method.**
- Read v3 in full, and round 2 (S1–S11, minor 1–14, the round-3 checklist).
- Checked the cited and the touched code: storage/practice.ts (`book`, `bookResult`, `bookGameRun`), storage/snapshots.ts, engine/snapshot.ts (`minuteArea`, `minutesOf`, `daySnapshot`, `practised`), engine/practiceTime.ts (bucket keys, `measuredMsOn`, `STREAK_MIN_MS`), engine/resultMinutes.ts, engine/xpOnly.ts, engine/rotationSheet.ts, engine/courseSocial.ts (`courseLevels`), engine/sectionRank.ts, ui/snapshotInputs.ts, ui/App.tsx (every `recordCompletion` call site), storage/progress.ts, storage/drillMerge.ts, engine/analysis/model.ts, ui/SettingsScreen.tsx.
- Live DB, read-only, through `db-query.py`: function bodies (`prosrc`), `proconfig`, ACLs, column lists, and aggregates only. No ids or tokens were printed.
- Measured stored jsonb (`pg_column_size('…'::jsonb)`, a SELECT on literals, nothing written) for v3-shaped day, push and item rows built from the real field shapes (`Snapshot`, live item-id lengths: mean 23, max 30 characters; live section list: 26 sections in 4 courses).
- Simulated I4 (numpy, 1 000–4 000 students per scenario, scripts in the session scratchpad, the spec's rule: day means, Welch, Holm, |d| ≥ 15 ms, same-cell recurrence).

## Verdict: NOT CLEAN

v3 is a large step. Every round-2 S issue has a concrete answer in the text, the 14 minor notes are all handled, and both §0.3 deviations are sound. The I4 redesign passes the spec's own null at 0 %.

But checking the answers against the code and the live functions found new correctness and privacy gaps, several of them in phase 0:
- the device ledger that `dev.min` now reads books self-reported and tool time as measured, and books improvisation and repertoire results under Ear, so the per-kind max still double counts (N1, N2);
- a teacher can re-activate a student who left, and the join floor is NULL for a student with no membership, which opens the whole history (N3);
- the "derived, equal on every device" group is not derived from synced data for five fields, and a history push overwrites live past days with back-filled ones (N4);
- the size budget is exceeded by the non-trimmable part of a two-course day row, and the 90-day history push does not fit the 256 KB bulk cap (N5);
- phase-2 and phase-4 data ride in fields that the gate does not cover (N6);
- the phase-0/1 rank column cannot be built from `course_levels`, which is one dynamic mark per course (N7);
- I4 under a realistic within-band tempo slope flags 6.6 % of students (N8);
- `toneturn_friends()` fields the phase-0 test requires are not in phase-0 `my_classes` (N9).

There are 9 issues (N1–N9) below, then minor notes.

---

## 0. Round 2: status

| Item | Status | Note |
|---|---|---|
| S1 `dev.min` = own ledger | **Text resolved, new gap** | The ledger includes `offapp` and `tool` buckets (N1) |
| S2 one kind table, SQL twin, parity | **Partly** | Table and twin are right; the ledger books the same sessions under a different kind (N2) |
| S3 < 5 s unknown | Resolved | Deviation sound (§1 below) |
| S4 own `item_days` row, trim in the merge | **Partly** | Budget is short for the shape; history vs bulk cap (N5) |
| S5 a merge rule per field, `seq`, legacy kept | **Partly** | The group's ordering key does not cover its fields; back-fill wins over live (N4); seq reset (minor 3) |
| S6 derivable `itemDay`, counters summed | Resolved | — |
| S7 practice days, XP-only ids, label | **Partly** | `dev.practised` = any ledger time, self-reported included (N1); side effects of the XP-only change unlisted (minor 6) |
| S8 zone arguments, board dates, quests UTC | Resolved | Class goals still keyed by UTC week (minor 8) |
| S9 phase-0 privacy | **Partly** | Re-activation and NULL floor (N3); `class_median` has no floor (minor 9) |
| S10 window, bulk log, device cap, trust model | **Partly** | Uncapped teacher-visible numbers (§3.4); `put` has no frequency limit (minor 10) |
| S11 I4 within band, day means, Holm, recurrence | **Mostly** | Passes the stated null; fails a within-band tempo slope (N8) |
| Minor 1–14 | Resolved | All 14 checked: Hebrew forms, prune + cutoff-day note, consumer list, no-zero clauses, old cached clients, the "seen" point, re-join floor, I13 share, I10 fallback, I11 > I1, SKILL-MAP §2.6, fixture, `share_history` scope, `last_practice_day`, freshStart.ts:32 |
| Round-3 checklist 1–5 | Items 1–5 each have text | Gaps above |

## 1. The two §0.3 deviations

**S3, 5 s rather than 60 s: right.** The coordinator's rule never drops a real session, and the error it leaves (a stale-client technique row of 7–10 s counted as 7–10 s) is seconds a day. The snapshot side carries the real minutes through the max, **once N1/N2 hold**. Live there are 22 result rows (10 `tech-*`, median 504 s; 12 others, median 40.5 s), so nothing current is affected.

**S8, board week = teacher dates, student day buckets: right.** It is the only definition that keeps one student-local day whole. One wording fix: "a remote student's Sunday can belong to the teacher's Monday week" (spec :77) cannot happen with date buckets; the dates match by construction. What happens is that the student's date 29.11 may end hours after the teacher's week has ended in absolute time. Say that instead.

---

## 2. Issues

### N1. `dev.min` and `dev.practised` read the whole ledger: self-reported and tool minutes become "measured", and a 16-second open becomes a practice day
- **Spec.** `dev[devId].min` is `minutesOf(ledgerDays[day])` (:61, :456, :548). A practice day includes "a pushed `dev` entry with `practised` (device ledger > 0)" (:463).
- **Code.**
  - `bookResult` books every `log:` result into the ledger as kind `offapp`, q `offapp` (storage/practice.ts:257).
  - `minuteArea` maps any kind it does not know, `offapp` and `tool` included, to `'other'` (engine/snapshot.ts:191–199), and `minutesOf` sums every bucket (:205–212).
  - The snapshot's `practised` is `total > 0` over all buckets (engine/snapshot.ts:296, :396).
  - The streak, by contrast, excludes both: `measuredMsOn` drops `q === 'offapp'` and `kind === 'tool'` (engine/practiceTime.ts:296–302), and a day needs ≥ 5 min (`STREAK_MIN_MS`, :26).
- **What goes wrong.**
  - 20 self-reported minutes appear as 20 measured "other" minutes, and again as "Self-reported: 20 min". That breaks Q3 (:33) on both sides, since the student's own Progress reads the same snapshot minutes.
  - Metronome and tuner time counts as measured practice.
  - A log-only day, or a few seconds on a practice screen (the owner's "16 seconds; I only opened the app", resultMinutes.ts:1–2), is a practice day. It clears "No practice for N days" and I11.
- **Fix.**
  - `dev.min[k]` = per kind, only buckets with `q ≠ 'offapp'` and `kind ≠ 'tool'` (the `measuredMsOn` filter). Top-level `minutes` for old readers may stay as is.
  - `dev.practised` = `measuredMsOn(l, day) ≥ STREAK_MIN_MS`, the streak's own rule. Or state a different threshold, but not "> 0".
  - `legacyMin` from old clients carries the same contamination. Accept it for one release and say so.
  - The student-side fix list (§4.2 :442–445, §8 :690–697) gains "snapshot minutes exclude offapp and tool".
  - Tests: `tv-dev-min-no-offapp-tool`, `tv-practised-streak-rule`.

### N2. The ledger books improvisation and repertoire results as `lesson` (→ Ear), so the per-kind max still double counts
- **Spec.** The max "runs only across the same kind" (:460), on the claim that the six kinds are the snapshot's `minuteArea` kinds (:440).
- **Code.** For every result that is not a log and not `xpCounted`, `bookResult` books the clock's lap as `kind: 'lesson'` (or `'vocal'`), whatever screen it came from (storage/practice.ts:273). `minuteArea('…|lesson|…')` is `'ear'`.
  - Improvisation takes are result rows `improv-${kind}` (rotationSheet.ts:289), recorded per take through `recordCompletion` (App.tsx:4887). Their lap goes to ledger `ear`, while `resultKind` files the row as `improv`.
  - Repertoire results without `xpCounted` (App.tsx:4960) go to ledger `ear`, row kind `repertoire`.
  - Repertoire results **with** `xpCounted` (App.tsx:2364, :2585) take the technique branch and book a `technique` tail (practice.ts:262–267), row kind `repertoire`.
  - `chart-comp` and `my-song-*` go to ledger `ear`; the table makes them `repertoire`.
- **What goes wrong.** A 30-minute improvisation session: `dev.ear` = 30 and `res.improv` = 30, so minutes = max(30, 0) + max(0, 30) = **60**. That is round 2's S2 again, now on the ledger side. `tv-kind-parity-sql` compares client and SQL `resultKind`; nothing compares the ledger's kind with the row's kind.
- **Fix.**
  - `bookResult` books under the row's kind: `bookKind(resultKind(r))` → ledger kind `improv` / `song|chart|piece` / `technique` / `vocal` / `lesson`, so `minuteArea(ledger) === resultKind(row)` for every row. The `xpCounted` branch books the tail under that kind, not always `technique`.
  - Test `tv-ledger-kind-equals-result-kind`: for every `recordCompletion` call site, the bucket the result's lap lands in maps to the row's `resultKind`.
  - Until it ships, take the max on the day total, split by the snapshot's shares (round 2's fallback).
- **Also.** `log:piece` rows from the piece coach (`sessionId: piece-…`, App.tsx:4694–4695) are measured on the coach's own clock: the ledger books them under `piece`, and `bookResult` skips them for that reason (practice.ts:256–257). The kind table makes them `self` (:432), so the teacher sees them twice, as measured repertoire (device) and as "Self-reported". Add a row above `self`: session `piece-*` → `repertoire`, minutes from `logMinutes`.

### N3. Phase 0's "left = no reads" can be undone by the teacher, and a NULL join floor opens the whole history
- **`can_read` keys on `teacher_students.status ≠ 'left'`** (:492). The live `toneturn_teacher_set_student` sets `status = p_status` whenever `p_status in ('active', 'paused')`, with no check of the current status. So a teacher can set a student who left back to `active`, and `can_read` is true again (Q6).
- **The floor is NULL after leaving.** `toneturn_join_floor` is "the earliest `class_members.joined_at` over the teacher's classes" (:491). Leaving deletes the membership (`toneturn_enroll_on_leave` fires on delete). With no row the floor is NULL, and `greatest(p_from, NULL, today − 400)` in Postgres **ignores the NULL**: the reader gets 400 days, pre-join included (:512, and any `day ≥ floor` written as `greatest`).
- **`share_history` survives a leave.** `toneturn_enroll_on_join` reuses the `teacher_students` row on a re-join (`on conflict … set status = 'active'`). A student who shared history, left and came back still shares it, including the months in between.
- **Fix.**
  - `can_read` also requires a current `class_members` row in one of the teacher's classes (the same join the floor uses), and is false when the floor is NULL.
  - `toneturn_teacher_set_student` refuses to change the status of a `left` row; only `enroll_on_join` sets it back.
  - Every floor expression treats NULL as "deny", not as "no floor" (`coalesce(floor, 'infinity')`).
  - `enroll_on_leave` resets `share_history` to false. Or state that it persists, and ask the owner.
  - Tests: `tv-left-no-reactivate`, `tv-floor-null-denies`, `tv-share-history-reset-on-leave` (beside `tv-left-no-access`, `tv-detail-left-and-rejoin`).

### N4. The "items group" is not all derived from synced items, and a history push overwrites live past days
- **Spec.** `status … axes` are "derived from the synced items (after sync they are equal on every device)", taken as one group from the push with the larger `itemsAt`, the newest drill-item `updated_at` (:549–550).
- **Code** (ui/snapshotInputs.ts:26–35; engine/snapshot.ts:123–137):
  - `level` comes from the Ear ratings (`earLevels(ratingsOf(p))`), i.e. results, not drill items;
  - `vocab.language` / `encore` come from `settings.lickBook`;
  - `improv.cov` / `improv.map` come from `settings.rotationStats`;
  - `mixTarget` depends on the device's instrument setting;
  - `mix` and the channel deltas read `prior` and `weekAgo`, **this device's own** earlier snapshots (storage/snapshots.ts:100–103).
- **What goes wrong.**
  - A device with newer drill items and stale ratings or settings overwrites the Ear `level` and the improvisation map. `itemsAt` cannot order what it does not stamp.
  - `mix` is not equal across devices even after a full sync.
  - With equal `itemsAt` and different content, "ties keep the stored group" makes the row depend on arrival order. `tv-snap-merge-order-free` can then fail.
  - **Back-fill wins over live.** The history push (once per device, :589) carries past days. A second device's first history push carries back-filled days (`backfillSnapshots`, reconstructed from what items remember) with today's `itemsAt`, so it replaces the group that device A computed live on each of those days.
- **Fix.**
  - Stamp the group by every source: `srcAt = max(itemsAt, ratingsAt, settingsAt)`, or split it into an items group (`itemsAt`) and a profile group (`level`, `vocab`, `improv`, `mixTarget`: the synced settings' and results' newest stamp).
  - Compute `mix` from the synced `chTakes` deltas over the server's own stored rows, or move it into `dev`.
  - Ties: a deterministic tiebreak on content (for example the larger canonical-JSON hash), so the result is order-free.
  - A past day's group carries `live: true` when it was computed on that day. A back-filled group never replaces a live one, whatever its stamp.
  - Test `tv-history-push-keeps-live-days`.

### N5. Size: the non-trimmable part of the day row exceeds the budget, the merge cannot always reach 15 KB, and the history push does not fit 256 KB
**Measured** (stored = `pg_column_size` on the server; text = compact JSON; shapes from `Snapshot`, 4 statuses an area, `axes` per area, `improv.map` 20–40 cells):

| Row | Text | Stored | Ratio |
|---|---|---|---|
| Push, 1 course (9 areas), 1 `dev`, realistic | 3 657 | ≈ 6 100 | — |
| Push, 1 course, heavy (8 areas, full map, 3 stuck) | 4 925 | 8 240 | 1.67 |
| Push, 2 courses (15 areas), no findings | 6 592 | 11 048 | 1.68 |
| Push, all 26 sections + lick | 9 146 | 15 392 | 1.68 |
| Merged, 15 areas × 4 `dev` with 5 findings each | 8 774 | 14 608 | 1.66 |
| Merged, 26 areas × 4 `dev` with 10 findings each | 12 728 | **21 192** | 1.67 |
| Item push, 20 items, 1 device | 5 648 | 9 774 | 1.73 |
| Item push, 30 items, 1 device | 8 338 | 14 494 | 1.74 |
| Item row merged, 30 items × 4 devices | 23 572 | **44 302** | 1.88 |
| Item row merged, 60 items × 4 devices | 46 672 | **87 982** | 1.89 |

What this shows:
- **The push budget is short for the shape.** The client may trim only `dev[me].findings`, `improv.map` and `stuck` beyond 2 (:573). The rest of the day row is the items group, which no rule trims. A two-course student's group alone is ≈ 6.5 KB of text, above the 4.5 KB budget (:572), and `axes` (phase 2) adds ≈ 0.6 KB per course. The spec does not say what happens when the push is still over budget after trimming.
- **The server trim cannot always reach 15 KB.** Server trim drops only the oldest `dev` entry's optional fields, then `improv.map` (:576). For 26 sections the items group alone is ≈ 15.4 KB stored. The CHECK (16 384) is not breached, but "never exceeds 15 KB" (:575) is false, and `tv-snap-size-merged-worst` (:581) fails.
- **The item row trims away the evidence.** With ≤ 4.5 KB per push, a device sends about 16 items a day. A key session across 12 keys and a few families has 24+ items. The trim drops "the lowest `c`" (:574, :577), which is exactly the items with few clean takes: the stuck and straight-through items that I1 and I10 exist to find.
- **The ratio** is 1.73–1.89 for the item row, above the 1.50–1.72 that the spec quotes (:571).
- **History vs the bulk cap.** `put_many` takes ≤ 90 entries and ≤ 256 KB in one call per device and day (:504). A realistic single-course day row is ≈ 3.0 KB of text before `axes` (≈ 3.7 KB after). 90 days are ≈ 270–330 KB: over the cap. The history push is "once", and a rejected call cannot be split the same day. The item row's history (90 days of `KEEP_ITEM_DAYS`) at budget is up to 405 KB.
- **Fix.**
  - Day row: the client trims the items group too, in a stated order (`ladder`, `channelsBy`, `tempo` and `status` for areas with no item touched in 30 days, then `level`). Or move `status`, `tempo`, `ladder` and `axes` for inactive areas out of the day row, since they are unchanged from the last day that touched them.
  - Server trim reaches the bound with the same order, and `{trimmed}` names what was cut.
  - Item row: budget it on its own cap, not the day row's: for example ≤ 10 KB of text per push and ≤ 30 KB stored merged. Encode per-device counters as arrays (`[n, c, hR, hL, hRL, fn, fc, fslow]`), which cuts the counter part roughly in half. Trim by **staleness** (oldest `at`), never by the lowest `c`. Or trim the closed items first.
  - `put_many`: accept entries newest first up to the byte cap and reject the rest with `reason: 'size'`, retried the next day. Or allow ≤ 4 calls per (user, device, day).
  - Tests: `tv-snap-size-two-courses`, `tv-putmany-history-fits` (90 days at the measured realistic size), `tv-item-trim-keeps-low-c`.

### N6. The disclosure gate covers only `itemDay` and item counters; findings, slips and fingering ride earlier
- **Spec.** The phase table (:388–400) puts "Slips, fingering flags, profile findings" in phase **4** and per-exercise detail in phase 2. The gate says only: "`itemDay` and the item counters are pushed only once `teacherSeesSeen` ≥ 2" (:591).
- **The fields.**
  - `dev[id].findings` is in the phase-0 day row shape (:548), and the client trims it but never gates it.
  - `diag` (slips) and `fg` (fingering) sit inside `dev[id].items` (:567), so they ride with the phase-2 gate, two phases before their disclosure (:408).
  - `axes` (ranks, a phase-2 disclosure line, :407) sits in the day row's items group and is not gated.
- **Fix.** One gate per field group, written as a table: `findings`, `diag`, `fg` → seen ≥ 4; `itemDay`, counters `n c h free`, `axes` → seen ≥ 2. The server projection drops them too, by the same table (a phase-4 key that arrives early is never served). Test `tv-gate-per-field`.

### N7. The phase-0/1 "per-area ranks" cannot come from `course_levels`
- **Spec.** The roster's rank column shows "the student's top two per-area ranks … e.g. 'Technique Grade 2 · Harmony Grade 1', with 'provisional'" (:215). The header shows one chip per area with `rankName` and a bar (:255). The source before phase 2 is `course_levels` (:258, :496, :678).
- **Code / live.** `course_levels` is `{course: DynName}`, one dynamic mark per course (`{"bass":"mf","ear":"f"}`, engine/courseSocial.ts:154–162). Live, all values are strings. It has no areas, no bar, no `rankName` and no "provisional". For an instrument course it is the course's technique rating band.
- **What goes wrong.** Phases 0–1 cannot show what §3.1 / §3.2 describe. The teacher would see two vocabularies, the dynamic marks (mf, f) now and "Grade 2" from phase 2.
- **Fix.** Say that phases 0–1 show the course level per course ("Keys mf · Ear f"), as friends see it, with no bar. Per-area chips, bars and "provisional" start in phase 2 from `axes`. Move `tv-rank-header` to phase 2 (it is there) and add `tv-rank-column-course-levels` to phase 0. Also: the header's "+n opens Z3's rank list" (:255) has no target until phase 2.

### N8. I4 passes the stated null, but a within-band tempo slope makes it flag a key
**Simulation** (the spec's rule exactly: day means per cell, Welch vs the other keys' day means in the band, ≥ 12 takes on ≥ 3 days, comparison ≥ 3 days, Holm at 0.05 across the week's eligible cells, |d| ≥ 15 ms, same cell and sign in two consecutive weeks; 9 cells in 3 bands, 4–6 practice days a week, 12–20 takes a cell on 3–4 days):

| Scenario (per-take SD / day SD / band effects) | 1 week | 2-week pair (the rule) | Any of 11 pairs in 12 weeks |
|---|---|---|---|
| Null, 15 / 10 / fast +25 (the spec's gate) | 0.55 % | **0.00 %** | 0.00 % |
| Null, 15 / 15 / fast +25 | 0.40 % | 0.00 % | 0.00 % |
| Null, 20 / 10 / mid +10, fast +25 | 1.1 % | 0.00 % | 0.00 % |
| Null + bias rising 0.6 ms per ♩ inside the band, keys practised at different tempi in the band (e.g. 125 / 140 / 155) | 12 % | 0.5 % | **4.8 %** |
| Null + 1.0 ms per ♩, the same tempi | 39 % | **6.6–6.7 %** | **50.7 %** |
| Power: a real +15 ms in one fast-band key | 7.7 % | 0.5 % | — |
| Power: +25 ms | 27.8 % | 8.3 % | — |
| Power: +40 ms | 60.2 % | 37 % | — |

What this shows:
- **The stated gate passes.** With a step band effect and day effects, the rule flags no one in two weeks, nor over a 12-week term. The ≤ 1 % target holds with a wide margin.
- **A slope inside a band breaks it.** Over a 12-week term, half the students get a false key card at 1.0 ms per ♩, and 4.8 % at 0.6 ms per ♩. The bands are wide (90–119, 120–159). Rushing grows with tempo inside a band, and keys do not sit at the same tempo: a weak key's ladder is lower. Then the key with the highest tempo in the band rushes more, in every week, and recurrence does not filter it out. That is the same wrong-cause failure as round 2's S11, one level down.
- **Power is low.** A real 25 ms key effect is found for 8 % of students in two weeks. That is acceptable for a conservative card, but the spec should state it, so nobody reads "no I4" as "no key problem".
- **A looser second week makes it worse.** Replacing the week-2 Holm test by p < 0.05 in the same cell raises power (25 ms: 18.6 %) but also the slope null (20.9 %). Do not do that.
- **Fix.**
  - Adjust for tempo inside the band: regress take bias on ♩ within each (key, day) (the slope from within-day variation, pooled over the band's keys), and compare the cells' adjusted day means. Simulated (3 000 students, 2-week pair): null 0.00 %; the 1.0 ms per ♩ slope null **0.57 %** (from 6.6 %); power at +40 ms 31–33 % (from 37 %), so it costs little.
  - Or narrow the comparison to keys whose median ♩ in the cell is within ± 8 % of the cell's.
  - Add the slope scenario to `tv-ins-i4-null`, and add `tv-ins-i4-power` (report the detection rate at 25 and 40 ms; no threshold needed).

### N9. The phase-0 friend-floor test needs fields that phase-0 `my_classes` does not return
- **Spec.** `tv-friend-floor` (phase 0, :677): "the teacher gets every `toneturn_friends()` field except the named exceptions". Phase-0 `my_classes` adds `course_levels` and `league` and keeps `week_xp` and `streak` (:496).
- **Live.** `toneturn_friends()` also returns total XP, game bests (melody, rhythm), country, avatar icon and colour, and the photo flag under the student's photo privacy setting. `my_classes` returns none of these (its keys, live: `week_xp`, `streak`, `rating`, `lessons_done`, `last_active`, `skills`, …).
- **Fix.** Either add total XP, game bests, country, avatar and photo (honouring `toneturn_privacy(student, 'photo')`, as the friend list does) to `my_classes`, or move `tv-friend-floor` to phase 1, where `teacher_student.profile` carries them (:515). In both cases say that the floor honours the student's privacy settings: a teacher never sees what the student hid from friends.

---

## 3. Verification by topic

### 3.1 Merge design (question 2)

| Claim | Holds? |
|---|---|
| Per-device `seq` + component-wise max is order-free | **Yes** for grow-only fields within a day (ledger minutes, counters and `improv {n, inSet}` only grow; `practised` OR). The `seq` gate is redundant for these, and harmful if `seq` resets (minor 3). `findings` "newer" is order-free only with a total order: use (`seq`, then `at`). Not order-free once the 5th-device eviction (:542) or the server trim (:575) runs: say the test covers ≤ 4 devices and untrimmed rows |
| Item-derived fields take the newest item sync | **No** for `level`, `vocab`, `improv`, `mixTarget`, `mix` (N4). Old-client pushes have no `itemsAt`: say they never win the group (or always lose to any `v: 2` push) |
| Old clients' minutes kept | Yes (`legacyMin`, max), with N1's contamination for one release |
| Per-device counters summed on read | Yes (`tv-item-counters-summed`). Note that a trimmed item loses the other devices' counters, so the sum can fall: trimming is not grow-only |
| Size caps | **No** as written (N5) |
| `toneturn_item_days` | Shape fine: own row, 32 KB CHECK like drill items. Budget and trim order wrong (N5); gate (N6) |

### 3.2 Security and limits (question 3)
- **Push window [today − 2, today + 1]:** sound for `put`. But after the one history push, a device offline for ≥ 3 days can never upload those days: `put` rejects them, and `put_many` runs "once per device" (:589). Say that `put_many` is also the catch-up path whenever unsynced days exist (once a day per device, under its limits).
- **Bulk limits:** per (user, device, call day) and ≤ 3 devices a day are right. "Call day" has no zone: say UTC (server `current_date`).
- **Device cap:** 4 entries, the oldest `at` replaced. `at` is client-set, so a forged entry with a far-future `at` is never evicted. Evict by server `updated_at` per entry instead, stored by the server.
- **Minute caps:** 3 h a row, 8 h a day, proportional scaling: fine and stated.
- **Can a student inflate a teacher-visible number beyond the stated caps? Yes:**
  - item counters `n`, `c`, `h`, `free` per device (no cap, summed over 4 devices): Z3 clean takes, F4, and the I6 / I10 thresholds;
  - `itemDay.b` / `cf` (max-merged, no bound): "confirmed ♩999";
  - `axes.tier` / `into`: the prominent ranks;
  - backdated or future-dated results (`completed_at` is client-set) move past board weeks.

  The trust model (:469–475) says only minutes are inflatable "up to the caps". Either add bounds (♩ ≤ 400; counters ≤ 2 000 a day an item; tier ≤ the course's top tier; `completed_at` within [now − 3 days, now + 1 h] on insert), or state that every snapshot and item field is self-reported and unbounded, and that only minutes and the board's clean count are capped.
- **Phase-0 privacy closure:**
  - Join floor everywhere: yes in text, but see N3 (NULL) and minor 9 (`class_median`).
  - `class_snapshots` projected: yes (:494). Say that the projection's `minutes` are `measured_minutes`, not Σ `dev`, or the teacher's charts differ from the page (parity).
  - Left / re-joined filtering: see N3.
  - `search_path`: the P7 list (:501) is right, but §0.2 says "every `search_path` set to `''`" (:72). Live, `toneturn_drill_items_get` and `toneturn_drill_items_put` also run with `search_path=public`. Add them, or narrow the claim.
  - Parent digest: expiry, the teacher column, own-teacher comments and no XP are all specified (:506). Missing: who picks the teacher (live `toneturn_digest_link_create()` takes no argument); that the link stops when `can_read` stops (the student left that teacher); and what happens to today's `sessions` and `mastered` keys (keep or drop). Comments carry `commented_at`, an exact time: use the day.

### 3.3 Kind table, SQL twin, reward and self kinds (question 4)
- The order is right: `reward` before `technique` matters, because `improv-vocab` reuses a take's session id (App.tsx:2102), which can start with `tech-`.
- `ear` is described as "path lessons, `topic`, Ear quizzes" and `other` as "none; the test fails on an unlisted id" (:437–438). If `ear` stays the fallback, as `resultArea` is today (resultMinutes.ts:22), the test can never see an unlisted id. Make `ear` an explicit set (catalogue lesson ids, `topic:*`, the quiz ids) and `other` the fallback.
- `games`: "game-run ids, if any write results". No game writes a result (progress.ts:1150–1166). Say "none today; reserved".
- `log:piece` with session `piece-*`: N2.
- The SQL lists: §8 (:690) names `week_measure`, `my_classes` and `digest`. Live, **`toneturn_friends`** also carries the XP-only list (lessons count). Add it, or drop the list there once the friend view drops the lessons count (§4.1 (b)).

### 3.4 XP-only additions: effect on the student (question 4)
Adding `unit-mastered` and `improv-vocab` to `XP_ONLY_IDS` changes more than the teacher view. Readers of `isXpOnly` / `XP_ONLY_IDS`:
- storage/progress.ts:1351 (no ledger booking: intended);
- :1510 and :1545 ("good" results);
- :1513 and :1530 (the day counts toward the streak);
- App.tsx:360–361 (history and `lessonsDone`), :444 (today's minutes);
- achievements.ts:87 (lesson badges), journal.ts:67, courseStart.ts:201, stats.ts:373 / :774, and `lastRealResult` (the "after" markers).

Most are improvements: an XP row should not be "the last session". But a day with only an `improv-vocab` row no longer counts toward the streak. That is rare, because the improvisation takes themselves are result rows. List the readers in §8 and add `tv-xp-only-student-readers`. Live there are 0 such rows, so no migration is needed.

### 3.5 Zones (question 5)
- Board: teacher dates with student day buckets is consistent with `measured_minutes(p_tz)` and is labelled ("week of Mon 23.11"). Good.
- **Class goals** are written by `toneturn_class_settings` with `wk := date_trunc('week', now() at time zone 'utc')` (live), and the board reads `x.week <= wk`. When the board week becomes the teacher's local Monday, the goal row must use the same date, or a goal set in the hours around midnight lands in the wrong week (minor 8).
- DA §11.2 makes `weekStart` Sunday for he / IL users. The board's "week" is Monday. Since the owner (IL) is the teacher, say why the board keeps Monday, or use the teacher's `weekStart`.

### 3.6 UI (question 7)
- **Z1 fixture:** Hebrew, text size 1.3 (SettingsScreen.tsx:778, "A++"), the longest names: stated (:262). Rough budget at 390 × 844 with 1.3 scale: header ≈ 125 px (with 2 rank lines) + zoom control 44 + sentence, 2 insight cards, 2 assignment rows with key strips, 3 one-liners, an action and gaps ≈ 580 px. That is at or over the ≈ 720 px under the app chrome once the margins count. The test will decide, but the spec must say **what a "1 line" cap does on overflow** (ellipsis + the "Why?" sheet) and **which block drops first** (suggest: Balance, then Last lesson). The Hebrew Z1 sentence at 1.3 is ≈ 45 characters and will not fit one line at 358 px.
- **Z2 cap:** ≤ 4 sessions + "+n more", in the day sheet's own frame: resolved.
- **Radar placement:** Z3 › Ranks, radar on top, list with definitions in a frame: resolved.
- **Ranks + profile line in the header:** placement fine. See N7 for phases 0–1.
- **No zeros:** profile line clauses with 0 (week XP 0, streak 0) are not covered; "What moved" with no rank change and nothing closed has no rule; the rhythm line with 0 days has none either (minor 5).

### 3.7 Citations (question 8)
Checked and exact: freshStart.ts:13, :32; SettingsScreen.tsx:778; AreaProgress.tsx:19; sectionRank.ts:67; xpOnly.ts:7; App.tsx:1858, :2102, :2268; practice.ts:270–274; rotationSheet.ts:289; snapshot.ts:191–199; drillMerge.ts:10; model.ts:429, :439, :461, :498; cloud/social.ts:42; progress.ts:1150–1166; SKILL-MAP §2.6, §4.5, §5.1, §5.3, D14; DA §9.7, §10.5, §11.2.

No wrong citation found. "storage/drillMerge.ts" is cited as drillMerge.ts (fine).

---

## 4. Minor notes

1. **§0.3 S8 wording** (:77): see §1.
2. **`practised` for old clients** (:553): their `practised` is `total > 0` over every bucket (N1). Accept for one release.
3. **`seq` reset.** `seq` is "stored device-local" (:541), and the DA device id lives in an IndexedDB store of its own (DA §11.2 :780). If the `seq` store is lost and the id is kept (storage eviction, a partial wipe), every later push for a day already written is ignored (incoming `seq` < stored). Keep `seq` and `devId` in the same record, regenerated together. Or make `seq` = max(last seq + 1, `Date.now()`).
4. **The fifth device** (:542) evicts by client `at` (see §3.2). It also makes the merge order-dependent: say so in `tv-snap-merge-order-free`'s scope.
5. **No zeros:** the profile line drops clauses at 0 ("streak 0" never shows); "What moved" is omitted when nothing moved; the rhythm line with 0 of 14 days falls back to the Z1 "No practice since {day}".
6. **XP-only side effects:** list the readers (§3.4).
7. **`toneturn_digest_snapshots`** (:507) projects "minutes total" from the snapshot. Use `measured_minutes`, as everything else does.
8. **Class goals' week** (§3.5).
9. **`toneturn_class_median`** (:500) is called by **members** (`m.user_id = auth.uid()`, live) and reads every classmate's rows from `current_date − 400`. Apply each classmate's own join floor, as the board does, so pre-join days never enter the class median.
10. **`put` frequency.** `put` has no rate limit (only the window). Add a soft cap (for example ≤ 300 a user a day) so a looping client cannot hammer the merge.
11. **The phase-0 text** (:406) lists "practice days and minutes, progress by area (items closed, tempo, keys, stuck items, reading/ear mix)". The phase-0 table also has the improvisation map, the Ear level, self-reported minutes and part-of-day sessions (:392–393). The text renders from `TEACHER_SEES`, so the table's text is only an example, but make it match.
12. **Header "+n"** opens Z3's rank list (:255), which arrives in phase 2 (N7).
13. **`axes` bar never backwards** (:560): "the page holds the highest `into` per rank" is per teacher device. Say whether it is cached locally (it then differs between the teacher's phone and desktop) or whether the server keeps the max in the merge.
14. **I4 eligibility** needs ≥ 2 keys in one band in the same week with ≥ 3 days each. A key session that focuses one key a week never qualifies. Fine for a conservative card, but note it with the power figure (N8).

---

## 5. What round 4 needs

1. N1 / N2: the ledger filter for `dev.min` and `practised`; `bookResult` booking under the row's kind; `piece-*` as repertoire; `tv-ledger-kind-equals-result-kind`.
2. N3: `can_read` with a live membership, no re-activation of `left`, NULL floors deny, `share_history` on leave.
3. N4: group stamps that cover every source; deterministic ties; live past days never replaced by back-fill.
4. N5: an items-group trim order; an item-row budget of its own with a staleness trim; a history push that fits the bulk cap.
5. N6: a per-field gate table, mirrored in the projection.
6. N7: phases 0–1 show course levels as friends see them; area chips from phase 2.
7. N8: I4 adjusted for tempo inside the band, with the slope scenario in the null fixture and a stated power.
8. N9: the friend-floor fields in phase 0, or the test moved to phase 1, with privacy settings honoured.
9. §3.2: state the bounds (or their absence) for item counters, tempo, ranks and `completed_at`; the catch-up path for offline days; the digest's teacher choice and stop rule.
