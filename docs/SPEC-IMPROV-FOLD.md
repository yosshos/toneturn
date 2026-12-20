# SPEC-IMPROV-FOLD v0.1 (2026-12-20): the improvisation studio folds into one take engine

Doc status: draft — v0.1 for the owner (direction approved 2026-12-20); mockup `docs/mockups/improv-fold.html` (16 views, Hebrew and English at 390, the take brief at 1280); not yet through spec-check's red-team round; 9 open questions (§10), each with a default; no app code written. **Scope of v0.1 is the piano (`keys`): the only course with a stage ladder (§1.4).** — mockup approved by the owner 2026-12-20

Docs only. Code read on `redesign-v2` (commit `2b92955e2`): `src/ui/ImprovStudio.tsx` (modes, `workout`, `check`), `src/engine/improv/{stageLadder,stageGen,stageMeasure}.ts`, `src/engine/improvEvidence.ts`, `src/ui/dailyPlan.ts` 341, 427-453, `src/ui/App.tsx` 2398, 3299, 3361-3376, 3431, 3622-3630, 4357-4363, 5442-5455, 6908-6940, `src/ui/navRegistry.ts` 56-95, 150-175, `src/engine/practice/subTree.ts` 40, 169, `src/engine/drills/variationAxes.ts` 36-70, 157, `src/engine/ruleCards.ts` 549-640, `src/engine/tuneRoleTakes.ts` 221-224, docs `REVIEW-IMPROV-LADDER-2026-12-13.md`, `AUDIT-IMPROV-FINAL-2026-12-13.md`, SPEC-LICKS-IN-IMPROV, SPEC-STANDARDS-LIBRARY §13, memory `improv-constraint-variety`.

## תקציר בעברית

- **ההחלטה (אושרה 20.12):** טייק אלתור אחד (להקה, ציון, כללים, כולל "ליק X כל N תיבות") בשני מקומות: תרגילים · אלתור, ורפרטואר · סטנדרטים · תפקיד <bdi>Improvise</bdi>. נגינה חופשית בלי ציון עוברת לכלים, בשם "נגינה עם להקה".
- **מה מתברר בקריאת הקוד:** שני המקומות האלה כבר משתמשים במנוע אחד (שלבי <bdi>k-istage</bdi>). הסטודיו הוא מנוע שלישי, מקביל, ועליו נבנית המדידה של סבבי האלתור.
- **מה זז:** שבעת מצבי הסטודיו (סולמות, כללים, משפט, וריאציה, חילופים, ליק, דרך האריס) הופכים לצורות, כללים ואילוצים של הטייק האחד. מסך הסטודיו והאריח "אלתור" ב"לנגן" נמחקים.
- **תוכן הבלוק היומי:** רק טייקים. חלק הסטודיו שבא אחריהם יוצא.
- **המדידה:** לא משתנה. אותם כללי מעבר, אותו סבב, אותה עדות לתחום אלתור.
- **פער חשוב:** שלבי האלתור קיימים רק בפסנתר. גיטרה, בס, קול ואוזן עדיין משתמשים בסטודיו, ולכן הוא נמחק מהפסנתר בלבד עד שיהיה להם סולם שלבים משלהם.

## 0. Summary

**Owner direction (2026-12-20):** one improvisation take (band backing, grading, constraints including "use lick X every N bars") in two places: **Drills › Improvisation** (progressions, vamps, blues, with constraint variety) and **Repertoire › Standards › Improvisation role**. Ungraded free play moves to **Tools** as **Play-along**.

