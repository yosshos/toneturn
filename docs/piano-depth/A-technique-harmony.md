# SPEC-PIANO-DEPTH, group A: Technique (scales, arpeggios, fingers, hands, the hand-split axis) and Harmony & voicings (build, connect) (v1, 2026-12-14)

Doc status: approved draft — v1, the owner approved all defaults of §10 on 2026-12-14. Docs only. It follows the 10-point template of `SPEC-PIANO-DEPTH.md` for six sub-areas and the `hand-split` axis. It adds a full pairwise compatibility table against every other piano axis and sub-area (§8). Pass rules are frozen; every new measure or threshold here is **logged only** (shadow). 3 owner questions, each with a default (§10). Amendments to other specs are listed, not applied (§11).

**Inputs read (redesign-v2 at `aff0c3693` + this branch):**
- SPEC-PIANO-DEPTH v0, SPEC-PEDAL v1 (the model of depth);
- AUDIT-AXIS-DEPTH-2026-12-14, SPEC-LEVELS-BY-COMBINATION v1 (LBC), SPEC-VARIATIONS v2 (VAR), SPEC-VARIATION-LOAD v1 (VL), SPEC-VARIATION-STEPS v1 (VS), RESEARCH-CONCURRENT-AXES-2026-12-14 (RCA);
- CALIBRATION-PIANO-GRADES (CAL, incl. §8 "as built"), SPEC-AREA-MEASURE v1.3 (AM), SPEC-PRACTICE-BY-SUBAREA v2 (PBS), CLASSICAL-CATALOGUE-2026-12-01 (CC);
- code: `subAreas.ts`, `subAreaLevels.ts` (`stepsOfSub`, `KNOWN_EMPTY`), `areaMap.ts`, `contentTier.ts`, `drills/variationAxes.ts`, `drills/analyze.ts`, `piece/drillLink.ts`, `content/heads.ts`.
- The step lists per level in this doc were dumped from `stepsOfSub(sub)` + `contentTier(id)` on this branch (2026-12-14), not copied from older docs.

**Legend.**
- **[V]** a board cell read and paged in LBC §1 or CAL §3 (cited as `<board><grade>-<kind>` + page: A = ABRSM 2025–26, T = Trinity 2023 (Feb 2026 ed.), R = RCM 2022; T = technical work, S = sight-reading). Example: `A6-T p.39`.
- **[V-repo]** measured by existing code (file:line) or verified in a repo doc. **[A]** owner decision. **[I]** app judgement, no published source. **guess** = a number with a calibration plan. **[U]** unverified, never a basis.
- **k** = concurrent axes required for the level's `combo` condition (LBC §2.2, R3): 0 at L0–3, 1 at L4–7, 2 at L8.
- **F(L)** = the combination's fast target (LBC §2.3): nps on single-line material `[1.8, 2.0, 2.2, 2.67, 3.33, 3.67, 4.0, 4.33, 4.67]`; textured material ×r(L) = `[1,1,1,1,1, 0.92, 0.83, 0.81, 0.80]` on the item target. **Plain** = the drill's own target, `PIANO_GRADE_NPS` = `[1.8, 2.0, 2.2, 2.7, 3.3, 4.0, 4.8, 5.3, 5.9]` (tierBounds.ts; CAL §8.1), diploma 7.0 beyond L8.
- **Slow floor:** none in Technique and Harmony (LBC §4.8–4.9; no board sets a slow technical tempo [V]). A slow take is practice credit only (VL §9.6).

## תקציר בעברית

- טכניקה (סולמות, ארפג׳יו, אצבעות, ידיים) והרמוניה (בניית אקורדים, חיבור אקורדים) מקבלות את אותו עומק כמו פדל: טבלת רמות 0–8 ומעבר לה, עם מקור לכל שורה; סולם צעדים מסודר בתוך כל רמה; שילוב עם צירים; שורות משוב שאומרות מה נמדד מול היעד ומה הצעד הבא.
- טבלת התאמה מלאה בין כל תת־תחום שלי לכל ציר ותת־תחום אחר בפסנתר: משתלב / מתנגש (ולמה) / רק מרמה N, ומחיר העומס כשהוא ידוע.
- ממצאים: חלוקת הידיים (hand-split) לא נמדדת במקלדת, ולכן לא תיחשב כציר נוסף לדרישת השילוב; כמה צעדים יושבים ברמה לא עקבית (דורי בשתי ידיים ב־3 אבל ביד אחת ב־4; איאולי ב־8 אבל מינור טבעי ב־2); בחיבור אקורדים ברמה 8 יש תרגילים על מנגינות שנכתבו לאפליקציה, בניגוד לכלל "בלי מוזיקה שהלחנתי".
- כללי המעבר קפואים; כל מדד חדש נרשם בצל בלבד.
- 3 שאלות לבעלים, עם ברירת מחדל.

---

## 0. Summary

