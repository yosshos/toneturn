# SPEC-IMPROV-FOLD v1.6 (2026-12-23): the improvisation studio folds into one take engine

Doc status: canonical — v1.6 (owner 2026-12-22, as of 2026-12-15): §14.9 Improvisation is the right hand's line; the comping hand is Solo piano's. v1.5 (2026-12-21, SPEC-LH-COMP-AXIS v0.3 B1 + B2): §14.8 the stage's left hand is the learner's comping rung (a free line also on the walking rungs, under `W_SPLIT`), the right-hand verdict excludes the comping hand, the +60 share on a stage only on `twoHand`, the also-credit one id per rung at the rung's tier, the stages' `lh` / `lhRhythm` values replaced by the form constraints, 7f renamed "Comp and solo". v1.0 built for the piano (`keys`): the owner's §10 answers applied, Q7 changed to one ladder (§6.4), the rule picker and examples (§2.1), the rules and challenges table (Appendix A), the as-built differences (§12); the Studio stays for guitar, bass, voice and ear (2026-12-20)

Docs only. Code read on `redesign-v2` (commit `2b92955e2`): `src/ui/ImprovStudio.tsx` (modes, `workout`, `check`), `src/engine/improv/{stageLadder,stageGen,stageMeasure}.ts`, `src/engine/improvEvidence.ts`, `src/ui/dailyPlan.ts` 341, 427-453, `src/ui/App.tsx` 2398, 3299, 3361-3376, 3431, 3622-3630, 4357-4363, 5442-5455, 6908-6940, `src/ui/navRegistry.ts` 56-95, 150-175, `src/engine/practice/subTree.ts` 40, 169, `src/engine/drills/variationAxes.ts` 36-70, 157, `src/engine/ruleCards.ts` 549-640, `src/engine/tuneRoleTakes.ts` 221-224, docs `REVIEW-IMPROV-LADDER-2026-12-13.md`, `AUDIT-IMPROV-FINAL-2026-12-13.md`, SPEC-LICKS-IN-IMPROV, SPEC-STANDARDS-LIBRARY §13, memory `improv-constraint-variety`.

## תקציר בעברית

- **ההחלטה (אושרה 20.12):** טייק אלתור אחד (להקה, ציון, כללים, כולל "ליק X כל N תיבות") בשני מקומות: תרגילים · אלתור, ורפרטואר · סטנדרטים · תפקיד <bdi>Improvise</bdi>. נגינה חופשית בלי ציון עוברת לכלים, בשם "נגינה עם להקה".
- **מה מתברר בקריאת הקוד:** שני המקומות האלה כבר משתמשים במנוע אחד (שלבי <bdi>k-istage</bdi>). הסטודיו הוא מנוע שלישי, מקביל, ועליו נבנית המדידה של סבבי האלתור.
- **מה זז:** שבעת מצבי הסטודיו (סולמות, כללים, משפט, וריאציה, חילופים, ליק, דרך האריס) הופכים לצורות, כללים ואילוצים של הטייק האחד. מסך הסטודיו והאריח "אלתור" ב"לנגן" נמחקים.
- **תוכן הבלוק היומי:** רק טייקים. חלק הסטודיו שבא אחריהם יוצא.
- **המדידה:** לא משתנה. אותם כללי מעבר, אותו סבב, אותה עדות לתחום אלתור.
- **המשך (21.12, §15):** נגינה עם להקה היא אותו מסך כמו תרגילים · אלתור: ליד שיט חי בזמן הנגינה, ואחריו התמליל עם שליחה להדרן. התמליל קריא יותר: השהיה קבועה מתוקנת, סווינג או שמיניות ישרות לפי משפט (עם סימון), צלילי קישוט קצרים נכתבים כקישוט. כלל חדש: הטרצה הכחולה מעוכה (בלוז, מרמה <bdi>2</bdi>). כלל הקישוט של ביבופ זוהה אך לא נכנס: לא נמצא מקור מאומת.
- **החלטה 21.12 (v1.3, §15.6):** נגינה עם להקה היא נגינה חופשית בלבד: בלי פאנל כללים, בלי תוצאת כללים ובלי בחירת כלל. גם מהלך של רמת אלתור מתנגן חופשי. כללים יש רק בתרגילים · אלתור.
- **המשך 21.12 (v1.4, §15.6):** מטלת מורה "לאלתר תחת כללים" בפסנתר רצה כצעד הבמה בתרגילים כשהבמה מכסה את כל כללי האתגר (7 מתוך 99); אחרת נפתחת נגינה חופשית. לשונית הכללים בסטודיו הוסרה: בגיטרה, בס, קול ואוזן אין צעד במה שיכסה אותה. נגינה של פחות מ־3 צלילים: שורה אחת ניטרלית ו"לנגן שוב".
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

### 2.1 The rule picker and the examples (owner 2026-12-20)

- The brief shows two titled groups: **The rule (counts toward your level)** — the stage's cards, or a ladder chart's
  own rules — and **This take's extra rules (trial, not graded)**, one heading on the brief and the result.
- **Choose** opens a sheet listing only the extra rules open at the take's level (`pickableRules`: the variation
  engine's own `constraintsFor` list on the plain stage). The default is "Chosen for you" (the engine's rotation). A pick
  is applied as the plain stage under exactly those rules (`pickedRulesDrill`); rules that clash are not offered together.
- "A lick every N bars" names one lick from the learner's practised pool (`lickPool`: Drills › Improvisation ›
  Vocabulary); with none practised it is shown off, with the reason.
- **Examples:** `ruleExample(card, takeKey)` makes two bars over a ii–V a fifth away from the take's key, from the app's
  line generator, kept only when the rule's own checker passes them. Rules needing the left hand, velocity, a melody,
  the learner's licks or a whole chorus have none.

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

### 6.4 One ladder (owner Q7, changed 2026-12-20; built)

The 14 `IMPROV_LEVELS` charts now stand **on the one ladder, L0-L8**: each chart carries its place (`level`, the Level its
round is held at, = the old `BLOCK_TIER`), its home key and mode (`charts.ts`). The round serves from that ladder
(`blockRoundItems` reads `BLOCK_TIER`, which is now derived from `IMPROV_LEVELS[].level`), and a chart take is a take of
the one stage engine (`k-istage`, kind `is-chart`, `chartTakeSpec`) graded by the same adapter as before.
The charts are **not** appended to `STAGES` (that would re-spread the path ratings of every stage and could move shown
levels); they are the ladder's chart takes beside its stages, and they never count as a stage step pass (as before).

| n | Chart | Place | Home key | Tempo | Its rules (the rule that counts) | Held-out keys (the round) |
|---|---|---|---|---|---|---|
| 1 | One chord: D dorian vamp | L1 | C | 100 | scale, quarters | 3 7 11 |
| 2 | Two chords: Dm7 – G7 | L1 | C | 104 | chord-tones, quarters | 3 7 11 |
| 3 | Blues in F | L4 | F | 112 | target-3 | 3 7 11 |
| 4 | ii–V–I in C | L3 | C | 116 | guide-beats, eighths | 2 6 10 |
| 5 | Minor ii–V–i | L5 | C minor | 116 | scale, eighths | 3 7 11 |
| 6 | I–vi–ii–V turnaround | L3 | C | 126 | chord-tones, eighths | 1 5 9 |
| 7 | Tritone substitutes | L8 | C | 126 | guide-beats, steps | 2 6 10 |
| 8 | Extensions and alterations | L4 | C | 120 | scale, eighths | 1 5 9 |
| 9 | Rhythm changes (A) | L5 | B♭ | 160 | chord-tones, eighths | 3 7 11 |
| 10 | Backdoor and borrowed chords | L4 | C | 76 | scale | 2 6 10 |
| 11 | ii–V–Is down in whole steps | L5 | C | 132 | target-3, eighths | 3 7 11 |
| 12 | Secondary dominants chain | L7 | C | 132 | scale, eighths | 3 7 11 |
| 13 | Coltrane changes | L8 | C | 120 | chord-tones | 2 6 10 |
| 14 | Coltrane changes at tempo | L8 | B | 176 | guide-beats, eighths | 1 5 9 |

**Re-placed 2026-12-21 (owner: the stage is the source of truth).** Five charts had been left at the Level their round was
first held at, which disagreed with their stage twin; each now stands at its stage's Level (only the chart's `level`
changed: no level, step or item id moved). Stored takes keep the `tier` they were written with.

