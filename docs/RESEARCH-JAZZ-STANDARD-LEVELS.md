# Research: what a jazz pianist is expected to do with a standard, Level 0–8 (2026-12-13)

Research only, no app code. This answers the owner's question in [[jazz-standards-levels]]: standards persist across levels, so "learned" must be defined per level. A second owner rule arrived during the work, and the whole document is built on it: **each requirement on a standard is gated by the learner's level in the area that owns it, not by one global level.**

## תקציר בעברית

1. **העיקרון.** סטנדרט לא "נגמר". מה שעולה הוא הדרישה. כל חלק בביצוע שייך לתחום אחד, והדרישה בו נקבעת לפי הרמה של הלומד **באותו תחום**:
   - אלתור: לפי רמת האלתור;
   - ריהרמוניזציה ותחליפים: לפי רמת ההרמוניה;
   - ליווי ויד שמאל: לפי רמת הליווי או היד השמאלית;
   - סולמות: לפי הטכניקה;
   - תחושה ודינמיקה: לפי Time ו־Touch.
2. **מה המקורות אומרים.**
   - **ABRSM Jazz.** רמות 1–5: ראש (head) כתוב, קטע סולו קצר ופסנתר סולו. רמות 6–8 (מ־2026): לקרוא lead sheet עם הרכב, ללוות, ולנגן ראש ועוד 1.5–3 סבבי סולו.
   - **אוניברסיטאות** (אודישן בערך ברמה 8): בלוז, סטנדרט סווינג, בלדה (לרוב בפסנתר סולו) ולטיני. כל שיר מנוגן כך: ראש, ליווי, כמה סבבי סולו, ראש. בדרך כלל מהזיכרון, עם voicing בלי שורש ביד שמאל.
   - **מה שאף מקור לא דורש:** לנגן שיר ב־12 סולמות, סטרייד, חילופי ארבע, ופתיחה וסיום. אלה החלטות שלנו (מסומנות [I]).
3. **סדר ההתקנים ההרמוניים** (מאומת): ii–V–I דיאטוני (רמה 3), דומיננטות משניות (4), ii–V במינור ו־A של Rhythm changes (5), מעברי מרכז טונלי, backdoor ותחליף טריטון (6), Rhythm changes מלא ומודולציות רבות (7), ושינויי קולטריין (8).
4. **האם המנוע יכול לבנות את הסולם מאקורדים בלבד?** כן, לרוב השירים הפונקציונליים: הרמוניה, תחליפים, הרחבות, סולם לכל אקורד והשלבים. הרצתי את המנוע על 44 הסטנדרטים: הוא מזהה מרכזים טונליים בכל השירים הפונקציונליים.
   - **מה צריך את המנגינה:** ריהרמוניזציה של הראש, chord-melody וקישוטי מנגינה.
   - **מה צריך שיפוט:** בלוז, שירים מודאליים, סימוני אקורדים לא תקינים, צורה (חזרות, קודה) וסגנון.
   - **מסקנה:** lead sheet של משתמש יכול להיכנס לסולם הרמות בחלקי ההרמוניה, הליווי והאלתור, עם תג "לא נבדק". חלקי הראש נכנסים רק עם קובץ מנגינה.
5. **רשימה אוצרת.** 46 שורות (בחלקן שני שירים) מכסות כל צורה וכל התקן בכל רמה. ב־21 מהן המנגינה נחלת הכלל בארה"ב (יצאה לאור עד 1930), ביניהם I Got Rhythm, ‏Body and Soul ו־Honeysuckle Rose. כך יש מנגינות חוקיות ל־Rhythm changes, למודולציה ולבלדה.
6. **זכויות.** הטענה "מהלך אקורדים אינו מוגן" מחזיקה בארה"ב, עם שתי הסתייגויות (§4.1).
7. **שש שאלות לבעלים** בסוף המסמך.

## 0. Legend

- **[V]** means a source checked for this doc, with a link in §6. **[V-repo]** means verified earlier in a repo doc, which is named.
- **[I]** means my inference or proposal. Nothing marked [I] has a published source.
- **[A]** means an existing app decision: memory, a spec, or code.
- **(g)** means general knowledge, not checked against a registration.

Levels are Level 0–8 = exam Grade 0–8 ([CALIBRATION-PIANO-GRADES](CALIBRATION-PIANO-GRADES.md)). Key sets K_T, K_H and K_I are the tables in [SPEC-PRACTICE-BY-SUBAREA §4.2](SPEC-PRACTICE-BY-SUBAREA.md):
- K_T: Technique, and the target key of transposition;
- K_H: Harmony and Solo piano;
- K_I: Comping and Improvisation.

## 1. Per-level requirements, gated per area

### 1.1 The rule: one standard, many parts, each part owned by one area

A performance of a standard is split into **parts**. Each part is owned by exactly one sub-area ([PIANO-SUBAREAS §1](PIANO-SUBAREAS.md)). The demand on a part is the row of the table for the learner's **current level in that sub-area** [owner 2026-12-13].

| Part of the performance | Owning area · sub-area | Key set used |
|---|---|---|
| **Keys** (which keys the standard must be played in) | Technique (K_T at the Technique level), intersected with the part's own set, see §1.4 | K_T ∩ K_part |
| **Head** (melody and how it is shaped) | Solo piano · melody with chords (`melchords`). Before its first level (L2), Solo piano · left hand (`lh`) | K_H |
| **Harmony on the changes** (reharm, subs, extensions, half-bar ii–V) | Harmony · connecting (`connect`) for which devices; Harmony · building (`build`) for which extensions and voicing types | K_H |
| **Left hand under the head and solo, solo-piano role** | Solo piano · left hand (`lh`) | K_H |
| **Comping** (behind a soloist or band: voicing and rhythm) | Comping (`comping`) | K_I |
| **Solo chorus** (RBI rules, scales, rotation, k-istage stages) | Improvisation · lines (`lines`); licks in the solo: Improvisation · vocabulary (`vocab`) | K_I |
| **Time and feel** (pulse, swing, feels, tempo) | Time · pulse, Time · subdivision | none |
| **Dynamics, balance, pedal** | Touch · dynamics, balance, pedal | none |
| **From memory** | Repertoire · memory (optional L1–7, required at L8 [A]) | none |

**"Learned at Level N"** for a standard is a vector, not one number [I]. Part p is **learned at N** when its row-N demand has been passed (cold, by the existing pass rule; the pass rules are frozen) and the learner is at Level N or higher in p's sub-area. A learner with Improvisation L6, Comping L4 and Technique L5 therefore meets:
- the solo demand of row 6;
- the comping demand of row 4;
- the key demand of K_T(5) ∩ K_I(…) for each part.

