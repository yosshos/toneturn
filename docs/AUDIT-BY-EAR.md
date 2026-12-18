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
   - `harmonic` יהיה שער מדרגה 3. `transpose` הוא תת־תחום חובה מדרגה 1, ורק בין סולמות מאותו מודוס שנמצאים בסט הסולמות של הדרגה (החלטת הבעלים, 2026-12-12). תמלול מהקלטות יהיה תרגול ותגים, לא שער.
   - בכל דרגה שלושה שלבים: קודם תשובה בזמן חופשי, אחר כך תשובה בזמן במעגל שאלה ותשובה, ובסוף בטמפו היעד עם פחות השמעות.
   - "מנוע חיקוי" יאריך את המשפט צעד אחרי צעד בזמן תרגול. המדידה נשארת על פריטים באורך קבוע, וכלל המעבר לא משתנה.
   - כל פריט ייווצר טרי בכל פעם, בלי זרע קבוע.
5. **החיבור לקורס Ear (לפי ההחלטה המעודכנת: הכרה הדדית רצויה).**
   - נגינה בשמיעה טרייה בפסנתר נספרת כראיה מלאה במושגים המקבילים בקורס Ear. משם נפתח "Level N ready" וסבב קידום קצר.
   - בכיוון ההפוך, הכתבה הרמונית ושירה חוזרת בקורס Ear מסמנות "מוכן" בפסנתר. הסבב בפסנתר עדיין מנוגן, כי הביצוע נשאר של הכלי.
6. בסוף המסמך יש 8 שאלות לבעלים, ולכל אחת ברירת מחדל. ההחלטות שלו מ־2026-12-12 רשומות ב־§6.1: מנוע החיקוי רץ גם בסשן לפי סולם (§7b), השמעות עם הודעה ברורה, ותרגום לסולם אחר מוקדם.
7. **שירה ואז נגינה** קיבלה תכנון מלא ב־§7.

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
| `transpose` (kept) | **L1** (owner 2026-12-12) | hear it in one key, play it in another: melody, then progressions. Source and target are both in the level's key set K_T(L), in the same mode. | No board asks for it (CALIBRATION §3.20). The app goes beyond the boards on purpose, and the jazz tradition (Terry, Open Studio's transposition unit) wants it. L1 is the first level with two keys of one mode (§6.1). This supersedes the earlier L4 default and CALIBRATION §8.5 `transpose@5`. |

**Transcription is not a fourth sub-area.**
- It is the top mode of `melodic`, used from L6 for long material and at L8+ for recordings.
- The legal pool is thin, and My Song is never evidence (P12). A promotion gate would then depend on whether the learner happens to own recordings.

**Cost per level.** Each gated sub-area needs ≥ 2 steps at every level from its gate (the PIANO-SUBAREAS rule):
- `melodic`: 9 levels × 3 stages = 27 steps;
- `harmonic`: 6 × 3 = 18;
- `transpose`: 8 × 3 = 24 (L1–L8, §4.4).

That is 69 steps against 24 today, but most of them are parameter rows of the same three generators (§4.5), not new kinds.

### 4.2 Stages inside every level (the same for all three sub-areas)

Each level has three stages. This follows the owner's "rubato then tempo" and "timing cue always" rules:

| Stage | Answer | Hearings allowed for a measuring take | Tempo |
|---|---|---|---|
| **a. Free** | after the call, in your own time (the click stops; graded on your own pulse) | the level's maximum | the level's start tempo |
| **b. In time** | call and response: count-in, call, answer in the next bars on the click, no stop | the level's maximum | start tempo |
| **c. At tempo** | as b, at the level's target tempo | max(1, H − 1) | target tempo |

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
- **Keys** = keys in rotation. 12 means all keys; the by-key session supplies its own key. `melodic`, `harmonic` and `sing` are **key-free** (§4.9): this column is only the by-topic rotation, and a take in any key counts.
- **Stage c hearings** = max(1, H − 1) in every ladder of this doc (§4.2).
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

#### `transpose` (required from L1, owner 2026-12-12; see §6.1)

**Rules for every row:**
- **Keys:** the source and the target are both in **K_T(L)** (SPEC-PRACTICE-BY-SUBAREA v2 §4.2), share a mode, and are different keys.
- **Material:** shorter and simpler than play-back at the same level. It is the play-back material of the level below, at about ⅔ of the length.
- **Stages:**
  - **a. Free.** Hear the call in A. Then the target key B is named, and B's cadence plays. Answer in your own time.
  - **b. In time.** B is named at the count-in, and only B's tonic sounds. Answer on the click, in the next bars.
  - **c. At tempo.** B is named only. Target tempo, max(1, H − 1) hearings.
- **Measurement** (§4.5): graded against the call moved to B, with the comparer of the material (melody or progression). A take outside the key rule is practice.

