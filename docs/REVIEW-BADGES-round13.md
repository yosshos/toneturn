# Review: SPEC-BADGES v13, round 13 (independent)

**Reviewed:** docs/SPEC-BADGES.md at `e4f321ad` (branch `redesign-v2`, HEAD). `src/` and `supabase/` have not changed since `1c82cbd4` (0.150.3) and the live `lesson_id` migration 20261220000000. `git diff f05ed7ab e4f321ad` touches only docs.

**Cross-spec basis:**
- SPEC-TEACHER-VIEW v22 (`bb881841`), canonical for §4.2 and §4.2.1;
- SPEC-PROGRESS-MODEL v8 (`58ef7831`), with v9 in progress;
- SPEC-DAILY-ALLOCATION v12 (`121ef08a`).

**What I re-ran or checked myself**

*Pacing.* `node scripts/badge-pacing-model.mjs --unreached --t3` reproduces §7.3 exactly:
- every median in the table;
- T3 max 4 / 4 / 7 / 5 / 7 / 5 (casual, regular, dedicated, returner, daily, placed);
- T3 > 6 only for keys-daily seed 1 and guitar-dedicated (all four seeds), each at 7;
- T4 empty-week runs: casual 4 of 24, placed 16 of 24;
- the long-horizon list (T01 IV, D01 IV, D02 IV, D04 IV, E06 IV, S01 III–IV).

The v12 → v13 diff changes no tier and no supply.

*Live DB* (read-only catalog and aggregate queries):
- **`toneturn_league()`** (read in full) inserts one row per user per week, lazily. It is called from Compete.tsx:26 and TodayCards.tsx:141. The new row's tier is:
  - if a previous-week row exists: `prev.tier + toneturn_league_move(…)`, so the move is ±1 or 0;
  - else, if an older row exists: the last tier, minus 1 if it was ≥ 5 (decay, never a rise);
  - else (the first row): placement by rating, < 1000 → 1, < 1150 → 2, < 1300 → 3, otherwise 4;
  - finally clamped to 1..7.
- **`toneturn_league_move`:** a promotion needs xp > 0, a rank within the promote count, and 500 / 900 XP at tiers 5 / 6. A relegation needs n ≥ 10.
- **Tiers:** `LADDER` (league.ts:23–30) maps 4 / 5 / 6 / 7 to ♭7 / 9 / ♯11 / 13.
- **`toneturn_leagues` today:**
  - 2 rows, all in week 2026-11-23, max tier 1;
  - no user triggers;
  - 0 row pairs that would count as a promotion under v13's condition.
- **Other state:**
  - `toneturn_badge_facts` does not exist yet;
  - the DB `TimeZone` is UTC;
  - `toneturn_profiles`: 3 rows, none with `settings.improvBest`, so no live value is ≥ 0.9.

*Code read:*
- **Drill merge** (drillMerge.ts, in full):
  - `mergeItem`: `out = { ...base }`; the base is chosen symmetrically (takes, then last, then `stable`);
  - `unionLog` keeps the newest 60 entries, sorted by moment;
  - `mergeChannels` rebuilds `{ n, clean, best }`, so it drops any `at` unless that field is merged explicitly, as v13 now says.
- **Pass rule:** `itemPass` / `PASS_TAKES` 3 / `PASS_DAYS` 2 (ladder.ts:42–58) and `itemStatus` (itemStatus.ts:17).
- **Ladders:** `keyedLadder`, `levelKeyRows` and `lickLadder` (statusLadder.ts:86–129). `fingers` = every key closed **and** `memoryPassed` (`unaided.clean > 0`) on every item, which is exactly v13's D02 test on set-once fields. `levelDrills` (plan.ts:131).
- **Improv:** the `onImprov` handler (App.tsx:4960–4977). The `improvBest` write fires only when the score beats the stored value.
- **Daily minutes:** `dailyMinutes` writers at App.tsx:3122 (reward `raiseGoal`), :3301, :4506 (`onDailyGoal`) and SettingsScreen.tsx:78 / :84 (±). `dailyMinutesOf` is at practiceSession.ts:55.
- **Other:** `PROGRESS_CUTOFF` (freshStart.ts:13), `signOut` (cloud.ts:63), `myLeague` (compete.ts:44).

