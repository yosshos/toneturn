# Audit: the Voice course ladder, timing, feedback and skill map (2026-12-03)

Scope: read-only audit of the Voice course on `redesign-v2` (0.157.4). Method: the step catalogue and a unit-by-unit walk were dumped with `buildPath` (course `voice`, explorer, jazz pack on and off; each walk passes every step of a unit, and in the second walk the skill ratings track the road). Tiers come from `vocalTierOf` (testPlacement.ts:62-66) and axes from `axisOfFamily` (axes.ts:130). The scripts were scratch files only. "Tier" means T0–T7 (voice cap). Ratings → tier (drills/tiers.ts:47-51): <790 T0, <880 T1, <1060 T2, <1150 T3, <1240 T4, <1330 T5, <1420 T6, and everything from 1420 up is T7.

## 1. The difficulty ladder

**Size.** Without the jazz pack there are 188 eligible steps; with it, 229. The jazz pack adds v-standards, v-scat, v-barry, v-jazz1 and 7 repertoire heads. There are 28 families. vocal:309 is hidden as unverified, so Barry Harris shows as "· 6" for level 310. The road walks first steps (560) to scat on rhythm changes 3 (1890) in about 50 units of 10 minutes.

**Per band (path rating; levels; levels with only 1 or 2 items):**

| Band | Levels | 1 item | 2 items | Main content |
|---|---|---|---|---|
| <1000 (T0–T2) | 27 | 2 | 5 | v-first 1–7, breath 1–3, scales 1–3, songs 1–3, pitch 1–2, sight 1, ear 1, time 1, harmony 1, v-jazz1, v-impro 1–2 |
| 1000–1199 (T2–T4) | 30 | 3 | 8 | pitch 3–5, songs 4–6, dyn 1–3, vib 1, range 1–4, sight 2, ear 2–4, time 2, ornaments 1, agility 1, pop 1 |
| 1200–1399 (T4–T6) | 48 | 6 | 17 | the broad middle: every family |
| 1400–1599 (T6–T7) | 40 | 3 | 16 | agility 4–9, time 8–12, harmony 7–8, sight 7–9, standards, scat |
| 1600–1900 (T7) | 35 | 1 | 27 | Stage C: 8 families × 3 levels (voiceTop.ts) |

**Findings (curriculum-flow rule):**

