# Syllabus check of the nine placement questions (2026-12-24)

Read by an agent in the published documents themselves (tables checked as page images). Shortened here; facts unchanged. HS = hands separately, HT = hands together. Question 8 (Barry Harris) was decided by the owner.

## Sources
- **AB27** ABRSM Piano Practical 2027 & 2028: https://www.abrsm.org/sites/default/files/2026-06/Piano%20Practical%20Grades%20Qualification%20Specification%202027%20&%202028.pdf
- **ABJ** ABRSM Jazz Piano G1-5: https://www.abrsm.org/sites/default/files/2023-12/jazz-piano-syllabus-grades-1-5.pdf
- **ABJP** ABRSM Jazz Piano Performance Grades from 2026: https://www.abrsm.org/sites/default/files/2025-09/Jazz%20Piano%20Performance%20Grades%20Syllabus%20from%202026.pdf
- **ABTD** ABRSM Teaching Diploma, 2022 issue: https://www.abrsm.org/sites/default/files/2023-09/Teaching%20Diploma%20Syllabus%202022.pdf
- **TR** Trinity Piano from 2023: https://www.trinitycollege.com/resource?id=9079
- **TRP** Trinity Rock & Pop Keyboards from 2018 (third-party copy, may be superseded): https://www.newschool.ie/wp-content/uploads/2017/12/Trinity-RP-Keyboards-Syllabus-from-2018.pdf
- **RCM** Piano 2022: https://teacherportal.rcmusic.com/getattachment/57f3734d-97e5-4777-b67e-4b1111ee31a3/piano-syllabus-2022-edition.pdf
- **LCJ** London College of Music Jazz Piano list 2016, updated 13.10.2023: https://lcme.uwl.ac.uk/media/n2zfptnc/jazz-piano-rep-list-2016.pdf
- **LCP** London College of Music Piano technical work: https://lcme.uwl.ac.uk/media/41tdqqrc/lcme-piano-technical-work.pdf
- **RSL16** RSL Piano 2016 (not the newest): https://cloud.rslawards.com/file/download/rsl-piano-syllabus-guide-2016.pdf
- **RSLold** Rockschool Popular Piano, about 2014, superseded: https://cloud.rslawards.com/file/download/rockschoolpianosyllabus.pdf

## Questions
1. **Dominant and diminished 7th arpeggios from every chord tone.** RCM only, from Level 9, HT, 4 octaves (L9 ♩84, L10 ♩92, 16ths). ABRSM: dominant 7ths in root position only (p.13); Trinity and LCP list no 7th inversions; RCM L6 HS and L7-8 HT are root position. Sure: high. Supports L8 for `arpeggios-31`. No board sets the one-hand form (`arpeggios-10`, `-30`): L8 follows the board, L7 only as preparation. 7th *chords* through inversions, broken or blocked: RCM L5 (dominant, HS), L6 (diminished, HS), L7 (both, HT): anchors `arpeggios-24` to `-29`.
2. a. **Triplets before Grade 6.** As a steady pattern yes: Trinity G1 triplet broken chords; RCM L1 ♩50, L3 ♩69, L4 ♩60, L6 ♩80. As a reading rhythm: ABRSM G6 (p.16), Trinity G8, TRP G4-5. `k-rhythm-1`: L5 stands for reading and switching; L3 only for a steady pattern.
   b. **One minor form.** ABRSM and Trinity: the player's choice through **G5**, both forms from G6 (ABRSM any of three Initial-G2, harmonic or melodic G3-5). RCM: natural + harmonic at L1, harmonic + melodic HS at L2, both HT at L3. `scales-15`: L2 is supported, L3 a teaching choice. `scales-6`, `-18` parallel HT: RCM L3 or an ABRSM option at G2. Contrary-motion minor: harmonic only (ABRSM G4, Trinity G5); natural or melodic contrary (`scales-18`): no source.
