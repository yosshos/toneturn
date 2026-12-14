# SPEC — Sight-reading ladder: length and complexity per level and stage, measured like scales (v1.1, 2026-12-14)

Doc status: canonical — v1.1 applies the piano-depth amendment to §7 (last section); proposal v1 for owner review (piano). Not built. It applies the owner's rule of 2026-12-12 (revised the same day): **reading and by-ear are practised and measured the way technique scales are.** That revised rule **replaces** the earlier "3 fresh items passed per level", which appears nowhere below except in §3.0. The rule covers Sight-reading **and** By ear · melodic, harmonic and transpose (§9). Reads with SPEC-PRACTICE-BY-SUBAREA v2 (§3.5, §4), CALIBRATION-PIANO-GRADES (§3.21, §5.3, §8.6), AUDIT-BY-EAR (§4.2–§4.6, §6.1), SPEC-REPERTOIRE-READING v1 (§3), SPEC-AREA-MEASURE v1.3, `src/engine/practice/keySets.ts` (B7a), `src/storage/freshCall.ts`. (2026-12-12)

## תקציר בעברית

1. **השאלה של הבעלים:** האם האורך והמורכבות של קטעי הקריאה מוגדרים לכל **דרגה**, ולכל **שלב** בתוך הדרגה? עד היום לא. היו רק הדרישות של ABRSM לכל גרייד, ורשימת הסולמות. המסמך הזה משלים את זה.
2. **המקור:** טבלת הקריאה מהדף של ABRSM, בתוכנית 2027–28. קראתי אותה בעצמי מתוך ה־PDF, והיא זהה לזו של 2025–26. עברתי גם על Trinity ו־RCM. מה שלא אומת מסומן [U].
3. **תיקון שמצאתי:** דו דיאז מינור ופה מינור מופיעים ב־ABRSM כבר בגרייד 6, לא בגרייד 7. טבלת הסולמות ב־SPEC-PRACTICE-BY-SUBAREA ‏§3.5 שגויה, ותתוקן.
4. **הסולם (§5):** לכל דרגה מ־0 עד 8, ול"מעבר לדרגה 8", מוגדרים: אורך בתיבות, משקלים, סולמות, מקצבים, מנח היד, ידיים, ארטיקולציה, דינמיקה, פדל, מפתחות, טמפו, סימני שינוי ואקורדים.
5. **שלושה שלבים בכל דרגה.** המורכבות זהה בשלושתם. משתנים רק זמן ההצצה, הקליק והטמפו:
   - **שלב א:** קטע קצר, הצצה ארוכה, בלי קליק.
   - **שלב ב:** הצצה של 30 שניות, על הקליק, ב־75% מטמפו היעד.
   - **שלב ג:** הקטע באורך המלא של הבחינה, בטמפו היעד, והצצה קצרה יותר.
6. **מדידה כמו סולמות (כלל הבעלים המעודכן):** פריט = **שלב × סולם**. התוכן חדש בכל טייק, ואותו קטע חוזר רק אחרי רענון של המסך. המעבר נקבע לפי אותו כלל מעבר קפוא של שלב סולם, בלי כלל מיוחד לקריאה.
7. **קידום:** שלב ג צריך לעבור בכל סולם של סט הקריאה של הדרגה. סבב הקידום דוגם 2–3 סולמות.
8. **מה משתנה בקוד:** היום קטע הוא קבוע לכל פריט, כך שאפשר לשנן אותו. הדרגה נקבעת לפי מבחן סטטיסטי של 8 ניסיונות ראשונים לפחות (`READING_PASS`). שני הדברים מוחלפים (§1.3).
9. **אותו כלל חל על By ear:** melodic, harmonic ו־transpose. גם הם עוברים לפי סולם, ומוצע להם סט סולמות (שאלה לבעלים).
10. **פער במחולל (§6):** משקלים כמו 3/8 ו־6/8 הם רק שינוי פרמטר, כי המחולל כבר תומך במשקל. פדל, החלפת מפתח, 8va, שינויי טמפו וסימני דינמיקה ופרזות על החמשה הם תוכן ותצוגה חדשים. ההערכה היא 60–100 שעות סוכן.
11. **מדידה מה־MIDI (§7):** צלילים, קצב, רציפות, לגאטו/סטקטו, עוצמה (בכיול) ופדל CC64 נמדדים. אצבוע וגוון צליל לא נמדדים. במיקרופון לא נמדדים פדל, אורך צליל ועוצמה עדינה.
12. **12 שאלות לבעלים, ולכל אחת ברירת מחדל (§12).** בדקתי את המסמך מול לומדים "מתחכמים": משנן, קורא איטי, לומד במיקרופון, מדלג על סולמות, מנצל רענון. התיקונים ב־§10.

מונחים: **דרגה** = רק 0–8. **שלב** = א / ב / ג בתוך דרגה. **פריט** = שלב × סולם.

---

## 0. Terms

| Term | Meaning |
|---|---|
| **Level** (L0–L8, L8+; דרגה) | = exam Grade N (CALIBRATION). L8+ = beyond Level 8: practice and badges, never a gate |
| **Stage** (a / b / c; שלב) | one of three rows inside a level (§4). Same musical complexity; different look, clock and tempo |
| **Item** | **(level stage × key)**, e.g. `read-L4c@A♭`. The item carries the achievement memory (tempo, passes) exactly as a scale step in a key does |
| **Content** | the passage drawn for one take under an item: generated from the level's rules with a per-take salt (§3.2). Never the item |
| **Look** | the time the learner may study the passage before the count-in (ABRSM and Trinity: 30 s [V]) |
| **K_R(L)** | the reading key set of level L (§3.4). **K_E(L)** = the proposed melodic / harmonic play-back key set (§9.2) |
| **Feature** | one row element of the ABRSM table (a metre, a rhythm value, a mark, a texture) |

## 1. What exists today, and what changes

### 1.1 The code (read 2026-12-12)