| Chart | Was | Now = its stage twin |
|---|---|---|
| 3 Blues in F | L2 | L4 (4a) |
| 4 ii–V–I | L2 | L3 (3d; 4c at L4 is the 8-bar form) |
| 5 Minor ii–V–i | L3 | L5 (5a) |
| 7 Tritone substitutes | L4 | L8 (8e) |
| 9 Rhythm changes (A) | L6 | L5 (5b) |
| 12 Secondary dominants chain | L6 | L7 (7u, unseen secondary dominants; by demand, below) |
| 1, 6, 13, 14 | same | L1 (1a), L3 (3b), L8 (8f) |

**Chart 12 (owner 2026-12-21: the dominant-tension rule, levels by demand).** It is now "Secondary dominants chain":
`E7b9b13 | A7b9b13 | D13 | G13 | Cmaj7 | A7b9b13 | Dm9 | G13` (title, focus, text only; the id `altered-chain` stays). In
C, E7 is V/vi and A7 is V/ii (a minor target: ♭9 ♭13), D7 is V/V and G7 is V (a major target: 9 13, Mixolydian). The
symbols carry the tensions, so the `scale` rule checks each chord against its own chord-scale: the reader (rotation.ts
`harmonyOf`) now calls a dominant that resolves to another dominant a V-min when that dominant stands on a minor degree of
the key (ii, iii, vi), so E7 and A7 take the Phrygian dominant (or the altered scale where the tier opens it) and D13, G13
the Mixolydian family; the voicing reader (`defaultScale`) reads a bare ♭9 ♭13 as the Phrygian dominant.

**Levels are set by demand, not by name** (owner: playing one altered colour on every dominant is easier than switching
between two or three dominant scales by function). A level's demand is the sum of three things: the level of the scale(s)
a learner must already own, how many scale switches a bar asks for, and the tempo.
- *Per-function chain (chart 12): L7.* It needs both dominant colours (Phrygian dominant and Mixolydian, the altered scale
  as the optional upgrade) and a switch at nearly every bar, at ♩132. Its stage family 7u (unseen secondary dominants) is L7.
  L6 therefore has no chart; its round is cold-takes (the rule above).
- *All altered on every dominant: Level 5.* One scale, no switching. It opens where the altered scale itself is first
  taught: the rotation's tier 2 (stageGen `rotTierOf` = Level − 3; the menus `V-maj` and `V-min` list `altered` at min 2),
  and stage 5a (minor ii–V–i, G7alt) is at L5. It is the rule card `mm-alt` as the picker rule `alt-all` (an extra rule,
  an ungraded trial like the other extra rules; the stage's own rule is the one that counts), with its example made by
  the generator from the altered scale over the dominant and kept only when `mm-alt`'s checker passes it. The studio's older
  rule `altered-colours` (Level 4 in its own ladder, other courses) is not the stage ladder and is unchanged.
- No existing chart fits L6 by its stage: the charts at L5 (5, 9, 11) and L7 (12) bracket it, and no stage at L6 has a chart
  of its own form (6a standards, 6b bebop blues, 6d motif, 6e comp and solo).

Levels 0, 2 and 6 have no chart of their own. A round never serves a chart above its level, and never one from below
(`recordTries` reads a record at its lowest take tier, so a lower chart could not count for the level it was held for): the
level's own charts only, each in its held-out keys (a chart gives 3 keys, so one chart is enough for 3 items). A level with
no chart has no block round: its round is the cold-takes kind (`roundKindOf` reads `CHART_TIERS`), so nobody is stuck on it.
The studio (practice, not counted) takes the chart at the learner's next level, else the nearest one below.

**The no-drop check** (`tests/helpers/improvLadderSim.ts`, snapshot `tests/fixtures/improvLadderBaseline.json`, compared in
`tests/improvFoldAdapter.test.ts`): 400 seeded learners on the stored log shapes (`ax:<course>:log:improv` entries and
`blk:` passes) plus the one stored learner (3 rotation entries, level 4). The snapshot was first taken on the code before
the merge (every number identical after it) and re-taken 2026-12-21 for the re-placement above: on the same 400 learners
every shown rank is identical (0 lower, 0 higher); the block passes, tier table, rounds per tier and studio level follow the
new placement.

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

**Owner answers (2026-12-20):** Q1 piano now, the Studio stays for guitar, bass, voice and ear. Q2 a table review: the
mapping is Appendix A (nothing dropped silently; the studio data stays for the other courses). Q3 the Charts screen,
opened from Tools. Q4 the stage level picks the Harris stage. Q5 All tools only. Q6 yes. **Q7 changed: merge into one
ladder in this build** (§6.4, built). Q8 no shortcut. Q9 out of scope.
Later the same day: the learner may pick the take's extra rules from a list of the rules open at his level (default:
the engine's choice); the rule that counts is set by the stage (pending the owner's confirmation). Every rule gets a
two-bar example made by the app's generator in another key (§2.1). The Hebrew role name is אלתור.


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

**As built (2026-12-20), differences from the mockup:**
- The rules are kit rows (name, and the one-line how under it), not icon chips; on a phone the how lines fold behind
  "What the rules mean" so the take fits one screen (open on wide screens).
- Added: **Choose** (the rule picker sheet) and, per rule, **Example** (two bars, chords, Listen). Not in the mockup.
- The example's chords are named above the staff, not printed over the notes.
- The take does not show a separate "Counts toward" line; the heading "The rule (counts toward your level)" says it.
- A ladder chart take's verdict is one row under "The rule" (verdict + the round tally) in the coach bar and the result.
- Play-along opens the existing Charts list (now ungraded, with a one-line note), not a new segmented
  Progression / Standard / My chart screen.
- Open-improv capture in Play-along (notes classified, minutes counted) is not built; the take result keeps the
  captured notes (pitch, onset, duration, velocity, hand) for stage takes.
- The dynamics, accent and time-feel rules are not in the picker (they need velocity or a measured baseline take).

## 13. Red-team notes (own pass, 2026-12-20)

- **The risk is the round, not the screens.** A studio-built `improvLog` entry and an engine-built one must be identical; test 1 is the gate. If the take adapter cannot reproduce `blockEntry` inputs (bars, chart text, key), the round stays on `ImprovCheck` for the piano and only the free modes fold; report instead of improvising.
- **A learner mid-round** when the build ships: the open round record (`promotion.ts`) keeps its served items; they run as engine takes. No try is lost.
- **A learner who liked the Studio's modes:** their content lives on as stage rules and constraints; Play-along gives the free band. What goes is the learner-chosen mode screen (Q4 is the sharpest example).
- **Guitar, bass, voice, ear learners** see no change (D8).
- **No discouraging zeros:** the Play-along note says what the screen is for, not what it lacks.

## 14. Follow-up: hands, two-hand credit, profile, lick recognition (owner 2026-12-20; built v1.1)

Code: `ruleCards.ts` (`lh-line`, `hands-8ve`, `hands-6th`, `hands-10th`, `handsPairOk`, `diatonicSteps`), `variationAxes.ts` (`HAND_CONS`, `freeLeftHand`), `improv/lhAccomp.ts`, `improv/profile.ts`, `improv/ruleExample.ts`, `subAreas.ts` (`STEP_ALSO` k-istage row), `drills/events.ts` (`drillDifficulty`), `vocab.ts` (`lickPoolIds`). Tests: `improvHands`, `improvTwoHand`, `improvProfile`, `improvLickRecog`.

### 14.1 The hand rules (new rule cards)

| Card | What counts | Kept |
|---|---|---|
| `lh-line` Improvise with the left hand | the line one note at a time at or below middle C (MIDI 60); a group of 2+ notes or a note above C4 breaks it | 90 % of the onsets |
| `hands-8ve` Both hands, an octave apart | each onset a pair: two notes within 60 ms (`HANDS_TOGETHER_MS`, or 0.05 beat if longer), 12 or 24 semitones apart | 80 % of the pairs |
| `hands-6th` Both hands, a sixth apart | the pair a diatonic sixth (5 scale steps) or a sixth plus an octave (12 steps), counted inside the scale shown over the chord, never by semitones | 80 % |
| `hands-10th` Both hands, a tenth apart | the pair a diatonic tenth (9 scale steps) inside the shown scale | 80 % |

