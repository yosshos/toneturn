# AUDIT: piano path rating vs content tier (2026-12-19)

Read-only diagnosis. No `src/` change. Owner rule: `one-source-derived` (each fact stored once, the rest derived).
Method: a scratch vitest (not committed) read, for all 1052 piano levels in `catalog()`, the path rating (`techDifficulty`) and `contentTierOf`, and mapped the rating to a tier with `tierOfRating` (the same bands as `tierBase`: T0 under 790, T1 790-879, T2 880-1059, T3 1060-1149, T4 1150-1239, T5 1240-1329, T6 1330-1419, T7 1420-1509, T8 1510 and up; cap 1900).

## 1. Result

- **344 of 1052 piano levels (33%) have a rating band different from their content tier.** 708 agree.
- Direction: **124 sit earlier on the path than their tier** (rated lower), **220 sit later** (rated higher). 194 differ by 2 tiers or more, 46 by 4 or more.
- Source of the content tier on the 344: spec override 195 (SM anchors, SPEC-HARMONY-ORDER, canon specs), key-ladder rung home tier 133, Appendix B table 16. None is `derived` (a derived tier is the rating by definition, so it cannot disagree).
- Source of the rating on the 344: plain index placement (`700 + 70 * index`, squeezed by `LADDER_FIT`) 173, `KEYS_LEVEL_DIFF` / `TOP_TIER_DIFF` 136, `LEVEL_PLACEMENT` 35. So the cause is one thing: **the rating is a second, hand-kept placement that was never derived from the tier.** Index placement ignores the tier completely.
- Correction of the brief: `arpeggios-2` is rated **836** (T1), content tier T4. `accomp-18` is rated **1900** (the cap, T8) and tier T8: it agrees (its 1370 reading is not what the code gives today).
- 14 levels have tier 9 (beyond Level 8: `k-reharm-18`, `jazz-9`, `k-bebop-10`, `k-harrisline-30`, `k-istage-35`, `k-rbr-32/33/36/39-42`, `k-rhythm-6/7`). They are counted in the 344. Two (`k-rhythm-6`, `-7`) are rated 1116 and 1158, mid-path, though beyond Level 8.

Worst cases (rating tier vs content tier):

| Level | Rating | Tier | What it is |
|---|---|---|---|
| `arpeggios-22`, `-23` | 1900 (T8) | T1, T2 | minor triads, one and two octaves, each hand |
| `cadences-11` | 1470 (T7) | T0 | the perfect cadence in minor, i-iv-V-i |
| `control-17`, `-19`, `-20`, `-28`, `-29` | 1556-1851 (T8) | T0-T2 | staccato/legato five-finger and similar |
| `k-ear-17`, `-18` | 1573, 1627 (T8) | T1 | transpose three notes |
| `k-rhythm-16` to `-20` | 1529-1694 (T8) | T0 | tap the beat along a piece |
| `k-sharm-7` | 1110 (T3) | T0 | triads on every degree |
| `k-istage-52` | 1700 (T8) | T2 | today's lick on the blues |
| `arpeggios-2` | 836 (T1) | T4 | inversions, each hand |
| `arpeggios-4` | 969 (T2) | T6 | dominant 7th |
| `k-ear-7` | 1027 (T2) | T8 | (ear family) |
| `scales-22` to `-27`, `-30` to `-33`, `-38` | 1650-1900 (T8) | T4-T6 | the modes and Harris scales |

Mismatch matrix (rated T -> content T), the heaviest cells: rated T8 for content T5 (20), T6 (36), T7 (41) = 97 levels; rated T6 for T5 (11), T4 (6); rated T5 for T3 (12), T4 (11); rated T2 for T3, T4 (10 each) and T5, T6 (8, 6). 135 levels are rated in the T8 band (1510+) though 128 of them are T0-T7: the index placement piles up at the cap (75 levels at 1800 or more, 15 exactly at 1900).

## 2. Per family: what the learner sees