When an area level rises, only that part of every open standard reopens. That is the spiral: Autumn Leaves comes back with a new demand in the one area that grew [I].

**When a standard opens** [I]: its **opening level** is the level of the hardest harmonic device in its changes (§2), read against **Harmony · connecting**. The engine computes that device from the chords (§3). A part whose own area is below the opening level is **not yet asked**, and the app shows it as locked, not as a fail. For example, a learner at Harmony L7 can play ATTYA's head and comp it, but if Improvisation is at L4 the solo part waits. This respects [[never-bare-not-yet]]: the screen names the area and the level that opens it.

### 1.2 The table (row = the learner's level in the owning area)

Sources are tagged in each cell. Where a cell says "stage 6a", the stage is in `src/engine/improv/stageLadder.ts`.

| L | Head: `melchords` / `lh` | Harmony on the changes: `connect` / `build` | LH and solo-piano role: `lh` | Comping: `comping` | Solo: `lines` / `vocab` (stages) | Time and feel: Time | Dynamics: Touch | Tempo (solo band, ♩) |
|---|---|---|---|---|---|---|---|---|
| **0** | RH melody as written; LH one root per chord change [I; ABRSM G1–2 pieces are melody + bass, CALIBRATION §3.16 V-repo] | triads on the lead-sheet roots; 7ths reduced to triads [I] | root on each change, whole notes [A CALIBRATION §3.15] | not asked (comping opens at L2) [A] | 0a play 2 / rest 2, 0c ends on a chord tone; on the tune's I–V passages [A; Trinity Initial: 4 bars over I–V, V] | straight 8ths, full click [A] | one dynamic per section [I] | 60–80 [A] |
| **1** | the same, steady with no stops; repeats taken [I] | triads, I–IV–V named in the key [A; Trinity G1–G2, V] | root–5th or root–octave [A] | not asked | 1a mode vamp, 1d I–V, 2 choruses [A; ABRSM Jazz G1 modes: D Dorian, G Mixolydian, V] | straight or swing on demand [V ABRSM Jazz: "straight or swing as asked"] | p / f contrast head vs. ending [I] | 70–96 [A] |
| **2** | melody + bass notes, **swing 8ths**; phrase marks kept [A CALIBRATION §3.16; V ABRSM Jazz G2 tunes] | 7th chords as written; the ii–V–I named [A] | roots, or root–7th on beats 1 and 3 [A] | **opens** (jazz focus): root + RH triad or LH root–7th, half notes [A CALIBRATION §3.14] | 2a basic blues, 1 chorus; 2c motif; cards: inside, call-response, target-ct [A; ABRSM Jazz G2: blues and pentatonic, V] | swing subdivision opens [A] | melody over accompaniment (balance from L1) [A] | 80–112 [A] |
| **3** | melody over LH 3–7 shells; small rhythmic liberties (anticipation, delayed entry) [V LCM G3–4: "embellishments, fills, turnarounds"; Levine *Jazz Piano Book* ch. 3 shells] | extensions 9 and 13 on shells; borrowed minor iv; sus before V [I, from RBI tier 1–2 subs, docs/research/CHORD-SCALE-ROTATION §2.2; A CALIBRATION §3.13 L3] | 3–7 shells under the melody [V Levine ch. 3] | 3-note shells, **Charleston** rhythm [A CALIBRATION §3.14] | 3a blues ×2 with variety, 3d ii–V–I with guide-target, 3b I–vi–ii–V [A; Trinity G3 adds ii, V] | click on 2 and 4 [A Time · pulse] | hairpin per phrase [I] | 90–126 [A] |
| **4** | melody + fills in its rests; a **turnaround ending** (I–VI–ii–V tag) [V LCM G3–4; I for the ending] | **secondary dominants** (VI7 → ii, V/V), passing diminished, iii for I [A CALIBRATION §3.13 L4–5; RBI tier 2] | shells + one colour tone; walking roots in half notes on a blues [I; Levine ch. 5 adding notes, V] | shells + colour, Charleston with anticipations; **bossa pattern** on Latin tunes [A; I] | 4a jazz blues, 4c ii–V–I ×8, 4b minor i–iv–V, 4d three feels; **RBI tier 1** (rotation on I once a chorus) [A rotTierOf(4)=1; ABRSM Jazz G4: swing / rock / Latin, V] | three feels: swing, rock, Latin [V ABRSM Jazz G4 aural] | pedal on ballads (Touch · pedal opens at L4) [A] | 100–144 [A] |
| **5** | head over shell-stride or shells; **intro = last 4 bars** of the tune [I]; ballad head with pedal [V ABRSM Jazz: pedal "from Grade 5"] | **half-bar ii–V insertion** (temporary ii–V into a minor target, S6); dominant colour by target: ♭9 ♭13 → minor, 9 13 → major [A dominant-tensions-2026-12-08]; rootless A/B alternating [A canon-piano Q5] | shell-stride (root on 1 and 3, shell on 2 and 4) [I; Levine ch. 17 stride, V] | **rootless A/B** LH under RH melody and solo [V Louisville and Indiana auditions; Levine ch. 7] | 5a minor ii–V–i with enclosures, 5b rhythm changes A, 5c Latin, 5d waltz; **RBI tier 2** (Ionian / Lydian / bebop on I; altered over V allowed) [A; ABRSM Jazz G5: Oleo, Blue Bossa, All Blues, V] | jazz waltz, bossa [A]; click on 1 only for a chorus [I] | dynamics shape a whole chorus [I] | 110–160 [A] |
| **6** | head "with a clear melody and appropriate accompaniment realised from the chord sequence", **embellished** [V ABRSM Perf G6]; 2–3-note RH harmony under the melody; **ballad in solo piano** [V Miami, DePaul, Colorado] | **tritone sub, backdoor ii–V**; upper-structure triads on dominants [A RBI tier 3 = L6; CALIBRATION §3.13 L6–8; V Levine ch. 6 and 14] | **band role**: rootless LH, no root under a bass; solo-piano role keeps a bass line [V ABRSM Perf G6–8: with bass and drums; Miami / DePaul: one tune solo piano] | **comp a whole chorus behind a soloist**, varied rhythm [V Louisville: 1 chorus of comping; DePaul: 2 choruses] | 6a standard's changes ×2 (Harris rules, guide-target, end-guide), 6b bebop blues, **6c trading fours**, 6e comp + solo with shells; **RBI tier 3** (rotation every 4 bars; tritone sub, backdoor, temporary ii–V inserted) [A; V ABRSM Perf G6 ≈ 1.5 solo choruses] | with a band track; one chorus with no click [V ABRSM Perf G6: backing track or live rhythm section] | build from head to solo peak and back [I] | 120–180 [A] |
| **7** | **block chords / drop 2** on one section of the head; reharmonised head (subs in the melody's rests) [V Levine ch. 19; CALIBRATION §3.16]; **tag ending** (last 4 bars ×3) [I] | related ii of the tritone sub, tritone turnaround, ♭VI7, back-cycling; **Harris borrowing** on the head [A RBI tier 4; canon-piano Harris borrowing] | **walking bass** in quarters through the changes; ballad LH 10ths [A CALIBRATION §3.15 L6–7] | **two-hand voicings** (Harris A/B), drop 2, **So What / quartal** on modal tunes [A canon-piano Q5; V Levine ch. 12–13] | 7a full rhythm changes, **7b key changes** (ATTYA, Tune Up), 7c minor standard, 7d Harris in context, 7e superimposition, 7f rootless LH under the solo; **RBI tier 4** [A; V ABRSM Perf G7 = 2 choruses] | half-time and double-time feel changes; ballad **rubato intro** [I] | comping softer than the solo, top voice out [A Touch · balance L6] | 132–200 [A] |
| **8** | free **chord-melody arrangement**, reharmonised head; **from memory** [A Repertoire · memory required at L8; V Rutgers, Indiana, DePaul: from memory]; free intro and ending [I] | **Coltrane matrix** on a ii–V–I; free reharm by rule; Harris 6th-diminished movement under the melody [A RBI tier 5; V Levine *Jazz Theory Book* ch. 15–16] | **stride with 10ths** on standards, all keys; Bud Powell voicings [A CALIBRATION §3.15 L7–8; V Levine ch. 17] | free comping: density and register respond to the soloist; band styles [A CALIBRATION §3.14] | 8a bebop at tempo ×3, 8b modal and sus, **8c ballad in double time**, 8e Bird blues with tritone subs; **RBI tier 5** (per chord) [A; V ABRSM Perf G8: 2–3 choruses, Confirmation = 3] | up-tempo bebop; 5/4 vamp [A]; no click [I] | dynamics in trading and in a ballad arc [I] | 160–220 (bebop), 56–72 (ballad) [A]; audition anchors: blues 120–180, swing 160–200 [V Louisville]; blues 160–180 [V Illinois] |

**What the canon expects that the owner's list did not have** (all added to the table above):
1. **Head, then solo, then head out as one take.** Every university source does it [V Rutgers, DePaul, Indiana, Louisville]. DePaul's prescreen is the clearest: 1 chorus head, 2 comping, 2 solo, 1 head.
2. **Comping a full chorus behind someone else** [V Louisville, DePaul]. This is a different skill from comping under one's own solo.
3. **Solo-piano role versus band role.** ABRSM G1–5 is unaccompanied and G6–8 is with bass and drums [V]. Schools ask for at least one solo-piano tune, usually the ballad [V Miami, DePaul, Colorado].
4. **A ballad, a Latin tune and a jazz waltz** as separate feels [V Miami: four categories; Colorado: six styles; DePaul: medium waltz].
5. **From memory** at the top [V Rutgers, Indiana, Louisville]. Neither board requires it; LCM offers one memorised tune at every grade [V LCM].
6. **Sight-reading a lead sheet** [V Miami; RSL quick-study lead sheet G6–8; UNT keyboard proficiency: realise a chord progression at sight, from a search snippet only, unverified].

**What no source requires** [V, the absence checked across ABRSM, LCM, Trinity, RSL and nine schools]:
- playing a standard in other keys (ABRSM Performance Grades *forbid* transposing);
- stride or walking bass as a requirement;
- trading fours;
- a set intro or ending.

The app has these on its own principles: [[all-12-keys]] and stage 6c. They stay, but they are marked [I] or [A] and never shown as an exam fact.

### 1.3 The k-istage ladder and a standard's solo chorus

**How it fits.** A standard's solo chorus is not a new kind of take. It is **the k-istage stage for the learner's Improvisation level, with the standard's changes as the form** (`form.kind: 'std'`). The stage's cards, checks, choruses, LH type, RBI tier (`rotTierOf(L) = L − 3`) and tempo band all carry over unchanged [A]. The table gives the stages each Improvisation level requires on a standard:

| Improv level | Stages a standard's solo must pass (cards and checks as in stageLadder) | Choruses | RBI tier | Today on a standard? |
|---|---|---|---|---|
| L0–L1 | 0a / 0c / 1d logic on the tune's I–V passages; no full-form solo | 1–2 | — | no (charts only) |
| L2 | 2a (blues), 2c motif on any 12-, 16- or 32-bar form | 1 | — | blues as a chart, not std |
| L3 | 3a variety, 3d guide-target on each ii–V | 2 | — | no |
| L4 | 4a / 4c rules (guide-target + approach), 4d feel | 2 | T1 | no |
| L5 | 5a enclosures (minor), 5b two chords a bar, 5c Latin, 5d waltz | 2 | T2 | yes: rhythm-a, blue-bossa, minor-bossa, blues-waltz |
| L6 | 6a standard's changes, 6b bebop blues, 6c trading fours, 6e LH shells under the solo | 2 | T3 | yes: tune-up, autumn, blues-f |
| L7 | 7a rhythm changes whole form, 7b key changes, 7c minor, 7d Harris, 7f rootless LH | 2 | T4 | yes: rhythm-full, attya, tune-up, minor-blues, autumn |
| L8 | 8a bebop at tempo, 8b modal / sus, 8c ballad double time, 8e Bird blues | 3 (ballad 1) | T5 | yes: blues-f, rhythm-a, so-what, maiden, ballad-backcycle, misty, bird-blues |

**Rule for any standard at Improvisation level L** [I]: apply the cards of the level's **matching-form stage**, which is the stage whose form class equals the tune's class:

| Form class | Stages |
|---|---|
| blues | 2a, 3a, 4a, 6b, 8a, 8e |
| major ii–V form | 3d, 4c, 6a |
| minor | 5a, 7c |
| rhythm changes | 5b, 7a, 8a |
| key changes | 6a, 7b |
| Latin | 5c |
| waltz | 5d |
| modal | 1a, 3c, 8b |
| ballad | 8c |

If the class has no stage at or below L, use the highest lines stage at or below L that has a similar harmonic rhythm. The chord-symbol classifier of §3 assigns the class.

**New rungs the ladder needs.** STAGES is append-only, so these get new indexes. Each is [I]:
1. **32-bar AABA, whole form, at L5.** Today the only full forms below L6 are blues, rhythm A (8 bars), Latin and waltz. A form-memory check is missing: re-entering on the bridge and finding the top after the bridge. It needs a new `form` check: no lost bars across a section boundary. Sources: AABA songs at ABRSM G3–G5 (Fly Me to the Moon, Take the A Train, Oleo) [V].
2. **Ballad, one chorus in tempo (half-time feel), at L6.** Today the only ballad is 8c in double time. Ballads appear in every audition [V], so L8 is too late for the first one.
3. **Coltrane changes, at L8.** Today the only Coltrane material is the giant and coltrane-subs charts; no stage uses them. Sources: Rutgers semester 7, Indiana graduate post-bop list, Aebersold advanced tier, Levine *Jazz Theory Book* ch. 15 [V]; CALIBRATION §3.17 puts Coltrane at L8 or beyond [A]. Form: giant-slow, then coltrane-subs on a ii–V–I, then giant.
4. **Modulation by a distant interval, at L8.** A half step up (Body and Soul bridge) or a major-3rd cycle (Have You Met Miss Jones bridge). Stage 7b covers ATTYA and Tune Up, whose key areas move by 4ths and 3rds inside a ii–V logic. A distant jump with no pivot is a separate demand. It could be a second form list on 7b at L8, or a new stage.
5. **Not an improv rung: "Perform the standard".** This is one take of the whole performance: intro → head → solo (this level's stage) → comping chorus → head out → ending. It belongs to Repertoire as a composite item that credits each part to its own area. Putting it in k-istage would credit only `lines` and break the per-area rule.

**One engine change, so the ladder works on standards.** Today half-bar subs are skipped on every `std` form (`stageGen.ts:370`, `st.form.kind !== 'std'`). The reason is that `subFits` cannot check a held melody note: "the charts carry no melody yet". During a **solo chorus** the melody is not sounding, and soloists and compers insert subs over the changes regardless of the head [I; RBI research §2.1 lists the melody check as applying only "if the tune has one"]. **Proposal:** apply `insertSubs` on standards' solo choruses from Improvisation L5, and keep the melody check for the **head** only. This is owner question 6.

### 1.4 Keys

No exam board or school asks for a standard in more than its own key [V]. The owner's [[all-12-keys]] principle covers drills, and the owner asked that the key set grow with the level. My proposal [I]:
- **A part's playable keys = K_T(Technique level) ∩ that part's own set.** That is K_H for head, harmony and LH; K_I for comping and solo. This follows the owner's rule that keys come from Technique, and keeps the spec's lag: you voice or improvise in a key only after its scale is under the hands. (Owner question 1.)
- **How many keys must be passed before the part counts as learned at N:**
  - L0–L4: one, the lead-sheet key, or the nearest key in the set if the lead-sheet key is not open yet (Autumn Leaves in G minor for a learner whose minor set is D A E G).
  - L5: two keys.
  - L6: three keys.
  - L7: four keys, plus one drawn by the promotion round.
  - L8: any key the round draws from all 12.
- A part played in a key is graded by the same engine that grades that area's drills, so no separate transposition grader is needed. The key-session key of the day applies: "a ii–V–I, then a tune in E♭" [A SPEC-RBI-ROTATION §3].

## 2. The ladder of harmonic devices

Each device has an **opening level** on Harmony · connecting. That level gates (a) the device's appearance as a reharm or sub, and (b) the opening of standards whose written changes contain it.

| # | Device | Level | Sources | Detectable from chords alone? |
|---|---|---|---|---|
| 1 | Diatonic triads, I–IV–V, I–V | 0–2 | Trinity improvisation: Initial I–V, G2 adds IV [V-repo CALIBRATION §3.18] | yes |
| 2 | Basic 12-bar blues (I7 IV7 V7) | 1–2 | ABRSM Jazz G1–2 blues list (Bags' Groove, C-Jam Blues, Now's the Time) [V]; Aebersold Vol. 2 early in his order [V] | yes, by pattern (keyAreas returns no cadence, see §3) |
| 3 | Modal vamp (one mode, one chord) | 1 (vamp) / 5 (a modal tune) | ABRSM Jazz G1 Dorian / Mixolydian scales [V]; G5 All Blues, G4 Footprints [V]; Aebersold Vol. 1 "modal-first" [V] | yes, by pattern |
| 4 | **Diatonic ii–V–I**, 7th chords | 3 | Trinity G3 adds ii [V-repo]; Levine *Jazz Piano Book* ch. 2 [V]; Aebersold Vol. 3 (ii–V–I) in his early order [V]; ABRSM G3 Fly Me to the Moon [V] | yes (`harmonyOf`: m7 → dom up a 4th = ii) |
| 5 | I–vi–ii–V turnaround | 3–5 | Trinity adds vi at G5 [V-repo]; app stage 3b at L3 [A] (Trinity puts vi two grades later) | yes |
| 6 | **Secondary dominants** (V/V, VI7 → ii, V/ii, V/vi) | 4 | Trinity 7ths G6, iii G7 [V-repo CALIBRATION §3.13]; jazz blues bar 8 VI7 (ABRSM G4 Blue Monk) [V]; canon-piano Q9 [A] | yes (V-sec, V-min) |
| 7 | **Minor ii–V–i** (iiø V7♭9 i) | 5 | ABRSM G5: Autumn-type tunes, Blue Bossa [V]; Trinity minor keys from G4 [V-repo]; Rutgers semester 2 Softly as in a Morning Sunrise [V] | yes (hd7 → dom → minor) |
| 8 | **Rhythm changes, A section** (I–vi–ii–V ×2, I–I7–IV–iv) | 5 | ABRSM G5 Oleo [V]; Rutgers semester 2 Oleo [V] | yes (`rhythm-a` is recognised: 2 key areas) |
| 9 | Half-bar ii–V insertion (temporary ii–V) | 5 | RBI tier 3 subs S6 [A]; Levine *Jazz Theory Book* Part III (reharm) [V] | the insertion is generated, see §3 |
| 10 | **Key-centre shifts** (ii–V to non-diatonic keys: Tune Up, Lady Bird, There Will Never Be Another You) | 6 | ABRSM Perf G6 There Will Never Be Another You [V]; Indiana undergraduate list [V] | yes (keyAreas: 2–4 areas) |
| 11 | **Backdoor ii–V** (iv7 ♭VII7 → I) | 6 | RBI tier 3 [A]; dominant-tensions ♭VII7 Lydian dominant [A]; Lady Bird's Fm7 B♭7 → C (g) | yes (dist = 2) |
| 12 | **Tritone sub** (♭II7) | 6 | Levine *Jazz Piano Book* ch. 6, *before* rootless voicings [V]; RBI tier 3 [A]; CALIBRATION §3.13 L6–8 [A] | yes (non-resolving dominant a half step above the target) |
| 13 | Ballad harmony: back-cycling, minor-major line cliché | 6–7 | ABRSM Perf G6 Angel Eyes, G8 'Round Midnight [V] | yes (chains of V-sec) |
| 14 | **Rhythm changes, whole form at tempo** (III7–VI7–II7–V7 bridge) | 7 | Rutgers semesters 2 and 4 [V]; Levine *Jazz Theory Book* ch. 11 [V]; Aebersold advanced tier (I Got Rhythm) [V]; Illinois graduate [V] | yes (bridge = V-sec chain) |
| 15 | **Multi-key standards** (ATTYA, Stella, Have You Met Miss Jones) | 7 | Aebersold advanced tier: Stella, ATTYA, Miss Jones [V]; Indiana undergraduate list [V] | yes (keyAreas: 5 areas in attya and stella) |
| 16 | Related ii of the tritone sub, tritone turnaround, ♭VI7, minor-key subs | 7 | RBI tier 4 [A]; research §2.2 S2 / S8 / S9 [A] | generated; **not built in `insertSubs`** (see §3) |
| 17 | Harris 6th-diminished movement, borrowing on the head | 7–8 | docs/BARRY-HARRIS-THEORY.md [A, verified parts only, [[only-verified-theory]]] | needs the melody, see §3 |
| 18 | Post-bop / modal-sus forms (Maiden Voyage, Inner Urge) | 8 | ABRSM Perf G8 Inner Urge [V]; Indiana graduate post-bop [V]; Rutgers semester 7 Inner Urge [V] | partly: sus and modal detectable, the "logic" is not functional |
| 19 | **Coltrane changes** (major-3rd key cycle) | 8 | Rutgers semester 7 Giant Steps [V]; Indiana graduate [V]; Levine *Jazz Theory Book* ch. 15 + Coltrane's reharms of Body and Soul and Spring Is Here [V]; Aebersold advanced [V] | yes (3 key areas a major 3rd apart, ≥ 2 chords a bar) |

**Cross-check with the schools.** Rutgers' 7-semester jury (the only graded university ladder found) places devices in the same order [V]:
- each semester mixes a blues, a Latin tune, a ballad, a bebop or up-tempo tune and a modal tune;
- rhythm changes appear in semesters 2 and 4 (Oleo, Anthropology);
- Giant Steps appears only in semester 7.

**Extensions ladder (Harmony · building)** [A CALIBRATION §3.12, re-anchored]:
1. triads (L0–1);
2. 7ths (L2);
3. shells with 9 and 13 (L3–4);
4. rootless A/B with ♭9 / ♭13 by target (L5);
5. upper structures (L6);
6. two-hand and drop 2 (L7);
7. quartal / So What and free tensions (L7–8).

Sources: Levine's *Jazz Piano Book* chapter order runs 3-note → adding notes → tritone sub → rootless → altering → So What → fourths → upper structures → block chords [V]. The app's levels follow this order.

## 3. Feasibility: can the engine build the ladder from chord symbols alone?

**Test run for this doc** (a throwaway vitest probe, not committed). I ran `parseChart` → `keyAreas` → `harmonyOf` → `insertSubs` (tiers 1–4) over all 44 charts in `standards.ts`. Findings:

| Finding | Evidence | Consequence |
|---|---|---|
| Functional tunes get correct key areas | attya 5 areas, stella 5, two-five-keys 6, tune-up 3, solar 4, giant 3, autumn 2, blue-bossa 2: no chord left without a key | **harmony, function, scale menus and rotation work from chords alone** |
| **Blues and modal tunes get no key area** | blues-f / bb / basic / waltz, so-what, maiden, cantaloupe, chameleon, modal-a: every chord null → fallback tonic; blues I7 and IV7 tagged `V-free` (5–8 per chorus) | `V-free` opens **Lydian dominant** over a blues I7 by menu, which is wrong in style (blues I7 = Mixolydian / blues scale) → a **blues and modal classifier is needed** before menus [I] |
| Tier 4 inserts too many subs on dense tunes | giant 22 subs at T4 (0 at T1–2), rhythm-full 27, two-five-keys 16 | at T4 the spacing gap drops to 1 bar → needs a density cap tied to harmonic rhythm (no sub where there are already 2 chords a bar) [I] |
| **The tier-4 and tier-5 sub list is not built** | `insertSubs` loops over levels 3, 2, 1 only; S2 (related ii of the sub), S8 (tritone turnaround), S9 (♭VI7), the minor-key subs and S12 Coltrane are missing; valentine and minor-two-five-keys get 0 subs at every tier | devices 16 and 19 of §2 cannot be inserted yet; they exist only where the chart already contains them |
| Standards get no subs in a stage | `stageGen.ts:370` skips `std` forms | see §1.3 proposal |

**Derivable from chord symbols alone** [I, backed by the probe and the code]:
- **Key areas, functions and ii–V detection:** `keyAreas`, `harmonyOf`.
- **Opening level** (§2 device list): count of key areas, interval between areas (4th, 3rd, half step, major-3rd cycle), chords per bar, minor ii–V, backdoor, tritone pattern, V-sec chains, form length.
- **Extensions by target:** a dominant to a minor target gets ♭9 ♭13; to a major target, 9 13; non-resolving gets ♯11 ([[dominant-tensions-2026-12-08]]). This uses the next chord only.
- **Half-bar subs and ii–V insertion:** `insertSubs` with `subFits`, which checks root motion, guide-tone steps and bass.
- **RBI scale menus and rotation:** `menuFor`, `assignScales`. Written tensions override the menu, so a G7alt is never given Mixolydian.
- **Voicings:** shells, rootless A/B alternating, two-hand, drop 2, with voice leading by the minimal-motion rule ([[voice-leading-default]]).
- **Comping rhythms and LH patterns** over any chart.
- **k-istage stage choice:** form class (§1.3) and harmonic rhythm.
- **Keys:** transposition of chord symbols is exact.

**Needs the melody** [I; RBI research §2.1 makes the melody check a condition of every sub]:
- **Reharmonising the head:** a sub must fit the held melody note. Example: a tritone sub under a melody on the 5th of V gives a ♭9 against the sub.
- Chord-melody, block chords and drop 2 under the melody. Melody-on-top voicing needs the melody pitches.
- Grading the head and its embellishment: what was written versus what was played.
- Where fills go (the melody's rests), intros built from the last 4 bars, and tag endings.
- The Harris 6th-diminished movement under a melody.

**Needs human judgment or a checked chart** [I]:
- **Blues versus functional dominants, and modal or post-bop logic.** The probe shows these are not detectable by cadence. A pattern classifier gets the common cases (12-bar I7 IV7 V7; one chord ≥ 4 bars = modal). Shorter-style non-functional tunes still need a human tag.
- **Lead-sheet hygiene:**
  - wrong or misread symbols;
  - dialects: `-7`, `mi7`, `ø`, `alt`, `7(♯9♭13)`;
  - slash and pedal chords, missing bars;
  - repeats, first and second endings, D.S. and coda.
  
  The parser must reject what it cannot read, not guess.
- **Feel, tempo and style** (ballad, bossa, waltz, up-tempo). These are not in the chords and the user must state them.
- **Ambiguous function:** a minor tonic written m7 versus m6, iii versus a ii of a ii–V, a I7 that is a tonic (blues) or a V/IV.

**Verdict.** User lead sheets **can** join the ladder for these parts:
- Harmony;
- LH and comping;
- the solo, with RBI scales, rotation, subs and stages;
- Keys.

Four conditions apply, all [I]:
1. The chart parses fully, with no unknown symbol.
2. The user confirms its form, feel and tempo.
3. The blues / modal classifier tags it, and a tune with no detectable function stays at "modal vamp" rules.
4. It carries an "unchecked chart" tag, the same as `chartChecked:false` today.

The **head** parts (melody, reharm of the head, chord-melody) join only if the user also supplies the melody (MusicXML or MIDI) through My song. That is user-owned content on the device ([[my-songs-legal]]). Engine work before that: the blues / modal classifier, T4–T5 subs in `insertSubs` with a density cap, a form / repeat parser, and subs on `std` solo choruses.

## 4. The curated list

**What it is for.** Every form and device at every level has at least two standards, and every rung has at least one tune whose **melody** the app may serve under US law.

**The PD column.** US public domain = first published in the US in 1930 or earlier (as of 2026, the 1930 works entered on 1 January 2026) [V-repo AUDIT-JAZZ-REPERTOIRE §3; [[us-copyright-law]]]. Years are **(g)**: each must be checked against the Copyright Office catalogue (renewal) before a melody ships. "Changes" is always allowed (§4.1). "In app" gives the `standards.ts` id when a chart exists.

| Standard | Form | Devices (§2 #) | Opens at (Harmony) | Notes and sources | US PD (≤1930) | In app |
|---|---|---|---|---|---|---|
| When the Saints Go Marching In | 16-bar song, I–IV–V | 1 | 0 | trad. | yes | songbook |
| St. Louis Blues (Handy, 1914) | blues + minor strain | 2, 7 | 1 | — | yes (g) | — |
| Basic blues in F / B♭ | 12 bar | 2 | 1 | ABRSM G1–2 blues [V] | form, no work | blues-basic |
| Basin Street Blues (1928–29) | 16 bar, V-sec chain | 6 | 4 | — | yes (g) | — |
| Dorian vamp / So What | modal AABA | 3 | 1 vamp / 5 | ABRSM G1 modes; Aebersold beginner [V] | no (1959) | dorian-vamp, so-what |
| Cantaloupe Island | 16-bar modal | 3 | 5 | LCM G8 vamp option [V] | no (1964) | cantaloupe |
| Bye Bye Blackbird (1926) | 32 bar, diatonic + V-sec | 4, 6 | 3 | — | yes (g) | — |
| My Blue Heaven (1927) | AABA 32 | 4, 6 | 3 | heads.ts verify | yes (g) | head (verify) |
| Five Foot Two (1925) | AABA 32, dominant cycle | 6 | 4 | — | yes (g) | realMusic |
| Fly Me to the Moon | 32, circle of 5ths | 4, 6, 7 | 3–4 | ABRSM G3 [V] | no (1954) | fly (A only) |
| Satin Doll | AABA, ii–V chains by step | 4, 10 | 4 | LCM G3 [V]; Aebersold beginner [V] | no (1953) | satin |
| Ain't Misbehavin' (1929) | AABA 32, V-sec, iv | 5, 6 | 4 | — | yes (g) | — |
| Honeysuckle Rose (1929) | AABA 32, ii–V on IV, bridge V-sec | 4, 6 | 4 | LCM G7 [V] | yes (g) | — |
| Jazz blues in F (VI7, ii–V) | 12 bar | 2, 4, 6 | 4 | ABRSM G4 Blue Monk [V]; Illinois / Louisville blues [V] | form | blues-f, blues-bb |
| Blues waltz | 12 bar in 3 | 2, 6 | 5 | DePaul waltz [V] | form | blues-waltz |
| Softly as in a Morning Sunrise (1928) | AABA minor | 7 | 5 | ABRSM G2 arrangement; Rutgers semester 2 [V] | yes (g) | — |
| Autumn Leaves | AABC, major + minor ii–V | 4, 7 | 5 | Aebersold beginner; LCM G8; Illinois [V] | no (1945–47) | autumn |
| Blue Bossa | 16, minor + key shift | 7, 10 | 5 | ABRSM G5 [V] | no (1963) | blue-bossa |
| Minor blues | 12 bar minor | 7 | 5 | — | form | minor-blues |
| Love Me or Leave Me (1928) | AABA minor | 7 | 5 | heads.ts verify | yes (g) | head (verify) |
| I Got Rhythm (1930) | rhythm changes AABA | 8, 14 | 5 (A) / 7 (whole) | Aebersold advanced [V]; Rutgers Oleo semester 2 [V] | **yes** (1930) | rhythm-a, rhythm-full; realMusic chords |
| Song for My Father / The Girl from Ipanema | Latin, minor / bridge II7 | 3, 10 | 5 | Louisville Latin list [V] | no (1964 / 1962) | song-father, ipanema |
| Lover, Come Back to Me (1928) | AABA, major bridge | 7, 10 | 6 | — | yes (g) | — |
| What Is This Thing Called Love? (1929) | AABA, ii–V to minor targets | 7, 10 | 6 | Indiana undergraduate list [V] | yes (g) | — |
| Tune Up | 16, three keys down a step | 10 | 6 | — | no (1953) | tune-up |
| There Will Never Be Another You | 32, key shift to iv | 10, 11 | 6 | ABRSM Perf G6 [V] | no (1942) | never-another (half) |
| Lady Bird | 16, backdoor, tritone turnaround | 11, 12 | 6 | — | no (g) | ladybird |
| Tea for Two (1924) | 32, A-section key shift A♭ → C | 10 | 6 | — | yes (g) | — |
| Indiana (1917) / Whispering (1920) | 32 ABAC, V-sec chains | 6, 10 | 6 | Donna Lee / Groovin' High contrafacts [V-repo STANDARDS_LEGAL] | yes (g) | head (verify) |
| Georgia on My Mind (1930) | ballad AABA, back-cycling | 6, 13 | 6 | — | yes (g) | — |
| Star Dust (1929) | ballad, V-sec, iv | 6, 13 | 6 | — | yes (g) | — |
| Misty / My Funny Valentine | ballad, iv, line cliché | 13 | 6 | Rutgers semester 1 Misty [V]; LCM G5 Valentine [V] | no (1954 / 1937) | misty, valentine |
| Embraceable You / But Not for Me (1930) | ballad / 32 with V-sec | 6, 13 | 6 | LCM G5 Embraceable [V] | yes (g) | — |
| Bird blues (Blues for Alice changes) | 12 bar, descending ii–Vs | 10, 12 | 7 | Rutgers semester 5; Colorado; DePaul [V] | no (1951) | bird-blues |
| Rhythm changes whole form at tempo | AABA 32 | 14 | 7 | Illinois graduate; DePaul [V] | via I Got Rhythm: yes | rhythm-full |
| Sweet Georgia Brown (1925) | 32, V-sec chain III7–VI7–II7–V7 | 6, 14 | 7 | Aebersold intermediate [V] | yes (g) | — |
| All the Things You Are | 36, five keys | 15 | 7 | Indiana undergraduate; Aebersold advanced; Louisville [V] | no (1939) | attya |
| Stella by Starlight | 32, five keys, iiø chains | 7, 15 | 7 | Indiana; Colorado; Aebersold advanced [V] | no (1944) | stella |
| Have You Met Miss Jones? | AABA, major-3rd bridge | 15, 19 | 7–8 | Indiana; Aebersold advanced [V] | no (1937) | miss-jones (bridge) |
| Solar | 12, four keys | 10, 15 | 7 | — | no (1954) | solar |
| Love for Sale (1930) | AABA, minor / major | 7, 10 | 7 | — | yes (g) | — |
| Body and Soul (1930) | ballad AABA, bridge half step up | 13, 15; Coltrane reharm (19) | 7 (ballad) / 8 (reharm) | Rutgers semester 5; Louisville graduate; Levine *Jazz Theory Book* Coltrane reharm [V] | yes (g) | — |
| Maiden Voyage / Inner Urge | sus modal / post-bop | 18 | 8 | ABRSM Perf G8 Inner Urge; Indiana graduate [V] | no (1965 / 1964) | maiden |
| 'Round Midnight | ballad, minor, chromatic ii–Vs | 13, 16 | 8 | ABRSM Perf G8; Rutgers semester 7 [V] | no (1944) | — |
| Confirmation / Donna Lee (bebop heads) | AABA / ABAC | 14, 16 | 8 | ABRSM Perf G8 Confirmation; Indiana; Colorado [V] | no (1946 / 1947) | fast-aaba-cycle, bebop-form (own forms) |
| Giant Steps / Countdown | Coltrane cycle | 19 | 8 | Rutgers semester 7; Indiana graduate; Aebersold advanced [V] | no (1960 / 1959) | giant, giant-slow, coltrane-subs |

**Coverage check.** For each class: a "melody" PD tune, and the chord-only options.

| Form or device | Melody-PD tune | Chord-only option |
|---|---|---|
| I–IV–V | Saints | — |
| Blues | St. Louis Blues | blues-f |
| AABA diatonic | My Blue Heaven, Bye Bye Blackbird | Satin Doll |
| Secondary dominants | Five Foot Two, Basin Street | sec-dominants-c |
| Minor | Softly as in a Morning Sunrise, Love Me or Leave Me | Autumn Leaves |
| Rhythm changes | I Got Rhythm | rhythm-full |
| III7–VI7 chain | Sweet Georgia Brown | — |
| Key shift | Tea for Two, Lover Come Back | Tune Up |
| Ballad | Georgia, Star Dust, Body and Soul | Misty |
| Multi-key | Body and Soul | ATTYA |

**Gaps:**
- **No PD melody exists for the modal, Coltrane or post-bop rungs.** Those rungs run on changes only, or on the user's own lead sheet.
- **No PD Latin head.** Bossa nova is post-1958.

**Not yet in `standards.ts`** (add as changes, [I]): St. Louis Blues, Bye Bye Blackbird, Ain't Misbehavin', Honeysuckle Rose, Softly as in a Morning Sunrise, Lover Come Back to Me, What Is This Thing Called Love, Tea for Two, Georgia, Star Dust, Embraceable You, Sweet Georgia Brown, Love for Sale, Body and Soul, 'Round Midnight. Every PD melody also needs a checked transcription from period sheet music before it is served ([[only-verified-theory]] applies to notes too; AUDIT-JAZZ-REPERTOIRE open questions 1–2).

### 4.1 The claim "chord progressions are not copyrightable": does it hold?

**Mostly yes, under US law, with two caveats.** [V-repo docs/research/MUSIC_SOURCES_LEGAL.md and STANDARDS_LEGAL.md, which cite the primary sources]

- **US Copyright Office, *Compendium (Third)* §802.5(A):** common chord progressions, like notes and rhythms on their own, are generally not copyrightable.
- ***Structured Asset Sales v. Sheeran*, 2d Cir., 1 Nov 2024, No. 23-905:** a chord progression plus its harmonic rhythm are basic "musical building blocks". Copying them alone is not infringement.
- **Practice:** the bebop contrafact tradition is a century of new melodies on existing changes (Donna Lee on Indiana, Groovin' High on Whispering, Oleo and Anthropology on I Got Rhythm) without a successful suit [V-repo STANDARDS_LEGAL §3].

**Caveat 1. Selection and arrangement.** *Sheeran* concerned a common progression. No US appellate case squarely tests a whole tune's distinctive sequence, for example Giant Steps' cycle. Risk is low but not zero. A specific published **arrangement** may also be protected as a derivative work: a fake book's chart with its reharms, voicings and layout, or a transcribed comping part. **Mitigation, already the owner's rule:** the app writes its own charts from analysis, never copies a Real Book page, and varies voicings and subs by engine.

**Caveat 2. Melody, lyrics and recordings.** These remain protected. The title alone is not copyrightable (*Compendium* §313.4(C) [V-repo]). Serving a post-1930 melody, even "by ear" in the app, is not covered.

Outside the US (EU, Israel) the answer is untested, per the same repo docs. That does not matter while US law governs [[us-copyright-law]].

## 5. Open questions for the owner

1. **Keys of a part:** take the Technique key set intersected with the part's own set (K_H or K_I), or the Technique set alone as you wrote? *My default: the intersection, so nobody improvises in a key before its scale is under the hands (§1.4).*
2. **How "learned" is shown:** one mark per part (head, harmony, LH, comping, solo, time) with its own level, plus a single "standard level" = the lowest part? *My default: yes, both. The single number is only a summary.*
3. **User lead sheets:** let them into the Harmony, LH, comping, solo and keys ladders under the four conditions of §3, tagged "unchecked chart"; the head parts only with a melody file? *My default: yes.*
4. **PD melody backbone:** build the head rungs on the ≤1930 list of §4 (I Got Rhythm, Body and Soul, Honeysuckle Rose and the rest)? Each melody needs a checked transcription from period sheet music, so who checks: you, or an agent against Library of Congress / Levy scans with your spot check? *My default: an agent transcribes from scans; you spot-check 2 bars a tune.*
5. **New k-istage rungs:** add 32-bar AABA (L5), ballad (L6), distant modulation (L8) and Coltrane changes (L8), plus a "Perform the standard" composite under Repertoire that credits each part to its own area? *My default: yes to all five.*
6. **Subs on standards' solos:** allow half-bar subs on a standard's solo choruses from Improvisation L5, with the melody check kept for the head only? *My default: yes.*

## 6. Sources

**Exam boards**
- ABRSM Jazz Piano Practical Grades 1–5 syllabus (2013 text, re-hosted 2023-12) [V]: https://www.abrsm.org/sites/default/files/2023-12/jazz-piano-syllabus-grades-1-5.pdf. Three tunes (blues, standard, contemporary) with a notated head, at least one improvised section and a minimum tempo; unaccompanied; pedal not expected until G5; scales per grade; example tunes per grade.
- ABRSM Jazz Piano Performance Grades from 2026 (G6–8) [V]: https://www.abrsm.org/sites/default/files/2025-09/Jazz%20Piano%20Performance%20Grades%20Syllabus%20from%202026.pdf.
  - Real Book lead sheets with bass and drums.
  - The head "with a clear melody and appropriate accompaniment realised from the chord sequence".
  - Solo length: about 1.5 / 2 / 2–3 choruses at G6 / G7 / G8.
  - No transposing.
  - Note: ABRSM Jazz was **not** withdrawn; G6–8 were added in 2026.
- LCM Jazz Piano 2016 syllabus and repertoire list [V]: https://lcme.uwl.ac.uk/media/l2ikj2zw/jazz-grades-syllabus-2016.pdf and https://lcme.uwl.ac.uk/media/n2zfptnc/jazz-piano-rep-list-2016.pdf.
  - G3–4: embellishments, fills, turnarounds.
  - G6–8: head plus two choruses; Real Book option (head, one chorus, head).
  - Optional memorised piece; G8 iconic vamp from memory.
- Trinity Rock & Pop Keyboards 2018 (improvising parameters, read from a badly converted table) [V, approximate]: https://www.trinitycollege.com/resource/?id=6741. Trinity Piano improvisation stimulus chords per grade [V-repo CALIBRATION §7].
- RSL Popular Piano 2015 (improvisation and interpretation G1–5; quick-study lead sheet G6–8) [V]: https://cloud.rslawards.com/file/download/rockschoolpianosyllabus.pdf.

**Universities** [V]
- Rutgers jury (7 semesters, 5 memorised tunes each): https://sites.rutgers.edu/mgsa-jazz/resources/jury-requirements/ and non-majors: https://sites.rutgers.edu/mgsa-jazz/resources/jury-requirements/non-piano-majors/
- Indiana Jacobs: https://www.music.indiana.edu/admissions/auditions/jazz-studies.html
- Miami Frost: https://admissions.frost.miami.edu/undergraduate/audition-requirements/jazz/index.html
- Illinois: https://music.illinois.edu/admissions/applicant-auditions/jazz/jazz-piano-audition-requirements
- Louisville (explicit BPMs): https://music.louisville.edu/admission/audition-requirements/jazz-audition-requirements
- DePaul: https://music.depaul.edu/admission/auditions/undergraduate/jazz-piano
- Colorado Boulder: https://www.colorado.edu/music/academics/departments/jazz-studies/studios/jazz-piano-studio/jazz-piano-audition-information
- UNT (2017 archive; 2025 handbook): https://webarchive.library.unt.edu/web/20171204232142/http://jazz.unt.edu/auditions-jazz-piano and https://music.unt.edu/keyboard/piano/files/piano-handbook_for-jazz-concentration-students_updated-fall_2025.pdf
- Berklee: private instruction levels 1–8 (no per-level jazz content published): https://college.berklee.edu/node/2371971; Berklee Online piano Level 8: https://online.berklee.edu/courses/private-piano-lesson-level-8
- Not reachable or no content: Juilliard, New School, William Paterson, Michigan, Manhattan School of Music.

**Pedagogy**
- Mark Levine, *The Jazz Piano Book* (Sher, 1989), table of contents [V]: https://www.jazzbooks.com/mm5/samples/D-JP.pdf
- Mark Levine, *The Jazz Theory Book* (Sher, 1995), table of contents (ch. 10 blues, ch. 11 rhythm changes, ch. 15 Coltrane changes, Coltrane's Body and Soul reharm) [V]: https://www.jazzbooks.com/mm5/samples/D-MLT.pdf
- Jamey Aebersold, *Jazz Handbook* (order of study; song list in beginner / intermediate / advanced tiers) [V]: https://www.jazzbooks.com/mm5/download/FQBK-handbook.pdf; Vol. 1: https://jazzbooks.com/jazz/product/V01BK
- Jazz at Lincoln Center, Essentially Ellington rubric (soulfulness, rhythm section, soloing, interpretation, musicianship; no piano-specific levels) [V]: https://jazz.org/wp-content/uploads/2023/10/Schedule-B-Scoring-Rubric.pdf
- Barry Harris: only the verified material in docs/BARRY-HARRIS-THEORY.md and SPEC-RBI-ROTATION §6 (Track B) [A]. Nothing new about Harris is claimed here.
- **Not found or not searched:** NAfME standards for jazz piano levels; a Berklee per-level jazz piano outline; Hal Leonard Jazz Piano Method levels. Lower-authority lists (Learn Jazz Standards, Open Studio pathway) were read but not used as anchors.

**Law** [V-repo]: docs/research/MUSIC_SOURCES_LEGAL.md (Compendium §802.5(A), *Sheeran* 2d Cir. 2024); docs/research/STANDARDS_LEGAL.md (contrafacts, titles); docs/AUDIT-JAZZ-REPERTOIRE-2026-12-13.md §3.

**App** [A]:
- src/engine/improv/stageLadder.ts, src/engine/improv/stageGen.ts (line 370);
- src/engine/rotation.ts (`keyAreas`, `harmonyOf`, `insertSubs`, `subFits`, `menuFor`);
- src/engine/standards.ts;
- docs/SPEC-PRACTICE-BY-SUBAREA.md §4.2;
- docs/CALIBRATION-PIANO-GRADES.md §3.12–3.23;
- docs/PIANO-SUBAREAS.md §1;
- docs/SPEC-RBI-ROTATION.md;
- docs/research/CHORD-SCALE-ROTATION.md §2 and §5.
