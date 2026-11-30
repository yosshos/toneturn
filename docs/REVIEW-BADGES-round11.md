# Review: SPEC-BADGES v11, round 11 (independent)

**Reviewed:** docs/SPEC-BADGES.md at `7c5af77e` (branch `redesign-v2`). HEAD is now `6611a77b`. Since v11, three commits landed:
- `87e07644`: the DA round-11 review (docs);
- `1c82cbd4`: 0.150.3, which **commits the two code fixes** the brief treats as part of HEAD (the paged results download, `RESULT_PAGE` 500 with `.order('completed_at').order('session_id').range(…)` in cloud.ts, and `DRILL_PREFIX.keys = !/^(g|b|d|v)-/` in courseStart.ts:157);
- `6611a77b`: the TV round-20 review (docs).

The `lesson_id` migration 20261220000000 is live.

**Cross-spec basis:**
- SPEC-TEACHER-VIEW v20 (`c1a941ca`), canonical for the shared mechanisms, and docs/REVIEW-TEACHER-VIEW-round20.md;
- SPEC-PROGRESS-MODEL v7 (`085c8743`), plus the v8 draft in the working tree;
- SPEC-DAILY-ALLOCATION v11 (`fcb4dde9`), plus the v12 draft in the working tree and docs/REVIEW-DAILY-ALLOCATION-round11.md;
- docs/REVIEW-BADGES-round10.md.

**Treated as settled:**
- TV §4.2 is the home of the shared mechanisms;
- run recovery is dropped.

**What I re-ran or checked myself**

*Pacing.* `node scripts/badge-pacing-model.mjs --unreached --t3` reproduces §7.3 exactly:
- every non-Level median;
- T3 max 4 / 4 / 7 / 5 / 7 / 5;
- T3 > 6 only for keys-daily seed 1 and guitar-dedicated (all four seeds), each at 7;
- T4: casual 4 of 24, placed 16 of 24;
- the long-horizon list (T01 IV, D01 IV, D02 IV, D04 IV, E06 IV, S01 III–IV).

`git diff af1d0ba8 7c5af77e` changes no tier and no supply. Only the S01, S02, S05 and E05 trigger text changed in §1.3, so round 9's supply check (every tier ≤ 0.6 × supply) still holds.

*Live DB* (read-only catalog and aggregate queries):
- **`toneturn_friends()`:**
  - `pg_get_functiondef` is identical to 20261219000000:150–197;
  - its ACL is `{postgres, authenticated, service_role}`, with public and anon revoked at 20261219:198;
  - no SQL function depends on it, and its only caller is cloud/social.ts:50;
  - the `public` schema's default function ACL grants execute to anon.
- **Friendships:** `toneturn_friendships` has `created_at` and no acceptance time, and holds 0 rows.
- **Gifts:**
  - `toneturn_gifts` holds 0 rows, so the `ded:` backfill is a no-op today;
  - `toneturn_dedication_done`'s live body sets `done_at = now()` and then enqueues. It has the `g` record (`g.id`, `g.from_user`) the spec's insert uses.
- **League:**
  - `toneturn_leagues(user_id, week, tier, cohort, joined_at)` holds 2 rows, max tier 1;
  - `best_tier` is `max(l.tier)` over them (20261121000000:52);
  - the `bestLeague` setting is present on 2 profiles, max 1.
- `toneturn_badge_facts` does not exist yet, as expected.
- `toneturn_drill_items.state` is jsonb, so new `ItemState` fields travel without a schema change.

*Code read:*
- `ItemState` (drills/types.ts:1167; `channels` is `{ n, clean, best }` with **no date**);
- `mergeItem` / `mergeChannels` (drillMerge.ts);
- `itemPass` (ladder.ts:52) and `itemStatus` (drills/itemStatus.ts:17);
- `keyedLadder`, `levelKeyRows` and `levelLadder` (statusLadder.ts);
- `levelDrills` (plan.ts:131: keys × specs);
- `mergeResults` and `rebuildProgress` (sync.ts);
- `FriendRow` and `listFriends` (social.ts);
- `LADDER` (league.ts:23);
- `onBestTier` (App.tsx:4312, fired from `LeagueCard` mount, Compete.tsx:29);
- `improvBest` (progress.ts:483, `Record<string, number>`);
- `vocal.passed` (`number[]`, progress.ts:179), `counts.rushBpm` (progress.ts:1206) and `lastTierClear` (progress.ts:146);
- `PROGRESS_CUTOFF` (freshStart.ts:13, `2026-11-24T18:45:00Z`).