**Verdict: CLEAN.** There are no blockers, and 8 minor notes are given below. Round 12's R1 and R2 are fixed, and so are its 9 minor notes, apart from one list (m5 below) and the recurring pin drift (m8).

---

## 1. Blockers

None.

I checked the two round-12 blockers against the live function body.

**S02 (round 12 R1)** is correct against every `toneturn_league()` branch:
- **Placement:** there is no previous-week row, so `prev is null` and the trigger writes nothing.
- **Decay, or a hold after a gap:** the previous-week row is missing (that is why the `last` branch ran), so again `prev is null`.
- **Relegation, or no move:** `prev >= new.tier`, so nothing is written.
- **Real promotion:** `prev < new.tier`, and the trigger fills every threshold ≤ t with the promotion week. `least(at)` keeps any earlier key's date, so a relegation and re-promotion never moves a date, and the backfill order does not matter.
- **The SQL is buildable as written:**
  - `date − 7` works on a `date`;
  - `'tier:S02#' || t.k` concatenates the bigint ordinal;
  - the definer insert bypasses RLS;
  - `new.week::timestamptz` is Monday 00:00Z under the UTC `TimeZone`.
- **Today:** the backfill is a no-op (0 qualifying pairs).
- **The fixture** ("placed at 4, no S02; promoted 4 → 5 in week w, I and II dated w") matches the rule.

**The server clamp (round 12 R2)** converges:
- the device cache keeps its fast `at` until the next pull;
- `mergeBadgeFacts` then takes the earlier, server-clamped `at` (`first`: earliest; `max` / `min`: a tie in `v` keeps the earliest `at`);
- the reconcile sees no local value that beats the server's, so nothing loops;
- `badgeLogAfter` lowers the earning device's date to match.

Card evidence is not affected: the `'local'` evaluation that cards runs before the pull.

---

## 2. Minor notes

1. **Stale streak call text: the one place a literal build would re-score history.**
   - **The stale text.** Several places still give the pre-v22 call with a single `weeklyTarget`:
     - the P01 row (:543): `streakState(streakDays(p), settings.purchases, today, { weeklyTarget: settings.streakWeekly }).best`;
     - §1.1:417–418: `streakDays(p, weeklyTarget)` "(TV v20)" and `{ weeklyTarget }`.
   - **The canonical call.** TV v22 (TV:883) is `streakState(streakDays(p), purchases, today, { targetOn, weekStart })`.
   - **Why it is not a blocker.** The P01 row also says "the same call as the visible streak", and §1.1:421 is correct, so a careful build is right.
   - **Fix.** Replace both with the v22 call. Also update the stale items below:
     - §1.4's P01–P04 source cell should read `settings.streakWeeklyLog`, `settings.dailyMinutesLog` and `weekStart`, not `streakWeekly` / `dailyMinutes`;
     - header line 11 says "TV v21 logs per week";
     - the §9 precondition (:1434, "TV v20–v21") and §10 (:1571, `streakDays(p, weeklyTarget)`).
2. **A `weekStart` change re-buckets P02, B01 and Best week.**
   - **The edge.** DA §11.2 / TV:882 make `weekStart` synced and *changeable*, and it is not dated. Switching Monday ↔ Sunday re-groups every past week, so P02's and B01's counts and crossing dates can move.
   - **The effect.** Earned keys stay (D1), and `badgeLogAfter` can lower a date but never cards. A fresh device derives from the new buckets only, so it can differ from the earning device.
   - **Fix.** List it with §2.1's accepted date edges (no users; the setting is rarely changed), or say that a `weekStart` change applies from its own week.
