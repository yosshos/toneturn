# Review: SPEC-SKILL-MAP v4, round 3 (independent, 2026-11-29)

**Verdict: NOT CLEAN.** I found 8 substantive issues. Most fixes are short, but three of them change what the spec claims about the real catalogue and the real workout: the band condition (S1), the H-block feeder table (S2) and the slot and feeder arithmetic (S3).

v4 resolves most of round 2. I checked these against the code and they hold:
- the Technique per-rung pass at `rungTargetNps`;
- the `b-chord` / `g-harm-1` rule (they are the only content-axis rungs with nps steps, see below);
- the 2nd-best sub-area in both stages, with every Technique family in a sub-area (A.1);
- the `click` tag kept in `passLog`;
- the basis enum;
- M5 for an unranked axis;
- the A.1b row-by-row remap;
- the level-test headers, which my script reproduces exactly;
- round 2's 13 minor notes.

**Method.**
- **Documents.** I read the spec, the round-1 and round-2 reviews (used only to check their items), SPEC-HOLISTIC-2 v19 (§1.2, §1.3, §1.7a, §1.10, §1.15, §1.16) and RESEARCH-TOP-TIERS v13 (§1.2, §1.3, §4, §6.3).
- **Code.** I read the cited code at f3c61db7.
- **Scripts.** I ran throw-away vitest scripts from the scratchpad, over the real catalogue and the real workout shaper. Nothing in the repo changed except this file. The scripts did six things:
  - `suggestWorkout` for 10–30 minutes × reviews due × tier;
  - keyable and style tags for every family that holds Comping, Solo, Time or Improvisation;
  - `drill.band` and chart presence per level for every Comping and Time family;
  - every `topRungs` rung with more than one tier outside Technique;
  - level-test strand composition under the v4 map + `LEVEL_HOME`;
  - the probe binomial.

**Spec version.** I reviewed v4 as it stood at the start of this round (903 lines). It did not change during the review. The coordinator says v5 will add an owner clarification: each family has one primary content axis, plus secondary measures (Time, Touch, By ear, Sight-reading). That clarification fits S1 and S3 here: band takes and thinned takes as Time evidence, and slot items feeding By ear or Sight-reading. It does not resolve any S issue by itself. v5 should say how a secondary measure counts toward rank, so that no take is counted twice.

---

## Round 2: is each item resolved?

| Item | State in v4 |
|---|---|
| S1 Technique rungs | **Resolved.** Only `g-harm-1` [2,3,4] and `b-chord-4…7, -11…-13` carry multi-tier spans outside Technique (script), and §4.3 handles exactly these. Minor: the `bpmOf` helper does not exist (minor 1). SM-TECH-3's wording contradicts §4.3 (minor 2) |
| S2 H block and band | **Partly (S1, S2).** Content-tier picks are right. The feeder table contradicts the spec's own rule and RESEARCH-TOP-TIERS §1.3. The band-source table does not match the catalogue |
| S3 slot | **Partly (S3).** The share table is not what `shapeCore` produces. The yield rule contradicts SM-FLOW-2. The voice feeder sits in a 2-minute warm-up that does not exist below 20 minutes |
| S4 thinned takes | **Resolved in rule.** A new consequence: Stage A passes are recomputed from a 60-entry log that the thinned entries flush (S7) |
| S5 `contentTierOf` | **Mostly.** The CI gate is real but only syntactic (S8). Several comping anchors and the `voicings-17` values are wrong against the code (S5) |
| S6 Ear | **Partly (S4).** The T-number is gone, but a leftover row in §8.3 still shows one. The share-on-a-radar can draw a full point and is not a level |
| S7 zeros at the epoch | **Mostly.** Remaining traps: "Measuring steady time: 0 takes so far" at launch (minor 3), the band-gated "Started" (S1), and a radar drop when Stage B data replaces the provisional point (S6) |
| S8 Appendix A | **Mostly.** A.1b covers every v19 §1.10 row. Open: the §1.15 fresh-start epoch versus M5, the unamended "memorised material" paragraph, and probe power (S6) |
| Level-test headers, `TakeLogEntry` | Headers **resolved** (my counts: piano `comp` 7/15 = 47 %, guitar `rhythm` 64 % Comping, `fills-bass` 100 % Improvisation, piano classical and pop style strands Repertoire only). `TakeLogEntry` **partly** (S1(d): `band` must be what was heard; drums-only takes have no value) |
| Minor 1–13 | Resolved (citations at :115–117, :85, :183, :433, :453 confirmed; `drumStyleBlock.ts` under `engine/drills/`; scat modes at voiceGrade.ts:607–665) |