- **Families.** `k-read` 1–15 (`keysFirst.ts` `keysReadFamily`, `READ_RECIPES`; 11–15 in `keysRead2.ts`), `control` 11–12 (`genReading`, generate.ts), `k-first` 7–8 (treble / bass clef reading). Sub-area map: `subAreas.ts` `['k-read', { reading: 1–15 }]`, `control` reading [11, 12]; `reading` sub-area first = L0, `keyKind: 'fresh'`.
- **Levels after the calibration** (SPEC-PRACTICE-BY-SUBAREA Appendix B): control-11 L0 · k-first-7 L0, -8 L1 · k-read-1/2 L1 · k-read-3/4 L2† · control-12 L2† · k-read-5/6 L4 · -7 L5 · -8 L6 · -9/10 L7 · -11 L8 · -12…15 L8+. **L3 has no reading step** (the † re-tier pass).
- **The generator is rule-based, not written phrases.** `readMelody(r, recipe, meter, group)` draws a degree walk from a recipe (range, moves, durations, rests, accidentals, LH texture, RH thirds, metre 3 / 4 / 6, bars, prep). It already takes a **metre and a beat grouping** (6/8 = meter 6, group 3, `pulse: 8`). CALIBRATION §8.6 says "its pieces are written phrases", so 3/8 and 6/8 are new content. **That is half wrong.** The `k-first` pieces are written, but `k-read` is generated, so compound and simple metres are a **parameter change** (§6). Pedal marks, clef changes, 8va and tempo words are new, as §8.6 says.
- **Drill fields that exist:** `meters` (MeterChange: mixed metres; used by k-read-13), `tempoMap` (TempoChange: a **ratio jump** at a bar, no gradual rit. / accel.), `groups` (beat grouping), `barBase`, `ornaments`, ExpNote `dynMark`, `hair`, `stac`, `slur`, `accent`, `hold`; goal `marks` (written dynamics, hairpins, staccato, slurs graded: MEASUREMENT-AUDIT G1), goal `pedal` (CC64 changes, pedal.ts), CC67 soft pedal (touch.ts G13, soft information).
- **The drill staff** (`NoteViews.tsx NoteStaff`) draws one clef per staff line, mixed metres (`bars` + `sig`), eighth-note signatures, triplets / tuplets, ties, ornaments, grace notes and two voices. A grep found **no drawing** of dynamics, hairpins, slurs, staccato dots, pedal marks, tempo words, 8va or a clef change inside a line. The piece view (`ScoreView.tsx`) draws 8va and clef changes. This is to be confirmed at build time.
- **Seeding.** `genRead` / `genReading` seed with `itemIdOf(s)` (family, kind, key, hands, option). The passage is therefore **fixed per item**: 4 options × the level's keys, the same notes every time.
- **Records and rank.** Two paths exist side by side:
  1. `itemPass` (ladder.ts) on the fixed item. This is the scale rule, but the content is fixed, so a pass can come from memory.
  2. The **Sight-reading rank** ignores path 1. `measure/readingRank.ts` counts only the **first `page-sight` take of each key-free pattern**, and a level passes by `READING_PASS` (≥ 8 first contacts in ≥ 3 sessions, posterior P(p ≥ 0.6) ≥ 0.95, half-life 10). The credited tier R = tier − log2(nps_ref / nps_read) (readingTier.ts). Then a **promotion round of 4 fresh excerpts** (`READ_ROUND_SIZE`, progressView.ts) confirms the level. The sight dose (channelPlan) salts the option daily.
- **By ear already moved halfway:** `freshCall.ts` salts `k-ear` / `k-phrase` calls per take (item id keeps family, kind, key, option; a reload replays the pending call; hearings counted).

### 1.2 The owner's rule, revised (2026-12-12)

Reading and by-ear are practised and measured **the way technique scales are**:
- an item is (level stage × key), with **fresh content on every take** (salt per session and take; the same content after a reload);
- an item passes by **the same frozen pass rule as a scale step**: measuring takes, sessions, cold take, cross-key retention, tempo ladder, stretch above target. One engine; no reading rule;
- promotion needs the level's items passed **in the level's keys**;
- they run in By key in that key, in By topic as their own rows with a key choice, and in the workout.

### 1.3 What changes against today (reconciliation)

| Today | New | Why |
|---|---|---|
| Item id = family·kind·key·hands·option; passage fixed per item | item id = **reading level stage × key** (`k-read` level id + stage + key). Hands and option become **content draws** inside the item, picked by the salt | the item must be stable and the content new (owner) |
| Seed = item id | seed = item id + **salt** (`freshCall.ts` `newSalt(session, take)`), kept until the take ends, so a reload shows the same passage. `FRESH_FAMILIES` gains `k-read`, `control` (kind `reading`) and `k-first` 7–8 | never lose progress; no memorisable items |
| Sight-reading rank = `READING_PASS` over first contacts per pattern | the rank is the drill rank over **item passes** (`itemPass`, the frozen rule) with key coverage over K_R(L), as for Technique. `READING_PASS`, the per-pattern first-contact attempts and the R tempo factor **stop gating** | one engine (owner). The tempo ladder now does the job of R: a slow read stays below target and does not pass |
| Promotion round = 4 fresh excerpts (`READ_ROUND_SIZE`) | the **one** promotion round (PROGRESS-MODEL) with keys sampled from K_R(L) (`roundKeyCount`): one stage-c take per sampled key | same round as every key-based sub-area |
| `page-sight` vs `page-known` channel decides credit | every measuring take is on new content by construction. Content that the learner has met before (a demo, Listen, Show me, a reload after the verdict, or a library window met in Repertoire) makes the take **practice** (`page-known`), never measuring | REP §3.1 forfeits, kept |
| `keyKind: 'fresh'` (credit key-free) | reading **`'key'`** with a fresh-content flag; `keySets.ts` gains a reading table `R` | promotion is per key (owner) |
| "Reading new music: N so far" (`freshCount`) | kept as a **stat** (badge feed, Fresh Ears / sight units), never a rank input | everything connects; no two layers |

**Stored data.** Old reading pass records stay sticky (`rankHW` never drops). No migration lowers a level. Old fixed-item `ItemState`s stay as history; the new item ids start empty. There are no active users (memory: no-active-users), so this is acceptable. `READING_PASS` code stays for the harness's comparison (§10.3), then is deleted (no two layers).

## 2. Sources and the verified board table

### 2.1 ABRSM Piano Practical Grades, sight-reading parameters [V]

Read on the PDFs' p. 16 (2027–28 specification; the 2025–26 syllabus p. 16 has the same table, and both state that the sight-reading requirements are unchanged). The table is **cumulative**. Look time: "half a minute to look through and, if they want to, try out any or all of the test" (p. 15). The table has **no tempo column**: ABRSM sets no sight-reading speed.

| Grade | Length (bars) | Time | Keys (new) | Hand position | Other features (new) |
|---|---|---|---|---|---|
| Initial | 4, 6 | 4/4, 2/4 | C major, D minor | each hand separately, 5-finger position (tonic to dominant) | half, quarter, 8th pairs; a rest sign [glyph, U]; legato phrases, staccato; f and p |
| 1 | — | 3/4 | G, F major; A minor | any 5-finger position | occasional accidentals (minor keys only); dotted half, 8th groups; a sign [glyph, U]; slurs, accents; mf and mp; cresc. and dim. hairpins |
| 2 | — | — | D major; E, G minor | **playing together** | whole note; dotted quarter + 8th patterns; tied notes; pp |
| 3 | up to 8 | 3/8 | A, B♭, E♭ major; B minor | outside 5-finger position | 2-note chords in either hand; simple 16th patterns; a sign [glyph, U] |
| 4 | c. 8 | 6/8 | — | — | anacrusis; chromatic notes; pause signs; tenuto |
| 5 | c. 8–12 | — | E, A♭ major; F♯, C minor | — | 4-part chords (≤ 2 notes a hand); simple syncopation; slowing of tempo at the end; ff |
| 6 | c. 12–16 | 9/8, 5/8, 5/4 | **C♯, F minor** | — | triplets; **clef changes**; **right pedal** |
| 7 | c. 16–20 | 7/8, 7/4 | — | — | tempo changes; 8va; una corda |
| 8 | c. 1 page | 12/8 | B, D♭ major | — | 3-part chords in either hand; spread chords; simple ornaments; acceleration of tempo |

