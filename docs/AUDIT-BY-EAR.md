# Audit: playing by ear, Piano and Ear courses (2026-12-12)

## תקציר (עברית פשוטה)

1. **מה יש היום בפסנתר.** בתת־התחום By ear יש 24 שלבי תרגיל: 16 של "אוזן של פסנתרן" (`k-ear`) ו־8 של "משפטים בשמיעה" (`k-phrase`). הם מגיעים עד דרגה 8: בלוז ג׳אז, גשר של AABA, ושמונה תיבות מעל צורה. אבל:
   - כל משפט נוצר מזרע קבוע לפי סולם ואפשרות. לכן לכל שלב יש רק 12 עד 60 משפטים שונים. מהנגינה השנייה הלומד כבר זוכר, ולא שומע מחדש.
   - הטמפו קבוע (♩72–88) מהצליל הבודד ועד גשר של 32 תיבות.
   - אין חיקוי שמתארך, ואין ספירה של מספר ההשמעות.
   - במפגש "לפי סולם" מוגש תמיד רק השלב הראשון, תיבה אחת של צלילי אקורד, בכל דרגה.
2. **מה יש בקורס Ear.** הוא עשיר: הכתבה מלודית עד 8 תיבות מודולנטיות, הכתבה הרמונית עד AABA בטמפו 150, הקשה חוזרת של מקצבים, שירה חוזרת, ומאמן תמלול עם 9 שלבים. אבל רק משחק Echo Chain מאריך את המשפט תוך כדי, וכל הצלילים מסונתזים, בלי הקלטות.
3. **הבוחנים** (ABRSM, RCM) חלשים בנגינה בשמיעה: מ־4 עד 11 צלילים, ומקול עליון לקול תחתון. בתוכניות הג׳אז (Open Studio, Berklee, Bruce Arnold) העולם ההרמוני עשיר הרבה יותר. הסולם המוצע שומר על "דרגה N = Grade N" באורך ובמורכבות, ומוסיף את התוכן הג׳אזי כדרישה של האפליקציה, ומסמן אותו ככזה.
4. **ההמלצה:**
   - By ear יקבל שלושה תת־תחומים: `melodic` (נגינה חוזרת של מנגינה ומשפט), `harmonic` (קו בס, אקורדים ומהלכים) ו־`transpose`.
   - `harmonic` יהיה שער מדרגה 3, ו־`transpose` מדרגה 4. תמלול מהקלטות יהיה תרגול ותגים, לא שער.
   - בכל דרגה שלושה שלבים: קודם תשובה בזמן חופשי, אחר כך תשובה בזמן במעגל שאלה ותשובה, ובסוף בטמפו היעד עם פחות השמעות.
   - "מנוע חיקוי" יאריך את המשפט צעד אחרי צעד בזמן תרגול. המדידה נשארת על פריטים באורך קבוע, וכלל המעבר לא משתנה.
   - כל פריט ייווצר טרי בכל פעם, בלי זרע קבוע.
5. **החיבור לקורס Ear (לפי ההחלטה המעודכנת: הכרה הדדית רצויה).**
   - נגינה בשמיעה טרייה בפסנתר נספרת כראיה מלאה במושגים המקבילים בקורס Ear. משם נפתח "Level N ready" וסבב קידום קצר.
   - בכיוון ההפוך, הכתבה הרמונית ושירה חוזרת בקורס Ear מסמנות "מוכן" בפסנתר. הסבב בפסנתר עדיין מנוגן, כי הביצוע נשאר של הכלי.
6. בסוף המסמך יש 8 שאלות לבעלים, ולכל אחת ברירת מחדל.

מונחים: **שלב תרגיל** = drill step. **תת־תחום** = sub-area. **דרגה** = רק 0–8. **השמעה** = כל פעם שהמשפט נשמע לפני התשובה. **חיקוי** (mimic) = לשמוע ולנגן מיד בחזרה.

---

## 0. Scope and sources

- **Code read:**
  - `src/engine/axes.ts` (AXES.keys `byear` = `k-ear`, `k-phrase`)
  - `src/engine/drills/generate.ts` (`genKeysEar`, `genKeysProgEar`, family `k-ear`)
  - `src/engine/drills/phraseDrills.ts`, `src/engine/phraseEar.ts`, `src/engine/drills/progEar.ts`
  - `src/engine/contentTier.ts:178-179`, `src/engine/drills/events.ts:48,121-130`, `src/engine/drills/channel.ts`
  - `src/engine/drills/keyIndex.ts:545-560`, `src/engine/channelPlan.ts:410-420`, `src/engine/repMelody.ts`
  - `src/ui/DrillTake.tsx:330-372` (EarCard)
  - The Ear-course files listed in §1.2.
- **Docs read:** `PIANO-SUBAREAS.md`, `CALIBRATION-PIANO-GRADES.md` (merged from the two named branches), `ANALYSIS-EAR-COURSE-OVERLAP.md` §5, `RESEARCH-EXERCISE-GAPS-EAR-IMPROV.md` §3, `SPEC-EAR-AND-READING.md`, `SPEC-LICKS-TRANSCRIPTION.md`.
- **Counts:** from a throwaway vitest probe over `catalog()` (every spec × every key). The probe was deleted and not committed.
- **Owner correction (2026-12-11/12), applied throughout:**
  - Cross-course recognition is wanted (model A).
  - Ear stays standalone, and shared concept ids carry evidence both ways.
  - Evidence gives "Level N ready", and a ~2-minute promotion round confirms it.
  - Only instrument performance stays per instrument.
  - "No double counting" is dropped from the brief.

---

## 1. Inventory today

### 1.1 Piano course, By ear

**Where the steps sit.** `contentTier.ts` places each step at a level:
- `k-ear`: steps 1–2 at L0, 3 at L1, 4–6 at L2, 7 at L3, 8 at L4, 9 at L5, 10–11 at L6, 12 at L7, 13–16 at L8.
- `k-phrase`: step 1 at L4, 2 at L5, 3 at L6, 4 at L7, 5–8 at L8.
- `PIANO-SUBAREAS.md` §3 files every step under `byear · playback`, except `k-ear-8`, which goes under `byear · transposition`.

