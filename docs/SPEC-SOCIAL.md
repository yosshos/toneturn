# Social data contract (v2.7, 2026-12-01)

Doc status: canonical — social data contract: friends, league, week XP, feed, practised_on, duets, rooms, Bingo, class board, profile card; supersedes v1 (2026-12-01)

**Doc status:** canonical for every social server function and client reader listed in §1. Supersedes SPEC-SOCIAL v1 (2026-11-07 / 2026-11-12; text in git at `77bf47f6:docs/SPEC-SOCIAL.md`). v1's kept rules are restated in §10; its retired parts are listed in §8.

**Pins.** AUDIT-ZOOMOUT-B (2026-11-30, HEAD 01eacf35), ZOOMOUT-PLAN-2026-11-30, SPEC-PROGRESS-MODEL v12.2 (PM; the section numbers cited here are unchanged from v10.1), SPEC-TEACHER-VIEW v32.3 (TV, 6c57558e, which applied v2.4's §9.2a), SPEC-BADGES v13.7 and SPEC-DAILY-ALLOCATION v16.4 (DA) (c0618d37), SPEC-LEVEL-TEST v2.9 and SPEC-PLACEMENT v3.10 (7d5a961b), SPEC-TEACHER-CLASS.he §6, REVIEW-SOCIAL rounds 1–6 (round 6 CLEAN). Code read: branch redesign-v2 at 7d5a961b (src/ unchanged since the code reads of rounds 4–6). **Live migrations through `20261230000000_toneturn_league_unknown_age.sql`** (`20261221000000_toneturn_league_names.sql` and `20261230000000` are applied and merged).

**What this spec is.** One owner for the final body and the meaning of each social function. PM, TV and BADGES stop rewriting these functions. Where they need a change, they state a delta against this spec (§9), and the next SOCIAL revision merges it into the final body. TV stays canonical for the teacher data layer (§4.1–4.2: fields, consent, kinds, minutes, practice days, the streak). This spec calls TV's helpers and never redefines them.

### Changelog v2.6 → v2.7 (owner decision 2026-12-01; no review round needed)

| Item | Fix | Where |
|---|---|---|
| Owner 2026-12-01 | `toneturn_practised_on` is TV's server streak-day rule, which is now "every row but `reward`" (TV v32.5): a level-test (`test`) or practice-log (`self`) row makes a practised day, for duets, nudges, gifts and reminders alike | §2.5, §3.5, §7 `social-practised-on-kinds` |

### Changelog v2.5 → v2.6 (review round 6 CLEAN: minor pass, nothing structural)

| Minor | Fix | Where |
|---|---|---|
| 1 `capped` site list incomplete | privacy.ts is the single source (`effectivePrivacy(…, { capped })`, `shareGate(…, { capped })`, `isCapped()`); every site listed; static guard `social-capped-sites` | §2.1, §7 |
| 2 mirror order | the `my_share` mirror runs **after** `mergeCloudSettings` in every pull; a stale push from another device can overwrite the admin RPC's `settings.birthYear`, and the server year wins at that device's next mirror; `shareChoices` / `defaultShare` read `capped` | §2.1, §2.6 |
| 3 signed-in fallback and dirty lifecycle | `capped` = the last server value (device-local), else **true** until the first read or when it fails; `birthYearDirty` clears when `set_profile` returns (accepted or refused), and the dirty push waits for the session's first read; a refused older year shows one line naming Contact support | §2.1, §5.1 |
| 4 support request year | structured `p_year`; the owner decides from the account (email in the dashboard, history); a claim alone is not enough; no ID upload | §2.6 |
| 5 support RPCs | bodies and grants for `support_open` / `support_done`; `anon` revoked on all three; atomic rate limit (advisory lock); an index; **admin control = an admin-screen action** (year field + Apply), which calls `toneturn_admin_set_birth_year` then `toneturn_support_done`; the entry is hidden signed out | §2.6 |
| 6 fixture preconditions | cross-zone: "practised Monday, 0 freezes held before Monday's refill"; stale partner: named view days | §7 |
| 7 pins | LT v2.9, PL v3.10 (7d5a961b); DA v16.4, BADGES v13.7 (c0618d37); TV v32.3; PM v12.2 | header |

### Changelog v2.4 → v2.5 (review round 5: 0 blockers, 3 major, 5 minor; coordinator decisions)

| Finding | Fix | Where |
|---|---|---|
| M1 at slack = 0 the week's past gap days became broken | `pendingThrough` = first + slack − 1 **whenever slack ≥ 0** (absent only when the week can no longer be met); bound relaxed to `row day − 1 ≤ pendingThrough`; fixture "weekend partner" | §2.5, §7, A-SOC-TV-2, -7 |
| M2 a server `null` erased the device's birth year (child young mode) | the client mirrors **only a non-null** server year; when the server is null it pushes the device year; `birthYear` goes to `set_profile` **only when the player changed it** (`birthYearDirty`); `toneturn_admin_set_birth_year` also sets `settings.birthYear`, full SQL body; fixture "child signs in on a fresh device" | §2.1, §2.6, §7 |
| M3 six duet fixtures stated impossible freeze counts | rebuilt from states `streakState` can produce (a report day holds ≥ 1 freeze unless this week spent one on a non-rest day), with the reviewer's values; the cross-zone fixture now reaches the `p_day >= p_today` branch | §7 |
| Minor 1 | the remaining days of a met week come from the **r + 28** evaluation's rest output; never a day before `runFrom` | §2.5, A-SOC-TV-8 |
| Minor 2 | **one flag, `capped`** (`birth_year is null or young`) for the share cap and every client young-mode cap; `young` keeps the server's null-unaware meaning and is not a client gate | §2.1 |
| Minor 3 | no support channel exists in src/ (only player reports); a minimal in-app **"Contact support"** form, no email | §2.6 |
| Minor 4 | the horizon is **r + 28**, with its reason stated | §2.5, A-SOC-TV-6 |
| Minor 5 | pins TV v32.3, PM v12.2, DA v16.3, BADGES v13.6, LT v2.8; v2.4's TV block marked applied in v32.3 | header, §9.2 |

### Changelog v2.3 → v2.4 (review round 4: 1 blocker, 3 major, 6 minor; coordinator decisions)

| Finding | Fix | Where |
|---|---|---|
| B1 the column grants refused `pushSettings` (PostgREST's upsert also sets `id`) | `grant update (id, settings, share_stats, pins)`; the fixture replays the exact statement from `pg_stat_statements`; `pushSettings` surfaces its error | §2.6, §7 |
| M1 `aliveThrough` / `runFrom` did not give a pending state | Revised A-SOC-TV-6: `runFrom` from the **report-day** `streakState` call (an in-reach open-week day does not end the run); `aliveThrough` **eventual** (as if the partner never practises again, evaluated at r + 21, so no in-reach day counts as covered); fixtures "Monday and Thursday", "new-week gap", "silent after meeting the target" | §2.5, §7, §9.2 |
| M2 a partner's unfinished local day was judged broken | `p_day >= p_today` (the partner's today) is **pending**; fixture `social-duet-cross-zone` (Israel–US daily, both directions) | §2.5, §3.6, §7 |
| M3 `set_share` lost a choice when no profile row existed | `toneturn_set_share` inserts the row if it is missing | §2.1, §7 |
| Minor 1 | `rest` is re-sent only for weeks whose target is met; TV tags in-reach days `restPending`, never reported (A-SOC-TV-8) | §2.5, §9.2 |
| Minor 2 | every duet fixture states the freezes held and the weekly free freeze (`MAX_FREEZES = 2`, streak.ts:7, :117–120); the daily freeze value is corrected | §7 |
| Minor 3 | the fresh start is a documented manual procedure; it clears `toneturn_streak_cover` exactly when it clears `toneturn_streak_days`, never under `keepStreak` | §2.5 |
| Minor 4 | `toneturn_my_share()` also returns the server's birth year and young flag, and every client young-mode check reads them when signed in; the overclaim is dropped; a support path, `toneturn_admin_set_birth_year`, run by the owner on request | §2.1, §2.6, §9.1 |
| Minor 5 | `toneturn_day_state` everywhere; TV's stale `toneturn_alive_on` mentions renamed (A-SOC-TV-9) | §9.2 |
| Minor 6 | §5.1 key "Share, no birth year"; pin TV v32.2; §9.2a marked applied | §5.1, §9.2 |

### Changelog v2.2 → v2.3 (review round 3: 0 blockers, 2 major, 11 minor; coordinator decisions)

| Finding | Fix | Where |
|---|---|---|
| Coordinator: one duet principle | Every partner-day is exactly one of **alive**, **broken** or **pending**; the walk counts alive days, skips pending days and stops at the first broken day of either partner; `best` counts alive days only. `toneturn_day_state` replaces `toneturn_alive_on` | §2.5, §3.6 |
| M1 a break was bridged (C6) | `runFrom` in `dev[id].streak` and `toneturn_shown_streak` (A-SOC-TV-6): a day before `runFrom` that is not practised or covered is broken; fixture `social-duet-break-restart` | §2.5, §7, §9.2 |
| M2 dip early in each new week | When the week's target is met, `pendingThrough` runs across the week boundary by the next week's opening slack, capped at report day + 13; the `p_ws` bound is dropped; the week-boundary fixture views Tuesday, Thursday, Friday and Saturday; a daily freeze case | §2.5, §7, A-SOC-TV-2 |
| Minor 1 | TV §4.4's `dev` unit shape gains `pendingThrough?` and `runFrom?` | A-SOC-TV-7 |
| Minor 2 | bounds: `row day ≤ pendingThrough ≤ row day + 13`; `runFrom ≤ aliveThrough`, `runFrom ≤ row day` | A-SOC-TV-7 |
| Minor 3 | deterministic choice: highest `cur`, then the latest `at`, then the greater device id; all dates from that one entry | A-SOC-TV-1 |
| Minor 4 | today counts only when both partners practised today, so a held freeze never makes today count before midnight passes | §2.5, §3.6 |
| Minor 5 | `toneturn_my_share()` reader; `toneturn_set_share` returns the effective value and never raises on the young cap; "Players with no birth year" | §2.1 |
| Minor 6 | `rest` and `fermata` days are re-sent on every sync until acknowledged | §2.5 |
| Minor 7 | the fresh-start server delete clears `toneturn_streak_cover` | §2.5, §6 |
| Minor 8 | the registry names the Online Bingo branch call site; `bingoResult` is the row builder | §3.8, A-SOC-TV-4 |
| Minor 9 | the **unplanned lane**: every spec's unplanned migrations; one second per file in a commit; compared commit by commit; the upper bound lapses once every planned version is present | §6, §7 |
| Minor 10 | §2.5 reordered | §2.5 |
| Minor 11 (privacy, adopted) | S0 revokes table-level INSERT/UPDATE on `toneturn_profiles` from `authenticated` and grants back only the client's columns; `birth_year` and `photo_held` are written only by the verified RPCs; `set_profile` makes `birth_year` set-once (or younger only), A-SOC-PM-3 | §2.6, §6, §9.1 |

### Changelog v2.1 → v2.2 (review round 2: 1 blocker, 3 major, 12 minor; coordinator decisions)

| Finding | Fix | Where |
|---|---|---|
| B1 `toneturn_pins_ok` internal but used in a CHECK the client's upsert fires | Granted to `authenticated` (immutable, reads nothing); §1 states the rule; fixture `social-profile-upsert-after-s0` runs the client's `pushSettings` upsert | §1, §3.3, §7 |
| M1 the reported entry expired before `pendingThrough` was read | A-SOC-TV-1: the entry is valid while today ≤ `greatest(aliveThrough, pendingThrough) + 1`; re-push when `pendingThrough` changes; `social-alive-on` runs through `toneturn_shown_streak` | §2.5, §7, §9.2 |
| M2 a stale `pendingThrough` kept a silent partner alive | `pendingThrough` = the **last day that can still be skipped**, from the report day plus the week's remaining slack; never set in daily mode; future days never count | §2.5, §9.2 |
| M3 the duet dipped at each week boundary | **Picked: `rest` rows are reported as soon as the week's target is met** (for the week's past missed days and its remaining days). `runFrom` is not used | §2.5, §7, §9.2 |
| Minor 1 | `toneturn_class_vocal` leaves the `display_name` allow-list | §7 |
| Minor 2 | cheers: hidden at 0, singular form; the friend effort line hides each part at 0 | §4.1, §4.3, §5.1 |
| Minor 3 | **pinned firsts (every F id, F20/F21 included) are effort class**: hidden unless sharing is `'activity'` (coordinator) | §2.1, §3.1 |
| Minor 4 | share at sign-in: dirty flag; S0 backfills `share_stats` from `settings.shareStats`; the client adopts the server value on refusal; a line for unknown-age adults | §2.1, §6 |
| Minor 5 | PM step 4 must start from the live 20261230 body; PM step 6b's level clause sits in `toneturn_activity_kind_check`, which S1 replaces | §9.1 |
| Minor 6 | `payload_ok` guarded by `case when jsonb_typeof(p) = 'object'`; array payload fixture | §3.4, §7 |
| Minor 7 | one `toneturn_class_week(p_class)`; S1 re-keys current-week goals | §3.9 |
| Minor 8 | `report_streak_cover` parses each date safely | §2.5 |
| Minor 9 | Bingo: what is built and what remains, stated plainly | §3.8, §4.5 |
| Minor 10 | the hotfix lane | §6, §7 |
| Minor 11 | `social-no-emoji` covers the Bingo files and the Settings share control | §7 |
| Minor 12 | `kept_today` drives a "Kept today" state in the strip | §3.6, §4.1 |

### Changelog v2 → v2.1 (review round 1: 3 blockers, 7 major, 10 minor; coordinator decisions)

| Finding | Fix | Where |
|---|---|---|
| B1 league regressed the live unknown-age rule | §3.2 is based on the live 20261230 body (`p.birth_year is null or toneturn_is_young`, the profile join kept) plus the block rule; the divergence paragraph is deleted; `social-league-names` gains the unknown-age case | §2.4, §3.2, §7 |
| B2 planned versions sorted before the live 20261230 | Every planned migration is renumbered from `20261231000000`, same order; guard `social-migration-versions-grow` | §6, §7, §9 |
| B3 rooms CHECK dropped `'jazz'` | `'jazz'` kept; census by kind; fixture `social-room-kinds-offered` | §3.8, §6, §7 |
| M1 NULL passed the payload CHECK | `coalesce(…, false)` around the body, `coalesce(array_agg…, '{}')`; `{}` and `null` fixtures | §3.4, §7 |
| M2 widening `toneturn_streak_days` changed TV's server streak | `rest` and `fermata` go to a **new table `toneturn_streak_cover`**; `toneturn_streak_days` and `toneturn_streak` stay as they are | §2.5, §9.2 |
| M3 a weekly-mode duet dipped mid-week | The device reports `pendingThrough` (the current week can still meet its target); `toneturn_day_state` reads it | §2.5, §3.6, §9.2 |
| M4 legacy `toneturn_room_create` kept a free-text name | Dropped in S1; the rooms.ts fallback is removed, no client fallback | §3.8, §4.5 |
| M5 duels used `display_name` | SOCIAL owns `toneturn_duels_mine` and `toneturn_duel_notify`; names through `toneturn_name_for`; the static guard scans every live function | §1, §2.4, §3.11, §7 |
| M6 the board missed this week's goal on non-Monday class weeks | SOCIAL owns `toneturn_class_settings`: goals keyed by the class week start; the board looks up `week <= we` | §3.9, §7 |
| M7 Bingo claims through the answer path | Own path: `toneturn_bingo_claim` and table `toneturn_bingo_claims`; `room_answer` is a no-op for Bingo rooms | §3.8, §7 |
| Coordinator (owner-level, default safety) | **Young players cannot raise sharing above `'levels'`** (stated rule, server-capped) | §2.1 |
| Minors 1–10 | constraint `toneturn_activity_payload_shape` (the size check kept); own rows outermost in the read rule; K badges are levels class for posts and pins; the per-course line hides its split when Σ > server; parity conditions stated; the stored room name kept on rejoin; `toneturn_day_state` inputs computed once per partner; the live XP check cited; zero and singular rules; `\p{Extended_Pictographic}` guard | §2.2, §3.1, §3.4, §3.6, §3.8, §4.1, §4.2, §5.1, §7 |

---

## 0. Decisions

### 0.1 Owner decisions (2026-11-30, binding)

| # | Decision | Where |
|---|---|---|
| C1 | Default sharing with friends is `'activity'` (XP and streak) for players 13 and older, and `'levels'` for young players. "Share my stats" is enforced on the server | §2.1, §3.1 |
| C2 | Every personal and friend number uses the player's own week start, in their own time zone. The league stays on UTC Monday, and its card says "ends Sunday 23:59 UTC". The friends board never shows a league number | §2.2, §2.3, §3.2 |
| C3 | Public friend/profile card: course level, 3 pinned badges from the new shelf, and the duet count. No area ranking across friends | §3.1, §4.3 |
| C4 | Ear Bingo becomes a class/room game whose results count as Ear practice | §3.8, §9.2 |
| C5 | Class board: ordered by practice days, then clean takes, never by minutes alone. Each student sees only their neighbours, and can hide themselves | §3.9 |
| C6 | Duet streak: a day counts when both partners' own streaks are alive that day. Label "kept together" | §2.5, §3.6 |
| C7 | The league card keeps the per-course XP breakdown, as effort only | §3.2, §4.2 |
| — | The league uses nicknames and honours "anonymous" and young-player mode (shipping now in 20261221000000; canonical here) | §2.4, §3.2 |
| — | No emoji anywhere. v1's emoji reactions and emoji nudges are retired | §5, §8 |
| — | Young players cannot raise their sharing above `'levels'` (coordinator, default safety, 2026-11-30) | §2.1 |

### 0.2 Decisions this spec makes

