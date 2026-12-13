# Placing pieces by pairwise comparison: a validation (2026-12-13)

Read-only research. No app code changed. Question: can "which is harder for a pianist, X or Y?" against anchors of known level place a piece of unknown level reliably enough to count as "checked"?

## 1. Short answer

- Not as a stand-alone label. On 43 pieces whose label was hidden, pairwise placement was exactly right for 48% and within one level for 82% of the 33 it could place. That is useful, not reliable.
- It beats the piece model clearly: the model was exact for 26% and within one level for 65% on the same 43 (in-sample, so flattering to the model).
- The "combined" rule (midpoint when the two agree within 1) is not better than pairwise alone in a way I can show: 50% exact and 85% within one on 20 pieces (47% coverage).
- Best use: a **disagreement detector and a range narrower**, never a "checked" label. Where pairwise and the model differ by more than 1 (13 of 33), pairwise was within one level 10 times and the model 3 times. Send those pieces to a real source check.
- The judge here was me (a language model), not the owner. See section 6 before trusting any figure.

## 2. Method

Pool of anchors (202): the 144 library records with a checked label in `src/content/library/pieceLabels.ts` (levels via the tables there: ABRSM/Trinity grade = level, RCM and Henle through RCM_TO_LEVEL and HENLE_TO_LEVEL) plus the 58 `graded:true` proposals in `docs/repertoire-plan.json`. Levels held: 1:8, 2:16, 3:33, 4:2, 5:16, 6:39, 7:36, 8:52. **No anchor at level 0; only two at level 4.** The ladder is therefore blind at the bottom.

Test set (43): stratified random draw by level (seed 20261213; quota L1:3, L2:5, L3:6, L4:1, L5:6, L6:8, L7:6, L8:8). Because the draw gave no Chopin etudes, I swapped four Baroque dance pieces for four etudes by hand (Chopin Op. 10 No. 1, Op. 25 No. 2 and No. 3, Scriabin Op. 2 No. 1). Styles: 12 Baroque counterpoint, 5 Baroque short pieces, 7 Classical, 10 Romantic, 9 etudes/studies.

Procedure per piece:
1. Knowledge gate: "do I know this piece well enough to judge?" If not, abstain before any comparison. 7 pieces abstained here.
2. Start at a mid anchor (level 4 or 5, same style family when one exists), then binary search: after "harder" the lower bound moves to anchor+0.5, after "easier" the upper bound to anchor-0.5, after "similar" the piece is placed at the anchor's level. Next anchor = nearest level to the middle of the open interval, same style family first, a different composer collection from the test piece.
3. Every pair is asked twice, in both orders (X vs A, then A vs X, listed in shuffled order). Two answers that differ resolve to "similar" and are counted as an inconsistency.
4. At most 4 informative comparisons. An unknown anchor is an abstention on that pair and the next anchor of the same level is tried (at most 3 per piece). "Placed" = middle of the final interval, rounded; if the interval is wider than 2 levels the piece is "unresolved" and counts as not placed.
5. Truth = the checked label. Model estimate = `round((D - 700) / 90)` clamped 0-8, D from `PIECE_FACTS` at the target tempo (same as `estimateLevel`).
6. Combined = midpoint of pairwise and model when they differ by at most 1, rounded half up; otherwise no combined value (flag for check).

Cost: 108 pairs asked (94 informative, 14 abstained), each in both orders.

## 3. Results, step 1 (43 pieces)

| Measure | Pairwise | Model | Combined |
|---|---|---|---|
| Pieces with a value | 33 of 43 | 43 of 43 | 20 of 43 (47%) |
| Exactly right | 48% | 26% | 50% |
| Within 1 | 82% | 65% | 85% |
| Mean absolute error (levels) | 0.88 | 1.16 | 0.65 |
| Mean signed error | -0.15 | -0.28 | +0.35 |
| Model on the same 33 pieces | | 27% exact, 61% within 1 | |
| Pairwise and model on the 20 combined pieces | 40% exact, 85% within 1 | 40% exact, 85% within 1 | |

Abstention: 7 of 43 at the knowledge gate (16%), 3 more unresolved after the search (7%): 10 of 43 not placed (23%). 14 of 108 anchor pairs abstained. Order inconsistencies: 1 of 108 pairs (the Chopin Mazurka Op. 33 No. 1 against the Gondola Song).

