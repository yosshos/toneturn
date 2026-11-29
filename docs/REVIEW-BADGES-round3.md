# Review: SPEC-BADGES v3, round 3 (independent)

**Reviewed:** docs/SPEC-BADGES.md at `ce6091ba` (branch `redesign-v2`). `git diff --stat b8d069b7 ce6091ba -- src supabase` is empty, so the code basis is the spec's own HEAD.

**Cross-spec basis:**
- SPEC-PROGRESS-MODEL v4 (`f49c0ee4`, "PM"). The working-tree v5 was read only for drift.
- SPEC-TEACHER-VIEW v11 (`b8d069b7`, "TV"). The working-tree v12 was read for drift.
- SPEC-DAILY-ALLOCATION v9 (`afdb6cb3`, "DA").
- docs/REVIEW-BADGES-round2.md.

**Re-run and counted myself:**
- `review2/cnt.mjs` re-run on HEAD gives:
  - ear shapes 51 / 54 / 59 / 29 and sight shapes 59 / 17 / 42 / 42;
  - 12-key levels 733 / 367 / 414 / 0;
  - `LICKS` 39; games 30 / 22 / 16 / 12 / 11 / 9;
  - standards 22 / 14 / 16 / 8 / 7 / 7.
- Path: eligible steps ear 475, keys 456, guitar 266, bass 301, voice 191, drums 225. Concept steps (topic + lesson): 466 / 51 / 37 / 33 / 30 / 12. Topic steps: 437 / 47 / 33 / 30 / 20 / 12. All of these match §1.2.
- New script, scratchpad `review3/cnt3.ts` (bundled with rolldown):

  | Course | Levels | Items |
  |---|---|---|
  | keys | 748 | 33,915 |
  | guitar | 397 | 19,042 |
  | bass | 444 | 11,447 |
  | drums | 226 | 708 |

  **`TX_LEVELS` has 9 entries, not 12** (transcribe.ts:34–44).
- `node scripts/badge-pacing-model.mjs --unreached --t3` reproduces every §7.3 number. The repo file is byte-identical to the scratchpad `pacing3.mjs`. I traced `LOG=<course>/placed/<seed>` runs as well.
- Wilson lower bounds, computed: 18/20 = 0.699, 19/20 = 0.764, 23/25 = 0.750.

**Verdict: NOT CLEAN.** There are 2 blockers (R1, R2), 2 major issues (R3, R4) and 18 minor notes.

What v3 fixed:
- R03 is measured and gated (D14, B7).
- The card names up to 3 badges, and F04 / F05 rank with L01.
- E04 and E05 are guess-proof in their rules.
- The T3 and T4 targets are restated, and the impossible lever is gone.
- Supplies exist for C01, C02, C03 and B01, and those tiers are at or below 0.6 × supply.

What is still open:
- **A-PM-3 still lets a level test reach practice data**, through the result row itself (`applyResult`) and through the Ear placement path, which it does not define.
- **B11 as written fails on the spec's own catalogue.**

---

## 1. Blockers

### R1. A-PM-3 covers takes, but not what `applyResult` does with a `test` row. The Ear placement path is undefined, and history readers have no `practiceEvents()` twin

**Evidence (HEAD)**

1. **`applyResult` (progress.ts:866–908) runs in full on every row**, and A-PM-3 step 0 only names `addSessionStats`. A `technique-test` or `placement` row still gets all of this:
   - **`statsAfterResult`** (stats.ts:390–406):
     - `statsDays[day]` gets `sessions + 1`, `xp`, `ms + durationMs`, and items into `byArea` (`addItems`);
     - `counts.lessons + 1` for `technique-test` (only `placement` is excluded, :401);
     - `counts.perfect`, `records.fastPerfect`.
   - **Who reads that:**
     - **P05 reads it.** `completedChallenges` → `challengeProgress` sums `statsDays[d].byArea` (ranks.ts:385–409). So Ear placement answers move a monthly challenge, and P05 with it.
     - The quests' `minutesToday` (TodayCards.tsx:131, `statsDays[day].ms`).
     - Stats `usePracticeDays` (Stats.tsx:62, :554, :579, :679).
     - `personalRecords` (Stats.tsx:743) and Compare `pastMe` (Compare.tsx:269).
   - `lessons[r.lessonId].completions`, `bumpStreak(p.streak)` (:898), `scheduleReview` (:901) and `snapshot`.
