# SPEC-SOCIAL v2.3: review round 4

Doc status: review: round 4 of SPEC-SOCIAL v2.3 (2026-11-30)

**Verdict: NOT CLEAN.** 1 blocker, 3 major, 6 minor.

The blocker is new in v2.3. The §2.6 column grants refuse the client's settings upsert, because PostgREST's upsert also writes `id`. The majors:
- M1: TV's `aliveThrough` definition does not give the three states §2.5 relies on.
- M2: a partner's unfinished local day is judged broken across time zones.
- M3: `set_share` silently drops a "Nothing" choice when the profile row does not exist yet.

**Checked against:**
- `docs/SPEC-SOCIAL.md` v2.3, now committed as 2951bc70.
- TV, which is v32.2 in the working tree. It applies A-SOC-TV-1, -2, -4, -6 and -7 at §4.2 :1100, the bounds row :1396 and §4.4 :1585.
- PM v12, BADGES v13.4 (§5.9 A-SOC-B-1 is applied), DA v16.1 and ZOOMOUT C1–C7.
- `src/engine/streak.ts` (`weekCovers`, `streakState`, `MAX_FREEZES = 2`), `src/cloud/cloud.ts`, `src/cloud/social.ts`, `src/cloud/classes.ts`, `src/ui/App.tsx` (pull/push of settings, the profile push at :1186–1201) and `src/engine/privacy.ts`.
- `supabase/migrations` through 20261230, including 20261205 `duets_view`.
- The live DB, read-only:
  - table grants and policies on `toneturn_profiles`, plus its CHECKs and triggers;
  - every function that writes it (all security definer);
  - the bodies of `toneturn_set_profile`, `toneturn_my_profile`, `toneturn_class_join`, `toneturn_profile_guard` and `toneturn_is_young`;
  - triggers on `auth.users` (none);
  - **the SQL PostgREST actually runs for `pushSettings`**, read from `extensions.pg_stat_statements`.

---

## Round-3 findings: status

| R3 | Status | Note |
|---|---|---|
| M1 a break was bridged | **Fixed as specified** | `run_from` lower bound on clauses 3 and pending; `social-duet-break-restart`. But see M1: the result depends on how TV's `aliveThrough` and `runFrom` treat open-week days that can still be skipped |
| M2 dip early in each new week | **Fixed** | Traced below (Monday to Saturday). The cap holds: need = 0 gives `we + (L_next − n_next) ≤ r + 12` even for a Custom 1× plan |
| Minor 1 `dev` shape | **Fixed** | TV v32.2 :1585 and `tv-projection-whitelist` |
| Minor 2 bounds | **Fixed** | TV :1396. `pendingThrough ≥ row day` always holds (`first ≥ r`, slack ≥ 1) |
| Minor 3 tie-break | **Fixed, and sound** | See "Verified" |
| Minor 4 freeze makes today count | **Fixed** | Today counts only when both practised |
| Minor 5 share reader | **Partly fixed** | `toneturn_my_share()` exists and `set_share` returns the effective value. But a missing row makes the return value lie. See M3 |
| Minor 6 rest retry | **Fixed, one gap** | See minor 1 |
| Minor 7 fresh start | **Fixed, one gap** | See minor 3 |
| Minor 8 registry | **Fixed** | TV v32.2 records -4 revised |
| Minor 9 unplanned lane | **Fixed** | See "Verified" |
| Minor 10 editorial | **Fixed** | — |
| Minor 11 profile privileges | **Fixed in intent, broken in grant** | See B1 and minor 4 |

---

## Blocker

### B1. §2.6: the column grants refuse `pushSettings`, because PostgREST's upsert also sets `id`
**Problem.** S0 runs `revoke insert, update … from authenticated`, then grants back `insert (id, settings)` and `update (settings, share_stats, pins)`.

`pushSettings` (cloud.ts:165) calls supabase-js `.upsert({ id, settings })`. The statement PostgREST actually runs for it, read live from `pg_stat_statements` (45 calls), is:

```
INSERT INTO "public"."toneturn_profiles"("id", "settings") SELECT … ON CONFLICT("id") DO UPDATE SET "id" = EXCLUDED."id", "settings" = EXCLUDED."settings" …
```

PostgREST's merge-duplicates puts **every payload column**, the conflict key included, into `DO UPDATE SET`. Postgres checks UPDATE privilege on each SET column, so once a profile row exists, every upsert fails with "permission denied for table toneturn_profiles".

`pushSettings` drops the error (`await sb.from(…).upsert(…)` with no check, and callers add `.catch(() => {})`). So after S0, settings sync stops silently for every signed-in user. That covers `purchases`, `streakWeeklyLog`, `weekStartLog`, `dailyMinutesLog` and everything else TV and DA put in synced settings.

