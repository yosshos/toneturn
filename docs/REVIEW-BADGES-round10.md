# Review: SPEC-BADGES v10, round 10 (independent)

**Reviewed:** docs/SPEC-BADGES.md at `af1d0ba8` (branch `redesign-v2`; HEAD is now `91c2d437`, docs only since). Two uncommitted code changes count as part of HEAD:
- the offset-paged results download in src/cloud/cloud.ts (`RESULT_PAGE` 500, `.order('completed_at').order('session_id').range(…)`);
- `DRILL_PREFIX.keys = !/^(g|b|d|v)-/` in src/engine/courseStart.ts:157.

The `lesson_id` migration 20261220000000 is live. The CHECK reads `^((log|tech):)?[a-z0-9]+(-[a-z0-9]+)*$`, ≤ 40 characters.

**Cross-spec basis:**
- SPEC-TEACHER-VIEW v20 (`c1a941ca`), canonical for the shared mechanisms;
- SPEC-PROGRESS-MODEL v7 (`085c8743`; v8 not yet in the tree);
- SPEC-DAILY-ALLOCATION v11 (`fcb4dde9`);
- docs/REVIEW-BADGES-round9.md.

**Treated as settled:**
- TV §4.2 is the home of the shared mechanisms;
- run recovery is dropped.

**What I re-ran or checked myself:**
- **Pacing.** `node scripts/badge-pacing-model.mjs --unreached --t3` reproduces §7.3 exactly:
  - the non-Level medians in every row;
  - T3 max 4 / 4 / 7 / 5 / 7 / 5;
  - T3 > 6 only for keys-daily seed 1 and guitar-dedicated (all four seeds), both at 7;
  - T4: casual 4 of 24, placed 16 of 24;
  - the long-horizon list (T01 IV, D01 IV, D02 IV, D04 IV, E06 IV, S01 III–IV).