2. **The Ear placement row has no defined writer.**
   - Step 5 says the test "writes exactly one row … `placement` for the Ear test, with `firstTry` / `total` = its clean / total test takes, `xp` 0 and no `durationMs`", and "a new `testResult(course, takes, clean)` writes it".
   - **On HEAD the Ear placement is a Lesson.** Lesson.tsx:226–228 → `resultFromSession` → `recordCompletion` → `bookResult`.
     - Its row carries per-answer `items` plus the `place:<skill>` `set` items (progress.ts:852–856).
     - `applyResult` turns those into the rating seeds and `placementUnlocks` (:872, :882).
   - **Both readings fail:**
     - If `testResult` writes the row, it has no `items`, so Find my level no longer seeds ratings or unlocks. **The level test stops keeping its own result.**
     - If the Lesson path writes it, `bookResult` sets `durationMs` (storage/practice.ts:274) and the row keeps `s.xp`, both against step 5.
3. **Ear answers have no test flag.**
   - Step 2 says "the Ear level test's answers carry `test: true` on their events the same way". But Ear events are made from `r.items` inside `applyResult` (:872), not by `drillEvents`.
   - `rebuildProgress` (sync.ts:35–51) rebuilds them from the server's `items` jsonb, which has no `test` key.
   - Only the `place:` items carry `set`. **The per-answer items do not**, so today they reach every `practiceEvents` reader: quests, Path, Ear readiness and **E01's Ear cold trials** (the first 5 trials after ≥ 8 h, which a placement uses up).
4. **The five-answer practice day.**
   - Lesson `onStep` → `store.markPracticeDay()` after 5 answers (App.tsx:4281–4283) also fires inside Find my level, and `markPracticeDay` adds `stats.days` (progress.ts:1343–1352).
   - A-PM-3 does not list it. **TV v12 already does** ("the five-answer `markPracticeDay` (App.tsx:4283) is not called for placement").
5. **`resultMinutes`.**
   - `resultArea` (engine/resultMinutes.ts:15–22) classes `placement` as `ear` and any `tech-*` session as `technique`.
   - `withResultMinutes` turns "a day with result minutes" into a practised day.
   - **TV v12 lists `resultMinutes` as a `test` reader. A-PM-3 does not.**
6. **There is no history-side helper.**
   - B13 guards `.ratingEvents`, but about 34 sites read `progress.history` directly.
   - For example, `dailyQuests({ sessions: today.map((h) => h.lessonId) })` (TodayCards.tsx:130, :136) counts a test row as a session for "do a session" quests. Compare.tsx:219 and Stats do the same.
   - A-PM-3 relies on each reader calling `resultKind`, with no guard.

**Fix (A-PM-3)**
- **Step 0b, `applyResult` on a `test` row.** Append the row to `history` and update `lessons[id]` (for `levelTested`). For `placement`, also write the `set` items' events and `placementUnlocks`. Write **every event of the row with `test: true`, derived from `resultKind(row)`** rather than stored, so a rebuild keeps it. Skip `statsAfterResult`, `addSessionStats`, `xp`, `bumpStreak`, `scheduleReview` and `snapshot`.
- **Step 5.** Name the writers:
  - instrument tests: `testResult`;
  - the Ear test: `resultFromSession`, with its items kept, `xp` forced to 0 and `durationMs` stripped in `bookResult` for kind `test`.
  - Say whether placement keeps any XP (an owner-visible change; see m16).
- **Step 4b.** Add App.tsx:4283: skip the five-answer mark when `lesson.id === 'placement'`.
- **Step 6.** Add `resultArea` / `resultMinutesByDay` / `resultMsByDay`: return null for kind `test`.
- **Step 8b.** Add `practiceResults(p)` (history without `test`, XP-only rows or `self`) and a guard **G-RES** that bans raw `p.history` reads in `src/ui` and the visible engines, except `levelTested`, the sync merge and the writers.
- **B6.** Add fixture (e):
  - an Ear Find my level with ≥ 5 answers, then a `rebuildProgress` from the server copy;
  - assert `statsDays`, `completedChallenges`, `counts.lessons`, the quests and `resultMinutesByDay` are unchanged;
  - assert the ratings are seeded, `placementUnlocks` are set and every placement event carries `test`.