**Verdict: NOT CLEAN.** There are 2 blockers:
- **R1:** six channel-based definitions and F10 have no dated evidence at all. This is round 10's m1 class, and v11 fixed only five of the item definitions.
- **R2:** T02's `climbAt` dates tier II by a ×1.6 crossing that is not a tier.

Both are small. There are also 12 minor notes. Round 10's R1 is fixed.

---

## 1. Blockers

### R1. F06, F07, F08, E01 (instruments), E02, D02 and F10 have no dated evidence, so §2.1's crossing date, §2.3's "every def's `value` returns an `at` from synced evidence", B3(3) and D1's "same dates" cannot hold for them

**Evidence**
- **The rule.** §2.1 (v11) dates every tier by its crossing date, and §2.3:806 says a def whose evidence lacks a date fails B3(3) ("no 'now' fallback"). Round 10's m1 named D02 and F02–F17 among the item defs whose dates were not stable. v11's changelog row m1 fixes only T01, T03, D01, D08 (`closedAt` / `overAt`) and T02 (`climbAt`).
- **Channel-based defs have no date field.** These defs read `st.channels[...]`:
  - F06 and E02 (`page-sight`);
  - F07 and E01 on instruments (`ear-fresh`);
  - F08 and D02's `fingers` rung (`unaided`, statusLadder.ts:86).

  On HEAD a channel entry is `{ n: number; clean: number; best: number }` (drills/types.ts:1195). It holds no date, and `mergeChannels` takes the max per field. `passLog` and `history` do not record the channel, so they cannot date "the k-th fresh clean take". `firstClean.at` is not channel-specific either: an item's first clean take is often a known or page take.
- **F10 has no date field.** F10 reads `settings.improvBest[l] ≥ 0.9`, and `improvBest` is `Record<string, number>` (progress.ts:483). `set:improvBest@<at>` is only a session evidence id for the card. A second device has no date.
- **Consequence.** A builder must either invent a date (for example `last`, which moves, or "now", which is forbidden) or ship a B3(3) that fails. Two devices would then disagree on these keys' dates, which breaks D1 and B10. This is the same kind of gap round 10 ranked as a blocker for S01, S02 and S05.

**Fix**
- **Channel dates:**
  - add a set-once **`channels[ch].at`**: the date the channel's `clean` first became ≥ 1. Write it in `applyTake` and merge it at the earliest date in `mergeChannels`, like `firstClean`;
  - F06, F07 and F08 date by the earliest `at`;
  - D02's unit date is the latest of `closedAt` and `channels.unaided.at` over the unit's items.
- **E01 and E02 (Σ clean).** Choose one:
  - (a) count items with `clean ≥ 1` in the channel and date tier k by the k-th `at`. Under PM E0's novel-only rule, an item is fresh about once per shape. Re-run B11, which needs item supply ≥ shape supply, so it still holds;
  - or (b) keep a bounded per-channel log of clean dates (cap ≥ the top tier), merged as a union.
- **F10:** add a set-once `improvAt: Record<level, string>` beside `improvBest` (synced settings, merged earliest), written when the score first reaches 0.9. Or use a `badgeFacts` `chorus:<level>` `first` fact.
- **Name the date field for the remaining item firsts** (they exist, but are unnamed):
  - `firstClean.at` for F02, F04, F05, F11, F12 and F14–F17;
  - the earliest `closedAt` for F03 (instruments);
  - the latest `closedAt` over the level's items for F09.
- **Fixture.** Extend `badges-item-dates-second-device` with F06, E01 (instrument) and F10.

### R2. T02's `climbAt` has three slots (×1.4 / ×1.6 / ×1.8), but T02 has two tiers (×1.4 · ×1.8). "Tier k = the earliest `climbAt[k − 1]`" dates tier II by the ×1.6 crossing

