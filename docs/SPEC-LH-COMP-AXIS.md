# SPEC-LH-COMP-AXIS v0.4 (2026-12-23): the left hand's comping under an improvised line as its own ladder, in Solo piano

Doc status: draft — v0.3: B1 (engine, verdict split) and B2 (credit) built, to ship in one release; §8.2 B2 as built: every LH-comping record of a sub-area is one source whatever its rung (`AxisPass.srcKey`), sessions counted per (part, rung) inside the item, the §7.2 sims re-run with the built functions; the IMPROV-FOLD v1.5 and SOLO-PIANO v0.7 amendments applied. v0.2: owner answered Q1–Q5 (all five defaults, 2026-12-21); red-team round 1 applied (13 holes fixed: one also-record id per LH rung, so stages can no longer pile up into a level; the walking rung keeps a register split; a rung's part must match what was played; walking in 4 is graded on every beat; the rung rides in the take spec, outside the item id; the frontier raises the voicing only and the tier is the voicing's; a session step-down replaces the tempo cap; free-window forms cap at shells; 7f renamed; the verdict split named field by field; the +60 rule scoped to stage takes; legacy entries kept); sims run with the real `alsoPasses` and `axisRankStageA`; pointer to SPEC-HAND-BALANCE; B1 brief ready. v0.1: the stage take's LH chosen by the learner's Solo piano level, not the RH stage; voicing and rhythm rungs; stage form keeps priority; RH credit to improvisation, LH credit to Solo piano; instrument seam; display needs a mockup (2026-12-21)

## תקציר בעברית

יד שמאל בשלבי האלתור (פסנתר) מקבלת סולם משלה. היום כל שלב קובע את הליווי שלו (42 שלבים עם shell). מעכשיו הליווי נבחר לפי הרמה של הלומד בסולו פסנתר (הרמוניה ביד שמאל, בס), ולא לפי שלב יד ימין. סדר הווייסינגים: שורש, שורש וקווינטה, שורש וספטימה, שלדים, בלי שורש, שלדים עם הטרצה למעלה (1-7-10), בס בשניים, קו בס הולך. הריתמוס לפי אותה רמה. כשהשלב עצמו קובע את יד שמאל (בלי יד שמאל, קו בס כתוב, קוורטות במודאלי, בלדה), השלב קובע. יד ימין נספרת לאלתור, יד שמאל לסולו פסנתר. יד שמאל חלשה לא מכשילה את האלתור. יד שמאל שותקת = טייק ביד אחת, בלי בונוס שתי ידיים. גרסה 0.2: הבעלים אישר את חמש ברירות המחדל; תיקנו 13 חורים. החשוב שבהם: כל הטייקים על אותו שלב של יד שמאל נספרים כמקור אחד, כך שאלתור לבד לא יכול להעלות רמה בסולו פסנתר. זה יישום אחד של SPEC-HAND-BALANCE (נכתב במקביל).

## 0. The owner's decisions

**2026-12-22 (as he defined it on 2026-12-15), where this ladder lives:**
- **Improvisation is the right hand's line over the band. The left hand's roles belong to Solo piano.** The ladder below stays as built; its home is Solo piano · Left-hand harmony and Bass, not the improvisation stages.
- **One switch** (`servesLeftHand`, `drills/handsServed.ts`): a stage take gets a comping hand only for a tune's role take, or when the take names its comping step (`spec.lhComp`). `lhCompTake` gives one to Solo piano's own comping row (`LhTakeCtx.solo`) and takes one away in Improvisation (practice, rounds and the level test). The stage table, its `lh` form constraints and every item id (their `RL`) are unchanged.
- **What the screens say** is what is served (`handsServed`): briefs, glyphs, the session grid, records. No reader looks at a stage's `spec.hands`.
- **No credit from Improvisation.** `lhAccomp`, `parts` and `twoHand` need `servesLeftHand`. Records already earned from stages stay.
- **Comping added anyway** (`improv/ownComp.ts`) leaves the take before it is graded, so the line is judged as if alone; one neutral message says it counts in Solo piano. A left hand that doubles the line (octave, 6th, 10th) is the line.
- **Still with a left hand:** a rule that gives it the line (`lh-line`, both hands an octave / 6th / 10th apart), and the challenge rule `lh-shells`.
- **Not changed, open for the owner:** a tune's Improvise card keeps its roots. Solo piano's row plays the improvisation stages under their own ids (as before); own Solo piano ids (IMPROV-STEPS §4B item 7) are not built.

Where the text below says "an improvisation stage's left hand", read: the same stage played from Solo piano's comping row.

**2026-12-21, the axis:**
- The LH comping in an improvisation stage (piano) becomes its own ladder, rising with the learner's LH / Solo piano level, independent of the RH stage. A strong LH is not held back by the RH stage, and the reverse holds too.
- Voicings: shells → rootless → shells with the 3rd on top → walking bass. Rhythm: simple → Charleston → anticipations.
- In a two-hand take the RH counts toward Improvisation and the LH toward Solo piano (improv-fold decision 2026-12-20, SPEC-IMPROV-FOLD §14.4).

**2026-12-21, the five answers (all defaults approved):**

| # | Decision |
|---|---|
| Q1 | No LH level yet: the stage's level, read as the LH level, capped by what is learned (`known.ts`). If nothing is learned: root only (V0). |
| Q2 | A weak LH never fails the RH improvisation verdict. A silent LH makes the take a one-hand take: RH credit stands, no two-hand bonus, no LH credit. |
| Q3 | The walking bass (W1, W2) is the learner's own line, graded by the bass rules (`walkRules`), with a two-bar example on the brief. |
| Q4 | The rung levels 4 / 5 / 6 / 7 / 8 (rootless, 3rd on top, bass in 2, walking, mixed) are guesses, calibrated in shadow (§7 item 17). |
| Q5 | No LH picker. The brief names the rung, and a Why line explains it. |