- **The scale decides the size.** A sixth over G7 in C harmonic minor may be minor (B under G) or major (D under B); E♭ under B (8 semitones, an augmented 5th in that scale) is not a sixth. A scale that is not seven notes (blues, diminished, whole-tone) counts both notes in the scale and 8–9 (sixth) or 15–16 (tenth) semitones.
- **The take frees the left hand.** A hand rule's take lays out the stage's written left-hand part (its notes, chord sets and split, `freeLeftHand`); the band's piano comps, as on every stage take. Hands are read by the rule (`ruleHands`: the lower note of a pair is the left hand; `lh-line`: notes at or below C4), never by the register guess.
- **Where they never go:** on a quick study (its given bars are written). `lh-line` never with a texture rule (the right hand is silent); the both-hands rules never with a register rule.
- **Examples:** each card has its generated two-bar example that passes its own checker (`ruleExample.ts`): `lh-line` on the bass clef, the both-hands pairs on a grand staff.

### 14.2 Opening levels, with the reasons

| Card | Opens | Why |
|---|---|---|
| `lh-line` | L3 | The right-hand line rules (chord tones, scale, approach) are steady by L3; the left hand then plays the same line in a register it has only comped in. Below L3 the line itself is still the task. |
| `hands-8ve` | L4 | Octaves are the first two-hand texture in the jazz canon (Garner, Peterson) and need no new theory: the same notes, so the load is co-ordination only. L4 is where the ladder's lines run at eighths. |
| `hands-6th`, `hands-10th` | L5 | A diatonic sixth or tenth means each hand thinks in the chord's scale at once (the size changes with the step). L5 is where the shown scale changes per chord (modes, melodic and harmonic minor colours). |

### 14.3 A free left hand under the solo is accompaniment

A take where the right hand improvises and the left hand is the learner's own (no written left hand, no hand rule) grades the left hand **as accompaniment** (`lhAccomp`), never as more improvisation; its notes are not counted with the line (the transcript's counts and red bars are the right hand's).