The fixture `social-profile-upsert-after-s0` replays a hand-written `… do update set settings = excluded.settings`, which has no `id` in the SET list, so it passes.

**Fix.**
- `grant update (id, settings, share_stats, pins) on public.toneturn_profiles to authenticated;`. UPDATE on `id` is harmless: the own-row update policy's `WITH CHECK ((select auth.uid()) = id)` and the FK to `auth.users` pin it to the caller's own id.
- The fixture must run **the exact PostgREST statement**, with the SET list `"id" = EXCLUDED."id", "settings" = EXCLUDED."settings"`, as `authenticated`. Copy it from `pg_stat_statements`, or drive it through supabase-js against the dry-run.
- Optionally, have `pushSettings` surface `error`, so a future grant regression is not silent.

---

## Major

### M1. §2.5 / TV §4.2 (A-SOC-TV-6): `aliveThrough` and `runFrom` are not defined so that the "pending" state exists
**Problem.** §2.5's three states need two different notions of "covered":
- **`runFrom`** must **not** end the run at an open-week day that can still be skipped.
- **`aliveThrough`** must **stop** at such a day, so that it falls to `pendingThrough` and becomes pending.

TV v32.2 (:1100) defines both from one notion. `aliveThrough` is "every day ≤ d is practised or covered (rest day, freeze, fermata) with no further practice, found by walking `streakState` forward". `runFrom` is "the day after the last uncovered day, from the same `streakState` call". But `streakState`'s rest days (`weekCovers`, streak.ts:73–82, used at :134) include **in-reach days of the current week** (`done + left >= target`), not only the days of met weeks. So each reading of TV is wrong in one direction.

**Reading A: in-reach rest days count as covered**, which is what the code does today.
- Walking forward, the hypothetical today keeps such days in reach, so `aliveThrough` runs at least to the last skippable day. That makes `aliveThrough ≥ pendingThrough`, and **the pending state never occurs**.
- Pending days count as alive, which breaks the principle (alive counts, pending skips; `best` from alive days only).
- Trace, week boundary: a 3× partner meets the target on Friday and then stays silent. On the new Tuesday, `streakState` marks Monday as rest (0 done + 6 left ≥ 3), and so on to Thursday. So `aliveThrough` = next Thursday, and the duet count **rises by one a day, Monday to Thursday**, for a partner who never practises. It then falls to 0 on Saturday.
- The fixtures that say "Wednesday is pending" and "Tuesday pending" fail.

**Reading B: only definitely covered days count** (practised, consumed freeze, fermata or repair, rest of a met week).
- Then `runFrom` jumps past every open-week gap, and the duet **wrongly breaks**.
- Trace: a 3× partner practises Monday and Thursday, skipping Tuesday and Wednesday. A Mon / Thu / Sat plan is ordinary for 3×. The Thursday report gives `runFrom` = Thursday. Viewed Friday, Wednesday is before `run_from`, with no practice and no row, so it is broken and the count drops to 1. The partner's own streak is alive, and the week can still be met.
- The same happens in the most common new-week pattern: target met last week, Monday and Tuesday skipped, practice on Wednesday. Viewed Thursday, Tuesday is broken.
- On this reading `aliveThrough` (Monday) < `runFrom` (Thursday) also breaks the new bound `runFrom ≤ aliveThrough`. TV then drops `runFrom`, and every day without a row is broken.

**Fix.** State the two notions in A-SOC-TV-6 (and TV §4.2):
- **`runFrom`** comes from `streakState(days, purchases, r)` at the report day. It is the first day of the current run, where an in-reach rest day of the open week **does not** end the run. In effect it is the first practised day after the last day that call counts as a break.
- **`aliveThrough`** is **eventual**: the last day d ≥ `runFrom` such that every day in [`runFrom`, d] is practised, or covered in `streakState(days, purchases, r + 21)` with no further practice.
  - Evaluated that way, open-week days are rest only if the week is already met. Otherwise they take the freezes or fermatas the device would spend, or break. So no in-reach day is counted as covered.
  - A freeze-covered day is rightly alive: whatever happens, it will be rest or freeze.
- **Fixtures:**
  - **Monday and Thursday:** 3×, practised Monday and Thursday, report Thursday, no freezes. Viewed Friday, Tuesday and Wednesday are pending and the count neither rises nor breaks.
  - **New-week gap:** target met last Friday, silent Monday and Tuesday, practises Wednesday. Viewed Thursday, Monday and Tuesday are pending and the count holds.
  - **Silent after meeting the target:** `aliveThrough` = Sunday, with 0 freezes held.