Where pairwise and model disagree by more than 1 (13 pieces, 39% of the placed): pairwise within 1 in 10, model within 1 in 3.

By style:

| Style | N | Not placed | Pairwise exact / within 1 (placed) | Model exact / within 1 (all) | Combined exact / within 1 (coverage) |
|---|---|---|---|---|---|
| Baroque counterpoint | 12 | 0 | 42% / 83% | 8% / 33% | 20% / 100% (5 of 12) |
| Baroque short pieces | 5 | 5 | none placed | 20% / 60% | none |
| Classical | 7 | 1 | 50% / 83% | 14% / 71% | 67% / 67% (3 of 7) |
| Romantic | 10 | 0 | 40% / 70% | 50% / 90% | 62% / 88% (8 of 10) |
| Etudes and studies | 9 | 4 | 80% / 100% (5 placed) | 33% / 78% | 50% / 75% (4 of 9) |

By true level (pairwise, placed): L0-3 only 4 of 11 placed, 50% within 1; L4-6 12 of 15 placed, 75% within 1; L7-8 17 of 17 placed, 94% within 1, 65% exact. The L7-8 figure is flattered by the top of the scale (placing anything "very hard" at 7 or 8 is almost always within 1).

Stopping rule: pieces that ended on "similar" (24) were exact 42% and within 1 75%; pieces that ended bracketed between two anchors (9) were exact 67% and within 1 100%. A first "similar" is the weakest result, because it adopts the anchor's label, noise included.

Errors of more than 1 level (6 of 33): Clementi Op. 36 No. 1 i (placed 4, label 2), WTC I Prelude in C as a proposal (placed 6, label 2: see section 5), Mendelssohn Op. 30 No. 6 (7, label 5), Little Prelude BWV 928 (2, label 6), Schumann Op. 15 No. 4 (2, label 6), Chopin Mazurka Op. 33 No. 1 (5, label 7).

Sensitivity:
- Three Bach pieces were compared with a sibling of their own collection (Invention 2 and Sinfonia 9 and 15 used Invention/Sinfonia anchors; my collection filter missed the PDMX "Sinfonia" titles, so the stated exclusion rule did not hold for them). Without them (40 pieces): pairwise 47% exact, 80% within 1, model 28% / 68%. No material change.
- The WTC I Prelude in C appears twice with conflicting labels (library `wtc1-prelude-c` = 5 from Trinity G5; proposal p0052 = 2 from Henle level 1). If the truth for p0052 is 5, pairwise is 48% / 85% and the model 26% / 67%.

### Full table (pairwise path: anchor level then verdict; H = test piece harder, E = easier, S = similar, ? = abstained on that pair)

