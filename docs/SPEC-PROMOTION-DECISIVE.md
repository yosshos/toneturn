# SPEC-PROMOTION-DECISIVE v0.2 (2026-12-19): no promotion round when the practice evidence is decisive

Doc status: draft — owner approved the intent and Q1–Q5 defaults (2026-12-19); v0.2 closes the red team (docs/REDTEAM-PROMOTION-DECISIVE.md: B1–B3, S1–S6, M1–M5); round 2 of 2, build next (2026-12-19)

**Owner request (2026-12-18).** Promotion rounds often repeat evidence the learner already gave. When someone succeeds decisively, for example 100 % on a technique topic, the app should give the credit at once and say he passed, the way a piece counts after one clean run. A round only when the success is borderline.

**Owner decision (2026-12-19).** "Decisive success passes without a round; borderline gets the round." Q1–Q5 defaults approved (§10). The pass constants stay frozen: `RECORD_WINDOW` (6), `ONE_DAY_SHARE` (1), `PASS_SHARE` (0.95), `ROUND_CLEAN`, `retryWait`, `RETRY_FLOOR_H`, `COLD_GAP_H`, `SESSION_MIN_TAKES` / `SESSION_MIN_MS`.

**The rule in one paragraph (v0.2).** In the areas of §2.1, tier t is **decisive** when the one existing `ready` already holds t and the practice record at t has no blemish: every item the learner has attempted at the tier-t target has its last `RECORD_WINDOW` sittings clean, where a sitting in which he played the item but wrote no check (Slower, below 95 %, a heavy warm-up) counts as a miss; three different drills could make a round from fresh, spotless items; and no failed round is still in its retry wait. Then `promote()` promotes t at once. Anything less is **borderline** and gets today's round, unchanged.

**What the honest simulation says (§6).** At real breadth (48–96 items at one tier) the strict rule almost never fires: 0 % of learners at p = 0.97 or p = 0.99 once 5 % of first takes are "Slower", and at most 40 % (p = 0.99, 48 items, no Slower at all). The v0.1 figure ("p = 0.97 skips 68 % of rounds") came from an 8-item toy and is withdrawn. Today a strong player already passes the round in the next session (median 1 session ready → level, about 1.0 round per tier), so the most the rule can ever save is one 2-minute check per tier. §10 Q6 puts this back to the owner before the build starts.

---

## 0. What changed from v0.1 (red-team finding → fix)

| Finding | Fix in v0.2 | Where |
|---|---|---|
| B1 volunteered evidence (Slower, < 95 %, survivorship) | The window reads the item's full take log (`takeLog`, every take, Slower included). A sitting with takes but no check is **unchecked** and counts as a miss. D3 covers every **attempted** item at t, passed or not, so an exercise failed again and again blocks | §2.2, §2.3 D3 |
| B2 per-item sessions, non-counting farms | Spread is counted in the area's sessions (`PromotionIn.sessions`, `COLD_GAP_MS` sittings, `qualifies`). A clean check fills the window only in a qualifying session; a miss or an unchecked sitting counts wherever it falls (`recordPairOk`'s filter) | §2.2, §2.3 D3 |
| B3 second ready computation | Decisive is a **predicate** on the one `ready` (after `keyGatedReady`) plus the item evidence. No item-only ready. Touch, Time and improvisation are out of scope. A pass with no item record on this device blocks | §2.1, §2.3 D1, D6 |
| S1 toy-sized sim | Re-run on the real piano Technique catalogue (48 and 96 items, a spiral planner, Slower and miss-drop takes). Numbers reported as they came out | §6 |
| S2 exercises above t | D3 reads only exercises at exactly t. Higher-tier exercises can only help D2 | §2.3 D2, D3 |
| S3 rungs counted as exercises | D2 counts distinct drills (`levelOfExercise`), uses `roundKeyOk` like the round, and a rung item is judged at `rungBpm(d, t)` | §2.3 D2, §2.2 |
| S4 improvisation route per device | Improvisation is never decisive, on any route or device | §2.1, §4 |
| S5 `LevelUp.by` | `PromotionOut.by` per tier; `LevelUp.by` is the path of the rise's top tier; records without `by` and every non-round area show no tag; grant time and XP defined | §2.4, §5 |
| S6 returner's stale record | A stale clean item never counts as spotless (neither for D2 nor as an exercise's spread); a stale miss still blocks. Unchecked sittings make a returner's decay visible the first time he plays the item | §2.3 D3, D4 |
| M1 failed round below 95 % | D5 reads the failed round records directly through the same `tryGate` | §2.3 D5 |
| M2 mic | Mic verdicts as the item pass reads them; `notMeasured` wins | §2.5 |
| M3 open round when decisive turns true | The open record closes on read as today; a round already on screen finishes; the planner serves no new one | §2.5 |
| M4 two devices | Same exposure as a passing round; §7 item 14 corrected | §7 |
| M5 display | Why? line names the blocking exercise; shorter legend; 320 px screenshot is a build gate | §5 |

