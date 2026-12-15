# SPEC: Reharm, a required sub-area with rule-based reharmonization, now Solo piano · harmonize (v2.1, 2026-12-16; v2 2026-12-14)

Doc status: draft — v2.1 (owner decisions 2026-12-16, SPEC-SOLO-PIANO v0.6 §10, SPEC-HARMONIZE v0.4 §0.3): the sub-area moves from Harmony to Solo piano (id kept; it gates the Solo level, not Harmony); §7.1 "below L4 the app plays the melody" is replaced: the learner plays the melody from L0, the app-played melody is the scaffold stage S0 (no pass), and the §8 conditions "from L4 the melody" read "from L0"; v2 for owner review: owner decisions 2026-12-14 applied (Reharm is a REQUIRED Harmony sub-area beside Build and Connect; rule-based reharm RBR, one ladder L0–L8 + beyond; reharm steps moved out of Build / Connect / Melody with chords; researched L7 / L8 / beyond rules; the rule is stored, not the chords; the three-engine cycle rules × tempo × variation axes with a rubato spot-fix stage); owns `src/engine/reharm.ts`; replaces v1's credit-only placement, two lanes and "nothing moves" (2026-12-14)

Research: `docs/RESEARCH-REHARM-2026-12-14.md` (**RR §n**), plus the rule search of 2026-12-14 recorded in §4.4. Theory of record: `docs/HARMONY-REHARM.md` (unchanged). Template: SPEC-PIANO-DEPTH §3.

## תקציר בעברית

- <bdi>Reharm</bdi> הוא תת־תחום **חובה** ב־<bdi>Harmony & voicings</bdi>, ליד בניית אקורדים וחיבור אקורדים. כדי לעבור רמה בתחום צריך לעבור את כל תתי־התחומים.
- **הרמון לפי כללים:** בכל ניגון יש כלל אחד, למשל "צליל המנגינה הוא הטרצה של כל אקורד". הכלל עולה ברמה: שורש, טרצה, קווינטה, ואז צלילי צבע ותחבולות ג׳אז.
- נשמר הכלל, לא האקורדים. כל תשובה נכונה עוברת.
- בכל רמה: צליל בודד, אחר כך משפט ומנגינה שלמה בלי קצב (תיקון תיבות בעייתיות כמו ביצירות), ואז טמפו, ואז וריאציות. כללים חדשים נפתחים עם עליית רמה.

## 0. Owner decisions (2026-12-14) and what they replace

| # | Decision | Replaces in v1 |
|---|---|---|
| D1 | **Reharm is a REQUIRED Harmony sub-area** beside Build and Connect. A credit-only sub-area is rejected ("a cheap trick"). Owner rule: passing a level in an area requires every sub-area. This changes the Harmony promotion rule, explicitly approved by the owner. | §0.1, Q1 (credit only) |
| D2 | **Rule-based reharm (RBR)**, the mirror of rule-based improvisation: every take has ONE rule; the rule climbs by level (root → 3rd → 5th → free 1/3/5 → colour tones → vocabulary and motion rules). Starts at the lowest levels. One ladder: classical at the bottom, jazz at the top. | Q2 (two lanes) |
| D3 | **The reharm steps move** out of Build and Connect (and Melody with chords) into Reharm. Ids never change; only the STEP_SUB row moves. Build = chord-shape vocabulary (given a chord, play it); Connect = progressions (given a progression, voice-lead it). | Q4 (nothing moves) |
| D4 | **L7, L8 and beyond are real rules**, each with a source, a level, a definition and an automatic check (§4). | v1 "combine devices" rows |
| D5 | Kept from v1: Solo piano is a variation axis (`solo-texture`) credited to Melody with chords (owner OK on Q3); the chart-player seam; material = PD folk tunes + single notes. | — |
| D6 | (coordinator, owner) **The rule is stored, not the chords.** Tempo and variation axes climb on the rule; any valid answer passes; new rules open with the Harmony level; a rubato spot-fix stage comes before tempo (§6). | v1 §3 five-rung frame; "replay a passed reharm" |

**What it is.** A harmonic-orientation drill: build chords under the notes of a melody under a stated rule. The result need not be musical. The grader checks the rule, never taste (RR §1, thejazzpianosite one-note drill [V]).

## 1. Range

- **First level in the ladder:** L0 (rule "the melody note is the root"). **First required level: L1** (Q1). L0 items are practice and credit, as `hands` (first 1).
- **Last level:** L8: backcycling, chromatic ii–V chains, constant structure, colour-tone rules, free diatonic harmonization with a modulation (LCME G8 [V]).
- **Beyond L8 (records, never gating):** Coltrane substitution, the cycle-of-fifths whole-tune rule, negative harmony, reharm at sight in tempo, the chorale comparison. Harris moving 6th-diminished is **held** (§4.4).
- **Not Reharm's:**
  - chord shapes with no melody relation (Build);
  - device vocabulary played as a given progression with no melody and no stated original, e.g. modal-interchange progressions, pedal-point and chain progressions (Connect; the matching RBR rule lists them as prerequisites);
  - given chords voiced under a melody (`k-harm`, `k-vl-8`, Melody with chords / Connect);
  - the chart player's richer versions of a tune's changes (HarmonicVariant, §11.3).

## 2. The move (D3): which steps go to Reharm

**Rule of the move (pinned by test §13.2):** a step moves to Reharm when its content is (a) a melody note harmonized in a named role, held or moving, or (b) a stated original harmony and its substitute. Anything else stays.

| Step | Title (short) | Tier | Was | Now | Why |
|---|---|---|---|---|---|
| `k-ctone-1` | one note, six triads (root, 3rd, 5th) | 2 | build | **reharm** | (a); RBR rule `rb-135` in given form |
| `k-ctone-2` | one note, seven 7th chords | 4 | build | **reharm** | (a) |
| `k-ctone-3` | drop 2 with the note on top | 6 | build | **reharm** | (a) |
| `k-ctone-4` | the note as a tension | 7 | build | **reharm** | (a) |
| `k-ctone-5` | a common-tone phrase in tempo | 8 | connect | **reharm** | (a) |
| `k-ctone-6` | the counter-line: bass walks, note stays | 8 | connect | **reharm** | (a) |
| `k-ctone-7` | harmonize the note eight ways (free) | 8 | build | **reharm** | (a); keeps its frozen `gradeHeldChoices` |
| `k-reharm-4` | tritone subs, backdoor, passing dim, added ii–V | 8 | connect | **reharm** | (b) |
| `k-reharm-16` | the sus reharm of ii–V | 8 | connect | **reharm** | (b): ii–V–I, then its sus substitute |
| `k-reharm-18` | planing under a given melody | 8 | melodychords | **reharm** | (a); **crosses areas** (Solo → Harmony) |
| `k-reharm-23` | each device under one held note | 6 | connect | **reharm** | (a)+(b) |
| `k-reharm-24` | each device in a ii–V–I, melody on top | 7 | connect | **reharm** | (a)+(b) |
| `k-tune-7…10` | a head reharmonized (preset plans) and comped, melody over | 8 | connect | **reharm** | (b) |
| `k-theory-5` | line clichés and a melody reharmonized | 8 | connect | **reharm** | (b) |

17 steps move. **They stay (with reason):**
- `k-reharm-1, -3, -8, -10, -22`: Build, shapes;
- `k-reharm-2, -6, -9, -11, -12, -13, -14, -15, -17, -19, -20`: Connect, device vocabulary as a given progression (`rh-mi` holds a top note on some options only);
- `k-reharm-5, -21`: Comping; `k-reharm-7`: Left hand;
- `k-vl-8` (given ii–V–I under a melody): Connect, voice leading;
- `k-tune-6` (melody over a preset reharm, solo texture): Melody with chords, the `solo-texture` axis's home.

The moved steps are the **given form** of an RBR rule (the app shows the chords). Each is linked to its rule in the rule table (`given:` field, §4) and served as that rule's first step when it exists.

### 2.1 The three ladders after the move (L0–L8 + beyond)

Counts are drill steps per content tier (STEP_SUB × `contentTier`, measured 2026-12-14). **New** = proposed here.

| L | Build (given a chord, play it) | Connect (given a progression, voice-lead it) | Reharm (under a melody, by rule) |
|---|---|---|---|
| 0 | 2: `k-sharm-7/8` triads on every degree | 2: `cadences-1`, `-11` | **new** `rb-root` |
| 1 | 1: `k-first-10` symbols · **fill:** a new step `k-sharm-65` (triads in root position and 1st inversion, K_H(1); RCM inversions L1 [V CAL]) | **0 (KNOWN_EMPTY) · fill:** a new step `k-vl-9` (triads to the nearest inversion, I–IV–V–I, K_H(1); A §7.7 default content) | **new** `rb-third`, `rb-fifth`, `rb-I-V` |
| 2 | 2 (was 3): `voicings-2`, `-3` | 7 | `k-ctone-1` (given) + **new** `rb-135`, `rb-I-IV-V` |
| 3 | 3: `k-sharm-9/10`, `k-reharm-1` | 7 | **new** `rb-cadence`, `rb-seventh` |
| 4 | 12 (was 13) | 11 | `k-ctone-2` + **new** `rb-1357`, `rb-diatonic` |
| 5 | 15 | 11 | **new** `rb-ninth`, `rb-sixth`, `rb-secdom`, `rb-v7-inv` |
| 6 | 13 (was 14) | 29 (was 30) | `k-ctone-3`, `k-reharm-23` + **new** `rb-eleven`, `rb-iiV`, `rb-tritone`, `rb-minor` |
| 7 | 9 (was 10) | 28 (was 29) | `k-ctone-4`, `k-reharm-24` + **new** `rb-colour13`, `rb-mi`, `rb-pdim`, `rb-cliche`, `rb-pedal`, `rb-per-note`, `rb-rotate`, `rb-bass-chrom`, `rb-bass-step`, `rb-secdom-all` |
| 8 | 14 (was 15) | 38 (was 47) | `k-ctone-5/6/7`, `k-reharm-4/16/18`, `k-tune-7…10`, `k-theory-5` + **new** `rb-backcycle`, `rb-chrom-iiV`, `rb-tt11`, `rb-constant`, `rb-plane`, `rb-colour-fix`, `rb-dimsub`, `rb-quartal`, `rb-ust`, `rb-free-mod` |
| 8+ | (as A §7.1) | Coltrane progressions (CAL §8.3) | **new** `rb-coltrane`, `rb-cycle-tune`, `rb-negative`, `rb-sight`, `rb-chorale`; Harris held |

