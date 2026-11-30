# Review: SPEC-PROGRESS-MODEL v12.5, round 12

**Reviewer.** Independent. I read PM v12.5 (HEAD `497e4d1d`, branch `redesign-v2`) against:
- REVIEW-PROGRESS-MODEL-round11.md (M1, M2, m1–m8) and changelog §0.19;
- SOCIAL v2.6 (§2.6 column table, the `social-profile-columns` fixture, §9.1a A-SOC-PM-1…3), DA v16.4 (and the working-tree v16.5 that adopts §14.1), TV v32.3, BADGES v13.8, LT v2.11 / PL v3.12, SM v7 and SPECS-INDEX;
- the code: src/engine/licks.ts:596–611 (`lickStars`, `LICK_KNOWN_STARS`), src/ui/LickTrainer.tsx:493–499, :600, :606, :789, :837, src/engine/practiceMethod.ts:224 (`withKeyStars`), src/version.ts:2394 (`unseenChanges`);
- the migrations 20261122000000 (`toneturn_is_young`, `toneturn_privacy`), 20261127000000 (`toneturn_set_profile`), 20261130120000 (`toneturn_profile_guard`), 20261203120000 (activity CHECK), 20261206000000;
- **the live DB, read-only**: `pg_get_functiondef` of `toneturn_set_profile` (identical to 20261127:33–65), every CHECK on `toneturn_profiles` and `toneturn_activity`, and the §10.2 step-1 census;
- the harness output `f17_all.jsonl` (368 rows) from the round-11 scratchpad.

## Verdict: CLEAN

There are **0 blockers, 0 major findings and 7 minor ones**. Every round-11 finding is fixed. The new minors are wording and edge-case gaps; none of them changes behaviour on today's content or data, opens a privacy hole, or changes a gate decision.

## Round 11 status