## 1. What exists today (read from the code)

- `promote()` (promotion.ts) is the only path from ready to level. Every area except Repertoire and Études needs a round in a later session than the one in which t became ready (`tryGate`). `roundKindOf` is null only for `repertoire` and `etudes`; their `promote()` calls say `noRound`.
- The cold-takes round: 3 cold takes of 3 different passed exercises at tiers ≥ t (≥ 1 at exactly t, ≥ 2 keys where keyed, each in its sub-area's key set by `roundKeyOk`), ≥ `ROUND_CLEAN` clean and none `not` (`validComposition`, `roundPasses`).
- `coldRecord(st, target)` (ladder.ts) lists one **check** per item-session: the first cold take, a take after one light warm-up, or a measuring take, at ≥ `PASS_SHARE` × target, misses included. It does **not** see: an own "Slower" take (`applyDrillTake` returns before any record, ~line 603), a take below 95 % of the target, a take after a heavier warm-up, or a take with `coldOk` off (thinned click, licks; Drills.tsx ~3230). It is null for an item with no `cold` / `checks` at all (before 0.174, licks, phrases).
- `takeLog` (ladder.ts, cap `TAKE_CAP` = 300) holds **every** take's time, Slower included, written before that early return.
- The area's sessions (`areaSessions` in progressView.ts → `PromotionIn.sessions`) are `COLD_GAP_H` sittings over the area's item take times; `qualifies(s)` is the counting rule (≥ 3 takes or ≥ 5 active minutes).
- `recordPairOk` (the 2-session item pass) lets a clean check count only in a counting session; a miss always counts.
- Piano sub-area levels have no round (`subCore` / `subLevel` are `axisRankStageA`, never `promote()`).
- `LevelUp` (progressModel.ts) is one record per area rise (`from` → `to`, jumps allowed; `mergeLevelUps`: earliest `at` wins). It pays `LEVEL_UP_XP` once per area and level. Badges read `from`, `to`, `at` and `track` only (badgeCatalog.ts ~585–634); none reads a round.

## 2. The rule

### 2.1 Where it applies (B3, S4)

Decisive is defined only where `ready` rests on item passes that have session checks:

| Area | Decisive? | Why |
|---|---|---|
| Technique, Harmony & voicings, Solo piano, Comping (keys) | yes | cold-takes round; ready from item passes (rungs included) |
| Lines & harmony, Coordination, Grooves, Fills & form, and the other cold-takes drill areas of guitar, bass and drums | yes | same |
| Touch, Time | **no, round kept** | ready rests on cell records (`cellsOf`, R1), which have no session checks |
| Improvisation | **no, round kept** | from Level 2 its round tests held-out keys (unseen-blocks); one rule on every device (S4) |
| By ear, Sight-reading | no, round kept | fresh-items: the round samples unseen material (§4) |
| Ear | n/a | the SPRT already stops early on strong evidence |
| Repertoire, Études | n/a | already `noRound` |
| Voice | n/a until M5 | `ROUND_PENDING`; M5 decides whether its ready is item passes |

A registry function `decisiveArea(course, area)` in promotion.ts holds this list beside `roundKindOf`. It is the only place that names areas.

Conditions inside `ready` that rest on average (`avg`), transfer (`xfer:`, `transfer`), also-records (`also`), fresh passes (`fresh`), cell (`CELL_PREFIX`) or block (`BLOCK_PREFIX`) records stay as they are: they count toward `ready` exactly as today. They give no decisive evidence: D2 reads only `AxisPass` records with none of those flags or prefixes.

### 2.2 The marks of one item at tier t (B1, B2, S3)

For an item of an exercise at tier t, with `target` = `itemTargetBpm(d)` (a rung exercise `<level>#r<t>`: `rungBpm(d, t)`):

1. `rec = coldRecord(st, target)`. If `rec` is null or `takeLog` is empty, the item has **no record**.
2. If `rec` is empty, the item was never played at 95 % of the tier-t target. It is **not attempted** at t, and D3 ignores it (a key still climbing below target is work in progress, not a claim).
3. Otherwise the item's **sittings** are `sessionsOf(st.takeLog)` (`COLD_GAP_MS`), from the sitting of its first check (`rec[0]`) on. Each sitting gets one mark:
   - **clean**: it holds a clean check, and that check lies in a qualifying area session (`qualifies(sessions[sessionIndex(sessions, at)])`);
   - **skip**: it holds a clean check in a non-qualifying area session (neither helps nor hurts, as in `recordPairOk`);
   - **miss**: it holds a check that is not clean (`almost` or `not`), round takes included;
   - **unchecked**: it holds takes but no check (Slower only, below 95 %, after a heavy warm-up). It counts as a miss.
4. The item's **window** is its last `RECORD_WINDOW` marks that are not skip. The item is **spotless** when the window is non-empty and every mark in it is clean.
5. The item is **fresh** when its newest take is within `DECISIVE_FRESH_DAYS` of `now`; otherwise **stale**.

A miss, failed round take or unchecked sitting stays in the window until `RECORD_WINDOW` later sittings of that item push it out.

### 2.3 Decisive at t

Tier t ≥ 1 of an area in §2.1 is decisive at `now` when all of these hold:

| # | Condition | Reuses |
|---|---|---|
| D1 | **One ready.** `ready ≥ t`, where `ready` is the area's existing result after `keyGatedReady` (the same value `PromotionIn.ready` gets), and t > `hw`. No second ready is computed | `axisRankStageA`, `keyGatedReady` |
| D2 | **Round-shaped breadth on fresh, spotless items.** `composeColdRound(cands, t, { passed, keyed, keyOk: roundKeyOk })` is not null, where `cands` = one candidate per item that is item-passed at tier ≥ t (a plain `AxisPass`, §2.1), fresh and spotless, with `exerciseId = levelOfExercise(id)` so that rungs of one drill are one exercise (S3) | `composeColdRound`, `levelOfExercise`, `roundKeyOk` |
| D3 | **Spotless at exactly t.** Every attempted item (§2.2 step 2) of every exercise whose tier is exactly t (S2) is spotless, passed or not and fresh or stale. Each such exercise's clean marks on fresh items lie in ≥ 2 different qualifying area sessions | §2.2 |
| D4 | **Recent.** Folded into D2 and D3: stale items never count as spotless evidence (not a D2 candidate, not part of an exercise's spread), but a stale item's miss still blocks (S6). `DECISIVE_FRESH_DAYS` = 60 **[guess]**, SPEC-AREA-MEASURE §2.6's refresh horizon | new constant |
| D5 | **No open retry wait (M1).** If a round at t has failed (`walkTries` gives k ≥ 1), decisive counts only when a passing try at `now` would pass `tryGate`: the retry wait, `RETRY_FLOOR_H` and fresh evidence. The failed round is read from its `RoundRecord`, whatever its takes' tempo | `tryGate` |
| D6 | **No unrecorded pass at t.** Every item-pass record at exactly t (stored sticky passes included) has an item on this device with a record (§2.2 step 1). A pass from before 0.174, a lick, a phrase or another device's item that has not synced yet makes t borderline. The round still serves it, so this is never a dead end | `stored.passes`, `coldRecord` |

Notes:
- **No cherry-picking.** D3 reads every attempted item at t, not a chosen subset. A key the learner avoids keeps its last window. A drill he keeps failing at the target is attempted, so its misses block.
- **No dodging.** A take the learner turns into a non-check (Slower, staying below 95 %) is an unchecked sitting, which is a miss for D3.
- **Two keys in one sitting** are one area session, so they give a spread of 1 (B2).
- **The owner's 2026-12-08 case** (9 keys, each clean at ♩133–160 against ♩83, on different days) stays decisive: each key has one clean mark, and the drill's marks lie in 9 sessions.
- **No later-session condition** beyond D3's spread. The decisive path is the round-free path, as for Repertoire.

### 2.4 In the engine (one path, no second layer)

- `PromotionIn` gains `decisive?(t: number): boolean` and `now?: number`. In `passedRound`, a tier with `decisive(t)` passes when D5 holds (k = 0, or `tryGate` at `now` with `pass: true`). `roundCountsNow` returns false for a decisive tier, so the planner serves no round for it.
- The predicate is one pure function, `decisiveAt(t, ev)`, in promotion.ts. progressView.ts builds `ev` inside the area row from what it already reads: the played items with their tiers and targets, the pass list `all`, `sessions`, `keyed`, `roundKeyOk`, `now`. It is wired only where `decisiveArea(course, area)` holds. No new store, row or round kind.
- `PromotionOut` gains `by?: 'practice' | 'check'`, the path of the promoted top tier (`level`): `'practice'` when it passed by `decisive`, `'check'` when it passed by a round. When both are true at that tier, `'check'` wins (the recorded round is the stronger evidence). Level 0 and `noRound` areas leave `by` unset.
- **Jumps.** A rise 1 → 4 is one `LevelUp`. Its `by` is the top tier's path, the same rule a round uses today, where a pass at 4 counts at every tier ≤ 4. Levels 2 and 3 ride with that grant and carry no tag of their own.
- **Grant time.** A decisive tier is granted at the session write (`axisWrite.ts`) that first sees `promote()` return it, exactly like a round promotion. The level is then `rankHW` (sticky), and `LevelUp.by` is written once (`mergeLevelUps`: earliest record wins). A later miss never withdraws it. Before that write, the row shows whatever the predicate says at read time. A miss in the same session before the write leaves t ready (borderline), and nothing was announced yet: the level-up moment reads written records only (ExitLevelUp.tsx).
- **XP and badges unchanged.** One `LEVEL_UP_XP` per area and level, either path. This is intended: the level arrives up to one session sooner. Momentum and level badges read `from` and `to` only, so they need no change.
- **Grep proof for the build:** `noRound` stays on Repertoire and Études only (rrOneLayer: `promote({… noRound: true` count = 2). `decisiveAt` is called only from promotion.ts (`passedRound`, `roundCountsNow`). `decisiveArea` is the only area list.

### 2.5 Borderline, and the edges

- **Borderline** (ready, not decisive) gets the round exactly as today: the same kind, composition, pass rule, retry wait, floor and fresh-evidence rule. Decisive can still arrive later, before a round passes. Whichever path comes first promotes.
- **Mic (M2).** Clean is the item's own verdict on its input, exactly as the item pass reads it. Mic learners get no easier or harder bar. Touch, the MIDI-only area, is out of scope. A `notMeasured` row is never granted a level by this path.
- **Open round (M3).** If decisive turns true while a round record is open, the record is left alone and closes on read (`roundStatus`) as today. A round already on screen finishes its takes. Its outcome cannot lower the level, and a passed round there does not change the written `by` (the earliest record wins). The planner serves no new round for t.
- **Two devices (M4).** A device that has not yet synced another device's recent miss can grant t. A passing round has the same exposure today, and levels never fall. D6 holds a pass whose item is not on this device.

## 3. Sub-area vs whole area (unchanged from v0.1)

| Level | Today | Proposed |
|---|---|---|
| Piano sub-area | tier test, no round | unchanged (it already rises on the demonstration) |
| Guitar, bass and drums sub-areas | no shown levels | the same as piano when they get shown levels (Q4) |
| Whole area in §2.1 "yes" | round always | round only when borderline |
| Touch, Time, improvisation, By ear, Sight-reading | round | round (unchanged) |
| Repertoire, Études | no round | unchanged |

## 4. Areas left out, and why

- **fresh-items** (By ear, Sight-reading): the round samples unseen material, the only guard against memorised items.
- **Improvisation**, all routes (S4): from Level 2 the round is in held-out keys, a transfer test that drill practice does not contain. `rankHW` is max-merged across devices, so a route-dependent rule would let a phone without MIDI skip the laptop's round. Improvisation is out on every device.
- **Touch, Time** (B3): their ready rests on cell records, which have no session checks to judge. They would need a cell-level decisive predicate; none is defined, so they keep their round.
- **ear-sprt**: n/a.
- **Refresh** (§2.6 of SPEC-AREA-MEASURE): unchanged.

## 5. What the learner sees

- **Level-up moment, decisive path** (one line in the existing moment):
  en "Level 3 · passed on your practice: every check was clean."
  he "רמה 3 · עברת על סמך האימון: כל הבדיקות היו נקיות."
- **Borderline:** today's row line stays: "Level 3 ready · a 2-minute check confirms it" / "רמה 3 מוכנה · בדיקה של 2 דקות מאשרת אותה". It never says "borderline" or "not decisive". The row's existing Why? expander gains one line naming the first blocking exercise, so the round is never offered without a reason:
  en "A slip in <bdi>{exercise}</bdi> (<bdi>{key}</bdi>) at this level: the check confirms it."
  he "פספוס ב<bdi>{exercise}</bdi> (<bdi>{key}</bdi>) ברמה הזאת: הבדיקה מאשרת אותה."
  The first blocking exercise is the D3 exercise with the newest non-clean mark. When D2 or D6 blocks and D3 does not, the line is omitted (today's text stands).
- **Tag on the rise** (the area sheet's level steps, LevelBar `levelSteps`, and the week's level-up line in AreaProgress): "On practice" / "By check" from `LevelUp.by`. **No tag** for a record without `by` (every rise before this ships), Level 0, Repertoire, Études, sub-areas, Ear (SPRT), Touch, Time, improvisation, By ear, Sight-reading, and the silent first derivation. "By check" is never a default.
- **Legend** under the steps, only when a tag is shown: en "On practice: every check was clean · By check: confirmed by a check"; he "באימון: כל הבדיקות נקיות · בבדיקה: אושר בבדיקה". (Shorter than v0.1 so it fits 320 px.)
- No new screen or component. No mockup covers the tag: it reuses the existing step label and legend styles, and the build lists that as the one difference. **Gate:** Hebrew and English screenshots at 390 px and 320 px of the moment, the row with its Why? line, and the steps with the legend, using the longest exercise name and a two-digit level. Check wrapping, RTL order, no list inside an isolate, and no mid-word break.

## 6. Simulation v2 (real catalogue, real functions)

Throwaway `tests/promoDecisiveSim2.tmp.test.ts` (never committed). It uses the real piano Technique tier-3 exercises (`instrumentExercises`) and the real `itemPass`, `coldRecord`, `RECORD_WINDOW`, `sessionsOf`, `qualifies`, `sessionIndex`, `readyAtOf`, `promote`, `roundCountsNow`, `roundPasses`, `recordTries`, `closedRecords`, `composeColdRound`, `validComposition` and `levelOfExercise`. Only `decisive()` (§2.2–2.3) is new.

**Setup.** 4 or 8 drills × 12 keys = 48 or 96 items at T3, one session a day, 16 items a session. A spiral planner plays 70 % unpassed items (least recent first) and 30 % review of passed items (least recent first). The round is served by `roundCountsNow` and composed by `composeColdRound`. The first take of an item in a sitting is: "Slower" with probability 5 % (takeLog only); after a miss, a take below 95 % half the time (the miss drop); otherwise a cold check, clean with probability p. Two working takes follow. "Ready" means ≥ 3 drills passed in ≥ 6 keys (a stand-in for `keyGatedReady`). Horizon 60 sessions, N = 100 per profile.

**Limits.** p is the same on every item and takes are independent. There is one tier, one hand per item, and a stand-in key gate.

| Profile | Items | via decisive (strict, §2) | ready → level median, today / new | rounds per learner, today / new |
|---|---|---|---|---|
| lucky p = 0.5 | 48 / 96 | 0 % / 0 % | 5 / 5 | 2.44 → 2.44 / 2.51 → 2.51 |
| lucky p = 0.7 | 48 / 96 | 0 % / 0 % | 1 / 1 | 1.63 / 1.66 (unchanged) |
| strong p = 0.9 | 48 / 96 | 0 % / 0 % | 1 / 1 | unchanged |
| strong p = 0.97 | 48 / 96 | 0 % / 0 % | 1 / 1 | unchanged |
| expert p = 0.99 | 48 / 96 | 0 % / 0 % | 1 / 1 | unchanged |
| learner 0.3 → 0.95 | 48 / 96 | 0 % / 0 % | 1 / 1 | unchanged |
| returner 90 days, −0.5 | 48 / 96 | 0 % / 0 % | 5 / 5 | unchanged |

**Sensitivity (N = 20).** With no Slower takes at all: p = 0.97 reaches 5 % / 0 %, and p = 0.99 reaches 40 % / 5 % (48 / 96 items). Every lucky and learner profile stays at 0 %.

**A looser variant, for Q6 (N = 100, 5 % Slower).** Here there is one window per **drill**: its items' marks are pooled in time order, and the last `RECORD_WINDOW` must be clean. Otherwise the rule is as in §2. Results at 48 / 96 items: p = 0.97 23 % / 3 %, p = 0.99 37 % / 10 %, returner 13 % / 3 %, and every lucky and learner profile 0 %. Rounds per learner fall by at most 0.2 per tier (1.03 → 0.90 at p = 0.97, 48 items). Its hole: a learner can let one bad key age out by playing the drill's other keys, because the planner often picks keys and he sometimes does. The strict rule has no such hole.

**Gates (spec-check §2):**
- p = 0.5 promotion unchanged: **pass**. The rule only removes rounds and never fires at p ≤ 0.9.
- No profile is slowed: **pass**.
- Lucky learners are never decisive: **pass** (0 % at p ≤ 0.7 in all 400 runs of each variant).
- Memoriser: drill areas only, and fresh-material areas are excluded (§4).

**v0.1's table is withdrawn.** Its 8-item, one-session-a-day model let every item fill its window within days. At real breadth, one blemish anywhere among 48–96 items blocks the tier, which is what the red team predicted (S1).

## 7. spec-check

**Step 0 (re-run 2026-12-19).** `churn.py 7`: no constant re-tuned twice; 12 of 1006 commits re-opened a rule; 37 re-ran sims or goldens; verdict "diminishing returns likely".

1. **Learner-facing delta:** about **0** at real breadth for the strict rule (0 % decisive, 0 rounds saved). The ceiling is one 2-minute check and at most 1 session per tier for a strong player, because today's round already passes in the next session (median 1). With the looser variant, 0.1–0.2 rounds per tier for p ≥ 0.97 (about 2–4 minutes per course).
2. **Cost:** about 3.5 agent-hours: `decisiveAt` + `decisiveArea`, two `PromotionIn` fields, `PromotionOut.by`, `LevelUp.by`, one Why? line, the tag and legend, and 8 test files (§8).
3. **Safety net:** yes. The borderline round stays, spaced review re-checks every passed item, and levels never fall.

By Step 0 alone (delta under a day, a net exists, sims only), the answer is **freeze**. The owner's 2026-12-19 decision was taken on v0.1's withdrawn numbers. Q6 asks him again with these.

Real data: the DB still has no instrument round records (0 rows `ax:*:log:round:*`), and the owner's Technique has no rank yet. There is no failure-rate evidence either way.

**Checklist** (n/a items say why):
1. Evidence unit: an item's sitting mark (§2.2) from `coldRecord` plus `takeLog`. Clean = a clean check at ≥ `PASS_SHARE` × the tier-t target (rung: `rungBpm`) in a qualifying session. Unchecked = a miss.
2. Pass rule: D1–D6. Spread is counted in area sessions (`COLD_GAP_H`, `qualifies`). Calendar time is used only for forgetting (D4).
3. Memory vs skill: drill areas only, with fresh-material areas and improvisation excluded (§4).
4. One engine: one `ready`, one `promote()`, one `tryGate`; `decisiveAt` is a predicate (§2.4).
5. Ready → round → level: unchanged for borderline. Decisive gives ready → level. After a failed round, D5 applies the same retry wait. Refresh unchanged.
6. Challenge rises: unchanged; a level can only come sooner.
7. Courses: keys, guitar, bass and drums in their §2.1 areas; voice at M5; Ear n/a (SPRT).
8. Modules (who writes item takes and checks that the marks read): key session, By topic, daily workout blocks, Encore and the round itself write `takeLog` and checks, so they feed D3. Licks and thinned-click takes write takes without checks: in a passed item's era their sittings are unchecked (borderline), and lick items have no record, so D6 holds them borderline. Piece coach, level test, My song and games write no area checks (n/a, as today).
9. Inputs: MIDI and mic as the item pass reads them; Touch out of scope; `notMeasured` wins (§2.5).
10. Day 1: Level 0 has no round already.
11. Returner: his first sittings after the break are marked (a take he cannot lift to 95 % is unchecked, which is a miss), so decay shows at once. Stale clean items never count. Credit granted before the break stays.
12. Strong player placed high: placement writes no takes. His tier-t items decide t; higher-tier misses never block a lower tier (S2).
13. Teacher view: the same `LevelUp.by` tag; no server field beyond the synced record.
14. Offline, reload, two devices: the grant is written once at the session write, and reload re-derives the same. Two devices: §2.5 M4, the same exposure as a passing round. ("Pure on merged states" was an overstatement in v0.1.)
15. Gaming: cherry-picking is blocked (every attempted item at t). Slower and sub-95 % dodges are unchecked sittings, which count as misses. Tiny sessions are skip (clean) or miss (not clean). Warm-ups follow `coldRecord`, and a heavy warm-up is unchecked. Avoiding an item keeps its window as it was.
16. Wrongly held back: never. The rule only removes a round.
17. Constants: all frozen ones reused. `DECISIVE_FRESH_DAYS` = 60 **[guess]**: calibrate at the shadow review (share of decisive levels whose items fail their first spaced review).
18. Screenshots: §5 gate.
19. Fits one screen: one line in existing surfaces.
19a. Long data: the longest exercise name, a two-digit level, 320 px Hebrew.
20. No two layers: no second ready, no new store or round kind. `noRound` stays on two sites; `decisiveArea` is the one area list.
21. Amendments: §9.
22. Owner principles: piece-learned-one-run, pass-rule-freeze (frozen constants untouched; this is the owner's decision), sessions-not-days, never-bare-not-yet (the Why? line), no-discouraging-zeros, symbol-legend, unified-engines.

**Step 3 red team:** done (docs/REDTEAM-PROMOTION-DECISIVE.md). Every finding is answered in §0. Per the owner's lean-process rule, this was round 2 of 2.

## 8. Tests that change

- New `tests/promotionDecisive.test.ts` (constants referenced, never hardcoded):
  - each of D1–D6 failing alone;
  - **Slower-only history** (B1): a passed item whose last sittings are Slower only is not spotless;
  - **below 95 %** (B1): the first take under `PASS_SHARE` × target makes the sitting unchecked;
  - **repeatedly failed, unpassed exercise at t** blocks (B1);
  - **one-sitting two-key exercise** (B2): spread 1, not decisive;
  - **non-counting sessions** (B2): 1-take sittings two hours apart, each clean, give skip marks and do not fill the window;
  - **Touch and Time** are never decisive (`decisiveArea` false) (B3);
  - a **legacy item with `coldRecord === null`** and a stored pass with no item make t borderline (B3, D6);
  - `ready` is the same value with and without `decisive` (no second ready) (B3);
  - **a miss at tier t + 1** does not block t (S2);
  - **rung-only breadth** (S3): one drill passed at three rungs is not 3 exercises; a rung item is judged at `rungBpm`;
  - **improvisation with `blockRoute` on and off** is never decisive (S4);
  - **multi-tier jump `by`** (S5): 1 → 4 with 4 by round gives `by: 'check'`; with 4 decisive, `'practice'`; both at once gives `'check'`; Level 0 and `noRound` leave it unset;
  - **stale exercise** (S6): a stale clean item gives no D2 candidate and no spread, and a stale miss blocks;
  - **failed round below 95 %** (M1): D5 holds decisive until `tryGate` opens;
  - a decisive tier makes `roundCountsNow` false;
  - the owner's 9-keys margin case is decisive;
  - a small-N sim gate: p = 0.5 promotion unchanged, p ≤ 0.7 never decisive.
- `tests/roundRecord.test.ts` `rf-eligible-oracle`: add the decisive case (the oracle still matches `promote()`).
- `tests/pmModel.test.ts` (level-up records): `by` carried, earliest record wins, a record without `by` stays without one.
- `tests/areaMeasure.test.ts` (`am-one-round`), `tests/roundPlan.test.ts`, `tests/offerClassH.test.ts`: fixtures whose tier-t evidence is spotless now promote without a round. Give them a miss where the test is about the round, or assert the decisive path. `tests/improvEvidence.test.ts`: unchanged (improvisation is out); add an assertion that it stays so.
- `tests/rrOneLayer.test.ts`: `noRound` count = 2; `decisiveAt` called only from promotion.ts; `decisiveArea` is the only area list.
- A screenshot spec for §5 (390 and 320, he and en).
- Engine sweep set (promotion timing): progressSweep, areaTierSweep, achievementSweep, measureSim. daGolden only if a fixture holds a spotless ready area.

## 9. Amendments (applied at build)

- SPEC-AREA-MEASURE v1.4 → v1.5:
  - §2.3 item 4: "or tier t is decisive (SPEC-PROMOTION-DECISIVE §2.3)";
  - §2.4: the round is skipped on a decisive tier, in the areas of SPEC-PROMOTION-DECISIVE §2.1 only;
  - §4: one line under cold-takes; Touch, Time and improvisation keep the round.
- SPEC-SKILLS-FIX §1.3: `roundCountsNow` is false on a decisive tier.
- SPEC-PROGRESS-MODEL §2.8: `LevelUp.by` (optional; absent = no tag).
- promotion.ts header comment.

## 10. Owner questions

Answered 2026-12-19 (defaults approved):
1. Build it? **Yes.**
2. Strictness: last 6 checks of every passed exercise at the level, all clean. **6.** (v0.2 keeps 6, applies it to every attempted item at t, and counts unchecked sittings as misses.)
3. Keep the round in Sight-reading, By ear and unseen improvisation? **Keep.** (v0.2 also keeps it for improvisation on every route, and for Touch and Time.)
4. Guitar, bass and drums sub-areas follow the piano rule when shown? **Yes.**
5. Show how a level was earned? **Yes**, with a legend.

New, before the build (the v0.1 numbers behind Q1 are withdrawn):

6. **With honest numbers, the strict rule almost never fires** (0 % of strong and expert learners at real breadth). The ceiling is one 2-minute check per level. Choose:
   - (a) **Freeze**: do not build; the round stays everywhere. Step 0 says so.
   - (b) Build the strict rule (3.5 h): safe, closes every red-team hole, almost never fires.
   - (c) Build the per-drill window (§6 variant): fires for 3–37 % of p ≥ 0.97 learners and never for lucky ones, but one bad key can age out by playing the other keys.

   **Default: (a) freeze.** It costs nothing, and the owner loses at most one 2-minute check per level. If the owner still wants the feeling "the app believes me", take (b): it is the only version without a known hole.

## Owner decision 2026-12-19 (Q6)
- (a) Freeze. The realistic-breadth sim shows the strict rule almost never fires and saves at most one 2-minute round per level; rounds stay as today. Not built.