3. **Ask TV: which `dailyMinutes` writers append to `dailyMinutesLog`.** This affects what P04 measures.
   - **The rule.** TV:881 appends a `dailyMinutesLog` entry "on an explicit pace change" (the same append rule as the target log).
   - **The gap.** HEAD also writes `dailyMinutes` from:
     - the Settings ± buttons (SettingsScreen.tsx:78, :84);
     - the reward's `raiseGoal` (App.tsx:3122);
     - `onDailyGoal` (App.tsx:4506);
     - App.tsx:3301.
   - **Why it matters.** Once a log exists, `minutesOn(day)` reads only the log. If these writes do not append, P04 judges days against minutes the learner no longer has. For example, after raising 15 → 60 in Settings, 12-minute days would still count as "full". That is credit against a plan the learner has left.
   - **Fix.** Ask TV to list every `dailyMinutes` writer as appending, or to make `minutesOn` fall back to the live setting for days after the last entry. This is not a BADGES change.
4. **Merge-stamped dates depend on sync order, though they converge.**
   - **The rule.** `mergeItem` stamps only "when … neither copy had stamped".
   - **An example:** A has 2 passes on day 1, B has 1 pass on day 2, and A plays a 3rd pass on day 3.
     - If B merges first, the merged state closes at the day-2 entry and B stamps day 2. That beats A's later day-3 stamp under the earliest rule.
     - If A's day-3 take lands before any merge, A stamps day 3 and the merge keeps day 3.
   - **The effect.** Every device converges, but the final date depends on when the devices synced. A fresh device that sees only the final rows gets whichever stamp won.
   - **Fix.** Always take `min(a.field, b.field, qualifyingDate(merged))` instead of stamping only when both copies are unset. The date is then a function of the union. This needs no new data: it uses the same `passLog` / `history` scan.
5. **S01 wording, and the list of `'sync'` paths.**
   - **The contradiction.** The S01 row says "Signed out or offline, the last cache of that user is used", but the same row clears the cache on sign-out.
   - **Fix:** "Offline, the user's last cache is used; signed out there is none, and earned keys stay."
   - **The missing path.** §2.2 (:732) names the four merge paths that run `'sync'` (`mergeSynced`, drill merge, facts pull, settings pull). Add the `friendsSince` refresh, which the S01 row already marks `'sync'`, so that the §2.2 list stays complete.
6. **S02 after an epoch bump, and how its date displays.**
   - **The epoch case.** The server fresh-start delete wipes `toneturn_badge_facts` but not `toneturn_leagues`. A tester kept at tier 6 therefore gets S02 I–III back, dated w, at their next real promotion (the fill-up rule). That is defensible, because they hold the tier through a real promotion, but say so beside "an epoch bump never brings V01, T05, G01, R03 or P05 back" (§2.3).
   - **The display.** S02's `at` is Monday 00:00Z, which a zone west of UTC renders as Sunday of the previous week. Show S02's date as its UTC week ("Week of …") to match the league's own week.
7. **F10's writer gate.**
   - **The problem.** The `chorus:` write lives inside the `improvBest` write, which fires only when `score > s.improvBest[level]` (App.tsx:4972). `improvBest` is a remote-wins key, so any device holding a pre-B0 or migrated `improvBest ≥ 0.9` with no `chorus:` key would never write one. "When the score first reaches 0.9" leaves this open.
   - **Fix.** Gate on "score ≥ 0.9 and no `chorus:<level>` in the cache", outside the `improvBest` comparison. No migration is needed: live, 0 of 3 profiles carry `improvBest`.
8. **Pins.**
   - The header says "v13 is in the working tree", but it is committed as `e4f321ad`.
   - It says "Verified against HEAD `53371100`", but HEAD is `e4f321ad` (docs only).
   - The §9 precondition still names A-PM "(v12)". That is harmless, because §10 is unchanged in v13.

---

## 3. Checklist answers

