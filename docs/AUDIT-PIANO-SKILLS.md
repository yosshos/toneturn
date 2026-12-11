# Audit: the piano skill areas, checked to the end (2026-12-11)

## תקציר בעברית

1. עשרת תחומי הפסנתר (Technique, Touch, Time, Harmony & voicings, Comping, Solo piano, Improvisation, By ear, Sight-reading, Repertoire) מכסים את כל מה שמבחני ABRSM / RCM / Trinity / AMEB בוחנים בכלי עצמו. שמיעה ותאוריה יושבות בקורס Ear. אין תחום חסר.
2. Touch ו־Time הם תחומים "לא שגרתיים": במבחנים הם קריטריונים בתוך היצירות (ABRSM: pitch, time, tone, shape, performance) ולא רכיב נפרד. ממליץ להשאיר אותם, כי MIDI מודד אותם טוב יותר מכל בוחן. הראיות שלהם צריכות לבוא בעיקר מנגינה קיימת.
3. מה שחסר הוא רמה מתחת לתחומים: פדל, איזון קולות, ארטיקולציה, זיכרון ו־transposition. ממליץ שיהיו עדשות (lens), לא תחומים חדשים. אצבעות וידיים עצמאיות כבר עדשות בתוך Technique.
4. שני מיפויים שגויים ב־areaMap: `k-pop` (ליווי פופ) ממופה ל־Repertoire, אבל SPEC-CONTENT-GAPS כותב לו שורות Comping. `k-keylick` (ליקים בכל הסולם, 20 רמות) ממופה ל־Repertoire, למרות שהוא תרגיל שנמדד. ממליץ להעביר את הראשון ל־Comping ואת השני ל־Improvisation.
5. מדידה מיידית מכל טייק MIDI: דיוק תווים, תזמון (SD, CV, drift), אחידות velocity, סנכרון ידיים, אורך תו (kdr) ופדל CC64. דינמיקה, איזון וארטיקולציה ניתנים לשיפוט רק כשיש יעד: סימון בתווים, variant או brief.
6. עמדת הבעלים ("רוב הראיות מטייקים קיימים") נכונה ל־Technique, Touch (מ־T1), Comping (צ׳ארטים), Sight-reading, Repertoire, ורובה גם ל־Time. בספרייה יש 352 יצירות פסנתר, 25–53 לכל רמה, ו־20–50 מהן בכל רמה בזמן קבוע (strict).
7. העמדה לא נכונה ל־Harmony בשלבים הנמוכים, ל־Improvisation (ביצירה כתובה אין בחירה, כלומר אין ראיה), ל־Solo piano (Alberti / stride ביצירות: 0–7 לכל רמה) ול־By ear (צריך חומר שלא נשמע).
8. אזהרה: "ambient" (מדידה מכל טייק) לא קובע דרגה לפי SPEC-AMBIENT-EVIDENCE. הוא רק מעכב הצעת סבב. דרגה מגיעה מקטעי יצירה שמשמשים פריטי סבב מוכרזים. לכן הדיוק של הגלאים קריטי. בבדיקה שלי, תג `leaps` נמצא ב־37 מתוך 46 יצירות ברמה 1. זה חשוד.
9. היקף התוכן החדש בפועל: כ־80 רמות. כולן הרחבות פרמטריות של סוגים קיימים, בלי מוזיקה שאני כותב. SPEC-CONTENT-GAPS v2 מבקש כ־120. החיסכון העיקרי הוא ב־Time (מ־33 לכ־8), אם קטע מיצירה strict עם קליק דליל ייספר כפריט Time ב־T0–T2.
10. מה צריך להיבנות כדי שזה יעבוד: בדיקת דיוק גלאים (P0), קליק דליל על קטעי יצירה, ו־chordify ל־Harmony עם בדיקת בעלים.

---

**Scope.** Piano only (`keys` course). This audit is read-only apart from this doc.

**Inputs:**
- `src/engine/areaMap.ts`, `docs/SKILLS-REFERENCE.md`, SPEC-CONTENT-GAPS v2, SPEC-AMBIENT-EVIDENCE v2, SPEC-VARIATIONS v1 and SPEC-SKILLS-FIX v2 (all on `skills-fix` @ c9c27a5c7);
- `.claude/docs-src/AUDIT-SKILLS-MEASUREMENT.md`;
- `docs/RESEARCH-EXERCISE-GAPS-PIANO.md`.