Notes:
- Lengths at G1–G2 are blank in the table, so they are bounded by Initial (4–6) and G3 (up to 8). The app's G1 = 6 and G2 = 8 are **interpolation [U]**.
- Three music-font glyphs (Initial, G1, G3) could not be read as text. They are probably rest and value signs [U]. The ladder does not rely on them.
- **Correction:** SPEC-PRACTICE-BY-SUBAREA v2 §3.5 lists "L7 + C♯ and F minor". The PDF puts them at **G6**, as do REP §3.3 and `readingTier.ts keyTier`. Amend §3.5 (§13).

### 2.2 Trinity College London Piano (from 2023) [V, layout partly ambiguous]

- The test is "approximately two grades lower than the exam being taken". 30 s study, which may be played aloud [V].
- The parameters table (keys, time, note values, dynamics and tempi, articulation) was read from the PDF. The text layout loses some row alignment, so the **grade placement of the following items is [V-partial]**:
  - moderato → allegretto / andante by G3;
  - rit., rall., a tempo, pause, accel. and **simple pedalling** around G4–G5;
  - 6/8 around G5;
  - majors modulating to the dominant from G4–G5;
  - "pedalling required but not always marked" at G6;
  - 9/8 and "pedalling essential", tenuto at G7;
  - **changing time signatures**, duplets and triplets, double sharps and flats, G♯ and B♭ minor, different dynamics for RH and LH, and "any common terms" at G8.
- Use: Trinity is the cross-check. It is **easier** than ABRSM at the same grade number (two grades lower). The app follows ABRSM (CALIBRATION Q2: ABRSM breaks ties). Trinity's G8 items that ABRSM lacks (changing metres, double sharps, RH/LH different dynamics, modulation) go to **L8+** or to Q6.

### 2.3 RCM (2022) — via CALIBRATION §3.21 [V there; not re-read here]

- Two 4-note melodies at Prep.
- 4 bars between the hands at L1.
- 4 bars hands together at L3.
- 8 bars, ≤ 2♯/♭, with a **lead-sheet option** at L5.
- 8 bars, ≤ 3♯/♭ at L6.
- 8–12 bars at L7.
- Up to 16 bars, any metre, at L9–L10.

RCM is shorter than ABRSM at every level. The app keeps ABRSM lengths.

### 2.4 Tempo