- **Make A-PM-3 the superset of TV v12's client list**, so PM v5 can copy it verbatim. PM v5's working text (line 565) still says "`bookResult` … books `lessonId === 'placement'` as `test`", which is v2 wording.

### R2. B11 ("strict") fails on the spec's own catalogue, and its `'unbounded'` list hides real bounds

**Evidence**

| Def | Problem | Count |
|---|---|---|
| **E03** | `TX_LEVELS` is **9**, not 12 (§1.2 and §1.3 say 12) | 0.6 × 9 = 5.4, so tiers L6 and L8 fail |
| **L06** | tiered, but has no `supply` and is not on the allow-list. Its supply is 6 courses | 0.6 × 6 = 3.6 < tier III (4) |
| **V01**, **D06** | tiered (I–IV), ordinal, no `supply`, not on the allow-list | V01 has 4 milestones, so 0.6 × 4 < tier IV |
| **E01 (Ear)**, **B01 (Ear)**, **E02 (keys)** | the spec calls their supply unbounded (cold trials; the piano's daily seeded dose, channelPlan.ts:283–293), but none is on B11's allow-list | with numeric supply, E02 keys would fail: 0.6 × 59 = 35 < 100 |
| **D13 vs §1.3 / B11** | D13 allows `'unbounded'` only for P01–P05, S01–S05, E06, D04 and R03; §1.3 and B11 add T01–T05, D05, E04 and E05 | — |
| **T01 on drums** | declared `'unbounded'` ("thousands of closable items per course"), but **drums have 708 items** | 0.6 × 708 = 425 < tier IV (500): a false negative |
| **D02 on drums** | the spec's supply is "12-key levels + licks" = 0 + 0, so B11 fails. The real supply is every level, because `keyedLadder` lights `fingers` over any key count (statusLadder.ts:92–98): 226 drum levels. The formula also undercounts keys (748, not 733) | — |

The model's "not reached in 2 years" list cannot see any of this, because it has no TX, course-count or ordinal supply.

**Fix**
- **Give each def a value type: `count` or `ordinal`.**
  - A `count` def keeps "every tier ≤ 0.6 × supply".
  - An `ordinal` def (E03, D06, V01, G01's stage, S02, T04, T05, D05, E04, E05) needs "top tier ≤ max reachable", with supply = that max: TX 9, keys-in-12, 4 milestones, Stage 6, league 7.
- **Correct the numbers.** E03: `TX_LEVELS` = 9; keep L2 · L4 · L6 · L8 as ordinal, which is fine. L06: supply 6, tiers 2 · 3 (0.6 × 6 = 3.6 rules out 4), or make it ordinal, which allows 2 · 3 · 4.
- **Make the allow-list one list, stated once** (D13 = §1.3 = B11). Add E01-ear, B01-ear and E02-keys, each with its reason. Remove T01 on drums: give it supply 708 and tiers 25 · 100 · 250, or drop tier IV there.
- **D02 supply** = all technique levels + `LICKS` on that instrument.

---

## 2. Major issues

### R3. The hub-launched test does not end at `onBack`, and its takes leak into the next technique row's duration

**Evidence**
- **In hub mode the test ends inside Drills.**
  - `TechLevelTest onDone` → `setView({ k: 'hub' })` (Drills.tsx:701–704).
  - The header back does the same (Drills.tsx:687).
  - App learns nothing until the learner leaves Drills, when `onBack` (App.tsx:5053–5055) runs, possibly after ordinary practice takes in the same visit.
- **A-PM-3 step 5 and B6 (b2) model the wrong moment.** "Both exits write it: `onTestDone` … and the hub-launched test's `onBack`" cannot give "exactly one row per test" with the right `completedAt` and course. And `onBack` must then still write a `technique` row for the practice takes.
- **`bookDrillTake` adds every lap to the module's `run`** (storage/practice.ts:237–238). `bookResult`'s `xpCounted` branch takes `takeRun()` as the next technique row's `durationMs` (:261–267). Step 4 changes only the ledger kind, so a test followed by practice within `RUN_STALE_MS` gives the practice row the test's minutes. Those reach `resultMinutes` and `statsDays.ms`.

**Fix**
- Add a Drills → App callback `onTestEnd({ takes, clean })`. TechLevelTest calls it from `onDone` and from the header back, in both modes. App writes `testResult` at once. `onBack` and `onTestDone` never write test rows.
- `bookDrillTake(…, test)` books kind `test` and **does not add to `run`**.
- **B6 (b2) becomes:** a hub test, then 3 practice takes, then `onBack`. Expect one `test` row at the test's end, plus one `technique` row whose `total` and `durationMs` cover only the 3 practice takes.

### R4. Badges and several of their inputs are per device, so the card rule and P03 are wrong across devices

**Evidence**
- **The badge log never syncs.**
  - `progress.badges` is read only by sync.ts:61 `mergeBadgeLog(local.badges, rebuilt.badges)`, and `rebuilt` comes from results, which have no badges.
  - Nothing in `src/cloud` uploads it.
  - **So "keys that arrive by sync" (§2.2) never exist.** Device B derives its own keys from synced drill items and results. Under §2.2, B's evaluation during B's session puts them in `newly`, so **B cards a badge that was earned on A yesterday**. That is the exact case D2 says cannot happen.
  - D1 and B10's "stale device union" describe a sync that does not take place.
- **P03 counts only this device's hours.**
  - `statsDays` is local, merged only with `rebuilt.statsDays`, and a rebuilt day has no `am`.
  - So "one day played on two devices counts the larger device only" understates it: **each device counts only its own minutes, forever.**
  - This repeats the owner's 2026-11-29 complaint that `resultMinutes.ts` was written to fix ("it shows I practised 16 seconds today", resultMinutes.ts:1–5).
  - The same applies to the "Best week" record.
- **P04** reads `sessions`, which are device-local until the DB stores them (sync.ts:77–79). This is not stated.
- **T02's `ItemState.firstClean`** has no merge rule. `mergeItem` (drillMerge.ts:70–76) takes the copy with more takes as its base, so another device's later `firstClean` can replace the true first.

**Fix**
- **Cards:** a key is a card candidate only if its evidence `at` lies inside this device's current session or local day, **and** the evidence comes from this device's own take or result: an event id or `passLog` entry written locally. Synced-evidence keys get the "new" dot only.
- **Reword D1, D2 and B10:** each device derives the log, and the log does not sync.
- **P03:** Σ over days of max(`am`, the synced results' measured minutes of practice kinds, excluding `test`, `self` and `reward`), reusing `maxByDay`. Keep a per-day stored value so the 100-row `history` cap does not matter.
- **P04:** state that it is per device.
- **`firstClean`:** merge as the earliest `at`, keeping its `bpm`, in drillMerge.ts.

---

## 3. Minor notes

1. **Basis and status lines.**
   - The header calls TV **v10 (`3d3adee9`)** the version "whose §4.2 kind table already carries the `test` kind". v10 has no `test` kind; v11 (`b8d069b7`) added it.
   - The status line still says "this v3 is not committed", but it is `ce6091ba`. Round-2 m15 is repeated.
2. **The model's location.** §7.3 says the model lives in the scratchpad and that "B2 copies it into the repo". It is already in the repo at `scripts/badge-pacing-model.mjs`. The file's own header still says "SPEC-BADGES v2" and "Run: node pacing2.mjs".
3. **The script's T3 label** says "F counted from week 2". The code (`nlNoF`) excludes F in every week, which matches the spec. Fix the label.
4. **T3 tolerance.** §7.2 accepts ≤ 7 only for the dedicated persona, but §7.3 also accepts a keys-daily seed at 7. In fail mode, B4 would fail on that run. Widen the tolerance to daily as well, or tune it.
5. **T4 and the placed persona.** The spec exempts it entirely. The model's narrower rule (exempt only before the first measured level-up) still gives 16 of 24 runs with an empty week. Traced: voice/placed/0 has nothing in weeks 3 and 5, and the ear and voice placed runs are where the gaps fall. Say so, or keep placed in report mode with that rule rather than dropping it.
6. **The B0 fine-pitch fixture contradicts E05.** "20 trials over 2 days at 18 right gives 25¢" is false: the Wilson lower bound for 18/20 is 0.699, below 0.75. Use 19/20 (0.764) or 23/25 (0.750).
7. **A-PM-3 step 1 and B12.** `applyTake` also writes `targetBpm` from `opts` (ladder.ts:127) and converts `passLog` from `history` on old items (:125). Add `targetBpm` to the unchanged list. A test-only item now enters `drillItems` with `takes: 0`. B12 should assert that no "started" reader (`familyLevel`, axis ranks, projection, Level 0) counts it.
8. **B13 false positives.** These are `.ratingEvents` reads that are not practice reads:
   - sync.ts:39–50, the rebuild merge;
   - Path.tsx:214, App.tsx:1677 and App.tsx:1817, `?.length` used in dependency lists.

   Add them to `tests/guards/allow.ts`, or key the effects on `practiceEvents(p).length`.
9. **The voice level test.** VoiceLevelTest.tsx writes no result row, so D8's "the test ends in exactly one `test`-kind row" is false for voice. Its time on the vocal route is booked by the clock. Name it in step 6 (clock kind `test`) and add a B6 fixture (d).
10. **O4 order.** "Steady weeks and hours first", but P01 is Streak. State the order within the family on the shelf and in Next up as P02, P03, P01, P04, P05.
11. **The "Also" line versus PM §6.11.** PM v4 uses the level-up's "Also" for extra level-ups ("Also: <AxisName> · Level 3", PM:852). BADGES uses it for up to 2 badges. Give one rule for the combined line, for example level-ups first, then badges, at most 2 names, one line at 320 px.
12. **The server's CHECK on `total`.** It is 1..50. A `testResult` with more than 50 takes would be refused. Clamp `total` or state the test's length limit. A 0-take abandoned test should write no row.
13. **A tie-break gap in §6.2.** "L01 = F04 = F05, ties broken by earned time" can still push F04 out when 3 or more L01s come earlier in one session. Rank F04 / F05 ahead of L01 within the tie, since L01s recur per area and the owner's two firsts happen once.
14. **The `at` fallback.** "Otherwise now" gives each device its own date for the same badge, which matters once R4 is fixed. Prefer an evidence date for every def. Where none exists, say the date is per device.
15. **The §1.2 supply table** gives "12-key technique levels" as D02's supply. See R2: drums are 0 under that wording.
16. **Placement XP.** Step 5's "`xp` 0" removes XP that Find my level pays today (`s.xp` in `resultFromSession`), and league `week_xp` changes with it. Record it as a decision.
17. **The B6 fixture list.** Add the Ear placement (R1, fixture e) and voice (m9) to (a) through (c).
18. **Small citations.** The fact for E03 "(12 levels)" should read 9. `unitLenOf` is path.ts:282; `UNIT_LEN` is path.ts:281.

---

## 4. Round 2 items

| Item | Status |
|---|---|
| R1 test takes | **Partly fixed.** `App.take`, `recordDrillNow`, the ledger kind, the one-row rule and `practiceEvents` are specified. `applyResult` on the row, the Ear path, the five-answer mark, `resultMinutes` and history readers are not (new R1). The hub exit mechanics are wrong (R3) |
| R2 supplies | **Partly fixed.** C01, C02, C03 and B01 have supplies, and every tier is ≤ 0.6 × supply. I re-counted: ear 20·60·120·250 ≤ 279; keys 30 ≤ 30.6; guitar 22 ≤ 22.2; bass 19 ≤ 19.8; voice 18 ≤ 18; drums 7 ≤ 7.2; C02 ≤ 0.6 × ⌊steps / 10⌋ on every course; C03 voice 12 ≤ 12; B01 26 / 8 / 20 / 15 within 30.6 / 10.2 / 25.2 / 17.4. But strict B11 fails elsewhere (new R2) |
| R3 by heart | **Fixed.** The "From memory" run does not exist on HEAD: Pieces.tsx:300 says the chunk "is read from its score". It is B7, and R03 stays off the shelf until then. That is coherent: `pieceMemory` is synced and measured, the memo checklist never counts, and D02 drops `pieceLadder`. R03 needs a merge entry in `rebuildProgress`, which keeps local-only fields by hand (sync.ts:55–80) |
| R4 targets | **Fixed** (T3 non-F, T4 non-placed, the lever deleted). See m4 and m5 |
| R5 card | **Fixed.** See m11 and m13 |
| R6 precision | **Fixed in the rules.** E04: the Pitch Memory game is once a day (`doneOn`, PitchMemory.tsx:83), so a 7-entry median holds. E05: the Wilson rule is right, but its B0 fixture is wrong (m6) |
| m1 `last` / `activeMs` | Fixed (`targetBpm` missing, m7) |
| m2 selection | Fixed (step 7) |
| m3 V01 cumulative | Fixed |
| m4 D05 earned anew | Fixed |
| m5 `techniqueOf` | Fixed (A-PM-8) |
| m6 `updateProgress` | Fixed (§2.6, D16; TV v12 drops `patchProgress` to match) |
| m7 TV drift | Fixed. TV v12 cites BADGES v3, and its parity list has `technique-test` |
| m8 route sites | Fixed (App.tsx:321, :343, :569, :5404; Arcade.tsx:108; Menu.tsx:17 all hold `achievements`) |
| m9 `tiersCleared` | Fixed (gameTiers.ts:1296, `DynName`) |
| m10 global tx | Fixed |
| m11 L03 n ≥ 1 | Fixed |
| m12 T03 source | Fixed (engine/drills/coach.ts:143, :357) |
| m13 P03 backfill | Fixed as written, but it is per device (R4) |
| m14 B3 | Fixed |
| m15 status line | **Not fixed** (m1) |
| m16 model location | **Partly fixed.** It is in the repo, but the spec text and the file header are stale (m2) |
| m17 PM precondition | Fixed (§9, §10) |
| m18 F17 | Fixed |

## 5. Owner examples

| Example | Badge | Verdict |
|---|---|---|
| Persistence | P02 steady weeks, P03 hours, P01 streak 7 · 30 · 100 · 365, F21 Back at it | Covered. P03 undercounts on several devices (R4). The order within the family should lead with P02 / P03 (m10) |
| A topic | C03 (Ear 437 topic steps; voice its own 20), C01 on every course | Covered and reachable |
| A tempo rise | T02 (≥ 14 days after `firstClean`), T03 (coach `over`) | Covered. `firstClean` needs a merge rule (R4) |
| A new skill | L01 First steps per area, carded or named in "Also" | Covered |
| First hands together | F04 (piano families, `RL`, clean), ranked with L01 | Covered, not buried. Prefer it in the tie (m13) |
| First contrary motion | F05 (`:contrary`, 816 items, all `RL`) | Covered. It lands around hour 14, usually as the session's only first, so it is carded |

**Pacing judgement.** The handed-off misses are acceptable as B2 tuning, given the model is assumptions only:
- T2: regular / daily in months 2–3 at 1.8–1.9 against about 1; casual in weeks 2–4 at −50 %.
- T3: 7 for guitar-dedicated, from tier I's crossing.
- T4: casual at 83 %.

Two points are not acceptable as written: the placed T4 exemption (m5) and the daily T3 tolerance (m4). Long-horizon tiers (T01 IV, D01 IV, D02 IV, D04 IV, E06 IV, S01 III–IV) are reachable by supply, except T01 IV on drums (R2).

## 6. To be clean

Round 4 needs:
- **R1:** `applyResult` on a `test` row, the Ear placement writer, the five-answer mark, `resultMinutes`, `practiceResults()` + G-RES, and B6 (e).
- **R2:** value types, the corrected supplies (TX 9, L06, D02, T01 on drums) and one allow-list.
- **R3:** `onTestEnd` and `run` excluded.
- **R4:** carding by local evidence, cross-device P03, and the `firstClean` merge.

The minor notes can ride along.

**Verdict: NOT CLEAN.**
