# SPEC-PIANO-DEPTH · Group D — Comping; Solo piano (left-hand patterns, melody with chords); Improvisation (lines, vocabulary) (v1.2, 2026-12-15)

Doc status: approved draft — v1.2 (2026-12-15): Q2 answered by the owner (Solo + shared vocabulary, never the Comping level; a bass line: Solo + Time); v1.1 (2026-12-15) aligns group D with SPEC-SOLO-PIANO v0.4 and the owner's final definitions: Comping is two hands and jazz only (the classical lane and Q3 superseded), PD rags and stride scores are Repertoire examples and never Solo material, Q2 (comp-and-solo credit) reopened as an owner question; v1, the owner approved all defaults of §D8 on 2026-12-14; group D of SPEC-PIANO-DEPTH: the five sub-areas `comping`, `lefthand`, `melodychords`, `lines`, `vocabulary` on the 10-point template; the full pairwise table against every other piano sub-area and axis, with the load cost where known; docs only, no pass rule moved, 3 owner questions open (2026-12-14)

Docs only. This spec changes no app code and no other spec. The amendments it needs are listed in §9.

**Legend** (as SPEC-PEDAL):
- [V-web] read on the web in an earlier session and cited from the repo doc named; [V-repo] verified in a repo doc or measured by code (file named).
- [A] owner decision (memory or spec named). [I] app choice, no published source. [U] unverified: never a basis, never offered.
- **guess** = a number with a calibration plan (§D7.3). (g) = a publication year from general knowledge, to be checked against the Copyright Office record before a melody ships.

**Reads with:** SPEC-PIANO-DEPTH (frame), SPEC-PEDAL (model), SPEC-LEVELS-BY-COMBINATION (LBC, §2, §4.9, §6, §6A, §13a), SPEC-VARIATIONS v2 (VAR), SPEC-VARIATION-LOAD (VL), SPEC-VARIATION-STEPS incl. the improvisation pack (VS §8–§11), SPEC-PRACTICE-BY-SUBAREA (PBS §4–§5, Appendix B), CALIBRATION-PIANO-GRADES (CAL §3.14–3.18, §8), RESEARCH-JAZZ-STANDARD-LEVELS (RJS), REVIEW-IMPROV-LADDER-2026-12-13 (RIL), RESEARCH-CONCURRENT-AXES-2026-12-14 (RCA), AUDIT-AXIS-DEPTH-2026-12-14 (AAD), SPEC-AREA-MEASURE (AM §3.2, §3.5, §3.8), `src/engine/subAreas.ts`, `src/engine/drills/variationAxes.ts` (CONSTRAINTS, `conFits`).

---

## תקציר בעברית

- חמישה תת־תחומים: ליווי, דפוסי יד שמאל, מנגינה עם אקורדים, בניית קווים, אוצר מילים. לכל אחד: טווח רמות, טבלת רמות 0–8 ומעבר לה, סולם צעדים בתוך כל רמה, צירוף צירים, מדידה ושורת משוב, יצירות, היכן מוגש, פערי תוכן, מקורות ובדיקות.
- כללי המעבר קפואים. כל מדד חדש כאן הוא משוב בלבד או רישום ברקע.
- באלתור: הכלל בלבד עד רמה 2, הכלל ועוד ציר אחד ברמות 3–5, הכלל ועוד שניים מרמה 6.
- טבלת התאמה מלאה בין חמשת התת־תחומים לכל ציר ותת־תחום אחר בפסנתר, עם עלות העומס היכן שהיא ידועה.
- יד שמאל בבלדה: צלילים ארוכים (שלמים עד רמה 6, חצאים מרמה 7), כפי שאושר.
- מנגינות: רק סטנדרטים ברשות הציבור בארה״ב (עד 1930, כל אחד נבדק) או העלאות של המשתמש; אחרת אקורדים בלבד. אין מוזיקה שהלחנתי.
- 3 שאלות לבעלים, עם ברירת מחדל.

---

## 0. Summary

1. **Range.** `comping` gates from L2 (jazz only: no classical lane since 2026-12-15, SPEC-SOLO-PIANO v0.4 §0), `lefthand` from L0, `melodychords` from L2, `lines` from L0, `vocabulary` from L2 (subAreas.ts:90–94). All five run to L8 and have a beyond-Level-8 zone (LBC §13a: records, no rank).
2. **Level tables.** The own grade of each sub-area is its **material** (LBC §2.1: material-owned), unchanged from CAL §3.14–3.18 and PBS §5.3–§5.4, made concrete per level and joined with the per-part standard table of RJS §1.2. k_req follows LBC §2.2 (0 at L0–3, 1 at L4–7, 2 at L8); the improvisation cap follows VL §4.1 (rule only to L2, rule + 1 at L3–5, rule + 2 at L6–8).
3. **In-level ladders.** Every level of every sub-area has an ordered step list (§D1.3 … §D5.3). Each step names what changes and what opens the next.
4. **Combination.** One pairwise table (§D6) of the five rows against all 21 other piano sub-areas and axes the owner listed, plus the 5 × 5 block inside group D. Load costs are VL's priors (all **guess**) plus the **design ratios** the stage tempo targets already imply (§D6.3).
5. **Measurement.** The verdicts stay as built: `gradeComp` (compCaller.ts:175), the `keysDuo` chord sets, the stage measures (`stageMeasure`, PBS §5.2), `lickDetect`. New checks (voice-leading motion, doubled pitch class, melody on top, rhythm variety, the LH long note) are **feedback lines and shadow logs only**.
6. **Pieces.** Standards: changes for every tune; a **melody** only for the US-PD heads (published 1930 or earlier, each checked) and the user's own uploads (memory `jazz-standards-levels`, owner 12-13). Classical: PD pieces with left-hand textures (Alberti, waltz bass, broken chords) from the catalogue are Repertoire examples of the `lefthand` patterns; a PD melody the player realises over an LH pattern is Solo piano (SPEC-SOLO-PIANO v0.4 §1.4, §3.4), and there is no classical comping.
7. **Resolution gate.** No pass rule moves (memory `pass-rule-freeze`): item pass, RECORD_MIN, RECORD_SHARE, COMP_PASS, the stage pass, the lick match shares, the improvisation score rows of AM §3.5 stay frozen. Constraint takes stay in shadow until the 2027-01-08 review (owner Q12, 12-14). `churn.py` was not run (docs only, nothing in its scope changes).
8. **Learner-facing delta of what would be built:** about 14 new content steps (comping L3, L6 behind-a-soloist, unseen comp charts; LH ballad steps; PD-melody heads), the feedback lines, and the credit of comp-and-solo takes (Q2, reopened 2026-12-15). No level is harder than today.

---

## 1. Shared frame for group D

### 1.1 What "own grade", k and tempo mean here

- **Own grade (a).** All five are material-owned (LBC §2.1): g_s(L) is the content ladder; `gradeLevel` = the item's content tier (contentTier.ts). Levels below are the **as-built content tiers** (CAL §8.1); where PBS Appendix B shows a different v2 level the row says so, and **†** marks a T2 step awaiting the re-tier pass (PBS Appendix B legend).
- **Concurrent k (b).** For a material-owned sub-area every variation axis in the take counts toward k (LBC §2.2). k_req(L): 0 at L0–3, 1 at L4–7, 2 at L8; read only by R3 (`combo`) from L4. **Improvisation (`lines`, `vocabulary`):** the stage's own rule cards are "the rule"; every constraint (VS §9–§10, `CONSTRAINTS`) or expression / time axis beyond them counts toward k, inside VL §4.1's improvisation column: **rule only** at W 0–2, **rule + 1** at W 3–5, **rule + 2** at W 6–8 (the cap K), with k_req 1 at L4–7 and 2 at L8 (R3).
- **Tempo (c).** Textured material (comping, both Solo piano sub-areas): the tune's target × r(L) with L ≤ m + 2 (LBC §2.3; r = 1, 1, 1, 1, 1, 0.92, 0.83, 0.81, 0.80 for L0–L8). Improvisation: the stage's start → target band (PBS §5.3), **with no ceiling** (owner 12-13: improvisation keeps rising past the listed target, memory `improv-constraint-variety`). **Slow floor:** none required in group D (LBC §2.3: required only in Time); a ballad take at the Pulse slow floor may be one of the 3 records at L7–8 (LBC §4.9).

### 1.2 The four layers of an in-level ladder (as SPEC-PEDAL §5.1)