**Does each still climb?**
- **Build:** L1 is the thinnest cell (1 step); the fill adds a second. L2 loses `k-ctone-1` but keeps a real climb (7ths, then shells). Every level keeps ≥ 2 steps after the fill.
- **Connect:** L1 is filled (the known gap). L6–L8 stay deep (28–38 steps).
- **Reharm:** every level L0–L8 has ≥ 1 rule. From L1 there are ≥ 2. Each level adds a role rule or a vocabulary rule that the one below lacks (§4). Without the new rules built, Reharm has content only at L2, L4, L6, L7, L8 (the moved steps). The empty cells go to KNOWN_EMPTY until the rules ship (§3.2).

## 3. Promotion consequences (flagged)

### 3.1 The rule change (D1, owner-approved)
- `subAreas.ts`: `S('reharm', 'harmony', 1, 'key', 'Reharm', 'הרמון מחדש')`, after `connect`. `gates: true` from L1 (Q1).
  - **No `fresh` flag** (red team #1): `fresh` routes a sub-area through the reading / by-ear families in `requiredKeysOf` (keyState.ts), which would leave Reharm with no required key and silently ungated. The item is rule × key; the fresh tune per take is the generator's business, not the flag's.
  - `keyTableOf` (keySets.ts) gets `case 'reharm'` → `'H'`, so the key set is K_H(L) (without it the default is K_T).
- `gatingSubs(L)` contains `reharm` for every L ≥ 1. The level bar (`levelBar.ts`) shows a Reharm segment with one cell per key of K_H(L) offered by that level's content.
- **Enforcement gap (must be fixed with the build).** Today `keyCoverage` (keyState.ts) skips a key-based sub-area that has no counted pass at ≥ L (`takesPart`). So an area can turn ready without one of its sub-areas. The owner rule (D1; SPEC-PRACTICE-BY-SUBAREA §6.2 "needs every sub-area that exists at the level") needs `takesPart` replaced by "required" for every gating sub-area with content at L (minus KNOWN_EMPTY).
  - This is one change in the one gate (no second layer), and it applies to every area, not only Harmony.
  - **Owner 2026-12-15: Technique too.** The exception that kept Technique on its own rule (the 2nd-best sub-area, `TWO_BEST_AREAS` / `takesPart`) is removed; D1 applies to every area, and `techniqueRank` / `techniqueCore` are deleted.
  - **Pass by average, one rule in all areas (owner 2026-12-15):** a sub-area counts as passed at a level when (a) every item has passed, or (b) its average score at that level is >= 90 and no item is below 80 (the share-of-target score the level views draw, `src/engine/passByAverage.ts`, read by `stageAPasses` for every area and course). D1 then reads "every gating sub-area passed" with this definition.
  - Test §13.2 pins it.
  - Because it tightens every area, it is listed as an amendment to SPEC-PRACTICE-BY-SUBAREA (§12).
- The Harmony area rank still reads `axes.ts` families (subAreas.ts header). The move stays inside Harmony, except `k-reharm-18` (Solo → Harmony) (§3.3).

### 3.2 Before the new rules ship
- The cells `reharm@1, @3, @5` have no step (only moved steps exist): **KNOWN_EMPTY** with reason "RBR rules not built". `reharm@0` is below first.
- **The moment STEP_SUB moves (even before new content):**
  - Harmony promotion to L2 needs a `k-ctone-1` pass in every key of K_H(2) that the step offers;
  - L4 needs `k-ctone-2`;
  - L6 needs `k-ctone-3` / `k-reharm-23`;
  - L7 needs `k-ctone-4` / `k-reharm-24`;
  - L8 needs any of the 11 L8 steps.
- **Default (Q2): ship the move and the first RBR rules together**, so no level is gated by a single given-form step.

### 3.3 Existing passes: what they count toward now
- Ids do not change, so `ItemState`, pass logs and key records stay as they are. `subOf()` reads STEP_SUB. **Every past pass on a moved step now counts for Reharm**, and no longer for Build / Connect / Melody with chords.
- **Area level:** the stored high-water never falls (`rankHW`, keyGatedReady). No Harmony level shown today drops.
- **Sub-area levels shown** (`subLevel`) can drop:
  - Build or Connect, for a learner whose evidence at a tier was mostly moved steps: likeliest at Build L2 (`k-ctone-1`) and Connect L8 (`k-tune-7…10`);
  - Melody with chords at L8 (`k-reharm-18`).
  - Reharm starts with those passes, never at zero for a learner who did them.
- **Next promotion:** the learner's next Harmony level needs Reharm at that level as well (D1). A learner whose Harmony level is already high keeps it. The gap line names Reharm.
- **Solo piano area:** `k-reharm-18` leaves Melody with chords L8, where 7+ steps remain (`k-harm-5…8, 10…12`). The live area rank via `axisOfFamily` must agree: add `k-reharm-18` to the tests/subAreas.test.ts pinned move list.
- **Calibration accounts:** before shipping, recompute both accounts' sub-area levels with and without the move. The table goes in the build report (test §13.2 snapshot); no number is guessed here.

## 4. The RBR rules: one ladder

### 4.1 Notation for the checks
- **One reader for the sub-area, `readRuleChord` in reharm.ts** (red team #3). `chordFinder.identifyChord` needs the played set to equal a quality's set exactly, so a voicing with the melody as a tension never reads; `commonTone.identifyChord` reads a triad as a 7th. The reader:
  - takes the cluster (onsets within 80 ms, a **guess**, §9);
  - finds (R, q) with q ∈ the rule's closed set Q such that q's **core** tones (QUALITY_INTS) are all played and every other played pc is an allowed tension of q (HARMONY-REHARM §2), never an avoid note (§4);
  - prefers the smallest quality (a triad before a 7th: C–E–G reads C), then the lowest note as root; bass B = the lowest note;
  - QUALITY_INTS gains `dim`, `6`, `m6`, `7sus4`, `m(maj7)`, `maj7♯5` (G-R12).
- `rb-quartal`, `rb-plane` and `rb-ust` are **shape rules**: no tertian reading; the base check's "q ∈ Q" is replaced by the rule's own shape check, and only "m sounds, on top" stays.
- The moved `k-ctone-7` keeps its frozen `gradeHeldChoices`. A test proves `readRuleChord` gives the same verdict on its cases; folding it in waits for that proof (no second reader for new items).
- m = the strong melody note's pitch class (meter-aware strong notes, §7.1). role(m) = `commonTone.degreeIn(m, R, q)`. Enharmonics are equal (memory `enharmonic-same-note`).
- **Base check (every rule):**
  - m sounds in the slot; from L4 it is the top note;
  - q ∈ Q;
  - role(m) is a chord tone or a HARMONY-REHARM §2 tension, never a §4 avoid note;
  - ≥ 3 notes sound (else the "incomplete" line).
- **Rule check:** the rule's own predicate, below, on the slot or on consecutive slots. All arithmetic is mod 12.
- **Voice leading** (average motion per voice) is logged and shown as feedback only. It is never part of the pass, except `k-ctone-7`, whose frozen rule stays.

### 4.2 Role rules (the melody note's function)

| Id (step) | L | Rule | Check | Source |
|---|---|---|---|---|
| `rb-root` (`k-rbr-1`) | 0 | the melody note is the root | R = m; q ∈ {M, m}; chord diatonic to the key | classical 1/3/5 [I Iowa State]; LCME G1 [V] |
| `rb-third` (`k-rbr-2`) | 1 | the note is the 3rd | m − R ∈ {3, 4}; q ∈ {M, m} | as above |
| `rb-fifth` (`k-rbr-3`) | 1 | the note is the 5th | m − R = 7; q ∈ {M, m} | as above |
| `rb-135` (`k-rbr-5`, given `k-ctone-1`) | 2 | free root / 3rd / 5th; any major or minor triad; never the same chord twice in a row | role ∈ {1, 3, 5}; chord(i) ≠ chord(i−1) | RR §2.2 [V] |
| `rb-seventh` (`k-rbr-8`) | 3 | the note is the 7th of a diatonic 7th chord | m − R ∈ {10, 11}; q ∈ {maj7, m7, 7, m7♭5}; diatonic | RR §3 B.2 [I] |
| `rb-1357` (`k-rbr-9`, given `k-ctone-2`) | 4 | any chord-tone role in a 7th chord, any root | role ∈ {1, 3, 5, 7}; q ∈ 7th set | `k-ctone-2` [V repo] |
| `rb-ninth` (`k-rbr-11`) | 5 | the note is the 9th | m − R = 2; q ∈ {maj7, m7, 7, 6, m6} | thejazzpianosite [V] |
| `rb-sixth` (`k-rbr-12`) | 5 | the note is the 6th / 13th of a tonic chord | m − R = 9; q ∈ {6, m6, maj7} | HARMONY-REHARM §2 [V] |
| `rb-eleven` (`k-rbr-15`) | 6 | the note is the 11th (m7, 7sus4) or the ♯11 (maj7♯11, 7♯11) | m − R = 5 with q ∈ {m7, 7sus4}; or m − R = 6 with q ∈ {maj7, 7} | HARMONY-REHARM §2 [V] |
| `rb-colour13` (`k-rbr-19`, given `k-ctone-4`) | 7 | the note is the 13th or an altered tone of a dominant | q = 7; m − R ∈ {9 (13), 1 (♭9), 3 (♯9), 8 (♭13)} | `k-ctone-4` [V repo]; Piano with Jonny role table [V] |
| `rb-rotate` (`k-rbr-25`) | 7 | a held or repeated note changes role on every chord | role(i) ≠ role(i−1); base check | Piano with Jonny, "play any note with any chord" [V] |
| `rb-colour-fix` (`k-rbr-34`) | 8 | one colour role for the whole phrase, named at the start (9, ♯11, 13 or ♭9) | m − R = the named interval (2, 6, 9, 1) on every strong note; q allows it (HARMONY-REHARM §2) | [I] (rule wording mine); role table [V] |

### 4.3 Vocabulary and motion rules (phrase and melody scope)

| Id (step) | L | Rule | Check | Source |
|---|---|---|---|---|
| `rb-I-V` (`k-rbr-4`) | 1 | only I and V (triads, root in the bass) under a 4-bar melody | chord ∈ {I, V}; base check | LCME G1 [V] |
| `rb-I-IV-V` (`k-rbr-6`) | 2 | only I, IV, V | chord ∈ {I, IV, V} | LCME G2 [I], G3 [V] |
| `rb-cadence` (`k-rbr-7`) | 3 | I, IV, V, 8 bars; a cadence at each phrase end | last two slots of a phrase ∈ {V–I, IV–I, x–V} | LCME G3 [V]; SJSU [V] |
| `rb-diatonic` (`k-rbr-10`) | 4 | the six diatonic triads (I, ii, iii, IV, V, vi), at least one of ii, iii, vi used; you play the melody | chord ∈ the six; ≥ 1 slot ∈ {ii, iii, vi}; base check (no stored "usual" chord: red team #10) | LCME G4–5 [V]; Felts ch. 1 "Simple Substitution" [I] |
| `rb-secdom` (`k-rbr-13`) | 5 | at least one secondary dominant, resolving to its diatonic target | some i: q(i) = 7, R(i+1) = R(i) + 5, chord(i+1) diatonic and ≠ I | Felts blurb [V]; LJS [V]; Minot State [I] |
| `rb-v7-inv` (`k-rbr-14`) | 5 | I, IV, V7, ii, vi and their inversions; the bass moves by step at each cadence | cadence slots: d(B(i), B(i+1)) ∈ {1, 2}, d = the circular distance min(x, 12 − x) | LCME G5 [V] |
| `rb-iiV` (`k-rbr-16`) | 6 | insert a ii–V before at least one target | slots i, i+1: q = m7 / m7♭5, then 7; R(i+1) = R(i) + 5; R(i+2) = R(i+1) + 5 | Levine Part III ch. 13 [V title]; RR §3 [I] |
| `rb-tritone` (`k-rbr-17`) | 6 | replace at least one V7 by its tritone substitute | q = 7 and R(i+1) = R(i) − 1, where the original was R + 6; base check on m | Levine *Jazz Piano Book* ch. 6 [V title] |
| `rb-minor` (`k-rbr-18`) | 6 | minor key: i, iv, V, V7, VI, iiø, inversions; cadence | chord ∈ {i, iv, V, V7, VI, iiø} | LCME G6 [V] |
| `rb-mi` (`k-rbr-20`) | 7 | at least one borrowed chord from the parallel minor | pcs(chord) ⊂ parallel minor and ⊄ the major key | LJS "modal interchange" [V]; Felts [V blurb] |
| `rb-pdim` (`k-rbr-21`) | 7 | a passing dim7 between two chords whose roots are a whole step apart | pcs(i) = {x, x+3, x+6, x+9} and R(i−1) + 1 ∈ pcs(i), R(i+1) = R(i−1) + 2 (the dim7 is symmetric: no root read) | LJS "diminished substitutions" [V]; Levine ch. 13 [I] |
| `rb-cliche` (`k-rbr-22`, given `k-theory-5`) | 7 | line cliché: three tones held, one voice moves by half step in one direction | 3 pcs constant over the chain; the 4th moves ±1 each chord, same sign | Felts "Line clichés" [I]; Berklee Online lesson list [V] |
| `rb-pedal` (`k-rbr-23`) | 7 | pedal point: the bass holds, the chords above change, the melody fits each | B constant over the span; pcs above change each slot; base check | LJS "pedal tones" [V] |
| `rb-per-note` (`k-rbr-24`) | 7 | every melody note gets its own chord | one chord onset per melody onset; chord(i) ≠ chord(i−1) | no primary source found [I]; RR §2.2 [V] (one-note form) |
| `rb-bass-chrom` (`k-rbr-26`, given `k-ctone-6`) | 7 | the bass falls (or rises) by half steps under the melody | B(i) − B(i−1) = −1 for every i (or +1, named at the start) | LJS "chromatic bass lines" [V]; Piano with Jonny [V] |
| `rb-bass-step` (`k-rbr-27`) | 7 | the bass moves by step, one direction for the phrase | the signed circular step (B(i) − B(i−1), taken in −6…+5) ∈ {±1, ±2}, one sign | [I] generalisation of the row above |
| `rb-secdom-all` (`k-rbr-28`) | 7 | every diatonic target (not I) is preceded by its own V7 | for each target slot j ≠ I: q(j−1) = 7, R(j) = R(j−1) + 5 | LCME G7 (V/V) [V]; LJS [V] |
| `rb-backcycle` (`k-rbr-29`) | 8 | backcycling: ≥ 3 dominants in a row around the cycle of fifths into the target | q = 7 for k ≥ 3 consecutive slots; R(i+1) = R(i) + 5; the last resolves | [I] (jazz jargon; no primary text seen) |
| `rb-chrom-iiV` (`k-rbr-30`) | 8 | ii–V pairs descending by half step | pairs (m7 on X, 7 on X + 5); the next pair's X = X − 1 | Levine ch. 14 [I] |
| `rb-tt11` (`k-rbr-31`) | 8 | the melody note is the ♯11 of a tritone-substitute dominant | q = 7; m − R = 6; R(i+1) = R(i) − 1 | PianoGroove [I]; HARMONY-REHARM §2 [V] (♯11 on 7) |
| `rb-constant` (`k-rbr-32`, given `k-reharm-18`) | 8 | constant structure: every chord has the same **named 4-note** quality (maj7, m7, 7 or m7♭5, named at the start), any roots | q(i) = the named q for all i; ≥ 3 different roots per phrase; base check (triads are not allowed: red team #11) | Schmeling, *Berklee Today* 2001 [V]; Felts "Constant structure patterns" [I] |
| `rb-plane` (`k-rbr-33`) | 8 | planing: the **named** 4-note voicing (maj7 drop 2, m7 drop 2 or a 4-note quartal stack, as `k-reharm-18`) built down from each melody note | the top-down interval vector = the named shape's in every slot; top = m | LJS "parallel chords" [V] |
| `rb-dimsub` (`k-rbr-35`) | 8 | replace a V7 by the dim7 on its 3rd, 5th, 7th or ♭9 | pcs = {x, x+3, x+6, x+9}, x ∈ {3, 5, ♭7, ♭9 of the V7} | LJS [V]; Felts [I] |
| `rb-quartal` (`k-rbr-36`) | 8 | non-tertian: every chord is a stack of 4ths under the melody | adjacent voices 5 apart (one 6 allowed); top = m | LJS "non-tertian harmony" [V] |
| `rb-ust` (`k-rbr-37`) | 8 | upper structure: a triad over a dominant's 3–7 shell, the melody the triad's top | LH pcs = {R+4, R+10}; RH = a major / minor triad ≠ the chord's own I triad, pcs ⊂ {1, 3, 5, ♭7} ∪ R7's tensions (9, ♭9, ♯9, ♯11, 13, ♭13), so II, ♭III, ♭V, ♭VI, VI triads all count; top = m | Levine *Jazz Piano Book* ch. 14 Upper Structures [V title] |
| `rb-free-mod` (`k-rbr-38`) | 8 | only the opening tonic given; free diatonic; one modulation allowed | each slot diatonic to the key or to one closely related key, entered by its V; final cadence | LCME G8 [V] |
| `rb-coltrane` (`k-rbr-39`) | 8+ | Coltrane substitution: tonics a major 3rd apart, each preceded by its V7 | T(k+1) = T(k) ± 4; each tonic preceded by q = 7 on T + 7 | Levine ch. 15 [V]; Wikipedia "Coltrane changes" [V] |
| `rb-cycle-tune` (`k-rbr-40`) | 8+ | a whole simple tune: every chord is the dominant of the next, ending on I | R(i+1) = R(i) + 5 throughout; base check on every strong note | [I]: the Larry Goldings attribution is **not confirmed** (no primary source found 2026-12-14); never named on screen |
| `rb-negative` (`k-rbr-41`) | 8+ | negative harmony: play the reflection of the given chord around the tonic–dominant axis (advanced) | in key T: pcs → (2T + 7 − pc); the played set = the reflected set | Wikipedia "Negative harmony" [V] (Levy, Coleman; Collier popularised it); also linked from the math-theory track (memory `math-theory-plan`) |
| `rb-sight` (`k-rbr-42`) | 8+ | an unseen whole PD tune at sight in tempo, under one named L8 rule | the named rule's check; no untimed preview | LCME G4–8 at sight [V] |
| `rb-chorale` (`k-rbr-43`) | 8+ | harmonize a chorale melody (rule `rb-free-mod` in four voices); Bach's harmonization shown after, as a comparison | `rb-free-mod` check; voice leading logged | Riemenschneider [V]; after G-R8 |

**Ids:** family `k-rbr`, step = index + 1 in `RBR_RULES`, **append only** (as `k-istage`). Rule ids (`rb-…`) are the display key. Step numbers above are the proposed order.

### 4.4 Researched leads that gave no rule (honest list)
- **Larry Goldings** circle-of-fifths reharm of simple melodies: no primary source found (Open Studio, interviews, videos searched). The rule exists as `rb-cycle-tune` [I], without the name.
- **Bill Evans, Fred Hersch, Brad Mehldau:** no method statement found that gives a checkable rule. Nothing added.
- **Barry Harris moving 6th-diminished:** jazzworkshops.com lists video titles ("Moving Sixth Chords Into Each Other", "How to Harmonize with Diminished Notes") [V titles], content not seen. **Held** (memory `only-verified-theory`). The proposed check is ready: on the tonic, chord ⊂ {1, 3, 5, 6}; between, chord ⊂ the dim7 {2, 4, ♭6, 7}. It gets no step id until a primary text is seen.
- **Levine Part III** ch. 13–14 subsections and **Felts'** full chapter list: not seen. The rows cite chapter titles only.

### 4.5 Style focus
- **Classical rules:** `rb-I-V` … `rb-v7-inv`, `rb-minor`, `rb-secdom-all`, `rb-pedal`, `rb-bass-step`, `rb-per-note`, `rb-free-mod`, `rb-chorale`.
- **Jazz rules:** everything else from L5.
- Each level from L5 has ≥ 2 rules of each kind (test §13.3).
- The style focus decides the serving order: a classical focus is served the classical rules first, jazz and pop the jazz rules. The sub-area level counts passes of any of the level's rules (the one engine, §7.3), so neither focus is held back.
- **Minor keys:** the rules of L0–L5 run in the major keys of K_H(L). `requiredKeys` lists only the keys a level's content offers (levelBar rule), so minor keys enter at L6 with `rb-minor` and the jazz rules on minor tunes.

## 5. The ladder inside a level (scope, then rubato, then tempo, then axes)

Owner order per level and rule (D6):

| Step | Scope | Clock | Opens the next | Engine |
|---|---|---|---|---|
| S1 | **single note** (role rules), or a **two-note cell** | untimed | 1 clean take | the rule check (§4) |
| S2 | **phrase** (4 bars, chord places marked; from L4, places chosen) | **rubato with spot-fix** | 1 clean untimed phrase run | piece-coach frame (§6.2) |
| S3 | **whole melody** (8–32 bars; from L4 an unseen tune) | **rubato with spot-fix** | 1 clean untimed whole run | piece-coach frame |
| S4 | the same rule, a fresh tune, **in tempo** | tempo ladder (click + now-cue) | the item pass (frozen) | tempo engine (`ItemState`) |
| S5 | the rule + **variation axes** | in tempo | k_req(L) mastered axes | variation engine (§8) |

- Role rules at L0–L1 (note scope) use S1 then S4 on a series of single notes (the app plays each note on the click; the learner plays the chord). They skip S2–S3.
- **Stage state, not rungs** (red team #5): `#rN` means a tier in keyState `stepInfo`, so stages do not use it. The stage is one optional field on the plain item's `ItemState`: `rbrStage: 1 | 2 | 3 | 4` (4 = the tempo ladder is open). S1–S3 takes are logged with `countsForRank: false` (axisRank.ts `counting`), so an untimed take never covers a key or ranks (red team #6). S4 is the plain item; S5 is combo items (§6.3).

## 6. The three-engine cycle

### 6.1 State diagram (per rule × key; text)

```
 [LOCKED]  rule r of level L
    │  the Reharm gate (subGate.ts) reaches L − 1: L ≤ gate + GATE_STRETCH  (Q3)
    ▼
 [S1 SCOPE]  single note / cell, untimed, no axes
    │  1 clean take
    ▼
 [S2 PHRASE RUBATO] ──rule broken in bar b──▶ [SPOT-FIX b] (untimed, bar b ± its neighbour,
    │  1 clean phrase run          ▲          piece-coach segment/troubleOf/recordRep)
    │                              └──── clean on the spot ──┘
    ▼
 [S3 WHOLE RUBATO] ──rule broken in bar b──▶ [SPOT-FIX b] (same flow) ──▶ back to a whole run
    │  1 clean whole untimed run
    ▼
 [S4 TEMPO]  plain item rule × key, the tempo ladder from the musical floor to the level target
    │  (a missed take: the existing tempo step-down; never back to S2 unless the take is untimed-floor, rubato rule)
    │  item pass (frozen record rule) in this key
    ▼
 [S5 AXES]  variation engine adds one axis at a time (comboRoom: kCap by the weakest credited area,
    │        each axis open by the learner's level in ITS OWN sub-area); each combination its own item
    │        from comboStart; misses → weakestAxis step-down
    │  (when LBC M1 ships) k_req(L) mastered axes on the rule (concLevel); until then the S4 item pass
    ▼
 [COUNTED AT L]  the rule's records count for the Reharm sub-area level at L (one engine)
    │  all Harmony sub-areas at L + key coverage + the round → Harmony level L (promote())
    ▼
 rules of level L + 1 move from LOCKED to S1; the L rules stay in review:
 tempo and axes keep rising on them (challenge without rank)
```

- **Fresh material every take:** each take draws a new note, cell or tune for the rule (the rule is the item, never the tune). A rubato stage keeps its one tune until its clean run, because spot-fix needs the same bars. The next stage draws a new tune.
- **Three engines in parallel, one display:** rules (this spec) × tempo (`tempoRule`, `ItemState`) × axes (`expr.ts`, `load.ts`, `axisGrade.ts`). All of them render through the one notation / chart display: the melody on the staff, and the chord row as the chart player's chord lane (§11.3). Each take shows one rule card ("Melody = the 3rd of each chord").

### 6.2 The rubato stage reuses the piece coach (no new layer)
- **The material as a Piece:** the tune's melody + bar lines + slot grid is a `Piece` (`piece/score.ts`), shown with the chart layout of the chart-player seam (layout `'chart'`, proposed in AUDIT-CHART-PLAYER-STANDARDS-2026-12-14, not in code yet: G-R16). The learner's chords are graded per slot by §4.
- **A take → `RepResult`:**
  - `acc` = the share of slots that pass;
  - `timingOk` = true (untimed);
  - `errorBar` = the first bar with a broken rule.
  - `recordRep` updates `troubles`, and `troubleOf` lists the trouble bars.
  - `segment(p, …)` cuts the phrase or tune into spots (size 4, or 2 for an 8-bar phrase).
- **Spot-fix flow:** the same as pieces (memory `piece-spot-fix`): stay on the trouble bars, untimed, until clean, then back into the run. No tempo while in rubato (memory `rubato-then-tempo`).
- **State:** the piece coach's `PlanState`, keyed `rbr:<stepId>:<tuneId>:<key>`, in the existing plan store. It is dropped when the clean whole run opens S4. **No new store.**
- **What is never reused:** the piece coach's tempo ladder (`BpsState`), chunk order, `done` / `maint` review and Repertoire credit. S4 is the drill tempo engine, because the item is the rule, not the tune.
- **Spots come from the rule breaks, not from melody difficulty** (red team #9): the spot is the broken bar ± one neighbour (memory `piece-spot-fix`), read from `troubleOf`; `segment()` supplies only the phrase boundaries.
- **Isolation:** every reader of the plan store skips keys with the `rbr:` prefix (piece list, Repertoire, review). One filter, tested (§13.1 item 4).

### 6.3 Persisted state (no new store)

| What | Where | Key |
|---|---|---|
| the rule | the step id `k-rbr-N` (an `RBR_RULES` index, append only) | — |
| stages S1–S3 | `ItemState.rbrStage` (one optional field on the existing record) + takes with `countsForRank: false` | step × key |
| rubato trouble bars | piece-coach `PlanState` (existing store), deleted at S3's clean run | `rbr:<step>:<tune>:<key>` |
| tempo state | `ItemState` (`cleanBpm`, `goalBpm`, `targetBpm`, `passLog`, `history`) | `itemId = k-rbr-N`, `key` |
| **per key** | S1–S3 run in the rule's **first** key only; every later key of K_H(L) enters at S4 (its first take untimed, the tempo ladder's own rubato start) | — |
| opened axes per rule | **derived**: the combo `ItemState`s `k-rbr-N:x-…` (`comboId` / `exprSuffix`) that exist, + `exprOpen` against the learner's levels | combo id × key |
| the chords played | the take record only (feedback, voice-leading log); never replayed as the answer | take |

### 6.4 Grading in the cycle
- **S1–S4:** the rule check per slot (§4), plus at S4 the frozen timing window on chord onsets (AM §3.2).
- **S5:** the rule check per slot **plus** one verdict per added axis (`axisGrade.ts`, conjunctive). **There is no "same chords" check:** any valid chords pass on every take.
- **Credit:** the rule verdict credits Reharm. Each axis verdict credits its own sub-area, weighted by `verdictWeight` (load.ts). A miss under load never writes to the axis's single-axis record (axisGrade header).

### 6.5 Check against the frozen pass rules (memory `pass-rule-freeze`)

| Frozen rule | Status here |
|---|---|
| item pass: `independentChecks`, `RECORD_MIN` = 3, `RECORD_PAIR`, `RECORD_SHARE`, sessions `COLD_GAP_H` | unchanged; S4 and S5 items use it as is |
| the tempo rule (`tempoRule`, miss drop by severity) | unchanged |
| k_req by level (LBC §2.2: 0 at L0–3, 1 at L4–7, 2 at L8), material-owned sub-area | **not built yet** (LBC M1; red team #7). Reharm follows it when it ships for every sub-area, never alone. Until then Reharm's level, like Connect's, needs no axes; S5 is challenge and Touch / Time credit. When it ships, `loud` and `artic` open from Dynamics / Articulation L0, so k_req = 1 is always reachable even where Pulse, Balance or Subdivision cells are KNOWN_EMPTY |
| combination start and load (VL `COMBO_START`, budget, kCap by the weakest area) | unchanged |
| step-down (`weakestAxis`, SPEC-VARIATION-STEPS) | unchanged |
| rubato before tempo; spot-fix | the owner's rules, reused |
| **promotion needs every sub-area** | **changed by owner decision D1**; plus the `takesPart` enforcement gap (§3.1) |
| **when rules open** | **needs an owner decision (Q3):** "a new rule opens only when the Harmony level rises", read literally, deadlocks. Promotion to L + 1 needs Reharm passes at L + 1, so the L + 1 rules must be open before the level rises. Default: rules of L + 1 open when the Reharm gate reaches L (the existing `GATE_STRETCH` = 1). The cycle still restarts at each level, and new rules never open further ahead. |

## 7. Measurement

### 7.1 Slots and strong notes
- **Slots:** one per bar at L0–L3; one or two per bar from L4 (half bars); the rule may require one per melody note (`rb-per-note`).
- **Rubato:** slots are filled in order, one cluster each (as `ctFreeAnalyze` `voicingsOf`).
- **Tempo:** a cluster belongs to the slot whose start it is within the frozen timing window of.
- **Strong notes, meter-aware:** the slot's first note, any note of a beat or longer, and the notes on strong beats (4/4: 1 and 3; 3/4: 1; 2/4: 1; 6/8: 1 and 4). Other notes are free (passing / neighbour). This generalises `checkMelody` (4/4 only today, G-R11).
- **Who plays what:**
  - ~~Below L4 the app plays the melody and the learner plays the chords; from L4 the learner plays both.~~ **v2.1 (owner 2026-12-16):** the learner plays both, the melody on top, from L0. The app plays the melody only in the scaffold stage S0 (before S1, the rule's first key, untimed, one clean take opens S1, never an item pass or a key cover; SPEC-HARMONIZE v0.4 §0.3).

### 7.2 Evidence, pass, level (checklist 1–6)
- **Evidence unit:** item = rule step × key in K_H(L) (the tune is drawn per take by the generator; the sub-area carries no `fresh` flag, §3.1). Clean = every slot passes §4.1 + the rule check; at S4 / S5 also the frozen timing window and every axis verdict.
- **Pass:** the item pass, unchanged (§6.5). Credit goes through `creditOf` → `axisRankStageA` → `promote()`; there is no second scorer.
- **Level:** the Reharm sub-area level = `subCore(reharm)` over its steps (one engine, as Connect). Harmony needs Reharm at L (D1).
- **Memory vs skill:** the rule is the item, and every take has fresh material (a new note, cell or tune; from L4 an unseen tune at S3). There is nothing to memorise but the rule, which is the skill. The given-form moved steps (fixed content) keep the SPEC-AREA-MEASURE §1.2 freshness decay.
- **Ready → round → level:** as every Harmony sub-area (the promotion round draws Reharm items like Build / Connect items; retry and decay are the item pass's).
- **Challenge keeps rising:** within a level, tempo and axes keep climbing on passed rules, and the L + 1 rules are open through the stretch (§6.5 Q3).

### 7.3 Feedback: one line, measured vs target + the next step

| Miss | en | he |
|---|---|---|
| wrong role | "Bar 3: E was the 5th of A minor; rule: the 3rd. Try C." | "תיבה 3: <bdi>E</bdi> היה הקווינטה של <bdi>Am</bdi>; הכלל: הטרצה. נסו <bdi>C</bdi>." |
| quality outside the rule | "Bar 5: D7 isn't allowed here; rule: I, IV, V only. Try G." | "תיבה 5: <bdi>D7</bdi> לא מותר כאן; הכלל: רק <bdi>I</bdi>, <bdi>IV</bdi> ו־<bdi>V</bdi>. נסו <bdi>G</bdi>." |
| relation broken | "Bar 4: the bass went up a 4th; rule: down by half steps. Try B♭ in the bass." | "תיבה 4: הבס עלה קוורטה; הכלל: יורד בחצאי טונים. נסו <bdi>B♭</bdi> בבס." |
| avoid note | "Bar 2: F over Cmaj7 is an avoid note. Pick a chord that holds F." | "תיבה 2: <bdi>F</bdi> מעל <bdi>Cmaj7</bdi> הוא צליל להימנע ממנו. בחרו אקורד שמחזיק את <bdi>F</bdi>." |
| not on top | "Bar 2: the melody E wasn't on top. Put it in the top voice." | "תיבה 2: ה־<bdi>E</bdi> של המנגינה לא היה למעלה. שימו אותו בקול העליון." |
| incomplete | "Bar 4: only two notes sounded. Play the whole chord." | "תיבה 4: נשמעו רק שני צלילים. נגנו את כל האקורד." |
| no cadence | "The phrase ends on IV; rule: a cadence. Try V in bar 7." | "המשפט נגמר על <bdi>IV</bdi>; הכלל: קדנצה. נסו <bdi>V</bdi> בתיבה 7." |
| rubato, spots left | "6 of 8 bars keep the rule; bars 3 and 7 next, no click." | "6 מתוך 8 תיבות שומרות על הכלל; עכשיו תיבות 3 ו־7, בלי קליק." |
| clean whole run | "All 8 bars keep the rule. Next: the same rule at ♩60." | "כל 8 התיבות שומרות על הכלל. הבא: אותו כלל ב־<bdi>♩60</bdi>." |
| item passed | "Rule passed in G. Next: the same rule with staccato chords." | "הכלל עבר ב־<bdi>G</bdi>. הבא: אותו כלל עם אקורדים בסטקטו." |
| axis missed (S5) | the axisGrade line, worst first (max 2), then "Rule kept." | שורת ה־<bdi>axisGrade</bdi>, ואז "הכלל נשמר." |

- No discouraging zeros: a take with no clean slot names what held ("3 chords played; bar 1 kept the rule"), never "0/8".
- Every line names measured vs target and the next step (memory `never-bare-not-yet`).
- Brief page line: "Any chord that keeps the rule is right." / "כל אקורד ששומר על הכלל נכון."

## 8. Reharm under the variation engine (owner addition, as refined by D6)

- **What varies:** the **rule**, never a stored chord list. The learner re-chooses the chords on each take, under the rule, with the added axes.
- **Engine:** the one variation engine, with nothing new:
  - the axis table (`expr.ts` EXPR_ROWS, `variationAxes.ts`);
  - the load model (`load.ts` comboRoom, `kCap` by the weakest credited area, `comboStart`);
  - per-axis verdicts (`axisGrade.ts`);
  - the step-down (`weakestAxis`);
  - the matrix (§10).
- **Opening:** every axis value opens by the learner's level in **that axis's own sub-area** (VL §2, `exprOpen`). The stack count is limited by the weakest credited area (`OWNER_DEFAULTS.kBy = 'weakest'`).
- **Grading:** the rule check per slot plus the per-axis verdicts (§6.4).
- **The axes on a rule, and where each credits:**

| Axis | On a reharm rule | Credits | Opens by |
|---|---|---|---|
| touch: `loud`, `loud-shape`, `accent` (turn-top), `artic`, `balance` (`rh-over`) | the chords (and from L4 the melody) under the value | Dynamics / Articulation / Balance | own sub-area level |
| `pedal` | one change per chord, ≥ 4 changes | Pedal | Pedal level |
| time: `click` (sparse), `place`, `slow` | the S4 tempo engine is the base; these vary it | Pulse | Pulse level |
| feel: `swing` | only with a comping-rhythm value of 8ths | Subdivision | Subdivision level |
| register (`reg-rhy-col` reg) | the voicing an octave up / down | none (variety) | — |
| `hand-split` | the same chord, another LH / RH split | Hands (counts in K, never k_req) | its home (L3) |
| **`voicing`** (shell, rootless, drop 2, drop 3, quartal) | the learner voices the rule's chords in the named type; **a new shape check is needed** (red team #8: `drills/harmonyGrade.ts` has none). It reuses the voicing types that `voiceLeadDrills` already builds (`type: 'close' | 'drop2' | 'spread'` …) as the reference shapes | Build | the Build level of that shape (shells L2, rootless L4, drop 2 L5, drop 3 L6, quartal L5–6) |
| **`comp-rhythm`** (`four`, `charleston`, `anticip`, `reverse`, `garland`: the existing `COMP_HITS` values only) | the chords in a named comping rhythm; onsets graded against the pattern's hits | Comping | Comping level |
| **`solo-texture`** (D5) | melody on top over an LH pattern or a two-hand voicing | Melody with chords (counts in K, never k_req) | Melody with chords level, from Reharm L5 |
| key | **not an axis**: a new key is a new item (rule × key) | — | K_H(L) |

- **`voicing` and `comp-rhythm` are `held` in variationAxes.ts today (NO_TRANSFORM).** On reharm (and chart) material they need no note transform: they are constraints that the learner plays. `comp-rhythm` is graded by the existing `COMP_HITS` onsets. `voicing` needs one new shape-check function in `drills/harmonyGrade.ts` (G-R15), shared by every chord drill; no new engine or layer.
- **Step-down:** a missed combination drops its weakest axis (SPEC-VARIATION-STEPS), never the rule. A rule missed at S4 follows the tempo rule's drop. A take that is broken at the untimed floor returns to the rubato stage (memory `rubato-then-tempo`).

## 9. Material

- **Single notes and cells:** generated (a pitch is not a composition).
- **PD tunes:** the songbook's **40 non-`own` tunes**. The 7 `own: true` tunes are excluded (memory `no-claude-composed-music`). Further pre-1931 US folk tunes and spirituals may be added (memory `us-copyright-law`).
  - The songbook's Roman numerals are one valid answer, shown after a pass as "the usual chords", never as the only one.
  - An adapter turns a `SongDef` into melody + slot grid (G-R3).
- **Solvability filter (a test, not a hand list):** a tune enters rule r's set only when the rule solver finds a solution under r. Each phrase must also have a strong note the tonic does not hold.
- **Bach chorale melodies:** only after the edition check (G-R8); `rb-chorale` waits for it.
- **Never:** app-written heads (`HEADS`), composed melodies, unverified Harris material.
- **The moved `k-tune-7…10`:** they run on `HEADS` today and move to PD tunes with their ids kept (G-R3, memory `standards-chords-only`).
- **Constants, each a guess with a calibration plan** (the two calibration accounts; the 2027-01-08 shadow review):
  - 80 ms cluster window;
  - tempo targets ♩60 (L0–3), ♩80 (L4–5), ♩100 (L6–8). No exam sets one; LCME asks for "steady" [V].

## 10. The matrix row (`docs/piano-depth/matrix.json`)

- Applied by the builder, together with `pairMatrix.data.ts` regenerated and `tests/pairMatrix.test.ts` (G-R10).
- The matrix grows to 26 sub-areas and 18 axes (`voicing`, `comp-rhythm`, `solo-texture` added). Each new axis gets a full row, default `no` except the cells below and the v1 `solo-texture` list. SPEC-VARIATION-LOAD §18 is amended to match.

```json
[
 {"a":"sub:reharm","b":"axis:loud","v":"yes","src":["SPEC-REHARM §8"],"load":"prior"},
 {"a":"sub:reharm","b":"axis:loud-shape","v":"from","from":2,"only":">= 6 chord onsets a direction","src":["SPEC-REHARM §8"],"load":"prior"},
 {"a":"sub:reharm","b":"axis:accent","v":"only","from":4,"only":"turn-top / turn-bottom only","src":["SPEC-REHARM §8","VAR §7"],"load":"prior"},
 {"a":"sub:reharm","b":"axis:artic","v":"from","from":2,"only":"staccato / legato chords; never with a pedal-down value","src":["SPEC-REHARM §8"],"load":"prior"},
 {"a":"sub:reharm","b":"axis:artic-shape","v":"no","why":"chord streams have no single length line [I]","src":["A §8.1"],"load":"none"},
 {"a":"sub:reharm","b":"axis:balance","v":"from","from":4,"only":"rh-over: the learner's melody over the chords (from L4 the learner plays the melody)","src":["SPEC-REHARM §7.1"],"load":"prior"},
 {"a":"sub:reharm","b":"axis:pedal","v":"from","from":4,"rule":"changes>=4","only":"one change per chord","src":["SPEC-PEDAL §6.2"],"load":"prior"},
 {"a":"sub:reharm","b":"axis:swing","v":"only","from":5,"only":"with a comp-rhythm value of 8ths only","src":["SPEC-REHARM §8"],"load":"prior"},
 {"a":"sub:reharm","b":"axis:click","v":"from","from":0,"only":"timed steps (S4+); sparse values by the Pulse level","src":["SPEC-REHARM §5"],"load":"prior"},
 {"a":"sub:reharm","b":"axis:place","v":"from","from":5,"only":"MIDI; chord onsets against the learner's on-beat baseline","src":["owner 2026-12-14"],"load":"prior"},
 {"a":"sub:reharm","b":"axis:slow","v":"yes","only":"practice record at the Pulse floor","src":["VL §9.5"],"load":"c_slow by gap prior"},
 {"a":"sub:reharm","b":"axis:hand-split","v":"from","from":3,"only":"voiced chords of 3+ notes; counts in K, never k_req","src":["A §6"],"load":"prior"},
 {"a":"sub:reharm","b":"axis:licks","v":"no","why":"improvisation material; the rule fixes the chord choice, not a line","src":["SPEC-REHARM §8"],"load":"none"},
 {"a":"sub:reharm","b":"axis:constraints","v":"link","only":"improvising over the rule's chords credits Lines","src":["SPEC-REHARM §11.1"],"load":"none"},
 {"a":"sub:reharm","b":"axis:reg-rhy-col","v":"only","from":1,"only":"register only (the voicing an octave up / down); no credit","src":["SPEC-REHARM §8"],"load":"prior"},
 {"a":"sub:reharm","b":"axis:voicing","v":"from","from":2,"only":"the shape's Build level opens it (shell L2, rootless L4, drop 2 L5, drop 3 L6, quartal L5)","credit":"build","src":["SPEC-REHARM §8"],"load":"prior"},
 {"a":"sub:reharm","b":"axis:comp-rhythm","v":"from","from":3,"only":"COMP_HITS values only: four L3, charleston L5, anticip / reverse / garland L6","credit":"comping","src":["SPEC-REHARM §8"],"load":"prior"},
 {"a":"sub:reharm","b":"axis:solo-texture","v":"from","from":5,"only":"melody on top over an LH pattern or two-hand voicing; counts in K, never k_req","credit":"melodychords","src":["SPEC-REHARM §8","owner Q3 v1"],"load":"prior"},
 {"a":"sub:reharm","b":"sub:scales","v":"no","why":"no shared take","load":"none"},
 {"a":"sub:reharm","b":"sub:arpeggios","v":"no","why":"no shared take","load":"none"},
 {"a":"sub:reharm","b":"sub:fingers","v":"no","why":"no shared take","load":"none"},
 {"a":"sub:reharm","b":"sub:hands","v":"no","why":"via the hand-split axis only","load":"none"},
 {"a":"sub:reharm","b":"sub:build","v":"prereq","only":"the rule's chord types at Build L first (serving order)","load":"none"},
 {"a":"sub:reharm","b":"sub:connect","v":"prereq","only":"the rule's device as a progression at Connect L first (serving order)","load":"none"},
 {"a":"sub:reharm","b":"sub:dynamics","v":"via","load":"none"},
 {"a":"sub:reharm","b":"sub:articulation","v":"via","load":"none"},
 {"a":"sub:reharm","b":"sub:balance","v":"via","load":"none"},
 {"a":"sub:reharm","b":"sub:pedal","v":"via","load":"none"},
 {"a":"sub:reharm","b":"sub:pulse","v":"mat","from":3,"credit":"pulse","only":"a Time item on a rule's chords credits Pulse only","load":"prior"},
 {"a":"sub:reharm","b":"sub:subdivision","v":"mat","from":5,"credit":"subdivision","only":"through swing","load":"prior"},
 {"a":"sub:reharm","b":"sub:oddmeter","v":"no","why":"v2: 3/4, 2/4, 6/8 tunes only","load":"none"},
 {"a":"sub:reharm","b":"sub:comping","v":"link","only":"comp-rhythm axis credits Comping; comping a reharm chart in the chart player credits Comping","load":"none"},
 {"a":"sub:reharm","b":"sub:lefthand","v":"no","why":"LH patterns ride only inside solo-texture, which credits Melody with chords","load":"none"},
 {"a":"sub:reharm","b":"sub:melodychords","v":"link","only":"solo-texture credits it; Melody with chords L-1 before S2 (serving order)","load":"none"},
 {"a":"sub:reharm","b":"sub:lines","v":"link","only":"improvisation over the rule's chords credits Lines","load":"none"},
 {"a":"sub:reharm","b":"sub:vocabulary","v":"no","why":"no shared take","load":"none"},
 {"a":"sub:reharm","b":"sub:melodic","v":"no","why":"no shared take","load":"none"},
 {"a":"sub:reharm","b":"sub:harmonic","v":"link","only":"reharm-spot, ct-degree, func-color credit Harmony by ear","load":"none"},
 {"a":"sub:reharm","b":"sub:transpose","v":"no","why":"a new key is a new item, not a transposition take","load":"none"},
 {"a":"sub:reharm","b":"sub:sing","v":"only","from":2,"credit":"sing","only":"sing the melody while playing the chords","load":"prior"},
 {"a":"sub:reharm","b":"sub:reading","v":"no","why":"the melody is shown; reading is not measured","load":"none"},
 {"a":"sub:reharm","b":"sub:pieces","v":"link","from":8,"only":"rb-chorale comparison; playing the chorale credits Pieces","load":"none"},
 {"a":"sub:reharm","b":"sub:memory","v":"no","why":"fresh material","load":"none"}
]
```

## 11. Where it is served

### 11.1 Modules (checklist 8)

| Module | Reharm |
|---|---|
| By topic | Harmony & voicings → Reharm: rules by level, each with its stage (S1–S5), opened to the gate + 1 |
| By key | S1 / S4 of the day's key (the fresh slot, as Melody by ear); never holds a key round open |
| Key session | one Reharm slot in the Harmony share, in serving order (Build L → Connect L → Reharm L); rubato stages S2–S3 run in the piece-coach frame inside the session |
| Daily workout | the Harmony slot of the daily split, rotated with Build and Connect (DA; no new slot) |
| Path | Harmony unit steps per rule; course-change checklist (opener, glyph per rule, memory `path-step-symbols`) |
| Level test | plain S4 items, by breadth like Build / Connect (required sub-area) |
| Rounds | Reharm items in the Harmony round (required sub-area) |
| Piece coach | serves only the rubato frame of S2–S3 (§6.2); no piece credits Reharm |
| Licks, Encore, My song | no (no symbolic melody / not rule material) |
| Games | Hold the Note, Third Jump and Dark Side stay in the Ear course |
| ReharmStudio | free play; its saved plans are not items |
| Chart player | §11.3 |

### 11.2 Courses and inputs (checklist 7, 9)
- **Keys:** this spec.
- **Guitar** (`g-ctone`, `g-color`) and **bass** (`b-counter`): later, on the same engine (G-R9). Their areas keep today's gates.
- **Voice, drums:** n/a (no chords).
- **Ear course:** keeps its items (they credit Harmony by ear).
- **Inputs:**
  - MIDI is required;
  - with mic only, every Reharm cell shows "not measured", never a guess.
  - **Mic-only learners and the required gate:** one input-aware "measurable" predicate inside the one gate (`keyCoverage` / `keyGatedReady` take the learner's input), for **every** area, not only Reharm (red team #4). A sub-area the learner's input cannot measure is shown "not measured" and is not required. Without it, G-R14 would block mic learners on any MIDI-only sub-area.

### 11.3 The chart-player seam
- **HarmonicVariant (chart player)** owns the richer versions of a tune's changes and calls `reharm.ts` as a library.
- **Reharm** owns `reharm.ts` and every item where the learner chooses chords.
- The rubato stage displays through the chart layout (§6.2). A take's chords may be shown in the chart player as "my reharm" / "ההרמון שלי". They are a display of one take, never a stored answer and never an item.
- Playing anything in the chart player credits Comping or Lines, never Reharm.

## 12. Gaps and amendments

| Id | Gap | Fill |
|---|---|---|
| G-R1 | `k-rbr` family and `RBR_RULES` (43 rows, append only) | one generator over notes, cells and songbook tunes; the rule checks of §4 in `reharm.ts` |
| G-R2 | two substitution engines (`reharmSpot.ts` `subBar` / `subSpan` vs `reharm.ts` `deviceBars`) | as v1: fold into `reharm.ts`; 50 old seeds replay |
| G-R3 | `k-tune-7…10`, studio on app-written `HEADS` | `SongDef` adapter; PD tunes, ids kept |
| G-R8 | Bach chorale edition unverified | note-by-note check before `rb-chorale` |
| G-R9 | guitar and bass | later, same engine |
| G-R10 | matrix row + 3 new axes | §10, VL §18 |
| G-R11 | `checkMelody` 4/4 only | meter parameter |
| G-R12 | `chordRecognize` lacks dim triad, 6, m6 | add them |
| G-R13 | registrations | STEP_SUB rows (move §2 + `k-rbr`), `contentTier`, `offer/subSpecData.ts`, `canonEdges`, `tests/fixtures/rrIds.json`, glyphs, brief pages (en + he) |
| G-R14 | the `takesPart` enforcement gap | `keyCoverage` requires every gating sub-area with content at L (§3.1) |
| G-R15 | `voicing`, `comp-rhythm` held (NO_TRANSFORM) | played constraints on chord material (§8); `voicing` needs a new shape check in `drills/harmonyGrade.ts`; `comp-rhythm` uses `COMP_HITS` |
| G-R16 | chart layout `'chart'` not in code | from SPEC-CHART-PLAYER when it exists; until then the rubato stage uses the piece view with a chord row |
| G-R17 | Build L1 / Connect L1 fills | new steps `k-sharm-65` (Build L1) and `k-vl-9` (Connect L1), appended; a step has one home tier and rung tiers exist only for Technique (red team #14), so no "L1 tier" of an existing step |
| G-R18 | KNOWN_EMPTY `reharm@1, @3, @5` until G-R1 ships | `subAreaLevels.ts`; removed with the rules (Q2 default: ship together) |
| G-R19 | a required sub-area the learner's input cannot measure (any area) | one input-aware predicate in `keyCoverage` / `keyGatedReady`; ships with G-R14, never after it |

**Amendments (applied on the owner's OK on Q1–Q4, not in this commit):**
- **`subAreas.ts`:**
  - add `reharm` (first 1, no `fresh` flag) after `connect`; `keyTableOf` `reharm` → `'H'`;
  - `PianoSubId` gains `reharm`;
  - STEP_SUB moves the 17 steps of §2 and adds `k-rbr`.
- **SPEC-PRACTICE-BY-SUBAREA:**
  - §3.1 / §6.1: Reharm after Connect;
  - §6.2: the counts table gains a Reharm row;
  - §4.3 / keyCoverage: "required", not "takes part" (G-R14).
- **SPEC-PIANO-DEPTH §2:** a Harmony · reharm row ("required from L1; L0 → L8 + beyond; SPEC-REHARM").
- **A §7.1 / §7.2 / §7.3 and §7.7:** remove the moved steps; add the L1 fills; add a pointer to SPEC-REHARM §2.1.
- **D §D3:** `k-reharm-18` moves to Reharm.
- **SPEC-VARIATION-LOAD §18 / matrix.json:** §10.
- **SPEC-VARIATIONS:** `voicing` and `comp-rhythm` built on chord material (G-R15).
- **SPEC-SKILL-MAP §3.1:** Reharm is a sub-area of Harmony & voicings.
- **HARMONY-REHARM §7:** a pointer here.

## 13. Tests and sims

### 13.1 Tests (related files only; run in UTC and in local time)
1. `specsIndex.test.ts`: the v2 row.
2. **`reharmSub.test.ts`:**
   - `SUB_AREA.reharm` first 1, gates, no `fresh`; `keyTableOf('reharm') === 'H'`; `requiredKeys('reharm', L)` is non-empty wherever a rule offers a key;
   - `gatingSubs(L)` contains it for L ≥ 1 and not at L0;
   - the 17 moved steps map to `reharm`, and every step that §2 keeps stays where it was;
   - every moved step matches the move rule's tag in `RBR_RULES.given` or the §2 list;
   - no step is listed twice;
   - KNOWN_EMPTY holds exactly the reharm cells with no content;
   - **`keyCoverage` blocks readiness when a gating sub-area with content at L has no pass** (G-R14), for Harmony and for one other area;
   - mic-only: Reharm is not required;
   - the stored Harmony high-water never falls on the two calibration profiles + 20 seeded profiles (the move run on old passes);
   - a snapshot of Build / Connect / Melody with chords / Reharm sub-levels before and after.
3. **`rbrRules.test.ts`** (one case per rule of §4, 12 keys):
   - a valid answer passes, and a second different valid answer also passes;
   - one violating answer fails with its line;
   - E♯ = F;
   - C–E–G reads as C, not Cmaj7;
   - an open 5th gives the incomplete line;
   - 3/4, 2/4 and 6/8 strong beats;
   - every level L0–L8 has ≥ 1 rule (≥ 2 from L1), and ≥ 2 classical + 2 jazz from L5;
   - append-only ids (fixture);
   - no step id for Harris.
4. **`rbrCycle.test.ts`** (the three-engine cycle with rubato, on the real functions):
   - S1 → S2 opens after 1 clean take;
   - an S2 take with a broken bar writes it to `troubleOf` and serves a spot from `segment`;
   - the spot clean → a phrase run;
   - S3 the same;
   - **S4 never opens before a clean whole untimed run**;
   - S4 uses `ItemState` keyed `k-rbr-N` × key; S1–S3 takes carry `countsForRank: false` and never cover a key; a second key of the same rule starts at S4;
   - S5 axes appear only after the item pass, one at a time, each opened by its own sub-area's level (`exprOpen`), the count capped by `kCap` of the weakest area;
   - **two S5 takes with different valid chords both pass** (no "same chords" check);
   - an axis miss drops that axis (`weakestAxis`), never the rule;
   - rules of L + 1 open when the Reharm gate reaches L (`GATE_STRETCH`), not before;
   - the stored state is only `ItemState` (+ `rbrStage`), `PlanState` (deleted at S3 clean) and combo `ItemState`s (no new store key);
   - an `rbr:` plan never appears in Repertoire, Pieces credit, the learned-piece review or the piece list.
5. **`reharmVariation.test.ts`:**
   - every §10 cell loads through `pairMatrix`;
   - `voicing` on a rule is graded by the new shape check (drop 2 played as close fails with its line);
   - `comp-rhythm` by the `COMP_HITS` onsets;
   - `solo-texture` credits Melody with chords and is never in k_req;
   - key is never an axis.
6. **`reharmMaterial.test.ts`:**
   - no `own` song, `HEADS` melody, or chorale before G-R8;
   - the solvability filter decides each tune's rules;
   - a tonic-only take fails every phrase.
7. Text:
   - no emoji;
   - רמה, never דרגה;
   - chord and note names in their own `<bdi>`, no list inside one;
   - no bare not-yet;
   - no "0/N".

### 13.2 Sims (spec-check §2; real graders once built; targets)
- **Rule masher:** for each slot, play the first chord that keeps the rule. That is the skill, so it passes. The check is that it cannot pass with fewer slots than the rule asks.
- **Tonic-only repeater:** fails every phrase.
- **Random chord within the rule's set:** at `rb-I-V`, a 4-bar phrase ≈ (½)⁴ ≈ 0.06 [I]. Target: p = 0.3 passes ≤ 0.4 through `RECORD_MIN`.
- **Lucky-sloppy:** p = 0.3 / 0.5 / 0.7 per slot through the item pass. Targets: the frozen gates (p 0.3 ≤ ~0.4, p 0.5 ≥ ~0.75).
- **Tune memoriser:** blocked by fresh tunes per take and unseen tunes at S3 from L4. It is never faster than fresh material.
- **Single-shape planer** (red team #11): one 4-note shape under every note. Target: passes `rb-constant` / `rb-plane` only (their intended skill) and fails every role and vocabulary rule.
- **Rubato skipper:** tries S4 with broken bars at S3. Target: S4 never opens.
- **Strong player placed high:** the stretch opens L + 1 rules. Target: not slower than Connect at the same level by more than 25 % in sessions (**guess**).
- **Returner** (2 weeks, 3 months): item decay; a lapsed rule reopens untimed (rubato rule).
- **Mic-only:** never blocked (§11.2).
- **Three-level cycle sim (`rbrCycle.sim.ts`, targets):**
  - **Learner:** Harmony L3; 2 sessions a day ≥ 2 h apart; one Reharm slot (~6 min) a session; clean 80 % after the rubato stage; a broken bar in 1 of 3 rubato runs.
  - **L4 rules** (`rb-1357`, `rb-diatonic`; open at gate 3):
    - S1 in session 1;
    - S2 + one spot-fix in sessions 1–2;
    - S3 + spot-fix in sessions 2–3;
    - S4 from session 3, item pass at the 3rd independent check (≥ session 5);
    - S5 one axis (k_req = 1), e.g. `artic` staccato at Articulation ≥ its opening; its combination is passed by about session 8.
    - Keys of K_H(4): 13. S1–S3 run once per rule; each later key enters at S4 with its own `ItemState`, so ~1–2 sessions per key after the first.
  - **Harmony L4** when Build, Connect and Reharm are all ready at L4 + the round → **L5 rules open** (they were already open at gate 4 by the stretch, so they started in parallel); the cycle restarts there at S1, untimed, with no axes.
  - **L6:** the same, with minor keys (24 keys); k_req = 1.
  - **Outputs:**
    - sessions to each level per sub-area;
    - the share of time in rubato vs tempo vs axes;
    - the trouble bars per run;
    - whether Reharm is the slowest gate.
  - **Targets:**
    - Reharm is never the only blocker for more than 25 % of the sessions to a level (**guess**);
    - no stage is skipped;
    - no rule opens beyond gate + 1.

## 14. Spec-check (the 22 items)

**Red team round 1 (2026-12-14, fresh-context investigator): 14 findings, 4 blockers, all applied in this version:**
- #1: no `fresh` flag;
- #2: `keyTableOf` → `'H'`;
- #3: one reader `readRuleChord`; the shape rules;
- #4: the input-aware gate for every area;
- #5–#6: the stage field and `countsForRank: false`;
- #7: k_req follows LBC M1;
- #8: the new `voicing` shape check and `COMP_HITS` values only;
- #9: the `rbr:` plan filter and spots from rule breaks;
- #10: `rb-diatonic` without a usual chord;
- #11: the named-quality L8 rules and the planer sim;
- #12: per-key entry at S4 and the estimates;
- #13: the predicates;
- #14: the Step 0 numbers and new L1 steps.

The red team confirmed that the 17 moves match subAreas.ts, that the interval arithmetic of the device rules is right, and that Q3 is not a deadlock under `GATE_STRETCH`.

| # | Answer |
|---|---|
| 0 | churn.py 7 → "diminishing returns" on rule rounds. **No pass constant, threshold or sim target changes here.** The one rule change (required sub-area) is the owner's decision. G-R14 is that rule's enforcement, not a new rule. Learner-facing delta (**estimate, guess**): one more gating sub-area per Harmony level. At L4 that is 13 keys of K_H(4) at ~1 Reharm slot a session (S1–S3 once per rule, then S4 per key), ≈ 15–25 sessions of one 6-minute slot, run in parallel with the Build and Connect slots; at L6+ (24 keys) ≈ 25–40. These are owner-decided (D1), not tuned; the §13.2 sim measures them before build. Cost ≈ 4–5 agent-days (G-R1, G-R2, G-R11–G-R18), 6 test files. Safety net: the promotion round and the stored high-water. |
| 1–6 | §7.2, §6.5 |
| 7 | §11.2 |
| 8 | §11.1 |
| 9 | §11.2 (MIDI only; mic shows "not measured", never blocks) |
| 10 | Day 1 (L0): Reharm shows rule `rb-root` at S1, "from Level 1" for the gate; no zero |
| 11 | Returner: item decay; a lapsed rule reopens untimed (rubato) |
| 12 | Strong player: the stretch opens L + 1 rules; placement never blocked; challenge rises on passed rules (tempo, axes) |
| 13 | Teacher view: the Reharm row (level, rule cards, last feedback line), like any sub-area |
| 14 | Every stage is a take record; the rubato `PlanState` and rung records resume after reload (memory `never-lose-progress`) |
| 15 | Gaming: §13.2 sims |
| 16 | Wrongly held back: KNOWN_EMPTY until rules ship (Q2); mic-only exempt; stretch; minor keys only from L6 |
| 17 | Constants: the 80 ms cluster, the ♩ targets and the 25 % sim targets are **guesses** with the calibration plan of §9; every pass constant is existing and frozen |
| 18–19a | Display: Hebrew + English 390 px screenshots (and 320 for the rule card) of the By topic Reharm row, the rule card with the longest rule names, a rubato spot-fix screen, an S4 take, an S5 take with 2 axes, every feedback line, the level bar with the Reharm segment, the longest tune titles. Each exercise fits one screen: a 4-bar phrase on one staff line; a whole tune pages by phrase |
| 20 | No two layers: G-R2 deletes `subBar` / `subSpan`; the moved steps keep one STEP_SUB row; the rubato stage is the piece coach's frame; tempo is `ItemState`; axes are the one engine. No reharm-only store, grader or selector |
| 21 | §12 |
| 22 | Memory rules checked: `only-verified-theory`, `no-claude-composed-music`, `us-copyright-law`, `standards-chords-only`, `rubato-then-tempo`, `piece-spot-fix`, `timing-cue-always`, `enharmonic-same-note`, `no-discouraging-zeros`, `never-bare-not-yet`, `pass-rule-freeze`, `promotion-not-full-bars`, `unified-engines`, `no-two-layers`, `exercise-fits-one-screen`, `compact-questions-feedback`, `course-change-checklist`, `path-step-symbols`, `heart-of-the-app`, `challenge-rises-without-rank`, `improv-constraint-variety` (the mirror), `math-theory-plan` (negative harmony) |

## 15. Owner questions (each with a default)

1. **First required level.** Reharm is required from **Level 1** (the first exam anchor, LCME Grade 1). Level 0 has one practice rule (melody note = root) that counts but does not block. **Default: Level 1.**
   - <bdi>Reharm</bdi> חובה מרמה 1; ברמה 0 יש כלל תרגול אחד שלא חוסם. ברירת מחדל: רמה 1.
2. **Ship the move with the first rules.** Moving the 17 existing reharm steps makes Reharm required at once at Levels 2, 4, 6, 7 and 8, where only those steps exist today. Existing passes on them move with them (no shown area level drops; a Build or Connect sub-level may). **Default: ship the move and the new rules together, not the move alone.**
   - להעביר את 17 התרגילים הקיימים יחד עם הכללים החדשים, ולא לפניהם? ברירת מחדל: כן, יחד.
3. **When new rules open.** "Only when the Harmony level rises", read literally, locks the learner: reaching Level N needs the Level N rules. **Default: the next level's rules open one level ahead (as every sub-area does today), and the cycle restarts at each new level.**
   - הכללים של הרמה הבאה נפתחים רמה אחת מראש (כמו בכל תת־תחום), אחרת אי אפשר לעלות. ברירת מחדל: כן.
4. **Negative harmony.** Put it beyond Level 8 in Reharm as an advanced record, linked from the math-theory track (it is a pitch reflection). **Default: yes, beyond Level 8, never required.**
   - הרמוניה שלילית מעבר לרמה 8, כשיא מתקדם, עם קישור למסלול התאוריה המתמטית? ברירת מחדל: כן.