3. **Blocked chords.** Our `arpeggios-13` is **triads**: `genBlocked` (`generate.ts`, about line 3641) uses three-note major triads unless the kind is `blocked-7`. RCM solid tonic triads with inversions: L1 HS 1 octave ♩100, L2-3 HS, L4 HT 2 octaves ♩120, L5-6 HT. So hands apart L1 (at most L2), together L4; L8 is wrong. True four-note blocked chords: RCM dominant 7th L5 HS (♩66 or 60, column unclear), L6 HS ♩72, L7 HT ♩80, L8 ♩100, L9 ♩104, L10 ♩120; tonic four-note from L9.
4. **RCM 10 against ABRSM 8.** Chromatic in octaves is RCM L10 only (HT, 2 octaves, 16ths ♩80). RCM 10 is **above** ABRSM 8: ABTD pp.22-23 accepts an RCM Grade 9 certificate in place of ABRSM G8, and speeds agree (RCM L8 scales 5.87 notes a second = ABRSM G8; RCM L10 = 8.0). Placement: high; equivalence: medium (an entry rule of a diploma reported discontinued, not a level chart). `advanced-10` belongs beyond L8. Against: RCM puts scales a 3rd and 6th apart at L10, ABRSM at G7 and G8, so the mapping is not one-to-one. Diatonic octave scales: RCM L9, our L8. The comment near `generate.ts` line 8539 ("chromatic octaves RCM L9 ♩60") is wrong.
5. **Contrary-motion arpeggios.** Trinity only, triads only: G7 E major; G8 E♭ major and F♯ minor; HT, 2 octaves. None in ABRSM, RCM, LCP. `arpeggios-6` contrary form = L7 (its parallel 4 octaves = L6). `arpeggios-15`: minor form = L8; its contrary dominant and diminished forms have no source, and CALIBRATION misquotes Trinity there.
6. **Improvised eighth-note speed.** No source at any grade. The piano research's 66, 80, 100, 120, 144, 160, 176 are ABRSM's *scale* speeds (AB27 p.14). Nearest: RSL16 improvisation tests at 70 (G1), 60-95 (G2-3), 60-130 (G4-5); University of Illinois entry, F blues at 160-180 (https://music.illinois.edu/admissions/applicant-auditions/jazz/jazz-piano-audition-requirements). Those are beat tempi, not unbroken eighths. 160 at L8 is plausible, not proven; 204 for groups of four has no source.
7. **Scales a 3rd, 6th or 10th apart in jazz.** No jazz syllabus opened asks it. Classical: ABRSM G7 a 3rd (major, harmonic minor), G8 a 6th; RCM L10 both, major only. `scales-35` is **melodic** minor apart, which no board asks. A 10th apart: none.
9. **Hanon in all keys.** No grade in any syllabus. Hanon's preface: after about a year of study (https://archive.org/stream/hanonvirtuosopia00hano/hanonvirtuosopia00hano_djvu.txt). In C at L1-2 fits the author; all keys at L5 rests on key order only: class D.

## Topics without a source until now
| Topic | Grade and source |
|---|---|
| Walking bass | No exercise at any board. A piece in LCJ G4. Utah placement: walking left hand with shells on B♭ and F blues, ♩120 (https://music.utah.edu/documents/undergraduate-forms/jazz-piano-placement-2023-2024.pdf) |
| Left-hand boogie | No exercise grade. Improvisation style TRP G7; pieces at ABJ G2 and RCM L1 |
| Shell voicings | No board; universities only (Utah; Indiana, https://music.indiana.edu/degrees-programs/advising/keyboard-proficiency.html) |
| Rootless voicings | No board uses the term. ABJP G6-8 comping from a lead sheet; Indiana ♩120 (pianists), ♩100 (others) |
| Guide-tone lines | None |
| Blues scale | ABJ G2, LCJ G3, RSLold G3: supports `scales-29` at L2 jazz |
| Pentatonic | ABJ G1 (minor G2), LCJ G1, RSLold G1: supports `scales-28` at L1 |
| Dorian | ABJ G1 HS, G2 HT; RSL16 G1: `scales-19`, `-20` at L2 are safe |
| Mixolydian | ABJ G1 HS, G2 HT; RSL16 G2; LCJ G4: supports `scales-21` at L2 |
| Lydian | ABJ G3, RSL16 G3, LCJ G5: supports `scales-22` at L3 jazz |
| Solo over chords | Trinity option from Initial, 7ths G6, 9ths G8; ABJ from G1; standards with solo ABJP G6 |

**Not read:** RSL Piano of November 2025 and Keys 2019, the *Jazz Piano Scales* speed table, the LCM Jazz Handbook exercises, ABRSM's current diploma entry page, AMEB.
