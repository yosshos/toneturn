# Review: SPEC-BADGES v1, round 1 (independent, spec-only)

**Reviewed:** docs/SPEC-BADGES.md at `585a85f0` (branch `redesign-v2`). Code read on the same HEAD. Basis: docs/ANALYSIS-BADGES.md ("AB"), SPEC-PROGRESS-MODEL v2 at HEAD ("PM v2"), and the uncommitted PM v3 in the working tree ("PM v3", for drift only). The writer's pacing model was re-run, and a patched copy and a catalogue-supply count were run in the scratchpad (`review/pacing-fs.mjs`, `review/cnt.ts`).

**Verdict: NOT CLEAN.** There are 4 blockers (R1–R4), 4 major issues (R5–R8) and the minor notes in §3.

Most `file:line` citations check out. That covers itemIdOf, the `contrary` segment and scales level 4, badges.ts lines, statusLadder, channel.ts, progress.ts lines, App.tsx:1788–1817 and :4985–4992, league tiers, the fine-pitch tag, `MY_SONG_LEVELS` and the gameTiers indices. The writer's drum finding is also right: the id is `${family}:${kind}:${option}`, and `kind` is `${level}:${name}` (drums.ts:114, :939), so `d-rock:1:rock:0` holds. The problems are in the design, in the exclusions and in the pacing evidence, not in the citations.

---

## 1. Blockers

### R1. "A new skill" is gone. The owner named it, the approved catalogue had it, and PM v3 expects it

**Evidence**
- **The owner's request named it.** The owner listed "new skills" among his examples (AB §0, PM v2 §6.12 placeholder: "persistence, firsts …, tempo rises, **new skills**, and per-Level badges").
- **The approved catalogue had it.** AB §4 L family, first row: "an area's First steps (**the 'new skill' moment**)". The owner approved AB recommendation 1, "Replace … with the 70 definitions".
- **The spec drops it.** SPEC-BADGES D6 replaces it with L01 "Every Area Open" (one badge per course).
- **The spec also says there is nothing to ask.** §11: "Owner questions: None".
- **PM v3 contradicts D6.** PM v3 (working tree) D5 says "SPEC-BADGES may show its 'first skill' badge card". Its §6.12 conflict table says: "Level 0 'new skill' | SPEC-BADGES's L-family 'first skill' badge appears as a **badge** card".
- **D6's reason is moot.** The reason given is "Nine area badges in week 1 broke the ≤ 6 rule". But D2's queue already enforces ≤ 6 by construction.
- **My re-run.** I added a per-area First steps badge to the writer's model (`review/pacing-fs.mjs`). Under the queue it breaks H3 (casual: a first waits 3 weeks) and H4 (dedicated: a badge waits 8 weeks). It also pushes weeks 2–4 to 4–5.7 a week. So the real conflict is with the **queue**, not with the badge (see R2).
- **What remains doesn't cover it.** L02 Level 1 per area is a level, not the first-skill moment. The F family covers only some instrument techniques.

**Fix**
- Restore a "new skill" badge, and say so in an owner question with these numbers. Two forms work:
  - **(a) One per area**, hidden, on the area's Level 0 `LevelUp`. It goes on the shelf plus the PM D5 SessionEnd line. A card shows only when the session has no other moment.
  - **(b) One tiered "New skills" badge** by number of areas at First steps: I 2 · II half · III all.
- Under R2's fix the shelf is not throttled, so (a) no longer threatens pacing. Only cards are budgeted.
- Align PM v3 D5 and §6.12 in the same round.

### R2. The release queue withholds earned badges. That is dishonest, controlling, internally inconsistent and not buildable as written

