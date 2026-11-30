# SPEC-SOCIAL v2.1: review round 2

Doc status: review: round 2 of SPEC-SOCIAL v2.1 (2026-11-30)

**Verdict: NOT CLEAN.** 1 blocker, 3 major, 12 minor.

**Checked against:**
- the live DB, read-only through `.claude/tools/db-query.py`: the constraints on `toneturn_profiles`, `toneturn_lesson_results` and `toneturn_friendships`; column grants and policies on `toneturn_profiles`; table grants; every live function that reads `display_name` or `rating` or calls `week_measure`; the signatures of `room_create`, `week_measure`, `streak` and `report_streak_days`; the columns of the tables S1 reads;
- migrations through `20261230000000`, including the bodies of 20261111 / 20261117 rooms, 20261130120000 `room_join` / `duels_mine`, 20261205 `duets_view`, 20261216 `class_settings` and 20261122 `is_young`;
- TV §4.2 (the reported streak, :1049; R2 :213; the readers row :1407), TV §4.3 `class_settings` (:1401), PM v12 §10.2, BADGES F20/F21, P, S02 and K ids, TEACHER-CLASS §6.4–6.5, ZOOMOUT C1–C7;
- src/engine/bingo.ts, src/ui/BingoCard.tsx, src/cloud/rooms.ts, src/cloud/cloud.ts, src/engine/stats.ts, src/ui/Online.tsx.

---

## Round-1 findings: status

| R1 | Status | Note |
|---|---|---|
| B1 league unknown age | **Fixed** | §3.2 keeps `p.birth_year is null` and the join, and adds the block rule. The fixture has the case |
| B2 version order | **Fixed** | PM v12 §10.2 already uses `20261231000000`. No other spec plans a version in 20261222–20270106. The git add order of all 50 migration files is already increasing, so the guard passes on today's history. See minor 10 for the hotfix lane |
| B3 `'jazz'` room kind | **Fixed** | — |
| M1 NULL payload | **Fixed** | See minor 6, a hardening note on evaluation order |
| M2 widened `streak_days` | **Fixed** | `toneturn_streak_cover` is separate, and `toneturn_streak` is untouched |
| M3 weekly duet dips mid-week | **Not fixed** | The `pendingThrough` design does not work as specified. See major 1–3 |
| M4 legacy `room_create` | **Fixed** | — |
| M5 duel names | **Fixed** | The live `display_name` readers are exactly the two owned functions, plus the allow-list. See minor 1 |
| M6 Sunday-week goal | **Fixed** | See minor 7, the transition week |
| M7 Bingo claims | **Fixed** | The SQL runs: `FOUND` is set after `insert … on conflict do nothing`, the regex allows 4–16 cells, and `called = round + 1` is right for both open and closed rounds |
| Minors 1–8 | **Fixed** | — |
| Minor 9 copy | **Partly fixed** | The duet count is fixed. Cheers and the friend effort line are still open: see minor 2 |
| Minor 10 emoji regex | **Fixed** | See minor 11 for its scope |

---

## Blocker

### B1. §3.3: `toneturn_pins_ok` is marked internal, but it runs inside a CHECK that client upserts fire
**Problem.**
- §1's common rule revokes execute on internal functions from `authenticated`, and §3.3 marks `toneturn_pins_ok` `-- internal`.
- Its CHECK, `toneturn_profiles_pins_shape`, sits on `toneturn_profiles`.
- The client writes that table directly as `authenticated`: cloud.ts:165 runs `sb.from('toneturn_profiles').upsert({ id, settings })`. Live, `authenticated` holds table-level INSERT/UPDATE, under the own-row policy.
- Postgres evaluates every CHECK on every inserted or updated row, and it checks EXECUTE on each function in the expression for the current user. `inline_function` checks it too, and on failure the call is not inlined and fails at run time.
- So after S0, every settings sync fails with `permission denied for function toneturn_pins_ok`. That is every user, on every device.

`toneturn_activity_payload_ok` is safe: `toneturn_activity` has no grants, and its rows are only written by security-definer functions.

**Fix.**
- Do not mark `toneturn_pins_ok` internal. Grant execute to `authenticated`. It is immutable and reads nothing, so the grant is harmless.
- State the rule in §1: "a function used in a CHECK on a table the client writes is granted to `authenticated`."
- Add a dry-run fixture `social-profile-upsert-after-s0`: as `authenticated`, `insert … on conflict (id) do update set settings = …` on the own row succeeds.

## Major

### M1. §2.5 clause 4, §9.2: the reported entry expires before `pendingThrough` can be used, so round-1 M3 is not fixed
**Problem.**
- TV's reader takes a device entry only while today ≤ `aliveThrough + 1` (TV:1049, :1407; R2 :213). Otherwise it returns the fallback, which per §9.2 has "`toneturn_streak` and null dates".
- §9.2 says `pendingThrough` "merges and **expires with the rest of the entry**", so the qualifying rule does not change.
- Take round 1's own case: a 3×-a-week partner who practised Monday and Tuesday.
  - `aliveThrough` = Tuesday (with no further practice, the week fails).
  - On Thursday, Thursday > Tuesday + 1, so the entry does not qualify.
  - `toneturn_shown_streak` returns the fallback with `pending_through = null`, so clause 4 is false.
  - The duet dips. `social-duet-weekly-rest`'s Thursday case fails.
