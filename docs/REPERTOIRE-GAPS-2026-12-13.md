# Repertoire difficulty and gaps (2026-12-13)

Owner request, 2026-12-13: inside each level the library's pieces were listed in no difficulty order. Köhler's Melody in F (Op. 190 No. 27) sat beside Petzold's Minuet in G (BWV Anh. 114) as a peer, although the minuet is clearly harder. He asked for three things:

- (a) the pieces of each level ordered easiest first, with the order visible;
- (b) the gaps between difficulty steps inside each level;
- (c) the gaps in keys, since higher levels need more keys.

This document covers the model audit (§1), the ordering (§2), the gap report (§3) and a proposal for filling the gaps (§4). §4 was the owner's list (approved 2026-12-13); §5 reports what the fill pass could add, §6 the key by step matrices after it, §7 the next round (a list only).

Data: the library as of this branch, with 352 piano items and 64 guitar items, études included.

## 1. Audit of the difficulty model

### 1.1 How a level is set today

- **The record's `level`** is a hint. It is written into each library record, usually "≈ ABRSM grade N (from memory)".
- **The checked label** comes from `content/library/pieceLabels.ts`, `VERIFIED_LABELS`, researched on 2026-12-10. It is one of:
  - an ABRSM 2025–26 syllabus row;
  - a Trinity (from 2023) row;
  - an RCM 2022 row, converted through `RCM_TO_LEVEL`;
  - a Henle level, converted through `HENLE_TO_LEVEL`.

  The engine already used the label (`labelOf`, Repertoire area, ladder). **The library screen did not: it grouped, filtered and ordered by the record's hint.**
- **The piece model** stores its difficulty D(u) in `content/library/pieceFacts.ts`, as model v3 at the record's target tempo. It is used for credit and as a hold-out estimate. It has never ordered a list.

### 1.2 Melody in F against Minuet in G (BWV Anh. 114)

| | Köhler Op. 190 No. 27 | Petzold BWV Anh. 114 |
|---|---|---|
| External grade | **ABRSM 2025–26 Grade 1, A2** (syllabus checked 2026-12-13); RCM 2022 Level 2 (= app Level 1) | **RCM 2022 Level 3** (= app Level 2); Henle HN 349 level 1 |
| Record hint | Level 1 | Level 1 |
| Model D at target | 897 | 906 |

The minuet is harder. Two boards put it a level above Melody in F, and Henle rates it 1, the bottom of its scale. The minuet has two independent voices throughout and a left hand that moves in crotchets against the right. Melody in F is a right-hand tune over broken-chord left-hand figures that rarely change position.

**Why they appeared as peers:**

1. **The main cause.** The library listed both at their record hint (Level 1), although Anh. 114's checked label was already Level 2.
2. **The model barely separates them.** D differs by 9 points, about 0.1 of a level. The model under-weights voice independence. §1.4 shows the same pattern on every Bach invention.

### 1.3 Fixes made (clear errors)

1. **The library now lists every checked record at its label** (`classicalLibrary.ts`, `LIBRARY_ALL`). **68 records** had been listed one or more levels away from their own checked label. They include all the Anna Magdalena minuets (Anh. 113, 114, 116, 118, 120, 121), the Little Preludes, Inventions 10 and 13, Kinderszenen 2–7, the WTC preludes and Clementi Op. 36/1. Anh. 114 now lists at Level 2, Köhler at Level 1.
2. **Six new checked rows** were added. Each was read off the ABRSM Piano 2025 & 2026 specification (the same PDF as `ABRSM_URL`) and matched to the library record's own work and number:

