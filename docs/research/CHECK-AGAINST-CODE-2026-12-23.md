# Check of the piano research against the code (2026-12-23)

Code read: `redesign-v2` at 6165d3258. Read-only; no source changed. "Measured" = small scripts that generated one item of every variant of the 1,092 steps (one key each), or graded synthetic takes. The database was not queried.
Speed = notes a second in the busiest hand, by the median written gap (the app's own `npsOf`), unless it says "mean".

## 1. Summary

**Stop first: some of today's decisions rest on two wrong facts.**

1. **Harmony does not ask two keys. It asks every key of the level's key set.** `practice/keyState.ts:314` (Q13, owner 2026-12-12; D1, 2026-12-15): an area is ready only when each key-based sub-area has a pass in every required key, majors and minors. The "2" (`axisRank.ts:232`) is only the first of two conditions. Measured for Jazz: Building Level 5 = 10 keys, Connecting Level 5 = 18; Level 7 = 12 and 24. **2 / 4 / 6 / 12 would loosen the rule at almost every level.** It was approved as a tightening. Ask the owner again before anyone builds it.
2. **95 % alone changes nothing on short exercises.** Under 20 written notes, one error is already below 95 %. 294 of the 1,092 steps (27 %) are that short: Lines 96 of 168, Harmonize 45 of 68, Connecting 37 of 137, By ear 29 of 41. They stay all or nothing. Pieces never meet this because they are long.

**True today**
- The arpeggio factor is wrong at both ends: 12-19 % slow at Levels 0-3, 6-12 % fast at Levels 5-7.
- 43 of the 44 steps on its "too fast" list are over the level speed. Our cap covers six families only (`gradeSpeeds.ts:20`).
- A timed exercise must be perfect, whatever its length (`analyze.ts:110`).
- Harmony tempos do not rise: 9 tempo pairs cover 193 of 230 steps; all 28 cadence steps are 60 > 75.
- No swing step in Comping below Level 5, and no soloist to answer. Left-hand chords under an improvised line start at Level 7.
- Pedal has no step at 3 and 8. Subdivision has none at 0 and 1.
- A classical-only learner is offered rootless voicings (`voicings-18`) and jazz 7th arpeggios (`arpeggios-7`).
- Piece variations reach nobody.

**False, or already done**
- Copyright: I found no step that plays a protected melody. The 33 tunes behind the three families are recorded as public domain in the US. "Evening Lamp" is our own chord chart, with no melody.
- "No floor in milliseconds": there is one, 12 ms (`analyze.ts:682`, `:1279`). At Levels 6-8 it is already what the research asks.
- "55 Comping steps are tagged for both tracks": none is. "Two-hand voicings labelled left hand": the 10 I checked from its list are stored as two hands. Both are faults of our text export.
- The size of a tempo step: our curve and its rule agree within half a point from 1 to 8 notes a second.
- "Reading has no source, length, look or marks": all exist.

**The five things to do first**

| # | What | Why first |
|---|---|---|
| 1 | One error count and one percentage, in the shared grader | One wrong key counts 2 in a scale and 4 to 6 inside a chord. A second lock in the grader also blocks 95 % even if the profile is changed (4.1). Every module gains |
| 2 | Ask the key question again, with the real numbers | Otherwise the build loosens a rule everyone thinks it tightens |
| 3 | Speed targets: the arpeggio row, and a cap by load on all steps | More than 40 steps ask up to 2.7 times the level speed. Data only |
| 4 | "Optional" as a property of a step, with one rule | Three decisions of today (modes, improvisation 0-3, memory) need it, and no code can say "chosen, never blocks" for a step |
| 5 | Learned pieces inside the Touch and Time blocks | Built; only the serving is missing. It also helps the thin Touch levels |

After them: swing comping at Levels 2-4 and shells under a solo from Level 3 (new content), then Harmony tempos by chord changes a second.

---

## 2. Part A: the facts

### E1. The tunes behind k-harm, k-tune and k-tex

Measured: k-harm 13 steps, 424 variants; k-tune 15 steps, 489; k-tex 46 steps, 123. They use one list, `src/content/heads.ts`, filtered to tunes that have a melody (`headDrills.ts:55`, 33 tunes). The law line is `copyright.ts`: published up to 1930, for the year 2026. `tests/melodySources.test.ts` fails on any other melody in the lists it reads.

| Tunes (33, each with its melody written out) | Published, by our records | US status |
|---|---|---|
| Yankee Doodle; Deck the Halls | by 1800 | public domain |
| Hard Times 1854; Jingle Bells 1857; There's Music in the Air 1857; Korobeiniki 1861; Swing Low 1900 | as shown | public domain |
| Under the Bamboo Tree 1902; Over in the Glory Land 1906; When Ragtime Rosie 1911; St. Louis Blues 1914; Rose Room 1917 | as shown | public domain |
| After You've Gone 1918; Down by the Riverside 1918; Avalon 1920; Aunt Hagar's Blues 1920; Arkansas Blues 1921; Careless Love 1921; When the Saints 1923 | as shown | public domain |
| The Man I Love, Oh Lady Be Good, Tea for Two 1924; Dinah 1925; Blue Skies 1927 | as shown | public domain |
| Softly as in a Morning Sunrise, Lover Come Back to Me 1928; Star Dust, More Than You Know, I Shall Not Be Moved 1929 | as shown | public domain |
| What Is This Thing Called Love, I Got Rhythm, Embraceable You, But Not for Me | 1930 | public domain since 2026-01-01 |

- Years and sources are what our records say. I did not check one original print.
- `STANDARDS_LEGAL.md` dates "What Is This Thing Called Love" 1929, the record 1930. Either is safe.
- US only. Some authors died after 1955 (Porter, Berlin, Carmichael, Handy), so these melodies may still be protected elsewhere. That is the owner's recorded choice (US law, 2026-11-22 and 12-09).
- What is played: k-harm, most of k-tex and k-tune-6, -9, -11 to -14 use the melody. k-tune-1 to -5, -7, -8 and -10 comp the changes of the same tunes.
- Charts only, never a melody, in the same file: Indiana, Love Me or Leave Me, Mean to Me, My Blue Heaven and five generic forms. The 58 standards without a melody (Autumn Leaves, So What, Misty and others) are changes only.
- **"Evening Lamp" (k-gig-2):** 16 bars of our own ballad changes. No tune (`gigDrills.ts:12`).
- **Steps that show or play a protected melody: none found.** I followed the sources of k-harm, k-tune, k-tex, k-gig, k-rbr, k-read and k-ear. Not checked note by note: `k-pop-6` (its line is generated by code), and the modal charts.
- **A different question.** `keysFirst.ts:93` and `:98` hold four short tunes written for the app ("Morning walk", "Quiet steps", two five-finger tunes). The owner's exceptions (2026-11-27) name the seven songbook originals and the voice melodies, not these. The melody test does not look at them. Ask him, or replace them.

### E2. What a library piece holds (361 piano items)

| Field | Exists? |
|---|---|
| Tempo | Every piece gets a target (`libraryTarget.ts:77`). 71 have a stated tempo and 31 a tempo word; for the rest it comes from the score's marking or is derived from the level. How many are derived: not checked |
| List A / B / C | No. `character` (A agile, B lyrical, C other) exists and is close |
| Work id (one sonata = one work) | No |
| Sections | Not as data. The coach cuts parts by itself; technique spans are generated (`techSpans.ts`) |
| Free time, technique tags, period, source, licence, level source | Yes |

### E3. The pool of real melodies

| Use | Source today | Size |
|---|---|---|
| Sight-reading | A window of a library piece first, never one the learner knows; then a rule-based generator (`reading/ladder.ts:128`, `:193`) | Pieces with a window at Level 2: 12; 3: 25; 4: 188; 5: 220; 6: 192; 7: 0; 8: 245; none at 0-1. Before the filter for key, mode and length |
| By ear (k-ear) | A generator per step and key; Classical Levels 4, 5, 7, 8 use library excerpts | 3 excerpts a level |
| Harmonize (k-rbr) | The songbook without our own tunes | 40 tunes: 35 for a major rule, 4 for a minor rule |

Large for reading at Levels 4-6 and 8; thin at 2-3, for the ear and for minor keys. Recorded decision for reading (2026-12-12): no newly written passages, library excerpts first, the generator fills the gaps.

### E4. Licks per level
11, 14, 10, 4 at Levels 1-4. None above (`licks.ts:193`). The table that ties a lick level to a vocabulary level is empty (`known.ts`, LICK_LEVEL_TIER).

### E5. Pedals and inputs of the learners
Not checked (needs the database). I found no question about pedal type in the app.

### E6. Standards
84 entries: 26 with a melody (all in the table above), 58 without.

---

## 3. Part B: the main claims

| # | Claim | Verdict | Evidence |
|---|---|---|---|
| 1 | Arpeggios = scale speed x 0.78 | TRUE | `tierBounds.ts:67`; table below |
| 2 | About 25 steps over their level; "32 of 188 Technique steps" | TRUE, and low | Plain speed, 5 % slack: 31 of 188 Technique steps, 92 of 1,092 in all. With my reading of its load table: 43 and 129. With our own complexity: 63 and 233. Its list holds 44 steps; 43 confirmed (`k-lh-8` is over only through its leap factor) |
| 3 | All notes right, whatever the length | TRUE | `analyze.ts:110`. A 232-note take needs 0 wrong, 0 missing, 0 extra. (Our 4-octave C scale, hands together, has 114 notes; the longest item 768, `k-switch-7`) |
| 4 | Timing limit without a floor | PARTLY | 12 ms floor when the learner's tier is known. Tier unknown: fixed 30 / 25 / 20 ms. There is also a **ceiling of 45 ms** the research was not told about |
| 5 | Two keys for Harmony | FALSE | Table below |
| 6 | No swing comping below 5; shells under an improvised line only from 7; no soloist | TRUE / TRUE / PARTLY | Swing rhythms in shells exist at Level 2 in Solo piano (`k-comp-9`), and a written short line over shells at Level 3 (`k-tex-33`). `k-organ-5` names a soloist, but I found none that plays |
| 7 | Harmony tempos flat | TRUE | Median chord changes a second, Connecting, Levels 0-8: 0.62, 0.42, 0.62, 0.83, 0.62, 0.62, 0.8, 1.2, 0.83 |
| 8 | Pedal 3 and 8, Subdivision 0-1 empty | TRUE | Pedal is first required at 4 and Subdivision at 2, so Pedal 8 is the one hole in a required place (known, `subAreaLevels.ts:57`) |
| 9 | Rootless voicings and jazz steps offered to classical | TRUE | `styles.ts:297` tags `voicings-18` shared; also `arpeggios-7`, the church modes, and `k-sharm-65, 66, 71-74`. Blues, bebop and Harris scales are already jazz only (2026-12-22) |
| 10 | Our tempo engine is far from its rule | FALSE for the step size, PARTLY for the rest | Tables below |
| 11 | Piece variations never reach a learner | TRUE | Three locks, below |

**1. Arpeggio speeds**

| Level | 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 |
|---|---|---|---|---|---|---|---|---|---|
| Scales, ours = its | 1.8 | 2.0 | 2.2 | 2.7 | 3.3 | 4.0 | 4.8 | 5.3 | 5.9 |
| Arpeggios, ours | 1.40 | 1.56 | 1.72 | 2.11 | 2.57 | 3.12 | 3.74 | 4.13 | 4.60 |
| Arpeggios, its ABRSM row | 1.73 | 1.93 | 2.10 | 2.40 | 2.67 | 2.93 | 3.33 | 3.73 | 4.40 |
| Difference | -19 % | -19 % | -18 % | -12 % | -4 % | +6 % | +12 % | +11 % | +5 % |

The ABRSM figures are the research's; I did not open the syllabus.

**2. The worst offenders** (target / level speed): `k-rhythm-1` 6.0 / 2.2; `k-sharm-7, -8` 4.5 / 1.8; `k-rhythm-9` 6.0 / 2.7; `k-vocab-1` 4.7 / 2.2; `k-sharm-3, -4` 3.7 / 1.8; `k-sharm-1, -2` 4.0 / 2.2; `k-lh-7` 4.7 / 2.7; `k-pop-4` 4.4 / 2.7; `fingers-7` 4.6 / 2.7.
Not on its list of 44, also over (some appear in its later rounds): `fingers-3, -9, -11`, `advanced-2`, `k-indep-2, -5`, `k-keyx-7`, `k-switch-1`, `accomp-1, -5, -30, -31`, `k-nola-6, -7, -8`, `k-sharm-51, -52`, `k-harrisline-2`, `k-vocab-2, -3, -4, -5`, `k-tpair-6, -8`, `k-bebop-1 to -4`, `k-classic-3, -5, -6, -7, -9`.
Our load numbers are higher because our complexity also counts hand coordination. A cap must use one table, not both.

**4. Timing limit at the level's own speed (measured, ms)**

| Level | 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 |
|---|---|---|---|---|---|---|---|---|---|
| Now, tier known | 45 | 45 | 41 | 33 | 21 | 17.5 | 12 | 12 | 12 |
| Now, tier unknown | 30 | 30 | 30 | 30 | 30 | 25 | 25 | 25 | 20 |
| The written share alone (12 / 9 / 7 / 5.5 %) | 67 | 60 | 41 | 33 | 21 | 17.5 | 11.5 | 10.4 | 9.3 |
| Approved floor | 25 | 25 | 20 | 20 | 15 | 15 | 12 | 12 | 12 |

- At the level's own speed the approved floor changes nothing. It helps a Level 0-5 learner only when he plays well above the level's speed.
- The ceiling makes Levels 0-1 stricter than the written rule: 8 % at Level 0, not 12 %. If 12 % is the intent, this is the thing to fix.
- Only the Drills screen sets the tier (`Drills.tsx:1164`). Other screens grade with the last value set, or with the "unknown" row. Whether that happens in practice: not checked.

**5. Keys required today for readiness** (majors + minors, measured with `requiredKeys`)

| Level | 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 |
|---|---|---|---|---|---|---|---|---|---|
| Building, Jazz | 3 | 3 | 3 | 5 | 13 | 10 | 12 | 12 | 24 |
| Building, Classical | 3 | 3 | 3 | 5 | 7 | 10 | 24 | 24 | 24 |
| Connecting, Jazz | 0 | 3 | 5 | 9 | 7 | 18 | 24 | 24 | 24 |
| Connecting, Classical | 3 | 3 | 5 | 5 | 13 | 18 | 24 | 12 | 24 |
| Comping | - | - | 3 | 3 | 10 | 13 | 18 | 24 | 12 |
| Left-hand harmony, Jazz | - | 3 | 3 | 5 | 7 | 10 | 24 | 24 | 12 |
| Lines | 1 | 3 | 3 | 3 | 10 | 13 | 18 | 24 | 24 |
| Scales | 1 | 5 | 9 | 13 | 18 | 24 | 24 | 24 | 24 |
| Approved 12-23 for Harmony, Comping, Solo piano | 2 | 2 | 2 | 4 | 4 | 6 | 6 | 12 | 12 |

Any step of the sub-area covers a key, and cross-key retention lets a new key pass in one session.
By ear and Reading use the same gate for their graded steps. "8 fresh items in 3 sessions" serves only the key-free pool, and there it needs 8 of 8, 11 of 12 or 22 of 24 clean (measured), not 6 of 8.

**10. The tempo step**

| Notes a second | 1.5 | 2 | 2.5 | 3 | 3.5 | 4 | 4.5 | 5 | 6 |
|---|---|---|---|---|---|---|---|---|---|
| Up, perfect take, ours | 20 % | 20 % | 15.4 % | 12.5 % | 10.4 % | 9.0 % | 7.8 % | 6.9 % | 5.6 % |
| Up, perfect take, its | 20 % | 19.6 % | 15.3 % | 12.5 % | 10.6 % | 9.1 % | 8.0 % | 7.2 % | 5.9 % |
| Up, barely clean, ours (quality 0.15) | 3 % | 3 % | 2.3 % | 1.9 % | 1.6 % | 1.4 % | 1.2 % | 1.0 % | 0.8 % |
| Up, barely clean, its (0.4, at least 3 %) | 10.8 % | 7.8 % | 6.1 % | 5.0 % | 4.2 % | 3.7 % | 3.2 % | 3.0 % | 3.0 % |
| Down, one mark, ours | 5 % | 5 % | 5 % | 5 % | 5 % | 4.5 % | 3.9 % | 3.5 % | 2.8 % |

Ours are the raw steps, before the brakes near the target and the best tempo, and before rounding to a metronome mark (at least one mark up).

| Part | Its rule | Ours | Gap |
|---|---|---|---|
| Opening, no record | 0.8 x level speed / complexity | the same (`start.ts:63`), and never under the written start | none |
| Opening from another exercise | best record x 0.60-0.90 by relation, 50-90 % of target; at the target from 115 % | own record x 0.9, other key x 0.85, similar line work x 0.7, at most 80 % of target | small: three factors instead of a table; no opening at the target |
| After a break | -3 % a day, -9 % a week, -15 % a month, -20 % three months | -10 % on a return; no fade for 14 days, then -10 % per doubling, floor 60 % (`reached.ts:19`) | different: ours starts lower after a day and falls more after three months |
| Down | bands 90 / 75 / 50 % | the same bands (`step.ts`, missGrade) | none |
| Challenge | about 45 %, at most 120 % | the same (`challenge.ts:48`, `:73`) | none |
| Band material | a floor per style; ease the form instead | none found | missing |
| The untimed take as first record | yes | pieces only | missing for drills |

**11. Why a piece variation never reaches a learner**
1. Only one place offers it: the page of a finished piece (`Pieces.tsx:1367` needs `plan.done`). Nothing else calls `pieceVariantOffer` except two developer galleries.
2. The workout, By topic and By key have no route to it.
3. It reads the learner's level in Touch or Time (`pieceVariants.ts:247`). Without one, only one or two of the ten open.
The owner already has this in `QUEUE.md` (2026-12-22), which also says no account holds such a record; I did not repeat that query.

---

## 4. Addition (a): accuracy

### 4.1 What decides it today, against the approved rule

The rule: played instead = 1, left out = 1, added = 1, right note at the wrong moment = 1, corrected at once = 1, soft brush beside a right note = 0; accuracy = 1 - errors / written notes; clean 95 %, sight 85 %.

Measured on a 57-note scale, one fault each:

| Fault | Errors today | Timed verdict today | Under the new rule |
|---|---|---|---|
| Left out | 1 | almost | 1, clean |
| Another key instead | **2** (1 wrong + 1 missing) | **not** | 1, clean |
| Added | 1 | almost | 1, clean |
| Soft brush (velocity 12) | **1** | almost | 0, clean |
| Right note 0.6 beat late | **2** | not | 1, clean |
| Right note 0.4 beat late | 0 | **not** ("one note far off", a timing factor) | 1, clean |
| Wrong, corrected after 120 ms | 1 | **not** (the same timing factor) | 1, clean |

One wrong key inside a chord fails the whole chord (`analyze.ts:411`). Measured: `voicings-4` 5 errors, `cadences-1` 5 (accuracy 75 %), `k-comp-10` 6, `k-sharm-43` 4.

| Place | File | Clean / almost today | How errors count | Against the rule |
|---|---|---|---|---|
| Timed exercise. Key session, list runs, licks and Encore, level test, rounds, combinations and piece variations read this verdict | `analyze.ts:110`, `:1701` | 100 % / 95 % | misses in the accuracy, extras apart (0 allowed) | differs: 2 for a substitution, chords as a block |
| **A second lock in the same place** | `analyze.ts:1327` | a note factor of 1 + 20 x (wrong + missing) / notes; over 1 is not clean, over 1.5 is "not" | counts both | **must go, or 95 % can never be clean.** It also makes "almost" about 2.5 %, not the written 5 % |
| Untimed | `rubato.ts:213`, `analyze.ts:111` | 95 % / 80 %, plus up to 5 % wrong | misses and extras apart, so up to 10 % together | differs |
| Barry Harris lines | `analyze.ts:112` | 90 % / 85 %, when chord tones sit on the beats | as timed | differs |
| Piece, strict time | `judge.ts:98`, `analyze.ts:113` | 95 % / 90 % | **extra notes never count** | differs: looser |
| Piece, free time | `piece/rubato.ts` flexJudge, `accept.ts:247` | 95 % | right / (written + extra) | differs: another formula |
| Reading at sight | `analyze.ts:116` | 85 % / 70 %, no stop | extras not counted | differs |
| Voice leading (k-vl, k-harm) | `voiceLeadAnalyze.ts:179` | every chord / 85 % | per chord | unit is a chord |
| Own chords under a held note (k-ctone); Harmonize (k-rbr) | `ctFreeAnalyze.ts:132`, `rbrDrills.ts:379` | every slot / 75 % | per slot | unit is a slot |
| By ear, phrases (k-phrase) | `transcribe.ts:345` | every note in time, extras up to 1 in 6 / score 70 % | pitch, rhythm, 5 % per extra | differs |
| By ear, k-ear | the timed or untimed grader | as those | as those | differs |
| Improvisation rules | `ruleCards.ts` | a share per rule, 50-95 %, most 75 % | events of the rule | no written notes |
| Free comping | `freeCompAnalyze.ts:39` | every check / one missing | per check | no written notes |
| Left-hand part credit | `lhParts.ts:150` | every note of the part | per note | differs |
| Tempo drop after a miss | `step.ts:209` | bands 75 / 50 % and free slips | the larger of wrong and missing | nearly right already |
| Climb after a clean take | `step.ts`, Q_CAP_FAULT | with a wrong note, at most 30 % of a full step | - | decide: keep, or scale by the errors |
| Sung runs, voice, drums, guitar, bass | `runs.ts:252`, `drumAnalyze.ts`, `guitarFree.ts` | own numbers | own formulas | outside piano; same engine later |

### 4.2 What should reasonably stay different
- **Sight 85 %:** continuity comes before notes. Owner rule.
- **Voice leading, Harmonize, own chords:** the unit is a decision, not a key. With 4 to 8 slots, 95 % means all of them, as now.
- **Improvisation and free comping:** nothing is written, so there is nothing to divide by.
- **Barry Harris 90 %:** fold it into 95 % (stricter) or keep it. Owner's call.

### 4.3 What would change, and the traps
- Errors allowed at 95 %: 0 up to 19 notes, 1 from 20, 2 from 40, 3 from 60, 5 at 114. Steps by length: 294 under 20, 345 of 20-39, 176 of 40-59, 277 of 60 or more.
- Pieces become **stricter** in one point: extra notes start to count. A strict piece with every note right and 40 extra keys is clean today (measured on the verdict). Pieces already learned must be kept.
- The "one note far off" factor (2.5 x the spread limit) must become an error, or "right note at the wrong moment = 1" stays false.
- The lines on screen ("all 57 right") must name the errors and the number allowed.
- **Stored passes and levels:** none changes by itself. Item records keep date, tempo and clean or not; a miss keeps no error count, so old takes cannot be graded again from them. The server's take rows hold an accuracy and a list of wrong notes, so a one-time credit is possible but is separate work. How many takes would turn clean: **not checked**. Query to run: `drill` take rows, verdict not clean, accuracy at least 0.95, counts only.
- Size: 8-12 agent hours, about 9 engine files, the result texts, about 20 tests, and the engine sweeps.
- Regression test: one table of the seven faults x every grader x lengths 12, 20, 57 and 114, plus one chord case, plus "no stored pass falls".

---

## 5. Addition (b): optional topics

### 5.1 What `electives` do today
`soul, gospel, nola, blues`, inside Jazz only (`registry/index.ts:135`).

| Place | Effect today |
|---|---|
| Level of a sub-area, area, course | None. No level code reads them. A gospel step sits in Comping and counts there like any other, chosen or not |
| Daily workout | A weight: chosen ones share 20 % of the jazz-styled content (`trackRecord.ts:123`); not chosen: 0, never drawn as a style |
| By topic, By key, Skill map steps | None. They filter by track only (`tracks.ts` reads the part before the colon) |
| Level test, insights | No effect found |
| Can a learner choose one? | The track picker offers tracks and "Also" extras, not electives. They are filled once from the old style setting (`trackRecord.ts:62`). The "Styles" card in Play edits that old setting, which a stored course record no longer reads (`trackRecord.ts:76`), so on piano it seems to change nothing. Read from code, not tried on screen |

Two things already behave as optional:
- `sing` has no first level, so it never gates (`subAreas.ts:164`): the model for an optional sub-area.
- A course's "Also" extra is chosen, has a weight and never a level (`trackRecord.ts:21`): the model for the choice.

### 5.2 What the three decisions need

| Decision | Today | Missing |
|---|---|---|
| Church modes optional for classical | 21 mode steps are `shared`: offered to all and counted for all. None is required by itself, but they are part of the supply, the key set and the random round | "Optional for this track": out of supply, keys and round; a pass still counts |
| Improvisation 0-3 for classical | Lines and Vocabulary are jazz only: hidden, no level | An area that shows when chosen, with its own level, outside the course level. Today "in the track" and "required" are one property |
| From memory = an achievement | A sub-area required at Level 8 (`subAreas.ts:178`, owner 2026-12-11), with no steps | Take it out of the gates and lists; a mark on the piece |

### 5.3 One rule for all (proposal)
A step or sub-area is `core` or `optional` per track; the learner has a list of chosen topics.
- **Level:** optional content never enters supply, required keys, the round, the area level or the course level. A chosen optional sub-area has its own level, shown beside.
- **Workout:** chosen: up to 20 % of the time, as electives now. Not chosen: never.
- **By topic, By key, Skill map:** a group "Your choice". Not chosen: one line "Add". No empty ring and no zero.
- **Level test:** only if chosen, and last.
- **Insights:** minutes and own progress; never a weakness.
- **Switching off:** passes stay, the topic folds away.
- One picker, beside the tracks.

Code: `subAreas.ts`, `tracks.ts`, `keyState.ts`, `progressView.ts:503`, `keyMatrix.ts`, `testUnits.ts`, `levelBar.ts`, `subTree.ts`, `SkillMap.tsx`, `TrackPicker.tsx`. Size: 14-20 hours, with a mockup first.
Risk: low. Taking steps out can lower what a level needs; earned levels keep their high mark.
Regression test: for each track and level, a simulated learner reaches the same level with the topic off, on and played, and on and failed.

---

## 6. Part C: its 20 changes

Hours are agent work and my own estimate. "Risk" is for existing progress.

| # | Change | State | Decision it meets | Touches | Size | Risk | For the learner |
|---|---|---|---|---|---|---|---|
| 1 | One tempo engine | Built; missing: band floor, untimed take as record, transfer table | Fits tempo-is-density (12-14) and the engine model (12-18) | `tempo/` | 4-6 h | none | Fewer slow first takes |
| 2 | One chord ladder for all areas | Partly: Harmony has a teaching order | Levels were set by SPEC-HARMONY-ORDER (12-18), so moving them reopens it | `contentTier.ts`, `harmonyOrder.ts`, about 150 steps | 20-30 h | High: steps change level | Skills arrive in order |
| 3 | Targets rise everywhere | Partly: six families | None against it; changing a target changes what passes, so tell the owner | `gradeSpeeds.ts`, level data | 8-12 h | Medium | Harmony gets harder as it should |
| 4 | The jazz core | Missing, except rhythms in Solo piano; right-hand-only improvisation built, not merged | Fits 12-22 (left hand = Solo piano) | new steps, `soloPianoDrills.ts`, band | 25-40 h | none | The biggest musical gain in Jazz |
| 5 | Levels 0-1 repaired | Partly: block chords at Level 1 | `k-sharm-7, -8` and the Level 0 cadences wait for the owner (QUEUE.md) | data, 3-6 steps | 6-10 h | low | A beginner meets one chord first |
| 6 | Every gate as a test | Partly: touch, time and improvisation measures exist | none | `axisGrade.ts`, `touch.ts` | 15-20 h | low | Clearer feedback |
| 7 | Learned pieces in the workout | Built, not served | Wanted (12-14, 12-22) | `dailyAllocation.ts`, `keyMatrix.ts`, `pieceVariants.ts` | 8-12 h | none | His own pieces as material |
| 8 | Copyright audit | Built; four app-written tunes to decide | Fits 12-14 and 12-15 | 5 titles, 4 tunes | 1-2 h | none | - |
| 9 | Fresh pools | Partly: reading yes; ear and minor thin | "Stop hunting pieces" (12-14) is about repertoire, not fragments | `readWindows.ts`, `earExcerpts.ts`, songbook | 12-20 h | none | Real music by ear |
| 10 | Library tags, a shelf above 8, more pieces | Partly: a "beyond Level 8" idea exists for steps | **More pieces contradicts 2026-12-14** (keep the current list) | `schema.ts`, records | 6-8 h for tags | Moving pieces above 8 may touch learned ones | Honest levels |
| 11 | Passing numbers | **Contradicts**: 1 in 64 replaced by 95 % (12-23); "under 3 steps, not required" against D1 (12-15) and the minimum rule (12-20); keys rest on a wrong fact | as listed | sections 3 and 4 | - | - | - |
| 12 | "Learned" for a standard; memory steps | Standards: rules for the level exist (melody, improvisation, memory: `axisRank.ts:275`); memory for pieces changes per 12-23 | Fits | `subAreas.ts`, piece page | 4-6 h | low | A clear mark |
| 13 | Drift grows with silence; swing window by tempo | Half: the swing window moves above 140 (`touch.ts:658`); no drift rule found | none | `touch.ts` | 3-4 h | low | A fair result after silent bars |
| 14 | Calibration and input | Partly: MIDI, microphone, velocity range; no pedal type | none | settings, `analyze.ts:713` | 4-6 h | none | No step he cannot pass |
| 15 | Band from Level 2, with floors | Missing | none | band, `start.ts` | 8-12 h | none | Comping feels real |
| 16 | Tenths | Partly: a hand span setting exists, read by pieces only | none | about 12 steps | 4-6 h | none | Small hands can pass |
| 17 | Risk material | Not found | none | step data, `challenge.ts` | 3-4 h | none | Less strain |
| 18 | Steps that are really axes | Partly: the axes exist, the double steps too | Fits "no two layers" (11-30) | many steps | 15-25 h | High: item ids carry passes | Shorter lists |
| 19 | Misfiled steps | Not done; 8 arpeggio steps confirmed in Building | waits (QUEUE.md) | `subAreas.ts` | 3-5 h | Medium: a pass moves with its step | - |
| 20 | Map changes | Partly decided 12-23 | Fits | section 5 | 14-20 h | low | Choice |

Also against a decision: "learned at 0.85 x the mark" (owner 2026-12-13 and 12-14: at the target).

---

## 7. Part D: the two researches against each other

| Point | General research | Improvisation, revision 2 | The app today | What fits our decisions |
|---|---|---|---|---|
| Pass tempo, unbroken 8ths, L2-L8 | 66, 80, 100, 120, 144, 160, 176 | none at L2; then 68, 84, 108, 130, 144, 160 | stage tops 112, 126, 144, 160, 180, 200, 220 | Not decided. Both say ours are too high. I would take revision 2: inventing is harder than a scale |
| Short groups of 8ths | not separated | L2-L8: 76, 92, 112, 138, 164, 182, 204 | not separated | A useful distinction; whether our grader can tell a run from a group: not checked |
| Lowest tempo with a band | swing never under 80; ease the form | swing groups at 76 (L2), runs at 68 (L3) | the swing variation starts at 60 (`expr.ts:322`) | **Direct clash.** No recorded band floor. Ask |
| Rules in one take | 1 / 2 / 3, inside 1 / 2 / 3 / 4 axes | 1 / 2 / 3 | - | The same; confirmed 12-23 |
| Share a rule must reach | by level: 80 / 80 / 85 / 90 % | per rule, 50-90 % | per rule, 50-95 %, most 75 % | Revision 2: its shares are the starting values |
| "Almost" | each measure within 1.5 x its limit, at most two over | weakest rule within 10 points, or timing alone | 1.5 x the limit | The general one is close to our code; one verdict engine |
| Notes outside the scale | not counted | marked, not failing | - | Decided 12-23: a frame, with a floor of about 70 % |
| Opening tempo | best related record, 50-90 % | 80 % of target, or evidence | 80 % or evidence | The same in practice |
| Opening the next step | on a pass, or a probe take | one clean take at the opening tempo | by level | Open. It does not touch passing |
| Passing a step | 3 of 4 takes over 2 sessions | our pass rule | 2 cold in 2 sessions | Revision 2: pass rules are frozen (12-09) |
| Swing | a full-click swing step at Time Level 1, so form 1c may swing | 1c straight, swing from Level 2 | 1c swings; Time starts at 2 | Revision 2 needs no new step |
| Triplets | Time Level 3, switching at 4 | Level 3, switching inside a phrase at 5 | switching (`k-rhythm-12`) at 6 | They agree in order; both want our Time step earlier |
| Left hand on the line | alone 3, octave 4, 6th and 10th 7 | the same; octaves over changes 6 | alone 3, octave 4, 6th and 10th **5** | The same, accepted 12-23. Code to change: `variationAxes.ts:238` |
| Left hand as harmony | Solo piano, from Level 3 | Solo piano | in the stages until the new branch merges | The same; owner 12-22 |
| Keys | two levels behind Technique | 2; 3; 3; 3; 5; 7; 9; 12; 12 | required 1, 3, 3, 3, 10, 13, 18, 24, 24 | Close at 0-3; revision 2 is lighter from Level 4. Belongs to the key question |
| Classical learners | Levels 0-3 as a choice | not treated | jazz only | General: approved 12-23 |
| Timing | adds a floor in ms | the plain shares | section 3 | The floor is approved |

---

## 8. Not checked
Original prints and syllabi; the database (inputs, pedals, takes that would turn clean); `k-pop-6` note by note; the rest of the voicing steps called mislabelled; whether a screen grades with a stale tier; the Styles card on screen; its level-by-level proposals for single steps not named here (judgements, not claims about our code).

`ledger-verdicts.csv` beside this file: 123 ledger lines with a verdict. TRUE = the claim about our app is right, also when the thing is not built; the note says so.