| L | K_T(L) (source and target) | Melody material | Progression material | Len | H | Tempo |
|---|---|---|---|---|---|---|
| 0 | C major, D minor: no two keys of one mode | – (practice only, in any keys) | – | – | – | – |
| **1** | C, G, F · D, A minor | 3 notes, degrees 1–3 by step (melodic L0) | the bass of I–V–I, roots | 3 notes / 3 chords | 3 | 60 → 72 |
| **2** | + D, A · + E, G minor | 3–4 notes, major pentascale (melodic L1) | the bass of I–IV–V–I, roots | 4 notes / 4 chords | 3 | 60 → 76 |
| **3** | + B♭, E♭ · + B, C minor | 4–5 notes, + minor pentascale, triad skips (melodic L2) | I–IV–V–I as triads with the bass (any voicing) | 5 notes / 4 chords | 2 | 66 → 80 |
| **4** | + B, F♯, A♭ · + F♯, F minor | 5–6 notes, 2 bars, full octave (melodic L3; today's `k-ear-8`, keys limited to K_T(4)) | + ii and vi; V7 | 6 notes / 4 chords | 2 | 72 → 84 |
| **5** | all 12 · all 12 | 6–7 notes, harmonic minor, anacrusis; jazz: a 1-bar chord-tone line (melodic L4) | the bass with inversions; I–vi–ii–V | 2 bars | 2 | 72 → 88 |
| **6** | all 12 | 2 bars with approach notes (melodic L5) | ii–V–I as shells (harmonic L5) | 2 bars | 2 | 76 → 96 |
| **7** | all 12 | a 2-bar bebop line (melodic L6); **2 targets in a row** (A → B, then → C) | ii–V–I rootless A / B; 4 bars with V/V | 2–4 bars | 2 | 80 → 108 |
| **8** | all 12 | 4 bars (melodic L7); the target named at the count-in, at tempo | 8 bars with secondaries, or the roots and shells of a 12-bar blues | 4–8 bars, in 2-bar chunks | 1 per chunk | 88 → 120 |
| 8+ | all 12 | a line through all 12 keys by the cycle, without stopping | a chorus of changes in a new key | 8–32 bars | 1 | 100 → 160 |

**Notes on the table:**
- **Forms new at L6–L8.** v2 §4.2 gates them on ABRSM's four keys of that grade. Here that applies only to the stage's mode (major or minor). Transposition has no scale forms.
- **Tempos** sit below `melodic` at every level. They are **guesses**, to calibrate on the two accounts.
- **Cost:** 8 levels × 3 stages = 24 steps (§4.1).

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
- **Hearings:** a new per-take count, `hearings`, stored on the take. It decides measuring vs practice (§4.2): ≤ H in stages a–b, ≤ max(1, H − 1) in stage c. In a sing-first pair a "Hear again" between the halves counts too.
- **Clean:** the current clean definition of each grader, with no new threshold (pass-rule-freeze).
- **Pass:** the frozen rule, applied per step. Freshness is a precondition: a measuring take must be on a **newly generated call**.
  - The generator salt becomes `session × take`, no longer `key × option`. The key stays part of the item id, so key mastery keeps working.
  - The "item" becomes the *stage in a key*, not the seeded call.
  - **Fresh means a content hash not served recently, not merely a new seed.** Each cell (stage × key) must yield **≥ 50 distinct content hashes**, checked by the §5 sweep on hashes, not seeds.
  - **Small pools (L0–L1, and any cell under 50).** The cell's minimum is its full pool. The same hash may not come back within the last **5 takes** of that cell (**guess**, harness-checked). **L0–L1 accept repeats:** remembering a 1–3-note call gives nothing the test does not already ask (as SPEC-PRACTICE-BY-SUBAREA v2 §3.5).
  - `ear-known` then means "a hash repeated inside the window", "hearings over the stage's allowance" or "after Show me".
- **Generators** (no Claude-composed music; everything comes from rules, as today):
  - `melodic`: one rule-based line generator parameterised by the axes (degree set, leap limit, rhythm cells, meter, mode, chromatic devices, length, parts). It folds `echo-melody`, `two-part` and the `phraseEar.ts` devices into one parameter table.
  - `harmonic`: `progEar.ts` plus `EAR_PROGS` behind one vocabulary table per level.
  - `transpose`: a wrapper over both.
  - The public-domain songbook supplies melodies for `melodic` L1–L4 as an alternative pool, as fresh first contact only.

### 4.6 How it runs: by key, by topic, workout, games

- **By key** (spiral-one-engine: rotate exercises, key fixed).
  - Block R serves the learner's **current stage** of `melodic`, and of `harmonic` from L3, *in the session key*. This replaces today's fixed `k-phrase-1`.
    - For these key-free sub-areas the session key is a **content key** only (§4.9).
  - `transpose` is **not** served by Block R. In the key session it is **only** the fresh slot's transposition kind (SPEC-PRACTICE-BY-SUBAREA v2 §3.5, rotation reading → play back → transposition), so one owner serves it and nothing counts twice.
    - That slot follows this audit's rule. Today's key K is the **target** when K ∈ K_T(L).
    - The **source** is the most recently practised key in K_T(L) of K's mode, other than K. If there is none, it is the nearest key of that mode in K_T(L) on the circle of 5ths (ties: the flat side).
    - When K ∉ K_T(L), the item is practice only.
  - "Hear and continue" stays as the L1–L3 inner-hearing warm-up.
- **By topic** (topic fixed, keys rotate).
  - The topic is a by-ear stage, and keys rotate around the cycle of 4ths.
  - The mimic engine runs here as the default practice mode. It also runs in by key (owner Q5, §7b).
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
- **Sing first.** Replaced by the full design in §7 (owner Q8, 2026-12-12).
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

### 4.9 Key sets for By ear (key-based vs key-free)

| Sub-area | Kind | Key set for promotion | Content keys (by topic, workout) | Cross-key condition of the frozen rule |
|---|---|---|---|---|
| `melodic` | **key-free** (as v2 §4.2: play back) | none | §4.4 Keys column; by key: the session key | the 2 measuring takes are in **2 different keys** (any of 12) |
| `harmonic` | key-free | none | K_H(L) of v2 §4.2 as the rotation default; by key: the session key | 2 different keys |
| `sing` (§7) | key-free | none | as `melodic` (as `harmonic` for the bass and guide-tone variants) | 2 different keys |
| `transpose` | **key-based** | **K_T(L)**: target and source both in it, same mode (§6.1) | K_T(L) | v2 key coverage: one pass per target key of K_T(L); the round samples 2–3 of them |

---

## 5. Summary of changes to today's steps

| Today | Proposal |
|---|---|
| `k-ear-1..4` | `melodic` L0–L2 rows (salted; plus L1–L3 rows for minor, 3/4, anacrusis, wider range) |
| `k-ear-3` intervals | stays as `melodic` L1 warm-up content (dyads), not a stage of its own |
| `k-ear-5/6` (L2) | `harmonic` L3–L4 |
| `k-ear-7` harmonise (L3) | `harmonic` L7 |
| `k-ear-8` (L4) | `transpose` L4, keys in K_T(4) (L1–L3 and L5–L8 rows are new) |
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
2. **Gate levels.** Default: **`melodic` L0, `harmonic` L3, `transpose` L4**, with credit-only practice before each gate. *Owner 2026-12-12: `transpose` from L1, inside the level's key set (§6.1).*
   - This moves `transpose` up from your approved L2. No board asks for transposition, and at L2 the melodies are only 5–6 notes.
3. **Jazz harmonic content above the boards** (ii–V shells at L5, rootless at L6).
   - Default: **keep it, labelled "App (jazz ear)"**. In classical focus the same level uses classical content of equal difficulty (cadential 6/4, secondary dominants).
4. **Hearings.** Default: extra hearings stay available, but **a take over the stage's allowance counts as practice, not measuring**.
5. **The mimic engine (growing call)** as the default practice mode in by-topic and in games. *Owner 2026-12-12: also in by key (§7b).*
   - Default: **yes, and the span is shown but never a pass rule** (pass-rule-freeze).
6. **Transcription from recordings.** Default: **practice and badges only (L8+)**, from own audio and public-domain recordings first published before 1926. It is never a gate.
7. **Ear → Piano direction.** Default: **Ear evidence marks the piano by-ear stage "ready" and sets the start; the piano by-ear round is still played** (a performance confirmation). Piano → Ear gives full readiness trials, and the 2-minute Ear round confirms.
8. **"Sing first"** as an optional stage before playing. Default: **optional, never required**. It counts toward Ear Melody when sung fresh. *Owner 2026-12-12: develop it fully (§7).*

### 6.1 Owner decisions, 2026-12-12

- **Accepted as defaulted:** Q1, Q3, Q6 and Q7.
- **Q2 (gate levels): changed for `transpose`** (owner, later on 2026-12-12). `transpose` is a **required** sub-area from the first level whose key set holds two keys of the same mode. See "Transposition starts early" below.
- **Q4 (hearings): accepted, with one condition.** The learner must see the allowance clearly, before and after pressing "Hear again". The lines are given below.
- **Q5 (mimic engine): changed.** The mimic engine also runs in **by key**, inside that key's session, not only in by topic and games. See §7b.

**Q4, the two hearing lines.**
- Both lines sit in the caption under the small "Hear again" icon, never inside a button (text-fits-buttons).
- **Before pressing** (while a measuring take is still possible):

  | Case | en | he |
  |---|---|---|
  | n ≥ 2 left | "n hearings left for a scored take" | "נשארו n השמעות לטייק נמדד" |
  | 1 left | "1 hearing left for a scored take" | "נשארה השמעה אחת לטייק נמדד" |
  | 0 left | "Another hearing makes this a practice take" | "השמעה נוספת תהפוך את הטייק לתרגול" |

- **After the allowance is used:** one calm line, shown once on the take screen. It does not repeat on later hearings of the same take.
  - en: "This take counts as practice. That's fine."
  - he: "הטייק הזה נספר כתרגול. זה בסדר."
- The count follows the stage's allowance (§4.2; stage c = max(1, H − 1)), and it includes a "Hear again" between the sung and the played half (§7.5).
- Display gate as §7.6: Hebrew and English screenshots at 390 px and 320 px.

**Transposition starts early (owner, 2026-12-12). It overrides the L4 default of §4.1 / Q2, CALIBRATION-PIANO-GRADES §8.5 (`transpose@5`) and the "first level L2, source key any" rows of SPEC-PRACTICE-BY-SUBAREA v2 (§3.5, §4.2).**
- The app deliberately goes beyond the boards on ear training, which require no transposition at any grade.
- **Gate:** the first level whose transposition key set K_T(L) holds **two keys of the same mode**.
  - The key sets are from SPEC-PRACTICE-BY-SUBAREA v2 §4.2: K_T(L) = the ABRSM scale keys, as a union up to the grade.
  - L0 is C major + D minor. Major → minor is not transposition, so L0 has none. **L1** (majors C, G, F; minors D, A) is the first level.
- **Key rule:** at each level, the source and the target are **both in K_T(L)**, they share a mode, and they are different keys. For example, at L1 C → G with a 3-note melody, or the I–V–I bass from C to F.
  - Practice in any key stays open (v2 §4.1). A take outside the rule is practice credit only.
- **Material:** shorter and simpler than `melodic` / `harmonic` play-back at the same level. As a rule it is the play-back material of the level below, cut to about ⅔ of its length. Transposing is harder than playing back.
- The `transpose` ladder of §4.4 is rewritten to match, with stages. Sing-first transposition (§7.2) follows the same key rule.
- **Q8 (sing first): changed.** "Sing first, then play" matters a great deal in jazz ear training. It must be **developed properly**, not left as a thin optional stage. See §7, which replaces the "Sing first" bullet of §4.7.

---

## 7. Sing first, then play: full design

> **Superseded for keys, guitar and bass** by SPEC-SING-YOUR-LINE (owner 2026-12-18, O1): the hear → sing → play pair leaves the instrument courses; hear → play (§4) stays. The Ear course parts stay: see that spec §8. The body below is kept as history.

### תקציר (עברית פשוטה)

1. **למה.** בהוראת הג׳אז שרים קודם ומנגנים אחר כך. כך האוזן מובילה ולא האצבעות, וכך נבנית שמיעה פנימית. ב־Open Studio ממליצים לשיר עם הסולו יום או יומיים לפני שמנגנים אותו. Bruce Arnold מבקש לשיר את הצליל מהר, בתוך הסולם. הקורסים של Berklee וקודאי בונים שמיעה פנימית דרך שירה.
2. **הזרימה.** המשפט מושמע, שרים אותו בחזרה למיקרופון, ואז מנגנים אותו. הכל רץ על הקליק, בלי לחיצות בין הטייקים.
3. **הגרסאות:** לשיר את קו הבס, לשיר קו של צלילים מנחים מעל המהלך, לשיר ואז לנגן בסולם אחר, לשיר צלילי אקורד מלמטה למעלה, ו"לשמוע בפנים": שקט במקום שירה, ואז נגינה.
4. **סולם לכל דרגה, 0–8 ומעבר לה.** בכל דרגה יש שלושה שלבי תרגיל ששרים בהם, ושלב "לשמוע בפנים" בלי מיקרופון. האורך, המנעד, הטמפו ומספר ההשמעות עולים יחד עם סולם ה־By ear.
5. **המדידה בלי כללים חדשים.** הצליל המושר נמדד לפי הכלל הקיים של קורס Ear: ±65 סנט, כל אוקטבה, עם הכיוון של הטייק עצמו, וחצי מהצלילים לפחות בזמן. הנגינה נמדדת כמו היום. כלל המעבר הקפוא לא משתנה.
6. **איפה זה חי.** בסשן לפי סולם, בתרגול לפי נושא, באימון היומי ובקורס Ear.
7. **בלי מיקרופון או בלי שירה, שום דבר לא נחסם.** השירה היא **תת־תחום נפרד, "Sing & play", שנותן קרדיט ולא חוסם**. הוא לא נכנס לשער של דרגה. מי שבלי מיקרופון מקבל במקומו שלב "לשמוע בפנים", וכל ההתקדמות שלו בנגינה נשמרת.
8. **קרדיט בין קורסים (מודל A).** רק טייק מושר שנמדד, טרי, ובלי זליגה מהרמקול, נספר ל־Ear Melody. Voice יקבל קרדיט רק אחרי שיהיה גלאי שמזהה שירה (לא שריקה ולא כלי), וזה עוד לא קיים בקוד. חיקוי שמתארך כותב רק את הטווח.
9. **המשוב** אומר מה קרה בפועל. למשל: "שרת נכון, האצבעות פספסו את הצליל החמישי", או "ניגנת נכון אבל לא שרת".
10. בסוף יש 9 שאלות פתוחות, לכל אחת ברירת מחדל. §7b מסביר איך מנוע החיקוי רץ בתוך הסשן לפי סולם.

Terms: **sung take** = the sung half of a pair. **Played take** = the played half. **Pair** = one call, sung then played. **Inside** = the audiation stage (silence instead of singing).

### 7.1 Pedagogy (verified only)

Status labels:
- **V** = I read it on the page myself.
- **VS** = the course or FAQ page's own wording, seen through a search-result excerpt. I did not open the page.
- **U** = unverified.

| Source | What it says about singing before playing | Status |
|---|---|---|
| **Open Studio, Piano Masters Club** (session with John Proulx) | Learning a solo from a recording: "Sing along for the first 1-2 days and then take it to your instrument." | **V** (openstudiojazz.com/os-sessions/piano-masters-club/piano-masters-club-2) |
| **You'll Hear It, "7 Practice Hacks for Better Ears"** (Peter Martin & Adam Maness) | Hack 1 "Listen to learn", hack 2 "Sing!", hack 3 sing your part from a hymnal, then learn a solo, tunes in different keys, transcribe. | **V** (youllhearit.com/episodes/7-practice-hacks-for-better-ears; the description only, the audio not heard) |
| Adam Maness, a call that grows (mimic) | Not found in text. | U (as in §2) |
| **Bruce Arnold, Contextual Ear Training** (Muse Eek FAQ) | Sing the note as fast as you can. If it is wrong, repeat the listening until you can sing it. Guessing fast keeps you from leaning on the resolution. For "One Note", pre-hear the note in your head, then sing it. | **VS** (muse-eek.com FAQ). The §2 row (speed is the lever) is V. |
| Bruce Arnold, *Backstage* interview | Singers with intonation trouble sing the distance between notes instead of hearing each note in the key centre. | VS (the page refused automated reading: HTTP 403) |
| **Berklee Online, Ear Training 1** (OEART-119, Chase / Radley) | The goal is to "audiate, using inner hearing" pitches in major keys. Lesson 1: "Solfège, Inner Hearing, and the Major Scale". | **VS** (online.berklee.edu/courses/ear-training-1) |
| Berklee, other courses | ET core outcome: sight-sing with movable-do. Performance Ear Training: solfège and call and response. Harmonic ET reaches guide tones (§2, V). | VS |
| **Wyatt / Schroeder / Elliott, *Ear Training for the Contemporary Musician*** (Musicians Institute, Hal Leonard 2005) | The sequence opens with pitch matching and singing scales (§2, publisher listing). Whether each later chapter asks the learner to sing first is not known. | partly V (§2); chapter detail U |
| **Hal Crook, *How to Improvise*** | No source found for a sing-first or call-and-response chapter. | **U**. Nothing in §7 relies on it. |
| **Kodály / movable-do** | Inner hearing is built through singing, and singing comes before the instrument. The Colourstrings study has children sing the whole song, or note by note, before playing it. These are secondary pages, and Kodály left no worked method of his own. | VS (researchcatalogue.net, msutexas.edu, OUP blog); Kodály's own wording U |
| **Clark Terry, "imitate, assimilate, innovate"**: sing it off the record, then play it in 12 keys | as §2 | jazzadvice.com report V, primary quote U |
| Barry Harris / David Baker prescribing sing-first | – | U (as §2). Never cited in the app. |

**What the verified sources share, and what the design takes from it:**
1. **The ear leads, not the fingers.** Singing first asks for the line before any key is touched (Open Studio; Arnold's "sing it before you name it"). The design puts the sung take **before** the played take. Nothing about the played take, and no answer, is shown between them (§7.6).
2. **Hearing in the key, not counting intervals** (Arnold). Every call opens with the cadence that already sits in front of every by-ear call (§2, axis 2). The sung take is graded by **note name in the key** (Ear rule), never by interval size.
3. **Inner hearing is the target** (Berklee "audiate", Kodály). Singing is the bridge to it, so every level ends with an **Inside** stage: silence instead of singing, then play.
4. **The transcription tradition**: sing the solo for days, then play it, then in other keys (Open Studio PMC, Terry). At L8+ the design runs "sing the chorus, then play it" on recordings, as practice and badges only (P12, §4.7).
5. No verified source gives numbers (how many notes sung, which tolerance). So all lengths and tempos below are **app parameters**: they ride the by-ear ladder (§4.4), and the new ones carry a **guess** flag.

### 7.2 The flow

**The pair, piano By ear (MIDI keyboard, mic on).** Every step is on the click and hands-free (hands-free-practice, timing-cue-always). No button is pressed between the parts.

1. **Brief** (brief-before-task): "Sing it back, then play it." It appears only when the task kind changes.
2. **Cadence and call.** The call ends with a rest of **max(1 beat, 1.2 s)** (`CALL_TAIL_REST`, **guess**), so the call's last note has died before the sung window opens. On the owner's Bluetooth path to the ES920 (about 170 ms) the 1.2 s floor applies at every tempo above ♩50.
3. **Sing.**
   - The singing comes in the next bars, on the click: the window is as long as the call, plus 1 beat.
   - There is always a count-in and a click, even in stage a. Owner 2026-12-03: no rubato stage in singing.
   - The capture uses `pitchCapture.sing` with click blanking (SPEC-SUNG-TIME §4.4).
     - `blankLatMs` and `ignoreFirstMs` take the **calibrated output latency of the current output device**, keyed by its output tag (`audio/outputDevice.ts defaultOutputTag`), not the 70 ms default.
     - If the output tag changed since calibration, or no value is stored, blanking falls back to the **longer** of the stored value and 250 ms (**guess**) until the next calibration.
   - **Bleed guard** (the correct answer equals the call, so speaker bleed must never pass a silent learner):
     - **(i) Bleed self-test at mic set-up**, once per output tag. The app plays a short call and captures with nobody singing. If the tracker reads back ≥ 2 of the call's pitches, the route is marked **"bleeds"**. On a bleeding route every sung take is **practice only** (no `sing` credit, no Ear or Voice credit), and the brief suggests headphones. The test is re-run when the output tag changes.
     - **(ii) Keys up, pedal up.** At the window's opening the MIDI state must show no held note (every note-on has its note-off) and CC64 < 64. Otherwise the sung take is void: "Lift the keys and the pedal before singing". Any note-on, CC64 ≥ 64, or a tap on the on-screen keys inside the window also voids it: "Keys were played: sing alone first". The pair goes on as a plain play-back take.
     - **(iii) Onsets must rise from silence.** A sung note counts only if its frames rise from below the silence floor (the tracker's existing `rms` gate). Frames at the window's start whose energy only decays, and whose pitch matches a call note, are dropped before grading. This is capture hygiene, not a pass threshold. Its constants are **guesses**, to calibrate with a synthetic bleed test and the owner's ES920 route.
4. **No bridge verdict.** Between the halves the screen shows only the phase mark "Play", and the count-in goes straight on.
   - **Decision:** "Sung n/m" is shown **after the played half**, inside the verdict line, never before.
   - **Why:** even a bare count tells the learner whether to reconsider before playing, which makes the played half easier. Moving the count costs nothing (the verdict line is shown anyway) and keeps the played half honest.
5. **Play.**
   - Stage a: free time (graded on your own pulse).
   - Stages b and c: on the click, in the next bars.
   - The played take is graded **exactly as the by-ear stage grades it today** (§4.5).
6. **Verdict line** (one line, diagnostic-feedback). Then the next call follows.

**Variants.** The same pair, with a different call and a different thing to sing. Every call comes from a generator (§4.5), and none is Claude-composed.

| Variant | Call | Sung | Played | Sung grader (existing) | From |
|---|---|---|---|---|---|
| **Line** (default) | the `melodic` stage call | the line | the line | `gradeSungWindows` / `gradeSungSequence`, Ear rule | L0 |
| **Bass line** | the `harmonic` stage progression | the roots, then the bass with inversions, then the walking bass | left hand alone, then with chords | the same (the bass as a line) | L2 (practice), L3 (credit) |
| **Chord tones bottom-up** | a block chord after the cadence | 1-3-5 (triads), 1-3-5-7 (7ths) from the bass up | the chord, any voicing | SPEC-EAR-SUNG-CHORD (merge 1 built: the reference rule and the count-in bar) | L2 triads, L4 7ths |
| **Guide tones over changes** | the progression, comped | 3rds and 7ths, one a chord, then two a chord (3 → 7 voice leading) | the guide tones, then shells | sung line graded **against the guide-tone line**, over the comping | L5 |
| **Sing, then transpose** | the call in key A, with material from the `transpose` ladder (§4.4) | the call in key A | in key B, named at the count-in. A and B are both in K_T(L), same mode, different keys. | sung against A; played against the call moved to B (§4.5 `transpose`) | L1 (the `transpose` gate) |
| **Inside (audiation)** | the call | **nothing**: a silent window of the same length, with "Hear it inside" on screen | the line | none (the played take only) | every level, and the no-mic face |

**The Ear course.** Same pair, and the "play" part takes the Ear course's own answer surface:
- MIDI if connected;
- otherwise the on-screen keys, the neck or the staff (`answerSurface`).
- In stage a the play part is untimed placement. In stages b and c it is timed on the on-screen keys.
- After the Transcription coach's pattern (`transcribe.ts`: play back, then write degrees), a third part, "write the degrees", is optional at L4+.
- **No mic, or a void or bleeding sung half:** the item is a **plain placement trial**, scored on the placement alone. A missing sung half is never scored 0 and never averaged in.

### 7.3 Where it lives, and the no-mic decision

**Decision (recommended): a separate optional sub-area, `sing` ("Sing & play"), credit-only at every level. It is never part of a gate.**

Required only when the mic is on was weighed against this and rejected, because:
1. **It would punish turning the mic on.** A learner who turns the mic on gets a harder promotion than one who leaves it off. That rewards turning the mic off: the opposite of what the owner wants.
2. **One level would mean two things.** By ear Level 5 would mean "sang and played" for some learners and "played" for others. Level semantics must be one thing (unified-engines, progress-model).
3. **It blocks the wrong skill.** A good ear in a weak voice (a hoarse adult, a changing voice at 13+, a learner who can't pitch-match yet) would be held at a piano level for a voice skill. That breaks "never block promotion" and challenge-rises-without-rank.
4. **The mic is noisy at home** (speaker bleed, a room, Bluetooth latency). A gate would inherit every capture failure.

**Why a sub-area and not only an optional stage** (the owner's "develop it properly"):
- It gets its own **ladder** (§7.4), its own rank and progress line, badges, a teacher column, its own place in the by-key and by-topic rotation, and a default-on toggle when the mic is on.
- The thin "optional stage a′" had none of these.

**What credit-only means here:**
- The `sing` rank is computed through the one engine (`creditOf` → `axisRankStageA` → `promote()`), with the frozen pass rule.
- It shows under By ear as "Sing & play · Level N".
- It is **excluded** from the By ear area level and from "course = most areas". It works like `harmonic` below L3 (§4.1).
- There is no promotion round of its own. The By ear round stays as §4.8.

**The played half always counts.** Every played take of a pair is a full `melodic` / `harmonic` / `transpose` take under §4.5. Singing first never costs a learner By ear progress. The one exception is a re-hear over the stage's allowance (§7.5, freshness and hearings), which makes any take practice, with or without singing.

**The toggle.** One setting, **Sing first: Auto / On / Off**, on the device (device-settings).
- **Auto** (default): on when mic permission is granted and the last sung take detected a voice.
- Off when there is no mic.
- After 3 sung takes in a row with **no voice detected** (`unclear`), the app offers "Switch to Hear it inside?" once a session (**guess** count). It never switches by itself.

**Module × sub-area table** (checklist 8):

| Module | `sing` | Notes |
|---|---|---|
| Key session (Block R) | **yes**, in the session key | §7b. Every other key session, when Sing first is on (time). |
| By topic | **yes** | The topic can be a `sing` stage. Keys rotate by 4ths. The mimic engine runs in pairs (§7b.4). |
| Daily workout (`dose.ear`) | **yes** | At most 1 pair-block a workout, when Sing first is on. Otherwise the plain by-ear dose. |
| Ear course | **yes** | A `sing-play` item kind in Ear Melody, Ear's own readiness rule (§7.5). |
| Level test | no | Placement must mean the same with or without a mic (level-test rules). |
| By-ear promotion round | no | As §4.8. |
| Licks | practice toggle only | "Sing the lick, then play it in 12 keys" (Terry). No `sing` credit: licks are learned material, not fresh. |
| Piece coach / repertoire "melody by ear" | practice toggle only | Learned material, no credit (§4.6). |
| My song | practice toggle only | Never evidence (P12). |
| Encore | n/a | No by-ear call. |
| Games | Echo Chain already takes sung input | Span stats only, never the Path (zoom-out). |

**Courses** (checklist 7):
- **Keys** and **Ear**: in scope.
- **Guitar** and **bass**: the same engine applies unchanged (`g-phrase` / `b-phrase`, played on the neck). Build it after keys; listed as a follow-up so it does not become a second layer.
- **Voice**: n/a as a host, because everything there is sung. It **receives** credit (§7.5).
- **Drums**: n/a, because there is no pitch.

**Inputs** (checklist 9):

| Input | What happens |
|---|---|
| MIDI + mic | full pair |
| MIDI, no mic | Inside stage; `sing` shows **"not measured · turn on the mic to sing first"** (never 0, never a guessed level) |
| Any input, route marked "bleeds" (§7.2 step 3) | sung takes practice only; a one-time headphone hint |
| Mic only (acoustic piano, no MIDI) | The sung take is **practice only**: the app cannot prove the keys were silent. The pair still runs, and the played take is judged as the piano course judges mic input today. |
| No MIDI, no mic | Inside stage with the on-screen keys |

### 7.4 The ladder, L0–L8 and beyond

**Stages inside every level** (they mirror §4.2):

| Stage | Sung part | Played part | Hearings for a measuring pair |
|---|---|---|---|
| **a. Sing, then play free** | on the click at the start tempo | free time | the level's H |
| **b. In time** | on the click | on the click, next bars, no stop | H |
| **c. At tempo** | on the click at the target tempo | on the click at the target tempo | max(1, H − 1) |
| **Inside** | silence of the same length, on the click | on the click | max(1, H − 1). It is practice for `sing`, and a normal `melodic` take for By ear. |

**Columns:**
- **Len**: the sung (and played) span of one measured pair. Longer calls are sung **in chunks**, and each chunk is a pair.
- **Span**: the widest the call may reach (semitones). It is placed inside the learner's `voiceRange` by `singTonic`. The default range is `DEFAULT_RANGE` 55–67, so an octave fits any voice once octave-folded. Above a span of 12, a note that leaves the range may be sung in another octave (§7.5, octave rule).
- **Tempo**: the sung and played tempo (start → target). It matches `melodic` (§4.4) up to L5. From L6 it is **lower** (**guess**): sung bebop 8ths above about ♩120 is vocal agility (Voice · Range & agility), not hearing. Calibrate on the two calibration accounts.
- **H**: as §4.4 `melodic`.
- **Tol**: the same at every level, the **Ear sung rule**: ±65¢ by note name, any octave, the take's own tuning removed, and ≥ ½ of the notes in their time window in stages a–c. Nothing is added (pass-rule-freeze).
- **Pass**: the frozen rule at every level: 2 measuring pairs, 2 sessions, cross-key, cold ≥ 2 h.

| L | Len (per pair) | Span | Variants and material | Tempo | H |
|---|---|---|---|---|---|
| **0** | 1 → 3 notes | ≤ 7 | Line: one note after the cadence (Arnold's one note, the pitch matching of Wyatt), then degrees 1–3 → 1–5 by step | 60 → 72 | 3 |
| **1** | 4–5 notes | ≤ 7 | Line: major pentascale, steps and 3rds. **Sing, then transpose**: 3 notes, C ↔ G ↔ F or D ↔ A minor (the `transpose` L1 row) | 66 → 80 | 3 |
| **2** | 5–6 notes | ≤ 9 | Line: + minor pentascale, skips in the tonic triad. **Chord tones** bottom-up, major / minor triads (practice). **Bass**: roots of I–V–I (practice) | 72 → 84 | 2 |
| **3** | 6–8 notes / 2 bars | ≤ 12 | Line: full octave, leaps in I / IV / V, 3/4 and 6/8. **Bass**: roots of I–IV–V–I (credit, with `harmonic` L3). Chord tones: triads with inversions (credit) | 72 → 88 | 2 |
| **4** | 8 notes / 2 bars | ≤ 12 | Line: harmonic minor, anacrusis; jazz: 1 bar of chord tones over maj7 / dom7. **Chord tones 1-3-5-7** (maj7, 7, m7). Sing, then transpose with the `transpose` L4 material, keys in K_T(4) | 76 → 96 | 2 |
| **5** | 9–10 notes, in 2-bar chunks | ≤ 12 | Line: approach notes. **Guide tones**, one a chord, over ii–V–I major (Berklee Harmonic ET, V). **Bass** with inversions | 80 → 100 | 2 |
| **6** | 2-bar bebop line, in 1-bar chunks; or the upper of 2 parts | range | Line: enclosures, bebop passing tone. **Guide tones**, two a chord, ii–V–i minor and V/V, V/vi. **Walking bass** of a ii–V–I (4 bars) | 84 → **108** | 2 |
| **7** | 4 bars, in 2-bar chunks; or the lower of 2 parts | range (fold) | Line: the 4-bar phrase, altered tensions on V. **Sing the bass under a melody** (lower part). Guide tones through 8 bars with secondaries. Transpose to 2 keys in a row | 88 → **116** | 2 per 4 bars |
| **8** | 8 bars over a form, in 2-bar chunks | range (fold) | Line over a blues or rhythm-changes A. **Guide tones through a 12-bar blues**. The lowest of 3 parts. **Inside** a whole 8 bars (hear it, play it with no singing) | 92 → **126** | 1 per chunk |
| **8+** | a chorus, in 2-bar chunks | range (fold) | **Sing the solo, then play it** from own audio or public-domain recordings (the Open Studio / Terry tradition, §4.7 legal rules). Guide tones through an AABA. Root motion of Coltrane changes. Practice and badges only. | 100 → 160 | 1 |

**Chunking.**
- A chunk is one pair: the call chunk, sing it, play it. The next chunk follows on the click.
- At L7–L8 the **last** pair of an item replays the whole call once, then the learner plays the whole thing with no singing (Inside). This trains joining the chunks, after the piece-coach rule "join backwards, whole last".
- The item is clean when every chunk-pair is clean and the closing play is clean.

**Mimic in pairs** (§4.3, adapted). In by topic and in Block R, the call grows one unit per clean pair (the §4.3 units) and shrinks one unit after a miss. A pair counts as a miss if either half misses.
- **Span** = the longest clean **pair**, recorded per stage. It is shared by every module (spiral-one-engine), and it is shown, never a pass rule. Mimic pairs write **span only**: no measuring take and no cross-course credit (§7.5).
- A sung span beyond the level's Len is fine. Beyond 2 bars the growth is chunked like the table.

### 7.5 Measurement

**The one verdict per pair.** Each half keeps its own existing grader. Nothing new decides clean.

| Half | Grader | Clean means (existing rules only) |
|---|---|---|
| Sung | `gradeSungWindows` (the SPEC-SUNG-TIME §4.3 window grader). The sung part is always on a grid (§7.2), so `gradeSungSequence` is never used here. | **One boolean:** `clean = allNotesByName && inTimeShare ≥ 0.5`. Checks in order:<br>(0) not void, route not "bleeds", ≥ 1 voiced window, else `unclear`;<br>(1) bleed frames dropped (§7.2 iii);<br>(2) the take's own tuning (median offset of the clearly-right windows, 2+) removed;<br>(3) per written note's window: ≥ 35 % voiced and ≥ 50 % of voiced frames within ±65¢ (`EAR_PASS_CENTS`) of the note **by name**, any octave, after (2) the nearest semitone (`EAR_NEAREST_CENTS` 50¢);<br>(4) no extra note;<br>(5) in time: the first in-band frame within max(120 ms, ⅓ beat) of the window start, share ≥ 0.5.<br>**Repeated notes** are separate windows (SPEC-SUNG-TIME §4.3), so the segment grader's "merge a re-attack under 100 ms" (`memory.ts:603-605`) never applies. Same rule as the Ear lesson pass (`game/controller.ts:1147`). |
| Played | the by-ear stage's grader (§4.5: `comparePhrase` / `harmonyGrade` / `transpose` wrapper) | that grader's clean, unchanged |

**Pair → evidence:**

| Sung | Played | `sing` sub-area | By ear (`melodic` / `harmonic` / `transpose`) | Verdict line (diagnostic) |
|---|---|---|---|---|
| clean | clean | **clean pair** | clean take | "Sung and played ✓" |
| clean | miss | miss | miss | "You sang it right; the fingers missed note 5 (played E♭, sang E)." |
| miss | clean | miss | clean take | "Played ✓, but the singing missed note 3: sing it once more next time." |
| miss | miss | miss | miss | "Note 3 went to F in both." Or, when they differ, the first sung miss. |
| void (keys played / no voice) | any | nothing | the played take as usual | "Keys were played while singing" / "No voice heard" |

**Diagnostic counters** (for the teacher and the coach, not the level):
- *hears it, fingers miss* (sung ✓ played ✗);
- *fingers lead* (sung ✗ played ✓).

When *fingers lead* holds 3 pairs in a row (**guess**), the coach adds one Inside pair (hear it, wait, then play). That is the "not fingers-led" goal. When *hears it, fingers miss* holds 3 pairs in a row, the next call drops one unit (mimic) at the same complexity. Both counters are coaching only, and nothing is gated on them.

**Octave folding for any voice.**
- The call is played in piano register. The **sung target** is the call moved by octaves into `voiceRange` (`singTonic`). The Ear rule is octave-free in any case, so a bass singing a soprano-register call is graded on note names.
- **A whole line an octave off** is not a mistake (`itemOctave` shift).
- **One note in another octave inside the line** counts, with an info line: "Right note: an octave lower" (`earSeqInfo`).
  - This is needed from L6, where a line can be wider than the range.
  - The played take keeps §4.5's register rule: from L4 a note in another octave inside the line is wrong. Folding is a voice accommodation only.
- **Tracker octave jumps** (YIN reading the octave above a low voice) fold by pitch class, so they cannot fail an Ear-rule take.

**Hum, whistle, syllable.**
- The Ear rule grades pitch only, so **humming**, "la", "da" or solfège are all accepted.
- A hum too quiet for the tracker returns `unclear`: "Sing a little louder". It is not a miss and does not count toward the miss streak.
- **Whistling** folds by octave and counts if the tracker reads it. It is not promised: the tracker's upper limit at about 1–2.5 kHz is unchecked. Open check, §7.8.

**Freshness and hearings.**
- Every pair is on a newly generated call (§4.5 salting). So a sung take can never be a remembered take.
- Small pools (L0–L1) follow §4.5: no repeated hash within 5 takes, and repeats are accepted at L0–L1.
- A "Hear again" between the sung and the played half counts as a hearing (§4.2). Over the stage's allowance, the whole pair is practice (`ear-known`) for `sing` and for By ear.
- No sung result is shown before the played half (§7.2 step 4).

**A paired played half is easier, so composition limits it.**
- The played half of a pair is tagged `pair = true`.
- Of the **2 measuring takes** the frozen rule needs for a By ear pass (`melodic` / `harmonic` / `transpose`), **at least one must be a plain take** (`pair = false`).
- This is a **composition rule, not a threshold change**: the clean definition, the number of takes, the sessions and the cold gap are unchanged. It is the same kind of condition as v2's key coverage.
- The `sing` sub-area's own pass counts pairs only.

**Mimic pairs write span only.**
- In any module (by key, by topic, games), a mimic call or pair writes **span only**: no `sing` or By ear measuring take, and no Ear or Voice credit.
- Cross-course credit comes only from a **measuring pair**: the fixed-length item, fresh, within the allowance, not void, on a non-bleeding route. In Block R that is the **one** measuring pair per block (§7b.5).

**Stopping the sung half for a learner it does not suit.**
- After **6 sung misses in a row across at least 2 sessions** at one stage (**guess**; `unclear` takes do not count), the sung half is **dropped for that stage**.
- The `sing` line shows **"Sing & play: not now"**, never 0. The played takes go on as plain takes.
- The sung half comes back at the next stage, or when the learner turns Sing first on again.

**Credit across courses (model A, shared concept ids).** Only from **measuring** pairs (above): fresh, non-void, non-bleeding.

**Limits on cross-course credit:**
- **One trial per call per concept id** in each receiving course: one Ear trial and at most one Voice trial per concept.
- **Daily cap:** at most **10 cross-course trials per receiving course per day** from By ear, played and sung together (**guess**). Ear readiness needs ≥ 20 cold trials over ≥ 3 days, so 10 a day keeps the "3 days" part meaningful. Further takes still count in their own course.

**Voice credit needs voicedness, and that is not in the code.**
- A grep of `src/engine` and `src/speech` finds no formant, harmonicity or phonation detector. SPEC-VOICE-PHONATION.he.md / vowel-detection is a spec in shadow mode, not built.
- So **Voice credit from By ear stays off** until that detector is built and calibrated. Then a take must also be classed as a voiced sound (sung vowel or hum, not whistle, not an instrument).
- Until then, every sung take gives **Ear credit only**.

| Sound | Ear | Voice |
|---|---|---|
| Sung (any syllable) | yes | only after the voicedness detector, plus the Voice rule |
| Hum | yes | the same (hum is a voiced phonation) |
| Whistle | yes | **never** |
| A pitched instrument into the mic (no MIDI piano) | yes (Ear accepts instrument answers: `instrument` setting) | **never** |

| Sung evidence | Ear | Voice |
|---|---|---|
| Line / transposed line | **Ear Melody**: `sequences/melody`, `degrees/*`, `dictation/melody` by the stage's degree set. **One Ear trial per call**: the sung take's score. The played take then sends no second Ear trial for that call. This keeps the "≥ 20 cold trials" readiness honest. | (once voicedness exists) **Voice Pitch** (`v-ear` concepts), only when the take also passes the **Voice rule** against the range-placed target: `passCents` 65 / 60 by rating, octave as placed (`sungRule('voice')`). A folded note (see above) gives Ear credit only. |
| Bass line | Ear Melody `dictation/bass` (a line). Harmony credit only through the played take (§4.8). | Voice Pitch, under the same Voice-rule condition |
| Chord tones bottom-up | Ear Harmony `chords/*` quality, through the SPEC-EAR-SUNG-CHORD concept ids | Voice Pitch (`sing-intervals` arpeggio concept) |
| Guide tones over changes | Ear Harmony `cadences/progression` (guide-line concept) | **Voice Harmony** (`v-part`: holding a line against other voices), under the same Voice-rule condition |
| Inside | as §4.8 `audiation` (via the played take) | none |

**Voice credit needs proof the voice sang alone:**
- MIDI connected and silent in the window, or the Ear course with no instrument sounding.
- Mic-only pianists give no Voice or Ear sung credit (§7.3 table).
- A voiced-sound class from the phonation detector (above).
- Evidence gives **"Level N ready"** in Ear or Voice, and that course's own 2-minute round confirms it (§4.8). A level is never copied.

**In the Ear course.**
- The `sing-play` trial score is the mean of the sung score and the placement score. With no valid sung half it is the placement score alone (§7.2).
- The Ear readiness rule is unchanged (P(score ≥ 0.70) ≥ 0.8 / 0.9, ≥ 20 cold trials over ≥ 3 days, `earLevel.ts`). Ear keeps its own rule, which is not the piano's frozen pass rule.
- "Days" there is Ear's existing rule. It is not touched here (sessions-not-days applies to new measurement only).

**Engine path** (checklist 4):
- The sung half writes a take with `subArea: 'sing'`, `stage`, `key`, `hearings`, `fresh` and `void`.
- It flows through `creditOf` → `axisRankStageA` → `promote()` with the frozen rule. There is no second scorer.
- The cross-course trials go through the `axisWriters` / `secondTag` path named in §4.8.

**What the learner sees on a new level, and returning** (checklist 10–12, 14):
- **Day 1, L0:** "Sing it back: one note". The `sing` line shows "Start: sing one note back" (no zeros).
- **Strong player placed high:** `sing` starts **one level below** the placed By ear level (level-test decisions). Ear Melody "ready" from earlier sung evidence also sets the start.
- **Returner (2 weeks, 3 months):** the span and the stage are remembered (achievement memory). The first pairs run as warm-up at 80 % of the last tempo (owner 2026-12-06), then at the last tempo.
- **Reload between the sung and the played half:** the sung half is kept as practice, the next call is fresh, and the stage and span are kept (never-lose-progress). Pitch detection is on the device, so it works offline. The takes sync later.
- **Teacher view:** the `sing` rank and the two diagnostic counters per learner ("hears it, fingers miss: 4 of the last 10 pairs").

### 7.6 The take screen, "Sing, then play"

This follows the take-screen language: one screen, no scroll (exercise-fits-one-screen), small icon buttons (minimal-app-buttons), one-line feedback, and "Why?" only after a miss.

- **Top line:** "By ear · Sing, then play · L4 b · E♭". The stage chip is "b · in time".
- **Phase strip:** three small marks, **Hear · Sing · Play**. The current one is lit. Inside shows **Hear · Inside · Play**.
- **Hear:** cadence, then the call. The now-cue (PulseNotes) pulses on the beats, and no notes are shown.
- **Sing:**
  - a mic level ring;
  - a live trace of **your own** pitch, with no target lanes, so it cannot be followed by eye;
  - the now-cue on the click.
  - Text: "Sing it back".
- **Between the halves:** the phase strip moves to "Play". No result is shown, and the count-in goes on.
- **Play:** the keyboard lights the keys played (MIDI). The notes stay hidden.
- **Verdict:** one line (the §7.5 table), which now includes "Sung n/m". Then the next count-in.
- **"Why?"** after a miss only: three rows on one staff (the call, what you sang as the continuous sung line, what you played), with the first difference marked.
- **Icons (small):**
  - Hear again, with the Q4 caption under it ("1 hearing left for a scored take", §6.1).
  - Mic: tap it to turn Sing first off, which switches to Inside.
  - Stop.
- **No mic:** the phase strip reads Hear · Inside · Play. A small one-time hint says "Turn on the mic to sing first".

**Display gate** (checklist 18–19a): before merge, take ≥ 1 Hebrew and ≥ 1 English screenshot at 390 px and at 320 px. Use the longest strings ("שרת נכון, האצבעות פספסו את הצליל החמישי"), and review them region by region (critical-screenshot-review, text-fits-buttons).

### 7.7 Spec check (run on this section)

**Step 0, the resolution gate.**
- `churn.py 7` says DIMINISHING RETURNS for re-opened rules.
- §7 changes **no** rule or threshold: every pass and tolerance number is an existing constant.
- **Learner-facing delta:** none on By ear, Ear or Voice levels. It adds about 3 minutes every other key session (§7b), and the `sing` rank.
- **Cost:** about 8–11 agent-hours: the pair runner, the `sing` sub-area rows, the void guard, the latency blanking, the credit wiring, the Ear item kind and the screen. Test files touched: the sweep below, plus the `sungRule` and controller tests.
- **Safety net:** the promotion rounds in Ear and Voice confirm any cross-credit.

**Checklist answers not given above:**
- **3. Memory vs skill:** every call is fresh (§4.5), so no freshness decay is needed. Licks, pieces and My song give no credit.
- **5. Ready → round → level:** `sing` has no round (it is credit-only). Ear and Voice rounds as §4.8. Retry wait and decay follow the engine defaults.
- **6. Challenge rises:** the mimic pair span rises within the session, whatever the rank.
- **13. Teacher:** §7.5.
- **15. Gaming:**
  - playing the keys while "singing": void;
  - an acoustic piano into the mic: practice only;
  - singing during the call: it is not captured, because the window opens after the call;
  - a remembered call: impossible, the calls are fresh;
  - replays: the allowance;
  - reading the answer off a bridge: no result is shown before the played half;
  - farming Ear trials with pairs: one trial per call.
- **16. Wrongly held back:**
  - the sub-area never gates;
  - a weak voice can still pass By ear through the played half;
  - the strict Ear all-notes rule on long lines is chunked to ≤ 2 bars per pair. It is still the strictest point (§7.8 Q4).
- **17. Constants:** the new ones are `CALL_TAIL_REST` max(1 beat, 1.2 s), the 250 ms blanking fallback, the bleed-test and decay-filter constants, the 5-take hash window, the 6-miss sung stop, the daily cap of 10 cross-course trials, the L6+ sung tempos, the span caps L0–L3, the "3 in a row" coaching counts, and 1 pair-block a workout. All carry the **guess** flag. Calibration: the two calibration accounts, plus a sim of chunked L7–L8 pass times against the plain `melodic` L7–L8.
- **20. No two layers:**
  - §4.7's "Sing first (optional stage a′)" bullet is replaced by a pointer here.
  - The Transcription coach's sung play-back uses `comparePhrase` at ±40¢ (`transcribe.ts`, `pitchTol` 0.4). That is stricter than the Ear rule. For one hearing rule across the app, the coach's sung path should move to `sungRule('ear')`. It is listed for the build, not changed here.
- **21. Amendments:**
  - `PIANO-SUBAREAS.md` (+ `byear · sing`, credit-only);
  - `SPEC-EAR-SUNG-CHORD.he.md` (merges 2–6 now have a consumer);
  - `SPEC-SUNG-TIME.he.md` (latency-aware blanking);
  - `ANALYSIS-EAR-COURSE-OVERLAP.md` §5 (sung → Voice route);
  - `CALIBRATION-PIANO-GRADES.md` §8.5 (`transpose@5` → L1, §6.1);
  - `SPEC-PRACTICE-BY-SUBAREA.md` v2 §3.5 / §4.2 (transposition first level L2 → L1; source key "any" → in K_T(L), same mode);
  - SPECS-INDEX when this audit becomes a spec.
- **22. Owner principles checked:**
  - singing-timing-first, sung-time-spec (no rubato in singing), timing-cue-always, hands-free-practice;
  - practice-feedback-short, diagnostic-feedback, compact-questions-feedback;
  - pass-rule-freeze, sessions-not-days, unified-engines, spiral-one-engine;
  - challenge-rises-without-rank, no-discouraging-zeros, never-lose-progress, device-settings;
  - exercise-fits-one-screen, minimal-app-buttons, no-claude-composed-music, my-song (P12), us-copyright-law;
  - owner-setup (170 ms Bluetooth).

**Adversarial learners:**

| Learner | What happens | Fix applied |
|---|---|---|
| **Hums only** | Pitch-only grading accepts the hum. A quiet hum returns `unclear`, which is not a miss. | `unclear` excluded from the miss streak and the mimic shrink |
| **Sings a whole line an octave down** | Item octave shift, no penalty | – |
| **Breaks to another octave mid-line** (passaggio) | Ear credit, with an info line. No Voice credit for that take. | The Voice route checks the Voice rule separately (§7.5) |
| **Tracker octave error on a low voice** | Pitch-class fold, harmless for Ear | – |
| **No mic** | Inside stage. `sing` "not measured". By ear untouched. A one-time hint, no nagging. | The input table (§7.3) |
| **Mic, but can't pitch-match** | Repeated sung ✗ / played ✓, so *fingers lead* adds Inside pairs. After 3 `unclear` takes, Inside is offered. Never blocked. | The toggle offer (§7.3) |
| **Plays along on the keys while singing** | The sung take is void | MIDI / on-screen guard (§7.2) |
| **Acoustic pianist, mic only** | Sung take practice only | §7.3 inputs |
| **Bluetooth speaker** (call bleeding into the window) | Calibrated latency blanking plus a 1-beat tail rest | §7.2 step 3 |

**Red team (a quick self-pass, no agent: the owner's lean-review rule allows the doc-only pass).**

| Finding | Fix |
|---|---|
| (a) The sung verdict would reveal the answer to the played take | No result before the played half (reworked as R6 below) |
| (b) Two Ear trials per call would inflate readiness | One trial per call |
| (c) Required-when-mic rewards switching the mic off | Credit-only sub-area |
| (d) Owner's no-rubato-in-singing decision conflicts with stage a's free answer | Sung part always on the click; only the played part is free in stage a |
| (e) A piano's sound could farm Voice Pitch | Voice credit only with proven-silent keys |
| (f) The strict all-notes Ear rule on 8 bars would stall | Chunks of ≤ 2 bars |
| (g) Chunked singing could avoid ever joining the line | Closing whole-call Inside play at L7+ |

**Left open:** Q4 and Q9 in §7.8.

**Fresh red team, round 1 (2026-12-12): 15 findings, all fixed.**

| # | Severity | Finding | Fix (where) |
|---|---|---|---|
| R1 | blocker | Speaker bleed (owner: Bluetooth into the ES920, about 170 ms) can pass a silent learner, because the right answer equals the call | Bleed self-test per output tag at mic set-up: a bleeding route makes sung takes practice only. Tail rest max(1 beat, 1.2 s). Keys and pedal up when the window opens (note-offs, CC64). Onsets must rise from silence, and decaying call-pitch frames are dropped (§7.2 step 3) |
| R2 | blocker | Mimic pairs farm cross-course credit (§7b.5 against §7.5) | Mimic calls and pairs write span only. Only the one measuring pair per block, within the allowance, writes Ear or Voice credit (§7.4, §7.5, §7b.5) |
| R3 | blocker | Transposition has two owners and two key rules (v2 §3.5 / §4.2 against this audit) | The audit rule is adopted: both keys in K_T(L), same mode. Source = the most recent key of that mode in K_T(L), else the nearest in the set on the circle of 5ths. In the key session, transposition is only the fresh slot's kind; Block R does not serve it (§4.6, §7b.1). The v2 amendments are listed below |
| R4 | major | Stage c hearings were written three ways | max(1, H − 1) everywhere (§4.2, §4.4 columns and the transpose stages, §4.5, §6.1, §7.4) |
| R5 | major | "Fresh by construction" is false for the tiny L0–L1 pools | ≥ 50 distinct content hashes per cell, checked on hashes. Small pools: no repeated hash within 5 takes. L0–L1 accept repeats (§4.5, §7.5) |
| R6 | major | A paired played half is easier but feeds the same pass rule | `pair = true` tag. At least one of the 2 measuring By ear takes must be plain: a composition rule, not a threshold change. "Sung n/m" moved to after the played half, because any count before it informs the played half (§7.2 step 4, §7.5, §7.6) |
| R7 | major | Hum, whistle and instruments could earn Voice credit | No voicedness detector exists in the code (grep: no formant, harmonicity or phonation). So Voice credit from By ear is off until SPEC-VOICE-PHONATION is built. Whistle and instruments give Ear credit only (§7.5 sound table) |
| R8 | major | The sung clean rule was not one boolean, and repeated notes were unclear | One row: `allNotesByName && inTimeShare ≥ 0.5`, with the order of checks (0)–(5). The window grader is always used, so repeated notes are separate windows and the 100 ms re-attack merge never applies (§7.5) |
| R9 | major | Block R used the session key without saying which sub-areas are key-based | New §4.9: only `transpose` is key-based (K_T(L)). `melodic`, `harmonic` and `sing` are key-free, so the session key is a content key, and their cross-key condition is "2 different keys" |
| R10 | major | No rule for a measuring item longer than the block | The block becomes the measuring item only. A partial item is discarded as practice, never a miss (§7b.4) |
| R11 | minor | The latency and blanking setting was per device, not per output route | Keyed by the output tag. A changed or unknown route falls back to the longer blanking (max(stored, 250 ms)) (§7.2 step 3) |
| R12 | minor | No exit for a learner whose sung half keeps failing | 6 sung misses in a row across ≥ 2 sessions drop the sung half for that stage, with "Sing & play: not now", never 0 (§7.5) |
| R13 | minor | Credit could pile up from one call, or in one day | One trial per call per concept id in each receiving course. Daily cap of 10 cross-course trials per receiving course from By ear (§7.5) |
| R14 | minor | The strings in §7 had no full copy table | §7.9: every string in en and he, with keys |
| R15 | minor | An Ear item with no mic could score the missing sung half as 0 | It becomes a plain placement trial. A missing sung half is never scored 0 (§7.2, §7.5) |

**Exact amendments to SPEC-PRACTICE-BY-SUBAREA v2** (from R3 and the owner's 2026-12-12 decision):
1. **Header decisions table, the "Transposition gate" row:** "required from L2" → "required from L1 (first level with two keys of one mode), source and target in K_T(L), same mode".
2. **§3.5, the "Transpose into K" row.**
   - Source: "the most recent other key the learner practised, else a random key at least a whole tone from K" → "the most recently practised key of K's mode in K_T(L), else the nearest such key on the circle of 5ths. If K ∉ K_T(L), practice only."
   - Content: "the by-ear kind of the level below" → "AUDIT-BY-EAR §4.4 `transpose` row of the level: the level below's play-back material at about ⅔ length".
   - First level: "L2" → "L1".
3. **§3.5, "Content gap":** "one step per level L2–L8 (7 steps)" → "L1–L8 × 3 stages (24 rows)". "Offered from L5 only" → "offered from L1 once the rows exist".
4. **§4.2, the Transposition bullet:** "uses K_T(L) as the target keys … the source key is any" → "source and target both in K_T(L), same mode, different keys".
5. **§5, row 20, and the §6.2 counts row:** first level L2 → L1.
6. **B3b:** "7 transposition steps (L2–L8)" → "24 transposition stage rows (L1–L8)". **The amendments line on "CALIBRATION-PIANO-GRADES §6 Q3":** add "first level L1 (owner 2026-12-12)".
7. **Block R** (v2's by-ear work in the key session) **never** serves transposition. It stays the fresh slot's kind only.

### 7.8 Open questions (each with my default)

1. **Credit-only sub-area `sing`, or required when the mic is on?**
   - Default: **credit-only sub-area** (§7.3, four reasons).
2. **The Sing first toggle default.**
   - Default: **Auto**: on with mic permission, off without. One "Hear it inside?" offer after 3 voiceless takes.
3. **Ear credit from a pair.**
   - Default: **one Ear Melody trial per call, from the sung take.** The played take sends none for that call.
4. **The sung tempos below `melodic` from L6** (108 / 116 / 126 against 112 / 126 / 144) and **2-bar chunks** at L5+.
   - Default: **yes, flagged guess.** Calibrate on the two accounts before the first review.
5. **Voice credit only when the keys are proven silent** (MIDI) or in the Ear course, **and** only after the voicedness detector exists (R7). Until then: Ear credit only.
   - Default: **yes**. Mic-only pianists get practice only for the sung half.
6. **Where the variants open:** chord tones L2 (triads) / L4 (7ths), bass L2 practice / L3 credit, transpose L1 (owner's early-transposition rule), guide tones L5, the lower part L7.
   - Default: **as the ladder**, tied to the `harmonic` and `transpose` gates.
7. **The key session cadence:** a sing-first Block R **every other** key session, with plain mimic in between (§7b).
   - Default: **yes**. Owner may prefer every session at a cost of about 1.5 minutes.
8. **Recordings at 8+** ("sing the solo, then play it").
   - Default: **practice and badges only**, own audio plus public-domain recordings first published before 1926, as §4.7.
9. **Whistling.**
   - Default: **accepted if the tracker reads it, not promised in the copy**. A 10-minute check of the tracker's upper limit at build.

### 7.9 Copy (every string of §7)

Short lines (compact-questions-feedback). In the Hebrew, plural address follows the app's existing style. `{n}`, `{m}`, `{k}`, `{a}`, `{b}`, `{x}`, `{y}` are filled in at run time.

| Key | en | he |
|---|---|---|
| `sing.brief` | Sing it back, then play it. | שירו את זה בחזרה, ואז נגנו. |
| `sing.brief.inside` | Hear it inside, then play it. | שמעו את זה בפנים, ואז נגנו. |
| `sing.brief.headphones` | Headphones help: the mic hears the speaker. | עדיף אוזניות: המיקרופון שומע את הרמקול. |
| `sing.phase.hear` | Hear | שומעים |
| `sing.phase.sing` | Sing | שרים |
| `sing.phase.inside` | Inside | בפנים |
| `sing.phase.play` | Play | מנגנים |
| `sing.prompt.sing` | Sing it back | שירו בחזרה |
| `sing.prompt.inside` | Hear it inside | שמעו בפנים |
| `sing.verdict.both` | Sung {n}/{m} · played ✓ | שרתם {n}/{m} · ניגנתם ✓ |
| `sing.verdict.fingers` | You sang it right; the fingers missed note {k} (played {a}, sang {b}). | שרתם נכון; האצבעות פספסו את צליל {k} (ניגנתם {a}, שרתם {b}). |
| `sing.verdict.voice` | Played ✓ · sung {n}/{m}: note {k} went astray. | ניגנתם ✓ · שרתם {n}/{m}: צליל {k} סטה. |
| `sing.verdict.same` | Note {k} went to {a} in both. | צליל {k} יצא {a} בשניהם. |
| `sing.verdict.first` | Sung {n}/{m}, played ✗: first miss at note {k}. | שרתם {n}/{m}, ניגנתם ✗: הטעות הראשונה בצליל {k}. |
| `sing.void.keys` | Keys were played: sing alone first. | נוגנו מקשים: קודם שרים לבד. |
| `sing.void.held` | Lift the keys and the pedal before singing. | הרימו את הידיים ואת הפדל לפני השירה. |
| `sing.unclear` | No voice heard. | לא נשמע קול. |
| `sing.louder` | Sing a little louder. | שירו קצת יותר חזק. |
| `sing.octave` | Right note: an octave {higher/lower}. | הצליל הנכון: אוקטבה {מעל/מתחת}. |
| `sing.bleeds` | The mic hears the speaker: singing counts as practice. | המיקרופון שומע את הרמקול: השירה נספרת כתרגול. |
| `sing.offer.inside` | Switch to Hear it inside? | לעבור ל"שמיעה בפנים"? |
| `sing.toggle` | Sing first | קודם שרים |
| `sing.toggle.auto` | Auto | אוטומטי |
| `sing.toggle.on` | On | פועל |
| `sing.toggle.off` | Off | כבוי |
| `sing.area` | Sing & play | Sing & play |
| `sing.area.level` | Sing & play · Level {n} | Sing & play · דרגה {n} |
| `sing.area.start` | Start: sing one note back | להתחיל: לשיר צליל אחד בחזרה |
| `sing.area.notMeasured` | Not measured · turn on the mic to sing first | לא נמדד · הפעילו מיקרופון כדי לשיר קודם |
| `sing.area.notNow` | Sing & play: not now | Sing & play: לא עכשיו |
| `sing.hint.mic` | Turn on the mic to sing first | הפעילו מיקרופון כדי לשיר קודם |
| `sing.span` | Span today: {x} notes (best {y}) | הטווח היום: {x} צלילים (שיא {y}) |
| `sing.span.bars` | Span today: {x} bars (best {y}) | הטווח היום: {x} תיבות (שיא {y}) |
| `sing.coach.fingersLead` | Your fingers lead: one round of Hear it inside. | האצבעות מובילות: סבב אחד של שמיעה בפנים. |
| `sing.teacher.hears` | Hears it, fingers miss: {n} of the last {m} | שומע, האצבעות מפספסות: {n} מתוך {m} האחרונים |
| `sing.teacher.leads` | Fingers lead: {n} of the last {m} | האצבעות מובילות: {n} מתוך {m} האחרונים |
| `hear.left.n` | {n} hearings left for a scored take | נשארו {n} השמעות לטייק נמדד |
| `hear.left.1` | 1 hearing left for a scored take | נשארה השמעה אחת לטייק נמדד |
| `hear.left.0` | Another hearing makes this a practice take | השמעה נוספת תהפוך את הטייק לתרגול |
| `hear.practice` | This take counts as practice. That's fine. | הטייק הזה נספר כתרגול. זה בסדר. |
| `transpose.target` | Now in {key} | עכשיו ב־{key} |

**Notes on the copy:**
- Area names stay in English (owner vocabulary): "Sing & play" is not translated.
- The Hebrew teacher strings use the masculine singular, the app's default for a learner. Gender-neutral forms go to i18n review.
- The display gate of §7.6 applies to every row.

---

## 7b. The mimic engine inside by key (owner Q5)

1. **The key.**
   - Every call in Block R is generated **in the session key**: the major row in a major session, the harmonic-minor row in a minor session, the mode row when the session is on a mode.
   - The material and the complexity come from the learner's **current by-ear stage** (§4.4), not a fixed step (G17).
   - `transpose` is not in Block R. It runs only as the key session's fresh-slot transposition kind (§4.6), so one item serves it and nothing counts twice.
   - The session key is a **content key** for the key-free sub-areas (`melodic`, `harmonic`, `sing`). Their cross-key condition is "2 different keys" (§4.9).
   - Growth never leaves the key. The extension unit is drawn from the same key, the same chords and the same rhythm cells (§4.3).
2. **The shape of the block.**
   - First, **one measuring item** at the stage's fixed length: cold, fresh, in the key. It feeds the frozen pass rule and its cross-key condition.
   - Then **the mimic run**: grow one unit per clean answer, shrink one per miss, hands-free.
   - The run ends at the block's time, or after 2 misses in a row at the stage's minimum length. Then it shows one line: "Span today: 9 notes (best 11)".
   - With Sing first on, the run is in pairs (§7.4 "Mimic in pairs"), on alternate sessions (§7.8 Q7).
3. **Interleaving.**
   - Block R sits **after the first round of the technique blocks**, never first (the hands warm up and the key is in the ear) and never inside the closing review.
   - In sessions of 45 minutes or more, a second short run comes before the closing review. It starts from today's span minus 2 units.
   - The span memory is **one per stage, shared** with by topic and the games (spiral-one-engine: it never resets on switching module).
4. **Time per session** (**guess**, calibrate):
   - 10 % of the session's minutes, at least 2 and at most 5. At the default 30 minutes that is **3 minutes**, about 8–12 calls at L0–L4 and 4–6 at L7–L8.
   - The plain-call hearings and the count-ins sit inside that time. The run finishes the current call when time is up.
   - **If the measuring item cannot finish inside the block's time** (a long L7–L8 item in a short session), the block is **the measuring item only**, with no mimic run. A partial measuring item, cut off by time, a Stop or a reload, is **discarded as practice**, never a miss.
   - A pair run takes about 1.5× as long per call, so it gets the same minutes with fewer calls.
5. **What it writes.**
   - The measuring item: a normal take (By ear sub-area and key).
   - Every mimic call: practice (`ear-fresh`, span only), never a pass.
   - Cross-course credit comes **only from the one measuring item or pair per block**, with hearings within the allowance (§4.8, §7.5). Mimic calls and pairs write span only.
---

## Amendments from the piano-depth sections (2026-12-14)

Applied from SPEC-PIANO-DEPTH v1's sections (A, B, D, E, SPEC-TIME-DEPTH, SPEC-PEDAL).

- **§4.4, harmonic L0–L4 (E §12).** LCME Keyboard Harmony is the source. The sub-steps run in the order H.i → H.ii → H.iii (E §3.3).
- **§4.4, transposition (E §12).** The source line of E §4.2, the order T.i → T.ii, and key distance as the in-level order (E §4.4).