**Evidence**
- §1.1:373 defines `climbAt: [string?, string?, string?]`, "set when the item's T02 ratio … first reaches ×1.4 / ×1.6 / ×1.8; T02's tier k date = the earliest `climbAt[k − 1]` over items".
- §1.3 T02, §1.4 and the v4 → v5 changelog (m7) give the tiers as **×1.4 · ×1.8**, with ×2.5 dropped. There is no ×1.6 tier.
- For k = 2, `climbAt[1]` is the ×1.6 date. That date is **earlier than the ×1.8 evidence**, and it exists on items that never reach ×1.8.
- If the earned test reads the `climbAt` slots, which is the set-once source v11 introduced, tier II is earned at ×1.6. That is unmeasured credit. If the test uses the live ratio, tier II is earned correctly but misdated.

**Fix.** Make it `climbAt: [string?, string?]` for ×1.4 and ×1.8, or index the slots by the def's own `tiers` array so the two cannot drift. State that the earned test and the date both read the same slot. Add T02 II to `badges-item-dates-second-device`.

---

## 2. Minor notes

1. **The `toneturn_friends()` recreate drops the revoke.**
   - The live function and 20261219:198 revoke execute from `public, anon`. The spec's migration only re-grants to `authenticated`.
   - The schema's default function ACL grants anon, and a fresh `create function` also grants PUBLIC.
   - The output is unharmed: with `auth.uid()` null, the result is empty. But the behaviour is not identical, and it reopens what 20261219 closed.
   - **Fix:** add `revoke execute on function public.toneturn_friends() from public, anon;` before the grant.
   - Also, "unchanged except three lines" is four: the return-type line plus the three marked lines.
   - Everything else matches the live body verbatim: the new column is last, the `rel` union types are fine, `since` is non-null only for `friend`, and there are no SQL dependents.
2. **S01's input has no carrier.**
   - `badgeCtx(p, s, now)` takes only Progress and Settings. The friends list lives only in the Friends screen's `listFriends()` call (social.ts:47–53).
   - **Fix:** name the carrier, for example a device cache `friendsSince: { id, since }[]` refreshed by `listFriends`, or a fourth `badgeCtx` input. State what signed-out or offline gives (no change to earned keys).
   - **Dates can differ across devices.** "Tier k by the k-th smallest `since`" over the **current** list means that after an unfriend or a block (`toneturn_blocked_either` filters rows), a fresh device dates later tiers later, or not at all. The earning device keeps the earlier date, because the log never raises a date. Add this to D1's and B10's accepted edges.
   - `since` is the request date, so S01 I can be dated before any friend was accepted. The spec states this and accepts it, which is fine.
3. **S02's date is when the client sees the league, not when the promotion happened.**
   - `onBestTier` runs when `LeagueCard` mounts (Compete.tsx:29) with `max(l.tier, l.bestTier)`, so `league` and `tier:S02#k` carry the device's clock at the first visit to the League tab. A tier crossed two weeks before that visit is dated at the visit. This is a "now" date, which B3(3) means to exclude, although the guard cannot tell.
   - The dated evidence exists on the server: `toneturn_leagues(week, tier)`, where `best_tier` is `max(tier)`.
   - **Fix:** either have the league RPC return the first week each tier was reached and use it as `at`, or have the server write `tier:S02#k` at the week's rollover (as `ded:`). Otherwise state the observation date as an accepted edge.
   - Live: the max tier is 1, so nothing is affected today.
4. **Migrated and first-fill facts have no `at`.**
   - §2.7 point 2 dates migrated `tier:` keys "by the fact's `at`". Several of those facts have none: `counts.rushBpm`, `gameTiers` cleared (only the last clear has `lastTierClear.at`), `vocal.passed` (`number[]`, which `vocal:<level>` "first pass date" needs), the `vocal.best['v8-3']` and `rangeMap` mirrors, and `settings.bestLeague`.
   - **Fix:** name the migration date. Use row or take dates where they exist (`vocal.takes`, `lastTierClear`), else the migration day, stated as the one exception to B3(3)'s no-"now" rule. No users, so this is a one-sentence decision.
5. **Items that closed before B0 never count.**
   - `closedAt`, `overAt` and `firstClean` are written only in `applyTake`. An item closed on HEAD counts for nothing in T01, D01, D08 and F03 until it is played again, and is then dated by that later take. The owner's calibration accounts are affected.
   - **Fix:** a one-time B0 backfill:
     - `closedAt` = the date of the `PASS_TAKES`-th qualifying `passLog` entry when `closed(st)` holds, else `last`;
     - `overAt` likewise;
     - `firstClean` from the oldest `history` entry.

     Or state the loss as accepted.
   - Add `closedAt`, `overAt` and `climbAt` to B12's and A-PM-3 step 1's "unchanged under a test take" lists, so that a test take on a legacy closed item cannot stamp `closedAt`.