- **F1.1, blocking (new): measured steps skip their level 1.** `prevLevel` chains only `kind: 'topic'` steps (path.ts:1341-1348). Licks and transcription are `kind: 'game'` steps, so only level 1 carries prerequisites (pathPrereq.ts:146-147). In the walk, `licks:voice:2` (1120) arrives in unit 6 and `transcribe:voice:3`/`:5` in units 9 and 14. Their level 1s (`licks:voice:1` and `transcribe:voice:1`) come only in unit 50, after the top of the ladder. The same code path affects keys, guitar, bass and jazz.
- **F1.2, important: the breath and scale families outrun the beginner units.** One level per unit: v-breath·1–5 runs 759 → 1181 across units 1–5, and v-scale·1–4 runs 791 → 1008 in units 3–6. These sit beside v-first·4–5 (740–780). Unit 5 spans 780–1250, and the 1250 is sing-intervals·3. Each family climbs on a single success. Many of these levels have only 2 items.
- **F1.3, important: within-family inversions are still open** (earlier audit V12/V13/V14/V18):
  - vocal:2001 arpeggios are placed at 980, but their items are 1150–1350 (T4), before scale·4 at T3.
  - v-ear·2 (#8, T5) comes before v-ear·3 (#1204, T3).
  - v-range·1 (range probe, T4) comes before v-range·2 (glides, T3).
  - v-time·6 (#9, T5) comes after T6 levels.
  - v-agility·4 (T7) comes before ·5 (T6).
  - v-first·3 (glide 800–870) comes before ·4 (match 740–770).

  `monotoneFamily` keeps the path *ratings* rising while the content tiers fall.
- **F1.4, important: thin stages.** 15 levels have one item and 73 have two:
  - single items: 4, 604, 605, 802, 803, 904, 1003, 1005, 1308, 1401, 1702, 1703, 2263, 2303, 2304;
  - two items: all of Stage C except 2201/2203/2231–2233.

  One take decides such a level (earlier audit V15, still open). Six levels spread more than 150 within themselves: 2001, 8, 1204, 704, 9, 1901.
- **F1.5, important: T7 swallows 40 % of the ladder.** The cap at T7 starts at 1420. 7/14 time levels, 8/10 standards, 9/11 scat, 7/11 agility and all 24 Stage C levels are T7, which spans 1420–1890. Inside the top tier the learner sees no promotion.
- **F1.6, nice: units are spiral, not hopping.** From unit 12 to unit 22 each unit opens exactly one new family. Unit 4 does pair a new lesson (chord-intro) with a new topic level (sing-intervals·2) next to four ladder levels.

**Area coverage by tier** (levels per axis, jazz pack on; see §5 for the axis map):

| Axis | T0 | T1 | T2 | T3 | T4 | T5 | T6 | T7 |
|---|---|---|---|---|---|---|---|---|
| Pitch | 3 | 4 | 3 | 5 | 6 | 3 | 8 | 14 |
| Time | – | – | – | 1 | 1 | 2 | 3 | 7 |
| Range & agility | – | – | 2 | 2 | 5 | 7 | 7 | 11 |
| Harmony | – | – | – | 2 | **–** | 2 | 2 | 5 |
| Sight-reading | – | – | – | 1 | 1 | 2 | 2 | 6 |
| Improvisation | – | – | 6 | 1 | **–** | 3 | **–** | 12 |
| Repertoire | – | – | 3 | 1 | 4 | 5 | 3 | 11 |
| (no axis: v-dyn, v-inflect, v-top) | – | – | – | 1 | 3 | 2 | 2 | 6 |

The gaps:
- **Time has nothing below T3** on its own axis. The only early rhythm item, v-first·5 (2105, "sing back a rhythm", T1), is filed under Pitch. This works against the owner's "timing first" rule.
- **Harmony and Sight-reading start at T3.**
- **Harmony has no T4 level.**
- **Improvisation has no T4 or T6 level.** Without the jazz pack, Improvisation is only v-impro: T2, T2, T3, T5.
- **The voice-side topics have no tier and no axis** (§5a). These are song-sing, sing-intervals, sight-tap, sight-modulate and audiation.

## 2. Delta against earlier work

| Item | Status | Evidence |
|---|---|---|
| Owner-approved 2026-11-29 #5: **harmony by ear** (RESEARCH-EXERCISE-GAPS V1) | **Not built** | Harmony items are fixed and written. `harmony-line` is in HARMONY_LEVELS (vocal.ts:960-962) and HARMONY_MORE (voiceFamilies.ts:328-340). There is no unseen-line generator, and no commit since 11-28 mentions it. ZOOMOUT 12-01 still lists it as gap 10. |
| Owner-approved #5: **longer sight-singing** (V5) | **Not built** | `sightMelody` (vocal.ts:1108-1148) has n = 6/7/8 and maxLeap = 5 degrees, so the longest leap is a 6th. There is no compound meter and no modulation in generated lines. The longest lines are fixed: 1902 has 12 notes (voiceFamilies.ts:355-359), and sight-modulate has 10 or fewer (topicsGaps.ts:24-33). |
| Holistic 11-27: **registration** | Spec only (SPEC-HOLISTIC-2 §11.2) | There is a siren and terraced scale through the break (801/802) and "mix through the break" (2321). There is no register-break detector and no SOVT on slides (V15). |
| Holistic: **vowels** | Not built | There is no vowel family. "vowel" appears only in run instructions (voiceFamilies.ts:183). |
| Holistic: **lyrics** | Not built | songbook.ts:3 says "No lyrics are stored". The PD-lyric rules exist in SPEC-HOLISTIC-2 §8.1/§11.2. |
| Earlier audits (AUDIT-6 V-W1, item-rated placement; V-W2, seeded sight L1–5) | Fixed | vocalItemsRating (path.ts:912-915); sessionSightItem (vocal.ts:1195-1199). v-part and 1902 are still fixed lines. |
| CURRICULUM-AUDIT V1 (first steps auto-✓) | Fixed | v-first 1–7 are sung in units 1–7. |
| CURRICULUM-AUDIT V12, V13, V14, V15, V18, V20 ("Altered arpeggios" name, voiceTop.ts:147) | Open | See F1.3 and F1.4. |
| VOICE_CURRICULUM F3 "registers and passaggio" | Partial | Measured only as pitch through the break. |

## 3. Timed sung items (list only; SPEC-SUNG-TIME owns the fix)

**A. Vocal session (Vocal.tsx, grid from `pulseOf`, Vocal.tsx:285-313)**
- Click: count-in 4, then the click under the whole take *only while the click toggle is on* (`toneturn.click.v1`, on by default; PulseNotes.tsx:23-49). Velocities are 0.42 and 0.6 on the accent.
- **Timed kinds:**
  - melody, leap, rhythmic, staccato with a bpm (v-first·6, pitch, ear echoes, agility, runs, Barry, arp2, leaps, v-top phrases);
  - scale (fixed 0.42 s grid);
  - sight (written durations; v-sight, v-part, whose other parts sound with the click, Vocal.tsx:1040-1042);
  - every other multi-note phrase not in FREE_KINDS, on its reference grid (terraced, accents, arc, breath-phrase, vibrato-notes).
- **Timing graded:** `gradeMelody` 'timing' weight 2 (2.5 when lenient; vocal.ts:1621) and `gradeSight` (vocal.ts:1093). On ear items, only rhythmic and staccato are graded on time.
- **Anchor:** the onsets are measured from the *first sung note*, not from the click (vocal.ts:452-459). A late entry is never measured.
- **harmony-line** gets a count-in only; then the melody plays with no click, and it is not graded on time (Vocal.tsx:1009-1013; FREE_KINDS at Vocal.tsx:316).

**B. Timed session (VoiceTimed.tsx; TIMED_KINDS = time, song, scat, vocal.ts:597)**
- v-time (all 14 levels), v-first·5, v-jazz1·1 and v-scat·1 (`time` items):
  - a wood count-in, then the click throughout at 0.5/0.7 (VoiceTimed.tsx:532-543);
  - some levels thin the click by design: 2&4 (1101, 1104), group starts (1111–1113), and 4 silent bars (1107).
- Songs with the band (v-songs 1301–1307, standards, style, pop, quick study, sight 1903/1904): the band carries the pulse with no separate click.
  - **Not verified:** whether the ballad style (band.ts:208) has a steady time-keeper.
- **Unaccompanied songs graded on rhythm (1305):** one bar of clicks and one chord, then silence (voiceSongs.ts:220-225). 703 and 705 are not rhythm-graded.
- Rubato / colla voce items are not graded on time. Recital takes (1307) are band-carried.
- Scat (v-scat, v-scat2, v-quick·3): band only.

**C. Lessons (controller.ts:985-1010, `seqPulse` singPulse.ts:20-45)**
- `sing-seq` and `sing-run` get a count-in, then `soft: true` clicks (about 0.4) throughout.
- Graded loosely by `seqTiming`: in time within a third of a beat, never less than 120 ms.
- Covers topics song-sing, sing-intervals (sequences), audiation, sing-names and sing-degrees, and the runs lesson.
- **No click at all:** `sight-tap` (the singer taps, `tapBeat`) and `sing-seq` with `q.play`.

## 4. Feedback depth: what piano has that voice lacks

What a sung take gets today:
- one score;
- a "clean" or "good" stamp;
- one remark line (at most two notes, `sungMelodyRemarks`) or a tip;
- metric bars under "Why?" (Vocal.tsx:1490-1511);
- review-lane chips per note for pitch (in / ok / sharp / flat / oct / miss, SingLane.tsx:454-455);
- take audio replay;
- in songs, a score per phrase and "loop the weakest phrase at 90 %" (VoiceTimed.tsx:362-372, 432-440).

Missing compared with the piano coach and drills:

1. **Per-note timing marks.** Drills mark each note early, late or wrong (noteMarks.ts:16-22). Voice chips show pitch only. The voice detail row's `on` is ms from the first sung note (Vocal.tsx:1138), not from the grid. The lessons already send the grid offset (takeDetail.ts:362-370).
2. **No detail row for timed takes.** VoiceTimed sends no `emitDetail` for time, song or scat takes; it only keeps the recording (VoiceTimed.tsx:821). So "what happened in the chorus of take 3" has no answer, unlike wait mode (takeDetail.ts:271-304).
3. **The vocal detail is thin.** It has no timing metric, no metric breakdown (stability, settle, vibrato), and no take key or seed. It has no octave direction either: `o` is always 1 for an octave error (Vocal.tsx:1133-1148).
4. **Diagnostic feedback.** The voice cases sung-octave, sung-interval and sung-start are phase 3 and not built (diagnose/cases.ts:75-77). Vocal.tsx has no diagnosis. Piano has a live DiagLine and an end review (Drills.tsx:23-33).
5. **Toni.** Pieces speaks the task brief and the result (Pieces.tsx:181-210, 605-672). Vocal and VoiceTimed have no spoken brief or result.
6. **Adaptive tempo.** Piece coach (stepBack / slower / ease / stepUp, Pieces.tsx:220-237) and drills (rubato then tempo ladder) adapt the tempo. Vocal items are fixed-bpm. Apart from the song loop, there is no untimed first pass and no slower retry.
7. **Location-level repair.** Piano offers "Fix this bar", "The join" and "The hard spot". Vocal melodies have no loop of the missed segment.
8. **A wait mode.** Piano waits for the right key. Voice has a pitch `Follower` (used for colla voce) but no sung "wait until in tune" pass for a new melody or sight line.

## 5. The voice skill map (SPEC-SKILL-MAP §2.5/§3.5)

**(a) What the app shows and feeds.**
- Axes are defined in axes.ts:74-82.
- `voiceRows` (progressView.ts:155-165) gives every voice area `level: null`. The status is only "started" or "not started", from *any* passed vocal level, and `interim: true`.
- SkillMap.tsx:147 and :168 hide the family list and the Practice link for voice.
- The tiers in the §1 table are computed (`vocalTierOf`), but nothing turns them into area levels. **The voice map currently measures nothing per area.**

Family → axis → tiers:

| Family | Axis | Tiers (in teaching order) | Flag |
|---|---|---|---|
| v-first | Pitch | 0,0,1,0,1,1,1 | **Wrong axis for 2105** (rhythm echo → Time); 2101–2102 SOVT holds → a tone axis. Not monotone. |
| v-pitch | Pitch | 2,3,3,4,4,6,6 | ok |
| v-scale | Pitch | 2,2,4,3,4,5,6,7,7 | 2001 inversion |
| v-ear | Pitch | 3,5,3,4,6,7,6,7 | inversions; 1201/1202 (chord tones, tensions) are harmony content |
| v-barry | Pitch | 4,5,6,6,6,7,7,7,7 | 303/304/305 are harmony-hold items |
| v-arp2, v-leaps | Pitch | 7,7,7 | ok |
| v-time | Time | 3,4,5,6,6,5,6,7… (7× T7) | #9 inversion; nothing below T3 |
| v-range | Range | 4,3,4,5,5,6 | 4 before 6 |
| v-breath | Range | 2,2,3,4,5,6 | **wrong axis** (breath → tone) |
| v-vib | Range | 4,5,5,6,6,6,6,7 | **wrong axis** (vibrato → tone) |
| v-agility, v-runs | Range | 4,5,5,7,6,7… / 7,7,7 | 1606 inversion |
| v-harmony | Harmony | 3,3,5,5,6,6,7,7 | no T4; thin |
| v-part | Harmony | 7,7,7 | ok |
| v-sight | Reading | 3,4,5,6,5,6,7,7,7 | 1903 inversion |
| v-quick | Reading | 7,7,7 | also scat, so Improvisation is secondary |
| v-scat, v-scat2, v-jazz1, v-impro | Improv | 5,5,7… / 7 / 2,2,2,2 / 2,2,3,5 | no T4/T6; v-jazz1·1 is a time item |
| v-songs, v-standards, v-style, v-pop | Repertoire | 2…6 / 5,5,7… / 7 / 4,4,5,6,6 | not measured by design |
| **v-dyn, v-inflect, v-top** | **none** | 3–6 / 4–7 / 7 | coverage only (spec §3.5); v-top is range content |
| Topics: song-sing, sing-intervals, sight-tap, sight-modulate, audiation, licks, transcribe; games (Voice Flight, Sing It Back, Harmony Hold, Run Catcher, Interval Sing) | **none** | **none** | They feed Elo skills (`voiceItemTags`, voiceFamilies.ts:715-780) but no axis or tier. |

**(b) Tone and expression.**
- Dynamics (v-dyn: cresc, messa, terraced, accents, arc), vibrato (v-vib) and inflections (v-inflect) have **no axis** (dyn, inflect) or a **wrong one** (vibrato and breath under Range & agility).
- Straight tone (`straight`, inside v-pitch·1) and staccato (in v-pitch) are graded on their own metrics but are counted as Pitch.
- The tags already compute `expression/dynamics`, `expression/articulation` and `technique/vibrato` (voiceFamilies.ts:749-756), but nothing reads them into an area.
- **Recommendation:** add a seventh voice axis, **"Tone & expression"**, the counterpart of piano's Touch.
  - Content: v-breath, v-dyn, v-vib, v-inflect, straight tone, staccato, messa, plus the planned SOVT, vowel and registration items.
  - Measures: sustain steadiness (pitch and level), loudness shape against the target curve (mic, relative level only, AGC off), vibrato rate, width and onset, and onset/scoop for staccato and inflections.
  - Mic-level measures stay "hint-only" until they are calibrated per device, as SPEC-HOLISTIC-2 §11.2 says.
  - Range & agility would then keep range, leaps and runs only.
- This is an owner decision: it changes SPEC-SKILL-MAP D8/§3.5.

**(c) Daily allocation.** The weakness-driven plan is **not generic**.
- `DA_COURSES = ['keys','guitar','bass']` (dailyAllocation.ts:13), and `BASE` has no voice row (dailyAllocation.ts:162-183). `axesOf('voice', …)` therefore returns [].
- `daPlan` returns null unless the course is one of the three chain instruments (dailyPlan.ts:112, 233-236).
- Voice uses only DA presets and the game-block rule (dailyAllocation.ts:43-44, 207-215).
- Its workout comes from workout2: a vocal warm-up block plus `weakestSkills` over Elo skills (workout.ts:45-49), not over the voice axes.
- So voice gets no area lag, no weekly area count and no dose. SPEC-DAILY-ALLOCATION S5 ("Voice and Ear get lag") is unbuilt, and it could not work anyway while voice area levels are null.

## 6. Ranked fixes

**Blocking**
1. **Chain measured steps by level** (F1.1): add the previous-level edge for `licks:*` and `transcribe:*` in `prevLevel` or STEP_PREREQ, for every course.
2. **Voice area levels:** feed `voiceRows` from the passed vocal levels' `vocalTierOf` through the same axisRank rules as the instruments. Without this, the skill map, level test re-offers and DA lag show nothing for voice (§5a).
3. **Time first:** move 2105 to Time (LEVEL_HOME), and add T0–T2 Time levels: echo rhythms on one pitch, and the spoken scat call-and-response (gap V9).

**Important**

4. Build the approved V1 (harmony by ear on a generated line) and V5 (sightMelody to 12–16 notes with 7th leaps and compound meter). Fill Harmony T4 and Improvisation T4/T6.
5. Decide and add the "Tone & expression" axis (§5b), and re-home v-breath, v-vib, v-dyn and v-inflect.
6. Fix the inversions (F1.3) by reordering refs and dropping the 2001 override. Give single-item and two-item levels a fresh-key repeat (F1.4).
7. Pace beginner families: no family climbs more than one level per unit while the unit's other ladder steps are 200 or more below it (F1.2).
8. Voice in DA: add a voice `BASE` row and a hosted segment per axis once item 2 exists (§5c).
9. Send detail rows from VoiceTimed. Make the vocal `on` grid-relative (vs the click). Add a timing metric and octave direction to the row (§4.1–4.3).
10. Grade from the click, not the first sung note (vocal.ts:452-459). Hand this to SPEC-SUNG-TIME.

**Nice**

11. Per-note early/late chips in the review lane. Build the voice diagnosis cases (phase 3).
12. Spoken Toni brief and result in Vocal and VoiceTimed.
13. A sung wait-mode pass (Follower) and an untimed first take for new melodies (rubato then tempo).
14. Split T7 inside voice (sub-bands or the ladder rank) so 1420–1890 shows progress.
15. Rename "Altered arpeggios". Plan the vowel, registration and PD-lyric families per SPEC-HOLISTIC-2 §11.2.