### M2. §2.5 / §3.6: a partner's day that is not over yet is judged broken (time zones)
**Problem.** The walk labels days by the **viewer's** today ("the same date label is used for both partners"). `toneturn_day_state` judges the partner's day with no practice and no row as broken unless it is ≤ `aliveThrough` or pending.

When the partner is behind the viewer, the viewer's yesterday is the **partner's today**. Their streak cannot have broken on a day that has not ended. Trace:
- The viewer is in UTC+2 at 08:00 Tuesday. The partner is in UTC−8 at 22:00 Monday, in daily mode, practised Sunday, no freeze.
- The walk starts at Monday, because `kept_today` is false. The partner's Monday is not practised and not covered.
  - `aliveThrough` is Sunday: Monday is not covered with no further practice.
  - There is no `pendingThrough` in daily mode.
  - So Monday is **broken**, and the count is 0.
- An hour later the partner practises, and the count comes back.
- This happens every morning for Israel–US daily duets, and in weekly mode whenever `pendingThrough` is absent (slack < 1, every remaining day needed). In a universal app this is common.
- It contradicts C6 ("breaks only at a day on which one partner's own streak broke") and §3.6's "Meaning".
- The 20261205 body had the same flaw, but v2.3 claims the C6 guarantee.

**Fix.**
- In `toneturn_day_state`, after the two alive branches, add `when p_day >= p_today then 'pending'`: a day that is not over for that partner is never broken.
- State it in §2.5's table (pending: "or d is the partner's today or later").
- Add a fixture `social-duet-cross-zone`, with the trace above: the count holds, and Monday counts once the partner practises. Add the reverse too: the partner ahead and `kept_today` true, and the label day is the partner's yesterday.

### M3. §2.1: `toneturn_set_share` on a missing profile row returns the default, so a "Nothing" choice is silently lost
**Problem.** `set_share` is an `update … where p.id = me`, then `return toneturn_share_level(me)`. Live, no trigger creates the profile row on sign-up (`auth.users` has none). The row appears only on the first `pushSettings` or `toneturn_my_profile` call. At first sign-in, `pullSettings` finds no row, and the pull effect (App.tsx:728–747) pushes nothing.

So the new rule "at sign-in the client pushes only a dirty value" can run before any row exists:
- the update touches 0 rows;
- `share_level` returns `'levels'` (its outer `coalesce`);
- §2.1 "Capped" tells the client to adopt any value it did not ask for, with no error, and the dirty flag clears.

A player who chose **Nothing** while signed out now shares their levels and non-effort pins with every friend they add. This is a privacy loss on an ordinary path: a new account whose first choices were made signed out.

**Fix.**
- `set_share` upserts: `insert into public.toneturn_profiles (id, share_stats) values (me, <capped>) on conflict (id) do update set share_stats = excluded.share_stats`. It is a definer function, so the column grants don't apply.
- Or it raises `'no profile'`, and the client keeps the dirty flag and retries after `toneturn_my_profile`.
- Fixture: on a fresh account with no row, `toneturn_set_share('nothing')` returns and stores `'nothing'`.

---

## Minor

1. **§2.5 rest re-send: send only the rest days of met weeks.** "Re-sends the `rest` … days of the current and the previous week" reads `streakState`'s rest output, and that output includes in-reach days of the open week (streak.ts:82, :134). A literal build writes durable `rest` rows **before** the target is met. Each row is alive by clause (1) whatever happens later, so the count rises during a week that may fail. **Fix:** say "the `rest` days of weeks whose target is met (stub weeks with need 0 included)". Have TV's "Covered days by reason" output tag in-reach days separately (`restPending`), and never report them.

2. **§7 fixtures ignore the weekly free freeze.** `streakState` adds a freeze at every week start up to `MAX_FREEZES = 2` (streak.ts:7, :117–120).
   - **Daily freeze:** a partner holding one freeze who reports on Saturday has `aliveThrough` = **Monday**, not Sunday. Sunday takes the held freeze, and Monday takes the refill.
   - **Week boundary, break-restart, week fails:** each needs a stated freeze count. Under M1's eventual definition, a refilled freeze makes the new Monday alive rather than pending, so the counts differ by those days.

   **Fix:** state the freezes held (and `MAX_FREEZES`) in every duet fixture, and correct the daily freeze value.

3. **§2.5 fresh start: the delete rule and where it lives.**
   - The server delete is a manual procedure (memory fresh-start-round: SQL through the Management API). It is not a repo artifact that S1 can "gain" a table in.
   - Round 2 of the fresh start **kept the streak** (`keepStreak`). Clearing `toneturn_streak_cover` while the streak is kept would remove rest days under a kept streak, and break duets.

   **Fix:** "clear `toneturn_streak_cover` exactly when `toneturn_streak_days` is cleared (not under `keepStreak`)". Name the procedure, or a `.claude/tools` script, as the place that holds the list.