| # | Decision | Section |
|---|---|---|
| D1 | The one take is the stage take (`k-istage`). Drills › Improvisation and a tune's Improvise role already run it; nothing new is built for the two homes. | §2 |
| D2 | Every graded or rule-checked studio mode becomes a form, a rule card or a constraint of that take (table in §3). No mode survives as a screen. | §3 |
| D3 | Constraints are the Drills variation engine's (`variationAxes` `improv: true`, `CONSTRAINTS`): rotating combinations, a duty "a lick every N bars", shown and measured, never changing the result (trial legend, as built). | §3.2 |
| D4 | Ungraded free play is one screen, Tools › Time › **Play-along**. It is the Charts screen's band-over-chart surface; no second band UI. | §4 |
| D5 | The studio screen, its Practice › Play tile and its Drills "Studio" row are deleted for the piano. | §7 |
| D6 | The daily improvisation block runs takes only; `improvSplit`, the `then` studio part and `studioSessions` are deleted. | §5 |
| D7 | Measurement is unchanged by construction: the engine writes the same records (stage passes, `improvLog` block takes, round records) by the same rules. | §6 |
| D8 | The Studio stays for guitar, bass, voice and ear until each has a stage ladder; it is hidden for the piano. | §1.4, §7.3 |

## 1. What exists today (verified)

### 1.1 Three improvisation engines

1. **The stage engine.** Family `k-istage`: 58 stages (51 `lines` L0-L8, 7 `vocabulary` v2-v8), a generator (`stageGen.ts genImprovStage`), a grader (`stageMeasure.ts`: chord tones on strong beats, in-scale against the rotating scale, continuity, time feel, rule cards, answer-the-call, motif recurrence, a "why" line). Reached from Drills › By topic › Improvisation and as a **jazz tune's Improvise role** (`tuneRoleTakes.ts:221-224`: `variant rule:<stage code>`, step `k-istage-N`).
2. **The Studio** (`ImprovStudio.tsx`, 793 lines): modes `scales | rules | phrasing | vary | trade | useit`, the Harris way (`HarrisWay.tsx`), a level page (`ImprovLevelPage.tsx`), and a **check mode** (`ImprovCheck.tsx`) that serves the improvisation round. It has its own charts (`charts.ts IMPROV_LEVELS`, levels 1-14), its own rule list (`improvRules.ts`: 51 rules, about 99 challenge entries), its own result and rating (`improvTake`, `rotationSheet.ts`).
3. **Charts / band play** (`Charts.tsx`): a band over a chart, ungraded.

### 1.2 Where the studio is reached from

Practice › Play › **Improvise** tile (`navRegistry.ts:59, 150`); Drills › Improvisation › lines › "Studio" extra (`subTree.ts:169`, `Drills.tsx:2102`); the daily improvisation block's second half (`dailyPlan.ts:441-453`, `App.tsx:5442-5455`); an improvisation level's assignment (`App.tsx:2398`); the style-taste session (`App.tsx:3299`, `tasteBand`); the announced improvisation round (`App.tsx:3622-3630`); a repertoire piece's "Improvise on it" (`App.tsx:3431`); the learned-list shortcut (`App.tsx:4780`). **The route `improv` is shared with drums** (`App.tsx:6908`: `DrumImprov`), so the route survives.

### 1.3 What the Studio measures that the stage engine does not (the real work)

The audit of 2026-12-13 found, and this read confirms:

- **Studio takes write evidence the stage takes do not:** `improvLog` block entries (`improvEvidence.ts blockEntry`), the sticky `blk:<course>:<T>` record and the **improvisation round** (`unseen-blocks`, 3 takes in held-out keys, `roundPasses`). The stage engine writes `improv/play` and `improv/vocab` item evidence.
- **Two chart ladders:** `IMPROV_LEVELS` (levels 1-14, the Studio and the round) and `STAGES` (L0-L8, the engine). `BLOCK_TIER` maps the first onto block tiers.
- **Two rule lists:** `improvRules.ts` (51 rules) and `ruleCards.ts` (the cards the stages check); the 2026-12-13 review found the constraint pool exists only as the studio's engine, with stages repeating the same cards.
- **Rotation statistics** (`ModeStats` mode × function) are fed by studio takes (`rotationSheet.improvTake`) and read by `pickScale`. **Not verified:** whether stage takes also update them.