| # | Piece | Style | True | Pairwise | Model | Combined | Path (anchor level + verdict) | Abst. | Incons. |
|---|---|---|---|---|---|---|---|---|---|
| 1 | Gurlitt, Op. 117 No. 15 | etude | 1 | abstain | 1 | - | not known | 0 | 0 |
| 2 | Handel, Impertinence (Aylesford Pieces) HWV 494 | baroque-short | 1 | abstain | 3 | - | not known | 0 | 0 |
| 3 | Ludwig van Beethoven, Russian (Ukrainian) Folk Song, Op. 1 | classical | 1 | abstain | 2 | - | not known | 0 | 0 |
| 4 | Wolfgang Amadeus Mozart, Minuet in D, K. 7 | classical | 2 | 1 | 3 | - | 4E 2E 1? 2E 2E | 1 | 0 |
| 5 | Clementi, Sonatina in C, 1st movement (Allegro) Op. 36 No. | classical | 2 | 4 | 3 | 4 | 4S | 0 | 0 |
| 6 | Tchaikovsky, Morning Prayer Op. 39 No. 1 | romantic | 2 | 3 | 3 | 3 | 5E 1? 3S | 1 | 0 |
| 7 | Burgmüller, Innocence Op. 100 No. 5 | etude | 2 | unresolved | 3 | - | 5? 4E 1? 1? | 3 | 0 |
| 8 | Bach, Prelude I in C major BWV 846 - Well Tempered Clavier | baroque-cpt | 2 | 6 | 4 | - | 5H 7E 6E 6S | 0 | 0 |
| 9 | Bach, Chorale setting "Gib dich zufrieden" in F BWV 510 | baroque-short | 3 | abstain | 2 | - | not known | 0 | 0 |
| 10 | Anon. (Notebook), Minuet in G BWV Anh. 116 | baroque-short | 3 | abstain | 3 | - | not known | 0 | 0 |
| 11 | Burgmüller, Le Courant limpide (The Clear Stream) Op. 100  | etude | 3 | unresolved | 4 | - | 5? 4E 1? 1? | 3 | 0 |
| 12 | Burgmüller, Ballade Op. 100 No. 15 | etude | 4 | 4 | 5 | 5 | 5? 4S | 1 | 0 |
| 13 | Anon. (Notebook), Aria "Warum betrübst du dich" BWV 516 | baroque-short | 5 | abstain | 4 | - | not known | 0 | 0 |
| 14 | Mendelssohn, Venetian Gondola Song Op. 30 No. 6 | romantic | 5 | 7 | 7 | 7 | 5H 7S | 0 | 0 |
| 15 | Heller, Op. 47 No. 15 | etude | 5 | abstain | 6 | - | not known | 0 | 0 |
| 16 | Beethoven, Für Elise WoO 59 | classical | 5 | 4 | 5 | 5 | 4S | 0 | 0 |
| 17 | Bach, Chorale prelude "Wer nur den lieben Gott läßt walten | baroque-short | 5 | unresolved | 3 | - | 4E 1? 3E 1? 1? | 3 | 0 |
| 18 | Beethoven, Sonata in G, 1st movement Op. 49 No. 2 | classical | 6 | 6 | 4 | - | 4H 6S | 0 | 0 |
| 19 | Schubert, Moment musical in F minor D. 780 No. 3 | romantic | 6 | 5 | 7 | - | 5S | 0 | 0 |
| 20 | Bach, Little Prelude in F BWV 928 | baroque-cpt | 6 | 2 | 4 | - | 5E 2E 1? 1H 2S | 1 | 0 |
| 21 | Bach, Well-Tempered Clavier I: Prelude No. 8 in E♭ minor | baroque-cpt | 6 | 7 | 7 | 7 | 5H 7E 6H 7E | 0 | 0 |
| 22 | Bach, Invention No. 2 in C minor BWV 773 | baroque-cpt | 6 | 6 | 4 | - | 5H 7E 6E 6E | 0 | 0 |
| 23 | Bach, Invention No. 7 in E minor BWV 778 | baroque-cpt | 6 | 6 | 4 | - | 5H 7E 6S | 0 | 0 |
| 24 | Mozart, Sonata K. 545, 1st mvt | classical | 6 | 6 | 3 | - | 4H 6S | 0 | 0 |
| 25 | Schumann, Pleading Child Op. 15 No. 4 | romantic | 6 | 2 | 6 | - | 5E 2S | 0 | 0 |
| 26 | Bach, Well-Tempered Clavier I: Prelude No. 11 in F | baroque-cpt | 7 | 6 | 5 | 6 | 5H 7E 6S | 0 | 0 |
| 27 | Bach, BWV 795 Sinfonia IX | baroque-cpt | 7 | 8 | 8 | 8 | 5H 7H 8S | 0 | 0 |
| 28 | Bach, Well-Tempered Clavier II: Prelude No. 2 in C minor | baroque-cpt | 7 | 7 | 5 | - | 5H 7S | 0 | 0 |
| 29 | Chopin, Mazurka in G♯ minor Op. 33 No. 1 | romantic | 7 | 5 | 6 | 6 | 5S | 0 | 1 |
| 30 | Bach, Bach Sinfonia 15 BWV 801 in B minor | baroque-cpt | 7 | 7 | 5 | - | 5H 7E 6H 7S | 0 | 0 |
| 31 | Mozart, Gigue in G K. 574 | classical | 7 | 7 | 6 | 7 | 4H 6H 7S | 0 | 0 |
| 32 | Grieg, Wedding Day at Troldhaugen | romantic | 8 | 8 | 8 | 8 | 5H 7H 8H | 0 | 0 |
| 33 | Tchaikovsky, January ("By the Fireside") Op. 37a No. 1 | romantic | 8 | 7 | 8 | 8 | 5H 7S | 0 | 0 |
| 34 | Joplin, Maple Leaf Rag Maple Leaf Rag (1899) | romantic | 8 | 8 | 7 | 8 | 5H 7H 8S | 0 | 0 |
| 35 | Chopin, Fantaisie-Impromptu Op. 66 | romantic | 8 | 8 | 8 | 8 | 5H 7H 8H | 0 | 0 |
| 36 | Chopin, Frédéric Chopin: Prelude in G-sharp minor Op.28 No | romantic | 8 | 8 | 8 | 8 | 5H 7H 8H | 0 | 0 |
| 37 | Bach, Well-Tempered Clavier I: Fugue No. 20 in A minor | baroque-cpt | 8 | 8 | 5 | - | 5H 7H 8S | 0 | 0 |
| 38 | Bach, BWV 879 The Well-Tempered Clavier Part II Fuga X | baroque-cpt | 8 | 7 | 7 | 7 | 5H 7S | 0 | 0 |
| 39 | Bach, BWV 853 The Well-Tempered Clavier Part I Fuga VIII | baroque-cpt | 8 | 7 | 8 | 8 | 5H 7S | 0 | 0 |
| 40 | Chopin, Étude in C Op. 10 No. 1 | etude | 8 | 8 | 5 | - | 4H 6H 7H 8H | 0 | 0 |
| 41 | Chopin, Étude in F minor Op. 25 No. 2 | etude | 8 | 8 | 8 | 8 | 4H 6H 7H 8S | 0 | 0 |
| 42 | Scriabin, Étude in C♯ minor Op. 2 No. 1 | etude | 6 | 7 | 8 | 8 | 4H 5? 6H 8E 8E | 1 | 0 |
| 43 | Chopin, Frédéric Chopin: Étude in F major Op.25 No.3 The H | etude | 8 | 8 | 8 | 8 | 4H 6H 7H 8H | 0 | 0 |

