# Find my level 3.0 — a range, fast (spec addendum, 2026-11-07; v3.13, 2026-12-01)

Doc status: canonical — Ear level test (Find my level): search, Ear placedTier and seeding, re-tests, Placed Ear steps (2026-12-01)

**Status.** v3.13: owner decision 2026-12-01 (no review round needed): a finished Find my level keeps the streak (TV v32.5 step 0b). v3.12 (review round 11, docs/REVIEW-LEVEL-TEST-round11.md, was CLEAN; this is its minor-note pass, with no structural change; v3.11 answered round 10 with the coordinator's decisions; SPEC-TEACHER-VIEW v32.3 §4.2.0 adopted; v3.10 is the round-9 text, v3.9 the round-8 text, v3.8 the round-7 text, v3.7 the round-6 text, v3.6 `44a2ce1c`, v3.5 `5539de2d`, v3.4 `e877dcb6`, v3.3 `b5be8b86`, v3.2 `79191163`, v3.1 `a120b06c`). **This spec is the canonical home of the Ear level test (Find my level) rules**: the search (§3),
the internal rating hand-off (§5), and, since v3.1, the Ear `placedTier`, the seeding, re-tests, the path's "Placed"
steps, what the test writes and the migration (§9). The instrument and voice tests are canonical in SPEC-LEVEL-TEST.
Shared mechanics are pointed to, not copied: SPEC-TEACHER-VIEW §4.2 (the `test` kind, `testSessionId('ear', true)`,
`testsDone`), SPEC-BADGES §10 A-PM-3 (steps 0b, 4b) and D18 (the 20 XP `test-xp` row), SPEC-PROGRESS-MODEL (PM) §3
(the Ear level comes only from promotion rounds) and §3A.4 (seeded rounds). Spec only: no code changed.

| Version | Change |
|---|---|
| 3.0 (2026-11-07) | The accelerating search, budgets, ranges, inferred skills, fast convergence, re-calibration. |
| **3.1 (2026-11-30)** | Owner decisions of 2026-11-30: §3.6 re-test priors start one rung below what is known; §5 and §6.4 corrected to PM (ratings are internal; no level, rank or ✓ from a placement); §6.2's area re-test replaced by the 2-tier, 30-day rule (§9.4); §8 wiring items 2–4 amended; new §9 (Ear `placedTier` from the set rating, G2; seeding; re-tests; "Placed" steps, G3; test data, G5; migration; guard tests). The search, budgets and §7 simulation are unchanged. |
| **3.2 (2026-11-30)** | Round 1: an area with no asked skill is `NOT_TESTED` and never lowered (M2); `earPlacedTiers(results, skills, skipped)` (m9); priors only on each area's anchor and own skills, follows keep the in-test estimate, and a self-report is data only when it is "well" (m10); the 30-day window reads the durable `testsAt` / `lastTestXpAt` (M8); `down` reads the internal Elo as a named internal reader, "since the last placement" = since the skill's last `set` (m8); a re-test recomputes `placedBy` for its re-tested skills (m3); the Ear `placedBy` store and merge named (m4); `nextForBlock` skips placed steps (m15); the migration falls back to `set` events and never beats a test (m11, M7); copy says "answer", Level 0 is First steps (m12); fixtures added (m16). |
| **3.3 (2026-11-30)** | Round 2: below every anchor writes no record, never the first tier (B1); `checkStep`'s topic branch amended so a placement gives "Placed", never a ✓ (path.ts:1101–1126; M4); a ✓ once shown stays through a re-test (`everTicked`; M5); the tap-derived `timing` never places Rhythm (M7); a re-test lowers only from ≥ 2 answers (M2); `retestOfferAt` written when the card is answered (M9); `MEASURED_SRC` in re-tests (m1); a Find my level with every section skipped writes nothing and pays nothing (m8); `earPlaced` is its own synced field with tombstones (m9); Ear priors read only non-null values (m14); ISO dates; fixtures. |
| **3.4 (2026-11-30)** | Round 3: placement rows carry `low`, and the Ear placed marks are derived from them (`'rebuilt'`), never stored; `everTicked` lives in synced `ax:ear:ticked` rows; the settings-blob claims are corrected (M1); `migrated` is a prior, replaced by the first real test (M5); one `checkStep` order (✓ kept, placed without an own answer, rating rules), "own answer" defined, the quick check reachable and confirming (M6); §6.1 / §6.2 rebuilds keep ticked steps (M7); the per-area merge with `base` (M9, via SPEC-LEVEL-TEST §4.5); `retestOfferAt` max-merged; fixtures. |
| **3.5 (2026-11-30)** | Round 4: placed marks only from set items that passed a rung, no virtual rungs (M1), from the latest row in which the skill places (m2); an own answer counts only on the step's own questions (M2); the quick-check ✓ is its own branch before the rating rules (M3); a placed step stays placed until the rating rules give ✓ (M4); the mark day is the first placement, never re-stamped (M5, `ax:all:marks`); a nothing-proven result removes a prior, `t: number \| null` (M6, via SPEC-LEVEL-TEST §4.4); `gone` has the test class (M7); projected units read ticked steps as done (m5); `Doc status:` line. |
| **3.6 (2026-11-30)** | Round 5: the quick-check ✓ reads only `pquick` rows (a quick check opened while the step was placed, flagged in the session id `step-pquick-<stepId>-<ts36>`, SPEC-LEVEL-TEST A-LT-TV-3), any passing one, first-try answers, from synced rows (M2, M3); own answers by the step-session id (M2); the ✓ carrier is `ax:all:ticked:8:<k>` everywhere (M4); Ear marks lower or vanish only from ≥ 2 answers (m4); `low` is the clamped `lo` rung (m13); a closed step 0 in the topic order (m8). |
| **3.7 (2026-11-30)** | Round 6 and TV v32: the `pquick` pass counts only the 3 question items, never `:timing` / `:mem` sub-items (M2); the own-answer rule applies only to ending a Placed state and to the `pquick` pass, while the rating rules keep reading sub-skill evidence (M3); a `teacher` record is a prior (TV v32 §4.2.2); §9.3's `low` / `asked` wording (m8); TV re-pinned to v32. |
| **3.8 (2026-11-30)** | Round 7: the colon-free carrier `step-pquick-<stepEnc>-<ts36>` of TV v32.1 §4.2.0 (M1); the quick check is built fitted to the range and topped up to 3 questions from the same step, and passes at ≥ 2 question items when fewer can fit (M2, SPEC-LEVEL-TEST §6.2); §9.5 step 2's sentence fixed and `teacher` added to `pl-ear-retest-offer` (m7). |
| **3.9 (2026-11-30)** | Round 8 and TV v32.2: `stepOf` class `[a-z0-9.~-]`; the ✓ set is keyed by `tickKey` (unit-scoped ids course-qualified, SPEC-LEVEL-TEST §6.3) (M1); the placed step's action is "Quick check", or "Practise" when none can be built, decided at render (m2, m3); the "3 question items" wording fixed (m12). |
| **3.10 (2026-11-30)** | Round 9: unit scope is structural (any `u<n>` segment: `check:`, `review:`, `game:u<n>:`, practice `~u<n>p<k>`), SPEC-LEVEL-TEST §6.3 (M1); the quick-check seed is the step id plus its `pquick` count, and with no voice range only non-sung questions are offered (m2, m3, via SPEC-LEVEL-TEST §6.2). |
| **3.11 (2026-11-30)** | Round 10: save keys built from the tick key, so an Ear checkpoint or practice save never resumes in another course (M1, SPEC-LEVEL-TEST §6.2); `pquickCount` is a rebuilt count over all synced rows (m2); §9.6 step 3 says the ticked rows are seeded at the first start (m4). |
| **3.12 (2026-11-30)** | Round 11 (CLEAN) minor pass, through SPEC-LEVEL-TEST v2.11: legacy unit-scoped saves skipped by a standing filter; the ✓ written by a post-render effect plus an active-course session-end write; nothing structural here. |
| **3.13 (2026-12-01)** | Owner 2026-12-01: the placement row (kind `test`) makes a streak day (step 0b keeps `bumpStreak` and the day in `stats.days`); still no XP per answer, practice day, measured minutes or session stats (§5, §9 row table). |

Product owner, 2026-11-07 (translated): *"Find my level has become very long — we have many areas and
sub-areas. Make the step from level to level in each sub-area of the test grow bigger and bigger as you climb,
so a player never answers 20 questions right in one area until failing #21. The system gets a range where the
player is (a bit lower is fine); fine-tuning comes later from exercises, lessons, drills, games. Maybe the
re-calibration of the path, the daily-workout recommendations and the level should happen more often than we
planned."*

Engine: `src/engine/placement.ts` (pure). Rating hand-off: `src/engine/rating.ts` (`setN`, `fast`).
Tests: `tests/placement.test.ts`, `tests/placementSim.test.ts`, the placement parts of `tests/skills.test.ts`.

---

## 1. Today (2.0): measured

2.0 climbs every skill's ladder from rung 1 (+2 rungs while right; after the first miss one rung at a time;
the second miss ends the skill). 26 skills (23 without the microphone), ladders of 4–8 rungs.