Counts are mismatches / levels. "Early" = rated lower than its tier = the path offers it too soon. "Late" = rated higher = the path offers it too late. Full list in the appendix.

| Family | n | Early | Late | Rating source | What the learner sees |
|---|---|---|---|---|---|
| k-rbr (reharm by rule) | 44/51 | 28 | 9 (+7 beyond) | index | rule steps of T5-T7 offered among T2-T3 steps (`k-rbr-15` 1036 vs T6) |
| k-sharm (Harmony, 6ths, shells, drop 2) | 41/76 | 1 | 40 | KEYS_LEVEL_DIFF | the Harmony order of record is (level, rating); the path only reads rating, so T0-T2 steps (`k-sharm-7` 1110) wait behind T3+ steps |
| k-cadlib (cadence library) | 30/42 | 0 | 30 | table / index | shells and substitutes at T3 rated T6 (`k-cadlib-3` 1330): the library opens late; 20 are in the T8 band |
| scales | 26/42 | 4 | 22 | KEYS_LEVEL_DIFF | modes, Harris scales rated 1650-1900 (T8) for T4-T7: they are the last things the path offers though the level test and area rank call them T4-T7 |
| k-istage (improvisation stages) | 24/63 | 3 | 20 | index / table | stage steps of T2-T5 rated T7-T8 (`k-istage-52` 1700, T2) |
| k-ear | 18/23 | 12 | 6 | index | T6-T8 ear-at-the-keys steps offered at 973-1027; T1 steps at 1573+ |
| k-rhythm | 18/25 | 4 | 12 (+2 beyond) | index | T0 tapping steps at T8 (1529-1694), T6 steps at T2 (`k-rhythm-3/4`, 993, 1034) |
| arpeggios | 16/31 | 11 | 5 | index / KEYS_LEVEL_DIFF | `arpeggios-2` (836) offered at T1, tier T4; dominant 7th (`-4`, 969) T6; minor triads one octave (`-22/-23`) last on the path at 1900 |
| control | 16/24 | 8 | 8 | index | T0 steps rated 1556-1851, T6-T8 steps rated T2-T5 |
| cadences | 12/16 | 3 | 9 | index | `cadences-2` (840, tier T4), `cadences-11` (T0, rated T7), `-12` to `-16` (T4-T7) rated T8 |
| k-tex, k-comp, k-indep, k-keyx, k-modes, k-montuno | 12, 10, 9, 6, 4, 3 | few | most | KEYS_LEVEL_DIFF | mostly late: Comping and texture steps at T3-T4 rated T5-T7 (`k-comp-6` 1500) |
| voicings, fingers, bebop, advanced, harris, k-odd, k-nola, k-switch, accomp and the rest | 1-6 each | most | some | index | `k-switch` (6/7) and `k-nola`, `k-odd`, `harris-25` are early: a T5-T7 step offered at 980-1150; `accomp-4` stride tenths (T6) at 1027 |

Where the learner meets the two placements today:

- **Path order.** `ladderOrder` (inside a family), `byDifficulty` / `openFamilies` (which family opens next), the unit window `fr(skill) - 150 .. + 200` and the unit label (`difficultyTier(u.difficulty)`, Path.tsx 627/634) all read the rating. A T4 step rated 836 is put in a unit with T1 steps and carries the "Level 1" label; a T1 step rated 1900 is the last step of its family and sits in a "Level 8" unit.
- **Level test.** `testPlacement.levelTierOf` reads `contentTier`, but `testedLevelIds` (what a start proves) reads the rating. The test therefore ranks a step at its tier and the path places it at its rating.
- **Area rank, workout, coach, By topic.** `progressView.exerciseTier`, the daily plan's area tiers, `needs.ts`, `soloEvidence` and `subAreaLevels` read `contentTier`. By topic (subTree) sorts by (level, rating) per SPEC-HARMONY-ORDER R5: right in tier, the rating only orders inside it, but a family's steps are listed in tier order there and in rating order on the path. The same step is therefore in two different places in two screens.
- **By-key rungs** already derive from `contentTier` (topLadder, 2026-12-18).