- **Supply.** `git diff 3d162874 af1d0ba8` changes no tier and no supply, so round 9's per-course check (every tier ≤ 0.6 × supply) stands.
- **Live DB** (read-only catalog and aggregate queries):
  - 42 result rows;
  - 10 legacy `tech-<digits>` rows and 0 `tech-<course>-` rows;
  - 0 `test-` ids, 1 `placement` row, 0 `technique-test` rows, 0 `xp-carry` rows, 0 game rows;
  - the longest `session_id` is 22 characters;
  - `toneturn_badge_facts` does not exist yet (expected);
  - `toneturn_streak`, `toneturn_practised_on` and `toneturn_friends` use no kind helper (§10's "still open" stands);
  - `toneturn_gifts` has `done_at`, `bonus_from_at`, `bonus_to_at` and `created_at`;
  - `toneturn_friendships` has `created_at`, which `toneturn_friends()` does not return.
- **Code read:**
  - `practiceDays` / `streakOf` (progress.ts:1587–1600) and `MEASURED_STREAK_FROM` (:50);
  - `streakState` (streak.ts:92);
  - `rebuildProgress` and `mergeRewards` (sync.ts:35–79, progress.ts:1530);
  - `granted` (progress.ts:91–93, :1103–1109) and the dedication-bonus claim (cloud/gifts.ts:262–273);
  - `FriendRow` (cloud/social.ts:6);
  - `bestLeague` (progress.ts:333; its only writer is App.tsx:4312 `onBestTier`);
  - `ItemState.history` (≤ 200, ladder.ts:165), `passLog` (≤ 60, ladder.ts:171) and `itemPass` (ladder.ts:52);
  - `markTasteDone` / `tasteDoneAt` (courseStart.ts:112, :52);
  - `dailyMinutesOf` (practiceSession.ts:55), `weekStart` (practiceTime.ts:309), `gemsOf` (App.tsx:550).
- **TV v20 read for every pointer:**
  - §4.2's canonical-home line, the `streakDays` block and the keep-until-uploaded trim (`confirmedIds`, `refusedIds`, 500 / 600);
  - the kind table and steps 0, 0b, 5 and 6;
  - 3a–3d (`writeTally`, `clearExitState`, `PROGRESS_FIELD_CLASS`);
  - §0.5 (`xp-carry`, one companion row per 1,000 XP);
  - §8.

**Verdict: NOT CLEAN.** There is 1 blocker (R1: three social definitions have no dated, synced evidence, and S05's source is device-local) and 10 minor notes. Round 9's R1 is fixed. Of its 12 minor notes, 9 are fixed and 3 only in part: m5 (m1–m3 here), m6 (m9) and m11 (m7).

---

## 1. Blockers

### R1. S01, S02 and S05 have no dated evidence, and S05 reads a device-local field. §2.1's per-tier crossing date, §2.3's "every def's `value` returns an `at` from synced evidence", B3(3) and D17 cannot all hold for them

**Evidence**
- **The rule.** §2.3 says: "Every def's `value` returns an `at` from synced evidence: a `passLog` / `history` day, a row's `completedAt`, a LevelUp `at`, a badge day, or a `badgeFacts` entry's `at`. There is no 'now' fallback … A def whose evidence lacks a date fails B3(3)." §2.1 v10 then requires one crossing date per tier, and D1 says two devices hold the same keys with the same dates. None of the five sources covers these three definitions.
- **S01 Friends** reads "the friends list length (cloud, synced)". The list is `FriendRow` (cloud/social.ts:6: `user_id`, `name`, `relation`, `week_xp`, `total_xp`, `streak`, `lessons_done`, `best_melody`). It carries no date. `toneturn_friendships.created_at` exists on the server but `toneturn_friends()` does not return it. So the date in S01's "{n} friends · {date}" and each tier's crossing date have no source.
- **S02 League** reads `settings.bestLeague`, a bare number (progress.ts:333). Its only writer is `onBestTier` → `updateSettings({ bestLeague: b })` (App.tsx:4312). That is a `max` fact with no `at`, exactly the case §2.1 solves with `tier:` keys for `badgeFacts`, but S02 is not in that list and its source is not in `badgeFacts`.
- **S05 Shared and Learned** reads `progress.granted` keys `^ded:.+:from$`. Two problems:
  - **There is no date.** `granted` maps a key to XP (progress.ts:91–93, :1108), and the spec reads only "the key's presence".
  - **The field is device-local.** TV v20 3a lists `granted` among the "true device-local copies" replaced from `reRead`. HEAD's `rebuildProgress` does not copy it at all. More decisively, the `from` bonus is claimed **once on the server**: `claimDedicationBonus` sets `bonus_from_at`, and other devices then see `g.bonus` and skip `grant` (cloud/gifts.ts:262–273). So only the device that claimed it ever holds the `ded:<gift>:from` key. On a second device S05 stays at 0 forever. That contradicts D17 ("badges read only data that syncs") and B10 (a device-local field changes a key), and B10 does not exempt it. §1.4 lists "`granted` keys" as a synced source, which is wrong.
- **Consequence.** As specified, B3(3) fails for S01, S02 and S05, and B10's two-device property fails for S05. A builder must invent a date, which the spec forbids ("now" fallback, m14), or ship guards that fail.

**Fix** (small; every source already exists)
- **S05:** read the synced gifts view instead of `granted`: sent gifts of kind `dedication` with `done_at` (`toneturn_gifts`). Date each one by its `done_at`; tier k is the k-th by `done_at`. Alternatively, mirror the gift into `badgeFacts` as `ded:<giftId>` (rule `first`, `at` = `done_at`) when the gift sync sees it done. Drop "`granted` keys" from §1.4 and add `granted` to B3(5)'s device-local list.
- **S02:** mirror `bestLeague` into `badgeFacts` `league` (`max`), and write `tier:S02#<k>` in the same section when it crosses, by §2.1's own rule. Add `league` to the `max` prefix row and to §2.6's writer list. Alternatively, add a dated `bestLeagueAt` map in settings.
- **S01:** have `toneturn_friends()` return the friendship's date (`created_at`, or an acceptance time if one is added). Date tier k by the k-th friend's date, and state that an unfriended friend lowers the live value but never removes an earned key.
- In B3(3)'s fixture set, add one learner with friends, a league tier and a done dedication, so the guard exercises all three.

---

## 2. Minor notes

1. **Crossing dates over items are not stable on HEAD's item fields.** This is round 9 m5, only partly fixed. §2.1 dates count defs over items (T01, T03, D01, D02, D08, F02–F17) by "the date of the unit that makes the count reach the threshold", and T02 / T04 by "the earliest `at` among items whose value reaches the tier". It never names which item field holds that date. The candidates are not stable:
   - `closed(st)` is `itemPass` over `passLog`, which keeps only the last 60 passes (ladder.ts:171). After 60 more passes, the first-closed date can no longer be recovered, and a fresh device dates the item later than the earning device did.
   - T02's ratio date needs the first `history` entry at ≥ 1.4 × `firstClean.bpm`, and `history` keeps only 200 entries (ladder.ts:165).
   - A later rise of `targetBpm` can also make `closed` false again.

   `badgeLogAfter` never raises a date, so the earning device keeps the early date while a second device shows a later one, and D1's "same dates" fails. The fixture `badges-tier-dates-second-device` covers only P03 and T05, so it would not catch this. **Fix:** add `ItemState.closedAt` (set once, when `closed(st)` first holds; merged earliest in drillMerge.ts, like `firstClean`). Name the date field per item def: `firstClean.at` for clean, `closedAt` for closed, the first qualifying `history` entry for T02 and T04. Add T01 to the fixture. Or state the drift as an accepted edge in D1 and B10.
2. **E05 has no crossing rule and a value that can fall.**
   - `finePitch[L]` holds aggregate `{ n, k, days }`. The Wilson bound over all trials can pass 0.75 and later drop below it. The earning device keeps E05; a fresh device rebuilt from the same rows does not earn it, so the keys differ.
   - E05 is in none of §2.1's four dating categories.

   **Fix:** E05 counts level L from the first prefix of its trials, in `completedAt` order, that meets the rule. `applyResult` stores `finePitch[L].at` once, when the rule first holds. `rebuildProgress` re-applies rows in `completedAt` order (`mergeResults` sorts, sync.ts:15), so the result is deterministic. Add E05 to §2.1's list.
3. **`tier:` keys for tiers already met before the key existed.** The first-fill put (§2.7 point 2) sends `rushBpm`, `evenCvTarget`, `game:*` and `pitchMemoryBest` but no `tier:` keys, so those tiers fall back to "the fact's `at`". A later rise moves that `at` forward (`max` keeps the `at` of the larger value), so the fallback date of a lower tier drifts later on every new device. **Fix:** whenever a writer is about to overwrite a fact, it writes `tier:` keys for every tier the old value already met that has no key, dated by the old `at`. The first fill does the same.
4. **`tier:` keys for singles.** §2.1 lists V02–V04 among the `tier:` defs, but D1 says singles carry no `#`. Name the key: `tier:V02#1`, or `tier:V02` with no `#`.
5. **The `chalwon:` writer's inputs are not in the API.**
   - §2.6's code reads `ev.closedMonths`, but `BadgeEval` (§2.1) has only `earned`, `next` and `records`. Add `closedMonths: { month: string; tier: number }[]`.
   - Name `chalwon:`'s `at`; `<month>-01` would match P05's date.
6. **The reconcile needs the RPC's refusals.** "A new key the RPC rejected at the 2,000-row cap is marked refused" requires `toneturn_badge_facts_put` to return the refused keys, and to say whether an unknown prefix rejects that key or the whole batch. State its return value, for example `{ refused: text[] }`.
7. **The Longest-streak record can still go down.** This is round 9 m11, only partly fixed. "The log's highest earned P01 value" is a tier threshold (7 / 30 / 100 / 365), not the run length. A best of 45 that becomes 25 after a switch to a higher `streakWeekly` shows 30, not 45. Either keep a synced or local `streakBest` high-water mark, or reword the record as "never below the highest earned tier".
8. **Lowering a date needs two sentences.**
   - (a) A lowered key is not in `newly`, so lowering never makes a card. That is implied by D2 but unstated in `badgeLogAfter`'s contract.
   - (b) Together with "today's settings for the past" (§1.1), lowering lets a pace change **back-date** P01, P02 and P04 tiers. For example, a lower `streakWeekly` lets an older run reach 30, and P01#2's date moves to a day the visible streak never showed 30. State it beside the accepted re-score.

   Neither moves a card or breaks D1 as worded. D1 does say "same keys with the same dates", though, and the accepted re-score and the 500-unconfirmed-row loss already qualify that, so add "(within the accepted re-score and loss edges)".
9. **Stale pins** (round 9 m6 recurs):
   - the header says "v10 is in the working tree", but it is committed as `af1d0ba8`;
   - "Verified against HEAD `c1a941ca`": HEAD is `91c2d437` (docs only);
   - D17 says "rows are kept until uploaded: SPEC-TEACHER-VIEW §4.2, **asked for v20**", but v20 answered it;
   - §1.1 (`resultAreas`), §2.3 (`'merge'`) and §2.7 point 2 still cite "TV §4.2, v19".
10. **Cross-spec, for TV.** TV §8:1444 gates the `log:*` exclusion on `MEASURED_STREAK_FROM` (HEAD progress.ts:1591 counts earlier `log:*` rows), but TV's `streakDays` block, which BADGES §1.1 points to, has no date gate ("except `reward`, `test` and `self`"). One of the two must change. Most likely the gate is moot after the fresh-start cutoff; TV should say which. No BADGES change is needed beyond the pointer.

---

## 3. Checklist answers

**1. Per-tier crossing dates.**
- **Across devices and rebuilds.** The dates are deterministic over the same synced data for:
  - rows: P03 (running sum), P04 and P05 (`<month>-01`);
  - LevelUps;
  - `badgeFacts` `first` keys (V01, R03);
  - streak days, within the stated local-input exemption.

  They are not stable for:
  - item-based defs over `passLog` / `history` trims (m1);
  - E05 (m2);
  - the three social defs, which have no date at all (R1).
- **`tier:<def>#<k>` for single-best facts.** The design is sound:
  - **merge:** `first` on both sides. A device that has not yet seen another device's earlier crossing writes a later key, and the server keeps the earliest, so the devices converge;
  - **prune:** `tier:` keys are never pruned, which is correct;
  - **cap:** about 30 `tier:` keys at most (T05 3, V02–V04 3, G01 3 × 6 courses, E04 3, D05 3), negligible against 2,000;
  - **signed out:** the cache is the store, and the first sign-in's reconcile sends the keys.

  Gaps: first fill and fact overwrites (m3), singles naming (m4), and S02, which should use it but doesn't (R1).
- **`badgeLogAfter` lowering.** It never makes a card, because it adds nothing to `newly` (unstated, m8a). It does not contradict D1's union-with-earliest rule. It can reorder Recent and move a key into another month's review, which is cosmetic. Together with the accepted re-score it back-dates P tiers (m8b).

**2. Pointers to TV v20.** Each one resolves to a real definition:
- `streakDays` block (§4.2, distinct from the teacher's "Practice day", which v10 now says);
- the keep-until-uploaded trim (`confirmedIds`, `refusedIds`, 500 / 600);
- `writeTally` / `clearExitState` (3c);
- `xp-carry` with one companion per 1,000 XP (§0.5, 3c);
- test ids, `testOf`, `testSessionId`, `onTestEnd` and `testsDone` (step 5);
- steps 0, 0b (with the four badge fields) and 6;
- `mergeSynced` and `PROGRESS_FIELD_CLASS` (3d: `resultDays`, `finePitch`, `resultAreas`, `firstRow` and `testsDone` are `rebuilt`; `badges` and `badgeFacts` are `merge`).

Some things are defined nowhere: `BadgeEval.closedMonths` (m5), the RPC's refusal return (m6), and the dated sources for S01, S02 and S05 (R1). The stale v19 pins are m9; the date gate missing from TV's block is m10.

**3. Re-put after a pull.**
- The prune exclusion is consistent. Client and server use the same condition (> 13 months, `chalwon:<m>` held), so a pruned key is gone on both sides and is never re-sent.
- A device that was offline keeps its contribution through its own `chalwon:` (`max`).
- The cap exclusion works once the RPC reports which keys it refused (m6).
- The `chalwon:` writer is now named: the §2.6 effect, inside its section, then the put, with no evidence id. Only its input (`closedMonths`) and its `at` are missing (m5).

**4. Triggers, supplies and pacing.**
- The pacing model reproduces §7.3 exactly.
- No tier or supply changed since v9, and every tier is ≤ 0.6 × supply or within its ordinal maximum.
- Trigger errors: R1 (S01, S02 and S05 dating, and S05's source).

**5. Consistency.**
- **TV v20:** consistent; m10 is TV-side.
- **PM v7:** holds v7's A-PM-3. §9's precondition (PM recopies v10's A-PM-3 and A-PM-9) blocks E0 until it does. No conflict with v8 is visible, because v8 is not in the tree.
- **DA v11:** compatible. The pace sets `streakWeekly`, and the rest-week question is answered. DA's own pins to BADGES v7 and to TV v17's `streakDays` source are DA's to update (TV §8 already asks).

**6. Round 9.**

| Item | Status |
|---|---|
| R1 `streakDays` pointer | **Fixed.** TV v20 §4.2 holds the block, distinct from the teacher's practice day |
| m1 keep-until-uploaded | Fixed (TV's `confirmedIds`, cap 500, refused rows trimmed normally) |
| m2 pruned `chal:` re-sent | Fixed (the cache prunes too; fixture `badges-facts-prune-not-resent`) |
| m3 `chalwon:` writer | Fixed; its API input is missing (m5) |
| m4 `recordVocal` `month:` | Fixed (§2.2) |
| m5 one `at` per value | **In part.** Per-tier dates and `tier:` keys are added, but item dates drift (m1), E05 has no rule (m2) and the first fill has no `tier:` keys (m3) |
| m6 header | **Stale again** (m9) |
| m7 D8 | Fixed |
| m8 §3.4 | Fixed |
| m9 F01 date field | Fixed (`tasteDoneAt`; never cards) |
| m10 per-month writes | Fixed |
| m11 re-score and record | **In part.** The record can still drop to a tier threshold (m7) |
| m12 DA rest-week | Fixed (accepted, stated) |

## 4. To be clean

- **R1:** give S01, S02 and S05 dated, synced sources: gifts `done_at` for S05, a `badgeFacts` `league` fact plus `tier:` keys for S02, and the friendship date from `toneturn_friends()` for S01. Remove `granted` from §1.4.
- Do m1–m3 in the same pass, because they decide whether D1's "same dates" claim is true. m5 and m6 are one line each.

**Verdict: NOT CLEAN.**
