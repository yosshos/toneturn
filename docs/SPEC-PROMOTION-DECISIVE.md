# SPEC-PROMOTION-DECISIVE v0.1 (2026-12-19): no promotion round when the practice evidence is decisive

Doc status: draft — owner decision proposal (pass rules are frozen; this spec asks to change one); spec-check Steps 0–2 done, red team pending (2026-12-19)

**Owner request (2026-12-18).** Promotion rounds often repeat evidence the learner already gave. When someone succeeds decisively, for example 100 % on a technique topic, the app should give the credit at once and say he passed, the way a piece counts after one clean run. Maybe a sub-area rises on a demonstration, like Repertoire; a whole area may still need a round; a round only when the success is borderline.

**Proposal in one paragraph.** A cold-takes area skips its promotion round at tier t when its ready evidence is **decisive**: every session check of every exercise it has passed at tier ≥ t is clean (100 %, no "almost" and no "not") over the last `RECORD_WINDOW` checks, those exercises could make a round on their own, and the checks are recent. Then `promote()` promotes t at once, as it does for Repertoire. Anything less is **borderline**, and the round is served exactly as today. Sub-areas already rise on the tier test with no round (§3), so they need no change. Fresh-items, unseen-blocks and Ear keep their rounds (§4).

---

## 1. What exists today (read from the code)

- `promote()` (src/engine/promotion.ts) is the only path from ready to level. Every area except Repertoire and Études needs a round in a **later session** than the one in which t became ready (`tryGate`). `roundKindOf` returns null only for `repertoire` and `etudes`, and their `promote()` input says `noRound`.
- The cold-takes round is 3 cold takes of 3 different passed exercises at tiers ≥ t (≥ 1 at exactly t, ≥ 2 keys where keyed), with ≥ `ROUND_CLEAN` (2) clean and none `not` (`roundPasses`, `validComposition` in areaRound.ts).
- The evidence a round repeats is already stored per item. `coldRecord(st, target)` (ladder.ts) lists one **session check** per session: the first cold take, a take after one light warm-up, or a measuring take, at ≥ `PASS_SHARE` of the target, misses included. Round takes are cold takes, so they are in this record too (`cold[].rid`).
- The one-session pass already uses a "spotless record" bar: the last ≤ `RECORD_WINDOW` (6) checks all clean (`shareOk(…, ONE_DAY_SHARE = 1)`). This spec reuses that bar at area level. It adds no new threshold.
- **Piano sub-area levels have no round.** `subCore` / `subLevel` (progressView.ts) are `axisRankStageA` on the sub-area's exercises, high-water null, and never call `promote()`. The Drills tree and the By-key marks show them (`row.subs`). Only the area row goes through the round.

## 2. The rule

### 2.1 Decisive at t (cold-takes areas)

Tier t ≥ 1 of a cold-takes area is **decisive** at time `now` when all of the following hold:

