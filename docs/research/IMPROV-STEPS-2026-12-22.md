# Learning to improvise, Levels 0 to 8 (piano): research and spec, version 3, 2026-12-22

Doc status: draft for the owner, v3 (replaces v1 and v2 of the same day). Research and spec only: no app code changed, nothing built, no test or simulation run. Code read on `redesign-v2`.

**Why v3.** v2 put left-hand roles into Improvisation. The owner corrected it: **Improvisation is the right hand's line; the left hand rests or doubles it. A left hand with a job of its own is Solo piano** (his decision of 2026-12-15). §4A says how improvising returns there, §4B what the code needs.

**Why v2.** The owner rejected v1: it covered Levels 0 to 3 in depth and only listed the rest, and it left the rules he had specified as an unordered rotation. v2 starts from his model: **axes, rules on each axis, a combination that changes every round, and more rules together as the level rises.**

## תקציר בעברית

- **המודל שלך הוא השלד.** כל הכללים שקיימים מסודרים כאן בטבלה אחת: ציר מול רמה, מ־<bdi>0</bdi> עד <bdi>8</bdi>. כל כלל נמצא במקום אחד בלבד.
- **בכל רמה אותו מהלך:** לומדים כל כלל לבד על צורה מוכרת, ואז משלבים כללים. השילוב מתחלף בכל סבב ולא חוזר פעמיים ברצף.
- **כמה כללים יחד:** אחד ברמות <bdi>0</bdi> עד <bdi>2</bdi>, שניים ברמות <bdi>3</bdi> עד <bdi>5</bdi>, שלושה ברמות <bdi>6</bdi> עד <bdi>8</bdi>. זה מה שאישרת ב־14 בדצמבר.
- **למה לא פגשת את זה הערב:** ברמה <bdi>0</bdi> אין אף כלל. מתוך <bdi>112</bdi> שורות כללים, <bdi>68</bdi> לא מוגרלות אף פעם. והשאר מופיעים רק אחרי טייק נקי, כתוספת שלא נספרת.
- **לא הייתה נסיגה בכללים עצמם:** הם כתובים בקוד ורובם נמדדים. מה שחסר הוא סדר לימוד, ומקום במסך שבו רואים אותם.
- **תיקון בגרסה הזאת:** אלתור הוא הקו של יד ימין מעל הלהקה. יד שמאל נחה, מכפילה את הקו או מנגנת אותו בעצמה. תפקידי ליווי של יד שמאל עברו לסולו פיאנו, בחלק נפרד.
- **חדש באמת:** <bdi>11</bdi> פריטים, למשל מעבר בין שמיניות לטריולות באמצע משפט. כל השאר הוא סדר וחשיפה.

## 0. Summary

1. **The rules exist.** There are 137 rule cards. 133 suit the piano, and 132 of them sit in exactly one cell of the matrix (§2); the last one, left-hand shells, belongs to Solo piano (§4A).
2. **Nobody teaches them.** They have an opening level but no order, and most never reach the player (§5).
3. **Every level has the same shape** (§3): rules one at a time, then combinations, then the level's existing stages at tempo.
4. **Levels 4 to 8 now have the same depth as 0 to 3**: eight ordered steps each, the rules that follow, sample combinations and what opens the next level.
5. **What is new is small:** 11 items for Improvisation (§6). The rest is order, default and visibility.
6. **Level passes do not change.** The frozen pass rules stay on the plain stages.
7. **Right hand only.** Every step, session and combination is the right hand's line over the band.

**Marks.** **[V]** = I read the page or PDF, or a named repo doc did. **[V-r]** = read through the page-reading tool. **[A]** = owner decision. **[I]** = my own choice, with no published source. **[U]** = not verified, and never the basis of a step.

## 1. The model

1. **Axis.** One thing that can vary: rhythm, notes, targets, line shape, texture, scale, duties, space, register, touch and time, form.
2. **Rule.** One value on an axis: "thirds only", "skip up, step down", "a half step below a chord tone every 8 bars".
3. **Take.** A form, a key, a tempo and a **set of rules**.
   **The band** plays bass and chords. The left hand rests. It may double the line, and four rules give it the line: `lh-line`, `hands-8ve`, `hands-6th`, `hands-10th`.
4. **First alone.** A new rule is met alone, on a form the player already knows, at the start tempo.
5. **Then together.** A rule kept in two sessions may join a combination. A combination holds at most one rule that is not yet kept twice (`SPEC-VARIATION-LOAD` §4.3, §5.4).
6. **How many together** [A, 2026-12-14]:

| Level | Rules together | Example |
|---|---|---|
| 0 to 2 | 1 | variety comes from rule, form, key and tempo |
| 3 to 5 | 2 | 3rd on beat 1 + dense and sparse bars |
| 6 to 8 | 3 | guide-tone endings + dense and sparse + a new register each phrase |

   **How to count [I].** A limit on the notes ("three notes only") and a limit on simple note values or rests ("quarters only", "one bar on, one off") count together as **one** rule. They take choices away and add no demand. Steps 0.2 to 0.4 rely on this.
7. **Never the same set twice in a row.** The picker prefers what this player used least and what goes worst. That selector is built (`variation.ts` `pickConstraints`).
8. **Tempo.** One engine, no ceiling: past the band it keeps climbing (`ladder.ts` `noCeiling`, built). A combination starts slower than its base and climbs towards the base's own clean tempo.
9. **Miss.** Tempo drops first; then one rule comes off; then it comes back (`SPEC-VARIATION-STEPS` §2).

## 2. A. The matrix: axis by level

**How to read it.** Each id appears once, at the level where the rule is **taught**. From then on it stays available at every higher level. **Bold** = new, does not exist yet. A dash = nothing new on that axis; earlier rules keep combining. † = a studio twin of the rule beside it: same idea, one of the two should go.

### 2.1 Notes and rhythm

| L | Rhythm and subdivision | Which notes | Targets |
|---|---|---|---|
| 0 | `one-note` `half-notes` `quarters`; **free time first** | `two-notes` `pool-three` `inside` `scale`† | `target-ct` |
| 1 | **quarters + eighths, both used** | `five-notes` `triad` `pool-ct` | `end-chord-tone` |
| 2 | `triplets`; **+ triplets, each used** | `chord-tones`† `no-roots` `pool-37` `guide-tones`† | `target-3` `target-3`† |
| 3 | `eighths` `same-rhythm` | `upper` | `guide-target` `target-7` `connect` `end-guide` |
| 4 | `offbeats`; **triplet fill** | – | – |
| 5 | **switch eighths and triplets inside a phrase** | – | `guide-beats` |
| 6 | `displace` | – | `target-tension` |
| 7 | `quarter-triplets` `dotted` `double-bar` | `tensions` | `flat9` |
| 8 | `sixteenths`; **groups of 3 over 4** | – | – |

### 2.2 Line, texture and scale

| L | Line shape | Texture and dyads | Scale and rotation |
|---|---|---|---|
| 0 | – | – | one scale |
| 1 | `steps` `no-repeats` | – | a different mode each take |
| 2 | `thirds` `skip-step` `skip-step-rev` `small` `fall` `rise` | – | `blues-scale` `pentatonic` |
| 3 | `fourths` `recover` `arch` `peak-once` | `arpeggio` | dorian and Lydian vamps |
| 4 | `leaps` `sixths` `zigzag` `seq-chords` `fall-chord` | `dyad-3rds` `block-triads` `hands-8ve` | `bebop-scale` `colour`; rotation: a scale a chorus |
| 5 | `chromatic` `chrom-up` | `dyad-6ths` `inversions` `hands-6th` `hands-10th` | `alt-all`; rotation: altered and more, a scale a chorus |
| 6 | – | `block-7ths` `dyad-4ths` `dyad-mixed` | `pent-5th-up`; rotation: every 4 bars |
| 7 | `wide` | **dyads moving by a set skip** | `triad-pair` `pent-super`; rotation: every 2 bars |
| 8 | – | **melody in block chords** | `tritone-sub`; rotation: every chord |
| 8+ | – | – | `side-slip` |

### 2.3 Devices, space and sound

| L | Duties and vocabulary | Space and phrase | Register | Touch and time feel |
|---|---|---|---|---|
| 0 | – | `space` `one-on` | – | – |
| 1 | – | `space-rest` `short-phrases` | `fifth` | – |
| 2 | `duty-chrom` `orn-blue` `todays-lick`; N = 8 bars | `density` `space-call` `repeat-vary` | `reg-top` `reg-low` | `dyn-p` `dyn-f` |
| 3 | – | `start-two` `start-and` `bars-2` `motif` `active` | `reg-switch` `reg-octave` `lh-line` | `dyn-cresc`; swing measured |
| 4 | `approach` `enclose` `use-lick` | `no-one` `sparse` `long-lines` | `reg-wide` | `dyn-accent-off` `ghost` `tf-behind` `tf-ahead` `tf-centre` |
| 5 | `harris` `duty-enc` `enc-ab` `enc-ba` `duty-lick` | `samba-phrase` `clave-two-side` `clave-stroke` `clave-even`; `density` in blocks of 2 | **climb across the chorus** | – |
| 6 | `enc-step` `enc-bebop` `lick-new-key` `quote-head`; N = 4; **Harris thirds** | `motif-dev` `clave-ponche`; `density` with unbroken eighths | – | – |
| 7 | `enc-delayed` `pivot` `lick-varied`; N = 2; **3 up to ♭9** | **phrases of 3 and 5 bars** | – | – |
| 8 | `lick-three`; N = every chord | – | – | accents carry the groups of 3 |

