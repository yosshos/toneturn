# Review: SPEC-BADGES v12, round 12 (independent)

**Reviewed:** docs/SPEC-BADGES.md at `f05ed7ab` (branch `redesign-v2`, HEAD). Since v11 (`7c5af77e`), `src/` and `supabase/` changed only in `1c82cbd4` (0.150.3: the paged download and `DRILL_PREFIX.keys`). The `lesson_id` migration 20261220000000 is live.

**Cross-spec basis:**
- SPEC-TEACHER-VIEW v21 (`f982a898`);
- SPEC-PROGRESS-MODEL v8 (`58ef7831`);
- SPEC-DAILY-ALLOCATION v11 (`fcb4dde9`), with v12 in progress;
- the coordinator's note of 2026-11-30 on TV round 21. That note says three streak rules are decided and TV v22 will carry them: a target change applies from its own day, the global target comes from explicitly set paces, and the teacher and friends see the device-reported streak. BADGES text that still says "the target in force that week" is therefore a follow-up for v13, not a finding.

**What I re-ran or checked myself**

*Pacing.* `node scripts/badge-pacing-model.mjs --unreached --t3` reproduces §7.3 exactly:
- every median;
- T3 max 4 / 7 / 5 / 7 / 5 (casual 4, regular 4, dedicated 7, returner 5, daily 7, placed 5);
- T3 > 6 only for keys-daily seed 1 and guitar-dedicated (all four seeds), each at 7;
- T4: casual 4 of 24, placed 16 of 24;
- the long-horizon list (T01 IV, D01 IV, D02 IV, D04 IV, E06 IV, S01 III–IV).

`git diff 7c5af77e f05ed7ab` changes no tier and no supply. The only row changes are trigger and date text.

*Live DB* (read-only catalog and aggregate queries):
- **`toneturn_leagues`** is `(user_id uuid, week date, tier int, cohort int, joined_at timestamptz default now())`. It has no user triggers and holds 2 rows (week 2026-11-23, max tier 1).
- **Its only writer is `toneturn_league()`** (read in full). It inserts one row per user per week, lazily, when the client calls it:
  - if a previous-week row exists: `prev.tier + toneturn_league_move(…)`;
  - else, if any older row exists: the last tier, minus 1 if it was ≥ 5;
  - **else (first row ever), placement by `toneturn_profiles.rating`: < 1000 → 1, < 1150 → 2, < 1300 → 3, otherwise 4.**
- **`toneturn_friends()`**:
  - the result has the 17 columns the spec lists, ending in `course_levels`;
  - its ACL is `{postgres, authenticated, service_role}`;
  - `toneturn_friendships` now holds 1 row.
- **Other tables:** `toneturn_gifts` holds 0 rows, and `toneturn_badge_facts` does not exist yet.
- **The results table** has the same `completed_at <= now() + interval '5 minutes'` bound (init.sql:30).

*Code read:*
- **Drill items:**
  - `ItemState` (drills/types.ts:1167; `channels` is `{ n, clean, best }`);
  - `applyTake` writes channels through `tallyChannel` (ladder.ts:151);
  - `itemPass` (ladder.ts:52) and `itemStatus` (itemStatus.ts:17). "Closed" is the same `itemPass(...).target` in both.
- **Drill merge and sync:**
  - `mergeItem` / `mergeChannels` (drillMerge.ts). `out = { ...base }`, so any new field must be merged explicitly;
  - the drill sync re-push of merged-but-different rows (cloud/drillSync.ts:111–112);
  - `toneturn_drill_items_put` overwrites `state` whole (20261211:32).
- **Ladders and the daily dose:**
  - `keyedLadder` / `levelKeyRows` / `memoryPassed` (engine/statusLadder.ts:86–110);
  - `sightDrill` (engine/channelPlan.ts:277). Its piano dose is a new generator option, so a new item id, every day (`if (… items[d.itemId]?.takes) d = null`).
- **Settings and friends:**
  - `improvBest`'s only writer, App.tsx:4972 (`updateSettings`);
  - `mergeCloudSettings` (progress.ts:550: `{ ...local, ...remote }`, so remote wins per top-level key) and the pull effect (App.tsx:728–749, where only `purchases` is unioned);
  - `listFriends` callers (Friends.tsx:57, GrooveOff.tsx:82);
  - `PROGRESS_CUTOFF` (freshStart.ts:13, `2026-11-24T18:45:00Z`).

