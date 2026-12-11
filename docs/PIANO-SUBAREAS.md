# Piano: every sub-area, its supply and its gap (2026-12-11)

## תקציר בעברית

1. **מה זה.** טבלה של כל תתי־התחומים בפסנתר. **תת־תחום** הוא חלק של תחום. כדי לעלות **דרגה** (0–8) בתחום, צריך לעלות בכל תת־תחום שקיים בדרגה הזאת. למשל ב־Touch יש ארבעה: עוצמה, איזון (מנגינה מעל ליווי), ארטיקולציה (לגאטו / סטקטו) ופדל.
2. **מה יש בטבלה.** לכל תת־תחום: מאיזו דרגה הוא קיים, מה נמדד, וכמה חומר יש היום מארבעה מקורות. המקורות הם **שלבי תרגיל** קיימים, **קטעים מיצירות** בספרייה, **צ׳ארטים ושירים**, ו**וריאציות** (אותו תרגיל עם דרישה נוספת, למשל לנגן אותו חלש).
3. **המינימום שלך, לכל תת־תחום לחוד, מוגזם ב־Technique וב־Touch.** המינימום הוא 8 שלבי תרגיל × 12 סולמות, או 12, או 50 פריטים חדשים. אם מחילים אותו על כל תת־תחום, הדרישה ב־Technique וב־Touch גדלה פי 4. התוצאה: **219 שלבי תרגיל חדשים**.
4. **ההצעה שלי.** בכל תת־תחום: לפחות 4 שלבי תרגיל בכל דרגה. הסיבה: סבב צריך 3 פריטים שונים, ועוד אחד ברזרבה. סך התחום כולו לא יורד מהמינימום שלך.
5. **לפי ההצעה צריך 94 שלבי תרגיל חדשים.** כולם הרחבות של סוגי תרגיל קיימים, בלי מוזיקה שאני כותב. רובם ב־Solo piano (26), Improvisation (17), Technique (17, בעיקר ארפג׳יו), By ear (12, חצי מהם טרנספוזיציה) ו־Harmony (9).
6. **בנוסף יש "עבודת חילוץ" של כ־205 יחידות.** הכוונה לקטעים מיצירות ולצ׳ארטים שכבר קיימים, שצריך למצוא ולסמן אוטומטית. זו לא כתיבת תוכן. היא תלויה ב**גלאים**: קוד שמוצא ביצירה קטע מסוג מסוים. את הדיוק שלהם עוד לא בדקו.
7. **אם הגלאים ייכשלו בבדיקת הדיוק, יידרשו כ־153 שלבי תרגיל חדשים.** סימני העוצמה, הפדל והארטיקולציה כתובים בתווים עצמם, ולכן הם לא בסיכון. בסיכון הם קטעי ה־Technique והאיזון.
8. **החלטות שקיבלתי ומחכות לאישור.** אלה הדרגות שבהן כל תת־תחום מתחיל:
   - פדל: מדרגה 4. רק שם מתחילים סימני פדל ביצירות.
   - איזון ועצמאות ידיים: מדרגה 1.
   - טרנספוזיציה: מדרגה 2.
   - זיכרון: מדרגה 1.
9. **פיצול ה־independence.** החלק "עצמאות" ב־Technique מתפצל לשני תתי־תחומים: **אצבעות** ו**ידיים**. שלבי תרגיל של מעבר בין סולמות עוברים ל**סולמות**.

---

**Scope.** Piano only (`keys`). This is a count and a plan. Nothing is built.

**Owner decisions applied (2026-12-11, binding):**
- one term, "sub-area";
- rise in every sub-area that exists at the level;
- Touch has 4 sub-areas;
- Transposition is in By ear;
- Memory is in Repertoire;
- Technique's finger and hand rows become sub-areas;
- a sparse-click passage from a strict piece is a Time item at L0–L2;
- `k-pop` moves to Comping and `k-keylick` to Improvisation;
- the promotion round stays short.

**Inputs:**
- `docs/AUDIT-PIANO-SKILLS.md`;
- `areaMap.ts`, `techniqueAreas.ts` and `docs/SKILLS-REFERENCE.md` on `skills-fix`;
- SPEC-CONTENT-GAPS v2 (CG), SPEC-AMBIENT-EVIDENCE v2, SPEC-VARIATIONS v1 (VAR).