### 2.4 Form and harmony

This axis is the stages, not rules. All are played by the right hand over the band.

| L | Existing stages, in path order |
|---|---|
| 0 | drone 0a; calls 0b; I–V 0c; unseen 0u |
| 1 | one-chord mode vamp 1a; quick study 1b; calls 1c; I–V ×2 1d; unseen 1u |
| 2 | basic blues 2a; I–IV–V 2b; two-bar motif 2c; 2q; 2u |
| 3 | blues ×2 3a; I–vi–ii–V 3b; ii–V–I 3d; 16-bar vamp 3c; 3q; 3u |
| 4 | ii–V–I ×2 4c; jazz blues 4a; minor i–iv–V 4b; swing, rock, Latin 4d; modal tune 4e; 4q; 4u |
| 5 | Harris intro 5e; minor ii–V–i 5a; two chords a bar 5b; 3/4 5d; Latin 5c; 5q; 5u |
| 6 | one-bar motif 6d; Harris on ii–V–I 6e; a standard 6a; bebop blues 6b; whole AABA 6g; ballad 6f; 6u |
| 7 | key changes 7b; minor standard 7c; Harris and pivot on ii–V–I 7f; whole rhythm changes 7a; superimposition 7e; Harris in context 7d; 7u |
| 8 | tritone blues 8e; modal 8b; double-time ballad 8c; bebop at tempo 8a; 5/4 8d; distant keys 8f; 8u |

**Five stages were built around the left hand** and are right hand only here: 4q and 5q (a written bass line), 6e and 7f ("Comp and solo") and 8b (left hand in 4ths). Their left-hand versions belong to §4A. 6e and 7f need new names, because "Comp and solo" promises a left hand.

### 2.5 His named rules, one by one

| He named | Where | State |
|---|---|---|
| Dense bars against sparse bars | L2 `density`; blocks of 2 bars at L5; unbroken eighths in the dense bars at L6 | exists |
| Right hand all in dyads at a set interval | L4 `dyad-3rds`, L5 `dyad-6ths`, L6 `dyad-4ths`, `dyad-mixed` | exists |
| Set interval skips | L2 `thirds`, L3 `fourths`, L4 `sixths`; **dyads that move by a set skip** at L7 | lines exist, dyads new |
| Skip up and step down, or the reverse | L2 `skip-step`, `skip-step-rev` | exists |
| Only block chords | L4 `block-triads`, L6 `block-7ths` | exists |
| Only inversions | L5 `inversions` | exists |
| Only arpeggios | L3 `arpeggio` | exists |
| Rotating scale over the dominant | one scale a chorus at L4 (`colour`), altered at L5 (`alt-all`), every 4 bars at L6, every 2 at L7, every chord at L8 | exists |
| A chromatic note under a chord tone every N bars | L2 `duty-chrom`: every 8 bars; 4 at L6; 2 at L7; every chord at L8 | exists |
| An enclosure | L5 `duty-enc`, with the same N | exists |
| A specific lick | L2 `todays-lick`; L5 `duty-lick` every 8 bars, falling the same way | exists |
| Eighths against triplets | **mix of note values** at L1 (quarters, eighths) and L2 (triplets) | measure is new |
| Triplet fills | L4 **triplet fill** | new |
| Switching mid-phrase | L5 **switch inside a phrase** | new |
| Later quarter-note triplets, double time | L7 `quarter-triplets`, `double-bar`; L8 `sixteenths` | exists, not drawn |
| My proposals he received: phrase starts and lengths, register, accents, same rhythm with new notes, 3 over 4 | L3 `start-two`, `start-and`, `same-rhythm`, `reg-switch`; L4 `dyn-accent-off`; L5 **climb across the chorus**; L7 `dotted`, **3- and 5-bar phrases**; L8 **groups of 3 over 4** | mostly exist |
| The left hand improvises; both hands at an octave, 6th or 10th | L3 `lh-line`; L4 `hands-8ve`; L5 `hands-6th`, `hands-10th` | exists |
| Crushed blue third | L2 `orn-blue` | exists |

### 2.6 Rules whose level moves

The code gives most rules an opening level. I keep it unless there is a reason. These 43 move:

| Reason | Rules: from → to |
|---|---|
| Level 0 needs its first rules (Berklee, Trinity Initial) | `half-notes` 1→0, `one-note` 1→0, `one-on` 1→0, `pool-three` 1→0, `quarters` 1→0, `scale` 1→0, `space` 2→0, `two-notes` 1→0 |
| Earlier, because a stage at that level already asks for it, or the forms allow it | `end-chord-tone` 2→1, `five-notes` 4→1, `repeat-vary` 3→2, `space-call` 3→2 |
| Later, because it needs a skill or a form taught first [I] | `blues-scale` 1→2, `triplets` 1→2, `arch` 2→3, `eighths` 1→3, `end-guide` 2→3, `start-two` 2→3, `bebop-scale` 3→4, `fall-chord` 2→4, `leaps` 2→4, `no-one` 3→4, `offbeats` 1→4, `chrom-up` 3→5, `chromatic` 3→5, `clave-even` 3→5, `clave-stroke` 3→5, `clave-two-side` 3→5, `samba-phrase` 3→5, `clave-ponche` 4→6, `displace` 4→6, `motif-dev` 4→6, `pent-5th-up` 3→6, `target-tension` 4→6, `dotted` 4→7, `double-bar` 5→7, `flat9` 3→7, `quarter-triplets` 4→7, `tensions` 4→7, `wide` 4→7, `sixteenths` 5→8, `tritone-sub` 5→8, `side-slip` 5→8+ |

**Conflict to settle:** `piano-depth/D` D4.1 puts tensions-only, displacement and outside playing Beyond Level 8, while the code opens them at L4 to L5. I place tensions at L7, displacement at L6 and outside playing beyond L8 [I].

### 2.7 Outside the matrix

`imply-roots` (bass), `one-string`, `double-stops`, `octaves` (guitar). The piano has its own octave and dyad rules.

**Piano, but not Improvisation:** `lh-shells` is a left-hand role. It moves to Solo piano · Left-hand harmony (§4A).

### 2.8 Missing cells: the 11 new items

| # | Item | Axis · level | Basis |
|---|---|---|---|
| N1 | Free-time first take on the drone | rhythm · 0 | [A] rubato rule |
| N3 | Mix of note values: each asked value really used | rhythm · 1 and 2 | Trinity order [V]; [A] |
| N4 | Triplet fill: one bar in four | rhythm · 4 | [A]; level [I] |
| N5 | Switch between eighths and triplets inside a phrase | rhythm · 5 | [A] |
| N6 | The line climbs across the chorus | register · 5 | [A]; level [I] |
| N7 | Harris thirds: skip a step of the 6th-diminished scale | duties · 6 | owner-verified [A] |
| N8 | 3 up to ♭9 over V | duties · 7 | owner-verified [A] |
| N9 | Dyads that move by a set skip | texture · 7 | [A]; level [I] |
| N10 | Phrases of 3 and 5 bars | space · 7 | sent to the owner; level [I] |
| N11 | Groups of three over 4/4, by accent | rhythm · 8 | [A] "top levels"; needs velocity |
| N12 | Melody in block chords (locked hands) | texture · 8 | Levine's topic order [V] in repo; may belong in Solo piano: ask at design |

N2 (a held open 5th in the left hand) moved to Solo piano, §4A.

**Held, not placed:** four-note cell permutations (Bergonzi) and a bebop grace note. No verified source.

## 3. B. The path through every level

**Each level runs in three stages.**
- **Stage 1, the path:** the ordered steps in the table. One new thing each.
- **Stage 2, the other rules:** the rest of the level's rules, one at a time, in the order given, on forms already cleared. They may overlap with stage 3.
- **Stage 3, combinations:** the level's number of rules together, a different set every round, while the plain stages climb to their target.

**Opening the next step:** one clean take at the start tempo with the rule kept. Two steps clean at first try jump to the level's last step. Later steps are folded, never locked.
**Opening the next level:** unchanged. The plain stages at target tempo, in the level's keys, in separate sessions, then the round.

In the tables, ♩ is the start and the stage's existing target. Tempo goes on past the target.

### 3.1 Level 0: say something with very little

