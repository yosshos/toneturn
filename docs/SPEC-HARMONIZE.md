# SPEC-HARMONIZE v0.1 (2026-12-15): Harmony · reharm as a V sub-area, one skill (chords under a given melody) with a classical and a jazz ladder over a shared base

Doc status: draft — v0.1 for owner review: the owner's decision of 2026-12-15 (Harmony · reharm becomes a V sub-area under SPEC-TRACKS v0.3) worked out: inventory of the 43 `k-rbr` rules with a track each, the shared base L0–L4, a classical ladder (sourced on ABRSM theory, Kostka & Payne, Aldwell & Schachter, a Norton tonal-harmony text) and a jazz ladder (Levine, Felts, Berklee Online, Open Studio), the within-level order on existing mechanisms, 9 new rules, the tag migration, 8 owner questions (2026-12-15)

Docs only. This spec changes no app code. It amends SPEC-REHARM v2 (§4.5 style focus, §2.1 counts) and asks for one row change in SPEC-TRACKS v0.3 §2 (Q8). Research of record: `docs/RESEARCH-REHARM-2026-12-14.md` (**RR §n**). Code read at `redesign-v2` b76ee8be1: `src/engine/reharmRules.ts` (`RBR_RULES`, `RbRule`), `src/engine/drills/rbrDrills.ts`, `src/engine/drills/rbrCycle.ts`, `src/engine/styles.ts` (`TRACK_OF_FAMILY`, `TRACK_OF_LEVEL`).

**Tags.** **[V]** = verified, with a URL or exact bibliographic data, read on the date shown. **[V RR]** = verified in RR on 2026-12-14 (URL there and repeated here). **[P]** = a proposal of this spec (no source claims it). Nothing here cites a source that was not opened.

## תקציר בעברית

- <bdi>Reharm</bdi> הופך לתת־תחום עם רמה לכל מסלול: אותה מיומנות (לבחור אקורדים מתחת למנגינה נתונה), חומר שונה לכל מסלול.
- **בסיס משותף ברמות 0–4:** צליל המנגינה כשורש, טרצה, קווינטה וספטימה; טוניקה, סובדומיננטה ודומיננטה; קדנצות; ששת המשולשים של הסולם. מעבר בבסיס נספר לשני המסלולים.
- **קלאסי מרמה 5:** היפוכים, קדנצה עם <bdi>6/4</bdi>, מינור, דומיננטות משניות, נפוליטני, סקסטה מוגדלת, ארבעה קולות. הסדר נבדק מול <bdi>ABRSM</bdi> וספרי הרמוניה.
- **ג׳אז מרמה 5:** צלילי צבע, <bdi>ii–V</bdi>, תחליף טריטון, אקורדים שאולים, מבנה קבוע, קוורטות. הסדר נבדק מול <bdi>Levine</bdi> ו־<bdi>Berklee</bdi>.
- **בתוך רמה:** הכללים מסודרים מהקל לקשה; לכל כלל: צליל, משפט, שיר שלם, טמפו, וריאציות. מנגינות קלות (פחות כרומטיות, פחות אקורדים בתיבה, קצרות) קודם.
- **חסרים:** 8 כללים קלאסיים חדשים וכלל ג׳אז אחד. המספרים של התרגילים הקיימים לא משתנים.
- 8 שאלות, לכל אחת ברירת מחדל (§8).

## 0. The decision and what it changes

- **Owner, 2026-12-15:** Harmony · reharm is a **V** sub-area (SPEC-TRACKS §2: same skill, material by track, a level per track). The skill: harmonize or reharmonize a given melody. Classical material: functional harmonization, chorale style. Jazz material: reharmonization. Open: whether the two share a base.
- **Answer (this spec): yes, they share a base, L0–L4** (§2). The base is S inside the V sub-area, exactly as Harmony · building is "S to L2, V from L3" (TRACKS §2). Two shared rules sit higher (L7), where both traditions use the same device (§1).
- **What it replaces:**
  - TRACKS §2 row "Harmony · reharm: O, jazz only" (Q8);
  - REHARM §4.5 "style focus decides the serving order": the track decides what is required and offered (TRACKS §3), so `RbRule.style` becomes a second layer beside the track tag and is removed (§7, memory `no-two-layers`);
  - T1's tag `k-rbr: 'jazz'` for the whole family (styles.ts:248), which made every rule jazz-only.
- **Unchanged:** every step id, every rule's `level`, the rule checks, the pass rules (frozen), the S1–S5 cycle (REHARM §5–§6), the variation engine (REHARM §8, VL).

## 1. Inventory: the 43 rules, their level and proposed track

`RBR_RULES` holds **43** rules, `k-rbr-1…43` (step = index + 1, append only). 42 are served; `rb-chorale` (`k-rbr-43`) waits for the chorale edition check (G-R8). Today's `style` field: 13 `classical`, 6 `both`, 24 `jazz`. **Track** below: **S** shared base (counts for both tracks), **C** classical, **J** jazz. L9 = beyond Level 8 (a record, never gating).