**What every step shares:**
- **Keys:** all 12 for every step (`keys12.ts` widens the listed keys).
- **Tempo:** every `k-ear` step uses ♩72 → 88 (`KEYS_EAR_TEMPO`).
- **The call is played inside the take.**
  - `k-ear`: one hearing, then you answer in the bars that follow, on the click. There is **no replay button**: EarCard shows replay only when `drill.phrase` is set.
  - `k-phrase`: unlimited "Hear again" and "Slower" (×0.65) **before** the take. Nothing records how often they were used.
- **Grading:**
  - `k-ear` melodic steps go through `chordDrill` events. Each answer note must have the required pitch, at the bar position after the call.
  - `k-ear` harmonic steps: required pitch classes, plus the bass (any voicing passes). For progressions, `harmonyGrade` scores root, colour and bass per chord.
  - `k-phrase`: `phraseGrade` / `comparePhrase` aligns your notes to the phrase. The octave is folded and rhythm is judged on your own pulse. Score = found × (0.6 + 0.4 × in time) − extras.
- **Channel:**
  - The first take of an item is `ear-fresh`; every later take is `ear-known` (`channel.ts`).
  - The music is seeded by `family:kind:key:option` (`rng(\`k-ear:${kind}:${key}:${op}\`)`, `phraseOf`), so **the same item always plays the same call**.

| Step | L | What is played back | Length of the call (probe) | Melodic / harmonic | Rhythm | Distinct calls |
|---|---|---|---|---|---|---|
| k-ear-1 | 0 | one note after I–V, ×4 rounds | 1 note | melodic | half note | 12 |
| k-ear-2 | 0 | 3 notes by step / with skips, ×4, after an I–IV–V–I bar | 3 notes | melodic | quarters | 24 |
| k-ear-3 | 1 | intervals up / up-down / together, ×4 | 2 notes | melodic + harmonic dyad | halves | 36 |
| k-ear-4 | 2 | 2-bar diatonic melody, ×2 rounds, steps (op 0) or leaps to a 5th (op 1) | 7–9 notes, 2 bars | melodic | 8ths + quarters (4 fixed rhythms) | 24 |
| k-ear-5 | 2 | bass of 4 triads (op 1 with inversions), left hand | 4 notes | harmonic (bass) | whole notes | 24 |
| k-ear-6 | 2 | 4 triads (op 1: V7 and ii7), any voicing, ×2 | 4 chords | harmonic | halves | 24 |
| k-ear-7 | 3 | harmonise a 4-note melody with I, IV, V (both hands) | 4 notes → 4 chords | harmonic from melodic | whole notes | 12 |
| k-ear-8 | 4 | 2-bar melody, played back up a 5th (op 0) or a 4th (op 1) | 7–9 notes | melodic, transposed | 8ths + quarters | 24 |
| k-ear-9 | 5 | two parts, melody over bass (op 1: walking bass), ×2 | 2 bars × 2 voices | two-part | quarters / halves | 24 |
| k-ear-10/11 | 6 | ii–V–I as shells / rootless A-B, bass in the left hand | 3–4 chords, 4 bars | harmonic | half / whole | 24 + 24 |
| k-ear-12 | 7 | 8 bars: secondary dominants and inversions | 8 bars | harmonic | – | 12 |
| k-ear-13 | 8 | tritone subs and backdoor | 8 bars | harmonic | – | 12 |
| k-ear-14 | 8 | altered dominants, upper structures | 5–6 bars | harmonic | – | 24 |
| k-ear-15 | 8 | 12-bar jazz blues | 12 bars | harmonic | – | 24 |
| k-ear-16 | 8 | AABA: hear the A, play back the bridge | 16 bars heard, 8 played | harmonic | – | 12 |
| k-phrase-1 | 4 | 1 bar of chord tones over the chord | 4–5 notes | melodic over comp | straight 8ths, ♩72→100 | 36 |
| k-phrase-2 | 5 | chromatic / double approach notes | 9–13 notes, 2 bars | melodic | straight, ♩72→100 | 36 |
| k-phrase-3 | 6 | enclosures (5 types) | 9 notes | melodic | swing, ♩72→110 | 60 |
| k-phrase-4 | 7 | bebop-scale passing tone | 9 notes | melodic | swing, ♩72→110 | 36 |
| k-phrase-5 | 8 | 2-bar line over ii–V–I | 17 notes, 3 bars | melodic | swing, ♩76→120 | 24 |
| k-phrase-6 | 8 | altered tensions on the V | 17 notes | melodic | swing, ♩76→120 | 36 |
| k-phrase-7 | 8 | 4-bar solo phrase | 29–32 notes, 4 bars | melodic | swing, ♩80→132 | 24 |
| k-phrase-8 | 8 | 8 bars over a form (blues, rhythm-changes A) | 61 notes, 8 bars | melodic | swing, ♩80→132 | 24 |

**Highest level reached.** Both melodic and harmonic play-back reach L8, and transposition reaches L4:
- melodic: `k-phrase-8`, 61 notes, 8 bars, ♩132;
- harmonic: `k-ear-15/16`, a 12-bar blues and an AABA bridge, both at ♩72–88;
- transposition: `k-ear-8` is its only step.

**Where it is served:**
- **Path / Drills:** each family's levels in order. The 2026-12 sub-area model counts per level `2 1 3 1 1 2 3 2 8` play-back steps and `· · 0 0 1 0 0 0 0` transposition steps (`PIANO-SUBAREAS.md` §3).
- **By key (key session, Block R, `keyIndex.ts earRungs`):** only `k-phrase-1` (one bar of chord tones), plus "hear and continue" triads (`k-sharm-7/8`). This is the same at every level, so an L6 learner still gets the L4 call in the key session.
- **Workout / first plan:** `plan.ts:522` puts `k-ear` in the first plan for every emphasis. `channelPlan.ts` gives one `dose.ear` a session from `EAR_FAMILY.piano = 'k-phrase'`.
- **Level test:** `levelTest.ts:212-219` rungs `k-ear-1/2/4/5/6`, `k-phrase-2/5` (jazz: `k-ear-10`). `earCheckDrill` serves one unseen phrase one level below the placed level.
- **Repertoire:** `repMelody.ts` plays any melody drill "by ear" (phrase call, notation hidden) and "hear and continue". These are recorded as ear takes, outside the sub-area steps.
- **Echo games:** none are piano-specific.

**Findings, Piano:**

1. **The items can be memorised.**
   - 12–60 distinct calls per step, and every repeat is identical. The second take of an item measures memory, not hearing.
   - This breaks the "no memorisable items" rule.
   - `PIANO-SUBAREAS` already asks for ≥ 50 distinct per step "with salting". That is not built.
