# Review: SPEC-TEACHER-VIEW v4, round 4 (independent)

**Date.** 2026-11-29. **Branch.** `redesign-v2`, working tree at HEAD 32a49e36 (0.150.0). The spec is uncommitted (`?? docs/SPEC-TEACHER-VIEW.md`, 818 lines). It says it was checked at 798fddaf (0.149.1). The code has moved since then (see minor 1).

**Method.**
- Read v4 in full, and round 3 (N1–N9, the §3 findings, minor 1–14, the round-4 checklist).
- Checked the code: storage/practice.ts (`book`, `bookResult`), engine/practiceTime.ts, engine/snapshot.ts, storage/snapshots.ts, cloud/snapshots.ts, cloud/cloud.ts (`syncProgress`, `toRow`, `rowCounts`), storage/sync.ts, engine/practiceLog.ts, engine/xpOnly.ts, engine/repertoire.ts, ui/App.tsx (every `recordCompletion` site, `runSync` triggers), ui/TeacherLoop.tsx, cloud/teacher.ts, cloud/classes.ts.
- Live DB, read-only, through `db-query.py`. I read function bodies in chunks (base64 `substr` of `prosrc`), `proconfig`, constraints and columns, and aggregates only. No ids or tokens were printed.
- Measured stored jsonb (`pg_column_size('…'::jsonb)` on literals, nothing written) for v4-shaped rows: units with `at` and `live`, `dev` with `kv`, `seq` and `srvAt`, item rows with array counters. Generator: scratchpad `r4gen.py`.
- Re-simulated I4 with the v4 rule exactly (scratchpad `r4i4.py`, `r4i4b.py`, `r4i4c.py`): tempo slope β from within-(key, day) centred variation pooled over the band; adjusted bias; day means; Welch; eligibility; Holm; |d| ≥ 15 ms; same-cell recurrence.

## Verdict: NOT CLEAN

v4 answers every round-3 item in the text. Several answers hold against the code and the DB:
- the N1 filter, which is exactly `measuredMsOn`;
- the N3 guards;
- the N6 gate table;
- N7;
- the N9 fields;
- the `search_path` list, which is exactly the 7 live functions.

Checking the rest against the live constraints, the live sync and the simulation found 8 issues (R1–R8). Four of them are in phase 0:
- **R1.** Self-reported and piece-coach rows never reach the server, because the live `lesson_id` CHECK refuses `:`.
- **R2.** The `completed_at` window drops legitimate rows, because results upload only at the next cold start.
- **R3.** Two double counts remain in the per-kind max.
- **R4.** Three paths still read a student's history outside the floor.

The other four:
- **R5.** The unit stamps measure what a device has downloaded, not when the unit's content changed, so the device that practised can lose. The `dev` unit is frozen at a debounced snapshot.
- **R6.** The board week is undefined when a student opens the board.
- **R7.** I4 passes per two-week pair, but the gate has no stated horizon. Over a 12-week term it flags 7–54 % of students in realistic null scenarios.
- **R8.** Size and rate: the day budget still drops areas practised that day; the item ratio is about 2.0–2.4, not 1.89; the `put` cap is in reach of normal per-take pushes.

---

## 0. Round 3: status

| Item | Status | Note |
|---|---|---|
| N1 `dev.min` filter, `practised` 5 min | **Resolved** | The filter equals `measuredMsOn` (practiceTime.ts:296–302). `STREAK_MIN_MS` is at :25, not :24 |
| N2 ledger kind = row kind | **Partly** | The repertoire-as-drills row still double counts. A legacy push next to a `kv = 2` entry breaks the per-kind path (R3) |
| N3 lockdown | **Mostly** | Guards are right against the live triggers. Class delete leaves `share_history` set; `class_vocal` and the teacher-made digest bypass the floor (R4) |
| N4 stamps, `live`, `mix` | **Partly** | The merge is order-free and deterministic: `live`, then stamp, then md5. But a stamp is a download horizon, so an offline practising device loses. The frozen `dev` unit undercounts (R5) |
| N5 sizes, trims, chunking | **Partly** | The bound is reachable now. But a two-instrument day must drop practised areas; ratios are off; the put cap is near normal use (R8) |
| N6 per-field gates | **Resolved** | Client and server both gate. Put `barHW` in the `axes` group (minor 9) |
| N7 course-level chips | **Resolved** | — |
| N8 I4 tempo adjustment | **Partly** | Per pair 0.65 % (reproduced). The horizon is not stated, and the term rates and a low-spread case fail (R7) |
| N9 friend floor | **Resolved** | The fields match live `toneturn_friends()`, and the photo follows `toneturn_privacy`. Note that league is not a friend field (minor 4) |
| §3.2 bounds, catch-up, eviction, `put` cap | **Partly** | The `completed_at` window (R2) and the cap (R8) |
| §3.3 kind table | Resolved | Deploy skew for the explicit `ear` set (minor 10) |
| §3.4 XP-only readers | Resolved | Line numbers moved (minor 1) |
| §3.5 zones | **Partly** | Board week for members (R6) |
| §3.6 UI | Resolved | — |
| Minor 1–14 | Resolved | All 14 have text |
| Round-4 checklist 1–9 | Text for each | Gaps above |