---

## Substantive issues

### S1. The band condition: its sources do not match the catalogue, and the per-axis rule creates permanent caps

**What the spec says.**
- The band step is per axis: "on an axis with a band source (§6.1), rank = the highest tier t … when t ≥ 2, has ≥ 1 passing take with `band` on an exercise at a tier ≥ t" (spec:423, A.4 spec:820).
- §6.1 says piano and guitar Comping band "exists where the H1 feeder exists", and bass needs content work C4 (spec:548–556).

**What the catalogue has** (`generate()` over every level; columns are band / chart / items):
- **Bass Time & groove already has the band on most levels.** Examples: `b-pocket-2…8`, all of `b-feel`, `b-swing`, `b-styles`, `b-latin`, `b-odd`, `b-prog` and `b-poly`, and `b-time-1`, `-8`, `-10`. The source is the bass.ts:308 rule "drums + a chart → band". C4 is therefore mostly done already. Only the keyless time cells lack it.
- **Piano jazz Comping has no band anywhere.** `k-comp-1/2/6/7`, `voicings-11`, `-17` and `k-reharm-5` all have charts and 0 band. Only the styled `k-montuno-11/-16/-18` and `k-souljazz-7` carry it. The "band variant" is a mechanism still to be built in phase 5; it does not exist yet.
- **Guitar Comping has no chart above T2 outside the styled families.** `g-rhythm-1…11` have 0 charts. `g-jblues-1…4` have charts but are T1–T2. So for any guitarist not in Brazil, Afro-Cuban or soul focus, no Comping exercise at T3+ can ever carry the band. **Comping is capped at T2 for good.**
- **Time at T4+ (piano and guitar)** must come from time families, because time cells cap at T3 (spec:496).
  - Piano: `k-rhythm` has no chart, so only `k-odd` band variants (to be built) can ever satisfy it.
  - Guitar: `g-meter` and `g-riff` have no chart. Only `g-prog-3` (prog-styled) has the band.
  - So guitar Time is capped at T3 for non-prog players. Piano Time is capped at T3 until `k-odd` variants ship.

**(a) The phase order makes it worse.**
- The band step lands in phase 2b, but band variants land in phase 5 and C1 / C3 later.
- If §6.1 already counts piano and guitar Comping as "having a source", then from 2b every existing learner's Comping rank is capped at T1.
- On the piano, Comping's lowest non-empty tier is T3 (`k-comp-1`, `voicings-11`), so in practice the result is no rank at all.

**(b) SM-PROF-1 is a no-zeros trap as written (spec:731).**
- A learner who passed `voicings-11`, both `voicings-17` groups and `k-reharm-5` reads "Started · first exercise in progress" (§8.3, spec:650).
- That line is factually false. It is exactly the "practised, not yet passed vs not started" confusion that no-discouraging-zeros forbids.
- M3 rescues only learners who have a predecessor section tier. A new learner in Stage A gets no rescue.

**(c) Speaker learners.**
- The band plays only with MIDI or headphones. Otherwise the click plays (DrillTake.tsx:850, `drums = !!(drill.drums || drill.band) && (useMidi || drumsOk === true)`).
- `TakeLogEntry.band` is defined as `Drill.band` (spec:486), so a speaker take would earn band credit while the learner heard the click.
- If it is defined correctly (what was heard), a mic learner without headphones can never pass the band step.

**(d) `TakeLogEntry.click` has no value for a drums-only take** (bass groove levels with `drums` and no chart, and drum styles). Such a take is neither the click nor the band.

**(e) A.7 measures only "days to the first T2 rank"** (spec:831). The caps above sit at T3 and T4, so A.7 would pass while the caps stay.

