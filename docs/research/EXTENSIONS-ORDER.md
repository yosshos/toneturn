# Jazz piano harmony: teaching order (sources) vs the app's Harmony order

Read-only. No app code edited and no tests run. The app order was computed by a scratch script that reproduces the LF8 logic from `tests/lhFoundations.test.ts`, run with node type-stripping. The script and its raw output are in `scratchpad/run/`: harm-feats.tsv, comp-feats.tsv, feats.ts and ded.awk.

---

## PART 1: Sourced teaching order

### Per source

**1. Mark Levine, *The Jazz Piano Book* (Sher, 1989)**
- Read in the table of contents of the publisher samples:
  - https://www.jazzbooks.com/mm5/samples/D-JP.pdf
  - https://www.ejazzlines.com/wp-files/2/shjpb.pdf
- Chapter order:
  1. Intervals and triads (review)
  2. Major modes and II-V-I
  3. Three-note voicings (root, 3rd, 7th)
  4. **Sus and Phrygian chords**
  5. **Adding notes to three-note voicings (9, 13)**
  6. Tritone substitution
  7. **Left-hand (rootless) voicings**
  8. **Altering notes in left-hand voicings**
  9. Scale theory: major, melodic minor, diminished, whole-tone
  10. Putting scales to work
  11. Practicing scales
  12. **So What chords**
  13. **Fourth chords**
  14. **Upper structures**
  15. Pentatonics
  16. "Voicings, Voicings, Voicings"
  17. Stride and Bud Powell
  18. Four-note scales
  19. **Block chords**
  20. Salsa and Latin
  21. Comping
- On the 6th chord, quoted from the intro: "C∆, Cmaj7, CM7, C6, and C69 all mean pretty much the same thing". So the 6th is a colour of the major chord, not a separate stage.
- On naming: he writes "+4" on major and sus chords, and "11" on minor and dominant chords (C-11, C7+11).
- UNVERIFIED: where drop 2 sits inside chapter 19 (only the chapter title was read). Chapter 5's sample figure already shows A7 with ♭9 ♭13.

**2. Levine, *The Jazz Theory Book***
- Read: https://www.jazzbooks.com/mm5/samples/D-MLT.pdf (table of contents).
- Order: intervals and triads → major scale and II-V-I → chord/scale theory: major-scale harmony (p.33), then melodic minor (p.55), then diminished (p.78), then whole-tone (p.89) → slash chords → later, reharmonization.
- UNVERIFIED (inferred, the chapter body was not read):
  - Dorian m11 and Lydian maj7♯11 sit in the major-scale section.
  - 7♯11 (Lydian dominant) and the altered dominant sit in the melodic-minor section, after the major-scale section.

**3. Berklee**
- Berklee Online *Harmony 2*, read at https://online.berklee.edu/courses/harmony-2:
  - Lesson 2: diatonic 7th chords
  - Lesson 3: guide tones (3rds and 7ths)
  - Lessons 4–5: "Tensions"
  - Lesson 8: four-way close voicing, quote: "Replace the 5th with Tension 13"
- Berklee college catalog:
  - HR-112: secondary dominants, guide tones
  - HR-211: modal interchange, chord-scale theory
  - Source pages: https://college.berklee.edu/node/2270786 and https://college.berklee.edu/node/2270791
- UNVERIFIED: the HR-111 content, and any drop 2 placement.

**4. Phil DeGreg, *Jazz Keyboard Harmony***
- Read: https://phildegreg.com/book/
- Quote: "progresses step by step from 2-voice shells to 7-voice chord structures"
- Fourth chords and upper-structure triads come near the end.
- UNVERIFIED: the chapter-level order.

**5. Barry Harris**
- Secondary source: Howard Rees, "Evolutionary Voicings, Part I", https://jazzschoolonline.com/evolutionary-voicings-part-i/
- Order: dim7 → dom7 → **major 6 and minor 6** → the 6th-diminished scales → drop voicings.
- Quote, on major and minor chords: "think of them in their 6th forms"
- UNVERIFIED from Harris's own material.

**6. Open Studio**
- *Elements of Jazz Piano*, read at https://www.openstudiojazz.com/elements-of-jazz-piano
  - Organised by tune. Teaches "rooted, rootless, block chords and drop-2" with no stated order.
