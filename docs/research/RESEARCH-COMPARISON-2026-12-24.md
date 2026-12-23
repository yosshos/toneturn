# The two piano researches, compared and turned into build packages

Doc status: input for one unified spec (2026-12-24). Every line of both researches is sorted in `docs/research/ledger/ledger.csv`; ids below are its ids. No app code was changed.
"The piano research" = PIANO-ORDER-FABLE-2026-12-23.md (ids P…). "The improvisation research" = IMPROV-PATH-FABLE-REV2-2026-12-23.md (ids I…). Owner decisions stand above both.

## 1. Summary

### Counts
Before: 3,514 lines, 3,250 unsorted. Now: 3,555 lines, 0 unsorted (6 lines were added on 12-24 by the data comparison, ids XD01 to XD06).

| Area (round) | Lines | todo | question | built | rejected | info |
|---|---|---|---|---|---|---|
| Engines and rules (Round 1) | 478 | 59 | 0 | 90 | 3 | 326 |
| Technique (2) | 432 | 93 | 0 | 61 | 0 | 278 |
| Touch (3) | 301 | 46 | 0 | 51 | 0 | 204 |
| Time (4) | 221 | 35 | 0 | 35 | 1 | 150 |
| Harmony (5) | 290 | 55 | 0 | 76 | 2 | 157 |
| Comping (6) | 140 | 35 | 0 | 15 | 2 | 88 |
| Solo piano (7) | 247 | 45 | 0 | 71 | 0 | 131 |
| By ear (8) | 167 | 24 | 0 | 27 | 0 | 116 |
| Reading (9) | 141 | 20 | 0 | 17 | 3 | 101 |
| Repertoire (10) | 168 | 25 | 1 | 24 | 0 | 118 |
| The map (11) | 85 | 4 | 0 | 4 | 1 | 76 |
| Six learners, final table, open questions (12) | 229 | 26 | 6 | 14 | 9 | 174 |
| Improvisation research | 615 | 250 | 1 | 108 | 6 | 250 |
| Added prose lines | 41 | 16 | 0 | 10 | 2 | 13 |
| **All** | 3555 | 732 | 8 | 604 | 29 | 2182 |

- **built** is new: the thing is in the code, nobody has seen it work. It never counts as done. **done is 0**: nothing was played or watched in this work.
- **info** (2182 lines) holds no requirement of its own: 1418 of them repeat another line and name it; the rest are sources, evidence, worked examples and headings.
- 35 requirements were written as running text and had no line. They have one now (ids XP and XI). Six more lines (XD01 to XD06) came from the data comparison of 12-24: five differences found by data and the four app-written tunes the owner decided to replace.
- Three questions left the list on 12-24 because the owner had already answered them on 12-23 (09:45): the slowest swing (`XP2997` is now a todo line), the key rule (`P12-2069ccbf` is now a rejected line: the research numbers are not applied) and the four app-written tunes (`XD06`).

### The ten most valuable gaps, in order
| # | Gap | What the learner gains | Size (agent hours, estimate) | Needs first |
|---|---|---|---|---|
| 1 | **Learned pieces never reach the workout.** The engine for "your piece, right hand louder" is built; only the page of a finished piece offers it. `P01-9409c38e` [PIECES] | His own music carries Touch and Time; the thin Touch levels get material | 8-12 | nothing |
| 2 | **Playing a solo over your own left-hand shells starts at Level 7-8.** It should start at Level 3. `P07-b7c23929` `P07-e82d75eb` [SOLO-NEW, SOLO-LV] | The most ordinary jazz piano texture from the first months | 12-18 | the chord-ladder answer for the level moves only |
| 3 | **No swing comping below Level 5, no soloist to comp for, a click instead of a band.** `P06-22a4f026` `P06-a00ce1d5` `XP2830` [COMP-NEW] | Comping feels like accompanying | 16-24 | the answer on the soloist's line (the slowest swing is decided: from 60) |
| 4 | **Speed targets do not follow the level.** Arpeggios, chord changes, reading and Touch have flat or falling targets; more than 40 steps ask up to 2.7 times the level speed. `P01-6968ad84` `P01-4f43e4d7` `P05-e167d9c7` `P09-ce82f948` `P03-e24885f1` `P02-01c22356` [SPEED] | Targets rise with the level, and none is out of reach. Data 12-24: 23 chord rows, 11 Touch rows, 6 bass rows and 3 chord-melody rows differ from the level's speed | 11-15 | nothing; tell the owner that pass targets move |
| 5 | **Levels 0 and 1 have holes.** No single chord before a four-chord cadence, no two-notes-to-a-beat step, no hands taking turns, finger-isolation work too early. `P05-3c857553` `P05-621c68ac` `P04-6730d3b1` `P04-9c6a8b47` `P02-4cde39ed` `P02-5b0433a2` [HARM-NEW, TIME-NEW, TIME-LD, TECH-LV] | A beginner meets one new thing at a time | 10-14 | nothing |
| 6 | **The improvisation path is not a path.** Stages exist; the steps between them, one graded rule at a time, do not. Four engine points are approved and not built. `I00-5dfff311` `I00-495807fb` `I00-cbb861c3` `I00-e19b6da5` [IMP-ENG, then IMP-RULE, IMP-A, IMP-B, IMP-C] | A player who never improvised can start, and never waits for a tempo | 45-60 for all, 20-25 for the engine and Levels 0-2 | the answer on improvised speed |
| 7 | **Optional topics.** Church modes for classical learners, improvisation 0-3 for them, memory as an achievement: all approved, none possible in code. `P12-67638e83` `P12-818b0119` `P12-d20279c9` [TRACKS] | Nobody is held back by a topic outside his music | 16-22 | a mockup |
| 8 | **Limits that measure the wrong thing.** The approved timing floor is not in; hands-together and chord limits are stricter than the research asks, most of all for beginners; silence in the click has a flat limit. `P01-74d0ddf8` `P01-90722eb3` `P05-ca64d0c7` `P04-25e9df59` [MEASURE, GATES] | Fair results, above all at Levels 0-3 and after silent bars | 4-6, then 12-18 | nothing for the floor; data for the Touch limits |
| 9 | **One chord ladder.** The same voicing is built, connected, comped and heard at levels that do not agree. `P12-8604b530` `P05-808016d1` `P05-2b01d840` [HARM-LV, COMP-LV, SOLO-LV] | Skills arrive in order in every area | 27-39 | the owner's yes |
| 10 | **Nothing protects the hands.** No cap on octaves, tremolo or held-finger work, and tenths a small hand can not play. `P01-8da65149` `P12-d5e46281` [SAFETY] | No strain, and no step he can not pass | 6-9 | nothing |

Close behind: slow steps and the swing step at Time Level 1 `P04-cfd79224` `P04-2502354f`, the lead sheet at sight `P09-46be97ca`, the by-ear item table `P08-aeec031c`, the block order of a session `XP464`.

### Where the two researches disagree
| Point | Piano research | Improvisation research | Code today | Take |
|---|---|---|---|---|
| Speed of unbroken improvised eighths, Levels 2-8 | 66, 80, 100, 120, 144, 160, 176 `P01-99fface5` `P12-eca666e6` | none, 68, 84, 108, 130, 144, 160; groups of four up to 204 `I00-e4125019` | stage tops 112 to 220 | **Improvisation research**; ask the owner |
| Slowest swing with a band | never under 80 `XP2997` | groups 60 > 76 at Level 2 `I00-841e3dfc` | variation from 60, stage 2a from 80 | **decided by the owner 12-23 (09:45): from 60, a slow blues in triplets from 50**; the floor is a todo line |
| Swing at Level 1 | yes, with every click `P04-2502354f` | straight; swing from Level 2 `I00-16e91f4a` | stage 1c swings, Time has no such step | both: build the Time step; 1c straight until it is passed |
| Share a rule needs | by level, 80 to 90 % `P01-9cc3a32a` `P12-2caf2855` | per rule, 50 to 95 % `I00-06e55eb6` | per rule, mostly 75-90 % | **Improvisation research** as starting values (owner) |
| "Almost" | within 1.5 times the limit, at most two measures `XP177` | within 10 points of the share `I00-2af84048` | within 1.5 times | keep ours: one verdict rule (owner 12-23) |
| Passing an improvisation step | 3 of 4 takes over 2 sessions `P12-ec258b87` | our pass rule `I00-602fb744` | two cold takes | keep ours: frozen (owner 12-09) |
| Opening the next step | after a pass or a probe `XP154` | one clean take at the opening tempo `I00-afb56cb8` | by level | **Improvisation research**; it opens, it does not pass |
| Notes outside the shown scale | not counted `P01-185470e2` | marked, not failing `I00-495807fb` | "inside" is graded nearly everywhere | decided: a frame with a floor of about 70 % |
| Dorian and Mixolydian | Level 1, because our stage 1a uses them `P02-27c3e2a1` `P02-2db68bb8` | Level 3 `I00-7ebe6f71` | Technique Levels 3-4, stage 1a at Level 1 | Level 2 for the scales; the Level 1 step loses its reason once the path starts on five notes of C |
| Keys for improvisation | two levels behind Technique `P01-3b2d71a7` | 2, 3, 3, 3, 5, 7, 9, 12, 12 `I00-4f9202f1` | required 1, 3, 3, 3, 10, 13, 18, 24, 24 | the key rule stays (every key of the level); final after the Technique proposal |

### Questions for the owner
Eight questions are really open. Each is in plain words, with a recommendation and what it changes for the learner. The spec can be written on the recommendations; nothing that rests on 1, 2 or 3 is built before he answers.

1. **One order for chords in all areas.** `P12-8604b530` Today the same chord type can be built in Harmony at one level, played as a comping pattern at another and used in a solo at a third, so a learner can be asked to use a chord before he has learned to build it. May about 150 exercises (harmony, comping, solo piano) change level, once, so that a chord is always built before it is used? You ordered today's levels on 18 December. *Recommendation: yes, once. Every pass stays, and nobody's level drops.* **For the learner:** an exercise shows at the level where its chord has been learned; some move one or two levels in the list, and nothing already passed is lost.
2. **How fast must improvised eighth notes be to pass?** `I00-e4125019` The two researches disagree (piano research: 66 at Level 2 up to 176 at Level 8; improvisation research: 68 at Level 3 up to 160, and up to 204 for groups of four notes). Our stages today end at 112 to 220. *Recommendation: 68 at Level 3 up to 160 at Level 8, always slower than the scales of that level, and no upper limit for anyone who wants to go faster.* **For the learner:** an improvisation step never asks him to improvise faster than he plays the scale, so he is not held back by speed alone; the passing mark of the top stages comes down.
3. **A soloist while you comp.** `P12-c6006f5e` When you play comping, the app needs a soloist to accompany. May the app put a short solo together by a fixed rule from licks that are already in the app (nothing newly composed), or must it only play public-domain melodies? *Recommendation: yes, from existing licks only; it is not a composed tune.* **For the learner:** comping from Level 2 has a real melody to follow instead of a bare click.
4. **Real Level 8 études.** `P10-bbee3c9a` On 14 December you said to stop hunting for pieces and fill gaps with études; on 18 December the Études area was set to fill from public-domain Czerny, Burgmüller and Heller. The research found that none of the six études we call Level 8 is really that hard. May we add four real Level 8 études (public domain, every note checked) and nothing else for now? *Recommendation: yes, only these four.* **For the learner:** the top level has études of the right difficulty, and Level 8 can be earned honestly.
5. **Three movements of one sonata.** `P12-d6b95210` Today the three movements of one sonata count as three different pieces for a level. Should they count as one? *Recommendation: yes, one per work from now on; what is already learned stays learned.* **For the learner:** a level can no longer be filled with three movements of the same work, so he meets more different music.
6. **Barry Harris as a strand you choose.** `P12-a949665f` About 45 harmony steps are Barry Harris material. May it be a strand the learner chooses, taking at most a third of his harmony time and never the only way to pass a level? *Recommendation: yes; nothing is deleted.* **For the learner:** a classical player or a plain jazz player is never forced through it; whoever likes it gets it first.
7. **Jazz learners above Level 6.** `P12-7fa5aad7` For a learner who plays only jazz: are four-octave scales, scales a third or a sixth apart, double thirds and octave scales optional above Level 6? *Recommendation: yes, once the screen can show an exercise as optional (the research itself is not sure).* **For the learner:** a jazz player can finish Levels 7-8 without finger exercises that jazz rarely uses.
8. **Classical left hand.** `P12-1548e84a` In classical music "bass" and "left-hand harmony" are one skill. Make them one topic instead of two? *Recommendation: not now; it changes what a level asks and gains little until more left-hand exercises exist.* **For the learner:** nothing changes now.

**Already decided, and removed from the list on 12-24** (owner 2026-12-23, 09:45): the slowest swing with a band (from 60; a slow blues in triplets from 50; `XP2997` is a todo line for the floor); the four tunes written for the app (replace with public-domain ones; `XD06`); the key rule (a pass in every key of the level; approved in principle, final after the Technique proposal; `P12-2069ccbf`). Every other question was checked against the owner's memory folder; none of the eight is answered there.

---

## 2. How sure this is
- Both researches were read in full, line by line, in their sections. The first sorting was done from the code read, not run. On 12-24 the weakest part was replaced by data: a read-only script (`docs/research/ledger/export-steps.ts`) asks the app's own generator for every piano step (level, keys and keys required, tempo and notes a second, hands, range, rhythm values) and a second (`export-edges.ts`) asks the offer gate's own edge list. No app code was changed and no test, build, browser or database was used.
- **"built" for an exercise** means: it is in the app's list of exercises at the level the row asks. **226 of these lines were compared by data on 12-24** (level, tempo or speed, hands, keys, length, meter, the step's title): **85 match in everything the row asks and the export can show, 76 differ** (each names what the row asks and what the app does today, and points to the todo line that covers it) **and 65 could be compared only in part** (the by-ear calls are generated fresh at every take and the chord sets of Harmonize a melody sit inside the rule generator: the export shows one sample, so note counts, hearings and chord sets were not compared). The other 377 built lines rest on the code named in the line (usually its header and constants).
- **The ten biggest differences found by data:** (1) classical chord changes are 0.63 a second at every level from 2 to 8, the research asks 0.6 rising to 1.5 (23 rows, `P05-e167d9c7`); (2) Touch limits are one flat table, the research asks limits that rise with the level (22 rows, `P03-51290454`); (3) Touch speed is 2.5 notes a second from Level 3 to 6, the research asks 2.0 up to 4.8 (11 rows, `P03-e24885f1`); (4) the bass targets are not the asked ones (60 > 112 at Level 0 against 60 > 80; 80 > 130 at Level 6 against 120 > 160; 6 rows, `P07-872450a4`); (5) reading lengths: 6 bars at Level 1 (asked 4), 8 at Level 2 (asked 4), 8 at the Level 6 quick study (asked 16), 4 for the Level 8 ornaments (asked 12-16), 8 for the Level 8 quick study (asked 16-24), and no 3/4 or 6/8 before Level 6 (7 rows, `P09-08ca1b3d`); (6) chord melody: the melody-note rate is 0.83 to 1.87 a second where the research asks 0.9, 1.0, 1.2 and 1.33 (3 rows, `P07-65cf20d8`); (7) Pulse 0.1 is 3/4 only; the research asks 4/4 and 2/4 (`XD01`); (8) swing 8ths on a scale target 140 where the research asks 96 (`XD02`), and there is no swing form of syncopation (`XD03`); (9) stride at Level 8 stops at 78-118 where 144 is asked (`XD04`), and gospel and Afro-Cuban comping targets are lower than asked (`XD05`); (10) the pedal window is fixed, the research asks one that narrows (5 rows, `P03-cef537e6`).
- **The `P01-b8be907f` group (which topic opens which, 14 lines) was checked on 12-24 against the offer gate's real list of 1,302 edges** (direct edges and chains): for 11 of the 14 the gate holds no edge into the target at all that could carry the asked prerequisite; for 3 (`P01-500bd8fc`, `P01-53d2f9e6`, `P01-d19aa9d3`) it holds other edges into the target ("needs" edges to Harmony steps) but not the asked one. The default chain only links a level to the one before it in the same family, so rows 10 and 11 (Pulse before Subdivision, Subdivision before Odd meters, all in one family but in the opposite list order) are not enforced either. All 14 stay todo, now with their real state.
- **"not found"** todo lines (11 had one, besides the 14 edges) were searched again by behaviour, not by name. Result: `P07-7c80bd25` (free-time ballad) is in the code as asked and is now built; `XP154` exists in a close form (`TOO_EASY` is 1.2 times the target, the research asks 1.15 and two passes in a row); `P01-9bd653bf` is confirmed missing (the arc headroom is only a shadow); `P01-bb2b32c9`, `P04-03e4d81f`, `P04-47adb7cb`, `P05-290cdebc`, `P02-23d4a5c2` and `P01-32cf26df` were searched under several behaviour words and are still missing; `P12-b6d88e0b`, `I00-043831f9` and `XP464` were searched by behaviour and not found, and not read further. Nothing was found to exist except the first.
- Hours are my estimates, partly from the code check of 12-23. They are not measured.
- Almost every limit and share in both researches is their authors' own judgement, and they say so. They are starting values.

## 3. The comparison in full

### 3.1 Where they agree
| Point | Piano | Improvisation | Code today |
|---|---|---|---|
| Rules in one take: 1, 2, 3 by level | `P01-8edfa961` `P01-6e847445` | `I00-5dfff311` | true for added rules; the stages carry two or three of their own, even at Level 0 |
| A new thing comes alone | `P01-5b36696b` | `I00-5dfff311` | yes for variations |
| Left hand on the line: alone 3, octaves 4, 6ths and 10ths 7 | `P12-9a70c393` | `I00-ea18f56d` `I00-e19b6da5` `I00-db3e0a02` | 3, 4 (over any chords), 5 |
| Any other left-hand role is Solo piano | `P12-01d9d279` `P11-6c117e62` | `I00-3f173fa4` `I00-f45edef8` | yes since 12-23, except the rule card "left-hand shells" |
| Opening tempo: 80 % of the target, or evidence | `P01-a39613b2` `P01-98014d3e` | `I00-e8f5be87` | the same, with fewer kinds of evidence |
| No upper limit for the climb | `P01-22f1f86b` | `I00-3fb62122` | yes |
| No graded melody, nothing composed by a model | `P12-8baa16f9` `P12-010b66fe` | `I00-c87ea8b4` | yes |
| Eighth notes need a Time step at Level 1 | `P04-6730d3b1` | `I00-be5989e1` `I00-fbcf51f6` | Time · Subdivision starts at Level 2 |
| Triplets against eighths in turn: Time Level 4, not 6 | `P04-03b20b74` | `I00-70b6953a` `I00-698c16a1` | Level 6 (k-rhythm-12) |
| The blues scale before the blues: Level 2 | `P02-de796243` | `I00-d40e4cd8` | Level 3 |
| Written jazz lines are over their level's speed | `P01-5b75a9f8` | `I00-e3a06caf` | k-hlfast-1 to -4 ask 8.0-8.7 against 5.9 |
| Altered scale: Level 6 | `P02-63a179b4` | `I00-ce0e6a23` | an extra rule from Level 5 (owner 12-21): keep |
| Barry Harris's half-step rule after the bebop scale | `P02-755ce64d` | `I00-a7649beb` `I00-8929d1fd` | scale at Level 5, rule card from its stages |
| Weakest of Lines and Vocabulary sets the level | `P01-5c29ee55` | `I00-5e27e83c` | yes |

### 3.2 Where they differ, beyond the summary table
| Point | Piano | Improvisation | Better supported, and what to take |
|---|---|---|---|
| The half step into a note | from Level 3, into the first note of every scale shape `P02-c0699e1a` | Level 2 into two notes only, every chord tone from Level 4 `I00-2887aa63` | Both can stand: exercises at 3, improvising at 2 (small form) and 4 |
| Playing behind the beat | from Level 6 `P04-b77b6812` or 5 `P01-c032514a` | centre at 4, behind at 5 `I00-373049b5` | The owner set Level 4. Keep |
| Trading fours | copying a call: By ear, from Level 3 `P08-01dcd54a` | answering the band with your own four bars, Level 8 `I00-b2eb402e` | Two different skills. The first is new and good. The second stays beyond Level 8 (owner, Q18) |
| Rhythm-changes and standards | levels of 13 tunes checked against the chord ladder `P10-b5c39aae` | uses the tunes where our stages have them `I00-464b75f6` | Piano research, after the chord-ladder answer |
| Licks above Level 4 | asks for them `P08-5de40782` | uses licks at every level, including four of your own `I00-7fcc4fdd` | The own-licks step needs no source; new ready-made licks need a verified one |
| Meaning of our rule ids | does not look | guessed six meanings `I00-709554de` | Checked in the code: four of six guesses are wrong; "7th to 3rd" needs a new rule `I00-c3e187ba` |
| How a phrase ends | not defined | two beats of silence `XI263` | One beat in code. Decide once for all phrase rules |

### 3.3 Where only one speaks
- **Only the piano research:** all of Technique, Touch, Time, Harmony, Comping, Solo piano, By ear, Reading and Repertoire; the session's shape; protection of the hands; the level test's probes; calibration of the instrument.
- **Only the improvisation research:** the 72 line steps and 36 vocabulary steps; what is counted for each rule and its share; the light form of a rule for the easier take `I00-9dfa9180`; rules where speed does not matter `I00-043831f9`; the links to Free play `I00-33c54195`.

### 3.4 Against the owner's decisions
**Approved by him and not in the code yet** (build first, no question left): timing floor `P01-74d0ddf8`; church modes optional `P12-67638e83`; improvisation 0-3 open to classical learners `P12-818b0119`; memory as an achievement `P12-d20279c9`; the scale as a frame `I00-495807fb`; the step's rule repeats at Levels 0-2 `I00-cbb861c3`; 1 / 2 / 3 rules `I00-5dfff311`; octaves on five notes first `I00-e19b6da5`; 6ths and 10ths at Level 7 `P12-9a70c393`.
**Decided and already in the code:** 95 % of the notes everywhere, one error count (SPEC-TAKE-VERDICT) `P12-30ff8522`.