| # | Question | Decision |
|---|---|---|
| D1 | The lessons count (TV §4.1 and §9 drop it; TV §4.2 step 5 and BADGES m6 keep it with `test` excluded; Friends.tsx:239 shows it) | **Dropped everywhere.** `toneturn_friends.lessons_done` is served as `null` for one release and removed in S3 (§6). The book icon at Friends.tsx:239 goes. TV §4.2 step 5's server line and BADGES m6 are withdrawn (§9). It stays a TV `never` field |
| D2 | Four definitions of "this week's XP" (friends: viewer-zone calendar week; league: UTC Monday; league per-course line: client history; teacher: rolling 7 days) | Two named quantities with one definition each. **Week XP** (§2.2): the player's own week, in their own zone. It is used by the friends board, the teacher roster and the player's own "this week". **League XP** (§2.3): UTC Monday, used only by the league card and its per-course line. Parity tests `social-week-xp-parity` and `social-league-xp-parity` (§7) |
| D3 | Feed posting and privacy (BADGES posts only under `'activity'`; PM gives level posts no rule and does not say which level-ups post) | One table by kind (§3.4). Level-class kinds (`level`, `standard`, `phrase`) post and show when sharing is not `'nothing'`. Effort-class kinds (`badge` with a P id, `streak`, `quest`) post and show only under `'activity'`. A K badge (a curated skill summit) is levels class, for posts and pins alike. Only **course-level** rises post (Level 1–8). Area level-ups never post. The rule runs on the server at post time and again at read time |
| D4 | The `'rank'` feed CHECK | Retired. The new CHECK allows `level`, `standard`, `badge`, `streak`, `quest` and `phrase`, and validates each payload through `toneturn_activity_payload_ok` (§3.4). `unit`, `best` and `duet` leave too: no client writes them (socialRound.ts:68 lists them, but only `milestonePosts`, Friends.tsx:323 and community.ts:126 post) |
| D5 | `toneturn_practised_on`: BADGES:222 drops it as a badge source, TV:549 rewrites it, and four live functions call it | **Kept and rewritten here** (§3.5) with TV's server streak-day rule. BADGES' "dropped" means that BADGES no longer reads it, which stays true. Duets move to the new `toneturn_day_state` (v2.3; v2.2 called it `toneturn_alive_on`) (§2.5) |
| D6 | Server push copy, classPush.ts:110 `topic: 'Topic level' / 'רמה בנושא'` | → `'Topic stage' / 'שלב בנושא'`, matching PM §6.14's TeacherLoop rename (§5.3) |
| D7 | The league move celebration (LeagueMove, Compete.tsx:205–246: confetti, Toni, a chord) | Folded into PM §6.11's shared host. No confetti, no mascot, no chord. A move up is a card, or an "Also:" line when a level-up or badge leads. A move down is never a card (§4.4) |
| D8 | Where "Share my stats" lives on the server | A new column `toneturn_profiles.share_stats` (null means the age default), written by `toneturn_set_share`. It is not a key inside `privacy`, because `toneturn_set_profile` replaces the whole `privacy` object (20261122:189, `privacy = coalesce(p_privacy, privacy)`), so an older client would erase it |
| D9 | The default when the birth year is unknown | `'levels'`, the same reading as TV's `young` (`birth_year is null or toneturn_is_young`, TV §4.1) and as the live league (20261230). The age gate runs at the first social action (§10.1), so a friend normally has a birth year |
| D10 | Which week the friend quest and the class board use | They are shared goals with one end, like the league. The quest stays on the UTC week (TV §4.3) and says "ends Sunday 23:59 UTC". The class board uses the class's stored week (TV §4.3, `week_tz` / `week_start`) |
| D11 | Friends' `last_active` (TV §4.1 follow-up: "as part of day") | Not served to friends. No screen reads it (Friends.tsx has no reader; only the teacher roster's own field). It is null for one release and removed in S3 |
| D12 | Room names (rooms join by code, so players are often strangers; today the client sends a free-text nickname, 20261130120000:296) | The server names each player and ignores `p_nick` (§3.8) |
| D13 | Duet repair with gems (v1 §3) | Retired. Under C6 the personal repair already keeps the duet alive (a `repair` row is a covered day, §2.5) |
| D14 | Where rest and fermata days live (round 1 M2) | A new table `toneturn_streak_cover`, so TV's `toneturn_streak_days` and `toneturn_streak` (the old-client fallback, which also feeds `toneturn_due_reminders`) are untouched |
| D15 | Names in duels (round 1 M5) | `toneturn_name_for(viewer, user)`: a friend sees the public name; a non-friend sees the league rule ("Player" when young, unknown age, anonymous or blocked) |

---

## 1. Scope and ownership

| Object | Owned here (final body) | Absorbs | Section |
|---|---|---|---|
| `toneturn_friends()` | yes | PM §10.2 step 7 (rating → null); TV §4.3 rows "`toneturn_friends`", "Reported streak readers", the `lesson_id` readers bullet; BADGES §2.3 `since`; D1; D11 | §3.1 |
| `toneturn_share_level`, `toneturn_set_share`, `toneturn_set_pins`, `toneturn_pins_ok` | yes (new) | AUDIT-B R2 | §2.1, §3.1 |
| `toneturn_own_week_start`, `toneturn_week_xp_own` | yes (new) | AUDIT-B R4; TV §4.3 `my_classes.week_xp` | §2.2 |
| `toneturn_week_xp(p_user, p_week)` (league XP) | yes (body unchanged, 20261118:19–22) | — | §2.3 |
| `toneturn_league()` | yes | PM §10.2 step 4; 20261221000000 (names); 20261230000000 (unknown age counts as young) | §3.2 |
| `toneturn_daily_board_band`, `toneturn_game_board` (name expression only) | yes (as live from 20261221000000) | — | §2.4 |
| `toneturn_name_for` (new, internal), `toneturn_duels_mine`, `toneturn_duel_notify` | yes | round 1 M5 | §2.4, §3.11 |
| `toneturn_activity` CHECK, `toneturn_activity_payload_ok`, `toneturn_post_activity`, `toneturn_friends_activity`, `toneturn_cheer` | yes | PM §10.2 step 6 and §6.13 Feed; BADGES §6.5; AUDIT-B R6 | §3.4 |
| `toneturn_practised_on` | yes | TV §4.3 `streak, practised_on` bullet (results branch); TV §8 "Server streak" row (for this function only) | §3.5 |
| `toneturn_day_state` (replaces v2.2's `toneturn_alive_on`), `toneturn_streak_cover`, `toneturn_report_streak_cover` | yes (new) | C6; rounds 1–3 | §2.5 |
| `toneturn_my_share`, `toneturn_admin_set_birth_year`; the column privileges of `toneturn_profiles`; `toneturn_support_requests`, `toneturn_support_request`, `toneturn_support_open`, `toneturn_support_done` | yes (new) | rounds 3–5 | §2.1, §2.6 |
| `toneturn_duets_view`, `toneturn_duet` | yes | TV §4.3 "duet-streak case" | §3.6 |
| `toneturn_nudge`, `toneturn_nudges.message` CHECK | yes | v1 §4, §8 | §3.7 |
| `toneturn_room_create_v2`, `toneturn_room_join`, `toneturn_room_state`, `toneturn_room_answer` (Bingo no-op), `toneturn_bingo_claim`, `toneturn_bingo_claims`, `toneturn_rooms` CHECKs; drop of the legacy `toneturn_room_create` | yes | PM §10.2 step 7 (`room_state` rating); C4; round 1 B3, M4, M7 | §3.8 |
| `toneturn_class_board`, `toneturn_class_settings`, `toneturn_class_hide_me`, `toneturn_class_members.board_self_hidden` | yes | TV §4.3 `class_board` row (week, floors, frozen days, `created_at` rule); SPEC-TEACHER-CLASS §6.1 row 9, §6.4, §6.5; owner Q8 | §3.9 |
| `toneturn_quest_view` | yes | TV §4.3 `quest_view` row | §3.10 |
| Client readers: Friends.tsx, Compare.tsx (→ friend card), Community.tsx, Duets.tsx, Compete.tsx (League, LeagueMove), CourseLevels.tsx `CourseXpLine`, Online.tsx, BingoHost / BingoCard, Settings share control, socialRound.ts | yes (data and copy) | PM §6.13 data rules; AUDIT-B R10, R11 | §4, §5 |

**Not owned here** (called, never redefined): TV's `toneturn_result_kind`, `toneturn_measured_minutes`, `toneturn_week_measure` (5-argument form), `toneturn_class_floor`, `toneturn_board_days`, `toneturn_teacher_gates`, `toneturn_streak` with its `toneturn_streak_days` table (both unchanged by this spec), and the reported-streak reader (named `toneturn_shown_streak` in §9.2); `toneturn_my_classes` and every other teacher RPC (TV; they call §2.2's week XP); `toneturn_due_reminders` and `toneturn_gift_send` (they call §3.5); BADGES' `toneturn_badge_facts` and its league trigger; PM's `course_levels` v2 shape and cleaner. The **design** of the level-up moment stays PM §6.11's, and the badge shelf stays BADGES §5.

**Common to every function here:** `security definer`, `set search_path = ''`, execute revoked from `public` and `anon` and granted to `authenticated`, unless marked *internal* (then revoked from `authenticated` too). **Exception (round 2 B1): a function used in a CHECK on a table the client writes directly is granted to `authenticated`**, because Postgres checks EXECUTE for the current user on every CHECK it evaluates. Today that is `toneturn_pins_ok` (on `toneturn_profiles`, which `pushSettings` upserts, cloud.ts:165). `toneturn_activity_payload_ok` stays internal: `toneturn_activity` has no client grants. Every name shown to another player comes from §2.4. A blocked pair (`toneturn_blocked_either`) never sees each other, except as an anonymous league row (§3.2).

---

## 2. Shared definitions

### 2.1 Share level ("Share my stats", C1)

- **Values:** `'activity'` (levels and effort), `'levels'` (levels only), `'nothing'`.
- **Stored:** `toneturn_profiles.share_stats text null check (share_stats in ('levels', 'activity', 'nothing'))`. Null means the default.
- **Default:** `'activity'` when the player is known to be 13 or older; `'levels'` for a young player **or an unknown birth year** (D9).
- **Young cap (stated rule, coordinator 2026-11-30):** a young player, or one with an unknown birth year, can choose `'levels'` or `'nothing'` but never `'activity'`. `toneturn_set_share` stores the capped value and returns the effective one (it does not raise), and `toneturn_share_level` caps a stored `'activity'` to `'levels'` (so a player who later enters a younger birth year is capped too). The Settings control hides the option for them.
- **Classes of data** (one table, read by §3.1 and §3.4):

| Class | Fields | Friends see it when |
|---|---|---|
| identity | name (§2.4), country, avatar icon and colour, photo (per `toneturn_privacy(u, 'photo')`), `since` | always |
| levels | `course_levels` (PM v2), non-effort pins, the level-class feed kinds | share ≠ `'nothing'` |
| effort | `week_xp`, `total_xp`, `streak`, `best_melody`, `best_rhythm`, `duets`, effort pins (BADGES P family and S02, `effort: true`, **and every F first, F20 / F21 included**, round 2 minor 3), the effort-class feed kinds | share = `'activity'` |

- **The player themself** always sees everything.
- **The teacher** always sees XP, streak, league and the levels, whatever `share_stats` says (TV §4.1, owner R1). The teacher RPCs never call `toneturn_share_level`.

```sql
-- internal
create or replace function public.toneturn_share_level(p_user uuid)
returns text language sql stable security definer set search_path = '' as $$
  select coalesce(
    (select case
       when p.birth_year is null or public.toneturn_is_young(p.id)
         then case when p.share_stats = 'nothing' then 'nothing' else 'levels' end   -- young cap
       else coalesce(p.share_stats, 'activity') end
     from public.toneturn_profiles p where p.id = p_user),
    'levels');
$$;

create or replace function public.toneturn_set_share(p_share text)
returns text language plpgsql security definer set search_path = '' as $$
declare me uuid := (select auth.uid());
begin
  if me is null then raise exception 'sign in first'; end if;
  if p_share is not null and p_share not in ('levels', 'activity', 'nothing') then raise exception 'bad value'; end if;
  -- a missing profile row is created, so no choice is lost (round 4 M3); null: back to the default
  insert into public.toneturn_profiles (id, share_stats)
  values (me, case when p_share = 'activity' then 'levels' else p_share end)       -- a new row has no birth year: capped
  on conflict (id) do update
    set share_stats = case when p_share = 'activity'
                            and (public.toneturn_profiles.birth_year is null or public.toneturn_is_young(me))
                           then 'levels' else p_share end;                          -- young cap: stored capped, never raised
  return public.toneturn_share_level(me);                                           -- the effective value
end $$;

-- The client's reader of its own server values (rounds 3–4 minor 5, 4): the effective share, the stored birth year and
-- the young flag the server enforces.
create or replace function public.toneturn_my_share()
returns table (share text, birth_year int, young boolean, capped boolean)
language sql stable security definer set search_path = '' as $$
  select public.toneturn_share_level((select auth.uid())),
         (select p.birth_year from public.toneturn_profiles p where p.id = (select auth.uid())),
         public.toneturn_is_young((select auth.uid())),                 -- the server's own, null-unaware (null year → false)
         coalesce((select p.birth_year is null or public.toneturn_is_young(p.id)
                   from public.toneturn_profiles p where p.id = (select auth.uid())), true);   -- the one client gate
$$;
```

**Client.**
- `settings.shareStats` (storage/progress.ts:434) becomes a mirror of the server value. The Settings control (SettingsScreen.tsx:265) calls `toneturn_set_share` and stores the returned value.
- **Signed out** (round 2 minor 4), a change is kept locally with a dirty flag (`shareStatsDirty`, device-local). At sign-in the client pushes **only a dirty value** (through `toneturn_set_share`); otherwise it reads **`toneturn_my_share()`** and adopts its `share`. An untouched `undefined` is never pushed.
- **Capped:** when `toneturn_set_share` returns a value other than the one requested, the client adopts the returned value and shows no error.
- **Age from the server** (rounds 4–5). The server column is the authority **when it is non-null**:
  - **Mirror non-null only.** At every pull the client copies `toneturn_my_share().birth_year` into `settings.birthYear` **only when it is non-null**; a server null never overwrites a device year.
  - **Server null, device year:** the client pushes the device year through `toneturn_set_profile(p_birth_year)` and keeps it (A-SOC-PM-3 accepts a year when the stored one is null).
  - **Send only a change.** `birthYear` goes to `set_profile` **only when the player changed it locally** (a device-local dirty flag `birthYearDirty`, as `shareStatsDirty`), or in the null case above; never on every profile push (today App.tsx:1182–1222 sends it on each push). So a stale synced `settings.birthYear` cannot undo an admin correction.
  - **Mirror order** (round 6 minor 2): in every pull the `my_share` mirror runs **after** `mergeCloudSettings` (App.tsx:736–744), and overrides `settings.birthYear` whenever the server year is non-null. The admin RPC's `settings.birthYear` write (§2.6) helps only devices that pull before another device pushes a stale settings blob (`pushSettings` replaces the whole jsonb); after such a push, the column still holds the corrected year, so **the server year wins at each device's next mirror**.
  - **One client gate, `capped`** (rounds 5–6): `capped = birth_year is null or young`. **`src/engine/privacy.ts` is the single source** (round 6 minor 1): it exports `isCapped(birthYear, server?)`, and `effectivePrivacy(p, birthYear, { capped })` and `shareGate(birthYear, { capped })` (moved behind privacy.ts from encore/community.ts:112, which today uses `ageOf` and lets an unknown age browse) take it. **Every site**, as found by grep on 7d5a961b:
    - App.tsx:1192 (`isYoung` for the avatar upload), App.tsx:1712 (`feed`), App.tsx:5337 (the external share sheet);
    - **Compete.tsx:88** (`priv`: `canShareOutside` drives a **second external share sheet** at :152; `canMessage` at :187);
    - **encore/Challenge.tsx:296** (`shareGate`), **:543** and **:825** (`isYoung`);
    - **encore/Gifts.tsx:56** (`isYoung`);
    - **Friends.tsx:81**, **Online.tsx:242** (quick messages), **Profile.tsx:262** (photo upload), **SettingsScreen.tsx:1445** (`effectivePrivacy`).

    No file in `src/ui/` calls `isYoung` or `ageOf` directly any more; every `effectivePrivacy` and `shareGate` call passes `capped` (guard `social-capped-sites`). `shareChoices` and `defaultShare` read `capped` when signed in. `young` keeps the server's null-unaware meaning (the server's own young-mode RPCs use `toneturn_is_young`) and is not a client gate.
  - **Where `capped` comes from** (round 6 minor 3): signed out, `isCapped(device year)` (a missing year is capped). Signed in, `toneturn_my_share().capped`, kept as the **last server value** in device-local storage (never synced); **before the first read of a session, or when the read fails, it is the last server value if there is one, else `true`** (fail safe).
  - **`birthYearDirty` lifecycle:** set when the player changes the year; the dirty push waits for the session's first `my_share` read; the flag **clears when `set_profile` returns**, whether the year was accepted or refused. When the read-back year differs from the year sent (A-SOC-PM-3 refused an older year), the Settings field shows one line: "To change your birth year, contact support." / "כדי לשנות את שנת הלידה, פנו לתמיכה." with a link to Settings → Account → Contact support.
- **Players with no birth year** see one line under the control: "Add your birth year to share activity." / "הוסיפו שנת לידה כדי לשתף פעילות."
- **Carry-over:** S0 backfills `share_stats` from `settings ->> 'shareStats'` where it is one of the three values (§6); the young cap then applies on read.
- `DEFAULT_SHARE` (stats.ts:883) becomes `defaultShare(birthYear)`, and `shareChoices(birthYear)` drops `'activity'` for young or unknown-age players, with the same rule as the SQL.
- `canSeeActivity(undefined) === true` (stats.ts:887) is removed. The client never decides what a friend may see: it renders what the server sends, and a `null` field is hidden, never shown as 0 (memory no-discouraging-zeros).
- Friends.tsx:270 and :273 stop passing the viewer's own `settings.shareStats`. The friend's `share` column (§3.1) drives the "Shares levels only" note.

### 2.2 Week XP (C2, D2)