**New measurement.** One throwaway vitest probe on this branch (deleted, not committed) over `libraryFor('piano')` and `figuresOfLibrary`. Its numbers are marked **[probe]**.

**Facts used elsewhere.** Exam and method facts come from web sources named in §6. A fact I could not confirm from a primary or secondary source is marked **[unverified]**.

## 0. The numbers this audit stands on

| Fact | Value | Source |
|---|---|---|
| Piano library pieces listed, per level L0…L8 | 30 · 46 · 53 · 42 · 25 · 27 · 38 · 38 · 53 (352) | [probe] (CG v2 says 360: it counts excerpts beside their full pieces) |
| … with strict timing (a grid exists, so Time can be judged) | 29 · 46 · 50 · 41 · 23 · 20 · 30 · 33 · 40 | [probe] |
| … études | 15 · 30 · 35 · 22 · 14 · 1 · 3 · 1 · 6 | [probe] |
| … jazz-roots shelf (rags, early jazz) | 0 · 0 · 0 · 0 · 6 · 2 · 8 · 6 · 2 | [probe] |
| Pieces with a detected figure, by family: `k-indep` / `fingers` / `scales` / `arpeggios` | 11·34·40·32·23·26·37·38·53 / 20·24·36·32·8·16·24·30·42 / 2·24·20·16·7·13·26·25·40 / 11·16·23·20·8·14·11·23·42 | [probe] |
| … `accomp` (Alberti) / `control` (voicing) | 1·3·3·4·3·4·0·0·7 / 0·0·1·6·7·5·4·6·19 | [probe] |
| Score marks per level: dynamics contrast / top line over chords / pedal | 0·19·20·15·10·10·16·10·27 / 5·31·35·28·24·19·27·33·49 / 0·0·1·0·2·5·7·4·10 | CG v2 §7.0 (measured 2026-12-11) |
| Articulation marks | only L0–L2: 6 · 20 · 5; files from L3 up carry none | CG v2 §7.0 |
| Sight-reading windows into pieces | 0 · 0 · 12 · 22 · 192 · 224 · 196 · 0 · 222 | CG v2 §6.5 |
| Charts | songbook 40 PD (+7 own, never counted) · realMusic 31 · heads 11 | CG v2 §7.0 |
| Drill levels per area T0…T8 | see SKILLS-REFERENCE summary; Touch 17, Time 14, By ear 24, Reading 17 in total | SKILLS-REFERENCE |
| Timed MIDI exercises whose timing is thrown away / ranked | ≈ 729 / 14 (≈ 98 %) | AE v2 §3 G1 |
| MIDI exercises whose velocity is thrown away / ranked | ≈ 726 / 17 | AE v2 §3 G2 |

**Detector warning [probe].** The passage detector finds `leaps` in 37 of 46 L1 pieces. It finds an `advanced`-family figure in 41 of 46, and `double-notes` in 29 of 46. For Level 1 pieces (Gurlitt, Türk, Beyer), these numbers are not plausible. The tags are probably real intervals, not leaps or double notes as a technique demand. CG v2's P0 precision audit (40 hand-checked spans, a 0.9 gate) is therefore a hard precondition for counting any span supply below. Until P0 passes, every span column here is an upper bound.

---

## 1. The app's areas against established programs

### 1.1 What the programs examine (verified)