## 3. Which is right

- **Content tier is the specified value for all 344.** SPEC-HARMONY-ORDER D1/D3/R5 and §18: levels are `TIER_OVERRIDE`, ratings only order "inside their level"; "the order of record is (level, rating)", and R5 records that the path sort by rating alone is a known gap ("unchanged and not used for prerequisites"). CALIBRATION-PIANO-GRADES §5.1: Level = Grade, levels as built are the content tiers; `tierOfRating` was kept only because the old ratings "match the boards as they are", which holds for the 708 and fails for the 344. PIANO-SUBAREAS §8.1 and its appendix list every step at its tier (`arpeggios-2` L4, `scales-22` L4).
- `arpeggios-2` at T4 is the spec: topLadder.ts (canon-gap A16): "the one-hand inversions (T4, after the hands-together root position at T3)". The rating 836 is the old index placement.
- Early vs late: a T4 step offered among T1 steps (early) breaks "no skipping a stage" the same way a T1 step offered last (late) holds back an advanced player (heart-of-the-app: never hold back). Both are wrong; neither side is preferred.
- Caveats to check before shipping, not decided here: (a) the rung-sourced tiers (133 of the 344) take the lowest rung that names the level, which for a few levels may be later than the teaching step (`cadences-11` T0, `arpeggios-4` T6 "dominant 7th", `k-sharm-7` T0); a content pass should confirm these 8-10 outliers (|delta| of 5 or more) are the intended tier. (b) `arpeggios-22/-23` at 1900 are plainly an index overflow of a level added after the family was fitted, and are right at T1/T2.

## 4. Proposal: one rule

**The path rating of a piano level is derived: `rating = tierBase(contentTier) + inTier`, with `inTier` in `[0, bandWidth - 1]` (band width: T0 90, T1 90, T2 180, T3-T7 90, T8 390 to the cap; tier 9 uses the T8 band).**

- `inTier` is the stable order inside the tier: the curated in-band offset when the rating table already holds one inside the level's band (all 708 agreeing levels keep their number exactly, and the HARMONY-ORDER re-rates such as `k-sharm-68` 1370 before `k-harm-2` 1378 stay), else `3 * k` where `k` is the level's rank among its own family's levels of the same tier, by level number (capped at the band). Appending a level moves nothing outside its own family and tier (ladderStable property kept).
- Delete the out-of-band entries in `KEYS_PLACEMENT`, `TOP_TIER_DIFF`, `KEYS_LEVEL_DIFF` and the index placement for piano levels (the old layer goes in the same change; grep proof in the build report). `ladderSteps` reads one function, `pianoRating(levelId)`.
- Guard test (the sweep the owner rule asks for): for every piano level `tierOfRating(techDifficulty(id)) === min(contentTier(id), 8)`, and `ct` 9 is in the T8 band.
- `contentTier` stays untouched; moving a level's tier (a spec change) moves its rating with it. No second table remains.

What moves on the path (simulation of the rule with the out-of-band levels clamped to their band edge and spread two points apart, old order kept):

- 344 levels change rating (by definition the mismatching ones), 708 do not move.
- Inside a family, 518 level positions change order (ladderOrder). The first (next-to-open) step changes in 12 families: control, advanced, harris, k-bebop, k-rhythm, k-sharm, k-harrisline, k-keyx, k-tex, k-istage, k-nola, k-odd. Largest reorders: k-rbr (up to 39 places), k-istage (41), arpeggios (28), scales (20), k-cadlib (20), k-sharm (18).
- 15 levels cross the first-steps line (`PAST_FIRST_STEPS` 840) in one direction or the other (control 4, k-sharm 4, k-rbr 3, k-rhythm 2, arpeggios, cadences 1 each).
- Unit labels follow: each of the 344 steps changes its path "Level" label to its tier. Units keep their rating-driven windows; a family's late steps (T0-T2 steps that were at T8) return to the early units and the T8 band thins to the tier-8 steps.
- Heavy offers: the T8 band (1510-1900) now holds only T8 and beyond steps, so the unit builder's "above the median" caps see a smaller top.