**Fix.**
1. Make the band source a property of an **available exercise**, not of an axis: `bandCapable(ex)` = it has a chart and its band variant is offered.
2. Step 5b at tier t applies only when some available band-capable exercise exists at a tier ≥ t. Otherwise the condition is waived at that tier. This makes the step inert until the variants ship, and it removes the caps.
3. Log `band` as heard: `drums && drill.band`. Add `click: 'drums'`. A speaker or mic route waives the condition, with a one-line note.
4. Status when only the band take is missing:
   - row: "Comping: T5 ready · one take with the band confirms it" / "Comping: T5 מוכן · נגינה אחת עם הלהקה מאשרת";
   - radar: a hollow point at that tier;
   - never "Started".
5. Rewrite the §6.1 band table from the catalogue:
   - bass: exists today;
   - piano Comping and Time: phase-5 variants of charted levels;
   - guitar Comping above T2: needs charted comping levels (fold into C3);
   - guitar Time above T3: needs charted time levels (a new content item).
6. A.7: measure the band condition at every tier, not only T2.
7. SM-BAND-1: add the waived-tier and speaker cases.

### S2. The H block: the feeder table contradicts the spec's own rule and RESEARCH-TOP-TIERS §1.3, and the widened candidates break weekly coverage

**(a) "None" is not what the rule produces (spec:526–538).** H1 picks "styled families in focus first, core families otherwise". The core is broader than the table assumes:
- RESEARCH-TOP-TIERS §1.3 (RESEARCH-TOP-TIERS.md:31, :85) makes **jazz-tagged material core for every learner** ("the jazz core is the backbone").
- `k-comp` is tagged jazz. `voicings-11`, `voicings-17` and `k-reharm-5` are untagged (script). So a **pop, New Orleans, prog or classical pianist does have a core Comping feeder.**
- §2.6's Comping gate (spec:182), Q8 for Comping, Q12 and C2-as-gate-remover all rest on the false "none".
- Guitar: `g-jblues` (jazz, so core) and all of `g-rhythm` (untagged, keyable except `-10`) are core H1 candidates for every guitarist.

**(b) Untagged style-specific levels leak into every focus.**
- `g-rhythm-4` reggae/ska, `-6` bossa, `-7` metal gallop, `-9` neo-soul, `-10` Mizrahi and `-11` "five styles" carry no style tag. So a jazz guitarist's H1 can serve metal chugs.
- Fix by tagging them (styles.ts), or by naming them in an H1 exclusion list.

**(c) The widened candidates and `WEEK_VISITS`.**
- Today every H rung that `openKeyRungs` builds is a coverage row (keyIndex.ts:603–608, :743–746). Only `tier: 'rest'` is exempt.
- "v4 widens the candidates to every keyable level of the axis" (spec:526). If those candidates are built as rungs, every Comping, Solo and Time level in entry must be visited twice a week. That cannot be done with `per.H = 2`, so SM-FLOW-2 fails by construction.

**(d) H exists only on major rows** (`if (!minor)`, keyIndex.ts:604). §6.4's "Comping: H1 … (7)" holds only on major-row days.

**Fix.**
1. Recompute the §6.1 feeder table from the rule:
   - piano, every style: `k-comp` + the moved `voicings` / `k-reharm` levels, plus the styled ones in focus;
   - guitar: `g-jblues` + the tagged `g-rhythm` levels.
2. Keep "none" only where the rule really finds nothing, and drop the Comping gate for those styles, or state that it is an owner choice.
3. Say that the widened H candidates are a **pick pool, not coverage rows**: only the day's pick is built, and `coverageOf` ignores the rest.
4. Decide whether H also runs on minor rows.
5. Tag the style-specific `g-rhythm` levels (or add them to C3).

### S3. The slot and the feeder claims do not match the real workout shaper

**(a) The share table (spec:560–568) is not what the app produces.** `shapeCore` folds any block under `minInstrument` = 4 into its neighbour (workout2.ts:338–345). `reviewMinutes` is capped by T: 2 at ≤ 10 minutes, `round(0.2 T)` above (workout2.ts:300). So the review is never 6 minutes below 30 minutes. `suggestWorkout`, tier 2, piano:

| T | no review | reviews due |
|---|---|---|
| 10 | keys 10 | warmup 2, keys 8 |
| 12 | keys 6 + keys 6 | warmup 2, keys 10 |
| 15 | keys 11, improv 4 | warmup 2–3, keys 8–9, improv 4 |
| 20 | rubato 2, keys 13, improv 5 | rubato 2, warmup 2–4, **keys 14–16, no improv, no path** |
| 30 | rubato 3, path 5, keys 15, improv 7 | rubato 3, warmup 2–6, keys 15–17, improv 6–8 |