**Evidence**
- **What the spec does.** D2 and §2.2 say an earned badge "arrives" up to weeks later. The shelf "shows only arrived keys". In weeks 1–6 one earned key is deliberately kept "in reserve for the next week that would otherwise get none".
- **It is not honest information.** The writer's model shows waits of up to 6 weeks for any badge and 2 weeks for a first. AB §3's design rule is "Badges are information: they name the measured fact". A learner who has just played contrary motion for the first time, then opens the shelf, finds nothing there.
- **It is the controlling pattern the research warns about.** The reserve exists to satisfy H1: "no week … without an arrival, for anyone practising ≥ 3 days". That is a reward scheduled on engagement, which is the case AB §3 cites as the most harmful (Deci, Koestner & Ryan 1999, engagement-contingent). It also makes firsts manufactured rather than truly unexpected.
- **The screens contradict each other:**
  - "Next up" (§2.5) is computed from `evaluateBadges`, so it shows tier II progress while tier I is still unshown. The tile's pips then imply a tier the shelf hides.
  - "Recent" is ordered by arrival but dated by earning, so "3 Dec" can appear as the newest item on 17 Dec.
  - A badge earned in a session can reach its card weeks later "on a non-practice route", detached from the practice it describes.
- **Sync breaks H2.** `badgeShown` merges as a union with the earliest date. Two devices that release different keys in the same ISO week can together exceed 6.
- **The semantics are undefined:**
  - The release runs after every save (§2.6), but the model releases once a week at week end. Run daily, the rule "if a release would empty the queue while releasing ≥ 2, keep one" fires on most practice days in weeks 1–6, which withholds far more than the model shows.
  - The first-week budget, "the number of practice days in the learner's first week", is unknown until that week ends.

**Fix (cleaner alternative)**
- **Earned = shown, at once, with the true date.** Drop the queue, the reserve and the `badgeShown` arrival logic. If needed, keep a device-local "seen" mark for the "new" dot.
- **Pace the moment, not the facts:**
  - ≤ 1 card per session, as §6.2 already says;
  - the rest as "new" dots plus the SessionEnd line "+2 badges on the shelf".
  - A week-1 burst then costs one card a session and one line, not 17 overlays.
- **Make H1–H4 harness targets on earned cadence and card cadence**, met by thresholds, not runtime rules. If a casual week 3 has nothing to name, let it stay empty rather than inventing an arrival. Records and "Next up" carry those weeks honestly.

### R3. The level-test exclusion is a tally on the item. Test takes still drive closing, tempo, records, Full Week and Ear credit

