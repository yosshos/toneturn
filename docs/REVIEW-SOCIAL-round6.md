# SPEC-SOCIAL v2.5: review round 6

Doc status: review: round 6 of SPEC-SOCIAL v2.5 (2026-11-30)

**Verdict: CLEAN.** 0 blockers, 0 major, 7 minor.

All three round-5 majors are fixed. I re-derived every duet fixture from `src/engine/streak.ts`, and each one is reachable and has the right expected values. The minors below are gaps in wording and completeness. None of them causes wrong behaviour or a privacy leak today, because the server gates (`toneturn_share_level`, `toneturn_set_share`, the feed's young check, the column grants) hold whatever the client does.

**Checked against:**
- `docs/SPEC-SOCIAL.md` v2.5 (7d5a961b), including its diff from v2.4 (623c4284).
- TV v32.3: §4.2 :1110–1111, the bounds row :1407, the §4.4 `dev` row :1596, and the fixture list :1112.
- PM v12.2 (:1007, :1926 step 2b, :1959), BADGES v13.6, DA v16.3 and ZOOMOUT C1 / C6.
- `src/engine/streak.ts`:
  - `weekCovers` :73–83;
  - the refill :116–120;
  - the order of rest, fermata, freeze and break :133–148.
- `src/engine/privacy.ts` :57–94 and `src/engine/encore/community.ts` :112–118 (`shareGate`).
- Every `isYoung`, `ageOf`, `effectivePrivacy` and `shareGate` call in src/ (listed in minor 1).
- `src/ui/App.tsx`: the pull effect :727–750 and the profile push :1182–1222.
- `src/storage/progress.ts` :550 (`mergeCloudSettings`) and `src/cloud/cloud.ts` :165–181 (`pushSettings` / `pullSettings`).
- `src/ui/Community.tsx` :556–590 (the report queue).
- The live DB, read-only:
  - the bodies of `toneturn_is_admin`, `toneturn_is_young` and `toneturn_profile_guard`;
  - the `toneturn_profiles` constraints (`birth_year` 1900–2100);
  - the `toneturn_profiles` triggers: `profile_guard` and `profiles_touch`, both BEFORE UPDATE, neither touching `birth_year` or `settings`.

---

## Round-5 findings: status

| R5 | Status | Note |
|---|---|---|
| M1 slack = 0 | **Fixed** | `pendingThrough` = first + slack − 1 for slack ≥ 0. Re-checked below |
| M2 birth-year mirror | **Fixed** | Mirror non-null only; push when the server is null; `birthYearDirty`; the admin RPC body writes the column and `settings.birthYear`; fixtures `social-share-reader` and `social-child-fresh-device`. Residual wording gaps: minors 2 and 3 |
| M3 fixtures | **Fixed** | All re-derived (table below) |
| Minor 1 rest source and `runFrom` | **Fixed** | The r + 28 evaluation's rest output already omits days before the run, because `count > 0` gates rest at :134. So "never before `runFrom`" is automatic and harmless |
| Minor 2 `capped` | **Fixed in SQL**; the client site list is incomplete (minor 1) |
| Minor 3 support path | **Fixed** (new "Contact support"); new minors 4 and 5 |
| Minor 4 horizon | **Fixed**; the argument holds (below) |
| Minor 5 pins | **Fixed**, except the LT pin (minor 7) |

## Re-derivation of the duet fixtures (streak.ts semantics)

Rules used:
- **Refill:** a free freeze is added on the first loop day and at each Monday when fewer than 2 are held.
- **Rest:** at evaluation day E, a missed day of week w is rest when w is met by days ≤ E, or w is E's own week and `done + left ≥ t`, where `left` counts the unpractised days ≥ E.
- **Order of cover:** rest, then a fermata, then a freeze, then a break. Each needs `count > 0`.
- **r + 28 evaluation:** the open week of r is a past week there, so only met weeks give rest.

| Fixture | State reachable? | Re-derived values | Spec |
|---|---|---|---|
| Mon/Tue/Thu | 1 held: 0 before Monday + refill | Report Tue: `pendingThrough` = Wed + (5 − 1) − 1 = Sat. Eventual: Wed freeze, Thu breaks, so `aliveThrough` = Wed. After Thu, the r + 28 rest = Wed, Fri, Sat, Sun | matches |
| Monday and Thursday | 1 held: Tue and Wed are in-reach rest at r (done 2 + left 3 ≥ 3), so the refill is unspent | `pendingThrough` = Fri + (3 − 1) − 1 = Sat. Eventual: Tue freeze, Wed breaks, so `aliveThrough` = Tue. Viewed Fri: Tue alive, Wed pending | matches |
| weekend partner | 2 held: every week is met with Mon–Thu as rest, so no freeze is ever spent | Fri report: slack = 2 − 2 = 0, `pendingThrough` = Fri; Sat report: `pendingThrough` = Sat. Eventual: Mon and Tue freeze, Wed breaks, so `aliveThrough` = Tue. Validity reaches Sat, then Sun. Wed and Thu pending, no drop. A silent Saturday expires the entry on Sunday, a true break (the week can no longer be met) | matches |
| new-week gap | 2 held: last week was met, so ≥ 1 at Fri, then the refill | Thu report: done 1, need 2, first Fri, slack 1, `pendingThrough` = Fri. At r, Mon–Wed are in-reach rest, so the run is intact. Eventual: Mon and Tue freeze, Wed breaks, so `aliveThrough` = Tue | matches |
| silent after meeting | ≥ 1 at Fri, so 2 after Monday's refill | Eventual: Sat and Sun rest, Mon and Tue freeze, Wed breaks, so `aliveThrough` = next Tue. `pendingThrough` = Sun + 4 = next Thu. Validity through next Fri; viewed Sat, broken | matches |
| stale partner | 1 held at a Monday report (0 before + refill) | 6×: slack = 6 − 5 = 1, `pendingThrough` = Tue. Eventual: Tue freeze, Wed breaks. Agrees with TV `tv-pending-through-slack` | matches (minor 6) |
| daily freeze | 1 held at Sat | Sun freeze; Mon refill + freeze; Tue breaks, so `aliveThrough` = Mon. Validity reaches Tue | matches |
| week fails | 1 held | `aliveThrough` = Wed, `pendingThrough` = Sat, validity through Sun. Viewed next Monday, the walk stops at Sunday | matches |
| break-restart, daily | 0 before Monday, 1 after | Tue freeze, Wed breaks, Thu restarts (`runFrom` = Thu). Viewed Fri: the count is 1 and the walk stops at Wed | matches |
| break-restart, weekly 6× | 1 after the refill | At Wed, done 1 + left 4 < 6, so the week is lost. Mon freeze, Tue breaks, `runFrom` = Wed | matches |
| cross-zone | 0 before Monday; the refill is spent on Tue | Wed report: `aliveThrough` = Wed. Daily, so no `pendingThrough`. Jerusalem Fri 08:00 is Los Angeles Thu 22:00. The label Thursday misses clause (3) and is pending only by `p_day >= p_today` | matches (minor 6) |

**The §7 header claim** ("a report day holds ≥ 1 freeze unless this week spent one on a non-rest day") is true. Every loop week starts with a refill, and freezes are spent only at :141, on a non-rest missed day with `count > 0`.

**The r + 28 horizon** holds.
- After the met week's end `we` (≤ r + 6), coverage is at most 9 more days. Fermatas go first (≤ 7), then the 2 held freezes.
- A Monday refill adds a day only when freezes have dropped below 2. With k fermatas, the maximum is reached at k = 6: `we`+7 takes a freeze, the Monday `we`+8 refills, and `we`+8 and `we`+9 take freezes. That is still 9 days in total.
- So coverage ends at ≤ r + 15. That is below TV's `aliveThrough ≤ row day + 21` clamp, and below the week holding r + 28, which starts at ≥ r + 22.
- An open week that is not met starts its coverage at ≤ r + 1, so it ends earlier still.

**The relaxed bound.** `row day − 1 ≤ pendingThrough` is needed only for slack = 0 on an unpractised report day.
- On a stub week whose `stubSessions` equals L, `pendingThrough` can fall to `ws − 1`. That is harmless: every previous-week day ≥ `runFrom` is already final at r, so it is either covered (≤ `aliveThrough`) or before `runFrom`.
- Daily mode is now excluded explicitly. This is needed, because t = 7 with every day practised gives slack = 0, which the new rule would otherwise report.

---

## Minor

### 1. §2.1 "One client gate, `capped`": the young-mode site list misses several caps, including a second external share sheet
**Problem.** The bullet names App.tsx:1192, privacy.ts:59–94 and App.tsx:5337. In src/, several caps read the device year directly (`isYoung` / `ageOf`), or receive `effectivePrivacy(settings.privacy, settings.birthYear)` with no `capped` input:
- **`Compete.tsx:88` / `:152`:** `priv.canShareOutside` drives a **second external share sheet**, and `:187` drives `canMessage`;
- **`encore/Challenge.tsx`:**
  - `:296` `shareGate(settings.birthYear)`: `shareGate` (encore/community.ts:112) uses `ageOf` and lets an unknown age browse the community;
  - `:543` and `:825` `isYoung(settings.birthYear)`;
- **`encore/Gifts.tsx:56`:** `isYoung`;
- **`effectivePrivacy` callers:** `Friends.tsx:81`, `Online.tsx:242` (quick messages), `Profile.tsx:262` / `:290` (photo upload), `SettingsScreen.tsx:1445`.

A builder who follows the list adds `capped` at three sites. The unknown-age player keeps the Compete share sheet, quick messages in rooms and duels, and community browsing, contrary to the v2.5 rule "a missing year is capped". Signed in with a non-null server year, the mirror makes the device year right, so the gap is limited to the unknown-age case. That case is today's behaviour, not a regression, so this is not a leak.

**Fix.**
- Make privacy.ts the one source: `effectivePrivacy(p, birthYear, { capped })` and `shareGate(birthYear, { capped })`, where `capped` = the server flag when signed in, else `birthYear == null || isYoung(birthYear)`.
- Route `Challenge.tsx` and `Gifts.tsx` through them.
- List every site above in §2.1.
- Add a static guard (`social-capped-sites`): no file in `src/ui/` calls `isYoung` or `ageOf` directly. Every `effectivePrivacy` and `shareGate` call passes `capped`.
- Extend `social-share-reader`: the Compete share sheet stays hidden for a null year.

### 2. §2.1 "Mirror non-null only": the order against the settings-blob merge is unstated
**Problem.**
- `birthYear` is a synced settings key: it is not in `DEVICE_SETTINGS` (progress.ts:541).
- `mergeCloudSettings` gives every remote key precedence (`{...local, ...remote}`, :551).
- Any device's `pushSettings` (cloud.ts:165) overwrites the whole `settings` jsonb. So the admin RPC's `jsonb_set` lasts only until the next push from a device that still holds 2016.
- If the blob merge in the pull effect (App.tsx:736–744) lands after the `my_share` mirror, the device again shows 2016, although the column says 1990.
- Gating stays safe, because `capped` is read from the server. But the Settings value, and `shareChoices(birthYear)` / `defaultShare(birthYear)` (§2.1 last bullets), read the stale year. The fixture "shows 1990 after its next start" then passes or fails by timing.

**Fix.** State the rule: "the `my_share` mirror runs **after** `mergeCloudSettings` in every pull, and overrides `birthYear` whenever the server year is non-null." Also say that the RPC's `settings.birthYear` write only helps devices that pull before the next stale push. Drive `shareChoices` / `defaultShare` from `capped` when signed in.

### 3. §2.1 `capped` and `birthYearDirty`: the signed-in fallback and the dirty lifecycle are unstated
**Problem.**
- "Signed in it is read from `toneturn_my_share().capped`" does not say what applies before the first read, or when the read fails (offline, error). If the builder falls back to the device rule, a child whose device holds a signed-out 1990 (dirty) briefly gets the uncapped client surfaces while signed in. The server refuses the push, but `canShareOutside` is client-only.
- When `birthYearDirty` clears is unstated. If it clears only on success, a push that fails on a "taken" nickname keeps re-sending a stale year. The pull usually runs first, but nothing orders the two.
- A refused older year (A-SOC-PM-3) is silently undone by the next mirror, with no explanation.

**Fix.**
- **Fallback:** signed in, `capped` = the last server value, kept device-local (never synced), else `true` until the first read.
- **Dirty lifecycle:** `birthYearDirty` clears when `set_profile` returns, whether the year was accepted or refused. The dirty push waits for the first `my_share` read of the session.
- **Refused year:** when the read-back year differs from the one sent, show one line: "To change your birth year, contact support." / "כדי לשנות את שנת הלידה, פנו לתמיכה." (the copy names the Settings → Account entry).

### 4. §2.6 "Contact support": a `birth-year` request from a young-flagged player cannot say the right year
**Problem.**
- The path exists for "an adult who mistyped a young year". That adult is `capped`, so the note is dropped on both client and server.
- The owner receives `birth-year` with no year, and no in-app way to ask. "Confirms with the player outside the app" needs the account email, which the spec says is never shown. The owner must look it up in the Supabase dashboard, and that is not written down.

**Fix.**
- Add a structured `p_year int` to `toneturn_support_request`, accepted for every player (a number, not free text, so v1 §8 is respected), checked 1900 to the current year, and stored in `year int null`.
- `toneturn_support_open()` returns it.
- State how the owner verifies the claim, for example from the account email in the dashboard, and that a claim alone is not enough (a child could ask to be made adult).

### 5. §2.6: the support and admin RPCs are only partly written
**Problem.**
- **No body or grant:** `toneturn_support_open()` and `toneturn_support_done(p_id)` have no body and no grant statements.
- **No revoke:** `toneturn_support_request` has none either, so Supabase's default privileges give EXECUTE to `anon`. That is harmless, because it raises "sign in first", but it is unlike `toneturn_admin_set_birth_year`.
- **Rate-limit race:** the limit is count-then-insert, so parallel calls can pass 4 or more in a day.
- **No caller for the admin RPC:** `toneturn_is_admin()` reads `auth.uid()` (live), so `toneturn_admin_set_birth_year` fails with "admins only" when run from the SQL console or the Management API. The spec names no admin-area control that calls it. Only the reader and the done button are described.

**Fix.**
- **Bodies:** give both, definer with `search_path = ''`, each starting `if not public.toneturn_is_admin() then raise exception 'admins only'; end if;`. `support_open` returns `id, user_id, toneturn_public_name(user_id), kind, year, note, created_at` for `status = 'open'`, ordered by `created_at`. `support_done` updates the status where `id = p_id` and raises when not found.
- **Grants:** `revoke execute … from public, anon; grant … to authenticated` on all three.
- **Race:** take `pg_advisory_xact_lock(hashtext(me::text))` before the count.
- **Index:** `(user_id, created_at)`.
- **Admin control:** on a `birth-year` row in the admin area, a year field (pre-filled from `year`) and an "Apply" button that calls `toneturn_admin_set_birth_year`, then `toneturn_support_done`.
- **Signed out:** the "Contact support" entry is hidden.

### 6. §7: two fixtures leave a precondition implicit
- **`social-duet-cross-zone`:** state "practised Monday (the run is alive on Tuesday) and 0 freezes held before Monday's refill". If the run started on Wednesday, Tuesday spends nothing (`count > 0`, :141), the refill stays held, and eventual `aliveThrough` = Thursday. Clause (3) would then decide Thursday, and the fixture would again miss the `p_day >= p_today` branch.
- **stale partner:** "Tuesday alive, Wednesday broken" holds while the entry qualifies, that is, viewed Wednesday, when Wednesday is still pending as the partner's today. Viewed Thursday, no entry qualifies and both days have no row. Name the view day: viewed Thursday, the walk stops at Wednesday, and `best` counts no Tuesday.

### 7. Pins
- The header pins SPEC-LEVEL-TEST **v2.8**, but the same commit (7d5a961b) made it v2.9.
- "Code: branch redesign-v2 at 623c4284" names a docs-only commit. Pin the code commit that was read, or 7d5a961b.
- Since this round's pins, BADGES has moved to v13.7 and DA to v16.4 (c0618d37). Re-pin at the next revision, after checking that neither touches §9.

---

## Verified correct (no finding)

- **`toneturn_admin_set_birth_year` SQL:**
  - definer, `search_path = ''`, gated by `is_admin()`;
  - the year range sits inside the table CHECK;
  - `jsonb_set(coalesce(p.settings, '{}'), '{birthYear}', to_jsonb(p_year), true)` is valid in an UPDATE with an alias;
  - `found` is checked;
  - neither BEFORE UPDATE trigger touches `birth_year` or `settings`;
  - grants: revoked from `public` and `anon`, granted to `authenticated`.
- **`toneturn_my_share().capped`:** true for a missing row and for a null year; null-aware as stated. `young` is kept as `toneturn_is_young` (live: null year → false).
- **The A-SOC-PM-3 expression with `p_birth_year` null** keeps the stored year. So sending `birthYear` only when dirty (null otherwise) never clears it.
- **The support table's privacy:**
  - RLS on, with no policies, and every privilege revoked from `anon` and `authenticated`;
  - FK `on delete cascade`;
  - the young / unknown-age note is dropped server-side with the same rule as `capped`;
  - no email in the table, the payload or the reader.
- **The server gates:** `toneturn_share_level`, the `toneturn_set_share` insert and update branches, and the feed's `toneturn_is_young` raise are unchanged. The client's stricter `capped` never widens what the server allows.
- **TV v32.3 coverage of the 9.2a deltas.** These TV texts still differ, and each is covered by a 9.2a row:
  - :1111 "absent when slack < 1" and "r + 21";
  - :1407 "row day ≤ `pendingThrough`";
  - :1110 "rest … past and remaining".

  No other TV text conflicts. The `aliveThrough ≤ row day + 21` clamp stays valid (≤ r + 15).