| Step | Task | Notes | Rhythm | Form | Hands | ♩ start → target | Rule and pass | New | Source |
|---|---|---|---|---|---|---|---|---|---|
| **0.1** | One note, your own time | 1, the tonic | free, long and short | held drone, no click | R | none | One pitch in ≥ 90 % of ≥ 8 notes, two clearly different lengths **(guess)** | the act itself | Berklee "Playing the Tonic"; free time [A] |
| **0.2** | The same note with the click | 1 | halves, quarters | drone, pattern | R | 60 → 72 | One note; both values used; pattern kept (≥ 85 % of bars) | pulse | Trinity Initial; RSL Debut ♩60 |
| **0.3** | Two notes | tonic + the step above | same | same | R | 60 → 72 | At most two notes | 2nd note | Berklee L2 |
| **0.4** | Three notes | 1 2 3 of the key | same | same | R | 60 → 72 | At most three notes | 3rd note | Berklee L2; ABRSM G1 echo (a 3rd) |
| **0.5** | Answer a phrase | the same three | same | four 2-bar calls (0b) | R | 60 → 80 | 3 of 4 answers, in time, not an echo | listening | ABRSM G1; Berklee L2 |
| **0.6** | The chord changes | the same three | same | I–V–V–I (0c) | R | 60 → 80 | A chord tone at each change (≥ 80 %) | 2nd chord | Trinity Initial |
| **Check** | Unseen I–V (0u) | free | free | 4 bars | R | 60 → 72 | As today | – | Trinity Initial |

Step 0.6 works because C, D and E already contain a chord tone of both C (C, E) and G (D).

**On the path:** `one-note` `two-notes` `pool-three` `target-ct` `inside`.
**Then, one at a time:** `half-notes` → `quarters` → `one-on` → `space`.
**Rounds:** none together yet. A round changes the rule, the note, the key or the form: one note in F · three notes, one bar on and one off · halves only on I–V.
**Then Level 1, when the player can:** keep a pulse, rest on purpose, answer, and hear one chord change.

### 3.2 Level 1: eighths, five notes, chord tones

| Step | Task | Notes | Rhythm | Form | Hands | ♩ | Rule and pass | New | Source |
|---|---|---|---|---|---|---|---|---|---|
| **1.1** | One note, now with eighths | 1 | quarters + eighths | one-chord vamp (1a) | R | 70 → 96 | One note; both values used | eighths | Trinity G1; RSL G1 ♩70 |
| **1.2** | Five notes in one hand position | first 5 of the scale | same | 1a, straight | R | 70 → 96 | Within a fifth | 5 notes | Aebersold "first five"; ABRSM G1 five-note scale |
| **1.3** | The same, swung | same | swung eighths | 1a, swing | R | 70 → 96 | Within a fifth; swing kept | swing | ABRSM "straight 8s or swing" |
| **1.4** | Two bars given, two yours | range a 4th | straight again | quick study (1b) | R | 70 → 90 | Given bars right, no pause, ends on a chord tone | carrying on | ABRSM G1 |
| **1.5** | Call and response over I–V | five notes | same | 1c | R | 70 → 96 | 3 of 4 answers | calls over changes | ABRSM G1 |
| **1.6** | Chord tones only | 1 3 5 of each chord | same | I–V, 8 bars (1d) | R | 70 → 96 | ≥ 85 % chord tones | chord-tone pool | Berklee, chord tones first |
| **Check** | Unseen I–V ×2 (1u) | free | free | 8 bars | R | 70 → 90 | As today | – | Trinity G1 |

**On the path:** `fifth` `end-chord-tone` `triad` `pool-ct`.
**Then, one at a time:** `steps` → `no-repeats` → `short-phrases` → `space-rest` → `five-notes`.
**Rounds:** one rule at a time, on changing forms: steps only on the G mixolydian vamp · a bar of rest on I–V · chord tones in F, then in G.
**Then Level 2, when the player can:** mix quarters and eighths, straight and swung, and hit chord tones on I–V.

### 3.3 Level 2: the blues, 3rds and 7ths

| Step | Task | Notes | Rhythm | Form | Hands | ♩ | Rule and pass | New | Source |
|---|---|---|---|---|---|---|---|---|---|
| **2.1** | One note a phrase, through 12 bars | 1, may change between phrases | quarters + swung eighths | basic blues (2a) | R | 80 → 112 | One note a phrase | 12-bar form | Aebersold p. 33 (feel the roots first on a blues) |
| **2.2** | Add triplets | same | + triplets | 2a | R | 80 → 112 | One note a phrase; each value used | triplets | Siskind's swing triplet; placement [I] |
| **2.3** | Blues scale | minor pentatonic, then the blue note | same | 2a | R | 80 → 112 | Blues scale of the key | new scale | Berklee L4 and L5; ABRSM G2 (repo) |
| **2.4** | Land on the 3rd | 3rd on beat 1, then free | quarters + eighths | I–IV–V (2b) | R | 80 → 112 | The 3rd on beat 1 in ≥ 80 % of changes | a target | Andersen; Trinity G2 chords |
| **2.5** | 3rds and 7ths only | 3 and 7 | halves + quarters, then freer | 2a | R | 80 → 112 | ≥ 85 % 3rds or 7ths | the 7th | Andersen pp. 3 to 8 |
| **2.6** | Ask and answer yourself | blues scale | your rhythm, repeated | 2a, plain stage | R | 80 → 112 | As stage 2a today | your own call | Berklee L4 rhythmic motifs |
| **2.7** | Develop a motif | the motif's notes | + dotted | 2c | R | 80 → 100 | As stage 2c today | development | Trinity G2 |
| **Check** | Quick study, unseen I–IV–V (2q, 2u) | range a 5th; free | free | 2 + 2; 8 bars | R | 80 → 100 | As today | – | ABRSM G2; Trinity G2 |

**On the path:** `one-note` `triplets` `blues-scale` `target-3` `pool-37` `space-call` `repeat-vary`.
**Then, one at a time:** `thirds` → `skip-step` → `skip-step-rev` → `density` (one bar full, one thin) → `small` → `fall` → `rise` → `pentatonic` → `no-roots` → `duty-chrom` (every 8 bars) → `orn-blue` → `todays-lick` → `reg-low` → `reg-top` → `dyn-p` → `dyn-f`.
**Rounds:** one rule at a time, a different one each round: skip up, step down on the blues · dense and sparse bars on I–IV–V · thirds only in D minor · a chromatic note every 8 bars on the blues.
**Then Level 3, when the player can:** keep the 12-bar form, aim at 3rds and 7ths, and bring an idea back.

### 3.4 Level 3: connect the chords

| Step | Task | Notes | Rhythm | Form | Hands | ♩ | Rule and pass | New | Source |
|---|---|---|---|---|---|---|---|---|---|
| **3.1** | Two choruses that differ | blues scale + 3rds | mixed | blues ×2 (3a) | R | 90 → 126 | As stage 3a today | length | stage as built |
| **3.2** | Arpeggios through four chords | chord tones | eighths | I–vi–ii–V (3b) | R | 90 → 120 | ≥ 90 % chord tones | ii and vi | Berklee (arpeggios, then chord groups); Trinity G3 (ii) |
| **3.3** | Guide-tone line on ii–V–I | 3 and 7, nearest one | halves, quarters | first ii–V–I (3d) | R | 90 → 120 | ≥ 85 % 3rds or 7ths | ii–V–I | Andersen; Siskind (ii–V–I after drone) |
| **3.4** | A free line that lands | any; 3 or 7 at each change | eighths | 3d, plain stage | R | 90 → 120 | As stage 3d today | filling the gaps | Berklee L7 then L8 |
| **3.5** | The full scale | all 7 of the mode | mixed | 16-bar vamp (3c) | R | 90 → 120 | As stage 3c today | the whole mode | Berklee L8; ABRSM G3 Lydian (repo) |
| **3.6** | Start off beat 1 | chord tones | start on beat 2 | 3b, plain stage | R | 90 → 120 | As stage 3b today | phrase start | stage as built [I] |
| **Check** | Quick study, unseen (3q, 3u) | range a 6th; free | free | 4 + 4; 8 bars | R | 90 → 110 | As today | – | ABRSM G3; Trinity G3 |

In 3.3 the lines are F–F–E and C–B–B over Dm7, G7, Cmaj7: a half step at most.

**On the path:** `arpeggio` `pool-37` `guide-target` `start-two`.
**Then, one at a time:** `fourths` → `recover` → `arch` → `peak-once` → `end-guide` → `target-7` → `connect` → `upper` → `eighths` → `same-rhythm` → `start-and` → `bars-2` → `motif` → `active` → `reg-switch` → `reg-octave` → `lh-line` → `dyn-cresc`.
**Combinations, 2 together:** 3rd on beat 1 + dense and sparse bars · arpeggios only + a new register each phrase · thirds + a bar of rest · 3rds and 7ths only + within one octave.
**Then Level 4, when the player can:** cross a ii–V–I on guide tones, and keep two rules together.

