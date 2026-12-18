# SPEC: Piano sub-area depth (v1.3, 2026-12-18)

Doc status: draft — v1.3 (2026-12-18): §6, the classical left hand in Solo (owner decision 7); v1.2 (2026-12-15): Q12 answered by the owner (the LH under an RH line in Solo credits Solo + the shared voicing / comp-rhythm vocabulary, never the Comping level; a bass line credits Solo + Time; STANDARDS v1.4 §13); v1.1 (2026-12-15) aligns with SPEC-SOLO-PIANO v0.4: Comping is jazz only (Q13 superseded), PD rags and stride scores are Repertoire examples, Q12 reopened as an owner question; v1, all six group sections written (A, B, C = SPEC-TIME-DEPTH, D, E, pedal = SPEC-PEDAL); the one compatibility matrix in SPEC-VARIATION-LOAD §18 with docs/piano-depth/matrix.json; the sections' amendments applied to their target specs; the owner approved all 20 section defaults on 2026-12-14 (TIME-DEPTH and PEDAL canonical, A / B / D / E approved drafts); 3 matrix questions open (2026-12-14)

The owner asked on 2026-12-14 that EVERY piano sub-area be specified as deeply as Touch, Time and Pedal:
- the level range;
- each level's difficulty steps inside the level;
- the combination with other axes;
- the link to classical and jazz pieces, the piece coach, improvisation and the variation engine (one unified engine).

## 1. Status (v1)

- **The sections.** All six are written on the 10-point template (§3). Each carries a level table, an in-level ladder for every level, measurement and feedback lines, pieces, serving, gaps, sources, tests and owner questions. On 2026-12-14 the owner approved every default of the 20 section questions (§5, Q1–Q20). SPEC-TIME-DEPTH and SPEC-PEDAL, where the spec-check has run, are canonical; the A, B, D and E sections are approved drafts.
- **The matrix.** The sections' six pairwise tables are merged into **one matrix**: 25 sub-areas and 15 variation axes, 780 cells, in SPEC-VARIATION-LOAD v1.1 §18. The same data is in `docs/piano-depth/matrix.json`, for `src/engine/drills/load.ts`.
  - The sections disagreed on **94 pairs**. **61** of them are substantive; the other 33 say the same credit rule in different words.
  - Each disagreement is listed in VL §18.5 and resolved to the stricter value [I], unless an owner rule decided it.
  - VL §18.7 lists the 10 differences from today's code.
- **The amendments.** Applied, each in its own section at the end of the target:
  - SPEC-VARIATIONS v2.1, SPEC-LEVELS-BY-COMBINATION v1.1, SPEC-VARIATION-STEPS v1.1, SPEC-PEDAL v1.1, SPEC-VARIATION-LOAD v1.1;
  - SPEC-PRACTICE-BY-SUBAREA v2.1, SPEC-REPERTOIRE-READING v1.1, SPEC-SIGHT-READING-LADDER v1.1, SPEC-DIAGNOSTIC-FEEDBACK v12.5, SPEC-AREA-MEASURE v1.4;
  - AUDIT-AXIS-DEPTH-2026-12-14, CALIBRATION-PIANO-GRADES and AUDIT-BY-EAR.
- **Not applied:**
  - D's **V-LH** piece variant. It conflicts with the owner's rule that a piece variant credits Touch or Time only (Q22).
  - T's **swing floor ♩90 → ♩60** for VAR §7. LBC's ♩60 is [I], and the matrix keeps the stricter ♩90 (Q21).
  - D's **pedal × improvisation** at L6. It is recorded as a proposal only; D itself keeps v1 at ✗ (Q23).
  - **SPECS-INDEX rows for the `piano-depth/*.md` files.** The index lists `docs/SPEC-*.md` only (`tests/specsIndex.test.ts`), so the files are named in this spec's row instead.
- **For the builder (code, not edited here; docs only):**
  - `subAreaLevels.ts` KNOWN_EMPTY:
    - drop `pieces@8` (E Q3);
    - keep the note on `memory@8`;
    - drop `pulse@*` and `subdivision@*` when TC3 lands;
    - drop `pedal@5/6` when P4 lands, and `pedal@8` after SPEC-PEDAL §5.4;
    - point each Touch cell to its fill step in B.
  - The `heads.ts` header: the US-law rule and no composed music (A §11.7).
  - `RepShelf.tsx` / `ladderOf`: rungs P1–P4 (E §7.3).
  - `piece/stages.ts` stage 8: optional at L1–L7, required at L8.
  - `touch.ts`: `shapeOf` and `hair` become one function with two named parameter sets (B M2).