"Not known" means the knowledge gate failed. "unresolved" means the interval was wider than 2 levels. Combined is shown only when pairwise and model agree within 1.

## 4. Results, step 2 (30 of the 320 ungraded proposals)

Random sample of 30 (seed 20261214), same procedure, siblings allowed as anchors (this is the real use case), exact duplicates of a labelled work excluded.

- I could judge 14 of 30 (47%) at all; 13 gave a resolved placement (53% abstained: obscure study sets such as Lemoine Op. 37, Beyer, Czerny, Bertini, Field nocturnes, a Handel sonatina and passepied, Scarlatti by number only, and PDMX titles that do not say which movement or arrangement).
- Plan range before: mean 3.2 levels wide (3.0 on the 13 placed). After: a point value. Of 13, 10 fall inside the existing plan range and 3 fall outside (Bach BWV 929, 930, 940, judged at levels 2-3 against ranges of 5-8 or 6-8).
- The narrowing is mostly cosmetic. Step 1 says a pairwise value is within one level only 82% of the time, so an honest band around it is 3 levels wide, as wide as the current range. Only the cases that end bracketed between two anchors (67% exact, 100% within 1 in step 1) justify a one-level claim.
- Three of the 30 are duplicates of labelled library works: p0938 The Entertainer (library `joplin-entertainer`, label 6; plan range 3-5; pairwise 5), p0605 Mozart "Sonata n. 16 in C" (K. 545, library `mozart-545-i`, label 6; plan range 3-6), and `ung-burg-25ef-04` La Petite Reunion (library `burgmuller-100-04`, label 3; plan range 2-4). That is 10% of the sample, so the ungraded list needs a name-match dedupe against the library before any levelling. In each case the existing label beats any pairwise estimate.