| Program | Components | Weight |
|---|---|---|
| **ABRSM** Practical Grades | 3 pieces; scales & arpeggios; sight-reading; aural | 30 + 30 + 30 / 21 / 21 / 18 (of 150; pass 100). Pieces are marked on **pitch, time, tone, shape, performance** |
| **ABRSM Jazz Piano** | pieces with a notated head **and an improvised section**, played unaccompanied; scales (pentatonic, modal, blues at G1–5); quick study (play at sight, **or reproduce a phrase by ear and improvise a response**); aural | marks per component not confirmed **[unverified]** |
| **RCM** Certificate Program | repertoire, études, technical tests (scales, chords, arpeggios), ear tests, sight reading (incl. rhythmic reading) | marks per level not fetched **[unverified]** |
| **Trinity** Piano | pieces; technical work (scales, arpeggios, **exercises**); supporting tests (Initial–G5: two of sight reading, aural, **improvisation**, musical knowledge; G6–8: sight reading + aural or improvisation) | 66 / 14 / 20 (of 100) |
| **AMEB** Comprehensive | I technical work; II studies and pieces; III aural, sight-reading, general knowledge | — |
| **Faber Piano Adventures** (method) | Lesson, Theory, Performance, **Technique & Artistry** books. Pedal enters at 2A ("held throughout"), the damper pedal in three ways at 2B (incl. connected pedalling), "Pedal by Ear" at 3A. Alberti and waltz bass, one-octave arpeggios at 3A | — |
| **Alfred, Bastien, Gieseking–Leimer** | not fetched in this pass **[unverified]**; standard method contents assumed only where Faber confirms them | — |
| **Berklee** | private piano: **sight-reading** and **chord-symbol terminology and voicing**; Berklee Online Jazz Piano: blues, swing, standards, bossa; Advanced: Afro-Latin and gospel **comping and improvisation** | — |
| **Barry Harris** | 6th-diminished scale and harmony, half-step rules, drop-2 from the 6th-dim scale, dominant families from the diminished | repo canon `docs/BARRY-HARRIS-THEORY.md`; web: workshop notes and lessons |
| **Open Studio** | beginner: listen & imitate, groove, swing feel, shell voicings, basic scales; Expansions: **comping, solid time, solos**; Siskind **Solo Piano** (ballads, medium tempo); trading fours over bass | — |
| **Levine, *The Jazz Piano Book*** | left-hand voicings, scales and modes, improvisation, chords, **comping** (Ch. 21), fourth chords (Ch. 13), upper structures (Ch. 14), pentatonics (Ch. 15) | chapter numbers from the repo's earlier verified pass (RESEARCH-EXERCISE-GAPS-PIANO) |
| **Aebersold** | play-along volumes: Vol. 1 (minor chords, random keys), Vol. 2 blues, Vol. 3 ii–V | Vol. 1 contents partly **[unverified]** |
| **Piano Marvel** | practice mode (waits), play mode (scores, feedback), 25 000 songs and 3 000 exercises, **SASR**: an adaptive sight-reading test, 90 levels, MIDI-scored | how it scores timing or dynamics is not published |
| **Simply Piano, Flowkey, Skoove, Playground Sessions** | song and lesson paths with note-listening feedback and wait mode; Skoove adds human teachers | none publishes a skill-area model or a dynamics / pedal assessment **[unverified beyond marketing pages]** |

**Takeaways:**
- Every exam board weights **pieces** most: ABRSM 60 %, Trinity 66 %.
- Every exam board examines **technical work** and **sight-reading** separately.
- None examines touch or time as a separate component. They are criteria inside the pieces.
- The jazz programs add **voicings, comping, improvisation and solo-piano texture**.
- No app found has ranked skill areas. Piano Marvel's SASR is the closest analogue to a measured area, and it covers Sight-reading only.

### 1.2 Verdict per app area

| App area | Programs that have it | Verdict | Why |
|---|---|---|---|
| **Technique** | ABRSM scales; RCM technical tests + études; Trinity technical work + exercises; AMEB technical work + studies; Faber T&A | **standard** | Keep. Finger and hand independence stay lenses inside it (CG v2 §7.1: a separate axis would rank the same takes twice) |
| **Touch** | ABRSM "tone" (inside pieces); Faber T&A artistry and pedal; Levine voicing balance (implied) | **unusual as an area, keep** | MIDI measures velocity, note length and CC64 better than an examiner hears them. It is the only place the app's classical learners get credit for pedal and voicing. **Add sub-tracks** (§4 change 3) |
| **Time** | ABRSM "time" (inside pieces); Open Studio "solid time"; jazz trading and band | **unusual as an area, keep** | Most of its evidence should come from other areas' takes (§3) |
| **Harmony & voicings** | Berklee chord symbols and voicing; Levine; Harris; RCM chords in technical tests | **standard (jazz), partial (classical)** | Keep |
| **Comping** | Open Studio Expansions; Berklee advanced; Levine Ch. 21 | **standard (jazz / pop)** | Keep. Absorb `k-pop` (§4 change 1) |
| **Solo piano** | Open Studio Solo Piano; ABRSM Jazz (pieces played unaccompanied); Faber 3A Alberti / waltz bass | **standard** | Keep separate from Comping: Comping is rhythm behind someone, Solo piano is self-sufficient texture. Their evidence does not overlap (AUDIT-SKILLS-MEASUREMENT §5: 0 %) |
| **Improvisation** | ABRSM Jazz (improvised sections, quick study); Trinity supporting test; Aebersold; Harris | **standard (jazz), optional (classical)** | Keep, gated in classical focus as now |
| **By ear** | ABRSM Jazz quick study by ear; Open Studio "listen & imitate"; ABRSM aural (sung / spoken, in Ear) | **standard** | Keep |
| **Sight-reading** | all four boards; Berklee; Piano Marvel SASR | **standard** | Keep. Quick study at the top is ABRSM Jazz practice |
| **Repertoire** | all four boards (the largest component) | **standard** | Keep. Drill families inside it are mis-placed (§4 change 2) |

