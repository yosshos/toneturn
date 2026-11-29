# Review round 9: SPEC-TEACHER-VIEW v9 (commit 543f0c41)

**Reviewer:** independent. No spec or code was edited.

**How it was checked.**
- Read v9 cold. Then read round 8 only to confirm its R1–R5 and 9 minor notes.
- **Code on HEAD 543f0c41.** `src/` and `supabase/` are unchanged since bb64f16b, so the spec's citations still apply. Every one of these was grepped across `src/`: `putProgress`, `saveProgress`, `loadProgress`, `kv.set('progress'`, `kv.get('progress'` and `store.<writer>(`. Files read:
  - storage/progress.ts: `ProgressStore` in full (:958–:1415), `practiceDays`, `addSessionStats`, `withSessionRecord`, `applyResult` around :879;
  - storage/practice.ts: `commit`, `dayListeners`, `onMeasuredDay`, `bookResult`;
  - storage/sync.ts `rebuildProgress`; cloud/cloud.ts `syncProgress`, `toRow`, `rowCounts`;
  - storage/freshStart.ts; storage/profile.ts; storage/snapshots.ts; cloud/snapshots.ts;
  - engine/practiceLog.ts, engine/xpOnly.ts, engine/resultMinutes.ts, engine/journal.ts;
  - ui/App.tsx: `runSync` :647, the awards effect :1652–1675, the ranks/badges effect :1790–1805, unit mastery :1850–1863, the checkpoint :2560–2574, path steps :2890–2925, :554, :4283, :4669, :4701, :4759;
  - ui/Lesson.tsx :225, ui/PracticeLog.tsx :28.
- **Live DB, read-only** (`db-query.py -e`). Catalog queries only; no ids, emails or tokens were printed:
  - the bodies of `toneturn_streak`, `toneturn_practised_on`, `toneturn_report_streak_days` and `toneturn_snapshot_put(date, jsonb)`;
  - every constraint on `toneturn_lesson_results`;
  - which public functions call `toneturn_streak(` or `toneturn_practised_on`, or read `toneturn_lesson_results`.
- **Other specs:**
  - SPEC-PROGRESS-MODEL v3 (e1253a59): §2.4, §2.10, §4.4, §6.13, §10.2, §10.3. The working copy (v4 in progress) was looked at only for drift.
  - SPEC-DAILY-ALLOCATION v8: §9.2, §9.7, §11.2.
  - SPEC-BADGES v1 (HEAD): §2.4, P01, P02, F20, F21, the records strip.
  - SPEC-DIAGNOSTIC-FEEDBACK v12.4: §5.5 and Appendix A.
  - SPEC-SKILL-MAP v7: now tracked.

## Verdict: NOT CLEAN

**What holds.**
- **Round 8 R1 (I4).** The deferral is clean. There is no I4 row in the insight table, the priority list, phase 3 or phase 4, or the tests. Appendix A has a re-entry criterion.
- **Round 8 R2 (streak by kind).** The streak is now keyed by kind, and it matches the code:
  - every practice-log row has session `log-<id>` (practiceLog.ts:37);
  - the off-app block is `wk-<id>` with `log:other` (App.tsx:4669);
  - the piece coach is `piece-<id>` (App.tsx:4702).

  The client change is buildable: `addSessionStats` and `practiceDays` both have the session id in hand. SPEC-BADGES P01, P02 and F20 all read `practiceDays`, and F21 uses practice days too, so they move together, as §8 states.
- **Round 8 R4 (PM v3 drift)** is fixed. The Ear hint is gated, the tooltip is added, bars are capped at 0.92, and "provisional" appears only in the expanded row. Both §8 renames exist in code: TeacherLoop.tsx:701 and Classes.tsx:500.
- **Round 8 minors 1–9** are fixed: legacy `srvAt`, the `path` column, the per-day `freeze_at`, the baseline edges, the client-only streak sources (App.tsx:4283, :4759 and progress.ts:1420 all check out), SPEC-BADGES in §8, the stale text, the 0.0 % claim, and SKILL-MAP tracked.
- **The 23-writer table is accurate.** Every file:line in §4.2 matches HEAD. No `ProgressStore` method that writes progress is missing.
- **The nested listener path is sound under the proposed lock.** `commit` fires `dayListeners` synchronously, inside `bookResult`, inside `recordCompletion`'s `f`. By then `drillLock` has already set `drillChain` to the running section, so the listener's `updateProgress` queues behind it and reads the new result. Nothing in today's writers awaits another locked writer, with one exception (R1c).

