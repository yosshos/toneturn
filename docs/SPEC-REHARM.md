# SPEC: Harmonizing & reharm, a Harmony sub-area (v1, 2026-12-14)

Doc status: draft — v1 for owner review: the new credit-only Harmony sub-area `reharm` (classical lane L1–L8, jazz lane L5–L8 and beyond), the Build / Reharm seam, the solo-piano variation axis, the matrix row, the seam with the chart player's HarmonicVariant ladder; owns `src/engine/reharm.ts`; red team round 1 applied (2026-12-14)

Research: `docs/RESEARCH-REHARM-2026-12-14.md` (cited below as **RR §n**). Template: SPEC-PIANO-DEPTH §3 (10 points). Theory of record: `docs/HARMONY-REHARM.md` (unchanged; this spec points to it).

**Owner request (2026-12-14).** Reharmonization is its own topic with its own rules. It is a harmonic-orientation exercise: build chords under the notes of a melody, and the result is not necessarily musical. It can be done on one note, with the top note held while the chord under it changes. It deserves its own place and spec.

**Owner view on placement (2026-12-14, via the coordinator):** in Harmony & voicings, either as the upper steps of Build / Connect or as a similar sub-area that opens at advanced levels. Solo piano is a variation axis on a reharm take, not its home.

## 0. Decisions in this draft (summary)

1. **Where.** A new sub-area `reharm` in **Harmony & voicings**, after Build and Connect.
   - en "Harmonizing & reharm"; he "הרמון והרמון מחדש".
   - Key-based with fresh material: a new note, phrase or tune each take; key set K_H(L).
   - **Credit only in v1** (Q1):
     - it is never in `gatingSubs`;
     - its passes do **not** feed the Harmony area rank (as `sing` stays outside the By ear area level);
     - it shows its own level from its own items.
     - So promotion and the frozen pass rules do not change.
2. **The seam with Build.** Build owns **one note in an asked role**: the note is named root, 3rd, 5th, 7th, 9th, ♯11, 13 or ♭9, and the learner builds the chord ("Build in reverse": `k-ctone-1…4`, A §7 B2.1, B4.6, B6.6, B7.1).
   - Reharm owns **choosing chords under a melody of two or more notes**, and the **player's own** chord sequence under a held note.
3. **No existing step moves in v1** (Q4). The steps that belong to the topic stay credited to their gating homes. Reharm lists them as **linked** steps; they open from its page and credit their home:
   - `k-ctone-5, -6, -7`;
   - `k-reharm-4, -23, -24`;
   - `k-tune-7…10`;
   - `k-reharm-18` (Melody with chords);
   - the studio's own plans.
   - Reharm's own level comes only from the **new** items (§3).
   - Moving the linked steps waits for the gate decision (2027-01-08). A move then needs a grandfathering rule (§12).
4. **Two lanes, one sub-area** (Q2).
   - The **classical lane**, from **L1**: choose I–V, then I–IV–V … under a PD melody, as in LCME Keyboard Harmony G1–G8 [V].
   - The **jazz lane**, from **L5**: devices under a melody.
   - The style focus orders them; both stay open.
5. **Solo piano is a variation axis** (`solo-texture`) on a reharm item already passed, played in a **new key**. It credits Solo piano · melody with chords only. This is an explicit exception to the approved Q22 default, so it is asked again (Q3).
6. **Practice order** (a serving order, not an offer gate): Build L → Connect L → Reharm L → Comping on the reharmonized changes → Improvisation over them.
7. **One engine.** Reharm owns `src/engine/reharm.ts`. The ear ladder's own substitution functions (`reharmSpot.ts` `subBar`, `subSpan`) fold into it (§8 G-R2).

### 0.1 Why, and where this disagrees with the owner's view

- **Agreement:** Harmony & voicings is the home. Note-in-a-role is Build's lower steps. Solo piano is an axis.
- **Credit only.** LCME offers keyboard harmony as an **alternative** to sight reading at every grade [V, RR §2.5]. No jazz exam found grades reharm as such [I]. A gate would add a requirement to every promotion from its first level, and the new content does not exist yet (§8). The red team showed that moving existing steps out of Build and Connect would lower their L6–L8 bars. So v1 moves nothing and adds a parallel, credit-only level.
- **Disagreement: "opens at advanced levels".** This fits the jazz lane (L5+), not the classical lane. Choosing I–V / I–IV–V under a melody is examined from LCME **Grade 1 / Grade 3** [V] and is the US keyboard-proficiency task (SJSU) [V]. Being credit only, an early lane costs no promotion.

## 1. Range