## 5. Risk

- **Placement loss (the real risk).** `testedLevelIds` proves, from a saved start, every level numbered below the start and every level at or below the hardest proven level's rating. When a level's rating rises, a learner whose start proved it only through the rating loses the placement. Simulating the rule on every family and every start, 76 distinct levels (238 family/start cases; k-sharm 152, k-rhythm 26, scales 24, harris 13, arpeggios 8, rest under 4 each) lose it, 567 cases gain one. Placement is stored as marks, but only at the next level-test write or at the one-time migration (`levelTestMigrate` step 3, which would run under the new ratings), so the live read is what matters on a device not yet migrated.
  - Mitigation for "never lose a placement": before the new ratings ship, write the marks for the placed set computed with the old ratings (`placedStepIds` over a frozen snapshot of the 344 old ratings, one release only, then delete the snapshot), and keep `placedBy = tested || marks`. Facts only rise, so stars and ticks (stored by level id) are untouched. A sweep test: for every family and start, `placedOld subset of placedNew` with the snapshot.
  - Alternative that needs no snapshot: make `testedLevelIds` itself read `contentTier` (a level is proven when its tier is at or below the highest proven tier, same sub-area ladder), then re-run this simulation; that also gives the level test one scale.
- **Tests and goldens to run or re-pin** (related, not the full suite; the engine sweep set is required since path order and levels change): `ladderStable` (its `ladderPre1219.json` pins ratings and tiers of 4 families: re-pin for the changed levels), `pathShape` (gaps, density, known misplacements), `pathOrder`, `ladderPath`, `curriculumFlow`, `levelTestWrite`, `placedClosure`, `coursePlacement`, `testPlacement`-readers, `harmony2`, `harris2`, `auditScales`, `keyLadderGaps`, `pianoZoomALevels`, `newTopLevels`, `unconfirmedSteps`, `beginnerPrereq`, `soloPiano`; goldens `keyIndexGolden.json` (by-key already derived from tier: expected unchanged), `daGolden.json` (workout reads tiers: expected unchanged, run alone), `registryGolden`. Engine sweep set: practiceNoStall, keySession2.sim, ownTempoSweep, notYetAndZeroSweep, achievementSweep, areaTierSweep, progressSweep, measureSim. `tests/specsIndex.test.ts` reads only `docs/SPEC-*.md` and the index: this audit file needs no row.
- The pass rules are not touched (rating is path position and placement only; the pass rule reads items, not the path rating). Not verified: whether any coach or `pathBonus` window reads `difficulty` of a technique level for a pass decision; the builder greps this first.
- Beyond Level 8 steps rated mid-path (`k-rhythm-6/-7`) would move to the T8 band: that matches "playable, never counted", but they stop being offered early; an owner decision if that is wanted.
- Guitar, bass, drums and voice have the same index / table split; this audit covers piano only. Run the same scratch reader per course before extending the rule.

## 6. Next step

A builder brief: `pianoRating` as above + deletion of the out-of-band entries + the guard test + the placement grandfather + the 8-10 tier outliers confirmed by a content pass first. Hard stop 3 hours; one engine owner at a time.

## Appendix: the 344 levels (rating -> content tier; the rated tier is the band of the number)