| Item | Status | Checked against |
|---|---|---|
| **M1** `toneturn_set_profile` (step 2b) | **Fixed.** The normative SQL is the live body (live `pg_get_functiondef` = 20261127:33–65) with exactly two changes: (1) SOCIAL's A-SOC-PM-3 expression, `birth_year = case when birth_year is null or p_birth_year > birth_year then coalesce(p_birth_year, birth_year) else birth_year end`, verbatim; (2) `course_levels` moved to its own guarded UPDATE. I traced SOCIAL's fixture through it. 2015 + 1990: `1990 > 2015` is false, so 2015 is kept. 2015 → 2016 is accepted. A null year stores 1990. A null `p_birth_year` gives `null > x`, which is null, so the year is kept. The signature, the grants and the nickname block are unchanged, so the `social-no-display-name` allow-list still covers the `display_name` write. `toneturn_profile_guard` (a BEFORE UPDATE trigger) still runs on both UPDATEs. Step 6b names the live constraint `toneturn_activity_kind_check` (live CHECK confirmed). A-SOCIAL lists A-SOC-PM-1…3. The live census matches the step-1 baseline: 3 profiles, 1 with `course_levels`, 2 with a rating, 2 `rank` and 4 non-integer `level` rows, 1 string-valued `course_levels` row, 0 daily results | SOCIAL:469, :560–562, :1362–1365; live DB |
| **M2** placed-only vs `material-top` and Ear-MAP-2 | **Fixed.** §3.4 has one status per case: `material-top` only with a level, placed-only without one. Ear-MAP-2 (§3.4 and §9.10) **reports** placed-only gaps, and **fails** only on a missing `inRound` or an awarded content-less tier. Fixture `ear-map-2-improv` passes today's Improvisation. The §3.5 status row was added. The old ":759 `material-top`" sentence is gone | §3.4, §3.5, §9.10 |
| m1 A-DA-COV block | **Fixed.** §14.1 sits after §14's text, and the v11 relay is deleted. The block is self-contained: working tier, open, least-covered first, never stopping, 5 picks per area segment per session, no working tier for Improvisation, and DA's old condition replaced. Its "after the round and the due checks" does not contradict DA's hosting, where the path's item-4 steps keep their place: the working-tree DA v16.5 adopts the block verbatim and keeps that line. The harness bullet in §3.3 now says the same thing ("one area, one Ear session a day") | §3.2, §3.3, §14.1; DA v16.5 diff |
| m2 "open" | **Fixed** (§3.2: first unit holding an exercise of E(t) reached; every exercise served; "offerable" keeps its §3.3 day meaning) | §3.2 |
| m3 seal / technique | **Fixed** (§5.3 rule plus the instrument bullet "technique nodes included … a ticked technique node counts as done"; G5 fixture) | §5.3 |
| m4 course majority | **Fixed** (§2.3: placed-only out of both the count and N; example row; `pm-course-placed-only` sits under G5's "the §2.3 examples"). BADGES L04 / B01 read "counted areas" from PM §2.3, so they follow it | §2.3; BADGES:617, :666 |
| m5 bounds | **Fixed.** The time gate is "population median ≤ 30". The marginal bands are stated. I re-tallied `f17_all.jsonl`: G6 holds 162 of 216 and every one of the 96 dense cells holds (max median 30). There are 13 marginal cells (4 at 29, 7 at 30, 2 at 31), and the one dense marginal cell is 3-choice, 5 days a week, 10 a day, half two-choice, quits when losing, median 30. Liveness has 27 of 32 dense cells ≥ 90 %. The marginal cells are 90.26 %, 90.28 % and 89.83 %, and the 4 exceptions are 86.35 %, 88.07 %, 88.43 % and 89.24 %. The ± 0.3-point band equals the 95 % interval at 40 000 runs (the cells' `ci` ≈ 0.0028). See m6 below on the time band | §3.3; `f17_all.jsonl` |
| m6 `lickStatus` readers | **Fixed in substance** (Path stars, `LICK_KNOWN_KEYS`, displays, A-TV-2; §8.2 rows 1578–1579 match the code at LickTrainer.tsx:493, :499, :837 and practiceMethod.ts:224). One gap is left in the mapping (m2 below) | §5.1, §8.2, §14.1 |
| m7 `LevelUp` | **Fixed** (record, ids, course id `'*'`, earliest-`at` merge, never trimmed, A-SM-11). The new `'*'` records are not handled by the area-listing readers (m3 below) | §2.8, §13 |
| m8 small items | **All fixed** (7.06 % in the table, 7.1 % lifetime; harness wording; `pathstep:${tickKey(course, id)}:pquick`; G4 and `unseenChanges` in the archive scope, matching version.ts:2394; header HEAD) | §3.3, §5.1, §8.11 |

---

## Findings (all minor)

### m1. Placed-only has no `AreaLevel.status` value, and §6.2's Ear "placed" row promises a check that can never come (§2.2, §6.2)

- **Problem.** The `AreaLevel.status` union (§2.2) is `AxisStatus | 'ear-ready' | 'ear-round'`. SM's `AxisStatus` (SM:468) has no placed-only member.
  - So §2.3's exclusion from N and §3.5's row have no field to key on.
  - §6.2's status table still has "placed (Ear) · Placed: Level 3 · a short check confirms it". A builder keying on `placed != null` would render that row for a placed Improvisation, while §3.5 and the fixture `ear-map-2-improv` require "a check needs new exercises".
  - SM's "Next to work on" exclusions (SM:740: never `material-top`, `opens-later`, `not-measured`, gated) do not name placed-only either.
- **Fix.**
  - Add `'ear-placed-only'` to the §2.2 union.
  - Add the §3.5 row to §6.2's table with "takes precedence over 'placed (Ear)'".
  - Exclude it from "Next to work on" and from the radar's solid polygon, as `material-top` is (a one-line A-SM item).

### m2. `lickStatus` has no rule for a lick that is "learning" but meets neither star-1 nor star-2 condition, so A-TV-2's "exactly when not new" is not guaranteed (§5.1 (a), (d))

- **Problem.** Mapping (a) gives learning 1 = clean at the start tempo in 3 keys, and learning 2 = 1–2 keys at target. Today, `lickStars` returns 0 for a lick with takes but fewer than 3 start-tempo keys and none at target (licks.ts:609).
  - PM never defines where status `new` ends. If `new` means "not opened", such a lick is `learning` with no star value.
  - (d) then says it is credited, while today's `stars > 0` does not credit it. So "the effect is unchanged" (A-TV-2) holds only if `new` is exactly the star-0 case.
- **Fix.** Define the statuses on the same facts as the stars:
  - `new` = fewer than 3 keys clean at the start tempo and no key at target;
  - `learning` = not new and fewer than 3 keys at target;
  - `near` = ≥ 3 keys at target, spacing not met;
  - `closed` as now.
  - State that the star value is 0 exactly when the status is `new`.

### m3. The new course-rise records (`area = '*'`) are read by area-listing readers that render `<AxisName>` (§2.8, §6.11, §6.18, §6.21)

- **Problem.** §2.8 now logs course rises in the same row, with `area = '*'`.
  - Month in review (§6.21) takes "every `LevelUp` … per area" and renders "Moved up: <AxisName> to Level 3".
  - The Insights card (§6.18) does the same from `ax:ear:log:level`.
  - §6.11's trigger is "A `LevelUp` to Level ≥ 1".
  - None of them says what to do with `'*'`. `AxisName('*')` has no name, and a stand-alone course moment contradicts §2.8's "a course rise adds one line to the area moment that caused it".
- **Fix.** In §2.8's readers bullet, add the following.
  - Area readers (§6.11 trigger, §6.18, §6.21's "Moved up" rows) skip `area = '*'`.
  - Course readers (BADGES L03 / L06 dates, §6.11's "Several" course line, an optional Month in review line "Piano course level is now Level 3") read only `'*'`.
  - Add a fixture: a month with one area rise that lifts the course shows one "Moved up" row plus at most one course line, and no `AxisName` of `'*'`.

### m4. Step 2b's guard catches too few error codes, and a bad birth year still fails the whole save (§10.2 step 2b)

- **Problem.**
  - **Error codes.** The block catches only `check_violation` and `invalid_parameter_value` (22023). A cleaner written as step 2 describes casts `l`, `i`, `p` and `u`. Casting a malformed value raises 22P02 (`invalid_text_representation`), 22003 (`numeric_value_out_of_range`) or 22007 / 22008 (date format or field overflow), and Postgres does not guarantee that a regex test in the same `WHERE` runs before the cast. Any of those escapes the block and fails the whole `set_profile`, which breaks 2b's headline ("the profile save cannot fail on `course_levels`"). The dry-run line only proves it for whatever error the tester picks.
  - **Birth year.** `p_birth_year` outside 1900–2100 raises `toneturn_profiles_birth_year_check` (live) in the **main** UPDATE, so a typo such as 20150 fails the country, icon and privacy save too. 2b is the body that owns this column now.
- **Fix.**
  - Catch `data_exception or check_violation` (all of class 22, which includes 22023).
  - In the main UPDATE, ignore an out-of-range year: `when p_birth_year between 1900 and extract(year from now())::int and (birth_year is null or p_birth_year > birth_year)`, with the same bound as `toneturn_admin_set_birth_year`.
  - Add both cases to the dry run: a `"u": "2026-13-45"` payload and `p_birth_year => 20150` each still save the icon. A-SOC-PM-3's fixture is unaffected.

### m5. Placed-only is defined in three slightly different ways (§2.3, §3.2, §3.4)

- **Problem.**
  - §3.4's bullet: "no level and no round-eligible tier at or above its placed tier **(or at all, without one)**".
  - §2.3: "no level and no round-eligible tier at or above its placed tier". It drops the no-placement case, so an unplaced Improvisation would be counted in N, which contradicts §3.4's "not counted … until it has round-eligible content".
  - The Improvisation paragraph's "for any **area or tier** with no round-eligible exercise" also reads as if a content-less tier inside a content-bearing area (Melody T7) were placed-only, whereas §3.4's grouping bullet groups it upward.
  - Separately, a placed area whose content lies only **below** `placedTier` counts as placed-only, yet §3.3's "the highest ready tier is offered" could still offer it a lower-tier round. No area is in this state on today's tables, so it is an edge case.
- **Fix.**
  - Define placed-only once, in §3.4: "an area with no level and no round-eligible tier at or above its placed tier, or anywhere when it has no placement". Have §2.3, §3.2 and §3.5 cite that definition.
  - Change "area or tier" to "area".
  - Say whether a placed-only area may be offered a round below `placedTier`. Simplest: no, because rounds start at the working tier, which it lacks.

### m6. The ± 1-day marginal band on the time gate is integer rounding, not sampling error, and it quietly turns the bound into ≤ 31 (§3.3)

- **Problem.** At 40 000 runs, the standard error of a population median is a small fraction of a day (density ≈ 0.02–0.03 per day near the median gives SE ≈ 0.1 day). A dense cell at 31 is therefore a real miss, not noise. The rule "the gate passes when every dense cell outside the band holds or is a stated exception" lets any future dense cell at 31 pass unlisted.
  - No decision changes today. The only dense 31 (|E| = 3) is already a stated exception, and the |E| = 6 cells at 31 are sparse.
  - The liveness band (± 0.3 points) is correctly derived.
- **Fix.** Say "medians are whole days. A cell at 31 is marginal only if a re-seed at 40 000 runs moves it to ≤ 30; otherwise it is a failure or a stated exception". Or keep the band, but justify it as rounding of whole days, not as a confidence interval.

### m7. Hygiene

- **SPECS-INDEX.** HEAD's SPECS-INDEX (`497e4d1d`, rows 24–27) already pins TV **v32.4** and DA **v16.5**, which exist only in the working tree. Commit them together, or pin v32.3 / v16.4 in the index until then. This is not PM's text.
- **Header.** PM's header says "Verified against HEAD `b1fe6e10`". Fine for v12.5, but the next version should re-pin DA v16.5 and TV v32.4 once they land, and drop the "DA's next version re-pins PM v12.5" relay line, which v16.5 closes.
- **§2.8 size claim.** "Well under 24 KB" holds, but with little margin: 12 areas × 9 + 9 ≈ 117 records at ≈ 110 B of JSON is about 13 KB. Add `pm-levelup-row-size` (the worst case stays ≤ 24 KB), as §3.2a does for the trial store.

---

## What I checked and found sound

- **Constraint changes.** Step 2's constraint swap and step 3's jsonb predicate both match the live baseline. Step 6 runs before 6b, so no existing row can violate the new CHECK.
- **Order and ownership.** The SOCIAL §6 order (PM main → S0 → … → PM phase 7) is preserved. S0's column revoke (SOCIAL:456–458) does not affect the security-definer `set_profile`.
- **Photo flag.** The photo of a young player is capped at read time by `toneturn_privacy(…, 'photo')` (20261122:55). A same-call null-to-young year change that briefly keeps `avatar_photo` true is therefore not exposed.
- **Thresholds.** The 0.8 / 0.9 split appears consistently in §3.2 condition 3, A-H2-7 and G5-th. No other spec quotes the threshold (re-grepped).
- **Merges.** The `LevelUp` merge is order-free across two devices: union by id, the earliest record kept whole, and jumps expanded by `from`, so BADGES L02 gets the same set either way.
- **Marginal tallies.** The §3.3 marginal-cell counts and the published dense figures reproduce from `f17_all.jsonl` (see m5 in the status table).

No throwaway scripts were left. The harness file was read in place, and the DB queries were read-only `select`s.