**Nothing to merge or split at area level.** Every merge candidate (Harmony + Comping, Comping + Solo piano, Time + Technique) has 0 % shared evidence and different round contents (AUDIT-SKILLS-MEASUREMENT §5.1–5.3). The one split candidate, Touch into Dynamics / Balance / Pedal, would leave three areas with 1–3 drill levels each. A sub-track rule inside Touch gives the same guarantee at no cost (§4 change 3).

### 1.3 Skills the programs teach: where each lives

| Skill | In programs | In the app today | Recommendation |
|---|---|---|---|
| Voicing / balance (melody over accompaniment) | ABRSM tone; Faber; RCM repertoire | Touch (`control` voicing levels; analyzeTouch `melody`) | **Touch sub-track "balance"**; main evidence from pieces (top line over chords in 5–49 pieces per level) |
| Pedalling | Faber 2A–3A; ABRSM tone (G6+ repertoire) | Touch (`k-pedal` 3 levels, `control-10`) | **Touch sub-track "pedal"**. Score pedal marks exist only from L4 (0·0·1·0·2·5·7·4·10), so pedal at T1–T4 needs **~4 dedicated levels** |
| Legato / staccato touch | Faber; ABRSM scales (legato **[unverified]**) | Touch (`control`); kdr / overlap on every take | **Touch sub-track "articulation"**: library marks stop at L2, so above L2 the source is the articulation **variants** (VAR) |
| Hand independence | Faber (hands-together coordination) | Technique · independence (`k-indep`); 11–53 pieces per level | lens; no change |
| Finger independence | Faber 2A; Hanon, Dohnányi | Technique · independence (`fingers`, `advanced`) | lens; no change. 3–4–5 work and fingering itself cannot be measured (no fingering in MIDI) |
| Comping | jazz programs | Comping | keep |
| Reading | all boards | Sight-reading | keep |
| Transposition | accompanist and diploma tradition **[unverified as a grade requirement]** | 12-key drills (transposition by design); `k-ear-8` by ear; **none at sight** | **Sight-reading lens "transpose at sight"**, 2–3 levels T6–T8 (RESEARCH-EXERCISE-GAPS-PIANO C9) |
| Improvisation | jazz programs; Trinity | Improvisation | keep |
| Memorization | not required in ABRSM grades **[unverified]**; common teacher goal | piece coach stage `memory` (optional mark, stages.ts:15) | **Repertoire lens "from memory"**; never a gate |
| Études / studies | RCM, AMEB | études → technique families (transfer, 0.5) | keep |
| Aural, musical knowledge | ABRSM, Trinity, AMEB | Ear course (Melody, Harmony, Rhythm, Theory) | out of piano scope |
| Shape / phrasing / interpretation | ABRSM "shape", "performance" | only as dynamics marks and rubato smoothness | **L3: not measured.** Show "not measured" and never guess (AE §4) |
| Ensemble / playing with a band | jazz programs | band in comping drills | inside Comping and Time |

---

## 2. Measurability from MIDI (piano)

Every take gives note onsets, offsets, velocity, CC64 (and CC66 / CC67) and pitch. Each metric below is computed today in `analyzeTake` or `analyzeTouch`. Line numbers are in AE Appendix A.1.

**Legend:**
- **✓** measured and judgeable in **any** take;
- **M** measured in any take, but judged only where a **target** exists (a score mark, a variant, a brief);
- **D** needs a **dedicated** exercise (the evidence is a task, not a property of playing);
- **✗** cannot be measured from MIDI.

