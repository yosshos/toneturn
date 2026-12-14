# Review: the piano improvisation ladder, Level 0–8, what we demand at each level (2026-12-13)

Critical pedagogy review. Doc only: no app code changed. Branch `redesign-v2` @ b306a81ed.
Read: SPEC-PRACTICE-BY-SUBAREA §5, RESEARCH-JAZZ-STANDARD-LEVELS, AUDIT-IMPROV-FINAL §1, SPEC-RBI-ROTATION, SPEC-LICKS-IN-IMPROV; `improv/stageLadder.ts`, `improv/stageMeasure.ts`, `improv/stageGen.ts`, `ruleCards.ts`, `improvRules.ts`, `rotation.ts`, `drills/variationAxes.ts`, `drills/variation.ts`; the nine memory files named in the brief plus spiral-one-engine-two-axes, variation-layer-licks-dynamics, lead-rotation-rule.

## Summary (10 lines)

1. The ladder has no density target. A line of one quarter note a beat passes at L3, L6 and L8 (replayed). Only "notes a bar" exists, 2 from L2 to L7, and the code gives 2 at L6–L7 where the spec says 3.
2. Three stages (1a, 2b, 3a) ask for a full rest bar between phrases while the grader faults any bar under 2 notes. A learner who does what the card says cannot pass (replayed, factor 1.5).
3. The left hand is one hit a bar until L6. The "bassline" at L4–L5 is a root a bar (replayed). The spec's "rootless Charleston" at 7f is a held chord in code, and its voicing ignores the A/B alternation rule.
4. Rotation is graded only by "in scale". Chord tones fit every scale, so the rotation tests nothing; SPEC-RBI §5 calls colour coverage "the key metric" and it is not built at the stages.
5. "Subs in the solo from L5" is nearly inert: only 5a, 6c, 7e, 8d and v5 get subs; standards get none; T4 and T5 subs do not exist.
6. L5 is the heaviest step (about ten new demands); L2 to L5 is the lightest on density (no rise).
7. Swing is asked in 33 of 58 stages and graded in none (the swing check runs only on 1a, 4d, 5c).
8. Constraint practice (the owner's addition) exists only as a separate studio engine: 51 rules and about 99 challenge entries that stages cannot use. Stages repeat the same cards; the Drills variation engine is not wired to them. Section 5 designs the fix on that one engine.
9. All new measures are guesses until calibrated. Recommended: ship them as shadow measures (shown, never blocking), because pass rules are frozen.
10. 15 build items (S/M/L) in §6, 5 owner questions in §7. Crook, Ligon and Bergonzi contents could not be verified beyond titles: they sit in "needs checking", not in the proposals.

## 0. Legend and sources

- **[V-repo]** verified earlier in a repo doc (named). **[V-web]** checked this session, but only titles or publisher descriptions (no book text). **[A]** an app or owner decision (memory or spec). **[I]** my proposal, no published source. **[U]** unverified: listed in §8, never used as a proposal's basis.
- **S / C / P** in the table = Spec (SPEC-PRACTICE-BY-SUBAREA §5.3 and the RESEARCH doc), Code (`stageLadder.ts`, `stageGen.ts`, `stageMeasure.ts` as read and replayed), Proposal.
- Verified sources used: ABRSM Jazz Piano Grades 1–5 and Performance 6–8, Trinity Piano 2023 improvisation test [V-repo SPEC §5.1]; Barry Harris as the owner verified it (BARRY-HARRIS-THEORY; memory rbi-rotation, harris-answers-2026-11-23, canon-piano-decisions Q2, owner-answers-2026-12-09); Levine order of topics (3-note, adding notes, tritone sub, rootless, altering, So What, fourths, upper structures, block chords) [V-repo RESEARCH §2 and CALIBRATION §3.12]; Aebersold volume order (Vol 1 modal first, Vol 2 blues, Vol 3 ii–V–I) [V-repo RESEARCH §2].
- The comping ladder (Charleston, rootless) has **no exam board behind it**: CALIBRATION §3.14 marks it "unanchored". So the LH-rhythm proposals are app choices [A/I], said so each time.
- Web check this session (snippets only): Bergonzi *Inside Improvisation* Vol 1 = four-note groupings 1–5, permutations, inversions, key centres; Vol 2 = pentatonics ([Alfred Vol 1](https://www.alfred.com/inside-improvisation-series-vol-1-melodic-structures/p/01-ADV20054/), [Alfred Vol 2](https://www.alfred.com/pentatonics/p/01-ADV14256/)). Ligon *Connecting Chords with Linear Harmony* = three basic outlines, chromatic approaches, outline with passing tones ([J.W. Pepper listing](https://www.jwpepper.com/Connecting-Chords-with-Linear-Harmony/5481239.item)). Crook *Ready, Aim, Improvise!* Book 2 has a Part "Target Practice" with chord-tone soloing and chord-scale soloing ([Hebu listing](https://www.hebu-music.com/en/article/hal-crook/advance-music-veronika-gruber-gmbh/ready-aim-improvise-band-2-exploring-the-basics-of-jazz-improvisation.798813/)); *How to Improvise* ([Alfred](https://www.alfred.com/products/how-to-improvise-01-adv14208)): no contents found.

## 1. The table: level × axis (spec · code · proposal)

Axes: **1** scales and rotation tier · **2** note density and continuity · **3** rules (RBI, Harris, cards) · **4** LH role · **5** LH rhythm · **6** feel and tempo (♩ start → target) · **7** form and harmony · **8** subs · **9** vocabulary and enclosures. Tier = `rotTierOf(L) = L − 3`, 0..5.

| L | 1 Scales, rotation | 2 Density, continuity | 3 Rules | 4 LH role | 5 LH rhythm | 6 Feel, tempo | 7 Form, harmony | 8 Subs | 9 Vocabulary |
|---|---|---|---|---|---|---|---|---|---|
| **0** | **S** one scale in the key.<br>**C** tier 0, default scale.<br>**P** same. | **S** 1 note a bar; play 2 / rest 2.<br>**C** minPerBar 1; rest bars exempt only in 0a; gap faults at ≥ 12 beats.<br>**P** npb ≥ 0.25, longest gap ≤ 8 beats, rest bars of 0a exempt. | **S/C** inside, target-ct, answer-call.<br>**P** same; constraint pool: steps only, play/rest (§5). | **S/C** held 5th (0a), root.<br>**P** same. | **S/C** whole notes (5th held 4 bars; root once a chord).<br>**P** same. Graded now: pitch classes, onset within ½ beat. | **S/C** 60 → 72/80, straight.<br>**P** same. | **S/C** drone, I–V, calls. | none (right) | none (right) |
| **1** | **S** D dorian, G mixolydian, C major, major pentatonic, G ♭3 pentatonic (ABRSM G1 [V-repo]).<br>**C** 1a rotates Dm7 / G7 / Cmaj7 / C6 at tier 0: the two pentatonics are absent.<br>**P** add the pentatonics to 1a as scale overrides (S). | **S/C** 1 a bar.<br>**P** npb ≥ 0.5 (2 a bar), gap ≤ 4 beats. | **S/C** inside, rest-bar (1a).<br>**Conflict** rest-bar vs thin-bar (I1).<br>**P** fix exemption; add 'steps only' and density 1:1 as constraints. | **S** root + 5th.<br>**C** root5 in 1a, root elsewhere, **none** in 1b (RH only, as ABRSM G1 quick study [V-repo]).<br>**P** root + 5th everywhere; 1b stays RH. | whole notes, one per chord (replayed).<br>**P** same. | **S/C** 70 → 96; 1a rotates feel, 1c swing.<br>**P** same. | **S/C** modes, I–V ×2, calls ×4. | none | none (right) |
| **2** | **S** blues scale / minor pentatonic as chord scale.<br>**C** 2a only, by a `blues` name test adding the blues pcs; tier 0.<br>**P** same until the classifier (AUDIT item 2). | **S/C** 2 a bar, gap fault ≥ 12 beats.<br>**P** npb ≥ 0.75 (3 a bar), gap ≤ 3 beats. | **S/C** inside, call-response, target-ct, rest-bar (2b).<br>**Conflict** I1 in 2b.<br>**P** add thirds / skip-step constraints. | **S** root, or root + 7th.<br>**C** root7 in 2a, root elsewhere; none in 2q.<br>**P** root + 7th (a one-note shell) on every given chord stage. | whole notes.<br>**P** same. | **S/C** 80 → 112, swing in 2a; no swing-ratio check.<br>**P** swing check, shadow, from L3. | **S/C** basic blues, I–IV–V, 2-bar motif, unseen I–IV–V. | none | v2 today's lick on the blues |
| **3** | **S** dorian or Lydian vamp (3c).<br>**C** 3c rotates dorian / Lydian texts; tier 0.<br>**P** same. | **S/C** 2 a bar (4 levels of 2, L2 to L5).<br>**P** npb ≥ 1.0 (4 a bar), gap ≤ 2 beats. | **S/C** three-on-one, guide-target, start-two, rest-bar (3a, **I1**), target-ct.<br>**P** same after I1 fix. | **S** shells in 3d; root–7th in 3a.<br>**C** shell **only** in 3d; root7, root, root7 elsewhere.<br>**P** shell on 3a, 3b, 3c, 3d (Levine: 3-note voicings first [V-repo]). | whole notes.<br>**P** half notes, beats 1 and 3 [I]. | **S/C** 90 → 126 swing.<br>**P** shadow swing check on 3a, 3d. | **S/C** blues ×2, I–vi–ii–V, vamp, first ii–V–I (major only), unseen 8 bars. | none | v3 today's lick on ii–V–I; approach lick 1 is taught here [A] |
| **4** | **S** T1: one scale per chorus; harmonic minor over V (4b).<br>**C** T1 opens major pentatonic on I, minor pentatonic on ii, bebop dominant over V; Phrygian dominant is already default over V→minor.<br>**P** same; add colour coverage (§3, G3). | **S/C** 2 a bar.<br>**P** npb ≥ 1.25, eighth share ≥ 25 %, gap ≤ 2 beats. | **S/C** guide-target, approach, target-ct, inside.<br>**P** add the constraint rotation (§5), two stack from L4. | **S** shells (4a, 4c), root–5th (4b), bass line (4q).<br>**C** shell, root5, shell, root (4d, 4u), **bassline = one root a bar** (replayed 48, 41, 43, 48).<br>**P** shell on 4a–4d, 4u; real 2-feel line in 4q. | whole notes; 4q a root per bar.<br>**P** half notes 1 and 3 on 4a–4d; 4q roots on 1 and 3 with a 5th or approach on 3. | **S/C** 100 → 144; three feels (4d rotates swing, rock, Latin, waltz).<br>**P** same; shadow swing check on 4a, 4c. | **S/C** jazz blues, minor i–iv–V ×3, ii–V–I ×8, feels, unseen 12.<br>**Gap** no modal **tune** (ABRSM G4 Footprints [V-repo]). | none (owner: from L5) | v4 use a lick you learned; enclosures taught (lick 2) [A] |
| **5** | **S** T2: Ionian / Lydian / bebop on I, altered over V allowed.<br>**C** T2 opens altered and whole-half over V→major (owner 11-22 "from T2" [A]), Locrian ♮2, Lydian, bebop major.<br>**P** same, with colour coverage. | **S/C** 2 a bar.<br>**P** npb ≥ 1.5, eighth share ≥ 35 %, gap ≤ 2; 5q counts onsets, not notes. | **S/C** enc-ab or enc-ba (5a), use-lick (5c), target-ct, approach.<br>**P** add a light **Harris intro** stage (B12): Harris first appears at L6 as an 85 % card. | **S** shells (5a); bossa root–5th (5c).<br>**C** shell 5a only; **root** in 5b, 5d, 5u (drops back); root5 in 5c; bassline in 5q.<br>**P** shell on every given stage. | whole notes; waltz one root a bar (replayed), no bossa pattern.<br>**P** Charleston (1 and the "and" of 2) on 5a, 5b (the comping area has it at L3–4 [A]: the solo LH lags by 1–2 levels). | **S/C** 110 → 160; Latin, waltz 3/4; 6/8 absent.<br>**P** Latin feel check stays; add 6/8 (S). | **S/C** minor ii–V–i, rhythm A, Latin form, waltz blues.<br>**Gaps** AABA whole form (RESEARCH §1.3), modal tune (All Blues G5 [V-repo]). | **S** owner: subs from L5.<br>**C** `level ≥ 5 && given && !harris && kind ≠ std`: only 5a and v5 qualify, and 5a (V7♭9 in minor) has almost no candidate.<br>**P** T1–2 subs on std solo choruses (5b, 5c, 5d). | v5 a lick every 4 bars (minor); enclosure cards enc-ab / enc-ba |
| **6** | **S** T3 every 4 bars.<br>**C** T3; **Harris stages (6a, 6e) run tier 0, no rotation**.<br>**P** same (owner: Harris takes no modes). | **S** 3 a bar.<br>**C** 2 (all L6 stages).<br>**P** npb ≥ 1.5, eighth share ≥ 45 %, gap ≤ 1.5; Harris stages: ≥ 70 % of bars an unbroken eighth line. | **S/C** harris, enc-step or enc-bebop, lick-every-4, end-guide.<br>**P** keep. | **S/C** shell everywhere; Charleston shell in 6e.<br>**P** shell. | **S/C** Charleston only in 6e.<br>**P** Charleston + anticipation (the "and" of 4) on 6a, 6b. | **S/C** 120 → 180; 6d, 6e, 6u targets (140, 150, 140) sit **below** L5 (160).<br>**P** one band per stage class. | **S/C** std changes (Tune Up, Autumn), bebop blues, **trading fours**, 1-bar motif.<br>**Owner**: trading fours at a high level or Beyond L8 (I7). | **S** T3 tritone, backdoor, temporary ii–V.<br>**C** only 6c (trade chart) gets subs; 6a, 6b are std or Harris.<br>**P** subs on std solo choruses. | v6 a lick in a new key; lick-every-4 in 6b |
| **7** | **S** T4 every 2 bars; half-whole over V→minor from T4 [A].<br>**C** same.<br>**P** same. | **S** 3 a bar.<br>**C** 2 in 7a–7f, 3 in 7u only.<br>**P** npb ≥ 1.6, eighth share ≥ 50 %, gap ≤ 1.5. | **S/C** harris (7a, 7d, 7f), pivot, flat9, enc-delayed, triad-pair or pent-super.<br>**S** 7d "rule windows kept ≥ 75 %" (Track B): **not in code**.<br>**P** add the windows to 7d. | **S** shell; rootless in 7f.<br>**C** 7f = the two guide tones, always sorted by range: Dm7 gets C–F, G7 gets F–B (replayed). No voice leading, no A/B alternation.<br>**P** alternating A/B, voice-led (owner 12-07 [A]). | **S** rootless **Charleston** cells.<br>**C** one held chord a bar.<br>**P** Charleston; the pattern rotates per chorus from a pool. | **S/C** 132 → 200; 7e, 7f 120 → 176; all 12 keys.<br>**P** same. | **S/C** full rhythm changes, key changes (ATTYA, Tune Up), minor std, Harris in context, superimposition, unseen with secondary dominants. Secondary dominants are L4 by RESEARCH #6 but first unseen at L7. | **S** T4: related ii, tritone turnaround, ♭VI7, minor-key subs.<br>**C** not built; `gap = 1` bar at tier ≥ 4 makes 7e dense (AUDIT 2.2).<br>**P** AUDIT item 1; solo choruses only (owner). | v7 a lick, varied |
| **8** | **S** T5 per chord.<br>**C** same; quartal LH in 8b.<br>**P** same. | **S/C** 3 a bar; 8c double-bar card (≥ 10 sixteenth-grid notes in a bar, once in 4 bars).<br>**P** npb ≥ 1.75 (relief above ♩180: × 180/♩, floor 1.25), eighth share ≥ 55 %, gap ≤ 1.5. | **S/C** enc-bebop, wide, motif-dev, double-bar, tritone-sub, harris (8a).<br>8b stacks pent-super + wide + motif-dev at 85 %. | **S** shell; quartal (8b).<br>**C** shell, quartal, root5 (8d).<br>**P** rootless or quartal; 8d on a quartal or rootless vamp. | quartal block re-struck each bar (replayed).<br>**P** pool of patterns that change per chorus; stride is Beyond L8 (owner). | **S/C** 160 → 220 (8a); 8c ballad 56 → 72; 5/4 at 120 → 160.<br>8a start (160) is +28 on 7a (132). | **S/C** bebop at tempo, modal / sus, ballad double time, 5/4, Bird blues.<br>**Gaps** Coltrane stage, distant modulation (RESEARCH §1.3). | **S** T5 (Coltrane cycle).<br>**C** not built. | v8 three licks a chorus |
| **8+** | Beyond: Coltrane, outside playing, tensions only, displacement, ♩240+, **stride, trading fours** (owner 12-13). | | | | | | | | |

## 2. Findings

### 2.1 Inconsistencies (inside the spec or inside the code)

- **I1. Rest bar versus thin bar.** `rest-bar` (L1 1a; L2 2b; L3 3a) passes a take only when ≥ 80 % of phrase gaps are a whole bar. `measureStage` counts a bar with fewer than `minPerBar` notes as thin, and `stageFactors` turns that into severity ≥ 1.5 unless the stage has `playRest` (only 0a). **Replay** (scratch test, deleted): a good line with bar 3 silent gives thin 1, factor 1.5 on 1a, 2b and 3a; on 0a no factor. The spec exempts rest bars only for 0a (§5.2, minPerBar row).
- **I2. LH role is not monotonic.** L3 3d shell, then L4 4b root–5th, 4d root, 4u root; L5 5a shell but 5b, 5d, 5u root; L8 8d root–5th. The exam-style quick studies (1b, 2q, 3q: LH none) agree with ABRSM, but contradict the spec's own line "both hands at every stage" (§5.3 intro, W7).
- **I3. "bassline" is not a line.** `leftHand()` gives one root a bar (4q, 5q). That is below `shell` and below `root5`, yet the label sits above both in the spec's order.
- **I4. "rootless" ignores the owner's two voicing rules.** 7f builds the guide tones inside a fixed range, so ii–V comes out C–F then F–B (both 7-3, big motion). Owner 12-07: A and B alternate on fourth motion, minimal motion by default [A canon-piano-decisions, voice-leading-default]. Shell and quartal already voice-lead; rootless does not.
- **I5. Blues pitch classes by name.** `/blues/i` on the English stage name adds ♭3, ♭5 to every chord's scale: 4a Jazz blues, 6b Bebop blues, 8e Bird blues, 5d Waltz blues get it; 7d, 8a, v6, v8 (the same `blues-f` changes) do not. On bars with a ii–V the ♭3 over a dominant loosens "in scale". (Known, AUDIT 2.5; not new, but it makes the density and colour measures unequal between stages.)
- **I6. Harris stages are outside subs and rotation.** 6a, 6e, 7a, 7d, 7f, 8a, v8 (7 of 25 given stages, all of L6–L8's core) run tier 0 and no subs. Correct for "Harris takes no modes", but it means the L6–L8 rotation and sub work sits only on the non-Harris stages, a few of which are std (no subs at all).
- **I7. Trading fours at L6** (6c) against the owner decision "high levels or Beyond L8" (jazz-standards-levels, 12-13).
- **I8. Swing is requested, never demanded.** 33 of 58 stages have feel swing; the `feel` check runs only on 1a, 4d, 5c. A straight-eighth line passes a swing stage (`stageLine` even straightens swung eighths before grading).
- **I9. SPEC-LICKS card levels (2, 3, 4, 4, 4) against ladder (todays-lick 2, use-lick 4, lick-every-4 5, new-key 6, varied 7, three 8).** SPEC-LICKS says its Level column means stage, so this is a naming drift more than a real conflict; the ladder wins.
- **I10. AUDIT 2.2 lists 7f among the stages that get 1-bar-spaced subs.** 7f carries `harris`, so it gets none; the stages that do are 7e and 8d (and 6c at tier 3).

### 2.2 Spec and code disagree

| # | Spec | Code |
|---|---|---|
| D1 | minPerBar 3 at L6+ (§5.2) | 2 at every L6 stage and 7a–7f; 3 at 7u and L8 |
| D2 | 7f: rootless Charleston cells | one held chord (replayed) |
| D3 | 3c LH 5th + 7th | root7 |
| D4 | 5c bossa root–5th; 5d 3/4 and 6/8 | root5 once a chord, no bossa pattern; waltz only, a root a bar |
| D5 | LH checks: "root-only and held-drone" (§5.2) | not found; the LH is graded as chord sets: pitch classes, onset within ½ beat or half the gap to the next chord (analyze.ts), no duration |
| D6 | 7d rule windows ≥ 75 % | no windows (checks `[]`) |
| D7 | feel kept: swing ratio when feel is swing (§5.2) | only on 1a, 4d, 5c |
| D8 | colour coverage "the key metric" (SPEC-RBI §5) | not in `stageMeasure`; `rotationMetrics` exists in rotation.ts and serves the studio only |
| D9 | subs from L5 on (owner Q6) | `kind ≠ std` excludes every std solo; effective stages: 5a, 6c, 7e, 8d, v5 |
| D10 | AABA, ballad L6, Coltrane, modulation | not built (AUDIT 2.7) |

### 2.3 Gaps (axis with no explicit target at a level)

- **G1. Density.** No target per level; no eighth-note or notes-per-beat measure; the longest-gap fault is 3 bars and is skipped when a thin bar already fired. Replayed: one note a beat gives no factor at 3d, 6a, 8a (minPerBar 2–3); one note a bar fails (3d factor 5, 6a 17, 8a 19).
- **G2. LH rhythm L0 to L5.** Whole notes everywhere; first rhythmic LH at L6 (6e only). The comping area opens at L2 with Charleston at L3–4 [A CALIBRATION §3.14], so the improvisation LH lags it by three levels.
- **G3. Colour coverage** (D8).
- **G4. Modal tune at L4–L5** (ABRSM G4 Footprints, G5 All Blues [V-repo SPEC §5.1]). The only modal stages are 1a, 3c (vamps) and 8b.
- **G5. Harris before L6.** The card exists at level 3 and the spec's 3d cites Harris triads and "3 to 9", but the first Harris stage is 6a at an 85 % pass share.
- **G6. Constraint variety in stages** (§5).
- **G7. Intro and outro** (4 bars, random, resolving to I): not built (AUDIT 2.7, item 9). Owner decided the design; it is the same family as a constraint (the bars fix the material).
- **G8. 6/8 feel**, AABA form check.

### 2.4 Jumps (too big, too small)

| Step | Size | Why |
|---|---|---|
| L4 → L5 | **too big** | first subs, altered and half-whole open, Lydian and bebop on I, enclosures, two chords a bar, Latin and waltz, lick card, RH dyads, 7 majors and 6 minors, tempo to 160, all at once |
| L6 → L7 | too big | 10 → 12 keys, T3 → T4, rootless LH, tempo target +20, ATTYA key changes |
| L7 → L8 | big | density 2 → 3 a bar, 3 choruses, T4 → T5 (scale per chord), quartal, 5/4, tempo start +28 |
| L2 → L5 on density | **too small** | minPerBar 2 for four levels while tempo target rises 112 → 160 |
| L0 → L3 on rotation and LH | too small | tier 0 and whole-note LH for four levels |
| L5 → L6 on Harris | big | no Harris, then 6a (85 % card) plus end-guide plus guide-target |
| L3 → L4 on LH | none | shell appears once at L3 and stays on one stage at L5 |

## 3. Making density and LH rhythm measurable

### 3.1 Measures a grader can check (all from the improvised line that `stageLine` already builds)

| Measure | Definition | In `stageMeasure` today? |
|---|---|---|
| **npb** | onsets of the top line ÷ beats in the windows; rest bars the stage allows excluded | `notes` (a count); no division by beats |
| **bar floor** | bars with fewer than `minPerBar` notes (existing) | yes (`thinBars`), but exempts only `playRest` (I1) |
| **eighth share** | share of onsets whose straightened beat fraction lies in [0.35, 0.65] | no (swing pairs only feed the swing ratio) |
| **gap** | longest silence: next onset minus the previous note's end, in beats | yes (`longestGap`), faulted only at 12 beats and only when no bar is thin |
| **unbroken-eighth bars** | bars with ≥ 7 onsets, none more than 0.75 beat from the next | no (the `double-bar` card counts ≥ 10 sixteenth-grid notes, the only line-density check) |
| **LH onset match** | written LH hit matched within ±¼ beat | partly: chord-set window of ½ beat (analyze.ts), no separate LH line |
| **LH pattern (free comp)** | per bar, LH onset positions; pattern = set of positions | no |

### 3.2 Proposed thresholds (guesses [I]; no board sets density; calibrate in B5h on the owner's two accounts)

| L | npb ≥ | eighth share ≥ | longest gap ≤ (beats) | bar floor (minPerBar) |
|---|---|---|---|---|
| 0 | 0.25 | – | 8 | 1 |
| 1 | 0.5 | – | 4 | 2 |
| 2 | 0.75 | – | 3 | 3 |
| 3 | 1.0 | – | 2 | 4 |
| 4 | 1.25 | 25 % | 2 | 4 |
| 5 | 1.5 | 35 % | 2 | 5 |
| 6 | 1.5 | 45 % (Harris stages: unbroken-eighth bars ≥ 70 %) | 1.5 | 6 |
| 7 | 1.6 | 50 % | 1.5 | 6 |
| 8 | 1.75 | 55 % | 1.5 | 7 |

- Above ♩180 the npb floor is scaled by 180/♩, never under 1.25 (a physical limit, not a style rule). 5q counts onsets, not notes.
- Rest bars: a stage with `rest-bar` or `playRest` exempts a bar that is fully silent, follows a phrase end, and is at most 1 in 4 (fixes I1).
- Continuity matches ABRSM's "in strict time without a pause" [V-repo], already measured as `contGap`.
- Severity < 1 at first (shadow: shown as a chip and a "why" line, never blocking), see owner question 1.

### 3.3 LH rhythm: target pattern per level, and how it is checked

| L | Pattern [A/I] | Check | Built? |
|---|---|---|---|
| 0–2 | whole note per chord (held drone at L0) | onset ±½ beat, pitch classes | yes |
| 3–4 | half notes on 1 and 3 | same + onset ±¼ beat from L3 | window yes, ¼ beat no |
| 5 | Charleston (1, "and" of 2) | ≥ 85 % of written hits matched | pattern generated at 6e only; matching yes |
| 6 | Charleston + anticipation ("and" of 4 into the next chord) | same | no |
| 7 | rootless A/B Charleston cells, pattern rotates per chorus | same + A/B alternation, voice-led (owner) | no |
| 8 | pool of patterns that change per chorus, quartal on modal | same; every chorus ≥ 2 patterns | no |
| Beyond | stride (root 1 and 3, shell 2 and 4), walking quarters | new | no |

Not built is the generator side: `StageLh` has no rhythm field; `leftHand()` has one hit rule per `lh` value. Free comping (the learner chooses the pattern) needs a new LH measure in `stageMeasure` (positions per bar); it does not exist because `stageLine` keeps only the RH above `split`.

## 4. Subs, rules and the ladder: smaller points

- **Subs (owner: from L5; tier 4–5 in solo choruses only).** Code needs three changes already in AUDIT items 1–4 (T4–T5 subs and a density cap; blues/modal classifier; subs on std solos). Add: drop `gap = tier >= 4 ? 1 : 4`; cap per chorus ≈ bars/4 at T ≤ 3, bars/3 at T4, bars/2 at T5, halved on charts with two chords a bar in over half the bars [I, guess]; show the sub's name and "same notes as G altered" the first time (SPEC-RBI §2).
- **Harris.** Keep "Harris takes no modes", "lick 1 only" for the chromatic rule. The `harris` card (W3) does not encode the chromatic rule, which matches the decision. Harris thirds (skip a step of the 6th-diminished scale) are an owner-verified constraint [A canon-piano-decisions Q2]: used in §5.
- **Scales ladder.** Verified by the owner: altered over V→major from T2, half-whole over V→minor from T4. The code agrees.

## 5. Constraint rotation: variety first (owner addition)

### 5.1 What exists (inventory)

| Layer | What | Usable by stages? |
|---|---|---|
| `improvRules.ts` | six slots (note, interval, rhythm, shape, vocab, extra), 51 rules, and about 99 `CHALLENGES` entries (groups first, notes, lines, rhythm, shape, masters, vocab, styles; counted by `{ id:` lines). Interval rules: steps, thirds, fourths, sixths, leaps, small, recover, zigzag, chromatic, wide, no-repeats (single-line moves, `checkRules`) | **No.** A stage's `cards` must be `RULE_CARDS` ids; only `wide` of the interval rules is a card |
| `ruleCards.ts` | about 55 cards, with `perWindow` (once every 4 bars) for the device duties: enc-ab, enc-ba, enc-step, enc-bebop, enc-delayed, pivot, approach, lick-every-4, todays-lick, double-bar, rest-bar, start-two, bars-2, sparse, call-response, motif-dev, repeat-vary, tensions, flat9, tritone-sub | Yes, by id |
| stage `cards` | 1–3 fixed cards a stage; one `a|b` alternative (`enc-ab|enc-ba`, `enc-step|enc-bebop`, `triad-pair|pent-super`) rotated by the take's turn | the only rotation inside a stage |
| `variationAxes.ts` + `variation.ts` (Drills) | one axis table; `pickVariation` takes the axis the learner used least, `VARY_GAP` 4 plain takes between variations, straight at least every 3rd visit, two axes stacked from tier 4 and three from tier 6, variation items get suffixed ids so the plain ladder is untouched | **No**: stage takes are not eligible visits. Held axes already named there: texture (block, broken), inversion, hand-interval, comp-rhythm, approach, silent-bar |
| "use it" stages v2–v8 | one device per stage and level (today's lick … three licks) | yes, fixed |

Consequence: constraint practice runs in a second engine (the studio) and the stages repeat. This is the "two layers" the CLAUDE.md rule forbids.

### 5.2 The canon of constraints and their sources

| Constraint | Source | Status |
|---|---|---|
| Chord tone on the beat, scale tone or half step between | Barry Harris (BARRY-HARRIS-THEORY §8 and §11) | [V-repo], owner-verified |
| Harris thirds: skip a step of the 6th-diminished scale; triad as play-skip-play-skip-play | owner 2026-12-07 (canon Q2) | [A] |
| Pivot or arpeggio up, scale down | Harris rule set H4 (SPEC-RBI §6) | [V-repo] |
| 3 to ♭9 over V7 (B D F A♭) | Harris, owner-confirmed 11-23 | [A] |
| Approach lick 1 (half step below, chromatic rule for lick 1 only) | Harris, owner 12-09 | [A] |
| Two-note chords in the RH (a quick study with RH dyads, range a 10th) | ABRSM Jazz Piano G5 | [V-repo] |
| Range limit on the stimulus (4th, 6th, free) and call and response | ABRSM aural G1–G2; Trinity | [V-repo] |
| Develop a motif (2 bars → 6–8, 1 bar → 12–16) | Trinity G1–G8 motivic stimulus | [V-repo] |
| Continue in strict time without a pause | ABRSM quick study | [V-repo] |
| Chord-tone soloing, then chord-scale soloing (target practice) | Crook, *Ready, Aim, Improvise!* Book 2 | [V-web] titles only |
| Three outlines, chromatic approaches, passing tones | Ligon, *Connecting Chords with Linear Harmony* | [V-web] titles only; Harris's scale outlines are the verified equivalent |
| Four-note groupings (1–5, 5–9), permutations, inversions, pentatonics | Bergonzi, *Inside Improvisation* Vols 1–2 | [V-web] titles only; the 24 orders of 1-2-3-5 are already L3 vocabulary [A SPEC §5.4] |
| Order of topics: chord tones, then modes (modal), then blues, then ii–V–I | Aebersold Vols 1–3 | [V-repo RESEARCH §2] |
| Density contrast (dense and sparse bars), RH only dyads at 3rds or 6ths, block chords only, inversions only, arpeggios only, skip up and step down | **owner-named** | [A]; the nearest verified relatives are above; exercise designs from Crook, Ligon, Bergonzi: [U] |

### 5.3 Design: constraints are variation axes, drawn by the existing selector

1. **One table.** Add a class `constraint` to `VARIATION_AXES`, plus the held axes it builds: `texture` (block, arpeggio), `inversion`, `hand-interval` (dyads, now "RH interval"), `approach` (the duty, today held "licks carry it"). New ids: `density-contrast`, `interval-set`, `skip-step`. No second table.
2. **One selector.** `pickVariation` stays: least-used axis first, `VARY_GAP`, stacking (two from level 4, three from level 6, mirroring the canon-approval stack rule [A]). Changes: (a) stage takes become eligible visits; (b) a per-family share: Drills uses "straight at least every 3rd visit"; Improvisation uses "constrained at least 2 visits in 3" because the owner wants practice mainly on variety; (c) the stage's plain take stays the measured item (the frozen pass rule), the constraint take is a variation item with a suffixed id.
3. **Constraints are cards.** Each constraint is a `RULE_CARDS` entry (name en/he, how, pass share, check), so the debrief, the "why" line and the legend work as for every card. The 11 interval rules move into cards (the studio keeps using them through `isCardRule`): one rule engine for studio and stages.
4. **Per take and per session.** Per take: the draw is seeded by (item, visit, session) as `pickVariation` already does; the stage's `a|b` cards still rotate. Per session: each 30-minute session meets at least one density-contrast, one device duty and one texture or interval-set constraint where the level opens them (a sweep test, as for dynamics and licks, memory variation-layer-licks-dynamics). Lead rotation: the stage that did not lead last session leads (lead-rotation-rule; exceptions: a tempo build, a hierarchy gate).
5. **Device duty "every N bars".** N is a parameter, falling with level: 8 (L4–L5), 4 (L6), 2 (L7), every chord at 75 % (L8). Existing cards fix N at 4; a parameter replaces the constant in `perWindow`.
6. **Scale over the dominant.** Already rotating by tier. What is missing is the measure (colour coverage, D8): at least one colour note (the notes that set this scale apart from Mixolydian) in each dominant span of ≥ 2 beats. Rotation then tests the scale.
7. **No constraint changes a pass rule.** A constraint take has its own clean definition and XP; an item pass stays on plain takes. Owner question 2.

### 5.4 Constraint × level × measure

| Constraint | Opens | Draws (stack) | Measure | `stageMeasure` today? |
|---|---|---|---|---|
| Play / rest bars | L0 | 1 | bars silent as asked, phrase band | yes (0a `playRest`, `phrase`) |
| Steps only, thirds only, fourths only | L1 steps, L2 thirds, L3 fourths | 1 | share of linked moves (gap ≤ 1 beat) whose interval is in the set ≥ 85 % | **new**; code exists in `improvRules.checkRules` |
| Skip up, step down (or the reverse) | L2 | 1 | among moves that are a leap (≥ 3 semitones), share followed by a step (1–2) the opposite way ≥ 75 % (reverse: same up/down swapped) | **new**; closest is the studio `recover` |
| Density contrast, dense and sparse bars (1:1 at L2, 2:2 at L5, dense = unbroken eighths from L6) | L2 | 1; from L4 stacks | per-bar onset count; dense ≥ 7 onsets (L6+: ≥ 5 at L5), sparse ≤ 2; ≥ 75 % of bars in the right class | **new** (per-bar counts; `thinBars` is the floor only) |
| Arpeggios only (chord tones, quarters or eighths) | L3 | 1 | share of onsets that are chord tones ≥ 90 %, moves by the chord's own intervals | partly (chord tones on strong beats); **new** for all onsets |
| RH block chords only (triads at L4, 7ths at L6) | L4 | 1 | onsets with ≥ 3 simultaneous notes (±40 ms) that are chord pcs ≥ 85 %; voice-led | **new** (`topLine` collapses chords; the chord-set path in analyze.ts has the grading rule) |
| RH dyads in 3rds, 6ths | L4 3rds, L5 6ths, L6 4ths and mixed | 1; stacks with density at L6 | share of onsets that are 2 notes of the set interval ≥ 85 %, both in scale | **new**; generation exists (`dyads` on 5q) |
| Inversions only | L5 | 1 | lowest note of consecutive RH chords differs, all three positions used in a chorus | **new** |
| Device duty (chromatic note below a chord tone on the beat; enclosure; a lick), every N bars | L2 approach, L5 enclosure, L5 lick | 1–2 | `perWindow` hits per N-bar window ≥ the card's share | **yes** for N = 4 (cards); N as a parameter is new |
| Scale rotation visible | L4 | 1 | colour coverage per dominant and per I span (SPEC-RBI §5) | **new** (reuse `rotationMetrics`, rotation.ts) |
| Harris line (chord tones on beats, half-step rule) and Harris thirds | L5 (light), L6 | not stacked with a mode constraint (owner) | `harris` card; thirds: moves of 2 steps along the thought scale | card yes; thirds **new** |
| Pivot / arpeggio up, scale down | L7 | 1 | `pivot` card | yes |
| Four-note cell permutations (1-2-3-5 and others) | L7–L8 | 1 | cell recurrence in any order | **needs checking** before design [U] |

Rule of thumb for the first draw at each level: nothing that blocks reading the chart (density and intervals first), texture constraints only once the stage's plain take is passed (as the variation layer never touches acquisition).

## 6. Proposed changes (S ≤ 4 h, M 5–15 h, L > 15 h)

| # | Change | Size | Code touched |
|---|---|---|---|
| B1 | Fix rest bar vs thin bar: exempt a silent bar after a phrase end when `rest-bar` or `playRest` is in force; one test that replays a rest bar on 1a, 2b, 3a | S | `stageMeasure.ts` (thin bars, `StageGoal`), `stageGen.ts` (goal flag) |
| B2 | Decide minPerBar per level (D1) and write the table of §3.2 into `STAGE_LIMITS.byLevel`; npb, eighth share, gap measures; severity < 1 (shadow) first | M | `stageMeasure.ts` (`StageMeasure`, `stageFactors`, `stageChips`), `stageLadder.ts` (`minPerBar`) |
| B3 | Swing check (`feel`) on swing stages from L3, lower bound 1.3 only, shadow | S | `stageLadder.ts` checks, `stageMeasure.ts` |
| B4 | LH rhythm: a `StageLh` rhythm field (whole, half, Charleston, anticipation, pool); real bass line for `bassline`; 7f rootless voiced A/B alternating and voice-led; monotone LH role (I2) | M | `stageLadder.ts`, `stageGen.ts` `leftHand()` |
| B5 | LH onset match at ±¼ beat from L3 and a free-comp LH measure (positions per bar) | M | `analyze.ts` chord-set window, `stageMeasure.ts` (needs an LH line beside `stageLine`) |
| B6 | Colour coverage at stages, reusing `rotationMetrics` | M | `stageMeasure.ts`, `rotation.ts` (export), `stageGen.ts` goal (`colour` pcs per scale) |
| B7 | Blues and modal classifier replaces the name test (AUDIT item 2; makes density and colour comparable, I5) | S–M | `stageGen.ts`, `rotation.ts` `harmonyOf` |
| B8 | Subs: AUDIT items 1, 3, 4 plus the cap of §4, drop `gap = 1` | M | `rotation.ts` `insertSubs`, `stageGen.ts` |
| B9 | Re-level 6c trading fours to L8 (owner 12-13): change the `level` field only (ids stay); L6 keeps 5 stages, L8 gets 7; re-check the "4–7 stages a level" and ready-mark tests | S | `stageLadder.ts`, `tests/improvStages.test.ts` |
| B10 | New stages (append only): a modal tune (L4 or L5), AABA whole form (L5), ballad in tempo (L6), Coltrane and distant modulation (L8, AUDIT item 8) | M | `stageLadder.ts`, `standards.ts`, `stageGen.ts` |
| B11 | Constraint rotation: (a) port the 11 interval rules to cards plus skip-step and interval-set; (b) texture and dyad measures; (c) density-contrast measure; (d) device-duty N parameter; (e) stage takes become eligible visits, the 2-in-3 share, the per-session sweep test; (f) he and en names, legend, screenshots | L (a, b, c, d: M each; e: M; f: S) | `ruleCards.ts`, `improvRules.ts`, `variationAxes.ts`, `variation.ts`, `coach.ts`, `stageMeasure.ts`, `stageGen.ts`, tests |
| B12 | A light Harris intro stage at L5 (chord tones on the beat, the half-step rule on a ii–V–I, no modes) | M | `stageLadder.ts` (append), `harrisLines` |
| B13 | Principle sweep tests: no card demands what a stage measure faults (I1); every level has a density row and an LH row; no tempo target of a stage below the previous level's start | S | `tests/` |
| B14 | Spec text: bring §5.3 in line with the final table (3c, 5b, 7f, 6c, minPerBar) | S | `docs/SPEC-PRACTICE-BY-SUBAREA.md` |
| B15 | Calibrate B2, B3, B6, B11 constants on recorded takes (the owner's two accounts); decision before any pass effect | M | harness, owner decision |

**B11 status (built 2026-12-14, a–f).** Built: the interval, skip-step, density, texture, dyad, inversion, duty and colour constraints as rule cards; the `constraint` class in the one axis table; the shared selector now favours the weakest axis as well as the least used (Drills too); stage takes are eligible visits (1 constraint, 2 from L4, 3 from L6; 2 visits in 3 from L3; no combination twice in a row; the session's unmet slot first); constraint takes are their own items (`:con-<id>`), measured in shadow, never a factor or a pass; the entry names the round's rules and the debrief shows each with its result after a legend. Named TODO items, not built:

- **B11g Subdivision axis**: straight vs triplets, triplet fills, switching mid-phrase (L5); quarter-note triplets and double time (L7–8). Needs a triplet-grid onset measure (share of onsets on the ⅓-beat grid per marked span).
- **B11h Displacement**: phrase starts on beats 2, 3, the "and"s; phrase lengths 2, 3, 5 bars (measure from `phrases`).
- **B11i Register / range**: a marked octave band per chorus, or a climb across the chorus (line range per chorus).
- **B11j Accents and articulation**: accents on off-beats, ghosted notes (needs velocity per onset; MIDI only).
- **B11k Rhythmic motif kept, pitches new**: the onset pattern of bar 1 repeated with different pitches (rhythm-signature match per bar).
- **B11l 3-over-4** (L7–8): a three-beat grouping across the bar line (grouping period from onset accents).
- **B11m Duty-lick on coach takes**: the `duty-lick` constraint needs the learner's lick pool on the drill (`goal.improv.licks`); the coach's drills have no pool, so the selector offers it only where the screen added the pool. Wire the pool into the coach's stage drills.
- **B11n Tempo without a target ceiling** for improvisation stages (owner: the general tempo engine); `applyTake` still caps a stage at its target tempo.
- **B11o Lead rotation** across stages per session (lead-rotation-rule) is not part of B11e; check it on stage sessions.

**B10 status (built 2026-12-14, in part).** Built, appended: **4e** a modal tune at L4 (k-istage-60; the generic two-mode AABA in A and So What's changes, minor keys, the centre moving at the bridge) and **6f** a ballad in tempo at L6 (k-istage-61; Misty in major keys, My Funny Valentine in minor keys, one chorus, ♩56 → 72). Not built, because each would break the 4–7 stages a level rule (L5 and L8 already hold 7): the AABA whole form with its `form` check at L5 (L5 would hold 8), Coltrane changes and distant modulation at L8 (L8 would hold 9). Owner question: raise the cap, or place them elsewhere (proposal in the build report).

**B10 rest and B9 follow-up (built 2026-12-14, owner Q18 option B and Q20).** 7 stages a level kept. Appended: **6g** AABA, the whole form, at L6 (k-istage-62; rhythm changes, the whole form: I Got Rhythm, 1930, public domain; 1 chorus, ♩120 → 180) with a `form` check in SHADOW until 2027-01-08 (each 8-bar section kept: its time inside its own changes ≥ 75 % and its strong beats on chord tones ≥ 50 %; the bridge entry at bar 17 on a guide tone of the bridge's first chord, an anticipation counted); **8f** Distant keys at L8 (k-istage-63; Coltrane changes, giant-slow / coltrane-subs, alternating take by take with the half-step-up bridge form fast-aaba-cycle; changes only; no substitutions over the Coltrane takes). **6c** trading fours moved Beyond L8 (level 9, BEYOND_L8; id k-istage-35 kept; plays as L8 material); the level test's T7–T8 start stays 35 and proves none of 6c, 6f, 6g, 8f. Ballad takes (the standards group `ballad`: 6f, 8c) play LH long notes, whole notes up to L6 and half notes from L7, instead of the level's Charleston (LH_RHYTHM_BY_GROUP). No stride stage exists yet: 6c is the first improvisation stage Beyond L8.

Suggested order: B1, B13 (cheap, remove a trap), then B2 and B3 (shadow), B7, B8, B4, B6, B11a to d, B9, B12, B10, B5, B11e–f, B14, B15. One engine owner at a time; B11e touches coach.ts (the same file as the miss-drop and key-session work).

## 7. Owner questions (max 5, with a recommended default)

1. **Shadow or enforce?** New density, swing, LH-onset and colour measures change who passes a take. Default: **shadow** (severity under 1: shown in the debrief, never blocking) until the 2027-01-08 shadow review, then you decide per measure.
2. **Do constraint takes count toward the stage pass?** Default: **no**. The stage pass stays on plain takes (frozen rule); constraint takes give XP, evidence and their own marks, and make up two takes in three from L3.
3. **Trading fours and stride.** Default: move 6c to **L8** now and add stride as the first **Beyond L8** improvisation stage, as decided on 12-13.
4. **LH rhythm lag.** Default: the solo LH lags the comping area by two levels: half notes L3, Charleston L5, anticipation L6, rootless A/B L7, pattern pool L8. These are app choices without a board behind them.
5. **Density at the top.** Default: 1.75 notes a beat at L8 with tempo relief above ♩180 (about 7 eighths in a bar). Alternative: 1.5 so that bebop quarter-note and rest phrasing passes. Which feels like the target you want from an L8 player?

## 8. Needs checking (not used as a basis for any proposal)

- Crook *How to Improvise* and *Ready, Aim, Improvise!* Book 1: contents and the exact constraint exercises (only Book 2 "Target Practice" part headings seen).
- Ligon: the definition of the three outlines and the exercise order.
- Bergonzi: the exact exercise designs in Vols 1–2 (only section titles seen).
- Levine, *The Jazz Piano Book*: chapter numbers for voicings, and the exact So What voicing (stacked fourths with a major third on top is the common description; the app's 8b LH is three notes in fourths, no third).
- Aebersold: what each volume asks for beyond the order (Vols 1–3).
- Mantooth, *Voicings for Jazz Keyboard*, and the Berklee comping progression: only the title and chapters 1–3 surfaced earlier (canon-gap.md); the comping rhythm names (Charleston, anticipations, patterns by style) rest on CALIBRATION §3.14, which is itself "unanchored".
- Swing ratio against tempo (the ratio narrows as tempo rises): needed before a hard upper bound; the existing 1.3–3.2 band is a guess.
- Any density norm for jazz lines: no source found; §3.2 is a design choice calibrated on takes.
- ABRSM tempi: not set by any board (SPEC §5.1).

## Risk

- B2, B3, B5, B6 and B11 add faults to takes that pass today; shadow mode and B15 are the answer. Item ids stay (step ids are stage indexes), so passes survive.
- B9 and B10 change ladder composition: `tests/improvStages.test.ts` pins ready marks per key; run it in UTC and local time.
- B11e touches the shared coach; keep the Drills behaviour unchanged (straight every 3rd visit) behind a per-family parameter.
- The scratch replays behind I1, G1 and the LH numbers were run once and deleted; B13 turns them into permanent tests.