- **A bass line** (most onsets one note): each strong beat (1 and 3 in 4/4; 1 in 3/4; 1 and 4 in 5/4) holds a chord tone of its chord, or on the strong beat before a change an approach into the next root (chromatic, its 5th, a scale step: the bass course's `walkRules` labels). A 9th or 11th on a strong beat does not count.
- **Voicings** (half the onsets or more 2+ notes): each in the scale shown over its chord with its 3rd or 7th; every chord of the form (a run of the same chord once) gets one, an anticipation up to 0.6 beat early allowed (a pushed eighth).
- **Time:** the mean distance of the left hand's onsets from the eighth grid (swung eighths at 2/3).

| Measure | Target (first guess, shadow-calibrated like the stage's other new measures) |
|---|---|
| fit: strong beats (a line) or voicings that fit | ≥ 80 % (`LH_ACCOMP.fit`) |
| cover: strong beats with a note, or chords voiced | ≥ 75 % (`LH_ACCOMP.cover`) |
| time: mean distance from the grid | ≤ 60 ms (`LH_ACCOMP.timeMs`) |

Fewer than 4 left-hand or right-hand notes in the windows: no grade (one hand).

### 14.4 The two-hand credit

Both paths existed and are reused; no new scorer:

- **(a) Solo piano.** The take's LH verdict is the existing `TakeMetrics.parts` (bass / chord): from the written left hand (`lhPartVerdicts`) or from §14.3. The Lines and Vocabulary stage steps (`k-istage-N`) join `STEP_ALSO`: a clean bass part credits **Bass**, a clean chord part **LH harmony**, through `partLog` → `alsoPasses` (one source, never a sub-area level alone; EVIDENCE_SESSIONS separate sessions).
- **(b) A harder improvisation take.** `drillDifficulty`'s existing two-hand share (+60) applies when the spec is two-handed or when the take's left hand counted (`TakeMetrics.twoHand`: a written part played clean, or a free one graded clean). v1.5 (§14.8): a **stage** take gets it only on `twoHand` (a silent left hand is a one-hand take); every other drill keeps both.
- **The screen.** The transcript's credit line is the owner's line only when the credit was given: "Both hands: counts as a harder improvisation take and as a solo-piano take." / "שתי ידיים: נספר כטייק אלתור קשה יותר וכטייק סולו פסנתר." When the free left hand did not count, the line names the measure under its aim, measured and target (never a bare "not yet", never a zero).
- **Limits (reported, not built):** an also-record lands only for a take whose item has a step home (a stage step); a chart take of Play-along or the coach gets the difficulty share and the parts on its metrics, and the also-record only if its item resolves to a step. A partLog entry is written on counting takes only (ladder.ts).

### 14.9 Improvisation is the right hand (v1.6, owner 2026-12-22, as he defined it on 2026-12-15)

This section overrides §14.3, §14.4 and §14.8 wherever they put a left hand under an improvisation stage.

- **No stage take in Improvisation serves, asks for or credits a left hand**: practice, rounds, the daily workout, the level test. The band plays the harmony. The switch is `servesLeftHand` (SPEC-LH-COMP-AXIS §0). §14.3, §14.4 (a) and (b) and §14.8 hold only for takes that serve one: Solo piano's comping row and a tune's role takes.
- **The verdict of the line does not change** (`rhOnlyVerdict` already left the written left hand out). Ids and the stage table are unchanged.
- **His own comping** is left out of the line and named once: "Your left hand's chords are not part of the line. They count in Solo piano."
- **The stages that were built on a left hand:** 4q and 5q have no written bass line and 8b no fourths. 4q is named "Quick study: range of an octave", 6e "Major ii–V–I: end on a guide tone", 7f "Major ii–V–I: pivots and approaches".
- **No note count.** An improvised take writes no notes for the line, so its result, history and record show what decided the take, never "n of m notes" (`lineOnly`).

### 14.8 The left hand's comping rung (v1.5, SPEC-LH-COMP-AXIS v0.3, built B1 + B2)

The stage's left hand is no longer fixed per stage. LH-COMP-AXIS owns the ladder; this section names what changed here.

- **The stage table.** The per-stage `lh` values `fifth | root | root5 | root7 | shell | rootless` and every `lhRhythm` are gone. A stage keeps only the form constraints (`lh: 'none' | 'bassline' | 'quartal'`, a ballad's rhythm row, the free-window forms capped at shells); otherwise its take serves the learner's rung (`lhRungFor`, by the Solo piano level: LH harmony, Bass). Item ids are unchanged (`tests/fixtures/stageItemIds.json`).
- **§14.3 on the walking rungs.** W1 (bass in 2) and W2 (walking in 4) write no left-hand notes and keep a split (`W_SPLIT`, G3) with `stage.lhFree`: the line under it is graded by `lhAccomp` (`freeLhTake` accepts `lhFree`). W2 targets every beat (`beats: 'all'`), so a two-feel line under it fails cover. Voicings played on a walking rung are not the asked hand: no part credit (`lhMismatch`).
- **§14.4 (a), the right-hand verdict.** A stage take with a comping hand is judged on the right hand only (`rhOnlyVerdict`); the left hand's notes feed only its part verdict. A weak left hand never fails the improvisation (LH-COMP Q2).
- **§14.4 (a), the also-credit.** A take that served a rung credits only that rung's part, MIDI only, and its `partLog` entry carries `rung`. `alsoPasses` then writes `also:<sub>:lhcomp-<rung>:<tier>` at the rung's tier (not the stage's), the sessions counted per (part, rung) in the item, a higher rung's clean entry counting toward the lower rungs played. Every comping record of a sub-area is one source (`AxisPass.srcKey`), so comping never ranks Bass or LH harmony alone. Legacy entries (no `rung`) keep `also:<sub>:<stepId>:<tier>`.
- **7f** is renamed "Comp and solo" / "ליווי וסולו" (it promised rootless; the left hand is now the learner's rung).

### 14.5 The playing-profile seed

Every stage take stores, in its device stage log record and its server row (`ss.pf`), four numbers about the right hand's line (`improv/profile.ts`): `ct` chord tones on the strong beats / strong-beat notes; `range` lowest to highest note (semitones); `rhy` distinct gaps between onsets on a 1/12-beat grid; `motif` the share of 4-note interval shapes heard again later in the take. No screen reads them yet; they never move a verdict.

### 14.6 Automatic lick recognition

The take's lick pool now resolves every id the learner keeps: the library, the line families' licks (`ln-`) and their own Encore / Vocabulary phrases (`lickPoolIds` registers the own phrases). A take that plays one counts it for "a lick every N bars" (and the other lick cards). The match is `lickDetect.findLick`: transposition-free (intervals and rhythm, any key); exact = from its first note ≥ 80 % of the notes on the same intervals in their places; varied = ≥ 60 % in order (≥ 3 notes); each matched note within 0.75 beat of its place, the mean onset deviation from the fitted placement ≤ 0.2 beat (`LICK_TIMING_TOL`, or the tier's `lickTimingTol`); over the lick's own chords. Before this, only library ids were kept, so an own phrase never counted.

### 14.7 Pass rules

Frozen. The new cards are extra rules (shadow, never a verdict), as every §2 constraint; the accompaniment grade decides only the LH part (the also-credit) and the two-hand share of the difficulty.

## 15. Follow-up: Play-along on the one screen, readable transcripts, ornaments (owner 2026-12-21; built v1.2; §15.6 v1.3–v1.4)

Code: `improv/transcript.ts` (`quantiseTake`, `layBack`, `chartKeyOf`), `improv/graces.ts` (`graceTargets`), `improv/sendToEncore.ts` (`EncoreSrc`, `encoreSrcOf`), `ui/ImprovTranscript.tsx` (`LiveLeadSheet` takes a source, `usePhraseBook`, `encoreSender`), `ui/Charts.tsx`, `ruleCards.ts` (`blue-crush`, `blueCrushes`, `bopGraces`), `drills/variationAxes.ts` (`orn-blue`, `bluesForm`), `improv/ruleExample.ts`, `improv/profile.ts` (`orn`). Tests: `improvQuantise` (ten crafted takes, the ornament rules), `improvTranscript`.

### 15.1 Play-along is the Drills improvisation screen

- **During the take:** the live lead sheet (the line written in ink as it is played, the cursor on the take's beat, the page turning by itself, "Colours while playing") replaces the chord chart; the chart's editors (chords, styles, tempo, key) are hidden until the take ends. The chord table is the strip under the sheet. The colours switch shows open colours (chord tones green, the rest ink), never red.
- **After the take:** the open transcript (§4, mockup frame "open") with Select bars → Send to Encore. One path: `encoreSend` takes a source (`EncoreSrc`: a stage drill's form, or Play-along's open form over its chart); Drills and Play-along call the same `encoreSender` and phrase book (`usePhraseBook`). The Encore take is kind `chart` (Play-along) or `improv` (a stage take).
- **The key:** the transcript is spelled in the chart's key, not C major: a standard's home moved with the chart; else `chartKeyOf` (Encore's key detector over the chart's chord tones, preferring of its two best the one on the first chord's root).
- **Free play:** every chart plays with no rule (v1.3, §15.6). The old Keep button and "Listen to your solo" give way to the transcript's own on a MIDI take (a microphone take keeps its recorded sound).
- **The live notes** are written from bar 2, as the take is judged (bar 1 is for listening). MIDI only; a microphone take shows the sheet and cursor without notes until it ends.

### 15.2 Readable quantising (display only; the grade reads the raw times)

| Step | Rule | Constant, and why |
|---|---|---|
| Lay-back | The offset whose neighbourhood holds the most onsets, counting the beat and its off-beat eighth (straight to swung), refined to the median of the onsets near it, is taken off before the grid is chosen. | Read from ≥ 4 notes, applied from 0.03 beat, within −0.15…+0.25 beat (a steady push or lay-back; more is another beat). Counting the off-beat with the beat keeps a laid-back swung "and" from reading as an early beat. |
| Hysteresis | A beat keeps its neighbour's grid (before, else after) unless its own fits better by more than `GRID_SWITCH`. | 0.06 beat: a steady player's onsets spread about ±0.03 beat; a gain under twice that is noise, and switching on noise writes rhythms the player did not mean. |
| Legato | A rest shorter than an eighth after a note is absorbed: the note is held to the next onset. | 0.5 beat. |
| Swing per phrase | A phrase ends at a rest of a beat or more, or after two bars. Its swing ratio is the median off-beat of its beats with one or two onsets (≥ 2 off-beats). Swung from 0.57, straight to 0.545; between, the feel before it stays. All eighths are written straight. | 0.583 is the midpoint of straight (0.5) and triplet swing (0.667); the gap keeps a loose swing (0.58–0.6) swung. |
| Feel marks | Where a phrase of two beats or more changes the feel, a word over the staff at its first note: "swing" / "straight 8ths" (he: "סווינג" / "שמיניות ישרות"). The take starts in the band's feel. None while playing. | ≥ 2 beats: never flickering. |

### 15.3 Grace notes from playing

A note shorter than 70 ms or a 32nd at the tempo, of the same hand, starting at most 110 ms (and under a fifth of a beat) before a note a half or whole step away, or with it, is an acciaccatura on that note (the main note itself not short). A second such note just before it, within a major 3rd of the main note, makes a double grace. The shared staff draws them small on the main note (a single grace slashed); never a cluster chord. A grace is never coloured, counted or given a "Why?" line of its own: it takes its main note's verdict. The stage grade is unchanged (it reads the raw notes). A 16th run is never read as graces (its onsets are a quarter beat apart).

### 15.4 Ornament rule cards (no counting rule: each attempt judged by its quality)

| Card | Attempt | Kept | Opens | Source |
|---|---|---|---|---|
| `blue-crush` The blue third, crushed (constraint `orn-blue`) | Over a dominant, a minor 3rd moving up a half step to the major 3rd within a beat | the minor 3rd is a grace of the 3rd (crushed); 75 % of the attempts; scored from 2 attempts | L2, blues stages only (≥ half the form on dominant 7ths) | Tim Richards, "The blue third" (Music Gurus, Beginning Jazz Piano 1): the blue third is played as a grace note or a passing note, always in front of the major third. |
| Bebop grace (detection only: `bopGraces`) | A chromatic grace from below | its note is a chord tone on beat 1 or 3 | ~L5 when its source is verified | Not built as a card: no verified source found for this device as a named bebop ornament (searched 2026-12-21; enclosure and chromatic-approach sources exist, not one for the grace itself). |

- **Slot:** a new constraint slot `ornament` on the `ornaments` axis; never with a note pool (a crushed minor 3rd is outside a chord-tone pool) or a texture.
- **Example:** `blue-crush` has its generated two-bar example (the app's line with a grace of 0.04 beat crushed into each 3rd over the dominant), kept only when its checker passes; drawn on the staff with the grace on its note.
- **Profile:** `orn` (the share of the line's notes with a grace) joins the playing profile (§14.5); a stat only. The line's other numbers are read without the graces.

### 15.5 Differences from the mockup (docs/mockups/improv-transcript.html)

- Play-along's live take has no "Recording · chorus n of m" bar (the screen's own "Listen… / Now play!" cue stays) and no rules card (it has none).
- The open frame's "Play again" is the screen's own Play / Improvise buttons below the transcript; the chart, band and tempo boxes are the screen's own controls (hidden during the take).
- The feel marks are new (not in the mockup): a small italic word over the staff.

### 15.6 Play-along is free play only (owner 2026-12-21; built v1.3, follow-up v1.4)

- **Decision:** Play-along has no rules. Rules live only in Drills › Improvisation (the stage take and its rule picker, §2.1).
- **Removed from Play-along:** the rules panel (`RulesPanel`: the rule pickers, the challenge library, the random challenge), its gate (`pickableForChart`, `cardPickable`, the `ruleAcquired` prop and its App wiring), the per-bar scale picker (`BAR_SCALES`, the cell's `noteSet`), the rule check after a take (`checkRules` from Charts), the rules result card and its debrief (`improvCoach.ts`: `debrief`, `stepChallenge`), the rule state saved with a chart (`MyChart.rules`, `MyChart.scales`), `TODAYS_LICK_RULES`, `randomChallenge` and its offer-gate selector `improv.random`.
- **Kept:** the live lead sheet with its cursor, the open transcript after the take, Select bars → Send to Encore, "Colours while playing" (chord tones green, never red), the free-play line, Listen back, the licks of mine found in a take.
- **An improvisation level's chart** (opened from the Studio or a `lvl:` link) used to keep its scale rule (v1.2); it now plays free.
- **A chart opened from a lick's page** ("use it in improvisation") still marks the bars where that lick fits before the take: an aid tied to the chart (`MyChart.lick`), not a rule.
- **Rules for every course (v1.4, owner follow-up 2026-12-21):** a teacher's "improvise under rules" assignment on the piano runs as the Drills stage take (`challengeStageTake`, src/engine/improv/challengeTake.ts) when the stage engine serves every rule of the challenge: over an improvisation level's chart (its chart take) or a standard (a lines or vocabulary stage over the tune's form), the challenge's rules as the stage's own cards or picked extra rules; it is handed in as a drills run (clean / takes, `drillFrom: 'assign'`). Today that is 7 of the 99 challenges (`step-enclose-3`, `lick-every-4`, `lick-new-key`, `lick-varied`, `lick-three`, `dialogue`, `altered-colours`). Every other challenge, and every assignment on guitar, bass, voice or Ear, opens Play-along free and is handed in as free play (`rules: false`: no rule was checked). The Studio's Rules tab is removed for every course: on the piano the rules are on the stage take; on guitar, bass, voice and Ear no stage take exists (the stage ladder, `k-istage`, is generated for the piano only), so nothing can serve it. Missing before rules can play there: a stage ladder per instrument (generate.ts family lists), and rule cards or constraints for the 92 challenges whose rules are studio data only (Appendix A). Repertoire › Improvise on it (Studio courses) opens the Studio's scale rotation over the piece.
- **Every challenge on the one stage take (v1.6, owner-approved leftovers 2026-12-20, built 2026-12-22):** the studio's own rules are rule cards (`ruleCards.ts` STUDIO_CARDS, the same checks, so a ladder chart's measure is unchanged) and every rule a challenge asks for is a constraint row (`variationAxes.ts` CONSTRAINTS, flagged `challenge`: served only when a challenge asks, never by the rotation, the level-test probe or the picker). A challenge enters at its level (the higher of its own and its rules' rows), gates on learned through `known.ts` (a parent scale counts: the altered scale through its melodic minor) and never blocks an advanced player (the known lines level). Served: 95 of 99. Not gradable on the piano (`PIANO_INVALID`): `bass-roots-solo` (imply the roots: a bass rule), `one-string-solo` (one string), `octave-line` (octaves: a guitar technique card), `double-stop-line` (double stops). Three challenges (`ghost-accent`, `off-accents`, `lay-back`) ask for MIDI with a velocity calibration or a time-feel baseline; the app passes neither today, so these three open Play-along free (in the app: 92). `improvRules.ts` is deleted; the challenges live in `engine/improv/challenges.ts` as card ids.
- **lick-new-key on the stage take (v1.4):** the take's lick pool carries the learner's closed keys per lick (`withLickPool(d, pool, closed)` → `goal.improv.closed` → `improvChecks` → `closedKeys`), from the learner's items, as Play-along's `vocab.closed` was.
- **A take too short to write out (v1.4):** under 3 judged notes, Play-along shows one neutral line ("Too few notes to write out." / "מעט מדי צלילים כדי לכתוב את הקו.") and Play again; the old score card (percent, ✗) is gone.
- **Tests:** `rulesPanelGate` (the one gate on ids; Charts and App carry no rule wiring), `offerGateEverywhere` (44 selectors), `improvRules`, `phase8Extras`, e2e `practice.spec` 0.53, `stageLickNewKey`, `challengeTake`; e2e `practice3` (Improvise on it), `feedbackUi` (no Rules tab).

## Appendix A. The studio's rules and challenges on the piano (owner Q2: table review)

Generated from `improvRules.ts`, `ruleCards.ts`, `variationAxes.ts` (CONSTRAINTS) and `stageLadder.ts` (STAGES) on
2026-12-20. **Nothing is deleted:** `improvRules.ts` stays whole (the Studio still serves guitar, bass, voice and ear).
**v1.6 (2026-12-22):** superseded. `improvRules.ts` is deleted; every studio rule is a rule card and a challenge row, and
95 of the 99 challenges are served on the piano stage take (§15.6). The "not yet served" column below is history.
The table says where each rule lives on the piano after the fold: a **stage rule** (it counts, on the stages named), an
**extra rule** (a constraint the engine rotates and the learner can pick, from the Level named), a rule card the piano
ladder does not serve yet, or studio data only. The owner decides per row whether a rule not served should become an
extra rule (a constraint) or stay studio-only. The spec's "51 rules" was an older count: the lists hold 135.

| # | Rule | Family | Card | Piano destination | 2-bar example |
|---|---|---|---|---|---|
| 1 | One note only (`one-note`) | note | no | no card: studio data only (guitar, bass, voice, ear) | no |
| 2 | Two notes only (`two-notes`) | note | no | no card: studio data only (guitar, bass, voice, ear) | no |
| 3 | Three notes only (`three-notes`) | note | no | no card: studio data only (guitar, bass, voice, ear) | no |
| 4 | Five notes only (`five-notes`) | note | no | no card: studio data only (guitar, bass, voice, ear) | no |
| 5 | Stay in the scale (`scale`) | note | no | no card: studio data only (guitar, bass, voice, ear) | no |
| 6 | Pentatonic of each chord (`pentatonic`) | note | no | no card: studio data only (guitar, bass, voice, ear) | no |
| 7 | Blues scale of the key (`blues-scale`) | note | no | no card: studio data only (guitar, bass, voice, ear) | no |
| 8 | Triad notes only (`triad`) | note | no | no card: studio data only (guitar, bass, voice, ear) | no |
| 9 | Chord tones only (`chord-tones`) | note | no | no card: studio data only (guitar, bass, voice, ear) | no |
| 10 | Guide tones only (`guide-tones`) | note | no | no card: studio data only (guitar, bass, voice, ear) | no |
| 11 | Upper chord tones: 3 5 7 9 (`upper`) | note | no | no card: studio data only (guitar, bass, voice, ear) | no |
| 12 | No roots (`no-roots`) | note | no | no card: studio data only (guitar, bass, voice, ear) | no |
| 13 | 3rd or 7th on 1 and 3 (`guide-beats`) | note | no | no card: studio data only (guitar, bass, voice, ear) | no |
| 14 | Land on the 3rd (`target-3`) | note | no | no card: studio data only (guitar, bass, voice, ear) | no |
| 15 | Land on the 7th (`target-7`) | note | no | no card: studio data only (guitar, bass, voice, ear) | no |
| 16 | Land on a tension (`target-tension`) | note | no | no card: studio data only (guitar, bass, voice, ear) | no |
| 17 | Approach from a half step (`enclose`) | note | no | no card: studio data only (guitar, bass, voice, ear) | no |
| 18 | Connect the chords (`connect`) | note | no | no card: studio data only (guitar, bass, voice, ear) | no |
| 19 | The 3rd on beat 1 (`three-on-one`) | note | yes | stage rule (3a, 7b) and extra rule target-3 (from L2) | yes |
| 20 | The ♭9 on dominants (`flat9`) | note | yes | stage rule (7c) | yes |
| 21 | Tensions only: 9 11 13 (`tensions`) | note | yes | rule card, not yet served on the piano ladder | yes |
| 22 | Bebop scale, chord tones on the beats (`bebop-scale`) | note | yes | rule card, not yet served on the piano ladder | yes |
| 23 | Minor pentatonic a 5th up (`pent-5th-up`) | note | yes | rule card, not yet served on the piano ladder | yes |
| 24 | Altered colours on dominants (`mm-alt`) | note | yes | rule card, not yet served on the piano ladder | yes |
| 25 | Superimpose the tritone sub (`tritone-sub`) | note | yes | stage rule (8e) | yes |
| 26 | Outside, then in (`side-slip`) | note | yes | rule card, not yet served on the piano ladder | no |
| 27 | Play the colour notes (`colour-notes`) | note | yes | extra rule colour (from L4) | no |
| 28 | Chord tones only (`pool-ct`) | note | yes | extra rule pool-ct (from L1) | yes |
| 29 | 3rds and 7ths only (`pool-37`) | note | yes | extra rule pool-37 (from L2) | yes |
| 30 | Three notes (`pool-three`) | note | yes | extra rule pool-three (from L1) | yes |
| 31 | Steps only (`steps`) | interval | yes | extra rule steps (from L1) | yes |
| 32 | Half steps only (`chromatic`) | interval | yes | rule card, not yet served on the piano ladder | yes |
| 33 | Thirds only (`thirds`) | interval | yes | extra rule thirds (from L2) | yes |
| 34 | Fourths only (`fourths`) | interval | yes | extra rule fourths (from L3) | yes |
| 35 | Sixths only (`sixths`) | interval | yes | rule card, not yet served on the piano ladder | no |
| 36 | No steps (`leaps`) | interval | yes | rule card, not yet served on the piano ladder | yes |
| 37 | Wide intervals only (`wide`) | interval | yes | stage rule (8b) | yes |
| 38 | No leap wider than a fourth (`small`) | interval | yes | rule card, not yet served on the piano ladder | yes |
| 39 | Leap, then step back (`recover`) | interval | yes | rule card, not yet served on the piano ladder | yes |
| 40 | Change direction every note (`zigzag`) | interval | yes | rule card, not yet served on the piano ladder | yes |
| 41 | No repeated notes (`no-repeats`) | interval | yes | rule card, not yet served on the piano ladder | yes |
| 42 | Skip up, step down (`skip-step`) | interval | yes | extra rule skip-step (from L2) | yes |
| 43 | Skip down, step up (`skip-step-rev`) | interval | yes | extra rule skip-step-rev (from L2) | yes |
| 44 | Quarter notes only (`quarters`) | rhythm | no | no card: studio data only (guitar, bass, voice, ear) | no |
| 45 | Long notes only (`half-notes`) | rhythm | no | no card: studio data only (guitar, bass, voice, ear) | no |
| 46 | Continuous eighths (`eighths`) | rhythm | no | no card: studio data only (guitar, bass, voice, ear) | no |
| 47 | Triplets only (`triplets`) | rhythm | no | no card: studio data only (guitar, bass, voice, ear) | no |
| 48 | Quarter-note triplets (`quarter-triplets`) | rhythm | no | no card: studio data only (guitar, bass, voice, ear) | no |
| 49 | Three over four (`dotted`) | rhythm | no | no card: studio data only (guitar, bass, voice, ear) | no |
| 50 | Sixteenths (`sixteenths`) | rhythm | no | no card: studio data only (guitar, bass, voice, ear) | no |
| 51 | Off the beat only (`offbeats`) | rhythm | no | no card: studio data only (guitar, bass, voice, ear) | no |
| 52 | Start phrases on an "and" (`start-and`) | rhythm | no | no card: studio data only (guitar, bass, voice, ear) | no |
| 53 | Start phrases on beat 2 (`start-two`) | rhythm | yes | stage rule (3b, 8d) | no |
| 54 | Rest on beat 1 (`no-one`) | rhythm | no | no card: studio data only (guitar, bass, voice, ear) | no |
| 55 | One rhythm, every bar (`same-rhythm`) | rhythm | no | no card: studio data only (guitar, bass, voice, ear) | no |
| 56 | One bar on, one off (`one-on`) | rhythm | no | no card: studio data only (guitar, bass, voice, ear) | no |
| 57 | Two bars on, two off (`space`) | rhythm | no | no card: studio data only (guitar, bass, voice, ear) | no |
| 58 | Four notes a bar at most (`sparse`) | rhythm | yes | rule card, not yet served on the piano ladder | yes |
| 59 | Two-bar phrases (`bars-2`) | rhythm | yes | rule card, not yet served on the piano ladder | yes |
| 60 | A bar of rest between phrases (`rest-bar`) | rhythm | yes | stage rule (1a, 2b, 3a) and extra rule space-rest (from L1) | no |
| 61 | Call and response (`call-response`) | rhythm | yes | stage rule (2a) and extra rule space-call (from L3) | yes |
| 62 | Displace the motif (`displace`) | rhythm | yes | rule card, not yet served on the piano ladder | no |
| 63 | Double-time a bar (`double-bar`) | rhythm | yes | stage rule (8c) | no |
| 64 | Behind the beat (`behind`) | rhythm | yes | extra rule tf-behind (from L4) | no |
| 65 | Ahead of the beat (`ahead`) | rhythm | yes | extra rule tf-ahead (from L4) | no |
| 66 | A samba phrase (`samba-phrase`) | rhythm | yes | rule card, not yet served on the piano ladder | yes |
| 67 | Start phrases on the 2-side (`clave-two-side`) | rhythm | yes | rule card, not yet served on the piano ladder | yes |
| 68 | Play over the clave: start on a stroke (`clave-stroke`) | rhythm | yes | rule card, not yet served on the piano ladder | no |
| 69 | Dense bars, sparse bars (`density-contrast`) | rhythm | yes | extra rule density (from L2) | yes |
| 70 | Rhythm on one note (`one-note-rhythm`) | rhythm | yes | extra rule one-note (from L1) | no |
| 71 | Back on the beat (`on-beat`) | rhythm | yes | extra rule tf-centre (from L4) | no |
| 72 | Within a fifth (`fifth`) | shape | no | no card: studio data only (guitar, bass, voice, ear) | no |
| 73 | Within one octave (`octave`) | shape | no | no card: studio data only (guitar, bass, voice, ear) | no |
| 74 | Use the full range (`full-range`) | shape | yes | extra rule reg-wide (from L4) | yes |
| 75 | Short phrases (`short-phrases`) | shape | no | no card: studio data only (guitar, bass, voice, ear) | no |
| 76 | Long lines (`long-lines`) | shape | no | no card: studio data only (guitar, bass, voice, ear) | no |
| 77 | Every phrase climbs (`rise`) | shape | no | no card: studio data only (guitar, bass, voice, ear) | no |
| 78 | Every phrase falls (`fall`) | shape | no | no card: studio data only (guitar, bass, voice, ear) | no |
| 79 | A falling line on every chord (`fall-chord`) | shape | yes | rule card, not yet served on the piano ladder | yes |
| 80 | Arch phrases (`arch`) | shape | no | no card: studio data only (guitar, bass, voice, ear) | no |
| 81 | Develop one motif (`motif`) | shape | no | no card: studio data only (guitar, bass, voice, ear) | no |
| 82 | Transform one motif (`motif-dev`) | shape | yes | stage rule (6d, 8b) | no |
| 83 | Repeat, then vary (`repeat-vary`) | shape | yes | stage rule (2c, 3c, 5d, 4e) | no |
| 84 | End on a chord tone (`end-chord-tone`) | shape | no | no card: studio data only (guitar, bass, voice, ear) | no |
| 85 | End on a guide tone (`end-guide`) | shape | yes | stage rule (6a, 6e, 6f, 6g) | yes |
| 86 | Chromatic climb to a target (`chrom-up`) | shape | yes | rule card, not yet served on the piano ladder | yes |
| 87 | One high point (`peak-once`) | shape | no | no card: studio data only (guitar, bass, voice, ear) | no |
| 88 | Phrases of 2 or 4 bars (`clave-even`) | shape | yes | rule card, not yet served on the piano ladder | yes |
| 89 | Land on the ponche (`clave-ponche`) | shape | yes | rule card, not yet served on the piano ladder | yes |
| 90 | Top register only (`reg-top`) | shape | yes | extra rule reg-top (from L2) | yes |
| 91 | Low register only (`reg-low`) | shape | yes | extra rule reg-low (from L2) | yes |
| 92 | Switch register each phrase (`reg-switch`) | shape | yes | extra rule reg-switch (from L3) | yes |
| 93 | Within one octave (`reg-octave`) | shape | yes | extra rule reg-octave (from L3) | yes |
| 94 | A sequence through the chords (`seq-chords`) | shape | yes | extra rule seq-chords (from L4) | yes |
| 95 | Inside the changes (`inside`) | vocab | yes | stage rule (0a, 0b, 0c, 0u…) | yes |
| 96 | Keep playing (`active`) | vocab | yes | rule card, not yet served on the piano ladder | yes |
| 97 | A chord tone on each change (`target-ct`) | vocab | yes | stage rule (0c, 0u, 1d, 1u…) | yes |
| 98 | Guide tone on each change (`guide-target`) | vocab | yes | stage rule (3d, 4a, 4c, 5a…) | yes |
| 99 | Approach each chord (`approach`) | vocab | yes | stage rule (4a, 4c, 5b, 7a…) | yes |
| 100 | Barry Harris rules (`harris`) | vocab | yes | stage rule (6a, 6e, 7a, 7d…) | yes |
| 101 | Enclose: above, below (`enc-ab`) | vocab | yes | stage rule (5a) | no |
| 102 | Enclose: below, above (`enc-ba`) | vocab | yes | stage rule (5a) | no |
| 103 | Enclose: scale step above (`enc-step`) | vocab | yes | stage rule (6b) | yes |
| 104 | The bebop enclosure (`enc-bebop`) | vocab | yes | stage rule (6b, 8a) | no |
| 105 | Delayed resolution (`enc-delayed`) | vocab | yes | stage rule (7c) | no |
| 106 | Play a pivot (`pivot`) | vocab | yes | stage rule (7a, 7f) | no |
| 107 | Triad pairs (`triad-pair`) | vocab | yes | stage rule (7e) | yes |
| 108 | Superimposed pentatonics (`pent-super`) | vocab | yes | stage rule (7e, 8b) | yes |
| 109 | Use a lick you learned (`use-lick`) | vocab | yes | stage rule (5c, v4) | no |
| 110 | A lick every 4 bars (`lick-every-4`) | vocab | yes | stage rule (6b, v5) and extra rule duty-lick (from L5) | no |
| 111 | Today's lick (`todays-lick`) | vocab | yes | stage rule (v2, v3) | no |
| 112 | A lick in a new key (`lick-new-key`) | vocab | yes | stage rule (v6) | no |
| 113 | A lick, varied (`lick-varied`) | vocab | yes | stage rule (v7) | no |
| 114 | Three different licks (`lick-three`) | vocab | yes | stage rule (v8) | no |
| 115 | Quote the head (`quote-head`) | vocab | yes | rule card, not yet served on the piano ladder | no |
| 116 | A half step below a chord tone (`chrom-below`) | vocab | yes | extra rule duty-chrom (from L2) | yes |
| 117 | Enclose a chord tone (`enclose-any`) | vocab | yes | extra rule duty-enc (from L5) | yes |
| 118 | Ghost notes (`ghost`) | extra | yes | rule card, not yet served on the piano ladder | no |
| 119 | Accent the off-beats (`accent-off`) | extra | yes | extra rule dyn-accent-off (from L4) | no |
| 120 | Imply the roots (`imply-roots`) | extra | yes | rule card, not yet served on the piano ladder | yes |
| 121 | Left-hand shells (`lh-shells`) | extra | yes | rule card, not yet served on the piano ladder | no |
| 122 | One string only (`one-string`) | extra | yes | rule card, not yet served on the piano ladder | no |
| 123 | Double stops (`double-stops`) | extra | yes | rule card, not yet served on the piano ladder | yes |
| 124 | Octaves (`octaves`) | extra | yes | rule card, not yet served on the piano ladder | no |
| 125 | Arpeggios only (`arpeggio`) | extra | yes | extra rule arpeggio (from L3) | yes |
| 126 | Block chords only (`block-triads`) | extra | yes | extra rule block-triads (from L4) | yes |
| 127 | Seventh chords only (`block-7ths`) | extra | yes | extra rule block-7ths (from L6) | yes |
| 128 | Right hand in 3rds (`dyad-3rds`) | extra | yes | extra rule dyad-3rds (from L4) | yes |
| 129 | Right hand in 6ths (`dyad-6ths`) | extra | yes | extra rule dyad-6ths (from L5) | yes |
| 130 | Right hand in 4ths (`dyad-4ths`) | extra | yes | extra rule dyad-4ths (from L6) | yes |
| 131 | Right hand in mixed dyads (`dyad-mixed`) | extra | yes | extra rule dyad-mixed (from L6) | yes |
| 132 | Inversions only (`inversions`) | extra | yes | extra rule inversions (from L5) | no |
| 133 | Soft (p) (`dyn-p`) | extra | yes | extra rule dyn-p (from L2) | no |
| 134 | Loud (f) (`dyn-f`) | extra | yes | extra rule dyn-f (from L2) | no |
| 135 | Each phrase grows (`dyn-cresc`) | extra | yes | extra rule dyn-cresc (from L3) | no |

### A.2 The 99 challenges

A challenge is a ready set of rules. On the piano: 8 have every rule served, 30 partly, 61 none (they are
studio-only until their rules are placed).

| # | Challenge | Group | Level | Rules | On the piano |
|---|---|---|---|---|---|
| 1 | One-note swing (`one-note-swing`) | first | 1 | `one-note` + `offbeats` | none served (studio only) |
| 2 | Two-note story (`two-note-story`) | first | 1 | `two-notes` + `one-on` | none served (studio only) |
| 3 | Three-note melodies (`three-note-melody`) | first | 1 | `three-notes` + `quarters` | none served (studio only) |
| 4 | Long tones over the changes (`long-tones`) | first | 1 | `scale` + `half-notes` | none served (studio only) |
| 5 | One hand position (`five-finger`) | first | 1 | `scale` + `quarters` + `fifth` | none served (studio only) |
| 6 | Question and answer (`question-answer`) | first | 2 | `scale` + `space` + `end-chord-tone` | none served (studio only) |
| 7 | Triads only (`triads-only`) | notes | 1 | `triad` + `quarters` | none served (studio only) |
| 8 | Arpeggios through the changes (`arpeggios`) | notes | 2 | `chord-tones` + `quarters` | none served (studio only) |
| 9 | Guide-tone line (`guide-tone-line`) | notes | 2 | `guide-tones` + `small` + `half-notes` | none served (studio only) |
| 10 | Hit the 3rd (`land-3`) | notes | 2 | `target-3` + `eighths` | none served (studio only) |
| 11 | Hit the 7th (`land-7`) | notes | 3 | `target-7` + `small` | none served (studio only) |
| 12 | Color notes (`colors`) | notes | 4 | `target-tension` + `eighths` | none served (studio only) |
| 13 | 3 to 9 (`upper-structure`) | notes | 3 | `upper` + `thirds` + `eighths` | partly: not `upper`, `eighths` |
| 14 | Leave the root to the bass (`rootless`) | notes | 2 | `no-roots` + `eighths` | none served (studio only) |
| 15 | Pentatonic per chord (`pentatonics`) | notes | 2 | `pentatonic` + `leaps` | none served (studio only) |
| 16 | One blues scale over everything (`blues-over`) | notes | 1 | `blues-scale` + `triplets` | none served (studio only) |
| 17 | Enclosures (`enclosures`) | notes | 4 | `enclose` + `eighths` | none served (studio only) |
| 18 | Through the bar line (`smooth-changes`) | notes | 3 | `connect` + `eighths` | none served (studio only) |
| 19 | Scale lines (`scale-steps`) | lines | 1 | `scale` + `steps` + `eighths` | partly: not `scale`, `eighths` |
| 20 | Keep moving (`no-repeat`) | lines | 1 | `scale` + `no-repeats` + `quarters` | none served (studio only) |
| 21 | A line you could sing (`singable`) | lines | 2 | `scale` + `small` + `fall` | none served (studio only) |
| 22 | Thirds only (`thirds-line`) | lines | 3 | `scale` + `thirds` | partly: not `scale` |
| 23 | Leap and recover (`leap-recover`) | lines | 3 | `scale` + `recover` | none served (studio only) |
| 24 | No scale runs (`no-runs`) | lines | 3 | `chord-tones` + `leaps` + `eighths` | none served (studio only) |
| 25 | Chromatic line (`chromatic-line`) | lines | 3 | `chromatic` + `eighths` + `end-chord-tone` | none served (studio only) |
| 26 | Fourths (`quartal`) | lines | 4 | `scale` + `fourths` | partly: not `scale` |
| 27 | Wide intervals (`wide`) | lines | 4 | `scale` + `sixths` + `quarters` | none served (studio only) |
| 28 | Zigzag (`zigzag`) | lines | 4 | `scale` + `zigzag` + `eighths` | none served (studio only) |
| 29 | Air between ideas (`air`) | rhythm | 1 | `scale` + `one-on` + `short-phrases` | none served (studio only) |
| 30 | Off the beat (`off-the-beat`) | rhythm | 2 | `scale` + `offbeats` | none served (studio only) |
| 31 | Triplet feel (`triplet-feel`) | rhythm | 2 | `scale` + `triplets` | none served (studio only) |
| 32 | The eighth-note river (`eighth-river`) | rhythm | 3 | `scale` + `eighths` | none served (studio only) |
| 33 | Skip the downbeat (`skip-one`) | rhythm | 3 | `scale` + `no-one` | none served (studio only) |
| 34 | Enter on the "and" (`bebop-entry`) | rhythm | 3 | `scale` + `start-and` + `end-chord-tone` | none served (studio only) |
| 35 | One rhythm, new notes (`rhythm-motif`) | rhythm | 3 | `chord-tones` + `same-rhythm` | none served (studio only) |
| 36 | Float over the time (`float`) | rhythm | 4 | `scale` + `quarter-triplets` | none served (studio only) |
| 37 | Three over four (`three-four`) | rhythm | 4 | `chord-tones` + `dotted` | none served (studio only) |
| 38 | Double time (`double-time`) | rhythm | 5 | `scale` + `steps` + `sixteenths` | partly: not `scale`, `sixteenths` |
| 39 | Resolve every phrase (`resolve`) | shape | 2 | `scale` + `end-chord-tone` | none served (studio only) |
| 40 | Arches (`arches`) | shape | 2 | `scale` + `arch` | none served (studio only) |
| 41 | Build up (`climb`) | shape | 2 | `scale` + `rise` | none served (studio only) |
| 42 | A small room (`small-room`) | shape | 2 | `chord-tones` + `eighths` + `octave` | none served (studio only) |
| 43 | Develop a motif (`motif-dev`) | shape | 3 | `scale` + `motif` | none served (studio only) |
| 44 | One climax (`one-peak`) | shape | 3 | `scale` + `peak-once` | none served (studio only) |
| 45 | Long breath (`long-breath`) | shape | 4 | `scale` + `steps` + `eighths` + `long-lines` | partly: not `scale`, `eighths`, `long-lines` |
| 46 | Storyteller (`storyteller`) | masters | 4 | `five-notes` + `one-on` + `peak-once` | none served (studio only) |
| 47 | Three notes, no downbeats (`three-note-bebop`) | masters | 4 | `three-notes` + `no-one` + `motif` | none served (studio only) |
| 48 | Bebop test (`bebop-test`) | masters | 5 | `guide-beats` + `eighths` + `end-chord-tone` | none served (studio only) |
| 49 | Modern colors (`modern-test`) | masters | 5 | `target-tension` + `leaps` + `start-and` | none served (studio only) |
| 50 | Connected eighths (`guide-river`) | masters | 5 | `connect` + `small` + `eighths` + `long-lines` | none served (studio only) |
| 51 | Arpeggio architect (`arpeggio-architect`) | masters | 5 | `upper` + `thirds` + `triplets` + `arch` | partly: not `upper`, `triplets`, `arch` |
| 52 | Guide-tone landings (`guide-landing`) | vocab | 2 | `eighths` + `guide-target` | partly: not `eighths` |
| 53 | Approach every chord (`approach-changes`) | vocab | 2 | `end-chord-tone` + `approach` | partly: not `end-chord-tone` |
| 54 | Barry’s eighth-note line (`harris-river`) | vocab | 4 | `eighths` + `end-guide` + `harris` | partly: not `eighths` |
| 55 | Pivot from the "and" (`pivot-entry`) | vocab | 4 | `start-and` + `pivot` | partly: not `start-and` |
| 56 | Enclose the 3rd (`step-enclose-3`) | vocab | 3 | `three-on-one` + `enc-step` | every rule served |
| 57 | Above and below (`enclose-ab`) | vocab | 3 | `eighths` + `enc-ab` | partly: not `eighths` |
| 58 | Below and above (`enclose-ba`) | vocab | 3 | `end-chord-tone` + `enc-ba` | partly: not `end-chord-tone` |
| 59 | The bebop enclosure (`bebop-enclosure`) | vocab | 4 | `eighths` + `enc-bebop` | partly: not `eighths` |
| 60 | Delay the resolution (`delayed`) | vocab | 5 | `end-guide` + `enc-delayed` | every rule served |
| 61 | Triad pairs with space (`pairs-space`) | vocab | 4 | `sparse` + `triad-pair` | partly: not `sparse` |
| 62 | Pentatonic colours (`pent-colours`) | vocab | 4 | `leaps` + `pent-super` | partly: not `leaps` |
| 63 | Today's lick (`todays-lick`) | vocab | 2 | `scale` + `todays-lick` | partly: not `scale` |
| 64 | A lick every 4 bars (`lick-every-4`) | vocab | 3 | `lick-every-4` | every rule served |
| 65 | A lick in a new key (`lick-new-key`) | vocab | 4 | `lick-new-key` | every rule served |
| 66 | A lick, varied (`lick-varied`) | vocab | 4 | `lick-varied` | every rule served |
| 67 | Three different licks (`lick-three`) | vocab | 4 | `lick-three` | every rule served |
| 68 | Work a lick in (`lick-in`) | vocab | 2 | `scale` + `use-lick` | partly: not `scale` |
| 69 | Out and back in (`side-slip-in`) | masters | 5 | `side-slip` + `end-chord-tone` | none served (studio only) |
| 70 | Dialogue with a motif (`dialogue`) | shape | 4 | `call-response` + `motif-dev` | every rule served |
| 71 | Repeat and vary (`repeat-vary-2`) | shape | 3 | `bars-2` + `repeat-vary` | partly: not `bars-2` |
| 72 | A bar to breathe (`breathe-bar`) | rhythm | 2 | `scale` + `rest-bar` | partly: not `scale` |
| 73 | Enter on 2 (`beat-two`) | rhythm | 2 | `start-two` + `end-guide` | every rule served |
| 74 | Shift the motif (`shift-motif`) | rhythm | 4 | `scale` + `displace` | none served (studio only) |
| 75 | Double up (`double-up`) | rhythm | 5 | `scale` + `steps` + `double-bar` | partly: not `scale` |
| 76 | Lay back (`lay-back`) | rhythm | 4 | `chord-tones` + `behind` | partly: not `chord-tones` |
| 77 | The 3rd on the one (`third-on-one`) | notes | 2 | `three-on-one` + `eighths` | partly: not `eighths` |
| 78 | Find the ♭9 (`flat-nine`) | notes | 3 | `flat9` + `fall` | partly: not `fall` |
| 79 | Only the colours (`upper-only`) | notes | 4 | `tensions` + `half-notes` | none served (studio only) |
| 80 | The bebop scale (`bebop-scale-line`) | notes | 3 | `bebop-scale` + `eighths` | none served (studio only) |
| 81 | Pentatonic a 5th up (`minor-pent-up`) | notes | 3 | `pent-5th-up` + `leaps` | none served (studio only) |
| 82 | Altered dominants (`altered-colours`) | notes | 4 | `mm-alt` + `end-guide` | partly: not `mm-alt` |
| 83 | The tritone sub on top (`tritone-over`) | masters | 5 | `tritone-sub` + `eighths` + `end-chord-tone` | partly: not `eighths`, `end-chord-tone` |
| 84 | Wide open (`wide-open`) | lines | 4 | `scale` + `wide` + `full-range` | partly: not `scale` |
| 85 | Climb into it (`chromatic-climb`) | lines | 3 | `eighths` + `chrom-up` | none served (studio only) |
| 86 | Fall through the changes (`falling-lines`) | lines | 2 | `scale` + `fall-chord` | none served (studio only) |
| 87 | Touch (`ghost-accent`) | masters | 4 | `eighths` + `ghost` | none served (studio only) |
| 88 | Accent the "ands" (`off-accents`) | rhythm | 3 | `scale` + `eighths` + `accent-off` | partly: not `scale`, `eighths` |
| 89 | Bass solo over the roots (`bass-roots-solo`) | masters | 3 | `eighths` + `imply-roots` | none served (studio only) |
| 90 | Shells and a line (`shells-and-line`) | masters | 4 | `guide-target` + `lh-shells` | partly: not `lh-shells` |
| 91 | One string (`one-string-solo`) | lines | 3 | `scale` + `one-string` | none served (studio only) |
| 92 | Octave melody (`octave-line`) | lines | 3 | `quarters` + `octaves` | none served (studio only) |
| 93 | Double stops (`double-stop-line`) | lines | 3 | `target-ct` + `double-stops` | partly: not `double-stops` |
| 94 | Phrases from the 2-side (`clave-2-side`) | styles | 3 | `scale` + `clave-two-side` + `clave-even` | none served (studio only) |
| 95 | Play over the clave (`clave-on`) | styles | 3 | `chord-tones` + `clave-stroke` | none served (studio only) |
| 96 | Land on the ponche (`clave-ponche`) | styles | 4 | `scale` + `clave-stroke` + `clave-ponche` | none served (studio only) |
| 97 | Trading over a montuno (`montuno-trade`) | styles | 3 | `scale` + `space` + `clave-even` | none served (studio only) |
| 98 | A samba phrase (`samba-phrase`) | styles | 3 | `scale` + `samba-phrase` | none served (studio only) |
| 99 | Bossa: say it and wait (`bossa-space`) | styles | 2 | `scale` + `small` + `space` + `end-chord-tone` | none served (studio only) |