- The friend card's `streak` falls to the server streak the same day.
- TV's re-push trigger is "whenever `(cur, aliveThrough)` changes", which does not include `pendingThrough`.

**Fix.** Amend TV §4.2 in §9.2:
- the entry qualifies while today ≤ `greatest(aliveThrough, pendingThrough) + 1`;
- the device re-pushes when `(cur, aliveThrough, pendingThrough)` changes;
- the TV fixture `tv-reported-streak-expires` gains the mid-week case.

`social-alive-on` must exercise the reader end to end, not only `alive_on` with hand-fed inputs.

### M2. §2.5 clause 4: a stale `pendingThrough` keeps an absent partner alive for days they never practised
**Problem.**
- `pendingThrough` is "the last day of the current week while that week can still meet its target". It is computed on the device **at report time** and refreshed only when the device runs again.
- Take a 6×-a-week partner who practises on Monday and then stops opening the app.
  - The Monday report says `pendingThrough` = Sunday, since 6 days remain for 5 sessions.
  - The week is lost by Wednesday, but nothing re-reports.
  - Clause 4 (`d ≤ p_through`, `cur > 0`) marks Tuesday through Sunday alive.
  - The duet count rises by up to 5 days that no one kept.
  - On the next Monday, `p_ws` moves, those days lose clause 4, and the count collapses.
- Two related effects:
  - **Today before practice.** Today is alive before anyone practises, so `kept_today` is true at midnight and the count includes today. This is a change from the live meaning, "both practised today" (20261205:318). Daily mode is not defined at all ("target" there is unspecified).
  - **`best`.** `best = greatest(d.best, n)` shows the inflated n.
- This is the double-count C6 forbids: a duet day must be a day when both own streaks are alive.

**Fix.**
- Define `pendingThrough` as **the last day that can still be skipped**: report day + (remaining days − remaining sessions), clamped to the week end, and absent when that is less than the report day. In daily mode the slack is 0, so it is always absent.
- A stale report then stays sound: it never covers more skips than the week allows from the moment it was computed.
- Clause 4 needs no other change.
- Fixtures:
  - "6× partner silent after Monday: Tuesday alive, Wednesday not";
  - "daily mode: today is not alive before practice".

### M3. §2.5: the duet dips at every week boundary until the weekly partner's device runs again
**Problem.**
- `rest` rows are reported only for **closed** weeks, so they arrive when the partner's device next runs after the week ends.
- Take a 3×-a-week partner who met the target by Friday, skipped Saturday and Sunday, and doesn't open the app on Monday.
  - On Monday, Saturday and Sunday have no cover row.
  - Clause 4 no longer reaches them, because `p_day >= p_ws` and `p_ws` is now the new Monday.
  - Monday itself fails clause 4, because `p_through` = last Sunday < Monday.
  - So the walk breaks at Sunday and the count drops to 0 (hidden).
  - It recovers once the partner's device reports.
- This is round-1 M3's dip-and-recover, moved to Monday. For weekly-mode partners it happens most weeks.
- TV already knows these days are covered: by definition, every day ≤ `aliveThrough` is practised or covered (TV:1049).

**Fix.** Do either of these:
- in `toneturn_alive_on`, treat `p_day ≤ alive_through` as alive, bounded below by a reported `runFrom` (the first day of the current run; add it to `dev[id].streak` in §9.2);
- or let the client report `rest` for the remaining days of a week **as soon as its target is met** (a met target cannot be lost), widening `toneturn_report_streak_cover`'s window to the week end (`current_date + 7`).

Add "weekly partner silent from Saturday to Monday after meeting the target" to `social-duet-weekly-rest`.

## Minor

1. **§7 `social-no-display-name` allow-list blesses a function TV is fixing.** Live `toneturn_class_vocal` names students by `display_name`. TV phase 0 replaces it with `toneturn_student_name` (TV:1391), and S1 runs after phase 0. Drop `toneturn_class_vocal` from the allow-list, so a regression fails the guard.

2. **§5.1 copy, zero and singular.**
   - "{n} cheers" / "{n} מחיאות כפיים" has no zero rule and no n = 1 form. Fix: hidden at 0; "1 cheer" / "מחיאת כפיים אחת".
   - §4.3's effort line "{week_xp} XP this week · {streak}-day streak" is served as 0 for an `'activity'` friend who has not practised. Hide each part at 0 (no-discouraging-zeros), and say so in §4.1/§4.3.

3. **§3.1/§3.3 pins: F20 and F21 leak effort under `'levels'`, and firsts are private.** F20 ("Three Days Running") and F21 ("After {n} days away") are streak facts. The pin filter hides only `P..` and `S02`. BADGES (:1304) calls firsts private. Either refuse F ids in `toneturn_pins_ok` and the shelf's Pin action, or class F20/F21 as effort pins in both the filter and §2.1's table.

