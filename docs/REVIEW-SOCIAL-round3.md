# SPEC-SOCIAL v2.2: review round 3

Doc status: review: round 3 of SPEC-SOCIAL v2.2 (2026-11-30)

**Verdict: NOT CLEAN.** 0 blockers, 2 major, 11 minor.

Both majors are in the weekly-duet model (§2.5 clause 4). One is a C6 violation that v2.2 introduced: the duet now survives a break in the partner's own streak. The other is the round-1 M3 dip, which still happens, now at the start of each week.

**Checked against:**
- `docs/SPEC-SOCIAL.md` v2.2, read from the working tree (now committed as f97e6993).
- TV v32 §4.1–4.4. The working tree also has TV v32.1, mid-edit, which applies A-SOC-TV-1..5. Its line numbers are given where they differ.
- PM v12 §10.2, BADGES v13.3 (§5.9, P / F / S families), DA v16 (§11.2 week start), and ZOOMOUT C1–C7.
- The live DB, read-only:
  - triggers and table/column grants on `toneturn_profiles`;
  - function ACLs and the default ACLs in `public` (`service_role` keeps EXECUTE after `revoke … from public, anon`);
  - grants on `toneturn_activity`, `toneturn_rooms` and `toneturn_class_goals`;
  - the CHECK and PK names on `toneturn_activity`, `toneturn_class_goals`, `toneturn_room_players` and `toneturn_rooms`;
  - the bodies of `toneturn_room_create_v2` and `toneturn_profile_guard`.
- `supabase/migrations` through 20261230, including 20261216 `class_settings` / `class_board`. The git add order of all 50 files is strictly increasing.
- `src/engine/bingo.ts`, `src/ui/BingoCard.tsx` / `BingoHost.tsx`, `src/ui/SettingsScreen.tsx`, `src/ui/Friends.tsx`, `src/ui/Compare.tsx`, `src/cloud/cloud.ts` and `src/storage/progress.ts`.

---

## Round-2 findings: status

| R2 | Status | Note |
|---|---|---|
| B1 `pins_ok` in a client-fired CHECK | **Fixed** | Granted to `authenticated`, and §1 states the rule. `service_role` keeps EXECUTE through its direct grant (live default ACL), so admin and edge writes still pass. `profile_guard` is security definer. The upsert fixture is right. The no-raise rewrite holds: CASE drops a constant-false arm without evaluating it, `jsonb_object_keys` runs only on objects, and `coalesce(…, false)` handles NULL |
| M1 entry expired before `pendingThrough` | **Fixed as specified** | But the `greatest(alive_through, …)` it adds to clause 4 causes major 1 |
| M2 stale `pendingThrough` | **Fixed** | Traced: a 6× partner reports on Monday, so `pendingThrough` = Tuesday. Tuesday is alive, Wednesday is not, and viewed Thursday the entry has expired. Note that `pendingThrough` simplifies to `we − need` whenever it is ≥ `first` |
| M3 week-boundary dip | **Partly fixed** | Monday holds now. The dip moves to the first day of the new week that the walk reaches with no report. See major 2 |
| Minors 1, 2, 3, 6, 7, 8, 11, 12 | **Fixed** | — |
| Minor 4 share at sign-in | **Partly fixed** | The reader the client adopts from is not callable. See minor 5 |
| Minor 5 PM step 4 / 6b | **Fixed** | A-SOC-PM-1/2. The live constraint is `toneturn_activity_kind_check`, so the same-name rule works |
| Minor 9 Bingo table | **Fixed** | Verified on HEAD: only BingoHost and BingoCard import `engine/bingo`, and nothing imports either. See minor 8 for the registry wording |
| Minor 10 hotfix lane | **Fixed** | See minor 9 for small gaps |

---

## Major

### M1. §2.5 clause 4: `greatest(alive_through, …)` brings back days on which the partner's own streak broke (C6)
**Problem.** v2.2 clause 4 marks d alive when `cur > 0`, `d ≥ p_ws`, `d ≤ today` and `d ≤ greatest(alive_through, pending_through)`. Nothing bounds d below by the start of the **current run**. In v2.1, `p_through` was `pending_through` alone, which daily mode never sets. v2.2 adds `alive_through`, so daily mode, the default target 7, now reaches clause 4 too.

