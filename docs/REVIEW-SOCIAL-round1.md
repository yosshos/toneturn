# SPEC-SOCIAL v2: review round 1

Doc status: review: round 1 of SPEC-SOCIAL v2 (2026-11-30)

**Verdict: NOT CLEAN.** 3 blockers, 7 major, 10 minor.

**Checked against:**
- the live DB, read-only through `.claude/tools/db-query.py`: constraints, columns, function list and the live `toneturn_league` text;
- migrations through `20261230000000_toneturn_league_unknown_age.sql`;
- PM §6.13 and §10.2, TV §4.2–4.3, BADGES §6.5 and the S01/S02 rows, TEACHER-CLASS §6;
- src/engine/socialRound.ts, bingo.ts, src/cloud/community.ts, rooms.ts, src/ui/Friends.tsx and Online.tsx.

**Live state used (per the coordinator):**
- `20261221000000_toneturn_league_names.sql` and `20261230000000_toneturn_league_unknown_age.sql` are applied and merged.
- The live `toneturn_league` contains `birth_year is null`.
- The live daily band and game board call `toneturn_public_name`.

---

## Blockers

### B1. §2.4, §3.2, §6, §7 `social-league-names`: the spec regresses the live unknown-age rule
**Problem.**
- §3.2 builds S1's league body from 20261221 and says "the left join on `toneturn_profiles p` is no longer read, so it goes".
- §2.4 states as a "Known divergence" that an unknown birth year counts as not young for league names.
- The live body is now 20261230's: `p.birth_year is null or toneturn_is_young(...)`, which reads `p`.
- So S1 as written would put unknown-age cohort members' nicknames back in front of strangers. That is a privacy regression of a live fix.
- The `social-league-names` fixture has no unknown-age case.

**Fix.**
- Base §3.2 on 20261230. Add `when public.toneturn_blocked_either(...)` to its name expression, keep `p.birth_year is null or toneturn_is_young(...)`, and keep the join.
- Delete the "Known divergence" paragraph. League and share default now agree, matching D9 and TV's `young`.
- Add "unknown birth year → Player" to `social-league-names`.
- Update §1, §6 row 1 and the Pins line ("in flight") to list 20261230 as live.

### B2. §6 Migrations: the planned versions sort before the live 20261230
**Problem.**
- PM 20261222, S0 20261223, TV 20261224, S1 20261225, BADGES 20261226, S3 20261228 and PM phase 7 20261229 all sort before the live `20261230000000`.
- No `supabase_migrations.schema_migrations` table exists live, so file order is the only order anyone can replay from.
- Replay in file order runs 20261230 last. That makes its `toneturn_league` the final body:
  - it still reads `p.rating` in the new-player branch (`select p.rating into r …`);
  - 20261229 has already dropped that column;
  - plpgsql creates the function without complaint and then fails at run time for every new player;
  - it also undoes S1's block rule and PM step 4.
- `social-live-defs-match` cannot pass either way: live order and file order disagree on which body is last.

**Fix.**
- Renumber every planned migration after 20261230, keeping the same relative order, for example:
  - `20261231000000` PM;
  - `20270101000000` S0;
  - `20270102000000` TV phase 0;
  - `20270103000000` S1;
  - `20270104000000` BADGES;
  - `20270105000000` S3;
  - `20270106000000` PM phase 7.
- Update the §9.1, §9.2 and §9.3 amendment rows to match.
- Add a guard: no new migration version may be ≤ the highest version in supabase/migrations.

### B3. §3.8 rooms CHECK: drops the live `'jazz'` room kind
**Problem.**
- The live `toneturn_rooms_kind_check` allows `'jazz'` (20261128 `game_tiers`).
- Online.tsx:70 offers "Jazz harmony" rooms.
- The new CHECK lists the ten v1 kinds plus `bingo-*` and omits `'jazz'`. The `add constraint` then fails if a jazz room younger than a day exists. Otherwise jazz rooms silently stop being creatable.

**Fix.**
- Add `'jazz'` to the kind list.
- In the S1 dry run, census `select kind, count(*) from toneturn_rooms group by kind` against the new list.
- Add a fixture: every kind offered in Online.tsx passes the CHECK.

## Major

### M1. §3.4 `toneturn_activity_payload_ok`: NULL passes both the CHECK and the post guard
**Problem.**
- For `p = '{}'`, `array_agg` over zero keys is NULL. The kind branch then yields NULL, not false (for example `streak`: `NULL and p->>'n' in (…)` is NULL).
- A CHECK treats NULL as a pass.
- `if not public.toneturn_activity_payload_ok(...)` does not raise on NULL.
- The census `delete … where not payload_ok` skips NULL rows.

