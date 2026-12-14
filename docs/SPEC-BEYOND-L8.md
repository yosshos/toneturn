# SPEC: Beyond Level 8 (v1, 2026-12-14)
Doc status: canonical — v1 draft for owner review: rank stays 0–8 (closed); above 8 is an open "beyond" zone of growing personal records in every area and the course; "8+" labels content only; 5 owner questions open; spec only, nothing built (2026-12-14)

Owner decision 2026-12-14 (memory `syllabus-tag-and-8plus`, section "Revised"). Mockup: `docs/mock-beyond-l8.html` (390 and 1280, Hebrew and English, back/next viewer).
Related: SPEC-PROGRESS-MODEL (levels, hint, course level), SPEC-BADGES (records strip §4, the 70 badges), SPEC-AREA-MEASURE (one evidence model), SPEC-PRACTICE-LOOP (tempo engine, own tempo), SPEC-PRACTICE-BY-SUBAREA (the 8+ steps, improvisation stages), SPEC-REPERTOIRE-READING (labels, learned), SPEC-SIGHT-READING-LADDER, SPEC-EAR-INTELLIGENCE.he.

Marks: **[V]** verified (a syllabus, Henle or a study, source named); **[I]** an app choice; **[E]** an estimate with a calibration plan. Spec only: no app code.

---

## 0. The decision in one page

1. **A person's rank is 0–8 and closed.** "Level N" means the requirements of Level N are done. Nobody is ever "Level 9" or "Level 8+".
2. **Above 8 is an open zone, "beyond", in every area and in the course level.** It has no completion, no bar, no "x of y". Progress there is a list of **personal records** that keeps growing.
3. **"8+" is a content label only** ("this piece is beyond Level 8"). It never names a person.
4. **Nothing here changes a pass or moves the 0–8 rank.** The pass rule is frozen (memory `pass-rule-freeze`). The records are new measures that read the same evidence through the same engines.
5. **Display:** an area or course at its top shows **"Level 8 · beyond"** (Hebrew **"רמה 8 · והלאה"**) and its record list. The old "Level 8 · the top of the scale" goes.

Why open records, not more levels **[V]**: self-referenced, informational feedback (your own best, measured) supports mastery goals and intrinsic motivation; expected tangible rewards for a task undermine them (Ames 1992, *J. Educ. Psych.* 84(3); Deci, Koestner & Ryan 1999, *Psych. Bull.* 125(6), meta-analysis of 128 studies). This is why records pay no XP (§6). It also keeps the rank honest: the boards stop at Grade 8 and above it there are only diplomas (§4.1), not further grades.

---

## 1. Code audit: every place the scale caps at 8 or treats 9 / beyond

Line numbers are from `redesign-v2` at `87fafe8c9`. "Keep" = it stays as it is; the reason is given.

### 1.1 The rank (stays 0–8)

| # | Site | What it does today | Change |
|---|---|---|---|
| A1 | `src/engine/progressModel.ts:22–25` `LEVEL_TOP = 8`, `VOICE_TOP = 7`, `topOf()` | the closed scale | **Keep.** It is the decision. |
| A2 | `progressModel.ts:128–133` `majorityLevel(…, top)` | course level = strict majority, loops `top → 0` | **Keep.** The course is never above 8. §3 adds `beyond` as a derived flag, not a level. |
| A3 | `progressModel.ts:186–195` `courseLevel()`; `bar = next > top … ? null` | no course bar at the top | **Keep** (no bar in the zone). Add `beyond: boolean` to `CourseLevelView` = `level === top && top === LEVEL_TOP` (§3). |
| A4 | `progressModel.ts:206–223` area bar doc ("full only at the top"); `axisRank.ts:338, 347` already set the bar to null at the top; `tiers.ts:38` `barMayBeFull` has no caller | in practice no bar is drawn at the top already | **Keep the behaviour; fix the words:** delete `barMayBeFull` and the "full only at the top" doc line (no two layers). The record list takes the bar's place (§5). |
| A5 | `src/engine/axisRank.ts:69` `courseTop`; `:227`, `:284` `'material-top'` | material ends below the course top | **Keep.** `material-top` is below 8 (missing content) and is not "beyond". |
| A6 | `src/engine/earLevel.ts:743` Ear row `top: 8` | Ear areas top at 8 | **Keep.** Ear gets the beyond zone like every area (§2.8). |
| A7 | `src/cloud/social.ts:57` reads `l` only when `0 ≤ l ≤ 8` | friends see 0–8 | **Keep.** A friend at 8 sees "Level 8 · beyond", derived on the reader from `l === 8`; no new field is sent. |
| A8 | `src/engine/practice/levelBar.ts:79–80, 115` `Math.min(8, next)` | the bar's next level never above 8 | **Keep**, plus: at 8 the bar component is not rendered (A4). |
| A9 | `src/engine/progressView.ts:157, 173` `next > 8` / `target > 8 → undefined` | no "next level" at 8 | **Keep.** The zone's line replaces "Next level" (§5.2). |

### 1.2 Content tier 9 (becomes the "8+" content label)

| # | Site | What it does today | Change |
|---|---|---|---|
| B1 | `src/engine/contentTier.ts:58` `BEYOND_L8 = 9`; `:60` `countsTowardLevels = tier ≤ 8` | 9 = diploma content, never counted toward 0–8 | **Keep the value and the rule** (owner Q1 of CALIBRATION-PIANO-GRADES). Rename the doc comment to "content label 8+". 9 is never a person's number. |
| B2 | `contentTier.ts:121` `k-rhythm-6`, `k-rhythm-7` at 9 | polyrhythm, metric modulation | **Keep.** Feeds the Time area's beyond records (§2.10). |
| B3 | `contentTier.ts:141` `jazz-9`, `k-bebop-10`, `k-harrisline-30` at 9 | Coltrane changes | **Keep.** Improvisation beyond (§2.5). |
| B4 | `contentTier.ts:159` `OWNER_BEYOND_LEVELS` (6c trading fours, `k-istage-35`) | owner Q18 2026-12-14 | **Keep.** §7 migration. |
| B5 | `src/engine/improv/stageLadder.ts:56–59` `STAGE_BEYOND_L8 = 9`; `:172` stage 6c | a beyond stage plays as L8 material | **Keep.** Merge the two constants: `STAGE_BEYOND_L8` becomes an alias of `BEYOND_L8` (one constant, no two layers). |
| B6 | `src/engine/practice/subTree.ts:21–22` `BEYOND = 9` | a third copy of the same number | **Delete**; import `BEYOND_L8`. |
| B7 | `src/engine/drills/tiers.ts:19–29` `T_TIER_NAME[9]` "Beyond Level 8 (diploma)" / "(דיפלומה)"; entries 1–8 say "Grade N" / "כיתה N"; `tiers.ts:61–64` `tTierLabel` ("T9 (…)") has no caller | old tier names, dead code | **Change:** index 9 reads "8+ · beyond Level 8" / "8+ · מעבר לרמה 8". Delete `tTierLabel`. The "כיתה" entries are a retired word (PM retirement list): flagged for the PM leftover guard. |
| B8 | `contentTier.ts:340` `tierOfGrade()` `Math.min(8, g − 1)`; `src/engine/drills/guitarTop.ts:48–54` `GUITAR_GRADE_UP` moves 21 guitar levels to grades 9–11 ("the diploma band": `g-solo-8`, `g-harris-10…13`, `g-solo-10`, …) | grades 9–11 count at T8 today | **Keep every number** (their rank credit does not move, §4.3). **Add the 8+ label:** a level whose source grade is ≥ 9 carries `plus: true` and shows "8+" (one `contentPlus(id)` read, §4.1). |