### 1.4 The scope gap

`k-istage` is a **keys** family (`areaMap.ts:194`, `types.ts:54`). The Studio screen serves every course except drums (`App.tsx:6920`), and guitar, bass, voice and ear each carry an `improv` area and a daily share (`areaMap.ts:382-390`). **Folding the Studio into the stage engine deletes improvisation practice for those four courses unless they have a stage ladder.** v0.1 therefore folds the piano and keeps the Studio, unchanged and hidden from the piano, for the others (§7.3). This is the owner's first decision (Q1).

## 2. The one take, in two homes

- **Drills › Improvisation** (frame 2 of the mockup): the stage take for the learner's level: form (blues, ii-V-I, vamp, standards' changes, unseen chart), band, tempo, the stage rule that counts, and the rotating extra rules.
- **Repertoire › Standards › tune › Improvise** (frame 3): the same take; the form is the tune's own changes (chords only, never a melody), the rule is the stage the tune page already plans (`planRoleTake`), and the take credits two places once each: the Improvisation area and the tune's Improvise card (SPEC-STANDARDS-LIBRARY §13.1).
- **One screen:** the take brief (the gate page every exercise opens with) draws two groups: **The rule (counts toward your level)** and **This take's extra rules (trial, not graded)**; the second heading is the code's own `CONSTRAINT_LEGEND`. The result screen (frame 4) names each rule with its measured numbers and the aim, under the same legend, and never shows a bare "not yet" (owner rule 2026-12-11).
- **Nothing in the take knows which home it is in.** The home passes a form and a credit target; the take is the same component and the same grader (shared engine rule).

## 3. Where each studio mode goes

### 3.1 The table