| Parameter (metric) | Any take? | Technique | Touch | Time | Harmony | Comping | Solo | Improv | By ear | Reading | Repertoire |
|---|---|---|---|---|---|---|---|---|---|---|---|
| Wrong / missing notes (accuracy) | ✓ | ✓ | – | – | ✓ | ✓ | ✓ | – | ✓ | ✓ | ✓ |
| Onset timing (timingSD, cvR / L, drift) | ✓ in timed takes (not rubato or untimed) | ✓ (evenness) | – | **✓** (owner of the signal, AE O1) | – | ✓ | ✓ | ✓ | – | ✓ | ✓ |
| Tempo reached (nps) | ✓ | **✓** (rate figures only) | – | – | – | – | – | – | – | – | ✓ |
| Velocity evenness (velSD per hand) | ✓ (≥ 12 notes) | – | **✓** | – | – | – | – | – | – | – | – |
| Velocity shape (bandHit, hairpin slope, accentGap, subito) | **M** | – | **M** | – | – | – | – | – | – | – | – |
| Voice balance (melody − accompaniment) | **M** (a melody voice must be known: score voice / hand, or a declared melody) | – | **M** | – | – | – | – | – | – | – | – |
| Articulation (kdr, overlap, early release) | ✓ measured; **M** judged | – | **M** | – | – | – | – | – | – | – | – |
| Pedal (CC64 changes vs harmony changes) | **M** (needs the harmony change points: score marks, or chordify P5) | – | **M** | – | – | – | – | – | – | – | – |
| Hand sync (handsMean, chordSpread) | ✓ (two-hand simultaneities) | ✓ | – | – | ✓ | ✓ | ✓ | – | – | – | – |
| Voice-leading distance | ✓ in chord takes | – | – | – | ✓ | ✓ | – | – | – | – | – |
| Building a voicing from a symbol | **D** | – | – | – | **D** | **D** | – | – | – | – | – |
| Choosing notes over changes (rule checks) | **D** | – | – | – | – | – | – | **D** | – | – | – |
| Playing back unheard material | **D** (first contact) | – | – | – | – | – | – | – | **D** | – | – |
| Playing unseen material | **D** (first contact) | – | – | – | – | – | – | – | – | **D** | – |
| Time with less click (thinned click) | **D** (announced) | – | – | **D** | – | – | – | – | – | – | – |
| Playing from memory | **D** (score hidden) | – | – | – | – | – | – | – | – | – | lens |
| Fingering used; hand identity; tone colour beyond velocity; phrasing intent | **✗** | | | | | | | | | | |

**Summary:**
- **Instant in any take:** accuracy, timing, tempo, velocity evenness, hand sync, voice-leading distance.
- **Measured in any take but judged only against a target:** dynamics, balance, articulation, pedal. The library supplies that target for dynamics and balance at L1+, and for pedal only at L4+. For articulation it stops at L2.
- **Need a dedicated task:** building from symbols (Harmony, Comping), improvising, by-ear and sight first contacts, and thinned-click Time.

**Ambient cap.** On MIDI the ambient timing band is measurable only up to Levels 4–5. On the microphone it reaches Levels 2–3 (AE §5.2). Above that, timing evidence must be announced.

---

## 3. Where each area's evidence can come from, and the owner's view tested

**Sources:**
- **(a)** parameters from takes that already happen (drills, pieces, licks, études);
- **(b)** passages from the 352 library pieces, as round items or fresh items;
- **(c)** dedicated exercises.

**Rank vs everyday evidence.** Ambient form (AE L1) **never ranks**. It only holds an automatic round offer. "Evidence extracted from takes" reaches rank in three ways:
- **(b)** spans served as announced round items (CG v2 §8);
- variants (VAR, ≤ 4 units per tier);
- transfer records (0.5 weight, never alone).

