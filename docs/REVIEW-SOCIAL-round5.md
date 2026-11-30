# SPEC-SOCIAL v2.4: review round 5

Doc status: review: round 5 of SPEC-SOCIAL v2.4 (2026-11-30)

**Verdict: NOT CLEAN.** 0 blockers, 3 major, 5 minor.

- **M1 (new, behaviour):** when every remaining day of the week is needed (slack = 0), `pendingThrough` is absent. The eventual `aliveThrough` then leaves the week's earlier in-reach gap days **broken**, although the partner's streak is alive and can still be met. Example: a 3× "weekend" partner who practises Friday to Sunday has the duet drop every Saturday, and it recovers only after Sunday's practice.
- **M2 (new, privacy):** the birth-year mirror makes the server's `null` overwrite a year the device holds. On the client, `isYoung(null)` is false, so a child's young mode drops on the client-only surfaces, and the routine profile push then erases the year. The same push also undoes an admin correction.
- **M3 (fixtures, can't be built):** the round-4 minor 2 freeze fix states impossible preconditions in six duet fixtures. `streakState` refills a freeze every Monday, and nothing in those weeks can spend it. Their expected values contradict streak.ts and TV's own `tv-pending-through-slack`, and `social-duet-cross-zone` never reaches the branch it is meant to test.

**Checked against:**
- `docs/SPEC-SOCIAL.md` v2.4 (623c4284).
- TV v32.3 (6c57558e). It applies A-SOC-TV-6 (revised), -8 and -9 at §4.2 :1110–1111, :79 and :1805.
- PM, BADGES, DA and ZOOMOUT C1–C7 (C3 and C6 wording).
- `src/engine/streak.ts`, including the `weekCovers` / `streakState` refill at :115–120 and the rest / fermata / freeze order at :133–148.
- `src/engine/privacy.ts` (:59–82).
- `src/ui/App.tsx`: the pull effect at :727–750 and the profile push at :1182–1222 (1200 ms debounce).
- `src/cloud/cloud.ts:165`.
- 20261205 `duets_view`.
- The live DB, read-only:
  - NOT NULL columns and defaults of `toneturn_profiles`, and its triggers (BEFORE UPDATE only);
  - the bodies of `toneturn_my_profile`, `toneturn_is_young` and `toneturn_is_admin`;
  - the number of admins (1);
  - **every PostgREST write to `toneturn_profiles` in `extensions.pg_stat_statements`**.

---

## Round-4 findings: status

| R4 | Status | Note |
|---|---|---|
| B1 upsert grant | **Fixed** | Live, every client write is the one shape `INSERT ("id","settings") … ON CONFLICT("id") DO UPDATE SET "id" = EXCLUDED."id", "settings" = EXCLUDED."settings" … RETURNING $18` (6 variants, 639 calls). There is no other client UPDATE or INSERT. `RETURNING` a constant needs no column SELECT. `insert (id, settings)` plus `update (id, settings, share_stats, pins)` covers it, and the fixture replays the real statement |
| M1 three states | **Fixed for slack ≥ 1; broken for slack = 0** | See M1 |
| M2 cross-zone | **Fixed in SQL** (`p_day >= p_today`, the partner's own today, used only for `ts`); `them_today` already uses the partner's own today (20261205:311). The fixture misses the branch (see M3) |
| M3 `set_share` missing row | **Fixed** | Live, every NOT NULL column except `id` has a default, and there is no INSERT trigger. `my_profile` inserts `on conflict do nothing` and fills a null `friend_code`, so a row made by `set_share` is completed later. `on conflict … set … public.toneturn_profiles.birth_year` is valid |
| Minor 1 rest re-send | **Fixed in intent**; one wording gap (minor 1 below) |
| Minor 2 freeze-aware fixtures | **Not fixed: made wrong** | See M3 |
| Minor 3 fresh start | **Fixed** |
| Minor 4 server birth year | **Fixed in reader; the mirror is unsafe** | See M2 |
| Minor 5 rename | **Fixed** (TV v32.3 has no stale `toneturn_alive_on`) |
| Minor 6 editorial | **Fixed**, now stale again (minor 5) |

---

## Major

### M1. §2.5 / A-SOC-TV-2: with slack = 0 the week's past gap days become broken although the streak is alive
**Problem.** Pending clause (b) needs `d ≤ pending_through`. `pendingThrough` is "absent when slack < 1", so at slack = 0 there is no pending window at all. That case happens when the week is still reachable but every remaining day is needed.

At the report day, `streakState` counts those past gap days as in-reach rest (streak.ts:82, :134). So `runFrom` lies before them (revised A-SOC-TV-6), but the eventual `aliveThrough` stops at the first gap day that no freeze covers. Each such day is then above `aliveThrough`, not covered by (b), and not the partner's today: **broken**. This breaks the duet on a day where the partner's own streak did not break, contrary to C6 and §3.6 "Meaning".

**Trace (common, recurring):** a 3× partner who practises Friday, Saturday and Sunday.
- Report Friday: done = 1, need = 2, first = Saturday, slack = 2 − 2 = 0, so `pendingThrough` is absent.
- Freezes held: 1 or 2. That is the Monday refill, unspent, because Monday to Thursday were in-reach rest at r.
- Eventual evaluation: Monday and Tuesday take the freezes, and Wednesday breaks, so `aliveThrough` = Tuesday.
- Viewed Saturday: the walk starts Friday (alive). Thursday is broken, so the count drops to 1.
- Saturday's report gives the same result (need 1, slack 0).
- It recovers on Sunday, when the target is met and `rest` rows arrive for Monday to Thursday.

The same happens for 4× (miss Monday to Wednesday) and 5× (miss two days) whenever the remaining days are all needed. Before v2.4 these days were alive (reading A), so this is new with the eventual revision.

**Fix.**
- In A-SOC-TV-2 and §2.5: `pendingThrough` = first + slack − 1 **whenever slack ≥ 0** (the week is still reachable). At slack = 0 this is `first − 1`: the report day when it is practised, else the day before. It is absent only when slack < 0 (the week can no longer be met), and still never set in daily mode.
- The past in-reach gaps then lie in [`runFrom`, `pendingThrough`] and are pending.
- Validity (`greatest(…) + 1`) still expires the entry the day after a needed day passes unreported, which is a true break.
- Relax the A-SOC-TV-7 bound to `row day − 1 ≤ pendingThrough ≤ row day + 13`.
- Add a fixture "weekend partner": 3×, practises Friday, Saturday and Sunday, 2 freezes held. Viewed Saturday and Sunday before practice, Wednesday and Thursday are pending and the count does not drop. After Sunday, the `rest` rows count.

### M2. §2.1 "Age from the server": mirroring a server `null` erases the device's year, and with it a child's young mode
**Problem.** "Signed in, the client mirrors `toneturn_my_share().birth_year` into `settings.birthYear` at every pull" has no null rule. The server column is often null while the device holds a year:
- a year chosen signed out (SettingsScreen.tsx:1467);
- a profile push that failed (App.tsx:1207: a "taken" or "not allowed" nickname fails the whole `set_profile`, birth year included);
- a new account.

At sign-in, `my_share` resolves in one round trip, while the profile push waits 1200 ms. So the mirror writes `null` first, the push effect re-keys, and `set_profile(birthYear: null)` keeps the server null. **The year is gone on both sides.**

For a child, `isYoung(null)` is false (privacy.ts:59–61), so `effectivePrivacy` lifts every client young cap:
- `canShareOutside` (the external share sheet, App.tsx:5337), `canUploadPhoto` (the avatar upload at App.tsx:1193), `canMessage`, `feed` (App.tsx:1712);
- the requests and challenge caps (privacy.ts:88–94).

That is a young-mode regression on an ordinary path: a child-safety leak.

**Second effect.** `toneturn_admin_set_birth_year` is undone by the client. `settings.birthYear` (synced in the settings jsonb) still holds the mistyped young year. On the next start, `sentProfile` is empty, so the profile push sends it again, and A-SOC-PM-3 accepts "younger". The owner's correction reverts unless the mirror happens to land first.

**Fix (state it in §2.1 and §2.6):**
- The server column is the authority **when non-null**. The mirror copies a **non-null** server year only, and never writes null.
- When the server year is null and the device has one, the client pushes it through `set_profile` and keeps it.
- The client sends `birthYear` to `set_profile` **only when the player changed it locally** (a dirty flag, as with `shareStatsDirty`), never on every profile push.
- `toneturn_admin_set_birth_year` also sets `settings = jsonb_set(settings, '{birthYear}', to_jsonb(p_year))`, so a pulled settings copy carries the corrected year.
- Give its SQL body in §2.6. Today only its signature and the `is_admin()` rule exist: definer, `search_path = ''`, raise unless `toneturn_is_admin()`, and the year CHECK.
- Extend `social-share-reader`:
  - a server null with a local 2015 keeps 2015 and pushes it, and the share sheet stays hidden;
  - after an admin correction from 2016 to 1990, a client holding 2016 shows 1990 after its next start, and the server still holds 1990.

### M3. §7: the freeze-aware duet fixtures state impossible freeze counts, so their expected values contradict streak.ts
**Problem.** `streakState` adds a free freeze at **every week start** up to `MAX_FREEZES` (streak.ts:117–120, moving to `weekStart` in TV). It spends freezes only on missed days that are **not** rest (:134–143). So at a report day in a week whose missed days are all practised or in-reach rest (or a met week), freezes held ≥ 1, never 0. A met week also leaves ≥ 1 for the next Monday's refill, which makes 2.

Six fixtures assume otherwise:

| Fixture | Stated | Possible state and the true values |
|---|---|---|
| Monday and Thursday | 0 held, "this week's free freeze already spent" | Nothing this week can spend it (Tuesday and Wednesday are in-reach rest at r). With 1 held, eventual: Tuesday freeze, Wednesday breaks. **`aliveThrough` = Tuesday: Tuesday alive, only Wednesday pending.** With 2 held: Tuesday and Wednesday freeze, `aliveThrough` = Thursday, nothing pending |
| new-week gap | 0 held at last Friday's report | ≥ 1 at Friday, so 2 after Monday's refill. Eventual from Wednesday: Monday and Tuesday freeze, **`aliveThrough` = Wednesday, Tuesday alive, not pending** |
| silent after meeting the target | 0 held; `aliveThrough` = next Monday | ≥ 1, so 2 next Monday: **`aliveThrough` = next Tuesday**. Viewed Wednesday, Tuesday counts |
| stale partner | 6×, 0 held at a Monday report; Tuesday pending | A Monday report always holds ≥ 1. **Tuesday is alive** (eventual freeze), Wednesday broken. TV's own `tv-pending-through-slack` already says "Tuesday alive", so the two specs disagree |
| break-restart (daily) | practised Monday, missed Tuesday, broken | Tuesday takes Monday's refill, so **there is no break**. A daily break needs two misses after the refill |
| cross-zone | partner practised Sunday, 0 held | Monday's refill gives the eventual `aliveThrough` = Monday, so Monday is **alive by clause (3) before the new `p_day >= p_today` branch is reached**. The fixture never tests round 4's M2 fix, and the count rises instead of "holds" |

`tv-reported-streak-eventual` mirrors three of these through the real `streakState`, so as written it cannot pass. A builder who "fixes" the code to match, for example by not counting the refill, would break the device streak.

**Fix.** Restate each fixture with reachable states (freezes held before the Monday refill, then after):
- **Monday and Thursday:** 1 held after the refill. Tuesday alive, Wednesday pending; the count rises by Tuesday only.
- **New-week gap:** to get a pending day, use three silent days: Monday to Wednesday silent, practise Thursday, 2 held. Monday and Tuesday alive, Wednesday pending (`pendingThrough` = Thursday + (4 − 2) − 1 = Friday).
- **Silent after meeting the target:** `aliveThrough` = next Tuesday.
- **Stale partner:** Tuesday alive, Wednesday broken (as TV says).
- **Break-restart:** daily, 0 held before Monday. Practised Monday, missed Tuesday (refill freeze) and Wednesday (broken), practised Thursday (`runFrom` = Thursday). Viewed Friday, the count is 1 and the walk stops at Wednesday.
- **Cross-zone:** pick a day with no refill left. The partner missed Tuesday (refill spent) and practised Wednesday (eventual `aliveThrough` = Wednesday). The viewer is in Jerusalem at Friday 08:00, the partner in Los Angeles at Thursday 22:00. Thursday is pending by `p_day >= p_today` alone, and the count holds.
- Add one line to §7's header: "a weekly or daily report day always holds ≥ 1 freeze unless this week already spent one on a day that is not rest".

---

## Minor

1. **§2.5 rest rows: the source of the "remaining" days, and run start.**
   - `streakState(…, r)` walks only days ≤ r and skips an unpractised today (streak.ts:115, :133). Its rest output never holds the remaining days of a met week.
   - It also excludes days before the run started (`count > 0`). "One row for each missed day of that week, past and remaining" read literally reports a pre-run day as `rest`. That day is then alive, and inflates the duet by one day before a break.

   **Fix:** "the `rest` days of the met week in the r + 21 evaluation (which holds its remaining days), never a day before `runFrom`".

2. **§2.6 / §2.1: the `young` flag disagrees with the share cap.** `toneturn_is_young` returns false for a null year (live), so `my_share()` returns `young = false` beside `share = 'levels'` for an unknown age. **Fix:** document that `young` is null-unaware, and that clients gate on `share` / `birth_year`. Or return `birth_year is null or is_young` as `capped`.

3. **§2.6 support path.** The text names "the support contact in Settings", but SettingsScreen.tsx has none (no "support" or "contact" string). **Fix:** name where the contact appears, or add it to the client work list.

4. **§2.5 aliveThrough horizon.** "Evaluated at r + 21" is safe only while coverage cannot reach the week of r + 21, where in-reach rest returns. With `MAX_FERMATAS = 7` plus freezes it stays at ≤ r + 13 today. **Fix:** state the reason, or evaluate at "the end of the week holding r + 21 + 7".

5. **Pins.** TV is now v32.3 (6c57558e) and has applied §9.2a. §9.2a's heading still says "→ v33", and the pin line says v32.2. **Fix:** pin TV v32.3 and mark 9.2a as applied in v32.3.

---

## Verified correct (no finding)

- **No inflation through eventual `aliveThrough`.**
  - Freeze, fermata and repair allocation walks days in order. Later practice only turns missed days into practised or rest days, which saves freezes for later.
  - So coverage of every day ≤ the eventual `aliveThrough` holds in every future (monotone).
  - Fermatas and bought freezes count only from their own day.
- **`runFrom ≤ aliveThrough`** always holds (`runFrom` is practised). The in-reach gaps lie above `runFrom`, so slack ≥ 1 gives the intended pending state ("Monday and Thursday" with 1 held: Wednesday pending, the count does not break).
- **Cross-zone SQL.**
  - `p_today` per partner, used only for `ts`. A day that has not ended is never broken and never counts. The bound is the 26 h zone spread.
  - Partner ahead: `them_today` reads their own today, and the label day is judged in their zone. The viewer's label today counts once their own day rolls, never early.
- **`toneturn_set_share`:** the insert branch caps `'activity'` (a new row has no birth year), and `'nothing'` and `null` stay. The update branch caps by the stored year.
- **`toneturn_my_share`:** one row even with no profile (share `'levels'`, birth_year null). Callable only signed in.
- **`toneturn_admin_set_birth_year` callers:** `toneturn_is_admin()` reads `toneturn_admins` (1 row live), the same gate as `toneturn_report_resolve`.
- **Duet fixtures that are reachable and right:** Monday/Tuesday/Thursday (1 held, `aliveThrough` = Wednesday, `pendingThrough` = Saturday), daily freeze (`aliveThrough` = Monday), daily mode, and week fails (validity through Sunday; viewed Monday, the walk stops at Sunday, the first silent day it reaches).