- *Jazz Chords for Beginners* (seen only in a search summary): rooted 5-note → rootless 4-note → left-hand rootless.
- UNVERIFIED: any overall sequence.

**7. ABRSM Jazz Piano: UNVERIFIED**
- The syllabus PDF was not reached.
- Substitute: the London College of Music jazz piano technical requirements, https://lcme.uwl.ac.uk/media/uq4gtidy/95-technical-requirements-and-musical-awareness-questions-jazz.pdf
  - Steps 1–2: triads
  - Grades 4–5: dominant 7th broken chords
  - Grade 7: block chords
  - Grade 8: "The sus chord on any note", and C7♭9 from the diminished scale

**8. Dan Haerle and Frank Mantooth: UNVERIFIED**
- No table of contents was reached for either.
- Mantooth: only chapters 1–3 seen ("Generic Voicings").
- Rutgers keyboard syllabus (https://sites.rutgers.edu/mgsa-jazz/resources/keyboard-syllabus/): rooted shells → 3-part rooted → split. This only confirms that shells come early.

### Consensus order (verified steps unmarked, inferred steps marked *)
1. Triads and inversions
2. 7th chords and shells / guide tones (Levine ch3; Berklee lessons 2–3)
3. Sus, the natural 11 on a dominant (Levine ch4; LCM puts it late, at Grade 8)
4. Natural 9 / 13 added to shells (Levine ch5; Berklee "tensions", 13 replacing the 5th)
5. Rootless left-hand voicings (Levine ch7)
6. Altered tensions (Levine ch8)
7. *Scale theory: Dorian m11 and Lydian maj7♯11 (major-scale harmony), then 7♯11 and alt (melodic minor)
8. So What (m11) and fourth chords (Levine ch12–13)
9. Upper structures (Levine ch14; DeGreg near the end)
10. Block chords (Levine ch19; LCM Grade 7)
11. *Four-way close and Shearing before drop 2 (Berklee four-way close in Harmony 2, lesson 8; the Levine *Drop 2 Book* chapter title runs "4-way Close, Shearing, and Drop 2", seen only in a search excerpt)

### Answers
- **(a) Yes: natural 9/13 come before ♭9/♯9/♭13.**
  - Levine: ch5 adds 9/13, ch8 alters them. Berklee: tensions, then chord-scale theory.
  - Altered sounds do appear early in Levine's examples.
  - No source found that ties ♭9/♭13 to "resolving to minor" as a teaching stage. That function rule is common jazz-theory practice but not sourced here.
- **(b) 6th chords:**
  - Mainstream (Levine, Berklee): 7th chords first; the 6 is an alternative colour of major.
  - Harris: the 6th is the home form of major and minor chords, taught right after dim7 and dom7, before drop voicings.
- **(c) Block chords: close / four-way close / Shearing first, then drop 2 (likely, partly UNVERIFIED).**
  - As whole-book topics, block chords come late (Levine ch19, LCM Grade 7), after upper structures.
- **(d) The 11th:**
  - Natural 11 on minor comes before ♯11. It falls in major-scale harmony and So What (Levine ch12, after scale theory). Its placement in Levine's *Jazz Theory Book* is inferred.
  - ♯11 on maj7 (Lydian) falls in major-scale harmony (inferred).
  - ♯11 on the dominant (Lydian dominant) falls in melodic minor, later (inferred).
  - Natural 11 on the dominant (sus) is early in Levine (ch4).

---

## PART 2: The app's Harmony order

The ordering key is (content tier, path rating). This is the same "earlier" relation LF8 uses. Harmony = the sub-areas `build` + `connect` (212 piano steps).

"First sounds" means the first Harmony step whose generated items contain the feature at least once. That is the LF8 teacher rule (`featuresOf(d, true)`, k ≥ 1).

### Where each topic first sounds, and its first dedicated step

| Topic | First sounds in Harmony (tier / rating) | First *dedicated* step |
|---|---|---|
| Triads | cadences-1 T0/770 | k-sharm-7 T0 (arpeggiated); k-vl-1 T1 (inversions); k-sharm-43 T4 (inversions on every degree) |
| 7th chord quality | **k-sharm-65 T1/850 (LH tenths 1-7-10)** | voicings-2 "7th chords, root position" T2/968; k-sharm-11/13 T4; 7th inversions k-sharm-49 **T5** |
| Two-note shells | k-sharm-71 T1/855 | — |
| Three-note shells | k-sharm-65 / k-sharm-66 T2/925 | k-sharm-57 T4 (shells on every degree) |
| **Rootless A/B with 9 and 13** | **voicings-18 T2/930** | voicings-18 itself, rated *before* voicings-2 (root-position 7ths, 968) |
| 6th chord quality | **k-vl-3 "Guide tones" T2/1050 (incidental)** | k-sharm-14 T4/1340 (Harris C6); harris-9 T5 (6th-diminished blocks); k-sharm-12 Harris options T6 |
| ♭9, ♯9 (also ♯11 and UST shapes) | **k-reharm-1 "Altered dominants" T3/1120** | k-reharm-1 (V7alt → **major** I; ♭VI and ♭V upper-structure triads) |
| Natural 11 | **k-reharm-1 T3** (incidental) | voicings-7 "So What" T5/1259; voicings-8 dorian quartal T6 |
| ♯11 | **k-sharm-67 "6/9 and 4ths" T3/1130** (and 7♭9♯11 in k-reharm-1) | Lydian dominant only at **k-theory-3 T8/1540**; maj7♯11 / Lydian only at k-reharm-8 T8 ("lydian and sus") |
| ♭13 | voicings-4 T4/1085 (minor ii–V–i) | voicings-4 |
| Quartal | k-reharm-1 T3 | k-sharm-67 T3; voicings-7 T5 |
| Upper structures | **k-reharm-1 T3** | jazz-4 "Upper-structure triads" T4/1190; k-theory-2 T7; k-reharm-8 T8 |
| Close-position 7ths | k-vl-4 T3/1120 | k-sharm-13 T4 (block 7ths) |
| Drop 2 / drop 3 | **k-reharm-1 T3** | k-cadlib-42 T4/1225; k-vl-6, harris-9, k-sharm-15 T5; drop 3 k-sharm-17 T6 |
| 9th chords on every degree | — | k-sharm-47 **T5/1400**; block 9ths k-sharm-63 T6 |
| Locked hands (Shearing) | k-sharm-69 T6/1430 | k-sharm-69 |
| Sus (natural 11 on V) | no dedicated Harmony step before **k-reharm-8 T8** | — |

### Disagreements with the sourced order

1. **Rootless A/B with 9 and 13 (voicings-18, T2/930) comes before root-position 7th chords** (voicings-2, T2/968), before 7th chords on every degree (T4), and before 7th inversions (T5).
   - Sources teach 7ths, then shells, then added 9/13, then rootless.
2. **Altered tensions (k-reharm-1, T3) come before**:
   - block triads (k-sharm-9, T3/1170)
   - 7th chords on every degree (T4)
   - 9th chords on every degree (T5)
   - So What / natural 11 (T5)

   Natural 9/13 do come first (voicings-18, T2), so (a) holds only narrowly: one step, one tier apart.
3. **Function order is inverted.** The altered V resolving to a *major* I (k-reharm-1, T3) comes before ♭9/♭13 resolving to *minor* (voicings-4 and k-reharm-2, T4).
   - The ♭9/♭13 → minor rule in owner memory (dominant-tensions 2026-12-08) is taught second.
4. **♯11 comes before natural 11.**
   - ♯11 sounds at T3 (k-sharm-67, k-reharm-1) and in Comping at T2 (k-lh-6).
   - Natural 11 on minor gets its first dedicated step at T5 (So What).
   - Lydian dominant and Lydian are dedicated only at T8.
   - Sources: Dorian m11 and Lydian, then Lydian dominant (inferred); So What after scale theory (verified).
5. **Upper structures come early.** They sound at T3 (k-reharm-1's ♭VI and ♭V triads) and are dedicated at T4 (jazz-4).
   - That is before So What (T5), drop 2 (T5), 9th chords (T5) and locked hands (T6).
   - Levine and DeGreg put upper structures near the end.
6. **Drop 2 comes before locked hands.**
   - Drop 2 is dedicated at T4–T5 (k-cadlib-42, k-vl-6, k-sharm-15); locked hands come at T6 (k-sharm-69).
   - The likely consensus is four-way close / Shearing, then drop 2 (partly unverified).
   - Close 7ths (k-vl-4 T3, k-sharm-13 T4) do come before drop 2, which is fine.
7. **7th-chord inversions (k-sharm-49 to -52, T5) come after drop 2** (k-cadlib-42 T4, k-vl-6 T5/1260).
   - Drop 2 is derived from close inversions.
8. **The 6th chord has no early dedicated step on the mainstream path.**
   - It first sounds incidentally in "Guide tones" (k-vl-3, T2). The first written maj6/m6 is the Harris C6 at T4 (k-sharm-14), then harris-9 at T5.
   - This fits neither model: Harris wants the 6th early (right after the 7ths); Levine treats it as a major colour from the start.
9. **Sus has no Harmony step until T8** (k-reharm-8). Levine teaches it in ch4, right after shells.
10. **Method weakness in LF8 / NEEDS: "taught" means "sounds once".**
    - k-reharm-1 is credited as the teacher of ♭9, ♯9, 11, drop2, drop3, quartal and UST.
    - k-sharm-65 (LH tenths) is credited for the 7th quality.
    - k-vl-3 (guide tones) is credited for the 6th quality.
    - So NEEDS can pass while the dedicated step comes later. Examples: drop 3 credited at T3, dedicated at T5–T6; 11 credited at T3, dedicated at T5.

### Comping / Solo steps that use a feature before Harmony's *dedicated* step

The check uses user thresholds (a feature counts when it sounds at least 2 times and in at least 25% of the chords, or at least 3 times).

Rows marked **(LF8)** fail even the incidental rule; they are the 11 owner-held entries in `LF8_ALLOW`.

**Up to T2**
- k-lh-2 T1/820 — 7th, 9, 13 before voicings-2 / voicings-18 (T2) **(LF8)**
- k-lh-3 T1/860 — 9 before voicings-18 (T2) **(LF8)**
- k-tex-28, k-tex-29 T1 — 7th quality before voicings-2 (T2); credited to k-sharm-65
- k-lh-4, k-tex-31, k-tex-32 T2 — 7th quality, rated before voicings-2
- k-brazil-2 T2 — 6th **(LF8)**; 7th before voicings-2
- k-lh-5 T2 — 6th **(LF8)**; 7th before voicings-2
- k-brazil-3 T2 — 6th **(LF8)**
- k-brazil-4 T2 — 6th and ♭9 **(LF8)**
- k-lh-6 T2/1040 — ♯11 **(LF8)**; dedicated Lydian dominant only at T8

**T3**
- k-brazil-5 T3/1060 — ♭9 **(LF8)**; 6th before k-sharm-14 (T4)
- k-gospel-5 T3/1060 — quartal **(LF8)**
- k-pop-3 T3/1060 — 11 **(LF8)**; So What is T5
- k-brazil-6 T3/1100 — ♭9 and ♯11 **(LF8)**
- k-brazil-7 T3/1140 — 11 before So What (T5); 6th before T4
- k-lh-8, k-tex-34, k-tex-35 T3 — 6th before k-sharm-14 (T4)

**T4 to T8**
- k-tex-36 T4/1150 — 6th; drop 3 before harris-9 (T5)
- k-tex-3, k-tex-4, k-tex-37 T4 — 6th, rated before k-sharm-14
- k-brazil-8 T4/1180 — ♯11 (T8) and 11 (T5) before their dedicated steps
- k-brazil-13 T6 — ♯11 before k-theory-3 (T8)
- k-harm-9 T7 and k-harm-10 T8 — ♯11 rated before k-theory-3 (T8/1540)

**Dedicated-step map used for this list:**
- 9 / 13 / rootless → voicings-18
- 7th → voicings-2
- ♭9 / ♯9 → k-reharm-1
- ♭13 → voicings-4
- 6th → k-sharm-14
- 11 → voicings-7
- ♯11 → k-theory-3
- drop 2 → k-cadlib-42
- drop 3 → harris-9
- UST → jazz-4
- quartal → k-sharm-67
- locked → k-sharm-69

### Files
- `src/engine/drills/harmLadder.ts:1071-1187` (k-sharm levels)
- `src/engine/drills/generate.ts:7854-7913` (voicings, k-reharm and k-theory levels; rh-altered at 5665)
- `src/engine/contentTier.ts`
- `src/engine/subAreas.ts:141-160`
- `src/engine/needs.gen.ts`
- `tests/lhFoundations.test.ts:282-396` (the LF8 teacher rule and LF8_ALLOW)