**Rejected lines, each with who and why:**
| Lines | Why | Who |
|---|---|---|
| `P01-7a6abce4` | ruled by the 95 % of the written notes in every module (SPEC-TAKE-VERDICT) | owner 2026-12-23 |
| `P01-c032514a` | the axis opens at Level 4; the research suggests 5 for improvisation and harmony | owner 2026-12-14 (time feel from Level 4) |
| `P01-40ccca28` | 95 % of the written notes in every module replaces "one slip per 64 notes" | owner 2026-12-23 |
| `P04-cadc8502` | 5:4, 5:3, 7:4 and metric modulation stay beyond Level 8: no board asks them at any grade | owner 2026-12-11 (CALIBRATION-PIANO-GRADES) |
| `P05-f7d62a8a` | the research read a fault of our text export: the steps it names are stored as two hands (10 of 21 checked) | checked against the code 2026-12-23 |
| `P05-a861877d` | the same export fault; stored as two hands | checked against the code 2026-12-23 |
| `P06-85e911ab` `P06-79abb91c` `P11-2fd375db` `P12-8109898b` | none is tagged for both tracks: a fault of our text export | checked against the code 2026-12-23 |
| `P09-33b90a30` | bars, look, position and features exist in the reading code; our export did not show them | checked against the code 2026-12-23 |
| `P09-e15ba7d8` | marks are asked and graded at sight | checked against the code 2026-12-23 |
| `P09-d9f73084` | library excerpts first, then the rule-based generator | checked against the code 2026-12-23 |
| `P12-30ff8522` | answered: 95 % of the written notes, everywhere | owner 2026-12-23 |
| `P12-779c529c` | By ear and Reading are measured like scales since 12-12; the key-free pool already asks more than 6 of 8 | owner 2026-12-12 |
| `P12-cf45a3d6` | a sub-area without a pass blocks its level (12-15) and an area is its weakest sub-area (12-20); a level with fewer exercises already asks fewer | owner 2026-12-15 and 2026-12-20 |
| `P12-cc70b7a3` | learned = the whole piece at its target tempo, once | owner 2026-12-13 and 2026-12-14 |
| `P12-afd354e3` | a session opens with a warm-up take under last time's tempo; the take after it is the one that counts | owner 2026-12-18 (SPEC-WARMUP) |
| `P12-5be6a9d7` | an extra hearing makes the take practice, not a measuring take; 3 hearings at Levels 0-1, 2 above | owner 2026-12-12 (AUDIT-BY-EAR Q4) |
| `P12-ec258b87` | the pass rule is frozen: two cold takes in two sessions | owner 2026-12-09 |
| `I00-8e7b4e61` `I00-ddfe0a24` `I00-b2eb402e` `I00-dcab9aa8` `I00-97fd95d3` | trading fours stays beyond Level 8 | owner 2026-12-14 (Q18) |
| `I00-2af84048` | one verdict rule for the app: almost = within 1.5 times the limit | owner 2026-12-23 (SPEC-TAKE-VERDICT) |
| `XP177` | clean and almost come from the one verdict rule; no "at most two outside" clause | owner 2026-12-23 (SPEC-TAKE-VERDICT) |
| `XP296` | the level test has its own order: Reading first, ear after two technique units | owner 2026-12-21 |

### 3.5 Against the code: what the researches got wrong about our app
| Claim | Fact |
|---|---|
| Harmony asks two keys `P01-b005d2d5` | It asks every key of the level's set |
| 55 comping steps are tagged for both tracks `P06-85e911ab` | None. A fault of our text export |
| Two-hand voicings are tagged left hand `P05-f7d62a8a` | Stored as two hands (10 of 21 checked). The same export fault |
| Reading has no length, look, marks or source `P09-33b90a30` | All exist |
| Protected melodies may stand behind 581 variants `P07-61e4d320` | All 33 tunes are public domain in the US by our records |
| "Learned" is undefined for a standard `P10-b6b5da44` | Defined since 12-15: one whole run in a role, both directions |
| Who plays the melody is missing in Harmonize `XP3245` | The app plays it first, then the learner (owner 12-16) |
| Memory has nothing `P10-96e106c0` | A piece by heart exists; only the shorter and later forms are missing |
| Our tempo steps are far from its rule `P01-e7dd9f1b` | The same curve within half a point |

---

## 4. Build packages
One spec can be written from these. "P" changes what passes, "L" moves levels, "R" touches content rights. Hours are estimates.

| Package | What | Lines | Hours | Changes | Needs first |
|---|---|---|---|---|---|
| **MEASURE** | Timing floor, hands and chords together by level, one timing factor per kind of exercise | 6 | 4-6 | P | - |
| **TEMPO** | Opening tempo: transfer between exercises, open at the target on strong evidence, the free take as a record, fade with time, a floor for grooves (the swing floor is decided: 60) | 8 | 5-8 | - | - |
| **SPEED** | One load cap and rising targets everywhere | 25 | 11-15 | P | one complexity table |
| **GATES** | Touch, pedal, drift, entries, swing window and input type as tests with limits by level | 9 | 12-18 | P | CALIB for the values |
| **PASS** | Band takes, a core step in Comping, the round's draw, the level test's picks | 5 | 6-9 | P | COMP-NEW for the band |
| **TRACKS** | Optional topics, style strands, credit between areas, what a level means on screen | 18 | 16-22 | L | mockup; questions 6-8 |
| **SELECT** | Order and shares inside a session, new steps, leaving a stuck item, the weaker hand | 12 | 8-12 | - | run the engine sweeps |
| **LADDER** | Which topic opens which, as data of the one offer gate | 16 | 6-8 | - | nothing: the check is done (14 edges missing; 3 with other edges) |
| **VARY** | Missing variation axes: slur groups, pedal, start degree, comping rhythm; good pairs | 8 | 8-10 | P (one line) | - |
| **PIECES** | Learned pieces inside the workout, By topic and By key | 11 | 8-12 | - | - |
| **SAFETY** | Caps on risky material, tenths with a smaller form, posture, fingering | 4 | 6-9 | - | - |
| **TECH-LV** | Technique: levels, tracks aside, and merged doubles | 66 | 10-14 | L | passes move with their step |
| **TECH-NEW** | Technique: 16 new steps and the missing hand forms | 18 | 8-12 | - | - |
| **TOUCH-LD** | Touch: levels and merged doubles | 20 | 5-7 | L | TECH-LV |
| **TOUCH-NEW** | Touch: 21 new steps, 11 must-have | 21 | 14-20 | - | GATES (note tags) |
| **TIME-LD** | Time: levels and splits (4/4 and 2/4 in Pulse 0.1, swing syncopation) | 17 | 5-7 | L | - |
| **TIME-NEW** | Time: 16 new steps, 10 must-have | 16 | 10-14 | - | GATES for drift and entries |
| **HARM-LV** | The voicing and progression ladders as data; moves, merges, wrong areas | 41 | 14-20 | L | question 1 |
| **HARM-NEW** | First triads, I-V-I, V7, diminished, figured bass, turnaround; numerals and figures on screen | 9 | 7-9 | - | - |
| **COMP-LV** | Comping: levels, the band as a variant | 23 | 5-7 | L | question 1 |
| **COMP-NEW** | Swing comping from Level 2, nine rules, the soloist, the band | 9 | 16-24 | P, R | question 3 |
| **SOLO-LV** | Solo piano and Chord melody: levels, layers, merges | 25 | 10-15 | L | question 1 |
| **SOLO-NEW** | Shells under a solo, walking by rule, classical cells, harmonizing at a fixed pulse | 8 | 14-20 | - | TEMPO (floor) |
| **EAR** | By ear: item table, fixed tempo, trading, first chords, transposition | 21 | 14-18 | L | POOL |
| **READ** | Reading: levels by features, lead sheet at sight, quick study | 21 | 10-14 | L | POOL |
| **POOL** | Pools of real melodies, licks above Level 4, two renamings | 5 | 12-20 | R | nothing written by a model |
| **REP-LIB** | Library tags, the shelf above Level 8, levels of pieces, the 11 old steps, the four app-written tunes replaced | 12 | 9-13 | L, R | questions 4 and 5 |
| **REP-STD** | Standards: levels, doubles, more changes at 7-8; memory forms | 16 | 6-9 | L | question 1 for the levels |
| **IMP-ENG** | Improvisation engine: frame, rule count, what repeats, opening the next step, keys, hands | 13 | 10-14 | P | question 2 |
| **IMP-RULE** | Rule table: one home and share per rule, 24 new or changed rules, doubles merged | 28 | 10-14 | P | IMP-ENG |
| **IMP-VOC** | Vocabulary: words, cells, own licks | 13 | 5-7 | R | existing licks or a verified source |
| **IMP-A** | Lines, Levels 0-2: 24 steps | 64 | 8-10 | P, L | IMP-ENG, IMP-RULE, TIME-NEW |
| **IMP-B** | Lines, Levels 3-5: 24 steps | 67 | 8-10 | P, L | IMP-A |
| **IMP-C** | Lines, Levels 6-8: 24 steps | 63 | 8-10 | P, L | IMP-B |
| **CALIB** | Reports from real takes that set the guessed numbers | 15 | 6-9 | - | learners' data; read-only |

**A sensible order.**
1. No question needed: MEASURE (the approved floor first), PIECES, SAFETY, HARM-NEW, TIME-NEW and TIME-LD, TEMPO, SPEED.
2. With a mockup: TRACKS. With the speed answer: IMP-ENG, IMP-RULE, IMP-A.
3. After the chord-ladder answer, together, in one move of levels: HARM-LV, COMP-LV, SOLO-LV; TECH-LV can go with them. Then SOLO-NEW and COMP-NEW.
4. After those: GATES (limits from data where possible), TOUCH, EAR, READ, POOL, IMP-B, IMP-C, IMP-VOC, REP-LIB, REP-STD, SELECT, LADDER, VARY, PASS.
CALIB can start at any time and helps all of them.

Rules for whoever builds a package: check each "not found" line in the code first; item ids carry passes, so a merged or moved step keeps them; no learner's level goes down; no line becomes `done` without code, a test and how it was seen.

## 5. Every todo line, by package
Each line: id, what is missing, then the start of the research's own text. Full text and code paths are in the ledger.

### MEASURE (6): Timing floor, hands and chords together by level, one timing factor per kind of exercise

- `P01-90722eb3` **main** hands together by level: 60 / 45 / 35 / 30 ms. Today 30 / 25 / 20 ms by tempo band: STRICTER than the research asks. Changes what a pass asks — H hands together median gap between notes meant to sound together 60 / 45 / 35 / 30 ms
- `P01-74d0ddf8` **main** timing floor 25 / 20 / 15 / 12 ms by level band: APPROVED by the owner. Today 12 ms at every level, and a 45 ms ceiling that makes Levels 0-1 stricter than 12 % (decide with it). Changes a pass rule — Timing floor in milliseconds. Reason: 5.5 % of the gap at 5.9 notes/second is 9 ms. Trained pianists' …
- `P03-9c1d68e3` in Balance steps the hands may be up to 50 ms apart: the louder voice sounds early by nature (Goebl 2001). Today the ordinary limit — Hands together in Balance steps, ms - 60 50 50 50 50 50 50 50
- `P05-ca64d0c7` the notes of one chord together within 60 / 45 / 35 / 30 ms by level. Today 25 ms (median) and 30 ms (a chord counts as rolled) at every level: stricter than the research asks, most of all at Levels 0-3. Changes what a pass asks — Notes of one chord within, ms 60 60 45 45 35 35 30 30 30
- `P06-df12b22b` a comping take is timed against the band at the level's own share (12 / 9 / 7 / 5.5 %); how it is timed today with a band was not compared (read only) — Timing against the band - 12 % 9 % 9 % 7 % 7 % 5.5 % 5.5 % 5.5 %
- `P12-b6d88e0b` **main** the timing limit has one factor per kind of exercise: 1.5 for chords, touch and by ear, 2 at sight, 1 elsewhere. Not found: every kind uses the same share. Loosens a limit — Three timing multipliers. 1 (lines, grooves, time), 1.5 (chords, touch, ear, chord melody), 2 (sight). Each …

### TEMPO (8): Opening tempo: transfer between exercises, open at the target on strong evidence, the free take as a record, fade with time, a floor for grooves

- `P01-a39613b2` with evidence at 115 % of the target or more, open AT the target as a check take; today a new item opens at 80 % of the target at most (own record x 0.9) — If `E >= 1.15 x target`: no untimed take; open AT the target as a check take ("too easy" path, below).
- `P01-77c79a50` skip the free-time takes only on a real record at 80 % of the target or more; the free take's own pace becomes the first record (pieces have it, drills do not) — `untimed_first` is skipped when `E >= 0.8 x target` (the material is not new to these hands), but only when E …
- `P01-1ce6e623` **main** of the band floor: a groove never slower than its style's floor; when the learner is far below it, an easier form, not a slower groove. No floor in code (swing variation alone: 60). The two researches clash on swing, see the question on the lowest swing tempo — Band material: never below `bpm_floor`. If the floor is more than 25 % above E, the engine opens the EASIER …
- `P01-98014d3e` **main** of the transfer table: near key / far key, same family, one hand to two, right to left, new voicing. Today three factors: own record 0.9, any other key 0.85, similar line 0.7 (tempo/start.ts) — Same step, related key (same fingering group, or within two accidentals) 0.90
- `P01-9bd653bf` a faster re-climb far below the learner's own best (x 1.5), a slower one above it. The brake near the best exists; the fast re-climb was not found (read only, unsure) — `h` (headroom): 1.5 below 85 % of the learner's best on this record (a fast re-climb), 1.0 up to the best, …
- `P01-1c9a57e5` the fade of a record with time: a little after a day, more after a week and a month, half for passed steps. Today 10 % under on every return, no more for 14 days, then 10 % per doubling (reached.ts). Values wait for data — After a day / week / month / three months 3 % / 9 % / 15 % / 20 % under the last clean tempo; half for passed …
- `XP154` two passes in a row on the first take at a level: offer the next level's steps, until the first take that is not clean. Clean past the target already sends a run to something harder (TOO_EASY); this wider rule was not found — Too easy, and what it gives way to. A check take at the target that is clean and even counts as the first …

### SPEED (25): One load cap and rising targets everywhere