### 3.5 Level 4: approach the chords, and give the time a shape

| Step | Task | Notes | Rhythm | Form | Hands | ♩ | Rule and pass | New | Source |
|---|---|---|---|---|---|---|---|---|---|
| **4.1** | Slide into each chord | a half step into a chord tone | eighths | ii–V–I ×2 (4c) | R | 100 → 144 | `approach`, 75 % of changes | approach notes | Berklee lesson 9; owner's lick 1 [A] |
| **4.2** | A triplet fill | blues scale, chord tones | eighths; triplets one bar in four | jazz blues (4a) | R | 100 → 144 | **triplet fill** (N4) | placing triplets | [A]; Siskind's triplet |
| **4.3** | Between the beats | as before | only the "ands" | 4a | R | 100 → 144 | `offbeats`, 80 % | syncopation | Trinity G4 [V] |
| **4.4** | Two notes at a time | 3rds in the scale | quarters | minor i–iv–V (4b) | R | 100 → 132 | `dyad-3rds`, 85 % | dyads | [A]; ABRSM G5 dyads (repo) |
| **4.5** | Carry a motif through the chords | one shape, moved | free | 4b | R | 100 → 132 | `seq-chords`, 75 % | sequence | [A]; Trinity motivic test |
| **4.6** | Hear the scale over V | the scale's colour notes | eighths | 4c | R | 100 → 144 | `colour`, 75 % of the spans | one new scale a chorus | scale rotation [A] |
| **4.7** | Behind the beat | chord tones | quarters | 4a, swing | R | 100 → 132 | `tf-behind`, 10 to 70 ms late | placement | [A]; needs a 4-bar baseline first |
| **4.8** | A tune with two scales | dorian, moving up | mixed | modal tune (4e) | R | 100 → 144 | as stage 4e today | the scale moves at the bridge | ABRSM G4 (repo) |
| **Check** | Quick study; unseen (4q, 4u); three feels (4d) | free | free | 4 + 4; 12 bars | R | 100 → 132 | as today | – | ABRSM G4, Trinity G4 [V] |

**On the path:** `approach` `offbeats` `dyad-3rds` `seq-chords` `colour` `tf-behind`.
**Then, one at a time:** `sixths` → `leaps` → `zigzag` → `fall-chord` → `no-one` → `sparse` → `long-lines` → `reg-wide` → `enclose` → `use-lick` → `bebop-scale` → `block-triads` → `hands-8ve` → `dyn-accent-off` → `ghost` → `tf-ahead` → `tf-centre`.
**Combinations, 2 together:** approach each chord + dense and sparse bars · 3rds in the right hand + a bar of rest · a sequence + a new register each phrase · colour notes + within one octave · behind the beat + 3rd on beat 1.
**Then Level 5, when the player can:** approach a target on time, use triplets on purpose, and play three feels.

### 3.6 Level 5: bebop language, minor, two chords a bar

| Step | Task | Notes | Rhythm | Form | Hands | ♩ | Rule and pass | New | Source |
|---|---|---|---|---|---|---|---|---|---|
| **5.1** | Harris's line | chord tones on the beat, steps between | eighths | ii–V–I (5e) | R | 100 → 144 | `harris`, 75 % on this stage | the Harris rule | owner-verified [A] |
| **5.2** | Change gear inside a phrase | as before | eighths ↔ triplets | jazz blues (4a), known | R | 110 → 144 | **switch** (N5) | switching | [A] |
| **5.3** | Circle the target | above and below a chord tone | eighths | minor ii–V–i (5a) | R | 110 → 160 | `enc-ab`, then `enc-ba`, once in 4 bars, 75 % | enclosure | [A]; Berklee lessons 9 and 10 |
| **5.4** | Altered on every dominant | altered scale on V | eighths | 5a | R | 110 → 160 | `alt-all`, 85 % | altered sound | owner 2026-12-21 [A] |
| **5.5** | 3rds and 7ths at double speed | 3 or 7 on beats 1 and 3 | eighths | rhythm A (5b) | R | 110 → 160 | `guide-beats`, 80 % | two chords a bar | Andersen; Trinity G5 stylistic [V] |
| **5.6** | 6ths and inversions | 6ths; then chord positions | quarters | waltz blues (5d) | R | 110 → 150 | `dyad-6ths` 85 %, then `inversions` 80 % | wider dyads, then chords | [A] |
| **5.7** | Say your lick | one learned lick | the lick's | Latin form (5c) | R | 110 → 150 | `duty-lick`, every 8 bars, 75 % | using a lick on purpose | [A] |
| **5.8** | Two bars full, two bars thin | free | dense: 5+ notes a bar | 5c | R | 110 → 150 | `density` in blocks of 2, 75 % | longer contrast | [A] |
| **Check** | Quick study with dyads; unseen (5q, 5u) | free | free | 4 + 4; 12 bars | R | 110 → 130 | as today | – | ABRSM G5, Trinity G5 [V] |

**On the path:** `harris` `enc-ab` `enc-ba` `alt-all` `guide-beats` `dyad-6ths` `inversions` `duty-lick`.
**Then, one at a time:** `duty-enc` → `chrom-up` → `chromatic` → `hands-6th` → `hands-10th` → the line climbs across the chorus (N6). Latin style only: `samba-phrase` → `clave-two-side` → `clave-stroke` → `clave-even`.
**Combinations, 2 together:** an enclosure every 8 bars + a new register each phrase · altered on V + dense and sparse bars · inversions + a bar of rest · 3 or 7 on beats 1 and 3 + a lick every 8 bars · switching gear + within one octave.
**Then Level 6, when the player can:** play Harris's line and an enclosure in time, on two chords a bar.

### 3.7 Level 6: whole tunes, three rules together

| Step | Task | Notes | Rhythm | Form | Hands | ♩ | Rule and pass | New | Source |
|---|---|---|---|---|---|---|---|---|---|
| **6.1** | One bar becomes sixteen | the motif | the motif's | one-bar motif (6d) | R | 100 → 140 | `motif-dev`, 75 % | long development | Trinity G6 [V] |
| **6.2** | Move the motif a beat | the motif | shifted | 6d | R | 100 → 140 | `displace`, 75 % | displacement | [A]; level [I] |
| **6.3** | Harris on a short form | chord tones on the beat | eighths | ii–V–I ×2 (6e) | R | 100 → 150 | `harris` 85 %, 3rd or 7th at each change and each phrase end | the stricter Harris share, resolved endings | owner-verified [A] |
| **6.4** | The same on a standard | chord tones on the beat | eighths | a standard (6a) | R | 120 → 180 | `harris` 85 %, 3rd or 7th at each phrase end | 32 bars, key areas | [A]; ABRSM Performance G6 (repo) |
| **6.5** | The bebop enclosures | step above; then four notes round the target | eighths | bebop blues (6b) | R | 120 → 180 | `enc-step`, then `enc-bebop`, once in 4 bars | longer enclosures | [A] |
| **6.6** | A new scale every 4 bars | the scale shown | eighths | whole AABA (6g) | R | 120 → 180 | `colour`, 75 % | faster scale changes | scale rotation [A] |
| **6.7** | Speak in chords | 7th chords, voice-led | half notes, quarters | ballad (6f) | R | 56 → 72 | `block-7ths`, 85 % | 7th-chord texture | [A]; Levine order (repo) |
| **6.8** | Start on a colour | 9, 11 or 13 at each change | mixed | 6a | R | 120 → 180 | `target-tension`, 80 % | tensions as targets | [A] |
| **Check** | Unseen, 16 bars with 7ths (6u) | free | free | 16 bars | R | 110 → 140 | as today | – | Trinity G6 [V] |

**On the path:** `motif-dev` `displace` `enc-step` `enc-bebop` `block-7ths` `target-tension`.
**Then, one at a time:** `lick-new-key` → `dyad-4ths` → `dyad-mixed` → `pent-5th-up` → Harris thirds (N7) → `quote-head` (needs a public-domain tune). Latin style only: `clave-ponche`.
**Combinations, 3 together:** guide-tone endings + dense and sparse + a new register each phrase · 7th chords only + dense and sparse + top register · an enclosure every 4 bars + colour notes + within one octave · start on a colour + a bar of rest + off-beat accents.
**Then Level 7, when the player can:** hold a 32-bar form with three rules in force.

### 3.8 Level 7: all keys, moving centres, cross-rhythm