**Evidence**
- **Test takes write everything a practice take writes.** They go through full `applyTake` (Drills.tsx:3358, :3423), which writes:
  - `cleanBpm`, `history` and `passLog` (ladder.ts:151–163; a take at the new item's goal is `atGoal`, so it enters `passLog`);
  - `goalBpm` and `streak`;
  - `channels`.
  - Then `onTake` writes `drillEvents` with no `set` or test flag (events.ts:233–238), plus `stats.days` and XP (progress.ts recordDrillNow).
- **Subtracting `ItemState.test` fixes only the count readers:** F02, F06, F07, E01 and E02.
- **Still contaminated:**
  - `closed(st)` = `itemPass` on `passLog`, so a test take can be one of the 3 closing takes. This touches F03, T01, D01, D02, F09 (through `levelLadder` → `itemStatus`) and S04.
  - T03, and the records row "Fastest clean": "max non-test `cleanBpm`" cannot be derived, because `cleanBpm` is one scalar max.
  - B01 reads `passLog` / `history` and non-`set` `ratingEvents`.
  - Practice days: `practiceDays` (progress.ts:1587) reads `stats.days`, `history`, `daily` and `g:` events. None of them marks a test, so "minus days whose only rows are … level-test rows" cannot be computed.
  - P03: the ledger has no test bucket.
- **A §2.4 claim is false on HEAD.** It says "the level test's Ear answers carry `set` or a test flag (PM §3A.4)". They carry neither.
- **A-PM-3 cannot be built as written.**
  - `earTagsOf(drill, ch, novel)` runs per take, while `ItemState.test` is an aggregate.
  - The level test's checks pass `'ear-fresh'` explicitly (Drills.tsx:3423), so Ear credit flows unless the take itself is flagged.
  - The clause "except PM §3A.4's own seeded rounds" confuses Ear promotion rounds with instrument level-test takes. PM v2 §3.2 already lists "the level test (placement only)" among the trials that don't count.
- **Side effect.** The test's sight and ear checks also use up the item's one fresh chance (channel.ts:25, `first = !st.takes`).
- **B6(b) contradicts D8.** B6(b) expects F01 from a level test, while D8 says "Level-test takes never earn a badge".

**Fix**
- **Flag every test take.** `TakeOpts.test` should do this:
  - **(a) Leave the ladder state alone.** Don't write `passLog`, `history`, `cleanBpm` or `streak` for test takes. Store the result in `ItemState.test { n, clean, sight, fresh, bestBpm, at }`. Placement already sets start tempos through `goalBpm`.
  - **(b) Flag the event.** `drillEvents(…, { test: true })` adds a new `RatingEvent.test`, which `earTagsOf`, Ear readiness, `practiceDays`, B01 and the streak skip.
  - **(c) Keep it out of time.** No `stats.days` entry and no ledger minutes for the test.
- Rewrite A-PM-3 around the per-take flag.
- Decide F01 for a level-test-only course: recommended none.

### R4. The pacing model assumes rates rather than modelling the triggers, and several tiers can't be reached

**Evidence**
- **The model is rates, not triggers.** pacing.mjs makes every definition a function of course hours: `E02 = floor(1.6·h)`, `E01 = floor(2·h)`, `C01 = 1.3·h^0.9`, and so on. The spec does call it "an upper-bound model", but §7.3 then reports "every band met" and "H1–H4: no failures" as evidence.
- **Fresh and sight takes have a fixed supply.** They exist only on an item's first take (channel.ts:24–33), and the item ids are fixed (e.g. `k-read:kr-five:0:R:op0`, `d-read:1:read:0`). Items on HEAD, by family:

  | Families | Items | E01 / E02 tiers (25 · 100 · 300 · 800) |
  |---|---|---|
  | k-read | 708 | IV unreachable on piano |
  | g-reading | 193 | III and IV unreachable on guitar |
  | b-read + b-posread + b-up-read | 482 | IV unreachable on bass |
  | d-read | **42** | **II–IV unreachable on drums** |
  | ear families: keys 612, guitar 648, bass 686 | — | — |

  Unreachable tiers become permanent outline pips and a "Next up" row that never closes.
- **The Ear course runs the other way.** E01 counts every cold correct Ear answer (PM §3.2), which is probably far above 2 an hour. So the four tiers would fall within the first weeks.
- **The model doesn't match the spec:**
  - F07 is modelled for every course; the spec gives it to instruments only.
  - T01 includes voice in the model, not in the spec.
  - F10 includes Ear in the model, not in the spec.
  - F16 is bass only in the model; the spec adds guitar.
  - F19 is Ear only in the model; the spec adds voice.
  - L06, D04, S03–S05 and R04's trigger aren't modelled.
  - Placement and placed levels aren't modelled: every learner starts at zero.
  - The queue runs as a weekly batch, not per save (see R2).
- **The bands were widened, and Levels left out.**
  - The accepted bands are wider than AB's approved targets: weeks 2–4 "about 2" → 1.5–4; months 2–3 "about 1" → 0.75–2.5.
  - They leave out Level badges: 29 a year for a regular learner, 53 for a dedicated one.
  - Counting all arrivals, months 2–3 is 2.7 a week, against AB's "about 1".
  - Excluding Levels may be right, since they have their own moment. But it is a change from AB that needs a stated rationale, not a silent re-scoping.

**Fix**
- **Thresholds from supply.** Make E01 and E02 thresholds per course, from the catalogue's fresh supply: tier IV ≤ about 0.6 × supply, and drop tiers above supply. Add guard **B11 "every tier reachable"**, computed from the catalogue.
- **Real tiers for Ear.** Give E01 Ear-course tiers taken from real cold-trial rates.
- **Report nothing from the model.** Present §7.3 as assumptions only, and make the B2 harness on real writers the only evidence.
- **State the band change.** Write down the Levels-apart rule and the widened bands, or restore AB's targets.

---

## 2. Major issues

### R5. A novelty-rule breach: voice "sight" counts known melodies

**Evidence**
- Voice sight-singing levels use fixed seeds: `SIGHT(1, 11, 72, 1050)` … (vocal.ts:1205–1211).
- A level passed after retries was sung from material the learner already knew.
- F06 (voice) and E02 still count "passed `v-sight` levels" as reading at sight.

**Fix:** count only a first-attempt pass of each sight item, or drop voice from E02 and F06 until voice takes carry a fresh flag.

### R6. The migration maps keys earned under rules the spec itself calls wrong

**Evidence**
- **Hands evenness.** `tech:even-3` / `even-2` map to `D05#2` / `#3`. Those were earned under the any-tempo `evenCv` rule that F10 calls a bug. Worse, `counts.evenCv` is a merged **min** that persists, so the old slow-take value keeps satisfying D05 after B0. "Counted from B0 only" never takes effect.
- **Lick vocabulary.** `tech:lick-10` (10 licks with a clean take) maps to `D08#1` (5 licks *closed*), which is a different rule.

**Fix**
- Map an old key only when the old rule implies the new one. Otherwise re-derive from data.
- Write a new counter for the new evenness rule (e.g. `evenCvTarget`) rather than reusing `evenCv`.

### R7. Sync: "unchanged" and "filtering" contradict each other, and filtering at merge loses data

**Evidence**
- **The spec says both.** D1 says `mergeBadgeLog` is "unchanged". §2.1 and §2.7 say the merge "also drops keys that aren't in the catalogue".
- **Filtering at merge loses data.** An older client that knows a smaller catalogue would strip a newer definition's keys and write the stripped log back.
- **`am` won't merge as stated.** P03's `statsDays.am` is said to "merge max per day (stats.ts:441)". But `mergeStatsDays` picks the whole day object by item count (stats.ts:440). `am` needs explicit handling.
- **Max per day undercounts.** It loses time when one day is played on two devices.

**Fix**
- Keep the merge a pure union.
- Filter at read: evaluate, display and feed only catalogue keys.
- Clean retired keys once during migration.
- Specify the `am` merge: a per-device sum, or max with that loss documented.

### R8. Guards fail on the spec's own catalogue, and some are unverifiable

**False positives**
- **B2 fails on the spec's own fact lines.** Its `/\d+\s*(of|מתוך)\s*\d+/` matches L03's "{k} of {N} areas" and F19's "{n} of {m} right".
- **B2 fails on content names.** Its `/\d+\s*\/\s*\d+/` matches item and level names carrying time signatures or subdivisions, e.g. the d-first L7 title "Snare reading in 2/4, 3/4 and 6/8" (drumFirst.ts), via `{item}` / `{level}`.

**False negatives**
- **B3's `reads` is self-declared.** It proves nothing if `BadgeCtx` exposes the raw `progress` / `settings`.
- **B3 contradicts its own intent.** It allows `bestLeague` (XP-gated, league.ts:27–31 `minXp`) and `granted` (an XP ledger) while banning `xp`.

**Gaps**
- No guard that every tier is reachable (R4).
- No guard that a test take reaches no ladder field (R3).
- B6(b) asserts F01 from a test (R3).

**Fix**
- Apply B2 to template text only. Render `{item}` / `{level}` / `{tune}` inside a `data-name` element that B2 skips, and reword L03 and F19 (e.g. "most areas at Level n", "{n} right").
- Make `BadgeCtx` the only input and give it no raw-object escape hatch. Add a static check that badgeCatalog.ts imports no storage types.
- Either drop S02 or accept it explicitly as effort-based.
- Add B11 (reachability) and B12 (test takes never reach `passLog` / `history` / `cleanBpm` / events without `test`).

---

## 3. Minor notes

**Triggers**
1. **F12 misses line licks.** Licks built from drills (`ln-*`, `src`) use the source drill's item id (licks.ts:519), not `lick:`. Use `lickItemId` / `lickLadder`.
2. **F04 has no definition of "piano family"** once `PIANO_BADGE_FAMILIES` retires. Drum items are also `hands: 'RL'` (drums.ts:933). Name the source, e.g. the course of the family.
3. **F17's kind includes the level.** The drum kind is `<level>:<name>`, so "d-first kind rock" is `5:rock`. The parser must keep the colon inside `kind`. Check whether `d-prog` belongs in the groove list.
4. **T02 tier I comes almost free.** A level's target is the top of its tempo range and its start the bottom (targetTempo.ts:15–25), so ×1.5 usually falls on the first item closed in a wide-range level. It mostly repeats F03.
5. **C01 counts jump-ahead tests,** `pathFacts.tests` (path.ts:136, "✓ by test"). That sits uneasily with "the level test never counts". "Concepts Learned" also counts any finished step with 1★. Count steps at near or closed only, and decide on `tests`.
6. **E02 is listed for the Ear course** but has no Ear-course source. E04 is a day count from a game (Pitch Memory).

**Data and runtime**
7. **P03 counts test and placement time.** The ledger includes level-test and placement minutes (practiceTime.ts:296).
8. **`settings.cleanView`** (App.tsx:1806) suppresses unlocks today. The spec doesn't say whether it still applies.
9. **The release budget is undefined at runtime.** `releaseArrivals`'s first-week budget can't be known in week 1 (moot if R2 is taken).

**Inventory and counts**
10. **Missing from §3.3:**
    - Menu.tsx:96 and CommandPalette.tsx:33 (`achievements` entries);
    - practiceTime.ts:45 (route id);
    - paper/art-core.ts:238 (the icon case);
    - Compare.tsx:11 (imports the `ProgressStats` type from achievements.ts, which "goes");
    - the existing `ui/paper/art-badge.ts`, which BadgeDisc should reuse or retire explicitly.
11. **The K count is off.** The K rows hold 11 instances (3 guitar specials + 5 exams + 2 summits + 1 set list), not 12 (§1.3).

**Screens**
12. **Contrast.** Teal (#12c9b4) and sky (#3ab8ff) sheets also need ink glyphs, not only lemon (§5.7).
13. **The card title is 28 px; the prototype is 30 px** (`.lu h2`, progress-model.html:221). The rest matches slide 6: background, kicker, 52 px lemon CTA, no particles.

**Cross-spec**
14. **Id format.** The PM v2 §6.12 placeholder fixes the ids as `level:<course>:<area>:<n>` / `courselevel:…`. The spec uses `L02:…` / `L03:…`. Add an amendment.
15. **PM v3 still lists `BadgeTone`** (tone1…top) in its rename table. A-PM-1 should be checked against v3, not v2.

---

## 4. Owner examples

| Example | Badge | Verdict |
|---|---|---|
| Persistence | P01–P05, F20, F21 | Met. Steady weeks and hours lead (O4) |
| A topic | C03 (Ear, voice), C01 | Met for Ear. Instruments only get "concepts" (see note 5) |
| A tempo rise | T02 (and T03) | Met, but tier I is nearly automatic (note 4) |
| **A new skill** | — | **Not met (R1)** |
| First time both hands | F04 | Met (keys) |
| First contrary motion | F05 | Met. The itemId check is correct, fixing old F1 |

---

## 5. To be clean

Round 2 needs:
- R1 resolved, or put to the owner with the numbers;
- R2 replaced by "earned = shown; pace the card";
- R3 as a per-take test flag through ladder, events, days and ledger, with A-PM-3 rewritten;
- R4: thresholds from catalogue supply, plus a reachability guard;
- R5–R8 fixed.

The rest of the structure stands: catalogue as data, a pure engine, no XP, hidden firsts, the records strip, the shelf, and one card per session in the Paper language.