**Three blockers:**
- **R1.** The writer migration misses the whole-object `saveProgress` callers in App.tsx and freshStart.ts. The redefined `saveProgress` would also break them: awards, badge counters and ranks would be dropped, and the fresh start would bring the wiped history back. The guard test cannot see these call sites.
- **R2.** The phase-0 disclosure is still not exact. `course_levels.a` serves each area's bar (`i`), placement (`p`) and level-up date (`u`) at gate 0, but the text discloses "your progress bar in each area" only at phase 2.
- **R3.** The phase-4 raw timing table has no data definition. `dev.*.kb` appears only in Appendix A's historical rule. It is missing from the §4.4 units, the gate table, the projection whitelist and the size budget, and a cross-device, cross-day median cannot be built from the stored per-device values. This does not block phases 0–3.

---

## Blockers

### R1. Whole-object `saveProgress` writers are outside the migration; the new `saveProgress` breaks them (phase 0, lost writes and a broken fresh start)

**Evidence: callers that are not in the 23-writer table.** `saveProgress` (progress.ts:1375) has callers other than `runSync`. Each one writes a whole `Progress` object built from **React state** or from an earlier return value, not from a fresh read:

| Site | What it writes | Built from |
|---|---|---|
| App.tsx:1662 | `awards` (first launch) | React `progress` |
| App.tsx:1671 | `awards` (newly earned) | React `progress` |
| App.tsx:1800 | `r.next` from `refreshRanksBadges` (ranks, badge log) | React `progress` |
| App.tsx:1861 | `counts.unitsMastered` | `recordCompletion`'s return value |
| App.tsx:2572 / :2573 | `counts.units`, `checkpoints3` | a `techResult` return / React `progress` |
| App.tsx:2900 | `counts.stepsByTest` | `p` passed in |
| App.tsx:2923 | `counts.units`, `checkpoints3` | `p` passed in |
| freshStart.ts:101 | `keepStreak(progress)` with `replaceDrills = true`: the **wipe** | a read at :97, outside any lock |

**Evidence: what v9 does to them.**
- **If the spec is built as written, these changes are lost.** §4.2 turns `saveProgress` into `updateProgress(reRead => rebuildProgress(union(reRead.history, merged.history), reRead))`. That uses the argument only for its `history`; every other field comes from `reRead` and the rebuild (sync.ts:34–80). So:
  - the new `awards` (:1662, :1671), `ranks` and `badges` (:1800), and every `counts` bump (:1861, :2572, :2900, :2923) are thrown away;
  - the badge counters behind SPEC-BADGES never advance;
  - the ranks effect at :1800 recomputes the same change on every render and never stores it.
- **The fresh start resurrects what it wipes.** freshStart.ts:101 writes `keepStreak(progress)` to wipe progress. Under the new formula, `union(reRead.history, merged.history)` puts the wiped history back.
- **If these callers instead keep today's overwrite,** the lost write that round 8 R3 set out to close stays open. A whole-object save from stale React state overwrites any result, XP, `applied` mark or practice day written since that state was set. The likeliest moment is just after `runSync`: `setProgress(merged)` at App.tsx:654 holds a copy without anything recorded during the round trip, and the awards and ranks effects then save that copy. The row then never reaches `uploadPending` either.
- **The guard test misses all of them.** `tv-no-read-then-put` scans for "`loadProgress()` followed by a progress write". None of these sites calls `loadProgress()`. `putProgress` becoming private does not help, because they call the public `saveProgress`.

**R1c: a composite writer.** `payBonuses` (:1078) writes, then **awaits `recordCompletion`** (:1088). If it is wrapped whole in `updateProgress`, it deadlocks. §4.2 lists it as one writer, with no note.

**Fix.**
- Drop the public `saveProgress(p)`. Replace it with three named operations:
  - `mergeSynced(merged)`: `runSync` only, with the §4.2 rebuild formula;
  - `replaceProgress(p)`: the fresh start only. It writes as given, under the lock, and it should re-read inside the lock so that a result recorded during the wipe is decided on purpose rather than lost;
  - `updateProgress(f)` for everything else.
- Move each App.tsx site to `updateProgress(p => …)`, with the change computed from the fresh `p`. For example:
  - `earnAwards(p.awards, achievements(p, extra), at)`;
  - `refreshRanksBadges(p, …)`;
  - `bumpCount(p.counts, …)`.

  Then the screen gets the returned value through `setProgress`.