2. **Tempo is flat.** The `k-ear` tempo stays at ♩72–88 from one note up to a 32-bar AABA. The Ear course's grid dictation of the same AABA runs at ♩150.
3. **Hearings are not counted.**
   - `k-phrase` allows unlimited replays and slowing, unrecorded.
   - `k-ear` allows exactly one.
   - Neither treats the number of hearings as a difficulty axis, which every source in §2 does.
4. **No mimic ladder.** Every step has a fixed length. The span grows only by jumping to the next step (2 bars → 4 bars → 8 bars between `k-phrase-5`, `-7` and `-8`).
5. **Melodic play-back has a hole at L1–L3.**
   - L1 is intervals only. L2 is one 2-bar melody kind with 4 fixed rhythms. L3 has no melodic step.
   - There is no minor key, no 3/4, no anacrusis, and no register beyond C4–C6.
6. **The harmonic steps are early against the boards** (CALIBRATION §3.19, §5.2): bass line / progression at L2 → L5–L6; harmonise at L3 → L8; two parts at L5 → L6–L7.
7. **Transposition has one step** (L4: up a 4th or 5th only). The approved sub-area starts at L2 with nothing in it.
8. **By key does not follow the learner's level** (see Where it is served).
9. **Cross-course evidence leaks and gaps** (Ear inventory, §1.2, last part):
   - Piano takes write Ear tags at w 0.5 with no channel filter (`path.ts subEvidence`).
   - Piano takes never write Ear *trials* (`ui/axisWriters.ts:68`).
   - The Ear round's seed parameter exists but is not wired (`progressView.ts:675-682`).

### 1.2 Ear course

**Shared rules** (`earLevel.ts`, `earTier.ts`):
- **Levels:** each Ear area runs L0–L8.
- **Readiness:** P(score ≥ 0.70) must be ≥ 0.9 when a level has ≤ 4 exercises, and ≥ 0.8 otherwise. It also needs ≥ 20 cold trials over ≥ 3 days, and each exercise ≥ 6 trials over ≥ 2 days.
- **Promotion round (`EarRound.tsx`):** "Level N ready · a 2-minute check". It is a sequential test of 10–30 quick items, with no aids, one attempt each, and a skip counts as wrong.
- **Replays:** unlimited, but each costs fluency points. Only `one-hearing` limits hearings to one.
- **Sung answers:** pass within ±65¢, octave-free, with the take's own drift removed.

| Area / item | Levels (tier) | What is heard | Response | Top |
|---|---|---|---|---|
| melody-change | L1–L2 | 4–6-note tunes | choice | – |
| intervals (melodic, harmonic, compound) | L2–L4, L6 | 2 notes | choice | compound at L6 |
| staff-dictation 1–10 (`topicsWritten.ts:202-351`) | written, tiers to L4 | 3 notes → 2 bars with rhythm → minor, bass clef, 6/8 pick-up at ♩96 → **8 bars modulating to V at ♩104** → 7 atonal notes | notes on the staff | 8 bars |
| two-voice / two-part (`topicsWritten.ts:458-565`) | L5–L6 | 2 voices, 4 bars of imitation at ♩92; minor with suspensions | choice / written | – |
| three-voice 1–6 (`topicsStageC.ts`) | L7 | 4–6 chords at ♩80 | written / quick | – |
| one-hearing 1–4 | placement | 5 notes → 4 bars of minor, **one hearing** | written | 4 bars |
| figure-out 1–4 (`topicsProgGames.ts:207`) | L3–L4 | 4-bar tune: home, bass, a chord, first 3 degrees | choice | – |
| singDegrees, songsLesson (`lesson.ts`) | lessons | 3-note degree shapes; PD song openings ≤ 5 notes | **sung** | 5 notes |
| sight-modulate 1–5 (`topicsGaps.ts:38`) | reading | sing a written modulating line, ≤ 13 notes | sung | – |
| audiation 1–5 (`topicsHarmony2.ts:76-264`) | – | music drops out; L4 sings the next degree on the click | choice / sung | inner hearing, 1 degree |
| jazz-phrase 1–7 (`topicsJazzEar.ts:724-904`) | L8 | 4–8 swung notes at ♩132; enclosure ID; write 5–8 notes over a dominant | choice / written | 8 notes |
| guide-line 1–3 | L8 | guide-tone lines over 3–7 chords, ♩140 | choice | – |
| chord quality, inversions, 7ths, dim7 (`topicsHarmony2.ts`) | L0–L5 | one chord | choice | – |
| cadence-types, function-ear, where-home | L3–L7 | cadences in texture, name the chords | choice | – |
| harmonic dictation (`topicsAD.ts:955-1000`, `topicsWritten.ts:760-793`) | written, L5–L8 | 4 chords: I-IV-V → + ii, vi → inversions, V/V → minor → 7ths, ii–V–I → **secondary dominants and borrowed chords** | choice of 4 progressions | diatonic + secondaries |
| bass dictation 1–4 (`topicsWritten.ts:699-756`) | written | 4–5 chords; soprano + bass + RN | written | – |
| grid dictation (`progGrid.ts:197-206`) | L4, L8 | 4 triads at ♩92 → 8 bars with secondaries at ♩108 → subs, alt, rootless → 12-bar blues at ♩132 → **32-bar AABA at ♩150** | chord chips per bar | 32 bars |
| jazz-dictation 1–6 (`topicsHarmony3.ts:388-477`) | L8 | progressions at ♩116; a 9-note walking bass at ♩112 in the bass timbre | written | – |
| jazz-changes 1–5 | L8 | up to Coltrane changes, ♩132–168 | choice | Coltrane |
| modulation 1–5, key-centres 1–3, modulation-means | L6–L7 | close keys → distant keys → a tune's key centres | choice | – |
| sing-intervals L5 (`topicsPitch2.ts:575`) | L5 | sing a named chord's arpeggio | sung | sung-chord merges 2–6 not built |
| rhythm-echo 1–7 (`topicsEarStart.ts:27-64`) | L0–L5 | 1–2 bars on snare: quarters → 8ths → dotted → 3/4, 6/8 → syncopation | **tap back** | 2 bars |
| rhythm-memory 1–5 | L1, L6 | 1, 2, 4 bars at ♩100 | choice | 4 bars |
| rhythm-build / rhythm lessons | written, L3 | 1–2 bars | build | – |
| polyrhythm, swing-ratio | L8 (no L7) | – | – | – |
| Transcription coach (`transcribe.ts:34-44`) | 9 levels (path: jazz 4–8) | 2-note motif → 1 bar → folk 2 bars → chord tones → approach → blues → **bebop 3–4 bars** → ii–V–I phrase at ♩112 | play back (MIDI / mic / sung) **then** write degrees; 50 / 75 / 100 % speed | 4 bars |
| Licks (`licks.ts`) | 4 levels | 27 app licks | play in 12 keys | – |
| My Song (`mySong.ts`) | – | own recording, ≤ 240 s, phrases ≤ 8 notes | play / sing back, write degrees | **never Ear evidence (P12)** |
| Echo Chain / Beat Echo (`memoryGame.ts:155`, `match.ts:72`) | games | starts at 2, +1 per round, uncapped; tier targets 5–9; top tier chromatic at ♩120 with no pads | play / sing / tap | the only growing passage |
| Transcription Race (`gameTiers.ts:498`) | game | 4–8 notes at ♩90–140 | keyboard | – |
| singback (Voice game) | – | 2–5 notes at ♩66–88 | sung | – |
| Exam prep (`examPrep.ts`, `bagrut.ts`) | mode | Bagrut and conservatory mocks | – | **no ABRSM / RCM aural mock** |

