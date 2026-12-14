# Blues forms: variants and where the app uses them (2026-12-14)

Chord progressions are not copyrightable; only the form and the chords are used here, never a protected melody.
Chords shown in F; Roman numerals are key-independent. All 7th chords unless noted.

## Sources actually read this session

- S1. Wikipedia, "Twelve-bar blues" (https://en.wikipedia.org/wiki/Twelve-bar_blues). It cites Benward and Saker 2003 p.186 (basic form), Kernfeld 2007 New Grove Dictionary of Jazz "Blues progression", McCumber 2006 p.25 (quick-to-four), Spitzer 2001 Jazz Theory Handbook p.62 (bebop blues) and p.63 (minor blues). The article gives no chords for 8-bar or 16-bar blues.
- S2. Wikipedia, "Bird changes" (https://en.wikipedia.org/wiki/Bird_changes). It cites Baerman 1998, Complete Jazz Keyboard Method: Intermediate Jazz Keyboard, p.63, for the progression.
- S3. Wikipedia, "St. Louis Blues (song)", and the IMSLP entry for it (https://imslp.org/wiki/St._Louis_Blues_(Handy,_W._C.)): first edition Handy Bros. Music Co., 1914, listed Public Domain. Search results describe the verses as 12-bar blues and the middle strain as a 16-bar habanera.
- S4. Web search summaries (not the books themselves) for the jazz-blues turnaround (I-VI-ii-V in bars 11-12) and minor blues with bVI7 in bar 9 (learnjazzstandards.com blues article, jazzguitar.be blog). The jazzguitar.be page returned 403 and was not read in full.
- Not consulted directly (named by the owner, to check on paper): Levine, The Jazz Theory Book (blues chapter); Aebersold vol. 42; Nettles and Graf, The Chord Scale Theory and Jazz Harmony; Berklee material. The table cites them as "to confirm", not as verified.

## Variant table

| # | Variant | Progression (F), one entry per bar | Source |
|---|---|---|---|
| 1 | Basic 12-bar | F7 / F7 / F7 / F7 / Bb7 / Bb7 / F7 / F7 / C7 / Bb7 / F7 / C7 (I IV at 5, V at 9) | S1 (Benward and Saker p.186); Kernfeld |
| 2 | Quick-change 12-bar ("quick to four") | F7 / Bb7 / F7 / F7 / Bb7 / Bb7 / F7 / F7 / C7 / Bb7 / F7 / F7 or C7 | S1 (McCumber p.25) |
| 3 | Jazz / bebop blues | F7 / Bb7 / F7 / Cm7 F7 / Bb7 / Bdim7 / F7 / D7(b9) / Gm7 / C7 / F7 D7 / Gm7 C7 (quick change, ii-V into IV in bar 4, #iv dim7 in bar 6, V/ii in bar 8, I-VI-ii-V turnaround) | S1 (Spitzer p.62 bebop blues: I7 IV7 I7 V7-I7 IV7 #IVo7 I7 V/ii-b9 ii7 V7 I7-V/ii ii7-V7); S4 |
| 3b | Jazz blues, slow change (no quick change, no ii-V in bar 4) | F7 / F7 / F7 / F7 / Bb7 / Bb7 / F7 / D7 / Gm7 / C7 / F7 D7 / Gm7 C7 | S4; Levine ch. on the blues (to confirm) |
| 4 | Minor blues | Fm7 / Fm7 / Fm7 / Fm7 / Bbm7 / Bbm7 / Fm7 / Fm7 / Db7 / C7 / Fm7 / Fm7 (i iv bVI7 V7; the V may be minor v7; often ii-half-dim/V7 in bars 9-12) | S1 (Spitzer p.63); S4 |
| 5 | Bird blues ("Blues for Alice" changes, Parker 1951) | Fmaj7 / Em7b5 A7 / Dm7 G7 / Cm7 F7 / Bb7 / Bbm7 Eb7 / Am7 D7 / Abm7 Db7 / Gm7 / C7 / Fmaj7 D7 / Gm7 C7. It opens on Imaj7, not I7, then runs descending ii-Vs (to III7, II7, I7, then bVII7, VI7, bVI7) | S2 (Baerman 1998 p.63, given in C and transposed up a fourth here). Blues for Alice is a 1951 composition: not public domain. Only these changes may be used, never its melody |
| 6 | 8-bar blues | I V IV IV I V I V (one common version) | The app's own lesson (src/content/mini/harmony3.ts). Not verified from an external text; S1 says only that lengths vary |
| 7 | 16-bar blues | The 12-bar form with the first four bars of I stretched to eight | Same as row 6, unverified externally |

Other major-7 based blues: the search found no other documented form. A jazzguitar.be forum thread says the Imaj7 opening is an exception limited to Bird blues and "Blues for Alice" itself. Related bebop heads (for example Au Privave, Relaxin' at Camarillo) were not checked and are not claimed here.

## Handy, "St. Louis Blues" (1914): which strain

Three strains: a 16-bar habanera-rhythm middle strain (S3), and 12-bar blues strains (AAB, S3); the key is G in the sources found, and the order and number of the strains were not verified. A drill that teaches a 12-bar blues would use only the blues strain. That strain is the plain form (row 1), not the jazz blues (row 3): its chords are basic I7 IV7 I7 V7. A drill that teaches the jazz blues (bar-6 diminished chord, ii-V into IV, turnaround) is not matched by it. The score itself could not be downloaded (see report), so the strain description comes from S3 and general knowledge, and is not verified against the 1914 print.

## App audit: what each "blues" chart really is

| Where | Chords (as a chart) | Variant | Label fix |
|---|---|---|---|
| src/content/heads.ts back-porch | F7 Bb7 F7 Cm7-F7 Bb7 Bdim7 F7 D7 Gm7 C7 F7-D7 Gm7-C7 | Row 3, jazz blues (quick change, ii-V into IV, #iv dim7) | "12-bar blues" becomes "jazz blues" |
| src/engine/drills/soloPianoDrills.ts BLUES | I7 IV7 I7 Gm7-C7(ii-V) IV7 #ivdim7 I7 VI7 ii7 V7 I7-VI7 ii7-V7 | Row 3 | label "blues" becomes "jazz blues" |
| src/engine/drills/progEar.ts blues | "A 12-bar jazz blues" (+ #IV dim7) | Row 3 | already correct |
| src/engine/drills/harrisLineDrills.ts COMP_BLUES | I7 IV7 I7 I7 IV7 #ivdim7 I7 VI7 ii7 V7 I7 V7 | Row 3 without quick change, without ii-V in bar 4 | label as "jazz blues, slow change" |
| src/engine/drills/soulStyles.ts blues | C7 F7 C7 Gm7-C7 F7 F7 C7 Em7-A7 Dm7 G7 C7 Dm7-G7 | Row 3 without #iv dim7 | ok as jazz blues |
| src/engine/improv/stageLadder.ts BLUES_BASIC / BLUES_JAZZ / BLUES_MINOR_I | basic; slow-change jazz (row 3b); minor (row 4) | Rows 1, 3b, 4 | already named by variant |
| src/engine/drills/drumJazz.ts and drumTop.ts BLUES_F | F7 Bb7 F7 F7 Bb7 Bb7 F7 D7 Gm7 C7 F7 C7 | Hybrid: basic 12-bar with VI7-ii-V in bars 8-10, V turnaround (not row 1, not row 3) | label "12-bar blues with a ii-V in bars 9-10" |
| courseStart.ts BLUES_C/E; drumSong.ts and drumTheory.ts BLUES | basic I7 IV7 I7 I7 IV7 IV7 I7 I7 V7 IV7 I7 V7 | Row 1 | ok as "12-bar blues" |
| bass.ts BLUES, colorDrills.ts, generate.ts BLUES_ROOTS, guitar.ts BLUES12 | root pattern 1 4 1 1 4 4 1 1 5 4 1 5 | Row 1 (roots only) | ok |
| guitarJazzStart.ts BLUES_ROOTS | 1 4 1 1 4 4 1 1 5 4 1 1 | Row 1 with I in bar 12 | ok |
| ctxDrills.ts BLUES / BLUES_BRO | BLUES: I7 IV7 I7 I7 IV7 IV7 I7 VI7 ii7 V7 I7 V7 (row 3b-like). BLUES_BRO: jazz blues with backdoor and tritone substitutions | Rows 3b and 3 plus substitutions | label BLUES_BRO as "jazz blues with substitutions" |
| generate.ts MINOR_BLUES | m6 m6 m6 m6 iv m7 iv m7 m6 m6 bVI7 V alt m6 ii-V | Row 4 | ok |
| src/content/mini/gig.ts gig tunes | back-porch (row 3) and night-ferry (a 16-bar minor tune, not a blues) | see above | text names the form correctly after the change |

Fixes to labels are listed here for the owner; the engine-level relabels beyond the five replaced heads (the "Label fix" cells) were not changed in this task, which was scoped to the five heads.