| Step | Rule id | L | Asks for | style today | Track | Why |
|---|---|---|---|---|---|---|
| 1 | `rb-root` | 0 | melody note = the root of a diatonic triad | both | **S** | chord-tone choice (§2) |
| 2 | `rb-third` | 1 | the note = the 3rd | both | **S** | chord-tone choice |
| 3 | `rb-fifth` | 1 | the note = the 5th | both | **S** | chord-tone choice |
| 4 | `rb-I-V` | 1 | only I and V, root in the bass | classical | **S** | function T–D; LCME G1 [V RR] |
| 5 | `rb-135` | 2 | root, 3rd or 5th; a new triad each time | both | **S** | chord-tone choice |
| 6 | `rb-I-IV-V` | 2 | only I, IV, V | classical | **S** | T–S–D; SJSU proficiency [V RR] |
| 7 | `rb-cadence` | 3 | I, IV, V; a cadence at each phrase end | classical | **S** | cadences (§2) |
| 8 | `rb-seventh` | 3 | the note = the 7th of a diatonic 7th chord | both | **S** | diatonic 7ths are both tracks' material (Kostka Part III; Levine) |
| 9 | `rb-1357` | 4 | any chord tone of a 7th chord, any root | both | **J** | any-root (chromatic) 7th chords around one note is the jazz "all chords that hold this note" drill (RR §2.2 [V RR]) |
| 10 | `rb-diatonic` | 4 | the six diatonic triads, ii / iii / vi at least once | classical | **S** | diatonic substitution, both tracks |
| 11 | `rb-ninth` | 5 | the note = the 9th | jazz | **J** | colour tone |
| 12 | `rb-sixth` | 5 | the note = the 6th / 13th of a tonic chord | jazz | **J** | colour tone |
| 13 | `rb-secdom` | 5 | at least one secondary dominant | classical | **J** | see Q2: classical sources put applied chords after the whole diatonic vocabulary (§3), jazz adds dominants early (Felts [V RR]) |
| 14 | `rb-v7-inv` | 5 | I, IV, V7, ii, vi with inversions; stepwise bass at cadences | classical | **C** | ABRSM G5 inversions [V] |
| 15 | `rb-eleven` | 6 | the note = the 11th or ♯11 | jazz | **J** | |
| 16 | `rb-iiV` | 6 | insert a ii–V | jazz | **J** | |
| 17 | `rb-tritone` | 6 | a tritone substitute | jazz | **J** | |
| 18 | `rb-minor` | 6 | minor key: i, iv, V, V7, VI, iiø, inversions; cadence | classical | **C** | ABRSM G6 "any key" [V] |
| 19 | `rb-colour13` | 7 | 13, ♭9, ♯9 or ♭13 of a dominant | jazz | **J** | |
| 20 | `rb-mi` | 7 | a chord borrowed from the parallel minor | jazz | **S** | mode mixture is classical too (Kostka ch. 21, Norton ch. 29 [V]) and jazz (Felts "modal interchange" [V RR]) |
| 21 | `rb-pdim` | 7 | a passing °7 | jazz | **J** | |
| 22 | `rb-cliche` | 7 | line cliché | jazz | **J** | |
| 23 | `rb-pedal` | 7 | pedal point | classical | **S** | jazz source LJS [V RR]; classical pedal point [P] (no classical text opened) |
| 24 | `rb-per-note` | 7 | a chord for every melody note | classical | **C** | chorale harmonic rhythm [P] |
| 25 | `rb-rotate` | 7 | the held note changes role on every chord | jazz | **J** | |
| 26 | `rb-bass-chrom` | 7 | chromatic bass | jazz | **J** | Berklee Online "bass-line reharm" [V RR] |
| 27 | `rb-bass-step` | 7 | stepwise bass, one direction | classical | **C** | [P] |
| 28 | `rb-secdom-all` | 7 | a V7 before every diatonic target | classical | **C** | ABRSM G7 level of chromatic chords [V]; LCME G7 V/V [V RR] |
| 29 | `rb-backcycle` | 8 | ≥ 3 dominants round the cycle | jazz | **J** | |
| 30 | `rb-chrom-iiV` | 8 | ii–Vs down by half steps | jazz | **J** | |
| 31 | `rb-tt11` | 8 | melody = ♯11 of a tritone sub | jazz | **J** | |
| 32 | `rb-constant` | 8 | constant structure | jazz | **J** | |
| 33 | `rb-plane` | 8 | planing | jazz | **J** | |
| 34 | `rb-colour-fix` | 8 | one colour role for the phrase | jazz | **J** | |
| 35 | `rb-dimsub` | 8 | °7 for a dominant | jazz | **J** | |
| 36 | `rb-quartal` | 8 | quartal chords | jazz | **J** | |
| 37 | `rb-ust` | 8 | upper structures | jazz | **J** | |
| 38 | `rb-free-mod` | 8 | free diatonic, one modulation to a close key | classical | **C** | LCME G8 [V RR] |
| 39 | `rb-coltrane` | 9 | Coltrane substitution | jazz | **J** | Levine ch. 15 [V RR] |
| 40 | `rb-cycle-tune` | 9 | a whole tune round the cycle | jazz | **J** | |
| 41 | `rb-negative` | 9 | negative harmony | jazz | **J** | |
| 42 | `rb-sight` | 9 | an L8 rule at sight, in tempo | jazz | **J** | its `params` are jazz rules plus `rb-free-mod`; Q3 adds no classical sight rule in v0.1 |
| 43 | `rb-chorale` | 9 | a chorale in four voices; Bach after | classical | **C** | Riemenschneider [V RR]; waits |