### 1.3 Repertoire labels (ARCT and the diplomas)

| # | Site | What it does today | Change |
|---|---|---|---|
**The rule for all of C (round-1 fix):** the numeric `level` of every label **stays exactly as it is** (ARCT stays 8). The 8+ is a **separate flag**, `plus?: true`, on `VerifiedLabel` and on `labelOf()`'s result. So no reader of `level` can see a 9: `repertoireArea.ts:49, 75, 197`, `src/engine/library/levelStep.ts:59, 62, 85, 97, 102` (bands and sort), `src/engine/library/schema.ts:250` (rejects `level > 8`), `src/engine/measure/sim/repReadSim.ts:180, 538`, `src/ui/TeacherProgress.tsx`, `piece/pieceDifficulty.ts` and its fit test all read the same numbers as today.

| # | Site | What it does today | Change |
|---|---|---|---|
| C1 | `src/content/library/pieceLabels.ts:47–48` `RCM_TO_LEVEL.ARCT = 8` | ARCT sits at 8 "as Level 10 does" | **Keep 8.** Add `PLUS_LISTINGS` (ARCT, LRCM; ARSM, DipABRSM, LRSM, FRSM; ATCL, LTCL, FTCL): a row from one of them gets `plus: true`. §4.1. |
| C2 | `pieceLabels.ts:81–82` `HENLE_TO_LEVEL {7: 8, 8: 8, 9: 8}` | Henle 7–9 rest only on ARCT rows | **Keep the numbers.** A Henle-only row with Henle ≥ 7 gets `plus: true` (the overlap for 7–9 is ARCT only). Henle 6 stays plain 8. |
| C3 | `pieceLabels.ts:142–146` `HENLE_OVERLAP` ARCT rows | board level 8 | **Keep**; comment that the board row is a diploma (8+). |
| C4 | `pieceLabels.ts:249–250, 304–309, 321` the ARCT rows (Bach BWV 826 Sinfonia, BWV 910; Chopin op. 66, op. 10 nos. 1, 2, 9, 12, op. 25 no. 1; Brahms op. 118 no. 2) | label 8 | **Show 8+** (`plus`). 9 pieces. |
| C5 | `pieceLabels.ts:311` `chopin-25-02` Henle 7 alone | label 8 | **Shows 8+** (through C2). |
| C6 | `src/engine/repertoireArea.ts:42, 49, 75, 197` `clampTier`, `RepCtx.level` | rank credit 0–8 | **Unchanged** (the number never exceeds 8). |
| C7 | `src/engine/piece/repState.ts:160, 171, 284`; `src/engine/piece/passageFigures.ts:426, 471` `clampTier` | tiers 0–8 | **Unchanged.** |
| C8 | `pieceLabels.ts:28` `VerifiedLabel.level`; `:353–358` `labelOf()` | 0–8 | Add `plus?: true` to both. `levelStep.ts` (`:25`, `:59`, bands keyed `instrument|level`) **keeps** these pieces in the Level 8 band, so its P10–P90 statistics do not move; only the library **display** groups `plus` items in a last "Beyond Level 8" section (§4.4). |

### 1.4 Tempo ceilings

| # | Site | What it does today | Change |
|---|---|---|---|
| D1 | `src/engine/drills/ladder.ts:521` `capped()`; `:717–723` "stay at the level's tempo" | every non-improvisation goal stops at the item's target | **Keep below the zone.** In the zone, the beyond climb (§2.1) lifts the ceiling for top-tier items only. The pass at the target is unchanged. |
| D2 | `ladder.ts:478–483` `noCeiling(itemId)` = improvisation stages only (owner 2026-12-13, commit `655c41e60`) | improvisation has no ceiling | **Generalise:** `noCeiling(item, ctx)` = improvisation stage **or** a beyond-zone item (§2.1). One predicate, no second engine. |
| D3 | `src/engine/challenge.ts:69` `CHAL_CAP = 1.2`; `:751` `ownTop()`; `:404` the challenge size cap `x.cap`; `:846` `ownTopLine` copy "120% of the target"; `src/engine/drills/keyCoach.ts:2328` `capNps = CHAL_CAP × tgt` | own tempo and challenges stop at 120 % of the target, in four places | **Keep below the zone.** For a beyond-zone item every one of the four reads one helper, `tempoRef(item)` = the target below the zone, the item's **confirmed record** in it (§2.1), so the cap keeps moving. The copy says "120 % of your record" there. |
| D4 | `src/engine/drills/stages.ts:95` `SPEED_NPS[8] = PIANO_DIPLOMA_NPS`; `:115–117` `clampTier` 0–8 | the L8 speed stage uses the diploma speed 7.0 | **Keep.** 7.0 is a waypoint inside the zone, not a ceiling. |
| D5 | `src/engine/drills/tierBounds.ts:20–22` `PIANO_DIPLOMA_NPS = 7.0` | "beyond Level 8: the diploma speed" | **Keep.** It is **[E]** (Grade 8 × 1.2, RESEARCH-TOP-TIERS, owner Q7–Q11). §2.1 shows it as a milestone, never a target. |
| D6 | `src/engine/drills/generate.ts:6729–6736` exam speeds + the diploma | the Drills levels' exam speeds | **Keep.** |
| D7 | `ladder.ts:780` `OVER_SHARE = 1.25` (badge T03 "Beyond the Target") vs D3's 1.2 | T03 needs a clean take ≥ 1.25 × target, but own tempo and challenges stop at 1.2 × | **Finding:** outside improvisation T03 looks unreachable today. The beyond climb makes it reachable for top-tier items. Below the zone: owner question Q5. The build adds a test that proves the case either way. |

### 1.5 Words and display

