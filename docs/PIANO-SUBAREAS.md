# Piano: every sub-area, its supply and its gap (v2, 2026-12-11)

## תקציר בעברית

1. **מה השתנה.** הבעלים אישר רשימה סופית של תתי־תחומים בפסנתר. **תת־תחום** הוא מיומנות, לא משפחת תרגילים. כדי לעלות **דרגה** (0–8) בתחום, צריך לעלות בכל תת־תחום שקיים בדרגה הזאת.
2. **שיוך שלבי התרגיל.** שייכתי כל אחד מ־807 **שלבי התרגיל** בפסנתר לתת־תחום אחד, לפי מה שהוא מאמן ולא לפי שם המשפחה. הטבלה המלאה בנספח.
   - 112 שלבי תרגיל עוברים לתחום אחר. 26 מהם הם המעברים שכבר החלטת עליהם: ליווי פופ (`k-pop`) עובר ל־Comping, וליקי הגישה בסולם (`k-keylick`) עוברים ל־Improvisation.
   - 27 משפחות מתפצלות בין כמה תתי־תחומים.
   - 14 שלבי תרגיל לא מתאימים טוב לשום מקום. הם מסומנים בנספח.
3. **המינימום שהשתמשתי בו.** בכל תת־תחום: לפחות 4 שלבי תרגיל בכל דרגה, ובתחומים עם 12 סולמות – 4 שלבי תרגיל ב־12 סולמות. סך התחום לא יורד מהמינימום הקודם.
4. **בדקתי שלוש אפשרויות לווריאציות** (אותו שלב תרגיל עם דרישה נוספת, כמו "לנגן חלש" או "קליק רק על 2 ו־4"):
   - (A) הכלל של היום: וריאציות ממלאות עד שליש מהמינימום של תת־תחום.
   - (B) עד שני שלישים.
   - (C) בלי הגבלה.
5. **שלבי תרגיל חדשים שצריך:** 127 לפי A, 116 לפי B, ו־103 לפי C. כולם הרחבות של סוגי תרגיל קיימים, בלי מוזיקה שאני כותב.
6. **איפה וריאציות לא יכולות לעזור.** הן מכסות רק את Touch ואת Time. בשאר התחומים (Technique, Harmony, Solo piano, Improvisation, By ear) הן לא יכולות להחליף שלבי תרגיל. שם הפער נשאר 96 שלבי תרגיל בכל אפשרות.
7. **הפערים הגדולים:**
   - Solo piano: 26;
   - Improvisation: 23;
   - Time: עד 32 לפי A;
   - ארפג׳יו: 12. בדרגה 1 אין אף שלב תרגיל של ארפג׳יו.
8. **מגבלה של היום.** לפי כלל הדרגות של הווריאציות, וריאציה של עוצמה לא יכולה לעלות מעל דרגה 5, ווריאציה של ארטיקולציה לא מעל דרגה 4. בדרגות הגבוהות העוצמה מגיעה מקטעים ביצירות.
9. **מה עוד נשאר.** "עבודת חילוץ" של כ־178 יחידות: למצוא אוטומטית קטעים מתאימים ביצירות ובצ׳ארטים שכבר יש. אם הגלאים (הקוד שמוצא קטעים ביצירות) לא יעברו את בדיקת הדיוק, צריך עוד כ־42–54 שלבי תרגיל.
10. **החלטות שקיבלתי** על הדרגה שבה מתחיל כל תת־תחום ב־Time:
    - דופק: מדרגה 0;
    - חלוקה וסינקופה: מדרגה 2;
    - משקלים אי־זוגיים: מדרגה 4.

---

**Scope.** Piano only (`keys`). This is a count and a plan; nothing is built.

**What this version follows.** The owner's approved sub-area list of 2026-12-11, and the coordinator's two briefs: re-map every step, and add variant scenarios. It replaces v1 of this doc.

**Unchanged from v1** (see git history):
- the owner decisions of 2026-12-11;
- the inputs;
- the passage numbers.

**New measurement.** Three throwaway probes on this branch, deleted and not committed:
- every piano drill step: family, level, keys, title, spec kinds;
- the library features of v1;
- the variant capacity, computed from the step list.

The mapping rules, the counts and the scenarios come from a scratch script over that list. Its rules are in §2 and the appendix.

## 0. Terms

| Term | Meaning |
|---|---|
| **Level** (L0–L8) | the 0–8 rank (Hebrew דרגה) |
| **Sub-area** | a **skill** inside an area. You rise a level in an area only by rising in every sub-area that exists at that level |
| **Family** | a container in the Drills menu. It no longer decides where a step counts |
| **Drill step** | one level of a family, e.g. `arpeggios-4` (Hebrew שלב תרגיל). It belongs to exactly **one** sub-area, by what it trains |
| **Item** | what a minimum counts:<br>- **key-based areas:** a step = its keys (usually 12); a passage = 1;<br>- **no-key areas:** a step = 1, a passage = 1, a variant = 1 |
| **Passage** | a few bars of a library piece, served as an announced item. Counts from detectors are **upper bounds** (CG P0 has not checked them) |
| **Variant** | a step played with one added demand (VAR v1). It credits only the added demand's sub-area, in Touch or Time |
| **Extraction** | filling the minimum with passages or charts that already exist, once their builder exists. No new music, no new step |

## 1. The sub-areas, first levels, minimum

**Minimum (proposed in v1, used here).** Each sub-area needs max(4, ⌈area minimum ÷ sub-areas present⌉), in the area's unit. The area's total never drops below the CG v2 minimum:
- key-based areas: CG minimum 8 steps × 12 keys = 96 items; a sub-area needs 4 × 12 = 48. A sub-area alone at its level needs 96;
- no-key areas: CG minimum 12; a sub-area needs 4, or 6 when only two exist, or 12 when one exists;
- By ear and Sight-reading: 50 distinct items per sub-area;
- Repertoire: 8 pieces per sub-area.

**Why 4.** The cold-takes rule passes 3 different items at the level. The 4th is a spare, so a round is never forced onto the same three.

**Time also keeps one more rule:** ≥ 3 non-piece items per level (drills or variants), so a learner with no pieces can rise.

| # | Area · sub-area (proposed id) | First level | What is measured |
|---|---|---|---|
| 1 | Technique · scales (`scales`) | L0 | right notes, evenness, tempo on scales, modes, 3rds, key switching |
| 2 | Technique · arpeggios (`arpeggios`) | L0 | the same on arpeggios, broken and blocked chords |
| 3 | Technique · fingers (`fingers`) | L0 | each finger alone: five-finger, Hanon, held notes, two voices in a hand, trills, ornaments; also octaves, double notes, leaps |
| 4 | Technique · hands (`hands`) | L1 | the hands doing different things: polyrhythm, ostinato, canon, legato against staccato |
| 5 | Touch · dynamics (`dynamics`) | L0 | loud / soft, crescendo, accents, subito (velocity against a target) |
| 6 | Touch · balance (`balance`) | L1 | melody louder than accompaniment; from L6 also the top voice in one hand |
| 7 | Touch · articulation (`articulation`) | L0 | legato, staccato, portato, slurs (note length, overlap) |
| 8 | Touch · pedal (`pedal`) | **L4** (approved) | pedal down, change and lift against marks or harmony changes |
| 9 | Time · pulse with less click (`pulse`) | **L0** | steady time as the click thins: every beat, 1 and 3, 2 and 4, 1 only, a bar in 2, a bar in 4 |
| 10 | Time · subdivision & syncopation (`subdivision`) | **L2** | 8ths, triplets, 16ths, hemiola, displacement, swing, syncopation |
| 11 | Time · odd meters (`oddmeter`) | **L6** (CALIBRATION §8.5; was L4) | 5/4, 7/8, 9/8 groupings and changes on group boundaries |
| 12 | Harmony · building a chord (`build`) | L0 | the right chord or voicing from a symbol or a degree: triads → shells → rootless → drop 2 → 6th-diminished, colours |
| 13 | Harmony · connecting chords (`connect`) | L0 | cadences, progressions, voice leading, borrowing, key changes, reharmonisation devices |
| 14 | Comping (`comping`) | **L2** in a jazz / pop focus, **L5** in a classical focus (CALIBRATION §8.5) | chords in rhythm behind a melody or soloist; every style is variety inside it |
| 15 | Solo piano · left-hand patterns (`lh`) | L0 | root, waltz, Alberti, stride, 10ths, walking, boogie |
| 16 | Solo piano · melody with chords (`melchords`) | **L2** (first step: `k-tex-1`) | the melody on top with chords or bass under it: textures, harmonising a melody, chord-melody |
| 17 | Improvisation · vocabulary (`vocab`) | **L2** (first step: `jazz-2`) | learned licks, bebop lines, digital patterns, approach licks, played in time |
| 18 | Improvisation · building lines (`lines`) | L0 | choosing notes by rules over changes, guide tones, enclosures, triad pairs, unseen changes; at L0–L1 the drone and play-rest habits |
| 19 | By ear · play back (`playback`) | L0 | hear it, play it back in the same key |
| 20 | By ear · transposition (`transpose`) | **L5** (a required gate, owner 2026-12-11; level from CALIBRATION §8.5; was L2) | hear it in one key, play it in another |
| 21 | Sight-reading (`reading`) | L0 | an unseen passage: notes, no stops, tempo |
| 22 | Repertoire · pieces (`pieces`) | L0 | a cold whole run of a learned piece |
| 23 | Repertoire · memory (`memory`) | optional credit L1–L7, **required at L8** (owner 2026-12-11) | the same run with the score hidden |

**Time first levels: why.**
- **Pulse at L0.** It is the first Time skill. The owner's rule makes strict-piece passages with a sparse click count at L0–L2: 29 / 46 / 50 pieces.
- **Subdivision & syncopation at L2.** The first drills are there (`k-rhythm-1` subdivision, `k-rhythm-3` hemiola), and so is the first variant (displacement by a beat, axis level 2). Library syncopation counts only from L3, by CG's anchor.
- **Odd meters at L4.** The `k-odd` family starts at L4 with 2 steps. There is 1 step at L3 (`k-rhythm-4`, 5/4 and 7/8), which stays as practice, and no library piece changes meter before L7. Starting at L3 would add 3 new steps for one item of evidence.

**Below a first level.** `control-10` and `k-pedal-1` are pedal at L2, and `k-rhythm-4` is odd meter at L3. They stay as practice and count toward no rank.

## 2. Mapping every step: the rules, and what it shows

**Rule.** A step goes to the sub-area of what it **trains**. The order of decision:
1. a level override;
2. its generator kind (spec kind);
3. the family default.

The `LEVEL_HOME` moves and the generated 3rds rows already in the code are kept. The full table is in the **appendix**: 807 steps, each with its level, keys, sub-area and any area change.

**Totals.**
- **112 steps change area.** 26 of them are the owner's moves (`k-pop`, `k-keylick`); 86 are new.
- **27 of the ~55 families split across sub-areas.** The largest splits:

| Family | Splits into |
|---|---|
| `k-sharm` (64) | building 40 · connecting 12 · scales 8 · lines 3 · comping 1 |
| `k-cadlib` (41) | connecting 37 · left hand 4 |
| `harris` (29) | lines 23 · scales 3 · building 2 · connecting 1 |
| `k-reharm` (24) | connecting 15 · building 5 · comping 2 · left hand 1 · melody with chords 1 |
| `k-tpair` (18) | lines 14 · connecting 2 · comping 1 · melody with chords 1 |
| `voicings` (17) | building 7 · connecting 7 · comping 3 |
| `control` (16) | dynamics 7 · balance 3 · articulation 3 · reading 2 · pedal 1 |
| `k-tune` (15) | comping 5 · lines 5 · connecting 4 · melody with chords 1 |
| `k-sixdim` (14) | connecting 8 · building 6 |
| `k-ctx` (13) | lines 8 · connecting 3 · comping 2 |
| `k-indep` (13) | hands 6 · fingers 5 · balance 2 |

Also split, with fewer steps each: `advanced`, `k-keyx`, `k-theory`, `k-ctone`, `k-gospel`, `accomp`, `jazz`, `k-bebop`, `k-vocab`, `k-harrisline`, `k-solo`, `k-ear`, `k-gig`, `k-first`, `fingers`, `k-rhythm`.

**The 10 most surprising mappings:**
1. **`k-tune` leaves Repertoire entirely** ("Tunes: comp the head").
   - Roots, guide tones, shells, rootless, drop 2 through the head → Comping (5).
   - Reharm steps → Harmony · connecting (4).
   - Embellishing the melody → Improvisation · lines (5).
   - Melody and comp → Solo · melody with chords (1).
   
   Repertoire is left with `k-classic` and one `k-first` step.
2. **`k-harm` (13, "Harmonise a melody") leaves Harmony for Solo piano · melody with chords.** Block chords, drop 2 and drop 3 under a melody are chord-melody playing. It is twinned with `k-tex-14` already.
3. **`k-vocab-1` and `k-vocab-10`** (swing 8ths with the click on 2 and 4; "the gap, the 'and'") **go to Time · pulse.** They are the only pulse drills above L0 today.
4. **`k-indep-7` and `-12`** ("one hand loud, the other soft") **leave Technique for Touch · balance.** They are what balance means.
5. **`harris-1`, `-25` and `-26`** (the 6th-diminished scales, up and down), **plus `jazz-3` and `jazz-5`** (blues scales and chord scales), **go to Technique · scales.** They train the scale, not line building.
6. **`k-cadlib-7`, `-11`, `-13` and `-19`** (walking bass and stride tenths in the left hand through the ii–V charts) **leave Harmony for Solo · left-hand patterns.**
7. **`k-gig` leaves Repertoire:**
   - intros and endings → Harmony · connecting;
   - ballad left-hand 10ths → Solo · left hand;
   - ballad right-hand voicings → Solo · melody with chords.
   
   Intros and endings are progressions you build, not pieces you run.
8. **`k-theory` (Harmony, "Theory you play") goes mostly to Improvisation:**
   - digital 1-2-3-5 patterns → vocabulary (3);
   - pentatonic superimposition and triad-pair lines → lines (4).
   
   Only upper structures and the V's colours stay in building.
9. **`k-harrisline-8` and `-9`** ("upbeat comping 2+ and 4+", "hit only the ands") **leave Improvisation for Comping.**
10. **`k-first` (11 steps) spreads over 6 sub-areas:**
    - clef reading → Sight-reading;
    - "a first piece" → Repertoire;
    - chord symbols → Harmony · building;
    - pop LH root and RH triad → Comping;
    - five-finger work → fingers;
    - thumb under and black keys → scales.

**Steps that fit nowhere well** (flagged in the appendix; best home given):
- `k-first-4` black-key groups: orientation, not a scale.
- `k-first-6` hands separately then together: coordination at L0, put in fingers because hands starts at L1.
- `k-ear-7` harmonise by ear: half By ear, half Harmony.
- `k-impro-1…7` drone and play-rest habits: free improvisation, neither vocabulary nor lines over changes.
- `k-solo-13` write your own chorus: composition.
- `k-organ-9` finger legato: articulation inside an organ comping texture.
- `k-harm-1` "the melody alone": no chords yet.
- `k-gospel-12` gospel scales inside a comping family.
- `k-rhythm-2` 3:2 and 4:3: Time, or Technique hands, which `advanced-2` already trains.
- `k-ctx-11`, `k-ctx-12` and the `k-gig` intros and endings: bandstand routines.
- `k-pop-6` a lead sheet with tune and accompaniment: melody with chords, kept in Comping by the owner's move.
- `k-sharm-45/46` 1-2-3-5 cells: scale pattern or vocabulary.
- `k-vl-8` voice leading under a melody.
- `k-tune-11…14` embellishing a written melody.

## 3. Supply per sub-area, levels L0…L8

**Columns:**
- **(a)** drill steps after the mapping;
- **(b)** passages, in pieces;
- **(c)** charts;
- **(d)** variant capacity in units. A unit is one (axis value, base family) at a variant level, computed by VAR §5.2's tier formula over the real step list and the musical-fit table in §4.

`·` means the sub-area does not exist yet.