## 2. Summary: every sub-area

"Ladder" = the in-level ladder is specified for every level of the range. The step ids are proposals; existing steps are marked in each section. "Gaps left" = what still needs content before the build (fills named in the section).

| Area | Sub-area | Range (first gate → last; beyond) | Ladder | Content gaps left | Section |
|---|---|---|---|---|---|
| Technique | scales | L0 → L8; beyond: 7.0 nps, 3rd / 6th apart (RCM L10) | yes | G-S0, G-S1a/b (re-tiers, Q2); G-S7 double 3rds 2 octaves (generator) | A §2 |
| Technique | arpeggios | L0 → L8; beyond: 5.46 nps, alternate-note forms | yes | none | A §3 |
| Technique | fingers | L0 → L8; beyond: Czerny Op. 740, Chopin études | yes | none (in-level order is [I]) | A §4 |
| Technique | hands | **L1** → L8; beyond: 5:4, 7:4 (credits Subdivision) | yes | **hands@1** (Q1: Beyer / Czerny PD + melody-free patterns) | A §5 |
| (axis) | `hand-split` | content tier ≥ 3 on block-chord items | yes | none; counts in K and B, never k_req | A §6 |
| Harmony | build | L0 → L8; beyond: diploma jazz colours [U] | yes | no `FIGURE_LINE` tag (REP §2.9 amended) | A §7 |
| Harmony | connect | L0 → L8; beyond: Coltrane / bebop (credit Lines / Vocabulary) | yes | **connect@1** (Q3); `k-gig-9…12` app-written heads must go | A §7 |
| Touch | dynamics | L0 → L8; beyond: 4-octave crescendo, poco a poco, k = 3 | yes | **dynamics@8** (`control-24`, `-25`); `control-15` terraced option | B §B1 |
| Touch | articulation | L0 → L8; beyond: staccatissimo HT at speed, k = 3 | yes | **@2** `control-22`, **@3** `control-23`; `control-26`, `-27` shapes | B §B2 |
| Touch | balance | **L1** → L8; beyond: three layers, inner-voice melody | yes | **@1, @2, @5–@8**: `control-28` options + PD sections (library check B §B3.8a first) | B §B3 |
| Touch | pedal | **L4** → L8 (L2–3 practice); beyond: pedal + 2 axes, flutter, sostenuto | yes | **@5, @6** (P4 steps); **@8** after the library check (SPEC-PEDAL §5.4) | SPEC-PEDAL |
| Time | pulse | L0 → L8; beyond: records | yes | **@0, @1** (tap-along player), **@3–@7** (P-steps), `bar2` / `bar4` click values | SPEC-TIME-DEPTH |
| Time | subdivision | **L2** → L8 | yes | **@3, @5, @7, @8** (S-steps; duplets in the renderer); 9/8 at L6 | SPEC-TIME-DEPTH |
| Time | oddmeter | **L6** → L8 | yes | 5/8 (O6.1); classical L6–7 odd meters | SPEC-TIME-DEPTH |
| Comping | comping | **L2** jazz / pop → L8 (no classical lane: Comping is jazz only, SOLO v0.4 §0); beyond: organ, substitutes, triad pairs | yes | L3 thin (C3.3, C3.4); classical accompaniment withdrawn (Q13 superseded; the material is Solo piano); montuno / Basie held [U] | D §D1 |
| Solo piano | lefthand | L0 → L8; beyond: stride at tempo, two-feel + 10ths | yes | LH under a PD melody at L0, L3 (`k-lh-18/19`); waltz bass; shell stride; ballad lane drill; PD rags / stride scores are Repertoire examples of the stride pattern, never Solo material (SOLO v0.4 §1.4) | D §D2 |
| Solo piano | melodychords | **L2** → L8; beyond: `k-tex-10…20`, planing | yes | PD heads verified: 0 served today; `k-tex` / `k-harm` source audit; L3 step `k-tex-21` | D §D3 |
| Improvisation | lines | L0 → L8; beyond: trading fours, Coltrane, outside, bebop ♩240+ | yes | RIL open items (I1, I2, I8, D1–D7, B11n), owned by RIL | D §D4 |
| Improvisation | vocabulary | **L2** → L8; beyond: Coltrane matrix, approach licks into every degree | yes | PBS §5.4 re-tiers; Bergonzi-type cells [U]; unverified Harris hidden | D §D5 |
| By ear | melodic | L0 → L8; beyond: chorus play-back, transcription | yes | **melodic@3** (generator parameters, E-a) | E §2 |
| By ear | harmonic | **L3** (credit L0–2) → L8; beyond: AABA, Coltrane changes | yes | **harmonic@3, @4** (`progEar.ts` rows, E-a) | E §3 |
| By ear | transpose | **L1** → L8; beyond: 12 keys, a chorus in a new key | yes | none | E §4 |
| By ear | sing | credit only, L0 → L8+ (never a gate) | yes | none | E §5 |
| Reading | reading | L0 → L8; beyond: changing meters, modulation, lead sheet with hits | yes | SRL §6 generator and notation build (R3–R6) | E §6 |
| Repertoire | pieces | L0 → L8; beyond: diploma pieces (records) | yes (P1–P4 rungs) | **pieces@8** is not a gap (52 pieces; Q3 of E); L4 thin (études cover it); step gaps L1-3, L4-1, L4-3 | E §7 |
| Repertoire | memory | credit L1–L7, **required L8**; beyond: a programme | yes | none (a run mode of pieces; no drill steps by design) | E §8 |