| Library id | Row | Level |
|---|---|---|
| beyer-101-39 | Initial Grade B1, Melody in G (No. 39 from École préliminaire, Op. 101) | 0 (record said 1) |
| kohler-190-27 | Grade 1 A2, Melody in F, Op. 190 No. 27 | 1 |
| gurlitt-117-15 | Grade 1 A7, The Chase/The Hunt (No. 15 from First Lessons, Op. 117) | 1 |
| schumann-68-08 | Grade 3 A14, Wilder Reiter, Op. 68 No. 8 | 3 |
| heller-47-15 | Grade 5 B8, Study in E minor, Op. 47 No. 15 | 5 |
| burgmuller-100-15 | Grade 4 A7, Ballade, Op. 100 No. 15 (was RCM L4 → 3; ABRSM preferred by the table's rule) | 4 |

**One side effect of fix 1:** a piece with no tempo marking gets a target derived from its level (`piece/libraryTarget.ts`: 1.6 × 1.25^level notes a second). For 13 such pieces the target now follows the checked level:

- the Little Preludes BWV 925 and 939;
- Invention 12;
- WTC I preludes 1 and 5;
- Mozart K. 545 i;
- Mendelssohn Op. 30/6;
- Kinderszenen 4;
- Anh. 118;
- BWV 512, 516 and 691;
- Beyer 39.

`pieceFacts.ts` was regenerated. Minuet in G keeps its marked ♩112.

The library's "Türk No. 1" is *Every Beginning Is Hard*, not the Arioso in F that ABRSM lists, so it was **not** labelled.

### 1.4 How well the model agrees with external grades

There are 140 checked piano pieces, each with D at its target tempo. Spearman ρ between D and the checked level:

| Source | n | ρ |
|---|---|---|
| All checked | 140 | **0.78** |
| ABRSM | 16 | 0.94 |
| Trinity | 5 | 0.82 |
| Henle | 58 | 0.78 |
| RCM | 61 | 0.74 |
| Hints (unchecked records) | 212 | 0.71 |

The record hint against the checked label was ρ 0.90 before the fix. A model level was read as the checked level whose median D is nearest. On that reading, 58% of the checked pieces fall within one level and 33% match exactly.

**Big disagreements** (model level minus label ≥ 3 levels):

- **The model is too low on Bach counterpoint and on Classical sonata movements.** Examples:
  - Invention 1 (RCM L7 → 5): model ≈ 1.
  - Inventions 10 and 13: model ≈ 3, label 6.
  - WTC I preludes in C minor and D major (Henle 6 → 8): model ≈ 4.
  - Partita 2 Sinfonia (ARCT): model ≈ 4.
  - Mozart Gigue K. 574 (ABRSM G7): model ≈ 4.
  - Beethoven Op. 49/2 i–ii (RCM L8): model ≈ 3.
  - Mozart K. 545 i: model ≈ 3, label 6.
- **The model is too high on a few lyrical or fast pieces.** Examples:
  - Aria BWV 515 (RCM L2 → 1): model ≈ 5.
  - Burgmüller Op. 100/16 (Henle 1): model ≈ 5.
  - Mendelssohn Op. 30/6 (RCM L7 → 5): model ≈ 8.

These are piece-model questions (`engine/piece/pieceDifficulty.ts`, owned by the piece-coach work) and are not changed here. Inside a level the model D is still the only order signal for most pieces, which is why §2 uses it only *within* the checked level.

### 1.5 Unsure: for the owner (not changed)

Each of these hint records sits three or more levels from where the model reads it, and no board listing was found for it.

1. **Czerny Op. 821 Nos. 6, 7, 8, 15 and Op. 840 Nos. 2, 5, 6, 7, 10** sit at Levels 1–3, but the model reads 5–8. The target tempos are the likely cause (Czerny's metronome marks). Either lower the target or raise the level.
2. **Mozart K. 331 i, theme and variations 2, 3, 5 and 6** are at Level 8, but the model reads 3–5. ABRSM lists the theme plus variations 1–6 as one Grade 8 selection, so one variation alone is plausibly Level 5–6.
3. **Bach partita movements** (Partita 1 Corrente, Partita 3 Courante and Gigue, Partita 5 Allemande, Corrente and Gigue, Partita 6 Allemande and Courante) are hints at Level 8, but the model reads 4–5. French Suite 5 Courante (hint 7) also reads 3. The model under-reads counterpoint (§1.4), so the hints may well be right. Henle rates whole partitas, not movements.
4. **Hanon Nos. 11–20** sit at Level 3, but the model reads 0. These are mechanical patterns, so the model is probably right about reading load. The level is a pedagogy choice.
5. **Bach Little Prelude BWV 999** is a hint at 3, but the model reads 8, because of the broken-chord rate at the target tempo. Check the target tempo.
6. **Gurlitt Op. 117 No. 6** sits at 0, model 5. **Tchaikovsky Op. 39 No. 5** sits at 2, model 6. **Joplin School of Ragtime Nos. 1, 4 and 6** sit at 4, model 1.
7. **The level-name hint is off by one.** The library's level sheet shows "Level 3 · ≈ ABRSM 4", "Level 4 · ≈ ABRSM 5" and so on (`progressModel.gradeHint`). The label table maps ABRSM Grade N to Level N. One of the two should change. I recommend the hint follow the labels (Level N ≈ Grade N), as CALIBRATION-PIANO-GRADES says.
   **Fixed 2026-12-13 (owner):** `gradeHint` for piano and guitar now reads Level N as "≈ ABRSM N" (Level 8 = "≈ ABRSM 8"). Bass, drums, voice and the Ear aural line keep their own tables.

## 2. Order inside a level (built)

**The rule** (`engine/library/levelStep.ts`):

- The level is the checked label, else the hint.
- Inside the level, the model's D at the target tempo is placed on **fixed bands**, one per instrument and level. A band runs from P10 to P90 of D over the **checked** pieces of that level when there are at least 5. Otherwise it uses all of the level's pieces: piano Levels 0 and 4, and every guitar level (guitar has no checked labels yet).
- The band is cut into **5 steps**. A piece below P10 is step 1; a piece above P90 is step 5.
- Because the bands are fixed, an empty step is a real gap, and a filtered view never moves a piece.

**Where it shows:**

- **The library level lists** run easiest first (`browse.ts`, `difficultyOrder`). Ties fall back to the old order: essential, composer, then catalogue.
- **Every level-list and search row** starts with the step mark (`ui/StepMark.tsx`): five rising bars, the first n filled and the rest outlined. Shape carries the step, not colour. The mark has words for screen readers: "Step 2 of 5 in the level" / "שלב 2 מתוך 5 ברמה".
- **A one-line legend** sits above the level lists and in the library's info sheet:
  - "Step inside the level: 1 filled bar = easiest of the level, 5 = hardest. Lists run easiest first."
  - "שלב בתוך הרמה: עמודה מלאה אחת = הקלה ברמה, חמש = הקשה. הרשימות מהקלה לקשה."
- **Continue stays first.** The Continue block is unchanged, above everything.
- **The "Toward Level N" shelf** (`RepShelf.tsx` `ladderOf`): within the same fill and nearness, a piece already being learned comes first, then the easier piece of its level, then the essential one.
- **What next** (`engine/piece/whatNext.ts`): picks get a bonus for sitting about a quarter of a level above the piece just learned, worth up to 8 points, which falls to 0 a level away. After Melody in F the first pick is a slightly harder Level 1 or 2 piece, not a Level 3 one. Shelf picks still come first.
- **The Repertoire tab's tune tiers** (jazz and songs) carry no piece-model data, so they keep their order. The classical lists in Repertoire are this library screen.

Screenshots are in `scratchpad/shots-repdiff/` (Hebrew and English, 390 and 1280 px).

## 3. Gap report

The levels are the checked label, else the hint. Steps are as defined in §2.

### 3.1 Piano: difficulty steps

| Level | Items | Step 1 | 2 | 3 | 4 | 5 | Pieces only (no études): 1·2·3·4·5 | Gaps |
|---|---|---|---|---|---|---|---|---|
| 0 | 31 | 6 | 3 | 8 | 6 | 8 | 5·2·3·3·3 | none |
| 1 | 39 | 13 | 10 | 8 | 3 | 5 | 2·4·**0**·2·1 | pieces: step 3 empty, step 5 thin |
| 2 | 49 | 22 | 3 | 2 | 7 | 15 | 5·**1**·2·3·3 | pieces: step 2 thin |
| 3 | 50 | 16 | 5 | 3 | 5 | 21 | 4·4·2·2·11 | none (pieces bunch at step 5) |
| 4 | **15** | 4 | 2 | 2 | 2 | 5 | **0**·1·**0**·1·4 | **the whole level is thin**: 6 pieces, steps 1 and 3 empty |
| 5 | 27 | 8 | 4 | 3 | 5 | 7 | 8·4·3·5·6 | none |
| 6 | 52 | 22 | 4 | 10 | 7 | 9 | 19·4·10·7·8 | none |
| 7 | 32 | 8 | 7 | 4 | 7 | 6 | 8·7·4·7·6 | none |
| 8 | 57 | 26 | 10 | 8 | 6 | 7 | 25·10·6·4·6 | none |

Steps 1 and 5 collect the pieces outside a band (below P10 or above P90), so they are always the fullest.

### 3.2 Piano: keys

Each level's pieces are checked against K(L) = K_T(L), the technique key set (`engine/practice/keySets.ts`, ABRSM scale keys cumulated). Capitals are major keys, lower case minor.

| Level | Keys in K(L) | Covered | Missing |
|---|---|---|---|
| 0 | 2 | 1 | d |
| 1 | 5 | 4 | a |
| 2 | 9 | 7 | A, d |
| 3 | 13 | 13 | none |
| 4 | 18 | **5** | E♭ F♯ G A♭ A B♭ B, d f f♯ g a b |
| 5 | 24 | **10** | D♭ D E F♯ A♭ B♭ B, c c♯ e♭ g g♯ b♭ b |
| 6 | 24 | 17 | D♭ F♯ A♭ B, f♯ g♯ b♭ |
| 7 | 24 | 14 | E♭ E F♯, c♯ e♭ f f♯ g g♯ b♭ |
| 8 | 24 | 19 | F B, e♭ g♯ b♭ |

Levels 0–2 also hold pieces in keys outside their set (a; D, B♭, g; E, B♭, c). That is not a problem, since pieces bring their own keys.

### 3.3 Piano: style mix

Each cell is a count of items. "Études" counts the exercises and études among them.

| Level | Baroque | Classical | Romantic | 20th-c. PD | Jazz/ragtime | Études |
|---|---|---|---|---|---|---|
| 0 | 0 | 3 | 28 | 0 | 0 | 15 |
| 1 | 5 | 2 | 32 | 0 | 0 | 30 |
| 2 | 7 | 3 | 39 | 0 | 0 | 35 |
| 3 | 17 | 3 | 29 | 1 | 0 | 27 |
| 4 | 5 | **0** | 4 | 0 | 6 | 9 |
| 5 | 17 | 4 | 4 | 0 | 2 | 1 |
| 6 | 25 | 6 | 13 | 0 | 8 | 4 |
| 7 | 18 | 2 | 6 | 0 | 6 | 0 |
| 8 | 25 | 15 | 13 | 2 | 2 | 6 |

- Levels 0–3 are mostly Czerny, Gurlitt and Burgmüller études (the "Romantic" column).
- Classical-period pieces are thin up to Level 7, and **Level 4 has none**.
- There is **no 20th-century or jazz/ragtime piece below Level 3**.

### 3.4 Guitar

There are no checked labels, so the bands rest on all the pieces of each level and are weaker.

| Level | Items | Steps 1·2·3·4·5 | Keys covered / K(L) | Missing keys |
|---|---|---|---|---|
| 0 | 8 | 4·1·1·0·2 | 1/2 | d |
| 1 | 7 | 5·0·0·0·2 | 2/5 | F G d |
| 2 | 10 | 6·0·1·1·2 | 4/9 | D F A d g |
| 3 | 11 | 3·1·4·0·3 | 7/13 | E♭ F B♭ c g b |
| 4 | 12 | 4·2·1·1·4 | 7/18 | E♭ F♯ G A♭ B♭ B c f f♯ g b |
| 5 | 6 | 2·2·0·0·2 | 4/24 | 20 keys |
| 6 | 5 | 1·1·0·1·2 | 5/24 | 19 keys |
| 7 | **1** | 0·0·1·0·0 | 1/24 | 23 keys |
| 8 | 4 | 1·1·0·0·2 | 2/24 | 22 keys |

The piano key set is not a guitar standard. Guitar boards favour E, A, D, G and their minors. Read the guitar key column as a reference only.

The guitar style mix is Classical and Romantic up to Level 4, then Romantic plus a few Baroque pieces. There is no 20th-century or jazz piece.

## 4. Fill proposal (for the owner; nothing added)

**Scope and evidence:**

- **Public domain:** composer died before 1929 and the piece was published before 1929 (US rule, memory us-copyright-law).
- **Grade evidence:** the **ABRSM Piano 2025 & 2026** syllabus, row by row (parsed from the specification text; every row below is in it).
- **Source files:** "Mutopia ✓" means a confirmed Mutopia folder. "IMSLP" means the IMSLP work page exists (the number inside a collection was not checked). "–" means not found yet.
- **Difficulty step:** the step a piece will take is known only after its notes are converted and the model scores it. Each row names the gap it is meant to fill.
- **Keys:** where a key is marked "(m)" it is from memory and needs checking.

### 4.1 Piano

| # | Gap filled | Level (evidence) | Piece | Key | Period | Source |
|---|---|---|---|---|---|---|
| 1 | L1 key a; L1 piece step 3 | 1 (ABRSM G1 A13) | Purcell, Minuet in A minor Z. 649 | a | Baroque | IMSLP |
| 2 | L1 piece step 3; Classical period | 1 (G1 A10) | Hook, Gavotte in C, Op. 81 No. 3 | C | Classical | – |
| 3 | L1 piece step 3 | 1 (G1 A11) | L. Mozart, Minuet in F (Nannerl-Notenbuch No. 6) | F | Baroque/galant | IMSLP |
| 4 | L1 piece step 3 | 1 (G1 A15) | Türk, Arioso in F (12 Handstücke No. 1) | F | Classical | IMSLP (numbering differs; check) |
| 5 | L2 key d; L2 step 2 | 2 (G2 A13) | Purcell, Air in D minor Z. T676 | d | Baroque | – |
| 6 | L2 step 2; Classical period | 2 (G2 A2) | attr. Beethoven, Sonatina in G Anh. 5 No. 1, i | G | Classical | – |
| 7 | L2 step 2; Classical period | 2 (G2 A11) | Mozart, Minuet in D K. 7 | D | Classical | IMSLP |
| 8 | L2 step 2 | 2 (G2 B11) | Spindler, Waltz in A minor | a | Romantic | not checked |
| 9 | L2 step 2 | 2 (G2 B12) | Steibelt, Adagio in A minor (Sonatina in C) | a | Classical | IMSLP |
| 10 | L3 middle steps (only 2 pieces each at steps 3–4) | 3 (G3 A1) | Köhler, Sonatina in G Op. 300 No. 93, i | G | Romantic | – |
| 11 | L3 Classical period | 3 (G3 A10) | Mozart, Allegro in B♭ K. 3 | B♭ | Classical | IMSLP |
| 12 | L3 Classical period | 3 (G3 A2) | Mozart, Allegro in F K. 15a | F | Classical | IMSLP |
| 13 | L3 middle steps | 3 (G3 B14) | Tchaikovsky, Chanson italienne Op. 39 No. 15 | D | Romantic | IMSLP |
| 14 | **L4**: key G; Classical period | 4 (G4 A1) | Benda, Sonata in G, iii Allegro assai | G | Classical | **Mutopia ✓** |
| 15 | L4 key G; Classical period | 4 (G4 A2) | Cimarosa, Sonata in G C. 34 | G | Classical | – |
| 16 | L4 Classical period | 4 (G4 A3) | Haydn, Sonata in C Hob. XVI:1, Menuet and Trio | C | Classical | – |
| 17 | L4 key B♭ | 4 (G4 A4) | Alcock, Gavot (Suite No. 2 in B♭) | B♭ | Baroque | – |
| 18 | L4 Classical period | 4 (G4 A5) | Beethoven, Sonatina in F Anh. 5 No. 2, i | F | Classical | – |
| 19 | L4 Classical period | 4 (G4 A6) | G. Berg, Sonatina in C Op. 3 No. 7, i | C | Classical | – |
| 20 | L4 key a | 4 (G4 A13) | Heller, Study in A minor Op. 45 No. 2 | a | Romantic | – |
| 21 | L4 Classical period | 4 (G4 A16) | Mozart, Rondo in F K. 15hh | F | Classical | IMSLP |
| 22 | L4 key a | 4 (G4 B1) | Grieg, Waltz Op. 12 No. 2 | a | Romantic | IMSLP |
| 23 | L4 key G | 4 (G4 B11) | Hummel, Romance in G Op. 52 No. 4 | G | Classical | IMSLP |
| 24 | L4 Romantic | 4 (G4 A15) | Köhler, Sledging Party (Kinderfreund Op. 243) | ? | Romantic | IMSLP |
| 25 | L5 key g | 5 (G5 A5) | Beethoven, Bagatelle in G minor Op. 119 No. 1 | g | Classical | IMSLP |
| 26 | L5 key b | 5 (G5 B3) | Schubert, Waltz in B minor D. 145 No. 6 | b | Romantic | – |
| 27 | L5 key B♭ | 5 (G5 B9) | Kirchner, Sonatina Op. 70 No. 5, iii Andante | B♭ | Romantic | IMSLP |
| 28 | L5 Romantic (4 items) | 5 (G5 A1) | Burgmüller, La tarentelle Op. 100 No. 20 | d (m) | Romantic | IMSLP (Mutopia has Nos. 1–18 only) |
| 29 | L5 Classical period | 5 (G5 A9) | Haydn, Sonata in G Hob. XVI:G1, i | G | Classical | IMSLP |
| 30 | L5 Classical period | 5 (G5 A13) | Kuhlau, Sonatina in C Op. 55 No. 3, i | C | Classical | IMSLP |
| 31 | L5 Classical period | 5 (G5 A2) | Clementi, Sonatina in C Op. 36 No. 3, i | C | Classical | IMSLP |
| 32 | L5 key c | 5 (G5 B13) | Pachulski, Prelude in C minor Op. 8 No. 1 | c | Romantic | – (check publication year) |
| 33 | L7 key E | 7 (G7 A9) | Haydn, Sonata in E Hob. XVI:31, i | E | Classical | IMSLP |
| 34 | L7 key E | 7 (G7 A14) | Scarlatti, Sonata in E K. 380 | E | Baroque | IMSLP |
| 35 | L7 key E | 7 (G7 B9) | Liszt, Consolation No. 5 in E | E | Romantic | IMSLP (Mutopia has Nos. 1, 3, 4) |
| 36 | L7 key E | 7 (G7 B11) | Mendelssohn, Song without Words Op. 19 No. 1 | E | Romantic | IMSLP |
| 37 | L7 key f | 7 (G7 A4) | C. P. E. Bach, Sonata in F minor Wq. 63/6, i | f | Classical | not checked |
| 38 | L7 key f | 7 (G7 B10) | Lyadov, Mazurka in F minor Op. 57 No. 3 | f | Romantic | IMSLP |
| 39 | L7 key g | 7 (G7 A13) | Rameau, Les sauvages | g | Baroque | **Mutopia ✓** |
| 40 | L7 key E♭ | 7 (G7 B13) | Rubinstein, Romance Op. 44 No. 1 | E♭ (m) | Romantic | – |
| 41 | L8 key F | 8 (G8 C8) | Debussy, Rêverie | F | 20th-c. (pub. 1905) | IMSLP |
| 42 | L8 20th-c. PD | 8 (G8 B1) | Debussy, La fille aux cheveux de lin | G♭ | 20th-c. (pub. 1910) | **Mutopia ✓** (whole book) |
| 43 | L8 | 8 (G8 A1) | Mozart, Sonata K. 331, iii Alla Turca | a | Classical | **Mutopia ✓** |
| 44 | L8 | 8 (G8 B13) | Schumann, Romanze in F♯ Op. 28 No. 2 | F♯ | Romantic | **Mutopia ✓** |
| 45 | L7 | 7 (G7 A5) | Bach, French Suite No. 3, Gigue BWV 814 | b | Baroque | **Mutopia ✓** |
| 46 | L0–2 20th-c. PD | 0 (Initial B14) | Satie, Menus propos enfantins No. 2 | C (m) | 20th-c. (1913; publication year to check) | IMSLP |

That is **46 candidates**, 6 of them on Mutopia (rows 14, 39, 42–45). Most of the Grade 0–2 candidates need IMSLP scans and our hand-read pipeline: Mutopia has no Gurlitt, Köhler, Türk, Hook, Heller or Reinagle.

**Gaps with no ABRSM public-domain candidate yet.** These need a Trinity, RCM or Henle pass:

- L0 key d minor;
- L2 key A major;
- L4 keys E♭, F♯, A♭, A, B, d, f, f♯, g, b;
- L5 keys D♭, D, E, F♯, A♭, c♯, e♭, g♯, b♭;
- L6 keys D♭, F♯, A♭, B, f♯, g♯, b♭ (ABRSM G6's PD rows are in C, c, D, E, G, A, B♭);
- L7 keys F♯, c♯, e♭, f♯, g♯, b♭;
- L8 keys B, e♭, g♯, b♭;
- jazz/ragtime below Level 4.

**Also listed by ABRSM but not usable as listed:**

- Bartók's *For Children* (G2–G3) is in US public domain by its 1909–11 publication, but ABRSM numbers it by the copyrighted 1945 revision, and the composer died after 1929. This needs the owner's call.
- Chopin's Waltz in A minor KK IVb/11 (G6) was first published in 1955, so it is **not** public domain.

### 4.2 Guitar

This pass did not research guitar syllabi, so there is no fill list yet. The guitar gaps (§3.4) are wider than the piano gaps: steps 2–4 are empty at several levels, Level 7 has 1 piece, and Levels 5–8 cover 1–5 keys. The next step is a guitar pass (ABRSM Classical Guitar, Trinity Guitar, RCM Guitar) against Mutopia's guitar catalogue (`content/library/guitarMutopia.ts` pipeline).

### 4.3 Sources

- ABRSM Piano Practical Grades 2025 & 2026 specification, as hosted by a dealer: `https://caswells-strings.co.uk/wp-content/uploads/2025/07/ABRSM-Piano-syllabus-2025-2026.pdf` (abrsm.org refuses automated fetches). Read 2026-12-13 through pdftotext; Initial to Grade 8, lists A–C.
- RCM 2022, Trinity from 2023, Henle: as recorded per row in `pieceLabels.ts` (research pass 2026-12-10).
- Mutopia: the composer listings at `https://www.mutopiaproject.org/cgibin/make-table.cgi?Composer=…`, read 2026-12-13.
- IMSLP: work-page titles confirmed through the IMSLP API, 2026-12-13.

## 5. Fill pass 2026-12-13: result

Owner decisions: all 46 approved; Bartók *For Children* from the original 1909–11 edition with its own numbering (the ABRSM item is a cross-reference only); the library level hint fixed (§1.5 item 7). Rules: published 1929 or earlier and the edition itself public domain; machine-readable source only (Mutopia LilyPond + MIDI through `scripts/mutopia`; IMSLP only with MusicXML); no hand-entered notes.

**Added: 0 of 46. Library before and after: 352 piano and 64 guitar items, unchanged.** The step and key tables of §3 therefore stand as they were; §6 is the same data cut the new way.

**Sources checked** (each downloaded one file at a time into `.claude/downloads/mutopia-2026-12-13/`, nothing run): the Mutopia piano catalogue by composer and by search for every composer of §4.1; the Mutopia folders of Benda, Rameau, Schumann Op. 28, Mozart K. 331 and Bach BWV 814; the IMSLP work pages (API) of about 20 rows for MusicXML.

**Skipped, with the reason:**

| # | Piece | Reason |
|---|---|---|
| 14 | Benda, Sonata in G, iii | Mutopia source line "Editio Supraphon Praha": a modern edition, not a PD edition |
| 39 | Rameau, Les sauvages | Header passes (Durand 1895, PD), but the MIDI cross-check fails: 1 MIDI note is not in the score. Rejected again; not patched by hand |
| 44 | Schumann, Romanze Op. 28 No. 2 | Mutopia source "Ed. Peters", no year: the edition rule needs one of 1930 or earlier |
| 43 | Mozart, K. 331 iii | Mutopia source "IMSLP", no edition named: same rule |
| 45 | Bach, French Suite 3 Gigue | Mutopia licence CC BY-SA 4.0: only PD or CC BY is allowed |
| 42 | Debussy, La fille aux cheveux de lin | Not on Mutopia (its Préludes book file holds Nos. 1–4 only), so the "whole book" note in §4.1 was wrong |
| 41, 46 | Debussy Rêverie; Satie Menus propos | No Mutopia file; no IMSLP MusicXML |
| 1–13, 15–38, 40 | All other rows | No Mutopia file for the composer's work (Hook, Alcock, Heller, Hummel, Kirchner, Steibelt, Cimarosa, Spindler, Lyadov, Rubinstein, Pachulski, Köhler, Türk, L. Mozart; Haydn only Hob. XVI:27, 28 and Op. 1/76; Liszt Consolations 1, 3, 4 only; Mendelssohn Op. 19 only Nos. 5, 6; Scarlatti only K. 11, 455, 491; Grieg Op. 12 only No. 3; Clementi Op. 36 only No. 1; Kuhlau Op. 20 only; no Beethoven Op. 119 or Anh. 5; no Mozart K. 3, 7, 15), and the IMSLP pages checked list scans or performance MIDI, no MusicXML |
| – | Bartók *For Children* (1909–11) | No Mutopia file; scans only. Cross-reference: ABRSM G2–G3 rows (1945 numbering) |

These rows stay open for an owner decision: either a scan route with hand reading (the old IMSLP-OMR pipeline, which this task forbade), or a machine-readable source we have not found. Nothing about them has been entered.

## 5b. OMR pilot 2026-12-13: result (stopped after the pilot)

Route tried: scan, then Audiveris 5.11 (the owner's install, batch mode), then MusicXML, then the checks of `scripts/omr/check.py` (bar sums first). Tools: `scripts/omr/fill_prep.py` (page cut), `scripts/omr/fill_diag.py` (bar-sum report).

**Scans.** IMSLP file downloads redirect to a human-verification page (`/friendlytest.html`); that is a bot check and was not bypassed. The scans therefore come from archive.org (all pre-1929, PD): G. Schirmer, Sonatina Album (1893, archive id `sonatinaalbumcol00kh`); G. Schirmer, Liszt, Consolations, ed. Joseffy (copyright 1898/1915, an IMSLP mirror `imslp-656102-...`); G. Schirmer, Mendelssohn, Songs without Words, ed. Sternberg (1915, `songswithoutwor00stergoog`). Most of the 46 rows have no archive.org scan that could be found (the archive's IMSLP mirror holds one arbitrary file per work, often a manuscript, an arrangement or a modern edition).

| Row | Piece | Result (bars whose voices do not fill the bar) |
|---|---|---|
| 30 | Kuhlau Op. 55 No. 3, i (Schirmer 1893) | 343 of 350 bars; split into 12 fragments |
| 31 | Clementi Op. 36 No. 3, i (Schirmer 1893), plain and after background cleaning | 232 of 263 bars (cleaned); 9 fragments |
| 35 | Liszt, Consolation No. 5 (Schirmer, Joseffy) | 44 of 58 bars; the scan has about 48 |
| 36 | Mendelssohn, Song without Words Op. 19 No. 1 (Schirmer 1915) | 49 of 50 bars; time signature read as 4/4, printed 6/8 |

**Pilot accuracy: 0 of 4 pieces tried passed (target 3 of 5).** A fifth piece could at most make 1 of 5, so the condition to continue was already out of reach and the rule says stop. No easy-end piece (Levels 1 to 3) had a findable scan, which is itself a result. No OMR error was fixed (no check pinpointed an error that the scan shows unambiguously: the failures are everywhere). No performance MIDI exists for any of the four.

**Added: 0 of 46.** Library, pieceFacts, techSpans and the §6 matrices are unchanged. Skipped: all 46, the four above with the reason in the table, the other 42 for no scan obtained.

## 5c. Source check and PDMX import 2026-12-13 (second round)

Task: for each of the 46 approved rows, look for another machine-readable source whose licence allows our use (CC0, PD or CC BY). Nothing from a blocked site (IMSLP downloads) was fetched.

**Sources checked, and the result**

| Source | Licence as stated | Result |
|---|---|---|
| OpenScore (GitHub org: `Lieder`, `StringQuartets`; musescore.com/openscore) | CC0 (Lieder repo) | Songs and string quartets only: no row. No OpenScore solo-piano corpus exists in the org. |
| KernScores / Humdrum (craigsapp: haydn-piano-sonatas, mozart-piano-sonatas, scarlatti-keyboard-sonatas, joplin; each `LICENSE.txt`) | CC BY-NC-SA 4.0 | **Rejected: NC and SA.** (Beethoven sonatas, Hummel, Chopin preludes: no row.) |
| DCML corpora (grieg_lyric_pieces, scarlatti_sonatas, mozart_piano_sonatas, debussy_preludes, debussy_other_piano_pieces, romantic_piano_corpus; README / LICENSE) | CC BY-NC-SA 4.0 | **Rejected: NC and SA.** |
| music21 corpus (directory list: bach, beethoven, chopin, haydn, joplin, mozart, schumann_clara, schumann_robert, schubert …) | per file | No row of the 46 is in it (no piano work of the list). |
| ELVIS / CCARH / MuseData; "Classical Archives"-style MIDI sites | not read this pass | Not used (CCARH and MIDI-site terms are non-commercial or unclear; not opened). |
| **PDMX** (Zenodo 15571083, v9, 2025-06-01: 254,077 public-domain / CC0 MusicXML scores from MuseScore.com; dataset CC BY 4.0; each record carries the uploader's licence and a `license_conflict` flag) | per file: `cc-zero` or `publicdomain`, shown in `PDMX.csv` and in the MuseScore metadata | **The one usable source.** Rows with `license_conflict = True` were skipped (the uploader's internal licence differs from the public one). |

PDMX was downloaded as three single files, one at a time, into `.claude/downloads/pdmx-2026-12-13/` (PDMX.csv 225 MB, metadata.tar.gz 159 MB, mxl.tar.gz 1.9 GB); only the chosen scores were read out of the archive (`scripts/pdmx/extract.py`); nothing was executed.

**Checks.** Licence stated per file and no conflict flag; opens (`scripts/omr/mxl.py` reader); bar-sum check for a MuseScore export (`scripts/pdmx/analyse.py`: every staff covered, no voice past its bar, a short bar allowed only at the start, the end, or beside its other half); identity (title, catalogue, key, time signature, bar count agree with the work); publication year 1929 or earlier supported by a source; the library import (`scripts/mutopia/verify.ts`: the MusicXML round trip through `parseMusicXml` and `importLibraryScore`); a second reading by another uploader where one exists (`scripts/pdmx/compare.py`).

**Weakness, stated plainly.** Every PDMX file is one user's transcription. The edition it copied is not named, so the notes were NOT compared with a pre-1930 print (`editionCheck: 'unverified-edition'`, the same fallback as the chorales). Where a second uploader's file exists it differed (Rêverie, K. 3), so a single file can hold wrong notes. The five imported pieces have no second reading; they are listed, qa stays "unchecked", and a check against a scan or a second file is the next step before they are trusted.

| # | Piece | Source and licence | Format | Opens and bar sums | Result |
|---|---|---|---|---|---|
| 1 | Purcell, Minuet Z. 649 | PDMX "Henry Purcell - Minuet", PD, 3 single-staff parts | MusicXML | not opened (not a piano score; Z. number not stated) | skipped |
| 2 | Hook, Gavotte in C Op. 81 No. 3 | PDMX "Gavotte" James Hook, PD, 16 bars in C | MusicXML | passes | skipped: Op. 81 No. 3 not stated in the file, identity not proven |
| 3, 4, 7, 8, 9, 12, 16, 17, 19, 23, 24, 25, 27, 28, 32, 33, 34, 35, 37, 38, 40, 44, 46 | L. Mozart Minuet; Türk; Mozart K. 7 and K. 15a; Spindler; Steibelt; Haydn XVI:1 and XVI:31; Alcock; Berg; Hummel; Köhler Sledging Party; Beethoven Op. 119; Kirchner; Burgmüller Op. 100 No. 20; Pachulski; Scarlatti K. 380; Liszt Consolation 5; C. P. E. Bach; Lyadov Op. 57; Rubinstein; Schumann Op. 28 No. 2; Satie Menus propos | PDMX searched by composer and title (CSV, all 254,077 rows) | – | – | no file of that piece (a title that is only an arrangement, a song or another work by the composer does not count) |
| 5 | Purcell, Air Z. T676 | PDMX "Air in A Minor", CC0, one staff, 32 bars | MusicXML | passes | skipped: key A minor, not D minor, one staff |
| 6 | Beethoven, Sonatina in G Anh. 5 No. 1, i | PDMX, CC0 (MuseScore, araulorn) | MusicXML | passes, 34 bars | **imported** `beethoven-sonatina-g-anh5-1-i` |
| 10 | Köhler Op. 300 No. 93 | PDMX "Sonatina Op. 300 No. 1" | MusicXML | – | skipped: another number |
| 11 | Mozart, Allegro in B♭ K. 3 | PDMX, CC0, two uploads (two uploaders) | MusicXML | both pass, 32 bars | skipped: the two uploads differ in 2 bars, and the first publication of the K. 1–15 pieces was not found |
| 13 | Tchaikovsky, Chanson italienne Op. 39 No. 15 | PDMX, whole Children's Album, CC0, 1,076 bars in one file | MusicXML | 2 bars fail the sum test | skipped: the 24 pieces cannot be told apart in the file (no titles), identity not proven |
| 14 | Benda Sonata in G, iii | PDMX "Veta ze sonaty G dur" | MusicXML | – | skipped: licence conflict flag |
| 15 | Cimarosa Sonata in G | PDMX "sonata no1" in E♭ | MusicXML | passes | skipped: another sonata |
| 18 | Beethoven, Sonatina in F Anh. 5 No. 2, i | PDMX, CC0 (MuseScore, patzly) | MusicXML | passes, 71 bars | **imported** `beethoven-sonatina-f-anh5-2-i` |
| 20, 22, 29, 30, 31 | Heller Op. 45 No. 2; Grieg Op. 12 No. 2; Haydn XVI:G1; Kuhlau Op. 55 No. 3 (only Op. 20 No. 1 exists); Clementi Op. 36 No. 3 | PDMX, CC0 | MusicXML | – | skipped: `license_conflict = True` (and Kuhlau: another work) |
| 21 | Mozart, Rondo in F K. 15hh | PDMX, CC0, one upload | MusicXML | passes, 62 bars | skipped: first publication year not found (the London Sketchbook's early editions are not dated by the sources read) |
| 26 | Schubert Waltz in B minor D. 145 No. 6 | PDMX holds only an Écossaise D. 145 | MusicXML | – | skipped: another piece |
| 36 | Mendelssohn, Song without Words Op. 19 No. 1 | PDMX, CC0 (MuseScore, hmscomp) | MusicXML | passes, 50 bars | **imported** `mendelssohn-19-1` |
| 39 | Rameau, Les sauvages | PDMX, CC0, one matching upload (another is L'Indifférente) | MusicXML | passes, 48 bars | skipped: the library round trip differs in 162 of 444 notes (the file's D.C. / Fine jumps against the app's order); not patched |
| 41 | Debussy, Rêverie | PDMX, CC0 and PD, 5 uploads | MusicXML | pass, 101 bars | skipped: two independent uploaders disagree in 16 of 101 bars |
| 42 | Debussy, La fille aux cheveux de lin | PDMX: ensemble arrangements only | – | – | skipped: no piano score |
| 43 | Mozart, Alla Turca K. 331 iii | PDMX, CC0 (MuseScore, Traume), two staves, 136 bars | MusicXML | passes | **imported** `mozart-331-iii-alla-turca` |
| 45 | Bach, French Suite 3, Gigue BWV 814 | PDMX, CC0 (MuseScore, verits99), 137 bars | MusicXML | passes | **imported** `bach-french-suite-3-gigue` |

**Added: 5 of 46** (rows 6, 18, 36, 43, 45). Library 352 → 357 piano pieces. Each record carries the checked ABRSM label (`pieceLabels.ts`, 2026-12-13), its key and tempo as the file gives them (the printed words Andante con moto and Allegretto where the file prints them; metronome numbers are the uploader's), its ornaments as the file carries them (listed in `sourceEdition`), the MuseScore source URL, the licence (CC0) and the Zenodo record. The model's own level from D: Anh. 5 No. 1 about 1.6 (label 2), Anh. 5 No. 2 3.8 (4), Op. 19 No. 1 6.8 (7), Gigue 4.8 (7: the model reads it low), K. 331 iii 7.3 (8). `pieceFacts.ts` and `techSpans.ts` were regenerated (5 new rows each, no other line changed).

Tools: `scripts/pdmx/` (extract.py, analyse.py, compare.py, build.py, rows.py, install.py, vsmidi.py), `scripts/mutopia/catalogue.py`, `tests/gapMatrix.test.ts` + `scripts/gapMatrix.py` (the matrices). Guard: `tests/classicalMutopia.test.ts` (PDMX block).

## 6. Piano after the pass: key by step matrices

*Regenerated after §5c (357 pieces and études; five PDMX pieces added). Generated by `GAP_MATRIX=… npx vitest run tests/gapMatrix.test.ts` and `python -I scripts/gapMatrix.py <json> --sec6`.*

Pieces only (type "piece", listed items), counted by the step of §2. Études are listed under each level, not in the matrix. Rows are the keys of K(L) (technique key set); capitals are major, lower case minor; "·" = none. Pieces whose key lies outside K(L) are counted in the last row but one of each table. The matrix counts pieces only, so a key can read 0 here where §3.2 (which counted études too) read covered.

#### Level 0 (16 pieces, 15 études; K(L) = 2 keys)

| Key | 1 | 2 | 3 | 4 | 5 | Total |
|---|---|---|---|---|---|---|
| C | 5 | 2 | 3 | 3 | 2 | 15 |
| d | · | · | · | · | · | 0 |
| outside K(L): a 1 | | | | | | |
| **All pieces** | 5 | 2 | 3 | 3 | 3 | 16 |

- Empty keys (1): d
- Single-step keys (0): none
- Steps under 2 pieces: none
- Études, listed separately (steps 1-5): 1·1·5·3·5, 15 in all

#### Level 1 (9 pieces, 30 études; K(L) = 5 keys)

| Key | 1 | 2 | 3 | 4 | 5 | Total |
|---|---|---|---|---|---|---|
| C | 2 | 1 | · | · | · | 3 |
| G | · | · | · | · | · | 0 |
| F | · | 2 | · | · | · | 2 |
| d | · | 1 | · | · | 1 | 2 |
| a | · | · | · | · | · | 0 |
| outside K(L): D 1, g 1 | | | | | | |
| **All pieces** | 2 | 4 | 0 | 2 | 1 | 9 |

- Empty keys (2): G a
- Single-step keys (1): F (step 2, 2)
- Steps under 2 pieces: 3, 5
- Études, listed separately (steps 1-5): 11·6·8·1·4, 30 in all

#### Level 2 (15 pieces, 35 études; K(L) = 9 keys)

| Key | 1 | 2 | 3 | 4 | 5 | Total |
|---|---|---|---|---|---|---|
| C | 2 | · | 1 | · | · | 3 |
| G | 2 | 1 | · | 1 | · | 4 |
| F | 1 | · | 1 | · | · | 2 |
| D | · | · | · | · | 2 | 2 |
| A | · | · | · | · | · | 0 |
| d | · | · | · | · | · | 0 |
| a | · | · | · | · | 1 | 1 |
| e | · | · | · | 1 | · | 1 |
| g | · | · | · | 1 | 1 | 2 |
| **All pieces** | 5 | 1 | 2 | 3 | 4 | 15 |

- Empty keys (2): A d
- Single-step keys (3): D (step 5, 2), a (step 5, 1), e (step 4, 1)
- Steps under 2 pieces: 2
- Études, listed separately (steps 1-5): 15·2·2·3·13, 35 in all

#### Level 3 (23 pieces, 27 études; K(L) = 13 keys)

| Key | 1 | 2 | 3 | 4 | 5 | Total |
|---|---|---|---|---|---|---|
| C | 1 | 1 | · | · | 2 | 4 |
| G | · | 1 | 1 | · | 1 | 3 |
| F | 2 | 1 | · | · | 1 | 4 |
| D | · | · | · | · | · | 0 |
| A | · | · | · | · | 2 | 2 |
| B♭ | · | · | 1 | · | · | 1 |
| E♭ | · | · | · | · | 1 | 1 |
| d | 1 | · | · | 1 | · | 2 |
| a | · | 1 | · | 1 | · | 2 |
| e | · | · | · | · | · | 0 |
| g | · | · | · | · | 1 | 1 |
| b | · | · | · | · | 1 | 1 |
| c | · | · | · | · | 2 | 2 |
| **All pieces** | 4 | 4 | 2 | 2 | 11 | 23 |

- Empty keys (2): D e
- Single-step keys (6): A (step 5, 2), B♭ (step 3, 1), E♭ (step 5, 1), g (step 5, 1), b (step 5, 1), c (step 5, 2)
- Steps under 2 pieces: none
- Études, listed separately (steps 1-5): 12·1·1·3·10, 27 in all

#### Level 4 (7 pieces, 9 études; K(L) = 18 keys)

| Key | 1 | 2 | 3 | 4 | 5 | Total |
|---|---|---|---|---|---|---|
| C | · | · | · | 1 | 1 | 2 |
| G | · | · | · | · | · | 0 |
| F | · | 1 | 1 | · | · | 2 |
| D | · | · | · | · | 1 | 1 |
| A | · | · | · | · | · | 0 |
| B♭ | · | · | · | · | · | 0 |
| E♭ | · | · | · | · | · | 0 |
| B | · | · | · | · | · | 0 |
| F♯ | · | · | · | · | · | 0 |
| A♭ | · | · | · | · | · | 0 |
| d | · | · | · | · | · | 0 |
| a | · | · | · | · | · | 0 |
| e | · | · | · | · | 2 | 2 |
| g | · | · | · | · | · | 0 |
| b | · | · | · | · | · | 0 |
| c | · | · | · | · | · | 0 |
| f♯ | · | · | · | · | · | 0 |
| f | · | · | · | · | · | 0 |
| **All pieces** | 0 | 1 | 1 | 1 | 4 | 7 |

- Empty keys (14): G A B♭ E♭ B F♯ A♭ d a g b c f♯ f
- Single-step keys (2): D (step 5, 1), e (step 5, 2)
- Steps under 2 pieces: 1, 2, 3, 4
- Études, listed separately (steps 1-5): 4·1·2·1·1, 9 in all

#### Level 5 (26 pieces, 1 études; K(L) = 24 keys)

| Key | 1 | 2 | 3 | 4 | 5 | Total |
|---|---|---|---|---|---|---|
| C | 3 | 3 | · | · | 2 | 8 |
| D♭ | · | · | · | · | · | 0 |
| D | · | · | · | · | · | 0 |
| E♭ | · | · | 1 | · | 1 | 2 |
| E | · | · | · | · | · | 0 |
| F | 1 | · | · | · | · | 1 |
| F♯ | · | · | · | · | · | 0 |
| G | 2 | · | · | 1 | 1 | 4 |
| A♭ | · | · | · | · | · | 0 |
| A | · | 1 | · | · | 1 | 2 |
| B♭ | · | · | · | · | · | 0 |
| B | · | · | · | · | · | 0 |
| c | · | · | · | · | · | 0 |
| c♯ | · | · | · | · | · | 0 |
| d | · | · | 1 | 2 | · | 3 |
| e♭ | · | · | · | · | · | 0 |
| e | 1 | · | · | 1 | · | 2 |
| f | · | · | 1 | · | · | 1 |
| f♯ | · | · | · | · | 1 | 1 |
| g | · | · | · | · | · | 0 |
| g♯ | · | · | · | · | · | 0 |
| a | 1 | · | · | 1 | · | 2 |
| b♭ | · | · | · | · | · | 0 |
| b | · | · | · | · | · | 0 |
| **All pieces** | 8 | 4 | 3 | 5 | 6 | 26 |

- Empty keys (14): D♭ D E F♯ A♭ B♭ B c c♯ e♭ g g♯ b♭ b
- Single-step keys (3): F (step 1, 1), f (step 3, 1), f♯ (step 5, 1)
- Steps under 2 pieces: none
- Études, listed separately (steps 1-5): 0·0·0·0·1, 1 in all

#### Level 6 (48 pieces, 4 études; K(L) = 24 keys)

| Key | 1 | 2 | 3 | 4 | 5 | Total |
|---|---|---|---|---|---|---|
| C | 2 | 1 | 2 | 1 | · | 6 |
| D♭ | · | · | · | · | · | 0 |
| D | 2 | 1 | · | 1 | · | 4 |
| E♭ | · | · | 2 | · | · | 2 |
| E | · | · | · | 3 | · | 3 |
| F | 1 | · | 1 | 1 | · | 3 |
| F♯ | · | · | · | · | · | 0 |
| G | 5 | · | · | · | 1 | 6 |
| A♭ | · | · | · | · | · | 0 |
| A | 2 | · | 1 | · | 1 | 4 |
| B♭ | 2 | · | · | · | 1 | 3 |
| B | · | · | · | · | · | 0 |
| c | 1 | 1 | 1 | · | · | 3 |
| c♯ | · | · | · | · | · | 0 |
| d | · | · | · | 1 | · | 1 |
| e♭ | · | · | · | · | 1 | 1 |
| e | 1 | · | 1 | · | · | 2 |
| f | · | · | · | · | 2 | 2 |
| f♯ | · | · | · | · | · | 0 |
| g | 1 | · | 1 | · | 1 | 3 |
| g♯ | · | · | · | · | · | 0 |
| a | 2 | 1 | · | · | · | 3 |
| b♭ | · | · | · | · | · | 0 |
| b | · | · | 1 | · | 1 | 2 |
| **All pieces** | 19 | 4 | 10 | 7 | 8 | 48 |

- Empty keys (8): D♭ F♯ A♭ B c♯ f♯ g♯ b♭
- Single-step keys (5): E♭ (step 3, 2), E (step 4, 3), d (step 4, 1), e♭ (step 5, 1), f (step 5, 2)
- Steps under 2 pieces: none
- Études, listed separately (steps 1-5): 3·0·0·0·1, 4 in all

#### Level 7 (34 pieces, 0 études; K(L) = 24 keys)

| Key | 1 | 2 | 3 | 4 | 5 | Total |
|---|---|---|---|---|---|---|
| C | · | · | · | · | 1 | 1 |
| D♭ | · | · | · | · | 2 | 2 |
| D | · | · | 1 | · | · | 1 |
| E♭ | · | · | · | · | · | 0 |
| E | · | · | · | · | 1 | 1 |
| F | 1 | 1 | · | · | · | 2 |
| F♯ | · | · | · | · | · | 0 |
| G | 3 | · | 1 | 2 | 1 | 7 |
| A♭ | · | · | · | · | 1 | 1 |
| A | 1 | · | · | · | · | 1 |
| B♭ | · | 1 | 2 | 1 | 2 | 6 |
| B | · | · | · | 1 | · | 1 |
| c | · | 1 | · | · | · | 1 |
| c♯ | · | · | · | · | · | 0 |
| d | 1 | 1 | · | · | · | 2 |
| e♭ | · | · | · | · | · | 0 |
| e | 1 | · | · | 1 | · | 2 |
| f | · | · | · | · | · | 0 |
| f♯ | · | · | · | · | · | 0 |
| g | · | · | · | · | · | 0 |
| g♯ | · | · | · | · | · | 0 |
| a | 1 | 2 | · | 1 | · | 4 |
| b♭ | · | · | · | · | · | 0 |
| b | · | 1 | · | 1 | · | 2 |
| **All pieces** | 8 | 7 | 4 | 7 | 8 | 34 |

- Empty keys (9): E♭ F♯ c♯ e♭ f f♯ g g♯ b♭
- Single-step keys (8): C (step 5, 1), D♭ (step 5, 2), D (step 3, 1), E (step 5, 1), A♭ (step 5, 1), A (step 1, 1), B (step 4, 1), c (step 2, 1)
- Steps under 2 pieces: none
- Études, listed separately (steps 1-5): 0·0·0·0·0, 0 in all

#### Level 8 (52 pieces, 6 études; K(L) = 24 keys)

| Key | 1 | 2 | 3 | 4 | 5 | Total |
|---|---|---|---|---|---|---|
| C | 3 | · | · | · | · | 3 |
| D♭ | · | 1 | 1 | · | 2 | 4 |
| D | · | 1 | · | · | · | 1 |
| E♭ | 2 | 1 | · | · | · | 3 |
| E | · | 1 | 1 | · | · | 2 |
| F | · | · | · | · | · | 0 |
| F♯ | · | · | · | · | 1 | 1 |
| G | 3 | 2 | · | · | · | 5 |
| A♭ | · | · | · | 2 | 1 | 3 |
| A | 4 | 2 | 1 | · | 1 | 8 |
| B♭ | 1 | · | 1 | · | · | 2 |
| B | · | · | · | · | · | 0 |
| c | 4 | 1 | 1 | 1 | · | 7 |
| c♯ | · | · | · | · | 1 | 1 |
| d | · | 1 | · | · | · | 1 |
| e♭ | · | · | · | · | · | 0 |
| e | 2 | · | · | · | · | 2 |
| f | · | · | · | · | · | 0 |
| f♯ | · | · | · | 1 | · | 1 |
| g | 2 | · | · | · | · | 2 |
| g♯ | · | · | · | · | · | 0 |
| a | 4 | · | 1 | · | · | 5 |
| b♭ | · | · | · | · | · | 0 |
| b | · | · | · | 1 | · | 1 |
| **All pieces** | 25 | 10 | 6 | 5 | 6 | 52 |

- Empty keys (6): F B e♭ f g♯ b♭
- Single-step keys (9): C (step 1, 3), D (step 2, 1), F♯ (step 5, 1), c♯ (step 5, 1), d (step 2, 1), e (step 1, 2), f♯ (step 4, 1), g (step 1, 2), b (step 4, 1)
- Steps under 2 pieces: none
- Études, listed separately (steps 1-5): 1·0·1·3·1, 6 in all


## 7. Next fill round (proposal, a list only; nothing added)

**Target:** every key of K(L) has at least 1 piece, and every step of the level has at least 2 pieces (pieces only). From §6 that is 59 empty keys in all (Level 0: 1, 1: 2, 2: 2, 3: 2, 4: 14, 5: 14, 6: 8, 7: 10, 8: 6 ; plus the thin steps of Levels 1, 2 and 4). A step can be filled only after a piece is scored, so each list names the key and the likely step by simplicity, to be confirmed.

**Evidence:** the 139 rows of the ABRSM 2025 & 2026 extraction (`scratchpad/pdf/raw.txt`), those not already in §4.1 and not already in the library (Inventions 6, 8 and 14, Schubert D. 780/3 and D. 935/2, Beethoven Op. 13 ii, Schumann Op. 15 Nos. 1–7 are in). PD test: published 1929 or earlier, edition PD. Keys marked (m) are from memory and need checking on the score. Where ABRSM has no PD row for a key, the line says so; those keys need a Trinity, RCM or Henle pass, and none is named here because none has been checked.

**Level 0** (key d; steps fine)
- No ABRSM Initial PD row in d. Needs a Trinity or RCM pass.

**Level 1** (keys G, a; steps 3 and 5 thin)
- G: Handel, Gavotte in C (G1 A8; the row is in C, not G, so it does not fill G); Mozart, Allegro from 12 Duos K. 487 (G1 A12; key (m) F, arranged for piano: check the arrangement is PD).
- Steps 3 and 5: Handel, Minuet from the Fireworks Music (G1 A1; D (m)); Spindler, Song without Words (G1 B15; key (m)); Grechaninov, Fairy Tale Op. 98 No. 1 (G1 B8; published 1920s, year to check); Dunhill, A Song of Erin (G1 B1; publication year to check).
- Key a: no further ABRSM G1 PD row.

**Level 2** (keys A, d; step 2 thin; a and e single-step)
- a: Goedicke, Étude in A minor Op. 36 No. 13 (G2 A6; Goedicke d. 1957, Op. 36 about 1900: year to check).
- A, d: no further ABRSM G2 PD row. Candidates for the step: Daquin, Gavotte en rondeau from Suite de la réjouissance (G2 A3; key (m)); Anon., Corranto (Fitzwilliam Virginal Book, G2 A4); Grechaninov, Farewell Op. 98 No. 4 (G2 B8).

**Level 3** (keys D, e; A, B♭, E♭, g, b, c at one step)
- Haslinger, 2nd movement of Sonatina in C (G3 A6; C); Reinecke, Vivace from Sonatina in A minor (G3 A13; a); Weber, Scherzo (G3 A16; key (m)); L. Mozart, Angloise (G3 A9; key (m)); Gurlitt, Song Op. 172 No. 1 (G3 B9; key (m)); H. Hofmann, Melodie Op. 77 No. 5 (G3 B11) and Waldvöglein Op. 77 No. 15 (G3 C10); Mendelssohn, Romance (G3 B12; key (m)).
- Keys D and e: no ABRSM G3 PD row known to be in them; Bartók, For Children (1909–11, G3, original numbering) is open for the key check.

**Level 4** (14 empty keys: G A B♭ E♭ B F♯ A♭ d a g b c f♯ f; steps 1–4 each under 2)
- Haydn, Allegro scherzando in F (G4 A12; F: no new key, fills a step); Gurlitt, Allegretto scherzando from Sonatina (G4 A11; key (m)); Buxtehude, Saraband in E minor BuxWV 236 (G4 A8; e); Granados, Dedicatoria Op. 1 (G4 B9; key (m), 1890s); Maikapar, At the Smithy Op. 8 No. 5 (G4 C7; key (m)); Liszt, La cloche sonne S. 238 (G4 B13; key (m)); Grieg, In the Hall of the Mountain King (G4 C5; b or the simplified a (m)).
- ABRSM G4 has no further PD row in G (beyond Benda and Cimarosa, §4.1), A, B♭, E♭, B, F♯, A♭, d, g, c, f♯ or f. This is the thinnest level: it needs a Trinity, RCM or Henle pass for about 12 keys, and a decision on whether Level 4 should hold études in those keys.

**Level 5** (14 empty keys: D♭ D E F♯ A♭ B♭ B c c♯ e♭ g g♯ b♭ b)
- Heller, Study in E minor Op. 46 No. 7 (G5 A10; e, not a gap, fills steps); Krebs, Toccata in E♭ (G5 A12; E♭ is not in the gap list; fills steps); Chaminade, Gavotte Op. 123 No. 5 (G5 A6; key (m)); Gade, Ringeltanz (G5 A8; key (m)); Fiocco, Andante (G5 A7; key (m)); Massenet, Mélodie Op. 10 No. 5 (G5 B11; key (m)); Glière, Evening Op. 43 No. 5 (G5 B6; key (m)); Granados, La huérfana (G5 B7; key (m)); Mozart, Theme and Vars. 1 and 5 (G5 A15; C (m)).
- No ABRSM G5 PD row known for D♭, D, E, F♯, A♭, B♭, B, c, c♯, e♭, g, g♯, b♭ (the G5 rows of §4.1 give g, b, B♭, c). Needs a Trinity, RCM or Henle pass.

**Level 6** (8 empty keys: D♭ F♯ A♭ B c♯ f♯ g♯ b♭)
- Glière, Prelude in D♭ Op. 43 No. 1 (G6 B9; D♭); Glière, Esquisse in D Op. 47 No. 9 (G6 B2; D, not a gap); Albéniz, Tango Op. 165 No. 2 (G6 B4; key (m)); Schumann, Einsame Blumen Op. 82 No. 3 (G6 B15; key (m)); Hummel, Rondo in C Op. 52 No. 6 (G6 A10; C); Handel, Fantasia in A (G6 A8; A); Cimarosa, Allegro from Sonata No. 6 in G (G6 A7); Marcello, Presto from Sonata in G (G6 A13); Scarlatti, Sonata in A K. 208 (G6 A14); Telemann, Allegro from Fantasia No. 1 in D (G6 A16); Knowles Paine, Village Dance Op. 26 No. 5 (G6 A11; key (m)).
- D♭ is covered by Glière. F♯, A♭, B, c♯, f♯, g♯, b♭: no ABRSM G6 PD row known.

**Level 7** (10 empty keys: E♭ E F♯ c♯ e♭ f f♯ g g♯ b♭)
- Mendelssohn, Musical Sketch in B♭ (G7 B3; B♭, not a gap); Hensel, Mélodie Op. 4 No. 2 (G7 B7; key (m)); Ilyinsky, Berceuse Op. 13 (G7 B8; key (m)); Schumann, Kind im Einschlummern Op. 15 No. 12 (G7 B15; key (m)); Grieg, Butterfly Op. 43 No. 1 (G7 C7; A♭); Grieg, Rigaudon Op. 40 (G7 A7; key (m)); Bartók, Bagpipers (G7 C4; 1919, original edition: key (m)); Beethoven, Scherzo Op. 2 No. 2 (G7 A1; A); Beethoven, Menuetto and Trio Op. 10 No. 3 (G7 A6; D); Daquin, Le coucou (G7 A3; key (m)); Paradies, Allegro Sonata No. 6 (G7 A12; A); Kuhlau, Sonatina in A (G7 A10; A).
- The key gaps E♭ E F♯ f f♯ g are covered by the §4.1 rows (the sources are missing, not the pieces); c♯, e♭, g♯, b♭ have no ABRSM G7 PD row.

**Level 8** (6 empty keys: F B e♭ f g♯ b♭)
- Janáček, In the Mists No. 1 (G8 B10; b♭ (m); published 1913, composer d. 1928); Moszkowski, Scherzino Op. 77 No. 2 (G8 A12; key (m)); Beach, A Hermit Thrush at Morn Op. 92 No. 2 (G8 B5; 1922: key (m)); Chaminade, Pierrette Op. 41 (G8 C6; key (m)); Arensky, Nocturne Op. 36 No. 3 (G8 B4; D♭); Rachmaninoff, Moment musical Op. 16 No. 5 (G8 B11; D♭); Chopin, Mazurka in A minor Op. 17 No. 4 (G8 B7; a); Tchaikovsky, The Seasons: January (G8 B15; key (m)); Beethoven, Sonata Op. 14 No. 1 i (G8 A6; E); Bach, Prelude and Fugue in G BWV 884 (G8 A4; G); Haydn, Sonatas in D and E♭ (G8 A8, A9); Scarlatti, K. 513 in C and K. 443 in D (G8 A3, A15); Handel, Prelude and Allegro (G8 A7); Rameau, Les cyclopes (G8 B14; key (m) a/A).
- F and B come from §4.1 (Debussy Rêverie, F). e♭, f, g♯: no ABRSM G8 PD row known.

**Open from this pass:** every row above still needs a machine-readable PD source before it can be added; the Mutopia catalogue and IMSLP (§5) gave none for most of them.

## 8. Key by step coverage: what exists, what is planned (proposals only; nothing here is in the library)

**Goal.** Every level and every key of K(L) has pieces at 3 different steps. Existing pieces are as in §6 (357 pieces after §5c). A proposal is a piece that could be added later; the only pieces added are the 5 PDMX rows of §5c. Update 2026-12-13 (third round): Levels 0 to 3 were searched again with the RCM, ABRSM and Trinity lists read column by column (section "Third round" below). Owner decision of the same day: a piece whose level is not checked is kept as "ungraded" (a valid piece in its key, level to be checked later from an external source); it never counts as covering a step. Every proposal is therefore either graded (checked ABRSM, Trinity, RCM or Henle label) or ungraded (model estimate, with a level range and the reason for it).

**First version withdrawn.** An earlier draft of this section used the model's own level and took many arrangements and wrong works from the pool. The coordinator's review found it wrong (the model reads Bach counterpoint two to four levels low, §1.4). It was discarded; this version replaces it.

**Rules for a proposal (all must hold).**
1. **Level from a checked label.** Henle's per-piece levels, read from henle.de on 2026-12-13 and mapped with the library's own `HENLE_TO_LEVEL` (1 to 2, 2 to 3, 3 to 5, 4 to 6, 5 to 7, 6 or more to 8): Well-Tempered Clavier I (HN 14) and II (HN 16), Inventions and Sinfonias (HN 1589), Chopin Preludes Op. 28 (HN 883), Chopin Mazurkas (HN 264), Études Op. 10 and 25 (HN 124) and the waltzes, nocturnes and polonaises of the Selected Piano Works (HN 348), Grieg Complete Lyric Pieces (HN 1636), Mendelssohn Songs without Words Op. 19 to 67 (HN 1669), Schumann Album for the Young Op. 68 (HN 45). Third round adds board labels: RCM Piano Syllabus 2022 (RCM_TO_LEVEL: L1 and L2 to 1, L3 to 2, L4 to 3; Prep A and B are not in the table and are read as Level 0, not used for a proposal yet), ABRSM 2025 and 2026 (grade N to N) and Trinity (grade N to N). Only works with such a label are proposed; no row uses the bare model level. The step is then computed by the model inside that level's fixed band (`tests/gapMatrix.test.ts`, GAP_PROPOSALS: D(1) at the target tempo of `libraryTarget`, position in the existing band).
2. **Work rights.** The work is US-PD by composer and first publication: Bach (d. 1750; WTC, Inventions and Sinfonias first printed 1801), Chopin (d. 1849; all opus numbers used here published by 1846 or posthumously before 1855), Schumann (d. 1856; Op. 68 published 1849), Mendelssohn (d. 1847; Op. 19 to 67 published 1832 to 1845), Grieg (d. 1907; Lyric Pieces Op. 12 to 71 published 1867 to 1901). The CC0 or PD flag of the PDMX file covers the transcription only.
3. **Identity and dedupe.** The title must name the work (BWV and prelude or fugue, Invention or Sinfonia number, Op. 28 or Op. 68 number); a pair file whose part cannot be told is dropped; arrangements, covers and annotated files are dropped. The file's key must equal the work's catalogue key (where the label table has it: WTC, Inventions, Sinfonias, Op. 28; Op. 68 not checked). A work is proposed once (best rated upload), and not if the library already holds it (the 75 already-held works were found by id: this removed Invention 1 and the double BWV 858).
4. **File checks.** The bar-sum check of §5c passed (every staff covered, no voice past its bar, a short bar only at the start, the end or beside its other half). Not done: a time-signature check against an edition (no edition in hand), and a check that the file cites a public-domain source edition (the PDMX record of these uploads names none; the notes are one uploader's reading, as in §5c). The last column counts the uploads of the work in the pool; with 1 there is no second reading.

**Second pass (after the review): what was tried for the rest.**
- **More Henle labels** were read for the sonata and suite collections (Beethoven HN 33, Mozart HN 1, Haydn HN 1336, French Suites HN 593), but Henle labels whole sonatas and whole suites, and the pool files are single movements. A whole-work label is not a label for one movement, so they are not used. Not fetched: Scarlatti, English Suites, Partitas, Heller, Burgmüller, Czerny, Kirchner, Tchaikovsky, Clementi, Kuhlau, Hummel, Field, Liszt, Brahms, Fauré, Satie, Debussy, Scriabin (no per-piece Henle table found for them in the time).
- **ABRSM 2025 and 2026 rows** (385 piece rows, grades 1 to 8, from the syllabus PDF) were matched to the pool by composer and opus, K., BWV or D. number (`scripts/pdmx/abrsm_rows.py`, `labelled.py`): one match (Schubert Op. 142 No. 2), the rest are not in the pool or already in the library. K. 1 to 20 are excluded (first publication not established, §5c rows 11 and 21).
- **RCM 2022 syllabus** was downloaded (3.9 MB PDF, one file). The first reading with pdftotext mixed the two columns and gave false hits; the third round reads the page lines with PyMuPDF boxes split at the column gutter (`scripts/pdmx/rcm_cols.py`: 1656 rows for Prep A, Prep B and Levels 1 to 4, composer, collection and piece in the right order). RCM labels are used from the third round on.
- **Mutopia**: the 80 PD rows not in the library were read (`catalogue.tsv`). Most are songs, whole-sonata movements without a per-movement label, or have no edition year (the library rule needs a named edition of 1930 or earlier). Six had a checked Henle label and a dated edition; they were downloaded one file at a time and put through the library converter (`MUTOPIA_PLAN=1 scripts/mutopia/build.py`, header check, MIDI cross-check, round trip): 4 passed (Mendelssohn Op. 53 No. 5, Op. 85 No. 1, Op. 102 No. 3, Grieg Op. 65 No. 6; 3 of them fill a slot); Op. 19 No. 5 and Chopin Mazurka Op. 6 No. 1 are not readable by the converter (a bracket error, a cadenza without a time grid). Others without a label were not downloaded (Brahms Op. 39 No. 10, Chopin Nouvelle Étude No. 1, Gottschalk: no label).
- **"model, unchecked" rows** (the 19 of the earlier round) are kept as ungraded entries (see "Ungraded works" below), not counted as covering a step.

**Not used, and why.** KernScores, DCML: CC BY-NC-SA (§5c). OpenScore: no solo piano. IMSLP: automated downloads blocked by the human-verification page, not bypassed. Mutopia: read again in the third round with full pagination (29 composers, 445 rows): the licence field must be public domain or CC BY, so Schumann Op. 68, Diabelli Op. 149 and Op. 163 and Dussek (CC BY-SA) are out. Études are proposed only where no labelled piece was found for the slot (owner rule), marked as études.


**Counts (after the third round).** 378 proposals: 58 graded (45 kept from the earlier round, 13 new PDMX files for Levels 1 to 3) and 320 ungraded (282 PDMX + 38 Mutopia; original keyboard works, model estimate, range and reason). Of 657 model-level files that passed the key, bar-sum and round-trip checks, 375 were dropped: 83 title marks hymn/song/vocal/orchestral/arranged, 49 composer field names an arranger or harmoniser, 74 no composer named in the record or composer field does not name him, 115 title marks an arrangement/excerpt/analysis or is too generic to identify the work, 36 Bach not a keyboard work or no keyboard form, 24 first publication not shown as 1929 or earlier (Satie, Debussy, Grieg, Scriabin and others), 16 duplicates of graded proposals or library works. Mutopia: 53 rows (PD or CC BY, named edition 1930 or earlier, not in the library) were built with the library converter (`MUTOPIA_PLAN=manifest_ungraded`, `scripts/mutopia/manifest_ungraded.py`): 38 passed header, MIDI cross-check and round trip and are listed as ungraded; 15 skipped (cadenza without time grid: Beethoven Op. 10/1 iii, Op. 31/2, Op. 78 ii, Mozart K. 309; MIDI mismatch: Beethoven Op. 10/1 i, Rameau Les Sauvages; header title mismatch: Rameau Les Tendres Plaintes, Tambourin; converter limits: Beethoven Op. 90 ii, Schubert D. 899 No. 4 and D. 935 Nos. 3, 4). Wholly excluded: CC BY-SA files, editions dated after 1930 or undated (128 rows), songs and chamber works (55), works already in the library.

**Ungraded works.** A work is ungraded when no checked label exists (ABRSM, Trinity, RCM, Henle). The step and level are the model's estimate (`tests/gapMatrix.test.ts`, D at the target tempo inside the estimated level's band); the model reads Bach-style counterpoint 2 to 4 levels low and Classical movements up to 3 levels low (section 1.4), Romantic and later genres about one level, so each entry carries a level range (`range`) and the reason (`rangeWhy`), widened from the estimate by that error or narrowed by a collection hint (the collection's stated purpose, siblings labelled in the library or by RCM). In the plan JSON each step has a separate `ungraded` number beside `now`, `plan` and `etude`; ungraded works are never in `plan`. They are listed in their own table per level and key below.
Filters applied to the ungraded set (original keyboard works only; every drop is counted in the Third round notes): the composer field of the MuseScore record must name the composer (a record with no composer must name him in the title); no arranger, harmoniser or attribution in that field; no hymn, song, vocal, orchestral, chamber, organ, transcription or simplified version by title; Bach only if a keyboard work (BWV 772 to 994, the Anh. minuets 113 to 132, or a keyboard form in the title with no number); titles too generic to identify a work are dropped; composers who died after 1925 are out, and for those who died between 1900 and 1925 (Grieg, Debussy, Satie, Scriabin, Joplin and similar) only works shown to be published by 1929 (opus numbers to 71 for Grieg and to 74 for Scriabin, a list of known early sets for Debussy and Satie). Each file passed the bar-sum check and the round trip through the library reader; the number of library import errors is in `importErrors` in the plan JSON. Some works here do have a Henle label that the earlier round did not use for a slot (WTC, Sinfonias, Op. 28 and others); they could be moved to graded later.

**Third round: Levels 0 to 3 (2026-12-13, nothing added to the library).** Slots under 3 steps at Levels 0 to 3: 24 before (L0 1, L1 5, L2 8, L3 10), 21 after (L0 1, L1 5, L2 7, L3 8) with the earlier plan row for L2 C counted in the second number.
- *New proposals (13):* Anh. 132 Minuet in D minor, Anh. 122 March in D, Scarlatti K. 32, Schumann Op. 68 Nos. 3, 5, 10, 14, Diabelli Op. 168 No. 1 i, Reinecke Op. 136 No. 4 i (Level 3); Mozart Minuet in D K. 7 (Level 2); Spindler Song without Words, Beethoven Op. 107 No. 3 theme, Leopold Mozart Minuet in F (Level 1). Each: RCM, ABRSM or Henle label, key check, bar-sum check, round trip through the library reader (passed), step from the model inside the labelled level's band. Each file is one uploader's transcription (CC0), no named edition; for Spindler, Leopold Mozart and Reinecke the file carries no catalogue number (identity by title, composer and key). Op. 68 No. 10 has a second upload (21 of 21 bars identical). Op. 68 Nos. 10 and 14: RCM Level 4 gives 3 and Henle level 3 would give 5; the board label (3) is kept and the conflict is recorded.
- *Candidates looked at and dropped:* Attwood Sonatina in G (two uploads differ in 8 of 28 bars), Lemoine Op. 37 No. 17, Handel Gavotte in G and Beethoven Ecossaise in G (round trip differs: D.C. al Fine jump, one staff per part), Hook Minuet and Gavotte, Krieger A minor minuet, Haydn German Dances Hob. IX:12, Telemann Menuet, Nichelmann Menuett, Mozart K. 1e (identity not proven, or minuet and trio in one file), Purcell Air in A and D minor (not shown to be ZT 676), Handel Aylesford pieces on Mutopia (HWV number not provable), Burgmüller Op. 100 (Arabesque and Ballade already in the library as études).
- *Remaining slots, reason:* L0 d: no public-domain piece in D minor in the RCM Prep lists or the ABRSM and Trinity Initial lists. L1 C, G, F, d, a and L2 F, D, A, d, a, e, g: labelled pieces exist (list below) but no CC0, PD or CC BY file was found in PDMX (222,856 rows searched) or on Mutopia. L3 D, A, B♭, E♭, e, g, b, c: keys where real repertoire at this level is rare (owner decision option A: covered by études and drills; nothing to add).
- *Labelled pieces that exist but have no legal file (the owner may download by hand; US-PD composers):* Level 0 (RCM Prep): Türk Handstücke vol. 1 (The Lively Boy, A Carefree Fellow, Children's Ballad), Reinagle Op. 1 Nos. 4, 5, 9, Hook Minuetto in C, Clementi Arietta in C. Level 1: Türk Arioso in F and Minuet in G, Hässler Op. 38 Nos. 4, 5, 8, 23, Haydn German Dances Hob. IX:22 Nos. 2, 3, 5, Graupner Bourrée in D minor, Telemann Andante in G minor TWV 33:17, Müller Andante in A minor, Ryba Inventions 1 and 2, Purcell Minuet in A minor Z. 649, Handel Gavotte in C and Menuet HWV 450, Gurlitt Op. 117 Morning Greeting. Level 2: Handel Passepied HWV 559, Minuet in F HWV 516a, Gavotte HWV 491, Kirnberger Bourrée in D, Krieger Bourrée in A minor, Purcell Hornpipe ZT 683, Telemann Gigue à l'angloise TWV 32:1 and Minuet and Rigaudon (Tanzfolge I), Hässler Menuet and Andantino Op. 38 No. 31, Biehl Sonatinas Op. 57 Nos. 1, 4, Reinecke Sonatina Op. 136 No. 1, Mozart Menuetto K. 6, Weber Allemande Op. 4 No. 2, Gurlitt Melodic Study Op. 198 No. 4, Graupner Bourrée in E minor GWV 827. Level 3: Handel Air in D minor HWV 461, Air in B flat HWV 471, Bourrée HWV 363b, Scarlatti K. 40, Graupner Menuett in A and Gavotte in F, J. C. F. Bach Angloise in A, Babell Rigadoon in A minor, Hässler Op. 38 No. 24, Stölzel Italian Air in G minor, Clementi Op. 36/2 ii and iii, Diabelli Op. 151 No. 1, Hook Sonatina Op. 12/5, L. Mozart Minuets, Beethoven German Dance WoO 13/9, Schubert German Dance D. 972/3, Löschhorn Op. 65 No. 42, Heller Avalanche Op. 45/2, Dandrieu The Fifers, Marais Romance, Schumann Op. 68 Nos. 4, 6, 7, 9, 11 (the Mutopia files are CC BY-SA and not allowed; PDMX files for Nos. 4, 6, 7, 11 were not yet checked).
- *Tools and sources used:* `scripts/pdmx/rcm_cols.py` (RCM by column), `scripts/pdmx/index.py` (PDMX index), `scripts/pdmx/check_round.py` (build and check one row outside the library), Trinity piano list (Initial to Grade 3), ABRSM 2025 and 2026 Initial to Grade 3, Henle HN 45, Mutopia with full pagination.

#### Level 0: existing and planned, by key and step

| Key | 1 | 2 | 3 | 4 | 5 | Steps covered |
|---|---|---|---|---|---|---|
| C | 5 | 2 (+1 ungraded) | 3 | 3 | 2 | 5 |
| d | · | · | · | · | · | 0 | **under 3**

Proposed for Level 0 (0):

None.

Ungraded works at Level 0 (model estimate, 1; not counted as covering a step):

| Key | Work | Kind | Source (licence) | Model estimate (step, D) | Level range | Why this range | Bars |
|---|---|---|---|---|---|---|---|
| C | Telemann, Georg Philipp Telemann: Menuet | piece | [PDMX](https://musescore.com/score/157683) (PD) | step 2, D 743 | 0-4 | counterpoint: the model reads Bach-style writing 2 to 4 levels low (section 1.4) | 30 |

#### Level 1: existing and planned, by key and step

| Key | 1 | 2 | 3 | 4 | 5 | Steps covered |
|---|---|---|---|---|---|---|
| C | 2 (+6 ungraded) | 1 | · | · | · | 2 | **under 3**
| G | · +1 planned (+1 ungraded) | · | · | · | · | 1 | **under 3**
| F | · +1 planned | 2 | · | · | · | 2 | **under 3**
| d | · | 1 | · | · | 1 | 2 | **under 3**
| a | · | · | · | · +1 planned | · | 1 | **under 3**

Proposed for Level 1 (3):

| Key | Step | Piece | Kind | Source (licence) | Level evidence (checked label) | D(1) | Bars | Uploads of the work |
|---|---|---|---|---|---|---|---|---|
| F | 1 | Leopold Mozart, Minuet in F | piece | [PDMX](https://musescore.com/score/1565066) (CC0) | [ABRSM Piano 2025 & 2026 Grade 1: A11 (L. Mozart, Minuet in F, No. 6 from Nannerl-Notenbuch); RCM 2022 Prep B lists a Minuet in F too (-> 0, ABRSM kept)](https://caswells-strings.co.uk/wp-content/uploads/2025/07/ABRSM-Piano-syllabus-2025-2026.pdf) | 825 | 48 | 1 |
| G | 1 | Ludwig van Beethoven, Russian (Ukrainian) Folk Song, Op. 107 No. 3, theme | piece | [PDMX](https://musescore.com/score/5914916) (CC0) | [RCM Piano Syllabus 2022 Level 1 (Ukrainian Folk Song, op. 107, no. 3 [theme]) -> app level 1](https://teacherportal.rcmusic.com/getattachment/57f3734d-97e5-4777-b67e-4b1111ee31a3/piano-syllabus-2022-edition.pdf) | 866 | 32 | 1 |
| a | 4 | Fritz Spindler, Song without Words | piece | [PDMX](https://musescore.com/score/3969921) (CC0) | [ABRSM Piano 2025 & 2026 Grade 1: B15 (Spindler, Song without Words, from Easy Concert Pieces for Piano, Vol. 1)](https://caswells-strings.co.uk/wp-content/uploads/2025/07/ABRSM-Piano-syllabus-2025-2026.pdf) | 982 | 49 | 1 |

Ungraded works at Level 1 (model estimate, 7; not counted as covering a step):

| Key | Work | Kind | Source (licence) | Model estimate (step, D) | Level range | Why this range | Bars |
|---|---|---|---|---|---|---|---|
| C | Beethoven, Rondó en Do major - Beethoven | piece | [PDMX](https://musescore.com/score/5983162) (CC0) | step 1, D 805 | 1-4 | Classical movement: the model reads these low by up to 3 levels (section 1.4) | 24 |
| C | Beethoven, Sonatina en Sol major - Beethoven | piece | [PDMX](https://musescore.com/score/5983164) (CC0) | step 1, D 811 | 1-4 | Classical movement: the model reads these low by up to 3 levels (section 1.4) | 24 |
| C | Beyer, Beyer - No. 38 | piece | [PDMX](https://musescore.com/score/5965808) (CC0) | step 1, D 771 | 0-2 | model estimate; Romantic and later genres: model error about one level (section 1.4) | 24 |
| C | Burgmüller, La Petite Réunion (Opus 100.) | étude | [Mutopia](https://www.mutopiaproject.org/cgibin/piece-info.cgi?id=219) (PD) | step 1, D 803 | 2-4 | Op. 100 is the easy set; library labels: Arabesque 2, Ballade 3 | 54 |
| C | Clementi, Minuet in c major | piece | [PDMX](https://musescore.com/score/5954943) (CC0) | step 1, D 758 | 1-4 | Classical movement: the model reads these low by up to 3 levels (section 1.4) | 76 |
| C | Czerny, Carl Czerny Op. 139 No. 2 | étude | [PDMX](https://musescore.com/score/5655877) (CC0) | step 1, D 786 | 1-4 | Op. 139 is titled 100 progressive studies | 32 |
| G | Haydn, ÐÐ¾ÐÐµ ÐÐÐÐ²ÐÐ¼ ÐÑ ÐÐµÐÑ | piece | [PDMX](https://musescore.com/score/6321108) (CC0) | step 1, D 787 | 1-4 | Classical movement: the model reads these low by up to 3 levels (section 1.4) | 24 |

#### Level 2: existing and planned, by key and step

| Key | 1 | 2 | 3 | 4 | 5 | Steps covered |
|---|---|---|---|---|---|---|
| C | 2 (+3 ungraded) | · (+6 ungraded) | 1 | · | · +1 planned | 3 |
| G | 2 (+3 ungraded) | 1 (+2 ungraded) | · | 1 | · | 3 |
| F | 1 (+1 ungraded) | · (+2 ungraded) | 1 | · | · | 2 | **under 3**
| D | · | · (+1 ungraded) | · +1 planned | · | 2 | 2 | **under 3**
| A | · | · | · | · | · | 0 | **under 3**
| d | · | · (+1 ungraded) | · | · | · | 0 | **under 3**
| a | · (+1 ungraded) | · (+1 ungraded) | · | · | 1 | 1 | **under 3**
| e | · | · | · | 1 | · | 1 | **under 3**
| g | · | · | · | 1 | 1 | 2 | **under 3**

Proposed for Level 2 (2):

| Key | Step | Piece | Kind | Source (licence) | Level evidence (checked label) | D(1) | Bars | Uploads of the work |
|---|---|---|---|---|---|---|---|---|
| C | 5 | Bach, Prelude I in C major BWV 846 - Well Tempered Clavier [First Book] | piece | [PDMX](https://musescore.com/score/117279) (PD) | [Henle HN 14 level 1: WTC I Prelude BWV 846](https://www.henle.de/The-Well-Tempered-Clavier-Part-I-BWV-846-869/HN-14) | 1055 | 34 | 1 |
| D | 3 | Wolfgang Amadeus Mozart, Minuet in D, K. 7 | piece | [PDMX](https://musescore.com/score/5974823) (CC0) | [ABRSM Piano 2025 & 2026 Grade 2: A11 (Mozart, Minuet in D, K. 7); RCM 2022 Level 3 agrees (-> 2)](https://caswells-strings.co.uk/wp-content/uploads/2025/07/ABRSM-Piano-syllabus-2025-2026.pdf) | 960 | 44 | 1 |

Ungraded works at Level 2 (model estimate, 21; not counted as covering a step):

| Key | Work | Kind | Source (licence) | Model estimate (step, D) | Level range | Why this range | Bars |
|---|---|---|---|---|---|---|---|
| C | Burgmüller, Progrès (Opus 100.) | étude | [Mutopia](https://www.mutopiaproject.org/cgibin/piece-info.cgi?id=215) (PD) | step 1, D 855 | 2-4 | Op. 100 is the easy set; library labels: Arabesque 2, Ballade 3 | 24 |
| C | Czerny, Carl Czerny Op. 139 No. 1 | étude | [PDMX](https://musescore.com/score/5655842) (CC0) | step 1, D 860 | 1-4 | Op. 139 is titled 100 progressive studies | 32 |
| C | Lemoine, Etudes Enfantines | étude | [PDMX](https://musescore.com/score/5128396) (CC0) | step 1, D 843 | 1-3 | model estimate; Romantic and later genres: model error about one level (section 1.4) | 16 |
| C | Burgmüller, La Bergeronnette (Opus 100.) | étude | [Mutopia](https://www.mutopiaproject.org/cgibin/piece-info.cgi?id=222) (PD) | step 2, D 916 | 2-4 | Op. 100 is the easy set; library labels: Arabesque 2, Ballade 3 | 45 |
| C | Czerny, A Study in Double Notes (Thirds) by Carl Czerny | étude | [PDMX](https://musescore.com/score/152418) (CC0) | step 2, D 910 | 1-3 | model estimate; Romantic and later genres: model error about one level (section 1.4) | 64 |
| C | Czerny, Czerny - The School of Velocity (Op.299) - no. 1 | étude | [PDMX](https://musescore.com/score/5982316) (CC0) | step 2, D 915 | 5-8 | Op. 299 is titled School of Velocity | 44 |
| C | Czerny, School Of Velocity op.299 no.2 Czerny | étude | [PDMX](https://musescore.com/score/5683865) (CC0) | step 2, D 909 | 1-3 | model estimate; Romantic and later genres: model error about one level (section 1.4) | 21 |
| C | Lemoine, Lemoine: Études enfantines op. 37 no. 2 | étude | [PDMX](https://musescore.com/score/6187813) (CC0) | step 2, D 910 | 1-3 | model estimate; Romantic and later genres: model error about one level (section 1.4) | 16 |
| C | Mozart, Ah vous dirai-je Maman 1 var | piece | [PDMX](https://musescore.com/score/6323680) (CC0) | step 2, D 922 | 2-5 | Classical movement: the model reads these low by up to 3 levels (section 1.4) | 48 |
| D | Handel, March from Scipio | piece | [PDMX](https://musescore.com/score/5887309) (CC0) | step 2, D 922 | 2-6 | counterpoint: the model reads Bach-style writing 2 to 4 levels low (section 1.4) | 33 |
| F | Mozart, W.A. Mozart: Menuet | piece | [PDMX](https://musescore.com/score/2932906) (CC0) | step 1, D 885 | 2-5 | Classical movement: the model reads these low by up to 3 levels (section 1.4) | 32 |
| F | Bach, Polonaise in F major (BWV Anh. 117a) | piece | [Mutopia](https://www.mutopiaproject.org/cgibin/piece-info.cgi?id=1013) (PD) | step 2, D 904 | 2-4 | Anna Magdalena notebook polonaise: siblings Anh. 119 and 128 sit at levels 2 to 3 | 32 |
| F | Mozart, Menuett F-Dur (Komponiert 1762) | piece | [PDMX](https://musescore.com/score/4788153) (CC0) | step 2, D 904 | 2-5 | Classical movement: the model reads these low by up to 3 levels (section 1.4) | 33 |
| G | Bach, Menuett G dur BWV .Anh. 144 | piece | [PDMX](https://musescore.com/score/5904567) (CC0) | step 1, D 893 | 2-6 | counterpoint: the model reads Bach-style writing 2 to 4 levels low (section 1.4) | 64 |
| G | Beethoven, Sonatina - Beethoven | piece | [PDMX](https://musescore.com/score/5983158) (CC0) | step 1, D 835 | 2-5 | Classical movement: the model reads these low by up to 3 levels (section 1.4) | 8 |
| G | Beethoven, Sonatina in G major Ahn. 5 | piece | [PDMX](https://musescore.com/score/5907036) (CC0) | step 1, D 845 | 2-5 | Classical movement: the model reads these low by up to 3 levels (section 1.4) | 50 |
| G | Czerny, Czerny - Air napolitain Santa Lucia | piece | [PDMX](https://musescore.com/score/5119177) (CC0) | step 2, D 921 | 1-3 | model estimate; Romantic and later genres: model error about one level (section 1.4) | 33 |
| G | Handel, Fuga | piece | [Mutopia](https://www.mutopiaproject.org/cgibin/piece-info.cgi?id=153) (PD) | step 2, D 913 | 1-5 | Aylesford piece: counterpoint reads 2 to 4 levels low (section 1.4); siblings in the library sit at levels 1 to 3 | 19 |
| a | Chopin, Marche funèbre | piece | [PDMX](https://musescore.com/score/4707606) (PD) | step 1, D 879 | 1-3 | model estimate; Romantic and later genres: model error about one level (section 1.4) | 108 |
| a | Satie, Troisième Gymnopèdie | piece | [PDMX](https://musescore.com/score/6319493) (CC0) | step 2, D 920 | 1-3 | model estimate; Romantic and later genres: model error about one level (section 1.4) | 60 |
| d | Chopin, Warschauer Mazurka | piece | [PDMX](https://musescore.com/score/5911172) (CC0) | step 2, D 918 | 1-3 | model estimate; Romantic and later genres: model error about one level (section 1.4) | 16 |

#### Level 3: existing and planned, by key and step

| Key | 1 | 2 | 3 | 4 | 5 | Steps covered |
|---|---|---|---|---|---|---|
| C | 1 +1 planned | 1 +1 planned (+2 ungraded) | · (+4 ungraded) | · (+4 ungraded) | 2 | 3 |
| G | · | 1 (+1 ungraded) | 1 (+1 ungraded) | · (+3 ungraded) | 1 +1 planned | 3 |
| F | 2 | 1 +1 planned (+1 ungraded) | · +1 planned (+2 ungraded) | · | 1 | 4 |
| D | · | · | · +1 planned (+1 ungraded) | · (+1 ungraded) | · | 1 | **under 3**
| A | · | · | · (+1 ungraded) | · | 2 | 1 | **under 3**
| B♭ | · | · | 1 (+2 ungraded) | · | · | 1 | **under 3**
| E♭ | · | · | · | · | 1 | 1 | **under 3**
| d | 1 | · | · | 1 | · +2 planned | 3 |
| a | · | 1 (+1 ungraded) | · +1 planned (+3 ungraded) | 1 (+2 ungraded) | · | 3 |
| e | · | · | · | · | · | 0 | **under 3**
| g | · | · | · (+1 ungraded) | · (+1 ungraded) | 1 | 1 | **under 3**
| b | · | · | · | · | 1 | 1 | **under 3**
| c | · | · | · | · | 2 | 1 | **under 3**

Proposed for Level 3 (9):

| Key | Step | Piece | Kind | Source (licence) | Level evidence (checked label) | D(1) | Bars | Uploads of the work |
|---|---|---|---|---|---|---|---|---|
| C | 1 | Robert Schumann, A Little Piece (Album for the Young, No. 5) | piece | [PDMX](https://musescore.com/score/5872697) (CC0) | [Henle HN 45 level 2 (-> app level 3): Op. 68 No. 5](https://www.henle.de/Album-for-the-Young-op.-68/HN-45) | 826 | 26 | 1 |
| C | 2 | Robert Schumann, Humming Song (Album for the Young, No. 3) | piece | [PDMX](https://musescore.com/score/5931641) (CC0) | [Henle HN 45 level 2 (-> app level 3): Op. 68 No. 3](https://www.henle.de/Album-for-the-Young-op.-68/HN-45) | 944 | 24 | 1 |
| D | 3 | Carl Philipp Emanuel Bach, March in D | piece | [PDMX](https://musescore.com/score/5841493) (CC0) | [RCM Piano Syllabus 2022 Level 4 (March in D Major, BWV Anh. 122, C. P. E. Bach) -> app level 3](https://teacherportal.rcmusic.com/getattachment/57f3734d-97e5-4777-b67e-4b1111ee31a3/piano-syllabus-2022-edition.pdf) | 973 | 34 | 1 |
| F | 2 | Anton Diabelli, Sonatina in F, first movement | piece | [PDMX](https://musescore.com/score/6334153) (CC0) | [RCM Piano Syllabus 2022 Level 4 (Sonatina in F Major, op. 168, no. 1, 1st movement) -> app level 3](https://teacherportal.rcmusic.com/getattachment/57f3734d-97e5-4777-b67e-4b1111ee31a3/piano-syllabus-2022-edition.pdf) | 908 | 53 | 1 |
| F | 3 | Robert Schumann, The Happy Farmer (Album for the Young, No. 10) | piece | [PDMX](https://musescore.com/score/948631) (CC0) | [RCM Piano Syllabus 2022 Level 4 (The Happy Farmer, no. 10) -> app level 3; Henle HN 45 level 3 would give 5 (conflict recorded, board kept)](https://teacherportal.rcmusic.com/getattachment/57f3734d-97e5-4777-b67e-4b1111ee31a3/piano-syllabus-2022-edition.pdf) | 981 | 21 | 1 |
| G | 5 | Robert Schumann, Short Study (Album for the Young, No. 14) | piece | [PDMX](https://musescore.com/score/5940010) (CC0) | [RCM Piano Syllabus 2022 Level 4 (Little Study, no. 14) -> app level 3; Henle HN 45 level 3 would give 5 (conflict recorded, board kept)](https://teacherportal.rcmusic.com/getattachment/57f3734d-97e5-4777-b67e-4b1111ee31a3/piano-syllabus-2022-edition.pdf) | 1043 | 128 | 1 |
| a | 3 | Carl Reinecke, Sonatina in A minor, first movement | piece | [PDMX](https://musescore.com/score/5332692) (CC0) | [RCM Piano Syllabus 2022 Level 4 (Sonatina in A Minor, op. 136, no. 4, 1st movement) -> app level 3](https://teacherportal.rcmusic.com/getattachment/57f3734d-97e5-4777-b67e-4b1111ee31a3/piano-syllabus-2022-edition.pdf) | 984 | 64 | 1 |
| d | 5 | Anonymous (Notebook for Anna Magdalena Bach), Minuet in D minor | piece | [PDMX](https://musescore.com/score/4355521) (CC0) | [RCM Piano Syllabus 2022 Level 4 (Minuet in D Minor, BWV Anh. 132, with repeats) -> app level 3](https://teacherportal.rcmusic.com/getattachment/57f3734d-97e5-4777-b67e-4b1111ee31a3/piano-syllabus-2022-edition.pdf) | 1047 | 32 | 1 |
| d | 5 | Domenico Scarlatti, Sonata in D minor (Aria) | piece | [PDMX](https://musescore.com/score/5918309) (CC0) | [RCM Piano Syllabus 2022 Level 4 (Sonata in D Minor, K 32) -> app level 3](https://teacherportal.rcmusic.com/getattachment/57f3734d-97e5-4777-b67e-4b1111ee31a3/piano-syllabus-2022-edition.pdf) | 1061 | 48 | 1 |

Ungraded works at Level 3 (model estimate, 31; not counted as covering a step):

| Key | Work | Kind | Source (licence) | Model estimate (step, D) | Level range | Why this range | Bars |
|---|---|---|---|---|---|---|---|
| A | Haydn, Minuet in A. Hob:IX:8 Nº 6 by Joseph Haydn | piece | [PDMX](https://musescore.com/score/5491192) (CC0) | step 3, D 970 | 3-6 | Classical movement: the model reads these low by up to 3 levels (section 1.4) | 36 |
| B♭ | Gurlitt, Traumereï | piece | [PDMX](https://musescore.com/score/26659) (CC0) | step 3, D 987 | 2-4 | model estimate; Romantic and later genres: model error about one level (section 1.4) | 45 |
| B♭ | Handel, Sonatina in B-flat Major (HWV 585) | piece | [Mutopia](https://www.mutopiaproject.org/cgibin/piece-info.cgi?id=98) (PD) | step 3, D 971 | 2-6 | Aylesford piece: counterpoint reads 2 to 4 levels low (section 1.4); siblings in the library sit at levels 1 to 3 | 19 |
| C | Bach, Invention No 1 in C Major | piece | [PDMX](https://musescore.com/score/6320274) (CC0) | step 2, D 925 | 3-7 | counterpoint: the model reads Bach-style writing 2 to 4 levels low (section 1.4) | 22 |
| C | Lemoine, Lemoine: Études enfantines op. 37 no. 1 | étude | [PDMX](https://musescore.com/score/6187781) (CC0) | step 2, D 930 | 2-4 | model estimate; Romantic and later genres: model error about one level (section 1.4) | 16 |
| C | Burgmüller, Consolation (Opus 100.) | étude | [Mutopia](https://www.mutopiaproject.org/cgibin/piece-info.cgi?id=224) (PD) | step 3, D 963 | 2-4 | Op. 100 is the easy set; library labels: Arabesque 2, Ballade 3 | 42 |
| C | Clementi, Sonate en UT Majeur - Muzio CLEMENTI | piece | [PDMX](https://musescore.com/score/443356) (CC0) | step 3, D 960 | 3-6 | Classical movement: the model reads these low by up to 3 levels (section 1.4) | 76 |
| C | Czerny, Czerny - The Art Of Finger Dexterity (Op. 740) - No. 1 | étude | [PDMX](https://musescore.com/score/5982358) (CC0) | step 3, D 966 | 6-8 | Op. 740 is titled Art of Finger Dexterity | 83 |
| C | Mozart, Sonata n. 16 in C Major | piece | [PDMX](https://musescore.com/score/5954948) (CC0) | step 3, D 980 | 3-6 | Classical movement: the model reads these low by up to 3 levels (section 1.4) | 146 |
| C | Czerny, School Of Velocity op. 299 no.1 Czerny | étude | [PDMX](https://musescore.com/score/5683860) (CC0) | step 4, D 993 | 2-4 | model estimate; Romantic and later genres: model error about one level (section 1.4) | 22 |
| C | Mozart, Mozart Piano Sonata No. 10 in C major- 3rd Movement | piece | [PDMX](https://musescore.com/score/6320864) (CC0) | step 4, D 999 | 3-6 | Classical movement: the model reads these low by up to 3 levels (section 1.4) | 239 |
| C | Mozart, Sonata no 16 in C Major | piece | [PDMX](https://musescore.com/score/6112246) (CC0) | step 4, D 991 | 3-6 | Classical movement: the model reads these low by up to 3 levels (section 1.4) | 146 |
| C | Mozart, sonate mozart n7 C M | piece | [PDMX](https://musescore.com/score/5835054) (CC0) | step 4, D 1012 | 3-6 | Classical movement: the model reads these low by up to 3 levels (section 1.4) | 213 |
| D | Schubert, Deutscher Tanz No. 9 in D Major | piece | [PDMX](https://musescore.com/score/6312301) (CC0) | step 3, D 965 | 2-4 | model estimate; Romantic and later genres: model error about one level (section 1.4) | 36 |
| D | Burgmüller, Tendre Fleur (Opus 100.) | étude | [Mutopia](https://www.mutopiaproject.org/cgibin/piece-info.cgi?id=221) (PD) | step 4, D 1002 | 2-4 | Op. 100 is the easy set; library labels: Arabesque 2, Ballade 3 | 48 |
| F | Handel, Menuet I | piece | [Mutopia](https://www.mutopiaproject.org/cgibin/piece-info.cgi?id=163) (PD) | step 2, D 936 | 2-6 | Aylesford piece: counterpoint reads 2 to 4 levels low (section 1.4); siblings in the library sit at levels 1 to 3 | 34 |
| F | Handel, Air | piece | [Mutopia](https://www.mutopiaproject.org/cgibin/piece-info.cgi?id=165) (PD) | step 3, D 954 | 2-6 | Aylesford piece: counterpoint reads 2 to 4 levels low (section 1.4); siblings in the library sit at levels 1 to 3 | 75 |
| F | Schubert, D. 841 Zwei Deutsche Tänze (Two German Dances no. 1) | piece | [PDMX](https://musescore.com/score/5983232) (CC0) | step 3, D 986 | 2-4 | model estimate; Romantic and later genres: model error about one level (section 1.4) | 36 |
| G | Alkan, Prelude op. 31 No 15 (Dans le Genre Gothique) | piece | [PDMX](https://musescore.com/score/5980004) (CC0) | step 2, D 933 | 2-4 | model estimate; Romantic and later genres: model error about one level (section 1.4) | 81 |
| G | Lemoine, Lemoine: Études enfantines op. 37 no. 4 | étude | [PDMX](https://musescore.com/score/6187835) (CC0) | step 3, D 985 | 2-4 | model estimate; Romantic and later genres: model error about one level (section 1.4) | 22 |
| G | Chopin, Frédéric Chopin: Prelude in G major Op.28 No.3 | piece | [PDMX](https://musescore.com/score/6260040) (CC0) | step 4, D 997 | 2-4 | model estimate; Romantic and later genres: model error about one level (section 1.4) | 33 |
| G | Handel, Gavotte | piece | [Mutopia](https://www.mutopiaproject.org/cgibin/piece-info.cgi?id=151) (PD) | step 4, D 1002 | 2-6 | Aylesford piece: counterpoint reads 2 to 4 levels low (section 1.4); siblings in the library sit at levels 1 to 3 | 41 |
| G | Haydn, minuet G major | piece | [PDMX](https://musescore.com/score/2152536) (PD) | step 4, D 997 | 3-6 | Classical movement: the model reads these low by up to 3 levels (section 1.4) | 39 |
| a | Schumann, Schumann - Album for the Young Op. 68 No. 6 The Poor Orphan-Child | piece | [PDMX](https://musescore.com/score/5891528) (CC0) | step 2, D 946 | 2-6 | Album for the Young: Henle labels of siblings run from level 2 to 4 (app 3 to 6); title: for beginners | 34 |
| a | Burgmuller, L'arabesque | piece | [PDMX](https://musescore.com/score/5891761) (CC0) | step 3, D 960 | 2-4 | model estimate; Romantic and later genres: model error about one level (section 1.4) | 55 |
| a | Rameau, Rameau Jean-Philippe Premier Livre de Pièces de Clavecin - 9. Menuet | piece | [PDMX](https://musescore.com/score/5627760) (CC0) | step 3, D 963 | 3-7 | counterpoint: the model reads Bach-style writing 2 to 4 levels low (section 1.4) | 52 |
| a | Schubert, Vals nº 9 D. 969 | piece | [PDMX](https://musescore.com/score/2941086) (PD) | step 3, D 978 | 2-4 | model estimate; Romantic and later genres: model error about one level (section 1.4) | 37 |
| a | Burgmuller, Burgmüller: Arabesque - Op. 100 No. 2 | étude | [PDMX](https://musescore.com/score/5849868) (CC0) | step 4, D 994 | 2-4 | Op. 100 is the easy set; library labels: Arabesque 2, Ballade 3 | 47 |
| a | Gurlitt, Cornelius Gurlitt - Op 82 | piece | [PDMX](https://musescore.com/score/5996532) (CC0) | step 4, D 1013 | 2-4 | model estimate; Romantic and later genres: model error about one level (section 1.4) | 32 |
| g | Bach, minueto (v) | piece | [PDMX](https://musescore.com/score/1260921) (PD) | step 3, D 988 | 3-7 | counterpoint: the model reads Bach-style writing 2 to 4 levels low (section 1.4) | 64 |
| g | Handel, Impertinence HWV 494 - Haendel | piece | [PDMX](https://musescore.com/score/103943) (PD) | step 4, D 998 | 3-7 | counterpoint: the model reads Bach-style writing 2 to 4 levels low (section 1.4) | 44 |

#### Level 4: existing and planned, by key and step

| Key | 1 | 2 | 3 | 4 | 5 | Steps covered |
|---|---|---|---|---|---|---|
| C | · | · | · (+8 ungraded) | 1 (+6 ungraded) | 1 | 2 | **under 3**
| G | · | · | · (+4 ungraded) | · (+1 ungraded) | · | 0 | **under 3**
| F | · | 1 | 1 (+3 ungraded) | · (+2 ungraded) | · | 2 | **under 3**
| D | · | · | · (+1 ungraded) | · (+3 ungraded) | 1 | 1 | **under 3**
| A | · | · | · (+1 ungraded) | · (+4 ungraded) | · | 0 | **under 3**
| B♭ | · | · | · (+2 ungraded) | · | · | 0 | **under 3**
| E♭ | · | · | · | · | · | 0 | **under 3**
| B | · | · | · | · | · | 0 | **under 3**
| F♯ | · | · | · | · | · | 0 | **under 3**
| A♭ | · | · | · | · | · | 0 | **under 3**
| d | · | · | · (+4 ungraded) | · | · | 0 | **under 3**
| a | · | · | · (+2 ungraded) | · (+4 ungraded) | · | 0 | **under 3**
| e | · | · | · (+4 ungraded) | · (+2 ungraded) | 2 | 1 | **under 3**
| g | · | · | · (+1 ungraded) | · (+2 ungraded) | · | 0 | **under 3**
| b | · | · | · | · (+1 ungraded) | · | 0 | **under 3**
| c | · | · | · | · (+1 ungraded) | · | 0 | **under 3**
| f♯ | · | · | · | · | · | 0 | **under 3**
| f | · | · | · | · | · | 0 | **under 3**

Proposed for Level 4 (0):

None.

Ungraded works at Level 4 (model estimate, 56; not counted as covering a step):

| Key | Work | Kind | Source (licence) | Model estimate (step, D) | Level range | Why this range | Bars |
|---|---|---|---|---|---|---|---|
| A | Telemann, Georg Philipp Telemann - Fantaisie 8 - Vite - TWV 33 | piece | [PDMX](https://musescore.com/score/6281176) (CC0) | step 3, D 1036 | 4-8 | counterpoint: the model reads Bach-style writing 2 to 4 levels low (section 1.4) | 60 |
| A | Czerny, Carl Czerny - Waltz Op. 32 No. 1 | piece | [PDMX](https://musescore.com/score/6247814) (CC0) | step 4, D 1093 | 3-5 | model estimate; Romantic and later genres: model error about one level (section 1.4) | 36 |
| A | Czerny, Carl Czerny - Waltz Op. 32 No. 2 | piece | [PDMX](https://musescore.com/score/6249649) (CC0) | step 4, D 1103 | 3-5 | model estimate; Romantic and later genres: model error about one level (section 1.4) | 36 |
| A | Handel, Sonata 3 (HWV 361) | piece | [PDMX](https://musescore.com/score/2770526) (CC0) | step 4, D 1095 | 4-8 | counterpoint: the model reads Bach-style writing 2 to 4 levels low (section 1.4) | 151 |
| A | Schubert, Deutscher Tanz No. 2 in A Major | piece | [PDMX](https://musescore.com/score/6311941) (CC0) | step 4, D 1089 | 3-5 | model estimate; Romantic and later genres: model error about one level (section 1.4) | 36 |
| B♭ | Handel, Air | piece | [Mutopia](https://www.mutopiaproject.org/cgibin/piece-info.cgi?id=162) (PD) | step 3, D 1047 | 3-7 | Aylesford piece: counterpoint reads 2 to 4 levels low (section 1.4); siblings in the library sit at levels 1 to 3 | 56 |
| B♭ | Lemoine, Lemoine: Études enfantines op. 37 no. 30 | étude | [PDMX](https://musescore.com/score/6312358) (CC0) | step 3, D 1049 | 3-5 | model estimate; Romantic and later genres: model error about one level (section 1.4) | 32 |
| C | Bach, BWV 943: Prelude in C major (A = 415 Hz) | piece | [PDMX](https://musescore.com/score/804831) (CC0) | step 3, D 1033 | 4-8 | counterpoint: the model reads Bach-style writing 2 to 4 levels low (section 1.4) | 58 |
| C | Bertini, Bertini Etude Op.29 No.1 in C major. | étude | [PDMX](https://musescore.com/score/6249350) (CC0) | step 3, D 1035 | 3-5 | model estimate; Romantic and later genres: model error about one level (section 1.4) | 41 |
| C | Kuhlau, Kuhlau Sonatina op. 20 Nr. 1 C Major - Allegro | piece | [PDMX](https://musescore.com/score/6091038) (CC0) | step 3, D 1059 | 4-7 | Classical movement: the model reads these low by up to 3 levels (section 1.4) | 111 |
| C | Lemoine, Lemoine: Études enfantines op. 37 no. 12 | étude | [PDMX](https://musescore.com/score/6228163) (CC0) | step 3, D 1052 | 3-5 | model estimate; Romantic and later genres: model error about one level (section 1.4) | 30 |
| C | Lemoine, Lemoine: Études enfantines op. 37 no. 28 | étude | [PDMX](https://musescore.com/score/6288124) (CC0) | step 3, D 1031 | 3-5 | model estimate; Romantic and later genres: model error about one level (section 1.4) | 48 |
| C | Lemoine, Lemoine: Études enfantines op. 37 no. 5 | étude | [PDMX](https://musescore.com/score/6187841) (CC0) | step 3, D 1019 | 3-5 | model estimate; Romantic and later genres: model error about one level (section 1.4) | 16 |
| C | Mozart, Mozart - Piano Sonata No. 16 - Allegro | piece | [PDMX](https://musescore.com/score/539) (CC0) | step 3, D 1019 | 4-7 | Classical movement: the model reads these low by up to 3 levels (section 1.4) | 146 |
| C | Mozart, Sonate in C KV 330-1.Allegro moderato | piece | [PDMX](https://musescore.com/score/5642220) (CC0) | step 3, D 1023 | 4-7 | Classical movement: the model reads these low by up to 3 levels (section 1.4) | 300 |
| C | Bach, Prelude and Fugue 1 - OpenWTC | piece | [PDMX](https://musescore.com/score/719631) (CC0) | step 4, D 1085 | 4-8 | counterpoint: the model reads Bach-style writing 2 to 4 levels low (section 1.4) | 62 |
| C | Burgmüller, La Chasse (Opus 100.) | étude | [Mutopia](https://www.mutopiaproject.org/cgibin/piece-info.cgi?id=220) (PD) | step 4, D 1096 | 2-4 | Op. 100 is the easy set; library labels: Arabesque 2, Ballade 3 | 65 |
| C | Joplin, Stoptime Rag | piece | [PDMX](https://musescore.com/score/69479) (PD) | step 4, D 1066 | 3-5 | model estimate; Romantic and later genres: model error about one level (section 1.4) | 152 |
| C | Joplin, The Entertainer 2020 | piece | [PDMX](https://musescore.com/score/5966560) (CC0) | step 4, D 1063 | 3-5 | model estimate; Romantic and later genres: model error about one level (section 1.4) | 104 |
| C | Mozart, Allegro Molto in C Major - W.A. Mozart | piece | [PDMX](https://musescore.com/score/5912763) (CC0) | step 4, D 1076 | 4-7 | Classical movement: the model reads these low by up to 3 levels (section 1.4) | 169 |
| C | Scriabin, Prelude (A.Scriabin Op.11.No.1) | piece | [PDMX](https://musescore.com/score/5101241) (CC0) | step 4, D 1104 | 3-5 | model estimate; Romantic and later genres: model error about one level (section 1.4) | 26 |
| D | Czerny, Czerny Op.599 n.63 | étude | [PDMX](https://musescore.com/score/6080531) (CC0) | step 3, D 1035 | 0-3 | Op. 599 is titled a practical method for beginners | 32 |
| D | Lemoine, Lemoine: Études enfantines op. 37 no. 15 | étude | [PDMX](https://musescore.com/score/6228543) (CC0) | step 4, D 1086 | 3-5 | model estimate; Romantic and later genres: model error about one level (section 1.4) | 28 |
| D | Satie, Gymnopedie 1 | piece | [PDMX](https://musescore.com/score/5245660) (CC0) | step 4, D 1061 | 3-5 | model estimate; Romantic and later genres: model error about one level (section 1.4) | 78 |
| D | Telemann, Georg Philipp Telemann: Fantasia 10 - Allegro / TWV 33 | piece | [PDMX](https://musescore.com/score/6281302) (CC0) | step 4, D 1066 | 4-8 | counterpoint: the model reads Bach-style writing 2 to 4 levels low (section 1.4) | 36 |
| F | Beethoven, Sonatine In F Major WoO Anh. 5 Beethoven | piece | [PDMX](https://musescore.com/score/1635126) (CC0) | step 3, D 1045 | 4-7 | Classical movement: the model reads these low by up to 3 levels (section 1.4) | 71 |
| F | Burgmüller, La Babillarde (Opus 100.) | étude | [Mutopia](https://www.mutopiaproject.org/cgibin/piece-info.cgi?id=229) (PD) | step 3, D 1031 | 2-4 | Op. 100 is the easy set; library labels: Arabesque 2, Ballade 3 | 58 |
| F | Lemoine, Lemoine: Études enfantines op. 37 no. 19 | étude | [PDMX](https://musescore.com/score/6221578) (CC0) | step 3, D 1026 | 3-5 | model estimate; Romantic and later genres: model error about one level (section 1.4) | 56 |
| F | Burgmüller, La Gracieuse (Opus 100.) | étude | [Mutopia](https://www.mutopiaproject.org/cgibin/piece-info.cgi?id=217) (PD) | step 4, D 1064 | 2-4 | Op. 100 is the easy set; library labels: Arabesque 2, Ballade 3 | 24 |
| F | Mozart, W.A. Mozart - 6 Variations in F Major K.54 | piece | [PDMX](https://musescore.com/score/3605111) (CC0) | step 4, D 1103 | 4-7 | Classical movement: the model reads these low by up to 3 levels (section 1.4) | 263 |
| G | Burgmüller, La Styrienne (Opus 100.) | étude | [Mutopia](https://www.mutopiaproject.org/cgibin/piece-info.cgi?id=225) (PD) | step 3, D 1022 | 2-4 | Op. 100 is the easy set; library labels: Arabesque 2, Ballade 3 | 70 |
| G | Burgmüller, Le Courant Limpide (Opus 100.) | étude | [Mutopia](https://www.mutopiaproject.org/cgibin/piece-info.cgi?id=216) (PD) | step 3, D 1050 | 2-4 | Op. 100 is the easy set; library labels: Arabesque 2, Ballade 3 | 24 |
| G | Lemoine, Lemoine: Études enfantines op. 37 no. 49 | étude | [PDMX](https://musescore.com/score/6410998) (CC0) | step 3, D 1018 | 3-5 | model estimate; Romantic and later genres: model error about one level (section 1.4) | 32 |
| G | Rameau, J.P. Rameau Suite en Sol Les tricotets | piece | [PDMX](https://musescore.com/score/5965414) (CC0) | step 3, D 1053 | 4-8 | counterpoint: the model reads Bach-style writing 2 to 4 levels low (section 1.4) | 88 |
| G | Lemoine, Lemoine: Études enfantines op. 37 no. 7 | étude | [PDMX](https://musescore.com/score/6218109) (CC0) | step 4, D 1077 | 3-5 | model estimate; Romantic and later genres: model error about one level (section 1.4) | 54 |
| a | Handel, Allemande | piece | [Mutopia](https://www.mutopiaproject.org/cgibin/piece-info.cgi?id=166) (PD) | step 3, D 1028 | 3-7 | Aylesford piece: counterpoint reads 2 to 4 levels low (section 1.4); siblings in the library sit at levels 1 to 3 | 37 |
| a | Schumann, Schumann - Album for the Young Op. 68 No. 19 A Little Romance | piece | [PDMX](https://musescore.com/score/5971576) (CC0) | step 3, D 1028 | 2-6 | Album for the Young: Henle labels of siblings run from level 2 to 4 (app 3 to 6); title: for beginners | 22 |
| a | Burgmüller, L'Adieu (Opus 100.) | étude | [Mutopia](https://www.mutopiaproject.org/cgibin/piece-info.cgi?id=223) (PD) | step 4, D 1066 | 2-4 | Op. 100 is the easy set; library labels: Arabesque 2, Ballade 3 | 42 |
| a | Handel, Sonatina | piece | [Mutopia](https://www.mutopiaproject.org/cgibin/piece-info.cgi?id=169) (PD) | step 4, D 1062 | 3-7 | Aylesford piece: counterpoint reads 2 to 4 levels low (section 1.4); siblings in the library sit at levels 1 to 3 | 114 |
| a | Mozart, Mozart Sonata No.8 KV.310 1st | piece | [PDMX](https://musescore.com/score/5979450) (CC0) | step 4, D 1086 | 4-7 | Classical movement: the model reads these low by up to 3 levels (section 1.4) | 266 |
| a | Satie, Four Ogives (Erik Satie) | piece | [PDMX](https://musescore.com/score/4245351) (CC0) | step 4, D 1073 | 3-5 | model estimate; Romantic and later genres: model error about one level (section 1.4) | 16 |
| b | Schubert, ØØªØØ¹ÙÙ ÙÙ ØÙ ØÙØÙØØ - Franz Schubert | piece | [PDMX](https://musescore.com/score/5786518) (PD) | step 4, D 1085 | 3-5 | model estimate; Romantic and later genres: model error about one level (section 1.4) | 9 |
| c | Chopin, Prélude in C Minor Opus 28 No. 20 | piece | [PDMX](https://musescore.com/score/5898962) (CC0) | step 4, D 1089 | 3-5 | model estimate; Romantic and later genres: model error about one level (section 1.4) | 13 |
| d | Czerny, March in D Minor by Carl Czerny | piece | [PDMX](https://musescore.com/score/3545081) (CC0) | step 3, D 1035 | 3-5 | model estimate; Romantic and later genres: model error about one level (section 1.4) | 32 |
| d | Handel, Allegro | piece | [Mutopia](https://www.mutopiaproject.org/cgibin/piece-info.cgi?id=160) (PD) | step 3, D 1026 | 3-7 | Aylesford piece: counterpoint reads 2 to 4 levels low (section 1.4); siblings in the library sit at levels 1 to 3 | 38 |
| d | Scarlatti, Sonata L. 423 / K. 23 | piece | [PDMX](https://musescore.com/score/1887836) (PD) | step 3, D 1037 | 4-8 | counterpoint: the model reads Bach-style writing 2 to 4 levels low (section 1.4) | 48 |
| d | Schubert, Der Tod und das Mädchen D.531 | piece | [PDMX](https://musescore.com/score/6318699) (CC0) | step 3, D 1048 | 3-5 | model estimate; Romantic and later genres: model error about one level (section 1.4) | 43 |
| e | Bach, BWV 938 Little Prelude in E minor | piece | [PDMX](https://musescore.com/score/131308) (CC0) | step 3, D 1055 | 4-8 | counterpoint: the model reads Bach-style writing 2 to 4 levels low (section 1.4) | 96 |
| e | Burgmüller, Inquiétude (Opus 100.) | étude | [Mutopia](https://www.mutopiaproject.org/cgibin/piece-info.cgi?id=230) (PD) | step 3, D 1055 | 2-4 | Op. 100 is the easy set; library labels: Arabesque 2, Ballade 3 | 46 |
| e | Chopin, Prélude e-moll | piece | [PDMX](https://musescore.com/score/5975689) (CC0) | step 3, D 1033 | 3-5 | model estimate; Romantic and later genres: model error about one level (section 1.4) | 25 |
| e | Lemoine, Lemoine: Études enfantines op. 37 no. 22 | étude | [PDMX](https://musescore.com/score/6272314) (CC0) | step 3, D 1057 | 3-5 | model estimate; Romantic and later genres: model error about one level (section 1.4) | 28 |
| e | Field, John Field Nocturne No. 10 | piece | [PDMX](https://musescore.com/score/5691777) (CC0) | step 4, D 1091 | 3-5 | model estimate; Romantic and later genres: model error about one level (section 1.4) | 37 |
| e | Telemann, Georg Philipp Telemann: Fantaisie 9 - Flateusement - TWV 33 | piece | [PDMX](https://musescore.com/score/6281761) (CC0) | step 4, D 1092 | 4-8 | counterpoint: the model reads Bach-style writing 2 to 4 levels low (section 1.4) | 29 |
| g | Handel, Toccata | piece | [Mutopia](https://www.mutopiaproject.org/cgibin/piece-info.cgi?id=152) (PD) | step 3, D 1026 | 3-7 | Aylesford piece: counterpoint reads 2 to 4 levels low (section 1.4); siblings in the library sit at levels 1 to 3 | 21 |
| g | Burgmüller, Douce Plainte (Opus 100.) | étude | [Mutopia](https://www.mutopiaproject.org/cgibin/piece-info.cgi?id=228) (PD) | step 4, D 1066 | 2-4 | Op. 100 is the easy set; library labels: Arabesque 2, Ballade 3 | 32 |
| g | Scarlatti, Sonata in G minor | piece | [PDMX](https://musescore.com/score/5955813) (CC0) | step 4, D 1071 | 4-8 | counterpoint: the model reads Bach-style writing 2 to 4 levels low (section 1.4) | 42 |

#### Level 5: existing and planned, by key and step

| Key | 1 | 2 | 3 | 4 | 5 | Steps covered |
|---|---|---|---|---|---|---|
| C | 3 | 3 | · | · (+3 ungraded) | 2 (+1 ungraded) | 3 |
| D♭ | · | · | · | · | · | 0 | **under 3**
| D | · | · | · | · (+3 ungraded) | · (+1 ungraded) | 0 | **under 3**
| E♭ | · | · | 1 | · (+1 ungraded) | 1 (+1 ungraded) | 2 | **under 3**
| E | · | · | · | · (+1 ungraded) | · (+1 ungraded) | 0 | **under 3**
| F | 1 | · | · | · (+3 ungraded) | · (+3 ungraded) | 1 | **under 3**
| F♯ | · | · | · | · | · | 0 | **under 3**
| G | 2 | · | · | 1 (+3 ungraded) | 1 (+2 ungraded) | 3 |
| A♭ | · | · | · | · | · | 0 | **under 3**
| A | · | 1 | · | · (+2 ungraded) | 1 (+3 ungraded) | 2 | **under 3**
| B♭ | · | · | · | · (+1 ungraded) | · (+3 ungraded) | 0 | **under 3**
| B | · | · | · | · | · | 0 | **under 3**
| c | · | · | · | · (+1 ungraded) | · | 0 | **under 3**
| c♯ | · | · | · | · | · | 0 | **under 3**
| d | · | · | 1 | 2 (+3 ungraded) | · (+1 ungraded) | 2 | **under 3**
| e♭ | · | · | · | · | · | 0 | **under 3**
| e | 1 | · | · | 1 (+3 ungraded) | · | 2 | **under 3**
| f | · | · | 1 | · | · | 1 | **under 3**
| f♯ | · | · | · | · | 1 | 1 | **under 3**
| g | · | · | · | · (+3 ungraded) | · (+2 ungraded) | 0 | **under 3**
| g♯ | · | · | · | · | · | 0 | **under 3**
| a | 1 | · | · | 1 (+2 ungraded) | · (+2 ungraded) | 2 | **under 3**
| b♭ | · | · | · | · | · | 0 | **under 3**
| b | · | · | · | · | · | 0 | **under 3**

Proposed for Level 5 (0):

None.

Ungraded works at Level 5 (model estimate, 49; not counted as covering a step):

| Key | Work | Kind | Source (licence) | Model estimate (step, D) | Level range | Why this range | Bars |
|---|---|---|---|---|---|---|---|
| A | Czerny, The Art of Preluding (Op. 300 - N 8) - Carl Czerny | étude | [PDMX](https://musescore.com/score/6174683) (CC0) | step 4, D 1143 | 4-6 | model estimate; Romantic and later genres: model error about one level (section 1.4) | 12 |
| A | Rameau, Rameau Jean-Philippe Premier Livre de Pièces de Clavecin - 7. Vénitienne | piece | [PDMX](https://musescore.com/score/5625741) (CC0) | step 4, D 1134 | 5-8 | counterpoint: the model reads Bach-style writing 2 to 4 levels low (section 1.4) | 85 |
| A | Handel, Passepied (et Menuet) | piece | [Mutopia](https://www.mutopiaproject.org/cgibin/piece-info.cgi?id=167) (PD) | step 5, D 1165 | 4-8 | Aylesford piece: counterpoint reads 2 to 4 levels low (section 1.4); siblings in the library sit at levels 1 to 3 | 33 |
| A | Hummel, Scherzo in A Major - J. N. Hummel | piece | [PDMX](https://musescore.com/score/5394838) (CC0) | step 5, D 1191 | 5-8 | Classical movement: the model reads these low by up to 3 levels (section 1.4) | 74 |
| A | Scarlatti, D. Scarlatti - Sonata A Major K. 323 | piece | [PDMX](https://musescore.com/score/6036800) (CC0) | step 5, D 1186 | 5-8 | counterpoint: the model reads Bach-style writing 2 to 4 levels low (section 1.4) | 128 |
| B♭ | Mozart, Mozart - Sonata in Bb K 570 Movement I | piece | [PDMX](https://musescore.com/score/6110797) (CC0) | step 4, D 1106 | 5-8 | Classical movement: the model reads these low by up to 3 levels (section 1.4) | 418 |
| B♭ | Bach, BWV 866: The Well-tempered Clavier Book I - XXI (A = 415 Hz) | piece | [PDMX](https://musescore.com/score/723821) (CC0) | step 5, D 1171 | 5-8 | counterpoint: the model reads Bach-style writing 2 to 4 levels low (section 1.4) | 69 |
| B♭ | Czerny, Czerny - The Art Of Finger Dexterity (Op. 740) - No. 4 | étude | [PDMX](https://musescore.com/score/5982382) (CC0) | step 5, D 1184 | 6-8 | Op. 740 is titled Art of Finger Dexterity | 114 |
| B♭ | Handel, Fugue in Bâ Major | piece | [PDMX](https://musescore.com/score/3802126) (CC0) | step 5, D 1157 | 5-8 | counterpoint: the model reads Bach-style writing 2 to 4 levels low (section 1.4) | 78 |
| C | Bach, BWV 787: Sinfonia I (A = 415 Hz) | piece | [PDMX](https://musescore.com/score/743871) (CC0) | step 4, D 1130 | 5-8 | counterpoint: the model reads Bach-style writing 2 to 4 levels low (section 1.4) | 21 |
| C | Czerny, Czerny - The Art Of Finger Dexterity (Op. 740) - No. 7 | étude | [PDMX](https://musescore.com/score/5982427) (CC0) | step 4, D 1137 | 6-8 | Op. 740 is titled Art of Finger Dexterity | 70 |
| C | Joplin, The Entertainer (full) | piece | [PDMX](https://musescore.com/score/1809426) (PD) | step 4, D 1136 | 4-6 | model estimate; Romantic and later genres: model error about one level (section 1.4) | 152 |
| C | Satie, Deuxième Gymnopèdie | piece | [PDMX](https://musescore.com/score/6319492) (CC0) | step 5, D 1178 | 4-6 | model estimate; Romantic and later genres: model error about one level (section 1.4) | 65 |
| D | Satie, Gymnopédie 1 | piece | [PDMX](https://musescore.com/score/5534546) (CC0) | step 4, D 1138 | 4-6 | model estimate; Romantic and later genres: model error about one level (section 1.4) | 78 |
| D | Scarlatti, D. Scarlatti - Sonata D Major K. 335 | piece | [PDMX](https://musescore.com/score/5937495) (CC0) | step 4, D 1124 | 5-8 | counterpoint: the model reads Bach-style writing 2 to 4 levels low (section 1.4) | 208 |
| D | Scarlatti, D. Scarlatti - Sonata D Major K. 346 | piece | [PDMX](https://musescore.com/score/5910233) (CC0) | step 4, D 1124 | 5-8 | counterpoint: the model reads Bach-style writing 2 to 4 levels low (section 1.4) | 196 |
| D | Bach, BWV 936 Little Prelude in D major | piece | [PDMX](https://musescore.com/score/131306) (CC0) | step 5, D 1152 | 5-8 | counterpoint: the model reads Bach-style writing 2 to 4 levels low (section 1.4) | 96 |
| E | Bach, BWV 937 Little Prelude in E major | piece | [PDMX](https://musescore.com/score/131307) (CC0) | step 4, D 1116 | 5-8 | counterpoint: the model reads Bach-style writing 2 to 4 levels low (section 1.4) | 40 |
| E | Bach, BWV 817 French Suite VI Allemande | piece | [PDMX](https://musescore.com/score/130208) (CC0) | step 5, D 1192 | 5-8 | counterpoint: the model reads Bach-style writing 2 to 4 levels low (section 1.4) | 57 |
| E♭ | Chopin, Nocturnes Op.9 - Frédéric Chopin | piece | [PDMX](https://musescore.com/score/4971147) (CC0) | step 4, D 1119 | 4-6 | model estimate; Romantic and later genres: model error about one level (section 1.4) | 9 |
| E♭ | Czerny, Czerny - The Art Of Finger Dexterity (Op. 740) - No. 5 | étude | [PDMX](https://musescore.com/score/5982385) (CC0) | step 5, D 1156 | 6-8 | Op. 740 is titled Art of Finger Dexterity | 60 |
| F | Bach, BWV 794: Sinfonia VIII (A = 415 Hz) | piece | [PDMX](https://musescore.com/score/747276) (CC0) | step 4, D 1110 | 5-8 | counterpoint: the model reads Bach-style writing 2 to 4 levels low (section 1.4) | 23 |
| F | Bach, BWV 809 English Suite IV Allemande | piece | [PDMX](https://musescore.com/score/130388) (CC0) | step 4, D 1114 | 5-8 | counterpoint: the model reads Bach-style writing 2 to 4 levels low (section 1.4) | 49 |
| F | Chopin, Frédéric Chopin: Étude in F major Op.10 No.8 Sunshine | étude | [PDMX](https://musescore.com/score/6110403) (CC0) | step 4, D 1135 | 4-6 | model estimate; Romantic and later genres: model error about one level (section 1.4) | 96 |
| F | Bach, BWV 812 French Suite I Gigue | piece | [PDMX](https://musescore.com/score/130147) (CC0) | step 5, D 1169 | 5-8 | counterpoint: the model reads Bach-style writing 2 to 4 levels low (section 1.4) | 56 |
| F | Joplin, Solace | piece | [PDMX](https://musescore.com/score/2039191) (CC0) | step 5, D 1174 | 4-6 | model estimate; Romantic and later genres: model error about one level (section 1.4) | 64 |
| F | Liszt, Franz Liszt - Nocturne n3 Rêve d'Amour | piece | [PDMX](https://musescore.com/score/4467446) (CC0) | step 5, D 1173 | 4-6 | model estimate; Romantic and later genres: model error about one level (section 1.4) | 36 |
| G | Bach, BWV 884: The Well-tempered Clavier Book II - XV (A = 415 Hz) | piece | [PDMX](https://musescore.com/score/728246) (CC0) | step 4, D 1115 | 5-8 | counterpoint: the model reads Bach-style writing 2 to 4 levels low (section 1.4) | 169 |
| G | Bach, French Suite V: Gigue | piece | [PDMX](https://musescore.com/score/3499141) (PD) | step 4, D 1124 | 5-8 | counterpoint: the model reads Bach-style writing 2 to 4 levels low (section 1.4) | 116 |
| G | Lemoine, Lemoine: Études enfantines op. 37 no. 16 | étude | [PDMX](https://musescore.com/score/6228604) (CC0) | step 4, D 1134 | 4-6 | model estimate; Romantic and later genres: model error about one level (section 1.4) | 18 |
| G | Bach, BWV 796 Sinfonia X | piece | [PDMX](https://musescore.com/score/130033) (CC0) | step 5, D 1163 | 5-8 | counterpoint: the model reads Bach-style writing 2 to 4 levels low (section 1.4) | 33 |
| G | Czerny, Czerny - The Art Of Finger Dexterity (Op. 740) - No. 2 | étude | [PDMX](https://musescore.com/score/5982375) (CC0) | step 5, D 1158 | 6-8 | Op. 740 is titled Art of Finger Dexterity | 91 |
| a | Mozart, Török induló | piece | [PDMX](https://musescore.com/score/5301966) (CC0) | step 4, D 1126 | 5-8 | Classical movement: the model reads these low by up to 3 levels (section 1.4) | 70 |
| a | Rameau, Rameau Jean-Philippe Premier Livre de Pièces de Clavecin - 8. Gavotte | piece | [PDMX](https://musescore.com/score/5627576) (CC0) | step 4, D 1120 | 5-8 | counterpoint: the model reads Bach-style writing 2 to 4 levels low (section 1.4) | 67 |
| a | Bach, BWV 799 Sinfonia XIII | piece | [PDMX](https://musescore.com/score/130037) (CC0) | step 5, D 1159 | 5-8 | counterpoint: the model reads Bach-style writing 2 to 4 levels low (section 1.4) | 64 |
| a | Beethoven, Fur Elise | piece | [PDMX](https://musescore.com/score/5036717) (CC0) | step 5, D 1176 | 5-8 | Classical movement: the model reads these low by up to 3 levels (section 1.4) | 127 |
| c | Scarlatti, D. Scarlatti Sonata in C minor (K158) | piece | [PDMX](https://musescore.com/score/5909167) (CC0) | step 4, D 1137 | 5-8 | counterpoint: the model reads Bach-style writing 2 to 4 levels low (section 1.4) | 204 |
| d | Handel, Allegro (Fuga à 4) from Suite No 3 HWV 428 | piece | [PDMX](https://musescore.com/score/5702677) (CC0) | step 4, D 1142 | 5-8 | counterpoint: the model reads Bach-style writing 2 to 4 levels low (section 1.4) | 47 |
| d | Handel, Preludio | piece | [Mutopia](https://www.mutopiaproject.org/cgibin/piece-info.cgi?id=156) (PD) | step 4, D 1129 | 4-8 | Aylesford piece: counterpoint reads 2 to 4 levels low (section 1.4); siblings in the library sit at levels 1 to 3 | 22 |
| d | Scarlatti, Sonata in D Minor K.213 (The Lover) Domenico Scarlatti | piece | [PDMX](https://musescore.com/score/6362494) (CC0) | step 4, D 1125 | 5-8 | counterpoint: the model reads Bach-style writing 2 to 4 levels low (section 1.4) | 100 |
| d | Bach, BWV 940: Prelude in D minor (A = 415 Hz) | piece | [PDMX](https://musescore.com/score/804816) (CC0) | step 5, D 1152 | 5-8 | counterpoint: the model reads Bach-style writing 2 to 4 levels low (section 1.4) | 10 |
| e | Burgmuller, Agitato by Burgmuller | piece | [PDMX](https://musescore.com/score/402716) (CC0) | step 4, D 1137 | 4-6 | model estimate; Romantic and later genres: model error about one level (section 1.4) | 54 |
| e | Chopin, Frédéric Chopin - Prélude n4 Opus 28 en Mi mineur 'Suffocation' | piece | [PDMX](https://musescore.com/score/5621003) (CC0) | step 4, D 1117 | 4-6 | model estimate; Romantic and later genres: model error about one level (section 1.4) | 26 |
| e | Haydn, Haydn - Sonata in E minor Hob XVI/34 Movement I | piece | [PDMX](https://musescore.com/score/6112463) (CC0) | step 4, D 1136 | 5-8 | Classical movement: the model reads these low by up to 3 levels (section 1.4) | 254 |
| g | Bertini, Bertini Etude Op.29 No.3 in G Minor. | étude | [PDMX](https://musescore.com/score/6249393) (CC0) | step 4, D 1124 | 4-6 | model estimate; Romantic and later genres: model error about one level (section 1.4) | 30 |
| g | Handel, Handel Gigue Siebente Suite in g moll - HWV 432 | piece | [PDMX](https://musescore.com/score/5917090) (CC0) | step 4, D 1143 | 5-8 | counterpoint: the model reads Bach-style writing 2 to 4 levels low (section 1.4) | 42 |
| g | Rameau, J.P. Rameau Suite en Sol Les Sauvages | piece | [PDMX](https://musescore.com/score/5969465) (CC0) | step 4, D 1133 | 5-8 | counterpoint: the model reads Bach-style writing 2 to 4 levels low (section 1.4) | 80 |
| g | Bach, BWV 929 Little Prelude in G minor | piece | [PDMX](https://musescore.com/score/131314) (CC0) | step 5, D 1151 | 5-8 | counterpoint: the model reads Bach-style writing 2 to 4 levels low (section 1.4) | 32 |
| g | Handel, Handel - Passacaille Suite 7 - HWV 432 | piece | [PDMX](https://musescore.com/score/5912365) (CC0) | step 5, D 1171 | 5-8 | counterpoint: the model reads Bach-style writing 2 to 4 levels low (section 1.4) | 130 |

#### Level 6: existing and planned, by key and step

| Key | 1 | 2 | 3 | 4 | 5 | Steps covered |
|---|---|---|---|---|---|---|
| C | 2 | 1 | 2 | 1 (+1 ungraded) | · (+1 ungraded) | 4 |
| D♭ | · | · | · | · | · | 0 | **under 3**
| D | 2 | 1 | · (+1 ungraded) | 1 (+1 ungraded) | · (+1 ungraded) | 3 |
| E♭ | · | · | 2 (+2 ungraded) | · (+3 ungraded) | · +1 planned (+1 ungraded) | 2 | **under 3**
| E | · | · | · | 3 (+1 ungraded) | · | 1 | **under 3**
| F | 1 | · | 1 (+1 ungraded) | 1 (+3 ungraded) | · | 3 |
| F♯ | · | · | · | · | · +1 planned | 1 | **under 3**
| G | 5 | · | · | · (+2 ungraded) | 1 (+1 ungraded) | 2 | **under 3**
| A♭ | · | · | · | · (+1 ungraded) | · | 0 | **under 3**
| A | 2 | · | 1 | · (+3 ungraded) | 1 | 3 |
| B♭ | 2 | · | · (+1 ungraded) | · (+3 ungraded) | 1 | 2 | **under 3**
| B | · | · | · | · | · | 0 | **under 3**
| c | 1 | 1 | 1 (+1 ungraded) | · (+3 ungraded) | · | 3 |
| c♯ | · | · | · | · | · | 0 | **under 3**
| d | · | · | · | 1 (+4 ungraded) | · | 1 | **under 3**
| e♭ | · | · | · | · | 1 | 1 | **under 3**
| e | 1 | · | 1 | · (+4 ungraded) | · (+1 ungraded) | 2 | **under 3**
| f | · | · | · (+1 ungraded) | · (+1 ungraded) | 2 (+3 ungraded) | 1 | **under 3**
| f♯ | · | · | · | · | · | 0 | **under 3**
| g | 1 | · | 1 (+1 ungraded) | · (+5 ungraded) | 1 (+3 ungraded) | 3 |
| g♯ | · | · | · | · | · | 0 | **under 3**
| a | 2 | 1 | · +1 planned (+1 ungraded) | · (+3 ungraded) | · (+1 ungraded) | 3 |
| b♭ | · | · | · | · | · | 0 | **under 3**
| b | · | · | 1 | · (+1 ungraded) | 1 (+1 ungraded) | 2 | **under 3**

Proposed for Level 6 (3):

| Key | Step | Piece | Kind | Source (licence) | Level evidence (checked label) | D(1) | Bars | Uploads of the work |
|---|---|---|---|---|---|---|---|---|
| E♭ | 5 | Grieg, Arietta from Lyric Pieces. Op. 12 No. 1 by Edvard Grieg | piece | [PDMX](https://musescore.com/score/5595942) (CC0) | [Henle HN 1636 level 4: Lyric Pieces Op. 12 No. 1](https://www.henle.de/Complete-Lyric-Pieces/HN-1636) | 1292 | 23 | 1 |
| F♯ | 5 | Bach, BWV 858 - Prelude | piece | [PDMX](https://musescore.com/score/5830763) (CC0) | [Henle HN 14 level 4: WTC I Prelude BWV 858](https://www.henle.de/The-Well-Tempered-Clavier-Part-I-BWV-846-869/HN-14) | 1290 | 30 | 1 |
| a | 3 | Schumann, Schumann - Album for the Young Op. 68 No. 12 Santa Claus | piece | [PDMX](https://musescore.com/score/5934183) (CC0) | [Henle HN 45 level 4: Album for the Young Op. 68 No. 12](https://www.henle.de/Album-for-the-Young-op.-68/HN-45) | 1206 | 112 | 1 |

Ungraded works at Level 6 (model estimate, 61; not counted as covering a step):

| Key | Work | Kind | Source (licence) | Model estimate (step, D) | Level range | Why this range | Bars |
|---|---|---|---|---|---|---|---|
| A | Bach, BWV 864: The Well-tempered Clavier Book I - XIX (A = 415 Hz) | piece | [PDMX](https://musescore.com/score/723621) (CC0) | step 4, D 1256 | 6-8 | counterpoint: the model reads Bach-style writing 2 to 4 levels low (section 1.4) | 79 |
| A | Chopin, Valse de Chopin en La majeur / Chopin Waltz but in A Major | piece | [PDMX](https://musescore.com/score/6158563) (CC0) | step 4, D 1242 | 5-7 | model estimate; Romantic and later genres: model error about one level (section 1.4) | 81 |
| A | Scarlatti, Scarlatti Sonata K 208 | piece | [PDMX](https://musescore.com/score/5894834) (CC0) | step 4, D 1220 | 6-8 | counterpoint: the model reads Bach-style writing 2 to 4 levels low (section 1.4) | 50 |
| A♭ | Bach, BWV 862: The Well-tempered Clavier Book I - XVII (A = 415 Hz) | piece | [PDMX](https://musescore.com/score/723176) (CC0) | step 4, D 1261 | 6-8 | counterpoint: the model reads Bach-style writing 2 to 4 levels low (section 1.4) | 79 |
| B♭ | Bertini, Bertini Etude Op.29 No.4 in B-flat major | étude | [PDMX](https://musescore.com/score/6249403) (CC0) | step 3, D 1197 | 5-7 | model estimate; Romantic and later genres: model error about one level (section 1.4) | 43 |
| B♭ | Bach, BWV 800: Sinfonia XIV (A = 415 Hz) | piece | [PDMX](https://musescore.com/score/752261) (CC0) | step 4, D 1225 | 6-8 | counterpoint: the model reads Bach-style writing 2 to 4 levels low (section 1.4) | 24 |
| B♭ | Bach, BWV 885: The Well-tempered Clavier Book II - XVI (A = 415 Hz) | piece | [PDMX](https://musescore.com/score/728296) (CC0) | step 4, D 1231 | 6-8 | counterpoint: the model reads Bach-style writing 2 to 4 levels low (section 1.4) | 105 |
| B♭ | Bach, BWV 890: The Well-tempered Clavier Book II - XXI (A = 415 Hz) | piece | [PDMX](https://musescore.com/score/728611) (CC0) | step 4, D 1213 | 6-8 | counterpoint: the model reads Bach-style writing 2 to 4 levels low (section 1.4) | 268 |
| C | Chopin, Valse N 17 op. KKIVb11 | piece | [PDMX](https://musescore.com/score/3560366) (PD) | step 4, D 1239 | 5-7 | model estimate; Romantic and later genres: model error about one level (section 1.4) | 81 |
| C | Bach, BWV 889: The Well-tempered Clavier Book II - XX (A = 415 Hz) | piece | [PDMX](https://musescore.com/score/728606) (CC0) | step 5, D 1281 | 6-8 | counterpoint: the model reads Bach-style writing 2 to 4 levels low (section 1.4) | 93 |
| D | Bach, BWV 789: Sinfonia III (A = 415 Hz) | piece | [PDMX](https://musescore.com/score/743881) (CC0) | step 3, D 1198 | 6-8 | counterpoint: the model reads Bach-style writing 2 to 4 levels low (section 1.4) | 25 |
| D | Mozart, Mozart - Piano Sonata No. 18 in D: Allegretto | piece | [PDMX](https://musescore.com/score/5911457) (CC0) | step 4, D 1255 | 6-8 | Classical movement: the model reads these low by up to 3 levels (section 1.4) | 189 |
| D | Czerny, Czerny - The Art Of Finger Dexterity (Op. 740) - No. 3 | étude | [PDMX](https://musescore.com/score/5982378) (CC0) | step 5, D 1270 | 6-8 | Op. 740 is titled Art of Finger Dexterity | 98 |
| E | Chopin, Frédéric Chopin: Étude in E major Op.10 No.3 Tristesse | étude | [PDMX](https://musescore.com/score/6075555) (CC0) | step 4, D 1262 | 5-7 | model estimate; Romantic and later genres: model error about one level (section 1.4) | 78 |
| E♭ | Beethoven, Piano Sonata No. 26 Movement 1 (Beethoven) | piece | [PDMX](https://musescore.com/score/2367891) (PD) | step 3, D 1208 | 6-8 | Classical movement: the model reads these low by up to 3 levels (section 1.4) | 307 |
| E♭ | Field, John Field - Nocturne in E flat major Molto moderato | piece | [PDMX](https://musescore.com/score/5685852) (CC0) | step 3, D 1202 | 5-7 | model estimate; Romantic and later genres: model error about one level (section 1.4) | 67 |
| E♭ | Bach, BWV 791: Sinfonia V (A = 415 Hz) | piece | [PDMX](https://musescore.com/score/743891) (CC0) | step 4, D 1242 | 6-8 | counterpoint: the model reads Bach-style writing 2 to 4 levels low (section 1.4) | 38 |
| E♭ | Bach, BWV 852: The Well-tempered Clavier Book I - VII (A = 415 Hz) - Haprsichord sound | piece | [PDMX](https://musescore.com/score/1179606) (CC0) | step 4, D 1235 | 6-8 | counterpoint: the model reads Bach-style writing 2 to 4 levels low (section 1.4) | 108 |
| E♭ | Scarlatti, D. Scarlatti - Sonata Eb Major K. 306 | piece | [PDMX](https://musescore.com/score/5911435) (CC0) | step 4, D 1240 | 6-8 | counterpoint: the model reads Bach-style writing 2 to 4 levels low (section 1.4) | 220 |
| E♭ | Chopin, Frédéric Chopin: Étude in E-flat major Op.10 No.11 Arpeggio | étude | [PDMX](https://musescore.com/score/6043049) (CC0) | step 5, D 1276 | 5-7 | model estimate; Romantic and later genres: model error about one level (section 1.4) | 55 |
| F | Bach, BWV 880: The Well-tempered Clavier Book II - XI (A = 415 Hz) | piece | [PDMX](https://musescore.com/score/726106) (CC0) | step 3, D 1204 | 6-8 | counterpoint: the model reads Bach-style writing 2 to 4 levels low (section 1.4) | 172 |
| F | Debussy, Debussy - Suite Bergamasque - I. Prelude | piece | [PDMX](https://musescore.com/score/4794865) (CC0) | step 4, D 1220 | 5-7 | model estimate; Romantic and later genres: model error about one level (section 1.4) | 89 |
| F | Debussy, I. Prélude | piece | [PDMX](https://musescore.com/score/1395801) (CC0) | step 4, D 1220 | 5-7 | model estimate; Romantic and later genres: model error about one level (section 1.4) | 89 |
| F | Debussy, Rêverie :Debussy | piece | [PDMX](https://musescore.com/score/770446) (PD) | step 4, D 1231 | 5-7 | model estimate; Romantic and later genres: model error about one level (section 1.4) | 101 |
| G | Debussy, Claude Debussy Hommage à Haydn | piece | [PDMX](https://musescore.com/score/6147545) (CC0) | step 4, D 1245 | 5-7 | model estimate; Romantic and later genres: model error about one level (section 1.4) | 119 |
| G | Rameau, J.P. Rameau Suite en Sol Menuet I et II | piece | [PDMX](https://musescore.com/score/5967817) (CC0) | step 4, D 1221 | 6-8 | counterpoint: the model reads Bach-style writing 2 to 4 levels low (section 1.4) | 96 |
| G | Bach, BWV 860: The Well-tempered Clavier Book I - XV (A = 415 Hz) | piece | [PDMX](https://musescore.com/score/721946) (CC0) | step 5, D 1276 | 6-8 | counterpoint: the model reads Bach-style writing 2 to 4 levels low (section 1.4) | 106 |
| a | Satie, Erik Satie - Gnossienne No.3 | piece | [PDMX](https://musescore.com/score/3138556) (CC0) | step 3, D 1201 | 5-7 | model estimate; Romantic and later genres: model error about one level (section 1.4) | 54 |
| a | Bach, BWV 944: Fantasia and Fugue in A minor | piece | [PDMX](https://musescore.com/score/2175836) (CC0) | step 4, D 1241 | 6-8 | counterpoint: the model reads Bach-style writing 2 to 4 levels low (section 1.4) | 209 |
| a | Chopin, Chopin Fugue in A minor; B.144 | piece | [PDMX](https://musescore.com/score/3201791) (CC0) | step 4, D 1211 | 5-7 | model estimate; Romantic and later genres: model error about one level (section 1.4) | 70 |
| a | Lemoine, Lemoine: Études enfantines op. 37 no. 38 | étude | [PDMX](https://musescore.com/score/6373045) (CC0) | step 4, D 1220 | 5-7 | model estimate; Romantic and later genres: model error about one level (section 1.4) | 56 |
| a | Brahms, Intermezzo Op. 116 No. 2 (Johannes Brahms) | piece | [PDMX](https://musescore.com/score/6367778) (CC0) | step 5, D 1271 | 5-7 | model estimate; Romantic and later genres: model error about one level (section 1.4) | 85 |
| b | Scarlatti, Scarlatti D. Keyboard Sonata in B minor K.87 | piece | [PDMX](https://musescore.com/score/4891183) (CC0) | step 4, D 1268 | 6-8 | counterpoint: the model reads Bach-style writing 2 to 4 levels low (section 1.4) | 140 |
| b | Scarlatti, Sonate en si mineur - K27 - Domenico Scarlatti | piece | [PDMX](https://musescore.com/score/2180221) (CC0) | step 5, D 1283 | 6-8 | counterpoint: the model reads Bach-style writing 2 to 4 levels low (section 1.4) | 138 |
| c | Lemoine, Lemoine: Études enfantines op. 37 no. 43 | étude | [PDMX](https://musescore.com/score/6390198) (CC0) | step 3, D 1196 | 5-7 | model estimate; Romantic and later genres: model error about one level (section 1.4) | 36 |
| c | Bach, BWV 788 Sinfonia II | piece | [PDMX](https://musescore.com/score/130024) (CC0) | step 4, D 1243 | 6-8 | counterpoint: the model reads Bach-style writing 2 to 4 levels low (section 1.4) | 32 |
| c | Chopin, F. Chopin - Mazurka in C Minor Op. 30: No. 1 | piece | [PDMX](https://musescore.com/score/6200435) (CC0) | step 4, D 1224 | 5-7 | model estimate; Romantic and later genres: model error about one level (section 1.4) | 54 |
| c | Scarlatti, Scarlatti - Fugue (Sonata) in C minor K58 L158 | piece | [PDMX](https://musescore.com/score/6119720) (CC0) | step 4, D 1220 | 6-8 | counterpoint: the model reads Bach-style writing 2 to 4 levels low (section 1.4) | 58 |
| d | Alkan, Alkan- Character Piece No. 10 | piece | [PDMX](https://musescore.com/score/2567431) (PD) | step 4, D 1221 | 5-7 | model estimate; Romantic and later genres: model error about one level (section 1.4) | 52 |
| d | Bach, BWV 790: Sinfonia IV (A = 415 Hz) | piece | [PDMX](https://musescore.com/score/743886) (CC0) | step 4, D 1254 | 6-8 | counterpoint: the model reads Bach-style writing 2 to 4 levels low (section 1.4) | 23 |
| d | Lyadov, Anatoliy Lyadov - Prelude Op. 40 No 3 | piece | [PDMX](https://musescore.com/score/5827322) (CC0) | step 4, D 1259 | 5-7 | model estimate; Romantic and later genres: model error about one level (section 1.4) | 23 |
| d | Scarlatti, Domenico Scarlatti - Sonata K. 138 | piece | [PDMX](https://musescore.com/score/5123126) (CC0) | step 4, D 1218 | 6-8 | counterpoint: the model reads Bach-style writing 2 to 4 levels low (section 1.4) | 246 |
| e | Bach, BWV 810 English Suite V Prelude | piece | [PDMX](https://musescore.com/score/130412) (CC0) | step 4, D 1245 | 6-8 | counterpoint: the model reads Bach-style writing 2 to 4 levels low (section 1.4) | 156 |
| e | Beethoven, Sonata No. 27 (1st Movement: Mit Lebhaftigkeit) (Op. 90) | piece | [Mutopia](https://www.mutopiaproject.org/cgibin/piece-info.cgi?id=906) (PD) | step 4, D 1227 | 6-8 | Classical sonata movement: the model reads these low by up to 3 levels (section 1.4); Henle puts early sonata movements at levels 3 to 4 (app 5 to 6) | 246 |
| e | Lemoine, Lemoine: Études enfantines op. 37 no. 34 | étude | [PDMX](https://musescore.com/score/6351684) (CC0) | step 4, D 1244 | 5-7 | model estimate; Romantic and later genres: model error about one level (section 1.4) | 76 |
| e | Scarlatti, Domenico Scarlatti - Sonata K. 98 | piece | [PDMX](https://musescore.com/score/5123119) (CC0) | step 4, D 1211 | 6-8 | counterpoint: the model reads Bach-style writing 2 to 4 levels low (section 1.4) | 226 |
| e | Chopin, Prélude Opus 28 No. 4 in E Minor | piece | [PDMX](https://musescore.com/score/6113583) (CC0) | step 5, D 1280 | 5-7 | model estimate; Romantic and later genres: model error about one level (section 1.4) | 26 |
| f | Scarlatti, Sonata in F minor K.466 | piece | [PDMX](https://musescore.com/score/6218482) (CC0) | step 3, D 1209 | 6-8 | counterpoint: the model reads Bach-style writing 2 to 4 levels low (section 1.4) | 152 |
| f | Beethoven, Sonata No. 6 (2nd Movement: Allegretto) (Op. 10, No. 2) | piece | [Mutopia](https://www.mutopiaproject.org/cgibin/piece-info.cgi?id=993) (PD) | step 4, D 1252 | 6-8 | Classical sonata movement: the model reads these low by up to 3 levels (section 1.4); Henle puts early sonata movements at levels 3 to 4 (app 5 to 6) | 210 |
| f | Beethoven, Prelude Op. WoO 55 (WoO 55) | piece | [Mutopia](https://www.mutopiaproject.org/cgibin/piece-info.cgi?id=939) (PD) | step 5, D 1277 | 6-8 | Classical sonata movement: the model reads these low by up to 3 levels (section 1.4); Henle puts early sonata movements at levels 3 to 4 (app 5 to 6) | 48 |
| f | Beethoven, Sonata No. 1 (3rd Movement: Allegretto) (Op. 2, No. 1) | piece | [Mutopia](https://www.mutopiaproject.org/cgibin/piece-info.cgi?id=1276) (PD) | step 5, D 1283 | 6-8 | Classical sonata movement: the model reads these low by up to 3 levels (section 1.4); Henle puts early sonata movements at levels 3 to 4 (app 5 to 6) | 149 |
| f | Beethoven, Sonata No. 1 (4th Movement: Prestissimo) (Op. 2, No. 1) | piece | [Mutopia](https://www.mutopiaproject.org/cgibin/piece-info.cgi?id=1277) (PD) | step 5, D 1280 | 6-8 | Classical sonata movement: the model reads these low by up to 3 levels (section 1.4); Henle puts early sonata movements at levels 3 to 4 (app 5 to 6) | 392 |
| g | Rameau, J.P. Rameau Suite en Sol L'Indifférente | piece | [PDMX](https://musescore.com/score/5966202) (CC0) | step 3, D 1195 | 6-8 | counterpoint: the model reads Bach-style writing 2 to 4 levels low (section 1.4) | 52 |
| g | Bach, BWV 930 Little Prelude in G minor | piece | [PDMX](https://musescore.com/score/131315) (CC0) | step 4, D 1240 | 6-8 | counterpoint: the model reads Bach-style writing 2 to 4 levels low (section 1.4) | 84 |
| g | Couperin, L'Auguste François Couperin | piece | [PDMX](https://musescore.com/score/5635537) (CC0) | step 4, D 1212 | 6-8 | counterpoint: the model reads Bach-style writing 2 to 4 levels low (section 1.4) | 37 |
| g | Czerny, Czerny: Etude in G minor Op. 740 no. 50 | étude | [PDMX](https://musescore.com/score/6028645) (CC0) | step 4, D 1250 | 6-8 | Op. 740 is titled Art of Finger Dexterity | 79 |
| g | Handel, Handel - Fugue No 1 in G minor HMV 605 | piece | [PDMX](https://musescore.com/score/6117279) (CC0) | step 4, D 1218 | 6-8 | counterpoint: the model reads Bach-style writing 2 to 4 levels low (section 1.4) | 70 |
| g | Scarlatti, Scarlaltti 36 | piece | [PDMX](https://musescore.com/score/2715181) (PD) | step 4, D 1264 | 6-8 | counterpoint: the model reads Bach-style writing 2 to 4 levels low (section 1.4) | 152 |
| g | Bach, BWV 797 Sinfonia XI | piece | [PDMX](https://musescore.com/score/130034) (CC0) | step 5, D 1275 | 6-8 | counterpoint: the model reads Bach-style writing 2 to 4 levels low (section 1.4) | 72 |
| g | Scarlatti, Domenico Scarlatti - Sonata K. 111 | piece | [PDMX](https://musescore.com/score/5123125) (CC0) | step 5, D 1276 | 6-8 | counterpoint: the model reads Bach-style writing 2 to 4 levels low (section 1.4) | 110 |
| g | Telemann, Telemann's Enharmonic Modulation | piece | [PDMX](https://musescore.com/score/5970868) (CC0) | step 5, D 1283 | 6-8 | counterpoint: the model reads Bach-style writing 2 to 4 levels low (section 1.4) | 11 |

#### Level 7: existing and planned, by key and step

| Key | 1 | 2 | 3 | 4 | 5 | Steps covered |
|---|---|---|---|---|---|---|
| C | · +1 planned | · +1 planned | · | · | 1 (+3 ungraded) | 3 |
| D♭ | · | · | · | · | 2 (+1 ungraded) | 1 | **under 3**
| D | · +1 planned | · +1 planned | 1 | · | · (+3 ungraded) | 3 |
| E♭ | · | · | · +1 planned | · | · +1 planned (+2 ungraded) | 2 | **under 3**
| E | · | · | · +1 planned | · | 1 (+4 ungraded) | 2 | **under 3**
| F | 1 | 1 | · | · +1 planned (+1 ungraded) | · (+1 ungraded) | 3 |
| F♯ | · | · | · | · | · +1 planned (+2 ungraded) | 1 | **under 3**
| G | 3 | · | 1 | 2 | 1 | 4 |
| A♭ | · | · | · | · | 1 (+2 ungraded) | 1 | **under 3**
| A | 1 | · | · +1 planned | · (+1 ungraded) | · (+5 ungraded) | 2 | **under 3**
| B♭ | · | 1 | 2 | 1 | 2 (+1 ungraded) | 4 |
| B | · | · | · | 1 | · +1 planned | 2 | **under 3**
| c | · | 1 | · | · | · (+3 ungraded) | 1 | **under 3**
| c♯ | · | · | · | · | · (+3 ungraded) | 0 | **under 3**
| d | 1 | 1 | · +1 planned | · | · (+3 ungraded) | 3 |
| e♭ | · | · | · | · | · | 0 | **under 3**
| e | 1 | · | · +1 planned | 1 | · | 3 |
| f | · | · | · | · (+1 ungraded) | · +1 planned (+5 ungraded) | 1 | **under 3**
| f♯ | · | · | · | · | · +1 planned | 1 | **under 3**
| g | · | · | · | · | · | 0 | **under 3**
| g♯ | · | · | · | · | · +1 planned | 1 | **under 3**
| a | 1 | 2 | · | 1 | · (+2 ungraded) | 3 |
| b♭ | · | · | · | · | · +1 planned | 1 | **under 3**
| b | · | 1 | · +1 planned | 1 | · (+2 ungraded) | 3 |

Proposed for Level 7 (18):

| Key | Step | Piece | Kind | Source (licence) | Level evidence (checked label) | D(1) | Bars | Uploads of the work |
|---|---|---|---|---|---|---|---|---|
| A | 3 | Bach, BWV 798: Sinfonia XII (A = 415 Hz) | piece | [PDMX](https://musescore.com/score/752251) (CC0) | [Henle HN 1589 level 5: Sinfonia 12](https://www.henle.de/Inventions-and-Sinfonias/HN-1589) | 1217 | 31 | 2 |
| B | 5 | Bach, BWV 868 The Well-Tempered Clavier Part I Fuga XXIII | piece | [PDMX](https://musescore.com/score/130886) (CC0) | [Henle HN 14 level 5: WTC I Fugue BWV 868](https://www.henle.de/The-Well-Tempered-Clavier-Part-I-BWV-846-869/HN-14) | 1377 | 34 | 1 |
| C | 1 | Mendelssohn, Song without Words Op. 102 No. 3 | piece | [Mutopia](https://www.mutopiaproject.org/ftp/Mendelssohn-BartholdyF/O102/SongWW_opus102no3) (PD) | [Henle HN 1669 (appendix) level 5: Song without Words Op. 102 No. 3](https://www.henle.de/Piano-works-Volume-III-Songs-without-Words/HN-1669) | 1118 | 95 | 1 |
| C | 2 | Bach, Bach: Fugue in C major BWV 870 | piece | [PDMX](https://musescore.com/score/6234562) (CC0) | [Henle HN 16 level 5: WTC II Fugue BWV 870](https://www.henle.de/The-Well-Tempered-Clavier-Part-II-BWV-870-893/HN-16) | 1142 | 83 | 2 |
| D | 1 | Bach, BWV 850 The Well-Tempered Clavier Part I Fuga V | piece | [PDMX](https://musescore.com/score/130838) (CC0) | [Henle HN 14 level 5: WTC I Fugue BWV 850](https://www.henle.de/The-Well-Tempered-Clavier-Part-I-BWV-846-869/HN-14) | 1125 | 27 | 1 |
| D | 2 | Bach, J.S. Bach Sinfonia No. 3 in D Major (3-part Invention) | piece | [PDMX](https://musescore.com/score/4863284) (CC0) | [Henle HN 1589 level 5: Sinfonia 3](https://www.henle.de/Inventions-and-Sinfonias/HN-1589) | 1176 | 25 | 4 |
| E | 3 | Schumann, Schumann - Album for the Young Op. 68 No. 13 May Lovely May | piece | [PDMX](https://musescore.com/score/5935743) (CC0) | [Henle HN 45 level 5: Album for the Young Op. 68 No. 13](https://www.henle.de/Album-for-the-Young-op.-68/HN-45) | 1188 | 54 | 1 |
| E♭ | 3 | Bach, J.S. Bach Sinfonia No. 5 in E flat Major (3-part Invention) | piece | [PDMX](https://musescore.com/score/6407904) (CC0) | [Henle HN 1589 level 5: Sinfonia 5](https://www.henle.de/Inventions-and-Sinfonias/HN-1589) | 1204 | 38 | 3 |
| E♭ | 5 | Mendelssohn, Songs without Words No.7 Op.30 No.1 | piece | [PDMX](https://musescore.com/score/5911734) (CC0) | [Henle HN 1669 level 5: Song without Words Op. 30 No. 1](https://www.henle.de/Piano-works-Volume-III-Songs-without-Words/HN-1669) | 1563 | 68 | 1 |
| F | 4 | Mendelssohn, Song without Words Op. 85 No. 1 | piece | [Mutopia](https://www.mutopiaproject.org/ftp/Mendelssohn-BartholdyF/O85/LiederOhneWorte_-_Op85_No1) (PD) | [Henle HN 1669 (appendix) level 5: Song without Words Op. 85 No. 1](https://www.henle.de/Piano-works-Volume-III-Songs-without-Words/HN-1669) | 1273 | 50 | 1 |
| F♯ | 5 | Bach, BWV 858 The Well-Tempered Clavier Part I Fuga XIII | piece | [PDMX](https://musescore.com/score/130865) (CC0) | [Henle HN 14 level 5: WTC I Fugue BWV 858](https://www.henle.de/The-Well-Tempered-Clavier-Part-I-BWV-846-869/HN-14) | 1338 | 35 | 1 |
| b | 3 | Bach, Bach Sinfonia 15 BWV 801 in B minor | piece | [PDMX](https://musescore.com/score/5509058) (CC0) | [Henle HN 1589 level 5: Sinfonia 15](https://www.henle.de/Inventions-and-Sinfonias/HN-1589) | 1189 | 38 | 3 |
| b♭ | 5 | Bach, BWV 867 The Well-Tempered Clavier Part I Fuga XXII | piece | [PDMX](https://musescore.com/score/130883) (CC0) | [Henle HN 14 level 5: WTC I Fugue BWV 867](https://www.henle.de/The-Well-Tempered-Clavier-Part-I-BWV-846-869/HN-14) | 1364 | 75 | 1 |
| d | 3 | Bach, J.S. Bach Sinfonia No. 4 in D Minor (3-part Invention) | piece | [PDMX](https://musescore.com/score/6407858) (CC0) | [Henle HN 1589 level 5: Sinfonia 4](https://www.henle.de/Inventions-and-Sinfonias/HN-1589) | 1189 | 23 | 3 |
| e | 3 | Bach, BWV 793: Sinfonia VII (A = 415 Hz) | piece | [PDMX](https://musescore.com/score/747266) (CC0) | [Henle HN 1589 level 5: Sinfonia 7](https://www.henle.de/Inventions-and-Sinfonias/HN-1589) | 1227 | 44 | 2 |
| f | 5 | Bach, BWV 795 Sinfonia IX | piece | [PDMX](https://musescore.com/score/130032) (CC0) | [Henle HN 1589 level 5: Sinfonia 9](https://www.henle.de/Inventions-and-Sinfonias/HN-1589) | 1376 | 35 | 2 |
| f♯ | 5 | Bach, BWV 859 The Well-Tempered Clavier Part I Fuga XIV | piece | [PDMX](https://musescore.com/score/130867) (CC0) | [Henle HN 14 level 5: WTC I Fugue BWV 859](https://www.henle.de/The-Well-Tempered-Clavier-Part-I-BWV-846-869/HN-14) | 1307 | 40 | 1 |
| g♯ | 5 | Bach, BWV 863 The Well-Tempered Clavier Part I Fuga XVIII | piece | [PDMX](https://musescore.com/score/130875) (CC0) | [Henle HN 14 level 5: WTC I Fugue BWV 863](https://www.henle.de/The-Well-Tempered-Clavier-Part-I-BWV-846-869/HN-14) | 1424 | 41 | 1 |

Ungraded works at Level 7 (model estimate, 45; not counted as covering a step):

| Key | Work | Kind | Source (licence) | Model estimate (step, D) | Level range | Why this range | Bars |
|---|---|---|---|---|---|---|---|
| A | Schubert, Schubert - Sonata in A Op.120 D.664 Movement I | piece | [PDMX](https://musescore.com/score/6114669) (CC0) | step 4, D 1285 | 6-8 | model estimate; Romantic and later genres: model error about one level (section 1.4) | 264 |
| A | Bach, BWV 888: The Well-tempered Clavier Book II - XIX (A = 415 Hz) | piece | [PDMX](https://musescore.com/score/728591) (CC0) | step 5, D 1308 | 7-8 | counterpoint: the model reads Bach-style writing 2 to 4 levels low (section 1.4) | 63 |
| A | Debussy, Children's Corner - The Little Shepherd | piece | [PDMX](https://musescore.com/score/29517) (CC0) | step 5, D 1362 | 6-8 | model estimate; Romantic and later genres: model error about one level (section 1.4) | 31 |
| A | Debussy, Mazurka Claude Debussy | piece | [PDMX](https://musescore.com/score/5699433) (CC0) | step 5, D 1302 | 6-8 | model estimate; Romantic and later genres: model error about one level (section 1.4) | 138 |
| A | Mozart, Mozart - Piano Sonata No. 18 in D: Adagio | piece | [PDMX](https://musescore.com/score/5911448) (CC0) | step 5, D 1303 | 7-8 | Classical movement: the model reads these low by up to 3 levels (section 1.4) | 67 |
| A | Schubert, Five German Dances Landler | piece | [PDMX](https://musescore.com/score/1104476) (CC0) | step 5, D 1311 | 6-8 | model estimate; Romantic and later genres: model error about one level (section 1.4) | 177 |
| A♭ | Bach, BWV 886: The Well-tempered Clavier Book II - XVII (A = 415 Hz) | piece | [PDMX](https://musescore.com/score/728301) (CC0) | step 5, D 1367 | 7-8 | counterpoint: the model reads Bach-style writing 2 to 4 levels low (section 1.4) | 127 |
| A♭ | Beethoven, Adagio cantabile | piece | [PDMX](https://musescore.com/score/46274) (CC0) | step 5, D 1374 | 7-8 | Classical movement: the model reads these low by up to 3 levels (section 1.4) | 73 |
| B♭ | Joplin, Scott Joplin - Pineapple Rag | piece | [PDMX](https://musescore.com/score/332671) (PD) | step 5, D 1350 | 6-8 | model estimate; Romantic and later genres: model error about one level (section 1.4) | 146 |
| C | Czerny, Czerny Carl. Etude from op. 335 | étude | [PDMX](https://musescore.com/score/5586556) (CC0) | step 5, D 1305 | 6-8 | model estimate; Romantic and later genres: model error about one level (section 1.4) | 48 |
| C | Czerny, Die Schule der linken Hand Op.399 No.1 | piece | [PDMX](https://musescore.com/score/6184792) (CC0) | step 5, D 1351 | 6-8 | model estimate; Romantic and later genres: model error about one level (section 1.4) | 113 |
| C | Mozart, Ah vous dirai-je maman Variation II | piece | [PDMX](https://musescore.com/score/2540806) (PD) | step 5, D 1316 | 7-8 | Classical movement: the model reads these low by up to 3 levels (section 1.4) | 48 |
| D | Brahms, Brahms - Ballade Op 10 No 2 | étude | [PDMX](https://musescore.com/score/6349938) (CC0) | step 5, D 1360 | 6-8 | model estimate; Romantic and later genres: model error about one level (section 1.4) | 150 |
| D | Scarlatti, D. Scarlatti Sonata in D major (K160) | piece | [PDMX](https://musescore.com/score/5911105) (CC0) | step 5, D 1311 | 7-8 | counterpoint: the model reads Bach-style writing 2 to 4 levels low (section 1.4) | 136 |
| D | Scarlatti, D. Scarlatti Sonata in D major (K161) | piece | [PDMX](https://musescore.com/score/5911308) (CC0) | step 5, D 1295 | 7-8 | counterpoint: the model reads Bach-style writing 2 to 4 levels low (section 1.4) | 190 |
| D♭ | Chopin, F. Chopin - Mazurka in D-Flat Major Op. 30: No. 3 | piece | [PDMX](https://musescore.com/score/6203251) (CC0) | step 5, D 1369 | 6-8 | model estimate; Romantic and later genres: model error about one level (section 1.4) | 111 |
| E | Bach, BWV 792 Sinfonia VI | piece | [PDMX](https://musescore.com/score/130028) (CC0) | step 5, D 1301 | 7-8 | counterpoint: the model reads Bach-style writing 2 to 4 levels low (section 1.4) | 41 |
| E | Brahms, Intermezzo (E Major) Op. 116 No. 4 | piece | [PDMX](https://musescore.com/score/4793044) (CC0) | step 5, D 1327 | 6-8 | model estimate; Romantic and later genres: model error about one level (section 1.4) | 72 |
| E | Debussy, Arabesque N1 | piece | [PDMX](https://musescore.com/score/5976460) (CC0) | step 5, D 1327 | 6-8 | model estimate; Romantic and later genres: model error about one level (section 1.4) | 107 |
| E | Debussy, Debussy Première Arabesque L. 66 No. 1 | piece | [PDMX](https://musescore.com/score/5077352) (CC0) | step 5, D 1333 | 6-8 | model estimate; Romantic and later genres: model error about one level (section 1.4) | 107 |
| E♭ | Field, John Field Nocturne No. 11 | piece | [PDMX](https://musescore.com/score/5899996) (CC0) | step 5, D 1325 | 6-8 | model estimate; Romantic and later genres: model error about one level (section 1.4) | 128 |
| E♭ | Schumann, Robert-Schumann-Album-fuer-die-Jugend-Nr-35-Mignon | piece | [PDMX](https://musescore.com/score/5842187) (CC0) | step 5, D 1368 | 6-8 | model estimate; Romantic and later genres: model error about one level (section 1.4) | 61 |
| F | Beethoven, Sonata No. 6 (1st Movement: Allegro) (Op. 10, No. 2) | piece | [Mutopia](https://www.mutopiaproject.org/cgibin/piece-info.cgi?id=992) (PD) | step 4, D 1286 | 7-8 | Classical sonata movement: the model reads these low by up to 3 levels (section 1.4); Henle puts early sonata movements at levels 3 to 4 (app 5 to 6) | 406 |
| F | Beethoven, Sonata No. 6 (3rd Movement: Presto) (Op. 10, No. 2) | piece | [Mutopia](https://www.mutopiaproject.org/cgibin/piece-info.cgi?id=994) (PD) | step 5, D 1364 | 7-8 | Classical sonata movement: the model reads these low by up to 3 levels (section 1.4); Henle puts early sonata movements at levels 3 to 4 (app 5 to 6) | 301 |
| F♯ | Beethoven, Sonata No. 24 (1st Movement: Adagio cantabile) (Op. 78) | piece | [Mutopia](https://www.mutopiaproject.org/cgibin/piece-info.cgi?id=1137) (PD) | step 5, D 1306 | 7-8 | Classical sonata movement: the model reads these low by up to 3 levels (section 1.4); Henle puts early sonata movements at levels 3 to 4 (app 5 to 6) | 207 |
| F♯ | Debussy, Debussy - La fille aux cheveux de lin | piece | [PDMX](https://musescore.com/score/5125937) (CC0) | step 5, D 1373 | 6-8 | model estimate; Romantic and later genres: model error about one level (section 1.4) | 39 |
| a | Czerny, Czerny - The Art Of Finger Dexterity (Op. 740) - No. 8 | étude | [PDMX](https://musescore.com/score/5982433) (CC0) | step 5, D 1344 | 6-8 | Op. 740 is titled Art of Finger Dexterity | 66 |
| a | Rameau, Rameau Jean-Philippe Premier Livre de Pièces de Clavecin - 4. Courante | piece | [PDMX](https://musescore.com/score/5609869) (CC0) | step 5, D 1360 | 7-8 | counterpoint: the model reads Bach-style writing 2 to 4 levels low (section 1.4) | 45 |
| b | Bach, BWV 893: The Well-tempered Clavier Book II - XXIV (A = 415 Hz) | piece | [PDMX](https://musescore.com/score/728661) (CC0) | step 5, D 1361 | 7-8 | counterpoint: the model reads Bach-style writing 2 to 4 levels low (section 1.4) | 167 |
| b | Bach, Fugue on a Theme by Albinoni | piece | [PDMX](https://musescore.com/score/2069976) (PD) | step 5, D 1325 | 7-8 | counterpoint: the model reads Bach-style writing 2 to 4 levels low (section 1.4) | 112 |
| c | Bach, BWV 813 French Suite II Courante | piece | [PDMX](https://musescore.com/score/130149) (CC0) | step 5, D 1294 | 7-8 | counterpoint: the model reads Bach-style writing 2 to 4 levels low (section 1.4) | 115 |
| c | Chopin, F. Chopin - Marche funèbre in C Minor Op. 72 | piece | [PDMX](https://musescore.com/score/6346491) (CC0) | step 5, D 1364 | 6-8 | model estimate; Romantic and later genres: model error about one level (section 1.4) | 76 |
| c | Schubert, Impromptu in c-moll (D.899 (Op. 90, No. 1)) | piece | [Mutopia](https://www.mutopiaproject.org/cgibin/piece-info.cgi?id=1192) (PD) | step 5, D 1300 | 5-8 | Impromptu: model error about one level; siblings D. 899 No. 3 and D. 935 No. 2 are labelled at levels 5 to 8 | 204 |
| c♯ | Beethoven, Moonlight Sonata 1st movement | piece | [PDMX](https://musescore.com/score/5300478) (CC0) | step 5, D 1364 | 7-8 | Classical movement: the model reads these low by up to 3 levels (section 1.4) | 69 |
| c♯ | Beethoven, Sonata No. 14 Moonlight Beethoven | piece | [PDMX](https://musescore.com/score/1639956) (PD) | step 5, D 1327 | 7-8 | Classical movement: the model reads these low by up to 3 levels (section 1.4) | 69 |
| c♯ | Chopin, F. Chopin - Mazurka in C Minor Op. 30: No. 4 | piece | [PDMX](https://musescore.com/score/6206596) (CC0) | step 5, D 1355 | 6-8 | model estimate; Romantic and later genres: model error about one level (section 1.4) | 139 |
| d | Bach, BWV 811 English Suite VI Gigue | piece | [PDMX](https://musescore.com/score/130426) (CC0) | step 5, D 1291 | 7-8 | counterpoint: the model reads Bach-style writing 2 to 4 levels low (section 1.4) | 112 |
| d | Beethoven, Moonlight sonata | piece | [PDMX](https://musescore.com/score/6318698) (CC0) | step 5, D 1333 | 7-8 | Classical movement: the model reads these low by up to 3 levels (section 1.4) | 264 |
| d | Mozart, Fantasy in D minor by Mozart | piece | [PDMX](https://musescore.com/score/5920311) (CC0) | step 5, D 1325 | 7-8 | Classical movement: the model reads these low by up to 3 levels (section 1.4) | 139 |
| f | Scarlatti, Scarlatti 24 | piece | [PDMX](https://musescore.com/score/2715201) (PD) | step 4, D 1287 | 7-8 | counterpoint: the model reads Bach-style writing 2 to 4 levels low (section 1.4) | 174 |
| f | Bach, BWV 881: The Well-tempered Clavier Book II - XII (A = 415 Hz) | piece | [PDMX](https://musescore.com/score/726111) (CC0) | step 5, D 1317 | 7-8 | counterpoint: the model reads Bach-style writing 2 to 4 levels low (section 1.4) | 227 |
| f | Beethoven, Beethoven - Sonata in F minor Op.2 No.1 Movement I | piece | [PDMX](https://musescore.com/score/6115101) (CC0) | step 5, D 1303 | 7-8 | Classical movement: the model reads these low by up to 3 levels (section 1.4) | 308 |
| f | Beethoven, Sonata No. 1 (1st Movement: Allegro) (Op. 2, No. 1) | piece | [Mutopia](https://www.mutopiaproject.org/cgibin/piece-info.cgi?id=1211) (PD) | step 5, D 1309 | 7-8 | Classical sonata movement: the model reads these low by up to 3 levels (section 1.4); Henle puts early sonata movements at levels 3 to 4 (app 5 to 6) | 201 |
| f | Debussy, Valse romantique Claude Debussy | piece | [PDMX](https://musescore.com/score/5696215) (CC0) | step 5, D 1358 | 6-8 | model estimate; Romantic and later genres: model error about one level (section 1.4) | 151 |
| f | Schubert, Moments Musicaux Opus 94 No. 3 in F minor - Franz Schubert | piece | [PDMX](https://musescore.com/score/6089660) (CC0) | step 5, D 1345 | 6-8 | model estimate; Romantic and later genres: model error about one level (section 1.4) | 78 |

#### Level 8: existing and planned, by key and step

| Key | 1 | 2 | 3 | 4 | 5 | Steps covered |
|---|---|---|---|---|---|---|
| C | 3 | · | · +1 planned | · | · (+4 ungraded) | 2 | **under 3**
| D♭ | · | 1 | 1 | · (+3 ungraded) | 2 (+3 ungraded) | 3 |
| D | · +1 planned | 1 | · | · (+1 ungraded) | · +1 planned (+1 ungraded) | 3 |
| E♭ | 2 | 1 | · | · (+2 ungraded) | · +1 planned (+1 ungraded) | 3 |
| E | · | 1 | 1 | · (+1 ungraded) | · (+3 ungraded) | 2 | **under 3**
| F | · +1 planned | · | · | · | · +1 planned étude (+2 ungraded) | 2 | **under 3**
| F♯ | · | · +1 planned | · | · +1 planned | 1 (+2 ungraded) | 3 |
| G | 3 | 2 | · | · (+1 ungraded) | · (+1 ungraded) | 2 | **under 3**
| A♭ | · | · | · | 2 (+2 ungraded) | 1 (+4 ungraded) | 2 | **under 3**
| A | 4 | 2 | 1 | · (+1 ungraded) | 1 (+1 ungraded) | 4 |
| B♭ | 1 | · | 1 | · | · +1 planned (+1 ungraded) | 3 |
| B | · | · +1 planned | · | · +1 planned | · | 2 | **under 3**
| c | 4 | 1 | 1 | 1 (+1 ungraded) | · (+2 ungraded) | 4 |
| c♯ | · | · | · | · +1 planned | 1 (+1 ungraded) | 2 | **under 3**
| d | · | 1 | · | · (+1 ungraded) | · (+1 ungraded) | 1 | **under 3**
| e♭ | · | · | · | · +1 planned | · +1 planned (+1 ungraded) | 2 | **under 3**
| e | 2 | · | · +1 planned | · | · (+1 ungraded) | 2 | **under 3**
| f | · | · | · +1 planned | · | · (+1 ungraded) | 1 | **under 3**
| f♯ | · | · | · +1 planned | 1 | · +1 planned (+1 ungraded) | 3 |
| g | 2 | · | · | · | · (+1 ungraded) | 1 | **under 3**
| g♯ | · | · | · | · | · +1 planned | 1 | **under 3**
| a | 4 | · | 1 | · (+2 ungraded) | · +1 planned étude | 3 |
| b♭ | · | · | · +1 planned | · +1 planned | · | 2 | **under 3**
| b | · | · | · | 1 (+1 ungraded) | · +1 planned (+1 ungraded) | 2 | **under 3**

Proposed for Level 8 (23):

| Key | Step | Piece | Kind | Source (licence) | Level evidence (checked label) | D(1) | Bars | Uploads of the work |
|---|---|---|---|---|---|---|---|---|
| B | 2 | Chopin, Frédéric Chopin: Prelude in B major Op.28 No.11 | piece | [PDMX](https://musescore.com/score/6271427) (CC0) | [Henle HN 883 level 7: Prelude Op. 28 No. 11](https://www.henle.de/Preludes/HN-883) | 1287 | 27 | 1 |
| B | 4 | Bach, BWV 892 The Well-Tempered Clavier Part II Fuga XXIII | piece | [PDMX](https://musescore.com/score/131095) (CC0) | [Henle HN 16 level 7: WTC II Fugue BWV 892](https://www.henle.de/The-Well-Tempered-Clavier-Part-II-BWV-870-893/HN-16) | 1431 | 104 | 1 |
| B♭ | 5 | Chopin, Frédéric Chopin: Prelude in B-flat major Op.28 No.21 | piece | [PDMX](https://musescore.com/score/6279607) (CC0) | [Henle HN 883 level 6: Prelude Op. 28 No. 21](https://www.henle.de/Preludes/HN-883) | 1699 | 59 | 1 |
| C | 3 | Chopin, Chopin Prelude in C Major Op. 28 No. 1 (Piano solo) | piece | [PDMX](https://musescore.com/score/865356) (CC0) | [Henle HN 883 level 6: Prelude Op. 28 No. 1](https://www.henle.de/Preludes/HN-883) | 1360 | 34 | 1 |
| D | 1 | Bach, BWV 874 The Well-Tempered Clavier Part II Fuga V | piece | [PDMX](https://musescore.com/score/130950) (CC0) | [Henle HN 16 level 6: WTC II Fugue BWV 874](https://www.henle.de/The-Well-Tempered-Clavier-Part-II-BWV-870-893/HN-16) | 1148 | 50 | 1 |
| D | 5 | Grieg, Wedding Day at Troldhaugen | piece | [Mutopia](https://www.mutopiaproject.org/ftp/GriegE/O65/troldhaugen/troldhaugen.ly) (PD) | [Henle HN 1636 level 6: Lyric Pieces Op. 65 No. 6](https://www.henle.de/Complete-Lyric-Pieces/HN-1636) | 1729 | 211 | 1 |
| E♭ | 5 | Chopin, Frédéric Chopin: Prelude in E-flat major Op.28 No.19 | piece | [PDMX](https://musescore.com/score/6278519) (CC0) | [Henle HN 883 level 7: Prelude Op. 28 No. 19](https://www.henle.de/Preludes/HN-883) | 1491 | 68 | 1 |
| F | 1 | Chopin, Frédéric Chopin: Prelude in F major Op.28 No.23 | piece | [PDMX](https://musescore.com/score/6279915) (CC0) | [Henle HN 883 level 6: Prelude Op. 28 No. 23](https://www.henle.de/Preludes/HN-883) | 936 | 22 | 1 |
| F | 5 | Chopin, Frédéric Chopin: Étude in F major Op.25 No.3 The Horseman | étude | [PDMX](https://musescore.com/score/6071170) (CC0) | [Henle HN 124 level 7: Chopin Etude Op. 25 No. 3](https://www.henle.de/Etudes/HN-124) | 1843 | 73 | 1 |
| F♯ | 2 | Chopin, Frédéric Chopin: Prelude in F-sharp major Op.28 No.13 | piece | [PDMX](https://musescore.com/score/6273002) (CC0) | [Henle HN 883 level 6: Prelude Op. 28 No. 13](https://www.henle.de/Preludes/HN-883) | 1284 | 38 | 1 |
| F♯ | 4 | Bach, BWV 882 The Well-Tempered Clavier Part II Fuga XIII | piece | [PDMX](https://musescore.com/score/131075) (CC0) | [Henle HN 16 level 7: WTC II Fugue BWV 882](https://www.henle.de/The-Well-Tempered-Clavier-Part-II-BWV-870-893/HN-16) | 1419 | 85 | 1 |
| a | 5 | Chopin, Etude Op. 25 No. 4 | étude | [PDMX](https://musescore.com/score/5678534) (CC0) | [Henle HN 124 level 8: Chopin Etude Op. 25 No. 4](https://www.henle.de/Etudes/HN-124) | 1464 | 66 | 1 |
| b | 5 | Chopin, Mazurka in B minor Op.33 No.4 Chopin | piece | [PDMX](https://musescore.com/score/4894057) (CC0) | [Henle HN 264 level 6: Chopin Mazurka Op. 33 No. 4](https://www.henle.de/Mazurkas/HN-264) | 1631 | 225 | 1 |
| b♭ | 3 | Chopin, Frédéric Chopin: Prelude in B-flat minor Op.28 No.16 | piece | [PDMX](https://musescore.com/score/6254698) (CC0) | [Henle HN 883 level 8: Prelude Op. 28 No. 16](https://www.henle.de/Preludes/HN-883) | 1315 | 46 | 1 |
| b♭ | 4 | Bach, BWV 891 The Well-Tempered Clavier Part II Fuga XXII | piece | [PDMX](https://musescore.com/score/131093) (CC0) | [Henle HN 16 level 7: WTC II Fugue BWV 891](https://www.henle.de/The-Well-Tempered-Clavier-Part-II-BWV-870-893/HN-16) | 1403 | 101 | 1 |
| c♯ | 4 | Bach, BWV 873 The Well-Tempered Clavier Part II Fuga IV | piece | [PDMX](https://musescore.com/score/130948) (CC0) | [Henle HN 16 level 7: WTC II Fugue BWV 873](https://www.henle.de/The-Well-Tempered-Clavier-Part-II-BWV-870-893/HN-16) | 1406 | 71 | 1 |
| e | 3 | Bach, BWV 879 The Well-Tempered Clavier Part II Fuga X | piece | [PDMX](https://musescore.com/score/131068) (CC0) | [Henle HN 16 level 7: WTC II Fugue BWV 879](https://www.henle.de/The-Well-Tempered-Clavier-Part-II-BWV-870-893/HN-16) | 1370 | 87 | 1 |
| e♭ | 4 | Bach, BWV 853 The Well-Tempered Clavier Part I Fuga VIII | piece | [PDMX](https://musescore.com/score/130846) (CC0) | [Henle HN 14 level 6: WTC I Fugue BWV 853](https://www.henle.de/The-Well-Tempered-Clavier-Part-I-BWV-846-869/HN-14) | 1395 | 87 | 1 |
| e♭ | 5 | Bach, BWV 877 The Well-Tempered Clavier Part II Fuga VIII | piece | [PDMX](https://musescore.com/score/131064) (CC0) | [Henle HN 16 level 7: WTC II Fugue BWV 877](https://www.henle.de/The-Well-Tempered-Clavier-Part-II-BWV-870-893/HN-16) | 1438 | 46 | 1 |
| f | 3 | Bach, BWV 857 The Well-Tempered Clavier Part I Fuga XII | piece | [PDMX](https://musescore.com/score/130863) (CC0) | [Henle HN 14 level 6: WTC I Fugue BWV 857](https://www.henle.de/The-Well-Tempered-Clavier-Part-I-BWV-846-869/HN-14) | 1352 | 58 | 1 |
| f♯ | 3 | Bach, BWV 883 The Well-Tempered Clavier Part II Fuga XIV | piece | [PDMX](https://musescore.com/score/131077) (CC0) | [Henle HN 16 level 7: WTC II Fugue BWV 883](https://www.henle.de/The-Well-Tempered-Clavier-Part-II-BWV-870-893/HN-16) | 1367 | 70 | 1 |
| f♯ | 5 | Chopin, Frédéric Chopin: Prelude in F-sharp minor Op.28 No.8 | piece | [PDMX](https://musescore.com/score/6264429) (CC0) | [Henle HN 883 level 8: Prelude Op. 28 No. 8](https://www.henle.de/Preludes/HN-883) | 1828 | 34 | 1 |
| g♯ | 5 | Chopin, Frédéric Chopin: Prelude in G-sharp minor Op.28 No.12 | piece | [PDMX](https://musescore.com/score/6272693) (CC0) | [Henle HN 883 level 8: Prelude Op. 28 No. 12](https://www.henle.de/Preludes/HN-883) | 1489 | 81 | 1 |

Ungraded works at Level 8 (model estimate, 49; not counted as covering a step):

| Key | Work | Kind | Source (licence) | Model estimate (step, D) | Level range | Why this range | Bars |
|---|---|---|---|---|---|---|---|
| A | Grieg, Papillon Op 43 No 1 | piece | [PDMX](https://musescore.com/score/5194291) (CC0) | step 4, D 1422 | 7-8 | model estimate; Romantic and later genres: model error about one level (section 1.4) | 47 |
| A | Liszt, Liszt: Gnomenreigen | piece | [PDMX](https://musescore.com/score/6286567) (CC0) | step 5, D 1609 | 7-8 | model estimate; Romantic and later genres: model error about one level (section 1.4) | 168 |
| A♭ | Beethoven, Beethoven Piano Sonata in A-flat major op. 110 iii | piece | [PDMX](https://musescore.com/score/5894874) (CC0) | step 4, D 1387 | 8-8 | Classical movement: the model reads these low by up to 3 levels (section 1.4) | 11 |
| A♭ | Schubert, Schubert Impromptu Op. 142 No. 2 | piece | [PDMX](https://musescore.com/score/5641947) (CC0) | step 4, D 1382 | 7-8 | model estimate; Romantic and later genres: model error about one level (section 1.4) | 242 |
| A♭ | Beethoven, Pathetique Sonata op 13 mvt 2 | piece | [PDMX](https://musescore.com/score/1674336) (PD) | step 5, D 1465 | 8-8 | Classical movement: the model reads these low by up to 3 levels (section 1.4) | 99 |
| A♭ | Chopin, Frédéric Chopin: Étude in A-flat major Op.10 No.10 | étude | [PDMX](https://musescore.com/score/6173953) (CC0) | step 5, D 1582 | 7-8 | model estimate; Romantic and later genres: model error about one level (section 1.4) | 78 |
| A♭ | Czerny, Czerny - The Art Of Finger Dexterity (Op. 740) - No. 6 | étude | [PDMX](https://musescore.com/score/5982399) (CC0) | step 5, D 1468 | 6-8 | Op. 740 is titled Art of Finger Dexterity | 74 |
| A♭ | Schumann, Schumann Carnival op.9 Pause | piece | [PDMX](https://musescore.com/score/5461563) (CC0) | step 5, D 1523 | 7-8 | model estimate; Romantic and later genres: model error about one level (section 1.4) | 28 |
| B♭ | Brahms, Brahms - Intermezzo in Bb | piece | [PDMX](https://musescore.com/score/6108828) (CC0) | step 5, D 1598 | 7-8 | model estimate; Romantic and later genres: model error about one level (section 1.4) | 78 |
| C | Czerny, Étude Op.365 No.3 | étude | [PDMX](https://musescore.com/score/6240482) (CC0) | step 5, D 1439 | 7-8 | model estimate; Romantic and later genres: model error about one level (section 1.4) | 82 |
| C | Liszt, Première Valse oubliée | piece | [PDMX](https://musescore.com/score/3983611) (CC0) | step 5, D 1713 | 7-8 | model estimate; Romantic and later genres: model error about one level (section 1.4) | 210 |
| C | Weber, Perpetuum Mobile By C.M.v.Weber | piece | [PDMX](https://musescore.com/score/895256) (PD) | step 5, D 1580 | 8-8 | Classical movement: the model reads these low by up to 3 levels (section 1.4) | 171 |
| C | Weber, Piano Sonata No. 1 IV- Rondo Presto (Carl Maria von Weber) | piece | [PDMX](https://musescore.com/score/6329399) (CC0) | step 5, D 1475 | 8-8 | Classical movement: the model reads these low by up to 3 levels (section 1.4) | 332 |
| D | Tchaikovsky, The Seasons Op. 37a February Carnival | piece | [PDMX](https://musescore.com/score/3448281) (PD) | step 4, D 1392 | 7-8 | model estimate; Romantic and later genres: model error about one level (section 1.4) | 182 |
| D | Brahms, Brahms - Ballade Op 10 No 3 - Intermezzo | étude | [PDMX](https://musescore.com/score/6351390) (CC0) | step 5, D 1850 | 7-8 | model estimate; Romantic and later genres: model error about one level (section 1.4) | 163 |
| D♭ | Chopin, Minute Waltz | piece | [PDMX](https://musescore.com/score/6305063) (CC0) | step 4, D 1409 | 7-8 | model estimate; Romantic and later genres: model error about one level (section 1.4) | 140 |
| D♭ | Chopin, Waltz Op.64 No.1 Valse Du Petit Chien Minute Waltz | piece | [PDMX](https://musescore.com/score/5305991) (CC0) | step 4, D 1430 | 7-8 | model estimate; Romantic and later genres: model error about one level (section 1.4) | 140 |
| D♭ | Liszt, Franz Liszt: Consolation No.4 in D-flat major | piece | [PDMX](https://musescore.com/score/6346858) (CC0) | step 4, D 1425 | 7-8 | model estimate; Romantic and later genres: model error about one level (section 1.4) | 35 |
| D♭ | Chopin, Frédéric Chopin: Étude in D-flat major Op.25 No.8 Sixths | étude | [PDMX](https://musescore.com/score/6049668) (CC0) | step 5, D 1487 | 7-8 | model estimate; Romantic and later genres: model error about one level (section 1.4) | 36 |
| D♭ | Debussy, Clair de Lune (C.Debussy) | piece | [PDMX](https://musescore.com/score/4833422) (CC0) | step 5, D 1483 | 7-8 | model estimate; Romantic and later genres: model error about one level (section 1.4) | 72 |
| D♭ | Mussorgsky, The Seamstress by Mussorgsky | piece | [PDMX](https://musescore.com/score/5656519) (CC0) | step 5, D 1508 | 7-8 | model estimate; Romantic and later genres: model error about one level (section 1.4) | 72 |
| E | Bach, BWV 878: The Well-tempered Clavier Book II - IX (A = 415 Hz) | piece | [PDMX](https://musescore.com/score/725716) (CC0) | step 4, D 1421 | 8-8 | counterpoint: the model reads Bach-style writing 2 to 4 levels low (section 1.4) | 152 |
| E | Debussy, 2 Arabesques (C.Debussy) | piece | [PDMX](https://musescore.com/score/5804230) (CC0) | step 5, D 1512 | 7-8 | model estimate; Romantic and later genres: model error about one level (section 1.4) | 217 |
| E | Debussy, Deux arabesques | piece | [PDMX](https://musescore.com/score/4242556) (PD) | step 5, D 1494 | 7-8 | model estimate; Romantic and later genres: model error about one level (section 1.4) | 217 |
| E | Scarlatti, Scarlatti Sonate en mi majeur K531-L430 | piece | [PDMX](https://musescore.com/score/2149496) (CC0) | step 5, D 1454 | 8-8 | counterpoint: the model reads Bach-style writing 2 to 4 levels low (section 1.4) | 230 |
| E♭ | Bach, BWV 876: The Well-tempered Clavier Book II - VII (A = 415 Hz) | piece | [PDMX](https://musescore.com/score/725676) (CC0) | step 4, D 1432 | 8-8 | counterpoint: the model reads Bach-style writing 2 to 4 levels low (section 1.4) | 141 |
| E♭ | Lemoine, Lemoine: Études enfantines op. 37 no. 50 | étude | [PDMX](https://musescore.com/score/6411337) (CC0) | step 4, D 1383 | 7-8 | model estimate; Romantic and later genres: model error about one level (section 1.4) | 24 |
| E♭ | Schubert, Impromptu in Es-dur (D.899 (Op. 90, No. 2)) | piece | [Mutopia](https://www.mutopiaproject.org/cgibin/piece-info.cgi?id=1551) (PD) | step 5, D 1814 | 5-8 | Impromptu: model error about one level; siblings D. 899 No. 3 and D. 935 No. 2 are labelled at levels 5 to 8 | 284 |
| F | Debussy, Ballade (C.Debussy) | piece | [PDMX](https://musescore.com/score/5825949) (CC0) | step 5, D 1731 | 7-8 | model estimate; Romantic and later genres: model error about one level (section 1.4) | 105 |
| F | Liszt, Paysage from Transcendental Études | étude | [PDMX](https://musescore.com/score/2204471) (CC0) | step 5, D 1574 | 7-8 | model estimate; Romantic and later genres: model error about one level (section 1.4) | 98 |
| F♯ | Chopin, 12 ÉTUDES NO 10 OP 5 | étude | [PDMX](https://musescore.com/score/4628891) (CC0) | step 5, D 1681 | 7-8 | model estimate; Romantic and later genres: model error about one level (section 1.4) | 85 |
| F♯ | Debussy, Debussy Claude - La plus que lente | piece | [PDMX](https://musescore.com/score/5663924) (CC0) | step 5, D 1474 | 7-8 | model estimate; Romantic and later genres: model error about one level (section 1.4) | 148 |
| G | Schumann, Kind im Einschlummern - Kinderszenen No 12 (child falling asleep) | piece | [PDMX](https://musescore.com/score/650491) (CC0) | step 4, D 1435 | 7-8 | model estimate; Romantic and later genres: model error about one level (section 1.4) | 32 |
| G | Debussy, Debussy - Préludes - Book I - XII | piece | [PDMX](https://musescore.com/score/86943) (CC0) | step 5, D 1549 | 7-8 | model estimate; Romantic and later genres: model error about one level (section 1.4) | 89 |
| a | Liszt, Franz Liszt: Transcendental Étude No.2 in A minor Fusées | étude | [PDMX](https://musescore.com/score/6299753) (CC0) | step 4, D 1403 | 7-8 | model estimate; Romantic and later genres: model error about one level (section 1.4) | 103 |
| a | Liszt, Études d'exécution transcendante S.139/2 Molto Vivace | étude | [PDMX](https://musescore.com/score/2198946) (CC0) | step 4, D 1403 | 7-8 | model estimate; Romantic and later genres: model error about one level (section 1.4) | 103 |
| b | Lyadov, Prelude op.11 no. 1 (Anatoly Lyadov) | piece | [PDMX](https://musescore.com/score/6297970) (CC0) | step 4, D 1408 | 7-8 | model estimate; Romantic and later genres: model error about one level (section 1.4) | 78 |
| b | Brahms, Brahms B minor Rhapsody 1 Op. 79 | piece | [PDMX](https://musescore.com/score/5555406) (CC0) | step 5, D 1509 | 7-8 | model estimate; Romantic and later genres: model error about one level (section 1.4) | 290 |
| c | Schubert, Impromptu in C minor n 1 Op. 90 Franz Schubert | piece | [PDMX](https://musescore.com/score/5556151) (CC0) | step 4, D 1385 | 7-8 | model estimate; Romantic and later genres: model error about one level (section 1.4) | 204 |
| c | Chopin, Marche funebre | piece | [PDMX](https://musescore.com/score/5658254) (CC0) | step 5, D 1447 | 7-8 | model estimate; Romantic and later genres: model error about one level (section 1.4) | 76 |
| c | Chopin, Revolutionary Etude | étude | [PDMX](https://musescore.com/score/6275940) (CC0) | step 5, D 1489 | 7-8 | model estimate; Romantic and later genres: model error about one level (section 1.4) | 84 |
| c♯ | Chopin, 12 ÉTUDES OP 10 NO 4 | étude | [PDMX](https://musescore.com/score/4568191) (CC0) | step 5, D 1599 | 7-8 | model estimate; Romantic and later genres: model error about one level (section 1.4) | 83 |
| d | Beethoven, Beethoven - Sonata Op. 31 No. 17 - 3rd Movement - Tempest | piece | [PDMX](https://musescore.com/score/6360575) (CC0) | step 4, D 1423 | 8-8 | Classical movement: the model reads these low by up to 3 levels (section 1.4) | 494 |
| d | Brahms, Brahms - Ballade Op 10 No 1 | étude | [PDMX](https://musescore.com/score/6348501) (CC0) | step 5, D 1469 | 7-8 | model estimate; Romantic and later genres: model error about one level (section 1.4) | 73 |
| e | Alkan, Alkan Prelude No 24 | piece | [PDMX](https://musescore.com/score/2558661) (PD) | step 5, D 1608 | 7-8 | model estimate; Romantic and later genres: model error about one level (section 1.4) | 86 |
| e♭ | Schumann, Intermezzo op 46 no 4 Schumann Faschingsschwank | étude | [PDMX](https://musescore.com/score/5608925) (CC0) | step 5, D 1617 | 7-8 | model estimate; Romantic and later genres: model error about one level (section 1.4) | 45 |
| f | Schubert, Impromptu in f-moll (D.935 (Op. 142, No. 1)) | piece | [Mutopia](https://www.mutopiaproject.org/cgibin/piece-info.cgi?id=1194) (PD) | step 5, D 1476 | 5-8 | Impromptu: model error about one level; siblings D. 899 No. 3 and D. 935 No. 2 are labelled at levels 5 to 8 | 249 |
| f♯ | Debussy, Debussy - Suite Bergamasque - IV. Passpied | piece | [PDMX](https://musescore.com/score/4794869) (CC0) | step 5, D 1475 | 7-8 | model estimate; Romantic and later genres: model error about one level (section 1.4) | 156 |
| g | Czerny, Etude in G minor No. 26 | étude | [PDMX](https://musescore.com/score/1565001) (CC0) | step 5, D 1481 | 7-8 | model estimate; Romantic and later genres: model error about one level (section 1.4) | 72 |

**Slots still under 3 steps after the proposals: 108 of 143.** Per level: L0 1, L1 5, L2 7, L3 8, L4 18, L5 22, L6 17, L7 15, L8 15.

Exact list (level key, steps covered): L0 d (0); L1 C (2); L1 G (1); L1 F (2); L1 d (2); L1 a (1); L2 F (2); L2 D (2); L2 A (0); L2 d (0); L2 a (1); L2 e (1); L2 g (2); L3 D (1); L3 A (1); L3 B♭ (1); L3 E♭ (1); L3 e (0); L3 g (1); L3 b (1); L3 c (1); L4 C (2); L4 G (0); L4 F (2); L4 D (1); L4 A (0); L4 B♭ (0); L4 E♭ (0); L4 B (0); L4 F♯ (0); L4 A♭ (0); L4 d (0); L4 a (0); L4 e (1); L4 g (0); L4 b (0); L4 c (0); L4 f♯ (0); L4 f (0); L5 D♭ (0); L5 D (0); L5 E♭ (2); L5 E (0); L5 F (1); L5 F♯ (0); L5 A♭ (0); L5 A (2); L5 B♭ (0); L5 B (0); L5 c (0); L5 c♯ (0); L5 d (2); L5 e♭ (0); L5 e (2); L5 f (1); L5 f♯ (1); L5 g (0); L5 g♯ (0); L5 a (2); L5 b♭ (0); L5 b (0); L6 D♭ (0); L6 E♭ (2); L6 E (1); L6 F♯ (1); L6 G (2); L6 A♭ (0); L6 B♭ (2); L6 B (0); L6 c♯ (0); L6 d (1); L6 e♭ (1); L6 e (2); L6 f (1); L6 f♯ (0); L6 g♯ (0); L6 b♭ (0); L6 b (2); L7 D♭ (1); L7 E♭ (2); L7 E (2); L7 F♯ (1); L7 A♭ (1); L7 A (2); L7 B (2); L7 c (1); L7 c♯ (0); L7 e♭ (0); L7 f (1); L7 f♯ (1); L7 g (0); L7 g♯ (1); L7 b♭ (1); L8 C (2); L8 E (2); L8 F (2); L8 G (2); L8 A♭ (2); L8 B (2); L8 c♯ (2); L8 d (1); L8 e♭ (2); L8 e (2); L8 f (1); L8 g (1); L8 g♯ (1); L8 b♭ (2); L8 b (2).