**Totals:** S 11 (`k-rbr-1…8, 10, 20, 23`), C 7 (`14, 18, 24, 27, 28, 38, 43`), J 25 (the rest). Of today's 13 `classical` rules, 5 become S (`k-rbr-4, 6, 7, 10, 23`), 1 becomes J (`k-rbr-13`) and 7 stay C. Of the 6 `both` rules, 5 become S and `rb-1357` becomes J. Of the 24 `jazz` rules, `rb-mi` becomes S and 23 stay J.

**The moved steps (REHARM §2), given forms of a rule:** `k-ctone-1` (given form of `rb-135`) → **S**; every other moved step (`k-ctone-2…7`, `k-reharm-4, -16, -18, -23, -24`, `k-tune-7…10`, `k-theory-5`) stays **J** (their families are jazz in styles.ts; each is a jazz device or a jazz voicing).

## 2. The shared base (L0–L4)

What both traditions share, and where it lives. Every item here is S: one level, counting for both tracks.

| Concept | Where in the base | Source |
|---|---|---|
| **A chord whose tones hold the melody note** (the note as root, 3rd, 5th, 7th) | `rb-root` L0, `rb-third` / `rb-fifth` L1, `rb-135` L2 (+ `k-ctone-1`), `rb-seventh` L3 | classical: "each soprano note can be the root, 3rd or 5th of three triads" [V RR, Iowa State open text ch. 11.1, https://iastate.pressbooks.pub/comprehensivemusicianship/?p=413]; jazz: "all the chords where that note is an acceptable harmony" [V RR, https://www.thejazzpianosite.com/?p=396] |
| **Tonic, subdominant and dominant function** | `rb-I-V` L1, `rb-I-IV-V` L2 | ABRSM Theory G4: "triads (root position) on the tonic, subdominant and dominant" [V]; SJSU proficiency "harmonize a simple melody at sight using I, IV, and V" [V RR, https://sjsu.edu/music/current-students/piano-proficiency-exam.php]; Berklee Online "tonic / subdominant / dominant substitution" [V RR, https://online.berklee.edu/courses/reharmonization-techniques] |
| **Cadences** | `rb-cadence` L3 (V–I, IV–I, x–V) | ABRSM G5: "perfect, plagal and imperfect cadences" [V] |
| **Diatonic substitutes** (ii, iii, vi for I, IV, V) | `rb-diatonic` L4 | Kostka & Payne ch. 7 "Harmonic Progression" holds "Harmonizing a Simple Melody" [V RR]; Felts "simple substitution, diatonic approach" [V RR] |
| **Harmonic rhythm** | not a rule: a within-level axis (§5, A2). The base keeps today's grid: one slot a bar to L3, two a bar in 4/4 from L4 (`slotsOfTune`, `per`) | [P] |

**Why the base ends at L4.** Below L5 the two traditions ask for the same thing on the same material (diatonic triads and 7ths, functional progressions, phrase-end cadences); from L5 they diverge (classical: inversions, the cadential 6/4, voice leading; jazz: colour tones, inserted dominants). It matches the shared Harmony · building rows in `TRACK_OF_LEVEL` (plain triads and 7ths shared from L3). Two later rules are shared because both traditions use the device as is: `rb-mi` and `rb-pedal` (L7).

## 3. The classical ladder L0–L8

### 3.1 The sources (all opened 2026-12-15 unless marked RR)

- **ABRSM Music Theory syllabus from 2020, Grades 1–5** [V]: https://www.abrsm.org/sites/default/files/2023-09/music-theory-syllabus-outline-grades-1-5-from-2020.pdf. G4 item 4: root-position triads on tonic, subdominant and dominant. G5 item 4: "the root position (a), 1st inversion (b) and 2nd inversion (c) forms of the tonic, supertonic, subdominant and dominant chords"; "the choice of suitable chords at cadential points of a simple melody in the major key of C, G, D or F"; perfect, plagal and imperfect cadences.
- **ABRSM Music Theory syllabus from 2020, Grades 6–8** [V]: https://www.abrsm.org/sites/default/files/2023-09/theory-syllabus-sheet-2020-g6-8.pdf.
  - G6: 5/3, 6/3 and 6/4 chords on any degree of major or minor; V7 in all inversions; the supertonic 7th in root position and first inversion; "principles of modulation"; cadences; passing, auxiliary, appoggiatura, changing notes; "indication of suitable chords for the accompaniment of a diatonic melody of about eight bars in any key" or a figured bass to a given melody; "writing specified chords for voices in four parts or for keyboard".
  - G7: all diatonic secondary 7th chords and inversions; "the Neapolitan sixth and the diminished seventh chords"; suspensions.
  - G8: "all standard diatonic and chromatic chords".
- **Kostka & Payne, *Tonal Harmony*, 6th ed., McGraw-Hill 2009**, table of contents [V]: https://highered.mheducation.com/sites/0073401358/information_center_view0/table_of_contents.html. Order: ch. 5–6 voice leading and root-position part writing, 7 Harmonic Progression, 8 first inversion, 9 second inversion, 10 Cadences, Phrases and Periods, 11–12 non-chord tones, 13 V7, 14 II7 and VII7, 15 other diatonic 7ths, 16–17 Secondary Functions, 18–19 modulation, 21 Mode Mixture, 22 Neapolitan, 23–24 Augmented Sixth.
- ***Concise Introduction to Tonal Harmony*, 3rd ed., W. W. Norton**, table of contents [V]: https://seagull.wwnorton.com/conciseharmony3/toc. Authors are not shown on that page; the attribution to Burstein & Straus is [P] (from memory, not verified). Order: ch. 9 I and V, 11 I6 and V6, 14 Approaching the Dominant: IV, ii6, ii6/5, 15 Embellishing V: Cadential 6/4, 17 viio7, 25 Applied Dominants of V, 26 Other Applied Chords, 27 Modulation to the Dominant Key, 28 Closely Related Keys, 29 Modal Mixture, 30 ♭II6: The Neapolitan Sixth, 31 Augmented Sixth Chords.
- **Aldwell & Schachter, *Harmony and Voice Leading*, 3rd ed., Harcourt Brace 2002**, chapter numbers as assigned in MIT OCW 21M.301 (Spring 2005) readings [V]: https://ocw.mit.edu/courses/music-and-theater-arts/21m-301-harmony-and-counterpoint-i-spring-2005/readings/. Order: ch. 6 root-position tonic and dominant, 7 first inversion, 8 inversions of V7, 9 preparing the dominant, 10 the cadential six-four, 11–13 IV, VI, II7 / IV7, 25 applied dominants, 26 diatonic modulation. Chapter titles are not on that page; the topics are the lecture names.
- **Piston, *Harmony*:** no table of contents could be opened (searched 2026-12-15). **Not used.**
- **LCME Piano 2026, Keyboard Harmony Test** [V RR]: https://lcme.uwl.ac.uk/media/gplj3uwq/lcme-piano-2026-keyboard-harmony-tests-sample-tests.pdf. I–V (G1) → I–IV–V, 8 bars (G3) → unseen melody with LH chords (G4–5) → minor, inversions (G6–7) → free diatonic with modulation (G8).
- **Riemenschneider (ed.), *371 Harmonized Chorales and 69 Chorale Melodies with Figured Bass*, G. Schirmer 1941** [V RR]: https://imslp.org/wiki/371_Harmonized_Chorales_and_69_Chorale_Melodies_(Bach,_Johann_Sebastian).

**What the sources agree on (the order the ladder follows):** I–V → I–IV–V → cadences → inversions and the cadential 6/4 → the pre-dominant (ii6, ii6/5) and V7 → non-chord tones in the melody → minor → applied (secondary) chords → modulation → mixture → Neapolitan → augmented sixths → four-part writing throughout at the top. The three textbooks place applied chords **after** the whole diatonic vocabulary and before modulation; ABRSM places the Neapolitan and dim7 at G7 and "all chromatic chords" at G8. **Level ≈ ABRSM grade** is the app's own hint (memory `progress-model-decisions`), so ABRSM G5–G8 anchor L5–L8 [P for the mapping, V for the grade contents].

### 3.2 The ladder

New rules are **bold** with their proposed step (§6). Order within the level is §5.2.

| L | Rules (S = shared, C = classical) | Anchor |
|---|---|---|
| 0 | `rb-root` S | [P] (practice level, REHARM Q1) |
| 1 | `rb-third` S, `rb-fifth` S, `rb-I-V` S | LCME G1 [V RR] |
| 2 | `rb-135` S (+ `k-ctone-1` S), `rb-I-IV-V` S | LCME G3 / SJSU [V RR] |
| 3 | `rb-seventh` S, `rb-cadence` S | ABRSM G5 cadences [V]; Kostka ch. 10 [V] |
| 4 | `rb-diatonic` S, **`rb-inv6` C (k-rbr-44)** | ABRSM G5 "1st inversion (b)" [V]; Kostka ch. 8 [V]; A&S ch. 7 [V]; Norton ch. 11 [V] |
| 5 | `rb-v7-inv` C, **`rb-cad64` C (k-rbr-45)** | ABRSM G5 "2nd inversion (c)" and cadential points [V]; Kostka ch. 9 [V]; A&S ch. 10 [V]; Norton ch. 15 [V] |
| 6 | `rb-minor` C, **`rb-predom` C (k-rbr-46)**, **`rb-nct` C (k-rbr-47)** | ABRSM G6: any key, supertonic 7th, melodic decoration [V]; Kostka ch. 11–14 [V]; A&S ch. 9, 12 [V]; Norton ch. 14 [V] |
| 7 | `rb-per-note` C, `rb-bass-step` C, `rb-pedal` S, `rb-mi` S, `rb-secdom-all` C, **`rb-dim7` C (k-rbr-48)**, **`rb-neap` C (k-rbr-49)** | ABRSM G7 "Neapolitan sixth and diminished seventh" [V]; Kostka ch. 16–17, 21–22 [V]; Norton ch. 25–26, 29–30 [V]; LCME G7 V/V [V RR] |
| 8 | `rb-free-mod` C, **`rb-aug6` C (k-rbr-50)**, **`rb-satb` C (k-rbr-51)** | ABRSM G8 "all standard chromatic chords", G6 four parts [V]; Kostka ch. 18, 23–24 [V]; Norton ch. 27–28, 31 [V]; LCME G8 [V RR] |
| 8+ | `rb-chorale` C (waits G-R8) | Riemenschneider [V RR] |

**Where the app departs from a source (each [P]):**
- `rb-seventh` (L3, shared) comes before ABRSM's V7 (G6). The app's Harmony · building teaches diatonic 7ths at L3 for both tracks, and the rule only asks for the note as a 7th, not for its resolution.
- Modulation sits at L8 (`rb-free-mod`, LCME G8), while ABRSM G6 asks for "principles of modulation" and the textbooks place it before mixture and the Neapolitan. Q3 offers a modulation-to-the-dominant rule at L7 as an option; the default keeps L8.
- The three textbooks start four-part writing at once (Kostka ch. 5–6); the app delays the 4-voice check to L8 (`rb-satb`) because the keyboard task (LCME, SJSU, ABRSM G6 "or for keyboard") is chords plus melody, and voice leading is logged, not graded, below that (REHARM §4.1).

### 3.3 The new classical rules (checks on the existing `RbRule` shape)

| Step | Id | L | Rule | Check (mod 12, REHARM §4.1 notation) |
|---|---|---|---|---|
| 44 | `rb-inv6` | 4 | I, ii, IV, V, vi; at least two chords in first inversion, the bass smoother than root position | chord ∈ the five; ≥ 2 slots with B = the chord's 3rd; `inv: true` |
| 45 | `rb-cad64` | 5 | a cadential 6/4 at the final cadence: I6/4 – V(7) – I | slots e−2, e−1, e: I with B = R + 7, then V or V7 over the same bass, then I root position; the 6/4 on a strong slot |
| 46 | `rb-predom` | 6 | every cadence's V is approached by IV, ii6 or ii6/5 | at each phrase end x–V–I or x–V: x ∈ {IV, ii with B = its 3rd, ii7 with B = its 3rd} |
| 47 | `rb-nct` | 6 | a melody with passing and auxiliary notes: harmonize strong notes only; weak notes outside the chord must be passing or auxiliary | strong notes: the base check; each weak note not in the slot's chord moves by step in and by step out (same direction = passing, return = auxiliary). Uses the existing meter-aware strong notes (REHARM §7.1); material: tunes with weak-beat steps |
| 48 | `rb-dim7` | 7 | minor key: the leading-tone diminished 7th resolving to i at least once | q = dim7 with pcs ⊇ {key − 1}; next chord i (any inversion); `mode: 'minor'` |
| 49 | `rb-neap` | 7 | minor key: the Neapolitan sixth before V at least once | chord = major triad on key + 1 with B = its 3rd; next V, V7 or I6/4–V |
| 50 | `rb-aug6` | 8 | an augmented sixth (Italian, French or German, named at the start) before V | pcs = {key + 8, key, key + 6} (+ key + 2 Fr, + key + 3 Ger); B = key + 8; next V or I6/4; `params: ['it', 'fr', 'ger']` |
| 51 | `rb-satb` | 8 | the rule `rb-free-mod` in four voices (keyboard or SATB): no parallel 5ths or 8ves, the leading tone rises at V–I in an outer voice, voices within an octave of each other above the bass | `rb-free-mod`'s check + a **new voice-leading check** (Q4). The pitch assignment of 4 voices comes from the played cluster (lowest = bass, highest = melody, the two inner by pitch) |

**Material:** the songbook's PD tunes, filtered by the existing solvability test (REHARM §9). `rb-dim7`, `rb-neap` need minor tunes; `rb-aug6` needs a cadence with a ♭6̂–5̂ in the bass, so a tune enters only if the solver finds one. Chorale melodies stay behind G-R8.

## 4. The jazz ladder L0–L8

### 4.1 The sources

- **Levine, *The Jazz Theory Book*, Sher 1995**, Part III "Reharmonization" (p. 257): ch. 13 Basic Reharmonization (p. 259), ch. 14 Advanced Reharmonization (p. 303), ch. 15 Coltrane Changes (p. 351), ch. 16 Three Reharmonizations (p. 371) [V RR, https://www.ejazzlines.com/mc_files/2/shjtb.pdf]. Subsection topics of ch. 13–14: **not seen** [I in RR]. What is verified: basic before advanced, and Coltrane changes last.
- **Levine, *The Jazz Piano Book*, Sher 1989**: ch. 6 Tritone Substitution (p. 37), ch. 14 Upper Structures [V RR, https://www.ejazzlines.com/wp-files/2/shjpb.pdf].
- **Felts, *Reharmonization Techniques*, Berklee Press 2002**, publisher blurb: "simple substitution, diatonic approach, adding dominant and subdominant chords", harmonic displacement, modal interchange [V RR, https://www.guitarcenter.com/Berklee-Press/Reharmonization-Techniques-Book.gc]. Order of the blurb list only.
- **Berklee Online, "Reharmonization Techniques"** (Rochinski) lesson list: tonic / subdominant / dominant substitution; diatonic, dominant, chromatic and parallel approach chords; bass-line reharm; line cliché; blues reharm; modal reharm [V RR, https://online.berklee.edu/courses/reharmonization-techniques].
- **Open Studio** (opened 2026-12-15) [V, titles only]:
  - *Solo Piano Basics: Ballads* (Jeremy Siskind), first section "Reharmonization": Reharm Devices, Reharm Games, Reharm on Misty. https://www.openstudiojazz.com/courses/solo-piano-basics-ballads/
  - *Jazz Piano Method* (Peter Martin) lists the lessons "All About Reharmonization" and "10 Levels of Reharm Voicings". https://www.openstudiojazz.com/courses/jazz-piano-method/?lesson=524278
  - The lesson contents are behind the membership and were **not seen**. Open Studio therefore confirms that reharm is taught as devices plus games, and as levels of voicings, but **gives no verifiable order**. No rung below cites it for an order.

**What the sources support:** substitution of the same function first (Berklee, Felts) → adding dominants and ii–Vs (Felts; Levine ch. 13 is "basic") → approach chords, tritone subs (Levine *Piano Book* ch. 6) → bass-line devices, line cliché (Berklee) → modal interchange (Felts lists it after the dominant work) → non-tertian / modal reharm, constant structure (Berklee's last item "modal reharm" [V RR]; Schmeling *Berklee Today* 2001 [V RR]) → Coltrane changes last (Levine ch. 15). The colour-tone role rules (9 → 13 → 11 → altered) follow the tension order of HARMONY-REHARM §2 [V RR] and are [P] as a level order.

### 4.2 The ladder

| L | Rules (S = shared, J = jazz) | Anchor |
|---|---|---|
| 0–3 | the shared base (§2) | as §3.2 |
| 4 | `rb-diatonic` S, `rb-1357` J (+ `k-ctone-2` J) | RR §2.2 [V RR] |
| 5 | `rb-sixth` J, `rb-ninth` J, **`rb-func-sub` J (k-rbr-52)**, `rb-secdom` J | Berklee "tonic / subdominant / dominant substitution" first [V RR]; Felts "simple substitution … adding dominant" [V RR] |
| 6 | `rb-eleven` J, `rb-iiV` J, `rb-tritone` J (+ `k-ctone-3`, `k-reharm-23`) | Levine ch. 13 "basic" [V RR title]; Levine *Piano Book* ch. 6 [V RR] |
| 7 | `rb-colour13`, `rb-rotate`, `rb-mi` S, `rb-pedal` S, `rb-bass-chrom`, `rb-cliche`, `rb-pdim` (+ `k-ctone-4`, `k-reharm-24`) | Berklee: approach chords → bass-line reharm → line cliché [V RR]; Felts: modal interchange [V RR] |
| 8 | `rb-colour-fix`, `rb-tt11`, `rb-backcycle`, `rb-chrom-iiV`, `rb-dimsub`, `rb-constant`, `rb-plane`, `rb-quartal`, `rb-ust` (+ `k-ctone-5/6/7`, `k-reharm-4/16/18`, `k-theory-5`, `k-tune-7…10`) | Levine ch. 14 "advanced" [V RR title]; Berklee "modal reharm" last [V RR]; Levine *Piano Book* ch. 14 [V RR] |
| 8+ | `rb-cycle-tune`, `rb-coltrane`, `rb-negative`, `rb-sight` | Levine ch. 15 [V RR] |

### 4.3 The new jazz rule

| Step | Id | L | Rule | Check |
|---|---|---|---|---|
| 52 | `rb-func-sub` | 5 | the given chords shown; replace at least two by another chord of the same function that holds the melody note (I → iii7 or vi7; IV → ii7; V7 → viiø7) | `needsOrig: true`; for ≥ 2 slots, chord ≠ orig and function(chord) = function(orig) by the table; base check on m |

## 5. The difficulty order within a level

### 5.1 The axes

| Axis | What it measures | Easy → hard |
|---|---|---|
| **A1 melody chromaticism** | strong melody notes outside the key ÷ strong notes | 0 → any |
| **A2 harmonic-rhythm density** | slots a bar | 1 a bar → 2 a bar → every beat → every note (`rb-per-note`) |
| **A3 voices** | how many voices are graded | chord + melody (today) → outer voices graded (bass line) → 4 voices graded (`rb-satb`, `rb-chorale`); in jazz the `voicing` axis (shell → rootless → drop 2 → drop 3 → quartal) |
| **A4 key distance** | the key | the level's K_H(L) in its existing order (C, G, F first, then by accidentals) |
| **A5 form length** | the material | note → cell → 4-bar phrase → whole melody (8–32 bars) → unseen tune at sight |
| **A6 mode** | major or minor | major → minor (rules with `mode: 'both'`) |
| **A7 rule tightness** | what the rule leaves open | a named role or a closed chord set → a relation over 2 chords → a relation over 3–4 chords → a shape rule (no tertian reading) |

### 5.2 Mechanisms (all existing; no new engine)

| Axis | Mechanism that already exists | What this spec adds |
|---|---|---|
| A7 (+ A1 by the rule's vocabulary) | the serve order of the level's steps | **data:** a per-track teaching-order list `RBR_ORDER: Record<TrackId, string[]>`, read like `PIANO_SUB_RUNGS` ("teaching order inside each block = the order written here", subRungs.ts). It breaks ties inside a level only; the offer gate, the level and the pass rules are untouched |
| A5 | REHARM §5 stages S1 → S3 (`scopeOf`, `rbrStage`) | nothing |
| tempo | S4, the one tempo engine (`rbTempo(level)`) | nothing |
| A4 | key = a new item (rule × key), K_H(L) (keySets.ts) | nothing |
| A6 | the tune filter `rbTunes` by `mode` | serve major tunes first when the rule allows both [P] |
| A1, A2, A5 inside a stage | the tune pick in `rbrMaterial` (seeded today) | **a static prior** to sort the usable tunes: d(t) = 2·(chromatic strong notes ÷ strong notes) + (slots a bar − 1) + log2(bars ÷ 8). Weights are guesses [P]. S2 / S3 take the easiest unused tune; S4's "fresh tune" the next one |
| A3, and every axis at S5 | the variation engine and the load model (VL §2–§4: `exprOpen`, `kCap`, budget B, one new axis a take); material load μ (VL §3.3) once a base has a tempo record | the classical values of the existing `voicing` axis: `outer` (melody + bass graded) and `satb` (4 voices graded), opening by the Reharm classical level (L6 and L8). No new axis |

### 5.3 The teaching order per level (the `RBR_ORDER` data)

Read left to right. New rules in **bold**.

| L | Classical | Jazz |
|---|---|---|
| 0 | `rb-root` | `rb-root` |
| 1 | `rb-third` → `rb-fifth` → `rb-I-V` | same |
| 2 | `k-ctone-1` → `rb-135` → `rb-I-IV-V` | same |
| 3 | `rb-seventh` → `rb-cadence` | same |
| 4 | `rb-diatonic` → **`rb-inv6`** | `k-ctone-2` → `rb-1357` → `rb-diatonic` |
| 5 | `rb-v7-inv` → **`rb-cad64`** | `rb-sixth` → `rb-ninth` → **`rb-func-sub`** → `rb-secdom` |
| 6 | **`rb-predom`** → **`rb-nct`** → `rb-minor` | `rb-eleven` → `k-ctone-3` → `k-reharm-23` → `rb-iiV` → `rb-tritone` |
| 7 | `rb-per-note` → `rb-bass-step` → `rb-pedal` → `rb-secdom-all` → `rb-mi` → **`rb-dim7`** → **`rb-neap`** | `k-ctone-4` → `rb-colour13` → `rb-rotate` → `rb-mi` → `rb-pedal` → `rb-bass-chrom` → `rb-cliche` → `rb-pdim` → `k-reharm-24` |
| 8 | `rb-free-mod` → **`rb-aug6`** → **`rb-satb`** | `rb-colour-fix` → `rb-tt11` → `rb-backcycle` → `rb-chrom-iiV` → `rb-dimsub` → `k-reharm-4` → `k-reharm-16` → `rb-constant` → `k-reharm-18` → `rb-plane` → `rb-quartal` → `rb-ust` → `k-ctone-5` → `k-ctone-6` → `k-ctone-7` → `k-theory-5` → `k-tune-7…10` |
| 8+ | `rb-chorale` | `rb-cycle-tune` → `rb-coltrane` → `rb-negative` → `rb-sight` |

**Why this order (by axis):** inside a level, a role rule on a single note (A5 note, A7 named role) before a vocabulary rule on a phrase; a closed diatonic set before chromatic chords (A1); 2-chord relations before 3–4-chord relations (A7: `rb-iiV` and `rb-backcycle` need 3–4 slots); major-only rules before minor (A6: `rb-minor`, `rb-dim7`, `rb-neap` last in their level where they share it); density last in the classical L7 head (`rb-per-note` first, because it is the A2 step the later L7 rules run on); 4 voices graded last (A3: `rb-satb`); the moved given steps right before the rule they are the given form of (REHARM §2), whole heads (`k-tune-7…10`) last (A5).

**A two-track learner** gets both lists. A shared rule appears in both and is served once; its pass counts in both tracks (TRACKS §2 S).

## 6. Gaps: how many new rules

Rules a track has per level, before and after (S + own track; moved steps not counted; ≥ 2 per level from L1 is REHARM §4.5's floor, kept per track).

| L | Classical now | Classical after | Jazz now | Jazz after |
|---|---|---|---|---|
| 0 | 1 | 1 | 1 | 1 |
| 1 | 3 | 3 | 3 | 3 |
| 2 | 2 | 2 | 2 | 2 |
| 3 | 2 | 2 | 2 | 2 |
| 4 | **1** | 2 (+ `rb-inv6`) | 2 | 2 |
| 5 | **1** | 2 (+ `rb-cad64`) | 3 | 4 (+ `rb-func-sub`) |
| 6 | **1** | 3 (+ `rb-predom`, `rb-nct`) | 3 | 3 |
| 7 | 5 | 7 (+ `rb-dim7`, `rb-neap`) | 7 | 7 |
| 8 | **1** | 3 (+ `rb-aug6`, `rb-satb`) | 9 | 9 |
| 8+ | 0 served (`rb-chorale` waits) | 0 served | 4 | 4 |

- **Classical:** 4 levels below the floor (L4, L5, L6, L8) and two textbook topics with no rule (Neapolitan, dim7 at ABRSM G7). **8 new rules**, `k-rbr-44…51`. One needs a new check function (`rb-satb`'s voice leading, Q4); the other 7 use the existing `slot` / `pair` / `seq` predicates.
- **Jazz:** no level below the floor. **1 new rule** (`k-rbr-52`, `rb-func-sub`) fills the first item on both jazz syllabi (Berklee, Felts), which no rule covers. L7 and L8 are deep (7 and 9 rules + 11 moved steps); the order of §5.3 carries them.
- **Total: 9 new rules**, appended `k-rbr-44…52`.

## 7. Migration (ids never change)

- **Tags (styles.ts `TRACK_OF_LEVEL`):** the family row `k-rbr: 'jazz'` stays as the default; step rows override it:
  - `...each('k-rbr', [1, 2, 3, 4, 5, 6, 7, 8, 10, 20, 23], 'shared')`;
  - `...each('k-rbr', [14, 18, 24, 27, 28, 38, 43, 44, 45, 46, 47, 48, 49, 50, 51], 'classical')`;
  - jazz by the family default: `9, 11–13, 15–17, 19, 21, 22, 25, 26, 29–37, 39–42, 52`;
  - `...each('k-ctone', [1], 'shared')` (the given form of `rb-135`).
- **`RbRule.style` is removed** (one layer: the track tag, as T1 removed `FamilyDef.style`). REHARM §4.5's serve-order rule is replaced by TRACKS §3 (offers by track level) and §5.3 here. `tests/trackTags.test.ts` gains: every `k-rbr` step has a tag; every level L1–L8 has ≥ 2 rules per track (S + own).
- **SPEC-TRACKS §2 row:** "Harmony · reharm | O | — | yes" → "Harmony · reharm | S to L4, V from L5 | functional harmonization (chorale style) | reharmonization" (Q8; TRACKS v0.3 when approved).
- **Levels:** stored per track for the V cells, once for the S cells (TRACKS §6). A pass on an S rule counts in both tracks' Reharm level.
- **Records:** no users (memory `no-active-users`); the owner's accounts keep every pass. A pass on `rb-secdom` (now J) no longer counts for a classical-only learner; a pass on `rb-I-V`, `rb-cadence`, `rb-diatonic` (now S) now counts for jazz too. Shown levels never drop (memory `never-lose-progress`; TRACKS §4).
- **A two-track learner** sees "Reharm: Classical N · Jazz M" on the Harmony area (TRACKS §3 display) and gets both ladders (§5.3); minutes for V items split equally (TRACKS §3).
- **Build order (when approved):** tags and the `style` removal → `RBR_ORDER` + the tune prior → `rb-inv6`, `rb-cad64`, `rb-predom`, `rb-nct` (classical L4–L6 floor) → `rb-func-sub` → `rb-dim7`, `rb-neap`, `rb-aug6` → the voice-leading check + `rb-satb` and the `voicing` values `outer` / `satb`.
- **Tests (related files only, UTC and local time):** `tests/trackTags.test.ts`, `tests/trackStyleGolden.test.ts`, the reharm rule tests of REHARM §13.1 (each new rule: a solvable PD tune exists in its key set, a correct take passes, one named wrong take fails with its line), `tests/specsIndex.test.ts`.

**Holes this draft knows of:** the voice-leading check (Q4) has no spec yet beyond §3.3; the tune prior's weights are guesses with no calibration plan beyond the owner's accounts; the classical side of `rb-pedal`, `rb-per-note` and `rb-bass-step` has no opened source; `rb-sight` stays jazz-only. Spec-check (the 22 items) not run on v0.1.

## 8. Owner questions (each with a default)

1. **A shared base L0–L4.** Both tracks share Reharm L0–L4 (chord tones, I–IV–V, cadences, the six triads); a pass there counts in both. **Default: yes.**
   - בסיס משותף ברמות 0–4, ומעבר בו נספר לשני המסלולים? ברירת מחדל: כן.
2. **Secondary dominants split by track.** `rb-secdom` (L5) becomes jazz; classical reaches secondary dominants at L7 (`rb-secdom-all`), where ABRSM and the textbooks put them. Levels and ids do not change. **Default: yes.**
   - דומיננטה משנית: בג׳אז ברמה 5, בקלאסי ברמה 7 (כמו ב־<bdi>ABRSM</bdi>)? ברירת מחדל: כן.
3. **A modulation rule at classical L7** (to the dominant, by a pivot chord), before the free modulation of L8. **Default: no, not in v0.1** (L7 already has 7 rules; LCME puts modulation at G8).
   - כלל מודולציה לדומיננטה ברמה 7 בקלאסי? ברירת מחדל: לא, בינתיים.
4. **A voice-leading check for 4 voices** (no parallel 5ths or 8ves, leading tone rises in an outer voice, spacing), counting only in `rb-satb` and `rb-chorale`; elsewhere it stays feedback only. **Default: yes.**
   - בדיקת הובלת קולות בארבעה קולות, שנספרת רק בכללי ארבעת הקולות? ברירת מחדל: כן.
5. **Reharm required in the Classical track** from Level 1, as REHARM D1 made it required for everyone. **Default: yes.**
   - הרמון מנגינה חובה גם במסלול הקלאסי, מרמה 1? ברירת מחדל: כן.
6. **`rb-mi` (borrowed chord) and `rb-pedal` (pedal point) shared at L7.** **Default: yes.**
   - אקורד שאול וצליל עוגב משותפים לשני המסלולים ברמה 7? ברירת מחדל: כן.
7. **The 9 new rules (8 classical, 1 jazz)** in the build order of §7, classical L4–L6 first. **Default: yes.**
   - 9 כללים חדשים, קודם הקלאסיים של רמות 4–6? ברירת מחדל: כן.
8. **Amend SPEC-TRACKS §2:** Harmony · reharm from "O, jazz only" to "S to L4, V from L5". **Default: yes, as TRACKS v0.3.**
   - לעדכן את טבלת המסלולים: הרמון מנגינה משותף עד רמה 4, ולפי מסלול מרמה 5? ברירת מחדל: כן.