---

## 1. Issues

### R1. `log:*` rows cannot be stored: the live `lesson_id` CHECK refuses the colon (phase 0)
- **Live.** The constraint `toneturn_lesson_results_lesson_id_check` is `lesson_id ~ '^[a-z0-9]+(-[a-z0-9]+)*$'`, ≤ 40 characters. `makeLogResult` writes `log:${kind}` (engine/practiceLog.ts:35). That covers the practice log, the workout's off-app block (App.tsx:547, :4669) and the piece coach (App.tsx:4702).
- **Sync.** `syncProgress` upserts every local row the server lacks (storage/sync.ts:80–83). When the batch fails, it retries one row at a time and skips refused rows with a warning (cloud/cloud.ts:135–142). So every `log:` row is refused on every sync, forever. Live: 0 `log:%` rows. The other ids the table names (`rep-*`, `my-song-*`, `chart-comp`, `improv-*`, `tech-*` sessions) pass; `rep:*` does not exist in code (repertoire.ts:333 uses `rep-`).
- **What breaks.**
  - The kind table rows `self` and `repertoire (piece coach)` (spec :485–486).
  - "Self-reported: N min" on the teacher side (Q3, :33, :315).
  - `self_minutes_7` in `my_classes` (:575), and the `self_minutes` output of `measured_minutes` (:566).
  - The piece coach's sessions in Z2.
  - Tests `tv-log-self-reported` and `tv-piece-coach-measured` (:779) cannot pass against the real server.
  - Measured piece minutes still arrive through the ledger (`piece` → repertoire via `dev`), so only the sessions and the self-reported line are lost.
- **Also.** The spec takes piece minutes from `logMinutes`, which is `total` (:485). The server clamps `total` to 50 (`rowCounts`, cloud.ts:90–95; live CHECK `total` 1..50). Use `duration_ms`, which `makeLogResult` sets to m × 60 000 (practiceLog.ts:43).
- **Fix (choose one).**
  - (a) The phase-0 migration widens the CHECK to `^(log:)?[a-z0-9]+(-[a-z0-9]+)*$`. Then state what happens to the backlog. Every old `log:` row in every local history uploads on the next sync, with `created_at` = now. Under the R2 window those rows are ignored by teacher readers. Say whether that is intended (pre-join anyway) and whether they now also count for the student's other devices (`rebuildProgress`).
  - (b) Carry self-reported minutes in `dev[id].self` from the ledger's `offapp` buckets (they are already there, practice.ts:257), and drop `self` from the row helper.
  - Either way: add `tv-log-row-accepted` (or `tv-dev-self-minutes`) against the real constraint, and take piece minutes from `duration_ms`.

### R2. The `completed_at` window rejects legitimate offline and late uploads (phase 0)
- **Spec.** A row whose `completed_at` falls outside [server `created_at` − 3 d, + 1 h] is ignored by every teacher reader (:512, :546). Such a row then also marks no practice day (:530).
- **Real client sync.** Results upload only through `runSync`: once when the user and settings load (App.tsx:747), and after a path-lesson recap (App.tsx:4302).
  - Technique, improvisation, repertoire, Encore and log rows written from other screens wait for the next cold start.
  - A student who practises on Monday evening and next opens the app on Friday uploads Monday's rows with `created_at` = Friday. That is 4 days, so they are ignored.
  - Students who practise every 4+ days, the "No practice for N days" population, lose every non-lesson row.
  - Live: 1 of 42 rows already arrived 5.2 days late, from the owner's own two accounts.
