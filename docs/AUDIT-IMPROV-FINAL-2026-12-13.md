# Audit: what is missing before the piano improvisation engine is final (2026-12-13)

Read-only audit, `redesign-v2` @ 41c32efc2 (0.204.0). Question from the owner: finish piano improvisation before the daily workout and level test v2 are rebuilt, because improvisation feeds both.
Sources read: `src/engine/{rotation,rotationSheet,improvRules,ruleCards,harrisTrack,improv/*,drills/keyIndex,drills/events,promotion,axes,dailyAllocation}.ts`, `src/ui/{ImprovStudio,ScaleRotation,HarrisWay}.tsx`, SPEC-RBI-ROTATION, SPEC-PRACTICE-BY-SUBAREA §3.6/§5, SPEC-SKILLS-FIX §3, RESEARCH-JAZZ-STANDARD-LEVELS, AUDIT-JAZZ-REPERTOIRE-2026-12-13, and the memory files named in the brief. Tags: [V] verified in code, [S] stated by a spec or memory only.

## Verdict
The ladder, the scale rotation and the stage grader are built and live. Four things stop it counting as final: (1) the area has **no round and no studio evidence** (SPEC-SKILLS-FIX stage 3 is unbuilt), (2) the **tier 4–5 subs do not exist** although L7–L8 stages already run at tier 4–5, (3) the **stages are absent from By key** (flag off, closer never built), and (4) **standards get no subs** and there is no blues/modal classifier, which the jazz repertoire build needs first. A fifth, structural point: three improvisation layers coexist (see 2.6), against "no two layers".

## 1. What is built and live, by level

**One engine.** `k-istage` (58 stages, `improv/stageLadder.ts` STAGES: 51 `lines` L0–L8, 7 `vocabulary` v2–v8; append only). Generator `improv/stageGen.ts genImprovStage`; measures `improv/stageMeasure.ts`; evidence tag `drills/events.ts:62` (`improv/play` for lines, `improv/vocab` for "use it", weight 0.4). Reachable from By topic rows and the level test; **not from By key** (2.1).

**Devices and rules per level** (cards are ruleCards.ts ids; the table is `stageLadder.ts`, form kinds in 1.1):

| L | Lines stages [V] | Cards / rules | LH | RBI tier (`rotTierOf` = L-3) |
|---|---|---|---|---|
| 0 | 0a drone play-2/rest-2, 0b answer a call, 0c I–V, 0u unseen I/V | inside, target-ct | fifth, root | 0 (no rotation) |
| 1 | 1a mode vamp (rotating), 1b quick study, 1c call-response x4, 1d I–V x2, 1u | inside, rest-bar | root, root5 | 0 |
| 2 | 2a basic blues, 2b I–IV–V, 2c 2-bar motif, 2q, 2u | call-response, repeat-vary, target-ct | root, root7 | 0 |
| 3 | 3a blues x2, 3b I–vi–ii–V, 3c dorian/Lydian vamp, 3d first ii–V–I, 3q, 3u | three-on-one, guide-target, start-two | root7, shell | 0 |
| 4 | 4a jazz blues, 4b minor i–iv–V, 4c ii–V–I x8, 4d three feels, 4q both hands, 4u | approach, guide-target | shell, bassline | 1 (one scale per chorus, T1 subs) |
| 5 | 5a minor ii–V–i + enclosures, 5b rhythm A, 5c Latin, 5d waltz, 5q dyads, 5u | enc-ab/enc-ba, use-lick | shell, root5 | 2 (subs sus, iii for I, minor iv, passing dim) |
| 6 | 6a standard's changes, 6b bebop blues, 6c trading fours, 6d 1-bar motif, 6e comp+solo, 6u | harris, enc-step/bebop, lick-every-4, end-guide | shell, charleston | 3 (every 4 bars; tritone sub, backdoor, temporary ii–V) |
| 7 | 7a full rhythm changes, 7b key changes, 7c minor standard, 7d Harris in context, 7e superimposition, 7f rootless, 7u | pivot, flat9, enc-delayed, triad-pair/pent-super | shell, rootless | 4 (**no T4 subs, see 2.2**) |
| 8 | 8a bebop at tempo, 8b modal/sus, 8c ballad double time, 8d 5/4, 8e Bird blues, 8u | enc-bebop, wide, motif-dev, double-bar, tritone-sub | shell, quartal | 5 (**no T5 subs**) |
| Vocab | v2…v8 "use it": today's lick, lick every 4 bars, new key, varied, three a chorus | todays-lick … lick-three | | |