| # | Sub-area | (a) steps L0…L8 | (b) passages L0…L8 | (c) charts | (d) variant capacity L0…L8 |
|---|---|---|---|---|---|
| 1 | scales | `6 2 13 11 8 8 10 3 41` | `2 24 20 16 7 13 26 25 40` | — | none |
| 2 | arpeggios | `1 0 3 4 8 1 2 1 1` | `11 16 23 20 8 14 11 23 42` | — | none |
| 3 | fingers | `6 3 6 4 2 4 5 5 1` | `20 24 36 32 8 16 24 30 42` | — | none |
| 4 | hands | `· 0 1 4 2 1 1 2 3` | `· 45 40 32 23 26 37 38 53` | — | none |
| 5 | dynamics | `0 0 3 2 1 1 0 0 0` | `0 19 20 15 10 10 16 10 27` (score marks) | — | `18 106 172 182 122 76 0 0 0` |
| 6 | balance | `· 0 0 4 1 0 0 0 0` | `· 60 46 38 14 19 36 36 49` (crude detector) | — | `· 10 12 18 0 0 18 15 0` (proposed axis) |
| 7 | articulation | `1 1 0 0 0 0 1 0 0` | `6 20 5 11 8 0 9 6 27` (L3+ any mark, weak; L5's 3 pieces not counted) | — | `0 36 60 81 27 0 0 0 0` |
| 8 | pedal | `· · · · 1 1 0 0 0` | `· · · · 3 5 7 4 10` (score marks) | — | `· · · · 34 57 50 0 0` (proposed axis) |
| 9 | pulse | `0 0 1 0 0 0 0 0 1` | `29 46 50 0 0 0 0 0 0` (owner rule: L0–L2 only) | — | `0 50 58 115 40 78 38 38 34` (proposed axis) |
| 10 | subdivision | `· · 2 0 2 1 1 0 0` | `· · 0 35 42 18 32 45 62` | — | `· · 20 65 77 73 24 0 0` |
| 11 | odd meters | `· · · · 2 1 2 1 1` | `· · · · 0 0 0 1 3` | — | none |
| 12 | building | `2 3 3 6 8 15 14 10 15` | not counted (chordify waits for the owner's check) | — | none |
| 13 | connecting | `3 0 9 7 8 11 30 29 47` | not counted | — | none |
| 14 | comping | `0 0 15 14 13 11 14 12 14` | — | songbook 40 PD (L0–L1), pop 20 (L1–L2), jazz 11 + heads 11 (L4–L6), as 12-key chart levels (CG P4) | none |
| 15 | left hand | `1 3 9 5 5 3 5 1 11` | Alberti `2 1 1 6 6 1 1 5 4` | — | none |
| 16 | melody with chords | `· · 1 1 2 2 4 9 20` | none (playing a written texture is reading) | songbook melodies as the tune for new steps | none |
| 17 | vocabulary | `· · 1 1 3 6 6 3 15` | none | — | none |
| 18 | lines | `1 1 6 6 3 12 21 18 48` | none | 31 tunes + 11 heads as unseen blocks from L2 (fresh, not cold items) | none |
| 19 | play back | `2 1 3 1 1 2 3 2 8`; distinct items `36 36 63 9 ≤60 60 65 22 148` | piece melodies (P6) up to `30 46 53 42 25 27 38 38 53` | songbook | none |
| 20 | transposition | `· · 0 0 1 0 0 0 0` | the same pool | songbook | none |
| 21 | sight-reading | `2 3 3 2 1 1 2 1 4`; generator ≥ 989 distinct per level | windows `0 0 12 22 192 224 196 0 222` | lead sheets | none |
| 22 | pieces | `1 2 2 1 1 1 1 1 0` | library `30 46 53 42 25 27 38 38 53` | — | none |
| 23 | memory | — | the same pieces, score hidden | — | none |

## 4. Variants: what they can carry, and where they cannot help

**Musical fit: which family takes which added demand.** This table is the probe's filter.

| Added demand | Fits (idiomatic) | Does **not** fit: flagged |
|---|---|---|
| **Dynamics** (p / f, crescendo, hairpin, accents, subito) | scales, arpeggios, finger work, licks and lines, chord drills (accent the top voice), comping, LH patterns, textures | — (fits everywhere a take is timed; on the microphone it is practice only) |
| **Articulation** (staccato, legato, two-note slurs) | scales, arpeggios, finger work, licks, comping rhythms, LH patterns | voice-leading and chord-connection drills: legato is the content, staccato chords hide the voice leading. Ballad textures under pedal: staccato against pedal is contradictory |
| **Balance** (proposed: one hand louder; top voice out) | hands-together scales and arpeggios (as `control-8` does), block chords and chorale-style progressions (top voice out), melody-with-chords textures | single-line runs in one hand (no second part to balance against), comping in rhythm (the band, not a melody, is the reference) |
| **Pedal** (proposed: change with each chord, syncopated legato pedal, half pedal) | arpeggios and broken chords, block-chord progressions and cadences, voice-leading drills, ballad textures, waltz / broken-chord LH patterns, gospel | **scales, Hanon and finger work, trills, octave runs, bebop lines and licks** (pedal blurs every note into the next). **Walking bass, boogie, stride at tempo, montuno, bossa and samba comping** (styles played dry). **Organ** (it has no sustain pedal). **Alberti in classical style** (light or no pedal; allowed only as "half pedal", flagged) |
| **Pulse** (proposed: thinned click 1 & 3, a silent bar in 4, 2 & 4, 1 only, every 2 bars, every 4 bars) | every timed drill: scales, arpeggios, lines, licks, chords in rhythm, comping, LH patterns | rubato items (`k-tex-15`, rubato ballad intros), by-ear and reading items, untimed acquisition takes |
| **Subdivision** (displacement by a beat, an 8th, a 16th; swing) | single-line runs, licks, comping rhythms, LH ostinati (VAR §3) | chord changes (moving them is a different progression), written rhythms that are the content (Time items, pieces), 3/4 in v1 |

**Variants on piece passages** (owner: "the same applies").
- **Allowed** by VAR §3: dynamics and articulation where the score has no mark of that kind.
- **Not counted here,** for two reasons:
  - imposing staccato on a cantabile line, or terraced p / f on a Romantic phrase, is often unmusical. Each piece needs a style check before it can carry a variant;
  - the passages already supply dynamics at L1–L8.
- **Pedal on unmarked passages** fits Romantic pieces and not Baroque ones: flagged, not counted.
- **A thinned click on a strict passage above L2** would close pulse at L3–L8 completely. But the owner's binding rule counts such passages only at L0–L2. That is an owner question (§7).

**The VAR tier formula caps variant evidence.** A variant's level = its axis level + a density bonus of at most 2. The highest dynamics value (subito, off-beat accents) is axis level 3, so **no dynamics variant reaches L6–L8**. Articulation tops out at L4, and subdivision at L7 (16th displacement, 5 + 2).

VAR §6 lists capacity 4 at L6–L8 for Touch, so it contradicts its own formula. Until VAR adds harder axis values, or lets the density bonus follow the base level, Touch L6–L8 can rest only on passages and drills. The same applies to articulation at L5+ and pedal at L7–L8.

**Where variants cannot supply evidence, by sub-area (one line each):**
- **Technique, all four:** a variant credits only the demand it adds, never the base's area (VAR §4). A scale with a crescendo is Touch evidence. **Arpeggios L1 has zero steps, so there is no base to vary.**
- **Odd meters:** a meter change rewrites the rhythm, which makes it a new item (VAR §2 "rate-changing feels"), not a variant.
- **Harmony building and connecting:** a new voicing, inversion or progression changes the notes, so it is a new step. The hand split credits nothing.
- **Comping:** a feel or swing variant credits Time, not Comping. A new style is a new step.
- **Solo left hand and melody with chords:** another left-hand pattern or texture changes the notes. That is a new step.
- **Improvisation, both:** the evidence is the choice of notes. A lick insert credits nothing (VAR §2).
- **By ear, Sight-reading:** VAR §3 forbids variants on fresh items. A varied item is no longer first contact.
- **Repertoire:** VAR §3 forbids variants on performance runs. Memory is a run mode, and its supply is the pieces.

## 5. Gap: new drill steps per sub-area, three variant scenarios

**The scenarios:**
- **(A)** variants cap at ⌊sub-area min ÷ 3⌋ (today's VAR);
- **(B)** cap at ⌊2 × min ÷ 3⌋;
- **(C)** no cap.

Passages are counted as in §3, as upper bounds. The "new" columns give steps per level L0…L8. The extraction column gives what passages and charts fill under A.

| # | Sub-area | New, A | New, B | New, C | Extraction (A) | What the new steps are (parametric only) |
|---|---|---|---|---|---|---|
| 1 | scales | `0` = **0** | 0 | 0 | 36 items | met |
| 2 | arpeggios | `3 3 0 0 0 2 2 2 0` = **12** | 12 | 12 | 123 items | `arpeggios`:<br>- L0–L1: broken and blocked triads, one octave, each hand, 12 keys;<br>- L5–L7: the existing broken, blocked and from-every-note kinds at those tempo bands |
| 3 | fingers | `0 0 0 0 2 0 0 0 0` = **2** | 2 | 2 | 56 | `fingers` held-note and trill kinds at the L4 band |
| 4 | hands | `· 1 0 0 1 1 0 0 0` = **3** | 3 | 3 | 203 (most detector-dependent) | `k-indep` ostinato at L1; `ind-poly` 2:3 at L4; per-hand articulation at L5 |
| 5 | dynamics | `4 0 0 0 0 0 0 0 0` = **4** | `2 …` = **2** | **0** | 20 | `control` f / p on a five-finger figure; a loud–soft echo between the hands |
| 6 | balance | **0** | 0 | 0 | 23 | met by passages. Under A, if the detector fails: 23 new `control` balance steps |
| 7 | articulation | `0 0 0 0 0 4 0 0 0` = **4** | 4 | 4 | 27 | `control` legato / staccato / portato at the L5 band. Variants stop at L4 (formula) and L5 has 3 marked pieces |
| 8 | pedal | **0** | 0 | 0 | 15 | met by score pedal marks + `k-pedal-2/3` + variants |
| 9 | pulse | `3 0 0 4 3 3 3 3 2` = **21** | `3 0 0 2 2 2 2 2 1` = **14** | `3 0 0 0 0 0 0 0 0` = **3** | 20 | `k-rhythm` `kr-pulse`:<br>- L0: quarters on one key, halves and rests, answer on beat 1;<br>- L3+: thinned-click steps on the sparse-click ladder (as CG §1.1 Time rows) |
| 10 | subdivision | `· · 2 0 0 0 0 0 0` = **2** | 0 | 0 | 17 | `k-rhythm` `kr-sub` straight ↔ triplet switch at L2 |
| 11 | odd meters | `· · · · 2 3 2 2 0` = **9** | 9 | 9 | 4 | `k-odd` ports: 5/4 and 7/8 shells at L4; 9/8, 5/8 and 11/8 groupings at L5–L7 (od-shell, od-ends, od-split kinds) |
| 12 | building | `2 1 1 0 0 0 0 0 0` = **4** | 4 | 4 | 0 | `k-sharm` triads and 7ths on every degree, block, in minor and major (L0–L2) |
| 13 | connecting | `1 4 0 0 0 0 0 0 0` = **5** | 5 | 5 | 0 | `cadences`: I–IV–V–I with inversions, I–vi–IV–V, plagal, in 12 keys (L0–L1) |
| 14 | comping | **0** | 0 | 0 | **16 chart levels** (L0–L1) | extraction: chart-derived levels (CG P4) |
| 15 | left hand | `7 5 0 0 0 1 0 3 0` = **16** | 16 | 16 | 9 | `k-lh` / `accomp`: root, open 5th and waltz under songbook melodies (L0–L1); walking and stride at the L5 and L7 bands |
| 16 | melody with chords | `· · 3 3 2 2 0 0 0` = **10** | 10 | 10 | 0 | `k-tex`: melody + bass note, + root–5th, + triads on songbook melodies (L2–L5) |
| 17 | vocabulary | `· · 3 3 1 0 0 1 0` = **8** | 8 | 8 | 0 | `jazz` digital patterns and blues-lick kinds; `k-keylick` lick 1 at L2 |
| 18 | lines | `7 7 0 0 1 0 0 0 0` = **15** | 15 | 15 | 0 | `k-impro`: drone, pentatonic, call and answer (L0–L1); guide-tone lines at L4 |
| 19 | play back | `1 2 0 2 0 0 0 1 0` = **6** | 6 | 6 | — | `k-ear` / `k-phrase` rows (CG A4). Re-measure L4 without `k-ear-8` |
| 20 | transposition | `· · 1 1 0 1 1 1 1` = **6** | 6 | 6 | — | "play it in key X" on each level's by-ear kind. Each step ≥ 50 distinct with salting |
| 21 | sight-reading | **0** | 0 | 0 | — | met |
| 22 | pieces | **0** | 0 | 0 | — | met |
| 23 | memory | **0** | 0 | 0 | — | met by the pieces. Build: a score-hidden run as a round item |
|  | **Total** | **127** | **116** | **103** | **≈ 178 step-eq.** (B ≈ 152, C ≈ 120) | |

**Extraction, step-equivalents.** Key-based items ÷ 12, plus no-key items:
- Technique: 418 items ≈ 35;
- Comping: 16 chart levels;
- Solo: 9 items ≈ 1;
- Touch + Time no-key items: 126 (A), 100 (B), 68 (C).

**Risk: if detector precision fails (CG P0 < 0.9).** Technique figure passages, the balance detector and Alberti stop counting. New steps rise to **181 (A) · 166 (B) · 145 (C)**:
- Technique: 17 → 47;
- balance: 0 → 23 / 19 / 11, because variants absorb part of it under B and C;
- left hand: + 0.

Score marks (dynamics, articulation, pedal), strict-timing metadata (pulse L0–L2) and charts do not depend on a detector.

**What scenario C also needs.** VAR §4 allows at most one variant item per round. A sub-area of 4 items that are all variants cannot compose a 3-item round under that rule. So C (and B at a 6-item minimum) also needs one of two changes:
- allow up to 2 variant items per round, or
- keep ≥ 2 non-variant items per sub-area per level.

The numbers above assume the first.

## 6. areaMap / axes changes to build (not built)

**Data change: steps, not families.**
- Today `FAMILIES[course][family].area` (areaMap.ts) and `AXES[].families` (axes.ts) send a whole family to one area. `techSubOf` adds Technique sub-areas by family, with a fallback.
- **New:** one table `STEP_SUB: Record<levelId, SubAreaId>` per course. It is generated, like the 3rds block, from rules: level override → spec kind → family default. The rules are the ones in the appendix.
- The area of a step is derived from its sub-area (`SUB_AREA[sub].area`).
- `FAMILIES` keeps only the Drills-menu fields (glyph, name, order). Its `area` becomes a *default* used by the generator, never read at rank time.
- `LEVEL_HOME` and the generated 3rds rows fold into `STEP_SUB` and are deleted. That leaves one table, per `no-two-layers`.

**New ids** (`SUB_AREAS.keys`; area → sub-areas, with first level):

```ts
technique: ['scales', 'arpeggios', 'fingers', 'hands@1']
touch:     ['dynamics', 'balance@1', 'articulation', 'pedal@4']
time:      ['pulse', 'subdivision@2', 'oddmeter@6']
harmony:   ['build', 'connect']
comping:   ['comping@2']          // classical focus: @5 (CALIBRATION §8.5)
solo:      ['lh', 'melchords@2']
improv:    ['vocab@2', 'lines']
byear:     ['playback', 'transpose@5']
reading:   ['reading']
repertoire:['pieces', 'memory@8']   // optional credit from L1
```

**What changes in the code** (names only):
- `techniqueAreas.ts` `TECH_SUBS` / `FAM_SUB` / `techSubOf` → a general `subOf(course, exerciseId)` over `STEP_SUB`. Transfer records `xfer:<family>:<tier>` need a figure-tag → sub-area map instead of the family.
- `progressView.ts` (the skill map rows that showed families) → rows per sub-area.
- `promotion` / `needSubs` → every sub-area present at the level, not only Technique.
- `primaryArea`, `storedPassArea`, `keepStoredPass` → read the step's area from `STEP_SUB`. Stored passes of the 86 moved steps re-file by the same rule 11 filter.
- `LEVEL_TWINS` stays: twins already land in one sub-area each.
- `tests/areaMap.test.ts` family-registry check → a step-registry check: every generated level has a `STEP_SUB` row. `SKILLS-REFERENCE` counts per sub-area.
- VAR's cap is a parameter; this doc's scenarios are its values. VAR's tier formula needs the fix in §4 before variants can supply anything at L6–L8.

### 6.1 Built: chunk B0 (2026-12-12, SPEC-PRACTICE-BY-SUBAREA v2 §10)

- **Ids** (`src/engine/subAreas.ts`, `SUB_AREAS`): the list above with three changes from the owner's 2026-12-12 decisions. By ear is `melodic` (L0), `harmonic` (L3, credit only below) and `transpose` (**L1**, AUDIT-BY-EAR §6.1; supersedes `playback` / `transpose@5`), plus `sing` (credit only, never gates, AUDIT-BY-EAR §7.3). Solo and Improvisation use `lefthand`, `melodychords` and `vocabulary`. Harmony uses `build` and `connect`. Each sub-area records its area, first required level (comping 2, classical focus 5), key kind (SPEC §3.1) and en / he name.
- **`STEP_SUB`**: one explicit row for each of the 807 shown steps. It follows this doc's appendix, and By ear is split by content (AUDIT-BY-EAR §5): `k-ear-1…4`, `-9` and all `k-phrase` are melodic; `k-ear-5/6/7`, `-10…16` are harmonic; `k-ear-8` is transpose. A step without a row has no sub-area, and the family default is not applied at run time. Guard: `tests/subAreas.test.ts`.
- **Levels** are the content tiers as built (`contentTier`). CALIBRATION §8.1 kept them, so SPEC Appendix B's remapped levels are not used.
- **Empty gating cells**: 45, listed with reasons in `subAreaLevels.ts KNOWN_EMPTY`. `tests/calibCells.test.ts` keeps the list exact both ways (SPEC Q15).
- **No two layers, the choice.** `STEP_SUB` is the only step → sub-area table, and the area of a step is `SUB_AREA[sub].area`. The live area rank still reads `axes.ts` (`AXES` families + `LEVEL_HOME`) and `techSubOf` until the promotion chunk switches it. Switching in B0 would move 125 steps between areas and change every golden. The 125 steps (this doc's moves, plus `k-switch`, which has no area today) are pinned one by one in `tests/subAreas.test.ts`, so the two maps cannot drift apart. The promotion chunk deletes that list, `LEVEL_HOME` for keys, and the piano rows of `FAM_SUB`.
- **Helpers**: `subOf`, `gatingSubs(level, focus)`, `firstLevelOf` (`subAreas.ts`); `stepsOfSub(sub, level?)` (`subAreaLevels.ts`); `subCore` / `subLevel` (`progressView.ts`, the one caller of the rank engine). `subLevel` is `axisRankStageA` run on the sub-area's own exercises and passes through `subAreaCore`, the same function that ranks the Technique sub-areas.

## 7. Owner questions (each with my default)

1. **Variant cap: A, B or C?**
   - Default: **B**. It honours the owner's view that variants carry most of Touch and Time, and keeps ≥ 2 items of each sub-area's own material.
   - C leaves rounds made only of variants, which then need the one-per-round rule changed.
2. **The VAR tier formula caps variants at L5 (dynamics) and L4 (articulation).** Add harder axis values, or let the bonus follow the base level?
   - Default: **add axis values** (pp at the base's tempo band, subito at tempo, voicing inside one hand). This keeps "trivial demand on fast material" from inflating levels.
3. **Thinned-click variants on strict piece passages above L2:** count them for pulse?
   - Default: **yes, at the click step's level only.** That removes 18 of A's 21 pulse steps.
4. **The 14 poor-fit steps** (§2): accept the homes given?
   - Default: **yes.** The `k-impro` habits stay in lines until an "improvisation basics" step exists.

## 8. The single total

**Under scenario A (today's cap): 127 new drill steps and ≈ 178 step-equivalents of extraction work.**

**Under B: 116 and ≈ 152. Under C: 103 and ≈ 120.**

Every new step is a parametric extension of an existing kind.

**96 of them do not depend on the scenario at all.** These are the sub-areas variants cannot reach:

| Sub-area | New steps |
|---|---:|
| Technique | 17 |
| Odd meters | 9 |
| Harmony | 9 |
| Solo piano | 26 |
| Improvisation | 23 |
| By ear | 12 |

**The scenarios differ in Touch and Time only:**

| Scenario | New steps in Touch and Time |
|---|---:|
| A | 31 |
| B | 20 |
| C | 7 |

Scenario C needs the one-variant-per-round change (§5).

## Appendix: every piano drill step → its sub-area (generated, 807 steps)

**How the table was made.** It was generated by a throwaway probe over the piano families and mapped by the rules in §2. Levels are content tiers from `contentTier` on this branch.

**Columns:**
- "Area change" names the step's area today. The owner's own moves are marked "(owner)"; **bold** = a new move proposed here.
- "Note" flags poor fits and steps below their sub-area's first level.

| Step | Level | Keys | Title | Sub-area | Area change | Note |
|---|---:|---:|---|---|---|---|
| `k-first-1` | 0 | 1 | Posture and finger numbers: five fingers in C | technique · fingers |  |  |
| `k-first-2` | 0 | 1 | C position, hands together | technique · fingers |  |  |
| `k-first-3` | 0 | 1 | The thumb passes under | technique · scales |  |  |
| `k-first-4` | 0 | 1 | The black keys: groups of two and three | technique · scales |  | black-key geography: orientation, not a scale |
| `k-first-5` | 0 | 12 | Five-finger positions: C, G and F | technique · fingers |  |  |
| `k-first-6` | 0 | 12 | Hands separately, then together | technique · fingers |  | hands separately then together: coordination at L0, put in fingers because hands starts at L1 |
| `k-first-7` | 0 | 12 | Reading the treble clef | reading · reading | **from technique** |  |
| `k-first-8` | 1 | 12 | Reading the bass clef | reading · reading | **from technique** |  |
| `k-first-9` | 1 | 12 | A first piece, both hands | repertoire · pieces | **from technique** |  |
| `k-first-10` | 1 | 12 | Chord symbols: block chords | harmony · building | **from technique** |  |
| `k-first-11` | 2 | 12 | Pop accompaniment: LH root, RH triad | comping · comping | **from technique** |  |
| `scales-1` | 0 | 12 | Major, each hand, 1 octave | technique · scales |  |  |
| `scales-2` | 0 | 12 | Major, each hand, 2 octaves | technique · scales |  |  |
| `scales-3` | 1 | 12 | Hands together, 2 octaves | technique · scales |  |  |
| `scales-4` | 2 | 12 | Contrary motion | technique · scales |  |  |
| `scales-5` | 2 | 12 | Harmonic minor | technique · scales |  |  |
| `scales-6` | 2 | 12 | Melodic and natural minor | technique · scales |  |  |
| `scales-7` | 2 | 12 | Chromatic | technique · scales |  |  |
| `scales-8` | 4 | 12 | A 3rd, 6th and 10th apart | technique · scales |  |  |
| `scales-9` | 5 | 12 | Formula pattern | technique · scales |  |  |
| `scales-10` | 6 | 12 | 4 octaves in 16ths | technique · scales |  |  |
| `scales-11` | 3 | 12 | Rhythm variants | technique · scales |  |  |
| `scales-12` | 7 | 12 | Jazz scales | technique · scales |  |  |
| `scales-13` | 4 | 12 | Minor scales: contrary motion, a 3rd / 6th / 10th apart | technique · scales |  |  |
| `scales-14` | 6 | 12 | Chromatic a minor 3rd and a major 6th apart; 3 octaves | technique · scales |  |  |
| `scales-15` | 2 | 12 | Melodic and natural minor, each hand | technique · scales |  |  |
| `scales-16` | 2 | 12 | Major and harmonic minor, one octave hands together: para… | technique · scales |  |  |
| `scales-17` | 1 | 12 | Minor scales, one octave, each hand | technique · scales |  |  |
| `scales-18` | 2 | 12 | Natural and melodic minor hands together, parallel and co… | technique · scales |  |  |
| `scales-19` | 4 | 12 | Dorian: each hand, one and two octaves | technique · scales |  |  |
| `scales-20` | 3 | 12 | Dorian: hands together, parallel and contrary | technique · scales |  |  |
| `scales-21` | 4 | 12 | Mixolydian: each hand, then hands together, parallel and … | technique · scales |  |  |
| `scales-22` | 4 | 12 | Lydian: each hand, one and two octaves | technique · scales |  |  |
| `scales-23` | 8 | 12 | Lydian: hands together, parallel and contrary | technique · scales |  |  |
| `scales-24` | 5 | 12 | Phrygian: each hand, one and two octaves | technique · scales |  |  |
| `scales-25` | 8 | 12 | Phrygian: hands together, parallel and contrary | technique · scales |  |  |
| `scales-26` | 5 | 12 | Locrian: each hand, one and two octaves | technique · scales |  |  |
| `scales-27` | 8 | 12 | Locrian: hands together, parallel and contrary | technique · scales |  |  |
| `scales-28` | 2 | 12 | Major pentatonic: each hand, then hands together, paralle… | technique · scales |  |  |
| `scales-29` | 3 | 12 | Blues scale: each hand, then hands together, parallel and… | technique · scales |  |  |
| `scales-30` | 8 | 12 | 6th-diminished: one octave each hand, hands together, con… | technique · scales |  |  |
| `scales-31` | 6 | 12 | Minor 6th-diminished: one octave each hand, hands togethe… | technique · scales |  |  |
| `scales-32` | 6 | 12 | The modes, 4 octaves hands together in 16ths | technique · scales |  |  |
| `scales-33` | 6 | 12 | 4 octaves hands together: natural and melodic minor, pent… | technique · scales |  |  |
| `scales-34` | 8 | 12 | Bebop scales: left hand and hands together | technique · scales |  |  |
| `scales-35` | 5 | 12 | Melodic minor a 3rd, 6th and 10th apart | technique · scales |  |  |
| `scales-36` | 6 | 12 | Harmonic minor formula pattern, 4 octaves | technique · scales |  |  |
| `scales-37` | 2 | 12 | Minor pentatonic: each hand, then hands together, paralle… | technique · scales |  |  |
| `scales-38` | 6 | 12 | Dominant 7th- and 7♭5-diminished: one octave each hand, h… | technique · scales |  |  |
| `scales-39` | 7 | 12 | The four Harris scales a 3rd, 6th and 10th apart | technique · scales |  |  |
| `scales-40` | 7 | 12 | The four Harris scales: formula pattern; the dominant two… | technique · scales |  |  |
| `arpeggios-1` | 0 | 12 | Major triads, root position, each hand | technique · arpeggios |  |  |
| `arpeggios-2` | 4 | 12 | Inversions, each hand | technique · arpeggios |  |  |
| `arpeggios-3` | 3 | 12 | Hands together, 2 octaves (major and minor) | technique · arpeggios |  |  |
| `arpeggios-4` | 2 | 12 | Dominant 7th | technique · arpeggios |  |  |
| `arpeggios-5` | 2 | 12 | Diminished 7th | technique · arpeggios |  |  |
| `arpeggios-6` | 4 | 12 | 4 octaves, contrary motion | technique · arpeggios |  |  |
| `arpeggios-7` | 2 | 12 | maj7 / m7 / ø7 (jazz) | technique · arpeggios |  |  |
| `arpeggios-8` | 3 | 12 | Broken chords through the inversions | technique · arpeggios |  |  |
| `arpeggios-9` | 4 | 12 | Minor triads: inversions, each hand | technique · arpeggios |  |  |
| `arpeggios-10` | 3 | 12 | Dominant 7th from every chord tone | technique · arpeggios |  |  |
| `arpeggios-11` | 3 | 12 | Diminished 7th from every note | technique · arpeggios |  |  |
| `arpeggios-12` | 4 | 12 | 3 octaves hands together; jazz 7ths hands together | technique · arpeggios |  |  |
| `arpeggios-13` | 8 | 12 | Blocked chords through the inversions | technique · arpeggios |  |  |
| `arpeggios-14` | 5 | 12 | Minor broken and blocked chords | technique · arpeggios |  |  |
| `arpeggios-15` | 4 | 12 | Contrary motion: minor, dominant 7th and diminished 7th | technique · arpeggios |  |  |
| `arpeggios-16` | 4 | 12 | Dominant 7th and diminished 7th, 4 octaves hands together | technique · arpeggios |  |  |
| `arpeggios-17` | 6 | 12 | Broken four-note chords, alternate notes: I, V7, vii°7 | technique · arpeggios |  |  |
| `arpeggios-18` | 6 | 12 | Inversions hands together, 2 octaves (major and minor) | technique · arpeggios |  |  |
| `arpeggios-19` | 7 | 12 | Inversions hands together, 4 octaves (major and minor) | technique · arpeggios |  |  |
| `arpeggios-20` | 4 | 12 | Hand-over-hand arpeggios, 3 and 4 octaves (major and minor) | technique · arpeggios |  |  |
| `arpeggios-21` | 4 | 12 | Skip arpeggios 1-5-3-8 through the inversions: each hand,… | technique · arpeggios |  |  |
| `fingers-1` | 0 | 12 | Five-finger patterns | technique · fingers |  |  |
| `fingers-2` | 0 | 12 | Hanon No. 1 and Hanon-style patterns | technique · fingers |  |  |
| `fingers-3` | 1 | 12 | Held-note independence | technique · fingers |  |  |
| `fingers-4` | 2 | 12 | Trills on finger pairs | technique · fingers |  |  |
| `fingers-5` | 2 | 12 | Repeated notes 4-3-2-1 | technique · fingers |  |  |
| `fingers-6` | 2 | 12 | Hanon in all keys, 16ths | technique · fingers |  |  |
| `fingers-7` | 3 | 12 | Hanon Part II 39–43 (scales and arpeggios) | technique · scales |  |  |
| `fingers-8` | 4 | 12 | Thumb under: passing after 3 and after 4 | technique · scales |  |  |
| `fingers-9` | 5 | 12 | Ornaments: mordents, turn, grace notes, trill with a turn | technique · fingers |  |  |
| `fingers-10` | 6 | 12 | Held notes: hold 1 + 5, hold the middle finger (Pischna /… | technique · fingers |  |  |
| `fingers-11` | 6 | 12 | Measured trills 6 and 8 per beat | technique · fingers |  |  |
| `fingers-12` | 7 | 12 | Repeated chords and rotation (broken 6ths and octaves) | technique · fingers |  |  |
| `fingers-13` | 7 | 12 | Czerny-style velocity: runs and figuration over the LH | technique · fingers |  |  |
| `fingers-14` | 8 | 12 | Repeated notes and Hanon-style patterns in all keys | technique · fingers |  |  |
| `fingers-15` | 2 | 12 | Hanon Nos. 2–5, hands together | technique · fingers |  |  |
| `fingers-16` | 4 | 12 | Hanon Nos. 6–10, hands together | technique · fingers |  |  |
| `fingers-17` | 5 | 12 | Hanon Nos. 11–15, hands together | technique · fingers |  |  |
| `fingers-18` | 6 | 12 | Hanon Nos. 16–20, hands together | technique · fingers |  |  |
| `advanced-1` | 5 | 12 | Scales in octaves | technique · fingers |  |  |
| `advanced-2` | 4 | 1 | Polyrhythm 3:2 and 4:3 | technique · hands |  |  |
| `advanced-3` | 7 | 12 | Staccato, chromatic and hands-together octaves | technique · fingers |  |  |
| `advanced-4` | 6 | 12 | Double 3rds and 6ths in one hand | technique · fingers |  |  |
| `advanced-5` | 6 | 12 | Leaps: waltz bass, two-octave jumps, outward leaps | technique · fingers |  |  |
| `advanced-6` | 7 | 12 | Polyrhythm with the hands swapped: 2:3 and 3:4 | technique · hands |  |  |
| `advanced-7` | 8 | 11 | Polyrhythm in more keys | technique · hands |  |  |
| `advanced-8` | 7 | 12 | Hand crossing; leaps and double 6ths in more keys | technique · fingers |  |  |
| `advanced-9` | 5 | 12 | Minor: scales in octaves, double 3rds in the left hand | technique · fingers |  |  |
| `advanced-10` | 7 | 12 | The chromatic scale in octaves, hands together | technique · fingers |  |  |
| `advanced-11` | 8 | 12 | Polyrhythm with moving figures: a scale in 3 against brok… | technique · hands |  |  |
| `k-indep-1` | 1 | 12 | Held notes: hold two fingers, the others move | technique · fingers |  |  |
| `k-indep-2` | 3 | 12 | Held notes: hold a chord while the weak fingers move | technique · fingers |  |  |
| `k-indep-3` | 2 | 12 | Two voices in one hand | technique · fingers |  |  |
| `k-indep-4` | 4 | 12 | Left-hand ostinato under a right-hand melody | technique · hands |  |  |
| `k-indep-5` | 5 | 12 | Different rhythms per hand: 3 against 2, 4 against 3 | technique · hands |  |  |
| `k-indep-6` | 3 | 12 | Legato in one hand, staccato in the other | technique · hands |  |  |
| `k-indep-7` | 3 | 12 | One hand loud, the other soft | touch · balance | **from technique** |  |
| `k-indep-8` | 6 | 12 | All at once: a touch per hand, a held note over triplets | technique · hands |  |  |
| `k-indep-9` | 1 | 12 | Harmonic minor: held notes, two fingers held | technique · fingers |  |  |
| `k-indep-10` | 2 | 12 | Harmonic minor: two voices in one hand | technique · fingers |  |  |
| `k-indep-11` | 3 | 12 | Harmonic minor: legato in one hand, staccato in the other | technique · hands |  |  |
| `k-indep-12` | 3 | 12 | Harmonic minor: one hand loud, the other soft | touch · balance | **from technique** |  |
| `k-indep-13` | 8 | 12 | A right-hand line over a left-hand walking bass | technique · hands |  |  |
| `k-modes-1` | 8 | 12 | Aeolian: each hand, one and two octaves | technique · scales |  |  |
| `k-modes-2` | 8 | 12 | Aeolian: hands together, parallel and contrary | technique · scales |  |  |
| `k-modes-3` | 5 | 12 | Bebop dominant: each hand, one and two octaves | technique · scales |  |  |
| `k-modes-4` | 8 | 12 | Bebop dominant: hands together, parallel and contrary | technique · scales |  |  |
| `k-modes-5` | 8 | 12 | Dorian and mixolydian a 3rd, 6th and 10th apart | technique · scales |  |  |
| `k-modes-6` | 8 | 12 | Lydian and phrygian a 3rd, 6th and 10th apart | technique · scales |  |  |
| `k-modes-7` | 8 | 12 | Aeolian and locrian a 3rd, 6th and 10th apart | technique · scales |  |  |
| `k-modes-8` | 8 | 12 | The modes over three octaves, hands together | technique · scales |  |  |
| `k-modes-9` | 8 | 12 | All the modes on one root (parallel) | technique · scales |  |  |
| `k-modes-10` | 8 | 12 | The modes through the parent scale (derived) | technique · scales |  |  |
| `k-modes-11` | 8 | 12 | Aeolian and bebop dominant, 4 octaves hands together in 1… | technique · scales |  |  |
| `k-mmhm-1` | 8 | 12 | Dorian ♭2: each hand and hands together, parallel and con… | technique · scales |  |  |
| `k-mmhm-2` | 8 | 12 | Lydian augmented: each hand and hands together, parallel … | technique · scales |  |  |
| `k-mmhm-3` | 8 | 12 | Lydian dominant: each hand and hands together, parallel a… | technique · scales |  |  |
| `k-mmhm-4` | 8 | 12 | Mixolydian ♭6: each hand and hands together, parallel and… | technique · scales |  |  |
| `k-mmhm-5` | 8 | 12 | Locrian ♮2: each hand and hands together, parallel and co… | technique · scales |  |  |
| `k-mmhm-6` | 8 | 12 | Altered: each hand and hands together, parallel and contrary | technique · scales |  |  |
| `k-mmhm-7` | 8 | 12 | Locrian ♮6: each hand and hands together, parallel and co… | technique · scales |  |  |
| `k-mmhm-8` | 8 | 12 | Ionian ♯5: each hand and hands together, parallel and con… | technique · scales |  |  |
| `k-mmhm-9` | 8 | 12 | Dorian ♯4: each hand and hands together, parallel and con… | technique · scales |  |  |
| `k-mmhm-10` | 8 | 12 | Phrygian dominant: each hand and hands together, parallel… | technique · scales |  |  |
| `k-mmhm-11` | 8 | 12 | Lydian ♯2: each hand and hands together, parallel and con… | technique · scales |  |  |
| `k-mmhm-12` | 8 | 12 | Altered ♭♭7: each hand and hands together, parallel and c… | technique · scales |  |  |
| `k-mmhm-13` | 8 | 12 | Melodic-minor modes a 3rd, 6th and 10th apart: dorian ♭2,… | technique · scales |  |  |
| `k-mmhm-14` | 8 | 12 | Melodic-minor modes a 3rd, 6th and 10th apart: mixolydian… | technique · scales |  |  |
| `k-mmhm-15` | 8 | 12 | Harmonic-minor modes a 3rd, 6th and 10th apart: locrian ♮… | technique · scales |  |  |
| `k-mmhm-16` | 8 | 12 | Harmonic-minor modes a 3rd, 6th and 10th apart: phrygian … | technique · scales |  |  |
| `k-mmhm-17` | 8 | 12 | Melodic-minor modes over three octaves, hands together | technique · scales |  |  |
| `k-mmhm-18` | 8 | 12 | Harmonic-minor modes over three octaves, hands together | technique · scales |  |  |
| `k-mmhm-19` | 8 | 12 | Melodic-minor modes, 4 octaves hands together in 16ths | technique · scales |  |  |
| `k-mmhm-20` | 8 | 12 | Harmonic-minor modes, 4 octaves hands together in 16ths | technique · scales |  |  |
| `k-mmhm-21` | 8 | 12 | Whole-tone: each hand and hands together, parallel and co… | technique · scales |  |  |
| `k-mmhm-22` | 8 | 12 | Diminished half-whole: each hand and hands together, para… | technique · scales |  |  |
| `k-mmhm-23` | 8 | 12 | Diminished whole-half: each hand and hands together, para… | technique · scales |  |  |
| `k-mmhm-24` | 8 | 12 | Symmetric scales over 3 and 4 octaves, hands together | technique · scales |  |  |
| `k-mmhm-25` | 8 | 12 | Melodic minor: all the modes on one root, and through the… | technique · scales |  |  |
| `k-mmhm-26` | 8 | 12 | Harmonic minor: all the modes on one root, and through th… | technique · scales |  |  |
| `k-keyx-1` | 3 | 12 | Broken octaves through the scale | technique · fingers |  |  |
| `k-keyx-2` | 4 | 12 | The scale in octave leaps | technique · fingers |  |  |
| `k-keyx-3` | 3 | 12 | A canon: the second hand enters a beat later | technique · hands |  |  |
| `k-keyx-4` | 3 | 12 | Bass leaps in the key: waltz and stride I–IV–V7–I | technique · fingers |  |  |
| `k-keyx-5` | 2 | 12 | The scale over a left-hand ostinato | technique · hands |  |  |
| `k-keyx-6` | 3 | 12 | Harmonic minor: broken octaves and octave leaps | technique · fingers |  |  |
| `k-keyx-7` | 3 | 12 | Harmonic minor: the canon, and the scale over an ostinato | technique · hands |  |  |
| `k-keyx-8` | 7 | 12 | Register jumps: one hand leaps two octaves, the other hol… | technique · hands |  |  |
| `k-switch-1` | 2 | 12 | The scale from any degree: each hand | technique · scales |  |  |
| `k-switch-2` | 3 | 12 | Two keys a 5th apart, switching every 2 bars: each hand | technique · scales |  |  |
| `k-switch-3` | 3 | 12 | Up in one key, down in the next: each hand | technique · scales |  |  |
| `k-switch-4` | 4 | 12 | All 12 keys round the cycle, 2 bars each: each hand | technique · scales |  |  |
| `k-switch-5` | 4 | 12 | A new key every bar; distant pairs: hands together | technique · scales |  |  |
| `k-switch-6` | 5 | 12 | One root, the scale changes every 2 bars: hands together | technique · scales |  |  |
| `k-switch-7` | 6 | 12 | The cycle and the pairs at speed: 4 octaves in 16ths | technique · scales |  |  |
| `control-1` | 0 | 12 | Legato vs staccato | touch · articulation |  |  |
| `control-2` | 1 | 12 | Portato | touch · articulation |  |  |
| `control-3` | 2 | 12 | One dynamic level | touch · dynamics |  |  |
| `control-4` | 2 | 12 | Crescendo up, diminuendo down | touch · dynamics |  |  |
| `control-5` | 2 | 12 | Accents every 3rd / 4th note | touch · dynamics |  |  |
| `control-6` | 3 | 12 | Voicing: top note louder | touch · balance |  |  |
| `control-7` | 4 | 12 | Melody over Alberti bass | touch · balance |  |  |
| `control-8` | 3 | 12 | Balance: one hand louder than the other | touch · balance |  |  |
| `control-9` | 6 | 12 | Legato, staccato and portato hands together | touch · articulation |  |  |
| `control-10` | 2 | 12 | Pedaling: direct and legato pedal | touch · pedal |  | below the sub-area's first level: practice only |
| `control-11` | 0 | 12 | Sight-reading: five-finger melodies | reading · reading |  |  |
| `control-12` | 2 | 12 | Sight-reading: wider range, mixed rhythms, hands together | reading · reading |  |  |
| `control-13` | 3 | 12 | Diminuendo up, crescendo down | touch · dynamics |  |  |
| `control-14` | 3 | 12 | Contrary motion: louder out, softer in | touch · dynamics |  |  |
| `control-15` | 4 | 12 | Chromatic scale with dynamics | touch · dynamics |  |  |
| `control-16` | 5 | 12 | Soft at speed: p and pp in 16ths | touch · dynamics |  |  |
| `k-pedal-1` | 2 | 12 | Legato pedal through broken chords | touch · pedal |  | below the sub-area's first level: practice only |
| `k-pedal-2` | 4 | 12 | Syncopated pedal: change with the harmony | touch · pedal |  |  |
| `k-pedal-3` | 5 | 12 | Half-pedal over a held bass | touch · pedal |  |  |
| `k-rhythm-1` | 2 | 12 | Hands in time: 8ths, triplets, 16ths over the beat | time · subdivision |  |  |
| `k-rhythm-2` | 4 | 12 | 3 against 2 and 4 against 3 | time · subdivision |  | 3:2 and 4:3 between the hands: Time or Technique hands (advanced-2 trains the same) |
| `k-rhythm-3` | 2 | 12 | Hemiola: the waltz in twos, 3+3+2 over 4/4 | time · subdivision |  |  |
| `k-rhythm-4` | 3 | 12 | Odd meters: 5/4 (3+2) and 7/8 | time · oddmeter |  | below the sub-area's first level: practice only |
| `k-rhythm-5` | 4 | 12 | Displacement: the figure moves by an 8th, by a quarter | time · subdivision |  |  |
| `k-rhythm-6` | 5 | 12 | 5:4, 5:3 and 7:4 between the hands | time · subdivision |  |  |
| `k-rhythm-7` | 6 | 12 | Metric modulation | time · subdivision |  |  |
| `k-odd-1` | 4 | 12 | 7/8 (2+2+3): shells on every group | time · oddmeter |  |  |
| `k-odd-2` | 4 | 12 | 7/8: the first and the last group | time · oddmeter |  |  |
| `k-odd-3` | 5 | 12 | 9/8 (2+2+2+3): shells on every group | time · oddmeter |  |  |
| `k-odd-4` | 6 | 12 | 9/8: the first and the last group | time · oddmeter |  |  |
| `k-odd-5` | 6 | 12 | The change on a group boundary, 7/8 and 9/8 | time · oddmeter |  |  |
| `k-odd-6` | 7 | 12 | The next chord an 8th early, 7/8 and 9/8 | time · oddmeter |  |  |
| `k-odd-7` | 8 | 12 | The 9/8 cycle: 2+2+2+3 three times, then 3+3+3 | time · oddmeter |  |  |
| `cadences-1` | 0 | 12 | I–IV–V–I in C, G, F | harmony · connecting |  |  |
| `cadences-2` | 2 | 12 | I–IV–I6/4–V7–I, three top positions | harmony · connecting |  |  |
| `cadences-3` | 0 | 12 | All keys, major and minor | harmony · connecting |  |  |
| `cadences-4` | 4 | 12 | ii6–V7–I, the circle, V/V | harmony · connecting |  |  |
| `cadences-5` | 6 | 12 | Neapolitan 6th and augmented 6th | harmony · connecting |  |  |
| `cadences-6` | 2 | 12 | Plagal and deceptive cadences | harmony · connecting |  |  |
| `cadences-7` | 2 | 12 | Minor: deceptive, plagal, Picardy 3rd; ii6 and the circle | harmony · connecting |  |  |
| `cadences-8` | 2 | 12 | Half cadences: I–V, I–IV–V, I–ii6–V | harmony · connecting |  |  |
| `cadences-9` | 5 | 12 | Phrygian half cadence: i–iv6–V | harmony · connecting |  |  |
| `cadences-10` | 5 | 12 | Inverted V7 to the tonic: V4/3–I6, V4/2–I6, V6/5–I | harmony · connecting |  |  |
| `cadences-11` | 0 | 12 | The perfect cadence in minor: i–iv–V–i | harmony · connecting |  |  |
| `cadences-12` | 6 | 12 | The Neapolitan 6th in major: I–N6–V7–I | harmony · connecting |  |  |
| `cadences-13` | 7 | 12 | The German augmented 6th in major (♯2): I–Ger+6–I6/4–V7–I | harmony · connecting |  |  |
| `cadences-14` | 4 | 12 | The progression I–IV–V6/4–5/3–I | harmony · connecting |  |  |
| `cadences-15` | 5 | 12 | The progression I–vi–IV–V6/4–V7–I | harmony · connecting |  |  |
| `cadences-16` | 6 | 12 | The rule of the octave (Fenaroli), up and down | harmony · connecting |  |  |
| `voicings-1` | 2 | 12 | Triads I–IV–V, smooth | harmony · connecting |  |  |
| `voicings-2` | 2 | 12 | 7th chords, root position | harmony · building |  |  |
| `voicings-3` | 2 | 12 | Shells ii–V–I | harmony · building |  |  |
| `voicings-4` | 3 | 12 | Rootless A / B ii–V–I, minor ii–V–i | harmony · building |  |  |
| `voicings-5` | 4 | 12 | One-minute changes | harmony · connecting |  |  |
| `voicings-6` | 4 | 12 | Blues with shells | harmony · connecting |  |  |
| `voicings-7` | 5 | 12 | Quartal "So What" | harmony · building |  |  |
| `voicings-8` | 6 | 12 | Quartal voicings through the dorian scale | harmony · building |  |  |
| `voicings-9` | 6 | 12 | Two-handed voicings and drop 2 | harmony · building |  |  |
| `voicings-10` | 7 | 12 | Tritone substitution ii–♭II7–I | harmony · connecting |  |  |
| `voicings-11` | 3 | 12 | Comping rhythms: Charleston, reverse, anticipations, Red … | comping · comping |  |  |
| `voicings-12` | 8 | 12 | Coltrane changes with root and guide tones | harmony · connecting |  |  |
| `voicings-13` | 4 | 12 | Rootless A / B through the progressions | harmony · connecting |  |  |
| `voicings-14` | 4 | 12 | Comping rhythms on standards | comping · comping |  |  |
| `voicings-15` | 8 | 12 | Drop 2, drop 3 and block chords on standards | harmony · connecting |  |  |
| `voicings-16` | 8 | 12 | Open, two-handed, quartal and upper structures | harmony · building |  |  |
| `voicings-17` | 7 | 12 | Left hand comps, right hand improvises | comping · comping |  |  |
| `k-vl-1` | 2 | 12 | Triads to the nearest inversion | harmony · connecting |  |  |
| `k-vl-2` | 2 | 12 | Triads over a bass, every key | harmony · connecting |  |  |
| `k-vl-3` | 2 | 12 | Guide tones: the 7th falls to the 3rd | harmony · connecting |  |  |
| `k-vl-4` | 3 | 12 | Close-position 7th chords | harmony · connecting |  |  |
| `k-vl-5` | 4 | 12 | Around the cycle of 5ths | harmony · connecting |  |  |
| `k-vl-6` | 5 | 12 | Drop 2 through ii–V–I | harmony · connecting |  |  |
| `k-vl-7` | 6 | 12 | Spread voicings in two hands | harmony · connecting |  |  |
| `k-vl-8` | 6 | 12 | Harmonise a melody: it stays on top | harmony · connecting |  | harmonise a melody with voice leading: connecting or melody with chords |
| `k-theory-1` | 6 | 12 | Pentatonic superimposition over a vamp | improv · lines | **from harmony** |  |
| `k-theory-2` | 7 | 12 | Upper structures over maj7, m7 and ii–V–I | harmony · building |  |  |
| `k-theory-3` | 8 | 12 | The V's colour: natural, lydian dominant, altered | harmony · building |  |  |
| `k-theory-4` | 8 | 12 | Triad pairs in inversions | improv · lines | **from harmony** |  |
| `k-theory-5` | 8 | 12 | Line clichés and a melody reharmonised | harmony · connecting |  |  |
| `k-theory-6` | 8 | 12 | Triad-pair lines over a vamp | improv · lines | **from harmony** |  |
| `k-theory-7` | 8 | 12 | Colours through ii–V–I: pentatonics and the altered pair | improv · lines | **from harmony** |  |
| `k-theory-8` | 4 | 12 | Digital patterns: the 24 orders of 1-2-3-5 | improv · vocabulary | **from harmony** |  |
| `k-theory-9` | 5 | 12 | 1-2-3-5 round the cycle of 4ths, two beats a chord | improv · vocabulary | **from harmony** |  |
| `k-theory-10` | 6 | 12 | 1-2-3-5 round the cycle of 4ths, a chord a beat | improv · vocabulary | **from harmony** |  |
| `k-keys-1` | 6 | 12 | Turnarounds: I–VI7–ii–V and the passing diminished | harmony · connecting |  |  |
| `k-keys-2` | 6 | 12 | The tritone turnaround and the Ladybird | harmony · connecting |  |  |
| `k-keys-3` | 6 | 12 | Rhythm-changes bridge: III7–VI7–II7–V7 | harmony · connecting |  |  |
| `k-keys-4` | 6 | 12 | Direct key changes and the pop lift | harmony · connecting |  |  |
| `k-keys-5` | 7 | 12 | A ii–V into the new key | harmony · connecting |  |  |
| `k-keys-6` | 7 | 12 | Pivot chords: a chord both keys share | harmony · connecting |  |  |
| `k-keys-7` | 6 | 12 | One diminished, four keys: I6, °7, V7, I6 | harmony · connecting |  |  |
| `k-keys-8` | 7 | 12 | From a ii–V–I through the common diminished | harmony · connecting |  |  |
| `k-keys-9` | 8 | 12 | The other two diminished chords: every key | harmony · connecting |  |  |
| `k-keys-10` | 8 | 12 | Raise one note a whole step: the 7♭9 | harmony · connecting |  |  |
| `k-keys-11` | 8 | 12 | A tritone sub into the new key | harmony · connecting |  |  |
| `k-keys-12` | 8 | 12 | 6th-diminished lines from key to key | harmony · connecting |  |  |
| `k-sharm-1` | 2 | 12 | Note by note, 2 octaves up and down: major and the modes | technique · scales |  |  |
| `k-sharm-2` | 2 | 12 | Note by note: harmonic and melodic minor, the four Harris… | technique · scales |  |  |
| `k-sharm-3` | 0 | 12 | Diatonic 3rds, broken: major and the modes | technique · scales |  |  |
| `k-sharm-4` | 0 | 12 | Diatonic 3rds, broken: minor and the Harris scales | technique · scales |  |  |
| `k-sharm-5` | 3 | 12 | 3rds together: major and the modes | technique · scales |  |  |
| `k-sharm-6` | 3 | 12 | 3rds together: minor and the Harris scales | technique · scales |  |  |
| `k-sharm-7` | 0 | 12 | Triads on every degree, arpeggiated: major and the modes | harmony · building |  |  |
| `k-sharm-8` | 0 | 12 | Triads arpeggiated: minor and the Harris scales | harmony · building |  |  |
| `k-sharm-9` | 3 | 12 | Block triads, melody on top: major and the modes | harmony · building |  |  |
| `k-sharm-10` | 3 | 12 | Block triads: minor and the Harris scales; LH root under … | harmony · building |  |  |
| `k-sharm-11` | 1 | 12 | 7th chords on every degree, arpeggiated: major and the modes | harmony · building |  |  |
| `k-sharm-12` | 1 | 12 | 7th chords arpeggiated: minor; the Harris scales chord an… | harmony · building |  |  |
| `k-sharm-13` | 4 | 12 | Block 7th chords, LH root: major and the modes | harmony · building |  |  |
| `k-sharm-14` | 4 | 12 | Block 7th chords: minor; the Harris scales in moving inve… | harmony · building |  |  |
| `k-sharm-15` | 5 | 12 | Drop 2 up and down the scale: major and the modes | harmony · building |  |  |
| `k-sharm-16` | 5 | 12 | Drop 2: harmonic and melodic minor, the Harris scales | harmony · building |  |  |
| `k-sharm-17` | 6 | 12 | Drop 3 up and down the scale: major and the modes | harmony · building |  |  |
| `k-sharm-18` | 6 | 12 | Drop 3: harmonic and melodic minor, the Harris scales | harmony · building |  |  |
| `k-sharm-19` | 6 | 12 | Borrowing: one voice steps to the other chord and returns… | harmony · connecting |  |  |
| `k-sharm-20` | 6 | 12 | Borrowing, one voice: minor 6th, dominant 7th and 7♭5 dim… | harmony · connecting |  |  |
| `k-sharm-21` | 7 | 12 | Two voices borrow together and return | harmony · connecting |  |  |
| `k-sharm-22` | 7 | 12 | Borrowing from the chord above, from another diminished, … | harmony · connecting |  |  |
| `k-sharm-23` | 7 | 12 | Borrowing while walking the scale, over ii–V–I and a stan… | harmony · connecting |  |  |
| `k-sharm-24` | 7 | 12 | Borrowing in drop 2 | harmony · connecting |  |  |
| `k-sharm-25` | 7 | 12 | Borrowing in drop 3 | harmony · connecting |  |  |
| `k-sharm-26` | 8 | 12 | Eight expressions of one dominant: the four brothers, the… | harmony · building |  |  |
| `k-sharm-27` | 8 | 12 | Each brother’s 7th-diminished scale over V–I | improv · lines | **from harmony** |  |
| `k-sharm-28` | 6 | 12 | Each minor 6th’s scale over V–I | improv · lines | **from harmony** |  |
| `k-sharm-29` | 8 | 12 | Mixing the expressions per bar; the important minor as on… | improv · lines | **from harmony** |  |
| `k-sharm-30` | 8 | 12 | Comping a turnaround and a jazz blues with the substitutions | comping · comping | **from harmony** |  |
| `k-sharm-31` | 8 | 12 | Borrowing inside the substitutions: the minor 6th and the… | harmony · connecting |  |  |
| `k-sharm-32` | 8 | 12 | Minor ii–V–i: the half-diminished and the V as minor 6ths… | harmony · connecting |  |  |
| `k-sharm-33` | 7 | 12 | The elevator: from a unison on the tonic up the nine floo… | harmony · building |  |  |
| `k-sharm-34` | 7 | 12 | The 7th-dim and 7♭5-dim scales in drop 2 and drop 3 over … | harmony · building |  |  |
| `k-sharm-35` | 6 | 12 | Drop 2&4 on the four key scales | harmony · building |  |  |
| `k-sharm-36` | 7 | 12 | The sixth on the fifth: the major 6 on the 5th over the root | harmony · building |  |  |
| `k-sharm-37` | 7 | 12 | Harris's moves: the first movement, the next move, major … | harmony · connecting |  |  |
| `k-sharm-38` | 7 | 12 | Borrowing with three voices; the dominant root borrowed i… | harmony · connecting |  |  |
| `k-sharm-39` | 8 | 12 | The four related dominants over a shell; the tritone's mi… | harmony · building |  |  |
| `k-sharm-40` | 7 | 12 | The elevator in minor 6th-diminished, from the tonic | harmony · building |  |  |
| `k-sharm-41` | 7 | 12 | The shells on the 6th-diminished scales: upper (drop 3) a… | harmony · building |  |  |
| `k-sharm-42` | 8 | 12 | A substitute on each V of a tune: itself, the family, the… | harmony · connecting |  |  |
| `k-sharm-43` | 4 | 12 | Triads on every degree in root position, 1st and 2nd inve… | harmony · building |  |  |
| `k-sharm-44` | 4 | 12 | Triad inversions on every degree: harmonic and melodic minor | harmony · building |  |  |
| `k-sharm-45` | 3 | 12 | 1-2-3-5 cells from every degree, 2 octaves up and down: m… | technique · scales | **from harmony** | 1-2-3-5 cells from every degree: scale pattern or vocabulary |
| `k-sharm-46` | 3 | 12 | 1-2-3-5 cells from every degree: harmonic and melodic minor | technique · scales | **from harmony** |  |
| `k-sharm-47` | 5 | 12 | 9th chords on every degree, arpeggiated: major and the modes | harmony · building |  |  |
| `k-sharm-48` | 5 | 12 | 9th arpeggios on every degree: harmonic and melodic minor | harmony · building |  |  |
| `k-sharm-49` | 5 | 12 | 7th chords in all four inversions, block: major and the m… | harmony · building |  |  |
| `k-sharm-50` | 5 | 12 | 7th-chord inversions, block: harmonic and melodic minor, … | harmony · building |  |  |
| `k-sharm-51` | 5 | 12 | 7th-chord inversions, broken: major and the modes | harmony · building |  |  |
| `k-sharm-52` | 5 | 12 | 7th-chord inversions, broken: harmonic and melodic minor,… | harmony · building |  |  |
| `k-sharm-53` | 4 | 12 | Open triads in all three inversions: major and the modes | harmony · building |  |  |
| `k-sharm-54` | 4 | 12 | Open triads: harmonic and melodic minor, the Harris scales | harmony · building |  |  |
| `k-sharm-55` | 6 | 12 | Drop 2&4 up and down the scale: major and the modes | harmony · building |  |  |
| `k-sharm-56` | 6 | 12 | Drop 2&4: harmonic and melodic minor | harmony · building |  |  |
| `k-sharm-57` | 3 | 12 | Shells 1-3-7 and 1-7-3 on every degree: major and the modes | harmony · building |  |  |
| `k-sharm-58` | 3 | 12 | Shells on every degree: harmonic and melodic minor | harmony · building |  |  |
| `k-sharm-59` | 5 | 12 | Quartal chords, 3 notes, on every degree: major and the m… | harmony · building |  |  |
| `k-sharm-60` | 6 | 12 | Quartal chords, 4 notes, on every degree: major and the m… | harmony · building |  |  |
| `k-sharm-61` | 6 | 12 | Two-hand voicings A and B on every degree: major and the … | harmony · building |  |  |
| `k-sharm-62` | 5 | 12 | Rootless A and B in the left hand on every degree: major … | harmony · building |  |  |
| `k-sharm-63` | 6 | 12 | Block 9th chords on every degree: major and the modes | harmony · building |  |  |
| `k-sharm-64` | 6 | 12 | Block 9th chords: harmonic and melodic minor | harmony · building |  |  |
| `k-harm-1` | 6 | 12 | The melody alone | solo · melodychords | **from harmony** | the melody alone (first step of harmonising): no chords yet |
| `k-harm-2` | 6 | 12 | Shells under the melody | solo · melodychords | **from harmony** |  |
| `k-harm-3` | 7 | 12 | Four-way close: the melody on top | solo · melodychords | **from harmony** |  |
| `k-harm-4` | 7 | 12 | Drop 2 under the melody | solo · melodychords | **from harmony** |  |
| `k-harm-5` | 8 | 12 | Drop 3 under the melody | solo · melodychords | **from harmony** |  |
| `k-harm-6` | 8 | 12 | The next phrases in drop 2 | solo · melodychords | **from harmony** |  |
| `k-harm-7` | 8 | 12 | The rest of the head in drop 3 | solo · melodychords | **from harmony** |  |
| `k-harm-8` | 8 | 12 | Shared hands under the melody | solo · melodychords | **from harmony** |  |
| `k-harm-9` | 7 | 12 | 6-dim blocks under the melody | solo · melodychords | **from harmony** |  |
| `k-harm-10` | 8 | 12 | 6-dim blocks in drop 2 | solo · melodychords | **from harmony** |  |
| `k-harm-11` | 8 | 12 | Borrowing on long melody notes | solo · melodychords | **from harmony** |  |
| `k-harm-12` | 8 | 12 | A line that breaks into blocks at its peaks | solo · melodychords | **from harmony** |  |
| `k-harm-13` | 5 | 12 | Triads under the melody | solo · melodychords | **from harmony** |  |
| `k-sixdim-1` | 6 | 12 | The scale of chords from every chord tone | harmony · building |  |  |
| `k-sixdim-2` | 6 | 12 | Borrowing: one voice moves to the diminished | harmony · connecting |  |  |
| `k-sixdim-3` | 6 | 12 | Oblique motion over a held bass | harmony · connecting |  |  |
| `k-sixdim-4` | 7 | 12 | Spreads in two hands | harmony · building |  |  |
| `k-sixdim-5` | 8 | 12 | Diminished passing chords | harmony · connecting |  |  |
| `k-sixdim-6` | 8 | 12 | Minor 6th-diminished: inversions and borrowing | harmony · building |  |  |
| `k-sixdim-7` | 8 | 12 | The dominant ♭9 from the diminished | harmony · building |  |  |
| `k-sixdim-8` | 8 | 12 | ii–V–I the 6th-diminished way, major and minor | harmony · connecting |  |  |
| `k-sixdim-9` | 8 | 12 | A standard's form in 6th chords and diminished | harmony · connecting |  |  |
| `k-sixdim-10` | 8 | 12 | More forms: the minor blues, the bridge of rhythm changes… | harmony · connecting |  |  |
| `k-sixdim-11` | 8 | 12 | The auxiliary diminished: common tones held | harmony · connecting |  |  |
| `k-sixdim-12` | 8 | 12 | Chords move to chords: to the diminished and back, the ba… | harmony · connecting |  |  |
| `k-sixdim-13` | 8 | 12 | One minor 6th, three basses: m6 = m7♭5 = 9, in all twelve… | harmony · building |  |  |
| `k-sixdim-14` | 8 | 12 | The minor 6th from the fifth: the four dominants and thei… | harmony · building |  |  |
| `k-reharm-1` | 3 | 12 | Altered dominants in ii–V–I | harmony · building |  |  |
| `k-reharm-2` | 4 | 12 | Minor ii–V–i in two hands | harmony · connecting |  |  |
| `k-reharm-3` | 5 | 12 | Ballad voicings | harmony · building |  |  |
| `k-reharm-4` | 8 | 12 | Reharmonising: tritone subs, backdoor, passing diminished… | harmony · connecting |  |  |
| `k-reharm-5` | 6 | 12 | Modal comping over a pedal | comping · comping |  |  |
| `k-reharm-6` | 7 | 12 | Chains: ii–Vs by whole steps, dominants by half steps | harmony · connecting |  |  |
| `k-reharm-7` | 8 | 12 | Solo piano: walking bass, 10ths, two-feel | solo · lefthand |  |  |
| `k-reharm-8` | 8 | 12 | Upper structures over a pedal: lydian and sus | harmony · building |  |  |
| `k-reharm-9` | 8 | 12 | Borrowed colours: ♭VImaj7–♭VII7, the backdoor, Tadd Damer… | harmony · connecting |  |  |
| `k-reharm-10` | 8 | 12 | Planing: the So What voicing and constant structure | harmony · building |  |  |
| `k-reharm-11` | 3 | 12 | Borrowed from minor: iv under the held tonic, ♭VI – ♭VII – I | harmony · connecting |  |  |
| `k-reharm-12` | 6 | 12 | Pedal point: the dominant pedal, the tonic pedal | harmony · connecting |  |  |
| `k-reharm-13` | 7 | 12 | Minor plagal: ivm6, ♭VI, ♭VII7, ♭IImaj7 → I | harmony · connecting |  |  |
| `k-reharm-14` | 7 | 12 | Half-step approach chords | harmony · connecting |  |  |
| `k-reharm-15` | 8 | 12 | iiø7 – V7♭9 – Imaj7 in major | harmony · connecting |  |  |
| `k-reharm-16` | 8 | 12 | The sus reharm of ii–V | harmony · connecting |  |  |
| `k-reharm-17` | 8 | 12 | Tadd Dameron's chords and the borrowed v m7 | harmony · connecting |  |  |
| `k-reharm-18` | 8 | 12 | Planing under a given melody | solo · melodychords | **from harmony** |  |
| `k-reharm-19` | 8 | 12 | Non-functional sus and maj7 sequences | harmony · connecting |  |  |
| `k-reharm-20` | 8 | 12 | Borrowing in minor: Dorian IV7, the Picardy third | harmony · connecting |  |  |
| `k-reharm-21` | 8 | 12 | Side-slip comping on a dorian vamp | comping · comping | **from harmony** |  |
| `k-reharm-22` | 8 | 12 | maj7♯5: the lydian-augmented tonic colour | harmony · building |  |  |
| `k-reharm-23` | 6 | 12 | Each reharm device under one held melody note | harmony · connecting |  |  |
| `k-reharm-24` | 7 | 12 | Each device in a ii–V–I, the melody on top | harmony · connecting |  |  |
| `k-ctone-1` | 2 | 12 | One note, six triads: root, 3rd, 5th | harmony · building |  |  |
| `k-ctone-2` | 4 | 12 | One note, seven 7th chords | harmony · building |  |  |
| `k-ctone-3` | 6 | 12 | Drop 2 with the note on top, voice-led | harmony · building |  |  |
| `k-ctone-4` | 7 | 12 | The note as a tension: 9, 11, 13, ♭9, ♯11, ♭13, ♯9 | harmony · building |  |  |
| `k-ctone-5` | 8 | 12 | A common-tone phrase in tempo | harmony · connecting |  |  |
| `k-ctone-6` | 8 | 12 | The counter-line: the bass walks, the note stays | harmony · connecting |  |  |
| `k-ctone-7` | 8 | 12 | Your choice: harmonize the note eight ways | harmony · building |  |  |
| `k-mediant-1` | 5 | 12 | Major-3rd mediants: the common tone held | harmony · connecting |  |  |
| `k-mediant-2` | 5 | 12 | Minor-3rd mediants: the common tone held | harmony · connecting |  |  |
| `k-mediant-3` | 6 | 12 | The augmented and minor-3rd cycles | harmony · connecting |  |  |
| `k-mediant-4` | 7 | 12 | Doubly chromatic: no common tone | harmony · connecting |  |  |
| `k-mediant-5` | 8 | 12 | Mediant 7ths in drop 2 | harmony · connecting |  |  |
| `k-mediant-6` | 8 | 12 | The Coltrane link: one note held through the cycle | harmony · connecting |  |  |
| `k-mediant-7` | 8 | 12 | The octatonic cycle (P, R) | harmony · connecting |  |  |
| `k-mediant-8` | 8 | 12 | The hexatonic cycle, voice-led | harmony · connecting |  |  |
| `k-cadlib-1` | 3 | 12 | Shells · the ii–V family | harmony · connecting |  |  |
| `k-cadlib-2` | 3 | 12 | Guide tones · the ii–V family | harmony · connecting |  |  |
| `k-cadlib-3` | 3 | 12 | Shells · substitutes and borrowed approaches | harmony · connecting |  |  |
| `k-cadlib-4` | 6 | 12 | Guide tones · substitutes and borrowed approaches | harmony · connecting |  |  |
| `k-cadlib-5` | 6 | 12 | Shells and Guide tones · longer progressions | harmony · connecting |  |  |
| `k-cadlib-6` | 4 | 12 | Rootless A / B · the ii–V family | harmony · connecting |  |  |
| `k-cadlib-7` | 5 | 12 | Walking bass in the left hand · the ii–V family | solo · lefthand | **from harmony** |  |
| `k-cadlib-8` | 7 | 12 | Rootless A / B · substitutes and borrowed approaches | harmony · connecting |  |  |
| `k-cadlib-9` | 8 | 12 | Rootless A / B · longer progressions | harmony · connecting |  |  |
| `k-cadlib-10` | 5 | 12 | Drop 2 · the ii–V family | harmony · connecting |  |  |
| `k-cadlib-11` | 8 | 12 | Stride with tenths · the ii–V family | solo · lefthand | **from harmony** |  |
| `k-cadlib-12` | 8 | 12 | Drop 2 · substitutes and borrowed approaches | harmony · connecting |  |  |
| `k-cadlib-13` | 8 | 12 | Walking bass in the left hand · substitutes and borrowed … | solo · lefthand | **from harmony** |  |
| `k-cadlib-14` | 6 | 12 | Drop 3 · the ii–V family | harmony · connecting |  |  |
| `k-cadlib-15` | 8 | 12 | Drop 3 · substitutes and borrowed approaches | harmony · connecting |  |  |
| `k-cadlib-16` | 8 | 12 | Drop 2 and Drop 3 · longer progressions | harmony · connecting |  |  |
| `k-cadlib-17` | 7 | 12 | Four-way close · the ii–V family | harmony · connecting |  |  |
| `k-cadlib-18` | 7 | 12 | Four-way close · substitutes and borrowed approaches | harmony · connecting |  |  |
| `k-cadlib-19` | 8 | 12 | Walking bass in the left hand and Stride with tenths · lo… | solo · lefthand | **from harmony** |  |
| `k-cadlib-20` | 7 | 12 | Two hands A / B · the ii–V family | harmony · connecting |  |  |
| `k-cadlib-21` | 7 | 12 | Two hands A / B · substitutes and borrowed approaches | harmony · connecting |  |  |
| `k-cadlib-22` | 8 | 12 | Four-way close and Two hands A / B · longer progressions | harmony · connecting |  |  |
| `k-cadlib-23` | 6 | 12 | Quartal (So What) ii–V–I · variation 1: V9sus, the I up a… | harmony · connecting |  |  |
| `k-cadlib-24` | 6 | 12 | Quartal (So What) ii–V–I · variation 2: open V9, the I as… | harmony · connecting |  |  |
| `k-cadlib-25` | 8 | 12 | Kenny Barron voicing on every minor 7th | harmony · connecting |  |  |
| `k-cadlib-26` | 6 | 12 | Kenny Barron voicing · ii–V–I with the Barron on the ii | harmony · connecting |  |  |
| `k-cadlib-27` | 2 | 12 | ii–V–I with triads, root position | harmony · connecting |  |  |
| `k-cadlib-28` | 3 | 12 | ii7–V7–Imaj7, root position | harmony · connecting |  |  |
| `k-cadlib-29` | 3 | 12 | ii–V–I in inversions, smooth voice leading: triads, then … | harmony · connecting |  |  |
| `k-cadlib-30` | 5 | 12 | Secondary dominants V7–x to every degree · Shells | harmony · connecting |  |  |
| `k-cadlib-31` | 5 | 12 | Secondary dominants V7–x to every degree · Rootless A / B | harmony · connecting |  |  |
| `k-cadlib-32` | 7 | 12 | Secondary dominants V7–x to every degree · Two hands A / B | harmony · connecting |  |  |
| `k-cadlib-33` | 5 | 12 | ii–V to every degree (iiø7 into minor, iim7 into major) ·… | harmony · connecting |  |  |
| `k-cadlib-34` | 6 | 12 | ii–V to every degree (iiø7 into minor, iim7 into major) ·… | harmony · connecting |  |  |
| `k-cadlib-35` | 7 | 12 | ii–V to every degree (iiø7 into minor, iim7 into major) ·… | harmony · connecting |  |  |
| `k-cadlib-36` | 6 | 12 | The tritone ii–V (♭vi–♭II7) to every degree · Shells | harmony · connecting |  |  |
| `k-cadlib-37` | 6 | 12 | The tritone ii–V (♭vi–♭II7) to every degree · Rootless A / B | harmony · connecting |  |  |
| `k-cadlib-38` | 7 | 12 | The tritone ii–V (♭vi–♭II7) to every degree · Two hands A… | harmony · connecting |  |  |
| `k-cadlib-39` | 6 | 12 | The backdoor iv7–♭VII7 to every degree · Shells | harmony · connecting |  |  |
| `k-cadlib-40` | 6 | 12 | The backdoor iv7–♭VII7 to every degree · Rootless A / B | harmony · connecting |  |  |
| `k-cadlib-41` | 7 | 12 | The backdoor iv7–♭VII7 to every degree · Two hands A / B | harmony · connecting |  |  |
| `k-dimcol-1` | 5 | 12 | Barry Harris: lower one note of the diminished a half ste… | harmony · building |  |  |
| `k-dimcol-2` | 6 | 12 | Barry Harris: raise one note of the diminished a half ste… | harmony · building |  |  |
| `k-dimcol-3` | 7 | 12 | Colours: raise one note of the diminished a whole step — … | harmony · building |  |  |
| `k-dimcol-4` | 7 | 12 | Colours: one note down a half step, the note a tritone aw… | harmony · building |  |  |
| `k-dimcol-5` | 8 | 12 | Colours: two neighbouring notes move — 13♭9, the suspende… | harmony · building |  |  |
| `k-dimcol-6` | 8 | 12 | Colours in drop 2: every move into its resolution | harmony · building |  |  |
| `k-dimcol-7` | 8 | 12 | Colours: the whole run through the four brothers | harmony · building |  |  |
| `k-comp-1` | 3 | 12 | Charleston on 3 | comping · comping |  |  |
| `k-comp-2` | 3 | 12 | Lead-ins | comping · comping |  |  |
| `k-comp-6` | 4 | 12 | Two-bar patterns | comping · comping |  |  |
| `k-comp-7` | 5 | 12 | Free comping by rule | comping · comping |  |  |
| `k-comp-8` | 8 | 12 | Jazz waltz comping | comping · comping |  |  |
| `k-brazil-1` | 2 | 12 | Bossa left hand: root on 1, 5th on 3 | comping · comping |  |  |
| `k-brazil-2` | 2 | 12 | Bossa comping: the basic figure with shells | comping · comping |  |  |
| `k-brazil-3` | 2 | 12 | The bossa-clave comp 3-2, rootless voicings | comping · comping |  |  |
| `k-brazil-4` | 2 | 12 | The bossa-clave comp 2-3 | comping · comping |  |  |
| `k-brazil-5` | 3 | 12 | The surdo pickups in the left hand | comping · comping |  |  |
| `k-brazil-6` | 3 | 12 | Anticipated changes | comping · comping |  |  |
| `k-brazil-7` | 3 | 12 | 6/9 and 4ths voicings | comping · comping |  |  |
| `k-brazil-8` | 4 | 12 | Vary the figures | comping · comping |  |  |
| `k-brazil-9` | 4 | 12 | With a guitar in the band: sparse pads | comping · comping |  |  |
| `k-brazil-10` | 5 | 12 | Samba left hand: the surdo | comping · comping |  |  |
| `k-brazil-11` | 5 | 12 | Samba: the surdo under the tamborim | comping · comping |  |  |
| `k-brazil-12` | 6 | 12 | Samba: chords a 16th before the beat | comping · comping |  |  |
| `k-brazil-13` | 6 | 12 | Bossa with the drums | comping · comping |  |  |
| `k-brazil-14` | 7 | 12 | Samba with the drums | comping · comping |  |  |
| `k-montuno-1` | 2 | 12 | Ponchando on one chord, clave 2-3 | comping · comping |  |  |
| `k-montuno-2` | 2 | 12 | Ponchando on one chord, clave 3-2 | comping · comping |  |  |
| `k-montuno-3` | 3 | 12 | The montuno figure on one chord | comping · comping |  |  |
| `k-montuno-4` | 3 | 12 | I–IV–V–IV, clave 2-3 | comping · comping |  |  |
| `k-montuno-5` | 4 | 12 | I–IV–V–IV, clave 3-2 | comping · comping |  |  |
| `k-montuno-6` | 4 | 12 | Hands together: the left hand doubles the line | comping · comping |  |  |
| `k-montuno-7` | 5 | 12 | Anticipated changes | comping · comping |  |  |
| `k-montuno-8` | 6 | 12 | ii–V as a montuno | comping · comping |  |  |
| `k-montuno-9` | 6 | 12 | ii–V–I over four bars | comping · comping |  |  |
| `k-montuno-10` | 7 | 12 | Songo: the right hand on the beats | comping · comping |  |  |
| `k-montuno-11` | 7 | 12 | Montuno with the clave and the tumbao | comping · comping |  |  |
| `k-montuno-12` | 7 | 12 | Ponchando over ii–V–I | comping · comping |  |  |
| `k-montuno-13` | 3 | 12 | Cha-cha: block chords on the four beats | comping · comping |  |  |
| `k-montuno-14` | 4 | 12 | Cha-cha montuno: octaves on the beats | comping · comping |  |  |
| `k-montuno-15` | 5 | 12 | Cha-cha montuno, hands together | comping · comping |  |  |
| `k-montuno-16` | 6 | 12 | Cha-cha with the band | comping · comping |  |  |
| `k-montuno-17` | 7 | 12 | Mambo tempo: the montuno hands together | comping · comping |  |  |
| `k-montuno-18` | 8 | 12 | Mambo with the band | comping · comping |  |  |
| `k-montuno-19` | 2 | 12 | Bolero left hand: the bass on 1 and 3 | comping · comping |  |  |
| `k-montuno-20` | 4 | 12 | Bolero: the chord broken over the bass | comping · comping |  |  |
| `k-gospel-1` | 2 | 12 | IV/I over the tonic and the repeated plagal | comping · comping |  |  |
| `k-gospel-2` | 2 | 12 | I–IV through the inversions | comping · comping |  |  |
| `k-gospel-3` | 2 | 12 | I–ii and ii–I through the inversions | comping · comping |  |  |
| `k-gospel-4` | 2 | 12 | The minor plagal: 6, ♭6, 5 | comping · comping |  |  |
| `k-gospel-5` | 3 | 12 | The 1–4 and 2–5 walk-ups | comping · comping |  |  |
| `k-gospel-6` | 3 | 12 | IV/V and the sus that falls to the 3rd | comping · comping |  |  |
| `k-gospel-7` | 4 | 12 | ♭III7–III7 into IV | comping · comping |  |  |
| `k-gospel-8` | 4 | 12 | 1–6–2–5 with an altered VI7 | comping · comping |  |  |
| `k-gospel-9` | 5 | 12 | IV–♯iv°7–I/5 and octave approaches | comping · comping |  |  |
| `k-gospel-10` | 5 | 12 | VI7sus–♭VI7–II7–V7 | comping · comping |  |  |
| `k-gospel-11` | 6 | 12 | Grace notes into the 3rds | comping · comping |  |  |
| `k-gospel-12` | 6 | 12 | The two gospel scales | technique · scales | **from comping** | the two gospel scales: a scale step inside a comping family |
| `k-gospel-13` | 7 | 12 | The gospel 12/8 | comping · comping |  |  |
| `k-gospel-14` | 7 | 12 | Gospel 12/8 with the drums | comping · comping |  |  |
| `k-souljazz-1` | 2 | 12 | The Charleston in guide tones: I7–IV7 | comping · comping |  |  |
| `k-souljazz-2` | 3 | 12 | The soul-jazz blues: ii–V in bars 4, 8, 10, 12 | comping · comping |  |  |
| `k-souljazz-3` | 4 | 12 | A walking left hand under the soul-jazz blues | comping · comping |  |  |
| `k-souljazz-4` | 4 | 12 | Drop 2 with ♭9, ♯9 and ♭13 | comping · comping |  |  |
| `k-souljazz-5` | 5 | 12 | The minor blues in guide tones | comping · comping |  |  |
| `k-souljazz-6` | 6 | 12 | A walking left hand under the minor blues | comping · comping |  |  |
| `k-souljazz-7` | 6 | 12 | Soul-jazz with the shuffle and the band | comping · comping |  |  |
| `k-organ-1` | 5 | 12 | Organ blues: LH in half notes, a held RH pad | comping · comping |  |  |
| `k-organ-2` | 6 | 12 | Organ blues: the LH walks in quarters | comping · comping |  |  |
| `k-organ-3` | 7 | 12 | A pad with a moving inner voice | comping · comping |  |  |
| `k-organ-4` | 8 | 12 | Organ minor blues: walk and pad | comping · comping |  |  |
| `k-organ-5` | 8 | 12 | Thin and full: texture under a soloist | comping · comping |  |  |
| `k-organ-6` | 8 | 12 | Organ ballad on the common-tone ladder | comping · comping |  |  |
| `k-organ-7` | 8 | 12 | Organ ballad: the 3rd held on top | comping · comping |  |  |
| `k-organ-8` | 8 | 12 | Detached stabs over the walk: the percussion on each | comping · comping |  |  |
| `k-organ-9` | 8 | 12 | Finger legato: the plagal pad with no gap | comping · comping |  | finger legato on organ pads: articulation, kept in Comping (organ texture) |
| `k-organ-10` | 8 | 12 | One note held through the changes | comping · comping |  |  |
| `k-organ-11` | 8 | 12 | Slides into the 3rds | comping · comping |  |  |
| `accomp-1` | 1 | 12 | Alberti bass | solo · lefthand |  |  |
| `accomp-2` | 2 | 12 | Walking bass: roots + approach | solo · lefthand |  |  |
| `accomp-3` | 2 | 12 | Stride: single bass and octaves | solo · lefthand |  |  |
| `accomp-4` | 2 | 12 | Stride with 10ths, walking scale lines | solo · lefthand |  |  |
| `accomp-5` | 3 | 12 | Boogie-woogie left hand | solo · lefthand |  |  |
| `accomp-6` | 4 | 12 | Latin: bossa nova and montuno | solo · lefthand |  |  |
| `accomp-7` | 4 | 12 | Pop left-hand patterns | solo · lefthand |  |  |
| `accomp-8` | 5 | 12 | Walking bass through changes: ii–V–I and rhythm changes | solo · lefthand |  |  |
| `accomp-9` | 6 | 12 | Stride and walking bass in more keys | solo · lefthand |  |  |
| `accomp-10` | 6 | 12 | Alberti, pop, boogie and Latin left hands in more keys | solo · lefthand |  |  |
| `accomp-11` | 7 | 12 | Stride: tenths | solo · lefthand |  |  |
| `accomp-12` | 8 | 12 | Stride: broken tenths | solo · lefthand |  |  |
| `accomp-13` | 8 | 12 | Stride: the bass walks to the next chord | solo · lefthand |  |  |
| `accomp-14` | 8 | 12 | Stride through the blues and rhythm changes | solo · lefthand |  |  |
| `accomp-15` | 8 | 12 | Stride on standards | solo · lefthand |  |  |
| `accomp-16` | 8 | 12 | Stride with the right hand free | solo · lefthand |  |  |
| `accomp-17` | 8 | 12 | Stride in all keys, up to tempo | solo · lefthand |  |  |
| `accomp-18` | 8 | 12 | Stride with a right-hand melody | solo · melodychords |  |  |
| `k-lh-1` | 0 | 12 | Bass register | solo · lefthand |  |  |
| `k-lh-2` | 1 | 12 | One chord, six places | solo · lefthand |  |  |
| `k-lh-3` | 1 | 12 | Two-note shells: the 3rd | solo · lefthand |  |  |
| `k-lh-4` | 2 | 12 | Two-note shells: 3rd and 7th | solo · lefthand |  |  |
| `k-lh-5` | 2 | 12 | Type A bass shells (1-3-7) | solo · lefthand |  |  |
| `k-lh-6` | 2 | 12 | Type B bass shells (1-7-10) | solo · lefthand |  |  |
| `k-lh-7` | 3 | 12 | Bass first, shell on the beat | solo · lefthand |  |  |
| `k-lh-8` | 3 | 12 | Shell stride | solo · lefthand |  |  |
| `k-lh-9` | 4 | 12 | Shells on the strong beats | solo · lefthand |  |  |
| `k-lh-10` | 6 | 12 | Walking 10ths | solo · lefthand |  |  |
| `k-lh-17` | 8 | 12 | Stride-style comping | solo · lefthand |  |  |
| `k-tex-1` | 2 | 12 | Melody + bass notes | solo · melodychords |  |  |
| `k-tex-2` | 3 | 12 | Melody + two-note shells | solo · melodychords |  |  |
| `k-tex-3` | 4 | 12 | Melody + bass shells | solo · melodychords |  |  |
| `k-tex-4` | 4 | 12 | Call and response | solo · melodychords |  |  |
| `k-tex-5` | 5 | 12 | Melody over shell stride | solo · melodychords |  |  |
| `k-tex-6` | 6 | 12 | RH notes under the melody | solo · melodychords |  |  |
| `k-tex-7` | 7 | 12 | Bass in 2, RH shuttle | solo · melodychords |  |  |
| `k-tex-8` | 7 | 12 | Octave melody, filled | solo · melodychords |  |  |
| `k-tex-9` | 7 | 12 | Bass in 2, RH drape or melodic | solo · melodychords |  |  |
| `k-tex-10` | 8 | 12 | Closed position, no bass | solo · melodychords |  |  |
| `k-tex-12` | 8 | 12 | So What voicings under a melody | solo · melodychords |  |  |
| `k-tex-13` | 8 | 12 | Stride under the head | solo · melodychords |  |  |
| `k-tex-14` | 8 | 12 | Shared-hands voicings | solo · melodychords |  |  |
| `k-tex-15` | 8 | 12 | Stop-start rubato ballad | solo · melodychords |  |  |
| `k-tex-16` | 8 | 12 | Repeated-quarter ballad | solo · melodychords |  |  |
| `k-tex-17` | 8 | 12 | Stride ballad, straight-8th ballad | solo · melodychords |  |  |
| `k-tex-19` | 8 | 12 | Four-voice training | solo · melodychords |  |  |
| `k-tex-20` | 8 | 12 | Juggling: an arrangement | solo · melodychords |  |  |
| `k-nola-1` | 2 | 12 | Stride, single bass: I–VI7–II7–V7 | solo · lefthand |  |  |
| `k-nola-2` | 2 | 12 | Stride, octave bass: I–VI7–II7–V7 | solo · lefthand |  |  |
| `k-nola-3` | 2 | 12 | Stride through IV–♯iv°7–I/5 | solo · lefthand |  |  |
| `k-nola-4` | 3 | 12 | Stride tenths | solo · lefthand |  |  |
| `k-nola-5` | 3 | 12 | Stride: the bass walks on 3 | solo · lefthand |  |  |
| `k-nola-6` | 4 | 12 | Boogie-woogie: the 5-6 shuffle | solo · lefthand |  |  |
| `k-nola-7` | 4 | 12 | Boogie-woogie: the walking line | solo · lefthand |  |  |
| `k-nola-8` | 5 | 12 | Boogie-woogie: broken octaves | solo · lefthand |  |  |
| `k-nola-9` | 6 | 12 | Stride and boogie with the drums | solo · lefthand |  |  |
| `harris-1` | 5 | 12 | The 6th-diminished scale, up and down | technique · scales | **from improv** |  |
| `harris-2` | 2 | 12 | Dominant scale down from each chord tone | improv · lines |  |  |
| `harris-3` | 3 | 12 | Triads on every degree | improv · lines |  |  |
| `harris-4` | 3 | 12 | 4-note chords and "3 to 9" | improv · lines |  |  |
| `harris-5` | 3 | 12 | Chord tones up, turn at the octave | improv · lines |  |  |
| `harris-6` | 5 | 12 | Half step below, enclosures | improv · lines |  |  |
| `harris-7` | 4 | 12 | Lick + line over V7, then ii–V | improv · lines |  |  |
| `harris-8` | 5 | 12 | Brothers (dominants a minor 3rd apart) | improv · lines |  |  |
| `harris-9` | 5 | 12 | 6th-diminished block chords, drop 2 / drop 3 | harmony · building |  |  |
| `harris-10` | 5 | 12 | Minor 6th-diminished block chords | harmony · building |  |  |
| `harris-11` | 5 | 12 | Arpeggio up, dominant scale down (from each chord tone) | improv · lines |  |  |
| `harris-12` | 6 | 12 | Harris lines with the left hand and hands together | improv · lines |  |  |
| `harris-13` | 6 | 12 | Diminished moves: four keys from one chord | harmony · connecting |  |  |
| `harris-14` | 6 | 12 | The half-step rules on descending lines: chord tones on t… | improv · lines |  |  |
| `harris-15` | 7 | 12 | ii–V–I lines by the rules, major and minor | improv · lines |  |  |
| `harris-16` | 8 | 12 | Dominants as lines: a half step into each chord | improv · lines |  |  |
| `harris-17` | 8 | 12 | Chromatic runs between chord tones | improv · lines |  |  |
| `harris-18` | 8 | 12 | The important minor: lines through each chord's 6th-dim s… | improv · lines |  |  |
| `harris-19` | 7 | 12 | The pivot: maj7, m7, 7, m7♭5 | improv · lines |  |  |
| `harris-20` | 7 | 12 | The pivot: 6 and diminished 7th | improv · lines |  |  |
| `harris-21` | 8 | 12 | The pivot from every chord tone, and the mirror | improv · lines |  |  |
| `harris-22` | 8 | 12 | The pivot through ii–V–I, the scale down by the rules | improv · lines |  |  |
| `harris-23` | 8 | 12 | Descending scale with a pivot inside: 6 and 7 | improv · lines |  |  |
| `harris-24` | 8 | 12 | Pivot and enclosure down the bebop scale | improv · lines |  |  |
| `harris-25` | 2 | 12 | The minor 6th-diminished scale, up and down | technique · scales | **from improv** |  |
| `harris-26` | 6 | 12 | The dominant diminished scales (7 and 7♭5), up and down | technique · scales | **from improv** |  |
| `harris-27` | 8 | 12 | The 12 dominants round the cycle, and their important minors | improv · lines |  |  |
| `harris-28` | 8 | 12 | The family of dominants into each other | improv · lines |  |  |
| `harris-29` | 8 | 12 | The family of minor 6ths into each other | improv · lines |  |  |
| `jazz-1` | 2 | 12 | Guide tones ii–V–I | improv · lines |  |  |
| `jazz-2` | 2 | 12 | Digital patterns 1-2-3-5 | improv · vocabulary |  |  |
| `jazz-3` | 3 | 12 | Blues and pentatonic scales | technique · scales | **from improv** |  |
| `jazz-4` | 4 | 12 | Upper-structure triads | harmony · building | **from improv** |  |
| `jazz-5` | 5 | 12 | Chord scales: dorian, lydian dominant, altered, whole-ton… | technique · scales | **from improv** |  |
| `jazz-6` | 6 | 12 | Target notes over forms: blues, minor blues, rhythm chang… | improv · lines |  |  |
| `jazz-7` | 6 | 12 | Guide-tone lines and chord-tone arpeggios over forms | improv · lines |  |  |
| `jazz-8` | 7 | 12 | Locked hands (Shearing block chords) | solo · melodychords |  |  |
| `jazz-9` | 8 | 12 | Coltrane changes: digital patterns and arpeggios | improv · vocabulary |  |  |
| `jazz-10` | 8 | 12 | Blues licks and turnarounds | improv · vocabulary |  |  |
| `k-bebop-1` | 5 | 12 | Bebop lines over ii–V–I | improv · vocabulary |  |  |
| `k-bebop-2` | 5 | 12 | Minor ii–V–i lines | improv · vocabulary |  |  |
| `k-bebop-3` | 5 | 12 | Altered dominant lines | improv · vocabulary |  |  |
| `k-bebop-4` | 6 | 12 | Lines over the jazz blues | improv · vocabulary |  |  |
| `k-bebop-5` | 6 | 12 | Lines over rhythm changes | improv · vocabulary |  |  |
| `k-bebop-6` | 7 | 12 | Lines over standards, major and minor | improv · vocabulary |  |  |
| `k-bebop-7` | 7 | 12 | Both hands: shells and a line | improv · lines |  |  |
| `k-bebop-8` | 8 | 12 | Trading fours with the band | improv · lines |  |  |
| `k-bebop-9` | 8 | 12 | Lines over whole forms: rhythm changes AABA, the bridge, … | improv · vocabulary |  |  |
| `k-bebop-10` | 8 | 12 | The Coltrane matrix: lines through keys a major 3rd apart | improv · vocabulary |  |  |
| `k-bebop-11` | 8 | 12 | Comping while soloing: rootless cells under a bebop line | improv · lines |  |  |
| `k-vocab-1` | 2 | 12 | Swing 8ths with the click on 2 and 4 | time · pulse | **from improv** |  |
| `k-vocab-2` | 2 | 12 | Chromatic approach notes | improv · lines |  |  |
| `k-vocab-3` | 3 | 12 | Double chromatic and the dominant approach | improv · lines |  |  |
| `k-vocab-4` | 4 | 12 | Enclosures: half step above and below | improv · lines |  |  |
| `k-vocab-5` | 5 | 12 | Enclosures: scale step above, double chromatic | improv · lines |  |  |
| `k-vocab-6` | 6 | 12 | The bebop enclosure and the delayed resolution | improv · lines |  |  |
| `k-vocab-7` | 6 | 12 | Enclose every chord tone through ii–V–I | improv · lines |  |  |
| `k-vocab-8` | 7 | 12 | Barry Harris: 3 to ♭9 and the triplet rules | improv · lines |  |  |
| `k-vocab-9` | 8 | 12 | Barry Harris: make it minor | improv · lines |  |  |
| `k-vocab-10` | 8 | 12 | Time: click on 2 and 4, the gap, the "and" | time · pulse | **from improv** |  |
| `k-harrisline-2` | 5 | 12 | The ABCs: note by note, in 3rds, a half step below each 3rd | improv · lines |  |  |
| `k-harrisline-3` | 5 | 12 | The dominant rule from every degree: one, or none | improv · lines |  |  |
| `k-harrisline-4` | 5 | 12 | The three important arpeggios | improv · lines |  |  |
| `k-harrisline-6` | 5 | 12 | Barry's chromatic scale: major | improv · lines |  |  |
| `k-harrisline-7` | 5 | 12 | The major rule from 1, 3, 5, 6 | improv · lines |  |  |
| `k-harrisline-8` | 5 | 12 | Upbeat comping: 2+ and 4+ | comping · comping | **from improv** |  |
| `k-harrisline-9` | 6 | 12 | Hit only the "ands" | comping · comping | **from improv** |  |
| `k-harrisline-10` | 6 | 12 | Scale outline: rhythm changes | improv · lines |  |  |
| `k-harrisline-11` | 6 | 12 | Barry's chromatic scale: dominant | improv · lines |  |  |
| `k-harrisline-12` | 6 | 12 | The major rule: three, and two from 2 and 4 | improv · lines |  |  |
| `k-harrisline-13` | 6 | 12 | Arpeggio into the scale; the ♭7-major pivot | improv · lines |  |  |
| `k-harrisline-14` | 6 | 12 | Scale outline: Cherokee, Donna Lee | improv · lines |  |  |
| `k-harrisline-15` | 6 | 12 | Barry's chromatic scale: minor 6th-diminished | improv · lines |  |  |
| `k-harrisline-16` | 6 | 12 | The minor rule from every degree | improv · lines |  |  |
| `k-harrisline-18` | 7 | 12 | Scale outline: How High the Moon, Night in Tunisia | improv · lines |  |  |
| `k-harrisline-19` | 7 | 12 | Barry's chromatic scale in two voices: 3rds, 6ths, 10ths | improv · lines |  |  |
| `k-harrisline-20` | 7 | 12 | 3 to ♭9 over the family | improv · lines |  |  |
| `k-harrisline-21` | 7 | 12 | Seven down to the 3rd | improv · lines |  |  |
| `k-harrisline-25` | 7 | 12 | The triplet rules | improv · lines |  |  |
| `k-harrisline-28` | 8 | 12 | The miscellaneous rule | improv · lines |  |  |
| `k-harrisline-30` | 8 | 12 | Scale outline: All the Things You Are, Giant Steps | improv · lines |  |  |
| `k-harrisline-33` | 6 | 12 | The dominant rule from every degree: three, or two | improv · lines |  |  |
| `k-harrisline-34` | 8 | 12 | Barry's chromatic scale in two voices: every interval | improv · lines |  |  |
| `k-harrisline-35` | 8 | 12 | 3 to ♭9 over the family: two dominants a bar | improv · lines |  |  |
| `k-hlfast-1` | 8 | 12 | Barry's chromatic scales and the outlines at bebop tempo | improv · lines |  |  |
| `k-hlfast-2` | 8 | 12 | The rules from every degree, at tempo | improv · lines |  |  |
| `k-hlfast-3` | 8 | 12 | Seven down, 3 to ♭9 and the triplet rules, at tempo | improv · lines |  |  |
| `k-hlfast-4` | 8 | 12 | Lines through whole outlines at tempo | improv · lines |  |  |
| `k-ctx-1` | 6 | 12 | The brothers: arpeggio, then a half step into I | improv · lines |  |  |
| `k-ctx-2` | 6 | 12 | A brother replaces the V: lines | improv · lines |  |  |
| `k-ctx-3` | 7 | 12 | A brother replaces the V: rootless comping | comping · comping | **from improv** |  |
| `k-ctx-4` | 7 | 12 | All four brothers in turn | improv · lines |  |  |
| `k-ctx-5` | 8 | 12 | Brothers in a turnaround and a blues | improv · lines |  |  |
| `k-ctx-6` | 8 | 12 | The backdoor: comping, guide tones, a bebop line | improv · lines |  |  |
| `k-ctx-7` | 8 | 12 | Borrowed colours inside a tune | harmony · connecting | **from improv** |  |
| `k-ctx-8` | 8 | 12 | Triad pairs over ii–V–I and a form | improv · lines |  |  |
| `k-ctx-9` | 8 | 12 | Superimposed pentatonics over ii–V–I and a form | improv · lines |  |  |
| `k-ctx-10` | 8 | 12 | The Coltrane sub over ii–V–I | improv · lines |  |  |
| `k-ctx-11` | 8 | 12 | Intros: the vamp and the last four bars | harmony · connecting | **from improv** | intros / endings (with k-gig 1,3,5,7 and k-ctx-12): bandstand routines, placed in connecting chords |
| `k-ctx-12` | 8 | 12 | Endings: Basie, ♭VI7–♭II7–I, the tag | harmony · connecting | **from improv** |  |
| `k-ctx-13` | 8 | 12 | Ballad comping in two hands | comping · comping | **from improv** |  |
| `k-solo-1` | 4 | 12 | Improvise: guide tones on the changes | improv · lines |  |  |
| `k-solo-2` | 5 | 12 | Improvise: approach every chord | improv · lines |  |  |
| `k-solo-3` | 5 | 12 | Improvise by Barry Harris’s rules | improv · lines |  |  |
| `k-solo-4` | 6 | 12 | Improvise with enclosures | improv · lines |  |  |
| `k-solo-5` | 7 | 12 | The bebop enclosure and the delayed resolution | improv · lines |  |  |
| `k-solo-6` | 7 | 12 | Improvise with pivots | improv · lines |  |  |
| `k-solo-7` | 8 | 12 | Improvise in triad pairs | improv · lines |  |  |
| `k-solo-8` | 8 | 12 | Improvise in superimposed pentatonics | improv · lines |  |  |
| `k-solo-9` | 8 | 12 | Use the licks you learned | improv · vocabulary |  |  |
| `k-solo-10` | 8 | 12 | Rule mixes over forms | improv · lines |  |  |
| `k-solo-11` | 8 | 12 | Comp and solo: shells and a right-hand line | improv · lines |  |  |
| `k-solo-12` | 8 | 12 | Comp and solo: rootless voicings and a line | improv · lines |  |  |
| `k-solo-13` | 8 | 12 | Write and play your own solo chorus | improv · lines |  | write and play your own chorus: composition, measured only as a played line |
| `k-impro-1` | 0 | 12 | Drone improvisation | improv · lines |  | drone / play-rest habits (k-impro 1-7): free improvisation, neither vocabulary nor lines over changes |
| `k-impro-2` | 1 | 12 | Drone: play two, rest two | improv · lines |  |  |
| `k-impro-3` | 2 | 12 | Drone improvisation: dorian | improv · lines |  |  |
| `k-impro-4` | 2 | 12 | Play one, rest one | improv · lines |  |  |
| `k-impro-5` | 2 | 12 | Play two, rest two | improv · lines |  |  |
| `k-impro-6` | 3 | 12 | Call and response between the hands | improv · lines |  |  |
| `k-impro-7` | 3 | 12 | Mix them: play two, rest one | improv · lines |  |  |
| `k-tpair-1` | 5 | 12 | Pairs in root position, 1-3-5 up and back | improv · lines |  |  |
| `k-tpair-2` | 6 | 12 | The other permutations: 3-5-1 and 5-1-3 | improv · lines |  |  |
| `k-tpair-3` | 7 | 12 | Pair triads over the root | improv · lines |  |  |
| `k-tpair-4` | 7 | 12 | Alternating inversions | improv · lines |  |  |
| `k-tpair-5` | 7 | 12 | Intervallic cells: two-note cells and open triads | improv · lines |  |  |
| `k-tpair-6` | 8 | 12 | The hexatonic scale over two and three octaves | improv · lines |  |  |
| `k-tpair-7` | 8 | 12 | Spread across two hands | improv · lines |  |  |
| `k-tpair-8` | 8 | 12 | Groupings: triplets, and 3 over 4 in 16ths | improv · lines |  |  |
| `k-tpair-9` | 8 | 12 | Pair lines over a vamp with the band | improv · lines |  |  |
| `k-tpair-10` | 8 | 12 | Block chords: the melody on top of its triad | solo · melodychords | **from improv** |  |
| `k-tpair-11` | 8 | 12 | Pair lines through ii–V–I, major and minor | improv · lines |  |  |
| `k-tpair-12` | 8 | 12 | Comping a chart with pair triads | comping · comping | **from improv** |  |
| `k-tpair-13` | 8 | 12 | Pair lines over a jazz blues | improv · lines |  |  |
| `k-tpair-14` | 8 | 12 | Advanced: side-slip, a half step out and back | improv · lines |  |  |
| `k-tpair-15` | 8 | 12 | Pair lines through an 8-bar form | improv · lines |  |  |
| `k-tpair-16` | 8 | 12 | Advanced: symmetric pairs, the tritone pair in minor 3rds | improv · lines |  |  |
| `k-tpair-17` | 7 | 12 | Triad pairs voice-led in step: block triads up through th… | harmony · connecting | **from improv** |  |
| `k-tpair-18` | 8 | 12 | Triad pairs voice-led through ii–V–I: every voice moves t… | harmony · connecting | **from improv** |  |
| `k-ear-1` | 0 | 12 | One note in the key | byear · playback |  |  |
| `k-ear-2` | 0 | 12 | Three notes, by step and with skips | byear · playback |  |  |
| `k-ear-3` | 1 | 12 | Intervals up, down and together | byear · playback |  |  |
| `k-ear-4` | 2 | 12 | A two-bar melody | byear · playback |  |  |
| `k-ear-5` | 2 | 12 | The bass line of four chords | byear · playback |  |  |
| `k-ear-6` | 2 | 12 | A progression by ear | byear · playback |  |  |
| `k-ear-7` | 3 | 12 | Harmonise a melody with I, IV, V | byear · playback |  | harmonise a melody with I-IV-V by ear: half By ear, half Harmony |
| `k-ear-8` | 4 | 12 | Transpose a melody | byear · transposition |  |  |
| `k-ear-9` | 5 | 12 | Two parts: melody and bass | byear · playback |  |  |
| `k-ear-10` | 6 | 12 | ii–V–I by ear, as shells | byear · playback |  |  |
| `k-ear-11` | 6 | 12 | ii–V–I by ear, rootless A / B | byear · playback |  |  |
| `k-ear-12` | 7 | 12 | Eight bars: secondaries and inversions | byear · playback |  |  |
| `k-ear-13` | 8 | 12 | Tritone subs and the backdoor by ear | byear · playback |  |  |
| `k-ear-14` | 8 | 12 | Altered dominants and upper structures | byear · playback |  |  |
| `k-ear-15` | 8 | 12 | A 12-bar jazz blues by ear | byear · playback |  |  |
| `k-ear-16` | 8 | 12 | An AABA bridge by ear | byear · playback |  |  |
| `k-phrase-1` | 4 | 12 | One bar of chord tones | byear · playback |  |  |
| `k-phrase-2` | 5 | 12 | Approach notes | byear · playback |  |  |
| `k-phrase-3` | 6 | 12 | Enclosures, every type | byear · playback |  |  |
| `k-phrase-4` | 7 | 12 | The bebop scale’s passing half step | byear · playback |  |  |
| `k-phrase-5` | 8 | 12 | A 2-bar line over ii–V–I | byear · playback |  |  |
| `k-phrase-6` | 8 | 12 | Altered tensions on the V | byear · playback |  |  |
| `k-phrase-7` | 8 | 12 | A 4-bar solo phrase | byear · playback |  |  |
| `k-phrase-8` | 8 | 12 | 8 bars over a form: blues, rhythm changes A | byear · playback |  |  |
| `k-read-1` | 1 | 12 | Five-finger reading, each hand | reading · reading |  |  |
| `k-read-2` | 1 | 12 | Five fingers with 8ths and rests | reading · reading |  |  |
| `k-read-3` | 2 | 12 | Position shifts | reading · reading |  |  |
| `k-read-4` | 2 | 12 | Both hands: melody over held notes | reading · reading |  |  |
| `k-read-5` | 3 | 12 | Both hands: melody over a moving bass | reading · reading |  |  |
| `k-read-6` | 3 | 12 | Keys with sharps and flats, accidentals | reading · reading |  |  |
| `k-read-7` | 4 | 12 | Minor keys, both hands | reading · reading |  |  |
| `k-read-8` | 5 | 12 | Left-hand chords under the melody | reading · reading |  |  |
| `k-read-9` | 6 | 12 | Right-hand double notes over a bass | reading · reading |  |  |
| `k-read-10` | 6 | 12 | Quick study: 3/4 and 6/8, a 30-second look | reading · reading |  |  |
| `k-read-11` | 7 | 12 | Four voices: a chorale texture | reading · reading |  |  |
| `k-read-12` | 8 | 12 | Written-out ornaments: mordents, turns, a trill | reading · reading |  |  |
| `k-read-13` | 8 | 12 | Changing metres: 4/4, 3/4 and 2/4 | reading · reading |  |  |
| `k-read-14` | 8 | 12 | A lead sheet with band hits | reading · reading |  |  |
| `k-read-15` | 8 | 12 | Quick study: any key, a 30-second look | reading · reading |  |  |
| `k-tune-1` | 6 | 12 | Roots through the head | comping · comping | **from repertoire** |  |
| `k-tune-2` | 6 | 12 | Guide tones through the head | comping · comping | **from repertoire** |  |
| `k-tune-3` | 6 | 12 | Shells through the head | comping · comping | **from repertoire** |  |
| `k-tune-4` | 7 | 12 | Rootless voicings through the head | comping · comping | **from repertoire** |  |
| `k-tune-5` | 7 | 12 | Drop 2 through the head | comping · comping | **from repertoire** |  |
| `k-tune-6` | 8 | 12 | Melody and comp: shells under the head | solo · melodychords | **from repertoire** |  |
| `k-tune-7` | 8 | 12 | Reharm: tritone subs and extra ii–Vs | harmony · connecting | **from repertoire** |  |
| `k-tune-8` | 8 | 12 | Reharm: backdoor, passing dim, line cliché | harmony · connecting | **from repertoire** |  |
| `k-tune-9` | 8 | 12 | Reharm: Coltrane subs, and the melody over it | harmony · connecting | **from repertoire** |  |
| `k-tune-10` | 8 | 12 | Reharm: borrowed chords — iv, ♭VI, ♭VII7, iiø7, minor plagal | harmony · connecting | **from repertoire** |  |
| `k-tune-11` | 6 | 12 | Embellish: approach each downbeat from below | improv · lines | **from repertoire** | embellishing a written melody (k-tune 11-14): improvisation on a tune, no changes chosen |
| `k-tune-12` | 7 | 12 | Embellish: enclose each downbeat | improv · lines | **from repertoire** |  |
| `k-tune-13` | 7 | 12 | Embellish: a pivot arpeggio on the long notes | improv · lines | **from repertoire** |  |
| `k-tune-14` | 8 | 12 | Embellish freely: the melody lands on its beats | improv · lines | **from repertoire** |  |
| `k-tune-15` | 8 | 12 | Solo over the reharm: a chorus with the band | improv · lines | **from repertoire** |  |
| `k-gig-1` | 5 | 12 | Intros: the iii–VI7–ii–V7 vamp and a blues’s last four bars | harmony · connecting | **from repertoire** |  |
| `k-gig-2` | 6 | 12 | Ballad: LH 10ths through “Evening Lamp” | solo · lefthand | **from repertoire** |  |
| `k-gig-3` | 6 | 12 | Endings: ♭VImaj7–♭IImaj7–I and ♭VI7–♭II7–I | harmony · connecting | **from repertoire** |  |
| `k-gig-4` | 6 | 12 | Ballad: RH four-note voicings over the root | solo · melodychords | **from repertoire** |  |
| `k-gig-5` | 7 | 12 | The tag ×3 and the Dameron turnaround | harmony · connecting | **from repertoire** |  |
| `k-gig-6` | 7 | 12 | Ballad: LH 10ths and RH four notes together | solo · melodychords | **from repertoire** |  |
| `k-gig-7` | 7 | 12 | The walk-down ending and a rubato ballad intro | harmony · connecting | **from repertoire** |  |
| `k-gig-8` | 7 | 12 | The whole ballad chart in two hands | solo · melodychords | **from repertoire** |  |
| `k-gig-9` | 8 | 12 | Back Porch Blues, section by section | harmony · connecting | **from repertoire** |  |
| `k-gig-10` | 8 | 12 | Back Porch Blues: the whole tune in one take | harmony · connecting | **from repertoire** |  |
| `k-gig-11` | 8 | 12 | Night Ferry, section by section | harmony · connecting | **from repertoire** |  |
| `k-gig-12` | 8 | 12 | Night Ferry: the whole tune in one take | harmony · connecting | **from repertoire** |  |
| `k-pop-1` | 2 | 12 | Block chords in the pop rhythm | comping · comping | from repertoire (owner) |  |
| `k-pop-2` | 2 | 12 | Broken patterns | comping · comping | from repertoire (owner) |  |
| `k-pop-3` | 3 | 12 | The pop ballad | comping · comping | from repertoire (owner) |  |
| `k-pop-4` | 3 | 12 | Rock accompaniment | comping · comping | from repertoire (owner) |  |
| `k-pop-5` | 4 | 12 | Reggae accompaniment | comping · comping | from repertoire (owner) |  |
| `k-pop-6` | 5 | 12 | A lead sheet: tune and accompaniment | comping · comping | from repertoire (owner) | a lead sheet, tune and accompaniment: melody with chords, kept in Comping (owner moved k-pop there) |
| `k-classic-1` | 0 | 1 | Ode to Joy (theme) (Ludwig van Beethoven) | repertoire · pieces |  |  |
| `k-classic-2` | 1 | 1 | Minuet in G (Christian Petzold) | repertoire · pieces |  |  |
| `k-classic-3` | 2 | 1 | La Candeur (Sincerity) (Friedrich Burgmüller) | repertoire · pieces |  |  |
| `k-classic-4` | 2 | 1 | Für Elise (opening) (Ludwig van Beethoven) | repertoire · pieces |  |  |
| `k-classic-5` | 3 | 1 | Sonatina in C, 1st movement (Muzio Clementi) | repertoire · pieces |  |  |
| `k-classic-6` | 4 | 1 | Prelude in C (Johann Sebastian Bach) | repertoire · pieces |  |  |
| `k-classic-7` | 5 | 1 | Invention No. 8 in F (Johann Sebastian Bach) | repertoire · pieces |  |  |
| `k-classic-8` | 6 | 1 | Invention No. 13 in A minor (Johann Sebastian Bach) | repertoire · pieces |  |  |
| `k-classic-9` | 7 | 1 | Prelude in C minor (Johann Sebastian Bach) | repertoire · pieces |  |  |
| `k-keylick-1` | 3 | 12 | Approach lick 1 (a half step below) into each scale degre… | improv · vocabulary | from repertoire (owner) |  |
| `k-keylick-2` | 4 | 12 | Approach lick 1 (a half step below) into diatonic 3rds, u… | improv · vocabulary | from repertoire (owner) |  |
| `k-keylick-3` | 4 | 12 | Approach lick 1 (a half step below) into triads, up and d… | improv · vocabulary | from repertoire (owner) |  |
| `k-keylick-4` | 5 | 12 | Approach lick 1 (a half step below) into 7th chords, up a… | improv · vocabulary | from repertoire (owner) |  |
| `k-keylick-5` | 5 | 12 | Lick 2, the enclosure (below–above, above–below) into eac… | improv · vocabulary | from repertoire (owner) |  |
| `k-keylick-6` | 6 | 12 | Lick 2, the enclosure (below–above, above–below) into dia… | improv · vocabulary | from repertoire (owner) |  |
| `k-keylick-7` | 6 | 12 | Lick 2, the enclosure (below–above, above–below) into tri… | improv · vocabulary | from repertoire (owner) |  |
| `k-keylick-8` | 6 | 12 | Lick 2, the enclosure (below–above, above–below) into 7th… | improv · vocabulary | from repertoire (owner) |  |
| `k-keylick-9` | 7 | 12 | Lick 3, the long enclosure into each scale degree, each h… | improv · vocabulary | from repertoire (owner) |  |
| `k-keylick-10` | 7 | 12 | Lick 3, the long enclosure into diatonic 3rds, each hand:… | improv · vocabulary | from repertoire (owner) |  |
| `k-keylick-11` | 8 | 12 | Lick 3, the long enclosure into triads, each hand: major,… | improv · vocabulary | from repertoire (owner) |  |
| `k-keylick-12` | 8 | 12 | Lick 3, the long enclosure into 7th chords, each hand: ma… | improv · vocabulary | from repertoire (owner) |  |
| `k-keylick-13` | 8 | 12 | Hands together in octaves: lick 1 into the scale degrees,… | improv · vocabulary | from repertoire (owner) |  |
| `k-keylick-14` | 8 | 12 | Hands together in octaves: lick 2 into the scale degrees,… | improv · vocabulary | from repertoire (owner) |  |
| `k-keylick-15` | 8 | 12 | Hands together in octaves: lick 3 into the scale degrees,… | improv · vocabulary | from repertoire (owner) |  |
| `k-keylick-16` | 8 | 12 | Aeolian (the major key from its 6th degree): approach lic… | improv · vocabulary | from repertoire (owner) |  |
| `k-keylick-17` | 8 | 12 | Aeolian: lick 2, the enclosure (both orders), into triads… | improv · vocabulary | from repertoire (owner) |  |
| `k-keylick-18` | 8 | 12 | Aeolian: lick 3, the long enclosure, into triads and 7th … | improv · vocabulary | from repertoire (owner) |  |
| `k-keylick-19` | 8 | 12 | The modes from the root: approach lick 1 into the 7th cho… | improv · vocabulary | from repertoire (owner) |  |
| `k-keylick-20` | 8 | 12 | Melodic minor: licks 1 and 2 into triads and 7th chords | improv · vocabulary | from repertoire (owner) |  |