| # | Site | What it does today | Change |
|---|---|---|---|
| E1 | `src/engine/levelLabel.ts:106` `scaleTop` "Level {n} · the top of the scale"; used at `src/ui/AreaProgress.tsx:57`, `src/ui/SkillMap.tsx:387` on `level >= top` (voice: top 7) | the top of the scale | **Replace by course:** when `top === LEVEL_TOP` (8) → `beyond` "Level 8 · beyond" / "רמה 8 · והלאה"; when `top < 8` (voice at 7, Q4) → the existing `materialTop` words, "Top of the current material (Level 7)" (`levelLabel.ts:100`; only the words are reused, not the `material-top` status). Delete `scaleTop`; the PM leftover guard lists it. |
| E2 | `levelLabel.ts:125` `radarKey` "Rim = Level {top}" | the radar rim | **Keep.** An area at 8 sits on the rim with a small outer tick; the legend gains "tick: beyond, records growing" (§5.4). |
| E3 | `progressModel.ts:337–361` `gradeHint()`: Ear "≈ ABRSM aural 8+", bass and drums "≈ RSL 8+" at level ≥ 8; piano/guitar "Diploma" at level > 8 | **a person-facing "8+"**, against the decision (the piano "Diploma" branch is unreachable, as level never exceeds 8) | **Change:** a person at 8 reads "Covers the aural content of ABRSM 8" / "מכסה את תוכן השמיעה של ABRSM 8" (the existing `levelHint` strings, `levelLabel.ts:195`, with grade "8"), "≈ RSL 8", "≈ ABRSM 8". "8+" and the dead "Diploma" branch leave `gradeHint`; the `GradeHint.grade` doc (`:341`) loses "'Diploma', '8+'". PM §2.4 table rows (SPEC-PROGRESS-MODEL lines 666–673) are amended (§9). |
| E4 | `src/ui/TopicTree.tsx:28–46` `levelRange()`, `stepLevel()` write "L8+" and "רמה …" themselves | a content label | **Change:** one helper `contentLevelLabel(tier, lang)` in `levelLabel.ts` (its header says it is the only home of the level words, G7): "8+" in a `<bdi>`, with the legend "8+ = beyond Level 8". TopicTree calls it. The step list's "L8+" becomes "8+". |
| E5 | `TopicTree.tsx:60–68` `Tag` `'beyond'` "L8+" | the beyond tag | Reads "8+" through E4. Its legend line already exists in the tree; check its text. |
| E6 | `src/engine/drills/drums.ts:110`, `src/engine/drills/types.ts:661` "L8+ advanced" | a verdict tolerance tier, comment only | **Comment only:** "L8 and up" (so the code never says L8+ for a person). |
| E7 | `docs/mock-level-progress.html:208` `LV()` writes **"דרגה"** for level; SPEC-PRACTICE-BY-SUBAREA line 31 ("Hebrew דרגה") and line 73 ("`דרגה 4–8`") | the wrong Hebrew word (CLAUDE.md: level = רמה; דרגה = scale degree only) | **Not this spec's fix**, reported to the owner. The new mockup uses רמה. Those two docs are amended in §9. |

### 1.6 Records (the one records surface)

| # | Site | Today | Change |
|---|---|---|---|
| F1 | `src/engine/badgeEngine.ts:104–145` `records()`; SPEC-BADGES §4 "the only personal-records surface" | longest streak, best week, fastest clean (3), kit, game | **Extend, do not add a second surface.** The beyond records are new rows of the same `BadgeRecords`, grouped by area (§5.3). |
| F2 | `src/engine/badgeCatalog.ts:435–441` L05 "Area Peak" (`to ≥ top`) | the badge for reaching 8 | **Keep.** It is the zone's door: the moment says "Level 8 · beyond opens" (§6). |
| F3 | `badgeCatalog.ts:517` T02 Tempo Climb `[1.4, 1.8]`; `:532` T03 Beyond the Target `[1, 10, 50, 150]`; `:658` R02 Advanced Piece (`tier === 4`) | tempo and piece badges | **Keep the definitions** (70 stay 70). §6 says what feeds them. |

---

## 2. The beyond zone per area

### 2.0 The common rules (every area)

- **When the zone opens [I]:** an area whose shown level is 8 is in its zone. It opens at once. The first row is always "Level 8 since {date}", read from the earliest level-up record with `to ≥ 8` for that area (`ax:<course>:log:level`, `LevelUp.at`, the same source as badge L05), so the list is never empty. Voice: Q4.
- **Two kinds of record [I]:**
  - **Content records** (8+ exercises passed, 8+ stages passed, 8+ pieces learned, topics secured): each item counts by **its existing pass or learned rule, unchanged** (frozen pass rule; a piece by memory `piece-learned-one-run`). They are counts with no total ("8+ exercises passed: 7"), never "x of y".
  - **Value records** (a tempo, an evenness, a melody length): a personal best kept as a high-water mark that never falls, with its date, under the confirmed rule below.