1. **Content steps** in a fixed order (this spec's ladders).
2. **Per item:** untimed first (memory `rubato-then-tempo`; never for a timed-only feel), then the one tempo engine (memory `tempo-step-inputs`, `miss-drop-by-severity`).
3. **Keys:** the item in the level's key set (K_H(L) for Solo piano, K_I(L) for Comping and Improvisation; PBS §4.2), required keys first.
4. **Combination** from L4: k_req mastered axes on a mastered base, started at `COMBO_START` × ρ̂ × base (VL §5).

**Order rule [I].** Step n + 1 of a level is not offered before step n has one clean take at its start tempo (as SPEC-PEDAL §5.4). Placement and the level test skip whole levels (VS §2.7). A learner clean on the first timed take at target finishes a step after its second session (VL §5.4; memory `heart-of-the-app`).

### 1.3 The roles (why some group D pairs never share a take)

RJS §1.1 splits a standard's performance into parts, each owned by one sub-area [A owner 12-13]:

| Role | Who plays what | Owning sub-area |
|---|---|---|
| **Band role** | LH (or both hands) comps behind a soloist or a melody played by someone else; no bass when a bass is present | `comping` |
| **Solo-piano role** | the LH carries the bass and harmony alone | `lefthand` |
| **Head** | melody on top, harmony under it, one player | `melodychords` |
| **Solo** | the improvised line, the LH in its stage role | `lines` (licks in it: `vocabulary`) |

A take is in **one** role for each hand. That is the reason behind every ✗ inside the group D block of §D6.

---

## D1. Comping (`comping`)

### D1.1 Range

- **First gate:** L2 in a jazz or pop focus. **No classical gate** (owner 2026-12-15: Comping is two hands and jazz only, SPEC-SOLO-PIANO v0.4 §0; `firstClassical`, subAreas.ts:90, is removed by SPEC-TRACKS).
- **Last level:** L8. **Beyond L8:** organ comping (`k-organ-4…11`), comping with substitutes (`k-sharm-30`), triad-pair comping (`k-tpair-12`), side-slip comping (`k-reharm-21`), ballad comping with the brothers (`k-ctx-13`), free comping at ♩240+.
- Below the first gate: no comping content (L0–1); the LH under improvisation stages is the `lines` item's own part (§1.3).

### D1.2 Level table L0–L8 + beyond

| L | (a) own grade: new at this level (cumulative) | k_req · cap | (c) fast / slow | Source |
|---|---|---|---|---|
| 0–1 | none | — | — | no board [V-repo CAL §2] |
| **2** | **gate (jazz/pop):** LH root + RH triad in half notes (`k-first-11`); pop patterns (`k-pop-1/2`); bossa basic (`k-brazil-1…4`†); gospel plagal (`k-gospel-1…4`†); montuno basic (`k-montuno-1/2/19`†); soul-jazz blues (`k-souljazz-1`†) | 0 · 1 | item target ×1 · — | CAL §3.14 "unanchored gate" [V-repo]; RJS §1.2 L2 root + triad / root–7th [A] |
| 3 | 3-note shells on ii–V–I, whole then half notes; **Charleston** and reverse Charleston on shells (`k-comp-1/2`, tier 3 as built; v2 L4) | 0 · 2 | ×1 · — | Levine *Jazz Piano Book* ch. 3 shells [V-repo RJS]; CAL §3.14 L3–4 unanchored |
| 4 | shells + one colour tone (9 or 13, by the dominant rule); the anticipation (the "and" of 4); bossa pattern on a 16-bar form; rootless rhythms (`k-comp-6`); comping rhythms on standards (`voicings-11`) | **1** · 3 | ×1 · — | RJS §1.2 L4 [A, I]; canon `dominant-tensions-2026-12-08` [A] |
| 5 | **rootless A/B alternating** on 4th motion; iiø–V7♭9 into minor; **free comping by rule** (`k-comp-7`); a lead-sheet chart at sight | 1 · 3 | ×0.92 · — | RCM L5 lead-sheet option [V-repo CAL §3.14]; owner A/B rule (canon-piano Q5) [A]; Levine ch. 7 [V-repo RJS] |
| 6 | **comp a whole chorus** of a standard with the band; **behind a soloist** (a line the comper did not play); comping on the upbeats (`k-harrisline-8`); organ pads (`k-organ-1`) | 1 · 3 | ×0.83 · — | Louisville audition: 1 chorus of comping; DePaul: 2 choruses [V-repo RJS §1.2]; ABRSM Jazz Performance G6 "comping voicing" with a band [V-repo CAL §3.14] |
| 7 | **two-hand voicings** (Harris A: LH 3-7 / RH 9-5-1; B: LH 7-3 / RH 13-9-5; m7 own shapes); drop 2; **So What / quartal** on modal tunes (`k-reharm-5`); comp a tune's head (`k-tune-1…3`); key-change forms | 1 · 3 | ×0.81 · ballad at the Pulse slow floor may be 1 of 3 records | owner canon Q5 and m7 shapes [A]; Levine ch. 12–13 [V-repo RJS]; ABRSM Perf G7 [V-repo] |
| 8 | **free comping**: the rhythm pattern varies per chorus, density and register answer the line; band styles at L8 (`k-montuno-10…12`, `k-brazil-14`, `k-gospel-13/14`); brothers comping (`k-ctx-3`); comp a head at tempo (`k-tune-4/5`) | **2** · 4 | ×0.80 · as L7 | RJS §1.2 L8 [A]; ABRSM Perf G8 [V-repo] |
| 8+ | beyond-zone records (LBC §13a): the 8+ steps of §D1.1; k = 2 at higher tempo ratios; k = 3 only once D-T10 shows material that holds it | 2 (3 later) · 4 | ×0.80 | RCA ceiling 3–4 |

**Classical focus: superseded 2026-12-15.** Comping is jazz only (SPEC-SOLO-PIANO v0.4 §0). The lane below is kept as a record; its material (accompaniment patterns under a PD melody's chords, no figured bass) is Solo piano realisation: the patterns SOLO §3.3, the melodies §3.4, the credit §5.4. *Former text:* L5 = an accompaniment pattern under a PD melody's chords read from symbols (block → broken → Alberti → waltz), RCM L5 lead-sheet realisation [V-repo]; L6–8 = the same with secondary dominants and a key change, plus the classical cadence formulas already in `connect`. **No figured bass** (owner canon Q1: rule of the octave as a written progression only). Trinity Piano Accompanying G5–8 stays [U] (CAL §2) and is not a basis. See Q3.

**Monotonic** (LBC §2.5): voicing, rhythm and form scope only grow; k_req and r are non-decreasing; no slow floor. Test D-T1.

### D1.3 In-level ladder

**Dimensions a comping step moves** (easier → harder):

| Dim | Ladder | Why harder |
|---|---|---|
| **V voicing** | root + triad → 3-note shell → shell + colour → rootless A/B → two-hand A/B → drop 2 / quartal | more voices placed per attack; the A/B alternation must be chosen |
| **R rhythm** | whole/half notes → Charleston → reverse / beat 3 → anticipation (sounds the next chord) → Red Garland → two-bar cells → free (varied per chorus) | off-beat attacks; anticipations change the chord early |
| **F form** | a 4-bar ii–V–I loop → 12-bar blues → 16-bar → 32-bar AABA → key-change form | harmonic memory over longer spans |
| **C context** | alone with a click → with the band (bass, drums) → behind a soloist line → under a melody (head) | the comper must not collide with another line |
| **S chart** | voicings drawn → symbols only → an unseen chart | the voicing must be built from the symbol at tempo |
| **T tempo / A axes** | untimed → start → the level's target ×r(L) → + k_req axes | as every item |

**Steps (ids exist ✓, or are proposals; one id = one tier).** The Siskind "Basie" and "push-off" rhythms stay hidden (compCaller.ts:12, not sourced as placements).

| L | Step | Moves | Id (tier) |
|---|---|---|---|
| 2 | C2.1 LH root, RH triad, half notes on I–IV–V | V root+triad, R half | `k-first-11` ✓ (2) |
| 2 | C2.2 pop and rock patterns | R pattern | `k-pop-1/2` ✓ (2) |
| 2 | C2.3 bossa basic, straight 8ths | R pattern, style | `k-brazil-1…4` ✓† |
| 2 | C2.4 gospel plagal moves | V slash triads (doubling allowed at T0–T2, memory `voice-leading-default`) | `k-gospel-1…4` ✓† |
| 2 | C2.5 montuno basic | R 8ths | `k-montuno-1/2/19` ✓† (pitches: §D1.8 gap) |
| 2 | C2.6 soul-jazz blues | F blues | `k-souljazz-1` ✓† |
| 3 | C3.1 shells on a ii–V–I loop, whole then half notes | V shell | `k-comp-2` ✓ (3) |
| 3 | C3.2 Charleston on shells | R Charleston | `k-comp-1` ✓ (3) |
| 3 | C3.3 reverse Charleston and beat 3, called a bar ahead | R pool of 3 | **new** `k-comp-9` (3) (Comp Caller's level 1–2 pool as a drill) |
| 3 | C3.4 Charleston on a 12-bar blues | F blues | **new** `k-comp-10` (3) |
| 4 | C4.1 shells + one colour tone (9 on major-target V, ♭9 ♭13 into minor) | V colour | **new** `k-comp-11` (4) |
| 4 | C4.2 anticipation on the "and" of 4 | R anticipation | `k-comp-6` ✓ (4) |
| 4 | C4.3 bossa pattern on a 16-bar form | F 16, style | `k-brazil-5…7` ✓ |
| 4 | C4.4 comping rhythms on a 32-bar standard's changes | F 32 | `voicings-11` ✓ |
| 4 | C4.5 any C4.x + 1 mastered axis (`balance top`, `click 24`, `artic`) at ×1 | A | combination (R3) |
| 5 | C5.1 rootless A/B on ii–V–I, alternating | V rootless | **new** `k-comp-12` (5) (`voicings` rootless generator, A/B rule) |
| 5 | C5.2 rootless on minor iiø–V7♭9–i and a blues | V, F | `voicings-14` ✓ |
| 5 | C5.3 free comping by rule (rhythm pool, no two bars alike in a row) | R free | `k-comp-7` ✓ |
| 5 | C5.4 an unseen 16-bar chart, symbols only, 30 s look | S unseen | **new** `k-comp-13` (5) (chart generator of PBS §5.5 W1) |
| 5 | C5.5 + 1 axis at ×0.92 | A | combination |
| 6 | C6.1 a whole chorus of a standard with bass and drums | C band | `k-tune` chart + band (new row `k-comp-14`, 6) |
| 6 | C6.2 behind a soloist: the app plays a **rule-generated** line (`harrisLines.ts` model lines) or the learner's own recorded take | C soloist | **new** `k-comp-15` (6) |
| 6 | C6.3 comping on the upbeats | R off-beat | `k-harrisline-8` ✓ |
| 6 | C6.4 organ pads, walking LH | style | `k-organ-1` ✓ |
| 6 | C6.5 + 1 axis at ×0.83 | A | combination |
| 7 | C7.1 two-hand A/B on ii–V–I, alternating | V two-hand | `voicings` two-hand rows (re-tier check) / **new** `k-comp-16` (7) |
| 7 | C7.2 drop 2 on a 32-bar form | V drop 2 | **new** `k-comp-17` (7) |
| 7 | C7.3 So What / quartal on a modal tune | V quartal | `k-reharm-5` ✓ |
| 7 | C7.4 comp under a tune's head (PD head or the learner's upload) | C head | `k-tune-1…3` ✓ |
| 7 | C7.5 + 1 axis at ×0.81 | A | combination |
| 8 | C8.1 free comping: a new rhythm cell set each chorus, behind a soloist | R free, C soloist | `k-comp-15` at tier 8 option |
| 8 | C8.2 band styles at tempo | style | `k-montuno-10…12`, `k-brazil-14`, `k-gospel-13/14` ✓ |
| 8 | C8.3 brothers comping | V | `k-ctx-3` ✓ |
| 8 | C8.4 + 2 axes at ×0.80 | A | combination |

### D1.4 Combination

- **Axes that combine** (detail and every ✗ in §D6): `loud`, `loud-shape` (≥ 6 chord attacks), `balance top` (L3), `artic` (short stabs vs held, L4), `pedal` (straight / ballad only, L4), `click`, `slow` (ballad), `swing` only on running-8th comp patterns.
- **Conflicts:** beat-tied `accent` patterns (the comp rhythm already is the emphasis pattern); `place` (improvisation-only in v1, VS Q4); `artic-shape`; pedal × swing.
- **Load:** VL priors; the comp-and-solo design ratio 0.83–0.88 (§D6.3).
- **Improvisation constraints that use it:** none directly. A comp-and-solo stage (6e, 7f) is a `lines` take whose LH part is comping material; by the owner's 2026-12-15 definitions an LH under an RH line is Solo piano, not Comping (Q2, reopened, for the credit).

### D1.5 Measurement and feedback

**Verdict (built, frozen):** `gradeComp` (compCaller.ts:175): an attack is `ok` when it lands within `COMP_WIN` = 0.2 beat of a called hit and its 3rd and 7th sound (MIDI); `score` = 100 × (ok − 0.5 × extras) ÷ hits; pass `COMP_PASS` (frozen). Drill steps keep the `keysDuo` chord-set grading (pitch classes; onset within ½ beat or half the gap; AM §3.2 timing row for the item's tier). The band condition (AM §3.8) stays.

**Feedback-only measures (new, shadow, never a verdict):**

| Measure | How | Line when it fails |
|---|---|---|
| `vl-leap` | top-voice motion between consecutive chords > 2 semitones where a ≤ 2 voicing existed (memory `voice-leading-default`) | "Bar 5: the top voice jumped a 5th. Keep the common tone and move by a step." / "תיבה 5: הקול העליון קפץ קווינטה. השאירו את הצליל המשותף וזוזו בצעד." |
| `ab-same` | two A (or two B) forms in a row on 4th motion (owner A/B rule) | "ii–V in bar 3 used A twice: alternate A and B." / "ב־ii–V בתיבה 3 השתמשתם פעמיים ב־A: החליפו בין A ל־B." |
| `doubled` | a pitch class twice in one voicing at T3+ (beginner exception T0–T2) | "Bar 2: the 3rd is in both hands. Play the 9 in its place." / "תיבה 2: הטרצה בשתי הידיים. נגנו במקומה את ה־9." |
| `rhythm-same` (L5+ free) | the same rhythm cell in ≥ 4 bars in a row | "Same rhythm for 6 bars (aim: vary every 2–4 bars)." / "אותו מקצב 6 תיבות (יעד: לשנות כל 2–4 תיבות)." |
| `late` / `early` | mean signed offset of `ok` attacks | "Comping 70 ms late on average (aim within 50 ms): place the chord with the click." / "הליווי מאחר ב־70 מ״ש בממוצע (יעד עד 50 מ״ש): הניחו את האקורד עם הקליק." |
| `missing-3-7` (built) | the attack missed the 3rd or 7th | "Bar 4, G7: no B. Every comp chord needs its 3rd and 7th." / "תיבה 4, G7: אין B. בכל אקורד ליווי צריך טרצה וספטימה." |
| met | — | "Comping clean on 31 of 32 hits. Counts for <bdi>Comping</bdi>." / "ליווי נקי ב־31 מתוך 32 נקישות. נספר עבור <bdi>Comping</bdi>." |

- The 50 ms aim restates `COMP_WIN` at the take's tempo (0.2 beat at ♩240 = 50 ms); the line computes it from the tempo, never a fixed number.
- **Responsiveness to the soloist (L8)** is [U] as a measure (no validated metric). Not graded; the L8 row is met by C8.1's variety and the soloist context.
- **Mic:** rhythm only (onsets), as `gradeComp` already does; R3 waived for mic (LBC R3).

### D1.6 Pieces

- **Standards (changes):** every `standards.ts` chart. Comping a chorus of a standard is the Comping part of the standard's per-part vector (RJS §1.1 [A]); the key set is K_T(Technique) ∩ K_I (RJS §1.4).
- **Heads to comp under (C7.4):** only the US-PD heads, each checked against period sheet music before it is served (RJS §4: e.g. Bye Bye Blackbird 1926 (g), Ain't Misbehavin' 1929 (g), Honeysuckle Rose 1929 (g), I Got Rhythm 1930, Sweet Georgia Brown 1925 (g), Body and Soul 1930 (g)), or the learner's own upload.
- **Piece variants:** none new. LBC §6.2's variants credit Touch and Time; a comping chorus is not an axis.
- **Piece coach:** does not coach comping (no score to coach). The "Perform the standard" composite (RJS §1.3 item 5) credits its comping chorus to Comping.
- **Classical:** none (Comping is jazz only since 2026-12-15). The former classical-focus content (accompaniment under PD hymn and folk tunes' chords) is Solo piano realisation (SPEC-SOLO-PIANO v0.4 §3.4).

### D1.7 Where it is served

| Module | Comping |
|---|---|
| By key | yes, K_I(L) (key-based); the step's chart transposed to K |
| By topic | Comping tree (PBS Appendix B), the §D1.3 order |
| Daily workout | the jazz/pop focus share (no classical share) |
| Path | the comping nodes of the jazz and pop courses |
| Level test | whole levels, plain takes, no combinations (VS §2.7) |
| Rounds | cold takes as AM §2.4; one take with the band when the route exists (AM §3.8); a round at t ≥ 4 may draw a mastered combination item (LBC R3) |
| Improvisation closer | no (the closer is a `lines` stage) |
| Games | Comp Caller stays a game: it never ticks Path (memory `zoomout-decisions`) |

### D1.8 Content gaps

| Gap | Fill (verified, PD, no composed music) |
|---|---|
| L3 has 2 steps as built; v2 levels show none (all † at L2) | C3.3, C3.4 from the existing Comp Caller rhythms (sourced: Charleston, reverse, beat 3) |
| behind a soloist (L6) | rule-generated lines (`harrisLines.ts`) or the learner's own take; never a composed solo |
| unseen chart (L5) | PBS §5.5 W1 chart generator (Trinity chord lists) |
| montuno / guajeo pitches | [U] until checked against published pedagogy (memory `harris-answers-2026-11-23`); the steps stay as built, the copy names no tradition claim |
| Basie / push-off rhythms | held [U] (compCaller.ts:12) |
| classical accompaniment L5–8 | withdrawn 2026-12-15 (Comping is jazz only); the material is Solo piano (SOLO v0.4 §3.3–§3.4) |
| comping in 5/4 or 7/4 | none; not offered (§D6 `oddmeter` △) |

### D1.9 Sources

CAL §3.14 (ABRSM Jazz G1–5 none, Jazz Performance G6–8 comping voicing, RCM lead-sheet L5) [V-repo]; RJS §1.2 (Louisville, DePaul, Levine ch. 3, 7, 12–13) [V-repo]; owner Harris voicings and A/B rule (memory `canon-piano-decisions`) [A]; dominant tensions (memory `dominant-tensions-2026-12-08`, Berklee via Nettles & Graf) [A]; voice leading (memory `voice-leading-default`) [A]; Comp Caller rhythms: Charleston, reverse, beat 3, Red Garland, anticipation as standard pedagogy, lead-in per Siskind (compCaller.ts header) [V-repo]; L2 Latin/gospel order [I].

### D1.10 Tests and sims

| # | File | Proves |
|---|---|---|
| D-T1 | `tests/groupDLevels.test.ts` | §D1.2–§D5.2 as data: scope monotone, k_req and r per LBC, no classical gate |
| D-C1 | `tests/compingLadder.test.ts` | §D1.3 order: one tier per id; step n + 1 only after step n's first clean take; every gating level 2–8 has ≥ 2 steps after the new ids land |
| D-C2 | `tests/compingFeedback.test.ts` | each §D1.5 line from synthetic takes (leap, A/B repeat, doubled 3rd, late), the frozen `gradeComp` verdict unchanged on every existing fixture |
| D-C3 | `tests/compingLearner.sim.test.ts` | a strong player finishes a level's steps in 2 sessions; a learner who always plays A forms is named `ab-same` in ≥ 95 % of flagged takes; mic learners get no R3 |

---

## D2. Solo piano · left-hand patterns (`lefthand`)

### D2.1 Range

- **First gate:** L0 (subAreas.ts:91). No board grades LH patterns on their own (CAL §3.15 "unanchored"); they live inside pieces (ABRSM / Trinity) and jazz arrangements.
- **Last level:** L8. **Beyond L8:** stride at tempo on standards (`accomp-12…17`), walking and 10ths through cadences (`k-cadlib-11/13/19`), two-feel and 10ths together (`k-reharm-7`), stride as an improvisation LH (owner 12-13: stride and trading fours at the top or beyond L8).

### D2.2 Level table

| L | (a) own grade | k_req · cap | (c) | Source |
|---|---|---|---|---|
| 0 | root once a chord in the bass register, whole notes (`k-lh-1`) | 0 · 1 | ×1 · — | CAL §3.15 L0 [V-repo]; RJS L0 [A] |
| 1 | root–5th / root–octave; shells (`k-lh-2/3`); **Alberti** on I–V (`accomp-1`) | 0 · 1 | ×1 · — | Alberti pieces about G1–G3 [U, CAL]; PD sonatinas carry it (Kuhlau Op. 20/1, catalogue rows 46, 56) |
| 2 | walking roots in half notes; root–7th on 1 and 3 (`k-lh-4…6`†); waltz bass (oom-pah-pah) | 0 · 1 | ×1 · — | RJS L2 [A]; waltz bass in PD dances (Schubert Ländler, catalogue) [I as a level claim] |
| 3 | 3–7 shells under a melody; boogie basic 8ths (`k-nola-3`, tier 2 → 3 re-tier check); Alberti through a progression (`accomp-5`, 3) | 0 · 2 | ×1 · — | Levine ch. 3 [V-repo RJS] |
| 4 | **octave stride** (`accomp-3`, `k-nola-1/2`, CAL move to L4); boogie walking line (`k-nola-5`); walking roots on a blues; shells + colour (`k-lh-7/8`) | 1 · 3 | ×1 · — | CAL §8.3 moves [V-repo]; Levine ch. 5 [V-repo RJS] |
| 5 | **shell-stride** (root on 1 and 3, shell on 2 and 4); walking through changes (`accomp-6/7`, `k-lh-9`) | 1 · 3 | ×0.92 · — | Levine ch. 17 [V-repo RJS]; RJS L5 [I] |
| 6 | **ballad LH long notes, whole notes** (owner Q20: the exception for ballads); walking 10ths in a ballad; stride with 10ths (`accomp-4`, CAL L6); walking + 10ths through ii–V (`k-cadlib-7`); boogie at tempo (`k-nola-8`) | 1 · 3 | ×0.83 · — | owner Q20 2026-12-14 [A]; CAL §3.15 [V-repo] |
| 7 | **ballad LH half notes** (Q20, from L7); walking bass in quarters through the changes; stride tenths (`k-nola-4`, CAL L7); ballad 10ths through a tune (`k-gig-2`); `k-lh-10` | 1 · 3 | ×0.81 · ballad at the slow floor may be 1 of 3 records | owner Q20 [A]; RJS L7 [A] |
| 8 | stride with 10ths on standards in all keys (`accomp-11`); broken tenths; Bud Powell shells | 2 · 4 | ×0.80 · as L7 | CAL §3.15 L7–8 [V-repo]; Levine ch. 17 [V-repo RJS] |
| 8+ | records (LBC §13a) on the §D2.1 steps | 2 · 4 | ×0.80 | — |

**Ballad lane (owner Q20).** On every ballad take (standards group `ballad`: 6f Misty / My Funny Valentine changes, 8c, and any ballad standard), the LH plays long notes (whole notes up to L6, half notes from L7; `LH_RHYTHM_BY_GROUP`, RIL B10 status) **instead of** the level's Charleston. It is the `lefthand` ladder's lane, not a downgrade: the demand is the held bass under a moving line, the voicing from the level's row, and from L4 the legato pedal (§D6).

### D2.3 In-level ladder

| Dim | Ladder |
|---|---|
| **P pattern** | held root → root–5th / octave → shell → Alberti / broken → walking (half → quarter) → boogie 8ths → stride (octave → shell → 10ths) |
| **R register span** | within an octave → an octave leap per beat (stride) → a 10th (stretch or broken) |
| **H harmony** | one chord → I–V → a progression → a blues → a 32-bar form with key changes |
| **M right hand** | LH alone → + RH melody notes on 1 → + RH melody (PD) → + RH improvised line (a `lines` stage) |
| **T / A** | tempo, then axes |

| L | Steps in order (id) |
|---|---|
| 0 | LH0.1 root once a chord, whole notes (`k-lh-1` ✓); LH0.2 the same under an RH melody of a PD tune (Saints) (**new** `k-lh-18`, 0) |
| 1 | LH1.1 root–5th / octave (`k-lh-2` ✓); LH1.2 shells (`k-lh-3` ✓); LH1.3 Alberti on I–V (`accomp-1` ✓) |
| 2 | LH2.1 walking roots, half notes (`k-lh-4` ✓†); LH2.2 root–7th on 1 and 3 (`k-lh-5/6` ✓†); LH2.3 waltz bass on I–IV–V (**new** `accomp-19`, 2) |
| 3 | LH3.1 3–7 shells under a melody (**new** `k-lh-19`, 3); LH3.2 Alberti through a progression (`accomp-5` ✓); LH3.3 boogie 8ths (`k-nola-3`, re-tier) |
| 4 | LH4.1 octave stride (`accomp-3`, `k-nola-1/2` ✓); LH4.2 boogie walking line (`k-nola-5` ✓); LH4.3 shells + colour (`k-lh-7/8` ✓); LH4.4 + 1 axis (`balance rh-over` or a `loud-shape`) at ×1 |
| 5 | LH5.1 shell-stride (**new** `k-nola-10`, 5); LH5.2 walking through changes (`accomp-6/7` ✓, `k-lh-9` ✓); LH5.3 + 1 axis at ×0.92 |
| 6 | LH6.1 ballad long notes, whole notes, legato pedal optional (**new** `k-lh-20`, 6); LH6.2 walking 10ths ballad / stride 10ths (`accomp-4` ✓); LH6.3 walking + 10ths through ii–V (`k-cadlib-7` ✓); LH6.4 + 1 axis at ×0.83 |
| 7 | LH7.1 ballad long notes, half notes (`k-lh-20` tier-7 option); LH7.2 walking quarters through a form (`accomp-9/10` ✓); LH7.3 stride tenths (`k-nola-4` ✓); LH7.4 ballad 10ths through a tune (`k-gig-2` ✓, `k-lh-10` ✓); LH7.5 + 1 axis at ×0.81 |
| 8 | LH8.1 stride with 10ths, all keys (`accomp-11` ✓); LH8.2 broken tenths (**new** option of `accomp-11`); LH8.3 + 2 axes at ×0.80 |

### D2.4 Combination

- **Combines:** `loud`, `loud-shape`, `accent` (`beat-1`, `group-first` on Alberti; L0–L2 by VAR), `artic` (legato Alberti, detached stride bass), `artic-shape` (L5), `balance rh-over` (only when the item has an RH part), `pedal` (Alberti / ballad / waltz, not stride, boogie or walking), `click 24` (stride), `swing` (boogie 8ths only), `slow` (ballad).
- **Conflicts:** `place` (v1), `hand-split`, pedal on swung or detached patterns.
- **Improvisation constraints:** none; the LH under a `lines` stage is that stage's part (§1.3), and the 6f ballad stage uses this ladder's long-note lane.

### D2.5 Measurement and feedback

- **Verdict (built, frozen):** the drill's notes and timing (AM §3.2 row for the item's tier); stages grade the LH as chord sets (pitch classes, onset within ½ beat; RIL D5).
- **Feedback-only (new, shadow):**

| Measure | Line |
|---|---|
| `lh-short` (ballad lane): a held note released before 75 % of its written value (**guess**) | "Bar 3: the bass let go after 1 beat (aim: hold it 4). Keep the long note under the melody." / "תיבה 3: הבס שוחרר אחרי פעמה (יעד: להחזיק 4). השאירו את הצליל הארוך מתחת למנגינה." |
| `stride-miss`: the bass note on 1 or 3 wrong or late > ⅛ beat | "Stride bass late on beat 3 in 5 bars (aim within ⅛ beat): reach down early, on beat 2's release." / "בס הסטרייד מאחר בפעמה 3 ב־5 תיבות (יעד עד ⅛ פעמה): רדו מוקדם, כשמשחררים את פעמה 2." |
| `walk-gap`: a walking quarter missing or a non-chord tone on beat 1 | "Bar 6: beat 1 was not a chord tone. Land on the root or 3rd at each change." / "תיבה 6: בפעמה 1 לא היה צליל אקורד. נחתו על השורש או הטרצה בכל החלפה." |
| `alberti-even`: velocity spread of the inner repeated note > the device's 15-point band | "Alberti uneven: the thumb note louder than the others. Keep it light." / "האלברטי לא אחיד: צליל האגודל חזק מהשאר. השאירו אותו קל." |
| met | "Left hand clean in 16 of 16 bars. Counts for <bdi>Solo piano</bdi>." / "יד שמאל נקייה ב־16 מתוך 16 תיבות. נספר עבור <bdi>Solo piano</bdi>." |

### D2.6 Pieces

- **Classical (PD, catalogue):** Alberti — Kuhlau Sonatina Op. 20/1 (rows 46, 56), Clementi Op. 36 (catalogue); waltz bass — Schubert Ländler and Chopin waltzes (catalogue); broken-chord LH — Burgmüller Op. 100 (rows 21, 47–49). The piece coach coaches the LH as part of the score (unchanged). These are Repertoire examples of the patterns: a piece run credits Repertoire and Touch only, never Solo (SPEC-SOLO-PIANO v0.4 §1.4). LBC §6.3 already lists V-bal on Alberti.
- **Jazz (Repertoire examples, not Solo material; SPEC-SOLO-PIANO v0.4 §1.4):** PD rags (Joplin, catalogue) show the stride and ragtime LH. A run of a written rag or stride score credits Repertoire only (a piece in the jazz / ragtime column), never `lefthand`; only an LH the player realises from the chords writes Solo evidence. James P. Johnson *Carolina Shout* and Waller *Handful of Keys* are (g) 1925 / 1929 and need the record check before any score is imported.
- **Standards:** the solo-piano LH under a PD head (melodychords) or under a solo (lines); the standard's LH part per RJS §1.1.
- **Piece variant (proposal, amendment §9):** **V-LH** "another left hand" on a learned lead-sheet tune only: the same chords with the next pattern of §D2.3 (shells → shell-stride → walking → 10ths). Credits Solo piano · left hand at the pattern's tier. Not on classical scores (the written LH is the piece).

### D2.7 Where it is served

By key (K_H(L)), By topic (Solo piano tree), daily workout (jazz/pop solo share; classical through pieces), Path, level test (plain), rounds (cold takes; R3 from L4). The 6f / 8c ballad stages exercise the ballad lane inside Improvisation.

### D2.8 Content gaps

| Gap | Fill |
|---|---|
| LH under a melody at L0, L3 | PD melodies only (Saints; RJS §4 PD heads, each checked) — `k-lh-18`, `k-lh-19` |
| waltz bass | generated from chords (texture only, as SPEC-PEDAL §5.3's rule) — `accomp-19` |
| shell-stride | generated texture — `k-nola-10` |
| ballad lane as a drill | `k-lh-20` on the ballad charts' changes (Misty / My Funny Valentine as changes only; Georgia 1930, Star Dust 1929 (g) as PD heads after the check) |
| LH in odd meters | none; not offered |
| stride PD scores (Repertoire examples only, SOLO v0.4 §1.4) | Joplin in the catalogue; Johnson / Waller after the (g) check; they credit Repertoire, not `lefthand` |

### D2.9 Sources

CAL §3.15, §8.3 [V-repo]; RJS §1.2 LH column (Levine ch. 3, 5, 17) [V-repo]; owner Q20 2026-12-14 ballad LH [A]; owner 12-13 stride beyond L8 [A]; CLASSICAL-CATALOGUE rows [V-repo, levels as there]; waltz bass L2 and Alberti L1 as levels [I].

### D2.10 Tests

| # | Proves |
|---|---|
| D-L1 `tests/lhLadder.test.ts` | §D2.3 order and tiers; the ballad lane (whole notes ≤ L6, half notes ≥ L7) read from `LH_RHYTHM_BY_GROUP`, one table |
| D-L2 `tests/lhFeedback.test.ts` | `lh-short` fires only in the ballad lane and only before 75 % of the value; stride and walk lines; verdict unchanged |
| D-L3 `tests/lhPdMelody.test.ts` | every RH melody under a `lefthand` step is PD-checked or a user upload (no generated melody) |

---

## D3. Solo piano · melody with chords (`melodychords`)

### D3.1 Range

- **First gate:** L2 (subAreas.ts:92). ABRSM G1–G2 pieces are melody + bass [V-repo CAL §3.16]; ABRSM Jazz G1–5 written arrangements; RCM lead-sheet option L5 [V-repo].
- **Last:** L8 (chord-melody arrangement, locked hands, from memory). **Beyond:** `k-tex-10…20`, `k-harm-5…12`, stride under an RH melody (`accomp-18`), planing (`k-reharm-18`), melody on its triad (`k-tpair-10`).

### D3.2 Level table

| L | (a) own grade | k_req · cap | (c) | Source |
|---|---|---|---|---|
| 2 | **gate:** melody + one bass note per chord (`k-tex-1`†), swing 8ths in the melody where the tune swings | 0 · 1 | ×1 · — | CAL §3.16 [V-repo]; RJS L2 [A] |
| 3 | melody over LH 3–7 shells; small rhythmic liberties (anticipation, a delayed entry) | 0 · 2 | ×1 · — | LCM G3–4 embellishments [V-repo RJS]; Levine ch. 3 |
| 4 | melody + bass shells (`k-tex-2`); **fills in the melody's rests**; a turnaround tag ending | 1 · 3 | ×1 · — | LCM G3–4 [V-repo RJS]; ending [I] |
| 5 | triads under the melody (`k-tex-3/4`); melody over shell-stride; **a lead sheet at sight** | 1 · 3 | ×0.92 · — | RCM L5 lead-sheet [V-repo CAL]; RJS L5 |
| 6 | 2–3-note RH harmony under the melody (`k-harm-13`); four-note RH; **a ballad in solo piano** | 1 · 3 | ×0.83 · — | ABRSM Perf G6 head "realised from the chord sequence, embellished" [V-repo RJS]; Miami, DePaul, Colorado solo-piano ballad [V-repo RJS] |
| 7 | block chords / drop 2 on one section (`k-harm-1/2`); a reharmonised head (subs in the melody's rests); a ballad chart in two hands (`k-gig-4`) | 1 · 3 | ×0.81 · ballad slow floor may be 1 of 3 records | Levine ch. 19 [V-repo RJS]; CAL §3.16 |
| 8 | locked hands (`jazz-8`); drop 3 (`k-harm-3/4/9`); a free chord-melody arrangement of a whole PD tune; **from memory** | 2 · 4 | ×0.80 · as L7 | Rutgers, Indiana, DePaul from memory [V-repo RJS]; Repertoire · memory required at L8 [A] |

### D3.3 In-level ladder

| Dim | Ladder |
|---|---|
| **U under the melody** | one bass note → LH shell → LH shell + RH third → RH triad → RH 4 notes → block / drop 2 → drop 3 / locked hands |
| **E melody freedom** | as written → anticipations and delays → fills in rests → embellished (turns, approach notes) → reharmonised under it |
| **S source** | a learned PD head → a PD head at sight from a lead sheet → the learner's own upload |
| **F form** | one section (8 bars) → the head (32) → head + ending |
| **T / A** | tempo, axes |

| L | Steps (id) |
|---|---|
| 2 | MC2.1 PD head (Saints) + one bass note per chord, straight (`k-tex-1` ✓†); MC2.2 the same on a swing PD head |
| 3 | MC3.1 melody over LH shells (**new** `k-tex-21`, 3); MC3.2 + anticipations and one delayed entry |
| 4 | MC4.1 melody + bass shells (`k-tex-2` ✓); MC4.2 fills in the rests (a fill = a chord tone or approach figure from the level's vocabulary, never a composed fill); MC4.3 turnaround tag ending; MC4.4 + `balance rh-over` (or `pedal legato`) at ×1 |
| 5 | MC5.1 triads under the melody (`k-tex-3/4` ✓); MC5.2 melody over shell-stride; MC5.3 a lead sheet at sight, 30 s look (**new** `k-tex-22`, 5); MC5.4 + 1 axis at ×0.92 |
| 6 | MC6.1 2–3-note RH harmony (`k-harm-13` ✓); MC6.2 four-note RH (`k-tex-5` ✓); MC6.3 a PD ballad head in solo piano (Georgia 1930, Star Dust 1929, (g)); MC6.4 + 1 axis at ×0.83 |
| 7 | MC7.1 block chords on one section (`k-harm-1/2` ✓); MC7.2 drop 2 under the melody; MC7.3 reharmonised head (subs only in the melody's rests: `subFits` with the melody, RJS §1.3); MC7.4 ballad chart in two hands (`k-gig-4` ✓); MC7.5 + 1 axis at ×0.81 |
| 8 | MC8.1 locked hands (`jazz-8` ✓); MC8.2 drop 3 (`k-harm-3/4/9` ✓); MC8.3 a whole PD tune arranged, from memory; MC8.4 + 2 axes at ×0.80 |

### D3.4 Combination

- **Combines:** `balance rh-over` (the natural pair; LBC §4.9's R3 axis), `balance lh-over` (L3, melody in the LH), `pedal` (`legato`, `harmonic`, `dry`; SPEC-PEDAL §6.2 already lists `k-tex`, `k-harm`), `loud`, `loud-shape` (phrase arch L4), `artic split` (legato melody over detached chords, VAR value-level table), `swing`, `click`, `slow` (ballads).
- **Conflicts:** `accent` (one emphasis slot; the balance is this texture's emphasis, VAR §3.3), `place` (v1), `hand-split` (re-assigns the hands, VAR §3.3), pedal × swing.

### D3.5 Measurement and feedback

- **Verdict (built, frozen):** the drill's notes and timing for the written texture; the melody as a piece span where it is a learned head (piece judge, REP §7).
- **Feedback-only (new, shadow):**

| Measure | Line |
|---|---|
| `melody-under`: a chord note sounds above the melody note at its onset | "Bar 7: the chord rose above the melody. Keep the melody the top note." / "תיבה 7: האקורד עלה מעל המנגינה. השאירו את המנגינה הצליל העליון." |
| `melody-lost`: a melody note missing under a chord attack | "Bar 4: the melody's D was missing under the chord." / "תיבה 4: ה־D של המנגינה חסר מתחת לאקורד." |
| `voicing-wrong` (built chord sets) | "Bar 2: C6 voiced without its 3rd." / "תיבה 2: C6 בלי הטרצה שלו." |
| balance (when the axis is set): VAR §6.3 line | as LBC §6A.3 |
| met | "Melody on top in 30 of 32 bars. Counts for <bdi>Solo piano</bdi>." / "המנגינה למעלה ב־30 מתוך 32 תיבות. נספר עבור <bdi>Solo piano</bdi>." |

### D3.6 Pieces

- **Melodies: US-PD heads only** (owner 12-13 late: ~21 PD heads, each checked against period sheet music; RJS §4) and the learner's own uploads. Every other standard: chords and a listening link, no melody requirement (memory `jazz-standards-levels`).
- **Classical:** melody-and-accompaniment PD pieces (Burgmüller La Candeur, catalogue row 21) are Repertoire; their melody-over-chords demand credits Touch · balance through V-bal (LBC §6.2). No new classical step.
- **Piece coach:** coaches a learned PD head as a piece (bars, tempo ladder, the learned rule `piece-learned-95`, ornaments two marks); the head is the `melodychords` part of the standard (RJS §1.1).
- **Variants:** V-bal, V-ped, V-swing, V-straight (LBC §6.2) on a learned head.

### D3.7 Where it is served

By key (K_H(L)); By topic (Solo piano tree); daily workout (solo share); Path; level test (plain); rounds; the head of "Perform the standard" (Repertoire composite).

### D3.8 Content gaps

| Gap | Fill |
|---|---|
| PD heads verified: today 0 served (4 `verify`, heads.ts) | the RJS §4 PD list, each transcribed from period sheet music and checked (memory `only-verified-theory` applies to notes) |
| `k-tex` / `k-harm` melody sources | audit: each must be a PD head, a rule-derived guide-tone line (labelled as an exercise, not a tune) or an upload; anything else is removed (memory `no-claude-composed-music`) |
| L3 step | `k-tex-21` |
| lead sheet at sight | `k-tex-22` on PD heads |
| no PD Latin, modal or post-bop head | those forms stay changes-only (RJS §4 gaps) |

### D3.9 Sources

CAL §3.16 [V-repo]; RJS §1.2 head column (ABRSM Perf G6, LCM G3–4, Levine ch. 3, 19, schools) [V-repo]; RCM L5 [V-repo]; US-PD rule (memory `us-copyright-law`; RJS §4.1 Compendium §802.5(A), *Sheeran* 2024) [V-repo].

### D3.10 Tests

D-M1 `tests/melodyChordsLadder.test.ts` (order, tiers); D-M2 `tests/melodyOnTop.test.ts` (`melody-under`, `melody-lost` from synthetic takes; verdict unchanged); D-M3 `tests/pdHeadsOnly.test.ts` (every served melody is PD-checked or an upload; the 4 `verify` heads stay unserved until checked).

---

## D4. Improvisation · lines (`lines`)

### D4.1 Range

- **First gate:** L0 (Trinity improvisation from Initial; ABRSM Jazz G1 [V-repo PBS §5.1]).
- **Last:** L8. **Beyond L8** (practice and records): 6c trading fours (moved beyond, owner Q18), Coltrane matrix lines, outside playing (`side-slip`), tensions only, displacement and laying back, bebop at ♩240+, stride under a solo (owner 12-13). Order from Levine / Berklee is [U] (PBS §5.1).

### D4.2 Level table

The own grade is the **stage ladder** (PBS §5.3), with the B10 additions as built (4e modal tune, 6f ballad, 6g AABA whole form, 8f distant keys; 6c beyond L8). Cards in force, LH role and tempo band per stage are PBS §5.3's; the table names what is **new** per level.

| L | (a) new at this level | Stages (in ladder order) | k_req · cap (improv) | (c) band ♩, no ceiling | Source |
|---|---|---|---|---|---|
| 0 | play / rest over a drone; answer a 2-bar call; 4 bars I–V ending on a chord tone | 0a, 0b, 0c, 0u | 0 · rule only | 60 → 80 | Trinity Initial 4 bars I–V [V-repo]; ABRSM G1 call and response [V-repo] |
| 1 | mode vamps (D dorian, G mixolydian, C major, two pentatonics); quick study 2 + 2; I–V ×2 | 1a, 1b, 1c, 1d, 1u | 0 · rule only | 70 → 96, straight and swing | ABRSM Jazz G1 scales and quick study [V-repo]; Trinity G1 |
| 2 | basic blues; I–IV–V; **motif development** (2 → 6–8 bars) | 2a, 2b, 2c, 2q, 2u | 0 · rule only | 80 → 112 | ABRSM G2 blues/pentatonic; Trinity G2 IV, motivic [V-repo] |
| 3 | blues ×2 with chorus variety; I–vi–ii–V; modal vamp; **first ii–V–I** (guide tones) | 3a, 3b, 3c, 3d, 3q, 3u | 0 · **rule + 1** | 90 → 126 | ABRSM G3 dorian, Lydian; Trinity G3 ii [V-repo] |
| 4 | jazz blues; minor i–iv–V; major ii–V–I with approach; three feels; **a modal tune (4e)** | 4a, 4b, 4c, 4d, 4e, 4q, 4u | **1** · rule + 1 | 100 → 144 | ABRSM G4 swing / rock / Latin [V-repo]; Trinity G4 minor, 12 bars |
| 5 | minor ii–V–i with enclosures; two chords a bar (rhythm A); Latin form; waltz and 6/8 blues; quick study with RH dyads | 5a, 5b, 5c, 5d, 5q, 5u | 1 · rule + 1 | 110 → 160 | ABRSM G5 (Oleo, Blue Bossa) [V-repo]; Trinity G5 2 chords a bar |
| 6 | a standard's changes (Harris); bebop blues; 1-bar motif → 12–16 bars; comp-and-solo shells; **ballad in tempo (6f)**; **AABA whole form (6g)** | 6a, 6b, 6d, 6e, 6f, 6g, 6u | 1 · **rule + 2** | 120 → 180 (6f 56 → 72) | ABRSM Perf G6; Trinity G6 7ths, 16 bars [V-repo]; owner Q18/Q20 [A] |
| 7 | whole rhythm changes; key-change standards; minor standard (♭9); Harris in context; superimposition; comp-and-solo rootless | 7a, 7b, 7c, 7d, 7e, 7f, 7u | 1 · rule + 2 | 132 → 200 | ABRSM Perf G7; Trinity G7 [V-repo]; Harris rules as owner-verified [A] |
| 8 | bebop at tempo; modal and sus; ballad double time; 5/4; Bird blues with tritone subs; **distant keys (8f)** | 8a, 8b, 8c, 8d, 8e, 8f, 8u | **2** · rule + 2 | 160 → 220 (8c 56 → 72) | ABRSM Perf G8; Trinity G8 5/4, 9ths [V-repo]; owner Q18 [A] |
| 8+ | records on the §D4.1 list | 6c and beyond-zone takes | 2 · rule + 2 (rule + 3 only after D-T10) | ♩240+ | LBC §13a; RCA |

**Monotonic:** stage forms, harmonic rhythm, choruses and bands rise; the RIL I2 LH-role dip (root after shells at L4–5) is a known non-monotone scope that this spec does **not** fix (RIL B-list owns it); D-T1 asserts the cards and forms only.

### D4.3 In-level ladder

**Dimensions:** **F** form (vamp → 4-bar → 12 → 16 → 32 → whole AABA → key changes → distant keys); **H** harmonic rhythm (1 chord in 2 bars → 1 a bar → 2 a bar); **R** rule cards (inside → target-ct → guide-target → approach → enclosures → Harris → pivot); **G** given → quick study → unseen; **C** choruses 1 → 2 → 3; **L** LH role (drone → root → root–5th / root–7th → shell → rootless; ballad lane long notes); **T** tempo (no ceiling); **K** constraints within the cap.

**The ladder inside a level** (the same shape at every level):

1. **Given stages, in the listed order** (a, b, c …): the first given stage of the level opens the rest one at a time (§1.2 order rule). Each stage: untimed first take only when it is the learner's first stage of the level [I], then the stage band.
2. **Quick study (q, L1–L5)**, after one given stage is clean: fresh given bars + a continuation.
3. **Unseen (u)**, after two given stages are clean: a fresh chart, key-free credit.
4. **Constraint rotation** (shadow until 2027-01-08): from the level's open constraints (`CONSTRAINTS.from` ≤ L), drawn by the one selector (least practised, weakest first, never the same set twice in a row; memory `improv-constraint-variety`), up to the cap: none at L0–2 beyond the stage's rule (but see Q1), one at L3–5, two at L6–8.
5. **The combination (R3, from L4):** a mastered stage + k_req mastered axes (a constraint, `dyn-*`, `tf-*`, `swing`, `click`), clean in 2 sessions at the stage band × r(L).

**The constraint order inside the rotation** (by `CONSTRAINTS.from`; a later row is a harder ask, not a gate):

| L opens | Constraints |
|---|---|
| 1 | `steps`, `pool-ct`, `pool-three`, `one-note`, `space-rest` |
| 2 | `thirds`, `skip-step`, `skip-step-rev`, `density`, `duty-chrom` (N = 8), `reg-top`, `reg-low`, `pool-37`, `target-3`, `dyn-p`, `dyn-f` |
| 3 | `fourths`, `arpeggio`, `reg-switch`, `reg-octave`, `space-call`, `dyn-cresc` |
| 4 | `block-triads` (to 5), `dyad-3rds`, `colour`, `reg-wide`, `seq-chords`, `dyn-accent-off`, `tf-behind`, `tf-ahead`, `tf-centre` |
| 5 | `dyad-6ths`, `inversions`, `duty-enc`, `duty-lick`; density blocks of 2 |
| 6 | `block-7ths`, `dyad-4ths`, `dyad-mixed`; duty every 4 bars; density 7 unbroken |
| 7 | duty every 2 bars |
| 8 | duty every chord |

Fit rules: `conFits` (variationAxes.ts) — one per slot and axis; texture takes no line, duty or mode rule; pool takes no line, texture, duty or mode; target not with texture or `pool-three`; `feel` not with `density`; `touch` not with block textures.

### D4.4 Combination

- **Expression and time axes with a stage:** `dyn-*` (MIDI + velocity calibration), `tf-*` (MIDI + baseline; = the `place` axis in improvisation), `swing` (on swing stages with 8th pairs), `click` (24 from L3), `slow` (ballad stages). `balance rh-over` only on comp-and-solo stages (6e, 7f) [I, not built]. `pedal` ✗ in v1 (SPEC-PEDAL §6.3); proposal: △ from L6 on ballad stages graded against the chart's known changes (amendment §9, not built).
- **Conflicts:** beat-position `accent` patterns (VAR §3.3), `artic` / `artic-shape` (not in the improvisation pack; ghost notes held [U], VAR §2.9).
- **Load:** VL priors; the quick-study, unseen and comp-and-solo design ratios (§D6.3).

### D4.5 Measurement and feedback

- **Verdict (built, frozen):** PBS §5.2 (inside ≥ 85 %, cards at their shares, thin bars, time, novelty < 70 %, answer-the-call, continuation gap, chorus variety, feel kept); AM §3.5 score rows (T1–T3 ≥ 0.6, T4–T5 ≥ 0.65, T6–T8 ≥ 0.7, every card) and line novelty; item pass frozen.
- **Constraint takes:** their own `:con-` items, in shadow (VS §8); a constraint with `total < min` is unscored, never a zero.
- **Lines (one per miss, ≤ 2, worst first), en / he** — built on the cards' own names (`RULE_CARDS[].name`); ids never render:

| Miss | en | he |
|---|---|---|
| inside | "18 % of notes outside the changes in bars 9–10 (aim ≤ 15 %): land on a chord tone at each change." | "18% מהצלילים מחוץ למהלך בתיבות 9–10 (יעד עד 15%): נחתו על צליל אקורד בכל החלפה." |
| guide target | "3rd or 7th on the change in 5 of 8 changes (aim 7): aim the line at the next chord's 3rd." | "טרצה או ספטימה בהחלפה ב־5 מתוך 8 (יעד 7): כוונו את הקו לטרצה של האקורד הבא." |
| thin bars | "4 bars with one note (aim at least 2 a bar): keep the line moving." | "4 תיבות עם צליל אחד (יעד לפחות 2 בתיבה): המשיכו את הקו." |
| novelty | "This chorus repeats your last take (82 % the same; aim under 70 %): start from a different note." | "הכורוס חוזר על הטייק הקודם (82% זהה; יעד מתחת ל־70%): התחילו מצליל אחר." |
| feel | "8ths at 52 % of the beat (aim 60–72 % on a swing stage): lean on the first of each pair." | "השמיניות ב־52% מהפעמה (יעד 60–72% בשלב סווינג): הישענו על הראשונה בכל זוג." |
| continuation gap | "The answer came 2 beats late (aim within 1 beat)." | "התשובה הגיעה באיחור של 2 פעמות (יעד עד פעמה)." |
| LH (ballad lane) | §D2.5 `lh-short` | |
| met | "Lines clean: every rule kept, 91 % inside. Counts for <bdi>Improvisation</bdi>." | "הקו נקי: כל הכללים נשמרו, 91% בתוך המהלך. נספר עבור <bdi>Improvisation</bdi>." |

### D4.6 Pieces

- **Standards:** a standard's solo chorus **is** the stage of the learner's Improvisation level with the tune's changes as the form (RJS §1.3 [A]); the form-class table there picks the stage. Melody never required (changes only); a PD head may precede and follow the solo in "Perform the standard".
- **Classical:** none. Trinity's motivic and harmonic stimuli are generated (PBS §5.7), never a piece.
- **Piece coach:** not used for improvisation; k-tune-11…15 ("embellish a melody, then solo") use PD heads only.

### D4.7 Where it is served

By key (the closer, PBS §3.6; stage mode per K, §5.6), By topic (Improvisation stages by level), daily workout (RBI share ≈ 30 %, memory `rbi-rotation`), Path, level test (given stages only, no constraints), rounds (stage × key; unseen block from L4 holds k_req axes too, LBC §4.9), the studio "Over a band" (records to the matching stage, PBS §5.5 W6).

### D4.8 Content gaps

From RIL (not re-solved here): I1 rest-bar vs thin-bar; I2 LH-role dips; I8 swing asked, not demanded (D7); D1 minPerBar 3 at L6+; D2/D3/D4 LH patterns not as spec; D6 7d rule windows; B11n no tempo ceiling still capped in `applyTake`. New here: ballad pedal (amendment); the subdivision constraint (straight vs triplets, memory `improv-constraint-variety` 12-13) is not specified — it needs a VS pack entry before it is offered.

### D4.9 Sources

PBS §5.1 (ABRSM Jazz G1–5, Perf G6–8, Trinity 2023 improvisation) [V-repo]; BARRY-HARRIS-THEORY verified rules only, no modes in Harris content (memory `rbi-rotation`) [V-repo, A]; Crook "Target Practice", Bergonzi, Ligon (titles only) [V-web titles, RIL §0]; Levine order of topics [V-repo RIL]; Aebersold volume order [V-repo RIL]; RCA for the cap.

### D4.10 Tests

D-I1 `tests/linesInLevel.sim.test.ts` (given → q → u order; constraint cap 0/1/2 by W; never the same set twice; least practised favoured — extends the existing B11 sweep); D-I2 `tests/linesNoCeiling.test.ts` (improvisation tempo rises past the band's target; RIL B11n); D-I3 `tests/linesFeedbackNames.test.ts` (every line uses `name.en` / `name.he`, no card id renders).

---

## D5. Improvisation · vocabulary (`vocabulary`)

### D5.1 Range

- **First gate:** L2 (no licks at L0–L1, PBS §5.4).
- **Last:** L8. **Beyond:** Coltrane matrix lines (`jazz-9`, `k-bebop-10`), approach licks into every degree at L8+ (`k-keylick-11…20`), intervallic cells (Bergonzi-type) **not built, [U]**.

### D5.2 Level table

| L | v · learn (material) | u · use card (in which lines stage) | k_req · cap | (c) | Source |
|---|---|---|---|---|---|
| 2 | blues riffs and turnaround licks (own library); 1-2-3-5 in the pentatonic | `todays-lick` in 2a | 0 · rule only | lick target; rubato first | ABRSM G1–2: improvised solos, no lick list [V-repo CAL §3.17] |
| 3 | approach lick 1 into degrees and 3rds; chromatic approach; 24 orders of 1-2-3-5 | `todays-lick` in 3a / 3d | 0 · rule + 1 | | owner approach licks [A]; device licks approved (memory `harris-answers-2026-11-23`) |
| 4 | lick 1 into triads and 7ths; enclosures above / below; broken 7ths (ABRSM G4 C7, G7, Am7, Gm7); major ii–V licks | `use-lick` in 4a / 4c | **1** · rule + 1 | | ABRSM G4 broken chords [V-repo PBS] |
| 5 | minor ii–V and ♭9 licks; lick 2 into 7ths; bebop-scale passing note; 1-2-3-5 round the cycle | `lick-every-4` in 5a / 5c | 1 · rule + 1 | | CAL §3.17 L5 "strict +1–2" [V-repo] |
| 6 | bebop lines over ii–V–I, minor, altered, blues; lick 3; Harris ABCs and chromatic scales (verified items only) | `lick-new-key` in 6a / 6b | 1 · rule + 2 | | ABRSM Perf G6 "suitable jazz vocabulary" [V-repo CAL] |
| 7 | rhythm-changes lines; bebop enclosure and delayed resolution; the pivot; triad-pair cells; Harris scale outlines | `lick-varied` in 7a | 1 · rule + 2 | | Harris as owner-verified [A] |
| 8 | lines over whole forms; altered and upper-structure licks; Harris rules from every degree at tempo | `lick-three` in 8a / 8e | **2** · rule + 2 | | ABRSM Perf G8 [V-repo] |

### D5.3 In-level ladder

Each level: **v** (learn: rubato → tempo ladder, note for note) → **k** (the same in K_I(L), required keys first) → **u** (use: the card inside that level's lines stage, from the learner's **own pool** only, PBS §5.5 W5) → **combination** (from L4: a `u` take + k_req mastered axes). "In my language" = used in 3 sessions and 2 keys (SPEC-LICKS-IN-IMPROV). Inside **v**, licks are ordered by length (notes), then span, then chromatic content [I].

### D5.4 Combination

- **v / k takes** (written material, drill-like): `loud`, `artic` (L4 staccato one hand), `register` (Drills axis), `click`, `slow`, `swing` **only when the lick level does not carry its own feel** (VAR §3.3). Not `balance` (one hand), not `pedal`.
- **u takes** follow `lines` (they are lines takes with a lick card).
- The constraint `duty-lick` (L5) is the improvisation bridge: it credits `lines` (VS §8: every constraint is a lines axis).

### D5.5 Measurement and feedback

- **Verdict (built, frozen):** v / k — the drill verdict (AM §3.2, `harris` profile where rule-checked); u — `lickDetect` exact ≥ 80 % in order or varied ≥ 60 % (≥ 3 notes), over the right chord, in time, learner's pool only.
- **Lines:**
  - "Lick heard in bar 3 but over G7, not Dm7 (aim: over the ii)." / "הליק נשמע בתיבה 3 אבל על G7 ולא על Dm7 (יעד: על ה־ii)."
  - "No learned lick in this chorus (aim: one every 4 bars). Try the enclosure from today." / "אין ליק נלמד בכורוס הזה (יעד: אחד כל 4 תיבות). נסו את העטיפה מהיום."
  - "Lick at 58 % match (aim 60 % for a varied use): keep its first 3 notes." / "התאמה של 58% לליק (יעד 60% לשימוש משתנה): שמרו על 3 הצלילים הראשונים."
  - met: "Lick used twice, in 2 keys. Counts for <bdi>Improvisation</bdi>." / "הליק שימש פעמיים, ב־2 סולמות. נספר עבור <bdi>Improvisation</bdi>."

### D5.6 Pieces

None as pieces. Licks are the app's own library (`licks.ts`, own material) and the learner's own phrases (PBS §5.7). **Transcribed solos are out** (recordings and solos are protected, RJS §4.1 caveat 2).

### D5.7 Where it is served

By key (the v / k candidate in K), By topic (vocabulary rows; Licks and My phrases rows), daily workout (RBI share), level test (v / k only), rounds (stage × key for u).

### D5.8 Content gaps

Re-tiers flagged in PBS §5.4 (`jazz-2/10` to L2; `k-keylick-1…2`, `k-vocab-2`, `k-theory-8` per v1 Q5); unverified Harris items stay hidden (memory `only-verified-theory`); Bergonzi-type cells [U].

### D5.9 Sources

PBS §5.4, SPEC-LICKS-IN-IMPROV [V-repo]; CAL §3.17 [V-repo]; Harris verified (BARRY-HARRIS-THEORY, memory `harris-answers-2026-11-23`) [V-repo, A].

### D5.10 Tests

D-V1 `tests/vocabLadder.test.ts` (v → k → u order per level; u counts only pool licks); D-V2 `tests/vocabNoTranscribed.test.ts` (no lick source outside the own library and the learner's phrases).

---

## D6. The pairwise compatibility table (owner's emphasis)

### D6.1 How to read it

- **Rows:** the five group D sub-areas. **Columns:** every other piano axis or sub-area the owner listed, then the group D block.
- **For an axis column** (`loud` … `slow`): can that axis value vary a take of the row's material? The axis's own opening (VAR §2.10, VL §2: the learner's W in the axis's sub-area) always applies on top; "△ from L N" adds the **row's** floor.
- **For a sub-area column** (pulse, subdivision, oddmeter, scales … pieces): is there one take that holds both demands, and which sub-area does it credit? "material" = the other sub-area's skill is part of this row's material and is **counted once, in the row's sub-area** (LBC §4.9: build is "n/a" so as not to count one skill twice); "prereq" = needed before, never in the same record.
- **Marks:** ✓ combines · ✗ never (why) · △ from L N, or only on the named material.
- **Load:** "p" = VL §3.2's prior by gap (0.29 frontier → 0.08 mastered; c_int 0.16, all **guess**); a number = a design ratio from today's stage targets (§D6.3).

### D6.2 The table

**Touch**

| Row ↓ / col → | `loud` | `loud-shape` | `accent` | `artic` | `artic-shape` | `balance` | `pedal` |
|---|---|---|---|---|---|---|---|
| **comping** | ✓ (one level, both hands) · p | ✓ over ≥ 6 chord attacks (VAR §2.2 length) · p | ✗ the comp rhythm is itself the emphasis pattern; a beat-tied accent duplicates or contradicts it (VAR §3.3 beat-position rule) | △ from L4: short stabs vs held chords (r per chord, MIDI) · p | ✗ no source for a length gradient over stabs [I] | △ `top` from L3 (VAR); `rh-over` only in comp-and-solo (6e, 7f) | △ from L4, straight and ballad comping only; ✗ on swing (VAR §3.3) |
| **lefthand** | ✓ · p | ✓ · p | ✓ `beat-1` (L0), `every-2` (L1), `group-first` (L2) on Alberti / waltz · p | ✓ legato Alberti; staccato stride bass △ L4 (VAR one-hand staccato) | △ from L5 on broken patterns ≥ 16 notes | △ `rh-over` only when the item has an RH part; ✗ LH alone | △ from L4 on Alberti, waltz and the ballad lane; ✗ stride, boogie, walking (detached / swung) |
| **melodychords** | ✓ (whole texture) · p | ✓ phrase arch △ L4 (VAR `arch`) · p | ✗ one emphasis slot: the balance is this texture's emphasis (VAR §3.3 accent × balance) | ✓ `split` (legato melody, detached chords) △ L4 | △ from L5, melody line only | ✓ `rh-over` (L1, the R3 axis); `lh-over` △ L3 | ✓ from L4: `legato`, `harmonic` (L6), `dry` (SPEC-PEDAL §6.2); ✗ on swing tunes |
| **lines** | ✓ as `dyn-p` / `dyn-f` (L2), MIDI + velocity calibration only | ✓ as `dyn-cresc` per phrase (L3) | △ `dyn-accent-off` only (L4); ✗ beat-tied patterns (VAR §3.3) | ✗ v1: not in the improvisation pack; ghost notes [U] (VAR §2.9) | ✗ v1 | △ `rh-over` on comp-and-solo 6e / 7f only [I, not built] | ✗ v1 (SPEC-PEDAL §6.3); proposal △ L6 ballad stages (§9) |
| **vocabulary** | ✓ (v / k) · p | ✓ over ≥ 6 notes · p | △ `offbeats` (L3) on 8th-note licks [I]; ✗ beat-1 patterns (a lick displaces them) | ✓ legato; staccato △ L4 | ✗ licks too short for a gradient (VAR §2.5 length) | ✗ one hand | ✗ no harmony change to pedal (VAR §2.7) |

**Time**

| Row ↓ | `pulse` (sub-area) | `subdivision` (sub-area) | `oddmeter` (sub-area) | `swing` | `click` | `place` | `slow` |
|---|---|---|---|---|---|---|---|
| **comping** | material: every comp take is timed (AM §3.2); credits Pulse only through `click` / `slow` | material: anticipations and off-beat hits; credits Subdivision only through `swing` | △ from L6, ✗ today: no odd-meter comp content (gap) | △ only on comp patterns with 8th pairs on ≥ 3 beats (montuno, gospel shuffle); ✗ on Charleston-type rhythms (`measureSwing` returns null, VAR §2.8) | ✓ (`24` the natural pair) on steady 4/4 · p | ✗ v1: time feel is improvisation-only (VS Q4) | △ from L3 (S(L)); a ballad take at the slow floor may count as 1 of 3 records at L7–8 (LBC §4.9) |
| **lefthand** | material | material (boogie 8ths, stride offbeats) | △ from L6, gap | △ boogie 8ths only; ✗ walking quarters and stride (no 8th pairs) | ✓ `24` on stride (the classic backbeat) | ✗ v1 | ✓ ballad lane ♩36 floor at L7–8; walking slow △ L3 |
| **melodychords** | material | material (melody rhythm) | △ L6, gap | ✓ where the melody has 8th pairs | ✓ | ✗ v1 | ✓ ballads |
| **lines** | material; the stage's time measure (PBS §5.2) | △ the triplet / double-time axis is named (memory 12-13) but not specified: ✗ until a VS entry | △ from L8: 8d 5/4 (Trinity G8 [V-repo]) | ✓ on swing stages (feel kept); `heavy` ≤ ♩120 | ✓ from L3 (`24`) | ✓ = `tf-behind` / `tf-ahead` / `tf-centre` from L4 (MIDI, baseline) | ✓ ballad stages 6f, 8c (♩56 start); S(L) as practice |
| **vocabulary** | material | material | ✗ no odd-meter licks | ✗ when the lick level carries its own feel (VAR §3.3); else ✓ | ✓ | ✗ v1 | ✓ from L3 |

**Technique, Harmony, Reading, Pieces**

| Row ↓ | `scales` | `arpeggios` | `fingers` | `hands` | `build` | `connect` | `reading` | `pieces` |
|---|---|---|---|---|---|---|---|---|
| **comping** | ✗ no shared take (different material; they meet only by sharing a key in By key) | ✗ (as scales; broken-chord comping is comping's own material) | ✗ | △ `hand-split` (1+3, 2+2, 3+1) on two-hand voicings from L7; else ✗ | prereq: voicings are built before they are comped; counted once in comping | material: the voice leading between comp chords (the `vl-leap` line) is `connect`'s concept, counted in comping | △ from L5: an unseen chart (symbols); credits comping as an unseen block, never Sight-reading (one skill counted once) | △ comping chorus of a standard via "Perform the standard" (Repertoire composite, per-part credit) |
| **lefthand** | ✗ (walking lines use scale steps, but the material differs) | material: Alberti and broken 10ths are arpeggio shapes, counted in lefthand | ✗ | material from L1 whenever an RH part exists (hand independence counted in lefthand) | prereq (shells) | material: walking through changes | △ from L5: an LH pattern from a lead sheet at sight | ✓ classical PD pieces carry the LH (piece coach); the proposed V-LH variant on lead-sheet tunes |
| **melodychords** | ✗ | ✗ | material: finger legato in the top voice (locked hands, drop 2), counted once | material: melody and chords in one hand | prereq | material: voicing motion under the melody | △ from L5 (RCM lead sheet [V-repo]); credits melodychords | ✓ PD heads through the piece coach; variants V-bal, V-ped, V-swing |
| **lines** | material: the chord scale (RBI rotation tier, `colour` L4), counted in lines | material: the `arpeggio` constraint (L3) | ✗ | material: every stage has its LH part (W7) from L0 | material: texture constraints (`block-triads` L4, `block-7ths` L6, dyads, `inversions` L5) | material: guide-tone targets | △ L1–L5 quick study (read the given bars, then continue) — the design ratio 0.81–0.94 (§D6.3); credits lines | △ from L5: a standard's solo chorus (RJS §1.3) |
| **vocabulary** | material (1-2-3-5 patterns, bebop scale) | material (broken 7ths L4) | △ fingering of bebop lines (memory `fingering-research`), counted once | △ LH shells under a lick from L4 | ✗ | material: licks over ii–V | ✗ licks are learned, not read at sight | ✗ (no transcribed solos) |

**Inside group D (one take, two group D sub-areas)**

| Row ↓ / col → | comping | lefthand | melodychords | lines | vocabulary |
|---|---|---|---|---|---|
| **comping** | — | ✗ band role vs solo-piano role: the LH does one job (§1.3) | ✗ same: a head with its own chords is solo piano | ✓ from L6: comp-and-solo 6e (shells) / 7f (rootless); design ratio **0.83** (6e) / **0.88** (7f); credit Q2 (reopened: the LH under an RH line is Solo by the 2026-12-15 definitions) | ✓ via lines (a lick inside a comp-and-solo take), within the cap |
| **lefthand** | | — | ✓ that **is** solo piano: LH pattern under the head (melodychords credits; the LH pattern is its scope) | ✓ the stage's LH part; the ballad lane in 6f / 8c; stride under a solo beyond L8 | ✓ via lines |
| **melodychords** | | | — | ✓ head → solo → head ("Perform the standard"); `k-tune-11…15` embellish then solo (L7) | △ fills in the melody's rests (MC4.2) may use the learner's licks [I] |
| **lines** | | | | — | ✓ `use-lick` cards (L2+), `duty-lick` (L5) |

### D6.3 Load costs that are known

No measured interaction cost exists for any group D pair (RCA §7: "must be learned from our own take data"). What is known:

| Combination | Source of the number | ρ | c = −ln ρ |
|---|---|---|---|
| any new axis value, gap 0 / 1 / 2 / ≥ 3 / mastered | VL §3.2 prior (**guess**) | 0.75 / 0.82 / 0.88 / 0.92 / 0.92 | 0.29 / 0.20 / 0.13 / 0.08 / 0.08 |
| each extra concurrent axis | VL §3.2 γ (**guess**) | 0.85 | 0.16 |
| comp-and-solo, L6 (6e target 150 vs 6a 180) | **design ratio**, PBS §5.3 targets [I] | 0.83 | 0.18 |
| comp-and-solo, L7 (7f 176 vs 7a 200) | design ratio | 0.88 | 0.13 |
| quick study (read + improvise): 1b 90 / 1a 96; 3q 110 / 3a 126; 4q 120 / 4a 144; 5q 130 / 5a 160 | design ratio | 0.94 / 0.87 / 0.83 / 0.81 | 0.06 / 0.14 / 0.18 / 0.21 |
| unseen chart: 2u 100 / 2a 112; 4u 120 / 4a 144; 6u 140 / 6a 180; 7u 150 / 7a 200; 8u 160 / 8a 220 | design ratio | 0.89 / 0.83 / 0.78 / 0.75 / 0.73 | 0.12 / 0.18 / 0.25 / 0.29 / 0.32 |
| textured material at L (comping, Solo piano) | LBC §2.3 F ÷ plain (boards' tempos, **not** an interaction cost) | r(L) | — |

- The design ratios are the app's own tempo targets, not data. They are the **priors** the shadow log (§D7.3) compares against the learned ρ̂ per learner (VL §6). The strongest expected couplings: comping × lines (two independent hands), reading × lines (quick study), `pedal` × `loud-shape` on melodychords (as SPEC-PEDAL §6.4).
- **Consolidation:** this table joins the one matrix in SPEC-VARIATION-LOAD (memory `piano-depth-all-subareas`), §9.

---

## D7. Tests and sims (group-wide) and calibration

### D7.1 Group tests

| # | File | Proves |
|---|---|---|
| D-T1 | `tests/groupDLevels.test.ts` | the five level tables as data: own-grade scope monotone, k_req (0/1/2) and r(L) as LBC, the improvisation cap (rule only / +1 / +2) as VL §4.1 |
| D-T2 | `tests/groupDPairs.test.ts` | the §D6.2 table as data in `fits` / `conFits`: every ✗ refused, every △ refused below its level; the group D block (comping × lefthand ✗, comping × melodychords ✗) |
| D-T3 | `tests/groupDOneCredit.test.ts` | a "material" cell credits only the row's sub-area (no double count: a quick study never writes Sight-reading; an unseen comp chart never writes Sight-reading; a lines take never writes Technique · scales) |
| D-T4 | `tests/groupDFeedback.test.ts` | every feedback line names measured vs target and a next step (memory `never-bare-not-yet`), en and he, no zero line, area names in `<bdi>`, no list inside an isolate |
| D-T10 | `tests/groupDBeyondFeasible.test.ts` | over the real material, the share of items that hold k = 2 and k = 3 under `fits`; beyond-L8 k = 3 opens only when ≥ 10 items hold it [I], as SPEC-PEDAL PD10 |

Per sub-area: D-C1…C3, D-L1…L3, D-M1…M3, D-I1…I3, D-V1…V2 (in §D1–§D5).

### D7.2 Adversarial learners

1. *Comps only with A forms:* `ab-same` named; the verdict is unchanged (frozen), so it is feedback, not a fail.
2. *Plays the same lick every chorus to pass `use-lick`:* novelty (< 70 %) and chorus variety make the take practice only (PBS §5.2).
3. *Holds a ballad LH note only one beat:* `lh-short` named (feedback); the verdict reads chord sets as today.
4. *Puts chord notes above the melody:* `melody-under` named.
5. *Memorises a quick-study continuation:* fresh bars every take (PBS §5.2 q).
6. *Mic learner:* comping rhythm only; no Touch axes; R3 waived for Comping and Solo (LBC R3).
7. *Strong player:* clean at target on the first timed take → each step done after its second session; placement skips levels.

### D7.3 Shadow log and calibration (no live change)

Logged per take, never read by a verdict: `vl-leap`, `ab-same`, `doubled`, `rhythm-same`, `lh-short` (the 75 % is a **guess**), `melody-under`, and per combination the observed ρ against the §D6.3 prior. Reviewed with the 2027-01-08 shadow review (memory `shadow-review-2027-01-08`); nothing goes live without an owner decision.

---

## D8. Owner questions (each with a default) — answered 2026-12-14: the owner approved every default (2026-12-15: Q2 answered by the owner, Q3 superseded by the owner's definitions)

1. **Improvisation constraints at Levels 1–2.** The research cap says "the rule only" up to Level 2, but the built rotation already offers one constraint from Level 1 (steps only, chord tones only, rhythm on one note). Default: at Levels 1–2 the constraint **is** the take's one rule (the stage's other cards are logged, not asked), so both hold; two rules together from Level 3.
   - עברית: ברמות 1–2 האילוץ הוא הכלל היחיד של הטייק (ברירת מחדל), ושני כללים יחד רק מרמה 3?
2. **Comp-and-solo credit (ANSWERED, owner 2026-12-15).** In the comp-and-solo stages (6e, 7f) the left hand plays shells or rootless voicings while the right hand solos. The take passes as an Improvisation stage; its left-hand part writes a Solo piano record (`solo:<stageId>:<tier>`) and credits the shared voicing / comp-rhythm vocabulary, **never the Comping level**, which rises only from two-hand takes. A bass line under the RH credits Solo + Time. The same rule holds for the Solo Role of a jazz tune (SPEC-STANDARDS-LIBRARY v1.4 §13.5).
   - עברית: נענה: יד שמאל מתחת לאלתור נזקפת ל־<bdi>Solo piano</bdi> ולאוצר הקולות והמקצבים, אף פעם לא לרמה ב־<bdi>Comping</bdi>. קו בס נזקף גם ל־<bdi>Time</bdi>.
3. **Comping in a classical focus (from Level 5).** **Superseded 2026-12-15** by the owner's definitions: Comping is jazz only and Classical has no Comping. The approved material (accompaniment patterns under the chords of public-domain melodies, no figured bass) is Solo piano realisation (SPEC-SOLO-PIANO v0.4 §3.3–§3.4, §5.4).
   - עברית: בוטל: אין <bdi>Comping</bdi> במסלול הקלאסי; דפוסי ליווי מתחת למנגינות ברשות הציבור שייכים ל־<bdi>Solo piano</bdi>.

---

## 9. Amendments to other specs (not applied here)

- **SPECS-INDEX:** a row for this section.
- **SPEC-VARIATION-LOAD:** add §D6.2 to the one pairwise matrix (memory `piano-depth-all-subareas`); add the §D6.3 design ratios as named priors for comp-and-solo, quick study and unseen takes.
- **SPEC-VARIATIONS §3.3:** the comping rows (beat-tied `accent` ✗; `artic` △ L4; `balance top` △ L3; `swing` only with 8th pairs); `lefthand` pedal ✗ on stride / boogie / walking; `melodychords` × `accent` ✗.
- **SPEC-VARIATION-STEPS §8 / `CONSTRAINTS`:** the L1–2 constraint rule of Q1; a subdivision (triplet / double-time) constraint entry before it is offered.
- **SPEC-PEDAL §6.3:** pedal × improvisation becomes △ from L6 on ballad stages (6f, 8c), graded against the chart's known changes (proposal; v1 stays ✗).
- **SPEC-LEVELS-BY-COMBINATION §4.9:** the concrete rows of §D1.2–§D5.2; the comp-and-solo credit (Q2, reopened 2026-12-15); §6.2 gains **V-LH** (lead-sheet tunes only, credits Solo piano · left hand).
- **SPEC-PRACTICE-BY-SUBAREA §5.3:** the in-level order (given → q → u) and the B10 stages (4e, 6f, 6g, 8f; 6c beyond) restated in the table.
- **CALIBRATION-PIANO-GRADES §3.14–3.17:** the new step ids (the classical comping rows of Q3 withdrawn 2026-12-15: Comping is jazz only).
- **SPEC-AREA-MEASURE §3.8:** comping feedback measures (shadow), the `COMP_WIN`-derived ms line.
- **subAreaLevels.ts:** no KNOWN_EMPTY row changes; comping@3 is thin as built (2 steps) and grows with `k-comp-9/10`.
- **stageLadder / RIL:** no change from this spec (RIL's B-list owns I1, I2, I8, D1–D7).

**Differences from LBC §4.9** (listed per CLAUDE.md): comping k_req and the band condition unchanged, with ordered ladders (the classical lane withdrawn 2026-12-15); lefthand gains the ballad lane (owner Q20) and V-LH; melodychords names the PD-head rule; lines and vocabulary restate the improvisation cap and add the in-level order. No mockup is needed for this doc; the feedback lines and V-LH are display changes and wait for a mockup (Hebrew + English, 390 px) before any build.

---

## Sources

- ABRSM Jazz Piano Grades 1–5; ABRSM Jazz Piano Performance Grades from 2026; Trinity Piano from 2023 (improvisation); RCM Piano Syllabus 2022 (lead-sheet option L5) — as read for CAL §7 and PBS §5.1 [V-repo].
- University audition lists (Louisville, DePaul, Indiana, Rutgers, Miami, Colorado), LCM jazz, Levine *The Jazz Piano Book* chapters as cited in RESEARCH-JAZZ-STANDARD-LEVELS §6 [V-repo].
- Barry Harris: docs/BARRY-HARRIS-THEORY.md verified items and the owner's answers (memories `canon-piano-decisions`, `harris-answers-2026-11-23`, `rbi-rotation`) [V-repo, A].
- Crook, Bergonzi, Ligon: titles and publisher descriptions only (RIL §0) [V-web titles].
- US Copyright Office *Compendium (Third)* §802.5(A); *Structured Asset Sales v. Sheeran* (2d Cir. 2024) — via RJS §4.1 [V-repo].
- RESEARCH-CONCURRENT-AXES-2026-12-14 (Trinity G3/G4/G7, Cowan, Chaffin & Imreh, Norgaard 2016, Cocchini 2017) [V-repo].
- App: subAreas.ts, contentTier.ts, compCaller.ts, variationAxes.ts (`CONSTRAINTS`, `conFits`), stageLadder.ts, LH_RHYTHM_BY_GROUP (RIL B10 status), CLASSICAL-CATALOGUE-2026-12-01 [V-repo].