| Studio piece | Destination | Notes |
|---|---|---|
| **Scales** (rotation track A, `ScaleRotation.tsx`, `rotationSheet.ts`) | Stage form `rotate` (`stageGen`, `rotation.ts` already drives stage scales by tier) | The `ModeStats` update moves into the one take adapter (§6.2). UI `ScaleRotation.tsx` deleted; `ScaleStrip` is kept if the stage brief reuses it. |
| **Rules** (`ChallengeList`, 51 rules) | Rule cards (`ruleCards.ts`) and constraint axes (`variationAxes` `improv: true`) | One list. Each of the 51 maps to an existing card or axis, becomes one, or is dropped by the owner's table review (Q2). |
| **Phrase** (`phrasingReport`, density, phrase length, a bar of rest) | Cards `rest-bar` (exists) and new constraint axes "phrase length" and "density" (REVIEW-IMPROV-LADDER §5) | The phrasing report's "phrases, space, arcs" lines become diagnostic lines of the stage's "why". |
| **Vary** (`judgeVariation`: move, ornament, transpose, answer) | Card `repeat-vary` (L2) and the proposed displacement / ornament constraint axes | Kept as a stage constraint, not a mode. |
| **Trade** (`tradeAnswer`, trading fours, 3 rounds) | Stage form `trade` (6c) | Also offered on a tune's Improvise take at the levels that have it (owner 2026-12-13: trading fours at high levels or Beyond L8; the L6 placement of 6c is the review's I7, unchanged here). |
| **Lick** (`useit`, today's lick) | Vocabulary stages v2-v8 and the cards `todays-lick`, `use-lick`, `lick-every-4`, `lick-new-key`, `lick-varied`, `lick-three` | "Use lick X every N bars" is `lick-every-4` and the duty `every` (B11d): **already built**. |
| **Harris way** (`HarrisWay.tsx`, `harrisTrack.ts` H-1...H-5) | Stages carrying card `harris` (6a, 6e, 7a, 7d, 7f, 8a, v8) | The learner-chosen H-tier is replaced by the stage's level (Q4). `harrisTrack.ts` data is kept only if a stage reads it. |
| **Check mode** (`ImprovCheck.tsx`, the round) | The same take, run as a round (§6.3) | The round's pass rule is frozen and unchanged. |
| **Level page** (`ImprovLevelPage.tsx`, "The assignment") | Drills › Improvisation's level row and its brief (exists) | Deleted. |
| **TodayLickCard** | The vocabulary stage `todays-lick` brief | Deleted. |
| **Style taste** (`tasteBand`, minutes per style) | The take with the style's band; `onStyleMinutes` is called by the engine (Q6) | |
| **"Improvise on it"** from a piece | The tune Improvise take when the piece is a tune; for a chart of the learner's own, Play-along (§4) | |

### 3.2 Constraint variety (owner rule 2026-12-13, memory `improv-constraint-variety`)

The extra rules of a take are a **combination** drawn by the one variety selector (`rankAxes` over the axes open at the level, least-practised and weakest first, never the same combination twice in a row, the number stacked growing with level). They are measured by `stageMeasure` and shown; **they never change pass or fail** (pass rules frozen, owner 2026-12-09; the REVIEW's recommendation to ship new measures as shadow). The duties carry an N: "A lick every 4 bars", "Enclose a chord tone, every 8 bars" (`constraintName`). The lick named is one of the learner's own pool (`vocab.lickPool`), due for review first, any key. Tempo follows the one tempo engine, with no target-tempo ceiling for improvisation (memory `improv-constraint-variety`).

## 4. Tools › Play-along

- A tool in **Tools › Time**, beside Metronome and Groove trainer. It is the Charts screen's play surface (progression, standard, my chart; band style; tempo; key). **One screen, one band UI:** the Charts screen is the Play-along; Repertoire's "My charts" door keeps opening the same screen (Q3).
- **Ungraded by design:** no rules, no result, no rating, no XP, no practice-minutes credit toward Improvisation (it counts as practice time like any tool, as Charts does today; verify at build). The screen says so in one plain line and says where graded improvisation lives.
- It does not appear in a course's three-tool strip by default (Q5); it is in All tools.
- Free play had no screen of its own before; the Studio's "Phrase" mode over a chart was the nearest. Nothing of the Studio's grading carries into it.

## 5. The daily workout

- **Today:** the improvisation block's row is unchanged (an area name and minutes). What changes is the run.
- **Before** (`dailyPlan.ts:441-453`): the host returns cells first and, from 6 minutes, `then: { target: studio, minutes }` (`improvSplit`: cells `max(2, round(0.4 m))`, the rest the studio; every third session the studio alone for 4 minutes).
- **After:** the host returns the cells only, with all the block's minutes. The cells are stage takes (full choruses by form), each under a rotating constraint combination. `studio`, `then`, `improvSplit`, `studioSessionsOf`, the `studioSessions` context field and the `improvMode === 'improv'` studio branch are deleted. The segment contract keeps `then?` only if another host uses it (grep at build; delete it if none).
- **A block below 4 minutes** (`m < 4`) is unchanged: one cell.
- **`improvMode === 'repertoire'`** (a learner whose tracks improvise through repertoire) is unchanged; the Repertoire picker (SPEC-WORKOUT-PICKER) owns that block.
- **Why this is not a loss of continuous playing:** the stage forms are full choruses (blues x2, 32-bar standards, unseen charts); the continuous-chorus experience the studio half gave is the stage take itself.
- **daGolden** pins the old split (`tests/daGolden.test.ts` mentions `studioSessions`): regenerated deliberately in the same change, with the diff reviewed (the engine sweep set runs, §9).

## 6. Measurement (unchanged by construction)

The owner asked that measurement stay as it is. The way to keep that without keeping the Studio screen:

### 6.1 Stage takes

Unchanged: item passes for `k-istage-N` and the evidence tags `improv/play`, `improv/vocab` (`events.ts:62`), weight 0.4, frozen pass rules.

### 6.2 One take adapter

The take already produces a `BlockTakeIn`-shaped fact (level chart text, key, notes, bpm, bars) for the studio. The engine's take writes the same `improvLog` entry (`blockEntry`) **when its form is a level chart** (a form kind `level-chart` drawn from `IMPROV_LEVELS`, in the learner's practice keys, never the held-out ones), and calls `improvTake` for the rating event, XP, league and `ModeStats`. So:

- `improvEvidence.ts` (`blockEntry`, `blockPasses`, `counted`, `lineSimilarity`, the novelty and freshness rules) is **kept as is**;
- `ModeStats` keep being fed (the verify item in §1.3 becomes a test);
- no threshold, bar (`blockBar`) or weight changes.

### 6.3 The round

`openImprovCheck` (`App.tsx:3622`) serves 3 items from `blockRoundItems` (held-out keys per level). After the fold it starts three engine takes of those items (form `level-chart`, the item's key) instead of opening `ImprovCheck`. The round record, the retry wait and `roundPasses` (>= 2 of 3 clean and none `not`) are untouched. The take brief says "Level N check" in the round's existing words (`roundBrief`).

### 6.4 What stays two ladders (decision to confirm, Q7)

`IMPROV_LEVELS` (14 levels) and `STAGES` (L0-L8) both survive as **data the one engine reads** (forms), not as two engines. Merging them would change which chart a level's round serves and so changes measurement; this spec does not. A later spec may merge them with a calibration run.

## 7. What gets deleted (grep list)

**Delete in the same change** (every name below must grep to nothing outside the deleted files and their tests; the builder attaches the output):

### 7.1 UI and routes (piano)

- `src/ui/ImprovStudio.tsx` (`ImprovStudioScreen`, `TodayLickCard`, `callPhrase`, `KeyStrip`) except an export another screen imports (grep `from './ImprovStudio'`: 4 files reference the name today, one is `lazyScreens`), `ImprovLevelPage.tsx`, `ImprovCheck.tsx`, `HarrisWay.tsx`, `ScaleRotation.tsx` (the strip component moves if the brief reuses it), the studio parts of `ImprovRules.tsx` (`ChallengeList`; `chartOfRulesRef` moves with the rule data).
- `lazyScreens` entry `ImprovStudioScreen`; the `<ImprovStudioScreen ...>` mount, `improvInit`, `improvWorkout`, `improvLevelOpen`, `improvCheck`, `improvKeyNext`'s studio use, `improvStyleNext`'s studio use and `tasteBand` in `App.tsx` (the route `improv` stays for drums).
- `navRegistry.ts`: the `improv` place for keys (`PLACE_TX.improv`, the `PRACTICE_GROUPS` play list entry) and its icon.
- `subTree.ts:169` `lines: ['studio']` and the `'studio'` member of `TreeExtra`; `Drills.tsx:2102` `onExtra 'studio'`.

### 7.2 Engine and tests

- `dailyPlan.ts`: the `studio` const, the `then:` return, the `improvSplit` import and the `studioSessions` context field (type at 158, ~441-453); `App.tsx:4363` `studioSessions: studioSessionsOf(...)`.
- `improvEvidence.ts`: `improvSplit`, `studioSessionsOf` (the rest of the file stays).
- Mode-only engine code with no stage reader after the fold: check `improvPhrasing.ts` (`checkPhraseRule`, `phrasingReport`, `developmentScore`, `motifReturns`, `phraseToVary`, `judgeVariation`, `tradeAnswer`) and `rotationSheet.ts` / `harrisTrack.ts` by grep: anything a stage grader or the take adapter imports stays; the rest goes.
- Tests: ten test files mention the studio names today (`auditLeftovers`, `chartCellsParity`, `chartOneClock`, `clickRunOneEngine`, `earRepertoireGaps`, `improvPhase5`, `leadSheetCells`, `midiReactiveHotfix`, `myPieces`, and `fixtures/courseWiringCeilings.json`; one grep, not all of them pin the screen). Each is read before the deletion: a pin of the screen goes with it, a guard that only names the file (leftovers, wiring ceilings, one-clock, one-engine) is updated, never silenced. Pins that assert measurement (`improvEvidence.test.ts`, `improvStages.test.ts`) stay and gain the adapter tests.
- Strings: every `ImprovStudio` TX / SEG entry goes with the file.

### 7.3 What does not go yet

For **guitar, bass, voice and ear** the studio screen, its route entry and its `improv` block's studio half stay as built, behind a course check (`course === 'keys'` takes the new path). They are removed course by course when each has a stage ladder (a separate spec per course). The `no two layers` rule is satisfied per course: a learner never sees both.

### 7.4 Grep proof the builder attaches

`ImprovStudioScreen`, `ImprovLevelPage`, `ImprovCheck`, `HarrisWay`, `ScaleRotation`, `improvSplit`, `studioSessions`, `TreeExtra` `'studio'`, `improvInit`, `improvWorkout`, `improvLevelOpen`, `improvCheck`, `tasteBand`, `PRACTICE_GROUPS` `improv`; each shown as "no matches" for keys, or as the remaining uses (guitar, bass, voice, ear, drums) named.

## 8. Entries to repoint (each opens the one take)

| Entry today | After |
|---|---|
| Practice › Play › Improvise tile | gone (Drills › Improvisation is the door; Today carries the block) |
| Drills › Improvisation › lines › "Studio" | gone (the level rows are the door) |
| Today's improvisation block | engine takes only |
| An improvisation level's assignment (`App.tsx:2398`) | the level's stage brief in Drills |
| Style taste (`App.tsx:3299`) | the take with that style's band (Q6) |
| The announced round (`App.tsx:3622`) | three engine takes, §6.3 |
| A piece's "Improvise on it" (`App.tsx:3431`) | a tune: its Improvise take; a chart of one's own: Play-along |
| Learned-list shortcut (`App.tsx:4780`) | Drills › Improvisation |

## 9. Tests (acceptance)

1. **Measurement unchanged:** `improvEvidence.test.ts` and `improvStages.test.ts` pass untouched; a new test replays a recorded studio take through the adapter and gets the identical `ImprovLogEntry` (clean, fresh, novel, cards) and the same rating event and XP.
2. **One engine in two homes:** the take screen is the same component for a Drills stage and a tune Role; a test renders both and compares the rule block and the grader id.
3. **Credit once each:** a tune take credits Improvisation and the tune's Improvise card exactly once each (SPEC-STANDARDS-LIBRARY §13.1, unchanged).
4. **Constraint sweep:** over 200 seeded sessions at each level 1-8, consecutive takes never repeat a combination; the least-practised and weakest axes are favoured; combinations stay within the open axes; the constraints never change a verdict (the existing B11 sweep, extended to the tune home).
5. **`ModeStats` fed by stage takes** (the §1.3 verify item).
6. **Round:** the announced round serves 3 engine takes in held-out keys; `roundPasses` result equals the studio's on a replayed set; the retry wait unchanged.
7. **Daily plan:** at m = 3, 4, 6, 10, 20 the improvisation block returns cells only with all minutes; `daGolden` regenerated with the diff reviewed; `practiceNoStall`, `keySession2.sim`, `ownTempoSweep`, `notYetAndZeroSweep`, `achievementSweep`, `areaTierSweep`, `progressSweep`, `measureSim` pass (the engine sweep set; this changes the plan).
8. **No dead entry:** every row of §8 opens the take or Play-along; no `go('improv')` remains for keys.
9. **Play-along ungraded:** a take there writes no rating event, no XP, no `improvLog`, no stage item (assert on the stores).
10. **Display:** the take brief at 390 and 1280, Hebrew and English: no clipped text, Role and area names isolated, no isolate holds a list, legends present, no emoji, no zeros; the brief fits one screen at 390 x 844 (measured on the mockup: the longest, the tune brief, ends above the nav).
11. **Guitar, bass, voice, ear:** the studio still opens and behaves as before (pins kept for those courses).

## 10. Open questions (each with a recommended default)

| # | Question | Recommended default |
|---|---|---|
| Q1 | Fold the piano only now, and keep the Studio for guitar, bass, voice and ear until each has a stage ladder? The alternative is to wait and fold everything at once. | Piano now; the Studio stays hidden from the piano and visible for the others (§7.3). |
| Q2 | Which of the 51 rules and ~99 challenge entries survive? | A table review: each maps to a card or axis, or is dropped. None is graded. The owner sees the table before the build deletes `improvRules.ts` data. |
| Q3 | Is Play-along the Charts screen (one screen, two doors), or a new screen? | The Charts screen, opened from Tools; Repertoire keeps its link to the same screen. |
| Q4 | The Harris way tier (H-1...H-5) was chosen by the player. After the fold the stage's level picks it. OK? | Yes: one level axis. The Harris stages already exist at L6-L8. |
| Q5 | Does Play-along appear in a course's three-tool strip? | No; All tools only. |
| Q6 | Style taste (minutes per style over the band): the take with that style's band, minutes counted by the engine? | Yes. |
| Q7 | Merge `IMPROV_LEVELS` (14 levels) and `STAGES` (L0-L8) into one ladder? | Not in this change (it changes which chart a round serves). Kept as two data tables read by one engine; a later spec, with a calibration run. |
| Q8 | Is a Practice › Play shortcut to Drills › Improvisation wanted for a learner used to the Improvise tile? | No: one door per thing; the Drills line says "and improvisation". |
| Q9 | Where does a standalone "Improvise over my own chart, graded" live? | Out of scope; a learner's own chart is a My-song / chart concern. Play-along is ungraded. |

## 11. Build order (agent-hours)

1. **Verify (1.5 h):** the B11 constraint engine is live for the piano, not behind a flag (the code carries `improv: true` axes and `constraintName`, but the flag state was not read); `ModeStats` fed by stage takes; the shared imports of `ImprovStudio.tsx` exports; `then?` users; Charts' practice-time credit; whether `level-chart` as a stage form kind already exists as `chart` with Roman numerals (if so, `IMPROV_LEVELS` text is converted, not a new kind).
2. **Take adapter + `level-chart` form + round (5 h)**, tests 1, 5, 6.
3. **Variety on the tune home + brief (3 h)**, tests 2, 3, 4.
4. **Daily block (2 h)**, test 7 (engine sweep set, UTC and local).
5. **Play-along (2 h)**, test 9.
6. **Delete and repoint (3 h)**, grep proof, tests 8, 11; screenshots Hebrew and English at 390 and 1280.

Hard stop for the builder: no pass rule, bar, weight or threshold changes; if the adapter cannot reproduce a studio entry exactly, stop and report.

## 12. Differences between the mockup and what exists

- New: the take brief's two titled groups ("The rule", "This take's extra rules") over today's single card list.
- New: the Play-along tool row and screen.
- The Practice page is drawn as plain rows; the built tile look stands.
- The tune brief's key (G minor) and tempo are illustrative.
- The map frame is a mockup note, not an app screen.

## 13. Red-team notes (own pass, 2026-12-20)

- **The risk is the round, not the screens.** A studio-built `improvLog` entry and an engine-built one must be identical; test 1 is the gate. If the take adapter cannot reproduce `blockEntry` inputs (bars, chart text, key), the round stays on `ImprovCheck` for the piano and only the free modes fold; report instead of improvising.
- **A learner mid-round** when the build ships: the open round record (`promotion.ts`) keeps its served items; they run as engine takes. No try is lost.
- **A learner who liked the Studio's modes:** their content lives on as stage rules and constraints; Play-along gives the free band. What goes is the learner-chosen mode screen (Q4 is the sharpest example).
- **Guitar, bass, voice, ear learners** see no change (D8).
- **No discouraging zeros:** the Play-along note says what the screen is for, not what it lacks.