**Verdict: NOT CLEAN.** There are 2 small blockers and 9 minor notes:
- **R1:** S02 I is earned by an Elo placement with no league week. This breaks D12 ("effort badge") and §2.3 ("It reads no Elo").
- **R2:** the `bound` retry cannot land for the case it exists for.

Round 11's R1, R2 and its 12 minor notes are fixed, apart from the stale pin (m9 below).

---

## 1. Blockers

### R1. S02's trigger credits the rating placement, so a strong newcomer gets League ♭7 (S02 I) with no league week

**Evidence**
- **The placement.** `toneturn_league()` places a user's **first** row from `toneturn_profiles.rating`: `else 4` when the rating is ≥ 1300. Tier 4 is ♭7 in `LADDER` (league.ts:27), which is S02's tier I threshold.
- **The trigger counts it.** The v12 trigger (§2.3) fires `after insert … on toneturn_leagues` and writes `league` and `tier:S02#1` whenever `new.tier >= 4`. It has no promotion condition. The backfill "runs the same two inserts over every existing row", so it has none either.
- **This contradicts the spec in three places:**
  - **S02's own row** says it is "dated by **the real promotion week**", but a placement row is not a promotion;
  - **D12** accepts S02 as an *effort* badge (XP rank in a weekly cohort);
  - **§2.3** says the context "reads no Elo (PM §2.6)", yet here the Elo rating mints the badge.
- **The scale.** A learner with an Ear rating ≥ 1300 (an experienced musician) gets S02 I on their first visit to the League tab, before earning any league XP. That is unmeasured credit for the thing S02 measures.
- **Not new in v12.** v11's `onBestTier` mirror read `max(l.tier, l.bestTier)` and had the same hole. v12 now states the promotion rule but does not enforce it.
- **The decay branch is fine.** For a returner, "the last tier minus 1 when ≥ 5" never raises a tier.

**Fix.** Count a tier only when the row is a real promotion. In the trigger and the backfill, add:

```sql
and exists (select 1 from public.toneturn_leagues p
            where p.user_id = new.user_id and p.week = new.week - 7 and p.tier < new.tier)
```

That writes `tier:S02#k` for each threshold `min_tier` with `p.tier < min_tier <= new.tier`, so a placed-at-4 learner earns S02 I only when promoted from 3, and S02 II when promoted to 5. Use the same condition for `league`. The other option is to cap the first placement at tier 3 in `toneturn_league()`, but that is a product change. Either way:
- state it in the S02 row;
- extend `badges-social-dates` with "placed at tier 4 by rating, no S02; promoted to 5 in week w, S02 I and II dated w". Choose whether S02 I is also dated w. The simplest rule is that every threshold crossed by the promotion gets w.

### R2. The `bound` retry re-sends with `at` "clamped to the device's view of now", which is still ahead when the device clock is fast, so it never lands

