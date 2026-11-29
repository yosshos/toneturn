# Review round 7: SPEC-TEACHER-VIEW v7 (commit 5a29f93f)

**Reviewer:** independent. No spec or code was edited.

**How it was checked.**
- Read v7 cold. Read round 6 only to confirm its R1–R4 and its 19 minor notes.
- **Code on HEAD 5a29f93f:**
  - engine/practiceTime.ts (`PracticeLedger`, `measuredMsOn`, `STREAK_MIN_MS`) and storage/practice.ts (where the ledger is stored);
  - storage/progress.ts (`practiceDays`, `streakOf`, `applyGameRun`, `drillLock`, `putProgress`, `recordCompletion`), storage/sync.ts (`rebuildProgress`), cloud/cloud.ts (`syncProgress`, `pushSettings`), engine/xpOnly.ts;
  - cloud/snapshots.ts, storage/snapshots.ts (`recordSnapshot`, `installSnapshotRecorder`);
  - engine/stats.ts (`ShareStats`, `canSeeActivity`), ui/Friends.tsx, ui/Compare.tsx, engine/ranks.ts, i18n `leagueTiers`.
- **Live DB, read-only** (`db-query.py`), catalog and aggregate queries only, with no ids, emails or tokens printed:
  - the signatures, return types and `proconfig` of every function the spec replaces;
  - the bodies of `toneturn_streak`, `class_board` and `class_settings`;
  - every function that calls `week_measure` or `toneturn_streak`, or reads `progress_snapshots`;
  - the columns of `progress_snapshots`, `digest_links`, `class_members`, `teacher_students`, `classes` and `leagues`;
  - aggregates: 8 snapshot rows from 3 users, all v1-shaped; 3 profiles with `course_levels`, 1 of them pp–ff.
- **Other specs:**
  - SPEC-PROGRESS-MODEL **v2** (91a44226): §2.3, §2.10, §4.4, §6.13, §6.14, §10.2, §10.3, §13 A-TV-1;
  - SPEC-DAILY-ALLOCATION (HEAD) §9.7, §10 and §11.2;
  - SPEC-DIAGNOSTIC-FEEDBACK §5.5, §9 and Appendix A;
  - SPEC-SKILL-MAP v7 D10 and D12. That file is on disk but untracked on HEAD.
- **I4 re-simulated independently.** The script is scratchpad `r7rev_i4.py`. It was written from the v7 §3.3 text, not from `r7_i4.py`, `r6rev_i4.py` or `i4sim.py`:
  - its own generator, Welch test and incomplete beta, with seed 23+;
  - nulls A–I re-implemented;
  - 13 new adversarial nulls;
  - 9 power cases.
  
  The outputs are `r7rev_out.txt` and `r7rev_out2.txt`.

## Verdict: NOT CLEAN

**What holds.**
- **Round 6 R1 (the legacy `snapshot_put`).** The live `toneturn_snapshot_put(p_day date, p_data jsonb) returns void` has `search_path=public`. Replacing it in place and adding a 3-argument overload is sound. PostgREST resolves the overloads by argument names (`cloud/snapshots.ts` sends `{p_day, p_data}`).
- **Round 6 R2 (the board floor).** `class_floor` is per class and never uses `share_history`. Both the board and the goals use it. The live `class_board` computes goal progress itself, and `class_settings` only writes the goal rows, so the cells are consistent.
- **Round 6 R4 (I4).** **The I4 numbers reproduce** under an independent build (table below):
  - nulls A–I are 0.00 % per term;
  - +40 ms term power under full coverage is 57.8 % (author 59.8 %);
  - every coverage row is within noise.
- **Round 6 minors 1–19** are applied in the text. Minor 15 is confirmed in code (`tests/rebuildKeepsLocal.test.ts` exists, and `rebuildProgress` keeps `local`).
- **Round 6 R3 (device id) is fixed only in intent.** The mechanism it names does not exist in the ledger. See R3 below.