| Area | (a) existing takes | (b) library passages | (c) dedicated still needed | Owner's view holds? |
|---|---|---|---|---|
| Technique | 172 drill levels + 56 rungs; licks' and heads' rate figures (AE6) | spans in 2–53 pieces per level per family [probe; precision unchecked] | **0** | **Yes** |
| Touch | velocity and kdr on ≈ 726 MIDI exercises → L1 form; **variants** on any drill (≤ 4 per tier, from T0: 2) | dynamics 0·19·20·15·10·10·16·10·27; top line 5·31·…·49; pedal from L4 only | **T0: ~4** (f / p, legato / staccato on five-finger), **pedal T1–T4: ~4** (held, legato pedal, change with the harmony, half) | **Yes from T1**, except pedal below L4 and articulation above L2 (variants cover articulation) |
| Time | timing on ≈ 729 timed exercises → L1 form (bands to L4–5); displacement / swing variants from T2 | **strict pieces 29·46·50·41·23·20·30·33·40**, played as spans with the tier's sparse click; rhythm spans (syncopation, tuplets) from T3 | **~8** (T0–T1 pulse: quarters on one key, rests, answer on beat 1, click drop-outs) | **Yes, if** a plain strict-piece span with a thinned click counts as a Time T0–T2 item. CG v2 anchors Time spans at T3+ and so writes 33 new levels; this is the main disagreement (§4 change 4) |
| Harmony & voicings | 233 drill levels | chordified chorale and classical phrases → symbol-only charts (P5; owner checks 30 phrases first); 13 chorales | **~9** (cadences, I–IV–V with inversions at T0–T1) | **Partly**: pieces hand you the voicing, so playing them tests reading, not building (AE G15). Only the extracted harmony helps |
| Comping | 75 drill levels | charts: songbook 40 PD (T0–T1), pop 20 (T1–T2), jazz 22 (T4–T6), each in 12 keys | **0** (chart levels are generated) | **Yes, via charts** (not pieces) |
| Solo piano | 57 drill levels | Alberti spans 1·3·3·4·3·4·0·0·7; stride: 20 Joplin items L5–L8 (needs a stride detector) | **~26** generated `k-lh` textures under songbook melodies (T0–T1 most, T3–T7 few) | **No** below T5: the library has too little accompaniment texture |
| Improvisation | 134 drill levels; studio takes once K9 writes `blk:` | **nothing**: a written piece involves no choice; charts give fresh blocks only | **~20** (`k-impro` ports at T0–T1, T3–T4) | **No** |
| By ear | `k-ear` / `k-phrase` generators (≥ 50 distinct at T2, T4–T6, T8); echo games once tiered (AE9) | piece melody spans heard first (P6; up to the piece count per level) | **~8** for T0, T1, T3, T7, where the generators give 36 / 36 / 9 / 22 distinct items | **Partly** |
| Sight-reading | `k-read` generator ≥ 1 000 distinct per tier | read windows 0·0·12·22·192·224·196·0·222; piece first reads | **~3** transposition-at-sight levels (T6–T8, lens); 0 for the minimum | **Yes** |
| Repertoire | piece coach runs | 352 pieces, ≥ 25 per level | **0** | **Yes** |

**Verdict on the owner's view.**

It **holds for 6 of 10 areas**: Technique, Touch from T1, Time (with the sparse-click span rule), Comping (through charts), Sight-reading and Repertoire. Those six carry about 60 % of the classical daily allocation.

It **fails for 4 areas**: Harmony at low tiers, Improvisation, Solo piano and By ear at the thin tiers. The reason is structural, not a content shortage. Their evidence is a *task*: build from a symbol, choose notes, play unheard material. A score cannot pose that task.

Even where it holds, the extraction is only as good as two things:
1. **detector precision**, which is unverified, and the [probe] numbers look inflated;
2. **span rounds being built** (CG P1–P3).

Neither exists yet.

---

## 4. Recommendation

### 4.1 Final piano skill list (names stay English in every language)

