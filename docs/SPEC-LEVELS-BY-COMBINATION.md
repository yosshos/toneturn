# SPEC — Levels by combination: every sub-area level = the axis's own grade × concurrent axes × two-sided tempo (v1.2, 2026-12-15)

Doc status: draft — v1.2 aligns the §4.9 amendment with SPEC-SOLO-PIANO v0.4 (comp-and-solo credit reopened, no classical Comping lane); v1.1 adds the piano-depth amendments (last section); v1, owner answered all 4 questions with the defaults and added the beyond-L8 combination records §13a (2026-12-14); the owner-approved change to the level definitions (2026-12-14): every level of every sub-area in every course gets three components (the axis's own grade, the number of other axes active in the same take, and a fast target with a slow floor), each row cited against ABRSM, Trinity and RCM technical work, sight-reading and performance requirements or marked [I]; the exact promotion rules that change (R1–R7) and everything kept; grading, feedback and load-weighted credit of a multi-axis take (one verdict per axis, conjunctive clean, lines by severity, a miss under load never lowers a skill proven alone); the two-way link between Repertoire and the other sub-areas (variants of learned pieces: offer, take, report, history, tempo record per piece per axis set; By key never serves them); migration code sites; L0 / L8 / monotonicity / independence sims; mockup `docs/mock-piece-variants.html`; spec-check round 1 applied; docs only, 4 owner questions (2026-12-14)

Docs only. This spec changes no app code.

**Why (owner, 2026-12-14).** A take that stacks axes is harder than each axis alone (memory `combination-load`). The syllabi raise two things together, level by level:
- the **grade of each axis**: loudness f/p → mf/mp → pp/ff; a crescendo over a line → within a bar; staccato slow → fast, then hands together; accents on the beat → every 3rd note against the meter;
- the **number of axes held at once**: Trinity asks one varied thing per scale at Grades 2–3, a dynamic **and** a touch from Grade 4, and a dynamic shape with a touch at Grades 7–8.

Today a sub-area's level reads only the item's content tier. Touch and Time cells are capped at T3 (SPEC-AREA-MEASURE §3.6–§3.7). No level asks for a combination or for slow control.

**Owner decisions, 2026-12-14** [A]:
- Rewrite the level tables now, from the syllabi. Do not wait for the owner's own data: he is one mid-level pianist and cannot supply L0 or L8 data. His data calibrates only things like the interaction cost.
- Use simulated learners for the levels he cannot test.
- Both things rise with level: each axis's own grade, and the number of concurrent axes. **The axis ladders are not moved earlier** (VAR §2.10 openings stand).
- Every area in every course is checked: keys first, then guitar, bass, drums, voice and Ear.
- **Repertoire too.** A learned piece can be replayed as a variation (staccato, legato, a crescendo every 4 bars, accents, slow and steady, swing feel, …). Such a variant credits Touch or Time, never Repertoire. It is offered only on learned pieces, and on the piece's own page (confirmed later the same day).
- **Cross-style feel is wanted.** This morning the owner played the Minuet in G with a swing feel before opening the app, and wished the app had proposed exactly that, with an adjusted tempo. Swing on a Baroque minuet, or straight 8ths on a swing tune, is a **feel exercise** that credits Time, never a claim about style. The soundness filter removes only variants that cannot work physically or notationally.
- **By key never serves piece variants** (§6.5).

**Legend.**
- [V-web] read in the syllabus PDF this session (2026-12-14), page given as the PDF page.
- [V-repo] verified earlier in a named repo doc or by existing code.
- [A] an owner decision (memory or spec).
- [I] an app judgement with no published source.
- **guess** marks a number with a calibration plan (§9.4).

**Reads with:**
- SPEC-VARIATIONS v2 (VAR): the axes, their openings and measures.
- SPEC-VARIATION-LOAD v1 (VL): K, B, the one-new rule, the combination tempo record, the slow axis.
- SPEC-VARIATION-STEPS v1 (VS): the step-down, time feel.
- SPEC-AREA-MEASURE v1.3 (AM): the one engine, the ladder, rounds.
- CALIBRATION-PIANO-GRADES (CAL): Level = Grade, the speeds and the content moves.
- RESEARCH-CONCURRENT-AXES-2026-12-14 (RCA) and RESEARCH-SLOW-TEMPO-2026-12-14 (RST).

---

## תקציר בעברית

- **מה משתנה:** כל רמה בכל תת־תחום מוגדרת משלושה רכיבים:
  - (א) הדרגה של הציר עצמו, למשל f/p, אחר כך mf/mp, אחר כך pp/ff;
  - (ב) כמה צירים נוספים פעילים באותו ביצוע;
  - (ג) טמפו דו־צדדי: יעד מהיר ורצפה איטית.
- **מקורות:** הטבלאות כתובות לפי הסילבוסים של ABRSM,‏ Trinity ו־RCM, רמה אחר רמה. כל מה שאין לו מקור מסומן [I].
- **מספר הצירים הנוספים הנדרש:** 0 ברמות 0–3, ‏1 ברמות 4–7, ‏2 ברמה 8. העוגנים: Trinity Grade 4 (עוצמה וגם מגע לכל סולם) ו־Grade 8 (עוצמה שונה בכל יד, יחד עם צורה וסימני מגע).
- **רצפה איטית:** נדרשת רק ב־Time. ב־Pulse מרמה 3 (♩60 → ♩40), וב־Subdivision מרמה 4.
- **Touch ו־Time עולים עד רמה 8:** בוטלה התקרה של רמה 3 בתאים.
- **שאר התחומים:** מרמה 4 תחום "מוכן" רק אם יש בו לפחות צירוף אחד שנשלט בטמפו שלו.
- **יצירות:** על יצירה שנלמדה מוצעת וריאציה בשורה אחת, למשל "נגנו אותה בתחושת סווינג · מתחילים ב־♩66".
  - הווריאציה מזכה את Touch או את Time, ולא את הרפרטואר.
  - הסטטוס "נלמדה" לא משתנה.
  - By key לעולם לא מגיש וריאציות של יצירות.
- **ביצוע עם כמה צירים:** לכל ציר יש ציון משלו.
  - הביצוע עובר רק כשהתווים, הטמפו וכל הצירים עומדים ביעד.
  - המשוב: שורה לכל ציר שהוחמץ, לפי חומרה, "נמדד מול יעד".
  - טעות תחת עומס לא מורידה מיומנות שהוכחה לבד.
- **4 שאלות** בסוף המסמך, לכל אחת ברירת מחדל.

---

## 0. Summary

1. **Three components per level** (§2), for each sub-area s and level L:
   - **(a) grade** g_s(L): the values of the sub-area's own axis that a take must hold at L, read from VAR §2.10's opening table (unchanged), plus the material scope (hands together, octaves) that the syllabi add at that grade;
   - **(b) concurrency** k_req(L): how many **other** variation axes must be active in the same take, each at a value the learner has mastered. Values: 0 at L0–3, 1 at L4–7, 2 at L8;
   - **(c) tempo, two-sided:**
     - a **fast target** F(L) for a combination take. It is the slower of ABRSM's and Trinity's grade speed: [1.8, 2.0, 2.2, 2.67, 3.33, 3.67, 4.0, 4.33, 4.67] nps on scale-like material, i.e. a ratio r(L) to the plain target of [1, 1, 1, 1, 1, 0.92, 0.83, 0.81, 0.80];
     - a **slow floor** S(L) (RST: ♩60 at L3 → ♩40 at L6–8), required only in Time.
2. **One function gives the level of a take** in its own sub-area (§2.4): `comboTier = min(gradeLevel, tempoLevel)`. Concurrency (b) is an area condition (`combo`, R3) in every area, Touch and Time included. It replaces three separate tier rules today: lens cell = min(host tier, 3); Time cells capped at T3; and VAR §8.3 `variantTier`.
3. **Promotion rules that change** (§3, §6A.2): R1 cell tier; R2 re-tier the Touch and Time steps; R3 a new `combo` condition from L4 in every area whose content can carry a variation; R4 a new `slow` condition in Time; R5 marks in sight-reading from L4; R6 Touch and Time round items; R7 a combination take is clean only when notes, tempo and every measured axis are met. **Kept:** the item pass rule, the 3 records / 2 keys ladder, rounds, retry, decay, first levels, the learned-piece rule, the axis openings, K and B.
4. **Every course and every sub-area** is covered (§4 keys, §5 guitar, bass, drums, voice, Ear). Each row says how (a), (b) and (c) apply, or why one does not.
5. **Repertoire ↔ sub-areas** (§6): a learned piece offers one variant on its page, chosen by the weakest Touch or Time axis, the least-used variant and the load budget.
   - Each variant is its own tempo record per piece per axis set: it starts below the learned tempo, and its ceiling is the learned tempo.
   - It credits only the axis's own sub-area. It never touches `rep.learned`, `plan.done` or the bar-progress state.
   - The piece screen shows the variant history with a legend.
   - By topic (Touch, Time) and the workout's Touch and Time share draw learned pieces as variation material. **By key never does** (test P2).
6. **A multi-axis take** (§6A):
   - one verdict per axis with its own threshold;
   - conjunctive clean;
   - feedback lines per missed axis, by severity, measured vs target;
   - credit per axis weighted by the learned load: a pass under load is stronger; a miss under load is weaker and never lowers a record proven alone;
   - the step-down removes the weakest axis.
7. **Sims** (§9): an L0 and an L8 simulated learner; monotonicity (no level easier than the one below); independence (only the documented, bounded couplings).

**Resolution gate (spec-check step 0).** `churn.py 7` (run 2026-12-14) reports DIMINISHING RETURNS on RECORD_MIN and RECORD_SHARE. This spec touches neither. It changes the level definitions by an explicit owner decision, not by intuition (memory `pass-rule-freeze`: "change one only on an owner decision").
- **Learner-facing delta:**
  - Touch and Time can now rise from L3 to L8 on cells, where today they stall at T3 except where a drill step exists.
  - From L4, every gated area needs one mastered combination.
    - **Work per area:** the base is clean at target; the combination climbs from about 0.6× to the fast test (VL §5: 5–8 clean takes over 2–3 sessions); then 2 sessions to master it.
    - **Per area:** about 2–4 sessions.
    - **Across areas:** in parallel, because the variation share runs in every module's sessions. That is about 3–5 extra sessions per level from L4 for a typical learner (red team #18).
    - **For an expert** clean on the first take: 2 sessions per level (VL §5.4), so T4's bound is today's + 3.
  - Time · pulse needs one slow record from L3: 2 sessions.
- **Cost:** ≈ 30 agent-hours, ≈ 14 test files (§8, §9).
- **Safety net:** the promotion round at t (AM §4), spaced review, and levels never fall (AM §2.6). A wrong k or floor delays a shown number; it never lowers one.

---

## 1. Syllabus anchors (one table; rows below cite its cells)

**Sources read this session [V-web]:**
- **ABRSM:** *Piano Practical Grades 2025 & 2026* (abrsm.org PDF). Technical work p.14–15, 21–45; sight-reading p.17; performance criteria p.58–61; memory p.13.
  - Speeds are "a general guide" (p.15).
  - Scales are legato unless staccato is stated (p.14).
  - **No dynamic is set for scales at any grade.**
- **Trinity:** *Piano syllabus from 2023*, online edition Feb 2026 (resource 9079). Rules p.79; technical work p.97–122; sight-reading p.80–81; performance criteria p.73, 76, 90–91.
  - Tempos are minimums.
  - **Dynamic and touch are set per scale.**
- **RCM:** *Piano Syllabus 2022*. Technical tests p.7–71; sight-reading p.9–71; memory marks p.5.
  - Tempos are minimums (p.7).
  - **No dynamics in the technical tests.**
- **Trinity Rock & Pop 2018** (Drums 7898, Bass 7897, Guitar 7899, Vocals 7901) and **Trinity Classical Guitar 2020** (8862), for §5.

**Grade codes.** A cell is cited as `<board><grade>-<kind>`. Boards: A = ABRSM, T = Trinity, R = RCM. Kinds: T = technical work, S = sight-reading. G0 = ABRSM/Trinity Initial = RCM Prep A/B. Example: `T4-T` = Trinity Grade 4 technical work.

| G | A·T (ABRSM technical) | A·S (ABRSM sight-reading, cumulative) | T·T (Trinity technical) | T·S (Trinity sight-reading, cumulative) | R·T (RCM technical) | R·S (RCM sight-reading) |
|---|---|---|---|---|---|---|
| 0 | HS, 1 octave or a 5th; contrary C; ♩54; legato (p.21) | 4–6 bars; 4/4, 2/4; C, Dm; HS 5-finger; legato and staccato; f, p | ♩60, **mf**, legato, HS (p.97) | C; 2/4; p, f; moderato | Prep A: five-finger **legato and staccato**, HS ♩100 crotchets; Prep B ♩60 8ths (p.9, 14) | two 4-note melodies, HS (p.9) |
| 1 | HT 1 octave mixed with HS; ♩60 (p.24) | 3/4; G, F, Am; **slurs, accents; mf, mp; hairpins** | ♩70, mf, legato, HS; broken chords ♩.=50 mf (p.100–101) | G, Am; 4/4; mf | 2 octaves HS, contrary HT; ♩69 8ths (p.19) | 4 bars, 4/4 (p.20) |
| 2 | HT, HS and contrary; chromatic; ♩66 (p.27) | **HT**; ties; D, Em, Gm; **pp** | ♩80, **"f or p"**, legato, HT 2 octaves (p.103–104) | Am with G♯; 3/4; ties; allegretto | ♩80 (p.25) | 4 bars (p.26) |
| 3 | ♩80 (p.30) | ≤ 8 bars; 3/8; 2-note chords; semiquavers | ♩90, f or p, legato, HT; arpeggios ♩70 mf HS (p.106–107) | Dm; quavers; **mp**; andante; **slurs** | ♩80 8ths HT (p.31) | 4 bars HT (p.32) |
| 4 | ♩100 (p.33) | c. 8 bars; 6/8; anacrusis; pause; **tenuto** | ♩100, f or p, **legato or staccato** (first), HT; arpeggios ♩80 f or p (p.109–110) | D, Em; dotted crotchet; **hairpins; staccato, accents** | ♩92 8ths; arpeggios ♩72 (p.38) | 4 bars, 3/4 and 4/4 (p.39) |
| 5 | 𝅗𝅥60; **first staccato item (HS)** (p.36) | 8–12 bars; **syncopation**; slowing at the end; **ff** | ♩110, f or p, legato or staccato, HT; arpeggios ♩90 **HT** (p.112–113) | 6/8; dotted quaver / semiquaver; rit., rall., accel.; **simple pedalling**; modulation | ♩104 8ths; arpeggios ♩80 (p.45) | 8 bars; 6/8; ≤ 2♯/♭; lead-sheet option (p.46) |
| 6 | 𝅗𝅥72; 4 octaves HT; **legato or staccato at the examiner's choice** (p.39) | 12–16 bars; 9/8, 5/8, 5/4; **triplets; right pedal** | ♩120, **"f or mf or p"**, legato or staccato, 4 octaves HT; C major in 3rds ♩60 (p.115–116) | F♯, Cm; **pedalling needed, not always marked**; compulsory G6–8 (p.80) | ♩60 16ths (p.53) | 8 bars; 2/4–6/8; ≤ 3♯/♭ (p.54) |
| 7 | 𝅗𝅥80; a 3rd apart; **legato and staccato 3rds HS** (𝅗𝅥46 / 54) (p.42) | 16–20 bars; 7/8, 7/4; **tempo changes**; una corda | ♩130, f / mf / p **or cresc./dim. p–f–p** (first), legato or staccato; E major in 3rds ♩70 (p.118–119) | E, A♭; 9/8; any common terms; **pedalling essential** | ♩76 16ths; arpeggios ♩60 16ths (p.61) | 8–12 bars; ≤ 3♯/♭ (p.62) |
| 8 | 𝅗𝅥88; a 6th apart; **staccato 6ths HS** (𝅗𝅥54) (p.45) | c. 1 page; 12/8; spread chords; ornaments; accel. | ♩140, as G7; 3rds ♩80 mf (p.121–122) | B, D♭, G♯m, B♭m; 2/2, **changing time; duplets, triplets; ff and pp; different dynamics in each hand; tenuto** | 4 octaves ♩88 16ths; arpeggios ♩69 16ths (p.70) | 8–12 bars; ≤ 4♯/♭; upbeat (p.71) |

**Performance requirements (every grade)** [V-web]:

| Board | Pieces | Memory | What the criteria name |
|---|---|---|---|
| ABRSM | 3 (p.18 on) | optional, no marks (p.13) | pieces: "sustained, effective tempo", "fluent, with flexibility where appropriate" (p.60); scales: "fluent and rhythmic", "musically shaped" (p.61) |
| Trinity | 3; G6–8 one from each group (p.97 on) | optional, no extra marks (p.76) | fluency and accuracy ("a stable pulse"), technical facility, communication and interpretation (7 + 7 + 8 of 22 marks, p.90–91) |
| RCM | by level | 2 marks a piece Prep–L8; −1 a piece read at L9–10 (p.5) | — |

A piece asks for **every marked element at once at every grade**: performance is concurrency by nature. That is why Repertoire keeps its own judge (REP §7) and why piece variants credit other sub-areas (§6).

**Not found in any board** [V-web]:
- a slow or maximum tempo for technical work;
- accents in technical work;
- swing in piano technical work.

So the slow floor (§2.3) and the accent ladder above G1 are [I] or rest on RST and VAR. The "slow" condition is limited to Time (§3, Q2).

**A sourced interaction cost.** Trinity, which tests a dynamic and a touch together, sets lower tempos than ABRSM's plain speeds from G5:

| | G5 | G6 | G7 | G8 |
|---|---|---|---|---|
| Ratio (Trinity ÷ ABRSM) | 3.67 / 4.0 = 0.92 | 4.0 / 4.8 = 0.83 | 4.33 / 5.33 = 0.81 | 4.67 / 5.87 = 0.80 |

**This is not an interaction cost** (red team #22):
- Trinity's tempos are minimums and ABRSM's are a guide;
- Trinity is the faster board at G0–3 while still setting a dynamic.

So the ratio is used only for what it is: the slower of two boards' published tempos for that grade, i.e. F (§2.3). The interaction cost is learned from takes (VL §6), never read from this table.

---

## 2. The three components

### 2.1 (a) The axis's own grade

- **g_s(L)** is the set of values of the sub-area's own axis, and of its material scope, that a take must hold to count at L. The set is **cumulative**: every value opened at or below L counts at L only if it carries L's scope.
- **The value column** is VAR §2.10, unchanged. The axis ladders are not moved earlier [A].
- **The scope column** (hands together, octaves, one hand vs two, segment length) is added from §1 per row.
- **`gradeLevel(take)`** is the highest L whose g_s(L) the take's own value and material scope satisfy.
- For sub-areas whose own demand is the **material** (Technique, Harmony, Comping, Solo, Improvisation, By ear, Sight-reading, Repertoire), g_s(L) is the existing content ladder (CAL §3, AUDIT-BY-EAR, stage ladders, the catalogue), unchanged. `gradeLevel` is then the item's content tier.

### 2.2 (b) Concurrent axes

**k** counts the **variation axes** in the take (VAR §2, VS Part B) **other than the axis the record is filed for** (the credited axis). Another axis of the same sub-area or area counts: `loud` with `accent`, `swing` with a thinned `click`. This matters for areas with no sub-areas (guitar, bass, drums; red team B4).
- **At L8 the k = 2 others come from 2 different VAR slots** (§3.1 there), so `p` + `beat-1` (one loudness slot and one emphasis slot) count but two loudness values cannot (red team #23).
- An axis that a grade row builds in (dynamics L8 "with a hand balance", pedal L8 "under a loud-shape with a balance") **is** one of the k others, never on top of them. Pedal L8 is therefore 3 axes, within K.
- The notes, the key and the base tempo are not axes (RCA).
- Hands together and octaves are material scope, part of (a).
- For a material-owned sub-area, every variation axis in the take counts toward k.

**Each counted axis must be at a value the learner has mastered** (VL §5.4), at any opening level. Any value will do: `p` (L0) counts at L8. This keeps the areas independent (§9.3). Otherwise Technique L8 would demand Touch L8.

| L | k_req | Anchor |
|---|---|---|
| 0–3 | 0 | T0-T to T3-T: one set dynamic, legato fixed (Initial–G1 mf only; G2–3 "f or p") |
| 4–7 | 1 | T4-T: "f or p" **and** "legato or staccato" per scale, hands together; T5-T arpeggios the same; A6-T legato or staccato at the examiner's choice, HT; T7-T a cresc./dim. shape **with** legato or staccato |
| 8 | 2 | T8-S: "different dynamics in each hand" alongside cresc./dim. and tenuto marks; T8-T the shape with a touch at ♩140. The count of 2 at L8 only is [I]; RCA's ceiling (3–4 at the top) allows it |

**`concLevel(take)`** is the highest L with k_req(L) ≤ the take's k counted under these rules.

**Fits the count cap.** The own axis plus k_req stays ≤ K (VL §4.1) whenever the weakest credited area reaches the bound stated in §9.3:
- 1 axis at L0–3;
- 2 axes at L4–7 within K = 2 from W 3;
- 3 axes at L8 within K = 3 from W 4.

For a material-owned sub-area, the take holds k_req axes: 1 from L4 within K(0) = 1, and 2 at L8 within K = 2 from W 3. Test T1 pins it.

### 2.3 (c) Tempo, two-sided

**Fast target.** A combination take counts at L only when its tempo is high enough:
- **Single-line material** (scales, arpeggios, five-finger figures, lines): the material's content tier must be ≥ L − 2 (the same floor as textured material; red team #11: an L8 take on a five-finger figure is refused), and the take's notes per second must be ≥ **F(L)** = the slower of ABRSM's guide (`BENCH_NPS`, stages.ts:93, = ABRSM Grade L) and Trinity's minimum (§1):

  | L | 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 |
  |---|---|---|---|---|---|---|---|---|---|
  | ABRSM plain (`BENCH_NPS`) | 1.8 | 2.0 | 2.2 | 2.67 | 3.33 | 4.0 | 4.8 | 5.33 | 5.87 |
  | Trinity with dynamic and touch | 2.0 | 2.33 | 2.67 | 3.0 | 3.33 | 3.67 | 4.0 | 4.33 | 4.67 |
  | **F(L)** | 1.8 | 2.0 | 2.2 | 2.67 | 3.33 | 3.67 | 4.0 | 4.33 | 4.67 |
  | **r(L)** = F ÷ plain | 1 | 1 | 1 | 1 | 1 | 0.92 | 0.83 | 0.81 | 0.80 |

  - Arpeggios use F × 0.78 (CAL §5.1 item 7).
  - Double 3rds and 6ths use their own board tempos (A7-T 𝅗𝅥46 / 54, T6-T ♩60, T7-T ♩70, T8-T ♩80). That is a slower F, as the boards set.
- **Textured material** (chords, voicings, comping, two-hand textures, pieces) of content tier m: the take's tempo must be ≥ **target(m) × F(L) ÷ BENCH(m)**, with L ≤ m + 2. The demand rises with L, because F rises (red team B3: a plain "r(L) × target" falls with L and is not monotone). Without the m + 2 bound an L0 chord could carry an L8 balance [I, **guess** 2]. For m = L this is r(L) × the target.
- **The timing row** a record at L is judged by is AM §3.2's row for **L**, not the material's tier (red team #11).
- **`tempoLevel(take)`** is the highest L whose fast condition the take meets.

**Slow floor** S(L), from RST and VL §9.3, unchanged:
- none at L0–2;
- ♩60 at L3;
- ♩50 at L4–5;
- ♩40 at L6;
- ♩40 at L7–8 (♩36 on ballad material);
- never a beat longer than 1.7 s.

It is a **separate record**, never folded into a fast take: one hard thing at a time (VL §9.5). It is required only where §3 R4 says (Time); elsewhere a slow take is practice credit (VL §9.6, Q2).

### 2.4 The level of a take: `comboTier`

```
comboTier(take, s) = min(gradeLevel(take, s), tempoLevel(take))      // the tier of a record
combo(t) condition  = ≥ 1 mastered combination with concLevel ≥ t     // (b), R3, every area
```

**(b) is a condition on the area, not a cap on each record** (red team B2). If concurrency capped every record, every existing single-axis Touch or Time step (control-17…21, k-pedal-3, k-odd) would fall to ≤ L3, and Pedal and Odd meters would lose all their gating content. So:
- a record's tier is grade × tempo;
- from L4, an area (Touch and Time included) is ready only with one **mastered combination** at concLevel ≥ t (R3).

That is the same rule as in every other area.

- It is a pure function in the new `src/engine/levelReq.ts` (§8). It reads `expr.ts` rows for (a), VL's mastered flags for (b), and `BENCH_NPS` plus `COMBO_NPS` for (c).
- For a material-owned sub-area's **plain** take (no axes), `comboTier` is not used. The plain drill pass keeps `contentTierOf` and the frozen pass rule (AM §2.1). (b) and (c) enter only through the `combo` condition (R3).
- For Touch and Time, `comboTier` is the tier of the **cell entry** a met axis writes (VAR §5.2), and of a Touch or Time drill step's demand (R2: grade and tempo only, so no step loses its tier for being single-axis).

### 2.5 Monotonic by construction

For every sub-area, from L to L + 1:
- g_s(L) ⊆ g_s(L + 1): a higher level's value set contains the lower one's or a harder scope;
- k_req, F and the material floor are non-decreasing;
- S is non-increasing (slower is harder).

A record at tier ≥ t counts at t (AM §2.3 "at tiers ≥ lo"), so a take that counts at L + 1 counts at L even when the scopes are not literal subsets (L7 3rds one hand vs L6 scales hands together: the L7 record still counts at L6; red team #10). No level is easier than the one below it. T1 asserts this over the table, and T5 asserts it on learner behaviour.

---

## 3. Promotion rules: what changes, exactly

The ladder of AM §2.3 stands:
1. ≥ 3 records at ≥ lo of the range, one at exactly t;
2. 2 keys in keyed areas;
3. the area's condition;
4. the round in a later session.

**What changes is how a record's tier is read, plus three new conditions:**

| # | Rule | Where today | After |
|---|---|---|---|
| **R1** | Tier of a Touch or Time **cell entry** | lens cell = min(host tier, 3) (AM §3.7); Time cells T2–T3 only, "never above T3" (AM §3.6); VAR §8.3 `variantTier` = axisTier + densityBonus | `comboTier` (§2.4: grade × tempo). **The T3 cap is removed**: Touch and Time cells count up to L8. `densityBonus` is deleted, because (c) replaces it. Cells are AM §2.1's **cell pass** path, not drill passes: `entryCounts` and `fullClick` (axisRank.ts:31, 107; credit.ts:86) keep excluding lens takes from **drill** passes and are not changed (red team #5). The cell id gains the tier per entry, `cell:<axis>:<value>:<baseFamily>:<tier>`. For the ≥ 3 records rule, the distinct units are VAR §9's supply units (axis value × base family), not click values (red team #7) |
| **R2** | Tier of a Touch or Time **drill step** (`control`, `k-pedal`, `k-rhythm`, `k-odd`, `k-vocab-1/10`, Touch rows of `advanced`, `k-indep`) | `contentTierOf` from the content tables | the step's **grade × tempo** (no concurrency cap, §2.4), written once into the content tier overrides (one re-tier pass, §8 M3). A step whose grade or tempo reads lower than its tier today moves down (example: `control-13` cresc. across a scale one hand reads L2, not its scale's tier). No step moves down for being single-axis |
| **R3** | New area condition **`combo`** (AM §2.2 gains `'combo'`) | none | **From t ≥ 4**, an area (a keys sub-area) is ready at t only if **≥ 1 combination item** meets all of: (1) it is on a base of content tier ≥ t − 2 in that area (Touch and Time: the record is at `comboTier` ≥ t); (2) it holds ≥ k_req(t) axes beyond the credited one (§2.2); (3) it is **mastered** (VL §5.4: clean in 2 sessions); (4) **the clean takes that master it** meet the fast test of §2.3 at t (one tempo test, red team #25). **Touch and Time sub-areas included** (red team #14). **Applies to:** keys Technique (per sub-area: scales, arpeggios, fingers, hands), Harmony · connect, Comping, Solo piano (both sub-areas), Improvisation (both); every Touch and Time sub-area; guitar Time, Comping and Improvisation; bass Time & groove, Lines and Improvisation; drums Rudiments, Grooves and Fills & form. **Waived** (like `band`) when no k_req(t)-axis combination is offerable on any available item **on this learner's input** (keyed on axes and input, not on items; red team B4). **Mic learners on keys:** waived for Technique, Harmony, Solo and Comping, because Touch is not measured and requiring a Time partner would couple Technique to Time (red team #13). A waived condition shows nothing. **Ceiling (owner 2026-12-22):** in a Touch or Time sub-area the combination is asked only up to the highest level a built value can count at there, read from the value table (`comboTop`; today Balance 3, Articulation 6, Dynamics 7, Pulse 6, Subdivision 5). Above it the level's own steps are enough, beside the combination of that highest level, so no level that asks one is ever jumped. A value that later counts higher raises the ceiling by itself. Material-owned areas have no ceiling: any axis counts there |
| **R4** | New area condition **`slow`** | none (VL §9.6: "practice and cell evidence, not a gate") | **Time · pulse from t ≥ 3**, **Time · subdivision from t ≥ 4** (keys; guitar Time; bass Time & groove; drums Grooves): ≥ 1 slow record at S(t) or slower, on material of content tier ≥ t − 2 (red team #17), clean by VL §9.4 (onset error relative to the beat, reaction taps < 30 %, evenness, drift; from t ≥ 4 the 8th subdivision measured) and mastered (2 sessions). Mic: measured (onsets), as VL §9.4. **The slow value for S(t) opens one level ahead**, at working level ≥ t − 1 of the sub-area being gated (Pulse for Pulse, Subdivision for Subdivision), like AM §2.7's offer ceiling. Otherwise the floor would open only at the level it gates, a deadlock (red team B1). This amends VL §9.3's opening |
| **R5** | **Sight-reading** marks from L4 | marks drawn, graded only in pieces from L4 (REP §7) | a fresh reading passage at L carries ≥ k_SR(L) mark kinds (§4.10). On MIDI from L4, a reading take is clean only when the marked dynamics and articulation are met (the REP §7 judge rule, extended to reading). Mic: marks are not measured; notes and time only, as today. **`FRESH_PASS` is unchanged; R5 changes what counts as clean in a reading take** (red team #19). Marks are graded only:
- dynamics, once the device's velocity map is calibrated (REP §2.8 `velMap`);
- pedal, once the device has a pedal flag;
- never tenuto (drawn, not measured, VAR §2.9). |
| **R6** | **Rounds** of Touch and Time | cold takes of 3 passed exercises (AM §4); VAR §7 "a round of the base's area: never varied" | a Touch or Time round at t draws mastered combination items with `comboTier` ≥ t (and, for Pulse and Subdivision, one slow record at S(t)). VAR §7's rule still holds for every other area: a Technique round plays its items plain |
| **R8** | Diagnostic redirect (§6A.3) | — | a take that confidently matches another value writes that value's cell entry under R1, as a normal take (owner rule 2026-11-29); never a pass of the asked value (red team #20) |
| **R7** | Clean for a combination take | see §6A.2 | notes ∧ tempo ∧ every measured active axis (§6A.2) |

**What does not change** (frozen or owner-approved, restated so nothing drifts):
- `itemPass`, RECORD_MIN, RECORD_SHARE and the 3-check pass (ladder.ts); `FRESH_PASS`; the verdict function and AM §3.2's clean table.
- AM §2.3 items 1–2, the round kinds and sizes, the retry wait `retryWait(k)`, refresh after 60 days, **levels never fall**.
- `SUB_AREAS.first` and `firstClassical` (subAreas.ts:70–100): no first level moves.
- The rule that every gating sub-area must rise ([A] 2026-12-11).
- The learned-piece rule: one continuous run ≥ target at ≥ 95 % (memory `piece-learned-95`); the Repertoire `character` condition; Ear readiness (PM §3.2).
- A variation take never passes its base (VAR §5.3).
- VAR §2.10 openings; VL's K, B, one-new rule, `COMBO_START`, the ceiling and the mastered rule (whose flag R3 and R4 now read).
- The level test and placement: no combinations; they set the entry ceiling only (VS §2.7).

**Existing learners.** Shown levels and high-waters stay (AM §2.6). Readiness above the current level is computed by the new rules from the first read. Stored cell entries without the new `k` / `nps` fields keep their stored tier, capped at 3 as before: no gain and no loss.

---

## 4. Keys, sub-area by sub-area

**How to read the tables:**
- **(a)** lists what is **new** at that level (cumulative).
- **(b)** is k_req.
- **(c)** gives the fast target (nps on single-line material, or "×r" for textured material at r(L)) and the slow floor (— = not required).
- **Anchors** cite §1 cells; [I] marks app judgement.
- KNOWN_EMPTY cells (subAreaLevels.ts:46) stay waived until content exists (SPEC-PRACTICE-BY-SUBAREA Q15). Variant supply never counts as content for that check (VAR §5.3, test X5).

### 4.1 Touch · dynamics (first L0; own axes `loud`, `loud-shape`, `accent`)

| L | (a) new grade | (b) | (c) fast / slow | Anchors |
|---|---|---|---|---|
| 0 | one level held, `p` or `f`, five-finger or 1-octave line; accent `beat-1` | 0 | 1.8 / — | A0-S f, p; T0-T mf; R·S "metric accentuation" (p.7) |
| 1 | `mp`, `mf`; cresc / dim over 1–2 bars (≥ 6 notes); accents `every-2`, `every-4`, `beats-13` | 0 | 2.0 / — | A1-S mf, mp, hairpins, accents |
| 2 | `pp`; cresc / dim / hairpin over a ≥ 4-bar line, one hand; `terraced`; accents `beats-24`, `beat-4`, group / slur firsts, turning notes | 0 | 2.2 / — | A2-S pp; T2-T f or p on HT scales; line-length shapes and the L2 accents [I] (VAR) |
| 3 | a set level held **hands together** over 2 octaves; `offbeats` | 0 | 2.67 / — | T3-T f or p HT ♩90; T3-S mp; offbeats [I] |
| 4 | cross-accents (`every-3` against 2 or 4, `every-4` against 3); `sfz`; `arch` per phrase | 1 | 3.33 / — | T4-T dynamic + touch per scale; T4-S hairpins, accents; cross-accents, sfz and arch [I] |
| 5 | `ff` | 1 | 3.67 / — | A5-S ff; T5-T ♩110 |
| 6 | three levels on request (`f` / `mf` / `p`, adjacent bands apart, AM §3.7 row 6–8); `332`, `every-5` against 4 | 1 | 4.0 / — | T6-T "f or mf or p" ♩120; groupings [I] |
| 7 | hairpin p–f–p over a whole scale, hands together, 4 octaves | 1 | 4.33 / — | T7-T cresc./dim. p–f–p ♩130 |
| 8 | `pp` and `ff` in one passage; a shape with a hand balance (a different level per hand) | 2 | 4.67 / — | T8-S ff and pp, different dynamics in each hand; T8-T ♩140 |

### 4.2 Touch · articulation (first L0; own axes `artic`, `artic-shape`)

| L | (a) new grade | (b) | (c) | Anchors |
|---|---|---|---|---|
| 0 | legato vs staccato on a five-finger figure | 0 | 1.8 / — | R0-T legato and staccato pentascales; A0-S legato and staccato |
| 1 | legato and staccato on a one-octave line, each hand (scope growth; written slurs are read, not an axis value; `slur-first` stays an L2 accent value, so no ladder moves earlier, red team #9) | 0 | 2.0 / — | A1-S slurs; T1-T 1 octave |
| 2 | held notes against moving notes; ties (length precision) | 0 | 2.2 / — | A2-S ties; KNOWN_EMPTY `articulation@2` (waived) |
| 3 | slurs and staccato mixed in one line | 0 | 2.67 / — | T3-S slurs; KNOWN_EMPTY `articulation@3` |
| 4 | `staccato` on scales and arpeggios, **one hand** (VAR, not moved earlier); `split` | 1 | 3.33 / — | T4-T legato or staccato (HT at Trinity; one hand kept from VAR §2.10); `split` [I] |
| 5 | `portato`; `to-stac`, `to-legato` (≥ 9 notes) | 1 | 3.67 / — | A5-T first staccato item HS; portato and shapes [I] |
| 6 | staccato scales **hands together**, 4 octaves; `staccatissimo` | 1 | 4.0 / — | A6-T legato or staccato at the examiner's choice HT; T6-T; staccatissimo [I] |
| 7 | staccato **double 3rds**, one hand | 1 | A7-T 𝅗𝅥54 / — | A7-T legato and staccato 3rds |
| 8 | staccato **double 6ths**, one hand; tenuto read on the page (drawn, VAR §2.9 holds its measure) | 2 | A8-T 𝅗𝅥54 / — | A8-T staccato 6ths; T8-S tenuto |

### 4.3 Touch · balance (first L1; own axis `balance`; textured material, (c) = ×r on the material target)

| L | (a) new grade | (b) | (c) | Anchors |
|---|---|---|---|---|
| 0 | not a gate (credit only below `first`) | — | — | subAreas.ts `first` 1 |
| 1 | `rh-over`: melody over a quieter left hand, hands together | 0 | ×1 / — | T0-T exercise group 1 "tone, balance and voicing" from Initial (p.79) |
| 2 | `rh-over` over a held accompaniment | 0 | ×1 / — | KNOWN_EMPTY `balance@2` |
| 3 | `lh-over`; `top` voice of a chord louder | 0 | ×1 / — | Trinity G3 exercise (VAR §2.10 anchor); `top` [I] |
| 4 | melody over an Alberti bass | 1 | ×1 / — | CAL §3.6 |
| 5 | as L4 at the L5 material floor | 1 | ×0.92 / — | Trinity G5 exercise group 1; built, §4.3a |
| 6 | voicing inside one hand (top of a right-hand chord over its inner notes) | 1 | ×0.83 / — | CAL §3.6 [I]; Trinity G6 exercise group 1; built, §4.3a |
| 7 | as L6 with a `loud-shape` | 1 | ×0.81 / — | Trinity G7 exercise group 1; built, §4.3a |
| 8 | a different level per hand inside a shape | 2 | ×0.80 / — | T8-S different dynamics in each hand |

#### 4.3a Built 2026-12-22 (owner): balance L5–L8 and dynamics L8, a classical and a jazz form per level

Every step: the `control` family, all 12 keys, the existing voicing goal (balance) or terraced goal (dynamics), MIDI only. `KNOWN_EMPTY` loses balance@5–8 and dynamics@8.

| Level | Classical | Jazz | Source |
|---|---|---|---|
| balance 5 | `control-35`: held melody notes over an Alberti bass in 16ths; the openings of Mozart K. 545 and Kuhlau Op. 20 No. 1 | `control-36`: a swung line over quiet rootless voicings | Trinity 2023, Grade 5 exercises, group 1 "tone, balance and voicing" [V-web]. Jazz: Hal Galper, *Comping* (Aebersold): the chords sit a little under the group's volume [V-web] |
| balance 6 | `control-37`: the scale on top of 6/3 chords, each hand and together; phrases of Chopin Op. 28 No. 20 and Schubert D. 935 No. 2 | `control-38`: four-note blocks under the 6th-diminished scale; ii–V–I with the melody on top and the root in the left hand | Trinity Grade 6, same group [V-web]; M. Spanswick, *Voicing: 5 tips*: the top note of a chord firmer than the rest [V-web]. Jazz: Galper: a voicing harmonizes its top note [V-web]; **no jazz source found that asks for the top note louder: that part is the general piano rule [I]** |
| balance 7 | `control-39`: the same with a crescendo up and a diminuendo down; Chopin's last phrase with his own crescendo | `control-40`: locked hands, the top voice growing and falling | Trinity Grade 7, same group, and T7-T (scales with cresc. / dim.) [V-web]. Jazz: the texture (Buckner, Shearing: melody on top, doubled an octave below) [V-web]; **the shape on it [I]** |
| balance 8 | `control-25` (both tracks): a scale hands together, one hand growing and falling, the other at p | `control-41`: a swung line growing and falling over a walking bass at p | T8-S "different dynamics for RH and LH", p. 81 [V-web]. Jazz: the texture (left-hand walking bass under a line: Dave McKenna, T. G. Cleary, UVM) [V-web]; **no source found that says how loud the bass is: the demand is Trinity's [I]** |
| dynamics 8 | `control-24` (both tracks): four octaves hands together, ff up, pp down, to ♩140 in 8ths | `control-42`: the same on the dominant (Mixolydian) and the bebop dominant scale | T8-S "ff and pp", p. 81; T8-T ♩140 [V-web]. Jazz: the same demand on the jazz dominant scales [I] |

**Measures.** Nothing new is graded by a second grader; the one touch measure (`touch.ts`) reads two more things, with the limits it already had:
- the leading line's crescendo and diminuendo when it carries a hairpin (`leadShapeOf`: the scale's own halves, `half`);
- the level of a hand that only accompanies when it is written (`softHandOf`: the even level's band, ≥ 85 % of the notes, and creep).

**How a balance drill is written** (2026-12-22): never an accent on every leading note. One hand over the other: a dynamic for each staff (mf over p; mp under a hairpin) and the hairpin on the leading staff only. A melody inside a hand's chords: no mark on the notes, one direction at the start ("Bring out the top voice"). One rule for every balance step (`leadMarks.ts`).

**Jazz rows accepted (owner 2026-12-22):** the jazz forms of balance 6–8 and dynamics 8 stand as our own combination of a sourced texture and Trinity's demand; they keep their [I] mark.

**One form per track:** Touch stays shared (S). A step whose own row names one track is no supply for the other track's level or level test (`tracks.ts offeredInTrack`), because no list shows it there; its passes count for everyone.

**Rule R3 changed (owner 2026-12-22):** see §3. By practice alone Touch had stopped at Level 3, because no combination counts for Balance above 3, for Articulation above 6 or for Dynamics above 7.

### 4.4 Touch · pedal (first L4; own axis `pedal`; MIDI with a device pedal only)

| L | (a) new grade | (b) | (c) | Anchors |
|---|---|---|---|---|
| 0–3 | not a gate (practice: `control-10`, `k-pedal-1`) | — | — | subAreas.ts `first` 4 |
| 4 | legato pedal, changed after each new harmony | 1 | ×1 / — | T5-S simple pedalling; A6-S right pedal; CAL §3.8 |
| 5 | changes twice a bar | 1 | ×0.92 / — | T5-S; KNOWN_EMPTY `pedal@5` |
| 6 | pedal where the score has no mark (harmony detected, `harmonyChanges`) | 1 | ×0.83 / — | T6-S "pedalling needed but not always marked"; KNOWN_EMPTY `pedal@6` |
| 7 | half pedal, only where the device sends continuous CC64 (else waived) | 1 | ×0.81 / — | T7-S "pedalling essential"; CAL move `k-pedal-3` → L7 |
| 8 | pedal under a `loud-shape` with a `balance` | 2 | ×0.80 / — | T8-S; KNOWN_EMPTY `pedal@8` |

`pedal` never combines with `artic` (VAR §3.3), so its other axes are loudness, balance or Time axes.

### 4.5 Time · pulse (first L0; own axes `click`, `place`, `slow`)

| L | (a) new grade (click density; drift over click-free bars) | (b) | (c) fast / **slow** | Anchors |
|---|---|---|---|---|
| 0 | every beat clicked, steady over 4 bars | 0 | 1.8 / — | aural "clap the pulse" A0 and T0 (CAL §3.9); T0-S moderato |
| 1 | every beat, 8 bars, no drift | 0 | 2.0 / — | A1 "strong beat" (CAL §3.9) |
| 2 | every beat; rests counted (re-entry on time) (SPEC-TIME-DEPTH); `24` on swung material as practice | 0 | 2.2 / — | ABRSM Jazz G1–2 clap on the last beat / beat 2 (CAL §3.9) |
| 3 | click on 2 & 4 (1 & 3 in straight styles) | 0 | 2.67 / **♩60** | [A] sparse-click ladder (SPEC-CONTENT-GAPS default, memory `skills-holes-plan`); RST |
| 4 | a pause, then a tempo (A4-S) (SPEC-TIME-DEPTH); `place` ahead / behind against the baseline (VS §10) once it leaves shadow (SPEC-TIME-DEPTH Q1) | 1 | 3.33 / **♩50** | A4-S pause; VS §10.1 [A]; RST |
| 5 | click on 1 only; slowing at the end (written rit.) (SPEC-TIME-DEPTH) | 1 | 3.67 / **♩50** | [A] 1-only at T5; A5-S |
| 6 | as L5; the slow record at ♩40 with every beat, then `24`; `gap` at ♩72 or faster (SPEC-TIME-DEPTH) | 1 | 4.0 / **♩40** | RST; London (1.5 s felt-beat limit) |
| 7 | click every 2 bars (new `click` value `bar2`, VAR §2.8 amendment; red team #8); tempo changes inside a passage (A7-S) (SPEC-TIME-DEPTH) | 1 | 4.33 / **♩40** (ballads ♩36) | [A] every 2 bars at T7 |
| 8 | click every 4 bars (new value `bar4`) | 2 | 4.67 / **♩40** (ballads ♩36) | [A] every 4 bars at T8 |

- Never `one` or `gap` at ♩40 or slower, and never more than 3 s between clicks on a slow take (VL §9.5).
- In-level ladders, drill steps for every cell and the beyond-L8 row: SPEC-TIME-DEPTH v1 §2.1, §3.
- The slow record and the sparse-click record are separate takes.

### 4.6 Time · subdivision (first L2; own axes `swing` and the rhythm of the material)

| L | (a) new grade | (b) | (c) fast / **slow** | Anchors |
|---|---|---|---|---|
| 0–1 | not a gate (`triplet` swing is practice at L1) | — | — | `first` 2 |
| 2 | 8ths, dotted rhythms, ties; `triplet` swing (VAR opens it at L1 as practice; it counts from L2, the sub-area's first level; red team #16) | 0 | 2.2 / — | A2-S (CAL §3.10) |
| 3 | semiquaver patterns; 3/8; `light` swing | 0 | 2.67 / — | A3-S semiquavers, 3/8; KNOWN_EMPTY `subdivision@3` |
| 4 | 6/8 and anacrusis; the slow record shows 8ths | 1 | 3.33 / **♩50 with 8ths** | A4-S 6/8, anacrusis; RST subdivision |
| 5 | syncopation; triplets; `heavy` swing (slow material) | 1 | 3.67 / **♩50** | A5-S syncopation; T5-S dotted quaver / semiquaver; CAL triplets → L5 |
| 6 | triplets against duplets; hemiola; compound 9/8 (3+3+3) (SPEC-TIME-DEPTH) | 1 | 4.0 / **♩40** | A6-S triplets, 9/8; CAL hemiola → L6 |
| 7 | rit. / a tempo inside a passage, the subdivision kept | 1 | 4.33 / **♩40** | A7-S tempo changes; T5-S rit., accel. |
| 8 | duplets and triplets mixed; 2/2; 12/8 (changing time moves to Odd meters L8 (SPEC-TIME-DEPTH)) | 2 | 4.67 / **♩36–40** | T8-S duplets, triplets, changing time; A8-S 12/8 |

### 4.7 Time · odd meters (first L6)

| L | (a) | (b) | (c) | Anchors |
|---|---|---|---|---|
| 0–5 | not a gate (practice) | — | — | `first` 6 (CAL §8.5) |
| 6 | 5/4, 5/8, 9/8 | 1 | 4.0 / — | A6-S |
| 7 | 7/8, 7/4 | 1 | 4.33 / — | A7-S |
| 8 | changing meters, a constant 8th (5/8 ↔ 6/8 ↔ 7/8; the 9/8 cycle) | 2 | 4.67 / — | T8-S changing time |

- In-level ladders and drill steps for Subdivision and Odd meters: SPEC-TIME-DEPTH v1 §2.2–§2.3, §3; `k-rhythm-1` option 2 (16ths) re-tiers to L3 (A3-S).
- **No slow floor here** [I]: slow control is measured in Pulse. An odd meter at ♩40 adds no distinct demand that any source names.
- Odd meters refuse `click` thinning and `swing` (not `thinnable`), so their other axes are Touch axes, or none on the mic. Where none fits, R3 is waived.

### 4.8 Technique: scales, arpeggios, fingers, hands

- **(a)** The CAL §3.1–§3.4 ladders, unchanged; content tiers as built.
- **(b)** Via **R3** from L4. The combination's axes are Touch or Time values the learner has mastered (any level):

  | L | 4 | 5 | 6 | 7 | 8 |
  |---|---|---|---|---|---|
  | k_req | 1 | 1 | 1 | 1 | 2 |

  - **Scales and arpeggios:** T4-T and T5-T ("f or p" with "legato or staccato" on every scale and arpeggio), A6-T, T7-T, T8-T.
  - **Fingers:** Trinity exercise group 3 (finger and wrist) carries its dynamics in the exercise books, not in the syllabus [V-web p.79], so the count is [I].
  - **Hands:** no board tests independence as such (CAL §3.4); [I].
- **(c)** Fast: the plain drill pass keeps `BENCH_NPS` (ABRSM). The combination's ceiling must reach r(t) × the item's target. Slow: — . No board sets a slow tempo for technical work [V-web], and slow is a learning aid there (Chang, RST).

### 4.9 Harmony, Comping, Solo piano, Improvisation

| Sub-area | (a) | (b) | (c) | Why / anchors |
|---|---|---|---|---|
| Harmony · build | CAL §3.12, unchanged | **n/a** | own target; slow — | Building from a symbol is recall at tempo. The only natural extra axis is `balance top`, which is Touch · balance's own evidence: requiring it here would count one skill twice [I] |
| Harmony · connect | CAL §3.13 | R3 from L4: `balance top`, `pedal legato` or a Time axis | ×r; slow — | ABRSM Jazz Performance G6–8 "comping voicing" at tempo with a band (CAL §2 [V-repo]); the count is [I] |
| Comping | CAL §3.14 | R3 from L4, plus the existing `band` condition | tune target ×r; ballad comping at the Pulse slow floor may be one of the 3 records (L7–8), not required | ABRSM Jazz G4 feels (swing / rock / Latin) and Jazz Performance G6–8 (CAL §3.17–3.18 [V-repo]); count [I] |
| Solo · left hand | CAL §3.15 | R3 from L4: `balance rh-over` or a `loud-shape` | ×r; slow — (ballad long notes are content) | Trinity "communication and interpretation" (p.90–91) and ABRSM "musically shaped" (p.61) ask for shaped textures; count [I] |
| Solo · melody with chords | CAL §3.16 | R3 from L4: `balance rh-over` (melody over chords) | ×r; slow — | as above; RCM lead-sheet option L5 (p.46) |
| Improvisation · lines, vocabulary | the stage ladders (SPEC-PRACTICE-BY-SUBAREA §5) | R3 from L4. Axes beyond the rule count, inside K's improvisation column (rule only to L2, rule + 1 from L3, rule + 2 from L6). The unseen-block round from L4 holds k_req axes too | the stage tempo; slow — | ABRSM Jazz G4 "swing / rock / Latin feels" (CAL §3.18 [V-repo]); Trinity improvisation stimulus grows by grade (T·S p.80–81, CAL §3.18); count [I] |

### 4.10 By ear, Sight-reading, Repertoire

| Sub-area | (a) | (b) | (c) | Why |
|---|---|---|---|---|
| By ear · melodic, harmonic, transposition | AUDIT-BY-EAR ladders, unchanged | **n/a** | the phrase's heard tempo (the slowed-hearing −1 rule, AM §3.4); slow — | ABRSM aural and RCM playback present phrase content only [V-repo CAL §3.19]. An added expression axis would grade Touch inside By ear [I]. The phrase's own complexity is the grade |
| By ear · sing | — | — | — | never gates (subAreas.ts `gates: false`) |
| Sight-reading | the cumulative parameters of A·S, T·S and R·S (§1), as CAL §5.3 builds them | **R5**: concurrency is inside the passage. Mark kinds required per passage, k_SR: L0 1 (f/p or staccato); L1–3 2 (+ slurs / accents / hairpins); L4–6 3 (+ tenuto, staccato with accents, pedal); L7–8 4 (+ tempo change). Graded from L4 on MIDI | reading targets 1.3–3.2 nps, unchanged (no board sets one, CAL §3.21); slow — | k_SR follows the cumulative lists (A1-S adds slurs, accents, mf / mp and hairpins together; T4-S staccato and accents; T5-S pedalling and tempo terms; A7-S tempo changes) |
| Repertoire · pieces | the piece's catalogue level | **n/a for the piece pass**: the score's own marks are its concurrency, judged as written (REP §7). Added axes are **variants** and credit Touch or Time (§6) | the piece target (the learned rule, frozen); slow — (a slow-steady variant credits Pulse) | performance asks every marked element at once at every grade (§1) |
| Repertoire · from memory | a run mode; required at L8 | n/a | n/a | memory is a condition of the run, not an axis |

---

## 5. The other courses

Areas come from `AREA_MAP` (areaMap.ts:76–121). Guitar, bass and drums have no sub-areas yet (AM §3.3), so each row is an area.

### 5.1 Guitar

| Area | (a) | (b) | (c) | Anchors / why |
|---|---|---|---|---|
| Technique | existing ladder, `GUITAR_BENCH_NPS` (stages.ts:97) | **n/a** | unchanged; slow — | Trinity Classical Guitar asks **mf at every grade**, with apoyando or tirando at the candidate's choice to G5 and both from G6 [V-web p.96–121]: the stroke is grade (a), and no concurrent expression axis exists. Guitar has no Touch area, and the mic cannot grade dynamics (VAR §5.3) |
| Time | time families + click ladder; swung 8ths from L3 | R3 from L4, with Time axes only (`swing`, `click`, `slow`) | ×r / **Pulse slow floor (R4)** | Trinity Rock & Pop Guitar: swung quavers in playback and improvising at G3 [V-web]; count [I] |
| Harmony | existing | n/a (as keys build) | unchanged | — |
| Comping | existing | R3 from L4 (a Time axis) | ×r | [I] |
| Chord-melody | `opens-later` | n/a until it opens | — | SM §4.5 |
| Improvisation | stages | R3 from L4 (Time axes) | stage tempo | as keys |
| By ear | existing | n/a | as keys | as keys |
| Sight-reading | existing | marks not graded on the mic (R5 applies only on MIDI) | unchanged | AM §2.8 |
| Repertoire | existing | n/a for the pass; **variants = Time axes only** (swing feel, slow, click), credit guitar Time | piece target | §6 |

### 5.2 Bass

| Area | (a) | (b) | (c) | Anchors / why |
|---|---|---|---|---|
| Technique | `BASS_BENCH_NPS` (RSL) | n/a | unchanged | Trinity Rock & Pop keeps technical focus in the songbooks, not the syllabus [V-web]: nothing to anchor a concurrency on |
| Time & groove | existing; swung 8ths from L3 | R3 from L4 (`swing`, `click`, `place`, `slow`) | ×r / **Pulse slow floor (R4)** | Trinity Rock & Pop Bass playback: p / f G1; mp / mf, staccato / legato, cresc. / dim. G3; swung quavers G3 [V-web]. Bass has no Touch area, so these dynamics are not credited (VAR §5.3) |
| Lines & harmony | existing | R3 from L4 (a Time & groove axis) | ×r | [I] |
| Improvisation | existing | R3 from L4 | stage tempo | as keys |
| By ear, Sight-reading | existing | n/a / mic as guitar | unchanged | — |
| Repertoire | uncounted on bass ([A] 2026-12-11) | n/a | n/a | no variants until it counts |

### 5.3 Drums (owner tests on a MIDI e-kit, memory `drums-tested-on-ekit`)

| Area | (a) | (b) | (c) | Anchors / why |
|---|---|---|---|---|
| Rudiments | existing ladder; dynamic grade from Trinity Rock & Pop Drums songs: mp / mf / f (Initial); p, hairpins, accents (G1); subito (G2); pp, ff, marcato (G3); any (G4) | the common k_req from L4 (own axes `loud`, `loud-shape`, `accent`, VAR §5.3) | unchanged / — | [V-web Drums p.37–41, 62–63]. Drum songs already combine dynamics and accents from G1, but they are pieces; technical work is the analogue used here (as piano), so the common table holds [I] |
| Grooves | existing | R3 from L4 (`swing`, `click`, `place`, `slow`, ghost-note dynamics held) | ×r / **Pulse slow floor (R4)** | Drum songs span ♩60–130 (Initial), ♩60–160 (G1), ♩50–160 (G2), "full range" from G3 [V-web p.37–41]: a cross-check that slow grooves belong from G2–G3; floors as RST |
| Coordination | existing | n/a | unchanged | the limbs are the content; another axis would duplicate Rudiments or Grooves [I] |
| Fills & form | existing | R3 from L4 (an accent or dynamic shape on the fill) | ×r | [I] |
| By ear, Sight-reading | existing | n/a / R5 on MIDI (dynamics and accents marked) | unchanged | Trinity Rock & Pop playback dynamics row (G1–G7) [V-web] |

### 5.4 Voice

| Area | (a) | (b) | (c) | Why |
|---|---|---|---|---|
| Expression & control | its own levels (`v-dyn`, `v-artic`); cross-checked with Trinity Rock & Pop Vocals playback: p / f (G1), accents (G2), mp / mf (G3), cresc. / dim. (G4), pp / ff / sfz (G5), tenuto / subito (G6), any (G7) [V-web] | **n/a in v1**: no voice variation axis exists (VAR §5.3), and AGC-gated takes do not count (AM §2.8). When a voice axis is built, the common table applies | n/a: sung items are graded on loose timing ([A] `singing-timing-first`) | — |
| Pitch, Range & agility, Harmony | existing | n/a (no axis) | n/a | — |
| Time | existing | n/a in v1 | n/a: slow sung time is not graded tighter than the loose rule [A] | — |
| Sight-reading | existing | marks not measured (mic) | unchanged | AM §2.8 |
| Improvisation (scat) | gated | n/a | — | SM §2.6 |
| Repertoire | uncounted | n/a | n/a | [A] 2026-12-11 |

### 5.5 Ear

All 6 Ear areas: (a) the `EAR_TIER` ladders, unchanged. (b) and (c) **n/a**:
- a quiz answer has no performed axis;
- the compound question (e.g. a chord's quality and its inversion) is already a content tier;
- Ear Rhythm's dictation tempo is part of the item's grade.

The Ear readiness test (PM §3.2) is unchanged.

---

## 6. Repertoire ↔ the other sub-areas (the two-way link)

### 6.1 Rules

1. **Learned pieces only.** A variant is offered only on a piece with `rep.learned`: one continuous whole run ≥ target at ≥ 95 % ([A] `piece-learned-95`).
2. **Practice variant, never a performance.** It credits only the sub-area of each met axis (VAR §5.2), one cell entry per met axis at `comboTier`. It never writes a Repertoire pass, a `rep:` record, a `xfer:` record or a From-memory run ([A] `skills-holes-plan`).
3. **Cold only for the area it adds a demand to** ([A]). A variant take is cold for an axis's cell when that cell id had no take in 2 h (`COLD_GAP_MS`, VAR §8.2).
4. **A variant may override the written marks**, because it is declared as an exercise ("all staccato" on a legato minuet). VAR §7 rule 2 ("a score mark wins") still holds for span variants inside the coach and for every Repertoire run.
5. **Feel variants across style are wanted** ([A] the owner's Minuet example). Swing on a straight piece, or straight 8ths on a swing tune, is labelled a **feel exercise**. It credits Time · subdivision. The copy never says "Baroque swing" or "jazz version", and never presents it as interpretation.

### 6.2 The variant catalogue and the soundness filter

**Variants** (each one VAR axis value, or two once the load allows):

| Id | What | Axis value | Credits |
|---|---|---|---|
| V-stac | all staccato | `artic staccato` | Touch · articulation |
| V-leg | all legato | `artic legato` | Touch · articulation |
| V-cresc4 | a crescendo every 4 bars, back to the start level each time | `loud-shape cresc`, 4-bar segments | Touch · dynamics |
| V-echo | echo: each phrase's repeat a step softer | `loud-shape terraced` | Touch · dynamics |
| V-acc | accents on beat 1 (or the meter's strong beats) | `accent beat-1` / `beats-13` | Touch · dynamics |
| V-bal | melody louder than the accompaniment | `balance rh-over` / `lh-over` | Touch · balance |
| V-slow | slow and steady at the slow floor | `slow` | Time · pulse (+ subdivision, VL §9.6) |
| V-swing | swing feel | `swing triplet` / `light` | Time · subdivision |
| V-straight | straight 8ths on a swing tune | `swing straight` as an asked value | Time · subdivision |
| V-click | sparse click (2 & 4) | `click 24` | Time · pulse |
| V-behind | ahead / behind the beat, on a piece played in a feel (owner 2026-12-14; matrix pieces × place △L4) | `place behind` (target 40 ms, ±30 ms, the shared window of `placement.ts`) | Time · pulse |
| V-ped | pedal with each harmony | `pedal legato` | Touch · pedal |

**The soundness filter removes only what cannot work, physically or notationally** (coordinator's rule 2026-12-14). Each refusal names its reason:

| Refused | Reason (rule) |
|---|---|
| a gradient over < 6 notes or < 2 beats (V-cresc4 on a sparse segment) | VAR §2.2 minimum length |
| staccato with the sustain pedal held (V-stac + V-ped; V-stac in bars whose written pedal holds through) | VAR §3.3: the pedal hides note-off |
| staccato on a tied note or a note longer than a beat | the length cannot be shortened against a tie, and r is undefined on a held note [I]: those notes keep their value, the rest go staccato |
| legato on repeated same-pitch notes | one key cannot overlap itself: those notes are exempt |
| swing with no running 8ths (8th pairs on < 3 beats in one hand) | `measureSwing` returns null (VAR §2.8) |
| slow on a piece with a tempo map, fermatas or rubato only | VL §9.3 material scope; its "`thinnable`-style" is read as **constant meter, any time signature** (3/4 included). `thinnable`'s 4/4 limit is for click thinning only (VL §9.3 amendment; red team #17) |
| sparse click on anything but steady 4/4 | `thinnable` (coach.ts:241) |
| V-behind on a piece with no feel (classical, rubato or flexible timing), under Level 4 of Time · pulse, with no MIDI, or above ♩220 | matrix pieces × place △L4; placement is read on MIDI onsets against the learner's own baseline (VS §10.2); `pieceHasFeel`, `behindVariant` in `pieceVariants.ts` |
| pedal on running stepwise lines with no harmony change, or with no device pedal | VAR §2.7 |

**The swing tempo floor.** VAR §2.8 never offers swing under ♩90 (a v1 choice, [I]). This spec lowers it to **♩60** [I], for every material:
- Friberg & Sundström 2002 report swing ratios *larger* at slow tempi [V-web abstract, VAR §2.8], so slow swing is real;
- the floor stays inside the felt-beat range (RST, London);
- without it, the owner's Minuet example could not start below the learned tempo.

`heavy` stays ≤ ♩120.

### 6.3 Which variants suit which piece style

✓ sound; **feel** = sound as a feel exercise (cross-style, §6.1 rule 5); ✗ refused by §6.2 (reason in brackets); ~ only on some sections.

| Style (example) | stac | leg | cresc4 | echo | acc | bal | slow | swing | straight | click | ped |
|---|---|---|---|---|---|---|---|---|---|---|---|
| Baroque dance, 2 voices (Minuet in G, BWV Anh. 114) | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | **feel** (running 8ths) | — | ✗ (3/4) | ✗ (stepwise lines) |
| Baroque counterpoint (Invention 8) | ✓ | ✓ | ✓ | ✓ | ✓ | ~ (subject entries) | ✓ | ~ **feel** (only 8th sections; 16ths ✗) | — | ✗ unless 4/4 | ✗ |
| Classical sonatina (Clementi Op. 36/1) | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ (Alberti) | ✓ | ~ **feel** (8th passages) | — | ✓ (4/4) | ~ (harmony changes) |
| Romantic lyrical (Für Elise) | ~ (held bass keeps its value) | ✓ | ✓ | ✓ | ✓ | ✓ | ✗ (rit., fermatas) | ✗ (16ths in 3/8) | — | ✗ | ✓ (device pedal) |
| Chorale, 4 parts | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ (top voice) | ✓ | ✗ (no running 8ths) | — | ✓ (4/4) | ✓ |
| Swing tune (lead sheet) | ✓ | ✓ | ✓ | ✓ | ✓ (2 & 4) | ✓ | ✓ (ballad ♩36–40) | — | **feel** | ✓ | ✓ |
| Latin / pop straight-8 tune | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | **feel** | — | ✓ | ✓ |

V-behind (not a column above): ✓ on the swing-tune and Latin / pop rows, ✗ on every classical row (their time is the score's, or rubato).

The table is data in `pieceVariants.ts`, computed per piece from its notes (tests P3). Style rows only illustrate; the filter never reads a style label.

### 6.4 Piece → sub-areas: the offer on a learned piece's page

**Where.**
- On the piece page (`src/ui/Pieces.tsx` / `PieceDone.tsx`, the learned state), under the learned line and above "what next", sits **one card line**: the variant's name, its start tempo and a Play button.
- Two quiet links go with it:
  - **Another**: up to 3 candidates in the ranked order;
  - **Not now**: hidden for the rest of the session, back next session.
- It is never forced, never shown before the piece is learned, and never during a coach run or between its takes.

**Which one** (`pieceVariantOffer(piece, profile, items)`, pure):
1. **Candidates:**
   - every variant the §6.2 filter keeps for this piece;
   - opened for the learner by VL §2 (the working level of the credited sub-area ≥ the value's opening);
   - within K (VL §4.1) and B, with μ = 0 (a learned piece is at its target);
   - at most one new value per take (VL §4.3).
2. **Order:**
   1. the learner's **weakest Touch or Time axis** (lowest measured share, `axisWeak`, VAR §4; ties go to the credited sub-area with the lowest working level, then to the sub-area holding back the next level per the B7a gap helper);
   2. the **least-used** variant on this piece, then across pieces (`axisUse`);
   3. the load budget: the cheapest combination that still holds the chosen axis.
3. **One combination at a time.** A two-axis variant appears only when both values are mastered except at most one.

**Copy.** One line, ≤ 44 characters in English, tested in Hebrew for fit (memory `text-fits-buttons`):
- en: "Play it in swing feel · ♩66 start"
- he: "בתחושת סווינג · מתחילים ב־♩66" (the Play button "נגנו" carries the verb; the tempo in `<bdi dir="ltr">`)

Under it, one small line: "A feel exercise for Time · Subdivision. The piece stays learned." / "תרגיל תחושה עבור Time · Subdivision. היצירה נשארת נלמדת." The area names stay English inside `<bdi>`.

**The variant take screen:**
- **Header:** the piece title, then the combination line in the accent colour: **"Minuet in G · swing feel · ♩66 start"**, plus the tempo chip.
- **The material** is one **section** that fits one screen (A section first, e.g. bars 1–8 / 1–16 by layout); the whole piece comes once the section is clean at its ceiling. This follows memory `exercise-fits-one-screen`.
- **The variant's marks are drawn on the staff** by the one renderer: the swing sign over the first system, staccato dots, hairpins, accents, the slow-steady 8th beat marks. A legend sits under the staff, as VAR §6.2.
- **One goal line:** "Swing the 8ths: long–short" / "שמיניות בסווינג: ארוך–קצר".
- **Count-in and click, as every timed take** (memory `timing-cue-always`).
- Ornaments are played as learned or left out. They are not graded in a variant [I].

**The report** (after the take, one line per axis, memory `never-bare-not-yet`):
- **Met:** "Swing held: long 8ths at 64% of the beat (aim 62–72%). Counts for Time · Subdivision."
- **Missed:** "Swing: long 8ths at 55% of the beat, aim 62% or more." and the count-in follows (memory `practice-feedback-short`).
- **Notes:** a note slip names the bar ("Bar 6: F♯ missed") but never sends the learner to a spot-fix. A learned piece is never pulled back to weak bars ([A] `piece-learned-one-run`).
- **The piece's status line stays** "Learned" with its date. No Repertoire number moves, and nothing is shown as lost.

### 6.5 Sub-areas → pieces

- **By topic, Touch or Time sub-area** (VL §7, `share: 'focus'`): learned pieces' sections join the drill bases as comfortable material (μ = 0). At most 1 base in 3 is a piece section [I, **guess**], so drills stay the spine and pieces add music.
- **The daily workout:** inside its Touch or Time share only, the same rule.
- **By key: never.** By key serves only material of the key itself: scales, arpeggios, chords and licks in the key. This holds **even when a learned piece is in the session's key** ([A] 2026-12-14). Test P2.
- **Never:** level tests, placement, promotion rounds (R6 draws drill combination items only), cold checks, the piece coach's own run, Encore, games.
- **The piece-page offer** (§6.4) is the third entry, confirmed by the owner on 2026-12-14.

### 6.6 The piece screen shows the variant history

A **"Variants" row** on the learned piece's page shows one mark per variant the learner has played on this piece:
- **Glyphs:** the swing sign, the staccato dot, the hairpin, the accent wedge, the metronome mark for slow.
- **Each mark has two states:**
  - **filled:** clean at its ceiling in 2 sessions (VL §5.4, mastered);
  - **ring:** played, not yet clean at its ceiling.
- **A legend under the row** names every glyph and both states (memory `symbol-legend`).
- **Only played variants are shown.** With none played, the row is absent and the offer card stands alone. There are never empty slots or zeros (memory `no-discouraging-zeros`).
- **Example line** under the marks: "Played in: swing · staccato" / "נוגנה ב: סווינג · סטקטו".

### 6.7 The engine: one record per piece per axis set

- **Id:** a **`pv:`** prefix (piece variant, never `rep:`), then the piece key, the section and the sorted VAR §8.1 suffixes, e.g. `pv:anh114#b1-16:x-swing-triplet`. A `rep:`-keyed reader can therefore never count it (red team #15). Same axis set, same record. The section is part of the material.
- **Credit route:** `creditOf` (credit.ts:100–103) maps a piece-page variant take to the expression axes' cells (VAR §5.2 routing), never to the `piece` credit (M18).
- **Grade and tier:** a variant's record tier is its value's grade level (§4), capped by the material floor: the piece's catalogue level + 2. A variant on an L1 Minuet counts up to L3 at most (red team #16). The score's written marks are never counted in k: only variation axes are.
- **Start:** VL §5.1 `comboStart`, with v_b = the learned run's tempo, capped at the target (a piece is never pushed above its target, [A] `piece-learned-one-run`).
  - **Worked example:** learned at ♩112 and a new swing value (ρ̂ 0.75 from VL priors) give 0.8 × 0.75 × 112 = 67 → snapped down to **♩66** (`MAELZEL`).
  - The swing floor ♩60 (§6.2) allows it.
- **Climb, ceiling, mastered:** VL §5.2–§5.4 unchanged. The ceiling is v_b. The step-down is VS's (one axis off; a single-axis variant drops to the next easier value, e.g. `light` swing).
- **Untimed first:** only for pulse-free axes on first contact (VL §5.1). Swing, slow and click are always timed.
- **State it must not touch** (memory `piece-coach-no-stall`, `piece-learned-one-run`):
  - `rep.learned` and `plan.done` (piece/coach.ts:289–293);
  - the bar-progress state (piece/bps.ts: per-bar need, earned parts, run step-down);
  - the coach's tempo and challenge records;
  - `achieved()` pooling: VL §5.1's `:x-` skip, extended to `rep:` ids;
  - the maintenance schedule and R (REP §2.7; piece/repState.ts:346);
  - `whatNext`, the ornament marks (memory `ornaments-two-marks`), and the piece's Repertoire take log.
- **Supply:** a piece's variants count in VAR §9 supply per (axis value, base family = `piece`, tier) under the ⌊min/3⌋ cap. Pieces cannot inflate a cell.

---

## 6A. Grading, feedback and credit of a multi-axis take (owner addition, 2026-12-14)

**Today.** A plain take is simple: notes and time clean → pass. A combination adds axes and a tempo, so it needs:
- one verdict per axis;
- one conjunctive verdict for the take;
- feedback per missed axis;
- credit that knows the load it was earned under.

This section is consistent with VAR §5 (one verdict per axis, the transform's note fields) and VL §3 and §6 (load in tempo units, the learned interaction cost). It adds only the parts below.

### 6A.1 One verdict per axis: measure, threshold, source

Each active axis runs its own measure (VAR §5.1, `AxisVerdict {axis, ok, n, measured, line}`) against its own threshold. All velocity thresholds are relative to the learner's calibrated span (`velSpan`, touch.ts:89), so no absolute velocity is ever a target.

| Axis (value) | Measure (function) | Met when | Source of the threshold | Calibration |
|---|---|---|---|---|
| `artic staccato` | length ratio r = (off − on) ÷ (next same-hand on − on), CC64 up (`articulationOf`, touch.ts:531) | r ≤ 0.6 on ≥ 80 % of the notes | ½-value staccato [V-web Dolmetsch snippet, VAR §2.4]; 0.6 and 80 % are the existing code values [V-repo touch.ts:551–563]; the bands are **guesses** (sources range ½ to 1/10) | C1 |
| `artic legato` | off ≥ next on − 10 ms (the slur check, touch.ts:557) | on ≥ 80 % of the note pairs | [V-repo] | C1 |
| `artic portato` / `staccatissimo` | r | 0.6 < r ≤ 0.9 / r ≤ 0.35 on ≥ 80 % | [I] **guess** (VAR §2.4) | C1 |
| `loud-shape cresc` / `dim` | the velocity trend per segment (`shapeOf` halves, touch.ts:224): slope sign, R² of a least-squares fit, range; start band | slope in the asked direction, **R² ≥ 0.6**, range ≥ ½ span, start notes in `dynBand(start)`; accented notes left out of the fit (VAR §2.2) | R² and the range are the existing E1–E3 values [V-repo MEASUREMENT-AUDIT]; the start band (3 notes) is a **guess** | C2 |
| `loud-shape hairpin` / `arch` | both halves of the fit, peak at the turn / per phrase ≥ 6 notes | both halves met; arch: ≥ ¾ of the phrases | [V-repo] / [I] **guess** | C2 |
| `loud` level | share of notes inside `dynBand(level)`, no creep (`levelOf`, touch.ts:379, E4) | the existing E4 share | [V-repo] | C2 |
| `accent` pattern | median velocity of the accented positions vs the nearest unaccented neighbours (`accentsOf`, touch.ts:735) | contrast ≥ **max(8, 0.1 × span)** per hand, ≥ 3 accented and ≥ 3 plain notes; unasked accents counted | [V-repo] the existing need; 0.1 × span is a **guess** | C2 |
| `balance` | hands' (or top-voice) median velocity gap (`melodyOf` touch.ts:1002; `chordsOf` touch.ts:672) | gap ≥ the same need, per bar on ≥ ¾ of the bars | [V-repo] AM §3.7 rows (top voice ≥ 8 / 12 percentile points); the bar share is [I] | C2 |
| `pedal legato` | per harmony change: release and re-press after the new chord (`analyzePedal`, pedal.ts:81) | AM §3.7: change within ½ beat of the change, no blur over ¼ beat, on ≥ 80 % of the changes | [V-repo]; 80 % [I] **guess** | C3 |
| `swing` | median long-8th share of the beat and its spread (`measureSwing`, touch.ts:599) | the value's band: `light` 0.55–0.65, `triplet` 0.62–0.72, `heavy` 0.67–0.77 (± 0.05, `swingBand`) | the range is from Friberg & Sundström 2002 [V-web abstract]; the targets are **guesses** (VAR §2.8) | C4 |
| `click` (thinned) | drift between clicks (`tempoDrift`, touch.ts:576) and onset error | `driftOk` and the tier's timing row (AM §3.2) | [V-repo] | C4 |
| `place` | mean offset against the per-session baseline (VS §10.3) | VS §10.3 | VS | VS |
| `slow` | median \|onset − click\| ÷ IBI; reaction taps (onsets 100–200 ms after the click); evenness; drift | the reference window at ♩120 scaled by IBI ÷ 0.5 s; reactions < 30 %; `STEADY`; `driftOk` (VL §9.4) | Weber scaling [V-web Repp 2005]; reaction window [V-web Bååth 2016, secondary]; the 30 % cut is a **guess** | C5 |
| **notes** | the take's notes against the material | drills and drill bases: "all right" with AM §3.2's slip allowance; piece variants: ≥ 95 % (the piece's clean rule, [A] `piece-learned-95`) | [A] / [V-repo] | — |
| **tempo** | the take's tempo and timing row | at the served tempo (the combination's step, VL §5), the AM §3.2 timing row of the material's tier; for a level record also ≥ F(L) or ×r(L) (§2.3) | §1, [V-repo] | — |

**Calibration plan.**
- **C1–C5:** each threshold is logged with its measured value on every take (`ax` adds `m`, the measured number).
- **Shadow review on 2027-01-08:**
  - the share of met verdicts the owner marks as wrong on replay;
  - the agreement between two re-takes in the same session (target: a met axis stays met in ≥ 80 % of immediate re-takes);
  - the population spread from the sims.
- **Thresholds move only by the pass-rule-freeze procedure:** spaced-review failures above about 20 % → tighten; below about 5 % → loosen.
- **Tests** read the constants, never hardcoded values.

### 6A.2 The take passes only when everything is met (conjunctive)

**A combination take is clean** (for its own combination record, VL §5) **only when all of these are met:**
- the notes;
- the tempo and timing;
- **every active, measured axis.**

This is VAR §5.1's rule, restated here as **part of the owner-approved promotion-rule change (R7 below)**. A take counts as level evidence at `comboTier` (R1) or toward `combo` / `slow` (R3, R4) only through clean combination takes.

- **An axis that cannot be measured on this input** (mic Touch) is not active: it neither blocks nor counts. Its line says "Not measured with the microphone".
- **Per-axis credit still flows from a take that is not clean** (§6A.4). A met staccato in a take whose crescendo missed writes a staccato cell entry. That entry is weighted by the load; the take is not clean for the combination.

**R7 (added to §3's table).**

| # | Rule | Today | After |
|---|---|---|---|
| R7 | Clean for a combination take | VAR §5.1 (stated, not yet built); variant takes never count toward rank | notes ∧ tempo ∧ every measured active axis. Only clean combination takes advance the combination record and its mastery (read by R3 / R4). Per-axis cell credit follows §6A.4, weighted by load |

### 6A.3 Feedback: one line per missed axis, by severity

The feedback block holds **one line per missed axis, ordered by severity**, each naming what was measured against the target (memory `never-bare-not-yet`, `compact-questions-feedback`, `diagnostic-feedback`).
- **Severity** = shortfall ÷ the threshold's own width, with the shortfall measured in the axis's own unit. Examples:
  - staccato: (share needed − share met) ÷ 80 %;
  - crescendo: (0.6 − R²) ÷ 0.6, or the missed range ÷ ½ span;
  - swing: the distance outside the band ÷ 0.05.

  Notes and tempo use AM §3.2's order (a stop or a wrong note first). Ties go to the axis with the larger load cost (VL §3.2).
- **At most 2 lines are shown**, the rest behind "Why?" ("למה?"). A met axis gets one short green line only when it was the take's new value.
- **Each line is short.** It says where the axis went wrong, by bar, when the measure can say it:
  - en: "Staccato 90% · Crescendo uneven: louder in bar 2, softer in bar 3."
  - he: "סטקטו 90% · קרשנדו לא אחיד: חזק יותר בתיבה 2, חלש יותר בתיבה 3."
- **Diagnostic redirect** (SPEC-DIAGNOSTIC-FEEDBACK): when the take confidently matches another value (a diminuendo instead of a crescendo; legato instead of staccato), the line names it: "You played a diminuendo; this one grows louder." Under the owner's 2026-11-29 rule, the take is recorded for that other value's cell as a normal take, never as a pass of the asked one.
- **"Why?" opens the detail:**
  - the velocity bars with the target line (as `mock-variation-axes.html`);
  - the length bars per note;
  - a slow replay.

### 6A.4 Credit per axis, informed by the load

Each axis's verdict credits its own sub-area (VAR §5.2). This section adds how much each verdict weighs, from the **learned interaction cost** of VL §6.

**Definitions** for a take with the axis set S and the axis a in it:
- L(S) = −ln ρ̂(S), the take's load (VL §3.1);
- **L₋ₐ = L(S) − L({a})**: the load the other axes and their interaction add to a, from the learner's shrunk estimates (VL §6.2);
- ρ₋ₐ = e^(−L₋ₐ) ∈ (0, 1]: equal to 1 when a was alone, and smaller the heavier the rest.

| Verdict of a | Weight in a's measured share (`axisWeak`) and its cell | Level effect |
|---|---|---|
| **met, alone** (k = 0) | +1 | a cell entry at `comboTier` (concLevel from k = 0) |
| **met under load** (k ≥ 1) | **+(2 − ρ₋ₐ)**, between 1 and 2: stronger evidence the heavier the load | the cell entry carries k. Only **clean** takes advance the combination toward mastery, and that mastery is what satisfies (b) through R3. A met axis in a take that is not clean still writes its cell entry (grade × tempo, R1) but advances no combination, so concurrency is credited only when the whole combination held |
| **missed, alone** | −1 | none (a miss never lowers a level) |
| **missed under load** | **−ρ₋ₐ** to a; the rest, **1 − ρ₋ₐ**, goes to the combination's residual (VL §6: the interaction cost's estimate, as a failed combination at this load) | none |

**The rule that protects a skill proven alone:**
- A miss under load (k ≥ 1) **never** writes to a's single-axis record:
  - the one-axis combination's tempo record;
  - its mastered flag;
  - its alone-share;
  - any cell entry or record a earned at k = 0.
- It touches only a's **pooled** share (the selector's "weakest first", at weight ρ₋ₐ), the combination's own record and the interaction residual.
- So a player whose staccato is mastered alone keeps it mastered, and keeps it as the "mastered" partner the one-new rule needs (VL §4.3), however often a staccato + crescendo take misses.

**Why tie it to ρ.**
- ρ₋ₐ is the learner's own measured slowdown from the other axes (VL §6). A heavy load predicts misses that are not a's fault, so a miss there says little about a.
- A met axis under that load is the concurrent skill R1 and R3 ask for.
- No second scale is introduced: the same learned number drives the start tempo, the budget and the credit [I; the weights are **guesses**, calibrated with C1–C5 by comparing each axis's alone-share with its pooled share on the calibration accounts].

### 6A.5 Step-down

After the frozen drop (VS §2.2 trigger), VS §2.3 removes **one axis**: the take's weakest-measured axis (the lowest success share over the unit's recent takes), ties broken by the largest load cost (VL §8.2). The removed axis returns by VS §2.5.

Per §6A.4, the misses that triggered the step-down never lowered the removed axis's alone record. Stepping down from staccato + crescendo to staccato alone therefore lands on a record the learner already holds, and the next clean take there is quick.

### 6A.6 Sims for this section

| # | File | Proves |
|---|---|---|
| T11 | `tests/multiAxisCredit.sim.test.ts` | A learner **strong in staccato** (alone p 0.95) and **weak in crescendo** (alone p 0.35), on staccato + crescendo combinations, 30 sessions: (1) feedback names the crescendo first in ≥ 95 % of failed takes, and never staccato when staccato was met; (2) the staccato alone-record, mastered flag and cell level are **never lowered** by a combination miss; (3) the crescendo's share converges to its alone level ± 0.1, not to the combination's; (4) the step-down removes the crescendo; (5) once crescendo rises, the combination's clean takes credit both axes with k = 1 |
| T12 | `tests/multiAxisVerdict.test.ts` | the conjunctive verdict (R7); per-axis lines ordered by severity, ≤ 2 shown; an unmeasured axis neither blocks nor counts; the weights 2 − ρ₋ₐ and ρ₋ₐ read VL's estimates (constants from load.ts); the diagnostic redirect records the matched value's cell |

---

## 7. Modules × areas

| Module | Touch / Time (cells, R1) | `combo` (R3) | `slow` (R4) | Piece variants (§6) |
|---|---|---|---|---|
| By key | ✓ (drill bases) | ✓ (mastered combination items) | ✓ (slow axis on key material) | **never** |
| By topic | ✓, focus | ✓ | ✓, Time focus | ✓ (Touch or Time sub-area) |
| Daily workout and its blocks | ✓ | ✓ | ✓ | ✓ (Touch or Time share only) |
| Family coach (Drills) | ✓ | ✓ | ✓ | never |
| Licks, Encore lists | ✓ (k = 1 in lists, VL §11.1) | ✓ | — | never |
| Improvisation stages, studio | ✓ (Time axes) | ✓ (rule + axes) | — | never |
| Piece coach run | — | — | — | never during a run; the offer is on the page |
| Piece page (learned) | ✓ via variants | — | ✓ via V-slow | ✓ |
| My song | — (marks as written) | — | — | n/a v1 (a recording, not a score) [I] |
| Level test, placement | — | — | — | never |
| Promotion rounds | R6 | readiness only | R6 | never |
| Games | — | — | — | never |

---

## 8. Migration (code sites; no two layers)

| # | Site | Today | After |
|---|---|---|---|
| M1 | new `src/engine/levelReq.ts` | — | the one requirement table (per sub-area or area × level: scope, k_req, F or ×r, S, anchor tag) and `comboTier`, `concLevel`, `tempoLevel`. (a)'s value column is **read from `expr.ts` rows**, never copied. Scope-only rows (articulation L2–L3, balance L4 and L6, octaves) read the drill steps' content tiers (`STEP_SUB`), not axis values (red team #8). **Builds after** VAR chunk X1 (`expr.ts`) and VL's `load.ts`; neither exists yet |
| M2 | `src/engine/drills/stages.ts:93` | `BENCH_NPS` | unchanged; `COMBO_NPS` (F) and `COMBO_R` (r) added beside it (one source of speeds) |
| M3 | `src/engine/contentTier.ts` (tier overrides) | Touch and Time steps tiered by content | re-tiered once by `comboTier` of their demand (R2); `tests/calibCells.test.ts` and `KNOWN_EMPTY` (subAreaLevels.ts:46) re-checked |
| M4 | `src/engine/credit.ts:75, 108` | `lens-cell` to Touch, no clean check | per met axis, routed by sub-area, tier = `comboTier` (VAR §5.2 already changes the routing; this sets the tier) |
| M5 | VAR §8.3 `variantTier` (planned in `expr.ts`) | axisTier + densityBonus | deleted; `comboTier` |
| M6 | AM §3.6 Time cells "never above T3"; AM §3.7 lens cell min(host, 3) | caps | removed (R1); cell ids keep their form |
| M7 | `src/engine/axisRank.ts:56` `AxisCondition` | `band`, `character`, `transfer`, `subArea` | + `combo`, `slow`; `tierGaps` (axisRank.ts:175) checks them; `AxisPass` (axisRank.ts:29–31) gains `k?`, `nps?`, `ibi?` for combination and slow records |
| M8 | `src/engine/progressView.ts:255–269, 391–394` | exercises with `contentTier` | also passes the learner's mastered combination and slow records (from VL's `ItemState.ax`) into the rank input |
| M9 | `src/engine/areaRound.ts` `validComposition` | cold takes of passed exercises | Touch and Time rounds draw mastered combination items with `comboTier` ≥ t, plus one slow record for Pulse and Subdivision (R6) |
| M10 | `src/engine/drills/load.ts` (VL, planned) | K, B, `comboStart` | unchanged; exports `isMastered(item, combo)` read by M7 and M8 |
| M11 | `src/engine/drills/coach.ts:232–241` `ThinClick`, `thinnable` | the click ladder | the Pulse grade reads the same values; no second ladder |
| M12 | `src/engine/drills/variation.ts` and the By key path (`keyCoach.ts` `ksStart`:1160) | — | the selector's base pool takes a `source` tag (`drill`, `lick`, `piece`); By key filters `piece` out (test P2) |
| M13 | new `src/engine/piece/pieceVariants.ts` | — | the §6.2 filter, the §6.4 offer order, record ids (§6.7) |
| M14 | `src/engine/drills/achievement.ts:92` `achieved()` | pools by `comfortOfId` | skips `:x-` ids (VL) **and** `pv:` piece-variant ids |
| M15 | `src/ui/Pieces.tsx` / `PieceDone.tsx`, `src/ui/PieceTab.tsx` | learned page | the offer card, the Variants row and its legend (mockup) |
| M16 | VAR §2.8 (a doc rule; the code's `swingBand`, touch.ts:589, has no floor and a −0.08 / +0.06 band) | swing offered ≥ ♩90 | ≥ ♩60 (§6.2); the band is aligned in VAR chunk X1 (red team #21) |
| M18 | `src/engine/credit.ts:100–108` | a 'prepared' take in Repertoire → `piece` credit; `lens-cell` → Touch | a piece-page variant take (`pv:` id) → per-axis expression cells only, never `piece` |
| M19 | `src/engine/drills/coach.ts:232` `ThinClick` | `all`, `13`, `24`, `one`, `gap` | + `bar2`, `bar4` (Pulse L7–8) |
| M20 | `src/engine/subAreaLevels.ts:46` `KNOWN_EMPTY`; VAR §5.3 guard X5 | variant supply never counts as content | **for Touch and Time only**, variant supply that can meet a cell's (a) and (c) counts as content, because those cells are now rank evidence (R1). The X5 reason ("a variant cannot pass a rank") no longer holds there. Without this change the new rows at pulse@3–7, balance@5–8 and the other waived cells would never be enforced (red team #6). Other areas keep X5 |
| M17 | `src/engine/subAreas.ts:70–100` | `first` levels | **no change** (no first level moves) |

**Grep guard (T10):** `variantTier`, `densityBonus` and any `Math.min(…, 3)` on a lens or time cell tier are gone. `comboTier` is the only tier function for Touch and Time cells.

---

## 9. Sims and tests

All sims use the real functions (spec-check §2), 400 learners a profile, 30 sessions unless stated.

### 9.1 The levels the owner cannot test

| # | File | Proves |
|---|---|---|
| T3 | `tests/levelsL0.sim.test.ts` | **L0 learner** (clean only at L0 grades and F(0), no mastered values at first): reaches L0 in every gating keys sub-area. Never served more than 1 axis, never asked for a combination or a slow take. The first screen shows no zero and no empty row |
| T4 | `tests/levelsL8.sim.test.ts` | **L8 learner** (clean at L8 grade and tempo from the first take; learned costs: mastered c 0.04, γ 0.90). Placed by the level test at 6–8, reaches L8 in every keys sub-area **within today's sessions + 3** (memory `heart-of-the-app`, I25). Every L8 requirement cell is satisfiable by at least one item (or waived): a supply check over `levelReq` × the catalogue × VAR validity |

### 9.2 Monotonicity

| # | File | Proves |
|---|---|---|
| T1 | `tests/levelReq.test.ts` | Over the table, for every sub-area and area: g(L) ⊆ g(L+1); k_req, F and the material floor non-decreasing; S non-increasing; own axis + k_req ≤ K at the §9.3 bounds; every row carries an anchor tag ([V-web] cell, [V-repo], [A] or [I]) |
| T5 | `tests/levelsMonotone.sim.test.ts` | Learners with a true level L = 0…8 per sub-area: a learner at L reaches L in ≥ 75 % of runs and L + 1 in ≤ 40 % (spec-check gates). No learner who fails L reaches L + 1 |

### 9.3 Independence of axes

| # | File | Proves |
|---|---|---|
| T6 | `tests/levelsIndependence.sim.test.ts` | Profiles: Touch 6 / Technique 2; Technique 6 / Touch 0; Time 6 / Touch 1; Improvisation 5 / Time 2; all 4. Each area converges to its true level, **except the documented couplings**, each asserted at its bound and never beyond |

**The documented couplings:**
1. A Touch or Time level L ≥ 4 needs some other credited sub-area at working level ≥ 3 (K(3) = 2). L8 needs W_min ≥ 4 over the 3 axes (K = 3).
2. A Touch or Time level on single-line material needs the speed F(L). At L8 that is 4.67 nps, a plain-speed level of about 5. So Touch L ≤ the learner's plain-speed level + 3. Textured material needs a content tier ≥ L − 2.
3. Technique L4–7 needs 1 mastered value of any level, with no other-area bound (K(0) = 1). L8 needs 2 mastered values, i.e. two other credited sub-areas at W ≥ 3.
4. **Improvisation:** K's improvisation column is "rule only" up to W 2, so Improvisation L4 needs every partner sub-area at W ≥ 3, and L8 (rule + 2) needs W_min ≥ 6 (red team #12).
5. **Harmony · connect** partners open at Touch · balance W 3 (`top`) or Touch · pedal W 4. **Melody with chords** has `balance rh-over` (W 1) as its natural partner, and Time axes as the others.
6. **Mic learners on keys:** R3 is waived in Technique, Harmony, Solo and Comping (§3), so there is no Time coupling. Time's own R3 uses Time axes (`swing`, `click`), measured on the mic.

T6 asserts each bound and fails on any coupling not in this list.

### 9.4 Calibration (the owner's data calibrates costs only)

The owner's two calibration accounts (memory `calibration-accounts`) estimate VL's interaction cost c_int and the per-axis ratios only. Two cross-checks:
- VL's prior (0.73 for two mastered values).

These estimates never set a level row; VL's prior (0.73 for two mastered values) is the start point. The **guesses** below are calibrated in shadow and reviewed on 2027-01-08 (memory `shadow-review-2027-01-08`):
- the material floor L − 2 (§2.3);
- the 1-in-3 piece share (§6.5);
- the 44-character copy;
- the ♩60 swing floor.

### 9.5 Pieces, guards, adversarial

| # | File | Proves |
|---|---|---|
| P1 | `tests/pieceVariantGuard.test.ts` | A variant take never writes `rep.learned`, `plan.done`, the bar-progress state, the maintenance R, `whatNext`, the Repertoire log or any `rep:` / `xfer:` pass. Offered only when learned. Never during a coach run |
| P2 | `tests/byKeyNoPieces.test.ts` | **By key never draws a piece-sourced variant**, including when a learned piece is in the session's key, over 400 sims × 30 sessions |
| P3 | `tests/pieceVariants.test.ts` | The §6.2 filter on the real library (Minuet in G: swing ✓ as feel, click ✗, pedal ✗; Für Elise: swing ✗, slow ✗; a chorale: swing ✗). The offer order. **The owner's example:** weakest Time · subdivision, Minuet learned at ♩112 → "swing feel · ♩66 start". Cross-style variants carry the feel label |
| P4 | extend `tests/pieceNoStall.test.ts` | The offer never blocks the piece flow; the expert profile (I25) is not slowed |
| T7 | `tests/comboTier.test.ts` | min of the three; R1 cap removed; legacy untagged entries keep their stored tier ≤ 3 |
| T8 | extend `tests/practiceNoStall.test.ts`, `am-challenge-rises` | the challenge still rises in every 14-day window with the new conditions |
| T9 | adversarial (spec-check §2) | **lucky-sloppy** p = 0.3 / 0.5 / 0.7: R3 reached in ≤ 40 % / ≥ 75 % (mastery needs 2 sessions at the ceiling); **memoriser:** piece variants replay known notes, but the axis is measured per take, and the variant's `comboTier` cannot exceed the piece section's tier + 2 (the material floor); **returner:** VL decay; **strong:** T4 |
| T10 | `tests/levelReqOneLayer.test.ts` | grep guard (§8) |
| T13 | `tests/levelsAdversarial.sim.test.ts` | **R1 cells and R4 slow records** under the lucky-sloppy (0.3 / 0.5 / 0.7) and memoriser profiles: a cell level needs 3 distinct units plus the round, so p = 0.3 reaches a new Touch or Time level in ≤ 40 % of runs; slow records on a learned piece cannot exceed the material floor (piece level + 2) (red team #24) |

---

## 10. Mockup

`docs/mock-piece-variants.html` covers Hebrew and English, at 390 px and 1280 px:
1. **The learned piece page:**
   - the offer card "Play it in swing feel · ♩66 start", with Another / Not now;
   - the Variants row (swing filled, staccato ring) and its legend.
2. **The variant take:** "Minuet in G · swing feel · ♩66 start", the first system with the swing sign and beat marks, the legend, the goal line, Start.
3. **The report:** one met line, the area credited, and "The piece stays learned".

It has no emoji, and every mark has a legend. Differences from today's piece page are listed in the mockup's footer. Screenshots of the built screens follow the CLAUDE.md screenshot rule at build time.

The skill map does **not** change shape (no new sub-area), so it needs no mockup: its rows show higher Touch and Time levels through the existing components.

---

## 11. spec-check answers (checklist §1)

1. **Evidence unit and clean** (per-axis thresholds and the conjunctive rule: §6A.1–§6A.2):
   - a cell entry per met axis (VAR §5.2) at `comboTier`;
   - a mastered combination record (R3);
   - a slow record (R4);
   - clean per level: AM §3.2, §3.7 and VL §9.4, unchanged.
2. **Pass rule:** frozen (itemPass and the 3 checks). "Mastered" counts sessions ≥ 2 h apart.
3. **Memory vs skill:**
   - cells are cold only per axis cell (2 h);
   - a piece variant replays known notes, but it measures the added axis, which is not memorisable;
   - the material floor caps its tier (T9).
4. **Take → tier → level:** `comboTier` → `creditOf` → `axisRankStageA` → `promote()`. No second scorer.
5. **Ready → round → level:** AM §2.4 unchanged; R6 for Touch and Time content; retry and refresh unchanged.
6. **Challenge rises:** T8.
7. **Courses:** §4–§5, every area.
8. **Modules:** §7.
9. **Inputs:**
   - MIDI: all.
   - Mic:
     - Touch is not measured (AM §2.8);
     - Time and slow are measured (onsets);
     - reading marks are not measured.
   - No input: not measured, never a guessed level.
10. **Beginner day 1:** L0 needs nothing new (k_req 0, no slow). T3.
11. **Returner:** VL decay lowers combination starts. Levels never fall. Refresh after 60 days (AM §2.6).
12. **Strong player:** T4; mastered in session 2 when clean at the ceiling on the first take (VL §5.4).
13. **Teacher view:** the same rows. Teacher marks never create variants [I].
14. **Offline, reload:** the variant record is an item state like any other (`ItemState`), and the offer card is recomputed on open.
15. **Gaming:**
    - farming variants: credits only cells, capped (VAR §9);
    - missing on purpose: VS S5;
    - tiny sessions: AM qualifying sessions;
    - slow farming: only Pulse cells.
16. **Wrongly held back:**
    - a missing content tier → R3 and R4 waived (not shown);
    - a mic learner → Touch not measured, so not required;
    - KNOWN_EMPTY waived;
    - the couplings are bounded (§9.3).
17. **Constants:** every number is sourced (§1, RST, VL) or flagged a guess with §9.4.
18. **Display:** mockup §10; build-time screenshots in Hebrew and English at 390 and 1280.
19. **Fits:**
    - one section per variant take (one screen);
    - copy ≤ 44 characters;
    - kit components only.
20. **No two layers:** §8 and T10.
21. **Amendments:** §12; the SPECS-INDEX row is added.
22. **Owner principles checked:**
    - [A] `pass-rule-freeze`, `progress-model-decisions` (רמה, one scale), `piano-skills-audit` (every sub-area rises, Level = Grade);
    - `heart-of-the-app` (T4), `only-verified-theory` (no invented citations; [I] marks);
    - `no-claude-composed-music` (variants transform existing PD scores only), `us-copyright-law`;
    - `symbol-legend`, `no-discouraging-zeros`, `never-bare-not-yet`, `exercise-fits-one-screen`;
    - `unified-engines` (one selector, one renderer, one tempo engine), `sessions-not-days`.

---

## 12. Amendments to other specs (applied when this spec is accepted)

| Spec | Section | Amendment |
|---|---|---|
| SPEC-AREA-MEASURE | §2.2 | conditions `combo`, `slow` (R3, R4) |
| SPEC-AREA-MEASURE | §3.6, §3.7 | the T3 caps go; cell tier = `comboTier` (R1) |
| SPEC-AREA-MEASURE | §4 | Touch and Time round content (R6) |
| SPEC-VARIATIONS | §0 item 5 | "As written … the only mode on pieces" → except the learned-piece variants of this spec §6 |
| SPEC-VARIATIONS | §2.8 | swing floor ♩90 → ♩60 |
| SPEC-VARIATIONS | §5.3 | "never move a sub-area level by themselves" → cells now count to L8 by `comboTier` |
| SPEC-VARIATIONS | §8.3 | `variantTier` replaced |
| SPEC-VARIATION-LOAD | §5.4, §10 | "mastered moves no level" → it is read by R3 / R4; combination capacity beyond R3 stays shadow (Q2 there) |
| SPEC-VARIATION-LOAD | §9.6 | "not a gate" → a gate in Time only (R4) |
| SPEC-VARIATION-LOAD | §9.3 | `slow` for S(t) opens at W ≥ t − 1; "thinnable-style" = constant meter, any time signature |
| SPEC-VARIATIONS | §2.8 | `click` values `bar2`, `bar4` |
| SPEC-VARIATIONS | §5.3 (X5) | for Touch and Time, variant supply counts as content (M20) |
| SPEC-VARIATION-LOAD | §11.1 | the piece-coach row: "no variation axes" → none during the coach run; variants on the learned page (§6) |
| SPEC-VARIATIONS | §5.2 | each met or missed axis is weighted by the load (§6A.4); a miss under load never writes to the alone record |
| SPEC-VARIATIONS | §6.3 | feedback lines ordered by severity, ≤ 2 shown, the rest behind Why? (§6A.3) |
| SPEC-VARIATION-LOAD | §6 | the interaction residual also receives the 1 − ρ₋ₐ share of a miss under load (§6A.4) |
| SPEC-REPERTOIRE-READING | §7 judge | the expression rule extends to reading takes from L4 (R5) |
| CALIBRATION-PIANO-GRADES | — | no change; this spec cites it |

---

## 13. Owner questions (each with a default)

1. **How many extra things at once.** A take counts for a level only if it holds, at the same time:
   - nothing extra at Levels 0–3;
   - one extra thing at Levels 4–7, e.g. a scale that is soft *and* staccato (Trinity Grade 4);
   - two at Level 8, e.g. a different loudness in each hand together with a crescendo (Trinity Grade 8).

   **Default: yes.**

   *עברית:* כמה דברים בבת אחת: ברמות 0–3 אין דרישה נוספת; ברמות 4–7 דבר אחד נוסף (למשל סולם חלש וגם סטקטו, כמו Trinity Grade 4); ברמה 8 שניים. ברירת מחדל: כן.
2. **The slow tempo is required only in Time.**
   - Steady at ♩60 is needed for Pulse Level 3, down to ♩40 at Level 6.
   - Subdivision needs it from Level 4.
   - Elsewhere a slow take is practice that counts, not a requirement: no exam board tests slow playing.

   **Default: yes.**

   *עברית:* טמפו איטי נדרש רק ב־Time: ‏Pulse מרמה 3 (♩60, ועד ♩40 ברמה 6), Subdivision מרמה 4. בשאר המקומות ביצוע איטי הוא תרגול שנספר. ברירת מחדל: כן.
3. **The tempo for a take with an extra thing** is the slower of ABRSM's and Trinity's tempo for that grade. Trinity tests loudness and touch at speed; at Grade 8 its tempo is 80 % of ABRSM's plain scale speed. **Default: yes.**

   *עברית:* הטמפו לביצוע עם דבר נוסף: האיטי מבין ABRSM ו־Trinity באותה רמה (ב־Grade 8 זה 80% מהמהירות הרגילה). ברירת מחדל: כן.
4. **The variant offer on a learned piece.**
   - One line, one variant at a time.
   - "Another" shows up to 3.
   - "Not now" hides it until the next session.
   - Never during the coach's run.
   - Swing feel may start as slow as ♩60 (it is ♩90 today), so the Minuet can start below your tempo.

   **Default: yes.**

   *עברית:* ההצעה ביצירה שנלמדה: שורה אחת, וריאציה אחת בכל פעם. "אחרת" מציגה עד 3, ו"לא עכשיו" מסתירה עד האימון הבא. לעולם לא באמצע הריצה של המאמן. תחושת סווינג יכולה להתחיל כבר מ־♩60 (היום ♩90), כך שהמינואט מתחיל מתחת לטמפו שלכם. ברירת מחדל: כן.

---


## 13a. Owner answers (2026-12-14) and the beyond-Level-8 combinations

- **Q1–Q4:** all four defaults accepted as written.
- **Owner addition.** Rank stays closed at 8. Larger combinations go in the open beyond zone of `SPEC-BEYOND-L8.md`, so a learner past Level 8 keeps growing in every area.
  - Combinations at the research ceiling are records there: L8+ holds 3 to 4 concurrent axes without an improv rule, or the rule + 2 with one (`RESEARCH-CONCURRENT-AXES-2026-12-14.md`).
  - Each record is a personal best per area: the largest clean combination (axes count, then tempo against the plain tempo) played clean in 2 sessions.
  - The records never feed the 0–8 rank.
  - Time-feel axes still enter one at a time there.
  - The load budget (`SPEC-VARIATION-LOAD.md`) for a learner at Level 8 in the credited areas rises to this ceiling, so the engine offers such combinations as challenges.
- **Build:** the beyond-zone record type in SPEC-BEYOND-L8 gains `combo: { axes, tempoRatio }`. One record engine; no second table.

## 14. Red-team findings (round 1, 2026-12-14)

A fresh-context agent was given only this spec, the spec-check checklist and the code paths. It found 4 blockers, 14 majors and 7 minors, all applied in this version:

| # | Kind | Finding | Fix (where) |
|---|---|---|---|
| B1 | blocker | R4 deadlock: the slow floor opened only at the level it gates | the slow value opens one level ahead (R4; VL §9.3 amendment) |
| B2 | blocker | concurrency as a cap on every record pushed every single-axis Touch and Time step to ≤ L3 | the record tier is grade × tempo; concurrency is the area condition `combo` everywhere (§2.4, R2, R3) |
| B3 | blocker | the textured tempo test r(L) × target falls with L | target(m) × F(L) ÷ BENCH(m), with L ≤ m + 2 (§2.3) |
| B4 | blocker | "other axes" could not exist in areas with no sub-areas; the waiver keyed on items | others = any axis other than the credited one; the waiver keys on axes and input (§2.2, R3) |
| 5 | major | R1 vs `fullClick` / `entryCounts` | cells are the cell-pass path; drill-pass exclusions unchanged (R1) |
| 6 | major | KNOWN_EMPTY waives the new rows forever | M20: variant supply counts as content for Touch and Time |
| 7 | major | cell data model undefined | tier per entry; units = supply units (R1) |
| 8 | major | grade values not in code | `bar2` / `bar4` (M19); scope rows read drill steps; build order (M1) |
| 9 | major | `slur-first` at L1 moved a ladder earlier | L1 row rewritten (§4.2) |
| 10 | major | scopes do not nest | "a record at ≥ t counts at t" (§2.5) |
| 11 | major | L8 on a five-finger figure; L0 timing rows | material floor on single-line material; timing row of L (§2.3) |
| 12 | major | couplings understated | §9.3 couplings 4–6 |
| 13 | major | mic learners coupled to Time | R3 waived on the mic for Technique, Harmony, Solo and Comping |
| 14 | major | ready without a buildable round; Touch easier than Technique | `combo` for Touch and Time too (R3) |
| 15 | major | `rep:` id collision and the credit route | `pv:` prefix, M18 |
| 16 | major | piece-variant grade undefined; `triplet` swing ungraded | the material floor; `triplet` at Subdivision L2; written marks never counted in k (§6.7, §4.6) |
| 17 | major | slow had no material floor; 3/4 vs `thinnable` | the floor in R4; constant-meter reading (§6.2) |
| 18 | major | the delta was understated | §0 delta restated |
| 19 | minor | R5 vs FRESH_PASS; uncalibrated velocities; pedal and tenuto | R5 note |
| 20 | minor | the diagnostic redirect was an unlisted credit route | R8 |
| 21 | minor | wrong code references | fixed (pedal.ts:81, achievement.ts:92, M16) |
| 22 | minor | the Trinity ÷ ABRSM ratio is not an interaction cost | the claim was withdrawn (§1, §9.4) |
| 23 | minor | the L8 k = 2 rule was loose | two different slots; built-in axes count (§2.2) |
| 24 | minor | no adversarial sims for R1 and R4 | T13 |
| 25 | minor | two speed thresholds | one tempo test in R3 (4) |

Per the lean review process (memory `spec-review-until-clean`, at most 2 rounds): round 2 runs on the owner's answers, before the build.
---

## Amendments from the piano-depth sections (v1.1, 2026-12-14)

Applied from the amendment lists of SPEC-PIANO-DEPTH v1's six sections. Where a pair rule here differs from the one matrix, SPEC-VARIATION-LOAD §18 (data `docs/piano-depth/matrix.json`) wins: it is the spec of record for every pair.

- **§2.2 and §4.8–§4.9 (A §11.1).** k counts **measured** variation axes. `hand-split` is unmeasured on MIDI, so it counts toward K and B and never toward k_req. The (a) columns of §4.8–§4.9 point to the ladders of `piano-depth/A-technique-harmony.md` §2–§7.
- **§4.1 (B §B9).**
  - L2 "over a ≥ 4-bar line" becomes "over a 3–4 bar line (words at 4)".
  - L3 adds short hairpins hands together.
  - L8 names its content ids as B §B1.2 lists them.
- **§4.2 (B §B9).** L2 adds two-note slurs and ties. L3 adds slur + staccato groups. `artic-shape` scopes run L6 hands together, L7 `swell`, L8 contrary hands.
- **§4.3 (B §B9).** The texture rows: L2 a moving bass, L5 the chorale soprano in one hand, L7 a shaped melody over a soft inner note.
- **§4.4 (SPEC-PEDAL §13).** The rows of SPEC-PEDAL §4 and the in-level ladder §5.3:
  - L2–L3 gain practice content;
  - L4 adds `dry` and the held-bass step;
  - L5 adds a moving bass;
  - L6 is three steps, from marks shown at the start to hidden marks (generated known changes and engraved piece marks; no harmony detection);
  - L7 keeps the waiver (SPEC-PEDAL Q1);
  - L8 stays "under a `loud-shape` with a `balance`";
  - a beyond-L8 row at k = 2 until PD10.
- **§4.9 (D §9).** The concrete rows of D §D1.2–§D5.2.
  - The comp-and-solo credit (D Q2): reopened 2026-12-15, open (SPEC-PIANO-DEPTH Q12). The 2026-12-14 default (the left-hand part also writes a Comping record) conflicts with the owner's definitions; the recommended default is a Solo piano record for the LH part, never a Comping record.
  - Comping keeps k_req and the band condition. It gains ordered ladders; the classical lane (D Q3) is withdrawn 2026-12-15 (Comping is jazz only; the material is Solo piano, SOLO §3.3–§3.4).
  - Left hand gains the ballad lane.
- **§3 R5 (E §12, SPEC-PEDAL §13).** Printed marks in sight-reading are graded on MIDI:
  - articulation from **L3** (SRL Q9; E Q1's default keeps both approved rules);
  - dynamics, hairpins and accents from L4;
  - the pedal mark from **L6**, where `phraseMarks.ts` draws it, on pedal keyboards only.
- **§6.2 (B §B9).** New variants: V-arch (L4), V-sfz (L4) and V-split (L4). V-to-stac is explicitly not offered.
- **§8 M3 (B §B9).** Re-tiers (stored passes keep their tier):
  - control-2 → 5;
  - control-3 `even-ff` → 5;
  - control-4 one hand → 2;
  - control-13 one hand → 3;
  - control-15 terraced → 2;
  - k-indep-7 → 1.

**Not applied.** D §9 asks §6.2 to gain **V-LH**, a lead-sheet left-hand variant crediting Solo piano · left hand. The owner's rule (§0, 2026-12-14) says a piece variant credits Touch or Time, never another sub-area. V-LH waits for an owner decision (SPEC-PIANO-DEPTH Q22).