4. **A-SOC-PM-3 / §2.6: the claim is too broad, and the client never learns the server's birth year.**
   - `settings.birthYear` sits in the client-writable `settings` column (synced; freshStart.ts:23), and the client's young gates read it: `isYoung(st.birthYear)` at App.tsx:1192, and `canShareOutside` (privacy.ts:82; App.tsx:5337, the external share sheet, which is client-only).
   - `toneturn_my_profile` returns only `friend_code, display_name, tz, reminder_hour`. When `set_profile` keeps an older-age year, the client goes on showing adult options. The server refuses most of them, but not the share sheet.
   - There is also no stated way back for an adult who mistyped a young year.

   **Fix:**
   - `toneturn_my_profile` (or `toneturn_my_share`'s sibling) returns `birth_year`, and the client mirrors it into `settings.birthYear`.
   - Change "no player can age up" to "no server-enforced surface can be aged up".
   - Name the correction path: an admin or service-role update.
   - In `social-profile-columns`, add "2015 → 2016 accepted".

5. **The `toneturn_alive_on` name is stale in TV v32.2** (:1099, :1100, :1513, :1787) and in SOCIAL §9.2b's rows. **Fix:** add the rename to A-SOC-TV-1: `toneturn_day_state`, called by `toneturn_duets_view`.

6. **Editorial.**
   - §5.1's key "Share, unknown-age adult" should be "Share, no birth year" (round 3 minor 5's rewording).
   - The pin line names TV v32.1. TV is now v32.2 and has applied §9.2a, so pin v32.2 and mark 9.2a as applied.

---

## Verified correct (no finding)

- **Duet fixtures traced by hand against the SQL as written.** These traces assume M1's eventual `aliveThrough`, and the freezes the fixtures leave unstated.
  - **Monday / Tuesday / Thursday:** report Tuesday, `pendingThrough` = Saturday. On Thursday, Wednesday is pending (> Tuesday, ≤ Saturday, ≤ today) and the count holds. Thursday's practice writes rest rows.
  - **Stale 6×:** Tuesday pending, Wednesday broken.
  - **Week boundary, 3×, met Friday, `pendingThrough` = next Thursday, validity through Friday:**
    - Monday: walk starts Sunday (rest row).
    - Tuesday to Thursday: new-week days pending.
    - Friday: walk starts Thursday, which is pending.
    - Saturday: no entry qualifies (Saturday > Thursday + 1); Friday has no row, so it is broken and the count is 0. This agrees with `streakState`, under which the silent week has failed by then.
  - **Daily freeze on Sunday, viewed Monday:** Sunday is ≤ `aliveThrough`, so alive.
  - **Break-restart:** Tuesday < `run_from` (Wednesday), so broken, and the count is 1.
  - **Week fails:** the walk stops at the last unpractised day.
- **No inflation through the walk itself.** Pending days need `run_from ≤ d ≤ pending_through ≤ r + 13` and `d ≤ p_today`, and never count. A durable cover row counts only on its own day. A broken day stops the walk before any older row is reached.
- **Device tie-break is sound.** Take a stale, higher-`cur` device B that supplies the dates. It qualifies only while today ≤ `greatest(alive_B, pending_B) + 1`, so the walk starts at ≤ today − 1 ≤ B's own bound, or at today when both practised. So B's stale `pendingThrough` is never walked past. Days A knows better are carried by durable rows: results, rest, freeze and repair. Ties go to the latest `at`.
- **`toneturn_my_share` and the `set_share` return** are correct whenever the row exists. Young and no-birth-year players are capped on write and on read. A stored `'nothing'` stays `'nothing'`.
- **§2.6, apart from B1:**
  - Every live writer of `toneturn_profiles` is security definer: `set_profile`, `my_profile`, `class_join`, `report_rating`, `report_v2`, `report_resolve` and `reset_nickname`.
  - The only client table write is `pushSettings`. `pullSettings` needs only SELECT, which is unchanged.
  - The BEFORE UPDATE triggers (`profile_guard`, `touch`, TV's planned invoker union trigger) only modify NEW, so they need no column privilege.
  - `anon` holds no grants.
  - `class_join` writes `birth_year` only when it is null (live body).
  - The `birth_year` CHECK (1900–2100) bounds "younger only".
- **Unplanned lane:**
  - highest present + 1 s gives `20261230000001` today and `20270101000001` after S0, both below the next planned version;
  - comparison is commit by commit;
  - the upper bound lapses once every planned version is present;
  - no committed file collides (the PM rename was never committed).