| # | Area | One-line definition | Measured parameters (MIDI) | Evidence sources (rank = L2) | Minimum honest content per tier |
|---|---|---|---|---|---|
| 1 | **Technique** | Scales, arpeggios, fingers and both hands, at speed | accuracy, tempo (nps), CV evenness, hand sync; lenses: finger independence, hand independence | drills + rungs; piece / étude spans; `xfer:` | owner rule: 8 levels × 12 keys (met at every tier) |
| 2 | **Touch** | Loud and soft, balance, articulation, pedal | bandHit, hairpin slope, accentGap, subito; melody − accompaniment margin; kdr / overlap; CC64 change vs harmony | marked piece spans; variants (≤ 4); `control`, `k-pedal`; L1 evenness form | 12 items, with **≥ 3 of the 4 sub-tracks present from T2** (dynamics, balance, articulation, pedal) |
| 3 | **Time** | Steady pulse and subdivision, with less and less click | onset SD, CV, drift, swing ratio, under a thinned click | strict-piece spans with the tier's click; rhythm spans T3+; displacement / swing variants; `k-rhythm`, `k-odd`; L1 form | 12 items, **≥ 3 non-piece items** per tier (so a learner without pieces can rise) |
| 4 | **Harmony & voicings** | Building and connecting chords from symbols | chord pitch classes vs symbol, inversion, voice-leading distance, hand sync | drills; symbol-only charts from chordified pieces (after the owner check) | 8 levels × 12 keys |
| 5 | **Comping** | Voicings in rhythm behind a melody or a soloist | chord correctness, rhythm placement vs pattern, band sync | drills; chart levels (songbook, pop, jazz); **+ `k-pop`** | 8 × 12 |
| 6 | **Solo piano** | Both hands alone: left-hand patterns, stride, melody with chords | LH pattern accuracy and timing, hand sync (balance stays Touch's signal, O1) | drills; Alberti / stride spans (T5+) | 8 × 12 |
| 7 | **Improvisation** | Lines over changes, by rules and on unseen changes | rule checks (chord tones on beats, `improvRules`), timing | drills; studio `blk:` (K9); charts as unseen blocks; **+ `k-keylick`** | 8 × 12; unseen-block supply ≥ 50 from T2 |
| 8 | **By ear** | Hear a phrase and play it back, up to a chorus | accuracy of the playback, hearings used | generators; echo games (AE9); piece melody spans (P6) | ≥ 50 distinct fresh items |
| 9 | **Sight-reading** | Play new music from the page; quick study at the top | accuracy, stops, tempo kept, first contact; lens: transpose at sight (T6+) | `k-read` generator; read windows; first reads | ≥ 50 distinct fresh items (met) |
| 10 | **Repertoire** | Pieces and tunes you learned and keep up | run accuracy, stops, tempo; lens: from memory | piece coach | ≥ 8 pieces per tier (met: 25–53) |

### 4.2 Changes vs the current `areaMap.ts`

1. **`k-pop` → `comping`** (from `repertoire`). It is "Pop accompaniment" (T2–T5), and CG v2 §1.1 already writes its T0–T1 rows as Comping. The map and the spec contradict each other today.
2. **`k-keylick` → `improv`** (from `repertoire`). It contains 20 drill levels of approach licks through the scale, ranked by item pass. That is vocabulary, not a performance-round piece. Check `k-tune` / `k-gig` the same way: they are drill-measured tune and bandstand levels inside a performance-round area. Keep them only if their round is the performance run.
3. **Touch sub-tracks.** Add `TOUCH_SUBS = ['dynamics', 'balance', 'articulation', 'pedal']`, used like `TECH_SUBS` in `needSubs`. A Touch round must cover ≥ 2 sub-tracks, so Touch can never rank on dynamics-on-scales alone. This follows VAR §6's own reason for the variant cap. Today's map has a single bucket.
4. **Time: pulse spans count from T0.** A strict-piece span played with the tier's sparse click counts as a Time item at tier = max(the click step's tier, piece level). This amends CG v2 §6.2 ("a Level 1 syncopation is a Time T3 item"): the anchor rule stays for syncopation, but **steady pulse under a thinned click** gets its own anchors (click on every beat T0, on 1 and 3 T1, on 2 and 4 T3). The effect is that Time's new levels drop from 33 to ~8.
5. **Lenses, never areas:**
   - finger independence, hand independence (Technique; already decided in CG v2);
   - transpose at sight (Sight-reading);
   - from memory (Repertoire, from the piece coach's `memory` stage).

   Each is shown with its evidence and has no level.
6. **No area added, removed, merged or renamed.** `def` text changes only for Touch: drop "the top voice" and say "balance".

### 4.3 How much new piano content, honestly

| Area | CG v2 asks | This audit | Difference and why |
|---|---:|---:|---|
| Touch | 9 (+15 v1 rows, partly dropped) | ~8 | T0 basics + a pedal ladder T1–T4 (score pedal marks start at L4) |
| Time | 33 | ~8 | pulse spans from strict pieces (§4.2 change 4) |
| Harmony | 9 | ~9 | same |
| Comping | 0 | 0 | same |
| Solo piano | 26 | ~26 | same: the library has too little texture |
| Improvisation | 20 | ~20 | same: pieces carry no choice |
| By ear | 8 | ~8 | same |
| Sight-reading | 0 for the minimum | ~3 | transposition lens |
| Repertoire | 4 | 0 | 25–53 pieces per level already |
| **Total** | **≈ 120** | **≈ 82** | |

All ~82 are **parametric ports of existing generator kinds** (`kr-pulse`, `control`, `k-pedal`, `cadences`, `k-lh`, `k-impro`, `k-ear`, `k-read`). None is composed music (`no-claude-composed-music`).

**Preconditions.** Without them, the extraction numbers above are not real:
- **P0 detector precision ≥ 0.9.** The probe already shows suspicious tag rates.
- **Span rounds** (CG P1) and **the sparse click on `chunkDrill`** (CG P3).
- **The chordify owner check** before Harmony counts any piece phrase.
- **K9 (`blk:` writer)** before the studio feeds Improvisation.

---

## 5. Open items for the owner (each with my default)

1. Accept change 4 (pulse spans count as Time T0–T2)? **Default: yes.** It saves ~25 levels and matches the owner's view.
2. Touch sub-tracks, with a round needing ≥ 2 of them? **Default: yes.**
3. Move `k-pop` → Comping and `k-keylick` → Improvisation? **Default: yes.** They are mapping errors, not product choices.
4. Transposition at sight and "from memory" as lenses only? **Default: yes.**

---

## 6. Sources

**Exam boards:**
- ABRSM marks (90 / 21 / 21 / 18 of 150; pass 100, merit 120, distinction 130): ABRSM piano syllabus copies (2025–26 PDF, caswells-strings.co.uk; 2019–20 PDF, lessonface.com); piano-composer-teacher-london.co.uk "ABRSM Exam Results". Primary abrsm.org pages were not reached.
- ABRSM marking criteria (pitch, time, tone, shape, performance): thepiano.sg "Marking criteria ABRSM graded practical piano exams"; newschool.ie "Your Guide to ABRSM Music Exams".
- ABRSM Jazz Piano (improvised sections, unaccompanied, quick study at sight or by ear): pianodao.com "ABRSM Jazz Piano grade books" (2026); ABRSM jazz syllabus copy (scribd).
- RCM (repertoire, études, technical tests, ear tests, sight reading): rcmusic.com Piano Syllabus 2022 edition and Certificate Program FAQ.
- Trinity (pieces 66, technical work 14, supporting tests 20; the choice rules): trinitycollege.com "Piano exams at a glance" and the support article "Choosing Technical Work, Supporting Tests & Session Skills".
- AMEB (three sections): University of Adelaide AMEB "Our exams"; AMEB syllabus specifications guide.

**Methods and jazz programs:**
- Faber (pedal at 2A–3A, Technique Secrets): pianoadventures.com Level 2A / 2B / 3A Q&A; Hal Leonard Technique & Artistry listings.
- Berklee: college.berklee.edu piano pages; online.berklee.edu Jazz Piano and Advanced Jazz Piano.
- Open Studio: openstudiojazz.com course pages (Jazz Piano for Beginners, Expansions, Solo Piano by Siskind).
- Levine, *The Jazz Piano Book*: Sher Music; Wikipedia; chapter numbers per RESEARCH-EXERCISE-GAPS-PIANO's verified pass.
- Barry Harris: repo `docs/BARRY-HARRIS-THEORY.md`; "Notes on the method of Barry Harris" (irfu.cea.fr).
- Aebersold: jazzbooks.com / Alfred listings; Vol. 1 contents only partly verified.

**Apps:**
- Piano Marvel: pianomarvel.com home and SASR pages.
- Simply Piano, Flowkey, Skoove: Skoove blog "Skoove vs Simply Piano" and hackernoon "Best piano learning apps in 2026". These are marketing and review sources; no scoring details are published.

**Repo:**
- `skills-fix`: `src/engine/areaMap.ts`, `docs/SKILLS-REFERENCE.md`, SPEC-CONTENT-GAPS v2, SPEC-AMBIENT-EVIDENCE v2, SPEC-VARIATIONS v1, SPEC-SKILLS-FIX v2.
- `.claude/docs-src/AUDIT-SKILLS-MEASUREMENT.md`.
- This branch: `src/engine/drills/analyze.ts`, `touch.ts`, `src/engine/techniqueAreas.ts`, `src/engine/piece/stages.ts`, `src/content/classicalLibrary.ts`.