## 3. The template (every sub-area, same order)
1. **Range:** the first level that requires it, the last level, and beyond Level 8.
2. **Level table, L0 to L8 and beyond:** the axis's own grade (skills and content, sourced); the concurrent axes k (SPEC-LEVELS-BY-COMBINATION §2.2); the fast target and slow floor.
3. **The ladder inside each level:** ordered difficulty steps. Each step names what changes (scope, hands, tempo, density, an extra axis) and what opens the next step.
4. **Combination:** which variation axes combine with it, the conflicts, the load cost (SPEC-VARIATION-LOAD), and the improvisation constraints that use it. **Since v1, the one matrix in SPEC-VARIATION-LOAD §18 is the spec of record for every pair.**
5. **Measurement:** the measures and thresholds. Pass rules are frozen; new windows are logged only. One feedback line per miss, naming the measured value, the target and the next step.
6. **Pieces:** the classical (and jazz) repertoire that trains it, per level; piece variants that credit it; what the piece coach does with it.
7. **Where it is served:** By topic, By key (never piece variants), daily workout, Path, level test, rounds.
8. **Content gaps:** KNOWN_EMPTY cells, and how to fill them (verified theory only, public domain only, never composed music).
9. **Sources:** every row tagged [V] (source plus page) or [I].
10. **Tests and sims.**

## 4. Sections
| Group | Sub-areas | File |
|---|---|---|
| A | Technique: scales, arpeggios, fingers, hands (and the `hand-split` axis). Harmony & voicings: build, connect | `piano-depth/A-technique-harmony.md` (v1) |
| B | Touch: dynamics (with loud-shape, accent), articulation (with artic-shape), balance. Pedal → SPEC-PEDAL | `piano-depth/B-touch.md` (v0) |
| C | Time: pulse, subdivision, odd meters (with swing, click, place, slow) | `SPEC-TIME-DEPTH.md` (v1) |
| D | Comping; Solo piano: left-hand patterns, melody with chords; Improvisation: lines, vocabulary | `piano-depth/D-comping-solo-improv.md` (v1.1) |
| E | By ear: melodic, harmonic, transposition, sing; Sight-reading; Repertoire: pieces, memory | `piano-depth/E-ear-reading-repertoire.md` (v1) |
| Pedal | Touch · pedal and the `pedal` axis | `SPEC-PEDAL.md` (v1.1) |
| Matrix | every pair of the above | `SPEC-VARIATION-LOAD.md` §18; `piano-depth/matrix.json` |

## 5. Owner questions (every section's, in one list)

**Q1–Q20 answered 2026-12-14: the owner approved every default.** Q21 was already answered (♩60, LBC Q4). Q22–Q23 come from the matrix reconciliation; their defaults follow existing owner rules and apply.