**Four blockers:**
- **R1.** PM v2 hides the effort line from friends **and teachers** unless the student shares activity. TV v7 shows XP, streak and league to every teacher, and its disclosure says friends see them. The two specs contradict each other, and the disclosure becomes false.
- **R2.** TV v7 was aligned to PM **v1**. PM v2 (committed before TV v7) changed the `course_levels.a` shape to `AreaRec` and amends TV through A-TV-1. None of that is in TV v7.
- **R3.** The R3 "ledger watermark" counts "bookings after `wm`", but the ledger has no booking times: it is `day → bucket → ms`. As written it cannot be built. A naive build double-counts the id's creation day.
- **R4.** The new server streak drops game rows, while the client streak counts them (and drops `log:piece`, which the server counts). "That matches the client rule" is false, so `tv-server-streak-matches-client` cannot pass and friends see a different streak than the student.

---

## Blockers

### R1. The effort line: PM v2 gates it by `canSeeActivity` for friends **and teachers**; TV shows it to every teacher (phase 0–1, privacy and disclosure)

**Evidence.**
- **PM v2 §4.4:** "The friend / teacher line follows slide 7, **and only when `canSeeActivity`** (stats.ts:886) allows it."
- **PM v2 §6.13:** "Effort line: Only when `canSeeActivity(share)`; with the default `'levels'`, the line is not shown". PM §10.3 adds: "`'levels'` (default): `course_levels` visible, activity hidden".
- **Code.** stats.ts:884–886 sets `DEFAULT_SHARE = 'levels'` and `canSeeActivity = s == null || s === 'activity'`. Compare.tsx:176 and :317 already gate XP on it.
  - Today the Friends list still shows every friend's `week_xp` and streak (Friends.tsx:228–236), so "friends see XP" is true **only until PM ships**.
- **TV v7:**
  - §0.1 R2: "Every enrolled teacher sees XP, streak and league".
  - §3.2 line 3 shows the public-profile line unconditionally ("XP and streak are friend fields").
  - §4.3 `my_classes` serves `week_xp`, `total_xp` and `streak` with no share check, but passes `course_levels` "under the student's `shareStats`".
- **TV's own floor rule (§4.1)** says: "A field the student hides from friends (…) is hidden from the teacher too". Under PM v2, the default student hides XP and streak from friends, so by that rule the teacher must not see them. By R2, the teacher does.
- **The phase-0 disclosure** reads "Your teacher sees what friends see (XP, streak, league, …)". After PM, that sentence is false for every student on the default setting. That is the class of bug P2 was opened for.
- **A related inconsistency.** In phase 2, per-area Levels reach the teacher through `axes` (gate 2) with no share check. Yet `course_levels` is hidden under `'nothing'`. So the teacher sees the area levels and not the course level derived from them.

**Fix.** This needs one owner sentence, because TV R2 is an owner ruling.
- **Either** the teacher is an explicit exception: TV keeps R2.
  - PM §4.4 and §6.13 get an amendment ("friend line only; the teacher line ignores `shareStats`").
  - The disclosure stops saying "what friends see" and says "XP, streak and league, even when hidden from friends".
  - `course_levels` for the teacher also ignores `shareStats`, to match `axes`.
- **Or** TV follows PM: `my_classes` serves `week_xp`, `total_xp`, `streak` and `league` only when the synced `settings->>'shareStats'` permits activity (`profiles.settings` is server-readable).
  - §3.2 line 3 is hidden otherwise.
  - The disclosure is rendered per the student's setting.
  - R2's row is reworded.
- Add the test `tv-profile-line-share-stats` for whichever rule is chosen.

### R2. TV v7 is aligned to PM v1; PM v2's shapes and amendment A-TV-1 are missing (phase 0 reads, phase 2 build)

**Evidence.**
- TV header and §8: "aligns the spec with SPEC-PROGRESS-MODEL v1 (PM, commit d60dafa0)". PM v2 is 91a44226, committed before TV v7, and it lists TV v7 among its inputs.
- **`course_levels` shape.**
  - TV §0.1 gives `{<course>: {l: 0..8, a: {<axis>: 0..8}}}`.
  - PM v2 §2.10 / §10.2 give `{course: {l?: 0..8, u?: date, a: {axis: AreaRec}}}` with `AreaRec = {l?, i?, p?, v?, u?}`.
  - A teacher client built from TV that reads `.a[axis]` as a number gets an object. TV §8 explicitly says "`.a` is also available".
  - `l` is **optional** in v2: PM §2.3's "First steps" fallback writes no `courseHW`. TV says "Any non-v2 value hides the chip", but it never says what an absent `.l` shows.