| Step | Task | Notes | Rhythm | Form | Hands | ♩ | Rule and pass | New | Source |
|---|---|---|---|---|---|---|---|---|---|
| **7.1** | Follow the key | 3 or 7 at each change | eighths | key changes (7b) | R | 132 → 192 | as stage 7b today | modulation | ABRSM Performance G7 (repo) |
| **7.2** | Find the ♭9 | ♭9 on every V | eighths | minor standard (7c) | R | 132 → 192 | `flat9`, 75 % | ♭9 as a target | [A] |
| **7.3** | Delay the landing | round the target first | eighths | 7c | R | 132 → 192 | `enc-delayed`, once in 4 bars, 75 % | late resolution | [A] |
| **7.4** | Pivot | arpeggio up, scale down | eighths | ii–V–I (7f), then rhythm changes (7a) | R | 120 → 176; 132 → 200 | `pivot`, once in 4 bars, 75 % | the pivot, then 32 fast bars | Harris, owner-verified [A] |
| **7.5** | Structures on top | triad pairs; then a pentatonic | eighths | superimposition (7e) | R | 120 → 176 | `triad-pair`, then `pent-super`, 85 % | superimposition; scale every 2 bars | [A]; order [I] |
| **7.6** | Three over two | chord tones | quarter-note triplets | known blues (4a) | R | 132 → 160 | `quarter-triplets`, 80 % | cross-rhythm | [A] "later" |
| **7.7** | One bar in double time | scale, by step | 16ths one bar in four | ballad (6f) | R | 56 → 72 | `double-bar`, 75 % | double time | [A]; Trinity G5 semiquavers [V] |
| **7.8** | Harris in context | chord tones on the beat | eighths | blues and rhythm A (7d) | R | 132 → 184 | `harris`, 85 % | the rule by itself, on fast tunes | owner-verified [A] |
| **Check** | Unseen with secondary dominants (7u) | free | free | 16 bars | R | 120 → 150 | as today | – | Trinity G7 [V] |

**On the path:** `flat9` `enc-delayed` `pivot` `triad-pair` `pent-super` `quarter-triplets` `double-bar`.
**Then, one at a time:** `tensions` → `wide` → `lick-varied` → 3 up to ♭9 (N8) → dyads that move by a set skip (N9) → `dotted` → phrases of 3 and 5 bars (N10).
**Combinations, 3 together:** ♭9 on every V + dense and sparse + a new register each phrase · quarter-note triplets + start on a colour + full range · mixed dyads + a bar of rest + low register · tensions only + sparse + within one octave.
**Then Level 8, when the player can:** do all this in 12 keys.

### 3.9 Level 8: freedom at tempo

| Step | Task | Notes | Rhythm | Form | Hands | ♩ | Rule and pass | New | Source |
|---|---|---|---|---|---|---|---|---|---|
| **8.1** | The tritone sub on top | the sub's scale on V | eighths | Bird blues (8e) | R | 140 → 200 | `tritone-sub`, 60 % | substitution in the line | [A] |
| **8.2** | Wide and open | 4ths and wider, pentatonics | mixed | modal (8b) | R | 132 → 200 | as stage 8b today | sus and 4ths | Levine order (repo) |
| **8.3** | Long double time | scale, by step | sixteenths | ballad (8c) | R | 56 → 72 | `sixteenths`, 80 %; then stage 8c | sustained 16ths | [A] |
| **8.4** | Bebop at tempo | Harris line, enclosures | unbroken eighths | blues, rhythm A (8a) | R | 160 → 220 | as stage 8a today | speed, 3 choruses | [A] |
| **8.5** | Threes over four | free | accent every third eighth | known blues (4a) | R | 144 → 200 | **groups of 3** (N11) | cross-accent | [A] |
| **8.6** | Five beats | two scales | start on beat 2 | 5/4 (8d) | R | 120 → 160 | as stage 8d today | odd meter | Trinity G8 [V] |
| **8.7** | Distant keys | 3 or 7 at each change | eighths | Coltrane-type changes (8f) | R | 120 → 180 | as stage 8f today | a scale on every chord | [A] Q18 |
| **8.8** | Three licks in a chorus | your vocabulary | your licks' | v8 | R | 160 → 220 | `lick-three` | free use of vocabulary | [A] |
| **Check** | Unseen with 9ths and sus (8u) | free | free | 16 bars | R | 120 → 160 | as today | – | Trinity G8 [V] |

**On the path:** `tritone-sub` `sixteenths` `lick-three`.
**Then:** melody in block chords (N12). Every duty now falls on every chord.
**Combinations, 3 together:** the tritone sub + dense and sparse + a new register each phrase · sixteenths + 3 or 7 on beats 1 and 3 + full range · an approach note on every chord + colour notes + behind the beat.
**Beyond Level 8:** `side-slip`, trading fours, ♩240 and up, stride under a solo. No further level; tempo and combinations keep rising.

### 3.10 The 99 challenges as ready-made combinations

A studio challenge is a combination with a name. Each one joins at the level where **all** its rules have been taught, and not below its own level. The picker can then offer it as one round. 94 suit the piano.

| L | Challenges |
|---|---|
| 1 | Two-note story · Three-note melodies · Long tones over the changes · One hand position · Triads only · Air between ideas |
| 2 | Arpeggios through the changes · Triplet feel · Resolve every phrase · Build up · Today's lick · A bar to breathe |
| 3 | Question and answer · Guide-tone line · Hit the 3rd · Hit the 7th · Leave the root to the bass · One blues scale over everything · Through the bar line · Scale lines · Keep moving · A line you could sing · Thirds only · Leap and recover · The eighth-note river · Enter on the "and" · One rhythm, new notes · Arches · Develop a motif · One climax · Guide-tone landings · Repeat and vary · Enter on 2 · The 3rd on the one |
| 4 | One-note swing · Pentatonic per chord · Enclosures · Fourths · Wide intervals · Zigzag · Off the beat · Skip the downbeat · Storyteller · Approach every chord · Work a lick in · Lay back · The bebop scale · Fall through the changes · Touch · Accent the "ands" |
| 5 | Above and below · Below and above · A lick every 4 bars · Altered dominants · Climb into it · Phrases from the 2-side · Play over the clave · Trading over a montuno · A samba phrase |
| 6 | Color notes · 3 to 9 · No scale runs · Chromatic line · A small room · Long breath · Three notes, no downbeats · Bebop test · Modern colors · Connected eighths · Arpeggio architect · Barry’s eighth-note line · Enclose the 3rd · The bebop enclosure · A lick in a new key · Dialogue with a motif · Shift the motif · Pentatonic a 5th up · Land on the ponche · Bossa: say it and wait |
| 7 | Float over the time · Three over four · Pivot from the "and" · Delay the resolution · Triad pairs with space · Pentatonic colors · A lick, varied · Double up · Find the ♭9 · Only the colors · Wide open |
| 8 | Double time · Three different licks · The tritone sub on top |
| 8+ | Out and back in |

A challenge with more rules than its level allows (§1, item 6) waits until the count opens: Question and answer (2 → 3), Guide-tone line (2 → 3), 3 to 9 (3 → 6), One blues scale over everything (2 → 3), Keep moving (1 → 3), A line you could sing (2 → 3), No scale runs (4 → 6), Chromatic line (5 → 6), A small room (3 → 6), Long breath (4 → 6), Three notes, no downbeats (4 → 6), Bebop test (5 → 6), Connected eighths (5 → 6), Arpeggio architect (5 → 6), Barry’s eighth-note line (5 → 6), Bossa: say it and wait (2 → 6). Connected eighths and Arpeggio architect have four rules, more than any level allows: drop one from each.
Rules are counted as in §1, item 6; "in the scale" is always on and not counted.

## 4. C. What a session looks like

Five takes in a row. **New** marks the one new thing. The session never repeats a set, changes form often, and meets space, a duty and a line or texture rule where the level has them.

### Level 1

The player knows one and three notes. Right hand over the band.

| Take | Rule | Form | Hands | ♩ | Why this one |
|---|---|---|---|---|---|
| 1 | One note, **quarters and eighths** | dorian vamp (1a) | R | 70 | today's new value, on known notes |
| 2 | Five neighbouring notes | mixolydian vamp (1a) | R | 76 | known rule, new scale |
| 3 | Answer the call | four calls (1c) | R | 76 | a rest from rules, ears on |
| 4 | 1, 3 and 5 of each chord | I–V ×2 (1d) | R | 70 | next step on the path |
| 5 | A bar of rest between phrases | vamp, swing (1a) | R | 80 | space; take 1's eighths return inside it |

### Level 4

Two rules together.

| Take | Rules | Form | Hands | ♩ | Why this one |
|---|---|---|---|---|---|
| 1 | Approach each chord | ii–V–I (4c), F | R | 116 | warm start on a kept rule |
| 2 | **Triplet fill**, alone | jazz blues (4a), C | R | 100 | new, so alone and slow |
| 3 | Approach each chord + dense and sparse bars | 4c, F | R | 104 | two kept rules together |
| 4 | 3rds in the right hand + a bar of rest | minor i–iv–V (4b), D minor | R | 100 | another texture, another key |
| 5 | 3rd on beat 1 + within one octave | jazz blues (4a), C | R | 108 | an L2 and an L3 rule on today's form |

### Level 7

Three rules together, all 12 keys.

