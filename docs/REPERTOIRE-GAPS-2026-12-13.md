# Repertoire difficulty and gaps (2026-12-13)

Owner request, 2026-12-13: inside each level the library's pieces were listed in no difficulty order. Köhler's Melody in F (Op. 190 No. 27) sat beside Petzold's Minuet in G (BWV Anh. 114) as a peer, although the minuet is clearly harder. He asked for three things:

- (a) the pieces of each level ordered easiest first, with the order visible;
- (b) the gaps between difficulty steps inside each level;
- (c) the gaps in keys, since higher levels need more keys.

This document covers the model audit (§1), the ordering (§2), the gap report (§3) and a proposal for filling the gaps (§4). §4 is for the owner to decide: no piece has been added.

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