| | full test | full + voice | pitch area | time area |
|---|---|---|---|---|
| **worst case** (every answer pattern enumerated) | **171** | **193** | 52 | 34 |
| simulated player θ = 700 (mean / max) | 62 / 72 | 70 / 82 | 19 / 26 | 11 / 15 |
| θ = 1000 | 86 / 98 | 97 / 111 | 26 / 32 | 15 / 24 |
| θ = 1300 | 110 / 121 | 125 / 134 | 34 / 41 | 21 / 25 |
| θ = 1600 | 109 / 120 | 122 / 134 | 34 / 41 | 23 / 26 |

A strong player answers ~110 items, and in a 7–8-rung skill typically 5–6 right in a row before the first miss.
Mean |error| of the result: 100–160 rating points (§7).

## 2. Goals

1. A **range** per skill, not a point: where the player is, a bit low rather than high.
2. **Short**: ~25–35 items for a full test, ≤ 8 for one area; never more than 4 items in one skill.
3. **No long right-streaks**: the step between rungs grows while the player is right.
4. **Fine-tuning afterwards**: lessons, drills and games move a fresh placement fast (§5), and the path, the
   workout and the level re-plan more often (§6).

## 3. The design

### 3.1 Order and roles

Sections keep the 2.0 order (by area; the player's priority areas first; sung skills last). Inside an area:

| Role | Which skill | Budget | Starts at |
|---|---|---|---|
| **anchor** | the first skill of the area | 4 items | the area's prior (§3.6) |
| **follow** | each later skill | 2 items (4 when it disagrees, §3.3) | the area's estimate so far |
| **own** | `absolute`, `rhythm-reading` — never inferred (absolute pitch is unrelated to relative skills; rhythm reading feeds the timing rating) | 2 items | own prior (absolute: 1000) or the area's estimate |
| **derived** | a later skill once the area agrees (§3.5), or when the budget is spent | 0 items | — |

### 3.2 The accelerating search (one skill)

`searchSkill(M, start, budget, answers)`:

1. Ask rung `start`.
2. **Galloping**: while nothing has been missed, a right answer climbs **1, then 2, then 4** rungs; while nothing
   has been passed, a miss descends the same way (1, 2, 4).
3. **Bisection**: once a passed rung sits under a missed rung, ask the middle (rounded down — a bit lower).
4. **Stop** when the bracket is one rung wide, the top is passed, the bottom is failed, the item is skipped, or
   the budget is spent.
5. A noisy pass above a miss is ignored (the miss wins).

Example (12 rungs, true edge at 5): 1 ✓ → 2 ✓ → 4 ✓ → 8 ✗ → 6 ✗ → 5 ✓ ⇒ between 5 and 6. With a 4-item anchor
budget on a typical 7-rung ladder from rung 2: 2 → 3 → 5 → 7 reaches the top in 4 items.

### 3.3 Budgets (hard)

| Budget | Value | Constant |
|---|---|---|
| anchor | 4 | `PLACEMENT_BUDGET.anchor` |
| follow | 2, raised to 4 when its two answers go the same way (no bracket) and the area has room | `.follow` |
| own | 2 | `.own` |
| area | 8 items, all its skills together; room for its *own* skills is reserved | `.area` |
| test | 34 without the microphone, 40 with the sung area | `.test`, `.testSung` |

A skill's budget = min(its own, what the area has left, what the test has left). A skipped section's items still
count. When nothing is left: the skill is **derived** (area estimate, else the test's estimate − 100), and an
*own* skill is left **unmeasured** (the catch-up card offers it later, as for skills added since a placement).

### 3.4 The range and the set rating

Rungs have difficulties on the rating scale; virtual rungs 0 and M+1 sit 150 below / above the ends (`EDGE`).

- `low` = difficulty of the highest passed rung (none passed → virtual rung 0: *a bit lower is fine*).
- `high` = difficulty of the lowest failed rung (none failed → where the next gallop step would have gone,
  capped at virtual rung M+1).
- **rating = low + 0.4 · (high − low)** (`SET_AT`): the lower-middle of the range.

### 3.5 Inferring from the area

Once the area's **last two measured skills agree within 150** (`AGREE`, about one rung band), its remaining
skills (except *own* ones) are not asked: they are **derived** at the area mean − 50 (`DERIVE_DISCOUNT`), with a
300-point range placed the same way (rating at 0.4 of it). The same applies when the area or test budget is spent.

Typical full test: ~14 skills asked, ~9 inferred (pitch: degrees + intervals + absolute asked; chords,
cadences, modes and fine pitch inferred).

### 3.6 Priors (where a search starts)

- The first skill of the test: 950 (low-mid, `FIRST_PRIOR`) → e.g. degrees rung 2.
- A later area's anchor: the test's estimate so far − 100 (`CROSS_AREA_DISCOUNT`).
- A follow: the area's estimate so far.
- A re-test (a domain test, an area re-test or catch-up by a player who already has ratings), and an Ear test
  seeded from other courses: `placementLesson(seed, { priors })`, with the priors of §9.2: **one rung below** what
  the app knows (v3.1, owner decision 1; before, the current rating itself). **v3.2 (m10):** a prior applies only to
  an area's **anchor** and to **own** skills; a follow always starts at the area's in-test estimate, so the follow and
  cross-area logic keep working (planPlacement, placement.ts:490, reads `opts.priors?.[k]` only for those roles).
- The start rung is the highest rung at or below the prior.
- A first test with no data keeps 950 and the cross-area discount (unchanged). A self-report is data only when it is
  "well" (SPEC-LEVEL-TEST §3.1); "new", "bit" or none is no data.

## 4. API (placement.ts)

Unchanged and compatible: `placementLesson`, `adaptPlacement`, `placementState`, `placementResults`,
`placementSkills`, `lessonSections`, `LADDERS`, `PLACEMENT_ORDER`, `placementEstimate` (kept, no longer used for
results). Question ids keep `p:<skill>:<rung>:<n>` (PlacementMeter, TopicStrip, resume work as before; an old
2.0 save resumes — its answers are replayed by rung).

New:
- `placementResults(s)` items gain `low`, `high`, `derived`, `n` (evidence to credit), `fast` (fast-K window);
  derived skills appear with `asked: 0`.
- `planPlacement(answers, order, { skipped, sung, priors })` → per-skill plan (role, start, budget, lo/hi, range)
  and the next item; `placementPlanOf(session)` for the result screen.
- `searchSkill`, `searchRange`, `rungDifficulty`, `rungAt`; constants `PLACEMENT_BUDGET`, `AGREE`, `SET_AT`,
  `EDGE`, `DERIVE_*`, `NOT_DERIVED`, `PLACEMENT_EVIDENCE`, `RECAL`.
- `placementLesson(seed, { …, priors })` stores `placementPriors` on the lesson (type `PlacementLessonDef`).
- Re-calibration (§6): `recalibration`, `skillForm`, `ratingDrift`.

## 5. After the placement: a rating that converges fast

A short placement is a range; practice must move it quickly. `rating.ts` gets two optional fields on a `set`
event (no change for any other event, nor for a set without them):

| Field | Meaning | Placement values (`PLACEMENT_EVIDENCE`) |
|---|---|---|
| `setN` | evidence credited by the set (default 6 as before; never lowers what the skill has) | anchor 6, follow / own 4, **derived 2** (stays *provisional* on the map) |
| `fast` | the next *fast* rated answers in the skill use K = 64 (provisional) instead of 24 | **8** |

So after a placement — also a re-test of an experienced player — the next 8 answers in each skill move it up to
±32 each (MAX_STEP 60 unchanged): a placement that was one rung low is corrected within one or two path steps.

**v3.1: what these ratings are.** The set ratings and the fast window move the **internal** Elo only (PM §2.6: shown
nowhere). They pick question difficulty and feed §9.1's `placedTier`. They never give an Ear level (PM §3.1: only a
passed promotion round), never count toward Ear readiness or a cold trial (PM §3.2, §3A.8), and never give XP per
answer: the placement row is kind `test` (TV §4.2), whose `applyResult` step 0b keeps the rating seeds and unlocks and
skips stats, XP, review and snapshot (it keeps the streak day, owner 2026-12-01); `xpPerCorrect` on the lesson def pays nothing. Every event of the row
carries `test` (derived from its kind), and the internal fold still reads them.

## 6. Re-calibration: more often (thresholds in `RECAL`)

| Trigger | When | Action |
|---|---|---|
| **Daily** | the first app open of a local day | rebuild the workout suggestion (§6.3); recompute `recalibration` |
| **After every session** (lesson, path step, drill, game, workout block) | `notePathResult` | recompute `recalibration`; refresh the workout suggestion; the path rebuilds as below |
| **After a placement / area re-test** | at once | path rebuild (P14 as today), workout rebuilt |

### 6.1 The path

- **Current unit** (frozen): when a skill of the unit moved **≥ 100** (`RECAL.unitDrift`) since the unit was
  frozen — `ratingDrift(ratingsAtFreeze, ratingsNow, unitSkills)` — its **unplayed** steps of that skill are
  re-chosen from the new frontier (done steps stay). Today this happens only after a placement / questionnaire.
  **v3.4:** a closed step and a step in `everTicked` (SPEC-LEVEL-TEST §6.3) count as done here: they stay in their
  unit and are never re-chosen, also in the demote rebuild (§6.2) and P14's rebuild after a placement.
- **Projected units**: redrawn whenever a frontier moved ≥ 75 (P5, unchanged) **or** `recalibration().redrawProjected`
  (a skill moved ≥ 100 from its placement after ≥ 6 answers). v3.5: projected units are recomputed by `buildPath` on
  every build (path.ts:1733) and have no earlier membership to keep; there a closed or ticked step counts as
  `'tested'` (done), as `checkStep` returns. The "stays in its unit" rule above is for frozen units only.
- **Inferred skills** (`derived`): their first step on the road is the 4-item **probe** of P6 (as for an
  unmeasured skill), so they are measured by practice before steps are skipped or ✓'d.

### 6.2 Promotion / demotion prompts

`skillForm(events, skill)` replays the skill's last 8 answers since its placement and compares them with what
the rating expected at the time (gap = mean(score − expected)).

| Prompt | Condition | Offer |
|---|---|---|
| **"You seem above this — test out?"** | gap ≥ +0.15 and ≥ 7 of the last 8 right (`promoteGap`, `promoteRight`) | the current unit's Jump-ahead test (P16); declining snoozes the skill 7 days |
| **"This seems hard — easier steps?"** | gap ≤ −0.20 and ≤ 4 of 8 right (`demoteGap`, `demoteRight`) | rebuild the current unit's unplayed steps of that skill from the new frontier (one tap; snooze 7 days) |
| ~~**Area re-test**~~ (v3.1: replaced by §9.4) | ~~≥ 2 skills of the area drifted ≥ 150 from their placement, or the area's placement is ≥ 30 days old and one of its skills drifted / is promoted~~ | §9.4 `earRetestDue`: a 2-tier gap, at most once per 30 days |

At most one prompt per session end (promotion first), never during a session.

### 6.3 The workout

`suggestWorkout` is pure; it is simply called more often: on the first open of a day, after every finished
session (the current unit's remaining steps changed), and after a placement or a path rebuild. An edited template
keeps its structure (W6/W11 unchanged); only its content is refreshed.

### 6.4 The level (v3.1: corrected to PM)

The Ear level is the highest tier with a passed promotion round (PM §3.1). A placement sets only `placedTier` and the
internal ratings (§5, §9.1); it never sets or raises a level, a rank or an "overall level" (retired, PM §8), and a
change of `placedTier` is never a level-up (PM §2.8). Derived skills keep their low internal confidence (n = 2) until
practised. (v3.0 said the overall level and the rank follow the fast-K window; that no longer holds.)

## 7. Simulation (tests/placementSim.test.ts)

Players of true level θ, each skill θ + N(0, sd), answer with
`P(right) = 0.2 + 0.8 / (1 + 10^((d − θ)/200))` (guessing floor 0.2). 100 players per cell. Error = |set
rating − truth clamped to the ladder's open ends|. Items mean / max; error measured / inferred / all.

**sd = 0 (same level in every skill)**

| θ | 2.0 items | 2.0 error | **3.0 items** | **3.0 error** (asked / inferred / all) |
|---|---|---|---|---|
| 700 | 62 / 72 | 143 | **21 / 34** | 116 / 94 / 108 |
| 1000 | 86 / 98 | 161 | **32 / 34** | 125 / 86 / 111 |
| 1300 | 111 / 121 | 146 | **34 / 34** | 125 / 97 / 113 |
| 1600 | 109 / 120 | 100 | **30 / 34** | 106 / 88 / 99 |

**sd = 100 (skills differ)**

| θ | 2.0 items | 2.0 error | **3.0 items** | **3.0 error** (asked / inferred / all) |
|---|---|---|---|---|
| 700 | 63 / 75 | 145 | **21 / 34** | 113 / 96 / 107 |
| 1000 | 86 / 99 | 159 | **32 / 34** | 127 / 125 / 126 |
| 1300 | 109 / 118 | 141 | **34 / 34** | 127 / 132 / 129 |
| 1600 | 108 / 116 | 96 | **31 / 34** | 113 / 130 / 119 |

With voice (sd = 100): 2.0 71–124 items → 3.0 24–40 (max 40). One area (sd = 100): pitch 2.0 19–33 → **5–8**
(max 8), time 2.0 11–22 → **3–7** (max 8); errors 97–150.

Reading: **~3× shorter**, never above budget, and no less accurate (the 2.0 point estimate from a staircase
to failure was noisier than it looked: one lucky or unlucky answer moved it a rung). Errors are about one rung
band (~120), biased low by design; §5 removes them within ~8 answers per skill.

Test targets (CI): full test max ≤ 34 / 40, mean ≤ 35 and < 60 % of 2.0; one area ≤ 8; mean |error| ≤ 150
(asked) and ≤ 160 (all).

## 8. Wiring (outside the engine)

1. **progress.ts** (`resultFromSession`, the placement `sets`): add `setN: x.n, fast: x.fast` to each set item
   (and to the result item type); in `applyResult`, copy `setN` / `fast` into the set `RatingEvent`. v3.4: also
   `low: x.low` (the search's `lo` rung) and v3.6 `asked: x.asked`, on the set item (progress.ts:854) and the `RatingEvent`, so the
   placed marks are derived from the synced row (§9.5).
2. **lesson.ts**: add `placementPriors?: Partial<Record<SkillId, number>>` to `LessonDef` (the engine reads it
   through `PlacementLessonDef` already). **App.tsx** `openPlacement` / `openCatchUpPlacement`: pass
   `priors` = `earPriors(…)` (§9.2; v3.1: one rung below the known rating, not the rating itself).
3. **path.ts** `placed()` / `frontierOf`: a set event with `setN === PLACEMENT_EVIDENCE.derived` counts as
   *not placed* for P6 (probe first). P2's "placement rung counts only with ≥ 3 items at ≥ 80 %" no longer
   fires (one item per rung). v3.1: a placement gives **no ✓**; the steps it proves are "Placed" (§9.5), and the
   quick check (P3) is practice that confirms them. v3.3: `checkStep`'s topic branch no longer lets a `set` lift the
   ceiling or waive the repetitions rule (path.ts:1101–1126, §9.5).
4. **App.tsx** `notePathResult` (after every session): `recalibration(p.ratingEvents, ratingsOf(p), new Date(),
   PLACEMENT_ORDER, snoozed)` (v3.1: `skillForm` still anchors on the `set` event, but counts only answers without
   `test` after it, so a later level test is never "practice since the placement") → prompt card (promote → `openTestOut(currentUnit)`; demote → rebuild unplayed
   steps); v3.1: the `retest` output is removed and the re-test card comes from `earRetestDue` (§9.4);
   `ratingDrift(foldFromMemo(p.ratingBase, events ≤ frozenAt),
   ratingsOf(p), unitSkills)` non-empty → rebuild the frozen unit's unplayed steps. Snoozes:
   `settings.recalSnooze: Partial<Record<SkillId, string>>` (7 days).
5. **Workout**: recompute the suggestion on day change and after each session / rebuild (§6.3).
6. **UI** (Lesson TopicStrip / result screen): inferred sections show "≈ from your <area> answers" instead of ✓;
   the result lists each skill's range (`low`–`high`) with the set rating; PlacementMeter needs no change (bigger
   jumps already read as *up2*; a bisect step reads as *edge*).
7. **Technique staircase** (SPEC-TECHNIQUE §13): same rule — tempo steps +15 %, +30 %, +60 % while clean, then
   one bisect take; ≤ 4 takes per family.

## 9. The Ear test under the progress model (v3.1–3.4, owner decisions of 2026-11-30; canonical)

Ear areas are SM §2.6's axes with their skills: Melody (degrees, intervals, pitch, dictation, sequences, transpose,
expression), Harmony (chords, cadences, modes), Rhythm (rhythm-dictation, timing, tempo, meter, rhythm),
Sight-reading (notes, sight, rhythm-reading), Theory (theory, form), Improvisation (improv). `earAxisOf(skill)` reads
that table (axes.ts); `absolute`, `instrument`, `timbre` and the sung skills belong to no Ear area and never place one.
**Only what was measured counts** (SPEC-LEVEL-TEST rule 9), and **any ✓ once shown stays** (SPEC-LEVEL-TEST §6.3,
carried in the synced cross-course `ax:all:ticked:8:<k>` rows).

**What syncs (v3.4).** Result rows, the settings blob and SM §4.8's `ax:` rows. The Ear `placedTier` lives in
`ax:ear:store`; the placed marks are derived from the placement rows (§9.5); `everTicked` lives in `ax:all:ticked:8:<k>`, one set
keyed by step id across courses (SPEC-LEVEL-TEST §6.3).
No Ear test state is a plain `Progress` field.

### 9.1 The Ear `placedTier` (gap G2)

The search works on rating steps; `placedTier` is a content tier (PM §3.4). The conversion is one table per area.

```ts
// The anchor rating of Ear tier t in an area: the median difficulty (the topic level's internal rating, the same
// value the path's diffOf reads) of the area's topic levels whose EAR_TIER is t; made non-decreasing over the area's
// content-bearing tiers (each anchor = max(own median, the anchor below)). Empty tiers have no anchor.
export function earTierAnchor(area: EarAxis, t: number): number | null;

// The highest content-bearing tier whose anchor is at or below the rating; null below every anchor (never snapped up).
export function earTierOfRating(area: EarAxis, r: number): number | null;

// The skills that count as asked for placement: asked > 0 and not derived, and never the tap-derived `timing` item
// (placement.ts:612–622 builds it from the rhythm-reading taps whether or not Rhythm ran). `timing` would count only
// through questions of its own in a Rhythm section; HEAD has none (PLACEMENT_DERIVED), so it never places Rhythm.
const placesArea = (x: PlacementResult) => x.asked > 0 && !x.derived && x.skill !== 'timing';

// The rating the test set for the area: the median (lower middle) of its placing skills' set ratings, and the number
// of answers behind it. Null when no skill of the area places.
export function earAreaSetRating(results: PlacementResult[], area: EarAxis): { r: number; answers: number } | null;

// skills: the lesson's placementSkills; skipped: the skills whose sections were skipped (both from the session,
// because placementResults drops skipped and unmeasured skills, placement.ts:607).
// Per Ear area of `skills`:
//   - a placing skill -> { t: earTierOfRating(area, r) (number | null), steps: answers }, handed to
//     SPEC-LEVEL-TEST §4.4's placedRecord, typed { t: number | null; steps } (v3.5, M6). t === null (below every
//     anchor): nothing is written on a first test; a prior (migrated / self) becomes `gone`; a test / n1l record
//     becomes `gone` only from >= 2 answers, else it is kept.
//   - no placing skill (every skill skipped, unmeasured, derived or tap-derived) -> NOT_TESTED: the record is kept.
// Areas outside `skills` are not in the result.
export function earPlacedTiers(results: PlacementResult[], skills: SkillId[], skipped: SkillId[]): Partial<Record<EarAxis, { t: number | null; steps: number }>>;
```

- **Inferred skills never raise it:** derived skills (§3.5) and the tap-derived `timing` are left out.
- **A skip never lowers:** a skipped section asked nothing, so an area of skipped skills is `NOT_TESTED`.
- **Below every anchor:** no record (the area stays unplaced). An Ear area's first tier is L0 in every area of PM §3.4,
  so this is rare, but the rule is the instruments' one.
- **Ratings stay proposals for tiers** (Ear-MAP-1): the anchors only convert the test's internal ratings into a
  starting tier; they never assign a tier to a topic level. `EAR_TIER` stays the audited source.
- **Written** at the end of a finished Find my level with ≥ 1 non-skipped answer, in `ax:ear:store` with
  SPEC-LEVEL-TEST §4.5's record (`src: 'test'`, `at` = the row's `completedAt`, `base` = the previous record's `at`) and
  merge (`mergePlaced`: test = gone > n1l > migrated = self, then time, with the N1L `base` exception). A Find my level left
  before its end writes nothing (TV §4.2 step 5).
- **Not a level:** the Ear level still comes only from a passed round (PM §3.1). `placedTier` sets where Ear practice
  enters, the placed section's current unit (lag 0 until the first measured take, DA §3.2, §3.6) and the hollow
  marker (PM §5.0). The result screen shows "<AxisName> · Placed: Level N" (`placedLabel`, SPEC-LEVEL-TEST §4.6, with
  its kept and not-placed copy); Level 0 renders "Placed: First steps" / "שיבוץ: צעדים ראשונים".

### 9.2 Priors: one rung below what is known (owner decision 1)

```ts
// One rung below a rating, on the skill's own ladder (rungs 1..M; rung 1 stays 1).
const below = (k: SkillId, r: number) => rungDifficulty(k, Math.max(1, rungAt(k, r) - 1));

export function earPriors(p: Progress, seededTier: Partial<Record<EarAxis, number>>, report?: SelfReport): Partial<Record<SkillId, number>>;
// Per skill k of an Ear area a, the highest of the NON-NULL known values:
//  - its current internal rating when evidence(r) === 'measured';
//  - earTierAnchor(a, t) for t = the max of the non-null values among: the Ear level of a (only when a round was
//    passed), placedTier of a when isMeasured (test / n1l), seededTier[a] (PM §3A.4);
//  - only when all of these are null (priors, v3.4): earTierAnchor(a, placedTier) for an isPrior record
//    (migrated / self / teacher, TV v32), else earTierAnchor(a, 2) when report === 'well' (SPEC-LEVEL-TEST §3.1).
// All null: no prior. prior[k] = below(k, known).
// The engine uses a prior only for an area's anchor skill and for own skills (§3.6); follows start at the area's
// in-test estimate.
```

- **The seeded test** (PM §3A.4): the prior is the tier's anchor rating minus one rung, by the same `below`.
- **A first test with no data** (no measured rating, no passed round, no measured or prior `placedTier`, no seed, no
  "well") keeps 950 (`FIRST_PRIOR`) and the cross-area discount: unchanged. An absent Ear level is never read as 0.
- The priors are taken once, when the lesson is built (`placementPriors`), so a test never moves its own start.

### 9.3 What the Ear test writes (gap G5)

| | Find my level (full, domain, area re-test or catch-up) |
|---|---|
| An answer | one placement question; never a practice answer, a cold trial or readiness evidence (PM §3.2, §3A.8); the five-answer practice day is skipped (A-PM-3 step 4b); clock kind `test` (TV §4.2 step 6) |
| The row | one row at the finish, only with ≥ 1 non-skipped answer (every section skipped: no row): lesson `placement`, session `testSessionId('ear', true)` (course always `ear`), kind `test`, `xp` 0, no `durationMs` (TV §4.2 step 5). **v3.4: its set items carry `low`** (the search's clamped `lo` rung, §9.5; `PlacementResult.low`) **and, since v3.6, `asked`**, copied into each `set` `RatingEvent`. `applyResult` step 0b keeps `history`, `lessons`, the rating seeds (`setN`, `fast`, `low`, §5) and `placementUnlocks`, and skips stats, XP, review, snapshot and the badge fields (it keeps the streak day, owner 2026-12-01); every event carries `test`. It derives `testsAt.ear` and the placed marks (§9.5) |
| XP | one `test-xp` row, 20 XP, session `testxp-ear-<yyyymmdd>`, only with ≥ 1 non-skipped answer and `lastTestXpAt.ear` (ISO) absent or ≥ 30 days old (D18 as amended, A-LT-B-2). Domain tests, area re-tests and catch-ups are finished Find my levels too, so they pay inside the same window, never twice. Every section skipped: nothing |
| Placement | §9.1 `placedTier`, the internal ratings (§5) and the path rebuild (§6, which keeps ticked steps), only with ≥ 1 non-skipped answer; never a level, a ✓, a badge, a practice day, a session, minutes, Momentum or a quest |

### 9.4 Re-tests (owner decisions 4 and 5; replaces §6.2's "Area re-test")

```ts
// SPEC-LEVEL-TEST §5.3's RETEST (gap 2 tiers, 30 days), with the Ear practice tier.
export function earPracticeTier(p: Progress, area: EarAxis): { up: number | null; down: number | null };
// current = the median of the area's skills' internal ratings, over skills with >= RECAL.minAnswers practice answers
//           (no `test`, no `set`) since that skill's last `set` event; null when no skill has.
// up   = max of the non-null values of: the Ear level of the area (a passed round), earTierOfRating(area, current)
// down = earTierOfRating(area, current) (null when current is null or below every anchor)
export function earRetestDue(cs: CourseStartState | undefined, p: Progress, today: string): EarAxis[];
// = SPEC-LEVEL-TEST retestDue for course 'ear' (durable testsAt.ear / lastTestXpAt.ear; retestOfferAt written when the
//   card is answered, max-merged), over the Ear areas whose record is test, n1l or migrated (live).
```

- **The internal Elo as a reader:** `down` and `up` read the internal ratings and show nothing; the card names only the
  area. `earPracticeTier` is one of PM §2.6's internal readers (relay line). Ear current form (EI §4.4) may replace
  `current` once it is built; the rule stays the same.
- **The card** offers the area re-test: `placementLesson(seed, { skills: <the area's skills>, priors: earPriors(…) })`
  (lesson id `placement`, so it is a `test` row and pays per D18). It names the area with the largest gap (ties: the
  axis order), with "and {k} more" / "ועוד {k}". Copy: en "Your answers in <AxisName> have moved past where the check
  placed you. A new check takes about 3 minutes." (down: "<AxisName> seems harder than where the check placed you. A
  new check can place you better.") · "Check now" / "Not now"; he "התשובות שלכם ב־<AxisName> התקדמו מעבר למקום שהבדיקה
  שיבצה אתכם. בדיקה חדשה לוקחת כ־3 דקות." (down: "<AxisName> נראה קשה יותר מהמקום שהבדיקה שיבצה. בדיקה חדשה תשבץ
  אתכם טוב יותר.") · "לבדוק עכשיו" / "לא עכשיו".
- **Window:** `testsAt.ear` and `lastTestXpAt.ear` absent or ≥ 30 days old, and `courseStart.ear.retestOfferAt`
  absent or ≥ 30 days old; `retestOfferAt` is written on "Check now" or "Not now", never on show, and the settings
  merger keeps the later time (SPEC-LEVEL-TEST §5.3). A missing `CourseStartState` reads as `{}`.
- **What a re-test may change:** `placedTier` of the areas it asked (lowering a test / n1l record only from ≥ 2 answers
  in the area; a prior always replaced), the internal ratings (a new `set`, §5) and, through its row, the re-tested
  skills' placed marks (§9.5). **Never** the Ear level, a passed round, readiness, a closed step or a ✓: every ✓ shown
  before the re-test is in `ax:all:ticked:8:<k>` on every device and stays, even when the new `set` lowers the rating under
  `checkStep`'s thresholds; and the rebuild keeps ticked steps in their units (§6.1). A lowered `placedTier` lowers
  entry (SPEC-LEVEL-TEST §14 A-LT-H2-1). Ear has no `drillStart`.
- **Removed:** `RECAL.retestDays`, `RECAL.retestDrift` and `Recalibration.retest` (placement.ts:644–646, :702, :716,
  :725). `drifted`, `redrawProjected`, `promote` and `demote` stay: they re-plan the path and the unit (§6.1–6.2) and
  offer no test.
- **The first offer** of the Ear test stays `offerDue` (courseStart.ts:219), and PM §3A.4's check card is unchanged.

### 9.5 The path: "Placed" Ear steps, never a ✓ from the test (gap G3)

- **Derived from rows, never stored.** `earPlaced: Record<StepId, { skill: SkillId }>` is derived by `applyResult`
  (class `'rebuilt'`, over all server rows) from placement rows. Per skill, the rows are read oldest first; a row counts
  for the skill only when the skill **places** in it (its set item has `setN` ≥ `PLACEMENT_EVIDENCE.follow` and is not
  `timing`); a row where it was derived, absent or skipped leaves the marks as they are. A counting row:
  - **adds** marks: only from a set item that passed a rung, `correct === true` (progress.ts:854, `correct: x.passed >
    0`); a topic step of the skill is marked when its difficulty is ≤ that item's `low`, the search's `lo` rung (the
    highest passed rung, clamped below the lowest miss, placement.ts:381: "a bit lower is fine", accepted; round 5
    m13). There are no virtual rungs: the `low` of a search with no pass is never read;
  - **lowers or removes** the skill's marks (the set becomes exactly what this row marks, possibly none) **only when
    the skill had `asked ≥ 2` in that row** (round 5 m4; the same ≥ 2 rule as `placedTier`, §9.1); with one answer it
    may only add.
  Set items gain `low` and `asked` (§8 item 1). Rows without `low` (before this build) give no marks. A rebuild from
  server rows alone reproduces them. `PathFacts.placedBy` for Ear reads `earPlaced`.
- **The mark day** of a step is when it was first placed (SPEC-LEVEL-TEST §6.1, `ax:all:marks:8:<k>`); a re-test never
  re-stamps it, and no rule reads it.
- **`checkStep`'s topic branch** (path.ts:1086–1126) runs in SPEC-LEVEL-TEST §6.2's one order:
  0. **closed:** the area's Ear level ≥ the step's tier, or the step closed by its own record (PM §5.1) (round 5 m8);
  1. **a step in `everTicked`** (the cross-course set `ax:all:ticked:8:<k>`, keyed by `tickKey`: catalogue topic ids course-free, unit-scoped ids (any `u<n>` segment: `check:u<n>`, `review:u<n>`, `game:u<n>:<game>`, practice `…~u<n>p<k>`) course-qualified, SPEC-LEVEL-TEST §6.3) returns `'tested'`
     with its reason (the withdrawal rules :1097, :1119 show "refresh" instead of removing it);
  2. **the quick-check ✓, its own branch before the rating rules** (round 5 M3): a step in `placedBy` with **any**
     `pquick` row of this step (session id `step-pquick-<stepEnc>-<ts36>`, the step id with `.` for `:`, TV v32.2 §4.2.0, `stepOf` class `[a-z0-9.~-]`,
     SPEC-LEVEL-TEST §6.2 and A-LT-TV-3: a quick
     check opened while the step was placed) whose **question items** are **all right at the first try**
     (`items[].correct`; topic sessions allow 2 attempts, topicKit.ts:96, and a second-try answer does not count). The
     question items are the row's items whose id is `` `${sessionId}:${q.id}` `` with **no `:mem` / `:timing` suffix**
     (round 6 M2): `resultFromSession` (progress.ts:794–840) appends a `:mem` item per sung-sequence question and a
     `:timing` item per rhythm-read question, which never count here. **The question items must number exactly the
     row's `total` (every question answered), at least 2, all first-try right** (round 7 M2): the check is built fitted
     to the learner's range and topped up to 3 questions from the same step (`quickCheckLesson`, SPEC-LEVEL-TEST §6.2),
     so `total` is 3, or 2 where fewer can ever fit (with fewer than 2, no quick check is offered). The step then returns
     `'tested'` with "✓ because: {n} right in a quick check" / "✓ כי: {n} נכונות בבדיקה קצרה". A failed check may be retried; a later passing
     one counts. A `quick` row (an unplaced step's offer, :1104) or a `step` session cut at 3 answers never counts. It
     ignores the P, ceiling and repetitions rules. **Read from the synced rows**, not from the 100-row `history`:
     `quickPassed` is derived by `applyResult` over all server rows (A-LT-TV-2), and the session-end handler writes the
     tick into `ax:all:ticked` from the row it just wrote (SPEC-LEVEL-TEST §6.3);
  3. **placed:** a step in `placedBy` returns the new `CheckVerdict` state **`'placed'`** unless the rating rules
     (step 4) give `'tested'` **and the step has an own answer** (round 6 M3, `ownAnswered`): a miss, a failed quick
     check, one own answer, or a ✓ from free practice alone never ends it; it stays hollow and skipped, with "Quick
     check" as its action, or "Practise" when no quick check can be built (`quickCheckLesson` returns null), decided when
     the path renders with a seed from the step id and its `pquick` count, no day (SPEC-LEVEL-TEST §6.2; App.tsx:2017 opens `pquick` only then);
  4. **otherwise the rating rules**, amended:
     - `placed(events, skill)` (the last non-derived `set`) no longer lifts the P2 ceiling (`h = max(ev.h, pl.r −
       100)`, :1107 → `h = ev?.h ?? 0`) and no longer waives the repetitions rule (`if (!pl && …)`, :1110 → `if (!ev
       || ev.n < 3 || ev.sessions < 2)`);
     - the strings "✓ from your level test" / "✓ ממבחן הרמה" (:1123–1124) go;
     - the existing "quick check" offer (:1104) stays for unplaced steps (mode `quick`).
- **An own answer** on a topic step is a non-`test`, non-`set` item of a result row whose `stepOf(sessionId).stepId`
  is this step (SPEC-LEVEL-TEST §6.2). **It is used for exactly two things** (round 6 M3, coordinator decision): (a)
  ending a Placed state (step 3) and (b) the `pquick` pass (step 2). **The rating rules of step 4 keep reading the
  sub-skill evidence as they do today**: free topic practice (`openTopic`, no `step-` id) and practice on other steps
  of the same sub-skill still tick unplaced steps, and still count toward a placed step's ✓ once that step has an own
  answer.
- The status, its copy ("Placed · answer to confirm" / "שיבוץ · ענו לאישור", action "Quick check" / "בדיקה קצרה"),
  skipping (`nextStep` and `nextForBlock`), the seal and confirmation are SPEC-LEVEL-TEST §6.2.
- A placement never writes `PathFacts.tests` (that stays for unit test-outs, P16).

### 9.6 Migration (local; no users, no notices)

1. **The old Ear placement becomes `placedTier`** (PM §10.1 step 2), from the latest placement per skill: the
   latest `placement` row's `set` items when the row is still in `history`, else the latest `set` `RatingEvent` of each
   skill (they carry `setN`). Per area `earTierOfRating(area, earAreaSetRating(…).r)`, reading `setN ≥
   PLACEMENT_EVIDENCE.follow` as asked and `setN === PLACEMENT_EVIDENCE.derived` as derived, skipping `timing`; sets
   without `setN` (2.0 placements) count as asked. An area with no placing skill, or below every anchor, gets no record.
2. Written as `{ t, src: 'migrated', at: <that set's time> }`: **a prior** (SPEC-LEVEL-TEST §3.1, §4.5); every class
   beats it and the first real Ear test replaces it from any number of answers.
3. **Path:** old placement rows carry no `low`, so they give no placed marks (§9.5) and no mark days; the steps they
   would mark are ordinary steps. The ticked rows are seeded at the build's first start (SPEC-LEVEL-TEST §12 step 3); the topic ✓s shown from then on stay. HEAD's "✓ from your level
   test" steps that have no other ✓ reason show as ordinary steps from this build on (no users, no notice).
4. **Snoozes:** `settings.recalSnooze` stays (promote and demote prompts); old re-test snoozes are dropped.

### 9.7 Guard tests (fixtures)

| Fixture | Asserts |
|---|---|
| `pl-ear-anchor-monotone` | per Ear area, anchors exist exactly on content-bearing tiers and never decrease |
| `pl-ear-placed-tier-from-rating` | placing skills set around each anchor → `placedTier` = the highest tier with anchor ≤ the median |
| `pl-ear-below-first-anchor-no-record` | a set rating below every anchor: nothing written on a first test; a re-test of a `test` record with ≥ 2 answers writes `gone`, with 1 keeps it |
| `pl-ear-derived-never-raises` | a derived skill set high changes no `placedTier`; an area with only derived skills → `NOT_TESTED` (unchanged) |
| `pl-ear-timing-from-taps-not-rhythm` | Rhythm skipped, rhythm reading asked: Rhythm `NOT_TESTED`; Rhythm run: `timing` still not in its median |
| `pl-ear-skipped-area-unchanged` | every skill of an area skipped on a re-test: the area's record and `src` unchanged |
| `pl-ear-retest-lowers-only-from-two` | a re-test lower than a `test` record from 1 answer in the area keeps it; from 2 lowers it |
| `pl-ear-first-test-replaces-migrated` | a `migrated` seed T4, then a first real Ear test with 1 answer in the area proving T1 → `{ t: 1, src: 'test' }`; below every anchor → `gone`; a `teacher` T3 start (TV v32) likewise replaced by the first Ear test, and a `teacher` start arriving after a `test` record never replaces it |
| `pl-ear-mark-day-first-placed` | a step placed on day D1, re-tested on D2 with the same mark: its mark day stays D1; no rule reads it |
| `pl-ear-seed-anchor-minus-rung` | a §3A.4 seeded t → the area's anchor skill starts at `rungAt(anchor(t)) − 1` (1 at the bottom) |
| `pl-ear-retest-prior-one-below` | measured rating r → prior one rung below r; a passed round or a measured `placedTier` only → anchor minus one rung; a `migrated` record only → its anchor minus one rung; nothing → no prior (950), never `earTierAnchor(a, 0)` |
| `pl-ear-priors-anchor-only` | with priors for every skill, follows start at the in-test area estimate and later areas keep the cross-area discount |
| `pl-ear-retest-offer` | up ≥ placed + 2 → offered; down ≤ placed − 2 → offered; gap 1 → not; inside 30 days of `testsAt.ear`, `lastTestXpAt.ear` or an answered card → not; `n1l` and `migrated` records are offered; a `gone`, `self` or `teacher` record never; the card stays until answered; `Recalibration` has no `retest` |
| `pl-ear-window-past-100-rows` | a Find my level and its award followed by 120 rows within 30 days: no card, no second award |
| `pl-ear-retest-never-lowers-level` | a lower re-test lowers `placedTier` only: Ear level, rounds, readiness, closed steps unchanged; every rating-derived ✓ and unit test-out ✓ shown before it is still shown, on the same device and on a second device after sync; **after the rebuild (§6.1, §6.2, P14) every previously ticked step is still in its unit** |
| `pl-ear-no-tick-from-set` | a placement plus one right or wrong own answer on a step: still `'placed'` (never worse, never ✓ from 1 answer); no "✓ from your level test" string anywhere |
| `pl-ear-placed-then-practised` | test, then a same-day `pquick` 3 of 3 → `'tested'` with the quick-check reason, also when P < 0.85 after a lower re-test; an unplaced `quick` earlier the same day is ignored; a `pquick` 2 of 3, then a later `pquick` 3 of 3 → `'tested'`; a `pquick` with a second-try answer → not; a rhythm-echo `pquick` 3 of 3 with a sloppy tap precision (its `:timing` items false) → `'tested'`; a sung-sequence `pquick` 3 of 3 (with `:mem` items) → `'tested'`; a narrow-range learner on a placed `sight` sing-seq step whose first draw holds a too-wide line gets a check topped up to 3 fitting questions, 3 of 3 → `'tested'`; a topic where only 2 can fit gives a 2-question check, 2 of 2 → `'tested'`; the quick-check action (App.tsx:2017 → `pquick`) shows while placed; the pass survives 120 later rows |
| `pl-ear-placed-from-rows` | a rebuild from server rows alone reproduces `earPlaced`; a later row in which the skill places with `asked ≥ 2` replaces only that skill's marks; with `asked` 1 and its answer missed, the marks stay (it may only add); a later row in which the skill was derived leaves them; a row without `low` gives none |
| `pl-ear-test-row-and-xp` | one `placement` row `test-ear-c-<ts>` with `xp` 0 and `low` on its set items; one `testxp-ear-<day>` 20 XP row; a domain re-test 10 days later writes its row and no XP; every section skipped → no row, no XP, no placement; flagged events never reach `practiceEvents()` (with SPEC-BADGES B6 (a), (e) and `badges-test-xp-award`) |
| `pl-ear-placed-steps` | steps at or below a placing skill's `low` → placed; a derived skill's steps → none; **every item of a skill missed → no marks, also on the steps under the virtual rung** (`topic:basics-highlow:1–2`, `topic:octave:1`, `topic:rhythm-echo:1–2`, `topic:swing-ratio:1`, `topic:note-reading:1`, `topic:basics-contour:1`); no `tests` entry; skipped by `nextStep` and `nextForBlock` |
| `pl-ear-placed-own-answer-per-step` | practice on a harder step of the same sub-skill, in one or in 2 sessions, leaves the placed steps `'placed'` and unticked while they have no own answer; once a placed step has one own answer and the rating rules give `'tested'` (from that sub-skill evidence) → `'tested'`; an **unplaced** step of the sub-skill is ticked by the same 2-session practice, as today; a passed quick check on one step ticks only that step |
| `pl-ear-own-answer-carrier` | `stepOf` parses `step-<mode>-<stepEnc>-<ts36>` and decodes `.` → `:` (the id holds no `:`); two `step` sessions of one step count as 2 sessions in `subEvidence` (TV `tv-step-session-sessions-count`); free topic practice of the same topic and level does not count; a `step` session cut at 3 answers is not a quick check; a `quick` row of an unplaced step does not count; the parse survives `rebuildProgress` from server rows |
| `pl-ear-copy` | the card and the step line say "answer" / "check", never "play"; `placedLabel(0)` "Placed: First steps" |
| `pl-migrate-ear-placed-tier` | an old placement row → `placedTier` per area, `src: 'migrated'`; a 2.0 set (no `setN`) counts as asked; `timing` skipped; no placed marks from old rows |
| `pl-migrate-ear-from-set-events` | the placement row gone past the 100-row window: the seed comes from the `set` events |
| `pl-migrate-ear-never-overwrites-test` | a device seeding `migrated` after another device's Ear test: after sync, the `test` record holds |