| Take | Rules | Form | Hands | ♩ | Why this one |
|---|---|---|---|---|---|
| 1 | 3 or 7 at each change + a new register each phrase + a bar of rest | key changes (7b) | R | 144 | three kept rules on the main form |
| 2 | **♭9 on every V**, alone | minor standard (7c), G minor | R | 132 | new, so alone |
| 3 | Both hands a 10th apart + dense and sparse + each phrase grows | jazz blues (4a), E♭ | both, one line | 120 | the left hand doubles the line; it does not accompany |
| 4 | Pivot every 4 bars, alone | rhythm changes (7a), B♭ | R | 138 | a device duty on a fast form |
| 5 | One bar in four in double time + a new register each phrase + behind the beat | ballad (6f) | R | 58 | tempo contrast; a 4-bar baseline first |

All tempos are examples. The engine sets them from the learner's own takes.

## 4A. Improvising in Solo piano

**The line between the areas** [A, 2026-12-15]:

| Area | Right hand | Left hand |
|---|---|---|
| Improvisation | the improvised line | rests, doubles the line, or plays the line |
| Solo piano | a melody **or** an improvisation | a job of its own: bass or chords |
| Comping | chords | bass, or both hands share the chords |

**Where it lives.** Solo piano already has the right places: **Bass** (roots, fifths, bass lines) and **Left-hand harmony** (shells, rootless chords, comping rhythms). The left hand's job decides which one.

**When a pair opens** (`SPEC-SOLO-PIANO` §10.2, applied here):
1. The left-hand pattern is clean **alone**.
2. The right-hand step is already cleared **in Improvisation**.
3. Then the two are put together. **Being together is the one new thing:** same form, same rule, back to the start tempo.

After that, change one side at a time: a new right-hand rule over the same left hand, **or** a new left hand under the same rule. The weaker side sets the level. A strong left hand never waits inside Improvisation, and a strong line never waits for the left hand.

| L | Left hand (existing ladder) | Area | Right hand brings | Form |
|---|---|---|---|---|
| 0 | a held open 5th (N2, **new**), then the root, V0 | Bass | three notes (0.4), chord tone on the change (0.6) | drone, then I–V |
| 1 | root and 5th, V1 | Bass | chord tones only (1.6) | I–V ×2 |
| 2 | root and 7th, V2 | Left-hand harmony | 3rds and 7ths only (2.5) | blues |
| 3 | shells, V3; then half notes | Left-hand harmony | a line that lands on 3 or 7 (3.4) | ii–V–I |
| 4 | rootless A/B, V4 | Left-hand harmony | approach each chord (4.1) | ii–V–I ×2 |
| 5 | 3rd on top, V5; then Charleston on a known voicing | Left-hand harmony | Harris's line (5.1) | ii–V–I |
| 6 | bass in 2, W1; anticipations on a known voicing | Bass; Left-hand harmony | Harris with resolved endings (6.3) | ii–V–I, then a standard |
| 7 | walking in 4, W2 | Bass | pivot (7.4) | ii–V–I, then rhythm changes |
| 8 | a different pattern each chorus, M; 4ths on a modal tune | both | bebop at tempo (8.4); wide lines (8.2) | blues; modal |

- **Levels and voicings** are the approved ladder of `SPEC-LH-COMP-AXIS`. V4 and up are marked there as guesses. The pairing with a right-hand step is mine [I].
- **One thing the ladder leaves open:** it can raise the voicing and the rhythm at the same level. The table takes them one after the other.
- **Already there:** `k-solo-11` and `-12` (comp and solo), `voicings-17`, `accomp-16`, and the Solo piano card of a tune, which can already put an improvisation over a left-hand pattern (`tuneRoleTakes.ts`).
- **Its own measure:** does the left hand stay steady while the right hand plays (`SPEC-SOLO-PIANO` §5.2, in shadow)?
- **Credit:** Bass or Left-hand harmony, by the left hand's job. The right hand's rules may be stored as Improvisation evidence, as decided on 2026-12-15 ("each other signal credits its own area"), but such a take **never passes** an improvisation stage.
- **Support:** Siskind starts with a held 5th under the right hand; Trinity asks for both hands at every grade; Richards wants the left hand "on autopilot" first. These sources describe solo playing, so they belong here.

## 4B. The left hand in the code

### Where the error came from

| Date | What was written | Effect |
|---|---|---|
| 2026-12-11 | `SPEC-PRACTICE-BY-SUBAREA` §5.3, W7: "a LH part in every stage" | the stage table was built this way |
| 2026-12-15 | **His definition:** Improvisation = the right hand; the left rests or doubles | the stage table was not changed |
| 2026-12-15, later | Two answers approved the same day: stages with a left hand "stay Improv", and a tune's Improvise card is played "over LH roots" | they kept the old table alive, against the definition |
| 2026-12-21 | `SPEC-LH-COMP-AXIS`, approved: the comping hand under an improvisation has its own ladder | a good ladder, placed in the wrong area |
| 2026-12-22 | v1 and v2 of this document | I copied the table instead of checking it against the definition |

So the code follows real approvals, but they contradict his definition. Today's correction settles it.

### The facts

- 60 of the 63 stages can serve a left hand. Only 1b, 2q and 3q do not.
- `hands: 'RL'` is part of their item ids, which are pinned by a fixture. **The ids cannot change.**
- Since 2026-12-21 a written left hand is already left out of the verdict (`rhOnlyVerdict`). So a take without it is judged on the same things as now.
- One place builds the left hand for every module: `lhCompTake`, called for practice takes and for the level test.
- A tool that removes it already exists: `freeLeftHand`, used by the both-hands rules.

### The smallest safe change

1. **One switch.** `lhCompTake` learns where the take lives. In Improvisation it calls `freeLeftHand` and also drops the left hand's name and rung from the take. The stage table and all ids stay as they are.
2. **`RL` in an id becomes history.** Screens, glyphs and any reader of `spec.hands` must look at what is served. Otherwise the brief still says "both hands". The hand-balance measures must not read these takes as two-handed.
3. **Close the credit.** With no written left hand, the code grades low notes as a free accompaniment (`lhAccomp`) and may credit Bass or Left-hand harmony and add the two-hand bonus. In Improvisation that must be off. A doubled line would otherwise earn Solo piano credit by mistake.
4. **Low notes the player adds anyway.** Doubling is fine. If the left hand comps, those notes should not be judged as part of the line. One neutral message: "left-hand chords count in Solo piano".
5. **The five left-hand stages.** 4q and 5q drop the written bass line; 8b drops the 4ths; 6e and 7f get new names.
6. **A tune's Improvise card** loses its roots (question 4).
7. **Solo piano gets the pair.** The same generator with the left hand kept, under its **own new item ids**, writing the existing `solo:` kind of record. Never the improvisation item's id, so the two areas cannot pass each other.

**What nobody loses.** Every improvisation pass stays, on the same id. Every Bass and Left-hand harmony record already earned from a stage stays too; only new ones stop.

**What must be tested.** All ids unchanged; the same right-hand line gets the same verdict before and after; a doubled line gives no Solo credit; no stage take shows "both hands" unless a rule asks for it; takes with no written notes still have their count-in and length; the level test probes the right hand only.

## 5. D. Why he met none of this tonight

### 5.1 The seven causes, in code

| # | Cause | Where | Effect tonight |
|---|---|---|---|
| 1 | **Level 0 has no rules.** Every row opens at L1 or later | `CONSTRAINTS` `from` | On stage 0a nothing could be offered |
| 2 | **A clean take comes first.** The rotation needs one clean take of the plain stage in this session, or an earlier day's | `coach.ts` `acquired`; `varyEligible` | By the log and his own words he got no clean take there, so nothing followed. The easy version waits behind the hard one |
| 3 | **68 of 112 rows are never drawn.** They are flagged `challenge`: only a teacher's assignment reaches them | `conOpenAt` | Note values, two notes, blues scale, guide-tone beats and most phrase rules are invisible |
| 4 | **7 more are not offered in practice.** Loud, soft, crescendo, accents and the three time-feel rules need an input that the coach's call and the rule picker do not pass | `conInputOk`; `pickVariation` call in `coach.ts` | Of the other 44 rows, 37 can appear at all. The lick duty also needs a lick pool the coach's stages lack (B11m) |
| 5 | **They are a trial.** The heading says "extra rules (trial, not graded)" | `CONSTRAINT_LEGEND` | When a rule does appear, it looks optional |
| 6 | **No order and no map.** The only view is the picker's list; closed rules are one folded group | `closedRulesFor` | No way to see what exists or what comes next |
| 7 | **The screen names the form, not the task** | `QUEUE.md`, 2026-12-22 | "Drone: play two bars, rest two", with a written left hand that belongs to Solo piano |

**A correction to v1.** I wrote that the rules appear only after the stage was "played clean", as if on an earlier day. For improvisation one clean take in the same session is enough. Below L3 the first round is still always plain, and about one round in three after it.