**Evidence**
- **The rule.** §2.3 says: "`bound` is retryable: a clock-skew refusal (`at > now() + 5 min`) is re-sent at the next reconcile, with `at` clamped to the device's view of now if it is still ahead."
- **Why it fails.** The only way to get `bound` is a device clock more than 5 minutes ahead of the server. On that device, "the device's view of now" is still more than 5 minutes ahead, so every retry is refused again for as long as the skew lasts.
- **What this costs:**
  - every fact this device writes (each `max` raise carries the device's `at`) stays invisible to the other devices;
  - this is the D1 / B10 failure that round 11 m8 named, and the stated mechanism does not fix it;
  - the fixture `badges-facts-bound-retry` ("re-sent and lands") passes only for a skew that has already ended.

**Fix** (one line either way).
- **(a) Preferred:** the RPC clamps on the server, `at := least(at, now())`, instead of refusing. `bound` then disappears as a reason. A `first` key dated a few minutes early or late is harmless.
- **(b) Alternatively:** the client clamps to its estimate of server time (the pull's response time) and keeps `bound` retryable.

Update the fixture so the device clock is 10 minutes fast for the whole test.

---

## 2. Minor notes

1. **F10's sources sit in a remote-wins settings blob.**
   - **The problem.** `mergeCloudSettings` takes the remote value per top-level key, and the pull runs once per sign-in (App.tsx:728). Only `purchases` is unioned. So "`improvAt` merged at the earliest date" needs a new rule that the spec does not place. And F10's *earned test* reads `improvBest[l] ≥ 0.9`, which on HEAD is remote-wins: a device holding a stale blob pushes it and lowers `improvBest` on the server and, at its next pull, on the earning device. A fresh device then derives no F10, which breaks B10.
   - **Fix:**
     - name the merge: in the pull effect, union `improvAt` and keep the earliest per level, as `purchases` is unioned at App.tsx:739;
     - make F10 earned by `improvAt[l]` present, with `improvBest` used only for display;
     - or move it to a `badgeFacts` `chorus:<level>` `first` key. This is the reason §2.3 itself gives for not keeping facts in settings.
2. **D02 still reads the live ladder.**
   - The `fingers` rung needs every key `closed` *now* (`keyedLadder`, statusLadder.ts:96), so a later `targetBpm` rise turns it off. D01 and D08 moved to ever-closed for exactly this reason (B10: a fresh device would not derive the key).
   - **Fix:** state D02 as "every item of the unit, in every key, has `closedAt` and `channels.unaided.at`", which matches its date rule.
3. **Set-once dates are stamped only in `applyTake`.**
   - Two devices' merged `passLog` / `cleanBpm` / `firstClean` can satisfy `closed`, T03 or a T02 ratio with no take on either device seeing it. The field then stays unset until the item's next take, and is dated by that take.
   - The data never mis-credits (nothing is earned early), and the devices converge through the re-push.
   - **Fix:** either stamp the date in `mergeItem` when the merged state first meets the rule (dated by the qualifying `passLog` entry), or state the delay as an accepted edge.
   - Also say that `mergeItem` merges `closedAt`, `overAt`, each `climbAt` slot and `channels[ch].at` explicitly (earliest). `out = { ...base }` would otherwise take the base copy's value.
4. **The backfill date for `closedAt` is slightly off.**
   - "The `PASS_TAKES`-th qualifying `passLog` entry" ignores `PASS_DAYS` (2). With 3 passes on day 1 and one on day 2, closure happens at the day-2 entry.
   - **Fix:** use "the first entry at which both counts hold". The same applies to `overAt`.
5. **S01's carrier wiring.**
   - The S01 row says `badgeCtx` takes a fourth input, `social`. But §2.1 still declares `badgeCtx(p, s, now)` and `evaluateBadges(progress, settings, now)`, and the §2.6 code calls `evaluateBadges(p, settings, now)`. Update the signatures.
   - The KV caches `toneturn.friendsSince` and `toneturn.factsRefused` are not keyed by user:
     - a second account signing in on the same device inherits the first account's friends (S01 credit) and refusal marks;
     - **fix:** key both by user id, and clear them on sign-out and in the client fresh start.
   - Say that a cache refresh triggers a `'sync'` evaluation, or the next one picks it up.
6. **The cutoff clamp covers `chalwon:` and P05 only.**
   - S02's `at` is the league `week` (a Monday at 00:00 UTC). A future epoch whose cutoff falls mid-week makes that week's S02 facts fail the pull's `at ≥ PROGRESS_CUTOFF` filter on every device. `streakBest` on the cutoff day has the same edge.
   - Today's cutoff week (2026-11-23) has max tier 1, so nothing is affected now.
   - **Fix:** apply the same `max(at, PROGRESS_CUTOFF)` rule to the server-written S02 keys (in the trigger) and to `streakBest`, or state it.
7. **Prefix-match order.** The rule table has both `tier:` (client, `first`) and `tier:S02#` (server-only). Say that the server-only prefix is checked first (longest prefix wins). Otherwise a client put of `tier:S02#1` falls under `tier:` and is accepted.
8. **The E01 / E02 wording on B11.**
   - "Item supply ≥ shape supply … shape supplies are lower bounds" points the wrong way. Under PM E0's novel-only rule, transposed repeats are known, so the count of items with a fresh clean take is about the shape count (an upper bound on reachable items), not the item count.
   - B11 still holds because the tiers were set at ≤ 0.6 × the shape counts. For keys, `sightDrill` makes a new item id every day, so E02-keys stays `'unbounded'`, up to the 5,000-row drill cap, and 250 ≤ 3,000.
   - **Fix:** reword so that supply = shapes (plus the daily dose on keys).
9. **Stale pins.**
   - The header says "v12 is in the working tree", but v12 is committed as `f05ed7ab`.
   - It says "Verified against HEAD `58ef7831`", but HEAD is `f05ed7ab` (docs only).
   - Leave the v13 pin of TV v22's three streak rules (the coordinator's note) as a follow-up. §1.1's "each week read with the target in force that week" is superseded by "from its own day".

---

## 3. Checklist answers

**1. The new evidence dates.**
- **`channels[ch].at`:**
  - written in `applyTake` (where `tallyChannel` runs, ladder.ts:151) and merged earliest in `mergeChannels`. This is sound, provided the merge is written explicitly (m3);
  - backfilled as `last` (a stated gap);
  - F06, F07 and F08 date by it, and E01 / E02 count items and date by the k-th `at`;
  - B11 still holds, with only a wording slip (m8).
- **`improvAt`:** the date is right. The merge is unplaced, and the earned test is remote-wins (m1).
- **`firstClean.at`:** named for F02, F04, F05, F11, F12 and F14–F17. Backfilled from the oldest clean `history` entry.
- **`closedAt`:** right for D01, D08, F03 and F09. The backfill off-by-day is m4, the merge-only crossing m3.
- **`climbAt`:** two slots indexed by T02's `tiers`, with the earned test and the date on the same slot. Round 11's R2 is fixed.
- **The drill-items server put overwrites whole.** Convergence relies on the client merge plus the re-push (drillSync.ts:111), which exists.

**2. S02 server-written.**
- **The trigger:**
  - the key and value types match the live table (`week date` → `timestamptz` is fine);
  - `league` keeps the max, and `tier:S02#k` keeps the earliest;
  - the backfill is a no-op today (max tier 1);
  - **but it counts the rating placement (R1).**
- **Client rules:** no conflict, apart from prefix order (m7). Server-only keys are never put, the cache merges them by the same rules, and the fresh-start delete and cutoff apply (cutoff-week edge, m6).

**3. S01's `friendsSince` cache:** sound as an input. The signatures, user scoping and refresh trigger are m5.

**4. Refusal reasons:**
- `prefix`, `server-only` and `cap` are permanent and kept in `toneturn.factsRefused` (user scoping, m5);
- **`bound` is retryable in name, but cannot land under persistent skew (R2).**

**5. `PROGRESS_CUTOFF` clamp:** correct for `chalwon:` and P05 (the cutoff month now passes the filter, and every device dates it alike). It does not cover S02 / `streakBest` (m6).

**6. Triggers, supplies and pacing:**
- the model reproduces §7.3 exactly;
- no tier or supply changed;
- B11 holds, including E01 / E02 by item count;
- the one trigger error is R1.

**7. Consistency:**
- **TV v21:** the pointers resolve. The coordinator's v22 streak rules are a pin follow-up (m9).
- **PM v8:** it points to BADGES §10 (pinned v10). v12's additions to A-PM-3 step 1 and B12 (`channels[ch].at`, `climbAt` and the rest) arrive through the pointer, so no re-copy is needed.
- **DA v11:** compatible. DA v12's dated target is TV-owned.

## 4. Round 11

| Item | Status |
|---|---|
| R1 undated channel firsts, E01 / E02, F10 | **Fixed**: `channels[ch].at`, item counts for E01 / E02, `improvAt`, named dates. Follow-ups: m1 (F10's merge and earned test), m2 (D02 live ladder), m3 |
| R2 `climbAt` slots | **Fixed** (two slots indexed by `tiers`; test and date read the same slot) |
| m1 friends revoke | Fixed (`revoke … from public, anon`; "four lines") |
| m2 S01 carrier | Fixed; signature and user-scope slips (m5) |
| m3 S02 observation date | Fixed by the trigger (real week); new placement hole (R1) |
| m4 migrated values without `at` | Fixed (row / take dates, else migration time, the one B3(3) exception) |
| m5 legacy item dates | Fixed (backfill; B12 / step 1 list the fields); off-by-day (m4) |
| m6 D01 / D08 rows | Fixed (ever-closed, all of the level's items) |
| m7 E05 late upload | Fixed (stated in §2.1 and D1) |
| m8 refusal reasons | Fixed in form; the `bound` retry does not land (R2) |
| m9 cutoff-month `chalwon:` | Fixed (clamp, fixture `badges-chalwon-cutoff-month`); S02 analogue (m6) |
| m10 B3(2), §2.3 evidence list | Fixed |
| m11 pins | **Stale again** (m9) |
| m12 cross-spec drafts | Fixed (PM points, TV v21 dated target, D19 on §4.2.1) |

## 5. To be clean

- **R1:** add the promotion condition to the S02 trigger and backfill (or cap the placement at 3), and extend the fixture.
- **R2:** clamp `at` on the server (or to server time) and fix the fixture.
- Do m1 (F10 earned by `improvAt`, with the merge named) and m2 (D02 ever-closed) in the same pass; each is one or two lines. The rest are wording.

**Verdict: NOT CLEAN.**