- **A-TV-1** (PM v2 §13, §10.3) amends TV:
  - `axes` = `AreaRec` keyed `<course>:<axis>`, **replacing `area[<course>:<section>]` for levels**;
  - `axes.level` → `l`, `into` → `i`;
  - `barHW` = max `i` per (area, level);
  - "Moved up" reads `AreaRec.u`;
  - TeacherLoop's assign labels use "Stage".
  
  TV v7 still has the old shapes:
  - `axes` inside `area[<course>:<section>]` (§4.4 table);
  - the bounds `axes.level` 0–8 and `into` ≤ 0.95 (§4.2);
  - `barHW[area:tier]` (§4.4);
  - "What moved" computed from level changes (§3.2).
  
  A phase-2 build cannot satisfy both specs.
- **Citation drift.** TV §0.2 minor 6 cites "PM §10.2 step 4 wipes old marks". In PM v2 the wipe is step 3, the cleaner is step 2, and step 4 is `toneturn_league()`.
- **Vocabulary that PM v2 retires** still appears in TV:
  - "Ranks are prominent" (Q4; PM §1.1 retires "Rank");
  - item status "closed / almost" (§4.1 Area progress, and the disclosure's "items closed"; PM P7: "near" / "קרוב");
  - "an RL level open" (I6) and "the RL levels open" (§4.4 `open`). PM D1 says a drill-family position is a "Stage".

**Fix.**
- Re-baseline TV on PM v2:
  - `course_levels` = v2 with `AreaRec`, `.l` optional;
  - state the chip for `.l` absent: "First steps" if `.a` has any area, else no chip, matching PM §6.13's friend card.
- Apply A-TV-1 throughout §3.2, §4.2 bounds (`l` 0–8, `i` ≤ 0.95), §4.4 (`axes` keyed `<course>:<axis>` as its own unit, with `barHW` on `i`) and "What moved" (`u`).
- Fix the step citation and the vocabulary. Rename `tv-course-levels-v2-only` to assert the `AreaRec` shape.

### R3. The ledger watermark cannot be built as written; a naive build double-counts the creation day (phase 0, double counting)

**Evidence.**
- **The spec (§4.4):** "Each id stores `wm`, the ledger's latest booking time when the id was created. Under that id `dev[id].min` counts only bookings after `wm`."
- **The ledger has no booking times.** `PracticeLedger.days` is `Record<day, Record<bucketKey, ms>>` (practiceTime.ts:148–160): an aggregate per day and bucket. `booked` is a list of session ids with no time. So "bookings after `wm`" cannot be selected.
- **Whatever a builder does, it fails somewhere.**
  - A build that skips only past days, and recomputes the **creation day** in full under the new id, counts that day twice. The old id's entry for the day stays in the row: entries are ≤ 4 and evicted only at a fifth, and `dev(d,k)` = Σ over entries.
  - This is the common case. DA §11.2 keeps the id in IndexedDB, while the ledger is in localStorage (practice.ts:41). Losing one store without the other is exactly what regenerates the id, often on a day with practice.
  - `tv-new-devid-no-double` checks only "every **past** day's folded minutes", so it passes while the creation day doubles.
- **A silent loss.** "Days before the id's creation day are never pushed under it." When the old record is unreadable, the spec marks those days acknowledged. Any day the old id never synced (an offline device) is then lost for good. The safe direction, but unstated.

**Fix.**
- Make `wm` a **per-bucket baseline**: at id creation, store `base = ledger.days[creationDay]`, a copy of the bucket map.
- Under the new id:
  - `dev[id].min(creationDay)` = Σ over buckets of max(0, ms − base[bucket]);
  - later days are counted in full;
  - earlier days are never pushed under it.
- `practised` keeps the whole-day rule. It is OR-merged, so it cannot double.
- Extend `tv-new-devid-no-double`: the creation day's folded minutes equal the ledger's day total, with the old entry present.
- Say in §4.4 that days the old id never synced are dropped (an undercount), or push them under the new id when the old `ackSeq` proves they were never accepted.

### R4. The new server streak excludes game rows, which the client counts; "matches the client rule" is false (phase 0, wrong numbers)

**Evidence.**
- **TV §4.3 and §8:** the results branch of `toneturn_streak` and `practised_on` counts "a measured row (kind not `reward`, `self` or `games`), or a `dev.practised` day … That matches the client rule". `tv-server-streak-matches-client` asserts it.
- **The client streak** (`practiceDays`, progress.ts:1587–1595) counts:
  - every history row except XP-only rows and `log:*` rows dated ≥ `MEASURED_STREAK_FROM`;
  - plus `stats.days` (`markPracticeDay`), `daily` and memory-game `g:` rating events.
- **Game rows.** `applyGameRun` writes `game-<key>` rows into `history` (progress.ts:943–944), so a game-only day **is** a client streak day, even a 2-minute run. Under TV it is not a server streak day unless `dev.practised` (≥ 5 measured minutes).
  - **Live:** `toneturn_streak` counts every result row (body read), so live server and client agree on game days today. TV introduces the split.
- **The reverse divergence.** `log:piece` (piece coach) is kind `repertoire`, a measured row, so the server counts it. The client skips every `log:*` row after `MEASURED_STREAK_FROM`. So a short piece-coach-only day counts on the server and not on the client.
- **Readers affected:** `toneturn_friends`, `toneturn_my_classes` (the teacher's profile line), `toneturn_due_reminders` and the digest. They all show or act on a streak that differs from the student's own.

**Fix.**
- Pick one rule and apply it on both sides:
  - **either** the server streak keeps game rows (the teacher's *practice day* can still exclude them: they are different definitions), and the client stops skipping `log:piece`;
  - **or** the client's `practiceDays` drops game rows and adds `log:piece`. That changes the student's streak, which is a product change for the owner.
- State the memory-game `g:` events: the server cannot see them, a pre-existing gap. Say whether `dev.practised` covers them, or accept the gap.
- Make `tv-server-streak-matches-client` enumerate game, `log:piece`, `log:` practice-log, XP-only, daily and freeze days.

---

## Minor notes

1. **`board_days` and the rows: double count, or an overclaim.**
   - §4.4 stores "the folded minutes by kind, **after** §4.2's path choice". The fold is max(snap, **res**), so it already includes result rows as of the merge.
   - Yet the board "read[s] this copy, together with rows under the `created_at` rule". Read literally, rows are counted twice. Read the other way, rows uploaded after the last merge (prompt upload is 15 s after a result; puts are coalesced to 30 s) never reach the board.
   - Also, "board minutes equal history minutes for a closed week" holds only when no late row exists. R2 makes them differ by design.
   - Fix: store the **snap side only** (dev fold + legacy, with the path flag) in `board_days`, and fold with the `created_at`-filtered rows at read time. Word the equality as "equal unless a late row or push exists".
2. **`freeze_at` before the first membership is not computable at write time.** "A row first written before any membership is created with that class's `freeze_at`" needs a future class.
   - Specify the hook: `enroll_on_join` sets `freeze_at` on the student's existing `board_days` rows ≥ the join day, or creates them.
   - Two related edges:
     - **The join day across classes.** A row written in the morning under class A's later-closing week, before joining class B that afternoon, keeps A's `freeze_at`. So late pushes can change B's closed week for that day, contrary to "never reopens any class's closed week".
     - **A teacher who changes `week_start`.** Rows already frozen under the old week keep their old `freeze_at`.
3. **The legacy put stores no units, which contradicts §5.4.**
   - R1 says the legacy path "never touches a unit". A student whose only device is an old client therefore has **no** area rows on the teacher page. §5.4's "Older app … area rows only" promises them, and live they are shown today.
   - The 8 live v1-shaped rows (keys `status`, `tempo`, `minutes`, `practised`, …) have no migration rule. The spec never says whether their `minutes` become `legacyMin`, or their areas become non-live units.
   - Specify both, or state the regression for one release.
4. **Legacy rate cap.** An old client pushes after every booking (`recordSnapshot`, 4 s debounce, storage/snapshots.ts:108). A long day can pass 1 000 calls, and the old client has no catch-up, so the rest of the day's minutes are lost. Raise the legacy cap, or state it.
5. **The class median is visible to classmates but floored teacher-wide.** `class_median` uses `join_floor(…, p_membership_only = true)`, the earliest join over **all** of the teacher's classes. That is round 6 R2's second gap, on another output that classmates see (3+ students, an aggregate, so a small leak). Use `class_floor(p_class, …)`.
   - Also state for `class_floor` what §4.3 states for `join_floor`: the join day counts whole, so its pre-join hours reach **classmates**.
6. **Naming.** §0.2 R2 says "`join_floor` gains a `p_class` form"; §4.3 defines a separate `toneturn_class_floor(p_class, p_student)`. Use one name.
7. **The locked merge can deadlock.** `drillLock` is a non-reentrant promise chain (progress.ts:973–977), and `recordCompletion` saves through `putProgress`, which takes `drillLock`. If `recordCompletion`'s read-modify-write runs inside `drillLock` as §4.2 says, the inner `putProgress` waits on itself.
   - Specify a lock-free inner write (`kv.set`) inside the locked section.
   - Also note that the lock is per tab. Two tabs can still race on `saveProgress`, so the cross-tab case stays open (BroadcastChannel re-read, as DA does).
8. **I4 power depends on the keys' tempo spacing much more than stated.** Reviewer runs, +40 ms on one fast-band key, full coverage otherwise:
   - keys at the **same** centre: 57.8 %;
   - 138 / 140 / 142: 28.6 %;
   - 137 / 140 / 143: 11.1 % (38.4 % when the effect is on the middle key);
   - 136 / 140 / 144: **4.4 %**.
   
   So "full coverage … at a similar tempo" really means identical tempo centres. A student on a per-key tempo ladder is usually 4 ♩ or more apart. Restate the headline as "about 3 in 5 when the keys are played at the same tempo; under 1 in 10 when they are 3–4 ♩ apart". Add a spacing row to `tv-ins-i4-power`'s report.
   - **Two definitions are also unspecified:**
     - the window for each cell's q10–q90 (the week's takes?);
     - whether "≥ 3 comparison days" counts (key, day) means or distinct days. Both scripts count (key, day) means.
9. **I4 and session order.** A fixed within-session key order with fatigue flags students with no key effect:
   - +8 ms per position: 0.1 %;
   - +12 ms: **3.7 %**;
   - +16 ms: **31.7 %** per term.
   
   That is a real rush, but the action ("Assign {key} at the band's lower edge") is aimed at the wrong cause. Planned key sessions rotate keys, so this mainly affects self-directed practice.
   - Either add a within-day position check (take timestamps exist; require the cell's excess in ≥ 2 positions).
   - Or word the card and "Why?" as "in {key} (late in the session, every time)" when the cell is always last.
10. **"Live diagnostic case" (§3.3 definitions)** = "past its line stage under DF §9". That excludes line-stage cases, which students already see as a line, and DF §5.5 fast-path cases, which are "live at once" and outside the stages. Define it as "at the void stage, or a §5.5 fast-path case", or say that line-stage cases are excluded on purpose.
11. **A dangling reference.** Balance (Z1) and the round-1 audit cite "the DA §10.5 line". DA on HEAD has §10.0–§10.2 only, and the balance definition is §9.7 / §9.2. Re-cite.
12. **Stale text:**
    - the header cites HEAD 8f5dd785, while §8 cites c5a857f8;
    - §11 ends "Next: review round 5";
    - §7 phase 4 says `tv-ins-i4-null` covers "scenarios A–E" (§3.3 says A–I);
    - §7's phase-0 test column lacks every v7 test: `tv-new-devid-no-double`, `tv-board-floor-per-class-no-share`, `tv-locked-merge-rebuilds`, `tv-upload-pending-cutoff-and-fallback`, `tv-mix-base-floor`, `tv-board-days-no-late-create`, `tv-board-days-path`, `tv-course-levels-v2-only`, `tv-ear-level-pm-only`, `tv-axis-names-english-he`. They sit only in §4.3's "floors and leaving" list.
13. **`RankTier`** is declared in engine/ranks.ts and imported by badges.ts. Cite ranks.ts.

---

## I4: independent re-simulation (round 7)

N = 1 000 students per row, 12-week term, same cell and same sign in 3 consecutive weeks, the spread guard, the tempo-overlap rule (q10–q90 ≥ 6 ♩), no trimming, ≥ 12 takes on ≥ 3 days, ≥ 3 comparison day means, Holm α = 0.05, |d| ≥ 15 ms. The base generator follows the spec: 3 keys × 3 bands, 4–6 days a week, 12–20 takes per cell on 3–4 days, take SD 15, day SD 10, spread 4 ♩.

**Author nulls and power, reproduced:**

| Row | Off | First window | Term | Author |
|---|---|---|---|---|
| A | 1.6 % | 0.0 % | 0.00 % | 0.0 % |
| B | 1.5 % | 0.0 % | 0.00 % | 0.0 % |
| C | 4.8 % | 0.0 % | 0.00 % | 0.0 % |
| D | 4.7 % | 0.0 % | 0.00 % | 0.0 % |
| E | 100 % | 0.0 % | 0.00 % | 0.0 % |
| E edge | 67.1 % | 0.0 % | 0.00 % | 0.0 % |
| F | 4.6 % | 0.0 % | 0.00 % | 0.0 % |
| G | 29.5 % | 0.0 % | 0.00 % | 0.0 % |
| H | 29.4 % | 0.0 % | 0.00 % | 0.0 % |
| I | 0.0 % | 0.0 % | 0.00 % | 0.0 % |
| +40 ms, full coverage | 1.5 % | 12.0 % | 57.8 % | 59.8 % |
| +25 ms, full coverage | 1.4 % | 0.8 % | 8.8 % | 8.3 % |
| +40 ms, 2 keys | 4.2 % | 5.6 % | 33.8 % | 32.4 % |
| +40 ms, p = 0.7 | 4.7 % | 3.8 % | 21.1 % | 19.8 % |
| +40 ms, key × day SD 6 | 1.5 % | 7.6 % | 43.6 % | 44.1 % |

**New adversarial nulls** (no key effect):

| Scenario | Term |
|---|---|
| J: keys 137 / 140 / 143, hinge ♩140 at 4.0 ms/♩ | 0.00 % |
| J2: keys 136 / 140 / 144, hinge ♩140 at 6.0 ms/♩ | 0.00 % |
| K: tempo SD 3 / 3 / 9 around ♩140, hinge ♩144 at 3.0 | 0.00 % |
| K2: as K, at 5.0 ms/♩ | 0.00 % |
| K3: SD 3 / 3 / 8, keys 138 / 138 / 144, hinge ♩145 at 4.0 | 0.00 % |
| L: each key on fixed weekdays (4), persistent weekday SD 10 | 0.00 % |
| L2: fixed weekdays (3), weekday SD 12 | 0.00 % |
| L3: fixed weekdays (3), weekday SD 20 | 0.00 % |
| N: warm-up +25 ms on the first 3 takes, one key short (12–13 takes) | 0.00 % |
| N2: as N, +35 ms | 0.00 % |
| O: band-edge truncation (takes outside the band dropped), keys 121 / 130 / 138, slope 1.5 | 0.00 % |
| M: fixed key order, fatigue +8 ms per position | 0.10 % |
| **M2:** +12 ms per position | **3.70 %** |
| **M3:** +16 ms per position | **31.7 %** |

**New power rows:** the tempo spacing of minor note 8.

**Reading.**
- **The overlap rule fixes round 6 R4.** It survives every tempo-shaped null tried: steep hinges inside overlapping keys, heteroscedastic tempo, routine-weekday confounds, warm-up with unequal take counts, and band-edge truncation.
- **The only failures are session-order confounds (M2, M3),** which are not tempo problems. They are minor note 9, not a blocker: the rush is real, only its attribution to the key is wrong, and the planner rotates keys.
- **Power is conditional on identical tempo centres** (minor note 8).

Script: scratchpad `r7rev_i4.py` (`python -I r7rev_i4.py 1000 [scenario names…]`).