**Another finding.** The approved limit counts "the rule plus one / plus two". The code adds the extra rules **on top of all** the stage's own cards (`pickConstraints`; the stage's cards are not counted). Stage 8b has three cards and could get three more. The count should include them.

### 5.2 What must change

| # | Change | Kind | Approval |
|---|---|---|---|
| 1 | Serve the steps of §3 before the plain stage, from Level 0 | new default | yes |
| 2 | Drop the clean-take condition for a rule met alone on a known form. Keep it for textures and combinations | selector | yes |
| 3 | Let the path and the rotation use the 68 rows, each from its level in §2 | selector | yes: the flag was set for his decision |
| 4 | In a step or a combination, the rules decide whether that take is clean. The plain stage's verdict stays | verdict | yes |
| 5 | Take the left-hand role out of every improvisation stage (§4B) | default, credit | decided by him on 2026-12-15 and again now |
| 6 | Pass MIDI, velocity calibration and the time baseline to the coach and the picker; give its stages the lick pool | wiring | no |
| 7 | Count the stage's own cards in the limit | fix | no: it applies the approved limit |
| 8 | Show one next step; a rules map (the matrix, with what is learned); later levels folded | screen | mockup first |

**Unchanged:** pass takes, sessions, target tempos, the round, the 85 % share, all stage and item ids.

## 6. E. New, or only order and visibility?

| Group | Count | What it needs |
|---|---|---|
| Rules that exist and are drawn today | 37 | an order, and a place on screen |
| Rules that exist and the app never offers | 75 (68 flagged, 7 without an input) | open the flag; wire the inputs |
| Rules that exist only as a stage's own card | 20 | taught as a step before the stage asks for it |
| Stages (forms) | 63 | none new; only their order |
| Level steps | 65 on the path (25 at L0 to L3, 40 at L4 to L8) | a table |
| **New content** | **11** (§2.8) | eight are new measures (N3 to N6, N8 to N11), N1 is a new kind of take, N7 and N12 content with a measure |

So the owner is right that this was specified. **The rules were built; the teaching was not.**

## 7. Learners, risks, questions, cost

### 7.1 Four learners (times are my estimates; no data)

| Learner | What happens |
|---|---|
| **Beginner** | One note, one sentence, right hand. L0 path in 2 to 4 sessions |
| **Classical pianist, L5, never improvised** (jazz track added) | Jumps through L0 in about 3 minutes and most of L1. Expected real stops: swing (1.3), the blues form (2.1), Harris (5.1) [I]. Reading and technique levels never skip steps. A strong left hand counts in Solo piano, not here |
| **Returning** | One step before the last clear, at 0.9 of the last tempo |
| **Strong improviser** | Placed by the improvisation test. All rules at or below that level count as known, so combinations start at once |

A classical-only learner is unaffected: Improvisation counts in the jazz track only (`subAreas.ts`). A clean plain stage clears the steps that lead to it, so nobody is sent back.

### 7.2 Risks

- **Too much to take in.** The player sees one step. The map is one tap away.
- **Rule-following instead of music.** Keep one free round in about four, with no rule and no verdict. **(guess)**
- **Three rules at L6 to L8 may be heavy.** The limit has no published source for improvising; the load budget lowers it when needed.
- **Microphone.** No touch or time-feel rules, and no both-hands rules.
- **Names.** Some rule names are jargon. Each needs one plain sentence and its two-bar example (built for many).

### 7.3 Questions for the owner

| # | Question | Recommended |
|---|---|---|
| 1 | Is the matrix right? In particular, tensions at L7, displacement at L6, outside playing beyond 8 | Yes, as placed |
| 2 | In steps and combinations, do the rules decide if a take is clean? Level passes stay on the plain stages | Yes |
| 3 | Open the 68 hidden rules to the path and the rotation? | Yes |
| 4 | A tune's **Improvise** card: right hand alone too? Your later answer on 2026-12-15 said "right-hand improvisation over left-hand roots" | Yes, right hand alone. Roots under it make it the Solo piano card |
| 5 | Build in slices: Levels 0 to 3 with the map first, then 4 to 8? | Yes. The matrix and the order cover all levels from day one; only the new measures wait |

### 7.4 Agent-hours (estimates)

| Slice | Hours |
|---|---|
| 1. Step table for all levels, selector changes 1 to 7, records | 16 to 22 |
| 2. Screen: next step, rules map, one-sentence task (after a mockup) | 10 to 14 |
| 3. New items for L0 to L3 (N1, N3) | 6 to 9 |
| 4. New items for L4 to L8 (N4 to N12) | 24 to 34 |
| 5. Simulations, engine sweeps, tests, screenshots | 10 to 14 |
| 6. The left hand out of Improvisation (§4B, items 1 to 6) | 5 to 8 |
| 7. Improvising in Solo piano (§4A; §4B, item 7) | 10 to 15 |
| **Total** | **81 to 116** |

**Slice 6 comes first.** It fixes the exercise he met tonight and is small. Slices 1, 2, 3 and 5 then give the ordered path at every level, apart from the steps that wait for a new measure (4.2, 5.2, 8.5). Slice 7 can follow later.

## 8. The research behind the order

### 8.1 What each source orders