**Fix.** Wrap the body:
- `select coalesce(jsonb_typeof(p) = 'object' and case … end, false)`;
- coalesce each `array_agg(...)` with `'{}'::text[]`.

Add `{}` and `null` payloads per kind to `social-feed-check`.

### M2. §2.5, §9.2: widening `toneturn_streak_days` changes TV's `toneturn_streak` and has no TV amendment
**Problem.**
- `toneturn_streak` (20261116:38) unions every `toneturn_streak_days` row as a streak day.
- With `rest` and `fermata` added, the server streak also changes, and so does `toneturn_due_reminders`, which gates on it.
- TV §4.3 says the `streak_days` "(freeze / repair) branches stay as they are" (TV:518, :1383, :1677).
- `tv-server-streak-matches-client` enumerates only freeze.
- §1 says `toneturn_streak` is "not owned here", yet §9.2 has no row for this change.

**Fix.** Add a §9.2 row: "`toneturn_streak` and the fallback count `rest` and `fermata` rows (SOCIAL §2.5); `tv-server-streak-matches-client` adds a closed-week rest day and a fermata day."

The alternative is to filter `toneturn_alive_on` to the new kinds and leave `toneturn_streak` reading `kind in ('freeze', 'repair')`. Either way, state it.

### M3. §2.5 clause 3 and §3.6: a weekly-mode duet breaks mid-week, so C6 is not met
**Problem.**
- TV defines `aliveThrough` as "the last day d such that every day ≤ d is practised or covered … with no further practice" (TV:1049).
- Take a 3×-a-week partner who practised Monday and Tuesday and stops on Wednesday and Thursday. The week's target is not yet met, so with no further practice the week fails.
  - So `aliveThrough` = Tuesday, and Wednesday is not alive.
  - `duets_view` walks from yesterday and stops at Wednesday, and the count drops.
- Only after the week closes (target met) do the `rest` rows arrive, and the count jumps back.
- The visible count dips and recovers, which contradicts the "rest days included" hint and C6. The partner's own client streak never broke.

**Fix.** Define the current week provisionally: a current-week day with no practice does not break the walk while that week can still meet its target. Two ways to do that:
- have the device report `pendingThrough` beside `aliveThrough` (TV §4.2 ask);
- or, in `alive_on`, treat days in the current own week as alive when `cur > 0` and today ≤ `aliveThrough + 1`.

Add the mid-week case to `social-duet-weekly-rest`.

### M4. §3.8 rooms: the legacy `toneturn_room_create` still stores a free-text nickname
**Problem.**
- `toneturn_room_create(p_kind, p_rounds, p_seed, p_keys, p_nick)` exists live and stores `toneturn_clean_nick(p_nick)`.
- The client still falls back to it (rooms.ts:135–136).
- D12 ("the server names each player") covers only `create_v2` and `join`, so an old or fallback client can name a young or anonymous host freely.

**Fix.** S1 either drops `toneturn_room_create(text, int, bigint, text[], text)` and removes the rooms.ts fallback, or applies the same `toneturn_room_name` rule to it. Extend `social-room-names` to cover it.

### M5. §2.4, §4.5: duel names still use `display_name`
**Problem.**
- `toneturn_duels_mine` (20261130120000:283) names the other player `coalesce(nickname, display_name, 'Player')`.
- `toneturn_duel_notify` puts `display_name` (the Google name) into the push.
- §2.4 says "Never `display_name`" and §4.5 says "Duels: names from the server only". Neither function is owned in §1, and `social-league-names`' static check scans only SOCIAL-owned bodies, so the leak stays.

**Fix.**
- Add both functions to §1, with the name = `toneturn_public_name(other)`.
- Widen the static guard to every live function, excepting teacher-only readers (`toneturn_student_name`, `class_vocal`, `digest`, `my_classes`).

### M6. §3.9 Goal: the lookup misses the current week's goal on non-Monday class weeks
**Problem.**
- `toneturn_class_settings` (20261216:432) stores `class_goals.week` as the UTC Monday.
- The board takes "the latest goal ≤ `ws`", where `ws` is the class week start.
- For a Sunday class week, `ws` is the Sunday before that Monday, so a goal set this week is ignored until next week.

**Fix.** Do either of these:
- own `toneturn_class_settings` here and store the class's `ws` (`week_tz` / `week_start`);
- or look up `x.week <= we`.

Add `social-board-goal-sunday-week`.