- **k-rbr** (44): k-rbr-2 724→T1, k-rbr-3 748→T1, k-rbr-4 772→T2, k-rbr-5 796→T2, k-rbr-6 820→T3, k-rbr-7 844→T3, k-rbr-8 868→T3, k-rbr-9 892→T4, k-rbr-10 916→T4, k-rbr-11 940→T5, k-rbr-12 964→T5, k-rbr-13 988→T5, k-rbr-14 1012→T5, k-rbr-15 1036→T6, k-rbr-16 1060→T5, k-rbr-17 1084→T6, k-rbr-18 1108→T6, k-rbr-19 1132→T7, k-rbr-20 1156→T7, k-rbr-21 1180→T5, k-rbr-22 1204→T7, k-rbr-23 1228→T7, k-rbr-24 1252→T7, k-rbr-26 1300→T7, k-rbr-27 1324→T7, k-rbr-28 1348→T7, k-rbr-31 1420→T8, k-rbr-32 1444→T9, k-rbr-33 1468→T9, k-rbr-34 1492→T8, k-rbr-35 1516→T6, k-rbr-36 1540→T9, k-rbr-38 1588→T7, k-rbr-39 1612→T9, k-rbr-40 1636→T9, k-rbr-41 1660→T9, k-rbr-42 1684→T9, k-rbr-44 1708→T4, k-rbr-45 1732→T5, k-rbr-46 1756→T6, k-rbr-47 1780→T5, k-rbr-48 1804→T7, k-rbr-49 1828→T7, k-rbr-52 1900→T4
- **k-sharm** (41): k-sharm-3 980→T0, k-sharm-4 1010→T0, k-sharm-5 1050→T3, k-sharm-7 1110→T0, k-sharm-8 1140→T0, k-sharm-9 1170→T3, k-sharm-10 1200→T3, k-sharm-12 1260→T4, k-sharm-13 1300→T4, k-sharm-14 1340→T4, k-sharm-15 1380→T5, k-sharm-16 1450→T5, k-sharm-17 1520→T6, k-sharm-18 1600→T6, k-sharm-23 1540→T7, k-sharm-24 1600→T7, k-sharm-25 1650→T7, k-sharm-28 1600→T6, k-sharm-35 1620→T6, k-sharm-38 1520→T7, k-sharm-45 1150→T3, k-sharm-46 1180→T3, k-sharm-47 1400→T5, k-sharm-48 1430→T5, k-sharm-49 1310→T4, k-sharm-50 1320→T4, k-sharm-51 1500→T5, k-sharm-52 1520→T5, k-sharm-53 1380→T4, k-sharm-54 1400→T4, k-sharm-55 1620→T6, k-sharm-56 1640→T6, k-sharm-57 1250→T4, k-sharm-58 1270→T4, k-sharm-59 1440→T5, k-sharm-60 1560→T6, k-sharm-61 1600→T6, k-sharm-62 1460→T5, k-sharm-63 1580→T6, k-sharm-64 1600→T6, k-sharm-69 1330→T4
- **k-cadlib** (30): k-cadlib-1 1250→T3, k-cadlib-2 1280→T3, k-cadlib-3 1330→T3, k-cadlib-6 1440→T4, k-cadlib-7 1460→T5, k-cadlib-10 1560→T5, k-cadlib-14 1630→T6, k-cadlib-17 1325→T4, k-cadlib-18 1750→T7, k-cadlib-20 1770→T7, k-cadlib-21 1800→T7, k-cadlib-23 1850→T6, k-cadlib-24 1860→T6, k-cadlib-26 1880→T6, k-cadlib-27 1150→T2, k-cadlib-28 1190→T3, k-cadlib-29 1220→T3, k-cadlib-30 1549→T5, k-cadlib-31 1578→T5, k-cadlib-32 1607→T7, k-cadlib-33 1637→T5, k-cadlib-34 1666→T6, k-cadlib-35 1695→T7, k-cadlib-36 1724→T6, k-cadlib-37 1754→T6, k-cadlib-38 1783→T7, k-cadlib-39 1812→T6, k-cadlib-40 1841→T6, k-cadlib-41 1871→T7, k-cadlib-42 1335→T4
- **scales** (26): scales-3 840→T2, scales-8 1190→T7, scales-11 1400→T3, scales-13 1540→T7, scales-14 1610→T6, scales-17 990→T1, scales-18 1060→T2, scales-19 1000→T3, scales-21 1240→T4, scales-22 1650→T4, scales-23 1690→T5, scales-24 1730→T5, scales-25 1770→T6, scales-26 1810→T5, scales-27 1850→T6, scales-29 960→T3, scales-30 1860→T5, scales-31 1870→T6, scales-32 1885→T6, scales-33 1900→T6, scales-34 1520→T6, scales-35 1580→T7, scales-36 1560→T6, scales-38 1838→T6, scales-39 1869→T7, scales-40 1900→T7
- **k-istage** (24): k-istage-3 806→T0, k-istage-4 825→T0, k-istage-8 898→T1, k-istage-9 916→T1, k-istage-15 1025→T3, k-istage-16 1043→T3, k-istage-21 1135→T4, k-istage-32 1335→T5, k-istage-35 1890→T9, k-istage-37 1426→T6, k-istage-38 1444→T6, k-istage-42 1517→T7, k-istage-43 1535→T7, k-istage-44 1554→T7, k-istage-45 1572→T7, k-istage-52 1700→T2, k-istage-53 1718→T3, k-istage-54 1736→T4, k-istage-55 1754→T5, k-istage-56 1772→T6, k-istage-57 1791→T7, k-istage-59 1344→T5, k-istage-61 1450→T6, k-istage-62 1456→T6
- **k-ear** (18): k-ear-4 864→T2, k-ear-5 918→T5, k-ear-6 973→T6, k-ear-7 1027→T8, k-ear-8 1082→T4, k-ear-9 1136→T6, k-ear-10 1191→T6, k-ear-11 1245→T6, k-ear-12 1300→T7, k-ear-13 1355→T8, k-ear-14 1409→T8, k-ear-15 1464→T8, k-ear-17 1573→T1, k-ear-18 1627→T2, k-ear-19 1682→T3, k-ear-20 1736→T5, k-ear-21 1791→T6, k-ear-22 1845→T7
- **k-rhythm** (18): k-rhythm-3 993→T6, k-rhythm-4 1034→T6, k-rhythm-5 1075→T4, k-rhythm-6 1116→T9, k-rhythm-7 1158→T9, k-rhythm-8 1199→T2, k-rhythm-9 1240→T3, k-rhythm-10 1281→T4, k-rhythm-15 1488→T8, k-rhythm-16 1529→T0, k-rhythm-17 1570→T0, k-rhythm-18 1611→T1, k-rhythm-19 1653→T1, k-rhythm-20 1694→T2, k-rhythm-21 1735→T3, k-rhythm-22 1776→T5, k-rhythm-23 1818→T6, k-rhythm-24 1859→T7
- **arpeggios** (16): arpeggios-2 836→T4, arpeggios-3 903→T3, arpeggios-4 969→T6, arpeggios-5 1036→T5, arpeggios-6 1102→T6, arpeggios-7 960→T4, arpeggios-8 1235→T3, arpeggios-9 930→T4, arpeggios-10 1368→T7, arpeggios-11 1435→T6, arpeggios-12 1501→T4, arpeggios-15 1150→T7, arpeggios-16 1240→T6, arpeggios-17 1400→T8, arpeggios-22 1900→T1, arpeggios-23 1900→T2
- **control** (16): control-1 770→T5, control-2 819→T5, control-3 868→T2, control-4 917→T5, control-6 1016→T3, control-7 1065→T4, control-9 1163→T6, control-13 1060→T6, control-17 1556→T0, control-18 1605→T4, control-19 1654→T0, control-20 1703→T1, control-21 1753→T7, control-28 1802→T1, control-29 1851→T2, control-30 1900→T3
- **cadences** (12): cadences-2 840→T4, cadences-4 980→T4, cadences-6 1050→T4, cadences-8 1260→T2, cadences-9 1330→T5, cadences-10 1400→T5, cadences-11 1470→T0, cadences-12 1540→T6, cadences-13 1610→T7, cadences-14 1680→T4, cadences-15 1750→T5, cadences-16 1820→T6
- **k-tex** (12): k-tex-23 1440→T6, k-tex-24 1590→T7, k-tex-25 1640→T7, k-tex-29 880→T1, k-tex-34 1260→T3, k-tex-35 1280→T3, k-tex-37 1250→T4, k-tex-43 1418→T7, k-tex-44 1450→T6, k-tex-45 1595→T7, k-tex-55 1510→T7, k-tex-46 1645→T7
- **k-comp** (10): k-comp-1 1250→T3, k-comp-2 1300→T3, k-comp-6 1500→T4, k-comp-7 1650→T5, k-comp-9 1100→T2, k-comp-10 1560→T7, k-comp-11 1150→T3, k-comp-12 1660→T5, k-comp-17 1610→T5, k-comp-18 1640→T5
- **k-indep** (9): k-indep-1 1000→T1, k-indep-3 1120→T2, k-indep-6 1290→T3, k-indep-7 1330→T1, k-indep-9 1030→T1, k-indep-10 1150→T2, k-indep-11 1310→T3, k-indep-12 1350→T3, k-indep-14 1010→T1
- **voicings** (6): voicings-4 1085→T4, voicings-5 1143→T4, voicings-8 1318→T6, voicings-11 1492→T3, voicings-14 1667→T4, voicings-17 1842→T7
- **k-keyx** (6): k-keyx-1 1180→T5, k-keyx-3 1260→T3, k-keyx-4 1300→T3, k-keyx-5 1340→T2, k-keyx-6 1360→T5, k-keyx-7 1380→T3
- **k-switch** (6): k-switch-2 980→T3, k-switch-3 1010→T3, k-switch-4 1070→T4, k-switch-5 1110→T4, k-switch-6 1170→T5, k-switch-7 1260→T6
- **fingers** (5): fingers-13 1540→T7, fingers-15 1240→T2, fingers-16 1270→T4, fingers-19 1320→T6, fingers-20 1360→T7
- **k-bebop** (5): k-bebop-1 1120→T5, k-bebop-2 1190→T5, k-bebop-5 1400→T7, k-bebop-7 1540→T7, k-bebop-10 1750→T9
- **advanced** (4): advanced-1 1120→T8, advanced-3 1260→T7, advanced-8 1610→T7, advanced-12 1890→T7
- **harris** (4): harris-1 1000→T4, harris-6 1180→T5, harris-25 1020→T5, harris-26 1100→T6
- **k-odd** (4): k-odd-1 1150→T7, k-odd-2 1210→T7, k-odd-3 1270→T6, k-odd-5 1390→T7
- **k-modes** (4): k-modes-1 1540→T3, k-modes-2 1580→T3, k-modes-3 1620→T5, k-modes-4 1660→T6
- **k-harrisline** (3): k-harrisline-2 1180→T5, k-harrisline-3 1230→T5, k-harrisline-30 1580→T9
- **k-montuno** (3): k-montuno-30 1300→T3, k-montuno-31 1340→T5, k-montuno-33 1350→T5
- **k-nola** (3): k-nola-1 900→T4, k-nola-2 955→T4, k-nola-4 1065→T7
- **accomp** (2): accomp-3 965→T4, accomp-4 1027→T6
- **k-keys** (2): k-keys-7 1498→T6, k-keys-8 1526→T7
- **k-sixdim** (1): k-sixdim-5 1505→T8
- **k-reharm** (1): k-reharm-18 1650→T9
- **k-theory** (1): k-theory-5 1680→T7
- **jazz** (1): jazz-9 1540→T9
- **k-vl** (1): k-vl-1 910→T1
- **k-ctone** (1): k-ctone-6 1660→T7
- **k-tpair** (1): k-tpair-1 1350→T5
- **k-dimcol** (1): k-dimcol-1 1380→T5
- **k-brazil** (1): k-brazil-15 1050→T3
- **k-souljazz** (1): k-souljazz-4 1340→T4
- **k-pedal** (1): k-pedal-3 1300→T7