| Source | Order found | Mark |
|---|---|---|
| **Berklee Online, Basic Improvisation** ([page](https://online.berklee.edu/courses/basic-improvisation)) | L1 pentatonic, basic blues, "Playing the Tonic"; L2 call and response, "Playing Two Notes", "Playing Three Notes"; L3 "Playing in Time", anticipations; L4 minor pentatonic, rhythmic motifs; L5 blue note; L6 register, density; L7 chord tones; L8 chord scales; L9 to L11 chromatic approaches | [V-r] |
| **Berklee, chord tones first** ([article](https://www.berklee.edu/news/chord-tone-vs-chord-scale-soloing)) | "should begin with chord-tone soloing"; one chord at a time, then groups of two or three; above 90 % chord tones, move on | [V-r] |
| **Berklee Online, Jazz Piano** ([page](https://online.berklee.edu/courses/jazz-piano)) | Comping before improvising (lesson 3); chord-tone soloing as single notes, two notes, triads (lesson 9); approach notes after (lesson 10) | [V-r] |
| **Trinity Piano from 2023** ([PDF](https://trinitycollege.com/resource?id=9079), pp. 82 to 87) | Motivic rhythm: Initial minims and crotchets; G1 quavers; G2 dotted notes; G3 ties; G4 syncopation; G5 semiquavers; G8 triplets, duplets. Intervals: minor 3rd, major 3rd, 4th, 5th, 6ths. Chords: I V; then IV; then ii. "responses must use both hands" | [V] |
| **ABRSM Jazz Piano 1 to 5** ([PDF](https://www.abrsm.org/sites/default/files/2023-12/jazz-piano-syllabus-grades-1-5.pdf), pp. 40 to 44) | Quick study with "one hand only for pianists" at G1 to G3, both hands from G4 with "a very simple bass line". Range 4th, 5th, 6th, octave, 10th. At G1 echo within a 3rd, answer a call within a 4th. "Guideline pitches" are given | [V] |
| **RSL Piano 2016** ([PDF](https://cloud.rslawards.com/file/download/rsl-piano-syllabus-guide-2016.pdf)) | Debut ♩60 in C; G1 ♩70; G2 and G3 ♩60 to 95. 4 to 6 bars (G3: 4 to 8). "single note melodies with either left or right hand"; chords allowed, not marked | [V], 2016 edition; the 2025 one could not be opened |
| **Siskind, Intro to Jazz** ([syllabus](https://tonebase.co/piano/courses/jeremy-siskind-intro-to-jazz-pt)); Jazz Piano Fundamentals 1 (`SISKIND-SOLO-PIANO.md`) | Swing and comping, then drone improvisation with the left hand holding "a static open 5th", then ii–V–I, then blues, then colour | [V-r]; [V] in repo |
| **Aebersold, Jazz Handbook** ([PDF](https://www.jazzbooks.com/mm5/download/FQBK-handbook.pdf), p. 9) | Root; first 2 notes; first 3; first 5; triad; 7th chord; 9th; whole scale. Scale and chord drills, not improvising itself | [V] |
| **Aebersold, Volume 1** ([page](https://www.jazzbooks.com/jazz/product/V01DS)) | Minor chords for 8 bars, then 4; cadences; blues; dominant cycle; ii–V in all keys | [V-r] |
| **Gordon, Improvisation in the Music Classroom** ([publisher](https://giamusic.com/resource/improvisation-in-the-music-classroom-book-g6180)) | "Beginning with rhythm", then tonalities, melodic patterns, harmonic patterns, harmonic improvisation; voice before instrument | [V-r], publisher text |
| **Andersen 2010** ([PDF](https://pasquin.uv.es/public/journals/35/pdfs/andersen10.pdf), pp. 2 to 13) | Blues I–IV–V for beginning jazz guitarists: play the comping; guide tones only (3rds and 7ths); improvise **rhythm only** on them; anticipate by an eighth; then arpeggios; scales last | [V] |
| **Kratus 1991**, through Biasutti 2015 ([paper](https://www.frontiersin.org/articles/10.3389/fpsyg.2015.00614/full)) | Exploration, process, product, fluid, structural, stylistic, personal. Constraints belong at the product level; fluency means technique "becomes automatic" | [V-r], secondary; original not read |
| **Pressing**, through the same paper | Low-level processes become automatic and free attention | [V-r], secondary; no teaching order found |
| **Biasutti 2017** ([paper](https://www.frontiersin.org/journals/psychology/articles/10.3389/fpsyg.2017.00911/full)) | Define a context, then "improvise within determined limits" | [V-r] |
| **Glaser, Berklee** ([article](https://www.berklee.edu/berklee-today/summer-2011/five-levels-of-improvisation)) | Constant quarters, constant eighths, then rhythmic variation (folk, on a melody) | [V-r] |
| **Piano With Jonny** ([lesson](https://pianowithjonny.com/piano-lessons/a-beginner-guide-to-jazz-piano-improvisation/)) | Left hand first; right-hand lines in quarters, then eighths and triplets, in one hand position | [V-r], a web teacher |
| **Tim Richards** ([lesson](https://www.musicgurus.com/courses/beginning-jazz-piano-part-2/lessons/how-to-play-two-feel-bass-line-shells-jazz-piano)) | "The left hand really needs to be on autopilot" so the right can improvise | [V-r] |
| **Contrast Method**, Univ. of Arkansas course handout ([PDF](https://bpb-us-e1.wpmucdn.com/wordpressua.uark.edu/dist/8/179/files/2016/11/4.2-TopicsParameters-copy.pdf)) | One topic at a time (range, speed, density, phrase length), one or two parameters first, then more | [V] |

### 8.2 What the sources settle

1. **Notes: 1, 2, 3, 5, chord tones, full scale.** Berklee and Aebersold.
2. **Note values: halves and quarters, then eighths, then dotted, ties, syncopation.** Trinity. This matches his instinct.
3. **Triplets are disputed.** Trinity lists them only at Grade 8, in its motivic test. Siskind teaches the triplet as the basis of swing before any improvising. I place them at L2, on the first swing blues [I].
4. **Chord tones before chord scales.** Two Berklee pages and Andersen.
5. **3rds and 7ths suit beginners on a blues, with rhythm as the only free choice.** Andersen. This is his own "3rds and 7ths" idea, in print.
6. **One limit at a time.** Biasutti, the Contrast Method.
7. **Tempo.** RSL does set improvisation tempos. This corrects `SPEC-PRACTICE-BY-SUBAREA.md` §5.1, which says no board does. ♩60 at L0 and ♩70 at L1 match RSL's Debut and Grade 1.
8. **The left hand is disputed**, and the owner settled it. RSL and ABRSM (Grades 1 to 3) let one hand improvise, which is his Improvisation. Trinity, Siskind and Richards describe two hands with two jobs, which is his Solo piano (§4A).
9. **Free time first is weakly supported.** Kratus's first level is unstructured exploration, but no source prescribes one free-time note. It stands on the owner's own rule (`rubato-then-tempo`) and is marked [A].

### 8.3 Not verified: used for nothing

| Item | State |
|---|---|
| Crook, *How to Improvise*, *Ready, Aim, Improvise!* | No table of contents or exercise text found. A listing describes a one-thing-at-a-time approach; the order was not seen |
| Azzara and Grunow, seven skills | The page is gone (404). A search extract gives: melody and bass by ear, rhythm on the bass line, voice leading, chord tones on the beats, free rhythm, passing tones. It fits this path but is not used as support |
| Ligon; Galper's practice order | Titles and chapter summaries only |
| Barry Harris, first steps for a beginner | No beginner order found. Harris stays where the owner verified him, from L5 |
| Orff, Kodály | The Orff association page and the Kodály sequence would not open. Search extracts only (imitation, exploration, improvisation) |
| *Jazz Piano Fundamentals* unit texts | Contents list only, beyond the repo's notes |
| Dissertations (Kansas, SFU, Alabama, Colorado) and a 2025 study of classical pianists | Could not be opened. **No evidence on how fast a classical pianist moves**; §7.1 is my estimate |

**What the research does not give.** No source orders rules at L5 to L8 the way §3 does, and none says how many rules to combine when improvising. From L4 up, the forms follow Trinity and ABRSM; the rules follow his decisions and the code; the order inside a level is mostly mine [I].

## 9. For the builder

### 9.1 Traps in the code

1. **`one-note` needs three different gaps.** With halves and quarters only, ask for two.
2. **`eighths` means unbroken eighths; `quarters` means nothing off the beat.** Neither means "mix them". N3 is needed.
3. **Swing and triplets share a position.** Count a triplet only when the beat also has its middle note.
4. **Novelty would fail one-note takes.** I found no code that sets its reference lines, so it looks inactive. Exempt these steps if it is wired.
5. **A step must run on its own rule.** Stage 2a's cards would fail steps 2.1 to 2.5.
6. **`hasRubato` is false with no written notes**, so N1 needs its own path.
7. **Do not append steps to `STAGES`:** 4 to 7 stages a level is pinned, and an append shifts path ratings.
8. **Several steps share a stage.** Record steps under their own append-only ids, never by the stage's item id alone.
9. **Two things are called `target-3`:** the constraint row uses the card `three-on-one`, and a studio card has the same id.
10. **Twins (†)** measure nearly the same thing twice: `scale` / `inside`, `chord-tones` / `pool-ct`, `guide-tones` / `pool-37`, `target-3` / `three-on-one`. Keep one of each and map old records.
11. **Harris takes no modes.** `colour` and `alt-all` never join a Harris round; the selector already enforces it.
12. **Texture rules exclude line rules, duties and scale colours** (`conFits`). The combinations in §3 were checked against it.

### 9.2 spec-check

**Resolution gate.** `churn.py 7` (run for v1): no constant re-tuned twice; verdict "diminishing returns likely". Learner-facing delta: not measured, one learner's failed first exercise and his judgement that the specified rules never appeared. Cost: 81 to 116 hours. Safety net: yes, the plain-stage pass and the round. This adds a missing teaching order; it does not tune a frozen threshold.

| # | Answer |
|---|---|
| 1 to 5 Measurement | A step or combination is judged on its rules at their existing shares, ≥ 85 % in the scale, time as today. It moves no level. Level, round and retention unchanged |
| 6 Challenge rises | Tempo has no ceiling; combinations grow; any stage can be opened directly |
| 7 Courses | Piano only. Guitar, bass, voice and ear have no stage ladder yet. The matrix is a base for them |
| 8 Modules | By topic, key session and daily block serve the next step or the next combination. Level test and rounds keep plain stages. Tune Improvise card: right hand alone (question 4), combinations at the learner's level. Solo piano: §4A. Encore, piece coach, My song, games: unchanged |
| 9 Input | MIDI all; microphone without touch, time feel and both-hands rules; no input: Play-along |
| 10 to 12 Learners | §7.1 |
| 13 Teacher | Current step and rules map should show. **Open** |
| 14 Resume | Step records sync like item records |
| 15 Gaming | An easy step repeated earns no level. XP farming: **verify at build** |
| 16 Held back | One clean take opens; first-try jump; nothing locked; two sessions without a clear change the task **(guess)** |
| 17 Constants | Guesses are marked. Calibrate on his two accounts, in shadow |
| 18, 19 Display | None built. Mockup, then Hebrew and English screenshots at 390 and 1280 px, with the longest rule names |
| 20 Two layers | The unordered rotation below a level's path is replaced; twins merged; `k-impro` drone rows folded |
| 21 Amendments | `piano-depth/D` D4.1 and D4.3; `SPEC-VARIATION-STEPS` §8, §9 and §13; `SPEC-VARIATION-LOAD` §4.1 (stage cards counted); `SPEC-IMPROV-FOLD` §2.1, §3.2, §14.3, §14.4, §14.8 and §15.6; `SPEC-LH-COMP-AXIS` (its home becomes Solo piano); `SPEC-SOLO-PIANO` §1.4.5, §5.4 and §10.2; `SPEC-STANDARDS-LIBRARY` §13; `SPEC-PRACTICE-BY-SUBAREA` §5.1 (RSL sets tempos), §5.3 and W7; `SPECS-INDEX` |
| 22 Principles | Checked against `improv-constraint-variety`, `combination-load`, `rbi-rotation`, `only-verified-theory`, `heart-of-the-app`, `lh-comp-axis`, `pass-rule-freeze`, `rubato-then-tempo` |

**Not run:** the simulations (section 2) and the fresh-reader red team (section 3). Both are needed before a build. A script checked three things only: every rule sits in exactly one cell, every rule appears in its level's section, and every sample combination passes a copy of the `conFits` rules.
