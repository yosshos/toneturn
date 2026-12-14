# SPEC-PIANO-DEPTH · Group E — By ear, Sight-reading, Repertoire (v1, 2026-12-14)

Doc status: approved draft — v1, the owner approved all defaults of §11 on 2026-12-14. Seven sub-areas on the 10-point template of SPEC-PIANO-DEPTH: melodic, harmonic, transposition, sing, sight-reading, pieces, memory. It closes the four audit gaps (pieces' in-level ladder and `pieces@8`; memory; `harmonic@3–4`; a source for transposition), adds the full pairwise compatibility table against every other piano sub-area, and lists amendments. Docs only; no pass rule moves; 3 owner questions (2026-12-14).

Docs only. This section changes no app code.

**Legend** (as SPEC-PEDAL):
- [V-web] read this session (2026-12-14) on the page; [V-web snippet] the page's own words seen in a search excerpt only.
- [V-repo] verified in a repo doc or code (named file:line or section).
- [A] owner decision. [I] app choice, no published source. [U] unverified: never a basis.
- **guess** marks a number with a calibration plan.

**Reads with:** SPEC-PIANO-DEPTH (frame), SPEC-PEDAL (model), AUDIT-AXIS-DEPTH-2026-12-14 (gaps), SPEC-LEVELS-BY-COMBINATION (LBC; §4.10, §6, §6A, §13a), SPEC-VARIATIONS v2 (VAR), SPEC-VARIATION-LOAD (VL), SPEC-SIGHT-READING-LADDER (SRL), AUDIT-BY-EAR (ABE), SPEC-REPERTOIRE-READING (REP), SPEC-PIECE, SPEC-COACH-2, CALIBRATION-PIANO-GRADES (CAL), REPERTOIRE-GAPS-2026-12-13 (RG), `src/engine/subAreas.ts`, `subAreaLevels.ts`, `piece/stages.ts`, `piece/repState.ts`, `library/levelStep.ts`, `content/library/pieceLabels.ts`.

---

## תקציר בעברית

- שבעה תת־תחומים: מנגינה מהשמיעה, הרמוניה מהשמיעה, טרנספוזיציה, לשיר ולנגן, קריאה מהדף, יצירות, מהזיכרון. לכל אחד: טבלת רמות 0–8 ומעבר להן עם מקור, סולם צעדים בתוך כל רמה, צירופים, שורות משוב (מה נמדד מול היעד ומה הלאה), יצירות, איפה מתרגלים, פערי תוכן, בדיקות.
- הרמוניה מהשמיעה ברמות 3–4: מעוגנת במבחן Keyboard Harmony של LCME (I–V בכיתות 1–2, I–IV–V עם בס בכיתות 3–5). התוכן של רמה 3 (קו הבס של I/IV/V) ושל רמה 4 (+ii, vi, V7, בס בהיפוכים) נבנה מאותו מחולל.
- לטרנספוזיציה יש עכשיו מקור: מבחני מיומנות פסנתר באוניברסיטאות בארה״ב דורשים להעביר מנגינה עם ליווי לסולם אחר באותו מודוס. אף מבחן דרגות לא דורש.
- יצירות: סולם בתוך רמה (5 שלבי קושי, כבר קיים בספרייה) הופך להצעה מסודרת: קלה → בינונית → קשה, בלי לנעול. בתוך יצירה אחת: 10 השלבים של המאמן. ברמה 8 התא לא ריק: בספרייה 52 יצירות ברמה 8, 29 מהן בדוקות.
- מהזיכרון: ריצה בלי תווים, אחרי 8 שעות, 3 התחלות אקראיות ואז ריצה מלאה. קרדיט ברמות 1–7, חובה ברמה 8.
- קריאה מהדף: מרמה 4 מנגנים את הדינמיקה ואת הארטיקולציה שכתובות בתווים, והן נבדקות (במקלדת MIDI).
- טבלה מלאה: כל תת־תחום כאן מול כל תת־תחום אחר בפסנתר, ✓ / ✗ (למה) / △ מרמה N, ועלות עומס איפה שידועה.
- 3 שאלות לבעלים, עם ברירת מחדל.

---

## 0. Summary

1. **By ear (§2–§5).** ABE's ladders stand (owner-approved 2026-12-12). This section adds: sources per row, an **ordered** in-level ladder (stage × key × mimic span), the board anchors, feedback lines, and the content for the empty cells `melodic@3`, `harmonic@3`, `harmonic@4`.
   - **Harmonic L3–L4** are anchored on LCME's Keyboard Harmony Test (I–V at G1–2, I–IV–V over a root bass at G3–5, inversions at G6; [V-web] LCME Piano Syllabus 2026, PDF pp. 20–47). Their content is parameter rows of `progEar.ts`.
   - **Transposition** gains a source. No graded board asks for it ([V-repo] CAL §3.20; LCME transposes aural tests only for the voice, [V-web] PDF p. 8). **US college piano proficiency exams require it:** "Transpose the melody and chordal accompaniment into a different key … the mode will remain the same" ([V-web] Lewis & Clark; [V-web snippet] Southeastern Louisiana, Washington State, Willamette, Cameron, North Dakota). That is the app's K_T same-mode rule, from an external source.
2. **Sight-reading (§6).** SRL's ladder stands. Added: the **performed marks** layer (LBC R5): which mark kinds are graded from which level, how each is measured, the line per miss. Articulation counts from L3 (SRL Q9), dynamics and accents from L4 (LBC R5), pedal from L6 (SRL §5, SPEC-PEDAL §6.2). This is owner Q1, with a default that moves nothing.
3. **Pieces (§7).**
   - **Ladder of pieces inside a level:** the built 5-step bands (`levelStep.ts`) become the shelf's offer order: step 1 → 3 → 5. The order is never a lock.
   - **Steps inside one piece:** `stages.ts`'s 10 stages, with what opens each one.
   - **`pieces@8` is not empty.** The library holds 52 Level 8 pieces (29 checked against a board or Henle). The KNOWN_EMPTY entry reads only the `k-classic` drill excerpts. Amendment: drop it (owner Q3).
4. **Memory (§8).** A level table (credit L1–L7, required at L8 [A 2026-12-11]), a 6-step ladder (cue starts → cold full run → kept → performed by heart), measures and lines, all on the built stage 8 (`stages.ts:482–560`). The L8 gate uses the standard engine rule, 3 records (owner Q2).
5. **Pairwise table (§9).** 7 rows × 25 columns: every Group E sub-area against every other piano sub-area. Each cell is ✓ / ✗ (why) / △ from L*n*, with the load cost where VL gives one, plus a 7 × 7 table inside the group.
6. **Tests and sims (§10).** 14 files.

**Resolution gate.** No pass rule moves:
- unchanged: `itemPass`, RECORD_MIN, RECORD_SHARE, `FRESH_PASS` (stats), the learned-run rule (one clean run at target, [A] 2026-12-13), REP §2.5.1's clean thresholds, the hearings and look rules, the sung Ear rule;
- every new number is a content parameter, a shelf order or a logged shadow value.
- **One gate change is proposed: `pieces@8`** (owner Q3). It restores REP §2.6's approved rule, so it does not tighten a frozen one. The owner is not at Level 8, so its learner delta today is 0.

**Cost:** ≈ 30–45 agent-hours (§10.3). Most of it is content rows for generators that already exist.

---

## 1. The shared frame (Group E)

Every Group E sub-area is **material-owned**: its own demand is the content (LBC §2.1). Concurrency is either **inside** the material (a passage's marks, a call's rhythm, a piece's written texture) or is a **variant** of learned material (LBC §6). So the three layers of SPEC-PEDAL §5.1 take this form here:

| Layer | Fresh sub-areas (melodic, harmonic, transpose, sing, reading) | Pieces | Memory |
|---|---|---|---|
| 1. Content step | the level's row, its **stages a → b → c** (ABE §4.2, SRL §4) | the **piece** at its in-level step 1–5 (§7.3) | the **memory step** M1–M6 (§8.3) |
| 2. Per item | stage × key: untimed (a) → on the click (b) → target (c); the key order of the level's key set | the piece's 10 stages: probe → hands → rubato → ladder → joins → music → run | cue starts → full run → cold |
| 3. Combination | **none on the plain item** (LBC §4.10 (b) n/a); marks inside the passage (reading, R5) | the score's marks (REP §2.8, judged from L4); **variants** on a learned piece credit Touch or Time (LBC §6) | none: a memory run is the piece as written |

**What opens the next step** (all existing rules, restated):
- stage b in key K: stage a passed in any key of K's mode; stage c: b passed in K, or c passed in any key of K's mode (SRL §4, ABE §4.2);
- inside a level, the selector serves keys of the level's set in the stalest-first order; new keys of the level only after one older key of the same mode has passed stage c [I] (mirrors SRL §3.4 retention groups);
- the **mimic span** (ABE §4.3) grows inside a stage and never passes anything.

**k (concurrent axes) for Group E** (LBC §2.2, §4.10):

| Sub-area | k_req | What stands for concurrency |
|---|---|---|
| melodic, harmonic, transpose, sing | **n/a (0 at every level)** | the call's own complexity (length, texture, rhythm, hearings) |
| reading | **k_SR mark kinds in the passage**: L0 1 · L1–3 2 · L4–6 3 · L7–8 4 (LBC §4.10) | graded on MIDI from L4 (§6.5) |
| pieces | **n/a for the piece pass**: the score's marks are judged as written (REP §2.8) | variants: k per LBC §6 / VL |
| memory | n/a | the run as written |

**Fast and slow** (LBC §2.3 (c)): by ear uses the stage-c target tempos of ABE §4.4 (with the slowed-hearing −1 rule, AM §3.4); reading uses SRL §5 ♩72 → 104; pieces use the piece's own target (`libraryTarget.ts` when unmarked). **No slow floor anywhere in Group E**: the slow record is Time-only ([A] LBC Q2). V-slow on a learned piece credits Time · pulse, never Repertoire.

---

## 2. By ear · melodic (`melodic`)

### 2.1 Range
- First required: **L0** (subAreas.ts:89). Fresh, key-based for promotion (K_E(L) = K_H(L), SRL §9.2 Q10).
- Last level: L8, the lowest of 3 parts, or 8 bars over a form.
- Beyond L8: chorus play-back, transcription from own or PD recordings, trading fours (ABE §4.4 8+). Badges and records only (LBC §13a).

### 2.2 Level table

Rows are ABE §4.4 (unchanged), with the source per row. H = hearings (stage c uses max(1, H − 1)). Tempo = start → stage-c target, ♩.

| L | Own grade (new) | k | Fast (c) | Slow | Source |
|---|---|---|---|---|---|
| 0 | 1 → 3 → 4 notes, degrees 1–3 then 1–5, by step, after an I–IV–V–I bar; H 3 | 0 | ♩72 | — | RCM Prep A–B: 4 notes, first 3 degrees [V-repo CAL §3.19, RCM 2022 p. 9]; ABRSM Initial echoes [V-repo CAL §3.19]; LCME G1 sings one of 2 notes, then the missing tonic of a 4-bar tune [V-web LCME 2026, PDF pp. 20–21] |
| 1 | 4–5 notes / 2 bars, major pentascale; steps and 3rds; + dotted half; H 3 | 0 | ♩80 | — | RCM L1–2: 5 notes [V-repo CAL §3.19]; ABRSM G1 2-bar echo [V-repo ABE §2] |
| 2 | 5–6 notes, + minor pentascale, triad skips; 8th pairs, 3/4; H 2 | 0 | ♩84 | — | RCM L3: 5 notes [V-repo]; ABRSM G2 echoes [U detail, ABE §2] |
| 3 | 6–8 notes / 2 bars, full octave; leaps inside I/IV/V; LH register option; dotted quarter, 6/8; H 2 | 0 | ♩88 | — | RCM L4: 6–8 notes [V-repo CAL §3.19]. **Fills `melodic@3`** (§2.8) |
| 4 | 8 notes / 2–4 bars, harmonic minor, anacrusis; jazz: 1 bar of chord tones over maj7/dom7 (`k-phrase-1`); syncopation, swing (jazz) | 0 | ♩96 | — | ABRSM G4 "play back a melody from memory" [V-repo CAL §3.19]; RCM L5 ≤ 8 notes [V-repo] |
| 5 | 9–10 notes / 4 bars; chromatic passing and approach notes (`k-phrase-2`); 16th pairs, triplets | 0 | ♩100 | — | RCM L6 9 notes; ABRSM G5 melody playback [V-repo CAL §3.19] |
| 6 | upper of 2 parts (melody over a bass), or a 2-bar bebop line (enclosures `k-phrase-3`, bebop passing `k-phrase-4`) | 0 | ♩112 | — | ABRSM G6 upper of 2 parts [V-repo ABE §2]; RCM L7 10 notes [V-repo]; jazz devices are App |
| 7 | lower of 2 parts (walking bass); a 4-bar phrase (`k-phrase-7`); altered tensions on V (`k-phrase-6`) | 0 | ♩126 | — | ABRSM G7 lower part [V-repo]; RCM L8 11 notes with upbeat [V-repo] |
| 8 | 8 bars over a blues / rhythm-changes A (`k-phrase-8`), chunked 2 + 2 + 4; lowest of 3 parts; a modulating line | 0 | ♩144 | — | ABRSM G8 lowest of 3 parts, modulation [V-repo ABE §2]; jazz length App |
| 8+ | chorus play-back in chunks; transcription; trading fours with inner hearing | — | ♩120 → 200 | — | diploma / App; badges only |

The tempos are **guesses** (ABE §4.4), calibrated on the two accounts.

### 2.3 Ladder inside each level (ordered)

Every level runs the same five rungs; the row (§2.2) gives the material:

| Rung | What changes | Opens the next |
|---|---|---|
| E1 **a, short** | the stage's minimum length, H hearings, free answer (own pulse) | 1 clean measuring take in any key of the mode |
| E2 **mimic a** | the call grows one unit per clean answer (note L0–3, ½ bar L4–6, bar L7+), shrinks after a miss | nothing (span only); it runs as warm-up whenever E2's span < the item length [I] |
| E3 **b, in time** | count-in, answer on the click in the next bars | the frozen pass of (L·b × K) |
| E4 **c, at tempo, fewer hearings** | target tempo, max(1, H − 1) hearings | the frozen pass of (L·c × K); the level is ready when L·c has passed in every key of K_E(L) |
| E5 **register / texture option** | L3: left-hand register; L6–8: the part asked (upper → lower → lowest of 3) | — (the option is content of E1–E4 at that level, drawn ≥ 1 in 3 calls, SRL §3.2 rule (a)) |

**Order of the keys** inside K_E(L): the keys new at L only after one older key of the same mode has passed E4 [I]; within that, stalest first (one selector, VAR §4).

### 2.4 Combination
- **No variation axis on a by-ear take** (LBC §4.10 (b) n/a: "An added expression axis would grade Touch inside By ear"). The call's own rhythm and feel are content (subdivision, swing at L4 jazz).
- **Sing first** (§5) is a mode of the same item, not an axis: a clean pair writes a clean `melodic` take (ABE §7.5).
- **Improvisation constraints:** none. A played-back line is never an invented line; evidence never crosses to Improvisation · lines (ABE §4.8 "Never sent").
- **Load:** the slowed hearing (½-speed call) costs one level (AM §3.4). That is the only load term, so VL's budget does not apply.
- Full pairwise table: §9.

### 2.5 Measurement and feedback
- **Measures (built):** `comparePhrase` (alignment; a missed or extra note costs only itself); register octave-free L0–L3 and a fixed ±1 octave from L4; rhythm on the player's own pulse (stage a) and against the click (b, c); `hearings` per take (ABE §4.5).
- **Clean:** the grader's existing clean. No new threshold.
- **Lines** (one per miss, ≤ 2, the worst first; en / he). "Note 5" is a position in the call; numbers in `<bdi>`.

| Miss | en | he |
|---|---|---|
| wrong note | "Note 5: played F, the call had F♯ (aim: all 8 notes). Listen once more, then answer." | "צליל 5: ניגנתם פה, בקריאה היה פה דיאז (יעד: כל 8 הצלילים). הקשיבו שוב ואז ענו." |
| missing tail | "6 of 8 notes, then stopped (aim: the whole call). Next call is one note shorter." | "6 מתוך 8 צלילים ואז עצירה (יעד: כל הקריאה). הקריאה הבאה קצרה בצליל." |
| late start (b, c) | "Answer began 1 beat late (aim: on the first beat after the call). Count in with the click." | "התשובה התחילה פעמה אחת באיחור (יעד: בפעמה הראשונה אחרי הקריאה). ספרו עם הקליק." |
| rhythm | "Bar 2: dotted rhythm played even (aim: long–short). Next: hear it at half speed." | "תיבה 2: ריתמוס מנוקד נוגן שווה (יעד: ארוך–קצר). הבא: שמיעה בחצי מהירות." |
| octave inside the line (L4+) | "Note 4 jumped an octave (aim: the whole answer in one octave)." | "צליל 4 קפץ אוקטבה (יעד: כל התשובה באותה אוקטבה)." |
| too many hearings | "This one used 3 hearings (2 for a scored take): counts as practice." | "השתמשתם ב־3 שמיעות (2 לטייק נמדד): נספר כתרגול." |
| met | "Played back clean in E♭ · 8 notes · ♩96. Counts for By ear · Melody." | "חזרה נקייה ב־מי במול · 8 צלילים · ♩96. נספר עבור By ear · Melody." |

- No zero lines: a take with no right note names the first note and offers a shorter call (memory `no-discouraging-zeros`).
- The span line: "Your span: 11 notes" / "הטווח שלכם: 11 צלילים" (shown, never a pass).

### 2.6 Pieces
- **No piece credit.** Piece melodies are learned material, not fresh. "Melody by ear" on a piece (`repMelody.ts`) stays practice (ABE §4.6).
- **Piece variants:** none (a variant is a performance of written music).
- **Piece coach:** none.
- **PD songbook** melodies are an alternative *fresh* pool for L1–L4 calls, first contact only (ABE §4.5).

### 2.7 Where it is served
| Place | What |
|---|---|
| By key | Block R: the current stage in the session key (ABE §4.6); the mimic engine (ABE §7b) |
| By topic | By ear · Melody rows, one per level, stages as steps; keys rotate by the cycle of 4ths |
| Daily workout | `dose.ear`, alternating with harmonic from L3 |
| Path | the by-ear stages of each unit (course-change checklist) |
| Level test | one fresh stage-c call a level, one take, breadth-first |
| Rounds | the piano by-ear round: one fresh item per gated by-ear sub-area |
| Ear course | Piano → Ear evidence per ABE §4.8 (fresh measuring takes only) |
| Never | piece variants, games' Path ticks |

### 2.8 Content gaps
- **`melodic@3` (KNOWN_EMPTY).** The L3 row is parameters of the one line generator (ABE §4.5): degree set = octave; leap limit = a 6th inside I / IV / V; meters 3/4 and 6/8; cells + dotted quarter; LH register flag. **No composed melody.** The PD songbook adds an alternative pool where a tune's range and rhythm fit the row. Harness: ≥ 50 distinct content hashes per (stage × key) cell (ABE §4.5).
- L8 recordings: PD only (pre-1926 sound recordings under the MMA, compositions pre-1931; memory `us-copyright-law`), practice only.

### 2.9 Sources
ABRSM 2025–26 aural (via CAL §3.19 and ABE §2, teacher guides; G2–G3 detail [U]); RCM 2022 playback, Prep–L10 [V-repo CAL §3.19]; LCME Piano Syllabus 2026, aural tests G1–G8 [V-web, PDF pp. 20–47]; Open Studio *5-Minute Ear Training* [V-repo ABE §2]; Karpinski, *Aural Skills Acquisition* (chunking, hearings) [V-repo ABE §2].

### 2.10 Tests and sims
- **E1** `tests/earMelodicLadder.test.ts`: the §2.2 rows as data; L3 row generated; hash freshness ≥ 50 a cell; the key order of §2.3.
- **E2** `tests/earLines.test.ts`: each §2.5 line from a synthetic answer; no zero line; ≤ 2 lines.

---

## 3. By ear · harmonic (`harmonic`)

### 3.1 Range
- Credit only L0–L2; **first required L3** ([A] 2026-12-12, subAreas.ts:90). Key-based, K_E(L).
- Last level: L8 (blues, rhythm changes, AABA bridge, subs).
- Beyond: a 32-bar AABA, Coltrane changes, a progression from a recording.

### 3.2 Level table

"Any voicing that has the required notes passes" (ABE §4.4). Bass in the LH, the chord in the RH.

| L | Own grade (new) | k | Fast (c) | Slow | Source |
|---|---|---|---|---|---|
| 0–2 | practice: the bass of I–V–I, then the I–IV–V–I roots | 0 | ♩72 | — | LCME G1–G2 Keyboard Harmony: I and V under a 4-bar melody, root bass in the LH, RH triads, keys C, G (G1) and + D (G2) [V-web LCME 2026, PDF pp. 20, 24]; the chords are named there (production, not hearing) |
| **3** | **the bass line of 4 triads I / IV / V (roots), then I–IV–V–I as triads over the root, any voicing**; 4 chords, one a bar; H 2 | 0 | ♩80 | — | LCME G3: 8-bar accompaniment with I, IV, V, root bass, keys C D G A F [V-web PDF p. 28]; RCM aural I–IV–I / I–V–I at RCM L5 [V-repo ABE §2]; hearing them is App, one level ahead of RCM [I]. **Fills `harmonic@3`** |
| **4** | + ii and vi; **the bass with inversions** (stepwise bass, `k-ear-5` op 1); V7; 4 chords; H 2 | 0 | ♩88 | — | LCME G4: melody + LH chords over a bass, I IV V [V-web PDF p. 31]; ii appears only at LCME G8 [V-web PDF pp. 46–47], inversions at G6 [V-web PDF p. 38]: L4 is ahead of LCME, as ABE approved [A]. Berklee Harmonic ET orders "bass lines → 7ths → inversions" [V-repo ABE §2]. **Fills `harmonic@4`** |
| 5 | diatonic 7ths; ii–V–I as shells (jazz); classical: I–IV–I6/4–V7–I, plagal, deceptive; 4 bars | 0 | ♩96 | — | RCM L7 I–IV–V [V-repo]; ABRSM G6–7 cadences [V-repo CAL §3.19]; shells App |
| 6 | rootless ii–V–I A / B (♭9 on V); secondary dominants V/V, V/vi; the walking bass of a ii–V–I | 0 | ♩108 | — | Berklee Harmonic ET "secondary dominants, ii–V" [V-repo ABE §2]; LCME G6 inversions, minor keys a, d, e [V-web PDF p. 38] |
| 7 | 8 bars with secondaries and inversions (`k-ear-12`); a modulation through a pivot; harmonise a melody with I / IV / V / ii / vi (`k-ear-7`) | 0 | ♩120 | — | ABRSM G7 modulation [V-repo]; LCME G7 i–iv–V, keys to 3♯/3♭, inversions [V-web PDF p. 42] |
| 8 | 12-bar jazz blues (`k-ear-15`), rhythm-changes A, AABA bridge (`k-ear-16`), tritone subs and backdoor (`k-ear-13`), altered (`k-ear-14`); classical twin: aug. 6th + modulation | 0 | ♩144 | — | ABRSM G8 3 chords incl. inversions [V-repo]; LCME G8 I–ii–IV–V / i–iv–V–VI [V-web PDF pp. 46–47]; jazz App (Coker, Berklee) |
| 8+ | 32-bar AABA; Coltrane changes; from a recording | — | ♩120 → 180 | — | App |

### 3.3 Ladder inside each level
The rungs E1–E4 of §2.3, plus one harmonic-only order **inside** each row:

| Sub-step | What changes | Example (L3) | Example (L4) |
|---|---|---|---|
| H.i **bass alone** | play only the bass line (roots, or the stepwise bass at L4) | I–IV–V–I roots | I–V6–vi–IV bass |
| H.ii **chords over the bass** | add the RH chord, any voicing with the required notes | I–IV–V–I triads | + ii, vi, V7 |
| H.iii **new harmonic rhythm** | 2 chords a bar in the last bar (cadence) | I–IV / V–I | ii–V / I |

H.i → H.ii → H.iii are the content draw order inside each stage: the next sub-step's calls enter after one clean measuring take on the current one in that stage [I]. Stage c of the level draws all three (SRL §3.2 rule (a): every new feature in ≥ 1 of 3 passages).

### 3.4 Combination
- No variation axis (LBC §4.10).
- **Built-in hands:** bass in the LH and chord in the RH from L3. This is content, credited to `harmonic` only.
- **Load:** the slowed hearing costs −1 level (AM §3.4). No VL term.

### 3.5 Measurement and feedback
- **Measure (built):** `harmonyGrade` per chord: root, colour, bass; any voicing of the required notes (ABE §4.5). Against the click in b and c.
- **Lines:**

| Miss | en | he |
|---|---|---|
| bass | "Chord 3: bass on C, the call had F (IV). Aim: the bass of all 4 chords. Next: bass alone." | "אקורד 3: בס על דו, בקריאה היה פה (IV). יעד: הבס של כל 4 האקורדים. הבא: בס בלבד." |
| colour | "Chord 2: played major, the call was minor (ii). Listen for the darker chord." | "אקורד 2: ניגנתם מז׳ור, בקריאה היה מינור (ii). הקשיבו לאקורד הכהה." |
| inversion (L4+) | "Chord 2: root in the bass, the call had the 3rd (V6): the bass stepped down." | "אקורד 2: יסוד בבס, בקריאה הייתה הטרצה (V6): הבס ירד בצעד." |
| late change | "Chord 4 came half a bar late (aim: on the bar line)." | "אקורד 4 הגיע חצי תיבה באיחור (יעד: על קו התיבה)." |
| met | "Progression clean in A · 4 chords · ♩80. Counts for By ear · Harmony." | "המהלך נקי ב־לה · 4 אקורדים · ♩80. נספר עבור By ear · Harmony." |

### 3.6 Pieces
- No credit. Chorale harmonic rhythm is a natural source, but a learned chorale is not fresh.
- PD chorale *excerpts the learner has never met* (`channelSeen` false) may serve as an L5–L7 call pool. They are first contact only, as SRL §3.2's library windows are [I].

### 3.7 Where it is served
As §2.7. The workout alternates with melodic from L3. Credit-only steps at L0–L2 are open in By topic.

### 3.8 Content gaps
- **`harmonic@3`, `harmonic@4`:** new rows of `progEar.ts` + `EAR_PROGS` behind the one vocabulary table (ABE §4.5):
  - L3 = {I, IV, V} triads, root bass, 1 chord a bar, 4 chords, keys K_E(3);
  - L4 = + {ii, vi, V7, first-inversion bass}, the stepwise bass `k-ear-5` op 1 moved here (CAL move);
  - the sub-steps of §3.3 as flags.
- Chord progressions are not copyrightable ([A] memory `us-copyright-law`, 2026-11-27).
- Harness: ≥ 50 hashes per cell. With 3 chords at L3, 4-chord sequences give 3⁴ = 81 before keys, so the cell holds 50 only with the cadence and harmonic-rhythm flags; the sweep proves it.

### 3.9 Sources
LCME Piano Syllabus 2026, Keyboard Harmony Test G1–G8, PDF pp. 20–47 [V-web]; RCM 2022 aural progressions [V-repo ABE §2]; ABRSM aural G6–G8 [V-repo CAL §3.19]; Berklee Harmonic Ear Training (12 lessons) [V-repo ABE §2]; Coker, *Hearin' the Changes* [V-repo ABE §2].

### 3.10 Tests
- **E3** `tests/earHarmonicL34.test.ts`: L3 / L4 rows generate; sub-step order; ≥ 50 hashes a cell; KNOWN_EMPTY `harmonic@3/4` dropped once the rows land (`calibCells.test.ts`).

---

## 4. By ear · transposition (`transpose`)

### 4.1 Range
- First required: **L1** ([A] 2026-12-12), the first level with two keys of one mode in K_T. L0 practice only.
- Last: L8 (4 bars, the target named at the count-in). Beyond: a line through all 12 keys; a chorus of changes in a new key.

### 4.2 The source (closes the audit gap)
- **Boards:** no graded board requires transposition at any grade: ABRSM, Trinity, RCM full-text search [V-repo CAL §3.20]. LCME transposes its aural tests only to suit the voice [V-web LCME 2026, PDF p. 8].
- **College piano proficiency (US):**
  - Lewis & Clark College: "Transpose the melody and chordal accompaniment into a different key"; "Any key is possible … though the mode will remain the same as the original melody" [V-web].
  - Southeastern Louisiana University: "Transpose a given melody into a given key", with harmonisation in I, IV, V + one other chord [V-web snippet].
  - Washington State University: "a simple piano piece to transpose to 4 different keys" [V-web snippet].
  - Also Willamette, Cameron and North Dakota (transpose and harmonise a given melody) [V-web snippet].
- **Jazz tradition:** "imitate, assimilate, innovate", played in 12 keys (Clark Terry as reported; primary quote [U], ABE §2); Open Studio's "Ear Training with Transposition" unit exists, content [U].

**What the app takes from it:**
- **same mode** (Lewis & Clark): the K_T same-mode rule (ABE §4.4);
- **melody, then melody with chords** (all six schools): melody rows, then progression rows;
- **a named target key**: the stage rule (the target named, B's cadence in stage a only).
- **The level placement is [I].** The colleges test at entry to a degree (roughly ABRSM G5–G6 keyboard [I]). The app starts at L1 with 3-note calls ([A] 2026-12-12), so the early rows are easier than any external test.

### 4.3 Level table
Rows = ABE §4.4 transposition table (unchanged). Material = the melodic row of the level below, at ⅔ of its length.

| L | K_T (source and target, same mode) | Own grade | k | Fast (c) | Source |
|---|---|---|---|---|---|
| 1 | C G F · d a | 3 notes by step; the bass of I–V–I | 0 | ♩72 | [A] L1; material ABE melodic L0 |
| 2 | + D A · e g | 3–4 notes, major pentascale; I–IV–V–I bass | 0 | ♩76 | [I] |
| 3 | + B♭ E♭ · b c | 4–5 notes, minor pentascale; I–IV–V–I triads over the bass | 0 | ♩80 | LCME G3 chord set, here moved by key [I] |
| 4 | + B F♯ A♭ · f♯ f | 5–6 notes, 2 bars (`k-ear-8`); + ii, vi, V7 | 0 | ♩84 | college proficiency: "transpose the melody and chordal accompaniment" [V-web] |
| 5 | all 12 | 6–7 notes, harmonic minor; jazz 1-bar chord-tone line; inversions, I–vi–ii–V | 0 | ♩88 | college proficiency: any key, same mode [V-web]; WSU: 4 keys [V-web snippet] |
| 6 | all 12 | 2 bars with approach notes; ii–V–I shells | 0 | ♩96 | [I] |
| 7 | all 12 | a 2-bar bebop line; **2 targets in a row**; rootless ii–V–I, V/V | 0 | ♩108 | Terry "12 keys" [V-repo, report] |
| 8 | all 12 | 4 bars, target named at the count-in; 8 bars with secondaries or a blues in roots + shells | 0 | ♩120 | [I] |
| 8+ | all 12 | a line round the cycle without stopping | — | ♩100 → 160 | App |

### 4.4 Ladder inside each level
E1–E4 of §2.3, with two transposition-specific orders:
- **T.i melody before T.ii progression** in every level (the colleges' order).
- **The key distance:** from the source to the target, nearest on the circle of 5ths first (1 step), then 2, then any key of K_T. That is the ABE §4.6 source rule run in the other direction for By topic [I]. In By key, the session key is the target and the source is drawn by ABE §4.6.

### 4.5 Combination
No variation axis. Built-in: key-signature reading in the target key (Technique · scales knowledge, not credited); two hands from the L3 progression rows.

### 4.6 Measurement and feedback
- **Measure (built):** graded against the call moved to B with the material's comparer; a take outside the key rule is practice (ABE §4.4).
- **Lines:**

| Miss | en | he |
|---|---|---|
| stayed in the source key | "Notes 3–5 were in G, not D (aim: the whole call in D). Next: hear D's cadence first." | "צלילים 3–5 היו ב־סול, לא ב־רה (יעד: כל הקריאה ב־רה). הבא: שמעו קודם את הקדנצה של רה." |
| wrong mode | "Played in D minor; the call was major (aim: same mode, new key)." | "ניגנתם ברה מינור; הקריאה הייתה מז׳ור (יעד: אותו מודוס, סולם חדש)." |
| one degree off | "Note 4 was a step low (F♯ for G): the 4th of D is G." | "צליל 4 היה צעד נמוך (פה דיאז במקום סול): הדרגה הרביעית של רה היא סול." |
| met | "Moved from G to D clean · 6 notes · ♩84. Counts for By ear · Transposition." | "הועבר מ־סול ל־רה נקי · 6 צלילים · ♩84. נספר עבור By ear · Transposition." |

Here "degree" (דרגה) is the scale degree, as the Hebrew rule allows.

### 4.7 Pieces
- A **learned piece played in a second key** earns REP §2.8's "transposed" mark: breadth only, never a tier, never `transpose` evidence (not fresh).
- Owner-optional: it may be offered on the learned piece's page as a quiet link, never a variant (LBC §6.5 lists Touch and Time only) [I].

### 4.8 Where it is served
- **By key:** only the fresh slot's transposition kind (one owner, ABE §4.6).
- **By topic:** By ear · Transposition rows.
- **Workout:** never (the fresh slot covers it) [I, unchanged].
- **Level test / round:** one fresh stage-c item.
- **Ear:** `transpose/pitch` concept (ABE §4.8).

### 4.9 Content gaps
None. `transpose@1–8` exist (k-ear-8, -17…23; subAreaLevels.ts header).

### 4.10 Tests
**E4** `tests/earTransposeOrder.test.ts`: melody before progression; key-distance order; the same-mode rule refuses a cross-mode pair; the source rule of ABE §4.6.

---

## 5. By ear · sing (`sing`)

### 5.1 Range
Credit only at every level, never a gate (`gates: false`, subAreas.ts:93; ABE §7.3). L0 → L8 + 8+ (ABE §7.4).

### 5.2 Level table
ABE §7.4 unchanged: length and span per level; tempo equal to melodic up to L5 and lower from L6 (**guess**, ♩108 / 116 / 126 at L6–8); the Ear sung rule (±65¢ by name, any octave, ≥ ½ in time); k n/a.
- **Sources:** pitch matching first (Wyatt / Schroeder, publisher listing [V-repo]); guide tones (Berklee Harmonic ET [V-repo]); sing then play (Open Studio PMC [V-repo ABE §7.1]); hearing in the key (Arnold FAQ [V-repo snippet]).
- **Board:** LCME G1 asks for a sung note and the sung missing tonic [V-web PDF pp. 20–21]; ABRSM sung echoes at G1–G3 [V-repo CAL §3.19].

### 5.3 Ladder inside each level
Stages a → b → c → **Inside** (silence, then play; ABE §7.4), with mimic pairs (span only). Inside each stage the **variant order** (ABE §7.4 column): **line → chord tones → bass → guide tones**, each entering after one clean pair on the previous one, from the level where the table opens it [I].

### 5.4 Combination
- The played half is a normal `melodic` / `harmonic` / `transpose` take (ABE §7.5).
- No axis. Mic and MIDI together (mic for the voice, MIDI for the keys).

### 5.5 Measurement and feedback
The pair verdict and its lines are ABE §7.5 (built rules): "You sang it right; the fingers missed note 5 (played E♭, sang E)". Added here: the **coaching counters as lines**, at most one a session:
- "Fingers ahead of the ear 3 times: next one, hear it, wait, then play." / "האצבעות הקדימו את האוזן 3 פעמים: בפעם הבאה שמעו, חכו, ואז נגנו."

### 5.6–5.8 Pieces, serving, gaps
- **Pieces:** none (piece melodies are learned).
- **Served:** By topic, Block R, the mimic pairs (ABE §7.3).
- **Gaps:** none (credit only).

### 5.9 Tests
Covered by ABE §7.7's own tests. **E5** `tests/singVariantOrder.test.ts` pins §5.3's order.

---

## 6. Sight-reading (`reading`)

### 6.1 Range
- First required: **L0**. Key-based with fresh passages (SRL §3); K_R(L) of SRL §3.4.
- Last: L8, about one page, 12/8, 3-part chords a hand, spread chords, simple ornaments, accel.
- Beyond: changing metres, modulation, lead sheet with hits, quick study (`k-read-13…15`, SRL §5 8+).

### 6.2 Level table
Rows = SRL §5 (unchanged). Added: **k_SR** (LBC §4.10), the **graded marks** (§6.5) and the fast target.

| L | Own grade (new, SRL §5) | k_SR (mark kinds a passage carries) | Marks **graded** on MIDI (fail the take) | Fast (c) | Source |
|---|---|---|---|---|---|
| 0 | 4·6 bars, 4/4 2/4, C / Dm, HS 5-finger; legato slurs, staccato, f p | 1 | none (all shown, soft) | ♩72 | A0-S [V-repo SRL §2.1, ABRSM p. 16] |
| 1 | + 3/4; G F Am; any 5-finger; accents, mf mp, hairpins | 2 | none (soft) | ♩76 | A1-S |
| 2 | HT; ties, dotted; D Em Gm; pp | 2 | none (soft) | ♩80 | A2-S |
| 3 | 3/8; 16ths; 2-note chords; shifts; A B♭ E♭ Bm | 2 | **articulation**: staccato, legato slurs (SRL Q9) | ♩84 | A3-S; SRL Q9 |
| **4** | 6/8; anacrusis; fermata, tenuto; chromatic notes | **3** | + **dynamics** (f / p order, mf / mp soft), **hairpins**, **accents** (LBC R5) | ♩88 | A4-S; T4-S staccato and accents [V-repo LBC §1]; LBC R5 |
| 5 | syncopation; 4-part chords; ff; rit. at the end; lead-sheet kind (jazz / pop focus) | 3 | as L4 + ff, rit. (pulse against the tempo map) | ♩92 | A5-S; T5-S simple pedalling (here L6, SPEC-PEDAL §6.2) |
| 6 | 9/8 5/8 5/4; triplets; clef changes; **pedal marked**; C♯m Fm | 3 | + **pedal** (legato, `tolBeat` ±½ beat), on a pedal device | ♩96 | A6-S right pedal; T6-S [V-repo] |
| 7 | 7/8 7/4; 8va; tempo changes; una corda | **4** | + **tempo change**; una corda soft (graded only where CC67 seen, SPEC-PEDAL §3.6) | ♩100 | A7-S |
| 8 | ~1 page; 12/8; 3-part chords; spread chords; ornaments; accel. | 4 | as L7 + accel. | ♩104 | A8-S |
| 8+ | changing metres; RH / LH different dynamics; modulation | 4+ | + **balance** (different dynamics per hand; Trinity G8) | ♩108+ | T8-S extras [V-repo SRL §2.2, Q6] |

Never graded: tenuto (VAR §2.9), fingering, tone (SRL §7). The tempos are [J] guesses (SRL §2.4). No slow floor.

### 6.3 Ladder inside each level

| Rung | What changes | Opens the next |
|---|---|---|
| R1 **a. read it through** | short length; untimed; 60–120 s look | stage a passed in any key of the mode |
| R2 **b. on the click** | short length; 30 s look; ladder 60 → 75 % of target | the frozen pass of (L·b × K) |
| R3 **c. at tempo** | exam length; 15 s + 1 s a bar look; ladder 75 % → target | the frozen pass; ready = L·c in every key of K_R(L) |
| R4 **marks (from L3 / L4)** | the level's new graded mark kinds are drawn into ≥ 1 of 3 passages, from stage a | — (content of R1–R3; the measuring passage carries ≥ 1 feature new at L, SRL §3.2 (b)) |
| R5 **stretch** | stage c above target = the next level's target | records only |

**Feature order inside a level** [I]: the level's new features enter one at a time. In an item's first 3 passages each carries exactly one new feature, in the SRL §5 column order (metre → rhythm → marks → pedal / clef / tempo → texture). After that, any mix. This mirrors SPEC-PEDAL §5.3's "lowest D first".

**Key order inside K_R(L):** majors and minors of the previous level first (retention-group pass: one session each), then the keys new at L (SRL §3.4).

### 6.4 Combination
- **Inside the passage:** k_SR mark kinds (§6.2) are the concurrency (LBC R5). No variation axis is laid on a reading passage: the marks are written (VAR §7 rule 2, "a score mark wins").
- **Load:** none modelled. The reading target is unchanged by k_SR (SRL §2.4; LBC §4.10 "reading targets unchanged"). A shadow log records clean-take tempo by mark count (§6.10 E8), so a later owner decision has data.
- **Pedal × articulation** inside one passage: the generator never puts staccato under a pedal span (VAR §3.3, SPEC-PEDAL §6.3) [I rule for the generator].

### 6.5 Measurement and feedback

**Clean** = REP §3.4 (D12): 0 stops > 1 beat, ≤ 1 restart, pulse in tolerance, notes ≥ 85 %, **and from L3 / L4 the graded marks of §6.2** (LBC R5; R7's conjunctive rule).

| Mark | Measure (built) | Met when | Below its level |
|---|---|---|---|
| staccato | r = (off − on) ÷ gap (`articulationOf`) | r ≤ 0.6 on ≥ 80 % of the dotted notes (LBC §6A.1) | shown |
| legato slur | off ≥ next on − 10 ms | ≥ 80 % of the slurred pairs | shown |
| f / p (and pp / ff) | velocity percentile through `velMap` (`zonesOf`) | the **order** of zones is right (louder where louder); mf vs mp soft (SRL §7) | shown |
| hairpin | `shapeOf` over the marked notes | slope in the marked direction, R² ≥ 0.6 when ≥ 6 notes; fewer notes → soft | shown |
| accent | `accentsOf` contrast | ≥ max(8, 0.1 × span) on ≥ 3 accented notes; fewer → soft | shown |
| pedal | `analyzePedal` legato, `tolBeat` | ≥ 80 % of the marked changes | — (drawn from L6) |
| rit. / accel. / tempo change | onsets vs the gradual tempo map | pulse tolerance against the map | — |
| una corda | CC67 | soft unless the device has sent CC67 | — |

- **Device gates:** dynamics graded only once the device's velocity map is calibrated; pedal only with a pedal flag (LBC R5; SPEC-PEDAL §3.5). Otherwise "Not checked on this keyboard" / "לא נבדק במקלדת הזו", never blocking (SRL Q11).
- **Mic:** marks not measured; notes, pulse and continuity only (SRL §7).

**Lines** (≤ 2, the worst first; notes and stops before marks, AM §3.2 order):

| Miss | en | he |
|---|---|---|
| stop | "Stopped 2 beats in bar 5 (aim: no stop over 1 beat). Keep going, even on a wrong note." | "עצירה של 2 פעמות בתיבה 5 (יעד: אין עצירה מעל פעמה). המשיכו, גם על צליל שגוי." |
| notes | "Notes 78% (aim 85%): most misses were the F♯ in the key signature. Check the key first." | "צלילים 78% (יעד 85%): רוב הטעויות היו פה דיאז שבסימן המפתח. בדקו את הסולם קודם." |
| pulse | "Tempo slowed from ♩88 to ♩70 in bar 6 (aim: steady with the click)." | "הטמפו ירד מ־♩88 ל־♩70 בתיבה 6 (יעד: יציב עם הקליק)." |
| dynamics reversed | "Bar 3 (p) was louder than bar 1 (f): aim softer at p. Next passage keeps the same marks." | "תיבה 3 (p) הייתה חזקה מתיבה 1 (f): יעד חלש יותר ב־p. הקטע הבא שומר על אותם סימנים." |
| hairpin | "Crescendo in bars 5–6 stayed level (aim: grow louder to the end of the hairpin)." | "הקרשנדו בתיבות 5–6 נשאר שטוח (יעד: להתחזק עד סוף הסימן)." |
| staccato | "Staccato in bar 2 held 85% of the note (aim 60% or less): lift sooner." | "הסטקטו בתיבה 2 הוחזק 85% מהתו (יעד 60% או פחות): הרימו מוקדם יותר." |
| accent | "Accents in bar 4 no louder than their neighbours: lean into the marked notes." | "המבטאים בתיבה 4 לא חזקים מהשכנים: הדגישו את הצלילים המסומנים." |
| pedal | SPEC-PEDAL §7.2's lines, bar named | as SPEC-PEDAL |
| look over time | "This take counts as practice. That's fine." (SRL §3.3) | "הטייק הזה נספר כתרגול. זה בסדר." |
| met | "Read clean in A♭ · 12 bars · ♩92 · marks kept. Counts for Sight-reading." | "קריאה נקייה ב־לה במול · 12 תיבות · ♩92 · הסימנים נשמרו. נספר עבור Sight-reading." |

The Hebrew word for the level is רמה; key names in Hebrew solfège; tempos and bars in `<bdi>`.

### 6.6 Pieces
- **"Read it first"** on a new piece is a reading practice take (`page-sight` stat), not an item take (SRL §8).
- **PD library windows** (4–20 bars, reading tier = L, key = item key, never met) are the second content source for stage c (SRL Q8).
- The piece coach's stage 1 (read-through, `probe`) feeds Reading at the excerpt's tier as first contact only (REP §2.4 C; `creditedReadingTier`, stages.ts:26).

### 6.7 Where it is served
SRL §8: By key fresh slot (per key), By topic rows, workout sight dose (stalest required key), level test (one take a level), round (2–3 keys of K_R(N)), Repertoire "read it first" (stat).

### 6.8 Content gaps
- Generator and notation work of SRL §6 (R3–R6, 65–103 h; owned by SRL's build).
- **New here (small):** the feature-order draw of §6.3 and the R5 mark grading on b and c (part of SRL chunk R6).
- All passages are rule-generated or PD windows; never composed (memory `no-claude-composed-music`).

### 6.9 Sources
ABRSM 2025–26 sight-reading p. 16 [V-repo SRL §2.1]; Trinity 2023 p. 80–81 [V-repo SRL §2.2]; RCM 2022 [V-repo CAL §3.21]; LBC §1 / R5; LCME 2026 sight-reading parameters §2.13 (cross-check, not used for rows) [V-web].

### 6.10 Tests and sims
- **E6** `tests/readingMarksGraded.test.ts`: the §6.2 grade-from levels; soft below; the device gates; mic exempt; tenuto never graded; no staccato under a pedal span.
- **E7** `tests/readingFeatureOrder.test.ts`: one new feature per passage in an item's first 3; every new feature in ≥ 1 of 3 (SRL §3.2 (a)).
- **E8** `tests/readingMarksLoad.sim.test.ts` (shadow): clean-take tempo by k_SR on simulated readers; it logs only, and nothing gates on it.

---

## 7. Repertoire · pieces (`pieces`)

### 7.1 Range
- First required: **L0** (subAreas.ts:97). `outside` key kind (a piece has its own key).
- Last: L8 (≈ ABRSM G8; RCM L10 / ARCT pieces mapped to 8).
- Beyond: diploma pieces (RCM ARCT, Henle 7–9), beyond-L8 records (LBC §13a); never in the 0–8 rank.

### 7.2 Level table
- **(a)** the piece's checked level (`labelOf`, pieceLabels.ts:354) or the hint.
- **(b) n/a**: the score's marks are judged as written.
- **(c)** the piece's target.
- **Area rule (REP §2.6, frozen):** 3 learned pieces credited at ≥ t, in ≥ 2 keys, character A / B / C from L2 (+ 2 periods from L4), then a cold performance run.

| L | What the level asks (sources) | Clean run (REP §2.5.1) | Expression | Checked pieces in the library (examples; source) | Count (pieces · checked) |
|---|---|---|---|---|---|
| 0 | ABRSM Initial lists; RCM Prep | ≥ 95 %, 0 stops | bonus mark only | Beyer Op. 101 No. 39 (ABRSM Initial B1) | 16 · 1 |
| 1 | ABRSM G1; RCM L1–2 | ≥ 95 % | bonus | Köhler Op. 190 No. 27 (ABRSM G1 A2); Gurlitt Op. 117 No. 15 (ABRSM G1 A7); Mozart K. 2 (RCM L1); Aria BWV 515 (RCM L2) | 9 · 5 |
| 2 | ABRSM G2; RCM L3; **character ≥ 2 of A / B / C** | ≥ 95 % | bonus | Minuet in G BWV Anh. 114 (RCM L3); Clementi Op. 36 No. 1 i–iii (RCM L3); Beethoven Sonatina in G Anh. 5/1 i (ABRSM G2); Burgmüller Op. 100 Nos. 1–3, 5, 16 (Henle 1 / RCM L3) | 12 · 14 |
| 3 | ABRSM G3; RCM L4 | ≥ 95 % | bonus | Anh. 113, 116, 120, 121 (RCM L4); Schumann Op. 68 No. 8 (ABRSM G3 A14); Little Prelude BWV 924 (Henle 2) | 19 · 24 |
| 4 | ABRSM G4; **+ 2 periods** | ≥ 96 %, no bar < 85 %, ≤ 1 recovered slip / 16 bars | **the music layer where marked** (REP §2.8) | Burgmüller Op. 100 No. 15 (ABRSM G4 A7); Beethoven Sonatina in F Anh. 5/2 i (ABRSM G4); Clementi Op. 36 No. 2 i (Trinity G4) | 8 · 3 |
| 5 | ABRSM G5; RCM L5–7 | ≥ 96 % | music layer | Invention 8 (ABRSM G5); Invention 4, WTC I Prelude in C (Trinity G5); Schumann Op. 15 No. 1 (ABRSM G5); Heller Op. 47 No. 15 (ABRSM G5 B8) | 32 · 22 |
| 6 | ABRSM G6; RCM L8 | ≥ 97 %, no bar < 90 % | music layer + voicing where tagged | Inventions 6, 14 (ABRSM G6); Schubert D. 780 No. 3 (ABRSM G6); K. 545 i (RCM L8); Beethoven Op. 49 Nos. 1–2 (RCM L8) | 48 · 36 |
| 7 | ABRSM G7; RCM L9 | ≥ 97 % | + voicing | Mozart Gigue K. 574 (ABRSM G7 A11); Mendelssohn Op. 19 No. 1 (ABRSM G7); French Suite 3 Gigue (ABRSM G7); Invention 12 (Trinity G7) | 34 · 18 |
| **8** | ABRSM G8; RCM L10 / ARCT; **memory required** (§8) | ≥ 97 % | + voicing | Beethoven Op. 13 ii, Schubert D. 935 No. 2, Tchaikovsky Op. 37a No. 1, Joplin *Maple Leaf Rag*, Mozart K. 331 iii (ABRSM G8); *Clair de lune* (Trinity G8); WTC I Prelude in C minor (Henle 6); Chopin Op. 10 Nos. 1, 2, 9, 12 (RCM ARCT) | **52 · 29** |
| 8+ | diploma (ARCT, Henle 7–9) | as L8 | as L8 | WTC I Fugues 20, 24 (Henle 7), Chopin Op. 25 No. 2 (Henle 7), Partita 2 (ARCT) | records only |

- Counts: pieces = RG §6 (2026-12-14); checked = VERIFIED_LABELS by level (pieceLabels.ts:178–352, mapped by `RCM_TO_LEVEL` / `HENLE_TO_LEVEL`). Checked can exceed pieces at low levels because RG §6 counts type "piece" only; études are checked too.
- **Learned** = one clean continuous whole run at or above the target ([A] memory `piece-learned-one-run`; `LEARN_RUNS` = 1). This supersedes REP §2.5 (a)–(b)'s two runs. Partial credit at u < 1 and per section is REP §2.4 / §2.5 (repState.ts `learnedU`).
- **Fully learned** = the first such run with all ornaments ([A] memory `ornaments-two-marks`). Learned alone counts for the level.

### 7.3 The ladder inside a level (owner's gap)

**(i) A ladder of pieces of different weight within one level.**
- The built **5-step bands** (`levelStep.ts`: P10–P90 of the model's D over the level's checked pieces, cut into 5; RG §2) give each piece a step 1–5.
- They become the **order of the shelf's offer** ("Toward Level N", `RepShelf.tsx` `ladderOf`):

| Rung | Offer | Why |
|---|---|---|
| P1 **step 1–2 piece** | the shelf's first offer at a new level: the lowest-step piece of a character class the learner still needs, in a key not yet among the learned ones | short, one texture: a first success at the level |
| P2 **step 3 piece** | after one piece of the level is learned | the middle of the level |
| P3 **step 4–5 piece** | after two are learned; it completes the 3 of REP §2.6 | the full weight of the level |
| P4 **next level, step 1** | `whatNext`'s quarter-level bonus (built, RG §2) | the stretch: never a lock |

- **Never a lock** (memory `heart-of-the-app`): any library piece of any level stays open. The rungs order the **offer** only; the area gate stays REP §2.6's 3 pieces, 2 keys, character.
- The model reads Bach counterpoint low (RG §1.4), so the step inside a level uses D only *within the checked level*, as built.
- **Character first:** when two pieces tie on step, the one that adds a missing class (A agile / B lyrical / C other style, REP §2.6) comes first, then a missing key, then the essential one (`essential: true`).

**(ii) The steps inside learning one piece** (`stages.ts`, built; constants named):

| Step | What | Opens the next (constant) |
|---|---|---|
| S0 meet | listen, map of sections, target | one tap |
| S1 read-through (`probe`) | one untimed wait-mode pass per chunk; accuracy sets the start | data only; < `HANDS_BELOW` 0.8 → S2 |
| S2 hands separate | only where needed | `HS_PASSES` 1 clean untimed pass per hand |
| S3 rubato, hands together | untimed (memory `rubato-then-tempo`) | `RUBATO_PASSES` 2 clean (1 after a fluent read-through ≥ `FLUENT_PROBE` 0.95) |
| S4 tempo ladder per chunk | the one tempo engine (`tempoStep`), spot-fix rules (memory `piece-spot-fix`) | the chunk at the target |
| S5 joins and sections | join backwards, 2 clean each (spot-fix rule 4) | the whole piece joined |
| S6 music layer | from `MUSIC_FROM` 0.8 of the target: dynamics, articulation, pedal where marked (graded on MIDI from L4) | `MUSIC_STREAK` 2 good reps |
| S7 the run | 1 clean continuous whole run at or above the target | **learned** (celebration + what-next) |
| S7b ornaments | add-ornaments step on the ornament bars, slow → tempo (memory `ornaments-two-marks`) | **fully learned** |
| S8 memory | optional below L8 (§8) | by heart |
| S9 review | maintenance `MAINT_DAYS` [1, 3, 7, 14, 30, 60, 90] (coach.ts:532), refresh after max(8 weeks, the gap) or R < 0.7 (REP §2.7) | kept |
| S10 performed | a cold performance run (REP §2.5 D5); the Repertoire promotion round (REP §4.2) | ✓✓ |

### 7.4 Combination (the two-way link, LBC §6)
- **Pieces → sub-areas:** learned pieces only; the variant catalogue V-stac, V-leg, V-cresc4, V-echo, V-acc, V-bal, V-slow, V-swing, V-straight, V-click, V-ped (LBC §6.2) + V-dry, V-half (SPEC-PEDAL §8). The soundness filter (LBC §6.2) and the style table (LBC §6.3). Each credits only the axis's sub-area (`pv:` records), never Repertoire, never `rep.learned`.
- **Sub-areas → pieces:** learned pieces' sections join Touch / Time drill bases in By topic and the workout, ≤ 1 base in 3 (LBC §6.5). **Never in By key.**
- **Technique inside pieces:** `passageFigures` tags (REP §2.9 (a)) link a weak passage to its drill (scales, arpeggios, octaves, double notes, trills, leaps, independence). That is a link; credit follows REP §2.9.
- **Load (known):** a variant starts at `comboStart` = 0.8 × ρ̂ × v_b, with v_b = the learned run's tempo, capped at the target (LBC §6.7). The ρ priors are by the gap g (VL §3.2): g 0 → 0.75, 1 → 0.82, 2 → 0.88, ≥ 3 or mastered → 0.92; each extra axis × 0.85 (c_int 0.16). Worked: ♩112 learned, a new swing value → 0.8 × 0.75 × 112 = 67 → **♩66** (LBC §6.7).
- **Improvisation:** none on a classical piece. Jazz standards (lead sheets, REP §2.11) are learned per level after improvisation is final (memory `jazz-standards-levels`): out of this section.

### 7.5 Measurement and feedback
- **Measures (built):** judge.ts notes / bar accuracy; stops and restarts; the median local tempo; rubato for `timing: 'flexible'`; the music layer (REP §2.8); ornaments lenient (any reasonable realisation).
- **Lines** (the coach's, one per take, memory `practice-feedback-short`; ≤ 2 on the run report):

| Miss | en | he |
|---|---|---|
| run: notes | "Run 94% (aim 96%): bars 12 and 31 lost notes. Next: bars 11–12 alone." | "ריצה 94% (יעד 96%): בתיבות 12 ו־31 נפלו צלילים. הבא: תיבות 11–12 לבד." |
| run: stop | "Stopped at bar 23 for 2 beats (aim: no stop). Next: join bars 21–24." | "עצירה בתיבה 23 של 2 פעמות (יעד: בלי עצירה). הבא: לחבר תיבות 21–24." |
| run: tempo | "Run at ♩100, target ♩112. One more step up the ladder first." | "ריצה ב־♩100, היעד ♩112. קודם עוד צעד בסולם הטמפו." |
| music layer (L4+) | "Bars 5–8 marked p, played as loud as bars 1–4 (f). Aim: softer." | "תיבות 5–8 מסומנות p ונוגנו בעוצמה של תיבות 1–4 (f). יעד: חלש יותר." |
| spot (low accuracy) | "Bar 46: 60% (aim 95%). Try it without the click first." | "תיבה 46: 60% (יעד 95%). נסו קודם בלי קליק." |
| ornament | "Trill in bar 8 moved the beat by 180 ms (aim: on the beat). Any number of notes is fine." | "הטריל בתיבה 8 הזיז את הפעמה ב־180 מ״ש (יעד: על הפעמה). כל מספר צלילים בסדר." |
| learned | "Learned at ♩112 · Level 2. Next pieces are ready." | "נלמדה ב־♩112 · רמה 2. היצירות הבאות מוכנות." |
| area gap | "Next: Level 3 · one lyrical piece" (REP §2.6) | "הבא: רמה 3 · יצירה לירית אחת" |

### 7.6 Pieces, variants, coach
§7.2–§7.4. The coach never offers a variant during a run; variants live on the learned page (LBC §6.4). Every variant credits its axis only (§9 column notes).

### 7.7 Where it is served
- Pieces tab / library (the step mark, RG §2).
- The "Toward Level N" shelf (§7.3).
- The piece coach.
- Today: "2 pieces ready for a refresh" (REP §2.7).
- The Repertoire promotion round (a cold performance run).
- **Never:** By key, level test placement (REP §2.6 guards), games.

### 7.8 Content gaps
- **`pieces@8`: not a content gap.** 52 pieces at L8, 29 checked (§7.2). The KNOWN_EMPTY entry counts only the `k-classic` drill excerpts (subAreaLevels.ts:75). Amendment (owner Q3): drop `pieces@8` from KNOWN_EMPTY and read the cell's content as "≥ 3 library pieces at the level, in ≥ 2 keys, covering ≥ 2 character classes and 2 periods" (REP §2.6's own requirement). Test E10.
- **L4 is thin** (8 pieces, 3 checked; 13 keys empty, RG §8). By the owner's 2026-12-14 decision (memory `repertoire-no-compromise`): **no more hunting**. Études and drills cover the empty keys (option A). Grieg Op. 12 is the one exception, only if its notes pass a full note-by-note check. The L4 area rule stays satisfiable: 3 pieces in 2 keys with 2 classes exist among the 8 (Burgmüller No. 15 agile, Sonatina in F lyrical / Classical, Clementi Op. 36 No. 2, Für Elise opening …). Test E10 proves it on the real library.
- **Step gaps** (RG §3.1): L1 step 3 and L4 steps 1 and 3 hold no piece; études stand there. The shelf skips an empty rung (P1 → P2 uses the nearest step).
- Rights: US PD (published before 1929 in the US, or otherwise PD in the US; memory `us-copyright-law`); OpenScore / Mutopia PD / CC BY / checked PDMX CC0; never CC BY-SA.

### 7.9 Sources
ABRSM Piano 2025–26 repertoire lists; Trinity Piano from 2023 (Aug 2026 list); RCM 2022 Piano Syllabus; Henle difficulty levels (HN 14, 16, 44, 349, 1589, 1726). All via `VERIFIED_LABELS` (checked 2026-12-10 / 12-13) [V-repo]. Exam pass-on-one-performance: memory `piece-learned-one-run` [A].

### 7.10 Tests and sims
- **E9** `tests/pieceShelfLadder.test.ts`: P1 → P2 → P3 order on the real library at every level; character, then key, then essential tie-breaks; never a lock (any piece selectable); empty step skipped.
- **E10** `tests/piecesLevelSupply.test.ts`: for every level 0–8, the library holds ≥ 3 learnable pieces in ≥ 2 keys covering ≥ 2 classes (from L2) and 2 periods (from L4); `pieces@8` gone from KNOWN_EMPTY.
- **E11** `tests/pieceStagesOrder.sim.test.ts`: a simulated learner through S0–S10 with the stages.ts constants (read, never hardcoded); the spot-fix replay on the owner's Anh. 114 logs stays as built (piece-coach tests).

---

## 8. Repertoire · from memory (`memory`)

### 8.1 Range
- Optional credit **L1–L7**; **required at L8** ([A] 2026-12-11; subAreas.ts:99).
- A run mode of a learned piece: no drill steps by design.
- Beyond L8: a whole programme from memory (records only).

### 8.2 Level table

| L | What a memory mark needs | k | Tempo | Source |
|---|---|---|---|---|
| 0 | — (practice: the stage opens on any learned piece, never credited at L0) [I] | n/a | target | ABRSM, Trinity: memory optional, no marks [V-repo LBC §1, ABRSM p. 13, Trinity p. 76] |
| 1–3 | a learned piece of the level: cold (≥ `MEMORY_COLD_H` 8 h), score hidden, `MEMORY_STARTS` 3 random cue starts clean + 1 full run clean by REP §2.5.1 (95 %) | n/a | the learned run's target | RCM: 2 marks a piece for memory, Prep–L8 [V-repo LBC §1, RCM p. 5] |
| 4–5 | the same at 96 %, the music layer where marked | n/a | target | as above |
| 6–7 | the same at 97 %, no bar < 90 %, voicing where tagged | n/a | target | RCM L9–10: −1 a piece read, so memory is expected at app L7–8 [V-repo LBC §1] |
| **8** | **gate:** memory marks by the standard engine rule (AM §2.3): **3 pieces by heart credited at ≥ lo, one at L8, in 2 keys**, then the round (owner Q2) | n/a | target | RCM ARCT memory compulsory [V-repo CAL §3.23] |
| 8+ | a programme (3+ pieces) by heart in one cold session | — | target | records |

### 8.3 Ladder inside each level

| Step | What | Opens the next |
|---|---|---|
| M1 **cue starts, score faded** | start at each section boundary with the score shown for one bar, then hidden (the fading of SPEC-EAR-AND-READING §2.3) | each section's start clean once [I] |
| M2 **random cue starts** | 3 random cue bars, score hidden (built `memory: 'start'`) | 3 clean |
| M3 **full run, warm** | the whole piece hidden, not cold | practice only; shows the weak bar |
| M4 **full run, cold** | ≥ 8 h since the piece was last played; M2 + 1 full run (built) | **by heart** mark (`memoryEarned`) |
| M5 **kept by heart** | the maintenance refresh played hidden (REP §2.7 window) | the mark stays current |
| M6 **performed by heart** | the cold performance run (REP §2.5 D5) hidden | the L8 round (with §8.2's 3 pieces) |

- `MEMORY_MAX_FAILS` 3 ends a session; the next session starts at M2 with the failed cue first (spot-fix rule 5: trouble memory carries across days).
- A weak cue sends the learner to the coach's spot loop **with the score** (memory `piece-spot-fix`), then back to M2. The learned mark is never touched (memory `piece-learned-one-run`).

### 8.4 Combination
None. Variants never write a memory run (LBC §6.1 rule 2). The written marks are judged as in the learned run (REP §2.5.1, from L4).

### 8.5 Measurement and feedback
- **Measures (built):** the run judge with the score hidden; cold = hours since the last take of the piece; cue starts graded as chunks (stages.ts:526–560).
- **Lines:**

| Miss | en | he |
|---|---|---|
| lost the place | "Bar 17: stopped 3 beats (aim: no stop over 1 beat). Practise bars 15–18 with the score, then hidden." | "תיבה 17: עצירה של 3 פעמות (יעד: בלי עצירה מעל פעמה). תרגלו תיבות 15–18 עם התווים, ואז בלעדיהם." |
| cue start | "Cue at bar 33 missed its first 2 notes (aim: start clean from any cue)." | "ההתחלה מתיבה 33 החמיצה 2 צלילים ראשונים (יעד: להתחיל נקי מכל נקודה)." |
| not cold | "Last played 3 hours ago: this run is practice. The mark needs 8 hours." | "נוגנה לפני 3 שעות: הריצה הזו תרגול. הסימן צריך 8 שעות." |
| notes | "Run by heart 93% (aim 95%): bars 40–41. Next: those bars from memory." | "ריצה מהזיכרון 93% (יעד 95%): תיבות 40–41. הבא: אותן תיבות מהזיכרון." |
| met | "By heart: Minuet in G · cold · ♩112. Counts for Repertoire · From memory." | "מהזיכרון: מינואט בסול · אחרי הפסקה · ♩112. נספר עבור Repertoire · From memory." |
| L8 gap | "Next: Level 8 · one more piece by heart" | "הבא: רמה 8 · עוד יצירה אחת מהזיכרון" |

### 8.6 Pieces
Every learned library piece and own upload can carry a by-heart mark. Its credited tier is the piece's credited tier (REP §2.4). A piece learned in a second key ("transposed") adds no memory credit (one piece).

### 8.7 Where it is served
- The learned piece's page: "Play it by heart" after the learned line, quiet, never forced; never during a coach run.
- The maintenance refresh offers M5.
- At L8, the shelf's gap line (§8.5).

### 8.8 Content gaps
`memory@8` stays in KNOWN_EMPTY's sense ("no drill steps by design"). Its content is the L8 pieces of §7.2. The promotion chunk's filter must read it as content-present when ≥ 3 learnable L8 pieces exist (amendment, §12).

### 8.9 Sources
ABRSM 2025–26 p. 13 (memory optional, no marks); Trinity 2023 p. 76; RCM 2022 p. 5 (2 marks a piece Prep–L8, −1 read at L9–10) [V-repo LBC §1]; LCME 2026: scales from memory only, pieces from the music allowed [V-web PDF p. 7].

### 8.10 Tests
- **E12** `tests/memoryLadder.test.ts`: M1–M6 order; cold gate reads `MEMORY_COLD_H`; a warm run never earns the mark; a variant take never writes a memory run.
- **E13** `tests/memoryGateL8.test.ts`: the L8 gate by the standard rule (3 pieces, 2 keys, one at 8); levels 1–7 credit-only; the gap line names what is missing; no zero.

---

## 9. Pairwise compatibility (owner emphasis)

### 9.1 How to read it
- **✓** the two share one take soundly; each measured skill credits its own sub-area (VAR §5.2).
- **△Ln** the same, from level n (the Group E sub-area's level, or the opening of the other axis's value, VAR §2.10; the later of the two).
- **✗** never in one take, with the reason code.
- **m** (after ✓ / △) = the other sub-area is the **material** inside the Group E item (a scale run in a passage, a triad in a call). It **credits the Group E sub-area only**; the material's own sub-area needs its own items (LBC §2.1 "material-owned").
- **b** = built into the item's grade (cannot be removed); credits the Group E sub-area only.
- **v** = only as a **piece variant** on a learned piece (LBC §6). It credits the other sub-area, never Repertoire.

**Reason codes:**
- **X1** LBC §4.10: no expression axis on a by-ear item. "An added expression axis would grade Touch inside By ear"; the call carries no marks to copy.
- **X2** sung half: a voice has no keyboard touch.
- **X3** pedal hides note-off (VAR §3.3).
- **X4** a Group E fresh item must be first contact; the other sub-area's items are drilled, known material, so pairing them would spend the freshness [I].
- **X5** the material has no such element (no harmony change, no written meter change, no LH pattern …).
- **X6** fingering is not measured (SRL §7; ABRSM "guidance only").
- **X7** a piece or a call is fixed text; invented lines (Improvisation) cannot be graded against it (ABE §4.8 "never sent").
- **X8** the full click is required: timing cue always (memory `timing-cue-always`); thinning it is a Time demand that LBC §4.10 keeps out of Group E [I].
- **X9** the slow record is Time-only ([A] LBC Q2).
- **X10** `place` reads offsets against a groove baseline (VS §10); written accents and rubato bias it [I].
- **X11** not in the variant catalogue (LBC §6.2) and no board asks it of pieces [I].
- **X12** a memory run is the piece as written; variants never write it (LBC §6.1 rule 2).

### 9.2 Touch and Time

| Group E ↓ / other → | loud | loud-shape | accent | artic | artic-shape | balance | pedal | pulse | subdivision | oddmeter | swing | click | place | slow |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| **melodic** | ✗ X1 | ✗ X1 | ✗ X1 | ✗ X1 | ✗ X1 | ✗ X1 | ✗ X1 | ✓b (stages b, c) | ✓b (rhythm row) | ✗ X5 (no odd-meter calls; boards never use them) | △L4 b (jazz option) | ✗ X8 | ✗ X10 | ✗ X9 |
| **harmonic** | ✗ X1 | ✗ X1 | ✗ X1 | ✗ X1 | ✗ X1 | ✗ X1 | ✗ X1 ("any voicing" passes) | ✓b (b, c) | ✗ X5 (one chord a bar; only the harmonic rhythm) | ✗ X5 | ✗ X5 (no 8ths) | ✗ X8 | ✗ X10 | ✗ X9 |
| **transpose** | ✗ X1 | ✗ X1 | ✗ X1 | ✗ X1 | ✗ X1 | ✗ X1 | ✗ X1 | ✓b | ✓b | ✗ X5 | △L5 b (melodic L4 material) | ✗ X8 | ✗ X10 | ✗ X9 |
| **sing** | ✗ X2 | ✗ X2 | ✗ X2 | ✗ X2 | ✗ X2 | ✗ X2 | ✗ X2 | ✓b (sung on the click) | ✓b | ✗ X5 | △L4 b (jazz lines) | ✗ X8 | ✗ X10 | ✗ X9 |
| **reading** | △L4 b (graded, R5; shown L0–3) | △L4 b (hairpins; shown L1–3) | △L4 b (shown L1–3) | △L3 b (SRL Q9; shown L0–2) | ✗ X5 (no standard printed mark) | △8+ b (RH / LH dynamics, Trinity G8) | △L6 b (pedal device; ✗ with staccato in the same span, X3) | ✓b (b, c on the click) | ✓b (ties L2, 16ths L3, syncopation L5, triplets L6) | △L6 b (5/8 9/8 5/4; 7/x L7) | ✗ X5 (boards' passages are straight; lead sheet with hits is 8+) | ✗ X8 | ✗ X10 | ✗ X9 (stage a is untimed instead) |
| **pieces** | ✓b (written; judged from L4) | ✓v V-cresc4, V-echo (△L1 / L2 by value) | ✓v V-acc (△L0) | ✓v V-stac, V-leg (✗ in held-pedal bars, X3) | ✗ X11 | ✓v V-bal (△L1 rh-over, L3 lh-over) | △L4 v V-ped, V-dry; △L7 V-half (continuous pedal) | ✓v V-click (steady 4/4) | ✓v V-swing / V-straight feel (running 8ths) | ✗ X11 (a written meter is the piece) | △L1 v V-swing (≥ ♩60) | ✓v V-click (`thinnable` only) | ✗ X10 / X11 | ✓v V-slow (constant meter; credits Pulse) |
| **memory** | ✓b (as written, L4+) | ✓b (L4+) | ✓b (L4+) | ✓b (L4+) | ✗ X12 | ✓b (voicing where tagged, L6+) | ✓b (written pedal, L4+, device) | ✓b (the run's pulse) | ✓b | ✓b (if written) | ✗ X12 | ✗ X12 | ✗ X12 | ✗ X12 |

### 9.3 Technique, Harmony, Comping, Solo, Improvisation

| Group E ↓ / other → | scales | arpeggios | fingers | hands | build | connect | comping | lefthand | melodychords | lines | vocabulary |
|---|---|---|---|---|---|---|---|---|---|---|---|
| **melodic** | ✓m (pentascale → octave → harmonic minor) | △L2 m (triad skips) | ✗ X6 | △L8 m (outer voices of 3 parts, two hands) | △L4 m (chord tones over maj7 / dom7) | ✗ X5 (a line, not a progression) | ✗ X5 | ✗ X5 (a heard bass line is a line, not an LH pattern) | ✗ X5 | △L4 m (chord tones L4, approach L5, enclosures L6); ✗ as credit, X7 | △L6 m (bebop line, altered L7); ✗ as credit, X7 |
| **harmonic** | ✗ X5 | ✗ X5 | ✗ X6 | ✓b from L3 (bass LH, chord RH) | △L3 m (triads; 7ths L5; shells L5; rootless L6; altered L8) | △L3 m (I–IV–V–I; ii–V L5; secondaries L6) | △L5 m (shells, rootless: identity graded, not the comp rhythm) | △L6 m (walking bass of ii–V–I, LH alone) | △L7 m (harmonise a melody, `k-ear-7`) | ✗ X7 | ✗ X7 |
| **transpose** | ✓m (the target key's scale; K_T = technique keys) | △L3 m | ✗ X6 | △L3 b (progression rows) | △L3 m | △L4 m | △L6 m (shells) | ✗ X5 | ✗ X5 | △L5 m; credit ✗ X7 | △L7 m; credit ✗ X7 |
| **sing** | ✓m (degrees) | △L2 m (chord tones bottom-up) | ✗ X2 | ✗ X2 | △L4 m (sing 1-3-5-7) | △L5 m (guide tones over ii–V–I) | △L5 m (guide tones = shell tones) | △L6 m (sing the walking bass) | ✗ X5 | △L4 m; credit ✗ X7 | △L6 m; credit ✗ X7 |
| **reading** | ✓m (scale fragments; no Technique credit, X4) | △L3 m (broken chords) | ✗ X6 | △L2 b (hands together) | △L3 m (2-note chords; 4-part L5; 3 a hand L8) | △L5 m (LH chords I / IV / V; chorale texture L8) | △L5 m (lead-sheet kind, jazz / pop focus, SRL Q5) | △L5 m (LH chords under a melody) | △L5 m (lead sheet: melody + chords) | ✗ X7 | ✗ X4 (a written lick is learned material) |
| **pieces** | ✓ link (REP §2.9 tags → drill; credit per REP §2.9) | ✓ link (same) | ✗ X6 (fingering shown, not graded) | ✓ link (`independence`, `cross-rhythm`) | ✗ X7 (a fixed text; chorales are a voice-leading *study* link only, no credit) [I] | ✗ X7 (same) | ✗ X7 (classical text; standards are REP §2.11, out of scope) | ✗ X7 (stride / ragtime pieces: link to `k-nola`, no credit) | ✗ X7 | ✗ X7 | ✗ X7 |
| **memory** | ✗ X12 | ✗ X12 | ✗ X6 | ✗ X12 | ✗ X12 | ✗ X12 | ✗ X12 | ✗ X12 | ✗ X12 | ✗ X12 | ✗ X12 |

### 9.4 Inside Group E

| ↓ / → | melodic | harmonic | transpose | sing | reading | pieces | memory |
|---|---|---|---|---|---|---|---|
| **melodic** | — | △L8 m (lowest of 3 parts) | ✓ (transpose rows use melodic material one level down) | ✓ (sing-first pair: one item) | ✗ X4 (a passage seen is not heard) | ✗ X4 (learned melody) | ✗ X4 |
| **harmonic** | | — | ✓ (progression rows) | △L3 (bass, guide tones) | ✗ X4 | ✗ X4 | ✗ X4 |
| **transpose** | | | — | △L1 (sing, then transpose) | ✗ X4 | ✗ (transposed piece = breadth mark only, REP §2.8) | ✗ |
| **sing** | | | | — | ✗ (sight-singing is Ear / voice reading) | ✗ X4 | ✗ |
| **reading** | | | | | — | ✓ ("read it first": a stat, first contact) | ✗ (opposite channels) |
| **pieces** | | | | | | — | ✓ (memory is a run mode of a learned piece) |

### 9.5 Load costs where known

| Pair kind | Load | Source |
|---|---|---|
| any ✓b / ✓m in by-ear | none modelled; the slowed hearing costs −1 level | AM §3.4 |
| reading × marks (k_SR) | none in the target (unchanged); shadow-logged by mark count (E8) | LBC §4.10, SRL §2.4 |
| pieces × variant (✓v) | per axis c_a by gap: 0.29 / 0.20 / 0.13 / 0.08 (g 0 / 1 / 2 / ≥ 3 or mastered); each extra axis c_int 0.16; budget μ + L ≤ 0.80 (ρ ≥ 0.45), μ = 0 on a learned piece; start 0.8 × ρ̂ × v_b | VL §3.2, §4.2; LBC §6.7 |
| pieces × pedal variant | VL prior only; expected strongest coupling pedal × loud-shape (γ learned) | SPEC-PEDAL §6.4 |
| memory × written marks | none (part of the run's clean rule) | REP §2.5.1 |
| sing pair | sung tempo below melodic from L6 (**guess**) | ABE §7.4 |

### 9.6 What the table changes
Nothing in `fits` for Group E items: by-ear and reading items already take no variation axis (LBC §4.10). The table is the spec of record for:
- the reading generator (which marks it may combine: E6);
- the piece-variant filter (pieces row = LBC §6.2 / §6.3 + SPEC-PEDAL §8);
- the selector's refusals (E14).

---

## 10. Tests, sims and cost

### 10.1 Files (E1–E14)
E1–E13 above, plus **E14** `tests/groupEPairs.test.ts`: §9 as data. Every ✗ cell is refused by the selector or the generator with its reason code; every ✓v cell is offered only on a learned piece and credits the other sub-area, never Repertoire; every ✓m / ✓b cell credits only the Group E sub-area.

### 10.2 Adversarial step (spec-check §2)
- **No pass rule moves**, so the frozen sims (`measureSim`, `repReadSim`) stand.
- **Memoriser:** by-ear and reading content is fresh per take (≥ 50 hashes a cell; a hash never repeats within 90 days for reading, within 5 takes for small by-ear pools). A memoriser gains nothing.
- **Piece gamer** (learns 3 step-1 pieces of a level): allowed by REP §2.6 (frozen). The shelf order only *offers* steps 3–5. A learner who wants the gate fast may take the easy pieces; the character and key conditions still bind. Not changed.
- **Memory cheater** (plays memory right after practising): the cold gate (8 h) makes a warm run practice only (E12).
- **Strong player** (memory `heart-of-the-app`): any piece open; placement skips levels; a fresh stage-c item clean on the first take at ≥ 120 % banks by the margin path (frozen).

### 10.3 Cost (agent-hours; past estimates ran long)
| Chunk | Work | Hours |
|---|---|---|
| E-a | `melodic@3`, `harmonic@3–4` rows + sub-steps (§2.8, §3.8) | 5–8 |
| E-b | transposition orders (§4.4) | 2–3 |
| E-c | reading feature order + mark grading on b / c (§6.3, §6.5; inside SRL R6) | 4–6 |
| E-d | piece shelf ladder P1–P4 (§7.3) | 3–5 |
| E-e | memory M1, M5, M6 + L8 gate wiring (§8) | 6–9 |
| E-f | lines en / he for all seven (§2.5 … §8.5) | 4–6 |
| E-g | E1–E14 tests, Hebrew + English screenshots (390 px; 1280 px for the piece page) | 6–8 |
| **Total** | | **30–45** |

Display changes (the shelf rung order, the memory steps, the reading mark lines) follow the approved piece page and reading screens. Any new element (the M1 fading cue) needs a mockup first (CLAUDE.md).

---

## 11. Owner questions (each with a default) — answered 2026-12-14: the owner approved every default

1. **When printed marks count in sight-reading.** Two approved specs differ:
   - SRL Q9 counts articulation (staccato, slurs) from Level 3;
   - LBC R5 grades dynamics and articulation from Level 4.

   **Default:** keep both as approved, so nothing moves: articulation from Level 3, dynamics, hairpins and accents from Level 4, pedal from Level 6 (pedal keyboards only).

   *עברית:* מתי סימני הביצוע בקריאה נבדקים: ארטיקולציה מרמה 3, דינמיקה ומבטאים מרמה 4, פדל מרמה 6. ברירת מחדל: כן.
2. **Memory at Level 8** uses the same rule as every other area: 3 pieces played by heart (cold, score hidden), in 2 keys, one of them a Level 8 piece. **Default: yes.**

   *עברית:* מהזיכרון ברמה 8: 3 יצירות בעל פה, ב־2 סולמות, אחת מהן ברמה 8. ברירת מחדל: כן.
3. **Pieces at Level 8 count as content.**
   - The "empty" mark on pieces at Level 8 only means no short drill excerpt; the library has 52 Level 8 pieces.
   - Removing the mark makes Level 8 require 3 learned pieces, as every other level does.

   **Default: yes.**

   *עברית:* ברמה 8 יש 52 יצירות בספרייה, ולכן גם ברמה 8 יידרשו 3 יצירות שנלמדו, כמו בכל רמה. ברירת מחדל: כן.

---

## 12. Amendments to other specs and code docs (applied when accepted; not edited here)

| Spec / file | Section | Amendment |
|---|---|---|
| AUDIT-AXIS-DEPTH-2026-12-14 | §2 rows melodic, harmonic, transpose, sing, reading, pieces, memory | depth → full; in-level steps Y; KNOWN_EMPTY melodic@3, harmonic@3/4 filled by E-a; transpose sourced (§4.2); pieces@8 resolved (Q3) |
| SPECS-INDEX | — | add `piano-depth/E-ear-reading-repertoire.md` |
| subAreaLevels.ts KNOWN_EMPTY | `pieces@8` | drop (Q3); the content check is E10 |
| subAreaLevels.ts KNOWN_EMPTY | `memory@8` | keep the "no drill steps" note; the promotion filter reads ≥ 3 learnable L8 pieces as content present |
| CALIBRATION-PIANO-GRADES | §3.20 | add the college proficiency sources (§4.2); "no board" stays true |
| CALIBRATION-PIANO-GRADES | §3.23 | "required sub-area from L1" → credit L1–L7, required L8 ([A] 2026-12-11) |
| SPEC-REPERTOIRE-READING | §2.5 (a)–(b) | learned = one clean run at target ([A] 2026-12-13); "memorisation never a gate" → required at L8 ([A] 2026-12-11) |
| SPEC-SIGHT-READING-LADDER | §7 rows "Accents", "Dynamics" | soft → graded from L4 on MIDI (LBC R5); feature order §6.3 |
| SPEC-LEVELS-BY-COMBINATION | §3 R5 | "dynamics and articulation from L4" → articulation from L3 (SRL Q9), per Q1 |
| AUDIT-BY-EAR | §4.4 harmonic L0–L4 | LCME Keyboard Harmony sources; the H.i–H.iii sub-step order |
| AUDIT-BY-EAR | §4.4 transposition | source line (§4.2); T.i / T.ii and key-distance order |
| SPEC-PIANO-DEPTH | sections table | Group E file present |
| RepShelf.tsx header / `ladderOf` | — | rungs P1–P4 (§7.3) |
| piece/stages.ts header | stage 8 | "optional mark, never a gate" → "optional L1–L7, required at L8 (memory sub-area)" |