- **Shown only when it exists and is ≥ 1** (SPEC-BADGES §4 rule). No row shows "0", "none yet", a fraction or a count of a fixed set (such as "9 of 12 keys").
- **No single lucky take (value records) [I] (round-2 fix):** a value counts only when it is **confirmed**: reached in **≥ 2 sessions** (sessions ≥ `COLD_GAP_H` apart, `measureSession.ts`; memory `sessions-not-days`), and **in each of those sessions by ≥ k qualifying takes** (k = 2; k = 1 only for long-form records, marked in their table). So a lucky take has to happen four times in two sessions. The cold-take condition of v1 is dropped: in the zone the cold check asks at the target (§2.1), so a cold condition would pin every record to the target. Retention is still checked, by the two sessions ≥ `COLD_GAP_H` apart and by spaced review. It reuses `PASS_DAYS = 2`. It does not use the one-session margin rule (`MARGIN_SHARE`), which is a pass rule.
- **One stored shape for every value record (round-2 fix) [I]:** `RecVal = { top: [{ s, v }, { s, v }] }`, where `s` is the session's start time (its first qualifying take's `at`) and `v` is that session's k-th best qualifying value (for lower-is-better values, the k-th lowest, stored negated). The confirmed value is the **second** `v` (two sessions). Per session `v` only rises during the session; across sessions only the two best are kept, so the confirmed value **only rises**. **Merge (two devices):** union the entries; two entries whose `s` are less than `COLD_GAP_H` apart are one session and keep the larger `v`; keep the two best. It is idempotent and order-free; a test proves both, and that the value never falls.
  - **Where it lives:** technique and every tempo ladder item: a field `rec` on the item (`ItemState`), synced with the item; the merge rule above goes into `drillMerge.ts` `mergeItem` (it spreads `base` today, `drillMerge.ts:83`, and would drop the other device's `rec`) and into `passUnion.ts:216` `pooledState` (twins pool their `rec` by the same rule). Evenness is a second field `recE` of the same shape. Every other value record (reading tempo, comping tempo, improvisation tempo and solo length, Ear melody length): `badgeFacts` key `rec:<course>:<record>:<scope>` with the same shape and merge.
  - **When it is written:** at take time, in its own step in `applyTake` (and in the Ear trial and band-take writers), **before** any trim, so the `passLog` trim (60), the history cap and `COLD_CAP` (60) can never lower a record. It is **not** the `passLog` push (`ladder.ts:672`), which also admits Slower and warm-up takes.
  - **A qualifying take (explicit gate):** clean; a plain working take or a challenge take; **not** a level-test take (`opts.test`), not "Slower" (`opts.slower`), not a warm-up (`wu`), not a loosen take, not a lead-in or probe, not a microphone take where MIDI is expected (`metrics.nc`); hands together; complete (every note of the exercise). Ear: a cold, unhinted trial (`markCold`).
  - **Content records are not stored:** they are counts over sticky passes and learned records, which never fall. A content record with an accuracy rule (Ear chord qualities) is stored once met as a set in `badgeFacts` (`rec:ear:<area>:chordq`, merge union), so later trials never remove a quality.
  - Items are per key and per hands already (`generate.ts:407` `itemIdOf`: family, kind, key, hands), so `cb(item, key)` is one item's confirmed `rec`.
- **Hidden takes do not count:** the gate above, plus hinted answers. Nothing here changes how these takes count for passes today.
- **Hands:** only hands-together takes set a piano technique record. Hands-separately items are not record items.
- **Synced data only** (SPEC-BADGES D17): drill items, sticky passes, piece learned records, improvisation stage passes and Ear trials all sync today. No device-local field is read.
- **Records never change a pass, a rank, a review or the offer gate.** They are read-only over existing state, plus the one new climb rule in §2.1 (which changes practice tempo, never the pass).
- **Challenge keeps rising (memory `challenge-rises-without-rank`):** in the zone the rank is flat forever, so the working edge must keep moving. The beyond climb (§2.1) and the 8+ content offer (§4.4) do that.

### 2.1 Technique (keys, guitar, bass): the beyond climb and its records

**Content served [I]:** the area's Level 8 items once passed, and its 8+ steps (SPEC-PRACTICE-BY-SUBAREA moved 231 steps to 8+: `k-mmhm`, `k-modes`, `k-cadlib`, `k-reharm`, `k-tpair`, `k-harrisline`; and the 8+ technique such as double 6ths beyond `advanced-13`).

**The beyond climb [I] (a practice-tempo rule change; step 0 numbers in §10):** for an item that is (a) in an area whose level high-water is 8, (b) of content tier ≥ 8, and (c) closed **with a stored `closedAt`** (`types.ts:1389`; set once in `withItemDates`, `ladder.ts:835`; merged earliest, `drillMerge.ts:182`; sticky; never the recomputed `itemClosed`, which can flicker as `passLog` is trimmed), `noCeiling(item, ctx)` is true (D2). The tempo engine then raises the goal past the target with the same `ladderUp` step as improvisation, and the four caps of D3 read `tempoRef(item)` = max(target, the confirmed record). `ownTop(target, cap)` (`challenge.ts:751`) and its callers (`:792`, `:813`) take `tempoRef(item)` in place of `target`; `noCeiling` gains its `ctx` argument at its one caller (`ladder.ts:717, 723`) and in `tests/improvNoCeiling.test.ts`. Misses drop by severity as today.

**What the climb must not touch (each is a build test):**
- the pass at the target, the cold checks and spaced review: **measuring, cold-check and review takes ask at the target**, never at the climbed goal (records do not need them: §2.0's rule reads plain and challenge takes) (the build sets their ask to `min(goal, target)` for a zone item; own tempo already yields to a measuring take, `challenge.ts` `OwnIn.measuring`); only plain working takes climb;
- the offer gate and `areaRound`: they read passes and levels, never `goalBpm` (build check with a grep of `goalBpm` readers);
- the next session's start: `reachedOf` / `CATCH_UP` (`ladder.ts:702–708`) start the warm-up from the last clean tempo, as improvisation does today since `655c41e60`; the warm-up share (`WARM_SHARE`) keeps it under the working tempo;
- a no-stall sweep: pass, review and level outcomes are identical with the climb on and off for the beginner, struggling and expert profiles (invariant I25).

**Records [I]:**

| Record | Definition | Shown as |
|---|---|---|
| **Best key tempo** per family (major scales, minor scales, arpeggios, dominant / diminished 7ths, chromatic, octaves, double 3rds, double 6ths, …) | the highest `cb` over the family's **top-tier items** (content tier ≥ 8, hands together), one item per key. A family with no tier-8 item has no row. Lower-tier items of the family never feed it (they stop at their target). | "Minor scales · ♩112 (E♭ minor)" |
| **12-key tempo** per family | the minimum of `cb` over the 12 keys, defined only when all 12 have a confirmed value. It never falls (each `cb` only rises). Shown beside the best key tempo once it exists; never a key count before that. | "Major scales · ♩104 in all 12 keys" |
| **Evenness at tempo** (piano, MIDI) | worst-hand CV (`worstCv` over `cvR`, `cvL`) on qualifying takes at ≥ the Level 8 target; confirmed and stored as `recE` (§2.0, lower is better). | "Evenness 6 % at ♩88 or faster (lower is more even)" |
| **8+ exercises passed** | content record: the count of 8+ steps passed by the frozen pass rule: content tier 9 (never counted toward 0–8) **and** levels with the `plus` label (guitar grades 9–11, B8, which also count toward Level 8 as today). Listed by name. | "8+ exercises passed: 7" with the list |

**Why minimum over 12 keys [I]:** owner rule `all-12-keys`: every technique drill runs in all 12 keys. One fast key is not mastery.

**Milestones on the way [V/E]:** the record row may name the waypoint it passed, never as a target: ABRSM Grade 8 scales 𝅗𝅥 = 88 in four-quaver groups = 5.87 n/s **[V]** (ABRSM Piano Scales 2021–2028, via CALIBRATION-PIANO-GRADES §5.1, `tierBounds.ts:13–19`); the app's diploma speed 7.0 n/s **[E]** (G8 × 1.2, RESEARCH-TOP-TIERS); RCM Level 10 scales ♩ = 120 in 16ths = 8.0 n/s **[V]** (RCM Piano Syllabus 2022, CALIBRATION-PIANO-GRADES line 73). Guitar and bass use their own tables (`GUITAR_SPEED_NPS[8]`, `BASS_SPEED_NPS[8]`, both **[E]**).

### 2.2 Scales and arpeggios

They are the technique families of §2.1 and use its records. The decision's own example ("scales beyond the target tempo required for scale mastery") is the 12-key tempo row. Scales, arpeggios and the double-note families each get their own row, because the families are separate tempo scales (owner `top-tiers-decisions`: arpeggios by scale-equivalent tempo; octaves 0.63).

### 2.3 Repertoire

**Content served [V+I]:** the 8+ pieces (§4): 10 library pieces today (C4, C5), plus any diploma-listed piece added later. Offered as in §4.4.

**Records [I]:**

| Record | Definition | Shown as |
|---|---|---|
| **8+ pieces learned** | pieces with the 8+ label that are learned by the existing rule (one clean whole run at target; memory `piece-learned-one-run`; the sticky `rep:` record). Listed with the listing source. | "Chopin, Étude op. 10 no. 12 · 8+ · RCM ARCT · learned 3 Dec" |
| **Level 8 and 8+ pieces learned** (count) | learned pieces credited at ≥ 8. It only rises. | "Level 8 and 8+ pieces learned: 6" |
| **By heart, 8+** | an 8+ piece passed by heart (the R03 By Heart source). | listed with "by heart" |
| **Fully learned (with ornaments)** | the second mark of memory `ornaments-two-marks`, on an 8+ piece | listed with "with ornaments" |

### 2.4 Sight-reading

**Content served [I]:** fresh Level 8 reading material (SPEC-SIGHT-READING-LADDER top rung), then "quick study" length pieces. A diploma has a reading component **[V, re-check at build]**: DipABRSM performance includes a quick study (ABRSM diploma syllabus; abrsm.org refuses automated fetches, see `pieceLabels.ts` header, so it is re-read by hand at build). No board grades reading above that, so the zone's content order is **[I]**.

**Records [I]:**

| Record | Definition | Shown as |
|---|---|---|
| **Fresh Level 8 passages read clean** | count of fresh passages (never seen; the existing freshness rule) read clean at the Level 8 reading target. Fresh by definition, so each counts once. | "Fresh Level 8 passages read clean: 14" |
| **Reading tempo** | the confirmed tempo (§2.0, k = 2): two sessions, each with ≥ 2 different fresh passages read clean at that tempo or above. Stored as `rec:<course>:readTempo`. | "Reading tempo ♩76 on new music" |

### 2.5 Improvisation

**Content served [V+I]:** the beyond stages (6c trading fours; Coltrane changes `jazz-9`, `k-bebop-10`, `k-harrisline-30`), bebop lines above the L8 band ("240+ is L8+", SPEC-PRACTICE-BY-SUBAREA §5 row 8a), and the no-ceiling tempo (D2). Placement of Coltrane changes as diploma content: CALIBRATION-PIANO-GRADES §5.2 **[V as cited there]**; the rest is the owner's Q18 (2026-12-14).

**Records [I]:**

| Record | Definition | Shown as |
|---|---|---|
| **Beyond stages passed** | 8+ stages passed by the stage pass rule (unchanged). Listed. | "Trading fours · passed 10 Dec" |
| **Tempo on a top stage** per form (blues, rhythm changes, a standard) | the confirmed best tempo (§2.0) of **counted** takes only: novel lines (`improvEvidence.ts` `NOVELTY_MAX` 0.8), ≥ 8 notes over ≥ 1 chorus. A repeated line is practice and never sets it. | "Bebop at tempo · blues · ♩232" |
| **Longest counted solo** on a top stage | the most choruses in one counted take (novel lines, as above), confirmed in 2 sessions with **k = 1** (long form). Open: forms can be repeated. | "Blues · 6 choruses in one take" |

### 2.6 Comping

**Content served [I]:** Level 8 voicings (drop 2 & 4, two-hand, tensions) over whole standards with the band, then the 8+ comping steps.

**Records [I]:**

| Record | Definition | Shown as |
|---|---|---|
| **Comping tempo** per feel (swing, bossa, ballad) | the confirmed best tempo of a clean whole-form band take at Level 8 voicings (the existing band-take verdict). | "Swing comping · ♩208" |
| **Standards comped in all their keys** | (standard, key) pairs passed at Level 8 voicings; the count only rises. | "Standards comped: 9 standard-keys" |

### 2.7 Harmony, Touch, Time, Solo piano, By ear (keys); Chord-melody (guitar); Lines (bass); Drums

One generic rule **[I]**: the zone shows (a) **8+ exercises passed** (as §2.1) and (b) a **12-key tempo** row for every family in the area that has a tempo ladder. Time adds the 8+ polyrhythm and metric-modulation steps (B2). Drums extend the existing kit records (`drumRecords.ts:19` `levelRecord`, "Rudiment Rush" `badgeFacts.rushBpm`) with the confirmed rule, per rudiment, keyless (no 12-key condition). By ear uses the Ear records of §2.8 for its fresh items.

### 2.8 Ear (melody, harmony, rhythm, reading, theory and improvisation areas of the Ear course)

**Content served [I]:** no board grades aural above Grade 8 **[V]** (ABRSM aural tests end at Grade 8; the diplomas have no aural test). So the zone serves the existing generators past their Level 8 settings: longer melodies, chromatic and modulating lines, extended and altered chord qualities, faster harmonic rhythm, polyrhythms. The generators already take these as parameters where they exist; a generator without a length or vocabulary parameter is listed as a build gap, not faked.

**Records [I]** (cold trials only: the first 5 per exercise per 8 h, `earLevel.ts` `COLD_WINDOW_MS`, `markCold`; hinted answers never count):

| Record | Definition | Shown as |
|---|---|---|
| **Longest melody by ear** | the most notes in a melody dictated right on cold trials, confirmed as §2.0 (k = 2). | "Longest melody by ear: 16 notes" |
| **Chord qualities named** | content record: the number of chord qualities each named right on ≥ 8 cold trials in ≥ 3 sessions at ≥ 0.9 accuracy (the existing `readinessThreshold`, so guessing among k choices cannot reach it). Rises; the vocabulary is open (extended and altered qualities). | "Chord qualities you name at sight: 14" |

A plain count of right answers is **not** a record (round-1 fix): it rewards volume and guessing. Stored as §2.0 (`rec:ear:<area>:melody`, k = 2), written at trial time; chord qualities as a set once met (§2.0).

Elo stays internal and is never shown (PM decision); none of these is a rating.

### 2.9 Theory

**Content served [V+I]:** ABRSM theory grades end at Grade 8 **[V]**. RCM lists ARCT-level theory (harmony and counterpoint, analysis, history) above Level 10 **[V, re-check at build]** (RCM Theory Syllabus). The app's math-theory topics above Level 8 (memory `math-theory-plan`) are **[I]** and verified-only (memory `only-verified-theory`).

**Records [I]:** **8+ topics secured** (content record: the existing "secured" rule, the C03 source), listed. No answer counts (as §2.8).

### 2.10 Voice

Voice tops at Level 7 today (owner Q12, `VOICE_TOP = 7`). See Q4. The voice records already exist as measured facts (range mapped V04, steady note V02, fine pitch E05, octave in tune V03). If the zone opens for voice: **highest and lowest note sung in tune** (confirmed in 2 sessions), **longest steady note** (seconds), **finest pitch** (cents, lower is better), all from those facts.

### 2.11 Coverage

**Courses:** keys, guitar, bass, drums, ear: yes. Voice: Q4.

**Modules × records** (every module feeds the same item state, so a record comes from wherever the take was played; memory `unified-engines`):

| Module | Tempo records | Content records | Fresh records |
|---|---|---|---|
| Key session (By key) | yes | yes | yes (its fresh slot) |
| By topic | yes | yes | — |
| Daily workout and its blocks | yes | yes | yes |
| Licks | tempo of a lick family (same rule) | — | — |
| Encore | — | — | — (own goal tempo; not a record item) |
| Piece coach | — | 8+ pieces learned | — |
| Level test, promotion rounds | never (test takes are hidden, §2.0) | never | never |
| My song | — | — (no verified label) | — |
| Games | never (XP only, memory `zoomout-decisions`) | never | never |

**Inputs:** MIDI: all records. Microphone: tempo records only where the take is judged on the microphone today; Touch and evenness are MIDI-only, so a microphone learner sees no evenness row ("not measured", never a guess; SPEC-AREA-MEASURE §2.8). No input (theory, ear taps): the Ear and Theory records.

---

## 3. The course level and "beyond"

- **Course level** stays the strict majority (`majorityLevel`, A2). It is 8 when more than half the counted areas are at 8.
- **Course at 8 [I]:** the course hero reads "Keys · Level 8 · beyond" with no bar. Under it: the three newest records across the course and "All records". The radar's areas at 8 carry the outer tick (E2).
- **Course below 8, some areas at 8 [I]:** the hero shows the course level and its bar to the next level as today ("To Level 8: 5 of the 6 areas needed are there"). Each area at 8 reads "Level 8 · beyond" on its own row, with its newest record in place of a bar. The course's record list includes these areas' records.
- **Every area at 8 [I]:** the hero reads "Level 8 · beyond · every area" (the existing `allAreas` phrase joined to `beyond`). There is no further state; the list keeps growing.
- **Several courses:** each course has its own zone. Profile shows each course's level as today; a course at 8 adds "· beyond". There is no cross-course number.
- **Friends and leagues:** friends see "Level 8 · beyond" (A7). Records are personal and not shared (SPEC-BADGES §4: no card, no feed). Q3 asks about pinning one.

---

## 4. The content label 8+

### 4.1 The mapping [V]

| Source | Listing | Label | Source checked |
|---|---|---|---|
| ABRSM | Grade 8 | 8 | ABRSM Piano 2025 & 2026 (`pieceLabels.ts`, read 2026-12-10) |
| ABRSM | ARSM, DipABRSM, LRSM, FRSM | **8+** | ABRSM diploma syllabus: diplomas are taken after Grade 8 [V, re-read by hand at build] |
| Trinity | Grade 8 | 8 | Trinity list from 2023 (read 2026-12-10) |
| Trinity | ATCL, LTCL, FTCL | **8+** | Trinity diploma syllabus [V, re-read at build] |
| RCM | Level 10 | 8 | RCM Piano Syllabus 2022; overlap median (`RCM_OVERLAP`) |
| RCM | ARCT Performer, LRCM | **8+** | RCM 2022: "the diploma above Level 10" (`pieceLabels.ts:47`, read 2026-12-10) |
| Henle | 7–9 | **8+** | re-derived overlap (C2); Henle 6 stays 8 |

**Ties:** the existing order holds: ABRSM, then Trinity, then RCM; Henle only when no board lists the piece. A piece listed at ABRSM Grade 8 and at ARCT is **8**. There is no number above 8+: diploma names are shown as the source ("RCM ARCT"), not as levels 9, 10. This keeps the zone open. The label number stays 8 in every case; `plus: true` makes it show "8+" (C rule, §1.3).

### 4.2 Effect on existing verified labels

Ten library pieces now show 8+ instead of 8 (C4, C5): Bach BWV 826 Sinfonia, Bach BWV 910, Chopin op. 66, Chopin op. 10 nos. 1, 2, 9, 12, op. 25 nos. 1 and 2, Brahms op. 118 no. 2. Chopin op. 10 no. 9 is Henle 6 but RCM ARCT lists "any one of op. 10", and a board listing beats Henle, so it is 8+. No other row moves. The `pieceDifficulty` model fit (`tests/pieceDifficulty.test.ts`) reads the label rows. Their `level` stays 8, so the fit does not move; only the shown label reads 8+.

### 4.3 No rank change [I]

Today these ten pieces count as Level 8 repertoire. The relabel keeps that by construction: their `level` stays 8 and only `plus` is added, so a learned diploma piece still proves Level 8, exactly as today, and no code path can read a 9 for a piece. The same holds for guitar grades 9–11 (B8). Drill content at 8+ keeps today's rule (never counted, B1). So no learner's rank evidence moves in either direction. Only the label and the records read the 8+.

### 4.4 How 8+ content is offered

- **Always playable** (memory `heart-of-the-app`): a learner at any level may open any 8+ piece or step from the library or the tree. It carries the "8+" tag with its legend, as "above your level" works today.
- **Suggested only in the zone [I]:** the offer gate (PM §15) suggests 8+ content in "what next", the shelf and the key session's variation slot only when the area is at 8. Below 8, the next level's content comes first, as today.
- **The shelf:** Repertoire gets a "Beyond Level 8" section, shown at the end of the level list for a learner whose Repertoire is at 8 (and as the last section for everyone else, folded). Each piece shows the "8+" tag and its source ("RCM ARCT"). The "In syllabus" tag (same owner decision, item 1) applies to diploma listings too.
- **The Path:** a last open section, "Beyond Level 8", lists the area's 8+ steps. It has no "units left" count and no completion state.

---

## 5. Display

### 5.1 Words (all in `levelLabel.ts`, E1, E4)

| Key | en | he |
|---|---|---|
| `beyond` | Level {n} · beyond | רמה {n} · והלאה |
| `beyondAll` | Level {n} · beyond · every area | רמה {n} · והלאה · כל התחומים |
| `beyondSince` | Level {n} since {date} | ברמה {n} מאז {date} (number and date each in a `<bdi>`) |
| `beyondOpen` | Level 8 reached. From here on, your records keep growing. | הגעתם לרמה 8. מכאן והלאה השיאים שלכם ממשיכים לגדול. |
| `contentPlus` | 8+ | 8+ |
| `contentPlusLegend` | 8+ = beyond Level 8 | 8+ = מעבר לרמה 8 |
| `recordsHead` | Records | שיאים |
| `newRecord` | New record: {record} | שיא חדש: {record} |
| `allRecords` | All records | כל השיאים |

Hebrew: "רמה" is the level word (never "דרגה"). English area names, tempos and ranges sit in their own `<bdi>`; no isolate holds a list. "והלאה" ("and onward") was chosen over "ומעלה" ("and above"), which reads as a rank of 8+.

### 5.2 The area in its zone

- The level line reads "Level 8 · beyond". No bar is drawn. The "Next level" gap line is replaced by the area's newest record, in one line.
- The detail opens the area's record list: the first row is "Level 8 since {date}", then the records newest first, each with its value, its date and, if set in this session or the last 7 days, a small text tag "new".
- Every mark has a legend: the "8+" tag ("8+ = beyond Level 8") and the "new" tag (text, self-explaining).
- Nothing in the zone counts down or fills.

### 5.3 The records list (SPEC-BADGES §4 extended)

Progress → Badges keeps its Records strip (streak, best week, fastest, kit, game) and gains **"Beyond Level 8"** groups, one per area in its zone, each with at most 4 rows plus "All records" (the full list on the area page). Profile's two-record line may show one beyond record (newest).

### 5.4 Radar

An area at 8 sits on the rim, with a short outer tick. The radar legend adds: "Tick past the rim: Level 8 · beyond, records growing".

### 5.5 Session end and the moment

- **Reaching 8** keeps the level-up moment (L05 Area Peak) and adds the line `beyondOpen`.
- **A new record** gets one line in the session summary (the unified debrief): "New record: Major scales ♩108 in all 12 keys". At most 2 record lines per session; no card, no sound, no XP (records are not badges; SPEC-BADGES §4).
- **A missed record attempt** shows nothing. The take's own diagnosis line (memory `never-bare-not-yet`) is unchanged.

### 5.6 Screen rules (checked in the mockup)

No emoji; no zeros (rows exist only when ≥ 1); every set of marks has a legend; text fits its button; English names and tempos in `<bdi>`; 390 and 1280; Hebrew RTL and English. The mockup's sample data uses long real names ("Minor scales, harmonic and melodic, 4 octaves").

**Mockup:** `docs/mock-beyond-l8.html`, 5 screens × (390, 1280 where relevant) × (he, en), with the back/next viewer of `mock-level-progress.html`.

**Differences from the approved mockups:** (1) a new record row component (name, value, date, "new" tag) not in `mock-level-progress.html`; it reuses its `.rows` / `.r` tokens; (2) the area row at 8 has no bar (the approved mockup always drew a bar); (3) the radar tick is described here but not drawn (the approved progress mockup has no radar frame); (4) Hebrew level word is רמה, where `mock-level-progress.html` wrote דרגה (E7).

---

## 6. Badges, XP and leagues (everything connects)

- **The 70 badges stay 70** (owner `badge-decisions`). No new badge.
- **L05 Area Peak** is the door to the zone (F2).
- **T01 At Target Tempo** counts 8+ items passed at their target, as any item.
- **T02 Tempo Climb** (×1.4, ×1.8 of the first clean tempo, ≥ 14 days) and **T03 Beyond the Target** (≥ 1.25 × target after the close) become reachable through the beyond climb on top-tier items. Their definitions do not change (D7).
- **D01 Around the Keys** counts the extra keys of the 12-key tempo work, as any key pass.
- **R01 Standards, R02 Advanced Piece, R03 By Heart** count 8+ pieces like any piece of their tier (R02 reads its own tier rule; an 8+ piece is ≥ its tier).
- **E01, E02** (fresh by ear, read at sight) count the zone's fresh items.
- **XP [I]:** beyond practice earns the normal practice XP per take, nothing more. Records pay no XP (as badges, owner D2 of `badge-decisions`), and there is no level-up in the zone, so no +100. Rationale: an XP reward per record would pay for a volume of tiny tempo steps, and expected rewards undermine intrinsic motivation (Deci et al. 1999, §0).
- **Leagues:** weekly XP from practice, unchanged. A player in the zone competes by practice like everyone. **Momentum** counts real level-ups only, so it does not move in the zone (PM decision); the session line "New record" is the zone's moment instead.
- **Streak, steady weeks, hours:** unchanged.
- **Path, map, XP, leagues, level (memory `everything-connects`):** Path gets the "Beyond Level 8" section (§4.4); the skill map gets the tick (§5.4); XP and leagues as above; level as §3.

---

## 7. Migration (no user loses anything)

- **No stored rank is above 8 today.** Area and course high-waters are 0–8 (`mergeHW`, A7 checks `l ≤ 8`), so no rank migrates.
- **Content at 9 stays 9:** `k-rhythm-6/7`, the Coltrane levels, 6c trading fours (`k-istage-35`, owner Q18), and every 8+ step keep their id, their passes and their sticky records. A learner who already passed 6c keeps the pass; it now also shows as a "Beyond stages passed" record once the area reaches 8. Below 8, the pass is kept and shown in the tree as today with the "8+" tag.
- **Pieces relabelled 8 → 8+:** a learned one keeps its learned record and its Level 8 rank credit (§4.3). It now also appears as an 8+ piece learned.
- **Records backfill [I]:** at first run, the records are computed from the synced history that already exists (cold records, pass logs, Ear trials, piece records). The confirmed rule applies to history too: no record is granted from a single old take. A backfilled record has its real date; it never makes a "new record" line (the line is only for a record set in a session after the build).
- **Item state:** the beyond climb lifts a ceiling only on items that qualify (§2.1). An item whose goal sits at its target simply starts climbing on its next clean streak. No stored field is rewritten.
- **Caps and trims** (`COLD_CAP = 60`, `ladder.ts:104`; `passLog` 60, `ladder.ts:673`): the record inputs are written at take time (§2.0, item field `rec`; Ear in `badgeFacts` `rec:*`), before any trim, and they only rise, so no trim can lower a record. The backfill reads whatever history is left at first run; a record older than the kept history is simply not backfilled (no users yet, memory `no-active-users`).

---

## 8. Owner questions (5, each with a default)

| # | Question | Default |
|---|---|---|
| Q1 | **8+ pieces and the Level 8 rank:** should a learned diploma piece (8+) still count as Level 8 repertoire evidence, as the ten ARCT pieces do today? | **Yes.** The piece's `level` stays 8 and only the `plus` label is added, so no learner's rank moves (§4.3). 8+ drill steps stay uncounted (CALIBRATION Q1). |
| Q2 | **Where the beyond climb applies:** only top-tier items in an area at Level 8, or every passed item? | **Only top-tier items in an area at 8** (§2.1). Below the zone the target stays the ceiling and the next level comes first. |
| Q3 | **Sharing a record:** may a learner pin one beyond record to the profile for friends? | **No** in v1. Records stay personal (SPEC-BADGES §4). |
| Q4 | **Voice tops at Level 7:** open a voice beyond zone at 7, or only when voice Level 8 opens (RESEARCH-TOP-TIERS Appendix A)? | **Only at 8.** "Beyond" always means past Level 8. Voice at 7 keeps "Top of the current material" and shows its existing records under "Records". |
| Q5 | **Badge T03 "Beyond the Target" is unreachable below the zone** (it needs 1.25 × target; own tempo and challenges stop at 1.2 ×, D7). This is a badge-reachability decision: leave T03 to the zone, or lower its share to 1.2 so learners below 8 can earn it? | **Leave it to the zone.** No badge rule changes; T03 becomes a beyond badge in practice, and its "Next up" never shows below the zone. |

---

## 9. Amendments to other docs (applied there after approval)

| Doc | Amendment |
|---|---|
| SPEC-PROGRESS-MODEL §2.4 (lines 666–673) | The hint at Level 8 reads "≈ ABRSM 8", "≈ RSL 8", "Covers the aural content of ABRSM 8"; remove "8+", "Diploma", "L8 = diploma or beyond" from the person hint (E3). §2.3: `CourseLevelView.beyond`. §2.5: the words of §5.1; retire `scaleTop`. |
| SPEC-BADGES §4, §5.4 | The "Beyond Level 8" record groups (§5.3), the confirmed rule (§2.0), `badgeFacts` `rec:*` (§7). |
| SPEC-PRACTICE-BY-SUBAREA §0 (line 31), §2.1 (line 73), §2.2 | Hebrew level word רמה, not דרגה; the content label "8+" (not "L8+"). |
| SPEC-PRACTICE-LOOP (own tempo) | In the zone, the own-tempo cap is 1.2 × the confirmed record (D3). |
| SPEC-REPERTOIRE-READING §2.3 | The diploma rows of §4.1; ARCT, LRCM, the ABRSM and Trinity diplomas and Henle 7–9 carry `plus` (shown 8+); `level` stays 8. |
| `docs/mock-level-progress.html` | `LV()` uses רמה (E7). |

---

## 10. spec-check (checklist answers)

**Step 0 (resolution gate):** the pass rule, the rank rule and every badge stay. **One practice-tempo rule changes:** the beyond climb (§2.1, D2, D3). Its three numbers: (1) **learner-facing delta:** none on any pass, level or review day; for a learner at Level 8 in an area, plain working takes on closed top-tier items keep climbing instead of stopping at the target (today such a learner gets no tempo challenge on those items at all); (2) **cost:** about 4–6 agent-hours, test files touched about 4 (ladder, challenge, keyCoach, the no-stall sweep); (3) **safety net:** the pass and review read the target, not the goal, and the climb is one predicate (`noCeiling`) that can be switched off. Evidence is the owner's decision, not a sim. `churn.py 7` (run from the main checkout, 2026-12-14): 43 of 719 commits re-ran sims or goldens; re-opened constants `RECORD_MIN`, `RECORD_SHARE` (not touched here). Verdict: build only after the owner approves Q2.

1. **Evidence unit and clean:** the existing clean verdict per take; records add the confirmed rule (§2.0): ≥ 2 sessions, each with ≥ 2 qualifying takes at the value.
2. **Pass rule:** unchanged. Records count sessions (`COLD_GAP_H`), never days.
3. **Memory vs skill:** tempo records are on fixed material, which is the point of a tempo record; two sessions ≥ `COLD_GAP_H` apart, two takes in each, keep it honest; spaced review re-checks the item at its target as today. Fresh records (reading, ear) count only never-seen items. Improvisation records count only novel lines (`NOVELTY_MAX`).
4. **Take → tier → level:** unchanged (`creditOf`, `axisRankStageA`, `promote()`). Records never write rank.
5. **Ready → round → level:** n/a in the zone (no further level). Reaching 8 uses the existing round.
6. **Challenge keeps rising:** the beyond climb and the 8+ offer (§2.0, §2.1, §4.4).
7. **Courses:** §2.11 (voice: Q4).
8. **Modules:** §2.11 table.
9. **Inputs:** §2.11.
10. **Beginner day 1:** sees nothing new. The zone appears only at Level 8; the 8+ tag has its legend wherever content is browsed.
11. **Returner (2 weeks, 3 months):** records never fall; spaced review and current form work as today. A returner's first takes may be slow; they set no record and show no loss.
12. **Strong player placed high:** a placement is not a level (PM §2.8), so a placed-8 learner sees "Placed: Level 8" until confirmed, and the zone opens at the confirmed 8. Their 8+ content is playable at once (§4.4).
13. **Teacher view:** shows "Level 8 · beyond" and the student's record list read-only; the teacher's "Beyond" tag (PM M6) stays the offer-ceiling tag and is renamed only in text if it clashes (build check).
14. **Offline, reload, device switch:** records are derived from synced data and stored high-water in `badgeFacts` (merge max), so a reload or a second device never loses one.
15. **Gaming:** one lucky take → no value record (2 sessions × 2 takes). Guessing or answering many easy questions → no Ear record (no answer counts; chord qualities need 0.9 over ≥ 8 cold trials in 3 sessions). Partial or one-hand takes → no evenness record (complete, hands-together takes only). Repeating a lick → no improvisation record (novelty). Slower own tempo → no record. Tiny sessions → sessions must be ≥ `COLD_GAP_H` apart. Tempo farming by small steps → no XP per record.
16. **Wrongly held back:** records never hold anything back; the rank and the pass are unchanged. A microphone learner sees no evenness row instead of a guess.
17. **Constants:** 2 sessions = the existing `PASS_DAYS`; 2 takes per session **[I]** (guess; calibrate on the two calibration accounts: share of records later re-met in the next 3 sessions, target ≥ 80 %); 1.2 × record = the existing `CHAL_CAP` **[I]**; 7-day "new" tag **[I]**; 2 record lines per session **[I]**; diploma 7.0 n/s **[E]** (shown only as a milestone; calibrate on the owner's two calibration accounts). No new threshold decides a pass.
18–19a. **Display:** mockup frames at 390 and 1280, he and en, long real names. Screenshots are taken at build (the owner was practising during this draft, so no browser was run).
20. **No two layers:** delete `subTree.ts BEYOND`, merge `STAGE_BEYOND_L8` into `BEYOND_L8`, delete `scaleTop`, remove "8+"/"Diploma" from the person hint, one `contentLevelLabel()` helper instead of TopicTree's own strings, records only in the one strip.
21. **Amendments:** §9; SPECS-INDEX row added.
22. **Owner principles checked:** pass-rule-freeze, promotion-not-full-bars, challenge-rises-without-rank, heart-of-the-app, progress-model-decisions, top-tiers-decisions, never-bare-not-yet, no-discouraging-zeros, unified-engines, badge-decisions, sessions-not-days, all-12-keys, everything-connects, symbol-legend, text-fits-buttons, us-copyright-law (no new music), only-verified-theory.

**Adversarial simulation (step 2):** at build, with the real functions: a lucky-sloppy learner (p = 0.3 / 0.5 / 0.7) must not get a confirmed record at p = 0.3 more than about 40 % as often as at p = 0.7 for the same tempo; a memoriser gets no improvisation record; a returner's records never fall; an expert's beyond climb rises every clean streak (invariant I25 of the no-stall sweep). Not run now: the functions do not exist yet, and the owner was practising.

---

## 11. Build phases (for the builder; after owner approval)

1. **Labels and words:** E3, E4, E1, B5–B8, C1–C5; guards for "8+" never on a person (a principle sweep over every level-text call: a person's level text never contains "8+" or "Diploma").
2. **Records engine:** the confirmed rule and the record rows in `badgeEngine.records()`; `badgeFacts` `rec:*`; backfill; tests per record with long histories (cold-cap trim, 2 devices).
3. **Beyond climb:** `noCeiling(item, ctx)`, the own-tempo cap on the record; the no-stall expert sweep; the T02 / T03 reachability test.
4. **Display:** area row, area page, course hero, records groups, radar tick, session line, shelf section, Path section; screenshots he/en at 390 and 1280.
5. **Amendments** of §9 applied to their docs.

---

## 12. Changelog

- **v1 (2026-12-14), after red-team round 2** (3 blockers, 9 minors): the cold-take condition is dropped (it pinned records to the target once cold checks ask at the target); value records are confirmed by 2 sessions × 2 qualifying takes; one stored shape `RecVal` with a session-time merge for every value record (item field `rec` / `recE`, else `badgeFacts` `rec:*`), written by an explicit qualifying-take gate, not the `passLog` push; `mergeItem` and `pooledState` keep `rec`; the family record reads only top-tier items; guitar 9–11 count as 8+ records; voice reuses `materialTop` words; `levelStep` bands unchanged; `ownTop` and `noCeiling` signatures named. Mockup: legend moved up, wider area names, shelf legend without "new".
- **v1 (2026-12-14), after red-team round 1** (fresh-context review; 7 blockers, 8 minors): the 8+ label is a `plus` flag, never a level 9 (no reader of `level` changes: `levelStep.ts`, `schema.ts:250`, sims, teacher view); guitar grades 9–11 get the flag too (B8 was wrong); `scaleTop` replaced per course, voice keeps its own line; no key counts or answer counts as records; value records stored at take time as `rec` (`cb = min(M2, C1)`), never lost to a trim; the beyond climb is declared a practice-tempo rule change with step-0 numbers, a sticky `closedAt` condition, measuring and review takes at the target, and the two missed 1.2 × caps (`keyCoach.ts:2328`, `challenge.ts:404`); A4 and B7 corrected; the date of "Level 8 since" named; evenness on complete takes only; Q5 framed as a badge decision. The mockup is `docs/mock-beyond-l8.html`.