6. **D01 and D08 rows still describe the live ladder.**
   - The D01 row says "levels lighting `keys12`", and the D08 row says "`lickLadder` base `closed`". §1.1 now says both count ever-closed items by `closedAt`. Restate the rows to match §1.1.
   - "The latest `closedAt` among its 12 key items" is wrong for most levels: `levelDrills` makes keys × specs items (plan.ts:133), and `levelKeyRows` takes the weakest per key. Say "among all of the level's items".
   - F09 needs the same rule (R1's naming list).
   - **Consistency with PM.** Counting ever-closed items is consistent with PM: PM §5.2 keeps a closed step's ✓ and seal when it goes `stale`, and promotion-not-full-bars counts the hardest items beaten. The live item status can still fall back to `almost` after a `targetBpm` rise, which only the ladder screens show.
7. **E05 under a late upload.**
   - `finePitch` is `'rebuilt'` on every `mergeSynced`. Earlier-dated trials from another device that arrive later can move the first prefix that meets the rule, or remove it. The earning device keeps its key and its earlier date, because the log never raises a date, while a fresh device differs.
   - Within one row set, "stored once, never falls" holds (fixture `badges-e05-never-falls`).
   - **Fix:** state it beside the late-month lowering as an accepted edge in D1 and B10.
8. **One `refused` list mixes permanent and transient causes.**
   - A key refused for its bound (`at > now() + 5 min`) because a device clock runs fast is "never retried". That device's later raises of the same `max` key never sync either.
   - **Fix:** return a reason (`prefix`, `server-only`, `cap`, `bound`) and mark only the first three as permanent. Or clamp `at` to `now()` on the server instead of refusing.
   - Also say where the refused mark persists (device-local storage). Re-sending after a reload is harmless, but it is unstated.
9. **The cutoff month's `chalwon:` never reaches other devices.**
   - The pull keeps rows with `at ≥ PROGRESS_CUTOFF` (2026-11-24T18:45Z), and `chalwon:<m>`'s `at` is `<m>-01`. So `chalwon:2026-11` is filtered out of every pull.
   - Once that month's `chal:` rows are pruned (13 months, because the server holds the `chalwon:`), a fresh device loses that month's tier, and P05 differs.
   - **Fix:** filter `chalwon:` (and P05's month keys) by month ≥ the cutoff's month, or exempt `chalwon:` from the `at` filter.
10. **Stale text in B3(2) and §2.3.**
    - B3(2) still says "S05 reads `granted` keys' presence through a `sharedLearned` view" and allows "`bestLeague` (S02)". Both contradict B3(5) and the v11 sources. Replace them with the `badgeFacts` `ded:*` view and the `league` / `tier:S02#*` view.
    - §2.3:806's list of evidence dates lacks the friendship `since`, the set-once item dates and `finePitch[L].at`.
11. **Stale pins** (round 10 m9 recurs).
    - The header says "v11 is in the working tree", but it is committed as `7c5af77e`.
    - It says "Verified against HEAD `91c2d437`" and "`src/` is unchanged since `dc769188`". But `1c82cbd4` (0.150.3) has since committed the paged download and the `v-` exclusion, and HEAD is `6611a77b`.
12. **Cross-spec drafts in the working tree.** None of these is a conflict with the pinned versions.
    - **PM v8** turns §3A.8 into pointers to BADGES §10 (v10) instead of copies. BADGES's "PM copies … word for word" (header :20, D8, §9's precondition, §10 status) should become "PM points to", or the §9 precondition never closes.
    - **DA v12** dates the weekly target. This follows DA round 11 S1: a pace flip re-scores past streaks, can mint P01 tiers from past days, and P04 has the same flaw. When it lands, §1.1's "today's settings for the past" and §2.1's accepted back-dating should change to "the target in force each week" (TV owns `streakDays`).
    - **TV round 20 R1** (`clearExitState()` fires on normal `#/play` flows) is TV-side, but D19 rests on `clearExitState()`.

---

## 3. Checklist answers

**1. Social sources.**
- **`toneturn_friends()` drop and recreate.** The body is the live one verbatim, and the column is added last, so it is safe. The ACL is not identical: the revoke from public and anon is missing (m1). The other gaps are S01's input carrier and the unfriend edge (m2).
- **`ded:` server-only facts.**
  - The insert point after `done_at = now()` is correct, and `at` equals `done_at` in the same transaction.
  - The key is 40 characters, it is never pruned, and it bypasses the client cap.
  - The client never puts it, and the RPC refuses it.
  - The backfill is correct and a no-op live (0 gifts).
  - The fresh-start delete and the cutoff apply.
- **`league` and `tier:S02#k`.** Converges across devices (`max`, `first`). The date is the observation time (m3), and migration has no `at` (m4).
- **`since`.** The request date; accepted and stated.

**2. Set-once item dates.**
- **Sound** for `closedAt` and `overAt`:
  - earliest-merge in `mergeItem` converges;
  - the jsonb `state` carries them;
  - the server put keeps the client-merged copy;
  - they survive the `passLog` (60) and `history` (200) trims and a `targetBpm` rise.
- "Counts once it has ever closed" fits PM §5.2 (closed steps keep their ✓ when stale) and the promotion rule.
- **Problems:**
  - `climbAt`'s third slot (R2);
  - the channel-based defs and F10, which have no date field (R1);
  - the legacy backfill and B12 (m5);
  - the D01 / D08 rows and the level-item count (m6).
- The cache needs nothing new, because items are not in `badgeFacts`.

**3. E05, tier backfill and `streakBest`.**
- **E05:** deterministic for a given row set (sorted re-apply); the late-upload edge is m7.
- **Tier backfill before overwrite:** correct for local writers. The server never overwrites without a client-written key, because clients write keys at the crossing. The migration's dates are undefined (m4).
- **`streakBest`:**
  - `max` with the run's last day is sound;
  - the record never falls, as intended;
  - it can be raised by a more lenient `streakWeekly` (accepted);
  - its device-local inputs only raise a record, never a badge.

**4. The put RPC's `{refused}`.** The return value and "a bad key rejects only itself" are stated. Never retrying is right for a prefix, a server-only key or the cap. It is wrong for a transient bound (m8).

**5. Triggers, supplies and pacing.**
- The model reproduces §7.3 exactly.
- No tier or supply changed.
- B11 holds as in round 9; R1's option (a) needs a B11 re-run.
- Trigger errors are R1 and R2.

**6. Consistency.**
- **TV v20:** the pointers resolve, and the `MEASURED_STREAK_FROM` gate is moot, as TV round 20 confirms (the cutoff is after it).
- **PM v7:** holds. The v8 pointer change needs BADGES's "word for word" wording updated (m12).
- **DA v11:** compatible; DA v12's dated target is pending (m12).

## 4. Round 10

| Item | Status |
|---|---|
| R1 S01 / S02 / S05 dates | **Fixed.** `since`, the `league` fact with `tier:S02#k`, and server-written `ded:` facts. Minor follow-ups: m1–m4 |
| m1 item dates | **In part.** T01, T03, D01, D08 and T02 have set-once fields, but channel defs and F10 have no date (R1), `climbAt` has the wrong slots (R2), and there is no legacy backfill (m5) |
| m2 E05 | Fixed (late-upload edge, m7) |
| m3 tiers before key | Fixed in the rule; migrated values have no `at` (m4) |
| m4 singles | Fixed (`tier:<def>`) |
| m5 `closedMonths`, `chalwon:` `at` | Fixed (cutoff-month edge, m9) |
| m6 refusals | Fixed (reasons, m8) |
| m7 Longest streak | Fixed (`streakBest`) |
| m8 lowering | Fixed (no card; back-dating accepted; D1 qualified) |
| m9 pins | **Stale again** (m11) |
| m10 TV gate | Fixed (flagged in §10; TV round 20 calls it moot) |

## 5. To be clean

- **R1:** add a set-once `channels[ch].at` (merged earliest) and an `improvAt` date, choose E01 / E02's counting, and name the date field for every item first.
- **R2:** give `climbAt` two slots that match T02's tiers.
- m1, m4 and m10 are one line each. Do m5 and m6 in the same pass as R1.

**Verdict: NOT CLEAN.**
