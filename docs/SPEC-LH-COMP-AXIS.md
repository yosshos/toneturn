# SPEC-LH-COMP-AXIS v0.1 (2026-12-21): the left hand's comping under an improvisation as its own ladder

Doc status: draft — v0.1: the stage take's left hand chosen by the learner's own Solo piano level (LH harmony, Bass), not by the right hand's stage; voicing rungs shells → rootless → 3rd on top → walking bass and rhythm rungs simple → Charleston → anticipations; the stage keeps priority where its form fixes the left hand; RH credit to improvisation, LH credit to Solo piano through the existing also-credit, at the LH rung's own tier; an instrument-profile seam with a guitar smoke test; display needs a mockup; 5 owner questions (2026-12-21)

## תקציר בעברית

יד שמאל בשלבי האלתור (פסנתר) מקבלת סולם משלה. היום כל שלב קובע את הליווי שלו (42 שלבים עם shell). מעכשיו הליווי נבחר לפי הרמה של הלומד בסולו פסנתר (הרמוניה ביד שמאל, בס), ולא לפי שלב יד ימין: יד שמאל חזקה לא מחכה ליד ימין, ויד שמאל חלשה לא נגררת למעלה. סדר הווייסינגים: שלדים, בלי שורש, שלדים עם הטרצה למעלה (1-7-10), קו בס הולך. סדר הריתמוס: ארוכים, צ'רלסטון, הקדמות. כשהשלב עצמו קובע את יד שמאל (בלי יד שמאל, קו בס כתוב, קוורטות במודאלי, בלדה), השלב קובע. יד ימין נספרת לאלתור, יד שמאל לסולו פסנתר, במנוע האחד שכבר קיים. המסך דורש מוקאפ לפני בנייה. חמש שאלות לבעלים בסוף.

## 0. The owner's decision (2026-12-21)

- The LH comping in an improvisation stage (piano) becomes its own ladder, rising with the learner's LH / Solo piano level, independent of the RH stage. A strong LH is not held back by the RH stage, and the reverse holds too.
- Voicings: shells → rootless → shells with the 3rd on top → walking bass. Rhythm: simple → Charleston → anticipations.
- In a two-hand take the RH counts toward Improvisation and the LH toward Solo piano (improv-fold decision 2026-12-20, SPEC-IMPROV-FOLD §14.4).

## 1. The current state (verified in code at `fbdb01c47`)

### 1.1 How a stage's LH is generated