So "technique minutes" is 8–16, not 2.2–10.1.

**(b) The yield rule contradicts the table and SM-FLOW-2.**
- With real minutes, "largest of 3, 2 with (technique − slot) ≥ 4" puts a 3-minute slot into a 10-minute session (8 − 3 = 5).
- The table (spec:564) and SM-FLOW-2 (spec:725) both say "at 10 min the slot never appears".
- If "technique minutes" means the share formula instead, it is not the block the slot comes out of.
- The slot is also called "a fixed part beside the warm-up" (spec:573). In `shapeCore` a fixed part reduces every content block pro rata, not only technique.

**(c) The Improvisation feeder claim is false on review days.**
- At 20 minutes with any review due, the improvisation share (0.8 × 0.3 × 14 ≈ 3.4 minutes) is under 4 and merges into the keys block.
- The path block merges the same way.
- §6.4 claims "Improvisation: … the improvisation block … (7)" (spec:598), D6 says it is fed by the block, and SM-PROF-4 assumes "block daily". For a daily 20-minute learner with reviews due most days, that block does not exist.
- This is existing behaviour, but the spec's feeders, SM-FLOW-1 (≥ 3 days a week) and the Improvisation current form all rest on it.

**(d) The Voice Sight-reading feeder.**
- The "vocal block" is the singer's warm-up: `warmMinutes(T)` = 0 below 20 minutes and 2 minutes at 20 (workout2.ts:396–397; App.tsx:3639 "the vocal warm-up").
- It does not exist without a mic (`singer: !s.noMic`).
- So below 20 minutes Voice has no Sight-reading feeder. At 20 minutes a sight-singing item replaces half the warm-up.
- §6.4's "Pitch, Time, Range: the vocal block (7)" over-states the same 2 minutes. Those axes are fed by the path and strengthen blocks.

**Fix.**
1. Define the slot as minutes taken from the **shaped keys block** after `shapeCore`, yielding when keys − slot < 4.
2. Recompute the table from `suggestWorkout`. If the owner wants no slot at 10 minutes, state it as an explicit T ≥ 12 threshold.
3. For Improvisation, either make the improvisation block exempt from merging (minimum 3 minutes when T ≥ 15), or state the real days per week and let SM-FLOW-1 measure it.
4. Voice: put the sight item in the path or strengthen block (a voice "channel" item), not in the warm-up.
5. Give SM-FLOW-2 a fallback when it fails, for example the slot every other day.

### S4. Ear current form: a share on a radar can read "full", is not a level, and lapses into zeros

**(a) The radar.**
- §2.6 draws "the share (0–1) as the Ear point" (spec:169). 40 of 40 right on easy items draws a full-radius point.
- Promotion-not-full-bars forbids a full bar below the true top, and "plain Elo inflated on long runs of easy successes" is the reason that rule exists.
- The share also falls when the learner moves to harder items, so the point moves backward for doing the right thing.
- Today's Ear radar uses the Elo band ((r − 600) / 1000, Stats.tsx:443–446), which at least tracks difficulty. v4 replaces it with something that does not.

**(b) The windows.**
- "No answers" versus "1–9 answers" is over the last 30 days. A learner with 500 answers who paused for 5 weeks reads "Not started yet".
- "Working on it · N answers this week" can read **0 answers this week**.

**(c) A leftover row.** §8.3 still has "Ear | Current level: T3 / הרמה הנוכחית: T3" (spec:666), against §2.6 and SM-EAR-3.

**(d) The aliases.**
- M1 aliases `ear:memory` and `ear:expression` but not `ear:pitch` → `ear:melody`. The old id is `ear:pitch` (snapshot.ts:86).
- `ear:reading` and `ear:rhythm` keep their ids while their skills change (theory, dictation and `rhythm-reading` move). These need the same "before <date>: included …" footnote as keys comping.