**Highest level reached:**
- **Melody:** L8, but only as short material: jazz-phrase is ≤ 8 notes, and the longest melodic dictation is 8 bars (in the written tier, placed ≤ L4).
- **Harmony:** L8, with the 32-bar AABA at ♩150.
- **Rhythm:** L8 (polyrhythm), with an empty L7. Rhythm echo stops at 2 bars, at L5.
- **Transcription coach:** a 4-bar phrase.
- **Improv:** L3.

**Findings, Ear:**

1. **Recognition goes far, production stays short.** The harmonic recognition ladder is strong (it reaches Coltrane changes). But anything *produced back* (sung, played, tapped) stops at 2–4 bars.
2. **Only one thing grows.** Echo Chain is the only passage that lengthens adaptively, and it is a game outside the levels.
3. **No real recordings, and no timbre other than piano, snare and bass.** The `officialRecordings.ts` lists are empty.
4. **No ABRSM / RCM aural mock**, though Level N = Grade N.

---

## 2. Benchmark (verified = read on the page; [U] = unverified)

| Source | What it drills | How difficulty rises | Status |
|---|---|---|---|
| **Open Studio, 5-Minute Ear Training** (Adam Maness; 34 videos, about 4 h, "Level 2"). A course named "Daily Ear Training" was not found under that name; this is the public daily-dose course. | Wk 1–2: melody up / down / up-and-down, then 3-note and 4-note melodies. Wk 3–5: two-voice harmony → triads closed → inversions → open → 7ths closed / open → cadences with triads, then inversions, then 7ths. Wk 6: training days + final. | contour → note count (2 → 3 → 4) → harmony by voicing → 7ths → cadences; review days built in | verified (openstudiojazz.com/?p=522450) |
| Open Studio, other | "Ear Training with Transposition" inside Peter Martin's Jazz Piano Method; "Hearing Great Harmony"; "The Harmony Games" | – | verified that they exist; content [U] |
| **Adam Maness YouTube / podcast** | Episodes on ear basics and hearing inner voicings | The owner describes a mimic passage that grows in length and complexity. That growing call-and-response format **could not be confirmed** without watching the videos. | [U] format |
| **Berklee** (movable do) | ET1: major, intervals m2 → 7ths, I / IV / V → V7, ii, vii°, diatonic cycles. ET2: minor forms (jazz melodic minor first), swing vs straight, 16th syncopation, triplets, inversions, all 7ths, guide tones. **Harmonic Ear Training** (12 lessons): bass lines major → minor → voice leading → 7ths with guide tones → inversions → chromatic → secondary dominants → ii–V → reharm. | Each week mixes performance, recognition, dictation and sight-singing | verified (online.berklee.edu course pages) |
| **Wyatt / Schroeder, *Ear Training for the Contemporary Musician*** | pitch matching → singing scales → intervals → transcribing melodies and rhythms → chords and progressions → 7ths and blues → modal interchange, chromaticism, modulation | topic sequence | verified (publisher listing); full table of contents [U] |
| **Bruce Arnold** | one note against a key centre after a cadence; guess fast | **speed** is the lever (each One-Note CD twice as fast) → contextual (sing first) → in real music and other timbres → 2-note → secondary dominants → key retention → 3- and 4-note. Pass about 50 % to open the next form, about 80 % to move up. | verified (brucearnold.com) |
| **Coker, *Hearin' the Changes*** | standards grouped by shared progressions; recognise them by ear | progression families | verified (publisher) |
| Hal Crook | ear training listed in *How to Improvise*; call-and-response specifics | – | [U] |
| **Karpinski, *Aural Skills Acquisition*** | dictation = hearing → short-term memory → understanding → notation; extractive listening and chunking extend memory | about 2 hearings for 12–20 notes; tempo, number of hearings and the gap between them are all levers; memory ≈ 4 chunks | verified via a dissertation citing p. 103 |
| **Functional / movable-do** (Benbassat, Kodály) | degrees against a cadence; resolve to tonic; Kodály sol–mi → la → do–re → fa, ti last | add degrees one at a time | verified (secondary pages) |
| **"Sing it, then play it"** (Clark Terry, "imitate, assimilate, innovate") | take phrases off records, sing them exactly, then play in 12 keys and all registers, slow → fast | imitation before invention; 12 keys | verified as reported by jazzadvice.com; primary quote [U]. Hal Galper, "all music is played by ear": verified. Barry Harris / David Baker prescribing sing-first: [U]. |
| **RCM** playback | Prep A–B about 4 notes → L1–2 5 notes → L3 5–6 → L4 6–8 → L5 ≤ 8 (3 hearings, clap or sing after the 2nd, play after the 3rd) → L6 ≤ 9 → L7 ≤ 10 → L8 ≤ 11 with upbeat → L9 upper of 2 parts → L10 lower of 2 parts. Progressions: I–IV–I / I–V–I at L5 → I–IV–V at L7 → name a 4-chord progression at L8–9. | +1–2 notes a level; 2 hearings, then 3 | verified (RCM syllabus PDFs) |
| **ABRSM** aural | G1 echo of 2-bar phrases, tonic–mediant · G4–5 one melody played twice, within an octave · G6 upper of 2 parts · G7 lower part · G8 lowest of 3 parts, cadences, modulation | texture, not length | verified via teacher guides; G2–G3 detail [U]; no official bar counts |