| # | Piece (as listed) | Plan range | Model | Judged? | Pairwise | Path |
|---|---|---|---|---|---|---|
| 1 | Bach, BWV 794: Sinfonia VIII (A = 415 Hz) | 5-8 | 5 | yes | 7 | 5H 7S |
| 2 | Mozart, Mozart - Piano Sonata No. 18 in D: Allegretto | 6-8 | 6 | no | abstain | - |
| 3 | Lemoine, Lemoine: Études enfantines op. 37 no. 43 | 5-7 | 6 | no | abstain | - |
| 4 | Bach, BWV 893: The Well-tempered Clavier Book II - XXIV (A = | 7-8 | 7 | yes | 8 | 5H 7H 8S |
| 5 | Handel, Impertinence HWV 494 - Haendel | 3-7 | 3 | no | abstain | - |
| 6 | Joplin, The Entertainer 2020 | 3-5 | 4 | yes | 5 | 5S |
| 7 | Mozart, Sonata n. 16 in C Major | 3-6 | 3 | no | abstain | - |
| 8 | Bach, BWV 810 English Suite V Prelude | 6-8 | 6 | yes | 8 | 5H 7H 8E 8S |
| 9 | Beethoven, Moonlight Sonata 1st movement | 7-8 | 7 | yes | 7 | 4H 6H 7S |
| 10 | Beethoven, Sonata No. 1 (1st Movement: Allegro) (Op. 2, No.  | 7-8 | 7 | yes | 8 | 4H 6H 7H 8H |
| 11 | Beyer, Beyer - No. 38 | 0-2 | 1 | no | abstain | - |
| 12 | Czerny, Carl Czerny - Waltz Op. 32 No. 1 | 3-5 | 4 | no | abstain | - |
| 13 | Czerny, Czerny - Air napolitain Santa Lucia | 1-3 | 2 | no | abstain | - |
| 14 | Bach, BWV 811 English Suite VI Gigue | 7-8 | 7 | yes | 8 | 5H 7H 8H |
| 15 | Field, John Field Nocturne No. 10 | 3-5 | 4 | no | abstain | - |
| 16 | Handel, Passepied (et Menuet) | 4-8 | 5 | no | abstain | - |
| 17 | Handel, Sonatina | 3-7 | 4 | no | abstain | - |
| 18 | Burgmüller, La Petite Réunion (Opus 100.) | 2-4 | 1 | yes | unresolved | 5? 4E 1? 1? |
| 19 | Handel, Handel - Fugue No 1 in G minor HMV 605 | 6-8 | 6 | yes | 6 | 5H 7E 6E 6E |
| 20 | Rameau, J.P. Rameau Suite en Sol L'Indifférente | 6-8 | 6 | no | abstain | - |
| 21 | Bach, BWV 796 Sinfonia X | 5-8 | 5 | yes | 6 | 5H 7E 6S |
| 22 | Chopin, Frédéric Chopin: Étude in E major Op.10 No.3 Tristes | 5-7 | 6 | yes | 6 | 4H 6S |
| 23 | Lemoine, Lemoine: Études enfantines op. 37 no. 12 | 3-5 | 4 | no | abstain | - |
| 24 | Bach, BWV 940: Prelude in D minor (A = 415 Hz) | 5-8 | 5 | yes | 3 | 5E 2H 3S |
| 25 | Scarlatti, Scarlatti 24 | 7-8 | 7 | no | abstain | - |
| 26 | Bach, BWV 930 Little Prelude in G minor | 6-8 | 6 | yes | 2 | 5E 2E 1? 1H 2S |
| 27 | Bertini, Bertini Etude Op.29 No.3 in G Minor. | 4-6 | 5 | no | abstain | - |
| 28 | Bach, BWV 929 Little Prelude in G minor | 5-8 | 5 | yes | 2 | 5E 2E 1? 1? 1H |
| 29 | Field, John Field Nocturne No. 11 | 6-8 | 7 | no | abstain | - |
| 30 | Scarlatti, Domenico Scarlatti - Sonata K. 138 | 6-8 | 6 | no | abstain | - |

## 5. Failure modes

1. **Knowledge, not method, is the limit.** Obscure pieces cannot be judged: 16% abstained at the gate, 23% not placed in all, and 53% in the ungraded sample. A human owner knows fewer pieces than I do.
2. **Anchor noise.** The "known" levels are themselves conversions (Henle level to app level, RCM level to app level). The same work carries 2 and 5 (WTC I Prelude in C). The Notebook and Little Prelude RCM rows put short Bach preludes at levels 5-6 that a teacher would call easy; both of my large misses on Bach Little Preludes and Schumann Op. 15 No. 4 are of this kind. Pairwise judging inherits the noise of the anchor it stops on.
3. **"Harder to play" is not "which grade".** Exam lists weigh musical maturity and repertoire tradition; a pianist asked about technique rates Pleading Child and the short Little Preludes lower than the boards do.
4. **Cross-style pairs are weak.** A Chopin etude against a Bach fugue, or a Romantic piece against a sonatina, has no common yardstick; these steps were the least certain.
5. **Thin ladder at the bottom.** No level 0 anchors, two at level 4, eight at level 1. Easy pieces cannot be placed well (L0-3: 4 of 11 placed).
6. **Early "similar" stop** adopts the anchor's label (42% exact versus 67% when bracketed).
7. **Ambiguous PDMX titles** (movement, arrangement, whole work versus excerpt) make a judgment about a different piece than the file. 
8. **Duplicates** in the proposal list (3 of 30).
9. **Ceiling effect.** Level 8 has 52 anchors and is the top; "within 1" is easy at 7-8.
10. **Order consistency is not informative here.** One inconsistent pair in 108 means little: the same judge gives the same answer. A human judge will be noisier, and the two-order rule exists for that.

## 6. Limits of this test (read before using any number)

- **The judge is a language model, not the owner and not a pianist.** It stands in for "a knowledgeable teacher". The owner is not a piano pedagogue; expect lower accuracy and more abstentions from him.
- **Contamination.** The labels of the whole pool and of the test pieces were visible to me before judging (I read the label list to build the sample), and I know the exam lists. I judged from playing demands, not from the numbers, and several answers disagree with the labels (the six errors above), but these figures are an **upper bound** for a blind human.
- **Small samples.** 33 placed pieces: a 95% interval on "within 1 = 82%" is roughly 66-91%; on "exact = 48%", roughly 32-65%. The combined figures rest on 20 pieces. Style rows rest on 5-12 pieces and are anecdotes.
- **The model is scored in-sample** on its checked-label rows (they enter its fit), which flatters the model; its published floor is only "within 1 at least 50%" (`tests/pieceDifficulty.test.ts`).
- **Truth is noisy** (section 5, item 2), which lowers every figure here for both methods.

## 7. Recommendation

Reliability first, so:

1. **Do not count a pairwise or a combined level as "checked".** "Checked" stays an external source: ABRSM, Trinity, RCM or Henle row (`pieceLabels.ts`). The measured accuracy here (48% exact, 82% within 1) is far below what a label that gates pass rules and path steps should have.
2. **Accuracy threshold before any such label could count as checked enough:** at least 95% within 1 and at least 75% exact, measured blind (hidden labels, no contamination) on at least 100 pieces, with at least two independent judges who must agree within 1, and with the figure held per style and per level band (not just overall). A value that the comparison cannot support at L0-3 (thin ladder) must not count there. By Wilson interval, 33 pieces cannot establish even 90%.
3. **Use it where it is already strong:**
   - As a **disagreement flag.** When the model and a pairwise value differ by more than 1 (39% of placed pieces here), queue the piece for a real source check. Pairwise was the better of the two in that group (10 of 13 versus 3 of 13).
   - As a **range narrower for ungraded pieces**, shown as "estimated, unchecked", only when the placement is bracketed between two anchors, and as a band of plus or minus one level.
   - **Never** to fill a step in the gap matrix (the owner's 2026-12-13 rule: an ungraded piece never covers a step).
4. **Before any further use:** (a) dedupe the 320 ungraded proposals against the library by title, since 3 of 30 sampled were already labelled; (b) add level 0 and level 4 anchors, graded from the boards; (c) resolve the conflicting labels of the same work (WTC I Prelude in C is the one found; a search for others is cheap) by choosing the board listing over the Henle conversion, as the label rules already say; (d) if the owner is to judge, run the same protocol blind with him on 40 pieces first and record his abstention rate; I expect it to be higher than mine.
5. The piece model still reads Bach counterpoint 1 level low on average (bias -1.0, 33% within 1 on 12 pieces here); that, not the pairwise method, is the larger fix for counterpoint.

Files: scratch scripts and per-pair verdicts are in the session scratchpad only (not committed).