1. **Range (§1).** All six sub-areas run L0–L8 and beyond, except `hands` (first gate L1; `hands@1` is KNOWN_EMPTY) and `connect@1` (KNOWN_EMPTY). The `hand-split` axis rotates from content tier 3 (`SPLIT_FROM_TIER`, variationAxes.ts:306).
2. **Level tables (§2–§7, point 2).** Every row carries the board cells (ABRSM / Trinity / RCM with pages, via LBC §1 and CAL §3) or [I]; k, the plain target, F(L) and the slow floor. The jazz rows of build and connect have no board anchor below ABRSM Jazz Performance G6 [V CAL §2]; they are marked [I], as the audit asked.
3. **In-level ladders (point 3).** For each level, the existing steps (by id) in climbing order, with the dimension that changes. Three layers, as SPEC-PEDAL §5.1: content steps → per item untimed then the tempo ladder (incl. nps rungs `#r<t>`) → from L4 the `combo` take. **Six tier anomalies** break the in-level order (§12); each is a proposed re-tier, not a pass-rule change.
4. **Combination (point 4, and §8).** The full pairwise table: 7 rows of mine × 21 columns (every Touch, Time, Comping, Solo, Improvisation, Reading and Pieces axis or sub-area). One sourced pair per level band (Trinity's dynamic × touch on scales, T4-T p.109; the shape × touch, T7-T p.118; "different dynamics in each hand", T8-S). Load costs are VL §3.2 priors unless a pair has a known number.
5. **Measurement and feedback (point 5).** The verdict is unchanged (AM §3.2's clean table; `thresholds(band)` hands sync 30 / 25 / 20 ms, analyze.ts:179). New **logged-only** measures: thumb-crossing bump, arpeggio shift gap, trill rate, per-bar hands sync, voice-leading motion cost. One line per miss: measured vs target + the next step, en / he.
6. **Pieces (point 6).** PD classical repertoire per level from CC (with ABRSM 2025–26 listings where CC checked them), the études track, and PD-era jazz **chord charts** for build / connect (charts are not protected; no melody needed). The piece coach links passages to drills (`FIGURE_LINE`, drillLink.ts:35); there is **no technique piece variant**: variants credit only Touch and Time (LBC §6.1) and that stays.
7. **Hand-split (§6).** It is never graded (MIDI cannot tell which hand struck a key; variationAxes.ts:300–304 says so). So: it counts toward the load cap K, **never toward k_req** of `combo`, and it credits no cell. Its job is fingering variety, as the owner asked (memory `hand-split-axis`).
8. **Content gaps (point 8).** `hands@1`, `connect@1` (KNOWN_EMPTY), and six unflagged holes: no D-minor scale at L0, no hands-together and no contrary 1-octave scale at L1 (A1-T p.24), no 2-octave double-3rds scale at L7 (CAL §8.6), no harmony tags in `FIGURE_LINE`, and the app-written heads under `k-gig-9…12` (connect@8), which collide with the no-composed-music rule.
9. **Tests and sims (point 10).** 9 test files for all six sub-areas and the axis (§9); each sub-area's point 9 (sources) is in its own section.

**Resolution gate (spec-check step 0).** No pass rule moves: `itemPass`, RECORD_MIN, RECORD_SHARE, FRESH_PASS, AM §3.2's clean table, `thresholds(band)`, the 3-records / 2-keys ladder and the K(L) key sets stay frozen (memory `pass-rule-freeze`). New thresholds are shadow-logged with a calibration plan (§9.3).
- **Learner-facing delta of what would be built:** ordered steps inside every level (the order a learner meets them; today the order is the catalogue's), measured-vs-target lines on Technique and Harmony misses (today DIAG gives redirects only), 4 new content cells, 6 re-tiers.
- **Cost:** ≈ 18 agent-hours (§9.4).

---

## 1. Range (point 1, all sub-areas)

| Sub-area | First gate (subAreas.ts) | Content L0 → L8 | Beyond L8 | KNOWN_EMPTY | Owner rule |
|---|---|---|---|---|---|
| scales | L0 | `k-first-3` … `k-mmhm-26` (93 steps) | 7.0 nps rung; RCM L10 a 3rd / 6th apart at 8.0 nps [V R8-T p.70, CAL §3.1] | — | [A] Level = Grade (CAL §8) |
| arpeggios | L0 | `arpeggios-1` … `-17` (23) | 5.46 nps (7.0 × 0.78); alternate-note forms at speed | — | |
| fingers | L0 | `k-first-1` … `advanced-9` (37) | Czerny Op. 740, Chopin études (CC §3 "8+") | — | |
| hands | **L1** | `k-keyx-5` (L2) … `k-indep-13` (L8) (14) | 5:4, 7:4 (`k-rhythm-6`, BEYOND_L8: credits Subdivision, not Hands) | **@1** | |
| `hand-split` axis | content tier ≥ 3 | every block-chord item with ≥ 3 notes struck together | — | — | [A] memory `hand-split-axis` |
| build | L0 | `k-sharm-7` … `k-dimcol-7` (79) | the diploma jazz colours (CAL §3.12 "jazz diploma territory" [U]) | — | |
| connect | L0 | `cadences-1` … `k-cadlib-25` (142) | `jazz-9`, `k-bebop-10` Coltrane (BEYOND_L8, CAL §8.3; credit Lines / Vocabulary) | **@1** | |

---

## 2. Technique · scales

### 2.1 Level table

| L | Own grade: what is new (boards) | App content at L (`stepsOfSub`) | k | Plain / F(L) nps | Slow |
|---|---|---|---|---|---|
| 0 | A0-T p.21: C major, D minor, 1 octave HS; C contrary over a 5th; ♩54. T0-T p.97: ♩60, mf, legato, HS. R0-T p.9, 14: pentascales legato and staccato | `k-first-4`, `k-first-3`, `scales-1`, `scales-2`, `k-sharm-3/4` | 0 | 1.8 / 1.8 | — |
| 1 | A1-T p.24: C HT 1 octave; G, F, A min, D min 2 octaves HS; C contrary 1 octave. T1-T p.100: ♩70 HS; chromatic contrary from D. R1-T p.19: 2 octaves HS, contrary HT, ♩69 8ths | `scales-17` (minor 1 octave HS) only | 0 | 2.0 / 2.0 | — |
| 2 | A2-T p.27: HT 2 octaves (4 keys); C contrary 2 octaves; chromatic on D 1 octave HS. T2-T p.103: ♩80, "f or p", HT 2 octaves. R2-T p.25 | `scales-3, -4, -5, -6, -7, -15, -16, -18, -28, -37`, `k-sharm-1/2`, `k-switch-1`, `harris-25` | 0 | 2.2 / 2.2 | — |
| 3 | A3-T p.30: more keys HT; E contrary; chromatic contrary on D. T3-T p.106: ♩90. R3-T p.31: ♩80 8ths HT | `scales-11, -20, -29`, `jazz-3`, `k-sharm-5/6, -45/46`, `k-switch-2/3`, `fingers-7` | 0 | 2.7 / 2.67 | — |
| 4 | A4-T p.33: B♭, E♭, B min, C min HT; first HT chromatic. **T4-T p.109: "f or p" and "legato or staccato" per scale (the first sourced pair)**. R4-T p.38 | `scales-19, -21, -22`, `fingers-8`, `k-switch-4/5` | 1 | 3.3 / 3.33 | — |
| 5 | **A5-T p.36: first staccato scale (HS)**; contrary in D♭, C♯ min; chromatic a major 3rd apart. T5-T p.112: ♩110. R5-T p.45: formula | `scales-9, -24, -26`, `harris-1`, `jazz-5`, `k-modes-3`, `k-switch-6` | 1 | 4.0 / 3.67 | — |
| 6 | **A6-T p.39: 4 octaves HT; legato or staccato at the examiner's choice.** T6-T p.115: ♩120, "f or mf or p"; C major in 3rds one hand ♩60. R6-T p.53: ♩60 16ths | `scales-10, -14, -31, -32, -33, -36, -38`, `harris-26`, `k-gospel-12`, `k-switch-7` | 1 | 4.8 / 4.0 | — |
| 7 | **A7-T p.42: a 3rd apart; legato and staccato double 3rds HS (𝅗𝅥46 / 54).** **T7-T p.118: cresc./dim. p–f–p with a touch.** R7-T p.61: ♩76 16ths | `scales-8, -12, -13, -35, -39, -40` | 1 | 5.3 / 4.33 | — |
| 8 | A8-T p.45: a 6th apart; staccato double 6ths HS; whole-tone. T8-T p.121: ♩140; B and C harmonic minor in 3rds ♩80. R8-T p.70: 4 octaves ♩88 16ths | `scales-23, -25, -27, -30, -34`, `k-modes-1…11`, `k-mmhm-1…26` | 2 | 5.9 / 4.67 | — |
| 8+ | diploma 7.0 nps; RCM L10 3rd / 6th apart 8.0 nps [V CAL §3.1] | the L8 rows' 7.0 rungs | beyond records (LBC §13a: 3–4 axes) | 7.0 | — |

- Double 3rds / 6ths use their own board tempos (A7-T 𝅗𝅥46 / 54, T6-T ♩60, T7-T ♩70, T8-T ♩80), as LBC §2.3 already says.
- Keys: K_T(L) (PBS §4.2): L0 C + D min … all 12 from L5; forms new at L6–L8 gate first on ABRSM's four keys of that grade.
- Jazz scales (pentatonic, blues, modes, Harris, bebop, melodic-minor modes) have no board row below ABRSM Jazz [V CAL §2]; their levels are [I] (the app's style content), checked only against speed and scope.

### 2.2 The ladder inside each level

**The dimensions a scale step moves** (easier → harder):

| Dim | Ladder | Why harder |
|---|---|---|
| H hands | each hand → hands together parallel → contrary → a 3rd apart → a 6th / 10th apart | coordination, thumb crossings no longer coincide |
| O octaves | 1 → 2 → 3 → 4 | more crossings, register shift |
| T type | major → harmonic minor → melodic / natural minor → chromatic → pentatonic / blues → modes → symmetric | the fingering groups change; the aug. 2nd |
| K keys | K_T(L): white-key groups first (C G D A E: thumb on C and F), then F, then the thumb-on-black keys (B♭ E♭ A♭ D♭) [I: the standard fingering families] | irregular thumb placement |
| R rhythm | 8ths → triplets → 16ths → rhythm variants (`scales-11`) | groups of 3 against the octave of 7 |
| S switch | one key → two keys a 5th apart → a new key every bar (`k-switch`) | recall under time |
| N tempo | untimed → start → the plain target; rungs `#r<t>` of a lower row at t's speed | the one tempo engine |
| A axes | alone → + 1 (L4–7) → + 2 (L8) | the combination |

**Ladder per level.** Each line is one content step, in order. The next step is offered once the previous item is acquired (the hub gate, `levelOffered`, unchanged). Every step runs untimed → tempo ladder → plain target (memory `rubato-then-tempo`). The **rung line** is the lower rows' rungs at this level's speed. From L4 the **combo line** is what R3 reads.

| L | Steps in order (dimension that changes) |
|---|---|
| 0 | S0.1 `k-first-4` black-key groups (orientation) → S0.2 `k-first-3` thumb under (the crossing alone) → S0.3 `scales-1` major 1 octave each hand, C then G (K) → S0.4 **D minor 1 octave each hand (gap G-S0, §2.7)** → S0.5 `scales-2` 2 octaves each hand (O; CAL: +2 strict, kept as the top of L0) → S0.6 `k-sharm-3/4` broken 3rds (T: pattern) |
| 1 | S1.1 `scales-17` minor 1 octave each hand (A, D) → S1.2 **C major hands together 1 octave (gap G-S1a)** → S1.3 **C contrary 1 octave (gap G-S1b)** → rung: `scales-1/2#r1` at 2.0 nps → one-axis variation (mf/mp start, a cresc. over 1–2 bars, `every-2`) |
| 2 | S2.1 `scales-16` 1 octave HT parallel then contrary (H) → S2.2 `scales-3` HT 2 octaves (O) → S2.3 `scales-4` contrary 2 octaves → S2.4 `scales-5` harmonic minor (T) → S2.5 `scales-15` melodic / natural minor each hand → S2.6 `scales-6` → S2.7 `scales-18` minor HT parallel + contrary → S2.8 `scales-7` chromatic (T) → S2.9 `scales-28` / `-37` pentatonic (style) → S2.10 `k-sharm-1/2` note by note, modes → S2.11 `k-switch-1` from any degree → S2.12 `harris-25` (jazz focus only [I]) → rung at 2.2 |
| 3 | S3.1 `k-sharm-5/6` 3rds together → S3.2 `scales-11` rhythm variants (R) → S3.3 **`scales-19` Dorian each hand (re-tier from L4, anomaly A1)** → S3.4 `scales-20` Dorian HT → S3.5 `scales-29` / `jazz-3` blues (style) → S3.6 `k-sharm-45/46` 1-2-3-5 cells → S3.7 `k-switch-2` two keys a 5th apart → S3.8 `k-switch-3` → S3.9 `fingers-7` Hanon 39–43 (scales and arpeggios at speed) → rung at 2.7 |
| 4 | S4.1 `scales-22` Lydian each hand → S4.2 `scales-21` Mixolydian HT → S4.3 `fingers-8` thumb under after 3 and 4 → S4.4 `k-switch-4` 12 keys round the cycle → S4.5 `k-switch-5` → rung at 3.3 → **combo C4: any mastered L≥2 scale + 1 mastered axis: `loud p/f` or `artic staccato` one hand (the T4-T pair) at ×1** |
| 5 | S5.1 `scales-9` formula (H: contrary inside) → S5.2 `scales-24` Phrygian → S5.3 `scales-26` Locrian → S5.4 `k-modes-3` bebop dominant → S5.5 `jazz-5` chord scales → S5.6 `harris-1` 6th-diminished → S5.7 `k-switch-6` → rung at 4.0 → **combo C5: + `artic staccato` HS (A5-T) or a mastered Touch / Time value, ×0.92** |
| 6 | S6.1 `scales-10` 4 octaves 16ths (O, R) → S6.2 `scales-33` 4 octaves other types → S6.3 `scales-32` modes 4 octaves → S6.4 `scales-36` harmonic-minor formula 4 octaves → S6.5 `scales-31` / `-38` / `harris-26` the 6th-diminished family → S6.6 `scales-14` chromatic apart (**check its option tiers, anomaly A5**) → S6.7 `k-gospel-12` (style) → S6.8 `k-switch-7` cycle at speed → rung at 4.8 → **combo C6: HT legato or staccato (A6-T), ×0.83** |
| 7 | S7.1 `scales-8` a 3rd apart (H) → S7.2 `scales-13` minor contrary and a 3rd apart → S7.3 `scales-35` melodic minor a 3rd apart → S7.4 **double 3rds legato HS 2 octaves (gap G-S7)** → S7.5 `scales-39` Harris scales apart → S7.6 `scales-12` jazz scales → S7.7 `scales-40` → rung at 5.3 → **combo C7: the T7-T pair, `loud-shape hairpin` whole scale HT × `artic`, ×0.81** |
| 8 | S8.1 `scales-8` / `-13` / `-35` 6th and 10th apart forms (H) → S8.2 `k-mmhm-21` whole-tone (A8-T) → S8.3 `k-modes-1/2` Aeolian (**anomaly A2: natural minor is L2**) → S8.4 Lydian / Phrygian / Locrian HT (`scales-23, -25, -27`, **anomaly A3**) → S8.5 `k-modes-4…11` → S8.6 `k-mmhm-1…20, 22…26` melodic / harmonic-minor modes and symmetric scales → S8.7 `scales-34` bebop HT → rung at 5.9 → **combo C8: + 2 axes from 2 VAR slots, ×0.80 (e.g. `hairpin` + `staccato`)** |
| 8+ | 7.0 rungs of the L8 rows; 3–4-axis beyond records (LBC §13a) | |

### 2.3 Combination

- **Sourced pairs:** T4-T `loud` × `artic` (L4); A6-T `artic` HT (L6); T7-T `loud-shape hairpin` × `artic` (L7). Everything else on scales is [I] within VAR §3.3.
- **Valid axes on a scale** (VAR §7 single-line row): loud, loud-shape, accent (cross-accents on regular figures only), artic, artic-shape, balance (`rh-over` / `lh-over` HT only), swing (♩90–260), click (`thinnable`), place, slow (practice), `rhythm` dotted (variationAxes.ts:381, parallel single-line scales only), `register`. **Never** pedal, odd meter (content, not a transform), hand-split (no block chords).
- **Load:** VL §3.2 priors by the gap g (0.29 / 0.20 / 0.13 / 0.08), γ 0.85. The material term μ is the scale's own clean tempo ÷ target (VL §3.3): a 4-octave scale at 70 % of target leaves room for one new axis only (VL §4.4).
- **Improvisation constraints that use scales:** `note-pool` (the scale as the pool, VS §9.2), `interval-set` steps only, `skip-step`, `sequence` (a scale-step motif through the chords, VS §9.6), `register`. A lines stage never credits Scales (it credits Lines).

### 2.4 Measurement and feedback

**Verdict (frozen):** AM §3.2 timed-take row of the item's tier (all notes; slips ≤ 1 per 32; onset SD / IOI CV 12 / 15 % at L0–1, 9 / 11 % at L2–3, 7 / 8 % at L4–5, 5.5 / 6 % at L6–8; hands sync `thresholds(band).hands` 30 / 25 / 20 ms; no stops), then `itemPass` and the rung pass (AM §3.3).

**New logged-only measures** (no verdict; shadow, §9.3):
- **thumb-crossing bump:** the IOI into each standard crossing note ÷ the median IOI, per hand. Crossing positions come from the scale's standard fingering group, not from the player (MIDI has no fingers). Logged threshold **guess** 1.25.
- **per-octave drift:** the IOI median per octave (does the run rush going up?).
- **hands sync by bar:** the worst bar's mean |L − R| onset gap.

**Lines** (one per miss, ≤ 2 shown, the worst first; bars in `<bdi>`; area names English in `<bdi>`; no zero lines):

| Miss | en | he |
|---|---|---|
| wrong note | "F instead of F♯ in bar 2 (G major). Again at ♩84." | "F במקום F♯ בתיבה 2 (סול מז׳ור). שוב ב־♩84." |
| uneven | "Notes uneven: 14 % of the note gap (aim ≤ 9 %). Again at ♩84, in groups of 4." | "הצלילים לא אחידים: 14% מהמרווח (יעד עד 9%). שוב ב־♩84, בקבוצות של 4." |
| hands apart | "Hands 40 ms apart in bar 3 (aim ≤ 25 ms). Next take one step slower." | "הידיים בהפרש של 40 מ״ש בתיבה 3 (יעד עד 25 מ״ש). בפעם הבאה צעד אחד לאט יותר." |
| crossing bump (logged; shown as information only) | "A small gap at the thumb crossing in bar 1. Keep the thumb moving early." | "רווח קטן במעבר האגודל בתיבה 1. הזיזו את האגודל מוקדם." |
| stop | "Stopped in bar 4. Play through; a slip is allowed." | "עצירה בתיבה 4. המשיכו לנגן; טעות אחת מותרת." |
| under target (clean) | "Clean at ♩92. Target ♩100: next take ♩96." | "נקי ב־♩92. היעד ♩100: בפעם הבאה ♩96." |
| redirect (DIAG, exists) | "You played the arpeggio. This one is the scale." | "ניגנתם ארפג׳ו. כאן — הסולם." |

- The tempo in a line is the next take's tempo, as CAL §8.5b already requires.
- A combination take adds the per-axis lines of LBC §6A.3 under these.

### 2.5 Pieces

| L | Pieces that train scales (CC row #, PD) | What the piece coach does |
|---|---|---|
| 0–1 | Czerny Op. 599 selected (CC §3), Le Couppey Op. 17 (CC #9) | `FIGURE_LINE.scales` (drillLink.ts:39) links a run to `scales-1` / `-2` at 0.8 × the passage speed |
| 2 | Burgmüller Op. 100 No. 5 *Innocence* (CC #24) | the run → `scales-3` |
| 3 | Clementi Op. 36 No. 1 (CC #34), Kuhlau Op. 20 No. 1 iii (CC #46), Burgmüller *Progrès* (CC #44) | → `scales-3` / `-4`; minor runs → `scales-5` |
| 4 | Bach Little Prelude BWV 928 (CC #55), Kuhlau Op. 20 No. 1 i (CC #56), Beethoven Anh. 5 No. 2 (CC #50) | → `scales-11` (rhythm) |
| 5 | Bach Invention 4 BWV 775 (CC #60), Clementi Op. 36 No. 3 (CC #62), Mozart K. 545 i (CC #72), Haydn Hob. XVI:G1 (CC #66) | → `scales-9`; K. 545's run is one motion (CAL §8.5b: never the "apart" stages) |
| 6 | Beethoven Op. 49 No. 2 i (CC #82), C. P. E. Bach *Solfeggietto* (CC #78) | → `scales-10` |
| 7–8 | Beethoven Op. 13 i / iii (CC #114); études: Czerny Op. 849, Op. 299 (CC §3) | → `scales-10` / `-36` |

- **Jazz:** no PD jazz piece is a scale study; scales enter jazz through Lines (note-pool), not pieces.
- **Piece variants:** none credit Scales. Variants credit only Touch and Time (LBC §6.1 rule 2), kept. A learned piece's run feeds the selection boost (`pieceLinkBonus`), never a Technique record.

### 2.6 Where it is served

| Place | How |
|---|---|
| By topic | the Technique · scales tree rows (PBS §6.1: 10 rows); the in-level order of §2.2 becomes the row order |
| By key | warm-up scale + closing return every session (PBS §6.1); candidates at the learner's level; gate keys K_T(L) |
| Daily workout | the technique share (unchanged); the warm-up never above the learner's level (CAL §8.5b) |
| Path | course units' technique nodes (unchanged) |
| Level test | plain items only, no combination (VS §2.7) |
| Rounds | Technique round: cold takes from the two highest sub-areas, items plain (AM §3.3; VAR §7: a round is never varied) |
| Piece coach | passage links (§2.5) |

### 2.7 Content gaps

| Gap | Board cell | Fill (verified, PD, no composed music) |
|---|---|---|
| G-S0 no minor scale at L0 | A0-T p.21 D minor 1 octave HS | the D-minor key of `scales-17` counts at L0 (a per-key-option tier, like the form rule of PBS §4.2); no new content |
| G-S1a no HT scale at L1 | A1-T p.24 C major HT 1 octave | the C-major option of `scales-16` (1 octave HT) re-tiered to L1; G, F stay at L2 (Q2) |
| G-S1b no contrary at L1 | A1-T p.24, T1-T p.100, R1-T p.19 | the C 1-octave form of `scales-4` at L1 (Q2) |
| G-S7 no 2-octave double-3rds scale | A7-T p.42 | a generator form of `advanced-4` (double 3rds, one hand, 2 octaves, legato, the standard fingering): a mechanical scale form, not music (CAL §8.6) |
| staccato scale content | A5-T p.36 | already covered as the `artic staccato` value at L4–L5 (VAR §2.10) plus `control-1` (L5, credits Articulation): no new step |

### 2.8 Sources

Every row above: LBC §1 board cells [V] (pages as cited), CAL §3.1 [V], CAL §8 as built [V-repo], PBS §4.2 keys [V]. Fingering families and the in-level key order: [I]. Logged thresholds: guess.

---

## 3. Technique · arpeggios

### 3.1 Level table

ABRSM arpeggio speeds [V CAL §1.2, §3.2]: L0 1.73, L1 1.93, L2 2.1, L3 2.4, L4 2.67, L5 2.93, L6 3.33, L7 3.73, L8 4.4 nps. The app's target = the scale speed × 0.78 (CAL §8.2): `[1.40, 1.56, 1.72, 2.11, 2.57, 3.12, 3.74, 4.13, 4.60]`; F(L) × 0.78 for a combination: `[1.40, 1.56, 1.72, 2.08, 2.60, 2.86, 3.12, 3.38, 3.64]`.

| L | Own grade (boards) | App content at L | k | Plain / F nps | Slow |
|---|---|---|---|---|---|
| 0 | A0-T p.21: C maj / D min, a 5th pattern HS ♩52. R0-T p.9: broken / solid triad | `arpeggios-1` major triads root position each hand | 0 | 1.40 / 1.40 | — |
| 1 | A1-T p.24: G maj / A min 1 octave HS. T1-T p.100–101: broken chords HS 1 octave ♩.=50 mf. R1-T p.19: tonic triads + inversions | `arpeggios-22` minor triads 1 octave; LH broken chords | 0 | 1.56 / 1.56 | — |
| 2 | A2-T p.27: 4 keys 2 octaves HS. T2-T p.103: arpeggios HS 2 octaves | `arpeggios-23` minor 2 octaves each hand | 0 | 1.72 / 1.72 | — |
| 3 | **A3-T p.30: first HT arpeggios, 2 octaves.** T3-T p.106: ♩70 mf HS | `arpeggios-3` HT 2 octaves; `arpeggios-8` broken chords through the inversions | 0 | 2.11 / 2.08 | — |
| 4 | A4-T p.33: 2 octaves HT. T4-T p.109: ♩80 "f or p" | `-2` inversions each hand, `-9` minor inversions, `-7` maj7 / m7 / ø7 (jazz, ABRSM Jazz G4–5 [V CAL §5.2]), `-12` 3 octaves HT, `-20` hand over hand, `-21` skip 1-5-3-8 | 1 | 2.57 / 2.60 | — |
| 5 | A5-T p.36: 12 keys HT 2 octaves; **dim 7th on B HS (first)**. T5-T p.112: HT ♩90 | `-5` diminished 7th, `-14` minor broken and blocked | 1 | 3.12 / 2.86 | — |
| 6 | **A6-T p.39: 4 octaves HT; first dom 7ths; dim 7ths HT.** R6-T p.53 | `-4` dominant 7th, `-6` 4 octaves contrary, `-11` dim 7th from every note, `-16` dom / dim 4 octaves HT, `-18` inversions HT 2 octaves | 1 | 3.74 / 3.12 | — |
| 7 | A7-T p.42: 1st inversion 4 octaves. T7-T p.118: contrary-motion arpeggio | `-10` dom 7th from every chord tone, `-15` contrary minor / dom / dim, `-19` inversions HT 4 octaves | 1 | 4.13 / 3.38 | — |
| 8 | A8-T p.45: 2nd inversion; dom 7th; dim 7th. R8-T p.70: 4 octaves | `-13` blocked through the inversions, `-17` alternate notes | 2 | 4.60 / 3.64 | — |
| 8+ | RCM L10 ♩96 alternate notes [V CAL §3.2] | rungs at 5.46 | beyond records | 5.46 | — |

### 3.2 The ladder inside each level

**Dimensions:** C chord (major → minor triad → inversions → maj7-family → dim 7th → dom 7th → from every chord tone); F form (broken chord → arpeggio → skip 1-5-3-8 → hand over hand → alternate notes → blocked through inversions); H (each hand → HT → contrary); O (1 → 2 → 3 → 4); K; N tempo; A axes.

| L | Steps in order |
|---|---|
| 0 | A0.1 `arpeggios-1` 1 octave each hand, C then G (O) → A0.2 2 octaves (option) |
| 1 | A1.1 `arpeggios-22` minor triads 1 octave each hand → A1.2 its LH broken-chord form (F) → rung `-1#r1` |
| 2 | A2.1 `arpeggios-23` minor 2 octaves each hand → rungs `-1`, `-22` at 1.72 |
| 3 | A3.1 `arpeggios-8` broken chords through the inversions (F, one hand first) → A3.2 `arpeggios-3` HT 2 octaves (H) |
| 4 | A4.1 `-2` inversions each hand → A4.2 `-9` minor inversions → A4.3 `-21` skip 1-5-3-8 → A4.4 `-12` 3 octaves HT (O) → A4.5 `-20` hand over hand → A4.6 `-7` jazz 7ths (style) → **combo: `-3` / `-12` + `loud p/f` (T4-T p.109 "f or p" on arpeggios) or `artic staccato` one hand, ×1** |
| 5 | A5.1 `-14` minor broken and blocked → A5.2 `-5` dim 7th HS (C) → **combo ×0.92** |
| 6 | A6.1 `-4` dom 7th HS → A6.2 `-18` inversions HT 2 octaves → A6.3 `-16` dom / dim 4 octaves HT (O) → A6.4 `-6` 4 octaves contrary (CAL §8.3 placed contrary at L6 with its level) → A6.5 `-11` dim 7th from every note → **combo ×0.83** |
| 7 | A7.1 `-19` inversions HT 4 octaves → A7.2 `-15` contrary minor / dom / dim (T7-T) → A7.3 `-10` dom 7th from every chord tone → **combo ×0.81** |
| 8 | A8.1 `-13` blocked through the inversions → A8.2 `-17` alternate notes → **combo k = 2, ×0.80** |

### 3.3 Combination

- Same valid set as scales (VAR §7 single-line row), plus **pedal** only on hands-together broken-chord textures with ≥ 4 harmony changes (SPEC-PEDAL §6.2), never on a one-chord arpeggio run; **hand-split** only on the blocked form (`-13`, L8), where every chord is ≥ 3 notes struck together (`splitChords`, variationAxes.ts:316).
- Sourced pair: T4-T p.109 "f or p" on arpeggios (L4). Staccato on arpeggios one hand opens L4 (VAR §2.10, T4 / A5 anchors).
- Load: VL priors. Arpeggio material has a higher μ than scales at the same nps (shifts), which the base's own clean tempo already holds.
- Improvisation: `note-pool` "chord tones" (VS §9.2), the `texture` constraint (block / arpeggio, improv-only), `target` (the 3rd on beat 1).

### 3.4 Measurement and feedback

- **Verdict:** AM §3.2, as scales.
- **Logged only:** **shift gap**: the IOI across each octave shift ÷ the median IOI (the hand's jump); logged **guess** 1.3.
- **Lines:**

| Miss | en | he |
|---|---|---|
| shift gap (information) | "A gap at each octave shift (bar 2). Move the thumb under before the top note." | "רווח בכל מעבר אוקטבה (תיבה 2). העבירו את האגודל לפני הצליל העליון." |
| wrong chord tone | "B♭ instead of B in bar 3: G major has B. Again at ♩60." | "B♭ במקום B בתיבה 3: בסול מז׳ור יש B. שוב ב־♩60." |
| uneven / hands / stop / under target | as §2.4 | as §2.4 |
| redirect (exists) | "You played the scale. This one is the arpeggio." | "ניגנתם סולם. כאן — הארפג׳ו." |

### 3.5 Pieces

| L | Pieces (CC row) | Coach |
|---|---|---|
| 3 | Bach Little Preludes BWV 939, 926, 999 (CC #41–43) | `FIGURE_LINE.arpeggios` / `broken-chords` → `arpeggios-8` / `-1` |
| 4 | Burgmüller *Inquiétude* (CC #49); Heller Op. 46 (CC §3, No. 7 on ABRSM 2025–26 G5 [CC checked]) | → `-21`, `-8` |
| 5 | Bach Invention 8 BWV 779 (CC #59, ABRSM 2025–26 G5 [V CAL §3.4]), Invention 13 (CC #61) | → `-21` |
| 6 | Beethoven *Für Elise* (CC #73) LH arpeggio | → `-18` |
| 7 | Bach WTC I Prelude in C BWV 846 (CC #98), Grieg *Butterfly* (CC #91), Mendelssohn Op. 19 No. 1 (CC #87) | → `-19`, `-17` |
| 8 | Chopin Op. 10 No. 1 (CC §3 "8+"), Debussy *Rêverie* (CC #123) | → `-17` |

No piece variant credits Arpeggios (LBC §6.1).

### 3.6 Where served

As scales (§2.6). By key: candidate per round; warm-up only scales.

### 3.7 Content gaps

None empty. Note: `-4` (dom 7th) sits at L6 HS; A6-T asks dom 7ths **HT 4 octaves** at G6 too, which `-16` (L6) carries: consistent.

### 3.8 Sources

LBC §1 [V], CAL §3.2 and §8.3 [V], the 0.78 factor (RCM ratio) [V CAL §1.2].

---

## 4. Technique · fingers

### 4.1 Level table

No ABRSM technical exercises; Trinity sets exercise groups ("finger and wrist", "co-ordination", "tone, balance and voicing") from Initial [V CAL §2; VAR §2.10 cites p.27–30], with their notes in Trinity's own books (copyright; not used); RCM études from L1 [V CAL §2]. So the content order is [I] below L6, anchored on speed (the level's scale speed for five-finger and Hanon figures) and on the double-note and octave cells the boards do set.

| L | Own grade | App content at L | k | Target | Slow |
|---|---|---|---|---|---|
| 0 | T0 exercises [V]; R Prep A pentascales [V] | `k-first-1, -2, -5, -6`, `fingers-1` five-finger, `fingers-2` Hanon 1 | 0 | 1.8 nps (CAL §8.6 cap follow-up: today 2.77) | — |
| 1 | Trinity "finger & wrist" [V] | `fingers-3`, `k-indep-1`, `k-indep-9` held notes | 0 | 2.0 | — |
| 2 | [I] | `fingers-4` trills, `-5` repeated notes, `-6` Hanon all keys, `-15` Hanon 2–5 HT, `k-indep-3/10` two voices in a hand | 0 | 2.2 (CAL §8.3: `fingers-6/-15` stay L2 at ≤ 2.2) | — |
| 3 | [I] | `k-indep-2` held chord, `k-keyx-4` waltz / stride bass leaps | 0 | 2.7 | — |
| 4 | [I] | `fingers-16` Hanon 6–10 HT, `k-keyx-2` octave leaps | 1 | 3.3 / F 3.33 | — |
| 5 | ornaments in G5 repertoire [V CC] | `fingers-9` ornaments, `fingers-17` Hanon 11–15, `k-keyx-1/6` broken octaves | 1 | 4.0 / 3.67 | — |
| 6 | **T6-T p.115: C major in 3rds one hand ♩60 [V]**; ABRSM double 3rds G7 | `fingers-10` held 1 + 5, `fingers-11` measured trills 6–8 a beat, `fingers-18` Hanon 16–20, `advanced-4` double 3rds / 6ths, `advanced-5` leaps | 1 | 4.8 / 4.0; double notes ♩60 (T6) | — |
| 7 | A7-T p.42 double 3rds HS; RCM chromatic in octaves L10 [V CAL §3.3] | `fingers-12` repeated chords / rotation, `fingers-13` Czerny velocity, `advanced-3` octaves, `advanced-8` crossing, `advanced-10` chromatic octaves HT | 1 | 5.3 / 4.33; double 3rds 𝅗𝅥46 / 54 | — |
| 8 | A8-T p.45 staccato double 6ths; RCM L9 octave scales [V] | `fingers-14`, `advanced-1` octave scales, `advanced-9` minor octaves, double 3rds LH | 2 | 5.9 / 4.67; 3rds ♩80 (T8-T) | — |

### 4.2 Ladder inside each level

**Dimensions:** P pattern (five-finger → held notes → trills → repeated notes → two voices in a hand → double notes → octaves → leaps / crossing / rotation); H (one hand → HT); N rate (notes a beat, trills measured: 4 → 6 → 8); K; tempo; A.

| L | Steps in order |
|---|---|
| 0 | F0.1 `k-first-1` posture, finger numbers → F0.2 `k-first-5` C, G, F positions → F0.3 `k-first-2` C position HT → F0.4 `k-first-6` HS then HT → F0.5 `fingers-1` five-finger patterns → F0.6 `fingers-2` Hanon 1 |
| 1 | F1.1 `fingers-3` held-note independence → F1.2 `k-indep-1` two fingers held → F1.3 `k-indep-9` the same in harmonic minor |
| 2 | F2.1 `fingers-5` repeated 4-3-2-1 → F2.2 `fingers-4` trills on pairs → F2.3 `k-indep-3` two voices in a hand → F2.4 `k-indep-10` → F2.5 `fingers-15` Hanon 2–5 HT → F2.6 `fingers-6` Hanon all keys (at ≤ 2.2 nps) |
| 3 | F3.1 `k-indep-2` hold a chord, weak fingers move → F3.2 `k-keyx-4` bass leaps (waltz / stride) |
| 4 | F4.1 `k-keyx-2` octave leaps → F4.2 `fingers-16` Hanon 6–10 HT → **combo + `loud`, `accent group-first` or `artic staccato`, ×1** |
| 5 | F5.1 `fingers-9` ornaments → F5.2 `fingers-17` Hanon 11–15 → F5.3 `k-keyx-1` broken octaves → F5.4 `k-keyx-6` → combo ×0.92 |
| 6 | F6.1 `fingers-10` hold 1 + 5 → F6.2 `fingers-11` measured trills 6 then 8 a beat (N) → F6.3 `advanced-4` double 3rds, then 6ths → F6.4 `advanced-5` leaps → F6.5 `fingers-18` Hanon 16–20 → combo ×0.83 |
| 7 | F7.1 `fingers-12` rotation → F7.2 `advanced-3` octaves (staccato, chromatic, HT) → F7.3 `advanced-8` crossing + double 6ths in more keys → F7.4 `advanced-10` chromatic octaves HT → F7.5 `fingers-13` Czerny velocity → combo ×0.81 |
| 8 | F8.1 `fingers-14` repeated notes all keys → F8.2 `advanced-1` octave scales → F8.3 `advanced-9` minor octave scales, double 3rds LH → combo k = 2 |

### 4.3 Combination

- Valid: loud, loud-shape (≥ 6 notes), accent (`group-first`, `every-2/4` on regular figures; never on trills: no stable groups [I]), artic (staccato five-finger from L0, VAR), artic-shape (L5), balance (only HT forms, `rh-over`), swing (8th figures only; never trills or 16ths), click (`thinnable`), place, slow (practice), register.
- **Never pedal:** the finger legato is the skill, and fingers items have no harmony changes (VAR §2.7).
- Load: VL priors. Trills and repeated notes have the highest μ at a level (rate-bound); expect the budget to admit one axis only until the base is at target (VL §4.4).
- Improvisation: `interval-set` (steps only) on five-finger pools at L0–L1 lines stages (VS Part B).

### 4.4 Measurement and feedback

- **Verdict:** AM §3.2; measured trills by their written count per beat (fingers-11).
- **Logged only:** **trill rate** = notes per beat over the trill's span vs the written rate; **evenness of the weak pair** (4-5) = the IOI CV of the notes struck by the pair, from the written fingering.
- **Lines:**

| Miss | en | he |
|---|---|---|
| trill short | "Trill 5 notes a beat (aim 6) in bar 2. Again at ♩60." | "טריל של 5 צלילים לפעמה (יעד 6) בתיבה 2. שוב ב־♩60." |
| held note released | "The held C let go in bar 1. Keep it down to the end of the bar." | "ה־C המוחזק שוחרר בתיבה 1. החזיקו אותו עד סוף התיבה." |
| double notes split | "The 3rds were not together in bar 3: 35 ms apart (aim ≤ 25 ms). One step slower." | "הטרצות לא יחד בתיבה 3: הפרש 35 מ״ש (יעד עד 25 מ״ש). צעד אחד לאט יותר." |
| uneven, wrong, stop, under target | as §2.4 | as §2.4 |

(Held-note release reads note-off, which every MIDI take records; double-note sync uses the existing chord-onset spread. No new measure gates.)

### 4.5 Pieces

Études track (CC §3): Czerny Op. 599 (L0–1), Op. 821 (L0–2), Op. 139 (L1–4), Lemoine Op. 37 (L1–3), Duvernoy Op. 176 (L1–3), Duvernoy Op. 120 (L3–5), Burgmüller Op. 109 (L5–7, No. 10 on ABRSM 2025–26 G6 [CC checked]), Czerny Op. 849 (L5–7), Op. 299 (L6–8), Cramer–Bülow (L7–8+), Brahms 51 Exercises WoO 6 (all), Hanon (all). Pieces: Burgmüller *Arabesque* (CC #22, L2), *La Bergeronnette* (CC #45, L3); Scarlatti K. 380 (CC #95, L7: repeated notes, trills); Mozart K. 331 iii (CC #110, L8: broken octaves).
- Coach: `FIGURE_LINE` five-finger → `fingers-1`; trills → `fingers-4, -11`; ornaments → `fingers-9`; repeated notes → `fingers-5, -14`; octaves → `advanced-1, -3`; double notes → `advanced-4, -8`; leaps → `advanced-5, -8`; hand crossing → `advanced-8` (drillLink.ts:44–51).

### 4.6 Where served

As scales. By key: candidate.

### 4.7 Content gaps

None empty. **Sourced order inside a level** (the audit's "missing") is [I]; §4.2 makes it explicit. The CAL §8.6 cap (L0 1.8, L2 2.2) is a follow-up already logged.

### 4.8 Sources

CAL §3.3 [V], LBC §1 [V], CC §3 (PD études, first publication dates [M] in CC), Trinity exercise groups [V CAL §2] (names only).

---

## 5. Technique · hands

### 5.1 Level table

No board grades hand independence as a test [V CAL §3.4]. Anchors: ABRSM sight-reading HS to G1, HT from G2 [V A2-S]; Trinity "co-ordination" exercise group from Initial [V CAL §2]; Bach Invention 8 on ABRSM 2025–26 G5 [V]; T8-S p.80–81 "duplets, triplets; different dynamics in each hand" [V]. Everything else [I].

| L | Own grade | App content at L | k | Target | Slow |
|---|---|---|---|---|---|
| 1 | Trinity co-ordination group [V names only]; A1-S still HS | **none (KNOWN_EMPTY)** | 0 | — | — |
| 2 | A2-S first HT reading [V] | `k-keyx-5` scale over a LH ostinato | 0 | the item target | — |
| 3 | [I] (canon: invention texture = G5, CAL says strict +1 to +2) | `k-indep-6`, `-11` legato vs staccato; `k-keyx-3` canon a beat later; `k-keyx-7` | 0 | item | — |
| 4 | [I] | `advanced-2` 3:2, 4:3; `k-indep-4` LH ostinato under a RH melody | 1 | ×1 | — |
| 5 | Invention 8 G5 [V] | `k-indep-5` different rhythms per hand | 1 | ×0.92 | — |
| 6 | [I] | `k-indep-8` a touch per hand, a held note over triplets | 1 | ×0.83 | — |
| 7 | [I] | `advanced-6` polyrhythm hands swapped; `k-keyx-8` register jumps | 1 | ×0.81 | — |
| 8 | **T8-S: different dynamics in each hand; duplets and triplets [V]** | `advanced-7` polyrhythm more keys; `advanced-11` moving figures; `k-indep-13` RH line over a walking bass | 2 | ×0.80 | — |
| 8+ | 5:4, 7:4 (`k-rhythm-6`, BEYOND_L8, credits Subdivision) | | beyond | | |

### 5.2 Ladder inside each level

**Dimensions:** R relation between the hands (same rhythm → one holds / one moves → ostinato → touch per hand → canon (offset) → 3:2 → 4:3 → swapped → moving figures); T touch per hand; G register distance; K; tempo; A.

| L | Steps in order |
|---|---|
| 1 | **H1.1–H1.3 (gap, Q1):** contrary five-finger HT; one hand holds a whole note while the other plays quarters; hands alternate by bar |
| 2 | H2.1 `k-keyx-5` scale over a LH ostinato |
| 3 | H3.1 `k-indep-6` legato vs staccato → H3.2 `k-indep-11` minor → H3.3 `k-keyx-3` canon → H3.4 `k-keyx-7` canon in minor + the ostinato |
| 4 | H4.1 `k-indep-4` LH ostinato under a melody → H4.2 `advanced-2` 3:2, then 4:3 → **combo + `balance rh-over` (natural) or `loud`, ×1** |
| 5 | H5.1 `k-indep-5` different rhythms per hand → combo ×0.92 |
| 6 | H6.1 `k-indep-8` touch per hand, held note over triplets → combo ×0.83 |
| 7 | H7.1 `advanced-6` swapped → H7.2 `k-keyx-8` register jumps → combo ×0.81 |
| 8 | H8.1 `k-indep-13` line over walking bass → H8.2 `advanced-7` → H8.3 `advanced-11` moving figures → **combo k = 2: `balance` (T8-S "different dynamics in each hand") + 1** |

### 5.3 Combination

- Valid: loud (both hands one level), loud-shape (L5 per hand, with balance, VAR §3.3), artic (not on items whose content already sets a touch per hand: `k-indep-6/-11/-8`), **balance `rh-over` / `lh-over`** (the natural pair), click (only steady 4/4 items: not on polyrhythm, `thinnable`), slow (practice; slow polyrhythm is genuinely harder: the gaps lengthen [I]).
- **Conflicts:** accent ✗ on canon and polyrhythm (the pattern fights the cross-grouping; VAR §7 "time-family: never"); swing ✗ on polyrhythm (no 8th pairs); place ✗ (two different rhythms: no one placement mean [I]); pedal ✗ (hides each hand's touch; △ L4 only on `k-indep-4` melody over an ostinato with harmony changes [I]); hand-split ✗ (VAR §3.3: re-assigns the hands).
- **Double counting.** Cross-rhythm credits Hands (`k-indep-5`, `advanced-*`) while `k-rhythm` credits Subdivision. A take is filed in one sub-area (STEP_SUB, one row per step); a polyrhythm variation is never offered on a `k-rhythm` base (VAR §7), so no take credits both.
- Load: VL priors; the strongest expected coupling is hands × balance (per-hand velocity on top of per-hand rhythm): the sim §9 H4 watches the learned γ there.

### 5.4 Measurement and feedback

- **Verdict:** AM §3.2 per hand (notes are split by the item's written hand; MIDI pitch decides the hand only through the written part), hands sync on shared onsets (`thresholds(band).hands`).
- **Logged only:** per-hand IOI CV; the cross-rhythm offset of each hand's notes against the shared beat.
- **Lines:**

| Miss | en | he |
|---|---|---|
| cross-rhythm | "Right hand's 2nd note 70 ms early in the 3:2 (aim ≤ 9 % of the gap). Next take untimed, then ♩60." | "הצליל השני של יד ימין מוקדם ב־70 מ״ש ב־3:2 (יעד עד 9% מהמרווח). בפעם הבאה בלי טמפו, ואז ♩60." |
| touch leaked | "The left hand went legato in bar 2 (asked: staccato). Again at ♩72." | "יד שמאל ניגנה לגאטו בתיבה 2 (נדרש: סטקטו). שוב ב־♩72." |
| canon entry | "Second hand entered half a beat late (aim: one beat after). Again." | "היד השנייה נכנסה חצי פעמה באיחור (יעד: פעמה אחרי). שוב." |
| others | as §2.4 | as §2.4 |

### 5.5 Pieces

| L | Pieces (CC row) | Coach (`FIGURE_LINE`) |
|---|---|---|
| 1 | Petzold Minuet BWV Anh. 114 (CC #12), Anh. 113 (#14), Purcell Z. 649 (#19), Mozart K. 2 (#20) | `polyphony-hand` → `k-indep-3`; `independence` → `k-indep-4, -8` |
| 2 | BWV Anh. 119–121 (CC #31–33) | as above |
| 3 | Mozart K. 15a, K. 3 (CC #35–36); Schumann *Fröhlicher Landmann* (#38, LH melody) | |
| 4–5 | Bach Invention 1 (CC #54), Invention 8 (#59, G5 [V]) | |
| 6 | Bach Inventions 14, 6 (#76–77) | `cross-rhythm` → `k-indep-5` |
| 7 | Debussy Arabesque No. 1 (#96, 2-against-3) | → `k-indep-5` |
| 8 | Chopin Fantaisie-Impromptu (#116, 4 against 3); Bach WTC II G BWV 884 (#113) | → `advanced-11` |

Jazz (PD): Joplin *The Entertainer* (CC #84, L6) and *Maple Leaf Rag* (#109, L8): RH syncopation over a steady stride LH, the jazz-side hands texture (credits Hands via the coach's `independence` link; the stride LH credits Solo · left hand by its own drills).

### 5.6 Where served

As scales. By key: candidate (L1 empty until filled).

### 5.7 Content gaps

| Gap | Fill |
|---|---|
| **hands@1** (KNOWN_EMPTY) | Q1. Default: (a) **PD excerpts** with hand alternation and held-note-against-moving-hand from Beyer Op. 101 and Czerny Op. 599 (CC §3, PD, first published 1851 / 1836), entered from a PD edition and checked; (b) **generator patterns** with no melody: contrary five-finger HT, one hand holds while the other moves, hands alternate by bar. A five-finger pattern is a technical figure like `fingers-1`, not composed music (memory `no-claude-composed-music` is about written pieces) |

### 5.8 Sources

CAL §3.4 [V / U as marked there], LBC §1 [V], CC [V for listings it marked checked].

---

## 6. The `hand-split` axis (owner 2026-12-08)

### 6.1 What it is (code today)

- `A('hand-split', 'organisation', …, built: true)` (variationAxes.ts:62); `splitChords`, `splitPlan`, `splitsFor` (variationAxes.ts:316–366).
- The same voicing, another LH / RH split: the lowest `lh` notes in the LH, the rest in the RH; each hand ≤ an octave (`SPLIT_REACH` 12); splits ≠ the natural split; offered from content tier 3 (`SPLIT_FROM_TIER`).
- **Valid material:** piano, every note in a chord set, each chord ≥ 3 different notes struck together, no held notes; never k-ear, free comping, voice-leading choice, improvisation or phrase items (variationAxes.ts:319–321).
- **Not graded:** "a MIDI keyboard cannot tell which hand played a key, so the split itself is never graded" (variationAxes.ts:302–303).

### 6.2 Range and ladder

| L (item tier) | Offered | In-level order |
|---|---|---|
| 0–2 | natural split only | — |
| 3 | 3-note chords: 1+2, 2+1 | the split nearest the natural one first (fewest LH notes moved), then the other |
| 4–5 | 4-note voicings (rootless, shells + tensions, block 7ths): 1+3 → 3+1 → 2+2 | 1+3 first (the RH keeps the voicing shape), 2+2 last (both hands span the most) [I] |
| 6–8 | drop 2 / drop 3 / drop 2&4, two-hand voicings, 9ths (5 notes): every split that fits | the owner's own example: drop 2 / drop 3 6th chords (memory `voice-leading-default`, `hand-split-axis`) |

### 6.3 How it counts (decision, [I])

- **Never toward k_req** of `combo` (LBC §2.2): k counts measured axes; an unmeasurable split cannot prove concurrency.
- **Toward the load cap K and the budget B:** yes, it is a real demand (VAR §3.3 already counts "other axes" toward the cap). Prior: VL §3.2 row by the base area's gap (it credits the base area, VL §2 table); γ learned.
- **Credit:** none of its own; the take credits the base item as a plain take would (notes and time). The cell id carries `:split-<lh>` (variationAxes.ts:496) so its own tempo record exists for the load model.
- **Feedback:** no miss line. The brief names the split in one line ("Split 1+3: the left hand plays the lowest note."), as the memory asks.
- **Conflicts:** balance ✗, `artic split` ✗ (VAR §3.3), pedal ✗ (SPEC-PEDAL §6.3), beat-position accents and `place` ✗ (VAR §3.3 "other axes"), lefthand / melodychords bases ✗ (they fix each hand's part), improvisation ✗.

---

## 7. Harmony & voicings · build and connect

### 7.1 Build: level table

No board tests chord building at the keyboard [V CAL §3.12]. Anchors: RCM tonic triads Prep A–L3, dominant 7th chord L5, diminished 7th L6 (R5-T p.45, R6-T p.53 [V CAL]); RCM triad inversions L1 (R1-T p.19); Trinity improvisation harmonic stimulus I, V at Initial … 7ths G6, 9ths G8 (T·S p.80–81 [V CAL]); ABRSM Jazz Performance G6–8 "comping voicing" [V CAL §2]. Jazz voicing rows below G6: **[I]**.

| L | Own grade (anchor) | App content at L | k | Target | Slow |
|---|---|---|---|---|---|
| 0 | RCM tonic triads; Trinity I, V [V] | `k-sharm-7/8` triads on every degree, arpeggiated | n/a | item target | — |
| 1 | RCM inversions L1 [V] (inversions themselves sit at L4 in the app: lenient, CAL) | `k-first-10` chord symbols, block | n/a | item | — |
| 2 | [I] jazz | `voicings-2` 7ths root position, `voicings-3` shells ii–V–I, `k-ctone-1` one note six triads | n/a | item | — |
| 3 | [I] | `k-sharm-9/10` block triads melody on top, LH root; `k-reharm-1` altered dominants in ii–V–I | n/a | item | — |
| 4 | Trinity 7ths G6 / RCM 7th L5 → the app's L4 is one early (CAL §8.3 put `k-sharm-11/12` here: "RCM 7th chords L5; Trinity 7ths G6") | `k-sharm-11…14` 7ths on every degree, `-43/44` triad inversions, `-53/54` open triads, `-57/58` shells on every degree, `voicings-4` rootless A/B, `jazz-4` upper-structure triads, `k-ctone-2` | n/a | item | — |
| 5 | RCM dom 7th chord L5 [V] | `k-sharm-15/16` drop 2, `-47/48` 9ths arpeggiated, `-49…52` 7th inversions, `-59` quartal 3-note, `-62` rootless LH every degree, `harris-9/10` 6th-dim drop 2/3, `voicings-7` So What, `k-reharm-3` ballad, `k-dimcol-1` | n/a | item | — |
| 6 | RCM dim 7th L6; ABRSM Jazz Perf. G6 [V] | `k-sharm-17/18` drop 3, `-35, -55/56` drop 2&4, `-60` quartal 4-note, `-61` two-hand A/B, `-63/64` block 9ths, `k-sixdim-1`, `voicings-8/9`, `k-ctone-3`, `k-dimcol-2` | n/a | item | — |
| 7 | Jazz Perf. G7 [V names] | `k-sixdim-4` spreads, `k-theory-2` upper structures, `k-sharm-33/34, -36, -40, -41` Harris elevator and shells, `k-ctone-4` tensions, `k-dimcol-3/4` | n/a | item | — |
| 8 | Trinity 9ths G8 [V]; Jazz Perf. G8 | `k-sixdim-6/7/13/14`, `voicings-16`, `k-reharm-8/10/22`, `k-theory-3`, `k-sharm-26/39`, `k-ctone-7`, `k-dimcol-5…7` | n/a | item | — |

- **k = n/a** (LBC §4.9, kept): build is recall at tempo; the one natural extra axis (`balance top`) is Touch · balance's own evidence. Combinations on build items **are offered** (they credit Touch / Time), they are just not required for Build's level.

### 7.2 Connect: level table

Anchors: Trinity improvisation I–V at Initial, IV at G2, 7ths G6, iii G7 (T·S p.80–81 [V CAL]); RCM I–V–I L5, I–IV–V–I L7, I–VI–IV–V6/4–V–I L9 [V CAL §3.13]; ABRSM aural cadences G6–8 (identify) [V]; ABRSM Jazz Performance G6–8 comping voicing at tempo with a band [V CAL §2]. Jazz rows below L6 [I].

| L | Own grade (anchor) | App content at L | k | Target | Slow |
|---|---|---|---|---|---|
| 0 | Trinity I–V Initial [V] | `cadences-1` I–IV–V–I in C, G, F; `cadences-11` i–iv–V–i | 0 | item | — |
| 1 | — | **none (KNOWN_EMPTY)** | 0 | — | — |
| 2 | Trinity IV G2 [V] | `cadences-3` all keys, `-8` half cadences, `voicings-1` triads smooth, `k-vl-1/2/3`, `k-cadlib-27` | 0 | item | — |
| 3 | [I] jazz | `k-vl-4` close 7ths, `k-cadlib-1/2/3/28/29` shells, guide tones, ii–V–I in inversions, `k-reharm-11` borrowed iv | 0 | item | — |
| 4 | keyboard-harmony tradition ≈ G5 [U, CAL]; Trinity 7ths G6 | `cadences-2/4/6/7/14`, `voicings-5/6/13`, `k-reharm-2`, `k-vl-5` cycle, `k-cadlib-6` rootless | 1 | ×1 | — |
| 5 | RCM I–V–I L5 [V] | `cadences-9/10/15`, `k-vl-6` drop 2, `k-mediant-1/2`, `k-gig-1`, `k-cadlib-10/30/31/33` secondary dominants | 1 | ×0.92 | — |
| 6 | ABRSM Jazz Perf. G6 [V]; Trinity 7ths G6 | Neapolitan / aug. 6th (`cadences-5/12`), rule of the octave (`-16`), `harris-13`, `k-sixdim-2/3`, `k-reharm-12/23`, `k-vl-7/8`, `k-keys-1…4, -7`, `k-sharm-19/20`, `k-mediant-3`, `k-gig-3`, `k-cadlib-4/5/14/23/24/26/34/36/37/39/40` | 1 | ×0.83 | — |
| 7 | RCM I–IV–V–I L7 [V]; Trinity iii G7 | `cadences-13` German +6, `voicings-10` tritone sub, `k-reharm-6/13/14/24`, `k-keys-5/6/8`, `k-sharm-21…25, -37/38`, `k-mediant-4`, `k-tpair-17`, `k-gig-5/7`, `k-cadlib-8/17/18/20/21/32/35/38/41` | 1 | ×0.81 | — |
| 8 | RCM L9 cadential 6/4 progression [V] | `k-sixdim-5, -8…12`, `voicings-12/15`, `k-reharm-4/9/15/16/17/19/20`, `k-theory-5`, `k-keys-9…12`, `k-sharm-31/32/42`, `k-tune-7…10`, `k-ctx-7/11/12`, `k-ctone-5/6`, `k-mediant-5…8`, `k-tpair-18`, **`k-gig-9…12` (§7.7)**, `k-cadlib-9/12/15/16/22/25` | 2 | ×0.80 | — |
| 8+ | Coltrane changes (BEYOND_L8, CAL §8.3) | | beyond | | |

Keys: K_H(L) = K_T(L − 1), L0 C, G, F (PBS §4.2).

### 7.3 Ladders inside each level

**Build dimensions:** S size (triad → 7th → 9th → 11 / 13); P position (root → inversions → open / spread → drop 2 → drop 3 → drop 2&4); F form (arpeggiated → block → LH root + RH chord → two-hand); N naming (degree → symbol); D set (one scale's degrees → minor and Harris scales → every colour); hand-split (from L3).

**Connect dimensions:** length (2 chords → cadence → turnaround → tune form); voicing (triads → close 7ths → shells → guide tones → rootless → drop 2 / 3 → four-way close → two-hand → quartal); motion (root position → nearest inversion → voice-led with a held common tone); harmony (diatonic → secondary → borrowed → chromatic and substitutes); K_H keys; rhythm (whole notes → comping rhythm, which is Comping's).

| L | Build steps in order | Connect steps in order |
|---|---|---|
| 0 | B0.1 `k-sharm-7` → B0.2 `k-sharm-8` | C0.1 `cadences-1` C, G, F → C0.2 `cadences-11` minor |
| 1 | B1.1 `k-first-10` symbols, block | **C1.1 gap (Q3): `k-vl-1` triads to the nearest inversion in C, G, F, D min** |
| 2 | B2.1 `k-ctone-1` one note, six triads → B2.2 `voicings-2` 7ths root position → B2.3 `voicings-3` shells ii–V–I | C2.1 `voicings-1` triads I–IV–V smooth → C2.2 `k-vl-2` over a bass, every key → C2.3 `cadences-8` half cadences → C2.4 `cadences-3` all keys → C2.5 `k-cadlib-27` ii–V–I triads → C2.6 `k-vl-3` guide tones |
| 3 | B3.1 `k-sharm-9` → B3.2 `k-sharm-10` → B3.3 `k-reharm-1` altered dominants (+ hand-split 1+2 / 2+1 from here) | C3.1 `k-cadlib-28` ii7–V7–I root position → C3.2 `k-vl-4` close 7ths → C3.3 `k-cadlib-29` inversions → C3.4 `k-cadlib-1` shells → C3.5 `-2` guide tones → C3.6 `-3` substitutes → C3.7 `k-reharm-11` borrowed iv |
| 4 | B4.1 `k-sharm-43/44` triad inversions → B4.2 `-53/54` open triads → B4.3 `-11/12` 7ths arpeggiated → B4.4 `-13/14` block 7ths → B4.5 `-57/58` shells every degree → B4.6 `k-ctone-2` → B4.7 `voicings-4` rootless → B4.8 `jazz-4` upper structures | C4.1 `cadences-2` I–IV–I6/4–V7–I → C4.2 `-14` → C4.3 `-6/-7` plagal, deceptive → C4.4 `-4` ii6–V7–I, the circle → C4.5 `k-vl-5` cycle → C4.6 `voicings-6` blues with shells → C4.7 `voicings-13` / `k-cadlib-6` rootless → C4.8 `k-reharm-2` minor ii–V–i two hands → C4.9 `voicings-5` one-minute changes → **combo: + `balance top`, `pedal legato` or a Time axis (LBC §4.9), ×1** |
| 5 | B5.1 `-49…52` 7th inversions → B5.2 `-15/16` drop 2 → B5.3 `harris-9/10` → B5.4 `-47/48` 9ths → B5.5 `-59` quartal, `voicings-7` → B5.6 `-62` rootless LH every degree → B5.7 `k-reharm-3` ballad → B5.8 `k-dimcol-1` | C5.1 `cadences-10` inverted V7 → C5.2 `-15` → C5.3 `-9` Phrygian half cadence → C5.4 `k-vl-6` drop 2 → C5.5 `k-cadlib-10` → C5.6 `-30/31` secondary dominants → C5.7 `-33` ii–V to every degree → C5.8 `k-mediant-1/2` → C5.9 `k-gig-1` → combo ×0.92 |
| 6 | B6.1 `-17/18` drop 3 → B6.2 `-55/56, -35` drop 2&4 → B6.3 `-60` quartal 4 → B6.4 `-63/64` 9ths block → B6.5 `-61`, `voicings-9` two-hand → B6.6 `voicings-8`, `k-ctone-3`, `k-sixdim-1`, `k-dimcol-2` | C6.1 `cadences-12` → C6.2 `-5` Neapolitan / aug. 6th → C6.3 `-16` rule of the octave → C6.4 `k-vl-7/8` → C6.5 `k-keys-1…4, -7` → C6.6 `k-cadlib-14/34/36/37/39/40, -4/5` → C6.7 Harris borrowing `k-sharm-19/20`, `k-sixdim-2/3`, `harris-13` → C6.8 `k-reharm-12/23`, `k-mediant-3`, `k-gig-3`, `k-cadlib-23/24/26` → combo ×0.83 |
| 7 | B7.1 `k-ctone-4` → B7.2 `k-theory-2` → B7.3 `k-sixdim-4` → B7.4 Harris `k-sharm-33/34/36/40/41` → B7.5 `k-dimcol-3/4` | C7.1 `cadences-13` → C7.2 `voicings-10` → C7.3 `k-reharm-14/13/6/24` → C7.4 `k-keys-5/6/8` → C7.5 `k-cadlib-17/18/20/21/8/32/35/38/41` → C7.6 Harris `k-sharm-21…25, 37/38` → C7.7 `k-mediant-4`, `k-tpair-17`, `k-gig-5/7` → combo ×0.81 |
| 8 | B8.1 `k-theory-3` → B8.2 `k-reharm-22/8/10` → B8.3 `voicings-16` → B8.4 `k-sixdim-6/7/13/14` → B8.5 `k-sharm-39/26` → B8.6 `k-dimcol-5…7` → B8.7 `k-ctone-7` | C8.1 `k-reharm-15/16/20/9/17/19/4` → C8.2 `k-keys-9…12` → C8.3 `k-cadlib-9/12/15/16/22/25` → C8.4 `k-sixdim-5, 8…12` → C8.5 `k-mediant-5…8`, `k-tpair-18` → C8.6 tunes: `k-tune-7…10`, `k-ctx-7/11/12`, `voicings-12/15`, `k-theory-5`, `k-sharm-31/32/42`, `k-ctone-5/6` → combo k = 2 |

### 7.4 Combination

- **Build:** chord-drill row of VAR §7: loud, loud-shape (≥ 6 chords [I]), accent `turn-top` / `turn-bottom` only, balance `top` (L3), artic, artic-shape (L5), pedal (≥ 4 changes: chord-per-degree sequences, L4), click, place (L4), slow (practice), **hand-split (L3, its home)**, `colour` (♯9 on V7/iii, V7/vi, variationAxes.ts:384). Swing only on comping-rhythm forms (none in build). k = n/a.
- **Connect:** the same plus pedal `legato` / `harmonic` as its natural partner (SPEC-PEDAL §6.2 lists cadences, voicings, `k-vl`, `k-keys`, `k-sharm` connect steps), `licks` on ii–V shapes (Vocabulary, VAR: never with beat-position values). R3 partners: `balance top`, `pedal legato`, a Time axis (LBC §4.9).
- **Load:** VL priors. Known: pedal adds no surcharge of its own (SPEC-PEDAL §6.4); expected strongest coupling: connect × pedal × `loud-shape` at L8.
- **Improvisation constraints:** `note-pool` chord tones / 3rds and 7ths (guide tones from `k-vl-3` / `k-cadlib-2`), `target` (the 3rd on beat 1), `sequence` through the chords, `texture` block / arpeggio, `colour`.

### 7.5 Measurement and feedback

- **Verdict (frozen):** chord sets by pitch class and voicing shape (`harmonyGrade.ts`, `analyze.ts` chord sets), voice-leading items by their own engine (`g.vl`), timing by AM §3.2 on chord onsets.
- **Logged only:** **motion cost** = total semitones moved between consecutive voicings vs the minimal-motion voicing of the same chords (memory `voice-leading-default`); **chord-onset spread** (the notes of one chord, ms).
- **Lines:**

| Miss | en | he |
|---|---|---|
| wrong chord tone | "Chord 3 (D–7): F A C E is F maj7; D–7 needs D. Again at ♩72." | "אקורד 3 (D–7): F A C E הוא F maj7; ל־D–7 צריך D. שוב ב־♩72." |
| late chord | "Chord 5 came half a beat late (aim within a quarter). Next take one step slower." | "אקורד 5 הגיע באיחור של חצי פעמה (יעד עד רבע). בפעם הבאה צעד אחד לאט יותר." |
| voicing redirect (exists) | "You played close position. This one is drop 2." | "ניגנתם בפריסה צפופה. כאן — דרופ 2." |
| jumpy top voice (connect, information) | "Top voice leapt a 5th into bar 3; a step or a held note fits. Keep the common tone." | "הקול העליון קפץ קווינטה לתיבה 3; צעד או צליל מוחזק מתאימים. השאירו את הצליל המשותף." |
| rolled chord | "Chord notes spread over 80 ms (aim ≤ 25 ms). Strike them together." | "צלילי האקורד התפזרו על 80 מ״ש (יעד עד 25 מ״ש). הקישו יחד." |

### 7.6 Pieces

**Classical** (CC; PD): build and connect have no `FIGURE_LINE` tag today (the tags are technique figures; `voicing` maps to `control-6`, a Touch step, drillLink.ts:52). Repertoire that trains them:

| L | Pieces | What it trains |
|---|---|---|
| 0–2 | Köhler Op. 190 (CC #5), Beyer Op. 101 No. 39 (#18), Tchaikovsky *Morning Prayer* (#29, 4-voice chorale) | I–IV–V in a melody-and-chord texture; chorale voice leading |
| 3–4 | Schumann Op. 68 No. 1, 10 (#27, #38); Grieg *Arietta* (#52) | chord changes under a melody |
| 5 | Chopin Preludes Op. 28 Nos. 7, 20 (#69, #71) | block-chord voicing, cadences (No. 20 is a chord progression study) |
| 6–8 | Schumann Op. 68 No. 30 (#89, chorale), Bach chorales (CC classical library, "Bach first (chorales too)", memory `classical-library`) | four-part voice leading = connect's classical core |

**Jazz:** chord charts of US-PD-era tunes (chord progressions are not protected, `heads.ts` header; melodies are not needed for build / connect). Candidates, all US publications ≤ 1930 [U until each chart is checked against period sheet music, the heads.ts rule]: 12-bar blues forms (W. C. Handy, *St. Louis Blues*, 1914), *After You've Gone* (1918), *Indiana* (1917). Checked PD heads already in the app: the Foster and Root songs (heads.ts, commit `92a1202e6`).

**Piece coach:** no technique variant (LBC §6.1). Proposal (amendment, §11): a `cadence` / `chord-change` figure tag so a learned piece's cadence bars link to `cadences-*` / `k-vl-*` at the piece's key, like the technique tags do.

### 7.7 Content gaps

| Gap | Fill |
|---|---|
| **connect@1** (KNOWN_EMPTY) | Q3. Default: `k-vl-1` (triads to the nearest inversion) gains an L1 tier in K_H(1) = C, G, F + D minor; anchor R1-T p.19 (tonic triads and inversions at RCM L1 [V CAL §3.2]). The L2 tier keeps every key |
| **`k-gig-9…12` on app-written heads** (*Back Porch Blues*, *Night Ferry*, heads.ts:102, 117; gig.ts:173 says they "are tunes written for this app") | They break CLAUDE.md "No Claude-composed music" (memory `no-claude-composed-music`, 2026-11-21; the heads date from 2026-11-14). **Fix:** move the four items to KNOWN_EMPTY-waived and serve the same section-by-section engine on a checked PD head or a chord-chart-only form (blues; rhythm changes needs no melody). Not a question: the rule is already the owner's |
| build has no `FIGURE_LINE` tag | amendment §11 |
| jazz rows unanchored below L6 | none to fill: [I] stays honest; ABRSM Jazz G1–5 has no voicings [V] |

### 7.8 Sources

CAL §3.12–§3.13 [V / U as marked], LBC §1, §4.9 [V], PBS §4.2 [V], heads.ts header (law note [V-repo]; but see §11 item 7), memory `us-copyright-law` [A].

### 7.9 Where served (build and connect)

| Place | How |
|---|---|
| By topic | Harmony tree rows (PBS §6.1: 10 + 16 rows), ordered by §7.3 |
| By key | candidates; spine (harmonised 3rds / triads / 7ths, PBS §6.1); K_H(L) |
| Daily workout | the harmony share (unchanged) |
| Path | units (unchanged) |
| Level test | plain items, no combination |
| Rounds | plain items (VAR §7) |
| Comping / Solo / Improvisation | voicings and progressions re-used as those areas' material; credited there, never here (one STEP_SUB row per step) |

---

## 8. Pairwise compatibility: group A × every other piano axis and sub-area (owner emphasis)

**How to read.**
- **✓** combines (in one take for a variation axis; for a sub-area, a shared item or a valid link exists) from the level shown, or from the axis's own opening (VAR §2.10) when no level is shown. **✗** conflicts (the reason). **△Ln** only from level n (item or learner level as VAR / VL state), or only on the named form.
- For two **material** sub-areas, "one take" means one item: a take has one base material (VAR §4). Where they meet through another area, the cell names the link and where the credit goes. No take credits two material sub-areas (STEP_SUB: one row per step).
- **Load:** the default is VL §3.2's prior by the gap g (c = 0.29 / 0.20 / 0.13 / 0.08 for g = 0 / 1 / 2 / ≥ 3) with γ = 0.85 per extra axis, learned per learner (VL §6). A cell gives a number only where one is known; "prior" means the default. No interaction cost is read from the boards (LBC §1: Trinity's lower tempo is F, not a cost).
- **Sourced pairs** are bold.

### 8.1 Touch

| Other | scales | arpeggios | fingers | hands | hand-split | build | connect | Load |
|---|---|---|---|---|---|---|---|---|
| `loud` | ✓ L0 (p/f); **T4-T p.109 "f or p" per scale** | ✓ L0; **T4-T "f or p" on arpeggios** | ✓ L0 | ✓ one level for both hands; ✗ with `balance` in the same take (`levelOf` pools the hands, VAR §3.3) | ✓ | ✓ | ✓ | prior |
| `loud-shape` | ✓ L1 (1–2 bars, ≥ 6 notes); △L7 `hairpin` over a whole scale HT (**T7-T p.118**) | ✓ L1; △L7 whole arpeggio HT | ✓ L1 (≥ 6 notes) | △L5 a shape per hand with `balance` held (VAR §3.3) | ✓ | ✓ (≥ 6 chords [I]) | ✓ (a cadence swell) | prior; a shape + its start level = one axis (VAR §3.2) |
| `accent` | ✓ L0 `beat-1`; △L4 cross-accents on regular figures | ✓ as scales | ✓ `group-first`, `every-2/4`; ✗ on trills (no stable groups [I]) | ✗ on canon and polyrhythm (fights the cross-grouping; VAR §7 time-family) ; ✓ on ostinato items | `turn-top` / `turn-bottom` ✓; beat-position values ✗ (VAR §3.3) | `turn-top` / `-bottom` only (VAR §7 chord row) | as build | prior |
| `artic` | ✓ staccato on five-finger L0; △L4 staccato one hand (**T4-T**; A5-T HS); △L6 staccato HT (**A6-T p.39**) | △L4 one hand; △L6 HT | ✓ L0 five-finger; trills ✗ (length undefined at trill speed [I]) | ✓ on same-touch items; ✗ on `k-indep-6/-11/-8` (the item already sets a touch per hand); `split` ✗ on hands items (it is their content) | `legato` / `staccato` ✓; `split` ✗ (VAR §3.3) | ✓ (staccato chords) | ✓; ✗ with any pedal-down value | prior |
| `artic-shape` | △L5; with `loud-shape` △L6 (two gradients, ≥ 16 notes each) | △L5 | △L5 | △L6 [I] | ✓ (≥ T6 with a shape) | △L5 (≥ 6 chords) | △L5 | prior; two gradients only ≥ L6 |
| `balance` | △ HT only, `rh-over` / `lh-over` (VAR §7); ✗ with `loud` | △L3 HT only | △ HT forms only | ✓ L1 `rh-over` (natural); **T8-S "different dynamics in each hand"** = the L8 pair | ✗ (both re-assign the hands, VAR §3.3) | △L3 `top` (credits Touch; never Build's k, LBC §4.9) | △L3 `top`; an R3 partner from L4 (LBC §4.9) | prior; expected strongest coupling with hands (sim H4) |
| `pedal` | ✗ (no harmony change; VAR §2.7) | △L4 only HT broken chords with ≥ 4 changes (SPEC-PEDAL §6.2); ✗ one-chord runs | ✗ (finger legato is the skill) | ✗; △L4 only `k-indep-4` (melody over an ostinato with ≥ 4 changes) [I] | ✗ (the bass hand defines the change, SPEC-PEDAL §6.3) | △L4 (≥ 4 changes) | ✓ L4 `legato`; L6 `harmonic`; L7 `half` over a pedal point (SPEC-PEDAL §6.1) — the natural partner | no surcharge (SPEC-PEDAL §6.4); coupling with `loud-shape` learned |

### 8.2 Time

| Other | scales | arpeggios | fingers | hands | hand-split | build | connect | Load |
|---|---|---|---|---|---|---|---|---|
| `pulse` (sub-area, its own `k-vocab-1/10` steps) | ✗ one take (Pulse items are their own material); the link is `click` / `slow` below | ✗ one take | ✗ one take | ✗ one take | — | ✗ one take | ✗ one take | — |
| `subdivision` (sub-area; `k-rhythm`) | △L3 its content shows in `scales-11` (rhythm variants, credits Scales); the `rhythm` axis (dotted) on parallel single-line scales | ✗ (no transform) | ✗ | ✗ polyrhythm credits Hands, `k-rhythm` credits Subdivision: never both (§5.3) | — | ✗ | △ comping-rhythm forms only (VAR §7 chord row) | prior |
| `oddmeter` (sub-area, L6) | ✗ as a variation (meter is content, no transform); `k-odd` is its own material | ✗ | ✗ | ✗ [I] | ✗ | ✗ | ✗ | — |
| `swing` | ✓ L1 `triplet`, ♩90–260 on single-line drills (VAR §7) | ✓ (8th material) | △ 8th figures only; ✗ trills, 16ths | ✓ on 8th ostinato items; ✗ polyrhythm (no 8th pairs) | △ comping-rhythm forms only | ✗ (block chords; no 8th pairs) | △ comping rhythms only | prior; time-feel axes enter one at a time (RCA) |
| `click` (sparse) | ✓ `thinnable` (steady 4/4, no groups, coach.ts:241) | ✓ | ✓ | △ steady 4/4 items only; ✗ polyrhythm and canon (groups) | ✓ | ✓ | ✓; `24` the natural pair with swing | prior |
| `place` | △L4 ✓; ✗ with `accent` (VAR §3.3) | △L4 | △L4 | ✗ (two rhythms: no single placement mean [I]) | ✗ (VAR §3.3 "other axes") | △L4 | △L4; ✗ with pedal | prior |
| `slow` | ✓ practice credit only (LBC §4.8; VL §9.6) | ✓ practice | ✓ practice | ✓ practice (slow cross-rhythm is harder [I]) | ✓ practice | ✓ practice | ✓ practice; ballad progressions at the Pulse floor | a separate record, never folded into a fast take (VL §9.5): no load term |

### 8.3 Comping, Solo piano, Improvisation, Reading, Pieces

| Other | scales | arpeggios | fingers | hands | hand-split | build | connect |
|---|---|---|---|---|---|---|---|
| Comping | ✗ one take; link: a scale over a comped LH is an Improvisation take, credits Lines | ✗ one take | ✗ | △L5 the LH comps while the RH plays (k-ctx, `k-tune`): credits Comping or Lines, never Hands | ✓ △L3 on comping chord items (`splitChords` valid on block voicings) | link: comping re-uses build's voicing types (credit Comping) | link: comping = connect + rhythm + band (credit Comping) |
| Solo · left hand | ✗ one take | ✗ | ✗ | ✓ link: `k-keyx-5`, `k-indep-4`, `k-indep-13` are LH patterns under a RH (credit Hands) | ✗ (the pattern fixes each hand) | link: shells and rootless in the LH (`k-sharm-62`, credits Build) | link: ballad LH progressions (`k-lh`, credits Left hand) |
| Solo · melody with chords | ✗ | ✗ | ✗ | △L4 `k-indep-4` is the closest form (credits Hands) | ✗ (the melody hand is fixed) | link: `k-sharm-9` block triads with the melody on top (credits Build) | link: `k-vl-8` harmonise a melody, it stays on top (L6, credits Connect) |
| Improvisation · lines | ✗ one take (a fixed scale and a free line cannot both be graded); link: `note-pool` = the scale (VS §9.2), `interval-set`, `sequence` | link: `note-pool` chord tones, `texture` arpeggio constraint | link: `interval-set` steps on five-finger pools (L0–1) | link: a lines stage over a LH pattern | ✗ (`splitChords` returns null on improvisation) | link: `texture` block, `colour` | link: guide tones → `target` (the 3rd on beat 1), `sequence` through the chords |
| Improvisation · vocabulary | △ `licks` on the `k-sharm` shapes only (VAR: never with beat-position values) | ✗ | ✗ | ✗ | ✗ | ✗ | △L4 licks on ii–V shapes (credits Vocabulary) |
| Reading | ✗ one take (reading is fresh and never varied, VAR §7); link: reading passages hold scale fragments | ✗ | ✗ | ✗; link: HT reading from L2 (A2-S) | ✗ | link: chord-symbol reading = `k-first-10` (L1) and the RCM lead-sheet option L5 (R5-S p.46) | ✗ |
| Pieces | ✗ in a piece run; link: `FIGURE_LINE.scales` → `scales-1, 2, 3, 4, 11, 9, 10` (drillLink.ts:39) | link: `arpeggios`, `broken-chords` lines | link: five-finger, trills, ornaments, repeated notes, octaves, double notes, leaps, crossing | link: `polyphony-hand`, `independence`, `cross-rhythm` | ✗ (never alters a performance, VAR §7 rule 1) | ✗ no tag (gap, §11 item 5) | ✗ no tag (gap, §11 item 5) |

### 8.4 Inside group A (the rows against each other)

| | arpeggios | fingers | hands | hand-split | build | connect |
|---|---|---|---|---|---|---|
| **scales** | ✗ one take; DIAG redirect scale ↔ arpeggio exists | link: `fingers-7` Hanon 39–43 (scales and arpeggios) is filed under Scales | link: `k-keyx-5` scale over an ostinato (Hands) | ✗ (no block chords) | link: `k-sharm-3/4` broken 3rds (Scales) ↔ `k-sharm-7/8` triads (Build), same scale set | ✗ |
| **arpeggios** | — | ✗ | ✗ | △L8 `-13` blocked form | link: arpeggiated 7ths (`k-sharm-11/12`, Build) vs arpeggios-7 (Arpeggios): two families, one skill: count once (one STEP_SUB row each) | ✗ |
| **fingers** | | — | link: `k-indep` splits between Fingers (one hand) and Hands (two) | ✗ | ✗ | ✗ |
| **hands** | | | — | ✗ (VAR §3.3) | ✗ | ✗ |
| **hand-split** | | | | — | ✓ L3 (home) | ✓ L3 (home) |
| **build** | | | | | — | link: a progression is built chords connected; Connect owns every step that moves between chords |

---

## 9. Tests and sims (point 10, all sub-areas)

### 9.1 Unit and guard tests

| # | File | Proves |
|---|---|---|
| TA1 | `tests/depthA.ladder.test.ts` | every gating cell of the six sub-areas has ≥ 1 ordered step or is in KNOWN_EMPTY; the §2.2 / §3.2 / §4.2 / §5.2 / §7.3 order is a total order per level; no step listed at two levels |
| TA2 | `tests/depthA.monotone.test.ts` | scope monotone inside a family: an HT form never sits below its each-hand form, an Aeolian never above natural minor, a 4-octave form never below its 1-octave form (fails today on anomalies A1–A4 and A6 of §12 until the re-tiers land) |
| TA3 | `tests/depthA.compat.test.ts` | the §8 table equals `fits` / `exprFits` data for every axis pair it names (one table, no second layer) |
| TA4 | `tests/handSplitK.test.ts` | a take whose only extra axis is `hand-split` has k = 0 for `combo` (R3) but counts 1 toward K and B |
| TA5 | `tests/depthA.lines.test.ts` | each miss kind yields one line with the measured value, the target and the next take's tempo; Hebrew isolates hold no list; no zero line |
| TA6 | `tests/depthA.shadow.test.ts` | the five logged measures (crossing bump, shift gap, trill rate, motion cost, chord spread) are written to the take log and change no verdict (same verdicts with and without them on the golden takes) |
| TA7 | `tests/noComposedHeads.test.ts` | no served item draws a melody from a head that is not PD-checked (`k-gig-9…12` waived until replaced) |

### 9.2 Sims (the real functions: `stepsOfSub`, `contentTier`, the selector, `promote()`)

| # | File · learner | Proves |
|---|---|---|
| S1 | `tests/depthA.learners.sim.test.ts` · L0 beginner, 40 sessions, scales + arpeggios | meets the L0 → L2 steps in §2.2 / §3.2 order; never offered an axis above its working level; the first combination only at L4 |
| S2 | same file · L8 expert, clean first takes | reaches each sub-area's L8 combo in ≤ 2 sessions a level (VL §5.4); hand-split never satisfies `combo` |
| H4 | `tests/handsBalance.sim.test.ts` · strong hands (alone p 0.9), weak balance (p 0.4) | the learned γ for hands × balance stays out of the hands alone share (LBC §6A.4) |

### 9.3 Shadow log and calibration (no live change)

- Each logged measure writes `m` (the value) beside the verdict on every take of its sub-area.
- **Review with the 2027-01-08 shadow numbers** (memory `shadow-review-2027-01-08`): the share of clean takes that the logged measure would flag; agreement between two re-takes in one session (target ≥ 80 %).
- A logged threshold becomes a line (information only) when it agrees ≥ 80 % on re-takes; it gates only by an owner decision (memory `pass-rule-freeze`).

### 9.4 Build chunks (agent-hours, padded)

| Chunk | What | h |
|---|---|---|
| A-1 | in-level order as data (`STEP_ORDER` beside STEP_SUB) + By topic row order; TA1 | 3 |
| A-2 | the six re-tiers (§12) and the 4 content cells (G-S0, G-S1a/b by option tier, G-S7 generator form), guard TA2 | 4 |
| A-3 | lines (§2.4, §3.4, §4.4, §5.4, §7.5) through the one feedback engine (DIAG / LBC §6A.3), TA5 | 4 |
| A-4 | shadow measures, TA6 | 3 |
| A-5 | hand-split k rule, TA3–TA4 | 1.5 |
| A-6 | `k-gig-9…12` waiver and chart-only form, TA7 | 1.5 |
| A-7 | hands@1 and connect@1 per Q1 / Q3 | 1 |

---

## 10. Owner questions (each with a default) — answered 2026-12-14: the owner approved every default

1. **Hands @ Level 1 (now empty).** Fill it with (a) PD excerpts (Beyer Op. 101, Czerny Op. 599) and (b) melody-free generator patterns (contrary five-finger, one hand holds while the other moves)? **Default: both**; (b) is a technical figure, not composed music.
   - עצמאות ידיים ברמה 1 ריקה: למלא בקטעים מנחלת הכלל (ביֵיר, צ׳רני) ובתבניות אצבע בלי מנגינה? ברירת מחדל: שניהם.
2. **Scales @ Level 1.** ABRSM Grade 1 asks C major hands together, 1 octave, and C contrary, 1 octave (A1-T p.24). Today both sit at L2. Move the C-major 1-octave forms of `scales-16` and `scales-4` to L1 (other keys stay L2)? **Default: yes.**
   - סולמות ברמה 1: להעביר את דו מז׳ור בשתי ידיים ובתנועה נגדית, אוקטבה אחת, לרמה 1 כמו ב־ABRSM? ברירת מחדל: כן.
3. **Connecting chords @ Level 1 (now empty).** Give `k-vl-1` (triads to the nearest inversion) a Level-1 form in C, G, F and D minor (RCM L1 inversions)? **Default: yes.**
   - חיבור אקורדים ברמה 1 ריק: להוסיף משולשים להיפוך הקרוב ב־C, G, F ו־D מינור? ברירת מחדל: כן.

Decided without a question (technical, [I]): hand-split never counts toward `combo`'s k (§6.3); the six re-tiers of §12 follow the existing Level = Grade rule [A 2026-12-11] and need no new decision; the `k-gig` heads follow the existing no-composed-music rule.

---

## 11. Amendments wanted in other specs (not applied here)

1. **SPEC-LEVELS-BY-COMBINATION §2.2 / §4.8–4.9:** "k counts **measured** variation axes; `hand-split` (unmeasured on MIDI) counts toward K and B, never toward k_req". Point §4.8–4.9's (a) columns to this doc's ladders.
2. **SPEC-VARIATIONS §3.3:** add the rows of §8.1–8.2 that it lacks: `hand-split` × `pedal` ✗, × `place` ✗; hands-items × `accent` / `swing` / `place` ✗; fingers trills × `accent` / `artic` / `swing` ✗.
3. **SPEC-VARIATION-LOAD §2:** `hand-split`'s prior reads the base area's gap (named in its table row, today implicit).
4. **CALIBRATION-PIANO-GRADES §8.6:** add G-S0, G-S1a/b, G-S7 and the §12 anomalies to the follow-ups.
5. **SPEC-REPERTOIRE-READING §2.9 / drillLink:** harmony figure tags (`cadence`, `chord-change`, `block-chords`) mapped to `cadences-*`, `k-vl-*`, `k-sharm-9/13`, so pieces link to Build and Connect.
6. **SPEC-PRACTICE-BY-SUBAREA §10:** the KNOWN_EMPTY sources for `hands@1` and `connect@1` become Q1 / Q3's fills.
7. **heads.ts header** (code comment, not a spec): its "PD worldwide only" rule predates the owner's US-law rule (memory `us-copyright-law`, CLAUDE.md); and "(b) an original melody written for the app" contradicts the 2026-11-21 rule. Reword when `k-gig` is fixed.
8. **AUDIT-AXIS-DEPTH §2:** scales, arpeggios, fingers, hands, build, connect move to "full" when this spec is accepted (feedback lines and sources added; jazz rows stay [I] by design).
9. **SPEC-DIAGNOSTIC-FEEDBACK:** Technique and Harmony get measured-vs-target lines beside the redirects (§2.4, §3.4, §4.4, §5.4, §7.5).
10. **SPECS-INDEX:** list this file under SPEC-PIANO-DEPTH group A.

---

## 12. Tier anomalies found (in-level order broken today)

| # | Where | What | Proposed re-tier | Basis |
|---|---|---|---|---|
| A1 | scales | `scales-19` Dorian **each hand** at L4, `scales-20` Dorian **hands together** at L3 | `scales-19` → L3, before `scales-20` | scope monotone (LBC §2.5) |
| A2 | scales | `k-modes-1/2` Aeolian at L8; Aeolian = natural minor, which `scales-6` / `-15` teach at L2 | `k-modes-1` → L3, `k-modes-2` (HT) → L3 | same notes as A2-T's natural minor (CAL §3.1) |
| A3 | scales | Lydian / Phrygian / Locrian **HT** (`scales-23, -25, -27`) at L8; each hand at L4 / L5 / L5 | one level after each hand: L5 / L6 / L6 | [I], the HS → HT step elsewhere is one level (Dorian, Mixolydian) |
| A4 | scales | 6th-diminished: `scales-30` (1 octave each hand) at L8 after `harris-1` (L5) and the minor `scales-31` (L6); `harris-25` (minor) at L2 before the major | `scales-30` → L5 with `harris-1`; `harris-25` → L6 with `scales-31` | [I] jazz; minor after major, 1 octave before 4 |
| A5 | scales | `scales-14` reads L6 at its level id; CAL §8.3 moved its m3-apart form to L7 and M6 to L8 | check the per-option tiers; if the id still serves the M6 form at L6, split it | CAL §8.3 [V-repo] |
| A6 | scales | bebop dominant each hand `k-modes-3` L5; HT `k-modes-4` and `scales-34` at L8 | HT → L6 | [I], as A3 |

None changes a pass rule; each moves where a step counts. Stored passes keep their tier (AM §2.6: levels never fall). The daily-plan golden will move (as CAL §8.5b's did); test TA2 pins the new order.