No board sets a reading tempo. The app's targets (§5) are **[J]**:
- They are taken from today's `k-read` tempo bands (♩56 → 84–96) and the generator's note values.
- They are calibrated on the owner's two calibration accounts before release (memory: calibration-accounts).
- Each passage prints a **tempo word** that matches its target (Trinity's terms: moderato, andante, allegretto). This is an app choice.

## 3. Measured like scales: items, content, pass, promotion

### 3.0 Superseded

The owner's first rule of 2026-12-12 ("3 fresh items passed per level") is **withdrawn** by his revised rule (§1.2). Nothing in this spec counts "3 items". The comparison is kept in §10.3 so that the change is visible.

### 3.1 The item

- **Id:** `read:<L><stage>@<key>` → in the registry, the reading level's id plus stage, with the key as on every keyed item (`achievement.ts`: "item ids carry the key").
- **Per level:** 3 stages × the keys practised. Practice is open in all 12 keys (with the §3.4 floor rule outside K_R).
- **Achievement memory:** shared by By key, By topic, the workout and the level test. Tempo never resets on switching (spiral-one-engine).

### 3.2 The content

- **Generator call:** `gen(levelRules(L, stage), key, salt)`, where salt = `newSalt(session, take)`. Same as `freshCall.ts`:
  - it is stored from the moment the passage is shown;
  - it is consumed at the take's end;
  - a reload, or Back and in again, inside a take shows the **same** passage (never lose progress);
  - after `FRESH_TTL_MS` (2 h) a new passage is drawn.
- **Draw inside the level:**
  - hand pattern (L0–L1: R or L);
  - metre from the level's metres (§5);
  - texture kind (the level's kinds);
  - **1–2 features new at this level**, plus earlier features at random.
- **Feature rule.**
  - (a) Every new feature of the level appears in at least 1 of every 3 consecutive passages of an item (harness-checked).
  - (b) **The measuring take's passage carries at least one feature new at the level.** This is a content rule, not a threshold. It keeps a pass from resting on passages that only use lower-level features.
- **Freshness.**
  - The **content hash** (pitches, durations, marks, key-relative) must not repeat for one learner within 90 days (SPEC-PRACTICE-BY-SUBAREA §3.9 f).
  - Each (stage × key) cell must yield ≥ 50 distinct hashes (§6 sweep).
  - The L0 five-finger pool is large enough: 5 degrees, ≥ 10 notes, 3 values.
- **Second source (optional, Q8):** a 4–20-bar window of a public-domain library piece (REP §3.1 source 2).
  - It is used only when the window's reading tier (`readingTierOfDrill`) equals L and its key is the item's key.
  - It must not be a window the learner has met (`channelSeen`).
  - It is not transposed (a transposed PD window is legal, but it is the same fingerprint, R3).
  - No Claude-composed music anywhere (memory: no-claude-composed-music, us-copyright-law).

### 3.3 The pass (frozen; nothing new)

The item passes by **`itemPass`**, unchanged (memory: pass-rule-freeze; sessions-not-days):
- the measuring path: 2 clean measuring takes at ≥ 95 % of the target, in 2 sessions ≥ 2 h apart, with the cold record (a clean pair, ≥ 2/3 of the last ≤ 6 checks clean, ≥ 3 checks);
- the margin path (first take clean at ≥ 120 % of the target);
- retention: another key of the same group passed by the normal rule, then one session with a clean cold take at the full target.
- **Retention groups for reading** (Q4): one group per **mode** (all majors; all minors). Reading in a new key signature still needs a real session in that key; it is just a one-session pass.
- **The tempo ladder** (stages b and c) and the **stretch above target** (the speed stage: the next level's target) are the scale engine's (`rubato.ts`, `stages.ts`).
- Stage a is untimed: it uses the engine's `rubatoOnly` path (target = start tempo, graded on notes and continuity), as every untimed item does.

**"Clean" for a reading take (Q1).** Each grader decides "clean"; the pass rule does not.
- Today the reading take's clean is the drill verdict. That verdict needs every note, which is far stricter than any board's pass. On fresh content a reader would fail on one slip.
- SPEC-AREA-MEASURE D12 already decided: Sight-reading clean = **REP §3.4**:
  - 0 stops > 1 beat;
  - ≤ 1 restart;
  - pulse within the judge's tolerance;
  - notes ≥ 85 % with key-signature misses counted.
- Default: build D12 now, as the reading grader's clean. It is the grader, not a new pass threshold.

**Look time.** The look is enforced like by-ear hearings (AUDIT-BY-EAR §4.2, §6.1):
- A take that starts after a look longer than the stage allows, or after "Listen" / Show me, is recorded as **practice**, not measuring.
- One caption line under the timer, never inside a button:
  - en: "Look: 20 s for a scored take";
  - he: "הצצה: 20 שניות לטייק נמדד".
- After the time runs out:
  - en: "This take counts as practice. That's fine.";
  - he: "הטייק הזה נספר כתרגול. זה בסדר."

### 3.4 Keys and promotion

**K_R(L): the reading keys**, cumulative from the ABRSM table [V], corrected (§2.1):

| L | New | K_R majors | K_R minors | Count |
|---|---|---|---|---|
| 0 | C; D minor | C | D | 1 + 1 |
| 1 | G, F; A minor | C G F | D A | 3 + 2 |
| 2 | D; E, G minor | C G F D | D A E G | 4 + 4 |
| 3 | A, B♭, E♭; B minor | + A B♭ E♭ | + B | 7 + 5 |
| 4 | — | 7 | 5 | 7 + 5 |
| 5 | E, A♭; F♯, C minor | + E A♭ | + F♯ C | 9 + 7 |
| 6 | C♯, F minor | 9 | + C♯ F | 9 + 9 |
| 7 | — | 9 | 9 | 9 + 9 |
| 8 | B, D♭ | + B D♭ | 9 | 11 + 9 |

- F♯ major and G♯, E♭, B♭ minor: ABRSM never sets them. They are **optional (extra) keys** at every level (Q7 of SPEC-PRACTICE-BY-SUBAREA: "count at the learner's level from L6" means a pass there banks as an extra key, never a requirement).
- **Outside K_R(L)** (practice is open in every key): the passage is set **one level lower** in that key (SPEC §3.5, Q7, kept) and is the item (L−1 stage × key). At L0 it is a five-finger passage in that key's position, practice only. Reason: a remote key signature is itself a reading feature, so a level-L passage in an unknown key would double the difficulty.
- **Ready (Q13 coverage, as B7a):** "Sight-reading Level N ready" needs the **stage-c item passed in every key of K_R(N)**.
  - Stages a and b are the road, not the gate.
  - Retention makes the extra keys one session each once one key of the mode passed.
- **Round:** the one promotion round. It samples `roundKeyCount` keys (2 when |K_R| ≤ 3, else 3) from K_R(N), stalest first; one fresh stage-c passage per sampled key, one take each (level-test rules).
- `keySets.ts` gains table `R` (above) and `keyTableOf('reading') = 'R'`.

**Cost of the coverage (flag, Q3).** At L5, K_R has 16 keys; at L8, 20.
- With mode-group retention: about 2 sessions for the first key of a mode, then about 1 session per further key in which reading is practised.
- With one fresh reading slot per By key session (§8), L5 coverage is about 16 reading sessions beyond the first two. The harness measures it (§10.2 h).
- If the median is over 1.5× the scales' own time to ready, Q3's alternative applies: coverage over the keys **new at this level** plus 2 sampled older ones.

## 4. Stages inside every level

Same musical complexity in all three stages (the level's §5 row). The stages differ only in what the scale engine varies for any new item (rubato then tempo, memory: rubato-then-tempo; timing cue always):

| Stage | Length | Look (scored take) | Clock | Tempo | Opens |
|---|---|---|---|---|---|
| **a. Read it through** | the level's **short** length | 60 s (L0–L2), 90 s (L3–L5), 120 s (L6+) | **untimed** (no click, graded on notes and continuity; `rubatoOnly`) | free | on reaching the level (sub-area gate, SPEC §3.3) |
| **b. On the click** | the level's **short** length | **30 s** (the boards' look) | count-in + click + now-cue | ladder from 60 % up to **75 % of the target** | in key K when stage a passed in any key of K's mode |
| **c. At tempo** | the level's **exam** length | **15 s + 1 s per bar, at most 30 s** (L0 19 s · L3 23 s · L5 27 s · L6+ 30 s) | count-in + click + now-cue | ladder from 75 % up to the **target**; stretch above target = next level's target | in key K when stage b passed in K, **or** stage c passed in any key of K's mode |

Notes:
- c's look is never longer than the boards' 30 s, and it is shorter only where the passage is short.
- Stage b's credit is the item (b × key) only. It never counts for the level's gate.
- The by-ear stages (AUDIT-BY-EAR §4.2) have the same shape: (a) free, (b) in time, (c) at tempo with fewer hearings.
- **Hands-free flow** (memory: hands-free-practice): verdict line → the next fresh passage's look timer → count-in. There is no tap between takes, except "Start" to cut a look short.

## 5. The ladder, L0–L8 and beyond

Columns:
- **Len** = bars in stage a/b · stage c.
- **Metres** = all metres up to the level (new in bold).
- **Target** = stage-c ♩ [J] and its tempo word.
- Every row inherits all earlier features (the board's table is cumulative).
- "App" marks a demand beyond ABRSM.
- **Steps today** = existing kinds that become content of the row.

| L | Len | Metres | Keys K_R | Hands / position | Rhythm | Marks (articulation, dynamics) | Pedal / clef / tempo | Accidentals, chords, texture | Target ♩ (c) | Steps today → content |
|---|---|---|---|---|---|---|---|---|---|---|
| **0** | 4 · 6 | **4/4, 2/4** | C, Dm | each hand alone, 5-finger, tonic → dominant (degrees 1–5); RH treble, LH bass | half, quarter, 8th pairs; quarter rest | legato phrase slurs, staccato; **f, p** | — / fixed clef per hand / Moderato | none (D minor in D–A: no C♯) | 72 | control-11, k-first-7, k-read-1 (kr-five) |
| **1** | 4 · 6 [U] | + **3/4** | + G, F, Am | each hand alone, **any** 5-finger position | + dotted half, 8th groups, rests | + slurs, accents; **mf, mp; cresc. / dim. hairpins** | — / — / Moderato | **occasional accidentals in minor** (G♯ in A minor) | 76 | k-first-8, k-read-1/2 (kr-five8) |
| **2** | 6 · 8 [U] | — | + D, Em, Gm | **hands together**, inside 5-finger positions | + whole note, **dotted quarter–8th, ties** | + **pp** | — / — / Andante–Moderato | melody over held LH notes | 80 | k-read-3 (shift, held back to L3), k-read-4 (kr-held), control-12 |
| **3** | 6 · 8 | + **3/8** | + A, B♭, E♭, Bm | together, **outside 5-finger** (shifts) | + **simple 16th patterns** | — | — / — / Allegretto | **2-note chords in either hand**; melody over a moving bass | 84 (3/8: ♪ = 126) | k-read-3 (kr-shift), k-read-5 (kr-bass), k-read-9's RH thirds at a simpler rate |
| **4** | 8 · 8 | + **6/8** | — | together | + **anacrusis** | + **pause (fermata), tenuto** | — / — / Andante–Allegretto | **chromatic notes** (passing, neighbour) | 88 (6/8: ♩. = 58) | k-read-6 (kr-acc), k-read-10's 6/8 quick study (moves here) |
| **5** | 8 · 12 | — | + E, A♭, F♯m, Cm | together | + **simple syncopation** (tie across the beat) | + **ff; rit. at the end** | — / — / + rit. | **4-part chords, ≤ 2 notes a hand**; LH chords under a melody. Lead-sheet kind in a jazz / pop style focus (RCM L5 option; App, Q5) | 92 | k-read-7 (kr-minor), k-read-8 (kr-lhchords) |
| **6** | 12 · 16 | + **9/8, 5/8, 5/4** | + C♯m, Fm | together | + **triplets** | — | **right pedal (marked)** / **clef changes** (LH to treble, RH to bass) / — | RH double notes over a bass | 96 (5/8, 9/8: ♪ = 168) | k-read-9 (kr-rhchords) |
| **7** | 16 · 20 | + **7/8, 7/4** | — | together | — | + **una corda / tre corde** | + **8va**; + **tempo changes** (a tempo word or a metric change at a bar) | — | 100 | k-read-10 quick study (3/4 part), new kinds |
| **8** | 20 · c. 1 page (24 bars of 4/4, paged on a phone) | + **12/8** | + B, D♭ | together | — | — | + **accel.** | **3-part chords in either hand; spread chords; simple ornaments** (mordent, turn); chorale texture | 104 | k-read-11 (kr-four), k-read-12 (kr-orn) back to L8 for the simple-ornament form |
| **8+** | 32+ | **changing metres**, any metre | + F♯ major; G♯, E♭, B♭ minor; double sharps / flats | together | duplets, cross-rhythms | different dynamics RH / LH; any common terms | modulation to related keys; half pedal | lead sheet with band hits; quick study in any key | 108+ | k-read-13 (kr-meter), -14 (kr-lead), -15 (kr-quick2); Trinity G8 extras; RCM L9–10 |

**Position, range and leaps** (not a board column; App rules so that difficulty rises smoothly):
- L0–L2: within the 5-finger frame, steps and 3rds; leaps ≤ a 4th from L1.
- L3: one position shift per 2 bars, leaps ≤ a 6th.
- L4–L5: shifts every bar, leaps ≤ an octave, range two octaves a hand.
- L6–L7: ledger lines to 2 above and below (8va from L7).
- L8: full range.

These bounds are the recipe `range` / `moves` (§6).

**Why the levels look like this.**
- ABRSM breaks ties (CALIBRATION Q2).
- Trinity sits about two grades lower, so it never forces a feature earlier.
- RCM's lead-sheet option is the only borrowed feature (L5, style-dependent).
- k-read-10 (L7 today) mixes a 3/4 quick study with 6/8. Its 6/8 half becomes L4 content, its 3/4 half stays as L7 content (a longer look-light passage).

## 6. Generator gap per level

"Param" = a parameter of an existing generator or field. "New" = new generator code, a notation drawing or a grader. Everything is rule-based: degree walks, cell rhythms, functional harmony I / IV / V (/ ii / vi from L5). There are no written melodies.

| L | Feature | Kind | What to build |
|---|---|---|---|
| all | per-take salt, item = stage × key | New (small) | `FRESH_FAMILIES` + `k-read`, `control` reading, `k-first` 7–8; seed = item id + salt; a content draw table per level |
| all | lengths per stage (4 · 6 … 20 · 24) | Param | `ReadRecipe.bars` per stage, final cadence bar kept |
| all | tempo word on the passage | New (small) | a text above bar 1 (the `sigText` field exists; drawing on NoteStaff) |
| 0 | 2/4 | Param | `meter: 2` in `readMelody` |
| 0 | staccato dots, phrase slurs, f / p | Param + New (draw) | ExpNote `stac`, `slur`, `dynMark` exist and are graded (`goal.marks`). The generator sets them by rule (phrase = 2 bars; staccato on repeated notes or a cell). **NoteStaff must draw them**: dots, slurs, dynamic letters |
| 1 | accents, mf / mp, hairpins | Param + New (draw) | `accent`, `dynMark`, `hair` exist; the drawing is new |
| 1 | accidentals in minor | Param | the `HARM` scale in minor already raises the 7th; at L1 cap at "occasional" (≤ 1 a bar) |
| 2 | ties, dotted quarter–8th, whole notes | Param | `durs` + a tie flag across a bar line (NoteStaff `ties` exists) |
| 3 | 3/8 | Param | meter 3 in 8ths: `pulse: 8`, as 6/8 does today |
| 3 | 16th patterns | Param | `durs` gains 0.25 cells, beamed in 4s (8th + two 16ths, four 16ths) |
| 3 | 2-note chords either hand | Param | `rhThirds` exists; add an LH 2-note rule (root + 5th / 3rd) |
| 4 | 6/8 | Param | exists in `genRead` (kr-quick odd options); expose as a level metre |
| 4 | anacrusis | Param | `barBase` exists on Drill; `readMelody` starts at −1 beat; the bar count excludes the pickup |
| 4 | chromatic notes | Param | `acc` (♯4 → 5, ♭7 → 6) exists; add lower chromatic neighbours |
| 4 | pause (fermata), tenuto | New | ExpNote flags, drawing, and the grader tolerance at a fermata (§7) |
| 5 | syncopation | Param + New (small) | a cell that ties across the beat; `readMelody` today forbids crossing a beat after an off-beat 8th, so a rule exception is needed |
| 5 | 4-part chords ≤ 2 a hand | Param | `lh: 'chords'` (triads) + the RH third → 2 + 2 voicing rule (`voiceNear` exists) |
| 5 | rit. at the end | New | `tempoMap` is a ratio jump; a **gradual** tempo curve for the click and the grader is needed |
| 5 | ff | Param | `dynMark: 'ff'` |
| 5 | lead-sheet kind (style focus) | Param | k-read-14's generator without band hits, at L5 tempo and keys (Q5) |
| 6 | 9/8, 5/8, 5/4 | Param | metre 9 group 3; metre 5 in 8ths with `groups: [3, 2]` / `[2, 3]`; 5/4 metre 5. NoteStaff's `sig` covers eighth-note signatures |
| 6 | triplets | Param + New (small) | NoteStaff draws `tups`; the generator needs triplet cells |
| 6 | **clef change** | **New** | NoteStaff draws one clef per line: add a mid-line clef change (VexFlow `ClefNote`), and a generator rule (LH climbs above C4 for ≥ 1 bar → treble) |
| 6 | **pedal marks** | **New** | generator: one change per harmony (`genPedal`'s rule); goal `pedal` from the marks; drawing "Ped." and bracket lines on NoteStaff |
| 7 | 7/8, 7/4 | Param | groups `[2, 2, 3]` etc.; metre 7 |
| 7 | **8va** | **New** | drawing on NoteStaff (ScoreView's `drawOttava` can be shared); generator: RH above the 2nd ledger line for ≥ 1 bar → 8va |
| 7 | **tempo changes** | New | a tempo word at a bar (Più mosso / Meno mosso / a tempo) on the gradual tempo map (L5 work) |
| 7 | una corda | Param + New (draw) | text "u.c." / "t.c."; CC67 is read already (soft information) |
| 8 | 12/8 | Param | metre 12 group 3 |
| 8 | 3-part chords a hand, spread chords | Param + New (draw) | `chordId` triads in one hand; the spread sign (NoteStaff `arps` exists) and the grader's roll window |
| 8 | simple ornaments | Param | `kr-orn` exists (mordent, turn); a simple subset at L8 |
| 8 | accel., 1 page | New (L5 curve) + Param | paged view (`paged` exists) for phones (memory: exercise fits one screen) |
| 8+ | changing metres, lead sheet with hits, quick study | exists | k-read-13…15 |
| — | L3 has no step today | Param | L3 is new rows from the same generator (§5) |

**Build estimate** (agent-hours; past estimates ran 4–7× long, memory: definition-of-done):

| Chunk | Work | Hours |
|---|---|---|
| R1 | item = stage × key, salt, content draw table, feature rule (§3.2), stage rows a/b/c in the registry, look timer and look-over → practice | 8–12 |
| R2 | rank switch: Sight-reading from `itemPass` + K_R coverage; `keySets` table R; `subAreas` keyKind; round composition; retire `READING_PASS` gating, keep `freshCount` as a stat | 6–10 |
| R3 | generator parameters (metres, lengths, pickup, ties, syncopation, 16ths, triplets, chords, accidentals, ranges) for L0–L8 | 10–16 |
| R4 | notation on the drill staff: dynamics, hairpins, slurs, staccato, accents, tenuto, fermata, tempo words, pedal marks, mid-line clef change, 8va, spread chords, u.c. | 14–22 |
| R5 | gradual tempo map (rit., accel., tempo changes) in the click, the now-cue and the grader | 5–8 |
| R6 | grader: reading clean = REP §3.4 (D12), marks / pedal goals on reading items, fermata and rit. tolerance | 5–8 |
| R7 | placement (§8): By key fresh slot, By topic rows with a key choice, the workout, the level test | 5–8 |
| R8 | By ear the same way (§9): K_E table, keyKind, stage × key items, retire `FRESH_PASS` for ear | 4–7 |
| R9 | harness: hash freshness, feature coverage, time to ready per level, adversarial learners, owner replay; he / en screenshots | 8–12 |
| **Total** | | **65–103** |

## 7. Measurement from MIDI, per feature

| Feature | Measured from | How it enters the verdict | On the microphone |
|---|---|---|---|
| Notes (pitch, key signature, accidentals, clef change, 8va) | note-on pitch | the notes share of REP §3.4 (≥ 85 %); the judge names the kind of miss (key-signature miss, wrong octave = an 8va or a clef slip) | yes for one line; inside chords only which pitch classes sound (notMeasured line) |
| Rhythm and pulse (values, ties, syncopation, triplets, metres) | note-on times vs the click (b, c) or the player's own pulse (a) | pulse tolerance of REP §3.4 | yes |
| Continuity | gaps > 1 beat, restarts (judge) | 0 stops > 1 beat, ≤ 1 restart | yes |
| Hands together | expected hand per note | part of notes | yes |
| Staccato / legato / slurs / tenuto | note-off vs the next onset (`stac` ≤ 60 % of the gap; slur = joined) | `goal.marks`. It is **soft** at L0–L2 (shown, not failing) and counts from L3 (Q9) | **not measured** (offsets are unreliable): left out, with the "not measured" line |
| Accents | velocity vs neighbours | soft information (shown) | coarse energy (`micTouch`): soft |
| Dynamics f / p, mf / mp, pp / ff, hairpins | velocity through the device map (`velMap`, calibration) | the order of zones (louder / softer than the zone before), `touch.ts zonesOf`. **Never absolute levels** (keyboards differ). mf vs mp is soft. Fails only on a reversed order of f vs p | soft only |
| Right pedal | CC64 (`pedal.ts`) | from L6: a change within ½ beat of each mark (REP §2.8), blur flagged | **not measured**: the passage still counts on notes and rhythm; the line says so |
| Una corda | CC67 (`touch.ts` G13) | soft information only (many keyboards send no CC67) | not measured |
| Fermata | the held note's length | excluded from pulse; the next onset may be late by ≤ 2 beats | yes |
| rit. / accel. / tempo changes | onsets vs the gradual tempo map | pulse tolerance against the map; the last bar's rit. widens the window | yes |
| Spread chords | onsets of the chord's notes within the roll window, low to high | part of notes and rhythm | partly (order unreliable): soft |
| Ornaments | the written-out realisation (`kr-orn`) | part of notes | yes |
| Look time | the app's timer | measuring vs practice (§3.3) | yes |
| **Not measured at all** | fingering (ABRSM: "guidance only"), tone, posture, musical shape beyond loudness | the "not measured" line (`notMeasured.ts`) | — |

**The owner's setup** (memory: owner-setup): Bluetooth audio over about 170 ms is a constant offset, already removed by the device calibration. MIDI from the ES920 carries CC64 and velocity. CC67 is untested.

## 8. Placement

| Where | What runs | Credit |
|---|---|---|
| **By key** (SPEC §3.5 fresh slot, sessions ≥ 20 min) | reading in key K: the learner's **current reading stage** in K (the lowest stage not passed in K at their Sight-reading level), one take or a 2–3-minute run of takes. If K ∉ K_R(level), the item one level lower in K (§3.4). Rotation reading → play back → transposition is kept | the item (stage × K), **per key** (was key-free) |
| **By topic** | Sight-reading as its own rows: one row per level, its three stages as steps, a **key choice** (the key page suggests the first required, not-yet-passed key of K_R; any key is selectable), keys rotate by the cycle of 4ths when the learner does not choose | the items |
| **Workout** | the sight dose (`channelPlan`) becomes one take of the learner's current stage-c item in the **stalest required key**. Never a passage already seen that day | the item |
| **Level test (future rebuild)** | reading section: breadth-first, **one take per level** on a fresh stage-c passage in a key of K_R(level), start one level below what is known (memory: level-test rules); a miss moves on | placement as today (`levelTest.ts` k-read rows → stage-c items) |
| **Promotion round** | §3.4: 2–3 keys from K_R(N), one fresh stage-c take each | the round |
| **Repertoire** | "Read it first" on a new piece stays (REP §3.1). It is a reading **practice** take (`page-sight` stat), not an item take, because a piece has no (stage × key) | stat only (Q8) |

## 9. By ear melodic, harmonic and transpose: the same rule

### 9.1 What applies unchanged

**The rule is the same as §3, word for word.** An item is (by-ear level stage × key). The call is fresh on every take (`freshCall.ts`, already built for `k-ear` / `k-phrase`). The item passes by the frozen scale rule. Promotion needs stage c in every key of the level's set.

This is mostly what AUDIT-BY-EAR §4.5 already says ("the item becomes the stage in a key"; "the frozen rule, applied per step"). The hearings rule (§4.2, §6.1 Q4 lines) is the by-ear twin of §3.3's look rule.

### 9.2 What changes

| Sub-area | Today (AUDIT-BY-EAR §4.9, keySets.ts header) | New |
|---|---|---|
| `melodic` | key-free; a take in any key counts | **key-based for promotion**: stage c passed in every key of **K_E(L)** |
| `harmonic` (gate L3) | key-free | key-based, **K_E(L)** |
| `transpose` | K_T(L) target, source in K_T(L), same mode | **unchanged** (owner): item = stage × target key; the source key is drawn by the AUDIT §4.6 rule |

**Proposed K_E(L) = B7a's K_H(L)** (one level behind technique, C / G / F at L0):

| L | 0 | 1 | 2 | 3 | 4 | 5 | 6–8 |
|---|---|---|---|---|---|---|---|
| majors | C G F | C G F | C G F | C G F D A | + B♭ E♭ (7) | + B F♯ A♭ (10) | 12 |
| minors | — | D | D A | D A E G | + B C (6) | + F♯ F (8) | 12 |

- *Why K_H:* you play back in keys whose scale and triads are under the hands. It matches AUDIT §4.4's by-topic rotation within one level: C, G, F at L0; about 1 sharp or flat at L1; 12 keys at L5 there vs L6 here. It needs no new table: `keyTableOf('melodic' | 'harmonic') = 'H'`.
- *Alternative:* K_T(L) (as transpose): stricter at L4 (B, F♯, A♭).
- **Owner question Q10.**

**Amendments this needs** (§13):
- AUDIT-BY-EAR §4.4 "Keys" column and §4.9: melodic / harmonic become key-based.
- `keySets.ts` header ("Key-free sub-areas … melody / harmony by ear"): updated.
- `subAreas.ts` keyKind `'fresh'` → `'key'` for `melodic`, `harmonic`, `reading`; `sing` stays credit-only.
- SPEC-AREA-MEASURE **D8** ("By ear moves to fresh first-contact attempts", `FRESH_PASS` Σw ≥ 8 in ≥ 3 sessions) and **D14** (freshness decay weights) are **superseded for gating**: they stay for stats and for the Ear course's own quiz trials.
- SPEC-PRACTICE-BY-SUBAREA §3.1 table: Sight-reading and play back move from "Fresh, varied keys, credit key-free" to key-based with fresh content.

## 10. Spec check (run on this spec)

### 10.1 Holes found and fixed

| # | Hole | Fix |
|---|---|---|
| H1 | Stages could differ in complexity, which would leave "level length" ambiguous | complexity is the level's in all stages; the stages differ only in length (short / exam), look, clock and tempo (§4) |
| H2 | A pass could rest on passages that used only old features | the measuring passage carries ≥ 1 feature new at the level (§3.2 b) |
| H3 | A remote key signature doubles the difficulty | outside K_R the passage is set one level lower (§3.4) |
| H4 | The R tempo factor and the tempo ladder would both judge speed (two layers) | R stops gating; the ladder's target does it (§1.3) |
| H5 | SPEC §3.5's reading-key row put C♯ / F minor at L7 | corrected to L6 from the PDF (§2.1) |
| H6 | "1 page" does not fit a phone screen | the paged view with look-ahead; the look covers all pages (§5, §6) |
| H7 | A reload during the look could draw a new, easier passage | salt kept until the take ends; a reload shows the same passage (§3.2) |
| H8 | Clean = every note would fail honest readers on fresh content | D12 / REP §3.4 clean (Q1) |
| H9 | Una corda or pedal on a keyboard without CC67, or on the mic | soft or "not measured", never failing (§7) |
| H10 | Library windows could be music already met in Repertoire | `channelSeen` check; such a window is excluded (§3.2) |
| H11 | L3 has no reading step today | L3 rows from the generator (§5, §6) |
| H12 | A stage-b pass might be read as level evidence | b credits only its item; the gate is stage c (§3.4, §4) |

### 10.2 Adversarial learners

| Learner | Attack | What happens |
|---|---|---|
| **Memoriser** | replays the same passage until clean | impossible: every take draws new content. A reload keeps only the pending, unplayed passage. A take after Listen / Show me / an overlong look is practice. Content hashes never repeat within 90 days (harness f) |
| **Reload farmer** | reloads during the look to fish for an easy passage | the same salt survives the reload until the take ends or 2 h pass; after 2 h a new session starts anyway. Every passage carries a new feature of the level (§3.2 b) |
| **Slow reader** | plays everything at ♩40 | stage a passes untimed, and that is real practice. Stage c needs ≥ 95 % of the target on 2 measuring takes in 2 sessions, so the level does not come. The ladder starts at 75 % and moves by the engine's steps. Challenge still rises (stage b's ladder, the stretch) while the rank waits (memory: challenge-rises-without-rank). Harness (h) flags any level whose median time to ready is over 1.5× scales' |
| **Mic-only learner** | no MIDI: no CC64, coarse dynamics | notes, rhythm and continuity are measured; pedal, articulation and fine dynamics are "not measured" and never fail the take. L6+ pedal passages still count on notes. The reading level on the mic can therefore be reached without pedal. Q11: mark "pedal not checked" on the level (default) rather than block |
| **Key skipper** | practises only C, G, F | stage c in every key of K_R is required for "ready", and the round samples stalest keys. Retention lowers the cost but still needs one real session per key |
| **Look abuser** | waits 2 minutes at stage c | over the look allowance → practice take, with one calm line |
| **Hand dropper** (HT passage played RH only) | drops the LH | notes < 85 % → not clean |
| **Easy-stage camper** | farms stage a for XP | XP as any take. No rank credit beyond the item; stage c is the gate |

### 10.3 Red-team notes (fresh-context questions answered here)

- **Is the frozen scale rule too weak for reading?**
  - Under `READING_PASS` a level needed ≥ 8 first contacts and P(p ≥ 0.6) ≥ 0.95.
  - Under the scale rule an item needs 2 clean measuring takes in 2 sessions, with a cold record of ≥ 2/3 clean. That rule's harness gate: a 30 %-clean learner passes 27–52 % of runs in 28 days (ladder.ts note).
  - But reading now needs that **per key across K_R** (up to 20 items), and the promotion round adds 2–3 more fresh takes. Total evidence per level is ≥ 2 × |K_R| + 2, usually more than 8.
  - The owner chose one engine. The harness reports the 30 % learner's pass rate per level (§10.4) as the pass-rule-freeze's first-review signal. No tuning by intuition.
- **Retention across keys for reading:** is one group per mode right? Reading in E♭ is not reading in A. Retention still needs a clean cold take at the full target **in that key**, so the key is really read once. That is at least the board's evidence (one passage).
- **Two layers?** `READING_PASS`, `freshReadingAttempts` and the R factor stop gating. `freshCount` stays a stat. Nothing else reads the old rank (`pianoReadingLevel` must read the new one: R2).

### 10.4 Harness (proof before done)

4 learner profiles (L0, L3, L5, L8; one uneven) × 30 sessions:
- (f) content-hash freshness;
- feature coverage (rule a) and new-feature-on-measuring-take (rule b);
- time to ready per level with K_R coverage (flag > 1.5× scales);
- 30 % / 50 % clean learners' pass rate per level;
- mic profile;
- the owner's own reading log replayed (piece-coach-no-stall rule applied to reading).

## 11. Build order

Order: R1 → R2 → R6 → R3 → R7 → R8 → R9 first, which gives L0–L5 content with today's notation. Then R4 → R5 (L6–L8 features), then R9 again.

Until R4 lands, L6–L8 passages omit pedal marks, clef changes, 8va and tempo words. The rows are marked "partial" on the level's what's-left line, not hidden.

**Build status (2026-12-13).**

- **R2 rank switch: built.**
  - Sight-reading and By ear read the frozen `itemPass` at the item's target (stage c). It runs over measuring takes only (`measure/freshItemPass.ts`): salted fresh takes within the hearings allowance, or the item's first fresh-channel take.
  - The key gate is `keyGatedReady` with K_R, K_E and K_T.
  - Record ids are unchanged (`read:` / `ear:` + level id). Stored ones stay sticky.
  - `READING_PASS` now gates only the key-free secondary pool (a piece's first read, library excerpts). Those records add breadth at their R tier but cover no key.
- **Promotion round: built (2026-12-13).** The interim rule (4 stage-c measuring takes in one sitting, ≥ 3 clean) is removed. `practice/freshRound.ts`: the round samples `roundKeyCount` keys of the level's set (K_R; By ear K_E, harmony after it), the covered keys stalest first (`keyState.roundKeys`); one fresh stage-c take per key, salted `rd<tier>-…` so the take log marks it; the frozen rule decides each take (clean at ≥ 95 % of the target); 2 keys need both clean, 3 need 2. A round left before its last key is no try. The Skill map shows a short brief (keys, ♩ with count-in / click / moving cue, what passes, about how long) and after it one diagnostic line (each key's tempo against the target, the next step, when the check returns). Courses without key sets sample the round step's own keys.
- **Excerpt step: wired.**
  - It is wired into salted reading takes (`reading/itemPassage.ts`) and keeps the item's id, start tempo and target.
  - The stage is the longest that fits the item's own passage length.
  - A one-hand item reads its hand's part of the excerpt.
  - Sources seen are kept per salt (`storage/readingSeen.ts`).
- **Listen:** Listen, Show me and Listen first are off on sight-reading items.
- **Item = stage × key: built (2026-12-13)** for `k-read`. Stage c keeps every stored id (`family:kind:key:hands:op…`); stages a / b add `:sta` / `:stb` (`DrillSpec.stage`). a = untimed (`rubatoOnly`, target = start), b = on the click from 60 % to 75 % of the stage-c target, both at the level's short length; c = the exam length, capped at 8 bars until the paged staff (R4), paged above 4 bars. Gating as §4 (`reading/stages.ts`), plus: a key whose stage-c item already has takes stays at c (old records). Only stage c counts. By key's fresh slot and By topic / list runs serve the current stage; the round always serves c. `control` reading and `k-first` clef reading stay single-stage (L0 practice).
- **Still to build:** R3 onward; the look timer per stage.

## 12. Open questions for the owner (each with my default)

| Q | Question | Default |
|---|---|---|
| Q1 | Reading "clean" = REP §3.4 (no stop > 1 beat, ≤ 1 restart, pulse in tolerance, notes ≥ 85 %), not "every note"? | **Yes** (already decided as SPEC-AREA-MEASURE D12; it is the grader, not the pass rule) |
| Q2 | Stage lengths: a and b at the level's short length, c at the exam length? | **Yes** |
| Q3 | Ready needs stage c in **every** key of K_R(N) (up to 20 keys at L8)? | **Yes**, as B7a for technique; fall back to "new keys of the level + 2 sampled" if the harness shows > 1.5× scales' time |
| Q4 | Retention groups for reading: one per mode? | **Yes** |
| Q5 | A lead-sheet reading kind at L5 in jazz / pop focus (RCM option; App)? | **Yes**, same difficulty as the classical passage |
| Q6 | Trinity G8 extras (changing metres, double sharps, RH / LH different dynamics, modulation): L8 or L8+? | **L8+** (ABRSM breaks ties) |
| Q7 | Stage-c look = 15 s + 1 s a bar (≤ 30 s)? | **Yes** |
| Q8 | Public-domain library windows as second content source for stage c (key and tier must match, never met before)? | **Yes**, generator first |
| Q9 | Articulation marks soft (shown, not failing) at L0–L2, counted from L3? | **Yes** |
| Q10 | K_E(L) for melodic / harmonic play-back = K_H(L) (one level behind technique)? | **Yes** (alternative: K_T) |
| Q11 | Mic-only learners reach reading levels with pedal "not checked" shown on the level? | **Yes**, never blocked |
| Q12 | Target tempos ♩72 → 104 (L0 → L8) as starting guesses, calibrated on the two accounts? | **Yes** |

## 13. Amendments to other docs (when approved)

- **SPEC-PRACTICE-BY-SUBAREA v2:**
  - §3.1: Sight-reading and play back become key-based with fresh content.
  - §3.5: the reading row's credit becomes per key, and the reading-keys line is corrected (C♯ / F minor at **L6**; L7 none new).
  - §3.9 (f): stays.
  - §4.2: "Key-free sub-areas" loses Sight-reading and play back.
  - Q7: wording per §3.4.
- **CALIBRATION-PIANO-GRADES:**
  - §8.6: "its pieces are written phrases" → `k-read` is generated. Metres 2/4, 3/8, 6/8, 9/8, 12/8, 5/x and 7/x are parameters. Pedal, clef change, 8va and tempo changes are new.
  - §3.21: the L7 key note.
- **AUDIT-BY-EAR:** §4.4 Keys column and §4.9 (melodic / harmonic key-based, K_E); §4.6 (the fresh slot is per key).
- **SPEC-REPERTOIRE-READING:** §3.3 "The reading pass" (`READING_PASS` replaced for gating by the scale rule over stage × key items); the R factor kept only for stats; §3.1 sources unchanged.
- **SPEC-AREA-MEASURE:** D1 (fresh pass kind folds into the drill pass for reading and by-ear), D8, D14 (stats only).
- **Code docs:** `keySets.ts` header, `subAreas.ts` keyKind comment, `readingRank.ts` header (deleted after R2).
---

## Amendments from the piano-depth sections (v1.1, 2026-12-14)

Applied from the amendment lists of SPEC-PIANO-DEPTH v1's six sections. Where a pair rule here differs from the one matrix, SPEC-VARIATION-LOAD §18 (data `docs/piano-depth/matrix.json`) wins: it is the spec of record for every pair.

- **§7, rows "Accents" and "Dynamics" (E §12).** Soft becomes **graded from L4 on MIDI** (LBC R5), in the feature order of §6.3. Articulation stays graded from L3 (Q9). The pedal mark is graded from L6 on pedal keyboards (SPEC-PEDAL §6.2).