**What the sources share** (difficulty axes used below):
1. **Length.** Grows 1–2 units a step.
2. **Tonal context first.** Every source anchors the call to a cadence before it plays.
3. **Pitch material.** Range and set: tonic triad → pentascale → octave → full scale → chromatic → modal or modulating.
4. **Rhythm.** Simple → 8ths → dotted → compound → syncopation → swing → triplets.
5. **Texture.** One line → upper of two → lower of two → lowest of three.
6. **Harmony.** Bass → triads → inversions → 7ths with guide tones → ii–V → secondary dominants → subs → forms.
7. **Hearings.** 3 → 2 → 1.
8. **Tempo and response latency.** Arnold doubles the speed; ABRSM wants the echo in time.
9. **Keys.** C / G → ≤ 4 accidentals (boards) → all 12 (jazz).
10. **Timbre and real recordings.** Last.
11. **Response mode.** Identify → sing → play → write.

**The boards against jazz pedagogy:**
- The boards top out at about 11 notes, and then the bass of three parts.
- The jazz sources expect whole phrases and progressions in 12 keys.
- None of the sources publicly documents a lengthening call-and-response engine, so it would be the app's own design. That suits the owner's mimic ask.

---

## 3. Gaps

| # | Gap | Piano | Ear | Note |
|---|---|---|---|---|
| G1 | **Fresh material**: calls are seeded per key and option, so repeats can be memorised | **yes** (12–60 per step) | partly (fixed seeds in some sight-singing, P-E4) | blocks all honest measurement |
| G2 | **Mimic ladder of length × complexity** that grows inside a session | **missing** | only Echo Chain, outside the levels | the owner's main ask |
| G3 | **Hearings as an axis**, recorded per take | missing (1 or unlimited, unrecorded) | counted only as a fluency cost | |
| G4 | **Tempo rises with level** for by-ear answers | missing (`k-ear` ♩72–88 flat) | present in recognition | |
| G5 | **Call and response at tempo**: answer in the next bars without stopping, at the level's tempo | partly (k-ear answers on the click, but slow) | rhythm echo only | |
| G6 | Melodic play-back **L1–L3**: minor, 3/4, anacrusis, wider range, 4–8-note diatonic melodies | **missing** | written dictation has it | |
| G7 | **Harmonic play-back** placed honestly, and with a ladder: bass → triads → inversions → 7ths → ii–V → secondaries → forms | exists, but too early and coarse | recognition only, nothing played | |
| G8 | **Bass lines**: roots → inversions → walking line played back | 2 steps | written walking-bass dictation (L8) | E1 in RESEARCH-GAPS |
| G9 | **Longer phrases and full choruses**: 8 → 16 → 32 bars, chunked | stops at 8 bars (melodic) | stops at 8 bars written / 4 played | |
| G10 | **Transcribing from recordings** (legal sources: own audio, public-domain recordings) | missing | My Song only, never evidence | see §4.7 |
| G11 | **Sing before playing** as an optional step | missing | separate (sung items) | Terry, RCM L5+ |
| G12 | **Inner hearing**: the app drops out, you keep the line going and play the bars it skipped | missing | audiation L4, one degree | |
| G13 | **Modulating material** played back: melody or progression through a pivot | missing | recognition L6–L7; written 8 bars to V | |
| G14 | **Transposition of phrases and progressions**: any key, then 12 keys, then at tempo | 1 step (4th / 5th only) | `transpose/pitch` concept only | approved sub-area |
| G15 | **Two- and three-part play-back**: upper, lower, inner voice | 1 step (melody + bass) | written (three-voice L7) | ABRSM G6–8 |
| G16 | **Other timbres** in the call (horn, guitar, bass, voice samples the app has) | piano only (phrase bass on `b-phrase`) | piano, snare, bass | Arnold "instrumental colour" |
| G17 | **By key follows the learner's level** | missing (always `k-phrase-1`) | n/a | |
| G18 | **Cross-course evidence wired** (fresh takes → Ear trials; seeded round) | missing | missing | owner correction |
| G19 | ABRSM / RCM aural mock in exam prep | n/a | missing | Level N = Grade N |

---

## 4. Recommendation

### 4.1 Sub-areas: three, honestly gated