**1.1 Form kinds:** chart, rotate, std (15 standards' changes only), calls, motif, quick (given + free bars), unseen (generated charts from a degree pool), trade. Keys: stage forms transpose; minor twins by `stageRunsIn`.

**Scales and rotation** [V] `rotation.ts`: menus per function (`MENUS` :220), `assignScales` :369, `rotationBars` :363 (T1–2 per chorus, T3 every 4, T4 every 2, T5 per chord), `pickScale` by need with stats (`ModeStats` mode x function). Colour notes, avoid notes, `classifyNotes` :595, `rotationMetrics` :645. Harris stages (card `harris`) take no modes (`stageGen.ts:372` area, tier 0). Owner answers on altered from T2 and half-whole over V→minor from T4 are in the menus.

**Grading** [V] `stageMeasure.ts`: strong-beat chord tones, target hits, in-scale (against the rotating scale), continuity (minPerBar, longest gap), time feel (tempo ratio, steadiness, swing), chorus variety, continuation gap, answer-the-call, motif recurrence, ends on chord tone; diagnostic "why" line (never a bare not-yet). Constants marked "guess" (60 %, 70 %, 1 beat) are not calibrated: B5h calibration on recorded takes is not done [S SPEC-PRACTICE-BY-SUBAREA §10 row B5h].

**Other studio modes (live, outside k-istage):** Scale rotation track A (`ScaleRotation.tsx`, `rotationSheet.ts`, **tiers capped at T3** by `RBI_SUBS_T45 = false`, `rotationSheet.ts:61-63`), Harris way track B (`harrisTrack.ts` H-1…H-5 built; H7 family movement out by owner), rule challenges (`improvRules.ts` 51 rules, `CHALLENGES`, `IMPROV_LEVELS` charts.ts:387), phrasing/vary/trade (`ImprovStudio.tsx`), licks door (SPEC-LICKS-IN-IMPROV).

**Evidence to the area measure:**
- Stage takes: `events.ts:62` tags `improv/play` / `improv/vocab`; item passes by step id feed readiness for Improvisation · lines/vocab (`tests/improvStages.test.ts` ~330 pins ready marks per key). Level test places by the lines steps one level lower (`levelTest.ts:222-247`, `'k-istage'` counts).
- Studio takes: `improvTake()` (`rotationSheet.ts:295`) writes a rating event (skill improv, sub improv/play or answer), XP, league, and `improvBest[level]`. **These do not write area evidence** (2.3).

## 2. Behind a flag, half-built, or missing (with file:line)

**2.1 `STAGE_KEY_RUNGS = { on: false }`** `drills/keyIndex.ts:635`, used `:653`. Reason in the comment (`:626-632`): turning it on adds Improvisation · lines to the key round and at L1/L3 a 30-min session no longer visits all ten sub-areas in 4–6 sessions (`keySessionSubArea` test). The frontier-only offer (`:846`) and the test at `tests/improvStages.test.ts:343` exist. The spec's real design, the **closer** (SPEC-PRACTICE-BY-SUBAREA §3.6: last 3–5 min of a >= 20-min session, no lines slot in the same session, unseen stage every 3rd closer, lick bridge) is **not built**: no `closer` in `src/`. The flag is a stand-in for it.

**2.2 Tier 4–5 subs do not exist.** `rotation.ts:540` loops `[3, 2, 1]` only. Missing: related ii of the sub, tritone turnaround, ♭VI7, minor-key subs (A♭m7 D♭7, A♭7–G7), Coltrane cycle (SPEC-RBI §2 table; RESEARCH §3). Worse, `rotation.ts:470` `gap = tier >= 4 ? 1 : 4` already runs for stages: `rotTierOf` (`stageGen.ts:335`) gives tier 4 at L7 and 5 at L8, so the T3 subs are inserted **at 1-bar spacing** on given non-std L7/L8 stages (7e, 7f, 8d). Research probe: giant 22 subs, rhythm-full 27 at T4 (RESEARCH §3). The studio hides T4–T5 for this reason (`RBI_SUBS_T45`, pinned by `tests/rbiTiers.test.ts:19`, `improvPhase5.test.ts:202`) but the stage generator does not.

**2.3 Improvisation has no round and no studio evidence.** `promotion.ts:62` `'*:improv': 'M3 (unseen-blocks round, improvLog)'` in `ROUND_PENDING`; `roundKindOf` returns `unseen-blocks` (:51) but nothing serves it. SPEC-SKILLS-FIX §3 (approved 2026-12-11, stage 3) is unbuilt: no `improvEvidence.ts`, no `improvLog`, no `onBlockTake`, no studio `check` mode, no `improvSplit` for the plan segment. Memory skills-holes-plan stage 3: "studio takes write evidence, and the area gets its own round".

**2.4 Standards get no subs.** `stageGen.ts:370` `st.form.kind !== 'std'`: every std stage (5b, 5c, 5d, 6a, 6b, 7a–7d, 8a, 8b, 8c, 8e, v6–v8) runs with no subs. Owner Q6 (12-13) said yes from L5.

**2.5 No blues/modal classifier.** `harmonyOf` (`rotation.ts:185-212`) tags a blues I7 and IV7 `V-free`, which opens Lydian dominant by menu (`MENUS['V-free']` :244). The generator papers over it by a name regex, `stageGen.ts:373` (`/blues/i` plus 4 stage codes) that adds the blues pitch classes. A user lead sheet, or any std not named "blues", gets the wrong menu. `keyAreas` returns no centre for blues/modal charts.

**2.6 Three layers beside each other** (CLAUDE.md "leave no old layer beside a new one"):
- legacy challenge/level layer: `IMPROV_LEVELS` + `improvBest` still drive `sessionNeed.closeness` (`sessionNeed.ts:39-47`, `App.tsx:2913, 3823`) and the workout's `improvLevelToday` (`App.tsx:6087`), while the area level comes from k-istage;
- legacy drill families `k-solo`, `k-impro`, `k-ctx`, `k-bebop`, `k-vocab`, `k-harrisline` (axes.ts:41) live beside k-istage; SPEC says passes of `k-solo`/`k-impro` "map once onto the matching stage (B5 migration)". The `from:` field in STAGES is data only; **no migration code exists** [V grep];
- studio modes (rules/phrasing/trade/scales) rate a skill but do not feed the area.

**2.7 Not built from the jazz plan** (RESEARCH §4): 32-bar AABA whole-form stage at L5 with a form-memory check; ballad in tempo at L6 (only 8c double time exists); Coltrane stage at L8; distant modulation at L8; `form` check (no lost bars across a section boundary). Stage count today has no giant/coltrane form (`grep` of stageLadder).

**2.8 Smaller:**
- Calibration of the "guess" constants (B5h calibration half) not done.
- `ScaleRotation` T1–T3 only; the stage generator is the only path to T4–T5 content.
- "Use it" vocabulary stages stay in By topic (need the learner's lick pool); By key never offers them.
- Vocabulary stages use blues-f and rhythm-a only (AUDIT-JAZZ).
- Hebrew/English screenshots for any new stage UI: none owed yet; owed with each build item below.

## 3. Approved owner decisions not yet implemented

| Decision | Memory file | State |
|---|---|---|
| Studio takes write evidence; improv round (unseen-blocks from L2 with a block route); 3 keys per level held out | skills-holes-plan-2026-12-11 (stage 3) | not built (2.3) |
| Subs in the solo from Improvisation L5, melody check kept for the head only | jazz-standards-levels (Q6) | not built for std forms (2.4) |
| Fix the blues/modal classifier, tier 4–5 subs, sub density cap first | jazz-standards-levels (Q3) | not built (2.2, 2.5) |
| Four new rungs and the Perform composite (intro/outro measurable) | jazz-standards-levels (Q5) | not built (2.7, section 4) |
| Stride and trading fours at high levels (or Beyond Level 8) | jazz-standards-levels | trading fours 6c exists; stride is not an improv stage; Beyond L8 not defined |
| Lead rotation: a different exercise leads each session, except tempo build and hierarchy gate | lead-rotation-rule | queued with B3b; not in k-istage frontier pick (`keyIndex.ts:846` picks the first open stage) |
| One shared achievement record: tempo and stage from By key must carry to By topic | spiral-one-engine-two-axes | stages use one item id per step (good); no sweep test for k-istage across axes |
| Rotation T4/T5 and the rotation share in the workout (70/30, AI tilt) | rbi-rotation, SPEC-RBI §7 | share/tilt live (`dailyAllocation` TiltArea); T4/T5 gated |
| Per-session studio cadence (every 3rd session, `improvSplit`) | skills-holes-plan (Q4) | not built (2.3) |
| Guitar, bass, voice improvisation rise from drills for now | skills-holes-plan Q4 | out of scope (piano only) |
| Harris answers: 3→♭9 on, Fm6/Bm6 rare, three device licks, family chain both orders, minor-6 family | harris-answers-2026-11-23 | built in harrisTrack/harrisLines; no work |
| Harris chromatic rule only for approach lick 1 | owner-answers-2026-12-09 | built (test `lickNoRepeat`) |
| Secondary dominants on every degree, tritone/backdoor on every degree, tensions by target | canon-piano-decisions | in Harmony; in RBI only through `harmonyOf` menus; the minor ii–V of the tritone sub chart is missing (also AUDIT-JAZZ) |

## 4. Jazz repertoire: what it needs from the engine (gaps)

| Need | Today | Gap |
|---|---|---|
| Per-level gating of the solo | stage = the learner's Improvisation level, std form (`form.kind: 'std'`) | the **matching-form stage by tune class** (RESEARCH §1.3 table) has no function; `stageForClass(class, level)` is missing. Opening level of a standard from the hardest device (RESEARCH §2) not computed |
| Subs from Improvisation L5 on standards | skipped on std | 2.4; needs a std-solo flag so the head keeps the melody check |
| Subs list T4–T5 + density cap | T1–T3 only | 2.2; the cap is "no sub where a bar already has 2 chords" plus an absolute per-chorus ceiling |
| Blues / modal classifier | name regex | 2.5; rule: 12-bar I7 IV7 V7 pattern = blues; one chord >= 4 bars = modal; else functional; anything else "modal vamp" rules + an "unchecked chart" tag |
| Chord-symbol-only lead sheets (My song) | `parseChart` + `keyAreas` work on 44 charts | parser must reject, not guess (dialects `-7`, `mi7`, `ø`, `alt`; slash/pedal; repeats/endings); user confirms form, feel, tempo; form/repeat parser missing |
| Measurable 4-bar intro / outro | none (no `intro`, `outro` bars in any stage; the only tag/ending code is bass/drums) | new `frame` check: pick a random 4-bar harmonic phrase resolving to I (alternatives: last 4 bars, I–vi–ii–V vamp, 3x tag of final ii–V); learner's own melody + voicings; measure = chord tones on strong beats, in-scale (rotating scale), ends on I chord tone, stays inside the bars, keeps time. Reuses `measureStage` (windows [[a,b]] already supported by `StageGoal.windows`), so it is a **new form kind `frame` plus a `kind` in the Perform composite**, not a new grader |
| Perform composite (intro, head, solo, comping chorus, head out, ending) | none | credits each part to its own area (Repertoire item); needs per-part pass records written to Improvisation, Comping, Time; owner Q5 yes |
| Keys per part | stage forms transpose; std stages run in all 12 keys; key count required per level (1/1/1/1/1/2/3/4/12) not tracked per tune | the K(L) readiness is per exercise; a per-tune "keys learned of required" view needs the registry (C9, planned) |
| Tune class forms for the four new rungs | none | 2.7 |
| Form check (no lost bars) | none | needed for AABA at L5 |

Melody parts stay out of scope here: only ~21 US-PD tunes plus user uploads carry a melody (memory jazz-standards-levels, late 12-13); every other standard is chords-only, which is exactly what the solo and intro/outro parts need.

## 5. "Improvisation inside By key"

1. **Entry.** One slot in the key round for sub-area `lines` (`SPEC-PRACTICE-BY-SUBAREA` §3.3: key-based, candidate per key) and, in sessions of >= 20 min, the **closer** (§3.6): the lowest given-changes stage of the learner's Lines level not passed in K (minor K: the stage's minor twin), unseen stage every 3rd closer (key-free credit), the licks stage when the session had a vocabulary slot. `STAGE_KEY_RUNGS` turns on **only after** the closer exists and `keySessionSubArea` passes with lines inside the round budget; remove the flag, do not leave it as a permanent toggle.
2. **Rotation per spiral-one-engine-two-axes.** By key: key fixed, the stage rotates (the frontier stage, a different given stage on return). By topic: stage fixed, keys rotate (K_I(L), held-out keys excluded). Same visit logic and tempo rule; the achievement record is the stage's item id + key, shared (sweep test: play 4c in key A in By key, open it in By topic, start tempo and stage carry). Symmetric-scale exception does not apply (stages are key-based).
3. **Lead rotation.** The frontier pick (`keyIndex.ts:846`) currently chooses the first open stage not at target: add "prefer the stage that did not lead last session" with the two exceptions (tempo build mid-climb; hierarchy gate: the next stage needs this one's pass). Also the closer must not lead; it is always last.
4. **Shared session frame.** Entry/exit through SPEC-SESSION-FRAME: a stage take is a take-based session, so its ENTRY is the brief page (k-impro phrasing page already opens, `e77729fe1`) and EXIT is the unified debrief (one line "X wrong, again" then count-in; never a bare not-yet). Studio modes (rotation, Harris, trade) must reach the same frame, not their own `onTake` toast, or Section 2.6 stays.
5. **Round.** The improv round (`unseen-blocks`) is served in any module including the closer: the first takes of an unseen stage in a held-out key count (SPEC-SKILLS-FIX rule: only announced rounds count).

## 6. Interface the daily workout and level test v2 need from improvisation

A single pure module, `improv/plan.ts` (does not exist), so neither consumer reads stage tables directly:

- `improvLevel(learner) -> { level, window, ready, roundPending }` from the same sub-area gate the key session uses (`pianoRungGate` / `subWindow`), not `improvBest`.
- `nextStage(learner, key, sessionHistory) -> { stageIndex, key, kind: 'given' | 'unseen' | 'frame', why }`: the frontier with lead rotation and the every-3rd-unseen rule.
- `rbiPlan(learner, key, stage) -> { tier, weakScales: ModeStats-derived list, subsOn }`: the weak scales first (SPEC-RBI §7), 15 % maintenance.
- `improvBlock(minutes, key, learner) -> Block[]`: the studio vs improv-family-cells split (`improvSplit`, SPEC-SKILLS-FIX §3.2), the key of the day, today's lick card.
- `recordStageTake(take) -> Evidence`: one writer for stage takes, studio takes (`improvTake`), frame takes and Perform parts, writing the item pass, `improvLog`, and the round try. The daily workout calls this and never `improvTake` directly.
- For the level test: `placeByLines(measured) -> stageIndex` (exists as the rung table in `levelTest.ts:222-247`; it must read STAGES, not hand-written counts) plus a one-take **measured improv probe** at the placed stage (`placeProbe`), because today the test places by lines steps and never listens to an improvisation. Voice has "one-take scat"; piano needs the same rule.
- Exit data both consumers show: area ring minutes, a waiting-round dot (SPEC-SKILLS-FIX visual), the debrief row, weak-scale line. No zeros after real practice.

## 7. Proposed build order

Sizes: S <= 4 h, M 5–15 h, L > 15 h. One engine owner at a time (process 12-07).

| # | Item | Size | Depends on |
|---|---|---|---|
| 1 | **Sub density cap + T4/T5 subs** in `insertSubs` (related ii, tritone turnaround, ♭VI7, minor-key subs, Coltrane at T5; `gap` rule replaced by cap tied to harmonic rhythm); unit tests over the 44 charts; fix the tier>=4 `gap=1` bug now | M | none |
| 2 | **Blues/modal classifier** (`classifyForm(chords) -> blues | modal | functional | unknown`), used by `harmonyOf` menus and `stageGen` (drop the name regex at :373); minor-blues and modal fixtures | S–M | none (parallel with 1) |
| 3 | **Subs on std solo choruses from L5** (`stageGen.ts:370`; head keeps melody check) | S | 1, 2 |
| 4 | **Open RBI T4/T5** (`RBI_SUBS_T45` true, tiers 1–5 in the studio, tests updated) | S | 1 |
| 5 | **Improvisation evidence + round** (SPEC-SKILLS-FIX §3: `improvEvidence.ts`, `improvLog`, `onBlockTake`, `check` mode, `'*:improv'` out of `ROUND_PENDING`, `improvSplit`); then retire `improvBest` / `IMPROV_LEVELS` as the area source and the k-solo/k-impro migration to stages | L | none; best before 6 |
| 6 | **By key closer + frontier lead rotation**; delete `STAGE_KEY_RUNGS`; sweep test (axis carry-over); `keySessionSubArea` capacity test | M | 5 |
| 7 | **`improv/plan.ts`** interface (section 6) and level-test improv probe | M | 5, 6 |
| 8 | **New stages (append-only):** AABA whole form + `form` check (L5), ballad in tempo (L6), Coltrane (L8), distant modulation (L8); screenshots he + en | M | 1–3 |
| 9 | **Frame form kind (intro/outro, 4 bars)** and its check; shuffled phrase source from the tune's own changes | M | 8 (uses form engine), 7 |
| 10 | **Calibration of "guess" constants** on the owner's two calibration accounts; owner decision before any pass-rule effect (frozen rules: these are stage measures, never pass constants) | M | 5 |
| 11 | **Tune class selector** `stageForClass(class, level)` + per-tune keys-learned view (waits for registry C9) | M | 2, 8 |
| 12 | **Perform composite** (Repertoire item crediting each part to its area) | L | 9, 11 |
| 13 | **Lead sheet intake rules** (parser rejects, confirm form/feel/tempo, "unchecked chart" tag, repeats parser) | M | 2 |

Items 1–7 are the "improvisation final" scope. 8–13 are the jazz repertoire build's engine prerequisites and should start only after 7.

## 8. Questions only the owner can answer (max 5)

1. **When is "final"?** After items 1–7 (engine, evidence, By key, interface) with 8–13 as the jazz repertoire build, or must the new stages (item 8) land first? *Default: 1–7, then the jazz build starts with 8.*
2. **Retire the old studio layer?** Once stages carry the area, remove `improvBest` and the challenge levels (`IMPROV_LEVELS`) as an area/need source, keeping the rule cards and the studio modes for free practice. *Default: yes; modes stay, level scores go.*
3. **Level test improv probe.** The piano test places by lines steps and never hears an improvisation. Add one measured take at the placed stage (as voice does with scat). *Default: yes, one take, only when a MIDI input is present; otherwise placed by steps as today.*
4. **Subs ceiling on standards.** Allow T4–T5 subs on the PD tunes' head choruses (melody check applies) or only in solo choruses? *Default: solo choruses only until the melody check can read a tune's melody.*
5. **Intro/outro default.** Which default 4-bar frame first: a random harmonic phrase resolving to I (your idea), or the last 4 bars? *Default: random phrase resolving to I; last-4-bars, vamp and tag offered as alternatives.*

## Risk
- Item 5 is the largest change to promotion for Improvisation; it touches pass rules only through the already-approved round (frozen pass rules stay frozen).
- Item 1 changes generated charts for L6–L8 stages: item ids are step ids, so passes stay, but the pinned goldens (`rotation*.test.ts`, `improvStages.test.ts`) will move; run those files in UTC and local time.
- Turning on By key lines without the closer (flag only) would starve other sub-areas at L1/L3 (comment at `keyIndex.ts:626`).