| # | Condition | Reuses |
|---|---|---|
| D1 | t is ready (§2.3 items 1–3 of SPEC-AREA-MEASURE, the D1 key gate included) **on item passes alone**. Records by average (`avg`), transfer (`xfer:`), also-records and cell passes do not count toward D1–D3, because they have no session checks | `axisRankStageA`, `keyGatedReady` |
| D2 | **Round-shaped breadth.** The item-passed exercises at tier ≥ t could compose a cold-takes round: `composeColdRound(cands, t, …) !== null` (≥ 3 exercises, ≥ 1 at exactly t, ≥ 2 keys where keyed; Technique from any sub-area; Comping's band take where §3.8 asks for one) | areaRound.ts |
| D3 | **Spotless, on every passed exercise.** For **every** item-passed exercise of the area at tier ≥ t, not a chosen subset: each of its items (key × hand) has its last ≤ `RECORD_WINDOW` session checks all clean, and the exercise's checks lie in ≥ 2 counting sessions (`sessionKeyOf(...).counts`) | `coldRecord`, `RECORD_WINDOW`, `ONE_DAY_SHARE` |
| D4 | **Recent.** The newest check of each of the ≥ 3 exercises D2 uses is within `DECISIVE_FRESH_DAYS` = 60 days of `now`. **[guess]**: SPEC-AREA-MEASURE §2.6's refresh trigger. Calendar time is allowed here because it measures forgetting | new constant |

Notes:
- D3 covers **all** passed exercises at ≥ t, so a learner cannot cherry-pick. A miss anywhere at that tier, a failed round take included, is a check in some item's window. It blocks the decisive path until 6 clean checks of that item push it out, which is ≥ 6 sessions. That is longer than the first retry wait (3), so a failed round is never undone faster by this route.
- D3 is checked per **exercise** across its keys. A strong player who passes a new key by the margin (one session) keeps the decisive path, because the exercise's checks span sessions. This is the owner's own 2026-12-08 case: 9 keys, each clean at ♩133–160 against ♩83, on different days.
- No later-session condition. The decisive path is the round-free path, as for Repertoire.

### 2.2 In the engine (one path, no second layer)

- `PromotionIn` gains `decisive?(t: number): boolean`. `passedRound` treats `decisive(t)` like `noRound` for that tier (`passed: true`). `roundCountsNow` returns false for a decisive tier, so the planner never serves its round.
- The rule lives in one pure function, `decisiveAt(t, ev)`, in promotion.ts. progressView.ts builds `ev` from the items it already reads for `coldTakesOf` and `stageAPasses`. No new store or row is added. The promoted level persists as `rankHW`, as every promotion does.
- `LevelUp` (progressModel.ts) gains `by?: 'practice' | 'check'`. The level-up moment and the level history read it (§5).
- Grep proof for the build: `noRound` stays on Repertoire and Études only (rrOneLayer `promote({… noRound: true` count = 2). `decisiveAt` is called only inside `promote()` and `roundCountsNow`.

### 2.3 Borderline = the round as today

Ready but not decisive means the round is offered exactly as now: the same kind, composition, pass rule, retry wait, `RETRY_FLOOR_H` and fresh-evidence rule. Nothing about the round changes, and no pass rule constant moves. Decisive can still arrive later, before a round passes, once practice turns spotless (D3). The first of the two paths to happen promotes.

## 3. Sub-area vs whole area

| Level | Today | Proposed |
|---|---|---|
| Piano sub-area (Scales, Arpeggios, Independence, Solo-piano parts, …) | the tier test is the level, no round (§1) | **unchanged**: this is already "a sub-area rises like Repertoire on a demonstration" |
| Guitar, bass and drums sub-areas | not shown as levels (piano only, `PianoSubId`) | when they get shown levels, the same rule as piano (Q4) |
| Whole cold-takes area (Technique, Harmony & voicings, Solo piano, Lines & harmony, Coordination, Grooves, Fills & form, Comping, Time, Touch, improvisation on the drill route, voice drill areas when M5 wires them) | round always | round only when borderline (§2) |
| Repertoire, Études | no round | unchanged |

## 4. Areas left out, and why

- **fresh-items** (By ear, Sight-reading): the round samples **unseen** material. That is the only guard against memorised items, and practice on known items cannot show it. Keep it.
- **unseen-blocks** (Improvisation from Level 2 on a block route): the round is in held-out keys, which is a transfer test that practice evidence does not contain. Keep it.
- **ear-sprt** (Ear): the SPRT already stops early on strong evidence (that is its decisive path). n/a.
- **Refresh** (§2.6, after 60 days away): unchanged. D4 already stops decisive credit from old checks.

## 5. What the learner sees

- **Level-up moment, decisive path**, one line:
  en "Level 3 · passed on your practice: every check was clean."
  he "רמה 3 · עברת על סמך האימון: כל הבדיקות היו נקיות."
- **Borderline:** today's row line is kept: "Level 3 ready · a 2-minute check confirms it" / "רמה 3 מוכנה · בדיקה של 2 דקות מאשרת אותה". No new wording. It never says "borderline" or "not decisive".
- **Level history** (the area sheet), one tag per level with a legend under the list:
  "On practice: every check at this level was clean · By check: a 2-minute check confirmed it"
  "באימון: כל הבדיקות ברמה הזאת היו נקיות · בבדיקה: בדיקה של 2 דקות אישרה אותה"
- No new screen and no new component. The line goes inside the existing level-up moment and the area sheet. When built: Hebrew and English screenshots at 390 px (and 320, since the line is long), checked for wrapping and RTL order. Each number stays outside any isolate holding a list.

## 6. Adversarial simulation (real functions)

Throwaway sim `scripts/promoDecisiveSim.tmp.ts` (not committed). It uses the real `itemPass`, `coldRecord`, `RECORD_WINDOW`, `readyAtOf`, `promote`, `roundCountsNow`, `roundPasses`, `recordTries`, `closedRecords` and `sessionsOf`. Only `decisive()` is new, written as D1–D3 (D4 is moot in a 40-session run).

**Setup.** One tier (T3), 4 exercises in 2 keys. One session a day: each exercise gets a cold first take, then 3 working takes (clean p + 0.15). The round is served at session start whenever `roundCountsNow` holds. A take is clean with probability p, and the rest splits evenly between almost and not. N = 1000 learners per profile, horizon 40 sessions.

**Limits of the model.** p is the same on every exercise, takes are independent, there is no measuring path and only one tier.

| Profile | ready | promoted, today | promoted, proposed | via decisive | median sessions ready → level, today / proposed | rounds per learner, today / proposed |
|---|---|---|---|---|---|---|
| lucky p = 0.3 | 59 % | 17.5 % | 17.5 % | **0.0 %** | 5 / 5 | 1.43 / 1.43 |
| lucky p = 0.5 | 100 % | 77.5 % | 77.5 % | **0.0 %** | 5 / 5 | 2.40 / 2.40 |
| lucky p = 0.7 | 100 % | 96.3 % | 96.3 % | 1.1 % | 1 / 1 | 1.72 / 1.70 |
| strong p = 0.9 | 100 % | 100 % | 100 % | 27.0 % | 1 / 1 | 1.17 / 0.85 |
| strong p = 0.97 | 100 % | 100 % | 100 % | 67.6 % | **1 / 0** | **1.05 / 0.34** |
| learner 0.3 → 0.95 | 100 % | 100 % | 100 % | 0.6 % | 1 / 1 | 1.15 / 1.14 |
| memoriser 0.5 → 1.0 | 100 % | 100 % | 100 % | 0.7 % | 1 / 1 | 1.00 / 0.99 |
| returner, 14 days, −0.3 | 100 % | 99.8 % | 100 % | 27.7 % | **5 / 1** | 1.67 / 1.21 |
| returner, 90 days, −0.5 | 100 % | 99.6 % | 100 % | 28.0 % | 5 / 5 | 1.94 / 1.41 |

**Gates (spec-check §2):**
- p = 0.3 promoted ≤ 0.4: **pass**, unchanged at 17.5 %.
- p = 0.5 promoted ≥ 0.75: **pass**, unchanged at 77.5 %.
- The memoriser is no faster: **pass** (0.7 % decisive). In drill areas the material is practised by design, and the decisive path adds no material. Fresh-material areas are excluded (§4).
- A genuine learner is not slowed: **pass**. The proposed rule only removes rounds, so no profile is ever later.
- Lucky learners never reach the decisive path at p ≤ 0.5: 0 of 2000.

**Looser variant, for Q2.** Requiring only the last 3 checks (`RECORD_MIN`) instead of 6 lets 3.0 % of p = 0.5 and 19 % of p = 0.7 learners take the decisive path. It gives the same p = 0.3 result and 62 % decisive at p = 0.9. The recommendation is 6: it is the bar the one-session pass already uses.

## 7. spec-check

**Step 0 (resolution gate).** `churn.py 7`:
- no constant re-tuned twice;
- 12 of 966 commits re-opened a rule;
- 32 re-ran sims or goldens;
- verdict "diminishing returns likely".

The three numbers:

1. **Learner-facing delta.** A decisive learner gets each level about 1 session earlier (median 1 → 0) and plays about 0.7 fewer 2-minute rounds per tier (1.05 → 0.34 at p = 0.97). Over about 8 areas × 8 tiers, that is roughly 45 rounds (about 90 minutes) and up to about 45 one-session waits for a strong player. A returner gets the level before a break instead of after it (median 5 → 1 sessions).
2. **Cost.** About 3 agent-hours: one pure function, one `PromotionIn` field, one `LevelUp` field, two lines of copy, and about 7 test files (§8).
3. **Safety net.** Yes. Spaced review re-checks every passed item, the borderline round stays, and levels never fall.

Real data: the DB has **no instrument round records at all** (0 rows `ax:*:log:round:*`), and the owner's current Technique has no rank yet. There is no failure-rate evidence either way. By Step 0 alone (delta about 1 session per tier, a net exists, only sims), the answer would be "freeze". The reason to build is the owner's explicit product decision, not a sim result (Q1).

**Checklist** (n/a items say why):
1. Evidence unit: the item's session checks (`coldRecord`), clean = `verdictOf` clean at ≥ `PASS_SHARE` of the target, per §3.2's level row. Unchanged.
2. Pass rule: D1–D4. Spread is counted in sessions (D3's ≥ 2 counting sessions); calendar time is used only for forgetting (D4).
3. Memory vs skill: drill areas only, and fresh-material areas are excluded (§4).
4. One engine: `promote()` / `roundCountsNow` only (§2.2).
5. Ready → round → level: unchanged for borderline. Decisive gives ready → level. Retry: §2.1 note 1. Refresh: unchanged.
6. Challenge rises: unchanged. Promotion can only come sooner.
7. Courses: keys, guitar, bass, drums (cold-takes areas); voice when M5 wires it; Ear n/a (SPRT).
8. Modules: every module that writes item checks feeds D3 (key session, By topic, daily workout blocks, licks, Encore, the round itself). Piece coach, level test, My song and games write no area checks, so they are n/a, as today.
9. Inputs: MIDI and mic as the item pass counts them; Touch is MIDI only (§2.8), and "not measured" is unchanged.
10. Day 1: Level 0 has no round already, so nothing changes.
11. Returner: decisive credit given before the break stays. After 60 days D4 stops old checks, and the refresh is unchanged.
12. Strong player placed high: placement writes no checks. His first spotless takes at the placed tier promote without a round.
13. Teacher view: the same `LevelUp.by` tag. No new field on the server.
14. Offline / reload / two devices: `decisiveAt` is pure, on merged item states. The promoted level persists as `rankHW`.
15. Gaming: cherry-picking is blocked by D3 (all passed exercises). Tiny sessions do not count (`counts`). Warm-ups follow `coldRecord`'s rule. Avoiding a shaky exercise cannot remove its misses from its window.
16. Wrongly held back: never. The rule only removes a round.
17. Constants: `RECORD_WINDOW` and `ONE_DAY_SHARE` are reused (owner-frozen). `DECISIVE_FRESH_DAYS` = 60 is a **guess**, taken from §2.6; calibrate it on the shadow review (share of decisive levels whose items fail their first spaced review).
18. Screenshots: §5, when built.
19. Fits one screen: one line in existing surfaces.
19a. Long data: the Hebrew line at 320 px with a two-digit level.
20. No two layers: no new store or round kind. `noRound` stays Repertoire and Études only.
21. Amendments: below.
22. Owner principles: piece-learned-one-run (the model the owner asked for), pass-rule-freeze (this spec is the decision request), sessions-not-days (D3), never-bare-not-yet (borderline keeps the "ready" line), no-discouraging-zeros, symbol-legend (§5), unified-engines (§2.2).

**Step 3 red team:** pending. Run it once the owner answers Q1–Q2.

## 8. Tests that change

- New `tests/promotionDecisive.test.ts`:
  - D1–D4 each failing alone;
  - the cherry-pick case (a miss on an unchosen passed exercise blocks the path);
  - a failed round take blocks the path;
  - the 9-keys margin case passes;
  - a decisive tier makes `roundCountsNow` false;
  - a small-N sim gate (p = 0.3 and p = 0.5 promotion unchanged; p ≤ 0.5 never decisive).

  Constants are referenced, never hardcoded.
- `tests/roundRecord.test.ts` `rf-eligible-oracle`: add the decisive case (the oracle still matches `promote()`).
- `tests/areaMeasure.test.ts` (`am-one-round`), `tests/roundPlan.test.ts`, `tests/offerClassH.test.ts`, `tests/improvEvidence.test.ts` (drill route): fixtures whose ready evidence is spotless now promote without a round. Give them a miss where the test is about the round, or assert the decisive path.
- `tests/rrOneLayer.test.ts`: keep the `noRound` count = 2, and add `decisiveAt` called only from promotion.ts.
- The engine sweep set (promotion timing): progressSweep, areaTierSweep, achievementSweep, measureSim. daGolden only if a fixture holds a spotless ready area.

## 9. Amendments (applied when accepted)

- SPEC-AREA-MEASURE v1.4 → v1.5:
  - §2.3 item 4: "or the evidence is decisive (SPEC-PROMOTION-DECISIVE)";
  - §2.4: the round is skipped on decisive evidence;
  - §4: one line under cold-takes.
- SPEC-SKILLS-FIX §1.3: `roundCountsNow` is false on a decisive tier.
- promotion.ts header comment.

## 10. Owner questions (each with a recommended default)

1. **Build it?** The time saved per level is small (about 1 session and one 2-minute check), but over a course it adds up to about 45 skipped checks for a strong player, and it ends the "the app doesn't believe me" feeling. **Default: yes.**
2. **How strict is "decisive"?** The last 6 checks of every passed exercise, all clean (no lucky learner gets through; 27 % of p = 0.9 and 68 % of p = 0.97 learners skip the round), or the last 3 (3 % of p = 0.5 get through). **Default: 6** (the bar the one-session pass already uses).
3. **Keep the round in Sight-reading, By ear and unseen improvisation?** Their round tests new material, which practice cannot show. **Default: keep.**
4. **Sub-areas:** they already rise without a round on piano. Should guitar, bass and drums sub-areas follow the same rule when they get shown levels? **Default: yes.**
5. **Show how a level was earned** ("On practice" / "By check" tag in the level history, with a legend, plus one line in the level-up moment)? **Default: yes.**

## Owner decision 2026-12-19
- Approved (Q1–Q5 defaults): build the decisive path (last 6 session checks clean, ≥ 2 sessions, every passed exercise at the level), rounds kept for Sight-reading, By ear and unseen improvisation, same rule later for guitar/bass/drums, level history shows On practice / By check with a legend. Red team runs before the build.