**Group A: Technique and Harmony**
1. **Hands at Level 1 (now empty).** Fill it with (a) public-domain excerpts (Beyer Op. 101, Czerny Op. 599) and (b) melody-free generator patterns? **Default: both.**
   - עצמאות ידיים ברמה 1 ריקה: למלא בקטעים מנחלת הכלל (ביֵיר, צ׳רני) ובתבניות אצבע בלי מנגינה? ברירת מחדל: שניהם.
2. **Scales at Level 1.** Move the C-major 1-octave forms, hands together and contrary, to Level 1, as ABRSM Grade 1 asks? Other keys stay at Level 2. **Default: yes.**
   - סולמות ברמה 1: להעביר את דו מז׳ור בשתי ידיים ובתנועה נגדית, אוקטבה אחת, לרמה 1 כמו ב־<bdi>ABRSM</bdi>? ברירת מחדל: כן.
3. **Connecting chords at Level 1 (now empty).** Give "triads to the nearest inversion" a Level-1 form in C, G, F and D minor? **Default: yes.**
   - חיבור אקורדים ברמה 1 ריק: להוסיף משולשים להיפוך הקרוב ב־<bdi>C</bdi>, <bdi>G</bdi>, <bdi>F</bdi> ו־<bdi>D</bdi> מינור? ברירת מחדל: כן.

**Group B: Touch**

4. **Is the order inside a level a hard gate?** **Default:** hard for the **new** value only. One clean take at the start tempo opens the next value in its track. Mastered values are free.
   - האם הסדר בתוך הרמה מחייב? ברירת מחדל: כן, רק לערך החדש.
5. **Balance material.** Only the app's existing technical figures and public-domain pieces, with no generated tune? **Default: yes.**
   - איזון רק עם תבניות טכניות ויצירות בנחלת הכלל, בלי מנגינות שהלחנו? ברירת מחדל: כן.
6. **Reordering from data.** At the 2027-01-08 review, swap two neighbouring steps when the data says the earlier one is harder? **Default:** proposed at the review, applied only on your OK.
   - לשנות את סדר הצעדים לפי הנתונים בסקירה של <bdi>2027-01-08</bdi>? ברירת מחדל: רק באישורך.

**Group C: Time**

7. **Pulse Level 4** while "ahead / behind the beat" is still tested in the background. **Default:** Level 4 is met by "a pause, then back in tempo" plus the ♩50 slow record.
   - ברמה 4 של <bdi>Pulse</bdi>: לעבור עם "עצירה וחזרה לטמפו" ועם הטמפו האיטי <bdi>♩50</bdi>, עד שבדיקת "לפני/אחרי הפעמה" תסתיים (ברירת מחדל)?
8. **Tapping the beat along a piece the app plays (Levels 0–1)** counts for Pulse. **Default: yes.**
   - הקשה על הפעמה לצד יצירה שהאפליקציה מנגנת נספרת ל־<bdi>Pulse</bdi> ברמות 0–1 (ברירת מחדל)?
9. **16ths move from Level 2 to Level 3,** where ABRSM first asks for them. Your shown levels never fall. **Default: yes.**
   - להעביר את השש־עשריות מרמה 2 לרמה 3, כמו ב־<bdi>ABRSM</bdi> (ברירת מחדל: כן; הרמות שכבר הוצגו לא יורדות)?
10. **The new timing measures.** **Default:** they are named in the feedback and logged in the background only; the pass windows stay. You see the numbers after 10 Time sessions.
    - המדדים החדשים מופיעים רק במשוב ונרשמים ברקע; חלונות המעבר לא משתנים; אחרי 10 אימוני זמן תראה את המספרים (ברירת מחדל)?

**Group D: Comping, Solo piano, Improvisation**

11. **Improvisation rules at Levels 1–2.** **Default:** at Levels 1–2 the rule is the take's only rule. Two rules together come from Level 3.
    - ברמות 1–2 האילוץ הוא הכלל היחיד של הטייק (ברירת מחדל), ושני כללים יחד רק מרמה 3?