**Fix.**
1. The Ear radar draws no share. Either keep the Elo-band value, capped at 0.95 and captioned "current form, not a grade", or draw Ear as rows only.
2. Row copy: "Recent answers: 82 % right" plus the content covered ("hardest: <topic>").
3. A lapsed state: "Last practised 5 weeks ago · 82 % then".
4. Never "0 answers this week": use "N answers in the last 30 days".
5. Delete the §8.3 row. Add the `ear:pitch` alias and the two footnotes.

### S5. Comping content tiers: `voicings-17` is misdescribed, and two anchors break the spec's own rule

**(a) `voicings-17` (generate.ts:6422) has 6 options:**
- rootless ii–V–I (Charleston);
- shell blues;
- rootless Autumn Leaves (reverse);
- rootless Bird blues;
- shell rhythm changes (Garland);
- **guide tones** on Giant Steps (whole notes).

§4.2 (spec:369–370) describes "shell options (blues, ii–V–I, rhythm changes)" at T5 and a "rootless option on Giant Steps" at T8. Neither matches the code.

**(b) The rhythm-changes anchor cites a T6 rung as T7.** `b-walk-10` sits at T6 in topLadder.ts:426 and in the RESEARCH-TOP-TIERS §4.3 walking row (spec:353 says T7). Under the comping rule tier = max(anchors), the rhythm-changes shell option sits at ≥ T6 (≥ T7 as written), not T5. The Bird-blues option meets the "jazz blues with the substitutions" T8 task anchor.

**(c) The "comping while soloing … at tempo" T8 anchor defines a tier by tempo** (spec:356). The rule in the same section says tempo is never a tier step (spec:358). Read literally, every `voicings-17` option is "LH comps under an RH line" and lands at T8.

**(d) A rootless anchor is missing.**
- `k-comp-6` takes "rootless voicing (T4)" (spec:366), but the anchor table has no rootless row.
- `voicings-13` ("Rootless A / B through the progressions", Harmony) has proposal r8 in Appendix B.

**(e) SM-PROF-1's expected value (spec:731) is computed on the wrong options and depends on availability, which the profile does not state.**
- Under the real `deriveRank` (rank.ts:291–350), a 1-exercise top tier groups downward.
- With styled families unavailable and passes at T6 (`k-reharm-5`) and T8, Comping derives **T8**, not T5.
- With the styled families available, it derives T5.

**Fix.**
1. Tier `voicings-17` per option from the code (≥ 4 groups: rootless ii–V–I / Autumn; shell blues; shell rhythm changes; Bird blues and Giant Steps).
2. Correct the rhythm-changes anchor to T6 (`b-walk-10`), or cite a real T7 source.
3. Define the task anchor without tempo (for example "comping while soloing on a standard form with substitutions").
4. Add a rootless anchor with its source, and apply it to `voicings-13`.
5. State the profile's focus and availability in SM-PROF-1 and SM-PROF-2.
   - SM-PROF-2 masters three non-jazz styles, which is more than main + 2.

### S6. Appendix A versus SPEC-HOLISTIC-2 §1.15: M5 needs Stage A data that §1.15's fresh-start epoch deletes

**(a) The epoch.**
- SPEC-HOLISTIC-2 §1.15 (SPEC-HOLISTIC-2.md:496–502): "No users yet, so a fresh-start epoch … is the migration". The fresh-start mechanism empties progress and settings (memory: fresh-start-round).
- M5 (spec:312) and SM-ZERO-2 need the Stage A rank, the passes and the Stage A radar point to **survive** that epoch.
- Appendix A amends §1.2, §1.4, §1.6/7, §1.10 and §1.16, but **not §1.15**.
- Stage B also ships after real users arrive (early December), when a wipe is no longer acceptable.

**(b) The memorised-material paragraph is not amended.** The v19 §1.10 paragraph "Memorised material never feeds level … Only transfer forms feed level: a new key from memory (learn-a-tune step 8) …" still names a new key from memory as level evidence. A.1b moves it to coverage. The paragraph needs the same edit.

**(c) Probe power.**
- The false-pass number is right: P(X ≥ 4 | n = 5, p = 0.4) = 5·0.4⁴·0.6 + 0.4⁵ = 0.0768 + 0.01024 = **0.08704 (8.7 %)**.
- But the probe's power is not measured. A learner truly at tier r with cold p 0.7 passes only 52.8 % of the time; at p 0.6, 33.7 %.
- So most correctly ranked learners are placed one tier down at the epoch.
- Then, once the axis has Stage B data, M5(d)'s hollow Stage A point is replaced by a lower form or placement: a visible drop, against "Nothing ever looks lost".