**New measurement.** I ran three throwaway vitest probes on this branch. They were deleted and are not committed. Their numbers are marked **[probe]**. They measured:
- every level's tier and sub-area;
- the library: strict timing, melody over accompaniment, dynamics, pedal and articulation marks.

## 0. Terms (used everywhere below)

| Term | Meaning |
|---|---|
| **Level** (L0–L8) | the 0–8 rank (Hebrew דרגה). A content item has one level (its content tier) |
| **Sub-area** | a part of an area. You rise a level in an area only by rising in every sub-area that exists at that level. Areas with no split have one sub-area, the area itself |
| **Drill step** | one level of an exercise family, e.g. `arpeggios-4` (Hebrew שלב תרגיל). Usually in 12 keys |
| **Item** | what a minimum counts:<br>- **key-based areas:** one drill step = 12 items (its keys); a fixed-key step counts its key count; one piece passage = 1 item;<br>- **no-key areas:** one step = 1 item, one passage = 1 item;<br>- **fresh-item areas:** distinct generated items |
| **Passage** | a few bars of a library piece, served as an announced item. Its level = max(the demand's own level, the piece's level) (CG §6.2) |
| **Detector** | code that finds a kind of passage in a score. Most are not built, and none is precision-checked (CG P0). Every passage count from a detector is an **upper bound** |
| **Variant** | a drill played with one added demand, such as p / f, a crescendo, staccato or swing. It credits only Touch or Time. At most ⌊minimum ÷ 3⌋ count per level (VAR §6). The variant layer is not built yet (VAR V3–V4) |
| **Extraction** | closing a gap with passages or charts that already exist, once their detector or chart level is built. It writes no new music and no new drill step |

## 1. The minimums

**Owner's minimums (CG v2 §6.1), applied per sub-area as asked:**
- key-based: 8 steps × 12 keys = 96 items;
- no-key: 12;
- fresh-items: ≥ 50 distinct;
- Repertoire: ≥ 8 pieces.

**Where this is absurd, and what I propose instead.**

The owner's minimums were set for a **whole area**. Applied to each of Technique's 4 sub-areas, Technique needs 32 steps × 12 keys at every level. That is 4 times the area minimum, and more than Technique has today at every level except L8 (it has 8–23 steps at L0–L7). Touch rises the same way, from 12 to 48 items per level. Neither area gains anything a learner could use from that. A sub-area's rise rests on the cold-takes rule: passes on **3 different** items at the level. Variety across weeks is the area's job, and the area keeps its own minimum.