12. **Comp-and-solo credit (ANSWERED, owner 2026-12-15).** An LH accompaniment under an RH line (the comp-and-solo stages 6e, 7f, and the Solo Role of a jazz tune) credits **Solo piano** (a `solo:` record) plus the shared voicing / comp-rhythm vocabulary, **never the Comping level**; the Comping level rises only from two-hand takes. A bass line under the RH credits Solo + Time. See SPEC-STANDARDS-LIBRARY v1.4 §13.5, SPEC-SOLO-PIANO v0.5 §1.4.5.
    - בשלבי ליווי וסולו (יד שמאל מתחת לאלתור ביד ימין) הטייק עובר כשלב אלתור, ויד שמאל נרשמת ל־<bdi>Solo piano</bdi> ולא ל־<bdi>Comping</bdi> (ברירת מחדל מומלצת)?
13. **Comping in a classical focus (from Level 5).** **Superseded 2026-12-15** by the owner's definitions: Comping is jazz only and Classical has no Comping. The approved material (accompaniment patterns under the chords of public-domain melodies, no figured bass) is Solo piano realisation (SPEC-SOLO-PIANO v0.4 §3.3–§3.4, §5.4).
    - בוטל: אין <bdi>Comping</bdi> במסלול הקלאסי; דפוסי ליווי מתחת למנגינות ברשות הציבור שייכים ל־<bdi>Solo piano</bdi>.

**Group E: By ear, Reading, Repertoire**

14. **When printed marks count in sight-reading.** **Default:** both approved rules stay. Articulation counts from Level 3; dynamics and accents from Level 4; pedal from Level 6, on pedal keyboards only.
    - מתי סימני הביצוע בקריאה נבדקים: ארטיקולציה מרמה 3, דינמיקה ומבטאים מרמה 4, פדל מרמה 6. ברירת מחדל: כן.
15. **Memory at Level 8.** 3 pieces by heart, in 2 keys, one of them a Level 8 piece. **Default: yes.**
    - מהזיכרון ברמה 8: 3 יצירות בעל פה, ב־2 סולמות, אחת מהן ברמה 8. ברירת מחדל: כן.
16. **Pieces at Level 8 count as content.** The library has 52 of them, so Level 8 needs 3 learned pieces like every level. **Default: yes.**
    - ברמה 8 יש 52 יצירות בספרייה, ולכן גם ברמה 8 יידרשו 3 יצירות שנלמדו, כמו בכל רמה. ברירת מחדל: כן.

**Pedal**

17. **Level 7 on an on/off pedal.** Half pedal cannot be measured on a switch pedal. **Default:** waive the Level 7 pedal cell, as LBC already says.
    - ברמה 7 עם פדל הפעלה/כיבוי בלבד: לוותר על דרישת חצי הפדל (ברירת מחדל), או לבחון תחליף קשה יותר מרמה 6?
18. **Playing without pedal (finger legato)** credits Touch · Pedal from Level 4, as one of the level's records but never the only one. **Default: yes.**
    - נגינה בלי פדל (לגאטו באצבעות) נספרת ל־<bdi>Touch · Pedal</bdi> מרמה 4, אבל לא לבדה (ברירת מחדל)?
19. **Tighter windows for fast pedal changes.** **Default:** keep today's windows, log tighter ones in the background, and show you the numbers after 10 pedal sessions.
    - להשאיר את חלונות הזמן של היום, לרשום ברקע חלונות צרים יותר, ולהציג לך את המספרים אחרי 10 אימוני פדל (ברירת מחדל)?
20. **Una corda and sostenuto.** **Default:** una corda graded in reading and pieces from Level 7 when your piano sends it; sostenuto as practice only, beyond Level 8.
    - אונה קורדה נבדקת מרמה 7 בקריאה וביצירות; סוסטנוטו רק כתרגול מעבר לרמה 8 (ברירת מחדל)?

**Raised by the matrix (VL §18): open**

21. **The swing floor.** The app's rule never offers swing under ♩90. One spec proposed ♩60, which would allow slow swing on ballads and pieces. **Answered (2026-12-14): ♩60.** The owner already approved this in SPEC-LEVELS-BY-COMBINATION Q4 (swing feel may start as slow as ♩60, so a learned piece can start below its tempo). The ♩90 rule is superseded; the matrix and VAR §7 use ♩60.
    - רצפת הסווינג: להשאיר <bdi>♩90</bdi> (ברירת מחדל), או להוריד ל־<bdi>♩60</bdi> כדי לאפשר סווינג איטי בבלדות וביצירות?