- Split `payBonuses` into two sections: `updateProgress(withBonuses)`, then the bonus `recordCompletion`. State that the bonus is marked paid before its XP row exists, as it is today.
- Widen the guard test. Fail on any `saveProgress(`, `putProgress(` or `kv.set('progress'` outside storage/progress.ts, and on any whole-object write inside it that is not in `updateProgress`, `mergeSynced` or `replaceProgress`. Add the 8 sites to `tv-update-progress-all-writers`, which is named in §7 but never defined in §4.2.
- **New fixtures:**
  - an award or a rank change saved right after `runSync` while a `recordCompletion` is in flight: both survive;
  - the fresh start under a concurrent result: the history stays wiped, and the outcome for the concurrent row is the stated one.
- **Deadlock check.** `tv-no-nested-lock` as a static scan cannot see transitive awaits, for example `f` → helper → a store method. Add a runtime guard in tests: a section-depth counter that fails when `updateProgress` is awaited from inside a running section.

### R2. The phase-0 disclosure omits the area bars, placement and level-up dates that `course_levels.a` already serves (phase 0, privacy disclosure; round 8 R5 only partly fixed)

**Evidence.**
- PM v3 §2.10: `AreaRec = {l?, i?, p?, v?, u?}`. `i` is the bar inside the level, `p` the placed level and `u` the last level-up day. PM's friend card (§6.13, line 845) draws "bar from `AreaRec.i`".
- TV §4.3 `my_classes` serves `course_levels` "as stored", at gate 0, whatever `shareStats` says. So every area's `i`, `p`, `v` and `u` reach the teacher from phase 0.
- The §4.1 phase-0 text says "your course levels and your level in each area". The "+ 2" line still adds "**and your progress bar in each area**". The bar is therefore disclosed one phase after it is served.
- `tv-disclosure-exact` now compares nested keys `course_levels.*.a.*`. The key `i` maps to the bar, which is disclosed only at phase 2, so the test either fails on the spec's own text or does not really check content.
- The owner's R1 ruling requires the student to be told **exactly** what the teacher sees.

**Fix.** Pick one:
- **(a) Disclose at phase 0.** The phase-0 text says "your course levels and your level and progress bar in each area, with placement and the day each level was reached". The "+ 2" line keeps only exercise detail; `barHW` is a server copy of the same `i`.
- **(b) Strip at gate 0.** Strip `.a.*.i`, `.p`, `.v` and `.u` from the teacher's `course_levels` until the synced `teacherSeesSeen` ≥ 2.

Option (a) matches "the teacher sees no less than a friend", since friends see bars. Either way, have `tv-disclosure-exact` map every leaf key to a phrase in the text of its gate.

### R3. The phase-4 per-key timing table has no data definition (phase 4, cannot be built as written)

**Evidence.**
- §3.2 Z3 "Timing by key" and §7 phase 4 read `dev.*.kb`. The only definition of `kb` is Appendix A.1, "a new `kb:<pc>:<band>` context", which is the historical I4 rule.
- `kb` is missing from:
  - the §4.4 `dev[id]` unit (`min`, `practised`, `kv`, `chMinutes`, `improv`, `findings`, `seq`);
  - the item-day row;
  - the §4.1 gate table (phase 4 lists `diag`, `fg`, `findings`);
  - `snapshot_project`'s whitelist;
  - the §4.2 bounds;
  - the §4.4 size budget and trim order.

  As written, `tv-projection-whitelist` would strip it, or `tv-gate-per-field` would find it served ungated.
- **The statistic cannot be computed from what is stored.** §3.2 shows "the median onset offset … this week", per key and band:
  - a `dev` unit merges numbers by component-wise max per device, and readers sum over devices;
  - a weekly median over up to 4 devices × 7 days cannot be rebuilt from per-device, per-day medians;
  - a max-merged median from one device is not even that device's median.
- The §5.3 caption says "Average timing", so the copy and the statistic also disagree.

**Fix.**
- Define `kb` as a stored unit: per (key, band), the take count `n`, the sum `s` and the sum of squares `ss` of the signed offsets (or a small fixed histogram, if a median is wanted). Merge it per device by `seq` and sum it across devices and days.
- Show the mean, plus `n`; or show the histogram median, labelled as approximate.
- Add `kb` to the gate table (phase 4), the whitelist, the bounds (`n` ≤ 2 000, |mean| ≤ 500 ms) and the trim order.
- Make the caption match the statistic.