- `P01-6968ad84` **main** of the load cap: every timed step's target checked by mean and peak load, not only the six capped families; one complexity table (ours, complexity.ts), never two. Changes targets, so what a pass asks — "Never above the level's speed" must be stated as load, not notes per second. Load = density x complexity. …
- `P01-a5ad63cb` mean AND peak notes a second per hand as data of a step and a piece section; today one figure (the median gap) — `d_mean`, `d_peak` mean and peak density per hand (pieces and reading need both)
- `P01-4f43e4d7` **main** arpeggio targets: 1.73 / 1.93 / 2.1 / 2.4 / 2.67 / 2.93 / 3.33 / 3.73 / 4.4 notes a second in place of scale speed x 0.78. Raises Levels 0-3, lowers 5-8. Changes what a pass asks — Arpeggios, notes/s (new row, ABRSM) 1.73 1.93 2.1 2.4 2.67 2.93 3.33 3.73 4.4 5.6 6.1
- `P01-d3827b75` **main** blocked chords rise: 1.0 / 1.2 / 1.3 / 1.7 a second at Levels 5-8. Today 1.25 at all four — Blocked 4-note chords through inversions, chords/s 1.0 1.2 1.3 1.7 1.7 2.0
- `P02-01c22356` **main** the Technique steps over their level's load: 32 on its list, 31 by our own plain count. Lower targets, keep levels where no move is proposed. Changes what a pass asks — Above the cap: k-sharm-3, -4 (3.7 at L0); k-sharm-1, -2 (4.0 at L2); k-sharm-45, -46 (4.0 at L3); k-switch-1 …
- `P02-efa86a73` **main** plain scales that target less than their level (harris-1, -25, -26, jazz-5, modes at Levels 5-8, k-mmhm-1 to -12, fingers-13, -14): raise to the level speed. Harder than today — Below the level for no reason: harris-1, harris-25, harris-26, jazz-5 (2.5-2.8 at Levels 4-6: they are plain …
- `P02-60948ffb` double 3rds and 6ths 3.1 / 3.5 notes a second at Levels 7-8 (today 2.0). Its Round 1 says keep 2.0, its Round 2 gives these: take Round 2's for one key, hands alone — Double 3rds / 6ths, one hand - - - - - - - 3.1 3.5
- `P03-e24885f1` **main** Touch tempo: a Touch step plays at 0.9 of the speed one level down (1.6, 1.6, 1.8, 2.0, 2.4, 2.9, 3.6, 4.2, 4.8), "at speed" rows at 0.9 of the level's own. Today most sit at 2.5 from Level 3 to 6 — Nine Touch steps from Level 3 to Level 6 all have the same tempo, 2.5 notes/second. A Touch step should not …
- `P05-e167d9c7` **main** chord changes a second rise with the level: 0.4, 0.5, 0.6, 0.75, 0.9, 1.0, 1.2, 1.33, 1.5. Today flat (all 28 cadence steps 0.6; medians 0.4 to 1.2 in no order). Changes what a pass asks — Change rate, chords/s (target) 0.4 0.5 0.6 0.75 0.9 1.0 1.2 1.33 1.5
- `P07-4e03d007` lower the target to the level's load. Changes what a pass asks — k-lh-7 L3 at 4.7 notes/s: 75 % over the cap target 80, or L5
- `P07-38c080d4` lower the target to the level's load. Changes what a pass asks — k-lh-8 shell stride at 132 at L3: load 3.3 against 2.7 target 108
- `P07-4413698b` lower the target to the level's load. Changes what a pass asks — accomp-30, accomp-31 chords every beat at 150 at Levels 1-2: load about 3.3 against 2.0 and 2.2 92 and 100
- `P07-93f87249` lower the target to the level's load. Changes what a pass asks — accomp-36 1-5-10-5 at 5.3 notes/s at L7 4.2; and a 1-5-8-5 form
- `P07-017cbfa7` lower the target to the level's load. Changes what a pass asks — accomp-21, -22, -25 to -29 set at exactly the scale speed for a leaping or rocking left hand 0.85 x
- `P07-f0405a21` lower the target to the level's load. Changes what a pass asks — k-pop-7 L2 at 3.3 2.6 (quarter = 78)
- `P07-da701b94` lower the target to the level's load. Changes what a pass asks — accomp-3, k-nola-1, -2 stride at 100-110 at L4: load about 4.0 against 3.3 80 at L4, 100 at L5
- `P07-b6357f0b` lower the target to the level's load. Changes what a pass asks — k-comp-1, k-comp-2, k-comp-6 90 > 160 at Levels 3-4 the band targets of Round 6: 120, 132
- `P07-7c80bd25` a free-time ballad (k-tex-15) graded on notes, order and balance only; not checked whether its clock is off today — k-tex-15 56 > 56, "stop-start rubato" free time: graded on notes, order and balance; no timing measure (Round …
- `P07-872450a4` **main** walking and in-2 bass band targets 80 to 200 by level — Bass J: band target (floor 80; in 2 to L2) 80 100 112 112 126 144 160 176 200
- `P07-65cf20d8` chord melody: melody notes a second 0.6 to 1.33 by level — Chord melody: melody-note rate, chords/s - - - 0.6 0.75 0.9 1.0 1.2 1.33
- `P09-ce82f948` **main** reading targets: at most the level speed / 1.6 (1.1, 1.25, 1.4, 1.7, 2.1, 2.5, 3.0, 3.3, 3.7 notes a second), rising every level. Today 2.8-2.9 at Levels 1-3, then 1.4 and 0.7. Changes what a pass asks — Mean density at sight, notes/s, at most 1.1 1.25 1.4 1.7 2.1 2.5 3.0 3.3 3.7
- `I00-e3a06caf` **main** written jazz lines over their level's speed: k-hlfast-1 to -4 (8.0-8.7 at Level 8), k-bebop-5, k-theory-10, k-keylick-1 and the vocabulary targets: lower the target, keep the climb open — Several written jazz lines are faster than the level speed: k-hlfast-1 to -4 (8.0–8.7 notes/s at Level 8, …

### GATES (9): Touch, pedal, drift, entries, swing window and input type as tests with limits by level

- `P03-51290454` **main** Touch limits that rise with the level (one table: level share, evenness, contrast, slope, accent, balance, note length). The tests exist; the limits are flat (axisGrade.ts AXIS_THRESH). Values are the research's own judgement: set them from data. Changes what … — What the gate measures has to be written down exactly , or Touch cannot be graded by code. Section 2 defines …
- `P03-cef537e6` **main** the pedal judged by its result: no old note caught, no gap in the sound, inside a window that narrows with the level (250 to 120 ms, 80 to 95 % of changes). Today a fixed window and 80 % — Pedal: judge the result, not the milliseconds. Research found no single timing rule for pedal changes across …
- `P03-4bd9c84a` **main** a tag on each note (melody, bass, inner part) in Balance steps from Level 4 and in piece excerpts; without it balance inside a hand is read from pitch only — No step says which notes are melody, bass or inner part. Every Balance step from Level 4 and every piece …
- `P04-25e9df59` **main** drift after silent beats: limit = 5 or 4 % of a beat x the square root of the silent beats (8 % after a bar, 16 % after four). Today a flat 4 % for the whole take. Changes what a pass asks — T-drift at each click that returns after silence: distance of the nearest played beat from it, as a share of …
- `P04-03e4d81f` the first note after a rest or a count-in has its own test (1.5 x the ordinary limit). Not found — T-entry the first onset after a rest or a count-in, against the grid; limit 1.5 x T-sync rests, starts
- `P04-47adb7cb` a graded slowing and speeding up: the curve falls or rises without turning back, then the tempo returns within 4 %. The steps exist (k-rhythm-22, -24); a test of the curve itself was not found — T-ramp tempo curve over the marked bars: falls (rit.) or rises (accel.) without reversing, by 15-40 %; after …
- `P04-13ecaf9d` tempo memory: the first two bars after silence against the set tempo — T-memory tempo of the first two bars played after silence or after free time, against the set tempo starting …
- `P12-9062a027` **main** what the input can do decides which steps exist for a learner: on/off or range pedal, second pedal, no velocity, microphone. Microphone and velocity exist; the pedal type is not asked and the steps are not hidden — 14 Calibration per instrument, and "input capability" (pedal type, velocity, microphone) deciding which steps …
- `XP1992` the swing window: wide at slow tempos (1.6 to 3.0) and narrow at fast ones (1.0 to 1.6). Today one width; only its centre moves, above 140 — Swing window for T-ratio (long / short), by quarter-note tempo (c, shaped by the drummer data; soloists play …

### PASS (5): Band takes, a core step in Comping, the round's draw, the level test's picks

- `P01-1cc4dec7` **main** main line: compare the step the level test really picks in every sub-area and band with this table, and fix the picks that a player one level lower would also pass — Scales scales-1, scales-17, scales-3 scales-3 in a Level 3-4 key at level speed, k-switch-3, scales-9; J: …
- `P02-b26d00c7` **main** for all "to leave a level" tables: check the promotion round's random draw against them, so a round cannot be passed on the level's side material only. Data and a test, no new rule — Level 0 C major and D minor, 1 octave, each hand, at 1.8; the 5-note contrary scale -
- `P06-608669c7` at least one core (swing or ballad) step among the three that pass a Comping level, two from Level 6. Changes a pass rule — Core steps needed among the three - - 1 1 1 1 2 2 2
- `P12-d57f890c` **main** comping and band-style left hand: one of the two cold takes with the band, both from Level 7. A band condition exists in the rank engine (axisRank `band`), and no area asks it. Changes a pass rule — A7 Comping and Solo piano: one of the two cold takes with the band (both from Level 7)? yes Rounds 1, 6
- `P12-6d150e1c` a strong new learner has no passed carrier for Touch: let steps below the tested level count as carriers. Not checked how it behaves today — B10 The level test grants nothing: so a new strong learner has no passed carrier for Touch the engine first …

### TRACKS (18): Optional topics, style strands, credit between areas, what a level means on screen

- `P02-9f0bd547` k-indep-13 (a walking bass) Jazz only; its take also counts for Solo piano, Bass — k-indep-13 a walking bass is a Jazz left-hand role, tagged CJ Jazz only; the same take gives evidence to Solo …
- `P02-68a2f52e` whole-tone scale (k-mmhm-21) for both tracks at Level 8 — k-mmhm-21 whole-tone tagged Jazz CJ at Level 8: ABRSM Grade 8 asks it of every pianist
- `P02-15d961cf` jazz 7th arpeggios (arpeggios-7) Jazz only — arpeggios-7 jazz 7th arpeggios tagged CJ Jazz
- `P02-f7c62502` k-gospel-12, k-sharm-45, -46 Jazz, optional for Classical — k-gospel-12, k-sharm-45, -46 tagged CJ Jazz (optional for Classical)
- `P02-cb623d5d` from Level 6 a Jazz learner's hands-together evidence from Solo piano counts for Hands apart, so fugues are not asked of him — Hands apart from L4 two-part and fugal excerpts the same up to L5; from L6 the real independence work is a …
- `P05-1365c77e` rootless voicings (voicings-18) never to a Classical learner; Level 4, merged into voicings-4 — voicings-18 L3, tagged CJ L4, Jazz, merged into voicings-4 rootless voicings are Levine's chapter 7, and no …
- `P05-6d599911` mediant and cycle steps are colour: never the only way to pass a level — Mediant and cycle steps (k-mediant-1 to -8) are colour, not core: never the only route to a level.
- `P06-4e8d57af` a walking or surdo left hand inside a comping step also counts for Solo piano, Bass — k-organ-2, k-organ-4, k-brazil-5 the left hand walks or plays the surdo: a bass role stay here as steps; …
- `P07-30575a55` do not call 140 "up to tempo" for stride: real stride (160 and more) is beyond Level 8 — accomp-17 "up to tempo" = 140 by the load rule stride with a single bass reaches about 144 at L8, with tenths …
- `P11-9aa12e25` steps played "at sight" in other areas (an unseen chart, reharmonizing at sight) also give evidence to Sight-reading — Round 9 "At sight" also lives in Comping (C-6), Solo piano (k-rbr-42), By ear (fresh items) and the quick …
- `P11-eb03a3e6` every Touch step says its carrier, its axis and its test as data, so any passed material can carry it. The variation engine works this way; the Touch steps (control-n) hold notes of their own — 2 Touch steps are carrier + axis + gate in the data; the area and its level stay data rule very
- `P11-bf2bf556` **main** style strands (bossa and samba, Afro-Cuban, gospel, pop and rock, organ, stride and boogie) as a tag with a "By style" view, never required. Four electives exist inside Jazz and only tilt the workout — 5 Style strands and the Harris strand: a tag, a "By style" view, never required data + one view very
- `P11-780f20be` **main** say on screen which areas' levels are exam grades (Technique, Reading, Repertoire, part of By ear) and which are the app's own ladder. Needs a mockup — 13 Show on screen which areas' levels are exam grades and which are the app's own text fairly
- `P12-67638e83` **main** church modes optional for a Classical-only learner: out of supply, keys and round; a pass still counts. APPROVED; mockup of "optional" first — C1 Church modes: optional for Classical-only learners? yes Rounds 2, 11
- `P12-d20279c9` **main** From memory leaves the levels and becomes a mark on the piece. APPROVED. Today it is still a sub-area required at Level 8 — C5 From memory: an achievement on a piece, not a sub-area with a level? proposed Rounds 10, 11
- `P12-818b0119` **main** Improvisation Levels 0-3 open to Classical learners as a choice with its own level. APPROVED; mockup first — C7 Improvisation Levels 0-3 open to Classical learners as an option? proposed Round 11
- `P12-081ab998` pieces of Levels 0-2 and the rags for Jazz learners too, so they own material for Touch and Time — C9 Level 0-2 pieces and the rags tagged for both tracks? proposed Rounds 10, 11
- `P12-6affa319` **main** a left-hand comping take counts for the same rung in Comping and in Left-hand harmony, so one ladder is not climbed twice — C12 Cross-credit: a left-hand comping take counts in Comping and in Left-hand harmony? proposed Round 11

### SELECT (12): Order and shares inside a session, new steps, leaving a stuck item, the weaker hand

- `P01-931f0536` **main** main line: weights that move with the learner's level band (owed first for a beginner, gap and challenge for a strong player). Today one set of weights for all levels (select.ts W_ ) — Selection: one score with seven factors; weights shift from "owed and near promotion" for a beginner to "gap …
- `P01-6233510f` **main** main line: share of new, climbing and review takes by level band (20 / 55 / 25, 25 / 45 / 20, 30 / 35 / 15 %). Today review is capped at 30 % and quick checks at 15 % for everyone — New material (share of takes) 20 % 25 % 30 %
- `P01-fe9371a9` **main** main line: new steps a session: 1 per 10 / 8 / 6 minutes by level band, at most 1 per sub-area. Today at most 1 a set (SELECT_NEW_MAX), whatever the level — New steps per session 1 per 10 minutes, at most 1 per sub-area 1 per 8 minutes 1 per 6 minutes
- `P01-8a5f7bed` the ten-minute session as three blocks: one owed check, one skill block, one block that uses it (a piece, a standard, an improvisation), with the skill turning over five sessions — Level 1 Technique 2, Reading 1, Harmony or Solo piano 1, By ear or Time 1 Technique 2, Harmony or Solo piano …
- `P01-fe5bde79` **main** main line: compare the plan's minutes per area with these tables at Levels 1, 4 and 7 for 20 / 40 / 60 minutes and each track (dailyAllocation.ts presets), and explain or fix each large gap — Technique 5 / 4 / 4 8 / 7 / 7 12 / 10 / 10
- `P01-e0c80634` leave an item after 3 takes in a row that are not clean, or 6 with no gain in tempo. A break is offered after 3 falling misses; no such limit was found — leave an item after 3 takes in a row that are not clean (your easier-take rule runs first), or after 6 takes …
- `P01-aa115c3e` every block ends on a clean take: after a last miss, one more at the last clean tempo. Found for a key visit only — every block ends on a clean take: if the last take was a miss, one more take at the last clean tempo closes …
- `P01-4b59685a` at least a fifth of every session for the strongest or chosen area — at least a fifth of every session goes to the learner's strongest or chosen area.
- `P01-1ceaf461` **main** main line: the weaker hand's share of takes from the measured gap between the hands, 50 to 67 %. No measured share was found (read only) — otherwise the weaker hand gets a share of the hands-alone takes of `min(67 %, 50 % + 0.8 x (1 - r))`: 58 % at …
- `P01-cbbc8ead` hands together opens when each hand is at 70 % of the target; a clean take together counts for both — Hands together opens when each hand is at 70 % of target; a clean hands-together take counts for both (yours).
- `P01-74bf5cf6` rootless and shell voicings: left hand first, 2 to 1; the right hand from Level 5 — Building / Connecting chords (J) rootless and shell voicings: left hand first, 2 to 1; the right hand gets …
- `XP464` the order inside a session: owed checks (15 % at most), technique, new material while fresh, harmony, reading and ear, touch and time on a piece, a piece or improvisation, and two last minutes of something played well. The plan has its own order; the last two … — Order inside every session. (1) Owed cold checks and reviews, at most 15 % of the time. (2) Technique. (3) …

### LADDER (16): Which topic opens which, as data of the one offer gate

- `P01-b8be907f` one row of the prerequisite map between sub-areas. The one offer gate exists (offer/graph.ts, owner and canon edges); this edge was not found by name and must be checked, then added as data — 1 Fingers L0: five-finger position, finger numbers every area at L0 first session k-first-1, k-first-5, …
- `P01-da496960` one row of the prerequisite map between sub-areas. The one offer gate exists (offer/graph.ts, owner and canon edges); this edge was not found by name and must be checked, then added as data — 3 Thumb under Scales L0 inside the level k-first-3 before scales-1
- `P01-261c2837` one row of the prerequisite map between sub-areas. The one offer gate exists (offer/graph.ts, owner and canon edges); this edge was not found by name and must be checked, then added as data — 5 Scale in key K at L - 1 Building chords in K at L "Harmony opens keys one level later" (yours) scales-1/-3 …
- `P01-38a1486d` one row of the prerequisite map between sub-areas. The one offer gate exists (offer/graph.ts, owner and canon edges); this edge was not found by name and must be checked, then added as data — 7 Technique carrier passed at L - 1 Touch L and Time L on that carrier an axis goes only on passed material …
- `P01-201bd8d4` one row of the prerequisite map between sub-areas. The one offer gate exists (offer/graph.ts, owner and canon edges); this edge was not found by name and must be checked, then added as data — 8 Hands apart L - 1 and Dynamics L - 1 in each hand Balance L independence before a loudness difference …
- `P01-183330e4` one row of the prerequisite map between sub-areas. The one offer gate exists (offer/graph.ts, owner and canon edges); this edge was not found by name and must be checked, then added as data — 9 Connecting chords L1-2 Pedal L2 legato pedal needs a change of harmony cadences-1 before control-10
- `P01-a8bb38bd` one row of the prerequisite map between sub-areas. The one offer gate exists (offer/graph.ts, owner and canon edges); this edge was not found by name and must be checked, then added as data — 10 Pulse L - 1 Subdivision L k-rhythm-19 before k-rhythm-8
- `P01-0014cefa` one row of the prerequisite map between sub-areas. The one offer gate exists (offer/graph.ts, owner and canon edges); this edge was not found by name and must be checked, then added as data — 11 Subdivision L4-5 (6/8, syncopation) Odd meters L6 k-rhythm-10, -11 before k-rhythm-4
- `P01-500bd8fc` one row of the prerequisite map between sub-areas. The one offer gate exists (offer/graph.ts, owner and canon edges); this edge was not found by name and must be checked, then added as data — 13 Fingers: bass leaps stride and waltz patterns leap before pattern k-keyx-4 (L3) before accomp-3 (L4)
- `P01-53d2f9e6` one row of the prerequisite map between sub-areas. The one offer gate exists (offer/graph.ts, owner and canon edges); this edge was not found by name and must be checked, then added as data — 14 Bass L - 1 and Left-hand harmony L - 1 patterns that are both (stride, waltz, oom-pah) at L k-lh-19, …
- `P01-66b4dc04` one row of the prerequisite map between sub-areas. The one offer gate exists (offer/graph.ts, owner and canon edges); this edge was not found by name and must be checked, then added as data — 15 Building chords L - 1 (chord tones known) Harmonize a melody L k-first-10 before k-rbr-2
- `P01-d19aa9d3` one row of the prerequisite map between sub-areas. The one offer gate exists (offer/graph.ts, owner and canon edges); this edge was not found by name and must be checked, then added as data — 16 Connecting L4 (drop 2), Left-hand harmony L4, Balance L3 (top note louder) Chord melody L5 k-cadlib-42, …
- `P01-c895d9a5` one row of the prerequisite map between sub-areas. The one offer gate exists (offer/graph.ts, owner and canon edges); this edge was not found by name and must be checked, then added as data — 17 Melody by ear L - 1 Transposition L; Vocabulary L (licks learned by ear) k-ear-4 before k-ear-19
- `P01-ef10e4db` one row of the prerequisite map between sub-areas. The one offer gate exists (offer/graph.ts, owner and canon edges); this edge was not found by name and must be checked, then added as data — 18 Building chords L - 1 (can play what is heard) Harmony by ear L k-sharm-43 before k-ear-27
- `XP294` By key walks one chain: scale, hands together, block triad, arpeggio, cadence, left-hand pattern, a reading item, an improvisation in the key. The key session has a teaching order and a closing improvisation; the whole chain was not compared (read only) — The same map inside one key (By key). Scale hands alone > hands together > block triad and inversions > …
- `XP596` a strong area may run ahead, but a step is not suggested more than two levels above what it stands on; one clean try removes the cap — May a strong area run ahead? Yes, without limit, except along the dependency edges of A1: the engine does not …

### VARY (8): Missing variation axes: slur groups, pedal, start degree, comping rhythm; good pairs

- `P01-c0e9c32f` **main** main line: two mastered combinations at Level 8. One from Level 4 is in code (axisRank `combo`). Changes a pass rule — combination 1 from Level 4, 2 at Level 8 -
- `P01-bb2b32c9` prefer named good pairs when a combination is asked (loudness + touch, swing + off-beat accents, swing + click on 2 and 4). Not found in the selector — Good pairs (preferred when a combination is required): E1 + E4 (the Trinity Grade 4 pair); E2 + contrary …
- `P01-5beaa841` slur groups (two-note, three-note slurs) as an axis on a passed scale or piece. Steps exist (control-22, -33); no axis — E5 slur groups; a touch per hand 2; 3 - 2; 4 -
- `P01-686bbc2e` pedal as an axis on chords and pieces (held in expr.ts: "not built yet") — E8 pedal - 2 2 -
- `P01-f00287f8` start degree, direction and order as an axis on scales and arpeggios (held in variationAxes.ts: no transform) — M3 start degree, direction, order 2 2 - -
- `P01-81062edf` comping rhythm and left-hand pattern as an axis on a passed progression or a learned tune (held: no transform) — M6 left-hand pattern, comping rhythm - 2 2 (change the LH pattern of a tune) -
- `P03-32f103ec` all staccato, hands together, opens at Level 1 on simple material; today at 6 (expr.ts) — section 10: "all staccato, hands together" opening at L6 staccato together is L0-1 material here open at L1
- `P12-138e3dba` the click on 2 and 4 opens from Level 2 in variations and pieces (today from 0, earned by clean takes); 1 only at 5, a silent bar at 6 — B2 "Click on 2 and 4" at Level 0 (section 10) or later? Level 2 Round 1, Q2

### PIECES (11): Learned pieces inside the workout, By topic and By key

- `P01-6c8bac52` **main** main line: which learned pieces carry which Touch or Time variation at each level, as data on the library (a carrier tag); 34 rows, public-domain library only — Dynamics 0-1 accent on beat 1; whole phrase loud, then soft (exercises stay primary) Gurlitt First Lessons …
- `P01-ee799677` "block the harmony": a broken-chord piece played as one chord a bar or a beat, as harmony practice (no such transform) — Building / Connecting chords 3-6 "block the harmony": play a broken-chord piece as one chord per bar or beat …
- `P01-d564adcd` change the left-hand pattern under a known tune: block, broken, Alberti, waltz, then stride (no such transform) — Solo piano (Bass, Left-hand harmony) 1-4 change the left-hand pattern under a known tune: block, broken, …
- `P01-1a11040e` first phrase of a learned piece by ear with the score hidden, then in a nearby key — Melody by ear, Transposition 1-7 first phrase with the score hidden, then in a nearby key any learned piece …
- `P01-9409c38e` **main** main line: at least one visit in three of a Touch or Time block plays a learned piece; the default where a level has under three exercises. Built, never served: only the finished piece's page offers it — Daily workout: in every Touch or Time block at least one visit in three uses a piece carrier when the learner …
- `P01-87879d86` By topic: every Touch and Time page lists "On your pieces" first — By topic: each Touch and Time page lists "On your pieces" first.
- `P01-34159093` the coach offers one variation the moment a SECTION is learned, not only after the whole piece — Piece coach: the moment a section is learned, one variation take is offered ("the same 8 bars, right hand …
- `P01-d03a2a9c` By key: a learned piece in the key joins the rotation — By key: a learned piece in the key joins the rotation.
- `P01-9db3d211` an axis opens on a piece at max(sub-area level + 1, the piece's level), so the first piece offers more than "accent on beat 1" — Unlocking: an axis opens on a piece if its opening level is at most max(sub-area level + 1, level of the …
- `P01-9dcf55eb` the eight bars richest for the axis, not always bars 1-8 (variantSection takes the first eight) — The excerpt is the 8 bars tagged richest for that axis, not always bars 1-8.
- `P01-32cf26df` a piece-carried pass counts for the level; where exercises exist at least one pass is on an exercise. The credit exists (pv records); the "at least one" rule was not found — Counting: a piece-carried pass is one of the level's required passes; where the level also has exercises, at …

### SAFETY (4): Caps on risky material, tenths with a smaller form, posture, fingering

- `P01-8da65149` **main** risk = high on octaves, double notes, tremolo, repeated chords, held-finger work: at most 4 takes in a row and 4-5 minutes a session, half steps up, no challenge take, a stop when evenness falls while loudness creeps up. Nothing in code — Tension pain, injury; speed bought with force `risk = high` on octaves, double 3rds and 6ths, tremolo, …
- `P01-feee752b` a slow take with the fingering shown when a scale keeps breaking at the same note or a legato scale has a gap where the fingering needs none (v1 fingering analysis exists) — Fingering a habit that caps speed later fingering is shown on the untimed take; two things are measurable: …
- `P01-4e9f2f54` a five-second posture prompt before the first take at Levels 0-2, never graded — Posture, hand shape set in the first weeks a 5-second prompt before the first take of a session at Levels …
- `P12-d5e46281` **main** a `span` tag on 12 steps with a tenth and a rolled or smaller form that passes just as well; the learner says once whether he can strike one. A hand-span setting exists, read by pieces only — 16 Tenths and other stretches: a `span` tag and a reduced form that passes 5, 7

### TECH-LV (66): Technique: levels, tracks aside, and merged doubles

- `P02-23d4a5c2` **main** as one data rule: a level's new keys hands alone, last level's keys together. The keys per level exist (keySets.ts); this rule by hand form was not found — Your key order and hand order match ABRSM grade by grade (a). The rule hiding in it is simple and worth …
- `P02-31bab51e` octaves: hands alone first, one octave, at 68; the together form beyond Level 8 — 7.2 Octaves: a staccato scale, 1 octave, each hand. risk 54 > 68 (2.3) advanced-3 (hands-alone variants)
- `P02-4cde39ed` Level 0 of Hands apart is empty: the take-turns and hold variants of k-indep-14 (Level 1 today) as Level 0 steps — 0.1 Hands take turns: four notes right, four notes left, five-finger position quarters at 44 > 80 (1.3) …
- `P02-8f02fe66` level move — scales-2 L0 L1 2 octaves hands alone is ABRSM Grade 1
- `P02-e6b538bd` level move — scales-17 L1 L0 (D minor), with a 2-octave variant at L1 ABRSM Initial has D minor, 1 octave
- `P02-273e5364` level move — scales-16 L2 L1 for the C major variants C major together and contrary over 1 octave is Grade 1
- `P02-bb5002d2` level move — scales-15, scales-6, scales-18 all L2 melodic each hand L3, together L4; contrary minor L4 three minor forms, …
- `P02-ed1820ab` level move — scales-7 (together variant) L2 L4 chromatic hands together is Grade 4
- `P02-f7de89d6` level move — scales-9 L5 L3 RCM asks the formula pattern from its Level 2
- `P02-c15eb673` level move — scales-36 L6 L7 4-octave formula pattern is RCM Level 8
- `P02-6cf241dc` level move — scales-14 (major 6th apart) L6 L8 ABRSM Grade 8
- `P02-c3f6e6c0` level move — scales-8 L7, three intervals at once 3rd L7, 6th L8, 10th beyond ABRSM Grades 7 and 8; a 10th apart is in no …
- `P02-bd5a2701` level move — fingers-8 L4 L1 the thumb pass is the Level 0-1 problem; the tempo engine carries it upward
- `P02-79c70108` level move and lower targets for the key-switching steps — k-switch-2, -3, -4, -5, -7 L3, L3, L4, L4, L6 L3 at 2.7, L4, L5, L6, L8 each is one level too fast; …
- `P02-138f7160` level move — k-modes-10, k-modes-9 L8 L4 and L5 (Jazz) the modes through the parent scale are the EASIEST way into modes; …
- `P02-2db68bb8` level move — scales-19, -20, scales-21 L3, L3, L4 L2 (Jazz) Dorian and Mixolydian are first-grade material in every jazz …
- `P02-aa34e9e2` level move — scales-22 L4 L3 (Jazz) form 3c is a Lydian vamp at L3
- `P02-de796243` level move — scales-29 L3 L2 (Jazz) the basic blues (form 2a) is at L2
- `P02-2b97810d` level move — scales-28 (hands alone) L2 L1 (Jazz) the pentatonic is the first improvising pool
- `P02-e3e496a5` level move — k-gospel-12 L6 L2 (Jazz) a five-note scale with one added note; in ABRSM's early jazz grades
- `P02-755ce64d` level move — k-modes-3; k-modes-4, scales-34 L5; L6 L4; L5 bebop dominant is Mixolydian plus one note
- `P02-63a179b4` level move — k-mmhm-3, -6, -10, -21 L8 L6 Lydian dominant, altered, Phrygian dominant and whole-tone are what your own …
- `P02-1c8da554` level move — k-mmhm-22, -23, -5, -25 L8 L7
- `P02-86a8cea7` level move — arpeggios-20 L4 L1 hand-over-hand is a beginner's arpeggio in every method
- `P02-16c53cee` level move — arpeggios-8 L3 L2 (1 octave), L3 (2 octaves) RCM: broken triads with inversions from Prep B
- `P02-2696f675` level move — arpeggios-2, arpeggios-9 L4 L6 arpeggios in inversion are ABRSM Grade 7, RCM Level 7; hands alone one level …
- `P02-510333f8` level move — arpeggios-12 L4 L5 boards stay at 2 octaves until Grade 5
- `P02-03b16ac2` level move — arpeggios-14 L5 L4 RCM Level 4: triads broken and blocked together
- `P02-3983930e` level move — arpeggios-18 L6 L7 RCM Level 7
- `P02-cd3f9631` level move — arpeggios-10, arpeggios-30 L7 L8 RCM Levels 9-10
- `P02-26b85783` level move — arpeggios-13 L8 L2 if it is triads; L8 only if four-note chords the title does not say; RCM has blocked …
- `P02-973f9cd5` level move — arpeggios-7 L4, CJ L2-3, Jazz a 1-octave 7th arpeggio is an early-grade jazz requirement; no classical board …
- `P02-42714369` level move — fingers-2 L0 L1 Hanon moves the hand; Level 0 stays in one position
- `P02-5b0433a2` level move — fingers-3, k-indep-1, k-indep-9 L1 L3, L4, L4, risk = high finger isolation in front of a beginner the app …
- `P02-084ff20e` level move — k-indep-2 L3 L5, risk = high holding a chord while 4 and 5 move is Dohnányi-level work
- `P02-03f98aae` level move — k-indep-3, k-indep-10 L2 L4 two voices in one hand first appears in Level 4-5 repertoire
- `P02-418ed3c7` level move — fingers-6 L2 L5 "all keys" before the keys are open
- `P02-d2a991af` level move — fingers-16, -17, -18 L4, L5, L6 L3, L4, L5 fills the empty Level 3; Hanon 1-20 is of even difficulty, the …
- `P02-f47c4656` level move — fingers-9 L5 only mordent and grace note at L3, the rest at L5 Level 2-3 pieces already contain them
- `P02-63ceda60` level move — fingers-19, fingers-20 L6, L7 L7, L8 tremolo is the last exercise in Hanon's book
- `P02-92b764bd` double 3rds at Level 7, 6ths at Level 8, one key asked for the level (the owner's rule that every drill is OFFERED in all 12 keys stays) — advanced-4 L6, many keys L7 (3rds), L8 (6ths), one key each ABRSM: Grade 7 in G; Grade 8 in E-flat and C
- `P02-bd1cb63b` level move — advanced-10 L7 beyond L8 chromatic octaves at 5.3 is RCM Level 10
- `P02-534794c2` level move — advanced-2, k-indep-5 3:2 and 4:3 together at L4 and L5 3:2 at L5, 4:3 at L6 4:3 first appears in Level 7-8 …
- `P02-09189cce` level move — k-keyx-7 L3 L4 Level 3 already has the canon
- `P02-1dbf359a` level move — k-sharm-3, k-sharm-4 L0 L3 (major), Jazz L5 for the Harris scales broken 3rds through a whole scale at 3.7 is …
- `P02-b40b2c97` level move — k-sharm-1, k-sharm-2 L2 merge, see 6.3
- `P02-145662ea` level move — k-sharm-5, k-sharm-6 L3 L7, with advanced-4 these are double 3rds in one hand
- `P02-12c34fe2` fingers-7 (Hanon 39-43 at 4.6 notes a second at Level 3) repeats scales and arpeggios that exist: remove it, its passes move — fingers-7 Hanon 39-43 ARE scales and arpeggios delete as a step: it duplicates scales-10, scales-14, …
- `P02-09fbcc8d` merge two steps that are one (keep the first, the other becomes its variant; passes move with it) — fingers-1 k-first-2, k-first-5, k-first-6 one five-finger step with a ladder of hand forms and keys
- `P02-939d82ec` merge two steps that are one (keep the first, the other becomes its variant; passes move with it) — harris-1 scales-30 the same 6th-diminished scale at 2.5 and at 4.0
- `P02-e7a17427` merge two steps that are one (keep the first, the other becomes its variant; passes move with it) — harris-25 scales-31 same for the minor 6th-diminished
- `P02-594d884d` merge two steps that are one (keep the first, the other becomes its variant; passes move with it) — harris-26 scales-38 same for the dominant diminished scales
- `P02-4e05334d` merge two steps that are one (keep the first, the other becomes its variant; passes move with it) — scales-15, scales-18 (natural minor variants) k-modes-1, k-modes-2 Aeolian is the natural minor
- `P02-6fc72c0b` merge two steps that are one (keep the first, the other becomes its variant; passes move with it) — k-switch-1 k-modes-10 "the scale from any degree" and "the modes through the parent"
- `P02-27cc31b5` merge two steps that are one (keep the first, the other becomes its variant; passes move with it) — scales-33 k-modes-11 (Aeolian part) natural minor over 4 octaves
- `P02-bb9d67fc` merge two steps that are one (keep the first, the other becomes its variant; passes move with it) — scales-32 k-modes-8 the modes hands together over 3 octaves and over 4
- `P02-94c5928e` merge two steps that are one (keep the first, the other becomes its variant; passes move with it) — scales-28, scales-37, scales-29 jazz-3 "blues and pentatonic scales"
- `P02-4c713765` merge two steps that are one (keep the first, the other becomes its variant; passes move with it) — scales-3 and the mode steps k-sharm-1, k-sharm-2 "note by note, 2 octaves" in the right hand only is the …
- `P02-acbf0f8a` merge two steps that are one (keep the first, the other becomes its variant; passes move with it) — scales-5, fingers-3, k-indep-3, k-indep-6, k-keyx-1, k-keyx-3 k-indep-9, k-indep-10, k-indep-11, k-keyx-6, …
- `P02-6fcee914` merge two steps that are one (keep the first, the other becomes its variant; passes move with it) — k-indep-5 advanced-2 3:2 and 4:3 twice in Hands apart (and a third time as k-rhythm-2 in Time, for Round 4)
- `P02-35591036` shelve above Level 8, merge or drop — k-mmhm-13 to -16 (36 variants: modes of melodic and harmonic minor a 3rd, 6th and 10th apart); k-modes-5, -6, …
- `P02-aa7fc6f7` shelve above Level 8, merge or drop — k-mmhm-7, -8, -9, -11, -12 as separate 8-variant steps (Locrian natural 6, Ionian sharp 5, Dorian sharp 4, …
- `P02-a8f3b361` shelve above Level 8, merge or drop — arpeggios-6 (contrary), arpeggios-15: contrary-motion arpeggios are in no board. Nice-to-have only.
- `P02-308c0821` shelve above Level 8, merge or drop — advanced-8 ("hand crossing; leaps and double 6ths in more keys"): three unrelated things in one step; split …
- `P02-c670f722` shelve above Level 8, merge or drop — jazz-5 (12 variants of seven chord scales in one step): replaced by the Jazz table's separate rows.
- `P05-ce715eca` k-sharm-7, -8 are Arpeggios since 12-23, still Level 0 at 4.5 notes a second: Level 4-5 — k-sharm-7, k-sharm-8 L0, 4.5 notes/s Arpeggios, L4-5 an arpeggio on every degree at more than twice the Level …

### TECH-NEW (18): Technique: 16 new steps and the missing hand forms

- `P02-06136645` **main** the missing hand forms (list in the research, section 6.6): left hand for k-sharm-1 to -6, -45, -46, scales-12, k-mmhm-25, -26, arpeggios-5, -8, -10, -14, fingers-4, -14; right hand for scales-34, arpeggios-30, k-first-6; hands alone first for k-gospel-12 — 21 steps lack a hand form you decided every technical step should have; the list is in B3.
- `P02-6a33a877` the scale in one hand over waltz-bass leaps in the other, at Level 5 (a form of k-keyx-5 with the left hand of k-keyx-4) — 5.3 The scale in one hand over waltz-bass leaps in the other 66 > 80 (2.7) k-keyx-5 with the left-hand …
- `P02-530180fb` new step, must-have; generated by rule — T-1 contrary 5 notes RH 1-2-3-4-5 up from middle C and back; LH 1-2-3-4-5 down from middle C and back; 8ths; …
- `P02-3b79ded9` new step, must-have; generated by rule — T-2 minor 2 octaves scales-17 with range = 2 octaves; 8ths; each hand; A, D minor, natural or harmonic by the …
- `P02-195146b4` new step, must-have; generated by rule — T-3 chromatic contrary both hands start on D (thumb RH, thumb LH) and move apart by semitones for 1 octave …
- `P02-09c4def3` new step, nice to have; generated by rule — T-4 3 octaves in triplets major and harmonic minor over 3 octaves, triplet 8ths, accent on each beat; …
- `P02-27c3e2a1` new step, must-have; generated by rule — T-5 first modes the notes of C major from D to D (Dorian) and from G to G (Mixolydian), 1 octave up and down; …
- `P02-915c477c` new step, must-have; generated by rule — T-6 block then break bar 1: triad 1-3-5 as a half-note chord, twice; bar 2: 1-3-5-3 in quarters, end on 1; …
- `P02-46de6745` new step, must-have; generated by rule — T-7 D minor over a 5th arpeggios-1 in D minor (and A minor at L1); as arpeggios-1; L0, CJ. Must (ABRSM …
- `P02-779ddf0b` new step, must-have; generated by rule — T-8 major arpeggio 2 octaves 1-3-5 over 2 octaves and back, standard fingering shown; 8ths; each hand; D, A …
- `P02-4e3dca26` new step, must-have; generated by rule — T-9 dominant 7th arpeggio, 1 octave 1-3-5-flat 7-8 and back; 8ths, straight and swing; each hand; G7, C7, F7, …
- `P02-cca70690` new step, nice to have; generated by rule — T-10 arpeggio to the 9th 1-3-5-7-9 and back for major 9, dominant 9, minor 9; 8ths; each hand; Level 4 keys; …
- `P02-ebf09c09` new step, nice to have; generated by rule — T-11 7th arpeggios round the cycle one bar each of ii m7, V7, I maj7 up from the root, moving down a 5th each …
- `P02-fc821e54` new step, must-have; generated by rule — T-12 five-finger skips and repeats fingers 1-3-2-4-3-5-4-2-1 on the five-finger position; second figure …
- `P02-2c92ecfb` new step, nice to have; generated by rule — T-13 broken 3rds in position 1-3, 2-4, 3-5, 2-4, 1-3 as 8ths; each hand, then together; five-finger positions …
- `P02-09f16793` new step, must-have; generated by rule — T-14 two speeds the five-finger pattern in quarters in one hand over half notes on 1 and 5 in the other, then …
- `P02-40054569` new step, nice to have; generated by rule — T-15 melody over a held 5th left hand holds 1 + 5 as whole notes; right hand plays a generated five-note …
- `P02-6f975ddf` new step, must-have; generated by rule — T-16 three against one, dotted against even right hand triplet 8ths on the five-finger pattern over left-hand …

### TOUCH-LD (20): Touch: levels and merged doubles

- `P02-0ac83d0b` **main** main line: "one hand legato, the other staccato" (k-indep-6, -11) belongs to Articulation, Level 4, merged with control-34 — k-indep-6, k-indep-11 "legato in one hand, staccato in the other" is graded by note length. By your section 3 …
- `P03-d999c25b` five-finger legato hands together at Level 1 (control-17 is Level 0, hands apart) — 1.2 five-finger legato, hands together L-long in both hands Touch tempo control-17 (together)
- `P03-6c58e4d0` today control-23 L3 — 6.3 slur two, two staccato, in 16ths L-slur, L-short Touch tempo mixed touch at speed control-23 (16th …
- `P03-7928d1eb` today k-pedal-4 L5 — 7.2 fast changes: legato pedal on every beat P-change quarters at 100-120 k-pedal-4 (rate variant)
- `P03-05534859` level move — control-4 L5 L2 hands alone, L3 together crescendo up, diminuendo down is the first shape anyone is taught; …
- `P03-4e7d8696` level move — control-13 L6 L5 the reverse shape follows the natural one by a level or two, not three
- `P03-0e0a3ee9` level move — control-3 L2, five dynamic levels three levels at L2; pp from L5, ff from L7 five levels on a 2-octave scale …
- `P03-40e74e8b` level move — k-indep-7 L1 L3, merged into control-8 the same notes in both hands at two loudnesses is much harder than a …
- `P03-1fbeebc9` level move — control-6 L3, all chord sizes L4 for two-note chords, L5 for three and four notes voicing inside one hand is …
- `P03-dbb55be2` level move — k-pedal-1 L2 L3 legato pedal with moving fingers, after the learner has it on held chords
- `P03-0d9d5f4f` level move — control-21 L7 at the full 5.3 L7 at 4.8 the carrier at full speed PLUS an axis asks more than the level
- `P03-4144fd5a` level move — advanced-12 (together variants) L7 beyond L8 ABRSM asks double 3rds hands alone only
- `P03-0fe105bb` merge: control-32 is control-31 in harmonic minor — control-32 control-31 "in harmonic form" key axis; absorb
- `P03-7672c5bb` merge two steps that are one; passes move with it — k-indep-12 k-indep-7 in harmonic minor absorb into control-8
- `P03-b8fac2a0` merge two steps that are one; passes move with it — control-42 control-24 on jazz scales carrier field; absorb
- `P03-b4dda4c4` one name for one pedal technique ("syncopated" and "legato" pedal) — k-pedal-2 "syncopated pedal" against control-10 "legato pedal" two names for one technique keep both steps …
- `P03-a49e4a07` redefine control-1 as the staccato scale, hands together, in any key — control-1 "Legato vs staccato" at L5 repeats control-31 (L1) and control-18 (L4) redefine as the staccato …
- `P03-88e6711b` missing hand forms: left hand for control-3, -5; together for control-18, -19, -20, -31 — Right hand only: control-3, control-5. No hands-together form: control-19, control-20, control-31, control-18.
- `P03-7949a977` Jazz slurs start off the beat and end on it, in swing (a form of control-33) — Slurs from the beat from the off-beat into the beat (3.3 in Articulation)
- `P03-cd7b69cb` Pedal required from Level 2 (today from 4). Only after Levels 2 and 3 have their steps. Changes what a level asks — Required sub-areas Dynamics, Articulation + Balance + Pedal all all all all all all

### TOUCH-NEW (21): Touch: 21 new steps, 11 must-have

- `P03-0ed44c08` new step, must-have; generated by rule on a passed scale, chord or excerpt — U-1 echo carrier: the five-finger pattern or a 1-octave scale, 2 bars; played twice in one take, first f then …
- `P03-22a510ab` new step, nice to have — U-2 sudden soft carrier: a 2-octave scale up and down; bars 1-2 crescendo, bar 3 starts p; each hand, then …
- `P03-f8b4add6` new step, must-have; generated by rule on a passed scale, chord or excerpt — U-3 terraces carrier: scales-10 (4 octaves); one dynamic per octave: p, mf, f, ff up and the same back (five …
- `P03-306ca23b` new step, must-have; generated by rule on a passed scale, chord or excerpt — U-4 a lone accent carrier: a 2-octave scale at p; one tagged note per bar is sf; L6 (inside pp, and fp, at …
- `P03-26018d4f` new step, nice to have — U-5 ghost notes carrier: a bebop or Dorian scale in swing 8ths at mf; tagged off-beat notes are ghosted; …
- `P03-b3753802` new step, must-have; generated by rule on a passed scale, chord or excerpt — U-6 melody over a broken chord right hand: a generated 4-bar melody in quarters and halves, steps and 3rds, …
- `P03-62290e10` new step, must-have; generated by rule on a passed scale, chord or excerpt — U-7 bass over after-beats left hand alone: bass note on 1, chord on 2 and 3 (waltz) or on 2 and 4 (stride), …
- `P03-edc848f1` new step, must-have; generated by rule on a passed scale, chord or excerpt — U-8 three layers melody in the right hand (tagged), bass on the beat, inner chords off the beat in the left; …
- `P03-7aef98f6` new step, nice to have — U-9 melody in the middle bass in the left hand's 5th finger, melody shared by the two thumbs (tagged), chords …
- `P03-f4b778f7` new step, nice to have — U-10 fugue subject carrier: an 8-12 bar fugue excerpt from the library with every subject entry tagged; L8, …
- `P03-6500682b` new step, nice to have — U-11 legato between the hands carrier: Hands apart 0.1 (four notes right, four left); gate L-long across the …
- `P03-19df5005` new step, nice to have — U-12 three-note slurs carrier: eight notes in groups of three with a lift; gate L-slur; each hand; L2; CJ. …
- `P03-34ca08c1` new step, nice to have — U-13 finger pedal carrier: a broken chord 1-3-5-8 in 8ths; every note stays down until the chord changes; no …
- `P03-8de99fa3` new step, must-have; generated by rule on a passed scale, chord or excerpt — U-14 two touches in one hand right hand: upper voice in legato quarters (tagged), lower voice in staccato …
- `P03-6b1cf918` new step, nice to have — U-15 pedal for colour carrier: arpeggios-20 (hand-over-hand); pedal down before the first note, up within 300 …
- `P03-5de6df4a` new step, must-have; generated by rule on a passed scale, chord or excerpt — U-16 legato pedal under a melody left hand: one bass note or 5th per bar; right hand: a legato melody in …
- `P03-3df2fa85` new step, must-have; generated by rule on a passed scale, chord or excerpt — U-17 dry and wet 2 bars of a scale run tagged "no pedal", 2 bars of chords tagged "pedal", twice; L4; gate: …
- `P03-c90170f7` new step, must-have; generated by rule on a passed scale, chord or excerpt — U-18 waltz pedal left hand: bass on 1, chords on 2 and 3, I-IV-V7-I; pedal down while the bass key is still …
- `P03-1855967d` new step, nice to have — U-19 left pedal carrier: a learned soft phrase; left pedal (controller 67) down through the tagged bars only; …
- `P03-df81c44a` new step, must-have; generated by rule on a passed scale, chord or excerpt — U-20 long pedal left hand holds a bass octave or 5th for 2-4 bars; right hand plays a pentatonic figure over …
- `P03-139c193c` new step, nice to have — U-21 half change as U-20, but at each tagged point the pedal lifts to the half zone and returns within 150 ms …

### TIME-LD (17): Time: levels and splits

- `P04-5529a17b` the slowing and "a tempo" forms of k-rhythm-24 a level earlier (6) — 6.2 rit., then a tempo every beat T-ramp 60 > 100 the tempo comes BACK k-rhythm-24 (rit. and a tempo …
- `P04-361be9fc` groups of three eighths across the bar line at Level 7 (k-rhythm-3 has it at 6) — J7.2 groups of three 8ths across the bar line of 4/4 T-ratio; accents on the groups 100 > 140 k-rhythm-3 …
- `P04-bcbb0e5c` level move or split — k-rhythm-16 L0, "a piece in 3/4" L0 in 4/4 and 2/4; 3/4 at L1 with the strong beat boards start with 2 and 3 …
- `P04-05ceebe5` level move or split — k-vocab-1 Pulse L2, right hand, 140 (4.7 notes/s) Pulse 2.2 and Jazz Subdivision J2.1 at 72 > 96 with mixed …
- `P04-3c7be57c` level move or split — k-vocab-10 L8, six variants: click on 2 and 4, "the gap", the "and" 2 and 4 is Level 2 (drop that variant); …
- `P04-9a41c93c` level move or split — k-rhythm-22 L5: click on 1 only AND a rit. two variants, graded separately two new things at once
- `P04-42d1e814` level move or split — k-rhythm-14 Subdivision L7 Pulse L7 it tests tempo change, with the 16ths as carrier
- `P04-6730d3b1` level move or split — k-rhythm-1 L2: 8ths, triplets and 16ths, up to 6.0 notes/s 8ths L1; triplets and 16ths L3 at 2.7 the source …
- `P04-f98bd348` level move or split — k-rhythm-9 L3 at 6.0 notes/s L3 with 16ths at 63 more than twice the level speed
- `P04-03b20b74` level move or split — k-rhythm-12 L6 L4 switching between 2 and 3 is the first use of triplets, not an advanced one
- `P04-c1e1bf4c` level move or split — k-rhythm-2 L4: 3:2 and 4:3 3:2 at L4, 4:3 at L5, on one note each and it is duplicated: see below
- `P04-89a76625` level move or split — k-rhythm-5 L4 L5 after syncopation's simpler forms
- `P04-bda21b9a` level move or split — k-rhythm-15 L8, four meters duplets and triplets L7; 12/8 and 2/2 L8 L7 has nothing else in Classical
- `P04-f6ca4ca1` level move or split — k-odd-1, k-odd-2 against k-odd-3, k-odd-4 7/8 at L7, 9/8 (2+2+2+3) at L6 swapped a 7 in three groups is …
- `P04-ea28a38f` Subdivision required from Level 1 (today from 2). Only after Levels 0 and 1 have steps. Changes what a level asks — Required sub-areas Pulse Pulse, Subdivision the same the same the same the same + Odd meters all all

### TIME-NEW (16): Time: 16 new steps, 10 must-have

- `P04-f0a2e167` new step, must-have; generated by rule — M-1 long notes and rests 8 bars in 4/4 on five notes: whole notes, dotted halves, half rests and whole-bar …
- `P04-cfd79224` new step, must-have; generated by rule — M-2 slow and steady carrier: any passed scale, cadence or 8 learned bars; tempo fixed at the level's slow …
- `P04-258fb827` new step, nice to have — M-3 tempo memory two bars of click, two silent bars, then the learner starts a known 4-bar carrier with no …
- `P04-9c6a8b47` new step, must-have; generated by rule — M-4 one and two beats five-finger pattern in the rhythms half-quarter-quarter, quarter-quarter-half, …
- `P04-31b51ee7` new step, nice to have — M-5 the "and" after a rest bars of 8th rest + 8th + quarter, on a scale; each hand; 60 > 90; L2; gate T-entry …
- `P04-2c5ece0e` new step, must-have; generated by rule — M-6 the ladder of divisions one bar each of 8ths, triplets, 16ths, sextuplets on a five-finger figure, then …
- `P04-2502354f` new step, must-have; generated by rule — M-7 swing with a full click five-finger pattern and one-octave scale as quarter + two 8ths, the 8ths …
- `P04-a696ee46` new step, must-have; generated by rule — M-8 straight and swing in turn a scale in 8ths: 2 bars straight, 2 bars swing, twice; L2; three-feel variant …
- `P04-d4bd5e14` new step, must-have; generated by rule — M-9 anticipation 4-bar figure on one chord or scale tone where every bar's first note is played an 8th early …
- `P04-8dd66a86` new step, must-have; generated by rule — M-10 the clave the five strokes of the son clave on one note or a shell, 3-2 then 2-3, straight 8ths, click …
- `P04-71c2cd64` new step, nice to have — M-11 quarter-note triplets three even notes over two beats, against a click on every beat; 80 > 120; L4, Jazz …
- `P04-712fc9f0` new step, nice to have — M-12 straight 16ths with off-beat accents a one-bar 16th pattern on a shell with accents on the second and …
- `P04-0cecd637` new step, must-have; generated by rule — M-13 double time 2 bars of swing 8ths, 2 bars of 16ths at the same beat, 2 bars back, over a ballad or medium …
- `P04-d0cf0f3b` new step, must-have; generated by rule — M-14 7/8 regrouped shells on the group starts: 2+2+3, 3+2+2, 2+3+2, two bars each, no break; 8th = 150 > 240; …
- `P04-c8434439` new step, nice to have — M-15 changing bars 4/4 and 7/8 alternating, the 8th constant; L8; gate T-sync across each change; CJ. Nice
- `P04-e0b911b1` new step, nice to have — M-16 first 5 tap 5/4 with stronger taps on 1 and 4 (3+2), then 1 and 3 (2+3); L5, not required; CJ. Nice

### HARM-LV (41): The voicing and progression ladders as data; moves, merges, wrong areas

- `P05-808016d1` **main** the voicing ladder as one data table that every area reads (Building, Connecting, Comping, left hand, Chord melody, by ear). Today each step carries its own level (harmonyOrder.ts). Changes levels; waits for the answer on the chord ladder — 0 root-position triad from the staff
- `P05-8475bde3` **main** the progression ladder as one data table, the same way — 0 I-V-I I-V-I
- `P05-735bad14` today cadences-22 L7 — 6.3 C a four-part chord from a numeral with figures, any diatonic chord numerals half notes at 144 …
- `P05-9bdb5fe7` today cadences-4 L4 — 5.4 V/V into the cadence half notes at 120 cadences-4 (V/V variant), moved from L4
- `P05-290cdebc` the step is at this level; the variant or form named in the row is not found as such — 6.3 secondary dominants inside a phrase half notes at 144 cadences-19 used in a progression (variant)
- `P05-2b01d840` **main** the 42 cadence-library steps placed by one rule: a cell opens at the higher of its voicing's and its progression's level. Today about half differ by 1-3 levels (for example k-cadlib-3 L3 against 6, -12, -15, -16, -22 L8 against 6). Changes levels — ii-V-I, the ii-V family (L3) k-cadlib-1 k-cadlib-2 k-cadlib-6 k-cadlib-10, k-cadlib-42, k-vl-6 k-cadlib-17 …
- `P05-595325f4` I-IV-V-I to Level 1 and its minor form to 2. The owner made both the shared Level 0 start on 12-23, so only once I-V-I and the first triads exist at Level 0 — cadences-1, cadences-11 L0 L1, L2 four chords hands together before the learner can play one; minor before …
- `P05-50fa8fb3` level move — cadences-3 L2, "all keys" L2 with the keys open at the level all keys open at L5 for scales, L6 here
- `P05-860e517b` level move — k-sharm-65 L1 L5, with a rolled form a tenth is beyond many adult hands; no measure sees the strain
- `P05-22ba1676` level move — k-sharm-72 L1 L3 (Jazz) 6th chords with inversions and shells is three ideas at L1
- `P05-776ae0bc` level move — k-sharm-73, k-sharm-74 L2 L4 (Jazz) Levine: sus chords and added notes come after three-note voicings are …
- `P05-fb103683` level move — k-sharm-57, k-sharm-58 L4 L3 shells on every degree is the natural next step after shells at L2
- `P05-b408367d` level move — k-sharm-69 L4 L6 locked hands is block-chord playing, near the end of Levine
- `P05-cb6d0bc7` level move — k-cadlib-3 L3 L6 tritone substitutes and borrowed approaches in the same level as the first ii-V
- `P05-7dae6f31` level move — k-cadlib-17 L4 L6 four-way close
- `P05-895c3252` level move — k-cadlib-42 L4 L5 drop 2 before drop 2 is built (k-sharm-15 is L5)
- `P05-9aca2812` level move — k-reharm-11 L3 L4 borrowed chords after the diatonic ones
- `P05-98693d0f` level move — k-sharm-75, voicings-7, k-sharm-77 L3, L5, L5 L5, L6, L6 6/9, So What and sharp-11 follow the rootless …
- `P05-6c50980e` level move — k-reharm-1 L7 L6 altered dominants in ii-V-I are built at L5 (k-sharm-76)
- `P05-cc9ad851` level move — k-sharm-35, -55, -56 L6 L8 drop 2 and 4 is rare; it should not crowd L6
- `P05-5d8bbd8d` level move — k-cadlib-26 L6 L7 with the other Barron step
- `P05-e21d96db` level move — cadences-2, cadences-14 L4 L3 Classical L3 has one step, and the cadential 6/4 follows I-IV-V-I directly
- `P05-563424be` level move — cadences-26 L8 L6 ABRSM theory Grade 6: modulation to a close key by pivot
- `P05-2518d531` level move — cadences-17; cadences-5 (Neapolitan), cadences-12 L6 L7 ABRSM theory Grade 7: diminished 7th, Neapolitan
- `P05-6792cf2d` level move — cadences-5 (augmented 6th), cadences-13 L6, L7 L8 ABRSM theory Grade 8
- `P05-75ed8ace` level move — cadences-27, cadences-28 L8 L7 diminished-7th pivots follow the diminished 7th
- `P05-ed14ffb4` level move — k-mediant-3, k-mediant-4 L6, L7 L8 cycles of mediants are Coltrane-level
- `P05-b07316d0` arpeggiated chords on every degree belong to Arpeggios: k-sharm-11, -12, -47, -48, -51, -52 (-7 and -8 moved 12-23) — k-sharm-7, -8, -11, -12, -47, -48, -51, -52 triads, 7ths and 9ths ARPEGGIATED on every degree, at 3.2-4.8 …
- `P05-ebf0a20c` step in the wrong area, or its line split off — k-vl-8 "Harmonize a melody: it stays on top" Solo piano > Harmonize a melody
- `P05-fa4434ae` step in the wrong area, or its line split off — k-gig-9, -10, -11, -12 a whole jazz blues and a 16-bar chart "in one take" Comping, or Solo piano; they are …
- `P05-9d1897af` step in the wrong area, or its line split off — k-ctx-11, k-ctx-12 and the right-hand parts of k-gig-1, -3, -5 intros and endings with right-hand lines at …
- `P05-0ce6583f` step in the wrong area, or its line split off — k-keys-12, the line part of k-sharm-32 6th-diminished LINES from key to key Improvisation > Lines
- `P05-ebcfc638` step in the wrong area, or its line split off — k-ctx-7 "borrowed colours inside a tune", lines at 5.0 split as above
- `P05-86213d47` merge two steps that are one; passes move with it — voicings-4 voicings-18 rootless A / B ii-V-I twice
- `P05-c0a54f4d` merge two steps that are one; passes move with it — k-cadlib-1, k-cadlib-2 voicings-3 shells through ii-V-I
- `P05-a9280177` merge two steps that are one; passes move with it — k-sharm-61, k-sharm-15 voicings-9 "two-handed voicings and drop 2"
- `P05-18becbb9` merge two steps that are one; passes move with it — k-cadlib-10 k-vl-6 drop 2 through ii-V-I
- `P05-bfc24d97` merge two steps that are one; passes move with it — k-cadlib-36, -37, -38 voicings-10 tritone substitution ii-flat-II7-I
- `P05-3c381e62` merge two steps that are one; passes move with it — k-keys-1 H-7 at L3 is the DIATONIC form; k-keys-1 keeps VI7 not a duplicate once split
- `P05-f33acd60` merge two steps that are one; passes move with it — k-sharm-43 k-sharm-44 (harmonic and melodic minor) the scale is the variant
- `P05-0924f0f8` merge two steps that are one; passes move with it — every "major and the modes" / "minor and the Harris scales" pair: k-sharm-9/-10, -13/-14, -15/-16, -17/-18, …

### HARM-NEW (9): First triads, I-V-I, V7, diminished, figured bass, turnaround; numerals and figures on screen

- `P05-e150ff28` left-hand forms of k-sharm-9, -43, -44, -49, k-vl-1, -4 — Right hand only where a left-hand form is needed: k-sharm-43, k-sharm-44, k-sharm-9, k-sharm-49, k-vl-1, …
- `P05-6a58a01c` **main** numerals and figures (5/3, 6, 6/4, 7) as ways to show a chord. Staff, symbol, keys and ear already rotate (presentationMode.ts); these two do not exist — Your rule "staff first, then symbols" is not in the data: no step says how it is shown. Add the display field …
- `P05-3c857553` new step, must-have; generated by rule, no melody — H-1 first triads C, F and G major triads (D minor added as a variant) in root position, one whole-note chord …
- `P05-2a30e669` new step, must-have; generated by rule, no melody — H-2 V7 and inversions in each open key: V7 root position to I, V6/5 to I, V4/3 to I6, V4/2 to I6, in four …
- `P05-3c611065` new step, must-have; generated by rule, no melody — H-3 diminished 7th vii dim 7 in root position and three inversions, each resolving to i or I; four parts; all …
- `P05-92d0bdea` new step, must-have; generated by rule, no melody — H-4 chords from figures a generated 4-bar bass in half notes with figures 5/3, 6, 6/4 and 7; the learner …
- `P05-621c68ac` new step, must-have; generated by rule, no melody — H-5 I-V-I tonic triad in root position, V in first inversion (the top note stays), tonic; each hand, then …
- `P05-6fbe86c4` new step, must-have; generated by rule, no melody — H-6 two chords over a bass I-IV-I and I-V-I: right-hand triads in nearest position, left hand plays the root; …
- `P05-993e74ba` new step, must-have; generated by rule, no melody — H-7 diatonic turnaround I-vi-ii-V (all diatonic 7ths) in shells, then in guide tones; left hand; then with …

### COMP-LV (23): Comping: levels, the band as a variant

- `P06-4bb47737` today k-montuno-7 L5, k-montuno-15 L5, k-organ-8 L8, k-organ-11 L8; see also P06-c534a54e, P06-4e8d57af — 6.7 strands samba with chords a 16th early; montuno on ii-V and over four bars; anticipated changes; cha-cha …
- `P06-e87ba745` level move — k-tune-1 L6 L1 (blues), L2 one root per bar is the first thing anyone does with a chart
- `P06-6c95b018` level move — k-tune-2, k-tune-3 L6 L3 guide tones and shells are Level 2 voicings (Round 5)
- `P06-54ed4787` level move — k-tune-4 L7 L5 rootless opens at L4 in Building, L4 in Connecting
- `P06-4d858a63` level move — k-tune-5 L7 L6 drop 2: Building L5, Connecting L5
- `P06-97ec9ad5` level move — k-comp-10 L7 L6 two-hand voicings open at L6
- `P06-ffca4273` level move — k-comp-18 L5 L6 comping in drop 2 in the same level drop 2 is first built
- `P06-1406d47c` level move — k-brazil-2; k-montuno-1, -2 L2 L3 syncopated figures before any syncopation is taught; the clave is Level 3 …
- `P06-e98c7c90` level move — k-brazil-3, -4, -6 L3 L4 they use rootless voicings
- `P06-183d9e44` level move — k-montuno-3, -4, -13, -40 L3 L4 one level after ponchando
- `P06-c534a54e` level move — k-montuno-5, -6, -14; k-montuno-7, -15 L4; L5 L5; L6 the strand shifts up one level as a whole
- `P06-e9289cd0` level move — k-montuno-12 L7 L4 ponchando is the SIMPLEST Afro-Cuban comp; on ii-V-I it is still simple
- `P06-5596e4d5` level move — k-brazil-8 L4 L5 varying a figure follows playing it
- `P06-0f35a22f` level move — k-pop-4 L3 at 4.4 notes/s L4 at 3.3 over the level cap by 60 %
- `P06-ae0f75f5` level move — k-pop-2 L2 at 3.3 L2 at 2.2, or L3 over the cap by 50 %
- `P06-f451f03e` level move: four organ pads from 8 to 5 — k-organ-6, -7, -9, -10 L8 L5 a held pad on common tones is easy to play; the difficulty named in the titles …
- `P06-664d0372` level move — k-organ-4, -5 L8 L7
- `P06-db721114` level move — k-sharm-30 L8 L7 substitutions open at L6 in Connecting
- `P06-f3514cc0` **main** the band as a variant of every comping step, not a step of its own: k-brazil-13, -14, k-gospel-14, k-montuno-16 fold into their plain steps — k-gospel-14, k-brazil-13, -14, k-montuno-16 L6-8 variants of their plain steps the band is not an advanced …
- `P06-7b283851` k-reharm-7 (its own title says solo piano) to Solo piano, Bass — k-reharm-7 "Solo piano: walking bass, 10ths, two-feel" Solo piano
- `P06-a5cfd0d9` merge accomp-6 into the bossa and montuno steps — accomp-6 bossa and montuno in one step absorbed by k-brazil-2 and k-montuno-3
- `P06-0d8485cd` k-comp-17, -18: both hands named; left-hand-only forms belong to Solo piano — k-comp-18, k-comp-17 tagged left hand; drop 2 is two hands, and comping behind a soloist is normally two …
- `P06-96da79df` k-gospel-1 to -4 are chord connections: a rhythm, or a move to Harmony — k-gospel-1 to -4 chord connections, plain half notes they are Connecting chords in gospel colour; keep them …

### COMP-NEW (9): Swing comping from Level 2, nine rules, the soloist, the band

- `P06-a00ce1d5` **main** the nine rules of free comping as rule cards (every change sounded, hits a bar, space, anticipation, no roots under a bass player, register, softer than the soloist, no bar's rhythm three times, hits in the soloist's gaps). One free step exists (k-comp-7, … — C-change every chord of the chart is sounded at least once, on its beat or up to an 8th early 2
- `P06-daead081` new step (long chords with the band, Level 1, not required), nice to have — C-1 long chords with the band chart: a two-chord vamp (Dm7 / G7, or the library's two-chord Dorian vamp), 8 …
- `P06-22a4f026` new step, must-have; the soloist is a public-domain melody or a line put together by code from the app's own licks (the second needs the owner, see the question) — C-2 blues in shells, Charleston chart: 12-bar blues in F, B-flat, C; voicing: 3rd and 7th of each chord, …
- `P06-a9db33b8` new step, must-have; the soloist is a public-domain melody or a line put together by code from the app's own licks (the second needs the owner, see the question) — C-3 the three rhythms chart: ii-V-I (4 bars) and a blues; shells in two hands (left 1-7 or 3-7, right the …
- `P06-4d009e7a` new step, must-have; the soloist is a public-domain melody or a line put together by code from the app's own licks (the second needs the owner, see the question) — C-4 free comping by rule chart: a blues or an 8-bar ii-V-I form; voicing type named (shells at L3, shells …
- `P06-147dafea` new step, must-have; the soloist is a public-domain melody or a line put together by code from the app's own licks (the second needs the owner, see the question) — C-5 in the gaps chart: a 12- or 16-bar form; the band includes a soloist line (section 2) that plays about …
- `P06-2e5895f0` new step, must-have; the soloist is a public-domain melody or a line put together by code from the app's own licks (the second needs the owner, see the question) — C-6 unseen chart a fresh 32-bar chart each take from the level's progressions (Round 5 grid), style named …
- `P06-649763b7` **main** swing comping targets 100 / 112 / 120 / 132 / 140 / 160 / 200 / 220 with the band's floor, and the ballad row — Core swing tempo, target (floor 80) - 100 112 120 132 140 160 200 220-240
- `XP2830` **main** the band (drums and bass) in place of the click from the first take in time, from Level 2, in Comping and the band-style left hand. The improvisation stages and some Latin steps have a band; the other comping steps play to a click — Band. `tempo_role = band` with a floor per style (table in section 7). The click is replaced by drums and …

### SOLO-LV (25): Solo piano and Chord melody: levels, layers, merges

- `P07-8e3154fa` **main** a Solo piano step = left-hand role x chords x right-hand layer, and opens at the highest of the three; places about 150 of 226 steps by one rule. The four sub-areas by role exist; the level is still on each step. Changes levels; waits for the answer on the … — A Solo piano step is three choices, not one thing: what the left hand does (its ROLE), which chords (the …
- `P07-e3c3240f` nice to have: a block triad with a given top note (k-sharm-9) as the first chord-melody step — a block triad with a given note on top, in time (the bridge from Building) 0.6/s k-sharm-9 as a melody variant
- `P07-e82d75eb` **main** shells and rootless voicings under an improvised line from Levels 8 and 7 down to 4 and 5 (k-solo-11, -12, voicings-17). They moved to Solo piano on 12-23, their level did not. The commonest jazz texture is met far too late — k-solo-11, k-solo-12, voicings-17 L8, L8, L7 L4, L5, L5 shells or rootless voicings under an improvised line …
- `P07-c45af212` level move: Chord melody starts at Level 3 (today 5) — k-harm-13, k-tex-6 L5, L6 L3, L4 Chord melody can start once a triad with a given top note exists
- `P07-f78c352a` level move: Chord melody starts at Level 3 (today 5) — k-harm-4; k-harm-5, k-tex-12 L7; L8 L6; L7 voicing level + 1
- `P07-519a0d2f` level move — k-lh-6 L2 L4, rolled a tenth at Level 2
- `P07-fc1d1478` level move — accomp-2 L2 L3 (its two-feel variant stays at L2) four notes a bar with approach notes follows playing in 2
- `P07-d5d73b26` level move — k-comp-8, k-lh-17 L8 L5, L7 a jazz waltz is Level 5 rhythm (Round 4); stride-style comping follows stride
- `P07-1ab3c495` level move — k-souljazz-4 L4 L6 drop 2 with three alterations, two levels before drop 2 is built
- `P07-939c41ab` level move — k-cadlib-13 L8 L6 walking through substitutes: the content opens at L6
- `P07-58ec162e` level move — k-lh-10, k-bebop-7, accomp-18 L6, L7, L8 L7, L6, L7 tenths late; shells under a written line is not Level 7; …
- `P07-a9941d79` level move — accomp-1 L1 L2 Alberti at 2.5 notes/s before any piece at the level uses it
- `P07-fd09fab6` step in the wrong area — k-montuno-30, -31, -32, -33, -34; k-brazil-15 the left hand alone of a Comping montuno or bossa hand forms of …
- `P07-43d622d8` step in the wrong area — k-pop-6 "a lead sheet: tune and accompaniment", filed under Bass Left-hand harmony, layer R4
- `P07-79dfb92e` left-hand tenths (k-gig-2) from Bass to Left-hand harmony. Its tune is our own chord chart, no melody — k-gig-2 "left-hand 10ths", filed under Bass Left-hand harmony (a tenth is harmony); its tune "Evening Lamp" …
- `P07-7dafbac7` k-ctone-3 names a voicing: Chord melody, Level 6 — k-ctone-3 "drop 2 with the note on top" under Harmonize Chord melody L6 (it names a voicing, not a choice of …
- `P07-ec5efd3f` merge steps that are one; passes move with it — k-tex-2 k-harm-2, k-tune-6 a melody over two-note shells, three times
- `P07-a830f870` merge steps that are one; passes move with it — k-nola-1 accomp-3 stride, single bass
- `P07-a4c123e2` merge steps that are one; passes move with it — k-nola-4 accomp-11 stride tenths
- `P07-f22019d5` merge steps that are one; passes move with it — accomp-18 k-tex-13 stride under a melody
- `P07-7ca13a53` merge steps that are one; passes move with it — k-comp-9 voicings-11 (first variants) shells in the comp rhythms
- `P07-4e104727` merge "the next phrases" and "the rest of the head" into one step with a longer form — k-harm-4, k-harm-5 k-harm-6, k-harm-7 "the next phrases" and "the rest of the head" are more bars of the same …
- `P07-2965a75c` merge steps that are one; passes move with it — k-solo-11 k-bebop-7 shells and a right-hand line
- `P07-6dfa458c` merge steps that are one; passes move with it — the role steps accomp-9, accomp-10, accomp-17 "in more keys" and "in all keys" are the engine's key axis
- `P07-a2bd2e3c` the "left hand alone" and "guide tones" steps of each texture (18 steps) become its layers — each chord-melody texture its "LH alone" and "RH: guide tones" steps (k-tex-21 to -27, k-tex-38 to -46, …

### SOLO-NEW (8): Shells under a solo, walking by rule, classical cells, harmonizing at a fixed pulse

- `P07-8de4b9e6` **main** Classical bass and left-hand cells: each pattern under the level's progression in the right hand, and the left hand of a library piece alone. Generated, no new ids; today one plain step a level — Classical has one step per level in Bass and in Left-hand harmony. That is enough once the engine generates …
- `P07-08c47666` an unseen 8-bar melody with the player's own chords at Classical Level 8 (a fresh form of k-rbr-38) — an unseen 8-bar melody, chords of the player's choice (the LCM Grade 8 task, with your wider set) all of L1-8 …
- `P07-c371db6e` level move — k-rbr-21, k-rbr-19 L5, L7 L6, L6 Round 5's ladder: passing diminished at L6; altered dominants built at L5
- `P07-099b372a` level move — k-rbr-4 (app-melody variant) L2 L1 LCM Grade 1 does exactly this
- `P07-b7c23929` **main** held shells under an improvised line from Level 3, with one rule in the right hand; one take, two parts, counted for Solo piano. The grader exists (lhAccomp.ts, lhRung.ts); no step below Level 7 asks it. Must-have — S-1 held shells under an improvised line chart: a blues in F or B-flat, or a two-chord vamp; left hand: …
- `P07-8493d1bd` walking bass by rule (root on the change, approach before it, no pitch twice, range, every beat) from Level 5. The rules exist for the bass course (walkRules); no piano step. Must-have — S-2 walking bass by rule chart: a blues (L5), a 32-bar form (L6), any form in 12 keys (L7); left hand in …
- `P07-38f16a73` two classical patterns (repeated chords, nocturne left hand with pedal), nice to have — S-3 two classical patterns (a) repeated chords in 8ths, three notes, changing by smallest motion, under a …
- `P07-bf562252` **main** harmonizing keeps a fixed pulse (60, 70, then 90 to 110); the chord rhythm grows instead of the tempo. Today a climb to 80-100 at every level — Harmonize: pulse, fixed 60 60 70 70 70 70 90 100 110

### EAR (21): By ear: item table, fixed tempo, trading, first chords, transposition

- `P08-aeec031c` **main** the difficulty of a by-ear item is data: notes in the call, range, leaps, notes outside the key, hearings, in time or free, start shown, parts; one field rises at a time and each level has its row (3, 5, 6, 8, 8, 10, 11, 12, 16 notes). Today the level is the … — `notes` notes in the call (or chords, or bars) 3 to 16
- `P08-812ce2b5` a five-note call in a five-finger position at Level 1 (a longer form of k-ear-2) — five notes in a five-finger position, first note shown 5; a fifth; 1; 0 2; free RCM Levels 1-2 k-ear-2 …
- `P08-bcf745b5` an 11-note melody on the whole scale with an upbeat at Level 6 (a longer form of k-ear-31) — a melody on the whole scale with an upbeat 11; a tenth; 3; 1 3; timed RCM Level 8 k-ear-31 (longer variant)
- `P08-d1e70417` k-ear-7 is Harmonize a melody, Level 3 (repeats k-rbr-6): remove it from By ear, Level 8 — k-ear-7 "Harmonize a melody with I, IV, V" at Classical L8 not By ear: Solo piano > Harmonize, Level 3, a …
- `P08-feb4fb0a` k-phrase-7, -8 (4 and 8 bars of bebop at 4.4 notes a second) can not be judged as an echo: Vocabulary, shown by ear — k-phrase-7, k-phrase-8 4 and 8 bars of bebop line at 4.4 notes/s as an echo cannot be judged on fresh items; …
- `P08-56ca7a53` k-phrase-1 to -6: fixed tempo, fresh items from the lick library — k-phrase-1 to -6 tempo 72 > 100-120: a climb, in an area with a fixed tempo; fresh rule not stated keep as …
- `P08-df1c1c59` level move or an easier form a level earlier — k-ear-9 both parts at L6 L7; its upper-part variant at L6 (RCM asks the upper part only, at Level 9)
- `P08-b76b8f5f` level move or an easier form a level earlier — k-ear-32 the lower part at L7, Classical only stays; its bass-only variant opens at L5, both tracks
- `P08-5f26d767` level move or an easier form a level earlier — k-ear-10, k-ear-11 ii-V-I by ear at L6 L4 (shells), L5 (rootless): one level after the voicing is used in …
- `P08-8ebef7a4` level move or an easier form a level earlier — k-ear-15, k-ear-16 a blues and a bridge by ear at L8 L6, L7: both are plain diatonic or cyclic changes
- `P08-15f37c3c` level move or an easier form a level earlier — k-ear-13 substitutes at L8 only a two-way form ("tritone substitute or plain V?") opens at L7
- `P08-718ec215` k-ear-6 says what it asks: four bars with one secondary dominant — k-ear-6 "A progression by ear": no content stated 4 bars with one secondary dominant
- `P08-ddd4be1d` **main** transposition names its interval (a 5th, a tone, a semitone, a third, any) and both hands get a form — every Transposition step right hand only; the interval is never stated add interval and hands (section 5)
- `P08-64c3608c` a left-hand form of every melody item from Level 3 — Melody by ear, Classical left hand appears twice (k-ear-25, k-ear-32) a left-hand form of every item from …
- `P08-280674c6` new step, must-have; triads and progressions by rule, melodies only from public-domain tunes, calls only from the app's licks — E-1 triad, major or minor the app shows the root and plays a root-position triad once; the learner plays the …
- `P08-c1c1cf19` new step, must-have; triads and progressions by rule, melodies only from public-domain tunes, calls only from the app's licks — E-2 I or V? the app plays a 4-bar public-domain melody in C, G or F with a triad under each bar (I or V, root …
- `P08-01dcd54a` new step, must-have; triads and progressions by rule, melodies only from public-domain tunes, calls only from the app's licks — E-3 trading the band plays; the app plays a call of 1 bar (L3-4), 2 bars (L5-7) or 4 bars (L8) drawn from the …
- `P08-177d5d16` new step, nice to have — E-4 where does it go? the band plays 4 bars: I, then a secondary dominant or a ii-V aimed at ii, IV, V or vi, …
- `P08-d386f197` new step, must-have; triads and progressions by rule, melodies only from public-domain tunes, calls only from the app's licks — E-5 modulation and one chromatic chord 8 bars in four parts or in keyboard style: a phrase that moves to V, …
- `P08-31f62e35` nine optional singing steps, microphone only, never counted; nice to have (the voice course already sings and measures) — V-0 to V-8 section 6. Nice , microphone only
- `P08-6701cfe6` **main** by ear plays at one fixed tempo per level (72 to 88; trading 100 to 160 with the band); nothing climbs in tempo. Today 72 > 88 at every level and a climb in k-phrase — Tempo of the call (fixed); trading with the band 72 72 76 80; 100 80; 112 84; 120 88; 132 88; 144 88; 160

### READ (21): Reading: levels by features, lead sheet at sight, quick study

- `P09-08ca1b3d` **main** each reading level defined by the features of ABRSM's table (hands, position, keys, meters, note values, chords, marks), as data the generator and the library cuts both obey. A level table exists (reading/phraseMarks.ts, stages.ts); not compared feature by … — Take ABRSM's sight-reading table as the definition of each level. It says, grade by grade, what is new: hands …
- `P09-9685cf5f` level move or redefinition — k-first-8 L1 L0 control-11 already asks the left hand to read at L0
- `P09-618e8f21` level move or redefinition — k-read-3 L2 L3 leaving the five-finger position is Grade 3
- `P09-4da7afd9` level move or redefinition — k-read-9 L6 L4 two-note chords are Grade 3
- `P09-93a2e2ca` level move or redefinition — k-read-11 L7 L6 four-part chords with two notes in a hand are Grade 5
- `P09-c0a044c1` level move or redefinition — k-read-13 L8 L7 tempo and meter changes are Grade 7
- `P09-b0ebfd63` level move or redefinition — k-read-14 L8 L7, with a simpler form at L6 the only Jazz step cannot be the last
- `P09-4fb82463` level move or redefinition — k-read-7 "minor keys" L4 stays, redefined minor keys are read from the first grade (D minor at Initial); what …
- `P09-4bbcf803` level move or redefinition — 6/8 inside k-read-10 L6 plain sight at L4 6/8 is Grade 4; the quick-study format stays at L6
- `P09-1ad54ff9` note-finding (k-first-7, -8) at Level 0 without a pulse, not as sight-reading — k-first-7 and k-first-8 are note-FINDING, not sight-reading (no pulse, no continuity). They are the right …
- `P09-46be97ca` **main** the lead sheet at sight, Jazz Levels 4-8: a public-domain melody over roots, shells, then rootless voicings, with repeats and a coda at Level 8. Must-have — R-1 lead sheet at sight a fresh 8-bar lead sheet (public-domain melody, chord symbols above); look 30 s; …
- `P09-39b3c4a8` a form of an existing step, must-have — a melody divided between the hands k-read-1 1 must (RCM's Level 1-2 form; the bridge to hands together)
- `P09-c02e8a5d` a form of an existing step, must-have — plain 6/8 at sight k-read-10 4 must
- `P09-dd9d776f` a form of an existing step, must-have — a chart with slashes and three written hits k-read-14 6 (Jazz) must
- `P09-26f09250` a form of an existing step, nice to have — syncopation and a slowing at the end control-12 5 nice
- `P09-cb78f3f2` a form of an existing step, must-have — triplets, clef change, pedal marks k-read-5 6 must (Classical L6 otherwise has one sight step)
- `P09-a6dc8a5b` a form of an existing step, must-have — a 16-bar fragment of a library piece three levels down the library 7 must (Classical L7 otherwise has one …
- `P09-6872c05d` a form of an existing step, nice to have — three-note and spread chords k-read-8 8 nice
- `P09-182dd712` a form of an existing step, nice to have — the marks: one Touch gate on a sight item (loud or soft as written, short or long as written) every step from …
- `P12-85632f13` a rule for quick study: two minutes with free tries, one graded take, one level harder. Two steps carry the name, no rule — B14 Quick study 120 seconds with free tries, one graded take, the item one level harder Round 9
- `P12-629b26ed` at Levels 7-8 two takes for one item, because the board's test is longer than 40 seconds — B15 Take length: ABRSM's sight tests at Grades 7-8 are longer than 40 seconds two takes per item; …

### POOL (5): Pools of real melodies, licks above Level 4, two renamings

- `P06-5620123c` rename the comping steps "through the head" to "through the form": they use the changes only — k-tune-1 to -5 "through the head" a head is a melody; 33 variants each means 33 tunes rename them "through …
- `P08-7cb7a8b9` by-ear fragments from public-domain tunes and library pieces, about 40 a level at Levels 2-4 (today built by rule there) — 2-4 fragments of 6 to 8 notes cut at phrase marks from public-domain folk and hymn tunes and from library …
- `P08-83e954d8` Classical Levels 5-8: about 40 excerpts a level (today 3 a level at 4, 5, 7, 8) — 5-8 Classical fragments of 9 to 16 notes, and two-part fragments, from library pieces of two levels below …
- `P08-5de40782` licks for Levels 5-8 (none above Level 4 today), only from verified sources or the owner's rules — 3-8 Jazz the lick library (today Levels 1-4: about 40 licks) and fragments of public-domain blues and song …
- `P12-0a830aee` **main** size and tags of the pools of real melodies: reading about 150 items a level (12 at Level 2, 25 at 3, none at 7), harmonizing 24 (4 minor tunes in all), by ear 40. Sources only from what we hold: the library, public-domain songs, the licks; rule-made patterns … — E3 Is there already a pool of public-domain melodies and fragments, and how large? reading needs about 150 a …

### REP-LIB (12): Library tags, the shelf above Level 8, levels of pieces, the 11 old steps

- `P10-93d101f6` Joplin's School of Ragtime exercises tagged as rhythm studies, not finger work — 4 2 12, of which 6 are Joplin's School of Ragtime exercises 8 the ragtime exercises are RHYTHM studies; as …
- `P10-e89ff59a` Scriabin's C-sharp minor etude: a slow chordal piece, harder than Level 6; check level and kind — 6 2 7 (Czerny op. 849, op. 299; Scriabin) 8 Scriabin's C-sharp minor étude is a slow chordal piece, not a …
- `P10-c170a526` **main** a shelf above Level 8 for 17 pieces and 6 etudes that RCM lists for its diploma. What was learned stays learned — Beethoven, "Pathétique", three movements 8 beyond 8 RCM diploma list (a)
- `P10-07662f5e` check the Partita movements one by one (needs a source) — Bach, Partita movements 6, 7, 8 check one by one RCM lists the complete Partitas for its diploma (a); single …
- `P10-0827eaaf` level of a library piece, by RCM's list — Joplin, Solace 5 7 or 8 RCM 10 (a)
- `P10-86bccb58` level of a library piece, by RCM's list — Bach, Prelude in C minor (complete) 8 7 RCM 9 (a)
- `P10-19b7009c` level of a library piece, by RCM's list — Bach, WTC I preludes nos. 6, 8, 9 and fugue no. 10 6 7 RCM puts the WTC at 9 and 10 (a)
- `P10-9476f728` **main** a `work` tag: movements and variations of one work. Whether only one per work counts waits for the owner — One work, many entries: K. 331 (8 entries), the Pathétique (3), K. 457 (3), K. 545 (3 across Levels 5-6), …
- `P10-9e31dac8` **main** tags on every library entry: work, list (Baroque, Classical, later, rag), sections, more etude kinds. Tempo, character, period, technique and licence exist — `work`, `list`, `mark`, `sections`, etude tags data on every library entry must
- `P10-1c6d0269` **main** a check, not a limit: a library piece whose densest bars at its target are over 1.6 x the level speed is flagged (level too low or tempo too high) — Level check: peak load at the learned target, at most (1.6 x level speed) 2.9 3.2 3.5 4.3 5.3 6.4 7.7 8.5 9.4
- `P12-d4211a40` **main** retire the 11 piece steps (k-classic, k-first-9, k-harm-1): every library piece gives its sections through the same coach. Five disagree with the library about their level — C13 Retire the 11 piece drill steps once every library piece exposes its sections? proposed Round 10

### REP-STD (16): Standards: levels, doubles, more changes at 7-8; memory forms

- `P10-b5c39aae` level of one standard moved; its level follows its hardest progression, tempo and form — Donna Lee 4 7 fast bebop changes with chains of ii-Vs
- `P10-19734d50` level of one standard moved; its level follows its hardest progression, tempo and form — Groovin' High 3 5 ii-Vs to remote degrees
- `P10-5b2a58fa` level of one standard moved; its level follows its hardest progression, tempo and form — I Got Rhythm; Rhythm changes (three entries) 4 5, and one entry two chords a bar; your own Improvisation …
- `P10-433f60bb` level of one standard moved; its level follows its hardest progression, tempo and form — Stella by Starlight; Have You Met Miss Jones? 5 6 remote ii-Vs; a bridge moving by major thirds
- `P10-8c9e8a84` level of one standard moved; its level follows its hardest progression, tempo and form — Along Came Betty 6 7 non-functional changes
- `P10-725220b6` level of one standard moved; its level follows its hardest progression, tempo and form — Countdown 7 8 Coltrane changes at speed
- `P10-75c03668` level of one standard moved; its level follows its hardest progression, tempo and form — Blue Bossa 5 4 minor ii-V and one key change: a first-year tune (b)
- `P10-98786e89` level of one standard moved; its level follows its hardest progression, tempo and form — There Will Never Be Another You 6 5 diatonic with secondary dominants
- `P10-7b45e5f1` level of one standard moved; its level follows its hardest progression, tempo and form — Autumn Leaves 3 3 or 4 needs the minor ii-V-i, which Round 5 opens at 4; at 3 only with the app supplying …
- `P10-f8380e5c` level of one standard moved; its level follows its hardest progression, tempo and form — Cantaloupe Island, Maiden Voyage 1, 2 stay, as vamps sus chords are Level 4 voicings; here the voicing must …
- `P10-d13270d4` entries with the same changes count once — So What / Impressions; Impressions 1 one entry the same changes
- `P10-49e07b3d` entries with the same changes count once — Cherokee; Ko-Ko 7 one set of changes Ko-Ko is played on Cherokee's changes (b)
- `P10-769fdb6d` entries with the same changes count once — Giant Steps; Giant Steps (slow practice) 8 one tune the slow form is a tempo, not a tune
- `P10-62e5801d` **main** from memory as an achievement on a piece: one section, the whole, start anywhere, a week later cold. Approved by the owner as an achievement. The whole by heart exists; the other three do not — Y-1 a section from memory one section of a learned piece, score hidden `piece` measures on the section
- `P10-5341cd62` three more sets of changes at Levels 7 and 8 each, chords only (Level 8 has two) — Level 7-8 standards changes only: three more sets at each must for 8, nice for 7
- `P12-fb8ecdb2` a standard with the band off, from Level 5: the left hand carries the bass or stride. Nice to have — B20 A standard's run with the band by default; "band off" as a variant from Level 5 Round 10

### IMP-ENG (13): Improvisation engine: frame, rule count, what repeats, opening the next step, keys, hands

- `P12-9a70c393` **main** 6ths and 10ths in both hands open at Level 7, not 5. APPROVED (variationAxes.ts hands-6th, hands-10th) — D1 Your own open question in section 14: at which level does each left-hand doubling open (today: line alone …
- `I00-cbb861c3` **main** at Levels 0-2 the step's rule repeats and the key or the tempo changes on every take; the partner changes from Level 3. APPROVED. Today a drawn rule never repeats twice in a row at any level — At Levels 0–2 the rule of the step repeats and the key or tempo changes. ‘Never the same combination twice’ …
- `I00-5dfff311` **main** rules counted in one take: 1 at Levels 0-2, 2 at 3-5, 3 at 6-8, the stage's own rules included; a new rule is alone on its first take. APPROVED. Today the added rules obey it, but the stages carry two or three rules of their own, even at Level 0 (0c two, 2a … — 1. Rules per take 1 at Levels 0–2, 2 at Levels 3–5, 3 at Levels 6–8. A new rule is played alone on its first …
- `I00-16e91f4a` stage 1c straight at Level 1 (it swings today); swing from Level 2, unless the Level 1 swing step of Time exists first — Stage 1c is in swing at Level 1; swing eighths are at Time Level 2. I run it straight.
- `I00-495807fb` **main** the scale shown is a frame: graded in full only when it is the take's rule; otherwise notes outside are marked and only a floor of about 70 % inside fails the take. APPROVED. Today "inside" is a graded rule in most stages — Frame form, key, feel, tempo, the grid (the fastest note value), and the scale or pool shown on the chart …
- `I00-afb56cb8` **main** one clean take at the opening tempo opens the next step of the path, while the earlier one keeps climbing. Opens, does not pass. Today steps open by level — Opening the next step: one clean take at the opening tempo.
- `I00-043831f9` **main** each rule says whether speed matters for it: a miss on a rest, an ending, a register or a loudness holds the tempo; fast challenge takes only where speed matters, slow ones on ballads and long notes. Not found as data — whether tempo matters for it (yes or no);
- `I00-9dfa9180` **main** each rule has a light form (a wider window, a smaller count) for the easier take at Levels 0-2, where the only rule can not be removed — its light form, for the easier take;
- `I00-df26f10c` both hands on the line keep their own tempo record and open at about 70 % of the one-hand tempo (a guess) — Both hands on the line. Octaves, 6ths and 10ths keep their own tempo record, like your combinations, and open …
- `I00-e19b6da5` **main** octaves in both hands from Level 4 only on five-note pools, over chord changes from Level 6. APPROVED. Today over any stage from Level 4 — Octaves (hands-8ve) 4 4 on five-note pools; 6 over changes pentatonic and blues steps in one hand position; …
- `I00-33c54195` a link to Free play after a level piece, a passed round, a clean challenge and in the last minutes. Nice to have — after the first clean take of a level piece;
- `XI96` a note faster than the step's grid counts as a timing fault, so "quarters only" needs no rule of its own. Not checked how the grid is chosen today — The grid is enforced by the time check. A step in quarters is judged on the quarter-note grid, so an eighth …
- `XI1075` no left-hand form is needed to pass Levels 3-5; from Level 6 the round's pool holds the octaves step — For the level. No left-hand form is needed to pass Levels 3–5. From Level 6 the pool of the promotion round …

### IMP-RULE (28): Rule table: one home and share per rule, 24 new or changed rules, doubles merged

- `I00-06e55eb6` **main** each rule has one home step, the level it opens at, and its share, as data. The shares are starting values (owner). About half the rules open at another level in code — Rules. Every rule id in your section 9 has a home, a counted event and a share. Seven are merged, dropped or …
- `I00-c41fca54` new rule: eighths in pairs inside a phrase with a longer note — +pair phrases that hold one eighth pair or more and one note of a quarter or longer 80% 1.1
- `I00-df02dbb7` triplets as ONE group a phrase leading to a longer note; in code the rule asks triplets throughout — triplets phrases with exactly one triplet group that leads to a longer note on a beat 2 of 3 lines 3.3
- `I00-6206fbf6` a line of unbroken eighths for a bar or more; in code the rule asks the eighth grid only — eighths lines of unbroken eighths with no gap longer than an eighth each line asked 4.3
- `I00-17da374e` new rule, countable — +rhythm-by-phrase phrases played in the value the app named for them 80% 4.6
- `I00-2b96e7e3` new rule, countable — +trip-then-eighths figures with a rising triplet group followed by falling eighths 1 per 4 bars 5.7
- `I00-f419f2ee` new rule, countable — +double-time passages of 2 bars or more in sixteenths, on the grid 80% 7.7
- `I00-a59068ee` new rule, countable — +group-3 the loudest notes, on every third eighth for 4 bars, then a note on beat 1 80% 8.4 Same velocity …
- `I00-6e807c86` passing half steps that resolve; in code "chromatic" is a line of half steps only — chromatic notes outside the scale that last an eighth or less and move on by a half step 90% of the outside …
- `I00-7b2e27f1` end on the home note, held two beats: end-chord-tone with one target — +end-home phrase endings on the home note, held 2 beats 80% 0.7
- `I00-aea40f8c` new rule: the 3rd turns minor over IV in the blues (generated by rule) — +third-switch lines of the blues: the major 3rd in the I lines; over IV the minor 3rd and no major 3rd all 3 …
- `I00-719b0802` chord tones on beats 1 and 3 as a rule of its own; measured today, not a rule — +ct-on-beats played beats 1 and 3 that carry a chord tone 80% 3.4
- `I00-c3e187ba` **main** a real "7th falls to the 3rd" rule. In code "connect" only asks a step or less at the change. Steps 4.2, 7.1 and 7.2 stand on it — connect changes where the last note is the 7th of the old chord and the first is the 3rd of the new one 75% …
- `I00-1bc26d45` new rule, countable — +land-one lines that end on a chord tone on beat 1 75% 4.3
- `I00-96cfb9d0` new rule, countable — +section-start 8-bar sections where a phrase starts within 2 beats of the section line all 4 6.6
- `I00-9f209e91` a phrase repeated exactly an octave away; in code reg-octave keeps the chorus inside one octave. Nice to have — reg-octave a phrase repeated exactly an octave away 1 per 8 bars after 3.5
- `I00-987475df` new rule, countable — +answer-own, call-response (space-call) answers that start and end inside their bars and differ from the call …
- `I00-ec1d935f` new rule, countable — +exact-repeat a one-bar phrase and its repeat, same pitches and rhythm, one slip allowed 3 of 4 1.6
- `I00-7ee9d8c2` new rule, countable — +line-phrase 4-bar lines that hold exactly one phrase all 3 2.2
- `I00-b6056a76` new rule, countable — +rest-2 4-bar units with 2 beats of rest or more 90% 7.3
- `I00-67f3b23c` new rule for three choruses (density and top note rise, then thin out) — +chorus-plan note count and top pitch rise from chorus 1 to chorus 3; density falls in the last 4 bars all …
- `I00-92f948e7` silence in the band's bars and entries on time, for the trading stage beyond Level 8 — +trade bars of the band with no note start; re-entries on time all; 90% 8.6
- `I00-846f4ec8` the hands trade phrases by register — +hands-trade phrases that alternate between the registers of the two hands without overlap 90% after 4.5
- `I00-05757af3` two octaves apart (from Level 5); one octave exists — hands-8ve, +hands-15 right-hand notes with the same note one (two) octaves below, inside the hands-together …
- `I00-a8f16e80` block chords with the top note doubled an octave below (from Level 7) — +locked block chords in the right hand whose top note is doubled an octave below by the left 85% after 7.5
- `I00-c09d3003` **main** one rule for one test: "scale" into "inside", "chord-tones" into the chord-tone pool, "guide-tones" into 3rds and 7ths, the two doubles of rest and call; "leap, then step back" dropped — scale merged into inside The same test.
- `I00-f45edef8` the rule "left-hand shells" leaves Improvisation; it is Solo piano (owner 12-22) — lh-shells moved to Solo piano The left hand has its own job.
- `XI263` one definition of where a phrase ends: two beats of silence. In code one beat (phraseOrg.ts); decide once for all phrase rules — A phrase ends when 2 beats of silence follow it. ‘After 2.2’ means: joins the rotation once step 2.2 has one …

### IMP-VOC (13): Vocabulary: words, cells, own licks

- `I00-ca789383` rhythm words and three-note patterns made by rule (every order of a few notes), no composed words — V0.1 three rhythm words of one bar, on one note no band: free tempo first, then with the click, 66 > 84 all …
- `I00-7c33058f` rhythm words and three-note patterns made by rule (every order of a few notes), no composed words — V0.2 three-note words: up (C D E), down (E D C), turn (D E C) free tempo, then timed, in C and in G the same …
- `I00-ba5c86d6` rhythm words and three-note patterns made by rule (every order of a few notes), no composed words — V0.3 the same words from each note of the five-note pool timed, 66 > 84 the same new
- `I00-9b4a1eda` one named word or cell every four bars, a light form of the lick duty — V0.4 duty: one named word in every 4 bars over the vamp with the band, 66 > 84 windows that hold the word in …
- `I00-1daceb6a` 1-2-3-5 cells from Level 1 (jazz-2 is Level 2 at 2.5 notes a second) — V1.1 the cell 1-2-3-5 up and 5-3-2-1 down, in C, G and F free tempo, then timed in eighths, 54 > 68 all notes …
- `I00-b4a139ad` 1-2-3-5 cells from Level 1 (jazz-2 is Level 2 at 2.5 notes a second) — V1.2 the cell from each note of the pentatonic, up and down the scale timed, 54 > 68 the same a new form of …
- `I00-e51b45e2` rhythm words and three-note patterns made by rule (every order of a few notes), no composed words — V1.3 two more words (3-5-6-5 and 6-5-3-1), then two cells joined timed the same new
- `I00-fd1bc0b2` one named word or cell every four bars, a light form of the lick duty — V1.4 duty: one cell in every 4 bars over I–V with the band, 54 > 68 windows that hold the cell; 3 of 4 …
- `I00-5e5eb2a8` two blues riffs, only from the existing licks or a verified source — V2.1 two blues riffs of 2 bars with the band, 60 > 76 all notes right and in time new; uses the licks ‘The …
- `I00-64b0bfc6` the blue 3rd and 5th bending up, each hand, from the licks we have — V2.2 the blue 3rd bending up (b3 to 3), then b5 to 5, inside the pentatonic free tempo, then timed, each hand …
- `I00-856da240` 1-2-3-5 cells from Level 1 (jazz-2 is Level 2 at 2.5 notes a second) — V2.3 1-2-3-5 on the roots of I, IV and V timed in eighths, 60 > 76 (2.5/s) the same jazz-2
- `I00-0267b581` a two-bar line taken by ear, then played in two more keys — V7.3 one of the app’s 2-bar lines taken by ear, then played in two more keys By ear gives the line; the …
- `I00-7fcc4fdd` four licks of the player's own, written out by the app, then in three keys. Saving a line to Encore exists; the keys and the step do not — V8.3 four licks of your own: recorded, written out by the app, then played in three keys timed against the …

### IMP-A (64): Lines, Levels 0-2: 24 steps

- `I00-2c86eed6` step 0.1: key, form, note values and start > target tempo (tempo numbers wait for the answer on improvised speed) — Frame: C in any octave · free time · a drone on C, 30 seconds · no tempo.
- `I00-c525c151` **main** of step 0.1 "One note, free time": the graded rule and its share — Rule: one-note.
- `I00-feaf03bd` step 0.2: key, form, note values and start > target tempo (tempo numbers wait for the answer on improvised speed) — Frame: C and D shown · quarters and halves · C vamp, 8 bars · 66 > 84 (1.4/s).
- `I00-e157ba3b` **main** of step 0.2 "Quarter notes on the beat": the graded rule and its share — Rule: quarters.
- `I00-bcd937a8` step 0.2: the prerequisite as an edge of the one offer gate — Needs first: Time: the beat in quarters (k-rhythm-17, Level 0).
- `I00-be18f91b` step 0.3: key, form, note values and start > target tempo (tempo numbers wait for the answer on improvised speed) — Frame: C and D shown · quarters and halves · drone or vamp, 16 bars · 66 > 84.
- `I00-4afb2c36` **main** of step 0.3 "Play two bars, rest two": the graded rule and its share — Rule: rest-bar.
- `I00-54798eee` step 0.4: key, form, note values and start > target tempo (tempo numbers wait for the answer on improvised speed) — Frame: C, D, E · quarters and halves · vamp, 8 bars · 66 > 84.
- `I00-01a46593` **main** of step 0.4 "Three notes": the graded rule and its share — Rule: pool-three.
- `I00-94855975` step 0.4: the prerequisite as an edge of the one offer gate — Needs first: Technique: five fingers in C (k-first-1, Level 0).
- `I00-d8d91828` step 0.5: key, form, note values and start > target tempo (tempo numbers wait for the answer on improvised speed) — Frame: C, D, E shown · quarters and halves · vamp; the band plays one bar, the player answers one bar, 8 …
- `I00-6a38dc28` **main** of step 0.5 "Answer the band’s rhythm": the graded rule and its share — Rule: +answer-own.
- `I00-bb9a3488` step 0.5: the prerequisite as an edge of the one offer gate — Needs first: Time: tap the beat along a piece (k-rhythm-16, Level 0). By ear has no rhythm step at this level.
- `I00-e1517744` step 0.6: key, form, note values and start > target tempo (tempo numbers wait for the answer on improvised speed) — Frame: C, D, E, G, A · quarters and halves · vamp, 8 bars · 66 > 84.
- `I00-21e93334` **main** of step 0.6 "Five notes": the graded rule and its share — Rule: inside.
- `I00-abd64132` step 0.6: the prerequisite as an edge of the one offer gate — Needs first: Technique: five-finger positions (k-first-5, Level 0).
- `I00-a2768369` step 0.7: key, form, note values and start > target tempo (tempo numbers wait for the answer on improvised speed) — Frame: five notes shown · quarters and halves · C vamp, 8 bars · 66 > 84.
- `I00-0fe7e9c4` **main** of step 0.7 "End at home": the graded rule and its share — Rule: +end-home.
- `I00-2aa0e7d6` step 0.8: key, form, note values and start > target tempo (tempo numbers wait for the answer on improvised speed) — Frame: five notes shown · quarters and halves · C, C, G, C played twice, then the same form in G · 66 > 84.
- `I00-43efdd17` **main** of step 0.8 "Level piece: I and V": the graded rule and its share — Rule: one per take from Level 0: rest-bar, pool-three, steps, inside, +end-home, +answer-own.
- `I00-c7af07a6` step 1.1: key, form, note values and start > target tempo (tempo numbers wait for the answer on improvised speed) — Frame: C major pentatonic · quarters and straight eighths, four in a row at most · C vamp, 8 bars · 54 > 68 …
- `I00-5c300f8a` **main** of step 1.1 "Quarters with eighth pairs": the graded rule and its share — Rule: +pair.
- `I00-fbcf51f6` step 1.1: the prerequisite as an edge of the one offer gate — Needs first: Time: quarters and halves (k-rhythm-19, Level 1). Time has no eighth-note step before Level 2; …
- `I00-fe18d86e` step 1.2: key, form, note values and start > target tempo (tempo numbers wait for the answer on improvised speed) — Frame: C pentatonic · quarters and eighth pairs · C vamp, 8 bars · 54 > 68.
- `I00-289dca93` **main** of step 1.2 "End on a chord tone": the graded rule and its share — Rule: end-chord-tone (C, E or G).
- `I00-b91fcdb5` step 1.2: the prerequisite as an edge of the one offer gate — Needs first: Harmony: chord symbols as block chords (k-first-10, Level 1).
- `I00-33c39c85` step 1.3: key, form, note values and start > target tempo (tempo numbers wait for the answer on improvised speed) — Frame: C pentatonic · a one-bar rhythm shown and played by the band · vamp, 8 bars · 54 > 68.
- `I00-7c961eb9` **main** of step 1.3 "A given rhythm, your notes": the graded rule and its share — Rule: same-rhythm.
- `I00-9bf130ef` step 1.3: the prerequisite as an edge of the one offer gate — Needs first: Sight-reading: five fingers with 8ths and rests (k-read-2, Level 1), or the rhythm by ear.
- `I00-2fb447b6` step 1.4: key, form, note values and start > target tempo (tempo numbers wait for the answer on improvised speed) — Frame: C pentatonic · quarters and eighth pairs · C, C, G, G twice · 54 > 68.
- `I00-dcd914ce` **main** of step 1.4 "Two chords: I–V": the graded rule and its share — Rule: target-ct (over G the targets are G and D).
- `I00-b5391f1e` step 1.4: the prerequisite as an edge of the one offer gate — Needs first: Harmony: I and V named from the chart (Level 1).
- `I00-1a06910f` step 1.5: key, form, note values and start > target tempo (tempo numbers wait for the answer on improvised speed) — Frame: C pentatonic in two hand positions an octave apart · quarters and eighth pairs · I–V, 8 bars · 54 > 68.
- `I00-90b6bb42` **main** of step 1.5 "Rise, fall, arch": the graded rule and its share — Rule: rise, fall or arch, as named for the take.
- `I00-f8477590` step 1.6: key, form, note values and start > target tempo (tempo numbers wait for the answer on improvised speed) — Frame: C pentatonic · quarters and eighth pairs · vamp or I–V, 8 bars · 54 > 68.
- `I00-57c3fda2` **main** of step 1.6 "Say it twice": the graded rule and its share — Rule: +exact-repeat.
- `I00-9c2d9202` step 1.6: the prerequisite as an edge of the one offer gate — Needs first: By ear: three notes, by step and with skips (k-ear-2, Level 0).
- `I00-0bb0e4a4` step 1.7: key, form, note values and start > target tempo (tempo numbers wait for the answer on improvised speed) — Frame: C pentatonic · quarters and eighth pairs · C, F, G, C twice · 54 > 68.
- `I00-763c21d5` **main** of step 1.7 "Three chords: I–IV–V": the graded rule and its share — Rule: target-ct (over F the targets are C and A).
- `I00-8b128f5d` step 1.7: the prerequisite as an edge of the one offer gate — Needs first: Harmony: chord symbols (Level 1).
- `I00-c4fa56c6` step 1.8: key, form, note values and start > target tempo (tempo numbers wait for the answer on improvised speed) — Frame: the pentatonic of the key · quarters and eighth pairs · I–V or I–IV–V, 8 bars, in C, G and F · 54 > 68.
- `I00-811788be` **main** of step 1.8 "Level piece": the graded rule and its share — Rule: one per take from Levels 0–1.
- `I00-841e3dfc` step 2.1: key, form, note values and start > target tempo (tempo numbers wait for the answer on improvised speed) — Frame: C minor pentatonic · quarters and swing eighths, four in a row at most · C7 vamp, 8 bars · 60 > 76 …
- `I00-063c30b4` **main** of step 2.1 "Swing eighths": the graded rule and its share — Rule: +pair. The swing is judged by the time check on the swing grid and gives evidence to Time.
- `I00-c451fdb9` step 2.1: the prerequisite as an edge of the one offer gate — Needs first: Time: swing 8ths with the click on 2 and 4 (k-vocab-1, Level 2); Technique: minor pentatonic …
- `I00-e641f86f` step 2.2: key, form, note values and start > target tempo (tempo numbers wait for the answer on improvised speed) — Frame: C minor pentatonic · quarters and swing eighths · basic blues in C, one chorus · 60 > 76.
- `I00-834d84e2` **main** of step 2.2 "The 12-bar form": the graded rule and its share — Rule: +line-phrase: one phrase in each 4-bar line.
- `I00-f51554a5` step 2.3: key, form, note values and start > target tempo (tempo numbers wait for the answer on improvised speed) — Frame: C minor pentatonic · swing eighths · blues in C · 60 > 76.
- `I00-843f37ab` **main** of step 2.3 "Start off the beat": the graded rule and its share — Rule: start-and.
- `I00-f9c897d9` step 2.3: the prerequisite as an edge of the one offer gate — Needs first: Time: rests counted, back in on the beat (k-rhythm-20, Level 2).
- `I00-4a22a2d5` step 2.4: key, form, note values and start > target tempo (tempo numbers wait for the answer on improvised speed) — Frame: three to five notes of the minor pentatonic · swing eighths · blues in C · 60 > 76.
- `I00-baed4360` **main** of step 2.4 "Riff blues": the graded rule and its share — Rule: motif: a 2-bar riff in bars 1–2, the same riff in bars 5–6, a different answer in bars 9–10.
- `I00-e6ef1272` step 2.4: the prerequisite as an edge of the one offer gate — Needs first: Vocabulary V2.1.
- `I00-c2d68dee` step 2.5: key, form, note values and start > target tempo (tempo numbers wait for the answer on improvised speed) — Frame: C minor pentatonic plus E and Gb · swing eighths · C7 vamp, then blues in C · 60 > 76.
- `I00-e93da276` **main** of step 2.5 "Half step into the 3rd and the 5th": the graded rule and its share — Rule: duty-chrom in its first form: Eb to E, or Gb to G, the first note shorter than a beat, once in each …
- `I00-edc0265a` step 2.5: the prerequisite as an edge of the one offer gate — Needs first: Vocabulary V2.2.
- `I00-7771c453` step 2.6: key, form, note values and start > target tempo (tempo numbers wait for the answer on improvised speed) — Frame: C major pentatonic plus Eb · swing eighths · blues in C · 60 > 76.
- `I00-c733b49e` **main** of step 2.6 "Bridge 1: one note changes": the graded rule and its share — Rule: +third-switch: E in the lines on C7; over F7, Eb and no E.
- `I00-64453fd6` step 2.6: the prerequisite as an edge of the one offer gate — Needs first: Harmony: 7th chords in root position (voicings-2, Level 2).
- `I00-5ffdb6d0` step 2.7: key, form, note values and start > target tempo (tempo numbers wait for the answer on improvised speed) — Frame: the 3rd and 7th of each chord, written on the chart (C7: E, Bb. F7: A, Eb. G7: B, F) · whole and half …
- `I00-b94a4f21` **main** of step 2.7 "Bridge 2: guide tones on the blues": the graded rule and its share — Rule: pool-37.
- `I00-6f08c173` step 2.7: the prerequisite as an edge of the one offer gate — Needs first: Harmony: guide tones, the 7th falls to the 3rd (k-vl-3, Level 2).
- `I00-82cf1d9b` step 2.8: key, form, note values and start > target tempo (tempo numbers wait for the answer on improvised speed) — Frame: minor pentatonic or the pool of 2.6 · quarters and swing eighths · blues, one chorus, in C, G and F · …
- `I00-3c19cc02` **main** of step 2.8 "Level piece": the graded rule and its share — Rule: one per take from Levels 0–2.

### IMP-B (67): Lines, Levels 3-5: 24 steps

- `I00-7806b696` step 3.1: key, form, note values and start > target tempo (tempo numbers wait for the answer on improvised speed) — Frame: the tones of the chord sounding, shown on the chart · halves and quarters · first C, C, F, F, G, G, C, …
- `I00-c8bf0682` **main** of step 3.1 "Chord tones only": the graded rule and its share — Rule: triad, then pool-ct.
- `I00-756afd93` step 3.1: the prerequisite as an edge of the one offer gate — Needs first: Technique: major and minor triads (arpeggios-1, arpeggios-22, Levels 0–1); Harmony: 7th chords …
- `I00-0bac714d` step 3.2: key, form, note values and start > target tempo (tempo numbers wait for the answer on improvised speed) — Frame: the pentatonic of the key plus the 3rd of each chord · quarters and swing eighths in groups · blues in …
- `I00-c20cd91c` **main** of step 3.2 "3rd on beat 1": the graded rule and its share — Rule: target-3. Its first partner is rest-bar.
- `I00-be6e88db` step 3.3: key, form, note values and start > target tempo (tempo numbers wait for the answer on improvised speed) — Frame: C minor pentatonic · quarters and eighth triplets · a slow blues in C · 50 > 62 (3.1/s inside the …
- `I00-fcb5616b` **main** of step 3.3 "Triplets": the graded rule and its share — Rule: triplets: one group in each phrase, leading to a longer note on a beat.
- `I00-0252ee37` step 3.3: the prerequisite as an edge of the one offer gate — Needs first: Time: 8ths, triplets and 16ths over the beat (k-rhythm-1, Level 2).
- `I00-57c1d2dd` step 3.4: key, form, note values and start > target tempo (tempo numbers wait for the answer on improvised speed) — Frame: the scale of each blues chord · quarters, swing eighths and single triplet groups · blues in C · 74 > …
- `I00-7b85c47e` **main** of step 3.4 "Chord tones on 1 and 3, all three values": the graded rule and its share — Rule: +ct-on-beats.
- `I00-14fb2d7f` step 3.4: the prerequisite as an edge of the one offer gate — Needs first: Technique: the scale from any degree (k-switch-1, Level 2). C Mixolydian is the F major scale …
- `I00-7ebe6f71` step 3.5: key, form, note values and start > target tempo (tempo numbers wait for the answer on improvised speed) — Frame: D Dorian · quarters and swing eighths · Dm7 vamp, 8 or 16 bars · 74 > 92.
- `I00-852c1d6a` **main** of step 3.5 "Dorian vamp": the graded rule and its share — Rule: colour: the 6th (B) on a beat in each phrase.
- `I00-abef7738` step 3.5: the prerequisite as an edge of the one offer gate — Needs first: Technique: Dorian, each hand (scales-19, Level 3).
- `I00-4bc1906e` step 3.6: key, form, note values and start > target tempo (tempo numbers wait for the answer on improvised speed) — Frame: 3rds and 7ths written on the chart · whole and half notes · Dm7, G7, Cmaj7, Cmaj7 twice · 80 > 100 …
- `I00-6828c141` **main** of step 3.6 "First ii–V–I: guide tones": the graded rule and its share — Rule: pool-37.
- `I00-0857d0e0` step 3.6: the prerequisite as an edge of the one offer gate — Needs first: Harmony: shells ii–V–I (voicings-3) and the falling 7th (k-vl-3), both Level 2.
- `I00-18f64e52` step 3.7: key, form, note values and start > target tempo (tempo numbers wait for the answer on improvised speed) — Frame: chord tones · quarters and swing eighths in groups of four · ii–V–I in C · 74 > 92.
- `I00-09c3da98` **main** of step 3.7 "Guide tone, then arpeggio": the graded rule and its share — Rule: arpeggio, new and alone at first; then with guide-target as its partner.
- `I00-9d7bfc77` step 3.7: the prerequisite as an edge of the one offer gate — Needs first: Technique: broken chords through the inversions (arpeggios-8, Level 3); Vocabulary V3.2.
- `I00-96b4f3f8` step 3.8: key, form, note values and start > target tempo (tempo numbers wait for the answer on improvised speed) — Frame: chord tones and scales · all three values · the blues, one chorus; ii–V–I, 8 bars; I–vi–ii–V; in C, G …
- `I00-a5483cb4` **main** of step 3.8 "Level piece": the graded rule and its share — Rule: two per take from Levels 0–3; one of them a Level 3 target rule.
- `I00-47214406` step 4.1: key, form, note values and start > target tempo (tempo numbers wait for the answer on improvised speed) — Frame: the key scale · quarter notes · ii–V–I in C, 8 bars · 88 > 112 (1.9/s).
- `I00-831e5679` **main** of step 4.1 "Stepwise outline": the graded rule and its share — Rule: target-3 with steps. Both are known; the form is what is new.
- `I00-eede1105` step 4.1: the prerequisite as an edge of the one offer gate — Needs first: Technique: the scale from any degree (k-switch-1, Level 2); step 3.6.
- `I00-27c50d5f` step 4.2: key, form, note values and start > target tempo (tempo numbers wait for the answer on improvised speed) — Frame: scale and chord tones · quarters and swing eighths in groups · ii–V–I in C · 90 > 112 (3.7/s in the …
- `I00-76c3c144` **main** of step 4.2 "7th to 3rd across the bar line": the graded rule and its share — Rule: connect (C to B, F to E).
- `I00-0972e14b` step 4.2: the prerequisite as an edge of the one offer gate — Needs first: Harmony: guide tones (k-vl-3, k-cadlib-2).
- `I00-e55052d4` step 4.3: key, form, note values and start > target tempo (tempo numbers wait for the answer on improvised speed) — Frame: scale and chord tones · unbroken swing eighths for one bar · ii–V–I in C · 68 > 84 (2.8/s).
- `I00-5c549f05` **main** of step 4.3 "One bar of eighths that lands": the graded rule and its share — Rule: +land-one, with the rule eighths: start after beat 1, run for a bar, end on a chord tone on beat 1.
- `I00-929d25e8` step 4.3: the prerequisite as an edge of the one offer gate — Needs first: Technique: scales at the Level 3 speed, 2.7 notes a second.
- `I00-0064fd65` step 4.4: key, form, note values and start > target tempo (tempo numbers wait for the answer on improvised speed) — Frame: scale, chord tones and the half step below each chord tone · quarters and swing eighths · ii–V–I in C …
- `I00-7d874318` **main** of step 4.4 "Half step below any chord tone": the graded rule and its share — Rule: duty-chrom in full: a window of 4 bars, then 2, then 1.
- `I00-a86e00c3` step 4.4: the prerequisite as an edge of the one offer gate — Needs first: Vocabulary V3.1 and V4.1.
- `I00-3d0f2f6b` step 4.5: key, form, note values and start > target tempo (tempo numbers wait for the answer on improvised speed) — Frame: as 4.1–4.4 · ii–V–I in G and F, then Bb and D, 4 bars per key · the tempo of the rule.
- `I00-a7aaef84` **main** of step 4.5 "New keys": the graded rule and its share — Rule: one of 4.1–4.4, kept through every key.
- `I00-aa63f379` step 4.5: the prerequisite as an edge of the one offer gate — Needs first: Harmony: shells through the ii–V family (k-cadlib-1, Level 3); Technique in those keys (Levels …
- `I00-5da21b3e` step 4.6: key, form, note values and start > target tempo (tempo numbers wait for the answer on improvised speed) — Frame: scale · the app names one value for each 2-bar phrase: quarters, eighths or triplets · blues or ii–V–I …
- `I00-08aaf3a3` **main** of step 4.6 "Switch on purpose": the graded rule and its share — Rule: +rhythm-by-phrase.
- `I00-bcc1d3a5` step 4.6: the prerequisite as an edge of the one offer gate — Needs first: Time: k-rhythm-1 (Level 2). ‘Triplets and 8ths in turn’ sits at Time Level 6 and should come …
- `I00-3734c3e1` step 4.7: key, form, note values and start > target tempo (tempo numbers wait for the answer on improvised speed) — Frame: chord tones and scale · quarters and eighths in groups · a blues waltz in 3/4 · 90 > 112.
- `I00-5d9b94ed` **main** of step 4.7 "Jazz waltz": the graded rule and its share — Rule: target-3 or +ct-on-beats, counted on beat 1 of the 3/4 bar.
- `I00-05e2391a` step 4.7: the prerequisite as an edge of the one offer gate — Needs first: Time: the beat in 3/4 (k-rhythm-18, Level 1).
- `I00-c6ce7070` step 4.8: key, form, note values and start > target tempo (tempo numbers wait for the answer on improvised speed) — Frame: all Level 4 material · the jazz blues in F, or a 16-bar chart of ii–V–Is in D, C and Bb · 68 > 84 when …
- `I00-d4430e09` **main** of step 4.8 "Level piece": the graded rule and its share — Rule: two per take; one of them from 4.2–4.4.
- `I00-ebaa9bf2` step 5.1: key, form, note values and start > target tempo (tempo numbers wait for the answer on improvised speed) — Frame: C harmonic minor · swing eighths in groups · Dm7b5, G7b9, Cm, Cm · 110 > 138 (4.6/s in the group).
- `I00-50946392` **main** of step 5.1 "Minor ii–V–i": the graded rule and its share — Rule: target-3 on the i chord (Eb on beat 1), partner inside. The form and the scale are new.
- `I00-250dc288` step 5.1: the prerequisite as an edge of the one offer gate — Needs first: Technique: harmonic minor (scales-5, Level 2); Harmony: minor ii–V–i (voicings-4, Level 4).
- `I00-7eb8fd31` step 5.2: key, form, note values and start > target tempo (tempo numbers wait for the answer on improvised speed) — Frame: as 5.1, with B, D, F, Ab over G7 · swing eighths · minor ii–V–i · 110 > 138.
- `I00-8f2af7a8` **main** of step 5.2 "From the 3rd to the b9": the graded rule and its share — Rule: flat9.
- `I00-f364e29f` step 5.2: the prerequisite as an edge of the one offer gate — Needs first: Technique: diminished 7th arpeggio (arpeggios-5, Level 5); Vocabulary V5.2.
- `I00-fbe0071a` step 5.3: key, form, note values and start > target tempo (tempo numbers wait for the answer on improvised speed) — Frame: scale and the neighbours of the target · swing eighths · major ii–V–I in the open keys · 110 > 138.
- `I00-2bd7727b` **main** of step 5.3 "Enclosure": the graded rule and its share — Rule: duty-enc, with a window of 4 bars, then 2.
- `I00-1d53fbb1` step 5.3: the prerequisite as an edge of the one offer gate — Needs first: Vocabulary V5.1.
- `I00-a7649beb` step 5.4: key, form, note values and start > target tempo (tempo numbers wait for the answer on improvised speed) — Frame: G bebop dominant scale · unbroken swing eighths for a bar or more · G7, G7, C, C; then ii–V–I · 86 > …
- `I00-2efd9836` **main** of step 5.4 "The half-step rule": the graded rule and its share — Rule: harris.
- `I00-8929d1fd` step 5.4: the prerequisite as an edge of the one offer gate — Needs first: Technique: bebop dominant (k-modes-3, Level 5); harris-2.
- `I00-276c8a59` step 5.5: key, form, note values and start > target tempo (tempo numbers wait for the answer on improvised speed) — Frame: chord tones, then 1-2-3-5 cells · quarters, then eighths · C and A7 in one bar, Dm7 and G7 in the next …
- `I00-44b57212` **main** of step 5.5 "Two beats per chord": the graded rule and its share — Rule: target-3, counted on the first beat of each chord.
- `I00-4ef22c29` step 5.5: the prerequisite as an edge of the one offer gate — Needs first: Vocabulary V5.3; Harmony: the ii–V family in shells (k-cadlib-1).
- `I00-a9b1d984` step 5.6: key, form, note values and start > target tempo (tempo numbers wait for the answer on improvised speed) — Frame: Bb major and its chord tones · swing eighths · the 8-bar A section in Bb · 86 > 108.
- `I00-e738ce60` **main** of step 5.6 "Rhythm changes, A section": the graded rule and its share — Rule: +spell-or-generalise: for each pass the app names inside (one scale) or target-3 (the 3rd of each chord …
- `I00-0d1e94a5` step 5.7: key, form, note values and start > target tempo (tempo numbers wait for the answer on improvised speed) — Frame: scale and chord tones · a triplet arpeggio up, eighths down the scale · ii–V–I · 74 > 92 (triplets …
- `I00-991f1437` **main** of step 5.7 "Triplets and eighths in one phrase": the graded rule and its share — Rule: +trip-then-eighths.
- `I00-698c16a1` step 5.7: the prerequisite as an edge of the one offer gate — Needs first: Technique: 7th-chord arpeggios (arpeggios-7, Level 4); harris-11; Time: k-rhythm-12, now at …
- `I00-0e68a616` step 5.8: key, form, note values and start > target tempo (tempo numbers wait for the answer on improvised speed) — Frame: all Level 5 material · the jazz blues in F or Bb, a minor 16-bar chart, or the A section of rhythm …
- `I00-ace2e7ef` **main** of step 5.8 "Level piece": the graded rule and its share — Rule: two per take; one of them from 5.2–5.4.

### IMP-C (63): Lines, Levels 6-8: 24 steps

- `I00-0463c571` step 6.1: key, form, note values and start > target tempo (tempo numbers wait for the answer on improvised speed) — Frame: G altered on G7, the key scale elsewhere · swing eighths · ii–V–I · 104 > 130 (4.3/s).
- `I00-f03409c0` **main** of step 6.1 "Altered scale on V": the graded rule and its share — Rule: +alt, alone at first; then with target-3 on the I chord.
- `I00-923d3668` step 6.1: the prerequisite as an edge of the one offer gate — Needs first: Technique: chord scales (jazz-5, Level 5); Harmony: the altered dominant into major (k-sharm-76, …
- `I00-74fc0528` step 6.2: key, form, note values and start > target tempo (tempo numbers wait for the answer on improvised speed) — Frame: bebop dominant, altered, half-whole, and Lydian dominant on the tritone substitute · swing eighths · …
- `I00-496e8d3c` **main** of step 6.2 "A different dominant each time": the graded rule and its share — Rule: alt-all: the app names the colour of each pass.
- `I00-ea1aa3c2` step 6.2: the prerequisite as an edge of the one offer gate — Needs first: Technique jazz-5; Harmony: tritone substitution (voicings-10 is at Level 7; k-cadlib-36 at Level …
- `I00-41334794` step 6.3: key, form, note values and start > target tempo (tempo numbers wait for the answer on improvised speed) — Frame: all scales so far · unbroken swing eighths · ii–V–I through four open keys, 16 bars · 104 > 130.
- `I00-17489eb2` **main** of step 6.3 "Long lines": the graded rule and its share — Rule: long-lines: one line of 4 bars, later 8. Its partner is +ct-on-beats.
- `I00-7593c7f0` step 6.3: the prerequisite as an edge of the one offer gate — Needs first: Technique: the keys of the form at 4.3 notes a second.
- `I00-a57e758b` step 6.4: key, form, note values and start > target tempo (tempo numbers wait for the answer on improvised speed) — Frame: three to five notes · eighths and quarters · blues in F or a Dorian vamp · 104 > 130.
- `I00-40bc2c99` **main** of step 6.4 "Displacement": the graded rule and its share — Rule: displace: a one-bar motif, then the same motif an eighth later; later a quarter later.
- `I00-3d7530dd` step 6.4: the prerequisite as an edge of the one offer gate — Needs first: Time: displacement by an 8th and by a quarter (k-rhythm-5, Level 4).
- `I00-b8b0680b` step 6.5: key, form, note values and start > target tempo (tempo numbers wait for the answer on improvised speed) — Frame: scale and tensions · quarters, eighths, and one bar of sixteenths in every 8 bars · a ballad in tempo, …
- `I00-192d0b95` **main** of step 6.5 "Ballad with one double-time bar": the graded rule and its share — Rule: double-bar.
- `I00-5c26a1d5` step 6.5: the prerequisite as an edge of the one offer gate — Needs first: Time: 16th cells (k-rhythm-9, Level 3); Touch: a singing line with pedal (Level 5).
- `I00-301c5d3e` step 6.6: key, form, note values and start > target tempo (tempo numbers wait for the answer on improvised speed) — Frame: the changes of an AABA standard · swing eighths · one chorus · 104 > 130.
- `I00-a9b40c7f` **main** of step 6.6 "The 32-bar form": the graded rule and its share — Rule: +section-start: a phrase begins within 2 beats of each 8-bar line. Partners: end-guide, guide-target.
- `I00-0ce849ad` step 6.6: the prerequisite as an edge of the one offer gate — Needs first: Repertoire: the changes of the tune from the chart (Standards, Level 5–6).
- `I00-be510b5e` step 6.7: key, form, note values and start > target tempo (tempo numbers wait for the answer on improvised speed) — Frame: ii–V–I lines · quarters and swing eighths in groups · ii–V–I, then the blues · 72 > 92 (3.1/s, hands …
- `I00-a5e396d4` **main** of step 6.7 "Both hands in octaves over changes": the graded rule and its share — Rule: hands-8ve.
- `I00-09a31e22` step 6.7: the prerequisite as an edge of the one offer gate — Needs first: Technique: scales hands together (scales-3), 7th arpeggios hands together (arpeggios-12, Level …
- `I00-906228d9` step 6.8: key, form, note values and start > target tempo (tempo numbers wait for the answer on improvised speed) — Frame: all Level 6 material · a standard’s changes, the bebop blues, or the ballad · 104 > 130; the ballad 52 …
- `I00-c0e275f4` **main** of step 6.8 "Level piece": the graded rule and its share — Rule: three per take; on the standard one of them is +alt or alt-all.
- `I00-1d17c936` step 7.1: key, form, note values and start > target tempo (tempo numbers wait for the answer on improvised speed) — Frame: bebop dominant scales on D7, G7, C7 and F7 · swing eighths · the 8-bar bridge · 115 > 144 (4.8/s).
- `I00-0a5dedfe` **main** of step 7.1 "The bridge": the graded rule and its share — Rule: connect at each change (C to B, F to E, Bb to A). Partner: harris.
- `I00-05a3817e` step 7.1: the prerequisite as an edge of the one offer gate — Needs first: Harmony: the rhythm-changes bridge (k-keys-3, Level 6).
- `I00-39c3f9c5` step 7.2: key, form, note values and start > target tempo (tempo numbers wait for the answer on improvised speed) — Frame: all material · swing eighths and triplets · 32 bars in Bb · 115 > 144.
- `I00-484ddc01` **main** of step 7.2 "Full rhythm changes": the graded rule and its share — Rule: +spell-or-generalise on the A sections, connect on the bridge, and one partner.
- `I00-0830ea55` step 7.3: key, form, note values and start > target tempo (tempo numbers wait for the answer on improvised speed) — Frame: guide tones and the blues scale · halves, quarters, and groups of four eighths at most · blues in F · …
- `I00-1353d06e` **main** of step 7.3 "Fast tempo, few notes": the graded rule and its share — Rule: +rest-2: two beats of rest in every 4 bars.
- `I00-18db160d` step 7.3: the prerequisite as an edge of the one offer gate — Needs first: Time: the click every 2 bars (k-rhythm-24, Level 7).
- `I00-7bb4e2b4` step 7.4: key, form, note values and start > target tempo (tempo numbers wait for the answer on improvised speed) — Frame: D minor pentatonic and Eb minor pentatonic · swing eighths · Dm7 vamp, 16 bars · 115 > 144.
- `I00-e8673193` **main** of step 7.4 "Side-slip": the graded rule and its share — Rule: side-slip, once in 8 bars.
- `I00-83054bd6` step 7.4: the prerequisite as an edge of the one offer gate — Needs first: Technique: minor pentatonic in all keys (scales-37).
- `I00-4b313397` step 7.5: key, form, note values and start > target tempo (tempo numbers wait for the answer on improvised speed) — Frame: the D, A and E minor pentatonics over Dm7 · swing eighths · a modal form (stage 7e, or ‘So What’ …
- `I00-097567be` **main** of step 7.5 "4ths and other pentatonics": the graded rule and its share — Rule: pent-super, with fourths as a line (half of all moves).
- `I00-c3ae0374` step 7.5: the prerequisite as an edge of the one offer gate — Needs first: Technique: pentatonic scales (scales-28, scales-37).
- `I00-f9999ebd` step 7.6: key, form, note values and start > target tempo (tempo numbers wait for the answer on improvised speed) — Frame: three to five notes · quarter-note triplets among quarters and eighths · blues or vamp · 96 > 120 …
- `I00-a4da4740` **main** of step 7.6 "Quarter-note triplets": the graded rule and its share — Rule: quarter-triplets.
- `I00-a1ab1e7c` step 7.6: the prerequisite as an edge of the one offer gate — Needs first: Time: 3 against 2 (k-rhythm-2, Level 4), hemiola (k-rhythm-3, Level 6).
- `I00-ab8f7219` step 7.7: key, form, note values and start > target tempo (tempo numbers wait for the answer on improvised speed) — Frame: scale and tensions · passages of 2 bars or more in sixteenths · a ballad, 16 bars · 58 > 72 (4.8/s).
- `I00-d418dd75` **main** of step 7.7 "Double time on the ballad": the graded rule and its share — Rule: +double-time.
- `I00-2b170c77` step 7.8: key, form, note values and start > target tempo (tempo numbers wait for the answer on improvised speed) — Frame: all Level 7 material · rhythm changes, a standard with key changes, a minor standard, or the modal …
- `I00-a0edfea4` **main** of step 7.8 "Level piece": the graded rule and its share — Rule: three per take.
- `I00-d8f3c83d` step 8.1: key, form, note values and start > target tempo (tempo numbers wait for the answer on improvised speed) — Frame: all material · all values · the blues, 3 choruses · 128 > 160 (5.3/s).
- `I00-7a5eb50f` **main** of step 8.1 "A plan across three choruses": the graded rule and its share — Rule: +chorus-plan: chorus 1 sparse and low, chorus 3 dense with the highest note, the last 4 bars thinner.
- `I00-7d4c9085` step 8.1: the prerequisite as an edge of the one offer gate — Needs first: Touch: dynamics at speed (Level 7).
- `I00-95e92eb2` step 8.2: key, form, note values and start > target tempo (tempo numbers wait for the answer on improvised speed) — Frame: the scales of the tune · lines of 4 bars at most · a standard at tempo · 128 > 160 with runs (5.3/s); …
- `I00-1ba20410` **main** of step 8.2 "Bebop at tempo": the graded rule and its share — Rule: harris and enc-bebop, with +rest-2.
- `I00-6a0fc878` step 8.2: the prerequisite as an edge of the one offer gate — Needs first: Technique: bebop and jazz scales at Level 7–8 speed (scales-12).
- `I00-5feedb80` step 8.3: key, form, note values and start > target tempo (tempo numbers wait for the answer on improvised speed) — Frame: 1-2-3-5 cells, then scales · eighths · ‘Giant Steps (slow practice)’ · 100 > 132 (4.4/s).
- `I00-7e158798` **main** of step 8.3 "Keys a major 3rd apart": the graded rule and its share — Rule: inside per chord with the cells; later target-3 on the first beat of each new key.
- `I00-6256bd2c` step 8.3: the prerequisite as an edge of the one offer gate — Needs first: Harmony: Coltrane changes with root and guide tones (voicings-12, Level 8); Vocabulary: jazz-9.
- `I00-d075e693` step 8.4: key, form, note values and start > target tempo (tempo numbers wait for the answer on improvised speed) — Frame: three to five notes · eighths accented in threes for 4 bars, then a note on beat 1 · blues in F · 128 …
- `I00-31bdc407` **main** of step 8.4 "Groups of three": the graded rule and its share — Rule: +group-3.
- `I00-223e447a` step 8.4: the prerequisite as an edge of the one offer gate — Needs first: Time: hemiola, 3+3+2 (k-rhythm-3, Level 6); Touch: accents (control-5).
- `I00-20eb380a` step 8.5: key, form, note values and start > target tempo (tempo numbers wait for the answer on improvised speed) — Frame: Dorian, then chord tones · quarters and eighths · a 5/4 vamp felt 3+2 · 110 > 138 (4.6/s).
- `I00-46d7018d` **main** of step 8.5 "Odd meter: a 5/4 vamp": the graded rule and its share — Rule: inside and start-two, as in your stage; then Level 3–4 target rules.
- `I00-d10bd9e2` step 8.5: the prerequisite as an edge of the one offer gate — Needs first: Time: 5/4 as 3+2 (k-rhythm-4, Level 6).
- `I00-4cf73429` step 8.7: key, form, note values and start > target tempo (tempo numbers wait for the answer on improvised speed) — Frame: scale and tensions · eighths, with double time for half of the chorus · a ballad · 58 > 72 (4.8/s in …
- `I00-91c5239e` **main** of step 8.7 "Ballad in double time": the graded rule and its share — Rule: +double-time, guide-target and tf-behind.
- `I00-f6b80e7f` step 8.8: key, form, note values and start > target tempo (tempo numbers wait for the answer on improvised speed) — Frame: all material · bebop at tempo, modal and sus, Bird blues with tritone substitutes, or distant keys · …
- `I00-449d85e6` **main** of step 8.8 "Level piece": the graded rule and its share — Rule: three per take; the player may pick one of them, as your standing decision allows.

### CALIB (15): Reports from real takes that set the guessed numbers

- `P01-c7196542` the timing spread of the best players at 5 notes a second and more, by connection type (sets the ms floor) — The millisecond floor: the timing spread of your best players at 5 notes/second and above, by connection type.
- `P12-1a86851d` **main** a report from real takes: first clean tempo on a new step against the best related record, by kind of relation — 1 The transfer factors (0.9 related key, 0.75 hands together, 0.6 new voicing and the rest) they set every …
- `P12-551faef9` clean rate against density by material: is our complexity table right — 2 The complexity table (chords 0.35 a voice, leaps 1.8, two jobs 1.2, at sight 1.6, the improvised line) it …
- `P12-37fe477c` first-take tempo after 1, 7, 30, 90 days against the last clean one — 3 How fast skills fade (3 % x log2 of days, halved when passed) it sets reviews and returns first-take tempo …
- `P12-ec42f078` distribution of every Touch test on good takes — 5 Every Touch limit (bands, slopes, balance of 8 to 15 units, pedal windows) all are my judgement the …
- `P12-505efe0d` time to pass per jazz step above Level 5 — 6 The Jazz ladders above Level 5: the width of the grid's Level 6; comping thresholds such as 70 % of chords …
- `P12-eb52817d` clean rate of reading and by-ear items by density, length and leaps — 7 Item difficulty for fresh material: By ear's table (notes, leaps, hearings) and reading's density both are …
- `P12-cfdd9ab1` promotions and returns per practice minute under two sets of selection weights (needs many learners) — 9 Selection weights, the workout shares and the cap on new steps all judgement; the beginner run suggests the …
- `P12-f016c907` clean rate against tempo for each groove: where the slow end gets worse is the floor — 10 Stride and walking loads, and the band floors by style no source; injury risk for stride clean rate …
- `P12-332e7d5b` which pedals and inputs the learners have (a count, no names) — E5 Which pedals and inputs do your learners have (continuous pedal, second pedal, microphone only)? decides …
- `I00-c3c7ad96` each player's clean improvised tempo against the own scale tempo — The two density factors: 85–90% of the level speed for unbroken runs and 115% for groups of up to four notes. …
- `I00-7d9bbd88` shares of the rules: right when a careful player is clean about four times in five — The share of every rule (mostly 75–90%). A share is right when a rule played with care is clean about four …
- `I00-6c7fe086` how many notes fall outside the shown scale when it is not the rule (sets the 70 % floor) — The pool left ungraded. Measure the share of notes outside the shown scale on takes whose rule is not a pool …
- `I00-0b017095` miss rates on steps 2.6, 2.7 and 3.1 — The bridge. Compare the miss rate on 2.6, 2.7 and 3.1 with the other steps of the two levels.
- `I00-ef56ba0e` can Level 2 players hold one triplet group at 62 — Triplets at Level 3. If Level 2 players handle one triplet group at ♩ 62 cleanly, the step can move down.