22. **A left-hand variant on lead-sheet tunes (V-LH).** Your rule says a piece variant credits only Touch or Time. This variant would credit Solo piano · left hand. **Default: not offered;** left-hand patterns stay in their own drills. (Since SPEC-SOLO-PIANO v0.4 §5.4 a lead-sheet head over the player's own LH already writes a Solo record; this question is only whether a separate V-LH variant is offered.)
    - וריאציית יד שמאל על לחנים מגיליון מובילים: לפי הכלל שלך וריאציה של יצירה נזקפת רק ל־<bdi>Touch</bdi> או ל־<bdi>Time</bdi>. ברירת מחדל: לא להציע אותה.
23. **Pedal in improvisation** on the Level 6 ballad stages, graded against the chart's chords. **Default: not in the first version;** added later only with your OK.
    - פדל באלתור בשלבי הבלדה של רמה 6: ברירת מחדל: לא בגרסה הראשונה, ורק באישורך.

## 6. The classical left hand in Solo piano (owner decision 7, 2026-12-18)

SPEC-ETUDES §8.3 / §10 Q10: a classical learner progresses in Solo piano on classical material. The material comes from the standard accompaniment figures over the cadence engine's own progressions (`genClassicLH`; the voicing is `cadenceVoices`, shared with `genCadence`). There are no composed melodies. Hands together, the right hand holds the progression's own top voice.

Each step is one level, and the figure and the progression rise together. No board grades accompaniment figures, so the level comes from this grid. Each progression enters where ABRSM's cadence and chord requirements first place it. Every step plays in all 12 keys. The target is the shared nps ladder at the step's level, via `levelTempoOf`. Block chords and the waltz carry no nps, like blocked chords. All steps are tagged *classical*.

**Solo · bass** (single notes and octaves: the bass line is the part)

| Step | Level | Figure | Progressions | ♩ start→target |
|---|---|---|---|---|
| accomp-21 | 0 | bass in quarters | I–IV–V–I | 86→108 |
| accomp-22 | 1 | bass in quarters | cadential 6/4, major and minor | 96→120 |
| accomp-23 | 2 | drum bass, 8ths | cadential 6/4, major and minor | 53→66 |
| accomp-24 | 3 | drum bass, 8ths | the circle, ii6 | 65→81 |
| accomp-25 | 4 | broken octaves, 8ths | cadential 6/4, major and minor | 79→99 |
| accomp-26 | 5 | broken octaves, 8ths | the circle, V/V | 96→120 |
| accomp-27 | 6 | broken octaves, 8ths | deceptive, Neapolitan, augmented 6th | 115→144 |
| accomp-28 | 7 | broken octaves, 16ths | cadential 6/4; I–vi–IV–V6/4–V7–I (the RCM L9 cadence), major and minor | 64→80 |
| accomp-29 | 8 | broken octaves, 16ths | the rule of the octave (Fenaroli); the circle in minor | 71→89 |

**Solo · left-hand harmony** (chords and broken chords)

| Step | Level | Figure | Progressions | ♩ start→target |
|---|---|---|---|---|
| accomp-30 | 1 | block chords, quarters | I–IV–V–I | untimed |
| accomp-31 | 2 | block chords; waltz bass (3/4) | cadential 6/4, major and minor | untimed |
| accomp-32 | 3 | Alberti, 8ths | cadential 6/4, major and minor | 65→81 |
| accomp-33 | 4 | waltz bass (3/4) | the circle, major and minor | untimed |
| accomp-34 | 5 | broken chord 1-5-8-5, 8ths | ii6, V/V | 96→120 |
| accomp-35 | 6 | Alberti, 16ths | deceptive, the circle in minor | 58→72 |
| accomp-36 | 7 | arpeggiated 1-5-10-5, 8ths | I–vi–IV–V6/4–V7–I, major and minor | 127→159 |
| accomp-37 | 8 | Alberti, 16ths | Neapolitan, augmented 6th | 71→89 |

- **Credit.** The mixed figures (waltz, 1-5-8-5, 1-5-10-5: the bass has its own onset) also credit Solo · bass by their bass part (`ALSO_ROWS`). The cell `bass@7` is filled again, so it is no longer a known-empty cell.
- **Still empty.** Classical Solo · melody with chords has no step. Without a public-domain source, it would need composed melodies, which the rules forbid. The existing "no source" rule waives the cell.
- **Tests.** `tests/pianoCanonGaps.test.ts`: every step in 12 keys, chord tones only, the grid, the tiers, the sub-areas and the tags.