Trace, with a daily partner and no freeze:
- Monday: practised.
- Tuesday: missed. Their own streak breaks.
- Wednesday: practised, so `cur` = 1 and `aliveThrough` = Wednesday.
- Viewed on Thursday before practice:
  - the entry qualifies (Thu ≤ Wed + 1), and `p_through` = Wednesday;
  - **Tuesday:** `cur` 1 > 0, Tue ≥ ws (Monday), Tue ≤ Thursday, Tue ≤ Wednesday. So clause 4 says **alive**;
  - the walk runs Wednesday (practised), Tuesday (clause 4), Monday (practised), and on into the previous week.

So the duet survives the break, and `best = greatest(stored best, n)` shows the inflated n. This happens to every daily-mode partner who misses a day mid-week and then practises again that week, which is common. C6 says the duet breaks when one partner's own streak breaks. My own side has the same flaw.

None of the `social-duet-weekly-rest` cases has a break followed by practice, so the fixtures pass.

**Fix.**
- Add **`runFrom`** to `dev[id].streak`: the first day of the current run, from the same `streakState` call. It is the day after the last uncovered day.
- `toneturn_shown_streak` returns `run_from` from the chosen entry.
- Clause 4 becomes `p_day >= p_run_from and p_day <= p_today and p_day <= p_through`. Every day in [runFrom, through] is practised or covered by definition, so this is sound, and the `p_ws` bound can go (see major 2).
- Add amendment A-SOC-TV-6 for the field, the reader and the bounds (`runFrom ≤` the row's day).
- Fixture `social-duet-break-restart`: the trace above. Tuesday is not alive. Viewed on Thursday the count is 1 (Wednesday) and the walk stops at Tuesday. Add a weekly variant: a 6× partner who skips Monday and Tuesday (the week is lost), then practises Wednesday to Sunday.

### M2. §2.5 / A-SOC-TV-2/3: the duet still dips early in each week for a weekly partner whose device has not run that week
**Problem.** Rest rows now reach the closed week's skipped days, but nothing reaches the **new** week's first skippable days until the partner's device runs.

Trace, with a 3× partner on Monday weeks:
- They meet the target on Friday. The Friday report writes rest rows for Saturday and Sunday. It has `aliveThrough` = Sunday (the next week fails if they never practise again) and `pendingThrough` = Sunday (`need` 0).
- They don't open the app on Monday or Tuesday. A 3× plan's natural Wednesday, Friday and Sunday pattern does exactly this.
- **Monday:** the entry qualifies (Mon ≤ Sun + 1). Monday is not alive (Mon > Sun), so the walk starts on Sunday. Sunday and Saturday have rest rows, and the count holds. This is what the fixture checks.
- **Tuesday:** the entry no longer qualifies (Tue > Sun + 1), so `toneturn_shown_streak` returns the fallback with null dates. The walk starts on Monday, Monday is not alive, and **the count is 0** (hidden).
- **Wednesday:** they practise. The new report covers Monday to Friday (`pendingThrough` = Friday), and the count comes back.

The partner's own streak was alive the whole time, so a C6 duet day was lost and then recovered. This is round-1 M3's dip-and-recover, now on Tuesday, every week, for partners who don't practise early in the week.

§2.5's "Stated limit" describes this case, "a partner whose device has not run at all in the current week". But for weekly-mode users that is the normal state early in the week, not an edge.

A related case with the same cause, in daily mode: a partner with a held freeze reports on Saturday (`aliveThrough` = Sunday, since the freeze covers it), skips Sunday, and does not open the app on Monday. On Monday, clause 4 cannot reach Sunday (Sun < `p_ws`), and the freeze row does not exist yet. The count drops to 0 until the device runs.

**Fix.**
- Define `pendingThrough` as the last skippable day **across the week boundary**. When the current week's need is 0, it is `we + (7 − t_next)`, the next week's opening slack, with t_next = `targetOn(we + 1)` and the stub rule (`stubSessions`) applied when the next week is a stub. It is still a "stale-sound" bound: a silent partner who never practises again is alive exactly through the next week's last skippable day. For a 3× partner that is next Thursday.
- Bound it at report day + 13 in TV's bounds row.
- Together with M1's `runFrom` lower bound in place of `p_ws`, this covers both the new-week days and the prior-week days that a held freeze covers.
- Extend the "week boundary" fixture: with the partner still silent, viewed on Tuesday and on Thursday of the new week the count holds; viewed on Friday the walk ends at Thursday; viewed on Saturday the count is 0.
- Add a daily freeze-on-Sunday case viewed on Monday.
- Reword the "Stated limit" to the remaining case: no report at all in the last `through + 1` days.

---

## Minor

1. **TV §4.4 `dev` unit row omits `pendingThrough` (TV v32:1533; v32.1:1567).** The row still reads `streak {cur, best, aliveThrough, at}`, and `tv-projection-whitelist` keys on that shape. A whitelist that drops unknown keys would strip `pendingThrough` before it reaches the server, and clause 4 would never fire. **Fix:** add a row to A-SOC-TV-1 that sets §4.4's shape to `streak {cur, best, aliveThrough, pendingThrough?, runFrom?, at}`. The whitelist fixture asserts both keys survive the merge and the projection.

2. **`pendingThrough` has no bound.** TV's bounds row (v32.1:1381) bounds `aliveThrough ≤ row day + 21`, but nothing bounds `pendingThrough`. Yet it now sets entry validity. A malformed entry, such as year 9999 or a day before the row's day, keeps the entry valid and clause 4 open until the 22-day scan window ends. **Fix:** clamp `row day ≤ pendingThrough ≤ row day + 6` (+ 13 after M2) on merge, and add the same clamp to the bounds row.

3. **`toneturn_shown_streak` picks the dates of the highest-`cur` device, with no tie-break.** Two devices with equal `cur` (the usual case), or a stale device with one more device-only day, can supply an older `aliveThrough` / `pendingThrough`. Clause 4 then ends early even though a fresher qualifying entry exists. **Fix:** among qualifying entries take the max `cur`, break ties by the latest `at`, and take `p_through` as the greatest through-date among entries with that `cur`. State this in A-SOC-TV-1.

4. **Daily mode: a held freeze makes today alive before practice.** `aliveThrough` counts the freeze that would cover today if the partner skipped it ("covered … freeze … with no further practice"). So for a daily partner with a freeze, today ≤ `aliveThrough`, clause 4 is true, and `kept_today` is true at midnight. This contradicts §2.5 ("In daily mode it never does before practice") and the daily-mode fixture's "`kept_today` is false at midnight". **Fix:** either say that a held freeze makes today count (C6: the streak cannot break today) and give the daily fixture a no-freeze partner, or define `aliveThrough` without any freeze not yet consumed. The first is simpler and true to C6.

5. **§2.1 share refusal and sign-in: the client cannot read the value it must adopt.** `toneturn_share_level` is internal (revoked from `authenticated`), and `toneturn_set_share` raises on refusal, so it returns nothing. "Adopts the server value" at sign-in names no reader either: `toneturn_my_profile` is not amended. **Fix:** name the reader, which is the `toneturn_friends()` me row's `share`. Or have `set_share` return the capped `toneturn_share_level(me)` instead of raising, with the client treating a returned value ≠ requested as the refusal. Also reword "Unknown-age adults" as "Players with no birth year": the client cannot know they are adults.

6. **Rest-row delivery has no retry.** The rows are sent once, "as soon as the week's target is met". If that call fails (offline on that day, the app closed mid-sync), the week-boundary cover never arrives. **Fix:** on every sync, the client re-sends the covered `rest` and `fermata` days of the current and previous week. This is idempotent: `on conflict do nothing`.

7. **Fresh start leaves future rest rows behind.** `rest` rows now reach up to 7 days ahead. A fresh-start round (epoch bump plus server delete) that does not clear `toneturn_streak_cover` leaves those days alive for duets after the streak is wiped. **Fix:** add `toneturn_streak_cover` to the fresh-start server delete, and say so in §2.5.

8. **A-SOC-TV-4 registers the wrong thing.** TV's registry lists **call sites** of the row writers (`applyResult(` / `recordCompletion`). `bingoResult` in the pure `engine/bingo.ts` can only build the row: bingo.ts imports `lesson` and `pitch`, and no storage module. **Fix:** register the Online room screen's Bingo branch, where it calls `store.recordCompletion(bingoResult(…))`. Name `bingoResult` as the row builder that `tv-kind-parity-sql` and `tv-duration-buckets-match` run over.

9. **§6 hotfix lane and `social-migration-versions-grow`: small gaps.**
   - The lane is also the only lane for **other specs' unplanned migrations** (TV phases after 0, DA, LT, TEACHER-CLASS 1b). Call it the "unplanned lane", not the hotfix lane.
   - Files added in one commit share `%ct`, so the order between them is undefined. Compare commit by commit: every file in a commit must exceed every file of earlier commits.
   - Say that once every planned version is present, the upper bound lapses.

10. **§2.5, editorial.** The paragraph "It reads them from `streakState`'s covered-day output…" sits after the "Stated limit" bullet, so its "It" (the client report) has lost its referent. Move it under "The client reports covered days". The limit's wording also needs M2's update.

11. **Pre-existing, outside this round's fixes: direct profile writes bypass the young cap and moderation.** Live, `authenticated` holds table-level UPDATE on `toneturn_profiles` under the own-row policy, and that covers `birth_year` and `photo_held`. `toneturn_profile_guard` checks neither.
   - A young player can write an adult `birth_year` straight through PostgREST, which lifts the new young cap (§2.1) and young mode (§10.1).
   - A held player can clear `photo_held`.
   - **Fix:** in S0, `revoke update (birth_year, photo_held, nickname_changed_at, display_name, rating, rating_at, rating_peak, rating_provisional, friend_code, created_at) on toneturn_profiles from authenticated`, leaving the columns `pushSettings` and the client write. Or have the guard keep `old.photo_held` and allow `birth_year` only from null.
   - The new `share_stats` and `pins` are safe to write directly: they are capped on read and checked by CHECK.

---

## Verified correct (no finding)

- **Duet fixtures, traced by hand against the SQL as written:**
  - Monday/Tuesday/Thursday: report Tuesday, `pendingThrough` = Saturday, valid through Sunday; Wednesday and Thursday alive; on Thursday's practice, rest rows for Wednesday, Friday, Saturday and Sunday.
  - Stale 6×: Tuesday alive, Wednesday not.
  - Week boundary viewed on **Monday**: holds.
  - Daily mode with no freeze: today not alive.
  - Week fails: provisional days through Saturday, then 0 on the next Monday; `best` is never written by the view.

  M1 and M2 above are the cases the fixtures miss.
- **`toneturn_report_streak_cover`:**
  - each entry runs in its own subtransaction, so a bad date is skipped whether `to_date` raises or rolls over;
  - a scalar element gives NULL `->>`, which is skipped;
  - `current_date + 7` covers a UTC+14 partner's week end exactly.
- **`toneturn_class_week`:**
  - the formula is right for every `week_start`, and `ends_at` is the end of `we` in `week_tz`;
  - the re-key UPDATE is valid (lateral SRF in `FROM`) and never collides with `toneturn_class_goals_pkey (class_id, week)`;
  - classes behind UTC at deploy time gain from the re-key, and other week starts are harmless (goals carry over).
- **Live constraint names** match the spec's drops: `toneturn_activity_kind_check`, `toneturn_room_players_nickname_check`, `toneturn_rooms_kind_check` and `toneturn_rooms_rounds_check`. `room_create_v2` has no rounds check of its own, so 24-call Bingo rooms pass once the CHECK is widened.
- **Table grants:** `toneturn_activity` and `toneturn_class_goals` have no client grants. The new tables revoke the default-ACL grants explicitly, which is needed because the live default ACL gives `anon` and `authenticated` everything on new tables.
- **Share carry-over:** the backfill reads a synced key (`portableSettings` keeps `shareStats`, and `freshStart` keeps it). Today's server serves no share field and the client defaults to visible, so S1 is never less private than HEAD.
- **Pins:** the effort filter `^(P[0-9]{2}|S02|F[0-9]{2})(:|$)` matches A-SOC-B-1. BADGES §5.9 still says only "P and S02", which A-SOC-B-1 amends.
- **Migration order:** strictly increasing over git history (max 20261230000000). No other spec plans a version between 20261231 and 20270106 outside §6.