**Fix.**
1. Add **A.8 §1.15**: "The Stage B epoch resets `rankHW` and rank only. Passes, logs, `placedTier` inputs and `stageAPoint` are kept. A fresh start is used only while there are no real users."
2. Amend the memorised-material paragraph.
3. Add a power row to A.7: P(probe passes | cold p 0.7 at r) and the share of learners placed below their Stage A rank, with an owner-accepted target.
4. Display rule: the hollow Stage A point stays until Stage B rank ≥ it, or for 8 weeks at most, whichever comes first. Form is drawn beside it, never instead of it.

### S7. Stage A passes are recomputed from a 60-entry log that thinned entries flush

**The problem.**
- `passLog` keeps 60 entries (ladder.ts:157–158).
- On HEAD the coach thins the click right after the first clean take at target (keyCoach.ts:908–918). Each later take at the target, thinned, is also pushed.
- So a visit adds about 1 full-click entry and several tagged ones.
- §4.4 derives the Stage A pass from `passLog` at derive time, filtering the tags. After a dozen visits, the 3 full-click entries that made an exercise "passed" can leave the log.

**What depends on it.**
- `rankHW` never falls, but these do not have the same protection:
  - the passed set in `entryCeiling` (rank.ts:265);
  - the H pick ("lowest unpassed");
  - the bar's `have`;
  - the expanded row's passed list.
- So they can regress. A learner can see a passed exercise turn back into "to do".

**Legacy entries.** Entries written before the tag (thinning since 0.145.7) carry no tag. The spec does not say how they count.

**Fix.**
1. Write a sticky **Stage A pass record** (`{exerciseId, tier, key, at}`) when a filtered pass first holds, like `passedAt`, and derive from the records.
2. Untagged legacy entries count as full click (state it).
3. Add a "full click" missing piece to the bar ("one more take with the full click" / "עוד נגינה אחת עם קליק מלא"), because the path will show ✓ while the axis does not count it.

### S8. SM-MAP-4 is a real gate but only a syntactic one

**What holds.** CI runs `npx vitest run` before build and deploy (.github/workflows/pages.yml:33), so a failing SM-MAP-4 does block deploy. That is real.

**What does not.**
- The test checks only that `basis` is in the enum and that `reviewer` and `date` are non-empty (spec:692).
- A builder can enter `basis: 'owner', reviewer: '<any>'` or `anchor:whatever` and pass. This is the self-certification round 2 warned about, one step removed.
- SM-MAP-6 is defeated the same way: a saturated run "carries an `owner` basis" by relabelling.

**Fix.** Make the gate referential:
1. `anchor:<id>` must resolve to the anchor table.
2. `syllabus:<ref>` must resolve to a closed syllabus reference table (RSL / ABRSM grade + doc section).
3. `owner` must cite a decision id listed in docs/AUDIT-CONTENT-TIERS.md under an owner sign-off date.
4. SM-MAP-6 fires when ≥ 4 consecutive entries equal their rating proposal, whatever the basis, unless each run has a recorded reason.

---

## Minor notes (fixable in the build)