**Proposed rule.** Each sub-area gets max(4, ⌈area minimum ÷ number of sub-areas present at that level⌉), in the area's unit. The area's total never drops below the owner's minimum.
- **Technique (key-based):** 4 steps × 12 keys = 48 items per sub-area. At L0 only three sub-areas exist, and the rule still gives 4 each. The area total is 12–16 steps (≥ 8).
- **Touch (no-key):**
  - L0: two sub-areas, 6 items each;
  - L1–L3: three sub-areas, 4 each;
  - L4+: four sub-areas, 4 each.

  Variants count at most ⌊sub-area minimum ÷ 3⌋, which is 1 or 2 (VAR's own formula). So every Touch sub-area must have ≥ 3 items of its own.
- **One-sub-area areas** (Time, Harmony, Comping, Solo piano, Improvisation, Sight-reading) keep the owner's minimum unchanged.
- **By ear and Repertoire keep the owner's minimums per sub-area**: 50 distinct items and 8 pieces. Neither is absurd:
  - a fresh-items generator reaches 50 cheaply;
  - the library already has ≥ 25 pieces per level.
- **Time** also keeps the audit's rule: **≥ 3 non-piece items per level**, so a learner who plays no pieces can still rise.

The 4 is the cold-takes round's 3 distinct items plus 1 spare, so a round is never forced onto the same three. The tables give the gap under both rules. The honest total (§5) uses the proposed rule.

## 2. The sub-areas: what exists from where, and what is measured

| # | Area · sub-area | First level | What is measured, in plain words |
|---|---|---|---|
| 1 | Technique · **scales** | L0 | Right notes, evenness and the tempo reached on scales, modes and five-finger positions, including switching keys mid-run (`k-switch`). Hands separate and together |
| 2 | Technique · **arpeggios** | L0 | The same on arpeggios, and on broken and blocked chords |
| 3 | Technique · **fingers** (finger independence) | L0 | Each finger works alone: five-finger and Hanon patterns, held notes against moving fingers, two voices in one hand, trills, repeated notes, ornaments. Also the hand-shape work grouped with it today: octaves, double 3rds and 6ths, leaps |
| 4 | Technique · **hands** (hand independence) | L1 | The hands do different things at once: different rhythms (3:2, 4:3), an ostinato under a line, a canon, legato in one hand and staccato in the other, one hand loud and the other soft |
| 5 | Touch · **dynamics** | L0 | Loud and soft, crescendo and diminuendo, accents, sudden changes, against the score's marks or the brief's target (velocity) |
| 6 | Touch · **balance** | L1 | The melody sounds louder than its accompaniment: first between the hands, from L6 also inside one hand (velocity of melody notes minus the others) |
| 7 | Touch · **articulation** | L0 | Legato, staccato, portato and two-note slurs, as written or asked (note length and overlap) |
| 8 | Touch · **pedal** | **L4** | The pedal goes down, changes and lifts where the score marks it or the harmony changes (sustain pedal timing). Library pedal marks exist in 1 piece at L2, 2 at L4, then 5 · 7 · 4 · 10 at L5–L8. **L4 is where they become real** |
| 9 | Time | L0 | Steady pulse with less and less click: on every beat, then on 1 and 3, then on 2 and 4. Subdivision, syncopation, odd meters (onset timing against the grid) |
| 10 | Harmony & voicings | L0 | Building chords from a symbol or a Roman numeral in any key, and connecting them with minimal motion |
| 11 | Comping | L0 | Chords in rhythm behind a melody or a soloist, with the band. **Now includes `k-pop`** |
| 12 | Solo piano | L0 | Both hands alone: left-hand patterns (root, waltz, Alberti, stride) under a melody |
| 13 | Improvisation | L0 | Choosing notes over changes by rules, then on changes never seen before. **Now includes `k-keylick`** |
| 14 | By ear · **play back** | L0 | Hear a phrase or a progression, then play it back in the same key, without the score |
| 15 | By ear · **transposition** | **L2** | Hear a tune in one key, then play it in another key. **The 12-key rotation inside drills does not count** |
| 16 | Sight-reading | L0 | Play a never-seen passage from the page: right notes, no stops, tempo kept |
| 17 | Repertoire · **pieces** | L0 | A cold whole run of a learned piece: right notes, no stops, at its tempo |
| 18 | Repertoire · **memory** | **L1** | The same run with the score hidden |

**First-level choices (mine; change any).**
- **Hands at L1.** The library has "different rhythms per hand" in 37 pieces at L1. The first hand-independence drill is at L2, `k-keyx-5`. At L0, playing hands together is still the scales and five-finger work.
- **Balance at L1.** It matches CG's Touch L1 row, "melody f over a single-note LH p".
- **Transposition at L2.** L2 has the first by-ear material long enough to be a tune: the 2-bar melody (`k-ear-4`). A 3-note motif at L1 cannot give 50 distinct items.
- **Memory at L1.** At L0 the reading of the page is still what is being built.
- **Pedal at L4.** This is the owner's rule: pedal starts where the library's pedal marks make it real. The two L2 pedal drills (`control-10`, `k-pedal-1`) stay as practice. Below L4 they count toward no rank.

**Mapping changes these sub-areas imply** (data only, not built):
- `techSubOf` today puts `k-switch-4/6/7` and every `k-keyx` step in "independence" by its fallback. Here:
  - `k-switch` → scales;
  - `k-keyx-1/2/4/6` (octaves, leaps) → fingers;
  - `k-keyx-3/5/7/8` (canon, ostinato, register jumps) → hands.
- `k-indep` splits:
  - held notes and two voices (1, 2, 3, 9, 10) → fingers;
  - the rest → hands.
- `advanced` splits:
  - octaves, double notes, leaps → fingers;
  - polyrhythm (2, 6, 7, 11) → hands.
- `control` splits:
  - 3 / 4 / 5 / 13 / 14 / 15 / 16 → dynamics;
  - 6 / 7 / 8 → balance;
  - 1 / 2 / 9 → articulation;
  - 10 → pedal.

  `k-pedal` → pedal.
- `k-ear-8` (transpose a melody) → transposition.
- `k-pop` → Comping; `k-keylick` → Improvisation.
- **Smell.** `k-first` counts in scales, though `k-first-7/8` teach clef reading and `k-first-10/11` teach chord symbols and pop. Its levels stay where they are. If they move, scales at L0–L2 still meet the proposed 48.

## 3. Supply today, per level L0 … L8

The four source columns:
- **(a) drill steps** that rank in the sub-area (with `LEVEL_HOME` moves, twins counted once);
- **(b) library passages**, in pieces per level (upper bounds where a detector is named);
- **(c) charts and songs**;
- **(d) variant capacity** (VAR §6; the number counted is capped, §1).

`·` means the sub-area does not exist at that level yet.

| # | Sub-area | (a) drill steps L0…L8 | (b) passages, pieces L0…L8 | (c) charts & songs | (d) variants L0…L8 |
|---|---|---|---|---|---|
| 1 | Tech · scales | `11 5 13 7 7 6 8 3 41` (L0: 4 steps fixed-key) | figure family `scales` `2 24 20 16 7 13 26 25 40` (detector exists, precision unchecked) | — | none: never credit Technique |
| 2 | Tech · arpeggios | `1 0 3 4 8 1 2 1 1` | `arpeggios` `11 16 23 20 8 14 11 23 42` (same caveat) | — | none |
| 3 | Tech · fingers | `2 3 6 5 3 4 5 5 1` | `fingers` `20 24 36 32 8 16 24 30 42` (same caveat; the audit found `leaps` / `double-notes` tags implausible at L1) | — | none |
| 4 | Tech · hands | `· 0 1 6 2 1 1 2 3` (L4 one step 1 key; L8 one step 11 keys) | `k-indep` `· 45 40 32 23 26 37 38 53` (L1 = L0 + L1 pieces) | — | none |
| 5 | Touch · dynamics | `0 0 3 2 1 1 0 0 0` | dynamics contrast `0 19 20 15 10 10 16 10 27` (score marks: no guess, but no span builder yet, CG P2) | — | `2 4 4 4 4 4 4 4 4` (p / f, accents, hairpins) |
| 6 | Touch · balance | `· 0 0 2 1 0 0 0 0` | melody over accompaniment between the hands **[probe, crude detector]** `· 60 46 38 14 19 36 36 49` (L1 = L0 + L1); top line over chords in one hand `5 31 35 28 24 19 27 33 49` (counts from L6) | — | none |
| 7 | Touch · articulation | `1 1 0 0 0 0 1 0 0` | staccato **and** slurs in one window `6 20 5 0 0 0 0 0 0` (CG); any slur or staccato in the piece **[probe, weak]** `14 32 24 11 8 3 9 6 27` | — | `0 4 4 4 4 4 4 4 4` (staccato / legato from L1, slurs from L2) |
| 8 | Touch · pedal | `· · · · 1 1 0 0 0` (+ 2 practice-only steps at L2) | pedal marks `· · · · 3 5 7 4 10` (L4 = L2 + L4 pieces; score marks, no guess) | — | none |
| 9 | Time | `0 0 2 1 4 2 3 1 1` | strict pieces with a sparse click (L0–L2 only) `29 46 50`; rhythm passages L3+ (syncopation from L3, tuplets from L4, folded up by the anchor) `35 42 18 32 45 62` (upper bound; one piece may hold both) | — | `0 0 1 3 4 4 4 4 4` (displacement, swing) |
| 10 | Harmony & voicings | `5 2 12 15 16 28 48 39 68` | chordified phrases: **not counted** (owner's 30-phrase check first). Chordal windows `9 14 18 14 18 15 19 25 32`; 13 chorales | — | none |
| 11 | Comping (+ `k-pop`) | `0 0 14 14 13 10 11 9 10` | — | songbook 40 PD songs (L0–L1), pop charts 20 (L1–L2), PD jazz tunes 11 + heads 11 (L4–L6). Each becomes a 12-key chart level once built (CG P4) | none |
| 12 | Solo piano | `1 3 10 6 7 3 5 5 17` | Alberti `2 1 1 6 6 1 1 5 4` (CG); stride: 20 Joplin items L5–L8 (no detector) | songbook melodies as the tune for new `k-lh` steps | none |
| 13 | Improvisation (+ `k-keylick`) | `1 1 9 7 6 20 25 21 64` | none: a written piece makes no choice | 31 real tunes + 11 heads as **unseen blocks** from L2 (fresh, not cold items) | none |
| 14 | By ear · play back | `2 1 3 1 1 2 3 2 8` steps; distinct items `36 36 63 9 ≤60 60 65 22 148` (CG; L4 includes `k-ear-8`, the split is not measured) | piece melodies heard first (CG P6, not built) `30 46 53 42 25 27 38 38 53` | songbook PD melodies | — |
| 15 | By ear · transposition | `· · 0 0 1 0 0 0 0` (`k-ear-8`) | the same melodies (a melody heard is spent for both sub-areas) | songbook PD melodies | — |
| 16 | Sight-reading | `1 2 3 2 1 1 2 1 4`; distinct ≥ 1 000 per level (L7: 989) | reading windows `0 0 12 22 192 224 196 0 222` | lead sheets in `k-read` | — |
| 17 | Repertoire · pieces | `1 1 2 1 1 2 8 9 11` (`k-classic`, `k-tune`, `k-gig`) | library pieces `30 46 53 42 25 27 38 38 53` | — | — |
| 18 | Repertoire · memory | `·` (the piece coach's `memory` stage, optional today) | the same pieces, run with the score hidden | — | — |

## 4. Minimum, gap and how to close it

**Columns:**
- **Gap** = new drill steps per level L0…L8, after every source in §3. The owner's minimum and the proposed one (§1) are given side by side.
- **Extraction** = how much of the minimum is filled by passages or charts that still need their builder:
  - key-based areas: items (÷ 12 = step-equivalents);
  - no-key areas: items.
- **Route** = how to close what is left.

**What "parametric extension" means.** The same generator kind, with new parameters: key set, range, tempo band, hand, meter, density, voicing. It is never new music (`no-claude-composed-music`). Every "new" row below is one.

| # | Sub-area | Minimum (owner / proposed) | Gap, owner min, L0…L8 | Gap, proposed, L0…L8 | Extraction (proposed) | Route |
|---|---|---|---|---|---|---|
| 1 | Tech · scales | 96 / 48 items | `1 1 0 0 1 1 0 3 0` = **7** | `0 0 0 0 0 0 0 0 0` = **0** | 12 items (L7 scale passages) | met |
| 2 | Tech · arpeggios | 96 / 48 | `7 7 4 3 0 6 6 6 4` = **43** | `3 3 0 0 0 2 2 2 0` = **12** | 123 items (≈ 10 steps) | **new:** `arpeggios` ports:<br>- L0–L1: broken and blocked triads, one octave, each hand, in 12 keys (kinds `broken`, `blocked`, `arp-triad` exist);<br>- L5–L7: the existing kinds at those levels' tempo bands and ranges (minor broken / blocked, 7ths from every note, hand over hand). **L1 has 0 arpeggio steps today** |
| 3 | Tech · fingers | 96 / 48 | `5 3 0 1 5 3 1 1 4` = **23** | `1 0 0 0 1 0 0 0 0` = **2** | 76 items | **new:**<br>- L0: `fingers` five-finger in minor positions;<br>- L4: `held` / `trill` at the L4 band |
| 4 | Tech · hands | 96 / 48 | `· 5 4 0 5 5 4 3 1` = **27** | `· 1 0 0 1 1 0 0 0` = **3** | 203 items (≈ 17 steps): **the most detector-dependent cell** | **new:** `k-indep` ports:<br>- L1: `ind-ostinato` on a 2-note LH ostinato, five-finger RH;<br>- L4: `ind-poly` 2:3 on one chord;<br>- L5: `ind-touch` / `ind-dyn` at the L5 band |
| 5 | Touch · dynamics | 12 / 6 at L0, 4 after | `10 0 0 0 0 0 0 0 0` = **10** | `4 0 0 0 0 0 0 0 0` = **4** | 17 passages (L1–L8 dynamics marks) | **new:** `control` L0, "f and p on a five-finger figure, one hand", plus a loud–soft echo between the hands (CG §1.1 Touch L0 rows), each in 2 parameter sets. **No L0 piece has a dynamics mark** |
| 6 | Touch · balance | 12 / 4 | `· 0 0 0 0 0 0 0 0` = **0** | `· 0 0 0 0 0 0 0 0` = **0** | 29 passages | **extraction:** a melody-over-accompaniment detector (CG P2 `markSpans`), plus the existing `voicing` tag from L6. **If precision fails: 29 new** (`control` balance levels) |
| 7 | Touch · articulation | 12 / 6 at L0, 4 after | `0 0 0 0 0 8 0 2 0` = **10** (after the any-mark extraction) | `0 0 0 0 0 3 0 0 0` = **3** | 24 passages: L0–L2 from the marked windows; L3–L8 from pieces with any slur or staccato (weak: one slur anywhere counts) | **extraction** at L0–L4 and L6–L8. **New at L5** (only 3 marked pieces there): `control` legato / staccato / portato on the L5-band figures (3 steps) |
| 8 | Touch · pedal | 12 / 4 | `· · · · 8 6 5 8 2` = **29** | `· · · · 0 0 0 0 0` = **0** | 18 passages (score pedal marks) | **extraction** (marks are read, not guessed). The owner minimum would need 29 `k-pedal` ports (held, legato, change with the harmony, half pedal) on the L4–L8 bands |
| 9 | Time | 12, ≥ 3 non-piece | `3 3 0 0 0 0 0 0 0` = **6** | same: **6** | 64 passages (sparse-click strict pieces L0–L2, rhythm passages L3+) | **new:** `k-rhythm` `kr-pulse` ports at L0 and L1: quarters on one key, halves and rests, answering on beat 1, click drop-outs. **Extraction for the rest** needs the sparse click on `chunkDrill` (CG P3) |
| 10 | Harmony & voicings | 96 | `3 6 0 0 0 0 0 0 0` = **9** | same: **9** | 0 (chordify not counted) | **new:** `cadences` ports: I–IV–V–I and I–IV⁶₄–V⁶–I in root position and with inversions, hands together, 12 keys (CG A5). Chordify (P5) could later replace some, after the owner's check |
| 11 | Comping | 96 | `0 0 0 0 0 0 0 0 0` | same | **16 chart levels** (8 at L0, 8 at L1) from the songbook and pop charts | **extraction:** chart-derived levels (CG P4): one level per tune and comping rhythm, whole-note then quarter-note triads |
| 12 | Solo piano | 96 | `7 5 0 2 1 5 3 3 0` = **26** | same: **26** | 22 items (Alberti) | **new:** `k-lh` textures under songbook PD melodies: root, 5th, waltz, broken chord; shells and stride from L5. A stride detector over the Joplin set would replace ≈ 1–2 of the L5–L7 steps |
| 13 | Improvisation | 96 | `7 7 0 1 2 0 0 0 0` = **17** | same: **17** | 0 | **new:** `k-impro` ports: drone on degrees 1–3, 2-note call and change, black-key pentatonic, 2-bar question and answer. `k-keylick` already removed 3 steps from CG's 20 |
| 14 | By ear · play back | 50 distinct | `1 2 0 2 0 0 0 1 0` = **6** | same: **6** | (P6 piece melodies could replace all 6) | **new** (CG A4 rows without the L1 "other key" row): same / higher / lower then play (L0); a songbook tune's first phrase from its tonic (L1); a 4-bar PD folk melody, and a bass line of I–IV–V–I with inversions (L3); a 4-bar bebop phrase with enclosures, a `b-phrase` port (L7). **Re-measure L4** once `k-ear-8` leaves: `k-phrase-1` alone may fall under 50 |
| 15 | By ear · transposition | 50 distinct | `· · 1 1 0 1 1 1 1` = **6** | same: **6** | (P6 piece melodies, from the same pool) | **new:** a "play it in key X" parameter on the level's own by-ear kind:<br>- L2: `echo-melody`;<br>- L3: `bass-line`;<br>- L5: `two-part`;<br>- L6: `ph-encl`;<br>- L7: `prog-secinv`;<br>- L8: `ph-solo`.<br>`transpose` (L4) already does this for a 2-bar melody. Each step must give ≥ 50 distinct items with salting (CG G1) |
| 16 | Sight-reading | 50 distinct | 0 | 0 | — | met (the generator gives ≥ 989 per level) |
| 17 | Repertoire · pieces | 8 pieces | 0 | 0 | — | met (25–53 pieces per level) |
| 18 | Repertoire · memory | 8 pieces | 0 | 0 | — | met by the same pieces. **Build, not content:** a memory run (score hidden) must be a round item, and the piece coach's `memory` stage must write it |

## 5. Totals

| Area | New drill steps, owner min per sub-area | New drill steps, **proposed** | Extraction, proposed |
|---|---:|---:|---|
| Technique (4 sub-areas) | 100 | **17** | 414 passage items ≈ 35 step-equivalents |
| Touch (4 sub-areas) | 49 | **7** | 88 passages |
| Time | 6 | **6** | 64 passages |
| Harmony & voicings | 9 | **9** | 0 |
| Comping | 0 | **0** | 16 chart levels |
| Solo piano | 26 | **26** | 22 items ≈ 2 step-equivalents |
| Improvisation | 17 | **17** | 0 |
| By ear (2 sub-areas) | 12 | **12** | 0 counted (P6 could replace up to 12 steps) |
| Sight-reading | 0 | **0** | 0 |
| Repertoire (2 sub-areas) | 0 | **0** | 0 (memory needs a build step, not content) |
| **Total** | **219** | **94** | **≈ 205 step-equivalents** |

**Comparison.**
- CG v2 §6.4 asked 97 new piano levels for Touch, Time, Harmony, Solo piano and Improvisation, counting whole areas. Its By ear rows (8) were counted apart.
- The audit estimated ≈ 82 for all piano areas.
- Against CG, this plan:
  - adds Technique +17 (sub-areas: arpeggios 12, hands 3, fingers 2);
  - adds By ear +4 (12 instead of 8: transposition);
  - takes Time −27 (the sparse-click rule);
  - takes Improvisation −3 (`k-keylick` moves in);
  - takes Touch −2 (9 → 7; pedal and balance come from the score).

**Risk: if detector precision fails (CG P0 < 0.9).**
- Technique passages and the balance detector stop counting. The proposed new count then rises from 94 to **≈ 153**:
  - Technique: 17 → 47;
  - balance: 0 → 29;
  - Solo piano: + 0.
- Score marks are read, not detected, so dynamics, articulation and pedal stay.
- Strict-timing metadata is read too, so Time L0–L2 stays.
- The charts stay.

## 6. The single total

**Piano honestly needs 94 new drill steps and about 205 step-equivalents of extraction work.**

**94 new drill steps.** All are parametric extensions of existing kinds:
- Solo piano: 26
- Improvisation: 17
- Technique: 17
  - arpeggios: 12
  - hands: 3
  - fingers: 2
- By ear: 12
  - play back: 6
  - transposition: 6
- Harmony: 9
- Touch: 7
  - dynamics at L0: 4
  - articulation at L5: 3
- Time at L0–L1: 6

**≈ 205 step-equivalents of extraction work.** This is not item-by-item labour. It is five builders, each gated by a 40-passage precision check (P0):
- figure passages for Technique (exists; needs the P0 check);
- mark passages for Touch: dynamics, balance, articulation, pedal (P2);
- the sparse click and rhythm passages for Time (P3);
- chart-derived Comping levels (P4);
- piece melodies for By ear (P6; not counted above).

**With the owner's minimum applied literally to every sub-area, the count is 219 new drill steps.** I recommend the per-sub-area rule in §1 instead.