---

## Minor notes

1. **Streak readers not listed.** Three live functions call `toneturn_practised_on`: `toneturn_duets_view` (duet streaks), `toneturn_gift_send` and `toneturn_nudge`. The new results branch changes them all: XP-only rows stop counting, and `dev.practised` days start counting. §4.3 and §8 list only `friends`, `my_classes`, `due_reminders` and the digest. Add the three, and add a duet-streak case to `tv-server-streak-matches-client`.
2. **Other `isLog` readers on the student side.** These still treat piece-coach rows as self-reported, so the student's own screens disagree with the new `repertoire` kind and with `tv-minutes-parity`:
   - journal.ts:69 marks them `offApp`;
   - PracticeLog.tsx:28 lists them among the practice-log entries;
   - `logXpOn` (practiceLog.ts:49) counts piece-coach XP against the **practice log's** daily XP cap. So §4.3's "`logXp` caps only the practice log" holds for the XP given, but not for the budget it uses up;
   - applyResult (progress.ts:879) replaces `durationMs` with `logMinutes(total)` for every `log:` row.

   Add them to §8, using the same `piece-` session test.
3. **`uploadPending` hygiene.**
   - After a rebuild, rows downloaded from other devices are not in `uploadedIds`, so they are re-sent as no-op upserts.
   - Refused rows go through the one-by-one fallback again every 15 s.
   - Fix: seed `uploadedIds` from the downloaded set, keep a refused-ids set retried only by `runSync`, and say how `uploadedIds` is bounded (for example, ids ≥ the cutoff).
4. **Cross-tab race.** BroadcastChannel re-reads do not close it. Under `updateProgress` every write already re-reads, so the channel only refreshes screens. `navigator.locks.request('toneturn-progress', …)` around the section closes the race in every supported browser. Consider it instead of stating the gap.
5. **Disclosure exactness, friend fields.** Gate 0 serves `country`, `avatar` and the photo (per privacy), but the phase-0 text names only XP, streak, league, levels and game bests. Add "your country, avatar and photo as friends see them".
6. **The insight count.** "Priority: I12, I11, I1, I8, I6, I10, I3, I5, I9, I7, I13 (12 insights …)" lists 11 ids; the 12th is I2, in the next sentence. Say "11 ranked + I2", or list I2.
7. **Stale citation.** §8 says "Citations are by symbol on HEAD bb64f16b"; the header says a92ccada. Use one.
8. **Appendix A.4, criterion 2: the null cannot catch the known confound.** Shuffling key labels "within band and day" breaks the key-to-position link that the fatigue artefact rides on. So a rule that flags fixed-order fatigue would still look significant against this null. The permutation must keep each take's within-session position and tempo bin, and permute key labels only among takes that share them. Under a fixed order, that leaves the cell untestable, which is the right answer.
9. **Appendix A.4, criterion 3 is weak.** "Precision ≥ 0.8" on 10 flagged students is 8 of 10, whose 95 % lower bound is about 0.44. Ask for ≥ 25 flagged, or for a lower confidence bound ≥ 0.6.
10. **Appendix A.4, criterion 1 needs a data basis.** It needs per-take logs (key, tempo, session order, timing) from 30 students on the server. §4.1 lists raw takes as never served, and no upload path or consent text exists for them. State that re-entry needs its own data and consent spec.
11. **PM v4 drift to watch (not a v9 defect).** The working copy of PM raises the `course_levels` size limit to 16 384 bytes. `my_classes` passes it through as stored for every student on every call, so a 30-student class could return about 0.5 MB. Consider serving only `.l` plus the two top areas in `my_classes`, with the full value from `teacher_student`.

---

## Round 8 checklist

| Round 8 item | Status in v9 |
|---|---|
| R1 I4 position guard | Fixed (deferred; Appendix A). Leftover: R3 (the raw table's data) |
| R2 streak by `log:piece` | Fixed. Leftovers: minor notes 1 and 2 |
| R3 read-then-put writers | **Partly fixed.** The 23 store methods are correct, but the UI-level `saveProgress` writers and the fresh start are missed, and the new `saveProgress` breaks them (R1) |
| R4 PM v3 drift | Fixed |
| R5 phase-0 disclosure | **Partly fixed.** Levels are disclosed; bars, placement and dates are not (R2) |
| Minors 1–9 | Fixed |