1. **`bpmOf` does not exist.** The conversion is `(nps × 60) / notesPerBeat(d)` through `wholeBpm(…, target)` (keyCoach.ts:690, ladder.ts:61). Name it.
2. **SM-TECH-3** says no rung with `max` / `steps` "yields an exercise on a non-Technique axis". §4.3 does give `b-chord` and `g-harm-1` one home-tier exercise there. It should read "no nps step above home".
3. **"Measuring steady time: N takes so far"** (M4, spec:311) reads **0** for every learner on launch day, because `takeLog` starts empty. Either seed N from the legacy timed takes, or use "Measuring steady time · from your next timed take". Add "0 takes" to SM-ZERO-1.
4. **The Technique bar under the 2nd-best rule is undefined.** Name the sub-area in the bar ("independence: 1 of 3 exercises") and show sub-area ranks in the expanded row. Otherwise SM-PROF-4's player sees Technique T1 beside scales at T3 with no reason.
5. **Chord-melody "starts at T6"** (spec:113, :438). By the spec's own G → T map, `g-cmel-1/-2` G6 = T5. Also, `g-solojazz-1…3` sit in guitar Harmony T8 in RESEARCH-TOP-TIERS §4.2. The move to Chord-melody is a departure; list it for the harness re-run.
6. **The exercise unit on channel axes is undefined.** Per SPEC-HOLISTIC-2 §1.10 it is one exercise per family per tier. Piano Sight-reading has one family, so it ranks only through grouping, by passing two tiers. State it, and the expected pace at about 7 sight attempts a week.
7. **Piano sight seeds change the item id** (channelPlan.ts:286–292 moves `option`). `exerciseId` must strip the seed option, and the salted "base item" model of §5.3 does not apply on the piano. `earCheckDrill`'s `salt` (:304) picks among unseen catalogue items; it is not a generator seed.
8. **Voice Stage A pass evidence.** `vocal.takes` is capped at 400 across all levels (progress.ts:1263), so the "≥ 2 takes within the cents band" evidence for early levels rolls off. Read it once at derivation and store it in the sticky record (S7).
9. **Citations.** `WEEK_VISITS` is keyIndex.ts:710 (spec:580 says :689). `per.H` is :846 (spec:526 says :825). `freeCompCheck` is engine/soloPiano.ts:497.
10. **SM-MAP-5** says Charleston content has one tier, but the anchor table puts Charleston (`g-jblues-4`) at T2 and the rhythm set at T3. Reword it to the rhythm-set anchor.
11. **Improvisation block tiers.** Level 14 "Coltrane at tempo" is T8 over level 13's T7, which makes tempo a tier step. That breaks the spec's own sub-band rule; justify it in Q1 or merge the two. Rhythm changes is T5 in the block, T6 in walking and "T7" in the comping anchor; reconcile.
12. **Repertoire "hardest T4"** for drill tunes and licks has no tier source, because Repertoire families are outside SM-MAP-3. Name it (for example the level's Appendix-B proposal, or the head card).
13. **Hosts.** Key foci are hosts and rung / item / family foci are not, yet all four have the same `targetFocusBlocks` shape (workout2.ts:647–650). Pick one reason.
14. **Lens takes.** A coach lens take keeps the item id (`withLens(…, true)`, Drills.tsx:1633), so a staccato or crescendo take enters `passLog` as a Technique pass. Tag it, or accept it explicitly. The lens is a user setting today (PracticeKeys.tsx:288), so "one lens take per session" is a new feature (phase 5).
15. **Bass H1 "groove cell"** is undefined (time cells are keyless click × subdivision). Say "a Time & groove family exercise at the working edge".
16. **Channel freshness.** "Seed not in `channelLog`" fails once the 200-entry log rolls over. Use monotonic seeds (day index + slot).

---

## Q1–Q12

| # | View |
|---|---|
| Q1 | **Accept** as owner-based entries, after S5: `voicings-17` per option, and no tempo-defined anchor. Merge or justify block level 14 |
| Q2 | **Accept.** Add `click: 'drums'` and log `band` as heard (S1c, d) |
| Q3 | **Accept** (C7) |
| Q4 | Decided |
| Q5 | **Accept**, but `voicings-17` is 6 options in at least 4 tier groups, not 2 (S5a) |
| Q6 | **Accept** with the referential gate (S8). Without it, the rating inflation is only relabelled |
| Q7 | **Yes.** Note that the daily lens take is a new feature, and that lens takes enter `passLog` (minor 14) |
| Q8 | **Accept** for Improvisation. For Comping the premise is wrong: the jazz core and the untagged comping levels feed every style (S2a). Gate Comping only if the owner explicitly decides that |
| Q9 | **Yes** |
| Q10 | **Accept the direction.** Add A.8 for §1.15, the probe power row, and the no-drop display rule (S6) |
| Q11 | **Accept** no Ear rank, with the S4 display fixes (no share radius, lapsed state, no "0 this week") |
| Q12 | **Re-frame.** Piano pop / New Orleans / prog / classical already have core comping feeders. The real gaps are charted guitar comping above T2 and band variants (S1). Build C3 with charts first, then the piano band variants. C1 still adds T3–T8 density. C4 is mostly done already |