**Definition.** For player u, **week XP** = Σ `xp` over every `toneturn_lesson_results` row of u (every kind; XP is effort, and reward rows are XP) whose `completed_at` ≥ local midnight, in u's zone, of **u's own current week start**.
- **u's zone:** `toneturn_profiles.tz`, the device zone the client reports (`toneturn_my_profile`, the same zone `toneturn_streak` uses). DA's `dayZone` is not used, matching DA §11.2 ("the streak keeps the device's local day").
- **u's week start:** `toneturn_own_week_start(u, today)`, the SQL twin of TV §4.2's `weekStartOn` (dated `weekStartLog`, the stub week).
- **Where it is shown:** the friends board (each player's own week), the player's own "this week" (PM §4: Recap `XpLine` "+35 XP · this week 240", the Effort card) and the teacher roster (`toneturn_my_classes.week_xp`, TV amendment §9.2).
- **It is never** the league number.

```sql
-- internal. weekStartLog entries {from: 'YYYY-MM-DD', weekStart: 0..6 (0 = Sunday), at}; seed '0000-01-01' = Monday.
create or replace function public.toneturn_own_week_start(p_user uuid, p_day date)
returns date language plpgsql stable security definer set search_path = '' as $$
declare
  lg jsonb;
  e jsonb;
  w_old int;
  w_new int;
  f date;
  s0 date;
  nxt date;
  n date;
begin
  select case when jsonb_typeof(p.settings -> 'weekStartLog') = 'array' then p.settings -> 'weekStartLog' else '[]'::jsonb end,
         case when (p.settings ->> 'weekStart') ~ '^[0-6]$' then (p.settings ->> 'weekStart')::int else 1 end
    into lg, w_new
    from public.toneturn_profiles p where p.id = p_user;
  lg := coalesce(lg, '[]'::jsonb);
  w_new := coalesce(w_new, 1);
  -- the latest valid entry in force on p_day (text compare: ISO dates sort, and '0000-01-01' never casts)
  select x.value into e from jsonb_array_elements(lg) as x(value)
   where x.value ->> 'from' ~ '^\d{4}-\d{2}-\d{2}$' and x.value ->> 'weekStart' ~ '^[0-6]$'
     and x.value ->> 'from' <= p_day::text
   order by x.value ->> 'from' desc, x.value ->> 'at' desc limit 1;
  if e is null then
    return p_day - ((extract(dow from p_day)::int - w_new + 7) % 7);
  end if;
  w_new := (e ->> 'weekStart')::int;
  select (x.value ->> 'weekStart')::int into w_old from jsonb_array_elements(lg) as x(value)
   where x.value ->> 'from' ~ '^\d{4}-\d{2}-\d{2}$' and x.value ->> 'weekStart' ~ '^[0-6]$'
     and x.value ->> 'from' < e ->> 'from'
   order by x.value ->> 'from' desc, x.value ->> 'at' desc limit 1;
  w_old := coalesce(w_old, 1);
  if e ->> 'from' < '0001-01-01' or w_old = w_new then
    return p_day - ((extract(dow from p_day)::int - w_new + 7) % 7);
  end if;
  f := (e ->> 'from')::date;
  s0 := f - ((extract(dow from f)::int - w_old + 7) % 7);   -- the old-rule week that holds the change
  nxt := s0 + 7;
  n := nxt + ((w_new - extract(dow from nxt)::int + 7) % 7); -- the first new-rule week start
  if p_day < nxt then return s0; end if;
  if p_day < n then return nxt; end if;                     -- the stub week [nxt, n - 1] (TV §4.2)
  return p_day - ((extract(dow from p_day)::int - w_new + 7) % 7);
end $$;

-- internal
create or replace function public.toneturn_week_xp_own(p_user uuid)
returns int language sql stable security definer set search_path = '' as $$
  with z as (select coalesce(nullif(p.tz, ''), 'UTC') as tz from public.toneturn_profiles p where p.id = p_user),
       w as (select public.toneturn_own_week_start(p_user, (now() at time zone (select tz from z))::date) as ws)
  select coalesce(sum(x.xp), 0)::int from public.toneturn_lesson_results x
  where x.user_id = p_user
    and x.completed_at >= ((select ws from w)::timestamp at time zone (select tz from z));
$$;
```

- **Scope of the twin.** It looks back one change only. Two week-start changes inside one stub window are not modelled. `social-own-week-sql-parity` enumerates TV's `tv-week-start-stub-week` cases (L = 1 and L = 6, both directions) and the no-log case.
- **Encoding ask (TV §4.2, DA §11.2, §9.2):** `weekStart` is stored as an integer 0..6 with 0 = Sunday, as `toneturn_classes.week_start` already is (TV §4.3).
- **Client twin:** `weekXp(rows, today, tz)` in engine/stats.ts, with the same window via `weekStartOn(today)`. It reads synced rows (`currentResults` after the paged download) and the **synced** zone (the `tz` the server holds, returned by `toneturn_my_profile`), not the current device's.
- **Where they can differ, stated:** rows not yet uploaded (TV's `uploadPending` sends them within 15 s), and a device whose zone differs from the last reported `tz` until its next `toneturn_my_profile` call. `social-week-xp-parity` asserts equality for uploaded rows and one zone.

### 2.3 League XP

**League XP** = `toneturn_week_xp(u, w)`, where w is the UTC Monday (20261118:19–22, unchanged): Σ `xp` of every row with `completed_at` in [w 00:00 UTC, w + 7 00:00 UTC).
- **Readers:** the league ranking (§3.2), BADGES S02's trigger (through `toneturn_leagues`), and the teacher's `league` field (TV §4.3, the tier only).
- **Label:** "League XP". The card says "ends Sunday 23:59 UTC" (§5.1).
- **The per-course line** (C7) splits this number (§4.2).

### 2.4 Names shown to others

| Surface | Name |
|---|---|
| The viewer's own row anywhere | `toneturn_public_name(me)` (nickname, else "Player") |
| Friends list, friend card, feed, duets, quest, quick messages | `toneturn_public_name(u)`. **Never `display_name`.** This retires the `display_name` fallback at 20261219:166 (friends) and 20261205 `duets_view` |
| League (strangers) | "Player" when u is young or has **no birth year** (`p.birth_year is null or toneturn_is_young(u)`, live since 20261230), anonymous on boards (`toneturn_privacy(u, 'onBoards') = 'anonymous'`), or blocked either way with the viewer. Otherwise `toneturn_public_name(u)` (20261230000000, plus the block rule) |
| Duels (list and push) | `toneturn_name_for(viewer, u)` (§3.11): the public name for a friend, the league rule for anyone else |
| Friends-only boards (`toneturn_daily_board_band`, `toneturn_game_board`, `toneturn_phrase_board`) | "Player" when anonymous; otherwise the public name. Young players are named, because these boards are friends only (20261221000000, as shipped) |
| Rooms | the room name of §3.8 |
| Class board, member view | own row: the public name; others: "Player" when anonymous, otherwise the public name |
| Class board, teacher view | `toneturn_student_name(teacher, u)` (TV §4.1, the name the student chose for the teacher) |

### 2.5 Server streak day, and the duet day states (C6)

**Practised on day d** (`toneturn_practised_on`, §3.5) is **TV's server streak-day rule**. Any of:
- a result row whose `toneturn_result_kind` is not `reward` (owner 2026-12-01: level-test and practice-log rows count);
- a `dev.*.practised` snapshot day, or an old-client `practised`;
- a `toneturn_daily_results` day.

It does not include freeze or repair days. It is the "did they practise today" fact for nudges, gifts, reminders and the duet's today.

**One principle (coordinator, 2026-11-30).** For each partner, every day d ≤ today is exactly one of:

| State | When (first match) |
|---|---|
| **alive** | (1) practised on d; or (2) a covered-day row on d: `toneturn_streak_days` (`freeze`, `repair`; TV's table, unchanged) or `toneturn_streak_cover` (`rest`, `fermata`; D14); or (3) d lies in the reported current run, **`run_from ≤ d ≤ alive_through`** (every such day is practised or covered in every future, because `aliveThrough` is eventual, A-SOC-TV-6) |
| **pending** | (a) **d is the partner's own today or later** (`d ≥ p_today`, the partner's local today): a day that has not ended for them is never broken (round 4 M2); or (b) an open-week day with no practice while the target is still reachable: **`run_from ≤ d`, `alive_through < d ≤ pending_through`** |
| **broken** | everything else: a definite miss. In particular, a day before `run_from` that is neither practised nor covered (a day after the previous run ended, round 3 M1), and any day with no practice and no covered row once no qualifying report reaches it |

`run_from`, `alive_through` and `pending_through` come from `toneturn_shown_streak` (A-SOC-TV-1, -6), **one entry**, and are null when no entry qualifies or `cur` = 0. Their meanings (revised A-SOC-TV-6, round 4 M1):
- **`runFrom`** comes from `streakState(days, purchases, r)` at the report day r: the first day of the current run, where an in-reach rest day of the open week **does not** end the run (it is the first practised day after the last day that call counts as a break; a repaired break does not count).
- **`aliveThrough`** is **eventual**: the last day d ≥ `runFrom` such that every day in [`runFrom`, d] is practised, or covered in `streakState(days, purchases, r + 28)` with no further practice. **Why r + 28** (round 5 minor 4): the horizon must lie in a week that no coverage can reach, because in that evaluation's own week in-reach rest returns. Coverage ends at most at the met week's end (≤ r + 6) plus one day per held freeze (`MAX_FREEZES` = 2) and fermata (`MAX_FERMATAS` = 7), so ≤ r + 15; the week holding r + 28 starts at ≥ r + 22. Evaluated that far ahead, an open-week day is rest only when its week is already met; otherwise it takes a freeze or fermata the device would spend (the weekly free freeze included), or breaks. So no in-reach day is counted as covered, and a freeze-covered day is rightly alive (it will be rest or freeze whatever happens).
- So an in-reach gap day lies in [`runFrom`, `pendingThrough`] but above `aliveThrough`: **pending**, as the principle needs. There is **no week-start bound** (`p_ws` is gone, round 3 M2): `run_from` is the lower bound.

**The duet walk** (§3.6):
- It starts at **today if both partners practised today** (or a together session finished today), else at yesterday. Today never counts before both have practised, so a held freeze never makes today count before midnight passes (round 3 minor 4).
- For each day going back: if either partner is **broken**, stop; if either is **pending**, skip the day (it neither counts nor breaks); if both are **alive** (or a `toneturn_duet_days` row holds the day), count it.
- **`best`** = greatest(stored best, n), and n counts alive days only, so pending days never inflate it.

**`pendingThrough`, the last day that can still be skipped** (A-SOC-TV-2). The device computes it at report day r, in the current week [ws, we], under the week's target t (TV §4.2 `targetOn`, the change-week rule and `stubSessions` included):
- `done` = practised days in [ws, r]; `need` = max(0, t − done);
- **need > 0:** `first` = r when r is not practised, else r + 1; `slack` = (days in [first, we]) − need; **`pendingThrough` = first + slack − 1 whenever slack ≥ 0** (round 5 M1). At slack = 0 it is `first − 1` (the report day when practised, else the day before), so the week's past in-reach gap days stay pending although every remaining day is needed; it is **absent only when slack < 0** (the week can no longer be met). Validity (`greatest(…) + 1`) still ends the entry the day after a needed day passes unreported, which is a true break;
- **need = 0** (the target is met; round 3 M2): the week's remaining days are covered (they get `rest` rows and lie ≤ `aliveThrough`), and `pendingThrough` runs across the boundary by **the next week's opening slack**: `pendingThrough` = we + (L_next − n_next), with t_next = `targetOn(we + 1)`, L_next = the next week's length (7, or a stub's L) and n_next = t_next for a full week or `stubSessions(t_next, L_next)` for a stub; absent when L_next − n_next < 1;
- **capped at r + 13**; **never set in daily mode** (t = 7: every missed day needs a freeze, so there is no in-reach gap to keep pending; the device omits it);
- **stale-sound:** a silent partner who never practises again is pending at most through the last day their plan could still skip, and pending days never count.
- Worked case, slack = 0 ("weekend partner"): 3×, 2 freezes held, practises Friday, report Friday: done 1, need 2, first Saturday, slack 0, `pendingThrough` = Friday; eventual `aliveThrough` = Tuesday (Monday and Tuesday take the freezes, Wednesday breaks). Wednesday and Thursday lie in [`runFrom`, Friday] above Tuesday: pending.
- Worked cases: a 3× partner who practised Monday and Tuesday reports `pendingThrough` = Saturday, so Wednesday and Thursday are pending (skipped) on Thursday's view. A 3× partner who met the target on Friday reports `pendingThrough` = next Thursday (7 − 3 = 4 skippable days), so the new Monday to Thursday are pending, and next Friday, unpractised, is broken.

**The client reports covered days** through `toneturn_report_streak_cover`, read from `streakState`'s covered-day output (TV §4.2):
- **`rest`, as soon as the week's target is met** (a met target cannot be lost; a mid-week target rise asks nothing more of that week): one row for each missed day of that week, past and remaining, up to its end, **taken from the rest output of the r + 28 evaluation** (the report-day call walks only days ≤ r and skips an unpractised today, so it never holds the remaining days), and **never a day before `runFrom`** (round 5 minor 1). **Only met weeks** (stub weeks with need 0 included): `streakState`'s rest output also holds in-reach days of the open week (streak.ts:82, :134); TV tags those `restPending` and the client **never reports them** (A-SOC-TV-8, round 4 minor 1);
- **`fermata`**: a claimed fermata gift day;
- **retry until acknowledged** (round 3 minor 6): on every sync the client re-sends the `rest` days of **met** weeks and the `fermata` days, of the current and the previous week, that the server has not yet acknowledged (a device-local ack set; the call is idempotent through `on conflict do nothing`);
- `freeze` and `repair` keep going through TV's `toneturn_report_streak_days`, unchanged.

**Fresh start** (rounds 3–4 minor 7, 3). The fresh start is a **documented manual procedure** (memory fresh-start-round: bump the epoch and cutoff in `src/storage/freshStart.ts`, then run the server delete as SQL through the Management API); it is not a migration. Its table list gains one rule: **clear `toneturn_streak_cover` exactly when `toneturn_streak_days` is cleared, and never under `keepStreak`** (a kept streak keeps its rest and fermata days, so duets do not break). The procedure's written list (the fresh-start memory note, or a `.claude/tools` script if one is made) is the place that holds it.

**TV's server streak is unchanged** (round 1 M2): `toneturn_streak` keeps reading `toneturn_streak_days` only, so `toneturn_due_reminders` and the old-client fallback behave as TV §4.3 states.

**Stated limit** (round 3 M2): a partner with **no qualifying report** (none whose `greatest(aliveThrough, pendingThrough) + 1` reaches today) has days only through durable data (practice and covered-day rows); a day with neither is broken until their device runs. With the cross-boundary `pendingThrough`, a weekly partner reaches this only after missing their plan's whole skippable window.

```sql
create table if not exists public.toneturn_streak_cover (
  user_id uuid not null references auth.users (id) on delete cascade,
  day date not null,
  kind text not null check (kind in ('rest', 'fermata')),
  created_at timestamptz not null default now(),
  primary key (user_id, day)
);
alter table public.toneturn_streak_cover enable row level security;
revoke all on public.toneturn_streak_cover from anon, authenticated;

create or replace function public.toneturn_report_streak_cover(p_days jsonb)
returns void language plpgsql security definer set search_path = '' as $$
declare
  me uuid := (select auth.uid());
  d jsonb;
begin
  if me is null then raise exception 'sign in first'; end if;
  if jsonb_typeof(p_days) <> 'array' or jsonb_array_length(p_days) > 400 then raise exception 'bad days'; end if;
  for d in select * from jsonb_array_elements(p_days) loop
    begin                                                    -- one bad entry never aborts the batch
      if (d ->> 'kind') in ('rest', 'fermata') and (d ->> 'day') ~ '^\d{4}-\d{2}-\d{2}$'
         and to_char(to_date(d ->> 'day', 'YYYY-MM-DD'), 'YYYY-MM-DD') = d ->> 'day'
         and (d ->> 'day')::date between current_date - 400
             and current_date + case when d ->> 'kind' = 'rest' then 7 else 1 end then
        insert into public.toneturn_streak_cover (user_id, day, kind) values (me, (d ->> 'day')::date, d ->> 'kind')
        on conflict (user_id, day) do nothing;
      end if;
    exception when others then null;
    end;
  end loop;
end $$;

-- internal. One partner-day's state. The report inputs are read once per partner by the caller from
-- toneturn_shown_streak (null when no entry qualifies or cur = 0).
create or replace function public.toneturn_day_state(p_user uuid, p_day date, p_tz text, p_today date,
  p_run_from date, p_alive_through date, p_pending_through date)
returns text language sql stable security definer set search_path = '' as $$
  select case
    when public.toneturn_practised_on(p_user, p_day, p_tz)
      or exists (select 1 from public.toneturn_streak_days s where s.user_id = p_user and s.day = p_day)
      or exists (select 1 from public.toneturn_streak_cover c where c.user_id = p_user and c.day = p_day)
      then 'alive'
    when p_run_from is not null and p_day >= p_run_from and p_day <= p_alive_through then 'alive'
    when p_day >= p_today then 'pending'                      -- not over for this partner yet (round 4 M2)
    when p_run_from is not null and p_day >= p_run_from and p_day > p_alive_through
         and p_day <= p_pending_through then 'pending'
    else 'broken' end;
$$;
```

### 2.6 Profile column privileges (round 3 minor 11; privacy, adopted)

Live, `authenticated` holds table-level INSERT and UPDATE on `toneturn_profiles` under the own-row policy, so a player can write `birth_year` (escaping young mode and the young cap) or clear `photo_held` straight through PostgREST. A column-level revoke does nothing while a table-level grant exists, so **S0 revokes the table-level privileges and grants back only the columns the client writes directly**:

```sql
revoke insert, update on public.toneturn_profiles from authenticated;
grant insert (id, settings) on public.toneturn_profiles to authenticated;      -- pushSettings' upsert (cloud.ts:165)
grant update (id, settings, share_stats, pins) on public.toneturn_profiles to authenticated;
-- id: PostgREST's merge-duplicates upsert puts every payload column, the conflict key included, into DO UPDATE SET
-- (round 4 B1). Harmless: the own-row policy's WITH CHECK (auth.uid() = id) and the FK pin it to the caller's id.
-- SELECT is unchanged. share_stats is capped on read; pins is checked by toneturn_profiles_pins_shape.
```

**Every other column is written only by security-definer RPCs.** The writers of the two sensitive columns, verified on the migrations:

| Column | Writer | Rule |
|---|---|---|
| `birth_year` | `toneturn_set_profile` (latest 20261127:60, `coalesce(p_birth_year, birth_year)`) | **A-SOC-PM-3** (PM owns `set_profile`, step 2b): a value is accepted only when the stored year is null, or when it is **later** (younger); otherwise the old year stays |
| `birth_year` | **`toneturn_admin_set_birth_year(p_user uuid, p_year int)`** (new in S0; body below) | the **support path** for an adult who mistyped a young year: the player sends a "Contact support" request with the year (below), and the owner applies it from the admin screen. It also writes `settings.birthYear`, so a pulled settings copy carries the corrected year (round 5 M2) |
| `birth_year` | `toneturn_class_join` (20261216:108–128) | writes only when the stored year is null (its existing check) |
| `photo_held` | `toneturn_report_v2` (20261130120000:144, automatic hold) and `toneturn_report_resolve` (:203, :206, admins only) | unchanged |
| `avatar_photo` | `toneturn_set_profile`, and `toneturn_profile_guard` (forces false while held) | unchanged |

```sql
create or replace function public.toneturn_admin_set_birth_year(p_user uuid, p_year int)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if not public.toneturn_is_admin() then raise exception 'admins only'; end if;
  if p_year is null or p_year < 1900 or p_year > extract(year from now())::int then raise exception 'bad year'; end if;
  update public.toneturn_profiles p
     set birth_year = p_year,
         settings = jsonb_set(coalesce(p.settings, '{}'::jsonb), '{birthYear}', to_jsonb(p_year), true)
   where p.id = p_user;
  if not found then raise exception 'not found'; end if;
end $$;
revoke execute on function public.toneturn_admin_set_birth_year(uuid, int) from public, anon;
grant execute on function public.toneturn_admin_set_birth_year(uuid, int) to authenticated;   -- gated inside
```

**"Contact support"** (round 5 minor 3). A grep of src/ for feedback, report, support and contact finds no support channel: the only report path is **reporting another player** (`toneturn_report_v2`, cloud/community.ts:35), with its admin queue (Settings → Plans & pricing, admins only). So the client gains a minimal in-app form, with **no email address shown or sent**:
- **Where:** Settings → Account → "Contact support" / "פנייה לתמיכה".
- **What:** a fixed reason (`birth-year` "My birth year is wrong" / "שנת הלידה שלי שגויה", `account` "Account", `other` "Other"); for `birth-year`, **the correct year** as a number field (a number, not free text, so every player may send it); and an optional note of at most 500 characters. **Young or unknown-age players** (`capped`) send no note (v1 §8: no free text from young players). The entry is **hidden when signed out**.
- **Server:**

```sql
create table if not exists public.toneturn_support_requests (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users (id) on delete cascade,
  kind text not null check (kind in ('birth-year', 'account', 'other')),
  year int check (year is null or year between 1900 and 2100),
  note text check (note is null or char_length(note) <= 500),
  status text not null default 'open' check (status in ('open', 'done')),
  created_at timestamptz not null default now()
);
create index if not exists toneturn_support_requests_user on public.toneturn_support_requests (user_id, created_at);
alter table public.toneturn_support_requests enable row level security;
revoke all on public.toneturn_support_requests from anon, authenticated;

create or replace function public.toneturn_support_request(p_kind text, p_note text default null, p_year int default null)
returns void language plpgsql security definer set search_path = '' as $$
declare me uuid := (select auth.uid());
begin
  if me is null then raise exception 'sign in first'; end if;
  if p_kind not in ('birth-year', 'account', 'other') then raise exception 'bad kind'; end if;
  if p_kind = 'birth-year' and (p_year is null or p_year < 1900 or p_year > extract(year from now())::int) then
    raise exception 'bad year';
  end if;
  perform pg_advisory_xact_lock(hashtext('toneturn_support:' || me::text));     -- the count and insert are atomic
  if (select count(*) from public.toneturn_support_requests r where r.user_id = me and r.created_at > now() - interval '1 day') >= 3 then
    raise exception 'too many requests today';
  end if;
  insert into public.toneturn_support_requests (user_id, kind, year, note)
  values (me, p_kind, case when p_kind = 'birth-year' then p_year end,
          case when public.toneturn_is_young(me) or
                    (select p.birth_year from public.toneturn_profiles p where p.id = me) is null
               then null else left(nullif(btrim(p_note), ''), 500) end);
end $$;

create or replace function public.toneturn_support_open()
returns table (id bigint, user_id uuid, name text, kind text, year int, note text, created_at timestamptz)
language plpgsql stable security definer set search_path = '' as $$
begin
  if not public.toneturn_is_admin() then raise exception 'admins only'; end if;
  return query
  select r.id, r.user_id, public.toneturn_public_name(r.user_id), r.kind, r.year, r.note, r.created_at
  from public.toneturn_support_requests r where r.status = 'open' order by r.created_at;
end $$;

create or replace function public.toneturn_support_done(p_id bigint)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if not public.toneturn_is_admin() then raise exception 'admins only'; end if;
  update public.toneturn_support_requests r set status = 'done' where r.id = p_id;
  if not found then raise exception 'not found'; end if;
end $$;

revoke execute on function public.toneturn_support_request(text, text, int) from public, anon;
revoke execute on function public.toneturn_support_open() from public, anon;
revoke execute on function public.toneturn_support_done(bigint) from public, anon;
grant execute on function public.toneturn_support_request(text, text, int) to authenticated;
grant execute on function public.toneturn_support_open() to authenticated;      -- gated inside
grant execute on function public.toneturn_support_done(bigint) to authenticated;  -- gated inside
```

- **The owner** sees open requests in the existing admin area (Settings → Plans & pricing, admins only, beside the report queue) through `toneturn_support_open()`, and closes one with `toneturn_support_done(p_id)`.
- **The admin control** (round 6 minor 5; chosen: an admin-screen action, because `toneturn_is_admin()` reads `auth.uid()` and so the RPC fails from the SQL console): on a `birth-year` row, a year field pre-filled from `year` and an **"Apply"** button that calls `toneturn_admin_set_birth_year(user_id, year)` and then `toneturn_support_done(id)`; "Close" alone calls only `toneturn_support_done`.
- **How the owner verifies** (round 6 minor 4): **the owner decides.** A claim alone is not enough, since a child could ask to be made adult. The owner may look at the account in the Supabase dashboard (its email and sign-up date) and the request's history, and may write to the player from their own mail; no ID document is asked for or uploaded. When unsure, the owner closes the request without applying.

**What this guarantees, stated plainly** (rounds 4–6): a player cannot raise their own age through the API (no column grant; `set_profile` only accepts an older-to-younger change; `class_join` only fills a null). Client-only surfaces follow the server value when signed in (§2.1). Correcting a mistyped young year needs the owner (a support request, then the admin RPC).

Fixture `social-profile-columns`: as `authenticated`, the `pushSettings` upsert succeeds; a direct `update … set birth_year = 1990` and `set photo_held = false` are refused (permission denied); `toneturn_set_profile(p_birth_year => 1990)` on a player born 2015 keeps 2015; **2015 → 2016 is accepted**; on a null year it stores 1990; `toneturn_admin_set_birth_year` refuses a non-admin and works for an admin.

## 3. Functions (final bodies)

### 3.1 `toneturn_friends()`: friends list and friend card

**Signature** (drop and create; the return type changes):

```sql
drop function if exists public.toneturn_friends();
create function public.toneturn_friends()
returns table (
  user_id uuid, name text, relation text, share text, since timestamptz,
  week_xp integer, total_xp integer, streak integer, best_melody integer, best_rhythm integer, duets integer,
  country text, avatar_icon text, avatar_color text, has_photo boolean, course_levels jsonb, pins jsonb,
  -- served as null for one release, removed in S3 (§6):
  lessons_done integer, last_active timestamptz, rating integer, rating_provisional boolean)
language sql stable security definer set search_path = '' as $$
  with me as (select auth.uid() as id),
  rel as (
    select (select id from me) as uid, 'me'::text as relation, null::timestamptz as since
    union all
    select case when f.requester = (select id from me) then f.addressee else f.requester end,
           case when f.status = 'accepted' then 'friend'
                when f.requester = (select id from me) then 'outgoing' else 'incoming' end,
           f.created_at
    from public.toneturn_friendships f
    where (select id from me) in (f.requester, f.addressee)
  ),
  v as (
    select r.uid, r.relation, r.since,
           p.country, p.avatar_icon, p.avatar_color, p.avatar_photo, p.course_levels, p.pins,
           case when r.relation in ('me', 'friend') then public.toneturn_share_level(r.uid) end as lvl
    from rel r left join public.toneturn_profiles p on p.id = r.uid
    where r.uid is not null
      and (r.relation = 'me' or not public.toneturn_blocked_either((select id from me), r.uid))
  ),
  g as (
    select v.*,
           v.relation = 'me' or (v.relation = 'friend' and v.lvl = 'activity') as act,
           v.relation = 'me' or (v.relation = 'friend' and v.lvl <> 'nothing') as lev
    from v
  )
  select
    g.uid,
    public.toneturn_public_name(g.uid),
    g.relation,
    g.lvl,
    case when g.relation = 'friend' then g.since end,
    case when g.act then public.toneturn_week_xp_own(g.uid) end,
    case when g.act then (select coalesce(sum(x.xp), 0)::int from public.toneturn_lesson_results x where x.user_id = g.uid) end,
    case when g.act then (select s.cur from public.toneturn_shown_streak(g.uid) s) end,
    case when g.act then (select b.best from public.toneturn_game_bests b where b.user_id = g.uid and b.kind = 'melody') end,
    case when g.act then (select b.best from public.toneturn_game_bests b where b.user_id = g.uid and b.kind = 'rhythm') end,
    case when g.act then (select count(*)::int from public.toneturn_duets d where g.uid in (d.a, d.b) and d.status = 'active') end,
    g.country, g.avatar_icon, g.avatar_color,
    coalesce(g.avatar_photo, false) and (
      g.relation = 'me'
      or (g.relation = 'friend' and public.toneturn_privacy(g.uid, 'photo') in ('friends', 'everyone'))
      or (g.relation in ('incoming', 'outgoing') and public.toneturn_privacy(g.uid, 'photo') = 'everyone')),
    case when g.lev then coalesce(g.course_levels, '{}'::jsonb) end,
    case when g.act then coalesce(g.pins, '[]'::jsonb)
         when g.lev then (select coalesce(jsonb_agg(e.value), '[]'::jsonb)
                          from jsonb_array_elements(coalesce(g.pins, '[]'::jsonb)) as e(value)
                          where not (e.value ->> 'b' ~ '^(P[0-9]{2}|S02|F[0-9]{2})(:|$)')) end,   -- effort pins: P, S02, every F (round 2 minor 3)
    null::int, null::timestamptz, null::int, null::boolean
  from g;
$$;
revoke execute on function public.toneturn_friends() from public, anon;
grant execute on function public.toneturn_friends() to authenticated;
```

**Columns.**

| Column | Served for | Meaning |
|---|---|---|
| `user_id`, `name`, `relation` | all rows | `name` from §2.4 |
| `share` | me, friend | the share level (§2.1), so the client can say "Shares levels only" |
| `since` | friend | `toneturn_friendships.created_at`, the request date (BADGES S01; there is no acceptance time) |
| `week_xp` | effort class | §2.2 |
| `total_xp`, `best_melody`, `best_rhythm` | effort class | as before |
| `streak` | effort class | TV §4.2's reported streak (`toneturn_shown_streak.cur`; its fallback is `toneturn_streak`) |
| `duets` | effort class | the number of the player's active duets (C3) |
| `country`, `avatar_icon`, `avatar_color`, `has_photo` | all rows | photo per privacy; `photo_held` already forces `avatar_photo` false (`toneturn_profile_guard`, 20261130120000:78) |
| `course_levels` | levels class | PM's v2 shape, as stored |
| `pins` | levels class (non-effort pins); effort class (all; the effort pins are P, S02 and every F first) | ≤ 3 `{b, t}` (§3.3) |
| `lessons_done`, `last_active`, `rating`, `rating_provisional` | — | null; removed in S3 (D1, D11, PM step 7) |

**Privacy:**
- incoming and outgoing requests get identity only;
- blocked pairs are excluded;
- no row carries another player's friends;
- the teacher does not use this function (TV `my_classes`).

**Absorbs:**
- PM §10.2 step 7 (rating null);
- TV §4.3 "XP-only list gains `unit-mastered` and `improv-vocab`" (moot: no lessons count is computed, and XP counts every row);
- TV's reported-streak reader and `log:` bullet;
- BADGES §2.3's `since`;
- D1 and D11.

### 3.2 `toneturn_league()`: the weekly league

**Signature:** unchanged, `toneturn_league() returns jsonb`.

**Body:** the **live** body, 20261230000000 (round 1 B1), with two changes:
- PM step 4: a new player is placed at `t := 1`, with no read of `p.rating`;
- the block rule added to the name expression. The live unknown-age rule (`p.birth_year is null`) stays.

The branch `select p.rating into r … t := case when r is null …` (20261121:38–39) becomes `t := 1;`. The declared `r int` goes. The member name expression becomes:

```sql
'name', case when x.user_id = me then public.toneturn_public_name(me)
             when public.toneturn_blocked_either(me, x.user_id)
               or p.birth_year is null
               or public.toneturn_is_young(x.user_id)
               or public.toneturn_privacy(x.user_id, 'onBoards') = 'anonymous' then 'Player'
             else public.toneturn_public_name(x.user_id) end
```

Everything else stays as in 20261230000000:
- the UTC Monday `wk`;
- promotion through `toneturn_league_move`;
- a returner keeps their tier, minus 1 from tier 5 up;
- cohorts of 30;
- `ends_at = (wk + 7)::timestamptz`.

The `left join public.toneturn_profiles p on p.id = x.user_id` stays: the name expression reads `p.birth_year`.

**Returns** `{week, ends_at, tier, cohort, best_tier, members: [{name, xp, me}]}`. `members[*].xp` is League XP (§2.3).

**Privacy:**
- member rows carry no id, so no contact is possible;
- a blocked member keeps their row (the ranking stays true), shown as "Player";
- young, unknown-age and anonymous members are "Player".

**Client:**
- The card header reads "League week · ends Sunday 23:59 UTC". It replaces the countdown in days at Compete.tsx:36.
- The per-course line follows §4.2.
- The move moment follows §4.4.
- **The friends board shows no value from this function** (C2; guard `social-friends-board-no-league-number`).

### 3.3 Pins and the profile card store

```sql
-- NOT internal (round 2 B1): it runs inside a CHECK on toneturn_profiles, which the client upserts as authenticated.
create or replace function public.toneturn_pins_ok(p jsonb)
returns boolean language sql immutable set search_path = '' as $$
  select coalesce(case when jsonb_typeof(p) = 'array' then
    jsonb_array_length(p) <= 3
    and not exists (
      select 1 from jsonb_array_elements(p) as e(value)
      where case when jsonb_typeof(e.value) <> 'object' then true
                 else coalesce(e.value ->> 'b', '') !~ '^([A-Z][0-9]{2}(:[a-z0-9-]{1,32})?|tech:g-[a-z0-9:-]{1,40})$'
                   or (e.value ? 't' and jsonb_typeof(e.value -> 't') <> 'null' and (e.value ->> 't') !~ '^[1-4]$')
                   or exists (select 1 from jsonb_object_keys(e.value) k where k not in ('b', 't')) end)
  else false end, false);
$$;
revoke execute on function public.toneturn_pins_ok(jsonb) from public, anon;
grant execute on function public.toneturn_pins_ok(jsonb) to authenticated;
alter table public.toneturn_profiles add column if not exists pins jsonb not null default '[]'::jsonb;
alter table public.toneturn_profiles drop constraint if exists toneturn_profiles_pins_shape;
alter table public.toneturn_profiles add constraint toneturn_profiles_pins_shape check (public.toneturn_pins_ok(pins));

create or replace function public.toneturn_set_pins(p_pins jsonb)
returns void language plpgsql security definer set search_path = '' as $$
declare me uuid := (select auth.uid());
begin
  if me is null then raise exception 'sign in first'; end if;
  if not public.toneturn_pins_ok(coalesce(p_pins, '[]'::jsonb)) then raise exception 'bad pins'; end if;
  update public.toneturn_profiles set pins = coalesce(p_pins, '[]'::jsonb) where id = me;
end $$;
```

- **`b`** is the badge's def id with its instance (`<def>[:<inst>]`, BADGES §1.1, for example `T01:keys`), or a K id (`tech:g-…`, BADGES §1.3 K).
- **`t`** is the tier (1–4), or null for a single badge.
- The server does not verify that a badge was earned. Badges are computed on the client (BADGES D16); a pin is the learner's own claim about their own shelf, shown to their friends.
- The client offers only earned badges (BADGES §5, amendment §9.3).
- A pin whose id the client does not know renders nothing.

### 3.4 The activity feed

**CHECK and payload validator** (an immutable function, so it can sit in a CHECK):

```sql
-- internal
create or replace function public.toneturn_activity_payload_ok(p_kind text, p jsonb)
returns boolean language sql immutable set search_path = '' as $$
  select coalesce(case when jsonb_typeof(p) = 'object' then case p_kind   -- NULL never passes (round 1 M1); keys read only on objects (round 2 minor 6)
    when 'level' then
      (select coalesce(array_agg(k order by k), '{}'::text[]) from jsonb_object_keys(p) k) = array['course', 'level']
      and p ->> 'course' in ('ear', 'voice', 'keys', 'guitar', 'bass', 'drums')
      and jsonb_typeof(p -> 'level') = 'number' and p ->> 'level' ~ '^[1-8]$'
      and not (p ->> 'course' = 'voice' and (p ->> 'level')::int > 7)
    when 'standard' then
      (select coalesce(array_agg(k order by k), '{}'::text[]) from jsonb_object_keys(p) k) = array['course', 'first', 'id']
      and p ->> 'course' in ('ear', 'voice', 'keys', 'guitar', 'bass', 'drums')
      and p ->> 'id' ~ '^[a-z0-9-]{1,40}$' and p ->> 'first' in ('0', '1')
    when 'badge' then
      (select coalesce(array_agg(k order by k), '{}'::text[]) from jsonb_object_keys(p) k) = array['id', 'tier']
      and ((p ->> 'id' ~ '^P0[1-5]$' and p ->> 'tier' in ('3', '4'))
           or (p ->> 'id' ~ '^tech:g-[a-z0-9:-]{1,40}$' and jsonb_typeof(p -> 'tier') = 'null'))
    when 'streak' then
      (select coalesce(array_agg(k order by k), '{}'::text[]) from jsonb_object_keys(p) k) = array['n']
      and p ->> 'n' in ('7', '14', '30', '50', '100', '200', '365')
    when 'quest' then
      (select coalesce(array_agg(k order by k), '{}'::text[]) from jsonb_object_keys(p) k) = array['week']
      and p ->> 'week' ~ '^\d{4}-\d{2}-\d{2}$'
    when 'phrase' then
      (select coalesce(array_agg(k order by k), '{}'::text[]) from jsonb_object_keys(p) k) = array['bpm', 'inst']
      and p ->> 'bpm' ~ '^[0-9]{2,3}$' and p ->> 'inst' ~ '^[a-z]{2,12}$'
    else false end else false end, false);
$$;

delete from public.toneturn_activity a where not public.toneturn_activity_payload_ok(a.kind, a.payload);  -- census first (§6)
alter table public.toneturn_activity drop constraint if exists toneturn_activity_kind_check;
alter table public.toneturn_activity add constraint toneturn_activity_kind_check
  check (kind in ('level', 'standard', 'badge', 'streak', 'quest', 'phrase'));
-- the live toneturn_activity_payload_check (length(payload::text) <= 1000) stays as it is (round 1 minor 1)
alter table public.toneturn_activity drop constraint if exists toneturn_activity_payload_shape;
alter table public.toneturn_activity add constraint toneturn_activity_payload_shape
  check (public.toneturn_activity_payload_ok(kind, payload));
```

**Kinds** (the posting rule and the read rule are one table):

| Kind | Class | Writer (client) | Payload | Text (en / he) |
|---|---|---|---|---|
| `level` | levels | `milestonePosts` (socialRound.ts:104–110, numeric after PM): a **course** level rise to Level 1–8 | `{course, level}` | "moved up to Level {n} in {course}" / "עלו לרמה {n} ב{course}" (PM §6.13) |
| `standard` | levels | `milestonePosts` (:111–114) | `{course, id, first}` | "learned a first standard: {title}" / "למדו סטנדרט ראשון: {title}"; otherwise "learned a standard" / "למדו סטנדרט" |
| `phrase` | levels | community.ts:126, **without `grade`** | `{bpm, inst}` | "closed a phrase of their own in all 12 keys (♩{bpm})" / "סגרו משפט משלהם בכל 12 הסולמות (♩{bpm})" (replaces "mastered a phrase", socialRound.ts:170) |
| `badge` | effort (P ids); **levels (K ids)** | BADGES §6.5: P01–P05 at tiers III–IV (effort); K summits (curated skill summits, levels class, as their pins in §3.1) | `{id, tier}` | "earned a badge: {name}" / "קיבלו תג: {name}" (BADGES §6.5) |
| `streak` | effort | `milestonePosts` | `{n}` | "{n} days in a row" / "{n} ימים ברצף" |
| `quest` | effort | Friends.tsx:323 | `{week}` | "completed a friend quest" / "השלימו משימה משותפת" |

- **Never posted:** area level-ups, firsts (BADGES F, private), Level 0, `rank`, `unit`, `best`, `duet`.
- **A row that fails to render** (an unknown badge id) renders nothing.

**`toneturn_post_activity(p_kind text, p_payload jsonb) returns bigint`**: signature unchanged. Final body:

```sql
create or replace function public.toneturn_post_activity(p_kind text, p_payload jsonb)
returns bigint language plpgsql security definer set search_path = '' as $$
declare
  me uuid := (select auth.uid());
  lvl text;
  v_id bigint;
begin
  if me is null then raise exception 'not signed in'; end if;
  if public.toneturn_is_young(me) then raise exception 'young player'; end if;
  if coalesce((select p.privacy ->> 'feed' from public.toneturn_profiles p where p.id = me), 'true') = 'false' then raise exception 'feed off'; end if;
  lvl := public.toneturn_share_level(me);
  if lvl = 'nothing' then raise exception 'sharing off'; end if;
  if (p_kind in ('streak', 'quest') or (p_kind = 'badge' and p_payload ->> 'id' ~ '^P')) and lvl <> 'activity' then
    raise exception 'sharing levels only';
  end if;
  if not public.toneturn_activity_payload_ok(p_kind, p_payload) then raise exception 'bad payload'; end if;
  select a.id into v_id from public.toneturn_activity a
  where a.user_id = me and a.kind = p_kind and a.payload = p_payload and a.created_at > now() - interval '14 days' limit 1;
  if v_id is not null then return v_id; end if;
  if (select count(*) from public.toneturn_activity where user_id = me and created_at > now() - interval '1 day') >= 20 then
    raise exception 'too many posts today';
  end if;
  insert into public.toneturn_activity (user_id, kind, payload) values (me, p_kind, p_payload) returning toneturn_activity.id into v_id;
  return v_id;
end $$;
```

**`toneturn_friends_activity()`**: the return type is unchanged (20261130120000:471: `id, user_id, nickname, country, avatar_icon, avatar_color, kind, payload, created_at, cheers, mine`). The body is the same, plus these changes:
- the `nickname` column = `toneturn_public_name(a.user_id)`;
- a new filter, the read-time share rule, with the poster's own rows outermost (round 1 minor 2): `a.user_id = auth.uid() or (public.toneturn_share_level(a.user_id) <> 'nothing' and (a.kind in ('level', 'standard', 'phrase') or (a.kind = 'badge' and a.payload ->> 'id' !~ '^P') or public.toneturn_share_level(a.user_id) = 'activity'))`.

So a poster who later lowers their sharing hides the matching rows at once.

**`toneturn_cheer(p_activity bigint)`**: the same body, plus one rule: the post must pass the same read-time share rule, so a hidden post cannot be cheered. A cheer is one tap with no text and no reaction glyph.

**Absorbs:**
- PM §10.2 step 6 (the `rank` and non-integer `level` deletes; S1's census expects 0 left after PM's migration);
- PM §6.13 Feed;
- BADGES §6.5;
- AUDIT-B R6.

### 3.5 `toneturn_practised_on(p_user uuid, p_day date, p_tz text) returns boolean`

The signature is unchanged. It is *internal*.

```sql
create or replace function public.toneturn_practised_on(p_user uuid, p_day date, p_tz text)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.toneturn_lesson_results r
                 where r.user_id = p_user and (r.completed_at at time zone p_tz)::date = p_day
                   and public.toneturn_result_kind(r.session_id, r.lesson_id) <> 'reward')
      or exists (select 1 from public.toneturn_daily_results x where x.user_id = p_user and x.day = p_day)
      or exists (select 1 from public.toneturn_progress_snapshots s,
                        jsonb_each(case when jsonb_typeof(s.data -> 'dev') = 'object' then s.data -> 'dev' else '{}'::jsonb end) d
                 where s.user_id = p_user and s.day = p_day and d.value ->> 'practised' = 'true')
      or exists (select 1 from public.toneturn_progress_snapshots s
                 where s.user_id = p_user and s.day = p_day and s.data ->> 'practised' = 'true');
$$;
```

- **Callers after v2:** `toneturn_nudge` (§3.7), `toneturn_gift_send` (20261205:116), `toneturn_due_reminders` (TV; latest 20261214:269), `toneturn_day_state` (§2.5).
- **`toneturn_duets_view` no longer calls it directly** (§3.6).
- **Absorbs** TV §4.3 "`streak`, `practised_on` … only the results branch changes", for this function. TV keeps `toneturn_streak`.
- The game rows count (kind `games`), as on the client (TV R4).
- **Dependency:** TV phase 0's `toneturn_result_kind` and the `dev` snapshot shape (TV §4.4).

### 3.6 Duets

**`toneturn_duets_view()`** (drop and create; one column is added):

```sql
drop function if exists public.toneturn_duets_view();
create function public.toneturn_duets_view()
returns table (friend uuid, name text, status text, invited_by_me boolean, expired boolean,
  streak integer, best integer, me_today boolean, them_today boolean, kept_today boolean)
```

The body is 20261205000000:280–335 with these changes:
- `name := public.toneturn_public_name(other)` (no `display_name`);
- `me_today` and `them_today` stay **practised today** (`toneturn_practised_on`). They drive the status line and the nudge;
- **once per partner, before the walk:** `their_today := (now() at time zone their_tz)::date`; `select s.run_from, s.alive_through, s.pending_through into my_rf, my_at, my_pt from public.toneturn_shown_streak(me) s` (the same for `other` into `th_rf`, `th_at`, `th_pt`);
- **`kept_today := tog_today or (me_today and them_today)`**: today counts only when both practised (or a together session finished today);
- **the walk** (§2.5's principle): `v_day := case when kept_today then today else today - 1 end`; loop while `v_day >= since and steps < 1000`:
  - `ms := toneturn_day_state(me, v_day, my_tz, today, my_rf, my_at, my_pt)`, `ts := toneturn_day_state(other, v_day, their_tz, their_today, th_rf, th_at, th_pt)`;
  - if a `toneturn_duet_days` row holds `v_day`: count it;
  - else if `ms = 'broken' or ts = 'broken'`: exit;
  - else if `ms = 'pending' or ts = 'pending'`: skip (no count);
  - else (both alive): count it;
  - `v_day := v_day - 1`.

  The same date label is used for both partners, as today. `p_today` is each partner's **own** local today, so a label day that has not ended for a partner behind the viewer's zone is pending, not broken (round 4 M2);
- `streak` = the count n; `best` = greatest(stored best, n) (the view never writes `best`); `since`, `expired` and the 1 000-step bound are unchanged.

**`toneturn_duet(p_friend, p_action)`**: unchanged (20261122:229). The `repaired` column of `toneturn_duets` stays unread (D13).

**Meaning (C6).** A duet day counts when both partners' own streaks are alive on it. A rest day in weekly mode, a freeze, a repair or a fermata keeps the duet; an open-week day that can still be skipped is pending and neither counts nor breaks; the duet breaks only at a day on which one partner's own streak broke. Label: "{n} days kept together" (§5.1); hidden at 0. **`kept_today`** = "both practised today": DuetsStrip shows "Kept today" / "נשמר היום" when it is true, and otherwise the existing practised lines (both / you / them / none), which read `me_today` / `them_today`. Milestone cards and a "Duets" badge family are retired (§8).

### 3.7 Nudges

```sql
alter table public.toneturn_nudges drop constraint if exists toneturn_nudges_message_check;
delete from public.toneturn_nudges where message not in ('practise', 'duet');   -- census first
alter table public.toneturn_nudges add constraint toneturn_nudges_message_check check (message in ('practise', 'duet'));
```

**`toneturn_nudge(p_friend uuid, p_message text) returns void`**: the signature is unchanged. The body is 20261122:256 with these changes:
- first, `if p_message not in ('practise', 'duet') then raise exception 'bad message'; end if;`;
- the "already practised" test keeps `toneturn_practised_on` (§3.5), on the friend's own local day.

The other rules stay:
- friends only;
- no block;
- `toneturn_privacy(p_friend, 'nudges') <> 'none'`;
- `duet` only with an active duet;
- one per sender, receiver and day (the primary key).

The push goes through the social budget (`toneturn_push_queue`, unchanged).

**Text, no emoji** (§5.2): "Practice time?" and "Our duet is waiting". `miss` is retired, and `beat` is replaced by the challenge link (v1 §8, as built).

### 3.8 Rooms, and Ear Bingo (C4)

**Names (D12).**

```sql
-- internal
create or replace function public.toneturn_room_name(p_user uuid, p_room uuid)
returns text language sql stable security definer set search_path = '' as $$
  select case
    when public.toneturn_is_young(p_user) or public.toneturn_privacy(p_user, 'onBoards') = 'anonymous'
         or public.toneturn_public_name(p_user) = 'Player'
         or (select p.birth_year from public.toneturn_profiles p where p.id = p_user) is null   -- unknown age, as the league
      then 'Player ' || (1 + (select count(*) from public.toneturn_room_players rp
                              where rp.room_id = p_room and rp.nickname ~ '^Player [0-9]+$'))::text
    else public.toneturn_public_name(p_user) end;
$$;
alter table public.toneturn_room_players drop constraint if exists toneturn_room_players_nickname_check;
alter table public.toneturn_room_players add constraint toneturn_room_players_nickname_check check (char_length(nickname) between 1 and 20);
```

- `toneturn_room_create_v2` (20261117:18) and `toneturn_room_join` (20261130120000:296): the signatures are unchanged (old clients still pass `p_nick`). Both store `public.toneturn_room_name(me, r.id)` and ignore `p_nick`. **On rejoin** (the existing-member branch of `room_join`, which today rewrites the nickname) the stored name is kept and nothing is written (round 1 minor 6).
- **The legacy `toneturn_room_create(text, int, bigint, text[], text)`** (20261111:102), which stores `toneturn_clean_nick(p_nick)`, is **dropped in S1** (round 1 M4): `drop function if exists public.toneturn_room_create(text, int, bigint, text[], text);`. The client fallback to it (src/cloud/rooms.ts:130–137, the `legacy` branch of `create`) is removed in the same release, with no replacement: a missing `create_v2` is an error.
- The old column check (`between 1 and 16`, 20261111:37) is widened, because nicknames run to 20 characters (20261122:22–23).

**`toneturn_room_state(p_room uuid) returns jsonb`**: the body is 20261117:41–75, except that `players[*].rating` and `rating_provisional` are `null` (PM step 7). Both keys are removed in S3.

**Ear Bingo in a room.** What exists and what is to be built (round 2 minor 9; checked on 4c889b61):

| Part | State |
|---|---|
| `src/engine/bingo.ts` (cards from (seed, player), calls, lines, `validateClaim`, `encodeClaim`) | **built** (pure; covered by tests/games3.test.ts; imported only by BingoHost and BingoCard) |
| `src/ui/BingoHost.tsx`, `src/ui/BingoCard.tsx` | **built, not wired**: nothing in src/ imports either |
| The room kinds, the claim table and `toneturn_bingo_claim`, the `room_state.claims` key | **to build** in S1 (below) |
| The Online room screen's **Bingo branch** (`src/ui/Online.tsx`: kind picker entries, BingoHost for the host, BingoCard for players, claims through `toneturn_bingo_claim`) | **to build** |
| The Class tab's "Start Ear Bingo" (opens a `host_screen` room) | **to build** |
| The row builder **`bingoResult(room, card, calls, startedAt)`** (new, pure, in `src/engine/bingo.ts`) and its **call site** in the Online room screen's Bingo branch, `store.recordCompletion(bingoResult(…))` when the card ends | **to build**. TV's writer registry (`tv-result-writers-listed`) lists the **call site** (the Online Bingo branch); `tv-kind-parity-sql` and `tv-duration-buckets-match` run over the builder `bingoResult` (round 3 minor 8) |

```sql
alter table public.toneturn_rooms drop constraint if exists toneturn_rooms_kind_check;
alter table public.toneturn_rooms add constraint toneturn_rooms_kind_check
  check (kind in ('mixed', 'degrees', 'chords', 'intervals', 'modes', 'wrong-notes', 'truefalse', 'echo', 'beat', 'vocal-hold',
                  'jazz',                                   -- live since 20261128 (Online.tsx:70 "Jazz harmony"; round 1 B3)
                  'bingo-chords', 'bingo-intervals', 'bingo-progressions'));
alter table public.toneturn_rooms drop constraint if exists toneturn_rooms_rounds_check;
alter table public.toneturn_rooms add constraint toneturn_rooms_rounds_check
  check ((kind not like 'bingo-%' and rounds between 3 and 20) or (kind like 'bingo-%' and rounds between 16 and 24));
```

- **Rounds** = the number of calls = `bingoPool(set).length`: chords 20, intervals 24, progressions 18 (measured on 77bf47f6). `p_keys` = `bingoCalls(set, seed)` (the call ids in order). One round is one call.
- **Calls:** the host advances them with the existing `toneturn_room_close(…, p_force => true)` and `toneturn_room_start_round` (20261111:177–211). `toneturn_room_answer` (20261117:76) keeps its signature and body, plus one first line: `if r.kind like 'bingo-%' then return; end if;` (after the room is read), so nothing for a Bingo room ever counts toward `answered` or closes a round.
- **Claims have their own path** (round 1 M7):

```sql
create table if not exists public.toneturn_bingo_claims (
  room_id uuid not null references public.toneturn_rooms (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  marks text not null check (marks ~ '^([0-9]|1[0-5])(,([0-9]|1[0-5])){3,15}$'),
  called int not null,                       -- calls made when the claim arrived (r.round + 1)
  created_at timestamptz not null default now(),
  primary key (room_id, user_id)             -- one claim per player per room
);
alter table public.toneturn_bingo_claims enable row level security;
revoke all on public.toneturn_bingo_claims from anon, authenticated;

create or replace function public.toneturn_bingo_claim(p_room uuid, p_marks text)
returns int language plpgsql security definer set search_path = '' as $$
declare
  me uuid := (select auth.uid());
  r public.toneturn_rooms;
begin
  if not public.toneturn_is_room_member(p_room) then raise exception 'not in this room'; end if;
  if exists (select 1 from public.toneturn_room_players p where p.room_id = p_room and p.user_id = me and p.spectator) then
    raise exception 'spectator';
  end if;
  select * into r from public.toneturn_rooms x where x.id = p_room;
  if r.kind not like 'bingo-%' or r.state = 'lobby' then raise exception 'no bingo here'; end if;
  if coalesce(p_marks, '') !~ '^([0-9]|1[0-5])(,([0-9]|1[0-5])){3,15}$' then raise exception 'bad claim'; end if;
  insert into public.toneturn_bingo_claims (room_id, user_id, marks, called)
  values (p_room, me, p_marks, r.round + 1)
  on conflict (room_id, user_id) do nothing;
  if not found then raise exception 'already claimed'; end if;
  return r.round + 1;
end $$;
```

  - A claim is accepted in any `playing` or `over` state (an open or just-closed call). `marks` holds every marked cell, untruncated (`encodeClaim` without its `bingo:` prefix; ≤ 16 cells, ≤ 38 characters).
  - `toneturn_room_state` gains, for `bingo-*` rooms only, `claims: [{user_id, marks, called, at}]` in claim order. The host's device validates each with `validateClaim(card, marks, calls.slice(0, called))`, the card derived from (seed, player id), and announces the first valid claim. The server stores no points.
- **Hosts (to build):** any room host, including a teacher from the Class tab with `host_screen = true` (the room's spectator host, 20261117). Class members join by the room code. A young player follows the room rules: quick messages are off, and the name comes from the room name rule above.
- **The result counts as Ear practice.** Each player's device writes, through `bingoResult` (to build), **one** result row when the card ends (a win, a loss, Over, or leaving after ≥ 1 call):
  - lesson `ear-bingo` (it passes `^((log|tech):)?[a-z0-9]+(-[a-z0-9]+)*$`);
  - session `bingo-<roomCode>-<ts>`;
  - `total` = the calls heard, ≤ 24;
  - `first_try` = the cells marked on a called item;
  - `xp` by the Ear lesson rule for that row, within the live check `xp_plausible` (`xp <= total * 20`; round 1 minor 8);
  - `durationMs` from the card's own clock, booked under ledger kind `lesson`.

  Its kind is **`ear`**: `ear-bingo` joins TV §4.2's explicit `ear` set. It is not `games`, because the lesson id does not start `game-` and the session id does not start `game:` (TV amendment §9.2). It therefore gives:
  - Ear minutes;
  - a practice day, a streak day, a teacher practice day and a session;
  - XP, league XP and the badge facts that read rows.

  It never ticks a Path step and never moves a level (PM M1: a game at most introduces). Winning gives nothing extra.

### 3.9 The class board (C5)

**Storage:**

```sql
alter table public.toneturn_class_members add column if not exists board_self_hidden boolean not null default false;

create or replace function public.toneturn_class_hide_me(p_class uuid, p_on boolean)
returns void language plpgsql security definer set search_path = '' as $$
begin
  update public.toneturn_class_members m set board_self_hidden = coalesce(p_on, false)
  where m.class_id = p_class and m.user_id = (select auth.uid());
  if not found then raise exception 'class not found'; end if;
end $$;
```

**`toneturn_class_board(p_class uuid) returns jsonb`**: the signature is unchanged, so old clients keep working. The rules (merged final body):

| Part | Rule | Source |
|---|---|---|
| Access | the teacher of the class, or a current member; otherwise `class not found` | 20261216:385 |
| Hidden | `hid = board_hidden or kind = 'studio'`; the board is off by default | 20261216 (owner Q8) |
| Week | the class's stored week for every caller, from **`toneturn_class_week(p_class)`** (below; round 2 minor 7): `ws` = the latest day ≤ today (in `coalesce(week_tz, 'UTC')`) whose weekday is `coalesce(week_start, 1)`; `we = ws + 6`; `ends_at` = the end of `we` in `week_tz` | TV §4.3 |
| Who has a row | members with gate-0 consent (`settings -> 'teacherSeesSeen' -> '0' ->> 'hash'` = `toneturn_teacher_gates.hash` for gate 0), and a non-null `toneturn_class_floor(p_class, u)` | TV §4.1, §4.3 |
| Range per student | the dates [`greatest(ws, floor)`, `we`], bucketed in the student's own zone (`pr.tz`) | TV §4.3 |
| Measures | `days` = `toneturn_week_measure(u, f, we, 'days', pr.tz)` (TV's practice days, from the frozen `toneturn_board_days` copy; ask §9.2), `clean` = `…, 'clean', …`, `minutes` = `…, 'minutes', …`. Reward, self and test rows never count; a row counts only if `created_at` ≤ the week end + 1 day | TV §4.2–4.3 |
| **Order** | `days desc, clean desc, minutes desc`, then the shown name. **Never by minutes alone** | C5; TEACHER-CLASS §6.5 |
| Self-hidden | `board_self_hidden`, **or the student is young** (TEACHER-CLASS §6.4: young students get only the shared goal, the list, milestones and set reactions). Self-hidden students never appear in another member's rows | C5 |
| **Member view** | `hid` → own row only. Self-hidden → own row only. Otherwise the rows at positions `my_pos − 2 … my_pos + 2` in the ordering of the not-hidden members plus me. **No position numbers, no "of N", no last-place mark** | C5; TEACHER-CLASS §6.5 |
| Teacher view | every row in the order, each with `self_hidden` | TV |
| Names | §2.4 (member and teacher views) | — |
| Goal | the latest goal with `week <= we` (round 1 M6; covers the old UTC-Monday keys and the new class-week keys). Progress = Σ over **every** consenting, floored member (self-hidden and young students included; it is an aggregate with no names) of `week_measure(u, f, we, g.metric, pr.tz)`. Null for members of a studio | TV §4.3; 20261216 |

**Returns:**
- `{hidden, teacher, kind, week, ends_at, goal: {metric, target, progress} | null, hidden_me, rows: [{name, minutes, clean, days, me, self_hidden?}]}`;
- `hidden_me` = the caller's own `board_self_hidden` (false for the teacher);
- `self_hidden` appears only in the teacher's rows.

**`toneturn_class_settings(p_class uuid, p_hidden boolean default null, p_metric text default null, p_target integer default null) returns void`** (owned here from S1; round 1 M6). The body is 20261216:432 with one change: the goal week `wk` is **the class week start**, `(select w.ws from public.toneturn_class_week(p_class) w)`, not the UTC Monday. So a goal set during a Sunday class week is keyed by that Sunday and shows at once. Hiding, the studio rule, `p_target = 0` (delete all goals) and the clamp 10..100 000 are unchanged.

```sql
-- internal. The one class-week formula, used by class_board and class_settings (round 2 minor 7).
create or replace function public.toneturn_class_week(p_class uuid)
returns table (ws date, we date, ends_at timestamptz) language sql stable security definer set search_path = '' as $$
  with c as (select coalesce(x.week_tz, 'UTC') as tz, coalesce(x.week_start, 1) as w from public.toneturn_classes x where x.id = p_class),
       t as (select (now() at time zone (select tz from c))::date as d)
  select s.ws, s.ws + 6, ((s.ws + 7)::timestamp at time zone (select tz from c))
  from (select (select d from t) - ((extract(dow from (select d from t))::int - (select w from c) + 7) % 7) as ws) s;
$$;
-- S1, once: re-key current-week goals stored under the UTC Monday to the class week start, so the switch week
-- keeps the newest goal (round 2 minor 7). A goal already keyed by ws wins.
update public.toneturn_class_goals g set week = w.ws
from public.toneturn_classes c, lateral public.toneturn_class_week(c.id) w
where g.class_id = c.id and g.week = date_trunc('week', now() at time zone 'utc')::date and g.week <> w.ws
  and not exists (select 1 from public.toneturn_class_goals g2 where g2.class_id = g.class_id and g2.week = w.ws);
```

**Absorbs:**
- TV §4.3's `class_board` row whole (week, floors, frozen days, the `created_at` rule, `ends_at`);
- SPEC-TEACHER-CLASS §6.1 row 9, §6.3 ("the student can always hide from the board") and §6.5;
- AUDIT-B R7.

### 3.10 `toneturn_quest_view() returns jsonb`

The body is 20261130120000:714. `mine` and `theirs` become `public.toneturn_week_measure(x, wk, wk + 6, q.metric, 'UTC')`, TV's 5-argument form (the absorbed TV row). The week stays the UTC Monday (D10). The keys are unchanged: `{friend, name, metric, target, status, invited_by_me, week, ends_at, mine, theirs}`. `name` is the public name. The card says "Ends Sunday 23:59 UTC".

### 3.11 Duel names (round 1 M5)

```sql
-- internal. The name a viewer sees for another player outside the friends list.
create or replace function public.toneturn_name_for(p_viewer uuid, p_user uuid)
returns text language sql stable security definer set search_path = '' as $$
  select case
    when p_user = p_viewer then public.toneturn_public_name(p_user)
    when public.toneturn_blocked_either(p_viewer, p_user) then 'Player'
    when public.toneturn_are_friends(p_viewer, p_user) then public.toneturn_public_name(p_user)
    when (select p.birth_year from public.toneturn_profiles p where p.id = p_user) is null
      or public.toneturn_is_young(p_user)
      or public.toneturn_privacy(p_user, 'onBoards') = 'anonymous' then 'Player'
    else public.toneturn_public_name(p_user) end;
$$;
```

- **`toneturn_duels_mine() returns jsonb`**: the body is 20261130120000:278–293, with `'other'` = `public.toneturn_name_for(auth.uid(), <the other player>)`; the profile join goes.
- **`toneturn_duel_notify()`** (trigger, 20261119:21): the body is the same, with `v_name := public.toneturn_name_for(<the receiver>, <the sender>)` in both branches (the push names the sender as the receiver may see them), replacing both `display_name` reads. The `'from'` key stays.

---

## 4. Client readers

### 4.1 Friends tab (Community → Friends)

- **Weekly board.**
  - It sorts by `week_xp` desc among rows where it is non-null, me included.
  - Friends with `share = 'levels'` are listed below with "Shares levels only", with no number and no zero.
  - Friends with `'nothing'` show their name and icon only.
  - The header is "This week", with the footnote "Each player's own week."
  - The `sortBy` 'rating' chip (Friends.tsx:68–69, :203–206), `RatingBadge` (:241) and the lessons book icon (:238–239) go.
  - Friends.tsx:228 and :232–236 render `week_xp ?? 0` and `streak ?? 0` today: each must **hide** on null, and on 0 (rounds 1–2, no-discouraging-zeros).
- **Course friends:** as PM §6.13 (sorted by `.l`, "Level in Piano"). It reads `course_levels`, which is null under `'nothing'`, so that friend is not listed.
- **Duets strip:** §3.6. The number reads "{n} days kept together" (hidden at 0). `kept_today` shows "Kept today". The status lines are Duets.tsx's existing text lines (both / you / them / none), with no flame glyphs.

### 4.2 League tab

- The card shows the tier, `members` (§3.2) and "League week · ends Sunday 23:59 UTC".
- **Per-course line (C7):** `CourseXpLine` (CourseLevels.tsx:39–42) keeps its client split by course from synced rows in the league bounds (`leagueWeekBounds(endsAt)`), with two rules: when Σ parts < my server `members[me].xp`, it adds "+{n} more" / "+{n} נוספות"; when Σ parts > the server number (rows not uploaded yet), it hides the split and shows the server number alone until the next sync (round 1 minor 4). So whatever is shown adds up to the league number. It is effort only, with no level words. Test `social-league-xp-parity`.
- The friends board never reads `toneturn_league`.

### 4.3 The friend card (C3; host named, AUDIT-B R11)

- **Host:** `CompareSheet` (Compare.tsx) becomes the friend card. It opens from a friend row, the course-friends list and the feed.
- **Shows:**
  - name, picture and flag;
  - `LevelMark` 48 with the course level (`course_levels[course].l`) and "{k} of {m} areas" (PM §6.13);
  - the friend's own area grid (`.a`, `AreaRec`), as PM §6.13 describes it;
  - **up to 3 pins** (`BadgeDisc` small, BADGES §5.7) and **the duet count** (hidden at 0 or null);
  - the effort line ("{week_xp} XP this week · {streak}-day streak") only when served, **each part hidden at 0** and the whole line hidden when both are 0 (round 2 minor 2);
  - Cheer and Challenge.
- **Removed:**
  - `FriendsBoard`'s per-area ranking across friends (Compare.tsx:317 and its `r.share` / `r.areas` reads);
  - `xp_30` / `xp_90` / `xp_365` (Compare.tsx:24–34; never served);
  - `overallRating`, `RankCrest` and `divisionFor` (PM §8.2).
- **No area ranking across friends.**

### 4.4 The league move (D7)

- LeagueMove (Compete.tsx:205–246) is deleted.
- A move **up** found when the league loads is queued into PM §6.11's shared host (`UnlockHost`, shared with BADGES §6.2). It obeys the host's rules: one card per session, and never during a take, a count-in or a coach run.
  - **If it leads:** kicker "League", title "Moved up to the {tier} league" / "עליתם לליגה: {tier}", one line "Ends Sunday 23:59 UTC", and Continue. No confetti, no mascot, no chord. Reduced motion is static.
  - **If a level-up or a badge leads:** one line "Also: {tier} league" / "וגם: ליגה {tier}".
- A move **down** is never a card. The league card shows "This week: {tier} league" / "השבוע: ליגה {tier}".
- `{tier}` is the league tier name, Root … 13 (`leagueTiers`; TV keeps these names).

### 4.5 Activity, Class, Duels, Online

- **Activity:** §3.4's texts. Copy at Community.tsx:163 follows PM §6.13. Cheers read "Cheer" and "{n} cheers".
- **Class tab:**
  - the board renders §3.9's window with no position numbers;
  - a "Hide me from the board" switch calls `toneturn_class_hide_me`;
  - with `hidden_me` it shows "Hidden from classmates. Your teacher still sees your practice.";
  - the ordering note reads "Ordered by practice days, then clean takes.";
  - the top-5 and top-8 slices (Community.tsx:517) go.
- **Duels and Online:** names from the server only (`toneturn_duels_mine`, `toneturn_room_name`). rooms.ts drops its `toneturn_room_create` fallback (§3.8). `RatingBadge` goes (PM §6.13). Quick messages are the 8 text phrases (`gl`, `nice`, `gg`, `rematch`, `wow`, `thanks`, `oops`, `close`; 20261130120000), with no emoji or reaction glyphs.
- **Bingo (to build, §3.8):** the Online room screen gains a Bingo branch: the picker entries "Ear Bingo · chords / intervals / progressions", BingoHost for the host and BingoCard for players (both built, not yet imported), claims through `toneturn_bingo_claim` (not `room_answer`), and the row writer `bingoResult`. The Class tab gains "Start Ear Bingo".

---

## 5. Copy (en / he; no emoji, mature, gender-neutral Hebrew)

### 5.1 Boards and cards

| Key | en | he |
|---|---|---|
| Friends board header | This week | השבוע |
| Friends board note | Each player's own week. | כל אחד לפי השבוע שלו. |
| Levels-only friend | Shares levels only | משתפים רק רמות |
| League header | League week · ends Sunday 23:59 UTC | שבוע הליגה · מסתיים ביום ראשון ב־23:59 UTC |
| League number | League XP | נקודות ליגה |
| Per-course remainder | +{n} more | +{n} נוספות |
| League move title | Moved up to the {tier} league | עליתם לליגה: {tier} |
| League also-line | Also: {tier} league | וגם: ליגה {tier} |
| League down line | This week: {tier} league | השבוע: ליגה {tier} |
| Duet count (n ≥ 2; hidden at 0) | {n} days kept together | {n} ימים שמרתם יחד |
| Duet count (n = 1) | 1 day kept together | יום אחד שמרתם יחד |
| Duet hint | A day counts when both your streaks are alive, rest days included. | יום נספר כששני הרצפים שלכם חיים, כולל ימי מנוחה. |
| Quest end | Ends Sunday 23:59 UTC | מסתיים ביום ראשון ב־23:59 UTC |
| Board hide switch | Hide me from the board | להסתיר אותי מהלוח |
| Board hidden note | Hidden from classmates. Your teacher still sees your practice. | מוסתרים מחברי הכיתה. המורה עדיין רואה את האימון שלכם. |
| Board order note | Ordered by practice days, then clean takes. | לפי ימי אימון, ואחר כך ביצועים נקיים. |
| Share setting | Share with friends: Levels and activity · Levels only · Nothing | שיתוף עם חברים: רמות ופעילות · רק רמות · כלום |
| Share hint | Your teacher always sees your XP, streak, league and levels. | המורה תמיד רואה את הנקודות, הרצף, הליגה והרמות שלכם. |
| Cheer button | Cheer | מחיאת כפיים |
| Cheer count (n ≥ 2; hidden at 0) | {n} cheers | {n} מחיאות כפיים |
| Cheer count (n = 1) | 1 cheer | מחיאת כפיים אחת |
| Duet kept today | Kept today | נשמר היום |
| Birth year refused | To change your birth year, contact support. | כדי לשנות את שנת הלידה, פנו לתמיכה. |
| Contact support | Contact support | פנייה לתמיכה |
| Share, no birth year | Add your birth year to share activity. | הוסיפו שנת לידה כדי לשתף פעילות. |

### 5.2 Nudges

| Code | Button / Today row (en) | he |
|---|---|---|
| `practise` | Practice time? · "{name}: Practice time?" | זמן להתאמן? · "{name}: זמן להתאמן?" |
| `duet` | Our duet is waiting · "{name}: Our duet is waiting" | הרצף הזוגי שלנו מחכה · "{name}: הרצף הזוגי שלנו מחכה" |
| credit | {name} practised after your reminder | {name} התאמנו אחרי התזכורת שלכם |

The row and button use the `Icon` set (a bell), never an emoji glyph. The push copy stays socialPush.ts's ("{who} nudged you" / "תזכורת להתאמן מ־{who}"), which has no emoji.

### 5.3 Server push copy

- supabase/functions/_shared/classPush.ts:110 `topic: { he: 'רמה בנושא', en: 'Topic level' }` → `{ he: 'שלב בנושא', en: 'Topic stage' }` (D6; matches PM §6.14). Redeploy `toneturn-streak-reminder` (it imports _shared) through .claude/tools/edge-fn.py.
- A scan of supabase/functions/** on 77bf47f6 finds no emoji; the guard keeps it so (§7).

---

## 6. Migrations

Every step runs first as a dry run (`begin; … rollback;`), with a census before and after (memory owner-blanket-ok).

**Versions only grow** (round 1 B2). The live database has no `supabase_migrations.schema_migrations` table, so file order is the only replay order. Every planned migration therefore sorts **after the highest live version, `20261230000000`**, in this spec's order. Taken versions: `20261220000000` (`toneturn_lesson_id_prefixes`), `20261221000000` (`toneturn_league_names`), `20261230000000` (`toneturn_league_unknown_age`), all live. A planned version that another migration takes first moves up, keeping the order, and this table changes with it (guard `social-migration-versions-grow`).

**Unplanned lane** (rounds 2–3 minor 10, 9). Any migration not in this table, a hotfix or **another spec's unplanned migration** (TV phases after 0, DA, LEVEL-TEST, TEACHER-CLASS 1b, and so on), takes **the highest version present in supabase/migrations plus one second** (today `20261230000001`; after S0 ships, `20270101000001`), never a wall-clock stamp from `supabase migration new`. **Files added in one commit take distinct, increasing seconds.** While any planned version is unshipped, an unplanned version stays below the next unshipped planned version (planned versions sit on whole days, `…000000`, so 86 399 fit between two). **Once every planned version is present, that upper bound lapses** and only "greater than everything present" remains. The guard enforces all of it.

| Order | Version and name | Owner | Contents | Depends on |
|---|---|---|---|---|
| — | `20261221000000_toneturn_league_names.sql` | live | league, daily-board and game-board names (§2.4) | — |
| — | `20261230000000_toneturn_league_unknown_age.sql` | live | the league treats an unknown birth year as young. S1 replaces the league body with §3.2 (built on this one) | — |
| 1 | `20261231000000_toneturn_progress_model.sql` | PM | PM §10.2 steps 1–6. **Renamed** from PM's colliding `20261220000000_toneturn_progress_model.sql`. **Step 7 leaves PM:** `toneturn_friends` and `toneturn_room_state` → S1; `toneturn_my_classes` → TV phase 0 (which already nulls rating). Its step 4 league change may land here first; if so it **must start from the live 20261230 body** (nickname, unknown age, `p` join), changing only the new-player branch, so no privacy regression opens between the two deploys (round 2 minor 5). S1's final body includes it | live |
| 2 | `20270101000000_toneturn_social_v2_helpers.sql` | SOCIAL (**S0**) | `share_stats` and `pins` columns; the backfill `update toneturn_profiles set share_stats = settings ->> 'shareStats' where share_stats is null and settings ->> 'shareStats' in ('levels', 'activity', 'nothing')` (round 2 minor 4; the young cap applies on read); the column privileges of §2.6; `toneturn_admin_set_birth_year`; the support-request table and its three functions (§2.6); `toneturn_share_level`, `toneturn_my_share`, `toneturn_set_share`, `toneturn_pins_ok`, `toneturn_set_pins`, `toneturn_own_week_start`, `toneturn_week_xp_own`. No dependencies, so TV phase 0 can call `toneturn_week_xp_own` | 1 |
| 3 | `20270102000000_toneturn_teacher_view_0.sql` | TV | TV phase 0, **minus** the objects owned here: it does not touch `toneturn_friends`, `toneturn_practised_on`, `toneturn_class_board`, `toneturn_class_settings` or `toneturn_quest_view`, and **does not drop** the 3-argument `toneturn_week_measure` (S1 drops it after moving its last callers). It creates `toneturn_shown_streak` (with `pending_through`) and the `'days'` metric (§9.2) | 2 |
| 4 | `20270103000000_toneturn_social_v2.sql` | SOCIAL (**S1**) | §2.5 (`toneturn_streak_cover`, `toneturn_report_streak_cover`, `toneturn_day_state`; the fresh-start server delete gains `toneturn_streak_cover`), §3.1 friends, §3.2 league, §3.4 feed (census → delete → CHECKs → functions), §3.5 practised_on, §3.6 duets, §3.7 nudges, §3.8 rooms (names, the legacy `room_create` drop, CHECKs, Bingo claims), §3.9 board, class settings and hide-me, §3.10 quest, §3.11 duel names; then `drop function public.toneturn_week_measure(uuid, date, text)` | 3 |
| 5 | `20270104000000_toneturn_badges.sql` | BADGES | `toneturn_badge_facts`, `toneturn_dedication_done`, the league trigger and backfills. **Without** its `toneturn_friends` block (BADGES §2.3; `since` is in S1) | 4 (for S01's `since`; the rest is independent) |
| 6 | `20270105000000_toneturn_social_v2_narrow.sql` | SOCIAL (**S3**) | drop and create `toneturn_friends` without `lessons_done`, `last_active`, `rating`, `rating_provisional`; `toneturn_room_state` without the rating keys. After the client stops reading them (§4) | 4, client release |
| 7 | `20270106000000_toneturn_progress_model_phase7.sql` | PM | PM §10.2 step 8 (drop the rating columns and `toneturn_report_rating`). After S1 and S3, no live function reads `p.rating`: the live 20261230 league body is replaced by S1 | 6 |

**S1 dry-run checks:**
- the census of `toneturn_activity` by kind, and the rows where `toneturn_activity_payload_ok` is not true (expected 0 after PM's migration; listed if not);
- `toneturn_nudges` rows with `miss` / `beat`;
- `select kind, count(*) from toneturn_rooms group by kind` against the new kind list, and rows violating the new rounds check (round 1 B3);
- `select proname from pg_proc where prosrc ~ 'p\.rating|pr\.rating'` and `~ 'display_name'` over every `toneturn_%` function, against the allow-lists in §7;
- each §7 server fixture inside the transaction;
- `pg_get_functiondef` of every §1 function equals S1's text (`social-live-defs-match`).

---

## 7. Guard tests

Files: `tests/socialContract.test.ts` (client and static) and `tests/sql/socialContract.sql` (dry-run fixtures, run by the migration harness).

| Fixture | Asserts |
|---|---|
| `social-share-default-age` | `toneturn_share_level`: adult with no setting → `activity`; young → `levels`; unknown birth year → `levels`; explicit values win; the client's `defaultShare` agrees |
| `social-share-server-enforced` | a friend at `levels`: `week_xp`, `total_xp`, `streak`, bests and `duets` are null, while `course_levels` and the non-effort pins are served. At `nothing`: `course_levels` and `pins` are null too. Requests get identity only. The me row gets everything |
| `social-teacher-ignores-share` | `my_classes` serves `week_xp`, `streak`, league and the levels under `levels` and `nothing` (TV's `tv-profile-line-share-stats`, re-run here) |
| `social-week-xp-parity` | one fixture student (Sunday week, UTC+2; a second on Monday weeks, UTC−5; a third inside a stub week): the `toneturn_friends` me row, the friend's view of that row, `my_classes.week_xp` and the client `weekXp` are equal, **for uploaded rows and one zone** (the synced `tz`; §2.2 states where they differ) |
| `social-own-week-sql-parity` | `toneturn_own_week_start` = the client `weekStartOn` over TV's `tv-week-start-stub-week` cases and the no-log case |
| `social-league-xp-parity` | `members[me].xp` = `toneturn_week_xp(me, wk)`; `CourseXpLine`'s parts plus the remainder = `members[me].xp`, with history on one device and rows from a second; with a local row not yet uploaded (Σ parts > server), the split hides and the server number shows alone |
| `social-friends-board-no-league-number` | static: no Friends-tab module imports or calls the league reader; render: the board's numbers equal `week_xp` |
| `social-league-names` | nickname; anonymous → Player; young → Player; **unknown birth year → Player** (round 1 B1); blocked → Player (the row is kept); the viewer sees their own nickname |
| `social-no-display-name` | over **every live `toneturn_%` function** (`pg_get_functiondef`), no read of `display_name`, except: `toneturn_student_name`, `toneturn_digest`, `toneturn_my_classes` (teacher-side readers, TV's; `toneturn_class_vocal` is **not** allowed, since TV phase 0 moves it to `toneturn_student_name`, round 2 minor 1), and the writers or own-row readers `toneturn_set_profile`, `toneturn_reset_nickname`, `toneturn_my_profile` (round 1 M5) |
| `social-duel-names` | `toneturn_duels_mine.other` and the `duel_new` / `duel_done` push `from`: a friend's nickname; a non-friend who is young, of unknown age or anonymous → Player; never `display_name` |
| `social-room-names` | `p_nick` is ignored in `create_v2` and `join`; anonymous, young, unknown-age or no nickname → "Player n"; a rejoin keeps the stored name; a 20-character nickname fits; `toneturn_room_create(text, int, bigint, text[], text)` no longer exists, and rooms.ts has no call to it |
| `social-room-kinds-offered` | every room kind offered in Online.tsx (including `jazz`) and the three `bingo-*` kinds pass `toneturn_rooms_kind_check` (round 1 B3) |
| `social-room-no-rating` | `room_state.players[*].rating` is null; after S3 the key is absent |
| `social-feed-check` | valid and invalid payloads per kind: `rank` rejected; `level` with `area`, level 0, 9 or "mf", or voice 8 rejected; `phrase` with `grade` rejected; a badge P01 tier 2 rejected; `unit`, `best` and `duet` rejected; **for every kind, a `{}` payload, a `null` payload and an array payload (`[]`, `[1]`) return false (never NULL, never an error) and are refused by both the CHECK and the post** (rounds 1–2 M1, minor 6); a 1 001-character payload is still refused by the kept size check |
| `social-feed-share-post` | at `levels`: `level`, `standard`, `phrase` and a K `badge` post; a P `badge`, `streak` and `quest` raise. At `nothing`: every post raises. A young player's `toneturn_set_share('activity')` returns and stores `'levels'`, and a stored `'activity'` reads as `'levels'` |
| `social-feed-share-read` | a poster lowers to `levels`: their effort rows disappear for friends and stay for themselves; at `nothing`, every row disappears; a hidden row cannot be cheered |
| `social-feed-young` | a young player cannot post, read or cheer |
| `social-practised-on-kinds` | false for a reward-only or freeze-only day; true for a self-only (`log-*`) day and a test-only day (owner 2026-12-01), a game day, a `piece-*` `log:piece` day, a `dev.practised` day, a legacy `practised` day and a daily-challenge day |
| `social-day-state` | **end to end through `toneturn_shown_streak`** (snapshot rows with `dev[id].streak` entries, not hand-fed inputs; round 2 M1): `freeze` and `repair` (`toneturn_streak_days`), `rest` and `fermata` (`toneturn_streak_cover`) → alive; `run_from ≤ d ≤ alive_through` → alive; `alive_through < d ≤ pending_through`, d ≤ today → pending, also when today > `aliveThrough + 1` (A-SOC-TV-1); a day before `run_from` with no practice or row → broken; a future day → never pending; `cur = 0` → no report dates, so only durable data counts; ties between devices resolve by `cur`, then `at`, then device id; `toneturn_streak` gives the same value before and after a `rest` row is added (round 1 M2); a malformed date (`2026-13-45`) in a `report_streak_cover` batch is skipped and the rest stored |
| `social-duet-weekly-rest` | the walk follows §2.5's principle (alive counts, pending skips, broken stops; `best` counts alive days only); the name is the nickname; a `together` day counts. Every case states the freezes held at the report, from **states `streakState` can produce**: `MAX_FREEZES` = 2; a free freeze is added at each week start when fewer are held (streak.ts:7, :117–120); a freeze is spent only on a missed day that is not rest (:133–148). **So a weekly or daily report day always holds ≥ 1 freeze unless this week already spent one on a day that is not rest.** Weeks start on Monday; reports are fresh unless stated (rounds 2–5): |
| — **Monday/Tuesday/Thursday** | 3×, 1 freeze held; practised Monday and Tuesday, report Tuesday: `runFrom` ≤ Monday, eventual `aliveThrough` = Wednesday (the held freeze), `pendingThrough` = Saturday. Viewed Thursday before practice: Wednesday alive, the count does not dip. They practise Thursday, the target is met, `rest` rows arrive for Wednesday, Friday, Saturday and Sunday |
| — **Monday and Thursday** | 3×, 1 freeze held (the Monday refill, unspent: Tuesday and Wednesday were in-reach rest); practised Monday and Thursday, report Thursday: `runFrom` = Monday, eventual `aliveThrough` = **Tuesday** (Tuesday takes the freeze, Wednesday breaks), `pendingThrough` = Saturday. Viewed Friday: Tuesday alive, **Wednesday pending**; the count rises by Tuesday only and does not break (round 5 M3) |
| — **weekend partner** | (round 5 M1) 3×, 2 freezes held; practises Friday, Saturday and Sunday. Report Friday: slack 0, `pendingThrough` = Friday, eventual `aliveThrough` = Tuesday. Viewed **Saturday** before practice: Friday alive, Thursday and Wednesday pending, Tuesday and Monday alive: the count does not drop. Report Saturday: `pendingThrough` = Saturday; viewed **Sunday** before practice: the same. After Sunday's practice the target is met, `rest` rows arrive for Monday to Thursday, and they count |
| — **new-week gap** | 3×, target met last Friday, 2 freezes held after this Monday's refill; silent Monday to Wednesday, practises Thursday (report Thursday: done 1, need 2, first Friday, slack 1, `pendingThrough` = Friday): eventual `aliveThrough` = **Tuesday** (Monday and Tuesday take the freezes, Wednesday breaks). Viewed Friday: Monday and Tuesday alive, **Wednesday pending**, the count holds (round 5 M3) |
| — **silent after meeting the target** | 3×, met Friday with ≥ 1 freeze held, so 2 after next Monday's refill; report Friday, then silent: eventual `aliveThrough` = **next Tuesday** (Saturday and Sunday rest, Monday and Tuesday freezes, Wednesday breaks in the r + 28 evaluation); `pendingThrough` = next Thursday; validity through next Friday. Viewed Monday: holds. Viewed Wednesday: Monday and Tuesday count. Viewed Thursday and Friday: Wednesday (and Thursday) pending, holds. Viewed Saturday: no entry qualifies, Friday has no row, so broken and the count is 0 (round 5 M3) |
| — **stale partner** | 6×, 1 freeze held at a Monday report; practised Monday and went silent (done 1, need 5, first Tuesday, slack 1, `pendingThrough` = Tuesday; eventual `aliveThrough` = Tuesday, validity through Wednesday). **Viewed Wednesday:** Wednesday is the partner's today (pending), Tuesday alive, as TV's `tv-pending-through-slack`. **Viewed Thursday:** no entry qualifies, Wednesday has no row, so the walk stops at Wednesday and `best` counts no Tuesday (rounds 5–6) |
| — **daily freeze** | daily, 1 freeze held; report Saturday: eventual `aliveThrough` = **Monday** (Sunday takes the held freeze, Monday the new week's free freeze). Silent Sunday and Monday, viewed Tuesday: Sunday and Monday alive, the count holds |
| — **daily mode** | no `pendingThrough` is ever reported; `kept_today` is false until both practised, freeze or not |
| — **week fails** | 3×, 1 freeze held; practised Monday and Tuesday, report Tuesday (eventual `aliveThrough` = Wednesday, validity through Sunday), then silent: viewed the next Monday, no entry qualifies, Sunday has no row, and the walk stops at **Sunday** |
| `social-duet-break-restart` | (round 5 M3) daily, 0 freezes held before Monday, so 1 after the refill: practised Monday, missed Tuesday (the refill freeze covers it) and Wednesday (broken), practised Thursday (report Thursday: `runFrom` = Thursday). Viewed Friday: Wednesday is broken, the count is 1 and the walk stops at Wednesday. Weekly variant: 6×, 1 freeze held after the refill, skips Monday and Tuesday (the week cannot be met: Monday takes the freeze, Tuesday breaks), practises Wednesday to Sunday (`runFrom` = Wednesday): the walk stops at Tuesday |
| `social-duet-cross-zone` | (round 5 M3; tests round 4 M2) **Israel–US, daily.** The partner (America/Los_Angeles) **practised Monday (so the run is alive on Tuesday) and held 0 freezes before Monday's refill**: they missed Tuesday (the refill freeze covered it, leaving 0) and practised Wednesday, so the Wednesday report has eventual `aliveThrough` = Wednesday. The viewer is in Asia/Jerusalem at **Friday 08:00**; the partner is at **Thursday 22:00** and has not practised Thursday. The walk starts at the label Thursday; for the partner Thursday is above `aliveThrough`, no `pendingThrough` exists (daily), so it is pending **only by `p_day >= p_today`**, and the walk continues to Wednesday (alive): the count holds. When the partner practises Thursday it counts. **Reverse:** the viewer in Los Angeles at Thursday 22:00, the partner in Jerusalem at Friday 08:00, both practised their own today: `kept_today` is true, the walk starts at the label Thursday, which is the partner's yesterday (practised), and counts |
| `social-nudge-messages` | `practise` and `duet` are accepted; `miss` and `beat` are rejected; `duet` without an active duet is rejected; one per day |
| `social-board-order` | a student with 4 days and 30 minutes ranks above one with 2 days and 120 minutes; equal days → more clean ranks first |
| `social-board-window` | a member sees ±2 positions and no position numbers; at the bottom, 2 above plus themself; the teacher sees every row |
| `social-board-hide-me` | a hidden student is absent from others' rows, sees their own row, is counted in the goal, and is marked `self_hidden` for the teacher |
| `social-board-young` | a young member never appears in another member's rows |
| `social-board-studio` | a studio member sees their own row only and no goal |
| `social-quest-week-utc` | both sides use the UTC week; `ends_at` = the next Monday 00:00 UTC |
| `social-bingo-room` | the `bingo-*` kinds with rounds 16–24 are accepted; rounds 25 are rejected; `toneturn_bingo_claim` stores a 16-mark claim untruncated, rejects cell 16, rejects a second claim by the same player, accepts a claim after the call closed, never changes `answered` or closes a round; `room_answer` on a Bingo room is a no-op; `room_state.claims` lists claims in order |
| `social-bingo-result-ear` | `resultKind('bingo-ABCD-1', 'ear-bingo') = 'ear'` on client and SQL; the row gives minutes, a practice day and XP, and ticks no Path step |
| `social-pins` | ≤ 3; the shape is enforced by the CHECK; a non-array or non-object pin returns false, never an error; effort pins (P, S02, every F including F20 / F21) hidden under `levels` |
| `social-profile-columns` | see §2.6: the client upsert passes; direct writes of `birth_year` and `photo_held` are refused; `set_profile` keeps an older-age `birth_year` (round 3 minor 11) |
| `social-share-reader` | `toneturn_my_share()` returns the effective share, the stored birth year, `young` and `capped` (`capped` true for a null year); `toneturn_set_share('activity')` for a young player returns `'levels'` and stores `'levels'`, with no error; **on a fresh account with no profile row, `toneturn_set_share('nothing')` creates the row, returns and stores `'nothing'`** (round 4 M3); a client whose local `birthYear` is adult but whose server year is young shows no external share sheet (round 4 minor 4); **a server null with a local 2015 keeps 2015 locally, pushes it, and the share sheet stays hidden; a pull never writes null; after an admin correction from 2016 to 1990, a client holding 2016 shows 1990 after its next start, and the server still holds 1990** (round 5 M2) |
| `social-child-fresh-device` | (round 5 M2) a child (server `birth_year` 2015) signs in on a fresh device whose settings hold no year: before the first pull the client is `capped` (missing year); after the pull `settings.birthYear` = 2015, every client young-mode cap stays on, and no profile push sends a year (not dirty) |
| `social-support-request` | a request stores kind, year and note; a `birth-year` request without a valid year is refused; a young player's note is dropped but the year kept; the fourth request in a day is refused, **also when four calls run in parallel** (advisory lock); `anon` cannot execute any of the three functions; only an admin reads or closes requests; the admin "Apply" sets the year (column and `settings.birthYear`) and closes the request; the entry is hidden signed out; no email address appears in the client or the payload (rounds 5–6) |
| `social-capped-sites` | static (round 6 minor 1): no file in `src/ui/` calls `isYoung` or `ageOf`; every `effectivePrivacy` and `shareGate` call passes `{ capped }`; render: with a null year, the Compete share sheet (:152), the App share sheet (:5337), room quick messages and community browsing are hidden |
| `social-capped-fallback` | signed in, before the first `my_share` read and after a failed read, `capped` is the stored last server value, else `true`; a dirty older year refused by `set_profile` clears `birthYearDirty` and shows the "contact support" line; the mirror runs after `mergeCloudSettings` (a stale blob year never survives a pull when the column is non-null) (round 6 minors 2–3) |
| `social-cover-retry-and-wipe` | a failed `report_streak_cover` call is re-sent at the next sync until acknowledged; a `restPending` day is never sent; the fresh-start procedure clears `toneturn_streak_cover` exactly when it clears `toneturn_streak_days`, and keeps both under `keepStreak` (rounds 3–4) |
| `social-profile-upsert-after-s0` | dry run after S0, **as `authenticated`** (`set local role authenticated` with the JWT claim of a fixture user): **the exact statement PostgREST runs for `pushSettings`, copied from `extensions.pg_stat_statements`** (`INSERT INTO "public"."toneturn_profiles"("id", "settings") SELECT … ON CONFLICT("id") DO UPDATE SET "id" = EXCLUDED."id", "settings" = EXCLUDED."settings" …`), or the same call driven through supabase-js, succeeds on a new row **and on an existing row**; a direct update writing bad `pins` is refused by the CHECK (rounds 2–4 B1). `pushSettings` surfaces its `error` so a grant regression is not silent |
| `social-friend-card` | render: course level, pins and duet count; no per-area ranking across friends; no `xp_30` reads |
| `social-league-move-host` | static: no `LeagueMove` export and no `mini-confetti` or `Toni` in Compete.tsx; render: a move up shows through `UnlockHost`, one card per session; a move down shows no card |
| `social-lessons-count-gone` | static: no client reader of `lessons_done` in the Friends or Compare modules; server: null, then absent after S3 |
| `social-no-emoji` | `/[\p{Extended_Pictographic}\u{FE0F}]/u` with an explicit allow-list (U+2669–U+266F music signs, U+2713 check, U+2190–U+21FF arrows) (round 1 minor 10) over the strings of Friends, Compare, Community, Duets, Compete, Online, CourseLevels, BingoCard, BingoHost, engine/bingo.ts, the Settings share control (SettingsScreen.tsx), socialRound, cloud/community, cloud/social, `supabase/functions/**` and this spec's §5 keys in every locale (round 2 minor 11) |
| `social-push-copy` | `classPush.ts` `KIND.topic` = Topic stage / שלב בנושא; the G2 word scan covers `supabase/functions/**` (PM §9 ask) |
| `social-since-badge` | S01 reads `since` from `toneturn_friends`; the S1 body serves it only for friends |
| `social-migration-versions-grow` | `tests/migrationVersions.test.ts`: every file in supabase/migrations has a unique 14-digit version; in git order of addition (`git log --diff-filter=A`, grouped by commit), each commit's files are greater than every earlier commit's; this spec's §6 planned versions are strictly increasing and all greater than the highest version present when the spec was written (`20261230000000`) (round 1 B2); **unplanned lane** (rounds 2–3): files are compared **commit by commit** (every file of a commit exceeds every file of earlier commits; files within one commit have distinct versions); a file not in the §6 plan must be smaller than the next unshipped planned version while one exists; once every planned version is present, only the commit-order rule applies |
| `social-board-goal-sunday-week` | a class with `week_start = 0`: a goal set on Wednesday is keyed by that week's Sunday and shows on the board the same day; an old goal keyed by a UTC Monday still shows (round 1 M6); in the switch week, S1's re-key moves the UTC-Monday goal to `ws` and a goal set after S1 replaces it; `class_board` and `class_settings` both read `toneturn_class_week` (round 2 minor 7) |
| `social-live-defs-match` | each §1 function's live definition equals the latest SOCIAL migration's text. **A migration later than S1 that redefines a §1 function must carry a `-- SPEC-SOCIAL v2.x §` header naming the section and version**, or the test fails |

---

## 8. Retirement list (v1)

| v1 | Line / item | Replacement |
|---|---|---|
| §1.1 | the dice glyph for more suggestions | a "More" button |
| §2 | the four emoji reactions in quick messages | the 8 text phrases (§4.5) |
| §2 | "Show me on leaderboards and leagues" (it was not honoured by the league) | honoured: §2.4, §3.2 |
| §2 | "Show when I'm online" | already dropped in v1 §8; stays dropped |
| §3 | the flame-glyph status for today | Duets.tsx's text lines (§4.1) |
| §3 | "A day counts when both practised"; freeze covers the duet through `practised_on` (it never did: `practised_on` has no freeze branch, 20261116:60) | C6, `toneturn_day_state` (§2.5) |
| §3 | repair with 400 gems | retired (D13) |
| §3 | milestone celebrations for both; the "Duets" badge family | retired; not in BADGES' 70 |
| §3 | the evening duet line ending in a flame glyph | not built; any duet line in a push has no emoji |
| §4 | the emoji messages; "Bet you can't beat my score" | `practise` and `duet` text (§5.2); the challenge link |
| §4 | the emoji-only Today row; "✓ it worked"; the "Good Friend" badge family | §5.2's row and credit line; the family is not in BADGES' 70 |
| §4b | "reaches a new rank in an area" | course level only (§3.4) |
| §4b | the glyph-prefixed "Tell my friends" and "Share" buttons | automatic posts (§3.4); BADGES §5.8's share card |
| §4b | "Gold III in Rhythm & time", the share texts with emoji, "the rank crest" on the image card | BADGES §5.8 (disc, name, fact, no metal, no emoji) |
| §4b | the clapping-emoji reactions | one "Cheer" tap (§3.4) |
| §4b | the "Band Leader" family | not in BADGES' 70; retired |
| §8 | softer nudge texts with emoji | §5.2 |
| §8 | "new rank" milestone posts | §3.4 |
| §8 | the quest "150 XP together" | measured minutes or clean takes (TV §4.3; §3.10) |
| §8 | the profile card's "area ranks"; "compare skill maps with a friend" across friends | C3 card (§4.3): course level, pins, duet count, the friend's own areas; no ranking across friends |
| §8 | "Nickname everywhere" (rooms took a free-text nickname; friends and duets fell back to `display_name`) | §2.4, §3.8 |
| §8 | "a weekly class board the teacher can hide" (ranked by minutes, top rows) | §3.9 |
| §9 | "a new course level (pp … ff), a new rank tier, the big badges only (area / special / season, or gold and up)" | §3.4's table |
| §9 | "Minutes are the server's estimate (answered items / 3)" | TV's measured minutes (`week_measure` 5-argument form) |
| §9 | "members see this week's board (… minutes, clean answers, practice days)" ordered by minutes | §3.9 |
| §9 | "Not filtered: a blocked player can still appear as a name in the weekly league cohort" | shown as "Player" (§3.2) |
| §9 | "One tap 'Bravo'" | "Cheer" (§5.1) |
| §9 | the class board "nickname or 'Player'" (members) | kept, plus "hide me" and the window (§3.9) |

---

## 9. Amendment blocks (apply in those specs; not edited here)

### 9.1 To SPEC-PROGRESS-MODEL

#### 9.1a New in v2.2 and v2.3, against PM v12 (420ffe70) → v13

| Id | PM section | Amendment |
|---|---|---|
| **A-SOC-PM-1** | §10.2 step 4 | If PM's migration (`20261231000000`) applies the league change before SOCIAL S1, it **starts from the live 20261230 body** (nickname via `toneturn_public_name`, unknown birth year and young as "Player", the `p` join kept) and changes only the new-player branch to `t := 1` (round 2 minor 5) |
| **A-SOC-PM-2** | §10.2 step 6b | The `level` clause is written into **the same constraint name, `toneturn_activity_kind_check`**, which SOCIAL S1 drops and recreates with the final kind list and `toneturn_activity_payload_shape`. No separately named activity constraint, so no stale CHECK admitting level 0 survives S1 (round 2 minor 5) |

| **A-SOC-PM-3** (v2.3) | §10.2 step 2b (`toneturn_set_profile`) | `birth_year` is accepted only when the stored year is null or the new year is **later** (younger): `birth_year = case when birth_year is null or p_birth_year > birth_year then coalesce(p_birth_year, birth_year) else birth_year end`. Together with SOCIAL §2.6's column privileges, a player cannot raise their own age through the API; the owner corrects a mistyped young year with `toneturn_admin_set_birth_year` (rounds 3–4) |

#### 9.1b From v2.1, against PM v11 → v12 (applied in v12; kept for the record)

| PM section | Amendment |
|---|---|
| §4 "League" bullets and "Where effort shows" | Placement at tier 1 now lives in SOCIAL v2 §3.2. "On the friend card the effort line shows only when served": the server enforces it (SOCIAL §2.1); `canSeeActivity` is no longer the gate. The default is `'activity'` for 13+ and `'levels'` for young players or an unknown birth year (owner C1); this replaces "Under the default `'levels'` it is hidden". The XpLine's "this week" is Week XP (SOCIAL §2.2) |
| §6.11 Host | Add the league move: a move up joins the shared host as a card or an "Also: {tier} league" line; a move down is never a card (SOCIAL §4.4) |
| §6.13 (whole table) | Points to SOCIAL v2. Changes: **Effort line** → "only when the server sends it"; **Sort** → Week XP, levels-only friends listed below without a number; **Friend card** host = `CompareSheet` (SOCIAL §4.3), plus 3 pins and the duet count, no per-area ranking across friends; **Feed** → SOCIAL §3.4 (course level rises only: `{course, level}`, no `area`; the phrase text "closed a phrase of their own in all 12 keys") |
| §8.2 UI | Add: LeagueMove (Compete.tsx:205–246) deleted; Friends.tsx:238–239 lessons icon deleted; `FriendsBoard` per-area ranking deleted (Compare.tsx:317) |
| §8.5 Server | The rows for `toneturn_league()`, rating in `toneturn_friends` / `toneturn_room_state`, and the activity deletes point to SOCIAL v2 §3.1, §3.2, §3.4, §3.8 |
| §8.8 ShareCards | ShareCards.tsx:21 "Moved up / עלו שלב" → "Items moved up / פריטים התקדמו" (AUDIT-B G10, R13) |
| §8.10 | socialRound.ts:170 "mastered a phrase" → SOCIAL §3.4's phrase text |
| §9.1 G1-j | Scope "migrations dated ≥ 20261231" and add `supabase/functions/**` to the G2 / G7 scans (AUDIT-B R9). The `display_name` scan is SOCIAL's `social-no-display-name` (every live function, with its allow-list) |
| §9.3 render set | Add FriendsScreen (all five tabs), the League card and the league move card, ActivityFeed (with fixture payloads, including old pp–ff and `rank` rows, which render nothing), DuelsSection, DuetsStrip, ClassBoardCard, ChallengeSheet, ShareCards (AUDIT-B R10) |
| §10.2 | **Rename (round 1 B2):** the migration is **`20261231000000_toneturn_progress_model.sql`** (20261220000000, 20261221000000 and 20261230000000 are taken and live; every new version must sort after the highest live one). **Step 7 is removed**: its three functions belong to SOCIAL S1 (`toneturn_friends`, `toneturn_room_state`) and TV phase 0 (`toneturn_my_classes`). Step 4's league change lands in SOCIAL S1's final body; PM's migration may still apply it first (see A-SOC-PM-1 and A-SOC-PM-2). Step 8 is **`20270106000000_toneturn_progress_model_phase7.sql`**, after SOCIAL S3 (`20270105000000`) |
| §10.3 Readers | Rows Friends, Leagues, Feed and Privacy point to SOCIAL v2 §3.1, §3.2, §3.4 and §2.1 |
| §12 matrix | The §9.3 additions enter the matrix; U7 reads "the friend effort line only when the server sends it" |

### 9.2 To SPEC-TEACHER-VIEW

#### 9.2a New in v2.5, against TV v32.3 (6c57558e) → v33

| Id | TV section | Amendment |
|---|---|---|
| **A-SOC-TV-2 (revised again)** | §4.2 "Reported streak", the `pendingThrough` definition | When `need` > 0: **`pendingThrough` = first + slack − 1 whenever slack ≥ 0**; absent only when slack < 0 (the week can no longer be met). At slack = 0 it is `first − 1`. Need = 0, the cap at r + 13 and daily mode are unchanged (round 5 M1) |
| **A-SOC-TV-6 (horizon)** | §4.2 "Reported streak", `aliveThrough` | The eventual evaluation is at **r + 28**, not r + 21: coverage reaches at most r + 15 (the met week's end, plus `MAX_FREEZES` = 2 and `MAX_FERMATAS` = 7 single days), and the week holding r + 28 starts at ≥ r + 22, so in-reach rest never returns inside the covered span (round 5 minor 4) |
| **A-SOC-TV-7 (bound)** | §4.2 bounds row "Reported streak" | **`row day − 1 ≤ pendingThrough ≤ row day + 13`** (was `row day ≤ …`), so slack = 0 on an unpractised report day survives the clamp (round 5 M1) |
| **A-SOC-TV-8 (source)** | §4.2 "Covered days by reason" | The `rest` days of a met week (past and remaining) come from the **r + 28 evaluation's** rest output; the report-day call never holds the remaining days. **No day before `runFrom`** is ever reported as `rest` (round 5 minor 1) |
| — | fixtures `tv-reported-streak-eventual`, `tv-pending-through-slack` | Restated from reachable freeze states, as SOCIAL §7 (round 5 M3) |

#### 9.2a‴ New in v2.4, against TV v32.2 → v32.3 (applied in v32.3; A-SOC-TV-6's horizon revised above)

| Id | TV section | Amendment |
|---|---|---|
| **A-SOC-TV-6 (revised)** | §4.2 "Reported streak" (TV v32.2 :1100), §4.3 `toneturn_shown_streak` | **`runFrom`** comes from `streakState(days, purchases, r)` at the report day: the first day of the current run, where an in-reach rest day of the open week does **not** end the run (the first practised day after the last day that call counts as a break; a repaired break does not count). **`aliveThrough` is eventual:** the last day d ≥ `runFrom` such that every day in [`runFrom`, d] is practised, or covered in `streakState(days, purchases, r + 21)` with no further practice, so an open-week day is covered only when its week is already met, or by a freeze or fermata the device would spend (the weekly free freeze included). This replaces "every day ≤ d is practised or covered … with no further practice" and "the day after the last uncovered day, from the same `streakState` call". The bound `runFrom ≤ aliveThrough` then always holds (`runFrom` is a practised day). Fixtures: SOCIAL's "Monday and Thursday", "new-week gap" and "silent after meeting the target" (§7), mirrored as `tv-reported-streak-eventual` (round 4 M1) |
| **A-SOC-TV-8** | §4.2 "Covered days by reason" | The covered-day output tags the in-reach rest days of the open week **`restPending`**, apart from the `rest` days of met weeks (and stub weeks with need 0). Only `rest` days are reported to `toneturn_report_streak_cover`; `restPending` days never are (round 4 minor 1) |
| **A-SOC-TV-9** | §4.2 / §4.3 / §8 mentions of `toneturn_alive_on` (TV v32.2 :1099, :1100, :1513, :1787) | Rename to **`toneturn_day_state`**, called by `toneturn_duets_view` (SOCIAL §2.5, §3.6) (round 4 minor 5) |

#### 9.2a″ New in v2.3, against TV v32.1 → v32.2 (applied in v32.2; A-SOC-TV-6 revised by the block above)

| Id | TV section | Amendment |
|---|---|---|
| **A-SOC-TV-1 (revised)** | §4.2 "Reported streak", §4.3 `toneturn_shown_streak` | Validity unchanged (today ≤ `greatest(aliveThrough, pendingThrough) + 1`). **Choice is deterministic** (round 3 minor 3): among qualifying entries, the highest `cur`, then the latest `at`, then the greater device id; **every returned date comes from that one entry**. The return type becomes `(cur int, alive_through date, pending_through date, run_from date)`; all dates are null when no entry qualifies or `cur` = 0 |
| **A-SOC-TV-2 (revised)** | §4.2 "Reported streak", the `pendingThrough` definition | As v2.2 when `need` > 0. **When `need` = 0** (target met), `pendingThrough` = we + (L_next − n_next): the next week's opening slack, with t_next = `targetOn(we + 1)`, L_next = 7 or the stub's length, n_next = t_next or `stubSessions(t_next, L_next)`; absent when that slack < 1; **capped at the report day + 13**; never set in daily mode (round 3 M2; SOCIAL §2.5) |
| **A-SOC-TV-4 (revised)** | §4.2.2 / the writer registry | The registry lists the **call site** `store.recordCompletion(bingoResult(…))` in the Online room screen's Bingo branch (to build); `bingoResult` (pure, `src/engine/bingo.ts`) is the row builder that `tv-kind-parity-sql` and `tv-duration-buckets-match` run over (round 3 minor 8) |
| **A-SOC-TV-6** (*revised in v2.4*) | §4.2 "Reported streak", §4.3 `toneturn_shown_streak` | `dev[id].streak` gains **`runFrom`**: the first day of the current run (the day after the last uncovered day), from the same `streakState` call; null when `cur` = 0. The device re-pushes when `(cur, aliveThrough, pendingThrough, runFrom)` changes. `toneturn_shown_streak` returns it as `run_from`. SOCIAL §2.5 treats a day before `run_from` that is neither practised nor covered as broken (round 3 M1) |
| **A-SOC-TV-7** | §4.4 the `dev` unit row and `tv-projection-whitelist`; §4.2 bounds row "Reported streak" | The unit shape becomes **`streak {cur, best, aliveThrough, pendingThrough?, runFrom?, at}`**; the whitelist fixture asserts both new keys survive the merge and the projection (round 3 minor 1). **Bounds** (clamped on merge and in the bounds row): `0 ≤ cur ≤ best ≤ 3 650`; `aliveThrough ≤ row day + 21`; **`row day ≤ pendingThrough ≤ row day + 13`**; **`runFrom ≤ aliveThrough` and `runFrom ≤ row day`**; an out-of-bounds value is dropped (round 3 minor 2) |

#### 9.2a′ New in v2.2, against TV v32 → v32.1 (applied in v32.1; rows revised by 9.2a are marked)

| Id | TV section | Amendment |
|---|---|---|
| **A-SOC-TV-1** (*revised in 9.2a*) | §4.2 "Reported streak" (TV:1063), §4.2 bounds row "Reported streak" (TV:1358), §4.3 `toneturn_shown_streak` row (TV:1464) | **Entry validity:** a device's latest entry qualifies while the student's today ≤ **`greatest(aliveThrough, pendingThrough) + 1`** (was `aliveThrough + 1`). **Re-push:** the device re-pushes `dev[me].streak` whenever **`(cur, aliveThrough, pendingThrough)`** changes. `toneturn_shown_streak` applies the same validity and returns `pending_through` from the chosen entry. Fixture `tv-reported-streak-expires` gains the mid-week case (3×, practised Monday and Tuesday, read on Thursday: the entry still qualifies) (round 2 M1) |
| **A-SOC-TV-2** (*revised in 9.2a*) | §4.2 "Reported streak" (`pendingThrough` definition) | **`pendingThrough` = the last day that can still be skipped** (SOCIAL §2.5): at report day r in week [ws, we] with target t, `done` = practised days in [ws, r], `need` = max(0, t − done), `first` = r if r is unpractised else r + 1, `slack` = (days in [first, we]) − need; `pendingThrough` = first + slack − 1 clamped to we, **absent when slack < 1 and always absent in daily mode (t = 7)**. It replaces v32's "the last day of the current week while that week can still meet its target" (round 2 M2) |
| **A-SOC-TV-3** | §4.2 "Covered days by reason" (TV:1062) | The client reports **`rest` as soon as the week's target is met**, for every missed day of that week, past and remaining (up to the week end), instead of only after the week closes. `fermata` is unchanged. `toneturn_report_streak_cover` accepts `rest` days up to `current_date + 7` (round 2 M3) |
| **A-SOC-TV-4** (*revised in 9.2a*) | §4.2.2 / the writer registry, and `tv-result-writers-listed` | The Ear Bingo row writer is **`bingoResult(room, card, calls, startedAt)`** in `src/engine/bingo.ts`, called from the Online room screen's Bingo branch (both to build, SOCIAL §3.8); it replaces "BingoCard's parent" (round 2 minor 9) |
| **A-SOC-TV-5** | §4.3 `toneturn_class_vocal` row | Unchanged in substance; noted because SOCIAL's `social-no-display-name` no longer allow-lists `toneturn_class_vocal`, so phase 0's move to `toneturn_student_name` is now guarded (round 2 minor 1) |

#### 9.2b From v2.1, against TV v31.1 → v32 (applied in v32; kept for the record; rows superseded by 9.2a are marked)

| TV section | Amendment |
|---|---|
| §4.1 "Social-spec follow-up (b)" and §9 | Closed by SOCIAL v2: `last_active` is not served to friends (D11); the Ear rating is not served to anyone; the lessons count is dropped from `toneturn_friends` (D1) |
| §4.1 rows `board` section | The phrase gains "unless you hide yourself; young students never appear to classmates". The served keys gain `hidden_me` (structure) and the teacher-only row key `self_hidden` (`tv-disclosure-exact` updated) |
| §4.2 kind table, `ear` set | Add the lesson **`ear-bingo`** (Ear Bingo, SOCIAL §3.8). `tv-kind-parity-sql` enumerates it; `tv-result-writers-listed` adds the Bingo writer (*superseded by A-SOC-TV-4*) |
| §4.2 step 5, "Server (TV-owned)" line (the `lessons_done` exclusion) | Withdrawn (SOCIAL D1) |
| §4.2 week start | `weekStart` and `weekStartLog[*].weekStart` are integers 0..6 (0 = Sunday), as `toneturn_classes.week_start`; SOCIAL's `toneturn_own_week_start` is the SQL twin of `weekStartOn` (`social-own-week-sql-parity`) |
| §4.2 streak | (*the `rest` timing is superseded by A-SOC-TV-3*) `streakState` exposes its covered days by reason (`rest`, `freeze`, `fermata`, `repair`); the client reports closed-week `rest` days and claimed `fermata` days through SOCIAL's new `toneturn_report_streak_cover` (SOCIAL §2.5); `freeze` and `repair` keep going through `toneturn_report_streak_days` |
| §4.3 server streak (round 1 M2) | No change to TV: `toneturn_streak_days` keeps `kind in ('freeze', 'repair')` and `toneturn_streak` keeps reading it alone, so `toneturn_due_reminders` and `tv-server-streak-matches-client` are unaffected. SOCIAL's `rest` and `fermata` rows live in the separate `toneturn_streak_cover`, read only by `toneturn_day_state` |
| §4.2 reported streak, `pendingThrough` (round 1 M3) | (*superseded by A-SOC-TV-1 and A-SOC-TV-2*) `dev[id].streak` gains **`pendingThrough`**: the last day of the current week while that week can still meet its target (remaining days ≥ remaining sessions), else absent. It merges and expires with the rest of the entry |
| §4.2 reported streak | The reader is one internal function, **`toneturn_shown_streak(p_user uuid) returns table (cur int, alive_through date, pending_through date)`** (the fallback returns `toneturn_streak` and null dates). It is created in phase 0; `toneturn_friends`, `toneturn_day_state` (through `toneturn_duets_view`), `my_classes`, `teacher_student` and the digest call it |
| §4.3 `lesson_id` CHECK row, "Readers" bullets for `friends`, `streak, practised_on` (the practised_on half) | Point to SOCIAL v2 §3.1 and §3.5. TV keeps `toneturn_streak` |
| §4.3 `toneturn_my_classes` row | `week_xp` = `public.toneturn_week_xp_own(student)`: **the student's own week in the student's zone** (owner C2), replacing "the calendar week from Monday, in the viewer's zone". `social-week-xp-parity` covers it |
| §4.3 `toneturn_week_measure` row | Phase 0 creates the 5-argument form with an added metric **`'days'`** (§4.2's practice days, from the frozen `toneturn_board_days` copy, with the `created_at` ≤ week end + 1 day rule). **Phase 0 does not drop the 3-argument form**; SOCIAL S1 drops it after replacing `class_board` and `quest_view` |
| §4.3 rows `toneturn_class_board`, `toneturn_quest_view`, `toneturn_friends`, "Reported streak readers" (friends part) | Moved to SOCIAL v2 §3.9, §3.10, §3.1. Phase 0 does not redefine them |
| §4.3 migration | **Rename (round 1 B2):** `…_teacher_view_0` is **`20270102000000_toneturn_teacher_view_0.sql`**, after SOCIAL S0 (`20270101000000`) and before S1 (`20270103000000`) |
| §4.3 `toneturn_class_settings` row | Moved to SOCIAL v2.1 §3.9 (goals keyed by the class week start). Phase 0 does not redefine it |
| §8 rows "XP-only list … `toneturn_friends`" and "Server streak" | `toneturn_friends` leaves the list (it computes no lessons count). The `practised_on` half and its readers point to SOCIAL v2 §3.5; `duets_view` reads `toneturn_day_state` |

### 9.3 To SPEC-BADGES

#### 9.3a New in v2.2, against BADGES v13.3 → v13.4 (applied in v13.4)

| Id | BADGES section | Amendment |
|---|---|---|
| **A-SOC-B-1** | §5.9 Pin to profile | **Pinned firsts are effort class**: every F id (F20 "Three Days Running" and F21 included) shows on the friend card only to friends at `'activity'`, like P and S02. Firsts stay private unless the learner pins one (round 2 minor 3; coordinator) |

#### 9.3b From v2.1, against BADGES v13.2 → v13.3 (applied in v13.3; kept for the record)

| BADGES section | Amendment |
|---|---|
| §2.3 migration, the `toneturn_friends()` block (:804–834) | Deleted. `since` is served by SOCIAL v2 §3.1 (friends only). `FriendRow.since` stays BADGES' client change. **Rename (round 1 B2):** the migration is **`20270104000000_toneturn_badges.sql`**, after SOCIAL S1 (`20270103000000`) |
| §0 changelog rows m6 (:232) and the TV cross-spec row (:225, "`toneturn_friends.lessons_done` excludes `test`") | Superseded: the lessons count is dropped (SOCIAL D1) |
| §6.5 The feed and privacy | Points to SOCIAL v2.1 §3.4: the badge payload is `{id, tier}` (P01–P05 at tier 3 or 4; K ids with a null tier). **P posts are effort class** (posted and shown only under `'activity'`); **K summits are levels class** (shown unless `'nothing'`), the same class as K pins (round 1 minor 3). The server enforces it at post and read time |
| §5 Shelf | Add **Pin to profile**: up to 3 earned badges, written by `toneturn_set_pins` (SOCIAL §3.3), shown on the friend card; effort pins (P, S02, and every F first including F20 / F21; firsts stay private by default and are shown only when the learner pins them, round 2 minor 3) show only to friends at `'activity'` |
| S01 (:645) | `since` comes from SOCIAL v2 §3.1; the rule is unchanged |
| §0 R4 (:201) "Badge days = … (`toneturn_practised_on`)" | Historical (superseded by R2 :222); `toneturn_practised_on` remains a server function owned by SOCIAL v2 §3.5, and BADGES reads none of it |

### 9.4 Pointers for other specs

- **SPEC-TEACHER-CLASS.he §6.1 row 9 and Q8:** "built per SPEC-SOCIAL v2 §3.9".
- **SPEC-DAILY-ALLOCATION §11.2:** the `weekStart` encoding is 0..6 (§9.2).
- **SPEC-CLASS-NOTIFICATIONS:** the push string follows §5.3.

---

## 10. Carried over from v1 (unchanged rules, restated without emoji)

### 10.1 Profile and safety

- **Nickname:**
  - 3–20 characters, `^[A-Za-z][A-Za-z0-9_]{2,19}$`, unique case-insensitively (20261122:21–23);
  - one change per 30 days;
  - an offensive-word filter on suggestions and typed names;
  - suggestions are a musical word, a noun and 2–3 digits, with a "More" button.
- **Flag:** suggested from the device time zone and language, or "No flag"; SVG flags are bundled.
- **Picture:** instrument icons on 8 colours, or a 256 × 256 WebP photo crop (bucket `avatars`, `<uid>.webp`, read through signed URLs per the photo setting). Young players get icons only.
- **Age gate:** the birth year is asked once (the welcome flow, the first social action, or a class join, which requires it). Under 13 → young-player mode:
  - no photo;
  - friend requests by code only;
  - challenges and quick messages from friends only, and no quick messages at all in games;
  - no feed;
  - no external share sheet;
  - in the league and in rooms, "Player".
- **Privacy presets:** Open / Friends only (default) / Private, with the Advanced rows: photo, on boards, friend requests, challenges, nudges, quick messages, quiet hours, each notification type (`toneturn_privacy`, 20261122:33–56, with the young caps).
- **Block and report:** one sheet from every other-player surface. Block ends the friendship and any duet, and stops duels, room joins, friend requests and nudges. The automatic actions (3 reporters → nickname reset, 2 → photo held, 2 on a message → hidden) and the admin queue stay as built (20261130120000 §1).

### 10.2 Push budget

At most one merged social push a day per player, after a 30-minute gathering window. Never in quiet hours (default 22:00–08:00 local). Never for cheers alone. The practice reminder is separate (20261130120000 §2; socialPush.ts).

### 10.3 Challenge links and quests

- **Challenge links:** an 8-character opaque code, 14 days, 50 opens. The opener receives a friend request. Not for young players (20261130120000 §5).
- **Friend quest:** one per player per UTC week; 60 measured minutes or 150 clean takes together; it posts `quest` (effort class) when done (§3.4, §3.10).
- **Class goal:** set by the teacher; it carries over week to week; an aggregate (§3.9).

### 10.4 Not doing

One-way follow, free chat or comments, raw-audio sharing, global all-time boards, anything pay-to-win, private messages between students.