- **Fixed per stage.** `ImprovStage.lh` and `lhRhythm` (src/engine/improv/stageLadder.ts:97–99). Roles `StageLh` (:27): fifth, root, root5, root7, shell, rootless, quartal, bassline, none. Rhythms `StageLhRhythm` (:38): whole, half, charleston, charleston-push, pool, with `LH_RHYTHM_BY_LEVEL` (:40) keyed by the **stage's** level and the ballad exception `LH_RHYTHM_BY_GROUP` (:47–49). `LH_ROLE_RANK` (:63) is the monotone check (a role never drops as the stage level rises; owner Q4 2026-12-13).
- **Today's table (63 stages):** shell in 42; fifth/root/root5/root7 at L0–L2 (13); rootless only in 7f and 8d; quartal in 8b; bassline in 4q, 5q; none in 1b, 2q, 3q. So the LH rises only with the RH stage.
- **Rhythm hits:** `lhHits` (stageGen.ts:251–297): `whole` one hit per chord (every 2 bars; the L0 drone every 4), otherwise `barHits` (:231–241) on `COMP_HITS` patterns; an offbeat before a new chord is an anticipation (`push`), tied over; `pool` = one of `LH_POOL` (:225) per chorus.
- **Voicings:** `leftHand` (stageGen.ts:299–383): a switch on `st.lh` (:321–375). Shell = root + the guide tone (3rd or 7th) nearest the last one (voice-led, :339–351). Rootless = the shared chart engine `voiceAll(…, 'rootless', …)` planning A/B on 4th motion (:311). Everything but rootless sits under middle C (:377). Each hit becomes written LH notes plus a chord set (`required` = the written pitch classes, `allowed` = those + the chord's tones, :378–381).
- **Take wiring:** `genImprovStage` (stageGen.ts:558): `takeLhRhythm` applies the ballad row (:488–493, used at :612); a tune's Improvise role forces `lh: 'root'` (:565); free-window forms (calls, motif, quick, trade) write the LH note by note without chord sets (:607, :614); the split sits above the LH's top (:686–687) and becomes `freeAbove` (:757); a stage with any LH is a two-hand spec (`hands: 'RL'`, :767). Ladder chart takes have `lh: 'none'` (:536).

### 1.2 How the LH is graded

- **A written stage LH** (every role but none): the LH notes are the take's *expected* notes; the RH is free above `freeAbove`. The take's note accuracy is `okCount / nExp` (analyze.ts:874), and **nExp is the LH alone**. So today a weak LH can fail the improvisation take: the RH and LH are coupled in the verdict. (Verify at B1 with a fixture: a clean RH line over a silent LH.)
- **The LH part verdict:** `lhPartVerdicts` (drills/lhParts.ts:129) splits the LH by onset groups into `bass` / `chord` parts (`lhGroupParts`, :47; `groupPart`, :19) and gives each part true when every note was played in its window (analyze.ts:1725).
- **A free LH** (no written LH, no hand rule; in practice only `lh: 'none'` stages, since every other stage sets a split and `freeLhTake` needs `split === undefined`, lhAccomp.ts:42): graded as accompaniment by `lhAccomp` (lhAccomp.ts:45–114): a line by the bass course's `walkRules` on strong beats, or voicings that fit the scale and hold a 3rd or 7th; thresholds `LH_ACCOMP` fit 0.8, cover 0.75, time ≤ 60 ms (:23, first guesses, SPEC-IMPROV-FOLD §14.4). Used at analyze.ts:1729–1730.
- **The two-hand share:** `twoHand` (analyze.ts:1732) = a RH line and a clean LH part; `drillDifficulty` adds 60 when `spec.hands === 'RL'` **or** `twoHand` (drills/events.ts:20). Since every LH stage is `RL`, the +60 is given even when the LH failed.

### 1.3 Does LH evidence reach Solo piano? Yes, through one path

- Solo piano is the area `solo` with sub-areas **`bass`** (from L0) and **`lhharmony`** (from L1) (subAreas.ts:137–138).
- Every `k-istage-N` step has `STEP_ALSO` = clean `bass` part → Bass, clean `chord` part → LH harmony (subAreas.ts:320–327). `alsoRecordsOf` (:348) and `alsoPasses` (alsoEvidence.ts:22–40) turn `partLog` entries into `also:<sub>:<stepId>:<tier>` pass records after `EVIDENCE_SESSIONS` (= 2, levelReq.ts:353) separate sessions, flagged `also: true` (one source, never a sub-area level alone; axisRank tier test).
- **Gap:** the also-record's tier is the item's tier (alsoEvidence.ts:36), i.e. the **RH stage's** content tier. Under an LH axis the credit must carry the LH rung's tier, or a root-and-5th LH under an L7 line would credit LH harmony at L7.
- The learner's level per sub-area is `subLevel(d, sub)` (progressView.ts:116–123). The pattern "an axis opens by its own sub-area" already exists (`axesFor` / `routesFor` with a `subLevel` callback, drills/variationAxes.ts:486–530; owner 2026-12-14).

## 2. The LH ladder

Two rung lists, each read from the learner's own sub-area level. Sources are the repo's verified research; anything else is marked **guess**.

### 2.1 Voicing rungs (sub-area: LH harmony, except W1–W2: Bass)

| Rung | LH level | What the LH plays (C example) | Source | Taught first (rule W, known.ts) |
|---|---|---|---|---|
| V0 root (L0 drone: held 5th) | 0 | C2 | Siskind PSJP Ch. B "bass notes" (SISKIND §A2) | `k-lh-1` |
| V1 root + 5th | 1 | C2+G2 | SISKIND §A2 (root + 5th, "his preferred") | `k-lh-1`, `k-lh-19` |
| V2 root + 7th | 2 | C3+B3 | SISKIND §A2 two-note bass shells; Harris [BC] root + 7th (BARRY-HARRIS-METHOD §A5) | `k-lh-4` |
| V3 **shells**: root + 3rd or 7th, voice-led (1-3-7 accepted) | 3 | D3+F3 → G2+F3 → C3+E3 | SISKIND §A2 "Bud Powell" shells, three-note Type A 1-3-7; Levine, *The Jazz Piano Book*: three-note voicings first [V-repo, stageLadder.ts:23] | `k-lh-3`, `k-lh-4`, `k-lh-5`; Harmony `k-sharm-72` |
| V4 **rootless A / B**, alternating on 4th motion | 4 (**guess**) | Dm7 A F3-A3-C4-E4 → G7 B F3-A3-B3-E4 | SISKIND §A2 / §A9 (A = 3rd at the bottom, B = 7th); Levine LJP ch. 7–8 (AUDIT-5-JAZZ-HARMONY-IMPROV row 10) | `voicings-18` (Harmony L3, SPEC-HARMONY-ORDER) |
| V5 **shells with the 3rd on top**: 1-7-10 (Type B bass shell); the 9th under the thumb and the 5th for the root accepted | 5 (**guess**) | Dm7 D2-C3-F3, G7 G2-F3-B3, Cmaj7 C2-B2-E3 | SISKIND §A2 three-note Type B 1-7-10 ("needs a big hand"; variants); Harris [BC] root + 10th | `k-lh-6`; Harmony `k-sharm-65` |
| W1 **bass in 2**: root on 1, 5th or approach on 3 | 6 (**guess**), Bass level | C2 (1) G1 (3) → F2 | SISKIND §A3 "Basslines" (PSJP Ch. 7); the existing `bassline` role | `k-lh-19` |
| W2 **walking bass in 4** | 7 (**guess**), Bass level | C2 D2 E2 E♭2 → F | SISKIND §A3 (PSJP Ch. 7 "bass in 4") | `accomp-2`, `accomp-8` (Bass) |
| M mixed: a different open rung each chorus | 8 (**guess**) | — | SISKIND §C1 #22 "Mixed LH" | all of the above |

- **The order is the owner's.** Siskind's own book order puts the Type B shell before rootless (C1 rows 5–6 before the rootless position) and Harmony teaches 1-7-10 at L1 (`k-sharm-65`) before rootless at L3. Under a soloing RH the owner's order (rootless before 1-7-10, walking last) is a coordination order, not a theory claim; the sources verify the shapes, not the order. Stated, not changed.
- **No new theory.** Every shape above exists as a written step (LH_TITLE, soloPianoDrills.ts:189–209). The quartal role is not a rung: it is the modal stage's form (§3.2).

### 2.2 Rhythm rungs (sub-area: LH harmony; none on W1–W2, which have their own rhythm)

| Rung | LH level | Hits | Source |
|---|---|---|---|
| R0 whole | 0–2 | one hit per chord | app choice [A/I], CALIBRATION §3.14 "unanchored" (**guess**) |
| R1 half | 3–4 | 1 and 3 | app choice (**guess**) |
| R2 Charleston | 5 | 1 and the "and" of 2 | Siskind PSJP Ch. 5–6 (SISKIND §A3 "Stride-style comping") |
| R3 Charleston + anticipation | 6–7 | + the "and" of 4 into a new chord | SISKIND §A3 (Red Garland anticipations, lead-ins) |
| R4 pool | 8 | `LH_POOL` per chorus (Charleston, Garland, reverse, anticipation) | SISKIND §A3 / §B3 S39–S41 |

This is today's `LH_RHYTHM_BY_LEVEL` row, unchanged in values, read by the **LH level** instead of the stage level. The levels per rung are guesses with a calibration plan (§7 item 17).

## 3. The decoupling

### 3.1 Which rung a take uses

`lhRungFor(stage, learner, profile)` (new, pure, one function):

1. **Level:** `Lv = subLevel(d, 'lhharmony')` for V and R rungs; `Lb = subLevel(d, 'bass')` for W rungs (progressView.ts:123; placement is already inside `subCore`).
2. **Highest rung at or below the level**, then **one rung above it** (the frontier, owner "challenge rises without rank") when that rung's teaching step is known by practice or take (`known.ts`: placed > practice > take). A rung whose teaching step is not known is never served (rule W, SPEC-LH-FOUNDATIONS).
3. **No LH level yet** (null): Q1, default the stage's play level read as the LH level, then step 2's known-cap; with nothing known, V0 / R0.
4. **Tempo cap (guess):** a rung is served at the take's tempo only if that tempo ≤ 1.15 × the learner's best clean bpm on the rung's teaching step in any key (`ItemState.cleanBpm`); otherwise the rung below. No teaching-step data (placed): no cap. The take's tempo stays the RH stage item's tempo ladder; the LH never changes it.
5. The take records `lh: { v, r, tier }`; the rung does **not** change the stage's item id (one RH item; no RH evidence split by LH).

### 3.2 The stage keeps priority where its form fixes the LH

In this order; the first that applies wins:

| Stage condition | LH served |
|---|---|
| a hand rule (`lh-line`, `hands-8ve/6th/10th`; `freeLeftHand`) | the rule's LH |
| `lh: 'none'` (1b, 2q, 3q) and ladder chart takes (stageGen.ts:536) | none (a free LH stays graded by `lhAccomp`) |
| a quick study's given bars (`checks: 'given'`) and the `bassline` quick studies 4q, 5q | the stage's written LH |
| a tune with a written LH (`tune.lh`, `tuneLhNotes`) | the tune's |
| a modal stage (`quartal`, 8b) | quartal voicings; the rhythm rung still by LH level |
| a ballad (`LH_RHYTHM_BY_GROUP`) | the voicing rung by LH level; the rhythm ≤ the ballad row |
| otherwise | `lhRungFor` |

The stage's `lh` field shrinks to these constraints (`none`, `bassline`, `quartal`, or absent); `lhRhythm` and the per-stage shell/root values go (§8, no two layers).

### 3.3 How the RH stage and the LH rung combine

- The RH stage decides the form, chart, key, rule cards, tempo, feel and choruses. The LH rung decides the LH's notes, chord sets and hits over that form. `leftHand` reads the rung, not `st.lh`.
- **3rd on top:** the chord set gains an optional `top` pitch class beside the existing `bottom` (drills/types.ts:795; typeInstruction.ts:125 checks `bottom`), in the shared chord-set grader. No per-module check.
- **Walking (W1, W2):** default (Q3) the learner's own line: the stage writes no LH notes, sets no split, and `lhAccomp` grades it as a line (`walkRules`). The brief shows a generated two-bar example (ruleExample.ts pattern). W1 may instead keep today's written `bassline` generator (stageGen.ts:325–336).
- **Split:** above the rung's top, as today (stageGen.ts:686). V5's low root and W2's line keep the RH register clear.

## 4. Grading and credit (one engine)

- **No new scorer.** The LH part verdict stays `lhPartVerdicts` (written rungs) or `lhAccomp` (free walking line); the part feeds `TakeMetrics.parts` → `partLog` → `alsoPasses` → `axisRankStageA` → `promote()`; `creditOf` is unchanged. Pass rules are frozen; no threshold changes.
- **Separate measures, separate verdicts (Q2).** The RH verdict (Improvisation credit) is computed from the RH only: stage measures, rule cards, RH time. The LH accuracy and LH time (`cvL`, onset windows; `lhAccomp.timeMs` for a line) form the LH part verdict only. Today's coupling (analyze.ts:874, nExp = the LH) is removed for stage takes. A take with the LH silent is a one-hand take: RH credit stands, no LH credit, no two-hand share.
- **The two-hand share:** `drillDifficulty`'s +60 applies only when `twoHand` (a clean LH part), never from `spec.hands === 'RL'` alone on a stage (drills/events.ts:20).
- **The credit tier is the LH rung's.** Each `partLog` entry carries the rung's tier; `alsoPasses` groups by that tier (alsoEvidence.ts:36 reads `it.tier` today). The rung tier = its LH level in §2.1–§2.2 (the lower of the voicing and rhythm rung levels when both apply).
- **Sessions, not days.** EVIDENCE_SESSIONS separate sessions (≥ `COLD_GAP_H` = 2 h apart, measureSession.ts:9), as every also-record. Also-records stay one source: an LH tier in LH harmony or Bass needs a second source (Solo piano's own steps) to count toward the level.
- **Mic input:** hands cannot be told apart; the LH part is "not measured", no LH credit, and the rung falls back to the stage default. MIDI only for LH credit (as `twoHandsOn` today).

## 5. The instrument seam

`LhCompProfile` (new interface beside `KnownProfile`, known.ts:56):

| Field | Piano | Purpose |
|---|---|---|
| `inst` | `'piano'` | |
| `compRole` | `'lh-under-rh'` | who comps under whom (guitar: `'whole-under-line'`) |
| `rungs` | §2.1–§2.2 tables | the instrument's voicing and rhythm rungs (data) |
| `levelOf(rungKind)` | `lhharmony` / `bass` sub-area | which sub-area level reads each rung |
| `teaches(rung)` | k-lh / Harmony step ids | the rule-W prerequisite for `known.ts` |
| `voice(rung, span, prev)` | `leftHand`'s voicings | notes of one hit (register, reach, voice leading) |
| `partOf(group)` | `lhGroupParts` | bass vs chord part |
| `split(input)` | MIDI → register split; mic → none | can the two roles be separated |

Shared code (`lhRungFor`, hit planning, credit) holds no piano literal. **Smoke test** (`lhCompSeam.test.ts`): a stub guitar profile (two rungs: root-5th dyads, 3-7 shells on strings; rhythm R0–R2) comps under a vocal/bass line drill: the rung is picked by the stub's level, hits follow the rhythm rung, the part verdict and also-record come out through the same functions. No guitar content is built (owner 2026-12-21: piano is the only content for now).

## 6. The display (mockup first; not built)

The mockup must show, Hebrew and English, 390 px and 1280 px:

1. **The brief:** one line naming the LH: rung + rhythm ("Left hand: rootless A/B · Charleston" / "יד שמאל: בלי שורש A/B · צ'רלסטון"), English names in their own `<bdi>`, no list inside one isolate.
2. **Why this LH:** one "Why?" line: "Set by your Solo piano level (LH harmony L4), not by this stage."
3. **The frontier take:** a small mark when the rung is one above the level ("new for your left hand").
4. **The two-bar example** for a free walking rung (W1–W2).
5. **After the take:** two result lines, RH and LH, each with measured vs target when not clean (never a bare "not yet", never a zero); the owner's two-hand credit line only when given (SPEC-IMPROV-FOLD §14.4).
6. **Legend:** the LH marks on the lead sheet (written hits, the anticipation tie, a missed hit) in one legend line.
7. **Fit:** the brief and the result fit one screen with the transcript; text fits its buttons.

Differences from SPEC-IMPROV-FOLD's approved mockup to be listed at mockup time.

## 7. Spec-check checklist (`.claude/skills/spec-check`)

**Step 0 (resolution gate):** n/a: no pass rule, threshold or sim target changes; the rung levels are new guesses calibrated in shadow (item 17).

1. **Evidence unit:** one stage take's LH part (bass or chord), clean = every written LH note in its window (`lhPartVerdicts`) or `LH_ACCOMP` met (free line). Per level: the rung table §2.
2. **Pass rule:** unchanged; also-records after EVIDENCE_SESSIONS (2) sessions ≥ 2 h apart.
3. **Memory vs skill:** given stages repeat a chart per key, so the LH could be rehearsed; but the also-record is one source and needs a second source at the tier, and unseen stages (`given: false`) give fresh charts. No new freshness rule.
4. **Tier and level:** the LH rung's tier (§4) through `creditOf` / `axisRankStageA` / `promote()`. No second scorer.
5. **Ready / round / level:** Solo piano's own, unchanged.
6. **Challenge rises:** the frontier rung (§3.1 step 2) once its teaching step is known, without waiting for the rank.
7. **Courses:** keys only (piano). Guitar, bass, voice, drums, ear: no LH-under-RH role; the seam (§5) is the path. Bass course: n/a (one line).
8. **Modules:** Drills › Improvisation stage takes, key session, by topic, daily workout blocks that serve stage takes, the improvisation level test (CONTENT-PREREQ: LH not graded there, default), rounds (a stage round take uses the LH rung; credit as above), tune Improvise role (§3.2). Licks, Encore, piece coach, My song, games: n/a (no stage take).
9. **Inputs:** MIDI full; mic: LH "not measured" (§4); none: n/a.
10. **Beginner day 1:** no LH level: the stage's level as LH level, capped by known; a beginner at L0 gets V0/R0, as today.
11. **Returner:** levels and known steps persist; the rung is recomputed per take; forgetting is Solo piano's own decay.
12. **Strong player placed high:** placement sets `subLevel`; known by placement opens the rungs; a strong LH gets rootless under an L3 RH stage.
13. **Teacher view:** shows the LH rung on the take row (TV §4.2 take record field); no new screen.
14. **Never lose progress:** the rung is derived, not stored; the take record carries it.
15. **Gaming:** see §7.1.
16. **Wrongly held back:** small hands on V5: the 9th-under-the-thumb and 5th-for-root variants accepted (Siskind); a mic learner is not graded on the LH, never held; a weak LH no longer fails the RH take (Q2).
17. **Constants:** the rung levels V4–V5, W1–W2, M, R0–R1, the 1.15 tempo cap: **guesses**. Calibration: shadow log of LH part clean rate per rung × LH level for 4 weeks on the two calibration accounts and the sim (`measureSim`, `areaTierSweep`); move a rung only by owner decision.
18. **Screenshots:** with the mockup and at build (Hebrew + English, 390 / 1280).
19. **One screen:** §6 item 7.
19a. **Long data:** the longest rung name ("Shells with the 3rd on top · Charleston + anticipation") in both languages.
20. **No two layers:** §8 deletions with grep proof.
21. **Amendments:** §8.
22. **Owner principles checked:** voice-leading-default (rootless A/B alternate, shells voice-led, no doubled pitch class), hand-split-axis (not applied to the stage LH; noted), heart-of-the-app (no hold-back either way), unified-engines and engines-instrument-seam (§4–§5), only-verified-theory (§2 sources), never-bare-not-yet and no-discouraging-zeros (§6), sessions-not-days (§4), pass-rule-freeze (§4).

### 7.1 Adversarial

- **Memoriser:** rehearses one given chart's LH per key. Gets also-records, one source only; the Solo level needs Solo's own steps. Net: no faster than fresh material. Sim: B2 adds memoriser and fresh learners to `achievementSweep` with the real `alsoPasses`.
- **Lucky-sloppy (p = 0.3 / 0.5 / 0.7):** chord sets accept any octave of the required pitch classes, extras limited to chord tones; a cluster fails. Two clean sessions plus a second source: p = 0.3 should pass ≤ 0.4, p = 0.5 ≥ 0.75. Run in B2 with the real functions.
- **Farming LH tier with a high RH stage:** blocked; the credit tier is the rung's, not the stage's.
- **Dodging the LH to pass the RH:** allowed by design (Q2): a one-hand take earns RH credit only, no two-hand share.
- **Tiny sessions:** the 2-hour cold gap and the session count apply as everywhere.
- **Fresh-context red team (skill step 3):** not run in this pass (hard stop); run before B1.

## 8. Amendments and build stages

**Amendments (applied when this spec is approved):**
- **SPEC-IMPROV-FOLD (→ v1.5):** §14.3: a free LH also on walking rungs; §14.4: the also-credit tier is the LH rung's, the +60 share only on `twoHand`, the RH verdict excludes the LH (Q2); the stage table's `lh` / `lhRhythm` columns replaced by §3.2's constraints.
- **SPEC-SOLO-PIANO (→ v0.7):** §10.2 item 3: a `partLog` entry may carry its own tier; `alsoPasses` reads it.
- **SPEC-PROGRESS-MODEL:** none. The rung is a take parameter inside an already offered item, not an offered item; `canOffer` and the §15 selector registry are unchanged.

**Deleted (grep proof at build):** `StageLhRhythm` on stages and every per-stage `lhRhythm:` value; `LH_RHYTHM_BY_LEVEL` keyed by stage level (re-keyed by LH level); the per-stage `lh: 'root' | 'root5' | 'root7' | 'shell' | 'rootless'` values; `LH_ROLE_RANK`'s monotone test (replaced by a rung-monotone test); the tune role's forced `lh: 'root'` (stageGen.ts:565).

**Build stages:**
- **B1 engine (≈ 4 agent-hours):** `lhRung.ts` (`lhRungFor`, rung tables, `LhCompProfile`, `PIANO_LH`), the spec field, `leftHand` reading the rung, the chord-set `top`, the stage constraints; tests: rung pick per level, frontier by known, priority table, voice leading, `top` grading.
- **B2 grading and credit (≈ 3):** the RH/LH verdict split (after Q2), the `partLog` tier, the +60 rule; tests plus the engine sweep set (practiceNoStall, keySession2.sim, ownTempoSweep, notYetAndZeroSweep, achievementSweep, areaTierSweep, progressSweep, measureSim) and the §7.1 sims.
- **B3 seam (≈ 1):** the guitar stub smoke test.
- **B4 display (≈ 3, after the mockup is approved):** brief line, Why line, result lines, legend, screenshots.

## 9. Open questions for the owner (each with a default)

| # | Question | Default |
|---|---|---|
| Q1 | A learner with no Solo piano level yet: which LH? | The stage's level read as the LH level, capped by what he has learned; nothing learned: root only. |
| Q2 | Today a weak LH can fail the improvisation take (the LH notes are the take's accuracy). Decouple? | Yes: RH verdict from the RH only; the LH is its own Solo piano result; a silent LH = a one-hand take (RH credit, no two-hand bonus). |
| Q3 | Walking bass under the solo: his own line graded by the bass rules, or a written line? | His own line (no reading while improvising), with a two-bar example. |
| Q4 | Rung levels: rootless at LH L4, 3rd on top L5, bass in 2 L6, walking L7, mixed L8. | Accept as guesses; calibrate in shadow for 4 weeks. |
| Q5 | Let him pick an easier LH rung himself? | No picker; the brief names the rung and the Why line explains it. |