**Hand balance.** LH comping under a solo is one application of the general hand-balance spec, SPEC-HAND-BALANCE (being written in parallel, owner 2026-12-21): measure each hand's level and prioritise the weaker one. This spec supplies the LH-under-RH reading of it: the LH level per sub-area (Bass, LH harmony) and the LH part verdict per take (§4). Any LH-weighting or weak-hand priority in the session planner belongs to SPEC-HAND-BALANCE, not here.

## 1. The current state (verified in code at `c8e27f043`)

### 1.1 How a stage's LH is generated

- **Fixed per stage.** `ImprovStage.lh` and `lhRhythm` (src/engine/improv/stageLadder.ts:97–99). Roles `StageLh` (:27): fifth, root, root5, root7, shell, rootless, quartal, bassline, none. Rhythms `StageLhRhythm` (:38): whole, half, charleston, charleston-push, pool, with `LH_RHYTHM_BY_LEVEL` (:40) keyed by the **stage's** level ("the solo LH lags the comping area by two levels", owner Q4 2026-12-13) and the ballad exception `LH_RHYTHM_BY_GROUP` (:47–49). `LH_ROLE_RANK` (:63) is the monotone check.
- **Today's table (63 stages, counted):** shell 42; fifth 1, root 3, root5 4, root7 5 (L0–L2, 13); rootless 2 (7f "Comp and solo: rootless", 8d); quartal 1 (8b); bassline 2 (4q, 5q); none 3 (1b, 2q, 3q).
- **Rhythm hits:** `lhHits` (stageGen.ts:251–297). `whole` = one hit per chord, re-struck every 2 bars; **every 4 bars only when `lh === 'fifth'`** (:257, the L0 drone: role and rhythm are coupled here). Otherwise `barHits` (:231–241) on `COMP_HITS`; an offbeat before a new chord is an anticipation (`push`), tied over; `pool` = one of `LH_POOL` (:225) per chorus.
- **Voicings:** `leftHand` (stageGen.ts:299–383), a switch on `st.lh`. Shell = root + the guide tone nearest the last one (:339–351). Rootless = `voiceAll(…, 'rootless', …)` (:311). Everything but rootless sits under middle C (:377). Each hit becomes LH notes plus a chord set (`required` = the written pcs, `allowed` = those + the chord's tones, :378–381).
- **Take wiring:** `genImprovStage(s: DrillSpec)` (stageGen.ts:558) is pure on the spec: it has no learner data. `takeLhRhythm` (:488) applies the ballad row (used at :612). A tune's Improvise role forces `lh: 'root'` (:565). **Free-window forms** (calls, motif, quick, trade) write the LH as exact notes without chord sets (:607, :614). The split sits above the LH's top (:686–687) and becomes `freeAbove` (:757, not on free forms). `specsOf` sets `hands: 'RL'` unless `lh === 'none'` (:767), and `hands` is part of the item id (generate.ts:423). Ladder chart takes have `lh: 'none'`, `lhRhythm: 'whole'` (:536–537).

### 1.2 How the LH is graded

- **A written stage LH:** the LH notes are the take's expected notes; the RH plays freely above `freeAbove`, and `gradedInput` drops it (analyze.ts:748). `nExp` is the LH alone (analyze.ts:872–874), and the verdict reads `accuracy`, `wrong` and `nExp` (analyze.ts:1586), plus the timing and hesitation faults of the expected onsets. Verified: **today a weak LH fails the improvisation take.**
- **The LH part verdict:** `lhPartVerdicts` (drills/lhParts.ts:129) splits the LH by onset group into `bass` / `chord` (`lhGroupParts` :47, `groupPart` :19). Run on the rung shapes: a root alone and root + 5th are **bass**; root + 7th (11 semitones), shells, 1-7-10 and rootless are **chord**.
- **A free LH** (no written LH notes and `split === undefined`: `freeLhTake`, lhAccomp.ts:42): `lhAccomp` (lhAccomp.ts:45–114). The **kind is decided by what was played** (:58: at least half the onsets with two or more notes → voicings, else line). A line is checked on the **strong beats only** (1 and 3 in 4/4, :79). `LH_ACCOMP` = fit 0.8, cover 0.75, time ≤ 60 ms (:23, guesses). Without a split, hands come from `ruleHands ?? inferHands` (stageMeasure.ts:365); `inferHands` (:334) needs a gap of 5 or more semitones between the registers, else every note is `R`. `improvNotes` (analyze.ts:480), which feeds the rule cards, reads **all** played notes when there is no `freeAbove` and no free window.
- **The two-hand share:** `twoHand` (analyze.ts:1732) = RH notes and a clean LH part. `drillDifficulty` adds 60 when `spec.hands === 'RL'` **or** `twoHand` (drills/events.ts:20), for every drill, not only stage takes.

### 1.3 How LH evidence reaches Solo piano

- Solo piano's sub-areas include **`bass`** (L0–L8, every level has content) and **`lhharmony`** (L1–L8; no L0 content) (subAreas.ts:137–138).
- Every `k-istage-N` step has `STEP_ALSO`: a clean `bass` part → Bass, a clean `chord` part → LH harmony (subAreas.ts:320–327). `ladder.ts:681` writes `partLog` entries `{ at, bpm, bass?, chord? }` (types.ts:1463), **only for counting takes and only for clean parts** (no failures are stored). `alsoPasses` (alsoEvidence.ts:22–40) turns them into `also:<sub>:<stepId>:<tier>` records after `EVIDENCE_SESSIONS` (2) sessions. The tier is the item's tier (:36), taken from `contentTier(home.levelId)` (progressView.ts:480–483), which is the **RH stage's** tier.
- **The "one source" claim is false for distinct steps.** `tierTest` (axisRank.ts:240–241) lets an also-record stand beside a drill pass **or beside another also-record with a different id**. tests/soloPianoV06.test.ts:134 asserts this: two steps' also-records give Level 3. The id carries the step (`k-istage-N`), so **each improvisation stage is a separate source**. Sim §7.2 S1: three stages with clean LH parts at tier 4, in 2 sessions each, rank LH harmony **4** with no Solo piano step at all.
- `known.ts:276` `known(ref, learner)`: placed, then practice (the sub-area level at or above the content's level, or the step played clean), then take. The teaching steps' own tiers are low: `k-lh-4`, `k-lh-5`, `k-lh-6` are LH harmony L2; `voicings-18` is Harmony (`build`) L3; `k-lh-19` is Bass L1; `accomp-8` is Bass L5. So rule W caps only a learner whose level in the teaching step's sub-area is below that step (mostly Q1 and frontier cases).

## 2. The LH ladder

Sources are the repo's verified research; anything else is marked **guess**.

### 2.1 Voicing rungs

| Rung | Level | Part (by `groupPart`) | What the LH plays (C) | Source | Teaching step (rule W) |
|---|---|---|---|---|---|
| V0 root (the L0 stage: held, every 4 bars) | 0 | bass | C2 | SISKIND §A2 | none (Q1: "root only") |
| V1 root + 5th | 1 | bass | C2+G2 | SISKIND §A2 | `k-lh-19` |
| V2 root + 7th | 2 | chord | C3+B3 | SISKIND §A2; Harris [BC] (BARRY-HARRIS-METHOD §A5) | `k-lh-4` |
| V3 **shells**: root + 3rd or 7th, voice-led (1-3-7 accepted by the chord set) | 3 | chord | D3+F3 → G2+F3 → C3+E3 | SISKIND §A2; Levine, three-note voicings first [V-repo, stageLadder.ts:23] | `k-lh-3` (any of `k-lh-3/4/5`) |
| V4 **rootless A / B**, alternating on 4th motion | 4 (**guess**) | chord | F3-A3-C4-E4 → F3-A3-B3-E4 | SISKIND §A2 / §A9; Levine ch. 7–8 | `voicings-18` |
| V5 **3rd on top**: 1-7-10 (Type B); the 9th under the thumb and the 5th for the root accepted | 5 (**guess**) | chord | D2-C3-F3, G2-F3-B3, C2-B2-E3 | SISKIND §A2 ("needs a big hand"); Harris root + 10th | `k-lh-6` |
| W1 **bass in 2**: root on 1, 5th or approach on 3 | 6 (**guess**) | bass | C2 (1) G1 (3) → F2 | SISKIND §A3; the `bassline` role | `k-lh-19` |
| W2 **walking bass in 4** | 7 (**guess**) | bass | C2 D2 E2 E♭2 → F | SISKIND §A3 | `accomp-8` |
| M mixed: a different open rung each chorus | 8 (**guess**) | per chorus | — | SISKIND §C1 #22 | all above |

- **Levels read.** V2–V5 and M are read from the LH harmony level; V0, V1, W1 and W2 from the Bass level. Because each rung's part equals the sub-area whose level reads it, the level that picks a rung is the level it credits (red team H5: in v0.1 V0 and V1 were read by LH harmony but credit Bass).
- **One ladder.** The V and W rungs form one ordered list, V0 to M. The served rung is the highest one whose own level, read from its own sub-area, is at or below the learner's level there (§3.1).
- **The order is the owner's** (rootless before 1-7-10, walking last). Siskind and SPEC-HARMONY-ORDER teach 1-7-10 before rootless. Under a soloing RH this is a coordination order, not a theory claim; the sources verify the shapes, not the order.
- **No new theory.** Every shape is a written step (LH_TITLE, soloPianoDrills.ts:189). Quartal is not a rung; it belongs to the modal stage's form (§3.2).

### 2.2 Rhythm rungs (V rungs only; W rungs carry their own rhythm)

| Rung | LH harmony level | Hits | Source |
|---|---|---|---|
| R0 whole | 0–2 | one hit per chord | app choice [A/I], CALIBRATION §3.14 "unanchored" (**guess**) |
| R1 half | 3–4 | 1 and 3 | app choice (**guess**) |
| R2 Charleston | 5 | 1 and the "and" of 2 | SISKIND §A3 |
| R3 Charleston + anticipation | 6–7 | + the "and" of 4 into a new chord | SISKIND §A3 (Garland) |
| R4 pool | 8 | `LH_POOL` per chorus | SISKIND §A3 / §B3 |

These are today's `LH_RHYTHM_BY_LEVEL` values, read by the LH level. The owner's 2026-12-13 rationale ("lags the comping area by two levels") was stated against the stage level, so under the LH level it is a **guess** again (item 17).

## 3. The decoupling

### 3.1 Which rung a take uses: `lhRungFor`

`lhRungFor(stage, take, learner, profile) → { v: VoiceRung, r: RhythmRung, tier: number, frontier: boolean }`. It is pure, in one place (`src/engine/improv/lhRung.ts`).

1. **Levels.** `Lh = subLevel(d, 'lhharmony')` and `Lb = subLevel(d, 'bass')` (progressView.ts:122; placement is already inside `subCore`).
2. **Q1, no level.** If the rung's sub-area level is null, use the stage's play level (`stagePlayLevel`) as that level.
3. **At level.** Take the highest rung whose level is at or below its own sub-area level and whose teaching step is `known` (placed, practice or take, known.ts:276). If none qualifies, serve V0.
4. **Frontier** (owner "challenge rises without rank"). Serve the next rung up when its teaching step is `known`. Only the **voicing** rises; the rhythm stays on its level's row. A frontier is never served on a round, a level-test take or a mic take.
5. **Session step-down** (replaces v0.1's tempo cap, which compared `cleanBpm` across items of different note density: red team H12). After **2** takes in a row of the same item in one session with the LH part not clean, serve one rung lower for the rest of that session: the frontier falls to at-level, and at-level falls one rung. The next session starts again at step 3 (**guess**, item 17). The input is the session's own take list (sessionFrame); nothing is stored.
6. **The take's tempo** stays the RH stage item's tempo ladder. The LH never changes it.
7. **Tier** = the voicing rung's level (V/W/M). The rhythm (including a ballad's slower row) never changes the tier (red team H15).

**The rung rides in the take spec** (red team H9). `genImprovStage` is pure on `DrillSpec`, and replays, transcripts and Encore regenerate a take from its spec. So the planner writes `spec.lhComp = { v, r }` (a new field; the name `rung` is taken: SPEC-LH-FOUNDATIONS's RH rung, generate.ts:442). `itemIdOf` **must not** read `lhComp`: one RH item, with no RH evidence split by LH. A test pins every stage's item id. If the field is absent (old saved takes, specs built by tests), `leftHand` uses the rung of the stage's play level under Q1 with nothing known, which is V0. Replays of takes saved before B1 therefore show the LH approximately; that is stated, not hidden.

**Where it is called.** One place: the function that turns an improvisation-stage step into a take spec for every module (key session, by topic, daily workout blocks, rounds, tune Improvise role). B1 finds that seam and proves by grep that there is only one.

### 3.2 The stage keeps priority where its form fixes the LH

The first row that applies wins.

| Stage condition | LH served |
|---|---|
| a hand rule (`lh-line`, `hands-8ve/6th/10th`) | the rule's LH |
| `lh: 'none'` (1b, 2q, 3q) and ladder chart takes | none |
| the `bassline` quick studies (4q, 5q) | the written two-feel line |
| a tune with a written LH (`tune.lh`, `tuneLhNotes`) | the tune's |
| a modal stage (`quartal`, 8b) | quartal voicings; rhythm by LH level; tier = V4's level |
| a **free-window form** (calls, motif, quick, trade) | the rung, **capped at V3** (exact-pitch grading there, stageGen.ts:607: a 3–4-note voicing graded note by note would hold a real learner back; red team H11) |
| a ballad (`LH_RHYTHM_BY_GROUP`) | the rung; the rhythm is at most the ballad row |
| otherwise | `lhRungFor` |

- The stage's `lh` field shrinks to `'none' | 'bassline' | 'quartal'` or absent. `lhRhythm` and the per-stage shell and root values go (§8). `specsOf` keeps `hands: lh === 'none' ? 'R' : 'RL'`, so **every item id stays the same** (never lose progress).
- **7f is renamed** from "Comp and solo: rootless" to "Comp and solo" / "ליווי וסולו" (red team H10). Its title promised rootless, but the LH is now the learner's rung. The cards, form, tempo and code stay the same.
- The tune Improvise role's forced `lh: 'root'` (stageGen.ts:565) goes; the rung applies.

### 3.3 How the RH stage and the LH rung combine

- The RH stage decides the form, chart, key, rule cards, tempo, feel and choruses. The rung decides the LH's notes, chord sets and hits. `leftHand` and `lhHits` read `spec.lhComp`, never `st.lh` (except for the §3.2 constraints). The L0 drone's 4-bar hit is keyed by `V0 && stagePlayLevel === 0` instead of by `lh === 'fifth'`.
- **3rd on top:** the chord set gets an optional `top` pc beside `bottom` (types.ts:795), checked where `bottom` is (analyze.ts:358), in the shared chord-set grader.
- **Walking (W1, W2), Q3:** the stage writes **no** LH notes but **keeps a split**, `W_SPLIT = 55` (G3, **guess**), and marks the take `stage.lhFree = 'line' | 'line4'`. The reason (red team H2): with no split, `improvNotes` (analyze.ts:480) feeds the bass line into the RH rule cards, and `inferHands` gives up when the registers come within a 4th. `freeLhTake` (lhAccomp.ts:42) changes from `split === undefined` to `split === undefined || !!g.lhFree`. The lh-none stages keep `split` undefined, unchanged. The brief shows a generated two-bar example (ruleExample.ts pattern).
- **Split:** above the rung's top, as today (stageGen.ts:686), or `W_SPLIT` on W rungs.

## 4. Grading and credit (one engine)

- **No new scorer.** The LH part verdict stays `lhPartVerdicts` (written rungs) or `lhAccomp` (W rungs). The part feeds `TakeMetrics.parts` → `partLog` → `alsoPasses` → `axisRankStageA` → `promote()`. Pass rules and `LH_ACCOMP` are unchanged.
- **The RH verdict excludes the LH (Q2).** For a stage take with a written LH, the verdict is computed the way an `lh: 'none'` take's is: `accuracy`, `wrong`, `missing`, `nExp`, the timing SD, `cvL`, `hesitations`, `onsetDrift` and `slip` all come from the non-LH expected notes, which is none on a stage, so the stage measures and rule cards decide. Use one analyze pass with the expected notes partitioned by hand, not a second `analyzeTake` call. The LH's per-note results still feed `lhPartVerdicts`. A silent LH gives `parts = { chord: false }` (or bass): RH credit, no LH credit, no share.
- **The share:** in `drillDifficulty` (events.ts:20), a **stage take** (`drill.goal.stage`) gets +60 only on `m.twoHand`. Every other drill keeps `spec.hands === 'RL' || m.twoHand` (red team H7).
- **The part must match the rung** (red team H3). On a W rung, only `lhAccomp.kind === 'line'` writes a part; voicings played there credit nothing, and the result line says "not the asked left hand" with what was asked. Written rungs cannot mismatch: the part is the written notes.
- **W2 is graded on every beat** (red team H4). `lhAccomp` gets an option `beats: 'strong' | 'all'` (default `'strong'`, today's behaviour). With `'all'`, every beat of the windows is a target: fit = `walkRules` labels other than `other` / `tension`, cover = beats with a note. A two-feel line under W2 then fails cover (about 0.5 < 0.75) and credits nothing at tier 7. The thresholds are unchanged.
- **One also-record id per rung** (red team H1, blocker). A partLog entry gains `rung` (for example `'V4'`). For entries that carry it, `alsoPasses` uses the id `also:<sub>:lhcomp-<rung>:<tier>` instead of `also:<sub>:<stepId>:<tier>`: every stage and every key of that rung is **one source**. `subOf` already parses the prefix (subAreas.ts:363). An LH-comping also-record then never stands beside another LH-comping record. It needs a Solo piano pass of the sub-area's own, or a different family's also-record (as SOLO v0.6 E4 meant). Sim §7.2 S1: with this id, three stages × 2 sessions give no level (it was 4).
- **Sessions per rung, higher counts down.** The sessions are counted per (part, rung). A clean entry at a higher voicing rung of the same part also counts for each lower rung (a learner moving between frontier and at-level is not starved). There is still one record per rung, at its tier.
- **Legacy entries** (no `rung`, written before B2) keep today's id and tier. Never lose progress; the over-credit stays bounded to what is already there, and the owner is the only user (no active users).
- **Sessions, not days.** `EVIDENCE_SESSIONS` separate sessions, at least `COLD_GAP_H` (2 h) apart.
- **Mic input:** the hands cannot be told apart. The rung is served by level (no frontier), the LH part shows "not measured", and there is no LH credit (red team H13: v0.1's "stage default" no longer exists). MIDI only for LH credit (`twoHandsOn`).

## 5. The instrument seam

`LhCompProfile` (new, beside `KnownProfile`, known.ts:56):

| Field | Piano | Purpose |
|---|---|---|
| `inst` | `'piano'` | |
| `compRole` | `'lh-under-rh'` | who comps under whom (guitar: `'whole-under-line'`) |
| `rungs` | §2.1 list (ordered; each with `level`, `sub`, `part`, `teaches`, `kind: 'written' \| 'line' \| 'line4'`) | the instrument's rungs as data |
| `rhythms` | §2.2 row | rhythm by level |
| `voice(rung, span, prev)` | `leftHand`'s voicings | the notes of one hit |
| `split(rung, notes)` | written: top + 1; line: `W_SPLIT`; mic: none | where the comp role ends |

`lhRungFor`, hit planning and the credit path hold **no piano literal**. **Smoke test** (`tests/lhCompSeam.test.ts`): a stub guitar profile (two rungs: root-5th dyads at level 0 and 3-7 shells at level 2; rhythm R0–R2) runs through the same `lhRungFor` (rung picked by the stub's level; frontier by a stub `known`), the same hit planner (hits follow the rhythm rung), and the same partLog → `alsoPasses` path (one record, id `also:<sub>:lhcomp-<rung>:<tier>`). No guitar content is built (owner 2026-12-21: piano only for now).

## 6. The display (mockup first; not built)

The mockup must show, in Hebrew and English, at 390 px and 1280 px:

1. **The brief:** one line naming the LH: rung + rhythm ("Left hand: rootless A/B · Charleston" / "יד שמאל: בלי שורש A/B · צ'רלסטון"). English names in their own `<bdi>`; no list inside one isolate.
2. **Why (Q5):** one line: "Set by your Solo piano level (LH harmony L4), not by this stage." Under Q1: "Set by this stage's level until you have a Solo piano level."
3. **The frontier take:** a small mark: "new for your left hand".
4. **The two-bar example** for W1 and W2.
5. **After the take:** two result lines, RH and LH, each with measured vs target when not clean (never a bare "not yet", never a zero). A rung mismatch says what was asked. Mic: "Left hand: not measured". The two-hand credit line appears only when it is given.
6. **Legend:** the LH marks on the lead sheet (written hits, the anticipation tie, a missed hit), in one legend line.
7. **Fit:** the brief and the result fit one screen with the transcript; text fits its buttons.
8. **7f's new name** in both languages.

The differences from SPEC-IMPROV-FOLD's approved mockup are listed at mockup time.

## 7. Spec-check checklist

**Step 0 (resolution gate):** n/a. No pass rule, threshold or sim target changes. The rung levels, `W_SPLIT` and the step-down count are new guesses, calibrated in shadow (item 17).

1. **Evidence unit:** one stage take's LH part, of the rung's own part. Clean = every written LH note in its window (`lhPartVerdicts`), or `LH_ACCOMP` met over strong beats (W1) or all beats (W2). Per level: §2.1.
2. **Pass rule:** unchanged. An also-record after `EVIDENCE_SESSIONS` (2) sessions at least 2 h apart, one id per rung.
3. **Memory vs skill:** a given chart can be rehearsed per key, but every key and stage of a rung is one source (§4), so it never ranks alone. No new freshness rule (see §7.2 S4).
4. **Tier and level:** the voicing rung's level, through `creditOf` / `axisRankStageA` / `promote()`. No second scorer.
5. **Ready / round / level:** Solo piano's own, unchanged. A round take uses the at-level rung, never the frontier.
6. **Challenge rises:** the frontier rung (§3.1 step 4), without waiting for the rank.
7. **Courses:** keys only. Guitar, bass, voice, drums and ear have no LH-under-RH role; the seam (§5) is the path.
8. **Modules:** Drills › Improvisation stage takes in the key session, by topic, daily-workout blocks that serve stage takes, rounds (at-level rung), and the tune Improvise role (rung; the forced root goes). The improvisation level test does not grade the LH (CONTENT-PREREQ) and serves the at-level rung. Licks, Encore, piece coach, My song and games: n/a (no stage take).
9. **Inputs:** MIDI: full. Mic: rung by level, LH "not measured", no LH credit. None: n/a.
10. **Beginner day 1:** no LH level and nothing known → V0 root under every stage (Q1).
11. **Returner:** levels and known steps persist, and the rung is recomputed each take. The step-down resets each session. The also-record has no freshness (§7.2 S4, existing); Solo piano's own decay applies to the level.
12. **Strong player placed high:** placement sets `subLevel` and makes the teaching steps known, so a strong LH gets rootless under an L3 RH stage.
13. **Teacher view:** the take row shows `lhComp` (from the spec); no new screen.
14. **Never lose progress:** the rung is in the take's spec; item ids are unchanged (test); legacy partLog entries are kept as they are.
15. **Gaming:** §7.1.
16. **Wrongly held back:** small hands on V5: the 9th and 5th variants are accepted. Mic: not graded on the LH. A weak LH no longer fails the RH (Q2). Free-window forms are capped at V3 (exact pitches). The session step-down stops a failing frontier.
17. **Constants (guesses, calibrated in shadow for 4 weeks):** the rung levels V4–V5, W1–W2, M; R0–R1; `W_SPLIT` 55; the step-down after 2. Shadow log: LH part clean rate per rung × LH level, on the two calibration accounts and in the sims (`measureSim`, `areaTierSweep`). A rung moves only by owner decision.
18. **Screenshots:** with the mockup and at B4 (Hebrew + English, 390 / 1280).
19. **One screen:** §6 item 7.
19a. **Long data:** the longest rung line ("Shells with the 3rd on top · Charleston + anticipation") in both languages.
20. **No two layers:** §8 deletions, with grep proof.
21. **Amendments:** §8.
22. **Owner principles:** voice-leading-default (rootless A/B alternate; shells voice-led); hand-split-axis (not applied to the stage LH); heart-of-the-app (no hold-back either way); unified-engines and the instrument seam (§4–§5); only-verified-theory (§2 sources); never-bare-not-yet and no-discouraging-zeros (§6); sessions-not-days (§4); pass-rule-freeze (§4); challenge-rises-without-rank (frontier); hand-balance (pointer, §0).

### 7.1 Adversarial

| Attack | v0.1 | v0.2 |
|---|---|---|
| **Stage pile-up**: the same LH rung under 3 stages, 2 sessions each | ranks LH harmony at the rung tier with no Solo step; with the frontier it climbs a level at a time | one id per rung = one source; never ranks alone (S1) |
| **Farm a high tier with an easy LH under W**: play shells or a two-feel line under W2 | credits LH harmony or Bass at tier 7 | rung part must match; W2 graded on every beat |
| **Farm the LH tier with a high RH stage** | blocked by the rung tier | unchanged |
| **Memoriser** (one chart, one key) | one source | one source (S3) |
| **Lucky-sloppy** | — | S2: the also-record alone is lenient (success-only partLog, existing); it is one source and cannot rank alone |
| **Dodge the LH to pass the RH** | allowed (Q2) | allowed by owner decision: RH credit only, no share |
| **Tiny sessions** | — | the 2-hour cold gap and the session count apply |

### 7.2 Simulations (run 2026-12-21 with the real `alsoPasses` and `axisRankStageA`, the real LH-harmony exercise list from `STEP_SUB` / `contentTier`)

| Sim | Result |
|---|---|
| S1 stage pile-up, 3 stages × 2 clean sessions at tier 4, no Solo step | by-stage ids (today's `alsoRecordId`): **rank 4**; one id per rung: **null** |
| S1b strong learner: one own Solo pass at tier 4 + the comping records | own alone: null; + by-stage: 4; + per-rung: null, so 3 distinct ids are needed and comping is one of them. Not slower than Solo's own path; it is no longer a shortcut |
| S2 lucky-sloppy, P(also-record stands), 2000 runs | 1 take/session: after 2 sessions p 0.3 / 0.5 / 0.7 = 0.08 / 0.24 / 0.48; after 4 = 0.35 / 0.69 / 0.91. 3 takes/session: after 2 = 0.40 / 0.75 / 0.94; after 4 = 0.88 / 0.99 / 1.00 |
| S3 memoriser: one stage, one key, 10 sessions | 1 record, rank null |
| S4 returner: the record after 90 days | still stands (no freshness in `alsoPasses`) |

- **S2 reading.** The also-record by itself does **not** meet the p = 0.3 gate after 4 sessions, because `partLog` stores only clean parts (ladder.ts:681) and `alsoPasses` counts successes only. This is the existing, frozen SOLO v0.6 rule, not something this spec introduces. With one id per rung it is one source of the three a tier needs, and the other sources carry their own gates. **Residual, not a blocker.** Changing it would be a pass-rule change (owner decision; it would apply to every also-record, so it belongs to SPEC-HAND-BALANCE or SOLO).
- **S4 reading:** the same, existing; the level's decay is Solo piano's own.
- **B2 must re-run** with the built functions: S1–S4 through `alsoPasses` on partLogs that carry `rung`, plus `subCore` for `lhharmony` and `bass`; S2 with p = 0.3 / 0.5 / 0.7 on `lhPartVerdicts` (written rungs, chord sets accepting any octave) and `lhAccomp` with `beats: 'all'` (W2); and `achievementSweep` with a memoriser and a fresh learner. Gates: S1 per-rung rank null; a two-feel line under W2 credits nothing; the memoriser no faster than fresh; a genuine learner (own passes + comping) ranks no later than with own passes + one other source. Plus the engine sweep set.

### 7.3 Red team

Round 1 (fresh context, 2026-12-21): 13 holes, all fixed in this version (H1 pile-up, H2 walking without a split, H3 part mismatch, H4 W2 on strong beats only, H5 level read ≠ credit sub-area, H6 verdict split unnamed, H7 +60 scope, H8 legacy entries, H9 rung not in the spec, H10 7f's name, H11 free-window exact pitches, H12 tempo cap units, H13 mic "stage default"). Two notes kept: S2 (existing also-credit leniency) and rule W's low teaching-step tiers (§1.3). Zero blockers remain.

## 8. Amendments and build stages

**Amendments** (ready; applied at the B2 merge, when the code they describe exists):
- **SPEC-IMPROV-FOLD → v1.5:** §14.3: a free LH also on the W rungs, with the split `W_SPLIT` and `stage.lhFree`; §14.4: the RH verdict excludes the LH (Q2); the +60 share on a stage only on `twoHand`; the also-credit id per LH rung at the rung's tier; the stage table's `lh` / `lhRhythm` columns replaced by §3.2's constraints; 7f renamed "Comp and solo".
- **SPEC-SOLO-PIANO → v0.7:** §10.2 item 3: a `partLog` entry may carry `rung`; `alsoPasses` then uses the id `also:<sub>:lhcomp-<rung>:<tier>` (one source across stages and keys); E4 is restated: distinct steps' also-records are distinct sources, except LH-comping records of one rung.
- **SPEC-PROGRESS-MODEL:** none. The rung is a take parameter inside an offered item; `canOffer` and the §15 selector registry are unchanged.
- **SPEC-HAND-BALANCE** (when written): cites this spec as its LH-under-RH application.

**Deleted (grep proof at build):** `lhRhythm` on `ImprovStage` and every per-stage `lhRhythm:` value (and in `chartStage`, stageGen.ts:537); `LH_RHYTHM_BY_LEVEL` keyed by stage level (re-keyed by LH level inside the profile); the stage `lh` values `fifth | root | root5 | root7 | shell | rootless`; `LH_ROLE_RANK` and its monotone test (replaced by a rung-monotone test); `takeLhRhythm`'s stage-level row; the tune role's forced `lh: 'root'` (stageGen.ts:565); the `lh === 'fifth'` drone test in `lhHits`.

**Build stages.** B1 and B2 ship in **one release**: B1 alone would raise LH difficulty while the old credit tier still applies.
- **B1 engine + verdict split (≈ 5 agent-hours):** brief below.
- **B2 credit (≈ 3):** partLog `rung`; per-rung also-id; sessions per rung with higher-counts-down; part-must-match; `lhAccomp` `beats: 'all'`; the §7.2 sims with the built functions; the engine sweep set; amendments applied.
- **B3 seam (≈ 1):** the guitar stub smoke test (may join B2).
- **B4 display (≈ 3, after the mockup is approved):** brief line, Why line, frontier mark, result lines, legend, 7f title, screenshots.

### 8.2 B2 as built (2026-12-21)

Built: `partLog` `rung`; `lhRungCredit` (the rung's one part and tier; forms carry `part` in the profile); the take credits only the served rung's part, MIDI only (`TakeMetrics.lhRung`, `lhMismatch`); `lhAccomp` `beats: 'all'` for W2; `alsoPasses` writes `also:<sub>:lhcomp-<rung>:<tier>` (and takes the profile, the seam test's stub included); the tier test reads `AxisPass.srcKey`. Differences from the text above, each the narrower reading:

1. **One source across rungs, not only within one.** With one id per rung, a learner who moved V2 → V3 → V4 would hold three distinct ids and rank LH harmony from comping alone. §4 says an LH-comping record "never stands beside another LH-comping record", so every comping record of a sub-area carries one `srcKey` (`also:<sub>:lhcomp`) and counts once in the tier test (`tierTest`: the breadth count, `atT`, `drillIn`). The ids stay per rung (the display and the tier).
2. **Sessions per (part, rung) inside the item**, not pooled across stages: pooling would let a sloppy learner fill both sessions from many stage takes in one sitting (S2 at p = 0.3 would rise well above 0.4). The record id is still one across stages and keys.
3. **Records only for rungs the item served.** Higher counts down toward a lower rung the learner played; no record is made for a rung never served.
4. **A silent or mismatched left hand on a walking rung** gives `parts = { bass: false }` (the asked part, not clean), as a written rung's silent hand gives `{ chord: false }`; the session step-down reads it.
5. **Not changed (reported):** the `lh: 'none'` stages (1b, 2q, 3q) still credit a free left hand by the per-step id (no rung is served there); three such stages remain three sources. Closing that is an owner decision (SPEC-HAND-BALANCE or here).

**Sims (built functions: `analyzeTake` → `applyTake` → `alsoPasses` → `subCore` on the real Solo piano exercise list; tests/lhCompCredit.test.ts, 2000 runs):**

| Sim | Result |
|---|---|
| S1 pile-up, 3 stages × 2 sessions at V4 | one id `also:lhharmony:lhcomp-V4:4`, rank null (per-stage ids: 4) |
| S1 across rungs, V3 + V4 + V5 records | three ids, one source, rank null |
| S2 P(record), 1 take a session, after 2 / 4 sessions | p 0.3 / 0.5 / 0.7 = 0.08 / 0.24 / 0.47; 0.35 / 0.69 / 0.92 |
| S2 P(record), 3 takes a session, after 2 / 4 sessions | 0.44 / 0.76 / 0.95; 0.87 / 0.99 / 1.00 |
| S2 a level from comping alone (p 0.7, 4 × 3, 300 runs) | 0 |
| S1b genuine learner | own 2 + comping = 4 = own 2 + another source; own 1 + comping = null = own 1 + another source |
| S3 memoriser vs fresh | one id each, rank null; the memoriser no earlier |
| S4 returner | the record stands (no freshness, existing); the rung follows the current level |

The p = 0.3 row at 3 takes a session (0.44) is the existing SOLO v0.6 also rule at the edge of the gate; the owner put its fix in SPEC-HAND-BALANCE (2026-12-21). Comping alone never makes a level.

### 8.1 B1 build brief

**Task.** Build §3 and the Q2 half of §4 on `redesign-v2`: the LH rung engine and the RH-only verdict for stage takes.

**Files.** New `src/engine/improv/lhRung.ts` (rung and rhythm tables, `LhCompProfile`, `PIANO_LH`, `lhRungFor`). `src/engine/improv/stageLadder.ts` (the `lh` field shrinks; `lhRhythm` and `LH_ROLE_RANK` deleted; 7f renamed). `src/engine/improv/stageGen.ts` (`leftHand` / `lhHits` read `spec.lhComp`; §3.2 priority; free-window cap V3; `W_SPLIT` + `stage.lhFree`; forced root removed). `src/engine/drills/types.ts` (`DrillSpec.lhComp`, chord-set `top`, `StageGoal.lhFree`). `src/engine/drills/analyze.ts` (`top` check beside `bottom`; the RH-only verdict for stage takes with a written LH). `src/engine/drills/events.ts:20` (stage +60 only on `twoHand`). `src/engine/improv/lhAccomp.ts:42` (`freeLhTake` accepts `lhFree`). The one stage-spec seam (find it; grep proof that it is the only one). Tests: `tests/improvLhLadder.test.ts`, `tests/improvStages.test.ts` (update), new `tests/lhRung.test.ts`, new `tests/lhCompSeam.test.ts`.

**Done when:**
1. `lhRungFor` returns the §2.1 rung for every LH harmony and Bass level 0–8 × known / not known × null levels (Q1), with the frontier only on the voicing, never on rounds, level-test or mic takes, and the session step-down after 2 non-clean LH parts.
2. §3.2's priority table holds for 1b, 2q, 3q, 4q, 5q, 8b, a ballad standard, a tune role, a calls / motif / trade stage (cap V3), and a chart take.
3. Every stage × mode item id is unchanged: a test compares `itemIdOf` for all 63 stages before and after; `lhComp` is not in the id.
4. A clean RH over a silent written LH gives a clean stage verdict, with `parts` false and `twoHand` false (fixture). The same RH over a clean LH gives `twoHand` true. A non-stage `hands: 'RL'` drill keeps its +60.
5. V5 grades `top` (3rd on top) in the shared chord-set check; V4 alternates A / B; V3 is voice-led; no doubled pc in one hit.
6. A W rung writes no LH notes, sets `split = W_SPLIT` and `lhFree`. RH notes above the split feed the rule cards; a walking line below it is graded by `lhAccomp` as a line (fixture with RH and LH within a 4th of each other).
7. **Seam smoke test** `tests/lhCompSeam.test.ts`: a stub guitar `LhCompProfile` (2 rungs, R0–R2) gets its rung from its own level and `known` stub through `lhRungFor`; its hits follow its rhythm rung through the shared hit planner. `lhRung.ts` holds no piano literal outside `PIANO_LH` (a grep test).
8. Grep proof of the §8 deletions: `lhRhythm`, `LH_ROLE_RANK`, `takeLhRhythm`, and `'root5' | 'root7' | 'shell' | 'rootless'` in stageLadder.ts.
9. `npx tsc -b`, `npm run -s test:gate`, and the related test files in UTC and local time. Engine sweep set: practiceNoStall, keySession2.sim, ownTempoSweep, notYetAndZeroSweep, achievementSweep, areaTierSweep, progressSweep, measureSim. Commit on a branch and **do not release** before B2.

**Hard stop:** 5 agent-hours, or when the done list is met. Out of scope, reported only: the credit path (B2), display (B4), any pass rule or threshold, `lh: 'none'` stages' existing no-split hand inference, and SPEC-HAND-BALANCE.