### M7. §3.8 Bingo claims: the existing answer path truncates and closes rounds
**Problem.**
- `toneturn_room_answer` stores `left(p_answer, 40)`. A legal 16-mark claim (`bingo:0,1,…,15`) is 43 characters, so it is truncated.
- `encodeClaim` sends every mark, not only the line.
- The function also requires `r.round_open and r.round = p_round` and counts the claim toward `answered >= players`, which closes the round.
- The regex accepts cell numbers 16–99, though cells are 0–15.
- "At most one claim per player per room" needs its own check, because the primary key is per round.

**Fix.** Write the Bingo branch out in full:
- the regex `^bingo:([0-9]|1[0-5])(,([0-9]|1[0-5])){3,15}$`;
- store the claim untruncated (or encode only the claimed line);
- do not increment `answered` for claims;
- accept a claim on any open or just-closed round;
- reject when `exists (… user_id = me and answer like 'bingo:%')`.

## Minor

1. **§3.4 CHECK name collision.** The live `toneturn_activity_payload_check` is the `length(payload::text) <= 1000` bound. The spec drops it and reuses the name, which loses the size bound. Name the new constraint `toneturn_activity_payload_shape` and keep the old one.
2. **§3.4 read rule vs §2.1.** The filter `share_level(a.user_id) <> 'nothing' and (…)` also hides the poster's own rows at `'nothing'`. That contradicts "the player themself always sees everything". Put `a.user_id = auth.uid() or (…)` outermost.
3. **§3.4 K summits.** `badge` posts are effort-class, so a K summit is hidden under `'levels'`, but the same K id as a pin is shown under `'levels'` (the §3.1 regex excludes only P and S02). Pick one class for K and apply it to both.
4. **§4.2 "+{n} more".** It covers only Σ parts < server XP. When the client has rows not yet uploaded, Σ parts > server XP and the line does not add up. Clamp the parts to the server total, or label the line from the server number only. State this in `social-league-xp-parity`.
5. **§2.2 parity.** `profiles.tz` is the last reporting device's zone, while the client twin uses the current device's zone. Two devices in different zones can disagree, and so can pending rows that are not uploaded yet. Make the parity test state "same zone, uploaded rows", or have the client use the synced `tz`.
6. **§3.8 `room_name` on rejoin.** The existing-member branch of `room_join` would recompute the name. The count includes the player's own "Player k", so they become "Player k+1" and may duplicate another player. Keep the stored name on rejoin.
7. **§3.6 and §2.5 cost.** `alive_on` calls `toneturn_shown_streak` and `own_week_start` for every day of the walk, up to 1 000 days × 2 partners × 5 duets. Security-definer functions are not inlined. Compute both once per partner outside the loop, and pass them in.
8. **§3.8 XP citation.** "≤ `first_try × 15`, init.sql:31" is stale. The file is `20261104000000_toneturn_init.sql:29`, and the live check is `xp_plausible: xp <= total * 20`. Cite the live rule.
9. **§5 copy.**
   - The duet count and "{n} days kept together" can render 0, and the friend card shows "the duet count" with no zero rule. Hide it at 0 (no-discouraging-zeros).
   - Hebrew "{n} ימים" needs a singular form for n = 1 ("יום אחד").
   - Friends.tsx:232–236 renders `week_xp ?? 0` and `streak ?? 0`. Name these lines in §4.1 as places that must hide on null.
10. **§7 `social-no-emoji` regex.**
    - It misses U+1F000–1F2FF, U+2B05–2B07, U+2B1B–2B1C, U+2B55, U+3030, U+303D, U+3297, U+3299 and U+FE0F sequences.
    - Use `\p{Extended_Pictographic}` with an explicit allow list (♩ U+2669 … U+266F, ✓ U+2713, arrows).
    - Also say whether a young player may raise `share_stats` to `'activity'`. `toneturn_set_share` allows it, while `toneturn_privacy` caps other keys for young players. That is a product question for the owner.

## Verified correct (no finding)
- Every referenced table, column and function exists live, or is created by TV phase 0. The phase-0 ones are `toneturn_result_kind`, the 5-argument `week_measure`, `board_days`, `class_floor`, `teacher_gates`, `shown_streak` and `classes.week_tz` / `week_start`.
- `profiles.tz` is validated against `pg_timezone_names`, and there are 0 bad zones live.
- `toneturn_streak_days` has primary key (user_id, day).
- Live CHECK names match the `drop … if exists` names: activity kind, nudges message, rooms kind and rounds, room_players nickname (1–16 → 20), streak_days kind.
- `board_hidden` already defaults to true (20261216).
- The Bingo pool sizes are chords 20, intervals 24 and progressions 18, on 4×4 cards, so a claim has 4–16 marks.
- Feed payloads match today's client: `standard.first` is 0/1, `streak.n` is a number, `quest.week` is `ends_at`'s date.
- `toneturn_practised_on` today has no freeze branch, as §8 says.