4. **§2.1 client: the share value at sign-in and the existing choice.**
   - "Pushed at sign-in" can overwrite the server value with a stale local one, and an untouched `undefined` must not become an explicit value.
   - Today's choice lives in `settings.shareStats`, and S0 does not carry it over.
   - Fix:
     - push only a value changed while signed out (a dirty flag);
     - S0 backfills `share_stats` from `settings->>'shareStats'` where it is valid, then applies the young cap;
     - on the `'young player: levels at most'` refusal, the client adopts the returned server value;
     - the Settings control shows one line to unknown-age adults: "Add your birth year to share activity."

5. **§6 row 1, PM step 4 "may land first".** If PM's migration rewrites `toneturn_league` before S1, it must start from the live 20261230 body (names, unknown age). Otherwise there is a privacy-regression window between the two deploys. State this in §9.1's §10.2 row. Also give PM step 6b's extra `level` check a name and have S1 drop it, so no stale parallel CHECK (which admits level 0) survives.

6. **§3.4 `toneturn_activity_payload_ok`: evaluation order.** Postgres does not promise left-to-right `AND`, and `jsonb_object_keys` raises on a non-object. Guard with `case when jsonb_typeof(p) = 'object' then … else false end`. Add an array payload (`[]`) to `social-feed-check`.

7. **§3.9 goal: the transition week and a single week formula.** In the week of the switch, an old goal keyed by the UTC Monday (ws + 1 for a Sunday class) outranks a newer goal keyed by `ws`, so the teacher's new goal is ignored until next week. Two fixes:
   - S1 re-keys existing current-week goals to `ws`;
   - one internal `toneturn_class_week(p_class) returns (ws date, we date, ends_at timestamptz)` is called by both `class_board` and `class_settings`, so the two formulas cannot drift.

8. **§2.5 `toneturn_report_streak_cover`: one malformed date aborts the batch.** `'2026-13-45'` passes the regex, and `::date` then raises. Validate with a safe parse (an inner `begin … exception when others then continue`), or use a stricter regex plus `to_char(to_date(x, 'YYYY-MM-DD'), 'YYYY-MM-DD') = x`.

9. **§3.8 "BingoHost and BingoCard are wired" is not true on HEAD.** Nothing imports either component (grep over src/ui). Online rooms write no result rows today, so the Bingo row writer is new code. TV's `tv-result-writers-listed` then needs a named writer, not "BingoCard's parent". Name the new host (the Online room screen's Bingo branch) and the row writer, and add them to §4.5.

10. **§6 hotfix lane.** `supabase migration new` stamps the current time (2026-12-xx), which the guard rejects. A hotfix placed after `20270106000000` would sort after the whole plan. State the lane: hotfixes before the plan ships use `20261230000001`–`20261230235959`.

11. **§7 `social-no-emoji` scope.** Bingo is in scope (§3.8, §4.5), but BingoCard.tsx, BingoHost.tsx, engine/bingo.ts and the Settings share control are missing from the file list. Add them. bingo.ts's ↑ and ↓ are inside the arrow allow-list.

12. **§3.6 `kept_today` has no client reader.** The new column is defined, but §4.1 never says what Duets.tsx does with it. After M2's fix it means "today already counts". Say whether the strip uses it (for example, for the "kept today" state), or drop the column.

---

## Verified correct (no finding)

- Every table and column S1 reads exists live, or is created by S0 / TV phase 0: `game_bests (user_id, kind, best)`, `duets (a, b, status, best, started_day)`, `class_goals (class_id, week, metric, target)`, `friendships.status ∈ {pending, accepted}`, `room_players.spectator`, `rooms.round` default −1 and `state ∈ {lobby, playing, over}`.
- The live `display_name` readers are `class_vocal`, `digest`, `duel_notify`, `duels_mine`, `duets_view`, `friends`, `my_classes`, `my_profile`, `reset_nickname`, `set_profile` and `student_name`. After S1 only the allow-listed ones remain.
- The live `rating` readers are `daily_peers` (PM step 5), `friends`, `league`, `room_state` (S1/S3), `my_classes` (TV phase 0) and `report_rating` (phase 7). So phase 7's column drop leaves no dangling read.
- The 3-argument `week_measure` has only two live callers, `class_board` and `quest_view`, both replaced in S1 before the drop.
- The Bingo result row fits the live checks: `lesson_id` regex, session length 4–64, `total` 1–50, `xp ≤ total × 20`, `first_try ≤ total`.
- The Bingo claim flow matches the client. BingoCard validates locally before sending (BingoCard.tsx:92–100), so the one-claim-per-room rule never swallows a valid second attempt. The marks fit 4–16 cells.
- `toneturn_is_young` returns false for a null birth year, so every place that needs unknown age treated as young tests `birth_year is null` explicitly: `share_level`, `set_share`, the league, `room_name` and `name_for`.
- The class board follows TEACHER-CLASS §6.4–6.5: young members see only their own row and never appear to classmates; the board is off by default; no ranking by minutes alone.