- **What breaks** (the snapshots' `dev` still marks the day, so practice days mostly survive):
  - the sessions and part of day in Z2;
  - the row side of the minutes;
  - the clean count;
  - **I12 "not started"** for a lesson, topic or piece assignment that was done. The teacher's one-tap reminder then goes to a student who did the work;
  - the Review list's minutes.
- **The `+ 1 h` side** is already enforced more strictly by the live CHECK `not_in_future` (`completed_at ≤ now() + 5 min`).
- **Fix.**
  - Scope the guard to what it protects: **board weeks and goals**. There, a row counts in a week only if its `created_at` is ≤ the week's end + 1 day, so nothing can be back-dated into a closed board.
  - Every other teacher reader accepts `completed_at` within [`created_at` − 30 d (or the 90-day history window), `created_at` + 5 min], and still floors by day.
  - Student side, same phase: upload results soon after they are written, not only at a cold start. Debounce 15 s after `recordCompletion`, flush on `pagehide`, like the drill items (App.tsx:670ff).
  - Tests: `tv-completed-at-late-upload-kept` (a 5-day-late row counts for practice days and "started"), and `tv-board-backdate-closed-week`.

### R3. Two double counts remain in the per-kind max
- **(a) Repertoire practised as drills.** App.tsx:2580–2592 records `repResult(…, xpCounted = true)` after a drill run opened from a repertoire item.
  - `bookResult`'s `xpCounted` branch sets `durationMs = takeRun() + tail` (practice.ts:262–268).
  - `takeRun()` is the run's drill takes, which `bookDrillTake` already booked under ledger `technique` (practice.ts:236).
  - The row is `repertoire` (`rep-*`). With `kv = 2`: technique = max(dev N, res 0), repertoire = max(dev tail, res N + tail). That is about **2N**.
  - The v4 fix moves only the tail (:494). `tv-ledger-kind-equals-result-kind`, phrased as "the bucket the result's lap lands in" (:504), passes while this double counts.
  - Fix, choose one:
    - give this row no duration (`durationMs` from the tail only, so it reads as unknown, or null);
    - or book the run's takes under the row's kind: `bookDrillTake` takes the context kind `song` when opened from repertoire.
    - Restate the test: the buckets of **every** ms in the row's `duration_ms` (run + tail) map to the row's kind.
- **(b) A legacy push next to a `kv = 2` entry.** The per-kind path runs "when every `dev` entry of day d has `kv = 2`" (:525). It does not look at `legacyMin`.
  - Device B on an old client pushes `legacyMin` (improvisation booked as `lesson` → ear) and uploads its `improv-*` rows. Device A, updated, pushes `dev` with `kv = 2`.
  - Ear takes max(dev_A, legacy_B), improv takes max(dev_A, res_B), so B's improvisation minutes count twice.
  - In the other direction, max(dev_A, legacy_B) per kind undercounts two devices' time.
  - Fix: the per-kind path also requires `legacyMin` to be absent for the day; otherwise use the day-total path. State that the day-total path undercounts in that mixed-device case, which is accepted for one release.
- **Minor, same area.**
  - The Row kind → Ledger kind table (:496–502) has no row for `other`, `games` or `self`.
  - Ids like `placement`, `review`, `weekly-puzzle` and `runs-workshop` (live `placement`: 1 row) must be in the explicit `ear` set. Otherwise they land in `other`, and their lap is in ledger `lesson` → ear.
  - Name them, or say the test enumerates every call site's id.

### R4. Remaining reads outside the floor (N3 follow-up)
The N3 guards match the live triggers:
- `enroll_on_leave` sets `left` only when no class of that teacher remains;
- `enroll_on_join` re-activates only `left` rows;
- `teacher_set_student` writes `p_status` unchecked today, so the guard is needed;
- `can_read` = non-left + current membership + non-NULL floor closes the class-delete path too. `enroll_on_class_delete` sets `left`, and a cascade leaves no membership.

Three paths are not covered:
- **`toneturn_class_vocal`** (live, used by Classes.tsx:228 through cloud/classes.ts:158). It returns every current member's vocal metrics over 30 days from `lesson_results`, with no join floor and no `can_read`. A student who joined yesterday shows a month of pre-join singing. It is not in the phase-0 list (:561–588). Floor it, or drop it with the TeacherCard and revoke it (old clients call it).
- **The teacher-made digest** (:587). The teacher creates the link and so holds the token. The live digest reads 7 days (days, sessions) and **30 days** (`mastered`) with no floor, and `toneturn_digest_snapshots` has none stated (:588). So a teacher can read pre-join practice through their own link. Every digest set must apply `join_floor(teacher, student)`.
- **`toneturn_enroll_on_class_delete`** (live) sets `left` but not `share_history = false`. A student whose last class with that teacher was deleted, and who later re-joins, still shares the gap months. Q5 says sharing resets when the student leaves. Reset it here too, and test `tv-share-history-reset-on-class-delete`.

The digest model also needs:
- **A two-argument `can_read`.** `toneturn_digest(p_token)` is anon-callable, so `auth.uid()` is NULL. "The link dies when `can_read` stops" needs an internal `toneturn_teacher_can_read(p_teacher, p_student)`. The spec defines only `(p_student)` with `auth.uid()` (:568). As written, every digest is dead.
- **The key.** Live `digest_links` has `UNIQUE (user_id)`, and `link_create` upserts `on conflict (user_id)`. With teacher-made links the key must become `unique (teacher, student)`. Otherwise teacher B's link silently replaces teacher A's. Say which column `user_id` becomes.
- **The old function.** Drop the 0-argument `toneturn_digest_link_create()`. Old student clients (`createDigestLink`, cloud/teacher.ts:192) would otherwise still create student-owned links.

Smaller (minor 6):
- `toneturn_class_comment` lets a teacher comment on a left student's submission. Require `can_read`.
- The `my_classes` `done` count includes completions from before the join.
- The teacher device's cached pages of a former student should drop when the roster no longer lists them (§5.4 "cached data stays").

### R5. Unit stamps are download horizons, not content times; the `dev` unit is frozen at a debounced snapshot
- **The stamps** (:635–637).
  - `itemsAt` is "the newest drill-item `updated_at` the device has merged", a server time (drillSync.ts:69–114).
  - `profAt` uses "the synced settings row's `updated_at`". Live that is `toneturn_profiles.updated_at`, touched by a trigger on **any** profile update: tz at sign-in (cloud/social.ts:42), rating, `course_levels`, nickname. Also, `pullSettings` reads only `settings` (cloud.ts:162), so the client does not have the stamp today.
- **What goes wrong.**
  - Device A practises area S offline on day d, and its live unit includes the new state. Device B is online that day without practising. Its live unit lacks A's change but has a newer stamp, because B pulled something more recent.
  - B wins: rule 1 ties (both live), rule 2 picks B.
  - When A comes back, its catch-up re-sends the stored record with the old stamp and loses again. Day d shows the area as it was before the practice, permanently.
  - Merge order does not matter (deterministic), but the winner is wrong.
- **Fix.**
  - Stamp each unit by its **content time**: the newest change time of that unit's own sources, local changes included. For an area, the max over its items of the last history or pass entry. For the profile, the newest result or setting that feeds it. Once synced this is equal on every device. A device with unsynced practice has the newer stamp.
  - Or, as rule 1b: a unit from a device whose `dev` shows practice in that area that day beats one from a device that did not.
  - This also gives the trim step "(5) areas, oldest stamp first" (:665) a meaning. Today every area of one push carries the same device-wide `itemsAt`, so that order is undefined.
- **The frozen `dev` unit.**
  - `recordSnapshot` runs 4 s after each booking (storage/snapshots.ts:117–132), with no flush on `pagehide`. Closing the app within 4 s of the last take loses that booking from the stored record.
  - v4 forbids recomputing past days on a re-push (:648).
  - The ledger is device-local and grow-only per day, so the `dev` unit (min, practised, kv) can and should be recomputed from the ledger on every re-push and catch-up (new `seq`). Only the area, global and profile units stay frozen.
  - Also flush the recorder on `pagehide`.
  - Test `tv-repush-dev-from-ledger`.
- **Minor.**
  - `mix` "from the row 7 days earlier" (:638) needs a fallback: the latest row ≤ d − 7, else null.
  - Carry-forward reads rows before `p_from` and before the floor. Say that only the carried unit is used, and give a look-back bound.

### R6. The board week is undefined for students, and the old signature is not stated (phase 0)
- **Spec.** `toneturn_class_board(p_class, p_tz, p_week_start)`: "the teacher's client passes its zone and `weekStart`" (:577). Goals are keyed by the teacher-week start (:578).
- **Live.** Members call the board too (live `class_board` serves `teacher` and members). A student's client knows neither the teacher's zone nor their `weekStart`. If the student passes their own:
  - a remote student sees a different week from the teacher;
  - the goal row (teacher week) does not line up.
- **Fix.**
  - Store `week_tz` and `week_start` on `toneturn_classes`, written by the teacher's client at create and settings time, re-written when they change.
  - The board and the goals read the stored values for every caller and ignore the caller's arguments.
  - Keep the 1-argument form as a wrapper for old clients, or drop it and say old clients lose the board for one release.
  - Test `tv-board-member-same-week`.

### R7. I4: the null gate has no horizon; over a term, and with flat tempi, it fails
Re-simulated with the v4 rule exactly. Scenarios follow round 3: 9 cells in 3 bands, 4–6 practice days a week, 12–20 takes a cell on 3–4 days.

| Scenario | 2-week pair (N = 4 000) | Any pair in 12 weeks (N = 2 000) |
|---|---|---|
| A. Null, take SD 15, day SD 10, fast +25 | 0.00 % | 0.00 % |
| B. Null, take SD 20, mid +10, fast +25 | 0.00 % | — |
| C. A + 1.0 ms/♩ slope, keys at 125 / 140 / 155 (adjusted) | **0.65 %** (spec quotes 0.57 %) | **7.0 %** |
| C unadjusted (check) | 6.62 % | (round 3: 50.7 %) |
| D. A + rushing that starts at ♩140 (+1.5 ms/♩ above), same tempi | 0.95 % | **10.9 %** |
| E. C with within-(key, day) tempo SD 2 ♩ (a fixed assigned tempo) | **7.35 %** | **53.8 %** |
| E with SD 3 ♩ | 1.90 % | — |

**Variants:**

| Variant | Result |
|---|---|
| C, **3-week** recurrence | 0.25 % over the term |
| D, 3-week recurrence | 0.85 % over the term |
| E + spread guard (no I4 in a band whose pooled within-(key, day) ♩ SD < 3) | 0.00 % per pair |
| Round 3's ± 8 % tempo match with keys at 125 / 140 / 155 | 0 % null, but also 0 % power (nothing is ever eligible). Not useful |

**Power** (2-week pair, N = 2 000):

| Effect | No slope | With slope |
|---|---|---|
| +25 ms | 8.1 % | 9.7 % |
| +40 ms | 36.3 % | 31.3 % |

These match the spec's stated figures (:408). Power under the 3-week recurrence: see the note at the end of §1.

**What this shows.**
- The fix works per pair for the stated slope.
- The gate does not say per what (:401–404). A teacher sees I4 over a term, and the term rate is the one students experience.
- The slope estimate needs within-day tempo spread. A student holding an assigned tempo, the most common teacher-assigned case, gives a near-zero spread and a noisy β, and the adjusted rule then flags more than the unadjusted one.
- A non-linear "breaks above ♩X" profile, which the owner has reported ("fingering breaks at tempo"), is not removed by a linear β.

**Fix.**
- State the horizon: ≤ 1 % of students **over a 12-week term**.
- Add scenarios D and E to `tv-ins-i4-null`.
- Add the spread guard: no I4 in a band whose pooled within-(key, day) ♩ SD is < 3, or whose β standard error exceeds a stated bound.
- Require **3 consecutive weeks** (same cell and sign) instead of 2.
- Restate power under the final rule in `tv-ins-i4-power`, and say plainly that I4 is rare.

### R8. Size and rate: practised areas are still dropped, the item ratio is off, and the `put` cap is near normal use

**Measured** (v4 shapes, `pg_column_size` on literals):

| Row | Text | Stored | Ratio |
|---|---|---|---|
| Day push, keys only, realistic (1 stuck, map 20, 2 findings), no `axes` | 3 542 | 5 736 | 1.62 |
| Same with phase-2 `axes` | 4 055 | 6 532 | 1.61 |
| Day push, keys + Ear, heavy (3 stuck, map 40, 5 findings) | 6 746 | 10 780 | 1.60 |
| Day push, keys + guitar + Ear, heavy | 8 243 | 13 180 | 1.60 |
| Day push, all 26 sections + Ear + lick | 11 176 | 17 924 | 1.60 |
| Merged, keys + guitar + Ear, 4 `dev` × 10 findings | 12 017 | 19 044 | 1.58 |
| Merged, all, 4 `dev` × 10 findings | 14 979 | 23 788 | 1.59 |
| Merged, all, after every trim step (1)–(6) | 2 517 | 4 172 | 1.66 |
| Item push, 30 items, 1 device (array counters) | 3 691 | 7 274 | **1.97** |
| Item push, 40 items, 1 device | 4 907 | 9 650 | 1.97 |
| Item merged, 30 items × 4 devices | 8 073 | 19 134 | **2.37** |
| Item merged, 40 items × 4 devices | 10 644 | 25 354 | 2.38 |
| Item merged, 30 × 4 + `diag` / `fg` | 11 003 | 23 418 | 2.13 |

**What holds.**
- The merged day bound is reachable, because areas are droppable.
- The item bound (30 KB) is reachable by the server trim.
- The trim order keeps stuck, assigned and open-with-takes items first and never trims by lowest `c` (:666).
- History chunking (≤ 4 calls of 256 KB) fits: about 3.7 KB × 90 day rows is 2 calls.

**What does not.**
- **Day push budget.** A two-instrument-course student who practises both on one day pushes about 8.2 KB of text. After trim steps (1)–(4) (findings, map, ladder and `channelsBy`, stuck beyond 2) it is still about 5.9 KB, over 4.6 KB. So step (5) drops **areas practised that day**. They then "carry forward" from an older row, and the teacher sees yesterday's state for today's work.
  - The per-push budget is stricter than needed. Units are one winner per area, and only `dev` multiplies with devices. A push can be about 8 KB of text (≈ 13 KB stored) and still merge under 15 KB once the server trims other devices' findings.
  - Fix: raise the push budget to ≈ 8 KB of text, or make step (5) "areas with no item touched **today**, least recently touched first; never an area touched today". Restate `tv-snap-size-two-courses` (:671), which as written (≤ 7.7 KB stored) fails at the measured 10.8–13.2 KB unless practised areas are dropped.
- **Item ratio.** Array counters are 1.97 per push and 2.13–2.38 merged, not 1.89 (:661, :666). jsonb stores each small int as a numeric. A 10 KB text push is about 20–24 KB stored: still under the 32 KB CHECK, but say so. The merged bound needs the server trim from about 50 items × 4 devices.
- **`put` cap vs per-take pushes.**
  - `recordSnapshot` fires 4 s after every ledger commit (snapshots.ts:117–132), and `bookDrillTake` commits on every take (practice.ts:236). A key session with a take every 10–15 s pushes 4–6 times a minute: about 240–360 puts per practice hour.
  - The 300-per-UTC-day cap (:584) is reached by the owner's own normal day (≈ 55 min). Then today stops updating on the server until tomorrow's yesterday re-push.
  - If `item_day_put` shares the counter ("the same … rates", :586), it is reached in half the time.
  - Fix: coalesce on the client (at most one `put` per row per 60 s, plus a flush on `pagehide`). Keep the server cap as a backstop, and state whether day and item calls share it.
- **`put_many` units.** Say that 256 KB means request text, and whether the 4 calls are per function or shared.

### Note on power under a 3-week recurrence
Power with 3 consecutive weeks (same cell and sign), no slope:

| Effect | One 3-week window (N = 1 500) | Any window in a 12-week term (N = 600) |
|---|---|---|
| +25 ms | 2.1 % | — |
| +40 ms | 21.1 % | 74 % |

The adjustment with a 2-week recurrence and the spread guard alone gives 3.9 % over the term under C, which is not enough.

The trade-off: 3 weeks cuts the term null to ≤ 0.85 % (C, D), keeps a persistent 40 ms key effect visible within a term (74 %), and makes a 25 ms effect very rare. That fits a conservative card. The owner may prefer the 2-week rule with a stated term false-flag rate of about 7 %. Either way, the spec must state the choice.

---

## 2. Verification by topic

### 2.1 Device minutes (N1)
- `dev.min[k]` = buckets with `q ≠ 'offapp'` and `kind ≠ 'tool'` grouped by `minuteArea`. This is exactly `measuredMsOn` (practiceTime.ts:296–302).
- A bucket of kind `offapp` always has q `offapp` (`defaultQuality`, :66; `bookResult` :257).
- `practised` = `measuredMsOn ≥ STREAK_MIN_MS` (:25) is the streak rule, so a 16-second open is not a practice day.
- Correct, apart from the frozen record (R5).

### 2.2 `bookResult` kind booking and the `kv` path
- **Lessons, vocal, improvisation, `chart-comp`, `my-song-*`:** after the fix, the lap and the row share a kind, and the per-kind max neither double counts nor undercounts within one device.
- **Several new devices:** Σ dev vs Σ res per kind is right.
- **Remaining:** R3 (a) and (b).
- **Days before the update** (`kv` absent): the day-total max cannot double count. It undercounts only when one side misses a device.
- **Cross-midnight laps** are booked to the lap's day in the device zone, while rows use `profiles.tz`. That is accepted travel skew; say so in §4.2.

### 2.3 N3 lockdown
Covered in R4. The guards (non-left, current membership, NULL floor denies, `coalesce(floor, 'infinity')`, no teacher re-activation, reset on leave) are right against the live `teacher_set_student`, `enroll_on_leave`, `enroll_on_join` and `enroll_on_class_delete`. No function lets a teacher remove a member, so leaving is always the student's act or a class delete.

Minor (minor 6):
- `join_floor` = NULL when there is no membership **regardless of** `share_history`. State the precedence; today it reads "NULL … With `share_history`, the cutoff date" (:567).
- The join day is included whole, so the hours before the join that day are visible. Say so.
- Moving from class A to class B of the same teacher loses A's history ("current earliest"). Say so.

### 2.4 N4 merge
- Per unit: `live`, then stamp, then md5 of canonical JSON. That is a total order, so the merge is order-free and deterministic for ≤ 4 devices without eviction or trim.
- Old-client pushes never win a unit. Good.
- `mix` computed by the server from `chTakes`: good, with a fallback row (R5).
- Correctness of the winner: R5.

### 2.5 N6 gates
- The client gates the push and the server gates the projection, per group (:436–453). Right.
- `teacherSeesSeen` lives in `profiles.settings`, which `pushSettings` overwrites whole (cloud.ts:153). A stale device can lower it. That is the safe direction; say so.
- Add `barHW` to the `axes` group.

### 2.6 N9 phase-0 friend floor
- The fields equal live `toneturn_friends()` minus the named exceptions.
- The photo rule mirrors it: `avatar_photo` and `toneturn_privacy(…, 'photo') in ('friends', 'everyone')`. Under-16s get `none` through `toneturn_is_young`.
- Also AND `avatar_photo` (the spec names only the privacy part) and honour `photo_held`.

### 2.7 Server bounds
- `completed_at`: R2.
- `seq` = max(last + 1, now) in one record with `devId`: sound.
- Eviction by `srvAt`: sound against a forged `at`. It still drops the evicted device's minutes (not grow-only), which is stated out of scope.
- The `put` cap: R8.

### 2.8 Digest, `class_median`, `search_path`
- **Digest:** R4.
- **`class_median`:** the per-classmate floor is right. But with `share_history` the floor is the cutoff, so a classmate's history that was shared with the teacher only enters a median that classmates see. Use the membership floor (without `share_history`) for the median (minor 7).
- **`search_path`:** the 7 functions listed (:581) are exactly the live definer functions without `search_path=""`.

### 2.9 Phase plan
- Coherent overall: phase 0 truth and privacy, then IA, detail, insights, device-measured.
- **Phase 0 is shippable on its own once R1, R2, R4 and R6 are fixed.** Two blockers for old cached teacher clients, which the spec promises to handle for one release (:747–752):
  - `class_detail` returns submission `created_at` as null (:574). Old TeacherLoop sorts with `y.createdAt.localeCompare(…)` (TeacherLoop.tsx:492), which **throws on null**, and renders `new Date(null)` = 1970 (:418). Return the day as `created_at` (`'2026-11-28'` sorts and parses), or list the crash.
  - `class_board`'s new signature: R6.
- `toneturn_item_days` and its put functions are in the phase-0 migration table (:586), but the build plan puts item-day rows in phase 2 (:781). Say which. Creating the empty table in phase 0 is fine if stated.

---

## 3. Minor notes

1. **Citations moved.** HEAD is now 0.150.0, and progress.ts changed by 67 lines.
   - progress.ts: :1351 → 1412; :1510 / :1513 / :1530 / :1545 → 1571 / 1574 / 1591 / 1606; `bookGameRun` callers at 1033 / 1226 / 1246, not :1150–1166.
   - App.tsx: :2102 → 2109; :4887 → 4894; :4960 → 4967; :2364 / :2585 → 2371 / 2592; :4694 → 4702.
   - `STREAK_MIN_MS` is :25.
   - Re-base on HEAD or cite by symbol.
2. Kind table: `rep:*` does not exist (repertoire.ts:333 uses `rep-`). Remove it or mark it "none today".
3. `tv-kind-parity-sql` needs the full list of non-catalogue ids that reach `recordCompletion`: `placement`, `review`, `weekly-puzzle`, `runs-workshop`, the vocal levels, `checkpoint-tech` (R3).
4. **League** is not a `toneturn_friends()` field. It is the student's own cohort (`toneturn_league`). Showing it is fine, but name its source (the current UTC-week tier) rather than calling it a friend field. Likewise, `week_xp` in `my_classes` is a rolling 7 days, while the friend list uses a calendar week in the viewer's zone. The header says "This week". Pick one definition.
5. `class_detail` "students gain `joined_at`" (:574): return the date, not the time (exact times are a named exception).
6. R4's smaller items: `class_comment` needs `can_read`; the `done` count's pre-join completions; drop cached former students; the `join_floor` precedence; the join-day hours; the class move.
7. `class_median` with `share_history` (§2.8).
8. Licks (`lick:` items, area `lick`) have no course. Say which `(day, course)` item row holds them.
9. Put `barHW` in the `axes` gate group, and in the projection whitelist by phase.
10. **Deploy skew of the explicit `ear` set.** A lesson added in a client release without a migration lands in SQL `other`, while the client says ear. Keep `ear` as the SQL fallback and enforce the explicit set only in the client test, or version the kind table and check the deployed list in CI.
11. `+ 1 h` on `completed_at` is weaker than the live `not_in_future` CHECK (+5 min). Cite that instead.
12. "Unsynced days older than 2 days" (:678) needs a local acknowledged marker per day (the last `seq` the server accepted). Say where it is kept.
13. The Ear **level** per area (in the profile unit, phase 0) comes from the same ratings as the excluded Ear rating. State that per-area levels are progress by area, not the excluded rating, so `tv-disclosure-exact` and the Q4 exception do not conflict.
14. The digest's `mastered` "closed item names" (:587): the server has ids. The anon digest page maps them to names on the client. Say so.

---

## 4. What round 5 needs

1. R1: `log:` rows accepted (CHECK widened, backlog stated) or self minutes via `dev`; piece minutes from `duration_ms`.
2. R2: the back-date guard scoped to board weeks and goals by `created_at`; a wide window for history readers; prompt result upload; the two tests.
3. R3: the repertoire-drills row fixed; a test over the whole duration; the per-kind path requires no `legacyMin`.
4. R4: `class_vocal` floored or dropped; the digest floored on every set; a 2-argument `can_read`; `unique (teacher, student)`; drop the 0-argument `link_create`; class delete resets `share_history`.
5. R5: content-time stamps (or the practised-device rule); `dev` recomputed from the ledger on re-push; a `pagehide` flush.
6. R6: the class stores the board zone and week start; old signature stated.
7. R7: a term horizon; scenarios D and E; the spread guard; 3-week recurrence; restated power.
8. R8: a day push budget that keeps today's areas; corrected ratios; client coalescing of `put`; `put_many` units.
9. §2.9: the old-client `created_at` crash; `item_days` phase.