| Sub-area | Gate from | What it is | Why |
|---|---|---|---|
| `melodic` (rename of `playback`) | **L0** | hear a line and play it back in the same key: melody, phrase, top or bottom part, from a recording at L8+ | every board and every jazz source |
| `harmonic` (new) | **L3** | hear harmony and play it back: bass line → chords → progressions → forms | the jazz core (Open Studio, Berklee Harmonic ET, Coker). Gating it earlier repeats the calibration's "+5" problem. Before L3 it is practice and credit only. |
| `transpose` (kept) | **L4** | hear it in one key, play it in another: melody, then progressions | no board asks for it (CALIBRATION §3.20). The owner approved it, and the jazz tradition (Terry, Open Studio's transposition unit) wants it. L4 is the compromise between the owner's L2 and the calibration's "L5 or no gate". Practice credit L2–L3. |

**Transcription is not a fourth sub-area.**
- It is the top mode of `melodic`, used from L6 for long material and at L8+ for recordings.
- The legal pool is thin, and My Song is never evidence (P12). A promotion gate would then depend on whether the learner happens to own recordings.

**Cost per level.** Each gated sub-area needs ≥ 2 steps at every level from its gate (the PIANO-SUBAREAS rule):
- `melodic`: 9 levels × 3 stages = 27 steps;
- `harmonic`: 6 × 3 = 18;
- `transpose`: 5 × 2 = 10.

That is 55 steps against 24 today, but about 30 of them are parameter rows of the same three generators (§4.5), not new kinds.

### 4.2 Stages inside every level (the same for all three sub-areas)

Each level has three stages. This follows the owner's "rubato then tempo" and "timing cue always" rules:

| Stage | Answer | Hearings allowed for a measuring take | Tempo |
|---|---|---|---|
| **a. Free** | after the call, in your own time (the click stops; graded on your own pulse) | the level's maximum | the level's start tempo |
| **b. In time** | call and response: count-in, call, answer in the next bars on the click, no stop | the level's maximum | start tempo |
| **c. At tempo** | as b, at the level's target tempo | one fewer than the maximum (minimum 1) | target tempo |

**Hearings rule.**
- Extra hearings ("Hear again", "Slower") stay available.
- A take that uses more hearings than the stage allows is recorded as practice (`ear-known`), not as a measuring take.
- No new pass threshold is added. The **frozen pass rule** stays as it is: 2 measuring takes on 2 sessions, cross-key, cold ≥ 2 h.

### 4.3 The mimic engine (practice mode inside a stage; the owner's Adam Maness ask)

- **How it runs.**
  - Within a stage, the call starts at the stage's minimum length.
  - After each clean answer the next call is **one unit longer**: a note at L0–L3, half a bar at L4–L6, a bar at L7+. The new call keeps the old call as its start, then adds to it, like Echo Chain.
  - After a miss, the next call is one unit shorter.
  - The flow is hands-free: verdict line → count-in → next call (practice-feedback-short, hands-free-practice).
- **Measurement is unchanged.**
  - The engine records the **span**: the longest clean length at the stage's complexity. It is shown as the learner's progress line ("your span: 11 notes").
  - The span is never a pass rule. Passes come only from the stage's fixed-length items.
  - So the engine adds challenge that keeps rising (challenge-rises-without-rank) without touching the frozen rule.
- **Material.** The extension unit is drawn from the stage's generator: the same key, chords and rhythm vocabulary. The call is always regenerated, never replayed from storage.

### 4.4 The ladder, L0–L8 and beyond

**Columns:**
- **Len** = the measured item length; the mimic span may exceed it.
- **H** = maximum hearings for a measuring take (stage c uses one fewer).
- **Tempo** = start → target, in ♩.
- **Keys** = keys in rotation. 12 means all keys; the by-key session supplies its own key.
- **Grade** = the board anchor. "App" marks a demand the boards do not make: jazz-ear content at an honest difficulty, labelled as such.

#### `melodic`

| L | Len | Material and complexity | Rhythm | H | Tempo | Keys | Grade anchor |
|---|---|---|---|---|---|---|---|
| 0 | 1 → 3 → 4 notes | degrees 1–3, then 1–5, after an I–IV–V–I bar; by step | quarters, halves | 3 | 60 → 72 | C, G, F | RCM Prep A–B (about 4 notes), ABRSM Initial |
| 1 | 4–5 notes / 2 bars | major pentascale, starts on 1 or 5; steps and 3rds | + dotted half | 3 | 66 → 80 | ≤ 1 ♯ / ♭ | RCM L1–2 (5 notes), ABRSM G1 (2-bar echo) |
| 2 | 5–6 notes / 2 bars | + minor pentascale; skips inside the tonic triad | + 8th pairs, 3/4 | 2 | 72 → 84 | ≤ 2 | RCM L3, ABRSM G2 |
| 3 | 6–8 notes / 2 bars | full octave; leaps inside I / IV / V; lower register (left hand) as an option | + dotted quarter, 6/8 | 2 | 72 → 88 | ≤ 3 | RCM L4 |
| 4 | 8 notes / 2–4 bars | harmonic minor; anacrusis; **jazz option**: 1 bar of chord tones over maj7 / dom7 (today's `k-phrase-1`) | + syncopation, swing 8ths (jazz) | 2 | 76 → 96 | ≤ 4 | ABRSM G4, RCM L5 (≤ 8 notes) |
| 5 | 9–10 notes / 4 bars | chromatic passing and approach notes (`k-phrase-2`); classical: neighbour tones and an arpeggio leap of a 6th | 16th pairs, triplets | 2 | 80 → 100 | 12 | RCM L6, ABRSM G5 |
| 6 | 2 parts × 2 bars, **or** a 2-bar bebop line | **upper of two parts** (melody over a bass); enclosures (`k-phrase-3`); bebop passing tone (`k-phrase-4`) | swing; compound | 2 | 84 → 112 | 12 | ABRSM G6 upper part, RCM L7 (10 notes) |
| 7 | 4 bars, **or** 2 parts with the lower part asked | **lower of two parts** (walking bass in quarters); a 4-bar solo phrase (`k-phrase-7`); altered tensions on V (`k-phrase-6`) | swing at tempo | 1 per 2 bars (H = 2 for 4 bars) | 92 → 126 | 12 | ABRSM G7 lower part, RCM L8 (11 notes, upbeat) |
| 8 | 8 bars over a form (chunked 2 + 2 + 4) **or** the outer voices of 3 parts | 8 bars over a blues or rhythm-changes A (`k-phrase-8`); **lowest of three parts**; a modulating line to V or the relative key | full jazz rhythm vocabulary | 1 per chunk | 100 → 144 | 12 | ABRSM G8 lowest of 3 parts and modulation; jazz length is App |
| 8+ | 16 → 32 bars, a chorus | full chorus play-back in chunks; transcribe from own audio or public-domain recordings; trade fours with the band at tempo (inner hearing: the band drops a bar, you keep the line) | – | 1 | 120 → 200 | 12 | diploma / App: badges and practice only |

#### `harmonic` (L0–L2 credit only)

| L | Material (play back: bass in the left hand, chord in the right; any voicing that has the required notes passes) | Len | H | Tempo |
|---|---|---|---|---|
| 0–2 | (practice) the bass of I–V–I, then I–IV–V–I roots | 3–4 chords | 3 | 60 → 72 |
| 3 | **bass line** of 4 triads I / IV / V (roots), then I–IV–V–I triads, any voicing | 4 chords, 1 a bar | 2 | 66 → 80 |
| 4 | + ii and vi; the **bass with inversions** (stepwise bass, today's `k-ear-5` op 1); V7 | 4 chords | 2 | 72 → 88 |
| 5 | diatonic 7ths; **ii–V–I as shells** (App, jazz); classical: I–IV–I6/4–V7–I and plagal / deceptive | 4 bars | 2 | 72 → 96 |
| 6 | ii–V–I **rootless A / B** in major and minor (♭9 on V) (App); **secondary dominants** V/V and V/vi in 4–8 bars; the **walking bass** of a ii–V–I (left hand alone) | 4–8 bars | 2 | 80 → 108 |
| 7 | 8 bars with secondaries and inversions (`k-ear-12`); **a modulation** to V, IV or the relative key through a pivot; harmonise a melody with I / IV / V / ii / vi (today's `k-ear-7`, moved here) | 8 bars | 1–2 | 88 → 120 |
| 8 | 12-bar jazz blues (`k-ear-15`); rhythm-changes A; AABA bridge (`k-ear-16`); tritone subs and backdoor (`k-ear-13`); altered dominants (`k-ear-14`). Classical twin: 8 bars with an augmented 6th and a modulation | 12–16 bars | 1 per 4 bars | 96 → 144 |
| 8+ | a full 32-bar AABA; Coltrane changes; distant modulations; play back a progression from a recording | 32 bars | 1 | 120 → 180 |

#### `transpose` (L2–L3 credit only)

| L | Material | Target keys |
|---|---|---|
| 2–3 | (practice) a 4–5-note call played back up a 5th, then up a 4th | 1 named key |
| 4 | a 2-bar melody from the `melodic` L3 pool → any named key (today's `k-ear-8`, widened) | any of 12 |
| 5 | the L4 melody, plus a 4-chord bass line → any key | any of 12 |
| 6 | a 2-bar jazz line (approach notes) and a ii–V–I shell progression → any key | any |
| 7 | 4 bars; the progression with rootless voicings; **3 keys in a row** (call once, answer in key A, then B, then C) | rotation |
| 8 | 8 bars (melody), or a 12-bar blues (harmony), in a key named at the count-in, at tempo | any, at tempo |
| 8+ | a line through all 12 keys by the cycle, without stopping | 12 |

**What one stage looks like, `melodic` L4.**
- **4a:** an 8-note harmonic-minor melody after the cadence. Hear it ≤ 2 times, then answer freely.
- **4b:** the same, answered on the click in the next 2 bars.
- **4c:** ♩96, 1 hearing.
- **Mimic practice:** at the 4b settings, starting at 5 notes and adding one note per clean answer.
- **Style focus** picks the content: in jazz focus the chord-tone bar over maj7 / dom7, in classical focus a minor melody with an anacrusis. The difficulty is the same.

### 4.5 What is measured from MIDI, and what passes

- **Pitch:**
  - `melodic` uses `comparePhrase` (alignment; a missed or extra note costs only itself).
  - **Register:** octave-free at L0–L3. From L4, the whole answer may sit ±1 octave from the call (a fixed offset). A note in another octave *inside* the line counts as wrong.
  - `harmonic` uses `harmonyGrade` as now: per chord root, colour and bass, with any voicing of the required notes.
  - `transpose` grades the answer against the call moved to the named key, with the same comparers.
- **Rhythm:** on the player's own pulse (the existing least-squares fit). In stages b and c it is also **against the click**, so the answer must start in its window. The owner's Bluetooth latency (about 170 ms) is a constant offset, and the device calibration already removes it.
- **Hearings:** a new per-take count, `hearings`, stored on the take. It decides measuring vs practice (§4.2).
- **Clean:** the current clean definition of each grader, with no new threshold (pass-rule-freeze).
- **Pass:** the frozen rule, applied per step. Freshness is a precondition: a measuring take must be on a **newly generated call**.
  - The generator salt becomes `session × take`, no longer `key × option`. The key stays part of the item id, so key mastery keeps working.
  - The "item" becomes the *stage in a key*, not the seeded call.
  - Every take is fresh by construction, so `ear-known` then means only "hearings over the stage's allowance" or "after Show me".
- **Generators** (no Claude-composed music; everything comes from rules, as today):
  - `melodic`: one rule-based line generator parameterised by the axes (degree set, leap limit, rhythm cells, meter, mode, chromatic devices, length, parts). It folds `echo-melody`, `two-part` and the `phraseEar.ts` devices into one parameter table.
  - `harmonic`: `progEar.ts` plus `EAR_PROGS` behind one vocabulary table per level.
  - `transpose`: a wrapper over both.
  - The public-domain songbook supplies melodies for `melodic` L1–L4 as an alternative pool, as fresh first contact only.

### 4.6 How it runs: by key, by topic, workout, games

- **By key** (spiral-one-engine: rotate exercises, key fixed).
  - Block R serves the learner's **current stage** of `melodic`, and of `harmonic` from L3, *in the session key*. This replaces today's fixed `k-phrase-1`.
  - `transpose`: the call is in the previous session key and the answer in today's key.
  - "Hear and continue" stays as the L1–L3 inner-hearing warm-up.
- **By topic** (topic fixed, keys rotate).
  - The topic is a by-ear stage, and keys rotate around the cycle of 4ths.
  - The mimic engine runs here as the default practice mode.
- **Workout.** One `dose.ear` a session, alternating `melodic` and `harmonic` once `harmonic` is open. It never uses a call already heard that session.
- **Level test / promotion.** One fresh item per gated by-ear sub-area at the level, one take each (level-test rules). This is today's `earCheckDrill`, widened to the three sub-areas.
- **Repertoire.** "Melody by ear" in `repMelody.ts` stays as practice: piece melodies are learned material, not fresh, so they give no measuring credit.
- **Games.** Echo Chain on the keyboard becomes the game face of the mimic engine. Games never tick the Path (zoom-out decision); they feed span stats only.

### 4.7 Recordings, singing, inner hearing (the modes beyond the generators)

- **Recordings (L8+ and the top of `melodic` L8).**
  - **Own audio** (My Song): transcribe and play back. It is practice and badges only, and stays never-evidence (P12).
  - **Public-domain sound recordings:** under the US Music Modernization Act, recordings first published before 1926 are public domain in the US in 2026 [verify against the `us-copyright-law` memory before any download; the underlying composition is a separate right, and US compositions published before 1931 are public domain in 2026].
    - That covers early jazz such as some 1923–25 King Oliver and Armstrong sides [unverified per item].
    - The coach takes its loop, speed (50 / 75 / 100 %) and play-back-then-write flow from `transcribe.ts`.
  - Embedding copyrighted YouTube recordings is allowed for listening only (my-songs-legal). Any phrase taken from them stays on the device.
- **Sing first** (optional stage a′). Before playing, sing the call into the mic.
  - The sung take counts as Ear Melody evidence (fresh, sung).
  - It never gates the piano step: the mic may be off, and voice is a separate skill.
- **Inner hearing** (`melodic` L6+, `harmonic` L7+). The band plays the line or changes, drops out for 1–2 bars while the click goes on, and the learner plays the dropped bars.
  - It is graded like stage b.
  - It is the piano partner of Ear `audiation` L4, and it shares that concept id.

### 4.8 Piano ↔ Ear: what evidence moves, and what the round confirms

This follows the owner correction:
- hearing is one skill whichever course trains it;
- Ear stays standalone, with shared concept ids;
- evidence gives "Level N ready", and a short round confirms it;
- performance on the instrument stays per instrument.

**Piano → Ear** (every *fresh, measuring* take: a newly generated call, within the stage's hearings, no Show me before it):

| Piano evidence | Ear concept (shared id) | Ear area | Weight |
|---|---|---|---|
| `melodic` L0–L5 clean / partial | `sequences/melody`, `degrees/*` (by the stage's degree set), `dictation/melody` | Melody | full trial (score = the grader's partial credit) |
| `melodic` L6–L8 jazz devices | `jazz-phrase` concepts (approach, enclosure, bebop passing, altered) | Melody | full |
| `melodic` two-part upper / lower / lowest | `dictation/two-part`, `three-voice` | Melody | full |
| rhythm of any `melodic` answer | `rhythm-echo` tiers up to the call's rhythm content | Rhythm | 0.5 (the line also asks for pitch) |
| `harmonic` bass line | `dictation/bass` | Harmony | full |
| `harmonic` chords / progressions | `cadences/progression`, harmonic-dictation tier by vocabulary (triads → 7ths → ii–V → secondaries → subs → forms) | Harmony | full |
| `harmonic` modulation | `modulation` | Harmony | full |
| inner-hearing bars | `audiation` | Melody | full |
| `transpose` | `transpose/pitch` | Theory | full |

**Never sent to Ear:**
- `ear-known` takes, repertoire melodies and My Song;
- Harmony credit from a melodic take (Q2 of the overlap decision);
- anything from technique.

**Ear → Piano:**

| Ear evidence | Piano effect |
|---|---|
| Melody area at Ear level N (passed), or sung echo / sing-back fresh trials | `melodic` stage **N·a ready**: the learner starts there, and the piano by-ear round offers itself |
| Harmony harmonic dictation / grid dictation at tier N (bass, progression vocabulary) | `harmonic` stage **N·a ready** |
| `transpose` concept, or Theory at N | none for `transpose` (playing in a new key is production); start position only |
| Rhythm echo | none (Time is performance) |

**What each promotion round confirms:**
- **The Ear round** (existing `EarRound`, 2 minutes, 10–30 quick items).
  - It is seeded from piano evidence. Today the seed parameter exists but is unwired: `seededCap` is instrument level + 1.
  - It is offered once the readiness rule holds, counting the piano trials above.
  - It confirms **recognition in Ear's own format** (choice, written, sung), so an Ear level always means Ear-format competence.
- **The piano by-ear round** (one fresh item per gated by-ear sub-area at the level, one take each, judged by the frozen clean rule).
  - It is offered when the matching Ear level marks it ready.
  - It confirms that the learner can **produce what they hear on the piano**. That production is the instrument part, so it stays per instrument.

**Code needed** (names only):
- `secondTag` writes full-weight Ear trials for fresh measuring by-ear takes, through the `axisWriters` path. Drill takes do not reach that path today.
- `subEvidence` honours the channel.
- `roundOffer` gets the seed.
- A new `byEarReady(level, subArea)` reads Ear levels.

---

## 5. Summary of changes to today's steps

| Today | Proposal |
|---|---|
| `k-ear-1..4` | `melodic` L0–L2 rows (salted; plus L1–L3 rows for minor, 3/4, anacrusis, wider range) |
| `k-ear-3` intervals | stays as `melodic` L1 warm-up content (dyads), not a stage of its own |
| `k-ear-5/6` (L2) | `harmonic` L3–L4 |
| `k-ear-7` harmonise (L3) | `harmonic` L7 |
| `k-ear-8` (L4) | `transpose` L4, any key |
| `k-ear-9` two parts (L5) | `melodic` L6 (upper) / L7 (lower) |
| `k-ear-10/11` (L6) | `harmonic` L5 (shells) / L6 (rootless) |
| `k-ear-12..16` | `harmonic` L7–L8 (unchanged content, new tempo targets) |
| `k-phrase-1..8` | `melodic` L4–L8 jazz option rows (`k-phrase-5/6` → L7–L8 as 2-bar ii–V lines; `-7` L7; `-8` L8) |
| fixed seed per key / option | salted per session × take |
| ♩72–88 everywhere | per-level start → target (§4.4) |
| replays unlimited (phrase) / none (k-ear) | allowance per stage; extra hearings → practice take |

**Estimate** (agent-hours, honest per definition-of-done):
- 1 generator refactor (`melodic` parameter table);
- `harmonic` vocabulary table;
- `transpose` wrapper;
- salting and the hearings count;
- stage rows;
- by-key / by-topic serving;
- evidence wiring.

That is about 10–14 agent-hours, plus a sweep test that **every by-ear stage yields ≥ 50 distinct calls per key and no repeat within a session**.

---

## 6. Open owner questions (each with my default)

1. **Three by-ear sub-areas (`melodic`, `harmonic`, `transpose`), or two (fold `harmonic` into `melodic`)?**
   - Default: **three**. Hearing harmony and hearing a line are different skills in every source, and folding them lets a learner pass By ear on melody alone.
2. **Gate levels.** Default: **`melodic` L0, `harmonic` L3, `transpose` L4**, with credit-only practice before each gate.
   - This moves `transpose` up from your approved L2. No board asks for transposition, and at L2 the melodies are only 5–6 notes.
3. **Jazz harmonic content above the boards** (ii–V shells at L5, rootless at L6).
   - Default: **keep it, labelled "App (jazz ear)"**. In classical focus the same level uses classical content of equal difficulty (cadential 6/4, secondary dominants).
4. **Hearings.** Default: extra hearings stay available, but **a take over the stage's allowance counts as practice, not measuring**.
5. **The mimic engine (growing call)** as the default practice mode in by-topic and in games.
   - Default: **yes, and the span is shown but never a pass rule** (pass-rule-freeze).
6. **Transcription from recordings.** Default: **practice and badges only (L8+)**, from own audio and public-domain recordings first published before 1926. It is never a gate.
7. **Ear → Piano direction.** Default: **Ear evidence marks the piano by-ear stage "ready" and sets the start; the piano by-ear round is still played** (a performance confirmation). Piano → Ear gives full readiness trials, and the 2-minute Ear round confirms.
8. **"Sing first"** as an optional stage before playing. Default: **optional, never required**. It counts toward Ear Melody when sung fresh.