**1. S02.**
- It counts real promotions only (§1). Placement, decay, a hold after a gap and relegation all give nothing.
- The fill-up-to-t rule and the `least(at)` conflict rule are sound.
- The backfill, with the same `exists` condition, is order-free and a no-op today.
- Edges: m6.

**2. The put RPC's server clamp.**
- `least(at, now())` replaces `bound` everywhere in normative text. The changelog rows keep `bound` only as history.
- `badges-facts-fast-clock` (10 minutes fast for the whole run) tests the real case.
- The cache, merge and log converge (§1).

**3. Determinism and convergence of the new facts and dates.**
- **F10's `chorus:`:** deterministic (a `first` fact, earliest `at`, clamped). Writer gate: m7.
- **D02's ever-fingers rule:** it equals the live rung condition (`keyedLadder`: all keys closed and `unaided.clean > 0` on every item) applied to set-once fields. It is deterministic once `closedAt` and `channels.unaided.at` are merged at the earliest date.
- **`mergeItem`'s merge stamps:**
  - deterministic for a given pair, because the base choice and `unionLog` / `unionDays` are symmetric;
  - convergent through the re-push;
  - the date can depend on sync order (m4).

**4. The four-input evaluator.**
- `BadgeSocial` is in both signatures and in the §2.6 call.
- `friendsSince:<userId>` and `factsRefused:<userId>` are cleared on sign-out (cloud.ts:63 is the hook) and in the client fresh start.
- A refresh runs `'sync'` (S01 row), but §2.2's list lacks it (m5).

**5. TV v22 adoption.**
- `targetOn`, the seeded log, the last explicit pace, the union merge, `minutesOn`, `weekStart` (P02, B01, Best week, free-freeze refill), the reported `streak`, `TOOL_ROUTES` and `ownExitRef` all resolve to TV:876–883 and §4.2.1.
- **Leftovers:**
  - the stale single-target call text (m1);
  - the undated `weekStart` (m2);
  - TV's `dailyMinutes` append rule (m3).
- Nothing else re-scores history.

**6. Triggers, supplies and pacing.**
- The model reproduces §7.3 exactly; no tier or supply changed; B11 holds.
- S02's tiers 4–7 are reachable: tier 7 needs a promotion from 6 with rank 1 and ≥ 900 XP.

**7. Consistency.**
- **PM v8** points to BADGES §10 (pinned v10). §10 is unchanged in v13, so the pointer still delivers the right content.
- **DA v12** points to TV v22 §4.2 for the dated target, minutes and `weekStart` (DA:61–62, :1619). Its BADGES note (DA:1623, pinned v11) is compatible.

## 4. Round 12

| Item | Status |
|---|---|
| R1 S02 placement | **Fixed**: the trigger has the promotion condition, the backfill uses the same condition, the fixture is extended, and the result is correct against the live body. Edges: m6 |
| R2 `bound` retry | **Fixed**: server clamp, `bound` gone, fast-clock fixture |
| m1 F10 remote-wins | Fixed (`chorus:` `first` fact; `improvBest` display only); gate wording m7 |
| m2 D02 live ladder | Fixed (ever-closed and `unaided.at`, matching the rung) |
| m3 set-once dates on merge | Fixed (explicit merges and merge stamps); order dependence m4 |
| m4 backfill off-by-day | Fixed (first entry at which `PASS_TAKES` and `PASS_DAYS` both hold) |
| m5 carrier, user scoping, refresh | Fixed; §2.2 list and signed-out wording m5 |
| m6 cutoff clamp | Fixed (S02 `at_` and `streakBest` clamped) |
| m7 prefix order | Fixed (longest first, server-only first) |
| m8 E01 / E02 wording | Fixed (supply = shapes plus the keys dose) |
| m9 pins | Fixed for v12; **stale again** for v13 (m8) |

**Verdict: CLEAN.** The minor notes are wording, stated edges, or one cross-spec ask to TV (m3), and none blocks the build. Do m1 and m5 in the next edit; they are one line each.
