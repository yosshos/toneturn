# Reviewer 5: the piano teacher (working file)
Hands: A = Grade 1, 10 months; B = Grade 4, weak and hidden left hand; C = Grade 6, accurate, flat dynamics.
Every note sent is logged in <run>/played.jsonl (beat, hand, wanted, played, offset ms, velocity, length ms).
First browser run allowed from 06:43 machine time.

## Log
- 07:53 run1 (A arrives): Jazz is preselected on Tracks (run1-005); I added Classical, Jazz stayed on. Welcome says "Comp a jazz blues" to a classical child (run1-006). Back from there goes ratings<->welcome in a circle, never to Tracks (run1-011..014). 
- "Find my level: about 62 minutes in 4 parts" (run1-021). Grade 1 child.
- Level test: "Timing not calibrated on this device: early or late is not judged" (+290s text) then "Start with bar 2: G early ... Down to Level 0" (run1-026). My G was 132 ms early, 1 wrong note later was not named.
- take3: 16 of 16 right notes: "Timing unsteady (SD 52 ms); aim under 45 ms. Down to Level 0" (run1-036).
- take5: C harmonic minor, 14 of 15 right, only the LAST note wrong: "Down to Level 0". Level 1 scale = C harmonic minor (ABRSM: C minor is Grade 3; Grade 1 = A, D minor). Keyboard lights the key to press now (run1-039): a test of following a light. Next keys have no finger number: thumb-under is shown too late.
- TOP: failing the Level 1 arpeggio (7 notes, C minor, crotchet 42; all 7 right, SD 49 ms) brings "Down to Level 0" = 63 triplet notes, all seven triads of C over 2 octaves, sight-read from the staff at crotchet 81, spread under 30 ms (run1-047,-049,-050,-052). Easier level is ~4x the speed.
- Same melody "you see it once" given twice? control:reading:0:R:op0 at take 2 and 4: notes differ, fine (dropped).
- TOP: run2 +49..60 s: after a 20 min test that called reading, scales, arpeggios "just starting", home says "Comp a jazz blues... The 3rd and 7th of each chord in the left hand, ii-V-I" (run2-002). Continue asks the 62-minute question again (run2-004). "Start from the beginning, the first lesson, right now" = "Shell voicings ii-V-I in C (1-7 / 1-10 / 1-7)", left hand tenths, New concept Guide-tone lines, minor ii-V-i (run2-005..). A left-hand tenth is unreachable for a 10-year-old.
- TOP: first lesson score, chord names wrong: bar 1 has D-C then G-B (Dm7, G7), bar 2 has C-B (Cmaj7); printed names: "Dm7" over bar 1, "G7" over bar 2. So C-B is called G7, Cmaj7 never appears (run2-016). Left hand tenth G2-B3.
- same screen says "early or late is not judged", take 1 = "Almost. Every note came late (about 70 ms)", 6 of 6 notes right.
- "First session done. 4 bars with the band" (there are 2 bars, twice; no band heard/seen: guess).
- TOP: A's first daily workout (run2 +425..): placed "just starting" after failing one-octave C major right hand; first exercise = C major 2 octaves, hands together, dotted rhythm (run2-034,035). Failed 3x (4, 6, 6 errors): same thing three times, never hands apart / one octave / plain rhythm; then "We'll come back to this" and C harmonic minor in double thirds, one hand, 2 octaves, 50 notes, NO fingering printed (run2-038,039). ABRSM: legato scales in 3rds only from Grade 7-8. (My script got the thirds right by luck of its error draw; no child would.)
- First sight-reading of a child "just starting" in reading: E flat major, three flats (run2-042..046). ABRSM sight-reading: E flat arrives at Grade 3. (10-14 notes, quarter = 56: fine otherwise.)
- Repertoire of the first workout for a Grade 1 child: preselected "Impressions", 32 bars Dm7/Ebm7, improvise over chord symbols, left hand; list holds "Impressions" and "So What / Impressions" (run2-047). Notation: key signature with B flat, marked keys have B natural (run2-050).
- run2-052: random keys in improvisation: refused (good), but headline = "Timing unsteady (SD 105 ms)" while the picture shows foreign notes; LH low D written in the treble staff on 4 ledger lines, stem joined to the RH, bass staff has rests.
- "MIDI: No notes yet. Check the device in MIDI settings" after 14 takes were heard (run2-016, 050).
- 3rd random improv take (111 random notes): "Inside the changes: 50 of 82, first missed in bar 0. Every note in the chord's scale, or a half step into the next note" + "1 of 32 notes wrong. One is allowed" + Not yet (run2-055). There is no bar 0; "one is allowed" contradicts Not yet. First two random takes: about 40 % foreign notes and the line spoke only of timing (31 of 85, 35 of 81 foreign by my count).
- closing screen run2-057/058; I pressed "Too hard". Day 2 plan (run2 +1373): arpeggios-8, k-cadlib-27, k-keylick-1.
- Day 2, broken chords in C (level right, fingering right: RH 1353 1252, LH 5313 5313 5212): three misses in a row: 51 -> 48, same 29 notes, whole thing. Line says "Start with bar 2: C late", but the whole exercise restarts by itself in 5 s; no way offered to play bar 2 alone (run2-067..070). Exit from RH was one clean take after 5 misses; LH failed with 8 errors then "On with the workout".
- Day 2 harmony: minor ii(dim)-V-i triads, both hands, C minor, leaps of an octave between root-position triads. take26: 24 of 24 notes right -> "Not yet. Accents 1 louder; aim 15 louder or more" (run2-083): no accent is printed; it means the top note of the chord should sing. Wrong word, a number no one can use, asked of a child "just starting".
- What the app does after failures: 80->76->72->"We'll come back to this", always the full exercise, hands together; hands apart never offered. Then it returned after one other item (good, spacing).
- 78 s after first press of the improv block: screens to press before playing: Done, Start, Start the lesson, Skip: 34 s before a note.
- After the two days Progress says "Practice diary 28 min this week, 99% quality" (run2/view-skills.png). In the same diary: 14 of 39 takes clean. After day 0: "98% quality" with 1 of 2 clean.
- Lick, 16 chromatic notes: seven misses in a row (takes 32-38), crotchet 58,58,58,55,55,52,49; nothing but slower. Then see take 39.
- Two days running Today says "Next step: By ear, melody by ear, 3 keys left"; neither workout had by ear in it.
- Teacher's view (demo data, dev mock): "Noa: Stuck on scales-maj:rh:2" (raw id). Says teacher sees "lessons, XP, streak and first-try accuracy, nothing else". Assignment list = flat alphabetical list, Barry Harris x17.
- 08:54 coordinator: no browser run for 90 min (until 10:25).
- FINGERING, checked all 12 keys of major / minor scales and 2-octave triad arpeggios (list read from the app's exercise data, to be seen on screen in run3): scales all standard. Wrong: LEFT-hand arpeggios of D, A, E, B major print 5-4-2-1 4-2-1; standard is 5-3-2-1 3-2-1 (Baylor Piano Basics: "Major BEAD shoots left-hand 3s"; Do Re Mi Studios). B flat major LH prints 2-1-4-2; standard 3-2-1-3. (Its own G flat LH is 5-3-2-1, so the rule is known.)
- OK (one line good): scale fingering, printed fingering of broken chords, improvisation refuses random notes, spaced return of a failed item, marks on the score are exact.