- **First level:** L1 (classical); L5 (jazz). No gate in v1. `subAreas.ts` gets `first: null` (never gating) plus a new display field `shownFrom: 1`, which AheadTag and the "from Level N" mark read (§12).
- **Last level:** L8.
  - Classical: free diatonic harmonization with a modulation, only the opening tonic given (LCME G8) [V].
  - Jazz: the player's own reharm of a whole PD tune with the L5–L8 devices.
- **Beyond L8 (records):**
  - Coltrane substitutes over a whole tune (Levine Part III Ch. 15 [V]);
  - constant structure and hybrid / upper-structure chords on every melody note (Felts Ch. 15–16 [I]);
  - reharm at sight in tempo;
  - Harris 6th-diminished harmonization, **held until a primary source is verified** (RR §2.3; memory `only-verified-theory`).
- **Not Reharm's own (they credit their home):**
  - one note in an asked role (Build);
  - given chords voiced under a melody (`k-harm`, Melody with chords: RR §6, the learner does not choose);
  - devices played as progressions with no melody:
    - Connect: `k-reharm-2, -6, -9, -11…17, -19, -20`, `k-mediant`;
    - Build: `-1, -3, -8, -10, -22`;
    - Comping: `-5, -21`;
    - Left hand: `-7`;
  - the app's richer versions of a tune's changes (the chart player's HarmonicVariant ladder, §7.3).

## 2. Level table

Level = Grade (owner 2026-12-11). k = concurrent variation axes in the take (SPEC-LEVELS-BY-COMBINATION §2.2: 0 at L0–3, 1 at L4–7, 2 at L8). The click and now-cue of the tempo rung are the timing cue every timed exercise has (memory `timing-cue-always`), not a variation axis, so they do not count in k.

**Tempo (template point 2):**
- **fast target:** the tune's own tempo, capped at ♩60 (L1–3), ♩80 (L4–5), ♩100 (L6–8). These caps are a **guess**: no exam sets a tempo for keyboard harmony. LCME asks for a steady performance [V]. Calibrate from the 2027-01-08 shadow numbers.
- **slow floor:** n/a (Time's own).
- **start:** every item starts untimed (memory `rubato-then-tempo`).

| L | Classical lane: choose chords under a PD melody (own items) | Jazz lane: own items · *linked steps (credit their home)* | k | Source |
|---|---|---|---|---|
| 0 | — (Build L0 owns the chords) | — | 0 | — |
| 1 | I and V, keys C, G; 4 bars; the app plays the melody, you play triads with the root in the bass | — | 0 | LCME G1 [V] |
| 2 | I, IV, V in C, G, F; 4 → 8 bars | — (prerequisite: Build B2.1 `k-ctone-1`) | 0 | LCME G2 [I, between G1 and G3] |
| 3 | I, IV, V in C, D, G, A, F; 8 bars; a cadence at each phrase end | — | 0 | LCME G3 [V]; SJSU [V] |
| 4 | + ii, vi; **you play the melody** (RH) with LH chords; an unseen tune | — | 1 | LCME G4–5 [V] |
| 5 | + V7, I6 / V6; the bass moves by step under the melody | **opens:** secondary dominants and related ii under a PD phrase | 1 | LCME G5 [V]; AP Q7 [V]; Felts [V]; Minot State [I] |
| 6 | minor (i, iv, V, VI); inversions; chorale melody → bass (after G-R8) | tritone subs and an added ii–V in a PD phrase · *`k-reharm-23` (Connect)* | 1 | LCME G6 [V]; AP Q7 [V]; Levine [V] |
| 7 | + V/V and other secondary dominants; LH figuration | borrowed chords in a PD phrase · *`k-reharm-24` (Connect)* | 1 | LCME G7 [V]; Felts [V] |
| 8 | only the opening tonic given; free diatonic, a modulation allowed; whole tune | your own reharm of a whole PD tune with the L5–L8 devices · *`k-ctone-5/6` (Connect), `k-ctone-7` (Build), `k-reharm-4`, `k-tune-7…10` (Connect), the studio plan* | 2 | LCME G8 [V]; Levine Part III [V]; Berklee Online [V] |
| beyond | chorale harmonization compared with Bach's own (records) | Coltrane subs, constant structure, hybrid chords over a whole tune; at sight in tempo; *`k-reharm-18` (Melody with chords, beyond L8 per D §D3)*; Harris (held) | 2 | §1 |

**Tier anomalies, recorded and not fixed** (reorder only on data and the owner's OK, SPEC-PIANO-DEPTH Q6):
- `k-tune-7` (tritone + ii–V on a whole head) sits at L8, while the sources put it at L6–L7 [I];
- `k-ctone-5/6` (L8) are easier than `k-ctone-7` [I].

## 3. The ladder inside each level

Reharm's **own** items use one five-rung frame per level and lane (RR §3). The next rung opens after one clean take at the rung's start condition. The hard order applies to the **new** value only; mastered rungs are free (SPEC-PIANO-DEPTH Q4).

| Rung | Scope | What changes | Opens the next |
|---|---|---|---|
| a | **two-note cell** | two melody notes; one chord each, or one for both (the weaker note a passing tone) | 1 clean take untimed |
| b | **4-bar phrase**, chord places given | the bars or half bars that take a chord are marked | 1 clean take untimed |
| c | **4-bar phrase**, places chosen | classical: one or two chords a bar (from L4); jazz: where the device goes | 1 clean take untimed |
| d | **whole tune** (8–32 bars) | a PD tune from the level's set; from L4, an unseen tune | 1 clean take untimed |
| e | **tempo** | the same item in tempo with the click and now-cue; from L4, + k axes | the item pass (frozen rule) |

Step ids (proposed; families §8 G-R13): classical `k-hz-{L}{rung}`, jazz `k-rz-{L}{rung}`. Examples: `k-hz-1a` I/V cell; `k-hz-1b` a 4-bar song; `k-hz-1d` the whole song; `k-hz-1e` ♩≤60; `k-rz-5b` V/x with the places given.

**Serving order (Q2 default), not an offer gate:**
- In a session, a Reharm item of level L is served **after** Build L and Connect L−1 items have their passes, and its b–e rungs after Melody with chords L−1.
- These are **ordering preferences** in the selector. They are not `canOffer` prerequisites.
- By topic opens every rung up to the learner's Harmony level + 1. Placement and strong players are never blocked (memory `heart-of-the-app`).
- After a reharm item passes, its changes become material for Comping (credits Comping) and Improvisation (credits Lines; `k-tune-16` ✓).

**Lane order:** a classical focus serves the classical lane first; jazz and pop serve the jazz lane first from L5 (classical below L5). The other lane stays open in By topic.

## 4. Combination (the matrix row)

The row for `docs/piano-depth/matrix.json`. It is applied only after the owner's OK on Q1/Q3. The builder adds it, and SPEC-VARIATION-LOAD §18 grows to 26 sub-areas and 16 axes. The new axis needs its own **full** row: 41 more cells, default `no` except those listed below. Values are as in matrix.json `values`.

**Reharm × variation axes:**

| b | v | from | note |
|---|---|---|---|
| axis:loud | only | 4 | practice on rungs d–e; credits Dynamics, never Reharm's k (a choice task, like Build: LBC §4.9) |
| axis:loud-shape | only | 5 | phrase arch on rung d; credits Dynamics |
| axis:accent | no | — | a choice task; no accent pattern on chord streams |
| axis:artic | no | — | as above |
| axis:artic-shape | no | — | as above |
| axis:balance | only | 4 | `rh-over` (melody over the chords) on rungs d–e; credits Balance |
| axis:pedal | only | 4 | one change per chord, ≥ 4 changes; credits Pedal only |
| axis:swing | only | 6 | jazz lane, rung e, swing-feel tunes; credits Subdivision |
| axis:click | no | — | the click is the rung-e timing cue, not an axis (§2) |
| axis:place | only | 6 | jazz lane rung e; credits Pulse |
| axis:slow | no | — | the slow floor is Time's own |
| axis:hand-split | only | 6 | voiced jazz items; counts in K and B, never k_req (as A §6) |
| axis:licks | no | — | improvisation material |
| axis:constraints | link | — | improvising over a passed reharm credits Lines (`k-tune-16`) |
| axis:reg-rhy-col | only | 3 | register only (the melody an octave up / down) as variety; no extra credit [I] |
| **axis:solo-texture** (new, Q3) | only | 5 | a **passed** reharm item in a **new key** (not the memorised answer): melody on top over an LH pattern or a two-hand voicing; credits Melody with chords only; counts in K, not k_req [I] |

**Reharm × sub-areas:**

| b | v | from | note |
|---|---|---|---|
| sub:scales, arpeggios, fingers, hands | no | — | — |
| sub:build | prereq | — | the chord types of level L first (serving order); note-in-a-role is Build's |
| sub:connect | link | — | devices as progressions live in Connect; the linked steps (§0 item 3) credit Connect |
| sub:dynamics, articulation, balance, pedal | via | — | read the axis rows |
| sub:pulse | mat | 1 | a Time item on reharm material credits Pulse only (as build × pulse) |
| sub:subdivision | mat | 6 | through swing |
| sub:oddmeter | no | — | v1 |
| sub:comping | link | — | comping a reharmonized chart credits Comping (§7.3) |
| sub:lefthand | no | — | the solo-texture take credits Melody with chords only; LH patterns stay in their own drills (Q22) |
| sub:melodychords | prereq | — | Melody with chords L−1 before rungs b–e (serving order); `solo-texture` credits it |
| sub:lines | link | — | improvisation over the reharm credits Lines |
| sub:vocabulary, melodic, transpose, oddmeter, memory | no | — | — |
| sub:harmonic | link | — | the ear items (`reharm-spot`, `ct-degree`, `func-color`) credit Harmony by ear, never Reharm |
| sub:sing | only | 2 | sing the melody while playing the chords; credits Sing only |
| sub:reading | no | — | the melody is shown, but reading is not measured |
| sub:pieces | link | 6 | the chorale comparison; playing the chorale itself credits Pieces |

## 5. Measurement and feedback

### 5.1 The chord events of a take
- **Slots.** Each item has a chord grid: one slot per bar at L1–3; one or two per bar from L4 (the tune's half bars); the device's bars in the jazz lane. Rubato: the slots are filled in order, one cluster each (as `ctFreeAnalyze` `voicingsOf`). Tempo: a cluster belongs to the slot whose start it is within the frozen timing window of.
- **A cluster** is the notes whose onsets fall within 80 ms of each other (**guess**; calibrate with the two calibration accounts).
  - From L4 the learner's RH melody note is part of the cluster.
  - Below L4 the app plays the melody and the learner's cluster is the chord.
- **The strong melody notes** of a slot, meter-aware:
  - the note at the slot's start;
  - any note of a beat or longer;
  - the notes on the meter's strong beats (4/4: 1 and 3; 3/4: 1; 2/4: 1; 6/8: 1 and 4).
  - Other notes are free (passing / neighbour). This generalises `checkMelody`, which is 4/4 only today (G-R11).

### 5.2 What a slot is checked for
1. **Contains.** Every strong melody note's pitch class sounds in the slot.
   - Below L4: in the app's melody over the learner's chord, so the chord must hold it.
   - From L4 rung d and every jazz item: the melody note is the top note.
   - Enharmonics are the same note (memory `enharmonic-same-note`).
2. **Chord.** `chordFinder.identifyChord(midis, qualities)` reads the cluster against the level's **closed** quality set. It gives the root, quality and bass. `commonTone.identifyChord` is not used: it reads a triad as a 7th chord.
   - Closed sets:
     - L1–4: M, m;
     - L5: + 7, inversions by the bass;
     - L6–7: + dim, m7b5, dim7;
     - jazz: the device's qualities.
   - The diminished triad and the 6th chords are added to `chordRecognize` QUALITY_INTS (G-R12).
   - An incomplete chord (an open 5th, or fewer than 3 notes) gets its own line, never a guess.
3. **Role and set.** The chord must be one of the level's allowed chords in the key (classical), or a valid device result in that slot (`deviceBars`, jazz).
   - The strong notes' roles (`commonTone.degreeIn` on the read root and quality) must be chord tones (classical) or `roleOf` chord / tension, **never avoid** (jazz).
   - On free items, any chord that holds the note without an avoid note passes.
4. **Classical only:**
   - a cadence at each phrase end (V–I, IV–I, or a half cadence on V);
   - from L5, no parallel 5ths or octaves between the melody and the bass (AP Q7 [V]).

**Not musical on purpose.** Any chord that passes 1–3 (and 4) is right, even if it sounds odd. The brief page says it in one line: "Orientation drill: any chord that holds the note is right." / "תרגיל התמצאות: כל אקורד שמחזיק את הצליל נכון." The grader never scores taste. Trying chords until one fits is the skill itself, the same at LCME [V].

**Voice leading is feedback only.** The average motion per voice is shown after the take ("inner voices moved 2.1 semitones on average; try 2 or less"). The linked `k-ctone-7` keeps its own frozen rule (`gradeHeldChoices`), which credits Build.

### 5.3 Evidence, pass, level (checklist 1–6)
- **Evidence unit:** item = step × key (key set K_H(L), `fresh: true`). Clean = every slot passes §5.2; rung e also meets the frozen timing window.
- **Pass:**
  - the existing item pass, unchanged: ladder.ts `independentChecks`, `RECORD_MIN` = 3;
  - sessions, never days (`COLD_GAP_H` = 2);
  - credit through `creditOf` → `axisRankStageA` → `promote()`; no second scorer.
  - Because `reharm` is not in `gatingSubs` and is outside the area rank, `promote()` gives the same result with or without it (test §10.2).
- **Memory vs skill:**
  - rungs a–c are fresh draws (note, key, phrase);
  - a tune repeated in the same key gets the SPEC-AREA-MEASURE §1.2 freshness decay;
  - from L4, rung d is an unseen tune;
  - the solo-texture axis runs only in a new key.
- **Level:** Reharm's shown level is the highest level whose own items have passed in its key set. There are no rounds in v1. Retry and decay are the item pass's.
- **Challenge keeps rising:** the next rung or level opens on one clean take. The shown level is never needed to move on.

### 5.4 Feedback: one line, measured vs target + the next step

| Miss | en | he |
|---|---|---|
| wrong role (asked) | "C was the 5th of F; asked: the 3rd. Try A♭." | "<bdi>C</bdi> היה הקווינטה של <bdi>F</bdi>; התבקשה הטרצה. נסו <bdi>A♭</bdi>." |
| avoid note | "Bar 3: B over Fm6 is an avoid note. Pick a chord that holds B." | "תיבה 3: <bdi>B</bdi> מעל <bdi>Fm6</bdi> הוא צליל להימנע ממנו. בחרו אקורד שמחזיק את <bdi>B</bdi>." |
| note not held | "Bar 2: G has no E for the melody's E. Try C." | "תיבה 2: ב־<bdi>G</bdi> אין <bdi>E</bdi> בשביל המנגינה. נסו <bdi>C</bdi>." |
| not on top | "Bar 2: the melody E wasn't on top. Put it in the top voice." | "תיבה 2: ה־<bdi>E</bdi> של המנגינה לא היה למעלה. שימו אותו בקול העליון." |
| outside the set | "Bar 5: D7 isn't one of this level's chords. V/V opens at Level 5." | "תיבה 5: <bdi>D7</bdi> לא מאקורדי הרמה הזו. <bdi>V/V</bdi> נפתח ברמה 5." |
| incomplete | "Bar 4: only two notes sounded. Play the whole triad." | "תיבה 4: נשמעו רק שני צלילים. נגנו את כל המשולש." |
| no cadence | "The phrase ends on IV; a cadence needs V–I or IV–I. Try V in bar 7." | "המשפט נגמר על <bdi>IV</bdi>; קדנצה צריכה <bdi>V–I</bdi> או <bdi>IV–I</bdi>. נסו <bdi>V</bdi> בתיבה 7." |
| clean, untimed | "All 8 chords hold the melody. Next: the same tune at ♩60." | "כל 8 האקורדים מחזיקים את המנגינה. הבא: אותו שיר ב־<bdi>♩60</bdi>." |

No discouraging zeros. A take with no clean slot says what went right ("3 chords played; bar 1 held the note"), never "0/8".

## 6. Material, pieces and the piece coach (template point 6)

- **Single notes:** generated (a pitch is not a composition).
- **PD tunes:** the songbook's **40 non-`own` tunes**; the 7 `own: true` tunes are excluded (memory `no-claude-composed-music`).
  - The songbook's Roman numerals are **one** valid answer, shown after a pass as "the usual chords", never as the only right one.
  - An adapter turns a `SongDef` (degrees, Roman numerals, meter) into the item's melody and slot grid (G-R3).
- **Solvability filter (a test, not a hand list).** A tune or phrase enters level L's set only when:
  - a solver finds a harmonization with L's chords that passes §5.2;
  - each phrase has at least one strong note that the tonic does not hold (so a tonic-only player fails).
  - For example, `twinkle` (bar 2 holds A on strong beats) needs IV, so it starts at L2. `mary` and `hot-cross-buns` fit I–V (L1) [I, the test decides].
- **Minor at L6:** `greensleeves`, `korobeiniki`, `hevenu`, if the filter passes them.
- **The jazz lane:** `saints`, `swing-low`, `amazing`, `oh-susanna`, plus pre-1931 American folk tunes and spirituals as they are added (memory `standards-chords-only`; US law, memory `us-copyright-law`).
- **Bach chorale melodies** (12 in the library) only after the edition check (G-R8). Bach's harmonization is shown as a comparison, never as the answer.
- **Pieces and the piece coach:**
  - no piece variant credits Reharm;
  - the piece coach does not serve reharm items;
  - the chorale comparison is a link (playing the chorale credits Pieces).
- **Never:** the app-written heads (`HEADS`: `corner-bench` …), composed melodies, unverified Harris material. Chord-only standards carry no melody, so Reharm has no items on them; device practice on their changes is Connect's.

## 7. Where it is served

### 7.1 Modules (checklist 8)

| Module | Reharm |
|---|---|
| By topic | Harmony & voicings → "Harmonizing & reharm": its own level, both lanes, and the linked steps (marked with the sub-area they credit) |
| By key | rungs a–c in the key of the day (the fresh slot, as Melody by ear); never holds a key round open |
| Key session | a fresh-slot item in serving order (§3) |
| Daily workout | shares the Harmony slot of the daily split with Build and Connect (DA; no new slot), on alternate sessions |
| Path | Harmony unit steps, from L1 classical / L5 jazz; the course-change checklist applies (opener, glyph) |
| Level test, rounds | not in v1 (credit only) |
| Piece coach, licks, Encore, My song | no (§6; an own recording has no symbolic melody) |
| Games | Hold the Note, Third Jump, Dark Side stay in Ear |
| ReharmStudio | free play; its plan is a linked step (credits Connect, as `k-tune` today) |
| Chart player | §7.3 |

### 7.2 Courses and inputs (checklist 7, 9)
- **Keys:** this spec.
- **Guitar** (`g-ctone`, `g-color`) and **bass** (`b-counter`): later, on the same engine (G-R9).
- **Voice, drums:** n/a (no chords).
- **Ear course:** keeps its items, which credit Harmony by ear.
- **Inputs:**
  - MIDI is required for the played rungs;
  - with mic only, chords cannot be read reliably, so they show "not measured", never a guess;
  - with no instrument, nothing is offered.

### 7.3 The seam with the chart player's HarmonicVariant ladder

No SPEC-CHART-PLAYER file exists yet. The ladder is proposed in AUDIT-CHART-PLAYER-STANDARDS-2026-12-14 (needed work (1)–(5)).

- **HarmonicVariant (chart player) owns** the app's richer versions of a tune's changes (base → + subs → reharm level n): on chord-only standards, step ids per level, shown in every chart view. It **calls** `reharm.ts` (`applyPlan`, `autoPlan`) as a library and owns nothing in it.
- **Reharm owns** `reharm.ts` (the device catalogue, `deviceBars`, `roleOf`, `checkMelody`, `applyPlan`) and every item where **the learner chooses** the chords.
- **The seam:**
  - a passed reharm (a jazz-lane plan code, or a classical answer as a chord list) can be saved as `variant = { kind: 'own-reharm', plan }`;
  - the chart player shows it with the altered bars marked (the existing purple corner tab) and the tag "my reharm" / "ההרמון שלי".
- **Credit:**
  - playing **any** variant in the chart player credits Comping or Lines, never Reharm;
  - Reharm credit comes only from a reharm item.
- `applyPlan` on chord-only standards (no melody) stays the chart player's path.

## 8. Gaps

| Id | Gap | Fill |
|---|---|---|
| G-R1 | the classical lane L1–L8 does not exist; L1–L5 is entirely new content (every linked step is L6+) | kind `hz-choose` in one generator over songbook tunes; grader §5 |
| G-R2 | two substitution engines: `reharmSpot.ts` (`subBar`, `subSpan`, on `RChord` degree triples) and `reharm.ts` (`deviceBars`, on chart text); `reharm.ts` lacks diatonic sub, secondary dominant and related ii | add `diatonic`, `secdom`, `relII` to `Device`; `reharmSpot` builds its cases through `deviceBars` on degree charts; delete `subBar` / `subSpan`; keep the saved Ear games' seeds stable (a test replays 50 old seeds), or version `ReharmSave` |
| G-R3 | `k-tune-7…10`, `k-harm` and the studio run on the app-written `HEADS` | the `SongDef` → melody + chart adapter; the items move to PD tunes keeping their ids (memory `standards-chords-only`) |
| G-R4 | jazz L5–L7 phrase rungs | kind `rz-dev` over `deviceBars`, places given / chosen |
| G-R5 | the two-note cell (rung a) | kind `rz-cell` / `hz-cell`; 2-note fragments of the level's tunes |
| G-R6 | Harris 6th-dim harmonization | held: a primary source first (RR §2.3) |
| G-R7 | jazz lane L1–L4 empty | by design (Build owns note-in-a-role); credit only, so no KNOWN_EMPTY entry |
| G-R8 | the Bach chorale edition is unverified (chorales.ts) | the note-by-note check first |
| G-R9 | guitar and bass reharm | later, same engine |
| G-R10 | `solo-texture` is a new axis | its full matrix row (41 cells) and VL §18, on Q3's OK |
| G-R11 | `checkMelody` assumes 4/4 | a meter parameter (strong beats per §5.1); existing callers pass 4/4 |
| G-R12 | `chordRecognize` QUALITY_INTS lacks the dim triad and 6th chords | add `dim`, `6`, `m6` |
| G-R13 | registrations for the new families | `k-hz` and `k-rz` in generate.ts; STEP_SUB rows → `reharm`; `contentTier`; `offer/subSpecData.ts`; `canonEdges`; `tests/fixtures/rrIds.json`; path glyphs (memory `path-step-symbols`); brief pages (en + he) |
| G-R14 | a credit-only sub-area with drill steps and a display start level is new | `SubAreaDef.shownFrom`; `aheadOf` reads it; update `tests/subAreas.test.ts` (sub-area counts, "fresh" kinds, "no drill step" only for `sing` / `memory`) |

## 9. Sources

All are in RR §2 with tags. The load-bearing ones:
- LCME Piano 2026 Keyboard Harmony sample tests, G1–G8 [V];
- AP Music Theory 2025 FRQ Q5–Q7 [V];
- SJSU piano proficiency [V];
- Levine, *The Jazz Theory Book* Part III, Ch. 13–16 [V];
- Levine, *The Jazz Piano Book* Ch. 6 [V];
- Felts blurb [V] and chapters [I];
- Berklee Online reharm course [V];
- thejazzpianosite one-note reharm [V];
- Kostka & Payne 6th ed. Ch. 7 [V];
- Riemenschneider 371 [V];
- Barry Harris Workshop Video Part 2 titles [V] (method held);
- ABRSM Grade 6 [I].

Repo: `subAreas.ts`, A §7, D §D3, `reharm.ts`, `reharmSpot.ts`, `commonTone.ts`, `chordFinder.ts`, `ctFreeAnalyze.ts`, `headDrills.ts`, `colorDrills.ts`, `songbook.ts`, `chorales.ts`.

## 10. Tests and sims

**Tests** (run in UTC and local time):
1. `specsIndex.test.ts`: this row.
2. `reharmSub.test.ts`:
   - `SUB_AREA.reharm`: `first: null`, `shownFrom: 1`, `fresh: true`;
   - `gatingSubs(L, focus)` never contains it;
   - the Harmony area rank ignores it;
   - `promote()` on the two calibration profiles and 20 seeded profiles gives the same result with and without the sub-area;
   - every linked step keeps its STEP_SUB home.
3. `reharmGrade.test.ts`:
   - every chord of HARMONY-REHARM §2 passes for F in its role, in 12 keys;
   - E♯ = F;
   - the avoid cases of HARMONY-REHARM §4 fail with the avoid line;
   - C–E–G reads as C (not Cmaj7) in the L1–4 set;
   - an open 5th gets the incomplete line;
   - 3/4, 2/4 and 6/8 strong beats per §5.1.
4. `hzChoose.test.ts`:
   - I–V only at L1;
   - the solvability filter decides every tune's first level;
   - a tonic-only take fails every phrase;
   - a missing cadence fails with its line;
   - parallel 5ths melody–bass are flagged from L5;
   - the songbook answer passes, and so does one other valid answer per tune.
5. `reharmMaterial.test.ts`: no item uses an `own` song, a `HEADS` melody, or a chorale before G-R8; every item builds in its key set.
6. `reharmEngine.test.ts` (after G-R2): every `reharmSpot` case comes from `deviceBars`; `subBar` / `subSpan` are gone; 50 old seeds replay.
7. `reharmSeam.test.ts`: an own-reharm variant renders in the chart player with the altered bars marked; a chart-player take never credits `reharm`.
8. Text: no emoji; רמה, never דרגה; note names and chord symbols in their own `<bdi>`, no list inside one; no bare not-yet; no "0/N".

**Sims (spec-check §2, with the real graders once built; targets):**
- **Classical masher** (for each slot, play the first chord of the level's set that holds every strong note; end phrases V–I):
  - this **is** the skill (orientation, not taste), so it should pass;
  - the sim confirms that it cannot pass with **fewer** checks than the level asks (one chord a bar, cadence).
- **Tonic-only repeater:** fails every phrase (the filter guarantees a non-tonic strong note).
- **Random chord within the set:** at L1 (2 chords) it passes a 4-bar phrase about (½)⁴ ≈ 0.06 [I]. Target: p = 0.3 passes ≤ 0.4.
- **Lucky-sloppy** p = 0.3 / 0.5 / 0.7 per slot through `RECORD_MIN` = 3 sessions: the item pass's own gates, unchanged.
- **Tune memoriser:** blocked by the unseen-tune rung d from L4 and by freshness decay; solo-texture only in a new key.
- **Strong player placed high:** credit only, never blocked; By topic opens to Harmony level + 1.
- **Returner** (2 weeks, 3 months): item decay, as every fresh key-based sub-area.

## 11. Spec-check (the 22 items)

| # | Answer |
|---|---|
| 0 | churn.py 7 → "diminishing returns" on recent rule rounds. This spec changes **no** rule, threshold or sim target: a credit-only sub-area, the existing item pass, and no step moved. Learner-facing delta 0; cost ≈ 2–3 agent-days (G-R1, G-R2, G-R11–14) and 7 test files; safety net: credit only. |
| 1–6 | §5.3 |
| 7 | §7.2 |
| 8 | §7.1 |
| 9 | §7.2 |
| 10 | Day 1 (L0): the row shows "from Level 1" (`shownFrom`); no zero. |
| 11 | Returner: item decay; a lapsed rung reopens untimed (rubato rule). |
| 12 | Strong player: By topic to Harmony level + 1; serving order never blocks. |
| 13 | Teacher view: the sub-area's level and last feedback line, as a credit-only sub-area. |
| 14 | Every rung is a take record; resume after reload (memory `never-lose-progress`). |
| 15 | Gaming: §10 sims. |
| 16 | Wrongly held back: no gate, no offer prerequisite; a mic learner sees "not measured". |
| 17 | Constants: the ♩ caps and the 80 ms cluster are **guesses** with a calibration plan; cadence and parallels from AP / LCME; `RECORD_MIN`, `COLD_GAP_H` are existing constants. |
| 18–19a | Display: Hebrew and English 390 px screenshots of the By topic row (with linked steps), the brief page, an item at L1 and L8, each feedback line and the chart-player tag, with the longest tune titles. Each exercise fits one screen: a 4-bar phrase on one staff line; a whole tune pages by phrase. |
| 20 | No two layers: G-R2 deletes `subBar` / `subSpan`. No STEP_SUB row is duplicated (the linked steps keep one home). |
| 21 | Amendments: §12. |
| 22 | Memory rules checked: `only-verified-theory`, `no-claude-composed-music`, `us-copyright-law`, `standards-chords-only`, `rubato-then-tempo`, `timing-cue-always`, `enharmonic-same-note`, `no-discouraging-zeros`, `never-bare-not-yet`, `pass-rule-freeze`, `promotion-not-full-bars`, `unified-engines`, `no-two-layers`, `exercise-fits-one-screen`, `compact-questions-feedback`, `course-change-checklist`, `path-step-symbols`, `heart-of-the-app`, `challenge-rises-without-rank`. |

## 12. Amendments (applied on the owner's OK, not in this commit)

- **`subAreas.ts`** (builder):
  - add `S('reharm', 'harmony', null, 'key', 'Harmonizing & reharm', 'הרמון והרמון מחדש', { fresh: true, shownFrom: 1 })` after `connect`;
  - `PianoSubId` gains `reharm`;
  - the new families' rows map to `reharm`; the linked steps keep their rows.
- **SPEC-PIANO-DEPTH §2:** a Reharm row ("credit only; L1 classical / L5 jazz → L8; section SPEC-REHARM").
- **A §7, D §D3:** a "linked from Reharm" note on `k-ctone-5/6/7`, `k-reharm-4/18/23/24`, `k-tune-7…10`. Their levels do not change.
- **SPEC-VARIATION-LOAD §18 / matrix.json:** the §4 rows and the `solo-texture` axis row.
- **SPEC-PRACTICE-BY-SUBAREA §6.1:** `reharm` after `connect`.
- **SPEC-SKILL-MAP §3.1:** Reharm is a sub-area under Harmony & voicings, not a new axis.
- **HARMONY-REHARM §7:** a pointer to this spec.
- **Later (on the 2027-01-08 gate decision):** moving the linked steps needs a grandfathering rule. Passes already recorded under `build` / `connect` keep counting there for promotion. The move applies only to new takes, and no Build or Connect level cell may become empty.

## 13. Owner questions (each with a default)

1. **Placement.** A new sub-area "Harmonizing & reharm" in Harmony & voicings, **credit only** in v1: its own level, never needed for promotion, and promotion stays exactly as it is. The gate question returns at the 2027-01-08 review with data. **Default: yes.**
   - תת־תחום חדש "הרמון והרמון מחדש" בתוך <bdi>Harmony & voicings</bdi>, עם רמה משלו ובלי לחסום עלייה ברמה? ברירת מחדל: כן.
2. **Two lanes.** The classical lane from Level 1 (choose I–V, then I–IV–V, under folk tunes, as in the LCME keyboard-harmony exams); the jazz lane (substitutions) from Level 5. The style focus picks which comes first. **Default: yes.**
   - מסלול קלאסי מרמה 1 (לבחור <bdi>I–V</bdi> ואחר כך <bdi>I–IV–V</bdi> מתחת לשירי עם) ומסלול ג׳אז מרמה 5? ברירת מחדל: כן.
3. **Solo piano as a variation on a passed reharm** (melody on top + a left-hand pattern, in a new key), credited to Melody with chords only. This is an exception to your approved Q22 rule ("left-hand variants not offered"). **Default: yes, as an exception, Melody with chords only.**
   - וריאציית פסנתר סולו על הרמון שעבר, בסולם חדש, נזקפת רק ל־<bdi>Melody with chords</bdi>; זה חריג לכלל שאישרת בשאלה 22. ברירת מחדל: כן.
4. **Existing steps stay where they are.** The reharm steps that already exist (`k-ctone-5/6/7`, `k-reharm-4/18/23/24`, the reharmonized tunes) keep counting for Building / Connecting chords. Reharm links to them. Moving them waits for the gate decision. **Default: yes.**
   - התרגילים הקיימים נשארים בבנייה ובחיבור אקורדים ונספרים שם; התת־תחום החדש רק מקשר אליהם. ברירת מחדל: כן.
